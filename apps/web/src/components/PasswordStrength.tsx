import { useI18n } from '../i18n/I18nProvider'

const MIN_LENGTH = 5
const LEVEL_CLASS = { strong: 'fort', medium: 'moyen', weak: 'faible' }
const FAMILIES = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/]

function scorePassword(password: string) {
  const families = FAMILIES.filter((pattern) => pattern.test(password)).length
  return Number(password.length >= 8)
    + Number(password.length >= 12)
    + Number(families >= 2)
    + Number(families >= 3)
}

export function PasswordStrength({ password }: { password: string }) {
  const { t } = useI18n()

  if (password.length < MIN_LENGTH) {
    return (
      <p aria-live="polite" className="password-help" id="password-strength">
        {password.length ? t('password.missing', { count: MIN_LENGTH - password.length }) : t('password.minimum', { min: MIN_LENGTH })}
      </p>
    )
  }

  const score = scorePassword(password)
  const level = score >= 3 ? 'strong' : score === 2 ? 'medium' : 'weak'
  const hint = level === 'weak' ? ` · ${t('password.weakHint')}` : ''

  return (
    <div aria-live="polite" className={`password-strength ${LEVEL_CLASS[level]}`} id="password-strength">
      <div aria-hidden="true" className="segments">
        <i />
        <i />
        <i />
      </div>
      <p>
        <b>{t(`password.${level}`)}</b> · {t('password.accepted')}{hint}
      </p>
    </div>
  )
}
