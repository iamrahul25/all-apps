import { AudioLines, Link2, ListMusic, Pause, Play, Plus, Repeat, Repeat1, Search, Shuffle, SkipBack, SkipForward, Trash2, Upload, Volume1, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addCategory, addTrack, cycleRepeat, formatTime, getAnalyser, getMusicState, getPosition, next, prev, removeCategory, removeTrack, scrubEnd, scrubMove, scrubStart, seek, setRpm, setVolume, toggleCrackle, togglePlay, toggleShuffle, playTrack, useMusic, type Art, type Track } from '../lib/music'
import '../music.css'

// ---------- Generative album art ----------
function seeded(seed: number) {
  let s = seed * 9301 + 49297
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}

export function AlbumArt({ art, id, ring = false }: { art: Art; id: string; ring?: boolean }) {
  const { hue, hue2, motif } = art
  const rand = seeded(hue * 7 + hue2)
  const gid = `art-${id}`
  const light = `hsl(${hue} 85% 78%)`
  const mid = `hsl(${hue} 70% 58%)`
  const deep = `hsl(${hue2} 60% 22%)`
  const accent = `hsl(${hue2} 80% 64%)`
  let body: React.ReactNode
  switch (motif) {
    case 'moon':
      body = <><circle cx="62" cy="38" r="20" fill={light} opacity=".95" /><circle cx="70" cy="32" r="17" fill={deep} opacity=".55" />{Array.from({ length: 22 }, (_, i) => <circle key={i} cx={rand() * 100} cy={rand() * 60} r={rand() * 0.9 + 0.3} fill="#fff" opacity={rand() * 0.7 + 0.3} />)}<path d="M0 78 Q25 66 50 76 T100 72 V100 H0Z" fill={deep} opacity=".85" /></>
      break
    case 'sun':
      body = <><circle cx="50" cy="52" r="26" fill={`url(#${gid}-sun)`} />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x="20" y={56 + i * 4.6} width="60" height={1.2 + i * 0.5} fill={deep} />)}<path d="M0 78 H100 V100 H0Z" fill={deep} />{[10, 30, 50, 70, 90].map((x) => <line key={x} x1={x} y1="78" x2={50 + (x - 50) * 2.4} y2="100" stroke={accent} strokeWidth=".5" opacity=".7" />)}<line x1="0" y1="86" x2="100" y2="86" stroke={accent} strokeWidth=".5" opacity=".6" /><line x1="0" y1="94" x2="100" y2="94" stroke={accent} strokeWidth=".5" opacity=".6" /></>
      break
    case 'waves':
      body = <>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-5 ${40 + i * 10} Q 15 ${32 + i * 10 + rand() * 6} 35 ${40 + i * 10} T 75 ${40 + i * 10} T 115 ${40 + i * 10} V110 H-5Z`} fill={i % 2 ? deep : mid} opacity={0.35 + i * 0.1} />)}<circle cx="74" cy="24" r="9" fill={light} /></>
      break
    case 'stars': {
      const pts = Array.from({ length: 7 }, () => [15 + rand() * 70, 15 + rand() * 60])
      body = <>{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={rand() * 100} cy={rand() * 100} r={rand() * 0.8 + 0.2} fill="#fff" opacity={rand()} />)}<polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={light} strokeWidth=".5" opacity=".8" />{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill={light} />)}<path d="M0 84 L22 70 L38 80 L60 64 L82 78 L100 70 V100 H0Z" fill={deep} /></>
      break
    }
    case 'rings':
      body = <>{[34, 27, 20, 13, 6].map((r, i) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={i % 2 ? accent : light} strokeWidth={1.2 + i * 0.4} opacity={0.4 + i * 0.12} />)}<circle cx="50" cy="16" r="3" fill={light} /><circle cx="80" cy="62" r="2" fill={accent} /></>
      break
    case 'peaks':
      body = <><circle cx="30" cy="34" r="12" fill={light} opacity=".9" /><path d="M0 72 L20 46 L34 60 L54 32 L76 58 L88 48 L100 60 V100 H0Z" fill={mid} opacity=".75" /><path d="M0 84 L18 66 L40 80 L62 58 L84 78 L100 70 V100 H0Z" fill={deep} /></>
      break
    case 'bloom':
      body = <><g transform="translate(50 50)">{Array.from({ length: 10 }, (_, i) => <ellipse key={i} rx="7" ry="24" transform={`rotate(${i * 36}) translate(0 -14)`} fill={i % 2 ? mid : light} opacity=".75" />)}<circle r="8" fill={deep} /><circle r="3.5" fill={accent} /></g></>
      break
    case 'grid':
      body = <>{Array.from({ length: 9 }, (_, i) => <line key={`h${i}`} x1="0" x2="100" y1={50 + i * i * 0.7} y2={50 + i * i * 0.7} stroke={accent} strokeWidth=".6" opacity=".7" />)}{Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={50 + (i - 5) * 4} y1="50" x2={50 + (i - 5) * 24} y2="110" stroke={accent} strokeWidth=".6" opacity=".7" />)}<path d="M0 50 L14 36 L26 44 L40 28 L56 44 L70 32 L86 42 L100 34 V50 H0Z" fill={deep} /><circle cx="50" cy="30" r="12" fill={light} opacity=".85" /></>
      break
  }
  return <svg className="album-art" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id={`${gid}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={`hsl(${hue} 65% 52%)`} /><stop offset="1" stopColor={`hsl(${hue2} 60% 26%)`} /></linearGradient>
      <linearGradient id={`${gid}-sun`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`hsl(${hue + 40} 95% 70%)`} /><stop offset="1" stopColor={`hsl(${hue} 90% 58%)`} /></linearGradient>
      <path id={`${gid}-curve`} d="M50 50 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" />
    </defs>
    <rect width="100" height="100" fill={`url(#${gid}-bg)`} />
    {body}
    {ring && <><circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth=".6" /><text className="label-curve"><textPath href={`#${gid}-curve`}>RK TAPES ✦ SIDE A ✦ 33⅓ RPM ✦ STEREO ✦ RK TAPES ✦ SIDE A ✦</textPath></text></>}
  </svg>
}

// ---------- Turntable ----------
const REST = -4, START = 7, SWEEP = 21

function Turntable({ track }: { track: Track | null }) {
  const music = useMusic()
  const vinylRef = useRef<HTMLDivElement>(null)
  const armRef = useRef<SVGGElement>(null)
  const shadowRef = useRef<SVGGElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ last: number; moved: number; started: number } | null>(null)
  const phys = useRef({ angle: 0, vel: 0, arm: REST, lift: 1 })

  useEffect(() => {
    let raf = 0, last = performance.now()
    const bins = new Uint8Array(128)
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const s = getMusicState(), p = phys.current
      const target = s.playing && !s.scrubbing && !drag.current ? (s.rpm === 45 ? 270 : 200) : 0
      p.vel += (target - p.vel) * (1 - Math.exp(-dt * (target > p.vel ? 2.4 : 1.5)))
      if (!drag.current) p.angle = (p.angle + p.vel * dt) % 360
      if (vinylRef.current) vinylRef.current.style.transform = `rotate(${p.angle}deg)`
      const progress = s.duration ? Math.min(1, getPosition() / s.duration) : 0
      const armTarget = s.playing && s.currentId ? START + progress * SWEEP : REST
      p.arm += (armTarget - p.arm) * (1 - Math.exp(-dt * 3.2))
      p.lift += ((s.needleDown ? 0 : 1) - p.lift) * (1 - Math.exp(-dt * 8))
      armRef.current?.setAttribute('transform', `rotate(${p.arm.toFixed(3)} 90 10)`)
      shadowRef.current?.setAttribute('transform', `translate(${1 + p.lift * 2.2} ${1.4 + p.lift * 2.6}) rotate(${p.arm.toFixed(3)} 90 10)`)
      if (shadowRef.current) shadowRef.current.style.opacity = String(0.55 - p.lift * 0.25)

      const cv = canvasRef.current, an = getAnalyser()
      if (cv) {
        const g = cv.getContext('2d')!
        const w = cv.width, h = cv.height
        g.clearRect(0, 0, w, h)
        if (an) {
          an.getByteFrequencyData(bins)
          const cx = w * 0.46, cy = h * 0.54, r0 = w * 0.405
          const bars = 72
          const hue = s.tracks.find((t) => t.id === s.currentId)?.art.hue ?? 220
          g.lineCap = 'round'
          g.lineWidth = Math.max(2, w / 220)
          for (let i = 0; i < bars; i++) {
            const mirror = i < bars / 2 ? i : bars - 1 - i
            const v = bins[2 + Math.floor(mirror * 1.4)] / 255
            const len = v * v * w * 0.07
            if (len < 0.5) continue
            const a = (i / bars) * Math.PI * 2 - Math.PI / 2
            g.strokeStyle = `hsla(${hue}, 90%, ${62 + v * 18}%, ${0.25 + v * 0.6})`
            g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len)); g.stroke()
          }
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const box = boxRef.current, cv = canvasRef.current
    const ro = new ResizeObserver(() => { if (box && cv) { const d = Math.min(2, devicePixelRatio); cv.width = box.clientWidth * d; cv.height = box.clientHeight * d } })
    if (box) ro.observe(box)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  const pointerAngle = (e: React.PointerEvent) => {
    const r = vinylRef.current!.getBoundingClientRect()
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI
  }
  const onDown = (e: React.PointerEvent) => {
    if (!track) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { last: pointerAngle(e), moved: 0, started: performance.now() }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const a = pointerAngle(e)
    let delta = a - d.last
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    d.last = a
    d.moved += Math.abs(delta)
    if (d.moved > 4 && !getMusicState().scrubbing) scrubStart()
    if (getMusicState().scrubbing) { phys.current.angle += delta; scrubMove(delta / (getMusicState().rpm === 45 ? 270 : 200)) }
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (getMusicState().scrubbing) scrubEnd()
    else if (d.moved <= 4 && performance.now() - d.started < 400) togglePlay()
  }

  return <div className={`deck${music.playing ? ' is-playing' : ''}`} ref={boxRef}>
    <canvas className="deck-viz" ref={canvasRef} aria-hidden="true" />
    <div className="platter" aria-hidden="true" />
    <div className="vinyl-slot" key={track?.id ?? 'empty'}>
      <div className={`vinyl${track ? '' : ' is-empty'}`} ref={vinylRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} role="button" tabIndex={-1} aria-label={track ? 'Drag to scratch, tap to play or pause' : 'No record loaded'}>
        <span className="vinyl-grooves" />
        <span className="vinyl-label">{track ? <AlbumArt art={track.art} id={`deck-${track.id}`} ring /> : <span className="label-blank">RK</span>}</span>
        <span className="vinyl-spindle" />
      </div>
      <span className="vinyl-sheen" aria-hidden="true" />
    </div>
    <svg className="tonearm" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="arm-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8e9299" /><stop offset=".45" stopColor="#f4f5f7" /><stop offset="1" stopColor="#a3a7ae" /></linearGradient>
        <radialGradient id="arm-base" cx=".35" cy=".35" r=".75"><stop offset="0" stopColor="#5a5d64" /><stop offset="1" stopColor="#1d1e22" /></radialGradient>
        <filter id="arm-blur"><feGaussianBlur stdDeviation=".9" /></filter>
      </defs>
      <circle cx="90" cy="10" r="7.5" fill="url(#arm-base)" stroke="rgba(255,255,255,.08)" strokeWidth=".4" />
      <rect x="92.6" y="54" width="3.2" height="7" rx="1.2" fill="#2a2b30" stroke="rgba(255,255,255,.1)" strokeWidth=".3" />
      <g ref={shadowRef} filter="url(#arm-blur)" opacity=".4">
        <path d="M90 10 L90 46 Q90 50 88.6 53 L87.6 55.5" stroke="#000" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <rect x="85.2" y="55" width="4.6" height="7.4" rx="1" fill="#000" transform="rotate(12 87.5 58.5)" />
      </g>
      <g ref={armRef} transform={`rotate(${REST} 90 10)`}>
        <rect x="86.8" y=".6" width="6.4" height="6.6" rx="1.6" fill="url(#arm-metal)" />
        <line x1="87.2" y1="3.9" x2="92.8" y2="3.9" stroke="rgba(0,0,0,.25)" strokeWidth=".3" />
        <path d="M90 10 L90 46 Q90 50 88.6 53 L87.6 55.5" stroke="url(#arm-metal)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <g transform="rotate(12 87.5 58.5)">
          <rect x="85.2" y="55" width="4.6" height="7.4" rx="1" fill="#f2f3f5" stroke="#b9bcc2" strokeWidth=".3" />
          <rect x="85.9" y="58.6" width="3.2" height="3" rx=".5" fill="#2b2c31" />
          <line x1="89.8" y1="56.2" x2="92.2" y2="55.6" stroke="#e7e8ea" strokeWidth=".7" strokeLinecap="round" />
        </g>
        <circle cx="90" cy="10" r="3.4" fill="url(#arm-metal)" stroke="rgba(0,0,0,.3)" strokeWidth=".3" />
        <circle cx="90" cy="10" r="1.1" fill="#3b3d42" />
      </g>
    </svg>
    <div className="deck-controls">
      <span className={`deck-led${music.playing ? ' is-on' : ''}`} aria-hidden="true" />
      <div className="rpm-switch" role="group" aria-label="Record speed">
        {([33, 45] as const).map((r) => <button key={r} type="button" className={music.rpm === r ? 'is-active' : ''} aria-pressed={music.rpm === r} onClick={() => setRpm(r)}>{r === 33 ? '33⅓' : '45'}</button>)}
      </div>
    </div>
  </div>
}

// ---------- Now playing ----------
function NowPlaying({ track }: { track: Track | null }) {
  const m = useMusic()
  const rangeRef = useRef<HTMLInputElement>(null)
  const curRef = useRef<HTMLSpanElement>(null)
  const [draft, setDraft] = useState<number | null>(null)
  const draftRef = useRef<number | null>(null)
  draftRef.current = draft

  useEffect(() => {
    let raf = 0
    const loop = () => {
      const s = getMusicState()
      const pos = draftRef.current ?? getPosition()
      const pct = s.duration ? Math.min(100, (pos / s.duration) * 100) : 0
      if (rangeRef.current) { if (draftRef.current === null) rangeRef.current.value = String(pos); rangeRef.current.style.setProperty('--pct', `${pct}%`) }
      if (curRef.current) curRef.current.textContent = formatTime(pos)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const commit = () => { if (draftRef.current !== null) { seek(draftRef.current); setDraft(null) } }
  const VolIcon = m.volume === 0 ? VolumeX : m.volume < 0.5 ? Volume1 : Volume2
  const meta = track?.kind === 'synth' ? `${track.recipe.bpm} BPM` : track ? 'Your upload' : ''

  return <div className="now-playing">
    <div className="np-title" key={track?.id ?? 'none'}>
      <p className="np-kicker"><AudioLines size={14} /> {track ? (m.playing ? 'Now spinning' : 'On the platter') : 'Pick a record'}</p>
      <h2>{track?.title ?? 'Nothing playing'}</h2>
      <p className="np-artist">{track ? <>{track.artist} <span>·</span> {track.category}{meta && <> <span>·</span> {meta}</>}</> : 'Choose any song from the library to drop the needle.'}</p>
    </div>
    {m.error && <p className="np-error" role="alert">{m.error}</p>}
    <div className="np-progress">
      <span ref={curRef}>0:00</span>
      <input ref={rangeRef} type="range" min={0} max={Math.max(1, m.duration)} step={0.1} defaultValue={0} disabled={!track} aria-label="Seek"
        onChange={(e) => setDraft(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
      <span>{formatTime(m.duration)}</span>
    </div>
    <div className="np-controls">
      <button type="button" className={`np-btn${m.shuffle ? ' is-on' : ''}`} onClick={toggleShuffle} aria-pressed={m.shuffle} title="Shuffle"><Shuffle size={18} /></button>
      <button type="button" className="np-btn" onClick={prev} title="Previous"><SkipBack size={21} fill="currentColor" /></button>
      <button type="button" className={`np-play${m.playing ? ' is-playing' : ''}`} onClick={togglePlay} title={m.playing ? 'Pause (Space)' : 'Play (Space)'} aria-label={m.playing ? 'Pause' : 'Play'}>{m.playing ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}</button>
      <button type="button" className="np-btn" onClick={() => next()} title="Next"><SkipForward size={21} fill="currentColor" /></button>
      <button type="button" className={`np-btn${m.repeat !== 'off' ? ' is-on' : ''}`} onClick={cycleRepeat} aria-label={`Repeat: ${m.repeat}`} title={`Repeat: ${m.repeat}`}>{m.repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}</button>
    </div>
    <div className="np-extras">
      <label className="np-volume"><button type="button" className="np-icon" onClick={() => setVolume(m.volume > 0 ? 0 : 0.8)} aria-label={m.volume > 0 ? 'Mute' : 'Unmute'}><VolIcon size={17} /></button>
        <input type="range" min={0} max={1} step={0.01} value={m.volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" style={{ '--pct': `${m.volume * 100}%` } as React.CSSProperties} /></label>
      <button type="button" className={`np-chip${m.crackle ? ' is-on' : ''}`} onClick={toggleCrackle} aria-pressed={m.crackle}>✦ Vinyl crackle</button>
    </div>
  </div>
}

// ---------- Library ----------
function AddMusicForm({ categories, defaultCategory, onDone }: { categories: string[]; defaultCategory: string; onDone: () => void }) {
  const [mode, setMode] = useState<'file' | 'url'>('file')
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [url, setUrl] = useState('')
  const [category, setCategory] = useState(defaultCategory)
  const [newCat, setNewCat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pickFile = (f: File | undefined) => { if (!f) return; setFile(f); if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')) }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cat = category === '__new' ? newCat.trim() : category
    if (!cat) { setError('Pick or name a category.'); return }
    if (mode === 'file' && !file) { setError('Choose an audio file.'); return }
    if (mode === 'url' && !/^https?:\/\//i.test(url.trim())) { setError('Enter a link that starts with http:// or https://'); return }
    setBusy(true); setError('')
    try {
      await addTrack({ title: title.trim() || 'Untitled', artist: artist.trim() || 'Unknown artist', category: cat, file: mode === 'file' ? file! : undefined, url: mode === 'url' ? url.trim() : undefined })
      onDone()
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not add this song.') } finally { setBusy(false) }
  }

  return <form className="add-music" onSubmit={submit}>
    <div className="add-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={mode === 'file'} className={mode === 'file' ? 'is-active' : ''} onClick={() => setMode('file')}><Upload size={14} /> Upload file</button>
      <button type="button" role="tab" aria-selected={mode === 'url'} className={mode === 'url' ? 'is-active' : ''} onClick={() => setMode('url')}><Link2 size={14} /> From link</button>
    </div>
    {mode === 'file'
      ? <label className={`file-drop${file ? ' has-file' : ''}`}><input type="file" accept="audio/*" onChange={(e) => pickFile(e.target.files?.[0])} /><Upload size={18} /><span>{file ? file.name : 'Choose an MP3, WAV, OGG or M4A'}</span></label>
      : <label>Audio link<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/song.mp3" /></label>}
    <div className="add-row">
      <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Song title" maxLength={60} /></label>
      <label>Artist<input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artist" maxLength={40} /></label>
    </div>
    <div className="add-row">
      <label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c} value={c}>{c}</option>)}<option value="__new">+ New category…</option></select></label>
      {category === '__new' && <label>New category<input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="e.g. Road trip" maxLength={24} autoFocus /></label>}
    </div>
    {error && <p className="add-error" role="alert">{error}</p>}
    <p className="add-note">Uploads stay in this browser only.</p>
    <div className="add-actions"><button type="button" className="ghost" onClick={onDone}>Cancel</button><button type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add to library'}</button></div>
  </form>
}

function TrackRow({ track, index, active, playing, showCategory, onPlay }: { track: Track; index: number; active: boolean; playing: boolean; showCategory: boolean; onPlay: () => void }) {
  return <li className={`track-row${active ? ' is-active' : ''}${active && playing ? ' is-playing' : ''}`} style={{ '--hue': track.art.hue, '--i': index } as React.CSSProperties}>
    <button type="button" className="track-main" onClick={onPlay} aria-label={`${active && playing ? 'Pause' : 'Play'} ${track.title} by ${track.artist}`}>
      <span className="track-index">{active && playing ? <span className="eq" aria-hidden="true"><i /><i /><i /></span> : <><span className="num">{index + 1}</span><Play size={13} fill="currentColor" className="hover-play" /></>}</span>
      <span className="track-sleeve"><span className="sleeve-disc" /><span className="sleeve-art"><AlbumArt art={track.art} id={`row-${track.id}`} /></span></span>
      <span className="track-text"><strong>{track.title}</strong><span>{track.artist}{showCategory && <> · {track.category}</>}</span></span>
      <span className="track-time">{track.duration ? formatTime(track.duration) : '–:––'}</span>
    </button>
    {track.custom && <button type="button" className="track-delete" onClick={() => { if (confirm(`Remove “${track.title}” from your library?`)) void removeTrack(track.id) }} aria-label={`Remove ${track.title}`}><Trash2 size={14} /></button>}
  </li>
}

function Library() {
  const m = useMusic()
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [newCat, setNewCat] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [dropMsg, setDropMsg] = useState('')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return m.tracks.filter((t) => (category === 'All' || t.category === category) && (!q || `${t.title} ${t.artist} ${t.category}`.toLowerCase().includes(q)))
  }, [m.tracks, category, query])
  const counts = useMemo(() => m.tracks.reduce<Record<string, number>>((acc, t) => { acc[t.category] = (acc[t.category] ?? 0) + 1; return acc }, {}), [m.tracks])
  useEffect(() => { if (category !== 'All' && !m.categories.includes(category)) setCategory('All') }, [m.categories, category])

  const saveCategory = () => { if (newCat && addCategory(newCat)) setCategory(newCat.trim()); setNewCat(null) }
  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false)
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('audio/'))
    if (!files.length) { setDropMsg('Only audio files can be added.'); return }
    const cat = category === 'All' ? 'My Uploads' : category
    for (const f of files) await addTrack({ title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), artist: 'Unknown artist', category: cat, file: f })
    setDropMsg(`Added ${files.length} song${files.length > 1 ? 's' : ''} to ${cat}.`)
    setTimeout(() => setDropMsg(''), 3000)
  }

  return <aside className={`music-library${dragOver ? ' is-drag' : ''}`} aria-label="Music library" onDragOver={(e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setDragOver(true) } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false) }} onDrop={onDrop}>
    <header className="lib-head">
      <div><p className="eyebrow">// library</p><h2><ListMusic size={20} /> Crate <span>{m.tracks.length} records</span></h2></div>
      <button type="button" className={`lib-add${adding ? ' is-open' : ''}`} onClick={() => setAdding(!adding)} aria-expanded={adding}>{adding ? <X size={16} /> : <Plus size={16} />} {adding ? 'Close' : 'Add music'}</button>
    </header>
    {adding && <AddMusicForm categories={m.categories} defaultCategory={category === 'All' ? m.categories[0] : category} onDone={() => setAdding(false)} />}
    <div className="lib-chips" role="tablist" aria-label="Categories">
      {['All', ...m.categories].map((c) => <span key={c} className={`lib-chip${category === c ? ' is-active' : ''}`}>
        <button type="button" role="tab" aria-selected={category === c} onClick={() => setCategory(c)}>{c} <small>{c === 'All' ? m.tracks.length : counts[c] ?? 0}</small></button>
        {m.customCategories.includes(c) && <button type="button" className="chip-x" aria-label={`Delete category ${c}`} onClick={() => { if (confirm(`Delete the “${c}” category${counts[c] ? ` and its ${counts[c]} song(s)` : ''}?`)) void removeCategory(c) }}><X size={11} /></button>}
      </span>)}
      {newCat === null
        ? <button type="button" className="lib-chip new" onClick={() => setNewCat('')}><Plus size={12} /> Category</button>
        : <input className="lib-chip-input" autoFocus value={newCat} maxLength={24} placeholder="Name…" onChange={(e) => setNewCat(e.target.value)} onBlur={saveCategory} onKeyDown={(e) => { if (e.key === 'Enter') saveCategory(); if (e.key === 'Escape') setNewCat(null) }} />}
    </div>
    <label className="lib-search"><Search size={15} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search songs, artists…" /></label>
    {dropMsg && <p className="lib-toast" role="status">{dropMsg}</p>}
    {visible.length
      ? <ol className="track-list" key={category}>{visible.map((t, i) => <TrackRow key={t.id} track={t} index={i} active={t.id === m.currentId} playing={m.playing} showCategory={category === 'All'} onPlay={() => playTrack(t.id, visible.map((v) => v.id))} />)}</ol>
      : <div className="lib-empty"><span className="empty-disc" aria-hidden="true" /><p>{query ? 'No songs match your search.' : 'No songs here yet.'}</p><button type="button" onClick={() => setAdding(true)}><Plus size={14} /> Add music</button></div>}
    <p className="lib-hint">Drop audio files here to add them · <kbd>Space</kbd> play · <kbd>←</kbd><kbd>→</kbd> seek · drag the record to scratch</p>
    {dragOver && <div className="lib-dropzone"><Upload size={28} /> Drop to add to {category === 'All' ? 'My Uploads' : category}</div>}
  </aside>
}

// ---------- Page ----------
export function MusicPage() {
  const m = useMusic()
  const track = m.tracks.find((t) => t.id === m.currentId) ?? null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Space' && !el.closest('button')) { e.preventDefault(); togglePlay() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seek(getPosition() + 5) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(getPosition() - 5) }
      else if (e.key.toLowerCase() === 'n') next()
      else if (e.key.toLowerCase() === 'p') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const art = track?.art ?? { hue: 225, hue2: 280, motif: 'rings' as const }
  return <section className="standalone-panel music-page" aria-labelledby="music-title">
    <div className="music-stage" style={{ '--hue': art.hue, '--hue2': art.hue2 } as React.CSSProperties}>
      <div className="stage-backdrop" aria-hidden="true">{track && <AlbumArt art={track.art} id={`bg-${track.id}`} />}</div>
      <span className="stage-grain" aria-hidden="true" />
      <header className="music-head"><p className="eyebrow">// music</p><h1 id="music-title">Vinyl <em>Room</em></h1><p>Pick a record, drop the needle.</p></header>
      <Turntable track={track} />
      <NowPlaying track={track} />
    </div>
    <Library />
  </section>
}
