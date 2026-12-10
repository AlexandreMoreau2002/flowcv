// Shape of the editor (top bar, panel, sheet) while the CV loads.
export function EditorSkeleton() {
  return (
    <div aria-busy="true" className="editor">
      <span className="sr-only" role="status">Chargement du CV…</span>
      <div aria-hidden="true" className="edtop"><div className="skeleton-title" /></div>
      <div aria-hidden="true" className="ed">
        <div className="panel"><div className="pbody"><div className="sk-block" /><div className="sk-block" /><div className="sk-block" /></div></div>
        <div className="stage"><div className="preview-skeleton" /></div>
      </div>
    </div>
  )
}
