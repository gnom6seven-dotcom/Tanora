import { useI18n } from '../i18n'
import { useEffect, useRef } from 'react'
import L from 'leaflet'

interface Props {
  lat: number
  lon: number
  zoom?: number // fly to this zoom when the pin moves far or this value changes (GPS uses a close zoom)
  onPick: (lat: number, lon: number) => void
}

// Inline SVG pin: Leaflet's default marker PNGs break under bundlers, and this keeps the map self-contained.
const PIN = L.divIcon({
  className: '',
  iconSize: [34, 44],
  iconAnchor: [17, 42],
  html: `<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43s14-14.2 14-25A14 14 0 0 0 3 18c0 10.8 14 25 14 25z" fill="#111315"/><circle cx="17" cy="18" r="6.5" fill="#F59E0B"/></svg>`,
})
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function LocationMap({ lat, lon, zoom = 10, onPick }: Props) {
  const { T } = useI18n()
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const pin = useRef<L.Marker | null>(null)
  const pick = useRef(onPick)
  pick.current = onPick

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { center: [lat, lon], zoom: 10, zoomControl: false, attributionControl: true, scrollWheelZoom: true, touchZoom: true, dragging: true, doubleClickZoom: true })
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap',
    }).addTo(m)
    const mk = L.marker([lat, lon], { icon: PIN, draggable: true, keyboard: true, title: 'Drying site (drag to move)' }).addTo(m)
    mk.on('dragend', () => { const p = mk.getLatLng(); pick.current(p.lat, p.lng) })
    m.on('click', (e: L.LeafletMouseEvent) => pick.current(e.latlng.lat, e.latlng.lng))
    map.current = m
    pin.current = mk
    // Tiles render grey if the map mounts mid-animation or in a resized step; re-measure whenever the box changes.
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const m = map.current
    if (!m || !pin.current) return
    pin.current.setLatLng([lat, lon])
    const far = m.distance(m.getCenter(), [lat, lon]) > 3000
    if (!far && m.getZoom() >= zoom) return
    if (reduced()) m.setView([lat, lon], zoom)
    else m.flyTo([lat, lon], zoom, { duration: 1.2 })
  }, [lat, lon, zoom])

  return <div ref={el} className="h-full w-full" role="application" aria-label={T.mapHint} />
}
