// Moteur graphique maison : une seule matière pour tout le jeu, ombres, ciel, mers, herbe, halo lumineux, qualité automatique.
import * as THREE from 'three';
const C = c => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Les matières fournies par three.js écrivent elles-mêmes en sRGB : le rendu est identique à l'écran ou dans une image intermédiaire.
THREE.ShaderChunk.colorspace_fragment = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';

export const DARK = { c: { value: V() }, r: { value: 0 }, k: { value: 0 } };
// Bruit doux répétable (r : nuages, g : cellules, b : grain fin)
export const noiseTex = (() => {
  const N = 256, d = new Uint8Array(N * N * 4), rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const grid = n => Array.from({ length: n * n }, rnd), sm = t => t * t * (3 - 2 * t), G = [4, 8, 16, 32, 64].map(n => [n, grid(n)]);
  const vn = ([n, g], u, v) => { const x = u * n, y = v * n, i = x | 0, j = y | 0, a = sm(x - i), b = sm(y - j), q = (p, r) => g[(r % n) * n + p % n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  const pts = Array.from({ length: 36 }, (_, i) => [(i % 6 + .15 + rnd() * .7) / 6, ((i / 6 | 0) + .15 + rnd() * .7) / 6]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4; let f = 0, a = .5; for (const g of G) { f += vn(g, u, v) * a; a *= .5; } let d1 = 9, d2 = 9; for (const p of pts) { let dx = Math.abs(u - p[0]), dy = Math.abs(v - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const q = Math.hypot(dx, dy); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; } d[i] = Math.min(255, Math.max(0, (f - .18) / .62 * 255)); d[i + 1] = Math.min(255, (d2 - d1) * 6 * 255); d[i + 2] = rnd() * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();

export const U = { // lf : champ de lumière de la carte (toutes les lampes, avec les ombres des murs)
  sunD: { value: V(-.5, .78, .38).normalize() }, sunC: { value: C('#fff') }, skyC: { value: C('#fff') }, grdC: { value: C('#fff') }, rimC: { value: C('#fff') },
  a: { value: C('#fff') }, b: { value: C('#fff') }, c: { value: C('#fff') }, fogN: { value: 26 }, fogF: { value: 80 }, sdA: { value: V(-.35, .2, -1).normalize() }, glo: { value: C('#fff') },
  t: { value: 0 }, sm: { value: null }, sM: { value: new THREE.Matrix4() }, shA: { value: 1 }, sTx: { value: 1 / 1536 }, hero: { value: V() }, noi: { value: noiseTex }, dkC: DARK.c, dkR: DARK.r, dkK: DARK.k, lampP: { value: V(0, -99, 0) }, lampC: { value: C('#000') }, lf: { value: new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1) }, lfB: { value: new THREE.Vector4(0,0,0,0) }, lfK: { value: 1 }, wet: { value: 0 },
};
const SKY = `
uniform vec3 a, b, c, sdA, glo; 
vec3 skyAt(vec3 n){ float y=n.y; vec3 k=mix(b,a,smoothstep(-.02,.4,y)); k=mix(c,k,smoothstep(-.22,.02,y)); float s=max(0.,dot(n,sdA)); return k+glo*(pow(s,5.)*.22+pow(s,40.)*.3); }`;
const OUT = `
vec3 tone(vec3 x){ x*=.98; float p=max(x.r,max(x.g,x.b)); float s=.74; if(p>s){ float q=1.-(1.-s)*(1.-s)/(p+1.-2.*s); x*=q/p; float g=1.-1./(.18*(p-q)+1.); x=mix(x,vec3(q),g); } return x; }
vec3 enc(vec3 x){ x=clamp(x,0.,1.); return mix(1.055*pow(x,vec3(.41666))-.055, x*12.92, vec3(lessThanEqual(x,vec3(.0031308)))); }`;
const DK = `uniform vec3 dkC; uniform float dkR, dkK, dkA, dkL;`;
const SHV = `uniform mat4 sM; varying vec3 vS;`;
const SHF = `uniform highp sampler2DShadow sm; uniform float sTx, shA; varying vec3 vS;
float shadow(){ vec3 p=vS; if(p.x<.01||p.x>.99||p.y<.01||p.y>.99||p.z>.999) return 1.; float s=0.;
#ifdef SOFT
  s=texture(sm,p+vec3(-.9,-.4,0.)*sTx)+texture(sm,p+vec3(.4,-.9,0.)*sTx)+texture(sm,p+vec3(.9,.4,0.)*sTx)+texture(sm,p+vec3(-.4,.9,0.)*sTx); s*=.25;
#else
  s=texture(sm,p);
#endif
  vec2 e=(1.-smoothstep(vec2(.42),vec2(.5),abs(p.xy-.5))); return mix(1.,s,shA*e.x*e.y); }`;

// ---------- la matière unique ----------
// attribut col : couleur sRGB ; mt : (brillance, métal, lumière propre, sensibilité au vent)
const VS = `
attribute vec4 col; attribute vec4 mt; uniform float t; uniform vec3 hero; uniform vec2 uvo; ${SHV}
varying vec3 vW, vN, vC; varying vec4 vM;
#ifdef MAP
  varying vec2 vU;
#endif
void main(){
  vec3 p=position; mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
    mm=modelMatrix*instanceMatrix;
  #endif
  vec4 w=mm*vec4(p,1.); vec3 n=normalize(mat3(mm)*normal);
  if(mt.w>0.){ float k=mt.w, q=sin(t*1.7+w.x*.35+w.z*.22)+.5*sin(t*3.1+w.x*.9+w.z*.7);
    w.x+=k*q*.2; w.z+=k*cos(t*1.3+w.x*.3)*.1;
    #ifdef GRASS
      float far=(1.-smoothstep(24.,36.,distance(w.xyz,cameraPosition))); w.y-=(1.-far)*.5*k; vec3 d=w.xyz-hero; float r=length(d.xz)+.001, f=(1.-smoothstep(.2,1.25,r))*step(abs(d.y),1.6)*k; w.xz+=d.xz/r*f*.55; w.y-=f*.22;
    #endif
  }
  vC=pow(col.rgb,vec3(2.2));
  #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
  #endif
  vW=w.xyz; vN=n; vM=mt; vS=(sM*vec4(w.xyz+n*.05,1.)).xyz;
  #ifdef MAP
    vU=uv+uvo;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FS = `
uniform sampler2D lf; uniform vec4 lfB; uniform float lfK,wet,fill; vec4 LF(vec2 p){ vec4 q=texture2D(lf,(p-lfB.xy)*lfB.zw); return vec4(q.rgb*q.rgb*4.,q.a); }
uniform vec3 sunD,sunC,skyC,grdC,rimC,tint,lampP,lampC; uniform float fogN,fogF,t,op,glowU,glossU; uniform sampler2D noi;
${SKY}${OUT}${DK}${SHF}
varying vec3 vW, vN, vC; varying vec4 vM;
#ifdef MAP
  varying vec2 vU; uniform sampler2D map;
#endif
void main(){
  #ifdef GRASS
    vec3 E0=vW-cameraPosition; float D0=length(E0); vec3 k0=vC*tint*(skyC*.8+grdC*.2+sunC*.82*shadow()); float f0=smoothstep(fogN,fogF,D0); f0*=(.35+.65*f0); k0=tone(mix(mix(k0,vC*1.3,vM.z),skyAt(E0/D0*vec3(1.,.55,1.)),f0));
    float d0=distance(vW.xz,dkC.xz), i0=dkK*(1.-smoothstep(dkR-1.,dkR,d0)), g0=dkK*exp(-abs(d0-dkR)*1.6); k0=mix(k0,vec3(.16,.05,.34)*(.4+vC.g)+vC*vM.z,i0)+vec3(.75,.25,1.)*g0; gl_FragColor=vec4(enc(k0),min(1.,vM.z*.6+g0)); return;
  #endif
  vec3 N=normalize(vN), E=cameraPosition-vW; float D=length(E); E/=D; vec3 alb=vC*tint;
  float gl=max(vM.x,glossU), me=vM.y, gw=max(vM.z,glowU);
  #ifdef MAP
    vec4 t4=texture2D(map,vU); vec3 tx=t4.rgb; float ta=t4.a*op;
    #ifdef DECAL
      if(ta<.02) discard; if(vM.z>0.) ta=max(ta,.0);
    #endif
    float mv=texture2D(noi,vW.xz*.021).r; alb*=tx*mix(.8,1.18,mv);
    #ifdef CRACK
      float ck=smoothstep(.45,.75,tx.r-tx.b*1.2)*step(.5,vM.w); gw=max(gw,ck*(.75+.25*sin(t*2.+vW.x+vW.z)));
    #endif
  #endif
  #ifdef FLOOR
    float wn=texture2D(noi,vW.xz*.03).r*.7+texture2D(noi,vW.xz*.11).r*.3, wk=wet*smoothstep(.5,.6,wn)*step(.9,N.y); alb*=1.-wk*.45; gl=mix(gl,1.,wk); N=normalize(N+vec3(texture2D(noi,vW.xz*.4+t*.03).r-.5,0.,texture2D(noi,vW.zx*.4-t*.03).r-.5)*wk*.12);
  #endif
  #ifdef DOUBLE
    
    #ifndef GRASS
      if(!gl_FrontFacing) N=-N;
    #endif
  #endif
  float ndl=dot(N,sunD), sh=shadow(), wrap=smoothstep(-.32,.85,ndl), lit=wrap*mix(1.,sh,smoothstep(-.1,.25,ndl)*.4+.6);
  float up=N.y*.5+.5; vec3 amb=mix(grdC,skyC,up*up*.6+up*.4);
  vec3 dif=amb+sunC*lit; 
  vec4 l0=LF(vW.xz+N.xz*1.1); float hh=1.-.5*smoothstep(1.5,8.,vW.y), ao=l0.a; ao=mix(1.,ao,1.-smoothstep(.2,3.,vW.y)); dif*=ao;
  dif+=l0.rgb*lfK*hh*(.62+.38*abs(N.y));
  dif=mix(dif,vec3(dot(dif,vec3(.36,.36,.28)))*1.12+.1,fill);
  float term=wrap*(1.-wrap)*4.; dif+=sunC*vec3(.3,.1,.03)*term*.42*(.4+.6*sh);           // peau et plastique : bord d'ombre chaud
  float nv=clamp(dot(N,E),0.,1.), fr=pow(1.-nv,4.);
  vec3 R=reflect(-E,N), sky=mix(grdC*.5,mix(b,a,smoothstep(.1,.8,R.y)),smoothstep(-.35,.25,R.y));
  vec3 H=normalize(sunD+E); float nh=max(0.,dot(N,H)), sp=pow(nh,mix(14.,190.,gl))*mix(.05,1.7,gl*gl)*lit;
  float soft=smoothstep(.72,.95,dot(R,normalize(vec3(-.25,.8,.55))))*gl*.34+smoothstep(.86,.97,dot(R,normalize(vec3(.8,.35,-.2))))*gl*.16; // boîtes à lumière
  vec3 colr=alb*dif*(1.-me*.72)+sky*(mix(.03,.85,fr)*mix(.08,.7,gl)+me*alb*1.1)+(sunC*sp+soft*skyC*1.3)*mix(vec3(1.),alb*1.6,me);
  vec3 l1=LF(vW.xz+R.xz*(1.2+vW.y*.5)).rgb; colr+=l1*lfK*hh*(gl*gl)*(.05+.5*fr+.35*me*alb)*.9;
  float rl=pow(1.-nv,2.6)*(.25+.75*smoothstep(-.4,.7,dot(N,vec3(.55,.5,-.67)))); colr+=rimC*rl*(alb*.75+.09)*.72;   // liseré à contre-jour
  if(lampC.r+lampC.g+lampC.b>0.){ vec3 l=lampP-vW; float q=length(l); colr+=alb*lampC*max(0.,dot(N,l/q)*.6+.4)/(1.+q*q*.12); }
  colr=mix(colr,alb*1.25+alb*alb*.4,gw);
  float dd=distance(vW.xz,dkC.xz), di=dkK*dkA*(1.-smoothstep(dkR-1.,dkR,dd));
  float f=smoothstep(fogN,fogF,D); f*=(.35+.65*f)*(1.-gw*.4); colr=mix(colr,skyAt(normalize(vW-cameraPosition)*vec3(1.,.55,1.)),f);
  colr=mix(tone(colr),min(alb*1.08+.02,1.),gw*(1.-f)); float al=gw*.62+sp*.35*gl;
  vec3 dk=vec3(.006,.002,.016)+vec3(.5,.16,1.)*pow(1.-nv,2.4)*.75+alb*gw*.9; dk=mix(dk,alb*(.34+.4*wrap)+vec3(1.,.35,.95)*pow(1.-nv,1.7)*1.15+alb*gw*.9,dkL); colr=mix(colr,dk,di); float ring=dkK*dkA*exp(-abs(dd-dkR)*1.6); colr+=vec3(.75,.25,1.)*ring; al=max(al,max(ring,di*pow(1.-nv,3.)*.7));
  #ifdef TRANSP
    al=op*(.55+fr*1.3+sp+soft);
  #endif
  #ifdef DECAL
    al=ta;
  #endif
  gl_FragColor=vec4(enc(colr),min(al,1.));
}`;
const ALL = [];
export const quality = { soft: true };
export function uber(o = {}) {
  const u = { ...U, tint: { value: C(o.color || '#fff') }, op: { value: o.opacity ?? 1 }, glowU: { value: o.glow || 0 }, glossU: { value: o.gloss || 0 }, dkA: { value: o.hero ? 0 : 1 }, dkL: { value: o.foe ? 1 : 0 }, map: { value: o.map || null }, uvo: { value: new THREE.Vector2() }, fill: { value: o.fill ?? (o.hero ? .5 : o.foe ? .45 : 0) } };
  if (o.glowC) u.tint.value.multiplyScalar(o.glowC);
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines: { ...(o.map ? { MAP: 1 } : 0), ...(o.crack ? { CRACK: 1 } : 0), ...(o.grass ? { GRASS: 1 } : 0), ...(o.transparent ? { TRANSP: 1 } : 0), ...(o.double ? { DOUBLE: 1 } : 0), ...(o.floor ? { FLOOR: 1 } : 0), ...(o.decal ? { DECAL: 1 } : 0), SOFT: 1 }, transparent: !!(o.transparent || o.decal), depthWrite: o.depthWrite ?? !(o.transparent || o.decal), ...(o.decal ? { polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : 0), side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  m.defaultAttributeValues = { col: [1, 1, 1, 1], mt: [0, 0, 0, 0], uv: [0, 0], normal: [0, 1, 0] }; m.color = u.tint.value; ALL.push(m); return m;
}
export function setSoft(v) { for (const m of ALL) { if (!!m.defines.SOFT === v) continue; if (v) m.defines.SOFT = 1; else delete m.defines.SOFT; m.needsUpdate = true; } }

// ---------- ombres ----------
export const CAST = 1; // calque des objets qui projettent une ombre
export class Shadows {
  constructor(n) { this.cam = new THREE.OrthographicCamera(-15, 15, 17, -17, 1, 70); this.cam.layers.set(CAST); this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main(){ mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=m*instanceMatrix;\n#endif\ngl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 2 }); this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); this.set(n); }
  set(n) { this.rt?.dispose(); this.n = n; const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.magFilter = d.minFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, generateMipmaps: false }); U.sm.value = d; U.sTx.value = 1 / n; }
  render(r, scene, f) { // suit le joueur, par pas entiers pour éviter le scintillement
    const c = this.cam, s = U.sunD.value; c.position.set(0, 0, 0); c.up.set(0, 0, -1); c.lookAt(-s.x, -s.y, -s.z); c.updateMatrixWorld(); const i = c.matrixWorld.clone().invert(), p = f.clone().applyMatrix4(i), k = 34 / this.n; p.x = Math.round(p.x / k) * k; p.y = Math.round(p.y / k) * k; p.applyMatrix4(c.matrixWorld); c.position.copy(p).addScaledVector(s, 34); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.sM.value.multiplyMatrices(this.bias, c.projectionMatrix).multiply(c.matrixWorldInverse); const o = scene.overrideMaterial, bg = scene.background, sm = U.sm.value; scene.overrideMaterial = this.mat; U.sm.value = null; r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(scene, c); scene.overrideMaterial = o; U.sm.value = sm; r.setRenderTarget(null);
  }
}

// ---------- ciel ----------
export function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, stars: { value: 1 }, aur: { value: 0 }, cl: { value: 0 }, clC: { value: C('#fff') }, clS: { value: C('#fff') }, disk: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
    fragmentShader: `${SKY}${OUT} uniform float stars,aur,t,dkK,cl,disk; uniform vec3 clC,clS; uniform sampler2D noi; varying vec3 d;
      float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ vec3 n=normalize(d); float y=n.y; vec3 k=skyAt(n); float al=0.;
        if(disk>0.){ float s=dot(n,sdA); float q=smoothstep(.9955,.9968,s); k=mix(k,glo*1.6+.35,q*disk); al+=q*.55*disk; }
        if(cl>0.&&y>-.02){ vec2 u=n.xz/(y+.34)*.2+vec2(t*.002,0.); float w=texture2D(noi,u).r*.55+texture2D(noi,u*2.7+.3).r*.29+texture2D(noi,u*6.1-vec2(t*.003,0.)).r*.16; vec2 v=u+vec2(-.012,.02); float lt=texture2D(noi,v).r*.55+texture2D(noi,v*2.7+.3).r*.29+texture2D(noi,v*6.1-vec2(t*.003,0.)).r*.16; float th=.66-cl*.24, e=smoothstep(th,th+.055,w)*smoothstep(-.02,.08,y); k=mix(k,mix(clS,clC,clamp(.45+(w-lt)*6.+(w-th)*1.2,0.,1.)),e*.95); }
        if(stars>0.){ vec3 q=n*70.; vec3 i=floor(q); float r=h(i); vec3 f=fract(q)-.5; float s=(1.-smoothstep(.0,.34,length(f)))*step(.984,r)*(.6+.4*sin(t*2.+r*900.)); k+=s*stars*smoothstep(-.1,.15,y); al+=s*.7; }
        if(aur>0.){ float w=sin(n.x*7.+t*.25+sin(n.x*13.-t*.2)*.6)*.09+.3; float g=exp(-pow((y-w)*9.,2.))+.6*exp(-pow((y-w-.16-sin(n.x*5.+t*.2)*.05)*8.,2.)); k+=aur*g*mix(vec3(.1,.9,.55),vec3(.6,.3,1.),smoothstep(.25,.6,y))*(.65+.35*sin(n.x*40.+t)); }
        k=tone(k); k=mix(k,vec3(.02,.0,.05)+k*.06,dkK); gl_FragColor=vec4(enc(k),min(1.,al)); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 24), m); o.frustumCulled = false; o.renderOrder = 1.6; o.u = m.uniforms; return o;
}

// ---------- la mer sous les îles : eau, lave, abysses, sable, brume, néons, nuages, béton ----------
const SEA = {
  water: `vec2 q=vW.xz*.045; float n1=texture2D(noi,q+vec2(t*.012,t*.008)).r, n2=texture2D(noi,q*2.3-vec2(t*.016,-t*.01)).r; vec2 w=vec2(n1-.5,n2-.5);
    float ca=texture2D(noi,vW.xz*.075+w*.22+vec2(0.,t*.012)).g, cb=texture2D(noi,vW.xz*.05-w*.2-vec2(t*.01,0.)).g; float li=(1.-smoothstep(.0,.2,ca))*.65+(1.-smoothstep(.0,.16,cb))*.5;
    k=mix(c1,c2,smoothstep(.25,.8,n1*.6+n2*.4)); k+=c3*li*.5; N=normalize(vec3(w.x*.7,1.,w.y*.7)); float sp=pow(max(0.,dot(reflect(-E,N),sdA)),220.); k+=(glo+.3)*sp*2.2; al=sp*.9+li*.04; fre=.75;`,
  lava: `vec2 q=vW.xz*.05; float n=texture2D(noi,q+vec2(t*.006,-t*.012)).r; float a1=texture2D(noi,q*1.1+n*.18+vec2(-t*.005,t*.007)).g, a2=texture2D(noi,q*2.6-n*.12).g; float hot=(1.-smoothstep(.02,.34,a1))*.9+(1.-smoothstep(.0,.22,a2))*.4+smoothstep(.55,.9,n)*.5; hot*=.85+.15*sin(t*1.5+n*20.);
    k=mix(c1,c2,smoothstep(.1,.55,hot)); k=mix(k,c3,smoothstep(.55,1.15,hot)); al=smoothstep(.25,.9,hot)*.8; fre=0.;`,
  abyss: `vec2 q=vW.xz*.03; float n=texture2D(noi,q).r, ca=texture2D(noi,vW.xz*.06+n*.2+vec2(t*.01,t*.013)).g; k=mix(c1,c2,smoothstep(.2,.85,n)); k+=c3*(1.-smoothstep(.0,.2,ca))*.55; al=0.; fre=0.;`,
  sand: `vec2 q=vW.xz*.02; float n=texture2D(noi,q).r, n2=texture2D(noi,q*3.).r; float r=sin((vW.z+n*26.+vW.x*.25)*1.1)*.5+.5; k=mix(c1,c2,n*.75+n2*.25); k*=.86+.2*r*(1.-smoothstep(20.,90.,D)); k+=c3*smoothstep(.93,1.,texture2D(noi,vW.xz*.7).b)*.25; al=0.; fre=0.;`,
  mist: `vec2 q=vW.xz*.022; float n=texture2D(noi,q+vec2(t*.008,t*.004)).r, m=texture2D(noi,q*2.4-vec2(t*.012,-t*.006)).r; float v=n*.6+m*.4; k=mix(c1,c2,smoothstep(.2,.8,v)); k=mix(k,c3,smoothstep(.6,1.1,v)*.8); al=smoothstep(.55,1.,v)*.25; fre=0.;`,
  neon: `vec2 g=vW.xz*.22; vec2 q=abs(fract(g)-.5); float l=smoothstep(.47,.5,max(q.x,q.y)), l2=smoothstep(.38,.5,max(q.x,q.y)); vec2 id=floor(g); float r=fract(sin(dot(id,vec2(12.98,78.2)))*4375.5); float pu=smoothstep(.75,1.,sin(id.x*.8+t*2.2+r*2.)); k=c1+c2*l2*.35+c3*l*(.5+pu)+c2*step(.86,r)*(.35+.35*sin(t*2.+r*40.)); al=l*(.3+pu*.5)+step(.86,r)*.3; fre=.3;`,
  cloud: `vec2 q=vW.xz*.016; float n=texture2D(noi,q+vec2(t*.003,0.)).r, m=texture2D(noi,q*2.7-vec2(t*.005,0.)).r; float v=n*.65+m*.35, v2=texture2D(noi,q+vec2(t*.003-.012,.012)).r*.65+m*.35; k=mix(c1,c2,smoothstep(.25,.62,v)); k=mix(k,c3,clamp(.45+(v-v2)*5.,0.,1.)*smoothstep(.3,.7,v)); al=0.; fre=0.;`,
};
export function sea(kind, cols) {
  const m = new THREE.ShaderMaterial({ depthWrite: true, uniforms: { ...U, c1: { value: C(cols[0]) }, c2: { value: C(cols[1]) }, c3: { value: C(cols[2]) } },
    vertexShader: `${SHV} varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vS=(sM*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 c1,c2,c3; uniform float t,fogN,fogF; uniform sampler2D noi; ${SKY}${OUT}uniform vec3 dkC; uniform float dkR,dkK; ${SHF} varying vec3 vW;
      void main(){ vec3 E=cameraPosition-vW; float D=length(E); E/=D; vec3 k,N=vec3(0.,1.,0.); float al=0.,fre=0.; ${SEA[kind]}
        k*=mix(.72,1.,shadow()); float f0=pow(1.-max(0.,dot(N,E)),4.)*fre; k=mix(k,skyAt(reflect(-E,N)),f0);
        float f=smoothstep(fogN*1.15,fogF*1.35,D); k=mix(k,skyAt(normalize(vec3(-E.x,max(-E.y,0.)*.4,-E.z))),f*f); k=tone(k);
        float dd=distance(vW.xz,dkC.xz), di=dkK*(1.-smoothstep(dkR-1.,dkR,dd)); k=mix(k,vec3(.006,.002,.016),di)+vec3(.75,.25,1.)*dkK*exp(-abs(dd-dkR)*1.6); gl_FragColor=vec4(enc(k),al*(1.-f)*(1.-di)); }` });
  const o = new THREE.Mesh(new THREE.CircleGeometry(150, 40), m); o.rotation.x = -Math.PI / 2; o.frustumCulled = false; o.renderOrder = 1.5; return o;
}

// ---------- la glu rose ----------
export function gluSea(size, sdf, box, cols) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, sdf: { value: sdf }, c1: { value: C(cols[0]) }, c2: { value: C(cols[1]) }, c3: { value: C(cols[2]) } },
    vertexShader: `${SHV} varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vS=(sM*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D lf,sdf,noi; uniform vec4 lfB; uniform vec3 c1,c2,c3,sunC,skyC; uniform float t,fogN,fogF,lfK; ${SKY}${OUT}uniform vec3 dkC; uniform float dkR,dkK; ${SHF} varying vec3 vW;
      float H(vec2 p){ float a=texture2D(noi,p*.035+vec2(t*.010,t*.006)).r, b=texture2D(noi,p*.09-vec2(t*.013,-t*.017)+a*.12).r; vec2 g=p*.55, i=floor(g), f=fract(g)-.5; float r=fract(sin(dot(i,vec2(12.98,78.2)))*4375.5), ph=fract(t*(.12+r*.14)+r*7.); vec2 o=vec2(r-.5,fract(r*17.)-.5)*.5; float d=length(f-o), bu=step(.45,r)*(1.-smoothstep(.0,.30*ph,d))*(1.-smoothstep(.86,.98,ph)); return a*.9+b*.5+bu*.5; }
      void main(){ vec3 E=cameraPosition-vW; float D=length(E); E/=D; vec2 uv=(vW.xz-lfB.xy)*lfB.zw; float d=texture2D(sdf,uv).r; if(d<.004) discard; float e=.12, h=H(vW.xz), hx=H(vW.xz+vec2(e,0.)), hz=H(vW.xz+vec2(0.,e)); vec3 N=normalize(vec3((h-hx)*2.6,1.,(h-hz)*2.6));
        vec4 q=texture2D(lf,uv); vec3 L=q.rgb*q.rgb*4.*lfK; float nv=max(0.,dot(N,E)), fr=pow(1.-nv,4.); vec3 R=reflect(-E,N); vec3 k=mix(c1,c2,smoothstep(.45,1.15,h)); k*=.72+L*.6+skyC*.35; k+=mix(b,a,smoothstep(0.,.7,R.y))*(.05+.42*fr)+L*fr*.5;
        float sp=smoothstep(.972,.99,dot(R,normalize(vec3(-.28,.55,-.8)))); k+=sp*vec3(1.,.75,.92)*.42; float fine=texture2D(noi,vW.xz*.5+vec2(t*.03,-t*.02)).g; float edge=(1.-smoothstep(.05,.17+.10*fine,d+(h-.7)*.06)); k+=c2*(1.-smoothstep(.0,.3,fine))*.16; k=mix(k,mix(c2,c3,.55),edge*.8); k*=mix(.55,1.,smoothstep(.0,.10,d))+edge*.3; k*=mix(.7,1.,shadow());
        float f=smoothstep(fogN,fogF,D); k=mix(k,skyAt(normalize(vW-cameraPosition)*vec3(1.,.55,1.)),f*(.35+.65*f)); k=tone(k); float dd=distance(vW.xz,dkC.xz), di=dkK*(1.-smoothstep(dkR-1.,dkR,dd)); k=mix(k,k*.12,di); gl_FragColor=vec4(enc(k),(edge*.45+sp*.7+.10)*(1.-f)); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), m); o.rotation.x = -Math.PI / 2; o.frustumCulled = false; o.renderOrder = 1.5; return o;
}

// ---------- image finale : halo, couleurs, vignette ----------
export class Post { // `on` faux : dessin direct à l'écran
  constructor(r) {
    this.r = r; this.on = true; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    const mk = (f, u, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D s; uniform vec2 px;\n' + f, depthTest: false, depthWrite: false, ...o }), S = () => ({ s: { value: null }, px: { value: new THREE.Vector2() } });
    this.first = mk('void main(){ vec4 o=vec4(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec4 c=texture2D(s,v+d*px); float l=max(c.r,max(c.g,c.b)); o+=vec4(c.rgb*c.rgb*c.a*smoothstep(.12,.6,l),1.); } gl_FragColor=o*.25; }', S());
    this.down = mk('void main(){ vec4 o=texture2D(s,v)*4.; o+=texture2D(s,v+px)+texture2D(s,v-px)+texture2D(s,v+vec2(px.x,-px.y))+texture2D(s,v-vec2(px.x,-px.y)); gl_FragColor=o/8.; }', S());
    this.up = mk('void main(){ vec4 o=texture2D(s,v+vec2(-px.x*2.,0.))+texture2D(s,v+vec2(px.x*2.,0.))+texture2D(s,v+vec2(0.,px.y*2.))+texture2D(s,v-vec2(0.,px.y*2.)); o+=2.*(texture2D(s,v+px)+texture2D(s,v-px)+texture2D(s,v+vec2(px.x,-px.y))+texture2D(s,v-vec2(px.x,-px.y))); gl_FragColor=o/12.; }', S(), { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.fin = mk(`uniform sampler2D bl; uniform vec3 gr; uniform float k,sat,t,vg; 
      float lu(vec3 q){ return dot(q,vec3(.3,.59,.11)); }
      vec3 aa(){ vec3 m=texture2D(s,v).rgb; float a=lu(texture2D(s,v-px).rgb), b=lu(texture2D(s,v+vec2(px.x,-px.y)).rgb), d=lu(texture2D(s,v+vec2(-px.x,px.y)).rgb), e=lu(texture2D(s,v+px).rgb), o=lu(m); float mn=min(o,min(min(a,b),min(d,e))), mx=max(o,max(max(a,b),max(d,e))); if(mx-mn<max(.03,mx*.1)) return m;
        vec2 r=vec2(-((a+b)-(d+e)),(a+d)-(b+e)); float q=max((a+b+d+e)*.03,.008); r=clamp(r/(min(abs(r.x),abs(r.y))+q),-8.,8.)*px*.85; vec3 A=.5*(texture2D(s,v+r*(1./3.-.5)).rgb+texture2D(s,v+r*(2./3.-.5)).rgb), B=A*.5+.25*(texture2D(s,v-r*.5).rgb+texture2D(s,v+r*.5).rgb); float l=lu(B); return l<mn||l>mx?A:B; }
      void main(){ vec3 c=aa(); vec3 b=texture2D(bl,v).rgb; b=sqrt(max(b,0.)); c=1.-(1.-c)*(1.-clamp(b*k,0.,.92)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.42); c*=gr; vec2 q=v-.5; c*=1.-vg*smoothstep(.25,.85,dot(q,q)*1.9); c+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.; gl_FragColor=vec4(c,1.); }`, { ...S(), bl: { value: null }, gr: { value: C('#fff') }, k: { value: .62 }, sat: { value: 1.12 }, t: { value: 0 }, vg: { value: .2 } });
    this.samples = 0;
  }
  size(w, h) { this.w = w; this.h = h; [this.rt, ...(this.b || [])].forEach(x => x?.dispose()); this.rt = null; if (!this.on) return; this.rt = new THREE.WebGLRenderTarget(w, h, { samples: this.samples, generateMipmaps: false }); this.b = [4, 8, 16, 32].map(d => new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), { depthBuffer: false, generateMipmaps: false })); }
  pass(m, s, to, px) { m.uniforms.s.value = s.texture; m.uniforms.px.value.set(px / s.width, px / s.height); this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; if (!this.on) { r.setRenderTarget(null); r.clear(true, true, true); r.render(scene, cam); return; }
    r.setRenderTarget(this.rt); r.clear(true, true, true); r.render(scene, cam); const b = this.b; this.pass(this.first, this.rt, b[0], 1); for (let i = 1; i < 4; i++) this.pass(this.down, b[i - 1], b[i], .5); for (let i = 3; i > 0; i--) this.pass(this.up, b[i], b[i - 1], .5);
    this.fin.uniforms.bl.value = b[0].texture; this.pass(this.fin, this.rt, null, 1);
  }
}
export { THREE };
