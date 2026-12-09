import type { CvDocument } from '@flowcv/cv'

export type User = { id: string; email: string }

export type CvSummary = {
  id: string
  title: string
  kind: 'base' | 'variant'
  createdAt: string
  document: CvDocument
}
