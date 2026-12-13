import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Lock, Minus, Plus, SlidersHorizontal, UserPlus, X } from 'lucide-react'
import type { AcclimatizationRequest, Intensity, Task } from '../types'
import { DEFAULT_TASKS } from '../mock'
import { EFFORT, INTENSITIES, hh, taskLabel } from '../ui'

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

// One-tap project packs. Same shape as SPEC.md's demo list (2h heavy @11, 2h heavy @13, 2h moderate @9, 1h light @7) so comparisons stay fair.
const pack = (names: [string, string, string, string]): Task[] =>
  DEFAULT_TASKS.map((t, i) => ({ ...t, name: names[i] }))
const PAKET: { label: string; tasks: Task[] }[] = [
  { label: 'Struktur & Drainase', tasks: DEFAULT_TASKS },
  { label: 'Pasang Bata & Plester', tasks: pack(['Aduk Semen Manual', 'Angkut Bata', 'Pasang Bata', 'Cek & Rapih Alat']) },
  { label: 'Galian & Jalan', tasks: pack(['Gali Parit', 'Angkut Tanah', 'Pemadatan / Bekisting', 'Rapih Alat']) },
]

// Each job carries its Permenaker workload class, so the foreman picks a job, not a jargon category.
const LIBRARY: { intensity: Intensity; cue: string; jobs: string[] }[] = [
  { intensity: 'light', cue: 'bisa ngobrol santai', jobs: ['Cek gambar & mandor', 'Rapih alat (teduh)', 'Cat ringan'] },
  { intensity: 'moderate', cue: 'gerak stabil', jobs: ['Pasang bekisting', 'Pasang bata / plester', 'Potong & ukur kayu', 'Las ringan'] },
  { intensity: 'heavy', cue: 'angkat beban / tenaga penuh', jobs: ['Pembesian (ikat besi)', 'Angkut material manual', 'Gali parit', 'Aduk semen manual'] },
  { intensity: 'very_heavy', cue: 'maksimal terus-menerus', jobs: ['Bobok beton manual', 'Gali tanah keras nonstop'] },
]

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
  const [adding, setAdding] = useState(false)
  const total = tasks.reduce((s, t) => s + t.hours, 0)
  const span = shift.end - shift.start
  const starts = Array.from({ length: span }, (_, i) => shift.start + i)
  const update = (id: string, patch: Partial<Task>) => onTasks(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const add = (name: string, intensity: Intensity) => {
    onTasks([...tasks, { id: `t${Date.now()}`, name, intensity, hours: 1, movable: true, original_start: shift.start }])
    setAdding(false)
  }
  const sameNames = (a: Task[]) => a.length === tasks.length && a.every((t, i) => t.name === tasks[i]?.name)
  const caps = acclim.worker_type === 'new_hire' ? [20, 40, 60, 80, 100] : [50, 60, 80, 100]
  const assigned = tasks.find((x) => x.name === acclim.assigned_task_name) ?? tasks[0]
  const chip = (on: boolean) => `press min-h-10 rounded-full border px-3.5 text-[13px] font-semibold ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2 hover:border-ink/40'}`

  return (
    <div className="space-y-5">
      <header data-enter>
        <p className="eyebrow">Langkah 2 dari 4</p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Pekerjaan apa saja hari ini?</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">Pilih paket proyek. Semua sudah terisi — langsung susun, atau ubah durasinya.</p>
      </header>

      <section aria-labelledby="pak-h">
        <h2 id="pak-h" className="eyebrow mb-2">Paket proyek</h2>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="pak-h">
          {PAKET.map((p) => {
            const on = sameNames(p.tasks)
            return (
              <button key={p.label} type="button" role="radio" aria-checked={on} onClick={() => { onTasks(p.tasks); setEditing(null) }}
                className={`press rounded-2xl border p-4 text-left ${on ? 'border-ink bg-white ring-1 ring-ink' : 'border-line bg-white/60 hover:border-ink/40 hover:bg-white'}`}>
                <span className="flex items-center justify-between gap-2 text-[15px] font-bold">{p.label}{on && <Check className="h-4 w-4" aria-hidden />}</span>
                <span className="mt-1 block truncate text-xs text-muted">{p.tasks.map((t) => taskLabel(t.name, 'rest')).join(' · ')}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="card p-4 sm:p-6" aria-labelledby="list-h">
        <div className="flex items-baseline gap-3">
          <h2 id="list-h" className="text-lg font-bold tracking-tight">Daftar pekerjaan</h2>
          <span className={`num text-sm ${total > span ? 'font-semibold text-breach' : 'text-muted'}`}>{total} / {span} jam</span>
        </div>

        <ul className="mt-2 divide-y divide-line">
          {tasks.map((t) => {
            const e = EFFORT[t.intensity]
            const open = editing === t.id
            return (
              <li key={t.id} className="py-2.5">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${e.dot}`} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{t.name}</span>
                    <span className="text-xs text-muted">{e.label}{!t.movable && ` · jam tetap ${hh(t.original_start)}`}</span>
                  </span>
                  <div className="flex items-center" role="group" aria-label={`Durasi ${t.name}`}>
                    <button type="button" aria-label="Kurangi 1 jam" disabled={t.hours <= 1} onClick={() => update(t.id, { hours: t.hours - 1 })}
                      className="flex h-10 w-9 items-center justify-center rounded-full text-ink-2 hover:bg-paper disabled:opacity-30"><Minus className="h-4 w-4" aria-hidden /></button>
                    <span className="num w-11 text-center text-sm font-bold">{t.hours} jam</span>
                    <button type="button" aria-label="Tambah 1 jam" disabled={t.hours >= span} onClick={() => update(t.id, { hours: t.hours + 1 })}
                      className="flex h-10 w-9 items-center justify-center rounded-full text-ink-2 hover:bg-paper disabled:opacity-30"><Plus className="h-4 w-4" aria-hidden /></button>
                  </div>
                  <button type="button" onClick={() => setEditing(open ? null : t.id)} aria-expanded={open} aria-label={`Atur ${t.name}`}
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${open ? 'bg-ink text-white' : 'text-muted hover:bg-paper hover:text-ink'}`}>
                    <SlidersHorizontal className="h-4 w-4" aria-hidden />
                  </button>
                  <button type="button" aria-label={`Hapus ${t.name}`} onClick={() => onTasks(tasks.filter((x) => x.id !== t.id))}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-red-50 hover:text-breach">
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {open && (
                  <div className="ml-[18px] mt-2 space-y-3 rounded-xl bg-paper/70 p-3">
                    <input value={t.name} aria-label="Nama pekerjaan" onChange={(ev) => update(t.id, { name: ev.target.value })}
                      className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm font-semibold focus:border-ink/40 focus:outline-none" />
                    <Pills label="Tingkat tenaga" value={t.intensity} options={INTENSITIES.map((v) => [v, EFFORT[v].label] as [Intensity, string])}
                      onChange={(v) => update(t.id, { intensity: v })} />
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-2 text-xs font-semibold text-ink-2">
                        Jam biasa mulai
                        <select value={t.original_start} onChange={(ev) => update(t.id, { original_start: Number(ev.target.value) })}
                          className="num h-10 rounded-lg border border-line bg-white px-2 font-mono text-sm text-ink">
                          {starts.map((h) => <option key={h} value={h}>{hh(h)}</option>)}
                        </select>
                      </label>
                      <button type="button" onClick={() => update(t.id, { movable: !t.movable })} aria-pressed={!t.movable}
                        className={`${chip(!t.movable)} flex items-center gap-1.5`}>
                        <Lock className="h-3.5 w-3.5" aria-hidden /> Kunci jam tetap
                      </button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {tasks.length === 0 && <p className="py-6 text-center text-sm text-muted">Belum ada pekerjaan. Pilih paket di atas atau tambah pekerjaan.</p>}

        {adding ? (
          <div className="mt-3 rounded-2xl border border-line bg-paper/60 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Tambah pekerjaan</p>
              <button type="button" onClick={() => setAdding(false)} aria-label="Tutup" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-white"><X className="h-4 w-4" aria-hidden /></button>
            </div>
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              {LIBRARY.map((g) => (
                <div key={g.intensity}>
                  <p className="flex items-center gap-2 text-xs font-semibold text-ink-2">
                    <span className={`h-2 w-2 rounded-full ${EFFORT[g.intensity].dot}`} aria-hidden />
                    {EFFORT[g.intensity].label} <span className="font-normal text-muted">— {g.cue}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {g.jobs.map((j) => (
                      <button key={j} type="button" onClick={() => add(j, g.intensity)}
                        className="press min-h-10 rounded-full border border-line bg-white px-3.5 text-[13px] font-medium text-ink-2 hover:border-ink/40">{j}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)}
            className="mt-2 flex min-h-11 items-center gap-2 rounded-xl px-1 text-sm font-semibold text-ink-2 hover:text-ink">
            <Plus className="h-4 w-4" aria-hidden /> Tambah Pekerjaan
          </button>
        )}
      </section>

      <section className={`card overflow-hidden ${acclim.enabled ? 'ring-1 ring-amber/50' : ''}`} aria-labelledby="acc-h">
        <label className="flex cursor-pointer items-center gap-3 p-4 sm:px-6">
          <UserPlus className="h-5 w-5 shrink-0 text-heat" aria-hidden />
          <span id="acc-h" className="flex-1 text-[15px] font-semibold leading-snug">Ada pekerja baru (Hari 1–4) atau baru masuk setelah libur ≥1 minggu?</span>
          <input type="checkbox" className="peer sr-only" checked={acclim.enabled} onChange={(e) => onAcclim({ ...acclim, enabled: e.target.checked })} />
          <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-shade after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
        </label>
        {acclim.enabled && (
          <div className="space-y-4 border-t border-line bg-paper/60 p-4 sm:px-6">
            <p className="num text-sm font-bold">
              {acclim.count} {acclim.worker_type === 'new_hire' ? 'Pekerja Baru' : 'Pekerja Kembali'} · Hari ke-{acclim.day_number} (Batas {caps[acclim.day_number - 1]}%) · Tugas: {assigned ? taskLabel(assigned.name, 'rest') : '—'}
            </p>
            <Pills label="Jenis pekerja" value={acclim.worker_type}
              options={[['new_hire', 'Pekerja baru'], ['returning', 'Baru kembali kerja']]}
              onChange={(v) => onAcclim({ ...acclim, worker_type: v, day_number: Math.min(acclim.day_number, v === 'new_hire' ? 5 : 4) })} />
            <Pills label="Hari ke-" value={acclim.day_number}
              options={caps.map((c, i) => [i + 1, `${i + 1} · ${c}%`] as [number, string])}
              onChange={(v) => onAcclim({ ...acclim, day_number: v })} />
            <div className="flex flex-wrap items-end gap-5">
              <Pills label="Jumlah orang" value={acclim.count} options={[1, 2, 3, 5, 10].map((n) => [n, `${n} org`] as [number, string])}
                onChange={(v) => onAcclim({ ...acclim, count: v })} />
              {tasks.length > 0 && (
                <Pills label="Ikut pekerjaan" value={assigned.name} options={tasks.map((t) => [t.name, taskLabel(t.name, 'rest')] as [string, string])}
                  onChange={(v) => { const t = tasks.find((x) => x.name === v)!; onAcclim({ ...acclim, assigned_task_name: t.name, assigned_task_intensity: t.intensity }) }} />
              )}
            </div>
            <p className="border-l-2 border-amber pl-3 text-[13px] leading-relaxed text-ink-2">
              Panduan OSHA/NIOSH: tugas asli dengan intensitas normal selama durasi yang dibatasi, lalu Teduh / Istirahat.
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
          Susun Jadwal Teduh <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}
