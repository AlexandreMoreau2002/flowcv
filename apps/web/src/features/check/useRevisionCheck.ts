import { api } from '../../lib/api'
import { useQuery } from '@tanstack/react-query'
import type { RevisionCheck, Scores } from '../../lib/types'

export const scoresOf = (check: RevisionCheck): Scores => ({ readability: check.readability.score, match: check.match?.score ?? null })

export const checkQuery = (cvId: string, revisionId: string) => ({
  queryKey: ['check', cvId, revisionId],
  queryFn: async () => (await api<{ check: RevisionCheck }>(`/api/cvs/${encodeURIComponent(cvId)}/revisions/${encodeURIComponent(revisionId)}/check`)).check,
  retry: false
})

// Relu à chaque ouverture : la correspondance change avec l'offre et la Data, pas seulement avec la révision.
export function useRevisionCheck(cvId: string, revisionId: string, enabled = true) {
  return useQuery({ ...checkQuery(cvId, revisionId), enabled })
}
