import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import taskLists from 'markdown-it-task-lists';
import DOMPurify from 'dompurify';
import { t } from '../i18n';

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

const REMOTE = /^(https?:)?\/\//i;

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') ?? '';
    if (!href.startsWith('#')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  }
});

function replaceImages(root: HTMLElement): void {
  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') ?? '';
    if (src.startsWith('data:image/')) return;
    const alt = img.getAttribute('alt') ?? '';
    const span = document.createElement('span');
    span.className = 'image-placeholder';
    span.textContent = REMOTE.test(src) ? t('preview.remoteImage', alt) : t('preview.localImage', alt);
    img.replaceWith(span);
  });
}

export function renderMarkdown(text: string): string {
  const raw = md.render(text);
  const fragment = DOMPurify.sanitize(raw, {
    RETURN_DOM_FRAGMENT: true,
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['style', 'form', 'iframe', 'object', 'embed'],
  }) as DocumentFragment;
  const wrapper = document.createElement('div');
  wrapper.append(fragment);
  replaceImages(wrapper);
  return wrapper.innerHTML;
}
