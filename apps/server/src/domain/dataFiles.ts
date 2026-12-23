import type { AuthUser } from './auth'
import { DomainError } from './errors'
import { dataFiles } from '../db/schema'
import { dirname, join } from 'node:path'
import { and, desc, eq } from 'drizzle-orm'
import type { AppDatabase } from '../db/database'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

export type FileDependencies = { dataDir: string }
type Kind = 'photo' | 'source'
type Row = typeof dataFiles.$inferSelect

const MB = 1024 * 1024
const IMAGES = ['image/png', 'image/jpeg', 'image/webp']
const RULES: Record<Kind, { maxSize: number; types: string[] }> = {
  photo: { maxSize: 5 * MB, types: IMAGES },
  source: { maxSize: 20 * MB, types: [...IMAGES, 'application/pdf', 'application/zip'] }
}

export function sniffFile(bytes: Buffer): string | null {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value)
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'image/png'
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg'
  if (bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp'
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf'
  if (starts(0x50, 0x4b, 0x03, 0x04)) return 'application/zip'
  return null
}

function check(kind: Kind, bytes: Buffer) {
  const rule = RULES[kind]
  if (bytes.length > rule.maxSize) throw new DomainError('VALIDATION', 'fileTooLarge', `Le fichier dépasse ${rule.maxSize / MB} Mo`)
  const mime = sniffFile(bytes)
  if (!mime || !rule.types.includes(mime)) throw new DomainError('VALIDATION', 'fileTypeNotAllowed', "Ce type de fichier n'est pas accepté")
  return mime
}

function cleanName(name: string) {
  const base = name.split(/[\\/]/).pop()?.trim() ?? ''
  const safe = Array.from(base.replace(/[^\p{L}\p{N} ._()-]/gu, '_')).slice(0, 120).join('')
  return /[\p{L}\p{N}]/u.test(safe) ? safe : 'fichier'
}

function store(db: AppDatabase, user: AuthUser, deps: FileDependencies, kind: Kind, name: string, bytes: Buffer) {
  const mime = check(kind, bytes)
  const id = randomUUID()
  const path = join('files', user.id, id)
  mkdirSync(dirname(join(deps.dataDir, path)), { recursive: true })
  const absolute = join(deps.dataDir, path)
  writeFileSync(absolute, bytes)
  const row = { id, ownerId: user.id, kind, name: cleanName(name), mime, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), path, readAt: null, createdAt: new Date().toISOString() }
  try {
    db.insert(dataFiles).values(row).run()
  } catch (error) {
    rmSync(absolute, { force: true })
    throw error
  }
  return row
}

function remove(db: AppDatabase, deps: FileDependencies, row: Row) {
  rmSync(join(deps.dataDir, row.path), { force: true })
  db.delete(dataFiles).where(eq(dataFiles.id, row.id)).run()
}

function readBytes(deps: FileDependencies, row: Row, reason: string) {
  try {
    return readFileSync(join(deps.dataDir, row.path))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new DomainError('NOT_FOUND', reason, 'Ce fichier est introuvable')
    throw error
  }
}

function present(row: Row) {
  return { id: row.id, name: row.name, mime: row.mime, size: row.size, readAt: row.readAt, createdAt: row.createdAt }
}

function photoRow(db: AppDatabase, user: AuthUser) {
  return db.select().from(dataFiles).where(and(eq(dataFiles.ownerId, user.id), eq(dataFiles.kind, 'photo'))).get()
}

function sourceRow(db: AppDatabase, user: AuthUser, id: string) {
  const row = db.select().from(dataFiles).where(and(eq(dataFiles.id, id), eq(dataFiles.ownerId, user.id), eq(dataFiles.kind, 'source'))).get()
  if (!row) throw new DomainError('NOT_FOUND', 'fileNotFound', 'Ce fichier est introuvable')
  return row
}

export function setPhoto(db: AppDatabase, user: AuthUser, deps: FileDependencies, bytes: Buffer) {
  const previous = photoRow(db, user)
  const row = store(db, user, deps, 'photo', 'photo', bytes)
  if (previous) remove(db, deps, previous)
  return { mime: row.mime, size: row.size, updatedAt: row.createdAt }
}

export function getPhoto(db: AppDatabase, user: AuthUser, deps: FileDependencies) {
  const row = photoRow(db, user)
  if (!row) throw new DomainError('NOT_FOUND', 'photoNotFound', "Aucune photo n'est enregistrée")
  return { mime: row.mime, bytes: readBytes(deps, row, 'photoNotFound'), updatedAt: row.createdAt }
}

// La photo prête à entrer dans le HTML du PDF, ou rien si le compte n'en a pas.
export function photoDataUrl(db: AppDatabase, user: AuthUser, deps: FileDependencies) {
  if (!photoRow(db, user)) return undefined
  const { mime, bytes } = getPhoto(db, user, deps)
  return `data:${mime};base64,${bytes.toString('base64')}`
}

export function photoInfo(db: AppDatabase, user: AuthUser) {
  const row = photoRow(db, user)
  return row ? { mime: row.mime, size: row.size, updatedAt: row.createdAt } : null
}

export function deletePhoto(db: AppDatabase, user: AuthUser, deps: FileDependencies) {
  const row = photoRow(db, user)
  if (row) remove(db, deps, row)
}

export function addSourceFile(db: AppDatabase, user: AuthUser, deps: FileDependencies, input: { name: string; bytes: Buffer }) {
  return present(store(db, user, deps, 'source', input.name, input.bytes))
}

export function listSourceFiles(db: AppDatabase, user: AuthUser) {
  return db.select().from(dataFiles).where(and(eq(dataFiles.ownerId, user.id), eq(dataFiles.kind, 'source'))).orderBy(desc(dataFiles.createdAt)).all().map(present)
}

export function readSourceFile(db: AppDatabase, user: AuthUser, deps: FileDependencies, id: string, options: { markRead: boolean }) {
  const row = sourceRow(db, user, id)
  const bytes = readBytes(deps, row, 'fileNotFound')
  return { file: options.markRead ? markSourceFileRead(db, user, id) : present(row), bytes }
}

export function markSourceFileRead(db: AppDatabase, user: AuthUser, id: string) {
  const row = sourceRow(db, user, id)
  const readAt = new Date().toISOString()
  db.update(dataFiles).set({ readAt }).where(eq(dataFiles.id, row.id)).run()
  return present({ ...row, readAt })
}

export function deleteSourceFile(db: AppDatabase, user: AuthUser, deps: FileDependencies, id: string) {
  remove(db, deps, sourceRow(db, user, id))
}
