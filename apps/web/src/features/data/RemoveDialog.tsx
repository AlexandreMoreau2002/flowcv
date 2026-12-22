import { DataDialog } from './DataDialog'
import type { DataOperation } from './api'
import { useDialogSave } from './useDialogSave'
import { useI18n } from '../../i18n/I18nProvider'

type Props = { title: string; body: string; operation: DataOperation; done: string; onClose: () => void }

export function RemoveDialog({ title, body, operation, done, onClose }: Props) {
  const { t } = useI18n()
  const { save, close, error, pending } = useDialogSave(onClose)
  return (
    <DataDialog danger error={error} onClose={close} onSubmit={() => void save([operation], done)} pending={pending} submitLabel={t('common.delete')} title={title}>
      <p>{body}</p>
    </DataDialog>
  )
}
