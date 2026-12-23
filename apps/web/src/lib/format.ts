import type { TranslationKey } from '../i18n/I18nProvider'

// The server names restorations by revision number, which the interface never shows.
const RESTORATION = /^(Restauration de|Retour à) la révision \d+$/

export const revisionLabel = (label: string, t: (key: TranslationKey) => string) =>
  RESTORATION.test(label) ? t('history.restoredLabel') : label
