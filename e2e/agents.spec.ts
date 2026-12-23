import { createAccount } from './helpers'
import { expect, test } from '@playwright/test'

const mcpHeaders = (token: string) => ({
  accept: 'application/json, text/event-stream',
  authorization: `Bearer ${token}`,
  'content-type': 'application/json'
})

test('crée, retouche et ouvre une révision agent par MCP', async ({ page, request }) => {
  await createAccount(page)
  await page.goto('/compte')
  await expect(page.getByRole('heading', { name: 'Accès des agents' })).toBeVisible()
  await page.getByRole('button', { name: 'Créer un accès' }).click()
  await page.getByRole('button', { name: 'Créer l’accès' }).click()

  const token = await page.getByRole('dialog', { name: 'Branche Claude Code à flowcv' }).locator('.setup-token code').textContent()
  expect(token).toMatch(/^fcv_[A-Za-z0-9_-]{43}$/)
  await page.getByRole('button', { name: 'C’est fait' }).click()

  const createdCv = await page.evaluate(async () => {
    const response = await fetch('/api/cvs', { method: 'POST' })
    return await response.json() as { cv: { id: string } }
  })

  const initialize = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'flowcv-e2e', version: '1.0.0' }
      }
    },
    headers: mcpHeaders(token ?? '')
  })
  const list = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'list_cvs', arguments: {} }
    },
    headers: mcpHeaders(token ?? '')
  })

  expect(initialize.status()).toBe(200)
  expect(list.status()).toBe(200)
  const listed = JSON.parse((await list.json()).result.content[0].text) as Array<{ id: string }>
  expect(listed).toHaveLength(1)
  expect(listed[0].id).toBe(createdCv.cv.id)

  const read = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'get_cv', arguments: { cvId: createdCv.cv.id } }
    },
    headers: mcpHeaders(token ?? '')
  })
  const current = JSON.parse((await read.json()).result.content[0].text) as { document: { header: { name: string } }; revision: { id: string } }
  const saved = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'save_revision',
        arguments: {
          cvId: createdCv.cv.id,
          baseRevisionId: current.revision.id,
          document: { ...current.document, header: { ...current.document.header, name: 'Camille Agent' } },
          label: 'Nom ajusté par l’agent'
        }
      }
    },
    headers: mcpHeaders(token ?? '')
  })
  const savedPayload = JSON.parse((await saved.json()).result.content[0].text) as { links: { revision: string }; revision: { via: string; label: string } }

  expect(saved.status()).toBe(200)
  expect(savedPayload.revision).toMatchObject({ via: 'Claude Code', label: 'Nom ajusté par l’agent' })
  expect(savedPayload.links.revision).toMatch(new RegExp(`/cv/${createdCv.cv.id}/revisions/`))
  await page.goto(savedPayload.links.revision)
  const change = page.getByRole('region', { name: 'Ce qui a changé' })
  await expect(change).not.toContainText('Claude Code')
  await expect(change).toContainText('Nom ajusté par l’agent')

  await page.goto('/compte')
  await page.getByRole('button', { name: 'Révoquer' }).click()
  await page.getByRole('dialog', { name: /Révoquer l’accès Claude Code/ }).getByRole('button', { name: 'Révoquer' }).click()
  await expect(page.getByText(/· Accès révoqué/)).toBeVisible()

  const afterRevoke = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'list_cvs', arguments: {} }
    },
    headers: mcpHeaders(token ?? '')
  })
  expect(afterRevoke.status()).toBe(401)
})
