import type { ReactNode } from 'react'
import { ArrowRight, CloudSun, Cpu, Users } from 'lucide-react'
import { useI18n } from '../i18n'

/** Editorial illustration: sun, humidity waves pressing down on a grain heap, a drying gate, and the 14% line. */
function Illustration({ label }: { label: string }) {
  const kernels: [number, number][] = []
  for (let row = 0; row < 6; row++) for (let i = 0; i <= row * 2 + 4; i++) kernels.push([200 - (row * 2 + 4) * 9 + i * 18, 330 - (5 - row) * 15])
  return (
    <svg viewBox="0 0 420 380" className="h-full w-full" role="img" aria-label={label}>
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#111315" strokeOpacity=".18" strokeWidth="1.2" /></pattern>
      </defs>
      <rect x="0.5" y="0.5" width="419" height="379" fill="none" stroke="#111315" strokeOpacity=".2" />
      <circle cx="318" cy="88" r="44" fill="#D97706" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return <line key={i} x1={318 + Math.cos(a) * 54} y1={88 + Math.sin(a) * 54} x2={318 + Math.cos(a) * 66} y2={88 + Math.sin(a) * 66} stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
      })}
      <g className="land-waves" fill="none" stroke="#166534" strokeWidth="2.2" strokeLinecap="round">
        {[150, 172, 194].map((y, k) => (
          <path key={y} d={`M${20 + k * 12} ${y} q 22 -14 44 0 t 44 0 t 44 0 t 44 0 t 44 0 t 44 0 t 44 0`} strokeOpacity={0.9 - k * 0.22} />
        ))}
      </g>
      <line x1="16" y1="346" x2="404" y2="346" stroke="#111315" strokeWidth="2" />
      <path d="M92 346 Q200 236 308 346 Z" fill="url(#hatch)" stroke="#111315" strokeWidth="1.5" />
      {kernels.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="6" ry="3.6" fill={i % 7 === 0 ? '#D97706' : '#F5F3EE'} stroke="#111315" strokeWidth="1.1" transform={`rotate(${(i * 37) % 60 - 30} ${x} ${y})`} />)}
      <line x1="16" y1="262" x2="404" y2="262" stroke="#B91C1C" strokeWidth="1.5" strokeDasharray="7 5" />
      <rect x="20" y="250" width="58" height="22" fill="#F5F3EE" stroke="#B91C1C" />
      <text x="28" y="265" fontSize="12" fontWeight="700" fill="#B91C1C" fontFamily="JetBrains Mono Variable, ui-monospace, monospace">14,0%</text>
      <g stroke="#111315" strokeWidth="2.5" fill="#F5F3EE">
        <rect x="334" y="232" width="10" height="114" />
        <rect x="384" y="232" width="10" height="114" />
        <rect x="328" y="222" width="72" height="12" fill="#166534" />
        {[252, 274, 296, 318].map((y) => <line key={y} x1="344" y1={y} x2="384" y2={y} strokeWidth="1.5" />)}
      </g>
    </svg>
  )
}

interface Props { live: boolean | null; onStart: () => void; onDemo: () => void; tools: ReactNode }

export default function Landing({ live, onStart, onDemo, tools }: Props) {
  const { T } = useI18n()
  const status = live === null ? [T.connecting, '#A8A29E'] : live ? [T.live, '#15803D'] : [T.offline, '#B45309']
  const why = [CloudSun, Cpu, Users].map((Icon, i) => [Icon, ...T.why[i]] as const)
  return (
    <div className="flex min-h-dvh flex-col bg-paper lg:h-dvh lg:overflow-hidden">
      <header className="flex items-center gap-2 border-b border-ink px-5 py-3 lg:px-10">
        <span className="font-serif text-[22px] font-bold tracking-tight">Tanora</span>
        <span className="num ml-auto mr-1 flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider text-muted" role="status" title={status[0]}><span className="h-1.5 w-1.5" style={{ background: status[1] }} aria-hidden /><span className="hidden sm:inline">{status[0]}</span></span>
        {tools}
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-5 py-8 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:px-10">
        <div>
          <p className="rise kicker !text-forest">{T.landKicker}</p>
          <h1 className="rise mt-4 font-serif text-[38px] font-bold leading-[1.05] tracking-[-0.02em] sm:text-[52px] lg:text-[58px]" style={{ animationDelay: '60ms' }}>
            {T.landTitle}
          </h1>
          <p className="rise mt-5 max-w-[48ch] text-[16px] leading-relaxed text-muted sm:text-[17px]" style={{ animationDelay: '120ms' }}>
            {T.landLede}
          </p>
          <div className="rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: '180ms' }}>
            <button type="button" onClick={onStart} className="inline-flex min-h-14 items-center gap-2 bg-forest px-7 text-[17px] font-bold text-white transition-transform hover:-translate-y-px">
              {T.landCta} <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" onClick={onDemo} className="min-h-11 text-[14px] font-semibold underline decoration-harvest decoration-2 underline-offset-4 hover:text-forest">
              {T.landDemo}
            </button>
          </div>
        </div>
        <div className="rise mx-auto aspect-[420/380] w-full max-w-[680px] lg:w-[min(100%,80dvh)] lg:max-w-none" style={{ animationDelay: '120ms' }}><Illustration label={T.landArt} /></div>
      </main>

      <section aria-label="Tanora" className="border-t border-ink">
        <ul className="mx-auto grid max-w-7xl sm:grid-cols-3 sm:divide-x divide-line lg:px-4">
          {why.map(([Icon, t, d]) => (
            <li key={t} className="flex gap-3 bg-paper px-5 py-4 lg:px-6">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden />
              <p className="text-[13.5px] leading-snug"><b>{t}.</b> <span className="text-muted">{d}</span></p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
