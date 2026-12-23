import type { CvDocument } from '../schema/document'

type Section = CvDocument['sections'][number]
export type Band = { main: Section[]; side: Section[] }

export const headerAside = ({ headPos }: CvDocument['layout']) => headPos === 'left' || headPos === 'right'

// Où va chaque rubrique visible. Le rendu, le texte et les notes ATS partent tous d'ici.
export function arrange({ layout, sections }: CvDocument) {
  const visible = sections.filter((section) => section.vis)
  const head = visible.filter((section) => section.view?.head)
  const body = visible.filter((section) => !section.view?.head)
  const isSide = (section: Section) => layout.cols === 2 && section.col === 'side'
  const aside = headerAside(layout)
  if (layout.cols !== 2 || !layout.mix || aside) {
    return { head, aside, bands: [{ main: body.filter((section) => !isSide(section)), side: body.filter(isSide) }] as Band[] }
  }
  const bands: (Band & { full: boolean })[] = []
  for (const section of body) {
    const full = section.col === 'full'
    let band = bands.at(-1)
    if (!band || band.full !== full) bands.push(band = { full, main: [], side: [] })
    band[isSide(section) ? 'side' : 'main'].push(section)
  }
  return { head, aside, bands: bands as Band[] }
}

// L'ordre du texte dans le PDF.
export function orderedSections(document: CvDocument) {
  const { head, aside, bands } = arrange(document)
  return [...head, ...bands.flatMap(({ main, side }) => (aside ? [...side, ...main] : [...main, ...side]))]
}

export const hasColumns = (document: CvDocument) => {
  const { aside, bands } = arrange(document)
  return aside || bands.some((band) => band.main.length > 0 && band.side.length > 0)
}
