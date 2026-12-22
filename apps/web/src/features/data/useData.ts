import { useRef } from 'react'
import { api, ApiError } from '../../lib/api'
import type { DataOperation, DataState } from './api'
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const DATA_KEY = ['data'] as const
const CHANGES_KEY = ['data-changes'] as const

// Un lot garde sa clé d'idempotence d'une tentative à l'autre : le serveur ne l'applique qu'une fois.
export type DataBatch = { operations: DataOperation[]; key: string }

export const newBatch = (operations: DataOperation[]): DataBatch => ({ operations, key: crypto.randomUUID() })

// Pour un formulaire : renvoyer exactement les mêmes opérations redonne le même lot, jusqu'au succès.
export function useBatch() {
  const last = useRef<{ signature: string; batch: DataBatch }>(null)
  const batchOf = (operations: DataOperation[]) => {
    const signature = JSON.stringify(operations)
    if (last.current?.signature !== signature) last.current = { signature, batch: newBatch(operations) }
    return last.current.batch
  }
  const settle = () => {
    last.current = null
  }
  return { batchOf, settle }
}

export function useData() {
  return useQuery({ queryKey: DATA_KEY, queryFn: () => api<DataState>('/api/data'), retry: false })
}

export function useDataChanges() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: CHANGES_KEY,
    // Les lots partent un par un, chacun sur la révision laissée par le précédent.
    scope: { id: 'data' },
    mutationFn: async ({ operations, key }: DataBatch) => {
      const current = queryClient.getQueryData<DataState>(DATA_KEY)
      if (!current) throw new Error('Data non chargée')
      return api<{ data: DataState['data']; created: { entries: string[]; facts: string[] } }>('/api/data/changes', {
        method: 'POST',
        body: JSON.stringify({ baseRevisionId: current.data.revision.id, operations, idempotencyKey: key })
      })
    },
    onSuccess: ({ data }) => {
      // Un lot rejoué renvoie sa propre révision, peut-être dépassée depuis.
      queryClient.setQueryData<DataState>(DATA_KEY, (previous) => (previous && previous.data.revision.number <= data.revision.number ? { ...previous, data } : previous))
      void queryClient.invalidateQueries({ queryKey: DATA_KEY })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) return queryClient.invalidateQueries({ queryKey: DATA_KEY })
    }
  })
}

export const useDataBusy = () => useIsMutating({ mutationKey: CHANGES_KEY }) > 0
