import { api } from '../../lib/api'
import { DATA_KEY } from './useData'
import type { DataState } from './api'
import { useQuery } from '@tanstack/react-query'

// La photo de la Data, demandée seulement si la mise en page l'affiche. L'adresse change avec la photo.
export function usePhotoUrl(shown: boolean) {
  const { data } = useQuery({ queryKey: DATA_KEY, queryFn: () => api<DataState>('/api/data'), retry: false, enabled: shown })
  const photo = data?.photo
  return {
    url: shown && photo ? `/api/data/photo?v=${encodeURIComponent(photo.updatedAt)}` : undefined,
    missing: shown && data !== undefined && !photo
  }
}
