import { SkeletonCard } from '../../components/SkeletonCard'

export function SkeletonGrid() {
  return (
    <main aria-busy="true" className="wrap">
      <div className="grid">
        <span className="sr-only" role="status">Chargement des CV…</span>
        {Array.from({ length: 6 }, (_, index) => <SkeletonCard key={index} />)}
      </div>
    </main>
  )
}
