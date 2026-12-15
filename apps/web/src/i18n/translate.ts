export type Locale = 'fr' | 'en'
export const LOCALES: Locale[] = ['fr', 'en']

type Plural = { one: string; other: string }
type Tree = { [key: string]: string | Plural | Tree }

export type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> }

export type MessageKey<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends Plural
      ? `${P}${K}`
      : MessageKey<T[K], `${P}${K}.`>
}[keyof T & string]

export type Vars = Record<string, string | number>

function lookup(messages: Tree, key: string) {
  return key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Tree)[part] : undefined), messages)
}

function isPlural(node: unknown): node is Plural {
  return typeof node === 'object' && node !== null && 'one' in node && 'other' in node
}

export function translate(messages: Tree, locale: Locale, key: string, vars: Vars = {}) {
  const node = lookup(messages, key)
  let text: string
  if (typeof node === 'string') text = node
  else if (isPlural(node)) text = new Intl.PluralRules(locale).select(Number(vars.count ?? 0)) === 'one' ? node.one : node.other
  else return key
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match))
}

export function detectLocale(input: { account: Locale | null; stored: string | null; browser: readonly string[] }): Locale {
  if (input.account) return input.account
  if (input.stored === 'fr' || input.stored === 'en') return input.stored
  for (const language of input.browser) {
    const base = language.slice(0, 2).toLowerCase()
    if (base === 'fr' || base === 'en') return base
  }
  return 'fr'
}
