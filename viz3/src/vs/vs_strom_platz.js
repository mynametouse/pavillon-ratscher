// ===================== natur-strom 13: where a device belongs (VSPLATZ) =====================
// What an electrician and a gardener would look at. The switchboard: a real wall at its back (not the opening between two rooms), no window behind it, room to
// stand before it, never in the room somebody sleeps in, not beside a stove. Where no room offers that it hangs outside at the house in a cupboard of its own:
// short cables, nobody hears it. The mower's dock: at the edge of the lawn, its back to a wall, two metres free before it. Read from the walls and openings the
// garden modules hand out (garden/site_base.js HAUSWAENDE, planned houses: gbau/gb_passung.js) and from the walker's colliders, which know every table.
//   VSPLATZ.setze({ typ, o }, N, frei)     { typ, x, y, az, o } or null – frei(P): does the caller's search leave this outline free (gg/gg_versorgung_ort.js)
//   VSPLATZ.anlehnen(it, items)            a switchboard drawn near a wall stands with its back to it; out of a closed room it gets its cupboard (changes it)
//   VSPLATZ.klein(rand)                    the small things of today and the doors as outlines, that nothing is set on them
//   VSPLATZ.laufwege()                     the strips people walk on: straight from door to door, to the garden gate
//   VSPLATZ.geplant(items, ohne)           what is planned as outlines (houses only by their walls)
//   VSPLATZ.S                              { ms, L, nein }: what the last search cost, its best places, why the others fell out (tests)
import { COL, DOORS } from '../core/geo.js';
import { phOk, toWorld } from '../game/walkable.js';
import { HAUSWAENDE, inLocal, INSIDE } from '../garden/site_base.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBPASSUNG } from '../gbau/gb_passung.js';
import { GBPASSREIN } from '../gbau/gb_passung_rein.js';
import { GBBEST } from '../gbau/gb_bestand.js';
export const VSPLATZ = (() => {
  const S = { ms: 0, L: [] };
  const RAUM = { w: 1.3, d: 0.5, h: 2.0 },
    SCHRANK = { w: 1.42, d: 0.56, h: 2.08 },
    VORN = 0.9; // room to stand before it and to open its doors
  const B0 = new Map(),
    bau = it => {
      if (it.id && dinge().includes(it)) return window.GBAU.built(it); // v26-haerte: built already (vs/vs_strom_orte.js)
      const k = it.typ + JSON.stringify(it.o || {});
      if (!B0.has(k)) {
        if (B0.size > 200) B0.clear();
        B0.set(k, GBBAU.build(it.typ, it.o || {}));
      }
      return B0.get(k);
    };
  const dinge = () => (window.GBAU && window.GBAU.state && window.GBAU.state.items) || [];
  const recht = (x, y, az, w, d) =>
    GBFORM.welt({ x, y, az }, [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ]);
  // two convex outlines overlap (by more than a hair)
  function trifft(P, Q, luft = 0.01) {
    for (const [A, B] of [
      [P, Q],
      [Q, P],
    ])
      for (let i = 0; i < A.length; i++) {
        const a = A[i],
          b = A[(i + 1) % A.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
          p = A.map(q => q[0] * n[0] + q[1] * n[1]),
          r = B.map(q => q[0] * n[0] + q[1] * n[1]);
        if (Math.max(...p) <= Math.min(...r) + luft || Math.max(...r) <= Math.min(...p) + luft) return false;
      }
    return true;
  }
  const kompass = (x, y) => ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360,
    diff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  // ---------------------------------------------------------------- what stands there ----------------------------------------------------------------
  // the walker's boxes round a place as outlines: { P, z0, z1, tag }
  function kaesten(x, y, r) {
    const L = [];
    for (const b of COL) {
      if (!phOk(b)) continue;
      const m = toWorld(b, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2),
        gr = Math.hypot(b[1] - b[0], b[3] - b[2]) / 2;
      if (Math.hypot(m[0] - x, m[1] - y) > r + gr) continue;
      L.push({
        P: [toWorld(b, b[0], b[2]), toWorld(b, b[1], b[2]), toWorld(b, b[1], b[3]), toWorld(b, b[0], b[3])],
        z0: b[4],
        z1: b[5],
        tag: b[6],
      });
    }
    return L;
  }
  const tueren = () =>
    Object.values(DOORS)
      .filter(d => d && Number.isFinite(d.hx) && (d.ph == null || d.ph <= (window.PHASE | 0)))
      .map(d => [
        d.hx + ((d.a && d.a[0]) || 0) * (d.w || 0.8) * 0.5,
        d.hy + ((d.a && d.a[1]) || 0) * (d.w || 0.8) * 0.5,
      ]);
  // the walls of a house of the graph N (vs/vs_kern.js)
  function waende(h, items) {
    const key = h.key || 'p:' + h.id,
      H = GBPASSUNG.haeuser(items, 0, bau).find(q => q.key === key && q.W.length);
    return H ? H.W : [];
  }
  const geschlossen = W => W.length > 2 && W.every(w => w.art === 'wand' || w.art === 'blech');
  // where a bed stands somebody sleeps: a large battery does not belong there
  function schlaf(h, items) {
    const drin = p => h.teile.some(f => GBFORM.drin(f, p[0], p[1]));
    if (COL.some(b => phOk(b) && b[6] === 'bed' && drin(toWorld(b, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2)))) return true;
    return items.some(it => /bett|matratze/i.test(it.typ) && drin([it.x, it.y]));
  }
  // planned things as outlines (houses only by their walls: one stands in them)
  const geplant = (items, ohne) =>
    items
      .filter(it => it.id !== ohne && it.typ !== 'leitung')
      .map(it => {
        const T = GBKAT.typ(it.typ),
          o = T && T.kind !== 'haus' && GBKAT.opts(it.typ, it.o);
        if (!o || /rasen|wiese/.test(it.typ)) return null;
        return o.f ? GBFORM.welt(it, GBFORM.umriss(o.f)) : recht(it.x, it.y, it.az, o.w, o.d);
      })
      .filter(Boolean);
  // the stretches of a wall without an opening lower than h, from its start
  function strecken(w, h) {
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      out = [];
    let x = 0.06;
    for (const q of [
      ...(w.oeff || []).filter(q => q.s < h).sort((p, r) => p.a - r.a),
      { a: len + 0.04, b: len + 0.1 },
    ]) {
      const rand = q.tuer ? 0.2 : 0.1;
      if (q.a - rand - x > 0.4) out.push([x, q.a - rand]);
      x = Math.max(x, q.b + rand);
    }
    return { len, out };
  }
  // the old garage's walls come without their gate (gbau/gb_passung.js): where nothing stops the walker at the height of a hand there is one. Its leaves
  // slide along the outside, so the whole wall stays free
  function tor(w, K) {
    if ((w.oeff || []).length) return false;
    const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      u = [(w.b[0] - w.a[0]) / l, (w.b[1] - w.a[1]) / l],
      W = K.filter(k => k.z0 < 0.6 && k.z1 > 1.3);
    let von = null,
      breit = 0;
    for (let s = 0.1; s < l; s += 0.1) {
      const x = w.a[0] + u[0] * s - w.n[0] * 0.05,
        y = w.a[1] + u[1] * s - w.n[1] * 0.05;
      if (W.some(k => GBFORM.abstand(k.P, x, y) > -0.08)) von = null;
      else {
        if (von === null) von = s;
        breit = Math.max(breit, s - von);
      }
    }
    return breit > 1.6;
  }
  // a basket, a bucket: who sets up a cupboard pushes it aside by a hand's breadth
  const ausweichen = k => {
    const seite = i => Math.hypot(k.P[i + 1][0] - k.P[i][0], k.P[i + 1][1] - k.P[i][1]);
    return k.z1 < 0.8 && !/wall|fence|stove|wood/.test(k.tag || '') && Math.max(seite(0), seite(1)) < 0.75
      ? 0.12
      : 0.01;
  };
  // ---------------------------------------------------------------- the switchboard ----------------------------------------------------------------
  // three ways to hang it: in a closed room, in a cupboard under an open roof, in a cupboard outside at a house. What a place costs is counted in metres of
  // trench: from where people live to it
  function zentrale(N, frei = () => true) {
    const heim = N.wohnen,
      items = N.items,
      G = geplant(items),
      T = tueren(),
      site = GPLAN.site(),
      nord = GPSUN.nord || 0,
      ofen = [...N.knoten.values()].filter(k => k.gewerk === 'waerme' && /ofen|kessel|herd|kamin/.test(k.art)),
      L = [];
    S.nein = {};
    const nein = (h, w, s, warum) => {
      const k = `${h.id} ${Math.round(kompass(w.n[0], w.n[1]))}° ${warum}`;
      (S.nein[k] = S.nein[k] || []).push(+s.toFixed(1));
    };
    for (const h of N.haus) {
      if (['greenhouse', 'carport', 'pavillon'].includes(h.key) || /gewaechs|carport/.test(h.typ || '')) continue;
      const W = waende(h, items);
      if (!W.length) continue;
      const zu = geschlossen(W),
        K = kaesten(h.p[0], h.p[1], 9),
        eng = K.filter(k => k.tag !== 'wall'),
        waerme = eng.filter(k => k.tag === 'stove'),
        bett = schlaf(h, items);
      for (const w of W) {
        if (w.art !== 'wand' && w.art !== 'blech') continue;
        if (h.key === 'garage' && tor(w, K)) continue;
        const n = w.n,
          l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
          u = [(w.b[0] - w.a[0]) / l, (w.b[1] - w.a[1]) / l];
        for (const art of [zu ? (bett ? '' : 'raum') : 'dach', zu ? 'aussen' : '']) {
          if (!art) continue;
          const innen = art !== 'aussen',
            M = art === 'raum' ? RAUM : SCHRANK,
            az = (kompass(innen ? -n[0] : n[0], innen ? -n[1] : n[1]) + 90) % 360,
            dick = innen ? dicke(w, u, K) : 0;
          for (const [p, q] of strecken(w, M.h).out)
            for (let s = p + M.w / 2, zuletzt = false; !zuletzt; s += 0.1) {
              if (s >= q - M.w / 2) [s, zuletzt] = [q - M.w / 2, true];
              if (s < p + M.w / 2 - 0.02) break; // (too short for it)
              const t = innen ? -(dick + 0.03 + M.d / 2) : 0.04 + M.d / 2,
                x = w.a[0] + u[0] * s + n[0] * t,
                y = w.a[1] + u[1] * s + n[1] * t,
                P = recht(x, y, az, M.w, M.d),
                V = GBFORM.welt({ x, y, az }, [[0, M.d / 2 + VORN / 2]])[0],
                F = recht(V[0], V[1], az, M.w * 0.8, VORN);
              if (!frei(P) || G.some(g => trifft(P, g))) {
                nein(h, w, s, 'belegt');
                continue;
              }
              const im = K.filter(
                k =>
                  k.z0 < M.h &&
                  k.z1 > 0.15 &&
                  (innen || k.tag !== 'wall') &&
                  k.tag !== 'base' &&
                  trifft(P, k.P, ausweichen(k))
              );
              if (im.length) {
                nein(h, w, s, art + ': ' + [...new Set(im.map(k => k.tag))].join(', '));
                continue;
              }
              // (outside the openings of the wall itself say where the door is)
              if (innen && T.some(d => GBFORM.abstand(P, d[0], d[1]) > -0.75)) {
                nein(h, w, s, 'Tür');
                continue;
              }
              if (
                innen &&
                (waerme.some(k => abstandP(P, k.P) < 1.2) || ofen.some(k => GBFORM.abstand(P, k.p[0], k.p[1]) > -1.4))
              ) {
                nein(h, w, s, 'Ofen');
                continue;
              }
              const vor = eng.filter(k => k.z0 < 1.6 && k.z1 > 0.3 && trifft(F, k.P)),
                voll = vor.length + G.filter(g => trifft(F, g)).length;
              if (voll > (art === 'raum' ? 1 : 0)) {
                nein(h, w, s, 'davor: ' + vor.map(k => k.tag).join(', '));
                continue;
              }
              let g =
                (h === heim ? 0 : 3 + Math.hypot(x - heim.p[0], y - heim.p[1])) +
                (art === 'raum' ? 0 : art === 'dach' ? 2 : 5) +
                voll * 1.5;
              if (innen && h.key === 'washhouse') g += 20; // (steam and splashes)
              if (innen && w.art === 'blech') g += 8; // (sheet metal: an oven in July)
              if (!innen) {
                if (site.boundary && !P.concat(F).every(e => GBFORM.drin(site.boundary, e[0], e[1]))) {
                  nein(h, w, s, 'Grenze');
                  continue;
                }
                if (site.trees.some(b => GBFORM.abstand(P, b[0], b[1]) > -0.5 || GBFORM.drin(F, b[0], b[1]))) {
                  nein(h, w, s, 'Baum');
                  continue;
                }
                if (site.buildings.some(b => b.key !== h.key && (trifft(P, b.foot) || trifft(F, b.foot)))) {
                  nein(h, w, s, 'Haus daneben');
                  continue;
                }
                // its head under the eaves
                const R = w.R,
                  hoch = R ? GBPASSREIN.unten(R, s - M.w / 2, s + M.w / 2, 0.12, M.d) : 9;
                if (hoch < M.h + 0.03) {
                  nein(h, w, s, 'Dach zu tief: ' + hoch.toFixed(2));
                  continue;
                }
                // cool is good for a battery: the shady side; not on the porch, not beside the front door
                const wahr = (kompass(n[0], n[1]) - nord + 360) % 360;
                g += diff(wahr, 180) < 60 ? 4 : diff(wahr, 0) < 70 ? 0 : 2;
                if (h.teile.some(f => GBFORM.drin(f, V[0], V[1]))) g += 4;
                g += Math.max(0, 2.2 - Math.min(9, ...T.map(d => Math.hypot(d[0] - x, d[1] - y)))) * 2;
              }
              // tidy: near a corner rather than in the middle of the wall
              g += Math.min(s - p, q - s) * 0.4;
              L.push({ g, x, y, az, haus: h.id, art, wand: W.indexOf(w), s });
            }
        }
      }
    }
    L.sort((a, b) => a.g - b.g);
    S.L = L.slice(0, 60);
    return L[0] || null;
  }
  const abstandP = (P, Q) => {
    const m = Q.reduce((s, q) => [s[0] + q[0] / Q.length, s[1] + q[1] / Q.length], [0, 0]);
    return Math.max(0, -GBFORM.abstand(P, m[0], m[1]) - 0.25);
  };
  // how thick a wall is: from its outer face inwards to where no wall is any more
  function dicke(w, u, K) {
    const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      W = K.filter(k => k.tag === 'wall');
    let best = 0;
    for (const f of [0.15, 0.35, 0.5, 0.65, 0.85]) {
      let letzt = 0;
      for (let t = 0.02; t < 0.42; t += 0.02) {
        const x = w.a[0] + u[0] * l * f - w.n[0] * t,
          y = w.a[1] + u[1] * l * f - w.n[1] * t;
        if (W.some(k => GBFORM.drin(k.P, x, y))) letzt = t;
        else if (letzt) break;
      }
      best = Math.max(best, letzt);
    }
    return best || 0.14;
  }
  // ---------------------------------------------------------------- the mower's dock ----------------------------------------------------------------
  // its back to a wall, two metres of lawn before it, a short cable; what is a door, a path, a bench stays free
  function dock(N, frei = () => true) {
    const M = { w: 0.6, d: 0.8, h: 0.35 },
      site = GPLAN.site(),
      items = N.items,
      G = geplant(items),
      KL = klein(0.3),
      quelle =
        [...N.knoten.values()].filter(k => k.gewerk === 'strom' && k.w && k.w.ac && !k.w.tragbar)[0] ||
        N.wohnen ||
        N.haus[0],
      L = [];
    if (!site.boundary || !quelle) return null;
    const imGarten = p => GBFORM.drin(site.boundary, p[0], p[1]) && GBFORM.abstand(site.boundary, p[0], p[1]) > 0.4,
      wiese = p =>
        imGarten(p) &&
        !(site.brook && site.brook(p[0], p[1]) < (site.ditch || 2) + 1.5) &&
        !site.buildings.some(b => GBFORM.drin(b.foot, p[0], p[1])) &&
        !site.trees.some(t => Math.hypot(t[0] - p[0], t[1] - p[1]) < 0.6) &&
        !G.some(g => GBFORM.drin(g, p[0], p[1]));
    const wege = (site.paths || []).map(p => p.pts || p).filter(w => Array.isArray(w) && Array.isArray(w[0]));
    for (const h of N.haus) {
      if (h.key === 'pavillon') continue;
      const W = waende(h, items),
        K0 = W.length ? kaesten(h.p[0], h.p[1], 9) : [],
        K = K0.filter(k => k.tag !== 'wall' && k.tag !== 'base');
      for (const w of W) {
        if (w.art !== 'wand' && w.art !== 'blech') continue;
        if (h.key === 'garage' && tor(w, K0)) continue;
        const n = w.n,
          l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
          u = [(w.b[0] - w.a[0]) / l, (w.b[1] - w.a[1]) / l],
          az = (kompass(n[0], n[1]) + 90) % 360;
        for (const [p, q] of strecken(w, 0.5).out)
          for (let s = p + 0.6; s <= q - 0.6; s += 0.25) {
            const t = 0.12 + M.d / 2,
              x = w.a[0] + u[0] * s + n[0] * t,
              y = w.a[1] + u[1] * s + n[1] * t,
              P = recht(x, y, az, M.w + 0.1, M.d),
              V = GBFORM.welt({ x, y, az }, [[0, M.d / 2 + 1.1]])[0],
              F = recht(V[0], V[1], az, 1.4, 2.2);
            if (!P.concat(F).every(imGarten) || !frei(P)) continue;
            if (K.some(k => k.z0 < 0.6 && (trifft(P, k.P) || trifft(F, k.P)))) continue;
            if ([...G, ...KL].some(g => trifft(P, g) || trifft(F, g))) continue;
            if (site.buildings.some(b => trifft(F, b.foot, 0.35))) continue;
            if (site.trees.some(b => GBFORM.abstand(P, b[0], b[1]) > -0.6 || GBFORM.drin(F, b[0], b[1]))) continue;
            if (wege.some(R => R.some((e, i) => i && GBFORM.fuss([x, y], R[i - 1], e).d < 0.9))) continue;
            // how much of the lawn lies before it
            let gut = 0;
            for (const r of [3, 5, 7])
              for (const a of [-50, -25, 0, 25, 50]) {
                const e = ((((az + 270) % 360) + a) * Math.PI) / 180;
                if (wiese([x + Math.sin(e) * r, y + Math.cos(e) * r])) gut++;
              }
            if (gut < 8) continue;
            const tuer = Math.min(9, ...(w.oeff || []).filter(e => e.tuer).map(e => Math.max(0, e.a - s, s - e.b)));
            L.push({
              g: Math.hypot(x - quelle.p[0], y - quelle.p[1]) + (15 - gut) * 0.7 + Math.max(0, 1.5 - tuer) * 4,
              x,
              y,
              az,
              haus: h.id,
              art: 'aussen',
            });
          }
      }
    }
    L.sort((a, b) => a.g - b.g);
    S.L = L.slice(0, 60);
    return L[0] || null;
  }
  // ---------------------------------------------------------------- a lamp ----------------------------------------------------------------
  // beside the path, from the gate towards the house, left and right in turn; the next one where it is still dark
  function leuchte(N, frei = () => true) {
    const site = GPLAN.site(),
      W = (site.paths || []).map(p => p.pts || p).filter(w => Array.isArray(w) && w.length > 1),
      G = geplant(N.items),
      KL = klein(0.1, true),
      ab = (site.pathW || 0.9) / 2 + 0.3,
      da = N.items.filter(it => it.typ === 'vs-licht').map(it => [it.x, it.y]);
    S.L = [];
    for (const w of W) {
      let s = 0,
        soll = 1.4,
        seite = 1;
      for (let i = 1; i < w.length; i++) {
        const l = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]),
          u = [(w[i][0] - w[i - 1][0]) / l, (w[i][1] - w[i - 1][1]) / l];
        for (; soll < s + l; soll += 0.5) {
          const t = soll - s;
          for (const q of [seite, -seite]) {
            const x = w[i - 1][0] + u[0] * t - u[1] * ab * q,
              y = w[i - 1][1] + u[1] * t + u[0] * ab * q,
              P = recht(x, y, 0, 0.3, 0.3);
            if (da.some(e => Math.hypot(e[0] - x, e[1] - y) < 3.4) || !frei(recht(x, y, 0, 3.6, 3.6))) continue;
            if (!GBFORM.drin(site.boundary, x, y) || GBFORM.abstand(site.boundary, x, y) < 0.4) continue;
            if (
              site.buildings.some(b => GBFORM.abstand(b.foot, x, y) > -0.35) ||
              site.trees.some(b => Math.hypot(b[0] - x, b[1] - y) < 0.7)
            )
              continue;
            if (W.some(R => R.some((e, k) => k && GBFORM.fuss([x, y], R[k - 1], e).d < ab - 0.15))) continue;
            if (
              [...G, ...KL].some(g => trifft(P, g)) ||
              kaesten(x, y, 0.5).some(k => k.tag !== 'base' && k.z0 < 0.6 && trifft(P, k.P))
            )
              continue;
            return { x, y, az: (kompass(u[1] * q, -u[0] * q) + 90) % 360, art: 'weg' };
          }
          if (Math.floor(soll / 3.5) % 2 !== (seite > 0 ? 0 : 1)) seite = -seite;
        }
        s += l;
      }
    }
    return null;
  }
  // ---------------------------------------------------------------- what is there today ----------------------------------------------------------------
  // small things of today as outlines (the fire place keeps its distance), and the ground before every door
  function klein(rand = 0.3, nurDinge = false) {
    const L = GBBEST.dinge()
      .filter(d => d && !d.weg && !d.fehlt && d.r && d.art !== 'zaun')
      .map(d => {
        const f = d.key === 'h:feuerstelle' && !nurDinge ? 2.2 : rand;
        return recht(d.r.c[0], d.r.c[1], d.r.az, 2 * (d.r.hx + f), 2 * (d.r.hy + f));
      });
    if (nurDinge) return L;
    for (const [key, W] of Object.entries(HAUSWAENDE)) {
      const H = GBPASSUNG.haeuser([], 0, null).find(h => h.key === key && h.W.length);
      if (!H) continue;
      W.forEach((_, i) => {
        const w = H.W[i];
        if (!w) return;
        const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
          u = [(w.b[0] - w.a[0]) / l, (w.b[1] - w.a[1]) / l];
        for (const o of w.oeff || [])
          if (o.tuer) {
            const m = (o.a + o.b) / 2,
              x = w.a[0] + u[0] * m + w.n[0] * 1.3,
              y = w.a[1] + u[1] * m + w.n[1] * 1.3;
            L.push(recht(x, y, (kompass(w.n[0], w.n[1]) + 90) % 360, o.b - o.a + 0.6, 2.6));
          }
      });
    }
    return L;
  }
  // the ways people take: straight from door to door and to the garden gate, up to 26 m, round no corner – strips of 90 cm nothing is set on
  function laufwege() {
    const site = GPLAN.site(),
      Z = [],
      vor = (w, m, d) => {
        const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
        return [0, 1].map(k => w.a[k] + ((w.b[k] - w.a[k]) / l) * m + w.n[k] * d);
      };
    for (const h of GBPASSUNG.haeuser([], 0, null)) {
      if (h.key === 'pavillon') continue;
      const K = h.key === 'garage' && h.W.length ? kaesten(...mitteP(h.P), 9) : [];
      for (const w of h.W) {
        for (const o of w.oeff || []) if (o.tuer) Z.push(vor(w, (o.a + o.b) / 2, 0.9));
        if (K.length && tor(w, K)) Z.push(vor(w, Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) / 2, 0.9));
      }
    }
    for (const b of site.buildings) if (b.key === 'carport') Z.push(mitteP(b.foot));
    const G = (site.paths || []).map(q => q.pts || q).filter(q => Array.isArray(q) && Array.isArray(q[0]))[0];
    if (G) Z.push(G[0].slice(0, 2));
    const L = [];
    for (let i = 0; i < Z.length; i++)
      for (let j = i + 1; j < Z.length; j++) {
        const [a, b] = [Z[i], Z[j]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 2 || l > 26) continue;
        let frei = true;
        for (let t = 0; frei && t <= l; t += 0.5) {
          const x = a[0] + ((b[0] - a[0]) * t) / l,
            y = a[1] + ((b[1] - a[1]) * t) / l;
          frei = !site.buildings.some(q => q.key !== 'carport' && GBFORM.abstand(q.foot, x, y) > -0.2);
        }
        if (frei) L.push(recht((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, kompass(b[0] - a[0], b[1] - a[1]), l, 0.9));
      }
    return L;
  }
  const mitteP = P => P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]);
  // ---------------------------------------------------------------- set, drawn ----------------------------------------------------------------
  function setze(d, N, frei) {
    const t0 = performance.now(),
      p =
        d.typ === 'vs-zentrale'
          ? zentrale(N, frei)
          : d.typ === 'vs-maeher'
            ? dock(N, frei)
            : d.typ === 'vs-licht'
              ? leuchte(N, frei)
              : null;
    S.ms = Math.round(performance.now() - t0);
    if (!p) return null;
    const o = Object.assign({}, d.o);
    if (d.typ === 'vs-zentrale' && p.art !== 'raum') o.schrank = true;
    const r = v => Math.round(v * 1000) / 1000;
    return { typ: d.typ, x: r(p.x), y: r(p.y), az: Math.round(p.az * 100) / 100, o };
  }
  // drawn by hand: the nearest wall within reach takes it, on the side it was drawn to
  function anlehnen(it, items = dinge()) {
    const alt = [it.x, it.y, it.az, !!(it.o && it.o.schrank)].join('|');
    let best = null,
      raum = false;
    for (const H of GBPASSUNG.haeuser(items, 0, bau)) {
      if (['greenhouse', 'pavillon'].includes(H.key)) continue;
      const drin = GBFORM.drin(H.P, it.x, it.y);
      if (!H.W.length) {
        // (another part of a house: a room when the house is a closed one)
        const da = HAUSWAENDE[H.key];
        if (drin && da && geschlossen(da) && imZimmer(it.x, it.y)) raum = true;
        continue;
      }
      const zu = geschlossen(H.W);
      if (drin && zu && (imZimmer(it.x, it.y) || String(H.key).startsWith('p:') || H.key === 'garage')) raum = true;
      let K = null;
      for (const w of H.W) {
        if (w.art !== 'wand' && w.art !== 'blech') continue;
        const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
          u = [(w.b[0] - w.a[0]) / l, (w.b[1] - w.a[1]) / l],
          s = (it.x - w.a[0]) * u[0] + (it.y - w.a[1]) * u[1],
          t = (it.x - w.a[0]) * w.n[0] + (it.y - w.a[1]) * w.n[1],
          innen = t < 0;
        if (s < -0.3 || s > l + 0.3 || Math.abs(t) > 1.15) continue;
        const M = innen && zu ? RAUM : SCHRANK;
        K = K || kaesten(it.x, it.y, 9);
        const soll = innen ? -(dicke(w, u, K) + 0.03 + M.d / 2) : 0.04 + M.d / 2,
          R = strecken(w, M.h).out.filter(e => e[1] - e[0] >= M.w - 0.05);
        if (!R.length) continue;
        const e = R.map(([p, q]) => Math.max(p + M.w / 2, Math.min(q - M.w / 2, s))).sort(
            (a, b) => Math.abs(a - s) - Math.abs(b - s)
          )[0],
          g = Math.abs(t - soll) + Math.abs(e - s);
        if (g > 0.8 || (best && g >= best.g)) continue;
        best = {
          g,
          x: w.a[0] + u[0] * e + w.n[0] * soll,
          y: w.a[1] + u[1] * e + w.n[1] * soll,
          az: (kompass(innen ? -w.n[0] : w.n[0], innen ? -w.n[1] : w.n[1]) + 90) % 360,
          schrank: !(innen && zu),
        };
      }
    }
    const o = Object.assign({}, it.o);
    if (best) {
      it.x = Math.round(best.x * 1000) / 1000;
      it.y = Math.round(best.y * 1000) / 1000;
      it.az = Math.round(best.az * 100) / 100;
    }
    if (best ? best.schrank : !raum) o.schrank = true;
    else delete o.schrank;
    it.o = o;
    return alt !== [it.x, it.y, it.az, !!o.schrank].join('|');
  }
  const imZimmer = (x, y) => INSIDE.some(i => i.b && inLocal(i.b, x, y, i.hx, i.hy, i.ox, i.oy));
  return {
    setze,
    zentrale,
    dock,
    anlehnen,
    klein,
    laufwege,
    geplant,
    trifft,
    recht,
    kaesten,
    waende,
    strecken,
    geschlossen,
    schlaf,
    kompass,
    S,
    RAUM,
    SCHRANK,
  };
})();
window.VSPLATZ = VSPLATZ;
