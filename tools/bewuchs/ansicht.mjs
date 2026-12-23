// natur-stauden (23.12.2026): the wild plants of lawn and meadow without a browser, part 1 – called by ansicht.py. The modules of the vegetation run for real
// (viz3/src/bewuchs/bw_halm.js, bw_blume.js, garden/boden_glsl.js), everything else is a stub; a recording stand-in for the WebGL context catches the shader
// texts three.js would hand to the graphics card. Written to <out>: <mesh>.vert/.frag, and for every view all buffers, textures and uniforms of the meshes.
//   node --no-warnings tools/bewuchs/ansicht.mjs <out> '{ "doy": 160, "tier": "mittel", "sichten": [["wiese", 6, -6, 1.6, 10, -12, 60]] }' [folder of blumen.json]
import { registerHooks } from 'node:module';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [OUT, AUFTRAG, BLATT] = process.argv.slice(2),
  SRC = R + '/viz3/src/',
  THREE_URL = pathToFileURL(R + '/viz3/node_modules/three/build/three.module.js').href;
const ECHT = new Set(['bewuchs/bw_halm.js', 'bewuchs/bw_blume.js', 'bewuchs/bw_phaeno.js', 'garden/boden_glsl.js', 'bewuchs/bw_arten.js']);
// what the real ones want from the stubs
const NAMEN = new Map();
for (const f of ECHT) {
  if (!existsSync(SRC + f)) continue;
  for (const m of readFileSync(SRC + f, 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)) {
    if (!m[2].startsWith('.')) continue;
    const z = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[2]));
    const s = NAMEN.get(z) || new Set();
    for (const n of m[1].split(',')) if (n.trim()) s.add(n.trim().split(/\s+as\s+/)[0]);
    NAMEN.set(z, s);
  }
}
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'three') return { url: THREE_URL, shortCircuit: true };
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url.startsWith('file://')) {
      const p = fileURLToPath(url);
      if (p.startsWith(SRC)) {
        const rel = p.slice(SRC.length);
        if (!ECHT.has(rel)) {
          const N = [...(NAMEN.get(rel) || [])];
          return { format: 'module', shortCircuit: true, source: N.map(n => `export const ${n} = globalThis.__STUB(${JSON.stringify(rel)}, ${JSON.stringify(n)});`).join('\n') };
        }
      }
    }
    return next(url, ctx);
  },
});
const THREE = await import('three');
const SCENE = new THREE.Scene(), CAM = new THREE.PerspectiveCamera(60, 1.5, 0.1, 100);
const dummy = name => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'value' ? 0 : k === 'length' ? 0 : dummy(name + '.' + String(k))),
  apply: () => dummy(name + '()'),
  construct: () => dummy('new ' + name),
  set: () => true,
});
const U = v => ({ value: v });
// the test site: west a lawn (Falko's own, 18), east a hay meadow (4), a terrace with its rim and a door's half metre in the lawn, a hem (7) far north
const SX = -50, SY = -52, SW = 368, SH = 400, PX = new Uint8Array(SW * SH * 2);
const codeXY = (x, y) => { if (x > -4 && x < -1 && y > 5 && y < 8) return [0, 0]; const c = y > 16 ? 7 : x < 0 ? 18 : 4, v = 2 + Math.floor(3 * (0.5 + 0.5 * Math.sin(x * 0.7) * Math.cos(y * 0.6))); let g = 0; if (x > -4.25 && x < -0.75 && y > 4.75 && y < 8.25) g = 128; if (x > -4 && x < -1 && y > 4.4 && y <= 5) g = 255; return [c | (v << 5), g]; };
for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const [c, g] = codeXY(SX + (i + 0.5) * 0.25, SY + (j + 0.5) * 0.25); PX[(j * SW + i) * 2] = c; PX[(j * SW + i) * 2 + 1] = g; }
const sTex = new THREE.DataTexture(PX, SW, SH, THREE.RGFormat, THREE.UnsignedByteType), gTex = new THREE.DataTexture(new Uint8Array([4 | (3 << 5)]), 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
globalThis.__KARTE = { U: { tBwG: U(gTex), uBwG: U(new THREE.Vector4(-500, -500, 0.001, 0.001)), tBwS: U(sTex), uBwS: U(new THREE.Vector4(SX, SY, 1 / 92, 1 / 100)) }, SITE: { x0: -50, x1: 42, y0: -52, y1: 48 }, want() {}, codeAt: (x, y) => codeXY(x, y)[0] };
globalThis.__STUB = (rel, n) => {
  if (n === 'scene') return SCENE;
  if (n === 'cam') return CAM;
  if (n === 'patchSV') return m => m;
  if (n === 'markDirty') return () => {};
  if (n === 'WXWIND') return { U: { wxSw: U(new THREE.Vector4()), wxSwD: U(new THREE.Vector2()) }, UG: { wxGr: U(new THREE.Vector2()) } };
  if (n === 'NOPATH') return { value: 0 };
  if (n === 'KERN') return { ground: () => 0, scenario: () => {}, on: () => {} };
  if (n === 'BASE') return '';
  if (n === 'BWKARTE') return globalThis.__KARTE;
  if (n === 'FOREST') return { shade: () => 0, at: () => 0, on: false };
  if (n === 'WALK' || n === 'COL') return [];
  return dummy(rel + ':' + n);
};
globalThis.window = globalThis;
const LAGE = u => ['natur-stauden', ...readdirSync(R + '/viz3/extra')].map(e => R + '/viz3/extra/' + e + '/dist/' + u).find(existsSync);
globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(readFileSync(BLATT && /blumen/.test(u) ? BLATT + '/' + u.split('/').pop() : LAGE(u), 'utf8')) });
const ctx2d = () => new Proxy({}, { get: (t, k) => (k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) }) : k === 'canvas' ? {} : () => ({ addColorStop() {} })), set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: ctx2d, addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {} }), addEventListener() {}, querySelectorAll: () => [], body: { appendChild() {} } };
globalThis.Image = class { set src(v) { this.width = this.height = /blumen/.test(v) ? 2048 : 1024; setTimeout(() => this.onload && this.onload(), 1); } };
globalThis.addEventListener = () => {};

const { BWHALM } = await import(pathToFileURL(SRC + 'bewuchs/bw_halm.js').href);
const { BWBLUME } = await import(pathToFileURL(SRC + 'bewuchs/bw_blume.js').href);
const { BWARTEN } = await import(pathToFileURL(SRC + 'bewuchs/bw_arten.js').href);
const { BWPHAENO } = await import(pathToFileURL(SRC + 'bewuchs/bw_phaeno.js').href);
const { BODENGLSL } = await import(pathToFileURL(SRC + 'garden/boden_glsl.js').href);
const A = JSON.parse(AUFTRAG); // { doy, tier, sichten: [[name, x, y, h, yaw, pitch, fov]] }
A.out = OUT;
const TIER = { hoch: { dense: { r: 6, k: 480 }, near: { r: 14, k: 160 }, mid: { r: 40, k: 64, s: 2 } }, mittel: { dense: { r: 5, k: 320 }, near: { r: 10, k: 120 }, mid: { r: 28, k: 48, s: 2 } } }[A.tier || 'mittel'];
if (BWPHAENO.fromArten) BWPHAENO.fromArten(BWARTEN);
BWHALM.build(TIER);
BWBLUME.fromArten(BWARTEN, '');
await new Promise(r => setTimeout(r, 400));
BWHALM.day(A.doy); BWBLUME.day(A.doy);
mkdirSync(A.out, { recursive: true });
const wert = v => v == null ? null : typeof v === 'number' || typeof v === 'boolean' ? v : Array.isArray(v) ? v.map(wert) : v.isVector2 ? [v.x, v.y] : v.isVector3 ? [v.x, v.y, v.z] : v.isVector4 ? [v.x, v.y, v.z, v.w] : v.isColor ? [v.r, v.g, v.b] : v.isMatrix3 || v.isMatrix4 ? v.elements.slice() : v.isTexture ? { tex: v.isDataTexture ? 1 : 2, uuid: v.uuid } : null;
// the shader texts
const TEXTE = new Map();
let akt = 0;
const gl = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (typeof k !== 'string') return undefined;
    if (/^[A-Z0-9_]+$/.test(k)) { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) | 0; return (t[k] = (h & 0xfffff) + 1); }
    return (t[k] = (...a) => {
      if (k === 'getParameter') { const n = Object.keys(t).find(q => t[q] === a[0]); if (/VERSION/.test(n)) return n === 'VERSION' ? 'WebGL 2.0' : 'WebGL GLSL ES 3.00'; if (/BOX|VIEWPORT/.test(n)) return [0, 0, 600, 400]; if (/RENDERER|VENDOR/.test(n)) return 'x'; return 16; }
      if (k === 'getExtension') return null;
      if (k === 'getSupportedExtensions') return [];
      if (k === 'getContextAttributes') return { antialias: false };
      if (k === 'getShaderPrecisionFormat') return { precision: 23, rangeMin: 127, rangeMax: 127 };
      if (k === 'getProgramParameter') return a[1] === t.LINK_STATUS || a[1] === t.COMPLETION_STATUS_KHR ? true : 0;
      if (k === 'getShaderParameter') return true;
      if (/InfoLog$/.test(k)) return '';
      if (k === 'createShader') return { art: a[0] === t.VERTEX_SHADER ? 'vert' : 'frag', id: ++akt };
      if (k === 'shaderSource') { TEXTE.set(a[0], a[1]); return; }
      if (/^create/.test(k)) return { id: ++akt };
      if (k === 'isContextLost') return false;
      return undefined;
    });
  },
});
const canvas = { width: 600, height: 400, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
const ren = new THREE.WebGLRenderer({ canvas, context: gl });
ren.shadowMap.enabled = true;
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; SCENE.add(sun); SCENE.add(new THREE.HemisphereLight(0xffffff, 0x446622, 1)); SCENE.fog = new THREE.FogExp2(0xffffff, 0.001);
for (const o of SCENE.children.filter(o => o.isMesh)) {
  const n0 = TEXTE.size, S = new THREE.Scene();
  S.fog = SCENE.fog;
  const m = new THREE.Mesh(o.geometry, o.material); m.receiveShadow = true;
  const l = sun.clone(); l.castShadow = true; S.add(l, new THREE.HemisphereLight(0xffffff, 0x446622, 1), m);
  ren.compile(S, CAM);
  for (const [sh, tx] of [...TEXTE.entries()].slice(n0)) writeFileSync(`${OUT}/${o.name}.${sh.art}`, tx);
}
// the views
CAM.aspect = 1280 / 760;
for (const [name, x, y, h, yaw, pitch, fov] of A.sichten) {
  CAM.position.set(x, h, -y); CAM.fov = fov; const a = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  CAM.lookAt(x + Math.sin(a) * Math.cos(p), h + Math.sin(p), -(y + Math.cos(a) * Math.cos(p))); CAM.updateMatrixWorld(true); CAM.updateProjectionMatrix();
  BWHALM.update(true);
  const V = { cam: CAM.position.toArray(), view: CAM.matrixWorldInverse.elements.slice(), proj: CAM.projectionMatrix.elements.slice(), netze: [], boden: BODENGLSL.TEXT };
  for (const o of SCENE.children.filter(o => o.isMesh)) {
    const g = o.geometry; if (o.onBeforeRender) o.onBeforeRender();
    const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; o.material.onBeforeCompile(sh);
    const N = { name: o.name, n: g.instanceCount, att: {}, uni: {}, tex: {} };
    for (const [k, q] of Object.entries(g.attributes)) { const f = `${name}_${o.name}_${k}.bin`, arr = q.isInstancedBufferAttribute ? q.array.subarray(0, g.instanceCount * q.itemSize) : q.array; writeFileSync(A.out + '/' + f, new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)); N.att[k] = [f, q.itemSize, q.isInstancedBufferAttribute ? 1 : 0]; }
    { const f = `${name}_${o.name}_idx.bin`, arr = new Uint32Array(g.index.array); writeFileSync(A.out + '/' + f, new Uint8Array(arr.buffer)); N.idx = [f, arr.length]; }
    for (const [k, u] of Object.entries(sh.uniforms)) { const v = u.value; if (v && v.isTexture) { if (v.isDataTexture) { const im = v.image, d = im.data, f = `t_${v.uuid.slice(0, 8)}.bin`; writeFileSync(A.out + '/' + f, new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); N.tex[k] = { f, w: im.width, h: im.height, art: d.constructor.name, kan: d.length / im.width / im.height, lin: v.magFilter === THREE.LinearFilter }; } else N.tex[k] = { atlas: 1 }; } else N.uni[k] = wert(v); }
    V.netze.push(N);
  }
  writeFileSync(`${A.out}/${name}.json`, JSON.stringify(V));
  console.log(name, V.netze.map(n => n.name.replace('bewuchs-', '') + ':' + n.n).join(' '), 'arten', BWBLUME.arten, 'rows', BWBLUME.U.uFlRows.value);
}
process.exit(0);
