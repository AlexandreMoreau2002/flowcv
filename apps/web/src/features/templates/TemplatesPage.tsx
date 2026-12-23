import { useState } from 'react'
import { Navigate } from 'react-router'
import { Icon } from '../../components/Icon'
import { useTemplates } from './useTemplates'
import type { Template } from '../../lib/types'
import { isUnauthorized } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import { PageError } from '../../components/PageError'
import { SkeletonGrid } from '../library/SkeletonGrid'
import { TemplateTile, type TemplateAction } from './TemplateTile'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { CreateDialog, DeleteTemplateDialog, NameDialog } from './TemplateDialogs'

type Dialog = { action: TemplateAction; template: Template } | 'create' | null

export function TemplatesPage() {
  const { t } = useI18n()
  const query = useTemplates()
  const skeletonVisible = useDelayedVisible(query.isPending)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [close] = useState(() => () => setDialog(null))

  if (query.isPending) return skeletonVisible ? <SkeletonGrid label={t('templates.loading')} /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />

  const { templates } = query.data
  return (
    <main className="wrap">
      <div className="lhd tpl-head">
        <div className="grow">
          <h1>{t('templates.title')}</h1>
          <p className="mut">{t('templates.intro')}</p>
        </div>
        <button className="btn dark" onClick={() => setDialog('create')} type="button"><Icon name="plus" /> {t('templates.new')}</button>
      </div>
      {templates.length
        ? (
          <>
            <div className="grid">
              {templates.map((template) => <TemplateTile key={template.id} onAction={(action, target) => setDialog({ action, template: target })} template={template} />)}
            </div>
            <p className="mut small tpl-foot">{t('templates.footnote')}</p>
          </>
        )
        : <p className="card">{t('templates.empty')}</p>}
      {dialog === 'create' && <CreateDialog onClose={close} />}
      {dialog && dialog !== 'create' && (dialog.action === 'delete'
        ? <DeleteTemplateDialog onClose={close} template={dialog.template} />
        : <NameDialog duplicate={dialog.action === 'duplicate'} onClose={close} template={dialog.template} />)}
    </main>
  )
}
