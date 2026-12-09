import { CvCard } from './CvCard'
import { api } from '../../lib/api'
import { Navigate } from 'react-router'
import { EmptyLibrary } from './EmptyLibrary'
import { SkeletonGrid } from './SkeletonGrid'
import { useQuery } from '@tanstack/react-query'
import { isUnauthorized } from '../../lib/errors'
import type { CvSummary } from '../../lib/types'
import { PageError } from '../../components/PageError'
import { useDelayedVisible } from '../../components/useDelayedVisible'

export function LibraryPage() {
  const query = useQuery({
    queryKey: ['cvs'],
    queryFn: () => api<{ cvs: CvSummary[] }>('/api/cvs'),
    retry: false
  })
  const skeletonVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return skeletonVisible ? <SkeletonGrid /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isError) return <PageError retry={() => query.refetch()} />

  const { cvs } = query.data
  if (!cvs.length) return <EmptyLibrary />

  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>Mes CV</h1>
          <p className="mut">
            {cvs.length} document{cvs.length > 1 ? 's' : ''} · le CV de base et ses variantes par candidature
          </p>
        </div>
      </div>
      <div className="grid">
        {cvs.map((cv) => <CvCard cv={cv} key={cv.id} />)}
      </div>
    </main>
  )
}
