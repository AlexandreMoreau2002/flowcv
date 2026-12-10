import { expect, test } from '@playwright/test'
import { accountWithBaseCv, duplicateWithOffer } from './helpers'

const role = 'Développeur backend'

test('two variants for the same role keep their own offer, deleting one spares the others', async ({ page }) => {
  await accountWithBaseCv(page)

  await duplicateWithOffer(page, 'CV de base', { company: 'Norda Exemple', role, text: 'API Python, tests automatisés.' })
  await duplicateWithOffer(page, 'CV de base', { company: 'Linea Exemple', role, text: 'Services Node.js, PostgreSQL.' })
  await expect(page.locator('.cvc')).toHaveCount(3)

  await page.getByRole('button', { name: `Supprimer ${role} · Norda Exemple` }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Le CV de base n’est pas touché.')
  await dialog.getByRole('button', { name: 'Supprimer' }).click()

  await expect(page.locator('.cvc')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'CV de base' })).toBeVisible()
  await expect(page.getByRole('heading', { name: `${role} · Linea Exemple` })).toBeVisible()

  await page.getByRole('link', { name: `Ouvrir ${role} · Linea Exemple` }).click()
  await page.getByRole('tab', { name: 'Offre' }).click()
  await expect(page.getByRole('region', { name: 'Offre liée' })).toContainText('Services Node.js, PostgreSQL.')
})

test('the base CV cannot be deleted while variants derive from it', async ({ page }) => {
  await accountWithBaseCv(page)
  await duplicateWithOffer(page, 'CV de base', { company: 'Norda Exemple', role, text: 'API Python.' })

  await page.getByRole('button', { name: 'Supprimer CV de base' }).click()

  await expect(page.getByRole('dialog', { name: 'Garder le CV de base' })).toBeVisible()
  await page.getByRole('button', { name: 'Compris' }).click()
  await expect(page.locator('.cvc')).toHaveCount(2)
})

test('renaming a CV changes its title in the library', async ({ page }) => {
  await accountWithBaseCv(page)

  await page.getByRole('button', { name: 'Renommer CV de base' }).click()
  await page.getByLabel('Titre').fill('Profil complet')
  await page.getByRole('button', { name: 'Renommer', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Profil complet' })).toBeVisible()
})

test('cancelling a deletion keeps the CV', async ({ page }) => {
  await accountWithBaseCv(page)

  await page.getByRole('button', { name: 'Supprimer CV de base' }).click()
  await page.getByRole('button', { name: 'Annuler' }).click()

  await expect(page.locator('.cvc')).toHaveCount(1)
})
