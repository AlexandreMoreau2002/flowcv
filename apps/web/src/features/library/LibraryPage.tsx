import { useState } from 'react'
import { api } from '../../lib/api'
import { Navigate } from 'react-router'
import { EmptyLibrary } from './EmptyLibrary'
import { SkeletonGrid } from './SkeletonGrid'
import { useCreateCv } from './useCreateCv'
import { Icon } from '../../components/Icon'
import { CvCard, type CardAction } from './CvCard'
import { useQuery } from '@tanstack/react-query'
import { isUnauthorized } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import type { CvSummary } from '../../lib/types'
import { PageError } from '../../components/PageError'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { DeleteDialog, DuplicateDialog, RenameDialog } from './CvDialogs'

type Dialog = { action: CardAction; cv: CvSummary } | null

export function LibraryPage() {
  const { t } = useI18n()
  const query = useQuery({
    queryKey: ['cvs'],
    queryFn: () => api<{ cvs: CvSummary[] }>('/api/cvs'),
    retry: false
  })
  const skeletonVisible = useDelayedVisible(query.isPending)
  const [dialog, setDialog] = useState<Dialog>(null)
  const createCv = useCreateCv()

  if (query.isPending) return skeletonVisible ? <SkeletonGrid /> : null
  if (isUnauthorized(query.error)) return <Navigate replace to="/connexion" />
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />

  const { cvs } = query.data
  if (!cvs.length) return <EmptyLibrary />

  const close = () => setDialog(null)
  const variantsOf = (cv: CvSummary) => (cv.kind === 'base' ? cvs.filter((other) => other.kind === 'variant').length : 0)

  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>{t('library.title')}</h1>
          <p className="mut" role="status">
            {t('library.count', { count: cvs.length })}
          </p>
        </div>
        <button
          aria-busy={createCv.isPending}
          className="btn dark"
          disabled={createCv.isPending}
          onClick={createCv.run}
          type="button"
        >
          <Icon name="plus" />
          {createCv.isPending ? t('library.creating') : t('library.newCv')}
        </button>
      </div>
      <div className="grid">
        {cvs.map((cv) => (
          <CvCard cv={cv} key={cv.id} onAction={(action, target) => setDialog({ action, cv: target })} />
        ))}
      </div>
      {dialog?.action === 'duplicate' && <DuplicateDialog cv={dialog.cv} onClose={close} />}
      {dialog?.action === 'rename' && <RenameDialog cv={dialog.cv} onClose={close} />}
      {dialog?.action === 'delete' && (
        <DeleteDialog cv={dialog.cv} onClose={close} variantCount={variantsOf(dialog.cv)} />
      )}
    </main>
  )
}
