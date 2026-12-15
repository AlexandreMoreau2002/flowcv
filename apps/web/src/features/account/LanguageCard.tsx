import { api } from '../../lib/api'
import type { User } from '../../lib/types'
import { useI18n } from '../../i18n/I18nProvider'
import type { Locale } from '../../i18n/translate'
import { useMutation, useQueryClient } from '@tanstack/react-query'

const OPTIONS: { value: Locale; label: string }[] = [
  { value: 'fr', label: 'Français' }, // i18n-ignore
  { value: 'en', label: 'English' } // i18n-ignore
]

export function LanguageCard() {
  const { locale, setLocale, t } = useI18n()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (next: Locale) => api<{ user: User }>('/api/me/locale', { method: 'PUT', body: JSON.stringify({ locale: next }) }),
    onSuccess: ({ user }) => queryClient.setQueryData(['me'], { user })
  })

  return (
    <section className="card language-card">
      <div>
        <h2>{t('account.language.title')}</h2>
        <p className="mut">{t('account.language.hint')}</p>
      </div>
      <div className="seg" role="radiogroup" aria-label={t('account.language.title')}>
        {OPTIONS.map((option) => (
          <button
            aria-checked={locale === option.value}
            className={locale === option.value ? 'on' : undefined}
            key={option.value}
            onClick={() => {
              // Mise à jour immédiate du cache : sinon RequireSession ré-appliquerait l'ancienne langue du compte.
              queryClient.setQueryData<{ user: User }>(['me'], (current) => current && { user: { ...current.user, locale: option.value } })
              setLocale(option.value)
              save.mutate(option.value)
            }}
            role="radio"
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  )
}
