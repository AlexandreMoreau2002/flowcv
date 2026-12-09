import type { Ref } from 'react'
import type { CvDocument } from '@flowcv/cv'

type Section = CvDocument['sections'][number]
type Item = Section['items'][number]
type Layout = CvDocument['layout']

const MM = 3.7795

export function sheetSize(fmt: string) {
  return fmt === 'A4' ? { width: 794, height: 1123 } : { width: 816, height: 1056 }
}

function CvItem({ item, layout }: { item: Item; layout: Layout }) {
  return (
    <div className="cv-i">
      {item.h && (
        <div className={`cv-ih ${layout.datePos}`}>
          <div>
            <b>{item.h}</b>
            {item.s && <>, <i>{item.s}</i></>}
          </div>
          {item.d && <span className="cv-d">{item.d}{item.l && ` | ${item.l}`}</span>}
        </div>
      )}
      {item.t && <p>{item.t}</p>}
      {item.b?.length ? <ul>{item.b.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}
      {item.k && <p className="cv-k">{item.k}</p>}
    </div>
  )
}

function CvSection({ section, layout }: { section: Section; layout: Layout }) {
  return (
    <section className="cv-s">
      <h3 className={`cv-h ${layout.hStyle} ${layout.caps ? 'up' : ''}`}>{section.title}</h3>
      {section.items.map((item, index) => <CvItem item={item} key={index} layout={layout} />)}
    </section>
  )
}

type Props = { document: CvDocument; minHeight: number; ref?: Ref<HTMLDivElement> }

// Port of page() from the maquette: same tokens, same proportions.
export function CvSheet({ document, minHeight, ref }: Props) {
  const { header, layout } = document
  const { width } = sheetSize(layout.fmt)
  const fontSize = (layout.base * 4) / 3
  const visible = document.sections.filter((section) => section.vis)
  const twoColumns = layout.cols === 2
  const main = twoColumns ? visible.filter((section) => section.col === 'main') : visible
  const side = twoColumns ? visible.filter((section) => section.col === 'side') : []
  const initials = header.name.split(/\s+/).map((word) => word[0] ?? '').join('').slice(0, 2)

  const style = {
    width,
    minHeight,
    padding: `${layout.my * MM}px ${layout.mx * MM}px`,
    fontFamily: `'${layout.font}', sans-serif`,
    fontSize,
    lineHeight: layout.lh,
    '--cv-ac': layout.accent,
    '--cv-gap': `${layout.gap}px`,
    '--cv-h': `${fontSize + (layout.head * 4) / 3}px`,
    '--cv-name': `${fontSize + (layout.name * 4) / 3 + 10}px`
  } as React.CSSProperties

  return (
    <div className="pg" ref={ref} style={style}>
      <header className={`cv-hd ${layout.align}`}>
        {layout.photo && <div className="cv-ph">{initials}</div>}
        <div>
          <div className="cv-n">{header.name}</div>
          <div className="cv-r">{header.role}</div>
          <div className="cv-c">
            {header.contacts.split('\n').filter(Boolean).map((contact) => (
              <span key={contact}>{contact}</span>
            ))}
          </div>
        </div>
      </header>
      <div className={`cv-b ${side.length ? 'two' : ''}`}>
        <div>
          {main.map((section) => <CvSection key={section.id} layout={layout} section={section} />)}
        </div>
        {side.length > 0 && (
          <div>
            {side.map((section) => <CvSection key={section.id} layout={layout} section={section} />)}
          </div>
        )}
      </div>
    </div>
  )
}
