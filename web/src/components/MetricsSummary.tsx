import { AlertTriangle, CalendarClock, ShieldCheck, Timer } from 'lucide-react'
import type { CompileResponse } from '../types'

export default function MetricsSummary({ data }: { data: CompileResponse }) {
  const b = data.baseline_schedule
  const o = data.optimized_schedule
  const la = data.lookahead_tomorrow
  const shortfall = !o.feasible_all_tasks || o.unschedulable_hours.length > 0

  return (
    <section className="space-y-3" aria-label="Results summary">
      {shortfall && (
        <div role="alert" className="rounded-lg border-2 border-breach bg-breach p-4 text-white">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-5 w-5" aria-hidden /> Extreme Heat Shortfall: not all work fits safely today
          </div>
          <ul className="mt-2 space-y-0.5 text-sm num">
            {o.unschedulable_hours.map((u) => (
              <li key={u.task_name}>• {u.task_name} ({u.intensity}): <strong>{u.hours_short} h</strong> cannot be scheduled within Permenaker limits</li>
            ))}
          </ul>
          {la.available && la.recommended_deferral_slots.length > 0 && (
            <div className="mt-3 flex items-start gap-2 rounded-md bg-white/15 p-2 text-sm">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="num">
                Defer to tomorrow ({la.date}): {la.recommended_deferral_slots.join(', ')}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <ShieldCheck className="h-4 w-4 text-safe" aria-hidden /> Permenaker Breaches Removed
          </div>
          <div className="mt-2 flex items-baseline gap-2 num">
            <span className="text-4xl font-bold text-safe">{o.breaches_removed}</span>
            <span className="text-sm text-slate-500">of {b.breach_hours} breach hours</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 num">
            Remaining breaches: <strong className={o.remaining_breaches ? 'text-breach' : 'text-safe'}>{o.remaining_breaches}</strong>
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Timer className="h-4 w-4 text-shade" aria-hidden /> Productive Hours Retained &amp; Mandatory Rest Added
          </div>
          <div className="mt-2 flex items-baseline gap-2 num">
            <span className="text-4xl font-bold text-navy">{o.productive_hours_retained}</span>
            <span className="text-sm text-slate-500">of {b.productive_hours} h</span>
            <span className="ml-auto text-lg font-semibold text-shade">+{o.mandatory_rest_added_hours} h rest</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Relevant for both hourly and <em>borongan</em> (piece-rate) crews: rest is mandatory under Permenaker, so plan output and pay around the retained hours.
          </p>
        </div>
      </div>
    </section>
  )
}
