import { expect, test } from '@playwright/test'

function email() {
  return `test-${Date.now()}-${Math.random().toString(16).slice(2)}@exemple.fr`
}

async function createAccount(page: import('@playwright/test').Page, address = email()) {
  await page.goto('/inscription')
  await page.getByLabel('Adresse e-mail').fill(address)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Bloc-8a-au-Sappey!')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/bibliotheque/)
  return address
}

test('signup leads to the empty library', async ({ page }) => {
  await createAccount(page)

  await expect(page.getByRole('heading', { name: 'Mes CV' })).toBeVisible()
  await expect(page.getByText('Aucun CV pour l’instant.')).toBeVisible()
  await expect(page.getByText('Commence par ton CV de base')).toBeVisible()
})

test('reload keeps a valid session in the library', async ({ page }) => {
  await createAccount(page)
  await page.reload()

  await expect(page.getByText('Commence par ton CV de base')).toBeVisible()
})

test('a visitor is redirected from the library to login', async ({ page }) => {
  await page.goto('/bibliotheque')

  await expect(page).toHaveURL(/connexion/)
})

test('password strength changes from weak to strong without blocking signup', async ({ page }) => {
  await page.goto('/inscription')
  await page.getByLabel('Mot de passe', { exact: true }).fill('abcde')

  await expect(page.getByText(/Faible/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Créer mon compte' })).toBeEnabled()
  await page.getByLabel('Mot de passe', { exact: true }).fill('Bloc-8a-au-Sappey!')

  await expect(page.getByText('Fort')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Créer mon compte' })).toBeEnabled()
})

test('slow API responses show the loader and skeleton cards', async ({ page }) => {
  await createAccount(page)
  await page.route('**/api/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_000))
    await route.continue()
  })
  await page.goto('/bibliotheque')

  await expect(page.locator('.loader')).toBeVisible()
  await expect(page.locator('.skeleton-card').first()).toBeVisible({ timeout: 5_000 })
})

test('an aborted session request shows an error and retry recovers', async ({ page }) => {
  await page.route('**/api/me', (route) => route.abort())
  await page.goto('/bibliotheque')

  await expect(page.getByRole('heading', { name: 'Le serveur ne répond pas' })).toBeVisible()
  await page.unroute('**/api/me')
  await page.getByRole('button', { name: 'Réessayer' }).click()

  await expect(page).toHaveURL(/connexion/)
})

test('wrong password shows an alert and keeps the email', async ({ page }) => {
  const address = await createAccount(page)
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL(/connexion/)
  await page.getByLabel('Adresse e-mail').fill(address)
  await page.getByLabel('Mot de passe', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Se connecter' }).click()

  await expect(page.getByRole('alert')).toContainText('E-mail ou mot de passe incorrect')
  await expect(page.getByLabel('Adresse e-mail')).toHaveValue(address)
})

test('double-clicking login sends one request', async ({ page }) => {
  const address = await createAccount(page)
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL(/connexion/)
  await page.getByLabel('Adresse e-mail').fill(address)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Bloc-8a-au-Sappey!')
  let requests = 0
  page.on('request', (request) => { if (request.url().endsWith('/api/auth/login')) requests += 1 })

  await page.getByRole('button', { name: 'Se connecter' }).dblclick()
  await expect(page).toHaveURL(/bibliotheque/)
  expect(requests).toBe(1)
})

test('on a phone the header gives access to the Data', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await createAccount(page)
  const data = page.getByRole('link', { name: 'Data', exact: true })

  await expect(data).toBeVisible()
  await data.click()

  await expect(page).toHaveURL(/\/data$/)
  await expect(page.getByRole('heading', { name: 'Data', level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
