import { useMemo } from 'react'
import { Link } from 'react-router'
import { templatePreview } from '@flowcv/cv'
import { Icon } from '../../components/Icon'
import type { Template } from '../../lib/types'
import { useI18n } from '../../i18n/I18nProvider'
import { CvPreview } from '../../components/CvPreview'
import { columnMode, DEFAULTS, optionLabel } from '../editor/layoutValues'

export type TemplateAction = 'duplicate' | 'rename' | 'delete'

export function TemplateTile({ template, onAction }: { template: Template; onAction: (action: TemplateAction, template: Template) => void }) {
  const { formatDate, locale, t } = useI18n()
  const { id, name, layout, usedBy } = template
  const document = useMemo(() => templatePreview(template, locale), [locale, template])
  const mode = columnMode(layout)
  const width = Math.round(layout.colW ?? DEFAULTS.colW)
  const summary = [
    mode === 'one' ? optionLabel(t, 'columns', mode) : `${optionLabel(t, 'columns', mode)} ${width}/${100 - width}`,
    layout.font,
    layout.photo && t('templates.withPhoto')
  ].filter(Boolean).join(' · ')

  return (
    <article className="cvc">
      <Link aria-label={t('templates.open', { name })} className="thumb" to={`/templates/${id}`}>
        <CvPreview clip document={document} />
      </Link>
      <h3>{name}</h3>
      <p className="mut meta">{summary}</p>
      <p className="mut meta">{usedBy ? t('templates.usedBy', { count: usedBy }) : t('templates.unused')} · {t('templates.changedOn', { date: formatDate(template.updatedAt, 'short') })}</p>
      <div className="row">
        <Link className="btn sm" to={`/templates/${id}`}>{t('templates.edit')}</Link>
        <span className="grow" />
        <button aria-label={t('templates.duplicateOf', { name })} className="ib" onClick={() => onAction('duplicate', template)} title={t('templates.duplicate')} type="button"><Icon name="copy" /></button>
        <button aria-label={t('templates.renameOf', { name })} className="ib" onClick={() => onAction('rename', template)} title={t('templates.rename')} type="button"><Icon name="edit" /></button>
        <button aria-label={t('templates.deleteOf', { name })} className="ib" onClick={() => onAction('delete', template)} title={t('templates.delete')} type="button"><Icon name="trash" /></button>
      </div>
    </article>
  )
}
