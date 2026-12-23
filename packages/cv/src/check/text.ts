// Même mot, même forme : ligatures, accents, casse et apostrophes ne comptent pas.
export function fold(value: string) {
  return value.normalize('NFKC').replace(/[’‘]/g, "'").normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

// Lettres et chiffres seulement, pour comparer deux textes coupés différemment.
export function squash(value: string) {
  return fold(value).replace(/[^\p{L}\p{N}]/gu, '')
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Un pluriel simple ne change pas le mot cherché : « test » trouve « tests », et l'inverse.
function wordPattern(word: string) {
  if (!/^\p{L}{3,}$/u.test(word)) return escapeRegExp(word)
  return `${word.length > 3 ? word.replace(/s$/, '') : word}s?`
}

// Cherche un terme entier : « Java » n'est pas dans « JavaScript », ni « C » dans « C++ » ou « C# ».
export function termMatcher(term: string) {
  const short = term.trim().length <= 2
  // Sur une ou deux lettres (Go, R, IA), la casse distingue la compétence d'un mot courant.
  const prepare = short ? (value: string) => value.normalize('NFKC') : fold
  const words = prepare(term).split(/[\s-]+/).filter(Boolean)
  if (words.length === 0) return () => false
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${words.map(wordPattern).join('[\\s-]+')}(?![\\p{L}\\p{N}+#])`, 'u')
  return (text: string) => pattern.test(prepare(text))
}
