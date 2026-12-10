import { useRef } from 'react'
import type { CvDocument } from '@flowcv/cv'
import { ApiError, api } from '../../lib/api'
import type { CvSummary } from '../../lib/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'

type SaveInput = { baseRevisionId: string; document: CvDocument }

export class SaveConflict extends Error {
  constructor(public readonly current: CvSummary) {
    super('Une autre session a enregistré une révision plus récente.')
  }
}

// One idempotency key per draft: a retry after a network failure replays the
// same key, so the server returns the revision it may already have created.
export function useSaveRevision(cvId: string) {
  const queryClient = useQueryClient()
  const pending = useRef<{ snapshot: string; key: string } | null>(null)

  return useMutation({
    mutationFn: async ({ baseRevisionId, document }: SaveInput) => {
      const snapshot = JSON.stringify({ baseRevisionId, document })
      if (pending.current?.snapshot !== snapshot) pending.current = { snapshot, key: crypto.randomUUID() }
      try {
        const { cv } = await api<{ cv: CvSummary }>(`/api/cvs/${cvId}/revisions`, {
          method: 'POST',
          body: JSON.stringify({ baseRevisionId, document, idempotencyKey: pending.current.key })
        })
        pending.current = null
        return cv
      } catch (error) {
        const current = error instanceof ApiError && error.status === 409 ? (error.body as { cv?: CvSummary } | undefined)?.cv : undefined
        if (current) throw new SaveConflict(current)
        throw error
      }
    },
    onSuccess: (cv) => {
      queryClient.setQueryData(['cv', cvId], { cv })
      void queryClient.invalidateQueries({ queryKey: ['cvs'] })
    }
  })
}
