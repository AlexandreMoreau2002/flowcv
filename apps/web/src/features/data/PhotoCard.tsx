import { DATA_KEY } from './useData'
import { MEGABYTE } from './fileSize'
import type { DataState } from './api'
import { useRef, useState } from 'react'
import { DataDialog } from './DataDialog'
import { upload, api } from '../../lib/api'
import { errorMessage } from '../../lib/errors'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n/I18nProvider'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function PhotoCard({ photo, name }: { photo: DataState['photo']; name: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const client = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const refresh = () => client.invalidateQueries({ queryKey: DATA_KEY })
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join('')

  const send = useMutation({
    mutationFn: (file: File) => upload('/api/data/photo', file, { method: 'PUT' }),
    onSuccess: async () => {
      await refresh()
      toast.success(t('data.photo.saved'))
    },
    onError: (failure) => setError(errorMessage(failure, t))
  })
  const remove = useMutation({
    mutationFn: () => api('/api/data/photo', { method: 'DELETE' }),
    onSuccess: async () => {
      await refresh()
      setConfirming(false)
      toast.success(t('data.photo.removed'))
    }
  })

  const choose = (file: File | undefined) => {
    if (!file) return
    setError('')
    if (file.size > 5 * MEGABYTE) return setError(t('errors.fileTooLarge'))
    send.mutate(file)
  }

  return (
    <section aria-labelledby="photo-title" className="card photo-card">
      <span className="photo-round">
        {photo
          ? <img alt={t('data.photo.alt')} src={`/api/data/photo?v=${encodeURIComponent(photo.updatedAt)}`} />
          : <span aria-hidden="true">{initials || '?'}</span>}
      </span>
      <div className="grow photo-text">
        <h2 id="photo-title">{t('data.photo.title')}</h2>
        <p className="mut small">{t('data.photo.help')}</p>
        <div className="photo-acts">
          <button className="btn dark" disabled={send.isPending} onClick={() => input.current?.click()} type="button">
            {send.isPending ? t('data.photo.sending') : photo ? t('data.photo.replace') : t('data.photo.add')}
          </button>
          {photo && <button className="btn ghost remove" disabled={send.isPending} onClick={() => { remove.reset(); setConfirming(true) }} type="button">{t('data.photo.delete')}</button>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <input
        accept="image/png,image/jpeg,image/webp"
        data-testid="photo-input"
        hidden
        onChange={(event) => { choose(event.target.files?.[0]); event.target.value = '' }}
        ref={input}
        type="file"
      />
      {confirming && (
        <DataDialog
          danger
          error={remove.isError ? errorMessage(remove.error, t) : ''}
          onClose={() => setConfirming(false)}
          onSubmit={() => remove.mutate()}
          pending={remove.isPending}
          submitLabel={t('common.delete')}
          title={t('data.photo.confirmDelete')}
        >
          <p>{t('data.photo.confirmDeleteBody')}</p>
        </DataDialog>
      )}
    </section>
  )
}
