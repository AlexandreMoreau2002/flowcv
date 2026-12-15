import { useRef, useState } from 'react'
import { api } from '../../lib/api'
import { useI18n } from '../../i18n/I18nProvider'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { errorMessage } from '../../lib/errors'
import { PasswordStrength } from '../../components/PasswordStrength'

type AuthMode = 'login' | 'signup'

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { t } = useI18n()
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
      setError(errorMessage(reason, t))
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return (
    <main className="login">
      <section className="lpic">
        <div>
          <h1>{t('auth.pitch.title')}<br />{t('auth.pitch.titleEnd')}</h1>
          <p className="mut">{t('auth.pitch.body')}</p>
        </div>
        <div className="login-sheets" aria-hidden="true"><i /><i /><i /></div>
      </section>
      <section className="lform">
        <form onSubmit={submit}>
          <h2>{isSignup ? t('auth.signup.title') : t('auth.login.title')}</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="f">
            <label htmlFor="email">{t('auth.email')}</label>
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
            <label htmlFor="password">{t('auth.password')}</label>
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
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                aria-pressed={showPassword}
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                type="button"
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>
            {isSignup && <PasswordStrength password={password} />}
          </div>
          <button className="btn pri submit" disabled={pending} type="submit">
            {isSignup ? t('auth.signup.submit') : t('auth.login.submit')}
          </button>
          <div className="auth-links">
            {!isSignup && <Link to="/mot-de-passe-oublie">{t('auth.login.forgotLink')}</Link>}
            {isSignup
              ? <Link to="/connexion">{t('auth.signup.loginLink')}</Link>
              : <Link to="/inscription">{t('auth.login.createLink')}</Link>}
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
