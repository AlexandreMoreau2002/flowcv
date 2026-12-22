import { strToU8, zipSync } from 'fflate'
import { callMcp, createAccount, mcpHeaders } from './helpers'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const linkedinZip = () => Buffer.from(zipSync({ 'Positions.csv': strToU8('Company Name,Title\nNorda Énergie,Développeuse backend\n') }))

const githubFact = { type: 'achievement', text: 'Automatisation des déploiements', sources: [{ type: 'github', label: 'norda-infra' }] }
const experience = (facts: unknown[] = []) => ({ op: 'add_entry', entry: { section: 'experience', fields: { title: 'Développeuse backend', org: 'Norda Énergie' }, facts } })

type DataRead = { revision: { id: string; number: number }; entries: { facts: { status: string }[] }[] }

async function agentToken(page: Page) {
  await page.goto('/compte')
  await page.getByRole('button', { name: 'Créer un accès' }).click()
  await page.getByRole('button', { name: 'Créer l’accès' }).click()
  const token = await page.getByRole('dialog', { name: 'Branche Claude Code à flowcv' }).locator('.setup-token code').textContent()
  expect(token).toMatch(/^fcv_/)
  await page.getByRole('button', { name: 'C’est fait' }).click()
  return token ?? ''
}

const readData = (request: APIRequestContext, token: string) => callMcp(request, token, 1, 'get_data') as Promise<DataRead>

async function agentAdds(request: APIRequestContext, token: string, operations: unknown[]) {
  const { revision } = await readData(request, token)
  await callMcp(request, token, 2, 'apply_data_changes', { baseRevisionId: revision.id, label: 'Import par l’agent', operations })
}

// Écriture par la session de l'app, sans passer par les formulaires.
async function userAdds(page: Page, operations: unknown[]) {
  const current = await (await page.request.get('/api/data')).json() as { data: { revision: { id: string } } }
  const response = await page.request.post('/api/data/changes', { data: { baseRevisionId: current.data.revision.id, operations } })
  expect(response.status()).toBe(201)
}

const entryCard = (page: Page) => page.getByRole('article', { name: 'Développeuse backend' })
const fact = (page: Page, text: string) => entryCard(page).getByRole('listitem').filter({ hasText: text })

test('saisit une expérience et un fait, confirmé et sourcé par la saisie', async ({ page }) => {
  await createAccount(page)
  await page.goto('/data')
  await expect(page).toHaveURL(/\/data\/experiences$/)
  await page.getByRole('button', { name: 'Ajouter une expérience' }).click()
  const entryDialog = page.getByRole('dialog', { name: 'Ajouter une expérience' })
  await entryDialog.getByLabel('Intitulé').fill('Développeuse backend')
  await entryDialog.getByLabel('Organisation').fill('Norda Énergie')
  await entryDialog.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(entryDialog).toBeHidden()
  await expect(entryCard(page)).toContainText('Norda Énergie')

  await page.getByRole('button', { name: 'Ajouter un fait : Développeuse backend' }).click()
  const factDialog = page.getByRole('dialog', { name: 'Ajouter un fait' })
  await factDialog.getByLabel('Texte du fait').fill('Migration vers PostgreSQL')
  await factDialog.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(factDialog).toBeHidden()
  await expect(fact(page, 'Migration vers PostgreSQL')).toContainText('Confirmé')
  await expect(fact(page, 'Migration vers PostgreSQL')).toContainText('Saisie · Saisie dans flowcv')

  await page.reload()
  await expect(fact(page, 'Migration vers PostgreSQL')).toContainText('Confirmé')
})

test('confirme dans l’app un fait écrit par l’agent depuis GitHub', async ({ page, request }) => {
  await createAccount(page)
  const token = await agentToken(page)
  await agentAdds(request, token, [experience([githubFact])])

  await page.goto('/data/experiences')
  await page.getByRole('link', { name: 'À vérifier · 1' }).click()
  await expect(fact(page, githubFact.text)).toContainText('GitHub · norda-infra')
  await page.getByRole('button', { name: `Confirmer : ${githubFact.text}` }).click()
  await expect(page.getByText('Rien à vérifier pour l’instant')).toBeVisible()
  await expect(page.getByRole('link', { name: /À vérifier · / })).toHaveCount(0)

  const data = await readData(request, token)
  expect(data.entries[0]?.facts[0]?.status).toBe('confirmed')
})

test('refuse à l’agent une écriture sur une révision dépassée', async ({ page, request }) => {
  await createAccount(page)
  const token = await agentToken(page)
  const stale = (await readData(request, token)).revision.id
  await agentAdds(request, token, [experience()])

  const response = await request.post('http://127.0.0.1:8787/mcp', {
    data: { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'apply_data_changes', arguments: { baseRevisionId: stale, label: 'Lot en retard', operations: [experience()] } } },
    headers: mcpHeaders(token)
  })
  const { result } = await response.json() as { result: { isError?: boolean; content: { text: string }[] } }
  expect(result.isError).toBe(true)
  expect(result.content[0]?.text).toContain('La Data a été modifiée entre-temps')
  expect(result.content[0]?.text).toContain('(n° 2)')

  const data = await readData(request, token)
  expect(data.revision.number).toBe(2)
  expect(data.entries).toHaveLength(1)
})

test('revient à la révision vide depuis l’historique', async ({ page }) => {
  await createAccount(page)
  await page.goto('/data/experiences')
  await expect(page.getByText('Aucune entrée pour l’instant')).toBeVisible()
  await userAdds(page, [experience()])
  await page.reload()
  await expect(entryCard(page)).toBeVisible()

  await page.getByRole('link', { name: 'Historique', exact: true }).click()
  await page.getByRole('list', { name: 'Révisions de la Data' }).getByRole('button', { name: /r1\b/ }).click()
  await page.getByRole('region', { name: 'De la révision 1 à la version actuelle' }).getByRole('button', { name: 'Revenir à cette révision' }).click()
  const dialog = page.getByRole('dialog', { name: 'Revenir à la révision 1 ?' })
  await dialog.getByRole('button', { name: 'Revenir à cette révision' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('list', { name: 'Révisions de la Data' }).getByRole('listitem').first()).toContainText('Retour à la révision 1')

  await page.getByRole('link', { name: /^Expériences/ }).click()
  await expect(page.getByText('Aucune entrée pour l’instant')).toBeVisible()
  await expect(entryCard(page)).toHaveCount(0)
})

test('dépose une photo et une source, puis montre la lecture par l’agent', async ({ page, request }) => {
  await createAccount(page)
  const token = await agentToken(page)
  await page.goto('/data/informations')

  await page.getByTestId('photo-input').setInputFiles({ name: 'portrait.png', mimeType: 'image/png', buffer: PNG })
  const photo = page.getByRole('img', { name: 'Ta photo' })
  await expect(photo).toBeVisible()
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1)

  await page.getByTestId('sources-input').setInputFiles({ name: 'export-linkedin.zip', mimeType: 'application/zip', buffer: linkedinZip() })
  const source = page.getByRole('region', { name: 'Sources' }).getByRole('listitem').filter({ hasText: 'export-linkedin.zip' })
  await expect(source).toContainText('Pas encore lu')

  const { files } = await callMcp(request, token, 4, 'list_source_files') as { files: { id: string }[] }
  const read = await callMcp(request, token, 5, 'get_source_file', { fileId: files[0]?.id, entry: 'Positions.csv' }) as { text: string }
  expect(read.text).toContain('Norda Énergie')

  await page.reload()
  await expect(source).toContainText('Lu par l’agent le')
})

test('ne montre à un second compte ni la Data, ni la photo, ni les sources du premier', async ({ browser, page }) => {
  await createAccount(page)
  await userAdds(page, [experience()])
  expect((await page.request.put('/api/data/photo', { data: PNG, headers: { 'content-type': 'application/octet-stream' } })).status()).toBe(200)
  const added = await page.request.post('/api/data/sources', { data: linkedinZip(), headers: { 'content-type': 'application/octet-stream', 'x-file-name': 'export-prive.zip' } })
  expect(added.status()).toBe(201)
  const { file } = await added.json() as { file: { id: string } }

  const context = await browser.newContext()
  const other = await context.newPage()
  await createAccount(other)
  await other.goto('/data/experiences')
  await expect(other.getByText('Aucune entrée pour l’instant')).toBeVisible()
  await other.goto('/data/informations')
  await expect(other.getByText('Aucun fichier déposé')).toBeVisible()
  await expect(other.getByRole('img', { name: 'Ta photo' })).toHaveCount(0)
  expect((await other.request.get('/api/data/photo')).status()).toBe(404)
  expect((await other.request.get(`/api/data/sources/${file.id}`)).status()).toBe(404)
  expect((await other.request.delete(`/api/data/sources/${file.id}`)).status()).toBe(404)
  await context.close()

  expect((await page.request.get(`/api/data/sources/${file.id}`)).status()).toBe(200)
})

test.describe('sur téléphone', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('ouvre une rubrique depuis la liste et confirme un fait', async ({ page }) => {
    await createAccount(page)
    await userAdds(page, [experience([githubFact])])
    await page.goto('/data')
    await expect(page).toHaveURL(/\/data$/)
    const sections = page.getByRole('navigation', { name: 'Rubriques' })
    await expect(page.getByText('1 fait à vérifier')).toBeVisible()
    await sections.getByRole('link', { name: /^Expériences/ }).click()
    await expect(page).toHaveURL(/\/data\/experiences$/)
    await expect(fact(page, githubFact.text)).toContainText('À vérifier')
    await page.getByRole('button', { name: `Confirmer : ${githubFact.text}` }).click()
    await expect(fact(page, githubFact.text)).toContainText('Confirmé')
    await page.reload()
    await expect(fact(page, githubFact.text)).toContainText('Confirmé')
  })
})

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' })

  test('traduit la Data', async ({ page }) => {
    await createAccount(page)
    await userAdds(page, [experience([githubFact])])
    await page.goto('/data/experiences')
    await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: /^Experience/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'To check · 1' })).toBeVisible()
    await expect(fact(page, githubFact.text)).toContainText('To check')
  })
})
