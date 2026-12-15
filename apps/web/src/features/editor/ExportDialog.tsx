import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import { useQuery } from '@tanstack/react-query'
import { authorName } from '../../lib/format'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import type { CvExport, RevisionSummary } from '../../lib/types'

type Props = {
  cvId: string
  revision: RevisionSummary
  fmt?: string
  unsaved?: boolean
  saving?: boolean
  onSaveFirst?: () => void
  onClose: () => void
}

// The first export of a revision is frozen on the server; reopening the dialog returns the same file.
export function ExportDialog({ cvId, revision, fmt, unsaved = false, saving = false, onSaveFirst, onClose }: Props) {
  const { formatDate, t } = useI18n()
  const exported = useQuery({
    queryKey: ['export', revision.id],
    queryFn: () => api<{ export: CvExport }>(`/api/cvs/${cvId}/revisions/${revision.id}/export`, { method: 'POST' }),
    staleTime: Infinity
  })
  const file = exported.data?.export
  const href = `/api/cvs/${cvId}/revisions/${revision.id}/pdf`

  return (
    <Modal onClose={onClose} title={t('editor.export.title')}>
      <div className="exhd">
        <span className="av ag"><Icon name="doc" /></span>
        <div>
          <b className="any">{file ? breakableFileName(file.fileName) : t('editor.export.generatingTitle')}</b>
          <div className="mut small">{t('editor.export.revision', { number: revision.number })} · {authorName(revision, t)} · {formatDate(revision.createdAt, 'short')}</div>
        </div>
      </div>

      {unsaved && onSaveFirst && (
        <div className="banner" role="alert">
          <Icon name="alert" size={20} />
          <p>{t('editor.export.unsavedWarning')}</p>
          <button className="btn sm dark" disabled={saving} onClick={onSaveFirst} type="button">{t('editor.export.saveFirst')}</button>
        </div>
      )}

      {exported.isPending && <p aria-live="polite" className="mut small">{t('editor.export.generating')}</p>}
      {exported.isError && (
        <div className="banner" role="alert">
          <Icon name="alert" size={20} />
          <p>{t('editor.export.failed', { reason: errorMessage(exported.error, t) })}</p>
          <button className="btn sm" onClick={() => void exported.refetch()} type="button">{t('common.retry')}</button>
        </div>
      )}

      {file && (
        <>
          <span className={`chip start ${file.pageCount > 1 ? 'warn' : 'plain'}`} role="status">
            {file.pageCount > 1 ? <><Icon name="alert" size={13} /> {t('editor.overflow', { count: file.pageCount })}</> : fmt ? t('editor.onePage', { format: fmt }) : t('editor.export.onePage')}
          </span>
          <p className="mut small">{t('editor.export.note')}</p>
          <details className="exd">
            <summary>{t('editor.export.extracted')}</summary>
            <pre className="ext" aria-label={t('editor.export.extracted')}>{file.text.trim() || t('editor.export.empty')}</pre>
          </details>
          <p className="mono small mut any">SHA-256 {file.sha256.slice(0, 16)}…</p>
        </>
      )}

      <div className="acts">
        <button className="btn" onClick={onClose} type="button">{t('common.close')}</button>
        {file
          ? <a className="btn pri" download={file.fileName} href={href}><Icon name="dl" size={16} /> {t('editor.export.download')}</a>
          : <button className="btn pri" disabled type="button"><Icon name="dl" size={16} /> {t('editor.export.download')}</button>}
      </div>
    </Modal>
  )
}

function breakableFileName(fileName: string) {
  return fileName.split('_').flatMap((part, index) => index === 0 ? [part] : [<wbr key={index} />, `_${part}`])
}
