import { OfferPanel } from './OfferPanel'
import { LayoutPanel } from './LayoutPanel'
import type { CvDocument } from '@flowcv/cv'
import { Icon } from '../../components/Icon'
import { ExportDialog } from './ExportDialog'
import { ContentPanel } from './ContentPanel'
import { Modal } from '../../components/Modal'
import { useIsPhone } from '../data/useIsPhone'
import { errorMessage } from '../../lib/errors'
import { CheckPanel } from '../check/CheckPanel'
import { Link, useNavigate } from 'react-router'
import { useToast } from '../../components/Toast'
import { isNotAdapted } from '../../lib/cvStatus'
import { ScoreBadges } from '../check/ScoreBadges'
import { CvPreview } from '../../components/CvPreview'
import { applyTemplate, extractCvText } from '@flowcv/cv'
import type { CvSummary, Template } from '../../lib/types'
import { TemplatePicker } from '../templates/TemplatePicker'
import { SaveConflict, useSaveRevision } from './useSaveRevision'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useI18n, type TranslationKey } from '../../i18n/I18nProvider'
import { scoresOf, useRevisionCheck } from '../check/useRevisionCheck'

type Tab = 'contenu' | 'page' | 'offre' | 'controle'

const TABS: [Tab, TranslationKey][] = [['contenu', 'editor.tabs.content'], ['page', 'editor.tabs.layout'], ['offre', 'editor.tabs.offer'], ['controle', 'editor.tabs.check']]

export function EditorPage({ cv }: { cv: CvSummary }) {
  const { formatDate, t } = useI18n()
  const navigate = useNavigate()
  const toast = useToast()
  const save = useSaveRevision(cv.id)
  // `saved` is the revision the draft started from; the query cache may move on.
  const [saved, setSaved] = useState(cv)
  const [draft, setDraft] = useState<CvDocument>(cv.document)
  // Le template appliqué au brouillon, envoyé avec le prochain enregistrement.
  const [applied, setApplied] = useState<Template | null>(null)
  const [conflict, setConflict] = useState<CvSummary | null>(null)
  const [tab, setTab] = useState<Tab>('contenu')
  const [pages, setPages] = useState(1)
  const [leaving, setLeaving] = useState<string | null>(null)
  const [generation, setGeneration] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [showText, setShowText] = useState(false)

  const phone = useIsPhone()

  const dirty = useMemo(() => applied !== null || JSON.stringify(draft) !== JSON.stringify(saved.document), [applied, draft, saved])
  const update = useCallback((change: (document: CvDocument) => CvDocument) => setDraft(change), [])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  const submit = (base: CvSummary) => {
    save.mutate({ baseRevisionId: base.revision.id, document: draft, template: applied ? { id: applied.id, layoutAt: applied.layoutAt } : undefined }, {
      onSuccess: (next) => {
        setSaved(next)
        setDraft(next.document)
        setApplied(null)
        setConflict(null)
        toast.success(t('editor.revisionSaved'))
      },
      onError: (error) => {
        if (error instanceof SaveConflict) return setConflict(error.current)
        toast.error({ title: t('editor.revisionNotSaved'), message: errorMessage(error, t), retry: () => submit(base) })
      }
    })
  }

  const reload = () => {
    if (!conflict) return
    setSaved(conflict)
    setDraft(conflict.document)
    setApplied(null)
    setConflict(null)
    setGeneration((value) => value + 1)
  }

  const apply = (template: Template) => {
    setDraft((document) => applyTemplate(document, template))
    setApplied(template)
    toast.success(t('editor.layout.template.applied', { name: template.name }))
  }

  const revision = saved.revision
  const check = useRevisionCheck(cv.id, revision.id)
  const leave = (target: string) => (dirty ? setLeaving(target) : navigate(target))

  return (
    <div className="editor">
      <div className="edtop">
        <button aria-label={t('editor.back')} className="ib" onClick={() => leave('/bibliotheque')} type="button"><Icon name="back" /></button>
        <div className="ttl grow">
          <h1>{cv.title}</h1>
          <span aria-live="polite" className="mut small">
            {dirty
              ? <span className="unsaved">{t('editor.unsaved')}</span>
              : formatDate(revision.createdAt, 'short')}
          </span>
        </div>
        {check.data && <ScoreBadges onOpen={() => setTab('controle')} scores={scoresOf(check.data)} />}
        {isNotAdapted(saved) && <span className="chip warn">{t('library.card.notAdapted')}</span>}
        <button className="btn sm ghost hide-s" onClick={() => leave(`/cv/${cv.id}/historique`)} type="button"><Icon name="hist" size={16} /> {t('editor.history')}</button>
        <button className="btn sm" disabled={!dirty || save.isPending} onClick={() => submit(saved)} type="button"><Icon name={dirty || save.isPending ? 'save' : 'check'} size={16} /> {save.isPending ? t('editor.saving') : dirty ? t('common.save') : t('editor.saved')}</button>
        <button className="btn sm pri" onClick={() => setExporting(true)} type="button"><Icon name="dl" size={16} /> {t('editor.pdf')}</button>
      </div>

      <div className="ed">
        <aside aria-label={t('editor.panel')} className="panel">
          <div className="tabs" role="tablist">
            {TABS.map(([key, labelKey]) => (
              <button aria-controls="editor-panel" aria-selected={tab === key} className={tab === key ? 'on' : ''} id={`tab-${key}`} key={key} onClick={() => setTab(key)} role="tab" type="button">{t(labelKey)}</button>
            ))}
          </div>
          <div aria-labelledby={`tab-${tab}`} className="pbody" id="editor-panel" key={generation} role="tabpanel">
            {tab === 'contenu' && <ContentPanel document={draft} update={update} />}
            {tab === 'page' && (
              <>
                <TemplatePicker current={applied ? { id: applied.id, name: applied.name, changed: false } : cv.template} onApply={apply} />
                {phone
                  ? <p className="mut small">{t('editor.layout.phoneHint')}</p>
                  : (
                    <LayoutPanel
                      layout={draft.layout}
                      onLayout={(change) => update((document) => ({ ...document, layout: change(document.layout) }))}
                      onRows={(change) => update((document) => ({ ...document, sections: change(document.sections) }))}
                      rows={draft.sections}
                      withFooterText
                    />
                  )}
              </>
            )}
            {tab === 'offre' && <OfferPanel cv={cv} />}
            {tab === 'controle' && <CheckPanel onEditRequirements={cv.application ? () => setTab('offre') : undefined} query={check} unsaved={dirty} withText />}
          </div>
        </aside>

        <section aria-label={t('editor.preview')} className="stage">
          {conflict && (
            <div className="banner" role="alert">
              <Icon name="alert" size={20} />
              <p><b>{t('editor.conflict.headline')}</b> {t('editor.conflict.body')}</p>
              <button className="btn sm" onClick={reload} type="button">{t('editor.conflict.reload')}</button>
              <button className="btn sm dark" disabled={save.isPending} onClick={() => submit(conflict)} type="button">{t('editor.conflict.saveAnyway')}</button>
            </div>
          )}
          <div className="stbar">
            {showText
              ? <span className="chip plain">{t('editor.readingOrder')}</span>
              : (
                <span className={`chip ${pages > 1 ? 'warn' : 'plain'}`} role="status">
                  {pages > 1 ? <><Icon name="alert" size={13} /> {t('editor.overflow', { count: pages })}</> : t('editor.onePage', { format: draft.layout.fmt })}
                </span>
              )}
            <span className="grow" />
            <button aria-pressed={showText} className={`btn sm ${showText ? 'dark' : ''}`} onClick={() => setShowText((value) => !value)} type="button"><Icon name="text" size={16} /> {t('editor.extractedText')}</button>
          </div>
          {showText
            ? <pre aria-label={t('editor.extractedText')} className="ext">{extractCvText(draft).join('\n')}</pre>
            : <CvPreview className="shadow" document={draft} onPages={setPages} />}
        </section>
      </div>

      {exporting && (
        <ExportDialog cvId={cv.id} fmt={saved.document.layout.fmt} revision={saved.revision} onClose={() => setExporting(false)} onSaveFirst={() => submit(saved)} saving={save.isPending} unsaved={dirty} />
      )}

      {leaving && (
        <Modal onClose={() => setLeaving(null)} title={t('editor.leave.title')}>
          <p className="mut">{t('editor.leave.body')}</p>
          <div className="acts">
            <button className="btn" onClick={() => setLeaving(null)} type="button">{t('editor.leave.stay')}</button>
            <Link className="btn dark" to={leaving}>{t('editor.leave.confirm')}</Link>
          </div>
        </Modal>
      )}
    </div>
  )
}
