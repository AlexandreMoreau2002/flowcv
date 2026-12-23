import { useState } from 'react'
import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { CvNotFound } from '../cv/CvNotFound'
import { useQuery } from '@tanstack/react-query'
import { CheckPanel } from '../check/CheckPanel'
import { useI18n } from '../../i18n/I18nProvider'
import { ExportDialog } from '../editor/ExportDialog'
import { PageError } from '../../components/PageError'
import { CvPreview } from '../../components/CvPreview'
import { revisionLabel } from '../../lib/format'
import { errorMessage, isNotFound, isUnauthorized } from '../../lib/errors'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useRevisionCheck } from '../check/useRevisionCheck'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import type { CvExport, CvSummary, RevisionDetail } from '../../lib/types'

export function RevisionPage() {
  const { formatDate, t } = useI18n()
  const { id = '', revisionId = '' } = useParams()
  const navigate = useNavigate()
  const [exporting, setExporting] = useState(false)
  const [showText, setShowText] = useState(false)
  const cv = useQuery({
    queryKey: ['cv', id],
    queryFn: () => api<{ cv: CvSummary }>(`/api/cvs/${encodeURIComponent(id)}`),
    retry: false
  })
  const revision = useQuery({
    queryKey: ['revision', id, revisionId],
    queryFn: () => api<{ revision: RevisionDetail }>(`/api/cvs/${encodeURIComponent(id)}/revisions/${encodeURIComponent(revisionId)}`),
    retry: false
  })
  const exported = useQuery({
    queryKey: ['export', revisionId],
    queryFn: () => api<{ export: CvExport }>(`/api/cvs/${encodeURIComponent(id)}/revisions/${encodeURIComponent(revisionId)}/export`, { method: 'POST' }),
    enabled: showText,
    staleTime: Infinity
  })
  const check = useRevisionCheck(id, revisionId, revision.isSuccess)
  const loadingVisible = useDelayedVisible(cv.isPending || revision.isPending)

  const error = cv.error ?? revision.error
  if (isUnauthorized(error)) return <Navigate replace to={`/connexion?suite=${encodeURIComponent(`/cv/${id}/revisions/${revisionId}`)}`} />
  if (isNotFound(error)) return <CvNotFound />
  if (cv.isLoadingError || revision.isLoadingError) return <PageError retry={() => { void cv.refetch(); void revision.refetch() }} />
  if (cv.isPending || revision.isPending) return loadingVisible ? <div aria-busy="true" className="wrap"><div className="sk-block revision-loading" /></div> : null

  const detail = revision.data.revision
  const summary = {
    ...detail,
    current: detail.id === cv.data.cv.revision.id,
    exported: false,
    scores: null,
    restoredFromNumber: null
  }

  return (
    <main className="wrap revision-page">
      <div className="lhd revision-heading">
        <button aria-label={t('revision.back')} className="ib" onClick={() => navigate(`/cv/${id}/historique?revision=${encodeURIComponent(revisionId)}`)} type="button"><Icon name="back" /></button>
        <div className="grow">
          <h1>{cv.data.cv.title}</h1>
          <p className="mut">{formatDate(detail.createdAt, 'long')}</p>
        </div>
      </div>

      <section aria-label={t('check.title')} className="revision-check"><CheckPanel query={check} /></section>

      <section aria-label={t('revision.previewLabel')} className="revision-preview card">
        <CvPreview document={detail.document} />
      </section>

      <section className="revision-actions card">
        <button aria-expanded={showText} className="btn" onClick={() => setShowText((current) => !current)} type="button">
          {showText ? t('revision.hideText') : t('revision.showText')}
        </button>
        {showText && exported.isPending && <p aria-live="polite" className="mut small">{t('revision.generating')}</p>}
        {showText && exported.isError && <p className="form-error" role="alert">{t('revision.textUnavailable', { reason: errorMessage(exported.error, t) })}</p>}
        {showText && exported.data && <pre aria-label={t('revision.textLabel')} className="ext revision-text">{exported.data.export.text.trim() || t('revision.emptyText')}</pre>}
      </section>

      <section aria-labelledby="revision-change-title" className="card revision-change">
        <h2 id="revision-change-title">{t('revision.changed')}</h2>
        <p>{revisionLabel(detail.label, t)}</p>
      </section>

      <div className="revision-footer-acts">
        <button className="btn pri" onClick={() => setExporting(true)} type="button"><Icon name="dl" size={16} /> {t('revision.download')}</button>
        <Link className="btn" to={`/cv/${id}`}>{t('revision.openEditor')}</Link>
      </div>

      {exporting && <ExportDialog cvId={id} onClose={() => setExporting(false)} revision={summary} />}
    </main>
  )
}
