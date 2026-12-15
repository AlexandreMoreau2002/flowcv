import { useCreateCv } from './useCreateCv'
import { useI18n } from '../../i18n/I18nProvider'

export function EmptyLibrary() {
  const { t } = useI18n()
  const createCv = useCreateCv()
  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>{t('library.title')}</h1>
          <p className="mut">{t('library.empty.none')}</p>
        </div>
      </div>
      <section className="card empty">
        <div className="sheets" aria-hidden="true">
          <i />
          <i />
          <i>+</i>
        </div>
        <div className="empty-copy">
          <h2>{t('library.empty.title')}</h2>
          <p className="mut">{t('library.empty.body')}</p>
          <div className="choices">
            <button className="choice" type="button">
              <span aria-hidden="true">✦</span>
              <span>
                <b>{t('library.empty.askAgent')}</b>
                <br />
                <span className="mut">{t('library.empty.askAgentBody')}</span>
              </span>
            </button>
            <button
              aria-busy={createCv.isPending}
              className="choice"
              disabled={createCv.isPending}
              onClick={createCv.run}
              type="button"
            >
              <span aria-hidden="true">□</span>
              <span>
                <b>{t('library.empty.blank')}</b>
                <br />
                <span className="mut">{t('library.empty.blankBody')}</span>
              </span>
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
