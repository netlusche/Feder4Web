import { EditorSelection, type ChangeSpec, type SelectionRange } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { t } from '../i18n';

/**
 * Formatting commands of the formatting bar and the shortcuts.
 * All of them dispatch with userEvent "format", which Hemingway mode lets through
 * (as in Feder: formatting still works, only deleting is disabled).
 */
const FORMAT = { userEvent: 'format', scrollIntoView: true } as const;

function done(view: EditorView): boolean {
  view.focus();
  return true;
}

/** Toggles an inline marker (**, *, ~~, `) around each selection, or inserts a placeholder. */
export function toggleInline(view: EditorView, marker: string, placeholder: string): boolean {
  const { state } = view;
  const len = marker.length;
  const tr = state.changeByRange((range) => {
    const text = state.sliceDoc(range.from, range.to);
    const before = state.sliceDoc(range.from - len, range.from);
    const after = state.sliceDoc(range.to, range.to + len);

    // Markers right outside the selection: remove them.
    if (!range.empty && before === marker && after === marker && !isLongerMarker(state.sliceDoc(range.from - len - 1, range.from - len), marker)) {
      return {
        changes: [
          { from: range.from - len, to: range.from },
          { from: range.to, to: range.to + len },
        ],
        range: EditorSelection.range(range.from - len, range.to - len),
      };
    }
    // Markers inside the selection: remove them.
    if (text.length >= 2 * len && text.startsWith(marker) && text.endsWith(marker)) {
      const inner = text.slice(len, text.length - len);
      return {
        changes: { from: range.from, to: range.to, insert: inner },
        range: EditorSelection.range(range.from, range.from + inner.length),
      };
    }
    if (range.empty) {
      const insert = marker + placeholder + marker;
      return {
        changes: { from: range.from, insert },
        range: EditorSelection.range(range.from + len, range.from + len + placeholder.length),
      };
    }
    return {
      changes: [
        { from: range.from, insert: marker },
        { from: range.to, insert: marker },
      ],
      range: EditorSelection.range(range.from + len, range.to + len),
    };
  });
  view.dispatch(state.update(tr, FORMAT));
  return done(view);
}

/** "*" must not unwrap the inner star of "**bold**". */
function isLongerMarker(charBefore: string, marker: string): boolean {
  return marker.length === 1 && charBefore === marker;
}

const HEADING = /^(#{1,6})\s+/;

export function setHeading(view: EditorView, level: number): boolean {
  const { state } = view;
  const changes: ChangeSpec[] = [];
  const seen = new Set<number>();
  let selection: EditorSelection | undefined;
  for (const range of state.selection.ranges) {
    const line = state.doc.lineAt(range.head);
    if (seen.has(line.number)) continue;
    seen.add(line.number);
    const match = HEADING.exec(line.text);
    const existing = match ? match[1].length : 0;
    const prefixLen = match ? match[0].length : 0;
    const insert = existing === level ? '' : '#'.repeat(level) + ' ';
    changes.push({ from: line.from, to: line.from + prefixLen, insert });
    if (line.text.trim() === '' && state.selection.ranges.length === 1) {
      const ph = t('ph.heading');
      changes.push({ from: line.to, insert: ph });
      const start = line.from + insert.length;
      selection = EditorSelection.single(start, start + ph.length);
    }
  }
  view.dispatch({ changes, selection, ...FORMAT });
  return done(view);
}

type LineKind = 'bullet' | 'numbered' | 'task' | 'quote';

const PATTERNS = {
  task: /^(\s*)[-*+] \[[ xX]\] /,
  bullet: /^(\s*)[-*+] (?!\[[ xX]\] )/,
  numbered: /^(\s*)\d+[.)] /,
  quote: /^> ?/,
};
const ANY_LIST = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] )/;

function selectedLines(view: EditorView) {
  const { state } = view;
  const lines = new Map<number, ReturnType<typeof state.doc.line>>();
  for (const range of state.selection.ranges) {
    const first = state.doc.lineAt(range.from).number;
    let last = state.doc.lineAt(range.to).number;
    // A selection that ends at the start of a line does not include that line.
    if (last > first && state.doc.line(last).from === range.to) last--;
    for (let n = first; n <= last; n++) lines.set(n, state.doc.line(n));
  }
  const all = [...lines.values()];
  const nonEmpty = all.filter((l) => l.text.trim() !== '');
  return nonEmpty.length ? nonEmpty : all;
}

/** Lists and quotes apply to all selected lines and are removed by clicking again (as in Feder). */
export function toggleLines(view: EditorView, kind: LineKind): boolean {
  const lines = selectedLines(view);
  const allHave = lines.every((l) => PATTERNS[kind].test(l.text));
  const changes: ChangeSpec[] = [];
  let number = 1;
  for (const line of lines) {
    if (kind === 'quote') {
      const m = PATTERNS.quote.exec(line.text);
      if (allHave && m) changes.push({ from: line.from, to: line.from + m[0].length });
      else if (!allHave && !m) changes.push({ from: line.from, insert: '> ' });
      continue;
    }
    const m = ANY_LIST.exec(line.text);
    const indent = m ? m[1] : '';
    const from = line.from + indent.length;
    const to = m ? line.from + m[0].length : from;
    if (allHave) {
      changes.push({ from, to });
    } else {
      const prefix = kind === 'bullet' ? '- ' : kind === 'task' ? '- [ ] ' : `${number++}. `;
      changes.push({ from, to, insert: prefix });
    }
  }
  view.dispatch({ changes, ...FORMAT });
  return done(view);
}

function replaceSelection(view: EditorView, build: (range: SelectionRange, text: string) => { insert: string; select: [number, number] }) {
  const { state } = view;
  const tr = state.changeByRange((range) => {
    const { insert, select } = build(range, state.sliceDoc(range.from, range.to));
    return {
      changes: { from: range.from, to: range.to, insert },
      range: EditorSelection.range(range.from + select[0], range.from + select[1]),
    };
  });
  view.dispatch(state.update(tr, FORMAT));
  return done(view);
}

export function insertLink(view: EditorView): boolean {
  return replaceSelection(view, (_range, text) => {
    if (/^(https?:\/\/|mailto:)\S+$/.test(text)) {
      const label = t('ph.linkText');
      return { insert: `[${label}](${text})`, select: [1, 1 + label.length] };
    }
    if (text) {
      const url = 'https://';
      return { insert: `[${text}](${url})`, select: [text.length + 3, text.length + 3 + url.length] };
    }
    const label = t('ph.linkText');
    return { insert: `[${label}](https://)`, select: [1, 1 + label.length] };
  });
}

export function insertImage(view: EditorView): boolean {
  return replaceSelection(view, (_range, text) => {
    const alt = text || t('ph.imageAlt');
    return { insert: `![${alt}](${t('ph.imagePath')})`, select: [2, 2 + alt.length] };
  });
}

/** Inserts a block on its own lines, with blank lines around it. */
function insertBlock(view: EditorView, block: string, select: [number, number]) {
  const { state } = view;
  const range = state.selection.main;
  const startLine = state.doc.lineAt(range.from);
  const endLine = state.doc.lineAt(range.to);
  const before = startLine.from === 0 ? '' : state.doc.line(startLine.number - 1).text.trim() === '' && startLine.text.trim() === '' ? '' : '\n';
  const lead = startLine.text.trim() === '' ? before : '\n\n';
  const from = startLine.text.trim() === '' ? startLine.from : endLine.to;
  const insert = lead + block + '\n';
  view.dispatch({
    changes: { from, to: startLine.text.trim() === '' ? startLine.to : endLine.to, insert },
    selection: EditorSelection.single(from + lead.length + select[0], from + lead.length + select[1]),
    ...FORMAT,
  });
  return done(view);
}

export function insertTable(view: EditorView): boolean {
  const table = t('ph.table');
  const firstCell = table.indexOf('|') + 2;
  const cellEnd = table.indexOf(' |', firstCell);
  return insertBlock(view, table, [firstCell, cellEnd]);
}

export function insertCodeBlock(view: EditorView): boolean {
  const { state } = view;
  const range = state.selection.main;
  if (!range.empty) {
    const from = state.doc.lineAt(range.from).from;
    const to = state.doc.lineAt(range.to).to;
    const text = state.sliceDoc(from, to);
    view.dispatch({
      changes: { from, to, insert: '```\n' + text + '\n```' },
      selection: EditorSelection.cursor(from + 3),
      ...FORMAT,
    });
    return done(view);
  }
  return insertBlock(view, '```\n\n```', [4, 4]);
}

/** A Mermaid diagram: an example flowchart, or the selected lines as a diagram block (as in Feder). */
export function insertDiagram(view: EditorView): boolean {
  const { state } = view;
  const range = state.selection.main;
  if (!range.empty) {
    const from = state.doc.lineAt(range.from).from;
    const to = state.doc.lineAt(range.to).to;
    const text = state.sliceDoc(from, to);
    view.dispatch({
      changes: { from, to, insert: '```mermaid\n' + text + '\n```' },
      selection: EditorSelection.cursor(from + 11),
      ...FORMAT,
    });
    return done(view);
  }
  const example = '```mermaid\n' + t('ph.diagram') + '\n```';
  return insertBlock(view, example, [11, 11]);
}

export type ActionId =
  | 'bold' | 'italic' | 'strike' | 'code'
  | 'h1' | 'h2' | 'h3' | 'bullet' | 'numbered' | 'task' | 'quote'
  | 'link' | 'image' | 'table' | 'codeblock' | 'diagram';

export interface FormatAction {
  id: ActionId;
  key: string; // CodeMirror key notation
  group: 'text' | 'structure' | 'insert';
  run: (view: EditorView) => boolean;
}

/** Shortcuts as in Feder4Mac (⌘ on Apple devices, Ctrl elsewhere). */
export const formatActions: FormatAction[] = [
  { id: 'bold', key: 'Mod-b', group: 'text', run: (v) => toggleInline(v, '**', t('ph.bold')) },
  { id: 'italic', key: 'Mod-i', group: 'text', run: (v) => toggleInline(v, '*', t('ph.italic')) },
  { id: 'strike', key: 'Mod-Shift-x', group: 'text', run: (v) => toggleInline(v, '~~', t('ph.strike')) },
  { id: 'code', key: 'Mod-Shift-c', group: 'text', run: (v) => toggleInline(v, '`', t('ph.code')) },
  { id: 'h1', key: 'Mod-1', group: 'structure', run: (v) => setHeading(v, 1) },
  { id: 'h2', key: 'Mod-2', group: 'structure', run: (v) => setHeading(v, 2) },
  { id: 'h3', key: 'Mod-3', group: 'structure', run: (v) => setHeading(v, 3) },
  { id: 'bullet', key: 'Mod-Shift-l', group: 'structure', run: (v) => toggleLines(v, 'bullet') },
  { id: 'numbered', key: 'Mod-Shift-n', group: 'structure', run: (v) => toggleLines(v, 'numbered') },
  { id: 'task', key: 'Mod-Shift-o', group: 'structure', run: (v) => toggleLines(v, 'task') },
  { id: 'quote', key: "Mod-'", group: 'structure', run: (v) => toggleLines(v, 'quote') },
  { id: 'link', key: 'Mod-k', group: 'insert', run: insertLink },
  { id: 'image', key: 'Mod-Shift-i', group: 'insert', run: insertImage },
  { id: 'table', key: 'Mod-Shift-t', group: 'insert', run: insertTable },
  { id: 'codeblock', key: 'Mod-Alt-c', group: 'insert', run: insertCodeBlock },
  { id: 'diagram', key: 'Mod-Shift-m', group: 'insert', run: insertDiagram },
];
