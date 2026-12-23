import type { ApplicationDetails, CvDocument, CvMatch, Readability, TemplateContent } from '@flowcv/cv'

export type User = { id: string; email: string; name: string | null; locale: 'fr' | 'en' | null }

export type AgentClient = 'Claude Code' | 'Codex'

export type AgentAccess = {
  id: string
  client: AgentClient
  createdAt: string
  lastUsedAt: string | null
  revokedAt: string | null
}

export type RevisionSummary = {
  id: string
  number: number
  author: 'user' | 'agent'
  via: string
  label: string
  createdAt: string
}

export type Application = ApplicationDetails & {
  company: string | null
  role: string | null
  link: string | null
  text: string
  createdAt: string
}

export type CvSummary = {
  id: string
  title: string
  kind: 'base' | 'variant'
  sourceCvId: string | null
  createdAt: string
  updatedAt: string
  document: CvDocument
  revision: RevisionSummary
  application: Application | null
  // `changed` : le template a été modifié depuis que ce CV l'a reçu.
  template: { id: string; name: string; changed: boolean } | null
}

export type Template = TemplateContent & {
  id: string
  name: string
  usedBy: number
  layoutAt: string
  createdAt: string
  updatedAt: string
}

export type CvExport = {
  revisionId: string
  revisionNumber: number
  fileName: string
  sha256: string
  size: number
  pageCount: number
  text: string
  createdAt: string
}

export type Scores = { readability: number; match: number | null }

export type RevisionCheck = {
  revisionId: string
  pageCount: number
  lastPageFill: number
  text: string
  readability: Readability
  match: CvMatch | null
}

export type RevisionListItem = RevisionSummary & {
  restoredFromNumber: number | null
  current: boolean
  exported: boolean
  scores: Scores | null
}

export type RevisionDetail = RevisionSummary & { document: CvDocument }
