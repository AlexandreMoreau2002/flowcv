import { useEffect } from 'react'
import type { DataState } from './api'
import { DataFrame } from './DataFrame'
import { InfosForm } from './InfosForm'
import { PhotoCard } from './PhotoCard'
import { useIsPhone } from './useIsPhone'
import { useLocation } from 'react-router'
import { SourcesCard } from './SourcesCard'
import { useI18n } from '../../i18n/I18nProvider'
import { DataBack, SectionNav } from './SectionNav'

export function DataInfosPage() {
  return <DataFrame>{(state) => <InfosContent state={state} />}</DataFrame>
}

function InfosContent({ state }: { state: DataState }) {
  const { t } = useI18n()
  const phone = useIsPhone()
  const { hash } = useLocation()
  const { infos } = state.data.document

  useEffect(() => {
    if (hash === '#sources') document.getElementById('sources')?.scrollIntoView()
  }, [hash])

  return (
    <>
      {phone && <DataBack />}
      <div className="lhd data-head">
        <h1 className="grow">{t('data.nav.informations')}</h1>
      </div>
      <div className="data-grid">
        {!phone && <SectionNav state={state} />}
        <div className="data-content">
          <PhotoCard name={infos.name} photo={state.photo} />
          <InfosForm infos={infos} />
          <SourcesCard />
        </div>
      </div>
    </>
  )
}
