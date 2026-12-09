import { useCreateCv } from './useCreateCv'

export function EmptyLibrary() {
  const createCv = useCreateCv()
  return (
    <main className="wrap">
      <div className="lhd">
        <div className="grow">
          <h1>Mes CV</h1>
          <p className="mut">Aucun CV pour l’instant.</p>
        </div>
      </div>
      <section className="card empty">
        <div className="sheets" aria-hidden="true">
          <i />
          <i />
          <i>+</i>
        </div>
        <div className="empty-copy">
          <h2>Commence par ton CV de base</h2>
          <p className="mut">
            Il sert de point de départ à chaque variante. Tu peux le composer toi-même ou laisser
            l’agent le recréer depuis une capture.
          </p>
          <div className="choices">
            <button className="choice" type="button">
              <span aria-hidden="true">✦</span>
              <span>
                <b>Demander à l’agent</b>
                <br />
                <span className="mut">Joins une capture de ton CV actuel dans Claude Code ou Codex.</span>
              </span>
            </button>
            <button
              aria-busy={createCv.isPending}
              className="choice"
              disabled={createCv.isPending}
              onClick={createCv.run}
              type="button"
            >
              <span aria-hidden="true">□</span>
              <span>
                <b>Créer un CV vide</b>
                <br />
                <span className="mut">Ajoute les sections une à une dans l’éditeur.</span>
              </span>
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
