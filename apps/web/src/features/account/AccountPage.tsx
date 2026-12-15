import { useState } from 'react'
import { AgentAccess } from './AgentAccess'
import { ProfileCard } from './ProfileCard'
import { LanguageCard } from './LanguageCard'
import { useI18n } from '../../i18n/I18nProvider'
import { PasswordDialog } from './PasswordDialog'

export function AccountPage() {
  const { t } = useI18n()
  const [passwordOpen, setPasswordOpen] = useState(false)

  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>{t('account.title')}</h1>
          <p className="mut">{t('account.intro')}</p>
        </div>
      </div>
      <ProfileCard />
      <section className="card password-card">
        <div>
          <h2>{t('account.password.title')}</h2>
          <p className="mut">{t('account.password.hint')}</p>
        </div>
        <button className="btn" onClick={() => setPasswordOpen(true)} type="button">{t('account.password.change')}</button>
      </section>
      <LanguageCard />
      <AgentAccess />
      {passwordOpen && <PasswordDialog onClose={() => setPasswordOpen(false)} />}
    </main>
  )
}
