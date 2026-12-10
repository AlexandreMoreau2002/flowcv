import { api } from '../lib/api'
import { Link, useNavigate } from 'react-router'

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

export function Shell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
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
          <Link className="on" to="/bibliotheque">Bibliothèque</Link>
          <Link to="/compte">Compte</Link>
        </nav>
        <span className="grow" />
        <button className="btn ghost logout" onClick={logout} type="button">
          <LogoutIcon />
          Se déconnecter
        </button>
      </header>
      {children}
    </>
  )
}
