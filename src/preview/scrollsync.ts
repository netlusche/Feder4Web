import type { EditorView } from '@codemirror/view';

/**
 * The preview follows the line at the top of the editor (one way, as in Feder).
 * Anchors are the rendered block elements with data-line; between two anchors we interpolate.
 */
interface Anchor {
  line: number;
  top: number;
}

export class ScrollSync {
  private anchors: Anchor[] = [];
  private dirty = true;

  constructor(private view: EditorView, private scroller: HTMLElement) {}

  invalidate(): void {
    this.dirty = true;
  }

  private measure(): void {
    const base = this.scroller.getBoundingClientRect().top - this.scroller.scrollTop;
    const seen = new Map<number, number>();
    this.scroller.querySelectorAll<HTMLElement>('[data-line]').forEach((el) => {
      const line = Number(el.dataset.line);
      if (!seen.has(line)) seen.set(line, el.getBoundingClientRect().top - base);
    });
    this.anchors = [...seen].map(([line, top]) => ({ line, top })).sort((a, b) => a.line - b.line || a.top - b.top);
    this.dirty = false;
  }

  /** Top visible editor line as a fractional line number (e.g. 12.4). */
  editorTopLine(): number {
    const view = this.view;
    const top = view.scrollDOM.getBoundingClientRect().top - view.documentTop;
    const block = view.lineBlockAtHeight(Math.max(0, top));
    const line = view.state.doc.lineAt(block.from).number;
    const fraction = block.height > 0 ? Math.min(1, Math.max(0, (top - block.top) / block.height)) : 0;
    return line + fraction;
  }

  /** Preview offset for a fractional source line. */
  previewOffsetFor(line: number): number {
    if (this.dirty) this.measure();
    const anchors = this.anchors;
    if (!anchors.length) return 0;
    let prev: Anchor = { line: 1, top: 0 };
    let next: Anchor | undefined;
    for (const a of anchors) {
      if (a.line <= line) prev = a;
      else {
        next = a;
        break;
      }
    }
    if (!next) {
      // After the last anchor: run towards the end of the preview.
      const end: Anchor = { line: this.view.state.doc.lines + 1, top: this.scroller.scrollHeight };
      next = end;
    }
    const span = next.line - prev.line;
    const ratio = span > 0 ? (line - prev.line) / span : 0;
    return prev.top + (next.top - prev.top) * ratio;
  }

  /** Source line (fractional) at the top of the preview, for restoring after a layout change. */
  previewTopLine(): number {
    if (this.dirty) this.measure();
    const y = this.scroller.scrollTop;
    let prev: Anchor = { line: 1, top: 0 };
    let next: Anchor | undefined;
    for (const a of this.anchors) {
      if (a.top <= y) prev = a;
      else {
        next = a;
        break;
      }
    }
    if (!next) return prev.line;
    const span = next.top - prev.top;
    return prev.line + (span > 0 ? ((y - prev.top) / span) * (next.line - prev.line) : 0);
  }

  syncPreview(): void {
    const max = this.scroller.scrollHeight - this.scroller.clientHeight;
    if (max <= 0) return;
    // The last screen of the editor maps to the end of the preview.
    const editor = this.view.scrollDOM;
    const editorMax = editor.scrollHeight - editor.clientHeight;
    if (editorMax > 0 && editor.scrollTop >= editorMax - 2) {
      this.scroller.scrollTop = max;
      return;
    }
    this.scroller.scrollTop = Math.min(max, Math.max(0, this.previewOffsetFor(this.editorTopLine()) - 8));
  }
}
