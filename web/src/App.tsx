import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import HeaderBar from './components/HeaderBar'
import StepLocation, { type SiteInput } from './components/StepLocation'
import StepTasks from './components/StepTasks'
import StepResults from './components/StepResults'
import WhatsappStep from './components/WhatsappCard'
import LimitsBanner from './components/LimitsBanner'
import RadarHero from './components/RadarHero'
import Compiling from './components/Compiling'
import { CITIES } from './cities'
import { checkHealth, compile, fetchPresets } from './api'
import { DEFAULT_TASKS, MOCK_PRESETS } from './mock'
import type { AcclimatizationRequest, CompileResponse, Preset, PresetId, Task } from './types'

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
  const [error, setError] = useState<string | null>(null)
  const [limitsOpen, setLimitsOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [fellBack, setFellBack] = useState(false)
  const [reached, setReached] = useState(1)
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  useEffect(() => {
    ;(async () => {
      const ok = await checkHealth()
      setLive(ok)
      const ps = await fetchPresets(ok)
      setPresets(ps)
      applyPreset(ps.find((x) => x.id === 'demo_extreme_2025') ?? ps[0])
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Crisp step change: fade/slide the new step in, never on first paint or under reduced motion.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 })
    if (first.current || step === 0) { first.current = false; return }
    if (!main.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.fromTo(main.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power2.out', clearProps: 'all' })
      gsap.from('[data-enter] > *, [data-enter]', { y: 10, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', delay: 0.05, clearProps: 'all' })
    }, main)
    return () => ctx.revert()
  }, [step, loading])

  /** Any input change makes the old result stale: steps 3–4 stay locked until the shift is re-compiled. */
  const touched = () => setReached((r) => Math.min(r, 2))

  function applyPreset(p: Preset) {
    setActive(p.id)
    setSite({ site_name: p.site_name, latitude: p.latitude, longitude: p.longitude, date: p.date })
    setShift({ start: p.shift_start_hour, end: p.shift_end_hour })
    setTasks(p.tasks)
    setAcclim((a) => ({ ...a, assigned_task_name: p.tasks[0].name, assigned_task_intensity: p.tasks[0].intensity }))
    touched()
  }

  const go = (n: number) => { setStep(n); setReached((r) => Math.max(r, n)) }

  /** Compile the current inputs, or a demo preset straight from step 0 (state updates would land too late). */
  async function run(p?: Preset) {
    const s = p ? { site_name: p.site_name, latitude: p.latitude, longitude: p.longitude, date: p.date } : site
    const sh = p ? { start: p.shift_start_hour, end: p.shift_end_hour } : shift
    const ts = p ? p.tasks : tasks
    setLoading(true)
    setError(null)
    // The assigned task may have been renamed or removed in step 2: fall back to the first task.
    const t = ts.find((x) => x.name === acclim.assigned_task_name) ?? ts[0]
    try {
      // The compiling screen stays up at least 1.5s so its three checks can be read, never longer than the engine.
      const [{ data, live: usedLive }] = await Promise.all([compile({
        ...s, use_cached_preset: p ? p.id : active, shift_start_hour: sh.start, shift_end_hour: sh.end, tasks: ts,
        acclimatization: { ...acclim, assigned_task_name: t.name, assigned_task_intensity: t.intensity },
      }, live ?? false), new Promise((r) => setTimeout(r, 1500))])
      setResult(data)
      setFellBack(live === true && !usedLive)
      setLive(usedLive)
      go(3)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  /** Step 0 CTA: the city picked on the radar. Demo cities keep their cached preset so the pitch never depends on Wi-Fi. */
  function start(place: string) {
    const p = presets.find((x) => x.site_name.includes(place))
    const c = CITIES.find((x) => x.name === place)
    if (p) applyPreset(p)
    else if (c) { setActive(null); setSite((s) => ({ ...s, site_name: `Lokasi Kerja ${c.name}`, latitude: c.lat, longitude: c.lon })) }
    go(1)
  }
  function demo(id: PresetId) {
    const p = presets.find((x) => x.id === id) ?? MOCK_PRESETS.find((x) => x.id === id)!
    applyPreset(p)
    setReached(2)
    setStep(2)
    run(p)
  }

  if (step === 0) return <RadarHero live={live} onStart={start} onDemo={demo} />

  return (
    <div className="min-h-screen">
      <HeaderBar live={live} step={step} reached={reached} onStep={setStep} onHome={() => setStep(0)} onOpenLimits={() => setLimitsOpen(true)} />
      <main ref={main} className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {loading && <Compiling site={site.site_name} date={site.date} acclim={acclim.enabled} />}
        {!loading && step === 1 && (
          <StepLocation presets={presets} active={active} site={site} shift={shift}
            onPreset={applyPreset}
            onSite={(s) => {
              // A new place or date has no cached archive weather; renaming the site keeps the preset.
              if (s.latitude !== site.latitude || s.longitude !== site.longitude || s.date !== site.date) setActive(null)
              setSite(s); touched()
            }}
            onShift={(s) => { setShift(s); touched() }}
            onNext={() => go(2)} />
        )}
        {!loading && step === 2 && (
          <StepTasks tasks={tasks} shift={shift} acclim={acclim} loading={loading} error={error}
            onTasks={(t) => { setTasks(t); touched() }} onAcclim={(a) => { setAcclim(a); touched() }}
            onBack={() => setStep(1)} onRun={() => run()} />
        )}
        {!loading && step === 3 && result && <StepResults data={result} fellBack={fellBack} onBack={() => setStep(2)} onNext={() => go(4)} />}
        {!loading && step === 4 && result && <WhatsappStep data={result} onBack={() => setStep(3)} />}
      </main>
      <LimitsBanner open={limitsOpen} onOpen={() => setLimitsOpen(true)} onClose={() => setLimitsOpen(false)} />
    </div>
  )
}
