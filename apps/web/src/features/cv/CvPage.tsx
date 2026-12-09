import { api } from '../../lib/api'
import { CvNotFound } from './CvNotFound'
import { PreviewSkeleton } from './PreviewSkeleton'
import { useQuery } from '@tanstack/react-query'
import type { CvSummary } from '../../lib/types'
import { Link, Navigate, useParams } from 'react-router'
import { PageError } from '../../components/PageError'
import { CvPreview } from '../../components/CvPreview'
import { isNotFound, isUnauthorized } from '../../lib/errors'
import { useDelayedVisible } from '../../components/useDelayedVisible'

export function CvPage() {
  const { id = '' } = useParams()
  const query = useQuery({
    queryKey: ['cv', id],
    queryFn: () => api<{ cv: CvSummary }>(`/api/cvs/${encodeURIComponent(id)}`),
    retry: false
  })
  const skeletonVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return skeletonVisible ? <PreviewSkeleton /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (isNotFound(query.error)) return <CvNotFound />
  if (query.isError) return <PageError retry={() => query.refetch()} />

  const { cv } = query.data
  return (
    <main className="wrap cv-view">
      <div className="lhd">
        <div className="grow">
          <Link className="mut back" to="/bibliotheque">← Bibliothèque</Link>
          <h1>{cv.title}</h1>
          <p className="mut">{cv.kind === 'base' ? 'CV de base' : 'Variante'} · lecture seule</p>
        </div>
      </div>
      <div className="stage">
        <CvPreview className="shadow" document={cv.document} />
      </div>
    </main>
  )
}
