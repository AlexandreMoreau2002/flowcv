import type { CvSummary } from './types'
import { isNotAdapted } from './cvStatus'
import { describe, expect, it } from 'vitest'

const application = { text: 'Offre fictive' } as CvSummary['application']
const revision = (number: number) => ({ number }) as CvSummary['revision']

describe('isNotAdapted', () => {
  it('signale une variante liée à une offre et jamais modifiée', () => {
    expect(isNotAdapted({ kind: 'variant', application, revision: revision(1) })).toBe(true)
  })

  it('ne signale ni une variante modifiée, ni une copie sans offre, ni le CV de base', () => {
    expect(isNotAdapted({ kind: 'variant', application, revision: revision(2) })).toBe(false)
    expect(isNotAdapted({ kind: 'variant', application: null, revision: revision(1) })).toBe(false)
    expect(isNotAdapted({ kind: 'base', application, revision: revision(1) })).toBe(false)
  })
})
