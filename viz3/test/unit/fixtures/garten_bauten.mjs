// echt-bauen umbau: the buildings of today as their modules build them, in node – no browser, no graphics. The renderer, the page and the
// textures are stand-ins; geometry, materials (by object), colliders, floors and doors are the real ones. Used by garten_huelle.test.mjs:
// a building's hull is a function of its openings now – with today's openings it must be what it always was, vertex for vertex.
import { register } from 'node:module';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
const WURZEL = new URL('../../../', import.meta.url);
// core/head.js opens a WebGL context, garden/env.js paints the ground: both replaced
const HEAD = `
import * as THREE from 'three';
export const OFFLINE = false, COARSE = false, HQ0 = true, DPR = 1, BASE = '';
export let QUALITY = 'high', VARIANT = 'B';
export const setVariantId = v => { VARIANT = v; };
export const varOk = v => !v || v === VARIANT;
export const V = (x, y, z) => new THREE.Vector3(x, z, -y);
let _s = 12345;
export const rnd = () => { _s = (_s * 16807) % 2147483647; return (_s - 1) / 2147483646; };
export const rr = (a, b) => a + (b - a) * rnd();
export const $ = () => null;
export const stage = document.body;
export const scene = new THREE.Scene();
export const R = { capabilities: { getMaxAnisotropy: () => 8 }, extensions: { has: () => false }, shadowMap: { render() {} }, info: { memory: { geometries: 0 }, programs: [] }, domElement: stage, getContext: () => null };
export const QS = new URLSearchParams('');
export const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 100);
`;
// modules that only draw or belong to other parts of the page: every name some module asks them for is there and does nothing
const STUMM = {
  'garden/env.js': { S0: 'window.SITE', sky: 'null', sun: '{ shadow: { camera: {} } }' },
  'render/render.js': {},
  'render/modes.js': {},
  'garden/grass.js': {},
  'garden/laub_jahr.js': {},
  'gplan/gplan.js': { GPLAN: '{ site: null, ready: false }' },
  // (natur-haus2: STUMM_DAZU – further ones a test wants silent, set before this file is read)
  ...globalThis.STUMM_DAZU,
};
const ERSATZ = Object.fromEntries(Object.entries(STUMM).map(([f, werte]) => [f, new Set(Object.keys(werte))]));
for (const d of readdirSync(new URL('src', WURZEL), { withFileTypes: true }))
  if (d.isDirectory())
    for (const f of readdirSync(new URL('src/' + d.name, WURZEL)).filter(q => q.endsWith('.js')))
      for (const m of readFileSync(new URL('src/' + d.name + '/' + f, WURZEL), 'utf8').matchAll(
        /import \{([^}]*)\} from '([^']*)'/g
      )) {
        const z = new URL(m[2], 'x:/' + d.name + '/' + f).pathname.replace(/^\//, '');
        if (ERSATZ[z]) for (const q of m[1].split(',')) if (q.trim()) ERSATZ[z].add(q.trim().split(' ')[0]);
      }
for (const [f, namen] of Object.entries(ERSATZ))
  ERSATZ[f] =
    `const leer = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k in t ? t[k] : leer()), set: (t, k, v) => ((t[k] = v), true), apply: () => leer(), construct: () => leer() });
` + [...namen].map(n => `export const ${n} = ${STUMM[f][n] || 'leer()'};`).join('\n');
ERSATZ['core/head.js'] = HEAD;
const HAKEN = `
import { readFileSync } from 'node:fs';
const ERSATZ = ${JSON.stringify(ERSATZ)};
export async function resolve(s, c, n) {
  try {
    return await n(s, c);
  } catch (e) {
    if (/^\\.\\.?\\//.test(s) && !/\\.\\w+$/.test(s)) return n(s + '.js', c); // (esbuild finds a module without its ending)
    throw e;
  }
}
export async function load(u, c, n) {
  const e = Object.keys(ERSATZ).find(f => u.endsWith('/src/' + f));
  if (e) return { format: 'module', source: ERSATZ[e], shortCircuit: true };
  if (u.endsWith('.json')) return { format: 'module', source: 'export default ' + readFileSync(new URL(u), 'utf8'), shortCircuit: true };
  if (u.includes('/viz3/src/') && u.endsWith('.js')) { const r = await n(u, { ...c, format: 'module' }); return r; }
  return n(u, c);
}`;
const q2d = () =>
  new Proxy(
    {},
    {
      get: (t, k) =>
        k in t
          ? t[k]
          : k === 'createImageData' || k === 'getImageData'
            ? (a, b, w, h) => ({ data: new Uint8ClampedArray(4 * (w || a) * (h || b)) })
            : k === 'measureText'
              ? () => ({ width: 10 })
              : () => ({ addColorStop() {} }),
      set: (t, k, v) => ((t[k] = v), true),
    }
  );
const el = () => ({
  style: {},
  dataset: {},
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  children: [],
  width: 1,
  height: 1,
  getContext: q2d,
  addEventListener() {},
  removeEventListener() {},
  appendChild() {},
  insertBefore() {},
  setAttribute() {},
  getAttribute: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  remove() {},
  toDataURL: () => '',
});
let da = null;
// the page's stand-in and the modules asked for (paths under viz3/src), loaded in this order
export async function lade(...module) {
  if (!da) {
    da = {};
    const G = globalThis;
    G.window = G;
    G.self = G;
    G.document = Object.assign(el(), {
      body: el(),
      head: el(),
      documentElement: el(),
      createElement: el,
      createElementNS: el,
      getElementById: () => null,
      hidden: false,
    });
    // (natur-haus2: SUCHE – the address's parameters, set before the first call: '?lage=echt' the garden at its real place)
    G.location = { search: G.SUCHE || '', hash: '', pathname: '/', hostname: 'localhost', href: 'http://localhost/' };
    G.addEventListener = G.removeEventListener = () => {};
    G.dispatchEvent = () => true;
    G.matchMedia = () => ({ matches: false, addEventListener() {} });
    const S = new Map();
    G.localStorage = {
      getItem: k => (S.has(k) ? S.get(k) : null),
      setItem: (k, v) => void S.set(k, String(v)),
      removeItem: k => void S.delete(k),
      key: i => [...S.keys()][i] ?? null,
      get length() {
        return S.size;
      },
    };
    G.requestAnimationFrame = () => 0;
    G.SITE = JSON.parse(readFileSync(new URL('site.json', WURZEL), 'utf8'));
    register('data:text/javascript,' + encodeURIComponent(HAKEN), import.meta.url);
  }
  const out = {};
  for (const m of module) Object.assign(out, await import(new URL('src/' + m, WURZEL)));
  return out;
}
// a mesh's numbers in short: position, normal and texture coordinates in the group's frame, to a hundredth of a millimetre
const kurz = a => {
  const h = createHash('sha1');
  for (let i = 0; i < a.length; i++) h.update((Math.round(a[i] * 1e5) || 0) + ',');
  return h.digest('base64').slice(0, 12);
};
// everything a building's group holds, in the order render/zmerge.js walks it: per mesh what it merges by and its numbers
export function bild(wurzel) {
  wurzel.updateMatrixWorld(true);
  const inv = wurzel.matrixWorld.clone().invert(),
    out = [];
  wurzel.traverse(o => {
    if (!o.isMesh) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
        inv.clone().multiply(o.matrixWorld)
      ),
      m = [].concat(o.material);
    out.push(
      [
        m.map(q => q.name + '#' + (q.color ? q.color.getHexString() : '')).join('+'),
        (o.castShadow ? 'c' : 'n') + (o.receiveShadow ? 'r' : '-') + (o.renderOrder || 0),
        o.userData.ph ?? '',
        g.attributes.position.count,
        kurz(g.attributes.position.array),
        kurz(g.attributes.normal.array),
        // (natur-haus2: things made by hand carry their colours in the vertices, no texture coordinates: garden/details_haus2.js)
        kurz((g.attributes.uv || g.attributes.color).array),
      ].join(' ')
    );
  });
  return out;
}
const z = v =>
  typeof v === 'number'
    ? Math.round(v * 1e5) / 1e5 || 0
    : v === undefined
      ? null
      : v && typeof v === 'object'
        ? [v.cx, v.cy, v.c, v.s].map(z)
        : v;
export const eintrag = e => JSON.stringify([...e].map(z));
export const kurzL = L => createHash('sha1').update(L.join('\n')).digest('base64').slice(0, 16);
