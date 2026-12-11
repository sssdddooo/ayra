"use client";

// Хранилище самих файлов (фото, PDF) в IndexedDB — это база данных внутри браузера.
// В отличие от localStorage, она вмещает сотни мегабайт.

const DB = "ayra-life-files";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result as T);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
  } finally { db.close(); }
}

export const putFile = (id: string, blob: Blob) => run<IDBValidKey>("readwrite", (s) => s.put(blob, id));
export const getFile = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));
export const deleteFile = (id: string) => run<undefined>("readwrite", (s) => s.delete(id));

/** Просим браузер не удалять данные при нехватке места (работает не везде). */
export function askPersist() {
  navigator.storage?.persist?.().catch(() => {});
}

export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / 1024 / 1024).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} МБ`;
}

export function kindOf(type: string, name: string) {
  if (type.startsWith("image/")) return "Фото";
  if (type === "application/pdf" || name.toLowerCase().endsWith(".pdf")) return "PDF";
  const ext = name.split(".").pop();
  return ext && ext !== name ? ext.toUpperCase() : "Файл";
}
