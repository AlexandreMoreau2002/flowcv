import { expect, type Page } from '@playwright/test'

export const camille = { email: 'camille.demo@exemple.fr', password: 'demo-camille' }
export const louis = { email: 'louis.demo@exemple.fr', password: 'demo-louis' }

export function uniqueEmail() {
  return `test-${Date.now()}-${Math.random().toString(16).slice(2)}@exemple.fr`
}

export async function createAccount(page: Page, address = uniqueEmail()) {
  await page.goto('/inscription')
  await page.getByLabel('Adresse e-mail').fill(address)
  await page.getByLabel('Mot de passe', { exact: true }).fill('Bloc-8a-au-Sappey!')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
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
