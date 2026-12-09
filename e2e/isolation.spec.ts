import { expect, test, type Page } from '@playwright/test'

const camille = { email: 'camille.demo@exemple.fr', password: 'demo-camille' }
const louis = { email: 'louis.demo@exemple.fr', password: 'demo-louis' }

async function login(page: Page, account: { email: string; password: string }) {
  await page.goto('/connexion')
  await page.getByLabel('Adresse e-mail').fill(account.email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(account.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/bibliotheque/)
}

test('each account lists only its own CVs as maquette cards', async ({ browser }) => {
  const camillePage = await (await browser.newContext()).newPage()
  const louisPage = await (await browser.newContext()).newPage()

  await login(camillePage, camille)
  await login(louisPage, louis)

  await expect(camillePage.locator('.cvc')).toHaveCount(2)
  await expect(camillePage.getByText('2 documents')).toBeVisible()
  await expect(camillePage.getByRole('heading', { name: 'Front-end · Atelier Exemple' })).toBeVisible()
  await expect(louisPage.locator('.cvc')).toHaveCount(1)
  await expect(louisPage.getByText('Front-end · Atelier Exemple')).toHaveCount(0)
})

test('opening an owned CV shows its title and a read-only preview', async ({ page }) => {
  await login(page, camille)

  await page.getByRole('link', { name: 'Ouvrir Front-end · Atelier Exemple' }).click()

  await expect(page).toHaveURL(/\/cv\//)
  await expect(page.getByRole('heading', { name: 'Front-end · Atelier Exemple' })).toBeVisible()
  await expect(page.locator('.stage .cv-n')).toHaveText('Camille Exemple')
  await expect(page.locator('main').locator('input, textarea, [contenteditable="true"]')).toHaveCount(0)
})

test('a CV URL copied from another account shows the not-found page', async ({ browser }) => {
  const camillePage = await (await browser.newContext()).newPage()
  await login(camillePage, camille)
  await camillePage.getByRole('link', { name: 'Ouvrir CV de base' }).click()
  await expect(camillePage).toHaveURL(/\/cv\//)
  const copiedUrl = camillePage.url()

  const louisPage = await (await browser.newContext()).newPage()
  await login(louisPage, louis)
  const response = louisPage.waitForResponse((res) => res.url().includes('/api/cvs/'))
  await louisPage.goto(copiedUrl)

  expect((await response).status()).toBe(404)
  await expect(louisPage.getByRole('heading', { name: 'Ce CV est introuvable' })).toBeVisible()
  await expect(louisPage).toHaveTitle('CV introuvable · flowcv')
  await expect(louisPage.getByRole('link', { name: 'Retour à la bibliothèque' })).toBeVisible()
})
