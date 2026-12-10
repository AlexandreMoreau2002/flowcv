import type { RevisionSummary } from './types'

const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const longDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit'
})

export const formatShortDate = (iso: string) => shortDate.format(new Date(iso))
export const formatLongDate = (iso: string) => longDate.format(new Date(iso))

// « Alexandre » for the editor, the agent's client name otherwise (AD-10).
export const authorName = (revision: Pick<RevisionSummary, 'author' | 'via'>) =>
  revision.author === 'agent' ? revision.via : 'Alexandre'
