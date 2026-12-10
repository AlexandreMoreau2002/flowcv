import { accountWithBaseCv } from './helpers'
import { expect, test } from '@playwright/test'

test('editing a date and moving a section updates the preview, saving creates revision 2', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  await expect(page.getByText('r1', { exact: true })).toBeVisible()

  await page.getByLabel('Nom', { exact: true }).fill('Alex Exemple')
  await page.getByRole('button', { name: 'Expériences' }).click()
  await page.getByLabel('Intitulé').fill('Développeuse')
  await page.getByLabel('Dates').fill('2023 – 2025')
  await page.getByRole('button', { name: 'Formation', exact: true }).click()
  await page.getByRole('button', { name: 'Monter Formation' }).click()

  const preview = page.getByRole('region', { name: 'Aperçu' })
  await expect(preview.locator('.cv-n')).toHaveText('Alex Exemple')
  await expect(preview.locator('.cv-d').first()).toHaveText('2023 – 2025')
  await expect(preview.locator('.cv-h')).toHaveText(['Formation', 'Expériences'])
  await expect(page.getByText('Modifications non enregistrées')).toBeVisible()

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Révision 2 enregistrée')).toBeVisible()
  await expect(page.getByText('r2', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled()

  await page.reload()
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Alex Exemple')
  await expect(page.getByRole('region', { name: 'Aperçu' }).locator('.cv-h')).toHaveText(['Formation', 'Expériences'])
})

test('a save based on an older revision shows the conflict banner and overwrites nothing', async ({ context, page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const other = await context.newPage()
  await page.goto(cvUrl)
  await other.goto(cvUrl)

  await page.getByLabel('Nom', { exact: true }).fill('Premier onglet')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Révision 2 enregistrée')).toBeVisible()

  await other.getByLabel('Titre', { exact: true }).fill('Second onglet')
  await other.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  const banner = other.getByRole('alert').filter({ hasText: 'a enregistré la révision 2' })
  await expect(banner).toBeVisible()
  await expect(other.getByText('Modifications non enregistrées')).toBeVisible()

  await other.getByRole('button', { name: 'Enregistrer quand même' }).click()
  await expect(other.getByText('Révision 3 enregistrée')).toBeVisible()
  await expect(banner).toBeHidden()

  await page.reload()
  await expect(page.getByText('r3', { exact: true })).toBeVisible()
})

test('reloading after a conflict takes the other session’s revision', async ({ context, page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const other = await context.newPage()
  await page.goto(cvUrl)
  await other.goto(cvUrl)

  await page.getByLabel('Nom', { exact: true }).fill('Version enregistrée')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Révision 2 enregistrée')).toBeVisible()

  await other.getByLabel('Nom', { exact: true }).fill('Version abandonnée')
  await other.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await other.getByRole('button', { name: 'Recharger' }).click()

  await expect(other.getByLabel('Nom', { exact: true })).toHaveValue('Version enregistrée')
  await expect(other.getByText('r2', { exact: true })).toBeVisible()
})

test('a variant without an offer can link one from the Offre tab', async ({ page }) => {
  await accountWithBaseCv(page)
  await page.getByRole('button', { name: 'Nouveau CV' }).click()
  await expect(page).toHaveURL(/\/cv\//)

  await page.getByRole('tab', { name: 'Offre' }).click()
  await expect(page.getByRole('heading', { name: 'Aucune offre liée' })).toBeVisible()
  await page.getByLabel('Entreprise').fill('Atelier Exemple')
  await page.getByLabel('Poste').fill('Développeuse back-end')
  await page.getByLabel('Texte de l’offre').fill('Offre fictive : API Python, tests, PostgreSQL.')
  await page.getByRole('button', { name: 'Lier l’offre' }).click()

  await expect(page.getByText('Offre liée', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Offre enregistrée' })).toBeVisible()
  await expect(page.getByText('Développeuse back-end')).toBeVisible()
})

test('leaving with unsaved changes asks first', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  await page.getByLabel('Nom', { exact: true }).fill('Brouillon')
  await page.getByRole('button', { name: 'Retour à la bibliothèque' }).click()

  const dialog = page.getByRole('dialog', { name: 'Quitter sans enregistrer ?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Rester' }).click()
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Brouillon')
})
