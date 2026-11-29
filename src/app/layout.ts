import { settings } from './settings';

/**
 * Layout tiers by available width (not by device):
 *   narrow  < 700 px    one view at a time, library as its own page, compact bars
 *   medium  700–1099 px editor or split, library as a panel over the content
 *   wide    ≥ 1100 px   split, permanent collapsible sidebar
 * Split view needs at least SPLIT_MIN px for the two panes. If there is less room the chosen
 * view falls back to a single pane and comes back as soon as there is room again.
 */
export const NARROW_MAX = 700;
export const WIDE_MIN = 1100;
export const SPLIT_MIN = 700;

export type Tier = 'narrow' | 'medium' | 'wide';
export type View = 'editor' | 'split' | 'preview';
export type Single = 'editor' | 'preview';

export interface LayoutHooks {
  /** Called before the visible panes change; returns a restore function. */
  capture(): () => void;
  changed(layout: Layout): void;
}

export class Layout {
  tier: Tier = 'wide';
  preferred: View = settings.get('view');
  single: Single = settings.get('singleView');
  effective: View = this.preferred;
  sidebarOpen = settings.get('sidebarOpen');
  overlayOpen = false;
  focusMode = false;

  constructor(private shell: HTMLElement, private hooks: LayoutHooks) {
    new ResizeObserver(() => this.update()).observe(shell);
    this.update(true);
  }

  get canSplit(): boolean {
    const width = this.shell.clientWidth - (this.tier === 'wide' && this.sidebarOpen ? this.sidebarWidth() : 0);
    return width >= SPLIT_MIN;
  }

  get libraryVisible(): boolean {
    return this.tier === 'wide' ? this.sidebarOpen : this.overlayOpen;
  }

  private sidebarWidth(): number {
    return parseFloat(getComputedStyle(this.shell).getPropertyValue('--sidebar-w')) || 264;
  }

  private computeEffective(): View {
    if (this.focusMode) return 'editor';
    if (this.preferred !== 'split') return this.preferred;
    return this.canSplit ? 'split' : this.single;
  }

  /** Re-evaluates tier and view; restores scroll and cursor if the visible panes change. */
  update(initial = false): void {
    const width = this.shell.clientWidth;
    const tier: Tier = width < NARROW_MAX ? 'narrow' : width < WIDE_MIN ? 'medium' : 'wide';
    const tierChanged = tier !== this.tier;
    this.tier = tier;
    if (tierChanged && tier === 'wide') this.overlayOpen = false;
    const effective = this.computeEffective();
    const viewChanged = effective !== this.effective;

    if (!initial && !viewChanged && !tierChanged) return;
    const restore = initial ? null : this.hooks.capture();
    this.effective = effective;
    this.apply();
    if (restore) requestAnimationFrame(restore);
    this.hooks.changed(this);
  }

  private apply(): void {
    const s = this.shell;
    s.dataset.tier = this.tier;
    s.dataset.view = this.effective;
    s.dataset.library = this.libraryVisible ? 'open' : 'closed';
    s.dataset.canSplit = String(this.canSplit);
    s.dataset.focus = String(this.focusMode);
  }

  /** User picks a view (segmented control or shortcut). */
  setView(view: View): void {
    if (view === 'split') {
      this.preferred = 'split';
    } else {
      this.single = view;
      // On a narrow screen the switcher only chooses the single pane: a preferred split
      // stays preferred and comes back when the window gets wide again.
      if (!(this.preferred === 'split' && !this.canSplit)) this.preferred = view;
    }
    settings.set('view', this.preferred);
    settings.set('singleView', this.single);
    this.refresh();
  }

  /** Order of the shortcut, as in Feder4Mac: split → editor → preview → split. */
  cycleView(): void {
    const order: View[] = this.canSplit ? ['split', 'editor', 'preview'] : ['editor', 'preview'];
    const i = order.indexOf(this.effective);
    this.setView(order[(i + 1) % order.length]);
  }

  setFocusMode(on: boolean): void {
    this.focusMode = on;
    this.refresh();
  }

  toggleLibrary(force?: boolean): void {
    if (this.tier === 'wide') {
      this.sidebarOpen = force ?? !this.sidebarOpen;
      settings.set('sidebarOpen', this.sidebarOpen);
    } else {
      this.overlayOpen = force ?? !this.overlayOpen;
    }
    this.refresh();
  }

  /** Re-apply after a state change, keeping cursor and scroll positions. */
  refresh(): void {
    const restore = this.hooks.capture();
    this.effective = this.computeEffective();
    this.apply();
    requestAnimationFrame(restore);
    this.hooks.changed(this);
  }
}
