import { sampleDocument } from '@flowcv/cv'
import { accountWithBaseCv } from './helpers'
import { expect, test, type Page } from '@playwright/test'

const openLayout = async (page: Page) => {
  await page.getByRole('tab', { name: 'Mise en page' }).click()
}

async function createFromModel(page: Page, model: string, name: string) {
  await page.goto('/templates')
  await page.getByRole('button', { name: 'Nouveau template' }).click()
  const dialog = page.getByRole('dialog', { name: 'Nouveau template' })
  await dialog.getByRole('button', { name: model, exact: true }).click()
  await dialog.getByLabel('Nom du template').fill(name)
  await dialog.getByRole('button', { name: 'Créer le template' }).click()
  await page.waitForURL(/\/templates\/[^/]+$/)
}

test('a template is created, edited, duplicated, renamed and deleted', async ({ page }) => {
  await accountWithBaseCv(page)
  await createFromModel(page, 'Deux colonnes', 'Produit')
  await expect(page.getByRole('heading', { name: 'Produit' })).toBeVisible()

  // The preview follows each setting before anything is saved.
  const sheet = page.locator('.stage .pg')
  await page.getByText('Titres de section', { exact: true }).first().click()
  await page.getByLabel('Style des titres').selectOption('solid')
  await expect(sheet.locator('.cv-h.solid').first()).toBeVisible()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeDisabled()
  await page.reload()
  await expect(sheet.locator('.cv-h.solid').first()).toBeVisible()

  await page.getByRole('button', { name: 'Retour aux templates' }).click()
  await page.getByRole('button', { name: 'Dupliquer Produit' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Dupliquer' }).click()
  await expect(page.getByRole('heading', { name: 'Copie de Produit' })).toBeVisible()

  await page.getByRole('button', { name: 'Renommer Copie de Produit' }).click()
  await page.getByRole('dialog').getByLabel('Nom du template').fill('Essai')
  await page.getByRole('dialog').getByRole('button', { name: 'Renommer' }).click()
  await expect(page.getByRole('heading', { name: 'Essai' })).toBeVisible()

  await page.getByRole('button', { name: 'Supprimer Essai' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click()
  await expect(page.getByRole('heading', { name: 'Essai' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Produit' })).toBeVisible()
})

test('applying a template keeps the text, and later edits reach the CV only on request', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const id = cvUrl.split('/').pop()!
  const readCv = async () => (await (await page.request.get(`/api/cvs/${id}`)).json()).cv
  const text = (cv: { document: { header: unknown; sections: { title: string; items: unknown }[] } }) =>
    JSON.stringify([cv.document.header, cv.document.sections.map(({ title, items }) => [title, items]).sort()])
  const before = await readCv()

  await createFromModel(page, 'Colonne latérale', 'Marqué')
  const templateUrl = page.url()
  await page.goto(cvUrl)
  await openLayout(page)
  await page.getByLabel('Choisir un template').selectOption({ label: 'Marqué' })
  await page.getByRole('button', { name: 'Appliquer' }).click()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeVisible()
  const applied = await readCv()
  expect(applied.template).toMatchObject({ name: 'Marqué', changed: false })
  expect(applied.document.layout.headPos).not.toBe(before.document.layout.headPos)
  expect(text(applied)).toBe(text(before))

  await page.goto(templateUrl)
  await page.getByText('Polices', { exact: true }).click()
  await page.getByLabel('Police du texte').selectOption('Merriweather')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeVisible()
  expect((await readCv()).document).toEqual(applied.document)

  await page.goto(cvUrl)
  await openLayout(page)
  await page.getByRole('button', { name: 'Reprendre la dernière version' }).click()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeVisible()
  const latest = await readCv()
  expect(latest.document.layout.font).toBe('Merriweather')
  expect(latest.template.changed).toBe(false)
  expect(text(latest)).toBe(text(before))
})

test('the panel sets columns, order and section display, and a default value leaves no trace', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const id = cvUrl.split('/').pop()!
  const { cv } = await (await page.request.get(`/api/cvs/${id}`)).json()
  const document = { ...sampleDocument('fr'), layout: { ...cv.document.layout, cols: 1 } }
  const seeded = await page.request.post(`/api/cvs/${id}/revisions`, { data: { baseRevisionId: cv.revision.id, document } })
  expect(seeded.ok()).toBe(true)
  await page.goto(cvUrl)
  await openLayout(page)
  const sheet = page.locator('.stage .pg')
  await page.getByRole('button', { name: 'Deux colonnes' }).click()
  await page.getByRole('button', { name: 'Mettre Profil dans la colonne latérale' }).click()
  await expect(page.getByRole('list', { name: 'Colonne latérale' }).getByText('Profil')).toBeVisible()
  await page.getByRole('button', { name: 'Mettre Profil dans la colonne principale' }).click()
  await page.getByRole('button', { name: 'Une colonne' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeDisabled()

  await page.getByText('Titres de section', { exact: true }).first().click()
  await page.getByRole('group', { name: 'Icônes des titres' }).getByRole('button', { name: 'Contour' }).click()
  await expect(sheet.locator('.cv-h svg').first()).toBeVisible()
  await page.getByRole('group', { name: 'Icônes des titres' }).getByRole('button', { name: 'Aucune' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeDisabled()
})

test('on a phone, the template is reachable and is the only layout setting', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const cvUrl = await accountWithBaseCv(page)
  await page.getByRole('link', { name: 'Templates' }).click()
  await expect(page.getByRole('heading', { name: 'Templates' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await createFromModel(page, 'Classique', 'Sobre et serif')
  await expect(page.getByText('Les réglages d’un template se font sur un ordinateur.')).toBeVisible()

  await page.goto(cvUrl)
  await openLayout(page)
  await expect(page.getByText('Interligne')).toHaveCount(0)
  await page.getByLabel('Choisir un template').selectOption({ label: 'Sobre et serif' })
  await page.getByRole('button', { name: 'Appliquer' }).click()
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByRole('button', { name: 'Enregistré' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('a template of another account cannot be opened', async ({ browser, page }) => {
  await accountWithBaseCv(page)
  await createFromModel(page, 'Sobre', 'Privé')
  const other = await browser.newPage()
  await accountWithBaseCv(other)
  await other.goto(page.url())
  await expect(other.getByRole('heading', { name: 'Ce template est introuvable' })).toBeVisible()
  await other.close()
})
