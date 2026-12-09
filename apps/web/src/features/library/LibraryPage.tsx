import { Navigate } from 'react-router'
import { EmptyLibrary } from './EmptyLibrary'
import { SkeletonGrid } from './SkeletonGrid'
import { Shell } from '../../components/Shell'
import { useQuery } from '@tanstack/react-query'
import { ApiError, api } from '../../lib/api'
import { AppLoader } from '../../components/AppLoader'
import { PageError } from '../../components/PageError'
import { useDelayedVisible } from '../../components/useDelayedVisible'

type User = { id: string; email: string }
type Cv = { id: string; title: string; kind: string }

const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401

function LibraryContent() {
  const query = useQuery({
    queryKey: ['cvs'],
    queryFn: () => api<{ cvs: Cv[] }>('/api/cvs'),
    retry: false
  })
  const skeletonVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return skeletonVisible ? <SkeletonGrid /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isError) return <PageError retry={() => query.refetch()} />
  if (!query.data.cvs.length) return <EmptyLibrary />

  return (
    <main className="wrap">
      <div className="lhd">
        <h1>Mes CV</h1>
      </div>
      <div className="grid">
        {query.data.cvs.map((cv) => (
          <article className="card" key={cv.id}>
            <h2>{cv.title}</h2>
            <p className="mut">{cv.kind}</p>
          </article>
        ))}
      </div>
    </main>
  )
}

export function LibraryPage() {
  const query = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ user: User }>('/api/me'),
    retry: false
  })
  const loaderVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return loaderVisible ? <AppLoader /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isError) return <PageError retry={() => query.refetch()} />

  return (
    <Shell>
      <LibraryContent />
    </Shell>
  )
}
