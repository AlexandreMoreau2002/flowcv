import { Link } from 'react-router'
import type { CvSummary } from '../../lib/types'
import { CvPreview } from '../../components/CvPreview'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

export function CvCard({ cv }: { cv: CvSummary }) {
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
        <span className="mono">r1</span> · Créé le {dateFormat.format(new Date(cv.createdAt))}
      </p>
      <div className="row">
        <Link className="btn sm" to={`/cv/${cv.id}`}>Ouvrir</Link>
      </div>
    </article>
  )
}
