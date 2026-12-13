import { useEffect, useState } from 'react'
import { ArrowRight, Bean, Bookmark, BookmarkCheck, Check, ChevronDown, Coffee, Flame, Loader2, LocateFixed, MapPin, Search, Star, Wheat, X } from 'lucide-react'
import { CATEGORIES, categoryOf, type Category, type Crop } from '../crops'
import { pct } from '../fmt'
import { cropName, useI18n } from '../i18n'
import { InfoTip } from './Help'
import LocationMap from './LocationMap'
import { RECOMMENDED, loadDefault, loadSaved, samePlace, storeDefault, storeSaved, type Place } from '../places'

export interface Draft { crop_id: string; lat: number; lon: number; location_name: string; start_date: string; wet_weight_kg: number }
interface Hit { name: string; sub: string; country: string; lat: number; lon: number }
interface Props {
  crops: Crop[]
  draft: Draft
  today: string
  onChange: (d: Partial<Draft>) => void
  onPin: (lat: number, lon: number) => void // map click, drag or GPS: App names the place
  onNext: () => void
}

export const CAT_ICON: Record<Category, typeof Wheat> = { grain: Wheat, oilseed: Bean, cash: Coffee, spice: Flame }

/** Open-Meteo geocoding: worldwide, no API key. */
async function geocode(q: string, lang: string, signal: AbortSignal): Promise<Hit[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=${lang}&format=json`, { signal })
  const body = await res.json()
  return (body.results ?? []).map((r: { name: string; admin1?: string; country?: string; country_code?: string; latitude: number; longitude: number }) => ({
    name: r.name, sub: [r.admin1, r.country].filter(Boolean).join(', '), country: r.country ?? r.country_code ?? '', lat: r.latitude, lon: r.longitude,
  }))
}
const isoShift = (iso: string, d: number) => new Date(Date.parse(iso + 'T00:00:00Z') + d * 864e5).toISOString().slice(0, 10)

export default function StepSetup({ crops, draft, today, onChange, onPin, onNext }: Props) {
  const { T, lang } = useI18n()
  const current = crops.find((c) => c.crop_id === draft.crop_id)
  const [cat, setCat] = useState<Category>(categoryOf(current ?? { crop_id: draft.crop_id }))
  const [find, setFind] = useState('')
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [gps, setGps] = useState<'idle' | 'busy' | string>('idle')
  const [saved, setSaved] = useState<Place[]>(loadSaved)
  const [def, setDef] = useState<Place | null>(loadDefault)
  const here: Place = { name: draft.location_name, lat: draft.lat, lon: draft.lon }
  const isSaved = saved.some((p) => samePlace(p, here))
  const keep = (list: Place[]) => { setSaved(list); storeSaved(list) }
  const keepDef = (p: Place | null) => { setDef(p); storeDefault(p) }
  const save = () => { if (!isSaved) keep([here, ...saved].slice(0, 8)) }
  const remove = (p: Place) => { keep(saved.filter((x) => !samePlace(x, p))); if (def && samePlace(def, p)) keepDef(null) }
  const jump = (p: Place) => { setZoom(11); onChange({ lat: p.lat, lon: p.lon, location_name: p.name }) }
  const [tons, setTons] = useState(false)
  const [open, setOpen] = useState<Category | null>(null) // the category whose full list is shown
  const [zoom, setZoom] = useState(10)

  // Keep the visible group in step with the chosen crop (e.g. after Back).
  useEffect(() => { if (current) setCat(categoryOf(current)) }, [current])

  useEffect(() => {
    if (q.trim().length < 2) { setHits(null); return }
    const ctl = new AbortController()
    const t = setTimeout(() => {
      setSearching(true)
      geocode(q.trim(), lang, ctl.signal).then(setHits, (e: Error) => e.name !== 'AbortError' && setHits([])).finally(() => setSearching(false))
    }, 300)
    return () => { clearTimeout(t); ctl.abort() }
  }, [q, lang])

  const choose = (h: Hit) => { setQ(''); setHits(null); setZoom(11); onChange({ lat: h.lat, lon: h.lon, location_name: h.country ? `${h.name}, ${h.country}` : h.name }) }
  const locate = () => {
    if (!window.isSecureContext) return setGps(T.gpsInsecure)
    if (!navigator.geolocation) return setGps(T.gpsNone)
    setGps('busy')
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps('idle'); setZoom(14); onPin(p.coords.latitude, p.coords.longitude) },
      (e) => setGps(e.code === e.PERMISSION_DENIED ? T.gpsDenied : e.code === e.TIMEOUT ? T.gpsTimeout : T.gpsFail),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }
  const needle = find.trim().toLowerCase()
  const inCat = crops.filter((c) => categoryOf(c) === cat)
  const FLAGSHIP = 4 // the first four of each category; the rest behind "See all"
  // The chosen crop always stays visible, so a hidden one opens its list.
  const expanded = open === cat || inCat.findIndex((c) => c.crop_id === draft.crop_id) >= FLAGSHIP
  const shown = needle ? crops.filter((c) => `${c.crop_id} ${c.label} ${cropName('en', c)} ${cropName('id', c)}`.toLowerCase().includes(needle))
    : expanded ? inCat : inCat.slice(0, FLAGSHIP)
  const busyName = draft.location_name === T.finding || draft.location_name.endsWith('…')

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-5 lg:px-8 lg:pt-6">
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="rise flex min-w-0 flex-col gap-8">
          <section aria-labelledby="crop-h">
            <p className="sec-no">01</p>
            <div className="mt-1 flex items-baseline justify-between gap-3">
              <h2 id="crop-h" className="font-serif text-[28px] font-bold leading-tight tracking-[-0.01em]">{T.s1Crop}<InfoTip label={T.glossary[1][0]} text={T.targetTip} /></h2>
              <span className="num shrink-0 text-[11px] text-muted">{T.cropCount(crops.length)}</span>
            </div>
            <label className="relative mt-3 block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={T.searchCrops(crops.length)} aria-label={T.searchCrops(crops.length)}
                className="min-h-12 w-full border border-line bg-[#FCFBF8] pl-10 pr-3 text-[15px] transition-colors focus:border-ink focus:outline-none" />
            </label>
            {!needle && (
              <div className="mt-3 grid grid-cols-4 gap-1" role="tablist" aria-label={T.s1Crop}>
                {CATEGORIES.map(([id]) => {
                  const Icon = CAT_ICON[id], on = cat === id
                  const n = crops.filter((c) => categoryOf(c) === id).length
                  return (
                    <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setCat(id)}
                      className={`flex min-h-12 flex-col items-center justify-center gap-0.5 border-b-[3px] px-1 text-[12px] font-semibold transition-colors sm:flex-row sm:gap-1.5 sm:text-[13px] ${on ? 'border-forest text-ink' : 'border-line text-muted hover:border-ink/40 hover:text-ink'}`}>
                      <Icon className={`h-4 w-4 ${on ? 'text-forest' : ''}`} aria-hidden />
                      <span className="truncate">{T.cats[id]}</span><span className="num hidden text-[10.5px] font-normal sm:inline">{n}</span>
                    </button>
                  )
                })}
              </div>
            )}
            <div id="crop-grid" className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label={T.s1Crop}>
              {shown.map((c) => {
                const on = c.crop_id === draft.crop_id, Icon = CAT_ICON[categoryOf(c)]
                return (
                  <button key={c.crop_id} type="button" role="radio" aria-checked={on} onClick={() => onChange({ crop_id: c.crop_id })} disabled={c.pending}
                    title={c.pending ? T.pending : c.standard_ref}
                    className={`pick relative flex min-h-[64px] items-center gap-2.5 border px-3 text-left disabled:cursor-not-allowed disabled:border-dashed disabled:opacity-60 ${on ? 'border-forest bg-forest text-white shadow-[0_12px_24px_-16px_rgba(22,101,52,.9)]' : 'border-line bg-[#FCFBF8]'}`}>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center ${on ? 'bg-white/15' : 'bg-forest/[.08] text-forest'}`}><Icon className="h-4 w-4" aria-hidden /></span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[14.5px] font-bold">{cropName(lang, c)}</span>
                      <span className={`num block truncate text-[10.5px] ${on ? 'text-white/80' : 'text-muted'}`}>{c.pending ? T.pending : T.dryTo(pct(c.target_moisture_pct, c.target_moisture_pct % 1 ? 1 : 0))}</span>
                    </span>
                    {on && <Check className="tick-in absolute right-2 top-2 h-4 w-4" aria-hidden />}
                  </button>
                )
              })}
              {!shown.length && <p className="col-span-full py-3 text-[13px] text-muted">{needle ? T.noCrop : T.noCat}</p>}
            </div>
            {!needle && inCat.length > FLAGSHIP && (
              <button type="button" onClick={() => setOpen(expanded ? null : cat)} aria-expanded={expanded} aria-controls="crop-grid"
                disabled={expanded && inCat.findIndex((c) => c.crop_id === draft.crop_id) >= FLAGSHIP}
                className="pick mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 border border-dashed border-ink/40 text-[13px] font-semibold transition-colors hover:border-ink hover:bg-ink/[.03] disabled:hidden">
                {expanded ? T.seeLess : T.seeMore(inCat.length, T.cats[cat], inCat.length - FLAGSHIP)}
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            )}
          </section>

          <section aria-labelledby="batch-h">
            <p className="sec-no">03</p>
            <h2 id="batch-h" className="mt-1 font-serif text-[28px] font-bold leading-tight tracking-[-0.01em]">{T.s1Batch}</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <div className="flex h-11 items-center justify-between lg:h-10"><span className="kicker">{T.weight}</span>
                  <div className="seg [&>button]:font-mono [&>button]:text-[11px]" role="group" aria-label={T.weightUnit}>
                    {(['kg', 't'] as const).map((u) => <button key={u} type="button" aria-pressed={tons === (u === 't')} onClick={() => setTons(u === 't')}>{u === 'kg' ? T.kg : T.tons}</button>)}
                  </div>
                </div>
                <label className="mt-1.5 flex h-14 items-center border border-ink bg-[#FCFBF8] focus-within:shadow-[0_0_0_3px_rgba(22,101,52,.18)]">
                  <input type="number" inputMode="decimal" min={0} step={tons ? 0.5 : 100} value={tons ? draft.wet_weight_kg / 1000 : draft.wet_weight_kg} aria-label={T.weight}
                    onChange={(e) => { const v = Number(e.target.value) || 0; onChange({ wet_weight_kg: Math.max(1, tons ? v * 1000 : v) }) }}
                    className="num h-full min-w-0 flex-1 bg-transparent px-3.5 text-[22px] font-bold focus:outline-none" />
                  <span className="num px-3.5 text-[13px] text-muted">{tons ? 't' : 'kg'}</span>
                </label>
              </div>
              <label className="block min-w-0">
                <span className="flex h-11 items-center lg:h-10"><span className="kicker">{T.harvestDate}</span></span>
                <input type="date" value={draft.start_date} min="2020-01-01" max={isoShift(today, 7)} onChange={(e) => e.target.value && onChange({ start_date: e.target.value })}
                  className="num mt-1.5 h-14 w-full border border-ink bg-[#FCFBF8] px-3.5 text-[16px] font-bold focus:shadow-[0_0_0_3px_rgba(22,101,52,.18)] focus:outline-none" />
                <span className="mt-1 block text-[11.5px] text-muted">{draft.start_date === today ? T.dateToday : draft.start_date > today ? T.dateFuture : T.datePast}</span>
              </label>
            </div>
          </section>
        </div>

        <section aria-labelledby="loc-h" className="rise flex min-w-0 flex-col" style={{ animationDelay: '80ms' }}>
          <p className="sec-no">02</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <h2 id="loc-h" className="font-serif text-[28px] font-bold leading-tight tracking-[-0.01em]">{T.s1Loc}</h2>
            <div className="flex w-full gap-2 sm:w-auto">
              <button type="button" onClick={locate} disabled={gps === 'busy'} className="btn-2 flex-1 sm:flex-none">
                {gps === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className="h-4 w-4" aria-hidden />}{gps === 'busy' ? T.locating : T.gps}
              </button>
              <button type="button" onClick={save} disabled={busyName || isSaved} aria-pressed={isSaved} className="btn-2 flex-1 sm:flex-none">
                {isSaved ? <BookmarkCheck className="h-4 w-4 text-forest" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}{isSaved ? T.loc.savedOk : T.loc.save}
              </button>
            </div>
          </div>
          <div className="relative z-[1100] mt-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits?.[0]) choose(hits[0]); if (e.key === 'Escape') setQ('') }}
              placeholder={T.searchPlace} aria-label={T.searchPlaceLabel} role="combobox" aria-expanded={!!hits} aria-controls="geo-list" aria-autocomplete="list"
              className="min-h-12 w-full border border-ink bg-[#FCFBF8] pl-10 pr-10 text-[15px] placeholder:text-muted focus:shadow-[0_0_0_3px_rgba(22,101,52,.18)] focus:outline-none" />
            {searching && <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />}
            {hits && (
              <ul id="geo-list" role="listbox" className="pop absolute inset-x-0 top-[calc(100%+4px)] border border-ink bg-paper shadow-[0_18px_40px_-24px_rgba(17,19,21,.55)]">
                {hits.length === 0 && <li className="px-3.5 py-3 text-[13px] text-muted">{searching ? T.searching : T.noPlace}</li>}
                {hits.map((h) => (
                  <li key={`${h.lat},${h.lon}`} role="option" aria-selected={false}>
                    <button type="button" onClick={() => choose(h)} className="flex min-h-12 w-full items-center gap-2.5 px-3.5 text-left transition-colors hover:bg-forest/[.06]">
                      <MapPin className="h-4 w-4 shrink-0 text-forest" aria-hidden /><span className="text-[14.5px] font-semibold">{h.name}</span><span className="truncate text-[12.5px] text-muted">{h.sub}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {gps !== 'idle' && gps !== 'busy' && <p className="pop mt-2 flex items-center gap-2 border-l-[3px] border-finish bg-[#FBF3E6] px-3 py-2 text-[12.5px] text-finish" role="alert">{gps}</p>}
          {saved.length > 0 && <>
            <p className="kicker mt-3">{T.loc.saved}</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {saved.map((p) => {
                const isDef = !!def && samePlace(def, p), on = samePlace(p, here)
                return (
                  <li key={`${p.lat},${p.lon}`} className={`pop flex items-stretch border ${on ? 'border-ink bg-ink text-paper' : 'border-line bg-[#FCFBF8]'}`}>
                    <button type="button" onClick={() => jump(p)} aria-label={T.loc.go(p.name)} className="min-h-11 max-w-[200px] truncate pl-3 pr-1.5 text-[13px] font-semibold lg:min-h-9">{p.name.split(',')[0]}</button>
                    <button type="button" onClick={() => keepDef(isDef ? null : p)} aria-pressed={isDef} aria-label={isDef ? T.loc.unDef(p.name) : T.loc.makeDef(p.name)} title={isDef ? T.loc.unDef(p.name) : T.loc.makeDef(p.name)}
                      className={`flex min-h-11 min-w-9 items-center justify-center gap-1 px-1.5 text-[11px] font-bold lg:min-h-9 ${isDef ? 'text-harvest' : on ? 'text-paper/60' : 'text-muted'}`}>
                      <Star className="h-3.5 w-3.5" fill={isDef ? 'currentColor' : 'none'} aria-hidden />{isDef && T.loc.def}
                    </button>
                    <button type="button" onClick={() => remove(p)} aria-label={T.loc.remove(p.name)} className={`flex min-h-11 min-w-9 items-center justify-center border-l lg:min-h-9 ${on ? 'border-paper/25' : 'border-line'}`}><X className="h-3.5 w-3.5" aria-hidden /></button>
                  </li>
                )
              })}
            </ul>
          </>}
          <p className="kicker mt-3">{T.loc.rec}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {RECOMMENDED.map((p) => (
              <li key={p.chip}><button type="button" onClick={() => jump(p)} aria-pressed={samePlace(p, here)} aria-label={T.loc.go(p.name)}
                className="pick min-h-11 border border-line bg-[#FCFBF8] px-3 text-[13px] font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper lg:min-h-9">{p.chip}</button></li>
            ))}
          </ul>
          <div className="surface relative mt-3 h-[280px] lg:h-[340px]">
            <LocationMap lat={draft.lat} lon={draft.lon} zoom={zoom} onPick={onPin} />
            <p className="pointer-events-none absolute left-2 top-2 z-[500] bg-paper/95 px-2 py-1 text-[11px] font-medium">{T.mapHint}</p>
            <p className="pointer-events-none absolute bottom-2 left-2 z-[500] flex max-w-[calc(100%-1rem)] items-center gap-1.5 border border-ink bg-paper px-2.5 py-1.5 shadow-[0_8px_18px_-12px_rgba(17,19,21,.6)]">
              <MapPin className="h-4 w-4 shrink-0 text-forest" aria-hidden />
              <span className="truncate text-[13px] font-bold" title={draft.location_name}>{draft.location_name}</span>
              <span className="num hidden shrink-0 text-[11px] text-muted sm:inline">{draft.lat.toFixed(2)}, {draft.lon.toFixed(2)}</span>
            </p>
          </div>
        </section>
      </div>

      <div className="sticky bottom-0 z-[1050] -mx-4 mt-6 flex items-center justify-end gap-4 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:mt-4 lg:border-0 lg:bg-transparent lg:px-0 lg:pb-6 lg:pt-0 lg:backdrop-blur-none">
        <span className="hidden text-[12.5px] text-muted sm:inline">{T.nextHint}</span>
        <button type="button" onClick={onNext} disabled={!current || current.pending || busyName} className="btn-1 min-h-14 w-full px-7 text-[16px] font-bold sm:w-auto">
          {T.next} <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
