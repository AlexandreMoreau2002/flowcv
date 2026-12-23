import { api } from '../../lib/api'
import type { Template } from '../../lib/types'
import type { TemplateContent } from '@flowcv/cv'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export type TemplateSource = { cvId: string } | { templateId: string } | { model: string }

const TEMPLATES_KEY = ['templates'] as const
const templateKey = (id: string) => ['template', id] as const

export function useTemplates() {
  return useQuery({ queryKey: TEMPLATES_KEY, queryFn: () => api<{ templates: Template[] }>('/api/templates'), retry: false })
}

export function useTemplate(id: string) {
  return useQuery({ queryKey: templateKey(id), queryFn: () => api<{ template: Template }>(`/api/templates/${encodeURIComponent(id)}`), retry: false })
}

export function useTemplateActions() {
  const client = useQueryClient()
  // Un CV dit si son template a changé : ses données sont relues aussi.
  const refresh = () => {
    for (const key of ['templates', 'cvs', 'cv']) void client.invalidateQueries({ queryKey: [key] })
  }

  const create = useMutation({
    mutationFn: (input: { name: string; from: TemplateSource }) => api<{ template: Template }>('/api/templates', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: refresh
  })

  const update = useMutation({
    mutationFn: ({ id, ...changes }: { id: string; name?: string } & Partial<TemplateContent>) =>
      api<{ template: Template }>(`/api/templates/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
    onSuccess: (data) => {
      client.setQueryData(templateKey(data.template.id), data)
      refresh()
    }
  })

  const remove = useMutation({
    mutationFn: (id: string) => api<void>(`/api/templates/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: templateKey(id) })
      refresh()
    }
  })

  return { create, update, remove }
}
