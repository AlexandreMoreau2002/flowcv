import { useState } from 'react'
import { api } from '../../lib/api'
import type { Requirement } from '@flowcv/cv'
import { Icon } from '../../components/Icon'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import { useToast } from '../../components/Toast'
import type { Application, CvSummary } from '../../lib/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'

type Row = { name: string; variants: string; importance: Requirement['importance'] }

const toRows = (requirements: Requirement[]): Row[] => requirements.map((item) => ({ ...item, variants: item.variants.join(', ') }))

// Une ligne sans nom est ignorée.
const toRequirements = (rows: Row[]): Requirement[] => rows
  .filter((row) => row.name.trim())
  .map((row) => ({ name: row.name.trim(), variants: row.variants.split(',').map((variant) => variant.trim()).filter(Boolean), importance: row.importance }))

export function RequirementsCard({ cvId, offer }: { cvId: string; offer: Application }) {
  const { t } = useI18n()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [rows, setRows] = useState(() => toRows(offer.requirements))
  const dirty = JSON.stringify(toRequirements(rows)) !== JSON.stringify(toRequirements(toRows(offer.requirements)))
  const change = (index: number, patch: Partial<Row>) => setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  const mutation = useMutation({
    mutationFn: () => api<{ cv: CvSummary }>(`/api/cvs/${cvId}/application/requirements`, { method: 'PUT', body: JSON.stringify({ requirements: toRequirements(rows) }) }),
    onSuccess: ({ cv: saved }) => {
      queryClient.setQueryData(['cv', cvId], (old: { cv: CvSummary } | undefined) => (old ? { cv: { ...old.cv, application: saved.application } } : old))
      toast.success(t('editor.offer.requirements.saved'))
    },
    onError: (failure) => toast.error({ title: t('editor.offer.requirements.title'), message: errorMessage(failure, t), retry: () => mutation.mutate() })
  })

  return (
    <section aria-label={t('editor.offer.requirements.title')} className="grp">
      <h3>{t('editor.offer.requirements.title')}</h3>
      {offer.requirementsBy && <p className="mut small">{t('editor.offer.requirements.foundBy', { agent: offer.requirementsBy })}</p>}
      {rows.length === 0 && <p className="mut">{t('editor.offer.requirements.empty')}</p>}
      {rows.map((row, index) => (
        <div className="req" key={index}>
          <input aria-label={t('editor.offer.requirements.name', { number: index + 1 })} className="in" maxLength={120} onChange={(event) => change(index, { name: event.target.value })} value={row.name} />
          <input aria-label={t('editor.offer.requirements.variants', { number: index + 1 })} className="in" onChange={(event) => change(index, { variants: event.target.value })} placeholder={t('editor.offer.requirements.variantsHint')} value={row.variants} />
          <select aria-label={t('editor.offer.requirements.importance', { number: index + 1 })} className="in" onChange={(event) => change(index, { importance: event.target.value as Row['importance'] })} value={row.importance}>
            <option value="required">{t('editor.offer.requirements.required')}</option>
            <option value="preferred">{t('editor.offer.requirements.preferred')}</option>
          </select>
          <button aria-label={t('editor.offer.requirements.remove', { number: index + 1 })} className="ib" onClick={() => setRows((current) => current.filter((_, i) => i !== index))} type="button"><Icon name="close" size={16} /></button>
        </div>
      ))}
      <div className="req-acts">
        <button className="btn sm" onClick={() => setRows((current) => [...current, { name: '', variants: '', importance: 'required' }])} type="button"><Icon name="plus" size={16} /> {t('editor.offer.requirements.add')}</button>
        {dirty && <button className="btn sm dark" disabled={mutation.isPending} onClick={() => mutation.mutate()} type="button">{t('editor.offer.requirements.save')}</button>}
      </div>
    </section>
  )
}
