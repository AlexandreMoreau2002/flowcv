import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import { useQuery } from '@tanstack/react-query'
import { authorName } from '../../lib/format'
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
    <Modal onClose={onClose} title="Télécharger le PDF">
      <div className="exhd">
        <span className="av ag"><Icon name="doc" /></span>
        <div>
          <b className="any">{file ? breakableFileName(file.fileName) : 'Génération du PDF…'}</b>
          <div className="mut small">Révision {revision.number} · {authorName(revision, t)} · {formatDate(revision.createdAt, 'short')}</div>
        </div>
      </div>

      {unsaved && onSaveFirst && (
        <div className="banner" role="alert">
          <Icon name="alert" size={20} />
          <p>Tes modifications non enregistrées ne sont pas dans ce PDF.</p>
          <button className="btn sm dark" disabled={saving} onClick={onSaveFirst} type="button">Enregistrer d’abord</button>
        </div>
      )}

      {exported.isPending && <p aria-live="polite" className="mut small">Génération sur le serveur…</p>}
      {exported.isError && (
        <div className="banner" role="alert">
          <Icon name="alert" size={20} />
          <p>Le PDF n’a pas pu être généré. {exported.error.message}</p>
          <button className="btn sm" onClick={() => void exported.refetch()} type="button">Réessayer</button>
        </div>
      )}

      {file && (
        <>
          <span className={`chip start ${file.pageCount > 1 ? 'warn' : 'plain'}`} role="status">
            {file.pageCount > 1 ? <><Icon name="alert" size={13} /> Déborde sur {file.pageCount} pages</> : fmt ? `${fmt} · 1 page` : '1 page'}
          </span>
          <p className="mut small">Généré sur le serveur à partir de cette révision : texte sélectionnable, polices intégrées. Le même fichier reste disponible même si le modèle évolue.</p>
          <details className="exd">
            <summary>Texte extrait du PDF</summary>
            <pre className="ext" aria-label="Texte extrait du PDF">{file.text.trim() || 'Aucun texte : le CV est vide.'}</pre>
          </details>
          <p className="mono small mut any">SHA-256 {file.sha256.slice(0, 16)}…</p>
        </>
      )}

      <div className="acts">
        <button className="btn" onClick={onClose} type="button">Fermer</button>
        {file
          ? <a className="btn pri" download={file.fileName} href={href}><Icon name="dl" size={16} /> Télécharger</a>
          : <button className="btn pri" disabled type="button"><Icon name="dl" size={16} /> Télécharger</button>}
      </div>
    </Modal>
  )
}

function breakableFileName(fileName: string) {
  return fileName.split('_').flatMap((part, index) => index === 0 ? [part] : [<wbr key={index} />, `_${part}`])
}
