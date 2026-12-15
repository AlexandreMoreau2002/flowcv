import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { Link, useSearchParams } from 'react-router'
import { api } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { PasswordStrength } from '../../components/PasswordStrength'

export function ResetPasswordPage() {
  const { t } = useI18n()
  const [params] = useSearchParams()
  const token = params.get('jeton') ?? ''
  const [password, setPassword] = useState('')
  const [error, setError] = useState(token ? '' : t('errors.invalidResetLink'))
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      await api('/api/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ token, password }) })
      setDone(true)
    } catch (reason) {
      setError(errorMessage(reason, t))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="login">
      <section className="lpic">
        <div>
          <h1>{t('auth.reset.pitchTitle')}<br />{t('auth.reset.pitchTitleEnd')}</h1>
          <p className="mut">{t('auth.reset.pitchBody')}</p>
        </div>
        <div aria-hidden="true" className="login-sheets"><i /><i /><i /></div>
      </section>
      <section className="lform">
        <form onSubmit={submit}>
          <h2>{t('auth.reset.title')}</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          {done ? (
            <div className="form-success" role="status">
              <p>{t('auth.reset.done')}</p>
              <Link className="btn pri" to="/connexion">{t('auth.signup.loginLink')}</Link>
            </div>
          ) : (
            <>
              <div className="f">
                <label htmlFor="reset-password">{t('auth.reset.title')}</label>
                <input aria-describedby="password-strength" className="in" id="reset-password" minLength={5} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
                <PasswordStrength password={password} />
              </div>
              <button className="btn pri submit" disabled={pending || !token} type="submit">{pending ? t('auth.reset.pending') : t('auth.reset.submit')}</button>
            </>
          )}
          <div className="auth-links">
            {error && !done && <Link to="/mot-de-passe-oublie">{t('auth.reset.newLink')}</Link>}
            <Link to="/connexion">{t('auth.backToLogin')}</Link>
          </div>
        </form>
      </section>
    </main>
  )
}
