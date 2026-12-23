import { z } from 'zod'
import { DomainError } from '../domain/errors'
import type { AuthUser } from '../domain/auth'
import { getCv, listCvs } from '../domain/cvs'
import type { AppDatabase } from '../db/database'
import { saveRevisionWithStatus } from '../domain/revisions'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { layoutPatchSchema, planRowSchema, TEMPLATE_MODELS } from '@flowcv/cv'
import { createTemplate, getTemplate, listTemplates, updateTemplate, type TemplateDto } from '../domain/templates'

type Context = {
  user: AuthUser
  client: string
  webUrl: string
  database: AppDatabase
  // Les réponses communes à tous les outils qui écrivent une révision.
  failure: (error: unknown) => CallToolResult
  saved: (cv: ReturnType<typeof getCv>) => Promise<CallToolResult>
}

const json = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] })
const id = z.string().min(1)

const fromSchema = z.strictObject({ cvId: id.optional(), templateId: id.optional(), model: z.enum(TEMPLATE_MODELS.map((model) => model.id) as [string, ...string[]]).optional() })

// L'essentiel pour choisir, sans lire toute la mise en page.
function summary({ layout, plan, ...template }: TemplateDto, webUrl: string) {
  const aside = layout.headPos === 'left' || layout.headPos === 'right'
  return {
    id: template.id,
    name: template.name,
    columns: layout.cols === 2 || aside ? 2 : 1,
    header: layout.headPos ?? 'top',
    font: layout.font,
    accent: layout.accent,
    photo: layout.photo,
    sections: plan.filter((row) => row.vis).map((row) => row.title),
    usedBy: template.usedBy,
    updatedAt: template.updatedAt,
    link: `${webUrl.replace(/\/$/, '')}/templates/${encodeURIComponent(template.id)}`
  }
}

export function registerTemplateTools(server: McpServer, { database, user, client, webUrl, failure, saved }: Context) {
  server.registerTool('list_templates', {
    description: 'Liste les templates du candidat : nom, nombre de colonnes, police, photo, sections et nombre de CV qui le suivent. À lire pour choisir un template selon l’offre. columns à 1 est la valeur la plus sûre pour un logiciel de tri.',
    inputSchema: {},
    annotations: { readOnlyHint: true }
  }, async () => json(listTemplates(database, user).map((template) => summary(template, webUrl))))

  server.registerTool('get_template', {
    description: 'Lit un template complet : sa mise en page (layout) et son plan de sections (plan). Un template ne contient aucun texte de CV.',
    inputSchema: { templateId: id },
    annotations: { readOnlyHint: true }
  }, async ({ templateId }) => {
    try {
      const template = getTemplate(database, user, templateId)
      const cvs = listCvs(database, user).filter((cv) => cv.template?.id === template.id).map((cv) => ({ id: cv.id, title: cv.title, changed: cv.template!.changed }))
      return json({ ...summary(template, webUrl), layout: template.layout, plan: template.plan, cvs })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('save_template', {
    description: `Crée un template (name et from, sans id) ou modifie un template existant (id). from désigne une seule origine : cvId (copie la mise en page et le plan d’un CV, jamais son texte), templateId (duplique) ou model (${TEMPLATE_MODELS.map((model) => model.id).join(', ')}). layout est un patch : seuls les réglages envoyés changent, null remet un réglage à sa valeur d’origine. plan remplace la liste entière. Modifier un template ne change aucun CV existant : apply_template reprend la nouvelle version, CV par CV. Ne crée ou ne modifie un template que si le candidat le demande ou l’accepte.`,
    inputSchema: {
      id: id.optional(),
      name: z.string().trim().min(1).max(80).optional(),
      from: fromSchema.optional(),
      layout: layoutPatchSchema.optional(),
      plan: z.array(planRowSchema.strict()).max(40).optional()
    }
  }, async ({ id: templateId, name, from, layout: patch, plan }) => {
    try {
      const invalid = (message: string) => new DomainError('VALIDATION', 'invalidInput', message)
      let template: TemplateDto
      if (templateId) {
        if (from) throw invalid('from sert seulement à créer un template : retire-le, ou retire id')
        if (name === undefined && !patch && !plan) throw invalid('Envoie name, layout ou plan')
        template = updateTemplate(database, user, templateId, { name, patch, plan })
      } else {
        const { cvId, templateId: source, model } = from ?? {}
        if (!name || [cvId, source, model].filter(Boolean).length !== 1) throw invalid('Pour créer un template, envoie name et from avec une seule origine : cvId, templateId ou model')
        template = createTemplate(database, user, { name, from: cvId ? { cvId } : source ? { templateId: source } : { model: model! }, patch, plan })
      }
      return json({ ...summary(template, webUrl), layout: template.layout, plan: template.plan })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('apply_template', {
    description: 'Applique un template à un CV : remplace sa mise en page, l’ordre, la colonne et la visibilité de ses sections, jamais son texte ni ses factIds. Une section absente du plan reste, à la fin. Crée une révision. Rappeler avec le même template reprend sa dernière version. baseRevisionId évite d’écraser une révision plus récente ; sans lui, part de la révision courante. Même réponse que save_revision, avec les notes ATS dans check.',
    inputSchema: { cvId: id, templateId: id, baseRevisionId: id.optional(), idempotencyKey: z.string().trim().min(1).max(100).optional() }
  }, async ({ cvId, templateId, baseRevisionId, idempotencyKey }) => {
    try {
      const { name } = getTemplate(database, user, templateId)
      const { cv } = saveRevisionWithStatus(database, user, cvId, {
        templateId,
        idempotencyKey,
        author: 'agent',
        via: client,
        label: `Template « ${name} » appliqué`,
        baseRevisionId: baseRevisionId ?? getCv(database, user, cvId).revision.id
      })
      return await saved(cv)
    } catch (error) {
      return failure(error)
    }
  })
}
