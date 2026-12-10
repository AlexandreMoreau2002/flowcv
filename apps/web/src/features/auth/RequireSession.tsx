import { api } from '../../lib/api'
import { Navigate } from 'react-router'
import type { User } from '../../lib/types'
import { Shell } from '../../components/Shell'
import { useQuery } from '@tanstack/react-query'
import { isUnauthorized } from '../../lib/errors'
import { AppLoader } from '../../components/AppLoader'
import { PageError } from '../../components/PageError'
import { useDelayedVisible } from '../../components/useDelayedVisible'

export function RequireSession({ children }: { children: React.ReactNode }) {
  const query = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ user: User }>('/api/me'),
    retry: false
  })
  const loaderVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return loaderVisible ? <AppLoader /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isError) return <PageError retry={() => query.refetch()} />

  return <Shell user={query.data.user}>{children}</Shell>
}
