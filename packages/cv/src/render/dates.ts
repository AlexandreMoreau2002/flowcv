import type { CvLayout } from '../schema/layout'

const SHORT = {
  fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
}
const LONG = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
}
const NOW = { fr: "aujourd'hui", en: 'present' }

// Débuts de mois français et anglais, sans accents.
const MONTHS = [/^jan/, /^(fev|feb)/, /^mar/, /^(avr|apr)/, /^(mai|may)/, /^(juin|jun)/, /^(juil|jul)/, /^(aou|aug)/, /^sep/, /^oct/, /^nov/, /^dec/]
const DATE = /(\p{L}{3,9})\.?\s+(\d{4})|\b(\d{1,2})\/(\d{4})\b|\b(\d{4})-(\d{2})(?:-\d{2})?\b/gu
const PRESENT = /aujourd[’']hui|présent|present|en cours|today|now/giu

const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const keepCase = (source: string, value: string) => (/^\p{Lu}/u.test(source) ? value.charAt(0).toUpperCase() + value.slice(1) : value)

// Une date que ces formes ne couvrent pas reste telle quelle.
export function shownDate(value: string, { dateFmt, lang = 'fr' }: Pick<CvLayout, 'dateFmt' | 'lang'>) {
  if (!dateFmt) return value
  const text = value.replace(DATE, (source, word?: string, wordYear?: string, number?: string, numberYear?: string, isoYear?: string, isoMonth?: string) => {
    const month = word ? MONTHS.findIndex((pattern) => pattern.test(plain(word))) : Number(number ?? isoMonth) - 1
    const year = wordYear ?? numberYear ?? isoYear
    if (month < 0 || month > 11) return source
    if (dateFmt === 'year') return year!
    if (dateFmt === 'numeric') return `${String(month + 1).padStart(2, '0')}/${year}`
    return keepCase(source, `${(dateFmt === 'long' ? LONG : SHORT)[lang][month]} ${year}`)
  }).replace(PRESENT, (source) => keepCase(source, NOW[lang]))
  return text.replace(/^(\d{4})\s*\p{Pd}\s*\1$/u, '$1')
}
