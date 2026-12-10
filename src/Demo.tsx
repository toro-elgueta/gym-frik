import { useEffect, useRef, useState } from 'react'

const W = 240, H = 160, LOOP = 15
type Ctx = CanvasRenderingContext2D
const INK = '#1b1b1d', SKIN = '#e8b48a'

// Arte pixelado original, dibujado a rectángulos
function box(c: Ctx, x: number, y: number, w: number, h: number, f: string) { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
function at(c: Ctx, x: number, y: number, k: number, fn: () => void) { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(k, k); fn(); c.restore() }

function stand(c: Ctx, shirt: string, hair: string, step: number) {
  box(c, 1, 21, 14, 2, '#0003')
  box(c, 4, 0, 8, 4, hair); box(c, 3, 1, 1, 4, hair); box(c, 12, 1, 1, 4, hair)
  box(c, 4, 4, 8, 4, SKIN); box(c, 5, 5, 2, 2, INK); box(c, 9, 5, 2, 2, INK)
  box(c, 4, 8, 8, 7, shirt); box(c, 2, 9, 2, 5, SKIN); box(c, 12, 9, 2, 5, SKIN)
  box(c, 5, 15, 2, step ? 6 : 4, INK); box(c, 9, 15, 2, step ? 4 : 6, INK)
}
function hang(c: Ctx, shirt: string, hair: string, lift: number) {
  const d = Math.round((1 - lift) * 8)
  box(c, -6, -2, 28, 2, INK); box(c, -6, -2, 2, 36, INK); box(c, 20, -2, 2, 36, INK)
  box(c, 2, -3, 2, 10 + d, SKIN); box(c, 12, -3, 2, 10 + d, SKIN)
  at(c, 0, d - 2, 1, () => {
    box(c, 4, 0, 8, 4, hair); box(c, 4, 4, 8, 4, SKIN); box(c, 5, 5, 2, 2, INK); box(c, 9, 5, 2, 2, INK)
    box(c, 3, 8, 10, 8, shirt); box(c, 5, 16, 2, 7, INK); box(c, 9, 16, 2, 7, INK)
  })
}
function plank(c: Ctx, shirt: string, hair: string, lift: number) {
  const d = Math.round((1 - lift) * 3)
  box(c, -8, 31, 34, 2, '#0003')
  box(c, 18, 24 + d, 3, 7 - d, SKIN); box(c, 16, 30, 7, 2, SKIN)
  box(c, 6, 19 + d, 15, 6, shirt); box(c, -6, 21 + d, 12, 4, INK); box(c, -8, 25, 3, 6, INK)
  box(c, 20, 14 + d, 8, 7, SKIN); box(c, 20, 12 + d, 8, 4, hair); box(c, 25, 17 + d, 2, 2, INK)
}
function squat(c: Ctx, shirt: string, hair: string, lift: number) {
  const d = Math.round((1 - lift) * 6)
  box(c, -4, 30, 24, 2, '#0003')
  at(c, 0, d, 1, () => {
    box(c, 4, 0, 8, 4, hair); box(c, 4, 4, 8, 4, SKIN); box(c, 5, 5, 2, 2, INK); box(c, 9, 5, 2, 2, INK)
    box(c, 3, 8, 10, 9, shirt); box(c, 0, 7, 3, 4, SKIN); box(c, 13, 7, 3, 4, SKIN)
    box(c, -9, 8, 34, 2, '#ddd'); box(c, -9, 3, 3, 12, INK); box(c, 22, 3, 3, 12, INK); box(c, -12, 5, 3, 8, shirt); box(c, 25, 5, 3, 8, shirt)
  })
  const h = 13 - d, o = Math.round(d / 2)
  box(c, 4 - o, 17 + d, 3, h, INK); box(c, 9 + o, 17 + d, 3, h, INK); box(c, 2 - o, 29, 5, 2, INK); box(c, 9 + o, 29, 5, 2, INK)
}
export type Pose = 'dominadas' | 'flexiones' | 'sentadillas'
const POSES = { dominadas: hang, flexiones: plank, sentadillas: squat }
const HUES = ['#e0242f', '#1f5fe0', '#ffc91f', '#17a35a', '#f7f5ef', '#e07ab8']

function auditorium(c: Ctx, t: number, hype: number) {
  box(c, 0, 0, W, 78, '#2a2340')
  for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) {
    const x = i * 14 - (r % 2) * 7, y = 32 + r * 14 - (hype ? Math.abs(Math.sin(t * 6 + i * 1.7 + r)) * 4 : 0)
    box(c, x, y + 7, 10, 10, HUES[(i * 5 + r * 3) % 6]); box(c, x + 2, y, 6, 7, ['#e8b48a', '#c98d62', '#8d5a3a'][(i + r) % 3]); box(c, x + 2, y - 1, 6, 2, INK)
    if (hype && (i + r) % 4 === 0) { box(c, x - 1, y, 2, 8, '#e8b48a'); box(c, x + 9, y, 2, 8, '#e8b48a') }
  }
  box(c, 0, 0, W, 10, '#a3182a'); for (let i = 0; i < 20; i++) box(c, i * 12, 10, 8, 4, '#a3182a')
  box(c, 0, 0, 14, 78, '#c2202f'); box(c, W - 14, 0, 14, 78, '#c2202f'); box(c, 5, 0, 3, 78, '#8f1422'); box(c, W - 9, 0, 3, 78, '#8f1422')
  box(c, 122, 12, 88, 14, '#ffc91f'); c.fillStyle = INK; c.font = 'bold 10px Archivo, sans-serif'; c.textAlign = 'center'; c.fillText('AUDITORIO', 166, 23)
  box(c, 0, 76, W, 4, '#7a4a26'); box(c, 0, 80, W, H - 80, '#c98d4e'); for (let y = 90; y < H; y += 12) box(c, 0, y, W, 1, '#a9713a')
  c.globalAlpha = 0.16; c.fillStyle = '#fff6c0'
  for (const [o, x] of [[60, 60 + Math.sin(t * 1.6) * 24], [180, 180 - Math.sin(t * 1.6) * 24]]) { c.beginPath(); c.moveTo(o - 4, 0); c.lineTo(o + 4, 0); c.lineTo(x + 40, H); c.lineTo(x - 40, H); c.fill() }
  c.globalAlpha = 1
}
function confetti(c: Ctx, t: number) { for (let i = 0; i < 44; i++) box(c, (i * 47 + Math.sin(t * 3 + i) * 5 + W) % W, (t * 70 + i * 31) % H, 3, 3, HUES[i % 6]) }
function duel(c: Ctx, t: number, pose: Pose, mine: string, theirs: string, la: number, lb: number) {
  auditorium(c, t, 1)
  const oval = (x: number, y: number, rx: number, ry: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill() }
  oval(184, 98, 44, 9, theirs); oval(184, 98, 39, 7, '#f0dca8'); oval(66, 147, 64, 12, mine); oval(66, 147, 58, 9, '#f0dca8')
  const f = POSES[pose]
  at(c, pose === 'flexiones' ? 170 : 173, 54, 1.4, () => f(c, theirs, '#111', lb))
  at(c, pose === 'flexiones' ? 40 : 46, 70, 2.4, () => f(c, mine, '#3a2416', la))
}

// Pelea real: tus toques mueven a tu personaje y el rival marca el ritmo a vencer
export function Duel({ reps, target, left, total, pose, mine, theirs }: { reps: number; target: number; left: number; total: number; pose: Pose; mine: string; theirs: string }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const s = useRef({ reps, left, hit: 0 })
  if (s.current.reps !== reps) s.current.hit = performance.now()
  s.current.reps = reps; s.current.left = left
  useEffect(() => {
    const c = cv.current!.getContext('2d')!
    c.imageSmoothingEnabled = false
    const id = setInterval(() => {
      const now = performance.now(), t = now / 1000, q = (now - s.current.hit) / 130
      const la = q < 1 ? Math.sin(q * Math.PI) : 0
      const lb = s.current.left > 0 ? Math.abs(Math.sin((total - s.current.left) / total * target * Math.PI)) : 0
      duel(c, t, pose, mine, theirs, la, lb)
      if (q < 1) for (let i = 0; i < 6; i++) box(c, 66 + Math.cos(i) * (20 + q * 40), 100 + Math.sin(i) * (20 + q * 30), 4, 4, '#fff6c0')
      if (s.current.reps > target) confetti(c, t)
    }, 33)
    return () => clearInterval(id)
  }, [pose, mine, theirs, target, total])
  return <canvas className="duel" ref={cv} width={W} height={H} aria-hidden="true" />
}

// Lluvia de confeti a pantalla completa
export function Party() {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = cv.current!.getContext('2d')!, t0 = performance.now()
    const id = setInterval(() => { c.clearRect(0, 0, 120, 240); const t = (performance.now() - t0) / 1000; for (let i = 0; i < 60; i++) box(c, (i * 47 + Math.sin(t * 3 + i) * 6 + 120) % 120, (t * 80 + i * 37) % 260 - 10, 3, 3, HUES[i % 6]) }, 40)
    return () => clearInterval(id)
  }, [])
  return <canvas className="party" ref={cv} width={120} height={240} aria-hidden="true" />
}

type Hud = { text: string; battle: boolean; a: number; b: number; ex: string }
const ease = (v: number) => Math.max(0, Math.min(1, v))

export default function Demo() {
  const cv = useRef<HTMLCanvasElement>(null)
  const [hud, setHud] = useState<Hud>({ text: '', battle: false, a: 0, b: 0, ex: 'FLEXIONES' })
  useEffect(() => {
    const c = cv.current!.getContext('2d')!
    const t0 = performance.now()
    const tick = () => {
      const all = (performance.now() - t0) / 1000, t = all % LOOP, dom = Math.floor(all / LOOP) % 2 === 0
      const ex = dom ? 'FLEXIONES' : 'SENTADILLAS'
      c.imageSmoothingEnabled = false
      c.clearRect(0, 0, W, H)
      const battle = t >= 4.2 && t < 11.2
      const p = ease((t - 5.4) / 5)
      const a = Math.round(p * 24), b = Math.round(p * 17)
      let text: string
      if (!battle) {
        const won = t >= 11.2
        auditorium(c, t, t > 2 ? 1 : 0)
        const w = ease(t / 2), step = t < 2 ? Math.floor(t * 8) % 2 : 0
        const jump = won ? Math.abs(Math.sin(t * 8)) * 6 : 0
        at(c, won ? 96 : w * 78 - 24, 86 - jump, 2.4, () => stand(c, '#e0242f', '#3a2416', step))
        if (!won || t < 12.4) at(c, won ? 140 + (t - 11.2) * 30 : W - w * 92, 86, 2.4, () => stand(c, '#1f5fe0', '#111', step))
        if (t > 2 && t < 3.4) { box(c, 66, 64, 12, 18, '#fff'); box(c, 70, 67, 4, 8, '#e0242f'); box(c, 70, 77, 4, 3, '#e0242f') }
        if (t > 3.5 && t < 4.2) for (let i = 0; i < 8; i++) { const q = ease((t - 3.5) / 0.6) * W; box(c, i % 2 ? W - q : 0, i * 20, q, 20, INK) }
        if (won && t > 12) confetti(c, t)
        text = t < 2 ? 'Subes al escenario del auditorio…' : t < 4.2 ? '¡Nico te desafía delante de todos!' : t < 12 ? '¡Nico ya no puede más!' : '¡Ganaste! Eres el nº 1 del ranking.'
      } else {
        const go = t > 5.4 && t < 10.4
        const la = go ? Math.abs(Math.sin(t * 7)) : 0, lb = go ? Math.abs(Math.sin(t * 4.6)) : 0
        duel(c, t, dom ? 'flexiones' : 'sentadillas', '#e0242f', '#1f5fe0', la, lb)
        text = t < 5.4 ? `¡Desafío de ${ex}!` : t < 8 ? `¡Tú usas ${ex}!` : t < 10 ? '¡Es súper efectivo!' : `${a} contra ${b}. ¡Le ganaste a Nico!`
      }
      setHud(h => h.text === text && h.battle === battle && h.a === a && h.b === b ? h : { text, battle, a, b, ex })
    }
    tick()
    const id = setInterval(tick, 40)
    return () => clearInterval(id)
  }, [])
  return <div className="demo" role="img" aria-label="Demostración: dos personas se desafían a flexiones o sentadillas en el auditorio y quien gana queda primero en el ranking">
    <canvas ref={cv} width={W} height={H} />
    {hud.battle && <>
      <div className="hud rival"><b>NICO</b><i><s style={{ width: `${100 - hud.a * 4}%` }} /></i><em>{hud.b} reps</em></div>
      <div className="hud you"><b>TÚ</b><i><s style={{ width: `${100 - hud.b * 2}%` }} /></i><em>{hud.a} reps</em></div>
    </>}
    <p>{hud.text}</p>
  </div>
}
