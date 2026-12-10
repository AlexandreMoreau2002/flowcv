import { useState } from 'react'
import { Link } from 'react-router'
import { api, ApiError, NetworkError } from '../../lib/api'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const result = await api<{ message: string }>('/api/auth/password-reset', { method: 'POST', body: JSON.stringify({ email }) })
      setMessage(result.message)
    } catch (reason) {
      if (reason instanceof ApiError || reason instanceof NetworkError) setError(reason.message)
      else setError('Une erreur est survenue')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="login">
      <section className="lpic">
        <div>
          <h1>Retrouve ton accès,<br />reprends ton élan.</h1>
          <p className="mut">Le lien de réinitialisation s’affiche dans la console du serveur local.</p>
        </div>
        <div aria-hidden="true" className="login-sheets"><i /><i /><i /></div>
      </section>
      <section className="lform">
        <form onSubmit={submit}>
          <h2>Mot de passe oublié</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          {message ? (
            <div className="form-success" role="status">
              <p>{message}</p>
              <p className="mut">Si ton compte existe, ouvre le lien affiché par le serveur.</p>
            </div>
          ) : (
            <>
              <p className="mut">Saisis ton adresse e-mail pour recevoir un lien de réinitialisation.</p>
              <div className="f">
                <label htmlFor="reset-email">Adresse e-mail</label>
                <input className="in" id="reset-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
              </div>
              <button className="btn pri submit" disabled={pending} type="submit">{pending ? 'Demande en cours…' : 'Demander un lien'}</button>
            </>
          )}
          <div className="auth-links"><Link to="/connexion">Retour à la connexion</Link></div>
        </form>
      </section>
    </main>
  )
}
