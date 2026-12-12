// Music player: library store + Web Audio engine.
// Built-in tracks are generated live by a small synth (no audio files to ship); user tracks are
// uploaded files (kept in IndexedDB) or links. The engine lives at module level, so music keeps
// playing while the visitor moves between pages.
import { useSyncExternalStore } from 'react'

export type ArtMotif = 'moon' | 'sun' | 'waves' | 'stars' | 'rings' | 'peaks' | 'bloom' | 'grid'
export type Art = { hue: number; hue2: number; motif: ArtMotif }
export type SynthStyle = 'lofi' | 'synthwave' | 'ambient' | 'chill' | 'focus'
export type Recipe = { style: SynthStyle; bpm: number; root: number; prog: number[][]; scale: number[]; seed: number; cutoff: number }
type TrackBase = { id: string; title: string; artist: string; category: string; duration: number; art: Art; custom?: boolean }
export type Track = TrackBase & ({ kind: 'synth'; recipe: Recipe } | { kind: 'file'; src?: string; blobKey?: string })
export type RepeatMode = 'off' | 'all' | 'one'
export type Rpm = 33 | 45

// ---------- Built-in library ----------
const MAJ_PENT = [0, 2, 4, 7, 9]
const MIN_PENT = [0, 3, 5, 7, 10]
const PROG = {
  lofi: [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]],
  lofi2: [[5, 9, 12, 16], [4, 7, 11, 14], [2, 5, 9, 12], [0, 4, 7, 11]],
  wave: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]],
  wave2: [[0, 3, 7], [5, 8, 12], [8, 12, 15], [7, 11, 14]],
  ambient: [[0, 4, 7, 11, 14], [5, 9, 12, 16]],
  ambient2: [[0, 3, 7, 10, 14], [8, 12, 15, 19]],
  chill: [[0, 4, 7, 11], [5, 9, 12, 16], [4, 7, 11, 14], [9, 12, 16, 19]],
  focus: [[0, 3, 7, 10], [5, 8, 12, 15]],
}

const synth = (id: string, title: string, artist: string, category: string, duration: number, art: Art, recipe: Recipe): Track => ({ id, title, artist, category, duration, art, kind: 'synth', recipe })

export const builtInTracks: Track[] = [
  synth('rainy-window', 'Rainy Window Notes', 'RK Tapes', 'Lo-fi', 128, { hue: 220, hue2: 345, motif: 'moon' }, { style: 'lofi', bpm: 76, root: 57, prog: PROG.lofi, scale: MAJ_PENT, seed: 11, cutoff: 2400 }),
  synth('midnight-ramen', 'Midnight Ramen', 'Soft Static', 'Lo-fi', 116, { hue: 14, hue2: 280, motif: 'stars' }, { style: 'lofi', bpm: 82, root: 53, prog: PROG.lofi2, scale: MAJ_PENT, seed: 29, cutoff: 2100 }),
  synth('paper-lanterns', 'Paper Lanterns', 'RK Tapes', 'Lo-fi', 134, { hue: 32, hue2: 350, motif: 'bloom' }, { style: 'lofi', bpm: 72, root: 55, prog: PROG.chill, scale: MAJ_PENT, seed: 47, cutoff: 2000 }),
  synth('neon-overdrive', 'Neon Overdrive', 'Chrome Kid', 'Synthwave', 122, { hue: 300, hue2: 200, motif: 'sun' }, { style: 'synthwave', bpm: 112, root: 57, prog: PROG.wave, scale: MIN_PENT, seed: 7, cutoff: 5200 }),
  synth('chrome-horizon', 'Chrome Horizon', 'Chrome Kid', 'Synthwave', 118, { hue: 260, hue2: 330, motif: 'grid' }, { style: 'synthwave', bpm: 104, root: 52, prog: PROG.wave2, scale: MIN_PENT, seed: 63, cutoff: 4600 }),
  synth('night-drive', "Night Drive '86", 'Vector Club', 'Synthwave', 126, { hue: 190, hue2: 310, motif: 'peaks' }, { style: 'synthwave', bpm: 118, root: 55, prog: PROG.wave, scale: MIN_PENT, seed: 91, cutoff: 5600 }),
  synth('drifting-satellites', 'Drifting Satellites', 'Low Orbit', 'Ambient', 150, { hue: 210, hue2: 260, motif: 'rings' }, { style: 'ambient', bpm: 60, root: 52, prog: PROG.ambient, scale: MAJ_PENT, seed: 3, cutoff: 3000 }),
  synth('glass-ocean', 'Glass Ocean', 'Low Orbit', 'Ambient', 142, { hue: 180, hue2: 230, motif: 'waves' }, { style: 'ambient', bpm: 56, root: 50, prog: PROG.ambient2, scale: MIN_PENT, seed: 37, cutoff: 2800 }),
  synth('sunday-sunlight', 'Sunday Sunlight', 'Mellow Fields', 'Chill', 120, { hue: 42, hue2: 12, motif: 'sun' }, { style: 'chill', bpm: 92, root: 60, prog: PROG.chill, scale: MAJ_PENT, seed: 17, cutoff: 3600 }),
  synth('mango-breeze', 'Mango Breeze', 'Mellow Fields', 'Chill', 112, { hue: 140, hue2: 40, motif: 'waves' }, { style: 'chill', bpm: 96, root: 58, prog: PROG.lofi, scale: MAJ_PENT, seed: 53, cutoff: 3400 }),
  synth('deep-work', 'Deep Work Loop', 'Quiet Compiler', 'Focus', 160, { hue: 160, hue2: 220, motif: 'rings' }, { style: 'focus', bpm: 88, root: 50, prog: PROG.focus, scale: MIN_PENT, seed: 23, cutoff: 2600 }),
  synth('silent-build', 'Silent Build', 'Quiet Compiler', 'Focus', 148, { hue: 250, hue2: 170, motif: 'grid' }, { style: 'focus', bpm: 84, root: 53, prog: PROG.focus, scale: MIN_PENT, seed: 71, cutoff: 2300 }),
]
const builtInCategories = [...new Set(builtInTracks.map((t) => t.category))]

// ---------- Persistence ----------
const STORE_KEY = 'rk-music-v1'
type Saved = { volume: number; crackle: boolean; shuffle: boolean; repeat: RepeatMode; customCategories: string[]; customTracks: Track[]; lastId: string | null }
function loadSaved(): Partial<Saved> {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') as Partial<Saved> } catch { return {} }
}
const saved = typeof localStorage === 'undefined' ? {} : loadSaved()

const DB_NAME = 'rk-music'
function openDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function idb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const req = run(db.transaction('files', mode).objectStore('files'))
    req.onsuccess = () => resolve(req.result as T)
    req.onerror = () => reject(req.error)
  })
}

// ---------- Store ----------
export type MusicState = {
  tracks: Track[]; categories: string[]; customCategories: string[]
  currentId: string | null; queue: string[]
  playing: boolean; needleDown: boolean; scrubbing: boolean; error: string
  volume: number; crackle: boolean; shuffle: boolean; repeat: RepeatMode; rpm: Rpm; duration: number
}

const customTracks = (saved.customTracks ?? []).filter((t) => t.kind === 'file')
const customCategories = saved.customCategories ?? []
let state: MusicState = {
  tracks: [...builtInTracks, ...customTracks],
  categories: [...new Set([...builtInCategories, ...customCategories])],
  customCategories,
  currentId: saved.lastId && [...builtInTracks, ...customTracks].some((t) => t.id === saved.lastId) ? saved.lastId : null,
  queue: [], playing: false, needleDown: false, scrubbing: false, error: '',
  volume: saved.volume ?? 0.8, crackle: saved.crackle ?? true, shuffle: saved.shuffle ?? false, repeat: saved.repeat ?? 'all', rpm: 33, duration: 0,
}
state.duration = state.tracks.find((t) => t.id === state.currentId)?.duration ?? 0

const listeners = new Set<() => void>()
function set(patch: Partial<MusicState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
  persist()
}
function persist() {
  const data: Saved = { volume: state.volume, crackle: state.crackle, shuffle: state.shuffle, repeat: state.repeat, customCategories: state.customCategories, customTracks: state.tracks.filter((t) => t.custom), lastId: state.currentId }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)) } catch { /* storage full or blocked */ }
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const getMusicState = () => state
export function useMusic() { return useSyncExternalStore(subscribe, getMusicState) }
export const currentTrack = () => state.tracks.find((t) => t.id === state.currentId) ?? null

// ---------- Audio graph ----------
let ctx: AudioContext | null = null
let master: GainNode, musicBus: GainNode, toneFilter: BiquadFilterNode, analyser: AnalyserNode, crackleGain: GainNode, sfxBus: GainNode
let noiseBuf: AudioBuffer

function ensureCtx() {
  if (!ctx) {
    ctx = new AudioContext()
    const c = ctx
    master = c.createGain(); master.gain.value = state.volume
    analyser = c.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.82
    musicBus = c.createGain()
    toneFilter = c.createBiquadFilter(); toneFilter.type = 'lowpass'; toneFilter.frequency.value = 20000; toneFilter.Q.value = 0.7
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3
    musicBus.connect(toneFilter).connect(comp).connect(analyser).connect(master)
    sfxBus = c.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master)
    crackleGain = c.createGain(); crackleGain.gain.value = 0; crackleGain.connect(master)
    master.connect(c.destination)

    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const n = noiseBuf.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1

    // Vinyl surface noise: soft hiss plus sparse pops, looped.
    const crackle = c.createBuffer(1, c.sampleRate * 5, c.sampleRate)
    const d = crackle.getChannelData(0)
    let hiss = 0
    for (let i = 0; i < d.length; i++) {
      hiss = hiss * 0.96 + (Math.random() * 2 - 1) * 0.04
      d[i] = hiss * 0.25
      if (Math.random() < 0.00045) {
        const amp = (Math.random() * 0.7 + 0.2) * (Math.random() < 0.5 ? -1 : 1)
        for (let k = 0; k < 40 && i + k < d.length; k++) d[i + k] += amp * Math.exp(-k / 6)
      }
    }
    const src = c.createBufferSource(); src.buffer = crackle; src.loop = true
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700
    src.connect(hp).connect(crackleGain); src.start()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
export const getAnalyser = () => (ctx ? analyser : null)

function updateCrackle() {
  if (!ctx) return
  const on = state.crackle && state.needleDown && !state.scrubbing
  crackleGain.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.08)
}

// ---------- Synth voices ----------
const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12)
function hash(...n: number[]) {
  let h = 2166136261
  for (const x of n) { h ^= x + 0x9e3779b9; h = Math.imul(h, 16777619); h ^= h >>> 13 }
  return ((h >>> 0) % 10000) / 10000
}

type ToneOpts = { type?: OscillatorType; vol: number; attack?: number; release?: number; decay?: boolean; detune?: number; filter?: number }
function tone(c: AudioContext, dest: AudioNode, t: number, freq: number, dur: number, o: ToneOpts) {
  const osc = c.createOscillator(); osc.type = o.type ?? 'sine'; osc.frequency.value = freq; if (o.detune) osc.detune.value = o.detune
  const g = c.createGain(); const attack = o.attack ?? 0.01; const release = o.release ?? 0.25
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(o.vol, t + attack)
  if (o.decay) g.gain.exponentialRampToValueAtTime(Math.max(o.vol * 0.25, 0.0002), t + attack + dur)
  else g.gain.setValueAtTime(o.vol, t + Math.max(attack, dur))
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, dur) + release)
  let out: AudioNode = g
  if (o.filter) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.filter; g.connect(f); out = f }
  osc.connect(g); out.connect(dest)
  osc.start(t); osc.stop(t + Math.max(attack, dur) + release + 0.05)
}
function kick(c: AudioContext, dest: AudioNode, t: number, vol: number) {
  const o = c.createOscillator(); const g = c.createGain()
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42)
  o.connect(g).connect(dest); o.start(t); o.stop(t + 0.45)
}
function noiseHit(c: AudioContext, dest: AudioNode, t: number, vol: number, type: BiquadFilterType, freq: number, decay: number, q = 0.8) {
  const s = c.createBufferSource(); s.buffer = noiseBuf
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
  s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + decay + 0.02)
}
function snare(c: AudioContext, dest: AudioNode, t: number, vol: number, soft: boolean) {
  noiseHit(c, dest, t, vol, soft ? 'bandpass' : 'highpass', soft ? 1800 : 1400, soft ? 0.16 : 0.22, soft ? 0.6 : 0.7)
  tone(c, dest, t, 190, 0.03, { type: 'triangle', vol: vol * 0.6, release: 0.08 })
}

type Session = { bus: GainNode; lead: GainNode; timer: number; nextStep: number; recipe: Recipe; rate: number; anchorCtx: number; anchorPos: number; duration: number }

function playStep(c: AudioContext, s: Session, step: number, t: number) {
  const { recipe: r, rate, bus, lead } = s
  const st = step % 16, bar = Math.floor(step / 16)
  const barsPerChord = r.style === 'ambient' ? 2 : 1
  const chord = r.prog[Math.floor(bar / barsPerChord) % r.prog.length]
  const spb = 60 / r.bpm / rate
  const six = spb / 4
  const swing = (r.style === 'lofi' || r.style === 'chill') && st % 2 === 1 ? six * 0.2 : 0
  const tt = t + swing
  const f = (m: number) => mtof(m) * rate
  const intro = bar < 2
  const drop = bar % 16 >= 14
  const drums = !intro && !drop
  const phrase = (bar % 4) + (bar % 8 === 7 ? 10 : 0)
  const rnd = (salt: number) => hash(r.seed, phrase, st, salt)

  switch (r.style) {
    case 'lofi': {
      if (drums && (st === 0 || st === 10 || (st === 7 && rnd(1) < 0.4))) kick(c, bus, tt, 0.75)
      if (drums && (st === 4 || st === 12)) snare(c, bus, tt, 0.32, true)
      if (!intro && st % 2 === 0) noiseHit(c, bus, tt, st % 4 === 2 ? 0.09 : 0.05, 'highpass', 7500, 0.05)
      if (st === 0) chord.forEach((n, i) => { tone(c, bus, tt + i * 0.012, f(r.root + n), spb * 3.2, { type: 'triangle', vol: 0.07, decay: true, release: 0.6, filter: 1600 }); tone(c, bus, tt, f(r.root + n + 12), spb * 2, { vol: 0.025, decay: true, release: 0.4 }) })
      if (st === 0 || st === 6 || st === 10) tone(c, bus, tt, f(r.root + chord[0] - 24), spb * 1.2, { vol: 0.32, decay: true, release: 0.2 })
      if (!intro && st % 2 === 0 && rnd(2) < 0.3) tone(c, lead, tt, f(r.root + 12 + r.scale[Math.floor(rnd(3) * r.scale.length)]), spb * 0.6, { type: 'sine', vol: 0.07, decay: true, release: 0.4 })
      break
    }
    case 'chill': {
      if (drums && (st === 0 || st === 7 || st === 10)) kick(c, bus, tt, 0.7)
      if (drums && (st === 4 || st === 12)) snare(c, bus, tt, 0.28, true)
      if (!intro) noiseHit(c, bus, tt, st % 2 === 0 ? 0.045 : 0.025, 'bandpass', 6000, 0.04, 1.2)
      if (st === 0 || st === 8) chord.forEach((n) => tone(c, bus, tt, f(r.root + n), spb * 1.6, { type: 'sine', vol: 0.05, decay: true, release: 0.5 }))
      if (st === 0 || st === 3 || st === 8 || st === 11) tone(c, bus, tt, f(r.root + chord[st < 8 ? 0 : 2] - 24), spb * 0.7, { type: 'triangle', vol: 0.28, decay: true, release: 0.15 })
      if (!intro && rnd(4) < (st % 2 === 0 ? 0.38 : 0.1)) {
        const deg = Math.floor(rnd(5) * r.scale.length)
        tone(c, lead, tt, f(r.root + 12 + r.scale[deg]), spb * 0.5, { type: 'triangle', vol: 0.06, decay: true, release: 0.3, filter: 3000 })
      }
      break
    }
    case 'synthwave': {
      if (drums && st % 4 === 0) kick(c, bus, tt, 0.85)
      if (drums && (st === 4 || st === 12)) { snare(c, bus, tt, 0.4, false); noiseHit(c, lead, tt, 0.1, 'bandpass', 1200, 0.5, 0.5) }
      if (!intro && st % 4 === 2) noiseHit(c, bus, tt, 0.08, 'highpass', 8000, 0.06)
      if (st % 2 === 0) tone(c, bus, tt, f(r.root + chord[0] - 24 + (st % 4 === 2 ? 12 : 0)), six * 1.6, { type: 'sawtooth', vol: 0.13, decay: true, release: 0.06, filter: 700 })
      if (st === 0) chord.forEach((n) => { tone(c, bus, tt, f(r.root + n), spb * 3.9, { type: 'sawtooth', vol: 0.022, attack: 0.08, release: 0.3, detune: 9, filter: 1800 }); tone(c, bus, tt, f(r.root + n), spb * 3.9, { type: 'sawtooth', vol: 0.022, attack: 0.08, release: 0.3, detune: -9, filter: 1800 }) })
      if (!intro) {
        const arp = [...chord, chord[1] + 12]
        tone(c, lead, tt, f(r.root + 12 + arp[st % arp.length]), six * 0.8, { type: 'square', vol: 0.025, decay: true, release: 0.08, filter: 2600 })
      }
      break
    }
    case 'ambient': {
      if (st === 0 && bar % barsPerChord === 0) chord.forEach((n, i) => { tone(c, bus, tt + i * 0.15, f(r.root + n), spb * 7, { type: 'sawtooth', vol: 0.018, attack: 1.6, release: 2.6, detune: i % 2 ? 7 : -7, filter: 900 }); tone(c, bus, tt, f(r.root + n - 12), spb * 7, { type: 'sine', vol: 0.03, attack: 1.4, release: 2.4 }) })
      if (st === 0 && bar % barsPerChord === 0) tone(c, bus, tt, f(r.root + chord[0] - 24), spb * 7.5, { vol: 0.16, attack: 0.8, release: 2 })
      if ((st === 0 || st === 6 || st === 10) && rnd(6) < 0.45) tone(c, lead, tt, f(r.root + 24 + r.scale[Math.floor(rnd(7) * r.scale.length)]), 0.05, { vol: 0.06, attack: 0.005, decay: true, release: 2.2 })
      break
    }
    case 'focus': {
      if (drums && (st === 0 || st === 8 || (st === 11 && bar % 2 === 1))) kick(c, bus, tt, 0.55)
      if (!intro && st % 2 === 0) noiseHit(c, bus, tt, st % 4 === 2 ? 0.05 : 0.025, 'highpass', 9000, 0.03)
      if (drums && st === 12) noiseHit(c, bus, tt, 0.06, 'bandpass', 2500, 0.08, 2)
      if (st === 0) chord.forEach((n) => tone(c, bus, tt, f(r.root + n), spb * 3.9, { type: 'triangle', vol: 0.035, attack: 0.3, release: 0.8, filter: 1200 }))
      if (st === 0 || st === 8) tone(c, bus, tt, f(r.root + chord[0] - 24), spb * 1.8, { vol: 0.26, release: 0.2 })
      if (st % 2 === 0) {
        const arp = [chord[0], chord[2], chord[1] + 12, chord[3]]
        tone(c, lead, tt, f(r.root + 12 + arp[(st / 2) % arp.length]), six * 1.2, { type: 'sine', vol: intro ? 0.03 : 0.05, decay: true, release: 0.2 })
      }
      break
    }
  }
}

let session: Session | null = null
const getRate = () => (state.rpm === 45 ? 1.35 : 1)

function startSynth(track: Track & { kind: 'synth' }, pos: number) {
  if (session) stopSynth(0.05)
  const c = ensureCtx(); const r = track.recipe; const rate = getRate()
  const bus = c.createGain()
  const color = c.createBiquadFilter(); color.type = 'lowpass'; color.frequency.value = r.cutoff; color.Q.value = 0.3
  bus.connect(color).connect(musicBus)
  const lead = c.createGain(); lead.connect(bus)
  const delay = c.createDelay(2); delay.delayTime.value = (60 / r.bpm) * 0.75 / rate
  const fb = c.createGain(); fb.gain.value = r.style === 'ambient' ? 0.55 : 0.32
  const wet = c.createGain(); wet.gain.value = r.style === 'ambient' ? 0.5 : 0.28
  lead.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(bus)

  const anchorCtx = c.currentTime + 0.04
  const endCtx = anchorCtx + (track.duration - pos) / rate
  bus.gain.setValueAtTime(pos < 0.5 ? 0.0001 : 1, anchorCtx)
  if (pos < 0.5) bus.gain.exponentialRampToValueAtTime(1, anchorCtx + 1.2)
  bus.gain.setValueAtTime(1, Math.max(anchorCtx + 1.3, endCtx - 5 / rate))
  bus.gain.linearRampToValueAtTime(0.0001, endCtx)

  const stepDur = 60 / r.bpm / 4
  const s: Session = { bus, lead, timer: 0, nextStep: Math.ceil(pos / stepDur - 1e-6), recipe: r, rate, anchorCtx, anchorPos: pos, duration: track.duration }
  const tick = () => {
    const now = c.currentTime
    for (;;) {
      const stepTime = s.nextStep * stepDur
      if (stepTime >= s.duration) break
      const t = s.anchorCtx + (stepTime - s.anchorPos) / s.rate
      if (t > now + 0.15) break
      if (t >= now - 0.03) playStep(c, s, s.nextStep, Math.max(t, now))
      s.nextStep++
    }
    if (getPosition() >= s.duration) handleEnded()
  }
  s.timer = window.setInterval(tick, 25)
  session = s
  tick()
}

function stopSynth(fade = 0.2) {
  const s = session
  if (!s || !ctx) return
  session = null
  clearInterval(s.timer)
  const now = ctx.currentTime
  s.bus.gain.cancelScheduledValues(now)
  s.bus.gain.setValueAtTime(s.bus.gain.value, now)
  s.bus.gain.linearRampToValueAtTime(0.0001, now + fade)
  window.setTimeout(() => s.bus.disconnect(), (fade + 4) * 1000)
}

// ---------- File playback ----------
let audioEl: HTMLAudioElement | null = null
let audioRouted = false
let objectUrl: string | null = null

function destroyAudio() {
  if (audioEl) { audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load(); audioEl = null }
  if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null }
}

async function loadAudio(track: Track & { kind: 'file' }) {
  destroyAudio()
  let src = track.src ?? ''
  if (track.blobKey) {
    const blob = await idb<Blob | undefined>('readonly', (s) => s.get(track.blobKey!))
    if (!blob) throw new Error('This file is no longer stored in this browser.')
    src = objectUrl = URL.createObjectURL(blob)
  }
  const make = (cors: boolean) => {
    const a = new Audio(); a.preload = 'auto'
    if (cors) a.crossOrigin = 'anonymous'
    a.src = src
    a.preservesPitch = false
    a.playbackRate = getRate()
    return a
  }
  const tryLoad = (a: HTMLAudioElement) => new Promise<boolean>((resolve) => {
    a.addEventListener('canplay', () => resolve(true), { once: true })
    a.addEventListener('error', () => resolve(false), { once: true })
    a.load()
  })
  let a = make(true)
  audioRouted = true
  if (!(await tryLoad(a))) {
    // Host does not allow CORS: play the element directly (no visualizer, volume on the element).
    a = make(false); audioRouted = false
    if (!(await tryLoad(a))) throw new Error('Could not load this audio.')
  }
  const c = ensureCtx()
  if (audioRouted) c.createMediaElementSource(a).connect(musicBus)
  else a.volume = state.volume
  a.addEventListener('ended', () => { if (audioEl === a) handleEnded() })
  if (Number.isFinite(a.duration) && a.duration > 0) {
    const d = Math.round(a.duration)
    set({ duration: a.duration, tracks: state.tracks.map((t) => (t.id === track.id ? { ...t, duration: d } : t)) })
  }
  audioEl = a
  return a
}

// ---------- Transport ----------
let pausedPos = 0
let scrubPos = 0
let token = 0
let endedLock = false

export function getPosition() {
  if (state.scrubbing) return scrubPos
  if (audioEl && currentTrack()?.kind === 'file') return audioEl.currentTime
  if (session && ctx) return Math.max(0, session.anchorPos + (ctx.currentTime - session.anchorCtx) * session.rate)
  return pausedPos
}

function stopOutput(fade = 0.2) {
  stopSynth(fade)
  if (audioEl) audioEl.pause()
}

async function engage(pos: number, delay: number) {
  const my = ++token
  const track = currentTrack()
  if (!track) return
  const c = ensureCtx()
  if (track.kind === 'file' && (!audioEl || !audioEl.src)) {
    try { await loadAudio(track) } catch (e) { if (my === token) set({ playing: false, needleDown: false, error: e instanceof Error ? e.message : 'Could not load this audio.' }); return }
  }
  await new Promise((r) => setTimeout(r, Math.max(0, delay - 120)))
  if (my !== token) return
  sfx.needleDrop()
  await new Promise((r) => setTimeout(r, 120))
  if (my !== token) return
  // Spin-up: open the tone filter and raise the level like a platter coming up to speed.
  const now = c.currentTime
  toneFilter.frequency.cancelScheduledValues(now); toneFilter.frequency.setValueAtTime(500, now); toneFilter.frequency.exponentialRampToValueAtTime(20000, now + 0.7)
  musicBus.gain.cancelScheduledValues(now); musicBus.gain.setValueAtTime(0.0001, now); musicBus.gain.exponentialRampToValueAtTime(1, now + 0.45)
  endedLock = false
  if (track.kind === 'synth') startSynth(track, pos)
  else if (audioEl) {
    audioEl.currentTime = pos
    audioEl.playbackRate = getRate() * 0.6
    try { await audioEl.play() } catch { set({ playing: false, needleDown: false, error: 'Playback was blocked by the browser.' }); return }
    const a = audioEl
    let i = 0
    const ramp = window.setInterval(() => { i++; if (audioEl !== a || i > 10) { clearInterval(ramp); return } a.playbackRate = getRate() * (0.6 + 0.04 * i) }, 40)
  }
  set({ needleDown: true, error: '' })
  updateCrackle()
}

export function play() {
  const track = currentTrack()
  if (!track) { if (state.tracks[0]) playTrack(state.tracks[0].id); return }
  ensureCtx()
  set({ playing: true, error: '' })
  updateMediaSession()
  void engage(pausedPos >= state.duration - 0.5 ? 0 : pausedPos, 650)
}

export function pause() {
  if (!state.playing) return
  token++
  pausedPos = getPosition()
  set({ playing: false, needleDown: false })
  updateCrackle()
  updateMediaSession()
  if (!ctx) return
  sfx.needleLift()
  // Spin-down: the pitch/brightness drop of a platter braking.
  const now = ctx.currentTime
  toneFilter.frequency.cancelScheduledValues(now); toneFilter.frequency.setValueAtTime(toneFilter.frequency.value, now); toneFilter.frequency.exponentialRampToValueAtTime(260, now + 0.55)
  musicBus.gain.cancelScheduledValues(now); musicBus.gain.setValueAtTime(musicBus.gain.value, now); musicBus.gain.linearRampToValueAtTime(0.0001, now + 0.6)
  const a = audioEl
  if (a) { let i = 0; const ramp = window.setInterval(() => { i++; if (i > 12 || audioEl !== a) { clearInterval(ramp); return } a.playbackRate = Math.max(0.3, getRate() * (1 - i * 0.055)) }, 45) }
  const my = token
  window.setTimeout(() => { if (my === token) stopOutput(0.05); else stopSynth(0.05) }, 620)
}

export function togglePlay() { if (state.playing) pause(); else play() }

export function playTrack(id: string, queue?: string[]) {
  if (id === state.currentId) { togglePlay(); return }
  const track = state.tracks.find((t) => t.id === id)
  if (!track) return
  ensureCtx()
  const wasPlaying = state.playing
  token++
  if (wasPlaying) sfx.rewind()
  stopOutput(0.15)
  destroyAudio()
  pausedPos = 0
  set({ currentId: id, queue: queue ?? (state.queue.includes(id) ? state.queue : state.tracks.map((t) => t.id)), playing: true, needleDown: false, duration: track.duration, error: '' })
  updateCrackle()
  updateMediaSession()
  void engage(0, wasPlaying ? 900 : 750)
}

function queueList() { return state.queue.length ? state.queue.filter((id) => state.tracks.some((t) => t.id === id)) : state.tracks.map((t) => t.id) }

export function next(auto = false) {
  const q = queueList()
  if (!q.length) return
  const i = q.indexOf(state.currentId ?? '')
  let id: string | undefined
  if (state.shuffle && q.length > 1) { do id = q[Math.floor(Math.random() * q.length)]; while (id === state.currentId) }
  else if (i + 1 < q.length) id = q[i + 1]
  else if (!auto || state.repeat === 'all') id = q[0]
  if (!id) { stopAtEnd(); return }
  if (id === state.currentId) { seek(0); return }
  playTrack(id, q)
}

export function prev() {
  if (getPosition() > 3) { seek(0); return }
  const q = queueList()
  const i = q.indexOf(state.currentId ?? '')
  const id = q[(i - 1 + q.length) % q.length]
  if (id && id !== state.currentId) playTrack(id, q)
  else seek(0)
}

function stopAtEnd() {
  token++
  stopOutput(0.1)
  pausedPos = 0
  if (audioEl) audioEl.currentTime = 0
  set({ playing: false, needleDown: false })
  updateCrackle()
}

function handleEnded() {
  if (endedLock) return
  endedLock = true
  window.setTimeout(() => {
    if (state.repeat === 'one') { stopSynth(0.05); pausedPos = 0; endedLock = false; void engage(0, 300) }
    else next(true)
  }, 0)
}

export function seek(sec: number) {
  const pos = Math.max(0, Math.min(sec, Math.max(0, state.duration - 0.25)))
  pausedPos = pos
  const track = currentTrack()
  if (!track) return
  if (audioEl && track.kind === 'file') audioEl.currentTime = pos
  else if (track.kind === 'synth' && session && state.needleDown) { stopSynth(0.06); startSynth(track, pos) }
  endedLock = false
}

// Dragging the record: music cuts out, a scratch follows the hand, then it resumes from the new spot.
let scrubWasDown = false
export function scrubStart() {
  if (!currentTrack()) return
  ensureCtx()
  scrubPos = getPosition()
  scrubWasDown = state.needleDown
  set({ scrubbing: true })
  if (ctx) { const now = ctx.currentTime; musicBus.gain.cancelScheduledValues(now); musicBus.gain.setTargetAtTime(0.0001, now, 0.03) }
  updateCrackle()
}
let lastScratch = 0
export function scrubMove(deltaSec: number) {
  if (!state.scrubbing) return
  scrubPos = Math.max(0, Math.min(state.duration - 0.25, scrubPos + deltaSec))
  const now = performance.now()
  if (Math.abs(deltaSec) > 0.004 && now - lastScratch > 45) { lastScratch = now; sfx.scratch(Math.min(1, Math.abs(deltaSec) * 12), deltaSec > 0) }
}
export function scrubEnd() {
  if (!state.scrubbing) return
  const pos = scrubPos
  set({ scrubbing: false })
  seek(pos)
  if (ctx && scrubWasDown) { const now = ctx.currentTime; musicBus.gain.cancelScheduledValues(now); musicBus.gain.setValueAtTime(0.0001, now); musicBus.gain.exponentialRampToValueAtTime(1, now + 0.12) }
  updateCrackle()
}

export function setVolume(v: number) {
  const volume = Math.max(0, Math.min(1, v))
  set({ volume })
  if (ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.03)
  if (audioEl && !audioRouted) audioEl.volume = volume
}
export function toggleCrackle() { set({ crackle: !state.crackle }); updateCrackle() }
export function toggleShuffle() { set({ shuffle: !state.shuffle }); sfx.tick() }
export function cycleRepeat() { set({ repeat: state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off' }); sfx.tick() }
export function setRpm(rpm: Rpm) {
  if (rpm === state.rpm) return
  const pos = getPosition()
  set({ rpm })
  sfx.tick()
  if (audioEl) audioEl.playbackRate = getRate()
  const track = currentTrack()
  if (track?.kind === 'synth' && session) { stopSynth(0.08); startSynth(track, pos) }
}

// ---------- Sound effects ----------
export const sfx = {
  needleDrop() {
    if (!ctx) return
    const c = ctx, t = c.currentTime
    tone(c, sfxBus, t, 70, 0.02, { vol: 0.5, attack: 0.002, release: 0.12 })
    noiseHit(c, sfxBus, t, 0.35, 'bandpass', 2400, 0.05, 1.5)
    noiseHit(c, sfxBus, t + 0.03, 0.12, 'highpass', 1500, 0.35, 0.5)
  },
  needleLift() {
    if (!ctx) return
    noiseHit(ctx, sfxBus, ctx.currentTime, 0.18, 'bandpass', 3200, 0.04, 2)
  },
  scratch(intensity: number, forward: boolean) {
    if (!ctx) return
    const c = ctx, t = c.currentTime
    const s = c.createBufferSource(); s.buffer = noiseBuf
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4
    const base = 500 + intensity * 1600
    f.frequency.setValueAtTime(forward ? base * 0.7 : base * 1.3, t); f.frequency.exponentialRampToValueAtTime(forward ? base * 1.4 : base * 0.6, t + 0.08)
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 + intensity * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
    s.connect(f).connect(g).connect(sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + 0.1)
  },
  rewind() {
    if (!ctx) return
    const c = ctx, t = c.currentTime
    const s = c.createBufferSource(); s.buffer = noiseBuf
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3
    f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.32)
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
    s.connect(f).connect(g).connect(sfxBus); s.start(t); s.stop(t + 0.36)
  },
  tick() {
    if (!ctx) return
    tone(ctx, sfxBus, ctx.currentTime, 1800, 0.005, { vol: 0.05, attack: 0.001, release: 0.03 })
  },
}

// ---------- Media Session (hardware keys, lock screen) ----------
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return
  const track = currentTrack()
  if (track) navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist, album: track.category })
  navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused'
}
if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', play)
  navigator.mediaSession.setActionHandler('pause', pause)
  navigator.mediaSession.setActionHandler('nexttrack', () => next())
  navigator.mediaSession.setActionHandler('previoustrack', prev)
}

// ---------- Library management ----------
const motifs: ArtMotif[] = ['moon', 'sun', 'waves', 'stars', 'rings', 'peaks', 'bloom', 'grid']
const uid = () => Math.random().toString(36).slice(2, 10)

export function addCategory(name: string) {
  const clean = name.trim().slice(0, 24)
  if (!clean || state.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) return false
  set({ customCategories: [...state.customCategories, clean], categories: [...state.categories, clean] })
  return true
}

export async function removeCategory(name: string) {
  if (!state.customCategories.includes(name)) return
  const doomed = state.tracks.filter((t) => t.category === name)
  for (const t of doomed) await removeTrack(t.id)
  set({ customCategories: state.customCategories.filter((c) => c !== name), categories: state.categories.filter((c) => c !== name) })
}

function probeDuration(src: string) {
  return new Promise<number>((resolve) => {
    const a = new Audio(); a.preload = 'metadata'
    const done = (d: number) => { a.removeAttribute('src'); resolve(d) }
    a.addEventListener('loadedmetadata', () => done(Number.isFinite(a.duration) ? Math.round(a.duration) : 0), { once: true })
    a.addEventListener('error', () => done(0), { once: true })
    setTimeout(() => done(0), 8000)
    a.src = src
  })
}

export async function addTrack(input: { title: string; artist: string; category: string; file?: File; url?: string }) {
  const id = `u-${uid()}`
  const hue = Math.floor(Math.random() * 360)
  const art: Art = { hue, hue2: (hue + 60 + Math.floor(Math.random() * 180)) % 360, motif: motifs[Math.floor(Math.random() * motifs.length)] }
  let duration = 0
  let track: Track
  if (input.file) {
    await idb('readwrite', (s) => s.put(input.file, id))
    const url = URL.createObjectURL(input.file)
    duration = await probeDuration(url)
    URL.revokeObjectURL(url)
    track = { id, title: input.title, artist: input.artist, category: input.category, duration, art, custom: true, kind: 'file', blobKey: id }
  } else {
    duration = await probeDuration(input.url!)
    track = { id, title: input.title, artist: input.artist, category: input.category, duration, art, custom: true, kind: 'file', src: input.url }
  }
  if (!state.categories.includes(input.category)) addCategory(input.category)
  set({ tracks: [...state.tracks, track] })
  return track
}

export async function removeTrack(id: string) {
  const track = state.tracks.find((t) => t.id === id)
  if (!track?.custom) return
  if (state.currentId === id) { token++; stopOutput(0.1); destroyAudio(); pausedPos = 0; set({ currentId: null, playing: false, needleDown: false, duration: 0 }); updateCrackle() }
  if (track.kind === 'file' && track.blobKey) await idb('readwrite', (s) => s.delete(track.blobKey!)).catch(() => undefined)
  set({ tracks: state.tracks.filter((t) => t.id !== id), queue: state.queue.filter((q) => q !== id) })
}

export function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
