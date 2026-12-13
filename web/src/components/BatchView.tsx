import { useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, CircleCheck, CircleHelp, CloudRain, Crown, Gauge, Sparkles, TriangleAlert } from 'lucide-react'
import { Bar, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { BatchRequest, BatchResult, HourRow } from '../api'
import { COEF } from '../crops'
import { VERDICT, kg, num, pct, useMoney } from '../fmt'
import { cropName, useI18n, type Dict } from '../i18n'
import { explain, planNet } from '../verdictText'
import { InfoTip, Swatch } from './Help'
import { SOURCE_URLS } from './Methodology'
import WhatsAppShare from './WhatsAppShare'

const MONO = 'JetBrains Mono Variable, ui-monospace, monospace'
const INK = '#111315', EMC = '#D97706', TRAP = '#B91C1C', RAIN = '#94A3B8', MUTED = '#575B60'

/** Contiguous runs of no-rain trap hours, for the shaded bands. */
function runs(flags: boolean[]) {
  const out: [number, number][] = []
  flags.forEach((f, i) => { if (!f) return; const last = out[out.length - 1]; if (last && last[1] === i - 1) last[1] = i; else out.push([i, i]) })
  return out
}
type Pt = HourRow & { i: number; day: number; hh: string }
function status(h: HourRow, target: number, T: Dict): [string, string] {
  if (h.rain_mm > 0.2) return [T.tip.paused, '#334155']
  if (h.emc_pct >= h.est_moisture_pct && h.est_moisture_pct > target) return [T.tip.stalled, TRAP]
  if (h.is_no_rain_trap) return [T.tip.trap, TRAP]
  if (h.est_moisture_pct <= target) return [T.tip.at, '#166534']
  return [T.tip.drying, '#166534']
}

function Tip({ active, payload, target }: { active?: boolean; payload?: { payload: Pt }[]; target: number }) {
  const { T } = useI18n()
  const h = active && payload?.[0]?.payload
  if (!h) return null
  const [tag, color] = status(h, target, T)
  return (
    <div className="num min-w-[210px] border border-ink bg-paper px-3 py-2 text-[11.5px] leading-relaxed shadow-[0_12px_28px_-18px_rgba(17,19,21,.6)]">
      <p className="font-sans text-[12.5px] font-bold">{T.day} {h.day} · {h.hh}</p>
      <p className="mt-1 flex justify-between gap-4"><span>{T.tip.moist}</span><b>{pct(h.est_moisture_pct)}</b></p>
      <p className="flex justify-between gap-4"><span style={{ color: '#B45309' }}>{T.tip.emc}</span><b>{pct(h.emc_pct)}</b></p>
      <p className="mt-1 text-muted">{num(h.temp_c)}°C · RH {pct(h.rh_pct, 0)} · {T.tip.rain} {num(h.rain_mm)} mm</p>
      <p className="mt-1 font-sans text-[11.5px] font-semibold" style={{ color }}>{tag}</p>
    </div>
  )
}

/** Calm 72-hour chart: two crisp lines, a dashed target, faint trap shading, small rain bars. */
function Chart({ r }: { r: BatchResult }) {
  const { T } = useI18n()
  const t = r.meta.target_moisture_pct
  const days = [...new Set(r.hourly_series.map((h) => h.timestamp.slice(0, 10)))]
  const data: Pt[] = r.hourly_series.map((h, i) => ({ ...h, i, day: days.indexOf(h.timestamp.slice(0, 10)) + 1, hh: h.timestamp.slice(11, 16) }))
  const hi = Math.max(...data.map((d) => Math.max(d.est_moisture_pct, d.emc_pct)))
  const lo = Math.min(t, ...data.map((d) => d.emc_pct))
  const ticks = data.filter((d) => d.hh === '00:00' || d.hh === '12:00').map((d) => d.i)
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        {runs(data.map((d) => d.is_no_rain_trap)).map(([a, b]) => (
          <ReferenceArea key={a} yAxisId="m" x1={a - 0.5} x2={b + 0.5} fill={TRAP} fillOpacity={0.09} stroke="none" ifOverflow="hidden" />
        ))}
        <XAxis dataKey="i" type="number" domain={[-0.5, data.length - 0.5]} ticks={ticks} tickFormatter={(i: number) => `${T.day} ${data[i].day} ${data[i].hh.slice(0, 2)}h`}
          tick={{ fontSize: 10.5, fill: MUTED, fontFamily: MONO }} tickLine={false} axisLine={{ stroke: '#D8D5CE' }} />
        <YAxis yAxisId="m" domain={[Math.max(0, Math.floor(lo - 2)), Math.ceil(hi + 2)]} tickFormatter={(v: number) => `${v}%`} width={44}
          tick={{ fontSize: 10.5, fill: MUTED, fontFamily: MONO }} tickLine={false} axisLine={false} />
        <YAxis yAxisId="r" orientation="right" hide domain={[0, (max: number) => Math.max(6, max * 5)]} />
        <Tooltip content={<Tip target={t} />} cursor={{ stroke: INK, strokeWidth: 1, strokeOpacity: 0.4 }} isAnimationActive={false} allowEscapeViewBox={{ x: false, y: true }} />
        <Bar yAxisId="r" dataKey="rain_mm" fill={RAIN} barSize={3} isAnimationActive={false} />
        <ReferenceLine yAxisId="m" y={t} stroke={TRAP} strokeDasharray="6 4" strokeWidth={1.5}
          label={{ value: T.safeTarget(pct(t)), position: 'insideTopRight', fill: TRAP, fontSize: 10.5, fontFamily: MONO }} />
        <Line yAxisId="m" type="monotone" dataKey="emc_pct" stroke={EMC} strokeWidth={2} dot={false} activeDot={{ r: 3, fill: EMC, stroke: '#F5F3EE' }} isAnimationActive={false} />
        <Line yAxisId="m" type="monotone" dataKey="est_moisture_pct" stroke={INK} strokeWidth={2.5} dot={false} activeDot={{ r: 3.5, fill: INK, stroke: '#F5F3EE' }} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export type Mode = 'simple' | 'breakdown' | 'full'
interface Props { r: BatchResult; req: BatchRequest; actions?: ReactNode; onMethod: () => void; onGraphHelp: () => void; onView: (m: Mode) => void }

export default function BatchView({ r, req, actions, onMethod, onGraphHelp, onView }: Props) {
  const { T, lang } = useI18n()
  const [mode, setMode] = useState<Mode>('simple')
  const [allHours, setAllHours] = useState(false)
  const { money, unit } = useMoney()
  const { color } = VERDICT[r.verdict]
  const e = r.economics, m = r.metrics, t = r.meta.target_moisture_pct
  const flips = r.robustness.flip_moisture_pct
  const range = `${pct(req.start_moisture_min, 0)}–${pct(req.start_moisture_max, 0)}`
  const net = planNet(r)
  const sellWins = r.verdict === 'SELL_WET_TODAY'
  // Money saved: against selling wet (doing nothing), or against the best drying option when selling wet wins.
  const saved = sellWins ? net - Math.max(e.dryer_net_rp, e.sun_dry_net_rp) : net - e.sell_wet_net_rp
  const gross = m.dry_weight_kg * req.target_dry_price_per_kg
  const reached = r.verdict === 'SUN_DRY_SAFE' || e.sun_dry_net_rp >= Math.floor(gross) // engine: no 18% cut when the target is hit within 48 h
  const opts = [
    { k: 'dryer', name: T.opt.dryer, v: e.dryer_net_rp, win: r.verdict === 'DRYER_NOW', note: T.feeNote(unit(req.dryer_fee_per_kg)),
      lines: [[T.gross, gross], [T.feeTotal, -req.wet_weight_kg * req.dryer_fee_per_kg]] as [string, number][] },
    { k: 'sun', name: T.opt.sun, v: e.sun_dry_net_rp, win: r.verdict === 'SUN_DRY_SAFE', note: reached ? T.sunOk(pct(t)) : T.sunMiss,
      lines: [[T.gross, gross], ...(reached ? [] : [[T.qualityCut, e.sun_dry_net_rp - gross]])] as [string, number][] },
    { k: 'wet', name: T.opt.wet, v: e.sell_wet_net_rp, win: sellWins, note: T.wetNote(kg(req.wet_weight_kg), unit(req.wet_buyer_price_per_kg)), lines: [] as [string, number][] },
    ...(r.verdict === 'SUN_FIRST_DRYER_FINISH' ? [{ k: 'plan', name: T.opt.plan, v: net, win: true, note: T.planNote,
      lines: [[T.gross, gross], [T.feeTotal, net - gross]] as [string, number][] }] : []),
  ]
  const winner = opts.find((o) => o.win)!
  const top = Math.max(1, ...opts.map((o) => o.v))
  const mid = (req.start_moisture_min + req.start_moisture_max) / 2
  const trapHours = r.hourly_series.filter((h) => h.is_no_rain_trap).length
  const stall = trapHours + m.no_rain_stall_hours >= 24 ? 'high' : trapHours + m.no_rain_stall_hours >= 8 ? 'med' : 'low'
  const first = Math.floor(req.start_moisture_min)
  const steps = Array.from({ length: Math.floor(req.start_moisture_max) - first + 1 }, (_, i) => first + i)
  const [A, B, C] = COEF[r.meta.crop_id] ?? [NaN, NaN, NaN]
  const days = [...new Set(r.hourly_series.map((h) => h.timestamp.slice(0, 10)))]
  const pick = (x: Mode) => { setMode(x); onView(x) }
  const crop = cropName(lang, { crop_id: r.meta.crop_id, label: r.meta.crop_label })

  const robust = (
    <p className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[12.5px] font-semibold ${flips === null ? 'bg-forest/10 text-forest' : 'bg-[#FBF0DC] text-finish'}`}>
      {flips === null ? <CircleCheck className="h-4 w-4" aria-hidden /> : <TriangleAlert className="h-4 w-4" aria-hidden />}
      {flips === null ? T.holds(range) : T.flips(pct(flips, 0))}
      <InfoTip label={T.glossary[6][0]} text={T.robustTip} />
    </p>
  )
  const band = (big: boolean) => (
    <div className={`relative overflow-hidden text-white ${big ? 'px-5 pb-6 pt-4 sm:px-7' : 'px-5 py-3.5 sm:px-6'}`} style={{ background: color }}>
      <svg className={`pointer-events-none absolute opacity-[.13] ${big ? '-right-10 -top-10 h-52 w-52' : '-right-6 -top-8 h-28 w-28'}`} viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" strokeWidth="3" /><circle cx="50" cy="50" r="30" fill="none" stroke="#fff" strokeWidth="3" /><circle cx="50" cy="50" r="14" fill="#fff" /></svg>
      <p className="num relative text-[11px] uppercase tracking-[.14em] text-white/85">{crop} · {kg(req.wet_weight_kg)} · {r.meta.location_name} · {r.meta.start_date}</p>
      <h1 id="verdict-h" className={`relative font-serif font-bold tracking-[-0.02em] ${big ? 'mt-2 text-[40px] leading-[1] sm:text-[56px]' : 'mt-1 text-[26px] leading-[1.05] sm:text-[30px]'}`}>{T.verdict[r.verdict]}</h1>
    </div>
  )

  const simple = (
    <>
      <section aria-labelledby="verdict-h" className="rise surface overflow-hidden">
        {band(true)}
        <div className="px-5 py-4 sm:px-7 sm:py-5">
          {robust}
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed">{explain(r, lang)}</p>
        </div>
      </section>

      <section aria-labelledby="money-h" className="rise surface p-5 sm:p-6" style={{ animationDelay: '90ms' }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="money-h" className="sec-no">{T.bestMove}</h2>
            <p className="mt-1 flex items-center gap-2 text-[20px] font-bold leading-tight"><Crown className="h-5 w-5" style={{ color }} aria-hidden />{winner.name}</p>
          </div>
          <div className="text-right">
            <p className="num text-[30px] font-bold leading-none tracking-tight sm:text-[34px]">{money(net)}</p>
            {saved > 0 && <p className="mt-1.5 inline-flex items-center gap-1 bg-forest px-2 py-0.5 text-[12.5px] font-bold text-white"><Sparkles className="h-3.5 w-3.5" aria-hidden />{T.saved} <span className="num">+{money(saved)}</span> {sellWins ? T.vsDry : T.vsWet}</p>}
          </div>
        </div>
        <ul className="mt-5 space-y-3" aria-label={T.moneyTitle}>
          {opts.map((o, i) => (
            <li key={o.k}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className={o.win ? 'font-bold' : 'font-semibold text-muted'}>{o.name}</span>
                <span className={`num ${o.win ? 'text-[15px] font-bold' : 'text-muted'}`}>{money(o.v)}</span>
              </div>
              <div className={`mt-1 overflow-hidden ${o.win ? 'h-4' : 'h-2.5'} bg-line`} aria-hidden>
                <div className="bar-grow h-full" style={{ width: `${Math.max(2, (Math.max(0, o.v) / top) * 100)}%`, background: o.win ? color : '#A8ADB3', animationDelay: `${180 + i * 110}ms` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ul className="rise grid grid-cols-1 gap-2 sm:grid-cols-3" style={{ animationDelay: '160ms' }} aria-label="Signals">
        <li className="surface flex items-center gap-3 px-3.5 py-3"><CloudRain className="h-5 w-5 shrink-0 text-[#1E3A5F]" aria-hidden /><span><span className="block text-[11px] text-muted">{T.sig.rain}</span><span className="num text-[16px] font-bold">{num(m.total_rain_72h_mm)} mm</span></span></li>
        <li className="surface flex items-center gap-3 px-3.5 py-3"><Gauge className={`h-5 w-5 shrink-0 ${stall === 'high' ? 'text-now' : stall === 'med' ? 'text-finish' : 'text-forest'}`} aria-hidden /><span><span className="flex items-center text-[11px] text-muted">{T.sig.stall}<InfoTip label={T.sig.stall} text={T.trapTip} /></span><span className={`text-[16px] font-bold ${stall === 'high' ? 'text-now' : stall === 'med' ? 'text-finish' : 'text-forest'}`}>{T.sig[stall]}</span></span></li>
        <li className="surface flex items-center gap-3 px-3.5 py-3"><Crown className="h-5 w-5 shrink-0" style={{ color }} aria-hidden /><span className="min-w-0"><span className="block text-[11px] text-muted">{T.sig.action}</span><span className="block truncate text-[16px] font-bold">{winner.name}</span></span></li>
      </ul>
    </>
  )

  const compactHero = (
    <section aria-labelledby="verdict-h" className="rise surface overflow-hidden">
      {band(false)}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
        {robust}
        <p className="num text-[20px] font-bold">{money(net)}</p>
      </div>
    </section>
  )

  const shrinkCard = (
    <div className="surface p-4 sm:p-5">
      <h3 className="sec-no flex items-center">{T.shrinkTitle}<InfoTip label={T.shrinkTitle} text={T.shrinkTip} /></h3>
      <p className="num mt-3 flex flex-wrap items-center gap-2 text-[22px] font-bold leading-none">{kg(req.wet_weight_kg)}<ArrowRight className="h-5 w-5 text-muted" aria-hidden />{kg(m.dry_weight_kg)}</p>
      <p className="num mt-2 inline-block bg-now/10 px-2 py-0.5 text-[15px] font-bold text-now">−{pct(Math.abs(m.shrinkage_pct))}</p>
      {mode === 'full' && <>
        <p className="num mt-3 text-[12px] text-muted">{T.shrinkFormula}</p>
        <p className="num text-[12.5px]">{kg(req.wet_weight_kg)} × (100 − {num(mid)}) ÷ (100 − {num(t)}) = <b>{kg(m.dry_weight_kg)}</b></p>
      </>}
      <p className="mt-1.5 text-[11.5px] text-muted">{T.shrinkMid}</p>
    </div>
  )
  const sensCard = (
    <div className="surface p-4 sm:p-5">
      <h3 className="sec-no flex items-center">{T.sensTitle}<InfoTip label={T.glossary[6][0]} text={T.robustTip} /></h3>
      <ol className="mt-3 flex flex-wrap gap-1" aria-label={T.sensTitle}>
        {steps.map((x) => {
          const bad = flips !== null && x >= flips // engine: the verdict differs from the low end at >= flip
          return <li key={x} className={`num flex h-10 min-w-10 items-center justify-center px-1 text-[12px] font-bold ${bad ? 'bg-[#FBF0DC] text-finish' : 'bg-forest/10 text-forest'}`} title={bad ? T.sensChange : T.sensSame}>{x}%</li>
        })}
      </ol>
      <p className="mt-3 text-[13px] font-semibold" style={{ color: flips === null ? '#166534' : '#B45309' }}>{flips === null ? T.holds(range) : T.flips(pct(flips, 0))}</p>
    </div>
  )

  const breakdown = (
    <>
      {compactHero}
      <section aria-labelledby="bd-money" className="rise surface p-4 sm:p-5" style={{ animationDelay: '60ms' }}>
        <h2 id="bd-money" className="sec-no">{T.bdMoney}</h2>
        <ul className="mt-3 divide-y divide-line">
          {opts.map((o) => (
            <li key={o.k} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className={`flex items-center gap-1.5 text-[14.5px] ${o.win ? 'font-bold' : 'font-semibold'}`}>{o.win && <Crown className="h-4 w-4" style={{ color }} aria-hidden />}{o.name}</span>
                <span className={`num text-[17px] ${o.win ? 'font-bold' : 'font-semibold'}`} style={o.win ? { color } : undefined}>{money(o.v)}</span>
              </div>
              {o.lines.length > 0 && (
                <dl className="num mt-1 space-y-0.5 text-[12px] text-muted">
                  {o.lines.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="font-sans">{k}</dt><dd>{v < 0 ? '−' : ''}{money(Math.abs(v))}</dd></div>)}
                </dl>
              )}
              <p className="mt-1 text-[11.5px] text-muted">{o.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">{shrinkCard}{sensCard}</div>
      <section aria-labelledby="bd-prices" className="surface p-4 sm:p-5">
        <h2 id="bd-prices" className="sec-no">{T.bdPrices}</h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-3">
          {([[T.dryPrice, unit(req.target_dry_price_per_kg)], [T.wetPrice, unit(req.wet_buyer_price_per_kg)], [T.fee, unit(req.dryer_fee_per_kg)],
            [T.weight, kg(req.wet_weight_kg)], [T.startRange, range], [T.depth, `${num(req.spread_thickness_cm)} cm`]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-[11.5px] text-muted">{k}</dt><dd className="num font-bold">{v}</dd></div>
          ))}
        </dl>
      </section>
    </>
  )

  const fullLeft = (
    <>
      {compactHero}
      {shrinkCard}
      <section aria-labelledby="const-h" className="surface p-4 sm:p-5">
        <h2 id="const-h" className="sec-no">{T.constTitle}</h2>
        <p className="num mt-2 overflow-x-auto whitespace-nowrap border-l-[3px] border-forest bg-panel px-3 py-2 text-[12.5px]">EMC = 100·M/(1+M) · M = −(1/C)·ln[−(T+B)·ln(RH)/A]</p>
        <dl className="num mt-3 grid grid-cols-4 gap-px border border-line bg-line text-[13px]">
          {([['A', A], ['B', B], ['C', C], ['target', `${num(t)}%`]] as const).map(([k, v]) => <div key={k} className="bg-paper px-3 py-2"><dt className="kicker">{k}</dt><dd className="font-bold">{String(v)}</dd></div>)}
        </dl>
      </section>
    </>
  )

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-4 lg:px-8 lg:py-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="seg [&>button]:min-w-[104px] sm:[&>button]:min-w-[120px]" role="group" aria-label={T.detail}>
          {(['simple', 'breakdown', 'full'] as const).map((x) => (
            <button key={x} type="button" aria-pressed={mode === x} onClick={() => pick(x)}>{x === 'simple' ? T.simplified : x === 'breakdown' ? T.breakdown : T.full}</button>
          ))}
        </div>
        <button type="button" onClick={onMethod} className="ml-1 inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold lg:min-h-9">
          <span className="link">{T.sources}</span><ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </button>
        <div className="ml-auto hidden gap-2 sm:flex">{actions}</div>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-7">
        <div key={mode} className="flex min-w-0 flex-col gap-4">{mode === 'simple' ? simple : mode === 'breakdown' ? breakdown : fullLeft}</div>
        <WhatsAppShare r={r} req={req} />
      </div>
      {/* Phones: the verdict comes first, the next steps after the share box. */}
      <div className="mt-4 flex flex-col gap-2 sm:hidden">{actions}</div>

      {mode === 'full' && (
        <section aria-labelledby="full-h" className="rise mt-8 border-t-2 border-ink pt-5">
          <div className="surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <h2 id="full-h" className="font-serif text-[24px] font-bold leading-tight">{T.chartTitle}</h2>
              <button type="button" onClick={onGraphHelp} className="btn-2"><CircleHelp className="h-4 w-4" aria-hidden />{T.howRead}</button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px]" aria-label={T.graphGuide}>
              {(['moist', 'emc', 'target', 'trap', 'rain'] as const).map((k) => <li key={k} className="flex items-center gap-2"><Swatch k={k} />{T.lg[k]}</li>)}
            </ul>
            <div className="mt-3 h-[280px] sm:h-[360px]"><Chart r={r} /></div>
            <p className="mt-1 text-[12px] text-muted">{T.chartHint}</p>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="flex flex-col gap-4">
              {sensCard}
              <div className="surface p-4">
                <h3 className="sec-no">{T.wxTitle}</h3>
                <dl className="mt-2 divide-y divide-line text-[13px]">
                  {([
                    [T.trapHours, `${trapHours} h`, T.trapTip],
                    [T.stallHours, `${m.no_rain_stall_hours} h`, T.stallTip],
                    [T.aboveTarget, `${m.hours_above_target} / 72 h`, null],
                    [T.minEmc, pct(m.min_emc_72h), T.emcTip],
                    [T.avgRh, pct(m.avg_rh_72h, 0), null],
                    [T.rain72, `${num(m.total_rain_72h_mm)} mm`, null],
                  ] as const).map(([k, v, tip]) => (
                    <div key={k} className="flex items-center justify-between gap-3 py-1.5"><dt className="flex items-center text-muted">{k}{tip && <InfoTip label={k} text={tip} />}</dt><dd className="num font-bold">{v}</dd></div>
                  ))}
                </dl>
              </div>
            </div>
            <section aria-labelledby="hourly-h" className="surface min-w-0 p-4">
              <h3 id="hourly-h" className="sec-no">{T.hourlyTitle}</h3>
              <div className="mt-2 max-h-[460px] overflow-auto">
                <table className="num w-full min-w-[520px] text-right text-[12px]">
                  <thead className="sticky top-0 bg-[#FCFBF8] text-[10.5px] uppercase tracking-wider text-muted">
                    <tr>{T.hcols.map((h, i) => <th key={h} scope="col" className={`py-1.5 font-semibold ${i === 0 || i === 6 ? 'text-left' : ''}`}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {r.hourly_series.slice(0, allHours ? 72 : 24).map((h) => {
                      const [tag, c] = status(h, t, T)
                      return (
                        <tr key={h.timestamp} className="border-t border-line">
                          <td className="py-1 text-left">{T.day} {days.indexOf(h.timestamp.slice(0, 10)) + 1} · {h.timestamp.slice(11, 16)}</td>
                          <td>{num(h.temp_c)}°</td><td>{pct(h.rh_pct, 0)}</td><td>{num(h.rain_mm)}</td><td>{pct(h.emc_pct)}</td><td className="font-bold">{pct(h.est_moisture_pct)}</td>
                          <td className="pl-3 text-left font-sans"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 shrink-0" style={{ background: c }} aria-hidden />{tag}</span></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <button type="button" onClick={() => setAllHours(!allHours)} aria-expanded={allHours} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold">
                <ChevronDown className={`h-4 w-4 transition-transform ${allHours ? 'rotate-180' : ''}`} aria-hidden />{allHours ? T.hourlyLess : T.hourlyMore}
              </button>
            </section>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <h3 className="sec-no">{T.sourcesTitle}</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {T.m.src.map(([name], i) => (
                <li key={name}><a href={SOURCE_URLS[i]} target="_blank" rel="noopener noreferrer" className="pick inline-flex min-h-11 items-center gap-1.5 border border-line bg-[#FCFBF8] px-3 text-[12.5px] font-semibold">{name}<ArrowUpRight className="h-3.5 w-3.5 text-muted" aria-hidden /></a></li>
              ))}
              <li><button type="button" onClick={onMethod} className="inline-flex min-h-11 items-center gap-1 px-2 text-[12.5px] font-semibold"><span className="link">{T.openMethod}</span></button></li>
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}
