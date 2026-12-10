import { useEffect, useRef, useState } from 'react'

export function useDelayedVisible(pending: boolean, delay = 300, minimum = 400) {
  const [visible, setVisible] = useState(false)
  const shownAt = useRef<number | null>(null)
  useEffect(() => {
    const wait = pending || shownAt.current === null
      ? delay
      : Math.max(0, minimum - (Date.now() - shownAt.current))
    const timer = window.setTimeout(() => {
      shownAt.current = pending ? Date.now() : null
      setVisible(pending)
    }, wait)
    return () => window.clearTimeout(timer)
  }, [delay, minimum, pending])
  return visible
}
