import type { RevisionCheckResult } from '../domain/checks'
import type { ReadabilityCheckId, ReadabilityIssue, RequirementMatch } from '@flowcv/cv'

const CHECKS: Record<ReadabilityCheckId, string> = {
  order: 'Ordre de lecture',
  titles: 'Titres de section',
  contacts: 'Coordonnées',
  characters: 'Caractères',
  visible: 'Texte visible',
  pages: 'Longueur'
}

export const CHECK_FAILED = 'Le contrôle de cette révision a échoué, elle est bien enregistrée : relance check_revision avant de rendre le CV'

// [ce qui ne va pas, correction proposée]
function issueText({ code, value = '' }: ReadabilityIssue): [string, string] {
  switch (code) {
    case 'empty': return ['Le CV n’a aucun contenu visible', 'Ajoute au moins une section']
    case 'columns': return ['Les deux colonnes se mélangent à la lecture', 'Propose au candidat un template sur une colonne : choisis-le avec list_templates (columns à 1), puis apply_template']
    case 'order': return ['Des passages ne se lisent pas dans l’ordre', 'Simplifie les éléments concernés ou réduis les textes placés côte à côte']
    case 'titleMissing': return [`Le titre « ${value} » n’est pas retrouvé dans le PDF`, 'Donne un titre simple à cette section']
    case 'titleUnusual': return [`« ${value} » n’est pas un titre courant`, 'Utilise un titre attendu : Profil, Expériences, Formation, Compétences, Projets, Langues']
    case 'titleHidden': return [`Le titre « ${value} » est masqué`, 'Affiche-le : view.title à true sur cette section, avec edit_cv']
    case 'emailMissing': return ['Aucun e-mail lisible dans l’en-tête', 'Écris l’adresse e-mail en toutes lettres dans l’en-tête']
    case 'phoneMissing': return ['Aucun téléphone lisible dans l’en-tête', 'Écris le numéro de téléphone dans l’en-tête']
    case 'addressHidden': return [`L’adresse du lien « ${value} » n’est pas écrite dans le PDF`, 'Retire le libellé du lien : l’adresse courte s’affiche à la place']
    case 'charactersLost': return [`Caractères perdus dans le PDF : ${value}`, 'Remplace-les par des lettres ou des signes courants']
    case 'icons': return [`Icônes ou emojis : ${value}`, 'Remplace-les par des mots']
    case 'smallText': return [`Le plus petit texte fait ${value} pt`, 'Augmente la taille du texte pour atteindre 8 pt']
    case 'lowContrast': return [`Contraste trop faible (${value} pour 4,5 attendus)`, 'Éloigne la couleur du texte de celle de son fond : accent, text ou bg, avec set_layout']
    case 'hiddenCharacters': return ['Le texte contient des caractères invisibles', 'Réécris les passages copiés depuis un autre document']
    case 'outside': return ['Du texte sort de la page', 'Raccourcis les mots ou adresses trop longs']
    case 'tooManyPages': return [`${value} pages, deux au plus attendues`, 'Garde les éléments les plus utiles pour l’offre']
  }
}

const STATUS = { covered: 'couverte', toAdd: 'à ajouter', unproven: 'sans preuve' } as const

function requirementFix({ reason, needed }: RequirementMatch) {
  if (!needed) return 'Rien à faire : le groupe a déjà le nombre demandé'
  switch (reason) {
    case null: return undefined
    case 'missingFromCv': return 'Prouvée dans la Data, absente du CV : ajoute-la avec son factId'
    case 'toVerify': return 'Seulement à vérifier dans la Data : demande au candidat de confirmer, ne l’ajoute pas avant'
    case 'visibleUnproven': return 'Écrite dans le CV sans fait confirmé qui la nomme : demande au candidat, sinon retire-la'
    case 'noFact': return 'Aucun fait dans la Data : demande au candidat, ne l’ajoute pas sans preuve'
  }
}

const gain = (points: number) => (points > 0 ? { gain: `+${points} points` } : {})

// Le contrôle en phrases pour l'agent. L'app traduit les mêmes codes de son côté.
export function describeCheck(check: RevisionCheckResult) {
  return {
    pageCount: check.pageCount,
    lastPageFill: `${check.lastPageFill} %`,
    readability: {
      score: check.readability.score,
      problems: check.readability.checks.filter(({ issues }) => issues.length > 0).map(({ id, points, max, issues }) => ({
        check: CHECKS[id],
        ...gain(max - points),
        issues: issues.map((issue) => {
          const [problem, fix] = issueText(issue)
          return { problem, fix }
        })
      }))
    },
    match: check.match && {
      score: check.match.score,
      requirements: check.match.requirements.map((item) => ({
        name: item.name,
        importance: item.importance === 'required' ? 'obligatoire' : 'souhaitée',
        ...(item.group ? { group: `${item.group.name} (au moins ${item.group.min})` } : {}),
        status: STATUS[item.status],
        ...(item.fact ? { factId: item.fact.id, fact: item.fact.entry ? `${item.fact.text} (${item.fact.entry})` : item.fact.text } : {}),
        ...(requirementFix(item) ? { fix: requirementFix(item) } : {}),
        ...gain(item.needed ? item.gain : 0)
      }))
    }
  }
}
