import { describe, expect, it } from 'vitest'
import { createBlankDocument } from '../schema/document'
import { exportFileName, extractCvText, renderCvSheet } from './index'

function documentWithContent() {
  const document = createBlankDocument()
  document.header = { name: '<script>alert(1)</script>', role: 'Développeur', contacts: 'a@example.test\nParis' }
  document.layout = { ...document.layout, accent: 'red; color: blue', font: 'Comic Sans', cols: 2 }
  document.sections = [
    { id: 'side', title: 'Side', col: 'side', vis: true, items: [{ h: 'S', d: '2024', t: 'side text' }] },
    { id: 'main', title: 'Main', col: 'main', vis: true, items: [{ h: 'H', s: 'Sub', d: '2023', l: 'Lyon', t: 'Text', b: ['Bullet'], k: 'Key' }] },
    { id: 'hidden', title: 'Hidden', col: 'main', vis: false, items: [{ t: 'Invisible' }] }
  ]
  return document
}

describe('shared CV renderer', () => {
  it('escapes text and sanitizes free CSS values', () => {
    const html = renderCvSheet(documentWithContent())
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain("font-family:'Source Sans 3', sans-serif")
    expect(html).toContain('--cv-ac:#1a1a1a')
  })

  it('extracts one-column and two-column content in reading order', () => {
    const document = documentWithContent()
    expect(extractCvText(document)).toEqual([
      '<script>alert(1)</script>', 'Développeur', 'a@example.test', 'Paris', '', 'Main', 'H, Sub', '2023 | Lyon', 'Text', '• Bullet', 'Key', '', 'Side', 'S', '2024', 'side text'
    ])
  })

  it('creates an ASCII stable filename', () => {
    expect(exportFileName({ kind: 'var', title: 'CV Backend', company: 'Été & Co.' }, 3, 'Zoë Moreau')).toBe('CV_Zoe_Moreau_Ete_Co_r3.pdf')
    expect(exportFileName({ kind: 'base', title: 'CV de base' }, 1, 'Zoë Moreau')).toBe('CV_Zoe_Moreau_base_r1.pdf')
    expect(exportFileName({ kind: 'base', title: 'CV de base' }, 1, '')).toBe('CV_base_r1.pdf')
  })
})
