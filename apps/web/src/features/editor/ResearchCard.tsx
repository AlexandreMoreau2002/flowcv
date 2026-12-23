import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n/I18nProvider'
import type { ApplicationDetails } from '@flowcv/cv'

export function ResearchCard({ research }: { research: NonNullable<ApplicationDetails['research']> }) {
  const { formatDate, t } = useI18n()
  const { alerts, questions, reviews, sources, summary } = research

  return (
    <>
      <section aria-label={t('editor.offer.research.title')} className="grp">
        <h3>{t('editor.offer.research.title')}</h3>
        <p className="pre">{summary}</p>
        <div className="small">
          <b>{t('editor.offer.research.sources')}</b>
          <ul className="research-list">
            {sources.map((source, index) => <li key={index}>{source.url ? <a href={source.url} rel="noreferrer" target="_blank">{source.label}</a> : source.label}</li>)}
          </ul>
        </div>
      </section>

      <section aria-label={t('editor.offer.research.alerts')} className="grp vigil">
        <h3><Icon name="alert" size={18} /> {t('editor.offer.research.alerts')}</h3>
        {!reviews && <p className="small">{t('editor.offer.research.noReviews')}</p>}
        {reviews && (
          <p className="small">
            {t('editor.offer.research.reviews', { count: reviews.count })}
            {reviews.since && ` ${t('editor.offer.research.since', { since: reviews.since })}`}
            {` ${alerts.length ? t('editor.offer.research.recurring') : t('editor.offer.research.noAlerts')}`}
          </p>
        )}
        {reviews && alerts.map((alert, index) => (
          <div className="vigil-item" key={index}>
            <b>{alert.title}</b>
            <span className="mut small">{t('editor.offer.research.mentions', { mentions: alert.mentions, count: reviews.count, sources: alert.sources.join(', ') })}</span>
          </div>
        ))}
      </section>

      <section aria-label={t('editor.offer.research.questions')} className="grp">
        {questions.length > 0 && (
          <>
            <h3>{t('editor.offer.research.questions')}</h3>
            <ol className="research-list">{questions.map((question, index) => <li key={index}>{question}</li>)}</ol>
          </>
        )}
        <p className="mut small">{t('editor.offer.research.by', { agent: research.by, date: formatDate(research.date, 'medium') })}</p>
      </section>
    </>
  )
}
