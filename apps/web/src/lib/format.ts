import type { RevisionSummary } from './types'
import type { TranslationKey } from '../i18n/I18nProvider'

export const authorName = (revision: Pick<RevisionSummary, 'author' | 'via'>, t: (key: TranslationKey) => string) =>
  revision.author === 'agent' ? revision.via : t('author.me')
