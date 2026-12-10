import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { defense, type Zone, type Me } from './game'

// Una plaza o parque de Santiago por zona (ubicación aproximada)
export const PLACES: [string, number, number][] = [
  ['Parque Forestal', -33.4358, -70.6425], ['Plaza Bogotá', -33.4625, -70.638], ['Plaza Italia', -33.4369, -70.6342],
  ['Plaza de Armas', -33.4378, -70.6505], ['Plaza Egaña', -33.4535, -70.571], ['Plaza Brasil', -33.4398, -70.6645], ['Plaza Yungay', -33.4375, -70.675],
  ['Quinta Normal', -33.443, -70.684], ["Parque O'Higgins", -33.464, -70.66], ['El Auditorio', -33.4645, -70.6106], ['Plaza Ñuñoa', -33.456, -70.5935], ['Parque Almagro', -33.451, -70.6505],
  ['Parque de los Reyes', -33.43, -70.661], ['Parque Bustamante', -33.4435, -70.6315], ['Plaza Tobalaba', -33.4185, -70.601], ['Parque Inés de Suárez', -33.4385, -70.6085],
  ['Plaza Las Lilas', -33.427, -70.593], ['Cerro San Cristóbal', -33.4255, -70.633], ['Parque Bicentenario', -33.4, -70.602],
]
const COLORS: Record<string, string> = { rojo: '#e0242f', azul: '#1f5fe0', amarillo: '#ffc91f', verde: '#17a35a' }
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

export default function MapView({ zones, now, me, flash, onPick }: { zones: Zone[]; now: number; me: Me | null; flash: number | null; onPick: (z: Zone) => void }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const pick = useRef(onPick)
  pick.current = onPick

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, minZoom: 11, maxZoom: 16 }).setView([-33.439, -70.634], 13)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [])

  useEffect(() => {
    const g = layer.current
    if (!g) return
    g.clearLayers()
    zones.forEach(z => {
      const p = PLACES[z.id]
      if (!p || z.id === 9) return // el Auditorio va destacado sobre el mapa
      const at: [number, number] = [p[1], p[2]], color = z.team ? COLORS[z.team] : '#2b2b2e'
      L.circle(at, { radius: 520, color, weight: 3, fillColor: color, fillOpacity: z.team ? 0.38 : 0.12, dashArray: z.team ? undefined : '5 6', interactive: false }).addTo(g)
      const mine = me && z.owner === me.alias && z.team === me.team
      L.marker(at, {
        title: `${p[0]}: ${z.name}`, alt: `${p[0]}, ${z.name}, ${z.owner ? 'de ' + z.owner : 'libre'}`, keyboard: true,
        icon: L.divIcon({
          className: '', iconSize: [46, 54], iconAnchor: [23, 50],
          html: `<div class="pin ${z.team ? 't-' + z.team : ''} ${flash === z.id ? 'flash' : ''} ${mine ? 'mine' : ''}"><i>${esc(z.emoji)}</i><b>${defense(z, now)}</b></div>${z.owner ? `<span class="pin-owner">${esc(z.owner)}</span>` : ''}`,
        }),
      }).on('click', () => pick.current(z)).addTo(g)
    })
  }, [zones, now, me, flash])

  return <div className="mapbox" ref={el} aria-label="Mapa de Santiago" />
}
