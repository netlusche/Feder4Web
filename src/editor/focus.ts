import { EditorState, RangeSetBuilder, type Extension } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';

/**
 * Focus mode: only the sentence at the cursor stays bright, and the current line stays
 * in the middle of the editor like on a typewriter.
 */
const dim = Decoration.mark({ class: 'cm-dim' });
const BLOCK_START = /^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|```|\|)/;

/** The sentence around `pos`: within its paragraph (or list item / heading line). */
export function sentenceAt(state: EditorState, pos: number): { from: number; to: number } {
  const doc = state.doc;
  const line = doc.lineAt(pos);
  if (line.text.trim() === '') return { from: pos, to: pos };

  let first = line.number;
  let last = line.number;
  if (!BLOCK_START.test(line.text)) {
    while (first > 1) {
      const prev = doc.line(first - 1).text;
      if (prev.trim() === '' || BLOCK_START.test(prev)) {
        if (BLOCK_START.test(prev) && prev.trim() !== '') first--; // continuation of a list item
        break;
      }
      first--;
    }
  }
  while (last < doc.lines) {
    const next = doc.line(last + 1).text;
    if (next.trim() === '' || BLOCK_START.test(next)) break;
    last++;
  }
  const blockFrom = doc.line(first).from;
  const text = doc.sliceString(blockFrom, doc.line(last).to);
  const offset = pos - blockFrom;

  // Sentence ends: . ! ? … (optionally followed by quotes or brackets) and whitespace.
  const end = /[.!?…]+["'»«“”’)\]]*\s+/g;
  let start = 0;
  let stop = text.length;
  let match: RegExpExecArray | null;
  while ((match = end.exec(text))) {
    const boundary = match.index + match[0].length;
    if (boundary <= offset) start = boundary;
    else {
      stop = match.index + match[0].trimEnd().length;
      break;
    }
  }
  return { from: blockFrom + start, to: blockFrom + stop };
}

const focusPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = this.build(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.selectionSet || update.viewportChanged) this.decorations = this.build(update.view);
    }
    build(view: EditorView): DecorationSet {
      const builder = new RangeSetBuilder<Decoration>();
      const sentence = sentenceAt(view.state, view.state.selection.main.head);
      for (const { from, to } of view.visibleRanges) {
        if (from < sentence.from) builder.add(from, Math.min(to, sentence.from), dim);
        if (to > sentence.to) builder.add(Math.max(from, sentence.to), to, dim);
      }
      return builder.finish();
    }
  },
  { decorations: (v) => v.decorations },
);

/** Keeps the cursor line centred after every edit or cursor move. */
const typewriter = EditorState.transactionExtender.of((tr) => {
  if (!tr.docChanged && !tr.selection) return null;
  if (tr.isUserEvent('select.pointer')) return null; // do not jump while the user clicks or drags
  return { effects: EditorView.scrollIntoView(tr.newSelection.main.head, { y: 'center' }) };
});

export const focusMode: Extension = [focusPlugin, typewriter, EditorView.editorAttributes.of({ class: 'cm-focus-mode' })];
