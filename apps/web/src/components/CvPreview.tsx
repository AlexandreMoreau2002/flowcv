import type { CvDocument } from '@flowcv/cv'
import { usePhotoUrl } from '../features/data/usePhotoUrl'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cvSheetCss, managesPages, paginateSheet, renderCvSheet, sheetSize } from '@flowcv/cv'

type Props = { document: CvDocument; clip?: boolean; className?: string; onPages?: (pages: number) => void }

// Renders the sheet at its real size, then scales it to the container width.
export function CvPreview({ document, clip = false, className = '', onPages }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const [pages, setPages] = useState(1)
  const { url: photoUrl } = usePhotoUrl(document.layout.photo)
  const { width, height } = sheetSize(document.layout.fmt)
  const paginated = managesPages(document)
  // The object keeps its identity: React would otherwise rewrite the sheet and drop the page breaks.
  const html = useMemo(() => ({ __html: renderCvSheet(document, { minHeight: height, links: !clip, photoUrl }) }), [clip, document, height, photoUrl])

  useLayoutEffect(() => {
    const element = frame.current
    if (!element) return
    const update = () => setScale(element.clientWidth / width)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [width])

  useLayoutEffect(() => {
    const measure = () => {
      const page = sheet.current?.firstElementChild
      if (!(page instanceof HTMLElement)) return
      // The sheet keeps a one-page minimum so a shortened CV can count back down to one page.
      setPages(paginated ? paginateSheet(page, height) : Math.max(1, Math.ceil((page.scrollHeight - 2) / height)))
    }
    measure()
    // A font that arrives late changes the line breaks, so the pages too.
    const { fonts } = window.document
    fonts.addEventListener('loadingdone', measure)
    return () => fonts.removeEventListener('loadingdone', measure)
  }, [height, html, paginated])

  useLayoutEffect(() => onPages?.(pages), [onPages, pages])

  const visibleHeight = (clip ? height : pages * height) * scale

  return (
    <div className={`pv ${className}`} ref={frame} style={{ height: visibleHeight || undefined }}>
      <div className="sc" style={{ transform: `scale(${scale})` }}>
        <style>{cvSheetCss}</style>
        <div className="pv-sheet" ref={sheet} style={{ minHeight: pages * height }} dangerouslySetInnerHTML={html} />
      </div>
    </div>
  )
}
