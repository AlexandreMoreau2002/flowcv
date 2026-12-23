import { api } from '../../lib/api'
import { DiffView } from './DiffView'
import { diffLines } from './diffLines'
import type { CvDocument } from '@flowcv/cv'
import { useI18n } from '../../i18n/I18nProvider'
import { useQueries } from '@tanstack/react-query'
import { ScoreCompare } from '../check/ScoreCompare'
import { CvPreview } from '../../components/CvPreview'
import { extractCvText, layoutSchema } from '@flowcv/cv'
import { layoutValue, type LayoutKey } from '../editor/layoutValues'
import type { RevisionDetail, RevisionListItem } from '../../lib/types'

const LAYOUT_KEYS = Object.keys(layoutSchema.shape) as LayoutKey[]

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// L'ordre et l'affichage des sections présentes dans les deux révisions, sans leur texte.
function sectionPlan({ sections }: CvDocument, other: CvDocument) {
  const shared = new Set(other.sections.map(({ id }) => id))
  return sections.filter(({ id }) => shared.has(id)).map(({ id, col, vis, brk, icon, view }) => ({ id, col, vis, brk, icon, view }))
}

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
    .filter((key) => !same(a.document.layout[key], b.document.layout[key]))
  const planChanged = !same(sectionPlan(a.document, b.document), sectionPlan(b.document, a.document))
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
        {changedLayout.map((key) => (
          <div className="li" key={key}><span className="grow">{t(`editor.layout.labels.${key}`)}</span><span className="mono">{layoutValue(key, a.document.layout[key], t)} → {layoutValue(key, b.document.layout[key], t)}</span></div>
        ))}
        {planChanged && <div className="li"><span className="grow">{t('editor.layout.plan')}</span><span className="mono">{t('editor.layout.planChanged')}</span></div>}
        {!changedLayout.length && !planChanged && <p className="mut">{t('history.compareView.noChange')}</p>}
      </div>
      <div className="cmpl">
        <h3>{t('history.compareView.content')} <span className="mut small">· {t('history.compareView.changed', { count: changedCount })}</span></h3>
        <DiffView lines={lines} />
      </div>
    </section>
  )
}
