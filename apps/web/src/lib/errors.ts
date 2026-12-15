import { ApiError, NetworkError } from './api'
import type { TranslationKey } from '../i18n/I18nProvider'

export const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401
export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404

export function errorMessage(error: unknown, t: (key: TranslationKey) => string) {
  if (error instanceof NetworkError) return t('errors.network')
  if (error instanceof ApiError) {
    const key = `errors.${error.reason}` as TranslationKey
    const text = t(key)
    return text === key ? error.message : text
  }
  return t('errors.unknown')
}
