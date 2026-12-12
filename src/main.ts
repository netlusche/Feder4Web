import './styles/app.css';
import './styles/preview.css';
import './styles/print.css';

import { EditorView } from '@codemirror/view';
import { openSearchPanel } from '@codemirror/search';
import { t, translateDom, editorPhrases, onLanguageChange, setLanguage, formatNumber, lang } from './i18n';
import { settings } from './app/settings';
import { isApple, isStandalone, shortcutLabel } from './app/platform';
import { Layout, type View } from './app/layout';
import { createEditor } from './editor/setup';
import { formatActions, type ActionId } from './editor/actions';
import { count, position } from './editor/stats';
import { renderMarkdown } from './preview/render';
import { hydrateDiagrams, screenLook, shownPictures } from './preview/diagrams';
import { ScrollSync } from './preview/scrollsync';
import { db, newDoc, docTitle, requestPersistence, type Doc } from './library/db';
import { openFile, readDroppedFile, saveToFile, fileNameFor, hasFileAccess, writeIfPermitted } from './library/files';
import { exportHtml, exportPdf, exportMarkdown, exportDocx, exportOdt } from './export/export';
import { registerServiceWorker } from './pwa/register';
import { installPlatform, canPrompt, promptInstall } from './pwa/install';
import { toast, openDialog, openMenu, closeMenu, enableMenuKeys, type MenuEntry } from './ui/ui';
import welcomeDe from './content/welcome.de.md?raw';
import welcomeEn from './content/welcome.en.md?raw';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const shell = $('shell');
const editorHost = $('editor');
const editorPane = $('editor-pane');
const previewPane = $('preview-pane');
const previewScroll = $('preview-scroll');
const preview = $('preview');
const docList = $('doc-list');
const titleEl = $('doc-title');
const saveState = $('save-state');
const statsEl = $<HTMLButtonElement>('stats');
const goalEl = $('goal');
const goalText = $('goal-text');
const goalFill = $('goal-fill');
const focusBtn = $<HTMLButtonElement>('focus-btn');
const hemingwayBtn = $<HTMLButtonElement>('hemingway-btn');
const formatBar = $('format-bar');
const menu = $('menu');
const formatMore = $('format-more');
const menuBtn = $<HTMLButtonElement>('menu-btn');
const fileInput = $<HTMLInputElement>('file-input');

translateDom();
enableMenuKeys(menu);
enableMenuKeys(formatMore);

/* ================= Editor ================= */

let current: Doc | null = null;
let docs: Doc[] = [];

const editor = createEditor(
  editorHost,
  {
    onDocChange: () => {
      scheduleSave();
      schedulePreview();
      scheduleStats();
    },
    onSelection: () => {
      scheduleStats();
      scheduleSelectionSave();
    },
    onHemingwayBlocked: () => toast(t('hemingway.blocked'), { id: 'hemingway', duration: 2500 }),
    extraKeys: [],
  },
  editorPhrases(),
  t('editor.placeholder'),
);
const view = editor.view;

/* ================= Preview ================= */

const sync = new ScrollSync(view, previewScroll);
let previewTimer = 0;

function renderPreview(): void {
  const text = view.state.doc.toString();
  const previous = shownPictures(preview);
  preview.innerHTML = text.trim() ? renderMarkdown(text) : `<p class="empty">${t('preview.empty')}</p>`;
  const resync = () => {
    sync.invalidate();
    if (typeof layout !== 'undefined' && layout.effective === 'split') sync.syncPreview();
  };
  resync();
  void hydrateDiagrams(preview, screenLook(), resync, previous);
}

// Diagrams follow light and dark mode.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => renderPreview());

function schedulePreview(): void {
  clearTimeout(previewTimer);
  // Short texts update at once, long ones a little later so typing stays smooth.
  previewTimer = window.setTimeout(renderPreview, view.state.doc.length > 50_000 ? 300 : 120);
}

let scrollFrame = 0;
view.scrollDOM.addEventListener('scroll', () => {
  if (layout.effective !== 'split') return;
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(() => sync.syncPreview());
}, { passive: true });

new ResizeObserver(() => sync.invalidate()).observe(preview);

// Footnotes jump inside the preview; other links open outside the app (target=_blank).
preview.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('a');
  if (!a) return;
  const href = a.getAttribute('href') ?? '';
  if (href.startsWith('#')) {
    e.preventDefault();
    const target = preview.querySelector(`[id="${CSS.escape(decodeURIComponent(href.slice(1)))}"]`);
    target?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
});

/* ================= Layout ================= */

const layout: Layout = new Layout(shell, {
  capture() {
    const before = layout?.effective ?? 'split';
    const editorLine = before !== 'preview' ? sync.editorTopLine() : null;
    const previewLine = before !== 'editor' ? sync.previewTopLine() : null;
    const hadFocus = view.hasFocus;
    return () => {
      const now = layout.effective;
      sync.invalidate();
      if (now !== 'preview') {
        view.requestMeasure();
        const line = editorLine ?? previewLine;
        if (layout.focusMode) {
          // Typewriter: the cursor line sits in the middle.
          view.dispatch({ effects: EditorView.scrollIntoView(view.state.selection.main.head, { y: 'center' }) });
        } else if (line !== null && before !== now) {
          const n = Math.min(view.state.doc.lines, Math.max(1, Math.floor(line)));
          view.dispatch({ effects: EditorView.scrollIntoView(view.state.doc.line(n).from, { y: 'start' }) });
        }
        if (hadFocus) view.focus();
      }
      if (now === 'split') requestAnimationFrame(() => sync.syncPreview());
      else if (now === 'preview') {
        const line = editorLine ?? previewLine;
        if (line !== null) previewScroll.scrollTop = Math.max(0, sync.previewOffsetFor(line) - 8);
      }
    };
  },
  changed(l) {
    const v = l.effective;
    editorPane.inert = v === 'preview';
    previewPane.inert = v === 'editor';
    document.querySelectorAll<HTMLButtonElement>('#view-switch button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.view === v));
    });
    const lib = $('library');
    const libOpen = l.libraryVisible && !l.focusMode;
    lib.inert = !libOpen;
    $('lib-toggle').setAttribute('aria-expanded', String(libOpen));
    $('backdrop').hidden = !(libOpen && l.tier === 'medium');
  },
});

document.querySelectorAll<HTMLButtonElement>('#view-switch button').forEach((b) => {
  b.addEventListener('click', () => layout.setView(b.dataset.view as View));
});

/* Draggable divider between editor and preview. */
function setRatio(r: number): void {
  const ratio = Math.min(0.8, Math.max(0.2, r));
  shell.style.setProperty('--split', String(ratio));
  settings.set('splitRatio', ratio);
  const divider = document.getElementById('divider')!;
  divider.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
}
setRatio(settings.get('splitRatio'));
{
  const divider = $('divider');
  const panes = $('panes');
  divider.addEventListener('pointerdown', (e) => {
    divider.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const r = panes.getBoundingClientRect();
      setRatio((ev.clientX - r.left) / r.width);
    };
    const up = () => {
      divider.removeEventListener('pointermove', move);
      divider.removeEventListener('pointerup', up);
      sync.invalidate();
      sync.syncPreview();
    };
    divider.addEventListener('pointermove', move);
    divider.addEventListener('pointerup', up);
  });
  divider.addEventListener('dblclick', () => setRatio(0.5));
  divider.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const r = settings.get('splitRatio');
    if (e.key === 'ArrowLeft') setRatio(r - step);
    else if (e.key === 'ArrowRight') setRatio(r + step);
    else return;
    e.preventDefault();
  });
}

/* Library visibility */
$('lib-toggle').addEventListener('click', () => layout.toggleLibrary());
$('lib-close').addEventListener('click', () => layout.toggleLibrary(false));
$('backdrop').addEventListener('click', () => layout.toggleLibrary(false));

/* iOS keyboard: keep the bars above the on-screen keyboard. */
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => {
    document.documentElement.style.setProperty('--vvh', `${vv.height}px`);
    document.documentElement.style.setProperty('--vvtop', `${vv.offsetTop}px`);
  };
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
  fit();
}

/* ================= Font size ================= */

function setFontSize(px: number): void {
  const size = Math.min(28, Math.max(12, Math.round(px)));
  shell.style.setProperty('--editor-font', `${size}px`);
  settings.set('fontSize', size);
  view.requestMeasure();
}
setFontSize(settings.get('fontSize'));

/* ================= Modes ================= */

function setFocus(on: boolean): void {
  settings.set('focus', on);
  editor.setFocusMode(on);
  layout.setFocusMode(on);
  renderModeButtons();
  if (on) view.focus();
}

function setHemingway(on: boolean): void {
  settings.set('hemingway', on);
  editor.setHemingway(on);
  renderModeButtons();
}

/** The two toggles at the top right, as in Feder4Mac. */
function renderModeButtons(): void {
  const set = (b: HTMLButtonElement, on: boolean, label: string, key: string) => {
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', label);
    b.title = `${label} (${shortcutLabel(key)})`;
  };
  set(focusBtn, settings.get('focus'), t('menu.focus'), 'Mod-d');
  set(hemingwayBtn, settings.get('hemingway'), t('menu.hemingway'), 'Mod-Shift-h');
}
focusBtn.addEventListener('click', () => setFocus(!settings.get('focus')));
hemingwayBtn.addEventListener('click', () => setHemingway(!settings.get('hemingway')));

/* ================= Formatting bar ================= */

const ICONS: Record<ActionId, string> = {
  bold: '<b>B</b>',
  italic: '<i>I</i>',
  strike: '<s>S</s>',
  code: '<svg viewBox="0 0 20 20"><path d="M7 6 3 10l4 4M13 6l4 4-4 4"/></svg>',
  h1: '<span class="h">H<sub>1</sub></span>',
  h2: '<span class="h">H<sub>2</sub></span>',
  h3: '<span class="h">H<sub>3</sub></span>',
  bullet: '<svg viewBox="0 0 20 20"><circle cx="4.5" cy="6" r="1.2" class="f"/><circle cx="4.5" cy="10" r="1.2" class="f"/><circle cx="4.5" cy="14" r="1.2" class="f"/><path d="M8 6h9M8 10h9M8 14h9"/></svg>',
  numbered: '<svg viewBox="0 0 20 20"><path d="M3.5 4.5h1.2v3.2M3.4 11.3c.3-.6 1.9-.6 1.9.4 0 .8-1.9 1.4-1.9 2.4h2M8 6h9M8 10h9M8 14h9"/></svg>',
  task: '<svg viewBox="0 0 20 20"><rect x="2.5" y="3.5" width="5" height="5" rx="1"/><path d="m3.6 6 1 1 1.8-2"/><rect x="2.5" y="11.5" width="5" height="5" rx="1"/><path d="M10 6h7M10 14h7"/></svg>',
  quote: '<svg viewBox="0 0 20 20"><path d="M4 4v12M8 7h9M8 10h9M8 13h6"/></svg>',
  link: '<svg viewBox="0 0 20 20"><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.8-2.8a3 3 0 0 0-4.2-4.2l-1 1M11.5 8.5a3 3 0 0 0-4.2 0l-2.8 2.8a3 3 0 0 0 4.2 4.2l1-1"/></svg>',
  image: '<svg viewBox="0 0 20 20"><rect x="2.5" y="4" width="15" height="12" rx="2"/><circle cx="7" cy="8" r="1.4"/><path d="m3 15 4.5-4.5 3 3 2-2L17 15"/></svg>',
  table: '<svg viewBox="0 0 20 20"><rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="M2.5 8h15M2.5 12h15M8 4v12M13 4v12"/></svg>',
  diagram: '<svg viewBox="0 0 20 20"><rect x="2.5" y="3" width="6" height="4.5" rx="1"/><rect x="11.5" y="12.5" width="6" height="4.5" rx="1"/><path d="M5.5 7.5v3.5a1.5 1.5 0 0 0 1.5 1.5h4.5"/><path d="m10 11 1.5 1.5L10 14"/></svg>',
  codeblock: '<svg viewBox="0 0 20 20"><rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M8 8 6 10l2 2M12 8l2 2-2 2"/></svg>',
};

const GROUPS = [
  { id: 'text', label: 'format.groupText' },
  { id: 'structure', label: 'format.groupStructure' },
  { id: 'insert', label: 'format.groupInsert' },
] as const;

function actionLabel(id: ActionId, key: string): string {
  return `${t(`format.${id}`)} (${shortcutLabel(key)})`;
}

function runAction(id: ActionId): void {
  if (layout.effective === 'preview') layout.setView(layout.canSplit ? 'split' : 'editor');
  formatActions.find((a) => a.id === id)?.run(view);
}

function renderFormatBar(): void {
  formatBar.replaceChildren();
  for (const group of GROUPS) {
    const g = document.createElement('div');
    g.className = `fgroup fgroup-${group.id}`;
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', t(group.label));
    for (const action of formatActions.filter((a) => a.group === group.id)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fbtn';
      b.dataset.action = action.id;
      b.innerHTML = ICONS[action.id];
      b.querySelector('svg')?.setAttribute('aria-hidden', 'true');
      b.title = actionLabel(action.id, action.key);
      b.setAttribute('aria-label', t(`format.${action.id}`));
      // Keep the editor's selection (and the iOS keyboard) while tapping a button.
      b.addEventListener('pointerdown', (e) => e.preventDefault());
      b.addEventListener('click', () => runAction(action.id));
      g.append(b);
    }
    formatBar.append(g);
  }
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'fbtn fmore';
  more.setAttribute('aria-haspopup', 'menu');
  more.setAttribute('aria-expanded', 'false');
  more.title = more.ariaLabel = t('format.more');
  more.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>';
  more.addEventListener('pointerdown', (e) => e.preventDefault());
  more.addEventListener('click', () => {
    const entries: MenuEntry[] = [];
    for (const group of GROUPS) {
      const hidden = formatActions.filter((a) => a.group === group.id && formatBar.querySelector<HTMLElement>(`[data-action="${a.id}"]`)?.offsetParent === null);
      if (!hidden.length) continue;
      if (entries.length) entries.push({ type: 'separator' });
      entries.push({ type: 'heading', label: t(group.label) });
      for (const a of hidden) {
        entries.push({ type: 'item', label: t(`format.${a.id}`), shortcut: shortcutLabel(a.key), run: () => runAction(a.id) });
      }
    }
    openMenu(formatMore, more, entries, 'start', true);
  });
  formatBar.append(more);
}

/* ================= Statistics ================= */

let statsTimer = 0;
let lastCounts = count('');

function scheduleStats(): void {
  clearTimeout(statsTimer);
  statsTimer = window.setTimeout(renderStats, view.state.doc.length > 100_000 ? 400 : 100);
}

function renderStats(): void {
  lastCounts = count(view.state.doc.toString());
  const { line, col } = position(view.state);
  const mode = settings.get('statsMode');
  statsEl.dataset.mode = mode;
  statsEl.innerHTML = '';
  const span = (cls: string, text: string, title?: string) => {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    if (title) s.title = title;
    statsEl.append(s);
  };
  span('st-pos', t('stats.positionShort', line, col), t('stats.position', line, col));
  span('st-words', t('stats.words', lastCounts.words, formatNumber(lastCounts.words)));
  span('st-chars', t('stats.chars', lastCounts.chars, formatNumber(lastCounts.chars)));
  span('st-minutes', t('stats.minutes', lastCounts.minutes));
  renderGoal();
}

/* ================= Writing goal (as in Feder 1.3.0) ================= */

/** Words in the text when it was opened, for "only words written in this session". */
const sessionStart = new Map<string, number>();
/** Texts that already showed the "goal reached" note in this session. */
const goalNoted = new Set<string>();

function renderGoal(): void {
  const on = settings.get('goalEnabled') && !!current;
  goalEl.hidden = !on;
  $('bottombar').classList.toggle('has-goal', on); // the bars compact earlier to make room
  if (!on || !current) return;
  const goal = Math.max(1, settings.get('goalWords'));
  const words = settings.get('goalMode') === 'session'
    ? Math.max(0, lastCounts.words - (sessionStart.get(current.id) ?? lastCounts.words))
    : lastCounts.words;
  const ratio = Math.min(1, words / goal);
  goalText.textContent = t('goal.label', formatNumber(words), formatNumber(goal));
  goalText.dataset.short = t('goal.short', formatNumber(words), formatNumber(goal));
  goalEl.title = goalText.textContent;
  goalFill.style.width = `${ratio * 100}%`;
  goalEl.dataset.level = ratio >= 1 ? 'done' : ratio >= 0.5 ? 'half' : 'low';
  const key = `${current.id}|${goal}|${settings.get('goalMode')}`;
  if (ratio >= 1 && !goalNoted.has(key)) {
    goalNoted.add(key);
    toast(t('goal.reached'), { id: 'goal' });
  }
}

statsEl.addEventListener('click', () => {
  const order = ['words', 'chars', 'minutes'] as const;
  settings.set('statsMode', order[(order.indexOf(settings.get('statsMode')) + 1) % order.length]);
  renderStats();
});

/* ================= Library ================= */

let saveTimer = 0;
let selectionTimer = 0;
let dirty = false;

function setSaveState(text: string): void {
  saveState.textContent = text;
}

function scheduleSave(): void {
  dirty = true;
  setSaveState(t('doc.saving'));
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void flush(), 600);
}

function scheduleSelectionSave(): void {
  clearTimeout(selectionTimer);
  selectionTimer = window.setTimeout(() => {
    if (!current) return;
    const { anchor, head } = view.state.selection.main;
    current.selection = { anchor, head };
    if (!dirty) void db.put(current).catch(() => undefined);
  }, 800);
}

async function flush(): Promise<void> {
  clearTimeout(saveTimer);
  if (!current || !dirty) return;
  dirty = false;
  const doc = current;
  doc.content = view.state.doc.toString();
  doc.updated = Date.now();
  const { anchor, head } = view.state.selection.main;
  doc.selection = { anchor, head };
  try {
    await db.put(doc);
    if (doc === current) setSaveState(t('doc.saved'));
    scheduleFileSave(doc);
  } catch {
    dirty = true;
    setSaveState('');
    toast(t('doc.saveFailed'), { id: 'save' });
  }
  updateTitle();
  renderLibrary();
}

/* Linked files are written two seconds after typing stops (Chromium, with permission). */
let fileTimer = 0;
let fileDoc: Doc | null = null;

function scheduleFileSave(doc: Doc): void {
  if (!settings.get('autoSaveFiles') || !doc.handle) return;
  clearTimeout(fileTimer);
  fileDoc = doc;
  fileTimer = window.setTimeout(() => void saveLinkedFile(), 1400); // + 600 ms library debounce
}

async function saveLinkedFile(): Promise<void> {
  clearTimeout(fileTimer);
  const doc = fileDoc;
  fileDoc = null;
  if (!doc?.handle) return;
  if (await writeIfPermitted(doc.handle, doc.content)) {
    if (doc === current && !dirty) setSaveState(t('doc.autoSaved'));
  }
}

function title(doc: Doc): string {
  return docTitle(doc, t('doc.untitled'));
}

function updateTitle(): void {
  if (!current) return;
  current.content = view.state.doc.toString();
  const name = title(current);
  titleEl.textContent = name;
  titleEl.title = current.fileName ? `${name} · ${t('library.file')}` : name;
  document.title = `${name} – Feder4Web`;
}

const dateFormat = () =>
  new Intl.DateTimeFormat(lang() === 'de' ? 'de-DE' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

function renderLibrary(): void {
  docs.sort((a, b) => b.updated - a.updated);
  docList.replaceChildren();
  if (!docs.length) {
    const li = document.createElement('li');
    li.className = 'doc-empty';
    li.textContent = t('library.empty');
    docList.append(li);
    return;
  }
  const fmt = dateFormat();
  for (const doc of docs) {
    const li = document.createElement('li');
    li.className = 'doc-item';
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'doc-open';
    if (doc === current) open.setAttribute('aria-current', 'true');
    const name = document.createElement('span');
    name.className = 'doc-name';
    name.textContent = title(doc);
    const meta = document.createElement('span');
    meta.className = 'doc-meta';
    meta.textContent = fmt.format(doc.updated) + (doc.fileName ? ` · ${doc.fileName}` : '');
    open.append(name, meta);
    open.addEventListener('click', () => void switchTo(doc));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'icon-btn doc-delete';
    del.title = t('library.delete');
    del.setAttribute('aria-label', `${t('library.delete')}: ${title(doc)}`);
    del.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 6h11M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6"/></svg>';
    del.addEventListener('click', () => confirmDelete(doc));
    li.append(open, del);
    docList.append(li);
  }
}

async function switchTo(doc: Doc): Promise<void> {
  if (doc !== current) {
    await flush();
    if (fileDoc) await saveLinkedFile();
    current = doc;
    settings.set('currentDoc', doc.id);
    editor.load(doc.content, doc.selection);
    sessionStart.set(doc.id, count(doc.content).words);
    dirty = false;
    setSaveState('');
    renderPreview();
    previewScroll.scrollTop = 0;
    renderStats();
    updateTitle();
    renderLibrary();
  }
  if (layout.tier !== 'wide') layout.toggleLibrary(false);
  if (layout.effective !== 'preview' && matchMedia('(pointer: fine)').matches) view.focus();
}

async function createDoc(content = '', file?: { name: string; handle?: FileSystemFileHandle }): Promise<void> {
  const doc = newDoc(content);
  if (file) {
    doc.fileName = file.name;
    doc.handle = file.handle;
  }
  docs.unshift(doc);
  try {
    await db.put(doc);
  } catch {
    // A file handle can't be stored in every browser: keep the text, drop the link.
    delete doc.handle;
    await db.put(doc).catch(() => undefined);
  }
  requestPersistence();
  await switchTo(doc);
}

function confirmDelete(doc: Doc): void {
  const name = title(doc);
  openDialog(t('library.deleteTitle'), `<p>${escape(t('library.deleteText', name))}</p>`, [
    { label: t('dialog.cancel') },
    {
      label: t('library.delete'),
      danger: true,
      run: async () => {
        await db.delete(doc.id);
        docs = docs.filter((d) => d !== doc);
        if (doc === current) {
          current = null;
          dirty = false;
          if (docs.length) await switchTo(docs[0]);
          else await createDoc();
        } else renderLibrary();
      },
    },
  ]);
}

function escape(s: string): string {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

$('lib-new').addEventListener('click', () => void createDoc());
$('lib-open').addEventListener('click', () => void openDocument());

async function openDocument(): Promise<void> {
  try {
    const file = await openFile(fileInput);
    if (!file) return;
    await createDoc(file.text, { name: file.name, handle: file.handle });
    toast(t('doc.imported', file.name));
  } catch {
    toast(t('doc.openFailed'));
  }
}

async function saveDocumentFile(): Promise<void> {
  if (!current) return;
  await flush();
  const doc = current;
  try {
    const result = await saveToFile(view.state.doc.toString(), doc.fileName ?? fileNameFor(title(doc), 'md'), doc.handle);
    if (!result) return;
    if (result !== 'downloaded') {
      doc.handle = result;
      doc.fileName = result.name;
      await db.put(doc).catch(() => undefined);
      updateTitle();
      renderLibrary();
      toast(t('doc.savedToFile', result.name));
    } else {
      toast(t('export.done', fileNameFor(title(doc), 'md')));
    }
  } catch {
    toast(t('doc.saveFailed'));
  }
}

/* Drag & drop a Markdown file onto the window */
shell.addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types.includes('Files')) {
    e.preventDefault();
    shell.classList.add('dropping');
  }
});
shell.addEventListener('dragleave', (e) => {
  if (e.target === shell || !shell.contains(e.relatedTarget as Node)) shell.classList.remove('dropping');
});
shell.addEventListener('drop', async (e) => {
  shell.classList.remove('dropping');
  const file = e.dataTransfer?.files?.[0];
  if (!file || !/\.(md|markdown|mdown|txt)$/i.test(file.name)) return;
  e.preventDefault();
  const opened = await readDroppedFile(file);
  await createDoc(opened.text, { name: opened.name });
  toast(t('doc.imported', opened.name));
});

/* ================= Dialogs ================= */

function showExport(): void {
  if (!current) return;
  const name = title(current);
  const body = document.createElement('div');
  body.className = 'export-options';
  const intro = document.createElement('p');
  intro.textContent = t('export.intro');
  body.append(intro);
  const options = [
    { label: t('export.pdf'), desc: t('export.pdfDesc'), run: async () => exportPdf(view.state.doc.toString(), name) },
    {
      label: t('export.docx'), desc: t('export.docxDesc'), run: async () => {
        await exportDocx(view.state.doc.toString(), name, fileNameFor(name, 'docx'));
        toast(t('export.done', fileNameFor(name, 'docx')));
      },
    },
    {
      label: t('export.odt'), desc: t('export.odtDesc'), run: async () => {
        await exportOdt(view.state.doc.toString(), name, fileNameFor(name, 'odt'));
        toast(t('export.done', fileNameFor(name, 'odt')));
      },
    },
    {
      label: t('export.html'), desc: t('export.htmlDesc'), run: async () => {
        await exportHtml(view.state.doc.toString(), name, fileNameFor(name, 'html'));
        toast(t('export.done', fileNameFor(name, 'html')));
      },
    },
    {
      label: t('export.md'), desc: t('export.mdDesc'), run: () => {
        exportMarkdown(view.state.doc.toString(), fileNameFor(name, 'md'));
        toast(t('export.done', fileNameFor(name, 'md')));
      },
    },
  ];
  const dialog = openDialog(t('export.title'), body, [{ label: t('dialog.cancel') }]);
  for (const o of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'export-option';
    b.innerHTML = `<strong>${escape(o.label)}</strong><span>${escape(o.desc)}</span>`;
    b.addEventListener('click', () => {
      dialog.close();
      void flush().then(o.run).catch(() => toast(t('export.failed')));
    });
    body.append(b);
  }
  body.querySelector<HTMLButtonElement>('.export-option')?.focus();
}

function installSection(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'install';
  const platform = installPlatform();
  if (platform === 'installed') {
    wrap.innerHTML = `<p>${t('install.done')}</p>`;
    return wrap;
  }
  const order = (['ios', 'mac', 'chromium'] as const).slice().sort((a, b) => Number(b === platform) - Number(a === platform));
  wrap.innerHTML =
    `<p>${t('install.intro')}</p><ul class="install-list">` +
    order.map((p) => `<li${p === platform ? ' class="current"' : ''}>${t(`install.${p}`)}</li>`).join('') +
    `</ul>${platform === 'other' ? `<p>${t('install.other')}</p>` : ''}<p class="muted">${t('install.data')}</p>`;
  if (canPrompt()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn primary';
    b.textContent = t('install.button');
    b.addEventListener('click', async () => {
      (document.getElementById('dialog') as HTMLDialogElement).close();
      await promptInstall();
    });
    wrap.append(b);
  }
  return wrap;
}

function showInstall(): void {
  openDialog(t('install.title'), installSection(), [{ label: t('dialog.close') }]);
}

/** The introduction text in the app language, shortcuts written for this device. */
function welcomeText(): string {
  return (lang() === 'de' ? welcomeDe : welcomeEn).replace(/\{mod\}([⇧⌥]*)([\w,])/g, (_m, mods: string, key: string) =>
    shortcutLabel(`Mod${mods.includes('⌥') ? '-Alt' : ''}${mods.includes('⇧') ? '-Shift' : ''}-${key.toLowerCase()}`),
  );
}

/**
 * As in Feder: the introduction is a document. An unchanged introduction in the library is
 * opened again; if it was edited or deleted, a fresh copy is created.
 */
async function showWelcome(): Promise<void> {
  settings.set('welcomed', true);
  const text = welcomeText();
  const existing = docs.find((d) => d.welcome && (d === current ? view.state.doc.toString() : d.content) === text);
  if (existing) {
    await switchTo(existing);
    return;
  }
  const doc = newDoc(text);
  doc.welcome = true;
  docs.unshift(doc);
  await db.put(doc).catch(() => undefined);
  await switchTo(doc);
}

/* ================= Preferences (as in Feder 1.3.0) ================= */

function showPreferences(): void {
  const body = document.createElement('div');
  body.className = 'prefs';
  const section = (title: string) => {
    const s = document.createElement('section');
    const h = document.createElement('h3');
    h.textContent = title;
    s.append(h);
    body.append(s);
    return s;
  };
  const hint = (text: string) => {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = text;
    return p;
  };
  const switchRow = (label: string, checked: boolean, onChange: (on: boolean) => void) => {
    const row = document.createElement('label');
    row.className = 'pref-row pref-switch';
    const text = document.createElement('span');
    text.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    row.append(text, input);
    return { row, input };
  };

  // Language
  const lang = section(t('prefs.language'));
  const select = document.createElement('select');
  select.className = 'pref-select';
  select.setAttribute('aria-label', t('prefs.language'));
  for (const [value, label] of [['system', t('lang.system')], ['de', t('lang.de')], ['en', t('lang.en')]] as const) {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    o.selected = settings.get('language') === value;
    select.append(o);
  }
  select.addEventListener('change', () => {
    setLanguage(select.value as 'system' | 'de' | 'en');
    showPreferences(); // re-open in the new language
  });
  lang.append(select, hint(t('prefs.languageHint')));

  // Writing goal
  const goal = section(t('prefs.goal'));
  const details = document.createElement('div');
  details.className = 'pref-details';
  const goalSwitch = switchRow(t('prefs.goalShow'), settings.get('goalEnabled'), (on) => {
    settings.set('goalEnabled', on);
    details.hidden = !on;
    renderGoal();
  });
  details.hidden = !settings.get('goalEnabled');
  const wordsRow = document.createElement('label');
  wordsRow.className = 'pref-row';
  const wordsLabel = document.createElement('span');
  wordsLabel.textContent = t('prefs.goalWords');
  const words = document.createElement('input');
  words.type = 'number';
  words.min = '10';
  words.step = '50';
  words.inputMode = 'numeric';
  words.value = String(settings.get('goalWords'));
  words.addEventListener('change', () => {
    const n = Math.max(10, Math.round(Number(words.value) || 1000));
    words.value = String(n);
    settings.set('goalWords', n);
    renderGoal();
  });
  wordsRow.append(wordsLabel, words);
  const mode = document.createElement('fieldset');
  mode.className = 'pref-radios';
  const legend = document.createElement('legend');
  legend.textContent = t('prefs.goalCount');
  mode.append(legend);
  for (const [value, label] of [['document', t('prefs.goalDocument')], ['session', t('prefs.goalSession')]] as const) {
    const l = document.createElement('label');
    const r = document.createElement('input');
    r.type = 'radio';
    r.name = 'goal-mode';
    r.value = value;
    r.checked = settings.get('goalMode') === value;
    r.addEventListener('change', () => {
      settings.set('goalMode', value);
      renderGoal();
    });
    l.append(r, document.createTextNode(' ' + label));
    mode.append(l);
  }
  details.append(wordsRow, mode, hint(t('prefs.goalSessionHint')));
  goal.append(goalSwitch.row, details);

  // Saving into linked files (Chromium only)
  if (hasFileAccess) {
    const save = section(t('prefs.saving'));
    const s = switchRow(t('prefs.autoSaveFiles'), settings.get('autoSaveFiles'), (on) => settings.set('autoSaveFiles', on));
    save.append(s.row, hint(t('prefs.autoSaveHint')));
  }

  openDialog(t('prefs.title'), body, [{ label: t('dialog.close'), primary: true }]);
}

function showAbout(): void {
  openDialog(t('menu.about'), `<p>${escape(t('about.text', __APP_VERSION__))}</p><p class="muted">${escape(t('about.libraries'))} <a href="https://github.com/mermaid-js/mermaid/blob/develop/LICENSE" target="_blank" rel="noopener">Mermaid License</a></p><p><a href="https://github.com/netlusche/Feder4Web" target="_blank" rel="noopener">github.com/netlusche/Feder4Web</a></p>`, [
    { label: t('dialog.close'), primary: true },
  ]);
}

/* ================= Main menu ================= */

function find(): void {
  if (layout.effective === 'preview') layout.setView(layout.canSplit ? 'split' : 'editor');
  requestAnimationFrame(() => openSearchPanel(view));
}

menuBtn.addEventListener('click', () => {
  const entries: MenuEntry[] = [
    { type: 'item', label: t('doc.new'), run: () => void createDoc() },
    { type: 'item', label: t('doc.open'), shortcut: shortcutLabel('Mod-o'), run: () => void openDocument() },
    { type: 'item', label: t('doc.saveFile'), shortcut: shortcutLabel('Mod-s'), run: () => void saveDocumentFile() },
    { type: 'item', label: t('menu.export'), shortcut: shortcutLabel('Mod-e'), run: showExport },
    { type: 'separator' },
    { type: 'item', label: t('menu.find'), shortcut: shortcutLabel('Mod-f'), run: find },
    { type: 'item', label: t('menu.focus'), shortcut: shortcutLabel('Mod-d'), checked: settings.get('focus'), run: () => setFocus(!settings.get('focus')) },
    { type: 'item', label: t('menu.hemingway'), shortcut: shortcutLabel('Mod-Shift-h'), checked: settings.get('hemingway'), run: () => setHemingway(!settings.get('hemingway')) },
    {
      type: 'row', label: t('menu.fontSize'), items: [
        { label: t('menu.fontSmaller'), text: 'A−', keepOpen: true, run: () => setFontSize(settings.get('fontSize') - 1) },
        { label: t('menu.fontReset'), text: 'A', keepOpen: true, run: () => setFontSize(16) },
        { label: t('menu.fontBigger'), text: 'A+', keepOpen: true, run: () => setFontSize(settings.get('fontSize') + 1) },
      ],
    },
    { type: 'separator' },
    { type: 'item', label: t('menu.preferences'), shortcut: shortcutLabel('Mod-,'), run: showPreferences },
    { type: 'separator' },
  ];
  if (!isStandalone()) entries.push({ type: 'item', label: t('menu.install'), run: showInstall });
  entries.push(
    { type: 'item', label: t('menu.welcome'), run: () => void showWelcome() },
    { type: 'item', label: t('menu.about'), run: showAbout },
  );
  openMenu(menu, menuBtn, entries);
});

/* ================= Global shortcuts ================= */

const KEY_CODES: Record<string, string[]> = { '=': ['Equal', 'NumpadAdd', 'BracketRight'], '-': ['Minus', 'NumpadSubtract', 'Slash'], '0': ['Digit0', 'Numpad0'], ',': ['Comma'] };

function matches(e: KeyboardEvent, spec: string): boolean {
  const parts = spec.split('-');
  let key = parts.pop()!;
  if (key === '' ) key = '-';
  const mod = isApple ? e.metaKey : e.ctrlKey;
  if (parts.includes('Mod') !== mod) return false;
  if (isApple && e.ctrlKey) return false;
  if (parts.includes('Shift') !== e.shiftKey && !['=', '-'].includes(key)) return false;
  if (parts.includes('Alt') !== e.altKey) return false;
  const codes = KEY_CODES[key] ?? [/[a-z]/i.test(key) ? `Key${key.toUpperCase()}` : `Digit${key}`];
  return codes.includes(e.code) || e.key.toLowerCase() === key;
}

const globalKeys: [string, () => void][] = [
  ['Mod-Alt-p', () => layout.cycleView()],
  ['Mod-d', () => setFocus(!settings.get('focus'))],
  ['Mod-Shift-h', () => setHemingway(!settings.get('hemingway'))],
  ['Mod-e', showExport],
  ['Mod-s', () => void saveDocumentFile()],
  ['Mod-o', () => void openDocument()],
  ['Mod-=', () => setFontSize(settings.get('fontSize') + 1)],
  ['Mod--', () => setFontSize(settings.get('fontSize') - 1)],
  ['Mod-0', () => setFontSize(16)],
  ['Mod-,', showPreferences],
];

window.addEventListener('keydown', (e) => {
  if ((document.getElementById('dialog') as HTMLDialogElement).open) return;
  for (const [spec, run] of globalKeys) {
    if (matches(e, spec)) {
      e.preventDefault();
      e.stopPropagation();
      run();
      return;
    }
  }
  if (e.key === 'Escape' && layout.tier !== 'wide' && layout.libraryVisible) layout.toggleLibrary(false);
}, { capture: true });

/* ================= Language ================= */

onLanguageChange(() => {
  editor.setPhrases(editorPhrases(), t('editor.placeholder'));
  renderFormatBar();
  renderModeButtons();
  renderStats();
  renderLibrary();
  renderPreview();
  updateTitle();
  setSaveState('');
});

/* ================= PWA ================= */

registerServiceWorker({
  onUpdateReady: (apply) => toast(t('update.available'), { id: 'update', action: { label: t('update.reload'), run: apply } }),
  onOfflineReady: () => toast(t('offline.ready')),
  beforeReload: flush,
});

// Save before the page goes away (tab closed, app switched on iOS, reload).
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void flush();
});
window.addEventListener('pagehide', () => void flush().then(() => saveLinkedFile()));

/* ================= Start ================= */

async function start(): Promise<void> {
  renderFormatBar();
  renderModeButtons();
  try {
    docs = await db.all();
  } catch {
    docs = [];
  }
  const wanted = docs.find((d) => d.id === settings.get('currentDoc')) ?? docs[0];
  if (!settings.get('welcomed')) await showWelcome(); // first start: open the introduction
  else if (wanted) await switchTo(wanted);
  else await createDoc();
  if (settings.get('focus')) setFocus(true);
  if (settings.get('hemingway')) setHemingway(true);
  layout.update();
  document.body.classList.add('ready');
}

void start();

// Close menus when the layout changes under them (rotation, Split View).
window.addEventListener('resize', () => {
  closeMenu(menu);
  closeMenu(formatMore);
});
