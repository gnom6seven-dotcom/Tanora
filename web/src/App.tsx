import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import HeaderBar from './components/HeaderBar'
import PresetBar, { type SiteInput } from './components/PresetBar'
import WbgtChart from './components/WbgtChart'
import ControlsPanel from './components/ControlsPanel'
import MetricsSummary from './components/MetricsSummary'
import ShiftCompare from './components/ShiftCompare'
import WhatsappCard from './components/WhatsappCard'
import LimitsBanner from './components/LimitsBanner'
import { checkHealth, compile, fetchPresets } from './api'
import { DEFAULT_TASKS, MOCK_PRESETS } from './mock'
import type { AcclimatizationRequest, CompileRequest, CompileResponse, Preset, PresetId, Task } from './types'

const START = MOCK_PRESETS[1]

export default function App() {
  const [live, setLive] = useState<boolean | null>(null)
  const [presets, setPresets] = useState<Preset[]>(MOCK_PRESETS)
  const [active, setActive] = useState<PresetId | null>(START.id)
  const [site, setSite] = useState<SiteInput>({ site_name: START.site_name, latitude: START.latitude, longitude: START.longitude, date: START.date })
  const [shift, setShift] = useState({ start: START.shift_start_hour, end: START.shift_end_hour })
  const [tasks, setTasks] = useState<Task[]>(DEFAULT_TASKS)
  const [acclim, setAcclim] = useState<AcclimatizationRequest>({
    enabled: false, worker_type: 'new_hire', day_number: 1, count: 2,
    assigned_task_name: DEFAULT_TASKS[0].name, assigned_task_intensity: DEFAULT_TASKS[0].intensity,
  })
  const [result, setResult] = useState<CompileResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [limitsOpen, setLimitsOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(async (req: CompileRequest, isLive: boolean) => {
    setLoading(true)
    setError(null)
    try {
      const { data, live: usedLive } = await compile(req, isLive)
      setResult(data)
      setLive(usedLive)
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  const request = (o: Partial<CompileRequest> = {}): CompileRequest => ({
    ...site, use_cached_preset: active, shift_start_hour: shift.start, shift_end_hour: shift.end, tasks, acclimatization: acclim, ...o,
  })

  // Boot: find the engine, load presets, show the extreme day straight away.
  useEffect(() => {
    ;(async () => {
      const ok = await checkHealth()
      const ps = await fetchPresets(ok)
      setPresets(ps)
      const p = ps.find((x) => x.id === 'demo_extreme_2025') ?? ps[0]
      applyPreset(p, ok)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function applyPreset(p: Preset, isLive = live ?? false) {
    const s = { site_name: p.site_name, latitude: p.latitude, longitude: p.longitude, date: p.date }
    setActive(p.id)
    setSite(s)
    setShift({ start: p.shift_start_hour, end: p.shift_end_hour })
    setTasks(p.tasks)
    const assigned = acclim.enabled ? acclim : { ...acclim, assigned_task_name: p.tasks[0].name, assigned_task_intensity: p.tasks[0].intensity }
    setAcclim(assigned)
    run({ ...s, use_cached_preset: p.id, shift_start_hour: p.shift_start_hour, shift_end_hour: p.shift_end_hour, tasks: p.tasks, acclimatization: assigned }, isLive)
  }

  const onSiteChange = (s: SiteInput) => {
    setSite(s)
    setActive(null) // custom location/date: no cached weather
    setDirty(true)
  }

  return (
    <div className="min-h-screen">
      <HeaderBar live={live} onOpenLimits={() => setLimitsOpen(true)} />
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-4">
        <PresetBar presets={presets} active={active} site={site} meta={result?.meta ?? null} onPreset={(p) => applyPreset(p)} onSiteChange={onSiteChange} />

        {!result ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Loading shift…
          </div>
        ) : (
          <>
            {error && (
              <p className="rounded-md border border-breach bg-red-50 px-3 py-2 text-sm text-red-900" role="alert">
                <strong>Engine couldn't use these inputs:</strong> {error}. Check that tasks don't overlap and fit inside the shift.
              </p>
            )}
            {dirty && (
              <p className="rounded-md border border-amber/40 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
                Inputs changed. Press <strong>Re-Sequence Shift</strong> to update the results.
              </p>
            )}
            <MetricsSummary data={result} />
            <WbgtChart data={result.hourly_weather} />
            <ControlsPanel
              tasks={tasks} shiftStart={shift.start} shiftEnd={shift.end} acclim={acclim} loading={loading}
              onTasks={(t) => { setTasks(t); setDirty(true) }}
              onAcclim={(a) => { setAcclim(a); setDirty(true) }}
              onRun={() => run(request(), live ?? false)}
            />
            <ShiftCompare data={result} shiftStart={shift.start} shiftEnd={shift.end} />
            <WhatsappCard data={result} />
          </>
        )}
      </main>
      <LimitsBanner open={limitsOpen} onOpen={() => setLimitsOpen(true)} onClose={() => setLimitsOpen(false)} />
    </div>
  )
}
