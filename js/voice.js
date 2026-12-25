// Les voix : de vraies phrases enregistrées (voix/*.mp3 + index), et la voix du téléphone pour ce qui n'est pas enregistré.
import { audio, read, hush as hushRead, actx } from './audio.js';
let IX = null, cur = null, onEnd = null; const packs = {}, bufs = new Map();
export const norm = s => String(s).replace(/\*/g, '').replace(/[\u00a0\u202f]/g, ' ').trim();
export async function loadVoices() { try { const r = await fetch('voix/index.json'); if (r.ok) IX = await r.json(); } catch { } }
const pack = n => packs[n] ||= fetch('voix/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => { delete packs[n]; return null; });
export const preload = n => { if (IX?.p[n]) pack(n); };
export const hasVoice = t => !!IX?.t[norm(t)];
async function clip(t) { const e = IX?.t[norm(t)]; if (!e) return null; if (bufs.has(t)) return bufs.get(t); const b = await pack(e[0]); if (!b) return null; const c = actx(); if (!c) return null; const d = await c.decodeAudioData(b.slice(e[1], e[1] + e[2])).catch(() => null); if (d) { if (bufs.size > 40) bufs.delete(bufs.keys().next().value); bufs.set(t, d); } return d; }
let tok = 0;
export function hush() { tok++; try { cur?.stop(); } catch { } cur = null; hushRead(); audio.duck(1); const f = onEnd; onEnd = null; f?.(); }
// dit une phrase ; soft : ne coupe pas celle en cours
export async function voice(t, o = {}) { if (audio.muted || !t) return; if (o.soft && cur) return; hush(); const me = ++tok; const d = await clip(t); if (me !== tok) return; if (!d) { if (!o.quiet) read(o.alt || t); return; } const c = actx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = d; g.gain.value = o.v ?? 1.25; s.connect(g); g.connect(audio.out()); audio.duck(.38); s.onended = () => { if (cur === s) { cur = null; audio.duck(1); const f = onEnd; onEnd = null; f?.(); } }; cur = s; onEnd = o.end || null; s.start(); return d.duration; }
export const speaking = () => !!cur;
