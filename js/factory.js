// Une zone jouable : la carte, le style, la caméra, les blocs affichés autour du joueur.
import { THREE, scene, camera, P, G, In, L as curL, start, setEnv, U, V3, clamp, lerp } from './engine.js';
import { World, S, beltMat } from './map.js';
import { glowSprite, puff, at } from './engine.js';
import { MAPS } from './zones.js';
import { STYLES, horizon } from './decor.js';
const coneG = new THREE.CylinderGeometry(.25, 1.9, 3.3, 18, 1, true), cm = {}, coneM = c => cm[c] ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying float h; varying float r; void main(){ h=uv.y; vec3 n=normalize(normalMatrix*normal); r=abs(n.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; varying float h,r; void main(){ gl_FragColor=vec4(pow(c,vec3(.4545)),h*h*r*r*.3); }' });
export let W = null; // la carte en cours
export function loadZone(n, hero, save, fill) { // n : 0 à 6
  const st = STYLES[n]; st.mats(); const w = W = new World(MAPS[n], st, n + 1); w.n = n; U.wet.value = st.wet || 0; w.autoLights();
  const sp = w.poi.A[0], def = { env: st.env, spawn: [sp.x, 0, sp.z], th: null, build(L) {
    L.w = w; L.st = st; L.g.add(w.g); L.back3 = horizon(st); L.g.add(L.back3); w.collide(); w.scatter(); L.solids.push(...w.solids); L.floor = (x, z) => w.floorY(x, z); L.belt = (x, z) => P.pos.y < .3 ? w.belt(x, z) : null; L.hazard = () => -.75; L.noFall = hero.look.style === 'fire'; L.foes = []; const lamps = []; L.cull = () => { w.cull(P.pos.x, P.pos.z); L.ents?.forEach(e => { const v = !e.gone && Math.abs(e.x - P.pos.x) < 40 && P.pos.z - e.z < 56 && e.z - P.pos.z < 22; if (e.g.visible !== v) e.g.visible = v; }); };
    for (const c of w.poi.L || []) { const g = new THREE.Group(), col = st.lampL[(c.i + c.j) % st.lampL.length], h = 3.3; for (const s of [-1, 1]) { const q = glowSprite(col, 2.6, .55); q.position.set(s * .95, h, 0); g.add(q); const m = new THREE.Mesh(coneG, coneM(col)); m.position.set(s * .95, h / 2, 0); g.add(m); } g.position.set(c.x, 0, c.z); L.g.add(g); lamps.push({ x: c.x, z: c.z, g }); }
    const vents = []; for (let j = 0; j < w.H; j++) for (let i = 0; i < w.W; i++) if (w.at(i, j) === '.' && (i * 13 + j * 7) % 23 === 0) vents.push([w.cx(i), w.cz(j)]); const glu = []; for (let j = 0; j < w.H; j++) for (let i = 0; i < w.W; i++) if (w.at(i, j) === '~') glu.push([w.cx(i), w.cz(j)]);
    L.upd.push((dt, t) => { beltMat.uniforms.uvo.value.y = -(t * .62) % 1; for (const l of lamps) l.g.visible = Math.abs(l.x - P.pos.x) < 34 && P.pos.z - l.z < 48 && l.z - P.pos.z < 16; const near = (a, k) => { if (!a.length || Math.random() > dt * k) return null; for (let n = 0; n < 12; n++) { const q = a[Math.random() * a.length | 0]; if (Math.abs(q[0] - P.pos.x) < 16 && P.pos.z - q[1] < 30 && q[1] - P.pos.z < 6) return q; } }; let q = near(vents, 3); if (q) { puff(at(q[0], .2, q[1]), 2, st.steam || '#ffffff', .5, 1.5); const f = puff.last(); f.v.y = 3.4; f.d = f.l = 1; } q = near(glu, 7); if (q) puff(at(q[0] + (Math.random() - .5) * 4, -.3, q[1] + (Math.random() - .5) * 4), 1, st.glu[2], .4, 1); });
    fill?.(L, w); w.bake(st.amb || 0); w.plan(); L.upd.push(() => { L.wk = (L.wk || 0) + 1; if (L.wk % 4 === 0) w.work(P.pos.x, P.pos.z); });
  } };
  const L = start(def, hero, save); L.cull(); return L;
}
export function unloadZone() { W?.dispose(); W = null; }
export { S, MAPS, STYLES };
