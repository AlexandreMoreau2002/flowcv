import { useI18n } from '../../i18n/I18nProvider'
import { SkeletonCard } from '../../components/SkeletonCard'

export function SkeletonGrid({ label }: { label?: string }) {
  const { t } = useI18n()
  return (
    <main aria-busy="true" className="wrap">
      <div className="grid">
        <span className="sr-only" role="status">{label ?? t('library.loading')}</span>
        {Array.from({ length: 6 }, (_, index) => <SkeletonCard key={index} />)}
      </div>
    </main>
  )
}
