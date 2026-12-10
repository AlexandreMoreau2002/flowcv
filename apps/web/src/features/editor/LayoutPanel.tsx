import type { CvDocument } from '@flowcv/cv'

type Layout = CvDocument['layout']
type Key = keyof Layout
type Update = (change: (document: CvDocument) => CvDocument) => void

const LABELS: Record<Key, string> = {
  fmt: 'Format', cols: 'Colonnes', font: 'Police', base: 'Taille du texte', name: 'Taille du nom', head: 'Taille des titres',
  lh: 'Interligne', mx: 'Marges gauche et droite', my: 'Marges haut et bas', gap: 'Espace entre éléments',
  datePos: 'Position des dates', hStyle: 'Style des titres', caps: 'Majuscules', accent: 'Couleur',
  align: 'Alignement de l’en-tête', photo: 'Photo'
}

const ACCENTS = [['#1A1A1A', 'Encre'], ['#86624A', 'Sable'], ['#2F4B6E', 'Ardoise'], ['#3C5A45', 'Sapin'], ['#7A2E3A', 'Bordeaux']] as const

export function LayoutPanel({ layout, update }: { layout: Layout; update: Update }) {
  const set = <K extends Key>(key: K, value: Layout[K]) => update((doc) => ({ ...doc, layout: { ...doc.layout, [key]: value } }))

  const segment = <K extends Key>(key: K, options: [Layout[K], string][]) => (
    <div aria-label={LABELS[key]} className="seg" role="group">
      {options.map(([value, label]) => (
        <button aria-pressed={layout[key] === value} className={layout[key] === value ? 'on' : ''} key={label} onClick={() => set(key, value)} type="button">{label}</button>
      ))}
    </div>
  )

  const slider = (key: 'base' | 'name' | 'head' | 'lh' | 'gap' | 'mx' | 'my', min: number, max: number, step: number, unit: string) => (
    <div className="sl">
      <label className="lab" htmlFor={`l-${key}`}>{LABELS[key]}</label>
      <output htmlFor={`l-${key}`}>{key === 'name' || key === 'head' ? '+' : ''}{layout[key]}{unit}</output>
      <input id={`l-${key}`} max={max} min={min} onChange={(event) => set(key, Number(event.target.value))} step={step} type="range" value={layout[key]} />
    </div>
  )

  return (
    <>
      <div className="grp"><h3>Document</h3><div className="lab">Format de page</div>{segment('fmt', [['A4', 'A4'], ['Letter', 'US Letter']])}</div>
      <div className="grp">
        <h3>Colonnes</h3>
        {segment('cols', [[1, 'Une colonne'], [2, 'Deux colonnes']])}
        <p className="mut small">Le modèle à une colonne garde l’ordre de lecture le plus sûr pour les ATS.</p>
      </div>
      <div className="grp">
        <h3>Typographie</h3>
        <div className="lab">Police</div>
        {segment('font', [['Source Sans 3', 'Source Sans'], ['Inter', 'Inter'], ['Lora', 'Lora'], ['Josefin Sans', 'Josefin']])}
        {slider('base', 8, 12, 0.5, ' pt')}{slider('name', 0, 20, 1, ' pt')}{slider('head', 0, 6, 0.5, ' pt')}
      </div>
      <div className="grp"><h3>Espacements</h3>{slider('lh', 1, 1.6, 0.02, '')}{slider('gap', 2, 16, 1, ' px')}{slider('mx', 8, 28, 1, ' mm')}{slider('my', 8, 28, 1, ' mm')}</div>
      <div className="grp"><h3>Entrées</h3><div className="lab">Dates et lieu</div>{segment('datePos', [['below', 'Sous l’intitulé'], ['right', 'À droite']])}</div>
      <div className="grp"><h3>Titres de section</h3>{segment('hStyle', [['line', 'Filet'], ['fill', 'Fond'], ['plain', 'Simple']])}{segment('caps', [[false, 'Normal'], [true, 'Majuscules']])}</div>
      <div className="grp">
        <h3>Couleur</h3>
        <div aria-label="Couleur d’accent" className="sw" role="group">
          {ACCENTS.map(([value, name]) => (
            <button aria-label={name} aria-pressed={layout.accent === value} className={layout.accent === value ? 'on' : ''} key={value} onClick={() => set('accent', value)} style={{ background: value }} type="button" />
          ))}
        </div>
      </div>
      <div className="grp"><h3>En-tête</h3>{segment('align', [['left', 'Aligné à gauche'], ['center', 'Centré']])}{segment('photo', [[true, 'Avec photo'], [false, 'Sans photo']])}</div>
    </>
  )
}
