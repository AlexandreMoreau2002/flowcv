import { createHash } from 'node:crypto'
import { callMcp, createAccount, mcpHeaders } from './helpers'
import { expect, test, type Locator, type Page } from '@playwright/test'

const accountPassword = 'Bloc-8a-au-Sappey!'
const webUrl = 'http://127.0.0.1:5173'

type CvDocument = {
  schemaVersion: 1
  header: { name: string; role: string; contacts: string }
  layout: { fmt: string; cols: number; font: string; base: number; name: number; head: number; lh: number; mx: number; my: number; gap: number; datePos: string; hStyle: string; caps: boolean; accent: string; align: string; photo: boolean }
  sections: { id: string; title: string; col: string; vis: boolean; items: { h?: string; s?: string; d?: string; l?: string; t?: string; b?: string[]; k?: string }[] }[]
}

const baseDocument: CvDocument = {
  schemaVersion: 1,
  header: {
    name: 'Noémie Fictive',
    role: 'Ingénieure logiciel',
    contacts: 'Grenoble\nnoemie.fictive@exemple.fr\n06 00 00 00 02'
  },
  layout: {
    fmt: 'A4', cols: 2, font: 'Source Sans 3', base: 9.5, name: 9, head: 2.5, lh: 1.22,
    mx: 13, my: 11, gap: 7, datePos: 'below', hStyle: 'line', caps: false, accent: '#1A1A1A', align: 'left', photo: false
  },
  sections: [
    { id: 'profil', title: 'Profil', col: 'main', vis: true, items: [{ t: 'Ingénieure logiciel orientée produits utiles et fiables.' }] },
    { id: 'experiences', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Ingénieure logiciel', s: 'Atelier Fictif', d: '2022 – aujourd’hui', l: 'Grenoble', b: ['Applications web testées et accessibles.'] }] },
    { id: 'competences', title: 'Compétences', col: 'side', vis: true, items: [{ k: 'TypeScript · React · Node.js · SQL' }] }
  ]
}

function sha256(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex')
}

async function downloadBytes(page: Page, dialog: Locator) {
  const downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('link', { name: 'Télécharger' }).click()
  const download = await downloadPromise
  const stream = await download.createReadStream()
  expect(stream).not.toBeNull()
  const chunks: Buffer[] = []
  for await (const chunk of stream ?? []) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  return Buffer.concat(chunks)
}

async function exportRevision(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Télécharger le PDF' })
  await expect(dialog.getByRole('link', { name: 'Télécharger' })).toBeVisible({ timeout: 20_000 })
  const href = await dialog.getByRole('link', { name: 'Télécharger' }).getAttribute('href')
  expect(href).toBeTruthy()
  const bytes = await downloadBytes(page, dialog)
  await dialog.getByRole('button', { name: 'Fermer' }).click()
  return { bytes, href: new URL(href ?? '', webUrl).toString() }
}

test('passe le premier essai de bout en bout en local', async ({ browser, page, request }) => {
  const firstEmail = await createAccount(page)
  await page.goto('/compte')
  await expect(page.getByRole('heading', { name: 'Accès des agents' })).toBeVisible()
  await page.getByRole('button', { name: 'Créer un accès' }).click()
  await page.getByRole('button', { name: 'Créer l’accès' }).click()
  const token = await page.getByRole('dialog', { name: 'Branche Claude Code à flowcv' }).locator('.setup-token code').textContent()
  expect(token).toMatch(/^fcv_[A-Za-z0-9_-]{43}$/)
  await page.getByRole('button', { name: 'C’est fait' }).click()

  const headers = mcpHeaders(token ?? '')
  const initialize = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0', id: 1, method: 'initialize', params: {
        protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'flowcv-e2e', version: '1.0.0' }
      }
    },
    headers
  })
  expect(initialize.status()).toBe(200)

  const listedBefore = await callMcp(request, token ?? '', 2, 'list_cvs') as { id: string }[]
  expect(listedBefore).toEqual([])
  const created = await callMcp(request, token ?? '', 3, 'create_cv', { title: 'CV Noémie — base' }) as { cv: { id: string }; revision: { id: string }; links: { editor: string; revision: string } }
  expect(created.cv.id).toBeTruthy()
  const current = await callMcp(request, token ?? '', 4, 'get_cv', { cvId: created.cv.id }) as { document: CvDocument; revision: { id: string } }
  const baseRevision = await callMcp(request, token ?? '', 5, 'save_revision', {
    cvId: created.cv.id,
    baseRevisionId: current.revision.id,
    document: {
      ...baseDocument,
      sections: [baseDocument.sections[1], baseDocument.sections[0], baseDocument.sections[2]]
    },
    label: 'CV de base en deux colonnes'
  }) as { links: { editor: string; revision: string }; revision: { id: string; number: number } }
  expect(baseRevision.revision.number).toBe(2)
  const savedBase = await callMcp(request, token ?? '', 6, 'get_cv', { cvId: created.cv.id }) as { document: CvDocument }
  expect(savedBase.document.sections.map((section) => section.id)).toEqual(['experiences', 'profil', 'competences'])

  const variant = await callMcp(request, token ?? '', 7, 'create_variant', {
    sourceCvId: created.cv.id,
    title: 'Ingénieure plateforme · Nuage Fictif',
    application: {
      company: 'Nuage Fictif',
      role: 'Ingénieure plateforme Kubernetes',
      text: 'Nous cherchons une personne pour administrer Kubernetes et automatiser les déploiements. Expérience attendue : Docker uniquement. Kubernetes reste à apprendre.'
    }
  }) as { cv: { id: string }; links: { editor: string; revision: string } }
  const variantDetails = await callMcp(request, token ?? '', 8, 'get_cv', { cvId: variant.cv.id }) as { application: { text: string }; document: CvDocument; revision: { id: string } }
  expect(variantDetails.application.text).toContain('Docker')
  expect(variantDetails.application.text).toContain('Kubernetes')
  expect(variantDetails.application.text).toMatch(/Expérience attendue : Docker uniquement\./)
  expect(variantDetails.document.header.name).toBe(baseDocument.header.name)

  await page.goto(variant.links.editor)
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue(baseDocument.header.name)

  const firstRevisionUrl = variant.links.revision
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(firstRevisionUrl)
  await expect(page.getByRole('heading', { name: 'Ingénieure plateforme · Nuage Fictif' })).toBeVisible()
  await page.getByRole('button', { name: 'Voir le texte extrait' }).click()
  await expect(page.getByLabel('Texte extrait')).toBeVisible()
  const extracted = await page.getByLabel('Texte extrait').textContent()
  expect(extracted).toBeTruthy()
  expect(extracted?.indexOf(baseDocument.header.name)).toBeGreaterThanOrEqual(0)
  expect(extracted?.indexOf('Ingénieure logiciel')).toBeGreaterThan(extracted?.indexOf(baseDocument.header.name) ?? -1)
  expect(extracted?.indexOf(baseDocument.header.contacts.split('\n')[0])).toBeGreaterThan(extracted?.indexOf('Ingénieure logiciel') ?? -1)
  expect(extracted?.indexOf('Profil')).toBeGreaterThan(extracted?.indexOf(baseDocument.header.contacts.split('\n')[0]) ?? -1)
  await page.getByRole('button', { name: 'Télécharger le PDF' }).click()
  const firstExport = await exportRevision(page)
  expect(firstExport.bytes.subarray(0, 5).toString()).toBe('%PDF-')

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(variant.links.editor)
  await page.locator('button.sect').filter({ hasText: /^Profil$/ }).click()
  const sentence = page.getByLabel('Texte', { exact: true }).first()
  await expect(sentence).toHaveValue(baseDocument.sections[0].items[0].t ?? '')
  await sentence.fill('Ingénieure logiciel orientée produits durables et fiables.')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()
  await page.getByRole('button', { name: 'PDF', exact: true }).click()
  await exportRevision(page)

  await page.getByRole('button', { name: 'Historique' }).click()
  await expect(page).toHaveURL(new RegExp(`/cv/${variant.cv.id}/historique`))
  await page.getByRole('button', { name: /^Restaurer la révision du/ }).last().click()
  await expect(page.getByText(/restaurée, rien n’est effacé/)).toBeVisible()
  const firstAgain = await page.request.get(firstExport.href)
  expect(firstAgain.status()).toBe(200)
  expect(sha256(await firstAgain.body())).toBe(sha256(firstExport.bytes))

  const anonymousContext = await browser.newContext({ baseURL: webUrl })
  const anonymousPage = await anonymousContext.newPage()
  await anonymousPage.goto(firstRevisionUrl)
  await expect(anonymousPage).toHaveURL(/\/connexion[?]suite=/)
  await anonymousPage.getByLabel('Adresse e-mail').fill(firstEmail)
  await anonymousPage.getByLabel('Mot de passe', { exact: true }).fill(accountPassword)
  await anonymousPage.getByRole('button', { name: 'Se connecter' }).click()
  await expect(anonymousPage).toHaveURL(firstRevisionUrl)
  await anonymousContext.close()

  const secondContext = await browser.newContext({ baseURL: webUrl })
  const secondPage = await secondContext.newPage()
  await createAccount(secondPage)
  const firstRevisionApi = new URL(firstRevisionUrl).pathname.replace(/^\/cv\//, '/api/cvs/')
  expect((await secondPage.request.get(firstRevisionApi)).status()).toBe(404)
  expect((await secondPage.request.get(firstExport.href)).status()).toBe(404)
  await secondContext.close()
})
