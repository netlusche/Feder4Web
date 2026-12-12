/**
 * Small per-device preferences in localStorage, all under the "feder4web:" prefix because
 * other apps on the same domain share localStorage. Texts are never stored here (IndexedDB).
 * Every access is guarded: private windows or blocked storage must not break the app.
 */
export interface Settings {
  language: 'system' | 'de' | 'en';
  view: 'editor' | 'split' | 'preview';
  singleView: 'editor' | 'preview';
  splitRatio: number;
  sidebarOpen: boolean;
  fontSize: number;
  focus: boolean;
  hemingway: boolean;
  statsMode: 'words' | 'chars' | 'minutes';
  currentDoc: string;
  welcomed: boolean;
  goalEnabled: boolean;
  goalWords: number;
  goalMode: 'document' | 'session';
  autoSaveFiles: boolean;
}

const defaults: Settings = {
  language: 'system',
  view: 'split',
  singleView: 'editor',
  splitRatio: 0.5,
  sidebarOpen: true,
  fontSize: 16,
  focus: false,
  hemingway: false,
  statsMode: 'words',
  currentDoc: '',
  welcomed: false,
  goalEnabled: false,
  goalWords: 1000,
  goalMode: 'document',
  autoSaveFiles: true,
};

const PREFIX = 'feder4web:';

export const settings = {
  get<K extends keyof Settings>(key: K): Settings[K] {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw !== null) return JSON.parse(raw) as Settings[K];
    } catch {
      /* storage unavailable or corrupt: fall back to the default */
    }
    return defaults[key];
  },
  set<K extends keyof Settings>(key: K, value: Settings[K]): void {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* ignore: the setting just won't survive a reload */
    }
  },
};
