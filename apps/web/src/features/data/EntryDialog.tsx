import { useState } from 'react'
import { DataDialog } from './DataDialog'
import { useDialogSave } from './useDialogSave'
import { useI18n } from '../../i18n/I18nProvider'
import { SECTION_FIELDS, type Field } from './sections'
import type { DataEntry, DataSection } from '@flowcv/cv'

type Props = { section: DataSection; entry?: DataEntry; onClose: () => void; onCreated: (id: string) => void }

export function EntryDialog({ section, entry, onClose, onCreated }: Props) {
  const { t } = useI18n()
  const { save, close, error, pending } = useDialogSave(onClose)
  // Seuls les champs touchés sont gardés ici : les autres suivent la Data, même après un conflit.
  const [draft, setDraft] = useState<Partial<Record<Field, string>>>({})
  const valueOf = (field: Field) => draft[field] ?? entry?.fields[field] ?? ''

  const submit = async () => {
    if (!entry) {
      const fields = Object.fromEntries(SECTION_FIELDS[section].map((field) => [field, valueOf(field).trim()]))
      const result = await save([{ op: 'add_entry', entry: { section, fields } }], t('data.toast.entryAdded'))
      const id = result?.created.entries[0]
      if (id) onCreated(id)
      return
    }
    const changed = SECTION_FIELDS[section].filter((field) => draft[field] !== undefined && draft[field].trim() !== (entry.fields[field] ?? ''))
    if (!changed.length) return onClose()
    const fields = Object.fromEntries(changed.map((field) => [field, valueOf(field).trim()]))
    await save([{ op: 'update_entry', entryId: entry.id, fields }], t('data.toast.entrySaved'))
  }

  return (
    <DataDialog error={error} onClose={close} onSubmit={() => void submit()} pending={pending} submitLabel={t('common.save')} title={entry ? t('data.dialog.editEntry') : t(`data.add.${section}`)}>
      {SECTION_FIELDS[section].map((field) => {
        const id = `entry-${field}`
        const change = (event: { target: { value: string } }) => setDraft((current) => ({ ...current, [field]: event.target.value }))
        return (
          <div className="f" key={field}>
            <label htmlFor={id}>{t(`data.fields.${field}`)}</label>
            {field === 'description'
              ? <textarea className="in" id={id} onChange={change} value={valueOf(field)} />
              : <input className="in" id={id} onChange={change} pattern={field === 'title' ? '.*\\S.*' : undefined} required={field === 'title'} value={valueOf(field)} />}
          </div>
        )
      })}
    </DataDialog>
  )
}
