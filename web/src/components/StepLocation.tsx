import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CalendarDays, ChevronDown, Clock, Flame, Loader2, LocateFixed, MapPin, Search, Sun } from 'lucide-react'
import LocationMap from './LocationMap'
import { CITIES, nearestCity, type Place } from '../cities'
import type { Preset, PresetId } from '../types'
import { dateLong, hh } from '../ui'

export interface SiteInput { site_name: string; latitude: number; longitude: number; date: string }

interface Props {
  presets: Preset[]
  active: PresetId | null
  site: SiteInput
  shift: { start: number; end: number }
  onPreset: (p: Preset) => void
  onSite: (s: SiteInput) => void
  onShift: (s: { start: number; end: number }) => void
  onNext: () => void
}

const CHIPS: Record<PresetId, { label: string; Icon: typeof Sun }> = {
  demo_normal: { label: 'Bandung · Demo Biasa', Icon: Sun },
  demo_extreme_2025: { label: 'Surabaya · Ekstrem Okt 2025', Icon: Flame },
}
const CHIP_ = 'press flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold'
const QUICK = ['Jakarta Utara', 'Bekasi', 'Semarang']
/** Local calendar date, offset by whole days, as YYYY-MM-DD. */
const isoDay = (d: number) => { const t = new Date(Date.now() + d * 864e5); return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }

async function searchPlaces(q: string, signal: AbortSignal): Promise<Place[]> {
  const local = CITIES.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=id&format=json`, { signal })
    const body = await res.json()
    const remote: Place[] = (body.results ?? [])
      .filter((r: { country_code?: string }) => r.country_code === 'ID')
      .map((r: { name: string; admin1?: string; admin2?: string; latitude: number; longitude: number }) => ({
        name: r.name, region: [r.admin2, r.admin1].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude,
      }))
    const seen = new Set(remote.map((p) => p.name.toLowerCase()))
    return [...remote, ...local.filter((c) => !seen.has(c.name.toLowerCase()))].slice(0, 6)
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    return local.slice(0, 6) // offline: built-in list only
  }
}

async function placeName(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&accept-language=id`, { signal: AbortSignal.timeout(4000) })
    const a = (await res.json()).address ?? {}
    const local = a.suburb || a.village || a.city_district || a.town
    const city = a.city || a.regency || a.county || a.state
    if (local || city) return [local, city].filter(Boolean).join(', ')
  } catch { /* offline: fall through */ }
  return `Sekitar ${nearestCity(lat, lon).name}`
}

export default function StepLocation({ presets, active, site, shift, onPreset, onSite, onShift, onNext }: Props) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [open, setOpen] = useState(false)
  const [gps, setGps] = useState<'idle' | 'busy' | string>('idle')
  const [shiftOpen, setShiftOpen] = useState(false)
  const reqId = useRef(0)

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return }
    const ctl = new AbortController()
    const t = setTimeout(() => searchPlaces(q.trim(), ctl.signal).then(setResults).catch(() => {}), 250)
    return () => { clearTimeout(t); ctl.abort() }
  }, [q])

  const choose = (p: Place) => {
    onSite({ ...site, latitude: p.lat, longitude: p.lon, site_name: `Lokasi Kerja ${p.name}` })
    setQ(''); setOpen(false)
  }
  const dropPin = async (lat: number, lon: number) => {
    const id = ++reqId.current
    onSite({ ...site, latitude: lat, longitude: lon, site_name: 'Mencari nama lokasi…' })
    const name = await placeName(lat, lon)
    if (id === reqId.current) onSite({ ...site, latitude: lat, longitude: lon, site_name: `Lokasi Kerja ${name}` })
  }
  const locate = () => {
    if (!navigator.geolocation) { setGps('Perangkat ini tidak mendukung GPS. Cari nama kota di atas atau ketuk peta.'); return }
    setGps('busy')
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps('idle'); dropPin(p.coords.latitude, p.coords.longitude) },
      (e) => setGps(e.code === e.PERMISSION_DENIED
        ? 'Izin lokasi ditolak. Tidak apa-apa — cari nama kota atau ketuk peta untuk memilih lokasi.'
        : 'Lokasi belum terbaca. Coba lagi di tempat terbuka, atau cari nama kota.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }
  const hours = Array.from({ length: 24 }, (_, h) => h)
  const today = isoDay(0), tomorrow = isoDay(1)
  const on = (x: boolean) => x ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2 hover:border-ink/40'

  return (
    <div className="space-y-5">
      <header data-enter>
        <p className="eyebrow">Langkah 1 dari 4</p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Di mana tim bekerja hari ini?</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">Ketuk kota, cari nama tempat, atau pakai GPS. Tanggal dan jam kerja sudah terisi.</p>
      </header>

      <section className="card p-4 sm:p-6" aria-labelledby="loc-h">
        <h2 id="loc-h" className="sr-only">Lokasi kerja</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search" value={q} placeholder="Cari kota atau kecamatan, mis. Bekasi"
              aria-label="Cari kota atau kecamatan di Indonesia" role="combobox" aria-expanded={open && results.length > 0} aria-controls="city-list"
              onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) choose(results[0]) }}
              className="h-12 w-full rounded-xl border border-line bg-paper pl-10 pr-3 text-[15px] placeholder:text-muted/80 focus:border-ink/40 focus:bg-white focus:outline-none"
            />
            {open && results.length > 0 && (
              <ul id="city-list" role="listbox" className="absolute inset-x-0 top-[calc(100%+6px)] z-[1000] overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
                {results.map((r) => (
                  <li key={`${r.name}${r.lat}`} role="option" aria-selected={false}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(r)}
                      className="flex min-h-11 w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-paper">
                      <MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                      <span className="text-sm font-semibold">{r.name}</span>
                      <span className="truncate text-xs text-muted">{r.region}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" onClick={locate} disabled={gps === 'busy'}
            className="press flex h-12 items-center justify-center gap-2 rounded-xl border border-ink bg-white px-4 text-sm font-semibold text-ink hover:bg-paper disabled:opacity-60">
            {gps === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className="h-4 w-4" aria-hidden />}
            Lokasi Saya (GPS)
          </button>
        </div>
        {gps !== 'idle' && gps !== 'busy' && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">{gps}</p>}

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Pilihan cepat">
          {presets.map((p) => {
            const c = CHIPS[p.id]
            return (
              <button key={p.id} type="button" onClick={() => onPreset(p)} aria-pressed={active === p.id} className={`${CHIP_} ${on(active === p.id)}`}>
                <c.Icon className={`h-3.5 w-3.5 ${active === p.id ? 'text-amber' : p.id === 'demo_extreme_2025' ? 'text-heat' : 'text-amber'}`} aria-hidden />{c.label}
              </button>
            )
          })}
          {QUICK.map((n) => {
            const c = CITIES.find((x) => x.name === n)!
            const sel = !active && site.site_name === `Lokasi Kerja ${n}`
            return <button key={n} type="button" onClick={() => choose(c)} aria-pressed={sel} className={`${CHIP_} ${on(sel)}`}>{n}</button>
          })}
        </div>

        <div className="relative mt-4 h-[240px] overflow-hidden rounded-2xl border border-line sm:h-[280px]">
          <LocationMap lat={site.latitude} lon={site.longitude} onPick={dropPin} />
          <p className="pointer-events-none absolute left-3 top-3 z-[500] rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-ink-2 shadow-sm">
            Ketuk peta atau geser pin
          </p>
        </div>

        <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-paper px-3.5 focus-within:border-ink/40 focus-within:bg-white">
          <MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Nama lokasi (tampil di kartu WhatsApp)</span>
          <input value={site.site_name} onChange={(e) => onSite({ ...site, site_name: e.target.value })}
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] font-semibold focus:outline-none" />
          <span className="hidden text-xs text-muted sm:inline">nama di kartu WA</span>
        </label>
      </section>

      <section className="card p-4 sm:px-6" aria-labelledby="when-h">
        <h2 id="when-h" className="sr-only">Tanggal dan jam kerja</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <CalendarDays className="mr-1 h-4 w-4 text-muted" aria-hidden />
          {([[today, 'Hari Ini'], [tomorrow, 'Besok']] as const).map(([d, l]) => (
            <button key={l} type="button" aria-pressed={site.date === d} onClick={() => onSite({ ...site, date: d })} className={`${CHIP_} ${on(site.date === d)}`}>{l}</button>
          ))}
          <label className={`${CHIP_} relative ${on(site.date !== today && site.date !== tomorrow)}`}>
            <span className="num">{site.date !== today && site.date !== tomorrow ? dateLong(site.date) : 'Pilih Tanggal'}</span>
            <input type="date" value={site.date} aria-label="Pilih tanggal kerja" onChange={(e) => e.target.value && onSite({ ...site, date: e.target.value })}
              className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />
          <button type="button" onClick={() => setShiftOpen(!shiftOpen)} aria-expanded={shiftOpen} className={`${CHIP_} ${on(false)} num`}>
            <Clock className="h-3.5 w-3.5 text-muted" aria-hidden /> {hh(shift.start)} – {hh(shift.end)}
            <ChevronDown className={`h-3.5 w-3.5 text-muted transition-transform ${shiftOpen ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        </div>
        {shiftOpen && (
          <div className="mt-3 flex items-center gap-2 sm:max-w-sm">
            <select aria-label="Jam mulai" value={shift.start} onChange={(e) => onShift({ ...shift, start: Math.min(Number(e.target.value), shift.end - 1) })}
              className="num h-11 flex-1 rounded-xl border border-line bg-paper px-3 font-mono text-[15px]">
              {hours.slice(4, 14).map((h) => <option key={h} value={h}>{hh(h)}</option>)}
            </select>
            <span className="text-muted" aria-hidden>–</span>
            <select aria-label="Jam selesai" value={shift.end} onChange={(e) => onShift({ ...shift, end: Math.max(Number(e.target.value), shift.start + 1) })}
              className="num h-11 flex-1 rounded-xl border border-line bg-paper px-3 font-mono text-[15px]">
              {hours.slice(10, 22).map((h) => <option key={h} value={h}>{hh(h)}</option>)}
            </select>
          </div>
        )}
        <p className="mt-2 text-xs text-muted">{dateLong(site.date)} · {shift.end - shift.start} jam di lapangan · {active ? 'cuaca arsip Open-Meteo (tersimpan)' : 'cuaca Open-Meteo diambil saat disusun'}</p>
      </section>

      <div className="flex justify-end">
        <button type="button" onClick={onNext}
          className="press flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-ink px-6 text-base font-semibold text-white hover:bg-ink-2 sm:w-auto">
          Lanjut: Pilih Pekerjaan <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
