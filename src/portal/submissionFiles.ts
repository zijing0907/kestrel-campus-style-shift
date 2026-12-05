// Uploaded assignment files, kept in this browser's IndexedDB per signed-in account.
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

// Files are stored per signed-in account as "<userId>:<assignmentId>". Files saved before accounts
// existed sit under the bare assignment id and belong to the legacy owner only.
const fileKey = (userId: string, assignmentId: string) => `${userId}:${assignmentId}`;

export async function saveFile(userId: string, assignmentId: string, file: Blob): Promise<void> {
  await run("readwrite", (s) => s.put(file, fileKey(userId, assignmentId)));
}

export async function loadFile(userId: string, assignmentId: string, legacyOwner: boolean): Promise<Blob | undefined> {
  const own = await run("readonly", (s) => s.get(fileKey(userId, assignmentId)) as IDBRequest<Blob | undefined>);
  if (own || !legacyOwner) return own;
  const legacy = await run("readonly", (s) => s.get(assignmentId) as IDBRequest<Blob | undefined>);
  if (!legacy) return undefined;
  await run("readwrite", (s) => s.put(legacy, fileKey(userId, assignmentId)));
  await run("readwrite", (s) => s.delete(assignmentId));
  return legacy;
}

/** Removes one account's stored files; other accounts' files stay. */
export async function clearFiles(userId: string, legacyOwner: boolean): Promise<void> {
  const keys = await run("readonly", (s) => s.getAllKeys());
  const mine = keys.filter((key) => typeof key === "string" && (key.startsWith(`${userId}:`) || (legacyOwner && !key.includes(":"))));
  for (const key of mine) await run("readwrite", (s) => s.delete(key));
}
