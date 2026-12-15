import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider'

const AUTO_RETRY_MS = 30_000

export function PageError({ retry }: { retry: () => void }) {
  const { locale, t } = useI18n()
  const [failedAt] = useState(() => new Date().toLocaleTimeString(locale === 'fr' ? 'fr-FR' : 'en-GB'))

  useEffect(() => {
    const timer = window.setTimeout(retry, AUTO_RETRY_MS)
    return () => window.clearTimeout(timer)
  }, [retry])

  return (
    <main className="page-error" role="alert">
      <div aria-hidden="true" className="error-mark">·</div>
      <h1>{t('errors.network')}</h1>
      <p>{t('pageError.hint')}</p>
      <button className="btn pri" onClick={retry} type="button">{t('common.retry')}</button>
      <p className="mono">{t('pageError.failedAt', { time: failedAt })}</p>
    </main>
  )
}
