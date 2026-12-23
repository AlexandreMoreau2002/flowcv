import { z } from 'zod'
import type { CvDocument } from './document'

export const cvLinkSchema = z.object({ label: z.string().optional(), url: z.string() })

export type CvLink = z.infer<typeof cvLinkSchema>
export type LinkIssue = 'invalid' | 'mismatch'

const PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])
const HOST = /^[^\s/@:]+(\.[^\s/@:]+)+$/
const ADDRESS = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i
const EMAIL = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/
// Des noms de technologies qui ressemblent à une adresse : Next.js, ASP.NET.
const TECHNOLOGY = /^([\w-]+\.(js|ts)|asp\.net)$/i

// L'adresse réellement ouverte, ou null si elle ne doit pas devenir un lien.
export function linkHref(url: string) {
  const value = url.trim()
  if (!value || /\s/.test(value)) return null
  const candidate = EMAIL.test(value) ? `mailto:${value}` : /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(value) ? value : `https://${value}`
  try {
    const parsed = new URL(candidate)
    if (!PROTOCOLS.has(parsed.protocol)) return null
    if (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') return parsed.pathname ? candidate : null
    return HOST.test(parsed.hostname) ? candidate : null
  } catch {
    return null
  }
}

export function shortAddress(url: string) {
  return url.trim().replace(/^(https?:\/\/|mailto:|tel:)/i, '').replace(/^www\./i, '').replace(/\/$/, '')
}

export function linkText(link: CvLink) {
  return link.label?.trim() || shortAddress(link.url)
}

export function linkIssue(link: CvLink): LinkIssue | null {
  const label = link.label?.trim() ?? ''
  if (!label && !link.url.trim()) return null
  if (!linkHref(link.url)) return 'invalid'
  if (TECHNOLOGY.test(label) || !(ADDRESS.test(label) || EMAIL.test(label))) return null
  const shown = shortAddress(label).toLowerCase()
  const target = shortAddress(link.url).toLowerCase()
  // Un libellé plus court que la cible reste honnête : github.com pour github.com/camille-demo.
  return target === shown || ['/', '?', '#'].some((next) => target.startsWith(shown + next)) ? null : 'mismatch'
}

export function linkWarnings(document: CvDocument) {
  const links = [
    ...(document.header.links ?? []).map((link) => ({ place: 'En-tête', link })),
    ...document.sections.flatMap((section) => section.items.flatMap((item, index) =>
      (item.links ?? []).map((link) => ({ place: `${section.title} : ${item.h || `élément ${index + 1}`}`, link }))))
  ]
  return links.flatMap(({ place, link }) => {
    const issue = linkIssue(link)
    if (!issue) return []
    return [issue === 'invalid'
      ? `${place} : « ${link.url} » n’est pas une adresse valable, le lien ne sera pas cliquable`
      : `${place} : le libellé « ${linkText(link)} » ressemble à une autre adresse que la cible ${link.url}`]
  })
}
