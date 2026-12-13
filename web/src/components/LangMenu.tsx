import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { DICT, type Lang } from '../i18n'

// Add a language here (and its DICT entry) and it appears in the menu.
const LANGS: { id: Lang; code: string; name: string; native: string }[] = [
  { id: 'en', code: 'EN', name: 'English', native: 'English' },
  { id: 'id', code: 'ID', name: 'Indonesian', native: 'Bahasa Indonesia' },
]

/** Globe button that opens a small floating language card. Outside click, Escape or a pick closes it. */
export default function LangMenu({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const T = DICT[lang]
  useEffect(() => {
    if (!open) return
    const off = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc)
    box.current?.querySelector<HTMLButtonElement>('[role=menuitemradio][aria-checked=true]')?.focus()
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  const current = LANGS.find((l) => l.id === lang)!
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={`${T.langMenu}: ${current.native}`}
        className={`inline-flex min-h-11 items-center gap-1.5 border px-2.5 text-[12.5px] font-bold transition-colors lg:min-h-9 ${open ? 'border-ink bg-ink text-paper' : 'border-ink bg-paper hover:bg-ink/5'}`}>
        <Globe className="h-4 w-4" aria-hidden /><span className="font-mono">{current.code}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div role="menu" aria-label={T.langMenu} className="pop absolute right-0 top-[calc(100%+6px)] z-[1500] w-60 border border-ink bg-paper p-1.5 shadow-[0_18px_40px_-20px_rgba(17,19,21,.55)]">
          <p className="kicker px-2.5 pb-1.5 pt-1">{T.langMenu}</p>
          {LANGS.map((l) => {
            const on = l.id === lang
            return (
              <button key={l.id} type="button" role="menuitemradio" aria-checked={on} lang={l.id} onClick={() => { onChange(l.id); setOpen(false) }}
                className={`flex min-h-12 w-full items-center gap-3 px-2.5 text-left transition-colors ${on ? 'bg-forest/[.08]' : 'hover:bg-ink/5'}`}>
                <span className={`flex h-8 w-9 shrink-0 items-center justify-center font-mono text-[11.5px] font-bold ${on ? 'bg-forest text-white' : 'border border-line text-muted'}`}>{l.code}</span>
                <span className="min-w-0 flex-1 leading-tight"><span className="block text-[14px] font-semibold">{l.native}</span><span className="block text-[11.5px] text-muted">{l.name}</span></span>
                {on && <Check className="h-4 w-4 text-forest" aria-hidden />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
