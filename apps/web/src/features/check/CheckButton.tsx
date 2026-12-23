import { checkQuery } from './useRevisionCheck'
import { errorMessage } from '../../lib/errors'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import type { RevisionListItem } from '../../lib/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'

// Une ancienne révision n'a pas encore de note : le contrôle demande un rendu, il part au clic.
export function CheckButton({ cvId, revision }: { cvId: string; revision: RevisionListItem }) {
  const { formatDate, t } = useI18n()
  const toast = useToast()
  const queryClient = useQueryClient()
  const run = useMutation({
    mutationFn: () => queryClient.fetchQuery(checkQuery(cvId, revision.id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['revisions', cvId] }),
    onError: (error) => toast.error({ title: t('check.title'), message: errorMessage(error, t), retry: () => run.mutate() })
  })
  return (
    <button aria-label={t('check.runOf', { date: formatDate(revision.createdAt, 'long') })} className="btn sm start" disabled={run.isPending} onClick={() => run.mutate()} type="button">
      {run.isPending ? t('check.running') : t('check.run')}
    </button>
  )
}
