// ===================== natur-stauden 5: a plant of a kind, on a day of the year, as triangles (GBSTAUDEBAU, pure) =====================
// The kinds of gb_gruen.js (the free beds' plants, natur-flaechen) are the ground this stands on: their names, their year, their builders. Kinds with a
// kit of their own (gb_staude_a.js …) are built from it instead, out of pictures of their own leaves and petals; all others come from GBGRUEN with its
// picture as one cell of the big one. Either way the same plant is drawn near (three variants, two finenesses) and on the cards of the distance.
//   GBSTAUDEBAU.ARTEN                          the kinds that have a model: { hoch, breit, rahmen, bau? }
//   GBSTAUDEBAU.kennt(art)                     the name of its model, or null ('beetrose' → 'rose')
//   GBSTAUDEBAU.stiel(art, k, l)               a cut stalk with its flower (gb_staude_stiel.js), or null
//   GBSTAUDEBAU.zustand(art, v, tag)           { g, bl, kn, vb, sa, tr, gelb } or null (nothing above the ground)
//   GBSTAUDEBAU.modell(art, v, { tag, ohne } | { stufe }, fein)  → { n, tris, pos, nor, uv, far, zus, idx, blueten, zellen, hoch, breit } or null
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { GBGRUEN } from './gb_gruen.js';
import { STAUDEN_A } from './gb_staude_a.js';
import { STAUDEN_B } from './gb_staude_b.js';
import { STAUDEN_C } from './gb_staude_c.js';
import { STAUDEN_D } from './gb_staude_d.js';
import { STAUDEN_E } from './gb_staude_e.js';
import { STAUDEN_F } from './gb_staude_f.js';
import { STAUDEN_G } from './gb_staude_g.js'; // V54
import { STAUDEN_STIELE } from './gb_staude_stiel.js';
import { RAHMEN } from './gb_staude_rahmen.js';
export const GBSTAUDEBAU = (() => {
  const { min, max, hypot } = Math,
    { glatt, clamp } = K;
  // names of the older beds and of the planner that mean a kind of gb_gruen_arten.js
  const ALIAS = {
    lampenputzergras: 'lampenputzer',
    beetrose: 'rose',
    bodendeckerrose: 'rose',
    vergissmeinnicht: 't_vergiss',
    k_salbei: 'kuechensalbei',
    k_stangenbohne: 'bohne',
  };
  // … and the kitchen plants of the harvest (gplan/gp_ernte_arten.js, natur-ernte: k_tomate …)
  for (const a of 'tomate kuerbis kartoffel moehre zwiebel lauch salat kohl gruenkohl mangold rhabarber erdbeere petersilie dill schnittlauch thymian rosmarin minze liebstoeckel lavendel sonnenblume narzisse ringelblume zucchini buschbohne erbse baerlauch beinwell kapuzinerkresse'.split(
    ' '
  ))
    ALIAS['k_' + a] = a;
  // (kinds other files add later are theirs to draw: page and worker must know the same ones)
  const ARTEN = {};
  for (const [id, A] of Object.entries(GBGRUEN.ARTEN))
    if (RAHMEN[id]) ARTEN[id] = { hoch: A.h, breit: A.b, gruen: true, zellen: ['gruen'] };
  for (const [id, A] of Object.entries(
    Object.assign({}, STAUDEN_A, STAUDEN_B, STAUDEN_C, STAUDEN_D, STAUDEN_E, STAUDEN_F, STAUDEN_G)
  ))
    ARTEN[id] = Object.assign({ hoch: 0.5, breit: 0.5 }, ARTEN[id], A, { gruen: false });
  // white sisters of kinds that are there (the white garden of gb_pflanzung.js): the same plant, told the colours of its flowers. Named here with their
  // colours, because the worker that builds the models does not know that file
  for (const [id, von, farben] of [
    ['phlox_weiss', 'phlox', ['#f4f1ea', '#ece8ea', '#f6f4ee']],
    ['rose_weiss', 'rose', ['#f5f0e4', '#efe7da', '#f7f3ec']],
    ['aster_weiss', 'aster', ['#eeebf2', '#f4f1ee', '#ebe9f0']],
    ['rittersporn_weiss', 'rittersporn', ['#eceef4', '#e3e7f2', '#f1f1ee']],
    ['schafgarbe_weiss', 'schafgarbe', ['#f0ede1']],
    ['salbei_weiss', 'salbei', ['#ebe8ee']],
    ['zierlauch_weiss', 'zierlauch', ['#eeecdf']],
  ]) {
    ARTEN[id] = Object.assign({}, ARTEN[von], { von, farben });
    RAHMEN[id] = RAHMEN[von];
  }
  // the variants of these differ in the colour of their flowers
  for (const id of 'rose aster rittersporn astilbe tulpe phlox pfingstrose taglilie dahlie stockrose geranie tagetes mangold krokus paprika kohlrabi'.split(
    ' '
  ))
    if (ARTEN[id]) ARTEN[id].bunt = true;
  // what ripens on these can be left out (z.ohne): who hangs up fruit to pick brings his own
  for (const id of ['tomate', 'bohne', 'kuerbis', 'erdbeere', 'zucchini', 'buschbohne', 'erbse'])
    ARTEN[id].frucht = true;
  for (const [id, A] of Object.entries(ARTEN)) A.rahmen = RAHMEN[id] || [A.breit * 0.9, A.hoch * 1.35];
  const kennt = art => (ARTEN[art] ? art : ALIAS[art] || null);
  // the picture of gb_gruen.js as one cell of the big one
  K.ATLAS.melde('gruen', 512, 512, Z => {
    const A = GBGRUEN.atlas();
    for (let i = 0; i < 512 * 512; i++) {
      const a = A.px[i * 4 + 3] / 255;
      Z.a[i] = a;
      for (let j = 0; j < 3; j++) Z.c[i * 3 + j] = A.px[i * 4 + j] / 255;
      Z.z[i] = a * A.px[i * 4 + 1] * 0.02;
      Z.d[i] = 0.5;
      Z.g[i] = 0.32;
    }
  });
  // stages given by name (pictures, tests, cut stalks)
  const STUFEN = {
    blatt: { g: 1, bl: 0, kn: 0, vb: 0, sa: 0, tr: 0, gelb: 0.02 },
    knospe: { g: 1, bl: 0.12, kn: 0.8, vb: 0, sa: 0, tr: 0, gelb: 0.02 },
    bluete: { g: 1, bl: 0.78, kn: 0.12, vb: 0.1, sa: 0, tr: 0, gelb: 0.03 },
    samen: { g: 1, bl: 0, kn: 0, vb: 0.1, sa: 0.9, tr: 0.6, gelb: 0.3 },
  };
  // the variants of a kind are a few days apart: buds, open and faded flowers stand side by side
  function zustand(art, v, tag) {
    const d = tag + (v - 1) * 3.5,
      von = (ARTEN[art] && ARTEN[art].von) || art, // (a white sister has the year of its kind)
      G = GBGRUEN.ARTEN[von],
      s = G ? GBGRUEN.stufe(von, d, 4) : null;
    if (!s || s.g < 0.04) return null;
    let kn = 0,
      vb = 0;
    for (const [a, b, q = 1] of G.zeit.bl || []) {
      kn = max(kn, q * glatt(a - 22, a - 7, d) * (1 - glatt(a + 2, a + 18, d)));
      vb = max(vb, q * glatt(b - 16, b, d) * (1 - glatt(b + 10, b + 26, d)));
    }
    const sum = s.bl + kn + vb + s.sa,
      f = sum > 1 ? 1 / sum : 1,
      ab = G.zeit.ab[0];
    return {
      g: s.g,
      bl: s.bl * f,
      kn: kn * f,
      vb: vb * f,
      sa: s.sa * f,
      tr: s.tr,
      gelb: clamp(0.02 + 0.55 * glatt(ab - 26, ab + 8, d) + 0.1 * s.sa, 0, 1),
    };
  }
  const saat = (art, v) => {
    let k = 7 + v * 131;
    for (let i = 0; i < art.length; i++) k = (Math.imul(k, 31) + art.charCodeAt(i)) | 0;
    return k;
  };
  function modell(art, v = 0, z = {}, fein = 1) {
    const id = kennt(art),
      A = id && ARTEN[id];
    if (!A) return null;
    if (A.gruen) return ausGruen(id, A, v, z, fein);
    const S = z.stufe ? Object.assign({}, STUFEN[z.stufe]) : zustand(id, v, z.tag ?? 160);
    if (!S) return null;
    if (z.ohne && A.frucht) Object.assign(S, { sa: 0, ohne: true });
    const B = new K.Bau();
    A.bau(B, Object.assign({ R: K.zufall(saat(id, v)), fein, v, farben: A.farben }, S));
    return B.fertig();
  }
  function stiel(art, k = 0, l = 0) {
    const kn = STAUDEN_STIELE[art] ? art : kennt(art),
      id = STAUDEN_STIELE[kn] ? kn : ARTEN[kn] && ARTEN[kn].von,
      f = STAUDEN_STIELE[id];
    if (!f) return null;
    const B = new K.Bau();
    f(B, { R: K.zufall(saat(id, 3) + k * 7919), l, v: Math.abs(k | 0) });
    return B.fertig();
  }
  // a plant of gb_gruen.js in the form of the kits: its shade taken out of its colours again
  const TAGE = { blatt: 0, knospe: -14, bluete: 12, samen: 0 };
  function ausGruen(id, A, v, z, fein) {
    const G = GBGRUEN.ARTEN[id],
      bl = (G.zeit.bl && G.zeit.bl[0]) || [G.zeit.auf[1] + 10],
      tag = z.stufe
        ? z.stufe === 'samen' && G.zeit.sa
          ? G.zeit.sa[0] + 12
          : z.stufe === 'blatt'
            ? bl[0] - 30
            : bl[0] + TAGE[z.stufe]
        : (z.tag ?? 160) + (v - 1) * 3.5,
      N = GBGRUEN.netz([{ art: id, x: 0, y: 0, z: 0, h: 1, k: 40 + v * 17 }], { tag, fein: fein > 0.7 ? 1 : 0.5 }),
      n = N.pos.length / 3;
    if (!n) return null;
    const far = new Float32Array(n * 4),
      zus = new Float32Array(n * 4),
      uv = new Float32Array(n * 2),
      [u0, v0, u1, v1] = K.ATLAS.uv('gruen'),
      H = A.hoch,
      B = A.breit / 2;
    let hoch = 0,
      breit = 0;
    for (let i = 0; i < n; i++) {
      const x = N.pos[i * 3],
        y = N.pos[i * 3 + 1],
        q = N.pos[i * 3 + 2],
        r = min(1, hypot(x, q) / B),
        a = 0.34 + 0.22 * r,
        ao = a + (1 - a) * glatt(0, G.dicht || 0.72, y / H);
      for (let j = 0; j < 3; j++) far[i * 4 + j] = min(2, N.col[i * 4 + j] / ao);
      far[i * 4 + 3] = ao;
      zus[i * 4] = min(1, N.wind[i]);
      zus[i * 4 + 2] = 1;
      zus[i * 4 + 3] = 1;
      uv[i * 2] = u0 + (u1 - u0) * N.uv[i * 2];
      uv[i * 2 + 1] = v0 + (v1 - v0) * N.uv[i * 2 + 1];
      hoch = max(hoch, y);
      breit = max(breit, hypot(x, q));
    }
    return {
      n,
      tris: N.idx.length / 3,
      pos: N.pos,
      nor: N.nor,
      uv,
      far,
      zus,
      idx: N.idx,
      blueten: (N.blueten || []).slice(),
      zellen: ['gruen'],
      hoch,
      breit,
    };
  }
  return { ARTEN, STUFEN, ALIAS, STIELE: Object.keys(STAUDEN_STIELE), kennt, zustand, modell, stiel };
})();
if (typeof window !== 'undefined') window.GBSTAUDEBAU = GBSTAUDEBAU;
