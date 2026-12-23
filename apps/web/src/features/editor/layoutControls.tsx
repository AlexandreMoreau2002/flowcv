import { useId } from 'react'

// Un groupe replié montre l'essentiel de ses réglages.
export function Group({ title, summary, open = false, children }: { title: string; summary: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="grp fold" open={open}>
      <summary><h3>{title}</h3><span className="mut small">{summary}</span></summary>
      <div className="fold-body">{children}</div>
    </details>
  )
}

type SegmentProps<T> = { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }

export function Segment<T extends string | number | boolean>({ label, value, options, onChange }: SegmentProps<T>) {
  return (
    <div className="ctl">
      <div className="lab">{label}</div>
      <div aria-label={label} className="seg" role="group">
        {options.map(([option, name]) => (
          <button aria-pressed={value === option} className={value === option ? 'on' : ''} key={String(option)} onClick={() => onChange(option)} type="button">{name}</button>
        ))}
      </div>
    </div>
  )
}

export function Choice<T extends string>({ label, value, options, onChange }: SegmentProps<T>) {
  const id = useId()
  return (
    <div className="ctl">
      <label className="lab" htmlFor={id}>{label}</label>
      <select className="in" id={id} onChange={(event) => onChange(event.target.value as T)} value={value}>
        {options.map(([option, name]) => <option key={option} value={option}>{name}</option>)}
      </select>
    </div>
  )
}

type SliderProps = { label: string; shown: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }

export function Slider({ label, shown, onChange, ...range }: SliderProps) {
  const id = useId()
  return (
    <div className="sl">
      <label className="lab" htmlFor={id}>{label}</label>
      <output htmlFor={id}>{shown}</output>
      <input aria-valuetext={shown} id={id} onChange={(event) => onChange(Number(event.target.value))} type="range" {...range} />
    </div>
  )
}

export function Check({ label, name, checked, onChange }: { label: string; name?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="ck">
      <input aria-label={name} checked={checked} onChange={(event) => onChange(event.target.checked)} type="checkbox" />
      <span>{label}</span>
    </label>
  )
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="ck color">
      <input onChange={(event) => onChange(event.target.value)} type="color" value={value.toLowerCase()} />
      <span>{label}</span>
    </label>
  )
}
