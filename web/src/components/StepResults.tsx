import { useState } from 'react'
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarClock, ShieldCheck, Timer } from 'lucide-react'
import ShiftCompare, { TrackB } from './ShiftCompare'
import WbgtChart from './WbgtChart'
import { MetaStrip } from './StepLocation'
import type { CompileResponse } from '../types'
import { WBGT_LABEL_ID } from '../types'
import { dateLong } from '../ui'

const jam = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: n % 1 ? 1 : 0 })

export default function StepResults({ data, onBack, onNext }: { data: CompileResponse; onBack: () => void; onNext: () => void }) {
  const [view, setView] = useState<'compare' | 'chart'>('compare')
  const b = data.baseline_schedule
  const o = data.optimized_schedule
  const la = data.lookahead_tomorrow
  const short = o.unschedulable_hours.filter((u) => u.hours_short > 0)

  return (
    <div className="space-y-5">
      <header data-enter>
        <p className="eyebrow">Langkah 3 dari 4</p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Jadwal aman untuk {dateLong(data.meta.date)}</h1>
        <p className="mt-2 text-[15px] text-muted">{data.meta.site_name}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="card p-5 sm:p-6" aria-labelledby="m1">
          <p id="m1" className="flex items-center gap-2 eyebrow"><ShieldCheck className="h-4 w-4 text-safe" aria-hidden />Keamanan Kerja · Permenaker 5/2018</p>
          <p className="num mt-3 flex items-baseline gap-2 text-[40px] font-bold leading-none tracking-tight">
            <span className={b.breach_hours ? 'text-breach' : ''}>{b.breach_hours}</span>
            <ArrowRight className="h-6 w-6 self-center text-muted" aria-label="menjadi" />
            <span className="text-safe">{o.remaining_breaches}</span>
            <span className="text-lg font-semibold text-ink-2">jam bahaya</span>
          </p>
          <p className="num mt-2 text-sm text-muted">{o.breaches_removed} pelanggaran NAB dihapus dari jadwal awal</p>
        </section>
        <section className="card p-5 sm:p-6" aria-labelledby="m2">
          <p id="m2" className="flex items-center gap-2 eyebrow"><Timer className="h-4 w-4 text-shade" aria-hidden />Jam Kerja &amp; Istirahat</p>
          <p className="num mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[40px] font-bold leading-none tracking-tight">
            {jam(o.productive_hours_retained)}<span className="text-lg font-semibold text-ink-2">jam kerja aman</span>
          </p>
          <p className="num mt-2 text-sm"><strong className="text-shade">+{jam(o.mandatory_rest_added_hours)} jam jeda teduh</strong> <span className="text-muted">· Berlaku untuk sistem harian maupun borongan.</span></p>
        </section>
      </div>

      {short.length > 0 && (
        <section role="alert" className="overflow-hidden rounded-2xl bg-breach text-white">
          <div className="p-5 sm:p-6">
            <p className="flex items-center gap-2 text-[15px] font-bold"><AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />Panas hari ini terlalu tinggi untuk menyelesaikan semua pekerjaan berat secara aman.</p>
            <ul className="num mt-3 flex flex-wrap gap-2">
              {short.map((u) => (
                <li key={u.task_name} className="rounded-full bg-white/15 px-3 py-1.5 text-sm"><strong>{u.task_name}</strong>: kurang {jam(u.hours_short)} jam</li>
              ))}
            </ul>
          </div>
          {la.available && (
            <p className="num flex items-start gap-2 bg-black/15 px-5 py-3 text-sm sm:px-6">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {la.recommended_deferral_slots.length > 0
                ? <span>Pindahkan ke besok, {dateLong(la.date)}: <strong>{la.recommended_deferral_slots.join(', ')}</strong></span>
                : <span>Besok ({dateLong(la.date)}) juga diperkirakan panas: belum ada jam yang cukup sejuk untuk kerja berat. Cek lagi besok pagi.</span>}
            </p>
          )}
        </section>
      )}

      <section className="card p-4 sm:p-6" aria-label="Jadwal dan grafik panas">
        <div role="tablist" aria-label="Tampilan" className="mb-5 inline-grid grid-cols-2 rounded-xl bg-paper p-1">
          {([['compare', 'Perbandingan (Awal vs. Teduh)'], ['chart', 'Grafik Panas (ISBB)']] as const).map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`min-h-10 rounded-lg px-3 text-[13px] font-semibold sm:px-4 sm:text-sm ${view === v ? 'bg-white shadow-sm' : 'text-muted hover:text-ink'}`}>
              {l}
            </button>
          ))}
        </div>
        {view === 'compare' ? <ShiftCompare data={data} /> : <WbgtChart data={data.hourly_weather} />}
        <p className="mt-4 text-[11px] text-muted">Angka panas: {WBGT_LABEL_ID} — perkiraan, bukan hasil alat ukur.</p>
      </section>

      {data.acclimatization_track?.enabled && <TrackB t={data.acclimatization_track} />}

      <MetaStrip site={data.meta.site_name} date={data.meta.date} source={data.meta.data_source} model={data.meta.wbgt_model} />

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
