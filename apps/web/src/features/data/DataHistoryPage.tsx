import { api } from '../../lib/api'
import { DATA_KEY } from './useData'
import { dataToText } from '@flowcv/cv'
import { DataFrame } from './DataFrame'
import { useIsPhone } from './useIsPhone'
import { DataDialog } from './DataDialog'
import { Icon } from '../../components/Icon'
import { authorName } from '../../lib/format'
import { DiffView } from '../history/DiffView'
import { errorMessage } from '../../lib/errors'
import { diffLines } from '../history/diffLines'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { useEffect, useRef, useState } from 'react'
import { DataBack, SectionNav } from './SectionNav'
import type { DataHistoryItem, DataState } from './api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function DataHistoryPage() {
  return <DataFrame>{(state) => <HistoryContent state={state} />}</DataFrame>
}

function HistoryContent({ state }: { state: DataState }) {
  const { formatDate, t } = useI18n()
  const phone = useIsPhone()
  const toast = useToast()
  const client = useQueryClient()
  const panel = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<DataHistoryItem | null>(null)
  const [confirming, setConfirming] = useState(false)

  const history = useQuery({
    queryKey: [...DATA_KEY, 'revisions'],
    queryFn: () => api<{ revisions: DataHistoryItem[] }>('/api/data/revisions')
  })
  const detail = useQuery({
    queryKey: [...DATA_KEY, 'revision', selected?.id],
    queryFn: () => api<{ data: DataState['data'] }>(`/api/data/revisions/${selected?.id}`),
    enabled: selected !== null,
    staleTime: Infinity
  })

  // La base est la révision comparée à l'écran : si elle a changé ailleurs, le serveur refuse.
  const restore = useMutation({
    mutationFn: (source: DataHistoryItem) => api<{ data: DataState['data'] }>(`/api/data/revisions/${source.id}/restore`, {
      method: 'POST',
      body: JSON.stringify({ baseRevisionId: state.data.revision.id })
    }),
    onSuccess: async ({ data }, source) => {
      await client.invalidateQueries({ queryKey: DATA_KEY })
      setConfirming(false)
      setSelected(null)
      toast.success(t('data.history.restored', { source: source.number, target: data.revision.number }))
    },
    onError: () => client.invalidateQueries({ queryKey: DATA_KEY })
  })

  const selectedId = selected?.id
  useEffect(() => {
    if (selectedId && phone) panel.current?.scrollIntoView()
  }, [selectedId, phone, detail.data])

  const lines = detail.data ? diffLines(dataToText(detail.data.data.document).split('\n'), dataToText(state.data.document).split('\n')) : []
  const isCurrent = selected?.id === state.data.revision.id

  return (
    <>
      {phone && <DataBack />}
      <div className="lhd data-head">
        <h1 className="grow">{t('data.history.title')}</h1>
      </div>
      <div className="data-grid">
        {!phone && <SectionNav state={state} />}
        <div className="data-history">
          {history.isPending && <div aria-busy="true" className="sk-block" style={{ height: 240 }} />}
          {history.isError && (
            <div className="card data-empty" role="alert">
              <p>{errorMessage(history.error, t)}</p>
              <button className="btn" onClick={() => void history.refetch()} type="button">{t('common.retry')}</button>
            </div>
          )}
          {history.data && (
            <ol aria-label={t('data.history.list')} className="revs">
              {history.data.revisions.map((revision) => (
                <li key={revision.id}>
                  <button aria-pressed={selected?.id === revision.id} className="data-rev" onClick={() => setSelected(revision)} type="button">
                    <span aria-hidden="true" className={`av ${revision.author === 'agent' ? 'ag' : ''}`}><Icon name={revision.author === 'agent' ? 'spark' : 'edit'} size={16} /></span>
                    <span className="data-rev-text">
                      <span><b className="mono">r{revision.number}</b> {revision.current && <span className="chip plain">{t('history.current')}</span>}</span>
                      <span className="any">{revision.label}</span>
                      {revision.restoredFromNumber !== null && !revision.label.includes(String(revision.restoredFromNumber)) && (
                        <span className="small">{t('data.history.restoredFrom', { number: revision.restoredFromNumber })}</span>
                      )}
                      <span className="mut small">{authorName(revision, t)} · {formatDate(revision.createdAt, 'long')}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="data-compare" ref={panel}>
            {!selected && <div className="card"><p className="mut">{t('data.history.pick')}</p></div>}
            {selected && detail.isPending && <div aria-busy="true" className="sk-block" style={{ height: 240 }} />}
            {selected && detail.isError && (
              <div className="card data-empty" role="alert">
                <p>{errorMessage(detail.error, t)}</p>
                <button className="btn" onClick={() => void detail.refetch()} type="button">{t('common.retry')}</button>
              </div>
            )}
            {selected && detail.data && (
              <section aria-label={t('data.history.compare', { number: selected.number })} className="cmpl">
                <h2>{t('data.history.compare', { number: selected.number })}</h2>
                {lines.every((line) => line.kind === 'same')
                  ? <p className="mut">{t('data.history.same')}</p>
                  : <DiffView lines={lines} />}
                {!isCurrent && (
                  <div>
                    <button className="btn" onClick={() => { restore.reset(); setConfirming(true) }} type="button"><Icon name="restore" size={16} /> {t('data.history.restore')}</button>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
      {confirming && selected && (
        <DataDialog
          error={restore.isError ? errorMessage(restore.error, t) : ''}
          onClose={() => setConfirming(false)}
          onSubmit={() => restore.mutate(selected)}
          pending={restore.isPending}
          submitLabel={t('data.history.restore')}
          title={t('data.history.confirm', { number: selected.number })}
        >
          <p>{t('data.history.confirmBody')}</p>
        </DataDialog>
      )}
    </>
  )
}
