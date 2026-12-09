const MIN_LENGTH = 5
const FAMILIES = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/]

function scorePassword(password: string) {
  const families = FAMILIES.filter((pattern) => pattern.test(password)).length
  return Number(password.length >= 8)
    + Number(password.length >= 12)
    + Number(families >= 2)
    + Number(families >= 3)
}

function missingMessage(length: number) {
  if (!length) return `${MIN_LENGTH} caractères minimum.`
  const missing = MIN_LENGTH - length
  return `Il manque ${missing} caractère${missing > 1 ? 's' : ''}.`
}

export function PasswordStrength({ password }: { password: string }) {
  if (password.length < MIN_LENGTH) {
    return (
      <p aria-live="polite" className="password-help" id="password-strength">
        {missingMessage(password.length)}
      </p>
    )
  }

  const score = scorePassword(password)
  const level = score >= 3 ? 'Fort' : score === 2 ? 'Moyen' : 'Faible'
  const hint = level === 'Faible' ? ' · Ajoute des chiffres ou des symboles.' : ''

  return (
    <div aria-live="polite" className={`password-strength ${level.toLowerCase()}`} id="password-strength">
      <div aria-hidden="true" className="segments">
        <i />
        <i />
        <i />
      </div>
      <p>
        <b>{level}</b> · accepté{hint}
      </p>
    </div>
  )
}
