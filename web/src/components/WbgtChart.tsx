import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { HourlyWeather } from '../types'
import { DISCLAIMER, WBGT_LABEL, WBGT_LABEL_ID } from '../types'
import { hh } from '../ui'

const REF_LINES = [
  { y: 27.5, label: '27,5°C · batas kerja berat 75%' },
  { y: 29.0, label: '29,0°C · batas kerja berat 50%' },
]

function Tip({ active, payload }: { active?: boolean; payload?: { payload: HourlyWeather }[] }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="num rounded-xl border border-line bg-white px-3 py-2.5 text-xs shadow-lg">
      <p className="font-mono font-semibold">{hh(d.hour)}</p>
      <p className="mt-1 font-semibold text-heat">Estimasi ISBB {d.est_wbgt_c.toFixed(1)}°C</p>
      <p className="text-ink-2">Suhu udara {d.air_temp_c.toFixed(1)}°C</p>
      <p className="mt-1 text-muted">RH {d.rh_pct.toFixed(0)}% · Angin {d.wind_ms.toFixed(1)} m/s · Matahari {d.solar_wm2.toFixed(0)} W/m²</p>
    </div>
  )
}

export default function WbgtChart({ data }: { data: HourlyWeather[] }) {
  const rows = data.map((d) => ({ ...d, label: hh(d.hour) }))
  const vals = data.flatMap((d) => [d.air_temp_c, d.est_wbgt_c])
  const lo = Math.floor(Math.min(25, ...vals) - 1)
  const hi = Math.ceil(Math.max(30, ...vals) + 0.5)
  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-ink-2">
        <span className="flex items-center gap-2"><span className="h-[3px] w-5 rounded bg-heat" aria-hidden />{WBGT_LABEL_ID}</span>
        <span className="flex items-center gap-2"><span className="h-0 w-5 border-t-2 border-dashed border-muted" aria-hidden />Suhu Udara (Aplikasi Cuaca)</span>
      </div>
      <div className="mt-3 h-[260px] sm:h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 10, right: 18, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="wbgtFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#C2410C" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#C2410C" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#E4DED3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6E665A', fontFamily: 'JetBrains Mono Variable, monospace' }} tickLine={false} axisLine={{ stroke: '#E4DED3' }} />
            <YAxis domain={[lo, hi]} tick={{ fontSize: 11, fill: '#6E665A' }} tickLine={false} axisLine={false} unit="°" />
            <Tooltip content={<Tip />} cursor={{ stroke: '#17140F', strokeOpacity: 0.15 }} />
            {REF_LINES.map((r) => (
              <ReferenceLine key={r.y} y={r.y} stroke="#B42318" strokeOpacity={0.5} strokeDasharray="3 4"
                label={{ value: r.label, position: 'insideTopLeft', fontSize: 10, fill: '#B42318', dx: 24 }} />
            ))}
            <Area type="monotone" dataKey="est_wbgt_c" name="Estimasi ISBB" stroke="#C2410C" strokeWidth={2.5} fill="url(#wbgtFill)" dot={{ r: 2.5, fill: '#C2410C' }} isAnimationActive={false} />
            <Line type="monotone" dataKey="air_temp_c" name="Suhu Udara" stroke="#6E665A" strokeWidth={1.75} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 rounded-xl border border-line bg-paper/60 px-4 py-3 text-xs text-ink-2">
        <summary className="cursor-pointer font-semibold">Detail data cuaca &amp; model Liljegren</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="num w-full min-w-[460px] text-left">
            <thead className="text-muted"><tr>{['Jam', 'Suhu', 'RH', 'Angin', 'Matahari', 'Est. ISBB'].map((h) => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.hour} className="border-t border-line">
                  <td className="py-1 pr-3 font-mono">{hh(d.hour)}</td><td className="pr-3">{d.air_temp_c.toFixed(1)}°C</td><td className="pr-3">{d.rh_pct.toFixed(0)}%</td>
                  <td className="pr-3">{d.wind_ms.toFixed(1)} m/s</td><td className="pr-3">{d.solar_wm2.toFixed(0)} W/m²</td><td className="font-semibold">{d.est_wbgt_c.toFixed(1)}°C</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 leading-relaxed text-muted">{WBGT_LABEL}. {DISCLAIMER}</p>
      </details>
    </div>
  )
}
