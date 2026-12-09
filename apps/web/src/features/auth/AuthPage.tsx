import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, ApiError, NetworkError } from '../../lib/api'
import { PasswordStrength } from '../../components/PasswordStrength'

type AuthMode = 'login' | 'signup'

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()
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
      navigate('/bibliotheque')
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
                aria-pressed={showPassword}
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                type="button"
              >
                {showPassword ? 'Masquer' : 'Afficher'}
              </button>
            </div>
            {isSignup && <PasswordStrength password={password} />}
          </div>
          <button className="btn pri submit" disabled={pending} type="submit">
            {isSignup ? 'Créer mon compte' : 'Se connecter'}
          </button>
          <div className="auth-links">
            {!isSignup && <a href="#connexion">Mot de passe oublié</a>}
            {isSignup
              ? <Link to="/connexion">Se connecter</Link>
              : <Link to="/inscription">Créer un compte</Link>}
          </div>
        </form>
      </section>
    </main>
  )
}
