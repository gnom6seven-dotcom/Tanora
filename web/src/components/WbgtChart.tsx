import { Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { HourlyWeather } from '../types'
import { DISCLAIMER, WBGT_LABEL } from '../types'

const REF_LINES = [
  { y: 27.5, label: '27.5 — heavy max 75% work' },
  { y: 29.0, label: '29.0 — heavy max 50%' },
  { y: 30.5, label: '30.5 — heavy max 25%' },
]

export default function WbgtChart({ data }: { data: HourlyWeather[] }) {
  const rows = data.map((d) => ({ ...d, label: `${String(d.hour).padStart(2, '0')}:00` }))
  const vals = data.flatMap((d) => [d.air_temp_c, d.est_wbgt_c])
  const lo = Math.floor(Math.min(26, ...vals) - 1)
  const hi = Math.ceil(Math.max(31.5, ...vals) + 0.5)
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4" aria-label="Heat chart">
      <h2 className="text-sm font-semibold text-slate-ink">Air Temp vs. {WBGT_LABEL}</h2>
      <p className="mt-0.5 text-xs text-slate-500">Lines show the Permenaker No. 5/2018 NAB limits for heavy work.</p>
      <div className="mt-3" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} />
            <YAxis domain={[lo, hi]} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} unit="°" />
            <Tooltip
              formatter={(v, name) => [`${Number(v).toFixed(1)} °C`, name]}
              contentStyle={{ fontSize: 12, fontVariantNumeric: 'tabular-nums', borderRadius: 6 }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {REF_LINES.map((r) => (
              <ReferenceLine key={r.y} y={r.y} stroke="#DC2626" strokeOpacity={0.55} strokeDasharray="2 3"
                label={{ value: r.label, position: 'insideTopRight', fontSize: 10, fill: '#B91C1C' }} />
            ))}
            <Area type="monotone" dataKey="est_wbgt_c" name="Estimated Outdoor WBGT (°C)" stroke="#D97706" strokeWidth={2.5}
              fill="#D97706" fillOpacity={0.18} isAnimationActive={false} />
            <Line type="monotone" dataKey="air_temp_c" name="Air Temp (°C)" stroke="#475569" strokeWidth={2} strokeDasharray="6 4"
              dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-slate-500">{DISCLAIMER}</p>
    </section>
  )
}
