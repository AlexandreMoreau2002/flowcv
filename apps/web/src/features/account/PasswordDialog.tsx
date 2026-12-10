import { useState } from 'react'
import { api } from '../../lib/api'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { useMutation } from '@tanstack/react-query'
import { PasswordStrength } from '../../components/PasswordStrength'

type Props = { onClose: () => void }

export function PasswordDialog({ onClose }: Props) {
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const mutation = useMutation({
    mutationFn: () => api('/api/me/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
    onSuccess() { toast.success('Mot de passe modifié'); onClose() },
    onError(reason) { setError(reason.message) }
  })

  return (
    <Modal onClose={onClose} title="Changer le mot de passe">
      <form className="mod-form" onSubmit={(event) => { event.preventDefault(); setError(''); mutation.mutate() }}>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="f">
          <label htmlFor="current-password">Mot de passe actuel</label>
          <input className="in" id="current-password" onChange={(event) => setCurrentPassword(event.target.value)} required type="password" value={currentPassword} />
        </div>
        <div className="f">
          <label htmlFor="new-password">Nouveau mot de passe</label>
          <input aria-describedby="password-strength" className="in" id="new-password" minLength={5} onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} />
          <PasswordStrength password={newPassword} />
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">Annuler</button>
          <button className="btn pri" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Enregistrement…' : 'Changer le mot de passe'}</button>
        </div>
      </form>
    </Modal>
  )
}
