import { SectionOrder } from './SectionOrder'
import { useI18n } from '../../i18n/I18nProvider'
import { usePhotoUrl } from '../data/usePhotoUrl'
import { SectionSettings } from './SectionSettings'
import { CV_FONTS, DEFAULT_ACCENT_ON, LAYOUT_OPTIONS, patchLayout } from '@flowcv/cv'
import type { ContactKind, CvLayout, LayoutPatch, PlanRow } from '@flowcv/cv'
import { Check, Choice, ColorField, Group, Segment, Slider } from './layoutControls'
import { accentTargets, columnMode, DEFAULTS, optionLabel, type ColumnMode, type LayoutKey } from './layoutValues'

// Une section du CV ou une ligne du plan d'un template : seuls ses réglages comptent ici.
export type LayoutRow = Pick<PlanRow, 'title' | 'vis' | 'brk' | 'icon' | 'view'> & { col: string }

type Props<R extends LayoutRow> = {
  layout: CvLayout
  rows: R[]
  // Un template ne garde pas le texte libre du pied de page.
  withFooterText?: boolean
  onLayout: (change: (layout: CvLayout) => CvLayout) => void
  onRows: (change: (rows: R[]) => R[]) => void
}

type LinkStyle = 'underline' | 'blue' | 'icon'

const ACCENTS = [
  ['#1A1A1A', 'ink'],
  ['#86624A', 'sand'],
  ['#2F4B6E', 'slate'],
  ['#3C5A45', 'fir'],
  ['#7A2E3A', 'burgundy']
] as const

const LINK_STYLES = [['underline', 'linkUnderline'], ['blue', 'linkBlue'], ['icon', 'linkIcon']] as const
const FOOTER_PARTS = ['page', 'email', 'name'] as const

export function LayoutPanel<R extends LayoutRow>({ layout, rows, withFooterText = false, onLayout, onRows }: Props<R>) {
  const { locale, t } = useI18n()
  const { missing: photoMissing } = usePhotoUrl(layout.photo)
  const mode = columnMode(layout)
  const accented = accentTargets(layout)
  const values = { ...DEFAULTS, ...layout }
  const aside = values.headPos !== 'top'

  const patch = (changes: LayoutPatch) => onLayout((current) => patchLayout(current, changes))
  const label = (key: LayoutKey) => t(`editor.layout.labels.${key}`)
  const number = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)
  const list = (...parts: (string | false | undefined)[]) => {
    const text = parts.filter(Boolean).join(' · ')
    return text.charAt(0).toUpperCase() + text.slice(1)
  }
  const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

  // Reprendre la valeur d'origine retire le réglage : le CV retrouve exactement son rendu de départ.
  const put = (key: LayoutKey, value: unknown) =>
    patch({ [key]: key in DEFAULTS && DEFAULTS[key as keyof typeof DEFAULTS] === value ? null : value } as LayoutPatch)

  const named = (key: LayoutKey, options: readonly string[], group: string = key) => options.map((value) => [value, optionLabel(t, group, value)] as const)
  const segment = (key: LayoutKey, options: readonly string[]) => (
    <Segment label={label(key)} onChange={(value) => put(key, value)} options={named(key, options)} value={String(values[key])} />
  )
  const choice = (key: LayoutKey, options: readonly string[]) => (
    <Choice label={label(key)} onChange={(value) => put(key, value)} options={named(key, options)} value={String(values[key])} />
  )
  const check = (key: LayoutKey) => <Check checked={Boolean(values[key])} label={label(key)} onChange={(value) => put(key, value)} />
  const slider = (key: 'base' | 'name' | 'head' | 'roleSize' | 'entrySize' | 'lh' | 'gap' | 'mx' | 'my', value: number, min: number, max: number, step: number, unit: string, plus = '') => (
    <Slider label={label(key)} max={max} min={min} onChange={(next) => put(key, next)} shown={`${plus}${number(value)}${unit}`} step={step} value={value} />
  )

  const setColumns = (value: ColumnMode) => patch({ cols: value === 'one' ? 1 : 2, mix: value === 'mix' ? true : null })
  const setRow = (index: number, settings: Partial<LayoutRow>) => onRows((all) => all.map((row, i) => (i === index ? { ...row, ...settings } : row)))
  const setAccent = (target: (typeof accented)[number], on: boolean) => {
    const next = LAYOUT_OPTIONS.accentOn.filter((other) => (other === target ? on : (accented as readonly string[]).includes(other)))
    patch({ accentOn: next.join() === DEFAULT_ACCENT_ON.join() ? null : next })
  }

  const linkValue = (kind: ContactKind, style: LinkStyle, key: (typeof LINK_STYLES)[number][1]) => layout.linkFor?.[kind]?.[style] ?? values[key]
  const setLink = (kind: ContactKind, style: LinkStyle, on: boolean) =>
    patch({ linkFor: { ...layout.linkFor, [kind]: { ...layout.linkFor?.[kind], [style]: on } } })
  const setFooter = (part: Partial<NonNullable<CvLayout['footer']>>) => {
    const next = Object.fromEntries(Object.entries({ ...layout.footer, ...part }).filter(([, value]) => value))
    patch({ footer: Object.keys(next).length ? next : null })
  }

  const contactName = (kind: ContactKind) => optionLabel(t, 'contactKind', kind)
  const footerParts = FOOTER_PARTS.filter((part) => layout.footer?.[part])
  const changedRows = rows.filter((row) => row.view?.as)
  const width = Math.round(values.colW)

  return (
    <>
      <Group summary={list(layout.fmt, lower(optionLabel(t, 'lang', values.lang)), optionLabel(t, 'dateFmt', layout.dateFmt ?? 'typed').toLowerCase())} title={t('editor.layout.groups.document')}>
        {segment('fmt', ['A4', 'Letter'])}
        {segment('lang', LAYOUT_OPTIONS.lang)}
        <Choice label={label('dateFmt')} onChange={(value) => patch({ dateFmt: value === 'typed' ? null : value } as LayoutPatch)} options={named('dateFmt', ['typed', ...LAYOUT_OPTIONS.dateFmt])} value={layout.dateFmt ?? 'typed'} />
      </Group>

      <Group open summary={list(optionLabel(t, 'columns', mode), (mode !== 'one' || aside) && `${width} / ${100 - width}`)} title={t('editor.layout.groups.page')}>
        <Segment<ColumnMode> label={label('cols')} onChange={setColumns} options={(['one', 'two', 'mix'] as const).map((value) => [value, optionLabel(t, 'columns', value)])} value={mode} />
        <p className="mut small">{t('editor.layout.atsHint')}</p>
        {segment('headPos', LAYOUT_OPTIONS.headPos)}
        {(mode !== 'one' || aside) && <Slider label={label('colW')} max={80} min={50} onChange={(value) => put('colW', value)} shown={`${width} % · ${100 - width} %`} step={1} value={values.colW} />}
        <SectionOrder layout={layout} onRows={onRows} rows={rows} />
      </Group>

      <Group summary={list(`${number(layout.base)} pt`, `${lower(label('name'))} +${number(layout.name)}`)} title={t('editor.layout.groups.sizes')}>
        {slider('base', layout.base, 7, 14, 0.5, ' pt')}
        {slider('name', layout.name, 0, 30, 1, ' pt', '+')}
        {slider('roleSize', layout.roleSize ?? Math.round(layout.base * 0.3) / 2, 0, 14, 0.5, ' pt', '+')}
        {slider('head', layout.head, 0, 12, 0.5, ' pt', '+')}
        {slider('entrySize', values.entrySize, 0, 6, 0.5, ' pt', '+')}
      </Group>

      <Group summary={list(`${lower(label('lh'))} ${number(layout.lh)}`, `${number(layout.mx)} × ${number(layout.my)} mm`)} title={t('editor.layout.groups.spacing')}>
        {slider('lh', layout.lh, 1, 2, 0.02, '')}
        {slider('gap', layout.gap, 0, 30, 1, ' px')}
        {slider('mx', layout.mx, 5, 30, 1, ' mm')}
        {slider('my', layout.my, 5, 30, 1, ' mm')}
      </Group>

      <Group summary={list(optionLabel(t, 'entry', values.entry), lower(optionLabel(t, 'bullet', values.bullet)))} title={t('editor.layout.groups.entries')}>
        {segment('entry', LAYOUT_OPTIONS.entry)}
        {values.entry === 'full' && segment('datePos', ['below', 'right'])}
        {segment('dateOrder', LAYOUT_OPTIONS.dateOrder)}
        {segment('placePos', LAYOUT_OPTIONS.linePos)}
        {segment('subPos', LAYOUT_OPTIONS.linePos)}
        {segment('subStyle', LAYOUT_OPTIONS.textStyle)}
        {segment('dateStyle', LAYOUT_OPTIONS.textStyle)}
        {segment('placeStyle', LAYOUT_OPTIONS.textStyle)}
        {segment('bullet', LAYOUT_OPTIONS.bullet)}
        {check('indent')}
      </Group>

      <Group summary={list(optionLabel(t, 'hStyle', layout.hStyle), layout.caps && lower(label('caps')), values.hIcon !== 'none' && lower(label('hIcon')))} title={t('editor.layout.groups.titles')}>
        {choice('hStyle', LAYOUT_OPTIONS.hStyle)}
        <Segment label={label('caps')} onChange={(caps) => patch({ caps })} options={[[false, optionLabel(t, 'caps', 'no')], [true, optionLabel(t, 'caps', 'yes')]]} value={layout.caps} />
        {segment('hIcon', LAYOUT_OPTIONS.hIcon)}
      </Group>

      <Group summary={list(optionLabel(t, 'colorMode', values.colorMode), lower(optionLabel(t, 'zone', values.zone)))} title={t('editor.layout.groups.colors')}>
        {segment('zone', LAYOUT_OPTIONS.zone)}
        {segment('colorMode', LAYOUT_OPTIONS.colorMode)}
        <div className="ctl">
          <div className="lab">{label('accent')}</div>
          <div aria-label={label('accent')} className="sw" role="group">
            {ACCENTS.map(([value, name]) => {
              const on = layout.accent.toUpperCase() === value
              return <button aria-label={t(`editor.layout.accents.${name}`)} aria-pressed={on} className={on ? 'on' : ''} key={value} onClick={() => patch({ accent: value })} style={{ background: value }} type="button" />
            })}
          </div>
          <ColorField label={t('editor.layout.customColor')} onChange={(accent) => patch({ accent })} value={layout.accent} />
        </div>
        {values.colorMode === 'multi' && (
          <>
            <ColorField label={label('text')} onChange={(text) => patch({ text })} value={layout.text ?? '#1a1a1a'} />
            <ColorField label={label('bg')} onChange={(bg) => patch({ bg })} value={layout.bg ?? (values.zone === 'header' ? '#f1f1f1' : '#ffffff')} />
          </>
        )}
        {values.colorMode === 'image' && segment('pattern', LAYOUT_OPTIONS.pattern)}
        <fieldset className="cks">
          <legend className="lab">{label('accentOn')}</legend>
          {LAYOUT_OPTIONS.accentOn.map((target) => (
            <Check checked={(accented as readonly string[]).includes(target)} key={target} label={optionLabel(t, 'accentOn', target)} onChange={(on) => setAccent(target, on)} />
          ))}
        </fieldset>
      </Group>

      <Group summary={list(layout.font, layout.nameFont)} title={t('editor.layout.groups.fonts')}>
        <Choice label={label('font')} onChange={(font) => patch({ font } as LayoutPatch)} options={CV_FONTS.map((font) => [font, font])} value={layout.font} />
        <Choice label={label('nameFont')} onChange={(font) => patch({ nameFont: font || null } as LayoutPatch)} options={[['', t('editor.layout.nameFontSame')], ...CV_FONTS.map((font) => [font, font] as const)]} value={layout.nameFont ?? ''} />
      </Group>

      <Group summary={list(optionLabel(t, 'align', layout.align), `${lower(label('contact'))} : ${optionLabel(t, 'contact', values.contact).toLowerCase()}`)} title={t('editor.layout.groups.header')}>
        {segment('align', LAYOUT_OPTIONS.align)}
        {segment('nameStyle', LAYOUT_OPTIONS.nameStyle)}
        {segment('roleStyle', LAYOUT_OPTIONS.textStyle)}
        {segment('rolePos', LAYOUT_OPTIONS.linePos)}
        {choice('contact', LAYOUT_OPTIONS.contact)}
        {values.contact === 'icon' && choice('iconStyle', LAYOUT_OPTIONS.iconStyle)}
      </Group>

      <Group summary={layout.photo ? list(optionLabel(t, 'photoShape', values.photoShape), optionLabel(t, 'photoSize', values.photoSize)) : t('editor.layout.photoOff')} title={t('editor.layout.groups.photo')}>
        {check('photo')}
        {layout.photo && (
          <>
            {photoMissing && <p className="mut small">{t('editor.layout.photoNone')}</p>}
            {segment('photoPos', LAYOUT_OPTIONS.photoPos)}
            {segment('photoSize', LAYOUT_OPTIONS.photoSize)}
            {choice('photoShape', LAYOUT_OPTIONS.photoShape)}
            {check('photoGray')}
          </>
        )}
      </Group>

      <Group summary={list(t(values.linkUnderline ? 'editor.layout.underlined' : 'editor.layout.notUnderlined'), footerParts.length || layout.footer?.text ? lower(label('footer')) : t('editor.layout.footerNone'))} title={t('editor.layout.groups.links')}>
        {check('linkUnderline')}
        {check('linkBlue')}
        {check('linkIcon')}
        <div className="ctl">
          <div className="lab">{label('linkFor')}</div>
          <div className="lks">
            {LAYOUT_OPTIONS.contactKind.map((kind) => (
              <div className="lk" key={kind}>
                <span>{contactName(kind)}</span>
                {LINK_STYLES.map(([style, key]) => {
                  const name = t(`editor.layout.linkStyle.${style}`)
                  return <Check checked={linkValue(kind, style, key)} key={style} label={name} name={t('editor.layout.linkOf', { kind: contactName(kind), style: name })} onChange={(on) => setLink(kind, style, on)} />
                })}
              </div>
            ))}
          </div>
        </div>
        <fieldset className="cks">
          <legend className="lab">{label('footer')}</legend>
          {FOOTER_PARTS.map((part) => <Check checked={Boolean(layout.footer?.[part])} key={part} label={t(`editor.layout.footerParts.${part}`)} onChange={(on) => setFooter({ [part]: on })} />)}
        </fieldset>
        {withFooterText && (
          <div className="f">
            <label htmlFor="footer-text">{t('editor.layout.footerParts.text')}</label>
            <input className="in" id="footer-text" maxLength={200} onChange={(event) => setFooter({ text: event.target.value })} value={layout.footer?.text ?? ''} />
          </div>
        )}
      </Group>

      <Group
        summary={changedRows.length ? changedRows.map((row) => `${row.title} : ${t(`editor.layout.view.modes.${row.view!.as!}`).toLowerCase()}`).join(' · ') : t('editor.layout.view.untouched')}
        title={t('editor.layout.groups.sections')}
      >
        {rows.map((row, index) => (
          <details className="sec" key={index}>
            <summary className="sect">{row.title || t('editor.content.untitled')}</summary>
            <SectionSettings icons={values.hIcon !== 'none'} onChange={(settings) => setRow(index, settings)} row={row} />
          </details>
        ))}
      </Group>
    </>
  )
}
