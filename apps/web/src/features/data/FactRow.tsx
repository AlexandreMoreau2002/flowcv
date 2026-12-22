import type { DataFact } from '@flowcv/cv'
import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n/I18nProvider'

type Props = { fact: DataFact; busy: boolean; onConfirm: () => void; onRemove: () => void; onEdit: () => void; onDelete: () => void }

const isUrl = (ref: string | undefined) => /^https?:\/\//i.test(ref ?? '')

export function FactRow({ fact, busy, onConfirm, onRemove, onEdit, onDelete }: Props) {
  const { t } = useI18n()
  const toVerify = fact.status === 'to_verify'

  return (
    <li className={`fact ${toVerify ? 'check' : ''}`}>
      <span className="fact-type">{t(`data.factType.${fact.type}`)}</span>
      <div className="fact-body">
        <p className="any">{fact.text}</p>
        <div className="fact-sources">
          {fact.sources.map((source, index) => {
            const label = `${t(`data.sourceType.${source.type}`)} · ${source.label}`
            return isUrl(source.ref)
              ? <a className="src" href={source.ref} key={index} rel="noreferrer" target="_blank">{label}</a>
              : <span className="src" key={index}>{label}</span>
          })}
        </div>
      </div>
      <div className="fact-acts">
        {fact.level !== undefined && <span className="mono">{t('data.level', { level: fact.level })}</span>}
        <span className={`chip ${toVerify ? 'tint' : 'plain'}`}>{t(`data.status.${fact.status}`)}</span>
        {toVerify ? (
          <>
            <button aria-label={t('data.fact.confirmOf', { text: fact.text })} className="btn sm dark" disabled={busy} onClick={onConfirm} type="button">{t('data.fact.confirm')}</button>
            <button aria-label={t('data.fact.removeOf', { text: fact.text })} className="btn sm ghost remove" disabled={busy} onClick={onRemove} type="button">{t('data.fact.remove')}</button>
          </>
        ) : (
          <>
            <button aria-label={t('data.fact.editOf', { text: fact.text })} className="ib" disabled={busy} onClick={onEdit} type="button"><Icon name="edit" size={16} /></button>
            <button aria-label={t('data.fact.deleteOf', { text: fact.text })} className="ib" disabled={busy} onClick={onDelete} type="button"><Icon name="trash" size={16} /></button>
          </>
        )}
      </div>
    </li>
  )
}
