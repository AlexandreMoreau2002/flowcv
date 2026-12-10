import type { CvDocument } from '../schema/document'

const MM = 3.7795
const fonts = new Set(['Source Sans 3', 'Inter', 'Lora', 'Josefin Sans'])

type Section = CvDocument['sections'][number]
type Item = Section['items'][number]

export function sheetSize(fmt: string) {
  return fmt === 'A4' ? { width: 794, height: 1123 } : { width: 816, height: 1056 }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character)
}

function safeAccent(value: string) {
  return /^#[0-9a-f]{3,8}$/i.test(value) ? value : '#1a1a1a'
}

function safeFont(value: string) {
  return fonts.has(value) ? value : 'Source Sans 3'
}

function safeClass(value: string, allowed: string[], fallback: string) {
  return allowed.includes(value) ? value : fallback
}

function renderItem(item: Item, layout: CvDocument['layout']) {
  const heading = item.h
    ? `<div class="cv-ih ${safeClass(layout.datePos, ['below', 'right'], 'below')}"><div><b>${escapeHtml(item.h)}</b>${item.s ? `, <i>${escapeHtml(item.s)}</i>` : ''}</div>${item.d ? `<span class="cv-d">${escapeHtml(item.d)}${item.l ? ` | ${escapeHtml(item.l)}` : ''}</span>` : ''}</div>`
    : ''
  const text = item.t ? `<p>${escapeHtml(item.t)}</p>` : ''
  const bullets = item.b?.length ? `<ul>${item.b.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''
  const keyword = item.k ? `<p class="cv-k">${escapeHtml(item.k)}</p>` : ''
  return `<div class="cv-i">${heading}${text}${bullets}${keyword}</div>`
}

function renderSection(section: Section, layout: CvDocument['layout']) {
  const style = safeClass(layout.hStyle, ['line', 'fill', 'plain'], 'plain')
  const caps = layout.caps ? ' up' : ''
  return `<section class="cv-s"><h3 class="cv-h ${style}${caps}">${escapeHtml(section.title)}</h3>${section.items.map((item) => renderItem(item, layout)).join('')}</section>`
}

export function renderCvSheet(document: CvDocument, options: { minHeight?: number } = {}) {
  const { header, layout } = document
  const { width } = sheetSize(layout.fmt)
  const fontSize = (layout.base * 4) / 3
  const visible = document.sections.filter((section) => section.vis)
  const twoColumns = layout.cols === 2
  const main = twoColumns ? visible.filter((section) => section.col === 'main') : visible
  const side = twoColumns ? visible.filter((section) => section.col === 'side') : []
  const initials = header.name.split(/\s+/).map((word) => word[0] ?? '').join('').slice(0, 2)
  const minHeight = options.minHeight ?? sheetSize(layout.fmt).height
  const style = [
    `width:${width}px`,
    `min-height:${minHeight}px`,
    `padding:${layout.my * MM}px ${layout.mx * MM}px`,
    `font-family:'${safeFont(layout.font)}', sans-serif`,
    `font-size:${fontSize}px`,
    `line-height:${layout.lh}`,
    `--cv-ac:${safeAccent(layout.accent)}`,
    `--cv-gap:${layout.gap}px`,
    `--cv-h:${fontSize + (layout.head * 4) / 3}px`,
    `--cv-name:${fontSize + (layout.name * 4) / 3 + 10}px`
  ].join(';')
  const align = safeClass(layout.align, ['left', 'center'], 'left')
  const photo = layout.photo ? `<div class="cv-ph">${escapeHtml(initials)}</div>` : ''
  const contacts = header.contacts.split('\n').filter(Boolean).map((contact) => `<span>${escapeHtml(contact)}</span>`).join('')
  const body = main.map((section) => renderSection(section, layout)).join('')
  const sidebar = side.length ? `<div>${side.map((section) => renderSection(section, layout)).join('')}</div>` : ''
  return `<div class="pg" style="${style}"><header class="cv-hd ${align}">${photo}<div><div class="cv-n">${escapeHtml(header.name)}</div><div class="cv-r">${escapeHtml(header.role)}</div><div class="cv-c">${contacts}</div></div></header><div class="cv-b${side.length ? ' two' : ''}"><div>${body}</div>${sidebar}</div></div>`
}

export const cvSheetCss = `
.pg { position: relative; box-sizing: border-box; background: #fff; color: #1a1a1a; text-align: left; }
.cv-hd { display: flex; align-items: flex-start; gap: 24px; margin-bottom: calc(var(--cv-gap) * 2.2); }
.cv-hd > div { flex: 1; }
.cv-hd.center { text-align: center; }
.cv-hd.center .cv-c { justify-content: center; }
.cv-ph { order: 2; display: grid; flex: none !important; width: 112px; height: 136px; place-items: center; background: linear-gradient(150deg, #d2ba9c, #b28c6e); color: #fff; font: 600 34px "Josefin Sans"; }
.cv-n { color: var(--cv-ac); font-size: var(--cv-name); font-weight: 700; line-height: 1.1; }
.cv-r { margin-top: 2px; font-size: 1.15em; }
.cv-c { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 8px; font-size: .92em; }
.cv-b.two { display: grid; grid-template-columns: 1.62fr 1fr; gap: 28px; }
.cv-s { margin-bottom: calc(var(--cv-gap) * 1.6); }
.cv-h { margin: 0 0 calc(var(--cv-gap) * .8); padding-bottom: 2px; color: var(--cv-ac); font-family: inherit; font-size: var(--cv-h); font-weight: 700; letter-spacing: 0; line-height: 1.25; }
.cv-h.line { border-bottom: 2px solid var(--cv-ac); }
.cv-h.fill { padding: 3px 8px; background: color-mix(in srgb, var(--cv-ac) 12%, #fff); }
.cv-h.up { font-size: calc(var(--cv-h) * .86); letter-spacing: .04em; text-transform: uppercase; }
.cv-i { margin-bottom: var(--cv-gap); }
.cv-i p { margin: 0; }
.cv-ih { display: flex; flex-direction: column; }
.cv-ih.right { flex-direction: row; justify-content: space-between; gap: 12px; }
.cv-ih.right .cv-d { white-space: nowrap; }
.cv-i i { font-style: italic; }
.cv-i ul { margin: 1px 0 0; padding-left: 1.1em; }
.cv-k { color: #555; }
`

export function renderCvHtml(document: CvDocument, options: { fontCss: string }) {
  const format = document.layout.fmt === 'A4' ? 'A4' : 'Letter'
  return `<!doctype html><html><head><meta charset="utf-8"><style>${options.fontCss}${cvSheetCss}@page { size: ${format}; margin: 0 } html,body{margin:0}</style></head><body>${renderCvSheet(document, { minHeight: sheetSize(format).height })}</body></html>`
}

export function extractCvText(document: CvDocument) {
  const output = [document.header.name, document.header.role, ...document.header.contacts.split('\n').filter(Boolean)]
  const visible = document.sections.filter((section) => section.vis)
  const ordered = document.layout.cols === 2
    ? [...visible.filter((section) => section.col === 'main'), ...visible.filter((section) => section.col === 'side')]
    : visible
  for (const section of ordered) {
    output.push('', document.layout.caps ? section.title.toUpperCase() : section.title)
    for (const item of section.items) {
      if (item.h) output.push(item.h + (item.s ? `, ${item.s}` : ''))
      if (item.d) output.push(item.d + (item.l ? ` | ${item.l}` : ''))
      if (item.t) output.push(item.t)
      for (const bullet of item.b ?? []) output.push(`• ${bullet}`)
      if (item.k) output.push(item.k)
    }
  }
  return output
}

function ascii(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_')
}

export function exportFileName(input: { kind: string; title: string; company?: string | null }, revisionNumber: number, personName: string) {
  const base = input.kind === 'base' ? 'base' : input.company || input.title
  return ['CV', ascii(personName), ascii(base), `r${revisionNumber}`].filter(Boolean).join('_') + '.pdf'
}
