import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { agentToken, callMcp, createAccount, mcpHeaders } from './helpers'

type Read = { revision: { id: string }; document: { sections: unknown[] } }
type Created = { cv: { id: string }; revision: { id: string; number: number } }

const research = {
  summary: 'Fournisseur fictif d’électricité, 180 salariés.',
  sources: [{ label: 'Site de Norda Énergie', url: 'https://norda.exemple.fr' }],
  reviews: { count: 23, since: '2024' },
  alerts: [{ title: 'Turnover élevé dans l’équipe tech', mentions: 7, sources: ['Avis en ligne'] }],
  questions: ['Combien de personnes ont quitté l’équipe cette année ?']
}

const section = (factIds: string[]) => [{ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Développeuse backend', s: 'Linea', factIds }] }]

// L'agent remplit la Data, lie l'offre, range exigences et recherche.
async function prepare(page: Page, request: APIRequestContext) {
  await createAccount(page)
  const token = await agentToken(page)
  const data = await callMcp(request, token, 1, 'get_data') as Read
  await callMcp(request, token, 2, 'apply_data_changes', { baseRevisionId: data.revision.id, label: 'Cadrage fictif', operations: [{ op: 'add_entry', entry: { id: 'e1', section: 'experience', fields: { title: 'Développeuse backend', org: 'Linea' }, facts: [
    { id: 'python', type: 'skill', text: 'API en Python', sources: [{ type: 'chat', label: 'Entretien' }] },
    { id: 'k8s', type: 'skill', text: 'Kubernetes', sources: [{ type: 'github', label: 'linea-infra' }] }
  ] } }] })
  const base = await callMcp(request, token, 3, 'create_cv', { title: 'CV de base' }) as Created
  const variant = await callMcp(request, token, 4, 'create_variant', { sourceCvId: base.cv.id, title: 'Backend · Norda Énergie', application: { company: 'Norda Énergie', role: 'Backend', text: 'Offre fictive : Python et Kubernetes.' } }) as Created
  await callMcp(request, token, 5, 'set_application_details', { cvId: variant.cv.id, research, requirements: [
    { name: 'Python', variants: ['FastAPI', 'Django'], importance: 'required' },
    { name: 'Kubernetes', variants: ['K8s'], importance: 'preferred' }
  ] })
  return { token, cvId: variant.cv.id }
}

test('l’agent prépare une candidature et le candidat corrige les exigences', async ({ page, request }) => {
  const { token, cvId } = await prepare(page, request)
  const cv = await callMcp(request, token, 6, 'get_cv', { cvId }) as Read
  const save = (factIds: string[]) => ({ cvId, baseRevisionId: cv.revision.id, label: 'Variante adaptée', document: { ...cv.document, sections: section(factIds) } })

  const refused = await request.post('http://127.0.0.1:8787/mcp', { headers: mcpHeaders(token), data: { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'save_revision', arguments: save(['python', 'k8s']) } } })
  const { result } = await refused.json() as { result: { isError?: boolean; content: { text: string }[] } }
  expect(result.isError).toBe(true)
  expect(result.content[0]?.text).toContain('k8s (à vérifier)')

  const saved = await callMcp(request, token, 8, 'save_revision', save(['python'])) as Created & { itemsWithoutFacts: string[] }
  expect(saved.revision.number).toBe(2)
  expect(saved.itemsWithoutFacts).toEqual([])
  const exported = await callMcp(request, token, 9, 'export_pdf', { cvId }) as { links: { pdf: string } }
  expect(exported.links.pdf).toContain('/pdf')

  await page.goto(`/cv/${cvId}`)
  await page.getByRole('tab', { name: 'Offre' }).click()
  const requirements = page.getByRole('region', { name: 'Exigences' })
  await expect(requirements.getByText('Claude Code')).toHaveCount(0)
  await expect(requirements.getByLabel('Exigence 1', { exact: true })).toHaveValue('Python')
  await expect(page.getByRole('region', { name: 'Points de vigilance' })).toContainText('7 avis sur 23')

  await requirements.getByLabel('Importance de l’exigence 2').selectOption('required')
  await requirements.getByRole('button', { name: 'Supprimer l’exigence 1' }).click()
  await requirements.getByRole('button', { name: 'Enregistrer les exigences' }).click()
  await expect(page.getByText('Exigences enregistrées')).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Offre' }).click()
  await expect(requirements.getByLabel('Exigence 1', { exact: true })).toHaveValue('Kubernetes')
  await expect(requirements.getByLabel('Importance de l’exigence 1')).toHaveValue('required')
})

test('l’onglet Offre tient sur un téléphone, en anglais', async ({ page, request }) => {
  const { cvId } = await prepare(page, request)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.evaluate(() => fetch('/api/me/locale', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ locale: 'en' }) }))
  await page.goto(`/cv/${cvId}`)
  await page.locator('#tab-offre').click()
  await expect(page.getByRole('region', { name: 'Points to watch' })).toContainText('7 of 23 reviews')
  await expect(page.getByLabel('Requirement 1', { exact: true })).toHaveValue('Python')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('une variante pas encore composée est signalée, dans la bibliothèque et dans l’éditeur', async ({ page, request }) => {
  const { token, cvId } = await prepare(page, request)
  const flag = page.getByText('Pas encore adapté')
  await page.goto('/bibliotheque')
  await expect(flag).toHaveCount(1)
  await page.goto(`/cv/${cvId}`)
  await expect(flag).toBeVisible()

  const cv = await callMcp(request, token, 6, 'get_cv', { cvId }) as Read
  await callMcp(request, token, 7, 'save_revision', { cvId, baseRevisionId: cv.revision.id, label: 'Variante adaptée', document: { ...cv.document, sections: section(['python']) } })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Backend · Norda Énergie' })).toBeVisible()
  await expect(flag).toHaveCount(0)
})
