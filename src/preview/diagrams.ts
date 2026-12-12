import { t } from '../i18n';

/**
 * Mermaid diagrams: ```mermaid code blocks become pictures.
 *
 * Mermaid is large, so it is loaded only when a text contains a diagram (a separate chunk the
 * service worker still caches for offline use). Rendering is strict: no click handlers, no
 * scripts from the diagram code. Rendered SVGs are cached by code and look, so typing does not
 * make diagrams flicker.
 */
export type Look = 'light' | 'dark' | 'raster';

type Mermaid = typeof import('mermaid')['default'];
let loader: Promise<Mermaid> | null = null;
let currentLook: Look | null = null;
let queue: Promise<unknown> = Promise.resolve();
let counter = 0;
const cache = new Map<string, string>();

/** ```mermaid, and pandoc's ```{.mermaid} (as in Feder). */
export function isMermaidInfo(info: string): boolean {
  const s = info.trim();
  return /^mermaid(\s|$)/i.test(s) || /^\{[^}]*\.mermaid(\s|\}|$)/i.test(s);
}

/** Pie charts in the GNOME palette, as in Feder. */
const PIE = ['#3584e4', '#33d17a', '#f6d32d', '#ff7800', '#e01b24', '#9141ac', '#986a44', '#77767b', '#62a0ea', '#57e389', '#f8e45c', '#ffa348'];

const FONT = 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';

function load(): Promise<Mermaid> {
  loader ??= import('mermaid').then((m) => m.default);
  return loader;
}

function configure(mermaid: Mermaid, look: Look): void {
  if (currentLook === look) return;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: look === 'dark' ? 'dark' : 'default',
    fontFamily: look === 'raster' ? 'Helvetica, Arial, sans-serif' : FONT,
    // Pictures for Word/ODT are drawn on a canvas, which cannot draw HTML inside SVG.
    htmlLabels: look !== 'raster',
    themeVariables: Object.fromEntries(PIE.map((color, i) => [`pie${i + 1}`, color])),
  });
  currentLook = look;
}

/** Renders one diagram to SVG markup. Calls are queued: Mermaid has one global configuration. */
export function renderDiagram(code: string, look: Look): Promise<string> {
  const key = `${look}\n${code}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  const job = queue.then(async () => {
    const mermaid = await load();
    configure(mermaid, look);
    const { svg } = await mermaid.render(`feder-mermaid-${++counter}`, code);
    if (cache.size > 100) cache.clear();
    cache.set(key, svg);
    return svg;
  });
  queue = job.catch(() => undefined);
  return job;
}

export function cachedDiagram(code: string, look: Look): string | undefined {
  return cache.get(`${look}\n${code}`);
}

export function screenLook(): Look {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function errorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  return msg.split('\n').slice(0, 3).join(' ').slice(0, 300);
}

function fill(block: HTMLElement, svg: string): void {
  block.innerHTML = svg;
  block.classList.add('rendered');
  block.classList.remove('failed', 'stale');
  block.removeAttribute('aria-busy');
}

/**
 * A diagram with an error: as in Feder, the last working version stays visible (faded) with
 * Mermaid's message below. Without one, the code is shown instead.
 */
function fail(block: HTMLElement, code: string, e: unknown, last?: string): void {
  block.classList.add('failed');
  block.classList.remove('stale');
  block.removeAttribute('aria-busy');
  block.innerHTML = '';
  if (last) {
    const keep = document.createElement('div');
    keep.className = 'mermaid-last';
    keep.innerHTML = last;
    block.append(keep);
  } else {
    const pre = document.createElement('pre');
    const c = document.createElement('code');
    c.textContent = code;
    pre.append(c);
    block.append(pre);
  }
  const note = document.createElement('p');
  note.className = 'mermaid-error';
  note.textContent = t('preview.diagramError', errorText(e));
  block.append(note);
}

/** The pictures currently shown, in order, to bridge the next re-render (no flicker). */
export function shownPictures(root: HTMLElement): string[] {
  return [...root.querySelectorAll<HTMLElement>('.mermaid-block')].map((b) => {
    if (b.classList.contains('failed')) return b.querySelector('.mermaid-last')?.innerHTML ?? '';
    if (b.classList.contains('rendered') || b.classList.contains('stale')) return b.innerHTML;
    return '';
  });
}

/**
 * Turns the diagram placeholders inside `root` into pictures. Cached diagrams appear at once;
 * the rest follow asynchronously. Resolves when all are done.
 */
export async function hydrateDiagrams(root: HTMLElement, look: Look, onChange?: () => void, previous: string[] = []): Promise<void> {
  const blocks = [...root.querySelectorAll<HTMLElement>('.mermaid-block:not(.rendered):not(.failed)')];
  if (!blocks.length) return;
  const pending: Promise<void>[] = [];
  blocks.forEach((block, index) => {
    const code = block.dataset.code ?? block.querySelector('code')?.textContent ?? '';
    block.dataset.code = code;
    const hit = cachedDiagram(code, look);
    if (hit) {
      fill(block, hit);
      return;
    }
    block.setAttribute('aria-busy', 'true');
    // While a changed diagram is being drawn, the previous picture stays (no flicker).
    if (previous[index]) {
      block.innerHTML = previous[index];
      block.classList.add('stale');
    }
    pending.push(
      renderDiagram(code, look).then(
        (svg) => {
          if (block.isConnected || !root.isConnected) fill(block, svg);
        },
        (e) => fail(block, code, e, previous[index]),
      ),
    );
  });
  onChange?.();
  if (pending.length) {
    await Promise.all(pending);
    onChange?.();
  }
}

/** Markdown → HTML string with all diagrams already drawn (for HTML and PDF export). */
export async function withDiagrams(html: string, look: Look): Promise<string> {
  if (!html.includes('mermaid-block')) return html;
  const host = document.createElement('div');
  host.innerHTML = html;
  await hydrateDiagrams(host, look);
  return host.innerHTML;
}

export interface Raster {
  png: Uint8Array;
  /** Natural size in CSS pixels (96 dpi). */
  width: number;
  height: number;
}

/** A diagram as PNG (2× for sharp print), for Word and OpenDocument. */
export async function diagramPng(code: string): Promise<Raster> {
  const svgText = await renderDiagram(code, 'raster');
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const svg = doc.documentElement;
  const box = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  const width = Math.max(1, Math.ceil(box[2] || parseFloat(svg.getAttribute('width') ?? '') || 400));
  const height = Math.max(1, Math.ceil(box[3] || parseFloat(svg.getAttribute('height') ?? '') || 300));
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.removeAttribute('style');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG');
    return { png: new Uint8Array(await blob.arrayBuffer()), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
