import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'

export function ForgotPasswordPage() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      await api('/api/auth/password-reset', { method: 'POST', body: JSON.stringify({ email }) })
      setSent(true)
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
          <h1>{t('auth.forgot.pitchTitle')}<br />{t('auth.forgot.pitchTitleEnd')}</h1>
          <p className="mut">{t('auth.forgot.pitchBody')}</p>
        </div>
        <div aria-hidden="true" className="login-sheets"><i /><i /><i /></div>
      </section>
      <section className="lform">
        <form onSubmit={submit}>
          <h2>{t('auth.forgot.title')}</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          {sent ? (
            <div className="form-success" role="status">
              <p>{t('auth.forgot.sent')}</p>
              <p className="mut">{t('auth.forgot.sentHint')}</p>
            </div>
          ) : (
            <>
              <p className="mut">{t('auth.forgot.intro')}</p>
              <div className="f">
                <label htmlFor="reset-email">{t('auth.email')}</label>
                <input className="in" id="reset-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
              </div>
              <button className="btn pri submit" disabled={pending} type="submit">{pending ? t('auth.forgot.pending') : t('auth.forgot.submit')}</button>
            </>
          )}
          <div className="auth-links"><Link to="/connexion">{t('auth.backToLogin')}</Link></div>
        </form>
      </section>
    </main>
  )
}
