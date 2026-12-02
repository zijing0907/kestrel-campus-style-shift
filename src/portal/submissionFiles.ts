// Uploaded assignment files, kept in this browser's IndexedDB under the assignment id.
// localStorage is too small for documents, so only the file details go there. Nothing leaves the device.
const DB_NAME = "kestrel-submissions";
const STORE = "files";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Resolves once the transaction commits, so a file counts as saved only when it really is.
async function run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = op(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error ?? req.error);
      tx.onabort = () => reject(tx.error ?? req.error);
    });
  } finally {
    db.close();
  }
}

export async function saveFile(assignmentId: string, file: Blob): Promise<void> {
  await run("readwrite", (s) => s.put(file, assignmentId));
}

export function loadFile(assignmentId: string): Promise<Blob | undefined> {
  return run("readonly", (s) => s.get(assignmentId) as IDBRequest<Blob | undefined>);
}

export async function clearFiles(): Promise<void> {
  await run("readwrite", (s) => s.clear());
}
