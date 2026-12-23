import type { CvSummary } from './types'

// A variant linked to an offer starts as a plain copy: until its second revision, nothing was adapted.
export function isNotAdapted(cv: Pick<CvSummary, 'kind' | 'application' | 'revision'>) {
  return cv.kind === 'variant' && cv.application !== null && cv.revision.number === 1
}
