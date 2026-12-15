import { useNavigate } from 'react-router'
import { useCvActions } from './useCvActions'
import { useI18n } from '../../i18n/I18nProvider'
import { useToast } from '../../components/Toast'

// Creates a blank CV and opens it, as the maquette does.
export function useCreateCv() {
  const { t } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const { create } = useCvActions()

  const run = () => create.mutate(undefined, {
    onSuccess: ({ cv }) => navigate(`/cv/${cv.id}`),
    onError: () => toast.error({
      title: t('library.createFailedTitle'),
      message: t('library.createFailedMessage'),
      retry: run
    })
  })

  return { run, isPending: create.isPending }
}
