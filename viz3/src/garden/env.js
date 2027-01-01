// ---------- environment: sky, sun, ground, terrain, neighbours ----------
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { LATE } from '../core/late.js';
import { BASE, HQ0, OFFLINE, QS, R, rnd, rr, scene, V } from '../core/head.js';
import {
  ANISO,
  cellsOf,
  LM,
  markDirty,
  patchSV,
  pbrMat,
  texFileOf,
  TEXMAN,
  texUse,
  vegReady,
  whenLoaded,
} from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { phase } from '../core/geo.js';
import { DETAIL } from '../core/detail.js';
import { TEMPO } from '../grund/tempo/an.js';
import { BODENMALEN } from '../grund/tempo/boden_malen.js';
import { HOCH } from '../grund/tempo/hoch.js';
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from './stream_geo.js';
import { HEUTEFIX } from './heute_frueh.js';
import { RASENECHT } from './rasen_echt.js'; // garten-echt
import { BODENGLSL } from './boden_glsl.js'; // natur-boden
export const S0 = window.SITE;
// lage: a point of the garden's drawing (its further values kept) where it really lies; without ?lage=echt the point itself
const echt = q => (LAGE.an ? [...LAGE.nach(q[0], q[1]), ...q.slice(2)] : q);
// real surroundings (27_ratscher): with the geodata package the made-up far land, forest blobs, lake and village are only a fallback –
// they are hidden as soon as the real terrain is built (FAKEENV); the made-up far trees are not planted at all
export const GEO_REAL = !!window.GEOMAN && !QS.get('nogeo');
export const FAKEENV = [];
const fakeEnv = o => {
  if (GEO_REAL)
    o.traverse(c => {
      c.userData.noMerge = true;
    });
  FAKEENV.push(o);
  return o;
}; // kept separate (not merged), so it can be taken out again
// near ground: the orthophoto shows through outside the modelled site (zone of the garden and the neighbours, corridor of the field path and stream)
export const GEOGU = {
  uGeoTex: { value: null },
  uGeoOn: { value: 0 },
  uGeoAB: { value: new THREE.Vector2(1, 0) },
  uGeoBox: { value: new THREE.Vector3(0, 0, 1) },
  uGeoGain: { value: 1 },
  uGeoZone: { value: new THREE.Vector4(-50, 42, -52, 48) },
  uGeoPath: { value: new THREE.Vector4(0, 0, 0, 1) },
  uGeoMap: { value: 0 },
  uGeoFlat: { value: 0 },
  uGeoFlatK: { value: 1 },
  uGeoCurve: { value: 0 },
};
export function dirFromAz(az, el) {
  const a = (az * Math.PI) / 180,
    e = (el * Math.PI) / 180;
  return V(Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)).normalize();
}
export let sunDir = dirFromAz(248, 13);
// other modules replace the sun direction through setSunDir (an imported variable cannot be assigned)
export function setSunDir(d) {
  sunDir = d;
}
// sky with soft cumulus layer
export const skyU = {
  sunDir: { value: sunDir.clone() },
  zen: { value: new THREE.Color(0x6e93bf) },
  hor: { value: new THREE.Color(0xf1d6ae) },
  glow: { value: new THREE.Color(0xffc27a) },
  glowK: { value: 1.0 },
  cloudCol: { value: new THREE.Color(0xffffff) },
  cloudShade: { value: new THREE.Color(0x9aa3b2) },
  cloudK: { value: 0.55 },
};
export const skyMat = new THREE.ShaderMaterial({
  uniforms: skyU,
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `uniform vec3 sunDir,zen,hor,glow,cloudCol,cloudShade; uniform float glowK,cloudK; varying vec3 vP;
   float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
   float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y); }
   float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
   void main(){ vec3 d=normalize(vP); float h=max(d.y,0.0); vec3 c=mix(hor,zen,pow(h,0.5)); float s=max(dot(d,normalize(sunDir)),0.0);
     c+=glow*glowK*(pow(s,8.0)*0.45+pow(s,300.0)*1.6);
     if(d.y>0.01){ vec2 q=d.xz/(d.y+0.08)*1.6; float n=fbm(q+vec2(3.0,1.0)); float cl=smoothstep(0.52,0.78,n)*cloudK*smoothstep(0.01,0.12,d.y);
       float lit=0.55+0.45*smoothstep(0.4,0.8,fbm(q*1.3+normalize(sunDir).xz*0.3));
       vec3 cc=mix(cloudShade,cloudCol,lit) + glow*glowK*pow(s,4.0)*0.6; c=mix(c,cc,cl); }
     if(d.y<0.0) c=hor*0.9; gl_FragColor=vec4(c,1.0);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
});
export const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), skyMat);
sky.userData.noMerge = true;
sky.renderOrder = -10;
// feat/suhl (S1): the sphere stands around whichever camera draws it (only its place; the directions stay) – beyond 9 km from the garden
// the sky was a ball in a black void (Suhl), and it must not be culled as an object far away
sky.frustumCulled = false;
sky.onBeforeRender = (r, s, c) => sky.matrixWorld.copyPosition(c.matrixWorld);
scene.add(sky); // drawn first: the real land reaches beyond the sky sphere
// photographic sky (Poly Haven CC0, log-encoded upper hemisphere, see tools/mksky.py): replaces the painted sky as soon as its image is loaded;
// rotated so the bright sun region of the photo lies where the modelled sun stands
const SKYMAN = window.SKYMAN || {};
const photoSkyU = {
  tSky: { value: null },
  lo: { value: -5 },
  hi: { value: 3 },
  crop: { value: 0.56 },
  off: { value: 0 },
  gain: { value: 1 },
};
const photoSkyMat = new THREE.ShaderMaterial({
  uniforms: photoSkyU,
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tSky; uniform float lo, hi, crop, off, gain; varying vec3 vP;
   void main(){ vec3 d = normalize(vP); float u = fract(atan(d.z, d.x) * 0.15915494 + 0.5 - off); float th = acos(clamp(d.y, -1.0, 1.0));
     float v = 1.0 - min(th / (3.14159265 * crop), 1.0); vec3 c = texture2D(tSky, vec2(u, clamp(v, 0.003, 0.997))).rgb;
     gl_FragColor = vec4(exp2(lo + c * (hi - lo)) * gain, 1.0);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
});
const skyTex = {};
let skyWant = null;
function skyAlign(mode) {
  const h = SKYMAN[mode];
  if (!h) return;
  const phiS = Math.atan2(sunDir.z, sunDir.x);
  photoSkyU.off.value = phiS / (2 * Math.PI) + 0.5 - h.sun_u;
}
// a sky photo: the texture when it is there, else null (and it is fetched); the day-and-night blend (time/daynight.js) asks for two at a time
export function skyLoad(mode) {
  const h = SKYMAN[mode];
  if (!h) return null;
  const e = skyTex[mode];
  if (e === 'loading') return null;
  if (e) return e;
  skyTex[mode] = 'loading';
  new THREE.TextureLoader(LM).load(
    BASE + 'sky/' + h.files[HQ0 || OFFLINE ? 'hq' : 'lq'],
    t => {
      t.colorSpace = THREE.NoColorSpace;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.needsUpdate = true;
      skyTex[mode] = t;
      if (window.DN && LATE.DN.active) LATE.DN.update(true);
      else skyUse(mode, t);
      markDirty();
    },
    undefined,
    () => {
      delete skyTex[mode];
    }
  );
  return null;
}
function skyUse(mode, t) {
  if (skyWant !== mode || (window.DN && LATE.DN.active)) return;
  const h = SKYMAN[mode];
  photoSkyU.tSky.value = t;
  photoSkyU.lo.value = h.lo;
  photoSkyU.hi.value = h.hi;
  photoSkyU.crop.value = h.crop;
  photoSkyU.gain.value = h.gain ?? 1;
  skyAlign(mode);
  sky.material = photoSkyMat;
  const hz = h.horizon_linear;
  if (hz && scene.fog)
    scene.fog.color.setRGB(hz[0] * (h.fogK ?? 0.9), hz[1] * (h.fogK ?? 0.9), hz[2] * (h.fogK ?? 0.9));
  markDirty();
}
export function setSkyFor(mode) {
  skyWant = mode;
  const h = SKYMAN[mode];
  if (!h) {
    sky.material = skyMat;
    return;
  }
  const t = skyLoad(mode);
  if (t) skyUse(mode, t);
}
scene.fog = new THREE.Fog(0xe4dccd, 500, 7000);
export const sun = new THREE.DirectionalLight(0xffdcae, 3.2);
sun.castShadow = true;
const SHS = OFFLINE ? 4096 : HQ0 ? 4096 : 2048;
sun.shadow.mapSize.set(SHS, SHS);
{
  const sc = sun.shadow.camera;
  sc.left = -16;
  sc.right = 16;
  sc.top = 16;
  sc.bottom = -16;
  sc.near = 1;
  sc.far = 140;
}
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3;
scene.add(sun);
scene.add(sun.target);
export let sunHalf = 16;
export function placeSun(center) {
  const c = center || V(2, 2, 3),
    dist = 70 + Math.max(0, sunHalf - 16) * 1.6;
  sun.position.copy(c.clone().add(sunDir.clone().multiplyScalar(dist)));
  sun.target.position.copy(c);
  sun.target.updateMatrixWorld();
}
placeSun();
// the sun's shadow box (±16 m) follows the walker (workshop, stream); near the house and in the model view it stays on the house.
// The plan view from above widens it (half size `half`) so every building in the picture casts its shadow.
// V17g: the box moves only when the point it should cover (callers pass one a few metres ahead of the walker or the vehicle) has gone
// half its half size from its middle – it was a 4 m grid: a new shadow map, as costly as a frame of everything, every 4 m walked and
// every few frames at the wheel. (px, py): where the walker stands, for the rule near the house.
export let sunC = [2, 2];
let sunAway = false;
export function sunFollow(x, y, half = 16, px = x, py = y) {
  half = Math.ceil(half / 4) * 4;
  let cx = 2,
    cy = 2;
  const away = half > 16 || Math.hypot(px - 2, py - 2) > 9;
  if (away) {
    if (sunAway && half === sunHalf && Math.hypot(x - sunC[0], y - sunC[1]) < half * 0.5) return;
    cx = Math.round(x * 2) / 2;
    cy = Math.round(y * 2) / 2;
  }
  sunAway = away;
  if (cx === sunC[0] && cy === sunC[1] && half === sunHalf) return;
  sunC = [cx, cy];
  if (half !== sunHalf) {
    sunHalf = half;
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -half;
    sc.right = sc.top = half;
    sc.far = 140 + Math.max(0, half - 16) * 3.4;
    sc.updateProjectionMatrix();
    sun.shadow.normalBias = (0.025 * half) / 16;
  }
  placeSun(V(cx, cy, 3));
  markDirty(true);
}
export const hemi = new THREE.HemisphereLight(0xcfe0f2, 0x7c786a, 0.35);
scene.add(hemi);
// fallback environment from the sky until the HDRI arrives
export const pmrem = new THREE.PMREMGenerator(R);
// V63: on a phone what is mirrored is half as fine – five pictures of six megabytes each
if (GERAET.leicht) {
  const s = pmrem._setSize;
  pmrem._setSize = n => s.call(pmrem, Math.min(n, 128));
}
{
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
  scene.environment = pmrem.fromScene(es, 0.02).texture;
}
// ---------- near ground (240 x 240 m): painted overview + photo lawn / gravel detail ----------
export const GSZ = 240,
  GPX = OFFLINE ? 4096 : HQ0 ? 3072 : 2048,
  GPM = GERAET.leicht ? 1024 : GPX; // V63: the paint of the overview – the edges of ways and beds are in the mask, the grain comes from the photos (seventeen megabytes)
export const toPxF = p => (x, y) => [((x + GSZ / 2) / GSZ) * p, ((GSZ / 2 - y) / GSZ) * p];
// garden paths (gravel): bridge over the stream in the north → between carport and bungalow → front door on the east side; branches to the caravan, bungalow, wash house, greenhouse, wooden house
// (?lage=echt: from the real gate at the north-east corner, west of the bungalow where it really stands – the points in the drawing's frame)
const PATHS_ECHT = () => [
  [
    STREAM.bridgeGardenEnd,
    ...[
      [2.4, 19.5],
      [2.1, 16.0],
      [2.0, 12.0],
      [2.6, 8.5],
      [4.6, 6.4],
      [6.6, 4.9],
      [7.45, 3.1],
    ].map(echt),
  ],
  [
    [2.3, 18.2],
    [-0.6, 17.2],
    [-3.66, 16.31],
  ].map(echt), // the caravan
  [
    [2.3, 17.4],
    [4.6, 17.2],
    [6.3, 16.7],
  ].map(echt), // the bungalow's porch
  [
    [7.3, 3.9],
    [8.0, 3.1],
  ].map(echt), // the wash house
  [
    [7.5, 3.0],
    [7.7, 1.6],
    [9.1, 1.15],
  ].map(echt), // the greenhouse
  [
    [7.6, 1.2],
    [7.4, -0.4],
    [7.8, -1.5],
  ].map(echt), // the wooden hut
];
export const PATHS = LAGE.an
  ? PATHS_ECHT()
  : [
      [
        STREAM.bridgeGardenEnd,
        [STREAM.bridgeGardenEnd[0] + 0.35, STREAM.bridgeGardenEnd[1] - 1.4],
        [2.35, 21.9],
        [3.1, 18.6],
        [3.6, 14.5],
        [4.2, 10.5],
        [5.6, 7.2],
        [7.1, 4.8],
        [7.45, 3.1],
      ], // from the bridge (north) straight towards the pavilion
      [
        [3.2, 17.8],
        [1.4, 16.5],
        [-0.88, 15.95],
      ],
      [
        [3.73, 13.6],
        [6.3, 13.2],
        [9.5, 12.55],
      ], // to the bungalow's porch (where it stands since 30.10.2026)
      [
        [7.15, 3.9],
        [9.4, 4.1],
        [11.1, 3.45],
      ],
      [
        [9.4, 4.1],
        [9.05, 0.4],
        [8.75, -1.4],
        [8.58, -2.62],
      ], // to the greenhouse door (north gable; where the greenhouse stands since 30.10.2026)
      [
        [8.75, -1.4],
        [7.3, -2.5],
        [6.75, -4.0],
        [6.6, -5.55],
      ], // to the wooden hut's door (north), west of the greenhouse (30.10.2026)
    ];
// construction phase 0 – the garden of today – has no gravel paths (Falko's photos of 26.10.2026: lawn up to the doors): the near ground
// shows lawn where the paths are painted (uniform uNoPath, set while the phase is 0; the ditch keeps its gravel bed). The paths stay in
// the masks (grass, footsteps), so nothing drawn from the random sequence at load changes.
export const NOPATH = { value: 0 };
KERN.tick(() => {
  const v = (window.PHASE | 0) === 0 ? 1 : 0;
  if (NOPATH.value !== v) {
    NOPATH.value = v;
    markDirty();
  }
}, 'garden/env:paths');
const PATH = PATHS[0];
window.PATH = PATH;
window.PATHS = PATHS;
function mkCanvasG(px) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  return c;
}
// the gravel around the pavilion's slab (turned with the garden: ?lage=echt)
function padFill(g, toPx) {
  if (LAGE.an) {
    g.beginPath();
    [
      [-1.2, 5.1],
      [7.2, 5.1],
      [7.2, -1.2],
      [-1.2, -1.2],
    ].forEach((q, i) => {
      const pp = toPx(...LAGE.nach(q[0], q[1]));
      i ? g.lineTo(...pp) : g.moveTo(...pp);
    });
    g.closePath();
    g.fill();
    return;
  }
  const a = toPx(-1.2, 5.1),
    b = toPx(7.2, -1.2);
  g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
}
let gpaint = mkCanvasG(GPM);
export let gmask = mkCanvasG(GPX);
{
  const g = gpaint.getContext('2d'), // (GPM: its points)
    p = GPM,
    toPx = toPxF(p);
  g.fillStyle = '#71834d';
  g.fillRect(0, 0, p, p);
  // V63: the specks take their turn in the page's one row of random numbers before the trees do. On a phone there were fewer of them, and so every tree of Falko's garden stood
  // turned another way there than on the laptop. Now the row goes on from the same place everywhere
  const ZAEHL = OFFLINE ? 4096 : 3072;
  if (TEMPO.an) BODENMALEN.korn(g, p, '#71834d', ZAEHL);
  else {
    g.globalAlpha = 0.4; // natur-boden: (seen from above these grains were spots all over the neighbours' meadows)
    for (let k = 0; k < (p * p) / 90; k++) {
      const c = new THREE.Color('#71834d');
      c.offsetHSL(rr(-0.025, 0.025), rr(-0.08, 0.06), rr(-0.08, 0.08));
      g.fillStyle = '#' + c.getHexString();
      g.fillRect(rnd() * p, rnd() * p, rr(1, 3), rr(1, 4));
    }
    rnd.vor(7 * (Math.ceil((ZAEHL * ZAEHL) / 90) - Math.ceil((p * p) / 90)));
    g.globalAlpha = 1;
  }
  for (let k = 0; k < 70; k++) {
    const cx = rr(-GSZ / 2, GSZ / 2),
      cy = rr(-GSZ / 2, GSZ / 2);
    if (Math.hypot(cx, cy) < 75) continue;
    const w = rr(25, 60),
      h = rr(20, 50);
    if (LAGE.an && cx < 62 && cx + w > -70 && cy > -72 && cy - h < 68) continue; // none with its edge in the ground that shows round the gardens
    const q = toPx(cx, cy);
    g.fillStyle = ['#a99a68', '#7b8f4e', '#8c7f57', '#6f8448', '#b8a674'][k % 5];
    g.globalAlpha = 0.55;
    g.fillRect(q[0], q[1], (w / GSZ) * p, (h / GSZ) * p);
    g.globalAlpha = 1;
  }
  const [P1, P2] = S0.path;
  const dx = P2[0] - P1[0],
    dy = P2[1] - P1[1];
  const L = Math.hypot(dx, dy);
  const ux = dx / L,
    uy = dy / L;
  let nx = uy,
    ny = -ux;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  // o here towards the field; the field path follows STREAM.pathOff (the real track turns south-east at the gate, Karten-Chat 19.11.2026)
  const f = (t, o) => {
      const q = o - STREAM.pathOff(t);
      return toPx(P1[0] + ux * t + nx * q, P1[1] + uy * t + ny * q);
    },
    TS = [];
  for (let t = -200; t <= 250; t += t > 20 && t < 50 ? 1 : 4) TS.push(t);
  const along = (o, back) => (back ? TS.slice().reverse() : TS).map(t => f(t, o)),
    poly = (L, fill) => {
      g.beginPath();
      L.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      if (fill) {
        g.closePath();
        g.fill();
      } else g.stroke();
    };
  const TW = LAGE.an ? 1.95 : 1.6; // half the track's width (on the aerial photo its gravel is 4 m wide)
  g.fillStyle = '#cdb98a';
  poly([...along(TW + 0.6), ...along(200, true)], true);
  g.strokeStyle = 'rgba(120,98,60,0.35)';
  g.lineWidth = 2;
  for (let o = 3; o < 200; o += 0.9) poly(along(o));
  g.fillStyle = '#c9c0ad';
  poly([...along(-TW), ...along(TW, true)], true);
  g.strokeStyle = 'rgba(110,100,80,0.4)';
  g.lineWidth = 5;
  for (const o of [-0.7, 0.7]) poly(along(o));
  g.fillStyle = '#829a58';
  // natur-boden: no lawn ends along a ruler – the garden's green runs out over a metre and a half (BODENMALEN.nah: the blur is reckoned round the garden only)
  BODENMALEN.nah(
    g,
    STREAM.GARTEN.map(q => toPx(q[0], q[1])),
    (p / GSZ) * 3
  );
  g.filter = 'blur(' + (p / GSZ) * 0.8 + 'px)';
  g.beginPath();
  STREAM.GARTEN.forEach((q, i) => {
    const pp = toPx(q[0], q[1]);
    i ? g.lineTo(...pp) : g.moveTo(...pp);
  });
  g.closePath();
  g.fill();
  g.restore();
  // garten-echt: the lawn seen from above is not one colour – drier and lusher places (garden/rasen_echt.js); ?noecht: as before.
  // natur-boden: shade under the crowns, the green along the brook, the trodden ways and doors come from the map of the ground
  // (garden/boden_echt.js), which follows buildings that are moved; here only what still shows where that map ends
  if (!QS.has('noecht')) RASENECHT.male(g, toPx, p / GSZ, RASENECHT.plan({ garten: STREAM.GARTEN }), STREAM.GARTEN);
  STREAM.paint(g, toPx);
  {
    // Ronald's goats: the worn ground of their pasture (?lage=echt: round the pale yellow roof, garden/nachbarn_echt.js)
    const [wx, wy, wr, sx, sy] = LAGE.an
        ? [22.0, -40.3, (24.3 * Math.PI) / 180, 16.5, -48.5]
        : [26.0, -1.1, 0, 20.5, -9.3],
      c = toPx(wx, wy);
    g.fillStyle = 'rgba(150,132,84,0.45)';
    g.beginPath();
    g.ellipse(c[0], c[1], (7.2 / GSZ) * p, (9.6 / GSZ) * p, wr, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(120,104,62,0.5)';
    for (let i = 0; i < 14; i++) {
      const q = toPx(sx + Math.random() * 12, sy + Math.random() * 17);
      g.beginPath();
      g.ellipse(
        q[0],
        q[1],
        ((0.6 + Math.random()) / GSZ) * p,
        ((0.4 + Math.random() * 0.6) / GSZ) * p,
        Math.random() * 3,
        0,
        7
      );
      g.fill();
    }
  }
  // garten-richtig (V20v): a tree put right has its worn disc where it stands (garden/heute_frueh.js)
  // garten-bestand2: none under a tree that does not stand, one under a tree added, as wide as its crown was put right
  // (v25-blick: its shade runs out into the grass, no two alike – from above they were discs cut with a compass)
  for (const q of HEUTEFIX.gemalt().map(echt)) {
    const c = toPx(q[0], q[1]),
      R = ((q[2] * 1.05) / GSZ) * p;
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + q[0] * 3.1,
        x = c[0] + Math.cos(a) * R * 0.26,
        y = c[1] + Math.sin(a) * R * 0.26,
        r1 = R * (0.62 + 0.2 * Math.abs(Math.sin(a * 2.3 + q[1]))),
        v = g.createRadialGradient(x, y, r1 * 0.15, x, y, r1);
      v.addColorStop(0, 'rgba(52,60,30,0.1)');
      v.addColorStop(0.55, 'rgba(52,60,30,0.065)');
      v.addColorStop(1, 'rgba(52,60,30,0)');
      g.fillStyle = v;
      g.fillRect(x - r1, y - r1, 2 * r1, 2 * r1);
    }
  }
  g.fillStyle = '#c9c0ae';
  padFill(g, toPx);
  g.strokeStyle = '#c4baa6';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  PATHS.forEach((P, k) => {
    g.lineWidth = (p / GSZ) * (k ? 0.9 : 1.15);
    g.beginPath();
    P.forEach((q, i) => {
      const pp = toPx(q[0], q[1]);
      i ? g.lineTo(...pp) : g.moveTo(...pp);
    });
    g.stroke();
  });
}
{
  const g = gmask.getContext('2d', { willReadFrequently: true }),
    p = GPX,
    toPx = toPxF(p); // CPU canvas: it is read back once for the gravel lookups
  g.fillStyle = 'rgb(0,0,0)';
  g.fillRect(0, 0, p, p);
  // G = near-detail weight (garden + 25 m around the house), R = gravel
  const grd = g.createRadialGradient(...toPx(...LAGE.C), (p / GSZ) * 18, ...toPx(...LAGE.C), (p / GSZ) * 55);
  // (natur-boden: outside the garden a little less than full – the shader knows the garden's own lawn by it –, its edge soft)
  grd.addColorStop(0, 'rgb(0,226,0)');
  grd.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, p, p);
  BODENMALEN.nah(
    g,
    STREAM.GARTEN.map(q => toPx(q[0], q[1])),
    (p / GSZ) * 3
  );
  g.filter = 'blur(' + (p / GSZ) * 0.8 + 'px)';
  g.fillStyle = 'rgb(0,255,0)';
  g.beginPath();
  STREAM.GARTEN.forEach((q, i) => {
    const pp = toPx(q[0], q[1]);
    i ? g.lineTo(...pp) : g.moveTo(...pp);
  });
  g.closePath();
  g.fill();
  g.restore();
  // (v61: the ways as well – each of their strokes blurred the whole sheet, a second of the start)
  BODENMALEN.nah(
    g,
    [...PATHS.flat(), ...[[-1.2, 5.1], [7.2, 5.1], [7.2, -1.2], [-1.2, -1.2]].map(q => (LAGE.an ? LAGE.nach(...q) : q))].map(q => toPx(q[0], q[1])), // prettier-ignore
    (p / GSZ) * 3
  );
  g.filter = 'blur(' + Math.max(1, (p / GSZ) * 0.12) + 'px)';
  g.fillStyle = 'rgb(255,255,0)';
  padFill(g, toPx);
  g.strokeStyle = 'rgb(255,255,0)';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  PATHS.forEach((P, k) => {
    g.lineWidth = (p / GSZ) * (k ? 0.9 : 1.15);
    g.beginPath();
    P.forEach((q, i) => {
      const pp = toPx(q[0], q[1]);
      i ? g.lineTo(...pp) : g.moveTo(...pp);
    });
    g.stroke();
  });
  g.restore();
  STREAM.paintMask(g, toPx);
}
export const gpTex = new THREE.CanvasTexture(gpaint);
gpTex.colorSpace = THREE.SRGBColorSpace;
gpTex.anisotropy = ANISO;
const gmTex = new THREE.CanvasTexture(gmask);
gmTex.anisotropy = ANISO;
if (GERAET.leicht) gmTex.type = THREE.UnsignedShort4444Type; // V63: sixteen steps are enough for a soft edge (eleven megabytes)
// (v60: painted once and never again – from here on only their textures know them, core/netz_leicht.js)
whenLoaded(() => (gpaint = gmask = null));
// (natur-boden: the litter under the trees is in the map of the ground now, garden/boden_echt.js)
export function mkGroundMat(cut) {
  const lt = (TEXMAN.lawn && TEXMAN.lawn.tile) || [2, 2],
    gt = (TEXMAN.gravel && TEXMAN.gravel.tile) || [1, 1];
  const m = new THREE.MeshStandardMaterial({ map: gpTex, roughness: 1, envMapIntensity: 0.8 });
  const rep = [GSZ / lt[0], GSZ / lt[1]];
  // V16b1: the colour detail (lawn, second lawn, gravel) comes from the texture array of core/detail.js – one texture unit instead of three
  // (the near ground had reached the 16 units many GPUs allow; with the road detail it went over and did not compile there)
  const lawnN = TEXMAN.lawn ? texUse(texFileOf('lawn', 'nrm'), false, rep, 0, true).t : null,
    lawnO = TEXMAN.lawn ? texUse(texFileOf('lawn', 'orm'), false, rep, 0, true).t : null;
  const gravN = TEXMAN.gravel ? texUse(texFileOf('gravel', 'nrm'), false, [1, 1], 0, true).t : null;
  if (gravN) HOCH.IMMER.add(gravN);
  if (lawnN) {
    m.normalMap = lawnN;
    m.normalScale.set(1, 1);
  }
  if (lawnO) {
    m.roughnessMap = lawnO;
  }
  const l2k = TEXMAN.lawn2 ? lt[0] / TEXMAN.lawn2.tile[0] : 1;
  const U = Object.assign(
    {
      uMask: { value: gmTex },
      uGravN: { value: gravN },
      uGK: { value: lt[0] / gt[0] },
      uHasL: { value: TEXMAN.lawn ? 1 : 0 },
      uCut: { value: cut ? 1 : 0 },
      uL2K: { value: l2k },
      uHasL2: { value: TEXMAN.lawn2 ? 1 : 0 },
      uNoPath: NOPATH,
    },
    BODENGLSL.U,
    GEOGU
  );
  const LY = n => DETAIL.L[n].toFixed(1);
  // the corridor of track and brook where the painted ground shows instead of the photo (go: towards the gardens, gAlong: along the axis)
  const BIEGUNG = LAGE.an
    ? `{ float gb = max( -30.0 - gAlong, 0.0 ); go -= gb * ( 0.1 + 0.0023 * gb ); }   // past Hubert's yard track and brook bend away from the axis (STREAM.cOff)`
    : `go -= 0.38 * max( gAlong - 30.0, 0.0 );   // east of the gate the corridor turns with the real track and brook (STREAM.pathOff, Karten-Chat 19.11.2026)`;
  // where the painted ground takes over the photo's colours: away from the garden (lage: also the whole field beyond the track)
  const TON = LAGE.an
    ? 'max( 1.0 - smoothstep( 0.0, 0.4, gMsk.g ), 1.0 - smoothstep( -4.0, -2.6, go ) )'
    : '1.0 - smoothstep( 0.0, 0.4, gMsk.g )';
  // (planer: SITE.bodenGemalt – what is painted round the garden, the tones of a lawn, a dark foot under a tree, also shows close by, over the lawn's own colour;
  // counted from the sheet's plain green, #71834d. Not asked for: the ground's program does not carry the line, docs/planer/grafik.md)
  const GEMALT =
    window.SITE && window.SITE.bodenGemalt
      ? 'bC *= mix( vec3( 1.0 ), clamp( gPaint.rgb / vec3( 0.165, 0.227, 0.074 ), 0.4, 1.6 ), 1.0 - bIn );'
      : '';
  // (planer: SITE.wieseHoch – a planned meadow is mown twice a year: paler and yellower than the lawn, the ways through it stay green. What is meadow says the map of
  // garden/boden_echt.js: tall and dry at once; uBoJ.z: how strongly)
  const HEU =
    window.SITE && window.SITE.wieseHoch
      ? 'bC *= mix( vec3( 1.0 ), vec3( 1.38, 1.21, 1.1 ), uBoJ.z * smoothstep( 0.0, 0.1, bM.b ) * ( 1.0 - smoothstep( 0.28, 0.48, bM.a ) ) );'
      : '';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    const RD = window.ROADS
      ? LATE.ROADS.shader(sh)
      : 'float gRdCov = 0.0, gRdPud = 0.0; vec3 roadShade( vec2 p, vec3 c, float d ) { return c; } vec3 landDetail( vec2 p, vec3 c, float d ) { return c; } vec3 landHi( vec3 c ) { return c; } vec3 jahrGras( vec2 p, vec3 c ) { return c; }'; // V16b roads (world/roads.js); garten-jahr: jahrGras
    sh.uniforms.tDet = DETAIL.U;
    const decl = /sampler2DArray\s+tDet\b/.test(RD) ? '' : 'uniform highp sampler2DArray tDet;\n'; // shared with the road shader's declaration
    sh.fragmentShader =
      RD +
      '\n' +
      decl +
      // (geoAlbN has one return, at its end: over the third call of one that left early, inside a branch, Microsoft's compiler, which Chrome and Edge use on Windows, ran out of its stack: docs/planer/grafik.md)
      'uniform sampler2D uMask, uGravN, uGeoTex; uniform float uGK, uHasL, uCut, uL2K, uHasL2, uNoPath, uGeoOn, uGeoGain, uGeoMap, uGeoFlat, uGeoFlatK, uGeoCurve; vec3 gGeoEm = vec3( 0.0 ); float gBoH = 0.0;\nvec3 geoAlbN( vec3 c, float g ) { vec3 q = mix( c * g, 0.62 * pow( max( c, vec3( 0.0 ) ), vec3( 0.75 ) ) * g / 0.86, uGeoCurve ); q *= mix( vec3( 1.0 ), vec3( 1.1, 1.04, 0.74 ), clamp( ( q.g - q.r ) * 16.0 + 0.1, 0.0, 1.0 ) * step( uGeoFlat, 0.5 ) ); return mix( q, c * g, step( 0.5, uGeoMap ) ); } uniform vec2 uGeoAB; uniform vec3 uGeoBox; uniform vec4 uGeoZone, uGeoPath;\nfloat lnHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat lnNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(lnHash(i), lnHash(i + vec2(1.0, 0.0)), u.x), mix(lnHash(i + vec2(0.0, 1.0)), lnHash(i + vec2(1.0, 1.0)), u.x), u.y); }\n' +
      BODENGLSL.TEXT +
      `#define boFoto( u ) texture( tDet, vec3( u, ${LY('lawn')} ) ).rgb\n` + // v25-blick: the lawn's photo, for boKorn
      BODENGLSL.LAUB +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec4 gPaint = texture2D( map, vMapUv ); vec4 gMsk = texture2D( uMask, vMapUv ); if ( uCut > 0.5 && gMsk.b > 0.5 ) discard;
        vec2 gW = ( vMapUv - 0.5 ) * 240.0;   // world metres (x east, y north)
        // natur-boden: the lawn's own colour at this place (garden/boden_glsl.js, the blades take the same), from near to far the same
        vec2 bQ = gW; vec4 bM = boKarte( bQ ); vec3 bZ, bN; vec3 bTon = boTon( bQ, bM, bZ, bN );
        gMsk.r = texture2D( uMask, vMapUv + ( vec2( bN.z, bN.y ) - 0.5 ) * 0.0009 ).r;   // gravel: its edge crooked, the grass comes in
        gMsk.r *= smoothstep( 0.1, 0.55, gMsk.r + 0.35 * ( bN.z - 0.5 ) );
        if ( uNoPath * uCut > 0.5 ) { gPaint.rgb = mix( gPaint.rgb, vec3( 0.223, 0.323, 0.098 ), smoothstep( 0.0, 0.12, gMsk.r ) ); gMsk.r = 0.0; }   // phase 0: lawn, no gravel paths
        float gFade = smoothstep( 22.0, 75.0, length( vViewPosition ) ), bIn = smoothstep( 0.89, 0.99, gMsk.g );
        vec3 gCol = gPaint.rgb;
        // the lie of the land: a few centimetres up and down, ways a little lower – the light shows it (gBoH, metres)
        gBoH = 0.17 * bN.x + 0.052 * bN.y + 0.007 * bN.z - 0.035 * bM.g;
        vec3 gTint = vec3( 1.0 );
        if ( gMsk.g < 0.99 ) { float gM1 = lnNoise( gW * 0.115 ) * 0.62 + lnNoise( gW * 0.41 + 7.3 ) * 0.38, gM2 = lnNoise( gW * 0.032 + 3.1 );
          gTint = mix( vec3( 0.9, 0.93, 0.82 ), vec3( 1.07, 1.06, 0.97 ), gM1 ) * mix( vec3( 1.0 ), vec3( 1.1, 1.03, 0.84 ), smoothstep( 0.55, 0.9, gM2 ) * 0.55 );   // patches: lusher, drier, clover
          float gM3 = 0.55 * bN.y + 0.45 * bN.z;   // v25-blick: … and tufts of a foot to a yard: from above the neighbours' meadows were a painted board
          gTint *= mix( vec3( 0.84, 0.88, 0.78 ), vec3( 1.14, 1.1, 1.06 ), smoothstep( 0.22, 0.78, gM3 ) ); }
        #ifdef USE_NORMALMAP
        if ( uHasL > 0.5 ) { vec2 wq = vNormalMapUv; float bD = length( vViewPosition ); vec3 lawn = boKorn( wq, bN, bD ); vec3 grav = texture( tDet, vec3( wq * uGK, ${LY('gravel')} ) ).rgb;   // (v25-blick: boKorn)
          // the photo gives the grain, the map the colour: the photo over its own mean
          vec3 lm = textureLod( tDet, vec3( 0.5, 0.5, ${LY('lawn')} ), 12.0 ).rgb, dt = lawn / max( lm, vec3( 0.015 ) );
          float dl = dot( dt, vec3( 0.3, 0.59, 0.11 ) );
          dt = mix( vec3( dl ), dt, 0.55 );
          float fw = length( fwidth( gW ) );
          vec3 bC = bTon * mix( vec3( 1.0 ), dt, 1.0 - 0.35 * bZ.x );
          ${GEMALT}${HEU}
          // v25-blick: under the turf at one's feet (bewuchs/bw_halm.js) the ground lies in the shade of its leaves; further off the picture is the lawn
          float bT = uBoR.z * ( 1.0 - smoothstep( uBoR.x, uBoR.y, bD ) ) * ( 1.0 - bZ.y );
          bC *= 1.0 - 0.15 * bT;
          // bare soil: crumbly, a few small stones; clover: leaf by leaf, white heads in summer
          float korn = 0.5, nah = 1.0 - smoothstep( 0.004, 0.03, fw );
          if ( bZ.y > 0.0 && nah > 0.0 ) korn = boN( bQ * 31.0 ) * 0.6 + boN( bQ * 83.0 ) * 0.4;
          bC = mix( bC, vec3( 0.150, 0.106, 0.056 ) * mix( 1.0, 0.55 + 0.9 * korn, nah ) * ( 0.8 + 0.2 * dl ), smoothstep( 0.2, 0.8, bZ.y + nah * ( 1.1 * ( 0.5 - korn ) + 0.5 * ( 1.0 - dl ) ) * ( 1.0 - bZ.y ) * bZ.y * 5.0 ) * 0.9 );   // (its edge in crumbs and single blades)
          if ( bZ.x > 0.05 && nah > 0.0 ) { vec2 bK = boKlee( bQ ); bC = mix( bC, mix( bC * 0.8, bTon * vec3( 0.86, 1.06, 0.95 ) * bK.x, bK.y ), nah * smoothstep( 0.2, 0.6, bZ.x ) ); }   // (v25-blick: leaves of three)
          if ( uHasL2 > 0.5 ) { float lit = bM.r * ( 0.7 + 0.3 * bN.y ) * ( 0.3 + 0.4 * uBoJ.x ); vec3 lf = texture( tDet, vec3( wq * uL2K, ${LY('lawn2')} ) ).rgb; bC = mix( bC, lf * vec3( 0.72, 0.7, 0.66 ), lit ); }
          if ( uBoJ.x > 0.01 ) { float me = uBoJ.x * ( 0.85 * bM.r + 0.1 * smoothstep( 0.45, 0.9, bN.x ) + 0.02 );
            vec4 l1 = boBlatt( bQ, 0.105, me, fw ), l2 = boBlatt( bQ.yx + 3.1, 0.075, 0.8 * me, fw );
            bC = mix( mix( bC, l2.rgb, l2.a ), l1.rgb, l1.a ); }
          if ( bM.r > 0.05 && fw < 0.02 ) bC = mix( bC, vec3( 0.13, 0.1, 0.075 ), 0.85 * boZweig( bQ, 0.45 * bM.r, fw ) );
          vec3 nearC = mix( bC, grav * 1.1, gMsk.r );
          gCol = mix( gPaint.rgb, nearC, gMsk.g * ( 1.0 - gFade * 0.9 * ( 1.0 - bIn ) ) ); }
        #endif
        gCol *= mix( vec3( 1.0 ), gTint, ( 1.0 - gMsk.g ) * 0.7 );
        gCol *= mix( vec3( 1.0 ), clamp( bTon / ${BODENGLSL.BASIS}, 0.6, 1.6 ), ( 1.0 - gMsk.g ) * 0.6 * step( gPaint.r, gPaint.g ) );   // the neighbours' meadows: dry and lush places too
        gCol = jahrGras( gW, gCol );   // garten-jahr: the lawn in its season (world/roads.js, garden/boden_jahr.js)
        if ( uGeoOn > 0.5 ) {   // the real land (orthophoto) outside the modelled site
          float gdz = max( max( uGeoZone.x - gW.x, gW.x - uGeoZone.y ), max( uGeoZone.z - gW.y, gW.y - uGeoZone.w ) );
          float go = dot( gW - uGeoPath.xy, uGeoPath.zw ), gAlong = dot( gW - uGeoPath.xy, vec2( -uGeoPath.w, uGeoPath.z ) );
          ${BIEGUNG}
          float gKeep = max( 1.0 - smoothstep( 0.0, 18.0, gdz ), ( 1.0 - smoothstep( 8.0, 16.0, abs( go - 3.0 ) ) ) * ( 1.0 - smoothstep( 20.0, 60.0, gdz ) ) * ( 1.0 - smoothstep( 92.0, 104.0, gAlong ) ) );
          vec2 gou = vec2( uGeoAB.x * gW.x - uGeoAB.y * gW.y + uGeoBox.x, uGeoAB.y * gW.x + uGeoAB.x * gW.y + uGeoBox.y ) * uGeoBox.z;
          ${LAGE.an ? 'gKeep *= smoothstep( -6.2, -3.6, go + 0.9 * ( bN.y - 0.5 ) );   // v25-blick: the field beyond the track is one field, in its crop up to the margin (a strip of ploughed brown ran out into the green like spilt paint)' : ''}
          if ( uGeoMap > 0.5 ) gKeep = gMsk.g;   // map: only the garden itself stays drawn as modelled
          else { vec3 oLow = geoAlbN( textureLod( uGeoTex, gou, 6.0 ).rgb, uGeoGain ), pLow = textureLod( map, vMapUv, 7.0 ).rgb;   // the modelled plots take over the real colours (20 m scale, mostly brightness)
            float lr = dot( oLow, vec3( 0.3, 0.59, 0.11 ) ) / max( dot( pLow, vec3( 0.3, 0.59, 0.11 ) ), 0.012 );
            vec3 tr = clamp( mix( vec3( lr ), oLow / max( pLow, vec3( 0.012 ) ), 0.75 ), 0.5, 1.8 );
            gCol = mix( gCol, gCol * tr, ( ${TON} ) * 0.85 ); gCol = mix( gCol, landHi( gCol ), ${TON} ); }   // V16b: the fields' bright photo colour toned like the land around
          vec3 gO = geoAlbN( texture2D( uGeoTex, gou ).rgb, uGeoGain ); if ( uGeoFlat < 0.5 && uGeoMap < 0.5 ) gO = landDetail( gW, gO, length( vViewPosition ) ); gGeoEm = gO * ( 1.0 - gKeep ) * uGeoFlat * uGeoFlatK;   // plan view: the photo / map shows its own colours (unlit)
          gCol = mix( gO * ( 1.0 - uGeoFlat ), gCol, gKeep );
          if ( uGeoMap < 0.5 && uGeoFlat < 0.5 ) gCol = roadShade( gW, gCol, length( vViewPosition ) ); }   // V16b: roads and paths, also the modelled field path and its connector
        diffuseColor.rgb *= gCol;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance += gGeoEm;'
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
        reflectedLight.indirectSpecular *= 0.4;   // grass blades scatter: no mirror-like sky sheen at grazing angles
        reflectedLight.directSpecular *= mix( 0.3, 1.0, max( gRdCov, gRdPud ) );   // feat/fotorealismus: nor the low sun's (world/ratscher.js); paths keep theirs`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 nL = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; vec3 nG = texture2D( uGravN, vNormalMapUv * uGK ).xyz * 2.0 - 1.0;
          vec3 mapN = normalize( mix( mix( vec3( 0.0, 0.0, 1.0 ), mix( nL, nG, gMsk.r ), gMsk.g ), vec3( 0.0, 0.0, 1.0 ), gFade ) );
          mapN.xy *= normalScale; normal = normalize( tbn * mapN );
          { vec3 bx = dFdx( vViewPosition ), by = dFdy( vViewPosition ), r1 = cross( normal, by ), r2 = cross( bx, normal );   // natur-boden: the lie of the land (as three's bump map)
            float bd = dot( bx, r1 ); vec3 bg = sign( bd ) * ( dFdx( gBoH ) * r1 + dFdy( gBoH ) * r2 );
            normal = normalize( abs( bd ) * normal + bg * ( 1.0 - gFade ) ); }
        #else
          #include <normal_fragment_maps>
        #endif`
        );
  };
  if (!cut) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -2;
  }
  m.userData.leak = true;
  return patchSV(m);
}
const groundMat = mkGroundMat(true);
{
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(GSZ, GSZ), groundMat);
  gm.rotation.x = -Math.PI / 2;
  gm.receiveShadow = true;
  gm.userData.noMerge = true;
  scene.add(gm);
}
// ---------- far terrain (unchanged shape) ----------
function hsh(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  const a = hsh(xi, yi),
    b = hsh(xi + 1, yi),
    c = hsh(xi, yi + 1),
    d = hsh(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) {
  let s = 0,
    a = 0.5,
    f = 1;
  for (let i = 0; i < 5; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2.1;
    a *= 0.5;
  }
  return s;
}
const lakeC = [1550 * Math.sin((106 * Math.PI) / 180), 1550 * Math.cos((106 * Math.PI) / 180)],
  lakeA = 520,
  lakeB = 200,
  lakeRot = (-35 * Math.PI) / 180;
export function inLake(x, y) {
  const dx = x - lakeC[0],
    dy = y - lakeC[1];
  const c = Math.cos(lakeRot),
    s = Math.sin(lakeRot);
  const u = dx * c - dy * s,
    v = dx * s + dy * c;
  return (u * u) / (lakeA * lakeA) + (v * v) / (lakeB * lakeB);
}
function terrainH(x, y) {
  const r = Math.hypot(x, y);
  const ramp = THREE.MathUtils.smoothstep(r, 140, 1400);
  let h =
    (fbm(x / 1500 + 3, y / 1500 + 9) - 0.42) * 190 * ramp +
    (fbm(x / 380, y / 380) - 0.5) * 26 * THREE.MathUtils.smoothstep(r, 120, 500);
  const az = (Math.atan2(x, y) * 180) / Math.PI;
  const ridge =
    THREE.MathUtils.smoothstep(r, 2200, 5200) *
    Math.max(0, Math.cos(((az - 15) * Math.PI) / 180)) *
    300 *
    (0.7 + 0.6 * fbm(x / 900, y / 900));
  h += ridge;
  const lk = inLake(x, y);
  if (lk < 1.8) h = Math.min(h, -6 + (lk - 1) * 45);
  return h - 0.4;
}
function forestAt(x, y, h) {
  const r = Math.hypot(x, y);
  return fbm(x / 800 + 7, y / 800 + 3) > (r < 900 ? 0.6 : 0.53) || h > 70;
}
// fields beyond the near ground: crisp borders with a grassy margin, drill rows and tramlines along each field, soft patches – all procedural,
// faded out where one pixel covers more than the pattern (forest and lake keep the vertex colour)
export const FIELDU = { uCloudK: { value: 0 }, uFT: { value: 0 } };
window.FIELDU = FIELDU;
export const FIELD_GLSL = `uniform float uFT;
float fHash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float fNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( fHash( i ), fHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( fHash( i + vec2( 0.0, 1.0 ) ), fHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y ); }
uniform float uCloudK;
// soft shadows of the scattered clouds on the land beyond the garden (strong by day, faint in the evening; uFT could let them drift)
float cloudSh( vec2 w ) { vec2 q = w / 260.0 + vec2( 0.11, 0.07 ) * uFT; float n = fNoise( q ) * 0.55 + fNoise( q * 2.13 + 5.2 ) * 0.3 + fNoise( q * 4.7 + 1.7 ) * 0.15;
  return smoothstep( 0.56, 0.72, n ) * smoothstep( 160.0, 420.0, length( w ) ); }
vec3 fieldCol( vec2 w ) {
  const vec2 SZ = vec2( 170.0, 120.0 ); vec2 q = ( w + vec2( 37.0, 11.0 ) ) / SZ; vec2 cell = floor( q ); vec2 lc = fract( q ) * SZ;
  float k = fHash( cell ), k2 = fHash( cell + 17.3 ), aa = max( fwidth( w.x ), fwidth( w.y ) );
  vec3 c = k < 0.3 ? vec3( 0.56, 0.43, 0.18 ) : ( k < 0.58 ? vec3( 0.23, 0.35, 0.085 ) : ( k < 0.8 ? vec3( 0.33, 0.24, 0.093 ) : vec3( 0.15, 0.25, 0.065 ) ) );
  float u = k2 < 0.5 ? w.x : w.y;
  c *= 1.0 + sin( u * 0.8976 ) * 0.07 * ( 1.0 - smoothstep( 1.5, 4.0, aa ) );
  float t = abs( fract( u / 24.0 ) - 0.5 ) * 24.0, ln = 1.0 - smoothstep( 0.45, 0.45 + max( aa, 0.05 ), t ), fT = 1.0 - smoothstep( 2.0, 6.0, aa );
  c = mix( c, c * vec3( 0.78, 0.72, 0.66 ), ln * fT * 0.8 + ( 1.0 - fT ) * 0.03 );
  c *= 0.86 + 0.28 * ( fNoise( w / 55.0 + cell * 3.1 ) * 0.6 + fNoise( w / 17.0 ) * 0.4 );
  float e = min( min( lc.x, SZ.x - lc.x ), min( lc.y, SZ.y - lc.y ) );
  return mix( vec3( 0.12, 0.19, 0.055 ), c, smoothstep( 1.2, 3.5 + aa, e ) ); }
`;
// laden (23.12.2026): with the geodata package (GEO_REAL) this land was worked out at every start – 58 000 corners of noise, five thousand blobs of
// forest – and thrown away unseen when the real terrain stood. Now it is made only where there is no package, or late when its files are missing
// (world/ratscher.js calls landErsatz). The shared random numbers go on exactly as before: what comes after them stands where it stood.
function ersatzWald() {
  const pts = [];
  for (let i = 0; i < 14000; i++) {
    const a = rnd() * 6.283,
      rr2 = 450 + Math.pow(rnd(), 1.3) * 3800;
    const x = Math.sin(a) * rr2,
      y = Math.cos(a) * rr2;
    const h = terrainH(x, y);
    if (!forestAt(x, y, h) || inLake(x, y) < 1.3) continue;
    pts.push([x, y, h]);
  }
  return pts;
}
export function landErsatz(pts = ersatzWald()) {
  const N = 240,
    SZ = 14000;
  const g = new THREE.PlaneGeometry(SZ, SZ, N, N);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const col = [],
    fk = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = -pos.getZ(i);
    const r = Math.hypot(x, y);
    let h = r < 118 ? -2.4 : terrainH(x, y);
    pos.setY(i, h); // under the near ground: deep enough for the stream ditch (−1.6)
    const cx = Math.floor((x + 37) / 170),
      cy = Math.floor((y + 11) / 120);
    const k = hsh(cx, cy);
    let c;
    fk[i] = 1;
    if (forestAt(x, y, h)) {
      c = new THREE.Color(0x34492b).offsetHSL(0, 0, (k - 0.5) * 0.05);
      fk[i] = 0;
    } else if (k < 0.3) c = new THREE.Color(0xc4ad75);
    else if (k < 0.58) c = new THREE.Color(0x84a052);
    else if (k < 0.8) c = new THREE.Color(0x9b8656);
    else c = new THREE.Color(0x6c8846);
    if (inLake(x, y) < 1.15) {
      c = new THREE.Color(0x6d8a6a);
      fk[i] = 0;
    }
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('fieldK', new THREE.BufferAttribute(fk, 1));
  g.computeVertexNormals();
  const tmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.6 });
  if (!QS.get('plainfields')) {
    tmat.onBeforeCompile = sh => {
      sh.vertexShader =
        'attribute float fieldK; varying float vFK; varying vec2 vFW;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vFK = fieldK; vFW = vec2( position.x, -position.z );'
        );
      sh.fragmentShader =
        'varying float vFK; varying vec2 vFW;\n' +
        FIELD_GLSL +
        sh.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        if ( vFK > 0.01 ) diffuseColor.rgb = mix( diffuseColor.rgb, fieldCol( vFW ), clamp( vFK * 1.5 - 0.25, 0.0, 1.0 ) );
        diffuseColor.rgb *= 1.0 - uCloudK * cloudSh( vFW );`
        );
      Object.assign(sh.uniforms, FIELDU);
    };
    tmat.customProgramCacheKey = () => 'fields';
  }
  const tm = new THREE.Mesh(g, tmat);
  tm.receiveShadow = false;
  tm.userData.noMerge = true;
  scene.add(tm);
  FAKEENV.push(tm);
  // forest belts 0.45–4 km away: 20-triangle blobs in 8 sectors (frustum culled; at that distance a blob is a few pixels)
  const geo = new THREE.IcosahedronGeometry(1, 0),
    mat = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.5 }),
    m4 = new THREE.Matrix4(),
    sc = new THREE.Vector3();
  const sector16 = it => Math.floor((Math.atan2(it.x, it.y) + Math.PI) / (Math.PI / 4));
  const all = pts.map((p, i) => ({ x: p[0], y: p[1], p, i }));
  for (const grp of cellsOf(all, 0, sector16)) {
    const im = new THREE.InstancedMesh(geo, mat, grp.length);
    grp.forEach(({ p, i }, k) => {
      const s = rr(6, 10);
      sc.set(s, s * rr(1.1, 1.6), s);
      m4.compose(V(p[0], p[1], p[2] + s * 0.9), new THREE.Quaternion(), sc);
      im.setMatrixAt(k, m4);
      im.setColorAt(
        k,
        new THREE.Color([0x2f4527, 0x3a5230, 0x2c3f25, 0x41593a][i % 4]).offsetHSL(0, 0, rr(-0.03, 0.03))
      );
    });
    im.userData.noMerge = true;
    vegReady(im);
    scene.add(im);
    FAKEENV.push(im);
  }
}
if (!GEO_REAL) landErsatz();
else for (let i = ersatzWald().length * 3; i > 0; i--) rnd(); // (three numbers a blob)
{
  const lg = new THREE.CircleGeometry(1, 64);
  const lm = new THREE.Mesh(
    lg,
    new THREE.MeshStandardMaterial({ color: 0x7d99ad, roughness: 0.08, metalness: 0.0, envMapIntensity: 1.2 })
  );
  lm.scale.set(lakeA * 1.02, lakeB * 1.02, 1);
  lm.rotation.x = -Math.PI / 2;
  lm.rotation.z = lakeRot;
  lm.position.copy(V(lakeC[0], lakeC[1], -5));
  lm.userData.noMerge = true;
  scene.add(lm);
  FAKEENV.push(lm);
}
// ---------- neighbour sheds, garage, bungalow, village ----------
// window and stable-window pictures (canvas): frame, mullions, glass with a sky gradient – one textured quad per window
const WINTEX = (() => {
  const mk = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    return t;
  };
  const house = mk(128, 160, (q, w, h) => {
    q.fillStyle = '#e9e6de';
    q.fillRect(0, 0, w, h);
    const gr = q.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6d7d8a');
    gr.addColorStop(0.45, '#2b3540');
    gr.addColorStop(1, '#1a2026');
    q.fillStyle = gr;
    q.fillRect(9, 9, w - 18, h - 18);
    q.fillStyle = '#e9e6de';
    q.fillRect(w / 2 - 4, 9, 8, h - 18);
    q.fillRect(9, h * 0.38 - 4, w - 18, 8);
    q.fillStyle = 'rgba(255,255,255,0.10)';
    q.beginPath();
    q.moveTo(14, h * 0.9);
    q.lineTo(w * 0.42, 14);
    q.lineTo(w * 0.47, 14);
    q.lineTo(20, h * 0.9);
    q.fill();
    q.fillStyle = 'rgba(240,236,228,0.55)';
    q.fillRect(12, 12, w / 2 - 18, h * 0.22);
    q.fillRect(w / 2 + 6, 12, w / 2 - 18, h * 0.22);
    q.strokeStyle = 'rgba(0,0,0,0.35)';
    q.lineWidth = 3;
    q.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  const stable = mk(128, 80, (q, w, h) => {
    q.fillStyle = '#5a5650';
    q.fillRect(0, 0, w, h);
    q.fillStyle = '#3b4248';
    q.fillRect(6, 6, w - 12, h - 12);
    q.strokeStyle = '#6c665c';
    q.lineWidth = 4;
    for (let i = 1; i < 4; i++) {
      q.beginPath();
      q.moveTo(6 + ((w - 12) * i) / 4, 6);
      q.lineTo(6 + ((w - 12) * i) / 4, h - 6);
      q.stroke();
    }
    q.beginPath();
    q.moveTo(6, h / 2);
    q.lineTo(w - 6, h / 2);
    q.stroke();
    for (let i = 0; i < 400; i++) {
      q.fillStyle = `rgba(${(150 + Math.random() * 60) | 0},${(140 + Math.random() * 50) | 0},120,${Math.random() * 0.2})`;
      q.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  const m = t =>
    patchSV(
      new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.32,
        metalness: 0.05,
        envMapIntensity: 1.1,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
  return { house: m(house), stable: m(stable) };
})();
// details on the simple neighbour and village houses: concrete plinth, zinc gutters and downpipes, windows, barn doors (kind 'house' | 'barn')
function houseDetails(g, L, W, hw, hr, kind) {
  const add = (geo, m, x, y, z, ry = 0) => {
    const me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z);
    me.rotation.y = ry;
    me.receiveShadow = true;
    g.add(me);
    return me;
  };
  add(
    new THREE.BoxGeometry(L + 0.08, kind === 'barn' ? 0.6 : 0.42, W + 0.08),
    MAT.conc,
    0,
    kind === 'barn' ? 0.3 : 0.21,
    0
  ).castShadow = false;
  if (hr > 0) {
    const gu = new THREE.CylinderGeometry(0.065, 0.065, L + 0.5, 8),
      dp = new THREE.CylinderGeometry(0.045, 0.045, hw, 8);
    for (const sz of [-1, 1]) {
      add(gu, MAT.zinc, 0, hw - 0.03, sz * (W / 2 + 0.24)).rotation.z = Math.PI / 2;
      for (const sx of [-1, 1]) add(dp, MAT.zinc, sx * (L / 2 - 0.18), hw / 2, sz * (W / 2 + 0.1));
    }
  }
  if (kind === 'house') {
    const floors = hw > 4.8 ? [0.95, 3.6] : [0.95];
    const n = Math.max(1, Math.floor((L - 1.2) / 2.3)),
      wq = new THREE.PlaneGeometry(1.05, 1.3);
    for (const sz of [-1, 1])
      for (const y0 of floors)
        for (let i = 0; i < n; i++) {
          if (sz < 0 && y0 < 2 && i === Math.floor(n / 2)) continue;
          add(wq, WINTEX.house, -L / 2 + ((i + 0.5) * L) / n, y0 + 0.65, sz * (W / 2 + 0.012), sz < 0 ? Math.PI : 0);
        }
    for (const sx of [-1, 1])
      for (const y0 of floors) add(wq, WINTEX.house, sx * (L / 2 + 0.012), y0 + 0.65, 0, (sx * Math.PI) / 2);
    const dq = new THREE.PlaneGeometry(1.0, 2.05);
    add(dq, MAT.barnDoor, -L / 2 + ((Math.floor(n / 2) + 0.5) * L) / n, 1.03 + 0.42, -(W / 2 + 0.014), Math.PI);
  } else if (kind === 'barn') {
    const n = Math.max(2, Math.floor(L / 3.2)),
      wq = new THREE.PlaneGeometry(0.95, 0.6);
    for (const sz of [-1, 1])
      for (let i = 0; i < n; i++)
        add(
          wq,
          WINTEX.stable,
          -L / 2 + ((i + 0.5) * L) / n,
          Math.min(hw - 0.8, 2.4),
          sz * (W / 2 + 0.012),
          sz < 0 ? Math.PI : 0
        );
    const dw = Math.min(4.2, W * 0.42),
      dh = Math.min(hw - 0.5, 3.8),
      dq = new THREE.PlaneGeometry(dw, dh);
    for (const sx of [-1, 1]) {
      add(dq, MAT.barnDoor, sx * (L / 2 + 0.014), dh / 2 + 0.02, 0, (sx * Math.PI) / 2);
      add(new THREE.BoxGeometry(0.12, 0.12, dw + 0.5), MAT.zinc, sx * (L / 2 + 0.08), dh + 0.12, 0);
    }
  }
}
function prismHouse(cx, cy, L, W, az, hw, hr, wallM, roofM, flat = false, kind = null) {
  const g = new THREE.Group();
  const bg = new THREE.BoxGeometry(L, hw, W);
  {
    const uv = bg.attributes.uv,
      p = bg.attributes.position,
      n = bg.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)) > 0.5;
      uv.setXY(i, ax ? p.getZ(i) : p.getX(i), p.getY(i));
    }
  }
  const body = new THREE.Mesh(bg, wallM);
  body.position.y = hw / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  if (flat) {
    const rf = new THREE.Mesh(new THREE.BoxGeometry(L + 0.4, 0.25, W + 0.4), roofM);
    rf.position.y = hw + 0.12;
    rf.castShadow = true;
    g.add(rf);
  } else {
    const sh = new THREE.Shape();
    sh.moveTo(-W / 2 - 0.3, 0);
    sh.lineTo(0, hr);
    sh.lineTo(W / 2 + 0.3, 0);
    sh.lineTo(-W / 2 - 0.3, 0);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: L + 0.5, bevelEnabled: false });
    eg.translate(0, 0, -(L + 0.5) / 2);
    {
      const uv = eg.attributes.uv,
        p = eg.attributes.position;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i), Math.hypot(p.getX(i), p.getY(i) - hr));
    }
    const rf = new THREE.Mesh(eg, roofM);
    rf.rotation.y = Math.PI / 2;
    rf.position.y = hw;
    rf.castShadow = true;
    g.add(rf);
  }
  if (kind) houseDetails(g, L, W, hw, hr, kind);
  g.position.copy(V(cx, cy, 0));
  g.rotation.y = (-(az - 90) * Math.PI) / 180;
  scene.add(g);
  return g;
}
// Hubert's buildings (SITE.neigh) are workshops open to the east since 23.10.2026: garden/hof_hubert.js builds them. The random number
// each of them drew stays drawn, so everything built after this keeps its place.
S0.neigh.forEach(() => rnd());
// the tin garage at the south end (from phase 1, 'Garage versetzt'): garden/garage.js (feat/garage) – with its sliding leaves and the store
phase(null);
for (let i = 0; i < 42; i++) {
  const a = (rr(95, 215) * Math.PI) / 180,
    r = rr(55, 320);
  const x = Math.sin(a) * r,
    y = Math.cos(a) * r;
  if (Math.hypot(x - 2, y - 2) < 45) continue;
  const wm = pbrMat('plaster_ext', {
    fallback: [0xe9e2d3, 0xd9cfb8, 0xe8dcc0, 0xcfc7bd][i % 4],
    color: [0xffffff, 0xf2e6cf, 0xfff3dc, 0xe9e4dc][i % 4],
  });
  fakeEnv(
    prismHouse(
      x,
      y,
      rr(8, 12),
      rr(7, 9),
      rr(0, 180),
      rr(4.5, 6),
      rr(3, 4.5),
      wm,
      [MAT.roofRed, MAT.roofGrey, MAT.roofRed][i % 3],
      false,
      'house'
    )
  );
}
for (let i = 0; i < 3; i++)
  fakeEnv(
    prismHouse(
      -25 + i * 22,
      -95 - i * 6,
      40,
      16,
      175,
      6.5,
      2.0,
      MAT.wall,
      [MAT.fibre, MAT.boxRed, MAT.fibre][i],
      false,
      'barn'
    )
  );
