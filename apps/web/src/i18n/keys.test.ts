import { en } from './en'
import { fr } from './fr'
import { describe, expect, it } from 'vitest'

function keys(node: object, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keys(value as object, `${prefix}${key}.`))
}

describe('dictionnaires', () => {
  it('ont exactement les mêmes clés en français et en anglais', () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort())
  })
  it("n'ont aucune traduction vide", () => {
    for (const dictionary of [fr, en]) {
      const empty = keys(dictionary).filter((key) => !key.split('.').reduce<any>((node, part) => node[part], dictionary).trim())
      expect(empty).toEqual([])
    }
  })
})
