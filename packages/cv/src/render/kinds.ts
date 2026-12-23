import { fold } from '../check/text'
import type { ContactKind, SectionIcon } from '../schema/layout'

// L'ordre compte : « Compétences humaines » avant « Compétences », « Certifications » avant « Formation ».
const SECTION_KINDS: [SectionIcon, RegExp][] = [
  ['soft_skill', /soft skill|savoir.?etre|competences? (humaine|comportementale|relationnelle)|qualites|personal skill/],
  ['certificate', /certifi|licence|distinction|award|prix|publication/],
  ['reference', /referen/],
  ['language', /^(langue|language)/],
  ['interest', /interet|interest|loisir|hobb|passion/],
  ['project', /projet|project|realisation|portfolio/],
  ['education', /formation|education|diplome|etude|degree|studies|training/],
  ['experience', /experience|parcours|employment|work|career|emploi|benevol|volunteer/],
  ['skill', /competence|skill|technolog|stack|outil|tool|expertise/],
  ['profile', /profil|resume|summary|objecti|about|a propos|presentation/]
]

export function sectionKind(title: string): SectionIcon {
  const text = fold(title).trim()
  return SECTION_KINDS.find(([, pattern]) => pattern.test(text))?.[0] ?? 'other'
}

export function contactKind(text: string, url = ''): ContactKind | 'place' {
  const target = (url || text).trim().toLowerCase()
  if (/^mailto:|[^\s@/]+@[^\s@/]+\.[a-z]{2,}/.test(target)) return 'email'
  if (target.startsWith('tel:')) return 'phone'
  if (/(^|[/.])github\.com/.test(target)) return 'github'
  if (/(^|[/.])linkedin\.com/.test(target)) return 'linkedin'
  if (url) return 'site'
  if (/^[+(]?\d[\d\s().-]{7,}$/.test(target)) return 'phone'
  if (/^(https?:\/\/|www\.)|^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/.test(target)) return 'site'
  return 'place'
}
