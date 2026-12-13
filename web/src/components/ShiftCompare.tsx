import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import type { AcclimatizationBlock, CompileResponse, Intensity, ScheduleBlock } from '../types'
import { hh, taskLabel } from '../ui'

// Synchronized Thermal-Diff grid: one hour per row, a shared JAM | ISBB column, two schedule columns, hairlines only.
const ACCENT: Record<Intensity | 'rest', string> = { light: '#059669', moderate: '#D97706', heavy: '#EA580C', very_heavy: '#DC2626', rest: '#0284C7' }
const sev = (c: number) => (c <= 27.5 ? ['#059669', '#ECFDF5'] : c <= 29 ? ['#D97706', '#FFFBEB'] : ['#DC2626', '#FEF2F2'])

function Cell({ name, status, statusTone, accent, tint, children }: { name: ReactNode; status?: string; statusTone?: string; accent?: string; tint?: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-[58px] gap-2.5 px-2.5 py-2 sm:px-3" style={{ background: tint }}>
      <span className="w-[3px] shrink-0 self-stretch rounded-full" style={{ background: accent ?? 'transparent' }} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="line-clamp-2 text-[13.5px] font-semibold leading-snug sm:truncate">{name}</span>
          {status && <span className="num shrink-0 font-mono text-[11.5px] font-semibold" style={{ color: statusTone ?? '#3B362E' }}>{status}</span>}
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-[11.5px] text-muted">{children}</div>
      </div>
    </div>
  )
}

function Ratio({ work, color }: { work: number; color: string }) {
  return (
    <span className="flex h-1 w-full max-w-[120px] overflow-hidden rounded-full" aria-hidden>
      <span style={{ width: `${(work / 60) * 100}%`, background: color }} />
      <span className="flex-1" style={{ background: color, opacity: 0.2 }} />
    </span>
  )
}

function BlockCell({ b, base, moved }: { b: ScheduleBlock; base: boolean; moved: boolean }) {
  if (b.task_id === null) {
    if (base) return <Cell name={<span className="font-medium text-muted">Jeda / Kosong</span>} />
    const peak = b.est_wbgt_c > 29
    return (
      <Cell name={<span className="text-shade">Istirahat / Teduh</span>} tint="#F0F9FF">
        {peak ? 'Puncak panas · hindari kerja berat' : 'Jeda teduh & minum'}
      </Cell>
    )
  }
  const label = taskLabel(b.task_name, b.intensity)
  if (base && b.is_breach) {
    const cap = Math.round((b.max_allowed_work_pct / 100) * 60)
    return (
      <Cell name={label} status="LEWAT BATAS" statusTone="#B42318" accent="#DC2626" tint="#FEF2F2">
        <span className="num text-red-900/80">{b.work_minutes}m nonstop ({cap ? `Batas ${cap}m` : 'tidak diizinkan'})</span>
      </Cell>
    )
  }
  const color = ACCENT[b.intensity]
  return (
    <Cell name={label} status={b.rest_minutes ? `${b.work_minutes}m / ${b.rest_minutes}m` : `${b.work_minutes}m kerja`} accent={color}>
      <Ratio work={b.work_minutes} color={color} />
      {moved && <span className="shrink-0 font-medium text-safe">↗ Digeser lebih pagi</span>}
    </Cell>
  )
}

function AccCell({ b }: { b: AcclimatizationBlock }) {
  if (b.mode === 'shade_rest') return <Cell name={<span className="text-shade">Teduh / Istirahat</span>} tint="#F0F9FF">Hidrasi &amp; aklimatisasi</Cell>
  return (
    <Cell name={taskLabel(b.activity, b.intensity)} status={`${b.work_minutes}m / ${b.rest_minutes}m`} accent="#D97706">
      <Ratio work={b.work_minutes} color="#D97706" /><span className="shrink-0">Tugas asli, bertahap</span>
    </Cell>
  )
}

interface Column { title: string; sub: string; subTone: string; cell: (h: number) => ReactNode }

export default function ShiftCompare({ data }: { data: CompileResponse }) {
  const [team, setTeam] = useState<'main' | 'new'>('main')
  const [side, setSide] = useState<0 | 1>(1)
  const root = useRef<HTMLDivElement>(null)
  const b = data.baseline_schedule, o = data.optimized_schedule, acc = data.acclimatization_track
  const at = <T extends { hour: number }>(rows: T[], h: number) => rows.find((r) => r.hour === h)

  // First hour each task held in the original plan, so blocks pulled earlier can say so.
  const origin = new Map<string, number>()
  for (const x of b.blocks) if (x.task_id && !origin.has(x.task_id)) origin.set(x.task_id, x.hour)
  const optCol: Column = {
    title: 'Jadwal Teduh (Sesudah)', sub: `${o.remaining_breaches} jam lewat batas`, subTone: 'text-safe',
    cell: (h) => { const x = at(o.blocks, h); return x && <BlockCell b={x} base={false} moved={!!x.task_id && (origin.get(x.task_id) ?? -1) > h} /> },
  }
  const cols: [Column, Column] = team === 'main' || !acc ? [
    { title: 'Jadwal Awal (Sebelum)', sub: b.breach_hours ? `${b.breach_hours} jam lewat batas` : 'Tanpa pelanggaran', subTone: b.breach_hours ? 'text-breach' : 'text-safe',
      cell: (h) => { const x = at(b.blocks, h); return x && <BlockCell b={x} base moved={false} /> } },
    optCol,
  ] : [
    { ...optCol, title: 'Tim Utama (Veteran)' },
    { title: `Tim Baru · Hari ${acc.day_number} (${acc.cap_pct}%)`, sub: `${acc.count} orang`, subTone: 'text-amber-700',
      cell: (h) => { const x = at(acc.blocks, h); return x && <AccCell b={x} /> } },
  ]
  const hours = o.blocks.map((x) => x.hour)
  const wbgt = (h: number) => data.hourly_weather.find((w) => w.hour === h)?.est_wbgt_c ?? at(o.blocks, h)?.est_wbgt_c ?? 0

  useLayoutEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('td[data-col="1"] > *', { x: 10, autoAlpha: 0, duration: 0.45, stagger: 0.045, ease: 'power2.out', clearProps: 'transform,opacity,visibility' })
    }, root)
    return () => ctx.revert()
  }, [data, team])

  const seg = (on: boolean) => `min-h-10 rounded-lg px-3 text-[13px] font-semibold ${on ? 'bg-white shadow-sm' : 'text-muted hover:text-ink'}`
  const hide = (i: 0 | 1) => (side === i ? '' : 'hidden md:table-cell')

  return (
    <div ref={root}>
      <div className="mb-3 flex flex-wrap gap-2">
          {acc?.enabled && (
            <div role="tablist" aria-label="Pilih tim" className="inline-grid grid-cols-2 rounded-xl bg-paper p-1">
              <button type="button" role="tab" aria-selected={team === 'main'} onClick={() => setTeam('main')} className={seg(team === 'main')}>Tim Utama (Veteran)</button>
              <button type="button" role="tab" aria-selected={team === 'new'} onClick={() => setTeam('new')} className={seg(team === 'new')}>Tim Baru · Hari {acc.day_number} ({acc.cap_pct}%)</button>
            </div>
          )}
          <div role="tablist" aria-label="Pilih kolom" className="inline-grid grid-cols-2 rounded-xl bg-paper p-1 md:hidden">
            {cols.map((c, i) => (
              <button key={c.title} type="button" role="tab" aria-selected={side === i} onClick={() => setSide(i as 0 | 1)} className={seg(side === i)}>
                {c.title.replace(/ \((Sebelum|Sesudah)\)$/, '')}
              </button>
            ))}
          </div>
        </div>
      <table className="w-full table-fixed border-collapse">
        <colgroup><col className="w-[46px] sm:w-[64px]" /><col className="w-[64px] sm:w-[84px]" /></colgroup>
        <thead>
          <tr className="border-b border-[#E5E7EB] text-left align-bottom">
            <th scope="col" className="eyebrow pb-2 !text-[10px]">Jam</th>
            <th scope="col" className="eyebrow pb-2 !text-[10px]">ISBB</th>
            {cols.map((c, i) => (
              <th key={c.title} scope="col" className={`px-2.5 pb-2 sm:px-3 ${hide(i as 0 | 1)}`}>
                <span className="eyebrow block !text-[10px] !text-ink-2">{c.title}</span>
                <span className={`num text-[11px] font-semibold ${c.subTone}`}>{c.sub}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map((h) => {
            const w = wbgt(h)
            const [fg, bg] = sev(w)
            return (
              <tr key={h} className="border-b border-[#E5E7EB] align-top">
                <td className="num py-2.5 font-mono text-[13px] font-semibold text-ink-2">{hh(h)}</td>
                <td className="py-2">
                  <span className="num inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-[12px] font-semibold" style={{ background: bg, color: fg }}>
                    <span className="h-1.5 w-1.5 rounded-sm" style={{ background: fg }} aria-hidden />{w.toFixed(1)}°
                  </span>
                </td>
                {cols.map((c, i) => <td key={c.title} data-col={i} className={`p-0 ${hide(i as 0 | 1)}`}>{c.cell(h)}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
