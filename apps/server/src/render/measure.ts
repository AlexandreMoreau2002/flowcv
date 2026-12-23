import type { PdfMeasure } from '@flowcv/cv'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const POINTS_PER_MM = 72 / 25.4

type Piece = { text: string; x: number; y: number; width: number; size: number }

// Relit la page de gauche à droite sur toute la largeur, comme un logiciel qui ne voit pas les colonnes.
function readLines(pieces: Piece[]) {
  const lines: { y: number; pieces: Piece[] }[] = []
  for (const piece of [...pieces].sort((a, b) => b.y - a.y)) {
    const line = lines.at(-1)
    if (line && Math.abs(line.y - piece.y) < piece.size * 0.5) line.pieces.push(piece)
    else lines.push({ y: piece.y, pieces: [piece] })
  }
  return lines.map((line) => line.pieces.sort((a, b) => a.x - b.x).map((piece) => piece.text).join(' ')).join('\n')
}

type Margins = {
  // En millimètres : le blanc du haut et du bas de page n'est pas de la place perdue.
  marginY: number
  // Un CV à fond, pied de page ou saut de page a ses marges sur chaque page. Sinon, en haut de la première et en bas de la dernière.
  everyPage?: boolean
  footer?: boolean
}

// Le pied de page est centré dans la marge du bas, haute d'au moins 34 px.
const FOOTER = 34 * 0.75

export async function measurePdf(buffer: Buffer, { marginY, everyPage = false, footer = false }: Margins): Promise<PdfMeasure> {
  const loading = getDocument({ data: new Uint8Array(buffer) })
  const pdf = await loading.promise
  try {
    const texts: string[] = []
    const lines: string[] = []
    const sizes: number[] = []
    let outsideCount = 0
    let lastPageFill = 0
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index)
      const [left = 0, bottom = 0, right = 0, top = 0] = page.view
      const items = (await page.getTextContent()).items.flatMap((item) => ('str' in item ? [item] : []))
      const pieces = items.filter((item) => item.str.trim()).map((item): Piece => {
        const [, , c = 0, d = 0, x = 0, y = 0] = item.transform as number[]
        return { text: item.str, x, y, width: item.width, size: Math.hypot(c, d) }
      })
      texts.push(items.map((item) => item.str + (item.hasEOL ? '\n' : '')).join(''))
      lines.push(readLines(pieces))
      sizes.push(...pieces.map((piece) => piece.size))
      outsideCount += pieces.filter(({ x, y, width }) => x < left - 1 || x + width > right + 1 || y < bottom - 1 || y > top + 1).length
      const margin = marginY * POINTS_PER_MM
      const start = top - (index === 1 || everyPage ? margin : 0)
      const end = bottom + (footer ? Math.max(margin, FOOTER) : margin)
      const content = footer ? pieces.filter((piece) => piece.y >= end) : pieces
      const lowest = Math.min(start, ...content.map((piece) => piece.y))
      lastPageFill = Math.max(0, Math.min(100, Math.round(((start - lowest) / (start - end)) * 100)))
    }
    return {
      text: texts.join('\n\n'),
      lines: lines.join('\n'),
      pageCount: pdf.numPages,
      lastPageFill,
      minFontSize: sizes.length ? Math.round(Math.min(...sizes) * 10) / 10 : null,
      outsideCount
    }
  } finally {
    await loading.destroy()
  }
}
