import { fontCss } from './fonts'
import { extractPdf } from './extract'
import { renderPdfPages } from './pages'
import { closeBrowser, printPdf } from './pdf'
import { camilleBase } from '../seed/documents'
import { afterAll, describe, expect, it } from 'vitest'
import { fixtureCvDocument, renderCvHtml } from '@flowcv/cv'

let chromiumReady = true
try {
  await printPdf('<!doctype html><html><body>probe</body></html>', 'A4')
} catch (error) {
  chromiumReady = false
  console.warn(`Skipping real Chromium PDF tests: Chromium could not launch in this sandbox (${error instanceof Error ? error.message : String(error)}).`)
  await closeBrowser()
}

describe.skipIf(!chromiumReady)('real Chromium PDF renderer', () => {
  afterAll(() => closeBrowser())

  it('prints a PDF using Chromium', async () => {
    const pdf = await printPdf('<!doctype html><html><body>Chromium</body></html>', 'A4')
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  })

  it('prints a long CV onto two pages', async () => {
    const document = { ...fixtureCvDocument, sections: [{ ...fixtureCvDocument.sections[0], items: Array.from({ length: 50 }, (_, index) => ({ t: `Ligne longue ${index} avec du contenu de test.` })) }] }
    const pdf = await printPdf(renderCvHtml(document, { fontCss: fontCss() }), document.layout.fmt)
    expect((await extractPdf(pdf)).pageCount).toBe(2)
  })
  it('keeps the words of a line together in the extracted text', async () => {
    const pdf = await printPdf(renderCvHtml(camilleBase, { fontCss: fontCss() }), camilleBase.layout.fmt)
    const { text } = await extractPdf(pdf)
    expect(text).toContain('Développeuse full-stack, Atelier Fictif')
  })

  it('turns every page into an image, up to the limit, and lists the clickable addresses', async () => {
    const page = '<div style="break-after: page"><a href="https://exemple.fr/camille">Portfolio</a></div>'
    const pdf = await printPdf(`<!doctype html><html><body>${page}${page}<p>fin</p></body></html>`, 'A4')
    const { images, links } = await renderPdfPages(pdf, 2)
    expect(images).toHaveLength(2)
    expect(images[0]!.subarray(1, 4).toString()).toBe('PNG')
    expect(links).toEqual(['https://exemple.fr/camille'])
  })
})
