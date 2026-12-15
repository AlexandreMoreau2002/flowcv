import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { CvSummary } from '../../lib/types'
import { useI18n } from '../../i18n/I18nProvider'
import { CvPreview } from '../../components/CvPreview'
import { authorName } from '../../lib/format'

export type CardAction = 'duplicate' | 'rename' | 'delete'

type Props = { cv: CvSummary; onAction: (action: CardAction, cv: CvSummary) => void }

export function CvCard({ cv, onAction }: Props) {
  const { formatDate, t } = useI18n()
  const { revision, application } = cv
  return (
    <article className="cvc">
      <Link aria-label={`Ouvrir ${cv.title}`} className="thumb" to={`/cv/${cv.id}`}>
        <CvPreview clip document={cv.document} />
      </Link>
      <div className="row">
        {cv.kind === 'base'
          ? <span className="chip">CV de base</span>
          : <span className="chip plain">Variante</span>}
      </div>
      <h3>{cv.title}</h3>
      <p className="mut meta">
        <span className="mono">r{revision.number}</span> · {authorName(revision, t)} · {formatDate(revision.createdAt, 'short')}
      </p>
      {cv.kind === 'variant' && (
        <p className="mut meta offer-line">
          {application ? `Offre · ${[application.role, application.company].filter(Boolean).join(' · ') || 'texte collé'}` : 'Aucune offre'}
        </p>
      )}
      <div className="row">
        <Link className="btn sm" to={`/cv/${cv.id}`}>Ouvrir</Link>
        <span className="grow" />
        <button aria-label={`Dupliquer ${cv.title}`} className="ib" onClick={() => onAction('duplicate', cv)} title="Dupliquer" type="button">
          <Icon name="copy" />
        </button>
        <button aria-label={`Renommer ${cv.title}`} className="ib" onClick={() => onAction('rename', cv)} title="Renommer" type="button">
          <Icon name="edit" />
        </button>
        <button aria-label={`Supprimer ${cv.title}`} className="ib" onClick={() => onAction('delete', cv)} title="Supprimer" type="button">
          <Icon name="trash" />
        </button>
      </div>
    </article>
  )
}
