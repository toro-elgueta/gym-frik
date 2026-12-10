import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView, { PLACES } from './MapView'
import Demo, { Duel, Party, type Pose } from './Demo'
import { db, TEAMS, TEAM_IDS, SECONDS, defense, beep, buzz, type Zone, type Capture, type Me, type Team } from './game'

type Rank = { alias: string; team: Team; reps: number }
const load = (): Me | null => { try { return JSON.parse(localStorage.getItem('gym-frik') || 'null') } catch { return null } }

function Plate({ team, size = 44 }: { team: Team; size?: number }) {
  return <span className={`plate t-${team}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>{TEAMS[team].emoji}</span>
}

function Join({ zones, onJoin }: { zones: Zone[]; onJoin: (m: Me) => void }) {
  const counts = useMemo(() => TEAM_IDS.map(t => zones.filter(z => z.team === t).length), [zones])
  const [picked, setPicked] = useState<Team | null>(null)
  const [random] = useState(() => TEAM_IDS[Math.floor(Math.random() * 4)])
  const [alias, setAlias] = useState('')
  const team = picked ?? random
  const name = alias.trim().replace(/\s+/g, ' ')
  return <div className={`join t-${team}`}>
    <form onSubmit={e => { e.preventDefault(); if (name.length > 1) onJoin({ alias: name, team }) }}>
      <h1>Conquista el gym</h1>
      <Demo />
      <p>Desafía a toda la sala y conquista las plazas de Santiago con reps de pulgar.</p>
      <input aria-label="Tu alias" placeholder="Tu alias" maxLength={12} value={alias} onChange={e => setAlias(e.target.value)} autoComplete="off" />
      <div className="teams" role="radiogroup" aria-label="Equipo">
        {TEAM_IDS.map((t, i) => <button type="button" role="radio" aria-checked={t === team} key={t} className={t === team ? 'on' : ''} onClick={() => { setPicked(t); beep(300 + i * 80) }}>
          <Plate team={t} size={58} /><b>{TEAMS[t].name}</b><small>{counts[i]} {counts[i] === 1 ? 'plaza' : 'plazas'}</small>
        </button>)}
      </div>
      <button className="go" disabled={name.length < 2}>Entrar a pelear</button>
    </form>
  </div>
}

const POSE: Record<number, Pose> = { 3: 'dominadas', 4: 'dominadas', 12: 'flexiones', 13: 'flexiones', 14: 'flexiones', 15: 'flexiones', 16: 'flexiones', 17: 'dominadas' }
const COLOR: Record<Team, string> = { rojo: '#e0242f', azul: '#1f5fe0', amarillo: '#ffc91f', verde: '#17a35a' }
const CHEERS = ['¡Dale!', '¡Uf, qué fuerza!', '¡Bestia!', '¡Imparable!', '¡Leyenda!']

function Battle({ zone, me, ranking, onClose }: { zone: Zone; me: Me; ranking: Rank[]; onClose: () => void }) {
  const [target] = useState(() => defense(zone, Date.now()))
  const [phase, setPhase] = useState<'ready' | 'count' | 'go' | 'sending' | 'won' | 'lost' | 'error'>('ready')
  const [count, setCount] = useState(3)
  const [reps, setReps] = useState(0)
  const [left, setLeft] = useState(SECONDS)
  const [def, setDef] = useState(target)
  const n = useRef(0)
  const attempt = useRef<Promise<{ data: unknown; error: unknown }> | null>(null)
  const { name, emoji, id, owner } = zone
  const place = PLACES[id]?.[0] ?? name

  const send = useCallback(async () => {
    setPhase('sending')
    const started = await attempt.current
    if (!started || started.error) return setPhase('error')
    const { data, error } = await db.rpc('conquer', { p_attempt: started.data, p_reps: Math.min(n.current, 110) })
    if (error) return setPhase('error')
    setDef(data.defense)
    setPhase(data.won ? 'won' : 'lost')
    if (data.won) { buzz([60, 40, 60, 40, 200]);[523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 180), i * 110)) }
    else { buzz(250); beep(160, 400, 'sawtooth') }
  }, [])

  useEffect(() => {
    if (phase !== 'count') return
    if (count === 0) { setPhase('go'); beep(900, 250); return }
    beep(440, 120)
    const t = setTimeout(() => setCount(c => c - 1), 650)
    return () => clearTimeout(t)
  }, [phase, count])

  useEffect(() => {
    if (phase !== 'go') return
    const end = performance.now() + SECONDS * 1000
    const t = setInterval(() => {
      const l = (end - performance.now()) / 1000
      setLeft(Math.max(0, l))
      if (l <= 0) { clearInterval(t); send() }
    }, 60)
    return () => clearInterval(t)
  }, [phase, send])

  const start = () => {
    attempt.current = Promise.resolve(db.rpc('start_attempt', { p_zone: id, p_alias: me.alias, p_team: me.team }))
    n.current = 0; setReps(0); setCount(3); setLeft(SECONDS); setPhase('count') }
  const rep = () => {
    if (phase !== 'go') return
    n.current++; setReps(n.current); buzz(12)
    beep(n.current > target ? 620 : 180 + n.current * 8, 60, 'triangle', 0.12)
  }
  const share = () => {
    const text = `Conquisté ${place} con ${reps} reps. ¿Me la robas?`
    const url = `${location.origin}/?reto=${id}`
    if (navigator.share) navigator.share({ title: 'Gym Frik', text, url }).catch(() => { })
    else navigator.clipboard?.writeText(`${text} ${url}`)
  }
  const rank = 1 + ranking.filter(r => r.reps > reps && !(r.alias === me.alias && r.team === me.team)).length
  const beating = reps > target

  return <div className={`battle t-${me.team} ${phase}`} onPointerDown={rep}>
    <header><span>{emoji} {name} en {place}</span>{phase !== 'go' && phase !== 'count' && <button onClick={onClose} aria-label="Cerrar">✕</button>}</header>
    {phase === 'go' && <div className="timer"><i style={{ transform: `scaleX(${left / SECONDS})` }} /></div>}

    {phase === 'ready' && <div className="center">
      <div className="big-emoji">{emoji}</div>
      <h2>{owner === me.alias && zone.team === me.team ? 'Es tuyo. Refuérzalo' : owner ? `Quítaselo a ${owner}` : 'Está libre'}</h2>
      <p>Haz más de <b>{target}</b> reps en {SECONDS} segundos. Cada toque es una rep.</p>
      <button className="go" onClick={start}>Empezar</button>
    </div>}

    {phase === 'count' && <div className="center"><div className="num" key={count}>{count || '¡YA!'}</div><p>Toca la pantalla lo más rápido que puedas</p></div>}

    {(phase === 'go' || phase === 'sending') && <div className="center">
      <div className="num" key={reps}>{reps}</div>
      <p className="goal">{beating ? '¡Ya es tuya! Sigue subiendo' : `Te faltan ${target + 1 - reps}`}</p>
      <div className="arena">
        <Duel reps={reps} target={target} left={left} total={SECONDS} pose={POSE[id] ?? 'sentadillas'} mine={COLOR[me.team]} theirs={zone.team && zone.team !== me.team ? COLOR[zone.team] : '#555'} />
        <div className="hud rival"><b>{owner ?? 'El gym'}</b><em>{Math.min(target, Math.floor(target * (SECONDS - left) / SECONDS))}</em><i><s style={{ width: `${Math.max(0, 100 - reps / (target + 1) * 100)}%` }} /></i></div>
        <div className="hud you"><b>{me.alias}</b><em>{reps}</em><i><s style={{ width: `${Math.min(100, reps / (target + 1) * 100)}%` }} /></i></div>
        {reps >= 10 && <span className="combo" key={Math.floor(reps / 10)}>{CHEERS[Math.min(4, Math.floor(reps / 10) - 1)]} x{Math.floor(reps / 10) * 10}</span>}
      </div>
    </div>}

    {phase === 'won' && <div className="center"><Party />
      <div className="stamp">{rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : emoji}</div>
      <h2>{place} es tu territorio</h2>
      <p>{reps} reps. {owner && owner !== me.alias ? `Se lo robaste a ${owner}.` : 'Defiéndelo: tu marca baja 1 rep cada 20 s.'}</p>
      <p className="rankline">Quedaste <b>nº {rank}</b> del ranking de reps</p>
      <button className="go" onClick={share}>Retar a alguien</button>
      <button className="ghost" onClick={onClose}>Volver al mapa</button>
    </div>}
    {phase === 'lost' && <div className="center">
      <div className="num">{reps}</div><h2>Te faltaron {def + 1 - reps}</h2><p>La marca a superar era {def}.</p>
      <button className="go" onClick={start}>Otra vez</button><button className="ghost" onClick={onClose}>Volver al mapa</button>
    </div>}
    {phase === 'error' && <div className="center"><h2>No se guardó tu intento</h2><p>Revisa tu conexión y prueba otra vez.</p><button className="go" onClick={start}>Intentar otra vez</button></div>}
  </div>
}

// La mejor marca de cada jugador, de mayor a menor
function addRanks(old: Rank[], more: Rank[]) {
  const m = new Map<string, Rank>()
  ;[...old, ...more].forEach(r => { const k = r.team + r.alias, o = m.get(k); if (!o || r.reps > o.reps) m.set(k, { alias: r.alias, team: r.team, reps: r.reps }) })
  return [...m.values()].sort((a, b) => b.reps - a.reps)
}

export default function App() {
  const [me, setMe] = useState<Me | null>(load)
  const [zones, setZones] = useState<Zone[]>([])
  const [feed, setFeed] = useState<Capture[]>([])
  const [ranking, setRanking] = useState<Rank[]>([])
  const [online, setOnline] = useState(1)
  const [now, setNow] = useState(Date.now())
  const [open, setOpen] = useState<Zone | null>(null)
  const [alert, setAlert] = useState<Capture | null>(null)
  const [flash, setFlash] = useState<number | null>(null)
  const meRef = useRef(me)
  meRef.current = me

  const refresh = useCallback(async () => {
    const [z, c, r] = await Promise.all([db.from('zones').select('*').order('id'), db.from('captures').select('*').order('id', { ascending: false }).limit(12), db.from('captures').select('alias,team,reps').order('reps', { ascending: false }).limit(200)])
    if (z.data) setZones(z.data)
    if (c.data) setFeed(c.data)
    if (r.data) setRanking(addRanks([], r.data as Rank[]))
  }, [])

  useEffect(() => {
    refresh()
    const ch = db.channel('gym', { config: { presence: { key: crypto.randomUUID() } } })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'zones' }, p => {
        const z = p.new as Zone
        setZones(zs => zs.map(o => o.id === z.id ? z : o)); setFlash(z.id)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'captures' }, p => {
        const c = p.new as Capture, m = meRef.current
        setFeed(f => [c, ...f.filter(o => o.id !== c.id)].slice(0, 12))
        setRanking(rs => addRanks(rs, [c]))
        if (m && c.prev_owner === m.alias && c.prev_team === m.team && c.alias !== m.alias) { setAlert(c); buzz([100, 60, 100]); beep(220, 300, 'sawtooth') }
      })
      .on('presence', { event: 'sync' }, () => setOnline(Math.max(1, Object.keys(ch.presenceState()).length)))
      .subscribe(s => { if (s === 'SUBSCRIBED') { ch.track({ on: true }); refresh() } })
    const t = setInterval(() => setNow(Date.now()), 2000)
    const vis = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); db.removeChannel(ch) }
  }, [refresh])

  useEffect(() => { if (flash === null) return; const t = setTimeout(() => setFlash(null), 1200); return () => clearTimeout(t) }, [flash])
  useEffect(() => { if (!alert) return; const t = setTimeout(() => setAlert(null), 8000); return () => clearTimeout(t) }, [alert])

  const reto = useRef(new URLSearchParams(location.search).get('reto'))
  useEffect(() => {
    if (!me || !zones.length || reto.current === null) return
    const z = zones.find(x => x.id === Number(reto.current)); reto.current = null
    if (z) setOpen(z)
  }, [me, zones])

  const score = TEAM_IDS.map(t => ({ t, n: zones.filter(z => z.team === t).length })).sort((a, b) => b.n - a.n)
  const players = useMemo(() => {
    const m = new Map<string, { alias: string; team: Team; n: number }>()
    zones.forEach(z => { if (!z.owner || !z.team) return; const k = z.team + z.owner; const p = m.get(k); if (p) p.n++; else m.set(k, { alias: z.owner, team: z.team, n: 1 }) })
    return [...m.values()]
  }, [zones])
  const zname = (id: number) => PLACES[id]?.[0] ?? 'una plaza'

  return <main>
    <header className="top">
      <strong>Gym Frik</strong>
      <span className="live">{online} {online === 1 ? 'jugando' : 'jugando'}</span>
      {me && <button className="who" onClick={() => setMe(null)} aria-label="Cambiar alias o equipo"><Plate team={me.team} size={30} />{me.alias}</button>}
    </header>

    <div className="score" aria-label="Plazas por equipo">
      {score.filter(s => s.n).map(s => <div key={s.t} className={`t-${s.t}`} style={{ flexGrow: s.n }}><b>{s.n}</b></div>)}
      {score.every(s => !s.n) && <div className="empty">Santiago está libre. Conquista la primera plaza</div>}
    </div>

    <section aria-label="Plazas de Santiago">
      {zones[9] && <button className={`auditorio ${zones[9].team ? 't-' + zones[9].team : ''} ${flash === 9 ? 'flash' : ''}`} onClick={() => { beep(260); setOpen(zones[9]) }}>
        <i>🎤</i><span><b>El Auditorio</b><small>{zones[9].owner ? `Lo domina ${zones[9].owner}. ¡Quítaselo!` : 'Nadie lo ha conquistado todavía'}</small></span><em>{defense(zones[9], now)}</em>
      </button>}
      <MapView zones={zones} now={now} me={me} flash={flash} onPick={z => { beep(260); setOpen(z) }} />
      <p className="hint">Toca una plaza y supera su número para conquistarla</p>
    </section>

    <div className="cols">
      <section><h2>¿Quién hace más reps?</h2>
        {ranking.length ? <ol className="rank">{ranking.slice(0, 10).map((p, i) => <li key={p.team + p.alias} className={`t-${p.team}`} style={{ animationDelay: `${i * 70}ms` }}>
          <strong>{['🥇', '🥈', '🥉'][i] ?? i + 1}</strong><span><u style={{ width: `${Math.max(8, p.reps / ranking[0].reps * 100)}%` }} /><q>{p.alias} · {players.find(x => x.alias === p.alias && x.team === p.team)?.n ?? 0} 🏟️</q></span><b>{p.reps}</b></li>)}</ol> : <p>Nadie todavía. Haz la primera marca.</p>}
      </section>
      <section><h2>Últimos robos</h2>
        {feed.length ? <ul>{feed.slice(0, 8).map(c => <li key={c.id}><Plate team={c.team} size={30} /><span><strong>{c.alias}</strong> {c.prev_owner && c.prev_owner !== c.alias ? <>le robó {zname(c.zone_id)} a <strong>{c.prev_owner}</strong></> : <>conquistó {zname(c.zone_id)}</>}</span><b>{c.reps}</b></li>)}</ul> : <p>Aún no hay conquistas.</p>}
      </section>
    </div>

    <section className="how"><h2>Así se pelea por un gym</h2><Demo /></section>

    {alert && !open && <button className={`alert t-${alert.team}`} onClick={() => { setOpen(zones.find(z => z.id === alert.zone_id) ?? null); setAlert(null) }}>
      <span><b>{alert.alias}</b> te robó {zname(alert.zone_id)}</span><u>Recupérala</u></button>}
    {open && me && <Battle zone={open} me={me} ranking={ranking} onClose={() => { setOpen(null); refresh() }} />}
    {!me && <Join zones={zones} onJoin={m => { localStorage.setItem('gym-frik', JSON.stringify(m)); setMe(m); beep(700, 150) }} />}
  </main>
}
