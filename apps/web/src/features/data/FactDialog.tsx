import { useState } from 'react'
import { DataDialog } from './DataDialog'
import { useDialogSave } from './useDialogSave'
import { useI18n } from '../../i18n/I18nProvider'
import { FACT_TYPES, type DataFact } from '@flowcv/cv'

type Props = { entryId: string; fact?: DataFact; defaultType: DataFact['type']; onClose: () => void }
type Draft = { type?: DataFact['type']; text?: string; level?: string }

export function FactDialog({ entryId, fact, defaultType, onClose }: Props) {
  const { t } = useI18n()
  const { save, close, error, pending } = useDialogSave(onClose)
  const [draft, setDraft] = useState<Draft>({})
  const type = draft.type ?? fact?.type ?? defaultType
  const text = draft.text ?? fact?.text ?? ''
  const level = draft.level ?? String(fact?.level ?? '')

  const submit = () => {
    if (!fact) {
      const source = { type: 'manual' as const, label: t('data.source.manualLabel') }
      const added = { type, text: text.trim(), sources: [source], ...(level ? { level: Number(level) } : {}) }
      return void save([{ op: 'add_fact', entryId, fact: added }], t('data.toast.factAdded'))
    }
    const patch = {
      ...(type !== fact.type ? { type } : {}),
      ...(text.trim() !== fact.text ? { text: text.trim() } : {}),
      ...(level !== String(fact.level ?? '') ? { level: level ? Number(level) : null } : {})
    }
    if (!Object.keys(patch).length) return onClose()
    void save([{ op: 'update_fact', entryId, factId: fact.id, patch }], t('data.toast.factSaved'))
  }

  return (
    <DataDialog error={error} onClose={close} onSubmit={submit} pending={pending} submitLabel={t('common.save')} title={fact ? t('data.dialog.editFact') : t('data.dialog.addFact')}>
      <div className="f">
        <label htmlFor="fact-type">{t('data.fields.factType')}</label>
        <select className="in" id="fact-type" onChange={(event) => setDraft((current) => ({ ...current, type: event.target.value as DataFact['type'] }))} value={type}>
          {FACT_TYPES.map((value) => <option key={value} value={value}>{t(`data.factType.${value}`)}</option>)}
        </select>
      </div>
      <div className="f">
        <label htmlFor="fact-text">{t('data.fields.factText')}</label>
        <textarea className="in" id="fact-text" onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))} required value={text} />
      </div>
      <div className="f">
        <label htmlFor="fact-level">{t('data.fields.level')}</label>
        <select className="in" id="fact-level" onChange={(event) => setDraft((current) => ({ ...current, level: event.target.value }))} value={level}>
          <option value="">{t('data.fields.noLevel')}</option>
          {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{t('data.level', { level: value })}</option>)}
        </select>
      </div>
    </DataDialog>
  )
}
