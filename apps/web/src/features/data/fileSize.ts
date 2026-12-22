export const MEGABYTE = 1024 * 1024

export function fileSize(bytes: number, locale: string) {
  const big = bytes >= MEGABYTE
  const value = big ? bytes / MEGABYTE : Math.max(1, Math.round(bytes / 1024))
  const format = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'fr-FR', { style: 'unit', unit: big ? 'megabyte' : 'kilobyte', maximumFractionDigits: 1 })
  return format.format(value)
}
