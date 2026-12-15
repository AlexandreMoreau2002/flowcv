import { en } from './en'
import { fr, type Messages } from './fr'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { detectLocale, translate, type Locale, type MessageKey, type Vars } from './translate'

const STORAGE_KEY = 'flowcv.locale'
const dictionaries: Record<Locale, Messages> = { fr, en }

export type TranslationKey = MessageKey<Messages>

type I18nValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: TranslationKey, vars?: Vars) => string
  formatDate: (iso: string, style: 'short' | 'long' | 'medium') => string
}

const I18nContext = createContext<I18nValue | null>(null)

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    detectLocale({ account: null, stored: readStored(), browser: navigator.languages ?? [navigator.language] }))

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // stockage indisponible : la langue reste valable pour la session
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const value = useMemo<I18nValue>(() => {
    const tag = locale === 'fr' ? 'fr-FR' : 'en-GB'
    const short = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' })
    const long = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    const medium = new Intl.DateTimeFormat(tag, { dateStyle: 'medium' })
    return {
      locale,
      setLocale,
      t: (key, vars) => translate(dictionaries[locale], locale, key, vars),
      formatDate: (iso, style) => (style === 'short' ? short : style === 'medium' ? medium : long).format(new Date(iso))
    }
  }, [locale, setLocale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n doit être utilisé sous I18nProvider')
  return value
}
