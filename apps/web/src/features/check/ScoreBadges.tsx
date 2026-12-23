import type { Scores } from '../../lib/types'
import { useI18n } from '../../i18n/I18nProvider'

type Props = { scores: Scores; onOpen?: () => void }

export function ScoreBadges({ scores, onOpen }: Props) {
  const { t } = useI18n()
  const badges = [
    { key: 'readability', score: scores.readability, label: t('check.readability'), name: t('check.readabilityOf', { score: scores.readability }) },
    ...(scores.match === null ? [] : [{ key: 'match', score: scores.match, label: t('check.match'), name: t('check.matchOf', { score: scores.match }) }])
  ]
  return (
    <div className="scores">
      {badges.map(({ key, score, label, name }) => {
        const content = <><span aria-hidden="true" className={`score-dot ${key}`}>{score}</span><span aria-hidden="true" className="score-label">{label}</span></>
        return onOpen
          ? <button aria-label={name} className="score" key={key} onClick={onOpen} type="button">{content}</button>
          : <span aria-label={name} className="score" key={key} role="img">{content}</span>
      })}
    </div>
  )
}
