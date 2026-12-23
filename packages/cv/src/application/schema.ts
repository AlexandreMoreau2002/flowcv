import { z } from 'zod'

export const IMPORTANCES = ['required', 'preferred'] as const

const line = (max: number) => z.string().trim().min(1).max(max)

export const requirementSchema = z.object({
  name: line(120),
  variants: z.array(line(80)).max(20).default([]),
  importance: z.enum(IMPORTANCES)
})

export const requirementsSchema = z.array(requirementSchema).max(40)

const researchFields = z.object({
  summary: line(3000),
  sources: z.array(z.object({ label: line(200), url: z.url({ protocol: /^https?$/ }).optional() })).min(1).max(20),
  reviews: z.object({ count: z.number().int().min(1), since: line(40).optional() }).nullable(),
  // Un reproche isolé n'est pas un point de vigilance : il doit revenir dans deux avis au moins.
  alerts: z.array(z.object({ title: line(200), mentions: z.number().int().min(2), sources: z.array(line(100)).min(1).max(10) })).max(10),
  questions: z.array(line(300)).max(10)
})

type ResearchFields = z.output<typeof researchFields>

const alertsMatchReviews = ({ alerts, reviews }: ResearchFields) => alerts.every((alert) => reviews !== null && alert.mentions <= reviews.count)
const ALERTS_MESSAGE = 'Chaque point de vigilance doit s’appuyer sur les avis comptés dans reviews'

export const researchSchema = researchFields.refine(alertsMatchReviews, ALERTS_MESSAGE)

export const applicationDetailsSchema = z.object({
  requirements: requirementsSchema,
  // Agent qui a relevé les exigences ; null quand la liste vient de l'app.
  requirementsBy: z.string().nullable(),
  research: researchFields.extend({ by: z.string(), date: z.string() }).nullable()
})

export type Requirement = z.output<typeof requirementSchema>
export type Research = z.output<typeof researchSchema>
export type ApplicationDetails = z.output<typeof applicationDetailsSchema>

export function parseApplicationDetails(stored: string | null): ApplicationDetails {
  if (stored === null) return { requirements: [], requirementsBy: null, research: null }
  return applicationDetailsSchema.parse(JSON.parse(stored))
}
