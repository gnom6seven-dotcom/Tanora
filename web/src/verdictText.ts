// Plain-language verdict text, built only from engine numbers. Used by the Simplified view and the WhatsApp message.
import type { BatchRequest, BatchResult, Verdict } from './api'
import { cropName } from './i18n'
import type { Lang } from './i18n'
export type { Lang }

const loc = (lang: Lang) => (lang === 'en' ? 'en-US' : 'id-ID')
const pctL = (n: number, lang: Lang, d = 1) => `${n.toLocaleString(loc(lang), { minimumFractionDigits: d, maximumFractionDigits: d })}%`
const kgL = (n: number, lang: Lang) => `${Math.round(n).toLocaleString(loc(lang))} kg`

/** Net cash of the recommended plan. Sun-first-then-dryer is not one of the three rows: engine net = sun + saved. */
export function planNet(r: BatchResult): number {
  const e = r.economics
  return { SUN_DRY_SAFE: e.sun_dry_net_rp, SUN_FIRST_DRYER_FINISH: e.sun_first_dryer_net_rp ?? e.sun_dry_net_rp + e.rupiah_saved_vs_gamble, DRYER_NOW: e.dryer_net_rp, SELL_WET_TODAY: e.sell_wet_net_rp }[r.verdict]
}

const VERDICT_ID: Record<Verdict, string> = {
  SUN_DRY_SAFE: 'AMAN DIJEMUR',
  SUN_FIRST_DRYER_FINISH: 'JEMUR DULU, LALU PENGERING',
  DRYER_NOW: 'SEWA PENGERING HARI INI',
  SELL_WET_TODAY: 'JUAL BASAH HARI INI',
}
const VERDICT_EN: Record<Verdict, string> = {
  SUN_DRY_SAFE: 'SAFE TO SUN-DRY',
  SUN_FIRST_DRYER_FINISH: 'SUN FIRST, THEN DRYER',
  DRYER_NOW: 'RENT DRYER TODAY',
  SELL_WET_TODAY: 'SELL WET TODAY',
}
const NEXT: Record<Lang, Record<Verdict, string>> = {
  en: {
    SUN_DRY_SAFE: 'The dryer fee is not needed. Measure moisture before storing.',
    SUN_FIRST_DRYER_FINISH: 'Sun-dry on day 1 to take off the first water, then finish in the dryer before hour 48.',
    DRYER_NOW: 'Waiting risks mold and a discounted or rejected load; the dryer keeps the most money.',
    SELL_WET_TODAY: 'Drying here costs more than it earns; selling wet today keeps the most cash.',
  },
  id: {
    SUN_DRY_SAFE: 'Tidak perlu biaya pengering. Ukur kadar air sebelum disimpan.',
    SUN_FIRST_DRYER_FINISH: 'Jemur di hari pertama untuk membuang air awal, lalu selesaikan di pengering sebelum jam ke-48.',
    DRYER_NOW: 'Menunggu berisiko jamur dan potongan harga; pengering memberi hasil terbesar.',
    SELL_WET_TODAY: 'Mengeringkan di sini lebih mahal daripada hasilnya; jual basah hari ini memberi uang terbanyak.',
  },
}

/** Two sentences: what the weather does to this crop, then what to do. */
export function explain(r: BatchResult, lang: Lang): string {
  const num = (n: number, d = 1) => n.toLocaleString(loc(lang), { maximumFractionDigits: d })
  const m = r.metrics, t = pctL(r.meta.target_moisture_pct, lang), h = m.hours_above_target
  const rain = num(m.total_rain_72h_mm), rh = num(m.avg_rh_72h, 0)
  const wet = m.total_rain_72h_mm >= 5
  const reached = r.verdict === 'SUN_DRY_SAFE'
  const c = { crop_id: r.meta.crop_id, label: r.meta.crop_label }
  const cropEn = cropName('en', c).toLowerCase()
  const cropId = cropName('id', c).toLowerCase()
  if (lang === 'en') {
    const w = wet ? `${rain} mm of rain is forecast over 72 hours and humidity averages ${rh}%` : `Almost no rain is forecast (${rain} mm), ${reached ? 'and' : 'but'} humidity averages ${rh}%`
    const s1 = reached ? `${w}, so sun-drying should bring ${cropEn} to ${t} in about ${h} hours.` : `${w}, so sun-drying alone keeps ${cropEn} above ${t} for ${h >= 72 ? 'all 72 hours' : `${h} of the next 72 hours`}.`
    return `${s1} ${NEXT.en[r.verdict]}`
  }
  const w = wet ? `Diperkirakan hujan ${rain} mm dalam 72 jam dan kelembapan rata-rata ${rh}%` : `Hampir tidak ada hujan (${rain} mm), ${reached ? 'dan' : 'tetapi'} kelembapan rata-rata ${rh}%`
  const s1 = reached ? `${w}; jemur diperkirakan mencapai ${t} dalam sekitar ${h} jam.` : `${w}, sehingga jemur saja membuat ${cropId} tetap di atas ${t} selama ${h >= 72 ? '72 jam penuh' : `${h} dari 72 jam ke depan`}.`
  return `${s1} ${NEXT.id[r.verdict]}`
}

/** The WhatsApp dispatch message. `money` formats totals in the active display currency. */
export function whatsappText(r: BatchResult, req: BatchRequest, lang: Lang, money: (rp: number) => string): string {
  const e = r.economics, en = lang === 'en'
  const num = (n: number, d = 1) => n.toLocaleString(loc(lang), { maximumFractionDigits: d })
  const flips = r.robustness.flip_moisture_pct
  const range = `${num(req.start_moisture_min, 0)}–${num(req.start_moisture_max, 0)}%`
  const crop = cropName(lang, { crop_id: r.meta.crop_id, label: r.meta.crop_label })
  return [
    `*Tanora · ${crop} ${kgL(req.wet_weight_kg, lang)}*`,
    `${r.meta.location_name} · ${r.meta.start_date}`,
    '',
    `*${en ? VERDICT_EN[r.verdict] : VERDICT_ID[r.verdict]}*`,
    explain(r, lang),
    '',
    en ? `Estimated net (${money(planNet(r))} with this plan):` : `Perkiraan bersih (${money(planNet(r))} dengan rencana ini):`,
    `• ${en ? 'Dryer day 1' : 'Pengering hari 1'}: ${money(e.dryer_net_rp)}`,
    `• ${en ? 'Sun-dry' : 'Jemur'}: ${money(e.sun_dry_net_rp)}`,
    `• ${en ? 'Sell wet today' : 'Jual basah hari ini'}: ${money(e.sell_wet_net_rp)}`,
    '',
    flips === null
      ? (en ? `Holds for starting moisture ${range}.` : `Berlaku untuk kadar air awal ${range}.`)
      : (en ? `Changes at ${num(flips, 0)}% starting moisture: measure first.` : `Berubah pada kadar air awal ${num(flips, 0)}%: ukur dulu.`),
    en ? '_Estimate from Open-Meteo weather, not a moisture meter._' : '_Estimasi dari cuaca Open-Meteo, bukan alat ukur kadar air._',
  ].join('\n')
}
