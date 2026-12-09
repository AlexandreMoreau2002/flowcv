import { useEffect, useState } from 'react'

const AUTO_RETRY_MS = 30_000

export function PageError({ retry }: { retry: () => void }) {
  const [failedAt] = useState(() => new Date().toLocaleTimeString('fr-FR'))

  useEffect(() => {
    const timer = window.setTimeout(retry, AUTO_RETRY_MS)
    return () => window.clearTimeout(timer)
  }, [retry])

  return (
    <main className="page-error" role="alert">
      <div aria-hidden="true" className="error-mark">·</div>
      <h1>Le serveur ne répond pas</h1>
      <p>Tes données ne sont pas perdues. Vérifie que le serveur local est démarré.</p>
      <button className="btn pri" onClick={retry} type="button">Réessayer</button>
      <p className="mono">Échec à {failedAt} · nouvel essai automatique dans 30 s</p>
    </main>
  )
}
