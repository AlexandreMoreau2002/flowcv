import { api } from '../../lib/api'
import { CvNotFound } from './CvNotFound'
import { useQuery } from '@tanstack/react-query'
import type { CvSummary } from '../../lib/types'
import { EditorSkeleton } from './EditorSkeleton'
import { EditorPage } from '../editor/EditorPage'
import { Navigate, useParams } from 'react-router'
import { PageError } from '../../components/PageError'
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

  if (query.isPending) return skeletonVisible ? <EditorSkeleton /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (isNotFound(query.error)) return <CvNotFound />
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />

  return <EditorPage cv={query.data.cv} key={query.data.cv.id} />
}
