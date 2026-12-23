import { useState } from 'react'
import { api } from '../../lib/api'
import { useNavigate } from 'react-router'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import { errorMessage } from '../../lib/errors'
import { useQuery } from '@tanstack/react-query'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { Segment } from '../editor/layoutControls'
import { useTemplateActions } from './useTemplates'
import { CvPreview } from '../../components/CvPreview'
import type { CvSummary, Template } from '../../lib/types'
import { TEMPLATE_MODELS, templatePreview } from '@flowcv/cv'

type DialogProps = { template: Template; onClose: () => void }

const NAME_LIMIT = 80
const previews = {
  fr: TEMPLATE_MODELS.map((model) => templatePreview(model, 'fr')),
  en: TEMPLATE_MODELS.map((model) => templatePreview(model, 'en'))
}

export function CreateDialog({ onClose }: { onClose: () => void }) {
  const { locale, t } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const { create } = useTemplateActions()
  const [source, setSource] = useState<'model' | 'cv'>('model')
  const [model, setModel] = useState(TEMPLATE_MODELS[0]!.id)
  const [cvId, setCvId] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const cvs = useQuery({ queryKey: ['cvs'], queryFn: () => api<{ cvs: CvSummary[] }>('/api/cvs'), retry: false }).data?.cvs ?? []
  const cv = cvs.find(({ id }) => id === cvId) ?? cvs[0]
  const suggested = (source === 'cv' ? cv?.title : TEMPLATE_MODELS.find(({ id }) => id === model)?.name[locale])?.slice(0, NAME_LIMIT) ?? ''

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (source === 'cv' && !cv) return
    create.mutate({ name: name.trim() || suggested, from: source === 'cv' ? { cvId: cv!.id } : { model } }, {
      onSuccess: ({ template }) => {
        toast.success(t('templates.create.done'))
        navigate(`/templates/${template.id}`)
      },
      onError: (failure) => setError(errorMessage(failure, t))
    })
  }

  return (
    <Modal onClose={onClose} title={t('templates.create.title')}>
      <form className="mod-form" noValidate onSubmit={submit}>
        {error && <div className="form-error" role="alert">{error}</div>}
        {cvs.length > 0 && <Segment label={t('templates.create.from')} onChange={setSource} options={[['model', t('templates.create.fromModel')], ['cv', t('templates.create.fromCv')]]} value={source} />}
        {source === 'model'
          ? (
            <div aria-label={t('templates.create.models')} className="tpl-models" role="group">
              {TEMPLATE_MODELS.map(({ id, name: names }, index) => (
                <button aria-label={names[locale]} aria-pressed={model === id} className={model === id ? 'on' : ''} key={id} onClick={() => setModel(id)} type="button">
                  <CvPreview clip document={previews[locale][index]!} />
                  <span>{names[locale]}</span>
                </button>
              ))}
            </div>
          )
          : (
            <div className="f">
              <label htmlFor="template-cv">{t('templates.create.cv')}</label>
              <select className="in" id="template-cv" onChange={(event) => setCvId(event.target.value)} value={cv?.id}>
                {cvs.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
              </select>
              <p className="mut small">{t('templates.create.cvHint')}</p>
            </div>
          )}
        <div className="f">
          <label htmlFor="template-name">{t('templates.create.name')}</label>
          <input className="in" id="template-name" maxLength={NAME_LIMIT} onChange={(event) => setName(event.target.value)} placeholder={suggested} value={name} />
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
          <button aria-busy={create.isPending} className="btn pri" disabled={create.isPending} type="submit">{t('templates.create.submit')}</button>
        </div>
      </form>
    </Modal>
  )
}

// Dupliquer et renommer demandent la même chose : un nom.
export function NameDialog({ template, duplicate = false, onClose }: DialogProps & { duplicate?: boolean }) {
  const { t } = useI18n()
  const toast = useToast()
  const { create, update } = useTemplateActions()
  const [name, setName] = useState(duplicate ? t('templates.copyOf', { name: template.name }).slice(0, NAME_LIMIT) : template.name)
  const [error, setError] = useState('')
  const pending = create.isPending || update.isPending

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const options = {
      onSuccess: () => {
        onClose()
        toast.success(t(duplicate ? 'templates.duplicateDone' : 'templates.renameDone'))
      },
      onError: (failure: Error) => setError(errorMessage(failure, t))
    }
    if (duplicate) create.mutate({ name: name.trim(), from: { templateId: template.id } }, options)
    else update.mutate({ id: template.id, name: name.trim() }, options)
  }

  return (
    <Modal onClose={onClose} title={t(duplicate ? 'templates.duplicateTitle' : 'templates.renameTitle')}>
      <form className="mod-form" noValidate onSubmit={submit}>
        <div className="f">
          <label htmlFor="template-name">{t('templates.create.name')}</label>
          <input aria-describedby={error ? 'template-name-error' : undefined} aria-invalid={Boolean(error)} className="in" id="template-name" maxLength={NAME_LIMIT} onChange={(event) => setName(event.target.value)} value={name} />
          {error && <p className="field-error" id="template-name-error" role="alert">{error}</p>}
        </div>
        <div className="acts">
          <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
          <button aria-busy={pending} className="btn pri" disabled={pending} type="submit">{t(duplicate ? 'templates.duplicate' : 'templates.rename')}</button>
        </div>
      </form>
    </Modal>
  )
}

export function DeleteTemplateDialog({ template, onClose }: DialogProps) {
  const { t } = useI18n()
  const toast = useToast()
  const { remove } = useTemplateActions()
  const [error, setError] = useState('')
  const confirm = () => remove.mutate(template.id, {
    onSuccess: () => {
      onClose()
      toast.success(t('templates.deleteDone'))
    },
    onError: (failure) => setError(errorMessage(failure, t))
  })

  return (
    <Modal onClose={onClose} title={t('templates.deleteTitle', { name: template.name })}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <p className="mut">{template.usedBy ? t('templates.deleteBody', { count: template.usedBy }) : t('templates.deleteUnused')}</p>
      <div className="acts">
        <button className="btn" onClick={onClose} type="button">{t('common.cancel')}</button>
        <button aria-busy={remove.isPending} className="btn dark" disabled={remove.isPending} onClick={confirm} type="button"><Icon name="trash" size={16} />{t('templates.delete')}</button>
      </div>
    </Modal>
  )
}
