import { checkQuery } from './useRevisionCheck'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import { useQueries } from '@tanstack/react-query'

type Props = { cvId: string; before: string; after: string }

export function ScoreCompare({ cvId, before, after }: Props) {
  const { t } = useI18n()
  const queries = useQueries({ queries: [before, after].map((revisionId) => checkQuery(cvId, revisionId)) })
  const [a, b] = queries.map((query) => query.data)
  const failure = queries.find((query) => query.isError)?.error

  const content = () => {
    if (failure) return <p role="alert">{t('check.failed', { reason: errorMessage(failure, t) })}</p>
    if (!a || !b) return <p aria-live="polite" className="mut">{t('check.running')}</p>
    const row = (key: string, name: string, from: string | number, to: string | number) => ({ key, name, from, to })
    const scores = [
      row('readability', t('check.readability'), a.readability.score, b.readability.score),
      ...(a.match || b.match ? [row('match', t('check.match'), a.match?.score ?? t('check.compare.none'), b.match?.score ?? t('check.compare.none'))] : [])
    ]
    // Même offre des deux côtés : les listes ont le même ordre.
    const changes = [
      ...a.readability.checks.map((check, index) => row(check.id, t(`check.checks.${check.id}`), `${check.points}/${check.max}`, `${b.readability.checks[index]?.points}/${check.max}`)),
      ...(a.match?.requirements ?? []).flatMap((item, index) => {
        const next = b.match?.requirements[index]
        return next ? [row(`requirement-${index}`, item.name, t(`check.status.${item.status}`), t(`check.status.${next.status}`))] : []
      })
    ].filter(({ from, to }) => from !== to)
    return (
      <>
        {[...scores, ...changes].map(({ key, name, from, to }) => (
          <div className="li" key={key}><span className="grow any">{name}</span><span className="mono">{from} → {to}</span></div>
        ))}
        {changes.length === 0 && <p className="mut">{t('check.compare.same')}</p>}
        {(a.match || b.match) && <p className="mut small">{t('check.compare.hint')}</p>}
      </>
    )
  }

  return <section aria-label={t('check.compare.title')} className="card cmpl"><h3>{t('check.compare.title')}</h3>{content()}</section>
}
