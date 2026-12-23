import type { CvDocument } from './document'
import type { DataInfos } from '../data/schema'
import { linkHref, shortAddress } from './links'

export const EMAILS = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
export const PHONES = /(?<![\d+])(?:(?:\+33\s?(?:\(0\)\s?)?|0)[1-9](?:[\s.-]?\d{2}){4}|\+\d{1,3}(?:[\s.-]?\d){7,12})(?!\d)/g

// Les neuf derniers chiffres suffisent à comparer 06 12 34 56 78 et +33 6 12 34 56 78.
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').slice(-9)
const phoneKeys = (text: string) => (text.match(PHONES) ?? []).map(phoneKey)
const address = (url: string) => shortAddress(url).toLowerCase()

function headerText({ header }: CvDocument) {
  return [header.contacts, ...(header.links ?? []).map((link) => link.url)].join('\n')
}

function missingContacts(document: CvDocument, infos: DataInfos) {
  const text = headerText(document).toLowerCase()
  const clickable = new Set((document.header.links ?? []).filter((link) => linkHref(link.url)).map((link) => address(link.url)))
  const warnings: string[] = []
  if (infos.email && !text.includes(infos.email.trim().toLowerCase())) warnings.push('En-tête : l’e-mail de la Data manque')
  if (infos.phone && !text.replace(/\D/g, '').includes(phoneKey(infos.phone))) warnings.push('En-tête : le téléphone de la Data manque')
  for (const link of infos.links) {
    if (clickable.has(address(link.url))) continue
    warnings.push(document.header.contacts.toLowerCase().includes(address(link.url))
      ? `En-tête : « ${link.label} » est en simple texte. Mets ${link.url} dans header.links et retire-le de contacts`
      : `En-tête : le lien « ${link.label} » de la Data manque. Ajoute ${link.url} dans header.links`)
  }
  return warnings
}

function thirdPartyContacts(document: CvDocument, infos: DataInfos) {
  const own = `${headerText(document)}\n${infos.email}\n${infos.phone}`
  const ownEmails = new Set((own.match(EMAILS) ?? []).map((email) => email.toLowerCase()))
  const ownPhones = new Set([...phoneKeys(own), phoneKey(infos.phone)])
  return document.sections.filter((section) => section.vis).flatMap((section) => section.items.flatMap((item, index) => {
    const text = [item.h, item.s, item.l, item.t, item.k, ...(item.b ?? []), ...(item.links ?? []).flatMap((link) => [link.label, link.url])].join('\n')
    const foreign = (text.match(EMAILS) ?? []).some((email) => !ownEmails.has(email.toLowerCase())) || phoneKeys(text).some((phone) => !ownPhones.has(phone))
    return foreign
      ? [`${section.title}, élément ${index + 1} : coordonnées d’une autre personne. Remplace l’élément par « Référence sur demande », sauf demande explicite du candidat`]
      : []
  }))
}

// Ce qu'un agent oublie en composant un CV, comparé aux infos de la Data.
export function contactWarnings(document: CvDocument, infos: DataInfos) {
  return [...missingContacts(document, infos), ...thirdPartyContacts(document, infos)]
}
