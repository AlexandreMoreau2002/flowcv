// Règles d'origine, sans changement : un CV sans nouveau réglage n'utilise qu'elles.
export const cvBaseCss = `
.pg { position: relative; box-sizing: border-box; background: #fff; color: #1a1a1a; text-align: left; }
.cv-hd { display: flex; align-items: flex-start; gap: 24px; margin-bottom: calc(var(--cv-gap) * 2.2); }
.cv-hd > div { flex: 1; }
.cv-hd.center { text-align: center; }
.cv-hd.center .cv-c { justify-content: center; }
.cv-ph { order: 2; display: grid; flex: none !important; width: 112px; height: 136px; place-items: center; background: linear-gradient(150deg, #d2ba9c, #b28c6e); color: #fff; font: 600 34px "Josefin Sans"; }
.cv-n { color: var(--cv-ac); font-size: var(--cv-name); font-weight: 700; line-height: 1.1; }
.cv-r { margin-top: 2px; font-size: 1.15em; }
.cv-c { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 8px; font-size: .92em; }
.cv-b.two { display: grid; grid-template-columns: 1.62fr 1fr; gap: 28px; }
.cv-s { margin-bottom: calc(var(--cv-gap) * 1.6); }
.cv-h { margin: 0 0 calc(var(--cv-gap) * .8); padding-bottom: 2px; color: var(--cv-ac); font-family: inherit; font-size: var(--cv-h); font-weight: 700; letter-spacing: 0; line-height: 1.25; }
.cv-h.line { border-bottom: 2px solid var(--cv-ac); }
.cv-h.fill { padding: 3px 8px; background: color-mix(in srgb, var(--cv-ac) 12%, #fff); }
.cv-h.up { font-size: calc(var(--cv-h) * .86); letter-spacing: .04em; text-transform: uppercase; }
.cv-i { margin-bottom: var(--cv-gap); }
.cv-i p { margin: 0; }
.cv-ih { display: flex; flex-direction: column; }
.cv-ih.right { flex-direction: row; justify-content: space-between; gap: 12px; }
.cv-ih.right .cv-d { white-space: nowrap; }
.cv-i i { font-style: italic; }
.cv-i ul { margin: 1px 0 0; padding-left: 1.1em; }
.cv-k { color: #555; }
.cv-c a, .cv-l a { color: inherit; overflow-wrap: anywhere; text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); text-decoration-thickness: 1px; text-underline-offset: 2px; }
`

// Règles des nouveaux réglages : elles ne visent que les feuilles marquées « x ».
export const cvExtraCss = `
.pg.x { color: var(--cv-ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.pg.managed { overflow: clip; }
.x.no-name .cv-n, .x.no-titles .cv-h { color: inherit; }
.x.on-role .cv-r, .x.on-dates .cv-d, .x.on-entries .cv-ih b, .x.on-entries .cv-g, .x.on-subtitles .cv-su { color: var(--cv-ac); }
.x.ink .cv-k, .x .zone .cv-k { color: inherit; }
.x .cv-hd.right { text-align: right; }
.x .cv-hd.right .cv-c, .x .cv-hd.right .cv-nr { justify-content: flex-end; }
.x .cv-hd.center .cv-nr { justify-content: center; }
.x .cv-hd.zone { margin: calc(-1 * var(--cv-my)) calc(-1 * var(--cv-mx)) calc(var(--cv-gap) * 2.2); padding: var(--cv-my) var(--cv-mx); }
.x .zone { color: var(--cv-ink); }
.x .cv-n { font-family: var(--cv-nf, inherit); }
.x .cv-n.normal { font-weight: 400; }
.x .cv-n.caps { letter-spacing: .04em; text-transform: uppercase; }
.x .cv-r { font-size: var(--cv-role, 1.15em); }
.x .cv-r.bold { font-weight: 700; }
.x .cv-r.italic { font-style: italic; }
.x .cv-nr { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 14px; }
.x .cv-ph { order: 0; width: var(--cv-pw); height: var(--cv-phh); overflow: hidden; border-radius: var(--cv-pr); }
.x .cv-ph.right { order: 2; }
.x .cv-ph img { display: block; width: 100%; height: 100%; object-fit: cover; }
.x .cv-ph.gray { filter: grayscale(1); }
.x .cv-hd.stack { flex-direction: column; gap: 12px; }
.x .cv-hd.stack > div { flex: none; }
.x .cv-hd.stack.center { align-items: center; }
.x .cv-hd.stack.right { align-items: flex-end; }
.x .cv-c { align-items: center; }
.x .cv-ct { display: inline-flex; align-items: center; gap: .45em; min-width: 0; overflow-wrap: anywhere; }
.x .cv-sp { font-style: normal; }
.x .cv-ic { flex: none; width: 1.1em; height: 1.1em; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 2; vertical-align: -.18em; }
.x .cv-ic.f { fill: currentColor; stroke-width: 1; }
.x .cv-ib { display: inline-grid; flex: none; box-sizing: border-box; width: 1.75em; height: 1.75em; place-items: center; color: var(--cv-ac); }
.x.no-icons .cv-ib { color: inherit; }
.x .cv-ib.outline, .x .cv-ib.solid { width: auto; height: auto; }
.x .cv-ib.circle, .x .cv-ib.square { border: 1px solid currentColor; }
.x .cv-ib.circle, .x .cv-ib.circleFill, .x .cv-ib.soft { border-radius: 50%; }
.x .cv-ib.square, .x .cv-ib.squareFill { border-radius: 3px; }
.x .cv-ib.circleFill, .x .cv-ib.squareFill { background: var(--cv-ac); color: var(--cv-on); }
.x.no-icons .cv-ib.circleFill, .x.no-icons .cv-ib.squareFill { background: var(--cv-ink); color: var(--cv-bg); }
.x .cv-ib.soft { background: color-mix(in srgb, currentColor 15%, transparent); }
.x .cv-c a.plain, .x .cv-l a.plain { text-decoration: none; }
.x a.blue { color: #1155cc; }
.x .cv-li { margin-left: .25em; font-size: .8em; }
.x:not(.no-linkIcons) .cv-li { color: var(--cv-ac); }
.x .cv-b.two { grid-template-columns: var(--cv-cols, 1.62fr 1fr); }
.x .cv-as { display: grid; gap: 28px; }
.x .cv-as > div { min-width: 0; }
.x .cv-as.left { grid-template-columns: var(--cv-side) minmax(0, 1fr); }
.x .cv-as.right { grid-template-columns: minmax(0, 1fr) var(--cv-side); }
.x .cv-as.right > .cv-ac { order: 2; }
.x .cv-h { --cv-rule: var(--cv-ac); }
.x.no-rules .cv-h { --cv-rule: var(--cv-ink); }
.x .cv-h.line { border-bottom-color: var(--cv-rule); }
.x .cv-h.fill { background: color-mix(in srgb, var(--cv-rule) 12%, var(--cv-bg)); }
.x .cv-h.top { padding: 3px 0 0; border-top: 2px solid var(--cv-rule); }
.x .cv-h.both { padding: 3px 0; border-top: 1px solid var(--cv-rule); border-bottom: 1px solid var(--cv-rule); }
.x .cv-h.box { padding: 2px 8px; border: 1.5px solid var(--cv-rule); }
.x .cv-h.bar { padding: 0 0 0 8px; border-left: 4px solid var(--cv-rule); }
.x .cv-h.solid { padding: 3px 8px; background: var(--cv-rule); color: var(--cv-on); }
.x.no-rules .cv-h.solid { color: var(--cv-bg); }
.x .cv-h .cv-ic { margin-right: .4em; }
.x .cv-ih { font-size: var(--cv-eh, inherit); }
.x .cv-ih.right { flex-wrap: wrap; gap: 0 12px; }
.x .cv-ih.right > div { flex: 1 1 55%; }
.x .cv-ih.right .cv-d { text-align: right; }
.x .normal { font-weight: 400; font-style: normal; }
.x .bold { font-weight: 700; font-style: normal; }
.x .italic { font-weight: 400; font-style: italic; }
.x .cv-bl { display: block; }
.x .cv-in { padding-left: 1.2em; }
.x .cv-i ul.dash { list-style-type: '-  '; }
.x .cv-i.cols { display: grid; grid-template-columns: 9.5em minmax(0, 1fr); gap: 0 1em; }
.x .cv-g { margin-bottom: 1px; font-weight: 700; font-size: var(--cv-eh, inherit); }
.x .cv-grid { display: grid; grid-template-columns: repeat(var(--cv-n), minmax(0, 1fr)); gap: 0 18px; }
.x .cv-i.tight { margin-bottom: calc(var(--cv-gap) * .35); }
.x .cv-s > .cv-i.tight:last-child { margin-bottom: var(--cv-gap); }
.x .cv-chips { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 6px; }
.x .cv-chip { padding: 1px 8px; border: 1px solid var(--cv-ac); border-radius: 10px; }
.x.no-levels .cv-chip { border-color: currentColor; }
.x .cv-lv { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.x .cv-dots { display: inline-flex; flex: none; gap: 3px; color: var(--cv-ac); }
.x .cv-bar { flex: none; width: 5.5em; height: 5px; overflow: hidden; border-radius: 3px; background: color-mix(in srgb, currentColor 20%, transparent); color: var(--cv-ac); }
.x.no-levels .cv-dots, .x.no-levels .cv-bar { color: inherit; }
.x .cv-dots i { box-sizing: border-box; width: 8px; height: 8px; border: 1px solid currentColor; border-radius: 50%; }
.x .cv-dots i.on, .x .cv-bar i { background: currentColor; }
.x .cv-bar i { display: block; height: 100%; }
.x .cv-hp { margin-top: 8px; }
.x .cv-hp .cv-s { margin-bottom: 0; }
.x .cv-hd.center .cv-hp { text-align: center; }
.x .cv-ft { position: absolute; right: var(--cv-mx); bottom: 0; left: var(--cv-mx); display: flex; height: var(--cv-fh); align-items: center; justify-content: center; gap: 14px; font-size: 11px; line-height: 1.2; }
.x .cv-gapper { margin: 0 !important; padding: 0; list-style: none; }
`
