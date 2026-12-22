import { useState } from 'react'
import type { DataState } from './api'
import { useDataBusy } from './useData'
import { DataFrame } from './DataFrame'
import { EntryCard } from './EntryCard'
import { useIsPhone } from './useIsPhone'
import { FactDialog } from './FactDialog'
import { EntryDialog } from './EntryDialog'
import { Icon } from '../../components/Icon'
import { RemoveDialog } from './RemoveDialog'
import { useDataAction } from './useDataAction'
import { PhoneOverview } from './PhoneOverview'
import { useI18n } from '../../i18n/I18nProvider'
import { DataBack, SectionNav } from './SectionNav'
import { Link, Navigate, useParams } from 'react-router'
import type { DataEntry, DataFact, DataSection } from '@flowcv/cv'
import { REVIEW_SLUG, sectionOfSlug, sectionPath } from './sections'

// La fenêtre garde une copie de sa cible : elle reste ouverte, avec sa saisie,
// même si l'entrée ou le fait disparaît de la Data pendant l'édition.
type Dialog =
  | { kind: 'entry'; section: DataSection; entry?: DataEntry }
  | { kind: 'fact'; entry: DataEntry; fact?: DataFact }
  | { kind: 'removeEntry'; entry: DataEntry }
  | { kind: 'removeFact'; entry: DataEntry; fact: DataFact }

export function DataPage() {
  return <DataFrame>{(state) => <DataContent state={state} />}</DataFrame>
}

function DataContent({ state }: { state: DataState }) {
  const { t } = useI18n()
  const { section: slug } = useParams()
  const phone = useIsPhone()
  const act = useDataAction()
  const busy = useDataBusy()
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [toggled, setToggled] = useState<Record<string, boolean>>({})

  if (!slug) return phone ? <PhoneOverview state={state} /> : <Navigate replace to={sectionPath('experience')} />
  const review = slug === REVIEW_SLUG
  const section = sectionOfSlug(slug)
  if (!review && !section) return <Navigate replace to="/data" />

  const { entries } = state.data.document
  const shown = entries.filter((entry) => (section ? entry.section === section : entry.facts.some((fact) => fact.status === 'to_verify')))
  const heading = section ? t(`data.sections.${section}`) : t('data.review.title')
  const close = () => setDialog(null)
  const liveEntry = (entry: DataEntry) => entries.find((candidate) => candidate.id === entry.id) ?? entry

  return (
    <>
      {phone && <DataBack />}
      <div className="lhd data-head">
        <div className="grow">
          <h1>{phone ? heading : t('data.title')}</h1>
          {!phone && <p className="mut">{t('data.intro')}</p>}
        </div>
        {!phone && <Link className="btn" to="/data/historique"><Icon name="hist" size={16} /> {t('data.history.link', { number: state.data.revision.number })}</Link>}
        {section && <button className="btn pri" onClick={() => setDialog({ kind: 'entry', section })} type="button">{t(`data.add.${section}`)}</button>}
      </div>
      <div className="data-grid">
        {!phone && <SectionNav state={state} />}
        <section aria-label={heading} className="data-content">
          {!phone && <h2 className="sr-only">{heading}</h2>}
          {shown.length === 0 && (
            <div className="card data-empty">
              <p className="mut">{section ? t('data.empty.section') : t('data.empty.review')}</p>
              {section && <button className="btn" onClick={() => setDialog({ kind: 'entry', section })} type="button">{t('data.empty.add')}</button>}
            </div>
          )}
          {shown.map((entry, index) => {
            const open = toggled[entry.id] ?? (review || index === 0)
            return (
              <EntryCard
                busy={busy}
                entry={entry}
                key={entry.id}
                onAddFact={() => setDialog({ kind: 'fact', entry })}
                onConfirmFact={(fact) => act({ op: 'confirm_fact', entryId: entry.id, factId: fact.id }, t('data.toast.factConfirmed'))}
                onDelete={() => setDialog({ kind: 'removeEntry', entry })}
                onDeleteFact={(fact) => setDialog({ kind: 'removeFact', entry, fact })}
                onEdit={() => setDialog({ kind: 'entry', section: entry.section, entry })}
                onEditFact={(fact) => setDialog({ kind: 'fact', entry, fact })}
                onRemoveFact={(fact) => act({ op: 'remove_fact', entryId: entry.id, factId: fact.id }, t('data.toast.factRemoved'))}
                onToggle={() => setToggled((current) => ({ ...current, [entry.id]: !open }))}
                onVerify={() => act({ op: 'mark_verified', entryId: entry.id }, t('data.toast.entryVerified'))}
                open={open}
                review={review}
              />
            )
          })}
        </section>
      </div>

      {dialog?.kind === 'entry' && (
        <EntryDialog
          entry={dialog.entry && liveEntry(dialog.entry)}
          onClose={close}
          onCreated={(id) => setToggled((current) => ({ ...current, [id]: true }))}
          section={dialog.section}
        />
      )}
      {dialog?.kind === 'fact' && (
        <FactDialog
          defaultType={dialog.entry.section === 'skill' || dialog.entry.section === 'soft_skill' ? 'skill' : 'achievement'}
          entryId={dialog.entry.id}
          fact={dialog.fact && (liveEntry(dialog.entry).facts.find((fact) => fact.id === dialog.fact?.id) ?? dialog.fact)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'removeEntry' && (
        <RemoveDialog
          body={t('data.dialog.removeEntryBody')}
          done={t('data.toast.entryRemoved')}
          onClose={close}
          operation={{ op: 'remove_entry', entryId: dialog.entry.id }}
          title={t('data.dialog.removeEntry', { name: dialog.entry.fields.title || t('data.untitled') })}
        />
      )}
      {dialog?.kind === 'removeFact' && (
        <RemoveDialog
          body={dialog.fact.text}
          done={t('data.toast.factRemoved')}
          onClose={close}
          operation={{ op: 'remove_fact', entryId: dialog.entry.id, factId: dialog.fact.id }}
          title={t('data.dialog.removeFact')}
        />
      )}
    </>
  )
}
