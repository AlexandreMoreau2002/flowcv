import { expect, test } from '@playwright/test'
import { createAccount } from './helpers'

test.describe('interface en anglais', () => {
  test.use({ locale: 'en-US' })

  test('suit la langue du navigateur et traduit les parcours principaux', async ({ page }) => {
    await page.goto('/connexion')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await createAccount(page)
    await expect(page.getByRole('link', { name: 'Library' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible()

    await page.getByRole('button', { name: /Create an empty CV/ }).click()
    await expect(page).toHaveURL(/\/cv\//)
    await expect(page.getByRole('link', { name: 'Back to the library' }).or(page.getByRole('button', { name: 'Back to the library' }))).toBeVisible()
    await page.getByRole('button', { name: /History/ }).first().click()
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()

    await page.goto('/compte')
    await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'English' })).toHaveAttribute('aria-checked', 'true')
  })
})

test('garde le français choisi dans Compte après rechargement', async ({ page }) => {
  await createAccount(page)
  await page.goto('/compte')
  await page.getByRole('radio', { name: 'English' }).click()
  await expect(page.getByRole('link', { name: 'Library' })).toBeVisible()
  await page.getByRole('radio', { name: 'Français' }).click()
  await expect(page.getByRole('link', { name: 'Bibliothèque' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Bibliothèque' })).toBeVisible()
})

test('applique la langue du compte sans stockage local, malgré un navigateur en français', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'fr-FR' })
  const page = await context.newPage()
  await createAccount(page)
  await page.goto('/compte')
  await page.getByRole('radio', { name: 'English' }).click()
  await expect(page.getByRole('link', { name: 'Library' })).toBeVisible()
  // Nouvelle session sans stockage local : seule la langue du compte peut donner l'anglais.
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('link', { name: 'Library' })).toBeVisible()
  await context.close()
})
