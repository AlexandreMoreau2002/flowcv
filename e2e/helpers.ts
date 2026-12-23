import { expect, type APIRequestContext, type Page } from '@playwright/test'

export const camille = { email: 'camille.demo@exemple.fr', password: 'demo-camille' }
export const louis = { email: 'louis.demo@exemple.fr', password: 'demo-louis' }

export const mcpHeaders = (token: string) => ({
  accept: 'application/json, text/event-stream',
  authorization: `Bearer ${token}`,
  'content-type': 'application/json'
})

export async function callMcp(request: APIRequestContext, token: string, id: number, name: string, args: Record<string, unknown> = {}) {
  const response = await request.post('http://127.0.0.1:8787/mcp', {
    data: { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } },
    headers: mcpHeaders(token)
  })
  expect(response.status()).toBe(200)
  const payload = await response.json() as { result?: { content?: { text?: string }[]; isError?: boolean }; error?: unknown }
  expect(payload.error).toBeUndefined()
  expect(payload.result?.isError).not.toBe(true)
  const text = payload.result?.content?.[0]?.text
  expect(text).toBeTruthy()
  return JSON.parse(text ?? '') as unknown
}

export function uniqueEmail() {
  return `test-${Date.now()}-${Math.random().toString(16).slice(2)}@exemple.fr`
}

export async function createAccount(page: Page, address = uniqueEmail()) {
  await page.goto('/inscription')
  // Sélecteurs indépendants de la langue de l'interface.
  await page.locator('#email').fill(address)
  await page.locator('#password').fill('Bloc-8a-au-Sappey!')
  await page.locator('form button[type=submit]').click()
  await expect(page).toHaveURL(/bibliotheque/)
  return address
}

export async function login(page: Page, account: { email: string; password: string }) {
  await page.goto('/connexion')
  await page.getByLabel('Adresse e-mail').fill(account.email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(account.password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/bibliotheque/)
}

// A fresh account with one blank base CV, back in the library.
export async function accountWithBaseCv(page: Page) {
  await createAccount(page)
  await page.getByRole('button', { name: /Créer un CV vide/ }).click()
  await expect(page).toHaveURL(/\/cv\//)
  const cvUrl = page.url()
  await page.goto('/bibliotheque')
  await expect(page.getByRole('heading', { name: 'CV de base' })).toBeVisible()
  return cvUrl
}

export async function duplicateWithOffer(page: Page, source: string, offer: { company: string; role: string; text: string }) {
  await page.getByRole('button', { name: `Dupliquer ${source}` }).click()
  const dialog = page.getByRole('dialog', { name: 'Créer une variante' })
  await dialog.getByLabel('Entreprise').fill(offer.company)
  await dialog.getByLabel('Poste').fill(offer.role)
  await dialog.getByLabel('Texte de l’offre').fill(offer.text)
  await dialog.getByRole('button', { name: 'Créer la variante' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: `${offer.role} · ${offer.company}` })).toBeVisible()
}

export async function agentToken(page: Page) {
  await page.goto('/compte')
  await page.getByRole('button', { name: 'Créer un accès' }).click()
  await page.getByRole('button', { name: 'Créer l’accès' }).click()
  const token = await page.getByRole('dialog', { name: 'Branche Claude Code à flowcv' }).locator('.setup-token code').textContent()
  expect(token).toMatch(/^fcv_/)
  await page.getByRole('button', { name: 'C’est fait' }).click()
  return token ?? ''
}
