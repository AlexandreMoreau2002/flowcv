import { accountWithBaseCv } from './helpers'
import { expect, test } from '@playwright/test'

test('editing a date and moving a section updates the preview, saving creates revision 2', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)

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
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enregistré', exact: true })).toBeDisabled()

  await page.reload()
  await expect(page.getByLabel('Nom', { exact: true })).toHaveValue('Alex Exemple')
  await expect(page.getByRole('region', { name: 'Aperçu' }).locator('.cv-h')).toHaveText(['Formation', 'Expériences'])
})

test('a header link is clickable, a misleading label warns, and both survive a reload', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  const preview = page.getByRole('region', { name: 'Aperçu' })

  await page.getByRole('button', { name: 'Ajouter un lien' }).click()
  await page.getByLabel('Adresse du lien 1').fill('https://www.exemple.fr/camille-demo/')
  await expect(preview.getByRole('link', { name: 'exemple.fr/camille-demo' })).toHaveAttribute('href', 'https://www.exemple.fr/camille-demo/')

  const label = page.getByLabel('Texte affiché du lien 1')
  await expect(label).toHaveAttribute('placeholder', 'exemple.fr/camille-demo')
  await label.fill('autre.exemple.fr')
  await expect(label).toHaveAccessibleDescription(/ressemble à une autre adresse/)

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()
  await page.reload()
  await expect(label).toHaveValue('autre.exemple.fr')
  await expect(page.getByLabel('Adresse du lien 1')).toHaveValue('https://www.exemple.fr/camille-demo/')
  await expect(preview.getByRole('link', { name: 'autre.exemple.fr' })).toBeVisible()

  await page.getByRole('button', { name: 'Retirer le lien 1' }).click()
  await expect(preview.getByRole('link')).toHaveCount(0)
})

test('a save based on an older revision shows the conflict banner and overwrites nothing', async ({ context, page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const other = await context.newPage()
  await page.goto(cvUrl)
  await other.goto(cvUrl)
  // Les deux onglets partent de la même révision : le second doit être chargé avant que le premier enregistre.
  await expect(other.getByLabel('Nom', { exact: true })).toBeVisible()

  await page.getByLabel('Nom', { exact: true }).fill('Premier onglet')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()

  await other.getByLabel('Titre', { exact: true }).fill('Second onglet')
  await other.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  const banner = other.getByRole('alert').filter({ hasText: 'a été enregistré ailleurs' })
  await expect(banner).toBeVisible()
  await expect(other.getByText('Modifications non enregistrées')).toBeVisible()

  await other.getByRole('button', { name: 'Enregistrer quand même' }).click()
  await expect(other.getByText('Modifications enregistrées')).toBeVisible()
  await expect(banner).toBeHidden()

  await page.reload()
  await expect(page.getByLabel('Titre', { exact: true })).toHaveValue('Second onglet')
})

test('reloading after a conflict takes the other session’s revision', async ({ context, page }) => {
  const cvUrl = await accountWithBaseCv(page)
  const other = await context.newPage()
  await page.goto(cvUrl)
  await other.goto(cvUrl)
  // Les deux onglets partent de la même révision : le second doit être chargé avant que le premier enregistre.
  await expect(other.getByLabel('Nom', { exact: true })).toBeVisible()

  await page.getByLabel('Nom', { exact: true }).fill('Version enregistrée')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await expect(page.getByText('Modifications enregistrées')).toBeVisible()

  await other.getByLabel('Nom', { exact: true }).fill('Version abandonnée')
  await other.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await other.getByRole('button', { name: 'Recharger' }).click()

  await expect(other.getByLabel('Nom', { exact: true })).toHaveValue('Version enregistrée')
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

test('on desktop the page never scrolls, the panel and the preview do', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(cvUrl)
  await expect.poll(() => page.locator('.ed .stage').evaluate((stage) => stage.scrollHeight > stage.clientHeight)).toBe(true)
  for (const tab of ['Contenu', 'Mise en page', 'Offre']) {
    await page.getByRole('tab', { name: tab }).click()
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
  }
  expect(await page.locator('.edtop').evaluate((bar) => bar.getBoundingClientRect().bottom)).toBeLessThan(200)
})

test('a network failure while refreshing in the background keeps the editor and the unsaved text', async ({ page }) => {
  const cvUrl = await accountWithBaseCv(page)
  await page.goto(cvUrl)
  const name = page.getByLabel('Nom', { exact: true })
  await name.fill('Saisie non enregistrée')

  let failures = 0
  await page.route(/\/api\/(me|cvs\/[^/]+)$/, (route) => {
    failures += 1
    return route.abort()
  })
  // Revenir sur l'onglet relance les lectures en arrière-plan.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
  await expect.poll(() => failures).toBeGreaterThanOrEqual(2)
  await page.waitForTimeout(300)

  await expect(name).toHaveValue('Saisie non enregistrée')
  await expect(page.getByText('Modifications non enregistrées')).toBeVisible()
})
