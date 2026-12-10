import { createHash } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { accountWithBaseCv } from './helpers'

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')

async function exportFromHistory(page: Page, number: number) {
  await page.getByRole('button', { name: `PDF de la révision ${number}` }).click()
  const dialog = page.getByRole('dialog', { name: 'Télécharger le PDF' })
  const link = dialog.getByRole('link', { name: 'Télécharger' })
  await expect(link).toBeVisible({ timeout: 20_000 })
  const href = await link.getAttribute('href')
  await dialog.getByRole('button', { name: 'Fermer' }).click()
  const response = await page.request.get(href ?? '')
  expect(response.status()).toBe(200)
  return { href: href ?? '', sha: sha256(await response.body()) }
}

test('restoring r2 creates r4, the comparison shows the changes and earlier PDFs still download', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  await page.getByLabel('Nom', { exact: true }).fill('Camille Exemple')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Révision 2 enregistrée')).toBeVisible()
  await page.getByLabel('Nom', { exact: true }).fill('Camille Exemple-Martin')
  await page.getByRole('tab', { name: 'Mise en page' }).click()
  await page.getByRole('button', { name: 'Deux colonnes' }).click()
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Révision 3 enregistrée')).toBeVisible()

  await page.getByRole('button', { name: 'Historique' }).click()
  await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible()
  const revisions = page.getByRole('list', { name: 'Révisions' }).getByRole('listitem')
  await expect(revisions).toHaveCount(3)
  await expect(revisions.first()).toContainText('Actuelle')

  const r2 = await exportFromHistory(page, 2)
  const r3 = await exportFromHistory(page, 3)

  await page.getByLabel('Comparer r2').check()
  await page.getByLabel('Comparer r3').check()
  const comparison = page.getByRole('region', { name: 'Comparaison r2 et r3' })
  await expect(comparison.locator('.dl .d')).toContainText(['Camille Exemple'])
  await expect(comparison.locator('.dl .a')).toContainText(['Camille Exemple-Martin'])
  await expect(comparison.getByText('Colonnes')).toBeVisible()
  await expect(comparison.getByText('1 → 2')).toBeVisible()

  await page.getByRole('button', { name: 'Restaurer la révision 2' }).click()
  await expect(page.getByText('Révision 2 restaurée en révision 4, rien n’est effacé')).toBeVisible()
  await expect(revisions).toHaveCount(4)
  await expect(revisions.first()).toContainText('Restauration de la révision 2')
  await expect(page.getByRole('region', { name: 'Comparaison r2 et r4' }).getByText('Aucun réglage modifié.')).toBeVisible()

  for (const earlier of [r2, r3]) {
    const again = await page.request.get(earlier.href)
    expect(sha256(await again.body())).toBe(earlier.sha)
  }

  await page.getByRole('link', { name: 'Ouvrir dans l’éditeur' }).click()
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Camille Exemple')
  await expect(page.getByText('r4', { exact: true })).toBeVisible()
})

test('the history of another account’s CV shows the not-found page', async ({ browser, page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const other = await browser.newPage()
  await accountWithBaseCv(other)
  await other.goto(`${cvUrl}/historique`)
  await expect(other.getByRole('heading', { name: 'Ce CV est introuvable' })).toBeVisible()
  await other.close()
})
