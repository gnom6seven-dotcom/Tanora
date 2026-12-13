import { AlertOctagon, Coffee, HardHat } from 'lucide-react'
import type { AcclimatizationTrack, CompileResponse, ScheduleBlock } from '../types'
import { hourLabel } from '../types'

const INTENSITY_DOT = { light: 'bg-safe', moderate: 'bg-shade', heavy: 'bg-amber', rest: 'bg-slate-300' } as const

function Row({ hour, block, mode }: { hour: number; block?: ScheduleBlock; mode: 'base' | 'opt' }) {
  if (!block || (mode === 'base' && block.task_id === null)) {
    return (
      <li className="flex items-center gap-3 rounded-md border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-400 num">
        <span className="w-24 shrink-0">{hourLabel(hour)}</span> —
      </li>
    )
  }
  const breach = mode === 'base' && block.is_breach
  return (
    <li className={`rounded-md border px-3 py-2 ${breach ? 'border-breach bg-red-50' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-center gap-3">
        <span className="w-24 shrink-0 text-xs text-slate-500 num">{hourLabel(hour)}</span>
        <span className={`h-2 w-2 shrink-0 rounded-full ${INTENSITY_DOT[block.intensity]}`} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{block.task_name}</span>
        <span className="text-xs text-slate-500 num">{block.est_wbgt_c.toFixed(1)}°</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 pl-27">
        {breach && (
          <span className="inline-flex items-center gap-1 rounded bg-breach px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
            <AlertOctagon className="h-3 w-3" aria-hidden /> PELANGGARAN NAB
          </span>
        )}
        {mode === 'opt' && (
          <span className="rounded-full bg-safe/10 px-2 py-0.5 text-[11px] font-semibold text-safe num">
            {block.work_minutes}m kerja · {block.rest_minutes}m istirahat
          </span>
        )}
        <span className="text-[11px] text-slate-500 num">
          {block.task_id === null ? 'shade & hydration' : `${block.intensity} · max ${block.max_allowed_work_pct}% work`}{mode === 'opt' && block.note ? ` · ${block.note}` : ''}
        </span>
      </div>
    </li>
  )
}

function Column({ title, subtitle, blocks, hours, mode }: { title: string; subtitle: string; blocks: ScheduleBlock[]; hours: number[]; mode: 'base' | 'opt' }) {
  const byHour = new Map(blocks.map((b) => [b.hour, b]))
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-paper p-3">
      <h3 className="text-sm font-bold text-slate-ink">{title}</h3>
      <p className="mb-2 text-xs text-slate-500">{subtitle}</p>
      <ul className="space-y-1.5">{hours.map((h) => <Row key={h} hour={h} block={byHour.get(h)} mode={mode} />)}</ul>
    </div>
  )
}

function TrackB({ t }: { t: AcclimatizationTrack }) {
  return (
    <div className="rounded-lg border border-shade/40 bg-sky-50 p-3">
      <h3 className="text-sm font-bold text-slate-ink">Track B — Pekerja Baru / Kembali Kerja</h3>
      <p className="mb-2 text-xs text-slate-600 num">
        {t.count} × {t.worker_type === 'new_hire' ? 'new hire' : 'returning worker'}, day {t.day_number} · cap {t.cap_pct}% ·{' '}
        {t.active_work_hours} h real task, {t.shade_rest_hours} h shade/rest · {t.guideline_source}
      </p>
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {t.blocks.map((b) => (
          <li key={b.hour} className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs ${b.mode === 'real_task' ? 'border-amber/50 bg-white' : 'border-shade/30 bg-sky-100/60'}`}>
            {b.mode === 'real_task' ? <HardHat className="h-3.5 w-3.5 shrink-0 text-amber" aria-hidden /> : <Coffee className="h-3.5 w-3.5 shrink-0 text-shade" aria-hidden />}
            <span className="w-20 shrink-0 text-slate-500 num">{hourLabel(b.hour)}</span>
            <span className="min-w-0 flex-1 truncate">{b.mode === 'real_task' ? `${b.activity} · ${b.work_minutes}m` : 'Teduh / Istirahat'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function ShiftCompare({ data, shiftStart, shiftEnd }: { data: CompileResponse; shiftStart: number; shiftEnd: number }) {
  const hours = Array.from({ length: shiftEnd - shiftStart }, (_, i) => shiftStart + i)
  return (
    <section className="space-y-3" aria-label="Schedule comparison">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Column title="Original Schedule (Jadwal Awal)" subtitle={`${data.baseline_schedule.breach_hours} hours over the Permenaker NAB`}
          blocks={data.baseline_schedule.blocks} hours={hours} mode="base" />
        <Column title="Re-Sequenced Schedule (Jadwal Teduh)" subtitle="Heavy work moved to cooler hours, with work/rest cycles"
          blocks={data.optimized_schedule.blocks} hours={hours} mode="opt" />
      </div>
      {data.acclimatization_track?.enabled && <TrackB t={data.acclimatization_track} />}
    </section>
  )
}
