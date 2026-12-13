import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, CloudRain, Sprout, Sun } from 'lucide-react'
import type { BatchRequest } from '../api'
import { ID_PRICED, type Crop } from '../crops'
import type { Estimate } from '../estimate'
import { IDR_PER_USD, kg, num, pct, type Currency } from '../fmt'
import { cropName, useI18n } from '../i18n'
import Compiling from './Compiling'
import { InfoTip } from './Help'
import type { Draft } from './StepSetup'

interface Props {
  crop: Crop
  draft: Draft
  est: Estimate | null
  currency: Currency
  onBack: () => void
  onRun: (req: BatchRequest) => void
  onMethod: () => void
}

/** Price field in the display currency (IDR/kg or USD/t); stored as Rp/kg, the engine's unit. */
function Price({ label, hint, tag, tip, official = false, rpPerKg, currency, onChange }: { label: string; hint: string; tag: string; tip: string; official?: boolean; rpPerKg: number; currency: Currency; onChange: (rpPerKg: number) => void }) {
  const { T } = useI18n()
  const shown = currency === 'IDR' ? rpPerKg : Math.round((rpPerKg * 1000) / IDR_PER_USD)
  const box = useRef<HTMLInputElement>(null)
  const grouped = Math.round(shown).toLocaleString(currency === 'IDR' ? 'id-ID' : 'en-US') // 100.000 / 1,250
  // Typing re-groups the digits; put the caret back after the same number of digits so mid-number edits work.
  const type = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value, at = raw.slice(0, e.target.selectionStart ?? raw.length).replace(/\D/g, '').length
    const v = Number(raw.replace(/\D/g, '').slice(0, 9)) || 0
    onChange(currency === 'IDR' ? v : (v * IDR_PER_USD) / 1000)
    requestAnimationFrame(() => {
      const el = box.current; if (!el) return
      let pos = 0, seen = 0
      while (pos < el.value.length && seen < at) { if (/\d/.test(el.value[pos])) seen++; pos++ }
      el.setSelectionRange(pos, pos)
    })
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{label}<InfoTip label={label} text={tip} /></p>
        <p className="text-[12.5px] text-muted">{hint}</p>
        <p className={`mt-1.5 inline-flex items-center gap-1 px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wider ${official ? 'bg-forest/10 text-forest' : 'bg-ink/[.05] text-muted'}`}>{official && <Check className="h-3 w-3" aria-hidden />}{tag}</p>
      </div>
      <label className="flex items-center border border-ink bg-paper transition-shadow focus-within:shadow-[0_0_0_3px_rgba(22,101,52,.18)]">
        <span className="num pl-3 text-[12px] text-muted">{currency === 'IDR' ? 'Rp' : '$'}</span>
        <input ref={box} type="text" inputMode="numeric" autoComplete="off" value={grouped} aria-label={T.priceIn(label, currency === 'IDR' ? T.perKg : T.perT)}
          onChange={type} onFocus={(e) => e.target.select()}
          className="num min-h-12 w-[124px] bg-transparent px-2 text-right text-[18px] font-bold focus:outline-none" />
        <span className="num pr-3 text-[12px] text-muted">{currency === 'IDR' ? '/kg' : '/t'}</span>
      </label>
    </div>
  )
}

function Form({ crop, draft, est, currency, onBack, onRun, onMethod }: Props & { est: Estimate }) {
  const { T, lang } = useI18n()
  const [dried, setDried] = useState(false)
  const [tweak, setTweak] = useState(0)
  const [dry, setDry] = useState(est.target_dry_price_per_kg)
  const [wet, setWet] = useState(est.wet_buyer_price_per_kg)
  const [fee, setFee] = useState(est.dryer_fee_per_kg)
  const [spread, setSpread] = useState(est.spread_thickness_cm)
  const [advanced, setAdvanced] = useState(false)
  // Indonesian reference prices only for crops that have one; the rest are converted global benchmarks.
  const local = est.region === 'ID' && ID_PRICED.has(crop.crop_id)
  const base = dried ? est.moisture_air_dried : est.moisture_fresh
  const gov = crop.standard_ref.match(/Bapanas [\d/]+/)?.[0] // only corn and paddy have a national reference price
  const lo = Math.max(crop.target_moisture_pct + 1, base.min + tweak), hi = Math.max(lo, base.max + tweak)
  const t = pct(crop.target_moisture_pct)
  const run = () => onRun({
    crop_id: crop.crop_id, lat: draft.lat, lon: draft.lon, location_name: draft.location_name, start_date: draft.start_date, wet_weight_kg: draft.wet_weight_kg,
    start_moisture_min: lo, start_moisture_max: hi, spread_thickness_cm: spread, target_dry_price_per_kg: Math.round(dry), wet_buyer_price_per_kg: Math.round(wet), dryer_fee_per_kg: Math.round(fee),
  })
  const basis = est.recent_7d ? T.basis(num(est.recent_7d.rain_mm), num(est.recent_7d.avg_rh_pct, 0), est.wet_week) : T.basisNone
  const choice = (on: boolean) => `pick relative flex min-h-[92px] flex-1 items-center gap-3 border px-4 text-left ${on ? 'border-ink bg-ink text-paper shadow-[0_14px_28px_-18px_rgba(17,19,21,.8)]' : 'border-line bg-[#FCFBF8]'}`
  const range = (r: { min: number; max: number }) => `${pct(r.min, 0)} – ${pct(r.max, 0)}`

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 lg:px-8 lg:pt-6">
      <div className="rise">
        <p className="sec-no">{cropName(lang, crop).toUpperCase()} · {kg(draft.wet_weight_kg)}</p>
        <h2 className="mt-1 font-serif text-[30px] font-bold leading-tight tracking-[-0.01em] sm:text-[36px]">{T.s2Title}</h2>
        <p className="num mt-1 text-[12.5px] text-muted">{draft.location_name} · {draft.start_date}</p>
      </div>
      <div className="mt-5 grid gap-x-10 gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rise flex min-w-0 flex-col gap-6">
          <div className="surface flex gap-3.5 border-l-[4px] border-l-forest p-4">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${est.wet_week ? 'bg-[#E7EEF6] text-[#1E3A5F]' : 'bg-[#FBF0DC] text-harvest'}`}>{est.wet_week ? <CloudRain className="h-5 w-5" aria-hidden /> : <Sun className="h-5 w-5" aria-hidden />}</span>
            <div className="min-w-0">
              <p className="text-[14px] font-bold">{T.s2Card}</p>
              <p className="mt-1 text-[13.5px] leading-snug">{basis}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-muted">{T.meterBeats}</p>
              <p className="num mt-2 text-[10.5px] uppercase tracking-wider text-muted">{local ? T.regionID : est.region === 'ID' ? T.regionBench : T.regionGlobal} · {est.source === 'engine' ? T.srcEngine : T.srcBrowser}</p>
            </div>
          </div>

          <fieldset>
            <legend className="kicker flex items-center">{T.condition}<InfoTip label={T.glossary[0][0]} text={T.conditionTip} /></legend>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              {([false, true] as const).map((d) => {
                const on = dried === d, r = d ? est.moisture_air_dried : est.moisture_fresh
                return (
                  <button key={String(d)} type="button" aria-pressed={on} onClick={() => { setDried(d); setTweak(0) }} className={choice(on)}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${on ? 'bg-paper/15' : 'bg-forest/[.08] text-forest'}`}>{d ? <Sun className="h-5 w-5" aria-hidden /> : <Sprout className="h-5 w-5" aria-hidden />}</span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-bold leading-tight">{d ? T.dried : T.fresh}</span>
                      <span className={`block text-[11.5px] ${on ? 'text-paper/75' : 'text-muted'}`}>{d ? T.driedSub : T.freshSub}</span>
                      <span className="num mt-1 block text-[16px] font-bold">{range(r)}</span>
                    </span>
                    {on && <Check className="tick-in absolute right-2.5 top-2.5 h-4 w-4" aria-hidden />}
                  </button>
                )
              })}
            </div>
            <div className="mt-4 border border-line bg-[#FCFBF8] px-4 py-3">
              <label className="block">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-semibold">{T.startRange} · <span className="text-muted">{T.tweak}</span></span>
                  <span className="num text-[22px] font-bold leading-none">{pct(lo, 0)} – {pct(hi, 0)}</span>
                </span>
                <input type="range" min={-4} max={4} step={1} value={tweak} onChange={(e) => setTweak(Number(e.target.value))} aria-valuetext={`${lo}–${hi}%`} className="tweak mt-2 w-full" />
                <span className="flex justify-between text-[11.5px] text-muted"><span>← {T.drier}</span><span>{T.dryTo(t)}</span><span>{T.wetter} →</span></span>
              </label>
            </div>
          </fieldset>
        </div>

        <div className="rise flex min-w-0 flex-col" style={{ animationDelay: '80ms' }}>
          <h3 className="kicker">{T.pricesTitle(currency === 'IDR' ? T.perKg : T.perT)}</h3>
          <div className="surface mt-2 divide-y divide-line">
            <Price label={T.dryPrice} tip={T.dryTip} rpPerKg={dry} currency={currency} onChange={setDry} official={!!gov && local}
              hint={local ? T.dryHint(t) : T.dryHintGlobal(t)}
              tag={local ? (gov ? T.tagGov(gov) : T.tagGrade(crop.standard_ref)) : est.region === 'ID' ? T.tagBench : T.tagPlaceholder} />
            <Price label={T.wetPrice} tip={T.wetTip} hint={T.wetHint} tag={local ? T.tagWet : est.region === 'ID' ? T.tagBench : T.tagPlaceholder} rpPerKg={wet} currency={currency} onChange={setWet} />
            <Price label={T.fee} tip={T.feeTip} hint={T.feeHint} tag={est.region === 'ID' ? T.tagFeeID : T.tagFee} rpPerKg={fee} currency={currency} onChange={setFee} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5">
            <button type="button" onClick={onMethod} className="inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold">
              <span className="link">{T.sources}</span><ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button type="button" onClick={() => setAdvanced(!advanced)} aria-expanded={advanced} className="flex min-h-11 items-center gap-1.5 text-[13px] font-semibold">
              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${advanced ? 'rotate-180' : ''}`} aria-hidden />{T.setup}
            </button>
          </div>
          {advanced && (
            <div className="pop surface flex items-center justify-between gap-3 px-4 py-3">
              <span><span className="text-[14.5px] font-bold">{T.depth}<InfoTip label={T.depth} text={T.depthTip} /></span><span className="block text-[12px] text-muted">{T.depthHint}</span></span>
              <label className="flex items-center border border-ink bg-paper">
                <input type="number" min={0.5} max={30} step={0.5} value={spread} onChange={(e) => setSpread(Math.max(0.5, Number(e.target.value) || 5))} aria-label={`${T.depth} (cm)`}
                  className="num min-h-12 w-[72px] bg-transparent px-2 text-right text-[18px] font-bold focus:outline-none" /><span className="num pr-3 text-[12px] text-muted">cm</span>
              </label>
            </div>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-[1050] -mx-4 mt-6 flex items-center gap-3 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:pb-6 lg:backdrop-blur-none">
        <button type="button" onClick={onBack} className="btn-2 min-h-14 shrink-0"><ArrowLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{T.back}</span><span className="sr-only sm:hidden">{T.back}</span></button>
        <button type="button" onClick={run} className="btn-1 ml-auto min-h-14 flex-1 px-7 text-[16px] font-bold sm:flex-none">
          {T.run} <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}

export default function StepConfirm(props: Props) {
  const { T, lang } = useI18n()
  if (!props.est) return <Compiling steps={T.estSteps} finished={false} kicker={T.estKicker} title={`${cropName(lang, props.crop)} · ${props.draft.location_name}`} />
  return <Form {...props} est={props.est} key={`${props.est.crop_id}${props.draft.lat}${props.draft.lon}${props.draft.start_date}`} />
}
