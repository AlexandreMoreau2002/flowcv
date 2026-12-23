import { z } from 'zod'

// Les valeurs proposées par l'app et acceptées par le serveur. Un réglage absent garde le rendu d'origine.
export const LAYOUT_OPTIONS = {
  lang: ['fr', 'en'],
  dateFmt: ['short', 'long', 'numeric', 'year'],
  headPos: ['top', 'left', 'right'],
  entry: ['full', 'columns'],
  textStyle: ['normal', 'bold', 'italic'],
  bullet: ['dot', 'dash'],
  dateOrder: ['date', 'place'],
  linePos: ['same', 'below'],
  hStyle: ['line', 'fill', 'plain', 'top', 'both', 'box', 'bar', 'solid'],
  hIcon: ['none', 'outline', 'solid'],
  zone: ['page', 'header', 'border'],
  colorMode: ['single', 'multi', 'image'],
  pattern: ['dots', 'lines', 'waves', 'grid'],
  accentOn: ['name', 'role', 'titles', 'rules', 'icons', 'levels', 'dates', 'entries', 'subtitles', 'linkIcons'],
  align: ['left', 'center', 'right'],
  contact: ['plain', 'icon', 'bullet', 'bar', 'slash'],
  iconStyle: ['outline', 'solid', 'circle', 'circleFill', 'square', 'squareFill', 'soft'],
  nameStyle: ['bold', 'normal', 'caps'],
  photoPos: ['left', 'top', 'right'],
  photoSize: ['xs', 's', 'm', 'l', 'xl'],
  photoShape: ['round', 'square', 'rounded', 'portrait', 'portraitRounded'],
  contactKind: ['email', 'phone', 'github', 'linkedin', 'site'],
  as: ['grid', 'rows', 'compact', 'chips', 'levels'],
  level: ['text', 'dots', 'bars'],
  sep: ['dot', 'comma'],
  order: ['role', 'employer'],
  icon: ['profile', 'experience', 'education', 'skill', 'soft_skill', 'project', 'language', 'interest', 'certificate', 'reference', 'other']
} as const

export const CV_FONTS = [
  'Source Sans 3', 'Inter', 'Lora', 'Josefin Sans', 'Roboto', 'Open Sans',
  'Montserrat', 'Poppins', 'Nunito', 'IBM Plex Sans', 'Merriweather', 'EB Garamond'
] as const

export const DEFAULT_ACCENT_ON = ['name', 'titles', 'rules', 'icons', 'levels', 'linkIcons'] as const satisfies readonly AccentTarget[]

export type AccentTarget = (typeof LAYOUT_OPTIONS.accentOn)[number]
export type ContactKind = (typeof LAYOUT_OPTIONS.contactKind)[number]
export type SectionIcon = (typeof LAYOUT_OPTIONS.icon)[number]

const option = <const T extends readonly [string, ...string[]]>(values: T) => z.enum(values).optional()
const color = z.string().regex(/^#[0-9a-f]{6}$/i).optional()
const flag = z.boolean().optional()
const o = LAYOUT_OPTIONS

const linkStyleSchema = z.object({ underline: flag, blue: flag, icon: flag })

const newSettings = {
  lang: option(o.lang),
  dateFmt: option(o.dateFmt),
  mix: flag,
  headPos: option(o.headPos),
  colW: z.number().min(50).max(80).optional(),
  roleSize: z.number().min(0).max(14).optional(),
  entrySize: z.number().min(0).max(6).optional(),
  entry: option(o.entry),
  subStyle: option(o.textStyle),
  dateStyle: option(o.textStyle),
  placeStyle: option(o.textStyle),
  indent: flag,
  bullet: option(o.bullet),
  dateOrder: option(o.dateOrder),
  subPos: option(o.linePos),
  placePos: option(o.linePos),
  hIcon: option(o.hIcon),
  nameFont: z.enum(CV_FONTS).optional(),
  zone: option(o.zone),
  colorMode: option(o.colorMode),
  text: color,
  bg: color,
  pattern: option(o.pattern),
  accentOn: z.array(z.enum(o.accentOn)).optional(),
  contact: option(o.contact),
  iconStyle: option(o.iconStyle),
  nameStyle: option(o.nameStyle),
  roleStyle: option(o.textStyle),
  rolePos: option(o.linePos),
  photoGray: flag,
  photoPos: option(o.photoPos),
  photoSize: option(o.photoSize),
  photoShape: option(o.photoShape),
  linkUnderline: flag,
  linkBlue: flag,
  linkIcon: flag,
  linkFor: z.object({ email: linkStyleSchema.optional(), phone: linkStyleSchema.optional(), github: linkStyleSchema.optional(), linkedin: linkStyleSchema.optional(), site: linkStyleSchema.optional() }).optional(),
  footer: z.object({ page: flag, email: flag, name: flag, text: z.string().max(200).optional() }).optional()
}

const originalSettings = {
  fmt: z.string(),
  cols: z.number(),
  font: z.string(),
  base: z.number(),
  name: z.number(),
  head: z.number(),
  lh: z.number(),
  mx: z.number(),
  my: z.number(),
  gap: z.number(),
  datePos: z.string(),
  hStyle: z.string(),
  caps: z.boolean(),
  accent: z.string(),
  align: z.string(),
  photo: z.boolean()
}

export const layoutSchema = z.object({ ...originalSettings, ...newSettings })

// Réglages d'une rubrique, utilisés aussi par le plan d'un template.
export const sectionViewSchema = z.object({
  as: option(o.as),
  level: option(o.level),
  sep: option(o.sep),
  n: z.number().int().min(1).max(4).optional(),
  order: option(o.order),
  group: flag,
  head: flag,
  title: flag
})

export const sectionSettings = {
  brk: flag,
  icon: option(o.icon),
  view: sectionViewSchema.optional()
}

// Bornes des réglages d'origine, vérifiées seulement quand un agent les change un par un.
const patchable = {
  fmt: z.enum(['A4', 'Letter']),
  cols: z.union([z.literal(1), z.literal(2)]),
  font: z.enum(CV_FONTS),
  base: z.number().min(7).max(14),
  name: z.number().min(0).max(30),
  head: z.number().min(0).max(12),
  lh: z.number().min(1).max(2),
  mx: z.number().min(5).max(30),
  my: z.number().min(5).max(30),
  gap: z.number().min(0).max(30),
  datePos: z.enum(['below', 'right']),
  hStyle: z.enum(o.hStyle),
  caps: z.boolean(),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  align: z.enum(o.align),
  photo: z.boolean()
}

function nullable<T extends z.ZodRawShape>(shape: T) {
  return Object.fromEntries(Object.entries(shape).map(([key, schema]) => [key, (schema as z.ZodType).nullable()])) as { [K in keyof T]: z.ZodNullable<T[K] & z.ZodType> }
}

// null remet un nouveau réglage à sa valeur d'origine.
export const layoutPatchSchema = z.strictObject({ ...z.object(patchable).partial().shape, ...nullable(newSettings) })

export type CvLayout = z.infer<typeof layoutSchema>
export type LayoutPatch = z.infer<typeof layoutPatchSchema>
export type SectionView = z.infer<typeof sectionViewSchema>

export function patchLayout(layout: CvLayout, patch: LayoutPatch): CvLayout {
  const next: Record<string, unknown> = { ...layout }
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete next[key]
    else if (value !== undefined) next[key] = value
  }
  return next as CvLayout
}
