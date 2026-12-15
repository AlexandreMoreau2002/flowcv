import { useState } from 'react'
import { NetworkError } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import type { CvSummary } from '../../lib/types'
import { errorMessage } from '../../lib/errors'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { useCvActions, type ApplicationInput } from './useCvActions'

type Translate = ReturnType<typeof useI18n>['t']

const messageOf = (error: unknown, t: Translate) =>
  error instanceof NetworkError ? t('library.networkError') : errorMessage(error, t)

function suggestedTitle(source: CvSummary, offer: ApplicationInput, t: Translate) {
  const role = offer.role.trim()
  const company = offer.company.trim()
  if (role && company) return `${role} · ${company}`
  return role || company || t('library.duplicate.copyOf', { title: source.title })
}

type DialogProps = { cv: CvSummary; onClose: () => void }

export function DuplicateDialog({ cv, onClose }: DialogProps) {
  const { t } = useI18n()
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
      setError(t('library.duplicate.textRequired'))
      return
    }
    const finalTitle = title.trim() || suggestedTitle(cv, offer, t)
    duplicate.mutate(
      { id: cv.id, title: finalTitle, application: hasOffer ? offer : null },
      {
        onSuccess: () => {
          onClose()
          toast.success(t('library.duplicate.done'))
        },
        onError: (failure) => setError(messageOf(failure, t))
      }
    )
  }

  return (
    <Modal onClose={onClose} title={t('library.duplicate.title')}>
      <form className="mod-form" noValidate onSubmit={submit}>
        <p className="mut">
          {t('library.duplicate.intro', { title: cv.title })}
        </p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="r2">
          <div className="f">
            <label htmlFor="dup-company">{t('library.duplicate.company')}</label>
            <input className="in" id="dup-company" onChange={set('company')} value={offer.company} />
          </div>
          <div className="f">
            <label htmlFor="dup-role">{t('library.duplicate.role')}</label>
            <input className="in" id="dup-role" onChange={set('role')} value={offer.role} />
          </div>
        </div>
        <div className="f">
          <label htmlFor="dup-link">{t('library.duplicate.link')}</label>
          <input className="in" id="dup-link" onChange={set('link')} type="url" value={offer.link} />
        </div>
        <div className="f">
          <label htmlFor="dup-text">{t('library.duplicate.text')}</label>
          <textarea className="in" id="dup-text" onChange={set('text')} rows={5} value={offer.text} />
        </div>
        <div className="f">
          <label htmlFor="dup-title">{t('library.duplicate.variantTitle')}</label>
          <input
            className="in"
            id="dup-title"
            onChange={(event) => setTitle(event.target.value)}
            placeholder={suggestedTitle(cv, offer, t)}
            value={title}
          />
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
          <button aria-busy={duplicate.isPending} className="btn pri" disabled={duplicate.isPending} type="submit">
            <Icon name="copy" size={16} />
            {duplicate.isPending ? t('library.duplicate.pending') : t('library.duplicate.submit')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function RenameDialog({ cv, onClose }: DialogProps) {
  const { t } = useI18n()
  const toast = useToast()
  const { rename } = useCvActions()
  const [title, setTitle] = useState(cv.title)
  const [error, setError] = useState('')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError(t('library.rename.required'))
      return
    }
    rename.mutate(
      { id: cv.id, title: title.trim() },
      {
        onSuccess: () => {
          onClose()
          toast.success(t('library.rename.done'))
        },
        onError: (failure) => setError(messageOf(failure, t))
      }
    )
  }

  return (
    <Modal onClose={onClose} title={t('library.rename.title')}>
      <form className="mod-form" noValidate onSubmit={submit}>
        <div className="f">
          <label htmlFor="rename-title">{t('library.rename.field')}</label>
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
          <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
          <button aria-busy={rename.isPending} className="btn pri" disabled={rename.isPending} type="submit">
            {t('library.rename.submit')}
          </button>
        </div>
      </form>
    </Modal>
  )
}

type DeleteProps = DialogProps & { variantCount: number; onDeleted?: () => void }

export function DeleteDialog({ cv, variantCount, onClose, onDeleted }: DeleteProps) {
  const { t } = useI18n()
  const toast = useToast()
  const { remove } = useCvActions()
  const [error, setError] = useState('')

  if (cv.kind === 'base' && variantCount > 0) {
    return (
      <Modal onClose={onClose} title={t('library.delete.keepTitle')}>
        <p>
          {t('library.delete.keepBody', { count: variantCount })}
        </p>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">{t('library.delete.understood')}</button>
        </div>
      </Modal>
    )
  }

  const confirm = () => remove.mutate(cv.id, {
    onSuccess: () => {
      onClose()
      onDeleted?.()
      toast.success(t('library.delete.done'))
    },
    onError: (failure) => setError(messageOf(failure, t))
  })

  const revisions = cv.revision.number
  return (
    <Modal onClose={onClose} title={t('library.delete.title', { title: cv.title })}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <p className="mut">
        {t('library.delete.revisions', { count: revisions })}
        {cv.kind === 'variant' && ` ${t('library.delete.baseUntouched')}`}
      </p>
      <div className="acts">
        <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
        <button aria-busy={remove.isPending} className="btn dark" disabled={remove.isPending} onClick={confirm} type="button">
          <Icon name="trash" size={16} />
          {t('common.delete')}
        </button>
      </div>
    </Modal>
  )
}
