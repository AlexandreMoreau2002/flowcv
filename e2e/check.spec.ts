import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { agentToken, callMcp, createAccount } from './helpers'

type Read = { revision: { id: string }; document: { sections: unknown[]; header: Record<string, unknown> } }
type Created = { cv: { id: string }; revision: { id: string } }
type Saved = Created & { check: { readability: { score: number }; match: { score: number } | null } }

const competences = { name: 'Compétences clés', min: 1 }

const section = (points: string[], factIds: string[]) => [{ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Développeuse backend', s: 'Linea', b: points, factIds }] }]

// Offre fictive : Python obligatoire, une compétence clé sur deux, Rust souhaité et jamais prouvé.
async function prepare(page: Page, request: APIRequestContext) {
  await createAccount(page)
  const token = await agentToken(page)
  const data = await callMcp(request, token, 1, 'get_data') as Read
  await callMcp(request, token, 2, 'apply_data_changes', { baseRevisionId: data.revision.id, label: 'Cadrage fictif', operations: [{ op: 'add_entry', entry: { id: 'e1', section: 'experience', fields: { title: 'Développeuse backend', org: 'Linea' }, facts: [
    { id: 'python', type: 'skill', text: 'API en Python', sources: [{ type: 'chat', label: 'Entretien' }] },
    { id: 'docker', type: 'skill', text: 'Images Docker', sources: [{ type: 'chat', label: 'Entretien' }] }
  ] } }] })
  const base = await callMcp(request, token, 3, 'create_cv', { title: 'CV de base' }) as Created
  const variant = await callMcp(request, token, 4, 'create_variant', { sourceCvId: base.cv.id, title: 'Backend · Norda Énergie', application: { company: 'Norda Énergie', role: 'Backend', text: 'Offre fictive : Python, puis Docker ou Kubernetes. Rust apprécié.' } }) as Created
  const cvId = variant.cv.id
  await callMcp(request, token, 5, 'set_application_details', { cvId, requirements: [
    { name: 'Python', variants: [], importance: 'required' },
    { name: 'Docker', variants: [], importance: 'required', group: competences },
    { name: 'Kubernetes', variants: ['K8s'], importance: 'required', group: competences },
    { name: 'Rust', variants: [], importance: 'preferred' }
  ] })
  const cv = await callMcp(request, token, 6, 'get_cv', { cvId }) as Read
  const save = (id: number, baseRevisionId: string, points: string[], factIds: string[]) => callMcp(request, token, id, 'save_revision', { cvId, baseRevisionId, label: 'Variante adaptée', document: { ...cv.document, sections: section(points, factIds) } }) as Promise<Saved>
  const first = await save(7, cv.revision.id, ['API en Python'], ['python'])
  const second = await save(8, first.revision.id, ['API en Python', 'Images Docker'], ['python', 'docker'])
  return { cvId, first, second }
}

test('les deux notes se lisent dans l’éditeur, l’historique et la page de révision', async ({ page, request }) => {
  const { cvId, first, second } = await prepare(page, request)
  // Python 3, groupe 3, Rust 1 : 3 sur 7, puis 6 sur 7.
  expect(first.check.match?.score).toBe(43)
  expect(second.check.match?.score).toBe(86)

  await page.goto(`/cv/${cvId}`)
  await page.getByRole('button', { name: 'Correspondance avec l’offre : 86 sur 100' }).click()
  await expect(page.getByRole('tab', { name: 'Contrôle' })).toHaveAttribute('aria-selected', 'true')
  const match = page.getByRole('region', { name: 'Correspondance avec l’offre' })
  await expect(match.getByRole('listitem').filter({ hasText: 'Python' })).toContainText('Couverte')
  await expect(match.getByRole('listitem').filter({ hasText: 'Kubernetes' })).toContainText('Pas nécessaire')
  await expect(match.getByRole('listitem').filter({ hasText: 'Rust' })).toContainText('Sans preuve')
  await expect(page.getByRole('region', { name: 'Lisibilité ATS' })).toContainText(`${second.check.readability.score}/ 100`)
  await page.getByRole('button', { name: 'Voir le texte lu dans le PDF' }).click()
  await expect(page.getByLabel('Texte lu dans le PDF', { exact: true })).toContainText('Images Docker')
  expect((await page.getByLabel('Texte lu dans le PDF', { exact: true }).boundingBox())!.height).toBeGreaterThan(80)

  await page.goto(`/cv/${cvId}/historique`)
  await expect(page.getByRole('img', { name: 'Correspondance avec l’offre : 43 sur 100' })).toBeVisible()
  await page.getByRole('button', { name: /^Contrôler la révision/ }).first().click()
  await expect(page.getByRole('button', { name: /^Contrôler la révision/ })).toHaveCount(0)
  await page.locator(`#revision-${first.revision.id}`).getByRole('checkbox').check()
  await page.locator(`#revision-${second.revision.id}`).getByRole('checkbox').check()
  const compare = page.getByRole('region', { name: 'Notes ATS' })
  await expect(compare).toContainText('43 → 86')
  await expect(compare).toContainText('À ajouter → Couverte')

  await page.goto(`/cv/${cvId}/revisions/${first.revision.id}`)
  await expect(page.getByRole('region', { name: 'Correspondance avec l’offre' }).getByRole('listitem').filter({ hasText: 'Docker' })).toContainText('À ajouter')
})

test('corriger les exigences garde le groupe et recalcule la note', async ({ page, request }) => {
  const { cvId } = await prepare(page, request)
  await page.goto(`/cv/${cvId}`)
  await expect(page.getByRole('button', { name: 'Correspondance avec l’offre : 86 sur 100' })).toBeVisible()
  await page.getByRole('tab', { name: 'Offre' }).click()
  const requirements = page.getByRole('region', { name: 'Exigences' })
  const minimum = requirements.getByLabel('Nombre demandé dans « Compétences clés »')
  await expect(minimum).toHaveValue('1')

  // Rust retiré, le groupe reste : tout est couvert.
  await requirements.getByRole('button', { name: 'Supprimer l’exigence 4' }).click()
  await requirements.getByRole('button', { name: 'Enregistrer les exigences' }).click()
  await expect(page.getByRole('button', { name: 'Correspondance avec l’offre : 100 sur 100' })).toBeVisible()

  // Deux sur deux : Kubernetes manque, 6 sur 9.
  await minimum.fill('2')
  await requirements.getByRole('button', { name: 'Enregistrer les exigences' }).click()
  await expect(page.getByRole('button', { name: 'Correspondance avec l’offre : 67 sur 100' })).toBeVisible()

  // Supprimer un membre ramène le minimum au nombre restant.
  await requirements.getByRole('button', { name: 'Supprimer l’exigence 3' }).click()
  await expect(minimum).toHaveValue('1')
  await requirements.getByRole('button', { name: 'Enregistrer les exigences' }).click()
  await expect(page.getByRole('button', { name: 'Correspondance avec l’offre : 100 sur 100' })).toBeVisible()

  // Un groupe se crée aussi dans l'app.
  await requirements.getByLabel('Groupe de l’exigence 1').selectOption('Nouveau groupe')
  await requirements.getByRole('button', { name: 'Enregistrer les exigences' }).click()
  await expect(requirements.getByRole('button', { name: 'Enregistrer les exigences' })).toHaveCount(0)
  await page.reload()
  await page.getByRole('tab', { name: 'Offre' }).click()
  await expect(requirements.getByLabel('Groupe de l’exigence 1')).toHaveValue('Groupe 1')
  await expect(requirements.getByLabel('Groupe de l’exigence 2')).toHaveValue('Compétences clés')
})

test('le contrôle tient sur un téléphone, en anglais', async ({ page, request }) => {
  const { cvId, second } = await prepare(page, request)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.evaluate(() => fetch('/api/me/locale', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ locale: 'en' }) }))
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

  await page.goto(`/cv/${cvId}`)
  const badge = page.getByRole('button', { name: 'Match with the offer: 86 out of 100' })
  await expect(badge).toBeVisible()
  const title = await page.getByRole('heading', { name: 'Backend · Norda Énergie' }).boundingBox()
  const box = await badge.boundingBox()
  expect(box!.y).toBeGreaterThanOrEqual(title!.y + title!.height)
  await badge.click()
  await expect(page.getByRole('region', { name: 'Match with the offer' })).toContainText('No proof')
  expect(await fits()).toBe(true)

  await page.goto(`/cv/${cvId}/revisions/${second.revision.id}`)
  await expect(page.getByRole('region', { name: 'ATS readability' })).toBeVisible()
  expect(await fits()).toBe(true)
  await page.goto(`/cv/${cvId}/historique`)
  await expect(page.getByRole('img', { name: 'Match with the offer: 86 out of 100' })).toBeVisible()
  expect(await fits()).toBe(true)
})
