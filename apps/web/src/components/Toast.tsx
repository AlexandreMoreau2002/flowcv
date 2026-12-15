import { Icon } from './Icon'
import { useI18n } from '../i18n/I18nProvider'
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

type ErrorToast = { id: number; title: string; message: string; retry?: () => void }
type ToastApi = {
  success: (message: string) => void
  error: (toast: Omit<ErrorToast, 'id'>) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const SUCCESS_MS = 3200
const MAX_ERRORS = 3

// Success: the maquette's short pill, polite and self-dismissing.
// Error: DESIGN.md toast, bottom right, stays until closed, three at most.
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<ErrorToast[]>([])
  const timer = useRef(0)
  const nextId = useRef(1)

  const close = useCallback((id: number) => setErrors((list) => list.filter((toast) => toast.id !== id)), [])

  const value = useMemo<ToastApi>(() => ({
    success(message) {
      window.clearTimeout(timer.current)
      setSuccess(message)
      timer.current = window.setTimeout(() => setSuccess(''), SUCCESS_MS)
    },
    error(toast) {
      const id = nextId.current++
      setErrors((list) => [...list, { ...toast, id }].slice(-MAX_ERRORS))
    }
  }), [])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="toast-ok" role="status">{success}</div>
      <div className="toasts">
        {errors.map((toast) => (
          <div className="toast-err" key={toast.id} role="alert">
            <span className="toast-icon"><Icon name="circleAlert" size={20} /></span>
            <div className="grow">
              <b>{toast.title}</b>
              <p>{toast.message}</p>
              <div className="toast-acts">
                {toast.retry && (
                  <button
                    className="btn sm"
                    onClick={() => {
                      close(toast.id)
                      toast.retry?.()
                    }}
                    type="button"
                  >
                    {t('common.retry')}
                  </button>
                )}
                <button className="btn sm ghost" onClick={() => close(toast.id)} type="button">{t('common.close')}</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const toast = useContext(ToastContext)
  if (!toast) throw new Error('useToast must be used inside ToastProvider')
  return toast
}
