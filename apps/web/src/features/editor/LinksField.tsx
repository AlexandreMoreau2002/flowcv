import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n/I18nProvider'
import { linkIssue, shortAddress, type CvLink } from '@flowcv/cv'

type Props = { id: string; links: CvLink[] | undefined; onChange: (links: CvLink[] | undefined) => void }

export function LinksField({ id, links = [], onChange }: Props) {
  const { t } = useI18n()
  const setLink = (index: number, key: 'label' | 'url', value: string) => onChange(links.map((link, at) => (at === index ? { ...link, [key]: value } : link)))
  const remove = (index: number) => {
    const next = links.filter((_, at) => at !== index)
    onChange(next.length ? next : undefined)
  }

  return (
    <div aria-labelledby={`${id}title`} className="f links" role="group">
      <span className="mut small" id={`${id}title`}>{t('editor.content.links')}</span>
      {links.map((link, index) => {
        const issue = link.url.trim() ? linkIssue(link) : null
        const described = issue ? `${id}${index}issue` : undefined
        const number = index + 1
        return (
          <div key={index}>
            <div className="link-row">
              <input aria-describedby={described} aria-label={t('editor.content.linkLabel', { number })} className="in" onChange={(event) => setLink(index, 'label', event.target.value)} placeholder={shortAddress(link.url) || t('editor.content.linkText')} value={link.label ?? ''} />
              <input aria-describedby={described} aria-invalid={issue === 'invalid'} aria-label={t('editor.content.linkUrl', { number })} className="in" inputMode="url" onChange={(event) => setLink(index, 'url', event.target.value)} placeholder={t('editor.content.linkAddress')} value={link.url} />
              <button aria-label={t('editor.content.removeLink', { number })} className="ib" onClick={() => remove(index)} type="button"><Icon name="trash" size={16} /></button>
            </div>
            {issue && <p className="field-error" id={described}>{t(issue === 'invalid' ? 'editor.content.linkInvalid' : 'editor.content.linkMismatch')}</p>}
          </div>
        )
      })}
      <button className="btn sm start" onClick={() => onChange([...links, { url: '' }])} type="button"><Icon name="plus" size={16} /> {t('editor.content.addLink')}</button>
    </div>
  )
}
