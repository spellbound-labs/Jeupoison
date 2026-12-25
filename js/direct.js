// Liaison directe entre les téléphones (WebRTC, avec PeerJS), utilisée quand le jeu est hébergé hors de claude.ai.
// Tous ceux qui ont le même code de partie se retrouvent. Chacun prend une place libre (0 à 5), appelle les autres en arrivant,
// puis rappelle les places plus petites quand une liaison se tait :
// personne n'est indispensable, donc un téléphone peut partir ou revenir sans couper les autres.
// Le relais PeerJS sert seulement à se trouver ; ensuite les positions et les messages passent d'un téléphone à l'autre.
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LEN = 5, SEATS = 6, KEY = 'usine-salon';
export const tidy = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LEN), okCode = s => tidy(s).length === LEN;
const make = () => Array.from(crypto.getRandomValues(new Uint8Array(LEN)), v => ABC[v % ABC.length]).join('');
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, keep = c => { try { localStorage.setItem(KEY, c); } catch { } };
const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../lib/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
export async function direct() {
  if (!window.RTCPeerConnection) return null; try { await lib(); } catch { return null; }
  const ask = tidy(new URLSearchParams(location.search).get('salon')); let code = okCode(ask) ? ask : okCode(read()) ? tidy(read()) : make(); keep(code);
  const links = new Map(), pl = [], cl = [], on = {}; let peer = null, seat = -1, up = false, gen = 0, mine = {}, meId = '', full = false;
  const row = (id, p, me) => ({ peer: id, isMe: me, sameTab: me, kind: 'viewer', guest: false, presence: p });
  const list = () => { const o = meId ? [row(meId, mine, true)] : [], now = performance.now(); for (const [id, l] of links) if (l.p && now - l.at < 9000) o.push(row(id, l.p, false)); return o; };
  const tell = () => { const peers = list(); for (const f of pl) f({ peers }); }, state = v => { if (v === up) return; up = v; for (const f of cl) f(v); };
  const wire = (c, g) => { const id = c.peer, base = `shampouik-${code.toLowerCase()}-`; if (!id.startsWith(base)) return c.close(); const old = links.get(id); links.set(id, { c, p: null, at: 0, born: performance.now() }); if (old) old.c.close();
    const cur = () => g === gen && links.get(id)?.c === c;
    c.on('open', () => { if (cur()) c.send({ p: mine }); });
    c.on('data', d => { if (!cur() || !d || typeof d !== 'object') return; const l = links.get(id), back = performance.now() - l.at > 9000; l.at = performance.now(); if (d.p && typeof d.p === 'object') { l.p = d.p; tell(); } else if (back) tell(); if (d.e && typeof d.e === 'object') for (const f of on[d.t] || []) f({ ...row(id, l.p || {}, false), topic: d.t, data: d.e }); });
    const bye = () => { if (cur()) { links.delete(id); tell(); } }; c.on('close', bye); c.on('error', bye); };
  const dial = all => { if (!peer || peer.destroyed || peer.disconnected || seat < 0) return; for (let s = 0; s < (all ? SEATS : seat); s++) { if (s === seat) continue; const id = `shampouik-${code.toLowerCase()}-${s}`, l = links.get(id); const now = performance.now(); if (l && (l.c.open && now - l.at < 9000 || now - l.born < 9000)) continue; if (l) l.c.close(); const c = peer.connect(id, { reliable: true, serialization: 'json' }); if (c) wire(c, gen); } };
  const sit = (s, g) => { // essaie la place s ; déjà prise : la suivante
    if (g !== gen) return; if (s >= SEATS) { full = true; for (const f of cl) f(false); setTimeout(() => { full = false; sit(0, g); }, 8000); return; }
    const id = `shampouik-${code.toLowerCase()}-${s}`, p = new window.Peer(id, { debug: 0, ...window.RELAIS }); peer = p; let seated = false;
    p.on('open', () => { if (g !== gen) return p.destroy(); seated = true; seat = s; meId = id; state(true); tell(); dial(true); }); // en arrivant, on appelle tout le monde : les autres remplacent une ancienne liaison morte
    p.on('connection', c => { if (g === gen) wire(c, g); else c.close(); });
    p.on('disconnected', () => { if (g === gen && seated && !p.destroyed) { state(false); setTimeout(() => { if (g === gen && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, 1500); } });
    p.on('error', e => { if (g !== gen) return; if (e.type === 'peer-unavailable') { const m = /shampouik-\S+/.exec(e.message || '')?.[0], l = links.get(m); if (l && !l.c.open) links.delete(m); return; }
      if (e.type === 'unavailable-id' && !seated) { p.destroy(); sit(s + 1, g); } else if (!seated) { p.destroy(); state(false); setTimeout(() => sit(s, g), 4000); } else if (p.destroyed) { seat = -1; state(false); setTimeout(() => sit(0, g), 3000); } }); };
  const start = () => { gen++; const o = peer; peer = null; seat = -1; meId = ''; for (const l of links.values()) l.c.close(); links.clear(); if (o) o.destroy(); state(false); tell(); sit(0, gen); };
  const send = m => { for (const l of links.values()) if (l.c.open) try { l.c.send(m); } catch { } };
  setInterval(() => { send({ i: 1 }); dial(); tell(); }, 3000); // signe de vie, et rappel des places encore vides
  addEventListener('pagehide', e => { if (!e.persisted) peer?.destroy(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch { } });
  const room = { emit(t, e) { send({ t, e }); return Promise.resolve(); }, on(t, f) { (on[t] ||= []).push(f); }, presence(p) { mine = p; send({ p }); return Promise.resolve(); }, peers: list, onPeers(f) { pl.push(f); }, connected: () => up, onConnection(f) { cl.push(f); },
    get code() { return code; }, get full() { return full; }, join(c) { c = tidy(c); if (c.length !== LEN || c === code) return; code = c; keep(c); try { history.replaceState(null, '', location.pathname + location.hash); } catch { } start(); },
    link: () => `${location.origin}${location.pathname}?salon=${code}` };
  start(); return room;
}
