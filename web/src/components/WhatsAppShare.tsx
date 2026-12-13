import { useEffect, useState } from 'react'
import { CheckCheck, MessageCircle, Users } from 'lucide-react'
import type { BatchRequest, BatchResult } from '../api'
import { CopyButton, useMoney } from '../fmt'
import { useI18n, type Lang } from '../i18n'
import { whatsappText } from '../verdictText'

/** WhatsApp's own *bold* and _italic_ marks, rendered the way the chat will show them. */
function Formatted({ text }: { text: string }) {
  return <>{text.split(/(\*[^*\n]+\*|_[^_\n]+_)/).map((p, i) =>
    p.startsWith('*') && p.endsWith('*') && p.length > 2 ? <b key={i}>{p.slice(1, -1)}</b>
      : p.startsWith('_') && p.endsWith('_') && p.length > 2 ? <i key={i} className="text-muted">{p.slice(1, -1)}</i> : p)}</>
}

/** Chat-window preview of the exact message, a wa.me deep link (app on phones, WhatsApp Web on desktop), and a copy that never needs HTTPS. */
export default function WhatsAppShare({ r, req }: { r: BatchResult; req: BatchRequest }) {
  const { T, lang: ui } = useI18n()
  const [lang, setLang] = useState<Lang>(ui)
  useEffect(() => setLang(ui), [ui]) // the header switch also switches the message
  const { money } = useMoney()
  const text = whatsappText(r, req, lang, money)
  return (
    <section aria-labelledby="wa-h" className="rise surface flex min-w-0 flex-col self-start" style={{ animationDelay: '140ms' }}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-5">
        <div>
          <h2 id="wa-h" className="font-serif text-[22px] font-bold leading-tight">{T.waTitle}</h2>
          <p className="text-[12.5px] text-muted">{T.waSub}</p>
        </div>
        <div className="seg" role="group" aria-label={T.waMsgLang}>
          {(['id', 'en'] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'id' ? 'Bahasa Indonesia' : 'English'}</button>)}
        </div>
      </div>
      <div className="mx-4 border border-[#CFD8CC] sm:mx-5">
        <div className="flex items-center gap-2.5 bg-[#075E54] px-3 py-2 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20"><Users className="h-4 w-4" aria-hidden /></span>
          <span className="text-[13.5px] font-semibold">{T.waTo}</span>
        </div>
        <div className="bg-[#E9E2D7] bg-[radial-gradient(rgba(17,19,21,.05)_1px,transparent_1px)] [background-size:14px_14px] p-3 sm:p-4">
          <div className="relative ml-auto max-w-[92%] bg-[#DCF8C6] px-3.5 pb-5 pt-2.5 text-[13.5px] leading-relaxed shadow-[0_1px_0_rgba(17,19,21,.15)]">
            <p className="whitespace-pre-wrap break-words" aria-label={T.preview}><Formatted text={text} /></p>
            <span className="num absolute bottom-1 right-2 flex items-center gap-1 text-[10px] text-[#5B7765]">07:00<CheckCheck className="h-3.5 w-3.5 text-[#34B7F1]" aria-hidden /></span>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 p-4 sm:flex-row sm:p-5">
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn-1 min-h-12 flex-1 text-[15px] font-bold">
          <MessageCircle className="h-5 w-5" aria-hidden />{T.send}
        </a>
        <CopyButton text={text} label={T.copy} className="btn-2 min-h-12 flex-1" />
      </div>
    </section>
  )
}
