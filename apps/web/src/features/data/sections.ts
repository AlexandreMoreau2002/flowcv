import { DATA_SECTIONS, type DataSection } from '@flowcv/cv'

export type Field = 'title' | 'org' | 'location' | 'start' | 'end' | 'url' | 'description'

export const SECTION_FIELDS: Record<DataSection, Field[]> = {
  profile: ['title', 'description'],
  experience: ['title', 'org', 'location', 'start', 'end', 'description'],
  skill: ['title'],
  soft_skill: ['title'],
  project: ['title', 'url', 'start', 'end', 'description'],
  education: ['title', 'org', 'location', 'start', 'end'],
  language: ['title'],
  interest: ['title'],
  reference: ['title', 'org', 'url', 'description']
}

// Slugs français dans les adresses, comme /bibliotheque.
export const SECTION_SLUGS: Record<DataSection, string> = {
  profile: 'profil', experience: 'experiences', skill: 'competences', soft_skill: 'soft-skills', project: 'projets',
  education: 'formations', language: 'langues', interest: 'centres-interet', reference: 'references'
}

export const REVIEW_SLUG = 'a-verifier'

export const sectionPath = (section: DataSection) => `/data/${SECTION_SLUGS[section]}`
export const sectionOfSlug = (slug: string) => DATA_SECTIONS.find((section) => SECTION_SLUGS[section] === slug)
