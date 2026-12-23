import { useState } from 'react'
import { api } from '../../lib/api'
import type { User } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { errorMessage } from '../../lib/errors'
import { PageError } from '../../components/PageError'
import { SkeletonCard } from '../../components/SkeletonCard'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

type MeResponse = { user: User }

export function ProfileCard() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { t } = useI18n()
  const query = useQuery({ queryKey: ['me'], queryFn: () => api<MeResponse>('/api/me'), retry: false })
  const visible = useDelayedVisible(query.isPending)
  const [name, setName] = useState<string>()
  const [email, setEmail] = useState<string>()
  const currentName = name ?? query.data?.user.name ?? ''
  const currentEmail = email ?? query.data?.user.email ?? ''
  const mutation = useMutation({
    mutationFn: (input: { name: string; email: string }) => api<MeResponse>('/api/me', { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess(result) {
      queryClient.setQueryData(['me'], result)
      toast.success(t('account.profile.saved'))
    },
    onError(error) {
      toast.error({ title: t('account.profile.failed'), message: errorMessage(error, t) })
    }
  })

  if (query.isPending) return visible ? <SkeletonCard /> : null
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />

  return (
    <section aria-busy={mutation.isPending} className="card profile-card">
      <div className="profile-heading">
        <div>
          <h2>{t('account.profile.title')}</h2>
          <p className="mut">{t('account.profile.hint')}</p>
        </div>
      </div>
      <form className="profile-form" onSubmit={(event) => { event.preventDefault(); mutation.mutate({ name: currentName, email: currentEmail }) }}>
        <div className="f">
          <label htmlFor="profile-name">{t('account.profile.name')}</label>
          <input className="in" id="profile-name" maxLength={80} onChange={(event) => setName(event.target.value)} value={currentName} />
        </div>
        <div className="f">
          <label htmlFor="profile-email">{t('account.profile.email')}</label>
          <input className="in" id="profile-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={currentEmail} />
        </div>
        <button className="btn pri" disabled={mutation.isPending} type="submit">{mutation.isPending ? t('account.profile.saving') : t('account.profile.save')}</button>
      </form>
    </section>
  )
}
