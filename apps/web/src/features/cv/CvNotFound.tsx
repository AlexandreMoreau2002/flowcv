import { useEffect } from 'react'
import { Link } from 'react-router'

export function CvNotFound() {
  useEffect(() => {
    const previous = document.title
    document.title = 'CV introuvable · flowcv'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <main className="wrap not-found">
      <div aria-hidden="true" className="not-found-sheet">404</div>
      <h1>Ce CV est introuvable</h1>
      <p className="mut">Il a peut-être été supprimé, ou le lien ne correspond à aucun de tes CV.</p>
      <Link className="btn dark" to="/bibliotheque">Retour à la bibliothèque</Link>
    </main>
  )
}
