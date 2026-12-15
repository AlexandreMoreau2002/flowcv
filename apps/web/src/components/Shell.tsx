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
          <NavLink className={({ isActive }) => (isActive ? 'on' : undefined)} to="/compte">{t('nav.account')}</NavLink>
        </nav>
        <span className="grow" />
        <span className="top-user">{user.name ?? user.email}</span>
        <button className="btn ghost logout" onClick={logout} type="button">
          <LogoutIcon />
          {t('nav.logout')}
        </button>
      </header>
      {children}
    </>
  )
}
