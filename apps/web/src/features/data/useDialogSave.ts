import { ApiError } from '../../lib/api'
import type { DataOperation } from './api'
import { errorMessage } from '../../lib/errors'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { useBatch, useDataChanges } from './useData'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'

// Enregistrement depuis une fenêtre : elle ne se ferme qu'après un succès,
// une erreur ou un conflit laisse la saisie en place.
export function useDialogSave(onClose: () => void) {
  const { t } = useI18n()
  const toast = useToast()
  const changes = useDataChanges()
  const { batchOf, settle } = useBatch()
  const [error, setError] = useState('')
  const sending = useRef(false)
  const closeRef = useRef(onClose)
  useLayoutEffect(() => {
    closeRef.current = onClose
  }, [onClose])
  // Référence stable : la fenêtre redonne le focus au premier champ quand onClose change.
  const close = useCallback(() => {
    if (!sending.current) closeRef.current()
  }, [])

  const save = async (operations: DataOperation[], message: string) => {
    if (sending.current) return undefined
    sending.current = true
    setError('')
    try {
      const result = await changes.mutateAsync(batchOf(operations))
      settle()
      toast.success(message)
      closeRef.current()
      return result
    } catch (failure) {
      const conflict = failure instanceof ApiError && failure.status === 409
      setError([errorMessage(failure, t), conflict ? t('data.dialog.kept') : ''].filter(Boolean).join(' '))
      return undefined
    } finally {
      sending.current = false
    }
  }

  return { save, close, error, pending: changes.isPending }
}
