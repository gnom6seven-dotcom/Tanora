import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { useI18n } from '../i18n'

const TICK = 380 // ms between the timed checks

/** Step 3. The first checks tick on a timer (they narrate, not measure); the last one completes when the engine has answered. */
export default function Compiling({ steps, finished, kicker, title }: { steps: [string, string][]; finished: boolean; kicker?: string; title?: string }) {
  const { T } = useI18n()
  const [timed, setTimed] = useState(0)
  useEffect(() => {
    const ids = steps.slice(0, -1).map((_, i) => setTimeout(() => setTimed(i + 1), (i + 1) * TICK))
    return () => ids.forEach(clearTimeout)
  }, [steps])
  const done = finished ? steps.length : timed
  const progress = finished ? 100 : Math.max(6, (timed / steps.length) * 100)
  return (
    <div className="flex min-h-[calc(100dvh-150px)] items-center justify-center px-4 py-10" role="status" aria-live="polite">
      <div className="rise surface w-full max-w-[560px]">
        <div className="border-b border-line px-6 pb-5 pt-6 sm:px-8">
          <p className="sec-no">{finished ? T.loadDone : kicker ?? T.loadKicker}</p>
          <p className="mt-1 font-serif text-[28px] font-bold leading-[1.1] tracking-[-0.01em] sm:text-[32px]">{title ?? T.loadTitle}</p>
          <div className="mt-5 flex items-center gap-3">
            <div className="h-[6px] flex-1 overflow-hidden bg-line" aria-hidden>
              <div className="h-full bg-forest transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
            </div>
            <span className="num w-10 text-right text-[13px] font-bold">{Math.round(progress)}%</span>
          </div>
        </div>
        <ol className="space-y-4 px-6 py-6 sm:px-8">
          {steps.map(([t, sub], i) => {
            const ok = done > i, now = done === i
            return (
              <li key={t} className={`flex gap-3.5 transition-opacity duration-300 ${ok || now ? 'opacity-100' : 'opacity-40'}`}>
                <span className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center border transition-colors duration-300 ${ok ? 'border-forest bg-forest text-white' : now ? 'border-ink' : 'border-line'}`}>
                  {ok ? <Check className="tick-in h-3.5 w-3.5" aria-hidden /> : now ? <span className="h-2 w-2 animate-pulse bg-ink" aria-hidden /> : <span className="num text-[10.5px] text-muted">{i + 1}</span>}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[14.5px] leading-snug ${now ? 'font-bold' : 'font-semibold'}`}>{t}</span>
                  <span className="block text-[12px] text-muted">{sub}</span>
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
