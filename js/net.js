// Le jeu à plusieurs. Chaque téléphone envoie sa position et la liste de tout ce qui est accompli ; ces listes se fusionnent,
// donc un joueur qui arrive, part ou perd la connexion retrouve toujours la partie. Un seul téléphone (l'hôte) pilote les monstres.
import { MAPS } from './zones.js';
export const HEROES = ['eliott', 'luna', 'lily'], NAMES = { eliott: 'Eliott', luna: 'Luna', lily: 'Lily' };
const LIST = []; { const cnt = (m, c) => m.join('').split('').filter(q => c.includes(q)).length; MAPS.forEach((m, z) => { for (const [c, n] of [['v', 'V'], ['f', 'F'], ['p', 'Ppr'], ['w', 'W'], ['n', 'N'], ['s', 'S'], ['j', 'J'], ['d', 'D']]) for (let i = 0; i < cnt(m, n); i++) LIST.push(z + c + i); for (let i = 0; i < 3; i++) LIST.push(z + 'g' + i); LIST.push(z + 'm', z + 'B', z + 'i'); }); LIST.push('gold', 'dia', 'boum', 'b0', 'b1', 'b2', 'geo', 'end'); }
const IDX = new Map(LIST.map((f, i) => [f, i])); export const ALLF = LIST;
const pack = set => { const b = new Uint8Array(Math.ceil(LIST.length / 6)); for (const f of set) { const i = IDX.get(f); if (i !== undefined) b[i / 6 | 0] |= 1 << i % 6; } let s = ''; for (const v of b) s += String.fromCharCode(48 + v); return s; };
const unpack = s => { const o = []; if (typeof s !== 'string') return o; for (let i = 0; i < s.length; i++) { const v = s.charCodeAt(i) - 48; if (v < 0 || v > 63) continue; for (let k = 0; k < 6; k++) if (v & 1 << k) { const f = LIST[i * 6 + k]; if (f) o.push(f); } } return o; };
const KEY = 'usine-shampouik-v1', rdStore = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const save = rdStore(); export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const H = {}, onF = []; let room = null, dirty = true, tick = 0, ts = 0, last = 0, zs = 0;
const num = (v, d = 0) => typeof v === 'number' && isFinite(v) ? v : d;
export const N = {
  flags: new Set(), gid: '', t0: 0, zone: 0, hero: null, live: false, online: false, me: 'moi', peers: new Map(), state: [0, 0, 0, 0, 0, 5, 0, 0], extra: {}, err: '', lastHost: 0,
  has(f) { return this.flags.has(f); }, count(p) { let n = 0; for (const f of this.flags) if (f.startsWith(p)) n++; return n; }, total(p) { return LIST.filter(f => f.startsWith(p)).length; },
  set(f, by = null) { if (this.flags.has(f) || !IDX.has(f)) return false; this.flags.add(f); dirty = true; this.keep(); for (const q of onF) q(f, by); return true; },
  onFlag(f) { onF.push(f); }, on(k, f) { H[k] = f; },
  send(k, d) { if (room && this.live) room.emit('g', { k, ...d }).catch(() => { }); },
  keep() { if (!this.live) return; save.game = { gid: this.gid, f: pack(this.flags), z: this.zone, d: Date.now(), t: save.game?.gid === this.gid ? save.game.t || 0 : 0 }; store(); },
  goZone(z) { zs = Math.max(zs + 1, Date.now() / 1000 | 0); this.zone = z; this.zs = zs; dirty = true; this.keep(); },
  // les autres joueurs en jeu
  mates() { const o = []; for (const p of this.peers.values()) if (p.live && p.hero) o.push(p); return o; },
  taken() { const o = {}; for (const p of this.peers.values()) if (p.hero && p.fresh()) o[p.hero] = p; return o; },
  get host() { let m = this.me; if (!this.live || document.hidden) return false; for (const p of this.peers.values()) if (p.live && p.act && p.id < m && p.fresh()) return false; return true; },
  get hostId() { let m = document.hidden ? '\uffff' : this.me; for (const p of this.peers.values()) if (p.live && p.act && p.id < m && p.fresh()) m = p.id; return m; },
  async connect() { // rejoint la salle partagée de la page ; sans elle, on joue seul
    const c = window.claude; if (!c?.use) { const { direct } = await import('./direct.js'); room = this.web = await direct(); if (!room) return this.err = 'solo'; this.wire(); return this.err = ''; } let late = false; const q = c.use('room').catch(() => null); room = await Promise.race([q, new Promise(r => setTimeout(() => { late = true; r(null); }, 9000))]); if (!room && late) { this.err = 'solo'; q.then(r => { if (r) { room = r; this.wire(); this.onNet?.(); } }); return this.err; }
    if (!room) return this.err = 'solo'; this.wire(); return this.err = '';
  },
  wire() {
    const no = () => { this.online = false; this.onNet?.(); }; this.err = ''; this.me = 'moi'; const me = () => { const p = room.peers().find(q => q.isMe && q.sameTab); if (p) this.me = p.peer; }; me(); this.online = room.connected(); room.onConnection(s => { this.online = s; dirty = true; this.onNet?.(); }, no);
    room.on('g', m => { if (m.isMe && m.sameTab) return; const d = m.data, p = this.peers.get(m.peer); if (!d || typeof d.k !== 'string' || !p?.live) return; p.at = performance.now(); if (p.id === this.hostId) this.lastHost = p.at; H[d.k]?.(d, p); }, no);
    room.onPeers(({ peers }) => { me(); this.sync(peers); }, no); this.sync(room.peers()); this.push(true);
  },
  sync(list) {
    const seen = new Set(), now = performance.now(); for (const q of list || []) { const id = q.peer; if (!id || (q.isMe && q.sameTab) || q.kind === 'agent') continue; seen.add(id); const d = q.presence || {}; let p = this.peers.get(id); if (!p) { p = { id, at: now, x: 0, y: 0, z: 0, fresh: () => performance.now() - p.at < 6000 }; this.peers.set(id, p); }
      if (d.v !== 1) { p.hero = null; p.live = false; continue; } if (d.n !== p.n) { p.at = now; p.n = d.n; } const was = p.live; p.hero = HEROES.includes(d.h) ? d.h : null; p.act = d.a !== 0; p.gid = String(d.g || ''); p.t0 = num(d.t0); p.s = Array.isArray(d.s) ? d.s.map(v => num(v)) : p.s || [0, 0, 0, 0, 0, 5, 0, 0]; p.x2 = d.x || {}; p.zn = num(d.z?.[0]); p.lg = !!d.l;
      if (!this.live) { p.live = false; p.f = d.f; p.zs = num(d.z?.[1]); continue; }
      if (p.lg && p.gid !== this.gid && p.gid) { if (p.t0 < this.t0 || (p.t0 === this.t0 && p.id < this.me)) { this.gid = p.gid; this.t0 = p.t0; this.flags = new Set(); this.zone = p.zn; zs = num(d.z?.[1]); this.onAdopt?.(); } }
      p.live = p.lg && p.gid === this.gid && !!p.hero; if (!p.live) { if (was) this.onLeave?.(p); continue; } if (!was) this.onJoin?.(p);
      if (d.f !== p.fs) { p.fs = d.f; for (const f of unpack(d.f)) if (!this.flags.has(f)) this.set(f, p); } const s = num(d.z?.[1]); if (s > zs) { zs = s; if (p.zn !== this.zone && MAPS[p.zn]) { this.zone = p.zn; this.keep(); dirty = true; this.onZone?.(p); } }
      if (p.hero === this.hero && p.id < this.me) this.onClash?.(p); }
    for (const [id, p] of this.peers) if (!seen.has(id)) { this.peers.delete(id); if (p.live) this.onLeave?.(p); } this.onList?.();
  },
  begin(o) { // o : {gid, flags, zone, t0}
    this.gid = o.gid; this.flags = new Set(o.flags || []); this.zone = o.zone || 0; this.t0 = o.t0 || Date.now(); zs = o.zs || (Date.now() / 1000 | 0); this.live = true; dirty = true; this.keep(); if (room) try { this.sync(room.peers()); } catch { } },
  join() { for (const p of this.peers.values()) if (p.lg && p.gid && p.fresh()) return { gid: p.gid, flags: unpack(p.f || p.fs), zone: p.zn, t0: p.t0 + 1, zs: p.zs, who: p.hero }; return null; },
  saved() { const g = save.game; return g ? { gid: g.gid, flags: unpack(g.f), zone: g.z || 0 } : null; },
  quit() { this.live = false; dirty = true; this.push(true); },
  pick(h) { this.hero = h; dirty = true; this.push(true); },
  frame(dt) { ts += dt; last += dt; if (last < .083) return; last = 0; this.push(); }, // une douzaine d'envois par seconde
  push(force) { if (!room) return; if (ts > 1) { ts = 0; tick++; dirty = true; } const s = this.state.map((v, i) => i < 3 ? Math.round(v * 20) / 20 : i === 3 ? Math.round(v * 50) / 50 : v), k = s.join() + JSON.stringify(this.extra); if (!force && !dirty && k === this._k) return; this._k = k; dirty = false; room.presence({ v: 1, n: tick, h: this.hero, l: this.live ? 1 : 0, a: document.hidden ? 0 : 1, g: this.gid, t0: this.t0, z: [this.zone, zs], f: pack(this.flags), s, x: this.extra }).catch(() => { }); },
};
document.addEventListener('visibilitychange', () => { dirty = true; tick++; N.push(true); });
export { pack, unpack };
