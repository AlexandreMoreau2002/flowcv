import { useI18n } from '../i18n/I18nProvider'

export function AppLoader() {
  const { t } = useI18n()

  return (
    <div aria-busy="true" className="loader">
      <div aria-hidden="true" className="loader-sheets">
        <i />
        <i />
      </div>
      <strong>{/* i18n-ignore */}flowcv</strong>
      <div aria-hidden="true" className="loader-track">
        <i />
      </div>
      <p role="status">{t('loader.opening')}</p>
    </div>
  )
}
