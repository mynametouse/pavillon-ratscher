// natur-sinn: the loose things of the garden (gg/gg_dinge_daten.js) looked over without a browser: does every part hold on something, does the thing fill
// the space it claims (its mass keeps the neighbours away), can one sit on the seats. Finding: { k, lv, text, wo, mass }
import { koerper } from './form.mjs';
import { schwebt } from './stueck.mjs';
import { huelle } from './teile.mjs';
const N = new URL('../../viz3/node_modules/three/', import.meta.url).href,
  de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
// three.js itself (pure geometry) and the rounded box, as the page hands them to GGDATEN.geo
export async function drei() {
  const THREE = await import(N + 'build/three.module.js'),
    { RoundedBoxGeometry } = await import(N + 'examples/jsm/geometries/RoundedBoxGeometry.js');
  return { THREE, RoundedBoxGeometry };
}
// the thing's bodies in garden axes: x right, y to the front … as the thing's own frame has it (y up → z up)
export function koerperDing(D, K3, d) {
  const T = D.teile(d.id) || [],
    K = [];
  T.forEach((p, i) => {
    if (p.m === 'lohe' || p.m === 'schein' || p.an) return; // light and flames
    const g = D.geo(K3, p);
    if (!g) return;
    if (d.lehnt) g.rotateX((d.lehnt * Math.PI) / 180);
    const a = g.attributes.position.array,
      I = g.index && g.index.array,
      m = I ? I.length : a.length / 3,
      out = new Float64Array(m * 3);
    for (let k = 0; k < m; k++) {
      const j = 3 * (I ? I[k] : k);
      out[3 * k] = a[j];
      out[3 * k + 1] = -a[j + 2];
      out[3 * k + 2] = a[j + 1];
    }
    for (const k of koerper(out)) {
      k.p = p;
      k.i = i;
      K.push(k);
    }
  });
  return K;
}
// the height of what one meets from above at (x, y), below z = bis; 0: the ground
export function oben(K, x, y, bis = 9) {
  let best = 0;
  for (const k of K) {
    const b = k.box;
    if (x < b[0] || x > b[1] || y < b[2] || y > b[3] || b[5] <= best) continue;
    const T = k.tri;
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i],
        ay = T[i + 1],
        bx = T[i + 3],
        by = T[i + 4],
        cx = T[i + 6],
        cy = T[i + 7],
        D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(D) < 1e-12) continue;
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D,
        v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D,
        w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      const z = u * T[i + 2] + v * T[i + 5] + w * T[i + 8];
      if (z > best && z <= bis) best = z;
    }
  }
  return best;
}
// seats: what height one sits at – a chair, a lounger, a bar stool, a hammock are different things
const SITZ = [
  [/barhocker|tresen/, 0.6, 0.85],
  [/kinder/, 0.24, 0.38],
  [
    /lounge|liege|lehnsessel|adirondack|sessel|sofa|futon|sitzsack|kissen|pouf|matte|haengematte|schaukel|haengesessel|gondel/,
    0.12,
    0.62,
  ],
  [/./, 0.35, 0.56],
];
export function pruefeDing(D, K3, d) {
  const K = koerperDing(D, K3, d),
    F = [];
  if (!K.length) return F;
  const an = k => (d.decke ? k.box[5] >= -0.03 : d.wand && k.box[2] <= -(d.mass[2] / 2) + 0.03),
    c = (d.seil || 0) > 0;
  // (a potted plant's leaves and fruit between the twigs: only a whole part that is far off counts)
  if (!c)
    for (const f of schwebt(K, { haengt: an })) {
      if (d.kat !== 'pflanze') F.push(f);
      else if (f.mass > 0.08) F.push({ ...f, lv: 3 });
    }
  // the space it takes against the space it claims
  const b = huelle(K),
    M = [d.mass[0] / 2, d.mass[2] / 2],
    ueber = Math.max(-b[0] - M[0], b[1] - M[0], -b[2] - M[1], b[3] - M[1]);
  if (ueber > 0.06 && d.kat !== 'pflanze')
    F.push({
      k: 'mass',
      lv: ueber > 0.15 ? 2 : 3,
      text: `ragt ${de(ueber * 100, 0)} cm über das Maß hinaus, das der Planer freihält`,
      wo: [0, 0, 0],
      mass: ueber,
    });
  if (!d.decke && !d.wand && b[4] < -0.05 && !/klotz|pfahl|fackel|stecker|spiess|laterne|licht/.test(d.id))
    F.push({ k: 'mass', lv: 3, text: `steckt ${de(-b[4] * 100, 0)} cm im Boden`, wo: [0, 0, b[4]], mass: -b[4] });
  if (!d.decke && !d.wand && b[4] > 0.02)
    F.push({
      k: 'schwebt',
      lv: b[4] > 0.05 ? 1 : 2,
      text: `steht ${de(b[4] * 100)} cm über dem Boden`,
      wo: [0, 0, b[4]],
      mass: b[4],
    });
  // a lamp says what it runs on: there is no mains in the garden
  if (
    (d.daemmer || (Array.isArray(d.nutzen) && d.nutzen.some(q => q && q.art === 'licht'))) &&
    !/solar|sonne|kerze|teelicht|akku|batterie|docht|öl|petroleum|feuer|glut|kabel|strom|steckdose|wachs|fackel|volt/i.test(
      [d.name, d.text, d.such].join(' ')
    )
  )
    F.push({ k: 'strom', lv: 2, text: 'leuchtet, aber nichts sagt, womit', wo: [0, 0, 0], mass: 1 });
  const platz = (Array.isArray(d.nutzen) ? d.nutzen : []).filter(n => n.art === 'sitzen' && n.at && n.eye);
  if (platz.length || d.kat === 'sitzen') {
    // where one sits as the thing says itself (what hangs from a ceiling hangs d.unten above the floor), else its middle
    const u = d.decke ? d.unten || 0 : 0,
      H = [];
    for (const n of platz.length ? platz : [{ at: [0, 0], eye: 1.25 }])
      for (const i of [-0.07, 0, 0.07])
        for (const j of [-0.07, 0, 0.07]) H.push(oben(K, n.at[0] + i, n.at[1] + j, n.eye - u - 0.3) + u);
    H.sort((a, b) => a - b);
    const h = H[Math.floor(H.length * 0.3)],
      [, von, bis] = SITZ.find(s => s[0].test(d.id + ' ' + (d.name || '').toLowerCase()));
    if (h > 0.02 && (h < von || h > bis))
      F.push({
        k: 'mensch',
        lv: h < von - 0.1 || h > bis + 0.12 ? 2 : 3,
        text: `Sitzhöhe ${de(h * 100, 0)} cm, bequem sind ${de(von * 100, 0)} bis ${de(bis * 100, 0)} cm`,
        wo: [0, 0, h],
        mass: h,
      });
  }
  return F;
}
