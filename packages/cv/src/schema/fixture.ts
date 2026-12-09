import type { CvDocument } from './document'

export const fixtureCvDocument: CvDocument = {
  schemaVersion: 1,
  header: { name: 'Camille Exemple', role: 'Développeuse web', contacts: 'Grenoble · Remote' },
  layout: { fmt: 'A4', cols: 1, font: 'Source Sans 3', base: 9.5, name: 9, head: 2.5, lh: 1.22, mx: 13, my: 11, gap: 7, datePos: 'below', hStyle: 'line', caps: false, accent: '#1A1A1A', align: 'left', photo: false },
  sections: [{ id: 'profil', title: 'Profil', col: 'main', vis: true, items: [{ t: 'Applications web accessibles et testées.' }] }]
}
