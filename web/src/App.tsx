import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, LifeBuoy, RotateCcw } from 'lucide-react'
import fx from './fixtures.json'
import { auditBatch, getCrops, health, normalizeBatch, type BatchRequest, type BatchResult } from './api'
import { CROPS, mergeCrops } from './crops'
import { nearestCity } from './cities'
import { estimateDefaults, inIndonesia, type Estimate } from './estimate'
import { CurrencyCtx, setNumLocale, type Currency } from './fmt'
import { DICT, LangCtx, cropName, initialLang, saveLang, useI18n, type Lang } from './i18n'
import LangMenu from './components/LangMenu'
import { loadDefault } from './places'
import Landing from './components/Landing'
import StepSetup, { type Draft } from './components/StepSetup'
import StepConfirm from './components/StepConfirm'
import Compiling from './components/Compiling'
import BatchView, { type Mode } from './components/BatchView'
import Methodology from './components/Methodology'
import { HelpDrawer, type HelpCtx } from './components/Help'

// Real engine responses captured from /engine (Grobogan 2025-06-01 humid trap, Tuban 2024-09-17 sunny).
// They stand in for exactly those inputs when the engine is unreachable, so the demo always runs.
type Raw = Parameters<typeof normalizeBatch>[0]
const FX = fx as unknown as { requests: { grobogan: BatchRequest; tuban: BatchRequest }; batch: Record<'grobogan' | 'tuban', Raw> }
const CACHED = { grobogan: normalizeBatch(FX.batch.grobogan, 'corn'), tuban: normalizeBatch(FX.batch.tuban, 'corn') }
const same = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Local calendar date as YYYY-MM-DD. */
const todayIso = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

const clean = (x?: string) => x?.replace(/^(Kabupaten|Kota|Regency of|City of)\s+/i, '').replace(/\s+(Regency|City)$/i, '').trim()

/** "District / City, Country" for a map tap or GPS fix, worldwide: Nominatim, then BigDataCloud, then a nearby built-in regency, then coordinates. */
async function placeName(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&accept-language=en`, { signal: AbortSignal.timeout(4000) })
    const a = (await res.json()).address ?? {}
    const place = clean(a.city || a.town || a.county || a.state_district || a.municipality || a.village || a.state)
    if (place) return a.country ? `${place}, ${a.country}` : place
  } catch { /* try the next service */ }
  try {
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`, { signal: AbortSignal.timeout(4000) })
    const b = await res.json()
    const place = clean(b.city || b.locality || b.principalSubdivision)
    if (place) return b.countryName ? `${place}, ${b.countryName}` : place
  } catch { /* offline: fall through */ }
  const near = nearestCity(lat, lon)
  return Math.hypot(near.lat - lat, near.lon - lon) < 1 ? `${near.name}, Indonesia` : `${lat.toFixed(2)}, ${lon.toFixed(2)}`
}

function Blocked({ onBack }: { onBack: () => void }) {
  const { T } = useI18n()
  return (
    <div className="flex h-full min-h-[360px] items-center justify-center p-8">
      <div className="max-w-md border-l-[3px] border-finish pl-5">
        <p className="kicker">{T.blockedKicker}</p>
        <p className="mt-2 font-serif text-[22px] leading-snug">{T.blockedTitle}</p>
        <p className="mt-2 text-[13px] text-muted">{T.blockedSub}</p>
        <button type="button" onClick={onBack} className="btn-2 mt-4">{T.blockedBack}</button>
      </div>
    </div>
  )
}

export default function App() {
  const today = todayIso()
  const [lang, setLangState] = useState<Lang>(initialLang)
  const T = DICT[lang]
  setNumLocale(lang) // before any child formats a number this render
  const setLang = (l: Lang) => { setLangState(l); saveLang(l) }
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const [step, setStep] = useState(0)
  const [reached, setReached] = useState(0)
  const [mode, setMode] = useState<Mode>('simple')
  const [auditDone, setAuditDone] = useState(false)
  const [currency, setCurrency] = useState<Currency>('IDR')
  const [live, setLive] = useState<boolean | null>(null)
  const [crops, setCrops] = useState(mergeCrops(null))
  const [draft, setDraft] = useState<Draft>(() => {
    const home = loadDefault() ?? { name: 'Grobogan, Indonesia', lat: -7.03, lon: 110.92 } // the user's Default Location, if they set one
    return { crop_id: 'corn', lat: home.lat, lon: home.lon, location_name: home.name, start_date: today, wet_weight_kg: 3000 }
  })
  const [est, setEst] = useState<Estimate | null>(null)
  const [result, setResult] = useState<BatchResult | null>(null)
  const [resultReq, setResultReq] = useState<BatchRequest>(FX.requests.grobogan)
  const [note, setNote] = useState<string | null>(null)
  const [scope, setScope] = useState(false)
  const [help, setHelp] = useState<null | 'screen' | 'graph'>(null)
  const pinId = useRef(0)

  useEffect(() => { health().then(setLive); getCrops().then(setCrops) }, [])
  const go = (n: number) => { setStep(n); setReached((r) => Math.max(r, n)); window.scrollTo(0, 0) }
  const cropOf = (id: string) => crops.find((c) => c.crop_id === id) ?? CROPS[0]
  const closeHelp = useCallback(() => setHelp(null), [])
  const closeScope = useCallback(() => setScope(false), [])

  /** Step 1 → 2: estimate moisture, prices and currency from the crop, place and last week's weather. */
  // Step 2's prices and range belong to one crop, place and date; change any of them and they are fetched afresh.
  const draftKey = `${draft.crop_id}|${draft.lat}|${draft.lon}|${draft.start_date}`
  const estKey = useRef('')
  function confirm() {
    setEst(null); setNote(null); go(2)
    const key = estKey.current = draftKey
    estimateDefaults(cropOf(draft.crop_id), draft.lat, draft.lon, draft.start_date).then((e) => { if (key === estKey.current) { setEst(e); setCurrency(e.currency) } })
  }
  /** Step 2 → 3 → 4: the checks tick for at least 1.4 s; the last one completes when the engine answers. */
  async function audit(r: BatchRequest) {
    setNote(null); setMode('simple'); setAuditDone(false); go(3)
    const cached = same(r, FX.requests.grobogan) ? CACHED.grobogan : same(r, FX.requests.tuban) ? CACHED.tuban : null
    const [out] = await Promise.all([auditBatch(r).then((x) => ({ x }), (e: Error) => ({ e })), wait(1400)])
    setResultReq(r)
    if ('x' in out) { setLive(true); setResult(out.x) }
    else if (cached) { setResult(cached); setNote(`${out.e.message} ${T.cachedNote}`) }
    else { setResult(null); setNote(out.e.message) }
    setAuditDone(true)
    await wait(450) // let the bar reach 100% before the verdict replaces it
    go(4)
  }
  async function pin(lat: number, lon: number) {
    const id = ++pinId.current
    setDraft((d) => ({ ...d, lat, lon, location_name: T.finding }))
    const name = await placeName(lat, lon)
    if (id === pinId.current) setDraft((d) => ({ ...d, location_name: name }))
  }
  const demo = () => { setDraft({ crop_id: 'corn', lat: FX.requests.grobogan.lat, lon: FX.requests.grobogan.lon, location_name: 'Grobogan, Indonesia', start_date: FX.requests.grobogan.start_date, wet_weight_kg: 3000 }); setCurrency('IDR'); setReached(2); audit(FX.requests.grobogan) }
  const restart = () => { setResult(null); setNote(null); setReached(1); go(1) }

  const ctx: HelpCtx = step === 1 ? 'setup' : step === 2 ? 'confirm' : step === 3 ? 'audit' : mode
  const status = live === null ? [T.connecting, '#A8A29E'] : live ? [T.live, '#15803D'] : [T.offline, '#B45309']
  const helpBtn = (
    <button type="button" onClick={() => setHelp('screen')} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border border-ink bg-paper px-2.5 text-[13px] font-bold transition-colors hover:bg-ink hover:text-paper sm:px-3 lg:min-h-9">
      <LifeBuoy className="hidden h-4 w-4 sm:block" aria-hidden /><span>{T.help}</span>
    </button>
  )
  const overlays = <>
    {scope && <Methodology crop={cropOf(step === 4 && result ? result.meta.crop_id : draft.crop_id)} req={step === 4 ? resultReq : null} onClose={closeScope} />}
    {help && <HelpDrawer ctx={step === 0 ? 'setup' : ctx} graph={help === 'graph'} onClose={closeHelp} onMethod={() => setScope(true)} />}
  </>

  return (
    <LangCtx.Provider value={{ lang, T, setLang }}>
      {step === 0 ? <>
        <Landing live={live} onStart={() => go(1)} onDemo={demo} tools={<><LangMenu lang={lang} onChange={setLang} />{helpBtn}</>} />
        {overlays}
      </> : (
      <CurrencyCtx.Provider value={currency}>
        <div className="flex min-h-dvh flex-col">
          <header className="sticky top-0 z-[1200] shrink-0 border-b border-ink bg-paper/95 backdrop-blur">
            <div className="flex items-center gap-2 px-4 pt-2.5 sm:gap-3 lg:px-8">
              <button type="button" onClick={() => setStep(0)} className="flex min-h-11 items-center font-serif text-[21px] font-bold leading-none tracking-tight lg:min-h-9" aria-label={T.home}>Tanora</button>
              <button type="button" onClick={() => setScope(true)} className="ml-auto hidden min-h-11 items-center gap-1 text-[13px] font-semibold md:inline-flex lg:min-h-9"><span className="link">{T.sources}</span><ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></button>
              <span className="num ml-auto flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted md:ml-2" role="status" title={status[0]}><span className="h-1.5 w-1.5" style={{ background: status[1] }} aria-hidden /><span className="hidden lg:inline">{status[0]}</span></span>
              <div className="seg [&>button]:font-mono [&>button]:px-1.5 [&>button]:text-[11px] sm:[&>button]:px-2" role="group" aria-label={T.currency}>
                {(['IDR', 'USD'] as const).map((c) => (
                  <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)}>{c}<span className="hidden sm:inline">{c === 'IDR' ? '/kg' : '/t'}</span></button>
                ))}
              </div>
              <LangMenu lang={lang} onChange={setLang} />
              {helpBtn}
            </div>
            <nav aria-label={T.steps.join(' · ')} className="px-4 pb-2.5 pt-1.5 lg:px-8">
              <ol className="grid grid-cols-4 gap-1.5">
                {T.steps.map((s, i) => {
                  const n = i + 1, can = n <= reached && n !== 3 && step !== 3
                  return (
                    <li key={i}>
                      <button type="button" disabled={!can} onClick={() => (n === 2 && estKey.current !== draftKey ? confirm() : go(n))} aria-current={n === step ? 'step' : undefined} className="group flex min-h-11 w-full flex-col justify-end gap-1.5 text-left disabled:cursor-default lg:min-h-9">
                        <span className={`h-[3px] w-full transition-colors duration-300 ${n <= step ? 'bg-forest' : n <= reached ? 'bg-forest/35' : 'bg-line'}`} aria-hidden />
                        <span className={`truncate text-[11.5px] ${n === step ? 'font-bold' : 'text-muted'} ${can ? 'group-hover:text-ink' : ''}`}><span className="num">{n}</span> · {s}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>
          </header>

          {note && step === 4 && <p role="alert" className="border-b border-line bg-[#FBF3E6] px-4 py-1.5 text-[12.5px] text-finish lg:px-8">{note}</p>}

          <main className="relative flex-1">
            {step === 1 && <StepSetup crops={crops} draft={draft} today={today} onChange={(d) => setDraft((x) => ({ ...x, ...d }))} onPin={pin} onNext={confirm} />}
            {step === 2 && <StepConfirm crop={cropOf(draft.crop_id)} draft={draft} est={est} currency={currency} onBack={() => go(1)} onRun={audit} onMethod={() => setScope(true)} />}
            {step === 3 && <Compiling steps={T.loadSteps} finished={auditDone} />}
            {step === 4 && (result
              ? <BatchView key={result.meta.location_name + result.meta.start_date + result.meta.crop_id} r={result} req={resultReq} onMethod={() => setScope(true)} onGraphHelp={() => setHelp('graph')} onView={setMode} actions={<>
                  <button type="button" onClick={restart} className="btn-2"><RotateCcw className="h-4 w-4" aria-hidden />{T.newAudit}</button>
                </>} />
              : <Blocked onBack={() => go(2)} />)}
          </main>

          <footer className="flex shrink-0 flex-col items-start gap-1 border-t border-ink px-4 py-2 text-[11px] text-muted sm:flex-row sm:items-center sm:gap-3 lg:px-8">
            <p className="min-w-0 flex-1">{T.footer}{step === 4 && result ? ` ${cropName(lang, cropOf(result.meta.crop_id))} · ${inIndonesia(resultReq.lat, resultReq.lon) ? 'Indonesia' : 'global'}.` : ''}</p>
            <button type="button" onClick={() => setScope(true)} className="flex min-h-11 shrink-0 items-center gap-1 font-semibold text-ink hover:underline"><BookOpen className="h-3.5 w-3.5" aria-hidden />{T.footerLink}</button>
          </footer>
          {overlays}
        </div>
      </CurrencyCtx.Provider>
      )}
    </LangCtx.Provider>
  )
}
