// ===================== feat/garten-sonne 1: the sun map – sun hours per cell over a day (GPSONNE, pure) =====================
// Falko, 3.12.2026 (concept „Garten gestalten“, all proposals): „Sonnenkarte: Sonnenstunden je Stelle für Juni, März, Dezember, mit den
// geplanten Bauten und den Bäumen in 10 und 20 Jahren“ – where does the vegetable bed get 6 h of sun in June, where is the terrace still
// sunny in the evening, what does the planned sauna shade? Pure (tested in node: viz3/test/unit/garten_sonne.test.mjs).
// The sun is the page's own (gplan/gplan_sun.js, GPSUN – the NOAA formulas of time/daynight.js, local time with summer time). A day runs
// from sunrise to sunset in steps (default 10 min, the sun taken in the middle of each step); a step counts when the sun stands at least
// HOR degrees over the horizon (haze, hills and the neighbours' hedges take the lowest sun) and the cell is not in shade. The terrain of
// the garden is almost flat: shadows fall on level ground. Obstacles:
//   { art: 'koerper', pts: [[x, y, z] …], dicht, name }   a convex solid by its corners (a box, a house with its roof, a raised roof):
//                                                          its shadow is the hull of the corners moved along the sun onto the ground
//   { art: 'krone', x, y, c: { zb, zc, a, r, tr }, dicht, name }   a crown ellipsoid over its trunk (GPSUN.crownShadow, trunkShadow)
// dicht: the share of the sun an obstacle stops (1 a wall, about 0.9 a crown in leaf, 0.3 bare branches in winter, 0.5 a fence of
// slats). Each step every shadow is laid once onto the cells (scan lines of a convex polygon); the light of a cell is the product of
// (1 − dicht) of the shadows over it, its hours the sum of light × step.
//   GPSONNE.raster(boundary, { zelle, rand })        cells of the plot plus a margin: { x0, y0, st, nx, ny, innen: 1 plot, 2 margin }
//   GPSONNE.lauf(tag, { schritt, hor })             the steps of a day { y, m, d }: { dt, steps: [{ t0, t, az, el, auf }], rise, set }
//   GPSONNE.karte(raster, hindernisse, tag, o)      → { h: hours per cell (Float32Array), max, ms, … }
//   GPSONNE.punkt(x, y, tag, hindernisse, o)        → { h, max, zeiten: [[t0, t1] …], text: '10:20–17:40' }
//   GPSONNE.hindernisse({ site, phase, items, bau, pflanzen, monat })   the obstacles of the garden of today and of what is planned
//   GPSONNE.farbe(h) → [r, g, b] · GPSONNE.bild(karte, { alpha }) → RGBA picture, a pixel per cell, row 0 north · GPSONNE.satz(p, tag)
//   GPSONNE.naechster(epochTag, m, d) → the next such day (season at one click)
import { GPSUN } from './gplan_sun.js';
import { GPMODEL } from './gplan_model.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
export const GPSONNE = (() => {
  const HOR = 3,
    SCHRITT = 10,
    D2R = Math.PI / 180;
  const MON = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ];
  const jetzt = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const de = (v, d = 1) => (+v).toFixed(d).replace('.', ',').replace(/,0+$/, '');
  // a local hour as „9:10“ (to the minute)
  const hm = t => {
    const m = Math.round(t * 60),
      h = Math.floor(m / 60) % 24;
    return h + ':' + String(m % 60).padStart(2, '0');
  };
  // ---------------- the cells: the plot and a margin ----------------
  function inPoly(x, y, P) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function edgeDist(x, y, P) {
    let d = Infinity;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[j],
        b = P[i],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        l2 = ux * ux + uy * uy,
        t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / l2)) : 0;
      d = Math.min(d, Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y));
    }
    return d;
  }
  // innen: 1 the cell's centre lies in the plot, 2 within `rand` metres of it (the map's soft edge), 0 farther
  function raster(boundary, o = {}) {
    const st = o.zelle || 1,
      rand = o.rand === undefined ? 5 : o.rand;
    let ax = Infinity,
      ay = Infinity,
      bx = -Infinity,
      by = -Infinity;
    for (const p of boundary) {
      ax = Math.min(ax, p[0]);
      ay = Math.min(ay, p[1]);
      bx = Math.max(bx, p[0]);
      by = Math.max(by, p[1]);
    }
    const x0 = Math.floor((ax - rand) / st) * st,
      y0 = Math.floor((ay - rand) / st) * st,
      nx = Math.ceil((bx + rand - x0) / st),
      ny = Math.ceil((by + rand - y0) / st),
      innen = new Uint8Array(nx * ny);
    let n = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * st,
          y = y0 + (j + 0.5) * st,
          v = inPoly(x, y, boundary) ? 1 : rand > 0 && edgeDist(x, y, boundary) <= rand ? 2 : 0;
        innen[j * nx + i] = v;
        if (v) n++;
      }
    return { x0, y0, st, nx, ny, innen, zellen: n, rand };
  }
  // ---------------- the day: steps from sunrise to sunset ----------------
  // hor: degrees over the horizon from which the sun counts – a number, or a function of the azimuth (a horizon of hills)
  function lauf(tag, o = {}) {
    const dt = (o.schritt || SCHRITT) / 60,
      hor = o.hor === undefined ? HOR : o.hor,
      horAt = typeof hor === 'function' ? hor : () => hor,
      dl = GPSUN.dayLight(tag.y, tag.m, tag.d),
      steps = [];
    if (dl.rise !== null) {
      const set = dl.set === null ? 24 : dl.set;
      for (let t0 = dl.rise; t0 < set - 1e-6; t0 += dt) {
        const t = Math.min(t0 + dt / 2, set),
          s = GPSUN.sun(tag.y, tag.m, tag.d, t);
        steps.push({ t0, t, az: s.az, el: s.el, auf: s.el >= Math.max(0.6, horAt(s.az)) });
      }
    }
    return { tag, dt, steps, rise: dl.rise, set: dl.set };
  }
  // ---------------- shadows of one obstacle at one moment: [{ poly, k }] with k = 1 − dicht ----------------
  function schatten(q, az, el, z0 = 0) {
    if (el <= 0.5) return [];
    const k = 1 - (q.dicht === undefined ? 1 : q.dicht);
    if (q.art === 'krone') {
      const out = [],
        e = GPSUN.crownShadow(q.x, q.y, q.c, az, el, z0);
      if (e) out.push({ poly: GPSUN.ellipsePoly(e, 20), k });
      // a trunk worth its shadow (a tree's, not a shrub's)
      if (q.c.tr > 0.04 && q.c.zb > 0.3) {
        const t = GPSUN.trunkShadow(q.x, q.y, q.c.zb, q.c.tr, az, el, z0);
        if (t) out.push({ poly: t, k: 0 });
      }
      return out;
    }
    const ct = 1 / Math.tan(el * D2R),
      ux = -Math.sin(az * D2R) * ct,
      uy = -Math.cos(az * D2R) * ct,
      pts = [];
    for (const p of q.pts) {
      const dz = p[2] - z0;
      pts.push(dz > 0 ? [p[0] + ux * dz, p[1] + uy * dz] : [p[0], p[1]]);
    }
    const poly = GPSUN.hull(pts);
    return poly.length >= 3 ? [{ poly, k }] : [];
  }
  // a convex polygon laid onto the cells (their centres): the light of a covered cell is multiplied by k – mark says which step it is
  function lege(R, poly, k, s, mark, licht) {
    const { x0, y0, st, nx, ny } = R;
    let ya = Infinity,
      yb = -Infinity;
    for (const p of poly) {
      if (p[1] < ya) ya = p[1];
      if (p[1] > yb) yb = p[1];
    }
    const j0 = Math.max(0, Math.ceil((ya - y0) / st - 0.5)),
      j1 = Math.min(ny - 1, Math.floor((yb - y0) / st - 0.5)),
      m = poly.length;
    for (let j = j0; j <= j1; j++) {
      const yc = y0 + (j + 0.5) * st;
      let xa = Infinity,
        xb = -Infinity;
      for (let i = 0; i < m; i++) {
        const a = poly[i],
          b = poly[i + 1 === m ? 0 : i + 1];
        if ((a[1] - yc) * (b[1] - yc) > 0) continue;
        if (a[1] === b[1]) {
          xa = Math.min(xa, a[0], b[0]);
          xb = Math.max(xb, a[0], b[0]);
        } else {
          const x = a[0] + ((yc - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
          if (x < xa) xa = x;
          if (x > xb) xb = x;
        }
      }
      if (xa > xb) continue;
      const i0 = Math.max(0, Math.ceil((xa - x0) / st - 0.5)),
        i1 = Math.min(nx - 1, Math.floor((xb - x0) / st - 0.5));
      for (let i = i0, c = j * nx + i0; i <= i1; i++, c++) {
        if (mark[c] !== s) {
          mark[c] = s;
          licht[c] = k;
        } else licht[c] *= k;
      }
    }
  }
  // ---------------- the map: hours of sun per cell ----------------
  function karte(R, H, tag, o = {}) {
    const t0 = jetzt(),
      L = o.lauf || lauf(tag, o),
      z0 = o.z0 || 0,
      n = R.nx * R.ny,
      h = new Float32Array(n),
      licht = new Float32Array(n),
      mark = new Int32Array(n).fill(-1);
    let max = 0,
      schatten0 = 0;
    for (let s = 0; s < L.steps.length; s++) {
      const S = L.steps[s];
      if (!S.auf) continue;
      max += L.dt;
      for (const q of H)
        for (const sh of schatten(q, S.az, S.el, z0)) {
          lege(R, sh.poly, sh.k, s, mark, licht);
          schatten0++;
        }
      for (let c = 0; c < n; c++) if (R.innen[c]) h[c] += L.dt * (mark[c] === s ? licht[c] : 1);
    }
    return {
      x0: R.x0,
      y0: R.y0,
      st: R.st,
      nx: R.nx,
      ny: R.ny,
      innen: R.innen,
      h,
      max,
      tag,
      schritte: L.steps.length,
      schatten: schatten0,
      hindernisse: H.length,
      ms: +(jetzt() - t0).toFixed(1),
    };
  }
  // the value of a cell (nearest) – hours, or null outside the map
  function wert(K, x, y) {
    const i = Math.floor((x - K.x0) / K.st),
      j = Math.floor((y - K.y0) / K.st);
    if (i < 0 || j < 0 || i >= K.nx || j >= K.ny || !K.innen[j * K.nx + i]) return null;
    return K.h[j * K.nx + i];
  }
  // ---------------- one place exactly: hours and the times in the sun ----------------
  function punkt(x, y, tag, H, o = {}) {
    const L = o.lauf || lauf(tag, o),
      z0 = o.z0 || 0,
      zeiten = [];
    let h = 0,
      max = 0,
      von = null;
    for (const S of L.steps) {
      let licht = 0;
      if (S.auf) {
        max += L.dt;
        licht = 1;
        for (const q of H) {
          for (const sh of schatten(q, S.az, S.el, z0)) if (GPSUN.inConvex(sh.poly, x, y)) licht *= sh.k;
          if (licht < 1e-4) break;
        }
      }
      h += licht * L.dt;
      // „in the sun“: at least half of it (bare branches let most of it through, a crown in leaf does not)
      const sonnig = licht >= 0.5;
      if (sonnig && von === null) von = S.t0;
      if (!sonnig && von !== null) {
        zeiten.push([von, S.t0]);
        von = null;
      }
    }
    if (von !== null && L.steps.length) {
      const z = L.steps[L.steps.length - 1];
      zeiten.push([von, Math.min(z.t0 + L.dt, L.set === null ? 24 : L.set)]);
    }
    return { x, y, tag, h, max, zeiten, text: zeiten.map(z => hm(z[0]) + '–' + hm(z[1])).join(', ') };
  }
  // „Hier 6,5 h Sonne am 21. Juni (9:10–15:40)“
  function satz(p, tag = p.tag) {
    const am = tag ? ' am ' + tag.d + '. ' + MON[tag.m - 1] : '',
      h = Math.round(p.h * 2) / 2;
    if (p.h < 0.25) return 'Hier' + (p.max > 0 ? ' kaum Sonne' : ' keine Sonne') + am;
    return 'Hier ' + de(h) + ' h Sonne' + am + (p.text ? ' (' + p.text + ')' : '');
  }
  // the next day m/d on or after an epoch day (days since 1970): spring after a summer today is next year's
  function naechster(e, m, d) {
    const y = new Date(e * 864e5).getUTCFullYear(),
      a = Date.UTC(y, m - 1, d) / 864e5;
    return a >= e ? a : Date.UTC(y + 1, m - 1, d) / 864e5;
  }
  // ---------------- the obstacles of the garden ----------------
  // a point of a thing's local frame in site coordinates (the frame of GBREGELN.corners and GB3D.toSite: az turns the local x axis)
  const ort = (it, lx, ly) => {
    const a = (it.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a);
    return [it.x + lx * c - ly * s, it.y + lx * s + ly * c];
  };
  const box = (foot, h, dicht, name) => ({
    art: 'koerper',
    pts: foot.map(p => [p[0], p[1], 0]).concat(foot.map(p => [p[0], p[1], h])),
    dicht,
    name,
  });
  // how much a crown stops: bare branches still a third, a crown in full leaf nine tenths (GPMODEL.season: k = how much foliage)
  const kroneDicht = k => 0.3 + 0.62 * Math.max(0, Math.min(1, k));
  const NADEL = /fichte|kiefer|tanne|thuja|eibe|spruce|pine|fir|conifer|yew/i;
  // the pavilion's slab as the construction phase shows it (core/geo.js PHN): phase 0 the old tin garage on it (4 × 4 m, garden/
  // garage.js), the foundation and the piles cast no shade worth a cell, from the ground floor's frame (5) one storey, from the upper
  // floor's frame (11) the whole house
  // (lage: b.platte – the slab where it really lies, gplan/gplan.js site())
  function pavillon(b, phase) {
    if (phase <= 0)
      return box(
        b.platte || [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
        ],
        2.4,
        1,
        'Alte Garage'
      );
    if (phase < 5) return null;
    return box(b.foot, phase < 11 ? 3 : b.h, 1, b.name);
  }
  // the small things: how much of their outline is solid
  const KLEIN = { schaukel: 0.15, rosenbogen: 0.35, sitzplatz: 0.4, gartenbank: 0.5, grill: 0.8 },
    LINIE = { zaun: 0.5, hecke: 0.92, wildhecke: 0.9, sichtschutz: 1 };
  // a planned thing (GBAU item with B = GBBAU.build(typ, o)) → an obstacle, or null (a surface, a lawn, a path)
  function ausBau(it, B) {
    if (!B || !B.facts || !B.foot) return null;
    const F = B.facts,
      f = B.foot,
      o = B.o || {},
      name = F.name;
    if (F.linie) return box(GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]), F.wand, LINIE[it.typ] || 0.95, name);
    if (F.flaeche) return null;
    if (F.klein) {
      if (F.wand < 0.35) return null;
      return box(GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]), F.wand, KLEIN[it.typ] || 1, name);
    }
    const r = f.roof,
      zt = F.wand,
      zf = F.first,
      roof = [];
    const at = (lx, ly, z) => {
      const p = ort(it, lx, ly);
      roof.push([p[0], p[1], z]);
    };
    if (o.dach === 'sattel' && o.first === 'giebel') {
      for (const [lx, ly] of [
        [r[0], r[2]],
        [r[1], r[2]],
        [r[1], r[3]],
        [r[0], r[3]],
      ])
        at(lx, ly, zt);
      at(0, r[2], zf);
      at(0, r[3], zf);
    } else if (o.dach === 'sattel') {
      for (const [lx, ly] of [
        [r[0], r[2]],
        [r[1], r[2]],
        [r[1], r[3]],
        [r[0], r[3]],
      ])
        at(lx, ly, zt);
      at(r[0], (r[2] + r[3]) / 2, zf);
      at(r[1], (r[2] + r[3]) / 2, zf);
    } else if (o.dach === 'pult') {
      // high at the front (+y)
      at(r[0], r[2], zt);
      at(r[1], r[2], zt);
      at(r[1], r[3], zf);
      at(r[0], r[3], zf);
    } else {
      for (const [lx, ly] of [
        [r[0], r[2]],
        [r[1], r[2]],
        [r[1], r[3]],
        [r[0], r[3]],
      ])
        at(lx, ly, zf);
    }
    // a house stands on the ground; an open building (pergola, seat pavilion) is its roof on posts – the wood store is full of wood
    const zuBoden = F.kind === 'haus' || it.typ === 'holzlager',
      pts = zuBoden
        ? GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy])
            .map(p => [p[0], p[1], 0])
            .concat(roof)
        : roof;
    return { art: 'koerper', pts, dicht: o.dach === 'pergola' ? 0.45 : 1, name };
  }
  // the garden: site (GPLAN.site(): buildings of today, trees of today), the phase (window.PHASE), planned things with a builder
  // bau(it) → B, planned plants [{ x, y, p, age, seed }] (GPLAN.entries(); age null = later), the month (leaves)
  function hindernisse(o = {}) {
    const out = [],
      monat = o.monat || 6,
      phase = o.phase | 0,
      S = o.site;
    if (S) {
      for (const b of S.buildings || []) {
        const q = b.key === 'pavillon' ? pavillon(b, phase) : box(b.foot, b.h, 1, b.name);
        if (q) out.push(q);
      }
      const kahl = kroneDicht(GPMODEL.season({}, monat).k);
      for (const t of S.trees || [])
        out.push({
          art: 'krone',
          x: t[0],
          y: t[1],
          c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2], tr: 0 },
          dicht: NADEL.test(String(t[4] || '')) ? kroneDicht(1) : kahl,
          name: 'Baum',
        });
    }
    if (o.items && o.bau)
      for (const it of o.items) {
        let B = null;
        try {
          B = o.bau(it);
        } catch (e) {
          B = null;
        }
        const q = ausBau(it, B);
        if (q) out.push(q);
      }
    for (const e of o.pflanzen || []) {
      if (!e || !e.p || e.age === null || e.age === undefined) continue;
      const s = GPMODEL.sizeAt(e.p, e.age, e.seed);
      if (s.h < 0.3) continue;
      out.push({
        art: 'krone',
        x: e.x,
        y: e.y,
        c: GPMODEL.crown(e.p, s),
        dicht: kroneDicht(GPMODEL.season(e.p, monat).k),
        name: e.p.name,
      });
    }
    return out;
  }
  // ---------------- the picture: grey-blue „< 2 h“ over yellow to warm orange „> 8 h“ ----------------
  const STUFEN = [
    [0, [92, 112, 150]],
    [2, [120, 146, 178]],
    [4, [206, 204, 150]],
    [6, [246, 208, 84]],
    [8, [240, 150, 50]],
    [10, [226, 112, 40]],
  ];
  function farbe(h) {
    if (!(h > 0)) return STUFEN[0][1].slice();
    for (let i = 0; i + 1 < STUFEN.length; i++) {
      const a = STUFEN[i],
        b = STUFEN[i + 1];
      if (h <= b[0]) {
        const t = (h - a[0]) / (b[0] - a[0]);
        return a[1].map((v, k) => Math.round(v + (b[1][k] - v) * t));
      }
    }
    return STUFEN[STUFEN.length - 1][1].slice();
  }
  // a pixel per cell, row 0 the north edge (as a picture is drawn); the margin fades out
  function bild(K, o = {}) {
    const a = o.alpha === undefined ? 0.55 : o.alpha,
      w = K.nx,
      hgt = K.ny,
      data = new Uint8ClampedArray(w * hgt * 4);
    for (let j = 0; j < hgt; j++)
      for (let i = 0; i < w; i++) {
        const c = j * w + i,
          v = K.innen[c];
        if (!v) continue;
        const col = farbe(K.h[c]),
          q = ((hgt - 1 - j) * w + i) * 4;
        data[q] = col[0];
        data[q + 1] = col[1];
        data[q + 2] = col[2];
        data[q + 3] = Math.round(255 * a * (v === 1 ? 1 : 0.35));
      }
    return { data, w, h: hgt };
  }
  // the legend's scale as CSS, from a to b hours (the same colours as the picture)
  function verlauf(a = 0, b = 10) {
    const L = [];
    for (let i = 0; i <= 6; i++) {
      const h = a + ((b - a) * i) / 6;
      L.push(`rgb(${farbe(h).join(',')}) ${Math.round((i / 6) * 100)}%`);
    }
    return 'linear-gradient(90deg,' + L.join(',') + ')';
  }
  return {
    HOR,
    SCHRITT,
    MON,
    raster,
    lauf,
    schatten,
    karte,
    wert,
    punkt,
    satz,
    naechster,
    hindernisse,
    ausBau,
    pavillon,
    farbe,
    bild,
    verlauf,
    hm,
    de,
  };
})();
