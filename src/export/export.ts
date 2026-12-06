import previewCss from '../styles/preview.css?raw';
import { renderMarkdown } from '../preview/render';
import { download } from '../library/files';
import { lang } from '../i18n';
import { toOfficeDoc, type Block, type OfficeDoc } from './office';
import { withDiagrams, diagramPng } from '../preview/diagrams';
import { buildDocx } from './docx';
import { buildOdt } from './odt';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/** Standalone HTML page with the preview style embedded (light and dark). */
export async function exportHtml(markdown: string, title: string, fileName: string): Promise<void> {
  const body = await withDiagrams(renderMarkdown(markdown), 'light');
  const page = `<!doctype html>
<html lang="${lang()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Feder4Web">
<title>${escapeHtml(title)}</title>
<style>
${previewCss}
body { margin: 0; background: #fff; }
@media (prefers-color-scheme: dark) {
  body { background: #1d1d20; }
  .preview .mermaid-block svg { background: #fff; border-radius: 8px; padding: 8px; }
}
</style>
</head>
<body>
<article class="preview">
${body}
</article>
</body>
</html>
`;
  download(new Blob([page], { type: 'text/html;charset=utf-8' }), fileName);
}

/**
 * PDF via the browser's print dialog ("Save as PDF"): A4, 20 mm margins, set like the preview.
 * print.css shows only the print copy; the live preview stays untouched.
 */
export async function exportPdf(markdown: string, title: string): Promise<void> {
  const html = await withDiagrams(renderMarkdown(markdown), 'light');
  const host = document.createElement('div');
  host.id = 'print-root';
  host.innerHTML = `<article class="preview">${html}</article>`;
  document.body.append(host);
  const previousTitle = document.title;
  document.title = title; // becomes the suggested PDF file name
  const cleanup = () => {
    host.remove();
    document.title = previousTitle;
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // Safari needs a frame to lay out the print copy before the dialog opens.
  requestAnimationFrame(() => window.print());
}

export function exportMarkdown(markdown: string, fileName: string): void {
  download(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), fileName);
}

function officeLanguage(): string {
  return lang() === 'de' ? 'de-DE' : 'en-US';
}

/**
 * Draws every Mermaid diagram of the document as PNG. A diagram that cannot be drawn stays
 * a code block (its Mermaid source), so nothing is lost.
 */
async function rasterizeDiagrams(doc: OfficeDoc): Promise<OfficeDoc> {
  const visit = async (blocks: Block[]): Promise<void> => {
    for (const block of blocks) {
      if (block.type === 'diagram') {
        try {
          block.image = await diagramPng(block.code);
        } catch {
          block.image = undefined;
        }
      } else if (block.type === 'quote') await visit(block.blocks);
      else if (block.type === 'list') for (const item of block.items) await visit(item.blocks);
    }
  };
  await visit(doc.blocks);
  for (const note of doc.footnotes.values()) await visit(note);
  return doc;
}

/** Word (.docx), written in the browser (no pandoc). */
export async function exportDocx(markdown: string, title: string, fileName: string): Promise<void> {
  const data = buildDocx(await rasterizeDiagrams(toOfficeDoc(markdown, title)), officeLanguage());
  download(new Blob([data as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), fileName);
}

/** OpenDocument Text (.odt), written in the browser (no pandoc). */
export async function exportOdt(markdown: string, title: string, fileName: string): Promise<void> {
  const data = buildOdt(await rasterizeDiagrams(toOfficeDoc(markdown, title)), officeLanguage());
  download(new Blob([data as BlobPart], { type: 'application/vnd.oasis.opendocument.text' }), fileName);
}
