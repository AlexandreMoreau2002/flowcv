import { createAccount } from './helpers'
import { expect, test } from '@playwright/test'

const password = 'Bloc-8a-au-Sappey!'

test.use({ viewport: { width: 375, height: 812 } })

test('mobile revision link shows the preview and downloads its frozen PDF', async ({ browser, page }) => {
  const email = await createAccount(page)
  await page.getByRole('button', { name: /Créer un CV vide/ }).click()
  await page.waitForURL(/\/cv\/[^/]+$/)
  const cvUrl = page.url()
  const cvId = cvUrl.split('/').pop() ?? ''
  const current = await page.evaluate(async (id) => {
    const response = await fetch(`/api/cvs/${id}`)
    return await response.json() as { cv: { document: Record<string, unknown>; revision: { id: string } } }
  }, cvId)
  const saved = await page.evaluate(async ({ id, document, revisionId }) => {
    const response = await fetch(`/api/cvs/${id}/revisions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: revisionId, document })
    })
    return await response.json() as { cv: { revision: { id: string; number: number } } }
  }, { id: cvId, document: current.cv.document, revisionId: current.cv.revision.id })
  const revisionUrl = `/cv/${cvId}/revisions/${saved.cv.revision.id}`

  await page.goto(revisionUrl)
  await expect(page.getByRole('heading', { name: 'CV de base' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Aperçu de la révision' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Voir le texte extrait' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ce qui a changé' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Télécharger le PDF' }).click()
  await expect(page.getByRole('dialog', { name: 'Télécharger le PDF' })).toBeVisible()
  await page.getByRole('dialog', { name: 'Télécharger le PDF' }).getByRole('link', { name: 'Télécharger' }).click()
  await expect((await download).suggestedFilename()).toMatch(/\.pdf$/)

  const cleanContext = await browser.newContext({ viewport: { width: 375, height: 812 } })
  const cleanPage = await cleanContext.newPage()
  await cleanPage.goto(revisionUrl)
  await expect(cleanPage).toHaveURL(/\/connexion\?suite=/)
  await cleanPage.getByLabel('Adresse e-mail').fill(email)
  await cleanPage.getByLabel('Mot de passe', { exact: true }).fill(password)
  await cleanPage.getByRole('button', { name: 'Se connecter' }).click()
  await expect(cleanPage).toHaveURL(new RegExp(`${revisionUrl}$`))
  await expect(cleanPage.getByRole('heading', { name: 'Ce qui a changé' })).toBeVisible()
  await cleanContext.close()
})

test('editor and history fit a 375px viewport without page overflow', async ({ page }) => {
  await createAccount(page)
  await page.getByRole('button', { name: /Créer un CV vide/ }).click()
  await expect(page.getByLabel('Nom', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.goto(`${page.url()}/historique`)
  await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
