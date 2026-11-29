const ua = navigator.userAgent;

/** iPhone, iPod or iPad (iPadOS reports itself as a Mac with touch). */
export const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const isMac = /Macintosh/.test(ua) && !isIOS;
export const isApple = isIOS || isMac;
export const isChromium = /Chrome\/|Chromium\/|Edg\//.test(ua);
export const isSafari = /Safari\//.test(ua) && !isChromium && !/Firefox|FxiOS|CriOS|EdgiOS/.test(ua);

export function isStandalone(): boolean {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: window-controls-overlay)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Human-readable shortcut for tooltips. Input uses CodeMirror notation ("Mod-Shift-h").
 * Apple: ⇧⌘H, others: Ctrl+Shift+H.
 */
export function shortcutLabel(spec: string): string {
  const parts = spec.split('-');
  let key = parts.pop() ?? '';
  if (key === '') key = '-';
  const keyLabel = key === "'" ? "'" : key === '=' ? '+' : key.length === 1 ? key.toUpperCase() : key;
  if (isApple) {
    const order = ['Ctrl', 'Alt', 'Shift', 'Mod'];
    const symbols: Record<string, string> = { Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Mod: '⌘' };
    return order.filter((m) => parts.includes(m)).map((m) => symbols[m]).join('') + keyLabel;
  }
  const names: Record<string, string> = { Mod: 'Ctrl', Ctrl: 'Ctrl', Alt: 'Alt', Shift: 'Shift' };
  return [...parts.map((m) => names[m] ?? m), keyLabel].join('+');
}
