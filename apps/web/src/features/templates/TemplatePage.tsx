import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import type { Template } from '../../lib/types'
import { useIsPhone } from '../data/useIsPhone'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { LayoutPanel } from '../editor/LayoutPanel'
import { useEffect, useMemo, useState } from 'react'
import { EditorSkeleton } from '../cv/EditorSkeleton'
import { PageError } from '../../components/PageError'
import { CvPreview } from '../../components/CvPreview'
import { useTemplate, useTemplateActions } from './useTemplates'
import { templatePreview, type TemplateContent } from '@flowcv/cv'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { errorMessage, isNotFound, isUnauthorized } from '../../lib/errors'

export function TemplatePage() {
  const { t } = useI18n()
  const { id = '' } = useParams()
  const query = useTemplate(id)
  const skeletonVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return skeletonVisible ? <EditorSkeleton /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (isNotFound(query.error)) {
    return (
      <main className="wrap not-found">
        <h1>{t('templates.notFound.title')}</h1>
        <p className="mut">{t('templates.notFound.body')}</p>
        <Link className="btn dark" to="/templates">{t('templates.notFound.back')}</Link>
      </main>
    )
  }
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />
  return <TemplateEditor key={id} template={query.data.template} />
}

const contentOf = ({ layout, plan }: TemplateContent): TemplateContent => ({ layout, plan })

function TemplateEditor({ template }: { template: Template }) {
  const { locale, t } = useI18n()
  const toast = useToast()
  const phone = useIsPhone()
  const navigate = useNavigate()
  const { update } = useTemplateActions()
  const [saved, setSaved] = useState(() => contentOf(template))
  const [draft, setDraft] = useState(saved)
  const [leaving, setLeaving] = useState(false)
  const [stay] = useState(() => () => setLeaving(false))
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved])
  const preview = useMemo(() => templatePreview(draft, locale), [draft, locale])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  const submit = () => update.mutate({ id: template.id, ...draft }, {
    onSuccess: ({ template: next }) => {
      // Les réglages changés pendant l'enregistrement restent à enregistrer.
      setSaved(draft)
      setDraft((current) => (current === draft ? contentOf(next) : current))
      if (JSON.stringify(contentOf(next)) !== JSON.stringify(draft)) setSaved(contentOf(next))
      toast.success(t('templates.editor.saved'))
    },
    onError: (error) => toast.error({ title: t('templates.editor.failed'), message: errorMessage(error, t), retry: submit })
  })

  return (
    <div className="editor">
      <div className="edtop">
        <button aria-label={t('templates.editor.back')} className="ib" onClick={() => (dirty ? setLeaving(true) : navigate('/templates'))} type="button"><Icon name="back" /></button>
        <div className="ttl grow">
          <h1>{template.name}</h1>
          <span aria-live="polite" className="mut small">
            {dirty ? <span className="unsaved">{t('editor.unsaved')}</span> : template.usedBy ? t('templates.usedBy', { count: template.usedBy }) : t('templates.unused')}
          </span>
        </div>
        {!phone && (
          <button className="btn sm pri" disabled={!dirty || update.isPending} onClick={submit} type="button">
            <Icon name={dirty || update.isPending ? 'save' : 'check'} size={16} /> {update.isPending ? t('templates.editor.saving') : dirty ? t('common.save') : t('templates.editor.savedState')}
          </button>
        )}
      </div>
      <div className="ed">
        <aside aria-label={t('templates.editor.panel')} className="panel">
          <div className="pbody">
            {phone
              ? <p className="mut">{t('templates.editor.phoneHint')}</p>
              : (
                <LayoutPanel
                  layout={draft.layout}
                  onLayout={(change) => setDraft((current) => ({ ...current, layout: change(current.layout) }))}
                  onRows={(change) => setDraft((current) => ({ ...current, plan: change(current.plan) }))}
                  rows={draft.plan}
                />
              )}
          </div>
        </aside>
        <section aria-label={t('templates.editor.preview')} className="stage">
          <div className="stbar"><span className="chip plain">{t('templates.editor.sample')}</span></div>
          <CvPreview className="shadow" document={preview} />
        </section>
      </div>
      {leaving && (
        <Modal onClose={stay} title={t('templates.editor.leaveTitle')}>
          <p className="mut">{t('templates.editor.leaveBody')}</p>
          <div className="acts">
            <button className="btn" onClick={stay} type="button">{t('templates.editor.stay')}</button>
            <Link className="btn dark" to="/templates">{t('templates.editor.leave')}</Link>
          </div>
        </Modal>
      )}
    </div>
  )
}
