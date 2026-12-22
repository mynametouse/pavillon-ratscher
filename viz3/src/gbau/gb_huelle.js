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
//   GBHUELLE.plaene(key, c)     how it is made, job by job (gbau/gb_huelle_plan.js): [{ id, titel, art, w, neu, alt, plan() }]
//   GBHUELLE.zeige(key, P, c)   while such a plan P is played (gg/gg_huelle_schau.js): the wall bare where its pieces stand, the building
//                               open at the top; null: as the draft has it
import { BUILD } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { HAUSWAENDE, worldOf } from '../garden/site_base.js';
import { HUELLE } from '../garden/huelle.js';
import { GBPASSUNG } from './gb_passung.js';
import { rebuildGrids } from '../game/walkable.js';
import { GBHREIN } from './gb_huelle_rein.js';
import { GBHPLAN } from './gb_huelle_plan.js';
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
        const dach = JSON.stringify([((AKT[k] || {}).c || {}).dach, (c || {}).dach]) !== '[null,null]';
        // (what a draft painted or covered comes off first and goes on again: the model is read anew)
        GBUMBAU.huelle(k, () => HUELLE.baue(k, c ? stand(k, c) : null, c ? c.dach : null));
        if (c) AKT[k] = { j, c };
        else delete AKT[k];
        fuerAnbauten(k, dach);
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
  // what is built on leans on these walls (gbau/gb_passung.js): their openings as they are now – a room before a door opens its back wall
  // there – and, with another roof, their shape measured anew
  function fuerAnbauten(k, dach) {
    const d0 = BUILD[k].descs[0],
      b0 = { c: d0.c0, az: d0.az0 },
      L = waende(k),
      st = AKT[k] ? stand(k) : null;
    for (const e of HAUSWAENDE[k] || []) {
      if (!e.oeff0) e.oeff0 = e.oeff;
      if (!st) {
        e.oeff = e.oeff0;
        continue;
      }
      const le = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) || 1,
        d = [(e.b[0] - e.a[0]) / le, (e.b[1] - e.a[1]) / le],
        r4 = v => Math.round(v * 1e4) / 1e4;
      e.oeff = st
        .flatMap(o => {
          const W = L.find(q => q.id === o.w),
            ort = a => (W.run === 'x' ? worldOf(b0, a, W.aus) : worldOf(b0, W.aus, a)),
            P = [ort(o.a - o.b / 2), ort(o.a + o.b / 2)].map(p => [p[0] - e.a[0], p[1] - e.a[1]]),
            t = P.map(p => p[0] * d[0] + p[1] * d[1]).sort((x, y) => x - y);
          // (in this wall's line, not only parallel to it)
          if (P.some(p => Math.abs(p[0] * e.n[0] + p[1] * e.n[1]) > 0.02) || t[0] < -0.01 || t[1] > le + 0.01)
            return [];
          return [{ a: r4(t[0]), b: r4(t[1]), s: o.s, h: o.h, tuer: R.istTuer(o.art) }];
        })
        .sort((p, q) => p.a - q.a);
    }
    if (dach) GBPASSUNG.neu(k);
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
  function plaene(k, c) {
    const ch = norm({ [k]: c }),
      W = waende(k);
    if (!ch) return [];
    const H = Object.assign({ haus: BUILD[k].short }, HUELLE.stil(k));
    return GBHPLAN.auftraege(W, ch[k]).map(j =>
      Object.assign({ titel: GBHPLAN.titel(W, ch[k], j), plan: () => GBHPLAN.plan(W, ch[k], j, H) }, j)
    );
  }
  function zeige(k, P, c) {
    const ch = P ? (norm({ [k]: c }) || {})[k] || null : (AKT[k] || {}).c || null;
    HUELLE.offen(k, null);
    GBUMBAU.huelle(k, () =>
      P
        ? HUELLE.baue(
            k,
            stand(k, ch).filter(e => !(e.neu && e.id === P.neu)),
            ch ? ch.dach : null,
            P.feld
          )
        : HUELLE.baue(k, ch ? stand(k, ch) : null, ch ? ch.dach : null)
    );
    if (P) HUELLE.offen(k, Math.max(...waende(k).flatMap(W => W.zw.map(p => p[1]))) + 0.04);
    if (ch) HUELLE.festige(k);
    rebuildGrids();
    markDirty(true);
  }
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
  return { S, R, keys, kann, waende, norm, setze, stand, aend, wandBei, liste, kosten, listeText, plaene, zeige };
})();
window.GBHUELLE = GBHUELLE;
