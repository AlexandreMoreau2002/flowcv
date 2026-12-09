import { useNavigate } from 'react-router'
import { useCvActions } from './useCvActions'
import { useToast } from '../../components/Toast'

// Creates a blank CV and opens it, as the maquette does.
export function useCreateCv() {
  const toast = useToast()
  const navigate = useNavigate()
  const { create } = useCvActions()

  const run = () => create.mutate(undefined, {
    onSuccess: ({ cv }) => navigate(`/cv/${cv.id}`),
    onError: () => toast.error({
      title: 'CV non créé',
      message: 'Le serveur n’a pas répondu. Ta bibliothèque n’a pas changé.',
      retry: run
    })
  })

  return { run, isPending: create.isPending }
}
