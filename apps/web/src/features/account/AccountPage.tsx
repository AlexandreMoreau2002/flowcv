import { AgentAccess } from './AgentAccess'

export function AccountPage() {
  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>Compte</h1>
          <p className="mut">Gère les accès des agents qui lisent et retouchent tes CV.</p>
        </div>
      </div>
      <AgentAccess />
    </main>
  )
}
