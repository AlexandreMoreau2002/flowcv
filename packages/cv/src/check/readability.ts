import { fold, squash } from './text'
import type { CvDocument } from '../schema/document'
import { shownDate } from '../render/dates'
import { sectionKind } from '../render/kinds'
import { lowestContrast } from '../render/colors'
import { linkText, shortAddress } from '../schema/links'
import { hasColumns, orderedSections } from '../render/order'
import { EMAILS, PHONES, phoneKey } from '../schema/review'

// À augmenter quand une règle change : les notes déjà stockées sont alors recalculées.
export const READABILITY_VERSION = 2

export const READABILITY_WEIGHTS = { order: 30, titles: 15, contacts: 20, characters: 15, visible: 10, pages: 10 } as const

const MIN_FONT_SIZE = 8
const MIN_CONTRAST = 4.5
const MAX_PAGES = 2

export type PdfMeasure = {
  // Texte dans l'ordre du fichier PDF.
  text: string
  // Texte relu ligne par ligne sur toute la largeur, comme un logiciel qui ignore les colonnes.
  lines: string
  pageCount: number
  lastPageFill: number
  minFontSize: number | null
  outsideCount: number
}

export type ReadabilityCheckId = keyof typeof READABILITY_WEIGHTS
export type ReadabilityIssueCode =
  | 'empty' | 'columns' | 'order'
  | 'titleMissing' | 'titleUnusual' | 'titleHidden'
  | 'emailMissing' | 'phoneMissing' | 'addressHidden'
  | 'charactersLost' | 'icons'
  | 'smallText' | 'lowContrast' | 'hiddenCharacters' | 'outside'
  | 'tooManyPages'

export type ReadabilityIssue = { code: ReadabilityIssueCode; value?: string }
export type ReadabilityCheck = { id: ReadabilityCheckId; points: number; max: number; issues: ReadabilityIssue[] }
export type Readability = { score: number; checks: ReadabilityCheck[] }

type Assessment = { ratio: number; issues: ReadabilityIssue[] }

// Débuts de mots attendus par les logiciels de tri, sans accents.
const STANDARD_TITLES = /(^|[^a-z])(profil|resume|summary|objecti|about|a propos|presentation|experience|parcours|employment|work|career|emploi|formation|education|diplome|etude|degree|studies|training|competence|skill|technolog|stack|outil|tool|expertise|langue|language|projet|project|realisation|certifi|interet|interest|loisir|hobb|reference|benevol|volunteer|publication|distinction|award|prix|engagement|contact)/

// Caractères sans largeur : invisibles pour un recruteur, lus par un logiciel.
const HIDDEN = /[\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/u
const ICONS = /[\p{Extended_Pictographic}\p{Co}]/gu
const NOT_ICONS = new Set(['©', '®', '™'])
// oxlint-disable-next-line no-control-regex
const UNREADABLE = /[\uFFFD\p{Co}\u0000-\u0008]/u

const EMAIL_ONLY = /^[^\s@/]+@[^\s@/]+$/

const showsTitle = (section: CvDocument['sections'][number]) => section.view?.title !== false

// Tout le texte que le rendu affiche. Un élément sans intitulé n'affiche ni structure ni dates.
function shownText(document: CvDocument) {
  const { header, layout } = document
  const links = (items: { label?: string; url: string }[] | undefined) => (items ?? []).map(linkText)
  return [
    header.name, header.role, header.contacts, ...links(header.links),
    ...orderedSections(document).flatMap((section) => [
      showsTitle(section) ? section.title : undefined,
      ...section.items.flatMap((item) => [
        ...(item.h ? [item.h, item.s, item.d && shownDate(item.d, layout), item.d ? item.l : undefined] : []),
        item.t, ...(item.b ?? []), item.k, ...links(item.links)
      ])
    ]),
    layout.footer?.text
  ].filter((text): text is string => Boolean(text))
}

// Repères de lecture, dans l'ordre du PDF. Le début d'un intitulé suffit : une date à droite peut couper sa première ligne.
function landmarks(document: CvDocument) {
  return orderedSections(document).flatMap((section) => [
    showsTitle(section) ? squash(section.title).slice(0, 20) : '',
    ...section.items.flatMap((item) => [squash(item.h ?? '').slice(0, 20), ...[item.t, ...(item.b ?? []), item.k].map((text) => squash(text ?? ''))])
  ]).filter(Boolean)
}

function orderRatio(marks: string[], text: string) {
  const read = squash(text)
  let cursor = 0
  let found = 0
  for (const mark of marks) {
    const position = read.indexOf(mark, cursor)
    if (position === -1) continue
    cursor = position + mark.length
    found += 1
  }
  return found / marks.length
}

function checkOrder(document: CvDocument, pdf: PdfMeasure): Assessment {
  const marks = landmarks(document)
  if (marks.length === 0) return { ratio: 0, issues: [{ code: 'empty' }] }
  const ratio = Math.min(orderRatio(marks, pdf.text), orderRatio(marks, pdf.lines))
  if (ratio === 1) return { ratio, issues: [] }
  return { ratio, issues: [{ code: hasColumns(document) ? 'columns' : 'order' }] }
}

function checkTitles(document: CvDocument, pdf: PdfMeasure): Assessment {
  const sections = orderedSections(document)
  if (sections.length === 0) return { ratio: 0, issues: [{ code: 'empty' }] }
  const read = squash(pdf.text)
  const issues = sections.flatMap((section): ReadabilityIssue[] => {
    const { title } = section
    // Un profil se comprend sans titre, pas une expérience ni une formation.
    if (!showsTitle(section)) return sectionKind(title) === 'profile' ? [] : [{ code: 'titleHidden', value: title }]
    if (!squash(title) || !read.includes(squash(title))) return [{ code: 'titleMissing', value: title }]
    return STANDARD_TITLES.test(fold(title)) ? [] : [{ code: 'titleUnusual', value: title }]
  })
  return { ratio: 1 - issues.length / sections.length, issues }
}

function checkContacts({ header }: CvDocument, pdf: PdfMeasure): Assessment {
  const links = (header.links ?? []).filter((link) => link.url.trim())
  const shown = [header.contacts, ...links.map(linkText)].join('\n')
  const read = pdf.text.replace(/\s/g, '').toLowerCase()
  const digits = pdf.text.replace(/\D/g, '')
  const emailRead = (shown.match(EMAILS) ?? []).some((email) => read.includes(email.toLowerCase()))
  const phoneRead = (shown.match(PHONES) ?? []).some((phone) => digits.includes(phoneKey(phone)))
  const web = links.filter((link) => !/^(mailto|tel):/i.test(link.url.trim()) && !EMAIL_ONLY.test(link.url.trim()))
  const issues: ReadabilityIssue[] = [
    ...(emailRead ? [] : [{ code: 'emailMissing' as const }]),
    ...(phoneRead ? [] : [{ code: 'phoneMissing' as const }]),
    ...web.filter((link) => !squash(pdf.text).includes(squash(shortAddress(link.url)))).map((link) => ({ code: 'addressHidden' as const, value: linkText(link) }))
  ]
  return { ratio: 1 - issues.length / (2 + web.length), issues }
}

function checkCharacters(document: CvDocument, pdf: PdfMeasure): Assessment {
  const text = shownText(document).join('')
  const icons = [...new Set(text.match(ICONS) ?? [])].filter((icon) => !NOT_ICONS.has(icon))
  const read = new Set(fold(pdf.text))
  const lost = [...new Set(fold(text))].filter((character) => /\S/.test(character) && !HIDDEN.test(character) && !read.has(character) && !icons.includes(character) && character !== '\uFE0F')
  const broken = UNREADABLE.test(pdf.text) && icons.length === 0 && lost.length === 0
  const issues: ReadabilityIssue[] = [
    ...(icons.length ? [{ code: 'icons' as const, value: icons.join(' ') }] : []),
    ...(lost.length || broken ? [{ code: 'charactersLost' as const, value: lost.join(' ') || '\uFFFD' }] : [])
  ]
  return { ratio: Math.max(0, 1 - (icons.length + lost.length + (broken ? 1 : 0)) / 3), issues }
}

function checkVisible(document: CvDocument, pdf: PdfMeasure): Assessment {
  const contrast = lowestContrast(document)
  const issues: ReadabilityIssue[] = [
    ...(pdf.minFontSize !== null && pdf.minFontSize < MIN_FONT_SIZE ? [{ code: 'smallText' as const, value: pdf.minFontSize.toFixed(1) }] : []),
    ...(contrast < MIN_CONTRAST ? [{ code: 'lowContrast' as const, value: contrast.toFixed(1) }] : []),
    ...(HIDDEN.test(shownText(document).join('')) ? [{ code: 'hiddenCharacters' as const }] : []),
    ...(pdf.outsideCount > 0 ? [{ code: 'outside' as const }] : [])
  ]
  return { ratio: Math.max(0, 1 - issues.length / 2), issues }
}

function checkPages(pdf: PdfMeasure): Assessment {
  if (pdf.pageCount <= MAX_PAGES) return { ratio: 1, issues: [] }
  return { ratio: pdf.pageCount === MAX_PAGES + 1 ? 0.5 : 0, issues: [{ code: 'tooManyPages', value: String(pdf.pageCount) }] }
}

// Même document et même PDF, même note.
export function scoreReadability(document: CvDocument, pdf: PdfMeasure): Readability {
  const assessments: Record<ReadabilityCheckId, Assessment> = {
    order: checkOrder(document, pdf),
    titles: checkTitles(document, pdf),
    contacts: checkContacts(document, pdf),
    characters: checkCharacters(document, pdf),
    visible: checkVisible(document, pdf),
    pages: checkPages(pdf)
  }
  const checks = (Object.keys(READABILITY_WEIGHTS) as ReadabilityCheckId[]).map((id) => {
    const { ratio, issues } = assessments[id]
    const max = READABILITY_WEIGHTS[id]
    // Un contrôle raté coûte toujours au moins un point.
    return { id, max, points: issues.length ? Math.min(max - 1, Math.round(max * ratio)) : max, issues }
  })
  return { score: checks.reduce((sum, check) => sum + check.points, 0), checks }
}
