import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import type { CvSummary } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'

function OfferForm({ cv, onDone }: { cv: CvSummary; onDone?: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const current = cv.application
  const [company, setCompany] = useState(current?.company ?? '')
  const [role, setRole] = useState(current?.role ?? '')
  const [link, setLink] = useState(current?.link ?? '')
  const [text, setText] = useState(current?.text ?? '')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: () => api<{ cv: CvSummary }>(`/api/cvs/${cv.id}/application`, {
      method: 'PUT',
      body: JSON.stringify({ company, role, link, text })
    }),
    onSuccess: ({ cv: saved }) => {
      queryClient.setQueryData(['cv', cv.id], (old: { cv: CvSummary } | undefined) => (old ? { cv: { ...old.cv, application: saved.application } } : old))
      void queryClient.invalidateQueries({ queryKey: ['cvs'] })
      toast.success(current ? 'Offre mise à jour' : 'Offre liée')
      onDone?.()
    },
    onError: (failure) => setError(failure instanceof Error ? failure.message : 'Offre non enregistrée')
  })

  return (
    <form
      className="grp"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return setError('Colle le texte de l’offre.')
        setError('')
        mutation.mutate()
      }}
    >
      <h3>{current ? 'Modifier l’offre' : 'Lier une offre'}</h3>
      <div className="r2">
        <div className="f"><label htmlFor="of-company">Entreprise</label><input className="in" id="of-company" onChange={(event) => setCompany(event.target.value)} value={company} /></div>
        <div className="f"><label htmlFor="of-role">Poste</label><input className="in" id="of-role" onChange={(event) => setRole(event.target.value)} value={role} /></div>
      </div>
      <div className="f"><label htmlFor="of-link">Lien de l’offre (facultatif)</label><input className="in" id="of-link" onChange={(event) => setLink(event.target.value)} type="url" value={link} /></div>
      <div className="f">
        <label htmlFor="of-text">Texte de l’offre</label>
        <textarea aria-describedby={error ? 'of-error' : undefined} aria-invalid={!!error} className="in tall" id="of-text" onChange={(event) => setText(event.target.value)} value={text} />
        {error && <p className="field-error" id="of-error" role="alert">{error}</p>}
      </div>
      <div className="acts">
        {onDone && <button className="btn" onClick={onDone} type="button">Annuler</button>}
        <button className="btn dark" disabled={mutation.isPending} type="submit">{current ? 'Enregistrer l’offre' : 'Lier l’offre'}</button>
      </div>
    </form>
  )
}

export function OfferPanel({ cv }: { cv: CvSummary }) {
  const [editing, setEditing] = useState(false)
  const offer = cv.application

  if (!offer && cv.kind === 'base') {
    return (
      <div className="grp">
        <h3>Aucune offre liée</h3>
        <p className="mut">C’est ton CV de base. Duplique-le depuis la bibliothèque pour créer une variante liée à une candidature.</p>
        <Link className="btn sm start" to="/bibliotheque"><Icon name="copy" size={16} /> Aller à la bibliothèque</Link>
      </div>
    )
  }
  if (!offer) {
    return (
      <>
        <div className="grp"><h3>Aucune offre liée</h3><p className="mut">Colle le texte de l’offre pour garder la trace de la candidature.</p></div>
        <OfferForm cv={cv} />
      </>
    )
  }
  if (editing) return <OfferForm cv={cv} onDone={() => setEditing(false)} />

  return (
    <section aria-label="Offre liée" className="grp">
      <h3>Offre enregistrée</h3>
      <div><b>{offer.role || 'Poste non précisé'}</b>{offer.company && ` · ${offer.company}`}</div>
      {offer.link && <a className="mono" href={offer.link} rel="noreferrer" target="_blank">{offer.link}</a>}
      <p className="mut small pre">{offer.text}</p>
      <button className="btn sm start" onClick={() => setEditing(true)} type="button"><Icon name="edit" size={16} /> Modifier l’offre</button>
    </section>
  )
}
