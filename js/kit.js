// Boîte à outils 3D : matières, formes fusionnées, tubes souples, textures dessinées au canvas.
import * as THREE from 'three';
import { DARK, uber, CAST } from './gfx.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

// Toutes les formes partagent la même matière : le type (mat, brillant, or, gemme, lumière) est inscrit dans chaque sommet.
export const foeMat = uber({ foe: 1 }); // reste lisible dans le noir de Luna
const world = uber(), herom = uber({ hero: 1 }), names = ['matte', 'gloss', 'gold', 'gem', 'glow'];
export const MT = { matte: [28, 0, 0], gloss: [215, 0, 0], gold: [205, 235, 0], gem: [255, 40, 40], glow: [0, 0, 255] };
export const mats = Object.fromEntries(names.map(n => [n, world])), heroMats = Object.fromEntries(names.map(n => [n, herom]));
let matSet = mats;
export const asHero = fn => { matSet = heroMats; try { return fn(); } finally { matSet = mats; } }; export const curMats = () => matSet;

const _t = V3(), _n = V3(), _b = V3(), _m4 = new THREE.Matrix4();
const UP = V3(0, 1, 0), RIGHT = V3(1, 0, 0);

// Écrit un tube de rayon variable le long d'une suite de points.
export function writeTube(pos, nor, pts, rad, seg) {
  let k = 0;
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    _t.subVectors(pts[Math.min(i + 1, N - 1)], pts[Math.max(i - 1, 0)]).normalize();
    if (i === 0) _n.crossVectors(Math.abs(_t.y) < .9 ? UP : RIGHT, _t).normalize();
    else _n.addScaledVector(_t, -_n.dot(_t)).normalize();
    _b.crossVectors(_t, _n);
    const p = pts[i], r = rad[i];
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const x = _n.x * c + _b.x * s, y = _n.y * c + _b.y * s, z = _n.z * c + _b.z * s;
      pos[k] = p.x + x * r; nor[k++] = x;
      pos[k] = p.y + y * r; nor[k++] = y;
      pos[k] = p.z + z * r; nor[k++] = z;
    }
  }
}
function tubeIndex(N, seg) {
  const ix = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1;
    ix.push(a, b, c, b, d, c);
  }
  return ix;
}
export function sweep(pts, rad, seg = 10) {
  const n = pts.length * (seg + 1) * 3, g = new THREE.BufferGeometry();
  const pos = new Float32Array(n), nor = new Float32Array(n);
  writeTube(pos, nor, pts, rad, seg);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(tubeIndex(pts.length, seg));
  return g;
}
// Courbe lissée à partir de quelques points [x,y,z].
export const curve = (list, n = 12) => new THREE.CatmullRomCurve3(list.map(p => V3(...p))).getPoints(n);

// Tube recalculé à chaque image : bras, jambes et bonnet « élastiques ».
export class SoftTube {
  constructor(rings, seg, colorOf, mat = matSet.matte) {
    const n = rings * (seg + 1);
    this.seg = seg; this.pts = Array.from({ length: rings }, () => V3()); this.rad = new Array(rings).fill(.1);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const col = new Uint8Array(n * 4), mt = new Uint8Array(n * 4);
    for (let i = 0; i < rings; i++) { const c = rgb(colorOf(i, rings)); for (let j = 0; j <= seg; j++) { const q = (i * (seg + 1) + j) * 4; col[q] = c[0]; col[q + 1] = c[1]; col[q + 2] = c[2]; col[q + 3] = 255; mt[q] = 60; } }
    g.setAttribute('col', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('mt', new THREE.BufferAttribute(mt, 4, true));
    g.setIndex(tubeIndex(rings, seg));
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.layers.enable(CAST);
  }
  bezier(a, b, c) {
    const N = this.pts.length;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), u = 1 - t;
      this.pts[i].set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(b, 2 * u * t).addScaledVector(c, t * t);
    }
    this.flush();
  }
  flush() {
    const p = this.geo.attributes.position, n = this.geo.attributes.normal;
    writeTube(p.array, n.array, this.pts, this.rad, this.seg);
    p.needsUpdate = n.needsUpdate = true;
  }
}

// Kit : on empile des formes colorées, build() les fusionne par matière (très peu d'appels de dessin).
const mem = new Map(); const memo = (k, f) => { let g = mem.get(k); if (!g) { if (mem.size > 1500) mem.clear(); g = f(); g.computeBoundingBox(); mem.set(k, g); } return g; };
export class Kit {
  constructor() { this.parts = []; this.stack = [new THREE.Matrix4()]; this.blobs = []; }
  get top() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry, fn, s = 1) {
    const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(s, s, s));
    this.stack.push(this.top.clone().multiply(m)); fn(this); this.stack.pop(); return this;
  }
  add(geo, color, o = {}) {
    const { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], m = 'matte', c2, w = 0 } = o, inP = this.stack.length > 1;
    const mx = new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? V3(s, s, s) : V3(...s));
    let g = geo.clone(); if (m === 'gem' || o.flat) { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); }
    const n = g.attributes.position.count, col = new Uint8Array(n * 4), mt = new Uint8Array(n * 4), a = rgb(color), b = c2 ? rgb(c2) : a, T = MT[m] || MT.matte, j = o.jit || 0;
    if (c2) g.computeBoundingBox(); else g.boundingBox ||= new THREE.Box3(); const y0 = g.boundingBox.min.y, h = g.boundingBox.max.y - y0 || 1, Y0 = c2 ? g.attributes.position.array.slice() : null; g.applyMatrix4(mx); const Q = g.attributes.position; let jt = 1;
    for (let i = 0; i < n; i++) { const k = c2 ? (Y0[i * 3 + 1] - y0) / h : 0; let f = 1; if (inP && m !== 'glow' && !o.noao) f = .62 + .38 * Math.min(1, Math.max(0, (Q.getY(i) + .05) / .75)); if (j) { if (i % 3 === 0) jt = 1 + (Math.random() - .5) * j; f *= jt; } for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.max(0, Math.min(255, (a[q] + (b[q] - a[q]) * k) * f)); col[i * 4 + 3] = 255; mt[i * 4] = o.gl ?? T[0]; mt[i * 4 + 1] = T[1]; mt[i * 4 + 2] = o.gw ?? T[2]; mt[i * 4 + 3] = w ? Math.max(0, Math.min(255, w * 255 * Math.min(1, Math.max(0, Q.getY(i)) / (o.wh || 2)))) : 0; }
    g.setAttribute('col', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('mt', new THREE.BufferAttribute(mt, 4, true)); g.applyMatrix4(this.top); this.parts.push(g);
    return this;
  }
  box(w, h, d, c, o = {}) { const b = Math.min(o.b ?? .06, w / 2.01, h / 2.01, d / 2.01); const q = o.q ?? (Math.min(w, h, d) < .3 ? 1 : 2), r = v => Math.round(v * 50) / 50 || .02; if (w > .12 && h > .12 && d > .12) { w = r(w); h = r(h); d = r(d); } return this.add(memo(`b${w},${h},${d},${q},${b.toFixed(3)}`, () => new RoundedBoxGeometry(w, h, d, q, b)), c, o); }
  cyl(rt, rb, h, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.n ?? (Math.max(rt, rb) < .12 ? 8 : Math.max(rt, rb) < .3 ? 13 : 20)), c, o); }
  sph(r, c, o = {}) { const n = o.n ?? (r < .05 ? 6 : r < .1 ? 8 : r < .2 ? 11 : r < .5 ? 15 : 20); const S = o.s ?? 1; return this.add(memo('s' + n, () => new THREE.SphereGeometry(1, n, Math.max(5, n * .65 | 0))), c, { ...o, s: typeof S === 'number' ? S * r : [S[0] * r, S[1] * r, S[2] * r] }); }
  cone(r, h, c, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.n ?? 16), c, o); }
  tor(R, r, c, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.k ?? (r < .06 ? 5 : 7), o.n ?? (R < .3 ? 14 : 24), o.arc ?? Math.PI * 2), c, o); }
  cap(r, l, c, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, 5, o.n ?? 12), c, o); }
  lathe(pts, c, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.n ?? 24), c, o); }
  tube(list, r0, r1, c, o = {}) {
    const pts = curve(list, o.k ?? 12), N = pts.length;
    return this.add(sweep(pts, pts.map((_, i) => lerp(r0, r1, i / (N - 1))), o.n ?? 8), c, o);
  }
  blob(x, z, w, d = w, y = .015) { const v = V3(x, y, z).applyMatrix4(this.top); this.blobs.push([v.x, v.y, v.z, w, d]); return this; }
  build(shadow = true) {
    const g = new THREE.Group();
    if (this.parts.length) { const mesh = new THREE.Mesh(merge(this.parts), matSet.matte); if (shadow) mesh.layers.enable(CAST); g.add(mesh); }
    if (this.blobs.length) g.add(blobMesh(this.blobs));
    return g;
  }
}
const rc = {}, _c = new THREE.Color(); export function rgb(c) { return rc[c] ||= (_c.set(c), [1, 1, 1].map((_, i) => { const v = [_c.r, _c.g, _c.b][i]; return Math.round(255 * Math.pow(v, 1 / 2.2)); })); }
export function merge(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry(), P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), T = new Uint8Array(nv * 4), I = nv > 65000 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, i = 0;
  for (const g of list) {
    const n = g.attributes.position.count, na = g.attributes.normal.array;
    P.set(g.attributes.position.array, v * 3); for (let k = 0; k < n; k++) for (let q = 0; q < 3; q++) N[(v + k) * 4 + q] = Math.max(-127, Math.min(127, na[k * 3 + q] * 127)); C.set(g.attributes.col.array, v * 4); T.set(g.attributes.mt.array, v * 4);
    if (g.index) for (let k = 0; k < g.index.count; k++) I[i++] = g.index.array[k] + v; else for (let k = 0; k < n; k++) I[i++] = k + v;
    v += n; g.dispose();
  }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); out.setAttribute('col', new THREE.BufferAttribute(C, 4, true)); out.setAttribute('mt', new THREE.BufferAttribute(T, 4, true));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}

// ---------- textures ----------
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
const radial = (stops) => (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(s => r.addColorStop(...s)); g.fillStyle = r; g.fillRect(0, 0, w, h); };
export const tex = {
  glow: canvasTex(128, 128, radial([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']])),
  blob: canvasTex(64, 64, radial([[0, 'rgba(20,6,10,.62)'], [.55, 'rgba(20,6,10,.36)'], [1, 'rgba(20,6,10,0)']])),
  planks: (cols, rep) => canvasTex(512, 512, (g, w, h) => {
    const rows = 6, H = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 173) % 200);
      while (x < w) {
        const L = 190 + ((r * 71 + x * 3) % 90 + 90) % 90;
        g.fillStyle = cols[Math.abs((r * 7 + Math.round(x))) % cols.length]; g.fillRect(x, r * H, L, H);
        g.globalAlpha = .1; g.strokeStyle = '#3a1705'; g.lineWidth = 2;
        for (let k = 0; k < 4; k++) { const y = r * H + 12 + k * 18; g.beginPath(); g.moveTo(x + 6, y); g.bezierCurveTo(x + L * .3, y + rnd(-9, 9), x + L * .6, y + rnd(-9, 9), x + L - 6, y + rnd(-3, 3)); g.stroke(); }
        g.globalAlpha = .13; g.fillStyle = '#fff'; g.fillRect(x, r * H, L, 4);
        g.globalAlpha = .42; g.fillStyle = '#3a1705'; g.fillRect(x, r * H + H - 4, L, 4); g.fillRect(x + L - 3, r * H, 3, H);
        g.globalAlpha = .4; g.beginPath(); g.arc(x + 14, r * H + H / 2, 3, 0, 7); g.arc(x + L - 14, r * H + H / 2, 3, 0, 7); g.fill();
        g.globalAlpha = 1; x += L;
      }
    }
  }, rep),
  checker: (a, b, line, rep) => canvasTex(256, 256, (g, w) => {
    const s = w / 2;
    for (let i = 0; i < 4; i++) {
      const x = i % 2 * s, y = (i >> 1) * s; g.fillStyle = (i % 2 ^ i >> 1) ? a : b; g.fillRect(x, y, s, s);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 6, y + 6, s - 12, 5); g.fillRect(x + 6, y + 6, 5, s - 12);
      g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(x, y, s, s);
    }
  }, rep),
  stars: (a, b, c, rep) => canvasTex(512, 512, (g, w) => {
    const s = w / 2;
    for (let i = 0; i < 4; i++) {
      const x = i % 2 * s, y = (i >> 1) * s, on = i % 2 ^ i >> 1; g.fillStyle = on ? a : b; g.fillRect(x, y, s, s);
      g.strokeStyle = 'rgba(10,30,70,.25)'; g.lineWidth = 6; g.strokeRect(x, y, s, s);
      if (on) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 38 : 82, t = k / 10 * 6.283 - 1.57; g.lineTo(x + s / 2 + Math.cos(t) * r, y + s / 2 + Math.sin(t) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = c; g.stroke(); g.fill(); }
    }
  }, rep),
  straw: rep => canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#a9713a'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 1500; i++) {
      const x = rnd(w), y = rnd(w), a = rnd(6.28), l = rnd(12, 36);
      g.strokeStyle = ['#e9bf62', '#d3a046', '#f5d582', '#8d5a2b', '#c98f3c'][i % 5]; g.lineWidth = rnd(1.5, 4);
      for (const [ox, oy] of [[0, 0], [w, 0], [0, w], [-w, 0], [0, -w]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
    }
  }, rep),
  rug: canvasTex(512, 512, (g, w) => {
    const R = w / 2; [[1, '#ffd977'], [.965, '#c4213a'], [.8, '#fff1d6'], [.76, '#1f7a52'], [.55, '#fff1d6'], [.52, '#c4213a']].forEach(([r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(R, R, R * r, 0, 7); g.fill(); });
    g.fillStyle = '#fff1d6'; for (let i = 0; i < 20; i++) { g.save(); g.translate(R, R); g.rotate(i / 20 * 6.283); g.beginPath(); g.moveTo(0, -R * .93); g.lineTo(15, -R * .875); g.lineTo(0, -R * .82); g.lineTo(-15, -R * .875); g.fill(); g.restore(); }
    g.fillStyle = '#ffd977'; for (let i = 0; i < 12; i++) { g.save(); g.translate(R, R); g.rotate(i / 12 * 6.283); g.beginPath(); g.arc(0, -R * .655, 13, 0, 7); g.fill(); g.restore(); }
  }),
  snow: canvasTex(512, 512, (g, w) => { // neige : creux bleutés, paillettes
    g.fillStyle = '#f3f7ff'; g.fillRect(0, 0, w, w); const wrap = (x, y, r, f) => { for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) if (x + a > -r && x + a < w + r && y + b > -r && y + b < w + r) f(x + a, y + b); };
    for (let i = 0; i < 46; i++) { const x = rnd(w), y = rnd(w), r = rnd(30, 95), c = i % 3 ? '150,180,230' : '255,255,255'; wrap(x, y, r, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(${c},.3)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); }); }
    for (let i = 0; i < 60; i++) { const x = rnd(20, w - 20), y = rnd(20, w - 20), l = rnd(14, 44); g.strokeStyle = 'rgba(130,165,225,.28)'; g.lineWidth = rnd(3, 7); g.lineCap = 'round'; g.beginPath(); g.arc(x, y, l, .3, 1.5 + rnd(.6)); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 5, l, .3, 1.5); g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.95)' : 'rgba(140,175,235,.5)'; g.beginPath(); g.arc(rnd(w), rnd(w), rnd(.8, 2.2), 0, 7); g.fill(); }
  }),
  frame: canvasTex(256, 256, (g, w) => { // ombre douce au pied des murs
    const im = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const d = Math.min(x, w - x, y * 1, (w - y) * 1.6) / w, a = Math.pow(clamp(1 - d / .16, 0, 1), 2) * .62, i = (y * w + x) * 4;
      im.data[i] = 30; im.data[i + 1] = 8; im.data[i + 2] = 20; im.data[i + 3] = a * 255;
    } g.putImageData(im, 0, 0);
  }),
  window: canvasTex(128, 192, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#152a66'); l.addColorStop(.7, '#4a7fd0'); l.addColorStop(1, '#cfe6ff'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.globalAlpha = rnd(.4, 1); g.beginPath(); g.arc(rnd(w), rnd(h), rnd(.8, 2.6), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(92, 38, 15, 0, 7); g.fill();
    g.fillStyle = '#21406f'; for (const [x, s] of [[28, 46], [66, 34], [104, 52]]) { g.beginPath(); g.moveTo(x, h - 20 - s); g.lineTo(x + s * .4, h - 14); g.lineTo(x - s * .4, h - 14); g.fill(); }
    g.fillStyle = '#eef7ff'; g.beginPath(); g.ellipse(w / 2, h + 6, w * .8, 28, 0, 0, 7); g.fill();
  }),
};
const blobMat = new THREE.MeshBasicMaterial({ map: tex.blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function blobMesh(list) {
  const g = new THREE.BufferGeometry(), P = [], U = [], I = [];
  list.forEach(([x, y, z, w, d], i) => {
    P.push(x - w, y, z - d, x + w, y, z - d, x + w, y, z + d, x - w, y, z + d); U.push(0, 0, 1, 0, 1, 1, 0, 1);
    const k = i * 4; I.push(k, k + 2, k + 1, k, k + 3, k + 2);
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, blobMat); m.renderOrder = 1; return m;
}
export function glowSprite(color, size, opacity = .6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}
// Panneau avec du texte (lettres, nombres)
const lcache = new Map();
export function label(txt, { size = 1, color = '#fff', bg = null, stroke = '#3b1a22', w = 256, h = 256, fs = 180 } = {}) {
  const key = [txt, color, bg, stroke, w, h, fs].join('|'); let t = lcache.get(key);
  if (!t) { t = canvasTex(w, h, g => { if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 46); g.fill(); g.lineWidth = 12; g.strokeStyle = '#fff'; g.stroke(); } g.font = `400 ${fs}px 'Lilita One','Baloo 2',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (stroke) { g.lineWidth = fs * .16; g.strokeStyle = stroke; g.strokeText(txt, w / 2, h / 2 + fs * .05); } g.fillStyle = color; g.fillText(txt, w / 2, h / 2 + fs * .05); }); lcache.set(key, t); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * w / h, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05, side: 2, toneMapped: false })); m.renderOrder = 4; return m;
}
export function particlesAir(scene) { // neige, pollen doré, poussière d'étoiles
  const N = 700, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = rnd(44); p[i * 3 + 1] = rnd(22); p[i * 3 + 2] = rnd(44); s[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V3() }, map: { value: tex.glow }, px: { value: 1 }, sp: { value: 1.6 }, amt: { value: 1 }, sz: { value: 1 }, col: { value: new THREE.Color('#fff') } },
    vertexShader: `attribute float seed; uniform float t,px,sp,amt,sz; uniform vec3 c; varying float a; void main(){ vec3 q=position; q.y=c.y-9.+mod(q.y-t*sp*(.7+seed*.9)-c.y+9.,22.); q.x+=sin(t*.7+seed*40.)*1.1; q.xz=c.xz-22.+mod(q.xz-c.xz+22.,44.); a=step(seed,amt)*.95; vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; a*=smoothstep(3.,11.,-v.z)*.75; gl_PointSize=(.09+fract(seed*7.)*.13)*sz*px/-v.z; if(a<.01) gl_Position=vec4(9.); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 col; varying float a; void main(){ gl_FragColor=vec4(pow(col,vec3(.4545)),texture2D(map,gl_PointCoord).r*a); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o); return m.uniforms;
}
export { canvasTex, DARK, uber, CAST };
export { THREE };
