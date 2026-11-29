import { Compartment, EditorState, type Extension } from '@codemirror/state';
import {
  EditorView, keymap, drawSelection, dropCursor, placeholder as placeholderExt, rectangularSelection,
  crosshairCursor, highlightSpecialChars,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownLanguage, markdownKeymap } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting, indentOnInput, bracketMatching } from '@codemirror/language';
import { search, searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { tags } from '@lezer/highlight';
import { formatActions } from './actions';
import { focusMode } from './focus';
import { hemingwayMode } from './hemingway';

/** Calm Markdown colouring; all colours come from CSS variables (light and dark). */
const markdownStyle = HighlightStyle.define([
  { tag: tags.heading1, fontWeight: '800', fontSize: '1.3em', color: 'var(--md-heading)' },
  { tag: tags.heading2, fontWeight: '800', fontSize: '1.15em', color: 'var(--md-heading)' },
  { tag: [tags.heading3, tags.heading4, tags.heading5, tags.heading6], fontWeight: '800', color: 'var(--md-heading)' },
  { tag: tags.strong, fontWeight: '700' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: [tags.link, tags.url], color: 'var(--md-link)' },
  { tag: tags.monospace, color: 'var(--md-code)', backgroundColor: 'var(--md-code-bg)', borderRadius: '4px' },
  { tag: tags.quote, color: 'var(--md-quote)', fontStyle: 'italic' },
  { tag: [tags.processingInstruction, tags.meta, tags.contentSeparator, tags.labelName], color: 'var(--md-mark)' },
]);

export interface EditorHooks {
  onDocChange: () => void;
  onSelection: () => void;
  onHemingwayBlocked: () => void;
  extraKeys: { key: string; run: () => boolean }[];
}

export interface Editor {
  view: EditorView;
  setFocusMode(on: boolean): void;
  setHemingway(on: boolean): void;
  setPhrases(phrases: Record<string, string>, placeholder: string): void;
  load(text: string, selection?: { anchor: number; head: number }): void;
}

export function createEditor(parent: HTMLElement, hooks: EditorHooks, phrases: Record<string, string>, placeholderText: string): Editor {
  const focus = new Compartment();
  const hemingway = new Compartment();
  const language = new Compartment();
  const historyComp = new Compartment();

  const formatKeys = formatActions.map((a) => ({ key: a.key, run: a.run, preventDefault: true }));
  const extraKeys = hooks.extraKeys.map((k) => ({ key: k.key, run: k.run, preventDefault: true }));

  const languageExt = (p: Record<string, string>, ph: string): Extension => [EditorState.phrases.of(p), placeholderExt(ph)];

  const extensions: Extension[] = [
    highlightSpecialChars(),
    historyComp.of(history()),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    rectangularSelection(),
    crosshairCursor(),
    highlightSelectionMatches(),
    EditorView.lineWrapping,
    markdown({ base: markdownLanguage, addKeymap: false }),
    syntaxHighlighting(markdownStyle),
    search({ top: true }),
    keymap.of([...extraKeys, ...formatKeys, ...markdownKeymap, ...searchKeymap, ...historyKeymap, ...defaultKeymap, indentWithTab]),
    language.of(languageExt(phrases, placeholderText)),
    focus.of([]),
    hemingway.of([]),
    EditorView.contentAttributes.of({ spellcheck: 'true', autocapitalize: 'sentences', autocorrect: 'on', 'aria-multiline': 'true' }),
    EditorView.updateListener.of((u) => {
      if (u.docChanged) hooks.onDocChange();
      if (u.docChanged || u.selectionSet) hooks.onSelection();
    }),
  ];

  const view = new EditorView({ parent, state: EditorState.create({ doc: '', extensions }) });

  return {
    view,
    setFocusMode(on) {
      view.dispatch({ effects: focus.reconfigure(on ? focusMode : []) });
      if (on) view.dispatch({ effects: EditorView.scrollIntoView(view.state.selection.main.head, { y: 'center' }) });
    },
    setHemingway(on) {
      view.dispatch({ effects: hemingway.reconfigure(on ? hemingwayMode(hooks.onHemingwayBlocked) : []) });
    },
    setPhrases(p, ph) {
      view.dispatch({ effects: language.reconfigure(languageExt(p, ph)) });
    },
    load(text, selection) {
      const len = text.length;
      const clamp = (n: number) => Math.max(0, Math.min(len, n));
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: text },
        selection: selection ? { anchor: clamp(selection.anchor), head: clamp(selection.head) } : { anchor: 0 },
        effects: historyComp.reconfigure([]), // a new document gets a fresh undo history
      });
      view.dispatch({ effects: historyComp.reconfigure(history()) });
      view.scrollDOM.scrollTop = 0;
    },
  };
}
