import { createAccount } from './helpers'
import { expect, test } from '@playwright/test'

const mcpHeaders = (token: string) => ({
  accept: 'application/json, text/event-stream',
  authorization: `Bearer ${token}`,
  'content-type': 'application/json'
})

test('crée un accès agent, lit la bibliothèque par MCP puis le révoque', async ({ page, request }) => {
  await createAccount(page)
  await page.goto('/compte')
  await expect(page.getByRole('heading', { name: 'Accès des agents' })).toBeVisible()
  await page.getByRole('button', { name: 'Créer un accès' }).click()
  await page.getByRole('button', { name: 'Créer l’accès' }).click()

  const token = await page.getByRole('dialog', { name: 'Copie ton jeton maintenant' }).locator('code').first().textContent()
  expect(token).toMatch(/^fcv_[A-Za-z0-9_-]{43}$/)
  await page.getByRole('button', { name: 'J’ai copié le jeton' }).click()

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
  expect((await list.json()).result.content[0].text).toBe('[]')

  await page.getByRole('button', { name: 'Révoquer' }).click()
  await page.getByRole('dialog', { name: /Révoquer l’accès Claude Code/ }).getByRole('button', { name: 'Révoquer' }).click()
  await expect(page.getByText(/· Accès révoqué/)).toBeVisible()

  const afterRevoke = await request.post('http://127.0.0.1:8787/mcp', {
    data: {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'list_cvs', arguments: {} }
    },
    headers: mcpHeaders(token ?? '')
  })
  expect(afterRevoke.status()).toBe(401)
})
