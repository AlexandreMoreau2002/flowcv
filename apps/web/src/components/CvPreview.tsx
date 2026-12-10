import type { CvDocument } from '@flowcv/cv'
import { useLayoutEffect, useRef, useState } from 'react'
import { CvSheet, sheetSize } from './CvSheet'

type Props = { document: CvDocument; clip?: boolean; className?: string; onPages?: (pages: number) => void }

// Renders the sheet at its real size, then scales it to the container width.
export function CvPreview({ document, clip = false, className = '', onPages }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const [pages, setPages] = useState(1)
  const { width, height } = sheetSize(document.layout.fmt)

  useLayoutEffect(() => {
    const element = frame.current
    if (!element) return
    const update = () => {
      setScale(element.clientWidth / width)
      const contentHeight = sheet.current?.scrollHeight ?? height
      setPages(Math.max(1, Math.ceil((contentHeight - 2) / height)))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [document, height, width])

  useLayoutEffect(() => onPages?.(pages), [onPages, pages])

  const visibleHeight = (clip ? height : pages * height) * scale

  return (
    <div className={`pv ${className}`} ref={frame} style={{ height: visibleHeight || undefined }}>
      <div className="sc" style={{ transform: `scale(${scale})` }}>
        <CvSheet document={document} minHeight={pages * height} ref={sheet} />
      </div>
    </div>
  )
}
