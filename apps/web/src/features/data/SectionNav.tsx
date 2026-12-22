import type { DataState } from './api'
import { DATA_SECTIONS } from '@flowcv/cv'
import { NavLink, Link } from 'react-router'
import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n/I18nProvider'
import { REVIEW_SLUG, sectionPath } from './sections'

export function toVerifyCount({ data }: DataState) {
  return data.document.entries.reduce((total, entry) => total + entry.facts.filter((fact) => fact.status === 'to_verify').length, 0)
}

export function SectionNav({ state }: { state: DataState }) {
  const { t } = useI18n()
  const toVerify = toVerifyCount(state)
  const count = (section: string) => state.data.document.entries.filter((entry) => entry.section === section).length
  const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'on' : undefined)

  return (
    <aside className="data-aside">
      <nav aria-label={t('data.nav.label')} className="data-nav">
        <NavLink className={linkClass} to="/data/informations">
          <span className="grow">{t('data.nav.infos')}</span>
          {state.sourceCount > 0 && <span className="mut small">{t('data.nav.files', { count: state.sourceCount })}</span>}
        </NavLink>
        {DATA_SECTIONS.map((section) => (
          <NavLink className={linkClass} key={section} to={sectionPath(section)}>
            <span className="grow">{t(`data.sections.${section}`)}</span>
            <span className="mut">{count(section)}</span>
          </NavLink>
        ))}
      </nav>
      {toVerify > 0 && (
        <NavLink className={({ isActive }) => `data-review-link ${isActive ? 'on' : ''}`} to={`/data/${REVIEW_SLUG}`}>
          {t('data.nav.toVerify', { count: toVerify })}
        </NavLink>
      )}
      <Link className="data-history-link" to="/data/historique"><Icon name="hist" size={16} /> {t('data.nav.history')}</Link>
    </aside>
  )
}

// Retour vers la liste des rubriques, sur téléphone.
export function DataBack() {
  const { t } = useI18n()
  return <Link className="data-back" to="/data"><Icon name="back" size={16} /> {t('data.title')}</Link>
}
