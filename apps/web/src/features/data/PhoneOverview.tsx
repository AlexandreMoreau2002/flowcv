import { Link } from 'react-router'
import type { DataState } from './api'
import { useDataBusy } from './useData'
import { DATA_SECTIONS } from '@flowcv/cv'
import { toVerifyCount } from './SectionNav'
import { Icon } from '../../components/Icon'
import { useDataAction } from './useDataAction'
import { useI18n } from '../../i18n/I18nProvider'
import { REVIEW_SLUG, sectionPath } from './sections'

// Accueil de la Data sur téléphone : ce qui attend une réponse, puis les rubriques.
export function PhoneOverview({ state }: { state: DataState }) {
  const { t } = useI18n()
  const act = useDataAction()
  const busy = useDataBusy()
  const { entries } = state.data.document
  const toVerify = toVerifyCount(state)
  const entry = entries.find((candidate) => candidate.facts.some((fact) => fact.status === 'to_verify'))
  const fact = entry?.facts.find((candidate) => candidate.status === 'to_verify')
  const chevron = <span className="mut"><Icon name="back" size={16} /></span>

  return (
    <div className="data-phone">
      <h1>{t('data.title')}</h1>
      {toVerify > 0 && (
        <Link className="data-review-link" to={`/data/${REVIEW_SLUG}`}>
          <span className="grow">{t('data.phone.toVerify', { count: toVerify })}</span>
          <span>{t('data.phone.see')}</span>
        </Link>
      )}
      {entry && fact && (
        <section aria-label={t('data.status.to_verify')} className="data-list first-check">
          <div>
            <span className="fact-type any">{t('data.status.to_verify')} · {entry.fields.org || entry.fields.title || t(`data.sections.${entry.section}`)}</span>
            <b className="any">{fact.text}</b>
            <span className="mut small any">{fact.sources.map((source) => `${t(`data.sourceType.${source.type}`)} · ${source.label}`).join(', ')}</span>
          </div>
          <div className="first-check-acts">
            <button aria-label={t('data.fact.confirmOf', { text: fact.text })} className="btn dark" disabled={busy} onClick={() => act({ op: 'confirm_fact', entryId: entry.id, factId: fact.id }, t('data.toast.factConfirmed'))} type="button">{t('data.fact.confirm')}</button>
            <button aria-label={t('data.fact.removeOf', { text: fact.text })} className="btn remove" disabled={busy} onClick={() => act({ op: 'remove_fact', entryId: entry.id, factId: fact.id }, t('data.toast.factRemoved'))} type="button">{t('data.fact.remove')}</button>
          </div>
        </section>
      )}
      <nav aria-label={t('data.nav.label')} className="data-list data-rows">
        <Link to="/data/informations"><span className="grow">{t('data.nav.informations')}</span>{chevron}</Link>
        {DATA_SECTIONS.map((section) => (
          <Link key={section} to={sectionPath(section)}>
            <span className="grow">{t(`data.sections.${section}`)}</span>
            <span className="mut">{entries.filter((candidate) => candidate.section === section).length}</span>
            {chevron}
          </Link>
        ))}
        <Link to="/data/informations#sources">
          <span className="grow">{t('data.nav.sources')}</span>
          <span className="mut">{t('data.nav.files', { count: state.sourceCount })}</span>
          {chevron}
        </Link>
        <Link to="/data/historique"><span className="grow">{t('data.nav.history')}</span>{chevron}</Link>
      </nav>
      <Link className="btn pri drop-link" to="/data/informations#sources">{t('data.phone.drop')}</Link>
      <p className="mut small center">{t('data.phone.dropHint')}</p>
    </div>
  )
}
