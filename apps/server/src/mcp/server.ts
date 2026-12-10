import { z } from 'zod'
import { config } from '../config'
import { getCv, listCvs } from '../domain/cvs'
import { DomainError } from '../domain/errors'
import type { AppDatabase } from '../db/database'
import { authenticateAgentToken } from '../domain/agentTokens'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'

function unauthorized(message: string) {
  return Response.json({ error: { code: 'UNAUTHORIZED', message } }, { status: 401 })
}

function bearerToken(request: Request) {
  const value = request.headers.get('authorization')
  if (!value?.startsWith('Bearer ')) return null
  const token = value.slice('Bearer '.length).trim()
  return token || null
}

function jsonText(value: unknown) {
  return JSON.stringify(value, null, 2)
}

function linkFor(webUrl: string, cvId: string) {
  return `${webUrl.replace(/\/$/, '')}/cv/${encodeURIComponent(cvId)}`
}

function createServer(database: AppDatabase, user: ReturnType<typeof authenticateAgentToken>['user'], webUrl: string) {
  const server = new McpServer({ name: 'flowcv', version: '1.0.0' })

  server.registerTool('list_cvs', {
    description: 'Liste les CV du propriétaire du jeton agent.',
    inputSchema: {}
  }, async () => {
    const cvs = listCvs(database, user).map((cv) => ({
      id: cv.id,
      title: cv.title,
      type: cv.kind,
      currentRevision: cv.revision.number,
      date: cv.updatedAt,
      link: linkFor(webUrl, cv.id)
    }))
    return { content: [{ type: 'text', text: jsonText(cvs) }] }
  })

  server.registerTool('get_cv', {
    description: 'Lit le CV courant du propriétaire du jeton agent.',
    inputSchema: { cvId: z.string().min(1) }
  }, async ({ cvId }) => {
    try {
      const cv = getCv(database, user, cvId)
      return {
        content: [{
          type: 'text',
          text: jsonText({
            id: cv.id,
            title: cv.title,
            document: cv.document,
            revision: { id: cv.revision.id, number: cv.revision.number },
            application: cv.application,
            link: linkFor(webUrl, cv.id)
          })
        }]
      }
    } catch (error) {
      if (error instanceof DomainError && error.code === 'NOT_FOUND') {
        return { content: [{ type: 'text', text: error.message }], isError: true }
      }
      throw error
    }
  })

  return server
}

export function createMcpHandler(database: AppDatabase, webUrl = config.webUrl) {
  return async (request: Request) => {
    const token = bearerToken(request)
    if (!token) return unauthorized('Un jeton agent est requis')

    let user: ReturnType<typeof authenticateAgentToken>['user']
    try {
      user = authenticateAgentToken(database, token).user
    } catch (error) {
      if (error instanceof DomainError && error.code === 'UNAUTHORIZED') return unauthorized(error.message)
      throw error
    }

    const server = createServer(database, user, webUrl)
    const transport = new WebStandardStreamableHTTPServerTransport({
      enableJsonResponse: true,
      sessionIdGenerator: undefined
    })
    await server.connect(transport)
    return transport.handleRequest(request)
  }
}
