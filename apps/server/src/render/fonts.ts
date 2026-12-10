import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
let cached: string | undefined

const families = [
  ['Source Sans 3', 'source-sans-3', 'source-sans-3'],
  ['Inter', 'inter', 'inter'],
  ['Lora', 'lora', 'lora'],
  ['Josefin Sans', 'josefin-sans', 'josefin-sans']
] as const

function dataUrl(packageName: string, fileName: string) {
  const path = require.resolve(`@fontsource/${packageName}/files/${fileName}`)
  return `data:font/woff2;base64,${readFileSync(path).toString('base64')}`
}

export function fontCss() {
  if (cached) return cached
  const rules: string[] = []
  for (const [family, packageName, prefix] of families) {
    for (const weight of [400, 600, 700]) {
      rules.push(`@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(${dataUrl(packageName, `${prefix}-latin-${weight}-normal.woff2`)}) format('woff2');font-display:swap}`)
    }
    rules.push(`@font-face{font-family:'${family}';font-style:italic;font-weight:400;src:url(${dataUrl(packageName, `${prefix}-latin-400-italic.woff2`)}) format('woff2');font-display:swap}`)
  }
  cached = rules.join('')
  return cached
}
