import type { CvDocument } from '@flowcv/cv'
import { useI18n } from '../../i18n/I18nProvider'

type Layout = CvDocument['layout']
type Key = keyof Layout
type Update = (change: (document: CvDocument) => CvDocument) => void

const ACCENTS = [
  ['#1A1A1A', 'ink'],
  ['#86624A', 'sand'],
  ['#2F4B6E', 'slate'],
  ['#3C5A45', 'fir'],
  ['#7A2E3A', 'burgundy']
] as const

export function LayoutPanel({ layout, update }: { layout: Layout; update: Update }) {
  const { t } = useI18n()
  const label = (key: Key) => t(`editor.layout.labels.${key}`)
  const set = <K extends Key>(key: K, value: Layout[K]) => update((doc) => ({ ...doc, layout: { ...doc.layout, [key]: value } }))

  const segment = <K extends Key>(key: K, options: [Layout[K], string][]) => (
    <div aria-label={label(key)} className="seg" role="group">
      {options.map(([value, label]) => (
        <button aria-pressed={layout[key] === value} className={layout[key] === value ? 'on' : ''} key={label} onClick={() => set(key, value)} type="button">{label}</button>
      ))}
    </div>
  )

  const slider = (key: 'base' | 'name' | 'head' | 'lh' | 'gap' | 'mx' | 'my', min: number, max: number, step: number, unit: string) => (
    <div className="sl">
      <label className="lab" htmlFor={`l-${key}`}>{label(key)}</label>
      <output htmlFor={`l-${key}`}>{key === 'name' || key === 'head' ? '+' : ''}{layout[key]}{unit}</output>
      <input id={`l-${key}`} max={max} min={min} onChange={(event) => set(key, Number(event.target.value))} step={step} type="range" value={layout[key]} />
    </div>
  )

  return (
    <>
      <div className="grp"><h3>{t('editor.layout.document')}</h3><div className="lab">{t('editor.layout.pageFormat')}</div>{segment('fmt', [['A4', 'A4'], ['Letter', 'US Letter']])}</div>
      <div className="grp">
        <h3>{t('editor.layout.columns')}</h3>
        {segment('cols', [[1, t('editor.layout.oneColumn')], [2, t('editor.layout.twoColumns')]])}
        <p className="mut small">{t('editor.layout.atsHint')}</p>
      </div>
      <div className="grp">
        <h3>{t('editor.layout.typography')}</h3>
        <div className="lab">{t('editor.layout.font')}</div>
        {segment('font', [['Source Sans 3', 'Source Sans'], ['Inter', 'Inter'], ['Lora', 'Lora'], ['Josefin Sans', 'Josefin']])}
        {slider('base', 8, 12, 0.5, ' pt')}{slider('name', 0, 20, 1, ' pt')}{slider('head', 0, 6, 0.5, ' pt')}
      </div>
      <div className="grp"><h3>{t('editor.layout.spacing')}</h3>{slider('lh', 1, 1.6, 0.02, '')}{slider('gap', 2, 16, 1, ' px')}{slider('mx', 8, 28, 1, ' mm')}{slider('my', 8, 28, 1, ' mm')}</div>
      <div className="grp"><h3>{t('editor.layout.entries')}</h3><div className="lab">{t('editor.layout.datesAndPlace')}</div>{segment('datePos', [['below', t('editor.layout.datesBelow')], ['right', t('editor.layout.datesRight')]])}</div>
      <div className="grp"><h3>{t('editor.layout.sectionTitles')}</h3>{segment('hStyle', [['line', t('editor.layout.line')], ['fill', t('editor.layout.fill')], ['plain', t('editor.layout.plain')]])}{segment('caps', [[false, t('editor.layout.normal')], [true, t('editor.layout.caps')]])}</div>
      <div className="grp">
        <h3>{t('editor.layout.color')}</h3>
        <div aria-label={t('editor.layout.accentGroup')} className="sw" role="group">
          {ACCENTS.map(([value, name]) => (
            <button aria-label={t(`editor.layout.accents.${name}`)} aria-pressed={layout.accent === value} className={layout.accent === value ? 'on' : ''} key={value} onClick={() => set('accent', value)} style={{ background: value }} type="button" />
          ))}
        </div>
      </div>
      <div className="grp"><h3>{t('editor.layout.header')}</h3>{segment('align', [['left', t('editor.layout.alignLeft')], ['center', t('editor.layout.alignCenter')]])}{segment('photo', [[true, t('editor.layout.withPhoto')], [false, t('editor.layout.withoutPhoto')]])}</div>
    </>
  )
}
