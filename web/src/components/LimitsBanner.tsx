import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { DISCLAIMER } from '../types'

interface Props {
  open: boolean
  onOpen: () => void
  onClose: () => void
}

const LIMITS = [
  {
    h: 'Estimated, not measured',
    p: 'WBGT is estimated from Open-Meteo weather data using the Liljegren et al. (2008) model. It is not a KAN-calibrated K3 measurement, which Permenaker No. 5/2018 Pasal 62 ayat (1) requires for formal compliance. Use it for planning, not as proof of compliance.',
  },
  {
    h: 'Outdoor work only',
    p: 'The model assumes outdoor sun exposure. It does not cover indoor sites, enclosed spaces, radiant heat from machinery or furnaces, or heavy protective clothing.',
  },
  {
    h: 'Extreme days can still lose hours',
    p: 'On very hot days some work cannot fit within the limits. JadwalTeduh shows the shortfall and suggests cooler slots tomorrow. It does not guarantee that no productive time or pay is lost.',
  },
  {
    h: 'Where the rules come from',
    p: 'Work/rest limits by WBGT and workload come from Permenaker No. 5/2018 Pasal 9 and its Lampiran (NAB Iklim Kerja). The acclimatization caps for new and returning workers come from CDC/NIOSH guidance, not from Permenaker.',
  },
]

export default function LimitsBanner({ open, onOpen, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <>
      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p className="flex-1 leading-snug">{DISCLAIMER}</p>
          <button type="button" onClick={onOpen} className="min-h-9 shrink-0 self-start rounded-md border border-slate-300 px-3 font-medium text-slate-ink hover:bg-paper sm:self-auto">
            What This Doesn't Do
          </button>
        </div>
      </footer>

      <dialog ref={dialog} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}
        className="m-auto w-[min(92vw,560px)] rounded-xl p-0 text-navy shadow-2xl backdrop:bg-navy/60" aria-labelledby="limits-title">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="limits-title" className="text-base font-bold">What This Doesn't Do</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-paper">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
          {LIMITS.map((l) => (
            <div key={l.h}>
              <h3 className="text-sm font-semibold text-slate-ink">{l.h}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{l.p}</p>
            </div>
          ))}
        </div>
      </dialog>
    </>
  )
}
