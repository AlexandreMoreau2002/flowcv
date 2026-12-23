import type { LayoutRow } from './LayoutPanel'
import { useI18n } from '../../i18n/I18nProvider'
import { LAYOUT_OPTIONS, sectionKind } from '@flowcv/cv'
import { Check, Choice, Segment } from './layoutControls'
import type { SectionIcon, SectionView } from '@flowcv/cv'

type Mode = NonNullable<SectionView['as']> | 'list'
type Props = { row: LayoutRow; icons: boolean; onChange: (settings: Pick<LayoutRow, 'brk' | 'icon' | 'view'>) => void }

const COLUMNS = [1, 2, 3, 4].map((n) => [n, String(n)] as const)

export function SectionSettings({ row, icons, onChange }: Props) {
  const { t } = useI18n()
  const view = row.view ?? {}
  const mode: Mode = view.as ?? 'list'
  const kind = sectionKind(row.title)

  // Une valeur d'origine n'est pas enregistrée : la rubrique garde alors son rendu de départ.
  const setView = (patch: SectionView) => {
    const next = Object.fromEntries(Object.entries({ ...view, ...patch }).filter(([, value]) => value !== undefined)) as SectionView
    onChange({ brk: row.brk, icon: row.icon, view: Object.keys(next).length ? next : undefined })
  }
  const setMode = (as: Mode) => setView({ as: as === 'list' ? undefined : as, level: undefined, sep: undefined, n: undefined })

  return (
    <div className="secb">
      <Choice<Mode> label={t('editor.layout.view.as')} onChange={setMode} options={(['list', ...LAYOUT_OPTIONS.as] as const).map((value) => [value, t(`editor.layout.view.modes.${value}`)])} value={mode} />
      {mode === 'levels' && (
        <>
          <Segment label={t('editor.layout.view.level')} onChange={(level) => setView({ level })} options={LAYOUT_OPTIONS.level.map((value) => [value, t(`editor.layout.view.levels.${value}`)] as const)} value={view.level ?? 'dots'} />
          <p className="mut small">{t('editor.layout.view.levelHint')}</p>
        </>
      )}
      {mode === 'compact' && <Segment label={t('editor.layout.view.sep')} onChange={(sep) => setView({ sep })} options={LAYOUT_OPTIONS.sep.map((value) => [value, t(`editor.layout.view.seps.${value}`)] as const)} value={view.sep ?? 'dot'} />}
      {(mode === 'grid' || mode === 'levels') && <Segment label={t('editor.layout.view.n')} onChange={(n) => setView({ n })} options={COLUMNS} value={view.n ?? (mode === 'grid' ? 2 : 1)} />}
      {mode === 'list' && kind !== 'profile' && (
        <>
          <Segment label={t('editor.layout.view.order')} onChange={(order) => setView({ order: order === 'role' ? undefined : order })} options={LAYOUT_OPTIONS.order.map((value) => [value, t(`editor.layout.view.orders.${value}`)] as const)} value={view.order ?? 'role'} />
          <Check checked={view.group ?? false} label={t('editor.layout.view.group')} onChange={(on) => setView({ group: on || undefined })} />
        </>
      )}
      {(kind === 'profile' || view.head) && <Check checked={view.head ?? false} label={t('editor.layout.view.head')} onChange={(on) => setView({ head: on || undefined })} />}
      <Check checked={view.title !== false} label={t('editor.layout.view.title')} onChange={(on) => setView({ title: on ? undefined : false })} />
      <Check checked={row.brk ?? false} label={t('editor.layout.view.brk')} onChange={(on) => onChange({ brk: on || undefined, icon: row.icon, view: row.view })} />
      {icons && (
        <Choice<SectionIcon | 'auto'>
          label={t('editor.layout.view.icon')}
          onChange={(icon) => onChange({ brk: row.brk, icon: icon === 'auto' ? undefined : icon, view: row.view })}
          options={[['auto', t('editor.layout.view.iconAuto')], ...LAYOUT_OPTIONS.icon.map((value) => [value, t(`editor.layout.view.icons.${value}`)] as const)]}
          value={row.icon ?? 'auto'}
        />
      )}
    </div>
  )
}
