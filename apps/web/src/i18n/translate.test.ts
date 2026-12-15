import { describe, expect, it } from 'vitest'
import { detectLocale, translate } from './translate'

const messages = {
  hello: 'Bonjour {name}',
  cvs: { one: '{count} CV', other: '{count} CV' },
  variants: { one: '{count} variante', other: '{count} variantes' }
}

describe('translate', () => {
  it('remplace les variables', () => {
    expect(translate(messages, 'fr', 'hello', { name: 'Camille' })).toBe('Bonjour Camille')
  })
  it('choisit la forme plurielle avec count', () => {
    expect(translate(messages, 'fr', 'variants', { count: 1 })).toBe('1 variante')
    expect(translate(messages, 'fr', 'variants', { count: 3 })).toBe('3 variantes')
  })
  it('rend la clé quand elle manque', () => {
    expect(translate(messages, 'fr', 'absent' as never)).toBe('absent')
  })
})

describe('detectLocale', () => {
  it('préfère le choix du compte, puis le stockage, puis le navigateur', () => {
    expect(detectLocale({ account: 'en', stored: 'fr', browser: ['fr-FR'] })).toBe('en')
    expect(detectLocale({ account: null, stored: 'en', browser: ['fr-FR'] })).toBe('en')
    expect(detectLocale({ account: null, stored: null, browser: ['en-GB', 'fr'] })).toBe('en')
    expect(detectLocale({ account: null, stored: null, browser: ['de-DE'] })).toBe('fr')
  })
})
