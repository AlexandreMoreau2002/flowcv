import { termMatcher } from './text'
import type { DataDocument } from '../data/schema'
import type { Requirement } from '../application/schema'

// À augmenter quand une règle change : les notes stockées sont alors recalculées.
export const MATCH_VERSION = 1

export const REQUIREMENT_WEIGHTS = { required: 3, preferred: 1 } as const

export type MatchReason = 'missingFromCv' | 'visibleUnproven' | 'toVerify' | 'noFact'

export type RequirementMatch = {
  name: string
  importance: Requirement['importance']
  group: Requirement['group'] | null
  status: 'covered' | 'toAdd' | 'unproven'
  reason: MatchReason | null
  // Faux quand le groupe a déjà son compte : rien à corriger.
  needed: boolean
  // Points gagnés sur la note si cette exigence devient couverte.
  gain: number
  fact: { id: string; text: string; entry: string } | null
}

export type CvMatch = { score: number; requirements: RequirementMatch[] }

type Entry = DataDocument['entries'][number]
type Row = { requirement: Requirement; covered: boolean }

const entryName = ({ fields }: Entry) => [fields.title, fields.org].filter(Boolean).join(', ')

// L'intitulé de l'entrée situe le fait. Sa description, elle, n'a pas de statut : elle ne prouve rien.
function findFact(entries: Entry[], status: 'confirmed' | 'to_verify', matches: (text: string) => boolean) {
  const candidates = entries.flatMap((entry) => entry.facts.filter((fact) => fact.status === status).map((fact) => ({ entry, fact })))
  const found = candidates.find(({ fact }) => matches(fact.text)) ?? candidates.find(({ entry }) => matches(entry.fields.title ?? ''))
  return found ? { id: found.fact.id, text: found.fact.text, entry: entryName(found.entry) } : null
}

function assess(requirement: Requirement, text: string, entries: Entry[]) {
  const matchers = [requirement.name, ...requirement.variants].map(termMatcher)
  const matches = (value: string) => matchers.some((matcher) => matcher(value))
  const visible = matches(text)
  const proof = findFact(entries, 'confirmed', matches)
  if (proof) return { status: visible ? 'covered' : 'toAdd', reason: visible ? null : 'missingFromCv', fact: proof } as const
  const pending = findFact(entries, 'to_verify', matches)
  const reason = visible ? 'visibleUnproven' : pending ? 'toVerify' : 'noFact'
  return { status: 'unproven', reason, fact: pending } as const
}

// Une exigence seule est un groupe d'une exigence dont une est demandée.
function blocks(rows: Row[]) {
  const grouped = new Map<string, Row[]>()
  rows.forEach((row, index) => {
    const key = row.requirement.group ? `group:${row.requirement.group.name}` : `single:${index}`
    grouped.set(key, [...(grouped.get(key) ?? []), row])
  })
  return [...grouped.values()].map((members) => {
    const min = Math.min(members[0]!.requirement.group?.min ?? 1, members.length)
    const weight = Math.max(...members.map(({ requirement }) => REQUIREMENT_WEIGHTS[requirement.importance]))
    const covered = members.filter((member) => member.covered).length
    return { members, total: min * weight, earned: Math.min(covered, min) * weight, complete: covered >= min }
  })
}

function scoreOf(rows: Row[]) {
  const parts = blocks(rows)
  const total = parts.reduce((sum, part) => sum + part.total, 0)
  return Math.round((parts.reduce((sum, part) => sum + part.earned, 0) / total) * 100)
}

// `text` est le texte lu dans le PDF : une compétence d'une section masquée ne compte pas.
export function scoreMatch(requirements: Requirement[], text: string, data: DataDocument | null): CvMatch | null {
  if (requirements.length === 0) return null
  const results = requirements.map((requirement) => ({ requirement, ...assess(requirement, text, data?.entries ?? []) }))
  const rows: Row[] = results.map(({ requirement, status }) => ({ requirement, covered: status === 'covered' }))
  const score = scoreOf(rows)
  const satisfied = new Set(blocks(rows).filter((part) => part.complete).flatMap((part) => part.members))
  return {
    score,
    requirements: results.map(({ requirement, status, reason, fact }, index) => {
      const needed = status === 'covered' || !satisfied.has(rows[index]!)
      const improved = rows.map((row, i) => (i === index ? { ...row, covered: true } : row))
      return {
        name: requirement.name,
        importance: requirement.importance,
        group: requirement.group ?? null,
        status,
        reason,
        needed,
        gain: scoreOf(improved) - score,
        fact
      }
    })
  }
}
