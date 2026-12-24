// ===================== natur versorgung: a place for every device (GGVSORT) =====================
// Finds where a device of a step can stand in the garden as it is: inside a building beside its furniture, in the sun away from the trees' shade, near the
// well, by the house. Reads the walker's colliders (they know every table and every stove), the site and the planned things; nothing is kept between calls.
//   GGVSORT.neu(N)                      a search over the graph N (vs/vs_kern.js) → F
//   F.setze({ typ, o, wo })             { x, y, az, typ, o } – and remembers it, so that the next one keeps clear of it
//   F.reihe({ typ, o, n, bei })         n modules in rows to the south where the winter sun reaches them → [{ x, y, az, typ, o }]; bei: near this point, else near the house
import { COL, DOORS } from '../core/geo.js';
import { phOk, toLocal } from '../game/walkable.js';
import { inLocal, INSIDE } from '../garden/site_base.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBZONEN } from '../gbau/gb_zonen.js';
import { GBAU } from '../gbau/gb_modus.js';
import { VSWORT } from '../vs/vs_waerme_ort.js'; // natur-waerme
export const GGVSORT = (() => {
  const rechteck = (x, y, az, w, d, rand = 0) =>
    GBFORM.welt({ x, y, az }, [
      [-w / 2 - rand, -d / 2 - rand],
      [w / 2 + rand, -d / 2 - rand],
      [w / 2 + rand, d / 2 + rand],
      [-w / 2 - rand, d / 2 + rand],
    ]);
  function neu(N) {
    const S = N.site,
      belegt = [], // outlines of what this search has set already
      stehen = N.items
        .filter(it => it.typ !== 'leitung')
        .map(it => {
          const T = GBKAT.typ(it.typ),
            o = GBKAT.opts(it.typ, it.o);
          return (
            o && {
              P: o.f
                ? GBFORM.welt(it, GBFORM.umriss(o.f))
                : rechteck(it.x, it.y, it.az, o.w, o.d + 2 * (o.veranda || 0)),
              haus: T.kind === 'haus',
              flach: /rasen|wiese/.test(it.typ),
            }
          );
        })
        .filter(Boolean),
      tueren = Object.values(DOORS)
        .filter(d => d && Number.isFinite(d.hx) && (d.ph == null || d.ph <= (window.PHASE | 0)))
        .map(d => [d.hx + ((d.a && d.a[0]) || 0) * 0.4, d.hy + ((d.a && d.a[1]) || 0) * 0.4]);
    // the colliders near a building or a place, once
    const nahe = (x, y, r) =>
      COL.filter(b => {
        if (!phOk(b) || b[5] < 0.12 || b[4] > 1.4) return false;
        const [lx, ly] = toLocal(b, x, y);
        return lx > b[0] - r && lx < b[1] + r && ly > b[2] - r && ly < b[3] + r;
      });
    const punkte = P => {
      const L = [];
      for (let i = 0; i <= 4; i++)
        for (let j = 0; j <= 4; j++) {
          const u = i / 4,
            v = j / 4;
          L.push([0, 1].map(c => (P[0][c] * (1 - u) + P[1][c] * u) * (1 - v) + (P[3][c] * (1 - u) + P[2][c] * u) * v));
        }
      return L;
    };
    const stoesst = (P, K) =>
      punkte(P).some(p =>
        K.some(b => {
          const [lx, ly] = toLocal(b, p[0], p[1]);
          return lx > b[0] && lx < b[1] && ly > b[2] && ly < b[3];
        })
      );
    const kreuzt = (P, Q) => {
      const A = GBFORM.kasten(P),
        B = GBFORM.kasten(Q);
      if (A[1] < B[0] || B[1] < A[0] || A[3] < B[2] || B[3] < A[2]) return false;
      return punkte(P).some(p => GBFORM.drin(Q, p[0], p[1])) || Q.some(p => GBFORM.drin(P, p[0], p[1]));
    };
    const merke = q => {
      const o = GBKAT.opts(q.typ, q.o);
      belegt.push(rechteck(q.x, q.y, q.az, o.w, o.d, 0.05));
      return q;
    };
    const achse = foot => {
      // the heading of the building's longest side
      let b = null;
      for (let i = 0; i < foot.length; i++) {
        const a = foot[i],
          c = foot[(i + 1) % foot.length],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (!b || l > b.l) b = { l, az: ((Math.atan2(c[0] - a[0], c[1] - a[1]) * 180) / Math.PI + 360) % 360 };
      }
      return b.az;
    };
    // inside a building: along its walls, clear of furniture and doors, the back to the wall
    function imHaus(typ, o, haus) {
      if (!haus) return null;
      const q = GBKAT.opts(typ, o),
        luft = GBKAT.typ(typ).vs.abstand || 0.12; // natur-waerme: a stove keeps its distance from the boards
      let best = null;
      for (const foot of haus.teile) {
        const az0 = achse(foot),
          K = nahe(haus.p[0], haus.p[1], 7).filter(b => Math.min(b[1] - b[0], b[3] - b[2]) > 0.02),
          B = GBFORM.kasten(foot);
        for (let x = B[0]; x <= B[1]; x += 0.15)
          for (let y = B[2]; y <= B[3]; y += 0.15) {
            const tief = GBFORM.abstand(foot, x, y);
            if (tief < q.d / 2 + luft || tief > q.d / 2 + luft + 0.33) continue;
            for (let k = 0; k < 4; k++) {
              const az = (az0 + k * 90) % 360,
                P = rechteck(x, y, az, q.w, q.d, 0.02),
                hinten = GBFORM.welt({ x, y, az }, [[0, -q.d / 2 - luft - 0.23]])[0];
              if (GBFORM.drin(foot, hinten[0], hinten[1])) continue; // the back is not at the wall
              if (P.some(p => GBFORM.abstand(foot, p[0], p[1]) < Math.max(0.09, luft - 0.05))) continue;
              if (belegt.some(b => kreuzt(P, b)) || stehen.some(s => !s.haus && kreuzt(P, s.P)) || stoesst(P, K))
                continue;
              const tuer = Math.min(9, ...tueren.map(t => Math.hypot(t[0] - x, t[1] - y)));
              if (tuer < 0.75) continue;
              const vorn = GBFORM.welt({ x, y, az }, [[0, q.d / 2 + 0.35]])[0],
                eng = stoesst(rechteck(vorn[0], vorn[1], az, q.w * 0.8, 0.5), K) ? 1 : 0,
                raum = INSIDE.some(i => inLocal(i.b, x, y, i.hx - 0.1, i.hy - 0.1, i.ox, i.oy)) ? 3 : 0, // in a room, not under the porch
                sparren = VSWORT.imWeg({ typ, o, x, y, az }, GBAU.state.items, S, GBAU.built) ? 1 : 0, // natur-waerme: its pipe goes between two rafters
                w = raum + Math.min(tuer, 2) - eng * 1.5 - tief * 0.5 - sparren;
              if (!best || w > best.w) best = { w, x, y, az };
            }
          }
      }
      return best && merke({ typ, o, x: best.x, y: best.y, az: best.az });
    }
    // the small things of today where they stand in this draft: young trees, benches, planks
    let KL = null;
    const klein = () =>
      (KL =
        KL ||
        GBBEST.dinge()
          .filter(d => d && !d.weg && !d.fehlt && d.r)
          .map(d => rechteck(d.r.c[0], d.r.c[1], d.r.az, 2 * d.r.hx, 2 * d.r.hy)));
    // outside: free ground between a and b metres from a point or a building
    const freiDraussen = (P, x = {}) => {
      if (P.some(p => !S.boundary || !GBFORM.drin(S.boundary, p[0], p[1]))) return false;
      if (S.boundary && P.some(p => GBFORM.abstand(S.boundary, p[0], p[1]) < 0.5)) return false;
      const c = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2];
      if (S.brook && S.brook(c[0], c[1]) < (x.bach || 3.5)) return false;
      for (const b of S.buildings || [])
        if (kreuzt(P, b.foot) || P.some(p => GBFORM.abstand(b.foot, p[0], p[1]) > -0.3)) return false;
      for (const t of S.trees || []) if (-GBFORM.abstand(P, t[0], t[1]) < 1) return false;
      // the garden's paths stay free over their whole width, wherever they cross the outline
      for (const p of S.paths || []) {
        const w = p.pts || p;
        if (!Array.isArray(w) || !Array.isArray(w[0])) continue;
        for (let i = 0; i < w.length - 1; i++) {
          if (GBFORM.fuss(c, w[i], w[i + 1]).d > 6) continue;
          const n = Math.max(1, Math.ceil(Math.hypot(w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]) / 0.3));
          for (let j = 0; j <= n; j++)
            if (
              GBFORM.abstand(
                P,
                w[i][0] + ((w[i + 1][0] - w[i][0]) * j) / n,
                w[i][1] + ((w[i + 1][1] - w[i][1]) * j) / n
              ) > -0.35
            )
              return false;
        }
      }
      if (belegt.some(b => kreuzt(P, b)) || stehen.some(s => !s.flach && kreuzt(P, s.P))) return false;
      if (klein().some(Q => kreuzt(P, Q))) return false;
      return !stoesst(P, nahe(c[0], c[1], 4));
    };
    function draussen(typ, o, um, von, bis, x = {}) {
      const q = GBKAT.opts(typ, o);
      let best = null;
      for (let r = von; r <= bis; r += 0.5)
        for (let w = 0; w < 360; w += 15) {
          const px = um[0] + r * Math.sin((w * Math.PI) / 180),
            py = um[1] + r * Math.cos((w * Math.PI) / 180),
            az = x.az ?? 90,
            P = rechteck(px, py, az, q.w, q.d, x.rand || 0.1);
          if (!freiDraussen(P, x)) continue;
          const g = r;
          if (!best || g < best.g) best = { g, x: px, y: py, az };
        }
      return best && merke({ typ, o, x: best.x, y: best.y, az: best.az });
    }
    // what throws shade: buildings, trees – bare ones let two thirds of the winter sun through
    const wurf = laub => {
      const L = [];
      for (const b of S.buildings || []) if (b.h) L.push({ foot: b.foot, h: b.h, v: 1 });
      for (const t of S.trees || [])
        L.push({ x: t[0], y: t[1], c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] }, v: laub });
      return L;
    };
    const HAUS = wurf(1).filter(k => k.foot),
      BAUM = wurf(1).filter(k => k.c);
    const licht = (x, y, mon, tag, laub) => {
      const h = GPSUN.shadeShare(x, y, 0.8, HAUS, 2026, mon, tag, 60).share,
        b = BAUM.length ? GPSUN.shadeShare(x, y, 0.8, BAUM, 2026, mon, tag, 60).share : 0;
      return (1 - h) * (1 - b * laub);
    };
    // the trade's own search knows roofs, walls and the shade of every month (vs/vs_strom_orte.js): the best place – a roof before the lawn when it brings
    // nearly as much; the lawn stays free that way
    // (natur-werkstrom: bei – where the cable has to go when it is not the house: the workshop)
    function platzStrom({ typ, o, bei }) {
      if (typ !== 'vs-modul' || !window.VSORTE || !window.VSORTE.suche) return null;
      // (natur-strom: modules set flat for the whole year are judged by the year)
      const ganz = !!o && o.winkel === 'jahr';
      let L = [];
      try {
        const q = GBKAT.opts(typ, o);
        L = window.VSORTE.suche({ zahl: +q.anz, produkt: q.produkt, nach: ganz ? 'jahr' : 'winter' }) || [];
      } catch (e) {
        console.warn('gg_versorgung_ort', e);
      }
      // the lawn near the house as this search finds it, judged by the trade's own sum
      const n0 = belegt.length,
        eig = reiheRasen({ typ, o, n: 1, bei })[0];
      belegt.length = n0;
      if (eig && window.VSORTE.frei({ typ, x: eig.x, y: eig.y, az: eig.az, o })) {
        const e = window.VSORTE.ertrag({ typ, x: eig.x, y: eig.y, az: eig.az, o });
        if (e) L.push({ art: 'boden', x: eig.x, y: eig.y, az: eig.az, o: {}, monat: e.monat });
      }
      const frei = L.filter(p => {
        const q = GBKAT.opts(typ, Object.assign({}, o, p.o)),
          P = rechteck(p.x, p.y, p.az, q.w, q.d, -0.05);
        return !belegt.some(b => kreuzt(P, b)) && !stehen.some(s => !s.flach && !s.haus && kreuzt(P, s.P));
      });
      if (!frei.length) return null;
      // what comes from November to February, less for a long cable
      const h = bei || (N.wohnen ? N.wohnen.p : [0, 0]),
        w = p =>
          (ganz ? p.monat.reduce((a, b) => a + b, 0) : p.monat[10] + p.monat[11] + p.monat[0] + p.monat[1]) *
          (p.art === 'dach' ? 1.18 : 1) *
          Math.max(0.05, 1 - (bei ? 0.02 : 0.012) * Math.max(0, Math.hypot(p.x - h[0], p.y - h[1]) - 8)),
        p = frei.sort((x, y) => w(y) - w(x))[0];
      return merke({ typ, o: Object.assign({}, o, p.o), x: p.x, y: p.y, az: p.az });
    }
    function reihe({ typ, o, n, bei }) {
      const S1 = Array.from({ length: n }, () => platzStrom({ typ, o, bei }));
      return S1.every(Boolean) ? S1 : reiheRasen({ typ, o, n, bei });
    }
    function reiheRasen({ typ, o, n, bei }) {
      const q = GBKAT.opts(typ, o),
        neig = q.neig ?? 35,
        az = (((270 + GPSUN.nord) % 360) + 360) % 360, // its face to true south
        b = q.w + 0.03,
        je = Math.max(1, Math.min(n, Math.floor(12 / b))),
        zeilen = Math.ceil(n / je),
        t = q.d + Math.max(1.4, 2.6 * Math.sin((neig * Math.PI) / 180)), // the low December sun passes over the row before
        W = je * b,
        D = (zeilen - 1) * t + q.d,
        haus = bei || (N.wohnen ? N.wohnen.p : [0, 0]),
        B = S.boundary ? GBFORM.kasten(S.boundary) : [-20, 20, -20, 20];
      const kand = [];
      for (let x = B[0]; x <= B[1]; x += 1.5)
        for (let y = B[2]; y <= B[3]; y += 1.5) {
          const P = rechteck(x, y, az, W, D, 0.2);
          if (!P.every(p => S.boundary && GBFORM.drin(S.boundary, p[0], p[1]))) continue;
          if (!freiDraussen(P)) continue;
          const g =
            0.5 * licht(x, y, 12, 21, 0.35) +
            0.3 * licht(x, y, 3, 21, 0.4) +
            0.2 * licht(x, y, 6, 21, 0.9) -
            0.006 * Math.hypot(x - haus[0], y - haus[1]);
          kand.push({ g, x, y });
        }
      kand.sort((a, c) => c.g - a.g);
      const k = kand[0];
      if (!k) {
        if (n > 1) {
          // no room for all in one field: two smaller ones
          const a = Math.ceil(n / 2);
          return reiheRasen({ typ, o, n: a }).concat(reiheRasen({ typ, o, n: n - a }));
        }
        const e = draussen(typ, o, haus, 3, 25, { az });
        return e ? [e] : [];
      }
      const out = [];
      for (let i = 0; i < n; i++) {
        const z = Math.floor(i / je),
          p = GBFORM.welt({ x: k.x, y: k.y, az }, [
            [((i % je) - (Math.min(je, n - z * je) - 1) / 2) * b, D / 2 - q.d / 2 - z * t],
          ])[0];
        out.push(merke({ typ, o, x: p[0], y: p[1], az }));
      }
      out.licht = k.g;
      return out;
    }
    // the middle of the largest open lawn: as far as can be from walls, trees and the neighbours – the reach of a sprinkler follows from it
    function offen(typ, o) {
      if (!S.boundary) return null;
      const B = GBFORM.kasten(S.boundary),
        T = GBKAT.typ(typ),
        q = GBKAT.opts(typ, o);
      let best = null;
      for (let x = B[0] + 1; x < B[1]; x += 0.75)
        for (let y = B[2] + 1; y < B[3]; y += 0.75) {
          let r = GBFORM.abstand(S.boundary, x, y);
          if (r < 2 || (best && r <= best.r)) continue;
          for (const b of S.buildings || []) r = Math.min(r, -GBFORM.abstand(b.foot, x, y));
          for (const s of stehen) if (!s.flach) r = Math.min(r, -GBFORM.abstand(s.P, x, y));
          if (best && r <= best.r) continue;
          if (freiDraussen(rechteck(x, y, 0, q.w, q.d, 0.1))) best = { r, x, y };
        }
      if (!best) return null;
      const w = (T.wahl || []).find(e => e.k === 'weite'),
        // (a little over the edge does no harm to a wall, the neighbour's side stays dry)
        weite = w && (w.opt.filter(e => +e.id <= best.r + 1).pop() || w.opt[0]).id;
      return merke({ typ, o: Object.assign({}, o, weite ? { weite } : {}), x: best.x, y: best.y, az: 0 });
    }
    // the plants of today and of the draft, grown up (as gg/gg_zonen.js hands them to the adviser)
    const pflanzen = () => {
      try {
        if (GPLAN.ready)
          return GPLAN.entries().map(e => ({
            x: e.x,
            y: e.y,
            r: GPMODEL.sizeAt(e.p, 999, e.seed).w / 2,
            tree: GPMODEL.isTree(e.p),
            name: e.p.name,
          }));
      } catch (e) {
        console.warn('gg_versorgung_ort', e);
      }
      return [];
    };
    // a building: where the adviser has nothing to say against it (gbau/gb_zonen.js), near the washhouse and never over a line in the ground
    function bauplatz(typ, o) {
      const w = N.knoten.get('b:washhouse') || N.wohnen,
        q = GBKAT.opts(typ, o),
        az0 = N.wohnen ? achse(N.wohnen.foot) : 0,
        gruen = pflanzen(),
        nass = N.items
          .filter(it => it.typ === 'vs-regner')
          .map(it => [it.x, it.y, +GBKAT.opts(it.typ, it.o).weite || 8]),
        LN = N.items.filter(it => it.typ === 'leitung' && it.o && it.o.f && Array.isArray(it.o.f.p));
      let best = null;
      for (const az of [az0, (az0 + 90) % 360, (az0 + 180) % 360, (az0 + 270) % 360]) {
        const F = GBZONEN.feld({ typ, o: o || {}, az }, N.items, S, { plants: gruen }, { st: 1 });
        for (let j = 0; j < F.ny; j++)
          for (let i = 0; i < F.nx; i++) {
            if (F.lv[j * F.nx + i] !== 1) continue;
            const x = F.x0 + (i + 0.5) * F.st,
              y = F.y0 + (j + 0.5) * F.st,
              d = w ? Math.hypot(x - w.p[0], y - w.p[1]) : 0,
              tuer = GBFORM.welt({ x, y, az }, [[0, q.d / 2 + 3]])[0],
              frei = GBFORM.drin(S.boundary, tuer[0], tuer[1]) ? 0 : 6,
              g =
                Math.abs(d - 7) +
                frei +
                (GBFORM.drin(S.boundary, x, y) ? 0 : 50) +
                nass.filter(r => Math.hypot(r[0] - x, r[1] - y) < r[2]).length * 5;
            if (best && g >= best.g) continue;
            const P = rechteck(x, y, az, q.w, q.d, 0.4);
            if ((S.trees || []).some(t => GBFORM.abstand(P, t[0], t[1]) > -1) || klein().some(Q => kreuzt(P, Q)))
              continue;
            if (belegt.some(b => kreuzt(P, b)) || stehen.some(s => !s.flach && kreuzt(P, s.P))) continue;
            if (LN.some(it => GBFORM.welt(it, it.o.f.p).some((p, k, L) => k && strecke(P, L[k - 1], p)))) continue;
            best = { g, x, y, az };
          }
      }
      return best && merke({ typ, o, x: best.x, y: best.y, az: best.az });
    }
    const strecke = (P, a, b) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
      for (let i = 0; i <= n; i++)
        if (GBFORM.drin(P, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return true;
      return false;
    };
    function setze({ typ, o, wo }) {
      const w = N.wohnen,
        H =
          wo === 'werkstatt'
            ? N.knoten.get('b:werkstatt') || w
            : wo === 'waschhaus' // natur-wasser: a toilet
              ? N.knoten.get('b:washhouse') || w
              : w;
      let q = null;
      // natur-strom: a real wall for the switchboard, the lawn's edge for the mower's dock (vs/vs_strom_platz.js)
      try {
        q = window.VSPLATZ && window.VSPLATZ.setze({ typ, o }, N, P => !belegt.some(b => kreuzt(P, b)));
      } catch (e) {
        console.warn('gg_versorgung_ort', e);
      }
      if (q) return merke(q);
      if (wo === 'haus' || wo === 'werkstatt' || wo === 'waschhaus') {
        q = imHaus(typ, o, H);
        // no room beside the furniture: another building that is dry – a store rather where tools stand, water rather in the washhouse
        const T = GBKAT.typ(typ),
          weiter = (T.vs && T.vs.gewerk) === 'strom' ? ['holzhaus', 'garage', 'werkstatt', 'washhouse'] : ['washhouse'];
        for (const k of weiter) {
          const h = N.knoten.get('b:' + k);
          if (!q && h && h !== H) q = imHaus(typ, o, h);
        }
        if (!q && H) {
          if (o && o.platz === 'haus') o = Object.assign({}, o, { platz: 'frei' }); // (out of doors it needs its little roof)
          q = draussen(typ, o, H.p, 2, 9, { az: achse(H.foot) });
        }
      } else if (wo === 'traufe') {
        // at the first roof that stands far enough from the brook
        for (const h of [H, ...['washhouse', 'holzhaus', 'werkstatt'].map(k => N.knoten.get('b:' + k))])
          if (!q && h) q = draussen(typ, o, h.p, 1.5, h === H ? 6 : 9, { az: achse(h.foot), bach: 10.5 });
      } else if (wo === 'rasen') {
        // the mower's dock: open ground all round it, so that it finds its way in
        q = draussen(typ, o, w ? w.p : [0, 0], 4, 22, { az: w ? achse(w.foot) : 90, bach: 10, rand: 1.3 });
      } else if (wo === 'wiese') q = offen(typ, o);
      else if (wo === 'bauplatz') q = bauplatz(typ, o);
      else if (wo === 'brunnen') {
        const p = N.knoten.get('h:pumpe');
        q = draussen(typ, o, p ? p.p : w ? w.p : [0, 0], p ? 0.6 : 3, 14, { az: 90 });
      } else q = draussen(typ, o, w ? w.p : [0, 0], 3, 16, { az: w ? achse(w.foot) : 90, bach: 10 });
      if (!q) q = merke({ typ, o, x: w ? w.p[0] + 4 : 0, y: w ? w.p[1] + 4 : 0, az: 90 });
      return q;
    }
    return { setze, reihe, licht };
  }
  return { neu };
})();
if (typeof window !== 'undefined') window.GGVSORT = GGVSORT;
