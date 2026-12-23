import { dataInfos } from '../domain/data'
import { contactWarnings } from '@flowcv/cv'
import type { getCv } from '../domain/cvs'
import type { AuthUser } from '../domain/auth'
import type { AppDatabase } from '../db/database'

type Cv = ReturnType<typeof getCv>

// Un client garde parfois une ancienne liste d'outils : l'avertissement passe par ceux qu'il connaît déjà.
const missingTool = (name: string) => `Si ${name} n'est pas dans ta liste d'outils, elle est ancienne : demande au candidat de reconnecter flowcv.`

function offerWarnings({ application }: Cv) {
  if (!application) return []
  return [
    ...(application.requirements.length ? [] : [`Offre : aucune exigence enregistrée. Relève-les avec set_application_details, compare-les à get_data et pose tes questions au candidat avant de composer. ${missingTool('set_application_details')}`]),
    ...(application.research ? [] : ["Offre : aucune recherche sur l'entreprise ni sur les avis de salariés. Range-la avec set_application_details."])
  ]
}

export function cvWarnings(database: AppDatabase, user: AuthUser, cv: Cv) {
  const infos = dataInfos(database, user)
  return [...offerWarnings(cv), ...(infos ? contactWarnings(cv.document, infos) : [])]
}

export function sourceWarnings(source: Cv) {
  return source.kind === 'variant'
    ? [`Départ : « ${source.title} » est déjà adapté à une autre offre. Sauf demande du candidat, pars du CV de base (type base dans list_cvs), sinon relis chaque ligne héritée.`]
    : []
}

export const UNREVIEWED_PDF = `PDF exporté sans relecture : appelle check_revision, regarde chaque page et suis la liste de relecture du guide avant de le rendre. ${missingTool('check_revision')}`
