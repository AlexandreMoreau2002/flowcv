import { useEffect, useId, useRef } from 'react'

type Props = { title: string; onClose: () => void; children: React.ReactNode }

// Maquette modal: dim overlay, Escape and overlay click close, focus lands on the first control.
export function Modal({ title, onClose, children }: Props) {
  const titleId = useId()
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const first = dialog.current?.querySelector<HTMLElement>('input, textarea, select, button')
    first?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])

  return (
    <div className="ov" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div aria-labelledby={titleId} aria-modal="true" className="mod" ref={dialog} role="dialog">
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  )
}
