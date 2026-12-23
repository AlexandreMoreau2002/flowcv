import { useEffect } from 'react'
import { api } from '../../lib/api'
import type { User } from '../../lib/types'
import { Shell } from '../../components/Shell'
import { useQuery } from '@tanstack/react-query'
import { isUnauthorized } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import { Navigate, useLocation } from 'react-router'
import { AppLoader } from '../../components/AppLoader'
import { PageError } from '../../components/PageError'
import { useDelayedVisible } from '../../components/useDelayedVisible'

export function RequireSession({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const query = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ user: User }>('/api/me'),
    retry: false
  })
  const { locale, setLocale } = useI18n()
  const accountLocale = query.data?.user.locale ?? null
  useEffect(() => {
    if (accountLocale && accountLocale !== locale) setLocale(accountLocale)
  }, [accountLocale, locale, setLocale])
  const loaderVisible = useDelayedVisible(query.isPending)

  if (query.isPending) return loaderVisible ? <AppLoader /> : null
  if (isUnauthorized(query.error)) {
    const suite = `${location.pathname}${location.search}`
    return <Navigate replace to={`/connexion?suite=${encodeURIComponent(suite)}`} />
  }
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />

  return <Shell user={query.data.user}>{children}</Shell>
}
