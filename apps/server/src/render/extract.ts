import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

export async function extractPdf(buffer: Buffer) {
  const pdf = await getDocument({ data: new Uint8Array(buffer) }).promise
  const pages: string[] = []
  for (let index = 1; index <= pdf.numPages; index += 1) {
    const page = await pdf.getPage(index)
    const content = await page.getTextContent()
    pages.push(content.items.map((item) => 'str' in item ? item.str + (item.hasEOL ? '\n' : '') : '').join(''))
  }
  return { text: pages.join('\n\n'), pageCount: pdf.numPages }
}
