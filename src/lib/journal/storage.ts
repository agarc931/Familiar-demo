// Local, encrypted journal storage. This module talks only to IndexedDB in
// the current browser and never sends anything. Excerpts can still leave the
// device through the advisor chat: see buildTarotContext() in
// AdvisorChat.tsx and "Ask the advisor about this entry" in the Journal.
//
// The AES-GCM key is generated once per device as a *non-extractable*
// CryptoKey and stored directly in IndexedDB (browsers structured-clone
// CryptoKey objects natively, so the raw key material is never exposed to
// JS as bytes). There is no passphrase, so entries can't be recovered or
// moved to another device.

export type Mood = 'grounded' | 'grateful' | 'curious' | 'energized' | 'anxious' | 'melancholy'

export interface JournalEntry {
  id: string
  createdAt: string
  updatedAt: string
  title: string
  body: string
  mood: Mood | null
  moonPhase: string
  supplies: string[]
  readingNote: string
}

export type JournalEntryInput = {
  id?: string
  title: string
  body: string
  mood: Mood | null
  moonPhase: string
  supplies: string[]
  readingNote: string
}

const DB_NAME = 'familiar-journal'
const DB_VERSION = 1
const ENTRIES_STORE = 'entries'
const KEYS_STORE = 'keys'
const ENCRYPTION_KEY_ID = 'journal-key'

type StoredRecord = {
  id: string
  createdAt: string
  updatedAt: string
  iv: Uint8Array<ArrayBuffer>
  ciphertext: ArrayBuffer
}

type EncryptedPayload = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(ENTRIES_STORE)) {
        db.createObjectStore(ENTRIES_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(KEYS_STORE)) {
        db.createObjectStore(KEYS_STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function getOrCreateKey(db: IDBDatabase): Promise<CryptoKey> {
  const readTx = db.transaction(KEYS_STORE, 'readonly')
  const existing = await idbRequest<CryptoKey | undefined>(
    readTx.objectStore(KEYS_STORE).get(ENCRYPTION_KEY_ID)
  )
  if (existing) return existing

  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  const writeTx = db.transaction(KEYS_STORE, 'readwrite')
  writeTx.objectStore(KEYS_STORE).put(key, ENCRYPTION_KEY_ID)
  await new Promise<void>((resolve, reject) => {
    writeTx.oncomplete = () => resolve()
    writeTx.onerror = () => reject(writeTx.error)
  })
  return key
}

async function encryptPayload(key: CryptoKey, payload: EncryptedPayload): Promise<{ iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer }> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const plaintext = new TextEncoder().encode(JSON.stringify(payload))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext)
  return { iv, ciphertext }
}

async function decryptPayload(key: CryptoKey, iv: Uint8Array<ArrayBuffer>, ciphertext: ArrayBuffer): Promise<EncryptedPayload> {
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return JSON.parse(new TextDecoder().decode(plaintext)) as EncryptedPayload
}

function toEntry(record: StoredRecord, payload: EncryptedPayload): JournalEntry {
  return {
    id: record.id,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    ...payload,
  }
}

export async function listEntries(): Promise<JournalEntry[]> {
  const db = await openDb()
  const key = await getOrCreateKey(db)
  const tx = db.transaction(ENTRIES_STORE, 'readonly')
  const records = await idbRequest<StoredRecord[]>(tx.objectStore(ENTRIES_STORE).getAll())

  const entries = await Promise.all(
    records.map(async record => toEntry(record, await decryptPayload(key, record.iv, record.ciphertext)))
  )

  return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getEntry(id: string): Promise<JournalEntry | null> {
  const db = await openDb()
  const key = await getOrCreateKey(db)
  const tx = db.transaction(ENTRIES_STORE, 'readonly')
  const record = await idbRequest<StoredRecord | undefined>(tx.objectStore(ENTRIES_STORE).get(id))
  if (!record) return null
  return toEntry(record, await decryptPayload(key, record.iv, record.ciphertext))
}

export async function saveEntry(input: JournalEntryInput): Promise<JournalEntry> {
  const db = await openDb()
  const key = await getOrCreateKey(db)

  const now = new Date().toISOString()
  const id = input.id ?? crypto.randomUUID()

  let createdAt = now
  if (input.id) {
    const readTx = db.transaction(ENTRIES_STORE, 'readonly')
    const existing = await idbRequest<StoredRecord | undefined>(readTx.objectStore(ENTRIES_STORE).get(id))
    if (existing) createdAt = existing.createdAt
  }

  const payload: EncryptedPayload = {
    title: input.title,
    body: input.body,
    mood: input.mood,
    moonPhase: input.moonPhase,
    supplies: input.supplies,
    readingNote: input.readingNote,
  }
  const { iv, ciphertext } = await encryptPayload(key, payload)

  const record: StoredRecord = { id, createdAt, updatedAt: now, iv, ciphertext }
  const writeTx = db.transaction(ENTRIES_STORE, 'readwrite')
  writeTx.objectStore(ENTRIES_STORE).put(record)
  await new Promise<void>((resolve, reject) => {
    writeTx.oncomplete = () => resolve()
    writeTx.onerror = () => reject(writeTx.error)
  })

  return toEntry(record, payload)
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(ENTRIES_STORE, 'readwrite')
  tx.objectStore(ENTRIES_STORE).delete(id)
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
