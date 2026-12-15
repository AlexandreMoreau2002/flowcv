import { api } from '../../lib/api'
import { diffLines } from './diffLines'
import { extractCvText } from '@flowcv/cv'
import type { CvDocument } from '@flowcv/cv'
import { useI18n } from '../../i18n/I18nProvider'
import { useQueries } from '@tanstack/react-query'
import { CvPreview } from '../../components/CvPreview'
import { authorName } from '../../lib/format'
import type { RevisionDetail, RevisionListItem } from '../../lib/types'

const LAYOUT_LABELS: Record<keyof CvDocument['layout'], string> = {
  fmt: 'Format', cols: 'Colonnes', font: 'Police', base: 'Taille du texte', name: 'Taille du nom', head: 'Taille des titres',
  lh: 'Interligne', mx: 'Marges gauche et droite', my: 'Marges haut et bas', gap: 'Espace entre éléments',
  datePos: 'Position des dates', hStyle: 'Style des titres', caps: 'Majuscules', accent: 'Couleur',
  align: 'Alignement de l’en-tête', photo: 'Photo'
}

type Props = { cvId: string; before: RevisionListItem; after: RevisionListItem }

export function RevisionCompare({ cvId, before, after }: Props) {
  const { formatDate, t } = useI18n()
  const details = useQueries({
    queries: [before, after].map((revision) => ({
      queryKey: ['revision', cvId, revision.id],
      queryFn: () => api<{ revision: RevisionDetail }>(`/api/cvs/${cvId}/revisions/${revision.id}`),
      staleTime: Infinity
    }))
  })
  const [a, b] = details.map((query) => query.data?.revision)
  if (details.some((query) => query.isError)) return <div className="card" role="alert"><p>La comparaison n’a pas pu être chargée.</p></div>
  if (!a || !b) return <div aria-busy="true" className="sk-block" style={{ height: 320 }} />

  const changedLayout = (Object.keys(LAYOUT_LABELS) as (keyof CvDocument['layout'])[])
    .filter((key) => String(a.document.layout[key]) !== String(b.document.layout[key]))
  const lines = diffLines(extractCvText(a.document), extractCvText(b.document))
  const changedCount = lines.filter((line) => line.kind !== 'same').length

  // Unchanged lines collapse into a single "N lignes identiques" row.
  const rows: { kind: 'add' | 'del' | 'same'; text: string }[] = []
  let run = 0
  const flush = () => {
    if (run) rows.push({ kind: 'same', text: `${run} ligne${run > 1 ? 's' : ''} identique${run > 1 ? 's' : ''}` })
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
    <section aria-label={`Comparaison r${a.number} et r${b.number}`} className="cmp">
      <div className="cmp2">
        {[a, b].map((revision) => (
          <div className="cmpc" key={revision.id}>
            <div><b className="mono">r{revision.number}</b> <span className="mut">· {authorName(revision, t)} · {formatDate(revision.createdAt, 'short')}</span></div>
            <CvPreview clip className="shadow" document={revision.document} />
          </div>
        ))}
      </div>
      <div className="card cmpl">
        <h3>Mise en page</h3>
        {changedLayout.length
          ? changedLayout.map((key) => (
            <div className="li" key={key}><span className="grow">{LAYOUT_LABELS[key]}</span><span className="mono">{String(a.document.layout[key])} → {String(b.document.layout[key])}</span></div>
          ))
          : <p className="mut">Aucun réglage modifié.</p>}
      </div>
      <div className="cmpl">
        <h3>Contenu <span className="mut small">· {changedCount} ligne{changedCount > 1 ? 's' : ''} modifiée{changedCount > 1 ? 's' : ''}</span></h3>
        <div className="dl">
          {rows.map((row, index) => (
            <div className={row.kind === 'add' ? 'a' : row.kind === 'del' ? 'd' : 's'} key={index}>
              {row.kind !== 'same' && <span className="sr-only">{row.kind === 'add' ? 'Ajouté : ' : 'Retiré : '}</span>}
              {row.text || ' '}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
