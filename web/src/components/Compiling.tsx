import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { dateLong } from '../ui'

// Shown while POST /api/compile runs (App holds it for at least 1.5s). The checks tick on a timer: they narrate, not measure.
export default function Compiling({ site, date, acclim }: { site: string; date: string; acclim: boolean }) {
  const [done, setDone] = useState(0)
  useEffect(() => {
    const ids = [420, 860, 1300].map((ms, i) => setTimeout(() => setDone(i + 1), ms))
    return () => ids.forEach(clearTimeout)
  }, [])
  const steps: [string, string][] = [
    [`Mengambil data cuaca per jam — ${site} (${dateLong(date)})`, 'Open-Meteo'],
    ['Menghitung Estimasi ISBB / WBGT luar ruang', 'Model fisika Liljegren 2008'],
    ['Menyusun ulang tugas berat sesuai NAB Permenaker 5/2018', acclim ? 'Termasuk jalur aklimatisasi pekerja baru' : 'Jeda teduh per jam'],
  ]
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center" role="status" aria-live="polite" data-enter>
      <p className="eyebrow">Menyusun jadwal</p>
      <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">Sebentar, jam kerja sedang dihitung ulang…</h1>
      <div className="mt-6 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="compile-bar h-full rounded-full bg-gradient-to-r from-shade via-amber to-heat" />
      </div>
      <ol className="mt-6 space-y-4">
        {steps.map(([t, sub], i) => {
          const ok = done > i
          const now = done === i
          return (
            <li key={t} className={`flex gap-3 transition-opacity duration-300 ${ok || now ? 'opacity-100' : 'opacity-40'}`}>
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-safe text-white' : 'border border-line bg-white text-muted'}`}>
                {ok ? <Check className="h-3.5 w-3.5" aria-hidden /> : now ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <span className="num text-[11px] font-semibold">{i + 1}</span>}
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-snug">{t}</span>
                <span className="mt-0.5 block text-xs text-muted">{sub}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
