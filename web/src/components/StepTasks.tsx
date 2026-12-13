import { useState } from 'react'
import { ArrowLeft, ArrowRight, Loader2, Lock, LockOpen, Minus, Plus, RotateCcw, Trash2, UserPlus } from 'lucide-react'
import type { AcclimatizationRequest, Intensity, Task } from '../types'
import { DEFAULT_TASKS } from '../mock'
import { EFFORT, INTENSITIES, hh } from '../ui'

interface Props {
  tasks: Task[]
  shift: { start: number; end: number }
  acclim: AcclimatizationRequest
  loading: boolean
  error: string | null
  onTasks: (t: Task[]) => void
  onAcclim: (a: AcclimatizationRequest) => void
  onBack: () => void
  onRun: () => void
}

// Each job carries its Permenaker workload class, so the foreman picks a job, not a jargon category.
const LIBRARY: { intensity: Intensity; group: string; jobs: string[] }[] = [
  { intensity: 'light', group: 'Teduh / Cek', jobs: ['Cek gambar & mandor', 'Rapih alat (teduh)', 'Cat ringan'] },
  { intensity: 'moderate', group: 'Gerak Stabil', jobs: ['Pasang bekisting', 'Pasang bata / plester', 'Potong & ukur kayu', 'Las ringan'] },
  { intensity: 'heavy', group: 'Tenaga Penuh', jobs: ['Pembesian (ikat besi)', 'Angkut material manual', 'Gali parit', 'Aduk semen manual'] },
  { intensity: 'very_heavy', group: 'Ekstrem', jobs: ['Bobok beton manual', 'Gali tanah keras nonstop'] },
]

function EffortPicker({ value, onChange, name }: { value: Intensity; onChange: (v: Intensity) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={`Tingkat tenaga untuk ${name}`} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {INTENSITIES.map((v) => {
        const e = EFFORT[v]
        const on = v === value
        return (
          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onChange(v)}
            className={`press rounded-xl border p-3 text-left ${on ? 'border-ink bg-white shadow-sm ring-1 ring-ink' : 'border-line bg-paper hover:border-ink/30'}`}>
            <span className="flex items-center gap-2 text-sm font-bold"><span className={`h-2.5 w-2.5 rounded-full ${e.dot}`} aria-hidden />{e.label}</span>
            <span className="mt-1 block text-xs leading-snug text-muted">{e.cue}</span>
          </button>
        )
      })}
    </div>
  )
}

function Pills<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div>
      <p className="text-xs font-semibold text-ink-2">{label}</p>
      <div role="radiogroup" aria-label={label} className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)}
            className={`press min-h-10 rounded-full border px-3.5 text-[13px] font-semibold ${v === value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2 hover:border-ink/40'}`}>
            {l}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function StepTasks({ tasks, shift, acclim, loading, error, onTasks, onAcclim, onBack, onRun }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const total = tasks.reduce((s, t) => s + t.hours, 0)
  const span = shift.end - shift.start
  const starts = Array.from({ length: span }, (_, i) => shift.start + i)
  const update = (id: string, patch: Partial<Task>) => onTasks(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const add = (name: string, intensity: Intensity) => {
    const id = `t${Date.now()}`
    onTasks([...tasks, { id, name, intensity, hours: 1, movable: true, original_start: shift.start }])
    setEditing(id)
  }
  const caps = acclim.worker_type === 'new_hire' ? [20, 40, 60, 80, 100] : [50, 60, 80, 100]

  return (
    <div className="space-y-5">
      <header data-enter>
        <p className="eyebrow">Langkah 2 dari 4</p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Pekerjaan apa saja hari ini?</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
          Sudah terisi 4 pekerjaan contoh (7 jam). Langsung lanjut, atau ketuk pekerjaan di bawah untuk menambah. Tingkat tenaga sudah terisi otomatis.
        </p>
      </header>

      <section className="card p-4 sm:p-6" aria-labelledby="lib-h">
        <h2 id="lib-h" className="text-lg font-bold tracking-tight">Tambah pekerjaan</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {LIBRARY.map((g) => (
            <div key={g.intensity}>
              <p className="flex items-center gap-2 text-xs font-semibold text-ink-2">
                <span className={`h-2 w-2 rounded-full ${EFFORT[g.intensity].dot}`} aria-hidden />
                {EFFORT[g.intensity].label} <span className="font-normal text-muted">· {g.group}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {g.jobs.map((j) => (
                  <button key={j} type="button" onClick={() => add(j, g.intensity)}
                    className="press flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 text-[13px] font-medium text-ink-2 hover:border-ink/40 hover:bg-white">
                    <Plus className="h-3.5 w-3.5 text-muted" aria-hidden /> {j}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-4 sm:p-6" aria-labelledby="list-h">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="list-h" className="text-lg font-bold tracking-tight">Daftar pekerjaan</h2>
          <span className={`num text-sm ${total > span ? 'font-semibold text-breach' : 'text-muted'}`}>{total} jam dari {span} jam shift</span>
          <button type="button" onClick={() => { onTasks(DEFAULT_TASKS); setEditing(null) }}
            className="ml-auto flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Kembalikan contoh
          </button>
        </div>

        <ul className="mt-3 divide-y divide-line">
          {tasks.map((t) => {
            const e = EFFORT[t.intensity]
            return (
              <li key={t.id} className="relative py-3.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
                  <div className="min-w-0 flex-[1_1_220px] pr-10 sm:pr-0">
                    <input value={t.name} aria-label="Nama pekerjaan" onChange={(ev) => update(t.id, { name: ev.target.value })}
                      className="w-full truncate rounded-md bg-transparent px-1 py-0.5 -ml-1 text-[15px] font-semibold hover:bg-paper focus:bg-paper focus:outline-none" />
                    <button type="button" onClick={() => setEditing(editing === t.id ? null : t.id)} aria-expanded={editing === t.id}
                      className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${e.pill}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${e.dot}`} aria-hidden />{e.label}
                      <span className="font-normal opacity-70">· ubah</span>
                    </button>
                  </div>

                  <div className="flex items-center rounded-full border border-line bg-paper" role="group" aria-label={`Durasi ${t.name}`}>
                    <button type="button" aria-label="Kurangi 1 jam" disabled={t.hours <= 1} onClick={() => update(t.id, { hours: t.hours - 1 })}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-white disabled:opacity-30"><Minus className="h-4 w-4" aria-hidden /></button>
                    <span className="num w-14 text-center text-sm font-bold">{t.hours} jam</span>
                    <button type="button" aria-label="Tambah 1 jam" disabled={t.hours >= span} onClick={() => update(t.id, { hours: t.hours + 1 })}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-white disabled:opacity-30"><Plus className="h-4 w-4" aria-hidden /></button>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-muted">
                    Jam biasa mulai
                    <select value={t.original_start} onChange={(ev) => update(t.id, { original_start: Number(ev.target.value) })}
                      className="num h-10 rounded-lg border border-line bg-paper px-2 font-mono text-sm text-ink">
                      {starts.map((h) => <option key={h} value={h}>{hh(h)}</option>)}
                    </select>
                  </label>

                  <button type="button" onClick={() => update(t.id, { movable: !t.movable })} aria-pressed={!t.movable}
                    title="Kunci jika jadwal tidak bisa digeser, mis. cor ready-mix"
                    className={`press flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${t.movable ? 'border-line text-ink-2 hover:border-ink/40' : 'border-ink bg-ink text-white'}`}>
                    {t.movable ? <LockOpen className="h-3.5 w-3.5" aria-hidden /> : <Lock className="h-3.5 w-3.5" aria-hidden />}
                    {t.movable ? 'Bisa digeser' : 'Jam tetap'}
                  </button>

                  <button type="button" aria-label={`Hapus ${t.name}`} onClick={() => onTasks(tasks.filter((x) => x.id !== t.id))}
                    className="absolute right-0 top-3 flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-red-50 hover:text-breach sm:static">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {editing === t.id && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs text-muted">Seberapa berat pekerjaan ini?</p>
                    <EffortPicker name={t.name} value={t.intensity} onChange={(v) => update(t.id, { intensity: v })} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {tasks.length === 0 && <p className="py-6 text-center text-sm text-muted">Belum ada pekerjaan. Ketuk salah satu pekerjaan di atas.</p>}
        <p className="mt-2 text-xs text-muted">Kunci <Lock className="inline h-3 w-3" aria-label="" /> pekerjaan yang jamnya tidak bisa digeser, mis. cor ready-mix.</p>
      </section>

      <section className={`card overflow-hidden ${acclim.enabled ? 'ring-1 ring-amber/50' : ''}`} aria-labelledby="acc-h">
        <label className="flex cursor-pointer items-start gap-3 p-4 sm:p-6">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-heat"><UserPlus className="h-4.5 w-4.5" aria-hidden /></span>
          <span className="flex-1">
            <span id="acc-h" className="block text-[15px] font-bold">Pekerja Baru / Baru Kembali Kerja</span>
            <span className="mt-0.5 block text-sm text-muted">Ada pekerja baru (Hari 1–4) atau baru masuk lagi setelah libur ≥1 minggu?</span>
          </span>
          <input type="checkbox" className="peer sr-only" checked={acclim.enabled} onChange={(e) => onAcclim({ ...acclim, enabled: e.target.checked })} />
          <span aria-hidden className="relative mt-1 h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-shade after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
        </label>
        {acclim.enabled && (
          <div className="space-y-4 border-t border-line bg-paper/60 p-4 sm:p-6">
            <Pills label="Jenis pekerja" value={acclim.worker_type}
              options={[['new_hire', 'Pekerja baru'], ['returning', 'Baru kembali kerja']]}
              onChange={(v) => onAcclim({ ...acclim, worker_type: v, day_number: Math.min(acclim.day_number, v === 'new_hire' ? 5 : 4) })} />
            <Pills label="Hari ke-" value={acclim.day_number}
              options={caps.map((c, i) => [i + 1, `Hari ${i + 1} · ${c}% durasi`] as [number, string])}
              onChange={(v) => onAcclim({ ...acclim, day_number: v })} />
            <div className="flex flex-wrap items-end gap-5">
              <div>
                <p className="text-xs font-semibold text-ink-2">Jumlah orang</p>
                <div className="mt-1.5 flex items-center rounded-full border border-line bg-white">
                  <button type="button" aria-label="Kurangi orang" disabled={acclim.count <= 1} onClick={() => onAcclim({ ...acclim, count: acclim.count - 1 })}
                    className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30"><Minus className="h-4 w-4" aria-hidden /></button>
                  <span className="num w-16 text-center text-sm font-bold">{acclim.count} orang</span>
                  <button type="button" aria-label="Tambah orang" onClick={() => onAcclim({ ...acclim, count: Math.min(200, acclim.count + 1) })}
                    className="flex h-10 w-10 items-center justify-center rounded-full"><Plus className="h-4 w-4" aria-hidden /></button>
                </div>
              </div>
              <label className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-ink-2">Ikut pekerjaan</span>
                <select value={acclim.assigned_task_name}
                  onChange={(e) => { const t = tasks.find((x) => x.name === e.target.value); if (t) onAcclim({ ...acclim, assigned_task_name: t.name, assigned_task_intensity: t.intensity }) }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-line bg-white px-2.5 text-sm">
                  {tasks.map((t) => <option key={t.id} value={t.name}>{t.name} ({EFFORT[t.intensity].label})</option>)}
                </select>
              </label>
            </div>
            <p className="border-l-2 border-amber pl-3 text-[13px] leading-relaxed text-ink-2">
              Sesuai panduan OSHA/NIOSH, pekerja baru tetap mengerjakan tugas aslinya dengan durasi dibatasi lalu lanjut Teduh/Istirahat — bukan dipindah ke kerja ringan.
            </p>
          </div>
        )}
      </section>

      {error && (
        <p className="rounded-xl border border-breach/30 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          <strong>Jadwal belum bisa disusun:</strong> {error}. Cek apakah jam pekerjaan saling tumpang tindih atau melewati jam shift.
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <button type="button" onClick={onBack} className="press flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-ink-2 hover:bg-white">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Lokasi & Tanggal
        </button>
        <button type="button" onClick={onRun} disabled={loading || tasks.length === 0}
          className="press flex min-h-13 items-center justify-center gap-2 rounded-xl bg-ink px-6 text-base font-semibold text-white hover:bg-ink-2 disabled:opacity-50">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : null}
          {loading ? 'Menyusun jadwal…' : 'Susun Jadwal Teduh'} {!loading && <ArrowRight className="h-5 w-5" aria-hidden />}
        </button>
      </div>
    </div>
  )
}
