import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { AlertTriangle, ArrowUp, Coffee, HardHat } from 'lucide-react'
import type { AcclimatizationTrack, CompileResponse, ScheduleBlock } from '../types'
import { EFFORT, heatTone, hh } from '../ui'

type Mode = 'base' | 'opt'

function Temp({ c }: { c: number }) {
  return (
    <span className="num inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink-2">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: heatTone(c) }} aria-hidden />ISBB {c.toFixed(1)}°C
    </span>
  )
}

function Row({ block, mode, movedFrom }: { block: ScheduleBlock; mode: Mode; movedFrom?: number }) {
  const rest = block.task_id === null
  const breach = mode === 'base' && block.is_breach
  const peak = block.est_wbgt_c >= 29
  return (
    <li data-hour={block.hour} data-from={movedFrom ?? ''}
      className={`grid grid-cols-[52px_1fr] gap-3 rounded-xl px-3 py-3 sm:grid-cols-[60px_1fr] ${breach ? 'bg-red-50 ring-1 ring-red-200' : rest ? 'bg-sky-50/70' : 'bg-white'}`}>
      <span className="pt-0.5 font-mono text-[13px] font-semibold text-ink-2 num">{hh(block.hour)}</span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <div className="min-w-0">
            {rest ? (
              <p className="flex items-center gap-1.5 text-[14px] font-semibold text-shade">
                <Coffee className="h-4 w-4" aria-hidden />
                {mode === 'base' ? <span className="font-medium text-muted">Tidak ada tugas</span> : `Istirahat / Teduh${peak ? ' — Puncak Panas' : ''}`}
              </p>
            ) : (
              <p className="text-[14px] font-semibold leading-snug">{block.task_name}</p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {!rest && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                  <span className={`h-1.5 w-1.5 rounded-full ${EFFORT[block.intensity as keyof typeof EFFORT]?.dot ?? 'bg-line'}`} aria-hidden />
                  {EFFORT[block.intensity as keyof typeof EFFORT]?.label}
                </span>
              )}
              {breach && (
                <span className="inline-flex items-center gap-1 rounded-full bg-breach px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  <AlertTriangle className="h-3 w-3" aria-hidden /> Lewat Batas Aman
                </span>
              )}
              {movedFrom !== undefined && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                  <ArrowUp className="h-3 w-3" aria-hidden /> Digeser lebih pagi · dari {hh(movedFrom)}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
            {!rest && (
              <span className={`num whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${breach ? 'bg-white text-breach ring-1 ring-red-200' : mode === 'base' ? 'bg-paper text-ink-2' : 'bg-emerald-50 text-emerald-800'}`}>
                {block.rest_minutes > 0 ? `${block.work_minutes} mnt kerja · ${block.rest_minutes} mnt teduh` : `${block.work_minutes} mnt kerja${breach ? ' · tanpa jeda' : ''}`}
              </span>
            )}
            <Temp c={block.est_wbgt_c} />
          </div>
        </div>
      </div>
    </li>
  )
}

function Column({ title, sub, mode, data }: { title: string; sub: string; mode: Mode; data: CompileResponse }) {
  const blocks = (mode === 'base' ? data.baseline_schedule : data.optimized_schedule).blocks
  // First hour each task held in the original plan, so moved blocks can say where they came from.
  const origin = new Map<string, number>()
  for (const b of data.baseline_schedule.blocks) if (b.task_id && !origin.has(b.task_id)) origin.set(b.task_id, b.hour)
  return (
    <div className="min-w-0" data-col={mode}>
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h3 className="text-[15px] font-bold">{title}</h3>
        <span className={`text-xs font-semibold ${mode === 'base' && data.baseline_schedule.breach_hours ? 'text-breach' : 'text-safe'}`}>{sub}</span>
      </div>
      <ol className="space-y-1.5">
        {blocks.map((b) => {
          const from = b.task_id ? origin.get(b.task_id) : undefined
          return <Row key={b.hour} block={b} mode={mode} movedFrom={mode === 'opt' && from !== undefined && from > b.hour ? from : undefined} />
        })}
      </ol>
    </div>
  )
}

export function TrackB({ t }: { t: AcclimatizationTrack }) {
  return (
    <section className="card border-l-4 !border-l-amber p-4 sm:p-6" aria-labelledby="trackb-h">
      <p className="eyebrow">Tim Pekerja {t.worker_type === 'new_hire' ? 'Baru' : 'Kembali'} · Hari {t.day_number} · {t.cap_pct}%</p>
      <h3 id="trackb-h" className="mt-1 text-lg font-bold tracking-tight">
        {t.count} orang: {t.active_work_hours.toLocaleString('id-ID', { maximumFractionDigits: 2 })} jam tugas asli, {t.shade_rest_hours.toLocaleString('id-ID', { maximumFractionDigits: 2 })} jam teduh & minum
      </h3>
      <p className="mt-1 text-xs text-muted">{t.guideline_source}</p>
      <ol className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {t.blocks.map((b) => (
          <li key={b.hour} className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] ${b.mode === 'real_task' ? 'bg-amber-50 text-amber-950' : 'bg-sky-50/70 text-sky-900'}`}>
            {b.mode === 'real_task' ? <HardHat className="h-4 w-4 shrink-0" aria-hidden /> : <Coffee className="h-4 w-4 shrink-0" aria-hidden />}
            <span className="font-mono text-xs font-semibold num">{hh(b.hour)}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{b.mode === 'real_task' ? `${b.activity} · ${b.work_minutes} mnt` : 'Teduh & Minum'}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function ShiftCompare({ data }: { data: CompileResponse }) {
  const [side, setSide] = useState<Mode>('opt')
  const root = useRef<HTMLDivElement>(null)

  // Moved blocks glide up from their original hour slot into the cooler morning, once per result.
  useLayoutEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      const rows = gsap.utils.toArray<HTMLElement>('[data-col="opt"] li[data-from]:not([data-from=""])')
      rows.forEach((el, i) => {
        const shift = (Number(el.dataset.from) - Number(el.dataset.hour)) * (el.offsetHeight + 6)
        gsap.from(el, { y: shift, opacity: 0.35, duration: 0.9, delay: 0.15 + i * 0.07, ease: 'power3.out', clearProps: 'transform,opacity' })
      })
    }, root)
    return () => ctx.revert()
  }, [data, side])

  const b = data.baseline_schedule
  return (
    <div ref={root}>
      <div role="tablist" aria-label="Pilih jadwal" className="mb-3 grid grid-cols-2 rounded-xl bg-paper p-1 lg:hidden">
        {(['base', 'opt'] as Mode[]).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={side === m} onClick={() => setSide(m)}
            className={`min-h-10 rounded-lg text-sm font-semibold ${side === m ? 'bg-white shadow-sm' : 'text-muted'}`}>
            {m === 'base' ? 'Jadwal Awal' : 'Jadwal Teduh'}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className={side === 'base' ? '' : 'hidden lg:block'}>
          <Column mode="base" data={data} title="Jadwal Awal" sub={b.breach_hours ? `${b.breach_hours} jam lewat batas` : 'Tidak ada pelanggaran'} />
        </div>
        <div className={side === 'opt' ? '' : 'hidden lg:block'}>
          <Column mode="opt" data={data} title="Jadwal Teduh" sub={`${data.optimized_schedule.remaining_breaches} jam lewat batas`} />
        </div>
      </div>
    </div>
  )
}
