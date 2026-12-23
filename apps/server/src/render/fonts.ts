import { CV_FONTS } from '@flowcv/cv'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const cached = new Map<string, string>()

// Quatre fichiers par famille, tous sous licence OFL et fournis par @fontsource.
const FACES = [
  { weight: 400, style: 'normal' },
  { weight: 600, style: 'normal' },
  { weight: 700, style: 'normal' },
  { weight: 400, style: 'italic' }
]

const slug = (family: string) => family.toLowerCase().replaceAll(' ', '-')
const fileName = (family: string, face: (typeof FACES)[number]) => `${slug(family)}-latin-${face.weight}-${face.style}.woff2`
const files = new Map(CV_FONTS.flatMap((family) => FACES.map((face) => [fileName(family, face), slug(family)] as const)))

// null si le nom n'est pas dans la liste : aucun chemin venu de l'extérieur n'est ouvert.
export function fontFile(name: string) {
  const packageName = files.get(name)
  return packageName ? readFileSync(require.resolve(`@fontsource/${packageName}/files/${name}`)) : null
}

function css(families: readonly string[], source: (name: string) => string) {
  return families.flatMap((family) => FACES.map((face) =>
    `@font-face{font-family:'${family}';font-style:${face.style};font-weight:${face.weight};src:url(${source(fileName(family, face))}) format('woff2');font-display:swap}`)).join('')
}

// Pour le PDF : polices intégrées au HTML, aucun appel réseau pendant le rendu.
export function fontCss(families: readonly string[] = CV_FONTS) {
  return families.map((family) => {
    const known = cached.get(family) ?? css([family], (name) => `data:font/woff2;base64,${fontFile(name)!.toString('base64')}`)
    cached.set(family, known)
    return known
  }).join('')
}

// Pour l'app : le navigateur ne charge que les fichiers des polices affichées.
export function fontLinksCss() {
  return css(CV_FONTS, (name) => `/api/render/fonts/${name}`)
}
