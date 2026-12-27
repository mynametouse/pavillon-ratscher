// ===================== planer: the packet of a property as the idea generator reads a plot (ideenOrt, pure) =====================
// gbau/gb_ideen.js lays whole gardens onto a plot. What it wants to know of one (gg/gg_ideen.js site0(), viz3/test/unit/fixtures/garten_site0.json) is made here of the
// packet: border, the houses with the door one steps out of into the garden, ways, water, trees, what stands around, the gate, the street, the neighbours, the fences.
// A plain object: it goes to the worker as it is (gbau/gb_entwurf.js).
import { GBFORM } from '../gbau/gb_form.js';
import { ortVon } from './grund_ort.js';
const r2 = v => Math.round(v * 100) / 100,
  paar = p => [r2(p[0]), r2(p[1])];
const zurStrecke = (p, a, b) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1))),
    q = [a[0] + ux * t, a[1] + uy * t];
  return { q, d: Math.hypot(p[0] - q[0], p[1] - q[1]) };
};
// the nearest place on a line
const naechste = (p, L, zu) => {
  let m = { d: Infinity, q: null };
  for (let i = zu ? 0 : 1; i < L.length; i++) {
    const k = zurStrecke(p, L[(i + L.length - 1) % L.length], L[i]);
    if (k.d < m.d) m = k;
  }
  return m;
};
// a point every s metres along a line
function schritte(L, s) {
  const out = [];
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / s));
    for (let k = 0; k < n; k++)
      out.push([a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n]);
  }
  return out;
}
// ---------------- the doors: where the packet knows them, else in the middle of the wall with the most garden before it ----------------
function tuerVon(foot, grenze, hindernis) {
  let best = null;
  const innen = GBFORM.inhalt(foot) > 0 ? 1 : -1; // (which way round it is drawn)
  foot.forEach((a, i) => {
    const b = foot[(i + 1) % foot.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1.6) return;
    const n = [((b[1] - a[1]) / l) * innen, (-(b[0] - a[0]) / l) * innen],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let weit = 0;
    for (let d = 1; d < 40; d++) {
      const p = [m[0] + n[0] * d, m[1] + n[1] * d];
      if (!GBFORM.drin(grenze, ...p) || hindernis.some(H => GBFORM.drin(H, ...p))) break;
      weit = d;
    }
    // (a long wall before an equally long view; the south side before the others)
    const wert = Math.min(weit, 25) + Math.min(l, 12) * 0.3 - n[1] * 1.5;
    if (weit >= 1 && (!best || wert > best.wert))
      best = { wert, x: r2(m[0]), y: r2(m[1]), ax: r2(m[0] + n[0] * 1.3), ay: r2(m[1] + n[1] * 1.3) };
  });
  return best;
}
export function ideenOrt(p, S = ortVon(p)) {
  const U = p.umgebung || {},
    bd = p.grenze.map(paar),
    K = GBFORM.kasten(bd),
    nah = (q, m) => q[0] > K[0] - m && q[0] < K[1] + m && q[1] > K[2] - m && q[1] < K[3] + m,
    eigen = S.haeuser.filter(h => !h.nachbar),
    dinge = t => p.bestand.filter(d => d.typ === t),
    [cx, cy] = GBFORM.mitte(bd);
  // the street: the nearest way of the surroundings, as far as it lies near
  const strassen = (U.wege || []).filter(w => w.linie).map(w => ({ w, d: naechste([cx, cy], w.linie).d }));
  strassen.sort((a, b) => a.d - b.d);
  const lane = strassen.length
    ? schritte(strassen[0].w.linie, 8)
        .filter(q => nah(q, 40))
        .map(paar)
    : [];
  // the gate: that of a fence, else where a way of the garden meets the border, else the place of the border nearest to the street
  const amRand = q => naechste(q, bd, true);
  let gate = null;
  for (const z of S.zaeune)
    if (!gate && z.gate != null) {
      let s = z.gate;
      for (let i = 1; i < z.pts.length && !gate; i++) {
        const [a, b] = [z.pts[i - 1], z.pts[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s <= l) gate = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l];
        s -= l;
      }
    }
  if (!gate) for (const L of S.wege) for (const q of [L[0], L[L.length - 1]]) if (!gate && amRand(q).d < 1.2) gate = q;
  if (!gate) {
    let m = Infinity;
    for (const q of schritte([...bd, bd[0]], 1)) {
      const d = lane.length ? Math.min(...lane.map(s => Math.hypot(s[0] - q[0], s[1] - q[1]))) : -q[1];
      if (d < m) ((m = d), (gate = q));
    }
  }
  gate = paar(amRand(gate).q);
  const doors = [];
  for (const h of eigen) {
    const d = p.bestand.find(q => q.id === h.key),
      andere = [
        ...eigen.filter(q => q !== h).map(q => q.foot),
        ...dinge('wasser')
          .filter(w => w.umriss)
          .map(w => w.umriss),
      ],
      t = Array.isArray(d.tueren) && d.tueren.length ? null : tuerVon(h.foot, bd, andere);
    for (const q of d.tueren || [])
      if (Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.az)) {
        const a = (q.az * Math.PI) / 180;
        doors.push({
          key: h.key,
          name: h.name,
          x: r2(q.x),
          y: r2(q.y),
          ax: r2(q.x + Math.sin(a) * 1.3),
          ay: r2(q.y + Math.cos(a) * 1.3),
        });
      }
    if (t) doors.push({ key: h.key, name: h.name, x: t.x, y: t.y, ax: t.ax, ay: t.ay });
  }
  // the house first: gardens are planned from its door
  const rang = k => (/haus/i.test((S.haeuser.find(h => h.key === k) || {}).name || '') ? 0 : 1);
  doors.sort((a, b) => rang(a.key) - rang(b.key));
  // water: brooks as lines, ponds as places kept free
  const wasser = [...dinge('wasser'), ...(U.wasser || [])],
    baeche = wasser.filter(w => w.linie && w.linie.some(q => nah(q, 25))),
    teiche = wasser.filter(w => w.umriss && w.umriss.some(q => nah(q, 5))),
    bach = baeche[0];
  // walls and hedges: what stands in the garden, in pieces of a metre; where they run along the border the distances to it do
  const things = [];
  for (const d of [...dinge('mauer'), ...dinge('hecke')]) {
    const b = Math.max(0.3, (d.breite || (d.typ === 'hecke' ? 0.8 : 0.3)) / 2 + 0.1);
    for (const q of schritte(d.linie, 0.8))
      if (GBFORM.drin(bd, ...q)) things.push([r2(q[0] - b), r2(q[0] + b), r2(q[1] - b), r2(q[1] + b), d.typ]);
  }
  return {
    v: 1,
    phase: 0,
    nord: 0,
    ort: { lat: p.ort.lat, lon: p.ort.lon },
    boundary: bd,
    buildings: eigen.map(h => ({ key: h.key, name: h.name, g: h.g, h: h.h, foot: h.foot.map(paar) })),
    reserve: teiche.map((w, i) => ({
      key: 'teich' + (i || ''),
      name: 'Teich',
      g: 'm',
      h: 0.05,
      foot: w.umriss.map(paar),
    })),
    paths: S.wege.map(L => L.map(paar)),
    pathW: 0.6,
    bridge: null,
    bach: bach
      ? { line: bach.linie.map(paar), w: bach.breite || 1, ditch: r2((bach.breite || 1) / 2 + 0.4), wet: 6 }
      : { line: [], w: 0, ditch: 0, wet: 6 },
    trees: S.trees
      .filter(t => GBFORM.drin(bd, t[0], t[1]) || naechste(t, bd, true).d < 8)
      .map(t => [r2(t[0]), r2(t[1]), r2(t[2]), r2(t[3]), t[4] || null, null]),
    busch: [
      ...dinge('strauch').map(d => [r2(d.x), r2(d.y), r2(d.krone / 2), r2(d.hoehe || d.krone * 0.9)]),
      ...dinge('hecke').flatMap(d =>
        schritte(d.linie, 1).map(q => [...paar(q), r2((d.breite || 0.8) / 2), r2(d.hoehe || 1.6)])
      ),
    ],
    young: [],
    klein: [],
    things,
    doors,
    gate,
    lane,
    neigh: S.haeuser.filter(h => h.nachbar).map(h => h.foot.map(paar)),
    fences: S.zaeune.map(z => z.pts.map(paar)),
    orte: [],
  };
}
