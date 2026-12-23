import { z } from 'zod'
import type { Context, Hono } from 'hono'
import type { AuthUser } from '../domain/auth'
import type { AppDatabase } from '../db/database'
import { saveRevisionWithStatus } from '../domain/revisions'
import { layoutSchema, templateContentSchema } from '@flowcv/cv'
import { createTemplate, deleteTemplate, getTemplate, listTemplates, updateTemplate } from '../domain/templates'

type TemplateEnv = { Variables: { user: AuthUser } }
type ParseBody = <T extends z.ZodType>(c: Context, schema: T) => Promise<z.output<T>>

const id = z.string().min(1)
const createInput = z.object({
  name: z.string(),
  from: z.union([z.strictObject({ cvId: id }), z.strictObject({ templateId: id }), z.strictObject({ model: id })])
})
const updateInput = z.object({ name: z.string().optional(), layout: layoutSchema.optional(), plan: templateContentSchema.shape.plan.optional() })
const applyInput = z.object({ templateId: id, baseRevisionId: id, idempotencyKey: z.string().min(1).max(100).optional() })

export function mountTemplateRoutes(app: Hono<TemplateEnv>, database: AppDatabase, parseBody: ParseBody) {
  app.get('/api/templates', (c) => c.json({ templates: listTemplates(database, c.get('user')) }))
  app.post('/api/templates', async (c) => {
    const input = await parseBody(c, createInput)
    return c.json({ template: createTemplate(database, c.get('user'), input) }, 201)
  })
  app.get('/api/templates/:id', (c) => c.json({ template: getTemplate(database, c.get('user'), c.req.param('id')) }))
  app.patch('/api/templates/:id', async (c) => {
    const input = await parseBody(c, updateInput)
    return c.json({ template: updateTemplate(database, c.get('user'), c.req.param('id'), input) })
  })
  app.delete('/api/templates/:id', (c) => {
    deleteTemplate(database, c.get('user'), c.req.param('id'))
    return c.body(null, 204)
  })
  app.post('/api/cvs/:id/template', async (c) => {
    const input = await parseBody(c, applyInput)
    const result = saveRevisionWithStatus(database, c.get('user'), c.req.param('id'), { ...input, author: 'user', via: 'Éditeur web', label: 'Template appliqué' })
    return c.json({ cv: result.cv }, result.replayed ? 200 : 201)
  })
}
