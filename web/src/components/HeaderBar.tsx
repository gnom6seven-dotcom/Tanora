import { Info, Sun } from 'lucide-react'

interface Props {
  live: boolean | null
  onOpenLimits: () => void
}

export default function HeaderBar({ live, onOpenLimits }: Props) {
  const pill =
    live === null
      ? { text: 'Connecting…', cls: 'bg-slate-700 text-slate-200' }
      : live
        ? { text: 'Live Engine', cls: 'bg-safe text-white' }
        : { text: 'Preview Mock', cls: 'bg-amber text-navy' }
  return (
    <header className="sticky top-0 z-30 bg-navy text-paper shadow-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Sun className="h-6 w-6 shrink-0 text-amber" aria-hidden />
        <h1 className="text-lg font-bold tracking-tight">JadwalTeduh</h1>
        <span className={`num whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill.cls}`} role="status">
          <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${live ? 'bg-white' : 'bg-navy/60'}`} />
          {pill.text}
        </span>
        <button
          type="button"
          onClick={onOpenLimits}
          className="ml-auto flex min-h-10 items-center gap-1.5 rounded-md border border-slate-600 px-3 text-xs font-medium hover:bg-slate-ink"
        >
          <Info className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">What This Doesn't Do</span>
          <span className="sm:hidden">Limits</span>
        </button>
      </div>
    </header>
  )
}
