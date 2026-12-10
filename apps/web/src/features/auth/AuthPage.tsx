import { useRef, useState } from 'react'
import { api, ApiError, NetworkError } from '../../lib/api'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PasswordStrength } from '../../components/PasswordStrength'

type AuthMode = 'login' | 'signup'

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    setError('')
    try {
      await api(isSignup ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })
      const suite = searchParams.get('suite')
      const destination = suite?.startsWith('/') && !suite.startsWith('//') ? suite : '/bibliotheque'
      navigate(destination)
    } catch (reason) {
      if (reason instanceof ApiError) setError(reason.message)
      else if (reason instanceof NetworkError) setError('Le serveur ne répond pas')
      else setError('Une erreur est survenue')
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return (
    <main className="login">
      <section className="lpic">
        <div>
          <h1>Un CV de base,<br />une variante par offre.</h1>
          <p className="mut">
            L’agent prépare la variante depuis ta session cloud, tu relis l’aperçu et tu récupères
            le PDF exact, même des semaines plus tard.
          </p>
        </div>
        <div className="login-sheets" aria-hidden="true"><i /><i /><i /></div>
      </section>
      <section className="lform">
        <form onSubmit={submit}>
          <h2>{isSignup ? 'Créer un compte' : 'Connexion'}</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="f">
            <label htmlFor="email">Adresse e-mail</label>
            <input
              className="in"
              id="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div className="f">
            <label htmlFor="password">Mot de passe</label>
            <div className="password-field">
              <input
                aria-describedby={isSignup ? 'password-strength' : undefined}
                className="in"
                id="password"
                minLength={isSignup ? 5 : undefined}
                onChange={(event) => setPassword(event.target.value)}
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={showPassword}
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                type="button"
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>
            {isSignup && <PasswordStrength password={password} />}
          </div>
          <button className="btn pri submit" disabled={pending} type="submit">
            {isSignup ? 'Créer mon compte' : 'Se connecter'}
          </button>
          <div className="auth-links">
            {!isSignup && <Link to="/mot-de-passe-oublie">Mot de passe oublié</Link>}
            {isSignup
              ? <Link to="/connexion">Se connecter</Link>
              : <Link to="/inscription">Créer un compte</Link>}
          </div>
        </form>
      </section>
    </main>
  )
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
        {off ? (
          <>
            <path d="M3 3l18 18" />
            <path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
          </>
        ) : (
          <>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
      </g>
    </svg>
  )
}
