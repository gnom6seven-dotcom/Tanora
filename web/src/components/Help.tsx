import { useEffect, useId, useRef, useState } from 'react'
import { BookOpen, LifeBuoy, X } from 'lucide-react'
import { useI18n, type Dict } from '../i18n'

export type HelpCtx = keyof Dict['helpCtx']

/** Small "?" next to a technical label. Tap or click opens a plain-language note; outside tap or Escape closes it. */
export function InfoTip({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = useState<'' | 'left' | 'right' | 'center'>('')
  const id = useId()
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen('') }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen('')
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  const toggle = () => {
    if (open) return setOpen('')
    const r = box.current!.getBoundingClientRect()
    setOpen(r.left < 140 ? 'left' : innerWidth - r.right < 140 ? 'right' : 'center')
  }
  const pos = open === 'left' ? 'left-0' : open === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
  return (
    <span ref={box} className="relative ml-1 inline-flex align-middle normal-case tracking-normal">
      <button type="button" aria-label={label} aria-expanded={!!open} aria-describedby={open ? id : undefined} onClick={toggle}
        className="relative inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-muted/50 font-sans text-[10.5px] font-bold text-muted transition-colors hover:border-ink hover:bg-ink hover:text-paper after:absolute after:-inset-[13px] after:content-['']">?</button>
      {open && (
        <span id={id} role="tooltip" className={`pop absolute top-7 z-[1300] w-64 border border-ink bg-paper p-3 text-left font-sans text-[12.5px] font-normal leading-snug text-ink shadow-[0_14px_30px_-18px_rgba(17,19,21,.5)] ${pos}`}>
          <b className="mb-0.5 block text-[12px]">{label}</b>{text}
        </span>
      )}
    </span>
  )
}

/** Graph legend swatches, shared by the chart legend and the Help guide. */
export function Swatch({ k }: { k: string }) {
  if (k === 'moist') return <span className="inline-block h-[2.5px] w-6 bg-ink" aria-hidden />
  if (k === 'emc') return <span className="inline-block h-[2px] w-6 bg-harvest" aria-hidden />
  if (k === 'target') return <span className="inline-block w-6 border-t-2 border-dashed border-now" aria-hidden />
  if (k === 'trap') return <span className="inline-block h-3.5 w-6 bg-now/15" aria-hidden />
  return <span className="inline-flex h-3.5 w-6 items-end gap-[3px]" aria-hidden>{[5, 9, 4, 12].map((h, i) => <span key={i} className="w-[3px] bg-slate-400" style={{ height: h }} />)}</span>
}

export function HelpDrawer({ ctx, graph, onClose, onMethod }: { ctx: HelpCtx; graph: boolean; onClose: () => void; onMethod: () => void }) {
  const { T } = useI18n()
  const close = useRef<HTMLButtonElement>(null)
  const guide = useRef<HTMLElement>(null)
  useEffect(() => {
    close.current?.focus()
    if (graph) guide.current?.scrollIntoView({ block: 'start' })
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [graph, onClose])
  const showGraph = graph || ctx === 'full' || ctx === 'simple'
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-end bg-ink/35 md:items-stretch" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-labelledby="help-h" onClick={(e) => e.stopPropagation()}
        className="drawer flex max-h-[88dvh] w-full flex-col border-t border-ink bg-paper md:max-h-none md:w-[440px] md:border-l md:border-t-0">
        <div className="flex shrink-0 items-center gap-2 border-b border-ink px-5 py-2">
          <LifeBuoy className="h-5 w-5 text-forest" aria-hidden />
          <h2 id="help-h" className="font-serif text-[22px] leading-tight">{T.helpTitle}</h2>
          <button ref={close} type="button" onClick={onClose} aria-label={T.close} className="-mr-2 ml-auto flex h-11 w-11 items-center justify-center hover:bg-ink/5"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-8 pt-4 text-[14.5px] leading-relaxed">
          <section aria-labelledby="h-on">
            <h3 id="h-on" className="sec-no">{T.onScreen}</h3>
            <ol className="mt-2 space-y-2">
              {T.helpCtx[ctx].map((line, i) => (
                <li key={i} className="flex gap-3"><span className="num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center bg-forest text-[11px] font-bold text-white">{i + 1}</span><span>{line}</span></li>
              ))}
            </ol>
          </section>
          {showGraph && (
            <section ref={guide} aria-labelledby="h-graph" className="mt-7 scroll-mt-4">
              <h3 id="h-graph" className="sec-no">{T.graphGuide}</h3>
              <ul className="surface mt-2 divide-y divide-line">
                {T.graph.map(([k, name, text]) => (
                  <li key={k} className="flex gap-3 px-3.5 py-3">
                    <span className="flex w-7 shrink-0 justify-center pt-2"><Swatch k={k} /></span>
                    <span><b className="block text-[14px]">{name}</b><span className="text-[13.5px] text-muted">{text}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="h-words" className="mt-7">
            <h3 id="h-words" className="sec-no">{T.words}</h3>
            <dl className="mt-2 space-y-3">
              {T.glossary.map(([term, def]) => <div key={term}><dt className="font-semibold">{term}</dt><dd className="text-[13.5px] text-muted">{def}</dd></div>)}
            </dl>
          </section>
          <button type="button" onClick={() => { onClose(); onMethod() }} className="btn-2 mt-7 w-full"><BookOpen className="h-4 w-4" aria-hidden />{T.sources}</button>
        </div>
      </aside>
    </div>
  )
}
