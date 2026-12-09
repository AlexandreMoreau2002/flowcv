import { api } from '../../lib/api'
import type { CvSummary } from '../../lib/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export type ApplicationInput = { company: string; role: string; link: string; text: string }

type CvResponse = { cv: CvSummary }

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body)
})

// Every write goes through the API, then the library and the CV page refetch.
export function useCvActions() {
  const client = useQueryClient()
  const refresh = (id?: string) => {
    client.invalidateQueries({ queryKey: ['cvs'] })
    if (id) client.invalidateQueries({ queryKey: ['cv', id] })
  }

  const create = useMutation({
    mutationFn: () => api<CvResponse>('/api/cvs', json('POST', {})),
    onSuccess: () => refresh()
  })

  const duplicate = useMutation({
    mutationFn: (input: { id: string; title: string; application: ApplicationInput | null }) =>
      api<CvResponse>(`/api/cvs/${input.id}/duplicate`, json('POST', {
        title: input.title,
        application: input.application ?? undefined
      })),
    onSuccess: () => refresh()
  })

  const rename = useMutation({
    mutationFn: (input: { id: string; title: string }) =>
      api<CvResponse>(`/api/cvs/${input.id}`, json('PATCH', { title: input.title })),
    onSuccess: (_, input) => refresh(input.id)
  })

  const remove = useMutation({
    mutationFn: (id: string) => api<void>(`/api/cvs/${id}`, json('DELETE')),
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: ['cv', id] })
      refresh()
    }
  })

  return { create, duplicate, rename, remove }
}
