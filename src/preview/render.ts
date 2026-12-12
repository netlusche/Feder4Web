import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import taskLists from 'markdown-it-task-lists';
import DOMPurify from 'dompurify';
import { t } from '../i18n';
import { isMermaidInfo } from './diagrams';

/**
 * Markdown → safe HTML, like Feder's preview: tables, task lists, strikethrough, autolinks
 * and footnotes. Block elements carry data-line (first source line, 1-based) so the preview
 * can follow the editor's scroll position.
 *
 * Privacy as in Feder4Mac: no images from the internet (the alt text is shown instead),
 * scripts never run (DOMPurify removes them), links open outside the app.
 */
const md = new MarkdownIt({ html: true, linkify: true, typographer: false })
  .use(footnote)
  .use(taskLists, { enabled: false, label: true });

md.core.ruler.push('source_lines', (state) => {
  for (const token of state.tokens) {
    if (token.map && token.nesting !== -1 && token.block) {
      token.attrSet('data-line', String(token.map[0] + 1));
    }
  }
});

/** ```mermaid blocks become placeholders; preview/diagrams.ts draws them. */
const defaultFence = md.renderer.rules.fence!;
md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  if (!isMermaidInfo(token.info)) return defaultFence(tokens, idx, options, env, self);
  const line = token.attrGet('data-line');
  return `<div class="mermaid-block" role="img" aria-label="${md.utils.escapeHtml(t('preview.diagram'))}"${line ? ` data-line="${line}"` : ''}><pre><code>${md.utils.escapeHtml(token.content)}</code></pre></div>\n`;
};

const REMOTE = /^(https?:)?\/\//i;

/**
 * Runs inside DOMPurify's inert document, before anything reaches the page: images are
 * replaced by their alt text here, so the browser never starts loading them.
 */
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') ?? '';
    if (!href.startsWith('#')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  }
  if (node.tagName === 'IMG') {
    const src = node.getAttribute('src') ?? '';
    if (src.startsWith('data:image/')) return;
    const alt = node.getAttribute('alt') ?? '';
    const span = node.ownerDocument.createElement('span');
    span.className = 'image-placeholder';
    span.textContent = REMOTE.test(src) ? t('preview.remoteImage', alt) : t('preview.localImage', alt);
    node.replaceWith(span);
  }
});

export function renderMarkdown(text: string): string {
  const raw = md.render(text);
  const fragment = DOMPurify.sanitize(raw, {
    RETURN_DOM_FRAGMENT: true,
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['style', 'form', 'iframe', 'object', 'embed', 'picture', 'source', 'video', 'audio'],
    FORBID_ATTR: ['srcset', 'background', 'poster'],
  }) as DocumentFragment;
  const wrapper = document.createElement('div');
  wrapper.append(fragment);
  return wrapper.innerHTML;
}
