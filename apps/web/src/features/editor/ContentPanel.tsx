import { useState } from 'react'
import type { CvDocument } from '@flowcv/cv'
import { Icon } from '../../components/Icon'

type Section = CvDocument['sections'][number]
type Item = Section['items'][number]
type Update = (change: (document: CvDocument) => CvDocument) => void

const NEW_SECTIONS = ['Profil', 'Expériences', 'Formation', 'Compétences', 'Projets', 'Langues', 'Certifications', 'Centres d’intérêt', 'Section libre']
const SIDE_SECTIONS = /Langues|Certif|intérêt|Projets/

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
  const field = (key: 'h' | 's' | 'd' | 'l', label: string) => (
    <div className="f">
      <label htmlFor={`${id}${key}`}>{label}</label>
      <input className="in" id={`${id}${key}`} onChange={(event) => onChange({ ...item, [key]: event.target.value })} value={item[key] ?? ''} />
    </div>
  )
  return (
    <div className="itm">
      <div className="r2">{field('h', 'Intitulé')}{field('s', 'Sous-titre')}</div>
      <div className="r2">{field('d', 'Dates')}{field('l', 'Lieu')}</div>
      <div className="f">
        <label htmlFor={`${id}t`}>Texte</label>
        <textarea className="in" id={`${id}t`} onChange={(event) => onChange({ ...item, t: event.target.value })} value={item.t ?? ''} />
      </div>
      <LinesField id={`${id}b`} label="Puces, une par ligne" onChange={(b) => onChange({ ...item, b })} value={item.b ?? []} />
      <button className="btn sm ghost danger start" onClick={onRemove} type="button"><Icon name="trash" size={16} /> Retirer cet élément</button>
    </div>
  )
}

export function ContentPanel({ document, update }: { document: CvDocument; update: Update }) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const { header, sections } = document
  const setHeader = (key: keyof typeof header, value: string) => update((doc) => ({ ...doc, header: { ...doc.header, [key]: value } }))
  const setSections = (change: (list: Section[]) => Section[]) => update((doc) => ({ ...doc, sections: change(doc.sections) }))
  const setSection = (index: number, change: (section: Section) => Section) =>
    setSections((list) => list.map((section, i) => (i === index ? change(section) : section)))

  const addSection = (title: string) => {
    const id = crypto.randomUUID()
    setSections((list) => [...list, {
      id,
      title: title === 'Section libre' ? 'Nouvelle section' : title,
      col: SIDE_SECTIONS.test(title) ? 'side' : 'main',
      vis: true,
      items: [{ h: '', t: '' }]
    }])
    setOpen((state) => ({ ...state, [id]: true }))
  }

  return (
    <>
      <div className="grp">
        <h3>En-tête</h3>
        <div className="f"><label htmlFor="hn">Nom</label><input className="in" id="hn" onChange={(event) => setHeader('name', event.target.value)} value={header.name} /></div>
        <div className="f"><label htmlFor="hr">Titre</label><input className="in" id="hr" onChange={(event) => setHeader('role', event.target.value)} value={header.role} /></div>
        <div className="f"><label htmlFor="hc">Coordonnées, une par ligne</label><textarea className="in" id="hc" onChange={(event) => setHeader('contacts', event.target.value)} value={header.contacts} /></div>
      </div>

      {sections.map((section, index) => {
        const expanded = !!open[section.id]
        return (
          <div className={`sec ${section.vis ? '' : 'off'}`} key={section.id}>
            <div className="sech">
              <button aria-expanded={expanded} className="sect" onClick={() => setOpen((state) => ({ ...state, [section.id]: !expanded }))} type="button">{section.title || 'Section sans titre'}</button>
              {document.layout.cols === 2 && <span className="chip plain">{section.col === 'main' ? 'principale' : 'latérale'}</span>}
              <button aria-label={`Monter ${section.title}`} className="ib" disabled={index === 0} onClick={() => setSections((list) => move(list, index, index - 1))} type="button"><Icon name="up" /></button>
              <button aria-label={`Descendre ${section.title}`} className="ib" disabled={index === sections.length - 1} onClick={() => setSections((list) => move(list, index, index + 1))} type="button"><Icon name="down" /></button>
              <button aria-label={`${section.vis ? 'Masquer' : 'Afficher'} ${section.title}`} aria-pressed={!section.vis} className="ib" onClick={() => setSection(index, (s) => ({ ...s, vis: !s.vis }))} type="button"><Icon name={section.vis ? 'eye' : 'eyeoff'} /></button>
            </div>
            {expanded && (
              <div className="secb">
                <div className="r2">
                  <div className="f"><label htmlFor={`st${section.id}`}>Titre de section</label><input className="in" id={`st${section.id}`} onChange={(event) => setSection(index, (s) => ({ ...s, title: event.target.value }))} value={section.title} /></div>
                  <div className="f">
                    <label htmlFor={`sc${section.id}`}>Colonne</label>
                    <select className="in" id={`sc${section.id}`} onChange={(event) => setSection(index, (s) => ({ ...s, col: event.target.value }))} value={section.col}>
                      <option value="main">Principale</option>
                      <option value="side">Latérale</option>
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
                <button className="btn sm start" onClick={() => setSection(index, (s) => ({ ...s, items: [...s.items, { h: '', t: '' }] }))} type="button"><Icon name="plus" size={16} /> Ajouter un élément</button>
                <button className="btn sm ghost danger start" onClick={() => setSections((list) => list.filter((_, i) => i !== index))} type="button">Supprimer la section</button>
              </div>
            )}
          </div>
        )
      })}

      <div className="grp">
        <h3>Ajouter une section</h3>
        <div className="sw">
          {NEW_SECTIONS.map((title) => (
            <button className="btn sm pill" key={title} onClick={() => addSection(title)} type="button"><Icon name="plus" size={14} /> {title}</button>
          ))}
        </div>
      </div>
    </>
  )
}
