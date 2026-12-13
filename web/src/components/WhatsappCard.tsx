import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toPng } from 'html-to-image'
import { ArrowLeft, Check, Copy, Download, Loader2, Share2 } from 'lucide-react'
import type { CompileResponse, Intensity, ScheduleBlock } from '../types'
import { dateBadge, mergeHours, span, taskLabel } from '../ui'

// Swiss-grid Field Dispatch Ticket. Inline styles, system fonts and inline SVG only, so html-to-image never needs external resources.
// Palette: charcoal, white, amber; red only when a shortfall exists.
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
const INK = '#111827', AMBER = '#D97706', LINE = '#E5E7EB', MUTED = '#64748B', RED = '#DC2626'
const BAR: Record<Intensity | 'rest', string> = { heavy: AMBER, very_heavy: AMBER, moderate: INK, light: '#D1D5DB', rest: 'transparent' }
const jam = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 })

/** Consecutive rest hours collapse into one line; every work hour keeps its own row. */
const rows = (blocks: ScheduleBlock[]) => mergeHours(blocks, (b) => (b.task_id ? `t${b.hour}` : 'rest')).map((r) => {
  const range = blocks.filter((b) => b.hour >= r.from && b.hour < r.to)
  const b = r.row
  return b.task_id === null
    ? { ...r, rest: true, name: 'ISTIRAHAT / TEDUH', right: range.some((x) => x.est_wbgt_c > 29) ? 'Puncak' : 'Jeda', bar: BAR.rest }
    : { ...r, rest: false, name: taskLabel(b.task_name, b.intensity), right: b.rest_minutes ? `${b.work_minutes}m / ${b.rest_minutes}m` : `${b.work_minutes}m kerja`, bar: BAR[b.intensity] }
})
const accRows = (d: CompileResponse) => {
  const t = d.acclimatization_track
  if (!t?.enabled) return []
  return mergeHours(t.blocks, (b) => b.mode + b.activity).map((r) => ({
    ...r, text: r.row.mode === 'real_task' ? `${taskLabel(r.row.activity, 'rest')} (tugas asli, bertahap)` : 'Teduh / Istirahat & Hidrasi',
  }))
}
const peakOf = (d: CompileResponse) => Math.max(...d.hourly_weather.map((w) => w.est_wbgt_c))
const shortOf = (d: CompileResponse) => d.optimized_schedule.unschedulable_hours.filter((u) => u.hours_short > 0)
const slotsLine = (d: CompileResponse) => {
  const la = d.lookahead_tomorrow
  if (!la.available) return ''
  return la.recommended_deferral_slots.length ? `Slot sejuk besok: ${la.recommended_deferral_slots.join(', ')}` : 'Besok juga diperkirakan panas — cek lagi besok pagi.'
}
const DISCLAIMER_CARD = 'Estimasi ISBB luar ruang dari Open-Meteo (Liljegren 2008). Acuan harian Permenaker 5/2018 Pasal 9 — bukan uji KAN (Pasal 62).'

function buildText(d: CompileResponse): string {
  const lines = [
    '*JADWAL TEDUH*', d.meta.site_name, `${dateBadge(d.meta.date)} · Puncak Estimasi ISBB ${peakOf(d).toFixed(1)}°C · NAB 5/2018`, '',
    '*Jadwal Tim Utama*', ...rows(d.optimized_schedule.blocks).map((r) => `${span(r.from, r.to)}  ${r.name}  ${r.right}`),
  ]
  const t = d.acclimatization_track
  if (t?.enabled) lines.push('', `*Tim Pekerja Baru (${t.count} org · Hari ${t.day_number} · Batas ${t.cap_pct}%)*`, ...accRows(d).map((r) => `• ${span(r.from, r.to)}: ${r.text}`))
  const short = shortOf(d)
  if (short.length) lines.push('', '*! Catatan Panas Ekstrem*', ...short.map((u) => `Tunda ${jam(u.hours_short)} jam ${taskLabel(u.task_name, "rest")} ke besok pagi`), slotsLine(d))
  lines.push('', 'Minum ±250ml tiap 15–20 menit. STOP kerja jika pusing, kram, atau mual.', `_${DISCLAIMER_CARD}_`)
  return lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')
}

function Label({ children, color = MUTED }: { children: ReactNode; color?: string }) {
  return <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.6, textTransform: 'uppercase', color }}>{children}</div>
}

function Card({ data }: { data: CompileResponse }) {
  const t = data.acclimatization_track
  const short = shortOf(data)
  const acc = accRows(data)
  const pad = '0 22px'
  return (
    <div style={{ width: 420, fontFamily: FONT, background: '#FFFFFF', color: INK, fontVariantNumeric: 'tabular-nums', lineHeight: 1.35 }}>
      <div style={{ height: 4, background: '#F59E0B' }} />
      <div style={{ background: INK, color: '#FFFFFF', padding: '16px 22px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 800, letterSpacing: 2.2 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="11" r="5" fill="#F59E0B" /><path d="M2 20h20" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" /></svg>
            JADWAL TEDUH
          </span>
          <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 600, letterSpacing: 0.6, color: 'rgba(255,255,255,0.8)' }}>{dateBadge(data.meta.date)}</span>
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, marginTop: 10, letterSpacing: -0.2, lineHeight: 1.25 }}>{data.meta.site_name}</div>
        <div style={{ fontSize: 11.5, marginTop: 5, color: 'rgba(255,255,255,0.7)' }}>
          Puncak Estimasi ISBB: <span style={{ color: '#F59E0B', fontWeight: 700 }}>{peakOf(data).toFixed(1)}°C</span>  •  NAB 5/2018
        </div>
      </div>

      <div style={{ padding: '14px 22px 4px' }}>
        <Label>Jadwal Tim Utama</Label>
        <div style={{ marginTop: 8, borderTop: `1px solid ${LINE}` }}>
          {rows(data.optimized_schedule.blocks).map((r) => (
            <div key={r.from} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 8px 8px 0', borderBottom: `1px solid ${LINE}`, background: r.rest ? '#F1F5F9' : '#FFFFFF' }}>
              <span style={{ width: 3, alignSelf: 'stretch', background: r.bar, flexShrink: 0 }} />
              <span style={{ fontFamily: MONO, fontSize: 11.5, fontWeight: 600, width: 86, flexShrink: 0 }}>{span(r.from, r.to)}</span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: r.rest ? 700 : 600, letterSpacing: r.rest ? 0.5 : 0, color: r.rest ? MUTED : INK, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
              <span style={{ fontFamily: MONO, fontSize: 11.5, fontWeight: 600, color: r.rest ? MUTED : INK, flexShrink: 0 }}>{r.right}</span>
            </div>
          ))}
        </div>
      </div>

      {t?.enabled && (
        <div style={{ margin: '12px 22px 0', background: '#FFFBEB', borderLeft: `3px solid ${AMBER}`, padding: '10px 12px' }}>
          <Label color={INK}>Tim Pekerja Baru ({t.count} org · Hari {t.day_number} · Batas {t.cap_pct}%)</Label>
          {acc.map((r) => (
            <div key={r.from} style={{ marginTop: 5, fontSize: 12 }}>
              • <span style={{ fontFamily: MONO, fontSize: 11.5, fontWeight: 600 }}>{span(r.from, r.to)}</span>: {r.text}
            </div>
          ))}
        </div>
      )}

      {short.length > 0 && (
        <div style={{ margin: '12px 22px 0', background: '#FEF2F2', borderLeft: `3px solid ${RED}`, padding: '10px 12px', fontSize: 12 }}>
          <Label color={RED}>! Catatan Panas Ekstrem</Label>
          {short.map((u) => <div key={u.task_name} style={{ marginTop: 5, fontWeight: 600 }}>Tunda {jam(u.hours_short)} jam {taskLabel(u.task_name, "rest")} ke besok pagi</div>)}
          {slotsLine(data) && <div style={{ marginTop: 3, color: MUTED }}>({slotsLine(data)})</div>}
        </div>
      )}

      <div style={{ margin: '14px 22px 0', display: 'flex', background: INK, color: '#FFFFFF', fontSize: 11, fontWeight: 700, letterSpacing: 0.4 }}>
        <div style={{ flex: 1, padding: '10px 12px' }}>MINUM ±250ml / 15–20m</div>
        <div style={{ flex: 1, padding: '10px 12px', borderLeft: '1px solid rgba(255,255,255,0.25)' }}>STOP jika pusing / kram</div>
      </div>
      <div style={{ padding: pad }}>
        <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 12, padding: '10px 0 16px', fontSize: 9.5, lineHeight: 1.5, color: MUTED }}>{DISCLAIMER_CARD}</div>
      </div>
    </div>
  )
}

export default function WhatsappStep({ data, onBack }: { data: CompileResponse; onBack: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  // Preview only: shrink the 420px card to fit narrow phones. The exported node keeps its own 420px width.
  const fit = () => Math.min(1, (window.innerWidth - 60) / 420)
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

      <div className="flex justify-center rounded-3xl border border-line bg-[#ECE8E0] px-3 py-8 sm:py-10">
        <div className="shadow-[0_24px_48px_-28px_rgba(17,24,39,.55)]" style={{ zoom }}>
          <div ref={ref}><Card data={data} /></div>
        </div>
      </div>
      <div className="mx-auto grid max-w-2xl gap-2.5 sm:grid-cols-3">
        <button type="button" onClick={download} disabled={busy} className={`${btn} bg-ink text-white hover:bg-ink-2 disabled:opacity-60`}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />} Simpan Gambar (PNG)
        </button>
        <button type="button" onClick={copy} className={`${btn} border border-line bg-white text-ink hover:border-ink/40`}>
          {copied ? <Check className="h-5 w-5 text-safe" aria-hidden /> : <Copy className="h-5 w-5" aria-hidden />} {copied ? 'Teks tersalin' : 'Salin Teks WhatsApp'}
        </button>
        {canShare && (
          <button type="button" onClick={share} className={`${btn} border border-line bg-white text-ink hover:border-ink/40`}>
            <Share2 className="h-5 w-5" aria-hidden /> Bagikan
          </button>
        )}
      </div>
      <button type="button" onClick={onBack} className="press mx-auto flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Ubah Jadwal
      </button>
    </div>
  )
}
