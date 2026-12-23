import type { ContactKind, SectionIcon } from '../schema/layout'

type Name = SectionIcon | ContactKind | 'place' | 'link'

// Tracés sur une grille de 24, dessinés pour l'app. Un SVG n'ajoute aucun caractère au texte du PDF.
const PATHS: Record<Name, string> = {
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/>',
  experience: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
  education: '<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 12v5c0 1.5 12 1.5 12 0v-5"/>',
  skill: '<path d="M14.5 6.5a4.5 4.5 0 0 0-6 6L3 18l3 3 5.5-5.5a4.5 4.5 0 0 0 6-6L15 12l-3-3z"/>',
  soft_skill: '<path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z"/>',
  project: '<path d="M3 6h7l2 2h9v11H3z"/>',
  language: '<path d="M3 4h18v12h-9l-5 4v-4H3z"/>',
  interest: '<path d="m12 3 2.7 5.8 6.3.7-4.7 4.2 1.3 6.3-5.6-3.2L6.4 20l1.3-6.3L3 9.5l6.3-.7z"/>',
  certificate: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
  reference: '<path d="M4 6h6v6c0 3-2 5-5 6M14 6h6v6c0 3-2 5-5 6"/>',
  other: '<rect x="4" y="4" width="16" height="16" rx="3"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2z"/>',
  github: '<path d="M9 20c-4 1.2-4-2-6-2.5M15 22v-4c0-1 .1-1.5-.5-2 3-.3 5.5-1.5 5.5-6a4.7 4.7 0 0 0-1.3-3.3 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.6 1.3a12 12 0 0 0-6 0C6.4 3.2 5.4 3.5 5.4 3.5a4.3 4.3 0 0 0-.1 3.2A4.7 4.7 0 0 0 4 10c0 4.5 2.5 5.7 5.5 6-.6.6-.6 1.2-.5 2v4"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7.5 10.5V17M7.5 7v.1M11.5 17v-6.5M11.5 13.5c0-4 5-4 5 0V17"/>',
  site: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18"/>',
  place: '<path d="M12 21c5-5.5 7-8.5 7-12a7 7 0 0 0-14 0c0 3.5 2 6.5 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  link: '<path d="M10 14 20 4M13 4h7v7M18 14v6H4V6h6"/>'
}

export function icon(name: Name, filled = false) {
  return `<svg class="cv-ic${filled ? ' f' : ''}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`
}
