/**
 * Real files: Chromium uses the File System Access API (open, save, save again to the same
 * file). Safari and iOS get a file picker for opening and a download for saving.
 */
type Picker = {
  showOpenFilePicker?: (o?: unknown) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (o?: unknown) => Promise<FileSystemFileHandle>;
};
type PermissionHandle = FileSystemFileHandle & {
  queryPermission?: (o: { mode: 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (o: { mode: 'readwrite' }) => Promise<PermissionState>;
};

const w = window as unknown as Picker;
export const hasFileAccess = typeof w.showOpenFilePicker === 'function' && typeof w.showSaveFilePicker === 'function';

const markdownTypes = [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown', '.mdown'], 'text/plain': ['.txt'] } }];

export interface OpenedFile {
  name: string;
  text: string;
  handle?: FileSystemFileHandle;
}

/** Opens a Markdown file. Resolves null if the user cancels. */
export async function openFile(input: HTMLInputElement): Promise<OpenedFile | null> {
  if (hasFileAccess) {
    try {
      const [handle] = await w.showOpenFilePicker!({ types: markdownTypes, multiple: false });
      const file = await handle.getFile();
      return { name: file.name, text: await file.text(), handle };
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return null;
      throw e;
    }
  }
  return new Promise((resolve, reject) => {
    input.value = '';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        resolve({ name: file.name, text: await file.text() });
      } catch (e) {
        reject(e);
      }
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function readDroppedFile(file: File): Promise<OpenedFile> {
  return { name: file.name, text: await file.text() };
}

/** Writes to the linked file, or asks for a new one. Returns the handle, or null if cancelled. */
export async function saveToFile(text: string, suggestedName: string, handle?: FileSystemFileHandle): Promise<FileSystemFileHandle | 'downloaded' | null> {
  if (!hasFileAccess) {
    download(new Blob([text], { type: 'text/markdown;charset=utf-8' }), suggestedName);
    return 'downloaded';
  }
  try {
    let target = handle as PermissionHandle | undefined;
    if (target?.queryPermission && (await target.queryPermission({ mode: 'readwrite' })) !== 'granted') {
      if ((await target.requestPermission?.({ mode: 'readwrite' })) !== 'granted') target = undefined;
    }
    target ??= (await w.showSaveFilePicker!({ suggestedName, types: markdownTypes })) as PermissionHandle;
    const writable = await target.createWritable();
    await writable.write(text);
    await writable.close();
    return target;
  } catch (e) {
    if ((e as DOMException).name === 'AbortError') return null;
    throw e;
  }
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** A file name from the title: "Mein Text.md". */
export function fileNameFor(title: string, ext: string): string {
  const clean = title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return `${clean || 'Feder4Web'}.${ext}`;
}

/**
 * Auto-save into a linked file, only if the browser already allows writing to it in this
 * session (no permission prompt appears). Resolves false if it could not write.
 */
export async function writeIfPermitted(handle: FileSystemFileHandle, text: string): Promise<boolean> {
  const h = handle as PermissionHandle;
  try {
    if (!h.queryPermission || (await h.queryPermission({ mode: 'readwrite' })) !== 'granted') return false;
    const writable = await h.createWritable();
    await writable.write(text);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
