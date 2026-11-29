import type { EditorState } from '@codemirror/state';

export interface Counts {
  words: number;
  chars: number;
  minutes: number;
}

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’\-_]*/gu;

/** Words, characters (without line breaks) and reading time at 200 words per minute. */
export function count(text: string): Counts {
  const words = text.match(WORD)?.length ?? 0;
  const chars = text.replace(/\n/g, '').length;
  return { words, chars, minutes: Math.max(1, Math.ceil(words / 200)) };
}

export function position(state: EditorState): { line: number; col: number } {
  const head = state.selection.main.head;
  const line = state.doc.lineAt(head);
  return { line: line.number, col: head - line.from + 1 };
}
