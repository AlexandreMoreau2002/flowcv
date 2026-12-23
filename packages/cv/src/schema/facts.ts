import type { CvDocument } from './document'

export function citedFactIds(document: CvDocument) {
  return [...new Set(document.sections.flatMap((section) => section.items.flatMap((item) => item.factIds ?? [])))]
}

export function itemsWithoutFacts(document: CvDocument) {
  return document.sections.filter((section) => section.vis).flatMap((section) =>
    section.items.flatMap((item, index) => (item.factIds?.length ? [] : [`${section.title} : ${item.h || item.s || `élément ${index + 1}`}`])))
}
