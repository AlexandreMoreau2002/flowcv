import { useState } from 'react'
import { useTemplates } from './useTemplates'
import { useI18n } from '../../i18n/I18nProvider'
import type { CvSummary, Template } from '../../lib/types'

// Le template d'un CV : en choisir un autre, ou reprendre celui d'origine s'il a changé.
export function TemplatePicker({ current, onApply }: { current: CvSummary['template']; onApply: (template: Template) => void }) {
  const { t } = useI18n()
  const query = useTemplates()
  const [picked, setPicked] = useState<string | null>(null)
  const templates = query.data?.templates ?? []
  const chosen = templates.find(({ id }) => id === (picked ?? current?.id))
  const latest = current?.changed ? templates.find(({ id }) => id === current.id) : undefined

  return (
    <div className="grp">
      <h3>{t('editor.layout.template.title')}</h3>
      {query.isError && <p className="mut small" role="alert">{t('editor.layout.template.failed')}</p>}
      {query.isSuccess && !templates.length && <p className="mut small">{t('editor.layout.template.empty')}</p>}
      {templates.length > 0 && (
        <div className="tpl-pick">
          <select aria-label={t('editor.layout.template.choose')} className="in" onChange={(event) => setPicked(event.target.value)} value={chosen?.id ?? ''}>
            {!chosen && <option value="">{t('editor.layout.template.none')}</option>}
            {templates.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <button className="btn" disabled={!chosen} onClick={() => chosen && onApply(chosen)} type="button">{t('editor.layout.template.apply')}</button>
        </div>
      )}
      {current && latest && (
        <div className="tpl-new">
          <p className="small">{t('editor.layout.template.changed', { name: current.name })}</p>
          <button className="btn sm" onClick={() => onApply(latest)} type="button">{t('editor.layout.template.takeLatest')}</button>
        </div>
      )}
      <p className="mut small">{t('editor.layout.template.hint')}</p>
    </div>
  )
}
