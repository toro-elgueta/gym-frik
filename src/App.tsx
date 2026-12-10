import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { db, TEAMS, TEAM_IDS, ROWS, SECONDS, defense, beep, buzz, type Zone, type Capture, type Me, type Team } from './game'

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
      <h1>Conquista<br />el gym</h1>
      <p>Haz reps con el pulgar, roba máquinas y píntalas de tu color. Toda la sala juega en el mismo mapa.</p>
      <input aria-label="Tu alias" placeholder="Tu alias" maxLength={12} value={alias} onChange={e => setAlias(e.target.value)} autoComplete="off" />
      <div className="teams" role="radiogroup" aria-label="Equipo">
        {TEAM_IDS.map((t, i) => <button type="button" role="radio" aria-checked={t === team} key={t} className={t === team ? 'on' : ''} onClick={() => { setPicked(t); beep(300 + i * 80) }}>
          <Plate team={t} size={58} /><b>{TEAMS[t].name}</b><small>{counts[i]} {counts[i] === 1 ? 'máquina' : 'máquinas'}</small>
        </button>)}
      </div>
      <button className="go" disabled={name.length < 2}>Entrar a pelear</button>
    </form>
  </div>
}

function Battle({ zone, me, onClose }: { zone: Zone; me: Me; onClose: () => void }) {
  const [target] = useState(() => defense(zone, Date.now()))
  const [phase, setPhase] = useState<'ready' | 'count' | 'go' | 'sending' | 'won' | 'lost' | 'error'>('ready')
  const [count, setCount] = useState(3)
  const [reps, setReps] = useState(0)
  const [left, setLeft] = useState(SECONDS)
  const [def, setDef] = useState(target)
  const n = useRef(0)
  const attempt = useRef<Promise<{ data: unknown; error: unknown }> | null>(null)
  const { name, emoji, id, owner } = zone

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
    const text = `Le quité ${name} a todo el gym con ${reps} reps. ¿Me la robas?`
    const url = `${location.origin}/?reto=${id}`
    if (navigator.share) navigator.share({ title: 'Gym Frik', text, url }).catch(() => { })
    else navigator.clipboard?.writeText(`${text} ${url}`)
  }
  const up = reps % 2 === 1
  const beating = reps > target

  return <div className={`battle t-${me.team} ${phase}`} onPointerDown={rep}>
    <header><span>{emoji} {name}</span>{phase !== 'go' && phase !== 'count' && <button onClick={onClose} aria-label="Cerrar">✕</button>}</header>
    {phase === 'go' && <div className="timer"><i style={{ transform: `scaleX(${left / SECONDS})` }} /></div>}

    {phase === 'ready' && <div className="center">
      <div className="big-emoji">{emoji}</div>
      <h2>{owner === me.alias && zone.team === me.team ? 'Es tuya. Refuérzala' : owner ? `Quítasela a ${owner}` : 'Está libre'}</h2>
      <p>Haz más de <b>{target}</b> reps en {SECONDS} segundos. Cada toque es una rep.</p>
      <button className="go" onClick={start}>Empezar</button>
    </div>}

    {phase === 'count' && <div className="center"><div className="num" key={count}>{count || '¡YA!'}</div><p>Toca la pantalla lo más rápido que puedas</p></div>}

    {(phase === 'go' || phase === 'sending') && <div className="center">
      <div className="num" key={reps}>{reps}</div>
      <p className="goal">{beating ? '¡Ya es tuya! Sigue subiendo' : `Te faltan ${target + 1 - reps}`}</p>
      <svg className="lifter" viewBox="0 0 200 190" aria-hidden="true">
        <g className={up ? 'bar up' : 'bar'}>
          <rect x="10" y="66" width="180" height="6" rx="3" fill="#fff" />
          <rect x="18" y="40" width="13" height="58" rx="5" fill="#1b1b1d" /><rect x="34" y="50" width="9" height="38" rx="4" fill="#1b1b1d" />
          <rect x="169" y="40" width="13" height="58" rx="5" fill="#1b1b1d" /><rect x="157" y="50" width="9" height="38" rx="4" fill="#1b1b1d" />
        </g>
        <g stroke="#1b1b1d" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={up ? 'M100 96 L72 72 L70 30' : 'M100 96 L66 100 L70 72'} /><path d={up ? 'M100 96 L128 72 L130 30' : 'M100 96 L134 100 L130 72'} />
          <path d="M100 92 V132" strokeWidth="22" /><path d={up ? 'M100 134 L84 156 L80 182 M100 134 L116 156 L120 182' : 'M100 134 L70 150 L78 182 M100 134 L130 150 L122 182'} />
        </g>
        <circle cx="100" cy="62" r="17" fill="#1b1b1d" />
      </svg>
    </div>}

    {phase === 'won' && <div className="center">
      <div className="stamp">{emoji}</div>
      <h2>{name} es tuya</h2>
      <p>{reps} reps. {owner && owner !== me.alias ? `Se la robaste a ${owner}.` : 'Defiéndela: tu marca baja 1 rep cada 20 s.'}</p>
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

export default function App() {
  const [me, setMe] = useState<Me | null>(load)
  const [zones, setZones] = useState<Zone[]>([])
  const [feed, setFeed] = useState<Capture[]>([])
  const [online, setOnline] = useState(1)
  const [now, setNow] = useState(Date.now())
  const [open, setOpen] = useState<Zone | null>(null)
  const [alert, setAlert] = useState<Capture | null>(null)
  const [flash, setFlash] = useState<number | null>(null)
  const meRef = useRef(me)
  meRef.current = me

  const refresh = useCallback(async () => {
    const [z, c] = await Promise.all([db.from('zones').select('*').order('id'), db.from('captures').select('*').order('id', { ascending: false }).limit(12)])
    if (z.data) setZones(z.data)
    if (c.data) setFeed(c.data)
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
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 8)
  }, [zones])
  const zname = (id: number) => zones.find(z => z.id === id)?.name ?? 'una máquina'

  let i = 0
  return <main>
    <header className="top">
      <strong>Gym Frik</strong>
      <span className="live">{online} {online === 1 ? 'jugando' : 'jugando ahora'}</span>
      {me && <button className="who" onClick={() => setMe(null)} aria-label="Cambiar alias o equipo"><Plate team={me.team} size={30} />{me.alias}</button>}
    </header>

    <div className="score" aria-label="Máquinas por equipo">
      {score.filter(s => s.n).map(s => <div key={s.t} className={`t-${s.t}`} style={{ flexGrow: s.n }}><b>{s.n}</b></div>)}
      {score.every(s => !s.n) && <div className="empty">El gym está libre. Sé el primero en conquistar</div>}
    </div>

    <section className="map" aria-label="Mapa del gym">
      {ROWS.map((n, r) => <div className="row" key={r}>
        {Array.from({ length: n }, () => {
          const z = zones[i++]
          if (!z) return <span key={'x' + i} className="hex" />
          return <button key={z.id} className={`hex ${z.team ? 't-' + z.team : ''} ${flash === z.id ? 'flash' : ''} ${me && z.owner === me.alias && z.team === me.team ? 'mine' : ''}`}
            onClick={() => { beep(260); setOpen(z) }} aria-label={`${z.name}, ${z.owner ? 'de ' + z.owner : 'libre'}, marca ${defense(z, now)}`}>
            <em>{z.emoji}</em><b>{defense(z, now)}</b><small>{z.owner ?? 'libre'}</small>
          </button>
        })}
      </div>)}
      <p className="hint">Toca una máquina y supera su número para conquistarla</p>
    </section>

    <div className="cols">
      <section><h2>Los más fuertes</h2>
        {players.length ? <ol>{players.map(p => <li key={p.team + p.alias}><Plate team={p.team} size={30} /><span>{p.alias}</span><b>{p.n}</b></li>)}</ol> : <p>Nadie todavía.</p>}
      </section>
      <section><h2>Últimos robos</h2>
        {feed.length ? <ul>{feed.slice(0, 8).map(c => <li key={c.id}><Plate team={c.team} size={30} /><span><strong>{c.alias}</strong> {c.prev_owner && c.prev_owner !== c.alias ? <>le robó {zname(c.zone_id)} a <strong>{c.prev_owner}</strong></> : <>conquistó {zname(c.zone_id)}</>}</span><b>{c.reps}</b></li>)}</ul> : <p>Aún no hay conquistas.</p>}
      </section>
    </div>

    {alert && !open && <button className={`alert t-${alert.team}`} onClick={() => { setOpen(zones.find(z => z.id === alert.zone_id) ?? null); setAlert(null) }}>
      <span><b>{alert.alias}</b> te robó {zname(alert.zone_id)}</span><u>Recupérala</u></button>}
    {open && me && <Battle zone={open} me={me} onClose={() => { setOpen(null); refresh() }} />}
    {!me && <Join zones={zones} onJoin={m => { localStorage.setItem('gym-frik', JSON.stringify(m)); setMe(m); beep(700, 150) }} />}
  </main>
}
