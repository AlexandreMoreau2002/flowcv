import { useState } from 'react'
import { api } from '../../lib/api'
import type { User } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { PageError } from '../../components/PageError'
import { SkeletonCard } from '../../components/SkeletonCard'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

type MeResponse = { user: User }

export function ProfileCard() {
  const queryClient = useQueryClient()
  const toast = useToast()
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
      toast.success('Profil enregistré')
    },
    onError(error) {
      toast.error({ title: 'Enregistrement impossible', message: error.message, retry: () => mutation.mutate({ name: currentName, email: currentEmail }) })
    }
  })

  if (query.isPending) return visible ? <SkeletonCard /> : null
  if (query.isError) return <PageError retry={() => query.refetch()} />

  return (
    <section aria-busy={mutation.isPending} className="card profile-card">
      <div className="profile-heading">
        <div>
          <h2>Profil</h2>
          <p className="mut">Ces informations apparaissent dans ton espace flowcv.</p>
        </div>
      </div>
      <form className="profile-form" onSubmit={(event) => { event.preventDefault(); mutation.mutate({ name: currentName, email: currentEmail }) }}>
        <div className="f">
          <label htmlFor="profile-name">Nom</label>
          <input className="in" id="profile-name" maxLength={80} onChange={(event) => setName(event.target.value)} value={currentName} />
        </div>
        <div className="f">
          <label htmlFor="profile-email">Adresse e-mail</label>
          <input className="in" id="profile-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={currentEmail} />
        </div>
        <button className="btn pri" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>
    </section>
  )
}
