import { api } from '../../lib/api'
import { useEffect, useState } from 'react'
import { Icon } from '../../components/Icon'
import { CvNotFound } from '../cv/CvNotFound'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { RevisionCompare } from './RevisionCompare'
import { ExportDialog } from '../editor/ExportDialog'
import { PageError } from '../../components/PageError'
import { revisionLabel } from '../../lib/format'
import { ScoreBadges } from '../check/ScoreBadges'
import { CheckButton } from '../check/CheckButton'
import { errorMessage, isNotFound, isUnauthorized } from '../../lib/errors'
import type { CvSummary, RevisionListItem } from '../../lib/types'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function HistoryPage() {
  const { formatDate, t } = useI18n()
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const targetRevisionId = searchParams.get('revision')
  const toast = useToast()
  const queryClient = useQueryClient()
  const [compared, setCompared] = useState<string[]>([])
  const [exporting, setExporting] = useState<RevisionListItem | null>(null)

  const cv = useQuery({
    queryKey: ['cv', id],
    queryFn: () => api<{ cv: CvSummary }>(`/api/cvs/${encodeURIComponent(id)}`),
    retry: false
  })
  const history = useQuery({
    queryKey: ['revisions', id],
    queryFn: () => api<{ revisions: RevisionListItem[] }>(`/api/cvs/${encodeURIComponent(id)}/revisions`),
    retry: false
  })

  const restore = useMutation({
    mutationFn: (source: RevisionListItem) => api<{ cv: CvSummary }>(`/api/cvs/${id}/revisions/${source.id}/restore`, {
      method: 'POST',
      body: JSON.stringify({ baseRevisionId: cv.data?.cv.revision.id })
    }),
    onSuccess: ({ cv: next }, source) => {
      queryClient.setQueryData(['cv', id], { cv: next })
      void queryClient.invalidateQueries({ queryKey: ['revisions', id] })
      void queryClient.invalidateQueries({ queryKey: ['cvs'] })
      setCompared([source.id, next.revision.id])
      toast.success(t('history.restored', { date: formatDate(source.createdAt, 'long') }))
    },
    onError: (error, source) => {
      void queryClient.invalidateQueries({ queryKey: ['cv', id] })
      void queryClient.invalidateQueries({ queryKey: ['revisions', id] })
      toast.error({ title: t('history.restoreFailed'), message: errorMessage(error, t), retry: () => restore.mutate(source) })
    }
  })

  useEffect(() => {
    if (!targetRevisionId) return
    document.getElementById(`revision-${targetRevisionId}`)?.scrollIntoView({ block: 'center' })
  }, [targetRevisionId, history.data])

  const error = cv.error ?? history.error
  if (isUnauthorized(error)) return <Navigate replace to="/connexion" />
  if (isNotFound(error)) return <CvNotFound />
  if (cv.isLoadingError || history.isLoadingError) return <PageError retry={() => { void cv.refetch(); void history.refetch() }} />
  if (cv.isPending || history.isPending) return <div aria-busy="true" className="wrap"><div className="sk-block" style={{ height: 320 }} /></div>

  const revisions = history.data.revisions


  const toggle = (revisionId: string) => setCompared((current) => (
    current.includes(revisionId) ? current.filter((value) => value !== revisionId) : [...current, revisionId].slice(-2)
  ))
  // Oldest first, so the comparison always reads "before → after".
  const pair = revisions.filter((revision) => compared.includes(revision.id)).reverse()

  return (
    <main className="wrap">
      <div className="lhd">
        <Link aria-label={t('history.back')} className="ib" to={`/cv/${id}`}><Icon name="back" /></Link>
        <div className="grow">
          <h1>{t('history.title')}</h1>
          <p className="mut">{cv.data.cv.title} · {t('history.count', { count: revisions.length })}</p>
        </div>
        <Link className="btn sm" to={`/cv/${id}`}>{t('history.openEditor')}</Link>
      </div>

      <div className="hist">
        <ol aria-label={t('history.listLabel')} className="revs">
          {revisions.map((revision) => (
            <li aria-current={revision.id === targetRevisionId ? 'true' : undefined} className={`rev ${compared.includes(revision.id) ? 'sel' : ''} ${revision.id === targetRevisionId ? 'highlight' : ''}`} id={`revision-${revision.id}`} key={revision.id}>
              <div>
                <div><b>{formatDate(revision.createdAt, 'long')}</b> {revision.current && <span className="chip plain">{t('history.current')}</span>}</div>
                <div className="mut">{revisionLabel(revision.label, t)}</div>
              </div>
              {revision.scores ? <ScoreBadges scores={revision.scores} /> : <CheckButton cvId={id} revision={revision} />}
              <div className="acts">
                <label className="ck"><input checked={compared.includes(revision.id)} aria-label={t('history.compareOf', { date: formatDate(revision.createdAt, 'long') })} onChange={() => toggle(revision.id)} type="checkbox" /> {t('history.compare')}</label>
                <span className="grow" />
                <button aria-label={t('history.pdfOf', { date: formatDate(revision.createdAt, 'long') })} className="btn sm ghost" onClick={() => setExporting(revision)} type="button"><Icon name="dl" size={16} /> {t('history.pdf')}</button>
                {!revision.current && (
                  <button aria-label={t('history.restoreOf', { date: formatDate(revision.createdAt, 'long') })} className="btn sm" disabled={restore.isPending} onClick={() => restore.mutate(revision)} type="button">
                    <Icon name="restore" size={16} /> {t('history.restore')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
        {pair.length === 2
          ? <RevisionCompare before={pair[0]} after={pair[1]} cvId={id} />
          : <div className="card"><p className="mut">{t('history.pickTwo')}</p></div>}
      </div>

      {exporting && <ExportDialog cvId={id} onClose={() => setExporting(null)} revision={exporting} />}
    </main>
  )
}
