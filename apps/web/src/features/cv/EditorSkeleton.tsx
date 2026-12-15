// Shape of the editor (top bar, panel, sheet) while the CV loads.
import { useI18n } from '../../i18n/I18nProvider'

export function EditorSkeleton() {
  const { t } = useI18n()
  return (
    <div aria-busy="true" className="editor">
      <span className="sr-only" role="status">{t('cv.loading')}</span>
      <div aria-hidden="true" className="edtop"><div className="skeleton-title" /></div>
      <div aria-hidden="true" className="ed">
        <div className="panel"><div className="pbody"><div className="sk-block" /><div className="sk-block" /><div className="sk-block" /></div></div>
        <div className="stage"><div className="preview-skeleton" /></div>
      </div>
    </div>
  )
}
