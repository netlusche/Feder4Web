/**
 * The library: all texts in IndexedDB, database "feder4web" (prefixed because other apps
 * on the same domain share IndexedDB). The service worker never touches this data.
 */
export interface Doc {
  id: string;
  content: string;
  created: number;
  updated: number;
  /** Cursor/selection, restored when the text is opened again. */
  selection?: { anchor: number; head: number };
  /** Chromium only: the linked file (File System Access API). */
  handle?: FileSystemFileHandle;
  fileName?: string;
  /** The introduction (as in Feder: a document with the welcome text). */
  welcome?: boolean;
}

const DB_NAME = 'feder4web';
const STORE = 'docs';
let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: 'id' });
      store.createIndex('updated', 'updated');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function request<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = run(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const db = {
  all: () => request<Doc[]>('readonly', (s) => s.getAll()).then((docs) => docs.sort((a, b) => b.updated - a.updated)),
  get: (id: string) => request<Doc | undefined>('readonly', (s) => s.get(id)),
  put: (doc: Doc) => request('readwrite', (s) => s.put(doc)),
  delete: (id: string) => request('readwrite', (s) => s.delete(id)),
};

export function newDoc(content = ''): Doc {
  const now = Date.now();
  const id = crypto.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`;
  return { id, content, created: now, updated: now };
}

/** Title: file name, else the first heading or first line, without Markdown marks. */
export function docTitle(doc: Doc, fallback: string): string {
  if (doc.fileName) return doc.fileName.replace(/\.(md|markdown|mdown|txt)$/i, '');
  for (const raw of doc.content.split('\n', 50)) {
    const line = raw
      .replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)/, '')
      .replace(/[*_~`#[\]]/g, '')
      .replace(/\(.*?\)/g, '')
      .trim();
    if (line) return line.length > 60 ? line.slice(0, 59) + '…' : line;
  }
  return fallback;
}

/** Ask the browser not to evict the library (Safari may clear data of non-installed sites). */
export function requestPersistence(): void {
  navigator.storage?.persist?.().catch(() => undefined);
}
