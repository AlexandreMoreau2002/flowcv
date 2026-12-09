import { useState } from 'react'
import { ApiError } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import type { CvSummary } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { useCvActions, type ApplicationInput } from './useCvActions'

const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Le serveur ne répond pas. Tes CV ne sont pas modifiés.'

function suggestedTitle(source: CvSummary, offer: ApplicationInput) {
  const role = offer.role.trim()
  const company = offer.company.trim()
  if (role && company) return `${role} · ${company}`
  return role || company || `Copie de ${source.title}`
}

type DialogProps = { cv: CvSummary; onClose: () => void }

export function DuplicateDialog({ cv, onClose }: DialogProps) {
  const toast = useToast()
  const { duplicate } = useCvActions()
  const [offer, setOffer] = useState<ApplicationInput>({ company: '', role: '', link: '', text: '' })
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const hasOffer = Object.values(offer).some((value) => value.trim())

  const set = (key: keyof ApplicationInput) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setOffer({ ...offer, [key]: event.target.value })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (hasOffer && !offer.text.trim()) {
      setError('Colle le texte de l’offre, ou vide les autres champs.')
      return
    }
    const finalTitle = title.trim() || suggestedTitle(cv, offer)
    duplicate.mutate(
      { id: cv.id, title: finalTitle, application: hasOffer ? offer : null },
      {
        onSuccess: () => {
          onClose()
          toast.success('Variante indépendante créée')
        },
        onError: (failure) => setError(messageOf(failure))
      }
    )
  }

  return (
    <Modal onClose={onClose} title="Créer une variante">
      <form className="mod-form" noValidate onSubmit={submit}>
        <p className="mut">
          Copie indépendante de « {cv.title} ». Colle l’offre visée pour garder la trace de la candidature.
        </p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="r2">
          <div className="f">
            <label htmlFor="dup-company">Entreprise</label>
            <input className="in" id="dup-company" onChange={set('company')} value={offer.company} />
          </div>
          <div className="f">
            <label htmlFor="dup-role">Poste</label>
            <input className="in" id="dup-role" onChange={set('role')} value={offer.role} />
          </div>
        </div>
        <div className="f">
          <label htmlFor="dup-link">Lien de l’offre (facultatif)</label>
          <input className="in" id="dup-link" onChange={set('link')} type="url" value={offer.link} />
        </div>
        <div className="f">
          <label htmlFor="dup-text">Texte de l’offre</label>
          <textarea className="in" id="dup-text" onChange={set('text')} rows={5} value={offer.text} />
        </div>
        <div className="f">
          <label htmlFor="dup-title">Titre de la variante</label>
          <input
            className="in"
            id="dup-title"
            onChange={(event) => setTitle(event.target.value)}
            placeholder={suggestedTitle(cv, offer)}
            value={title}
          />
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">Annuler</button>
          <button aria-busy={duplicate.isPending} className="btn pri" disabled={duplicate.isPending} type="submit">
            <Icon name="copy" size={16} />
            {duplicate.isPending ? 'Création…' : 'Créer la variante'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function RenameDialog({ cv, onClose }: DialogProps) {
  const toast = useToast()
  const { rename } = useCvActions()
  const [title, setTitle] = useState(cv.title)
  const [error, setError] = useState('')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError('Donne un titre à ce CV.')
      return
    }
    rename.mutate(
      { id: cv.id, title: title.trim() },
      {
        onSuccess: () => {
          onClose()
          toast.success('CV renommé')
        },
        onError: (failure) => setError(messageOf(failure))
      }
    )
  }

  return (
    <Modal onClose={onClose} title="Renommer le CV">
      <form className="mod-form" noValidate onSubmit={submit}>
        <div className="f">
          <label htmlFor="rename-title">Titre</label>
          <input
            aria-describedby={error ? 'rename-error' : undefined}
            aria-invalid={Boolean(error)}
            className="in"
            id="rename-title"
            onChange={(event) => setTitle(event.target.value)}
            value={title}
          />
          {error && <p className="field-error" id="rename-error">{error}</p>}
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">Annuler</button>
          <button aria-busy={rename.isPending} className="btn pri" disabled={rename.isPending} type="submit">
            Renommer
          </button>
        </div>
      </form>
    </Modal>
  )
}

type DeleteProps = DialogProps & { variantCount: number; onDeleted?: () => void }

export function DeleteDialog({ cv, variantCount, onClose, onDeleted }: DeleteProps) {
  const toast = useToast()
  const { remove } = useCvActions()
  const [error, setError] = useState('')

  if (cv.kind === 'base' && variantCount > 0) {
    return (
      <Modal onClose={onClose} title="Garder le CV de base">
        <p>
          Le CV de base sert de point de départ à tes {variantCount} variante{variantCount > 1 ? 's' : ''}.
          Supprime d’abord les variantes, ou duplique-le avant.
        </p>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">Compris</button>
        </div>
      </Modal>
    )
  }

  const confirm = () => remove.mutate(cv.id, {
    onSuccess: () => {
      onClose()
      onDeleted?.()
      toast.success('CV supprimé')
    },
    onError: (failure) => setError(messageOf(failure))
  })

  const revisions = cv.revision.number
  return (
    <Modal onClose={onClose} title={`Supprimer « ${cv.title} » ?`}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <p className="mut">
        {revisions > 1 ? `Ses ${revisions} révisions et leurs PDF seront supprimés.` : 'Sa révision et son PDF seront supprimés.'}
        {cv.kind === 'variant' && ' Le CV de base n’est pas touché.'}
      </p>
      <div className="acts">
        <button className="btn" onClick={onClose} type="button">Annuler</button>
        <button aria-busy={remove.isPending} className="btn dark" disabled={remove.isPending} onClick={confirm} type="button">
          <Icon name="trash" size={16} />
          Supprimer
        </button>
      </div>
    </Modal>
  )
}
