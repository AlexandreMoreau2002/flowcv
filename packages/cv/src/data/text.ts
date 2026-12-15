import type { DataDocument } from './schema'

const INFO_LABELS = { name: 'Nom', title: 'Titre', email: 'E-mail', phone: 'Téléphone', address: 'Adresse' } as const

export function dataToText(data: DataDocument) {
  const lines = ['Informations']
  for (const [key, label] of Object.entries(INFO_LABELS)) {
    const value = data.infos[key as keyof typeof INFO_LABELS]
    if (value) lines.push(`  ${label} : ${value}`)
  }
  for (const link of data.infos.links) lines.push(`  Lien : ${link.label} ${link.url}`)
  for (const entry of data.entries) {
    const period = [entry.fields.start, entry.fields.end].filter(Boolean).join(' à ')
    const head = [entry.section, entry.fields.title, entry.fields.org, entry.fields.location, period, entry.fields.url].filter(Boolean).join(' · ')
    lines.push('', head)
    if (entry.fields.description) lines.push(`  ${entry.fields.description}`)
    for (const fact of entry.facts) {
      const status = fact.status === 'confirmed' ? 'confirmé' : 'à vérifier'
      const level = fact.level ? ` niveau ${fact.level}/5` : ''
      const sources = fact.sources.map((source) => `${source.type} : ${source.label}${source.ref ? ` ${source.ref}` : ''}`).join(', ')
      lines.push(`  [${status}] ${fact.type} : ${fact.text}${level} (${sources})`)
    }
  }
  return lines.join('\n')
}
