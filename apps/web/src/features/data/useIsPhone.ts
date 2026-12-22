import { useSyncExternalStore } from 'react'

// Même seuil que la feuille de style (navigation masquée).
const QUERY = '(max-width: 720px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export const useIsPhone = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches)
