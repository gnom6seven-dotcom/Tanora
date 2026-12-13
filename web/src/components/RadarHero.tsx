import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ArrowRight, Flame, Sun } from 'lucide-react'
import type { PresetId } from '../types'

// Step 0 "Radar ISBB": an illustrative WBGT day curve (not engine output) over seeded thermal isolines.
// shortcut: hand-set diurnal curves per city, labelled as a simulation; real numbers come from /api/compile in step 3.

const BG = '#090B0E'
// Mainland outlines (lon, lat), simplified by hand to ~15 points each. Lon 94–127, lat 7 to -9.
const ISLANDS: [number, number][][] = [
  [[95.3, 5.6], [97.5, 5.2], [100.3, 2.5], [103.8, -1.0], [106.0, -3.0], [105.8, -5.8], [104.5, -5.9], [102.3, -4.0], [100.4, -1.0], [98.7, 1.7], [97.0, 3.0], [95.2, 4.6]],
  [[105.2, -6.8], [106.0, -5.9], [108.3, -6.3], [110.4, -6.9], [112.6, -6.9], [114.4, -7.7], [114.5, -8.7], [112.0, -8.3], [110.0, -8.1], [108.0, -7.8], [106.4, -7.4]],
  [[109.0, 1.8], [109.6, -1.0], [110.2, -2.9], [111.7, -3.4], [114.5, -3.5], [116.0, -3.6], [116.5, -1.5], [117.6, 0.8], [118.9, 1.0], [117.8, 2.0], [117.6, 4.2], [116.0, 4.3], [115.4, 4.9], [114.0, 4.6], [113.0, 3.2], [111.5, 2.6], [110.0, 1.7]],
  [[119.4, -5.6], [120.4, -5.5], [120.4, -2.8], [121.3, -4.2], [122.8, -4.8], [121.6, -3.0], [121.3, -1.8], [123.4, -0.9], [121.0, -1.4], [120.6, -0.5], [121.0, 0.5], [124.5, 1.4], [125.1, 1.6], [120.9, 1.3], [120.0, 0.6], [119.8, -0.7], [119.3, -3.5]],
  [[114.4, -8.1], [115.2, -8.0], [115.7, -8.4], [115.1, -8.85], [114.5, -8.6]],
]
const W = 660, H = 320
const px = (lon: number) => (lon - 94) * 20
const py = (lat: number) => (7 - lat) * 20
const ISLAND_PATH = ISLANDS.map((p) => 'M' + p.map(([lo, la]) => `${px(lo).toFixed(1)},${py(la).toFixed(1)}`).join('L') + 'Z').join('')

interface HeroCity { label: string; place: string; lat: number; lon: number; dw: number; da: number; up?: boolean }
const HUBS: HeroCity[] = [
  { label: 'Medan', place: 'Medan', lat: 3.5952, lon: 98.6722, dw: -0.8, da: -0.9 },
  { label: 'Jakarta', place: 'Jakarta Pusat', lat: -6.186, lon: 106.834, dw: -0.2, da: 0.1, up: true },
  { label: 'Bandung', place: 'Bandung', lat: -6.9175, lon: 107.6191, dw: -2.4, da: -3.6 },
  { label: 'Semarang', place: 'Semarang', lat: -6.9667, lon: 110.4167, dw: -0.1, da: -0.2, up: true },
  { label: 'Surabaya', place: 'Surabaya', lat: -7.2575, lon: 112.7521, dw: 0, da: 0 },
  { label: 'Makassar', place: 'Makassar', lat: -5.1477, lon: 119.4327, dw: -0.4, da: -0.6 },
]

const bump = (t: number, mu: number, s: number) => Math.exp(-((t - mu) ** 2) / (2 * s * s))
/** Illustrative day: ~24°C at 06:00, ~27.5 at 09:30, ~30.8 at 12:30 (Surabaya reference). */
const simWbgt = (t: number, c: HeroCity) => 24 + 6.8 * bump(t, 12.5, 2.59) + c.dw * bump(t, 12.5, 4)
const simAir = (t: number, c: HeroCity) => 24.5 + 9 * bump(t, 13, 3.2) + c.da * bump(t, 13, 4)
const clock = (t: number) => `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60) % 60).padStart(2, '0')}`
const NAB = 27.5
const tone = (w: number) => (w <= NAB ? '#5EEAD4' : w <= 29 ? '#FBBF24' : '#F87171')

// cool slate-teal -> amber -> crimson-orange
const STOPS = [[45, 120, 130], [56, 178, 172], [245, 158, 11], [239, 68, 68]]
function heatRGB(x: number) {
  const v = Math.min(0.999, Math.max(0, x)) * (STOPS.length - 1)
  const i = Math.floor(v), f = v - i
  return STOPS[i].map((c, k) => Math.round(c + (STOPS[i + 1][k] - c) * f))
}
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

/** Marching squares: stroke one isoline level over a node grid of (cols+1) x (rows+1) values. */
function isoline(g: CanvasRenderingContext2D, v: Float32Array, cols: number, rows: number, cell: number, L: number) {
  const n = cols + 1
  const t = (p: number, q: number) => (L - p) / (q - p)
  g.beginPath()
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = v[j * n + i], b = v[j * n + i + 1], c = v[(j + 1) * n + i + 1], d = v[(j + 1) * n + i]
      const k = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0)
      if (k === 0 || k === 15) continue
      const x = i * cell, y = j * cell
      const T = () => [x + cell * t(a, b), y], R = () => [x + cell, y + cell * t(b, c)]
      const B = () => [x + cell * t(d, c), y + cell], Lf = () => [x, y + cell * t(a, d)]
      const seg = (p: number[], q: number[]) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]) }
      switch (k) {
        case 1: case 14: seg(Lf(), B()); break
        case 2: case 13: seg(B(), R()); break
        case 3: case 12: seg(Lf(), R()); break
        case 4: case 11: seg(T(), R()); break
        case 6: case 9: seg(T(), B()); break
        case 7: case 8: seg(T(), Lf()); break
        case 5: seg(T(), Lf()); seg(B(), R()); break
        case 10: seg(T(), R()); seg(Lf(), B()); break
      }
    }
  }
  g.stroke()
}

interface Props {
  live: boolean | null
  onStart: (place: string) => void
  onDemo: (id: PresetId) => void
}

export default function RadarHero({ live, onStart, onDemo }: Props) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const mapBox = useRef<HTMLDivElement>(null)
  const [t, setT] = useState(9.5)
  const [city, setCity] = useState(HUBS[4])
  const [sweeping, setSweeping] = useState(true)
  const st = useRef({ t: 9.5, city: HUBS[4], sweeping: true })
  st.current.city = city
  st.current.sweeping = sweeping
  const redraw = useRef<() => void>(() => {})

  useEffect(() => {
    const c = canvas.current, box = mapBox.current
    if (!c || !box) return
    const g = c.getContext('2d')!
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, mobile = false, cell = 16, cols = 0, rows = 0, vals = new Float32Array(0)
    let hubs: { x: number; y: number; c: HeroCity }[] = []
    const r = rng(1810)
    const waves = Array.from({ length: 5 }, () => ({ fx: (r() - 0.5) * 0.012, fy: (r() - 0.5) * 0.012, p: r() * 6.28, s: 0.04 + r() * 0.08, a: 0.5 + r() * 0.5 }))
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = c.clientWidth; h = c.clientHeight; mobile = window.innerWidth < 768
      c.width = w * dpr; c.height = h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      cell = mobile ? 24 : 16
      cols = Math.ceil(w / cell); rows = Math.ceil(h / cell)
      vals = new Float32Array((cols + 1) * (rows + 1))
      const cr = c.getBoundingClientRect(), br = box.getBoundingClientRect()
      hubs = HUBS.map((hc) => ({ c: hc, x: br.left - cr.left + (px(hc.lon) / W) * br.width, y: br.top - cr.top + (py(hc.lat) / H) * br.height }))
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(c)

    let raf = 0, last = performance.now(), acc = 0, clockT = 0
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now
      const s = st.current
      if (s.sweeping && !reduced) {
        s.t += dt * 0.7
        if (s.t > 17) s.t = 6
        const q = Math.round(s.t * 20) / 20
        setT((p) => (p === q ? p : q))
      }
      acc += dt
      if (mobile && acc < 1 / 30) { raf = requestAnimationFrame(frame); return } // ~30fps on phones
      acc = 0
      if (!reduced) clockT += dt
      draw(s.t, s.city, clockT)
      if (!reduced) raf = requestAnimationFrame(frame)
    }
    const draw = (time: number, sel: HeroCity, ph: number) => {
      const heat = bump(time, 12.5, 2.59)
      g.fillStyle = BG
      g.fillRect(0, 0, w, h)
      const n = cols + 1
      const spread = Math.max(w, h) * (mobile ? 0.11 : 0.065)
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
          const x = i * cell, y = j * cell
          let v = 0
          for (const wv of waves) v += wv.a * Math.sin(x * wv.fx + y * wv.fy + wv.p + ph * wv.s)
          v = 0.5 + v / 6
          for (const hb of hubs) {
            const d2 = (x - hb.x) ** 2 + (y - hb.y) ** 2
            v += (0.18 + 0.5 * heat) * (hb.c === sel ? 1.25 : 0.7) * Math.exp(-d2 / (2 * spread * spread))
          }
          vals[j * n + i] = v
        }
      }
      const levels = mobile ? 9 : 14
      for (let k = 1; k <= levels; k++) {
        const lf = k / levels
        const [cr, cg, cb] = heatRGB(heat * 0.8 + lf * 0.3)
        g.strokeStyle = `rgba(${cr},${cg},${cb},${0.07 + lf * (0.25 + heat * 0.2)})`
        g.lineWidth = k > levels * 0.8 ? 1.3 : 1
        isoline(g, vals, cols, rows, cell, 0.15 + lf * 1.1)
      }
    }
    // Reduced motion: no loop; redraw on demand when the dial or city changes.
    if (reduced) { redraw.current = () => draw(st.current.t, st.current.city, 0); redraw.current() }
    else raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])
  useEffect(() => { redraw.current() }, [t, city])

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('[data-anim]', { y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.07, ease: 'power3.out', clearProps: 'all' })
      gsap.from('[data-beacon]', { scale: 0, autoAlpha: 0, duration: 0.5, stagger: 0.06, delay: 0.35, ease: 'back.out(2)', clearProps: 'transform,opacity,visibility' })
    }, root)
    return () => ctx.revert()
  }, [])

  const scrub = (v: number) => { setSweeping(false); st.current.t = v; setT(v) }
  const leave = (fn: () => void) => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return fn()
    gsap.to(root.current, { autoAlpha: 0, y: -16, duration: 0.4, ease: 'power2.in', onComplete: fn })
  }

  const wb = simWbgt(t, city), air = simAir(t, city)
  const over = wb > NAB
  const live_ = live === null ? ['Menghubungkan…', 'bg-white/30'] : live ? ['Live Engine', 'bg-emerald-400'] : ['Preview Mock', 'bg-amber']

  return (
    <section ref={root} className="relative min-h-[100svh] overflow-hidden text-white" style={{ background: BG }} aria-label="Radar ISBB">
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(9,11,14,.85),transparent_60%)]" aria-hidden />

      <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col px-5 pb-8 pt-5 sm:px-8">
        <div className="flex items-center gap-3">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="11" r="5" fill="#F59E0B" /><path d="M2 20h20" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /></svg>
          <span className="text-[17px] font-extrabold tracking-tight">JadwalTeduh</span>
          <span className="num ml-auto flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/80" role="status">
            <span className={`h-1.5 w-1.5 rounded-full ${live_[1]}`} aria-hidden />{live_[0]}
          </span>
        </div>

        <div className="grid flex-1 items-center gap-8 py-6 lg:grid-cols-[1fr_1.12fr] lg:gap-12">
          <div className="order-2 lg:order-1">
            <p data-anim className="font-mono text-[11px] font-medium uppercase tracking-[.18em] text-amber">Permenaker No. 5/2018 · Zero-hardware field tool</p>
            <h1 data-anim className="mt-4 max-w-[17ch] text-[34px] font-bold leading-[1.04] tracking-[-0.03em] sm:text-[48px] lg:text-[54px]">
              33°C terlihat biasa. Di bawah terik matahari, pekerja sudah di batas bahaya.
            </h1>
            <p data-anim className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-white/65 sm:text-base">
              JadwalTeduh menghitung estimasi panas radiasi (ISBB) dan menyusun ulang jam kerja berat kru lapangan menjadi kartu WhatsApp siap pakai.
            </p>
            <div data-anim className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
              <button type="button" onClick={() => leave(() => onStart(city.place))}
                className="press flex min-h-13 items-center justify-center gap-2 rounded-xl bg-amber px-6 text-base font-bold text-ink hover:bg-[#FBB43A]">
                Mulai Susun Jadwal <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
              <span className="text-xs text-white/50">Lokasi awal: <strong className="font-semibold text-white/80">{city.label}</strong></span>
            </div>
            <div data-anim className="mt-6 flex flex-col items-start gap-1 text-[13px]">
              <button type="button" onClick={() => leave(() => onDemo('demo_normal'))} className="flex min-h-10 items-center gap-2 text-white/60 underline-offset-4 hover:text-white hover:underline">
                <Sun className="h-4 w-4 text-amber" aria-hidden /> Demo: Hari Panas Biasa (Bandung)
              </button>
              <button type="button" onClick={() => leave(() => onDemo('demo_extreme_2025'))} className="flex min-h-10 items-center gap-2 text-white/60 underline-offset-4 hover:text-white hover:underline">
                <Flame className="h-4 w-4 text-[#F87171]" aria-hidden /> Demo: Panas Ekstrem (Surabaya, Okt 2025)
              </button>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <div ref={mapBox} className="relative aspect-[660/320] w-full">
              <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
                <defs>
                  <pattern id="grat" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,.05)" /></pattern>
                </defs>
                <rect width={W} height={H} fill="url(#grat)" />
                <path d={ISLAND_PATH} fill="rgba(9,11,14,.55)" stroke="rgba(255,255,255,.38)" strokeWidth="1" strokeLinejoin="round" />
                <line x1="0" x2={W} y1={py(0)} y2={py(0)} stroke="rgba(255,255,255,.12)" strokeDasharray="2 5" />
                <text x={W - 4} y={py(0) - 5} textAnchor="end" fontSize="9" fill="rgba(255,255,255,.35)" fontFamily="ui-monospace,monospace">0° LU/LS</text>
              </svg>
              {HUBS.map((hc) => {
                const on = hc === city
                const c = tone(simWbgt(t, hc))
                return (
                  <button key={hc.label} type="button" data-beacon onClick={() => setCity(hc)} aria-pressed={on}
                    aria-label={`${hc.label}: estimasi ISBB ${simWbgt(t, hc).toFixed(1)}°C`}
                    className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                    style={{ left: `${(px(hc.lon) / W) * 100}%`, top: `${(py(hc.lat) / H) * 100}%` }}>
                    <span className="absolute h-5 w-5 animate-ping rounded-full opacity-40" style={{ background: c }} aria-hidden />
                    <span className={`relative rounded-full ${on ? 'h-3.5 w-3.5 ring-2 ring-white' : 'h-2.5 w-2.5'}`} style={{ background: c, boxShadow: `0 0 14px ${c}` }} aria-hidden />
                    <span className={`num pointer-events-none absolute left-1/2 -translate-x-1/2 ${hc.up ? 'bottom-[34px]' : 'top-[34px]'} whitespace-nowrap font-mono text-[10px] ${on ? 'font-semibold text-white' : 'text-white/55 group-hover:text-white'}`}>
                      {hc.label}{on ? ` ${simWbgt(t, hc).toFixed(1)}°` : ''}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 grid grid-cols-2 border-y border-white/10">
              <div className="py-3.5 pr-4">
                <p className="text-[11px] text-white/50">Suhu Udara (Aplikasi Cuaca)</p>
                <p className="num mt-1 font-mono text-[26px] font-medium text-white/70 sm:text-3xl">{air.toFixed(1)}°C</p>
              </div>
              <div className="border-l border-white/10 py-3.5 pl-4" aria-live="polite">
                <p className="text-[11px] text-white/50">Estimasi ISBB Luar Ruang · {city.label}</p>
                <p className="num mt-1 font-mono text-[26px] font-semibold sm:text-3xl" style={{ color: tone(wb), textShadow: over ? `0 0 18px ${tone(wb)}66` : 'none' }}>{wb.toFixed(1)}°C</p>
              </div>
            </div>
            <p className={`num mt-2 font-mono text-[10.5px] font-semibold uppercase tracking-[.12em] ${over ? 'text-[#F87171]' : 'text-[#5EEAD4]'}`}>
              {over ? `Melampaui batas kerja berat · NAB ${NAB}°C` : `Di bawah NAB kerja berat ${NAB}°C`}
            </p>

            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="dial" className="text-[11px] text-white/50">Jam (WIB) {sweeping ? '· geser untuk mengatur' : ''}</label>
                <span className="num font-mono text-sm font-semibold">{clock(t)}</span>
              </div>
              <input id="dial" type="range" min={6} max={17} step={0.25} value={t}
                onChange={(e) => scrub(Number(e.target.value))} onPointerDown={() => setSweeping(false)}
                aria-valuetext={`${clock(t)} WIB, estimasi ISBB ${wb.toFixed(1)} derajat`}
                className="radar-dial mt-2 w-full" />
              <div className="num mt-1 flex justify-between font-mono text-[10px] text-white/35" aria-hidden>
                {['06', '09', '12', '15', '17'].map((x) => <span key={x}>{x}:00</span>)}
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-white/40">
              Simulasi ilustratif berbasis model Liljegren (2008) — pilih lokasi nyata di langkah berikutnya.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
