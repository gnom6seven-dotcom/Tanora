import { CloudSun, Flame, MapPin } from 'lucide-react'
import type { CompileResponse, Preset, PresetId } from '../types'

export interface SiteInput {
  site_name: string
  latitude: number
  longitude: number
  date: string
}

interface Props {
  presets: Preset[]
  active: PresetId | null
  site: SiteInput
  meta: CompileResponse['meta'] | null
  onPreset: (p: Preset) => void
  onSiteChange: (s: SiteInput) => void
}

// Pill text is fixed by the build brief, not the engine label.
const PILL: Record<PresetId, string> = { demo_normal: 'Normal Hot Day', demo_extreme_2025: 'Extreme Heat Day — Oct 2025 Archive' }

export default function PresetBar({ presets, active, site, meta, onPreset, onSiteChange }: Props) {
  const field = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm num'
  return (
    <section aria-label="Presets" className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => {
          const on = active === p.id
          const extreme = p.id === 'demo_extreme_2025'
          const Icon = extreme ? Flame : CloudSun
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onPreset(p)}
              aria-pressed={on}
              className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                on
                  ? extreme ? 'border-breach bg-breach text-white' : 'border-safe bg-safe text-white'
                  : 'border-slate-300 bg-white text-slate-ink hover:border-slate-500'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {PILL[p.id] ?? p.label}
            </button>
          )
        })}
      </div>

      <details className="rounded-lg border border-slate-200 bg-white">
        <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-slate-ink">
          Custom site &amp; date
        </summary>
        <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
          <label className="col-span-2 text-xs font-medium text-slate-600">
            Site / city name
            <input className={field} value={site.site_name} onChange={(e) => onSiteChange({ ...site, site_name: e.target.value })} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Latitude
            <input type="number" step="0.0001" className={field} value={site.latitude}
              onChange={(e) => onSiteChange({ ...site, latitude: Number(e.target.value) })} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Longitude
            <input type="number" step="0.0001" className={field} value={site.longitude}
              onChange={(e) => onSiteChange({ ...site, longitude: Number(e.target.value) })} />
          </label>
          <label className="col-span-2 text-xs font-medium text-slate-600 sm:col-span-1">
            Date
            <input type="date" className={field} value={site.date} onChange={(e) => onSiteChange({ ...site, date: e.target.value })} />
          </label>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-slate-ink px-3 py-2 text-xs text-slate-200 num" aria-label="Data transparency">
        <MapPin className="h-3.5 w-3.5 text-amber" aria-hidden />
        <span className="font-semibold text-white">{meta?.site_name ?? site.site_name}</span>
        <span aria-hidden>•</span>
        <span>{meta?.date ?? site.date}</span>
        <span aria-hidden>•</span>
        <span>{(meta?.latitude ?? site.latitude).toFixed(4)}, {(meta?.longitude ?? site.longitude).toFixed(4)}</span>
        <span aria-hidden>•</span>
        <span>{meta?.data_source ?? '—'}</span>
        <span aria-hidden>•</span>
        <span>{meta?.wbgt_model ?? 'Liljegren et al. (2008) via lwbgt'}</span>
      </div>
    </section>
  )
}
