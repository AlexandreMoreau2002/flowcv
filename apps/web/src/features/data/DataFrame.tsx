import { useData } from './useData'
import type { DataState } from './api'
import { Navigate } from 'react-router'
import { isUnauthorized } from '../../lib/errors'
import { PageError } from '../../components/PageError'

// Chargement et erreurs communs aux pages de la Data. Une fois la Data affichée,
// un rafraîchissement raté ne démonte rien : une saisie en cours reste en place.
export function DataFrame({ children }: { children: (state: DataState) => React.ReactNode }) {
  const query = useData()

  if (query.data) return <main className="wrap data-page">{children(query.data)}</main>
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isLoadingError) return <PageError retry={() => void query.refetch()} />
  return <div aria-busy="true" className="wrap"><div className="sk-block" style={{ height: 320 }} /></div>
}
