import { useState } from 'react'
import { api } from '../../lib/api'
import type { Requirement } from '@flowcv/cv'
import { Icon } from '../../components/Icon'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import { useToast } from '../../components/Toast'
import type { Application, CvSummary } from '../../lib/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'

type Row = { name: string; variants: string; importance: Requirement['importance']; group: string }
type Minimums = Record<string, number>

// L'espace en tête évite toute confusion : un nom de groupe enregistré n'en a jamais.
const NEW_GROUP = ' nouveau'

const toRows = (requirements: Requirement[]): Row[] => requirements.map(({ name, variants, importance, group }) => ({ name, variants: variants.join(', '), importance, group: group?.name ?? '' }))

const toMinimums = (requirements: Requirement[]): Minimums => Object.fromEntries(requirements.flatMap(({ group }) => (group ? [[group.name, group.min]] : [])))

const membersOf = (rows: Row[], group: string) => rows.filter((row) => row.group === group && row.name.trim()).length

// Un groupe ne peut pas demander plus d'exigences qu'il n'en contient.
const minimumOf = (rows: Row[], minimums: Minimums, group: string) => Math.max(1, Math.min(minimums[group] ?? 1, membersOf(rows, group)))

// Une ligne sans nom est ignorée.
const toRequirements = (rows: Row[], minimums: Minimums): Requirement[] => rows
  .filter((row) => row.name.trim())
  .map((row) => ({
    name: row.name.trim(),
    variants: row.variants.split(',').map((variant) => variant.trim()).filter(Boolean),
    importance: row.importance,
    ...(row.group ? { group: { name: row.group, min: minimumOf(rows, minimums, row.group) } } : {})
  }))

export function RequirementsCard({ cvId, offer }: { cvId: string; offer: Application }) {
  const { t } = useI18n()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [rows, setRows] = useState(() => toRows(offer.requirements))
  const [minimums, setMinimums] = useState(() => toMinimums(offer.requirements))
  const dirty = JSON.stringify(toRequirements(rows, minimums)) !== JSON.stringify(toRequirements(toRows(offer.requirements), toMinimums(offer.requirements)))
  const groups = [...new Set(rows.map((row) => row.group).filter(Boolean))]
  const change = (index: number, patch: Partial<Row>) => setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))

  const setGroup = (index: number, value: string) => {
    if (value !== NEW_GROUP) return change(index, { group: value })
    let number = 1
    while (groups.includes(t('editor.offer.requirements.groupName', { number }))) number += 1
    change(index, { group: t('editor.offer.requirements.groupName', { number }) })
  }

  const mutation = useMutation({
    mutationFn: () => api<{ cv: CvSummary }>(`/api/cvs/${cvId}/application/requirements`, { method: 'PUT', body: JSON.stringify({ requirements: toRequirements(rows, minimums) }) }),
    onSuccess: ({ cv: saved }) => {
      queryClient.setQueryData(['cv', cvId], (old: { cv: CvSummary } | undefined) => (old ? { cv: { ...old.cv, application: saved.application } } : old))
      void queryClient.invalidateQueries({ queryKey: ['check', cvId] })
      void queryClient.invalidateQueries({ queryKey: ['revisions', cvId] })
      toast.success(t('editor.offer.requirements.saved'))
    },
    onError: (failure) => toast.error({ title: t('editor.offer.requirements.title'), message: errorMessage(failure, t), retry: () => mutation.mutate() })
  })

  return (
    <section aria-label={t('editor.offer.requirements.title')} className="grp">
      <h3>{t('editor.offer.requirements.title')}</h3>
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
          <select aria-label={t('editor.offer.requirements.group', { number: index + 1 })} className="in" onChange={(event) => setGroup(index, event.target.value)} value={row.group}>
            <option value="">{t('editor.offer.requirements.noGroup')}</option>
            {groups.map((group) => <option key={group} value={group}>{group}</option>)}
            <option value={NEW_GROUP}>{t('editor.offer.requirements.newGroup')}</option>
          </select>
        </div>
      ))}
      {groups.map((group) => (
        <label className="req-group" key={group}>
          <b className="any">{group}</b> {t('editor.offer.requirements.atLeast')}
          <input aria-label={t('editor.offer.requirements.groupMin', { name: group })} className="in" max={Math.max(1, membersOf(rows, group))} min={1} onChange={(event) => setMinimums((current) => ({ ...current, [group]: Math.trunc(event.target.valueAsNumber) || 1 }))} type="number" value={minimumOf(rows, minimums, group)} />
          {t('editor.offer.requirements.among', { total: membersOf(rows, group) })}
        </label>
      ))}
      <div className="req-acts">
        <button className="btn sm" onClick={() => setRows((current) => [...current, { name: '', variants: '', importance: 'required', group: '' }])} type="button"><Icon name="plus" size={16} /> {t('editor.offer.requirements.add')}</button>
        {dirty && <button className="btn sm dark" disabled={mutation.isPending} onClick={() => mutation.mutate()} type="button">{t('editor.offer.requirements.save')}</button>}
      </div>
    </section>
  )
}
