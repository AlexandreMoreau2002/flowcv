import type { Surface } from './colors'
import type { CvLayout } from '../schema/layout'

const FRAME = 15

const PATTERNS: Record<NonNullable<CvLayout['pattern']>, string> = {
  dots: '<circle cx="6" cy="6" r="1.6" fill="C"/>',
  lines: '<path d="M-6 30 30 -6M-6 6 6 -6M18 30 30 18" stroke="C" stroke-width="1.5"/>',
  waves: '<path d="M0 12q6-8 12 0t12 0" fill="none" stroke="C" stroke-width="1.5"/>',
  grid: '<path d="M0 .5h24M.5 0v24" stroke="C"/>'
}

function svgUrl(width: number, height: number, content: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`
  return `url(&quot;data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}&quot;)`
}

const motif = (layout: CvLayout, color: string) => PATTERNS[layout.pattern ?? 'dots'].replaceAll('C"', `${color}"`)
const tile = (layout: CvLayout, color: string, opacity: number) => svgUrl(24, 24, `<g opacity="${opacity}">${motif(layout, color)}</g>`)

type Area = { width: number; height: number; colors: { page: Surface; header: Surface }; asideWidth: number; headerOnly?: boolean }

// Le fond de la feuille, ou celui de l'en-tête placé en haut. Aucune image extérieure : des motifs SVG dans le HTML.
export function sheetBackground(layout: CvLayout, { width, height, colors, asideWidth, headerOnly }: Area) {
  const { page, header } = colors
  const image = layout.colorMode === 'image'
  if (headerOnly) return `background:${image ? `${tile(layout, header.ink, 0.22)} ` : ''}${header.bg}`
  if (layout.zone === 'header') {
    if (!asideWidth) return ''
    const box = `${layout.headPos} top / ${asideWidth}px 100% no-repeat`
    // Le motif ne se répète pas sur une largeur choisie : il est dessiné dans une bande de la largeur de la colonne.
    const pattern = image ? `${svgUrl(asideWidth, 24, `<defs><pattern id="m" width="24" height="24" patternUnits="userSpaceOnUse"><g opacity="0.22">${motif(layout, header.ink)}</g></pattern></defs><rect width="100%" height="100%" fill="url(#m)"/>`)} ${layout.headPos} top / ${asideWidth}px 24px repeat-y,` : ''
    return `background:${pattern}linear-gradient(${header.bg},${header.bg}) ${box}`
  }
  if (layout.zone === 'border') {
    const paint = image
      ? `<defs><pattern id="m" width="24" height="24" patternUnits="userSpaceOnUse">${motif(layout, page.accent)}</pattern></defs><path fill-rule="evenodd" fill="url(#m)"`
      : `<path fill-rule="evenodd" fill="${page.accent}"`
    const frame = svgUrl(width, height, `${paint} d="M0 0H${width}V${height}H0zM${FRAME} ${FRAME}V${height - FRAME}H${width - FRAME}V${FRAME}z"/>`)
    return `background:${frame} left top / ${width}px ${height}px repeat-y ${page.bg}`
  }
  if (image) return `background:${tile(layout, page.accent, 0.12)} ${page.bg}`
  return page.bg === '#ffffff' ? '' : `background:${page.bg}`
}
