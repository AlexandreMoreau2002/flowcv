import { createApp } from './app'
import { testPdf } from '../render/testPdf'
import { createDatabase } from '../db/database'
import { applyDataChanges, getData } from '../domain/data'
import { fixtureCvDocument, type CvDocument } from '@flowcv/cv'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

type Reply = { status: number; body: any }

const document: CvDocument = {
  ...fixtureCvDocument,
  layout: { ...fixtureCvDocument.layout, cols: 2, accent: '#123456', footer: { page: true, text: 'Texte privé du pied' } },
  sections: [
    { id: 'e', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Développeuse', s: 'Norda Énergie', d: 'nov. 2024', b: ['API fictive'] }] },
    { id: 'c', title: 'Compétences', col: 'side', vis: true, items: [{ h: 'Python' }], view: { as: 'levels' } }
  ]
}

async function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const app = createApp(database, { render: async () => testPdf('Python'), dataDir: '/tmp/flowcv-templates-test' })
  const account = async (email: string) => {
    const signup = await app.request('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'abcde' }) })
    const headers = { cookie: signup.headers.get('set-cookie')?.split(';')[0] ?? '', 'content-type': 'application/json' }
    return async (path: string, method = 'GET', body?: unknown): Promise<Reply> => {
      const response = await app.request(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
      return { status: response.status, body: response.status === 204 ? null : await response.json() }
    }
  }
  const request = await account('templates@exemple.fr')
  const blank = (await request('/cvs', 'POST')).body.cv
  const save = async (cvId: string, baseRevisionId: string, next: unknown, extra = {}) =>
    (await request(`/cvs/${cvId}/revisions`, 'POST', { baseRevisionId, document: next, ...extra })).body.cv
  const cv = await save(blank.id, blank.revision.id, document)
  return { app, database, account, request, save, cv }
}

const words = ({ header, sections }: CvDocument) => ({
  header,
  items: sections.map(({ id, title, items }) => ({ id, title, items })).sort((a, b) => a.id.localeCompare(b.id))
})

describe('templates', () => {
  it('crée un template depuis un CV, sans aucun texte du CV', async () => {
    const { request, cv } = await setup()
    const { status, body } = await request('/templates', 'POST', { name: ' Deux colonnes ', from: { cvId: cv.id } })
    expect(status).toBe(201)
    expect(body.template).toMatchObject({ name: 'Deux colonnes', usedBy: 1, layout: { cols: 2, accent: '#123456', footer: { page: true } } })
    expect(body.template.plan).toEqual([{ title: 'Expériences', col: 'main', vis: true }, { title: 'Compétences', col: 'side', vis: true, view: { as: 'levels' } }])
    for (const secret of ['Texte privé', 'Norda', 'Python', 'API fictive']) expect(JSON.stringify(body)).not.toContain(secret)
  })

  it('applique un template sans changer le texte, puis reprend sa dernière version à la demande', async () => {
    const { request, cv } = await setup()
    const { template } = (await request('/templates', 'POST', { name: 'Simple', from: { model: 'simple' } })).body
    const applied = await request(`/cvs/${cv.id}/template`, 'POST', { templateId: template.id, baseRevisionId: cv.revision.id })
    expect(applied.status).toBe(201)
    const first = applied.body.cv
    expect(first.template).toEqual({ id: template.id, name: 'Simple', changed: false })
    expect(first.document.layout).toEqual({ ...template.layout, footer: { ...template.layout.footer, text: 'Texte privé du pied' } })
    expect(words(first.document)).toEqual(words(cv.document))

    // Renommer n'est pas changer la mise en page.
    await request(`/templates/${template.id}`, 'PATCH', { name: 'Simple bleu' })
    expect((await request(`/cvs/${cv.id}`)).body.cv.template).toEqual({ id: template.id, name: 'Simple bleu', changed: false })

    await request(`/templates/${template.id}`, 'PATCH', { layout: { ...template.layout, accent: '#0000aa' } })
    const untouched = (await request(`/cvs/${cv.id}`)).body.cv
    expect(untouched.document).toEqual(first.document)
    expect(untouched.revision.id).toBe(first.revision.id)
    expect(untouched.template.changed).toBe(true)

    const second = (await request(`/cvs/${cv.id}/template`, 'POST', { templateId: template.id, baseRevisionId: first.revision.id })).body.cv
    expect(second.document.layout.accent).toBe('#0000aa')
    expect(second.template.changed).toBe(false)
    expect(words(second.document)).toEqual(words(cv.document))

    // Déjà à jour : aucune révision en double. Base périmée : rien n'est écrit.
    expect((await request(`/cvs/${cv.id}/template`, 'POST', { templateId: template.id, baseRevisionId: second.revision.id })).body.cv.revision.id).toBe(second.revision.id)
    expect((await request(`/cvs/${cv.id}/template`, 'POST', { templateId: template.id, baseRevisionId: first.revision.id })).status).toBe(409)
  })

  it('supprime un template utilisé : le CV garde sa mise en page', async () => {
    const { request, cv } = await setup()
    const { template } = (await request('/templates', 'POST', { name: 'Origine', from: { cvId: cv.id } })).body
    expect((await request(`/templates/${template.id}`, 'DELETE')).status).toBe(204)
    const after = (await request(`/cvs/${cv.id}`)).body.cv
    expect(after.template).toBeNull()
    expect(after.document).toEqual(cv.document)
    expect((await request('/templates')).body.templates).toEqual([])
  })

  it('duplique, et une variante garde le template de sa source', async () => {
    const { request, cv } = await setup()
    const { template } = (await request('/templates', 'POST', { name: 'Origine', from: { cvId: cv.id } })).body
    const copy = (await request('/templates', 'POST', { name: 'Copie', from: { templateId: template.id } })).body.template
    expect(copy).toMatchObject({ name: 'Copie', usedBy: 0, layout: template.layout, plan: template.plan })
    const variant = (await request(`/cvs/${cv.id}/duplicate`, 'POST', { title: 'Offre fictive' })).body.cv
    expect(variant.template).toEqual({ id: template.id, name: 'Origine', changed: false })
  })

  it('retient le template choisi dans le brouillon de l’éditeur', async () => {
    const { request, save, cv } = await setup()
    const { template } = (await request('/templates', 'POST', { name: 'Bandeau', from: { model: 'banner' } })).body
    const saved = await save(cv.id, cv.revision.id, { ...document, layout: template.layout }, { template: { id: template.id, layoutAt: template.layoutAt } })
    expect(saved.template).toEqual({ id: template.id, name: 'Bandeau', changed: false })
  })

  it('refuse un nom vide, un modèle inconnu et un réglage invalide', async () => {
    const { request } = await setup()
    expect((await request('/templates', 'POST', { name: ' ', from: { model: 'simple' } })).body.error.reason).toBe('templateNameRequired')
    expect((await request('/templates', 'POST', { name: 'X', from: { model: 'inconnu' } })).body.error.reason).toBe('templateModelUnknown')
    const { template } = (await request('/templates', 'POST', { name: 'X', from: { model: 'simple' } })).body
    expect((await request(`/templates/${template.id}`, 'PATCH', { layout: { ...template.layout, colW: 10 } })).status).toBe(400)
  })

  it('reste privé : ni lecture, ni modification, ni application par un autre compte', async () => {
    const { account, request, cv } = await setup()
    const { template } = (await request('/templates', 'POST', { name: 'Privé', from: { cvId: cv.id } })).body
    const other = await account('autre@exemple.fr')
    const own = (await other('/cvs', 'POST')).body.cv
    expect((await other('/templates')).body.templates).toEqual([])
    expect((await other(`/templates/${template.id}`)).status).toBe(404)
    expect((await other(`/templates/${template.id}`, 'PATCH', { name: 'Volé' })).status).toBe(404)
    expect((await other(`/templates/${template.id}`, 'DELETE')).status).toBe(404)
    expect((await other('/templates', 'POST', { name: 'Volé', from: { cvId: cv.id } })).status).toBe(404)
    expect((await other('/templates', 'POST', { name: 'Volé', from: { templateId: template.id } })).status).toBe(404)
    expect((await other(`/cvs/${own.id}/template`, 'POST', { templateId: template.id, baseRevisionId: own.revision.id })).status).toBe(404)
    expect((await other(`/cvs/${own.id}/revisions`, 'POST', { baseRevisionId: own.revision.id, document: own.document, template: { id: template.id, layoutAt: template.layoutAt } })).status).toBe(404)
  })
})

describe('niveaux et polices', () => {
  it('recopie le niveau d’un fait confirmé de la Data, jamais celui du document', async () => {
    const { database, request, save, cv } = await setup()
    const { user } = (await request('/me')).body
    const add = (text: string, source: string, level?: number) => ({ op: 'add_entry', entry: { section: 'skill', fields: { title: text }, facts: [{ type: 'skill', text, level, sources: [{ type: source, label: 'Saisie' }] }] } })
    applyDataChanges(database, user, {
      baseRevisionId: getData(database, user).revision.id,
      operations: [add('Python', 'manual', 4), add('Rust', 'github', 5), add('Go', 'manual')],
      author: 'user', via: 'Essai', label: 'Niveaux'
    } as never)
    const [python, rust, go] = getData(database, user).document.entries.map((entry) => entry.facts[0]!.id)
    const items = [{ h: 'Python', factIds: [python] }, { h: 'Rust', factIds: [rust], lv: 5 }, { h: 'Go', factIds: [go], lv: 5 }, { h: 'Inventé', lv: 5 }]
    const saved = await save(cv.id, cv.revision.id, { ...document, sections: [{ ...document.sections[1], items }] })
    expect(saved.document.sections[0].items.map((item: { lv?: number }) => item.lv)).toEqual([4, undefined, undefined, undefined])
  })

  it('sert les polices depuis le serveur, sans adresse extérieure ni chemin libre', async () => {
    const { app } = await setup()
    const css = await (await app.request('/api/render/fonts.css')).text()
    const urls = [...css.matchAll(/url\(["']?([^"')]+)/g)].map((match) => match[1]!)
    expect(urls.length).toBeGreaterThan(24)
    expect(urls.every((url) => url.startsWith('/api/render/fonts/'))).toBe(true)
    const font = await app.request(urls[0]!)
    expect(font.headers.get('content-type')).toBe('font/woff2')
    expect((await app.request('/api/render/fonts/..%2F..%2Fpackage.json')).status).toBe(404)
  })
})
