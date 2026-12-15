import { useState } from 'react'
import { api } from '../../lib/api'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { errorMessage } from '../../lib/errors'
import { useMutation } from '@tanstack/react-query'
import { PasswordStrength } from '../../components/PasswordStrength'

type Props = { onClose: () => void }

export function PasswordDialog({ onClose }: Props) {
  const toast = useToast()
  const { t } = useI18n()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const mutation = useMutation({
    mutationFn: () => api('/api/me/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
    onSuccess() { toast.success(t('account.password.changed')); onClose() },
    onError(reason) { setError(errorMessage(reason, t)) }
  })

  return (
    <Modal onClose={onClose} title={t('account.password.change')}>
      <form className="mod-form" onSubmit={(event) => { event.preventDefault(); setError(''); mutation.mutate() }}>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="f">
          <label htmlFor="current-password">{t('account.password.current')}</label>
          <input className="in" id="current-password" onChange={(event) => setCurrentPassword(event.target.value)} required type="password" value={currentPassword} />
        </div>
        <div className="f">
          <label htmlFor="new-password">{t('account.password.new')}</label>
          <input aria-describedby="password-strength" className="in" id="new-password" minLength={5} onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} />
          <PasswordStrength password={newPassword} />
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
          <button className="btn pri" disabled={mutation.isPending} type="submit">{mutation.isPending ? t('account.password.saving') : t('account.password.change')}</button>
        </div>
      </form>
    </Modal>
  )
}
