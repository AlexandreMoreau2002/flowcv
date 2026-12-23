import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { errorMessage } from '../../lib/errors'
import { ResearchCard } from './ResearchCard'
import { RequirementsCard } from './RequirementsCard'
import { useI18n } from '../../i18n/I18nProvider'
import type { CvSummary } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'

function OfferForm({ cv, onDone }: { cv: CvSummary; onDone?: () => void }) {
  const { t } = useI18n()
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
      toast.success(current ? t('editor.offer.updated') : t('editor.offer.linked'))
      onDone?.()
    },
    onError: (failure) => setError(errorMessage(failure, t))
  })

  return (
    <form
      className="grp"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return setError(t('editor.offer.textRequired'))
        setError('')
        mutation.mutate()
      }}
    >
      <h3>{current ? t('editor.offer.editTitle') : t('editor.offer.linkTitle')}</h3>
      <div className="r2">
        <div className="f"><label htmlFor="of-company">{t('editor.offer.company')}</label><input className="in" id="of-company" onChange={(event) => setCompany(event.target.value)} value={company} /></div>
        <div className="f"><label htmlFor="of-role">{t('editor.offer.role')}</label><input className="in" id="of-role" onChange={(event) => setRole(event.target.value)} value={role} /></div>
      </div>
      <div className="f"><label htmlFor="of-link">{t('editor.offer.link')}</label><input className="in" id="of-link" onChange={(event) => setLink(event.target.value)} type="url" value={link} /></div>
      <div className="f">
        <label htmlFor="of-text">{t('editor.offer.text')}</label>
        <textarea aria-describedby={error ? 'of-error' : undefined} aria-invalid={!!error} className="in tall" id="of-text" onChange={(event) => setText(event.target.value)} value={text} />
        {error && <p className="field-error" id="of-error" role="alert">{error}</p>}
      </div>
      <div className="acts">
        {onDone && <button className="btn" onClick={onDone} type="button">{t('common.cancel')}</button>}
        <button className="btn dark" disabled={mutation.isPending} type="submit">{current ? t('editor.offer.saveOffer') : t('editor.offer.linkOffer')}</button>
      </div>
    </form>
  )
}

export function OfferPanel({ cv }: { cv: CvSummary }) {
  const { t } = useI18n()
  const [editing, setEditing] = useState(false)
  const offer = cv.application

  if (!offer && cv.kind === 'base') {
    return (
      <div className="grp">
        <h3>{t('editor.offer.noneTitle')}</h3>
        <p className="mut">{t('editor.offer.baseBody')}</p>
        <Link className="btn sm start" to="/bibliotheque"><Icon name="copy" size={16} /> {t('editor.offer.goLibrary')}</Link>
      </div>
    )
  }
  if (!offer) {
    return (
      <>
        <div className="grp"><h3>{t('editor.offer.noneTitle')}</h3><p className="mut">{t('editor.offer.pasteBody')}</p></div>
        <OfferForm cv={cv} />
      </>
    )
  }
  if (editing) return <OfferForm cv={cv} onDone={() => setEditing(false)} />

  return (
    <>
      <section aria-label={t('editor.offer.linkedLabel')} className="grp">
        <h3>{t('editor.offer.savedTitle')}</h3>
        <div><b>{offer.role || t('editor.offer.roleUnknown')}</b>{offer.company && ` · ${offer.company}`}</div>
        {offer.link && <a className="mono" href={offer.link} rel="noreferrer" target="_blank">{offer.link}</a>}
        <p className="mut small pre">{offer.text}</p>
        <button className="btn sm start" onClick={() => setEditing(true)} type="button"><Icon name="edit" size={16} /> {t('editor.offer.edit')}</button>
      </section>
      <RequirementsCard cvId={cv.id} key={JSON.stringify(offer.requirements)} offer={offer} />
      {offer.research && <ResearchCard research={offer.research} />}
    </>
  )
}
