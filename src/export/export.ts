import previewCss from '../styles/preview.css?raw';
import { renderMarkdown } from '../preview/render';
import { download } from '../library/files';
import { lang } from '../i18n';
import { toOfficeDoc } from './office';
import { buildDocx } from './docx';
import { buildOdt } from './odt';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/** Standalone HTML page with the preview style embedded (light and dark). */
export function exportHtml(markdown: string, title: string, fileName: string): void {
  const body = renderMarkdown(markdown);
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
@media (prefers-color-scheme: dark) { body { background: #1d1d20; } }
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
export function exportPdf(markdown: string, title: string): void {
  const host = document.createElement('div');
  host.id = 'print-root';
  host.innerHTML = `<article class="preview">${renderMarkdown(markdown)}</article>`;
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

/** Word (.docx), written in the browser (no pandoc). */
export function exportDocx(markdown: string, title: string, fileName: string): void {
  const data = buildDocx(toOfficeDoc(markdown, title), officeLanguage());
  download(new Blob([data as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), fileName);
}

/** OpenDocument Text (.odt), written in the browser (no pandoc). */
export function exportOdt(markdown: string, title: string, fileName: string): void {
  const data = buildOdt(toOfficeDoc(markdown, title), officeLanguage());
  download(new Blob([data as BlobPart], { type: 'application/vnd.oasis.opendocument.text' }), fileName);
}
