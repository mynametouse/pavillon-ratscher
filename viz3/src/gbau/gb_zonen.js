// ===================== feat/garten-zonen 1: where a thing fits – the adviser asked cell by cell (GBZONEN, pure) =====================
// Falko, 3.12.2026: „Platz-Finder: beim Setzen und Schieben färbt sich der Boden – grün passt, gelb Hinweis, rot nicht erlaubt (3 m zur
// Grenze, Bach, Bestand, Wege), gerechnet aus den Regeln des Beraters.“ This module knows no rule of its own: for every cell of the plot
// it puts the thing there and asks GBREGELN.check. What the adviser says about the thing wherever it stands (roof pitch, the stove, the
// permit) is no matter of the place and is left out – it is what the adviser says about the thing alone, without a site. Tips and praise
// do not count.
//   feld(spec, items, site, x, { st = 0.5, ohne }) → { x0, y0, st, nx, ny, lv, grund, gruende, bau, … }   the whole plot, complete
//       spec: { typ, o, az } (typ 'v:<id>' = a ready-made group of GBKAT.VORLAGEN) · items: the planned things [{ id, typ, x, y, az, o }]
//       site: GPLAN.site() · x: { plants } as for the adviser · ohne: id(s) of things left out of the others (the thing being moved)
//       lv[j * nx + i]: 0 outside, 1 fits, 2 hint, 3 not allowed – the thing's middle at (x0 + (i + ½) st, y0 + (j + ½) st), j runs north
//       grund[…]: index into gruende (short reasons in the adviser's words) · bau[…]: 1 where a building of today stands ·
//       innen[…]: 1 inside the boundary
//   auftrag(…same…) → { feld, fertig, schritt(ms) }   the same field step by step: coarse at once, the borders refined in slices
//   stufe(feld, x, y) → { lv, text }                   the field at a place
//   punkt(spec, items, site, x, px, py, { ohne }) → { lv, text, k, satz, alle, aussen }   the adviser's answer exactly at one place
//   bild(feld, { f, weich }) → { w, h, data }           the field as an RGBA picture, north up, soft edges, nothing over buildings of today
//                                                       (f pixels per cell, weich: how soft – 0 = hard, 1.5 = usual)
//   legende(feld) → [{ lv, n, text, gruende }]          what the picture shows · vergiss(): everything kept is let go
// How it stays fast (one answer of the adviser costs 40–120 µs on the real plot, which has 7 000 cells of half a metre):
//   · two layers. The site's layer (boundary, brook, buildings and trees of today, paths) depends only on the thing and its turn: kept
//     for the whole visit. The plan's layer (other planned things, planned plants) is asked without the site – cheap – and only where
//     another thing or plant is within reach. The field is the worse of the two. That the adviser's rules fall apart like this is an
//     assumption (true on 3.12.2026: no rule looks at the site and at another planned thing at once, but the 9 m of buildings at the
//     boundary – asked once per kind of place, see global); viz3/test/unit/garten_zonen.test.mjs compares with the adviser asked directly.
//   · a coarse grid first (every fourth cell), then cell by cell along every border between green, red and each kind of yellow, and
//     around every tree, path, building and planned thing (seeds) – a border once found is followed to its end, so it is exact to
//     the cell. Inside the red a cell takes the reason of the coarse cell beside it (punkt gives the exact one).
//   · the adviser is asked with the part of the site within reach of the cell (REACH): the buildings, trees and paths nearby and the
//     boundary cut to a window around it – its answer there is the same, it only has less to measure.
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBREGELN } from './gb_regeln.js';
export const GBZONEN = (() => {
  // beyond this distance between the outlines of two things the adviser has no rule (the widest on 3.12.2026: sparks of an open fire, 5 m)
  const REACH = 8;
  const GROB = 4;
  const LEER = Object.freeze({});
  const PASST = 'hier passt es';
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const norm = a => ((a % 360) + 360) % 360;
  // ---------------- the thing: built once per type and options ----------------
  const BAU = new Map();
  function bau(typ, o) {
    const full = GBKAT.opts(typ, o || {});
    if (!full) return null;
    const k = typ + '|' + JSON.stringify(full);
    let e = BAU.get(k);
    if (!e) {
      // (v26-haerte: more than a plan holds, or it is emptied in the middle of every round; what stands in the plan is built already)
      if (BAU.size > 1200) BAU.clear();
      const G = globalThis.GBAU,
        da = o && G && G.state && G.built ? G.state.items.find(q => q.o === o && q.typ === typ) : null,
        B = da ? G.built(da) : GBBAU.build(typ, o || {});
      if (!B) return null;
      // its reach from its own middle: walls, roof, the room before the door
      const f = B.foot,
        yd = f.hy + f.ver + (f.door ? 1.1 : 0);
      BAU.set(
        k,
        (e = { k, B, r: Math.hypot(Math.max(-f.roof[0], f.roof[1], f.hx), Math.max(-f.roof[2], f.roof[3], yd)) })
      );
    }
    return e;
  }
  // spec → the candidate: one thing, or the parts of a ready-made group around its middle
  // (lage: achse – the heading of the garden's own „up“: a thing's usual heading and the steps run from there)
  function kandidat(spec, dreh, achse = 0) {
    if (typeof spec === 'string') spec = { typ: spec };
    if (!spec || typeof spec.typ !== 'string') return null;
    const V = spec.typ.startsWith('v:') ? GBKAT.vorlage(spec.typ.slice(2)) : null,
      T = V ? null : GBKAT.typ(spec.typ);
    if (!V && !T) return null;
    let az = norm(Number.isFinite(spec.az) ? spec.az : (V ? V.az : T.def.veranda > 0 ? 0 : 270) + achse);
    if (dreh > 0) az = norm(Math.round((az - achse) / dreh) * dreh + achse);
    const teile = [];
    let R = 0,
      key = '';
    (V ? V.items : [[spec.typ, 0, 0, 0, spec.o || {}]]).forEach(([typ, lx, ly, daz, o], i) => {
      const e = bau(typ, o);
      if (!e) return;
      R = Math.max(R, Math.hypot(lx, ly) + e.r);
      teile.push({ id: -1 - i, typ, B: e.B, lx, ly, daz });
      key += e.k + '@' + lx + ',' + ly + ',' + daz + ';';
    });
    if (!teile.length) return null;
    return {
      key: key + az,
      az,
      teile,
      R,
      name: V ? V.name : teile[0].B.facts.name,
      // the adviser's items, moved from place to place (ids below zero: the adviser then speaks of a pair from the candidate's side)
      items: teile.map(t => ({ id: t.id, typ: t.typ, x: 0, y: 0, az: 0, B: t.B })),
    };
  }
  function setze(K, x, y) {
    const a = (K.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a);
    for (let i = 0; i < K.teile.length; i++) {
      const t = K.teile[i],
        it = K.items[i];
      it.x = x + t.lx * c - t.ly * s;
      it.y = y + t.lx * s + t.ly * c;
      it.az = norm(K.az + t.daz);
    }
  }
  // what the adviser says about the thing alone, without a site: no matter of the place
  const EIGEN = new Map();
  function eigen(K) {
    let A = EIGEN.get(K.key);
    if (!A) {
      if (EIGEN.size > 400) EIGEN.clear();
      setze(K, 0, 0);
      A = new Set(GBREGELN.check(K.items, null, LEER).map(w => w.id + '|' + w.k));
      EIGEN.set(K.key, A);
    }
    return A;
  }
  // ---------------- short reasons, in the adviser's words ----------------
  const KURZ = {
    'grenze-aussen': 'nicht ganz auf dem Grundstück',
    'dach-grenze': 'das Dach ragt über die Grenze',
    'grenze-3m': 'unter 3 m zur Grenze',
    'grenze-ok': 'an der Grenze – ohne Aufenthaltsraum zulässig',
    'grenze-offen': 'nah an der Grenze',
    'grenze-9m': 'mehr als 9 m Gebäude an der Grenze',
    'kompost-grenze': 'dicht an der Grenze',
    'feuer-grenze': 'Rauch zieht über die Grenze',
    'hecke-grenze': 'Grenzabstand der Hecke beachten',
    'hecke-grenze!': 'Hecke zu nah an der Grenze',
    bach: 'im Gewässerrandstreifen',
    'bach!': 'zu nah am Bach',
    'bach-teich': 'im Gewässerrandstreifen',
    'bach-beet': 'am Bach: nicht düngen',
    weg: 'auf dem Weg',
    'baum-in': 'Baum im Grundriss',
    'pflanze-in': 'Pflanze im Grundriss',
    krone: 'unter einer späteren Baumkrone',
    funken: 'Krone über dem Ofenrohr',
    'funken-bau': 'Funkenflug: zu nah an einem Bau',
    'funken-baum': 'Krone über dem Feuer',
    tuer: 'kein Platz vor der Tür',
    'beet-schatten': 'im Schatten eines Baums',
    'teich-laub': 'unter einem Baum',
  };
  // w: a remark of the adviser; namen: Map of building keys and item ids → names
  function kurz(w, namen) {
    if (typeof w.kurz === 'string' && w.kurz) return w.kurz;
    const k = String(w.k),
      m = /^(ueber|nah|feuer-nah)-(.+)$/.exec(k);
    if (m) {
      // a pair: the other one's name – the remark hangs on the candidate (its id is below zero) or on the other thing
      const other = (namen && namen.get(w.id < 0 ? m[2] : String(w.id))) || 'einem anderen Teil';
      return m[1] === 'ueber'
        ? 'überschneidet sich mit ' + other
        : m[1] === 'nah'
          ? 'unter 1 m neben ' + other
          : 'Funkenflug: zu nah an ' + other;
    }
    if (k === 'funken-bau' && w.id > 0 && namen && namen.get(String(w.id)))
      return 'Funkenflug: zu nah an ' + namen.get(String(w.id));
    const t = (w.lvl === 'warn' && KURZ[k + '!']) || KURZ[k];
    if (t) return t;
    // a remark this table does not know: the adviser's sentence without the name in front and without what follows the dash
    let s = String(w.text || k);
    const c = s.indexOf(': ');
    if (c > 0 && c < 40) s = s.slice(c + 2);
    return s
      .split(' – ')[0]
      .replace(/[.!]\s*$/, '')
      .slice(0, 60);
  }
  // ---------------- answers: the remarks that count become a class { lv, sig, w, text } ----------------
  function register() {
    return { list: [null, { lv: 1, sig: '', w: null, text: PASST, art: 1 }], map: new Map([['', 1]]), namen: null };
  }
  // W: the adviser's remarks; A, B0: sets of 'id|k' that do not count (the thing alone; the others without the thing)
  function klasse(R, W, A, B0) {
    let lv = 1,
      sig = '',
      worst = null;
    for (let i = 0; i < W.length; i++) {
      const w = W[i],
        l = w.lvl === 'warn' ? 3 : w.lvl === 'hint' ? 2 : 0;
      if (!l) continue;
      const key = w.id + '|' + w.k;
      if (A.has(key) || (B0 && B0.has(key))) continue;
      sig += key + ';';
      if (l > lv) {
        lv = l;
        worst = w;
      }
    }
    if (lv === 1) return 1;
    sig = lv + sig;
    let c = R.map.get(sig);
    if (!c) {
      c = R.list.length;
      // what the grid tells apart: green, red, and every kind of yellow (hints differ in what they ask for; red is red)
      R.list.push({ lv, sig, w: worst, text: kurz(worst, R.namen), art: lv === 3 ? 3 : 3 + c });
      R.map.set(sig, c);
    }
    return c;
  }
  // ---------------- the grid of a site: cells inside the boundary, cells on buildings of today, where to look closely ----------------
  const bbox = pts => {
    const r = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of pts) {
      if (p[0] < r[0]) r[0] = p[0];
      if (p[1] < r[1]) r[1] = p[1];
      if (p[0] > r[2]) r[2] = p[0];
      if (p[1] > r[3]) r[3] = p[1];
    }
    return r;
  };
  let GITTER = new WeakMap();
  function gitter(site, st) {
    let M = GITTER.get(site);
    if (!M) GITTER.set(site, (M = new Map()));
    let G = M.get(st);
    if (G) return G;
    const bd = site.boundary,
      bb = bbox(bd),
      // on multiples of the cell size, two cells of margin all around (the picture's soft edge ends inside it)
      x0 = (Math.floor(bb[0] / st) - 2) * st,
      y0 = (Math.floor(bb[1] / st) - 2) * st,
      nx = Math.ceil((bb[2] - x0) / st) + 2,
      ny = Math.ceil((bb[3] - y0) / st) + 2,
      ins = new Uint8Array(nx * ny),
      onB = new Uint8Array(nx * ny),
      fein = new Uint8Array(nx * ny),
      saat = [],
      bld = [],
      wege = [];
    let nIn = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        if (GBREGELN.inP([x0 + (i + 0.5) * st, y0 + (j + 0.5) * st], bd)) {
          ins[j * nx + i] = 1;
          nIn++;
        }
    const cell = (x, y) => {
      const i = Math.floor((x - x0) / st),
        j = Math.floor((y - y0) / st);
      return i >= 0 && j >= 0 && i < nx && j < ny ? j * nx + i : -1;
    };
    // a place to look at in any case: its cell – and for thin things (nah) the cells around it, a small thing can miss the one
    const seed = (x, y, nahe) => {
      const c = cell(x, y);
      if (c < 0) return;
      if (ins[c]) saat.push(c);
      if (!nahe) return;
      const i = c % nx,
        j = (c - i) / nx;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const q = (j + dj) * nx + i + di;
          if (i + di >= 0 && i + di < nx && j + dj >= 0 && j + dj < ny && ins[q]) fein[q] = 1;
        }
    };
    for (const b of site.buildings || []) {
      const f = b.foot;
      if (!Array.isArray(f) || f.length < 3) continue;
      const r = bbox(f);
      bld.push({ b, r });
      for (const p of f) seed(p[0], p[1], false);
      seed((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, false);
      for (let j = Math.max(0, Math.floor((r[1] - y0) / st)); j <= Math.min(ny - 1, Math.floor((r[3] - y0) / st)); j++)
        for (
          let i = Math.max(0, Math.floor((r[0] - x0) / st));
          i <= Math.min(nx - 1, Math.floor((r[2] - x0) / st));
          i++
        )
          if (GBREGELN.inP([x0 + (i + 0.5) * st, y0 + (j + 0.5) * st], f)) onB[j * nx + i] = 1;
    }
    for (const t of site.trees || []) seed(t[0], t[1], true);
    for (const p of site.paths || []) {
      const pts = p.pts || p;
      if (!Array.isArray(pts) || pts.length < 2 || !Array.isArray(pts[0])) continue;
      wege.push({ p, r: bbox(pts) });
      for (let i = 0; i + 1 < pts.length; i++) {
        const u = pts[i],
          v = pts[i + 1],
          n = Math.max(1, Math.ceil((2 * Math.hypot(v[0] - u[0], v[1] - u[1])) / st));
        for (let q = 0; q <= n; q++) seed(u[0] + ((v[0] - u[0]) * q) / n, u[1] + ((v[1] - u[1]) * q) / n, true);
      }
    }
    // … and every cell at the edge of the plot: a small thing crosses the boundary in a band thinner than a cell
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = j * nx + i;
        if (
          ins[q] &&
          !(i > 0 && ins[q - 1] && i < nx - 1 && ins[q + 1] && j > 0 && ins[q - nx] && j < ny - 1 && ins[q + nx])
        )
          fein[q] = 1;
      }
    const saatFein = saat.slice();
    for (let q = 0; q < fein.length; q++) if (fein[q]) saatFein.push(q);
    G = { x0, y0, st, nx, ny, ins, bau: onB, nIn, saat, saatFein, cell, bld, wege };
    M.set(st, G);
    return G;
  }
  // ---------------- the part of a site within reach of a window: what the adviser must measure there ----------------
  // a polygon cut to an axis-parallel window (Sutherland–Hodgman): inside the window it is the same polygon
  function schnitt(poly, x1, y1, x2, y2) {
    let P = poly;
    for (let e = 0; e < 4 && P.length; e++) {
      const Q = [],
        v = e < 2 ? 0 : 1,
        lim = e === 0 ? x1 : e === 1 ? x2 : e === 2 ? y1 : y2,
        inn = e % 2 ? p => p[v] <= lim : p => p[v] >= lim;
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length],
          ia = inn(a),
          ib = inn(b);
        if (ia) Q.push(a);
        if (ia !== ib) {
          const t = (lim - a[v]) / (b[v] - a[v]);
          Q.push(v ? [a[0] + (b[0] - a[0]) * t, lim] : [lim, a[1] + (b[1] - a[1]) * t]);
        }
      }
      P = Q;
    }
    return P;
  }
  const trifft = (r, x1, y1, x2, y2) => r[0] <= x2 && r[2] >= x1 && r[1] <= y2 && r[3] >= y1;
  function ausschnitt(site, G, x1, y1, x2, y2) {
    const bd = schnitt(site.boundary, x1, y1, x2, y2);
    return Object.assign({}, site, {
      boundary: bd.length >= 3 ? bd : site.boundary,
      buildings: G.bld.filter(e => trifft(e.r, x1, y1, x2, y2)).map(e => e.b),
      paths: G.wege.filter(e => trifft(e.r, x1, y1, x2, y2)).map(e => e.p),
      trees: (site.trees || []).filter(t => t[0] >= x1 && t[0] <= x2 && t[1] >= y1 && t[1] <= y2),
    });
  }
  // ---------------- the adaptive grid: coarse first, then exact along every border between two kinds of answer ----------------
  // wert(i, j) → class of the cell (≥ 1); art(class) → what must be told apart; saat: cells to look at in any case
  function raster(G, wert, art, saat, fertigCb) {
    const { nx, ny, ins } = G,
      n = nx * ny,
      kl = new Uint16Array(n),
      ex = new Uint8Array(n),
      inQ = new Uint8Array(n),
      Q = [],
      nbx = Math.ceil(nx / GROB),
      nby = Math.ceil(ny / GROB);
    let ph = 0,
      b = 0,
      qh = 0,
      cnt = 0;
    const exakt = i => {
      kl[i] = wert(i % nx, (i / nx) | 0);
      ex[i] = 1;
      cnt++;
    };
    // the neighbours of a cell just asked that still carry another guess
    function nach(i) {
      const x = i % nx,
        y = (i - x) / nx,
        r = art(kl[i]);
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= ny) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx,
            q = yy * nx + xx;
          if (xx < 0 || xx >= nx || q === i || !ins[q] || ex[q] || inQ[q] || !kl[q] || art(kl[q]) === r) continue;
          inQ[q] = 1;
          Q.push(q);
        }
      }
    }
    // one block of the coarse grid: the cell inside nearest to its middle answers for all of it
    function block(bi) {
      const i0 = (bi % nbx) * GROB,
        j0 = ((bi / nbx) | 0) * GROB,
        i1 = Math.min(nx, i0 + GROB),
        j1 = Math.min(ny, j0 + GROB),
        mi = i0 + GROB / 2 - 0.4,
        mj = j0 + GROB / 2 - 0.4;
      let best = -1,
        bd = Infinity;
      for (let j = j0; j < j1; j++)
        for (let i = i0; i < i1; i++) {
          const q = j * nx + i,
            d = (i - mi) * (i - mi) + (j - mj) * (j - mj);
          if (ins[q] && d < bd) {
            bd = d;
            best = q;
          }
        }
      if (best < 0) return false;
      exakt(best);
      const c = kl[best];
      for (let j = j0; j < j1; j++)
        for (let i = i0; i < i1; i++) {
          const q = j * nx + i;
          if (ins[q] && !ex[q]) kl[q] = c;
        }
      return true;
    }
    // until the time is up (bis); nurGrob: the coarse grid only. → true when done
    function schritt(bis, nurGrob) {
      let k = 0;
      if (ph === 0) {
        while (b < nbx * nby) {
          if (block(b++) && (++k & 7) === 0 && now() > bis) return false;
        }
        // every guessed cell beside another colour, and the seeds
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const q = j * nx + i;
            if (!ins[q] || ex[q]) continue;
            const r = art(kl[q]);
            let dif = false;
            for (let dy = -1; dy <= 1 && !dif; dy++)
              for (let dx = -1; dx <= 1 && !dif; dx++) {
                const xx = i + dx,
                  yy = j + dy,
                  p = yy * nx + xx;
                if (xx >= 0 && yy >= 0 && xx < nx && yy < ny && p !== q && ins[p] && art(kl[p]) !== r) dif = true;
              }
            if (dif) {
              inQ[q] = 1;
              Q.push(q);
            }
          }
        for (const q of saat || [])
          if (ins[q] && !inQ[q] && !ex[q]) {
            inQ[q] = 1;
            Q.push(q);
          }
        ph = 1;
      }
      if (nurGrob) return true;
      while (qh < Q.length) {
        const i = Q[qh++];
        if (ex[i]) continue;
        exakt(i);
        nach(i);
        if ((++k & 7) === 0 && now() > bis) return false;
      }
      ph = 2;
      Q.length = 0;
      if (fertigCb) fertigCb();
      return true;
    }
    return {
      kl,
      ex,
      schritt,
      get fertig() {
        return ph === 2;
      },
      get grob() {
        return ph > 0;
      },
      get n() {
        return cnt;
      },
    };
  }
  // ---------------- layer 1: the thing and the site ----------------
  let STAT = new WeakMap();
  function statisch(K, site, G, ganz) {
    let M = STAT.get(site);
    if (!M) STAT.set(site, (M = new Map()));
    const key = K.key + '|' + G.st + (ganz ? '|ganz' : '');
    let S = M.get(key);
    if (S) return S;
    if (M.size > 40) M.clear();
    const A = eigen(K),
      Rg = register(),
      rep = [0, -1],
      lok = new Map(),
      nbx = Math.ceil(G.nx / GROB),
      w = GROB * G.st,
      m = K.R + REACH;
    Rg.namen = new Map(
      (site.buildings || []).map(b => [String(b.key), b.key === 'pavillon' ? 'dem Pavillon' : b.name])
    );
    const wert = (i, j) => {
      const x = G.x0 + (i + 0.5) * G.st,
        y = G.y0 + (j + 0.5) * G.st,
        bi = ((i / GROB) | 0) + ((j / GROB) | 0) * nbx;
      // the site as far as it matters for this block of cells (ganz: the whole site, for the tests)
      let ls = ganz ? site : lok.get(bi);
      if (!ls) {
        const bx = G.x0 + ((i / GROB) | 0) * w,
          by = G.y0 + ((j / GROB) | 0) * w;
        lok.set(bi, (ls = ausschnitt(site, G, bx - m, by - m, bx + w + m, by + w + m)));
      }
      setze(K, x, y);
      const c = klasse(Rg, GBREGELN.check(K.items, ls, LEER), A, null);
      if (rep[c] === undefined || rep[c] < 0) rep[c] = j * G.nx + i;
      return c;
    };
    // seeds: a small thing can stand between the seeds on a path, beside a tree or at the plot's edge – for it the cells around them
    // too; the parts of a group stand beside its middle – their seeds are moved by as much
    const klein = t => Math.min(2 * t.B.foot.hx, 2 * t.B.foot.hy + t.B.foot.ver) < 2.2;
    let saat = klein(K.teile[0]) ? G.saatFein : G.saat;
    if (K.teile.length > 1) {
      const a = (K.az * Math.PI) / 180,
        mark = new Uint8Array(G.nx * G.ny);
      saat = [];
      for (const t of K.teile) {
        const di = Math.round((t.lx * Math.sin(a) - t.ly * Math.cos(a)) / G.st),
          dj = Math.round((t.lx * Math.cos(a) + t.ly * Math.sin(a)) / G.st);
        for (const q of klein(t) ? G.saatFein : G.saat) {
          const i = (q % G.nx) - di,
            j = ((q / G.nx) | 0) - dj,
            p = j * G.nx + i;
          if (i >= 0 && j >= 0 && i < G.nx && j < G.ny && G.ins[p] && !mark[p]) {
            mark[p] = 1;
            saat.push(p);
          }
        }
      }
    }
    // complete: the cut sites are not needed any more (they are the bulk of what a layer holds while it is worked out)
    S = {
      K,
      G,
      A,
      reg: Rg,
      rep,
      R: raster(
        G,
        wert,
        c => Rg.list[c].art,
        saat,
        () => lok.clear()
      ),
    };
    M.set(key, S);
    return S;
  }
  // ---------------- the plan: the other planned things and the planned plants ----------------
  let LAGE = null;
  function lage(items, x, ohne, site) {
    const out = ohne == null ? null : new Set([].concat(ohne)),
      list = (items || []).filter(it => it && !(out && out.has(it.id))),
      plants = ((x && x.plants) || []).filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y)),
      key = JSON.stringify([
        list.map(it => [it.id, it.typ, it.x, it.y, it.az, it.o || (it.B && it.B.o)]),
        plants.map(p => [p.x, p.y, p.r, p.tree ? 1 : 0, p.name]),
      ]);
    if (LAGE && LAGE.key === key && LAGE.site === site) return LAGE;
    const others = [];
    for (const it of list) {
      const e = it.B ? { B: it.B, r: 0 } : bau(it.typ, it.o);
      if (!e || !e.B) continue;
      const f = e.B.foot,
        r =
          e.r || Math.hypot(Math.max(-f.roof[0], f.roof[1], f.hx), Math.max(-f.roof[2], f.roof[3], f.hy + f.ver + 1.1));
      others.push({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B: e.B, r });
    }
    const L = { key, site, others, plants, dyn: new Map(), glob: new Map(), namen: new Map(), n: 0, ng: 0 };
    for (const b of (site && site.buildings) || [])
      L.namen.set(String(b.key), b.key === 'pavillon' ? 'dem Pavillon' : b.name);
    for (const o of others) L.namen.set(String(o.id), o.B.facts.name);
    // what the adviser says about the others without the thing: with the site (for the remarks on the whole plan), without (for pairs)
    const ad = others.map(o => ({ id: o.id, typ: o.typ, x: o.x, y: o.y, az: o.az, B: o.B }));
    L.ad = ad;
    L.B0n = new Set(GBREGELN.check(ad, null, { plants }).map(w => w.id + '|' + w.k));
    L.B0s = others.length ? new Set(GBREGELN.check(ad, site, { plants }).map(w => w.id + '|' + w.k)) : new Set();
    L.n += others.length ? 2 : 1;
    return (LAGE = L);
  }
  // what is within reach of a place: others and plants (lists reused from call to call)
  const NAH = [],
    NAHP = [];
  function nah(L, K, x, y) {
    NAH.length = K.items.length;
    NAHP.length = 0;
    for (let i = 0; i < K.items.length; i++) NAH[i] = K.items[i];
    for (let i = 0; i < L.others.length; i++) {
      const o = L.others[i],
        d = K.R + o.r + REACH,
        dx = o.x - x,
        dy = o.y - y;
      if (dx * dx + dy * dy <= d * d) NAH.push(L.ad[i]);
    }
    for (let i = 0; i < L.plants.length; i++) {
      const p = L.plants[i],
        d = K.R + (p.r > 0 ? p.r : 0) + REACH,
        dx = p.x - x,
        dy = p.y - y;
      if (dx * dx + dy * dy <= d * d) NAHP.push(p);
    }
    return NAH.length > K.items.length || NAHP.length > 0;
  }
  // ---------------- layer 2: the thing among the other planned things and plants (asked without the site) ----------------
  function dynamisch(K, L, G) {
    if (!L.others.length && !L.plants.length) return null;
    const key = K.key + '|' + G.st;
    let D = L.dyn.get(key);
    if (D) return D;
    const A = eigen(K),
      Rg = register(),
      X = { plants: NAHP },
      saat = [];
    Rg.namen = L.namen;
    const seed = (x, y) => {
      const c = G.cell(x, y);
      if (c >= 0) saat.push(c);
    };
    for (const o of L.others) {
      seed(o.x, o.y);
      for (const p of GBREGELN.corners(o, GBREGELN.wallRect(o.B))) seed(p[0], p[1]);
    }
    for (const p of L.plants) seed(p.x, p.y);
    const wert = (i, j) => {
      const x = G.x0 + (i + 0.5) * G.st,
        y = G.y0 + (j + 0.5) * G.st;
      if (!nah(L, K, x, y)) return 1;
      setze(K, x, y);
      L.n++;
      return klasse(Rg, GBREGELN.check(NAH, null, X), A, L.B0n);
    };
    D = { reg: Rg, R: raster(G, wert, c => Rg.list[c].art, saat) };
    L.dyn.set(key, D);
    return D;
  }
  // ---------------- remarks on the whole plan (9 m of buildings at the boundary): asked once per kind of place ----------------
  // sig: what the site says about the thing at (x, y) – the plan's remarks can depend on the place only through that
  function global(K, L, site, sig, x, y) {
    if (!L.others.length) return null;
    const key = K.key + '|' + sig;
    let g = L.glob.get(key);
    if (g !== undefined) return g;
    setze(K, x, y);
    const A = eigen(K),
      W = GBREGELN.check(K.items.concat(L.ad), site, { plants: L.plants });
    L.n++;
    L.ng++;
    g = null;
    for (const w of W) {
      const l = w.lvl === 'warn' ? 3 : w.lvl === 'hint' ? 2 : 0;
      if (!l || w.id != null || A.has('null|' + w.k) || L.B0s.has('null|' + w.k)) continue;
      if (!g || l > g.lv) g = { lv: l, w, text: kurz(w, L.namen) };
    }
    L.glob.set(key, g);
    return g;
  }
  // ---------------- the field ----------------
  function auftrag(spec, items, site, x, opt = {}) {
    const st = opt.st > 0 ? opt.st : 0.5,
      K = kandidat(spec, opt.dreh === undefined ? 15 : opt.dreh, (site && site.achse) || 0);
    if (!K || !site || !Array.isArray(site.boundary) || site.boundary.length < 3) return null;
    const G = gitter(site, st),
      S = statisch(K, site, G, !!opt.ganz),
      L = lage(items, x, opt.ohne, site),
      D = dynamisch(K, L, G),
      n = G.nx * G.ny,
      F = {
        x0: G.x0,
        y0: G.y0,
        st,
        nx: G.nx,
        ny: G.ny,
        lv: new Uint8Array(n),
        grund: new Uint8Array(n),
        gruende: [''],
        bau: G.bau,
        innen: G.ins,
        typ: spec && spec.typ ? spec.typ : String(spec),
        name: K.name,
        az: K.az,
        key: K.key + '|' + st + '|' + L.key,
        zellen: G.nIn,
        fertig: false,
        grob: false,
        n: 0,
        ms: 0,
      };
    const SL = S.reg.list,
      GL = [];
    // the plan's remarks per kind of place of the site's layer (not where it is red anyway): one question each – until the time is up
    function plan(bis) {
      if (!L.others.length) return true;
      for (let c = GL.length || 1; c < SL.length; c++) {
        const q = S.rep[c];
        GL[c] =
          SL[c].lv < 3 && q >= 0
            ? global(K, L, site, SL[c].sig, G.x0 + ((q % G.nx) + 0.5) * st, G.y0 + (((q / G.nx) | 0) + 0.5) * st)
            : null;
        if (now() > bis) return c + 1 >= SL.length;
      }
      return true;
    }
    function fuege() {
      const sk = S.R.kl,
        dk = D ? D.R.kl : null,
        DL = D ? D.reg.list : null,
        gi = new Map([['', 0]]);
      F.gruende = [''];
      const idx = t => {
        let v = gi.get(t);
        if (v === undefined) {
          v = F.gruende.length < 255 ? F.gruende.length : 0;
          if (v) F.gruende.push(t);
          gi.set(t, v);
        }
        return v;
      };
      for (let i = 0; i < n; i++) {
        const c = sk[i];
        if (!G.ins[i] || !c || (dk && !dk[i])) {
          F.lv[i] = 0;
          F.grund[i] = 0;
          continue;
        }
        let g = SL[c];
        if (dk && DL[dk[i]].lv > g.lv) g = DL[dk[i]];
        if (GL[c] && GL[c].lv > g.lv) g = GL[c];
        F.lv[i] = g.lv;
        F.grund[i] = g.lv > 1 ? idx(g.text) : 0;
      }
      F.n = S.R.n + L.n;
      F.fragen = { ort: S.R.n, plan: D ? D.R.n : 0, ganz: L.ng };
      F.grob = S.R.grob && (!D || D.R.grob);
    }
    // goes on for ms milliseconds (a little at least): the coarse picture of both layers first, then their borders, then the plan's
    // remarks. → true when the field is complete
    function schritt(ms = Infinity) {
      if (F.fertig) return true;
      const t0 = now(),
        bis = t0 + ms,
        done =
          (!D || D.R.schritt(bis, true)) &&
          S.R.schritt(bis, true) &&
          (!D || D.R.schritt(bis, false)) &&
          S.R.schritt(bis, false) &&
          plan(bis);
      fuege();
      F.fertig = !!done;
      F.ms += now() - t0;
      return F.fertig;
    }
    return {
      feld: F,
      schritt,
      get fertig() {
        return F.fertig;
      },
    };
  }
  const NICHTS = () => ({
    x0: 0,
    y0: 0,
    st: 0.5,
    nx: 0,
    ny: 0,
    lv: new Uint8Array(0),
    grund: new Uint8Array(0),
    gruende: [''],
    bau: new Uint8Array(0),
    innen: new Uint8Array(0),
    zellen: 0,
    fertig: true,
    grob: true,
    n: 0,
    ms: 0,
  });
  function feld(spec, items, site, x, opt) {
    const J = auftrag(spec, items, site, x, opt);
    if (!J) return NICHTS();
    while (!J.schritt(Infinity)) {
      /* complete in one go */
    }
    return J.feld;
  }
  function stufe(F, x, y) {
    if (!F || !F.nx) return { lv: 0, text: '' };
    const i = Math.floor((x - F.x0) / F.st),
      j = Math.floor((y - F.y0) / F.st);
    if (i < 0 || j < 0 || i >= F.nx || j >= F.ny) return { lv: 0, text: 'außerhalb des Grundstücks' };
    const q = j * F.nx + i,
      lv = F.lv[q];
    return { lv, text: lv === 0 ? 'außerhalb des Grundstücks' : lv === 1 ? PASST : F.gruende[F.grund[q]] || '' };
  }
  // ---------------- one place, exactly (the thing's own turn, no grid) ----------------
  function punkt(spec, items, site, x, px, py, opt = {}) {
    const K = kandidat(spec, 0, (site && site.achse) || 0);
    if (!K) return { lv: 0, text: '', k: '', satz: '', alle: [], aussen: false };
    const A = eigen(K),
      L = lage(items, x, opt.ohne, site),
      alle = [],
      take = (W, B0, onlyNull) => {
        for (const w of W) {
          const l = w.lvl === 'warn' ? 3 : w.lvl === 'hint' ? 2 : 0;
          if (!l || (onlyNull && w.id != null)) continue;
          const key = w.id + '|' + w.k;
          if (A.has(key) || (B0 && B0.has(key))) continue;
          alle.push({ lv: l, k: w.k, text: kurz(w, L.namen), satz: w.text });
        }
      };
    setze(K, px, py);
    const W1 = GBREGELN.check(K.items, site, LEER);
    take(W1, null, false);
    // the same signature as the field's classes (klasse): the level, then every remark that counts
    let sig = '',
      top = 1;
    for (const e of alle) top = Math.max(top, e.lv);
    if (top > 1) {
      for (const w of W1)
        if ((w.lvl === 'warn' || w.lvl === 'hint') && !A.has(w.id + '|' + w.k)) sig += w.id + '|' + w.k + ';';
      sig = top + sig;
    }
    if (nah(L, K, px, py)) take(GBREGELN.check(NAH, null, { plants: NAHP }), L.B0n, false);
    if (L.others.length && top < 3) {
      const g = global(K, L, site, sig, px, py);
      if (g) alle.push({ lv: g.lv, k: g.w.k, text: g.text, satz: g.w.text });
    }
    let best = null;
    for (const e of alle) if (!best || e.lv > best.lv) best = e;
    return {
      lv: best ? best.lv : 1,
      text: best ? best.text : PASST,
      k: best ? best.k : '',
      satz: best ? best.satz : '',
      alle,
      aussen: !!(site && site.boundary) && !GBREGELN.inP([px, py], site.boundary),
    };
  }
  // ---------------- the picture: one colour per answer, soft edges, north up ----------------
  // sRGB and opacity: green very light, red clearly seen (docs/plans/garten_gestalten/1-plan.jpg). Red is strongest along its border
  // towards green and yellow – there the eye needs it – and lighter deep inside, so that the garden stays readable where a thing is
  // not allowed on most of the plot (a summer house: about two thirds of it). [r, g, b, opacity, opacity deep inside]
  const FARBE = [null, [120, 214, 122, 0.2, 0.2], [248, 190, 52, 0.42, 0.42], [228, 58, 40, 0.66, 0.5]];
  function bild(F, o = {}) {
    const f = Math.max(1, Math.round(o.f || 2)),
      w = F.nx * f,
      h = F.ny * f,
      col = o.farbe || FARBE,
      pass = Math.max(0, Math.round((o.weich === undefined ? 1.5 : o.weich) * f)),
      a = new Float32Array(w * h * 4),
      b = new Float32Array(w * h * 4),
      // how deep a red cell lies inside the red: 0 at a cell beside green or yellow, up to TIEF
      TIEF = 4,
      tief = new Uint8Array(F.nx * F.ny).fill(TIEF);
    for (let r = 0; r < TIEF; r++)
      for (let j = 0; j < F.ny; j++)
        for (let i = 0; i < F.nx; i++) {
          const q = j * F.nx + i;
          if (F.lv[q] !== 3 || tief[q] < TIEF) continue;
          let near = false;
          for (let dj = -1; dj <= 1 && !near; dj++)
            for (let di = -1; di <= 1 && !near; di++) {
              const ii = i + di,
                jj = j + dj,
                p = jj * F.nx + ii;
              if (ii < 0 || jj < 0 || ii >= F.nx || jj >= F.ny) continue;
              near = r === 0 ? F.lv[p] === 1 || F.lv[p] === 2 : tief[p] === r - 1;
            }
          if (near) tief[q] = r;
        }
    for (let py = 0; py < h; py++) {
      const j = F.ny - 1 - ((py / f) | 0);
      for (let px = 0; px < w; px++) {
        const q = j * F.nx + ((px / f) | 0),
          c = F.bau && F.bau[q] ? null : col[F.lv[q]];
        if (!c) continue;
        const p = (py * w + px) * 4,
          al = c.length > 4 ? c[3] + ((c[4] - c[3]) * tief[q]) / TIEF : c[3];
        a[p] = c[0] * al;
        a[p + 1] = c[1] * al;
        a[p + 2] = c[2] * al;
        a[p + 3] = al;
      }
    }
    // blurred with premultiplied colour (no dark fringe towards the transparent outside): 1-2-1 along x, then along y, a few times
    const n4 = w * h * 4,
      w4 = w * 4;
    for (let r = 0; r < pass; r++) {
      for (let p = 0; p < n4; p++) {
        const x4 = p % w4;
        b[p] = ((x4 >= 4 ? a[p - 4] : a[p]) + 2 * a[p] + (x4 < w4 - 4 ? a[p + 4] : a[p])) * 0.25;
      }
      for (let p = 0; p < n4; p++)
        a[p] = ((p >= w4 ? b[p - w4] : b[p]) + 2 * b[p] + (p < n4 - w4 ? b[p + w4] : b[p])) * 0.25;
    }
    const data = new Uint8ClampedArray(w * h * 4);
    for (let p = 0; p < data.length; p += 4) {
      const al = a[p + 3];
      if (al < 0.002) continue;
      data[p] = a[p] / al;
      data[p + 1] = a[p + 1] / al;
      data[p + 2] = a[p + 2] / al;
      data[p + 3] = al * 255;
    }
    return { w, h, f, data };
  }
  // what the picture shows: cells per answer; one reason alone is named instead of the general word
  function legende(F) {
    const n = [0, 0, 0, 0],
      by = [null, null, new Map(), new Map()];
    for (let i = 0; i < F.lv.length; i++) {
      const l = F.lv[i];
      if (!l || (F.bau && F.bau[i])) continue;
      n[l]++;
      if (l > 1) by[l].set(F.grund[i], (by[l].get(F.grund[i]) || 0) + 1);
    }
    const out = [];
    if (n[1]) out.push({ lv: 1, n: n[1], text: PASST, gruende: [] });
    for (const l of [2, 3]) {
      if (!n[l]) continue;
      const g = [...by[l]].sort((p, q) => q[1] - p[1]).map(([i, c]) => ({ text: F.gruende[i] || '', n: c }));
      out.push({
        lv: l,
        n: n[l],
        text: g.length === 1 && g[0].text ? g[0].text : l === 2 ? 'Hinweis' : 'nicht erlaubt',
        gruende: g,
      });
    }
    return out;
  }
  // everything kept is let go: the fields of every thing and turn, the constructions (the mode ends)
  function vergiss() {
    BAU.clear();
    EIGEN.clear();
    LAGE = null;
    STAT = new WeakMap();
    GITTER = new WeakMap();
  }
  return { feld, auftrag, stufe, punkt, bild, legende, kurz, kandidat, vergiss, FARBE, REACH };
})();
