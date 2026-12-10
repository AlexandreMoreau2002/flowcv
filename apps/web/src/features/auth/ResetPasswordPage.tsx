import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, ApiError, NetworkError } from '../../lib/api'
import { PasswordStrength } from '../../components/PasswordStrength'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('jeton') ?? ''
  const [password, setPassword] = useState('')
  const [error, setError] = useState(token ? '' : 'Ce lien n’est plus valable. Demande un nouveau lien.')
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
          <h1>Un nouveau mot de passe,<br />et c’est reparti.</h1>
          <p className="mut">Choisis un mot de passe d’au moins cinq caractères pour protéger ton compte.</p>
        </div>
        <div aria-hidden="true" className="login-sheets"><i /><i /><i /></div>
      </section>
      <section className="lform">
        <form onSubmit={submit}>
          <h2>Nouveau mot de passe</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          {done ? (
            <div className="form-success" role="status">
              <p>Ton mot de passe a été réinitialisé.</p>
              <Link className="btn pri" to="/connexion">Se connecter</Link>
            </div>
          ) : (
            <>
              <div className="f">
                <label htmlFor="reset-password">Nouveau mot de passe</label>
                <input aria-describedby="password-strength" className="in" id="reset-password" minLength={5} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
                <PasswordStrength password={password} />
              </div>
              <button className="btn pri submit" disabled={pending || !token} type="submit">{pending ? 'Enregistrement…' : 'Enregistrer le mot de passe'}</button>
            </>
          )}
          <div className="auth-links">
            {error && !done && <Link to="/mot-de-passe-oublie">Demander un nouveau lien</Link>}
            <Link to="/connexion">Retour à la connexion</Link>
          </div>
        </form>
      </section>
    </main>
  )
}
