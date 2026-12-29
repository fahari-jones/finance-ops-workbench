import { isBooks, type Books } from './engine'

/**
 * Browser-only persistence for the unified books (opening balances,
 * transactions, bank statement balances).
 *
 * IndexedDB is the primary store: it survives closing the browser and
 * turning the computer off, holds far more than localStorage, and can be
 * protected from automatic eviction when the browser grants persistent
 * storage. localStorage is only a fallback. Nothing here talks to a
 * server, so records never leave this device unless the visitor exports
 * a backup file themselves.
 */

const DB_NAME = 'finance-ops-workbench'
const DB_VERSION = 2
const STORE = 'books'
const KEY = 'unified-v2'
const FALLBACK_KEY = 'finance-ops-workbench:unified-fallback:v2'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function tx<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = run(db.transaction(STORE, mode).objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

const hasIndexedDb = () => typeof window !== 'undefined' && 'indexedDB' in window

function readFallback(): Books | null {
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isBooks(parsed) ? parsed : null
  } catch {
    return null
  }
}

export async function loadBooks(): Promise<Books | null> {
  if (!hasIndexedDb()) return readFallback()
  const db = await openDb()
  try {
    const stored = await tx<unknown>(db, 'readonly', (s) => s.get(KEY))
    if (isBooks(stored)) return stored
    return readFallback()
  } finally {
    db.close()
  }
}

export async function storeBooks(books: Books): Promise<void> {
  if (!hasIndexedDb()) {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(books))
    return
  }
  const db = await openDb()
  try {
    await tx(db, 'readwrite', (s) => s.put(books, KEY))
  } finally {
    db.close()
  }
}

export type StorageStatus = {
  persistent: boolean | null
  usageBytes: number | null
  quotaBytes: number | null
}

/** Ask the browser to protect this site's storage from automatic eviction. */
export async function requestPersistentStorage(): Promise<StorageStatus> {
  const status: StorageStatus = { persistent: null, usageBytes: null, quotaBytes: null }
  try {
    if (navigator.storage?.persist) status.persistent = await navigator.storage.persist()
    else if (navigator.storage?.persisted) status.persistent = await navigator.storage.persisted()
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate()
      status.usageBytes = estimate.usage ?? null
      status.quotaBytes = estimate.quota ?? null
    }
  } catch {
    // Storage status is informational only.
  }
  return status
}
