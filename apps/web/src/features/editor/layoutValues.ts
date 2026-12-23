import type { CvLayout } from '@flowcv/cv'
import { DEFAULT_ACCENT_ON } from '@flowcv/cv'
import type { TranslationKey, useI18n } from '../../i18n/I18nProvider'

export type LayoutKey = keyof CvLayout
export type Translate = ReturnType<typeof useI18n>['t']

// Le rendu obtenu quand un réglage est absent. Choisir cette valeur retire le réglage.
export const DEFAULTS = {
  lang: 'fr', headPos: 'top', colW: 61.8, entrySize: 0, entry: 'full', subStyle: 'italic', dateStyle: 'normal',
  placeStyle: 'normal', indent: false, bullet: 'dot', dateOrder: 'date', subPos: 'same', placePos: 'same', hIcon: 'none',
  zone: 'page', colorMode: 'single', pattern: 'dots', contact: 'plain', iconStyle: 'outline', nameStyle: 'bold',
  roleStyle: 'normal', rolePos: 'below', photoGray: false, photoPos: 'right', photoSize: 'm', photoShape: 'portrait',
  linkUnderline: true, linkBlue: false, linkIcon: false
} as const satisfies Partial<CvLayout>

export const accentTargets = (layout: CvLayout) => layout.accentOn ?? DEFAULT_ACCENT_ON

export type ColumnMode = 'one' | 'two' | 'mix'
export const columnMode = (layout: CvLayout): ColumnMode => (layout.cols !== 2 ? 'one' : layout.mix ? 'mix' : 'two')

// Le nom d'une valeur à l'écran. Les groupes portent le nom du réglage dans les traductions.
export const optionLabel = (t: Translate, group: string, value: string) => t(`editor.layout.options.${group}.${value}` as TranslationKey)

const NAMED = new Set<LayoutKey>([
  'fmt', 'lang', 'dateFmt', 'headPos', 'entry', 'datePos', 'dateOrder', 'subPos', 'placePos', 'rolePos', 'subStyle', 'dateStyle', 'placeStyle',
  'roleStyle', 'nameStyle', 'bullet', 'hStyle', 'hIcon', 'zone', 'colorMode', 'pattern', 'align', 'contact', 'iconStyle', 'photoPos', 'photoSize', 'photoShape'
])

// La valeur d'un réglage en clair, pour comparer deux révisions.
export function layoutValue(key: LayoutKey, value: unknown, t: Translate): string {
  if (value === undefined) return t('editor.layout.default')
  if (typeof value === 'boolean') return t(value ? 'editor.layout.yes' : 'editor.layout.no')
  if (Array.isArray(value)) return value.map((target) => optionLabel(t, 'accentOn', String(target))).join(', ') || t('editor.layout.no')
  if (typeof value === 'object') return t('editor.layout.custom')
  return NAMED.has(key) ? optionLabel(t, key, String(value)) : String(value)
}
