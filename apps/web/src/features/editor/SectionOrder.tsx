import type { CvLayout } from '@flowcv/cv'
import { columnMode } from './layoutValues'
import { Icon } from '../../components/Icon'
import type { LayoutRow } from './LayoutPanel'
import { useI18n } from '../../i18n/I18nProvider'

type Props<R extends LayoutRow> = { layout: CvLayout; rows: R[]; onRows: (change: (rows: R[]) => R[]) => void }

const swap = <R,>(rows: R[], from: number, to: number) => rows.map((row, index) => (index === from ? rows[to]! : index === to ? rows[from]! : row))

// L'ordre dans chaque colonne. Une ligne échange sa place avec la voisine de sa propre colonne.
export function SectionOrder<R extends LayoutRow>({ layout, rows, onRows }: Props<R>) {
  const { t } = useI18n()
  const mode = columnMode(layout)
  const indexed = rows.map((row, index) => ({ row, index }))
  const set = (index: number, patch: Partial<LayoutRow>) => onRows((list) => list.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  const isSide = (row: R) => row.col === 'side'

  const list = (label: string, entries: typeof indexed) => (
    <div className="ctl">
      <div className="lab">{label}</div>
      <ul aria-label={label} className="ord">
        {entries.map(({ row, index }, position) => {
          const title = row.title || t('editor.content.untitled')
          const before = entries[position - 1]?.index
          const after = entries[position + 1]?.index
          return (
            <li className={row.vis ? '' : 'off'} key={index}>
              <span className="grow">{title}</span>
              {mode === 'mix' && (
                <select aria-label={t('editor.layout.widthOf', { title })} className="in" onChange={(event) => set(index, { col: event.target.value as LayoutRow['col'] })} value={row.col}>
                  <option value="full">{t('editor.layout.width.full')}</option>
                  <option value="main">{t('editor.layout.width.main')}</option>
                  <option value="side">{t('editor.layout.width.side')}</option>
                </select>
              )}
              {mode === 'two' && (
                <button aria-label={t(isSide(row) ? 'editor.layout.toMain' : 'editor.layout.toSide', { title })} className="ib" onClick={() => set(index, { col: isSide(row) ? 'main' : 'side' })} type="button">
                  <span aria-hidden="true">{isSide(row) ? '←' : '→'}</span>
                </button>
              )}
              <button aria-label={t('editor.content.moveUp', { title })} className="ib" disabled={before === undefined} onClick={() => onRows((all) => swap(all, index, before!))} type="button"><Icon name="up" /></button>
              <button aria-label={t('editor.content.moveDown', { title })} className="ib" disabled={after === undefined} onClick={() => onRows((all) => swap(all, index, after!))} type="button"><Icon name="down" /></button>
              <button aria-label={t(row.vis ? 'editor.content.hide' : 'editor.content.show', { title })} aria-pressed={!row.vis} className="ib" onClick={() => set(index, { vis: !row.vis })} type="button"><Icon name={row.vis ? 'eye' : 'eyeoff'} /></button>
            </li>
          )
        })}
      </ul>
    </div>
  )

  if (!rows.length) return null
  if (mode !== 'two') return list(t('editor.layout.order'), indexed)
  return (
    <>
      {list(t('editor.layout.mainColumn'), indexed.filter(({ row }) => !isSide(row)))}
      {list(t('editor.layout.sideColumn'), indexed.filter(({ row }) => isSide(row)))}
    </>
  )
}
