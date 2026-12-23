import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GUIDE, loadGuide } from './guide'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'

const skill = new URL('../../../../.agents/skills/flowcv-candidature/SKILL.md', import.meta.url)

describe('guide servi aux agents', () => {
  it('reprend le skill entier, sans son en-tête', () => {
    expect(GUIDE.startsWith('# Candidature flowcv')).toBe(true)
    expect(GUIDE).not.toContain('name: flowcv-candidature')
    expect(readFileSync(skill, 'utf8').endsWith(GUIDE)).toBe(true)
  })

  it('se lit hors du dépôt : ni lien relatif ni chemin local', () => {
    expect(GUIDE).not.toMatch(/\]\((?!https?:)/)
    expect(GUIDE).not.toMatch(/~\/|\/Users\/|\.agents\/|\.claude\/|docs\/|npm run|localhost/)
  })

  it('échoue clairement si le fichier manque ou est mal formé', () => {
    const folder = mkdtempSync(join(tmpdir(), 'flowcv-guide-'))
    expect(() => loadGuide(join(folder, 'absent.md'))).toThrow(/Skill flowcv-candidature introuvable.*absent\.md/)
    writeFileSync(join(folder, 'vide.md'), '---\nname: x\n---\n')
    expect(() => loadGuide(join(folder, 'vide.md'))).toThrow(/mal formé/)
  })
})
