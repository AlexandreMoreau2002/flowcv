import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import type { RevisionCheck } from '../../lib/types'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReadabilityCheck, RequirementMatch } from '@flowcv/cv'

type Props = {
  query: UseQueryResult<RevisionCheck>
  unsaved?: boolean
  withText?: boolean
  onEditRequirements?: () => void
}

function ScoreHeading({ title, score }: { title: string; score: number }) {
  const { t } = useI18n()
  return <div className="score-head"><h3 className="grow">{title}</h3><b>{score}</b><span className="mut small">{t('check.outOf')}</span></div>
}

function ReadabilityRow({ check }: { check: ReadabilityCheck }) {
  const { t } = useI18n()
  const failed = check.issues.length > 0
  return (
    <li className={`check-row ${failed ? 'ko' : 'ok'}`}>
      <Icon name={failed ? 'circleAlert' : 'check'} size={18} />
      <div>
        <div className="check-line"><b className="grow">{t(`check.checks.${check.id}`)}</b><span className="mono small">{check.points}/{check.max}</span></div>
        {check.issues.map((issue, index) => (
          <p className="small" key={index}>
            {t(`check.issues.${issue.code}.problem`, { value: issue.value ?? '' })}{' '}
            <span className="mut">{t('check.fix', { fix: t(`check.issues.${issue.code}.fix`) })}</span>
          </p>
        ))}
        {failed && <span className="mut small">{t('check.points', { count: check.max - check.points })}</span>}
      </div>
    </li>
  )
}

function RequirementRow({ item, total }: { item: RequirementMatch; total: number }) {
  const { t } = useI18n()
  const status = item.needed ? item.status : 'notNeeded'
  const reason = item.needed ? item.reason ?? 'covered' : 'notNeeded'
  const fact = item.fact ? [item.fact.text, item.fact.entry].filter(Boolean).join(', ') : ''
  return (
    <li className="check-row">
      <div>
        <div className="check-line">
          <span className="grow any"><b>{item.name}</b> <span className="mut small">· {t(`check.importance.${item.importance}`)}</span></span>
          <span className={`chip st-${status}`}>{t(`check.status.${status}`)}</span>
        </div>
        {item.group && <p className="mut small">{t('check.group', { name: item.group.name, min: item.group.min, total })}</p>}
        <p className="small any">{t(`check.reasons.${reason}`, { fact })}</p>
        {item.needed && item.status === 'toAdd' && item.gain > 0 && <span className="mut small">{t('check.points', { count: item.gain })}</span>}
      </div>
    </li>
  )
}

export function CheckPanel({ query, unsaved = false, withText = false, onEditRequirements }: Props) {
  const { t } = useI18n()
  const [showText, setShowText] = useState(false)

  if (query.isError) {
    return (
      <div className="grp" role="alert">
        <p>{t('check.failed', { reason: errorMessage(query.error, t) })}</p>
        <button className="btn sm start" onClick={() => void query.refetch()} type="button">{t('common.retry')}</button>
      </div>
    )
  }
  if (!query.data) return <p aria-live="polite" className="grp mut">{t('check.running')}</p>

  const { pageCount, lastPageFill, readability, match, text } = query.data
  const groupTotal = (name?: string) => match?.requirements.filter((item) => item.group?.name === name).length ?? 0

  return (
    <>
      {unsaved && <p className="grp small" role="status">{t('check.unsaved')}</p>}
      <div className="check-chips">
        <span className={`chip ${pageCount > 2 ? 'warn' : 'plain'}`}>{t('check.pages', { count: pageCount })}</span>
        <span className="chip plain">{t('check.fill', { percent: lastPageFill })}</span>
      </div>
      {withText && (
        <>
          <button aria-expanded={showText} className="btn sm start" onClick={() => setShowText((value) => !value)} type="button"><Icon name="text" size={16} /> {showText ? t('check.hideText') : t('check.showText')}</button>
          {showText && <pre aria-label={t('check.pdfText')} className="ext check-text">{text.trim() || t('check.emptyText')}</pre>}
        </>
      )}
      <section aria-label={t('check.readability')} className="grp">
        <ScoreHeading score={readability.score} title={t('check.readability')} />
        <p className="mut small">{t('check.readabilityHint')}</p>
        <ul className="check-list">{readability.checks.map((check) => <ReadabilityRow check={check} key={check.id} />)}</ul>
      </section>
      <section aria-label={t('check.matchTitle')} className="grp">
        {match ? <ScoreHeading score={match.score} title={t('check.matchTitle')} /> : <h3>{t('check.matchTitle')}</h3>}
        <p className="mut small">{match ? t('check.matchHint') : t('check.noRequirements')}</p>
        {onEditRequirements && <button className="btn sm start" onClick={onEditRequirements} type="button"><Icon name="edit" size={16} /> {t('check.editRequirements')}</button>}
        {match && <ul className="check-list">{match.requirements.map((item, index) => <RequirementRow item={item} key={index} total={groupTotal(item.group?.name)} />)}</ul>}
      </section>
    </>
  )
}
