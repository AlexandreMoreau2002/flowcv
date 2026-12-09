export function PreviewSkeleton() {
  return (
    <main aria-busy="true" className="wrap cv-view">
      <span className="sr-only" role="status">Chargement du CV…</span>
      <div aria-hidden="true" className="skeleton-title" />
      <div aria-hidden="true" className="preview-skeleton" />
    </main>
  )
}
