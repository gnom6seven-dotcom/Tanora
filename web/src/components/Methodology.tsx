import { useEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { BatchRequest } from '../api'
import { COEF, type Crop } from '../crops'
import { kg, pct } from '../fmt'
import { cropName, useI18n } from '../i18n'

/** Publisher links, in the order of T.m.src. */
export const SOURCE_URLS = [
  'https://open-meteo.com/en/docs',
  'https://open-meteo.com/en/docs/historical-weather-api',
  'https://open-meteo.com/en/docs/geocoding-api',
  'https://elibrary.asabe.org/',
  'https://www.bsn.go.id/',
  'https://jdih.badanpangan.go.id/',
  'https://www.cdc.gov/mmwr/preview/mmwrhtml/mm5334a4.htm',
]

function Eq({ children }: { children: React.ReactNode }) {
  return <p className="num mt-2 overflow-x-auto whitespace-nowrap border-l-[3px] border-forest bg-panel px-3 py-2 text-[13px]">{children}</p>
}

export default function Methodology({ crop, req, onClose }: { crop: Crop; req: BatchRequest | null; onClose: () => void }) {
  const { T, lang } = useI18n()
  const M = T.m
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    close.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const [A, B, C] = COEF[crop.crop_id] ?? [NaN, NaN, NaN]
  const t = crop.target_moisture_pct
  // The engine prices from the middle of the starting range.
  const ex = req && req.crop_id === crop.crop_id ? req : { wet_weight_kg: 3000, start_moisture_min: crop.default_moisture_min, start_moisture_max: crop.default_moisture_max }
  const mid = (ex.start_moisture_min + ex.start_moisture_max) / 2
  const dry = (ex.wet_weight_kg * (100 - mid)) / (100 - t)
  const h = 'mt-6 font-serif text-[19px] leading-tight'

  return (
    <div className="fixed inset-0 z-[2000] flex justify-center bg-ink/40 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="method-h" onClick={(e) => e.stopPropagation()}
        className="sheet flex max-h-dvh w-full max-w-2xl flex-col border-ink bg-paper sm:max-h-[90dvh] sm:border">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-ink px-5 py-2 sm:px-6">
          <h2 id="method-h" className="font-serif text-[22px] leading-tight">{M.title}</h2>
          <button ref={close} type="button" onClick={onClose} aria-label={T.close} className="-mr-2 flex h-11 w-11 items-center justify-center"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-8 pt-2 text-[14px] leading-relaxed sm:px-6">
          <h3 className={h}>{M.h1}</h3>
          <p className="mt-1 text-muted">{M.p1}</p>
          <Eq>M<sub>db</sub> = −(1/C) · ln[ −(T + B) · ln(RH) / A ]   ·   EMC = 100 · M<sub>db</sub> / (1 + M<sub>db</sub>)</Eq>
          <p className="mt-2 text-muted">{M.p1b}</p>
          <dl className="num mt-3 grid grid-cols-2 gap-px border border-line bg-line text-[13px] sm:grid-cols-4">
            {([[M.crop, cropName(lang, crop)], ['A', String(A)], ['B', String(B)], ['C', String(C)]] as const).map(([k, v]) => (
              <div key={k} className="bg-paper px-3 py-2"><dt className="kicker">{k}</dt><dd className="font-semibold">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-[12.5px] text-muted">{M.constNote}</p>

          <h3 className={h}>{M.h2}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{M.l2.map((x) => <li key={x}>{x}</li>)}</ul>

          <h3 className={h}>{M.h3}</h3>
          <Eq>dry_weight = wet_weight × (100 − M<sub>start</sub>) / (100 − M<sub>target</sub>)</Eq>
          <p className="mt-2 text-muted">{M.p3}</p>
          <p className="num mt-2 text-[13px] text-muted">{kg(ex.wet_weight_kg)} × (100 − {mid}) / (100 − {t}) = <b className="text-ink">{kg(dry)}</b> ({pct(-(1 - dry / ex.wet_weight_kg) * 100)})</p>

          <h3 className={h}>{M.h4}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{M.l4.map((x) => <li key={x}>{x}</li>)}</ul>

          <h3 className={h}>{M.hS}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {M.src.map(([name, what], i) => (
              <li key={name}>
                <a href={SOURCE_URLS[i]} target="_blank" rel="noopener noreferrer" className="group flex min-h-11 items-start justify-between gap-3 py-2.5">
                  <span><span className="link font-semibold">{name}</span><span className="block text-[12.5px] text-muted">{what}</span></span>
                  <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12.5px] text-muted">{M.srcNote}</p>

          <h3 className={h}>{M.hN}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{M.lN.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
    </div>
  )
}
