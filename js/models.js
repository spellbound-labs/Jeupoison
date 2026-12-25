// Tous les personnages et objets du jeu, modelés en code.
import { THREE, V3, Kit, SoftTube, mats, sweep, curve, glowSprite, label, lerp, clamp, damp, rnd, asHero, curMats, uber } from './kit.js';

const C = { skin: '#ffcaa0', green: '#2ea653', green2: '#1d7f3e', red: '#dd2a40', white: '#fff6e8', gold: '#ffc02e', dark: '#33201c', ginger: '#d9611c', wood: '#a5683a', wood2: '#7d4a27' };
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
const kit = (parent, fn, shadow) => { const k = new Kit(); fn(k); const g = k.build(shadow); parent?.add(g); return g; };

// ================= LILOUNIOTTE =================
const shade = (c, l, h = 0) => '#' + new THREE.Color(c).offsetHSL(h, 0, l).getHexString();
const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const LOOKS = {
  lilou: { suit: '#e89a1c', hat: '#2a9a52', stripe: '#ffe27a', hair: '#d9611c', skin: '#ffcaa0', style: 'lilou', scale: 1.18 },
  eliott: { suit: '#2fa8e8', hat: '#1f7fd0', stripe: '#d8f6ff', hair: '#6b3f1e', skin: '#ffcaa0', style: 'dragon', scale: 1.04 },
  luna: { suit: '#2a2036', hat: '#7a35c9', stripe: '#b98cff', hair: '#17121f', skin: '#ffdcc8', style: 'goth', scale: 1.04 },
  lily: { suit: '#ff7a1f', hat: '#e0302a', stripe: '#ffd23f', hair: '#c2461a', skin: '#ffcaa0', style: 'fire', scale: .86 },
};
export class Elf {
  constructor(scene, look = LOOKS.lilou) { asHero(() => this.make(scene, look)); }
  make(scene, look) {
    const L = this.look = { ...LOOKS[look.style], ...look }, K = { skin: L.skin, green: L.suit, green2: shade(L.suit, -.1), red: L.hat, white: C.white, gold: C.gold, dark: C.dark, ginger: L.hair }, hair2 = shade(L.hair, .07), pink = mixc(L.skin, '#ff4a4a', .42), boot = shade(L.suit, L.style === 'lilou' ? -.1 : -.16), baby = L.style === 'fire', hatless = L.style !== 'lilou'; this.hatless = hatless;
    this.scene = scene; this.S0 = L.scale;
    this.root = grp(scene); this.root.scale.setScalar(L.scale);
    this.body = grp(this.root);
    this.phase = 0; this.t = rnd(20); this.squash = 0; this.sv = 0; this.blink = rnd(1, 3); this.air = 0; this.moving = 0; this.carry = 0; this.cheer = 0; this.sit = 0;
    kit(this.body, k => {
      k.lathe([[0, .4], [.34, .42], [.385, .5], [.31, .78], [.21, 1.06], [0, 1.12]], K.green2, { c2: shade(L.suit, .1) });
      k.tor(.365, .065, K.white, { p: [0, .46, 0], r: [Math.PI / 2, 0, 0] });
      k.tor(.318, .05, K.dark, { p: [0, .72, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.3], m: 'gloss' });
      k.box(.17, .15, .06, K.gold, { p: [0, .72, .345], m: 'gold', b: .025 }); k.box(.09, .07, .07, K.dark, { p: [0, .72, .35], b: .01 });
      k.sph(.036, K.gold, { p: [0, .87, .29], m: 'gold' }); k.sph(.034, K.gold, { p: [0, .97, .26], m: 'gold' });
      for (let i = 0; i < 9; i++) k.at(0, 0, 0, i / 9 * 6.283, q => { q.cone(.105, .26, i % 2 ? K.red : shade(K.red, .1), { p: [0, 1.02, .25], r: [2.2, 0, 0], n: 6 }); q.sph(.032, K.gold, { p: [0, .94, .355], m: 'gold', n: 8 }); });
    });
    this.head = grp(this.body, 0, 1.04, 0); if (baby) this.head.scale.setScalar(1.14);
    kit(this.head, k => {
      k.sph(.45, K.skin, { p: [0, .32, 0], s: [1.07, .95, 1], n: 26 });
      for (const s of [-1, 1]) {
        k.sph(.105, pink, { p: [s * .29, .19, .315], s: [1, .75, .4], r: [0, s * .7, 0] });
        const e = baby ? .72 : L.style === 'lilou' ? 1 : .86, X = x => s * (.36 + (x - .36) * e);
        k.add(sweep(curve([[X(.36), .3, 0], [X(.6), .36, -.02], [X(.8), .5, -.06], [X(.95), .68, -.12]], 8), [.1, .15, .165, .15, .12, .09, .055, .025, .004], 10), K.skin, { s: [1, 1, .62] });
        k.add(sweep(curve([[X(.46), .33, .075], [X(.62), .39, .085], [X(.78), .51, .03]], 6), [.03, .075, .085, .07, .045, .02, .004], 8), pink, { s: [1, 1, .7] });
        k.sph(.1, K.ginger, { p: [s * .39, .42, .13], n: 10 }); k.sph(.085, hair2, { p: [s * .42, .32, .08], n: 10 });
        if (L.style !== 'goth') [[.2, .235, .39], [.255, .275, .36], [.24, .19, .385]].forEach(p => k.sph(.014, mixc(L.skin, '#a0522d', .5), { p: [s * p[0], p[1], p[2]], n: 6 }));
        if (L.style === 'luna') { for (let i = 0; i < 5; i++) k.sph(.1 - i * .009, i % 2 ? hair2 : K.ginger, { p: [s * (.42 + i * .012), .2 - i * .13, .1 + i * .035], s: [1, .95, 1], n: 10 }); k.tor(.05, .03, '#ffc2ee', { p: [s * .47, -.42, .25], r: [1.57, 0, 0] }); k.cone(.065, .16, K.ginger, { p: [s * .475, -.52, .255], r: [Math.PI, 0, 0], n: 8 }); }
        if (0) { k.sph(.15, K.ginger, { p: [s * .5, .56, -.02], n: 11 }); k.sph(.11, hair2, { p: [s * .62, .5, .02], n: 10 }); k.sph(.06, '#ffd23f', { p: [s * .42, .6, .05], m: 'gloss' }); }
        if (L.style === 'eliott') { k.cone(.09, .24, K.ginger, { p: [s * .36, .5, .24], r: [.5, 0, -s * 2.3], n: 7 }); k.cone(.08, .22, hair2, { p: [s * .22, .5, .36], r: [1, 0, -s * 2.5], n: 7 }); }
      }
      k.sph(baby ? .09 : .115, mixc(L.skin, '#ff2a2a', .6), { p: [0, .28, .47], m: 'gloss' });
      [[-.13, .1], [0, .12], [.13, .1], [.22, .08]].forEach(([x, r], i) => k.sph(r, i % 2 ? hair2 : K.ginger, { p: [x, .53 - Math.abs(x) * .1, .345 - Math.abs(x) * .25], n: 10 }));
      if (L.style === 'eliott') for (let i = 0; i < 4; i++) k.cone(.075, .22, i % 2 ? hair2 : K.ginger, { p: [-.15 + i * .1, .5, .4], r: [2.6, 0, (i - 1.5) * .35], n: 7 });
      k.sph(.16, L.style === 'goth' ? '#5a1048' : '#7c1f2a', { p: [0, .125, .375], s: L.style === 'goth' ? [.8, .42, .45] : [1.05, .62, .45], n: 14 });
      k.sph(.09, '#ff7b86', { p: [0, .07, .415], s: [1, .45, .4], n: 10 });
      if (L.style === 'eliott') k.box(.066, .066, .03, '#fff', { p: [-.045, .178, .442], b: .012 }); else { k.box(.062, .066, .03, '#fff', { p: [-.036, .178, .442], b: .012 }); k.box(.062, .066, .03, '#fff', { p: [.036, .178, .442], b: .012 }); }
      if (!hatless) for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; k.sph(.105, i % 2 ? '#fff' : '#f4ead9', { p: [Math.sin(a) * .4, .62 + Math.cos(a) * -.05, Math.cos(a) * .385], n: 9 }); }
      if (L.style === 'eliott') { const z = new THREE.Shape(); [[.02, .17], [-.1, -.02], [-.01, -.02], [-.04, -.17], [.1, .04], [.01, .04]].forEach((p, i) => z[i ? 'lineTo' : 'moveTo'](...p)); z.closePath(); k.add(new THREE.ExtrudeGeometry(z, { depth: .03, bevelSize: .015, bevelThickness: .02, bevelSegments: 1 }), '#ffd23f', { p: [0, .68, .49], m: 'gold' }); }
      if (L.style === 'luna') { const z = new THREE.Shape(); z.absarc(0, 0, .15, .9, 5.4, false); z.absarc(.08, 0, .11, 5, 1.3, true); k.add(new THREE.ExtrudeGeometry(z, { depth: .04, bevelSize: .012, bevelThickness: .02, bevelSegments: 1 }), '#ffe27a', { p: [0, .69, .49], m: 'gold' }); }
      if (0) { k.sph(.075, '#fff', { p: [-.05, .71, .5], m: 'gloss' }); k.sph(.075, '#fff', { p: [.05, .71, .5], m: 'gloss' }); k.cone(.1, .14, '#fff', { p: [0, .63, .5], r: [Math.PI, 0, 0], m: 'gloss', n: 10 }); }
    });
    this.eyes = [-1, 1].map(s => {
      const e = grp(this.head, s * .165, .395, .365); e.rotation.y = s * .32;
      kit(e, k => { k.sph(.135, '#fff', { s: [.86, 1.12, .5], m: 'gloss' }); });
      const p = grp(e, 0, 0, .05);
      kit(p, k => { k.sph(.082, '#5b2f12', { s: [.92, 1.12, .32], m: 'gloss' }); k.sph(.055, '#140a08', { p: [0, 0, .014], s: [.92, 1.12, .32], m: 'gloss' }); k.sph(.024, '#fff', { p: [.026, .035, .028], m: 'glow', n: 8 }); k.sph(.012, '#fff', { p: [-.024, -.03, .03], m: 'glow', n: 6 }); }, false);
      e.pupil = p; return e;
    });
    this.brows = [-1, 1].map(s => { const b = grp(this.head, s * .18, .555, .42); kit(b, k => k.cap(.022, .1, shade(L.hair, -.08), { r: [0, 0, Math.PI / 2 - s * .22] }), false); return b; });

    const N = 9;
    this.hat = new SoftTube(N, 14, i => i > 1 && i % 2 ? L.stripe : L.hat); scene.add(this.hat.mesh);
    this.hat.rad = [.4, .385, .34, .28, .22, .165, .115, .075, .03]; this.hv = this.hat.pts.map(() => V3()); this.hatReady = false;
    this.hatBell = grp(scene); kit(this.hatBell, k => { k.sph(.115, C.gold, { m: 'gold' }); k.box(.13, .02, .03, C.dark, { p: [0, -.03, .1] }); k.sph(.025, C.dark, { p: [0, -.07, .09] }); }); this.hatBell.scale.setScalar(L.scale);

    this.arms = [-1, 1].map(s => {
      const t = new SoftTube(8, 9, i => i > 5 ? C.white : i % 2 ? L.suit : shade(L.suit, .05)); t.rad = [.1, .1, .095, .09, .085, .085, .11, .11]; this.body.add(t.mesh);
      const h = grp(this.body); kit(h, k => { k.sph(.115, K.red, { s: [.9, 1, 1.05] }); k.sph(.05, K.red, { p: [-s * .07, .03, .07] }); });
      return { t, h, s, tgt: V3(s * .4, .6, .1), a: V3(s * .2, .97, 0), m: V3() };
    });
    this.legs = [-1, 1].map(s => {
      const t = new SoftTube(9, 9, i => i % 2 ? '#fff6e8' : K.red); t.rad = new Array(9).fill(.082); this.body.parent.add(t.mesh);
      const b = grp(this.root); kit(b, k => {
        k.sph(.15, boot, { p: [0, .1, .05], s: [.92, .78, 1.45] }); k.cyl(.105, .13, .16, boot, { p: [0, .17, -.02] }); k.tor(.105, .045, C.white, { p: [0, .25, -.02], r: [Math.PI / 2, 0, 0] });
        k.add(sweep(curve([[0, .09, .16], [0, .1, .32], [0, .2, .42], [0, .32, .38], [0, .33, .29]], 10), [.115, .11, .1, .09, .078, .066, .056, .046, .038, .03, .01], 9), boot);
        k.sph(.05, C.gold, { p: [0, .32, .27], m: 'gold', n: 10 }); k.box(.22, .035, .4, '#5a2f1a', { p: [0, .01, .06], b: .015 });
      });
      return { t, b, s, foot: V3(), hip: V3(), knee: V3() };
    });
    if (hatless) { this.hat.mesh.visible = false; this.hatBell.visible = false; } this.extra = []; EXTRA[L.style]?.(this, L);
    this.slot = grp(this.root, 0, 2.25, .1);

    // silhouette visible à travers le décor
    const xm = new THREE.MeshBasicMaterial({ color: '#7dffa8', depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
    xm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (mod(floor(gl_FragCoord.x/2.)+floor(gl_FragCoord.y/2.),2.)<.5) discard;'); };
    const xk = [new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), xm), new THREE.Mesh(new THREE.CapsuleGeometry(.3, .5, 4, 12), xm), new THREE.Mesh(new THREE.ConeGeometry(.4, .8, 14), xm)];
    xk[0].position.y = 1.36; xk[1].position.y = .55; xk[2].position.set(0, 2, -.05);
    this.root.traverse(o => { if (o.isMesh) o.renderOrder = 3; }); this.hat.mesh.renderOrder = 3; this.hatBell.traverse(o => o.renderOrder = 3);
    xk.forEach(m => { m.renderOrder = 2; m.visible = false; this.root.add(m); }); this.xk = xk;
  }
  dispose() { this.scene.remove(this.root, this.hat.mesh, this.hatBell); [this.root, this.hat.mesh, this.hatBell].forEach(o => o.traverse(m => m.geometry?.dispose())); }
  set xray(v) { this.xk.forEach(m => m.visible = v); }
  set visible(v) { this.off = !v; this.root.visible = v; this.hat.mesh.visible = this.hatBell.visible = v && !this.hatless; }
  land(v) { this.sv -= clamp(v * .35, 1, 5); }
  update(dt, s) { // s : { speed 0..1, air, vy, carry, cheer, look }
    this.t += dt; const t = this.t;
    this.moving = damp(this.moving, s.speed, 14, dt); this.air = damp(this.air, s.air ? 1 : 0, 16, dt);
    this.carry = damp(this.carry, s.carry ? 1 : 0, 12, dt); this.cheer = damp(this.cheer, s.cheer ? 1 : 0, 10, dt); this.sit = s.sit ? 1 : 0;
    this.phase += dt * (6 + 9 * s.speed) * (s.speed > .05 ? 1 : 0);
    const m = this.moving * (1 - this.air), ph = this.phase, sn = Math.sin(ph), cs = Math.cos(ph), idle = (1 - this.moving) * (1 - this.air);
    // ressort écrase/étire
    this.sv += (-this.squash * 190 - this.sv * 15) * dt; this.squash += this.sv * dt;
    const sq = clamp(this.squash + (s.air ? clamp(s.vy * .012, -.08, .14) : 0), -.35, .35);
    this.body.scale.set(1 - sq * .55, 1 + sq, 1 - sq * .55);
    const breathe = Math.sin(t * 2.4) * .012 * idle;
    this.body.position.y = Math.abs(sn) * .1 * m + breathe + this.cheer * Math.abs(Math.sin(t * 9)) * .12;
    if (this.sit) this.body.position.y = -.24 + Math.abs(Math.sin(t * 9)) * .02;
    this.body.rotation.set(m * .2 - this.air * .08, sn * .14 * m + this.cheer * Math.sin(t * 9) * .2, cs * .09 * m);
    this.head.rotation.set(-m * .12 + (s.vy > 0 ? -.12 : .14) * this.air + Math.sin(t * 1.3) * .03 * idle, Math.sin(t * .7) * .28 * idle * (s.talk ? 0 : 1) - sn * .1 * m, -cs * .1 * m + Math.sin(t * 1.1) * .07 * idle);
    // yeux
    this.blink -= dt; if (this.blink < -.13) this.blink = rnd(1.4, 4.2);
    const open = this.blink < 0 ? .08 : 1; this.eyes.forEach(e => { e.scale.y = damp(e.scale.y, open, 40, dt); e.pupil.position.x = Math.sin(t * .7) * .022 * idle; e.pupil.position.y = this.air * (s.vy > 0 ? .03 : -.03); });
    this.brows.forEach((b, i) => { b.position.y = .56 + this.air * .05 + this.cheer * .05 + Math.sin(t * 1.7 + i) * .006; });
    // pieds
    for (const L of this.legs) {
      const p = ph + (L.s > 0 ? 0 : Math.PI), fz = Math.sin(p) * .42 * m, fy = Math.max(0, Math.cos(p)) * .3 * m;
      const ax = L.s * (.17 + this.air * .12), az = this.air * (L.s > 0 ? .24 : -.26), ay = this.air * (s.vy > 0 ? .06 : .2);
      const cy = this.cheer * Math.max(0, Math.sin(t * 9 + (L.s > 0 ? 0 : Math.PI))) * .16;
      L.foot.set(ax, fy + ay + cy, fz + az); if (this.sit) L.foot.set(L.s * .2, .1, .62); L.b.position.copy(L.foot); L.b.rotation.set((-Math.sin(p) * .5 + Math.max(0, Math.cos(p)) * .5) * m + this.air * .4, L.s * .2 * (1 - m), 0);
      L.hip.set(L.s * .14, .52 * (1 + sq) + this.body.position.y, 0); L.knee.set((L.foot.x + L.hip.x) / 2 + L.s * .06, (L.foot.y + L.hip.y) / 2 + .1, (L.foot.z + L.hip.z) / 2 + .16);
      if (this.sit) L.hip.y = .34, L.knee.set(L.s * .24, .5, .4);
      L.t.bezier(L.hip, L.knee, _a.set(L.foot.x, L.foot.y + .22, L.foot.z - .02));
    }
    // bras
    const scr = Math.max(0, Math.sin(t * .55) - .86) * 7 * idle; // de temps en temps il se gratte les fesses
    for (const A of this.arms) {
      const p = ph + (A.s > 0 ? Math.PI : 0), g = A.tgt, k = 18;
      let x = A.s * (.45 + .04 * Math.sin(t * 2 + A.s)), y = .62 + breathe, z = .12 + Math.sin(p) * .42 * m, yy = y + Math.max(0, Math.sin(p)) * .24 * m;
      if (A.s > 0 && scr > 0) { const q = Math.min(1, scr * 1.6); x = lerp(x, .16, q); yy = lerp(yy, .56 + Math.sin(t * 22) * .05, q); z = lerp(z, -.42, q); }
      x = lerp(x, A.s * .66, this.air); yy = lerp(yy, 1.12 + (s.vy > 0 ? -.1 : .28) + Math.sin(t * 24 + A.s) * .05, this.air); z = lerp(z, .02, this.air);
      x = lerp(x, A.s * .5, this.cheer); yy = lerp(yy, 1.55 + Math.sin(t * 14 + A.s) * .12, this.cheer);
      x = lerp(x, A.s * .34, this.carry); yy = lerp(yy, 1.86, this.carry); z = lerp(z, .14, this.carry);
      if (s.wave && A.s > 0) { x = .62 + Math.sin(t * 13) * .16; yy = 1.5; z = .16; }
      g.x = damp(g.x, x, k, dt); g.y = damp(g.y, yy, k, dt); g.z = damp(g.z, z, k, dt);
      A.m.set((A.a.x + g.x) / 2 + A.s * .14, (A.a.y + g.y) / 2 - .04, (A.a.z + g.z) / 2 - .08);
      A.t.bezier(A.a, A.m, g); A.h.position.copy(g);
    }
    if (this.hatless) { this.root.updateMatrixWorld(true); this.extra.forEach(f => f(t, dt, s)); } else this.updateHat(dt);
  }
  updateHat(dt) {
    this.root.updateMatrixWorld(true);
    const S = this.root.scale.x, H = this.hat.pts, N = H.length, rest = _rest, M = this.head.matrixWorld;
    const shape = [[0, .62, 0], [.01, .76, -.01], [.04, .92, -.03], [.11, 1.07, -.07], [.23, 1.18, -.11], [.38, 1.23, -.14], [.53, 1.18, -.16], [.65, 1.06, -.16], [.7, .9, -.15]];
    for (let i = 0; i < N; i++) rest[i].set(...shape[i]).applyMatrix4(M);
    if (!this.hatReady) { rest.forEach((r, i) => H[i].copy(r)); this.hatReady = true; }
    const d = Math.min(dt, .033);
    for (let i = 0; i < N; i++) {
      if (i < 2) { H[i].copy(rest[i]); continue; }
      const v = this.hv[i], stiff = lerp(420, 75, (i - 2) / (N - 3));
      _a.subVectors(rest[i], H[i]).multiplyScalar(stiff); _a.y -= i * .8; v.addScaledVector(_a, d).multiplyScalar(Math.exp(-7.5 * d)); H[i].addScaledVector(v, d);
      const L = rest[i].distanceTo(rest[i - 1]); _a.subVectors(H[i], H[i - 1]); const l = _a.length() || 1; H[i].copy(H[i - 1]).addScaledVector(_a, clamp(l, L * .8, L * 1.18) / l);
    }
    if (!this._r) this._r = this.hat.rad.map(r => r * S); const keep = this.hat.rad; this.hat.rad = this._r; this.hat.flush(); this.hat.rad = keep;
    this.hatBell.position.copy(H[N - 1]); this.hatBell.rotation.y = this.root.rotation.y;
  }
  snap() { this.hatReady = false; this.hv.forEach(v => v.set(0, 0, 0)); }
}
const flame = (h = 1, a = '#ff5a1f', b = '#ffe27a') => k => k.add(new THREE.LatheGeometry([[0, 0], [.16, .04], [.22, .18], [.17, .42], [.08, .7], [0, .95]].map(p => new THREE.Vector2(p[0], p[1] * h)), 10), a, { m: 'glow', c2: b });
const EXTRA = {
  // ELIOTT, LE DRAGON DE GLACE : capuche à cornes, ailes, queue et piquants
  dragon(E, L) {
    const B = L.suit, D = shade(B, -.12), W = '#e6fbff', ice = '#a8ecff';
    kit(E.head, k => {
      k.add(new THREE.SphereGeometry(.56, 24, 14, 0, 6.283, 0, 1.42), B, { p: [0, .34, -.05], r: [-.42, 0, 0], s: [1.03, 1.02, 1.02], c2: shade(B, .1) }); k.sph(.42, B, { p: [0, .26, -.2], s: [1.12, 1.12, .8] }); { const D2 = shade(B, -.1), D3 = shade(B, .13); for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r & 1); i++) { const a = Math.PI + (i - (5 - (r & 1)) / 2) * .42, e = .95 - r * .36, R = .575; k.sph(.098, (i + r) % 3 ? D2 : D3, { p: [Math.sin(a) * Math.cos(e) * R, .33 + Math.sin(e) * R, Math.cos(a) * Math.cos(e) * R - .06], s: [1, 1, .38], r: [e * -1 * 0, a, 0], n: 9, gl: 170 }); } }
      k.sph(.27, shade(B, .06), { p: [0, .86, .27], s: [1.12, .62, 1.15] }); for (const s of [-1, 1]) { k.sph(.035, D, { p: [s * .09, .93, .56] }); k.sph(.13, '#fff', { p: [s * .2, 1.0, .14], m: 'gloss' }); k.sph(.07, '#0d3a66', { p: [s * .2, 1.02, .245], s: [.8, 1.2, .5], m: 'gloss' }); k.sph(.022, '#fff', { p: [s * .2 + .02, 1.06, .285], m: 'glow', n: 6 }); k.box(.2, .05, .1, D, { p: [s * .2, 1.13, .2], r: [.2, 0, -s * .3] });
        k.tube([[s * .26, .95, -.12], [s * .38, 1.2, -.24], [s * .5, 1.36, -.44], [s * .5, 1.52, -.58]], .085, .012, W, { m: 'gem', n: 7 }); k.add(new THREE.SphereGeometry(.17, 8, 6), ice, { p: [s * .58, .62, -.14], s: [.35, 1, .9], r: [0, 0, -s * .7], m: 'gem' });
        for (let i = 0; i < 3; i++) k.cone(.045, .13, '#fff', { p: [s * (.07 + i * .13), .7 - i * .035, .5 - i * .06], r: [Math.PI - .2, 0, 0], n: 6, m: 'gloss' }); }
      for (let i = 0; i < 5; i++) k.cone(.13 - i * .012, .42 - i * .05, i % 2 ? '#e8fdff' : ice, { p: [0, 1.0 - i * .2, -.3 - Math.sin(i * .75 + .35) * .3], r: [-.55 - i * .4, 0, 0], s: [.55, 1, 1.3], n: 5, m: 'gem' });
    });
    kit(E.body, k => { for (let i = 0; i < 4; i++) k.sph(.2 + i * .02, W, { p: [0, .96 - i * .12, .2 + i * .032], s: [1, .34, .5], m: 'gloss' }); for (let i = 0; i < 3; i++) k.cone(.11, .32, ice, { p: [0, .98 - i * .18, -.32 - i * .03], r: [-1.3, 0, 0], s: [.6, 1, 1.2], n: 5, m: 'gem' }); });
    const wg = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.2, .5, .7, .75, 1.15, .7); s.quadraticCurveTo(.98, .42, 1.08, .12); s.quadraticCurveTo(.8, .2, .72, -.12); s.quadraticCurveTo(.5, .06, .36, -.2); s.quadraticCurveTo(.2, -.02, 0, -.12); return new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 5 }); })();
    const wings = [-1, 1].map(s => { const g = grp(E.body, s * .12, .88, -.28); const w = grp(g); kit(w, k => { k.add(wg, ice, { s: [s, 1, 1], m: 'gem', c2: '#e8fdff' }); for (const [X, Y] of [[1.15, .7], [1.08, .12], [.72, -.12], [.36, -.2]]) k.tube([[0, 0, .015], [s * X * .5, Y * .5 + .16, .015], [s * X, Y, .015]], .045, .018, D, { k: 6, n: 6, gl: 180 }); k.cone(.06, .2, '#fff', { p: [s * 1.17, .76, .02], r: [0, 0, -s * .6], n: 6, m: 'gloss' }); }); return w; });
    const tail = new SoftTube(9, 9, i => i % 2 ? shade(B, -.1) : shade(B, .05), curMats().matte); tail.rad = [.2, .19, .17, .145, .12, .095, .07, .05, .02]; E.root.add(tail.mesh); const tip = grp(E.root); kit(tip, k => { for (const s of [-1, 1]) k.sph(.16, ice, { p: [s * .08, .04, 0], s: [.7, 1.2, .3], r: [0, 0, -s * .5], m: 'gem' }); });
    E.flap = 0; E.extra.push((t, dt, s) => { E.flap = damp(E.flap, s.glide ? 1 : s.air ? .7 : 0, 9, dt); const f = Math.sin(t * lerp(3, s.glide ? 9 : 17, E.flap)) * lerp(.14, .6, E.flap); wings.forEach((w, i) => { const q = i ? 1 : -1; w.rotation.y = -q * (.55 - E.flap * .5 + f * .4); w.rotation.z = q * (E.flap * .2 + f); });
      tail.pts.forEach((p, i) => { const u = i / 8; p.set(Math.sin(t * (3 + s.speed * 6) - i * .55) * u * .3, .46 - Math.sin(u * 2.2) * .22 + u * u * .42 + E.body.position.y, -.26 - u * .95); }); tail.flush(); tip.position.copy(tail.pts[8]); });
  },
  // LUNA, LA DAME NOIRE GOTHIQUE : longue robe, cheveux de nuit, diadème et cape
  goth(E, L) {
    const N = L.suit, P = L.hat, H = L.hair, st = L.stripe;
    kit(E.head, k => {
      k.add(new THREE.SphereGeometry(.53, 24, 14, 0, 6.283, 0, 1.5), H, { p: [0, .35, -.04], r: [-.36, 0, 0], s: [1.03, 1.04, 1.03], c2: shade(H, .05), m: 'gloss' });
      for (let i = 0; i < 9; i++) { const a = 1.35 + i / 8 * 3.58, x = Math.sin(a) * .46, z = Math.cos(a) * .4 - .06; k.tube([[x, .5, z], [x * 1.18, .1, z * 1.15 - .03], [x * 1.12, -.36, z * 1.2 - .05], [x * 1.22, -.74, z * 1.15 - .08]], .17, .03, i === 2 || i === 6 ? P : H, { m: 'gloss', n: 7, k: 8 }); }
      for (const s of [-1, 1]) { k.tube([[s * .12, .76, .38], [s * .34, .6, .36], [s * .47, .24, .24], [s * .5, -.22, .16]], .1, .03, s > 0 ? P : H, { m: 'gloss', n: 7 }); k.sph(.15, '#5a2a78', { p: [s * .168, .41, .335], s: [1, 1.15, .45], r: [0, s * .3, 0] }); for (let i = 0; i < 3; i++) k.cone(.018, .1, '#120a18', { p: [s * (.24 + i * .04), .5 - i * .045, .41 - i * .035], r: [0, 0, -s * (.7 + i * .35)], n: 5 }); k.cone(.035, .11, '#fff', { p: [s * .07, .1, .455], r: [Math.PI, 0, 0], n: 6 }); }
      for (let i = 0; i < 7; i++) { const a = (i - 3) * .3; k.cone(.045, .2 + (i === 3 ? .16 : i % 2 ? .06 : 0), '#c9c4dc', { p: [Math.sin(a) * .47, .8 + (i === 3 ? .05 : 0), Math.cos(a) * .4 - .02], n: 5, m: 'gloss' }); } k.tor(.47, .03, '#c9c4dc', { p: [0, .7, -.02], r: [1.5, 0, 0], s: [1, .88, 1], m: 'gloss' }); k.add(new THREE.OctahedronGeometry(.085), '#b04bff', { p: [0, .82, .43], s: [1, 1.4, .7], m: 'glow' });
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.sph(.075, i ? '#3a1650' : P, { p: [s * .44 + Math.cos(i * 1.57) * (i ? .07 : 0), .66 + Math.sin(i * 1.57) * (i ? .07 : 0), .18 + (i ? 0 : .05)], n: 8 });
    });
    kit(E.body, k => { k.lathe([[.2, 1.05], [.27, .8], [.3, .7], [.46, .42], [.6, .12], [.62, .06], [0, .08]], N, { c2: shade(N, .06), n: 26 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.sph(.085, i % 2 ? P : '#4a2566', { p: [Math.sin(a) * .6, .09, Math.cos(a) * .6], s: [1, .8, 1], n: 7 }); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.sph(.055, '#4a2566', { p: [Math.sin(a) * .46, .4, Math.cos(a) * .46], n: 6 }); } k.tor(.29, .05, P, { p: [0, .72, 0], r: [1.57, 0, 0] }); k.tor(.17, .035, '#120a18', { p: [0, 1.09, 0], r: [1.57, 0, 0], m: 'gloss' }); k.sph(.05, '#b04bff', { p: [0, 1.06, .19], m: 'glow' }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(.16, .018, .02, st, { p: [0, .8 + i * .07, .285 - i * .02], r: [0, 0, s * .5], b: .005, q: 1 }); });
    const cape = grp(E.body, 0, 1.03, -.2); kit(cape, k => { const s = new THREE.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.quadraticCurveTo(.5, -.5, .62, -.95); s.quadraticCurveTo(.46, -.82, .31, -1.02); s.quadraticCurveTo(.15, -.86, 0, -1.06); s.quadraticCurveTo(-.15, -.86, -.31, -1.02); s.quadraticCurveTo(-.46, -.82, -.62, -.95); s.quadraticCurveTo(-.5, -.5, -.2, 0); k.add(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }), '#1b1226', { c2: P }); });
    const bats = [0, 1].map(i => { const g = batModel(); g.scale.setScalar(.42); E.root.add(g); return g; });
    E.extra.push((t, dt, s) => { cape.rotation.x = damp(cape.rotation.x, .16 + s.speed * .75 + (s.air ? .5 : 0) + Math.sin(t * 6) * .06, 8, dt); bats.forEach((b, i) => { const a = t * 1.5 + i * 3.14; b.position.set(Math.cos(a) * .95, 1.75 + Math.sin(t * 2.3 + i) * .2, Math.sin(a) * .8 - .1); b.rotation.y = -a; b.upd(t * 1.3 + i); }); });
  },
  // LILY, LE LUTIN FEU : chevelure de flammes
  fire(E, L) {
    const fl = []; for (let i = 0; i < 13; i++) { const r = i < 1 ? 0 : i < 6 ? .22 : .4, a = i < 1 ? 0 : i < 6 ? i / 5 * 6.283 : i / 7 * 6.283, g = grp(E.head, Math.sin(a) * r, .66 - r * .36, Math.cos(a) * r * .9 - .04); kit(g, flame(1, i > 5 ? '#ff3a1a' : '#ff7a1f', i > 5 ? '#ff9a1f' : '#ffd23f'), false); g.rotation.set(Math.cos(a) * r * 1.5 - .1, 0, -Math.sin(a) * r * 1.6); g.o = i * 1.7; g.h = i < 1 ? 1.02 : i < 6 ? .82 : .62; if (i > 5 && Math.cos(a) > .5) g.h = .42; fl.push(g); }
    kit(E.body, k => { for (let i = 0; i < 12; i++) k.at(0, 0, 0, i / 12 * 6.283, q => q.cone(.11, .24, i % 2 ? '#ffd23f' : '#ff4a1f', { p: [0, .4, .37], r: [Math.PI - .3, 0, 0], n: 6 })); k.sph(.1, '#ffe27a', { p: [0, .9, .29], m: 'glow', s: [1, 1.2, .5] }); });
    const gl = glowSprite('#ff7a22', 2.6, .4); gl.position.set(0, .8, 0); E.head.add(gl); E.fl = fl;
    E.extra.push((t, dt, s) => { const b = E.hot || 0; fl.forEach(g => { const q = Math.sin(t * 11 + g.o) * .16 + Math.sin(t * 17 + g.o * 2) * .1; g.scale.set(1 + q * .4, g.h * (1 + q + b * .6), 1 + q * .4); g.rotation.y = q; }); gl.scale.setScalar(2.6 + b * 2 + Math.sin(t * 9) * .15); });
  },
};
export function batModel(c = '#241a30') { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, .12); s.quadraticCurveTo(.4, .5, .95, .3); s.quadraticCurveTo(.8, .12, .84, -.1); s.quadraticCurveTo(.62, .02, .5, -.18); s.quadraticCurveTo(.3, -.02, 0, -.14); const wg = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false, curveSegments: 4 }); kit(g, k => { k.sph(.24, c); for (const q of [-1, 1]) { k.cone(.08, .2, c, { p: [q * .12, .24, 0], n: 5 }); k.sph(.06, '#ffe27a', { p: [q * .09, .04, .2], m: 'glow', n: 7 }); } }); const w = [-1, 1].map(q => { const h = grp(g, q * .15, 0, 0); kit(h, k => k.add(wg, '#3b2a50', { s: [q, 1, 1] })); return h; }); g.upd = t => { const f = Math.sin(t * 16) * .8; w[0].rotation.y = f; w[1].rotation.y = -f; g.children[0].position.y = -f * .06; }; return g; }
export { flame }; export { SoftTube as SoftTubeX, mats as matsX };
const _a = V3(), _rest = Array.from({ length: 9 }, () => V3());

// ================= CACA DORÉ =================
let poopGeo;
export function goldenPoop(scale = 1) {
  const g = new THREE.Group(), inner = grp(g);
  if (!poopGeo) {
    const k = new Kit(), n = 64, pts = [], rad = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * 6.283 * 3.1 + .6, R = .4 * Math.pow(1 - t, 1.05); pts.push(V3(Math.cos(a) * R, .17 + t * .74 + (t > .93 ? (t - .93) * 1.2 : 0), Math.sin(a) * R)); rad.push(i === 0 ? .02 : i === 1 ? .13 : .205 * Math.pow(1 - t, .62) + .012); }
    k.add(sweep(pts, rad, 14), '#ffb51f', { m: 'gold', c2: '#ffe27a' }); k.cone(.36, .8, '#ffb51f', { p: [0, .42, 0], m: 'gold' });
    poopGeo = k.build();
    kit(poopGeo, q => {
      for (const s of [-1, 1]) { q.sph(.115, '#fff', { p: [s * .145, .5, .335], s: [.85, 1.1, .6], m: 'gloss' }); q.sph(.062, '#2a1206', { p: [s * .135, .5, .395], s: [1, 1.15, .5], m: 'gloss' }); q.sph(.02, '#fff', { p: [s * .135 + .02, .53, .43], m: 'glow', n: 6 }); q.sph(.06, '#ff7f5e', { p: [s * .29, .33, .43], s: [1, .65, .4] }); }
      q.add(sweep(curve([[-.12, .33, .54], [0, .265, .575], [.12, .33, .54]], 8), [.004, .02, .026, .03, .03, .03, .026, .02, .004], 7), '#6b1f10');
    });
  }
  inner.add(poopGeo.clone()); g.inner = inner; g.scale.setScalar(scale);
  const gl = glowSprite('#ffb938', 2.3, .5); gl.position.y = .5; g.add(gl); g.glow = gl;
  return g;
}
export function keyModel(color) {
  const g = new THREE.Group(), i = grp(g);
  kit(i, k => { k.tor(.24, .075, color, { p: [0, .72, 0], m: 'gloss', k: 10 }); k.sph(.1, C.gold, { p: [0, .72, 0], m: 'gold' }); k.cyl(.065, .065, .75, color, { p: [0, .16, 0], m: 'gloss' }); k.tor(.09, .045, C.gold, { p: [0, .46, 0], r: [1.57, 0, 0], m: 'gold' }); k.box(.22, .1, .1, color, { p: [.14, -.12, 0], m: 'gloss' }); k.box(.16, .1, .1, color, { p: [.12, .06, 0], m: 'gloss' }); });
  const gl = glowSprite(color, 2, .55); gl.position.y = .35; g.add(gl); g.inner = i; return g;
}
export function bang() { // point d'exclamation au-dessus des personnages
  const g = new THREE.Group(); kit(g, k => { k.add(new THREE.CylinderGeometry(.15, .075, .5, 14), '#ffd23f', { p: [0, .42, 0], m: 'gloss' }); k.sph(.15, '#ffd23f', { p: [0, .67, 0], m: 'gloss' }); k.sph(.1, '#ffd23f', { p: [0, .02, 0], m: 'gloss' }); }, false); return g;
}
export function arrowModel() {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, .55); s.lineTo(.36, .05); s.lineTo(.14, .05); s.lineTo(.14, -.32); s.lineTo(-.14, -.32); s.lineTo(-.14, .05); s.lineTo(-.36, .05); s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .07, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }), uber({ color: '#ffd23f', glow: .8, hero: 1 }));
  m.rotation.x = Math.PI / 2; g.add(m); return g;
}

// ================= PERSONNAGES =================
export function nutcracker() {
  const g = new THREE.Group(), b = grp(g);
  kit(b, k => {
    k.cyl(.75, .82, .2, '#2b6e4c', { p: [0, .1, 0], m: 'gloss' }); k.tor(.77, .05, C.gold, { p: [0, .19, 0], r: [1.57, 0, 0], m: 'gold' });
    for (const s of [-1, 1]) { k.cyl(.2, .2, .62, '#1d1b26', { p: [s * .24, .5, 0], m: 'gloss' }); k.box(.32, .16, .5, '#1d1b26', { p: [s * .24, .28, .08], m: 'gloss' }); k.cyl(.19, .21, .32, '#fff6e8', { p: [s * .24, .94, 0] }); }
    k.cyl(.46, .42, .95, '#d3233b', { p: [0, 1.5, 0], m: 'gloss', c2: '#ee4b57' }); k.cyl(.47, .47, .12, '#fff', { p: [0, 1.2, 0], m: 'gloss' }); k.box(.2, .17, .1, C.gold, { p: [0, 1.2, .45], m: 'gold' });
    for (let i = 0; i < 3; i++) { k.sph(.05, C.gold, { p: [0, 1.4 + i * .18, .46], m: 'gold' }); k.box(.5, .035, .06, C.gold, { p: [0, 1.4 + i * .18, .41], m: 'gold' }); }
    k.cyl(.4, .4, .78, '#ffd2ad', { p: [0, 2.4, 0], n: 24 }); k.tor(.4, .05, C.gold, { p: [0, 2.02, 0], r: [1.57, 0, 0], m: 'gold' });
    for (let i = 0; i < 12; i++) { const a = 1.75 + i / 11 * 2.8; k.sph(.15, '#fff', { p: [Math.sin(a) * .4, 2.3 - (i % 2) * .16, Math.cos(a) * .4], n: 9 }); k.sph(.13, '#f2ece0', { p: [Math.sin(a) * .39, 2.55, Math.cos(a) * .39], n: 9 }); }
    for (const s of [-1, 1]) { k.sph(.085, '#fff', { p: [s * .16, 2.55, .37], m: 'gloss' }); k.sph(.045, '#1a2a55', { p: [s * .155, 2.55, .435], m: 'gloss' }); k.box(.19, .055, .06, '#2a2230', { p: [s * .17, 2.7, .39], r: [0, 0, -s * .25] }); k.sph(.09, '#ff8d84', { p: [s * .27, 2.4, .3], s: [1, .8, .4] }); k.add(sweep(curve([[0, 2.33, .42], [s * .14, 2.29, .45], [s * .28, 2.34, .4], [s * .36, 2.46, .33]], 8), [.06, .075, .075, .07, .06, .05, .04, .025, .004]), '#2a2230', { m: 'gloss' }); }
    k.sph(.1, '#ff9b80', { p: [0, 2.44, .44], m: 'gloss' });
    k.cyl(.47, .42, .62, '#1d1b26', { p: [0, 3.1, 0], m: 'gloss' }); k.cyl(.52, .52, .07, C.gold, { p: [0, 2.82, 0], m: 'gold' }); k.tor(.46, .03, C.gold, { p: [0, 3.38, 0], r: [1.57, 0, 0], m: 'gold' }); k.cyl(.02, .1, .1, C.red, { p: [0, 3.45, .3] });
    k.add(new THREE.OctahedronGeometry(.17), C.gold, { p: [0, 3.1, .46], s: [1, 1.2, .4], m: 'gold' }); k.sph(.17, '#ff4d57', { p: [0, 3.56, .2], s: [.7, 1.5, .7] });
  });
  const jaw = grp(b, 0, 2.17, .3); kit(jaw, k => { k.box(.36, .2, .22, '#ffc39a', { p: [0, 0, .06] }); k.box(.3, .06, .18, '#fff', { p: [0, .1, .08] }); k.sph(.18, '#fff', { p: [0, -.16, .1], s: [1, 1, .6] }); k.sph(.1, '#fff', { p: [0, -.34, .11] }); });
  const arms = [-1, 1].map(s => { const a = grp(b, s * .55, 1.9, 0); kit(a, k => { k.sph(.19, C.gold, { m: 'gold', s: [1, .6, 1] }); k.cyl(.12, .12, .72, '#d3233b', { p: [s * .06, -.38, 0], m: 'gloss' }); k.cyl(.14, .14, .1, '#fff', { p: [s * .06, -.7, 0] }); k.sph(.13, '#ffd2ad', { p: [s * .06, -.82, 0] }); }); return a; });
  g.upd = (t, dt) => { const k = g.talking ? 1 : 0; jaw.position.y = 2.17 - k * Math.abs(Math.sin(t * 13)) * .13; arms[0].rotation.x = -k * (.6 + Math.sin(t * 6) * .4); arms[1].rotation.x = -k * (.4 + Math.cos(t * 5) * .4); b.rotation.z = Math.sin(t * (k ? 8 : 1.6)) * (k ? .03 : .012); };
  g.h = 3.9; return g;
}
export function gingerChef() {
  const g = new THREE.Group(), b = grp(g), D = '#b8682c', I = '#fff3e0';
  kit(b, k => {
    k.sph(.62, D, { p: [0, 1.05, 0], s: [.95, 1.05, .5], c2: '#cf7c39' }); k.sph(.58, D, { p: [0, 2.02, 0], s: [1, .95, .55], c2: '#d98a45' });
    for (const s of [-1, 1]) { k.cap(.25, .34, D, { p: [s * .32, .38, 0], s: [1, 1, .8], r: [0, 0, s * .12] }); k.tor(.24, .035, I, { p: [s * .35, .28, 0], r: [1.57, s * .12, 0], s: [1.08, .86, 1], m: 'gloss' }); k.sph(.11, '#2a1206', { p: [s * .2, 2.12, .285], s: [.8, 1.1, .5], m: 'gloss' }); k.sph(.03, '#fff', { p: [s * .2 + .03, 2.16, .345], m: 'glow', n: 6 }); k.sph(.1, '#ff8f7e', { p: [s * .36, 1.92, .25], s: [1, .7, .4] }); k.add(sweep(curve([[0, 1.88, .33], [s * .14, 1.84, .35], [s * .3, 1.9, .3], [s * .36, 2.02, .25]], 8), [.05, .07, .075, .07, .06, .05, .04, .025, .004]), I, { m: 'gloss' }); }
    [['#ff4d57', 1.32], ['#ffd23f', 1.08], ['#43c768', .84]].forEach(([c, y]) => k.sph(.085, c, { p: [0, y, .33], m: 'gloss', s: [1, 1, .7] }));
    k.sph(.09, '#ff5a5f', { p: [0, 2, .36], m: 'gloss' }); k.sph(.09, '#7c1f2a', { p: [0, 1.74, .285], s: [1.2, .6, .4] });
    k.cyl(.42, .4, .3, '#fff', { p: [0, 2.6, 0] }); [[0, .3], [-.27, .24], [.27, .24], [0, .28, -.2], [.12, .25, .2], [-.13, .25, .2]].forEach(([x, r, z = 0]) => k.sph(r, '#fff', { p: [x, 2.88, z] })); k.tor(.42, .05, '#ff6b81', { p: [0, 2.5, 0], r: [1.57, 0, 0] });
  });
  const arms = [-1, 1].map(s => { const a = grp(b, s * .5, 1.32, 0); kit(a, k => { k.cap(.2, .4, D, { p: [s * .26, 0, 0], r: [0, 0, 1.57], s: [1, 1, .8] }); k.tor(.2, .033, I, { p: [s * .42, 0, 0], r: [0, 1.57, 0], m: 'gloss' }); if (s > 0) { k.cyl(.035, .035, 1, C.wood, { p: [.55, .3, .12] }); k.sph(.15, C.wood, { p: [.55, .85, .12], s: [.8, 1.1, .45] }); } }); return a; });
  g.upd = t => { const k = g.talking ? 1 : 0; b.rotation.z = Math.sin(t * (2 + k * 5)) * (.05 + k * .05); b.position.y = Math.abs(Math.sin(t * (2 + k * 5))) * (.03 + k * .08); arms.forEach((a, i) => a.rotation.z = Math.sin(t * (3 + k * 6) + i * 2) * (.2 + k * .35)); };
  g.h = 3.5; return g;
}
export function robot() {
  const g = new THREE.Group(), b = grp(g), T = '#3fb6c9', T2 = '#ff8b3d';
  kit(b, k => {
    for (const s of [-1, 1]) { k.cyl(.12, .14, .45, '#8fa3b5', { p: [s * .26, .42, 0], m: 'gloss' }); k.box(.38, .24, .56, T2, { p: [s * .27, .13, .06], m: 'gloss', b: .1 }); }
    k.box(1.1, 1.05, .8, T, { p: [0, 1.15, 0], m: 'gloss', b: .16, q: 3 }); k.box(.74, .5, .06, '#fff3d6', { p: [0, 1.22, .4], b: .03 });
    k.tor(.13, .03, '#ff4d57', { p: [-.18, 1.26, .44], m: 'gloss' }); k.box(.03, .12, .02, C.dark, { p: [-.16, 1.29, .45], r: [0, 0, -.6] });[['#ff4d57', .06], ['#ffd23f', .18], ['#43c768', .3]].forEach(([c, x]) => k.sph(.05, c, { p: [x, 1.32, .44], m: 'glow' })); k.box(.34, .06, .03, T2, { p: [.18, 1.14, .44] });
    for (const x of [-.47, .47]) for (const y of [.75, 1.55]) k.sph(.04, '#e8f4f7', { p: [x, y, .4], m: 'gloss', n: 8 });
    k.cyl(.2, .2, .16, '#8fa3b5', { p: [0, 1.74, 0], m: 'gloss' });
  });
  const head = grp(b, 0, 1.8, 0);
  kit(head, k => { k.box(.98, .72, .76, T, { p: [0, .38, 0], m: 'gloss', b: .2, q: 3 }); for (const s of [-1, 1]) { k.cyl(.19, .19, .1, '#fff', { p: [s * .22, .46, .38], r: [1.57, 0, 0], m: 'gloss' }); k.cyl(.1, .1, .04, '#152a44', { p: [s * .22, .46, .44], r: [1.57, 0, 0], m: 'gloss' }); k.sph(.03, '#fff', { p: [s * .22 + .04, .5, .465], m: 'glow', n: 6 }); k.cyl(.13, .13, .14, T2, { p: [s * .54, .4, 0], r: [0, 0, 1.57], m: 'gloss' }); } k.box(.5, .13, .05, '#152a44', { p: [0, .17, .38], b: .05 }); k.cyl(.025, .025, .36, '#8fa3b5', { p: [0, .9, 0] }); });
  const bulb = grp(head, 0, 1.12, 0); kit(bulb, k => k.sph(.11, '#ff5a5f', { m: 'glow' })); bulb.add(glowSprite('#ff5a5f', 1, .7));
  const teeth = grp(head, 0, .17, .41); kit(teeth, k => { for (let i = 0; i < 5; i++) k.box(.065, .07, .02, '#ffd23f', { p: [(i - 2) * .09, 0, 0], m: 'glow', b: .01 }); }, false);
  const wind = grp(b, 0, 1.2, -.5); kit(wind, k => { k.cyl(.05, .05, .3, C.gold, { r: [1.57, 0, 0], m: 'gold' }); for (const s of [-1, 1]) k.tor(.15, .05, C.gold, { p: [s * .17, 0, -.18], m: 'gold' }); });
  const arms = [-1, 1].map(s => { const a = grp(b, s * .62, 1.45, 0); kit(a, k => { k.sph(.16, T2, { m: 'gloss' }); for (let i = 0; i < 5; i++) k.tor(.1, .045, '#a9bccb', { p: [s * .04, -.14 - i * .1, 0], r: [1.57, 0, 0], m: 'gloss', n: 14 }); k.tor(.13, .055, T2, { p: [s * .04, -.74, 0], r: [0, 0, 2.2], arc: 4.6, m: 'gloss' }); }); return a; });
  g.upd = (t, dt) => { const k = g.talking ? 1 : 0; wind.rotation.z += dt * (1.2 + k * 5); head.rotation.y = Math.sin(t * .9) * .3 * (1 - k); head.rotation.z = Math.round(Math.sin(t * 8)) * .06 * k; teeth.scale.y = k ? .5 + Math.abs(Math.sin(t * 17)) * 1.3 : 1; bulb.scale.setScalar(1 + Math.sin(t * 6) * .18); arms[0].rotation.x = Math.sin(t * (1.4 + k * 5)) * (.12 + k * .7); arms[1].rotation.x = -Math.sin(t * (1.4 + k * 5)) * (.12 + k * .7); b.position.y = Math.abs(Math.sin(t * 10)) * .04 * k; };
  g.h = 3.5; return g;
}
export function reindeer({ red = false, scarf = '#2ea653', fur = '#a8693a' } = {}) {
  const g = new THREE.Group(), b = grp(g), L = '#e8c9a0', D = '#5b3520';
  kit(b, k => {
    k.sph(.62, fur, { p: [0, 1.25, -.1], s: [.82, .82, 1.35], n: 22, c2: '#bd7c48' }); k.sph(.46, L, { p: [0, 1.06, .1], s: [.85, .7, 1.4] });
    for (const x of [-.27, .27]) for (const z of [.4, -.62]) { k.cyl(.12, .095, .8, fur, { p: [x, .5, z] }); k.cyl(.12, .13, .17, D, { p: [x, .09, z] }); }
    k.cap(.27, .5, fur, { p: [0, 1.75, .56], r: [.5, 0, 0] }); k.sph(.14, '#fff6e8', { p: [0, 1.5, -.95] });
    k.tor(.29, .11, scarf, { p: [0, 1.78, .57], r: [1.95, 0, 0] }); k.box(.2, .5, .09, scarf, { p: [.2, 1.45, .84], r: [-.2, 0, .15] }); k.box(.2, .1, .1, '#fff6e8', { p: [.24, 1.24, .88], r: [-.2, 0, .15] });
    if (!red) for (let i = 0; i < 4; i++) k.sph(.045, L, { p: [(i % 2 ? .2 : -.18), 1.7 - i * .02, -.2 - i * .16] });
  });
  const head = grp(b, 0, 2.25, .78);
  kit(head, k => {
    k.sph(.38, fur, { s: [.95, .95, 1.05], n: 20, c2: '#bd7c48' }); k.sph(.26, L, { p: [0, -.12, .36], s: [1, .8, 1.15] });
    k.sph(red ? .155 : .1, red ? '#ff2a35' : D, { p: [0, 0, .66], m: red ? 'glow' : 'gloss' }); if (red) k.sph(.04, '#ffd8d0', { p: [.05, .06, .79], m: 'glow', n: 8 });
    for (const s of [-1, 1]) {
      k.sph(.105, '#fff', { p: [s * .17, .13, .31], s: [.85, 1.15, .6], m: 'gloss' }); k.sph(.062, '#1f0f08', { p: [s * .165, .13, .37], s: [.9, 1.2, .5], m: 'gloss' }); k.sph(.02, '#fff', { p: [s * .165 + .02, .165, .405], m: 'glow', n: 6 });
      k.add(new THREE.SphereGeometry(.13, 12, 8), fur, { p: [s * .42, .16, -.04], s: [1.6, .75, .5], r: [0, 0, s * .35] }); k.sph(.08, '#ffb59a', { p: [s * .43, .16, .02], s: [1.4, .6, .4], r: [0, 0, s * .35] });
      k.tube([[s * .15, .3, -.05], [s * .3, .62, -.1], [s * .5, .82, -.08], [s * .52, 1.12, 0]], .065, .03, '#e7c387'); k.tube([[s * .32, .66, -.1], [s * .2, .85, -.02], [s * .22, 1.02, .06]], .045, .025, '#e7c387', { k: 6 }); k.tube([[s * .5, .84, -.07], [s * .7, .92, 0], [s * .76, 1.08, .06]], .045, .025, '#e7c387', { k: 6 });
      k.sph(.035, '#e7c387', { p: [s * .52, 1.12, 0], n: 8 });
    }
    k.add(sweep(curve([[-.12, -.2, .6], [0, -.26, .64], [.12, -.2, .6]], 6), [.004, .018, .022, .022, .022, .018, .004], 6), D);
  });
  if (red) { const s = glowSprite('#ff3b3b', 1.8, .75); s.position.set(0, 0, .7); head.add(s); }
  const o = rnd(9); g.upd = t => { const k = g.talking ? 1 : 0; head.rotation.x = Math.sin(t * .8 + o) * .14 + k * Math.sin(t * 11) * .1; head.rotation.y = Math.sin(t * .5 + o * 2) * .35 * (1 - k); head.rotation.z = Math.sin(t * .63 + o) * .06; b.position.y = Math.sin(t * 2 + o) * .015; };
  g.h = 3.7; return g;
}
export function santa() {
  const g = new THREE.Group(), b = grp(g), R = '#d3203a', W = '#fffaf0';
  kit(b, k => {
    for (const s of [-1, 1]) { k.cyl(.2, .22, .5, R, { p: [s * .3, .5, 0] }); k.sph(.26, '#2a1a1c', { p: [s * .3, .17, .1], s: [.9, .7, 1.35], m: 'gloss' }); k.tor(.2, .07, W, { p: [s * .3, .4, 0], r: [1.57, 0, 0] }); }
    k.sph(.86, R, { p: [0, 1.25, 0], s: [1, .92, .92], n: 26, c2: '#ef4052' }); k.tor(.8, .11, W, { p: [0, .85, 0], r: [1.57, 0, 0], s: [1, .92, 1] }); k.tor(.86, .075, '#2a1a1c', { p: [0, 1.2, 0], r: [1.57, 0, 0], s: [1, .93, 1.4], m: 'gloss' }); k.box(.36, .3, .1, C.gold, { p: [0, 1.2, .83], m: 'gold' }); k.box(.2, .15, .12, '#2a1a1c', { p: [0, 1.2, .84] });
    k.cyl(.12, .12, .1, W, { p: [0, 1.6, .74], r: [1.2, 0, 0] });
  });
  const head = grp(b, 0, 2.12, .05);
  kit(head, k => {
    k.sph(.48, C.skin, { p: [0, .22, 0], n: 22 }); k.sph(.13, '#ff7568', { p: [0, .2, .5], m: 'gloss' });
    for (const s of [-1, 1]) { k.sph(.12, '#ff9486', { p: [s * .27, .15, .38], s: [1, .8, .4] }); k.sph(.09, '#fff', { p: [s * .16, .35, .42], s: [.85, 1.1, .5], m: 'gloss' }); k.sph(.055, '#24406e', { p: [s * .155, .35, .46], s: [.9, 1.1, .5], m: 'gloss' }); k.sph(.018, '#fff', { p: [s * .155 + .02, .38, .49], m: 'glow', n: 6 }); k.cap(.045, .12, W, { p: [s * .17, .5, .43], r: [0, 0, 1.57 - s * .25] }); k.add(sweep(curve([[0, .1, .5], [s * .18, .06, .52], [s * .36, .1, .42], [s * .46, .2, .3]], 8), [.08, .1, .1, .095, .08, .065, .05, .03, .004]), W); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) { const n = 8 - r, a = (i / n - .5) * (2.7 - r * .45), rr = .44 - r * .02; k.sph(.17 - r * .012, r % 2 ? '#fff' : '#f4efe6', { p: [Math.sin(a) * rr, .02 - r * .17, Math.cos(a) * rr * .95 + r * .015], n: 10 }); }
    k.sph(.07, '#8c2a30', { p: [0, .0, .56], s: [1.3, .7, .4] });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.sph(.12, i % 2 ? '#fff' : '#f4efe6', { p: [Math.sin(a) * .44, .53, Math.cos(a) * .42], n: 9 }); }
    k.add(sweep(curve([[0, .5, 0], [0, .85, -.02], [.12, 1.08, -.08], [.38, 1.08, -.1], [.55, .85, -.08]], 12), [.44, .42, .38, .33, .28, .24, .2, .17, .14, .12, .1, .08, .05], 14), R); k.sph(.14, '#fff', { p: [.57, .8, -.08] });
  });
  const arms = [-1, 1].map(s => { const a = grp(b, s * .68, 1.68, .05); kit(a, k => { k.cap(.18, .42, R, { p: [s * .1, -.28, .06], r: [0, 0, s * .25] }); k.tor(.17, .07, W, { p: [s * .17, -.56, .08], r: [1.57, s * .25, 0] }); k.sph(.17, '#2f7d4a', { p: [s * .19, -.72, .08] }); }); return a; });
  g.upd = t => { const m = g.mood || 'help'; head.rotation.z = Math.sin(t * 2) * .07; head.rotation.y = Math.sin(t * .9) * .25;
    if (m === 'help') { b.position.y = Math.sin(t * 1.4) * .07; arms.forEach((a, i) => { a.rotation.x = -1.7 + Math.sin(t * 9 + i * 1.6) * .22; a.rotation.z = (i ? 1 : -1) * .15; }); }
    else { b.position.y = Math.abs(Math.sin(t * 6)) * .22; b.rotation.y = Math.sin(t * 3) * .35; arms.forEach((a, i) => { a.rotation.x = 0; a.rotation.z = (i ? 1 : -1) * (2.3 + Math.sin(t * 12 + i) * .35); }); } };
  g.h = 3.4; return g;
}
export function windMouse(color = '#8fa3c9') {
  const g = new THREE.Group(), b = grp(g);
  kit(b, k => { k.sph(.42, color, { p: [0, .38, -.05], s: [.85, .8, 1.25], m: 'gloss', c2: '#c9d6ee' }); for (const s of [-1, 1]) { k.sph(.19, color, { p: [s * .25, .72, .1], s: [1, 1, .35], m: 'gloss' }); k.sph(.13, '#ff9fb0', { p: [s * .25, .72, .15], s: [1, 1, .3], m: 'gloss' }); k.sph(.085, '#fff', { p: [s * .15, .5, .36], m: 'gloss' }); k.sph(.048, '#1f0f18', { p: [s * .145, .5, .42], m: 'gloss' }); k.cyl(.13, .13, .08, '#ff8b3d', { p: [s * .3, .13, .15], r: [0, 0, 1.57], m: 'gloss' }); k.cyl(.13, .13, .08, '#ff8b3d', { p: [s * .3, .13, -.28], r: [0, 0, 1.57], m: 'gloss' }); } k.sph(.075, '#ff5a7a', { p: [0, .38, .5], m: 'gloss' }); k.tube([[0, .3, -.55], [.1, .4, -.85], [-.08, .62, -1]], .045, .02, '#ff9fb0'); });
  const w = grp(b, 0, .72, -.2); kit(w, k => { k.cyl(.035, .035, .24, C.gold, { m: 'gold' }); for (const s of [-1, 1]) k.tor(.1, .035, C.gold, { p: [s * .11, .18, 0], m: 'gold' }); });
  g.upd = (t, dt) => { w.rotation.y += dt * 6; b.rotation.z = Math.sin(t * 16) * .06; }; return g;
}

// ================= OBJETS =================
export function chest(color = '#b5452f', big = 1) {
  const g = new THREE.Group(); g.scale.setScalar(big);
  kit(g, k => { k.box(1.3, .62, .9, color, { p: [0, .33, 0], b: .07 }); for (const x of [-.48, .48]) k.box(.13, .66, .95, C.gold, { p: [x, .33, 0], m: 'gold', b: .03 }); k.box(1.36, .1, .96, C.gold, { p: [0, .06, 0], m: 'gold', b: .03 }); k.blob(0, 0, 1.1, .85); });
  const lid = grp(g, 0, .64, -.43);
  kit(lid, k => { k.add(new THREE.CylinderGeometry(.45, .45, 1.3, 20, 1, false, 0, Math.PI), color, { p: [0, 0, .43], r: [0, 0, 1.57], c2: color }); for (const x of [-.48, .48]) k.add(new THREE.CylinderGeometry(.475, .475, .13, 20, 1, false, 0, Math.PI), C.gold, { p: [x, 0, .43], r: [0, 0, 1.57], m: 'gold' }); k.box(.3, .34, .1, C.gold, { p: [0, .02, .9], m: 'gold' }); k.sph(.05, C.dark, { p: [0, .05, .955] }); k.box(.04, .1, .03, C.dark, { p: [0, -.01, .955] }); });
  const gl = glowSprite('#ffd46b', 2.4, 0); gl.position.y = .8; g.add(gl);
  g.lid = lid; g.setOpen = v => { lid.rotation.x = -v * 1.9; gl.material.opacity = v * .6; }; return g;
}
export function gift(w, h, d, c, r) { return k => { k.box(w, h, d, c, { p: [0, h / 2, 0], b: .05, m: 'gloss' }); k.box(w * .17, h + .03, d + .03, r, { p: [0, h / 2, 0], b: .02, m: 'gloss' }); k.box(w + .03, h + .03, d * .17, r, { p: [0, h / 2, 0], b: .02, m: 'gloss' }); const q = Math.min(w, d) * .2; for (const s of [-1, 1]) k.tor(q, q * .36, r, { p: [s * q * 1.05, h + q * .75, 0], r: [0, .3 * s, s * .5], s: [1.1, .8, 1], m: 'gloss', n: 16 }); k.sph(q * .55, r, { p: [0, h + q * .3, 0], m: 'gloss' }); }; }
export const giftMesh = (w, h, d, c, r) => { const g = new THREE.Group(); kit(g, k => { gift(w, h, d, c, r)(k); k.blob(0, 0, w * .85, d * .85); }); return g; };
export const mini = { // petits jouets
  bear: (k, c = '#b0713d') => { k.sph(.34, c, { p: [0, .36, 0], s: [1, 1.05, .9] }); k.sph(.22, '#e6bd8a', { p: [0, .35, .15], s: [1, 1.05, .7] }); k.sph(.3, c, { p: [0, .88, 0] }); k.sph(.14, '#e6bd8a', { p: [0, .82, .22], s: [1, .8, .8] }); k.sph(.05, '#2a1206', { p: [0, .87, .33], m: 'gloss' }); for (const s of [-1, 1]) { k.sph(.12, c, { p: [s * .22, 1.12, 0] }); k.sph(.07, '#e6bd8a', { p: [s * .22, 1.12, .07] }); k.sph(.045, '#2a1206', { p: [s * .11, .95, .26], m: 'gloss' }); k.sph(.14, c, { p: [s * .34, .5, .1], s: [.8, 1.3, .8] }); k.sph(.17, c, { p: [s * .22, .1, .2], s: [.9, .8, 1.3] }); k.sph(.09, '#e6bd8a', { p: [s * .22, .1, .4], s: [1, 1, .4] }); } k.sph(.09, '#ff4d57', { p: [-.09, .62, .25], s: [1.2, .7, .5] }); k.sph(.09, '#ff4d57', { p: [.09, .62, .25], s: [1.2, .7, .5] }); },
  duck: k => { const c = '#ffd23f'; k.sph(.42, c, { p: [0, .36, -.05], s: [.88, .8, 1.15], m: 'gloss' }); k.sph(.28, c, { p: [0, .86, .18], m: 'gloss' }); k.sph(.15, '#ff8b3d', { p: [0, .8, .46], s: [1.1, .45, 1], m: 'gloss' }); k.cone(.16, .32, c, { p: [0, .56, -.52], r: [-.9, 0, 0], m: 'gloss' }); for (const s of [-1, 1]) { k.sph(.055, '#1f0f08', { p: [s * .13, .93, .41], m: 'gloss' }); k.sph(.2, '#ffbf2b', { p: [s * .35, .42, -.08], s: [.4, .75, 1.2], m: 'gloss' }); } },
  rocket: k => { k.lathe([[0, .1], [.2, .1], [.3, .35], [.28, .75], [.15, 1.1], [0, 1.28]], '#f4f7fb', { m: 'gloss' }); k.lathe([[.21, .92], [.15, 1.1], [0, 1.3]], '#ff4d57', { m: 'gloss' }); k.tor(.105, .035, C.gold, { p: [0, .7, .27], m: 'gold', n: 16 }); k.sph(.09, '#58c4ff', { p: [0, .7, .25], s: [1, 1, .4], m: 'gloss' }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + .5; k.add(new THREE.SphereGeometry(.2, 10, 8), '#3f7de0', { p: [Math.sin(a) * .32, .22, Math.cos(a) * .32], s: [.28, 1.3, .8], r: [0, a, 0], m: 'gloss' }); } k.cyl(.14, .1, .1, '#54627a', { p: [0, .06, 0] }); },
  ball: k => { k.sph(.3, '#ff4d57', { p: [0, .3, 0], m: 'gloss' }); k.tor(.3, .04, '#fff', { p: [0, .3, 0], r: [1.57, 0, 0], m: 'gloss' }); },
  block: (k, c = '#3f7de0') => { k.box(.55, .55, .55, c, { p: [0, .28, 0], m: 'gloss' }); k.sph(.13, '#fff3d6', { p: [0, .28, .27], s: [1, 1, .2] }); },
};
export const toyMesh = n => { const g = new THREE.Group(); kit(g, mini[n]); return g; };
export function snowman(k, hat = '#2a2230', scarf = '#dd2a40') { k.blob(0, 0, 1, 1); k.sph(.62, '#f7fbff', { p: [0, .52, 0] }); k.sph(.45, '#fff', { p: [0, 1.28, 0] }); k.sph(.34, '#fff', { p: [0, 1.9, 0] }); k.cone(.075, .36, '#ff8b3d', { p: [0, 1.88, .46], r: [1.57, 0, 0] }); for (const s of [-1, 1]) { k.sph(.045, '#20151a', { p: [s * .12, 2, .3], m: 'gloss' }); k.tube([[s * .4, 1.36, 0], [s * .7, 1.55, .05], [s * .95, 1.8, .05]], .035, .02, '#6b4226', { k: 5 }); } for (let i = 0; i < 3; i++) k.sph(.05, '#20151a', { p: [0, 1.08 + i * .2, .44 - Math.abs(i - 1) * .03], m: 'gloss' }); k.tor(.32, .09, scarf, { p: [0, 1.62, 0], r: [1.57, 0, 0] }); k.box(.16, .42, .08, scarf, { p: [.18, 1.42, .38], r: [-.2, 0, .1] }); k.cyl(.38, .38, .06, hat, { p: [0, 2.17, 0], m: 'gloss' }); k.cyl(.24, .26, .36, hat, { p: [0, 2.36, 0], m: 'gloss' }); k.tor(.26, .035, scarf, { p: [0, 2.24, 0], r: [1.57, 0, 0] }); }
export function sleigh(k) {
  const R = '#c81f38'; k.blob(0, 0, 1.9, 2.8);
  k.box(1.9, .5, 3, R, { p: [0, .85, 0], b: .2, m: 'gloss', q: 3 }); k.box(1.9, 1.25, .3, R, { p: [0, 1.35, -1.45], b: .14, m: 'gloss', r: [-.18, 0, 0] }); k.box(1.86, .7, .3, R, { p: [0, 1.15, 1.45], b: .14, m: 'gloss', r: [.35, 0, 0] });
  for (const s of [-1, 1]) { k.box(.14, .5, 2.8, R, { p: [s * .9, 1.2, -.1], b: .06, m: 'gloss' }); k.tube([[s * .92, 1.46, 1.3], [s * .92, 1.42, .2], [s * .92, 1.56, -.9], [s * .92, 2, -1.55]], .065, .065, C.gold, { m: 'gold' }); k.tube([[s * .85, .16, -1.9], [s * .85, .14, 0], [s * .85, .16, 1.7], [s * .85, .5, 2.3], [s * .85, .95, 2.35], [s * .85, 1.05, 2.05]], .085, .06, C.gold, { m: 'gold', k: 20 }); for (const z of [-1, .9]) k.cyl(.05, .05, .5, C.gold, { p: [s * .85, .4, z], m: 'gold' }); k.sph(.16, C.gold, { p: [s * .97, 1.05, .2], s: [.3, 1, 1], m: 'gold' }); }
  k.box(1.6, .22, .9, '#7c2430', { p: [0, 1.15, .5], b: .1 });
}
export function hayBale(k, w = 1.7, h = 1, d = 1.1) { k.box(w, h, d, '#dca945', { p: [0, h / 2, 0], b: .12, c2: '#f2cd70' }); for (const x of [-.3, .3]) k.box(.08, h + .04, d + .04, '#a5452f', { p: [x * w, h / 2, 0], b: .03 }); for (let i = 0; i < 14; i++) k.cyl(.018, .018, .35, i % 2 ? '#f5d582' : '#c98f3c', { p: [rnd(-w / 2, w / 2), h + .02, rnd(-d / 2, d / 2)], r: [1.4, rnd(6), rnd(.6)], n: 4 }); k.blob(0, 0, w * .75, d * .8); }
export function haystack() { const g = new THREE.Group(); kit(g, k => { k.sph(.85, '#e3b14d', { p: [0, .25, 0], s: [1, 1.1, 1], c2: '#f7d983' }); for (let i = 0; i < 46; i++) { const a = rnd(6.28), e = rnd(.1, 1.3), x = Math.cos(a) * Math.cos(e) * .85, z = Math.sin(a) * Math.cos(e) * .85, y = Math.sin(e) * .93 + .25; k.cyl(.022, .012, .5, i % 2 ? '#f9e19a' : '#cf983f', { p: [x, y, z], r: [rnd(-1, 1), rnd(6), rnd(-1, 1)], n: 4 }); } k.blob(0, 0, 1.2); }); return g; }
export function candyCane(k, h, r, x, z, ry = 0) {
  const pts = curve([[0, 0, 0], [0, h * .4, 0], [0, h * .78, 0], [h * .06, h * .95, 0], [h * .2, h, 0], [h * .34, h * .93, 0], [h * .38, h * .78, 0]], 40), geo = sweep(pts, pts.map((_, i) => i === 40 ? .001 : r), 12), n = geo.attributes.position.count;
  k.at(x, 0, z, ry, q => { q.add(geo, '#fff', { m: 'gloss' });  q.blob(0, 0, r * 2.6); });
}
export function lollipop(k, x, z, h, c1, c2, r = .7) { k.at(x, 0, z, 0, q => { q.cyl(.07, .07, h, '#fff', { p: [0, h / 2, 0], m: 'gloss' }); q.sph(r, c1, { p: [0, h, 0], s: [1, 1, .32], m: 'gloss', n: 24 }); const pts = []; for (let i = 0; i <= 50; i++) { const t = i / 50, a = t * 15; pts.push(V3(Math.cos(a) * r * .82 * t, h + Math.sin(a) * r * .82 * t, r * .33 * Math.sqrt(Math.max(0, 1 - t * t * .67)))); } q.add(sweep(pts, pts.map((_, i) => .045 + .03 * i / 50), 6), c2, { m: 'gloss' }); q.blob(0, 0, .5); }); }
export function snowTree(k, x, z, s, snow = true) { k.at(x, 0, z, rnd(6), q => { q.cyl(.2, .26, .7, '#6b4226', { p: [0, .3, 0] }); for (let i = 0; i < 4; i++) { const r = 1.25 - i * .27; q.cone(r, 1.15, '#1d5c48', { p: [0, 1.05 + i * .62, 0], n: 11, c2: '#2f8463' }); if (snow) q.cone(r * .72, .62, '#eaf4ff', { p: [0, 1.36 + i * .62, 0], n: 11 }); } }, s); }
export { C, grp, kit };

// ================= MODÈLES DE LA SUITE =================
const starShape = (R = .5, r = .23) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r : R, a = i / 10 * 6.283 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
export function starModel(c = '#ffd84a', s = 1, face = true) {
  const g = new THREE.Group(), i = grp(g, 0, .6, 0);
  kit(i, k => { k.add(new THREE.ExtrudeGeometry(starShape(.52, .27), { depth: .16, bevelSize: .09, bevelThickness: .09, bevelSegments: 3 }), c, { p: [0, 0, -.08], m: 'gold', c2: '#fff3a0' }); if (face) for (const z of [-1, 1]) for (const q of [-1, 1]) { k.sph(.055, '#3b1a22', { p: [q * .13, .05, z * .19], s: [1, 1.3, .5], m: 'gloss' }); k.sph(.05, '#ff8f7e', { p: [q * .24, -.06, z * .17], s: [1, .7, .4] }); } });
  const gl = glowSprite(c, 2.6, .6); gl.position.y = .6; g.add(gl); g.scale.setScalar(s); g.glow = gl; return g;
}
let candyG; export function candyModel(c) { const k = new Kit(); k.sph(.2, c, { m: 'gloss', n: 12 }); for (const s of [-1, 1]) k.cone(.16, .24, c, { p: [s * .28, 0, 0], r: [0, 0, s * 1.57], m: 'gloss', n: 8 }); return k.build(); }
export function bunny(c = '#fff', c2 = '#ffd9e2') {
  const g = new THREE.Group(), b = grp(g);
  kit(b, k => { k.sph(.42, c, { p: [0, .4, -.08], s: [.9, .88, 1.1] }); k.sph(.34, c, { p: [0, .92, .14] }); k.sph(.15, '#fff', { p: [0, .42, -.55] }); for (const s of [-1, 1]) { k.sph(.13, c, { p: [s * .13, 1.42, .02], s: [.75, 2.4, .5], r: [0, 0, -s * .14] }); k.sph(.08, c2, { p: [s * .135, 1.42, .08], s: [.7, 2.4, .4], r: [0, 0, -s * .14] }); k.sph(.065, '#2a1218', { p: [s * .13, .98, .43], s: [.8, 1.2, .5], m: 'gloss' }); k.sph(.02, '#fff', { p: [s * .13 + .02, 1.01, .465], m: 'glow', n: 6 }); k.sph(.07, '#ffb0c0', { p: [s * .22, .86, .37], s: [1, .7, .4] }); k.sph(.13, c, { p: [s * .2, .09, .2], s: [.8, .6, 1.5] }); k.sph(.09, c, { p: [s * .2, .42, .3] }); } k.sph(.045, '#ff7f98', { p: [0, .9, .47], m: 'gloss' }); k.box(.09, .08, .03, '#fff', { p: [0, .8, .445], b: .01 }); });
  g.b = b; g.upd = (t, w) => { b.position.y = w ? Math.abs(Math.sin(t * 11)) * .32 : Math.abs(Math.sin(t * 2.5)) * .05; b.rotation.x = w ? -Math.sin(t * 22) * .12 : 0; b.scale.y = w ? 1 + Math.sin(t * 22) * .06 : 1; }; return g;
}
export function yeti(c = '#dff0ff', small = 1) {
  const g = new THREE.Group(), b = grp(g); g.scale.setScalar(small);
  kit(b, k => { k.sph(1, c, { p: [0, 1.35, 0], s: [1, 1.15, .85], c2: '#fff' }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .5 + (i % 9) * .22; k.cone(.2, .45, i % 2 ? '#fff' : c, { p: [Math.sin(a) * .88, y, Math.cos(a) * .74 - .05], r: [2.7, 0, 0], n: 6 }); }
    k.sph(.66, '#8fb8e8', { p: [0, 2.05, .42], s: [1, .82, .5] }); for (const s of [-1, 1]) { k.sph(.17, '#fff', { p: [s * .22, 2.2, .7], s: [.9, 1.1, .5], m: 'gloss' }); k.sph(.09, '#22355f', { p: [s * .2, 2.18, .79], m: 'gloss', s: [1, 1.1, .5] }); k.cone(.13, .42, '#ffe7b0', { p: [s * .62, 2.75, 0], r: [0, 0, -s * .5], m: 'gloss', n: 10 }); k.sph(.33, '#8fb8e8', { p: [s * .4, .17, .25], s: [1, .55, 1.4] }); k.cone(.06, .15, '#fff', { p: [s * .14, 1.83, .72], n: 6 }); k.box(.3, .08, .08, '#5f86b8', { p: [s * .22, 2.43, .7], r: [0, 0, -s * .12] }); } k.sph(.13, '#5f86b8', { p: [0, 2.02, .75], m: 'gloss' }); k.sph(.2, '#33456f', { p: [0, 1.78, .64], s: [1.4, .5, .4] }); });
  const arms = [-1, 1].map(s => { const a = grp(b, s * .85, 1.75, 0); kit(a, k => { k.cap(.24, .7, c, { p: [s * .2, -.4, .05], r: [0, 0, s * .4] }); k.sph(.26, '#8fb8e8', { p: [s * .38, -.85, .08] }); }); return a; });
  g.dance = 0; g.upd = t => { const d = g.dance; b.position.y = Math.abs(Math.sin(t * (2 + d * 5))) * (.04 + d * .3); b.rotation.z = Math.sin(t * (1.5 + d * 5)) * (.03 + d * .12); arms.forEach((a, i) => a.rotation.z = (i ? 1 : -1) * (.1 + d * 1.9 + Math.sin(t * (2 + d * 9) + i) * (.08 + d * .3))); }; g.h = 3.4; return g;
}
export function alien(c = '#6fe07a', n = 0) {
  const g = new THREE.Group(), b = grp(g), d = shade(c, -.15);
  kit(b, k => { const wide = n % 2; k.sph(.36, c, { p: [0, .42, 0], s: wide ? [1.25, .9, 1] : [.85, 1.2, .85], m: 'gloss', c2: shade(c, .12) }); const e = [1, 2, 3, 2][n % 4]; for (let i = 0; i < e; i++) { const x = (i - (e - 1) / 2) * .24; k.sph(e === 1 ? .17 : .115, '#fff', { p: [x, .56, .3], s: [1, 1.1, .6], m: 'gloss' }); k.sph(e === 1 ? .085 : .06, '#1b1230', { p: [x, .55, .38], s: [1, 1.1, .6], m: 'gloss' }); } k.sph(.1, '#5a1830', { p: [0, .32, .33], s: [1.3, .55, .5] }); const h = n % 3; for (const s of [-1, 1]) { k.sph(.09, d, { p: [s * .18, .06, .08], s: [1, .7, 1.4] }); if (h === 0) { k.cyl(.02, .02, .3, d, { p: [s * .15, .92, 0], r: [0, 0, -s * .3] }); k.sph(.07, '#ffd23f', { p: [s * .2, 1.08, 0], m: 'glow' }); } else if (h === 1) k.cone(.09, .26, '#fff3d0', { p: [s * .2, .86, 0], r: [0, 0, -s * .4], m: 'gloss' }); } if (h === 2) for (let i = 0; i < 4; i++) k.cone(.07, .2, d, { p: [0, .9 - i * .1, -.05 - i * .13], r: [-.4 - i * .3, 0, 0], n: 6 }); if (n > 3) for (let i = 0; i < 5; i++) k.sph(.055, d, { p: [Math.sin(i * 1.9) * .3, .3 + i * .1, Math.cos(i * 1.9) * .26], s: [1, 1, .5] }); });
  g.b = b; g.upd = t => { b.position.y = Math.abs(Math.sin(t * 5)) * .1; b.rotation.z = Math.sin(t * 3) * .1; }; return g;
}
export function pottyModel() { // le petit pot en or
  const g = new THREE.Group(); kit(g, k => { k.lathe([[0, .1], [.7, .1], [.85, .3], [.8, .75], [.95, .9], [1, 1], [.92, 1.05], [.75, 1], [.68, .8], [0, .6]], '#ffc02e', { m: 'gold', n: 32 }); k.cyl(.7, .7, .06, '#58c4ff', { p: [0, .78, 0], m: 'gloss', n: 28 }); k.add(sweep(curve([[-.5, .9, -.62], [-.7, 1.6, -.85], [0, 1.95, -.95], [.7, 1.6, -.85], [.5, .9, -.62]], 20), Array(21).fill(.13), 10), '#ffc02e', { m: 'gold' }); for (const s of [-1, 1]) { k.sph(.13, '#fff', { p: [s * .25, .52, .8], s: [.9, 1.1, .5], m: 'gloss' }); k.sph(.07, '#2a1206', { p: [s * .24, .52, .86], m: 'gloss', s: [1, 1.1, .5] }); } k.add(sweep(curve([[-.2, .3, .8], [0, .22, .85], [.2, .3, .8]], 8), [.01, .03, .04, .04, .04, .04, .04, .03, .01], 7), '#6b1f10'); k.blob(0, 0, 1.6); }); g.add(glowSprite('#ffd46b', 4, .4)); return g;
}
export function sootling(c = '#3a3246', big = 1) { // suie ronchonne
  const g = new THREE.Group(), b = grp(g); g.scale.setScalar(big);
  kit(b, k => { k.sph(.45, c, { p: [0, .5, 0], c2: '#5a5070' }); for (let i = 0; i < 26; i++) { const a = i * 2.4, e = (i % 7 - 2.6) * .32; k.cone(.1, .3, i % 3 ? c : '#5a5070', { p: [Math.sin(a) * Math.cos(e) * .47, .5 + Math.sin(e) * .47, Math.cos(a) * Math.cos(e) * .47], r: [Math.cos(a) * 1.57 * Math.cos(e), 0, -Math.sin(a) * 1.57 * Math.cos(e)], n: 5 }); } for (const s of [-1, 1]) { k.sph(.15, '#fff', { p: [s * .17, .6, .4], s: [1, 1.1, .5], m: 'gloss' }); k.sph(.07, '#1a1020', { p: [s * .14, .58, .475], m: 'gloss' }); k.box(.22, .06, .06, '#1a1020', { p: [s * .17, .77, .42], r: [0, 0, s * .45] }); k.sph(.12, '#ff8b3d', { p: [s * .2, .06, .1], s: [1, .6, 1.4] }); } k.sph(.12, '#ff5a5f', { p: [0, .33, .44], s: [1.4, .6, .4] }); k.box(.06, .06, .03, '#fff', { p: [.05, .37, .5], b: .01 }); });
  g.b = b; g.upd = t => { b.position.y = Math.abs(Math.sin(t * 7)) * .14; b.rotation.z = Math.sin(t * 9) * .08; }; return g;
}
export function sheep(c = '#fff') { const g = new THREE.Group(), b = grp(g); kit(b, k => { for (let i = 0; i < 16; i++) { const a = i * 2.4, y = (i % 5) * .2; k.sph(.32, c, { p: [Math.sin(a) * .42, .75 + y * .8, Math.cos(a) * .55] }); } k.sph(.3, '#4a3b52', { p: [0, 1.15, .85], s: [.85, 1.05, 1] }); k.sph(.22, c, { p: [0, 1.45, .78] }); for (const s of [-1, 1]) { k.sph(.12, '#4a3b52', { p: [s * .32, 1.2, .75], s: [1.5, .6, .6], r: [0, 0, -s * .4] }); k.sph(.08, '#fff', { p: [s * .12, 1.22, 1.1], m: 'gloss' }); k.sph(.042, '#1a1020', { p: [s * .115, 1.22, 1.165], m: 'gloss' }); for (const z of [-.3, .4]) k.cyl(.07, .07, .4, '#4a3b52', { p: [s * .25, .25, z] }); k.sph(.2, '#fff', { p: [s * .75, 1.2, -.05], s: [1.6, .35, 1], r: [0, 0, s * .4] }); } }); g.b = b; g.upd = t => { b.position.y = Math.sin(t * 2.2) * .12; b.rotation.z = Math.sin(t * 1.7) * .05; }; g.h = 1.9; return g; }
export function sledModel() { const g = new THREE.Group(); kit(g, k => { for (let i = 0; i < 4; i++) k.box(.24, .09, 1.7, i % 2 ? '#c98b4a' : '#b5733a', { p: [-.39 + i * .26, .34, 0], b: .03 }); for (const s of [-1, 1]) { k.tube([[s * .42, .1, -.95], [s * .42, .08, 0], [s * .42, .1, .8], [s * .42, .35, 1.12], [s * .42, .55, .95]], .055, .05, '#e0263c', { m: 'gloss', k: 16 }); for (const z of [-.5, .4]) k.box(.08, .26, .1, '#e0263c', { p: [s * .42, .2, z] }); } k.cyl(.045, .045, .95, '#e0263c', { p: [0, .55, .95], r: [0, 0, 1.57], m: 'gloss' }); }); return g; }
export function crystal(k, x, z, h, c, ry = 0) { k.at(x, 0, z, ry, q => { const geo = new THREE.CylinderGeometry(.02, .3, 1, 6, 1); const lt = mixc(c, '#ffffff', .45); const s = (X, Z, H, R, tx, tz) => { q.add(new THREE.CylinderGeometry(R * .85, R, H, 6), c, { p: [X, H / 2, Z], r: [tz, 0, tx], m: 'gem', c2: lt }); q.add(new THREE.ConeGeometry(R * .85, R * 1.4, 6), lt, { p: [X - Math.sin(tx) * (H * .5 + R * .6), H / 2 + Math.cos(tx) * (H / 2 + R * .65), Z + Math.sin(tz) * (H * .5 + R * .6)], r: [tz, 0, tx], m: 'gem' }); }; s(0, 0, h, h * .17, 0, 0); s(h * .2, .05, h * .6, h * .12, -.35, .1); s(-h * .19, .1, h * .5, h * .11, .4, .15); q.blob(0, 0, h * .55); }); }
export function cloudK(k, x, y, z, r, c = '#fff', c2) { const n = Math.max(7, r * 5 | 0); k.sph(r, c, { p: [x, y - .34 * Math.min(1, r), z], s: [1, .34 / r * Math.min(1, r) + .02, 1], n: 20, c2 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + x, q = r * rnd(.26, .4); k.sph(q, c, { p: [x + Math.cos(a) * r * .9, y - .25 - q * .55, z + Math.sin(a) * r * .9], s: [1, .8, 1], n: 11, c2 }); } }
export function house(k, o = {}) { // petite maison du village, façade vers +z
  const { w = 3.4, d = 3, h = 2.4, wall = '#ffe3c0', roof = '#c9293f', door = '#2f7bea', chim = 1, lit = 1 } = o;
  k.box(w, h, d, wall, { p: [0, h / 2, 0], b: .1 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(.2, h, .2, '#8a5432', { p: [x * w / 2, h / 2, z * d / 2] }); k.box(w + .1, .2, d + .1, '#8a5432', { p: [0, h, 0] }); k.box(w + .14, .3, d + .14, '#9a93a8', { p: [0, .15, 0] });
  const A = .72, L = w * .5 / Math.cos(A) + .4; for (const s of [-1, 1]) { k.box(L, .2, d + .7, roof, { p: [s * w * .27, h + w * .235, 0], r: [0, 0, -s * A], b: .07, c2: shade(roof, .06) }); k.box(L * .82, .2, d + .62, '#fff', { p: [s * w * .235, h + w * .3 + .1, 0], r: [0, 0, -s * A], b: .09 }); }
  k.add(new THREE.CylinderGeometry(w * .5, w * .5, d - .1, 3, 1), wall, { p: [0, h + w * .13, 0], r: [1.57, 0, 0], s: [1.02, 1, .85] });
  k.box(.85, 1.45, .14, door, { p: [0, .85, d / 2 + .03], b: .06, m: 'gloss' }); k.sph(.06, '#ffd23f', { p: [.26, .82, d / 2 + .13], m: 'gold' }); k.tor(.2, .07, '#2f9159', { p: [0, 1.2, d / 2 + .13], n: 14 }); k.box(1.2, .12, .5, '#fff', { p: [0, 1.72, d / 2 + .2], b: .05 }); k.box(1.1, .12, .5, '#b9b2c8', { p: [0, .06, d / 2 + .3] });
  for (const s of [-1, 1]) { k.box(.62, .72, .08, lit ? '#ffd46b' : '#33406a', { p: [s * w * .33, 1.3, d / 2 + .02], b: .03, m: lit ? 'glow' : 'gloss' }); for (const a of [[.72, .08, 0, .38], [.72, .08, 0, -.38], [.08, .76, .34, 0], [.08, .76, -.34, 0], [.05, .7, 0, 0], [.6, .05, 0, 0]]) k.box(a[0], a[1], .12, '#fff', { p: [s * w * .33 + a[2], 1.3 + a[3], d / 2 + .05], b: .02, q: 1 }); k.box(.8, .1, .24, '#fff', { p: [s * w * .33, .9, d / 2 + .12], b: .04 }); }
  for (let i = 0; i < chim; i++) { const x = chim === 1 ? w * .26 : (i ? .27 : -.27) * w; k.box(.5, 1.3, .5, '#b5563f', { p: [x, h + w * .3 + .25, -d * .15] }); k.box(.62, .16, .62, '#fff', { p: [x, h + w * .3 + .95, -d * .15], b: .06 }); }
  k.blob(0, .1, w * .8, d * .85);
}
export function lampPost(k, x, z) { k.cyl(.07, .1, 2.6, '#2b2f3e', { p: [x, 1.3, z] }); k.cyl(.2, .24, .2, '#2b2f3e', { p: [x, .1, z] }); k.box(.34, .44, .34, '#ffd46b', { p: [x, 2.8, z], m: 'glow', b: .05 }); k.cone(.34, .26, '#2b2f3e', { p: [x, 3.15, z], n: 4, r: [0, .785, 0] }); k.sph(.2, '#fff', { p: [x, 3.25, z], s: [1.2, .5, 1.2] }); k.blob(x, z, .5); }
export function snowRock(k, x, z, r, h, c = '#7f8db0') { k.sph(r, c, { p: [x, h * .35, z], s: [1, h / r * .62, .95], n: 9, c2: shade(c, .08) }); k.sph(r * .86, '#fff', { p: [x, h * .74, z], s: [1, h / r * .27, .95], n: 11 }); k.blob(x, z, r * 1.35); }
export function mountain(k, x, z, r, h, c = '#6d86bd') { k.cone(r, h, c, { p: [x, h / 2 - .5, z], n: 7, r: [0, x, 0], c2: '#9db3df' }); k.cone(r * .46, h * .46, '#fff', { p: [x, h * .77 - .45, z], n: 7, r: [0, x, 0] }); }
export function rocketK(k, c = '#ff4d57') { k.lathe([[0, .5], [.8, .5], [1.15, 1.4], [1.1, 3], [.7, 4.3], [0, 5.1]], '#f4f7fb', { m: 'gloss', n: 28 }); k.lathe([[.84, 3.75], [.7, 4.3], [.02, 5.2]], c, { m: 'gloss', n: 28 }); k.tor(.42, .1, '#ffc02e', { p: [0, 3, 1.02], m: 'gold' }); k.sph(.38, '#58c4ff', { p: [0, 3, .95], s: [1, 1, .35], m: 'gloss' }); for (let i = 0; i < 4; i++) k.at(0, 0, 0, i / 4 * 6.283 + .785, q => q.sph(.7, c, { p: [0, .95, 1.2], s: [.22, 1.35, .75], m: 'gloss' })); k.cyl(.6, .45, .5, '#54627a', { p: [0, .35, 0] }); k.tor(1.13, .08, c, { p: [0, 1.7, 0], r: [1.57, 0, 0], m: 'gloss', n: 30 }); }
export { shade, mixc, starShape };
