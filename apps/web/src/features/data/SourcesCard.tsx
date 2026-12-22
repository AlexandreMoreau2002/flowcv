import { DATA_KEY } from './useData'
import type { SourceFile } from './api'
import { useRef, useState } from 'react'
import { DataDialog } from './DataDialog'
import { api, upload } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { errorMessage } from '../../lib/errors'
import { fileSize, MEGABYTE } from './fileSize'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

const SOURCES_KEY = [...DATA_KEY, 'sources']
const ACCEPT = '.zip,.pdf,image/png,image/jpeg,image/webp'
const KINDS: Record<string, string> = { 'application/zip': 'ZIP', 'application/pdf': 'PDF', 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WEBP' }

export function SourcesCard() {
  const { formatDate, locale, t } = useI18n()
  const toast = useToast()
  const client = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [sending, setSending] = useState(0)
  const [failures, setFailures] = useState<{ name: string; message: string }[]>([])
  const [target, setTarget] = useState<SourceFile | null>(null)
  const query = useQuery({ queryKey: SOURCES_KEY, queryFn: () => api<{ files: SourceFile[] }>('/api/data/sources') })

  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/data/sources/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: DATA_KEY })
      setTarget(null)
      toast.success(t('data.sources.removed'))
    }
  })

  // Un fichier refusé n'arrête pas les suivants.
  const send = async (files: File[]) => {
    if (!files.length || sending) return
    setFailures([])
    setSending(files.length)
    let sent = 0
    for (const file of files) {
      try {
        if (file.size > 20 * MEGABYTE) setFailures((current) => [...current, { name: file.name, message: t('errors.fileTooLarge') }])
        else {
          await upload('/api/data/sources', file, { name: file.name })
          sent += 1
          await client.invalidateQueries({ queryKey: DATA_KEY })
        }
      } catch (failure) {
        setFailures((current) => [...current, { name: file.name, message: errorMessage(failure, t) }])
      }
      setSending((current) => current - 1)
    }
    if (sent) toast.success(t('data.sources.sent', { count: sent }))
  }

  return (
    <section aria-labelledby="sources-title" className="card sources-card" id="sources">
      <h2 id="sources-title">{t('data.nav.sources')}</h2>
      <p className="mut small">{t('data.sources.intro')}</p>
      <div
        className={`drop ${over ? 'over' : ''}`}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false) }}
        onDragOver={(event) => { event.preventDefault(); setOver(true) }}
        onDrop={(event) => { event.preventDefault(); setOver(false); void send([...event.dataTransfer.files]) }}
      >
        <Icon name="doc" size={24} />
        <b>{t('data.sources.examples')}</b>
        <span className="mut small">{t('data.sources.help')}</span>
        <button className="btn pri" disabled={sending > 0} onClick={() => input.current?.click()} type="button">{t('data.sources.choose')}</button>
        <input
          accept={ACCEPT}
          data-testid="sources-input"
          hidden
          multiple
          onChange={(event) => { void send([...(event.target.files ?? [])]); event.target.value = '' }}
          ref={input}
          type="file"
        />
      </div>
      <p aria-live="polite" className="mut small">{sending > 0 && t('data.sources.sending', { count: sending })}</p>
      {failures.length > 0 && (
        <ul className="drop-errors" role="alert">
          {failures.map((failure, index) => <li className="form-error any" key={index}>{t('data.sources.refused', failure)}</li>)}
        </ul>
      )}
      {query.isPending && <div aria-busy="true" className="sk-block" style={{ height: 60 }} />}
      {query.isError && (
        <p className="form-error" role="alert">
          {errorMessage(query.error, t)} <button className="btn sm" onClick={() => void query.refetch()} type="button">{t('common.retry')}</button>
        </p>
      )}
      {query.data?.files.length === 0 && <p className="mut">{t('data.sources.empty')}</p>}
      {query.data && query.data.files.length > 0 && (
        <ul className="files">
          {query.data.files.map((file) => (
            <li key={file.id}>
              <span aria-hidden="true" className="file-kind">{KINDS[file.mime] ?? '?'}</span>
              <div className="grow file-id">
                <b className="any">{file.name}</b>
                <span className="mut small">{fileSize(file.size, locale)} · {t('data.sources.added', { date: formatDate(file.createdAt, 'short') })}</span>
              </div>
              <span className={`chip ${file.readAt ? 'plain' : 'tint'}`}>
                {file.readAt ? t('data.sources.read', { date: formatDate(file.readAt, 'short') }) : t('data.sources.unread')}
              </span>
              <button aria-label={t('data.sources.deleteOf', { name: file.name })} className="ib" onClick={() => { remove.reset(); setTarget(file) }} type="button"><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {target && (
        <DataDialog
          danger
          error={remove.isError ? errorMessage(remove.error, t) : ''}
          onClose={() => setTarget(null)}
          onSubmit={() => remove.mutate(target.id)}
          pending={remove.isPending}
          submitLabel={t('common.delete')}
          title={t('data.sources.confirmDelete')}
        >
          <p className="any">{target.name}</p>
        </DataDialog>
      )}
    </section>
  )
}
