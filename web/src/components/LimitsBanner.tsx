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
    h: 'Perkiraan, bukan pengukuran',
    p: 'ISBB/WBGT diperkirakan dari data cuaca Open-Meteo dengan model Liljegren et al. (2008). Ini bukan hasil uji alat K3 terkalibrasi KAN yang diwajibkan Permenaker No. 5/2018 Pasal 62 ayat (1). Pakai untuk merencanakan shift harian, bukan sebagai bukti kepatuhan.',
  },
  {
    h: 'Hanya kerja luar ruang yang terpapar matahari',
    p: 'Model mengasumsikan kerja di luar ruang. Tidak berlaku untuk ruang tertutup, panas radiasi dari mesin atau tungku, kerja di bawah atap seng, atau pakaian pelindung tebal.',
  },
  {
    h: 'Hari ekstrem tetap bisa kehilangan jam kerja',
    p: 'Pada hari sangat panas, sebagian pekerjaan tidak muat dalam batas aman. JadwalTeduh menampilkan kekurangannya secara terbuka dan menyarankan jam yang lebih sejuk besok. Alat ini tidak menjamin tidak ada jam kerja atau upah yang hilang.',
  },
  {
    h: 'Sumber aturan',
    p: 'Batas kerja/istirahat menurut ISBB dan beban kerja berasal dari Permenaker No. 5/2018 Pasal 9 dan Lampirannya (NAB Iklim Kerja). Batas aklimatisasi untuk pekerja baru dan yang baru kembali berasal dari panduan CDC/NIOSH, bukan dari Permenaker.',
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
      <footer className="mt-12 border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:px-6">
          <p className="flex-1 leading-relaxed">{DISCLAIMER}</p>
          <button type="button" onClick={onOpen} className="press min-h-10 shrink-0 self-start rounded-full border border-line bg-white px-4 font-semibold text-ink-2 hover:border-ink/40 sm:self-auto">
            Batas Alat Ini / What This Doesn't Do
          </button>
        </div>
      </footer>

      <dialog ref={dialog} onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()}
        className="m-auto w-[min(92vw,580px)] rounded-2xl p-0 text-ink shadow-2xl backdrop:bg-ink/60" aria-labelledby="limits-title">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="limits-title" className="text-lg font-bold tracking-tight">Batas Alat Ini <span className="font-medium text-muted">· What This Doesn't Do</span></h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-paper">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <ol className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
          {LIMITS.map((l, i) => (
            <li key={l.h} className="grid grid-cols-[28px_1fr] gap-2">
              <span className="num font-mono text-sm font-semibold text-heat">0{i + 1}</span>
              <div>
                <h3 className="text-[15px] font-bold">{l.h}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{l.p}</p>
              </div>
            </li>
          ))}
        </ol>
      </dialog>
    </>
  )
}
