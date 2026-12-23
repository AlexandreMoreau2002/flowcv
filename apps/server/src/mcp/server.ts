import { z } from 'zod'
import { config } from '../config'
import { DomainError } from '../domain/errors'
import type { AuthUser } from '../domain/auth'
import type { AppDatabase } from '../db/database'
import { GUIDE } from './guide'
import { renderPdfPages } from '../render/pages'
import { registerDataTools } from './dataTools'
import { checkRevision } from '../domain/checks'
import { registerTemplateTools } from './templateTools'
import { MCP_INSTRUCTIONS } from './instructions'
import { CHECK_FAILED, describeCheck } from './checkText'
import { saveRevisionWithStatus } from '../domain/revisions'
import { setApplicationDetails } from '../domain/applications'
import { cvOperationsSchema, itemsWithoutFacts, linkWarnings, requirementsSchema, researchSchema } from '@flowcv/cv'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { exportRevision, isReviewed, markReviewed, readExportFile, type ExportDependencies } from '../domain/exports'
import { cvWarnings, sourceWarnings, UNREVIEWED_PDF } from './warnings'
import { getCv, listCvs, createCv, duplicateCv, renameCv, getCvAtRevision } from '../domain/cvs'
import { authenticateAgentToken, type AgentClient } from '../domain/agentTokens'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'

function unauthorized(message: string, reason: string) {
  return Response.json({ error: { code: 'UNAUTHORIZED', reason, message } }, { status: 401 })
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

function revisionLinkFor(webUrl: string, cvId: string, revisionId: string) {
  return `${linkFor(webUrl, cvId)}/revisions/${encodeURIComponent(revisionId)}`
}

const MAX_PAGE_IMAGES = 5

function pdfLinkFor(webUrl: string, cvId: string, revisionId: string) {
  return `${webUrl.replace(/\/$/, '')}/api/cvs/${encodeURIComponent(cvId)}/revisions/${encodeURIComponent(revisionId)}/pdf`
}

function cvSummary(cv: ReturnType<typeof getCv>) {
  return { id: cv.id, title: cv.title, kind: cv.kind }
}

function revisionSummary(cv: ReturnType<typeof getCv>) {
  return {
    id: cv.revision.id,
    number: cv.revision.number,
    author: cv.revision.author,
    via: cv.revision.via,
    label: cv.revision.label
  }
}

// La révision est déjà enregistrée : un rendu impossible devient un avertissement, jamais une erreur.
async function savedRevision(webUrl: string, cv: ReturnType<typeof getCv>, warnings: string[], control: () => ReturnType<typeof checkRevision>) {
  const check = await control().catch((error: unknown) => {
    console.error('Contrôle de révision impossible', error)
    return null
  })
  return { content: [{ type: 'text' as const, text: jsonText({
    cv: cvSummary(cv),
    revision: revisionSummary(cv),
    warnings: check ? warnings : [CHECK_FAILED, ...warnings],
    check: check && describeCheck(check),
    itemsWithoutFacts: itemsWithoutFacts(cv.document),
    linkWarnings: linkWarnings(cv.document),
    links: { editor: linkFor(webUrl, cv.id), revision: revisionLinkFor(webUrl, cv.id, cv.revision.id) }
  }) }] }
}

function toolError(error: unknown) {
  if (error instanceof DomainError) {
    const currentCv = error.details?.cv as ReturnType<typeof getCv> | undefined
    const suffix = error.code === 'CONFLICT' && currentCv
      ? ` Révision courante : ${currentCv.revision.id} (n° ${currentCv.revision.number}).`
      : ''
    return { content: [{ type: 'text' as const, text: `${error.message}${suffix}` }], isError: true }
  }
  throw error
}

function createServer(database: AppDatabase, user: AuthUser, client: AgentClient, webUrl: string, exportDependencies: ExportDependencies) {
  const server = new McpServer({ name: 'flowcv', version: '1.0.0' }, { instructions: MCP_INSTRUCTIONS })

  server.registerTool('get_guide', {
    description: "Mode d'emploi complet et à jour de flowcv (skill flowcv-candidature). À lire avant toute candidature, tout remplissage ou toute mise à jour de la Data.",
    inputSchema: {},
    annotations: { readOnlyHint: true }
  }, async () => ({ content: [{ type: 'text', text: GUIDE }] }))

  server.registerTool('list_cvs', {
    description: 'Liste les CV du propriétaire du jeton agent avec leur révision courante et leur lien éditeur. template.changed signale que le template a changé depuis son application.',
    inputSchema: {}
  }, async () => {
    const cvs = listCvs(database, user).map((cv) => ({
      id: cv.id,
      title: cv.title,
      type: cv.kind,
      template: cv.template,
      currentRevision: cv.revision.number,
      date: cv.updatedAt,
      link: linkFor(webUrl, cv.id)
    }))
    return { content: [{ type: 'text', text: jsonText(cvs) }] }
  })

  server.registerTool('get_cv', {
    description: 'Lit le CV courant. Utilise cet outil avant save_revision pour relire le document et son baseRevisionId.',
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
            template: cv.template,
            application: cv.application,
            link: linkFor(webUrl, cv.id)
          })
        }]
      }
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('create_cv', {
    description: 'Crée un CV vide appartenant au propriétaire du jeton. Le titre est facultatif ; après création, le CV a une révision 1.',
    inputSchema: { title: z.string().trim().min(1).optional() }
  }, async ({ title }) => {
    try {
      const created = createCv(database, user)
      const cv = title ? renameCv(database, user, created.id, title) : created
      return {
        content: [{ type: 'text', text: jsonText({
          cv: cvSummary(cv),
          revision: revisionSummary(cv),
          links: { editor: linkFor(webUrl, cv.id), revision: revisionLinkFor(webUrl, cv.id, cv.revision.id) }
        }) }]
      }
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('create_variant', {
    description: "Appelle get_guide d'abord, sauf si le skill flowcv-candidature est déjà chargé. Crée une variante depuis sourceCvId, avec un titre et éventuellement une offre. La variante garde le template du CV source ; apply_template en choisit un autre. Pars du CV de base (type base dans list_cvs), pas d'une autre variante. Le CV source doit appartenir au propriétaire du jeton. warnings liste ce qui reste à faire.",
    inputSchema: {
      sourceCvId: z.string().min(1),
      title: z.string().trim().min(1),
      application: z.object({
        company: z.string().optional(),
        role: z.string().optional(),
        link: z.string().optional(),
        text: z.string().trim().min(1)
      }).optional()
    }
  }, async ({ sourceCvId, title, application }) => {
    try {
      const source = getCv(database, user, sourceCvId)
      const cv = duplicateCv(database, user, sourceCvId, { title, application })
      return {
        content: [{ type: 'text', text: jsonText({
          cv: cvSummary(cv),
          revision: revisionSummary(cv),
          warnings: [...sourceWarnings(source), ...cvWarnings(database, user, cv)],
          links: { editor: linkFor(webUrl, cv.id), revision: revisionLinkFor(webUrl, cv.id, cv.revision.id) }
        }) }]
      }
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('set_application_details', {
    description: "Range avec l'offre d'un CV ses exigences (requirements) et la recherche sur l'entreprise (research). Chaque partie envoyée remplace la précédente, une partie absente est gardée. Avant de renvoyer requirements, relis get_cv : le candidat a pu les corriger. Quand l'offre demande N éléments parmi M, donne à chacun le même group { name, min: N } : la note ne compte alors que N exigences. alerts ne contient que des critiques qui reviennent dans au moins deux avis, avec mentions = nombre d'avis concernés et reviews.count = nombre d'avis réellement lus. Sans avis trouvé : reviews null et alerts vide.",
    inputSchema: { cvId: z.string().min(1), requirements: requirementsSchema.optional(), research: researchSchema.optional() }
  }, async ({ cvId, requirements, research }) => {
    try {
      if (!requirements && !research) throw new DomainError('VALIDATION', 'invalidInput', 'Envoie requirements, research ou les deux')
      const cv = setApplicationDetails(database, user, cvId, { requirements, research, author: 'agent', via: client })
      return { content: [{ type: 'text', text: jsonText({ cv: cvSummary(cv), application: cv.application, links: { editor: linkFor(webUrl, cv.id) } }) }] }
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('save_revision', {
    description: "Appelle get_guide d'abord, sauf si le skill flowcv-candidature est déjà chargé. Enregistre une nouvelle révision immuable. Relis get_cv avant l’appel pour obtenir baseRevisionId ; une base périmée produit un conflit et rien n’est écrit. Chaque élément porte les factIds des faits de la Data qu’il reprend : un fait inconnu ou à vérifier fait refuser la révision. warnings liste les oublis à corriger avant de rendre le CV, itemsWithoutFacts liste les éléments visibles sans fait, linkWarnings les liens à corriger, check donne les notes ATS et les corrections proposées. Pour changer quelques lignes, préfère edit_cv.",
    inputSchema: {
      cvId: z.string().min(1),
      baseRevisionId: z.string().min(1),
      document: z.unknown(),
      label: z.string().trim().min(1),
      idempotencyKey: z.string().trim().min(1).max(100).optional()
    }
  }, async ({ cvId, baseRevisionId, document, label, idempotencyKey }) => {
    try {
      const result = saveRevisionWithStatus(database, user, cvId, {
        baseRevisionId,
        document,
        idempotencyKey,
        author: 'agent',
        via: client,
        label
      })
      return await savedRevision(webUrl, result.cv, cvWarnings(database, user, result.cv), () => checkRevision(database, user, cvId, result.cv.revision.id, exportDependencies))
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('edit_cv', {
    description: "Appelle get_guide d'abord, sauf si le skill flowcv-candidature est déjà chargé. Corrige un CV sans renvoyer tout le document : en-tête, mise en page (set_layout), section ou élément. Relis get_cv avant pour obtenir baseRevisionId ; une base périmée produit un conflit. Le lot est appliqué en entier ou pas du tout, et crée une seule révision. itemIndex est la position de l'élément (0 en premier) dans le document lu à baseRevisionId, même si le lot en ajoute, déplace ou retire d'autres. position est la place finale voulue. Dans un patch, seuls les champs envoyés changent, une liste (b, links, factIds) est remplacée en entier et null retire le champ. Mêmes règles que save_revision sur les factIds, même réponse avec les notes ATS dans check.",
    inputSchema: {
      cvId: z.string().min(1),
      baseRevisionId: z.string().min(1),
      operations: cvOperationsSchema,
      label: z.string().trim().min(1),
      idempotencyKey: z.string().trim().min(1).max(100).optional()
    }
  }, async ({ cvId, baseRevisionId, operations, label, idempotencyKey }) => {
    try {
      const { cv } = saveRevisionWithStatus(database, user, cvId, { baseRevisionId, operations, idempotencyKey, author: 'agent', via: client, label })
      return await savedRevision(webUrl, cv, cvWarnings(database, user, cv), () => checkRevision(database, user, cvId, cv.revision.id, exportDependencies))
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('export_pdf', {
    description: 'Exporte une révision en PDF ou réutilise son export figé. Sans revisionId, exporte la révision courante ; renvoie un lien PDF, pas le binaire. Appelle check_revision avant, et traite warnings avant de donner le lien.',
    inputSchema: { cvId: z.string().min(1), revisionId: z.string().min(1).optional() }
  }, async ({ cvId, revisionId }) => {
    try {
      const cv = getCv(database, user, cvId)
      const targetRevisionId = revisionId ?? cv.revision.id
      const result = await exportRevision(database, user, cvId, targetRevisionId, exportDependencies)
      const exportedCv = getCvAtRevision(database, user, cvId, targetRevisionId)
      return {
        content: [{ type: 'text', text: jsonText({
          cv: cvSummary(exportedCv),
          revision: { id: result.export.revisionId, number: result.export.revisionNumber },
          warnings: [...(isReviewed(database, targetRevisionId) ? [] : [UNREVIEWED_PDF]), ...cvWarnings(database, user, exportedCv)],
          links: {
            editor: linkFor(webUrl, cvId),
            revision: revisionLinkFor(webUrl, cvId, result.export.revisionId),
            pdf: pdfLinkFor(webUrl, cvId, result.export.revisionId)
          }
        }) }]
      }
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('check_revision', {
    description: `Contrôle le PDF d'une révision, exactement celui que le candidat télécharge. Renvoie le nombre de pages, le remplissage de la dernière, le texte extrait, les adresses cliquables, la lisibilité ATS sur 100, la correspondance avec l'offre sur 100 (null sans exigences), le détail avec une correction par point, puis une image par page (${MAX_PAGE_IMAGES} au plus). Sans revisionId, contrôle la révision courante. À appeler avant de rendre un CV. Une note se corrige avec des faits confirmés, jamais autrement, et n'écarte jamais une offre.`,
    inputSchema: { cvId: z.string().min(1), revisionId: z.string().min(1).optional() }
  }, async ({ cvId, revisionId }) => {
    try {
      const target = revisionId ?? getCv(database, user, cvId).revision.id
      const check = await checkRevision(database, user, cvId, target, exportDependencies)
      const { bytes } = await readExportFile(database, user, cvId, target, exportDependencies)
      const { images, links } = await renderPdfPages(bytes, MAX_PAGE_IMAGES)
      markReviewed(database, target)
      const cv = getCvAtRevision(database, user, cvId, target)
      return {
        content: [
          { type: 'text' as const, text: jsonText({
            revision: { id: cv.revision.id, number: cv.revision.number },
            warnings: cvWarnings(database, user, cv),
            ...describeCheck(check),
            imagesShown: images.length,
            links,
            text: check.text
          }) },
          ...images.map((image) => ({ type: 'image' as const, data: image.toString('base64'), mimeType: 'image/png' }))
        ]
      }
    } catch (error) {
      return toolError(error)
    }
  })

  server.registerTool('review_pdf', {
    description: `Relit le PDF d'une révision, exactement celui que le candidat télécharge : nombre de pages, texte extrait, adresses cliquables, puis une image par page (${MAX_PAGE_IMAGES} au plus). Sans revisionId, relit la révision courante. check_revision fait la même relecture et ajoute les deux notes : préfère-le.`,
    inputSchema: { cvId: z.string().min(1), revisionId: z.string().min(1).optional() }
  }, async ({ cvId, revisionId }) => {
    try {
      const target = revisionId ?? getCv(database, user, cvId).revision.id
      const { export: exported, bytes } = await readExportFile(database, user, cvId, target, exportDependencies)
      const { images, links } = await renderPdfPages(bytes, MAX_PAGE_IMAGES)
      markReviewed(database, target)
      return {
        content: [
          { type: 'text' as const, text: jsonText({
            revision: { id: exported.revisionId, number: exported.revisionNumber },
            warnings: cvWarnings(database, user, getCvAtRevision(database, user, cvId, target)),
            pageCount: exported.pageCount,
            imagesShown: images.length,
            links,
            text: exported.text
          }) },
          ...images.map((image) => ({ type: 'image' as const, data: image.toString('base64'), mimeType: 'image/png' }))
        ]
      }
    } catch (error) {
      return toolError(error)
    }
  })

  registerDataTools(server, { database, user, client, webUrl, deps: { dataDir: exportDependencies.dataDir ?? config.dataDir } })

  registerTemplateTools(server, {
    user,
    client,
    webUrl,
    database,
    failure: toolError,
    saved: (cv) => savedRevision(webUrl, cv, cvWarnings(database, user, cv), () => checkRevision(database, user, cv.id, cv.revision.id, exportDependencies))
  })

  return server
}

export function createMcpHandler(database: AppDatabase, webUrl = config.webUrl, exportDependencies: ExportDependencies = {}) {
  return async (request: Request) => {
    const token = bearerToken(request)
    if (!token) return unauthorized('Un jeton agent est requis', 'agentTokenRequired')

    let authenticated: ReturnType<typeof authenticateAgentToken>
    try {
      authenticated = authenticateAgentToken(database, token)
    } catch (error) {
      if (error instanceof DomainError && error.code === 'UNAUTHORIZED') return unauthorized(error.message, error.reason)
      throw error
    }

    const server = createServer(database, authenticated.user, authenticated.access.client, webUrl, exportDependencies)
    const transport = new WebStandardStreamableHTTPServerTransport({
      enableJsonResponse: true,
      sessionIdGenerator: undefined
    })
    await server.connect(transport)
    return transport.handleRequest(request)
  }
}
