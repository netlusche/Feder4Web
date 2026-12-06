import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import { t } from '../i18n';
import type { Raster } from '../preview/diagrams';

/**
 * Markdown → a small document model, the common source for the Word (.docx) and
 * OpenDocument (.odt) export. Feder and Feder4Mac use pandoc for these formats; pandoc does not
 * run in a browser, so Feder4Web writes the files itself.
 *
 * Covered: headings, paragraphs, bold/italic/strikethrough/inline code, links, bulleted and
 * numbered lists (nested), task lists, quotes, code blocks, tables with alignment, rules and
 * footnotes. Raw HTML is left out; images become their alt text (as in the preview).
 */

export interface Span {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
  link?: string;
}
export type Inline = Span | { break: true } | { footnote: number };

export type Align = 'left' | 'center' | 'right' | '';

export interface ListItem {
  task?: 'open' | 'done';
  blocks: Block[];
}

export type Block =
  | { type: 'heading'; level: number; inlines: Inline[] }
  | { type: 'paragraph'; inlines: Inline[] }
  | { type: 'list'; ordered: boolean; start: number; items: ListItem[] }
  | { type: 'quote'; blocks: Block[] }
  | { type: 'code'; text: string }
  /** Mermaid diagram; `image` is filled in before writing (falls back to the code). */
  | { type: 'diagram'; code: string; image?: Raster }
  | { type: 'table'; align: Align[]; header: Inline[][]; rows: Inline[][][] }
  | { type: 'rule' };

export interface OfficeDoc {
  title: string;
  blocks: Block[];
  /** Footnote number (1-based) → content. */
  footnotes: Map<number, Block[]>;
}


const md = new MarkdownIt({ html: true, linkify: true, typographer: false }).use(footnote);

type Token = ReturnType<typeof md.parse>[number];

const REMOTE = /^(https?:)?\/\//i;
const EXTERNAL = /^(https?:|mailto:)/i;

function inlines(token: Token | undefined): Inline[] {
  const out: Inline[] = [];
  const style = { bold: 0, italic: 0, strike: 0 };
  let link: string | undefined;
  const push = (text: string, extra: Partial<Span> = {}) => {
    if (!text) return;
    out.push({
      text,
      ...(style.bold ? { bold: true } : {}),
      ...(style.italic ? { italic: true } : {}),
      ...(style.strike ? { strike: true } : {}),
      ...(link ? { link } : {}),
      ...extra,
    });
  };
  for (const c of token?.children ?? []) {
    switch (c.type) {
      case 'text': push(c.content); break;
      case 'softbreak': push(' '); break;
      case 'hardbreak': out.push({ break: true }); break;
      case 'strong_open': style.bold++; break;
      case 'strong_close': style.bold--; break;
      case 'em_open': style.italic++; break;
      case 'em_close': style.italic--; break;
      case 's_open': style.strike++; break;
      case 's_close': style.strike--; break;
      case 'code_inline': push(c.content, { code: true }); break;
      case 'link_open': {
        const href = String(c.attrGet('href') ?? '');
        link = EXTERNAL.test(href) ? href : undefined;
        break;
      }
      case 'link_close': link = undefined; break;
      case 'image': {
        const src = String(c.attrGet('src') ?? '');
        const alt = c.content || c.children?.map((x: Token) => x.content).join('') || '';
        push(REMOTE.test(src) ? t('preview.remoteImage', alt) : t('preview.localImage', alt), { italic: true });
        break;
      }
      case 'footnote_ref': out.push({ footnote: (c.meta as { id: number }).id + 1 }); break;
      default: break; // html_inline and other raw markup is left out
    }
  }
  return out;
}

function alignOf(token: Token): Align {
  const m = /text-align:\s*(left|center|right)/.exec(String(token.attrGet('style') ?? ''));
  return (m?.[1] as Align) ?? '';
}

/** Parses block tokens from `i` until a token of type `stop`; returns the blocks and the next index. */
function parseBlocks(tokens: Token[], i: number, stop: string | null, doc: OfficeDoc): [Block[], number] {
  const blocks: Block[] = [];
  while (i < tokens.length) {
    const tok = tokens[i];
    if (stop && tok.type === stop) return [blocks, i + 1];
    switch (tok.type) {
      case 'heading_open':
        blocks.push({ type: 'heading', level: Number(tok.tag.slice(1)), inlines: inlines(tokens[i + 1]) });
        i += 3;
        continue;
      case 'paragraph_open': {
        blocks.push({ type: 'paragraph', inlines: inlines(tokens[i + 1]) });
        i += 2;
        while (i < tokens.length && tokens[i].type !== 'paragraph_close') i++; // skip footnote_anchor
        i++;
        continue;
      }
      case 'bullet_list_open':
      case 'ordered_list_open': {
        const ordered = tok.type === 'ordered_list_open';
        const close = ordered ? 'ordered_list_close' : 'bullet_list_close';
        const list: Block & { type: 'list' } = { type: 'list', ordered, start: Number(tok.attrGet('start') ?? 1), items: [] };
        i++;
        while (i < tokens.length && tokens[i].type !== close) {
          if (tokens[i].type === 'list_item_open') {
            const [itemBlocks, next] = parseBlocks(tokens, i + 1, 'list_item_close', doc);
            list.items.push(taskItem(itemBlocks));
            i = next;
          } else i++;
        }
        blocks.push(list);
        i++;
        continue;
      }
      case 'blockquote_open': {
        const [inner, next] = parseBlocks(tokens, i + 1, 'blockquote_close', doc);
        blocks.push({ type: 'quote', blocks: inner });
        i = next;
        continue;
      }
      case 'fence':
        if (tok.info.trim().split(/\s+/)[0].toLowerCase() === 'mermaid') {
          blocks.push({ type: 'diagram', code: tok.content.replace(/\n$/, '') });
          break;
        }
        blocks.push({ type: 'code', text: tok.content.replace(/\n$/, '') });
        break;
      case 'code_block':
        blocks.push({ type: 'code', text: tok.content.replace(/\n$/, '') });
        break;
      case 'hr':
        blocks.push({ type: 'rule' });
        break;
      case 'table_open': {
        const table: Block & { type: 'table' } = { type: 'table', align: [], header: [], rows: [] };
        let row: Inline[][] | null = null;
        let inHead = false;
        i++;
        while (i < tokens.length && tokens[i].type !== 'table_close') {
          const c = tokens[i];
          if (c.type === 'thead_open') inHead = true;
          else if (c.type === 'thead_close') inHead = false;
          else if (c.type === 'tr_open') row = [];
          else if (c.type === 'tr_close' && row) {
            if (inHead) table.header = row;
            else table.rows.push(row);
            row = null;
          } else if ((c.type === 'th_open' || c.type === 'td_open') && row) {
            if (inHead) table.align.push(alignOf(c));
            row.push(inlines(tokens[i + 1]));
          }
          i++;
        }
        blocks.push(table);
        break;
      }
      case 'footnote_block_open': {
        i++;
        while (i < tokens.length && tokens[i].type !== 'footnote_block_close') {
          if (tokens[i].type === 'footnote_open') {
            const id = (tokens[i].meta as { id: number }).id + 1;
            const [inner, next] = parseBlocks(tokens, i + 1, 'footnote_close', doc);
            doc.footnotes.set(id, inner);
            i = next;
          } else i++;
        }
        break;
      }
      default:
        break; // html_block and friends are left out
    }
    i++;
  }
  return [blocks, i];
}

/** "- [ ] text" / "- [x] text": the task box becomes a flag on the item. */
function taskItem(blocks: Block[]): ListItem {
  const first = blocks[0];
  if (first?.type === 'paragraph') {
    const span = first.inlines[0];
    if (span && 'text' in span) {
      const m = /^\[([ xX])\]\s+/.exec(span.text);
      if (m) {
        span.text = span.text.slice(m[0].length);
        return { task: m[1] === ' ' ? 'open' : 'done', blocks };
      }
    }
  }
  return { blocks };
}

export function toOfficeDoc(markdown: string, title: string): OfficeDoc {
  const doc: OfficeDoc = { title, blocks: [], footnotes: new Map() };
  const tokens = md.parse(markdown, {});
  [doc.blocks] = parseBlocks(tokens, 0, null, doc);
  return doc;
}

/** XML text escaping; drops characters XML 1.0 does not allow. */
export function xml(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

export const TASK_BOX = { open: '☐ ', done: '☑ ' } as const;

/**
 * Printed size of a diagram in cm: its natural size at 96 dpi, scaled down to fit the
 * text area of an A4 page with 20 mm margins (17 × 23 cm).
 */
export function diagramSizeCm(width: number, height: number): { w: number; h: number } {
  let w = (width / 96) * 2.54;
  let h = (height / 96) * 2.54;
  const scale = Math.min(1, 17 / w, 23 / h);
  w *= scale;
  h *= scale;
  return { w, h };
}
