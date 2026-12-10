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
function tree(c: Ctx, x: number, y: number) { box(c, x + 6, y + 14, 4, 6, '#7a4a26'); box(c, x + 1, y + 3, 14, 12, '#2f8f4a'); box(c, x + 3, y, 10, 4, '#2f8f4a'); box(c, x + 3, y + 3, 5, 4, '#5fc06a') }
function gym(c: Ctx, x: number, y: number, flag: string, wave: number) {
  box(c, x - 2, y + 44, 68, 4, '#0003'); box(c, x, y + 14, 64, 32, '#f7f5ef'); box(c, x - 4, y + 4, 72, 12, flag); box(c, x, y, 64, 5, flag)
  box(c, x - 4, y + 14, 72, 2, '#0004'); box(c, x + 26, y + 28, 12, 18, INK); box(c, x + 8, y + 24, 10, 9, '#8fd0f0'); box(c, x + 46, y + 24, 10, 9, '#8fd0f0')
  box(c, x + 31, y - 20, 2, 20, INK); box(c, x + 33, y - 20 + wave, 14, 9, flag)
  c.fillStyle = '#fff'; c.font = 'bold 10px Archivo, sans-serif'; c.textAlign = 'center'; c.fillText('GYM', x + 32, y + 13)
}
function plaza(c: Ctx, flag: string, t: number) {
  box(c, 0, 0, W, H, '#8fd46f')
  for (let i = 0; i < 46; i++) box(c, (i * 53) % W, (i * 37) % H, 3, 2, '#79c25c')
  box(c, 104, 60, 32, 100, '#ead9a8'); box(c, 0, 104, W, 28, '#ead9a8')
  for (const [x, y] of [[4, 8], [26, 30], [4, 56], [206, 10], [220, 40], [196, 66], [8, 136], [40, 138], [176, 138], [214, 134]]) tree(c, x, y)
  gym(c, 88, 30, flag, Math.floor(t * 4) % 2)
}
function arena(c: Ctx) {
  box(c, 0, 0, W, 66, '#bfe8ff'); box(c, 0, 50, W, 20, '#7ac08a'); for (let x = -4; x < W; x += 22) box(c, x, 42, 16, 10, '#5faa70')
  box(c, 0, 66, W, H - 66, '#a7dc83'); for (let y = 72; y < H; y += 9) box(c, 0, y, W, 2, '#9bd176')
  const oval = (x: number, y: number, rx: number, ry: number) => { c.fillStyle = '#6fae55'; c.beginPath(); c.ellipse(x, y + 2, rx, ry, 0, 0, 7); c.fill(); c.fillStyle = '#ead9a8'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill() }
  oval(180, 82, 46, 10); oval(62, 146, 64, 13)
}

type Hud = { text: string; battle: boolean; a: number; b: number; ex: string }
const ease = (v: number) => Math.max(0, Math.min(1, v))

export default function Demo() {
  const cv = useRef<HTMLCanvasElement>(null)
  const [hud, setHud] = useState<Hud>({ text: '', battle: false, a: 0, b: 0, ex: 'DOMINADAS' })
  useEffect(() => {
    const c = cv.current!.getContext('2d')!
    const t0 = performance.now()
    const tick = () => {
      const all = (performance.now() - t0) / 1000, t = all % LOOP, dom = Math.floor(all / LOOP) % 2 === 0
      const ex = dom ? 'DOMINADAS' : 'PLANCHAS'
      c.imageSmoothingEnabled = false
      c.clearRect(0, 0, W, H)
      const battle = t >= 4.2 && t < 11.2
      const p = ease((t - 5.4) / 5)
      const a = Math.round(p * 24), b = Math.round(p * 17)
      let text: string
      if (!battle) {
        const won = t >= 11.2
        plaza(c, won && t > 12 ? '#e0242f' : '#1f5fe0', t)
        const w = ease(t / 2), step = t < 2 ? Math.floor(t * 8) % 2 : 0
        const jump = won ? Math.abs(Math.sin(t * 8)) * 6 : 0
        at(c, won ? 92 : w * 78 - 16, 92 - jump, 1.6, () => stand(c, '#e0242f', '#3a2416', step))
        if (!won || t < 12.4) at(c, won ? 140 + (t - 11.2) * 30 : W - w * 92, 92, 1.6, () => stand(c, '#1f5fe0', '#111', step))
        if (t > 2 && t < 3.4) { box(c, 72, 72, 10, 16, '#fff'); box(c, 76, 75, 3, 7, '#e0242f'); box(c, 76, 84, 3, 2, '#e0242f') }
        if (t > 3.5 && t < 4.2) for (let i = 0; i < 8; i++) { const q = ease((t - 3.5) / 0.6) * W; box(c, i % 2 ? W - q : 0, i * 20, q, 20, INK) }
        if (won && t > 12) for (let i = 0; i < 26; i++) box(c, (i * 47) % W, ((t - 12) * 60 + i * 31) % H, 3, 3, ['#e0242f', '#ffc91f', '#fff', '#17a35a'][i % 4])
        text = t < 2 ? 'Vas caminando por la plaza…' : t < 4.2 ? '¡Nico te desafía por el GYM DE LA PLAZA!' : t < 12 ? '¡Nico ya no puede más!' : '¡Ganaste! El gym de la plaza ahora es tuyo.'
      } else {
        arena(c)
        const go = t > 5.4 && t < 10.4
        const la = go ? Math.abs(Math.sin(t * 7)) : 0, lb = go ? Math.abs(Math.sin(t * 4.6)) : 0
        const f = dom ? hang : plank
        at(c, dom ? 166 : 160, dom ? 34 : 34, 1.4, () => f(c, '#1f5fe0', '#111', lb))
        at(c, dom ? 44 : 34, dom ? 62 : 58, 2.5, () => f(c, '#e0242f', '#3a2416', la))
        text = t < 5.4 ? `¡Desafío de ${ex}!` : t < 8 ? `¡Tú usas ${ex}!` : t < 10 ? '¡Es súper efectivo!' : `${a} contra ${b}. ¡Le ganaste a Nico!`
      }
      setHud(h => h.text === text && h.battle === battle && h.a === a && h.b === b ? h : { text, battle, a, b, ex })
    }
    tick()
    const id = setInterval(tick, 40)
    return () => clearInterval(id)
  }, [])
  return <div className="demo" role="img" aria-label="Demostración: dos personas se desafían a dominadas o planchas y quien gana se queda con el gym de la plaza">
    <canvas ref={cv} width={W} height={H} />
    {hud.battle && <>
      <div className="hud rival"><b>NICO</b><i><s style={{ width: `${100 - hud.a * 4}%` }} /></i><em>{hud.b} reps</em></div>
      <div className="hud you"><b>TÚ</b><i><s style={{ width: `${100 - hud.b * 2}%` }} /></i><em>{hud.a} reps</em></div>
    </>}
    <p>{hud.text}</p>
  </div>
}
