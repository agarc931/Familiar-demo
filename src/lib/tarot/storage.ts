// Local, encrypted tarot reading storage. This module talks only to
// IndexedDB in the current browser and never sends anything, mirroring
// src/lib/journal/storage.ts. Summaries can still leave the device through
// the advisor chat: see buildTarotContext() in AdvisorChat.tsx.
//
// A separate database (and separate device-bound AES-GCM key) from the
// journal, so the two histories stay independently encrypted at rest.

import type { DeckMode, Orientation, SpreadType } from './deck'

export interface ReadingCard {
  position: string
  cardId: string
  orientation: Orientation
}

/** 'physical' = manually logged from an offline reading, not drawn in-app. */
export type ReadingSource = 'digital' | 'physical'

export interface Reading {
  id: string
  createdAt: string
  spreadType: SpreadType
  cards: ReadingCard[]
  moonPhase: string
  /** Optional — absent on readings saved before deck-mode filtering existed; treat as 'full'. */
  deckMode?: DeckMode
  /** Optional — absent on readings saved before physical logging existed; treat as 'digital'. */
  source?: ReadingSource
}

export type ReadingInput = Omit<Reading, 'id' | 'createdAt'>

const DB_NAME = 'familiar-divination'
const DB_VERSION = 1
const READINGS_STORE = 'readings'
const KEYS_STORE = 'keys'
const ENCRYPTION_KEY_ID = 'divination-key'

type StoredRecord = {
  id: string
  createdAt: string
  iv: Uint8Array<ArrayBuffer>
  ciphertext: ArrayBuffer
}

type EncryptedPayload = Omit<Reading, 'id' | 'createdAt'>

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(READINGS_STORE)) {
        db.createObjectStore(READINGS_STORE, { keyPath: 'id' })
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

function toReading(record: StoredRecord, payload: EncryptedPayload): Reading {
  return { id: record.id, createdAt: record.createdAt, ...payload }
}

export async function listReadings(): Promise<Reading[]> {
  const db = await openDb()
  const key = await getOrCreateKey(db)
  const tx = db.transaction(READINGS_STORE, 'readonly')
  const records = await idbRequest<StoredRecord[]>(tx.objectStore(READINGS_STORE).getAll())

  const readings = await Promise.all(
    records.map(async record => toReading(record, await decryptPayload(key, record.iv, record.ciphertext)))
  )

  return readings.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function saveReading(input: ReadingInput): Promise<Reading> {
  const db = await openDb()
  const key = await getOrCreateKey(db)

  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()

  const payload: EncryptedPayload = {
    spreadType: input.spreadType,
    cards: input.cards,
    moonPhase: input.moonPhase,
    deckMode: input.deckMode,
    source: input.source,
  }
  const { iv, ciphertext } = await encryptPayload(key, payload)

  const record: StoredRecord = { id, createdAt, iv, ciphertext }
  const writeTx = db.transaction(READINGS_STORE, 'readwrite')
  writeTx.objectStore(READINGS_STORE).put(record)
  await new Promise<void>((resolve, reject) => {
    writeTx.oncomplete = () => resolve()
    writeTx.onerror = () => reject(writeTx.error)
  })

  return toReading(record, payload)
}

export async function deleteReading(id: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(READINGS_STORE, 'readwrite')
  tx.objectStore(READINGS_STORE).delete(id)
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
