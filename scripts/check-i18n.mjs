import { join, relative } from 'node:path'
import { readdirSync, readFileSync, statSync } from 'node:fs'

const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['apps/web/src']
const LETTER = /[A-Za-zÀ-ÿ]/
// Texte entre deux balises JSX : >Bonjour<, en ignorant les expressions {…}.
const JSX_TEXT = /(?<!=)>([^<>{}]*[A-Za-zÀ-ÿ][^<>{}]*)</g
// Attributs lus par l'utilisateur ou un lecteur d'écran.
const ATTRIBUTE = /\b(aria-label|placeholder|title|alt|label)="([^"]*)"/g
// Ligne explicitement exemptée (noms propres, marque).
const ALLOW = 'i18n-ignore'

function files(path) {
  if (statSync(path).isDirectory()) return readdirSync(path).flatMap((name) => files(join(path, name)))
  return path.endsWith('.tsx') && !path.endsWith('.test.tsx') ? [path] : []
}

const problems = []
for (const file of roots.flatMap(files)) {
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    if (line.includes(ALLOW)) return
    for (const match of line.matchAll(JSX_TEXT)) {
      const text = match[1].trim()
      if (text && LETTER.test(text) && !text.startsWith('//')) problems.push(`${relative('.', file)}:${index + 1} texte « ${text} »`)
    }
    for (const match of line.matchAll(ATTRIBUTE)) {
      if (LETTER.test(match[2])) problems.push(`${relative('.', file)}:${index + 1} ${match[1]}="${match[2]}"`)
    }
  })
}

if (problems.length) {
  console.error(`Textes en dur à passer par t() (${problems.length}) :\n${problems.join('\n')}`)
  process.exit(1)
}
