import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Check, Copy, Download } from 'lucide-react'
import type { CompileResponse } from '../types'
import { hourLabel } from '../types'

// The exported node uses inline styles, system fonts and inline SVG only, so html-to-image never needs external resources.
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
const C = { navy: '#0F172A', ink: '#1E293B', amber: '#D97706', red: '#DC2626', teal: '#0F766E', sky: '#0284C7', muted: '#64748B', line: '#E2E8F0' }
const KIND = { light: 'Ringan', moderate: 'Sedang', heavy: 'Berat', rest: 'Istirahat' } as const

function buildText(d: CompileResponse): string {
  const o = d.optimized_schedule
  const lines = [
    '*JADWAL KERJA TEDUH*',
    `${d.meta.site_name} — ${d.meta.date}`,
    '',
    ...o.blocks.map((b) => `${hourLabel(b.hour)}  ${b.task_name}: ${b.work_minutes}m kerja · ${b.rest_minutes}m istirahat`),
  ]
  if (o.unschedulable_hours.length) {
    lines.push('', '*Tidak muat hari ini (panas ekstrem):*', ...o.unschedulable_hours.map((u) => `- ${u.task_name}: ${u.hours_short} jam`))
    if (d.lookahead_tomorrow.available) lines.push(`Pindah ke besok (${d.lookahead_tomorrow.date}): ${d.lookahead_tomorrow.recommended_deferral_slots.join(', ')}`)
  }
  const t = d.acclimatization_track
  if (t?.enabled) lines.push('', `*Pekerja baru/kembali (${t.count} org, hari ke-${t.day_number}):* kerja ${t.active_work_hours} jam, sisanya teduh & minum.`)
  lines.push('', 'Istirahat di tempat teduh, minum air tiap istirahat.', '_WBGT perkiraan dari data cuaca Open-Meteo (Liljegren 2008), bukan pengukuran K3 terkalibrasi._')
  return lines.join('\n')
}

export default function WhatsappCard({ data }: { data: CompileResponse }) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const o = data.optimized_schedule
  const t = data.acclimatization_track

  const download = async () => {
    if (!ref.current) return
    setBusy(true)
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, backgroundColor: '#ffffff' })
      const a = document.createElement('a')
      a.href = url
      a.download = `jadwal-teduh-${data.meta.date}.png`
      a.click()
    } catch (e) {
      console.error('PNG export failed', e)
      alert('PNG export failed. Use "Copy WhatsApp Text" instead.')
    } finally {
      setBusy(false)
    }
  }
  const copy = async () => {
    await navigator.clipboard.writeText(buildText(data))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section className="space-y-3" aria-label="WhatsApp card">
      <h2 className="text-sm font-semibold text-slate-ink">Share with the crew (WhatsApp)</h2>
      <div className="max-w-[400px]">
        <div ref={ref} style={{ fontFamily: FONT, background: '#ffffff', color: C.navy, borderRadius: 14, overflow: 'hidden', border: `1px solid ${C.line}`, fontVariantNumeric: 'tabular-nums' }}>
          <div style={{ background: C.navy, color: '#fff', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden>
              <circle cx="12" cy="10" r="4.5" fill={C.amber} />
              <path d="M3 18h18L12 13z" fill={C.teal} />
              <rect x="3" y="18" width="18" height="2" rx="1" fill="#F8FAFC" />
            </svg>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: 0.5 }}>JADWAL KERJA TEDUH</div>
              <div style={{ fontSize: 12, opacity: 0.8 }}>{data.meta.site_name} · {data.meta.date}</div>
            </div>
          </div>
          <div style={{ padding: '10px 16px' }}>
            {o.blocks.map((b) => (
              <div key={b.hour} style={{ padding: '7px 0', borderBottom: `1px solid ${C.line}`, fontSize: 13 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: C.muted, fontSize: 12 }}>{hourLabel(b.hour)} · {KIND[b.intensity]} · {b.est_wbgt_c.toFixed(1)}°C</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.teal, background: '#ECFDF5', borderRadius: 999, padding: '3px 8px', whiteSpace: 'nowrap' }}>
                    {b.work_minutes}m kerja · {b.rest_minutes}m istirahat
                  </span>
                </div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{b.task_name}</div>
              </div>
            ))}
            {o.unschedulable_hours.length > 0 && (
              <div style={{ marginTop: 10, background: '#FEF2F2', border: `1px solid ${C.red}`, borderRadius: 8, padding: '8px 10px', fontSize: 12, color: '#991B1B' }}>
                <div style={{ fontWeight: 700 }}>Tidak muat hari ini (panas ekstrem)</div>
                {o.unschedulable_hours.map((u) => <div key={u.task_name}>{u.task_name}: {u.hours_short} jam</div>)}
                {data.lookahead_tomorrow.available && <div style={{ marginTop: 4 }}>Besok {data.lookahead_tomorrow.date}: {data.lookahead_tomorrow.recommended_deferral_slots.join(', ')}</div>}
              </div>
            )}
            {t?.enabled && (
              <div style={{ marginTop: 10, background: '#F0F9FF', border: `1px solid ${C.sky}`, borderRadius: 8, padding: '8px 10px', fontSize: 12, color: C.ink }}>
                <b>Pekerja baru/kembali</b> ({t.count} org, hari ke-{t.day_number}): kerja {t.active_work_hours} jam, sisanya teduh &amp; minum.
              </div>
            )}
            <div style={{ marginTop: 10, fontSize: 12, color: C.ink }}>Istirahat di tempat teduh, minum air tiap istirahat.</div>
            <div style={{ marginTop: 6, fontSize: 10, color: C.muted, lineHeight: 1.35 }}>
              WBGT perkiraan dari data cuaca Open-Meteo (Liljegren 2008), bukan pengukuran K3 terkalibrasi (Permenaker No. 5/2018 Pasal 62).
            </div>
          </div>
        </div>
      </div>
      <div className="flex max-w-[400px] flex-wrap gap-2">
        <button type="button" onClick={download} disabled={busy}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-safe px-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
          <Download className="h-4 w-4" aria-hidden /> Download WhatsApp Card (PNG)
        </button>
        <button type="button" onClick={copy}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-ink hover:bg-paper">
          {copied ? <Check className="h-4 w-4 text-safe" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copied ? 'Copied' : 'Copy WhatsApp Text'}
        </button>
      </div>
    </section>
  )
}
