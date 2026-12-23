import { api } from '../lib/api'
import type { User } from '../lib/types'
import { useI18n } from '../i18n/I18nProvider'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'

function LogoutIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path
        d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CardsIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M4 9h13v11H4zM7 9V5h13v11h-3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}

function LayoutIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M5 4h14v16H5zM5 9h14M14 9v11" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}

function initials(user: User) {
  const source = user.name?.trim() || user.email
  const words = source.split(/[\s@._-]+/).filter(Boolean)
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

export function Shell({ children, user }: { children: React.ReactNode; user: User }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const inLibrary = pathname.startsWith('/bibliotheque') || pathname.startsWith('/cv/')
  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' })
    navigate('/connexion')
  }

  return (
    <>
      <header className="top">
        <Link className="brand" to="/bibliotheque">
          <i />
          flowcv
        </Link>
        <nav className="nav">
          <Link aria-current={inLibrary ? 'page' : undefined} className={inLibrary ? 'on' : undefined} to="/bibliotheque">{t('nav.library')}</Link>
          <NavLink className={({ isActive }) => (isActive ? 'on' : undefined)} to="/data">{t('nav.data')}</NavLink>
          <NavLink className={({ isActive }) => (isActive ? 'on' : undefined)} to="/templates">{t('nav.templates')}</NavLink>
          <NavLink className={({ isActive }) => (isActive ? 'on' : undefined)} to="/compte">{t('nav.account')}</NavLink>
        </nav>
        <span className="grow" />
        <span className="top-user">{user.name ?? user.email}</span>
        <NavLink aria-label={t('nav.data')} className="top-data" to="/data">
          <CardsIcon />
        </NavLink>
        <NavLink aria-label={t('nav.templates')} className="top-data" to="/templates">
          <LayoutIcon />
        </NavLink>
        <Link aria-label={t('nav.myAccount')} className="top-avatar" to="/compte">{initials(user)}</Link>
        <button aria-label={t('nav.logout')} className="btn ghost logout" onClick={logout} type="button">
          <LogoutIcon />
          <span className="logout-label">{t('nav.logout')}</span>
        </button>
      </header>
      {children}
    </>
  )
}
