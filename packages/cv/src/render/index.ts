import { shownDate } from './dates'
import { sheetBackground } from './background'
import type { CvLayout } from '../schema/layout'
import { contactKind, sectionKind } from './kinds'
import { cvBaseCss, cvExtraCss } from './css'
import { paginateScript } from './paginate'
import { icon } from './icons'
import { arrange, orderedSections } from './order'
import { palette, readableOn, safeAccent } from './colors'
import type { CvDocument } from '../schema/document'
import { CV_FONTS, DEFAULT_ACCENT_ON, LAYOUT_OPTIONS } from '../schema/layout'
import { linkHref, linkText, shortAddress, type CvLink } from '../schema/links'

export { sectionKind } from './kinds'
export { shownDate } from './dates'
export { paginateSheet } from './paginate'
export { hasColumns, orderedSections } from './order'

export const MM = 3.7795
const GAP = 28
const PHOTO_WIDTH = { xs: 64, s: 88, m: 112, l: 136, xl: 168 }
const fonts: ReadonlySet<string> = new Set(CV_FONTS)

export const cvSheetCss = cvBaseCss + cvExtraCss

type Section = CvDocument['sections'][number]
type Item = Section['items'][number]
type Context = { layout: CvLayout; clickable: boolean; extra: boolean }

export function sheetSize(fmt: string) {
  return fmt === 'A4' ? { width: 794, height: 1123 } : { width: 816, height: 1056 }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character)
}

function safeFont(value: string) {
  return fonts.has(value) ? value : 'Source Sans 3'
}

function safeClass(value: string, allowed: readonly string[], fallback: string) {
  return allowed.includes(value) ? value : fallback
}

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

const ORIGINAL_KEYS = new Set(['fmt', 'cols', 'font', 'base', 'name', 'head', 'lh', 'mx', 'my', 'gap', 'datePos', 'hStyle', 'caps', 'accent', 'align', 'photo'])

// Un CV sans nouveau réglage passe par le rendu d'origine, au caractère près.
function usesNewSettings({ layout, sections }: CvDocument) {
  return Object.entries(layout).some(([key, value]) => value !== undefined && !ORIGINAL_KEYS.has(key))
    || !['line', 'fill', 'plain'].includes(layout.hStyle) || layout.align === 'right'
    || sections.some((section) => section.vis && (section.brk || section.icon || section.view))
}

export function hasFooter({ footer }: CvLayout) {
  return Boolean(footer && (footer.page || footer.email || footer.name || footer.text?.trim()))
}

// Les pages sont découpées par paginateSheet dès qu'un réglage dépend de leur hauteur.
export function managesPages({ layout, sections }: CvDocument) {
  return hasFooter(layout) || (layout.zone !== undefined && layout.zone !== 'page')
    || layout.colorMode === 'multi' || layout.colorMode === 'image'
    || sections.some((section) => section.vis && section.brk)
}

export function usedFonts({ layout }: CvDocument) {
  return [...new Set([safeFont(layout.font), ...(layout.nameFont ? [layout.nameFont] : [])])]
}

// Les lignes encore vides dans l'éditeur n'apparaissent pas.
function shownLinks(links: CvLink[] | undefined) {
  return (links ?? []).filter((link) => linkText(link))
}

function renderLink(link: CvLink, { layout, clickable }: Context) {
  const href = linkHref(link.url)
  const text = escapeHtml(linkText(link))
  const kind = contactKind(linkText(link), link.url)
  const own = kind === 'place' ? undefined : layout.linkFor?.[kind]
  const style = classes((own?.underline ?? layout.linkUnderline) === false && 'plain', (own?.blue ?? layout.linkBlue) && 'blue')
  const mark = href && (own?.icon ?? layout.linkIcon) ? icon('link').replace('cv-ic', 'cv-ic cv-li') : ''
  return href && clickable
    ? `<a${style ? ` class="${style}"` : ''} href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${text}${mark}</a>`
    : text + mark
}

function styled(tag: 'i' | 'span', className: string, style: string | undefined, text: string) {
  const all = classes(className, style)
  return `<${tag}${all ? ` class="${all}"` : ''}>${escapeHtml(text)}</${tag}>`
}

function renderWhen(item: Item, layout: CvLayout) {
  if (!item.d) return ''
  const date = styled('span', '', layout.dateStyle, shownDate(item.d, layout))
  const place = item.l ? styled('span', layout.placePos === 'below' ? 'cv-bl' : '', layout.placeStyle, item.l) : ''
  if (!place) return date
  if (layout.placePos === 'below') return layout.dateOrder === 'place' ? `${place}<span class="cv-bl">${date}</span>` : date + place
  return layout.dateOrder === 'place' ? `${place} | ${date}` : `${date} | ${place}`
}

function renderHeading(item: Item, section: Section, { layout, extra }: Context) {
  if (!item.h) return ''
  const position = safeClass(layout.datePos, ['below', 'right'], 'below')
  if (!extra) {
    return `<div class="cv-ih ${position}"><div><b>${escapeHtml(item.h)}</b>${item.s ? `, <i>${escapeHtml(item.s)}</i>` : ''}</div>${item.d ? `<span class="cv-d">${escapeHtml(item.d)}${item.l ? ` | ${escapeHtml(item.l)}` : ''}</span>` : ''}</div>`
  }
  const employerFirst = section.view?.order === 'employer' && item.s && !section.view.group
  const [first, second] = employerFirst ? [item.s!, item.h] : [item.h, section.view?.group ? '' : item.s]
  const below = layout.subPos === 'below'
  const subtitle = second ? styled('i', classes('cv-su', below && 'cv-bl'), layout.subStyle, second) : ''
  const when = layout.entry === 'columns' ? '' : renderWhen(item, layout)
  return `<div class="cv-ih ${position}"><div><b>${escapeHtml(first)}</b>${subtitle ? (below ? subtitle : `, ${subtitle}`) : ''}</div>${when ? `<span class="cv-d">${when}</span>` : ''}</div>`
}

function renderItem(item: Item, section: Section, context: Context) {
  const { layout, extra } = context
  const heading = renderHeading(item, section, context)
  const text = item.t ? `<p>${escapeHtml(item.t)}</p>` : ''
  const list = extra && layout.bullet === 'dash' ? '<ul class="dash">' : '<ul>'
  const bullets = item.b?.length ? `${list}${item.b.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''
  const keyword = item.k ? `<p class="cv-k">${escapeHtml(item.k)}</p>` : ''
  const links = shownLinks(item.links).map((link) => renderLink(link, context)).join(' · ')
  const body = `${text}${bullets}${keyword}${links ? `<p class="cv-l">${links}</p>` : ''}`
  const inner = heading + (extra && layout.indent && body ? `<div class="cv-in">${body}</div>` : body)
  // Une rubrique sans aucune date, comme un profil, garde toute la largeur.
  if (extra && layout.entry === 'columns' && section.items.some((other) => other.h && other.d)) {
    return `<div class="cv-i cols"><div class="cv-d">${item.h ? renderWhen(item, layout) : ''}</div><div>${inner}</div></div>`
  }
  return `<div class="cv-i">${inner}</div>`
}

// Coupe « React, AWS (S3, EC2) » sans toucher aux parenthèses.
function splitTerms(value: string) {
  return value.split(/[,;•·](?![^(]*\))/).map((term) => term.trim()).filter(Boolean)
}

// Tout le texte d'un élément sur une ligne : aucun affichage n'en perd.
function inlineItem(item: Item, context: Context) {
  const when = item.h ? [item.d && shownDate(item.d, context.layout), item.d && item.l].filter(Boolean).join(', ') : ''
  const rest = [
    ...[item.h ? item.s : undefined, item.t, ...(item.b ?? []), item.k].filter((text): text is string => Boolean(text)).map(escapeHtml),
    ...shownLinks(item.links).map((link) => renderLink(link, context))
  ].join(', ')
  const label = item.h ? `<b>${escapeHtml(item.h)}</b>${when ? ` (${escapeHtml(when)})` : ''}` : ''
  return { label, rest, text: label && rest ? `${label} : ${rest}` : label || rest }
}

function renderLevel(level: number | undefined, as: 'text' | 'dots' | 'bars') {
  if (!level) return ''
  if (as === 'text') return `<span>${level}/5</span>`
  if (as === 'bars') return `<span class="cv-bar" aria-hidden="true"><i style="width:${level * 20}%"></i></span>`
  return `<span class="cv-dots" aria-hidden="true">${[1, 2, 3, 4, 5].map((step) => `<i${step <= level ? ' class="on"' : ''}></i>`).join('')}</span>`
}

function renderItems(section: Section, context: Context) {
  const { view, items } = section
  const grid = (content: string, columns: number) => `<div class="cv-grid" style="--cv-n:${view?.n ?? columns}">${content}</div>`
  switch (view?.as) {
    case 'grid':
      return grid(items.map((item) => renderItem(item, section, context)).join(''), 2)
    case 'rows':
      return items.map((item) => `<div class="cv-i tight"><div class="cv-ro">${inlineItem(item, context).text}</div></div>`).join('')
    case 'compact':
      return `<div class="cv-i"><div class="cv-ro">${items.map((item) => inlineItem(item, context).text).filter(Boolean).join(view.sep === 'comma' ? ', ' : ' • ')}</div></div>`
    case 'chips':
      return items.map((item) => {
        const { label, rest } = inlineItem({ ...item, links: undefined }, context)
        const links = shownLinks(item.links).map((link) => renderLink(link, context))
        const terms = rest ? [item.s, item.t, ...(item.b ?? []), item.k].flatMap((text) => (text ? splitTerms(text) : [])).map(escapeHtml) : []
        const chips = [...(terms.length ? [] : [label]), ...terms, ...links].filter(Boolean).map((term) => `<span class="cv-chip">${term}</span>`).join(' ')
        return `<div class="cv-i tight"><div class="cv-ro cv-chips">${terms.length ? label : ''} ${chips}</div></div>`
      }).join('')
    case 'levels':
      return grid(items.map((item) => `<div class="cv-i tight"><div class="cv-ro cv-lv"><span>${inlineItem(item, context).text}</span>${renderLevel(item.lv, view.level ?? 'dots')}</div></div>`).join(''), 1)
    default:
      return items.map((item, index) => {
        const heading = view?.group && item.h && item.s && item.s !== items[index - 1]?.s ? `<div class="cv-g">${escapeHtml(item.s)}</div>` : ''
        return heading + renderItem(item, section, context)
      }).join('')
  }
}

function renderSection(section: Section, context: Context) {
  const { layout, extra } = context
  const style = safeClass(layout.hStyle, LAYOUT_OPTIONS.hStyle, 'plain')
  const caps = layout.caps ? ' up' : ''
  const mark = layout.hIcon && layout.hIcon !== 'none' ? icon(section.icon ?? sectionKind(section.title), layout.hIcon === 'solid') : ''
  const title = section.view?.title === false ? '' : `<h3 class="cv-h ${style}${caps}">${mark}${escapeHtml(section.title)}</h3>`
  const content = extra ? renderItems(section, context) : section.items.map((item) => renderItem(item, section, context)).join('')
  return `<section class="cv-s${section.brk ? ' brk' : ''}">${title}${content}</section>`
}

function renderContacts({ header }: CvDocument, context: Context) {
  const { layout, extra } = context
  const lines = header.contacts.split('\n').filter(Boolean)
  const links = shownLinks(header.links)
  if (!extra) return [...lines.map(escapeHtml), ...links.map((link) => renderLink(link, context))].map((contact) => `<span>${contact}</span>`).join('')
  const contacts = [
    ...lines.map((line) => {
      const kind = contactKind(line)
      const url = kind === 'phone' ? `tel:${line.replace(/[^\d+]/g, '')}` : line
      // Un contact écrit en texte ne devient un lien que si son réglage le demande.
      const link = kind !== 'place' && layout.linkFor?.[kind] && linkHref(url)
      return { kind, html: link ? renderLink({ label: line, url }, context) : escapeHtml(line) }
    }),
    ...links.map((link) => ({ kind: contactKind(linkText(link), link.url), html: renderLink(link, context) }))
  ]
  const style = layout.iconStyle ?? 'outline'
  const filled = ['solid', 'circleFill', 'squareFill'].includes(style)
  const separator = { bullet: '•', bar: '|', slash: '/' }[layout.contact as string]
  return contacts.map(({ kind, html }) => `<span class="cv-ct">${layout.contact === 'icon' ? `<span class="cv-ib ${style}">${icon(kind, filled)}</span>` : ''}<span>${html}</span></span>`)
    .join(separator ? `<span class="cv-sp"> ${separator} </span>` : ' ')
}

function photoStyle({ photoSize = 'm', photoShape }: CvLayout) {
  const width = PHOTO_WIDTH[photoSize]
  const portrait = !photoShape || photoShape.startsWith('portrait')
  const radius = photoShape === 'round' ? '50%' : photoShape === 'rounded' || photoShape === 'portraitRounded' ? '12px' : '0'
  return [`--cv-pw:${width}px`, `--cv-phh:${portrait ? Math.round(width * 136 / 112) : width}px`, `--cv-pr:${radius}`]
}

function renderHeader(document: CvDocument, context: Context, photoUrl: string | undefined, zone: string) {
  const { header, layout } = document
  const { extra } = context
  const { head, aside } = arrange(document)
  const align = safeClass(layout.align, LAYOUT_OPTIONS.align, 'left')
  const initials = header.name.split(/\s+/).map((word) => word[0] ?? '').join('').slice(0, 2)
  const portrait = photoUrl ? `<img src="${escapeHtml(photoUrl)}" alt="">` : escapeHtml(initials)
  const photoClass = extra ? classes('cv-ph', (layout.photoPos ?? 'right') === 'right' && !aside && 'right', layout.photoGray && 'gray') : 'cv-ph'
  const photo = layout.photo ? `<div class="${photoClass}">${portrait}</div>` : ''
  const nameClass = extra ? classes('cv-n', layout.nameStyle) : 'cv-n'
  const roleClass = extra ? classes('cv-r', layout.roleStyle) : 'cv-r'
  const names = `<div class="${nameClass}">${escapeHtml(header.name)}</div><div class="${roleClass}">${escapeHtml(header.role)}</div>`
  const profile = head.map((section) => renderSection(section, context)).join('')
  const stack = aside || (layout.photo && layout.photoPos === 'top')
  const headClass = extra ? classes('cv-hd', align, stack && 'stack', zone && !aside && 'zone') : `cv-hd ${align}`
  return `<header class="${headClass}"${zone && !aside ? ` style="${zone}"` : ''}>${photo}<div>${layout.rolePos === 'same' ? `<div class="cv-nr">${names}</div>` : names}<div class="cv-c">${renderContacts(document, context)}</div>${profile ? `<div class="cv-hp">${profile}</div>` : ''}</div></header>`
}

function renderFooter({ header, layout }: CvDocument) {
  const { footer } = layout
  if (!footer || !hasFooter(layout)) return ''
  const email = [...header.contacts.split('\n'), ...shownLinks(header.links).map((link) => shortAddress(link.url))].find((contact) => contactKind(contact) === 'email')
  const parts = [footer.name && header.name, footer.email && email, footer.text?.trim()].filter((part): part is string => Boolean(part))
  return `<div class="cv-ft">${parts.map((part) => `<span>${escapeHtml(part)}</span>`).join(' ')}${footer.page ? ' <span class="cv-pn">1 / 1</span>' : ''}</div>`
}

function surfaceStyle({ bg, ink, accent }: { bg: string; ink: string; accent: string }) {
  return [`--cv-ac:${accent}`, `--cv-ink:${ink}`, `--cv-bg:${bg}`, `--cv-on:${readableOn(accent)}`]
}

export type SheetOptions = { minHeight?: number; links?: boolean; photoUrl?: string }

export function renderCvSheet(document: CvDocument, options: SheetOptions = {}) {
  const { layout } = document
  const { width, height } = sheetSize(layout.fmt)
  const fontSize = (layout.base * 4) / 3
  const photoUrl = layout.photo ? options.photoUrl : undefined
  const extra = usesNewSettings(document) || Boolean(photoUrl)
  const context: Context = { layout, extra, clickable: options.links ?? true }
  const { aside, bands } = arrange(document)
  const colors = palette(layout)
  const minHeight = options.minHeight ?? height
  const marginX = layout.mx * MM
  const marginY = layout.my * MM
  const sideWidth = Math.round((width - 2 * marginX - GAP) * (1 - (layout.colW ?? 61.8) / 100))
  const style = [
    `width:${width}px`,
    `min-height:${minHeight}px`,
    `padding:${marginY}px ${marginX}px`,
    `font-family:'${safeFont(layout.font)}', sans-serif`,
    `font-size:${fontSize}px`,
    `line-height:${layout.lh}`,
    `--cv-ac:${safeAccent(layout.accent)}`,
    `--cv-gap:${layout.gap}px`,
    `--cv-h:${fontSize + (layout.head * 4) / 3}px`,
    `--cv-name:${fontSize + (layout.name * 4) / 3 + 10}px`
  ]
  const bottom = Math.max(marginY, hasFooter(layout) ? 34 : 0)
  if (extra) {
    style.push(...surfaceStyle(colors.page), `--cv-mx:${marginX}px`, `--cv-my:${marginY}px`, `--cv-fh:${bottom}px`, `--cv-side:${sideWidth}px`, ...photoStyle(layout))
    if (layout.nameFont) style.push(`--cv-nf:'${layout.nameFont}', sans-serif`)
    if (layout.roleSize !== undefined) style.push(`--cv-role:${fontSize + (layout.roleSize * 4) / 3}px`)
    if (layout.entrySize !== undefined) style.push(`--cv-eh:${fontSize + (layout.entrySize * 4) / 3}px`)
    if (layout.colW !== undefined) style.push(`--cv-cols:minmax(0,${layout.colW}fr) minmax(0,${100 - layout.colW}fr)`)
    const background = sheetBackground(layout, { width, height, colors, asideWidth: aside ? marginX + sideWidth + GAP / 2 : 0 })
    if (background) style.push(background)
  }
  const zone = layout.zone === 'header' ? [...surfaceStyle(colors.header), ...sheetHeaderBackground(document)].join(';') : ''
  const accents = layout.accentOn
  const pageClass = extra
    ? classes('pg x', managesPages(document) && 'managed', layout.colorMode === 'multi' && 'ink',
      ...(accents ? LAYOUT_OPTIONS.accentOn.map((target) => {
        const original = (DEFAULT_ACCENT_ON as readonly string[]).includes(target)
        return accents.includes(target) ? !original && `on-${target}` : original && `no-${target}`
      }) : []))
    : 'pg'
  const data = managesPages(document) ? ` data-top="${marginY}" data-bottom="${bottom}"` : ''
  const sections = (list: Section[]) => list.map((section) => renderSection(section, context)).join('')
  const header = renderHeader(document, context, photoUrl, zone)
  const body = aside
    ? `<div class="cv-as ${layout.headPos}"><div class="cv-ac${zone ? ' zone' : ''}"${zone ? ` style="${zone}"` : ''}>${header}${sections(bands[0]!.side)}</div><div>${sections(bands[0]!.main)}</div></div>`
    : header + bands.map(({ main, side }) => `<div class="cv-b${side.length ? ' two' : ''}"><div>${sections(main)}</div>${side.length ? `<div>${sections(side)}</div>` : ''}</div>`).join('')
  return `<div class="${pageClass}" style="${style.join(';')}"${data}>${body}${renderFooter(document)}</div>`
}

function sheetHeaderBackground({ layout }: CvDocument) {
  // Sur le côté, la couleur couvre toute la hauteur : elle est peinte par la feuille.
  if (layout.headPos === 'left' || layout.headPos === 'right') return []
  return [sheetBackground(layout, { width: 0, height: 0, colors: palette(layout), asideWidth: 0, headerOnly: true })]
}

export function renderCvHtml(document: CvDocument, options: { fontCss: string; photoUrl?: string }) {
  const { layout } = document
  const format = layout.fmt === 'A4' ? 'A4' : 'Letter'
  const { height } = sheetSize(format)
  const sheet = renderCvSheet(document, { minHeight: height, photoUrl: options.photoUrl })
  const css = sheet.startsWith('<div class="pg x') ? cvSheetCss : cvBaseCss
  const script = managesPages(document) ? paginateScript(height) : ''
  return `<!doctype html><html${layout.lang ? ` lang="${layout.lang}"` : ''}><head><meta charset="utf-8"><style>${options.fontCss}${css}@page { size: ${format}; margin: 0 } html,body{margin:0}</style></head><body>${sheet}${script}</body></html>`
}

// `addresses` ajoute la cible derrière un libellé, pour qu'une comparaison montre une adresse changée.
export function extractCvText(document: CvDocument, options: { addresses?: boolean } = {}) {
  const text = (link: CvLink) => {
    const shown = linkText(link)
    const url = link.url.trim()
    return options.addresses && url && shown !== shortAddress(url) ? `${shown} (${url})` : shown
  }
  const output = [document.header.name, document.header.role, ...document.header.contacts.split('\n').filter(Boolean), ...shownLinks(document.header.links).map(text)]
  for (const section of orderedSections(document)) {
    output.push('', document.layout.caps ? section.title.toUpperCase() : section.title)
    for (const item of section.items) {
      if (item.h) output.push(item.h + (item.s ? `, ${item.s}` : ''))
      if (item.d) output.push(item.d + (item.l ? ` | ${item.l}` : ''))
      if (item.t) output.push(item.t)
      for (const bullet of item.b ?? []) output.push(`• ${bullet}`)
      if (item.k) output.push(item.k)
      const links = shownLinks(item.links).map(text).join(' · ')
      if (links) output.push(links)
    }
  }
  const footer = document.layout.footer?.text?.trim()
  if (footer) output.push('', footer)
  return output
}

function ascii(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_')
}

export function exportFileName(input: { kind: string; title: string; company?: string | null }, personName: string) {
  const base = input.kind === 'base' ? 'base' : input.company || input.title
  return ['CV', ascii(personName), ascii(base)].filter(Boolean).join('_') + '.pdf'
}
