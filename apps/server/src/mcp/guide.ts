import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SKILL_PATH = fileURLToPath(new URL('../../../../.agents/skills/flowcv-candidature/SKILL.md', import.meta.url))

export function loadGuide(path = SKILL_PATH) {
  let source: string
  try {
    source = readFileSync(path, 'utf8')
  } catch (error) {
    throw new Error(`Skill flowcv-candidature introuvable ou illisible : ${path}`, { cause: error })
  }
  const body = /^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/.exec(source)?.[1]?.trimStart()
  if (!body) throw new Error(`Skill flowcv-candidature mal formé (en-tête ou texte absent) : ${path}`)
  return body
}

// Lu au démarrage : un serveur sans son guide ne démarre pas.
export const GUIDE = loadGuide()
