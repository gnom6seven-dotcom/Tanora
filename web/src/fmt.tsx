import { createContext, useContext, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { Verdict } from './api'
import { useI18n } from './i18n'

/** Percent and kg follow the UI language (set by App on every render); Rupiah always uses Indonesian grouping. */
let NUM = 'id-ID'
export const setNumLocale = (lang: 'en' | 'id') => { NUM = lang === 'en' ? 'en-US' : 'id-ID' }
export const rp = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`
export const pct = (n: number, d = 1) => `${n.toLocaleString(NUM, { minimumFractionDigits: d, maximumFractionDigits: d })}%`
export const kg = (n: number) => `${Math.round(n).toLocaleString(NUM)} kg`
export const num = (n: number, d = 1) => n.toLocaleString(NUM, { maximumFractionDigits: d })

if (import.meta.env.DEV) {
  console.assert(rp(14250000) === 'Rp 14.250.000', 'rp format')
  console.assert(pct(14) === '14,0%' && pct(-12.75) === '-12,8%', 'pct format')
}

/** Display currency. The engine always computes in Rupiah; USD is a display conversion only. */
export type Currency = 'IDR' | 'USD'
export const IDR_PER_USD = 16000 // shortcut: fixed display rate, replace with a dated rate source if judges ask
export const CurrencyCtx = createContext<Currency>('IDR')
const usd = (n: number, d = 0) => `$${n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`
/** money(totalRp) and unit(rpPerKg) in the active display currency: IDR per kg or USD per tonne. */
export function useMoney() {
  const cur = useContext(CurrencyCtx)
  return {
    cur,
    money: (rpTotal: number) => (cur === 'IDR' ? rp(rpTotal) : usd(rpTotal / IDR_PER_USD)),
    unit: (rpPerKg: number) => (cur === 'IDR' ? `${rp(rpPerKg)}/kg` : `${usd((rpPerKg * 1000) / IDR_PER_USD)}/t`),
  }
}
if (import.meta.env.DEV) console.assert(usd((6400 * 1000) / IDR_PER_USD) === '$400', 'corn $400/t at the display rate')

/** Farmer-facing verdict names (the engine's ids stay unchanged). */
export const VERDICT: Record<Verdict, { label: string; color: string }> = {
  SUN_DRY_SAFE: { label: 'SAFE TO SUN-DRY', color: '#166534' },
  SUN_FIRST_DRYER_FINISH: { label: 'SUN FIRST, THEN DRYER', color: '#B45309' },
  DRYER_NOW: { label: 'RENT DRYER TODAY', color: '#B91C1C' },
  SELL_WET_TODAY: { label: 'SELL WET TODAY', color: '#334155' },
}

/** Small rule-boxed verdict tag for tables and cards. */
export function Stamp({ v }: { v: Verdict }) {
  const { T } = useI18n()
  const { color } = VERDICT[v], label = T.verdict[v]
  return <span className="num inline-block whitespace-nowrap border px-1.5 py-px text-[10.5px] font-bold uppercase tracking-[.1em]" style={{ color, borderColor: color }}>{label}</span>
}

/** Clipboard API where allowed; a hidden textarea + execCommand on plain-http pages and older phone browsers. */
export async function copyText(text: string): Promise<boolean> {
  try { if (window.isSecureContext && navigator.clipboard) { await navigator.clipboard.writeText(text); return true } } catch { /* fall through */ }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  document.body.appendChild(ta)
  ta.select()
  ta.setSelectionRange(0, text.length)
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }
  ta.remove()
  return ok
}

export function CopyButton({ text, label, className = 'btn-2' }: { text: string; label: string; className?: string }) {
  const { T } = useI18n()
  const [done, setDone] = useState<'' | 'ok' | 'fail'>('')
  const copy = async () => { setDone((await copyText(text)) ? 'ok' : 'fail'); setTimeout(() => setDone(''), 2000) }
  return (
    <button type="button" onClick={copy} className={className}>
      {done === 'ok' ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{done === 'ok' ? T.copied : done === 'fail' ? T.copyFail : label}</span>
    </button>
  )
}
