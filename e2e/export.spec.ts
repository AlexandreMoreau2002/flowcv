import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { accountWithBaseCv } from './helpers'

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')

test('a revision exports once: retouching then downloading r1 again gives the same file', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  await page.getByLabel('Nom', { exact: true }).fill('Camille Exemple')
  await page.getByLabel('Titre', { exact: true }).fill('Développeuse back-end')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()

  await page.getByRole('button', { name: 'PDF', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Télécharger le PDF' })
  await expect(dialog.getByText('CV_Camille_Exemple_base.pdf')).toBeVisible({ timeout: 20_000 })
  await expect(dialog.getByRole('status')).toHaveText('A4 · 1 page')
  await dialog.getByText('Texte extrait du PDF').click()
  await expect(dialog.getByLabel('Texte extrait du PDF')).toContainText('Camille Exemple\nDéveloppeuse back-end')

  const pdfPath = await dialog.getByRole('link', { name: 'Télécharger' }).getAttribute('href')
  const download = page.waitForEvent('download')
  await dialog.getByRole('link', { name: 'Télécharger' }).click()
  const first = readFileSync(await (await download).path())
  expect(first.subarray(0, 5).toString()).toBe('%PDF-')
  await dialog.getByRole('button', { name: 'Fermer' }).click()

  await page.getByLabel('Titre', { exact: true }).fill('Développeuse Python')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()

  const again = await page.request.get(pdfPath ?? '')
  expect(again.status()).toBe(200)
  expect(sha256(await again.body())).toBe(sha256(first))
})

test('unsaved changes are flagged in the export dialog and an overflow shows before downloading', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  await page.getByRole('button', { name: 'Expériences' }).click()
  await page.getByLabel('Intitulé').fill('Poste fictif')
  await page.getByLabel('Puces, une par ligne').fill(Array.from({ length: 70 }, (_, index) => `Réalisation fictive numéro ${index + 1}`).join('\n'))
  await expect(page.getByRole('region', { name: 'Aperçu' }).getByRole('status')).toHaveText('Déborde sur 2 pages')

  await page.getByRole('button', { name: 'PDF', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Télécharger le PDF' })
  await expect(dialog.getByText('Tes modifications non enregistrées ne sont pas dans ce PDF.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Enregistrer d’abord' }).click()
  await expect(dialog.getByText(/r[eé]vision \d/i)).toHaveCount(0)
  await expect(dialog.getByText('Tes modifications non enregistrées ne sont pas dans ce PDF.')).toBeHidden()
  await expect(dialog.getByRole('status')).toHaveText('Déborde sur 2 pages', { timeout: 20_000 })
})

test('the extracted text view follows the reading order', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  await page.getByLabel('Nom', { exact: true }).fill('Camille Exemple')
  await page.getByRole('button', { name: 'Texte extrait' }).click()
  await expect(page.getByLabel('Texte extrait', { exact: true })).toContainText('Camille Exemple')
  await expect(page.getByRole('button', { name: 'Texte extrait' })).toHaveAttribute('aria-pressed', 'true')
})
