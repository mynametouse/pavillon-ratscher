// ===================== feat/garten-ideen 2: whole gardens as ideas – the generator (GBIDEEN, pure, seeded) =====================
// Falko, 3.12.2026: one click builds a whole garden around the buildings of today – huts, sauna, beds, pond, paths, hedges, trees –
// every click another one, a wish in words steers it; only today's buildings stay (the old garage stands on the slab). A generated
// garden must be one a good garden planner could have drawn: never something the adviser warns about, and with the logic of a real
// garden. How it works:
//   1 lies(site)      reads the plot once: a grid of half metres with what is free, the distances to the boundary, the brook, buildings,
//                     paths and crowns, sun hours in June and March (gplan/gplan_sun.js), how quiet a place is
//   2 raeume          the long plot is divided into garden rooms along its length (the strip at the brook is a room of its own)
//   3 the pieces      a theme is a list of pieces (sauna place, kitchen garden, pond …); each piece is a small recipe: its main thing is
//                     set where a score of sun, quiet, distances and ways is best among the places that break no rule, the rest of the
//                     piece follows it (the tub before the sauna door, the bench at the pond)
//   4 plants, paths   fruit trees with their pollinators and legal distances; paths on a metre lattice from the gate to every door and
//                     place; hedges on the boundary with the distances of § 45 ThürNRG; meadows in what is left
//   5 pruefe          the real advisers (GBREGELN.check, GPRULES.check) look at the result; whatever they object to is taken out again
// Same seed, same garden (no clock, no Math.random in the result). Site: the object GGIDEEN.site0() builds (gg/gg_ideen.js) –
// viz3/test/unit/fixtures/garten_site0.json is its copy for the tests.
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBREGELN } from './gb_regeln.js';
import { GBLISTE } from './gb_liste.js';
import { GBBUDGET } from './gb_budget.js'; // natur-budget
import { GPMODEL } from '../gplan/gplan_model.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GPRULES } from '../gplan/gplan_rules.js';
import { GBIDAT } from './gb_ideen_daten.js';
import { GBANBAUREIN } from './gb_anbau_rein.js';
import { GBFORM } from './gb_form.js'; // natur-ideen: free forms
import { GBNATUR } from './gb_natuerlich.js';
import { GBIDSINN } from './gb_ideen_sinn.js'; // v25-sinn
import { GBIDNATUR } from './gb_ideen_natur.js';
export const GBIDEEN = (() => {
  const D = GBIDAT;
  // ------------------------------------------------------------- small helpers -------------------------------------------------------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sat = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const r1 = v => Math.round(v * 10) / 10;
  const halb = v => Math.round(v * 2) / 2;
  const n360 = a => ((Math.round(a) % 360) + 360) % 360;
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const RAD = Math.PI / 180;
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  // a seeded sequence (mulberry32) with a few helpers
  function zufall(seed) {
    let a = hash(String(seed)) || 1;
    const R = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    R.int = n => Math.floor(R() * n);
    R.pick = L => L[R.int(L.length)];
    R.chance = p => R() < p;
    R.zw = (lo, hi) => lo + (hi - lo) * R();
    R.misch = L => {
      const out = L.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = R.int(i + 1),
          t = out[i];
        out[i] = out[j];
        out[j] = t;
      }
      return out;
    };
    return R;
  }
  // ---- geometry (the adviser's own functions where it has them: one measure for placing and for checking) ----
  const inP = GBREGELN.inP,
    polyDist = GBREGELN.polyDist,
    overlap = GBREGELN.overlap;
  function segDist(px, py, a, b) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l2 = ux * ux + uy * uy,
      t = l2 ? clamp(((px - a[0]) * ux + (py - a[1]) * uy) / l2, 0, 1) : 0;
    return Math.hypot(a[0] + ux * t - px, a[1] + uy * t - py);
  }
  function lineDist(px, py, line) {
    let d = Infinity;
    for (let i = 0; i + 1 < line.length; i++) d = Math.min(d, segDist(px, py, line[i], line[i + 1]));
    return d;
  }
  function edgeDist(px, py, poly) {
    let d = Infinity;
    for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(px, py, poly[i], poly[(i + 1) % poly.length]));
    return d;
  }
  const mitte = poly => [
    poly.reduce((s, p) => s + p[0], 0) / poly.length,
    poly.reduce((s, p) => s + p[1], 0) / poly.length,
  ];
  // a thing's local point in site coordinates (local x along az, local y – its front – towards az − 90°, as gbau/gb_regeln.js corners)
  function ort(it, lx, ly) {
    const a = it.az * RAD,
      c = Math.sin(a),
      s = Math.cos(a);
    return [it.x + lx * c - ly * s, it.y + lx * s + ly * c];
  }
  const eckenVon = (it, rect) => GBREGELN.corners(it, rect);
  // the unit vector of a compass direction
  const richt = deg => [Math.sin(deg * RAD), Math.cos(deg * RAD)];
  // the compass direction from a to b
  const kompass = (a, b) => n360((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI);
  // ---- the catalogue: constructions by type and options (cached), options as GBAU keeps them (only what differs from the type) ----
  const BAUTEN = new Map();
  // natur-ideen: a free form is built of thousands of stones and stalks – here only its outline, its measures and its cost are asked for. What does
  // not depend on the size comes from a small piece with the same choices, really built once
  const PROBE = new Map();
  function probe(typ, q) {
    const T = GBKAT.typ(typ),
      o = Object.assign({}, q);
    for (const k of ['f', 'w', 'd', 'jahr', 'stand', 'muend']) delete o[k];
    const b = T.frei === 'linie' ? q.f.b : 0,
      k = typ + '|' + b + '|' + JSON.stringify(o);
    if (!PROBE.has(k)) {
      const f =
        T.frei === 'linie'
          ? {
              p: [
                [-4, 0],
                [0, 0.6],
                [4, 0],
              ],
              b,
            }
          : { p: GBFORM.rund(4.4, 3.2, 3), zu: true };
      PROBE.set(k, GBBAU.build(typ, Object.assign(o, { f })));
    }
    return PROBE.get(k);
  }
  function bauFrei(typ, o) {
    const q = GBKAT.opts(typ, o);
    if (!q || !q.f) return null;
    const Pr = probe(typ, q),
      P = GBFORM.umriss(q.f),
      facts = Object.assign({}, Pr.facts, {
        grund: Math.round(GBFORM.inhalt(P) * 100) / 100,
        umfang: Math.round(GBFORM.laenge(P, true) * 100) / 100,
      });
    if (!q.f.zu) facts.lang = Math.round(GBFORM.laenge(GBFORM.kurve(q.f.p)) * 100) / 100;
    return Object.assign({}, Pr, {
      o: q,
      parts: [],
      cols: [],
      foot: Object.assign({}, Pr.foot, {
        hx: q.w / 2,
        hy: q.d / 2,
        form: P,
        roof: [-q.w / 2, q.w / 2, -q.d / 2, q.d / 2],
        bareForm: null,
      }),
      facts,
      mal: q.f.zu ? facts.grund / Pr.facts.grund : facts.lang / Pr.facts.lang, // how much more of it there is than in the sample
      probe: Pr,
    });
  }
  function bau(typ, o) {
    const k = typ + '|' + JSON.stringify(o || {});
    let B = BAUTEN.get(k);
    if (B === undefined) {
      if (BAUTEN.size > 800) BAUTEN.clear();
      const T = GBKAT.typ(typ);
      B = (T && T.frei ? bauFrei(typ, o || {}) : GBBAU.build(typ, o || {})) || null;
      BAUTEN.set(k, B);
    }
    return B;
  }
  function knapp(typ, o) {
    const T = GBKAT.typ(typ),
      full = GBKAT.opts(typ, o || {});
    return T && full ? GBKAT.knapp(typ, full) : {}; // v25-haerte
  }
  const SUMME = new Map();
  function summe(typ, o) {
    const k = typ + '|' + JSON.stringify(o || {});
    if (!SUMME.has(k)) {
      const B = bau(typ, o);
      if (B && B.probe) {
        const S = GBLISTE.summe(B.probe);
        SUMME.set(k, { alles: S.alles * B.mal, eigen: S.eigen * B.mal });
      } else SUMME.set(k, B ? GBLISTE.summe(B) : { alles: 0, eigen: 0 });
    }
    return SUMME.get(k);
  }
  // ------------------------------------------------------------- the site -------------------------------------------------------------
  // the brook as the adviser asks for it: metres from its axis
  function bachFn(bach) {
    const line = (bach && bach.line) || [];
    if (line.length < 2) return () => 999;
    return (x, y) => lineDist(x, y, line);
  }
  // the site as the advisers take it (GPLAN.site()): what stands today and what is kept free for the plan (the pavilion on the slab,
  // the garage's place in the south) – the app's adviser always counts both
  const BERATER = new WeakMap();
  function berater(site) {
    let S = BERATER.get(site);
    if (S) return S;
    S = {
      boundary: site.boundary,
      buildings: [...(site.buildings || []), ...(site.reserve || [])],
      paths: site.paths || [],
      pathW: site.pathW || 0.6,
      bridge: site.bridge || null,
      brook: bachFn(site.bach),
      ditch: (site.bach && site.bach.ditch) || 2.25,
      wet: (site.bach && site.bach.wet) || 6,
      trees: site.trees || [],
    };
    BERATER.set(site, S);
    return S;
  }
  // ---- reading the plot: the grid ----
  const ST = 0.5;
  // what blocks a cell
  const BAUT = 1, // a building of today
    RES = 2, // kept free for what is planned (pavilion, the garage's place)
    WEG = 4, // a path of today
    STAMM = 8, // the trunk of a tree of today, a young tree
    DING = 16, // something standing around today (table, bench, tank, stacks)
    BACH = 32, // the brook's ditch, the bridge
    ORT = 64; // a place of today that stays (the seat at the brook)
  const ALLES = BAUT | RES | WEG | STAMM | DING | BACH | ORT;
  const LESEN = new WeakMap();
  function lies(site) {
    let L = LESEN.get(site);
    if (L) return L;
    const bd = site.boundary,
      xs = bd.map(p => p[0]),
      ys = bd.map(p => p[1]),
      x0 = Math.floor(Math.min(...xs)) - 1,
      y0 = Math.floor(Math.min(...ys)) - 1,
      nx = Math.ceil((Math.max(...xs) + 1 - x0) / ST),
      ny = Math.ceil((Math.max(...ys) + 1 - y0) / ST),
      n = nx * ny,
      S = berater(site),
      trees = site.trees || [],
      F32 = () => new Float32Array(n);
    L = {
      site,
      S,
      x0,
      y0,
      nx,
      ny,
      n,
      box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      inn: new Uint8Array(n),
      blk: new Uint8Array(n),
      dG: F32(),
      dB: F32(),
      dBau: F32(),
      dWeg: F32(),
      krD: F32(),
      s6: F32(),
      s3: F32(),
      ab: F32(),
      ruhe: F32(),
    };
    L.idx = (x, y) => {
      const i = Math.floor((x - x0) / ST),
        j = Math.floor((y - y0) / ST);
      return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
    };
    L.cx = k => x0 + ((k % nx) + 0.5) * ST;
    L.cy = k => y0 + (Math.floor(k / nx) + 0.5) * ST;
    // a field's value at a point (0 outside the grid)
    L.at = (F, x, y) => {
      const k = L.idx(x, y);
      return k < 0 ? 0 : F[k];
    };
    const wege = S.paths,
      lane = site.lane || [],
      neigh = site.neigh || [],
      dinge = site.things || [],
      young = site.young || [],
      orte = site.orte || [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          x = x0 + (i + 0.5) * ST,
          y = y0 + (j + 0.5) * ST;
        if (!inP([x, y], bd)) continue;
        L.inn[k] = 1;
        L.dG[k] = edgeDist(x, y, bd);
        L.dB[k] = S.brook(x, y);
        let b = 0,
          d = 99;
        for (const q of site.buildings || []) {
          if (inP([x, y], q.foot)) {
            b |= BAUT;
            d = 0;
          } else d = Math.min(d, edgeDist(x, y, q.foot));
        }
        for (const q of site.reserve || []) {
          if (inP([x, y], q.foot)) {
            b |= RES;
            d = 0;
          } else d = Math.min(d, edgeDist(x, y, q.foot));
        }
        L.dBau[k] = d;
        let dw = 99;
        for (const w of wege) dw = Math.min(dw, lineDist(x, y, w));
        L.dWeg[k] = dw;
        if (dw < 1.0) b |= WEG;
        let kr = 99;
        for (const t of trees) {
          const dt = Math.hypot(x - t[0], y - t[1]);
          kr = Math.min(kr, dt - t[2]);
          if (dt < Math.max(0.9, t[2] * 0.22)) b |= STAMM;
        }
        L.krD[k] = kr;
        for (const t of young) if (Math.hypot(x - t[0], y - t[1]) < (t[2] || 0.5) + 0.7) b |= STAMM;
        for (const q of dinge) if (x > q[0] - 0.4 && x < q[1] + 0.4 && y > q[2] - 0.4 && y < q[3] + 0.4) b |= DING;
        if (L.dB[k] < S.ditch + 0.6) b |= BACH;
        if (S.bridge && (inP([x, y], S.bridge) || edgeDist(x, y, S.bridge) < 0.6)) b |= BACH;
        // (garten-gestalt2, 20.12.2026) the old fire pit too: the adviser names what stands on a small thing of today („heute-klein“, V21o)
        for (const o of orte) if (Math.hypot(x - o.x, y - o.y) < o.r + 0.5) b |= ORT;
        L.blk[k] = b;
        // quiet: away from the lane, away from the neighbours' yards
        let dl = lane.length > 1 ? lineDist(x, y, lane) : 60,
          dn = 60;
        for (const q of neigh) dn = Math.min(dn, edgeDist(x, y, q));
        L.ruhe[k] = 0.6 * sat(dl, 8, 45) + 0.4 * sat(dn, 6, 26);
      }
    sonne(L, site);
    L.tor = site.gate || [mitte(bd)[0], L.box[3]];
    // where the house is (the bungalow's door to the garden, else any door), where the workshop is
    const doors = site.doors || [];
    L.haus = doors.find(d => d.key === 'bungalowS') || doors.find(d => /bungalow/.test(d.key)) || doors[0] || null;
    L.werk = doors.find(d => d.key === 'werkstatt') || null;
    LESEN.set(site, L);
    return L;
  }
  // coarse sun hours on the ground (0.3 m up, every metre): 21 June, 21 March (bare crowns shade half), and the evening hours of June
  function sonne(L, site) {
    const cast = [],
      heute = new Set(); // v25-sinn: what stands today – not the big pavilion, which is only an idea and kept free for (L.S has both)
    for (const b of L.S.buildings) {
      cast.push({ foot: b.foot, h: b.h || 3 });
      if (!(site.reserve || []).includes(b)) heute.add(cast[cast.length - 1]);
    }
    for (const q of site.neigh || []) cast.push({ foot: q, h: 6, nachbar: 1 });
    for (const t of site.trees || [])
      cast.push({ x: t[0], y: t[1], c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] } });
    const Z = 0.3,
      { nx, ny } = L;
    const lauf = (m, d, t0, t1, step, feld, kahl, abend, nur) => {
      for (let t = t0; t <= t1 + 1e-6; t += step) {
        const s = GPSUN.sun(2026, m, d, t);
        if (s.el < 5) continue;
        const sh = [];
        for (const k of cast) {
          if (nur && k.foot && k.c === undefined && k.nachbar === undefined && !heute.has(k)) continue;
          if (k.foot) {
            const p = GPSUN.boxShadow(k.foot, k.h, s.az, s.el, Z);
            if (!p) continue;
            const px = p.map(q => q[0]),
              py = p.map(q => q[1]);
            sh.push({ p, w: 1, b: [Math.min(...px), Math.max(...px), Math.min(...py), Math.max(...py)] });
          } else {
            const e = GPSUN.crownShadow(k.x, k.y, k.c, s.az, s.el, Z);
            if (e) sh.push({ e, w: kahl ? 0.5 : 1, b: [e.cx - e.A, e.cx + e.A, e.cy - e.A, e.cy + e.A] });
          }
        }
        for (let j = 0; j < ny; j += 2)
          for (let i = 0; i < nx; i += 2) {
            const k = j * nx + i;
            // the lattice point between four cells stands for them
            const x = L.x0 + (i + 1) * ST,
              y = L.y0 + (j + 1) * ST;
            let light = 1;
            for (const q of sh) {
              if (x < q.b[0] || x > q.b[1] || y < q.b[2] || y > q.b[3]) continue;
              if (q.p ? GPSUN.inConvex(q.p, x, y) : GPSUN.inEllipse(q.e, x, y)) {
                light = Math.min(light, 1 - q.w);
                if (light <= 0) break;
              }
            }
            if (light > 0) {
              feld[k] += step * light;
              if (abend && t >= 16.5) abend[k] += step * light;
            }
          }
      }
      for (let j = 0; j < ny; j += 2)
        for (let i = 0; i < nx; i += 2) {
          const k = j * nx + i;
          for (const [dj, di] of [
            [0, 1],
            [1, 0],
            [1, 1],
          ])
            if (j + dj < ny && i + di < nx) {
              feld[k + dj * nx + di] = feld[k];
              if (abend) abend[k + dj * nx + di] = abend[k];
            }
        }
    };
    lauf(6, 21, 5.5, 21, 0.75, L.s6, false, L.ab);
    // v25-sinn: June as it is today – what grows in a bed goes by it (gb_ideen_natur.js pflanzungFuer); where things go is still weighed with the pavilion there
    if ((site.reserve || []).length)
      lauf(6, 21, 5.5, 21, 0.75, (L.s6h = new Float32Array(L.s6.length)), false, null, true);
    else L.s6h = L.s6;
    lauf(3, 21, 7, 18.5, 0.75, L.s3, true, null);
  }
  // ---- garden rooms along the plot's length (the brook's strip is room 0); k inner rooms, cut at the edges of today's buildings ----
  function raeume(L, k) {
    const { n } = L,
      raum = new Int8Array(n).fill(-1),
      hoch = L.box[3] - L.box[2] >= L.box[1] - L.box[0],
      pos = c => (hoch ? L.cy(c) : L.cx(c));
    let lo = Infinity,
      hi = -Infinity;
    for (let c = 0; c < n; c++)
      if (L.inn[c] && L.dB[c] >= 10) {
        lo = Math.min(lo, pos(c));
        hi = Math.max(hi, pos(c));
      }
    // the natural edges: where a building of today begins or ends along the length
    const kanten = [];
    for (const b of L.S.buildings) {
      const v = b.foot.map(p => (hoch ? p[1] : p[0]));
      kanten.push(Math.min(...v), Math.max(...v));
    }
    const cuts = [];
    for (let i = 1; i < k; i++) {
      let t = hi - ((hi - lo) * i) / k,
        best = null;
      for (const e of kanten)
        if (
          Math.abs(e - t) <= 3.2 &&
          cuts.every(c => Math.abs(c - e) > 7) &&
          (best === null || Math.abs(e - t) < Math.abs(best - t))
        )
          best = e;
      if (best !== null) t = best;
      cuts.push(halb(t));
    }
    const grenzen = [hi + 1, ...cuts, lo - 1];
    const R = [{ i: 0, bach: true, name: 'am Bach', a: 0, b: 0 }];
    for (let i = 0; i < k; i++) R.push({ i: i + 1, bach: false, a: grenzen[i + 1], b: grenzen[i] });
    for (let c = 0; c < n; c++) {
      if (!L.inn[c]) continue;
      if (L.dB[c] < 10) {
        raum[c] = 0;
        continue;
      }
      const p = pos(c);
      for (let i = 1; i <= k; i++)
        if (p <= R[i].b && p > R[i].a) {
          raum[c] = i;
          break;
        }
      if (raum[c] < 0) raum[c] = k;
    }
    // what each room is like: free ground, sun, quiet, its middle; what stands in it today gives it its name
    for (const r of R) Object.assign(r, { frei: 0, s6: 0, ruhe: 0, ab: 0, x: 0, y: 0, n: 0, last: 0, was: [] });
    for (let c = 0; c < n; c++) {
      const r = R[raum[c]];
      if (!r || !L.inn[c]) continue;
      r.n++;
      r.x += L.cx(c);
      r.y += L.cy(c);
      if (!(L.blk[c] & (BAUT | RES | BACH)) && L.dG[c] >= 1.5) {
        r.frei += ST * ST;
        r.s6 += L.s6[c];
        r.ab += L.ab[c];
        r.ruhe += L.ruhe[c];
      }
    }
    for (const r of R) {
      const m = Math.max(1, r.frei / (ST * ST));
      r.x /= Math.max(1, r.n);
      r.y /= Math.max(1, r.n);
      r.s6 /= m;
      r.ab /= m;
      r.ruhe /= m;
    }
    for (const b of L.site.buildings || []) {
      const m = mitte(b.foot),
        c = L.idx(m[0], m[1]),
        r = c >= 0 ? R[raum[c]] : null;
      if (r && !r.was.includes(b.key)) r.was.push(b.key);
    }
    const NAME = [
      ['bungalow', 'am Bungalow'],
      ['garage', 'in der Mitte'],
      ['holzhaus', 'am Holzhaus'],
      ['werkstatt', 'vor der Werkstatt'],
      ['carport', 'am Carport'],
    ];
    const used = new Set();
    for (const r of R) {
      if (r.bach) continue;
      const hit = NAME.find(([key, nm]) => r.was.includes(key) && !used.has(nm));
      r.name = hit ? hit[1] : r.i === k ? 'im Süden' : 'auf der Wiese';
      used.add(r.name);
    }
    return { R, raum, cuts, hoch, k };
  }
  // ------------------------------------------------------------- the garden being made -------------------------------------------------------------
  // every cell whose centre lies in the local rectangle [x0, x1, y0, y1] of a thing at (x, y, az) widened by pad: fn(cell) → false stops.
  // Returns false when stopped or when the rectangle leaves the grid.
  function zellen(L, x, y, az, rect, pad, fn) {
    const a = az * RAD,
      c = Math.sin(a),
      s = Math.cos(a),
      X0 = rect[0] - pad,
      X1 = rect[1] + pad,
      Y0 = rect[2] - pad,
      Y1 = rect[3] + pad;
    let ax0 = Infinity,
      ax1 = -Infinity,
      ay0 = Infinity,
      ay1 = -Infinity;
    for (const [lx, ly] of [
      [X0, Y0],
      [X1, Y0],
      [X1, Y1],
      [X0, Y1],
    ]) {
      const px = x + lx * c - ly * s,
        py = y + lx * s + ly * c;
      ax0 = Math.min(ax0, px);
      ax1 = Math.max(ax1, px);
      ay0 = Math.min(ay0, py);
      ay1 = Math.max(ay1, py);
    }
    if (ax0 < L.x0 || ay0 < L.y0 || ax1 > L.x0 + L.nx * ST || ay1 > L.y0 + L.ny * ST) return false;
    const i0 = Math.floor((ax0 - L.x0) / ST),
      i1 = Math.min(L.nx - 1, Math.floor((ax1 - L.x0) / ST)),
      j0 = Math.floor((ay0 - L.y0) / ST),
      j1 = Math.min(L.ny - 1, Math.floor((ay1 - L.y0) / ST));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = L.x0 + (i + 0.5) * ST - x,
          py = L.y0 + (j + 0.5) * ST - y,
          lx = px * c + py * s,
          ly = -px * s + py * c;
        if (lx < X0 || lx > X1 || ly < Y0 || ly > Y1) continue;
        if (fn(j * L.nx + i) === false) return false;
      }
    return true;
  }
  function welt(L, RM, R, opt) {
    const W = {
      L,
      RM,
      R,
      opt,
      stil: opt.stil,
      // what stands (with its outline and facts), what lies, the plants, the path lattice, the sentences for the text
      stand: [],
      flaechen: [],
      items: [],
      pflanzen: [],
      baeume: [],
      stuecke: [],
      saetze: [],
      ziele: [],
      plaetze: {},
      weil: [],
      // the candidates' lattice is shifted a little by the garden's seed: no two gardens try exactly the same places
      jx: R.int(2) * 0.5,
      jy: R.int(2) * 0.5,
      nid: 1,
    };
    return W;
  }
  const wallRect = B => [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy + B.foot.ver];
  // the place kept free before a door: 2.6 m wide, 2.3 m deep (the door swings, a path ends there)
  const vorRect = f => {
    const m = (f.door[0] + f.door[1]) / 2,
      yd = f.hy + f.ver;
    return [m - 1.3, m + 1.3, yd, yd + 2.3];
  };
  // how far a thing keeps from the boundary so that the adviser has nothing to say (ThürBO § 6: 3 m for buildings; smoke; compost)
  function grenzMass(typ, F) {
    if (!F.klein) return 3;
    if (F.funken) return 5;
    if (typ === 'kompost') return 1.5;
    return 1;
  }
  // how far a fire keeps from buildings (the adviser's reach)
  const funkenMass = typ => (typ === 'feuerstelle' ? 5 : 2);
  // ---- may a standing thing (a building, a small thing – not an area) stand here? every rule of the adviser that depends on the place,
  // a little stricter, plus what a gardener would not do. q: { auf: an area it may stand on, frei: no free place before the door needed,
  // krone: how deep under a crown of today it may stand (m, default by kind), nahOk: metres to buildings of today for small things }
  function passt(W, typ, o, x, y, az, q = {}) {
    const B = bau(typ, o);
    if (!B) return false;
    const L = W.L,
      F = B.facts,
      f = B.foot,
      rect = wallRect(B),
      gm = grenzMass(typ, F) + 0.2,
      glas = F.glas,
      kroneMin = q.krone !== undefined ? q.krone : glas || F.feuer ? 2.5 : F.geschlossen ? -1 : F.funken ? 3.5 : -99,
      bauMin = F.feuer ? 5.2 : F.funken ? funkenMass(typ) + 0.2 : F.klein ? (q.nahOk ?? 0.5) : 1.25;
    const gang = q.aufTyp && !q.gangHalten ? null : W.gang,
      okCell = k =>
        !!L.inn[k] &&
        !(L.blk[k] & ALLES) &&
        !(gang && gang[k]) &&
        L.dG[k] >= gm &&
        L.dB[k] >= 10.3 &&
        L.dBau[k] >= bauMin &&
        L.krD[k] >= kroneMin;
    if (!zellen(L, x, y, az, rect, 0.36, okCell)) return false;
    // the roof stays on the plot
    const it = { x, y, az };
    if (!F.klein && eckenVon(it, f.roof).some(p => !inP(p, L.site.boundary))) return false;
    // room before the door (the adviser asks for 1.1 m free of buildings; a path's end shall fit there)
    let vor = null;
    if (f.door && !q.frei) vor = vorRect(f);
    if (vor) {
      if (
        !zellen(
          L,
          x,
          y,
          az,
          vor,
          0.1,
          k => !!L.inn[k] && !(L.blk[k] & (BAUT | RES | STAMM | DING | BACH)) && L.dG[k] >= 0.8
        )
      )
        return false;
    }
    const poly = eckenVon(it, rect),
      rad = Math.hypot(Math.max(-rect[0], rect[1]), Math.max(-rect[2], rect[3])),
      vorP = vor ? eckenVon(it, vor) : null;
    // natur-ideen: the small things of today as the adviser knows them (site.klein): a surface may lie under them, nothing stands on one
    if (!F.flaeche && (L.site.klein || []).some(k => polyDist(poly, k.P) < 0.05)) return false;
    // (v27-insel: a garden of islands leaves the hedge of today where it is)
    if (
      W.organ &&
      W.organ.inseln &&
      (L.site.busch || []).some(b => inP([b[0], b[1]], poly) || edgeDist(b[0], b[1], poly) < 0.48 * b[2])
    )
      return false;
    // what stands already: no overlap, a metre between buildings, sparks, free doors
    for (const s of W.stand) {
      const dc = Math.hypot(s.cx - x, s.cy - y);
      if (dc > rad + s.rad + 6) continue;
      if (overlap(poly, s.poly)) return false;
      const d = polyDist(poly, s.poly);
      if (d < (F.klein || s.klein ? 0.45 : 1.25)) return false;
      if (F.funken && !s.klein && d < funkenMass(typ) + 0.2) return false;
      if (s.funken && !F.klein && d < funkenMass(s.typ) + 0.2) return false;
      if (s.vor && overlap(poly, s.vor)) return false;
      if (vorP && overlap(vorP, s.poly)) return false;
    }
    // what lies: nothing stands in a pond or a bed; on gravel, slabs, lawn and meadow only when the piece says so
    for (const a of W.flaechen) {
      if (a === q.auf || (q.aufTyp && q.aufTyp.includes(a.typ))) continue;
      if (Math.hypot(a.cx - x, a.cy - y) > rad + a.rad + 1) continue;
      if (overlap(poly, a.poly)) return false;
      if (vorP && a.fest && overlap(vorP, a.poly)) return false;
    }
    // planned trees: no trunk in it, no crown over a roof, a bed or a fire
    for (const t of W.baeume) {
      const dt = Math.hypot(t.x - x, t.y - y);
      if (dt > rad + t.r + 4) continue;
      if (inP([t.x, t.y], poly)) return false;
      const d = edgeDist(t.x, t.y, poly);
      if (d < 0.4) return false;
      if (!t.tree) continue;
      if ((!F.klein || typ === 'hochbeet') && d < t.r + 0.3) return false;
      if (F.feuer && dt < t.r + 2.9) return false;
      if (F.funken && dt < t.r + 3.4) return false;
    }
    return true;
  }
  // ---- may an area lie here? q: { ueber: [things it may lie under], stamm: trunks of today may stand in it } ----
  const NASS = { gemuese: 1, stauden: 1, rasen: 1 };
  function passtFl(W, typ, o, x, y, az, q = {}) {
    const B = bau(typ, o);
    if (!B) return false;
    const L = W.L,
      rect = wallRect(B),
      weich = typ === 'wiese' || typ === 'rasen',
      linie = B.facts.linie,
      weg = typ === 'mulchweg' || typ === 'kies' || typ === 'platten',
      mask = BAUT | RES | DING | ORT | BACH | (weich ? 0 : STAMM) | (weg || typ === 'rasen' ? 0 : WEG),
      bach = NASS[typ] || typ === 'teich' ? 10.3 : 0,
      krone = typ === 'teich' ? 1.5 : typ === 'gemuese' ? 0.5 : -99,
      rand = linie ? 0 : q.rand !== undefined ? q.rand : 0.5;
    const gang = weg || q.gangOk ? null : W.gang;
    if (
      !q.ohneZellen &&
      !zellen(
        L,
        x,
        y,
        az,
        rect,
        0.3,
        k =>
          !!L.inn[k] &&
          !(L.blk[k] & mask) &&
          !(gang && gang[k]) &&
          L.dG[k] >= rand &&
          L.dB[k] >= bach &&
          L.krD[k] >= krone
      )
    )
      return false;
    const it = { x, y, az },
      poly = eckenVon(it, rect);
    if (poly.some(p => !inP(p, L.site.boundary))) return false;
    if (typ === 'hecke' || typ === 'wildhecke') {
      // § 45 ThürNRG, measured from the middle of the plants; twice the distance keeps the adviser quiet beside pasture too
      const h = B.o.h,
        need = h <= 1 ? 0.25 : h <= 1.5 ? 0.5 : h <= 2 ? 0.75 : 0.75 + (h - 2),
        dm = polyDist(eckenVon(it, [-B.o.w / 2, B.o.w / 2, -0.01, 0.01]), L.site.boundary);
      if (dm < 2 * need + 0.05) return false;
    }
    // areas may touch (a path's run ends at a slab): the test takes an outline a little smaller
    const rad = Math.hypot(rect[1], Math.max(-rect[2], rect[3])),
      eng = eckenVon(it, [rect[0] + 0.04, rect[1] - 0.04, rect[2] + 0.04, rect[3] - 0.04]);
    for (const a of W.flaechen) {
      if (Math.hypot(a.cx - x, a.cy - y) > rad + a.rad + 0.5) continue;
      if (overlap(eng, a.poly)) return false;
    }
    const luft = q.luft ?? 0.25,
      pad = eckenVon(it, [rect[0] - luft, rect[1] + luft, rect[2] - luft, rect[3] + luft]);
    for (const s of W.stand) {
      if (q.ueber && q.ueber.includes(s)) continue;
      if (Math.hypot(s.cx - x, s.cy - y) > rad + s.rad + 0.5) continue;
      if (overlap(pad, s.poly)) return false;
      if (s.vor && !weg && !weich && overlap(poly, s.vor)) return false;
    }
    for (const t of W.baeume) {
      const d = inP([t.x, t.y], poly) ? 0 : edgeDist(t.x, t.y, poly);
      if (!weich && d < (weg ? 0.3 : 0.5)) return false;
      if (t.tree && (typ === 'gemuese' || typ === 'teich') && d < t.r + 0.2) return false;
    }
    return true;
  }
  // ---- set a thing: it joins the garden ----
  function leg(W, typ, o, x, y, az, st, extra = {}) {
    const ko = knapp(typ, o),
      B = bau(typ, ko),
      it = { typ, x: r1(x), y: r1(y), az: n360(az), o: ko, st: st || '' },
      rect = wallRect(B),
      poly = eckenVon(it, rect),
      c = ort(it, 0, B.foot.ver / 2),
      e = {
        it,
        typ,
        B,
        poly,
        cx: c[0],
        cy: c[1],
        rad: Math.hypot(Math.max(-rect[0], rect[1]), Math.max(-rect[2], rect[3])),
        klein: B.facts.klein,
        funken: B.facts.funken,
        st: st || '',
      };
    if (B.facts.flaeche) {
      // an area: `fest` – nothing walks through it (a pond, a bed, a hedge)
      e.fest = !(typ === 'wiese' || typ === 'rasen' || typ === 'kies' || typ === 'platten' || typ === 'mulchweg');
      // a yard or a terrace: the paths end at its edge
      if (extra.hof) e.hof = true;
      W.flaechen.push(e);
    } else {
      if (B.foot.door && !extra.frei) {
        e.vor = eckenVon(it, vorRect(B.foot));
        e.tuer = ort(it, (B.foot.door[0] + B.foot.door[1]) / 2, B.foot.hy + B.foot.ver + 1.3);
      }
      W.stand.push(e);
    }
    W.items.push(it);
    return e;
  }
  // ---- look for the best place of a standing thing. q: { az: [directions], raum, wo(x, y, k) → may it stand here at all, wert(x, y, az, k)
  // → the better the higher (−Infinity: no), box: [x0, x1, y0, y1], schritt, nimm: how many good places to choose among, flaeche: it
  // is an area, … and what passt takes }. Candidates lie on a lattice; the best `nimm` that break no rule are found, one is taken –
  // the better, the likelier (so every seed gives another garden, none a bad one).
  function suche(W, typ, o, q) {
    const B = bau(typ, o);
    if (!B) return null;
    const L = W.L,
      azs = q.az || [0, 90, 180, 270],
      box = q.box || L.box,
      stp = q.schritt || 1,
      cand = [],
      test = q.flaeche ? passtFl : passt;
    for (let y = halb(box[2]) + W.jy * (stp >= 1 ? 1 : 0); y <= box[3]; y += stp)
      for (let x = halb(box[0]) + W.jx * (stp >= 1 ? 1 : 0); x <= box[1]; x += stp) {
        const k = L.idx(x, y);
        if (k < 0 || !L.inn[k]) continue;
        if (q.raum != null && W.RM.raum[k] !== q.raum) continue;
        if (q.wo && !q.wo(x, y, k)) continue;
        for (const az of azs) {
          const w = q.wert ? q.wert(x, y, az, k) : 0;
          if (w > -1e8) cand.push({ x, y, az, w });
        }
      }
    if (!cand.length) return null;
    cand.sort((a, b) => b.w - a.w || a.y - b.y || a.x - b.x || a.az - b.az);
    const ok = [],
      nimm = q.nimm || 3,
      max = q.max || 700;
    for (let i = 0; i < cand.length && i < max && ok.length < nimm; i++) {
      const c = cand[i];
      // places right beside one already kept are the same place
      if (ok.some(g => Math.hypot(g.x - c.x, g.y - c.y) < (q.abstand ?? 2.5) && g.az === c.az)) continue;
      if (test(W, typ, o, c.x, c.y, c.az, q) && (!q.dazu || q.dazu(c))) ok.push(c);
    }
    if (!ok.length) return null;
    // the best one most of the time, the others the less the worse they are
    const span = Math.max(1e-6, ok[0].w - ok[ok.length - 1].w, Math.abs(ok[0].w) * 0.08);
    let sum = 0;
    const g = ok.map(c => {
      const v = Math.exp((-3 * (ok[0].w - c.w)) / span);
      sum += v;
      return v;
    });
    let r = W.R() * sum;
    for (let i = 0; i < ok.length; i++) {
      r -= g[i];
      if (r <= 0) return ok[i];
    }
    return ok[0];
  }
  const setz = (W, typ, o, q, st, extra) => {
    const p = suche(W, typ, o, q);
    return p ? leg(W, typ, o, p.x, p.y, p.az, st, extra) : null;
  };
  // ---- scores the recipes share ----
  // a building likes to stand with its back to the boundary, a little inside the 3-m line, its front to the garden
  function randWert(W, x, y, az, tief) {
    const L = W.L,
      d = L.at(L.dG, x, y),
      f = richt(az - 90),
      // the garden's inside lies where the boundary is farther away
      g = L.at(L.dG, x + f[0] * 3, y + f[1] * 3) - L.at(L.dG, x - f[0] * 3, y - f[1] * 3);
    // with its front to the boundary a building is wrong, however good the place
    if (L.at(L.dG, x + f[0] * 5, y + f[1] * 5) < 3.2) return -Infinity;
    return -0.35 * Math.abs(d - (3.2 + tief)) + 0.3 * clamp(g, -3, 3);
  }
  const feld = (W, F, x, y) => W.L.at(W.L[F], x, y);
  const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const satz = (W, g, t) => W.saetze.push({ g, t }); // (t: a text, or a function that writes it when the garden is done)
  // natur-ideen: how far it is from a place to the next building and the next crown once the garden is done – with what it brings itself (a tree house
  // by the fire, a willow at the pond); for sentences written at the end
  function naechst(W, x, y) {
    let zumBau = W.L.at(W.L.dBau, x, y),
      zurKrone = W.L.at(W.L.krD, x, y);
    for (const it of W.items) {
      const B = bau(it.typ, it.o),
        f = B.foot;
      if (B.facts.geschlossen)
        zumBau = Math.min(zumBau, edgeDist(x, y, eckenVon(it, [-f.hx, f.hx, -f.hy, f.hy + (f.ver || 0)])));
    }
    for (const t of W.baeume) if (t.tree) zurKrone = Math.min(zurKrone, weit([t.x, t.y], [x, y]) - t.r);
    return { bau: Math.max(0, zumBau), krone: Math.max(0, zurKrone) };
  }
  const HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  const himmel = deg => HIMMEL[Math.round(n360(GPSUN.wahr(deg)) / 45) % 8]; // (lage: the true heading)
  // the rooms a piece would like, best first. p: weights for sun, quiet, evening sun, near the house, near the workshop; platz: the
  // ground it needs (m²). A room that is full is left out; a little chance and what the last ideas did keep the gardens apart.
  function raumFuer(W, id, p) {
    const L = W.L,
      out = [];
    for (const r of W.RM.R) {
      if (r.bach) continue;
      const frei = r.frei - r.last;
      if (frei < (p.platz || 30) * 1.4) continue;
      const m = [r.x, r.y],
        h = L.haus ? 1 - sat(weit(m, [L.haus.x, L.haus.y]), 6, 40) : 0.5,
        wk = L.werk ? 1 - sat(weit(m, [L.werk.x, L.werk.y]), 6, 40) : 0.5;
      let w =
        (p.sonne || 0) * (r.s6 / 12) +
        (p.ruhe || 0) * r.ruhe +
        (p.abend || 0) * (r.ab / 3) +
        (p.haus || 0) * h +
        (p.werk || 0) * wk +
        0.3 * sat(frei, 40, 220);
      if (W.opt.vermeide && W.opt.vermeide.includes(id + '@' + r.i)) w -= 0.7;
      out.push({ r, w: w + W.R() * (p.rausch ?? 0.45) });
    }
    out.sort((a, b) => b.w - a.w);
    return out.map(e => e.r);
  }
  const platz = (W, id, e, r) => {
    W.plaetze[id] = { x: e.cx, y: e.cy, r: r ? r.i : 0, name: r ? r.name : '' };
    if (r) r.zweck = r.zweck || id;
    if (!W.stuecke.includes(id)) W.stuecke.push(id);
  };
  // a place a path shall lead to. g: 2 – a door, a main place (a longer way is worth it); r: how far from p the path may end (the half
  // width of a terrace)
  const ziel = (W, p, g, r) => W.ziele.push({ p, g: g || 1, r: r || 3.2, st: W.jetzt || '' });
  // where one sits: nothing that smells or smokes comes close
  const sitze = W =>
    ['sitzplatz', 'festplatz', 'pausenplatz', 'teichplatz', 'saunaplatz', 'laube']
      .map(k => W.plaetze[k])
      .filter(Boolean);
  // ------------------------------------------------------------- the pieces -------------------------------------------------------------
  // Each recipe sets its main thing where it is best and lets the rest follow; it returns true when the piece stands.
  const STUECK = {};
  // ---- the sauna place: quiet, at the edge, the veranda to the evening sun; the tub with distance to the timber, the shower at hand ----
  STUECK.saunaplatz = function* (W) {
    const L = W.L,
      veranda = W.ohne.has('sauna-veranda')
        ? false
        : W.ohne.has('sauna') || W.muss.has('sauna-veranda') || W.R.chance(0.6),
      typ = veranda ? 'sauna-veranda' : 'sauna',
      o = { farbe: W.stil.haus };
    if (W.dichte > 0.75) Object.assign(o, veranda ? { w: 3, d: 2.6 } : { w: 3, d: 2.4 });
    for (const r of raumFuer(W, 'saunaplatz', { ruhe: 2.2, abend: 0.5, haus: -0.3, platz: 75 })) {
      const s = setz(
        W,
        typ,
        o,
        {
          raum: r.i,
          // the veranda to the west (evening sun) or to the south; a plain sauna's door where the garden is
          az: veranda ? [0, 270] : [0, 270, 90, 180],
          wert: (x, y, az) => {
            const f = richt(az - 90);
            return (
              3 * feld(W, 'ruhe', x, y) +
              0.3 * feld(W, 'ab', x + f[0] * 3, y + f[1] * 3) +
              randWert(W, x, y, az, 0.8) +
              (az === 0 ? 0.5 : 0)
            );
          },
        },
        'saunaplatz'
      );
      if (!s) continue;
      r.last += 75;
      platz(W, 'saunaplatz', s, r);
      ziel(W, s.tuer, 2);
      yield 'anker';
      const f = richt(s.it.az - 90),
        seit = [-f[1], f[0]];
      // the tub: in sight of the door, not in its way, two metres and more from the timber wall
      let zub = null;
      if (!W.ohne.has('badezuber'))
        zub = setz(
          W,
          'badezuber',
          W.dichte < 0.4 ? { w: 2.4, d: 2.4 } : {},
          {
            box: [s.cx - 8, s.cx + 8, s.cy - 8, s.cy + 8],
            schritt: 0.5,
            az: [s.it.az],
            nimm: 2,
            wert: (x, y) => {
              const d = edgeDist(x, y, s.poly);
              if (d < 3.5 || d > 6.5) return -Infinity;
              const v = [x - s.cx, y - s.cy],
                vorn = v[0] * f[0] + v[1] * f[1],
                quer = Math.abs(v[0] * seit[0] + v[1] * seit[1]);
              return (
                -0.5 * Math.abs(d - 4) + (vorn > 0 ? 0.8 : 0) - (vorn > 0 && quer < 1.6 ? 2 : 0) + feld(W, 'ruhe', x, y)
              );
            },
          },
          'saunaplatz'
        );
      // the shower: at the sauna's side wall, its slatted walls to the outside
      if (!W.ohne.has('dusche'))
        setz(
          W,
          'dusche',
          {},
          {
            box: [s.cx - 5, s.cx + 5, s.cy - 5, s.cy + 5],
            schritt: 0.5,
            az: [n360(s.it.az + 90), n360(s.it.az - 90)],
            nimm: 1,
            wert: (x, y, az) => {
              const d = edgeDist(x, y, s.poly);
              if (d < 1.3 || d > 2.6) return -Infinity;
              const v = [x - s.cx, y - s.cy],
                vorn = v[0] * f[0] + v[1] * f[1],
                // its open side looks to the sauna
                fd = richt(az - 90),
                zu = -(v[0] * fd[0] + v[1] * fd[1]);
              return (
                -Math.abs(d - 1.6) -
                (vorn > 0.8 ? 1.5 : 0) +
                (zu > 0 ? 1 : -2) -
                (zub ? 0.15 * Math.hypot(x - zub.cx, y - zub.cy) : 0)
              );
            },
          },
          'saunaplatz'
        );
      // firewood under a roof of its own, behind or beside the sauna
      if (W.dichte > 0.3 && !W.ohne.has('holzlager'))
        setz(
          W,
          'holzlager',
          { w: 2, d: 0.9, farbe: W.stil.neben },
          {
            box: [s.cx - 7, s.cx + 7, s.cy - 7, s.cy + 7],
            schritt: 0.5,
            nimm: 1,
            wert: (x, y, az) => {
              const d = edgeDist(x, y, s.poly);
              if (d < 1.8 || d > 4.5) return -Infinity;
              const v = [x - s.cx, y - s.cy],
                vorn = v[0] * f[0] + v[1] * f[1],
                fd = richt(az - 90);
              return (
                -0.4 * d -
                (vorn > 0.5 ? 1.2 : 0) -
                0.6 * (v[0] * fd[0] + v[1] * fd[1] > 0 ? 1 : 0) +
                0.3 * randWert(W, x, y, az, 0)
              );
            },
          },
          'saunaplatz'
        );
      // a screen where the tub is looked at from: the side of the lane or the neighbours' yard
      if (zub && W.dichte > 0.45 && !W.ohne.has('sichtschutz')) {
        const g = [
            feld(W, 'ruhe', zub.cx + 3, zub.cy) - feld(W, 'ruhe', zub.cx - 3, zub.cy),
            feld(W, 'ruhe', zub.cx, zub.cy + 3) - feld(W, 'ruhe', zub.cx, zub.cy - 3),
          ],
          dir = Math.abs(g[0]) > Math.abs(g[1]) ? [-Math.sign(g[0]) || 1, 0] : [0, -Math.sign(g[1]) || 1],
          p = [zub.cx + dir[0] * 2.4, zub.cy + dir[1] * 2.4],
          az = dir[0] ? 0 : 90;
        if (passtFl(W, 'sichtschutz', {}, halb(p[0]), halb(p[1]), az))
          leg(W, 'sichtschutz', {}, halb(p[0]), halb(p[1]), az, 'saunaplatz');
      }
      const dl = L.site.lane && L.site.lane.length > 1 ? lineDist(s.cx, s.cy, L.site.lane) : 0;
      satz(
        W,
        9,
        `Die Sauna steht ${r.name}${dl > 20 ? ', ' + de(dl, 0) + ' m vom Feldweg' : ''}, mit dem Rücken zur Grenze (${de(L.at(L.dG, s.cx, s.cy), 0)} m)` +
          (veranda
            ? s.it.az === 0
              ? '; ihre Veranda schaut nach Westen in die Abendsonne'
              : `; ihre Veranda schaut nach ${himmel(s.it.az - 90)} in den Garten`
            : `; die Tür geht nach ${himmel(s.it.az - 90)} in den Garten`) +
          (zub ? `. Der Badezuber hält ${de(polyDist(zub.poly, s.poly))} m Abstand zum Holz der Sauna.` : '.')
      );
      return true;
    }
    return false;
  };
  // ---- the pond: in the open, in the sun, a bench that looks over the water, flowers behind the bench ----
  STUECK.teichplatz = W => {
    const L = W.L,
      gr = W.dichte > 0.65 ? { w: 5.5, d: 3.8 } : W.dichte < 0.3 ? { w: 3.4, d: 2.6 } : {};
    for (const r of raumFuer(W, 'teichplatz', { sonne: 1.2, ruhe: 0.8, platz: 70 })) {
      const t = setz(
        W,
        'teich',
        gr,
        {
          flaeche: true,
          raum: r.i,
          az: [90, 180],
          rand: 3,
          luft: 2,
          wert: (x, y) =>
            0.22 * feld(W, 's6', x, y) +
            0.14 * Math.min(8, feld(W, 'krD', x, y)) +
            0.8 * feld(W, 'ruhe', x, y) +
            0.1 * Math.min(7, feld(W, 'dG', x, y)) +
            0.06 * Math.min(8, feld(W, 'dBau', x, y)),
        },
        'teichplatz'
      );
      if (!t) continue;
      r.last += 70;
      platz(W, 'teichplatz', t, r);
      const hd = t.B.foot.hy,
        az = n360(t.it.az + 180),
        soll = ort(t.it, 0, hd + 1.4);
      // the bench on the near side (the reeds stand on the far one), its front to the water
      const bank = setz(
        W,
        'gartenbank',
        {},
        {
          box: [soll[0] - 1.5, soll[0] + 1.5, soll[1] - 1.5, soll[1] + 1.5],
          schritt: 0.5,
          az: [az],
          nimm: 1,
          wert: (x, y) => -Math.hypot(x - soll[0], y - soll[1]),
        },
        'teichplatz'
      );
      if (bank) ziel(W, ort(bank.it, 0, -1.1), 1);
      else ziel(W, ort(t.it, 0, hd + 1.2), 1);
      if (bank && W.dichte > 0.35 && !W.ohne.has('stauden')) {
        const p = ort(t.it, 0, hd + 3.2),
          so = { w: Math.max(3, t.B.o.w), d: 1.4 };
        if (passtFl(W, 'stauden', so, halb(p[0]), halb(p[1]), t.it.az, { rand: 1 }))
          leg(W, 'stauden', so, halb(p[0]), halb(p[1]), t.it.az, 'teichplatz');
      }
      // garten-wasser2: a spring stone (class "allein") on the side of the pond; it draws no random numbers, so the pond, the
      // bench and the stauden stay where they are – one side, then the other; if neither fits, nothing is set
      if (W.dichte > 0.35 && !W.ohne.has('quellstein')) {
        const so = { w: 1, d: 1 },
          a = t.B.foot.hx + 1.4,
          p1 = ort(t.it, a, 0),
          p2 = ort(t.it, -a, 0);
        if (passtFl(W, 'quellstein', so, halb(p1[0]), halb(p1[1]), t.it.az, { rand: 1 }))
          leg(W, 'quellstein', so, halb(p1[0]), halb(p1[1]), t.it.az, 'teichplatz');
        else if (passtFl(W, 'quellstein', so, halb(p2[0]), halb(p2[1]), t.it.az, { rand: 1 }))
          leg(W, 'quellstein', so, halb(p2[0]), halb(p2[1]), t.it.az, 'teichplatz');
      }
      satz(
        W,
        7,
        () =>
          `Der Teich liegt offen ${r.name}: ${de(naechst(W, t.cx, t.cy).krone, 0)} m bis zur nächsten Krone, ${de(L.at(L.s6, t.cx, t.cy), 0)} Stunden Sonne im Juni` +
          (bank ? `; die Bank schaut übers Wasser nach ${himmel(bank.it.az - 90)}.` : '.')
      );
      return true;
    }
    return false;
  };
  // ---- the seat by the house: evening sun, a few steps from the door ----
  STUECK.sitzplatz = W => {
    const L = W.L,
      h = L.haus,
      wert = (x, y) => {
        const d = h ? weit([x, y], [h.ax, h.ay]) : 8;
        return (
          0.5 * feld(W, 'ab', x, y) +
          0.08 * feld(W, 's6', x, y) -
          0.1 * Math.abs(d - 8) +
          0.4 * feld(W, 'ruhe', x, y) +
          0.07 * Math.min(6, feld(W, 'krD', x, y))
        );
      },
      arten = (W.pal && W.pal.sitz ? W.pal.sitz.slice() : W.R.misch(['pergola', 'sitzplatz', 'deck'])).filter(
        a => !W.ohne.has(a === 'deck' ? 'holzdeck' : a)
      );
    if (W.muss.has('pergola')) arten.unshift('pergola');
    if (W.muss.has('holzdeck')) arten.unshift('deck');
    for (const art of arten) {
      let e = null;
      if (art === 'pergola') {
        // a pergola over slabs: the slabs reach a little beyond the posts
        const po = { farbe: W.stil.neben },
          pl = { w: 4.4, d: 3.6 };
        e = setz(
          W,
          'pergola',
          po,
          { az: [0, 90], wert, dazu: c => passtFl(W, 'platten', pl, c.x, c.y, c.az, { rand: 1.5 }) },
          'sitzplatz'
        );
        if (e) {
          leg(W, 'platten', pl, e.it.x, e.it.y, e.it.az, 'sitzplatz');
          // feat/garten-gestalt: vines at the pergola (wine, kiwi)
          if (W.pal && W.pal.kletter) kletterAn(W, e, pl);
        }
      } else if (art === 'sitzplatz')
        e = setz(W, 'sitzplatz', W.dichte > 0.6 ? { w: 3.6, d: 3 } : {}, { az: [0, 90], wert }, 'sitzplatz');
      else {
        e = setz(W, 'holzdeck', {}, { az: [0, 90], wert }, 'sitzplatz');
        if (e) {
          // a bench at its eastern or northern edge, looking over the deck to the west or south
          const ost = e.it.az === 90,
            p = ost ? [e.cx + e.B.o.w / 2 + 0.6, e.cy] : [e.cx, e.cy + e.B.o.w / 2 + 0.6];
          setz(
            W,
            'gartenbank',
            {},
            {
              box: [p[0] - 1, p[0] + 1, p[1] - 1, p[1] + 1],
              schritt: 0.5,
              az: [ost ? 0 : 270],
              nimm: 1,
              wert: (x, y) => -Math.hypot(x - p[0], y - p[1]),
            },
            'sitzplatz'
          );
        }
      }
      if (!e) continue;
      const k = L.idx(e.cx, e.cy),
        r = W.RM.R[W.RM.raum[k]] || null;
      if (r) r.last += 30;
      platz(W, 'sitzplatz', e, r);
      ziel(W, [e.cx, e.cy], 2);
      if (W.dichte > 0.5 && !W.ohne.has('stauden')) {
        // a border of perennials along the side that looks away from the house
        const so = { w: Math.max(3, e.B.o.w + 0.6), d: 1.2 };
        for (const s of [-1, 1]) {
          const p = ort(e.it, 0, s * (e.B.o.d / 2 + (art === 'pergola' ? 1.5 : 1.1)));
          if (passtFl(W, 'stauden', so, halb(p[0]), halb(p[1]), e.it.az, { rand: 1 })) {
            leg(W, 'stauden', so, halb(p[0]), halb(p[1]), e.it.az, 'sitzplatz');
            break;
          }
        }
      }
      satz(
        W,
        5,
        `Der Sitzplatz ${art === 'pergola' ? 'unter der Pergola ' : art === 'deck' ? 'auf dem Holzdeck ' : ''}liegt ${h ? de(weit([e.cx, e.cy], [h.x, h.y]), 0) + ' m vom Bungalow' : r ? r.name : 'im Garten'} und hat im Juni ${de(L.at(L.ab, e.cx, e.cy), 0)} Stunden Abendsonne.`
      );
      return true;
    }
    return false;
  };
  // ---- the fire: five metres and more from every building and crown, benches around it ----
  STUECK.feuerplatz = W => {
    // the fire finds few places on this plot (five metres to every building, the boundary and the crowns): the rooms it likes first,
    // then anywhere
    const wahl = [...raumFuer(W, 'feuerplatz', { ruhe: 0.6, abend: 0.6, sonne: 0.2, platz: 50 }), null].flatMap(r =>
      (W.dichte < 0.35 ? [{ w: 2.6, d: 2.6 }] : [{}, { w: 2.6, d: 2.6 }]).map(o => [r, o])
    );
    for (const [r, o] of wahl) {
      const f = setz(
        W,
        'feuerstelle',
        o,
        {
          raum: r ? r.i : null,
          az: [0],
          wert: (x, y) =>
            0.2 * Math.min(10, feld(W, 'dBau', x, y)) +
            0.15 * Math.min(9, feld(W, 'krD', x, y)) +
            0.5 * feld(W, 'ruhe', x, y) +
            0.2 * feld(W, 'ab', x, y) +
            0.1 * Math.min(9, feld(W, 'dG', x, y)),
        },
        'feuerplatz'
      );
      if (!f) continue;
      if (r) r.last += 120;
      platz(W, 'feuerplatz', f, r);
      ziel(W, [f.cx, f.cy - f.B.o.d / 2 - 0.8], 1);
      // benches north and east of it: one looks into the fire and into the evening
      const n = W.dichte > 0.55 ? 2 : 1,
        wo = W.R.misch([0, 90, 45]).slice(0, n);
      for (const th of wo) {
        const u = richt(th),
          rr = f.B.o.w / 2 + 1.3,
          p = [f.cx + u[0] * rr, f.cy + u[1] * rr];
        setz(
          W,
          'gartenbank',
          {},
          {
            box: [p[0] - 0.6, p[0] + 0.6, p[1] - 0.6, p[1] + 0.6],
            schritt: 0.5,
            az: [n360(th + 270)],
            nimm: 1,
            wert: (x, y) => -Math.hypot(x - p[0], y - p[1]),
          },
          'feuerplatz'
        );
      }
      satz(W, 4, () => {
        const q = naechst(W, f.cx, f.cy);
        return `Die Feuerstelle liegt frei ${r ? r.name : 'im Garten'}: ${de(q.bau - f.B.o.w / 2, 0)} m bis zum nächsten Bau, ${de(Math.max(0, q.krone - f.B.o.w / 2), 0)} m bis zur nächsten Krone.`;
      });
      return true;
    }
    return false;
  };
  // ---- the compost: half shade, at the edge, near the beds, away from every seat, the barrow gets there ----
  STUECK.kompostplatz = W => {
    const L = W.L,
      kg = W.plaetze.kuechengarten,
      S = sitze(W),
      e = setz(
        W,
        'kompost',
        W.dichte > 0.7 ? { w: 3, d: 1 } : {},
        {
          wo: (x, y) => S.every(s => Math.hypot(x - s.x, y - s.y) > 8) && (!kg || Math.hypot(x - kg.x, y - kg.y) < 18),
          wert: (x, y, az) => {
            const s6 = feld(W, 's6', x, y),
              kr = feld(W, 'krD', x, y);
            return (
              -0.2 * Math.abs(s6 - 6.5) +
              (kr > -2.5 && kr < 2 ? 0.8 : 0) -
              0.3 * Math.abs(feld(W, 'dG', x, y) - 2.4) +
              (kg ? -0.2 * Math.abs(Math.hypot(x - kg.x, y - kg.y) - 8) : 0) +
              0.4 * randWert(W, x, y, az, -0.8)
            );
          },
        },
        'kompostplatz'
      );
    if (!e) return false;
    platz(W, 'kompostplatz', e, null);
    ziel(W, ort(e.it, 0, e.B.o.d / 2 + 0.9), 1);
    const kr = L.at(L.krD, e.cx, e.cy);
    satz(
      W,
      2,
      `Der Kompost steht ${kr < 1.5 ? 'im Halbschatten am Rand' : 'am Rand'}, ${de(L.at(L.dG, e.cx, e.cy))} m von der Grenze${S.length ? ' und weit weg von den Sitzplätzen' : ''}.`
    );
    return true;
  };
  // ---- the kitchen garden: in the sun, near the house and the water; the greenhouse with its long side to the south, raised beds
  // north-south, a cold frame that leans to the south, the tank at the glass roof's gutter ----
  STUECK.kuechengarten = function* (W) {
    const L = W.L,
      wasser = (L.site.doors || []).find(d => d.key === 'greenhouse') || L.haus || { x: 0, y: 0 };
    for (const r of raumFuer(W, 'kuechengarten', { sonne: 2, haus: 0.8, platz: 110 })) {
      let gh = null;
      if (!W.ohne.has('gewaechshaus'))
        gh = setz(
          W,
          'gewaechshaus',
          Object.assign({ farbe: W.stil.glas }, W.dichte > 0.8 ? { w: 3.2, d: 4.4 } : {}),
          {
            raum: r.i,
            az: [0, 180],
            wert: (x, y, az) =>
              0.3 * feld(W, 's6', x, y) +
              0.25 * feld(W, 's3', x, y) +
              0.06 * Math.min(8, feld(W, 'krD', x, y)) -
              0.03 * weit([x, y], [wasser.x, wasser.y]) +
              0.5 * randWert(W, x, y, az, 1.5),
          },
          'kuechengarten'
        );
      if (gh) {
        ziel(W, gh.tuer, 2);
        yield 'anker';
      }
      // the beds: beside the greenhouse, else at the sunniest place of the room
      let anker = gh ? [gh.cx, gh.cy] : null;
      const gm = setz(
        W,
        'gemuese',
        W.dichte > 0.55 ? { w: 6, d: 5.7 } : {},
        {
          flaeche: true,
          raum: r.i,
          schritt: 0.5,
          az: [90, 0],
          rand: 2,
          luft: 1,
          nimm: 2,
          wert: (x, y) =>
            0.3 * feld(W, 's6', x, y) +
            0.1 * feld(W, 's3', x, y) -
            (anker ? 0.25 * Math.abs(weit([x, y], anker) - 6) : 0.03 * weit([x, y], [wasser.x, wasser.y])),
        },
        'kuechengarten'
      );
      if (!gh && !gm) continue;
      if (!anker) anker = [gm.cx, gm.cy];
      r.last += 110;
      platz(W, 'kuechengarten', gh || gm, r);
      if (gm) ziel(W, ort(gm.it, 0, gm.B.o.d / 2 + 0.8), 1);
      // raised beds in a row, each north-south, a barrow's width between them
      let nb = 0;
      if (!W.ohne.has('hochbeet')) {
        const n = 2 + (W.dichte > 0.5 ? 1 : 0) + (W.dichte > 0.8 ? 1 : 0),
          dx = 1.9,
          ref = gm ? [gm.cx, gm.cy] : anker,
          p = suche(
            W,
            'hochbeet',
            {},
            {
              raum: r.i,
              schritt: 0.5,
              az: [0],
              nimm: 2,
              wert: (x, y) =>
                0.25 * feld(W, 's6', x + (dx * (n - 1)) / 2, y) -
                0.3 * Math.abs(weit([x + (dx * (n - 1)) / 2, y], ref) - 6),
              dazu: c => {
                for (let i = 1; i < n; i++) if (!passt(W, 'hochbeet', {}, c.x + i * dx, c.y, 0)) return false;
                return true;
              },
            }
          );
        if (p)
          for (let i = 0; i < n; i++) {
            leg(W, 'hochbeet', {}, p.x + i * dx, p.y, 0, 'kuechengarten');
            nb++;
          }
      }
      // the cold frame: south of the beds or the greenhouse, its glass to the sun
      if (W.dichte > 0.3 && !W.ohne.has('fruehbeet')) {
        const ref = gm ? [gm.cx, gm.cy] : anker;
        setz(
          W,
          'fruehbeet',
          {},
          {
            box: [ref[0] - 7, ref[0] + 7, ref[1] - 7, ref[1] + 7],
            schritt: 0.5,
            az: [270],
            nimm: 1,
            wert: (x, y) =>
              0.3 * feld(W, 's3', x, y) + 0.1 * feld(W, 's6', x, y) - 0.4 * Math.abs(weit([x, y], ref) - 4.5),
          },
          'kuechengarten'
        );
      }
      // rain water: the tank at the greenhouse's back
      if (gh && !W.ohne.has('wassertank'))
        setz(
          W,
          'wassertank',
          {},
          {
            box: [gh.cx - 5, gh.cx + 5, gh.cy - 5, gh.cy + 5],
            schritt: 0.5,
            az: [gh.it.az],
            nimm: 1,
            wert: (x, y) => {
              const d = edgeDist(x, y, gh.poly),
                f = richt(gh.it.az - 90),
                vorn = (x - gh.cx) * f[0] + (y - gh.cy) * f[1];
              return d < 1.1 || d > 2 ? -Infinity : -Math.abs(d - 1.3) - (vorn > 0 ? 2 : 0);
            },
          },
          'kuechengarten'
        );
      satz(
        W,
        8,
        `Der Küchengarten liegt ${r.name} in der Sonne (${de(L.at(L.s6, anker[0], anker[1]), 0)} Stunden im Juni)` +
          (gh ? ', das Gewächshaus mit der langen Seite nach Süden' : '') +
          (nb ? `, ${nb} Hochbeete in Nord-Süd-Richtung` : '') +
          (gh ? '; das Glasdach füllt den Wassertank.' : '.')
      );
      return true;
    }
    return false;
  };
  // ---- the tool shed: near the beds or the workshop, its door to the garden ----
  STUECK.geraete = W => {
    const ref = W.plaetze.kuechengarten || W.plaetze.werkhof || (W.L.werk ? { x: W.L.werk.ax, y: W.L.werk.ay } : null),
      e = setz(
        W,
        'schuppen',
        { farbe: W.stil.neben },
        {
          wert: (x, y, az) =>
            (ref ? -0.12 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - 8) : 0) +
            randWert(W, x, y, az, 0) +
            0.3 * feld(W, 'ruhe', x, y),
        },
        'geraete'
      );
    if (!e) return false;
    platz(W, 'geraete', e, null);
    ziel(W, e.tuer, 1);
    return true;
  };
  // ------------------------------------------------------------- plants -------------------------------------------------------------
  // the grown crown as the advisers take it (gplan/gplan_model.js: the size varies a little with the plant's place)
  const kroneVon = (p, x, y) => GPMODEL.sizeAt(p, 999, GPMODEL.seedOf({ id: p.id, x, y })).w / 2;
  // v25-stimmig: what one sits, lies or eats at – no shrub grows into it (a hazel had swallowed half of a hanging chair)
  const SITZT = /stuhl|sessel|liege|bank|haengematte|tisch|tafel|garnitur/,
    zumSitzen = it => SITZT.test(it.o && it.o.moebel && it.o.moebel[0] ? it.o.moebel[0].d : it.typ);
  // ---- may a plant stand here? the plant adviser's rules that depend on the place (boundary, buildings, paths, brook, crowns, light)
  // and the building adviser's (no crown over a roof, a bed, a pond, a fire) ----
  function passtPfl(W, p, x, y, q = {}) {
    const L = W.L,
      k = L.idx(x, y);
    if (k < 0 || !L.inn[k] || L.blk[k] & ALLES || (W.gang && W.gang[k])) return false;
    const tree = GPMODEL.isTree(p),
      woody = tree || p.schicht === 'strauch',
      R = kroneVon(p, x, y),
      g = W.db.legal.get(p.nachbarrecht),
      b = p.boden || {},
      licht = p.licht || [];
    if (L.dG[k] < Math.max(0.6, (g ? g.abstand_m : 0) + 0.25)) return false;
    if (L.dBau[k] < (woody ? R + 0.55 : 0.6)) return false;
    if (L.dWeg[k] < (tree ? R + 0.8 : 1.1)) return false;
    if (L.dB[k] < 6.3 && (b.staunaesse === 'nein' || !(b.feuchte || []).some(f => f === 'feucht' || f === 'nass')))
      return false;
    // crowns of today: a new tree keeps out of them, a shrub may stand at their edge
    // (v27-insel: q.krone false – an island round an old tree is planted under it on purpose, with what bears half shade)
    if (q.krone !== false && L.krD[k] < (tree ? 0.55 * R : woody ? -0.5 : -99)) return false;
    // light as the adviser counts it: full sun for those that need it
    const s6 = L.s6[k];
    if (licht.length === 1 && licht[0] === 'sonne' ? s6 < 9.5 : !licht.includes('schatten') && s6 < 5) return false;
    for (const t of W.baeume) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < 0.4) return false;
      if (woody && t.woody) {
        if (tree === t.tree ? d < 0.86 * (R + t.r) : d < 1.2) return false;
      }
      // light under a planned tree: only what bears half shade
      if (t.tree && !tree && d < t.r && !licht.includes('halbschatten') && !licht.includes('schatten')) return false;
    }
    for (const s of W.stand) {
      const dc = Math.hypot(s.cx - x, s.cy - y);
      if (dc > s.rad + R + 4) continue;
      if (inP([x, y], s.poly)) return false;
      const d = edgeDist(x, y, s.poly);
      if (d < (woody ? 0.7 : 0.4)) return false;
      if (woody && !tree && d < 0.85 * R && zumSitzen(s.it)) return false; // (v25-stimmig)
      if (s.vor && inP([x, y], s.vor)) return false;
      if (!tree) continue;
      if ((!s.klein || s.typ === 'hochbeet') && d < R + 0.35) return false;
      const d0 = Math.hypot(s.it.x - x, s.it.y - y);
      if (s.B.facts.feuer && d0 < R + 2.9) return false;
      if (s.funken && d0 < R + 3.4) return false;
    }
    // natur-ideen: off the swinging ways – a tree so far that nobody ducks under its lowest boughs, a shrub with its whole width
    if (W.wegD && W.wegD[k] < (tree ? clamp(0.62 * R, 0.9, 2.3) : woody ? clamp(R, 0.7, 1.7) : 0.3)) return false;
    // (v27-insel: a small fruit tree is grown after ten years: with all of its crown off the way)
    if (tree && W.wegD && W.organ && W.organ.inseln && W.wegD[k] < Math.min(2.4, GPMODEL.sizeAt(p, 10).w / 2 - 0.3))
      return false;
    for (const a of W.flaechen) {
      if (a.weg && a.form) continue;
      if (Math.hypot(a.cx - x, a.cy - y) > a.rad + R + 1) continue;
      // a tree or a shrub may stand in a meadow, not on the lawn people play on
      const weich = a.typ === 'wiese' || a.typ === 'rasen',
        inn = inP([x, y], a.poly);
      if (inn && !(a.typ === 'wiese' && woody && q.inWiese !== false && !a.fest)) return false; // (v27-insel: fest – a clearing stays one)
      if (inn && a.art === 'huegel') return false; // (v25-stimmig: a mound is for flowers, no shrub on it)
      if (a.typ === 'rasen' && !inn && edgeDist(x, y, a.poly) < 0.8) return false;
      const d = inn ? 0 : edgeDist(x, y, a.poly);
      if (!weich && d < (woody ? 0.7 : 0.3)) return false;
      if (tree && (a.typ === 'gemuese' || a.typ === 'teich') && d < R + 0.3) return false;
    }
    return q.licht === false || lichtOk(W, p, x, y);
  }
  // the share of a June day a plant stands in shade, as the plant adviser counts it (gplan/gplan_rules.js, rule 8): at half its height,
  // shaded by the buildings, the trees of today and the planned plants at that age. dazu: one more planned plant { p, x, y }
  function schatten(W, p, x, y, alter, dazu) {
    const cs = W.L.S.buildings.filter(b => b.h).map(b => ({ foot: b.foot, h: b.h }));
    for (const t of W.L.S.trees)
      cs.push({ x: t[0], y: t[1], c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] } });
    const z = GPMODEL.sizeAt(p, alter, GPMODEL.seedOf({ id: p.id, x, y })).h * 0.5;
    for (const t of dazu ? [...W.baeume, dazu] : W.baeume) {
      if (t.x === x && t.y === y) continue;
      const c = GPMODEL.crown(t.p, GPMODEL.sizeAt(t.p, alter, GPMODEL.seedOf({ id: t.p.id, x: t.x, y: t.y })));
      if (c.zc + c.a > z + 0.05) cs.push({ x: t.x, y: t.y, c });
    }
    return GPSUN.shadeShare(x, y, z, cs, 2026, 6, 21, 40).share;
  }
  const lichtArt = p => {
    const l = p.licht || [];
    return l.length === 1 && l[0] === 'sonne' ? 0.45 : !l.includes('schatten') ? 0.75 : 2;
  };
  // does the light still suffice for this plant here, and for those already planted when it has grown?
  function lichtOk(W, p, x, y) {
    const lim = lichtArt(p),
      neu = { p, x, y };
    for (const alter of [0, 20]) {
      if (lim < 2 && schatten(W, p, x, y, alter) > lim) return false;
      if (alter && (GPMODEL.isTree(p) || p.schicht === 'strauch'))
        for (const t of W.baeume) {
          const l2 = lichtArt(t.p);
          if (l2 < 2 && Math.hypot(t.x - x, t.y - y) < 14 && schatten(W, t.p, t.x, t.y, alter, neu) > l2) return false;
        }
    }
    return true;
  }
  function pflanz(W, id, x, y, st) {
    const p = W.db.byId.get(id);
    if (!p) return null;
    const e = {
      x,
      y,
      r: kroneVon(p, x, y),
      tree: GPMODEL.isTree(p),
      woody: GPMODEL.isTree(p) || p.schicht === 'strauch',
      id,
      p,
      st,
    };
    W.baeume.push(e);
    W.pflanzen.push({ id, x, y, st: st || '' });
    return e;
  }
  // the best place for a plant on a half-metre lattice in a box (q.wert the higher the better)
  function suchePfl(W, id, q) {
    const p = W.db && W.db.byId.get(id);
    if (!p) return null;
    const L = W.L,
      box = q.box || L.box,
      stp = q.schritt || 1,
      cand = [];
    for (let y = halb(box[2]) + W.jy * (stp >= 1 ? 1 : 0); y <= box[3]; y += stp)
      for (let x = halb(box[0]) + W.jx * (stp >= 1 ? 1 : 0); x <= box[1]; x += stp) {
        const k = L.idx(x, y);
        if (k < 0 || !L.inn[k]) continue;
        if (q.raum != null && W.RM.raum[k] !== q.raum) continue;
        const w = q.wert ? q.wert(x, y, k) : 0;
        if (w > -1e8) cand.push({ x, y, w });
      }
    cand.sort((a, b) => b.w - a.w || a.y - b.y || a.x - b.x);
    for (let i = 0; i < cand.length && i < (q.max || 500); i++)
      if (passtPfl(W, p, cand[i].x, cand[i].y, q) && (!q.dazu || q.dazu(cand[i]))) return cand[i];
    return null;
  }
  // ---- the orchard: fruit trees with their pollinators, as far apart as their crowns ask, near each other and in line; where the
  // large crowns find no room, small trees (quince, medlar) take their place; a bench under them ----
  STUECK.obstwiese = W => {
    if (!W.db) return false;
    const L = W.L,
      OB = (W.pal && W.pal.obst) || D.OBST,
      sets = [OB[0], ...W.R.misch(OB.slice(1))].filter(s => s.ids.every(id => W.db.byId.has(id))),
      n = clamp(Math.round(2 + W.dichte * 4), 2, 6),
      gesetzt = [],
      // the room the orchard would like: the first tree looks there, the others follow it
      lieb = raumFuer(W, 'obstwiese', { sonne: 1.5, ruhe: 0.2, platz: 60 })[0] || null;
    for (const s of sets) {
      if (gesetzt.length + s.ids.length > n) continue;
      const neu = [];
      for (const id of s.ids) {
        const p = W.db.byId.get(id),
          R0 = GPMODEL.finalSize(p).w / 2,
          alle = [...gesetzt, ...neu],
          c = suchePfl(W, id, {
            max: 1200,
            wert: (x, y, k) => {
              let w =
                0.25 * feld(W, 's6', x, y) +
                0.08 * Math.min(8, feld(W, 'dBau', x, y)) -
                0.5 * Math.max(0, R0 + 0.3 - feld(W, 'dG', x, y));
              if (lieb && W.RM.raum[k] === lieb.i) w += 1;
              // near the others, in line with them
              let nah = 99;
              for (const t of alle) {
                const d = Math.hypot(t.x - x, t.y - y);
                nah = Math.min(nah, Math.abs(d - 0.95 * (t.r + R0)));
                if (Math.abs(t.x - x) < 0.3 || Math.abs(t.y - y) < 0.3) w += 0.4;
              }
              if (alle.length) w -= 0.2 * Math.min(nah, 25);
              return w;
            },
          });
        if (c) neu.push(pflanz(W, id, c.x, c.y, 'obstwiese'));
      }
      // a pair that pollinates each other stays a pair
      if (neu.length < s.ids.length) for (const t of neu) entferne(W, t);
      else gesetzt.push(...neu);
      if (gesetzt.length >= n) break;
    }
    if (!gesetzt.length) return false;
    const m = [
        gesetzt.reduce((q, t) => q + t.x, 0) / gesetzt.length,
        gesetzt.reduce((q, t) => q + t.y, 0) / gesetzt.length,
      ],
      k = L.idx(m[0], m[1]),
      r = W.RM.R[W.RM.raum[k]] || null;
    if (r) r.last += gesetzt.length * 30;
    W.plaetze.obstwiese = { x: m[0], y: m[1], r: r ? r.i : 0, name: r ? r.name : '', baeume: gesetzt };
    if (r) r.zweck = r.zweck || 'obstwiese';
    W.stuecke.push('obstwiese');
    // a bench at the trees' sunny edge
    if (W.dichte > 0.4 && gesetzt.length > 1) {
      const b = setz(
        W,
        'gartenbank',
        {},
        {
          box: [m[0] - 7, m[0] + 7, m[1] - 7, m[1] + 7],
          schritt: 0.5,
          az: [270, 0],
          nimm: 2,
          wert: (x, y) => {
            const dn = Math.min(...gesetzt.map(t => Math.hypot(t.x - x, t.y - y) - t.r));
            return -Math.abs(dn + 0.8) + 0.1 * feld(W, 'ab', x, y);
          },
        },
        'obstwiese'
      );
      if (b) ziel(W, ort(b.it, 0, 1.1), 1);
    }
    // (natur-ideen: written at the end – the advisers may have taken one of them out again, a crown over a bed)
    satz(W, 6, () => {
      const da = gesetzt.filter(t => W.pflanzen.some(q => q.id === t.id && q.x === t.x && q.y === t.y)),
        namen = [...new Set(da.map(t => t.p.name))];
      return da.length
        ? `${da.length === 1 ? 'Ein Obstbaum steht' : da.length + ' Obstbäume stehen'} ${r && r.name ? r.name : 'im Garten'} (${namen.join(', ')}): volle Sonne, Platz für jede Krone, die Grenzabstände des Nachbarrechts eingehalten` +
            (da.some(t => t.id === 'apfel-rebella') ? '; die beiden Apfelsorten befruchten einander.' : '.')
        : '';
    });
    return true;
  };
  function entferne(W, t) {
    const i = W.baeume.indexOf(t);
    if (i >= 0) W.baeume.splice(i, 1);
    const j = W.pflanzen.findIndex(q => q.id === t.id && q.x === t.x && q.y === t.y);
    if (j >= 0) W.pflanzen.splice(j, 1);
  }
  // ---- berries to pick: a row north-south (both sides get sun), near the beds or the lawn ----
  STUECK.beeren = W => {
    if (!W.db) return false;
    const L = W.L,
      ref =
        W.plaetze.kuechengarten ||
        W.plaetze.spielrasen ||
        W.plaetze.sitzplatz ||
        (L.haus ? { x: L.haus.ax, y: L.haus.ay } : { x: 0, y: 0 }),
      ids = ((W.pal && W.pal.beeren) || D.BEEREN)
        .filter(id => W.db.byId.has(id))
        .slice(0, clamp(Math.round(3 + W.dichte * 3), 3, 6)),
      // maibeere needs a second one
      liste = ids.filter(id => id !== 'maibeere' || ids.filter(q => q === 'maibeere').length > 1),
      len = liste.length * 1.6,
      start = suchePfl(W, liste[0], {
        box: [ref.x - 14, ref.x + 14, ref.y - 14, ref.y + 14],
        schritt: 0.5,
        wert: (x, y) =>
          0.2 * feld(W, 's6', x, y + len / 2) -
          0.12 * Math.abs(Math.hypot(x - ref.x, y + len / 2 - ref.y) - 7) -
          0.2 * Math.abs(feld(W, 'dG', x, y) - 3),
        max: 900,
      });
    if (!start) return false;
    let y = start.y;
    const reihe = [];
    for (const id of liste) {
      const p = W.db.byId.get(id);
      for (let tr = 0; tr < 4; tr++, y += 0.5)
        if (passtPfl(W, p, start.x, y)) {
          reihe.push(pflanz(W, id, start.x, y, 'beeren'));
          y += Math.max(1, GPMODEL.finalSize(p).w * 0.9);
          break;
        }
    }
    // a honeyberry alone bears nothing
    const mai = reihe.filter(t => t.id === 'maibeere');
    if (mai.length === 1) {
      entferne(W, mai[0]);
      reihe.splice(reihe.indexOf(mai[0]), 1);
    }
    const n = reihe.length;
    if (n < 2) {
      for (const t of reihe) entferne(W, t);
      return false;
    }
    W.plaetze.beeren = { x: start.x, y: start.y + len / 2, r: 0 };
    W.stuecke.push('beeren');
    satz(W, 3, `${n} Beerensträucher stehen in einer Reihe von Nord nach Süd – beide Seiten bekommen Sonne.`);
    return true;
  };
  // ------------------------------------------------------------- feat/garten-gestalt: the pieces of the design styles -------------------------------------------------------------
  // an area over a world rectangle [x0, x1] × [y0, y1] (az 0: its width runs north–south, as the paths' runs)
  const flRechteck = (typ, x0, x1, y0, y1, o = {}) => {
    const ww = x1 - x0,
      hh = y1 - y0,
      x = (x0 + x1) / 2,
      y = (y0 + y1) / 2;
    return hh >= ww
      ? { typ, x, y, az: 0, o: Object.assign({ w: hh, d: ww }, o) }
      : { typ, x, y, az: 90, o: Object.assign({ w: ww, d: hh }, o) };
  };
  // all parts of a figure may lie (they touch each other, they never overlap: the figure is built so)
  const teilePassen = (W, T, q = {}) => T.every(t => passtFl(W, t.typ, t.o, t.x, t.y, t.az, q));
  const legeTeile = (W, T, st, extra) => T.map(t => leg(W, t.typ, t.o, t.x, t.y, t.az, st, extra || {}));
  // plants of a list round a figure: n of them at about `abst` metres from its edge, apart from each other
  function rundum(W, ids, n, polys, abst, st, q = {}) {
    if (!W.db || !ids || !ids.length) return [];
    const L = W.L,
      xs = polys.flat().map(p => p[0]),
      ys = polys.flat().map(p => p[1]),
      box = [
        Math.min(...xs) - abst - 4,
        Math.max(...xs) + abst + 4,
        Math.min(...ys) - abst - 4,
        Math.max(...ys) + abst + 4,
      ],
      out = [];
    for (let i = 0; i < ids.length * 3 && out.length < n; i++) {
      const id = ids[i % ids.length];
      if (!W.db.byId.has(id)) continue;
      const p = W.db.byId.get(id),
        holz = GPMODEL.isTree(p) || p.schicht === 'strauch',
        luft = holz ? 2.4 : 1;
      const c = suchePfl(W, id, {
        box,
        schritt: 0.5,
        max: q.max || 500,
        wert: (x, y) => {
          let d = 99;
          for (const P of polys) d = Math.min(d, inP([x, y], P) ? -1 : edgeDist(x, y, P));
          if (d < 0) return -Infinity;
          let w = -Math.abs(d - abst) + 0.05 * feld(W, 's6', x, y);
          for (const t of out) if (Math.hypot(t.x - x, t.y - y) < luft + (holz ? t.r : 0)) w -= 4;
          return w;
        },
      });
      if (c) out.push(pflanz(W, id, c.x, c.y, st));
    }
    void L;
    return out;
  }
  // vines at a pergola: beside its slabs, at a post
  function kletterAn(W, e, pl) {
    const ids = (W.pal.kletter || []).filter(id => W.db && W.db.byId.has(id));
    if (!ids.length) return [];
    const T = eckenVon(e.it, [-pl.w / 2, pl.w / 2, -pl.d / 2, pl.d / 2]);
    return rundum(W, ids, Math.min(2, ids.length + 1), [T], 0.5, 'sitzplatz', { max: 300 });
  }
  // ---- the cross of a farmer's garden: four beds (two of vegetables, two of flowers) between two paths, a low hedge round them open
  // where the paths go out, herbs and flowers outside the hedge ----
  STUECK.wegekreuz = W => {
    const L = W.L,
      mat = W.wegArt || 'mulchweg',
      // the cross with beds of b × b metres; hecke: with the low hedge round it
      figur = (cx, cy, b, hecke) => {
        const H = b + 0.5,
          E = H + 0.45,
          T = [
            flRechteck(mat, cx - 0.5, cx + 0.5, cy - H, cy + H),
            flRechteck(mat, cx - H, cx - 0.5, cy - 0.5, cy + 0.5),
            flRechteck(mat, cx + 0.5, cx + H, cy - 0.5, cy + 0.5),
          ];
        for (const [typ, sx, sy] of [
          ['gemuese', -1, -1],
          ['stauden', 1, -1],
          ['stauden', -1, 1],
          ['gemuese', 1, 1],
        ])
          T.push(
            flRechteck(
              typ,
              sx < 0 ? cx - H : cx + 0.5,
              sx < 0 ? cx - 0.5 : cx + H,
              sy < 0 ? cy - H : cy + 0.5,
              sy < 0 ? cy - 0.5 : cy + H
            )
          );
        if (hecke)
          for (const s of [-1, 1]) {
            const h = { h: 0.6 };
            T.push(flRechteck('hecke', cx - E, cx - 0.5, cy + s * E - 0.25, cy + s * E + 0.25, h));
            T.push(flRechteck('hecke', cx + 0.5, cx + E, cy + s * E - 0.25, cy + s * E + 0.25, h));
            T.push(flRechteck('hecke', cx + s * E - 0.25, cx + s * E + 0.25, cy - E + 0.25, cy - 0.5, h));
            T.push(flRechteck('hecke', cx + s * E - 0.25, cx + s * E + 0.25, cy + 0.5, cy + E - 0.25, h));
          }
        return T;
      };
    const groessen = (W.dichte > 0.6 ? [4.5, 4, 3.5, 3] : [4, 3.5, 3])
      .map(b => [b, true])
      .concat([
        [3.5, false],
        [3, false],
      ]);
    for (const [b, hecke] of groessen)
      for (const r of raumFuer(W, 'wegekreuz', { sonne: 2, haus: 0.6, platz: (2 * b + 2) ** 2 * 0.8 })) {
        const E = b + 0.95,
          p = suche(
            W,
            'rasen',
            { w: 2 * E + 0.5, d: 2 * E + 0.5 },
            {
              flaeche: true,
              raum: r.i,
              az: [0],
              schritt: 0.5,
              nimm: 2,
              max: 400,
              rand: 0.3,
              wert: (x, y) =>
                0.3 * feld(W, 's6', x, y) +
                0.08 * Math.min(6, feld(W, 'krD', x, y)) -
                (L.haus ? 0.04 * weit([x, y], [L.haus.ax, L.haus.ay]) : 0),
              dazu: c => teilePassen(W, figur(c.x, c.y, b, hecke)),
            }
          );
        if (!p) continue;
        const E3 = legeTeile(W, figur(p.x, p.y, b, hecke), 'wegekreuz');
        // the paths of the cross: the net ends at them
        for (const e of E3.slice(0, 3)) e.hof = true;
        r.last += 4 * E * E;
        platz(W, 'wegekreuz', E3[0], r);
        // the way in from the side of the house
        const ein = [
          [p.x, p.y - E - 0.8],
          [p.x, p.y + E + 0.8],
          [p.x - E - 0.8, p.y],
          [p.x + E + 0.8, p.y],
        ].sort((a, c) => (L.haus ? weit(a, [L.haus.ax, L.haus.ay]) - weit(c, [L.haus.ax, L.haus.ay]) : a[1] - c[1]));
        ziel(W, ein[0], 2, 1.2);
        const umriss = eckenVon({ x: p.x, y: p.y, az: 0 }, [-E - 0.3, E + 0.3, -E - 0.3, E + 0.3]),
          kr = rundum(W, W.pal && W.pal.kraeuter, Math.round(5 + W.dichte * 5), [umriss], 0.9, 'wegekreuz');
        satz(
          W,
          9,
          `Das Wegekreuz liegt ${r.name} in der Sonne (${de(L.at(L.s6, p.x, p.y), 0)} Stunden im Juni): vier Beete von ${de(b)} × ${de(b)} m für Gemüse und Blumen` +
            (hecke ? ', eingefasst von einer niedrigen Hecke' : '') +
            (kr.length ? `, ringsum ${[...new Set(kr.map(t => t.p.name))].slice(0, 4).join(', ')}.` : '.')
        );
        return true;
      }
    return false;
  };
  // ---- gravel garden: two or three patches of gravel (each under 20 m² – larger gravel heats up, the adviser says), stepping stones beside
  // them, the style's plants at their edges; in a Japanese garden by the pond, with a spring stone ----
  STUECK.kiesgarten = W => {
    const L = W.L,
      teich = W.flaechen.find(a => a.st === 'teichplatz' && a.it.typ === 'teich'),
      ref = teich
        ? { x: teich.cx, y: teich.cy }
        : W.plaetze.sitzplatz || (L.haus ? { x: L.haus.ax, y: L.haus.ay } : null),
      groessen =
        W.dichte > 0.55
          ? [
              [5, 3.8],
              [4.5, 3.5],
              [4, 3],
            ]
          : [
              [4.5, 3.6],
              [4, 3],
            ],
      fl = [];
    for (const [w, d] of groessen) {
      const nah = fl[0] || null,
        e = setz(
          W,
          'kies',
          { w, d },
          {
            flaeche: true,
            az: [0, 90],
            schritt: 0.5,
            nimm: 3,
            luft: 0.6,
            max: 900,
            box: nah
              ? [nah.cx - 12, nah.cx + 12, nah.cy - 12, nah.cy + 12]
              : ref
                ? [ref.x - 18, ref.x + 18, ref.y - 18, ref.y + 18]
                : undefined,
            wert: (x, y) =>
              0.12 * feld(W, 's6', x, y) +
              (nah
                ? -0.5 * Math.abs(weit([x, y], [nah.cx, nah.cy]) - (w + nah.B.o.w) / 2 - 1.5)
                : ref
                  ? -0.15 * Math.abs(weit([x, y], [ref.x, ref.y]) - (teich ? 5.5 : 7))
                  : 0),
          },
          'kiesgarten',
          { hof: true }
        );
      if (e) fl.push(e);
      else if (!fl.length) return false;
    }
    // stepping stones along a patch
    let tritt = 0;
    for (const e of fl) {
      for (const s of [1, -1]) {
        const q = ort(e.it, 0, s * (e.B.o.d / 2 + 0.7)),
          o = { w: Math.min(5, Math.floor(e.B.o.w)), d: 0.6 };
        if (passtFl(W, 'trittsteine', o, r1(q[0]), r1(q[1]), e.it.az)) {
          leg(W, 'trittsteine', o, r1(q[0]), r1(q[1]), e.it.az, 'kiesgarten');
          tritt++;
          break;
        }
      }
    }
    const quelle = false;
    const pfl = rundum(
      W,
      W.pal && W.pal.kies,
      W.gestalt === 'japanisch' ? 3 : Math.round(5 + W.dichte * 5),
      fl.map(e => e.poly),
      W.gestalt === 'japanisch' ? 2 : 0.6,
      'kiesgarten'
    );
    const k = L.idx(fl[0].cx, fl[0].cy),
      r = W.RM.R[W.RM.raum[k]] || null;
    if (r) r.last += 40 * fl.length;
    platz(W, 'kiesgarten', fl[0], r);
    ziel(W, [fl[0].cx, fl[0].cy], 2, 2.5);
    const m2 = fl.reduce((q, e) => q + e.B.o.w * e.B.o.d, 0);
    satz(
      W,
      8,
      `${fl.length === 1 ? 'Eine Kiesfläche' : fl.length + ' Kiesflächen'} (zusammen ${de(m2, 0)} m²)${teich ? ' liegen am Teich' : ''}${tritt ? ', Trittsteine daneben' : ''}${quelle ? ', ein Quellstein am Wasser' : ''}` +
        (pfl.length ? `; am Rand ${[...new Set(pfl.map(t => t.p.name))].join(', ')}.` : '.')
    );
    return true;
  };
  // ---- what is still free after all pieces: the style's ground (lawn or meadow) in every piece of at least 3 × 2.5 m ----
  function restFuellen(W) {
    const L = W.L,
      typ = W.fuell || 'wiese',
      ok = k =>
        !!L.inn[k] &&
        !W.bel[k] &&
        !(L.blk[k] & (FREI0 | WEG)) &&
        L.dB[k] >= (typ === 'rasen' ? 10.3 : 0) &&
        L.dG[k] >= 1;
    let n = 0,
      m2 = 0;
    const kies = typ === 'kies',
      pfl = [];
    for (let i = 0; i < (kies ? 14 : 10); i++) {
      const e = kies
        ? fuelle(W, typ, ok, 4.2, 4.2, 90, 'rest', { minW: 2.5, minD: 2.5 })
        : fuelle(W, typ, ok, 14, 9, 90, 'rest', { minW: 3, minD: 2.5 });
      if (!e) break;
      n++;
      m2 += e.B.o.w * e.B.o.d;
      // a gravel garden: two of the style's plants beside every patch
      if (kies && W.pal && W.pal.kies && pfl.length < 20)
        pfl.push(...rundum(W, W.pal.kies, 2, [e.poly], 0.5, 'rest', { max: 250 }));
    }
    if (n) W.rest = { n, m2 };
    return n;
  }
  // ---- the style's trees and shrubs: a frame along the edges, apart from each other ----
  STUECK.gehoelz = W => {
    if (!W.db || !W.pal || !W.pal.gehoelz) return false;
    const ids = W.pal.gehoelz.filter(id => W.db.byId.has(id)),
      n = clamp(Math.round(3 + W.dichte * 5), 3, 8),
      out = [];
    for (let i = 0; i < ids.length * 2 && out.length < n; i++) {
      const id = ids[i % ids.length],
        p = W.db.byId.get(id),
        R0 = GPMODEL.finalSize(p).w / 2,
        c = suchePfl(W, id, {
          max: 900,
          wert: (x, y) => {
            let w = 0.08 * feld(W, 's6', x, y) - 0.25 * Math.abs(feld(W, 'dG', x, y) - (R0 + 2.5));
            for (const t of out) if (Math.hypot(t.x - x, t.y - y) < R0 + t.r + 2.5) w -= 3;
            return w;
          },
        });
      if (c) out.push(pflanz(W, id, c.x, c.y, 'gehoelz'));
    }
    if (!out.length) return false;
    W.stuecke.push('gehoelz');
    satz(W, 4, `Gehölze geben dem Garten seinen Rahmen: ${[...new Set(out.map(t => t.p.name))].join(', ')}.`);
    return true;
  };
  // ---- a modern axis from the house: terrace, lawn between cut hedges, a long basin, a single tree at the end ----
  STUECK.achse = W => {
    const L = W.L,
      h = L.haus,
      ref = h ? [h.ax, h.ay] : [(L.box[0] + L.box[1]) / 2, (L.box[2] + L.box[3]) / 2];
    // dir 0 north, 1 east, 2 south, 3 west; (x, y) the middle of the terrace; a: along the axis, q: across
    const figur = (x, y, dir, lang, becken, hecken, breit = 6) => {
      const T = [],
        box = (typ, a0, a1, q0, q1, o) => {
          const R4 =
            dir === 0
              ? [x + q0, x + q1, y + a0, y + a1]
              : dir === 2
                ? [x - q1, x - q0, y - a1, y - a0]
                : dir === 1
                  ? [x + a0, x + a1, y - q1, y - q0]
                  : [x - a1, x - a0, y + q0, y + q1];
          T.push(flRechteck(typ, R4[0], R4[1], R4[2], R4[3], o));
        };
      box('platten', -2, 2, -2.5, 2.5);
      box('rasen', 2, 2 + lang, -breit / 2, breit / 2);
      if (hecken) {
        box('hecke', 2.5, 1.5 + lang, -breit / 2 - 1.1, -breit / 2 - 0.5, { h: 1.2 });
        box('hecke', 2.5, 1.5 + lang, breit / 2 + 0.5, breit / 2 + 1.1, { h: 1.2 });
      }
      if (becken) box('teich-lang', 3 + lang, 9 + lang, -0.8, 0.8);
      return T;
    };
    const kand = [];
    for (let y = Math.round(L.box[2]); y <= L.box[3]; y += 1)
      for (let x = Math.round(L.box[0]); x <= L.box[1]; x += 1) {
        const k = L.idx(x, y);
        if (k < 0 || !L.inn[k]) continue;
        const d = weit([x, y], ref);
        if (d < 3.5) continue;
        for (let dir = 0; dir < 4; dir++)
          kand.push({ x, y, dir, w: -0.08 * Math.abs(d - 7) + 0.08 * feld(W, 's6', x, y) + 0.4 * W.R() });
      }
    kand.sort((a, c) => c.w - a.w);
    const varianten = [
      [W.dichte > 0.6 ? 12 : 10, true, true, 6],
      [8, true, true, 6],
      [9, false, true, 6],
      [7, true, false, 6],
      [7, false, true, 5],
      [6, false, false, 5],
    ];
    for (const [lang, becken, hecken, breit] of varianten)
      for (const c of kand.slice(0, 900)) {
        const T = figur(c.x, c.y, c.dir, lang, becken, hecken, breit);
        if (!teilePassen(W, T)) continue;
        const E5 = legeTeile(W, T, 'achse');
        E5[0].hof = true;
        const k = L.idx(c.x, c.y),
          r = W.RM.R[W.RM.raum[k]] || null;
        if (r) r.last += 6 * (lang + 6);
        platz(W, 'achse', E5[0], r);
        ziel(W, [E5[0].cx, E5[0].cy], 2, 2.5);
        // the single tree beyond the end of the axis
        const u = [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ][c.dir],
          a = becken ? lang + 11 : lang + 4,
          end = [c.x + u[0] * a, c.y + u[1] * a],
          sol = ((W.pal && W.pal.gehoelz) || []).find(id => W.db && W.db.byId.has(id));
        let baum = null;
        if (sol) {
          const q = suchePfl(W, sol, {
            box: [end[0] - 3, end[0] + 3, end[1] - 3, end[1] + 3],
            schritt: 0.5,
            wert: (x2, y2) => -Math.hypot(x2 - end[0], y2 - end[1]),
          });
          if (q) baum = pflanz(W, sol, q.x, q.y, 'achse');
        }
        satz(
          W,
          9,
          `Eine klare Achse nach ${himmel(c.dir * 90)}: eine Terrasse (5 × 4 m), ein Rasen (${breit} × ${lang} m)${hecken ? ' zwischen geschnittenen Hecken' : ''}` +
            (becken ? ', dahinter ein langes Wasserbecken' : '') +
            (baum ? `, am Ende eine ${baum.p.name}.` : '.')
        );
        return true;
      }
    return false;
  };
  // ---- an English lawn: a large lawn in the sun with a border of perennials on both long sides, a bench at its end ----
  STUECK.rabatten = W => {
    const L = W.L,
      hw = W.dichte > 0.6 ? 13 : 11,
      hd = 7,
      beete = c =>
        [1, -1]
          .map(s => {
            const q = ort(c, 0, s * (hd / 2 + 0.95));
            return { x: r1(q[0]), y: r1(q[1]), az: c.az, o: { w: hw - 1, d: 1.8 } };
          })
          .filter(b => passtFl(W, 'stauden', b.o, b.x, b.y, b.az, { rand: 1 }));
    for (const r of raumFuer(W, 'rabatten', { sonne: 1.5, haus: 0.8, platz: hw * (hd + 4) })) {
      const p = suche(
        W,
        'rasen',
        { w: hw, d: hd },
        {
          flaeche: true,
          raum: r.i,
          az: [0, 90],
          schritt: 0.5,
          nimm: 3,
          max: 600,
          wert: (x, y) =>
            0.2 * feld(W, 's6', x, y) +
            0.05 * Math.min(8, feld(W, 'krD', x, y)) -
            (L.haus ? 0.05 * Math.abs(weit([x, y], [L.haus.ax, L.haus.ay]) - 12) : 0),
          dazu: c => beete(c).length > 0,
        }
      );
      if (!p) continue;
      const B2 = beete(p),
        rasen = leg(W, 'rasen', { w: hw, d: hd }, p.x, p.y, p.az, 'rabatten');
      for (const b of B2) leg(W, 'stauden', b.o, b.x, b.y, b.az, 'rabatten');
      // a bench at one end of the lawn, looking along it
      let bank = null;
      for (const s of [1, -1]) {
        const q = ort(p, s * (hw / 2 + 1.1), 0);
        bank = setz(
          W,
          'gartenbank',
          {},
          {
            box: [q[0] - 1.2, q[0] + 1.2, q[1] - 1.2, q[1] + 1.2],
            schritt: 0.5,
            az: [n360(p.az + (s > 0 ? 270 : 90)), n360(p.az + (s > 0 ? 90 : 270))],
            nimm: 1,
            wert: (x, y) => -Math.hypot(x - q[0], y - q[1]),
          },
          'rabatten'
        );
        if (bank) break;
      }
      r.last += hw * (hd + 4);
      platz(W, 'rabatten', rasen, r);
      ziel(W, ort(p, hw / 2 + 0.6, 0), 2, 2);
      satz(
        W,
        9,
        `Ein großer Rasen (${hw} × ${hd} m) liegt ${r.name} in der Sonne, ${B2.length === 2 ? 'zu beiden Seiten' : 'an einer Seite'} ein Staudenbeet (${hw - 1} m lang)` +
          (bank ? ', am Ende eine Bank mit Blick über den Rasen.' : '.')
      );
      return true;
    }
    return false;
  };
  // ---- a clearing in the wood: a meadow in a quiet place, the style's trees round it, the forest floor under them, a deck at its edge ----
  STUECK.lichtung = W => {
    if (!W.db) return false;
    const L = W.L,
      pal = W.pal || {},
      cw = W.dichte > 0.6 ? 10 : 8,
      cd = 7;
    for (const r of raumFuer(W, 'lichtung', { sonne: 0.8, ruhe: 1.2, platz: cw * cd * 1.8 })) {
      const lw = setz(
        W,
        'wiese',
        { w: cw, d: cd },
        {
          flaeche: true,
          raum: r.i,
          az: [0, 90],
          schritt: 0.5,
          nimm: 3,
          max: 600,
          wert: (x, y) =>
            0.6 * feld(W, 'ruhe', x, y) + 0.05 * feld(W, 's6', x, y) + 0.1 * Math.min(6, feld(W, 'dBau', x, y)),
        },
        'lichtung'
      );
      if (!lw) continue;
      const ids = (pal.gehoelz || []).filter(id => W.db.byId.has(id)),
        n = clamp(Math.round(4 + W.dichte * 6), 4, 9),
        baeume = [];
      for (let i = 0; i < ids.length * 2 && baeume.length < n; i++) {
        const id = ids[i % ids.length],
          p = W.db.byId.get(id),
          R0 = GPMODEL.finalSize(p).w / 2,
          c = suchePfl(W, id, {
            box: [lw.cx - 18, lw.cx + 18, lw.cy - 18, lw.cy + 18],
            max: 900,
            wert: (x, y) => {
              if (inP([x, y], lw.poly)) return -Infinity;
              let w = -Math.abs(edgeDist(x, y, lw.poly) - (0.6 * R0 + 1));
              for (const t of baeume) if (Math.hypot(t.x - x, t.y - y) < R0 + t.r + 1) w -= 3;
              return w;
            },
          });
        if (c) baeume.push(pflanz(W, id, c.x, c.y, 'lichtung'));
      }
      const unter = (pal.unter || []).filter(id => W.db.byId.has(id)),
        ug = [];
      for (let i = 0; baeume.length && i < unter.length * 2 && ug.length < 4 + Math.round(W.dichte * 4); i++) {
        const id = unter[i % unter.length],
          t = baeume[i % baeume.length],
          c = suchePfl(W, id, {
            box: [t.x - 6, t.x + 6, t.y - 6, t.y + 6],
            schritt: 0.5,
            max: 300,
            wert: (x, y) => {
              let w = -Math.abs(Math.hypot(x - t.x, y - t.y) - t.r * 0.7);
              for (const u of ug) if (Math.hypot(u.x - x, u.y - y) < 1.2) w -= 3;
              return w;
            },
          });
        if (c) ug.push(pflanz(W, id, c.x, c.y, 'lichtung'));
      }
      const deck = setz(
        W,
        'holzdeck',
        {},
        {
          box: [lw.cx - 11, lw.cx + 11, lw.cy - 11, lw.cy + 11],
          az: [0, 90, 180, 270],
          schritt: 0.5,
          nimm: 2,
          wert: (x, y) =>
            inP([x, y], lw.poly) ? -Infinity : -Math.abs(edgeDist(x, y, lw.poly) - 2) + 0.2 * feld(W, 'ab', x, y),
        },
        'lichtung'
      );
      r.last += cw * cd * 1.8;
      platz(W, 'lichtung', lw, r);
      ziel(W, [lw.cx, lw.cy], 2, 3);
      if (deck) ziel(W, [deck.cx, deck.cy], 1);
      satz(
        W,
        9,
        `Eine Lichtung (${cw} × ${cd} m) liegt ruhig ${r.name}` +
          (baeume.length ? `, ringsum ${[...new Set(baeume.map(t => t.p.name))].join(', ')}` : '') +
          (ug.length ? `, darunter ${[...new Set(ug.map(t => t.p.name))].slice(0, 3).join(', ')}` : '') +
          (deck ? '; ein Holzdeck am Rand schaut über die Wiese.' : '.')
      );
      return true;
    }
    return false;
  };
  // ------------------------------------------------------------- the pieces of the other themes -------------------------------------------------------------
  // the seat a piece refers to: the terrace, the seat, else the house's door to the garden
  const bezug = W =>
    W.plaetze.festplatz ||
    W.plaetze.sitzplatz ||
    W.plaetze.pausenplatz ||
    (W.L.haus ? { x: W.L.haus.ax, y: W.L.haus.ay } : null);
  // are the edges of an area (w × d at x, y, turned az: 0, 90, 180, 270) on the half metres between the points of the path lattice? Then
  // a path beside it or ending at it touches it (the lattice lies on whole metres).
  const amGitter = (x, y, az, w, d) => {
    const quer = az % 180 !== 0,
      f = v => Math.abs((((v % 1) + 1) % 1) - 0.5) < 0.01;
    return f(x - (quer ? w : d) / 2) && f(y - (quer ? d : w) / 2);
  };
  // n things of one kind in a row: end to end along their long side (laengs) or side by side; gap: the free metres between them
  function reihe(W, typ, o, n, gap, laengs, q, st, extra) {
    const B = bau(typ, o);
    if (!B) return [];
    const step = (laengs ? B.o.w : B.o.d) + gap,
      dir = c => richt(laengs ? c.az : c.az - 90),
      p = suche(
        W,
        typ,
        o,
        Object.assign({}, q, {
          dazu: c => {
            const v = dir(c);
            for (let i = 1; i < n; i++)
              if (!passt(W, typ, o, r1(c.x + v[0] * i * step), r1(c.y + v[1] * i * step), c.az, q)) return false;
            return !q.dazu || q.dazu(c);
          },
        })
      );
    if (!p) return [];
    const v = dir(p),
      out = [];
    for (let i = 0; i < n; i++)
      out.push(leg(W, typ, o, r1(p.x + v[0] * i * step), r1(p.y + v[1] * i * step), p.az, st, extra));
    return out;
  }
  // a small house of the garden (for guests, a summer house, the children's): its back to the boundary, the door or the veranda to the
  // garden – to the west or the south where it can. p: the room's weights (raumFuer) and nah: [place, metres] it likes to be near
  function haeuschen(W, id, typ, o, p) {
    for (const r of raumFuer(W, id, p)) {
      const e = setz(
        W,
        typ,
        o,
        {
          raum: p.ueberall ? null : r.i,
          az: [0, 270, 90, 180],
          wert: (x, y, az) => {
            const f = richt(az - 90);
            return (
              (p.ruheW ?? 1.5) * feld(W, 'ruhe', x, y) +
              0.25 * feld(W, 'ab', x + f[0] * 3, y + f[1] * 3) +
              randWert(W, x, y, az, 0.6) +
              (az === 0 ? 0.4 : az === 270 ? 0.25 : 0) +
              (p.nah ? -0.15 * Math.abs(Math.hypot(x - p.nah[0].x, y - p.nah[0].y) - p.nah[1]) : 0)
            );
          },
        },
        id
      );
      if (!e) {
        if (p.ueberall) break;
        continue;
      }
      r.last += p.platz || 40;
      platz(W, id, e, r);
      ziel(W, e.tuer || [e.cx, e.cy], 2);
      return { e, r };
    }
    return null;
  }
  // the first of the types a wish asks for, else the given order
  const zuerst = (W, typen) => {
    let L2 = typen.filter(t => !W.ohne.has(t));
    // feat/garten-gestalt: the house types of the style first
    if (W.pal && W.pal.haus)
      L2 = [...L2.filter(t => W.pal.haus.includes(t)), ...L2.filter(t => !W.pal.haus.includes(t))];
    const m = L2.filter(t => W.muss.has(t));
    return [...m, ...L2.filter(t => !m.includes(t))];
  };
  // ---- the forest garden: a fruit tree with its guild (gartenplaner/gilden.json) – herbs at the trunk, comfrey at the crown's edge
  // for mulch, berries on the sunny side, a nitrogen fixer to the west. An apple gets its pollinator with a guild of its own. ----
  const GILDEN = ['apfel-gilde', 'zwetschen-gilde'];
  // what the plant adviser warns about here (early blossom in the valley) stays out of a guild
  const GILDE_NICHT = new Set(['johannisbeere-schwarz', 'stachelbeere']);
  const SEITE = { nord: 0, ost: 90, sued: 180, west: 270 };
  function gilde(W, g, mitte, x, y, st) {
    const mid = W.db.byId.get(mitte),
      R = GPMODEL.finalSize(mid).w / 2,
      neu = [];
    g.ringe.forEach((ring, j) => {
      const ids = [];
      for (const e of ring.pflanzen || []) {
        if (GILDE_NICHT.has(e.id) || !W.db.byId.has(e.id)) continue;
        const p = W.db.byId.get(e.id),
          nmax = GPMODEL.isTree(p) || p.schicht === 'strauch' ? 2 : p.schicht === 'wurzel' ? 0 : 3;
        for (let k = 0; k < Math.min(e.anzahl || 1, nmax); k++) ids.push(e.id);
      }
      const n = ids.length,
        r = Math.max(0.5, ring.radius_rel * R);
      ids.forEach((id, k) => {
        let az;
        if (ring.seite && SEITE[ring.seite] !== undefined) {
          const span = n > 1 ? Math.min(120, (n - 1) * 40) : 0;
          az = SEITE[ring.seite] + GPSUN.nord - span / 2 + (n > 1 ? (span * k) / (n - 1) : 0); // (lage: the true side)
        } else az = (360 * k) / Math.max(1, n) + j * 23 + 15;
        const u = richt(az),
          p = W.db.byId.get(id);
        // the place the guild names, else a little beside it
        for (const [dx, dy] of [
          [0, 0],
          [0.3, 0],
          [-0.3, 0],
          [0, 0.3],
          [0, -0.3],
        ]) {
          const px = Math.round((x + u[0] * r + dx) * 10) / 10,
            py = Math.round((y + u[1] * r + dy) * 10) / 10;
          if (passtPfl(W, p, px, py)) {
            neu.push(pflanz(W, id, px, py, st));
            break;
          }
        }
      });
    });
    return neu;
  }
  STUECK.waldgarten = W => {
    if (!W.db) return false;
    const L = W.L,
      gs = W.R.misch((W.db.guilds || []).filter(g => GILDEN.includes(g.id) && W.db.byId.has(g.mitte))),
      lieb = raumFuer(W, 'waldgarten', { sonne: 1.2, ruhe: 0.6, platz: 60 })[0] || null;
    for (const g of gs) {
      // an apple that needs a pollinator: the second variety stands beside it with a guild of its own
      const mitten =
          g.mitte === 'apfel-rebella' && W.db.byId.has('apfel-rewena') ? ['apfel-rebella', 'apfel-rewena'] : [g.mitte],
        alle = [],
        baeume = [];
      for (const id of mitten) {
        const p = W.db.byId.get(id),
          R0 = GPMODEL.finalSize(p).w / 2,
          c = suchePfl(W, id, {
            max: 1500,
            wert: (x, y, k) => {
              let w =
                0.25 * feld(W, 's6', x, y) -
                0.5 * Math.max(0, R0 + 1.5 - feld(W, 'dG', x, y)) +
                0.06 * Math.min(10, feld(W, 'dBau', x, y));
              if (lieb && W.RM.raum[k] === lieb.i) w += 1;
              for (const t of baeume) w -= 0.3 * Math.abs(Math.hypot(t.x - x, t.y - y) - 1.05 * (t.r + R0));
              return w;
            },
          });
        if (!c) break;
        const t = pflanz(W, id, c.x, c.y, 'waldgarten');
        baeume.push(t);
        alle.push(t);
      }
      if (baeume.length < mitten.length) {
        for (const t of alle) entferne(W, t);
        continue;
      }
      for (const t of baeume) alle.push(...gilde(W, g, t.id, t.x, t.y, 'waldgarten'));
      const m = [
          baeume.reduce((q, t) => q + t.x, 0) / baeume.length,
          baeume.reduce((q, t) => q + t.y, 0) / baeume.length,
        ],
        k = L.idx(m[0], m[1]),
        r = W.RM.R[W.RM.raum[k]] || null;
      if (r) r.last += 60;
      W.plaetze.waldgarten = { x: m[0], y: m[1], r: r ? r.i : 0, name: r ? r.name : '' };
      if (r) r.zweck = r.zweck || 'waldgarten';
      W.stuecke.push('waldgarten');
      ziel(W, [m[0], m[1]], 1, 6);
      const namen = [...new Set(alle.filter(t => !t.tree).map(t => t.p.name))];
      satz(
        W,
        7,
        `Ein kleiner Waldgarten ${r && r.name ? r.name : 'im Garten'}: ${baeume.length > 1 ? 'zwei Apfelbäume, die einander befruchten' : baeume[0].p.name}, darunter ${namen.slice(0, 4).join(', ')} – wie die Gilde des Gartenplaners, ohne Rasen und ohne Graben.`
      );
      return true;
    }
    return false;
  };
  // ---- an insect hotel: in the sun, its open side to the south, by the flowers ----
  STUECK.bienen = W => {
    if (W.ohne.has('insektenhotel')) return false;
    const L = W.L,
      bluete = W.flaechen.filter(a => a.typ === 'wiese' || a.typ === 'stauden').map(a => GBFORM.randVon(a.poly)),
      e = setz(
        W,
        'insektenhotel',
        { w: 1, d: 0.4, h: 1.7 },
        {
          az: [270],
          aufTyp: ['wiese'],
          gangHalten: true,
          schritt: 0.5,
          nimm: 2,
          wo: (x, y, k) => !W.bel || !W.bel[k] || bluete.some(r => r.drin(x, y)),
          wert: (x, y) => {
            let d = 30;
            for (const r of bluete) d = Math.min(d, r.drin(x, y) ? 0 : r.nah(x, y, d));
            // the wall of the hotel stands where nobody walks into its flight path: south of it stays open
            const vorn = L.at(L.krD, x, y - 2);
            return 0.3 * feld(W, 's6', x, y) - 0.3 * d + (vorn < 0 ? -1 : 0) + 0.2 * feld(W, 'ruhe', x, y);
          },
        },
        'bienen'
      );
    if (!e) return false;
    if (W.bel) merke(W, e, 0.5);
    W.stuecke.push('bienen');
    satz(W, 2, 'Ein Insektenhotel steht in der Sonne bei den Blumen, die offene Seite nach Süden – für Wildbienen.');
    return true;
  };
  // ---- the yard before the workshop: gravel the door opens onto (no more than 20 m², larger gravel heats up), firewood at its side;
  // the spine ends at its edge ----
  STUECK.werkhof = function* (W) {
    const L = W.L,
      wd = L.werk;
    if (!wd) return false;
    const vor = [wd.ax, wd.ay],
      u0 = [wd.ax - wd.x, wd.ay - wd.y],
      ul = Math.hypot(u0[0], u0[1]) || 1,
      u = [u0[0] / ul, u0[1] / ul];
    let hof = null;
    // the narrow place before the door (a barrow on one side, the sawmill's rails on the other) may take only a yard three metres wide
    const gr = [
      { w: 5, d: 4 },
      { w: 4, d: 4 },
      { w: 5, d: 3 },
      { w: 4, d: 3 },
      { w: 3, d: 3 },
    ].filter(g => W.dichte > 0.4 || g.w * g.d <= 16);
    for (const g of gr) {
      const B = bau('kies', g);
      hof = setz(
        W,
        'kies',
        g,
        {
          flaeche: true,
          box: [wd.x - 7, wd.x + 7, wd.y - 7, wd.y + 9],
          schritt: 0.5,
          az: [90, 0],
          rand: 0.5,
          luft: 0.3,
          nimm: 2,
          wert: (x, y, az) => {
            if (!amGitter(x, y, az, g.w, g.d)) return -Infinity;
            const poly = eckenVon({ x, y, az }, wallRect(B)),
              d = inP(vor, poly) ? 0 : edgeDist(vor[0], vor[1], poly);
            return d > 1.05 ? -Infinity : -d - 0.08 * Math.hypot(x - vor[0], y - vor[1]) + 0.05 * g.w * g.d;
          },
        },
        'werkhof',
        { hof: true }
      );
      if (hof) break;
    }
    if (!hof) return false;
    // where the spine ends: outside the yard's edge, on the side away from the door
    const ex = richt(hof.it.az),
      ey = richt(hof.it.az - 90),
      aus =
        (Math.abs(u[0] * ex[0] + u[1] * ex[1]) * hof.B.o.w) / 2 +
        (Math.abs(u[0] * ey[0] + u[1] * ey[1]) * hof.B.o.d) / 2;
    W.werkZiel = [hof.cx + u[0] * (aus + 0.8), hof.cy + u[1] * (aus + 0.8)];
    platz(W, 'werkhof', hof, null);
    yield 'anker';
    // firewood for the stove of the workshop at the yard's side, its open side to the yard
    let lager = null;
    if (!W.ohne.has('holzlager'))
      lager = setz(
        W,
        'holzlager',
        { w: 2.4, d: 0.9, farbe: W.stil.neben },
        {
          box: [hof.cx - 6, hof.cx + 6, hof.cy - 6, hof.cy + 6],
          schritt: 0.5,
          nimm: 1,
          wert: (x, y, az) => {
            const d = inP([x, y], hof.poly) ? 0 : edgeDist(x, y, hof.poly),
              f = richt(az - 90),
              zum = (hof.cx - x) * f[0] + (hof.cy - y) * f[1];
            return d > 2.5 ? -Infinity : -0.5 * d + (zum > 0 ? 0.8 : -0.8) + 0.2 * randWert(W, x, y, az, 0);
          },
        },
        'werkhof'
      );
    satz(
      W,
      8,
      `Vor der Werkstatt liegt ein Kieshof (${de(hof.B.o.w * hof.B.o.d, 0)} m²): Bretter und Stämme werden dort abgeladen, der Regen versickert` +
        (lager ? '; daneben ein Holzlager für das Brennholz.' : '.')
    );
    return true;
  };
  // ---- where the boards dry: timber stores with slatted walls in a row, airy, in the half shade (full sun makes boards crack), near
  // the workshop ----
  STUECK.trockenplatz = W => {
    if (W.ohne.has('holzlager')) return false;
    const L = W.L,
      ref = W.plaetze.werkhof || (L.werk ? { x: L.werk.ax, y: L.werk.ay } : null),
      n = W.dichte > 0.6 ? 3 : 2,
      o = { w: 4.5, d: 1.3, h: 2.1, farbe: W.stil.neben };
    for (const m of [n, 2]) {
      const R = reihe(
        W,
        'holzlager',
        o,
        m,
        1.4,
        W.R.chance(0.5),
        {
          az: [0, 90, 180, 270],
          wert: (x, y, az) => {
            const kr = feld(W, 'krD', x, y);
            return (
              (ref ? -0.12 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - 9) : 0) +
              (kr > -3 && kr < 1.5 ? 0.6 : 0) +
              0.3 * randWert(W, x, y, az, 0) +
              (az === 0 || az === 180 ? 0.3 : 0)
            );
          },
        },
        'trockenplatz'
      );
      if (!R.length) continue;
      platz(W, 'trockenplatz', R[0], null);
      for (const e of R) ziel(W, ort(e.it, 0, e.B.o.d / 2 + 0.9), 1);
      satz(
        W,
        6,
        `${R.length === 2 ? 'Zwei' : 'Drei'} Holzlager mit Lattenwänden ${L.at(L.krD, R[0].cx, R[0].cy) < 1.5 ? 'im Halbschatten' : 'in der Luft'}: dort trocknen die Bretter langsam und reißen nicht.`
      );
      return true;
    }
    return false;
  };
  // ---- a seat for the break: near the workshop, in the evening sun, with a look over the garden ----
  STUECK.pausenplatz = W => {
    const L = W.L,
      ref = W.plaetze.werkhof || (L.werk ? { x: L.werk.ax, y: L.werk.ay } : null),
      typ = W.dichte > 0.5 && !W.ohne.has('sitzpavillon') ? 'sitzpavillon' : 'sitzplatz',
      o = typ === 'sitzpavillon' ? { w: 2.6, d: 2.6, farbe: W.stil.neben } : {},
      e = setz(
        W,
        typ,
        o,
        {
          az: [0, 90],
          wert: (x, y) =>
            (ref ? -0.15 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - 8) : 0) +
            0.4 * feld(W, 'ab', x, y) +
            0.06 * feld(W, 's6', x, y) +
            0.3 * feld(W, 'ruhe', x, y),
        },
        'pausenplatz'
      );
    if (!e) return false;
    platz(W, 'pausenplatz', e, W.RM.R[W.RM.raum[L.idx(e.cx, e.cy)]] || null);
    ziel(W, [e.cx, e.cy], 1, e.rad + 1.2);
    satz(
      W,
      5,
      `Für die Pause ${typ === 'sitzpavillon' ? 'ein offener Pavillon' : 'ein Tisch mit Bänken'} ${ref ? de(Math.hypot(e.cx - ref.x, e.cy - ref.y), 0) + ' m vom Hof' : 'bei der Werkstatt'}, mit ${de(L.at(L.ab, e.cx, e.cy), 0)} Stunden Abendsonne im Juni.`
    );
    return true;
  };
  // ---- the place for feasts: a roof on posts (or a large pergola) over slabs, near the house, in the evening sun; the grill a few
  // metres beside it (sparks) ----
  STUECK.festplatz = W => {
    const L = W.L,
      h = L.haus,
      arten = zuerst(W, W.R.chance(0.65) ? ['sitzpavillon', 'pergola'] : ['pergola', 'sitzpavillon']);
    for (const typ of arten) {
      const po =
          typ === 'sitzpavillon'
            ? Object.assign({ farbe: W.stil.neben }, W.dichte > 0.45 ? { w: 4.2, d: 3.6 } : {})
            : { farbe: W.stil.neben, w: 5, d: 3.2 },
        B = bau(typ, po),
        pl = { w: Math.ceil(B.o.w + 1.1), d: Math.ceil(B.o.d + 1.1) },
        e = setz(
          W,
          typ,
          po,
          {
            az: [0, 90],
            schritt: 0.5,
            wert: (x, y, az) => {
              // the slabs' edges on the path lattice: the path reaches them without a gap
              if (!amGitter(x, y, az, pl.w, pl.d)) return -Infinity;
              const d = h ? weit([x, y], [h.ax, h.ay]) : 10;
              return (
                0.5 * feld(W, 'ab', x, y) +
                0.06 * feld(W, 's6', x, y) -
                0.1 * Math.abs(d - 11) +
                0.35 * feld(W, 'ruhe', x, y) +
                0.05 * Math.min(6, feld(W, 'krD', x, y))
              );
            },
            dazu: c => passtFl(W, 'platten', pl, c.x, c.y, c.az, { rand: 1.5 }),
          },
          'festplatz'
        );
      if (!e) continue;
      const boden = leg(W, 'platten', pl, e.it.x, e.it.y, e.it.az, 'festplatz', { hof: true }),
        k = L.idx(e.cx, e.cy),
        r = W.RM.R[W.RM.raum[k]] || null;
      if (r) r.last += 60;
      platz(W, 'festplatz', e, r);
      ziel(W, [e.cx, e.cy], 2, Math.hypot(pl.w, pl.d) / 2 + 1.2);
      // the grill: beside the slabs, two metres and more from the roof's timber
      let grill = null;
      if (!W.ohne.has('grill'))
        grill = setz(
          W,
          'grill',
          {},
          {
            box: [e.cx - 7, e.cx + 7, e.cy - 7, e.cy + 7],
            schritt: 0.5,
            nimm: 2,
            wert: (x, y, az) => {
              const d = inP([x, y], boden.poly) ? 0 : edgeDist(x, y, boden.poly),
                f = richt(az - 90),
                zum = (e.cx - x) * f[0] + (e.cy - y) * f[1];
              return d > 3 ? -Infinity : -Math.abs(d - 1) + (zum > 0 ? 0.6 : 0);
            },
          },
          'festplatz'
        );
      if (W.dichte > 0.5 && !W.ohne.has('stauden')) {
        const so = { w: Math.max(3, pl.w), d: 1.2 };
        for (const s of [1, -1]) {
          const p = ort(boden.it, 0, s * (pl.d / 2 + 1.1));
          if (passtFl(W, 'stauden', so, halb(p[0]), halb(p[1]), boden.it.az, { rand: 1 })) {
            leg(W, 'stauden', so, halb(p[0]), halb(p[1]), boden.it.az, 'festplatz');
            break;
          }
        }
      }
      satz(
        W,
        9,
        `${typ === 'sitzpavillon' ? 'Ein offener Pavillon' : 'Eine große Pergola'} über ${de(pl.w * pl.d, 0)} m² Platten ist der Platz für die lange Tafel – ${h ? de(weit([e.cx, e.cy], [h.x, h.y]), 0) + ' m vom Bungalow' : 'nah am Haus'}, ${de(L.at(L.ab, e.cx, e.cy), 0)} Stunden Abendsonne im Juni` +
          (grill ? `; der Grill steht ${de(polyDist(grill.poly, e.poly))} m vom Holz des Dachs.` : '.')
      );
      return true;
    }
    return false;
  };
  // ---- a lawn to play on: in the sun, in sight of the seat, as large as the room allows ----
  STUECK.spielrasen = W => {
    if (W.ohne.has('rasen')) return false;
    const L = W.L,
      ref = bezug(W),
      gr =
        W.dichte > 0.6
          ? [
              [10, 7],
              [9, 6],
              [8, 6],
              [7, 5],
              [6, 4.5],
              [5, 4],
            ]
          : [
              [9, 6],
              [8, 6],
              [7, 5],
              [6, 4.5],
              [5, 4],
            ];
    for (const [w, d] of gr) {
      const e = setz(
        W,
        'rasen',
        { w, d },
        {
          flaeche: true,
          az: [0, 90],
          rand: 1.5,
          luft: 0.6,
          nimm: 2,
          wert: (x, y) =>
            0.15 * feld(W, 's6', x, y) +
            0.05 * Math.min(6, feld(W, 'krD', x, y)) -
            (ref ? 0.12 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - (d / 2 + 6)) : 0) +
            0.3 * feld(W, 'ruhe', x, y),
        },
        'spielrasen'
      );
      if (!e) continue;
      const r = W.RM.R[W.RM.raum[L.idx(e.cx, e.cy)]] || null;
      if (r) r.last += w * d;
      platz(W, 'spielrasen', e, r);
      W.plaetze.spielrasen.e = e;
      ziel(W, [e.cx, e.cy], 1, Math.hypot(w, d) / 2 + 1);
      satz(
        W,
        6,
        `Ein Rasen zum Spielen (${de(w * d, 0)} m²) liegt ${r && r.name ? r.name : 'im Garten'}${ref ? ', ' + de(Math.hypot(e.cx - ref.x, e.cy - ref.y), 0) + ' m vom Sitzplatz – in Sicht' : ''}; rundherum darf die Wiese wachsen.`
      );
      return true;
    }
    return false;
  };
  // ---- swing and sandpit: the swing on the lawn with two metres free before and behind it, the sandpit in the half shade, both in
  // sight of the seat ----
  STUECK.spielplatz = W => {
    const L = W.L,
      ref = bezug(W),
      rasen = W.plaetze.spielrasen && W.plaetze.spielrasen.e;
    let n = 0;
    if (!W.ohne.has('schaukel')) {
      const B = bau('schaukel', {}),
        e = setz(
          W,
          'schaukel',
          {},
          {
            az: [0, 90],
            schritt: 0.5,
            aufTyp: ['rasen'],
            gangHalten: true,
            box: rasen ? [rasen.cx - 8, rasen.cx + 8, rasen.cy - 8, rasen.cy + 8] : null,
            wo: (x, y) => !rasen || inP([x, y], rasen.poly),
            dazu: c =>
              !rasen ||
              eckenVon(c, [-B.foot.hx, B.foot.hx, -B.foot.hy - 2, B.foot.hy + 2]).every(p => inP(p, rasen.poly)),
            wert: (x, y) =>
              (ref ? -0.15 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - 9) : 0) +
              0.05 * Math.min(6, feld(W, 'krD', x, y)),
          },
          'spielplatz'
        );
      if (e) {
        n++;
        platz(W, 'spielplatz', e, null);
      }
    }
    if (!W.ohne.has('sandkasten')) {
      const e = setz(
        W,
        'sandkasten',
        {},
        {
          az: [0],
          schritt: 0.5,
          aufTyp: ['rasen'],
          gangHalten: true,
          wert: (x, y) => {
            const kr = feld(W, 'krD', x, y);
            return (
              (ref ? -0.2 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - 6) : 0) +
              (kr > -1.5 && kr < 2 ? 1 : 0) -
              (rasen && inP([x, y], rasen.poly) ? 0.3 : 0)
            );
          },
        },
        'spielplatz'
      );
      if (e) {
        n++;
        if (!W.plaetze.spielplatz) platz(W, 'spielplatz', e, null);
        ziel(W, [e.cx, e.cy], 1);
      }
    }
    if (!n) return false;
    satz(
      W,
      7,
      `Schaukel und Sandkasten liegen in Sicht vom Sitzplatz${rasen ? '; die Schaukel steht auf dem Rasen mit zwei Metern Platz davor und dahinter' : ''}.`
    );
    return true;
  };
  // ---- beds for children: low raised beds in the sun, near the seat (strawberries, radish, sunflowers) ----
  STUECK.kinderbeete = W => {
    if (W.ohne.has('hochbeet')) return false;
    const ref = bezug(W),
      R = reihe(
        W,
        'hochbeet',
        { w: 1.6, d: 0.8, h: 0.6 },
        W.dichte > 0.6 ? 3 : 2,
        0.9,
        false,
        {
          az: [0],
          schritt: 0.5,
          wert: (x, y) =>
            0.25 * feld(W, 's6', x, y) + (ref ? -0.2 * Math.abs(Math.hypot(x - ref.x, y - ref.y) - 6) : 0),
        },
        'kinderbeete'
      );
    if (!R.length) return false;
    platz(W, 'kinderbeete', R[0], null);
    ziel(W, ort(R[0].it, 0, -1), 1);
    satz(
      W,
      3,
      `${R.length} niedrige Hochbeete für die Kinder (60 cm hoch) stehen in der Sonne, in Nord-Süd-Richtung, nah am Sitzplatz.`
    );
    return true;
  };
  // ---- a playhouse: a small hut by the lawn, its door to the seat ----
  STUECK.spielhaus = W => {
    if (W.ohne.has('laube')) return false;
    const ref = bezug(W),
      h = haeuschen(
        W,
        'spielhaus',
        'laube',
        { w: 1.8, d: 1.5, h: 1.9, farbe: W.R.pick(['rot', 'blau', 'gruen', 'ocker']) },
        { ruhe: 0.3, sonne: 0.6, platz: 20, ruheW: 0.3, ueberall: true, nah: ref ? [ref, 9] : null }
      );
    if (!h) return false;
    satz(W, 2, 'Ein kleines Spielhaus (1,8 × 1,5 m) steht am Rand des Rasens, die Tür zum Sitzplatz.');
    return true;
  };
  // ---- a guest house: quiet, away from the house, its door or veranda to the evening ----
  STUECK.gaestehaus = function* (W) {
    for (const typ of zuerst(W, W.R.misch(['blockhaus', 'pulthaus', 'kubus', 'laube-veranda']))) {
      const h = haeuschen(
        W,
        'gaestehaus',
        typ,
        { farbe: W.stil.haus },
        { ruhe: 2, abend: 0.5, haus: -0.2, platz: 45, nah: L0(W) ? [L0(W), 22] : null }
      );
      if (!h) continue;
      yield 'anker';
      const nm = {
        blockhaus: 'ein Blockbohlenhaus',
        pulthaus: 'ein Gartenhaus mit Pultdach',
        kubus: 'ein Kubus mit Flachdach',
        'laube-veranda': 'eine Laube mit Veranda',
      }[typ];
      satz(
        W,
        6,
        `Für Gäste ${nm} ${h.r.name}, ${de(weit([h.e.cx, h.e.cy], [W.L.haus ? W.L.haus.x : 0, W.L.haus ? W.L.haus.y : 0]), 0)} m vom Bungalow – nah genug zum Frühstück, weit genug für Ruhe.`
      );
      return true;
    }
    return false;
  };
  const L0 = W => (W.L.haus ? { x: W.L.haus.ax, y: W.L.haus.ay } : null);
  // ---- a summer house with a veranda to the evening sun ----
  STUECK.laube = function* (W) {
    for (const typ of zuerst(W, ['laube-veranda', 'laube', 'blockhaus'])) {
      const h = haeuschen(W, 'laube', typ, { farbe: W.stil.haus }, { ruhe: 1.5, abend: 1.2, platz: 40 });
      if (!h) continue;
      yield 'anker';
      satz(
        W,
        6,
        `Eine Laube ${h.r.name}${typ === 'laube-veranda' && h.e.it.az === 0 ? ', die Veranda nach Westen in die Abendsonne' : ''}.`
      );
      return true;
    }
    return false;
  };
  // ---- an orangery: glass to the south, near the house (the pots go in and out), never under a crown ----
  STUECK.orangerie = function* (W) {
    if (W.ohne.has('orangerie')) return false;
    const h = L0(W),
      e = setz(
        W,
        'orangerie',
        { farbe: W.stil.glas === 'schwarz' ? 'schwarz' : 'weiss' },
        {
          az: [270, 90],
          wert: (x, y, az) =>
            0.3 * feld(W, 's3', x, y) +
            0.2 * feld(W, 's6', x, y) -
            (h ? 0.08 * weit([x, y], [h.x, h.y]) : 0) +
            (az === 270 ? 0.5 : 0) +
            0.4 * randWert(W, x, y, az, 1),
        },
        'orangerie'
      );
    if (!e) return false;
    platz(W, 'orangerie', e, W.RM.R[W.RM.raum[W.L.idx(e.cx, e.cy)]] || null);
    ziel(W, e.tuer, 2);
    yield 'anker';
    satz(
      W,
      6,
      `Eine Orangerie mit der langen Glasseite nach ${himmel(e.it.az - 90)}: im Winter stehen dort Zitronen und Feigen frostfrei.`
    );
    return true;
  };
  // ------------------------------------------------------------- paths -------------------------------------------------------------
  // Paths lie on a lattice of whole metres: straight runs, right angles, a slab where two meet. First the spine – from the gate past the
  // door in the middle of the garden to the workshop, as straight as it goes; the pieces then stand along it. Afterwards a branch to
  // every door and place; a way already there is used again, so the paths form one net. Turning costs, nobody lays a second way beside
  // a first, the 3-m band at the boundary is left to hedges.
  function wegGitter(W) {
    const L = W.L,
      NX = Math.floor(L.nx * ST),
      NY = Math.floor(L.ny * ST),
      N = NX * NY,
      G = {
        NX,
        NY,
        N,
        frei: new Uint8Array(N),
        kost: new Float32Array(N),
        netz: new Uint8Array(N),
        kanten: new Set(),
        px: i => L.x0 + i + 1,
        py: j => L.y0 + j + 1,
      },
      DI = [1, 0, -1, 0],
      DJ = [0, 1, 0, -1],
      nk = (i, j) => j * NX + i;
    // a lattice square is free when its four cells are free of what stands today …
    const grund = new Uint8Array(N);
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const x = G.px(i),
          y = G.py(j);
        let ok = 1;
        for (const [dx, dy] of [
          [-0.25, -0.25],
          [0.25, -0.25],
          [-0.25, 0.25],
          [0.25, 0.25],
        ]) {
          const k = L.idx(x + dx, y + dy);
          if (k < 0 || !L.inn[k] || L.blk[k] & (BAUT | RES | DING | STAMM | ORT | BACH) || L.dG[k] < 1) {
            ok = 0;
            break;
          }
        }
        grund[nk(i, j)] = ok;
        const k0 = L.idx(x, y);
        G.kost[nk(i, j)] = k0 < 0 ? 1 : 1 + (L.dG[k0] < 3 ? 0.6 : 0);
      }
    // … and of what the garden has got since (what stands, what lies firm, trunks)
    G.frisch = () => {
      const feste = [...W.stand, ...W.flaechen.filter(a => !a.weg)];
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const c = nk(i, j);
          let ok = grund[c];
          if (ok && !G.netz[c]) {
            const x = G.px(i),
              y = G.py(j);
            for (const f of feste) {
              if (Math.hypot(f.cx - x, f.cy - y) > f.rad + 1.2) continue;
              if (inP([x, y], f.poly) || edgeDist(x, y, f.poly) < (f.hof ? 0.45 : 0.75)) {
                ok = 0;
                break;
              }
            }
            if (ok) for (const t of W.baeume) if (Math.hypot(t.x - x, t.y - y) < (t.tree ? 1.1 : 0.9)) ok = 0;
          }
          G.frei[c] = ok;
          if (ok && !G.netz[c]) {
            const x = G.px(i),
              y = G.py(j),
              k0 = L.idx(x, y);
            let nah = 0;
            for (const f of W.stand)
              if (!f.klein && Math.hypot(f.cx - x, f.cy - y) < f.rad + 2.5 && edgeDist(x, y, f.poly) < 2.2) nah = 1.2;
            G.kost[c] = 1 + (k0 >= 0 && L.dG[k0] < 3 ? 0.6 : 0) + nah;
          }
        }
    };
    // the free lattice point nearest to a place (within 3 m, or within r)
    G.knoten = (p, r = 3.2) => {
      let best = -1,
        bd = r;
      const ci = Math.round(p[0] - L.x0 - 1),
        cj = Math.round(p[1] - L.y0 - 1),
        m = Math.ceil(r);
      for (let j = cj - m; j <= cj + m; j++)
        for (let i = ci - m; i <= ci + m; i++) {
          if (i < 0 || j < 0 || i >= NX || j >= NY || !G.frei[nk(i, j)]) continue;
          const d = Math.hypot(G.px(i) - p[0], G.py(j) - p[1]);
          if (d < bd - 1e-9) {
            bd = d;
            best = nk(i, j);
          }
        }
      return best;
    };
    // Dijkstra over (lattice point, direction) from a point until the net is reached. knick: what a turn costs (metres); maxNeu: the
    // longest new stretch the target is worth; zu: reach this point instead of the net
    G.verbinde = (start, knick = 2.5, maxNeu = 1e9, zu = -1) => {
      if (start < 0) return false;
      if (zu < 0 && G.netz[start]) return [];
      // (64 bit: the costs are compared with what is stored – 32 bit would round long ways away)
      const dist = new Float64Array(N * 4).fill(1e9),
        von = new Int32Array(N * 4).fill(-1),
        heap = [];
      const push = (s, d) => {
        heap.push([d, s]);
        let c = heap.length - 1;
        while (c > 0) {
          const pa = (c - 1) >> 1;
          if (heap[pa][0] < heap[c][0] || (heap[pa][0] === heap[c][0] && heap[pa][1] <= heap[c][1])) break;
          [heap[pa], heap[c]] = [heap[c], heap[pa]];
          c = pa;
        }
      };
      const kleiner = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
      const pop = () => {
        const top = heap[0],
          last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          let c = 0;
          for (;;) {
            const l = 2 * c + 1,
              r = l + 1;
            let m = c;
            if (l < heap.length && kleiner(heap[l], heap[m])) m = l;
            if (r < heap.length && kleiner(heap[r], heap[m])) m = r;
            if (m === c) break;
            [heap[m], heap[c]] = [heap[c], heap[m]];
            c = m;
          }
        }
        return top;
      };
      for (let d = 0; d < 4; d++) {
        dist[start * 4 + d] = 0;
        push(start * 4 + d, 0);
      }
      let end = -1;
      while (heap.length) {
        const [d0, s] = pop();
        if (d0 > dist[s] + 1e-6) continue;
        const node = s >> 2,
          dir = s & 3;
        if (zu < 0 ? G.netz[node] : node === zu) {
          end = s;
          break;
        }
        const i = node % NX,
          j = Math.floor(node / NX);
        for (let d = 0; d < 4; d++) {
          if (((d + 2) & 3) === dir && node !== start) continue;
          const i2 = i + DI[d],
            j2 = j + DJ[d];
          if (i2 < 0 || j2 < 0 || i2 >= NX || j2 >= NY) continue;
          const n2 = nk(i2, j2);
          if (!G.frei[n2]) continue;
          // beside a way already there (not on it) nobody lays a second one
          let neben = 0;
          if (!G.netz[n2])
            for (let e = 0; e < 4; e++) {
              const i3 = i2 + DI[e],
                j3 = j2 + DJ[e];
              if (i3 >= 0 && j3 >= 0 && i3 < NX && j3 < NY && G.netz[nk(i3, j3)] && nk(i3, j3) !== node) neben = 2.5;
            }
          const c = d0 + (G.netz[n2] ? 0.25 : G.kost[n2] + neben) + (d === dir || node === start ? 0 : knick),
            s2 = n2 * 4 + d;
          if (c < dist[s2] - 1e-6) {
            dist[s2] = c;
            von[s2] = s;
            push(s2, c);
          }
        }
      }
      if (end < 0) return false;
      const neu = [];
      for (let s = end; s >= 0; s = von[s]) if (!G.netz[s >> 2] && !neu.includes(s >> 2)) neu.push(s >> 2);
      if (neu.length > maxNeu) return false;
      for (let s = end; s >= 0; s = von[s]) {
        const a = s >> 2,
          b = von[s] >= 0 ? von[s] >> 2 : -1;
        G.netz[a] = 1;
        if (b >= 0 && b !== a) G.kanten.add(Math.min(a, b) + ':' + Math.max(a, b));
      }
      // the new lattice points (an empty list when the place lay on the net already)
      return neu;
    };
    return G;
  }
  // the ground within 0.9 m of the marked lattice points is kept free (W.gang): nothing is set there, the way stays open
  function haltFrei(W, G, marke) {
    const L = W.L,
      liste = Array.isArray(marke) ? marke : null;
    for (let q = 0, n = liste ? liste.length : G.N; q < n; q++) {
      const c = liste ? liste[q] : q;
      if (!liste && !marke[c]) continue;
      const x = G.px(c % G.NX),
        y = G.py(Math.floor(c / G.NX));
      for (let dy = -1; dy <= 1; dy += 0.5)
        for (let dx = -1; dx <= 1; dx += 0.5) {
          const k = L.idx(x + dx * 0.9, y + dy * 0.9);
          if (k >= 0) W.gang[k] = 1;
        }
    }
  }
  // ---- before anything is set: the last stretch to the workshop is narrow (the boundary on one side, the sawmill's rails on the
  // other) – whatever comes first must not close it. The straight way on the empty plot shows where it runs; its last 16 m stay free. ----
  function zugang(W) {
    const L = W.L,
      G = wegGitter(W),
      werk = (L.site.doors || []).find(d => d.key === 'werkstatt');
    W.gang = new Uint8Array(L.n);
    if (!werk) return;
    G.frisch();
    const tor = G.knoten([L.tor[0] + 0.3, L.tor[1] - 2.2]),
      w = G.knoten([werk.ax, werk.ay]);
    if (tor < 0 || w < 0 || !G.verbinde(tor, 5, 1e9, w)) return;
    const wx = G.px(w % G.NX),
      wy = G.py(Math.floor(w / G.NX)),
      nah = new Uint8Array(G.N);
    for (let c = 0; c < G.N; c++)
      if (G.netz[c] && Math.abs(G.px(c % G.NX) - wx) + Math.abs(G.py(Math.floor(c / G.NX)) - wy) <= 16) nah[c] = 1;
    haltFrei(W, G, nah);
  }
  // ---- the spine: gate → the door in the middle → (a point the seed chooses) → the workshop. The ground under it is kept free
  // (W.gang), so the pieces line up along it instead of blocking the way. ----
  // ===================== garten-umbau (V21u, Falko 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und
  // verändert werden kann“): a building of today moved to a better place =====================
  // opt.versetzen: [{ key, name, rects: [its foot polygons as it stands today], tuer: [x, y] | null (its door, for the path to it),
  // nah: metres it may move at most (the workshop: a little) | null, sonne: it is of glass }]. The site comes without them
  // (gg/gg_ideen.js). Before the pieces each finds its place: on the plot, half a metre inside the boundary, a metre from every building
  // and every planned thing, glass out of the crowns, near the boundary (tidy), the garage near the gate, not far without need. There it
  // stands like a planned building (W.stand: nothing on it, the paths go round, one to its door) but is no planned thing.
  // idee.versetzt: [{ key, cx, cy, da, dx, dy, foot: [polygons there] }] – turned by da degrees (counter-clockwise) round its old centre (cx, cy), then shifted.
  function polyZellen(L, P, pad, fn) {
    const xs = P.map(p => p[0]),
      ys = P.map(p => p[1]),
      i0 = Math.floor((Math.min(...xs) - pad - L.x0) / ST),
      i1 = Math.floor((Math.max(...xs) + pad - L.x0) / ST),
      j0 = Math.floor((Math.min(...ys) - pad - L.y0) / ST),
      j1 = Math.floor((Math.max(...ys) + pad - L.y0) / ST);
    if (i0 < 0 || j0 < 0 || i1 >= L.nx || j1 >= L.ny) return false;
    const R = GBFORM.randVon(P);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = L.x0 + (i + 0.5) * ST,
          y = L.y0 + (j + 0.5) * ST;
        if (!R.drin(x, y) && (pad <= 0 || R.nah(x, y, pad) > pad)) continue;
        if (fn(j * L.nx + i) === false) return false;
      }
    return true;
  }
  function versetze(W, V) {
    const L = W.L,
      bd = L.site.boundary,
      pts = V.rects.flat(),
      c = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length],
      e0 = [V.rects[0][1][0] - V.rects[0][0][0], V.rects[0][1][1] - V.rects[0][0][1]],
      az0 = (Math.atan2(e0[1], e0[0]) * 180) / Math.PI,
      norm = a => Math.round((((a % 360) + 360) % 360) * 10) / 10,
      // the turns to try: as it stands and by quarters (only shifted where it may move a little), and square to each edge of the plot
      kanten = bd
        .map((p, i) => {
          const q = bd[(i + 1) % bd.length];
          return [Math.hypot(q[0] - p[0], q[1] - p[1]), (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI];
        })
        .sort((a, b) => b[0] - a[0])
        .slice(0, 3)
        .map(e => e[1]),
      turns =
        V.nah != null
          ? [0]
          : [
              ...new Set(
                [0, 90, 180, 270, ...kanten.flatMap(a => [a - az0, a - az0 + 90, a - az0 + 180, a - az0 + 270])].map(
                  a => (Math.round(norm(a) / 5) * 5) % 360
                )
              ),
            ],
      tr = (p, th, d) => {
        const cs = Math.cos(th),
          sn = Math.sin(th),
          x = p[0] - c[0],
          y = p[1] - c[1];
        return [c[0] + x * cs - y * sn + d[0], c[1] + x * sn + y * cs + d[1]];
      },
      schritt = V.nah != null ? 0.5 : 1,
      [bx0, bx1, by0, by1] = L.box,
      cand = [];
    for (const da of turns) {
      const th = (da * Math.PI) / 180;
      for (let cx = bx0; cx <= bx1; cx += schritt)
        for (let cy = by0; cy <= by1; cy += schritt) {
          const d = [cx - c[0], cy - c[1]],
            weitWeg = Math.hypot(d[0], d[1]);
          if (V.nah != null && weitWeg > V.nah) continue;
          if (weitWeg < 0.4 && da === 0) continue; // it is moved: somewhere else
          const polys = V.rects.map(P => P.map(p => tr(p, th, d)));
          // on the plot, half a metre inside
          if (polys.some(P => P.some(p => !inP(p, bd) || edgeDist(p[0], p[1], bd) < 0.5))) continue;
          // the ground free: no building of today within a metre, no tree, no water, no reserved place …; glass out of the crowns
          let rand = Infinity;
          const ok = polys.every(P =>
            polyZellen(L, P, 0, k => {
              if (!L.inn[k] || L.blk[k] & ALLES || L.dBau[k] < 1 || (V.sonne && L.krD[k] < 2.5)) return false;
              rand = Math.min(rand, L.dG[k]);
            })
          );
          if (!ok) continue;
          // and nothing planned on it (the pieces come after; what stands already is the way in)
          if (polys.some(P => W.stand.some(s => overlap(P, s.poly) || polyDist(P, s.poly) < 1))) continue;
          const cn = [c[0] + d[0], c[1] + d[1]],
            wert =
              -Math.min(rand, 8) * 0.8 - // near the boundary: tidy
              weitWeg / 8 - // not far without need
              (V.key === 'garage' ? weit(cn, L.tor) / 3 : 0) + // the garage near the gate
              (L.haus ? Math.min(weit(cn, [L.haus.x, L.haus.y]), 14) / 4 : 0) + // the house's garden stays the house's
              (V.sonne ? -cn[1] * 0.02 : 0);
          cand.push({ da, d, polys, cn, wert, weitWeg });
        }
    }
    if (!cand.length) return null;
    cand.sort((a, b) => b.wert - a.wert);
    const best = cand[0],
      nimm = cand.filter(k => k.wert >= best.wert - 1.2).slice(0, 4),
      k = nimm[Math.floor(W.R() * nimm.length)] || best,
      th = (k.da * Math.PI) / 180,
      tuer = V.tuer ? tr(V.tuer, th, k.d) : null;
    k.polys.forEach((P, i) => {
      const xs = P.map(p => p[0]),
        ys = P.map(p => p[1]),
        cx = (Math.min(...xs) + Math.max(...xs)) / 2,
        cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      W.stand.push({
        bestand: V.key,
        // as a planned building looks to the pieces (no fire, no sparks, closed), but no planned thing
        typ: 'bestand',
        it: { typ: 'bestand', x: cx, y: cy, az: 0, o: {} },
        B: { facts: { klein: false, geschlossen: true }, foot: {}, o: { w: 0, d: 0 } },
        poly: P,
        cx,
        cy,
        rad: Math.max(...P.map(p => Math.hypot(p[0] - cx, p[1] - cy))),
        klein: false,
        // the door: a path leads there, the metre before it stays free
        tuer: i === 0 && tuer ? tuer : null,
        vor:
          i === 0 && tuer
            ? [
                [tuer[0] - 0.8, tuer[1] - 0.8],
                [tuer[0] + 0.8, tuer[1] - 0.8],
                [tuer[0] + 0.8, tuer[1] + 0.8],
                [tuer[0] - 0.8, tuer[1] + 0.8],
              ]
            : null,
      });
    });
    const v = {
      key: V.key,
      foot: k.polys.map(P => P.map(p => [r1(p[0]), r1(p[1])])),
      name: V.name || V.key,
      cx: r1(c[0]),
      cy: r1(c[1]),
      da: k.da,
      dx: r1(k.d[0]),
      dy: r1(k.d[1]),
      weit: k.weitWeg,
    };
    W.versetzt.push(v);
    return v;
  }
  // garten-umbau (V21u, Teil 2): an add-on at a building of today. opt.anbau: [{ key, name, art: 'anbau' | 'schuppen', rects, tuer, h }]
  // – 'anbau': a covered deck (anbau-veranda) at the wooden house or the bungalow, a canopy (anbau-vordach) at the others; 'schuppen': a
  // lean-to room (anbau-raum) as shed or store. Its back flush on a wall as the planner snaps it (gbau/gb_anbau_rein.js), in front free
  // ground on the plot and nothing planned; the deck to the sun (south to west), the canopy at the door, the shed away from it.
  // → the item laid (o.an: the building) or null
  function anbaue(W, A) {
    const L = W.L,
      hosts = A.rects.map(P => ({ key: A.key, name: A.name, P })),
      typ =
        A.art === 'schuppen'
          ? 'anbau-raum'
          : A.key === 'holzhaus' || A.key === 'bungalow'
            ? 'anbau-veranda'
            : 'anbau-vordach',
      tief = typ === 'anbau-veranda' ? 2.6 : typ === 'anbau-raum' ? 2.2 : 1.8,
      breit = typ === 'anbau-veranda' ? 4.5 : typ === 'anbau-raum' ? 3 : 3.5,
      // a canopy or a veranda may stand over a path of today (gbau/gb_regeln.js: the path to the door), a room may not
      sperrt = typ === 'anbau-raum' ? ALLES : ALLES & ~WEG,
      cand = [];
    for (const P of A.rects) {
      const cx = P.reduce((a, p) => a + p[0], 0) / P.length,
        cy = P.reduce((a, p) => a + p[1], 0) / P.length;
      for (let j = 0; j < P.length; j++) {
        const a = P[j],
          b = P[(j + 1) % P.length],
          le = Math.hypot(b[0] - a[0], b[1] - a[1]),
          w = Math.min(le - 0.3, breit);
        if (w < 1.8) continue;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        let n = [(b[1] - a[1]) / le, -(b[0] - a[0]) / le];
        if ((m[0] - cx) * n[0] + (m[1] - cy) * n[1] < 0) n = [-n[0], -n[1]];
        const r = GBANBAUREIN.wand(w, tief, m[0] + n[0] * (tief / 2 + 0.05), m[1] + n[1] * (tief / 2 + 0.05), hosts);
        if (!r || r.key !== A.key) continue;
        const o = knapp(typ, { w: r1(w), d: tief, an: A.key, traufe: r1(Math.max(1.9, (A.h || 2.6) * 0.72)) }),
          B = bau(typ, o),
          poly = eckenVon({ x: r.x, y: r.y, az: r.az }, wallRect(B));
        // free ground on the plot in front of the wall, nothing planned on it, a little room to the next
        const frei =
          // (three metres to the boundary, ten to the brook: as the advisers want it for what is built – no note on the lean-to)
          polyZellen(L, poly, 0, k =>
            L.inn[k] && !(L.blk[k] & sperrt) && L.dG[k] >= 3 && L.dB[k] >= 10 ? undefined : false
          ) &&
          !W.stand.some(e => overlap(poly, e.poly) || polyDist(poly, e.poly) < 0.4) &&
          !W.flaechen.some(e => overlap(poly, e.poly));
        if (!frei) continue;
        const tuerD = A.tuer ? Math.hypot(A.tuer[0] - m[0], A.tuer[1] - m[1]) : 6,
          sonne = Math.max(0, -n[1]) + 0.6 * Math.max(0, -n[0]),
          wert =
            typ === 'anbau-veranda'
              ? 3 * sonne + w / 2 - (tuerD > 8 ? 1 : 0)
              : typ === 'anbau-vordach'
                ? -tuerD / 2 + w / 3
                : Math.min(tuerD, 8) / 3 + w / 3;
        cand.push({ r, o, wert });
      }
    }
    if (!cand.length) return null;
    cand.sort((x, y) => y.wert - x.wert);
    const nimm = cand.filter(k => k.wert >= cand[0].wert - 0.6),
      k = nimm[Math.floor(W.R() * nimm.length)] || cand[0];
    return leg(W, typ, k.o, k.r.x, k.r.y, k.r.az, 'anbau');
  }
  // garten-umbau (V21u): how much garden an idea makes – to weigh its variants (all stays, one building goes, one moves): the planned
  // area that is no path, the plants, the pieces, the style's own piece. A variant that changes a building must make clearly more of it.
  function wert(idee) {
    if (!idee || !idee.items) return -Infinity;
    const WEG = new Set(['kies', 'mulchweg', 'platten']);
    let fl = 0;
    for (const it of idee.items)
      if (it.o && it.o.f) {
        if (it.o.f.zu) fl += GBFORM.inhalt(GBFORM.umriss(it.o.f)); // natur-ideen
      } else if (it.o && it.o.w && it.o.d && !(WEG.has(it.typ) && Math.min(it.o.w, it.o.d) <= 1.01))
        fl += it.o.w * it.o.d;
    const G = idee.gestalt ? D.GESTALT.find(g => g.id === idee.gestalt) : null,
      haupt = G ? (G.stuecke.find(e => e[1] >= 1) || [])[0] : null;
    return Math.round(
      fl + 3 * idee.pflanzen.length + 8 * idee.stuecke.length + (haupt && idee.stuecke.includes(haupt) ? 80 : 0)
    );
  }
  function rueckgrat(W) {
    const L = W.L,
      G = (W.G = wegGitter(W)),
      doors = L.site.doors || [],
      werk = doors.find(d => d.key === 'werkstatt'),
      mitteT = doors.find(d => d.key === 'garage');
    if (!W.gang) W.gang = new Uint8Array(L.n);
    G.frisch();
    const tor = G.knoten([L.tor[0] + 0.3, L.tor[1] - 2.2]);
    if (tor < 0) return false;
    G.netz[tor] = 1;
    G.tor = tor;
    let von = tor;
    const leg2 = (p, knick) => {
      const k = G.knoten(p);
      if (k < 0 || k === von) return;
      // from the last point on: only that point counts as the net for this stretch
      if (G.verbinde(k, knick, 1e9, von)) von = k;
    };
    if (mitteT) leg2([mitteT.ax, mitteT.ay], 7);
    if (werk) {
      // somewhere in the middle of the remaining length the spine passes a point the seed chooses: a few metres to the west or east
      // of the straight line (no two gardens have quite the same main path, none makes a detour)
      const m = mitteT ? [mitteT.ax, mitteT.ay] : [G.px(tor % G.NX), G.py(Math.floor(tor / G.NX))],
        t = 0.35 + 0.3 * W.R(),
        y = m[1] + (werk.ay - m[1]) * t,
        x = m[0] + (werk.ax - m[0]) * t + (W.R() - 0.5) * 9,
        k = L.idx(x, y);
      if (k >= 0 && L.inn[k] && L.dG[k] >= 4) leg2([x, y], 5);
      // (a yard before the workshop's door: the spine ends at its edge)
      leg2(W.werkZiel || [werk.ax, werk.ay], 5);
    }
    haltFrei(W, G, G.netz);
    G.spine = G.netz.slice();
    return true;
  }
  // metres from a point to the spine (99 without one)
  function zumGang(W, x, y) {
    const G = W.G;
    if (!G || !G.spine) return 99;
    let d = 99;
    const ci = Math.round(x - W.L.x0 - 1),
      cj = Math.round(y - W.L.y0 - 1);
    for (let j = Math.max(0, cj - 12); j <= Math.min(G.NY - 1, cj + 12); j++)
      for (let i = Math.max(0, ci - 12); i <= Math.min(G.NX - 1, ci + 12); i++)
        if (G.spine[j * G.NX + i]) d = Math.min(d, Math.hypot(G.px(i) - x, G.py(j) - y));
    return d;
  }
  // ---- a branch to every place a piece has named, as soon as the piece's main thing stands: the way is found while the ground is
  // still open, and it is kept free (W.gang) – what comes later cannot block it ----
  function anschluss(W, nochmal) {
    const G = W.G;
    if (!G || G.tor === undefined) return;
    const Z = W.ziele.filter(z => z.da === undefined || (nochmal && z.da === 0));
    if (!Z.length) return;
    G.frisch();
    for (const z of Z.sort((a, b) => b.g - a.g)) {
      const neu = G.verbinde(G.knoten(z.p, z.r), 2.5, z.g > 1 ? 70 : 40);
      z.da = neu ? 1 : 0;
      if (neu && neu.length) haltFrei(W, G, neu);
    }
  }
  // ---- the rest of the branches, and the net laid as things: a slab at every end, corner and junction, straight runs between ----
  function wege(W) {
    const L = W.L,
      G = W.G,
      mat = W.wegArt;
    if (!G || G.tor === undefined) return 0;
    const { NX } = G;
    // places not reached at first get a second try, then the doors of today that a short branch reaches
    anschluss(W, true);
    G.frisch();
    const doors = L.site.doors || [],
      offen = W.ziele.filter(z => !z.da).length;
    for (const d of doors)
      if (!W.flaechen.some(a => a.hof && inP([d.ax, d.ay], a.poly))) G.verbinde(G.knoten([d.ax, d.ay]), 2.5, 10);
    if (W.wegZumBach !== false) {
      const o = (L.site.orte || []).find(q => q.k === 'bachplatz');
      if (o) G.verbinde(G.knoten([o.x + 0.5, o.y - o.r - 1.2]), 2.5, 10);
    }
    const nach = new Map();
    for (const e of G.kanten) {
      const [a, b] = e.split(':').map(Number);
      if (!nach.has(a)) nach.set(a, []);
      if (!nach.has(b)) nach.set(b, []);
      nach.get(a).push(b);
      nach.get(b).push(a);
    }
    const istKnick = a => {
      const nb = nach.get(a) || [];
      if (nb.length !== 2) return true;
      return Math.abs(nb[0] - a) !== Math.abs(nb[1] - a);
    };
    // the lattice squares were found free: only what lies and stands in the way is asked again
    const fl = (typ, o, x, y, az) => {
      if (!passtFl(W, typ, o, x, y, az, { ohneZellen: true, luft: 0.1 })) {
        W.wegFehl = (W.wegFehl || 0) + 1;
        if (W.opt.log) W.opt.log('weg passt nicht', typ, o, x, y, az);
        return null;
      }
      const e = leg(W, typ, o, x, y, az, 'weg');
      e.weg = true;
      return e;
    };
    let lang = 0;
    const seen = new Set(),
      eckTyp = mat === 'mulchweg' ? 'platten' : mat,
      xy = a => [G.px(a % NX), G.py(Math.floor(a / NX))],
      maxLen = mat === 'kies' ? 14 : mat === 'platten' ? 12 : 16,
      gedeckt = new Set(),
      laeufe = [];
    for (const a of [...nach.keys()].sort((p, q) => p - q)) {
      if (!istKnick(a)) continue;
      for (const b0 of nach.get(a)) {
        // walk the run to the next corner, junction or end
        let prev = a,
          cur = b0,
          n = 1;
        while (!istKnick(cur)) {
          const nx2 = nach.get(cur).find(q => q !== prev);
          prev = cur;
          cur = nx2;
          n++;
        }
        const key = Math.min(a, cur) + '>' + Math.max(a, cur) + '>' + Math.min(b0, prev);
        if (seen.has(key)) continue;
        seen.add(key);
        laeufe.push({ a, b: cur, n });
        lang += n;
      }
    }
    // the longest runs first: where the material is the same all along, a run takes its ends with it (no joint at a corner)
    laeufe.sort((p, q) => q.n - p.n || p.a - q.a || p.b - q.b);
    for (const r of laeufe) {
      const [x, y] = xy(r.a),
        [x2, y2] = xy(r.b),
        ns = Math.abs(x2 - x) < 0.01,
        dx = Math.sign(x2 - x),
        dy = Math.sign(y2 - y);
      let s0 = 0.5,
        len = r.n - 1;
      if (eckTyp === mat) {
        if (!gedeckt.has(r.a)) {
          gedeckt.add(r.a);
          s0 = -0.5;
          len++;
        }
        if (!gedeckt.has(r.b)) {
          gedeckt.add(r.b);
          len++;
        }
      }
      if (len < 1) continue;
      const teile = Math.ceil(len / maxLen),
        grund = Math.floor(len / teile);
      for (let t = 0; t < teile; t++) {
        const l = grund + (t === teile - 1 ? len - grund * teile : 0),
          typ = l < 2 && mat === 'mulchweg' ? 'platten' : mat;
        fl(typ, { w: l, d: 1 }, x + dx * (s0 + l / 2), y + dy * (s0 + l / 2), ns ? 0 : 90);
        s0 += l;
      }
    }
    // a slab at every end, corner and junction that no run has taken
    for (const a of [...nach.keys()].sort((p, q) => p - q)) {
      if (!istKnick(a) || gedeckt.has(a)) continue;
      const [x, y] = xy(a);
      fl(eckTyp, { w: 1, d: 1 }, x, y, 0);
    }
    W.wegLang = lang;
    W.wegOffen = offen;
    W.netz = { netz: G.netz, NX: G.NX, NY: G.NY, px: G.px, py: G.py };
    return lang;
  }
  // ------------------------------------------------------------- what fills the rest -------------------------------------------------------------
  // what is taken: every cell under something that stands or lies (after the paths are laid)
  function belegung(W) {
    const L = W.L,
      bel = new Uint8Array(L.n);
    for (const s of W.stand)
      if (s.bestand) polyZellen(L, s.poly, 0.8, k => void (bel[k] = 1));
      else zellen(L, s.it.x, s.it.y, s.it.az, wallRect(s.B), 0.8, k => void (bel[k] = 1));
    for (const a of W.flaechen)
      if (a.form) polyZellen(L, a.poly, a.weg ? 0.35 : 0.6, k => void (bel[k] = 1));
      else zellen(L, a.it.x, a.it.y, a.it.az, wallRect(a.B), a.weg ? 0.35 : 0.6, k => void (bel[k] = 1));
    // herbs and shrubs keep their ground (a meadow under a fruit tree is fine)
    for (const t of W.baeume) {
      if (t.tree) continue;
      const r = t.woody ? Math.max(0.8, t.r) : 0.6;
      for (let dy = -r; dy <= r; dy += 0.5)
        for (let dx = -r; dx <= r; dx += 0.5) {
          const k = L.idx(t.x + dx, t.y + dy);
          if (k >= 0 && dx * dx + dy * dy <= r * r) bel[k] = 1;
        }
    }
    W.bel = bel;
    return bel;
  }
  const merke = (W, e, pad) =>
    zellen(W.L, e.it.x, e.it.y, e.it.az, wallRect(e.B), pad ?? 0.6, k => void (W.bel[k] = 1));
  // the largest free rectangle of the cells marked in `mask` (bb: their bounding box in cells), its long side along `winkel` (compass
  // degrees; 0 and 90 lie on the grid, other directions sample it in a turned frame). grenzen: [[maxW, maxD, minW, minD] …] in metres –
  // the best over all of them counts. → { x, y, az, w, d } or null
  function rechteck(W, mask, bb, winkel, grenzen) {
    const L = W.L,
      gerade = winkel % 90 === 0,
      eu = gerade ? [1, 0] : richt(winkel),
      ev = [-eu[1], eu[0]],
      c0 = [L.x0 + (bb[0] + bb[1] + 1) * 0.5 * ST, L.y0 + (bb[2] + bb[3] + 1) * 0.5 * ST];
    // the frame's range: the box's corners in the frame
    let u0 = Infinity,
      u1 = -Infinity,
      v0 = Infinity,
      v1 = -Infinity;
    for (const [i, j] of [
      [bb[0], bb[2]],
      [bb[1], bb[2]],
      [bb[1], bb[3]],
      [bb[0], bb[3]],
    ]) {
      const dx = L.x0 + (i + 0.5) * ST - c0[0],
        dy = L.y0 + (j + 0.5) * ST - c0[1],
        u = (dx * eu[0] + dy * eu[1]) / ST,
        v = (dx * ev[0] + dy * ev[1]) / ST;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    u0 = Math.floor(u0) - 1;
    u1 = Math.ceil(u1) + 1;
    v0 = Math.floor(v0) - 1;
    v1 = Math.ceil(v1) + 1;
    const n = u1 - u0 + 1,
      hist = new Int32Array(n),
      stS = new Int32Array(n + 1),
      stH = new Int32Array(n + 1),
      G = grenzen.map(g => [Math.floor(g[0] / ST), Math.floor(g[1] / ST), Math.ceil(g[2] / ST), Math.ceil(g[3] / ST)]),
      frei = (u, v) => {
        const x = c0[0] + (u * eu[0] + v * ev[0]) * ST,
          y = c0[1] + (u * eu[1] + v * ev[1]) * ST,
          k = L.idx(x, y);
        if (k < 0 || !mask[k]) return false;
        if (gerade) return true;
        // in a turned frame a sample stands for its surroundings
        const a = L.idx(x + 0.3, y),
          b = L.idx(x - 0.3, y),
          c = L.idx(x, y + 0.3),
          d = L.idx(x, y - 0.3);
        return a >= 0 && b >= 0 && c >= 0 && d >= 0 && !!mask[a] && !!mask[b] && !!mask[c] && !!mask[d];
      };
    let bA = 0,
      bU0 = 0,
      bU1 = 0,
      bV0 = 0,
      bV1 = 0;
    for (let v = v0; v <= v1; v++) {
      for (let u = u0; u <= u1; u++) hist[u - u0] = frei(u, v) ? hist[u - u0] + 1 : 0;
      // the largest rectangle under the histogram, widths and heights capped
      let sp = 0;
      for (let i = 0; i <= n; i++) {
        const h = i < n ? hist[i] : 0;
        let start = i;
        while (sp > 0 && stH[sp - 1] >= h) {
          sp--;
          const s0 = stS[sp],
            hh = stH[sp];
          for (const g of G) {
            const wd = Math.min(i - s0, g[0]),
              ht = Math.min(hh, g[1]),
              area = wd * ht;
            if (area > bA && wd >= g[2] && ht >= g[3]) {
              bA = area;
              bU0 = s0 + ((i - s0 - wd) >> 1) + u0;
              bU1 = bU0 + wd;
              bV1 = v + 1;
              bV0 = v + 1 - ht;
            }
          }
          start = s0;
        }
        stS[sp] = start;
        stH[sp] = h;
        sp++;
      }
    }
    if (!bA) return null;
    // cells [u0, u1) × [v0, v1): their centres are frame points, the rectangle reaches half a cell beyond the outer centres
    const um = (bU0 + bU1 - 1) / 2,
      vm = (bV0 + bV1 - 1) / 2;
    return {
      x: c0[0] + (um * eu[0] + vm * ev[0]) * ST,
      y: c0[1] + (um * eu[1] + vm * ev[1]) * ST,
      az: gerade ? 90 : winkel,
      w: (bU1 - bU0) * ST,
      d: (bV1 - bV0) * ST,
    };
  }
  // lay an area into the largest free rectangle of the cells for which ok(k) holds (a margin of rand metres stays free around it;
  // winkel: one direction or several); returns the area or null
  function fuelle(W, typ, ok, maxW, maxD, winkel, st, o = {}) {
    const minW = o.minW || 4,
      minD = o.minD || 3,
      rand = o.rand ?? 0.5,
      L = W.L,
      mask = new Uint8Array(L.n),
      bb = [L.nx, -1, L.ny, -1],
      grenzen = [
        [maxW + 2 * rand, maxD + 2 * rand, minW + 2 * rand, minD + 2 * rand],
        [maxD + 2 * rand, maxW + 2 * rand, minD + 2 * rand, minW + 2 * rand],
      ],
      winkelL = [...new Set([].concat(winkel).map(w => (w % 90 === 0 ? 90 : w)))];
    for (let k = 0; k < L.n; k++)
      if (L.inn[k] && ok(k)) {
        mask[k] = 1;
        const i = k % L.nx,
          j = (k - i) / L.nx;
        if (i < bb[0]) bb[0] = i;
        if (i > bb[1]) bb[1] = i;
        if (j < bb[2]) bb[2] = j;
        if (j > bb[3]) bb[3] = j;
      }
    if (bb[1] < 0) return null;
    // a rectangle that does not pass is left out of the next try
    for (let tr = 0; tr < 3; tr++) {
      let q = null;
      for (const wk of winkelL) {
        const c = rechteck(W, mask, bb, wk, grenzen);
        if (c && (!q || c.w * c.d > q.w * q.d + 0.01)) q = c;
      }
      if (!q) return null;
      // the item's long side is its width
      let w = q.w - 2 * rand,
        d = q.d - 2 * rand,
        az = q.az;
      if (d > w) {
        [w, d] = [d, w];
        az = n360(az + 90);
      }
      w = Math.floor(w * 2) / 2;
      d = Math.floor(d * 2) / 2;
      const oo = Object.assign({ w, d }, o.o || {});
      if (passtFl(W, typ, oo, r1(q.x), r1(q.y), az, { rand: 0.6, luft: 0.5 })) {
        const e = leg(W, typ, oo, r1(q.x), r1(q.y), az, st);
        merke(W, e, 0.7);
        return e;
      }
      zellen(L, q.x, q.y, q.az, [-q.w / 2, q.w / 2, -q.d / 2, q.d / 2], 0, k => void (mask[k] = 0));
    }
    return null;
  }
  const FREI0 = BAUT | RES | DING | ORT | BACH;
  // ---- the strip at the brook: a flower meadow (nothing else belongs into the 10 m beside the water – no fertiliser there) ----
  STUECK.bachwiese = W => {
    const L = W.L,
      line = (L.site.bach && L.site.bach.line) || [];
    if (line.length < 2) return false;
    // the brook's directions beside the plot (it bends at the bridge): the meadows lie along it
    const nah = line.filter(
        p => p[0] > L.box[0] - 3 && p[0] < L.box[1] + 3 && p[1] > L.box[2] - 3 && p[1] < L.box[3] + 3
      ),
      wink = [];
    for (let i = 0; i + 8 < nah.length; i += 8) {
      const w = Math.round(kompass(nah[i], nah[i + 8]) / 10) * 10;
      if (!wink.includes(w % 180)) wink.push(w % 180);
    }
    wink.push(90);
    // the meadow may reach a little beyond the 10 m of the strip
    const ok = k =>
      !!L.inn[k] && !W.bel[k] && !(L.blk[k] & (FREI0 | WEG)) && L.dB[k] < 15 && L.dB[k] > L.S.ditch + 1 && L.dG[k] >= 1;
    let n = 0;
    for (let i = 0; i < (W.dichte > 0.5 ? 3 : 2); i++)
      if (fuelle(W, 'wiese', ok, 14, 6, wink, 'bachwiese', { minW: 4, minD: 2.5 })) n++;
    if (!n) return false;
    W.stuecke.push('bachwiese');
    satz(
      W,
      3,
      'Am Bach bleibt ein Streifen Blumenwiese: im Gewässerrandstreifen wird nicht gedüngt, zweimal im Jahr gemäht.'
    );
    return true;
  };
  // ---- flower meadows instead of lawn: the largest free pieces of the rooms ----
  STUECK.wiesen = W => {
    const L = W.L,
      ok = k => !!L.inn[k] && !W.bel[k] && !(L.blk[k] & (FREI0 | WEG)) && L.dB[k] >= 10 && L.dG[k] >= 1.2;
    let n = 0;
    const max = W.dichte > 0.6 ? 4 : 3;
    // feat/garten-gestalt: a style may fill with lawn instead of meadow
    const typ = W.fuell || 'wiese';
    // a gravel garden gets its gravel in small patches at the end (restFuellen), never as large meadows
    if (typ === 'kies') return false;
    for (let i = 0; i < max; i++) if (fuelle(W, typ, ok, 13, 8, 90, 'wiesen', { minW: 5, minD: 3.5 })) n++;
    if (!n) return false;
    W.stuecke.push('wiesen');
    if (typ === 'rasen') {
      satz(
        W,
        4,
        `${n === 1 ? 'Eine Rasenfläche ruht' : n + ' Rasenflächen ruhen'} zwischen den Plätzen – kurz gehalten, ein ruhiger Grund für den Stil.`
      );
      return true;
    }
    satz(
      W,
      4,
      `${n === 1 ? 'Eine Blumenwiese ersetzt' : n + ' Blumenwiesen ersetzen'} den Rasen, wo niemand läuft – ein- bis zweimal im Jahr mähen genügt.`
    );
    return true;
  };
  // ---- hedges along the boundary: pieces that follow its edges, as far inside as the neighbour law asks (twice, for pasture) ----
  function randHecke(W, typ, o, innen, rang, soll, st) {
    const L = W.L,
      bd = L.site.boundary,
      c = mitte(bd),
      teile = [];
    for (let i = 0; i < bd.length; i++) {
      const a = bd[i],
        b = bd[(i + 1) % bd.length],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 3.5) continue;
      const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      let nrm = [-u[1], u[0]];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      // inward: towards the side where the plot is
      if (!inP([m[0] + nrm[0] * 0.5, m[1] + nrm[1] * 0.5], bd)) nrm = [-nrm[0], -nrm[1]];
      const n = Math.max(1, Math.round(len / 7)),
        l = len / n;
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) * l,
          p = [a[0] + u[0] * t + nrm[0] * innen, a[1] + u[1] * t + nrm[1] * innen],
          w = Math.floor((l - 0.4) * 2) / 2,
          g = rang(p, nrm);
        if (g > -1e8 && w >= 3) teile.push({ p, w, az: kompass(a, b), g });
      }
    }
    void c;
    teile.sort((x, y) => y.g - x.g || x.p[1] - y.p[1]);
    let lang = 0;
    const gelegt = [];
    for (const t of teile) {
      if (lang >= soll) break;
      const oo = Object.assign({}, o, { w: t.w });
      if (!passtFl(W, typ, oo, r1(t.p[0]), r1(t.p[1]), t.az)) continue;
      const e = leg(W, typ, oo, r1(t.p[0]), r1(t.p[1]), t.az, st);
      if (W.bel) merke(W, e, 0.4);
      gelegt.push(e);
      lang += t.w;
    }
    return { lang, gelegt };
  }
  // ---- a cut hedge where the seats are looked at from: the side of the neighbours' yard and of the lane ----
  STUECK.sichthecke = W => {
    const S = sitze(W);
    if (!S.length) return false;
    const r = randHecke(
      W,
      'hecke',
      { h: 1.5, d: 0.7 },
      1.15,
      p => {
        const d = Math.min(...S.map(s => Math.hypot(s.x - p[0], s.y - p[1])));
        return d > 18 ? -Infinity : -d + 6 * (1 - feld(W, 'ruhe', p[0], p[1]));
      },
      8 + 20 * W.dichte,
      'sichthecke'
    );
    if (!r.lang) return false;
    W.stuecke.push('sichthecke');
    satz(
      W,
      3,
      `Eine Schnitthecke (${de(r.lang, 0)} m, 1,5 m hoch) schirmt die Sitzplätze zum Nachbarhof ab – 1,15 m von der Grenze, doppelt so weit, wie das Nachbarrecht verlangt.`
    );
    return true;
  };
  // ---- a hedge of wild fruit along the fence to the neighbour's pasture (the goats): blossom, berries, birds ----
  STUECK.wildhecke = W => {
    const fences = W.L.site.fences || [],
      r = randHecke(
        W,
        'wildhecke',
        { h: 2.2, d: 1.4 },
        2,
        p => {
          let d = 99;
          for (const f of fences) d = Math.min(d, lineDist(p[0], p[1], f));
          if (fences.length && d > 3.5) return -Infinity;
          return (
            feld(W, 's6', p[0], p[1]) * 0.1 + feld(W, 'ruhe', p[0], p[1]) + (feld(W, 'dB', p[0], p[1]) < 10 ? -2 : 0)
          );
        },
        12 + 26 * W.dichte,
        'wildhecke'
      );
    if (!r.lang) return false;
    W.stuecke.push('wildhecke');
    satz(
      W,
      4,
      `Am Zaun zur Weide wächst eine Wildobst-Hecke (${de(r.lang, 0)} m): Hasel, Holunder, Hundsrose, Aronia – 2 m von der Grenze, dicht genug gegen die Ziegen.`
    );
    return true;
  };
  // ---- garden rooms: where two rooms meet, a low hedge or a border of perennials reaches in from the side, the path passes through
  // an arch of roses ----
  STUECK.raumteiler = W => {
    const L = W.L,
      RM = W.RM,
      N = W.netz,
      max = W.dichte > 0.75 ? 3 : W.dichte > 0.45 ? 2 : 1,
      art = W.pal && W.pal.teiler ? W.pal.teiler : W.R.chance(0.5) ? 'hecke' : 'stauden',
      o = art === 'hecke' ? { h: 1.2, d: 0.6 } : { d: 1.2 };
    if (!N) return false;
    let n = 0,
      bogen = 0;
    const frei = (x, c) => {
      for (const dy of [-0.5, 0, 0.5]) {
        const k = L.idx(x, c + dy);
        if (k < 0 || !L.inn[k] || W.bel[k] || L.blk[k] & (FREI0 | STAMM | WEG) || L.dG[k] < 1.7 || L.dB[k] < 10.3)
          return false;
      }
      return true;
    };
    for (const c of W.R.misch(RM.cuts)) {
      if (n >= max) break;
      // where a path crosses the line between the two rooms (running along the plot, nothing branching off there)
      const j = Math.round(c - L.y0 - 1);
      if (j < 1 || j >= N.NY - 1) continue;
      let da = false;
      for (let i = 1; i < N.NX - 1 && !da; i++) {
        const at = (di, dj) => N.netz[(j + dj) * N.NX + i + di];
        if (!at(0, 0) || !at(0, -1) || !at(0, 1) || at(-1, 0) || at(1, 0)) continue;
        const xp = N.px(i),
          yp = N.py(j);
        // from the path outwards on both sides, as far as the ground is free (at most 5 to 8 m)
        for (const s of [-1, 1]) {
          let len = 0;
          const lim = 5 + W.R.int(4);
          while (len < lim && frei(xp + s * (0.75 + len + 0.25), yp)) len += 0.5;
          len = Math.floor(len * 2) / 2;
          if (len < 2.5) continue;
          const oo = Object.assign({ w: len }, o),
            x = r1(xp + s * (0.75 + len / 2));
          if (!passtFl(W, art, oo, x, yp, 90, { rand: 1.2 })) continue;
          merke(W, leg(W, art, oo, x, yp, 90, 'raumteiler'), 0.5);
          da = true;
        }
        if (
          da &&
          !W.ohne.has('rosenbogen') &&
          bogen < 2 &&
          passt(W, 'rosenbogen', {}, xp, yp, 90, { aufTyp: ['platten', 'mulchweg', 'kies'], frei: true })
        ) {
          leg(W, 'rosenbogen', {}, xp, yp, 90, 'raumteiler');
          bogen++;
        }
      }
      if (da) n++;
    }
    if (!n) return false;
    W.stuecke.push('raumteiler');
    satz(
      W,
      2,
      `${art === 'hecke' ? 'Niedrige Hecken' : 'Staudenbeete'} teilen den langen Garten in Räume${bogen ? '; der Weg geht durch einen Rosenbogen' : ''}.`
    );
    return true;
  };
  // ------------------------------------------------------------- checking -------------------------------------------------------------
  // what the advisers may still say about a generated garden: notes that come with the thing itself, not with its place
  const ERLAUBT = {
    bau: new Set(['aussenbereich', 'ofen', 'feuer-regel', 'frost', 'ufer-frei', 'wagen-recht', 'baumhaus-fall', 'wasser-kinder', 'gift', 'dornen', 'kleingarten-laube', 'kleingarten-drittel']), // prettier-ignore
    pflanze: new Set(['frost', 'boden', 'schutz']),
  };
  // ---- the advisers of the app look at an idea: [{ art: 'bau' | 'pflanze', i: index or indices, lvl, k, text, ok }] – ok: a tip, a
  // praise or a note that belongs to the thing. Nothing else may be left. ----
  function pruefe(idee, site, db, o = {}) {
    // o: { alter: ages (years) at which the plant adviser looks, pflanzen: false – only the building adviser, echt: every free form really built, dunkel: how much shade is too much
    // for what bears half of it (0.8) }
    const S = berater(site),
      out = [],
      items = idee.items.map((it, i) => ({
        id: i + 1,
        typ: it.typ,
        x: it.x,
        y: it.y,
        az: it.az,
        B: o.echt ? GBBAU.build(it.typ, it.o) : bau(it.typ, it.o),
      })),
      plants = [];
    if (db)
      for (const q of idee.pflanzen || []) {
        const p = db.byId.get(q.id);
        if (!p) continue;
        plants.push({
          x: q.x,
          y: q.y,
          r: GPMODEL.sizeAt(p, 999, GPMODEL.seedOf(q)).w / 2,
          tree: GPMODEL.isTree(p),
          name: p.name,
        });
      }
    // garten-umbau (V21u, Teil 2): how a lean-to at a building of today is built (under the eaves, on the roof, free before it) the
    // planner measures on the house itself when the idea is laid (gbau/gb_passung_rein.js) – what the adviser says about that fit here,
    // without the house's shape, is no reason to take it away
    const amHeute = i => {
      const it = idee.items[i];
      return !!(it && it.st === 'anbau' && it.o && typeof it.o.an === 'string' && it.o.an && !it.o.an.startsWith('p:'));
    };
    for (const w of GBREGELN.check(
      items.filter(it => it.B),
      S,
      { plants, dinge: site.klein || [] }
    ))
      out.push({
        art: 'bau',
        i: w.id ? w.id - 1 : -1,
        lvl: w.lvl,
        k: w.k,
        text: w.text,
        ok:
          w.lvl === 'tipp' ||
          w.lvl === 'gut' ||
          (w.lvl === 'hint' && ERLAUBT.bau.has(w.k)) ||
          (!!w.k && w.k.startsWith('anbau-') && w.id > 0 && amHeute(w.id - 1)),
      });
    if (db && o.pflanzen !== false && idee.pflanzen && idee.pflanzen.length) {
      const plan = { items: idee.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y, jahr: 2026 })) },
        seen = new Set();
      for (const age of o.alter || [0, 10, 20])
        for (const w of GPRULES.check(plan, db, S, { year: 2026, age, dunkel: o.dunkel, sonne: o.sonne })) {
          const key = w.key + '|' + w.items.join(',') + '|' + w.level;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({
            art: 'pflanze',
            i: w.items,
            lvl: w.level,
            k: w.key,
            text: w.text,
            alter: age,
            ok: w.level === 'hint' && ERLAUBT.pflanze.has(w.key),
          });
        }
    }
    return out;
  }
  const BAUM_SCHULD = new Set(['pflanze-in', 'krone', 'funken', 'funken-baum', 'beet-schatten', 'teich-laub']);
  // ---- take out what the advisers object to (a piece's main thing takes the piece with it); → how many things went ----
  function bereinige(W, alter) {
    let weg = 0;
    for (let runde = 0; runde < 6; runde++) {
      const M = pruefe({ items: W.items, pflanzen: W.pflanzen }, W.L.site, W.db, { alter, pflanzen: !!alter }).filter(
        m => !m.ok
      );
      if (!M.length) break;
      for (const m of M) W.weil.push(m.art + ':' + m.k);
      if (W.opt.log) for (const m of M) W.opt.log('raus', m.k, m.text, m.art === 'bau' ? W.items[m.i] : m.i);
      const raus = new Set(),
        prs = new Set();
      for (const m of M) {
        if (m.art === 'bau') {
          if (m.i < 0) continue;
          const it = W.items[m.i];
          // a planned tree at fault (its crown over a roof, a bed, a pond, a flue): the nearest one goes, not the thing
          let schuld = -1;
          if (BAUM_SCHULD.has(m.k)) {
            let bd = 1e9;
            W.pflanzen.forEach((q, i) => {
              const t = W.baeume.find(b => b.id === q.id && b.x === q.x && b.y === q.y),
                d = Math.hypot(q.x - it.x, q.y - it.y) - (t ? t.r : 0);
              if (t && (t.tree || m.k === 'pflanze-in') && d < 6 && d < bd) {
                bd = d;
                schuld = i;
              }
            });
          }
          if (schuld >= 0) prs.add(schuld);
          else raus.add(it);
        } else if (m.k === 'krone' || m.k === 'nachbar') prs.add(m.i[m.i.length - 1]);
        else for (const i of m.i) prs.add(i);
      }
      if (!raus.size && !prs.size) break;
      // the main thing of a piece (its first) takes the rest of the piece with it
      for (const it of [...raus]) {
        if (!it.st || it.st === 'weg') continue;
        const erst = W.items.find(q => q.st === it.st);
        if (erst === it) for (const q of W.items) if (q.st === it.st) raus.add(q);
      }
      for (const it of raus) {
        weg++;
        W.items.splice(W.items.indexOf(it), 1);
        for (const A of [W.stand, W.flaechen]) {
          const i = A.findIndex(e => e.it === it);
          if (i >= 0) A.splice(i, 1);
        }
      }
      const pl = [...prs].sort((a, b) => b - a);
      for (const i of pl) {
        const q = W.pflanzen[i];
        if (!q) continue;
        weg++;
        W.pflanzen.splice(i, 1);
        const j = W.baeume.findIndex(t => t.id === q.id && t.x === q.x && t.y === q.y);
        if (j >= 0) W.baeume.splice(j, 1);
      }
    }
    // pieces whose things are all gone are not in the garden any more
    const da = new Set([...W.items.map(it => it.st), ...W.pflanzen.map(q => q.st)]);
    W.stuecke = W.stuecke.filter(s => da.has(s));
    W.ziele = W.ziele.filter(z => !z.st || da.has(z.st));
    return weg;
  }
  // ------------------------------------------------------------- the whole garden -------------------------------------------------------------
  // the order of placing: what needs the most room and has the strictest rules first; after the paths what fills the rest
  const VORHER = [
    'wegekreuz',
    'achse',
    'rabatten',
    'lichtung',
    'waldlichtung', // (v27-insel)
    'werkhof',
    'trockenplatz',
    'kuechengarten',
    'saunaplatz',
    'festplatz',
    'gaestehaus',
    'laube',
    'orangerie',
    'duftrund',
    'waldrand',
    'sternplatz',
    'bienenhuegel',
    'bachufer',
    // (v27-insel, gb_ideen_insel.js: right after the way, before all that fills – first the one that has only one place, then the largest)
    'lichtungsbaeume',
    'insel-schatten',
    'insel-apfel',
    'insel-sonne',
    'insel-beeren',
    'insel-nuss',
    'insel-hummel',
    'insel-pilz',
    'bachwald',
    'feuerrund', // (natur-ideen: before the lawn to play on – it needs five metres to everything)
    'spielwiese',
    'teichplatz', // (v25-stimmig: before the table, which may stand beside it)
    'tafelrund',
    'haengeplatz',
    'rueckzug',
    'sitzplatz',
    'spielrasen',
    'kiesgarten',
    'pausenplatz',
    'feuerplatz',
    'spielplatz',
    'kinderbeete',
    'spielhaus',
    'geraete',
    'kompostplatz',
    'obstwiese',
    'waldgarten',
    'beeren',
    'ruhebaum', // (v25-stimmig, gb_ideen_raum.js)
    'wildecke', // (v27-insel)
    'rankwand',
    'gehoelz',
  ];
  // (natur-ideen: the bed round the seat and those in the bends come first – hedges and meadows answer them)
  const NACHHER = [
    'sitzbeet',
    'raumteiler',
    'bogenweg',
    'saum',
    'wegbeete',
    'waldfuss', // (v27-insel)
    'sichthecke',
    'wildhecke',
    'jungwuchs', // (v25-stimmig: before the meadows – the island round the young trees of today)
    'bachwiese',
    'wiesen',
    'bienen',
    'lichterweg',
    'ecken',
    'baumfuss', // (v27-insel: at the very end – nothing else of a garden moves)
    'totholz',
    'altholz',
  ];
  // natur-ideen (Falko, 22.12.2026: „alles ist sehr gerade, eckig …“): a style that says `organ` lays out its garden in free forms – these recipes
  // (gbau/gb_ideen_natur.js) take the place of those above, which go on finding the places of what stands
  const NAT = GBIDNATUR({
    clamp,
    r1,
    n360,
    de,
    weit,
    richt,
    kompass,
    ort,
    inP,
    polyDist,
    overlap,
    edgeDist,
    feld,
    satz,
    naechst,
    himmel,
    raumFuer,
    platz,
    ziel,
    sitze,
    setz,
    passt,
    passtFl,
    suche,
    suchePfl,
    passtPfl, // (v27-insel)
    entferne,
    pflanz,
    leg,
    polyZellen,
    rundum,
    istBaum: p => GPMODEL.isTree(p),
    endBreite: p => GPMODEL.finalSize(p).w,
    dinge: () => dinge,
    typ: id => GBKAT.typ(id), // (does the catalogue have it today?)
    raumName: (W, x, y) => (W.RM.R[W.RM.raum[W.L.idx(x, y)]] || {}).name || 'im Garten',
    BIT: { BAUT, RES, WEG, STAMM, DING, BACH, ORT },
  });
  const rezept = (W, id) => (W.organ && NAT.STUECK[id]) || STUECK[id];
  const netzVon = W => (W.organ ? NAT : { zugang, rueckgrat, anschluss, wege });
  // pieces that take their place before the spine (a theme's first): what has the strictest rules (a stove, glass) or what the spine
  // ends at (the yard), or the pond of a nature garden. A lawn or a terrace come after it and lie beside the path.
  const HAUPT = [
    'saunaplatz',
    'kuechengarten',
    'werkhof',
    'teichplatz',
    'wegekreuz',
    'achse',
    'rabatten',
    'lichtung',
    'waldlichtung', // (v27-insel)
    'kiesgarten',
    // (natur-ideen, gb_ideen_natur3.js)
    'duftrund',
    'waldrand',
    'sternplatz',
    'spielwiese',
    'bienenhuegel',
    'feuerrund',
    'haengeplatz',
    'tafelrund',
  ];
  // feat/garten-gestalt: the pieces of a design style, by its density (as the main theme of a mixture)
  function stueckListeG(G, dichte, muss, ohne, R, extra = []) {
    const set = new Set();
    for (const [id, gew, ab] of G.stuecke) {
      if (ab > dichte + 1e-9) continue;
      if (gew < 1 && ab > 0 && !R.chance(Math.min(1, gew + 0.25))) continue;
      set.add(id);
    }
    for (const typ of muss) if (D.TYP_STUECK[typ]) set.add(D.TYP_STUECK[typ]);
    for (const id of extra) if (STUECK[id]) set.add(id);
    for (const id of [...set]) {
      const typen = D.STUECKE[id] ? D.STUECKE[id].typen : [];
      if (typen.length && typen.every(t => ohne.has(t))) set.delete(id);
    }
    return { vor: VORHER.filter(id => set.has(id)), nach: NACHHER.filter(id => set.has(id)) };
  }
  // which pieces a garden gets: the main theme's by density, the core of the other themes of a mixture, what a wish asks for
  function stueckListe(themen, dichte, muss, ohne, R, extra = []) {
    const T = D.THEMEN.filter(t => (themen[t.id] || 0) > 0.05).sort((a, b) => themen[b.id] - themen[a.id]),
      set = new Set();
    T.forEach((t, ti) => {
      const g = themen[t.id] / themen[T[0].id];
      for (const [id, gew, ab] of t.stuecke) {
        if (ti === 0 ? ab > dichte + 1e-9 : ab > dichte * g - 0.2) continue;
        if (ti > 0 && g < 0.4) continue;
        // what belongs only loosely comes by chance
        if (gew < 1 && ab > 0 && !R.chance(Math.min(1, gew + 0.25))) continue;
        set.add(id);
      }
    });
    for (const typ of muss) if (D.TYP_STUECK[typ]) set.add(D.TYP_STUECK[typ]);
    for (const id of extra) if (STUECK[id]) set.add(id);
    for (const id of [...set]) {
      const typen = D.STUECKE[id] ? D.STUECKE[id].typen : [];
      if (typen.length && typen.every(t => ohne.has(t))) set.delete(id);
    }
    return { vor: VORHER.filter(id => set.has(id)), nach: NACHHER.filter(id => set.has(id)) };
  }
  function nameVon(W, thema) {
    const E = (D.GAERTEN || []).find(g => g.id === thema);
    if (E) return E.name; // natur-ideen
    const A = (W.organ && D.NAMEN_N[thema]) || D.NAMEN[thema] || [],
      L = A.filter(([, braucht]) => braucht.every(s => W.stuecke.includes(s)));
    if (!L.length)
      return (D.THEMEN.find(t => t.id === thema) || (D.GESTALT || []).find(g => g.id === thema) || { name: 'Garten' })
        .name;
    let e = W.R.pick(L);
    // natur-ideen: the chosen gardens of a style (beste) bear names of their own wherever the houses stand: the first one looks from the top of the
    // list, the last one from its end, one between from the middle on
    const S = (D.GESTALT || []).find(g => g.id === thema),
      k = S && S.beste ? S.beste.indexOf(W.seed) : -1;
    if (k >= 0) {
      const n = A.length,
        letzter = k > 0 && k === S.beste.length - 1,
        von = Math.floor((k * n) / S.beste.length);
      e = A.map((_, i) => A[letzter ? n - 1 - i : (von + i) % n]).find(q => L.includes(q));
    }
    return e[0].replace(/\{wo:(\w+)\}/g, (_, s) => (W.plaetze[s] && W.plaetze[s].name) || 'im Garten');
  }
  const WEGNAME_N = {
    kies: 'Ein Kiesweg',
    splitt: 'Ein Splittweg',
    mulch: 'Ein Weg aus Rindenmulch',
    platten: 'Ein Plattenweg',
    tritt: 'Ein Weg aus Trittsteinen',
    gras: 'Ein gemähter Weg',
    bohlen: 'Ein Bohlenweg',
  };
  const WEGNAME = { mulchweg: 'Ein Mulchweg mit Trittplatten', kies: 'Ein Kiesweg', platten: 'Ein Plattenweg' };
  // a provider of site and plants for callers that give none (gg/gg_ideen.js sets it: the live garden of today, the planner's data)
  let quelle = null;
  // lage: the ideas are drawn in the garden's own frame, as Falko's drawing has it – the site comes in it, the things are handed out turned
  // (gg/gg_ideen.js). rahmen(f) runs a slice of the work with the sun and the words for directions of that frame (gbau/gb_lage.js inZeichnung).
  let dinge = null; // natur-ideen: the library of loose things (GGDATEN), handed over by a module further down (gg/gg_fertig.js) or a test
  let rahmen = null;
  // (natur-ideen) without the app round it – the unit tests, tools/garten/gaerten_karten.mjs – the site itself says how the drawing lies to the sun
  // (site.nord, in the app: gplan/gplan.js): the same garden has to come out there, down to the last shrub
  const imRahmen = (site, f) => {
    if (rahmen) return rahmen(f);
    if (!site || !Number.isFinite(site.nord)) return f();
    const nord = GPSUN.nord;
    GPSUN.nord = site.nord;
    try {
      return f();
    } finally {
      GPSUN.nord = nord;
    }
  };
  const schritt = (g, opt) => imRahmen(opt.site || opt._q.site, () => g.next());
  // (the site is read before – outside that frame)
  const mitQuelle = opt => Object.assign({}, opt, { _q: quelle ? quelle() || {} : {} });
  function* lauf(opt = {}) {
    const q = opt._q || (quelle ? quelle() || {} : {}),
      site = opt.site || q.site,
      db = opt.db || q.db || null;
    if (!site || !site.boundary) return null;
    const uhr = opt.uhr || (() => (typeof performance !== 'undefined' ? performance.now() : 0)),
      t0 = uhr(),
      // (natur-ideen: a style's garden or a ready-made one is always drawn to its end, on a slow machine too – in slices; cut short it lost its fruit trees
      // and looked different from its plan and its photo)
      zeit = opt.zeit ?? (opt.gestalt ? 30000 : 1200),
      knappZeit = () => uhr() - t0 > zeit,
      // feat/garten-gestalt: a design style (D.GESTALT) is the garden's only theme
      G = opt.gestalt ? D.gestalt(opt.gestalt) : null,
      themen = G
        ? { [G.id]: 1 }
        : opt.themen && Object.keys(opt.themen).length
          ? opt.themen
          : { [opt.thema || 'wellness']: 1 },
      thema = G ? G.id : Object.keys(themen).sort((a, b) => themen[b] - themen[a])[0],
      T = G || D.THEMEN.find(t => t.id === thema) || D.THEMEN[0],
      dichte = clamp(opt.dichte ?? (G ? G.dichte : 0.5), 0, 1),
      seed = opt.seed ?? 1,
      R = zufall(
        'idee|' + seed + '|' + (G ? 'gestalt:' + G.id : Object.keys(themen).sort().join('+')) + '|' + dichte.toFixed(2)
      ),
      L = lies(site);
    yield 'gelesen';
    const k = clamp(2 + Math.floor(dichte * 2.2 + R() * 1.5), 2, 5),
      RM = raeume(L, k),
      stil = G
        ? [...D.STILE, ...(D.STILE_MEHR || [])].find(s => s.id === (opt.stil || G.stil)) || D.STILE[0]
        : D.STILE.find(s => s.id === opt.stil) || R.pick(D.STILE),
      W = welt(L, RM, R, opt);
    Object.assign(W, {
      db,
      dichte,
      stil,
      muss: new Set(opt.muss || []),
      ohne: new Set(opt.ohne || []),
      wegArt: T.weg,
      thema,
      pal: G ? G.pal || {} : null,
      fuell: G ? (opt.organ !== false && G.organ && G.organ.fuell) || G.fuell || 'wiese' : null,
      gestalt: G ? G.id : null,
      versetzt: [],
      organ: G && G.organ && opt.organ !== false ? G.organ : null, // natur-ideen
      seed: seed % 997,
    });
    // garten-umbau (V21u): the buildings of today the idea moves find their places first
    // (the card says what was moved: gg/gg_ideen.js)
    for (const V of opt.versetzen || []) versetze(W, V);
    // garten-umbau (V21u, Teil 2): the add-ons at buildings of today, before the pieces take the walls' ground
    for (const A of opt.anbau || []) anbaue(W, A);
    const liste = G
      ? stueckListeG(G, dichte, W.muss, W.ohne, R, opt.stuecke || [])
      : stueckListe(themen, dichte, W.muss, W.ohne, R, opt.stuecke || []);
    let knapp = false;
    // a recipe may stop once its main thing stands (function*): the way to it is laid before the rest of the piece is set
    const beginne = id => {
      W.jetzt = id;
      const f = rezept(W, id),
        r = f ? f(W) : null;
      return r && typeof r.next === 'function' ? r : null;
    };
    const { zugang, rueckgrat, anschluss, wege } = netzVon(W); // natur-ideen: on the lattice, or swinging
    const beende = it => {
      if (it) for (let s = it.next(); !s.done; s = it.next()) anschluss(W);
      anschluss(W);
    };
    // the garden's main piece gets the best place of all; then the spine is drawn (it finds its way round), the rest lines up along it
    const haupt = liste.vor.find(id => HAUPT.includes(id) && T.stuecke.some(e => e[0] === id && e[1] >= 1)) || null;
    zugang(W);
    let hauptIt = null;
    if (haupt) {
      hauptIt = beginne(haupt);
      if (hauptIt && hauptIt.next().done) hauptIt = null;
    }
    // the fire has one pocket on this plot (five metres to everything): where no sauna takes it, it is set before the spine
    const frueh =
      liste.vor.includes('feuerplatz') && !liste.vor.includes('saunaplatz') && haupt !== 'feuerplatz'
        ? 'feuerplatz'
        : null;
    // (what comes now, step by step: fort())
    if (opt.folge) {
      const vor = liste.vor.filter(id => id !== haupt && id !== frueh);
      opt.folge(['rückgrat', ...(haupt ? [haupt] : []), ...vor, 'geprüft', 'wege', 'gefüllt']);
    }
    if (frueh) beginne(frueh);
    rueckgrat(W);
    anschluss(W);
    yield 'rückgrat';
    if (haupt) {
      W.jetzt = haupt;
      beende(hauptIt);
      yield haupt;
    }
    for (const id of liste.vor) {
      if (id === haupt || id === frueh) continue;
      if (knappZeit()) {
        knapp = true;
        break;
      }
      beende(beginne(id));
      yield id;
    }
    // the plants are judged once (nothing that comes later changes their light or their distances), the things again at the end
    const n0 = W.ziele.length;
    let raus = bereinige(W, [0, 10, 20]);
    if (W.ziele.length < n0) {
      // a piece went and its branch with it: the net is drawn again around what is left
      for (const z of W.ziele) delete z.da;
      W.gang = null;
      zugang(W);
      rueckgrat(W);
    }
    yield 'geprüft';
    wege(W);
    yield 'wege';
    belegung(W);
    for (const id of liste.nach) {
      if (knappZeit()) {
        knapp = true;
        break;
      }
      W.jetzt = id;
      const f = rezept(W, id);
      if (f) f(W);
    }
    // feat/garten-gestalt: a style designs the whole garden – the free ground that is left gets the style's lawn or meadow
    if (W.organ) NAT.restFuellen(W);
    else if (G) restFuellen(W);
    yield 'gefüllt';
    const pf0 = W.pflanzen.length;
    raus += bereinige(W, null);
    // natur-ideen: a tree went for a bed – an apple that lost its partner may not stay alone
    if (W.pflanzen.length < pf0) raus += bereinige(W, [0, 10, 20]);
    // … and what a recipe laid in straight pieces gets its gentle outline
    if (W.organ && NAT.nachziehen(W)) raus += bereinige(W, null);
    // v25-sinn: no trunk on a way, no way into a post
    GBIDSINN.nachsehen(W.items, W.pflanzen, {
      bau,
      baum: id => !!(db && db.byId.get(id) && GPMODEL.isTree(db.byId.get(id))),
      grenze: site.boundary,
      gut: () => !pruefe({ items: [], pflanzen: W.pflanzen }, site, db, {}).some(e => !e.ok),
      alles: () => pruefe({ items: W.items, pflanzen: W.pflanzen }, site, db, {}).filter(e => !e.ok).length,
      // (v26-stimmig: what stands in soft forms; the old gardens in straight pieces stay as they are)
      krone: W.organ
        ? id => {
            const p = db && db.byId.get(id),
              S = p && GPMODEL.sizeAt(p, 10);
            return S && S.h > 1.3 && p.schicht !== 'kletter' ? S.w / 2 : 0;
          }
        : null,
    });
    // v26-stimmig: a style's few lights for the evening come last of all, when everything stands: nothing gives way to them
    if (W.organ && NAT.STUECK.abendlicht(W)) raus += bereinige(W, null);
    // natur-budget: the garden's buildings stand in the level „Solide“ – same place, same look, but they bear the snow and the storm
    for (const it of W.items)
      if (GBBUDGET.geht(it.typ)) {
        it.o = GBBUDGET.solide(it.typ, it.o);
        yield 'solide';
      }
    // what the advisers still say (notes that belong to the things), the cost, name and text
    const reste = pruefe({ items: W.items, pflanzen: W.pflanzen }, site, db, { pflanzen: false }),
      hinweise = [],
      hk = new Set();
    for (const m of reste)
      if (m.lvl === 'hint' && m.art === 'bau' && !hk.has(m.k)) {
        hk.add(m.k);
        hinweise.push({ k: m.k, text: m.text });
      }
    let alles = 0,
      eigen = 0;
    for (const it of W.items) {
      const s = summe(it.typ, it.o);
      alles += s.alles;
      eigen += s.eigen;
    }
    const saetze = W.saetze
      .sort((a, b) => b.g - a.g)
      .map(s => (typeof s.t === 'function' ? s.t() : s.t))
      .filter(Boolean)
      .slice(0, 3);
    if (W.wegLang > 6)
      saetze.push(
        W.organ
          ? `${WEGNAME_N[W.organ.weg.belag] || 'Der Weg'} schwingt vom Tor durch den ganzen Garten zur Werkstatt, schmalere Wege zweigen zu den Türen und Plätzen ab (${W.wegLang} m).`
          : `${WEGNAME[W.wegArt] || 'Ein Weg'} führt vom Tor zu den Türen und Plätzen (${W.wegLang} m).`
      );
    if (W.organ) saetze.push(NAT.jahrSatz(W)); // v25-stimmig: when it begins, how long it blooms, what stands in winter
    return {
      v: 1,
      name: nameVon(W, thema),
      text: (G ? G.text + ' ' : '') + saetze.filter(Boolean).join(' '),
      idee: (G && G.idee) || undefined, // v25-stimmig: the garden in one sentence
      thema,
      gestalt: G ? G.id : undefined,
      hier: (G && G.hier) || undefined, // natur-ideen: why it suits this plot
      lichter: W.lichter || 0,
      themen,
      seed,
      dichte,
      stil: stil.id,
      phase: 0,
      items: W.items.map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o, st: it.st })),
      pflanzen: W.pflanzen.map(p => ({ id: p.id, x: p.x, y: p.y, st: p.st })),
      kosten: { alles: Math.round(alles / 10) * 10, eigen: Math.round(eigen / 10) * 10 },
      hinweise,
      stuecke: W.stuecke.slice(),
      versetzt: W.versetzt.map(v => ({ key: v.key, cx: v.cx, cy: v.cy, da: v.da, dx: v.dx, dy: v.dy, foot: v.foot })),
      // (what the advisers left of them)
      anbauten: W.items.filter(it => it.st === 'anbau' && it.o && it.o.an).map(it => ({ key: it.o.an, typ: it.typ })),
      plaetze: Object.fromEntries(Object.entries(W.plaetze).map(([s, p]) => [s, p.r])),
      raeume: RM.k,
      weg: W.wegLang || 0,
      wegOffen: W.wegOffen || 0,
      entfernt: raus,
      entferntWeil: [...new Set(W.weil)],
      knapp,
    };
  }
  // one garden: { site, db, thema | themen: { id: 0…1 }, dichte: 0…1, seed, muss: [types], ohne: [types], stil, zeit (ms), vermeide }
  function erzeuge(opt) {
    const o = mitQuelle(opt),
      g = lauf(o);
    let r = schritt(g, o);
    while (!r.done) r = schritt(g, o);
    return r.value;
  }
  // The steps of a drawing are known once its pieces are chosen (opt.folge), and about how long each of them takes beside the others (measured on 900 and on 8000 m²). Mostly the
  // first drawing is the one; where another follows it has what is left of the way
  const DAUER = { rückgrat: 8, gefüllt: 12, geprüft: 4, wege: 1 },
    dauer = id => DAUER[id] || 1.2;
  function fort(sagt) {
    let L = [],
      ganz = 1,
      da = 0,
      von = 0,
      bis = 0;
    return {
      folge(ids) {
        L = ids.slice();
        ganz = L.reduce((s, id) => s + dauer(id), 0);
        da = 0;
        von = bis;
        bis += (1 - bis) * 0.8;
      },
      schritt(id) {
        const i = L.indexOf(id);
        if (i < 0) return;
        for (const q of L.splice(0, i + 1)) da += dauer(q);
        sagt(von + ((bis - von) * da) / ganz);
      },
    };
  }
  // the same garden in slices: pause() is awaited between the steps (the page stays alive)
  // v26-fluss: … and beside the page where there is a worker (gbau/gb_entwurf.js): the picture goes on (undefined: not there, not this one)
  // opt.sagt(0 … 1): how far it is, after every step, never backwards
  let neben = null;
  async function erzeugeLangsam(opt, pause) {
    const o = mitQuelle(opt);
    if (neben) {
      const da = await neben(o);
      if (da !== undefined) return da;
    }
    const F = o.sagt ? fort(o.sagt) : null,
      g = lauf(F ? Object.assign(o, { folge: F.folge }) : o);
    let r = schritt(g, o);
    while (!r.done) {
      if (F) F.schritt(r.value);
      if (pause) await pause(r.value);
      r = schritt(g, o);
    }
    return r.value;
  }
  // natur-ideen: a garden of straight pieces (a theme, a wish) in gentle bends – ways, beds, meadows and hedges at the same place, what stands stays. The
  // straight one is kept where the advisers have more against the bends. q: { site, db, spiel: 0…1 } → the same idea, changed or not
  function schwinge(idee, q = {}) {
    const m = quelle ? quelle() || {} : {},
      site = q.site || m.site,
      db = q.db || m.db || null;
    if (!idee || idee.geschwungen || !site || !idee.items.some(it => ['mulchweg', 'kies', 'platten'].includes(it.typ)))
      return idee;
    const tun = () => {
      const werk = (site.doors || []).find(d => d.key === 'werkstatt'),
        alt = idee.items.map((it, i) => Object.assign({ id: i + 1 }, it)),
        fehler = L => pruefe({ items: L, pflanzen: idee.pflanzen }, site, db, {}).filter(e => !e.ok).length,
        vorher = fehler(idee.items);
      let items = null;
      // (a bend can bring a bed under a crown: then a calmer one, then a livelier one)
      for (const spiel of q.spiel === undefined ? [0.5, 0.2, 0.8] : [q.spiel]) {
        const r = GBNATUR.entwurf(alt, {
          site,
          tor: site.gate,
          ziel: werk ? [werk.ax, werk.ay] : null,
          tueren: site.doors || [],
          pflanzen: idee.pflanzen.map(p => {
            const a = db && db.byId.get(p.id);
            return { x: p.x, y: p.y, tree: !!a && GPMODEL.isTree(a) };
          }),
          k: idee.seed || 1,
          spiel,
        });
        if (!r || !r.dazu.length) return idee;
        const weg = new Set(r.weg.map(it => it.id)),
          L = alt
            .filter(it => !weg.has(it.id))
            .concat(r.dazu)
            .map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o, st: it.st }));
        if (fehler(L) <= vorher) {
          items = L;
          break;
        }
      }
      if (!items) return idee;
      let alles = 0,
        eigen = 0;
      for (const it of items) {
        const k = summe(it.typ, it.o);
        alles += k.alles;
        eigen += k.eigen;
      }
      return Object.assign(idee, {
        items,
        kosten: { alles: Math.round(alles / 10) * 10, eigen: Math.round(eigen / 10) * 10 },
        text: (idee.text || '')
          .replace('Ein Mulchweg mit Trittplatten führt', 'Ein Mulchweg schwingt')
          .replace(/Ein (Kiesweg|Plattenweg|Weg) führt/, 'Ein $1 schwingt'),
        geschwungen: true,
      });
    };
    return imRahmen(site, tun);
  }
  // ------------------------------------------------------------- the wish in words -------------------------------------------------------------
  // without AI: German key words (gb_ideen_daten.js WORTE) → themes, things that must be in, pieces; „ohne“, „kein“, „nicht“ in the two
  // words before a thing turn it into „ohne“; „wenig Arbeit“ thins out, „viel“ fills. → { themen, muss, ohne, stuecke, dichte, erkannt }
  const NORM = s =>
    ' ' +
    String(s || '')
      .toLowerCase()
      .replace(/[.,;:!?()"„“”'’/+&-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() +
    ' ';
  // a type and its variants (the sauna and the sauna with a veranda, the summer house and the one with a veranda)
  const mitVarianten = typ => GBKAT.TYPEN.map(T => T.id).filter(id => id === typ || id.startsWith(typ + '-'));
  function wunsch(text) {
    const t = NORM(text).slice(0, 400),
      themen = {},
      muss = new Set(),
      ohne = new Set(),
      stuecke = new Set(),
      erkannt = [];
    let dichte = null;
    for (const e of D.WORTE)
      for (const w of e.w) {
        const i = t.indexOf(' ' + w);
        if (i < 0) continue;
        const vor = t.slice(0, i).trim().split(' ').slice(-2),
          nein = vor.some(v => D.NEIN.includes(v));
        if (nein) {
          for (const m of e.muss || []) for (const typ of mitVarianten(m)) ohne.add(typ);
          for (const s of e.stueck || []) for (const typ of (D.STUECKE[s] || { typen: [] }).typen) ohne.add(typ);
        } else {
          for (const [k, v] of Object.entries(e.themen || {})) themen[k] = Math.max(themen[k] || 0, v);
          for (const m of e.muss || []) muss.add(m);
          for (const s of e.stueck || []) stuecke.add(s);
        }
        erkannt.push((nein ? 'ohne ' : '') + w);
        break;
      }
    for (const e of D.MENGE) {
      const w = e.w.find(q => t.includes(' ' + q));
      if (w) {
        dichte = e.dichte;
        erkannt.push(w);
        break;
      }
    }
    for (const m of ohne) muss.delete(m);
    return { themen, muss: [...muss], ohne: [...ohne], stuecke: [...stuecke], dichte, erkannt };
  }
  // ---- with AI (the key the user stored in his own browser, npc/ki.js): the question and the strict form of the answer ----
  const KI_SCHEMA = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      themen: {
        type: 'object',
        properties: Object.fromEntries(D.THEMEN.map(t => [t.id, { type: 'number' }])),
        required: D.THEMEN.map(t => t.id),
        additionalProperties: false,
      },
      // only the catalogue's types: the answer cannot name a thing that does not exist
      muss: { type: 'array', items: { type: 'string', enum: GBKAT.TYPEN.map(T => T.id) } },
      ohne: { type: 'array', items: { type: 'string', enum: GBKAT.TYPEN.map(T => T.id) } },
      dichte: { type: 'number' },
      satz: { type: 'string' },
    },
    required: ['name', 'themen', 'muss', 'ohne', 'dichte', 'satz'],
    additionalProperties: false,
  };
  // what leaves the browser: the wish and the names of the catalogue – nothing about the garden, the place or the person
  function kiFrage(text) {
    const typen = GBKAT.TYPEN.map(T => `${T.id} (${T.name})`).join(', '),
      th = D.THEMEN.map(t => `${t.id}: ${t.name} – ${t.kurz}`).join('; ');
    return {
      system:
        'Du übersetzt den Wunsch eines Gartenbesitzers in Einstellungen für einen Gartenplan-Generator. Antworte nur mit dem JSON nach dem Schema. ' +
        'themen: Gewicht 0 bis 1 je Thema (mindestens eines über 0,5). muss und ohne: nur Typ-Kennungen aus der Liste. dichte: 0 (wenig Arbeit, viel Platz) bis 1 (üppig). ' +
        'name: ein kurzer deutscher Name für den Garten (höchstens 5 Wörter). satz: ein deutscher Satz, was der Garten bietet (höchstens 25 Wörter).',
      user: `Themen: ${th}.\nTypen: ${typen}.\nWunsch: ${String(text || '').slice(0, 400)}`,
      schema: KI_SCHEMA,
      max: 500,
    };
  }
  // the answer checked hard: anything off and it is not used (the key words take over). → the wish's form or null
  function pruefeAntwort(a) {
    if (typeof a === 'string')
      try {
        a = JSON.parse(a);
      } catch (e) {
        return null;
      }
    if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
    const typen = new Set(GBKAT.TYPEN.map(T => T.id)),
      themen = {};
    if (!a.themen || typeof a.themen !== 'object') return null;
    for (const [k, v] of Object.entries(a.themen)) {
      if (!D.THEMEN.some(t => t.id === k)) return null;
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) return null;
      if (v > 0.05) themen[k] = Math.round(v * 100) / 100;
    }
    if (!Object.keys(themen).length) return null;
    const liste = x =>
        Array.isArray(x) && x.length <= 20 && x.every(s => typeof s === 'string' && typen.has(s)) ? x : null,
      muss = liste(a.muss || []),
      ohne = liste(a.ohne || []);
    if (!muss || !ohne) return null;
    if (typeof a.dichte !== 'number' || !Number.isFinite(a.dichte) || a.dichte < 0 || a.dichte > 1) return null;
    const kurz = (s, n) => (typeof s === 'string' && s.trim() && s.length <= n && !/[<>{}]/.test(s) ? s.trim() : null),
      name = kurz(a.name, 60),
      satz = kurz(a.satz, 240);
    if (a.name !== undefined && !name) return null;
    return {
      themen,
      muss: muss.filter(m => !ohne.includes(m)),
      ohne,
      stuecke: [],
      dichte: Math.round(a.dichte * 100) / 100,
      name,
      satz,
    };
  }
  // ------------------------------------------------------------- the sketch -------------------------------------------------------------
  // a small upright plan as SVG: the plot, the brook, today's buildings grey, the things by kind, plants as crowns. o: { b: width in
  // pixels, namen: labels of the larger things }
  const FL_FARBE = {
    rasen: '#a9d18e',
    wiese: '#d4e6a5',
    gemuese: '#a8845c',
    stauden: '#d59ac6',
    kies: '#cbbf9f',
    platten: '#aaa294',
    teich: '#6fb1dc',
    mulchweg: '#c7a36f',
    hecke: '#4f7d3a',
    wildhecke: '#6f9a4a',
    zaun: '#8a6a46',
    sichtschutz: '#7a5c3c',
  };
  // natur-ideen: a free form in the sketch – its outline, coloured by what it is; a bed gets its flowers as dots, a mound its height as a line
  const LINIEN = new Set(['hecke-frei', 'zaun-frei', 'mauer-frei']);
  // natur-ideen: the places at the brook's own edge (natur-bach) – a small sign each, their rectangle looked like a slab across the water
  const uferZeichen = (it, f) => {
    const punkte = (P, r, farbe) =>
      P.map(([x, y]) => ort(it, x * f.hx, y * f.hy))
        .map(q => `<circle cx="${q[0].toFixed(2)}" cy="${q[1].toFixed(2)}" r="${r}" fill="${farbe}"/>`)
        .join('');
    if (it.typ === 'ufer-bank')
      return `<polygon points="${pts(eckenVon(it, [-0.85, 0.85, -0.3, 0.3]))}" fill="#9a744a" stroke="#5e4630" stroke-width="0.12"/>`;
    if (it.typ === 'ufer-lichter')
      return punkte(
        [
          [-0.8, 0.1],
          [-0.4, -0.4],
          [0, 0.3],
          [0.45, -0.2],
          [0.85, 0.35],
        ],
        0.34,
        '#f3bd45'
      );
    if (it.typ === 'ufer-tritte')
      return punkte(
        [
          [-0.2, -0.85],
          [0.25, -0.45],
          [-0.2, -0.05],
          [0.25, 0.35],
          [-0.1, 0.75],
        ],
        0.4,
        '#8b8d86'
      );
    return punkte(
      [
        [-0.7, 0],
        [-0.3, 0.35],
        [0.1, -0.2],
        [0.45, 0.3],
        [0.8, -0.1],
      ],
      0.5,
      it.typ === 'ufer-steingarten' ? '#a7a99f' : '#86b552'
    );
  };
  const FREI_FARBE = {
    'weg-frei': {
      kies: '#d8cba6',
      splitt: '#cfc8b8',
      mulch: '#b98f5e',
      platten: '#b7b0a2',
      tritt: '#c3bca9',
      gras: '#c4dc9a',
      bohlen: '#b98d5c',
    },
    'platz-frei': { kies: '#d8cba6', splitt: '#cfc8b8', platten: '#bab3a6', holz: '#c0935f' },
    'beet-frei': {
      stauden: '#c98fb8',
      praerie: '#d9b56a',
      schatten: '#6f9a6a',
      kraeuter: '#8fae5d',
      gemuese: '#9a7a4c',
      steingarten: '#b9b3a2',
      leer: '#8a6a48',
      // (v25-stimmig: each planting in the colour it has when it blooms)
      rosen: '#d8909c',
      weiss: '#b9c4ae',
      falter: '#b48cc0',
      graeser: '#cdb878',
      bauern: '#d99a68',
      feucht: '#7f9fb5',
      essbar: '#a9b765', // v27-insel
      waldboden: '#7fa06c',
      teppich: '#86a873',
      polster: '#a3a88f',
      kiesbeet: '#bcb6a4',
    },
    'wiese-frei': { bunt: '#d5e39c', margerite: '#dfe8b8', mohn: '#e3dba0', hoch: '#cbd48a' },
  };
  const FREI_TUPF = {
    stauden: ['#e7c1dc', '#a65a94', '#f3e2a8', '#7d5fa8'],
    praerie: ['#f0dba0', '#b98f3c', '#a8743a', '#8c5a86'],
    schatten: ['#a9c79a', '#4d7a50', '#dfe8e0'],
    kraeuter: ['#c3d78f', '#7a9b45', '#b7a3d0'],
    gemuese: ['#7fa24a', '#b5cc6d', '#c65a3a'],
    steingarten: ['#d9d4c6', '#8d8778', '#b78fb0'],
    leer: [],
    rosen: ['#c2405e', '#f0c3cb', '#7d6bb0', '#e9e2ec'],
    weiss: ['#ffffff', '#f4f3e4', '#dfe6e6', '#8fa394'],
    falter: ['#8d57a8', '#e0a9d0', '#f0cf72', '#6d6fb8'],
    graeser: ['#e6d8a4', '#a98f4e', '#f0e8c8', '#8f9a5a'],
    bauern: ['#e0653a', '#f2c14b', '#d9558a', '#f6ead2'],
    feucht: ['#5a6fc0', '#b45fa8', '#f0c83c', '#6f9a5a'],
    essbar: ['#c65a3a', '#e3a63c', '#b48ab8', '#6f9440'], // v27-insel
    waldboden: ['#f3f3ea', '#c0402f', '#4d7a50', '#a9c79a'],
    teppich: ['#5f8a55', '#a9c79a', '#b98fc0', '#d9d98a'],
    polster: ['#8f8fc4', '#7f9a62', '#b98fc0', '#a9b59a'],
    kiesbeet: ['#8f7fb8', '#9fae94', '#d9cfa4', '#7d9a5a'],
  };
  function skizzeFrei(it) {
    const f = it.o.f,
      P = GBFORM.welt(it, GBFORM.umriss(f, { q: 0.4 })),
      art = it.typ,
      T = FREI_FARBE[art],
      wahl = it.o.belag || it.o.pflanzung || it.o.wiese,
      farbe =
        (T && (T[wahl] || Object.values(T)[0])) ||
        {
          'rasen-frei': '#a9d18e',
          'teich-frei': '#6fb1dc',
          'huegel-frei': '#b9d08a',
          'hecke-frei': it.o.hecke === 'wild' ? '#6f9a4a' : '#4f7d3a',
          'zaun-frei': '#8a6a46',
          'mauer-frei': '#9a958a',
        }[art] ||
        '#cccccc',
      rand =
        art === 'teich-frei'
          ? ' stroke="#e3dcc4" stroke-width="0.35"'
          : art === 'wiese-frei'
            ? ' stroke="#b7cf7f" stroke-width="0.12" stroke-dasharray="0.4 0.4"'
            : art === 'huegel-frei'
              ? ' stroke="#8fae62" stroke-width="0.25"'
              : '';
    let t = `<polygon points="${pts(P)}" fill="${farbe}"${rand}/>`;
    const F2 = art === 'beet-frei' ? FREI_TUPF[it.o.pflanzung || 'stauden'] || [] : [];
    if (F2.length) {
      const g = GBFORM.gruppen(
        P,
        F2.map(() => 1),
        it.x * 10
      );
      for (const q of GBFORM.streu(P, 0.62, Math.round(it.x * 7), 0.22).slice(0, 90))
        t += `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(0.17 + 0.12 * q[2]).toFixed(2)}" fill="${F2[g(q[0], q[1])]}"/>`;
    }
    if (art === 'huegel-frei') {
      const m = GBFORM.mitte(P);
      t += `<polygon points="${pts(P.map(q => [m[0] + (q[0] - m[0]) * 0.55, m[1] + (q[1] - m[1]) * 0.55]))}" fill="#c9dd9e"/>`;
    }
    return t;
  }
  const hex = v => '#' + v.toString(16).padStart(6, '0');
  const pts = P => P.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  function skizze(idee, site, o = {}) {
    site = site || (quelle && (quelle() || {}).site);
    if (!site || !site.boundary) return '';
    const bd = site.boundary,
      xs = bd.map(p => p[0]),
      ys = bd.map(p => p[1]),
      x0 = Math.min(...xs) - 1.5,
      x1 = Math.max(...xs) + 1.5,
      y0 = Math.min(...ys) - 1.5,
      y1 = Math.max(...ys) + 1.5,
      w = x1 - x0,
      h = y1 - y0,
      b = o.b || 150,
      db = o.db || (quelle && (quelle() || {}).db) || null;
    // quer: the long garden lies on its side (north to the left, east up) – for a card that is wider than high
    const quer = !!o.quer,
      label = (idee && idee.name ? idee.name : 'Garten').replace(/[<>&"]/g, '');
    let s = quer
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(-y1).toFixed(1)} ${(-x1).toFixed(1)} ${h.toFixed(1)} ${w.toFixed(1)}" width="${b}" height="${Math.round((b * w) / h)}" class="gg-ideen-skizze quer" role="img" aria-label="${label}"><g transform="matrix(0 -1 -1 0 0 0)">`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${(-y1).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" width="${b}" height="${Math.round((b * h) / w)}" class="gg-ideen-skizze" role="img" aria-label="${label}"><g transform="scale(1,-1)">`;
    s += `<polygon points="${pts(bd)}" fill="#e7efd9" stroke="#8a977a" stroke-width="0.25"/>`;
    if (site.bach && site.bach.line && site.bach.line.length > 1)
      s += `<polyline points="${pts(site.bach.line)}" fill="none" stroke="#86bde8" stroke-width="${Math.min(3, (site.bach.w || 4) * 0.6)}" stroke-linecap="round" opacity="0.85"/>`;
    for (const p of site.paths || [])
      s += `<polyline points="${pts(p)}" fill="none" stroke="#d8ccae" stroke-width="0.9" stroke-linejoin="round" opacity="0.7"/>`;
    const items = (idee && idee.items) || [];
    const draw = (it, B) => {
      if (it.o && it.o.f) return skizzeFrei(it); // natur-ideen
      const f = B.foot,
        F = B.facts,
        poly = eckenVon(it, [-f.hx, f.hx, -f.hy, f.hy]);
      if (it.typ.startsWith('ufer-')) return uferZeichen(it, f); // natur-ideen
      if (F.flaeche) {
        if (it.typ === 'teich') {
          const c = [it.x, it.y];
          return `<ellipse cx="${c[0]}" cy="${c[1]}" rx="${f.hx}" ry="${f.hy}" transform="rotate(${90 - it.az} ${c[0]} ${c[1]})" fill="${FL_FARBE.teich}" stroke="#4d8fbd" stroke-width="0.15"/>`;
        }
        return `<polygon points="${pts(poly)}" fill="${FL_FARBE[it.typ] || '#cccccc'}"${it.typ === 'wiese' ? ' stroke="#b7cf7f" stroke-width="0.15" stroke-dasharray="0.4 0.4"' : ''}/>`;
      }
      if (it.typ === 'feuerstelle')
        return `<circle cx="${it.x}" cy="${it.y}" r="${f.hx}" fill="#dcd7ca"/><circle cx="${it.x}" cy="${it.y}" r="0.6" fill="#e2702f"/>`;
      if (it.typ === 'badezuber')
        return `<circle cx="${it.x}" cy="${it.y}" r="${f.hx * 0.8}" fill="#7fb9dc" stroke="#8a5a2c" stroke-width="0.3"/>`;
      if (F.klein) {
        const col =
          it.typ === 'hochbeet' || it.typ === 'fruehbeet'
            ? '#6e8f3e'
            : it.typ === 'sandkasten'
              ? '#ead9a0'
              : it.typ === 'wassertank'
                ? '#9fc3d6'
                : '#9a744a';
        return `<polygon points="${pts(poly)}" fill="${col}" stroke="#5e4630" stroke-width="0.12"/>`;
      }
      const farbe = GBKAT.FARBEN.find(c => c.id === B.o.farbe),
        col = F.glas ? '#c9e8ee' : farbe ? hex(farbe.hex) : '#b9773f';
      let t = '';
      if (f.ver > 0)
        t += `<polygon points="${pts(eckenVon(it, [-f.hx, f.hx, f.hy, f.hy + f.ver]))}" fill="#d9c7a3" stroke="#6b5338" stroke-width="0.12"/>`;
      t += F.geschlossen
        ? `<polygon points="${pts(poly)}" fill="${col}" stroke="#3d3226" stroke-width="0.2"/>`
        : `<polygon points="${pts(poly)}" fill="${col}" fill-opacity="0.35" stroke="#6b5338" stroke-width="0.2" stroke-dasharray="0.5 0.3"/>`;
      if (f.door) {
        const a = ort(it, f.door[0], f.hy + f.ver),
          c = ort(it, f.door[1], f.hy + f.ver);
        t += `<line x1="${a[0].toFixed(2)}" y1="${a[1].toFixed(2)}" x2="${c[0].toFixed(2)}" y2="${c[1].toFixed(2)}" stroke="#fff7e6" stroke-width="0.35"/>`;
      }
      return t;
    };
    // what lies first, then today's buildings, then what stands, then the crowns
    const B = items.map(it => bau(it.typ, it.o)),
      frei = it => (it.o && it.o.f ? (LINIEN.has(it.typ) ? 'linie' : 'flaeche') : ''); // natur-ideen
    items.forEach((it, i) => {
      if (frei(it) ? frei(it) === 'flaeche' : B[i] && B[i].facts.flaeche && !B[i].facts.linie) s += draw(it, B[i]);
    });
    items.forEach((it, i) => {
      if (frei(it) ? frei(it) === 'linie' : B[i] && B[i].facts.linie) s += draw(it, B[i]);
    });
    for (const q of site.reserve || [])
      s += `<polygon points="${pts(q.foot)}" fill="none" stroke="#9b9b9b" stroke-width="0.18" stroke-dasharray="0.6 0.5"/>`;
    // (garten-umbau V21u: a painted one in its colour, a moved one – the site comes without it – at its new place, outlined)
    const um = (idee && idee.best && idee.best.umbau) || {},
      ton = k => {
        const f = um[k] && um[k].farbe ? GBKAT.FARBEN.find(c => c.id === um[k].farbe) : null;
        return f ? hex(f.hex) : '#a3a3a0';
      };
    for (const q of site.buildings || [])
      s += `<polygon points="${pts(q.foot)}" fill="${ton(q.key)}" stroke="#77777a" stroke-width="0.15"/>`;
    for (const v of (idee && idee.versetzt) || [])
      for (const P of v.foot || [])
        s += `<polygon points="${pts(P)}" fill="${ton(v.key)}" stroke="#d9822b" stroke-width="0.35"/>`;
    items.forEach((it, i) => {
      if (B[i] && !B[i].facts.flaeche && !frei(it)) s += draw(it, B[i]);
    });
    for (const t of site.trees || [])
      s += `<circle cx="${t[0]}" cy="${t[1]}" r="${t[2]}" fill="#5f8f4c" fill-opacity="0.38"/><circle cx="${t[0]}" cy="${t[1]}" r="0.3" fill="#4b6b3a"/>`;
    for (const t of site.young || [])
      s += `<circle cx="${t[0]}" cy="${t[1]}" r="0.7" fill="#6aa052" fill-opacity="0.6"/>`;
    if (db && idee)
      for (const q of idee.pflanzen || []) {
        const p = db.byId.get(q.id);
        if (!p) continue;
        const r = GPMODEL.sizeAt(p, 999, GPMODEL.seedOf(q)).w / 2,
          tree = GPMODEL.isTree(p);
        s += tree
          ? `<circle cx="${q.x}" cy="${q.y}" r="${r.toFixed(2)}" fill="#3f9440" fill-opacity="0.42" stroke="#2f7a34" stroke-width="0.12"/><circle cx="${q.x}" cy="${q.y}" r="0.28" fill="#2f6a2c"/>`
          : `<circle cx="${q.x}" cy="${q.y}" r="${Math.max(0.25, r).toFixed(2)}" fill="${p.schicht === 'strauch' ? '#58a84a' : '#8cc36a'}" fill-opacity="0.75"/>`;
      }
    if (o.namen && !quer) {
      const seen = new Set();
      items.forEach((it, i) => {
        if (
          !B[i] ||
          B[i].facts.flaeche ||
          (B[i].facts.klein && !['feuerstelle', 'badezuber', 'sitzplatz', 'kompost'].includes(it.typ)) ||
          seen.has(it.typ)
        )
          return;
        seen.add(it.typ);
        s += `<text transform="translate(${it.x} ${it.y}) scale(1,-1)" font-size="1.25" text-anchor="middle" font-family="sans-serif" fill="#1c1c1c" stroke="#ffffff" stroke-width="0.25" paint-order="stroke">${B[i].facts.name}</text>`;
      });
      for (const q of site.buildings || []) {
        if (seen.has('h:' + q.key)) continue;
        seen.add('h:' + q.key);
        const m = mitte(q.foot);
        s += `<text transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) scale(1,-1)" font-size="1.1" text-anchor="middle" font-family="sans-serif" fill="#3b3b3b">${q.name}</text>`;
      }
    }
    return s + '</g></svg>';
  }
  return {
    D,
    THEMEN: D.THEMEN,
    lies,
    raeume,
    berater,
    erzeuge,
    erzeugeLangsam,
    schwinge, // natur-ideen
    pruefe: (E, site, db, o) => (rahmen ? pruefe(E, site, db, o) : imRahmen(site, () => pruefe(E, site, db, o))), // (natur-ideen: site.nord)
    wert, // garten-umbau (V21u): how much garden an idea makes (weighing its variants)
    skizze: (idee, site, o) => {
      if (!rahmen) return skizze(idee, site, o);
      const s = site || (quelle && (quelle() || {}).site);
      return rahmen(() => skizze(idee, s, o));
    },
    set rahmen(f) {
      rahmen = typeof f === 'function' ? f : null;
    },
    bau,
    summe, // (what a thing costs)
    zufall,
    STUECK,
    ERLAUBT,
    set dinge(d) {
      dinge = d || null;
    },
    get dinge() {
      return dinge;
    },
    set neben(f) {
      neben = typeof f === 'function' ? f : null;
    },
    set quelle(f) {
      quelle = typeof f === 'function' ? f : null;
    },
    get quelle() {
      return quelle;
    },
    wunsch,
    kiFrage,
    pruefeAntwort,
    KI_SCHEMA,
    // the curated gardens: [{ thema | themen, seed, dichte }] – each one the generator's own result, looked at and found good
    get kuratiert() {
      return D.KURATIERT;
    },
    _: {
      welt,
      passt,
      passtFl,
      passtPfl,
      pflanz,
      wege,
      anschluss,
      rueckgrat,
      zugang,
      zumGang,
      leg,
      suche,
      setz,
      randWert,
      feld,
      weit,
      satz,
      zellen,
      polyZellen,
      summe,
      knapp,
      NAT, // natur-ideen
      ort,
      richt,
      kompass,
      sat,
      de,
      hash,
      raumFuer,
      stueckListe,
      bereinige,
      rechteck,
    },
  };
})();
