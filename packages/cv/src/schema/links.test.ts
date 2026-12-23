import { describe, expect, it } from 'vitest'
import { linkHref, linkIssue, linkText } from './links'

describe('liens du CV', () => {
  it('complète une adresse et refuse les protocoles dangereux', () => {
    expect(linkHref('linkedin.com/in/camille-demo')).toBe('https://linkedin.com/in/camille-demo')
    expect(linkHref('camille.demo@exemple.fr')).toBe('mailto:camille.demo@exemple.fr')
    expect(linkHref('tel:+33600000001')).toBe('tel:+33600000001')
    expect(linkHref('exemple.fr:8080/cv')).toBe('https://exemple.fr:8080/cv')
    for (const url of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/hosts', 'pas une adresse', 'LinkedIn', '']) expect(linkHref(url)).toBeNull()
  })

  it('affiche l’adresse courte sans libellé', () => {
    expect(linkText({ url: 'https://www.linkedin.com/in/camille-demo/' })).toBe('linkedin.com/in/camille-demo')
    expect(linkText({ label: 'Portfolio', url: 'https://camille.exemple.fr' })).toBe('Portfolio')
  })

  it('signale un libellé qui ressemble à une autre adresse', () => {
    const url = 'https://github.com/camille-demo/outil'
    expect(linkIssue({ label: 'gitlab.com/camille-demo', url })).toBe('mismatch')
    expect(linkIssue({ label: 'github.com/camille', url })).toBe('mismatch')
    expect(linkIssue({ label: 'autre@exemple.fr', url: 'mailto:camille@exemple.fr' })).toBe('mismatch')
    for (const label of ['', 'GitHub', 'github.com', 'github.com/camille-demo/outil', 'Next.js', 'ASP.NET']) expect(linkIssue({ label, url })).toBeNull()
    expect(linkIssue({ label: 'Site', url: 'javascript:alert(1)' })).toBe('invalid')
  })
})
