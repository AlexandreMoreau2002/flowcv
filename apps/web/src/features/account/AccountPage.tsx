import { AgentAccess } from './AgentAccess'

export function AccountPage() {
  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>Compte</h1>
          <p className="mut">Gère les accès qui peuvent lire ta bibliothèque.</p>
        </div>
      </div>
      <AgentAccess />
    </main>
  )
}
