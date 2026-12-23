// Découpe la feuille en pages : blocs entiers, marges sur chaque page, sauts demandés, pied de page.
// La même fonction tourne dans l'aperçu et dans Chromium avant l'impression. Elle est envoyée sous forme de
// texte : aucun import, aucune variable extérieure. Elle se rejoue sans effet cumulé.
export function paginateSheet(sheet: HTMLElement, pageHeight: number): number {
  for (const added of [...sheet.querySelectorAll('[data-pg]')]) added.remove()
  sheet.style.height = 'auto'
  sheet.style.minHeight = `${pageHeight}px`
  const top = Number(sheet.dataset.top)
  const bottom = Number(sheet.dataset.bottom)

  // offsetTop ignore l'échelle de l'aperçu.
  const place = (element: HTMLElement) => {
    let y = 0
    for (let node: HTMLElement | null = element; node && node !== sheet; node = node.offsetParent as HTMLElement | null) y += node.offsetTop
    return y
  }
  const pushTo = (element: HTMLElement, from: number, to: number) => {
    const item = element.closest<HTMLElement>('.cv-i')
    const section = element.closest<HTMLElement>('.cv-s')
    const first = (parent: HTMLElement | null) => parent?.querySelector('.cv-h, .cv-g, .cv-ih, p, li, .cv-ro') === element
    // Le premier bloc d'un élément emmène l'élément entier, sauf dans une grille où il deviendrait une case.
    const target = item && first(item) && !item.parentElement?.classList.contains('cv-grid') ? item : element
    const spacer = document.createElement(target.tagName === 'LI' && !(section && first(section)) ? 'li' : 'div')
    spacer.dataset.pg = ''
    spacer.className = 'cv-gapper'
    spacer.style.height = `${to - from}px`
    if (section && first(section)) section.prepend(spacer)
    else target.before(spacer)
    const moved = place(element) - to
    if (moved) spacer.style.height = `${to - from - moved}px`
  }

  const blocks = [...sheet.querySelectorAll<HTMLElement>('.cv-h, .cv-g, .cv-ih, .cv-i p, .cv-i li, .cv-ro')]
  const leads = (element: HTMLElement) => element.matches('.cv-h, .cv-g, .cv-ih')
  for (const [index, block] of blocks.entries()) {
    if (block.closest('.cv-hd')) continue
    const y = place(block)
    const page = Math.floor(y / pageHeight)
    const start = page * pageHeight + (page ? top : 0)
    const section = block.closest('.cv-s')
    if (section?.classList.contains('brk') && section.querySelector('.cv-h, .cv-g, .cv-ih, p, li, .cv-ro') === block && !(page > 0 && y <= start + 1)) {
      pushTo(block, y, (page + 1) * pageHeight + top)
      continue
    }
    if (page && y < start - 1) {
      pushTo(block, y, start)
      continue
    }
    // Un titre ne reste jamais seul en bas de page : il suit le premier bloc qu'il annonce.
    let last = index
    while (leads(blocks[last]!) && blocks[last + 1]?.closest('.cv-s') === section) last += 1
    const end = place(blocks[last]!) + blocks[last]!.offsetHeight
    const limit = (page + 1) * pageHeight - bottom
    if (end > limit + 1 && y > start + 1 && end - y <= pageHeight - top - bottom) pushTo(block, y, (page + 1) * pageHeight + top)
  }

  let lowest = 0
  for (const block of sheet.querySelectorAll<HTMLElement>('.cv-hd, .cv-h, .cv-g, .cv-ih, .cv-i p, .cv-i li, .cv-ro')) lowest = Math.max(lowest, place(block) + block.offsetHeight)
  const pages = Math.max(1, Math.ceil((lowest - 1) / pageHeight))
  sheet.style.height = `${pages * pageHeight}px`

  const footer = sheet.querySelector<HTMLElement>('.cv-ft')
  if (footer) {
    for (let page = 1; page <= pages; page += 1) {
      const copy: HTMLElement = page === pages ? footer : footer.cloneNode(true) as HTMLElement
      copy.style.top = `${page * pageHeight - bottom}px`
      copy.style.bottom = 'auto'
      const number = copy.querySelector('.cv-pn')
      if (number) number.textContent = `${page} / ${pages}`
      if (copy !== footer) {
        copy.dataset.pg = ''
        footer.before(copy)
      }
    }
  }
  return pages
}

// __name est ajouté par certains outils de compilation autour des fonctions nommées.
export function paginateScript(pageHeight: number) {
  return `<script>var __name=function(f){return f};window.cvReady=(document.body.offsetHeight,document.fonts.ready).then(function(){return (${paginateSheet.toString()})(document.querySelector('.pg'),${pageHeight})})</script>`
}
