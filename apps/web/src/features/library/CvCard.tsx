import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { CvSummary } from '../../lib/types'
import { isNotAdapted } from '../../lib/cvStatus'
import { useI18n } from '../../i18n/I18nProvider'
import { CvPreview } from '../../components/CvPreview'

export type CardAction = 'duplicate' | 'rename' | 'delete'

type Props = { cv: CvSummary; onAction: (action: CardAction, cv: CvSummary) => void }

export function CvCard({ cv, onAction }: Props) {
  const { formatDate, t } = useI18n()
  const { revision, application } = cv
  return (
    <article className="cvc">
      <Link aria-label={t('library.card.openCv', { title: cv.title })} className="thumb" to={`/cv/${cv.id}`}>
        <CvPreview clip document={cv.document} />
      </Link>
      <div className="row">
        {cv.kind === 'base'
          ? <span className="chip">{t('library.card.base')}</span>
          : <span className="chip plain">{t('library.card.variant')}</span>}
        {isNotAdapted(cv) && <span className="chip warn">{t('library.card.notAdapted')}</span>}
      </div>
      <h3>{cv.title}</h3>
      <p className="mut meta">{formatDate(revision.createdAt, 'short')}</p>
      {cv.kind === 'variant' && (
        <p className="mut meta offer-line">
          {application
            ? t('library.card.offer', { detail: [application.role, application.company].filter(Boolean).join(' · ') || t('library.card.pastedText') })
            : t('library.card.noOffer')}
        </p>
      )}
      <div className="row">
        <Link className="btn sm" to={`/cv/${cv.id}`}>{t('library.card.open')}</Link>
        <span className="grow" />
        <button aria-label={t('library.card.duplicateCv', { title: cv.title })} className="ib" onClick={() => onAction('duplicate', cv)} title={t('library.card.duplicate')} type="button">
          <Icon name="copy" />
        </button>
        <button aria-label={t('library.card.renameCv', { title: cv.title })} className="ib" onClick={() => onAction('rename', cv)} title={t('library.card.rename')} type="button">
          <Icon name="edit" />
        </button>
        <button aria-label={t('library.card.deleteCv', { title: cv.title })} className="ib" onClick={() => onAction('delete', cv)} title={t('library.card.delete')} type="button">
          <Icon name="trash" />
        </button>
      </div>
    </article>
  )
}
