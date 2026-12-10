export function AppLoader() {
  return (
    <div aria-busy="true" className="loader">
      <div aria-hidden="true" className="loader-sheets">
        <i />
        <i />
      </div>
      <strong>flowcv</strong>
      <div aria-hidden="true" className="loader-track">
        <i />
      </div>
      <p role="status">Ouverture de ta bibliothèque…</p>
    </div>
  )
}
