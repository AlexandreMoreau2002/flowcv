import { useState } from 'react'
import type { CvDocument } from '@flowcv/cv'
import { LinksField } from './LinksField'
import { Icon } from '../../components/Icon'
import { useI18n, type TranslationKey } from '../../i18n/I18nProvider'

type Section = CvDocument['sections'][number]
type Item = Section['items'][number]
type Update = (change: (document: CvDocument) => CvDocument) => void

type Preset = { key: TranslationKey; side: boolean; free?: boolean }

const NEW_SECTIONS: Preset[] = [
  { key: 'editor.content.presets.profile', side: false },
  { key: 'editor.content.presets.experience', side: false },
  { key: 'editor.content.presets.education', side: false },
  { key: 'editor.content.presets.skills', side: false },
  { key: 'editor.content.presets.projects', side: true },
  { key: 'editor.content.presets.languages', side: true },
  { key: 'editor.content.presets.certifications', side: true },
  { key: 'editor.content.presets.interests', side: true },
  { key: 'editor.content.presets.free', side: false, free: true }
]

function move<T>(list: T[], from: number, to: number) {
  const next = [...list]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved as T)
  return next
}

// Keeps the raw text while typing, so an empty line can still be inserted.
function LinesField({ id, label, value, onChange }: { id: string; label: string; value: string[]; onChange: (lines: string[]) => void }) {
  const [text, setText] = useState(value.join('\n'))
  const lines = (raw: string) => raw.split('\n').filter((line) => line.trim())
  // When the value changed elsewhere (item removed, reload), show it instead.
  const shown = lines(text).join('\n') === value.join('\n') ? text : value.join('\n')
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <textarea
        className="in"
        id={id}
        onChange={(event) => {
          setText(event.target.value)
          onChange(lines(event.target.value))
        }}
        value={shown}
      />
    </div>
  )
}

function ItemFields({ id, item, onChange, onRemove }: { id: string; item: Item; onChange: (item: Item) => void; onRemove: () => void }) {
  const { t } = useI18n()
  const field = (key: 'h' | 's' | 'd' | 'l', label: string) => (
    <div className="f">
      <label htmlFor={`${id}${key}`}>{label}</label>
      <input className="in" id={`${id}${key}`} onChange={(event) => onChange({ ...item, [key]: event.target.value })} value={item[key] ?? ''} />
    </div>
  )
  return (
    <div className="itm">
      <div className="r2">{field('h', t('editor.content.itemHeading'))}{field('s', t('editor.content.itemSubtitle'))}</div>
      <div className="r2">{field('d', t('editor.content.itemDates'))}{field('l', t('editor.content.itemPlace'))}</div>
      <div className="f">
        <label htmlFor={`${id}t`}>{t('editor.content.itemText')}</label>
        <textarea className="in" id={`${id}t`} onChange={(event) => onChange({ ...item, t: event.target.value })} value={item.t ?? ''} />
      </div>
      <LinesField id={`${id}b`} label={t('editor.content.itemBullets')} onChange={(b) => onChange({ ...item, b })} value={item.b ?? []} />
      <LinksField id={`${id}k`} links={item.links} onChange={(links) => onChange({ ...item, links })} />
      <button className="btn sm ghost danger start" onClick={onRemove} type="button"><Icon name="trash" size={16} /> {t('editor.content.removeItem')}</button>
    </div>
  )
}

export function ContentPanel({ document, update }: { document: CvDocument; update: Update }) {
  const { t } = useI18n()
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const { header, sections } = document
  const setHeader = (key: 'name' | 'role' | 'contacts', value: string) => update((doc) => ({ ...doc, header: { ...doc.header, [key]: value } }))
  const setSections = (change: (list: Section[]) => Section[]) => update((doc) => ({ ...doc, sections: change(doc.sections) }))
  const setSection = (index: number, change: (section: Section) => Section) =>
    setSections((list) => list.map((section, i) => (i === index ? change(section) : section)))

  const addSection = (preset: Preset) => {
    const id = crypto.randomUUID()
    setSections((list) => [...list, {
      id,
      title: preset.free ? t('editor.content.newSectionTitle') : t(preset.key),
      col: preset.side ? 'side' : 'main',
      vis: true,
      items: [{ h: '', t: '' }]
    }])
    setOpen((state) => ({ ...state, [id]: true }))
  }

  return (
    <>
      <div className="grp">
        <h3>{t('editor.content.header')}</h3>
        <div className="f"><label htmlFor="hn">{t('editor.content.name')}</label><input className="in" id="hn" onChange={(event) => setHeader('name', event.target.value)} value={header.name} /></div>
        <div className="f"><label htmlFor="hr">{t('editor.content.role')}</label><input className="in" id="hr" onChange={(event) => setHeader('role', event.target.value)} value={header.role} /></div>
        <div className="f"><label htmlFor="hc">{t('editor.content.contacts')}</label><textarea className="in" id="hc" onChange={(event) => setHeader('contacts', event.target.value)} value={header.contacts} /></div>
        <LinksField id="hl" links={header.links} onChange={(links) => update((doc) => ({ ...doc, header: { ...doc.header, links } }))} />
      </div>

      {sections.map((section, index) => {
        const expanded = !!open[section.id]
        return (
          <div className={`sec ${section.vis ? '' : 'off'}`} key={section.id}>
            <div className="sech">
              <button aria-expanded={expanded} className="sect" onClick={() => setOpen((state) => ({ ...state, [section.id]: !expanded }))} type="button">{section.title || t('editor.content.untitled')}</button>
              {document.layout.cols === 2 && <span className="chip plain">{section.col === 'side' ? t('editor.content.side') : section.col === 'full' && document.layout.mix ? t('editor.layout.width.full') : t('editor.content.main')}</span>}
              <button aria-label={t('editor.content.moveUp', { title: section.title })} className="ib" disabled={index === 0} onClick={() => setSections((list) => move(list, index, index - 1))} type="button"><Icon name="up" /></button>
              <button aria-label={t('editor.content.moveDown', { title: section.title })} className="ib" disabled={index === sections.length - 1} onClick={() => setSections((list) => move(list, index, index + 1))} type="button"><Icon name="down" /></button>
              <button aria-label={t(section.vis ? 'editor.content.hide' : 'editor.content.show', { title: section.title })} aria-pressed={!section.vis} className="ib" onClick={() => setSection(index, (s) => ({ ...s, vis: !s.vis }))} type="button"><Icon name={section.vis ? 'eye' : 'eyeoff'} /></button>
            </div>
            {expanded && (
              <div className="secb">
                <div className="r2">
                  <div className="f"><label htmlFor={`st${section.id}`}>{t('editor.content.sectionTitle')}</label><input className="in" id={`st${section.id}`} onChange={(event) => setSection(index, (s) => ({ ...s, title: event.target.value }))} value={section.title} /></div>
                  <div className="f">
                    <label htmlFor={`sc${section.id}`}>{t('editor.content.column')}</label>
                    <select className="in" id={`sc${section.id}`} onChange={(event) => setSection(index, (s) => ({ ...s, col: event.target.value }))} value={section.col}>
                      <option value="main">{t('editor.content.columnMain')}</option>
                      <option value="side">{t('editor.content.columnSide')}</option>
                      {(document.layout.mix || section.col === 'full') && <option value="full">{t('editor.layout.width.full')}</option>}
                    </select>
                  </div>
                </div>
                {section.items.map((item, itemIndex) => (
                  <ItemFields
                    id={`i${section.id}-${itemIndex}`}
                    item={item}
                    key={itemIndex}
                    onChange={(next) => setSection(index, (s) => ({ ...s, items: s.items.map((it, i) => (i === itemIndex ? next : it)) }))}
                    onRemove={() => setSection(index, (s) => ({ ...s, items: s.items.filter((_, i) => i !== itemIndex) }))}
                  />
                ))}
                <button className="btn sm start" onClick={() => setSection(index, (s) => ({ ...s, items: [...s.items, { h: '', t: '' }] }))} type="button"><Icon name="plus" size={16} /> {t('editor.content.addItem')}</button>
                <button className="btn sm ghost danger start" onClick={() => setSections((list) => list.filter((_, i) => i !== index))} type="button">{t('editor.content.removeSection')}</button>
              </div>
            )}
          </div>
        )
      })}

      <div className="grp">
        <h3>{t('editor.content.addSection')}</h3>
        <div className="sw">
          {NEW_SECTIONS.map((preset) => (
            <button className="btn sm pill" key={preset.key} onClick={() => addSection(preset)} type="button"><Icon name="plus" size={14} /> {t(preset.key)}</button>
          ))}
        </div>
      </div>
    </>
  )
}
