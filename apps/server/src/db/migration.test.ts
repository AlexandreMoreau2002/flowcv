import { join } from 'node:path'
import { tmpdir } from 'node:os'
import Database from 'better-sqlite3'
import { createDatabase } from './database'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { afterEach, describe, expect, it } from 'vitest'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { camilleBase, camilleVariant, louisBase } from '../seed/documents'
import { getCv, listCvs } from '../domain/cvs'
import { listTemplates } from '../domain/templates'

const DATE = '2026-11-02T08:00:00.000Z'
const directories: string[] = []

// Une base telle que la version en ligne la laisse : migrations 0000 à 0008, puis des lignes écrites à l'ancien format.
function oldDatabase() {
  const directory = mkdtempSync(join(tmpdir(), 'flowcv-migration-'))
  directories.push(directory)
  const file = join(directory, 'flowcv.sqlite')
  const client = new Database(file)
  client.pragma('foreign_keys = ON')
  const migrations = join(directory, 'drizzle')
  cpSync(join(import.meta.dirname, '../../drizzle'), migrations, { recursive: true })
  const journalFile = join(migrations, 'meta/_journal.json')
  const journal = JSON.parse(readFileSync(journalFile, 'utf8')) as { entries: { idx: number }[] }
  writeFileSync(journalFile, JSON.stringify({ ...journal, entries: journal.entries.filter(({ idx }) => idx <= 8) }))
  migrate(drizzle(client), { migrationsFolder: migrations })

  const user = client.prepare("INSERT INTO users (id, email, locale, password_hash, created_at) VALUES (?, ?, ?, 'x', ?)")
  const cv = client.prepare('INSERT INTO cvs (id, owner_id, title, kind, source_cv_id, current_revision_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
  const revision = client.prepare("INSERT INTO revisions (id, cv_id, owner_id, number, document, author, via, label, created_at) VALUES (?, ?, ?, ?, ?, 'user', 'Bibliothèque', 'Version initiale', ?)")
  user.run('camille', 'camille.demo@exemple.fr', null, DATE)
  user.run('louis', 'louis.demo@exemple.fr', 'en', DATE)
  user.run('vide', 'vide.demo@exemple.fr', null, DATE)

  // Le premier format n'avait pas de schemaVersion.
  const { schemaVersion: _version, ...firstFormat } = louisBase
  const changed = { ...camilleBase, layout: { ...camilleBase.layout, accent: '#123456', cols: 2 }, sections: [...camilleBase.sections, { id: 'sans-titre', title: ' ', col: 'main', vis: true, items: [] }, { id: 'cachee', title: 'Bénévolat', col: 'side', vis: false, items: [{ t: 'Texte privé' }] }] }
  cv.run('base', 'camille', 'CV de base', 'base', null, 'base-2', DATE, DATE)
  revision.run('base-1', 'base', 'camille', 1, JSON.stringify(camilleBase), DATE)
  revision.run('base-2', 'base', 'camille', 2, JSON.stringify(changed), DATE)
  cv.run('variante', 'camille', 'Offre fictive', 'variant', 'base', 'variante-1', DATE, DATE)
  revision.run('variante-1', 'variante', 'camille', 1, JSON.stringify(camilleVariant), DATE)
  cv.run('louis-base', 'louis', 'CV de base', 'base', null, 'louis-1', DATE, DATE)
  revision.run('louis-1', 'louis-base', 'louis', 1, JSON.stringify(firstFormat), DATE)
  client.prepare("INSERT INTO exports (id, revision_id, cv_id, owner_id, path, sha256, size, page_count, text, created_at) VALUES ('export', 'base-1', 'base', 'camille', 'exports/base-1.pdf', 'abc', 12, 1, 'Camille', ?)").run(DATE)
  const rows = () => ({
    cvs: client.prepare('SELECT id, title, kind, source_cv_id, current_revision_id, created_at, updated_at FROM cvs ORDER BY id').all(),
    revisions: client.prepare('SELECT * FROM revisions ORDER BY id').all(),
    exports: client.prepare('SELECT * FROM exports ORDER BY id').all()
  })
  const before = rows()
  client.close()
  return { file, before, changed }
}

const account = (id: string) => ({ id, email: `${id}@exemple.fr`, name: null, locale: null })

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true })
})

describe('migration vers les templates, sur une base remplie', () => {
  it('garde à l’identique les CV, les révisions et les exports', () => {
    const { file, before } = oldDatabase()
    createDatabase(file).$client.close()
    // Un second démarrage ne crée rien de plus.
    const db = createDatabase(file)
    expect({
      cvs: db.$client.prepare('SELECT id, title, kind, source_cv_id, current_revision_id, created_at, updated_at FROM cvs ORDER BY id').all(),
      revisions: db.$client.prepare('SELECT * FROM revisions ORDER BY id').all(),
      exports: db.$client.prepare('SELECT * FROM exports ORDER BY id').all()
    }).toEqual(before)
    expect(db.$client.prepare('SELECT count(*) AS n FROM templates').get()).toEqual({ n: 2 })
    expect(db.$client.pragma('foreign_key_check')).toEqual([])
    db.$client.close()
  })

  it('fait du CV de base courant le premier template, sans son contenu', () => {
    const { file, changed } = oldDatabase()
    const db = createDatabase(file)
    const [template, ...others] = listTemplates(db, account('camille'))
    expect(others).toEqual([])
    expect(template).toMatchObject({ name: 'Ancien CV de base', layout: changed.layout, usedBy: 2 })
    expect(template!.plan).toEqual([...camilleBase.sections.map(({ title, col, vis }) => ({ title, col, vis })), { title: 'Bénévolat', col: 'side', vis: false }])
    expect(JSON.stringify(template)).not.toContain('Texte privé')
    expect(listCvs(db, account('camille')).map((cv) => cv.template)).toEqual([0, 1].map(() => ({ id: template!.id, name: 'Ancien CV de base', changed: false })))
    expect(getCv(db, account('camille'), 'variante').document).toEqual(camilleVariant)
    db.$client.close()
  })

  it('lit le premier format et suit la langue du compte ; un compte sans CV reste vide', () => {
    const db = createDatabase(oldDatabase().file)
    expect(listTemplates(db, account('louis'))).toMatchObject([{ name: 'Former base CV', layout: louisBase.layout }])
    expect(listTemplates(db, account('vide'))).toEqual([])
    db.$client.close()
  })
})
