import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { ArrowLeft, Check, Copy, Download, Loader2, Share2 } from 'lucide-react'
import type { CompileResponse } from '../types'
import { hourLabel } from '../types'
import { dateBadge, heatTone } from '../ui'

// The exported node uses inline styles, system fonts and inline SVG only, so html-to-image never needs external resources.
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
const C = { ink: '#111827', text: '#1F2937', muted: '#6B7280', line: '#E5E7EB', amber: '#F59E0B', foot: '#F8FAFC' }
const DOT = { light: '#059669', moderate: '#D97706', heavy: '#EA580C', very_heavy: '#DC2626', rest: '#0284C7' } as const
const jam = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 })

function buildText(d: CompileResponse): string {
  const o = d.optimized_schedule
  const peak = Math.max(...d.hourly_weather.map((w) => w.est_wbgt_c))
  const lines = [
    '*JADWAL TEDUH*',
    `${d.meta.site_name}`,
    `${dateBadge(d.meta.date)} · Puncak estimasi ISBB ${peak.toFixed(1)}°C`,
    '',
    ...o.blocks.map((b) => `${hourLabel(b.hour)}  ${b.task_id ? `${b.task_name} — ${b.work_minutes}m kerja · ${b.rest_minutes}m teduh` : 'Teduh / Istirahat'}`),
  ]
  const short = o.unschedulable_hours.filter((u) => u.hours_short > 0)
  if (short.length) {
    lines.push('', '*Ditunda (panas ekstrem):*', ...short.map((u) => `- ${u.task_name}: ${jam(u.hours_short)} jam`))
    const slots = d.lookahead_tomorrow.recommended_deferral_slots
    if (d.lookahead_tomorrow.available) lines.push(slots.length ? `Besok ${dateBadge(d.lookahead_tomorrow.date)}: ${slots.join(', ')}` : 'Besok juga diperkirakan panas: cek lagi besok pagi.')
  }
  const t = d.acclimatization_track
  if (t?.enabled) lines.push('', `*${t.count} pekerja ${t.worker_type === 'new_hire' ? 'baru' : 'kembali'} · Hari ${t.day_number} (batas ${t.cap_pct}%):* tugas asli ${jam(t.active_work_hours)} jam di jam paling sejuk, sisanya teduh & minum.`)
  lines.push('', 'Minum ±250 ml tiap 15–20 menit. Stop kerja jika pusing, kram, atau mual.',
    '_Estimasi ISBB luar ruang dari data Open-Meteo (Liljegren 2008). Acuan operasional harian (Permenaker 5/2018 Pasal 9) — bukan pengganti uji alat K3 terkalibrasi KAN (Pasal 62)._')
  return lines.join('\n')
}

function Card({ data }: { data: CompileResponse }) {
  const o = data.optimized_schedule
  const t = data.acclimatization_track
  const peak = Math.max(...data.hourly_weather.map((w) => w.est_wbgt_c))
  const short = o.unschedulable_hours.filter((u) => u.hours_short > 0)
  const work = t?.blocks.filter((b) => b.mode === 'real_task') ?? []
  return (
    <div style={{ width: 420, fontFamily: FONT, background: '#FFFFFF', color: C.text, fontVariantNumeric: 'tabular-nums', lineHeight: 1.35 }}>
      <div style={{ background: C.ink, color: '#FFFFFF', borderTop: `4px solid ${C.amber}`, padding: '18px 24px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="5" fill={C.amber} /><path d="M2 20h20" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" /></svg>
            <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 2.4 }}>JADWAL TEDUH</span>
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.8, background: '#FFFFFF', color: C.ink, borderRadius: 6, padding: '4px 8px' }}>{dateBadge(data.meta.date)}</span>
        </div>
        <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: -0.3, marginTop: 14, lineHeight: 1.2 }}>{data.meta.site_name}</div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 10, fontSize: 12, fontWeight: 600, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 999, padding: '5px 11px' }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: heatTone(peak) }} />
          Puncak Estimasi ISBB: {peak.toFixed(1)}°C
        </div>
      </div>

      <div style={{ padding: '10px 24px 4px' }}>
        {o.blocks.map((b, i) => {
          const rest = b.task_id === null
          return (
            <div key={b.hour} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '10px 0', borderTop: i ? `1px solid ${C.line}` : 'none' }}>
              <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, color: C.ink, width: 88, flexShrink: 0, paddingTop: 1 }}>{hourLabel(b.hour)}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'baseline', gap: 7, fontSize: 13.5, fontWeight: 650, color: rest ? '#075985' : C.ink }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: DOT[b.intensity], flexShrink: 0, transform: 'translateY(-1px)' }} />
                  {rest ? 'Teduh / Istirahat' : b.task_name}
                </span>
                {rest ? (
                  <span style={{ display: 'inline-block', marginTop: 5, marginLeft: 14, fontSize: 11, fontWeight: 700, color: '#075985', background: '#E0F2FE', borderRadius: 999, padding: '3px 9px' }}>Jeda panas · minum di tempat teduh</span>
                ) : (
                  <span style={{ display: 'inline-block', marginTop: 5, marginLeft: 14, fontSize: 11, fontWeight: 700, borderRadius: 999, padding: '3px 9px', color: b.rest_minutes ? '#92400E' : '#065F46', background: b.rest_minutes ? '#FEF3C7' : '#D1FAE5' }}>
                    {b.work_minutes}m kerja · {b.rest_minutes}m teduh
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>

      {t?.enabled && (
        <div style={{ margin: '10px 24px 0', background: '#FFFBEB', borderLeft: `3px solid ${C.amber}`, borderRadius: 6, padding: '10px 12px', fontSize: 12 }}>
          <div style={{ fontWeight: 800, color: C.ink }}>{t.count} Pekerja {t.worker_type === 'new_hire' ? 'Baru' : 'Kembali'} • Hari {t.day_number} (Batas {t.cap_pct}%)</div>
          <div style={{ marginTop: 3, color: C.text }}>
            {work.length ? `${work[0].activity}: ${work.map((b) => hourLabel(b.hour).slice(0, 5)).join(', ')} (${jam(t.active_work_hours)} jam), ` : ''}
            lalu Teduh &amp; Minum.
          </div>
        </div>
      )}

      {short.length > 0 && (
        <div style={{ margin: '10px 24px 0', background: '#FEF2F2', borderLeft: '3px solid #B91C1C', borderRadius: 6, padding: '10px 12px', fontSize: 12, color: '#7F1D1D' }}>
          <div style={{ fontWeight: 800 }}>Ditunda karena panas ekstrem</div>
          {short.map((u) => <div key={u.task_name} style={{ marginTop: 2 }}>{u.task_name}: {jam(u.hours_short)} jam</div>)}
          {data.lookahead_tomorrow.available && (
            <div style={{ marginTop: 4 }}>
              {data.lookahead_tomorrow.recommended_deferral_slots.length
                ? <>Besok pagi: <b>{data.lookahead_tomorrow.recommended_deferral_slots.join(', ')}</b></>
                : 'Besok juga diperkirakan panas: cek lagi besok pagi.'}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', margin: '14px 24px 0', border: `1px solid ${C.line}`, borderRadius: 10, fontSize: 11.5, fontWeight: 600, color: C.ink }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="#0284C7" /></svg>
          <span>Air Minum: ±250ml / 15–20 mnt</span>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderLeft: `1px solid ${C.line}` }}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M12 3l10 18H2z" fill="#DC2626" /><rect x="11" y="9" width="2" height="6" rx="1" fill="#fff" /><circle cx="12" cy="17.5" r="1.2" fill="#fff" /></svg>
          <span>Stop jika pusing, kram, mual</span>
        </div>
      </div>

      <div style={{ marginTop: 16, background: C.foot, borderTop: `1px solid ${C.line}`, padding: '12px 24px 14px', fontSize: 9.5, lineHeight: 1.45, color: C.muted }}>
        Estimasi ISBB luar ruang dari data Open-Meteo (Liljegren 2008). Acuan operasional harian (Permenaker 5/2018 Pasal 9) — bukan pengganti uji alat K3 terkalibrasi KAN (Pasal 62).
      </div>
    </div>
  )
}

export default function WhatsappStep({ data, onBack }: { data: CompileResponse; onBack: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  // Preview only: shrink the 420px card to fit narrow phones. The exported node keeps its own 420px width.
  const fit = () => Math.min(1, (window.innerWidth - 52) / 420)
  const [zoom, setZoom] = useState(fit)
  useEffect(() => { const on = () => setZoom(fit()); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on) }, [])
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator
  const file = `jadwal-teduh-${data.meta.date}.png`

  const png = () => toPng(ref.current!, { pixelRatio: 2, backgroundColor: '#ffffff' })
  const download = async () => {
    setBusy(true)
    try {
      const a = document.createElement('a')
      a.href = await png()
      a.download = file
      a.click()
    } catch (e) {
      console.error('PNG export failed', e)
      alert('Gagal membuat gambar. Pakai "Salin Teks WhatsApp".')
    } finally { setBusy(false) }
  }
  const copy = async () => {
    await navigator.clipboard.writeText(buildText(data))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const share = async () => {
    try {
      const blob = await (await fetch(await png())).blob()
      const f = new File([blob], file, { type: 'image/png' })
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text: buildText(data) })
      else await navigator.share({ text: buildText(data) })
    } catch (e) { if ((e as Error).name !== 'AbortError') console.warn('Share failed', e) }
  }
  const btn = 'press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold'

  return (
    <div className="space-y-6">
      <header data-enter className="text-center">
        <p className="eyebrow">Langkah 4 dari 4</p>
        <h1 className="mt-1.5 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Kartu WhatsApp untuk mandor</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-muted">Simpan gambarnya, lalu kirim ke grup kerja. Teks juga bisa disalin untuk HP lama.</p>
      </header>

      <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center lg:gap-10">
        <div className="rounded-[34px] bg-ink p-2.5 shadow-[0_30px_60px_-30px_rgba(23,20,15,.6)]">
          <div className="overflow-hidden rounded-[26px] bg-white" style={{ zoom }}>
            <div ref={ref}><Card data={data} /></div>
          </div>
        </div>
        <div className="w-full max-w-[420px] space-y-2.5 lg:sticky lg:top-28 lg:w-72">
          <button type="button" onClick={download} disabled={busy} className={`${btn} bg-ink text-white hover:bg-ink-2 disabled:opacity-60`}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />} Simpan Gambar (PNG)
          </button>
          <button type="button" onClick={copy} className={`${btn} border border-line bg-white text-ink hover:border-ink/40`}>
            {copied ? <Check className="h-5 w-5 text-safe" aria-hidden /> : <Copy className="h-5 w-5" aria-hidden />} {copied ? 'Teks tersalin' : 'Salin Teks WhatsApp'}
          </button>
          {canShare && (
            <button type="button" onClick={share} className={`${btn} border border-line bg-white text-ink hover:border-ink/40`}>
              <Share2 className="h-5 w-5" aria-hidden /> Bagikan Langsung
            </button>
          )}
          <button type="button" onClick={onBack} className="press flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Ubah Jadwal
          </button>
        </div>
      </div>
    </div>
  )
}
