import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import HeaderBar from './components/HeaderBar'
import StepLocation, { type SiteInput } from './components/StepLocation'
import StepTasks from './components/StepTasks'
import StepResults from './components/StepResults'
import WhatsappStep from './components/WhatsappCard'
import LimitsBanner from './components/LimitsBanner'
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
  const [step, setStep] = useState(1)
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
    if (first.current) { first.current = false; return }
    if (!main.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.fromTo(main.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power2.out', clearProps: 'all' })
      gsap.from('[data-enter] > *, [data-enter]', { y: 10, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', delay: 0.05, clearProps: 'all' })
    }, main)
    return () => ctx.revert()
  }, [step])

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

  async function run() {
    setLoading(true)
    setError(null)
    // The assigned task may have been renamed or removed in step 2: fall back to the first task.
    const t = tasks.find((x) => x.name === acclim.assigned_task_name) ?? tasks[0]
    try {
      const { data, live: usedLive } = await compile({
        ...site, use_cached_preset: active, shift_start_hour: shift.start, shift_end_hour: shift.end, tasks,
        acclimatization: { ...acclim, assigned_task_name: t.name, assigned_task_intensity: t.intensity },
      }, live ?? false)
      setResult(data)
      setLive(usedLive)
      go(3)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <HeaderBar live={live} step={step} reached={reached} onStep={setStep} onOpenLimits={() => setLimitsOpen(true)} />
      <main ref={main} className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {step === 1 && (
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
        {step === 2 && (
          <StepTasks tasks={tasks} shift={shift} acclim={acclim} loading={loading} error={error}
            onTasks={(t) => { setTasks(t); touched() }} onAcclim={(a) => { setAcclim(a); touched() }}
            onBack={() => setStep(1)} onRun={run} />
        )}
        {step === 3 && result && <StepResults data={result} onBack={() => setStep(2)} onNext={() => go(4)} />}
        {step === 4 && result && <WhatsappStep data={result} onBack={() => setStep(3)} />}
      </main>
      <LimitsBanner open={limitsOpen} onOpen={() => setLimitsOpen(true)} onClose={() => setLimitsOpen(false)} />
    </div>
  )
}
