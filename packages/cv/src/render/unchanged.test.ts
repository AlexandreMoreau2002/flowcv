import { readFileSync } from 'node:fs'
import { renderCvHtml } from './index'
import { describe, expect, it } from 'vitest'
import type { CvDocument } from '../schema/document'

// Produit par le rendu d'avant les templates (révision 4289d89). Ne jamais régénérer pour faire passer ce test.
const golden = JSON.parse(readFileSync(new URL('./unchanged.golden.json', import.meta.url), 'utf8')) as { name: string; document: CvDocument; html: string }[]

describe('un CV sans nouveau réglage', () => {
  it.each(golden)('garde exactement le même HTML : $name', ({ document, html }) => {
    expect(renderCvHtml(document, { fontCss: '' })).toBe(html)
  })
})
