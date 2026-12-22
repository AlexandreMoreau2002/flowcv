import type { DiffLine } from './diffLines'
import { useI18n } from '../../i18n/I18nProvider'

// Les lignes inchangées sont repliées en une seule ligne « N lignes identiques ».
export function DiffView({ lines }: { lines: DiffLine[] }) {
  const { t } = useI18n()
  const rows: DiffLine[] = []
  let run = 0
  const flush = () => {
    if (run) rows.push({ kind: 'same', text: t('history.compareView.identical', { count: run }) })
    run = 0
  }
  for (const line of lines) {
    if (line.kind === 'same') run++
    else {
      flush()
      rows.push(line)
    }
  }
  flush()

  return (
    <div className="dl">
      {rows.map((row, index) => (
        <div className={row.kind === 'add' ? 'a' : row.kind === 'del' ? 'd' : 's'} key={index}>
          {row.kind !== 'same' && <span className="sr-only">{row.kind === 'add' ? t('history.compareView.added') : t('history.compareView.removed')}</span>}
          {row.text || ' '}
        </div>
      ))}
    </div>
  )
}
