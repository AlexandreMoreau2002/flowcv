import { api } from '../../lib/api'
import { DiffView } from './DiffView'
import { diffLines } from './diffLines'
import { extractCvText } from '@flowcv/cv'
import type { CvDocument } from '@flowcv/cv'
import { useI18n } from '../../i18n/I18nProvider'
import { useQueries } from '@tanstack/react-query'
import { ScoreCompare } from '../check/ScoreCompare'
import { CvPreview } from '../../components/CvPreview'
import type { RevisionDetail, RevisionListItem } from '../../lib/types'

const LAYOUT_KEYS = ['fmt', 'cols', 'font', 'base', 'name', 'head', 'lh', 'mx', 'my', 'gap', 'datePos', 'hStyle', 'caps', 'accent', 'align', 'photo'] as const satisfies readonly (keyof CvDocument['layout'])[]

type Props = { cvId: string; before: RevisionListItem; after: RevisionListItem }

export function RevisionCompare({ cvId, before, after }: Props) {
  const { formatDate, t } = useI18n()
  const details = useQueries({
    queries: [before, after].map((revision) => ({
      queryKey: ['revision', cvId, revision.id],
      queryFn: () => api<{ revision: RevisionDetail }>(`/api/cvs/${cvId}/revisions/${revision.id}`),
      staleTime: Infinity
    }))
  })
  const [a, b] = details.map((query) => query.data?.revision)
  if (details.some((query) => query.isError)) return <div className="card" role="alert"><p>{t('history.compareView.failed')}</p></div>
  if (!a || !b) return <div aria-busy="true" className="sk-block" style={{ height: 320 }} />

  const changedLayout = LAYOUT_KEYS
    .filter((key) => String(a.document.layout[key]) !== String(b.document.layout[key]))
  const lines = diffLines(extractCvText(a.document, { addresses: true }), extractCvText(b.document, { addresses: true }))
  const changedCount = lines.filter((line) => line.kind !== 'same').length

  return (
    <section aria-label={t('history.compareView.label', { before: formatDate(a.createdAt, 'long'), after: formatDate(b.createdAt, 'long') })} className="cmp">
      <div className="cmp2">
        {[a, b].map((revision) => (
          <div className="cmpc" key={revision.id}>
            <div><b>{formatDate(revision.createdAt, 'long')}</b></div>
            <CvPreview clip className="shadow" document={revision.document} />
          </div>
        ))}
      </div>
      <ScoreCompare after={after.id} before={before.id} cvId={cvId} />
      <div className="card cmpl">
        <h3>{t('history.compareView.layout')}</h3>
        {changedLayout.length
          ? changedLayout.map((key) => (
            <div className="li" key={key}><span className="grow">{t(`editor.layout.labels.${key}`)}</span><span className="mono">{String(a.document.layout[key])} → {String(b.document.layout[key])}</span></div>
          ))
          : <p className="mut">{t('history.compareView.noChange')}</p>}
      </div>
      <div className="cmpl">
        <h3>{t('history.compareView.content')} <span className="mut small">· {t('history.compareView.changed', { count: changedCount })}</span></h3>
        <DiffView lines={lines} />
      </div>
    </section>
  )
}
