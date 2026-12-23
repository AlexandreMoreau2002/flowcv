import { arrange } from './order'
import type { CvDocument } from '../schema/document'
import { DEFAULT_ACCENT_ON, type AccentTarget, type CvLayout } from '../schema/layout'

const INK = '#1a1a1a'
const WHITE = '#ffffff'

export function safeAccent(value: string) {
  return /^#[0-9a-f]{3,8}$/i.test(value) ? value : INK
}

function rgb(color: string) {
  const hex = color.slice(1)
  const pairs = hex.length <= 4 ? [...hex].map((digit) => digit + digit) : hex.match(/../g) ?? []
  const [red = 26, green = 26, blue = 26, alpha = 255] = pairs.map((pair) => Number.parseInt(pair, 16))
  return [red, green, blue].map((channel) => 255 + (channel - 255) * (alpha / 255))
}

function luminance(channels: number[]) {
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => channel / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

// `share` est la part de `tint` posée sur le fond, pour les titres sur fond léger.
export function contrast(ink: string, paper: string, tint?: { color: string; share: number }) {
  const base = rgb(paper)
  const over = tint ? rgb(tint.color) : base
  const share = tint?.share ?? 0
  const surface = luminance(base.map((channel, index) => over[index]! * share + channel * (1 - share)))
  const text = luminance(rgb(ink))
  return (Math.max(surface, text) + 0.05) / (Math.min(surface, text) + 0.05)
}

export function readableOn(paper: string) {
  return contrast(WHITE, paper) >= 4.5 || contrast(WHITE, paper) >= contrast(INK, paper) ? WHITE : INK
}

export type Surface = { bg: string; ink: string; accent: string }

// Les couleurs de la page et de l'en-tête. Sans réglage de zone, encre sombre sur blanc.
export function palette(layout: CvLayout): { page: Surface; header: Surface } {
  const accent = safeAccent(layout.accent)
  const multi = layout.colorMode === 'multi'
  const page = multi && layout.zone !== 'header'
    ? { bg: layout.bg ?? WHITE, ink: layout.text ?? INK, accent }
    : { bg: WHITE, ink: INK, accent }
  if (layout.zone !== 'header') return { page, header: page }
  if (multi) return { page, header: { bg: layout.bg ?? '#f1f1f1', ink: layout.text ?? INK, accent } }
  const ink = readableOn(accent)
  return { page, header: { bg: accent, ink, accent: ink } }
}

const GREY = '#555555'
const BLUE = '#1155cc'

// Chaque couleur de texte avec son fond, telle que le rendu les pose. Les filets, icônes et niveaux ne sont pas du texte.
export function lowestContrast(document: CvDocument) {
  const { layout } = document
  const { page, header } = palette(layout)
  const { head, aside, bands } = arrange(document)
  const accented = new Set<AccentTarget>(layout.accentOn ?? DEFAULT_ACCENT_ON)
  const ink = (surface: Surface, target: AccentTarget) => (accented.has(target) ? surface.accent : surface.ink)
  const inHeader = [...head, ...(aside ? bands.flatMap(({ side }) => side) : [])]
  const inPage = bands.flatMap(({ main, side }) => (aside ? main : [...main, ...side]))
  const ratios = [contrast(header.ink, header.bg), contrast(ink(header, 'name'), header.bg), contrast(ink(header, 'role'), header.bg)]
  for (const [surface, sections] of [[header, inHeader], [page, inPage]] as const) {
    if (!sections.length) continue
    ratios.push(contrast(surface.ink, surface.bg))
    if (sections.some((section) => section.view?.title !== false)) {
      const rule = accented.has('rules') ? surface.accent : surface.ink
      if (layout.hStyle === 'solid') ratios.push(accented.has('rules') ? contrast(readableOn(rule), rule) : contrast(surface.bg, rule))
      else ratios.push(contrast(ink(surface, 'titles'), surface.bg, layout.hStyle === 'fill' ? { color: rule, share: 0.12 } : undefined))
    }
    const items = sections.flatMap((section) => section.items)
    if (items.some((item) => item.h)) ratios.push(contrast(ink(surface, 'entries'), surface.bg))
    if (items.some((item) => item.h && item.s)) ratios.push(contrast(ink(surface, 'subtitles'), surface.bg))
    if (items.some((item) => item.h && item.d)) ratios.push(contrast(ink(surface, 'dates'), surface.bg))
    if (items.some((item) => item.k) && surface.bg === WHITE) ratios.push(contrast(GREY, surface.bg))
    if (items.some((item) => item.links?.length) && layout.linkBlue) ratios.push(contrast(BLUE, surface.bg))
  }
  if (document.header.links?.length && layout.linkBlue) ratios.push(contrast(BLUE, header.bg))
  return Math.min(...ratios)
}
