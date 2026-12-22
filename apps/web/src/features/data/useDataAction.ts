import type { DataOperation } from './api'
import { errorMessage } from '../../lib/errors'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { newBatch, useDataChanges, type DataBatch } from './useData'

// Action en un clic : toast de succès, ou erreur avec une nouvelle tentative du même lot.
export function useDataAction() {
  const { t } = useI18n()
  const toast = useToast()
  const { mutateAsync } = useDataChanges()

  const send = async (batch: DataBatch, message: string) => {
    try {
      await mutateAsync(batch)
      toast.success(message)
    } catch (error) {
      toast.error({ title: t('data.toast.failed'), message: errorMessage(error, t), retry: () => void send(batch, message) })
    }
  }

  return (operation: DataOperation, message: string) => void send(newBatch([operation]), message)
}
