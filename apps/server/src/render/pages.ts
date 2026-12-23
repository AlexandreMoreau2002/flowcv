import { createCanvas } from '@napi-rs/canvas'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

// Deux points par point PDF : une page A4 fait 1190 x 1684, assez pour lire le plus petit texte.
const SCALE = 2

export async function renderPdfPages(buffer: Buffer, maxPages: number) {
  const task = getDocument({ data: new Uint8Array(buffer) })
  try {
    const pdf = await task.promise
    const images: Buffer[] = []
    const links: string[] = []
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index)
      for (const annotation of await page.getAnnotations()) {
        if (typeof annotation.url === 'string') links.push(annotation.url)
      }
      if (index > maxPages) continue
      const viewport = page.getViewport({ scale: SCALE })
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
      await page.render({ canvas: canvas as unknown as HTMLCanvasElement, viewport }).promise
      images.push(canvas.toBuffer('image/png'))
    }
    return { images, links: [...new Set(links)] }
  } finally {
    await task.destroy()
  }
}
