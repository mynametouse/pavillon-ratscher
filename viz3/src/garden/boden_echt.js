// ===================== natur-boden: the garden's ground as it lies today – the map for the shaders (BODENECHT) =====================
// Gathers what stands where (buildings also where a draft moved them, doors, trees as they were put right, fences, posts, the brook, the
// gate) and has garden/boden_rein.js work out where one walks and what the mower leaves: worked out when the garden is ready and again
// whenever a footprint changes (GRASS.onFoot: a building moved, something planned, a worn patch; the phase of the building), a step per
// frame, never while nothing changed. The old map stays until the new one is done.
//   BODENECHT.neu()      work it out again (soon)        BODENECHT.jetzt()   { n, ms, max, gaenge, haeuser, offen } (tests)
//   BODENECHT.an(x, y)   [litter, trodden, tall, damp] 0–1 at a place (tests)      ?noboden   the lawn without it (compare)
import { QS } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { bldRects } from '../core/geo.js';
import { KERN } from '../core/kern.js';
import { HAEPPCHEN } from '../core/haeppchen.js'; // v26-fluss
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from './stream_geo.js';
import { HEUTEFIX } from './heute_frueh.js';
import { FENCES } from './fences.js';
import { footHideApply, GRASS, gravelMask, inPoly } from './grass.js';
import { BODENREIN } from './boden_rein.js';
import { BODENGLSL } from './boden_glsl.js';
export const BODENECHT = (() => {
  const S = {
    an: !QS.has('noboden'),
    n: 0,
    ms: 0,
    schritt: null,
    faellig: 0,
    alt: '',
    A: null,
    K: null,
    gaenge: 0,
    haeuser: 0,
  };
  const G = STREAM.GARTEN,
    mitte = [0, 1].map(i => (Math.min(...G.map(q => q[i])) + Math.max(...G.map(q => q[i]))) / 2),
    // (a hundred metres are a texel to the hand's breadth; a plot longer than that wants to be in it whole)
    halb = Math.max(50, Math.ceil(Math.max(...[0, 1].flatMap(i => G.map(q => Math.abs(q[i] - mitte[i])))) + 3)),
    KASTEN = { x0: Math.round(mitte[0]) - halb, y0: Math.round(mitte[1]) - halb, s: 2 * halb };
  // (planer: SITE.wieseHoch, true or how strongly) What was sown and what is mown, in the order in which one goes over the other (gbau/gb_3d.js window.SITE_KLASSE: 31 a flower
  // meadow, 4 a hay meadow, 1 lawn, also a way mown through a meadow). The blades round the camera know it already; from above, where there are none, a meadow was as green as the lawn
  const HEU = { 31: [0.25, 0.85], 4: [0.2, 0.7] };
  const wuchs = () => {
    const wie = +((window.SITE || {}).wieseHoch || 0);
    BODENGLSL.U.uBoJ.value.z = wie;
    return ((wie && window.SITE_KLASSE) || []).map(({ r, k }) => {
      const [ux, uy] = [Math.sin((r.az * Math.PI) / 180), Math.cos((r.az * Math.PI) / 180)],
        ecke = (i, j) => [r.c[0] + i * r.hx * ux - j * r.hy * uy, r.c[1] + i * r.hx * uy + j * r.hy * ux],
        [hoch, trocken] = (HEU[k & 31] || [0, 0]).map(v => v * wie);
      return { P: r.P || [ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1)], hoch, trocken };
    });
  };
  // metres from the brook's bank (0 in the ditch); where it runs in a pipe there is none
  const bach = (x, y) => {
    for (const a of [0, 6]) if (STREAM.inDitch(x, y, a)) return Math.max(0, Math.abs(STREAM.across(x, y)) - STREAM.WT);
    return 6;
  };
  const kasten = P => {
    const xs = P.map(q => q[0]),
      ys = P.map(q => q[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  // metres from the outline of a free form, negative inside; 9: further than one cares about
  function vomFleck(F, x, y) {
    const [xa, ya, xb, yb] = F.k;
    if (x < xa - 1.4 || y < ya - 1.4 || x > xb + 1.4 || y > yb + 1.4) return 9;
    let d = 9;
    F.P.forEach((p, i) => {
      const q = F.P[(i + 1) % F.P.length];
      d = Math.min(d, BODENREIN.zurStrecke(x, y, p[0], p[1], q[0], q[1]));
    });
    return inPoly(x, y, F.P) ? -d : d;
  }
  function sammle() {
    const ph = window.PHASE | 0,
      H = [],
      T = [], // [door, building]
      B = window.BUILD || {};
    for (const k in B) {
      if (B[k].weg || (k === 'garage' && !GRASS.garageDa())) continue;
      const L = bldRects(B[k]).map(r => ({ ...r, offen: k === 'carport', key: k }));
      H.push(...L);
      for (const e of B[k].doors || []) {
        const d = window.DOORS && window.DOORS[e.key];
        if (!d || d.label || !Number.isFinite(d.hx) || !Number.isFinite(d.hy)) continue;
        // (a door in a wall, not one of a cupboard: near the outline; the caravan's stands inside the carport)
        const r = L.reduce((a, q) =>
          Math.abs(BODENREIN.vomHaus(q, d.hx, d.hy)) < Math.abs(BODENREIN.vomHaus(a, d.hx, d.hy)) ? q : a
        );
        if (r.offen || Math.abs(BODENREIN.vomHaus(r, d.hx, d.hy)) < 0.5)
          T.push([BODENREIN.vorTuer(r, d.hx, d.hy, 0.55), k]);
      }
    }
    // the slab with what stands on it: the old garage or (from phase 1) the pavilion's gravel bed
    const P = GRASS.platz();
    H.push({ ...P, key: 'platte' });
    const Q = ph ? LAGE.nach(7.45, 3.1) : LAGE.nach(2.0, 4.75);
    T.push([Q, 'platte']);
    // worn patches their owners keep (before the garage). What the planner has put there: tufts at its edge, and one walks round it unless it is
    // as narrow as a path; `frisch` (natur-aussen: a chair, a lantern put on the lawn a moment ago) leaves the ground as it is.
    // A free form (a drawn way, a bed) keeps the grass out inside its own outline and has its own edge: nothing is worn round it – taken as its box
    // it left metres of bare earth beside every way of a style garden (V23a). One walks on a way and round a bed. How many metres of way a draft
    // lays is counted: who has ways walks on them
    let angelegt = 0;
    const formen = [],
      da = new Set();
    for (const q of GRASS.kahl()) {
      const geplant = /^gbau:/.test(q.id);
      if (geplant) da.add(q.id.split(':')[1]);
      if (q.P || q.PP) {
        const L = q.PP || [q.P];
        formen.push(...L.map(P => ({ P, weg: !!q.weg, k: kasten(P) })));
        if (q.weg)
          for (const P of L)
            P.forEach(
              (p, i) => (angelegt += Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]) / 2)
            );
      } else if (q.hx * q.hy > 0.2 && !q.frisch)
        // (natur-aussen: frisch – put on the lawn a moment ago)
        H.push({ ...q, blank: !geplant, schmal: geplant && Math.min(q.hx, q.hy) < 0.8 });
    }
    // the doors of planned houses (those that stand now: they keep the grass out)
    const neu = [];
    if (window.GB3D && window.GB3D.LIVE)
      for (const L of window.GB3D.LIVE.values()) {
        const f = L.B && L.B.foot;
        if (!f || !f.door || !da.has(String(L.it.id))) continue;
        const a = (L.it.az * Math.PI) / 180,
          x = (f.door[0] + f.door[1]) / 2,
          y = f.hy + (f.ver || 0) + 0.6;
        neu.push([L.it.x + x * Math.sin(a) - y * Math.cos(a), L.it.y + x * Math.cos(a) + y * Math.sin(a)]);
      }
    return { H, T, angelegt, formen, neu };
  }
  // the ways: from the gate to every door, from the slab over the meadow to the workshop, between the houses
  // (v26-fluss: in pieces – a new draft's ways held a picture up for a tenth of a second)
  function* plan() {
    const { H, T, angelegt, formen, neu: tuerNeu } = sammle(),
      tor = STREAM.bridgeGardenEnd,
      // (as they stand now, also after a draft has felled or moved one; before the planner is there: as at the start)
      baeume =
        window.GPLAN && window.GPLAN.site
          ? window.GPLAN.site().trees
          : HEUTEFIX.gemalt().map(t => [...LAGE.nach(t[0], t[1]), t[2], t[3]]),
      xs = G.map(q => q[0]),
      ys = G.map(q => q[1]),
      fest = H.filter(r => !r.blank && !r.offen && !r.schmal),
      beete = formen.filter(f => !f.weg),
      gelegt = formen.filter(f => f.weg);
    const frei = (x, y) => {
      if (!inPoly(x, y, G) && Math.hypot(x - tor[0], y - tor[1]) > 2.5) return -1; // nobody walks through the fence
      if (STREAM.inDitch(x, y, 0.3)) return STREAM.onBridge(x, y) ? 1 : -1;
      let d = 9;
      for (const r of fest) d = Math.min(d, BODENREIN.vomHaus(r, x, y));
      for (const f of beete) d = Math.min(d, vomFleck(f, x, y));
      for (const t of baeume) d = Math.min(d, Math.hypot(x - t[0], y - t[1]) - 0.35);
      return d;
    };
    const N = yield* BODENREIN.gaengeLauf({
        kasten: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1],
        frei,
        leicht: (x, y) =>
          (window.PHASE | 0 && gravelMask(x, y) > 0.3) || gelegt.some(f => vomFleck(f, x, y) < 0) ? 0.3 : 1, // a path that is made: one walks on it
      }),
      T1 = k => T.find(t => t[1] === k)?.[0],
      wege = [];
    const geh = (a, b, k) => {
      if (!a || !b) return null;
      const L = N.weg(a, b);
      // where a made path lies nothing is worn: only the pieces beside it
      let st = [];
      for (const p of L || []) {
        if (gelegt.length && gelegt.some(f => vomFleck(f, p[0], p[1]) < 0.15)) {
          if (st.length > 2) wege.push({ L: st, k });
          st = [];
        } else st.push(p);
      }
      if (st.length > 2) wege.push({ L: st, k });
      return L;
    };
    const haupt = geh(tor, T1('platte'), 0.66);
    for (const [p, k] of T)
      if (k !== 'platte' && k !== 'werkstatt') {
        yield;
        geh(k === 'bungalow' || k === 'carport' ? tor : T1('platte'), p, 0.5);
      }
    yield;
    // the workshop: to the middle of its open side
    const W = H.find(r => r.key === 'werkstatt');
    if (W) geh(T1('platte'), BODENREIN.vorTuer(W, ...T1('platte'), 0.9), 0.46);
    // a new house: a first faint track to its door
    for (const p of tuerNeu) geh(T1('platte'), p, 0.34);
    // (with a net of ways in the draft the trodden tracks and the wheel marks of today have grown over; „Vorher“ shows them again)
    if (angelegt > 20) return { H, T, baeume, wege: [], reifen: [] };
    return { H, T, baeume, wege, reifen: haupt ? BODENREIN.reifen(haupt) : [] };
  }
  function pfosten(H) {
    const P = [];
    for (const r of H) {
      if (!r.offen) continue;
      const a = (r.az * Math.PI) / 180,
        [ux, uy, vx, vy] = [Math.sin(a), Math.cos(a), -Math.cos(a), Math.sin(a)];
      for (const i of [-1, 0, 1])
        for (const j of [-1, 1])
          P.push([
            r.c[0] + (r.hx - 0.35) * i * ux + (r.hy - 0.35) * j * vx,
            r.c[1] + (r.hx - 0.35) * i * uy + (r.hy - 0.35) * j * vy,
          ]);
    }
    return P;
  }
  // a step a frame: the ways, then the map in parts (ms: all of them, max: the longest)
  function* arbeit() {
    let t0 = performance.now(),
      ms = 0,
      max = 0;
    const pause = () => {
      const d = performance.now() - t0;
      ms += d;
      max = Math.max(max, d);
    };
    const G0 = plan();
    let p = G0.next();
    while (!p.done) {
      pause();
      yield;
      t0 = performance.now();
      p = G0.next();
    }
    p = p.value;
    pause();
    yield;
    t0 = performance.now();
    const G1 = BODENREIN.stufen({
      n: BODENGLSL.N,
      kasten: KASTEN,
      garten: G,
      haeuser: p.H,
      gaenge: p.wege,
      tueren: p.T.map(t => t[0]),
      reifen: p.reifen,
      baeume: p.baeume,
      zaeune: FENCES.map(f => f.pts).filter(q => q && q.length > 1),
      pfosten: pfosten(p.H),
      bach,
      wuchs: wuchs(),
    });
    let r = G1.next();
    while (!r.done) {
      pause();
      yield;
      t0 = performance.now();
      r = G1.next();
    }
    pause();
    yield;
    t0 = performance.now();
    S.A = r.value;
    BODENGLSL.setze(S.A, KASTEN);
    pause();
    Object.assign(S, {
      ms: Math.round(ms),
      max: Math.round(max),
      n: S.n + 1,
      gaenge: p.wege.length,
      haeuser: p.H.length,
    });
    markDirty();
  }
  function neu(warte = 0.35) {
    S.faellig = Math.max(S.faellig, warte);
  }
  let baumKey = null,
    zaunZahl = -1,
    phase = -1;
  function tick(dt) {
    if (!S.an) return;
    if (FENCES.length !== zaunZahl) {
      zaunZahl = FENCES.length;
      neu();
    }
    const bk = window.GBBEST ? window.GBBEST.baumKey : '';
    if (bk !== baumKey) {
      baumKey = bk;
      neu(1);
    }
    if ((window.PHASE | 0) !== phase) {
      const erst = phase < 0;
      phase = window.PHASE | 0;
      if (!erst) footHideApply(); // (what grew round the pavilion's place, garden/grass.js)
      neu();
    }
    if (S.schritt) {
      // (v26-fluss: small steps, as many a picture as fit into six ms, more where a picture takes long)
      const t0 = performance.now(),
        zeit = HAEPPCHEN.ms(6);
      while (S.schritt && performance.now() - t0 < zeit) if (S.schritt.next().done) S.schritt = null;
      markDirty();
    } else if (S.faellig > 0 && (S.faellig -= dt) <= 0) S.schritt = arbeit();
  }
  if (S.an) {
    KERN.tick(tick, 'garden/boden_echt');
    // whoever listens to the footprints goes on doing so (bewuchs/bewuchs.js)
    const vor = GRASS.onFoot;
    GRASS.onFoot = () => {
      if (vor) vor();
      neu();
    };
    neu(0.01);
  }
  const an = (x, y) => {
    const n = BODENGLSL.N,
      i = Math.floor(((x - KASTEN.x0) / KASTEN.s) * n),
      j = Math.floor(((y - KASTEN.y0) / KASTEN.s) * n);
    if (!S.A || i < 0 || j < 0 || i >= n || j >= n) return null;
    return [0, 1, 2, 3].map(c => Math.round((S.A[4 * (j * n + i) + c] / 255) * 100) / 100);
  };
  return {
    neu,
    an,
    jetzt: () => ({
      an: S.an,
      n: S.n,
      ms: S.ms,
      max: S.max,
      gaenge: S.gaenge,
      haeuser: S.haeuser,
      offen: !!S.schritt || S.faellig > 0,
    }),
  };
})();
window.BODENECHT = BODENECHT;
