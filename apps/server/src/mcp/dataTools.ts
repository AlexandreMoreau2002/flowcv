import { z } from 'zod'
import { unzipSync } from 'fflate'
import { DomainError } from '../domain/errors'
import type { AuthUser } from '../domain/auth'
import { extractPdf } from '../render/extract'
import type { AppDatabase } from '../db/database'
import { DATA_SECTIONS, dataOperationsSchema } from '@flowcv/cv'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { applyDataChanges, getData, listDataHistory, restoreData } from '../domain/data'
import { listSourceFiles, markSourceFileRead, photoInfo, readSourceFile, setPhoto, type FileDependencies } from '../domain/dataFiles'

const MB = 1024 * 1024
const MAX_TEXT = 200_000
const MAX_ZIP_ENTRIES = 1000
const MAX_ZIP_TOTAL = 200 * MB
const MAX_ZIP_ENTRY = 5 * MB
const MAX_IMAGE = 5 * MB
const MAX_BASE64 = 7_100_000
const TEXT_ENTRY = /\.(csv|txt|json|md|html?|xml)$/i

type Context = { database: AppDatabase; user: AuthUser; client: string; webUrl: string; deps: FileDependencies }

const json = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] })

function failure(error: unknown) {
  if (!(error instanceof DomainError)) {
    console.error(error)
    return { content: [{ type: 'text' as const, text: 'Une erreur interne est survenue' }], isError: true }
  }
  const current = error.details?.data as { revision?: { id: string; number: number } } | undefined
  const suffix = error.code === 'CONFLICT' && current?.revision ? ` Révision courante : ${current.revision.id} (n° ${current.revision.number}). Relis la Data avec get_data.` : ''
  return { content: [{ type: 'text' as const, text: `${error.message}${suffix}` }], isError: true }
}

const unreadable = (message: string) => new DomainError('VALIDATION', 'fileUnreadable', message)

function excerpt(text: string, offset: number) {
  const end = offset + MAX_TEXT
  return { text: text.slice(offset, end), totalLength: text.length, nextOffset: end < text.length ? end : null }
}

async function readPdf(bytes: Buffer) {
  try {
    return await extractPdf(bytes)
  } catch {
    throw unreadable('Ce PDF est illisible')
  }
}

const archiveTooLarge = (message: string) => new DomainError('VALIDATION', 'archiveTooLarge', message)

// Lit l'archive sans rien décompresser : les tailles annoncées sont contrôlées, puis seule l'entrée demandée est extraite.
function readArchive(bytes: Buffer, entry: string | undefined) {
  const names: { name: string; size: number }[] = []
  let count = 0
  let total = 0
  try {
    const content = unzipSync(new Uint8Array(bytes), {
      filter: (info) => {
        count += 1
        total += info.originalSize
        if (count > MAX_ZIP_ENTRIES) throw archiveTooLarge(`L'archive contient plus de ${MAX_ZIP_ENTRIES} fichiers`)
        if (total > MAX_ZIP_TOTAL) throw archiveTooLarge(`L'archive dépasse ${MAX_ZIP_TOTAL / MB} Mo décompressée`)
        if (info.name.endsWith('/')) return false
        names.push({ name: info.name, size: info.originalSize })
        if (info.name !== entry) return false
        if (Math.max(info.size, info.originalSize) > MAX_ZIP_ENTRY) throw archiveTooLarge(`Ce fichier dépasse ${MAX_ZIP_ENTRY / MB} Mo décompressé`)
        return true
      }
    })
    return { names, content: entry ? content[entry] : undefined }
  } catch (error) {
    if (error instanceof DomainError) throw error
    throw unreadable('Cette archive est illisible')
  }
}

export function registerDataTools(server: McpServer, context: Context) {
  const { database, user, client, deps } = context
  const link = `${context.webUrl.replace(/\/$/, '')}/data`

  server.registerTool('get_data', {
    description: "Appelle get_guide d'abord, sauf si le skill flowcv-candidature est déjà chargé. Lit la Data du candidat (profil complet, faits avec sources et statut). Un fait to_verify ne doit jamais entrer dans un CV, et un fait à vérifier reste hors du CV tant qu'il n'est pas confirmé. Facultatif : section pour une seule rubrique.",
    inputSchema: { section: z.enum(DATA_SECTIONS).optional() }
  }, async ({ section }) => {
    try {
      const data = getData(database, user)
      const entries = section ? data.document.entries.filter((entry) => entry.section === section) : data.document.entries
      return json({ revision: data.revision, infos: data.document.infos, entries, photo: photoInfo(database, user), sources: listSourceFiles(database, user).length, link })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('apply_data_changes', {
    description: "Appelle get_guide d'abord, sauf si le skill flowcv-candidature est déjà chargé. Applique un lot d'opérations à la Data en une révision. baseRevisionId vient de get_data. Le statut des faits est calculé par le serveur : sources cv, linkedin, chat, manual, file = confirmé ; github, research seuls = à vérifier, et un fait à vérifier n'entre jamais dans un CV. Changer le texte d'un fait confirmé avec update_fact le repasse à vérifier. Quand deux sources se contredisent, ne tranche jamais seul : pose la question au candidat. N'utilise confirm_fact, ou une source chat, qu'après une réponse explicite du candidat.",
    inputSchema: { baseRevisionId: z.string().min(1), label: z.string().trim().min(1), operations: dataOperationsSchema, idempotencyKey: z.string().min(1).max(100).optional() }
  }, async ({ baseRevisionId, label, operations, idempotencyKey }) => {
    try {
      const result = applyDataChanges(database, user, { baseRevisionId, label, operations, idempotencyKey, author: 'agent', via: client })
      return json({ revision: result.data.revision, created: result.created, replayed: result.replayed, link })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('set_photo', {
    description: 'Dépose ou remplace la photo du candidat (PNG, JPEG ou WebP, 5 Mo au plus), encodée en base64.',
    inputSchema: { base64: z.base64().min(1).max(MAX_BASE64) }
  }, async ({ base64 }) => {
    try {
      return json({ photo: setPhoto(database, user, deps, Buffer.from(base64, 'base64')) })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('list_data_history', {
    description: 'Liste les révisions de la Data, de la plus récente à la plus ancienne.',
    inputSchema: {}
  }, async () => {
    try {
      return json({ revisions: listDataHistory(database, user) })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('restore_data', {
    description: 'Revient à une révision antérieure de la Data, en créant une nouvelle révision. baseRevisionId vient de get_data.',
    inputSchema: { revisionId: z.string().min(1), baseRevisionId: z.string().min(1) }
  }, async ({ revisionId, baseRevisionId }) => {
    try {
      return json({ revision: restoreData(database, user, revisionId, { baseRevisionId, author: 'agent', via: client }).revision })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('list_source_files', {
    description: 'Liste les fichiers déposés par le candidat dans la zone Sources (export LinkedIn, PDF, captures), avec la date de dernière lecture.',
    inputSchema: {}
  }, async () => {
    try {
      return json({ files: listSourceFiles(database, user) })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('get_source_file', {
    description: "Lit un fichier de la zone Sources et le marque comme lu. Image : renvoyée telle quelle. PDF : texte extrait. ZIP : liste des fichiers, puis le contenu texte de celui nommé dans entry (CSV, JSON, TXT...). Un texte long est coupé : tant que nextOffset n'est pas nul, rappelle l'outil avec offset. Un fait tiré d'une source doit citer cette source ; un fait à vérifier n'entre jamais dans un CV.",
    inputSchema: { fileId: z.string().min(1), entry: z.string().min(1).optional(), offset: z.number().int().min(0).default(0) }
  }, async ({ fileId, entry, offset }) => {
    try {
      const { file, bytes } = readSourceFile(database, user, deps, fileId, { markRead: false })
      const markRead = () => markSourceFileRead(database, user, fileId)
      if (file.mime.startsWith('image/')) {
        if (bytes.length > MAX_IMAGE) throw new DomainError('VALIDATION', 'fileTooLarge', `Cette image dépasse ${MAX_IMAGE / MB} Mo, demande une version plus légère au candidat`)
        markRead()
        return { content: [{ type: 'image' as const, data: bytes.toString('base64'), mimeType: file.mime }] }
      }
      if (file.mime === 'application/pdf') {
        const { text, pageCount } = await readPdf(bytes)
        return json({ file: markRead(), pageCount, ...excerpt(text, offset) })
      }
      const archive = readArchive(bytes, entry)
      if (!entry) return json({ file: markRead(), entries: archive.names })
      if (!archive.content) throw new DomainError('NOT_FOUND', 'fileNotFound', `Le fichier ${entry} est absent de l'archive`)
      if (!TEXT_ENTRY.test(entry)) throw new DomainError('VALIDATION', 'fileTypeNotAllowed', 'Seuls les fichiers texte (CSV, JSON, TXT, MD, HTML, XML) sont lisibles dans une archive')
      return json({ file: markRead(), entry, ...excerpt(new TextDecoder().decode(archive.content), offset) })
    } catch (error) {
      return failure(error)
    }
  })
}
