// Moteur de la saga : rendu, contrôles (manette tactile ou « touche où aller »), physique, caméra, niveaux.
import { THREE, V3, Kit, mats, heroMats, tex, glowSprite, particlesAir, label, canvasTex, uber, DARK, merge, lerp, clamp, damp, rnd } from './kit.js';
import { U, skyDome, Shadows, Post, setSoft } from './gfx.js';
import * as M from './models.js';
import { audio, hush, read } from './audio.js';
import { UI, $, say as uiSay, closeDlg } from './ui.js';

const canvas = $('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = false; renderer.autoClear = false; renderer.setClearColor(0, 0); renderer.info.autoReset = false;
export const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#22387c', 34, 110);
export const camera = new THREE.PerspectiveCamera(42, 1, .6, 260);
export const shadows = new Shadows(1536), post = new Post(renderer); const sky = skyDome(); scene.add(sky); const air = particlesAir(scene);
export const lamp = { set(p, c) { U.lampP.value.copy(p); U.lampC.value.set(c); } };
const fogBase = new THREE.Color(), fogDark = new THREE.Color('#0a0416'), rgbSet = (u, v) => u.value.setRGB(...v);
export function setEnv(e) { const u = sky.u; U.a.value.set(e.a); U.b.value.set(e.b); U.c.value.set(e.c); rgbSet(U.sunC, e.s); rgbSet(U.skyC, e.k); rgbSet(U.grdC, e.g); rgbSet(U.rimC, e.r); rgbSet(U.glo, e.glo); U.fogN.value = e.f[0]; U.fogF.value = e.f[1]; u.stars.value = e.stars || 0; u.aur.value = e.aur || 0; u.cl.value = e.cl; u.clC.value.set(e.clC); u.clS.value.set(e.clS); u.disk.value = e.disk; fogBase.set(e.b); scene.fog.near = e.f[0] * 1.3; scene.fog.far = e.f[1]; const f = post.fin.uniforms; f.gr.value.setRGB(...e.gr); f.sat.value = e.sat || 1.1; air.col.value.set(e.air[0]); air.sp.value = e.air[1]; air.amt.value = e.air[2]; air.sz.value = e.air[3]; U.lampC.value.set(0); }

// ---------- état commun ----------
export const G = { mode: 'menu', busy: true, paused: false, cam: null, shake: 0, lily: false, party: false, T: 0 };
export const P = { pos: V3(), v: V3(), yaw: 0, ground: true, jumps: 0, coyote: 0, buf: 0, walk: 0, stepT: 0, look: null, cheer: 0, speed: 6.3, g: 1, jump: 10, on: null, safe: V3(), carryOn: false, prouts: 0, hp: 5, max: 5, inv: 0, sup: 0, superT: 0, hold: false, glide: false, gems: 0, kills: 0 };
export let hero = null, L = null; let near = null;
export const setHero = h => { hero = h; };
const tweens = [];
export const tween = (d, f, ease = x => x * x * (3 - 2 * x)) => new Promise(r => tweens.push({ t: 0, d, f, r, ease }));
export const wait = s => tween(s, () => { }, x => x);
export const PAL = ['#ff4b5f', '#ffd23f', '#4fe07f', '#58b8ff', '#ff8be0', '#fff'], GOLD = ['#ffc52e', '#ffe27a', '#fff6c8'], SNOW = ['#fff', '#eaf4ff', '#cfe4ff'];

// ---------- particules ----------
const NP = 260, conf = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .13, .05), uber({ glow: .62, hero: 1 }), NP); conf.frustumCulled = false; conf.renderOrder = 4; scene.add(conf);
const cc = new THREE.Color(), ps = Array.from({ length: NP }, (_, i) => { conf.setColorAt(i, cc.set('#fff')); return { p: V3(0, -99, 0), v: V3(), r: V3(), l: 0, s: 1, g: 1, c: new THREE.Color() }; }); let pi = 0;
export function burst(p, n = 26, cols = PAL, sp = 5, up = 6, g = 1) { for (let i = 0; i < n; i++) { const q = ps[pi]; q.p.copy(p); q.f = L?.floor ? -99 : 0; const a = rnd(6.28), r = rnd(.2, 1) * sp; q.v.set(Math.cos(a) * r, rnd(.4, 1) * up, Math.sin(a) * r); q.r.set(rnd(6), rnd(6), rnd(6)); q.l = rnd(.8, 1.7); q.s = rnd(.6, 1.3); q.g = g; q.c.set(cols[Math.random() * cols.length | 0]); pi = (pi + 1) % NP; } }
const puffG = () => { const k = new Kit(); for (const [x, y, z, r] of [[0, 0, 0, .17], [.13, .05, .03, .12], [-.1, .09, -.04, .13], [-.04, -.1, .09, .12], [.03, .03, -.13, .11]]) k.add(new THREE.IcosahedronGeometry(r, 1), '#fff', { p: [x, y, z] }); return k.build().children[0].geometry; };
const NF = 90, puffs = new THREE.InstancedMesh(puffG(), uber({ glow: .14, hero: 1 }), NF); puffs.frustumCulled = false; scene.add(puffs);
const fs = Array.from({ length: NF }, (_, i) => { puffs.setColorAt(i, cc.set('#fff')); return { p: V3(0, -99, 0), v: V3(), l: 0, d: 1, s: 1, c: new THREE.Color() }; }); let fi = 0;
export function puff(p, n, c = '#fff', sp = 1, s = 1) { for (let i = 0; i < n; i++) { const q = fs[fi]; q.p.copy(p); q.v.set(rnd(-1, 1) * sp, rnd(-.6, .7) * sp, rnd(-1, 1) * sp); q.d = q.l = rnd(.35, .7); q.s = s * rnd(.6, 1.2); q.c.set(Array.isArray(c) ? c[i % c.length] : c); fi = (fi + 1) % NF; } }
export function puffI0(x, y, z, vx, vy, vz, c, s = 1) { puff(at(x, y, z), 1, c[Math.random() * c.length | 0], 0, s); const q = puff.last(); q.v.set(vx, vy, vz); q.d = q.l = rnd(.35, .6); }
puff.last = () => fs[(fi + NF - 1) % NF];
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), s3 = V3(), tmp = V3(), vt = V3();
export const at = (x, y, z) => vt.set(x, y, z);
function particles(dt) { // seules les particules vivantes sont envoyées à la carte graphique
  let n = 0; for (const q of ps) { if (q.l <= 0) continue; q.l -= dt; q.v.y -= 13 * q.g * dt; q.v.multiplyScalar(1 - 1.2 * dt); q.p.addScaledVector(q.v, dt); if (q.p.y < q.f + .05 && q.f > -50) { q.p.y = q.f + .05; q.v.y *= -.3; q.v.x *= .7; q.v.z *= .7; } q.r.x += dt * 9; q.r.y += dt * 7; if (q.l <= 0) continue; conf.setMatrixAt(n, m4.compose(q.p, q4.setFromEuler(e3.set(q.r.x, q.r.y, q.r.z)), s3.setScalar(q.s * Math.min(1, q.l * 3)))); conf.setColorAt(n++, q.c); } conf.count = n; conf.visible = n > 0; if (n) conf.instanceMatrix.needsUpdate = conf.instanceColor.needsUpdate = true;
  n = 0; for (const q of fs) { if (q.l <= 0) continue; q.l -= dt; q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - 3 * dt); if (q.l <= 0) continue; const k = Math.sin(Math.PI * Math.min(1, q.l / q.d * .85 + .1)); q.a = (q.a ?? rnd(6)) + dt * 2; puffs.setMatrixAt(n, m4.compose(q.p, q4.setFromEuler(e3.set(q.a * .7, q.a, 0)), s3.setScalar(Math.max(.001, k * q.s * (1.5 - q.l / q.d * .6))))); puffs.setColorAt(n++, q.c); } puffs.count = n; puffs.visible = n > 0; if (n) puffs.instanceMatrix.needsUpdate = puffs.instanceColor.needsUpdate = true;
}
// ombre ronde sous le lutin, flèche, anneau de destination
const flat = (map, color, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: op, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; scene.add(m); return m; };
const drop = flat(tex.blob, '#fff', .9), arrow = M.arrowModel(); scene.add(arrow); arrow.traverse(m => m.renderOrder = 4);
const redM = uber({ color: '#ff3b4e', glow: .8, hero: 1 });
const ringM = new THREE.Mesh(new THREE.TorusGeometry(.6, .07, 6, 30), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .9 })); ringM.rotation.x = Math.PI / 2; ringM.visible = false; ringM.renderOrder = 4; scene.add(ringM);
const reds = Array.from({ length: 4 }, () => { const a = M.arrowModel(); a.traverse(m => { if (m.isMesh) m.material = redM; }); a.visible = false; scene.add(a); return a; });

// ---------- contrôles ----------
export const In = { x: 0, z: 0, target: null }, keys = {};
export const input = () => { let x = In.x + ((keys.d || keys.arrowright ? 1 : 0) - (keys.q || keys.a || keys.arrowleft ? 1 : 0)), z = In.z + ((keys.s || keys.arrowdown ? 1 : 0) - (keys.z || keys.w || keys.arrowup ? 1 : 0)); const l = Math.hypot(x, z); return l > 1 ? [x / l, z / l] : [x, z]; };
const ray = new THREE.Raycaster(), plane = new THREE.Plane(V3(0, 1, 0), 0), ndc = new THREE.Vector2();
{
  const stick = $('stick'), nub = $('nub'); let id = null, ox = 0, oy = 0;
  const set = (dx, dy) => { const l = Math.hypot(dx, dy), m = 46, k = l > m ? m / l : 1; nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; const n = Math.min(1, l / m); if (n < .14) In.x = In.z = 0; else { In.x = dx / l * n; In.z = dy / l * n; } };
  const home = () => { stick.style.cssText = ''; nub.style.transform = ''; In.x = In.z = 0; id = null; };
  const aim = e => { if (L?.steer) { In.x = clamp((e.clientX / innerWidth - .5) * 3.2, -1, 1); In.z = clamp((e.clientY / innerHeight - .55) * 3.2, -1, 1); return; } ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); plane.constant = -P.pos.y; if (ray.ray.intersectPlane(plane, tmp)) { In.target = (In.target || V3()).copy(tmp); In.stuck = 0; } };
  canvas.addEventListener('pointerdown', e => { audio.start(); if (G.mode !== 'play' || G.busy || id !== null) return; if (!G.lily && e.clientX > innerWidth * .62 && !L?.steer) return; id = e.pointerId; try { canvas.setPointerCapture(id); } catch { } if (G.lily) { aim(e); if (!L?.steer) audio.tap(); return; } ox = e.clientX; oy = e.clientY; stick.style.cssText = `left:${ox - 65}px;top:${oy - 65}px;bottom:auto;opacity:1`; set(0, 0); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (G.lily) return aim(e); let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy); if (l > 74) { ox += dx * (1 - 74 / l); oy += dy * (1 - 74 / l); stick.style.left = ox - 65 + 'px'; stick.style.top = oy - 65 + 'px'; dx = e.clientX - ox; dy = e.clientY - oy; } set(dx, dy); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => { if (e.pointerId === id) home(); });
  G.dropStick = () => { home(); In.target = null; };
  const press = (b, fn) => { b.addEventListener('pointerdown', e => { e.preventDefault(); audio.start(); b.classList.add('on'); fn(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); b.addEventListener('keydown', e => { if (e.key === 'Enter') fn(); }); };
  press($('jump'), () => { P.buf = .14; P.hold = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('jump').addEventListener(n, () => P.hold = false); press($('act'), () => doAct()); press($('sup'), () => L?.super?.());
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && G.mode === 'play') e.preventDefault(); if (e.repeat) return; keys[k] = 1; if (G.mode !== 'play') return; if (k === ' ') { if (UI.next) UI.next(); else { P.buf = .14; P.hold = true; } } if (k === 'f' && !G.busy) L?.super?.(); if (k === 'e' || k === 'enter') { if (UI.next) UI.next(); else if (!G.busy) doAct(); } if (k === 'escape' || k === 'p') G.onPause?.(); });
  addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; if (e.key === ' ') P.hold = false; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
}

// ---------- physique ----------
let R = .42; export const setR = v => { R = v; };
function collide() { for (const s of L.near) {
  if (s.off || P.pos.y >= s.y1 - .36 || P.pos.y + 1.6 <= s.y0) continue;
  if (s.r) { const dx = P.pos.x - s.x, dz = P.pos.z - s.z, d = Math.hypot(dx, dz), m = s.r + R; if (d < m) { const k = d > .001 ? m / d : 0; P.pos.x = s.x + (k ? dx * k : m); P.pos.z = s.z + dz * k; } }
  else { const cx = clamp(P.pos.x, s.x0, s.x1), cz = clamp(P.pos.z, s.z0, s.z1), dx = P.pos.x - cx, dz = P.pos.z - cz, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue; if (d2 > 1e-6) { const k = R / Math.sqrt(d2); P.pos.x = cx + dx * k; P.pos.z = cz + dz * k; } else { const a = [P.pos.x - s.x0, s.x1 - P.pos.x, P.pos.z - s.z0, s.z1 - P.pos.z], i = a.indexOf(Math.min(...a)); if (i === 0) P.pos.x = s.x0 - R; if (i === 1) P.pos.x = s.x1 + R; if (i === 2) P.pos.z = s.z0 - R; if (i === 3) P.pos.z = s.z1 + R; } } } }
function floorAt(px = P.pos.x, py = P.pos.y, pz = P.pos.z) { let y = L.floor ? L.floor(px, pz) : 0, f = null; const r = .26; for (const s of L.near) { if (s.off || s.y1 > py + .37 || s.y1 <= y) continue; const hit = s.r ? Math.hypot(px - s.x, pz - s.z) < s.r + r * .6 : px > s.x0 - r && px < s.x1 + r && pz > s.z0 - r && pz < s.z1 + r; if (hit) { y = s.y1; f = s; } } return [y, f]; }
export { floorAt };
function movePlayer(dt) {
  if (hero.off) return;
  let [ix, iz] = input(); if (G.lily && In.target && !G.busy) { const dx = In.target.x - P.pos.x, dz = In.target.z - P.pos.z, d = Math.hypot(dx, dz); if (d < .3) In.target = null; else { const k = Math.min(1, d * 1.3); ix = dx / d * k; iz = dz / d * k; In.stuck = (In.stuck || 0) + ((P.adv ?? 1) < .25 ? dt : -dt); if (In.stuck > .7) In.target = null; } }
  if (G.busy) ix = iz = 0; const px0 = P.pos.x, pz0 = P.pos.z, l = Math.hypot(ix, iz), sp = P.speed * (P.veh ? 2.1 : 1) * (P.slow > 0 ? .5 : 1) * (P.fast > 0 ? 1.45 : 1), k = P.veh ? 4.5 : P.ground ? (P.on?.ice ? 1.6 : 13) : 7;
  P.v.x = damp(P.v.x, ix * sp, k, dt); P.v.z = damp(P.v.z, iz * sp, k, dt); P.walk = Math.min(1, Math.hypot(P.v.x, P.v.z) / sp);
  if (l > .15) P.look = Math.atan2(ix, iz); turn(dt); P.coyote -= dt; P.buf -= dt;
  if (P.buf > 0 && !G.busy && !G.lily) {
    if (P.coyote > 0) { P.v.y = P.jump; P.buf = P.coyote = 0; P.jumps = 1; P.ground = false; P.on = null; audio.jump(); puff(tmp.copy(P.pos), 4, '#fff', 1.6, .6); hero.sv += 2.2; }
    else if (P.jumps < 2) { P.v.y = P.jump * .96; P.buf = 0; P.jumps = 2; P.prouts++; audio.prout(); puff(tmp.set(P.pos.x - Math.sin(P.yaw) * .35, P.pos.y + .5, P.pos.z - Math.cos(P.yaw) * .35), 9, ['#c5e85a', '#e6f29a', '#9fcf3e'], 2, 1.15); burst(tmp, 5, GOLD, 2, 1); hero.sv += 3; }
  }
  if (P.ground && L.belt && !G.busy) { const b = L.belt(P.pos.x, P.pos.z); if (b) { P.pos.x += b[0] * dt; P.pos.z += b[1] * dt; } } if (P.push) { P.pos.x += P.push[0] * dt; P.pos.z += P.push[1] * dt; }
  if (P.on && !P.on.off && P.on.vx !== undefined) { P.pos.x += P.on.vx * dt; P.pos.z += P.on.vz * dt; P.pos.y += P.on.vy * dt; }
  P.v.y -= (P.v.y < 0 ? 29 : 25) * P.g * dt; P.glide = !!(L.canGlide && P.hold && !P.ground && P.v.y < 0 && P.jumps > 0 && !G.busy); if (P.glide) { P.v.y = Math.max(P.v.y, -1.7); if (P.lift > 0) P.v.y = Math.min(6.5, P.v.y + 60 * dt); } const n = Math.max(1, Math.ceil(Math.hypot(P.v.x, P.v.z) * dt / .2));
  for (let i = 0; i < n; i++) { const ox = P.pos.x, oz = P.pos.z; P.pos.x += P.v.x * dt / n; P.pos.z += P.v.z * dt / n; collide();
    if (L.noFall && floorAt()[0] < -.3) { const nx = P.pos.x, nz = P.pos.z; P.pos.x = ox; if (floorAt()[0] < -.3) { P.pos.x = nx; P.pos.z = oz; if (floorAt()[0] < -.3) P.pos.x = ox; } } }
  if (L.bounds) { P.pos.x = clamp(P.pos.x, L.bounds[0], L.bounds[1]); P.pos.z = clamp(P.pos.z, L.bounds[2], L.bounds[3]); }
  P.adv = l > .2 ? Math.hypot(P.pos.x - px0, P.pos.z - pz0) / (sp * dt * l + 1e-6) : 1;
  if (G.lily && In.target && P.ground && !P.veh && P.adv < .6) { const ax = P.pos.x + ix / l * 1, az = P.pos.z + iz / l * 1; for (const s of L.near) { if (s.off || s.y1 < P.pos.y + .3 || s.y1 > P.pos.y + 1.65) continue; if (s.r ? Math.hypot(ax - s.x, az - s.z) < s.r : ax > s.x0 && ax < s.x1 && az > s.z0 && az < s.z1) { P.v.y = P.jump; P.ground = false; P.on = null; P.jumps = 1; In.stuck = 0; audio.jump(); hero.sv += 2; break; } } } // Lily saute toute seule sur les marches
  const [fy, f] = floorAt(), was = P.ground, vy = P.v.y; P.pos.y += P.v.y * dt;
  if (P.pos.y <= fy + (was && P.v.y <= 0 ? .36 : 0) && P.v.y <= 0) {
    P.pos.y = was ? damp(P.pos.y, fy, 24, dt) : fy; if (Math.abs(P.pos.y - fy) < .01) P.pos.y = fy; P.v.y = 0; P.on = f;
    if (f?.bounce && !G.busy) { P.v.y = f.bounce; P.ground = false; P.on = null; P.jumps = 1; P.coyote = 0; audio.boing(); hero.sv += 4; f.sq = 1; burst(P.pos, 8, PAL, 3, 3); L.onLand?.(f); return; }
    if (!was) { hero.land(-vy); audio.land(clamp(-vy / 12, .2, 1)); puff(P.pos, 4, '#fff', 1.4, .5); L.onLand?.(f); }
    P.ground = true; P.jumps = 0; P.coyote = .11; if ((P.st = (P.st || 0) - dt) < 0 && f && !f.noSafe && f.vx === undefined) { P.st = .12; const q = .95, ok = [[q, 0], [-q, 0], [0, q], [0, -q]].every(([a, b]) => { const r = floorAt(P.pos.x + a, P.pos.y + .1, P.pos.z + b); return Math.abs(r[0] - fy) < .5 && !r[1]?.noSafe; }); if (ok || P.safe.distanceTo(P.pos) > 16) P.safe.copy(P.pos); }
    if (P.walk > .3) { P.stepT -= dt * P.walk; if (P.stepT < 0) { P.stepT = .2; audio.step(); } }
  } else { P.ground = false; P.on = null; if (was && P.jumps === 0 && P.coyote <= 0) P.jumps = 1; }
  const hz = L.hazard ? L.hazard(P.pos.x, P.pos.z) : (L.killY ?? -20); if (P.pos.y < hz) { L.onHazard?.(); if (!G.lily && P.superT <= 0 && P.hp > 1) { P.hp--; UI.hearts(P.hp, P.max); } respawn(); P.inv = 1.8; }
}
export function hurt(fx, fz, n = 1) { // un coup : on perd un cœur et on recule
  if (P.inv > 0 || G.busy || L.done) return false; const a = Math.atan2(P.pos.x - fx, P.pos.z - fz); P.v.x = Math.sin(a) * 8; P.v.z = Math.cos(a) * 8; P.v.y = 5.5; P.ground = false; P.inv = 1.5; hero.land(7); if (P.superT > 0) return false;
  audio.boing(); G.shake = .16; if (G.lily) { P.inv = 1; return false; } P.hp -= n; audio.bad(); UI.hearts(P.hp, P.max); burst(at(P.pos.x, P.pos.y + 1, P.pos.z), 12, ['#ff4b5f', '#ff9aa8'], 4, 5); if (P.hp <= 0) faint(); return true;
}
export function heal(n = 1) { P.hp = Math.min(P.max, P.hp + n); UI.hearts(P.hp, P.max); }
export async function faint() { if (G.busy) return; G.busy = true; G.dropStick(); audio.prout(); UI.toast(['Oups ! On recommence là', 'Même pas mal !', 'Prout de secours !'][Math.random() * 3 | 0]); puff(at(P.pos.x, P.pos.y + 1, P.pos.z), 16, ['#fff', '#cfe4ff'], 3, 1.6); hero.visible = false; const l = L; await wait(1.1); if (l !== L || l.dead) return; const c = L.check || P.safe; P.pos.copy(c); P.safe.copy(c); L.back?.(); P.pos.y += .1; P.v.set(0, 0, 0); P.hp = P.max; UI.hearts(P.hp, P.max); P.inv = 2.5; hero.visible = true; hero.snap(); G.busy = false; L.onFaint?.(); }
export function respawn() { audio.prout(); const c = P.safe; P.pos.set(c.x, c.y + 2.6, c.z); P.v.set(0, 0, 0); P.jumps = 2; P.ground = false; hero.snap(); puff(P.pos, 14, ['#fff', '#dff0ff'], 2.4, 1.4); L.onFall?.(); L.back?.(); }
export function turn(dt, k = 14) { if (P.look === null) return; let d = (P.look - P.yaw) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; P.yaw += d * (1 - Math.exp(-k * dt)); }

// ---------- niveaux ----------
export class Level {
  constructor(def) {
    this.def = def; this.g = new THREE.Group(); scene.add(this.g); this.solids = []; this.upd = []; this.items = []; this.acts = []; this.mv = []; this.cam = { ...(def.cam || {}) }; this.bounds = def.bounds; this.killY = def.killY; this.goalText = ''; this.hint = null; this.sol = null; this.t = 0; this.done = false; this.dead = false; this.steer = !!def.steer; this.elves = []; this.near = []; this.nt = 0; this.mods = []; this.gemL = []; this.way = []; this.wi = 0;
  }
  kit(fn, shadow) { const k = new Kit(); fn(k); const g = k.build(shadow); this.g.add(g); return g; }
  grp(x = 0, y = 0, z = 0, parent = this.g) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  box(x, z, w, d, h, y0 = 0, o = {}) { const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1: h, ...o }; this.solids.push(s); return s; }
  cyl(x, z, r, h, y0 = 0, o = {}) { const s = { x, z, r, y0, y1: h, ...o }; this.solids.push(s); return s; }
  glow(x, y, z, c, s, o = .5, p = this.g) { const g = glowSprite(c, s, o); g.position.set(x, y, z); p.add(g); return g; }
  label(x, y, z, t, o) { const m = label(t, o); m.position.set(x, y, z); this.g.add(m); return m; }
  // objet à ramasser en passant dessus
  item(m, x, y, z, fn, o = {}) { m.position.set(x, y, z); this.g.add(m); const it = { m, x, y, z, r: 1, h: 1.6, spin: 1.6, bob: .14, fn, o: rnd(9), ...o }; this.items.push(it); return it; }
  star(x, y, z, fn, o) { return this.item(M.starModel(), x, y, z, fn, { spin: 2, ...o }); }
  poop(id, x, y, z) { if (this.def.S?.poops?.[id]) return; const it = this.item(M.goldenPoop(.8), x, y, z, () => { audio.poop(); audio.prout(); burst(at(x, y + .6, z), 40, GOLD, 5, 8); P.cheer = 1.2; G.onPoop?.(id); }, { spin: .8, secret: 1 }); return it; }
  candies(list) { const pal = ['#ff4b5f', '#ffd23f', '#4fe07f', '#58b8ff', '#ff8be0', '#ff8b3d']; list.forEach(([x, y, z], i) => this.item(M.candyModel(pal[i % 6]), x, y + .55, z, () => { audio.candy(this._cn = (this._ct > this.t ? this._cn + 1 : 0)); this._ct = this.t + 1.4; burst(at(x, y + .6, z), 6, PAL, 2.4, 3.5); }, { r: .85 })); }
  act(x, z, r, label, fn, on, y = 0) { const a = { x, z, r, y, label, fn, on }; this.acts.push(a); return a; }
  async say(lines, o = {}) { G.busy = true; G.dropStick(); UI.action(null); await uiSay(o.who || 'Lilouniotte', lines, { pitch: o.pitch || 1.1, auto: G.lily, talk: v => { if (this.guide) this.guide.talk = v; } }); if (this.dead) return new Promise(() => { }); G.busy = false; P.buf = 0; }
    // gemmes : un seul objet instancié pour tout le niveau
  gem(x, y, z, v = 1) { const g = { x, y, z, v, got: false, o: this.gemL.length }; this.gemL.push(g); return g; }
  ready() { const n = this.gemL.length + 60, k = new Kit(); k.add(new THREE.OctahedronGeometry(.27), '#ffffff', { s: [.85, 1.25, .85], m: 'gem' }); const im = this.gemI = new THREE.InstancedMesh(k.build().children[0].geometry, heroMats.gem, n); im.frustumCulled = false; im.count = 0; const c = new THREE.Color('#fff'); for (let i = 0; i < n; i++) im.setColorAt(i, c); this.g.add(im); im.renderOrder = 4; }
  async win() { if (this.done) return; this.done = true; G.busy = true; G.dropStick(); UI.action(null); this.goalText = 'Bravo !'; P.cheer = 9; audio.poop(); for (let i = 0; i < 3; i++) { burst(at(P.pos.x, P.pos.y + 2, P.pos.z), 36, PAL, 6, 8); await wait(.4); } await wait(.8); this.resolve(); }
  unload() { this.dead = true; tweens.length = 0; scene.remove(this.g); this.g.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.elves.forEach(e => e.dispose()); UI.banner(null); UI.slots(null); }
}
export function start(def, h, S) { // crée le niveau et place le lutin
  L?.unload(); closeDlg(); def.S = S; L = new Level(def); hero = h; h.visible = true; setEnv(def.env); L.check = null;
  DARK.k.value = 0; DARK.r.value = 0; P.inv = 0; P.superT = 0; P.hold = false; P.glide = false; P.lift = 0; Object.assign(P, { yaw: Math.PI, look: Math.PI, ground: true, jumps: 0, coyote: 0, buf: 0, walk: 0, cheer: 0, on: null, g: def.g || 1, speed: def.speed || (h.look.style === 'fire' ? 5.6 : 6.3), jump: def.jump || 10 }); P.pos.set(...(def.spawn || [0, 0, 0])); P.v.set(0, 0, 0); P.safe.copy(P.pos);
  G.lily = h.look.style === 'fire'; G.cam = null; G.busy = false; G.dropStick(); In.target = null; h.snap(); $('hud').classList.toggle('lily', G.lily || !!def.nojump); L.promise = new Promise(r => L.resolve = r);
  def.build(L); if (!L.stage && !L.run) L.ready(); refreshNear(true); h.xray = !L.stage && !L.run; if (def.th || L.th) for (const k in L.th.foes) L.th.foes[k](); return L;
}
export function clearLevel() { L?.unload(); L = null; }
function refreshNear(all) { L.nt = .25; L.near = L.solids.filter(s => { const x = s.r ? s.x : (s.x0 + s.x1) / 2, z = s.r ? s.z : (s.z0 + s.z1) / 2, e = s.r || Math.max(s.x1 - s.x0, s.z1 - s.z0) / 2; return Math.abs(x - P.pos.x) < 14 + e && Math.abs(z - P.pos.z) < 14 + e; }); L.cull?.(); }
const GC = ['#35e0ff', '#ff5fb0', '#ffd23f', '#6fe85a', '#b57bff'].map(c => new THREE.Color(c));
function gemsUpdate(dt, t) { if (!L.gemI) return; let n = 0; const mg = P.magnet || 1.1; for (const g of L.gemL) { if (g.got || Math.abs(g.z - P.pos.z) > 34) continue; const dx = P.pos.x - g.x, dy = P.pos.y + .8 - g.y, dz = P.pos.z - g.z, d = Math.hypot(dx, dy, dz); if (G.mode === 'play' && (!G.busy || L.flyG)) { if (d < .95 + (L.flyG ? .5 : 0)) { g.got = true; P.gems += g.v; P.sup = Math.min(1, P.sup + .009); audio.candy(L._cn = (L._ct > L.t ? L._cn + 1 : 0)); L._ct = L.t + 1.2; burst(at(g.x, g.y, g.z), 4, PAL, 2, 3); UI.gems(P.gems); continue; } if (d < mg + 1) { const k = Math.min(1, dt * 11); g.x += dx * k; g.y += dy * k; g.z += dz * k; } } if (g.vy !== undefined) { g.vy -= 20 * dt; g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt; if (g.y < g.f) { g.y = g.f; delete g.vy; } } m4.compose(vt.set(g.x, g.y + Math.sin(t * 3 + g.o) * .08, g.z), q4.setFromEuler(e3.set(0, t * 2.4 + g.o, 0)), s3.setScalar(1)); L.gemI.setMatrixAt(n, m4); L.gemI.setColorAt(n, GC[g.o % 5]); if (++n >= L.gemI.instanceMatrix.count) break; } L.gemI.count = n; L.gemI.instanceMatrix.needsUpdate = true; L.gemI.instanceColor.needsUpdate = true; }
export function dropGems(x, y, z, n, f = y) { for (let i = 0; i < n; i++) { const a = rnd(6.28), g = L.gem(x, y + .8, z); g.vx = Math.cos(a) * rnd(1, 3); g.vz = Math.sin(a) * rnd(1, 3); g.vy = rnd(4, 7); g.f = f + .55; } }
function findAct() { if (G.busy || !L) return null; if (L.prio) return L.anyAct(); let b = null, bd = 1e9; for (const a of L.acts) { if (a.on && !a.on()) continue; const d = Math.hypot(P.pos.x - a.x, P.pos.z - a.z); if (d < a.r && Math.abs(P.pos.y - (a.y || 0)) < 2 && d < bd) { b = a; bd = d; } } return b || L.anyAct?.() || null; }
const doAct = () => { if (near && !G.busy && G.mode === 'play') { near.fn(near); } };
function levelUpdate(dt, t) {
  L.t += dt; if ((L.nt -= dt) < 0) refreshNear(); for (const f of L.upd) f(dt, L.t); gemsUpdate(dt, t); P.inv = Math.max(0, P.inv - dt);
  const y = P.pos.y + .8; for (let i = L.items.length - 1; i >= 0; i--) { const q = L.items[i]; if (q.got) continue; q.m.rotation.y = q.spin * t + q.o; q.m.position.y = q.y + Math.sin(t * 2.8 + q.o) * q.bob; if (q.off || G.mode !== 'play' || G.busy) continue; if (Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < q.r && Math.abs(q.y + .4 - y) < q.h) { if (q.keep) q.fn(q); else { q.got = true; this_remove(q); L.items.splice(i, 1); q.fn(q); } } }
  for (const s of L.near) if (s.sq && s.mesh) { s.sq = damp(s.sq, 0, 6, dt); s.mesh.scale.y = 1 - Math.sin(s.sq * 9) * s.sq * .3; }
}
const this_remove = q => q.m.parent?.remove(q.m);

// ---------- caméra ----------
const cam = { f: V3(0, 1.6, 0), d: 10, p: .4, y: 0 };
let zoomK = 1; const this_zoom = dt => zoomK = damp(zoomK, L.arena ? 1.24 : 1, 2.4, dt || .016);
export function cameraUpdate(dt, t, hard) {
  const port = innerWidth < innerHeight; let fx, fy, fz, d, p, y = 0, k = 4.5; const c = G.cam || (L?.def.fixed ? L.cam : null);
  if (c) { fx = c.x; fy = c.y; fz = c.z; d = c.dist * (port ? c.port ?? 1.25 : 1); p = c.pitch; y = c.spin || 0; k = c.k || 3.6; if (!$('dlg').classList.contains('hide') && c.pitch < .6) fy -= port ? 1 : 1.1; }
  else if (L) { const q = L.cam; fx = P.pos.x + P.v.x * .16; fy = P.pos.y * (q.fy ?? .85) + 1.1; fz = P.pos.z + P.v.z * .1 - (q.ahead ?? (port ? 3.1 : 1.8)); const zz = this_zoom(dt) * (P.veh ? 1.22 : 1); d = (port ? 17 : 15) * (q.zoom || 1) * zz; p = (q.pitch ?? (port ? .53 : .5)) + (zz - 1) * .7; if (L.arena) { fx += (L.arena[0] - fx) * .6; fz += (L.arena[1] - 1 - fz) * .35; } if (!$('dlg').classList.contains('hide')) { fz += port ? 2.4 : 1.6; } const b = L.boss; if (b && !b.dead) { const dx = clamp((b.x - P.pos.x) * .5, port ? -3 : -7, port ? 3 : 7), dz = clamp((b.z - P.pos.z) * .5, -5, 2.6), sx = Math.abs(b.x - P.pos.x) * .5 + b.r * .7 + 1.2; fx += dx; fz += dz + (port ? 1.9 : .3); fy += .3; p += port ? .1 : 0; d = clamp(sx / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect), port ? 17.5 : 14.5, port ? 23 : 19); d = Math.max(d, port ? 0 : 13 + Math.abs(dz) * 1.1); k = 3; } }
  else { fx = 0; fy = 1; fz = 0; d = 10; p = .3; }
  const q = hard ? 1 : 1 - Math.exp(-k * dt); cam.f.x += (fx - cam.f.x) * q; cam.f.y += (fy - cam.f.y) * q; cam.f.z += (fz - cam.f.z) * q; cam.d += (d - cam.d) * q; cam.p += (p - cam.p) * q; cam.y += (y - cam.y) * q; G.shake = damp(G.shake, 0, 3, dt);
  camera.position.set(cam.f.x + Math.sin(cam.y) * Math.cos(cam.p) * cam.d, cam.f.y + Math.sin(cam.p) * cam.d, cam.f.z + Math.cos(cam.y) * Math.cos(cam.p) * cam.d); camera.lookAt(cam.f.x + rnd(-1, 1) * G.shake, cam.f.y + rnd(-1, 1) * G.shake, cam.f.z);
  U.t.value = t; U.hero.value.copy(P.pos); air.t.value = t; L?.back3?.follow(cam.f); air.c.value.copy(cam.f); air.px.value = post.h * .9;
}
export const camNow = cam;

// ---------- boucle ----------
export function update(dt) {
  G.T += dt; const t = G.T; for (const w of [...tweens]) { if (!tweens.includes(w)) continue; w.t += dt; const k = Math.min(1, w.t / w.d); w.f(w.ease(k)); if (k >= 1) { const i = tweens.indexOf(w); if (i >= 0) tweens.splice(i, 1); w.r(); } }
  P.cheer = Math.max(0, P.cheer - dt);
  if (L) {
    if (G.mode === 'play') { if (L.move) L.move(dt); else movePlayer(dt); G.S && (G.S.t += dt); }
    levelUpdate(dt, t); if (!L) return; L.elves.forEach(e => e.update(dt, e.st || { speed: 0, vy: 0 }));
    L.after?.(dt, t); if (hero && !L.stage && !hero.off) { hero.root.position.copy(P.pos); hero.root.position.y += P.seat || 0; hero.root.rotation.y = P.yaw; hero.update(dt, { speed: P.walk, air: !P.ground && !hero.sit && !L.noAir, vy: P.v.y, carry: P.carryOn, cheer: P.cheer > 0, talk: G.busy, sit: !!P.veh || L.sit, wave: P.wave > 0, glide: P.glide || L.flying }); hero.root.visible = !P.hide && (P.inv <= 0 || P.superT > 0 || G.busy || Math.sin(t * 38) > -.3); }
    scene.fog.color.copy(fogBase).lerp(fogDark, DARK.k.value); const show = G.mode === 'play' && !G.busy; near = show ? findAct() : null; UI.action(near ? near.label : null); UI.goal(L.goalText); if (G._q !== G.busy) { G._q = G.busy; $('hud').classList.toggle('quiet', G.busy); }
    const h = L.hint && (typeof L.hint === 'function' ? L.hint() : L.hint); arrow.visible = !!(show && h && Math.hypot(h[0] - P.pos.x, h[1] - P.pos.z) > 2.4); if (arrow.visible) { const a = Math.atan2(h[0] - P.pos.x, h[1] - P.pos.z), r = 1.55 * (G.lily ? 1.25 : 1); arrow.position.set(P.pos.x + Math.sin(a) * r, P.pos.y + .16, P.pos.z + Math.cos(a) * r); arrow.rotation.y = a; arrow.scale.setScalar((G.lily ? 1.35 : .85) + Math.sin(t * 5) * .1); }
    { let n = 0; if (L.arena && show) for (const f of L.foes) { if (n > 3) break; const v = tmp.set(f.x, f.y + .8, f.z).project(camera); if (Math.abs(v.x) < .96 && v.y > -.6) continue; const a = Math.atan2(f.x - P.pos.x, f.z - P.pos.z), r = reds[n++]; r.visible = true; r.position.set(P.pos.x + Math.sin(a) * 2, P.pos.y + .2, P.pos.z + Math.cos(a) * 2); r.rotation.y = a; r.scale.setScalar(.7 + Math.sin(t * 9) * .1); } for (; n < 4; n++) reds[n].visible = false; if (L.arena && !L.goal0) L.goal0 = L.goalText; if (L.goal0) { L.goalText = L.arena ? `Encore *${L.foes.filter(f => f.wave).length} monstre${L.foes.filter(f => f.wave).length > 1 ? 's' : ''}* !` : L.goal0; if (!L.arena) L.goal0 = null; } }
    ringM.visible = !!(G.lily && In.target && show); if (ringM.visible) { ringM.position.set(In.target.x, P.pos.y + .1, In.target.z); ringM.scale.setScalar(1 + Math.sin(t * 8) * .12); }
    const fy = L.stage || L.move ? null : floorAt()[0]; drop.visible = fy !== null && fy > -50 && G.mode === 'play'; if (drop.visible) { const k = clamp(1.7 - (P.pos.y - fy) * .12, .7, 1.7) * (hero ? hero.S0 : 1); drop.position.set(P.pos.x, fy + .03, P.pos.z); drop.scale.set(k, k, 1); }
  } else { arrow.visible = ringM.visible = drop.visible = false; reds.forEach(r => r.visible = false); }
  if (G.party && Math.random() < dt * 9) burst(tmp.set(cam.f.x + rnd(-6, 6), cam.f.y + 7, cam.f.z + rnd(-4, 3)), 5, PAL, 2, 1, .35);
  particles(dt); cameraUpdate(dt, t);
}
// Qualité automatique : on mesure le vrai temps d'affichage et on allège seulement si c'est utile.
const TIERS = [{ pr: 2, sh: 1536, post: 1, soft: 1, ms: 4, gr: 1 }, { pr: 1.6, sh: 1280, post: 1, soft: 1, ms: 4, gr: .8 }, { pr: 1.3, sh: 1024, post: 1, soft: 0, ms: 2, gr: .55 }, { pr: 1.2, sh: 1024, post: 0, soft: 0, ms: 0, gr: .4, half: 1 }, { pr: .95, sh: 768, post: 0, soft: 0, ms: 0, gr: .25, half: 1 }];
let tier = 1, last = 0, skip = 30, lock = 0, good = 0, odd = 0, sdt = 1 / 60, prev = 0; const T0 = []; try { const q = localStorage.getItem('tp-qualite2'); if (q !== null) tier = Math.min(4, Math.max(0, +q)); else if ((navigator.hardwareConcurrency || 8) < 5) tier = 2; } catch { }
export const loopCtl = { raf: true, get tier() { return tier; }, set tier(v) { apply(v); }, fps: 60 };
function apply(v) { tier = v; const q = TIERS[v]; post.on = !!q.post; if (shadows.n !== q.sh) shadows.set(q.sh); setSoft(!!q.soft); size(); skip = 14; T0.length = 0; try { localStorage.setItem('tp-qualite2', v); } catch { } }
export function size() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, TIERS[tier].pr); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 60 : 43; camera.updateProjectionMatrix(); post.size(Math.round(w * pr), Math.round(h * pr)); }
addEventListener('resize', () => { size(); cameraUpdate(0, G.T, true); }); apply(tier);
export function draw() { renderer.info.reset(); const q = TIERS[tier]; if (!q.half || (odd ^= 1)) shadows.render(renderer, scene, cam.f.clone().add(tmp.set(0, 0, -4))); post.render(scene, camera); }
export function loop(now) {
  if (loopCtl.raf) requestAnimationFrame(loop); const ms = Math.min(120, now - last); last = now; if (G.paused) { skip = 20; return; }
  sdt += (Math.min(.06, ms / 1000) - sdt) * (ms > 50 ? 1 : .35); const dt = sdt; if (dt > .034) { update(dt / 2); update(dt / 2); } else update(dt); draw();
  if (G.mode !== 'play' && G.mode !== 'stage' || skip-- > 0) return; T0.push(ms); if (T0.length < 28) return; T0.sort((a, b) => a - b); const m = T0[14], hi = T0[23]; T0.length = 0; loopCtl.fps = 1000 / m;
  if (m > 19.5 || hi > 27) { good = 0; if (tier < 4 && lock < 3) { if (prev && Math.abs(m - prev) < prev * .06 && m > 30 && m < 36) { lock = 3; apply(Math.max(1, tier - 2)); return; } prev = m; if (tried === tier) lock = 2; apply(tier + 1); } } // écran bridé à 30 : alléger ne sert à rien
  else { prev = 0; if (++good > 9 && tier > 0 && lock < 1 && m < 17.8) { good = 0; tried = tier - 1; apply(tier - 1); } }
}
let tried = -1;
export { merge, uber, U, DARK, canvasTex, M, Kit, THREE, V3, lerp, clamp, damp, rnd, label, audio, read, hush, UI, $, tex, mats, glowSprite, closeDlg };
