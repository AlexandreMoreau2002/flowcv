import { Modal } from '../../components/Modal'
import { useI18n } from '../../i18n/I18nProvider'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

type Props = {
  title: string
  submitLabel: string
  error: string
  pending: boolean
  danger?: boolean
  onClose: () => void
  onSubmit: () => void
  children: React.ReactNode
}

export function DataDialog({ title, submitLabel, error, pending, danger, onClose, onSubmit, children }: Props) {
  const { t } = useI18n()
  const alert = useRef<HTMLParagraphElement>(null)
  // Référence stable pour la fenêtre, qui redonne le focus quand onClose change. Pas de fermeture pendant l'envoi.
  const latest = useRef({ onClose, pending })
  useLayoutEffect(() => {
    latest.current = { onClose, pending }
  })
  const close = useCallback(() => {
    if (!latest.current.pending) latest.current.onClose()
  }, [])
  // Le bouton désactivé pendant l'envoi a perdu le focus : on le ramène dans la fenêtre, sur l'erreur.
  useEffect(() => {
    if (error) alert.current?.focus()
  }, [error])
  return (
    <Modal onClose={close} title={title}>
      <form className="mod-form" onSubmit={(event) => { event.preventDefault(); onSubmit() }}>
        {children}
        {error && <p className="form-error" ref={alert} role="alert" tabIndex={-1}>{error}</p>}
        <div className="acts">
          <button className="btn" disabled={pending} onClick={close} type="button">{t('common.cancel')}</button>
          <button className={`btn ${danger ? 'danger' : 'pri'}`} disabled={pending} type="submit">{submitLabel}</button>
        </div>
      </form>
    </Modal>
  )
}
