import { useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarDays, MapPin, Radio } from 'lucide-react'
import ShiftCompare from './ShiftCompare'
import WbgtChart from './WbgtChart'
import type { CompileResponse } from '../types'
import { WBGT_LABEL_ID } from '../types'
import { dateLong } from '../ui'

const jam = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: n % 1 ? 1 : 0 })

export default function StepResults({ data, fellBack, onBack, onNext }: { data: CompileResponse; fellBack: boolean; onBack: () => void; onNext: () => void }) {
  const [view, setView] = useState<'compare' | 'chart'>('compare')
  const b = data.baseline_schedule
  const o = data.optimized_schedule
  const la = data.lookahead_tomorrow
  const short = o.unschedulable_hours.filter((u) => u.hours_short > 0)
  const kpi = 'rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6'

  return (
    <div className="space-y-5">
      <header data-enter>
        <p className="eyebrow">Langkah 3 dari 4</p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Jadwal Teduh siap</h1>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" aria-hidden />{data.meta.site_name}</span>
          <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" aria-hidden />{dateLong(data.meta.date)}</span>
          <span className="flex items-center gap-1.5"><Radio className="h-3.5 w-3.5" aria-hidden />{data.meta.data_source}</span>
        </p>
        {fellBack && <p className="mt-2 text-[13px] text-amber-800" role="status">Mesin tidak merespons — hasil ini dari Preview Mock offline. Angka bisa berbeda dari mesin asli.</p>}
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className={kpi} aria-labelledby="m1">
          <p id="m1" className="eyebrow">Keamanan · Permenaker 5/2018</p>
          <p className="num mt-3 flex items-baseline gap-2 text-[40px] font-bold leading-none tracking-tight">
            <span className={b.breach_hours ? 'text-breach' : ''}>{b.breach_hours}</span>
            <span className="text-2xl font-medium text-muted" aria-label="menjadi">→</span>
            <span className="text-safe">{o.remaining_breaches}</span>
            <span className="text-base font-semibold text-ink-2">jam lewat batas</span>
          </p>
          <p className="num mt-3 text-sm font-semibold text-safe">{o.breaches_removed} pelanggaran NAB dihapus</p>
        </section>
        <section className={kpi} aria-labelledby="m2">
          <p id="m2" className="eyebrow">Output &amp; jeda panas</p>
          <p className="num mt-3 flex flex-wrap items-baseline gap-x-2 text-[40px] font-bold leading-none tracking-tight">
            {jam(o.productive_hours_retained)} jam<span className="text-base font-semibold text-ink-2">kerja aman</span>
          </p>
          <p className="num mt-3 text-sm"><strong className="text-shade">+{jam(o.mandatory_rest_added_hours)} jam jeda teduh wajib</strong> <span className="text-muted">· berlaku untuk harian &amp; borongan</span></p>
        </section>
      </div>

      {!o.feasible_all_tasks && short.length > 0 && (
        <section role="alert" className="rounded-2xl border border-red-200 bg-red-50/60 px-5 py-4 text-sm text-red-950 sm:px-6">
          <p className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4 shrink-0 text-breach" aria-hidden />Panas terlalu tinggi untuk menyelesaikan semua kerja berat hari ini.</p>
          <p className="num mt-1.5">
            {short.map((u) => `${u.task_name}: kurang ${jam(u.hours_short)} jam`).join(' · ')}
            {la.available && (la.recommended_deferral_slots.length > 0
              ? <> — tunda ke besok ({dateLong(la.date)}): <strong>{la.recommended_deferral_slots.join(', ')}</strong></>
              : <> — besok juga diperkirakan panas; cek lagi besok pagi.</>)}
          </p>
        </section>
      )}

      <section className="card p-4 sm:p-6" aria-label="Jadwal dan grafik panas">
        <div role="tablist" aria-label="Tampilan" className="mb-4 inline-grid grid-cols-2 rounded-xl bg-paper p-1">
          {([['compare', 'Perbandingan Jadwal'], ['chart', 'Grafik Panas (ISBB vs Suhu)']] as const).map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`min-h-10 rounded-lg px-3 text-[13px] font-semibold sm:px-4 sm:text-sm ${view === v ? 'bg-white shadow-sm' : 'text-muted hover:text-ink'}`}>
              {l}
            </button>
          ))}
        </div>
        {view === 'compare' ? <ShiftCompare data={data} /> : <WbgtChart data={data.hourly_weather} />}
        <p className="mt-4 text-[11px] text-muted">Angka panas: {WBGT_LABEL_ID} — perkiraan, bukan hasil alat ukur. {data.meta.disclaimer}</p>
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <button type="button" onClick={onBack} className="press flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-ink-2 hover:bg-white">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Ubah Pekerjaan
        </button>
        <button type="button" onClick={onNext}
          className="press flex min-h-13 items-center justify-center gap-2 rounded-xl bg-ink px-6 text-base font-semibold text-white hover:bg-ink-2">
          Buat Kartu WhatsApp <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
