// ===================== planer: the packet of a property as the idea generator reads a plot (ideenOrt, pure) =====================
// gbau/gb_ideen.js lays whole gardens onto a plot. What it wants to know of one (gg/gg_ideen.js site0(), viz3/test/unit/fixtures/garten_site0.json) is made here of the
// packet: border, the houses with the door one steps out of into the garden, ways, water, trees, what stands around, the gate, the street, the neighbours, the fences.
// A plain object: it goes to the worker as it is (gbau/gb_entwurf.js).
import { GBFORM } from '../gbau/gb_form.js';
import { drehsinn, naechste, ortVon, paar, schritte, strasseVon, torVon } from './grund_ort.js';
import { ENTWLAGE } from './entwuerfe/entw_lage.js';
import { ORTSRECHT } from './klima/ortsrecht.js';
const r2 = v => Math.round(v * 100) / 100;
// ---------------- the doors: where the packet knows them, else in the middle of the wall with the most garden before it ----------------
function tuerVon(foot, grenze, hindernis) {
  let best = null;
  const innen = drehsinn(foot);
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
    lane = strasseVon(p),
    gate = torVon(p, S, lane);
  const doors = [];
  for (const h of eigen) {
    const d = p.bestand.find(q => q.id === h.key),
      andere = [
        ...eigen.filter(q => q !== h).map(q => q.foot),
        ...dinge('wasser')
          .filter(w => w.umriss)
          .map(w => w.umriss),
      ],
      // (as the house was built; one somebody has only set, or says is not there, knows no wall yet)
      T = (d.tueren || []).filter(q => !q.weg && Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.az)),
      t = T.length || (d.tueren || []).some(q => q.weg && q.art === 'terrasse') ? null : tuerVon(h.foot, bd, andere); // prettier-ignore
    for (const q of T) {
      const a = (q.az * Math.PI) / 180;
      doors.push({
        key: h.key,
        name: h.name,
        x: r2(q.x),
        y: r2(q.y),
        ax: r2(q.x + Math.sin(a) * (q.weit || 1.3)),
        ay: r2(q.y + Math.cos(a) * (q.weit || 1.3)),
        az: r2(q.az),
        art: q.art || 'tuer',
        ...(Number.isFinite(q.z) ? { z: r2(q.z) } : null),
      });
    }
    if (t) {
      const az = r2(((Math.atan2(t.ax - t.x, t.ay - t.y) * 180) / Math.PI + 360) % 360);
      doors.push({ key: h.key, name: h.name, x: t.x, y: t.y, ax: t.ax, ay: t.ay, az, art: 'terrasse' });
    }
  }
  // water: brooks as lines, ponds as places kept free
  const wasser = [...dinge('wasser'), ...(U.wasser || [])],
    baeche = wasser.filter(w => w.linie && w.linie.some(q => nah(q, 25))),
    teiche = wasser.filter(w => w.umriss && w.umriss.some(q => nah(q, 5))),
    bach = baeche[0];
  // walls and hedges: what stands in the garden, in pieces of a metre; where they run along the border the distances to it do
  const things = [];
  // (a fence only where it runs through the garden; its gate and the gaps between the pieces of a thin wall matter: ways would lead through there)
  for (const d of ENTWLAGE.linien(p)) {
    const b = Math.max(0.3, d.b / 2 + 0.1),
      s = Math.min(0.8, 1.4 * b);
    let weit = 0;
    for (let i = 1; i < d.L.length; i++) {
      const T = [d.L[i - 1], d.L[i]],
        l = Math.hypot(T[1][0] - T[0][0], T[1][1] - T[0][1]),
        S = schritte(T, s);
      S.forEach((q, k) => {
        if (d.tor !== undefined && Math.abs(weit + (l * (k + 0.5)) / S.length - d.tor) < 0.5 + b) return;
        if (d.typ === 'zaun' ? GBFORM.abstand(bd, ...q) > 0.8 : GBFORM.drin(bd, ...q))
          things.push([r2(q[0] - b), r2(q[0] + b), r2(q[1] - b), r2(q[1] + b), d.typ]);
      });
      weit += l;
    }
  }
  // the doors of houses right behind the border that open onto the plot: for a front garden alone that is the front door (entwurf/entwurf_vorn.js)
  const nachbartueren = (U.tueren || [])
    .filter(q => Number.isFinite(q.az) && q.art !== 'tor')
    .map(q => ({
      x: r2(q.x),
      y: r2(q.y),
      ax: r2(q.x + Math.sin((q.az * Math.PI) / 180) * 1.3),
      ay: r2(q.y + Math.cos((q.az * Math.PI) / 180) * 1.3),
      art: q.art,
    })) // prettier-ignore
    .filter(q => GBFORM.drin(bd, q.ax, q.ay) && (GBFORM.drin(bd, q.x, q.y) || GBFORM.abstand(bd, q.x, q.y) > -0.7));
  return {
    v: 1,
    phase: 0,
    nord: 0,
    formen: true, // (the ground can be shaped here: grund/formen/ – then the engine offers a garden with a hollow for the rain)
    ort: { lat: p.ort.lat, lon: p.ort.lon, hoehe: p.ort.hoehe, bundesland: p.ort.bundesland, boden: p.boden },
    boundary: bd,
    buildings: eigen.map(h => ({ key: h.key, name: h.name, g: h.g, h: h.h, foot: h.foot.map(paar) })),
    reserve: teiche.map((w, i) => ({
      key: 'teich' + (i || ''),
      name: 'Teich',
      art: w.art, // ('becken': a pool, entwurf/entwurf_teich.js)
      g: 'm',
      h: 0.05,
      // (a pond with few corners is laid out softly between them: bau/bau_boden.js)
      foot: (w.art === 'becken' || w.umriss.length > 24 ? w.umriss : GBFORM.kurve(w.umriss.map(paar), true, 0.7)).map(paar), // prettier-ignore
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
    // the house first, and of its doors the one into the garden: gardens are planned from there
    doors: ENTWLAGE.sortiert(doors, p),
    gate,
    lane,
    neigh: S.haeuser.filter(h => h.nachbar).map(h => h.foot.map(paar)),
    ...(nachbartueren.length ? { nachbartueren } : null),
    fences: S.zaeune.map(z => z.pts.map(paar)),
    orte: [],
    belag: ENTWLAGE.belag(p),
    wege: ENTWLAGE.wege(p),
    linien: ENTWLAGE.linien(p),
    boden: ENTWLAGE.boden(p),
    land: (p.ort || {}).bundesland || '',
    // what the maps know, as the packet holds it (docs/planer/karte.md): where water stands after a cloudburst, and land under protection or that a river floods
    ...(((p.nass || {}).flaechen || []).length ? { nass: p.nass } : null),
    ...(((p.schutz || {}).gebiete || []).length ? { schutz: p.schutz } : null),
    // … and whether it is a plot in a colony of allotments (gbau/gb_kleingarten.js)
    ...(p.kleingarten ? { kleingarten: p.kleingarten } : null),
    // beside a field or a pasture some states ask for twice the distance
    ...(ORTSRECHT.feld(schritte([...bd, bd[0]], 3), p) ? { feld: true } : null),
  };
}
