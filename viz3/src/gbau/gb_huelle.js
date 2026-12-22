// ===================== echt-bauen umbau: windows, doors and passages in the walls of a building of today, in a draft (GBHUELLE) =====================
// Falko, 22.12.2026: „Umbauten in jeglicher Form“ at his real buildings. A draft may close openings of a building of today and set new
// ones: GBAU.state.best.oeff = { [key]: { zu, neu } } (gbau/gb_huelle_rein.js: the format and the rules of the frame). Here the model takes
// it: garden/huelle.js builds the changed walls anew – outside and inside, colliders, door leaves, the step before a door – and gives back
// what stood there when the change is taken back. Applied by gbau/gb_bestand.js with every change of the draft, so „Rückgängig“, the
// drafts, copies, saving and „Vorher | Nachher“ carry it like the rest.
//   GBHUELLE.kann(key)          the building's walls are data (it can be opened)
//   GBHUELLE.waende(key)        its walls (also BUILD[key].waende): place in the garden, thickness, heights, openings of today, what stands
//                               before them
//   GBHUELLE.norm(u)            a draft's changes cleaned up, null for none
//   GBHUELLE.setze(u, weg)      apply them (weg(key): the building is taken away – its hull as built) → changed
//   GBHUELLE.aend(key)          the change applied now, or null       GBHUELLE.stand(key, c?)   the openings with it (default: the applied)
//   GBHUELLE.liste(u)           what the changes take; kosten(u): euro; listeText(u): their part of the material list
import { BUILD } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { HUELLE } from '../garden/huelle.js';
import { GBHREIN } from './gb_huelle_rein.js';
import { GBHWERK } from './gb_huelle_werk.js';
import { GBUMBAU } from './gb_umbau.js';
export const GBHUELLE = (() => {
  const R = GBHREIN;
  const AKT = {}, // key → { j: the change as text, c } applied now
    BAR = new Map(), // key → the worn patches under the steps before new doors, as text
    S = { n: 0, ms: 0 };
  const keys = () => HUELLE.keys().filter(k => BUILD[k]);
  const kann = k => !!BUILD[k] && HUELLE.keys().includes(k);
  const waende = k => (kann(k) ? HUELLE.waende(k) : null);
  for (const k of keys())
    if (!('waende' in BUILD[k])) Object.defineProperty(BUILD[k], 'waende', { get: () => waende(k), enumerable: false });
  function norm(u) {
    if (!u || typeof u !== 'object' || Array.isArray(u)) return null;
    const out = {};
    for (const k of keys()) {
      const c = u[k] ? R.norm(u[k], waende(k)) : null;
      if (c) out[k] = c;
    }
    return Object.keys(out).length ? out : null;
  }
  // the openings with a change, every new one with the height of its header (cm)
  function stand(k, c) {
    const W = waende(k);
    if (!W) return null;
    const ch = c === undefined ? (AKT[k] || {}).c || null : c;
    return R.stand(ch, W).map(e =>
      e.neu
        ? Object.assign(e, {
            sturz: R.sturz(
              W.find(q => q.id === e.w),
              e.b
            ).h,
          })
        : e
    );
  }
  function setze(u, weg) {
    const n = norm(u) || {},
      t0 = performance.now();
    let an = 0;
    for (const k of keys()) {
      const c = weg && weg(k) ? null : n[k] || null,
        j = JSON.stringify(c);
      if (((AKT[k] || {}).j || 'null') !== j) {
        // (what a draft painted or covered comes off first and goes on again: the model is read anew)
        GBUMBAU.huelle(k, () => HUELLE.baue(k, c ? stand(k, c) : null));
        if (c) AKT[k] = { j, c };
        else delete AKT[k];
        an++;
      }
      if (AKT[k]) HUELLE.festige(k);
      kahl(k);
    }
    if (an) {
      S.n++;
      S.ms = Math.round((performance.now() - t0) * 10) / 10;
      markDirty(true);
    }
    return an > 0;
  }
  // no grass through the step before a new door
  function kahl(k) {
    const L = HUELLE.stufen(k),
      j = JSON.stringify(L),
      alt = BAR.get(k) || '[]';
    if (j === alt || !window.GRASS || !window.GRASS.bare) return;
    const n = Math.max(L.length, JSON.parse(alt).length);
    for (let i = 0; i < n; i++) window.GRASS.bare('huelle:' + k + ':' + i, L[i] || null);
    BAR.set(k, j);
  }
  const aend = k => (AKT[k] ? JSON.parse(AKT[k].j) : null);
  // what a draft's changes take, building by building [{ key, name, was, zeilen, eur, std }] (gbau/gb_huelle_werk.js)
  const liste = u =>
    Object.entries(norm(u) || {}).map(([k, c]) => {
      const W = waende(k);
      return Object.assign(
        { key: k, name: BUILD[k].short, was: GBHWERK.was(W, c) },
        GBHWERK.bedarf(W, c, HUELLE.stil(k))
      );
    });
  const kosten = u => liste(u).reduce((s, e) => s + e.eur, 0);
  // … as a part of the timber and material list
  function listeText(u) {
    const de = v => (Number.isInteger(v) ? String(v) : (+v).toFixed(2).replace('.', ','));
    return liste(u)
      .map(
        e =>
          `Öffnungen im Bestand – ${e.name}: ${e.was}\n` +
          e.zeilen.map(z => `  ${z.teil}: ${z.bez} – ${de(z.menge)} ${z.einheit}`).join('\n') +
          `\n  Material etwa ${e.eur} €, Arbeit etwa ${e.std} Std. (angenommen)`
      )
      .join('\n\n');
  }
  // which wall of a building a point of the garden lies at, looking for the nearest one: { w: id, a, ab: metres outside its face } | null
  function wandBei(k, x, y) {
    let best = null;
    for (const W of waende(k) || []) {
      const L = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]) || 1,
        e = [(W.b[0] - W.a[0]) / L, (W.b[1] - W.a[1]) / L],
        t = (x - W.a[0]) * e[0] + (y - W.a[1]) * e[1],
        ab = (x - W.a[0]) * W.n[0] + (y - W.a[1]) * W.n[1],
        quer = Math.max(0, -t, t - L),
        d = Math.hypot(ab, quer);
      if (!best || d < best.d) best = { w: W.id, a: W.a0 + t, ab, d };
    }
    return best;
  }
  return { S, R, keys, kann, waende, norm, setze, stand, aend, wandBei, liste, kosten, listeText };
})();
window.GBHUELLE = GBHUELLE;
