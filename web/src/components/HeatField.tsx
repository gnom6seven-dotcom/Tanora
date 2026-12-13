import { useEffect, useRef } from 'react'

// Static, seeded heat-contour lines behind the intro strip. Drawn once: no animation loop, nothing for mobile to pay for.
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

export default function HeatField() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = c.clientWidth, h = c.clientHeight
      c.width = w * dpr; c.height = h * dpr
      const g = c.getContext('2d')!
      g.scale(dpr, dpr)
      g.clearRect(0, 0, w, h)
      const r = rng(1810)
      const lines = w < 640 ? 9 : 16
      for (let i = 0; i < lines; i++) {
        const base = (h / lines) * i + 8
        const a1 = 4 + r() * 10, f1 = 0.004 + r() * 0.006, p1 = r() * 6
        const a2 = 2 + r() * 6, f2 = 0.011 + r() * 0.01
        g.beginPath()
        for (let x = 0; x <= w; x += 6) {
          const rise = Math.exp(-((x - w * 0.72) ** 2) / (2 * (w * 0.18) ** 2)) * 18 // warm bulge, like a midday peak
          const y = base - rise + Math.sin(x * f1 + p1) * a1 + Math.sin(x * f2) * a2
          x === 0 ? g.moveTo(x, y) : g.lineTo(x, y)
        }
        g.strokeStyle = `rgba(${194 + i * 3}, ${65 + i * 5}, 12, ${0.07 + (i / lines) * 0.1})`
        g.lineWidth = 1
        g.stroke()
      }
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(c)
    return () => ro.disconnect()
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
}
