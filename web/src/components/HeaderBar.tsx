import { Check, Info } from 'lucide-react'

interface Props {
  live: boolean | null
  step: number
  reached: number
  onStep: (n: number) => void
  onHome: () => void
  onOpenLimits: () => void
}

const STEPS = ['Lokasi & Tanggal', 'Pekerjaan & Tim', 'Jadwal Aman', 'Kartu WhatsApp']
const SHORT = ['Lokasi', 'Pekerjaan', 'Jadwal', 'Kartu WA']

export default function HeaderBar({ live, step, reached, onStep, onHome, onOpenLimits }: Props) {
  const pill = live === null ? { t: 'Menghubungkan…', c: 'bg-line' } : live ? { t: 'Live Engine', c: 'bg-safe' } : { t: 'Preview Mock', c: 'bg-amber' }
  return (
    <header className="sticky top-0 z-[1100] border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 pt-3 sm:px-6">
        <button type="button" onClick={onHome} aria-label="Kembali ke Radar ISBB" className="flex min-h-10 items-center gap-2">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="11" r="5" fill="#F59E0B" /><path d="M2 20h20" stroke="#17140F" strokeWidth="2.5" strokeLinecap="round" /></svg>
          <span className="text-[17px] font-extrabold tracking-tight">JadwalTeduh</span>
        </button>
        <span className="num flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-2" role="status">
          <span className={`h-1.5 w-1.5 rounded-full ${pill.c}`} aria-hidden />{pill.t}
        </span>
        <button type="button" onClick={onOpenLimits}
          className="ml-auto flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-2 hover:bg-white">
          <Info className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Batas Alat Ini</span><span className="sm:hidden">Batas</span>
        </button>
      </div>
      <nav aria-label="Langkah" className="mx-auto max-w-5xl px-4 pb-3 pt-2.5 sm:px-6">
        <ol className="grid grid-cols-4 gap-1.5">
          {STEPS.map((s, i) => {
            const n = i + 1
            const done = n < step
            const can = n <= reached
            return (
              <li key={s}>
                <button type="button" disabled={!can} onClick={() => onStep(n)} aria-current={n === step ? 'step' : undefined}
                  className="group flex w-full flex-col gap-1.5 text-left disabled:cursor-not-allowed">
                  <span className={`h-1 w-full rounded-full transition-colors ${n <= step ? 'bg-ink' : can ? 'bg-ink/30' : 'bg-line'}`} aria-hidden />
                  <span className={`flex items-center gap-1.5 text-[11px] font-semibold sm:text-xs ${n === step ? 'text-ink' : can ? 'text-ink-2 group-hover:text-ink' : 'text-muted/70'}`}>
                    <span className={`num hidden h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] sm:flex ${n === step ? 'bg-ink text-white' : done ? 'bg-ink/10 text-ink' : 'bg-line text-muted'}`}>
                      {done ? <Check className="h-3 w-3" aria-hidden /> : n}
                    </span>
                    <span className="truncate"><span className="sm:hidden">{SHORT[i]}</span><span className="hidden sm:inline">{s}</span></span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
    </header>
  )
}
