import { chromium } from 'playwright'
import type { Browser } from 'playwright'

let browserPromise: Promise<Browser> | undefined

async function browser() {
  // A failed launch (Chromium missing: `npm run setup:chromium`) is not cached, so the next export retries.
  browserPromise ??= chromium.launch().catch((error: unknown) => {
    browserPromise = undefined
    throw error
  })
  return browserPromise
}

export async function printPdf(html: string, fmt: string) {
  const page = await (await browser()).newPage()
  try {
    await page.setContent(html, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    // Les pages découpées par paginateSheet, quand la mise en page le demande.
    await page.evaluate(() => (globalThis as { cvReady?: Promise<number> }).cvReady)
    return await page.pdf({
      format: fmt === 'A4' ? 'A4' : 'Letter',
      printBackground: true,
      preferCSSPageSize: true
    })
  } finally {
    await page.close()
  }
}

export async function closeBrowser() {
  const current = browserPromise
  browserPromise = undefined
  if (current) {
    try {
      await (await current).close()
    } catch {
      // A failed launch has no browser to close.
    }
  }
}
