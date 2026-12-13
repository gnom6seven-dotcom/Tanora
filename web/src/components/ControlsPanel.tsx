import { Loader2, Plus, RotateCcw, Shuffle, Trash2, UserPlus } from 'lucide-react'
import type { AcclimatizationRequest, Intensity, Task } from '../types'
import { DEFAULT_TASKS } from '../mock'

interface Props {
  tasks: Task[]
  shiftStart: number
  shiftEnd: number
  acclim: AcclimatizationRequest
  loading: boolean
  onTasks: (t: Task[]) => void
  onAcclim: (a: AcclimatizationRequest) => void
  onRun: () => void
}

const INTENSITIES: Intensity[] = ['light', 'moderate', 'heavy']
const input = 'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm num'

export default function ControlsPanel({ tasks, shiftStart, shiftEnd, acclim, loading, onTasks, onAcclim, onRun }: Props) {
  const hours = Array.from({ length: shiftEnd - shiftStart }, (_, i) => shiftStart + i)
  const total = tasks.reduce((s, t) => s + t.hours, 0)
  const update = (i: number, patch: Partial<Task>) => onTasks(tasks.map((t, j) => (j === i ? { ...t, ...patch } : t)))
  const addTask = () => {
    const n = tasks.length + 1
    onTasks([...tasks, { id: `t${Date.now()}`, name: `Tugas ${n}`, intensity: 'moderate', hours: 1, movable: true, original_start: shiftStart }])
  }

  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4" aria-label="Shift controls">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-ink">
          Tasks <span className="num font-normal text-slate-500">· {total} h total</span>
        </h2>
        <button type="button" onClick={() => onTasks(DEFAULT_TASKS)} className="flex min-h-9 items-center gap-1 text-xs text-slate-500 hover:text-navy">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset 7 h defaults
        </button>
      </div>

      <ul className="space-y-2">
        {tasks.map((t, i) => (
          <li key={t.id} className="grid grid-cols-6 gap-2 rounded-md border border-slate-100 bg-paper p-2 sm:grid-cols-12 sm:items-center">
            <input aria-label="Task name" className={`${input} col-span-6 sm:col-span-4`} value={t.name} onChange={(e) => update(i, { name: e.target.value })} />
            <select aria-label="Intensity" className={`${input} col-span-2 sm:col-span-2`} value={t.intensity}
              onChange={(e) => update(i, { intensity: e.target.value as Intensity })}>
              {INTENSITIES.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
            <label className="col-span-2 flex items-center gap-1 text-xs text-slate-500 sm:col-span-2">
              <input aria-label="Hours" type="number" min={1} max={9} step={1} className={`${input} w-16`} value={t.hours}
                onChange={(e) => update(i, { hours: Math.max(1, Math.round(Number(e.target.value)) || 1) })} /> h
            </label>
            <label className="col-span-2 flex items-center gap-1 text-xs text-slate-500 sm:col-span-2">
              at
              <select aria-label="Original start" className={input} value={t.original_start} onChange={(e) => update(i, { original_start: Number(e.target.value) })}>
                {hours.map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
              </select>
            </label>
            <label className="col-span-4 flex items-center gap-1.5 text-xs text-slate-600 sm:col-span-1">
              <input type="checkbox" checked={t.movable} onChange={(e) => update(i, { movable: e.target.checked })} className="h-4 w-4 accent-safe" />
              Movable
            </label>
            <button type="button" aria-label={`Remove ${t.name}`} onClick={() => onTasks(tasks.filter((_, j) => j !== i))}
              className="col-span-2 flex min-h-9 items-center justify-end text-slate-400 hover:text-breach sm:col-span-1">
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={addTask} className="flex min-h-9 items-center gap-1 text-sm font-medium text-shade hover:underline">
        <Plus className="h-4 w-4" aria-hidden /> Add task
      </button>

      <div className="rounded-md border border-shade/30 bg-sky-50 p-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-ink">
          <input type="checkbox" checked={acclim.enabled} onChange={(e) => onAcclim({ ...acclim, enabled: e.target.checked })} className="h-4 w-4 accent-shade" />
          <UserPlus className="h-4 w-4 text-shade" aria-hidden />
          Mixed-Crew Acclimatization
        </label>
        {acclim.enabled && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Worker type">
              {([['new_hire', 'Pekerja Baru (new hire)'], ['returning', 'Kembali Kerja (returning)']] as const).map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={acclim.worker_type === v} onClick={() => onAcclim({ ...acclim, worker_type: v })}
                  className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${acclim.worker_type === v ? 'border-shade bg-shade text-white' : 'border-slate-300 bg-white text-slate-ink'}`}>
                  {l}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="text-xs font-medium text-slate-600">
                Day
                <select className={`${input} mt-1 w-full`} value={acclim.day_number} onChange={(e) => onAcclim({ ...acclim, day_number: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map((d) => <option key={d} value={d}>Day {d}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600">
                Headcount
                <input type="number" min={1} max={200} className={`${input} mt-1 w-full`} value={acclim.count}
                  onChange={(e) => onAcclim({ ...acclim, count: Math.max(1, Number(e.target.value) || 1) })} />
              </label>
              <label className="col-span-2 text-xs font-medium text-slate-600 sm:col-span-1">
                Assigned real task
                <select className={`${input} mt-1 w-full`} value={acclim.assigned_task_name}
                  onChange={(e) => {
                    const t = tasks.find((x) => x.name === e.target.value)
                    if (t) onAcclim({ ...acclim, assigned_task_name: t.name, assigned_task_intensity: t.intensity })
                  }}>
                  {tasks.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              </label>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              OSHA/NIOSH approach: new or returning workers do their <strong>real assigned task at normal intensity</strong> for a capped share of the
              shift, then move to <strong>Teduh / Istirahat (shade &amp; hydration)</strong>. This is not “light-duty” acclimatization. Lack of acclimatization was a
              recurring factor in the OSHA enforcement series reviewed by Tustin et al. (2018): 38 investigations, 66 heat illnesses.
            </p>
          </div>
        )}
      </div>

      <button type="button" onClick={onRun} disabled={loading || tasks.length === 0}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-amber px-4 text-base font-bold text-navy shadow-sm hover:bg-amber-500 disabled:opacity-60">
        {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Shuffle className="h-5 w-5" aria-hidden />}
        Re-Sequence Shift (Susun Ulang Jadwal)
      </button>
    </section>
  )
}
