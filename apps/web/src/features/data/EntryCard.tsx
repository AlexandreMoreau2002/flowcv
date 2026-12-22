import { FactRow } from './FactRow'
import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n/I18nProvider'
import type { DataEntry, DataFact } from '@flowcv/cv'

type Props = {
  entry: DataEntry
  open: boolean
  busy: boolean
  // Vue « À vérifier » : seuls les faits concernés sont listés, avec la rubrique en tête.
  review: boolean
  onToggle: () => void
  onEdit: () => void
  onVerify: () => void
  onDelete: () => void
  onAddFact: () => void
  onConfirmFact: (fact: DataFact) => void
  onRemoveFact: (fact: DataFact) => void
  onEditFact: (fact: DataFact) => void
  onDeleteFact: (fact: DataFact) => void
}

export function EntryCard({ entry, open, busy, review, onToggle, onEdit, onVerify, onDelete, onAddFact, onConfirmFact, onRemoveFact, onEditFact, onDeleteFact }: Props) {
  const { formatDate, t } = useI18n()
  const { title, org, location, start, end, url, description } = entry.fields
  const name = title || t('data.untitled')
  const period = start && end ? t('data.period', { start, end }) : start || end
  const meta = [org, location, period].filter(Boolean).join(' · ')
  const toVerify = entry.facts.filter((fact) => fact.status === 'to_verify').length
  const verified = entry.lastVerifiedAt ? t('data.entry.verified', { date: formatDate(entry.lastVerifiedAt, 'short') }) : t('data.entry.neverVerified')
  const facts = review ? entry.facts.filter((fact) => fact.status === 'to_verify') : entry.facts
  const bodyId = `body-${entry.id}`

  return (
    <article aria-label={name} className="entry">
      <div className="entry-head">
        <div className="grow entry-id">
          {review && <span className="fact-type">{t(`data.sections.${entry.section}`)}</span>}
          <h3>
            <button aria-controls={bodyId} aria-expanded={open} className="entry-toggle" onClick={onToggle} type="button">
              <span className="any">{name}</span>
              <Icon name={open ? 'up' : 'down'} size={16} />
            </button>
          </h3>
          {meta && <span className="mut any">{meta}</span>}
          <span className="mut small">
            {verified} · {t('data.entry.facts', { count: entry.facts.length })}{toVerify > 0 && `, ${t('data.entry.toVerify', { count: toVerify })}`}
          </span>
        </div>
        <div className="entry-acts">
          <button aria-label={t('data.entry.editOf', { name })} className="btn sm" disabled={busy} onClick={onEdit} type="button">{t('data.entry.edit')}</button>
          <button aria-label={t('data.entry.verifyOf', { name })} className="btn sm" disabled={busy} onClick={onVerify} type="button">{t('data.entry.verify')}</button>
          <button aria-label={t('data.entry.deleteOf', { name })} className="ib" disabled={busy} onClick={onDelete} type="button"><Icon name="trash" size={16} /></button>
        </div>
      </div>
      <div hidden={!open} id={bodyId}>
        {(description || url) && (
          <div className="entry-about">
            {description && <p className="pre any">{description}</p>}
            {url && (/^https?:\/\//i.test(url) ? <a className="any" href={url} rel="noreferrer" target="_blank">{url}</a> : <span className="mut any">{url}</span>)}
          </div>
        )}
        <ul className="facts">
          {facts.map((fact) => (
            <FactRow
              busy={busy}
              fact={fact}
              key={fact.id}
              onConfirm={() => onConfirmFact(fact)}
              onDelete={() => onDeleteFact(fact)}
              onEdit={() => onEditFact(fact)}
              onRemove={() => onRemoveFact(fact)}
            />
          ))}
        </ul>
        <div className="entry-foot">
          <button aria-label={t('data.entry.addFactTo', { name })} className="btn sm" disabled={busy} onClick={onAddFact} type="button"><Icon name="plus" size={16} /> {t('data.entry.addFact')}</button>
        </div>
      </div>
    </article>
  )
}
