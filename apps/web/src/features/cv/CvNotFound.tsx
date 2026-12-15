import { useEffect } from 'react'
import { Link } from 'react-router'
import { useI18n } from '../../i18n/I18nProvider'

export function CvNotFound() {
  const { t } = useI18n()
  useEffect(() => {
    const previous = document.title
    document.title = t('cv.notFound.documentTitle')
    return () => {
      document.title = previous
    }
  }, [t])

  return (
    <main className="wrap not-found">
      <div aria-hidden="true" className="not-found-sheet">404</div>
      <h1>{t('cv.notFound.title')}</h1>
      <p className="mut">{t('cv.notFound.body')}</p>
      <Link className="btn dark" to="/bibliotheque">{t('cv.notFound.back')}</Link>
    </main>
  )
}
