import type { CvDocument } from '@flowcv/cv'

export type User = { id: string; email: string }

export type RevisionSummary = {
  id: string
  number: number
  author: 'user' | 'agent'
  via: string
  label: string
  createdAt: string
}

export type Application = {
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
}
