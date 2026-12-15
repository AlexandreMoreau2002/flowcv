import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDatabase } from '../db/database'
import { mkdtempSync, existsSync, readdirSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { addSourceFile, deletePhoto, deleteSourceFile, getPhoto, listSourceFiles, readSourceFile, setPhoto, sniffFile } from './dataFiles'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const pdf = Buffer.from('%PDF-1.4\n%fin')
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 9, 9])
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBP')])
const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0])

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const insert = database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
  for (const user of [camille, louis]) insert.run(user.id, user.email, null, 'unused', new Date().toISOString())
  return { db: database, deps: { dataDir: mkdtempSync(join(tmpdir(), 'flowcv-files-')) } }
}

describe('fichiers de la Data', () => {
  it('reconnaît les types par leurs octets', () => {
    expect(sniffFile(png)).toBe('image/png')
    expect(sniffFile(pdf)).toBe('application/pdf')
    expect(sniffFile(zip)).toBe('application/zip')
    expect(sniffFile(Buffer.from('bonjour'))).toBeNull()
  })

  it('remplace la photo et efface l’ancien fichier', () => {
    const { db, deps } = setup()
    setPhoto(db, camille, deps, png)
    const [firstFile] = readdirSync(join(deps.dataDir, 'files', 'camille'))
    const second = setPhoto(db, camille, deps, png)
    expect(existsSync(join(deps.dataDir, 'files', 'camille', firstFile!))).toBe(false)
    expect(getPhoto(db, camille, deps).bytes.equals(png)).toBe(true)
    expect(second).toEqual({ mime: 'image/png', size: png.length, updatedAt: expect.any(String) })
    deletePhoto(db, camille, deps)
    expect(() => getPhoto(db, camille, deps)).toThrow(expect.objectContaining({ reason: 'photoNotFound' }))
  })

  it('refuse un PDF en photo et un fichier trop lourd', () => {
    const { db, deps } = setup()
    expect(() => setPhoto(db, camille, deps, pdf)).toThrow(expect.objectContaining({ reason: 'fileTypeNotAllowed' }))
    const heavy = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)])
    expect(() => setPhoto(db, camille, deps, heavy)).toThrow(expect.objectContaining({ reason: 'fileTooLarge' }))
  })

  it('stocke, liste, lit et supprime une source, sans fuite entre comptes', () => {
    const { db, deps } = setup()
    const file = addSourceFile(db, camille, deps, { name: 'Profile.zip', bytes: zip })
    expect(listSourceFiles(db, camille).map((item) => [item.name, item.mime, item.readAt])).toEqual([['Profile.zip', 'application/zip', null]])
    expect(() => readSourceFile(db, louis, deps, file.id, { markRead: false })).toThrow(expect.objectContaining({ reason: 'fileNotFound' }))
    readSourceFile(db, camille, deps, file.id, { markRead: true })
    expect(listSourceFiles(db, camille)[0]!.readAt).not.toBeNull()
    deleteSourceFile(db, camille, deps, file.id)
    expect(listSourceFiles(db, camille)).toEqual([])
  })

  it('ne se sert jamais du nom fourni comme chemin disque', () => {
    const { db, deps } = setup()
    const file = addSourceFile(db, camille, deps, { name: '../../etc/passwd.pdf', bytes: pdf })
    expect(file.name).toBe('passwd.pdf')
    expect(readSourceFile(db, camille, deps, file.id, { markRead: false }).bytes.equals(pdf)).toBe(true)
  })

  it('refuse un faux PDF dont seule l’extension correspond', () => {
    const { db, deps } = setup()
    expect(() => addSourceFile(db, camille, deps, { name: 'faux.pdf', bytes: Buffer.from('pas un pdf') })).toThrow(expect.objectContaining({ reason: 'fileTypeNotAllowed' }))
  })

  it('remplace une photo PNG par un JPEG', () => {
    const { db, deps } = setup()
    setPhoto(db, camille, deps, png)
    setPhoto(db, camille, deps, jpeg)
    const photo = getPhoto(db, camille, deps)
    expect(photo.mime).toBe('image/jpeg')
    expect(photo.bytes.equals(jpeg)).toBe(true)
    expect(readdirSync(join(deps.dataDir, 'files', 'camille'))).toHaveLength(1)
  })

  it('isole la photo entre deux comptes', () => {
    const { db, deps } = setup()
    setPhoto(db, camille, deps, png)
    setPhoto(db, louis, deps, jpeg)
    deletePhoto(db, louis, deps)
    expect(getPhoto(db, camille, deps).bytes.equals(png)).toBe(true)
    expect(() => getPhoto(db, louis, deps)).toThrow(expect.objectContaining({ reason: 'photoNotFound' }))
    deletePhoto(db, louis, deps)
    expect(getPhoto(db, camille, deps).mime).toBe('image/png')
  })

  it('reconnaît JPEG et WebP, pas un RIFF sans WEBP', () => {
    expect(sniffFile(jpeg)).toBe('image/jpeg')
    expect(sniffFile(webp)).toBe('image/webp')
    expect(sniffFile(Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WAVE')]))).toBeNull()
  })

  it('respecte le plafond exact de la photo et refuse un buffer vide', () => {
    const { db, deps } = setup()
    const limit = 5 * 1024 * 1024
    const exact = Buffer.concat([png, Buffer.alloc(limit - png.length)])
    expect(() => setPhoto(db, camille, deps, exact)).not.toThrow()
    const over = Buffer.concat([png, Buffer.alloc(limit + 1 - png.length)])
    expect(() => setPhoto(db, camille, deps, over)).toThrow(expect.objectContaining({ reason: 'fileTooLarge' }))
    expect(() => setPhoto(db, camille, deps, Buffer.alloc(0))).toThrow(expect.objectContaining({ reason: 'fileTypeNotAllowed' }))
    expect(() => addSourceFile(db, camille, deps, { name: 'vide.pdf', bytes: Buffer.alloc(0) })).toThrow(expect.objectContaining({ reason: 'fileTypeNotAllowed' }))
  })

  it('supprime la source du disque et refuse à un autre compte', () => {
    const { db, deps } = setup()
    const file = addSourceFile(db, camille, deps, { name: 'cv.pdf', bytes: pdf })
    expect(() => deleteSourceFile(db, louis, deps, file.id)).toThrow(expect.objectContaining({ reason: 'fileNotFound' }))
    expect(readdirSync(join(deps.dataDir, 'files', 'camille'))).toHaveLength(1)
    deleteSourceFile(db, camille, deps, file.id)
    expect(readdirSync(join(deps.dataDir, 'files', 'camille'))).toHaveLength(0)
  })

  it('marque la lecture seulement à la demande', () => {
    const { db, deps } = setup()
    const file = addSourceFile(db, camille, deps, { name: 'cv.pdf', bytes: pdf })
    expect(readSourceFile(db, camille, deps, file.id, { markRead: false }).file.readAt).toBeNull()
    expect(listSourceFiles(db, camille)[0]!.readAt).toBeNull()
    expect(readSourceFile(db, camille, deps, file.id, { markRead: true }).file.readAt).not.toBeNull()
  })

  it('nomme « fichier » un nom sans lettre ni chiffre', () => {
    const { db, deps } = setup()
    expect(addSourceFile(db, camille, deps, { name: '..', bytes: pdf }).name).toBe('fichier')
  })
})
