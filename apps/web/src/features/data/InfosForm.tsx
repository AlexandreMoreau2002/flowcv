import type { DataInfos } from '@flowcv/cv'
import { Icon } from '../../components/Icon'
import { useDialogSave } from './useDialogSave'
import { useI18n } from '../../i18n/I18nProvider'
import { useEffect, useRef, useState } from 'react'

const TEXT_FIELDS = ['name', 'title', 'email', 'phone', 'address'] as const

export function InfosForm({ infos }: { infos: DataInfos }) {
  const { t } = useI18n()
  // Seuls les champs touchés sont gardés ici : un conflit ne les efface pas.
  const [draft, setDraft] = useState<Partial<DataInfos>>({})
  const { save, error, pending } = useDialogSave(() => setDraft({}))
  const alert = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (error) alert.current?.focus()
  }, [error])

  const links = draft.links ?? infos.links
  const setLinks = (next: DataInfos['links']) => setDraft((current) => ({ ...current, links: next }))
  const setLink = (index: number, key: 'label' | 'url', value: string) => setLinks(links.map((link, at) => (at === index ? { ...link, [key]: value } : link)))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const merged = { ...infos, ...draft }
    const next = {
      ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, merged[field].trim()])),
      links: merged.links.map((link) => ({ label: link.label.trim(), url: link.url.trim() })).filter((link) => link.label || link.url)
    }
    void save([{ op: 'set_infos', infos: next }], t('data.infos.saved'))
  }

  return (
    <form aria-label={t('data.nav.informations')} className="card" onSubmit={submit}>
      <fieldset className="infos-fields" disabled={pending}>
        <div className="infos-grid">
          {TEXT_FIELDS.map((field) => (
            <div className="f" key={field}>
              <label htmlFor={`infos-${field}`}>{t(`data.infos.${field}`)}</label>
              <input
                className="in"
                id={`infos-${field}`}
                onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))}
                type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
                value={draft[field] ?? infos[field]}
              />
            </div>
          ))}
        </div>
        <h2>{t('data.infos.links')}</h2>
        {links.map((link, index) => (
          <div className="link-row" key={index}>
            <input aria-label={t('data.infos.linkLabel', { number: index + 1 })} className="in" onChange={(event) => setLink(index, 'label', event.target.value)} pattern=".*\S.*" required={Boolean(link.url)} value={link.label} />
            <input aria-label={t('data.infos.linkUrl', { number: index + 1 })} className="in" onChange={(event) => setLink(index, 'url', event.target.value)} pattern=".*\S.*" required={Boolean(link.label)} value={link.url} />
            <button aria-label={t('data.infos.removeLink', { number: index + 1 })} className="ib" onClick={() => setLinks(links.filter((_, at) => at !== index))} type="button"><Icon name="trash" size={16} /></button>
          </div>
        ))}
        <div className="infos-acts">
          <button className="btn sm" onClick={() => setLinks([...links, { label: '', url: '' }])} type="button"><Icon name="plus" size={16} /> {t('data.infos.addLink')}</button>
          <span className="grow" />
          <button className="btn pri" disabled={!Object.keys(draft).length} type="submit">{t('common.save')}</button>
        </div>
      </fieldset>
      {error && <p className="form-error" ref={alert} role="alert" tabIndex={-1}>{error}</p>}
    </form>
  )
}
