import { EditorState, Transaction, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';

/**
 * Hemingway mode: deleting, cutting, overwriting a selection, moving text by drag and drop
 * and undo/redo are blocked. Typing, list continuation and formatting still work.
 */
function deletesText(tr: Transaction): boolean {
  let deletes = false;
  tr.changes.iterChanges((fromA, toA) => {
    if (toA > fromA) deletes = true;
  });
  return deletes;
}

function isBlocked(tr: Transaction): boolean {
  if (!tr.docChanged) return false;
  if (tr.isUserEvent('undo') || tr.isUserEvent('redo')) return true;
  if (tr.isUserEvent('delete') || tr.isUserEvent('move')) return true;
  // Formatting commands, list continuation ("input") and IME composition may replace text.
  if (tr.isUserEvent('format') || tr.isUserEvent('input.type.compose') || tr.isUserEvent('input.complete')) return false;
  if (tr.annotation(Transaction.userEvent) === 'input') return false;
  if (tr.isUserEvent('input')) return deletesText(tr); // typing or pasting over a selection
  return false; // programmatic changes (loading a document)
}

export function hemingwayMode(onBlocked: () => void): Extension {
  return [
    EditorState.transactionFilter.of((tr) => {
      if (!isBlocked(tr)) return tr;
      onBlocked();
      return [];
    }),
    EditorView.editorAttributes.of({ class: 'cm-hemingway' }),
  ];
}
