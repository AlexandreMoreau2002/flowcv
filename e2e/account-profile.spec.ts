import { expect, test } from '@playwright/test'
import { createAccount, login, uniqueEmail } from './helpers'

const password = 'Bloc-8a-au-Sappey!'

test('modifie le profil et affiche le nouveau nom dans l’en-tête', async ({ page }) => {
  await createAccount(page)
  await page.goto('/compte')
  await page.getByLabel('Nom').fill('Alexandre Flowcv')
  await page.getByRole('button', { name: 'Enregistrer' }).click()

  await expect(page.getByText('Profil enregistré')).toBeVisible()
  await expect(page.locator('.top-user')).toHaveText('Alexandre Flowcv')
})

test('change le mot de passe puis se reconnecte avec le nouveau', async ({ page }) => {
  const email = await createAccount(page)
  await page.goto('/compte')
  await page.getByRole('button', { name: 'Changer le mot de passe' }).click()
  const dialog = page.getByRole('dialog', { name: 'Changer le mot de passe' })
  await dialog.getByLabel('Mot de passe actuel').fill(password)
  await dialog.getByLabel('Nouveau mot de passe').fill('Nouveau-8a-mot-de-passe!')
  await dialog.getByRole('button', { name: 'Changer le mot de passe' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await login(page, { email, password: 'Nouveau-8a-mot-de-passe!' })
  await expect(page).toHaveURL(/bibliotheque/)
})

test('demande une récupération sans énumérer le compte et refuse un lien invalide', async ({ page, request }) => {
  const email = uniqueEmail()
  const known = await request.post('/api/auth/password-reset', { data: { email } })
  const unknown = await request.post('/api/auth/password-reset', { data: { email: `unknown-${email}` } })
  expect(known.status()).toBe(202)
  expect(unknown.status()).toBe(202)
  expect(await known.json()).toEqual(await unknown.json())

  await page.goto('/reinitialiser?jeton=jeton-invalide')
  await page.getByLabel('Nouveau mot de passe').fill('nouveau-secret')
  await page.getByRole('button', { name: 'Enregistrer le mot de passe' }).click()
  await expect(page.getByRole('alert')).toHaveText('Ce lien n’est plus valable. Demande un nouveau lien.')

  await page.goto('/reinitialiser')
  await expect(page.getByRole('alert')).toHaveText('Ce lien n’est plus valable. Demande un nouveau lien.')
  await expect(page.getByRole('button', { name: 'Enregistrer le mot de passe' })).toBeDisabled()
})

test('ouvre le compte depuis la pastille de l’en-tête sur téléphone en portrait', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await createAccount(page)
  const header = page.locator('header.top')
  await expect(header.getByRole('link', { name: 'flowcv' })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
  await header.getByRole('link', { name: 'Mon compte' }).click()
  await expect(page).toHaveURL(/compte/)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
