import { createClient } from '@supabase/supabase-js'

export const db = createClient(
  import.meta.env.VITE_SUPABASE_URL ?? 'https://wdzpohsfdlsmjwzapwok.supabase.co',
  // Clave pública: la seguridad la ponen las políticas RLS
  import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_0wUXltliRTFI4NhmYrM7Sw_HsJFNu2-',
)

export type Team = 'rojo' | 'azul' | 'amarillo' | 'verde'
export type Zone = { id: number; name: string; emoji: string; owner: string | null; team: Team | null; record: number; since: string }
export type Capture = { id: number; zone_id: number; alias: string; team: Team; reps: number; prev_owner: string | null; prev_team: Team | null }
export type Me = { alias: string; team: Team }

// Los colores oficiales de los discos olímpicos
export const TEAMS: Record<Team, { name: string; emoji: string; kg: number }> = {
  rojo: { name: 'Cóndores', emoji: '🦅', kg: 25 },
  azul: { name: 'Pumas', emoji: '🐾', kg: 20 },
  amarillo: { name: 'Quiltros', emoji: '🐶', kg: 15 },
  verde: { name: 'Huemules', emoji: '🦌', kg: 10 },
}
export const TEAM_IDS = Object.keys(TEAMS) as Team[]
export const ROWS = [3, 4, 5, 4, 3]
export const SECONDS = 8

export const defense = (z: Zone, now: number) =>
  Math.max(Math.min(10, z.record), z.record - Math.max(0, Math.floor((now - Date.parse(z.since)) / 20000)))

let ac: AudioContext | undefined
export function beep(freq: number, ms = 70, type: OscillatorType = 'square', vol = 0.05) {
  try {
    ac ??= new AudioContext()
    ac.resume()
    const o = ac.createOscillator(), g = ac.createGain()
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(vol, ac.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + ms / 1000)
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + ms / 1000)
  } catch { /* sin audio */ }
}
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* sin vibración */ } }
