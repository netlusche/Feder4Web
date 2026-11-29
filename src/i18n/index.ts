import { de, type Messages } from './de';
import { en } from './en';
import { settings } from '../app/settings';

export type Lang = 'de' | 'en';
type Key = keyof Messages;
type Args<K extends Key> = Messages[K] extends (...args: infer A) => string ? A : [];

const dictionaries: Record<Lang, Messages> = { de, en };
const listeners = new Set<() => void>();
let current: Lang = resolve();

/** German if the system is German, English otherwise (as in Feder), unless chosen manually. */
function resolve(): Lang {
  const chosen = settings.get('language');
  if (chosen === 'de' || chosen === 'en') return chosen;
  return (navigator.languages?.[0] ?? navigator.language ?? 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
}

export function lang(): Lang {
  return current;
}

export function t<K extends Key>(key: K, ...args: Args<K>): string {
  const value = dictionaries[current][key] as unknown;
  return typeof value === 'function' ? (value as (...a: unknown[]) => string)(...args) : (value as string);
}

/** Thousands separators in the current language: 1.234 / 1,234. */
export function formatNumber(n: number): string {
  return n.toLocaleString(current === 'de' ? 'de-DE' : 'en-US');
}

/** CodeMirror phrases (search panel) for the current language. */
export function editorPhrases(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(dictionaries[current])) {
    if (key.startsWith('cm.')) out[key.slice(3)] = value as string;
  }
  return out;
}

function textOf(key: string): string {
  const value = (dictionaries[current] as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : key;
}

/** Fills elements marked with data-i18n (text) and data-i18n-label (aria-label and title). */
export function translateDom(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = textOf(el.dataset.i18n!);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-label]').forEach((el) => {
    const text = textOf(el.dataset.i18nLabel!);
    el.setAttribute('aria-label', text);
    if (el.tagName === 'BUTTON') el.title = text;
  });
}

export function setLanguage(choice: 'system' | Lang): void {
  settings.set('language', choice);
  current = resolve();
  document.documentElement.lang = current;
  translateDom();
  listeners.forEach((fn) => fn());
}

export function onLanguageChange(fn: () => void): void {
  listeners.add(fn);
}

document.documentElement.lang = current;
