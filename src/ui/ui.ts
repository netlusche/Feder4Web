import { t } from '../i18n';

/* ---------- Toasts ---------- */

export interface ToastOptions {
  action?: { label: string; run: () => void };
  /** ms; 0 keeps the toast until dismissed. */
  duration?: number;
  id?: string;
}

const toastHost = () => document.getElementById('toasts')!;

export function toast(text: string, options: ToastOptions = {}): void {
  const host = toastHost();
  if (options.id) host.querySelector(`[data-id="${options.id}"]`)?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  if (options.id) el.dataset.id = options.id;
  const msg = document.createElement('span');
  msg.textContent = text;
  el.append(msg);
  const close = () => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 200);
  };
  if (options.action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = options.action.label;
    btn.addEventListener('click', () => {
      options.action!.run();
      close();
    });
    el.append(btn);
  }
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'toast-close';
  x.setAttribute('aria-label', t('toast.dismiss'));
  x.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8"/></svg>';
  x.addEventListener('click', close);
  el.append(x);
  host.append(el);
  const duration = options.duration ?? (options.action ? 0 : 3500);
  if (duration) setTimeout(close, duration);
}

/* ---------- Dialog ---------- */

export interface DialogAction {
  label: string;
  primary?: boolean;
  danger?: boolean;
  run?: () => void | Promise<void>;
}

export function openDialog(title: string, body: string | HTMLElement, actions: DialogAction[] = [], wide = false): HTMLDialogElement {
  const dialog = document.getElementById('dialog') as HTMLDialogElement;
  dialog.replaceChildren();
  dialog.classList.toggle('wide', wide);

  const head = document.createElement('header');
  const h = document.createElement('h2');
  h.id = 'dialog-title';
  h.textContent = title;
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'icon-btn';
  x.setAttribute('aria-label', t('dialog.close'));
  x.title = t('dialog.close');
  x.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>';
  x.addEventListener('click', () => dialog.close());
  head.append(h, x);

  const content = document.createElement('div');
  content.className = 'dialog-body';
  if (typeof body === 'string') content.innerHTML = body;
  else content.append(body);

  dialog.append(head, content);
  if (actions.length) {
    const foot = document.createElement('footer');
    for (const a of actions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn${a.primary ? ' primary' : ''}${a.danger ? ' danger' : ''}`;
      b.textContent = a.label;
      b.addEventListener('click', async () => {
        dialog.close();
        await a.run?.();
      });
      foot.append(b);
    }
    dialog.append(foot);
  }
  dialog.showModal();
  // Close on backdrop click.
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  return dialog;
}

/* ---------- Menus (popover) ---------- */

export type MenuEntry =
  | { type: 'item'; label: string; shortcut?: string; checked?: boolean; disabled?: boolean; run: () => void }
  | { type: 'separator' }
  | { type: 'heading'; label: string }
  | { type: 'row'; label: string; items: { label: string; text: string; run: () => void; keepOpen?: boolean }[] }
  | { type: 'custom'; element: HTMLElement };

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

export function closeMenu(menu: HTMLElement): void {
  if (supportsPopover) {
    if (menu.matches(':popover-open')) menu.hidePopover();
  } else menu.classList.remove('open');
}

export function openMenu(menu: HTMLElement, anchor: HTMLElement, entries: MenuEntry[], align: 'end' | 'start' = 'end', above = false): void {
  menu.replaceChildren();
  for (const entry of entries) {
    if (entry.type === 'separator') {
      const hr = document.createElement('div');
      hr.className = 'menu-sep';
      hr.setAttribute('role', 'separator');
      menu.append(hr);
    } else if (entry.type === 'heading') {
      const h = document.createElement('div');
      h.className = 'menu-heading';
      h.textContent = entry.label;
      menu.append(h);
    } else if (entry.type === 'custom') {
      menu.append(entry.element);
    } else if (entry.type === 'row') {
      const row = document.createElement('div');
      row.className = 'menu-row';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', entry.label);
      const label = document.createElement('span');
      label.textContent = entry.label;
      row.append(label);
      for (const item of entry.items) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'menuitem');
        b.setAttribute('aria-label', item.label);
        b.title = item.label;
        b.textContent = item.text;
        b.addEventListener('click', () => {
          item.run();
          if (!item.keepOpen) closeMenu(menu);
        });
        row.append(b);
      }
      menu.append(row);
    } else {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu-item';
      b.setAttribute('role', entry.checked === undefined ? 'menuitem' : 'menuitemcheckbox');
      if (entry.checked !== undefined) b.setAttribute('aria-checked', String(entry.checked));
      b.disabled = !!entry.disabled;
      const check = document.createElement('span');
      check.className = 'menu-check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = entry.checked ? '✓' : '';
      const label = document.createElement('span');
      label.className = 'menu-label';
      label.textContent = entry.label;
      b.append(check, label);
      if (entry.shortcut) {
        const k = document.createElement('kbd');
        k.textContent = entry.shortcut;
        b.append(k);
      }
      b.addEventListener('click', () => {
        closeMenu(menu);
        entry.run();
      });
      menu.append(b);
    }
  }

  if (supportsPopover) menu.showPopover();
  else menu.classList.add('open');
  position(menu, anchor, align, above);
  anchor.setAttribute('aria-expanded', 'true');
  const onToggle = () => {
    if (supportsPopover && !menu.matches(':popover-open')) {
      anchor.setAttribute('aria-expanded', 'false');
      menu.removeEventListener('toggle', onToggle);
    }
  };
  menu.addEventListener('toggle', onToggle);
  menu.querySelector<HTMLElement>('button:not([disabled])')?.focus({ preventScroll: true });
}

function position(menu: HTMLElement, anchor: HTMLElement, align: 'end' | 'start', above: boolean): void {
  const r = anchor.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const m = menu.getBoundingClientRect();
  const margin = 8;
  let left = align === 'end' ? r.right - m.width : r.left;
  left = Math.max(margin, Math.min(left, vw - m.width - margin));
  let top = above ? r.top - m.height - 6 : r.bottom + 6;
  if (top + m.height > vh - margin) top = Math.max(margin, r.top - m.height - 6);
  if (top < margin) top = margin;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

/** Arrow-key navigation inside menus. */
export function enableMenuKeys(menu: HTMLElement): void {
  menu.addEventListener('keydown', (e) => {
    const items = [...menu.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') items[(i + 1) % items.length]?.focus();
    else if (e.key === 'ArrowUp') items[(i - 1 + items.length) % items.length]?.focus();
    else if (e.key === 'Home') items[0]?.focus();
    else if (e.key === 'End') items[items.length - 1]?.focus();
    else if (e.key === 'Escape' && !supportsPopover) closeMenu(menu);
    else return;
    e.preventDefault();
  });
}
