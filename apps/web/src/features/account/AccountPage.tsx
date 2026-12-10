import { useState } from 'react'
import { AgentAccess } from './AgentAccess'
import { ProfileCard } from './ProfileCard'
import { PasswordDialog } from './PasswordDialog'

export function AccountPage() {
  const [passwordOpen, setPasswordOpen] = useState(false)

  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>Compte</h1>
          <p className="mut">Gère ton profil et les accès des agents qui lisent et retouchent tes CV.</p>
        </div>
      </div>
      <ProfileCard />
      <section className="card password-card">
        <div>
          <h2>Mot de passe</h2>
          <p className="mut">Change ton mot de passe régulièrement pour protéger ton compte.</p>
        </div>
        <button className="btn" onClick={() => setPasswordOpen(true)} type="button">Changer le mot de passe</button>
      </section>
      <AgentAccess />
      {passwordOpen && <PasswordDialog onClose={() => setPasswordOpen(false)} />}
    </main>
  )
}
