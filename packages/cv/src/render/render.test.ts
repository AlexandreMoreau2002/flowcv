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
    expect(exportFileName({ kind: 'var', title: 'CV Backend', company: 'Été & Co.' }, 'Zoë Moreau')).toBe('CV_Zoe_Moreau_Ete_Co.pdf')
    expect(exportFileName({ kind: 'base', title: 'CV de base' }, 'Zoë Moreau')).toBe('CV_Zoe_Moreau_base.pdf')
    expect(exportFileName({ kind: 'base', title: 'CV de base' }, '')).toBe('CV_base.pdf')
  })
})

describe('liens du CV', () => {
  function linked(links: { label?: string; url: string }[]) {
    const document = createBlankDocument()
    document.header = { name: 'Camille Démo', role: 'Développeuse', contacts: 'Lyon', links }
    document.sections = [{ id: 'projets', title: 'Projets', col: 'main', vis: true, items: [{ h: 'Projet', k: 'API', links }] }]
    return document
  }
  const attributes = 'target="_blank" rel="noopener noreferrer"'

  it('rend un lien cliquable avec son adresse courte sans libellé', () => {
    const html = renderCvSheet(linked([{ url: 'https://www.exemple.fr/camille-demo/' }, { label: 'Dépôt', url: 'exemple.fr/depot' }]))
    const first = `<a href="https://www.exemple.fr/camille-demo/" ${attributes}>exemple.fr/camille-demo</a>`
    const second = `<a href="https://exemple.fr/depot" ${attributes}>Dépôt</a>`
    expect(html).toContain(`<span>Lyon</span><span>${first}</span><span>${second}</span></div>`)
    expect(html).toContain(`<p class="cv-k">API</p><p class="cv-l">${first} · ${second}</p></div>`)
  })

  it('affiche une adresse refusée en texte simple', () => {
    const html = renderCvSheet(linked([{ label: 'Piège', url: 'javascript:alert(1)' }]))
    expect(html).toContain('<span>Piège</span>')
    expect(html).not.toContain('<a ')
    expect(html).not.toContain('javascript:')
  })

  it('échappe l’adresse et le libellé', () => {
    const html = renderCvSheet(linked([{ label: '<b>x</b>', url: 'https://exemple.fr/?a="><script>' }]))
    expect(html).toContain('href="https://exemple.fr/?a=&quot;&gt;&lt;script&gt;"')
    expect(html).toContain('>&lt;b&gt;x&lt;/b&gt;</a>')
    expect(html).not.toContain('<script>')
  })

  it('ne crée aucun lien quand ils sont désactivés', () => {
    const html = renderCvSheet(linked([{ label: 'Dépôt', url: 'exemple.fr' }]), { links: false })
    expect(html).toContain('<span>Dépôt</span>')
    expect(html).toContain('<p class="cv-l">Dépôt</p>')
    expect(html).not.toContain('<a ')
  })

  it('laisse le HTML inchangé sans lien ou avec des lignes vides', () => {
    const without = linked([])
    delete without.header.links
    delete without.sections[0]!.items[0]!.links
    expect(renderCvSheet(linked([{ label: ' ', url: '' }]))).toBe(renderCvSheet(without))
    expect(renderCvSheet(without)).not.toContain('cv-l')
  })

  it('extrait le texte des liens dans l’ordre du rendu, et les adresses sur demande', () => {
    const document = linked([{ url: 'https://exemple.fr/a' }, { label: 'Dépôt', url: 'https://exemple.fr/b' }])
    expect(extractCvText(document)).toEqual(['Camille Démo', 'Développeuse', 'Lyon', 'exemple.fr/a', 'Dépôt', '', document.layout.caps ? 'PROJETS' : 'Projets', 'Projet', 'API', 'exemple.fr/a · Dépôt'])
    expect(extractCvText(document, { addresses: true })).toContain('Dépôt (https://exemple.fr/b)')
    expect(extractCvText(document, { addresses: true })).toContain('exemple.fr/a')
  })
})
