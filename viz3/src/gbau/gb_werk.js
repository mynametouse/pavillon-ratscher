// ===================== echt-bauen werkplan: how a planned building comes into being, grip by grip (GBWERK, pure) =====================
// Falko, 22.12.2026: „… Stück für Stück nach Bauphase zeigen … auch zeigen, wie die Spielfigur oder Helfer samt Material und Vorbereitung
// das ganze Stück für Stück gut dokumentiert umsetzen.“ gbau/gb_bau.js describes a finished building part by part; this module takes those
// very parts, cuts the surfaces into the boards, sheets and rows they are made of, adds what stands only for a while (pegs and strings,
// props, formwork) and puts them in the order a carpenter builds in – a WERKPLAN (docs/plans/auftraege/echt-bauen.md, docs/features/
// garten-werkplan.md): components with size, weight and store, steps with grips, tools, material, helpers and words (gb_werk_texte.js).
//   GBWERK.planVon(B)      B = GBBAU.build(typ, o) → WERKPLAN | null (areas, hedges, fences, a thing on its own: null). A building with
//                          its own plan (B.werk, a function) gives that one.
//   GBWERK.plan(typ, o)    the same from type and options
//   GBWERK.pruefe(B, plan) the laws of a plan → [] or what is wrong with it, as sentences (for every type and every plan of others too)
//   GBWERK.lage(s)         where the frame of a step lies that is put together lying → { um: [x, y, z], achse: [x, y, z], winkel } | null
// Laws: every part that stays is set once, every helper is set and taken away again, what carries stands first, the set parts are the
// building, two people carry what is heavier than 25 kg or longer than 3 m; no more than about 350 parts (then wider packages of boards).
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBLISTE } from './gb_liste.js';
import { GBBDAT } from './gb_budget_daten.js'; // natur-budget
import { GBINNENRAUM } from './gb_innen_raum.js'; // natur-innen
import { GBAUFBAU } from './gb_aufbau.js';
import { GBWTEXT } from './gb_werk_texte.js';
import { GBWKLEIN } from './gb_werk_klein.js';
import { GBLASTBAU } from './gb_last_bau.js'; // natur-last
import { GBWHAUS } from './gb_haus_werk.js'; // natur-haeuser
import { GBWWERK } from './gb_werk_werkbau.js'; // v25-werkstatt
import { GGDATEN } from '../gg/gg_dinge_daten.js';
import { GBTRUPP } from './gb_trupp.js'; // v25-praxis
import { GBPROJ } from './gb_projekte.js'; // v25-praxis
export const GBWERK = (() => {
  const TX = GBWTEXT.T,
    { cm: tcm, de, zahl, und } = GBWTEXT;
  const MAX = 350, // set parts per building; more: wider packages of boards
    F = GBBAU.F, // frame timber of the walls, their cladding, their thickness
    CL = GBBAU.CL,
    DICK = GBBAU.T;
  const r1 = v => Math.round(v * 10) / 10,
    r3 = v => Math.round(v * 1000) / 1000 || 0,
    INF = Infinity;
  // ---------------------------------------------------------------- geometry ----------------------------------------------------------------
  const inhalt = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(s) / 2;
  };
  // a convex polygon between two limits of one coordinate (i: 0 across, 1 up)
  function klipp(poly, i, lo, hi) {
    let P = poly;
    for (const [g, s] of [
      [lo, 1],
      [hi, -1],
    ]) {
      if (!Number.isFinite(g)) continue;
      const out = [];
      for (let k = 0; k < P.length; k++) {
        const a = P[k],
          b = P[(k + 1) % P.length],
          da = s * (a[i] - g),
          db = s * (b[i] - g);
        if (da >= 0) out.push(a);
        if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
          const t = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      P = out;
      if (P.length < 3) return null;
    }
    return inhalt(P) > 1e-7 ? P : null;
  }
  // the slab of a part between two limits along a world axis; round parts go as a whole, by their middle
  function scheibe(p, ax, lo, hi) {
    if (p.t === 'box') {
      const i = { x: 0, y: 2, z: 4 }[ax],
        a = p.a.slice();
      a[i] = Math.max(a[i], lo);
      a[i + 1] = Math.min(a[i + 1], hi);
      return a[i + 1] - a[i] > 1e-4 ? Object.assign({}, p, { a }) : null;
    }
    if (p.t === 'prism') {
      if (ax === p.ax) {
        const a0 = Math.max(p.a0, lo),
          a1 = Math.min(p.a1, hi);
        return a1 - a0 > 1e-4 ? Object.assign({}, p, { a0, a1 }) : null;
      }
      const poly = klipp(p.poly, ax === 'z' ? 1 : 0, lo, hi);
      return poly ? Object.assign({}, p, { poly }) : null;
    }
    const c = mitte(huelle(p))['xyz'.indexOf(ax)];
    return c >= lo && c < hi ? p : null;
  }
  // parts cut at the limits G (inner limits, rising): the pieces of every strip, bottom/left first
  function bahnen(P, ax, G) {
    const L = [-INF, ...G, INF],
      out = [];
    for (let i = 0; i + 1 < L.length; i++) {
      const q = P.map(p => scheibe(p, ax, L[i], L[i + 1])).filter(Boolean);
      if (q.length) out.push(q);
    }
    return out;
  }
  // inner limits of equal strips about b wide from lo to hi
  function raster(lo, hi, b) {
    const n = Math.max(1, Math.round((hi - lo) / b)),
      out = [];
    for (let i = 1; i < n; i++) out.push(lo + ((hi - lo) * i) / n);
    return out;
  }
  // how many strips about b wide there really are, whatever the packages
  const anzahl = (lo, hi, b) => Math.max(1, Math.round((hi - lo) / b));
  const strecke = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const vol = p => {
    if (p.t === 'netz') return p.vol || 0; // natur-hirnholz: a piece of a trunk brings its volume along
    if (p.t === 'box') return (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]) * (p.a[5] - p.a[4]);
    if (p.t === 'prism') return inhalt(p.poly) * (p.a1 - p.a0);
    if (p.t === 'stab') return p.q[0] * p.q[1] * strecke(p.von, p.bis);
    if (p.t === 'pipe') {
      const q = p.r2 != null ? p.r2 : p.r;
      return ((Math.PI * (p.r * p.r + p.r * q + q * q)) / 3) * p.len * (p.half ? 0.5 : 1);
    }
    if (p.t === 'ball') return (4 / 3) * Math.PI * p.r ** 3 * (p.sz || 1);
    return 0;
  };
  // the corners of a part (a round one: the corners of the box round it)
  function ecken(p) {
    if (p.t === 'prism')
      return p.poly.flatMap(([b, z]) => [p.a0, p.a1].map(a => (p.ax === 'x' ? [a, b, z] : [b, a, z])));
    if (p.t === 'stab') {
      const l = strecke(p.von, p.bis) || 1,
        d = p.bis.map((v, i) => (v - p.von[i]) / l),
        up = p.n || (Math.abs(d[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]),
        kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      let s = kreuz(d, up);
      const sl = Math.hypot(...s) || 1;
      s = s.map(v => v / sl);
      const h = kreuz(s, d);
      return [p.von, p.bis].flatMap(e =>
        [-1, 1].flatMap(i => [-1, 1].map(j => e.map((v, k) => v + (i * s[k] * p.q[0]) / 2 + (j * h[k] * p.q[1]) / 2)))
      );
    }
    let h;
    if (p.t === 'box' || p.t === 'huelle' || p.t === 'stein' || (p.t === 'netz' && p.a))
      h = p.a; // (echt-bauen gelaende: a stone brings its box along)
    else if (p.t === 'pipe') {
      const R = Math.max(p.r, p.r2 || 0),
        d = 'xyz'.split('').map(a => (a === p.ax ? p.len / 2 : R));
      h = [0, 1, 2].flatMap(i => [p.c[i] - d[i], p.c[i] + d[i]]);
    } else if (p.t === 'ball') {
      const s = p.sz || 1;
      h = [p.c[0] - p.r, p.c[0] + p.r, p.c[1] - p.r, p.c[1] + p.r, p.c[2] - p.r * s, p.c[2] + p.r * s];
    } else if (p.t === 'pflanze') {
      const l = 0.35 * (p.h || 1);
      h = [p.c[0] - 0.12, p.c[0] + 0.12, p.c[1] - 0.12, p.c[1] + 0.12, p.c[2], p.c[2] + l];
    } else if (p.t === 'plane') h = [...p.a, p.z || 0, (p.z || 0) + 0.005];
    else h = [0, 0, 0, 0, 0, 0];
    return [0, 1].flatMap(i => [2, 3].flatMap(j => [4, 5].map(k => [h[i], h[j], h[k]])));
  }
  // the box round parts: [x0, x1, y0, y1, z0, z1]
  function huelleVon(L) {
    const h = [INF, -INF, INF, -INF, INF, -INF];
    for (const p of L)
      for (const e of ecken(p))
        for (let i = 0; i < 3; i++) {
          if (e[i] < h[2 * i]) h[2 * i] = e[i];
          if (e[i] > h[2 * i + 1]) h[2 * i + 1] = e[i];
        }
    return h;
  }
  const huelle = p => huelleVon([p]);
  const mitte = h => [(h[0] + h[1]) / 2, (h[2] + h[3]) / 2, (h[4] + h[5]) / 2];
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // a part's two ends along its longest direction (a rafter: the middles of its plumb cuts), its length
  function enden(p) {
    if (p.t === 'stab') return { a: p.von, b: p.bis, l: strecke(p.von, p.bis) };
    if (p.t === 'prism') {
      const h = huelle(p),
        L = p.a1 - p.a0,
        b = p.poly.map(q => q[0]),
        z = p.poly.map(q => q[1]),
        db = Math.max(...b) - Math.min(...b),
        dz = Math.max(...z) - Math.min(...z),
        pt = (a, q, zz) => (p.ax === 'x' ? [a, q, zz] : [q, a, zz]);
      if (L >= Math.hypot(db, dz)) {
        const c = mitte(h),
          q = p.ax === 'x' ? c[1] : c[0];
        return { a: pt(p.a0, q, c[2]), b: pt(p.a1, q, c[2]), l: L };
      }
      const i = db >= dz * 0.6 ? 0 : 1,
        lo = Math.min(...(i ? z : b)),
        hi = Math.max(...(i ? z : b)),
        am = w => {
          const V = p.poly.filter(v => Math.abs(v[i] - w) < 2e-3);
          return [V.reduce((s, v) => s + v[0], 0) / V.length, V.reduce((s, v) => s + v[1], 0) / V.length];
        },
        u = am(lo),
        v = am(hi),
        ma = (p.a0 + p.a1) / 2;
      return { a: pt(ma, u[0], u[1]), b: pt(ma, v[0], v[1]), l: Math.hypot(v[0] - u[0], v[1] - u[1]) };
    }
    const h = huelle(p),
      c = mitte(h),
      d = [h[1] - h[0], h[3] - h[2], h[5] - h[4]],
      i = d.indexOf(Math.max(...d)),
      a = c.slice(),
      b = c.slice();
    a[i] = h[2 * i];
    b[i] = h[2 * i + 1];
    return { a, b, l: d[i] };
  }
  // the longest piece of a component
  const laengstes = P => {
    let best = null;
    for (const p of P) {
      if (p.t === 'pflanze') continue;
      const e = enden(p);
      if (!best || e.l > best.l) best = e;
    }
    return best || { a: [0, 0, 0], b: [0, 0, 0], l: 0 };
  };
  // how far apart two convex parts are (0: they touch or cut into each other) – Gilbert, Johnson, Keerthi on their corners
  function abstand(p, q) {
    const A = ecken(p),
      B = ecken(q),
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      weit = (P, d) => {
        let k = P[0],
          v = dot(P[0], d);
        for (const e of P) {
          const w = dot(e, d);
          if (w > v) {
            v = w;
            k = e;
          }
        }
        return k;
      },
      stuetz = d => sub(weit(A, d), weit(B, [-d[0], -d[1], -d[2]]));
    let S = [stuetz([1, 0, 0])],
      v = S[0];
    // the point of the simplex S nearest to the origin; S shrinks to the corners it needs
    const nah = () => {
      let best = null,
        ps = null;
      const n = S.length;
      for (let m = 1; m < 1 << n; m++) {
        const I = S.filter((_, i) => m & (1 << i));
        // barycentric coordinates of the affine hull's point nearest to 0
        const o = I[0],
          E = I.slice(1).map(e => sub(e, o)),
          k = E.length;
        let t = [];
        if (k) {
          const M = E.map(a => [...E.map(b => dot(a, b)), -dot(a, o)]);
          let ok = true;
          for (let i = 0; i < k && ok; i++) {
            let piv = i;
            for (let r = i + 1; r < k; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
            if (Math.abs(M[piv][i]) < 1e-14) ok = false;
            else {
              [M[i], M[piv]] = [M[piv], M[i]];
              for (let r = 0; r < k; r++) {
                if (r === i) continue;
                const f = M[r][i] / M[i][i];
                for (let c = i; c <= k; c++) M[r][c] -= f * M[i][c];
              }
            }
          }
          if (!ok) continue;
          t = M.map((r, i) => r[k] / r[i]);
          if (t.some(x => x < -1e-9) || t.reduce((s, x) => s + x, 0) > 1 + 1e-9) continue;
        }
        const pt = o.map((x, c) => x + E.reduce((s, e, i) => s + e[c] * t[i], 0)),
          d = dot(pt, pt);
        if (!best || d < best.d - 1e-15) {
          best = { d, pt };
          ps = I;
        }
      }
      S = ps;
      return best.pt;
    };
    for (let it = 0; it < 40; it++) {
      const d2 = dot(v, v);
      if (d2 < 1e-12) return 0;
      const w = stuetz([-v[0], -v[1], -v[2]]);
      if (d2 - dot(v, w) < 1e-9 * Math.max(1, d2) || S.some(e => Math.hypot(...sub(e, w)) < 1e-9)) return Math.sqrt(d2);
      S.push(w);
      v = nah();
      if (S.length === 4) return 0;
    }
    return Math.hypot(...v);
  }
  // … of two components, looked up through their boxes first; bis: farther than this does not matter
  const fern = (a, b) => Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3], a[4] - b[5], b[4] - a[5]);
  // ---------------------------------------------------------------- size, weight, store ----------------------------------------------------------------
  // kg per m³ (assumed). Glass is drawn 8 mm thick: 4 mm in the walls, 8 mm (2 × 4) on the roof; hollow things by their outline
  const DICHTE = {
    holz: 470,
    trim: 480,
    trimw: 480,
    boden: 590,
    moebel: 590,
    schal: 450,
    fassV: 480,
    fassH: 480,
    liner: 430,
    beton: 2300,
    platte: 2500,
    klinker: 1900,
    ofenstein: 2900,
    glas: 1250,
    dach_glas: 2500,
    kies: 1700,
    sand: 1600,
    erde: 1300,
    asche: 500,
    stamm: 650,
    eichenrinde: 650, // v25-blick
    scheit: 420,
    scheitend: 0,
    stroh: 120,
    ton: 500,
    stahl: 7850,
    zink: 7100,
    ofen: 480,
    stab: 600,
    wasser: 1000,
    tank: 45,
    tonne: 40,
    sack: 60,
    stoff: 60,
  };
  const LAGER = {
    holz: 'holz',
    beton: 'stein',
    platte: 'stein',
    klinker: 'stein',
    ofenstein: 'stein',
    glas: 'glas',
    dach_glas: 'glas',
    kies: 'schuett',
    sand: 'schuett',
    erde: 'schuett',
    zink: 'blech',
    stahl: 'blech',
    dach_blech: 'blech',
    dach_well: 'blech',
    dach_schindel: 'platten',
    dach_pappe: 'platten',
    dach_gruen: 'platten',
    dach_ziegel: 'stein',
    ofen: 'klein',
    scheit: 'holz',
    scheitend: 'holz',
    stamm: 'holz',
    eichenrinde: 'holz', // v25-blick
    tonne: 'klein',
    tank: 'klein',
    pflanze: 'klein',
    stoff: 'klein',
    ton: 'klein',
    sack: 'klein',
  };
  const deckKg = deck => (GBKAT.DECKUNG.find(e => e.id === deck) || { kg: 10 }).kg;
  // the longest edge of a cross-section – for a sheet lying on a slope: its length up the slope
  const kante = poly => {
    let l = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      l = Math.max(l, Math.hypot(a[0] - b[0], a[1] - b[1]));
    }
    return l;
  };
  function gewicht(P) {
    let s = 0;
    for (const p of P) {
      if (p.kg != null)
        s += p.kg; // v25-maschinen: a piece that knows its weight
      else if (p.m.startsWith('dach_') && p.m !== 'dach_glas')
        s += p.t === 'prism' ? kante(p.poly) * (p.a1 - p.a0) * deckKg(p.m.slice(5)) : vol(p) * 250;
      else if (p.t === 'pflanze') s += 0.4;
      else s += vol(p) * (DICHTE[p.m] != null ? DICHTE[p.m] : 400);
    }
    return s;
  }
  // [b, h, l] in cm of a component's biggest piece: the cross-section small before large, the length last
  function massVon(P) {
    let best = null,
      v = -1;
    for (const p of P)
      if (vol(p) > v) {
        v = vol(p);
        best = p;
      }
    if (!best) return null;
    let d;
    if (best.t === 'prism') {
      const k = kante(best.poly);
      d = [best.a1 - best.a0, k, inhalt(best.poly) / k];
    } else if (best.t === 'stab') d = [...best.q, strecke(best.von, best.bis)];
    else {
      const h = huelle(best);
      d = [h[1] - h[0], h[3] - h[2], h[5] - h[4]];
    }
    return d.sort((a, b) => a - b).map(q => (q < 0.1 ? r1(q * 100) : Math.round(q * 100)));
  }
  // ---------------------------------------------------------------- grips ----------------------------------------------------------------
  const DAUER = {
    holen: 3,
    tragen: 4,
    setzen: 4,
    halten: 5,
    schrauben: 4,
    haemmern: 4,
    saegen: 6,
    bohren: 4,
    messen: 5,
    wasserwaage: 5,
    graben: 6,
    schaufeln: 5,
    stampfen: 6,
    mischen: 7,
    giessen: 6,
    streichen: 6,
    abziehen: 6,
    legen: 4,
    klopfen: 3,
    schneiden: 5,
    schauen: 3,
  };
  const ein = n => {
    const l = Math.hypot(n[0], n[1]) || 1;
    return [r3(n[0] / l), r3(n[1] / l)];
  };
  // x: { teil, mit, an2, n2 (where the second one holds and stands), dauer, schnell (a repeated grip), ort ('saege' | 'misch') }
  function griff(wer, art, an, n, x = {}) {
    const g = {
      wer,
      art,
      an: an.map(r3),
      n: ein(n),
      teil: x.teil || null,
      mit: x.mit == null ? null : x.mit,
      dauer: x.dauer || DAUER[art],
      zeit: 0,
    };
    if (g.mit != null) {
      g.an2 = (x.an2 || an).map(r3);
      g.n2 = x.n2 ? ein(x.n2) : g.n;
    }
    if (x.schnell) g.schnell = true;
    if (x.ort) g.ort = x.ort;
    return g;
  }
  // the film of a step: what one call of mal() gets happens at the same time
  function film() {
    let t = 0;
    const X = {
      g: [],
      mal(...L) {
        const A = L.flat(3).filter(Boolean);
        for (const q of A) {
          q.zeit = t;
          X.g.push(q);
        }
        if (A.length) t++;
        return X;
      },
    };
    return X;
  }
  // ---------------------------------------------------------------- the workshop: takes the building's parts, makes components and steps ----------------------------------------------------------------
  // stufe: how wide the packages are (0: every board for itself)
  function werkstatt(B, stufe) {
    const frei = new Set();
    B.parts.forEach((p, i) => {
      if (p.ph > 0) frei.add(i);
    });
    const namen = new Map(GBAUFBAU.phasenVon(B).map(p => [p.ph, p.name]));
    namen.set(0, 'Vorbereiten').set(9, 'Fertigstellen');
    if (!namen.has(8)) namen.set(8, 'Einrichtung'); // only loose furniture in it
    const W = {
      B,
      o: B.o,
      T0: GBKAT.typ(B.typ),
      stufe,
      paket: [1, 1, 2, 3, 4, 6][stufe], // boards of a wall in one package
      leisten: [1, 3, 4, 6, 8, 12][stufe], // battens
      breit: [1, 1, 1, 1.5, 2, 2.5][stufe], // floor and roof boards that much wider
      teile: [],
      schritte: [],
      annahmen: [],
      by: new Map(),
      hilf: new Map(), // helpers standing now: id → their group
      frei,
      platz: null,
    };
    const passt = (p, bt, bg) =>
      p.bt === bt && (bg == null || (Array.isArray(bg) ? bg.includes(p.bg || '') : (p.bg || '') === String(bg)));
    W.sieh = (bt, bg) => B.parts.filter(p => p.ph > 0 && passt(p, bt, bg));
    W.nimm = (bt, bg, f) => {
      const out = [];
      for (const i of [...frei]) {
        const p = B.parts[i];
        if (!passt(p, bt, bg) || (f && !f(p))) continue;
        frei.delete(i);
        out.push(Object.assign({}, p, { von_: i }));
      }
      return out;
    };
    // a component: its pieces, size, weight (kg given or reckoned), where it is stored. x: { kg, mass, lager, m, hilf: group, tuer }
    W.teil = (id, name, p, x = {}) => {
      let k = id,
        n = 2;
      while (W.by.has(k)) k = id + '-' + n++;
      const m0 = x.m || (p.length ? p.reduce((a, b) => (vol(b) > vol(a) ? b : a)).m : 'holz'),
        kg = x.kg != null ? x.kg : gewicht(p),
        t = {
          id: k,
          name,
          p,
          m: m0,
          mass: x.mass !== undefined ? x.mass : massVon(p),
          kg: kg >= 10 ? Math.round(kg) : Math.max(0.1, r1(kg)),
          lager: x.lager || (p[0] && p[0].mw ? 'klein' : LAGER[m0]) || 'bretter',
        };
      if (x.hilf) {
        t.hilf = true;
        for (const q of p) q.ph = 0;
        W.hilf.set(k, x.hilf);
      }
      if (x.tuer) t.tuer = x.tuer;
      if (x.tief) t.tief = x.tief;
      W.teile.push(t);
      W.by.set(k, t);
      return t;
    };
    // the helpers of these groups that still stand, to be taken away
    W.weg = (...g) => {
      const out = [];
      for (const [k, v] of [...W.hilf])
        if (g.includes(v)) {
          out.push(k);
          W.hilf.delete(k);
        }
      return out;
    };
    // people for a step: Falko and the helpers taking turns; every third step a helper leads
    let nr = 0;
    W.leute = n => {
      const k = nr++,
        H = [0, 1, 2].map(i => 1 + ((i + k) % 3)),
        L = [0, ...H].slice(0, n);
      return n > 1 && k % 3 === 2 ? [L[1], L[0], ...L.slice(2)] : L;
    };
    // x: { setzt: [components], nimmt: [ids], danach: [ids] that go with the next step, film, minuten, warten, dinge, richtet,
    //      liegt: the frame's turn while it lies, hin: [x, y] the side one works from }
    let spaeter = [];
    W.schritt = (id, ph, text, x) => {
      // A frame put together on the ground: the grips are given where the parts will stand in the end (as in every other step) and, in
      // `liegend`, where they are while it lies
      if (x.liegt) {
        const zurueck = Object.assign({}, x.liegt, { grad: -x.liegt.grad });
        for (const g of x.film.g) {
          if (g.ort) continue;
          g.liegend = { an: g.an, n: g.n };
          g.an = dreh(g.an, zurueck).map(r3);
          g.n = ein(x.hin);
          if (g.an2) {
            Object.assign(g.liegend, { an2: g.an2, n2: g.n2 });
            g.an2 = dreh(g.an2, zurueck).map(r3);
            g.n2 = g.n;
          }
        }
      }
      const team = new Set();
      for (const g of x.film.g) {
        team.add(g.wer);
        if (g.mit != null) team.add(g.mit);
      }
      const s = {
        id,
        nr: W.schritte.length + 1,
        ph,
        phase: namen.get(ph) || 'Weiteres',
        titel: text.titel,
        was: text.was,
        achten: text.achten,
        fehler: text.fehler,
        sicher: text.sicher || '',
        werkzeug: text.werkzeug,
        material: text.material || [],
        leute: Math.max(1, team.size),
        minuten: Math.max(5, Math.round(x.minuten / 5) * 5),
        warten: x.warten || 0,
        setzt: (x.setzt || []).map(t => t.id || t),
        nimmt: [...spaeter, ...(x.nimmt || [])],
        griffe: x.film.g,
      };
      spaeter = x.danach || [];
      for (const k of ['liegt', 'richtet', 'dinge']) if (x[k]) s[k] = x[k];
      W.schritte.push(s);
      return s;
    };
    W.annahme = (text, art = 'angenommen') => {
      if (!W.annahmen.some(a => a.text === text)) W.annahmen.push({ text, art });
    };
    W.phase = ph => namen.get(ph) || '';
    return W;
  }
  // ---------------------------------------------------------------- patterns of grips ----------------------------------------------------------------
  const schwer = t => t.kg > 25 || laengstes(t.p).l > 3;
  // where two people take hold of a component: at its quarter points when it lies, at hand height when it stands
  function halt(t) {
    const { a, b, l } = laengstes(t.p);
    if (Math.abs(b[2] - a[2]) > 0.75 * l) {
      const u = a[2] < b[2] ? a : b,
        o = a[2] < b[2] ? b : a,
        q = lerp(u, o, Math.min(0.6, 1.15 / Math.max(l, 0.1)));
      return [q, q];
    }
    return l < 1.3 ? [lerp(a, b, 0.5), lerp(a, b, 0.5)] : [lerp(a, b, 0.22), lerp(a, b, 0.78)];
  }
  // both ends of a component (for screws, nails), a hand's breadth in
  function stoss(t) {
    const { a, b, l } = laengstes(t.p),
      k = Math.min(0.5, 0.06 / Math.max(l, 0.06));
    return [lerp(a, b, k), lerp(a, b, 1 - k)];
  }
  // n for the second one: at a component held by its two ends each stands at his own
  const gegen = (n, t) => {
    const [a, b] = stoss(t),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.3) return n;
    const q = ein(n),
      c = (q[0] * (b[0] - a[0]) + q[1] * (b[1] - a[1])) / l;
    return Math.abs(c) > 0.7 ? [-q[0], -q[1]] : q;
  };
  // fetch, carry, set. x: { art ('setzen' | 'legen' | 'halten' …), an, an2, n2 }
  function bringen(X, t, team, n, x = {}) {
    const H = halt(t),
      zu = schwer(t) && team.length > 1,
      an = x.an || H[0],
      y = { teil: t.id, mit: zu ? team[1] : null, an2: x.an2 || H[1], n2: x.n2 || gegen(n, t) };
    X.mal(griff(team[0], 'holen', an, n, y));
    X.mal(griff(team[0], 'tragen', an, n, y));
    X.mal(griff(team[0], x.art || 'setzen', an, n, y));
  }
  // many alike: the first exactly (fetch, carry, set, check, fix), the others fast – one lays, another fixes the one before.
  // x: { art, fest ('schrauben' | 'haemmern' | … | null), pruef, n: vector | (t, i) => vector, orte: t => [points to fix],
  //      an: t => [a, b] (where it is held), n2: (t, i) => vector, schnell (even the first) }
  function serie(X, L, team, x) {
    const art = x.art || 'legen',
      fest = x.fest === undefined ? 'schrauben' : x.fest,
      N = (t, i) => (typeof x.n === 'function' ? x.n(t, i) : x.n),
      N2 = (t, i, n) => (x.n2 ? (typeof x.n2 === 'function' ? x.n2(t, i) : x.n2) : gegen(n, t)),
      orte = x.orte || stoss,
      A = x.an || halt,
      // fix a component: one at each end
      fixe = (t, i, wer, s) => {
        if (!fest) return [];
        const O = orte(t),
          n = N(t, i);
        return wer
          .slice(0, Math.min(2, O.length))
          .map((w, k) => griff(w, fest, O[k], k ? N2(t, i, n) : n, { dauer: s ? 2 : DAUER[fest], schnell: s }));
      };
    L.forEach((t, i) => {
      const n = N(t, i),
        zu = schwer(t) && team.length > 1,
        [a, b] = A(t),
        y = { teil: t.id, mit: zu ? team[1] : null, an2: b, n2: N2(t, i, n) };
      if (i === 0 && !x.schnell) {
        bringen(X, t, team, n, { art, an: a, an2: b, n2: y.n2 });
        if (x.pruef) X.mal(griff(team[team.length - 1], x.pruef, a, n));
        X.mal(fixe(t, i, team, false));
        return;
      }
      const hand = team.filter(w => w !== team[0] && w !== y.mit),
        vor = i > (x.schnell ? 0 : 1) ? L[i - 1] : null;
      X.mal(
        griff(team[0], art, a, n, Object.assign({ dauer: 2, schnell: true }, y)),
        vor && hand.length ? fixe(vor, i - 1, hand.slice(0, 1), true) : null
      );
      // nobody free to fix: every third component a halt for it, and one at the end
      if (fest && (i === L.length - 1 || (!hand.length && i % 3 === 0))) X.mal(fixe(t, i, team, true));
    });
    return X;
  }
  // ---------------------------------------------------------------- what stands only for a while ----------------------------------------------------------------
  const box = (m, x0, x1, y0, y1, z0, z1, g) => ({
    t: 'box',
    m,
    a: [Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1), z0, z1],
    g: g || null,
  });
  const stab = (von, bis, q = [0.024, 0.1]) => ({ t: 'stab', m: 'schal', von: von.map(r3), bis: bis.map(r3), q });
  // the sawhorses in front of the building, S: [x, y] their middle
  function boecke(W, S) {
    const p = [];
    for (const sx of [-0.55, 0.55]) {
      const x = S[0] + sx;
      p.push(box('holz', x - 0.05, x + 0.05, S[1] - 0.4, S[1] + 0.4, 0.68, 0.76, 'y'));
      for (const y of [S[1] - 0.32, S[1] + 0.32])
        for (const s of [-1, 1])
          p.push({ t: 'stab', m: 'holz', von: [x + s * 0.17, y, 0.02], bis: [x + s * 0.03, y, 0.7], q: [0.05, 0.05] });
    }
    return W.teil('boecke', 'Zwei Böcke zum Sägen', p, { hilf: 'platz', kg: 16, mass: null, lager: 'klein' });
  }
  // the string frame: at every corner boards on pegs, over them the strings along the outer edges. R: [x0, x1, y0, y1]; an: at a wall
  function schnurgeruest(W, R, an) {
    const [x0, x1, y0, y1] = R,
      H = 0.46,
      ab = 0.9,
      E = [],
      pf = (x, y) => box('holz', x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0, H + 0.03, 'z');
    for (const [sx, sy, wo] of [
      [-1, -1, 'hinten links'],
      [1, -1, 'hinten rechts'],
      [1, 1, 'vorn rechts'],
      [-1, 1, 'vorn links'],
    ]) {
      if (an && sy < 0) continue;
      const X = sx < 0 ? x0 : x1,
        Y = sy < 0 ? y0 : y1,
        ax = X + sx * ab,
        by = Y + sy * ab;
      E.push({
        X,
        Y,
        sx,
        sy,
        t: W.teil(
          'schnurbock-' + (E.length + 1),
          'Schnurbock ' + wo,
          [
            // the board under the string along x, and the one under the string along y, each on two pegs
            box('schal', ax - 0.012, ax + 0.012, Y - 0.35, Y + 0.35, H - 0.1, H, 'y'),
            pf(ax + sx * 0.037, Y - 0.3),
            pf(ax + sx * 0.037, Y + 0.3),
            box('schal', X - 0.35, X + 0.35, by - 0.012, by + 0.012, H - 0.1, H, 'x'),
            pf(X - 0.3, by + sy * 0.037),
            pf(X + 0.3, by + sy * 0.037),
          ],
          { hilf: 'schnur', kg: 6, mass: null }
        ),
      });
    }
    const L = [],
      s = (name, ax, c, len) =>
        L.push(
          W.teil(
            'schnur-' + (L.length + 1),
            name,
            [{ t: 'pipe', m: 'bl_gelb', ax, c: c.map(r3), len: r3(len), r: 0.004 }],
            {
              hilf: 'schnur',
              kg: 0.1,
              mass: null,
              lager: 'klein',
            }
          )
        ),
      z = H + 0.004,
      lx = x1 - x0 + 2 * ab + 0.1,
      ya = an ? y0 : y0 - ab - 0.05,
      yb = y1 + ab + 0.05;
    if (!an) s('Schnur hinten', 'x', [(x0 + x1) / 2, y0, z], lx);
    s('Schnur vorn', 'x', [(x0 + x1) / 2, y1, z], lx);
    s('Schnur links', 'y', [x0, (ya + yb) / 2, z], yb - ya);
    s('Schnur rechts', 'y', [x1, (ya + yb) / 2, z], yb - ya);
    return { E, L };
  }
  // a heap of earth beside the building, of v m³ dug
  const haufen = (W, S, v) =>
    W.teil(
      'aushub',
      'Aushub auf der Plane',
      [
        {
          t: 'ball',
          m: 'erde',
          c: [r3(S[0]), r3(S[1]), 0],
          r: r3(Math.cbrt((v * 1.25) / ((2 / 3) * Math.PI * 0.55))),
          sz: 0.55,
          schuett: 1 + (Math.round(v * 100) % 40), // (a heap, not a ball: gb_3d.js)
        },
      ],
      { hilf: 'grube', kg: v * 1500, mass: null, lager: 'schuett' }
    );
  const karren = v => Math.max(1, Math.ceil((v * 1.25) / 0.08)); // of 80 litres, the soil loosened by a quarter
  // ---------------------------------------------------------------- before the first spadeful ----------------------------------------------------------------
  const DAS = {
    laube: 'Die Gartenlaube',
    'laube-veranda': 'Die Laube mit Veranda',
    pulthaus: 'Das Gartenhaus',
    kubus: 'Der Kubus',
    blockhaus: 'Das Blockbohlenhaus',
    schuppen: 'Der Schuppen',
    sauna: 'Das Saunahaus',
    'sauna-veranda': 'Die Sauna mit Ruheveranda',
    gewaechshaus: 'Das Gewächshaus',
    orangerie: 'Die Orangerie',
    pergola: 'Die Pergola',
    sitzpavillon: 'Der Sitzpavillon',
    'anbau-vordach': 'Das Vordach',
    'anbau-veranda': 'Die Veranda',
    'anbau-raum': 'Der Anbau',
    'anbau-wintergarten': 'Der Wintergarten',
    holzlager: 'Das Holzlager',
  };
  // the timber by cross-section and the areas, short – the first step's material; the running metres of timber
  function holzliste(B) {
    const M = new Map(),
      R = GBLISTE.rows(B);
    let lfm = 0;
    for (const r of R.holz) {
      const k = [Math.min(...r.q), Math.max(...r.q)].map(v => de(v, 1)).join(' × ');
      M.set(k, (M.get(k) || 0) + r.lfm);
      lfm += r.lfm;
    }
    const L = [...M]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k, l]) => `${Math.ceil(l)} m Holz ${k} cm`);
    for (const r of R.fl)
      if (r.einheit === 'm²' && L.length < 9 && !/Kies|Glas|glas/.test(r.bez))
        L.push(`${Math.ceil(r.m2)} m² ${r.bez.replace(/ \(.*\)$/, '')}`);
    return { L, lfm };
  }
  // the first two steps: the place and the timber, the strings. R: the outline on the ground, an: it stands at a wall
  function anfang(W, R, an) {
    const S = [Math.min(R[1], R[0] + 0.9), R[3] + 2.1],
      H = holzliste(W.B);
    W.platz = {
      saege: S.map(r3),
      misch: [r3(R[1] + 1.5), r3(R[3] + 0.7)],
      aushub: [r3(R[0] - 1.6), r3((R[2] + R[3]) / 2)],
    };
    let X = film(),
      T = W.leute(4);
    const b = boecke(W, S),
      vl = [R[0], R[3], 0.02],
      vr = [R[1], R[3], 0.02];
    X.mal(
      griff(T[0], 'messen', vl, [-0.4, 1], { mit: T[1], an2: vr, n2: [0.4, 1] }),
      griff(T[2], 'holen', [S[0], S[1], 0.7], [0, 1], { teil: b.id })
    );
    X.mal(
      griff(T[2], 'setzen', [S[0], S[1], 0.7], [0, 1], { teil: b.id, ort: 'saege' }),
      griff(T[3], 'schauen', [S[0] - 0.55, S[1], 0.8], [-1, 0], { ort: 'saege' })
    );
    W.schritt(
      'platz',
      0,
      TX.vorbereiten({
        das: DAS[W.B.typ] || (W.B.bau && W.B.bau.das) || W.B.facts.name,
        w: R[1] - R[0],
        d: R[3] - R[2],
        lfm: H.lfm,
        liste: H.L,
      }),
      {
        setzt: [b],
        film: X,
        minuten: 90,
      }
    );
    // the strings: two pairs, a corner each – one hammers, the other checks the level; then the strings, the diagonals
    X = film();
    T = W.leute(4);
    const G = schnurgeruest(W, R, an),
      E = G.E;
    for (let i = 0; i < E.length; i += 2)
      X.mal(
        [E[i], E[i + 1]].map((e, k) =>
          e
            ? [
                griff(T[2 * k], 'haemmern', [e.X + e.sx * 0.94, e.Y + e.sy * 0.3, 0.49], [e.sx, 0], {
                  teil: e.t.id,
                  dauer: 6,
                }),
                griff(T[2 * k + 1], 'wasserwaage', [e.X, e.Y + e.sy * 0.9, 0.46], [0, e.sy], { dauer: 6 }),
              ]
            : null
        )
      );
    G.L.forEach((t, i) => {
      const [a, c] = stoss(t),
        q = t.p[0].ax === 'x',
        zw = i % 2 ? [T[2], T[3]] : [T[0], T[1]];
      X.mal(
        griff(zw[0], 'legen', a, q ? [-1, 0] : an ? [a[0] < 0 ? -1 : 1, 0.3] : [0, -1], {
          teil: t.id,
          mit: zw[1],
          an2: c,
          n2: q ? [1, 0] : [0, 1],
          schnell: i > 0,
        })
      );
    });
    const z = 0.47;
    X.mal(
      griff(T[0], 'messen', [R[0], R[2], z], an ? [-1, 0.2] : [-1, -1], { mit: T[1], an2: [R[1], R[3], z], n2: [1, 1] })
    );
    X.mal(
      griff(T[2], 'messen', [R[1], R[2], z], an ? [1, 0.2] : [1, -1], { mit: T[3], an2: [R[0], R[3], z], n2: [-1, 1] })
    );
    W.schritt(
      'schnur',
      0,
      TX.schnurgeruest({
        an,
        w: R[1] - R[0],
        d: R[3] - R[2],
        diag: Math.hypot(R[1] - R[0], R[3] - R[2]),
        pfloecke: E.length * 4,
        bretter: E.length * 2,
        schnur: G.L.reduce((s, t) => s + t.p[0].len, 0) * 1.1,
      }),
      { setzt: [...E.map(e => e.t), ...G.L], film: X, minuten: an ? 90 : 120 }
    );
  }
  // ---------------------------------------------------------------- foundations ----------------------------------------------------------------
  // parts with their middles: the corner points first, then row by row
  const eckenZuerst = P => {
    const C = P.map(p => ({ p, c: mitte(huelle(p)) })),
      rand = i => {
        const v = C.map(q => q.c[i]);
        return [Math.min(...v), Math.max(...v)];
      },
      [x0, x1] = rand(0),
      [y0, y1] = rand(1),
      an = (v, a, b) => Math.abs(v - a) < 0.05 || Math.abs(v - b) < 0.05,
      eck = q => an(q.c[0], x0, x1) && an(q.c[1], y0, y1);
    return [...C.filter(eck), ...C.filter(q => !eck(q)).sort((a, b) => a.c[1] - b.c[1] || a.c[0] - b.c[0])];
  };
  // many points: by twos and threes, so that a big house has no more components for its holes than for its walls
  const buendel = C => {
    const k = C.length > 16 ? Math.ceil(C.length / 12) : 1,
      out = [];
    for (let i = 0; i < C.length; i += k) out.push(C.slice(i, i + k));
    return out;
  };
  // a hole: a dark plate on the ground – the show draws it with its depth (gg/gg_loch.js: ids „loch-…“, `tief`; a footing „fund-…“ of the
  // same number fills it)
  const loch = (W, i, c, k, tief, name = 'Loch ' + (i + 1)) =>
    W.teil(
      'loch-' + (i + 1),
      name,
      [box('sack', c[0] - k / 2, c[0] + k / 2, c[1] - k / 2, c[1] + k / 2, 0.004, 0.012, 'x')],
      { hilf: 'grube', kg: 0.2, mass: [k * 100, k * 100, tief * 100].map(Math.round), lager: 'schuett', tief }
    );
  // square holes of side k and depth t at the points C, the soil on a heap
  function graben(W, C, k, tief, an, ph) {
    const X = film(),
      T = W.leute(3),
      S = W.platz.aushub,
      v = C.length * k * k * tief,
      H = haufen(W, S, v),
      L = C.map((q, i) => loch(W, i, q.c, k, tief)),
      rand = [S[0] + H.p[0].r * 0.8, S[1], 0.15],
      am = i => [C[i].c[0], C[i].c[1], 0];
    X.mal(
      griff(T[0], 'graben', am(0), [0, 1], { teil: L[0].id, dauer: 7 }),
      griff(T[2], 'schaufeln', rand, [1, 0], { teil: H.id, dauer: 7 })
    );
    X.mal(griff(T[1], 'messen', am(0), [1, 0.4]));
    for (let i = 1; i < C.length; i += 2)
      X.mal(
        griff(T[0], 'graben', am(i), [0, 1], { teil: L[i].id, dauer: 4, schnell: true }),
        C[i + 1] && griff(T[1], 'graben', am(i + 1), [0, 1], { teil: L[i + 1].id, dauer: 4, schnell: true }),
        griff(T[2], 'schaufeln', rand, [1, 0], { dauer: 4, schnell: true })
      );
    W.schritt('graben', ph, TX.graben({ n: C.length, kante: k, tief, m3: v, karren: karren(v), an }), {
      setzt: [H, ...L],
      film: X,
      minuten: C.length * 40,
    });
  }
  // gravel in those holes, from the depth `von` up to `bis` under the ground
  function schotter(W, C, k, von, bis, ph) {
    const X = film(),
      T = W.leute(3),
      v = C.length * k * k * (von - bis),
      e = k / 2 - 0.01,
      G = buendel(C),
      L = G.map((Q, i) =>
        W.teil(
          'schotter-' + (i + 1),
          'Schotter ' + (i + 1),
          Q.map(q => box('kies', q.c[0] - e, q.c[0] + e, q.c[1] - e, q.c[1] + e, 0.012, 0.022, 'x')),
          { hilf: 'grube', kg: Q.length * k * k * (von - bis) * 1700, mass: null, lager: 'schuett' }
        )
      ),
      am = i => [G[i][0].c[0], G[i][0].c[1], 0.02];
    G.forEach((q, i) =>
      X.mal(
        griff(T[i % 2], 'schaufeln', am(i), [0, 1], { teil: L[i].id, dauer: i ? 3 : 6, schnell: i > 0 }),
        i > 0 && griff(T[2], 'stampfen', am(i - 1), [1, 0.3], { dauer: 3, schnell: true })
      )
    );
    X.mal(griff(T[2], 'stampfen', am(G.length - 1), [1, 0.3]), griff(T[0], 'messen', am(0), [0, 1]));
    W.schritt('schotter', ph, TX.schotter({ lagen: Math.max(1, Math.round((von - bis) / 0.15)), unter: bis, m3: v }), {
      setzt: L,
      film: X,
      minuten: C.length * 20,
    });
  }
  function fundamentHaus(W, R, an) {
    const { o } = W,
      P = W.nimm('Fundament');
    if (!P.length) return;
    if (o.fund === 'beton') return bodenplatte(W, P[0], an);
    if (o.fund === 'streifen') return streifen(W, P); // natur-budget
    const C = eckenZuerst(P),
      n = C.length,
      am = (i, z) => [C[i].c[0], C[i].c[1], z];
    if (o.fund === 'punkt') {
      graben(W, C, 0.4, 0.8, an, 1);
      schotter(W, C, 0.4, 0.8, 0.08, 1);
      const X = film(),
        T = W.leute(4),
        L = C.map((q, i) => W.teil('stein-' + (i + 1), 'Fundamentstein ' + (i + 1), [q.p]));
      bringen(X, L[0], T, [0, 1], { an: am(0, 0.1), an2: am(0, 0.1), n2: [0, -1] });
      X.mal(
        griff(T[0], 'klopfen', am(0, 0.12), [0, 1], { dauer: 4 }),
        griff(T[2], 'wasserwaage', am(0, 0.12), [1, 0], { dauer: 4 }),
        griff(T[3], 'messen', am(0, 0.3), [-1, 0], { dauer: 4 })
      );
      for (let i = 1; i < n; i += 2) {
        const b = i + 1 < n;
        X.mal(
          griff(T[0], 'setzen', am(i, 0.1), [0, 1], { teil: L[i].id, mit: T[1], n2: [0, -1], dauer: 2, schnell: true }),
          b &&
            griff(T[2], 'setzen', am(i + 1, 0.1), [0, 1], {
              teil: L[i + 1].id,
              mit: T[3],
              n2: [0, -1],
              dauer: 3,
              schnell: true,
            })
        );
        X.mal(
          griff(T[0], 'klopfen', am(i, 0.12), [0, 1], { schnell: true }),
          griff(T[1], 'wasserwaage', am(i, 0.12), [1, 0], { dauer: 2, schnell: true }),
          b && griff(T[2], 'klopfen', am(i + 1, 0.12), [0, 1], { schnell: true })
        );
      }
      X.mal(griff(T[1], 'schaufeln', am(0, 0), [0, 1]), griff(T[3], 'schaufeln', am(n - 1, 0), [0, 1]));
      W.schritt('steine', 1, TX.steine({ n, mass: '30 × 30 × 17 cm', kg: L[0].kg, ueber: 0.12 }), {
        setzt: L,
        nimmt: W.weg('grube'),
        film: X,
        minuten: 30 + n * 15,
      });
      W.annahme(
        'Fundamentsteine auf Schotter bis in 80 cm Tiefe, so tief friert es hier; im Mittelgebirge ist 1 m besser. Der Boden ist gewachsen und trägt.'
      );
      return;
    }
    if (o.fund === 'schraub') {
      const X = film(),
        T = W.leute(2),
        H = C.map((q, i) =>
          W.teil(
            'hering-' + (i + 1),
            'Hering ' + (i + 1),
            [{ t: 'pipe', m: 'stab', ax: 'z', c: am(i, 0.08).map(r3), len: 0.16, r: 0.01 }],
            {
              hilf: 'hering',
              kg: 0.1,
              mass: null,
              lager: 'klein',
            }
          )
        );
      X.mal(griff(T[0], 'messen', am(0, 0), [0, 1]), griff(T[1], 'haemmern', am(0, 0.16), [1, 0], { teil: H[0].id }));
      for (let i = 1; i < n; i += 2)
        X.mal(
          griff(T[1], 'haemmern', am(i, 0.16), [0, 1], { teil: H[i].id, dauer: 2, schnell: true }),
          i + 1 < n && griff(T[0], 'haemmern', am(i + 1, 0.16), [0, 1], { teil: H[i + 1].id, dauer: 2, schnell: true })
        );
      for (let i = 0; i < Math.min(4, n); i++)
        X.mal(griff(T[i % 2], 'bohren', am(i, 0.02), [0, 1], { schnell: i > 0 }));
      W.schritt('punkte', 1, TX.schraubAnsetzen({ n }), { setzt: H, film: X, minuten: 20 + n * 6 });
      const Y = film(),
        U = W.leute(3),
        L = C.map((q, i) =>
          W.teil('schraube-' + (i + 1), 'Schraubfundament ' + (i + 1), [q.p], { kg: 9, mass: [9, 9, 80] })
        );
      L.forEach((t, i) => {
        const a = am(i, 0.4),
          s = i > 0;
        if (!s) bringen(Y, t, U, [0, 1], { an: a, an2: a });
        Y.mal(
          griff(U[0], 'setzen', a, [1, 0], {
            teil: t.id,
            mit: U[1],
            an2: a,
            n2: [-1, 0],
            dauer: s ? 4 : 7,
            schnell: s,
          }),
          griff(U[2], 'wasserwaage', a, [0, 1], { dauer: s ? 4 : 7, schnell: s })
        );
      });
      Y.mal(griff(U[0], 'messen', am(0, 0.13), [0, 1], { mit: U[1], an2: am(n - 1, 0.13) }));
      W.schritt('schrauben', 1, TX.schraubDrehen({ n, ueber: 0.12 }), {
        setzt: L,
        nimmt: W.weg('hering'),
        film: Y,
        minuten: 20 + n * 15,
      });
      W.annahme('Schraubfundamente von 80 cm Länge. Ob der Boden dafür fest genug ist, zeigt das erste Probedrehen.');
      return;
    }
    // slabs in beds of gravel
    const K = eckenZuerst(W.nimm('Kiesbett')),
      X = film(),
      T = W.leute(3),
      S = W.platz.aushub,
      H = haufen(W, S, n * 0.09),
      Lo = K.map((q, i) => loch(W, i, q.c, 0.6, 0.3, 'Mulde ' + (i + 1))),
      Kt = K.map((q, i) =>
        W.teil('kiesbett-' + (i + 1), 'Kiesbett ' + (i + 1), [q.p], { kg: 0.36 * 0.29 * 1700, mass: [29, 60, 60] })
      ),
      kb = i => [K[i].c[0], K[i].c[1], 0.07];
    X.mal(
      griff(T[0], 'graben', [K[0].c[0], K[0].c[1], 0], [0, 1], { teil: Lo[0].id, dauer: 7 }),
      griff(T[2], 'schaufeln', [S[0] + 0.5, S[1], 0.1], [1, 0], { teil: H.id, dauer: 7 })
    );
    // one digs ahead, the next fills, the third stamps behind them
    Kt.forEach((t, i) =>
      X.mal(
        K[i + 1] &&
          griff(T[0], 'graben', [K[i + 1].c[0], K[i + 1].c[1], 0], [0, 1], {
            teil: Lo[i + 1].id,
            dauer: i ? 3 : 6,
            schnell: i > 0,
          }),
        griff(T[1], 'schaufeln', kb(i), [0, 1], { teil: t.id, dauer: i ? 3 : 6, schnell: i > 0 }),
        i > 0 && griff(T[2], 'stampfen', kb(i - 1), [1, 0.3], { dauer: 2, schnell: true })
      )
    );
    X.mal(griff(T[2], 'stampfen', kb(n - 1), [1, 0.3]), griff(T[0], 'abziehen', kb(0), [0, 1]));
    W.schritt('kiesbetten', 1, TX.plattenBett({ n, ueber: 0.07 }), {
      setzt: [H, ...Lo.flatMap((t, i) => [t, Kt[i]])],
      film: X,
      minuten: 20 + n * 25,
    });
    const Y = film(),
      U = W.leute(4),
      L = C.map((q, i) =>
        W.teil('platte-' + (i + 1), 'Gehwegplatte ' + (i + 1), [q.p], { kg: 0.5 * 0.5 * 0.05 * 2300 })
      );
    serie(Y, L, U, {
      fest: 'klopfen',
      pruef: 'wasserwaage',
      n: [0, 1],
      n2: [0, -1],
      orte: t => [mitte(huelle(t.p[0]))],
      an: t => [mitte(huelle(t.p[0])), mitte(huelle(t.p[0]))],
    });
    W.schritt('platten', 1, TX.plattenLegen({ n, kg: L[0].kg }), {
      setzt: L,
      nimmt: W.weg('grube'),
      film: Y,
      minuten: 20 + n * 12,
    });
    W.annahme(
      'Gehwegplatten im Kiesbett sind nicht frostfrei. Im Winter kann sich das Haus um Millimeter heben' +
        (o.wand === 'glas'
          ? ', unter Glas sind frostfreie Fundamente deshalb die sichere Wahl.'
          : ', im Frühjahr die Höhen nachmessen.')
    );
  }
  // a poured slab: pit and gravel, formwork and steel, concrete in fields, taking the boards off
  // natur-budget: strips of concrete under the outer walls and under the middle of the floor, down to where the ground no longer freezes
  function streifen(W, P) {
    const S = W.platz.aushub,
      tief = 0.8,
      l = P.reduce((s, p) => s + Math.max(p.a[1] - p.a[0], p.a[3] - p.a[2]), 0),
      v = l * 0.3 * tief,
      am = (p, z) => [(p.a[0] + p.a[1]) / 2, (p.a[2] + p.a[3]) / 2, z],
      quer = p => (p.a[1] - p.a[0] > p.a[3] - p.a[2] ? [0, 1] : [1, 0]);
    let X = film(),
      T = W.leute(3);
    const H = haufen(W, S, v),
      G = P.map((p, i) =>
        W.teil(
          'loch-streifen-' + (i + 1),
          'Graben ' + (i + 1),
          [box('sack', p.a[0], p.a[1], p.a[2], p.a[3], 0.002, 0.008, 'x')],
          { hilf: 'grube', kg: 0.2, mass: null, lager: 'schuett', tief }
        )
      );
    X.mal(
      griff(T[0], 'graben', am(P[0], 0), quer(P[0]), { teil: G[0].id, dauer: 7 }),
      griff(T[2], 'schaufeln', [S[0] + 0.7, S[1], 0.2], [1, 0], { teil: H.id, dauer: 7 })
    );
    X.mal(griff(T[1], 'messen', am(P[0], 0), quer(P[0])));
    for (let i = 1; i < P.length; i++)
      X.mal(
        griff(T[i % 2], 'graben', am(P[i], 0), quer(P[i]), { teil: G[i].id, dauer: 4, schnell: true }),
        griff(T[2], 'schaufeln', [S[0] + 0.7, S[1], 0.2], [1, 0], { dauer: 4, schnell: true })
      );
    W.schritt('graben', 1, GBBDAT.STREIFEN.graben({ l, m3: v, karren: karren(v) }), {
      setzt: [H, ...G],
      film: X,
      minuten: v * 150,
    });
    X = film();
    T = W.leute(3);
    const B = P.map((p, i) =>
      W.teil('streifen-' + (i + 1), 'Fundamentstreifen ' + (i + 1), [p], { mass: null, lager: 'schuett' })
    );
    B.forEach((t, i) =>
      X.mal(
        griff(T[0], 'giessen', am(P[i], 0.06), quer(P[i]), { teil: t.id, dauer: i ? 5 : 7, schnell: i > 0 }),
        i > 0 && griff(T[1], 'abziehen', am(P[i - 1], 0.06), quer(P[i - 1]), { dauer: 5, schnell: true })
      )
    );
    X.mal(griff(T[2], 'wasserwaage', am(P[P.length - 1], 0.06), quer(P[P.length - 1])));
    W.schritt('betonieren', 1, GBBDAT.STREIFEN.giessen({ l, m3: v }), {
      setzt: B,
      nimmt: W.weg('grube'),
      film: X,
      minuten: 60 + l * 20,
      warten: 72,
    });
    W.annahme(
      'Streifen 30 cm breit und 80 cm tief, gezeichnet ist nur ihre Oberkante. So tief friert der Boden hier selten.'
    );
  }
  function bodenplatte(W, p, an) {
    const a = p.a,
      w = a[1] - a[0],
      d = a[3] - a[2],
      cx = (a[0] + a[1]) / 2,
      cy = (a[2] + a[3]) / 2,
      S = W.platz.aushub,
      hi = an ? 0 : 0.1;
    let X = film(),
      T = W.leute(3);
    const G = W.teil(
        'loch-platte',
        'Baugrube',
        [box('sack', a[0] - 0.1, a[1] + 0.1, a[2] - hi, a[3] + 0.1, 0.002, 0.008, 'x')],
        { hilf: 'grube', kg: 0.2, mass: null, lager: 'schuett', tief: 0.3 }
      ),
      H = haufen(W, S, w * d * 0.2),
      K = W.teil(
        'schotterbett',
        'Schotterbett',
        [box('kies', a[0] - 0.08, a[1] + 0.08, a[2] - hi * 0.8, a[3] + 0.08, 0.008, 0.016, 'x')],
        {
          hilf: 'grube',
          kg: w * d * 0.2 * 1700,
          mass: null,
          lager: 'schuett',
        }
      );
    X.mal(
      griff(T[0], 'graben', [a[0] + 0.4, a[3] - 0.3, 0], [0, 1], { teil: G.id, dauer: 7 }),
      griff(T[1], 'graben', [a[1] - 0.4, a[3] - 0.3, 0], [0, 1], { dauer: 7 }),
      griff(T[2], 'schaufeln', [S[0] + 0.7, S[1], 0.2], [1, 0], { teil: H.id, dauer: 7 })
    );
    X.mal(griff(T[0], 'graben', [cx - 0.5, cy, 0], [0, 1]), griff(T[1], 'schaufeln', [cx + 0.6, cy, 0], [0, 1]));
    X.mal(
      griff(T[2], 'schaufeln', [cx, cy, 0.02], [0, 1], { teil: K.id }),
      griff(T[0], 'stampfen', [a[0] + 0.5, cy, 0.02], [0, 1])
    );
    X.mal(
      griff(T[0], 'stampfen', [a[1] - 0.5, cy, 0.02], [0, 1]),
      griff(T[1], 'abziehen', [cx, a[3] - 0.4, 0.02], [0, 1])
    );
    const v = (w + 0.2) * (d + 0.2) * 0.35;
    W.schritt('baugrube', 1, TX.plattenGrund({ w: w + 0.2, d: d + 0.2, m3: v, karren: karren(v) }), {
      setzt: [G, H, K],
      film: X,
      minuten: w * d * 45,
    });
    X = film();
    T = W.leute(3);
    const sch = [
        an ? null : ['hinten', a[0] - 0.024, a[1] + 0.024, a[2] - 0.024, a[2], 'x', [0, -1]],
        ['links', a[0] - 0.024, a[0], a[2], a[3], 'y', [-1, 0]],
        ['rechts', a[1], a[1] + 0.024, a[2], a[3], 'y', [1, 0]],
        ['vorn', a[0] - 0.024, a[1] + 0.024, a[3], a[3] + 0.024, 'x', [0, 1]],
      ]
        .filter(Boolean)
        .map(([k, x0, x1, y0, y1, g, nn]) => ({
          nn,
          t: W.teil('schalbrett-' + k, 'Schalbrett ' + k, [box('schal', x0, x1, y0, y1, 0, a[5], g)], {
            hilf: 'schalung',
          }),
        })),
      st = [];
    for (let x = a[0] + 0.1; x < a[1]; x += 0.3)
      st.push(box('stahl', x - 0.004, x + 0.004, a[2] + 0.04, a[3] - 0.04, 0.034, 0.042, 'y'));
    for (let y = a[2] + 0.1; y < a[3]; y += 0.3)
      st.push(box('stahl', a[0] + 0.04, a[1] - 0.04, y - 0.004, y + 0.004, 0.026, 0.034, 'x'));
    const M = W.teil('stahlmatte', 'Baustahlmatte', st, {
      hilf: 'matte',
      kg: w * d * 3,
      mass: [1, Math.round(Math.min(w, d) * 100), Math.round(Math.max(w, d) * 100)],
    });
    serie(
      X,
      sch.map(e => e.t),
      T,
      { art: 'setzen', fest: 'haemmern', pruef: 'wasserwaage', n: (t, i) => sch[i].nn }
    );
    X.mal(
      griff(T[0], 'legen', [a[0] + 0.3, cy, 0.04], [-1, 0], {
        teil: M.id,
        mit: T[1],
        an2: [a[1] - 0.3, cy, 0.04],
        n2: [1, 0],
      })
    );
    X.mal(
      griff(T[2], 'messen', [a[0], a[3], a[5]], [-1, 1], {
        mit: T[1],
        an2: [a[1], a[2], a[5]],
        n2: an ? [1, 0.2] : [1, -1],
      })
    );
    W.schritt('schalung', 1, TX.plattenSchalung({ w, d, diag: Math.hypot(w, d) }), {
      setzt: [...sch.map(e => e.t), M],
      film: X,
      minuten: 60 + w * d * 12,
    });
    X = film();
    T = W.leute(4);
    const n = Math.max(2, Math.min(6, Math.round(d))),
      B = bahnen([p], 'y', raster(a[2], a[3], d / n)).map((q, i) =>
        W.teil('beton-' + (i + 1), 'Beton, Feld ' + (i + 1), q, { mass: null, lager: 'schuett' })
      ),
      ym = i => a[2] + (d * (i + 0.5)) / n;
    B.forEach((t, i) =>
      X.mal(
        griff(T[0], 'giessen', [a[0] + 0.5, ym(i), 0.06], [-1, 0.2], { teil: t.id, dauer: i ? 5 : 7, schnell: i > 0 }),
        griff(T[1], 'schaufeln', [a[1] - 0.6, ym(i), 0.1], [1, 0.2], { dauer: i ? 5 : 7, schnell: i > 0 }),
        i > 0 &&
          griff(T[2], 'abziehen', [a[0], ym(i - 1), a[5]], [-1, 0], {
            mit: T[3],
            an2: [a[1], ym(i - 1), a[5]],
            n2: [1, 0],
            dauer: 5,
            schnell: true,
          })
      )
    );
    X.mal(
      griff(T[2], 'abziehen', [a[0], ym(n - 1), a[5]], [-1, 0], {
        mit: T[3],
        an2: [a[1], ym(n - 1), a[5]],
        n2: [1, 0],
      }),
      griff(T[0], 'abziehen', [cx, a[3] - 0.1, a[5]], [0, 1])
    );
    W.schritt('betonieren', 1, TX.plattenGiessen({ m3: w * d * 0.15 }), {
      setzt: B,
      film: X,
      minuten: 60 + w * d * 15,
      warten: 48,
    });
    X = film();
    T = W.leute(2);
    X.mal(griff(T[0], 'schauen', [cx, a[3], a[5]], [0, 1]));
    X.mal(
      griff(T[0], 'haemmern', [a[0], a[3] - 0.3, 0.1], [-1, 0]),
      griff(T[1], 'haemmern', [a[1], a[3] - 0.3, 0.1], [1, 0])
    );
    X.mal(
      griff(T[0], 'schaufeln', [a[0] - 0.05, cy, 0], [-1, 0]),
      griff(T[1], 'schaufeln', [a[1] + 0.05, cy, 0], [1, 0])
    );
    W.schritt('ausschalen', 1, TX.ausschalen(), {
      nimmt: [...W.weg('schalung'), ...W.weg('matte'), ...W.weg('grube')],
      film: X,
      minuten: 60,
      warten: 120,
    });
    W.annahme(
      'Unter den Rand der Platte gehört eine Frostschürze bis in 80 cm Tiefe. Sie ist nicht gezeichnet, vor dem Betonieren klären.'
    );
  }
  // ---------------------------------------------------------------- the floor ----------------------------------------------------------------
  function boden(W, ver) {
    const { o } = W,
      am = i => p => mitte(huelle(p))[i],
      L = W.nimm('Lagerholz').sort((a, b) => am(1)(a) - am(1)(b)),
      J = W.nimm('Bodenbalken').sort((a, b) => am(0)(a) - am(0)(b));
    if (L.length) {
      const X = film(),
        T = W.leute(4),
        Lt = L.map((p, i) => W.teil('lagerholz-' + (i + 1), 'Lagerholz ' + (i + 1), [p])),
        l = laengstes(Lt[0].p).l,
        npt =
          o.fund === 'beton' || o.fund === 'streifen' // natur-budget
            ? L.length * (Math.ceil(l / 1.5) + 1)
            : W.B.parts.filter(p => p.bt === 'Fundament').length;
      X.mal(griff(T[0], 'legen', halt(Lt[0])[0], [0, 1], { dauer: 3 })); // the strip of roofing felt first
      serie(X, Lt, T, { pruef: 'wasserwaage', n: [0, 1] });
      const h = huelleVon(L);
      X.mal(griff(T[0], 'messen', [h[0], h[2], h[5]], [-1, 0.2], { mit: T[1], an2: [h[1], h[3], h[5]], n2: [1, 0.2] }));
      W.schritt('lagerhoelzer', 2, TX.lagerholz({ n: L.length, l, punkte: npt, fund: o.fund }), {
        setzt: Lt,
        nimmt: W.weg('schnur'),
        film: X,
        minuten: 45 + L.length * 20,
      });
    }
    if (J.length) {
      const X = film(),
        T = W.leute(3),
        ord = [J[0], J[J.length - 1], ...J.slice(1, -1)].filter((p, i, A) => A.indexOf(p) === i),
        Jt = ord.map(p => W.teil('balken-' + (J.indexOf(p) + 1), 'Bodenbalken ' + (J.indexOf(p) + 1), [p]));
      serie(X, Jt, T, { pruef: 'messen', n: (t, i) => (i === 0 ? [-1, 0] : [1, 0]) });
      W.schritt(
        'bodenbalken',
        2,
        TX.bodenbalken({
          n: J.length,
          l: laengstes(Jt[0].p).l,
          ab: J.length > 1 ? am(0)(J[1]) - am(0)(J[0]) : 0.5,
          kreuze: J.length * L.length,
          ver,
        }),
        { setzt: Jt, film: X, minuten: 30 + J.length * 10 }
      );
    }
    const D = W.nimm('Diele');
    if (D.length) {
      const stein = D[0].m === 'platte',
        h = huelleVon(D),
        R = bahnen(D, 'y', raster(h[2], h[3], (stein ? 0.4 : 0.145) * W.breit)),
        X = film(),
        T = W.leute(3),
        Dt = R.map((p, i) =>
          W.teil((stein ? 'plattenreihe-' : 'diele-') + (i + 1), (stein ? 'Plattenreihe ' : 'Diele ') + (i + 1), p)
        );
      serie(X, Dt, T, { fest: stein ? 'klopfen' : 'schrauben', pruef: stein ? 'wasserwaage' : 'klopfen', n: [0, 1] });
      X.mal(griff(T[0], 'messen', [h[0], h[3], h[5]], [0, 1]));
      const m2 = D.reduce((s, p) => s + (p.a[1] - p.a[0]) * (p.a[3] - p.a[2]), 0);
      W.schritt(
        stein ? 'steinboden' : 'dielen',
        2,
        (stein ? TX.steinboden : TX.dielen)({
          n: anzahl(h[2], h[3], stein ? 0.4 : 0.145),
          b: (h[3] - h[2]) / anzahl(h[2], h[3], stein ? 0.4 : 0.145),
          balken: J.length,
          m2,
        }),
        {
          setzt: Dt,
          film: X,
          minuten: 30 + m2 * (stein ? 30 : 18),
        }
      );
      if (stein)
        W.annahme('Unter dem Naturstein liegen tragende Tafeln auf den Balken. Das Modell zeichnet nur den Stein.');
    }
  }
  // ---------------------------------------------------------------- walls ----------------------------------------------------------------
  // name, n: outwards; run: 0 along x, 2 along y (index of the first coordinate of a box)
  const WAND = {
    h: { name: 'Rückwand', n: [0, -1], run: 0, wo: 'in der Rückwand', an: 'an die Rückwand' },
    v: { name: 'Vorderwand', n: [0, 1], run: 0, wo: 'in der Vorderwand', an: 'an die Vorderwand' },
    l: { name: 'Linke Wand', n: [-1, 0], run: 2, wo: 'in der linken Wand', an: 'an die linke Wand' },
    r: { name: 'Rechte Wand', n: [1, 0], run: 2, wo: 'in der rechten Wand', an: 'an die rechte Wand' },
  };
  // the openings of the building, read from the parts that fill them: windows and doors with their wall and place along it
  function oeffnungen(W) {
    const G = (bt, rand) => {
      const M = new Map();
      for (const p of W.B.parts) if (p.bt === bt) M.set(p.bg, [...(M.get(p.bg) || []), p]);
      return [...M].map(([id, P]) => {
        const h = huelleVon(P),
          k = id[0],
          r = WAND[k].run;
        return { id, k, nr: id.slice(1), a0: h[r] + rand, a1: h[r + 1] - rand, s: h[4], h: h[5] - rand };
      });
    };
    return { F: G('Fensterrahmen', 0), T: G('Türfutter', 0.07) };
  }
  // a point of a frame that lies (L: { um, achse, grad })
  const dreh = (p, L) => {
    const w = (L.grad * Math.PI) / 180,
      c = Math.cos(w),
      s = Math.sin(w),
      d = p.map((v, i) => v - L.um[i]);
    return L.achse[0]
      ? [p[0], L.um[1] + d[1] * c - d[2] * s, L.um[2] + d[1] * s + d[2] * c]
      : [L.um[0] + d[0] * c + d[2] * s, p[1], L.um[2] - d[0] * s + d[2] * c];
  };
  // a wall's prop outside: from a peg in the ground up to a post at `a` along the run. t: the wall's outer line
  function wandstuetze(W, id, k, a, t, zo) {
    const { n, run } = WAND[k],
      f = t + (n[0] + n[1]) * 1.3,
      face = t - (n[0] + n[1]) * CL,
      s = n[0] + n[1],
      q = (u, z) => (run === 0 ? [a, u, z] : [u, a, z]),
      pf = a + 0.04;
    return W.teil(
      id,
      'Stütze ' + WAND[k].name,
      [
        stab(q(f, 0.06), q(face + s * 0.036, zo)),
        run === 0
          ? box('holz', pf - 0.025, pf + 0.025, f - 0.025, f + 0.025, 0, 0.32, 'z')
          : box('holz', f - 0.025, f + 0.025, pf - 0.025, pf + 0.025, 0, 0.32, 'z'),
      ],
      { hilf: 'stuetze', kg: 4, lager: 'holz' }
    );
  }
  function waende(W, hw, hd, an) {
    const { o } = W,
      OE = oeffnungen(W),
      glas = o.wand === 'glas',
      T0 = { h: -hd, v: hd, l: -hw, r: hw },
      zt = k => huelleVon(W.sieh('Rähm', k))[5],
      zf = huelleVon(W.sieh('Schwelle', 'h'))[4],
      hv = zt('v') - zf,
      hh = zt('h') - zf;
    for (const k of ['h', 'l', 'r', 'v']) {
      const { name, n, run } = WAND[k],
        s = n[0] + n[1],
        S = W.nimm('Schwelle', k),
        P = W.nimm('Pfosten', k),
        M = W.nimm('Rähm', k),
        Z = W.nimm('Sturz', k),
        U = W.nimm('Brüstungsriegel', k),
        R = W.nimm('Riegel', k);
      if (!M.length) continue;
      const hoch = huelleVon(M)[5] - zf,
        am = p => mitte(huelle(p))[run / 2];
      P.sort((a, b) => am(a) - am(b));
      R.sort((a, b) => am(a) - am(b));
      const nn = (L, id, was) =>
          L.map((p, i) =>
            W.teil(
              `${id}-${k}${L.length > 1 ? '-' + (i + 1) : ''}`,
              `${was} ${name}${L.length > 1 ? ' ' + (i + 1) : ''}`,
              [p]
            )
          ),
        tS = nn(S, 'schwelle', 'Schwelle'),
        tP = nn(P, 'pfosten', 'Pfosten'),
        tM = nn(M, 'raehm', 'Rähm'),
        tZ = nn(Z, 'sturz', 'Sturz'),
        tU = nn(U, 'bruest', 'Brüstungsriegel'),
        tR = nn(R, 'riegel', 'Riegel'),
        alle = [...tS, ...tP, ...tM, ...tZ, ...tU, ...tR];
      // at a house nobody gets behind the back wall any more: its boards go on while it lies
      const Bv = an && k === 'h' ? wandbretter(W, 'h') : { t: [], m2: 0 };
      // where it lies: on the floor inside if there is room, else beside the house
      const innen = k === 'h' || k === 'l' || hoch <= (run === 0 ? 2 * hd : 2 * hw) - 2 * DICK - 0.02,
        ua = T0[k] - s * (innen ? DICK : CL),
        L = {
          teile: [...alle, ...Bv.t].map(t => t.id),
          um: run === 0 ? [0, r3(ua), r3(zf)] : [r3(ua), 0, r3(zf)],
          achse: run === 0 ? [1, 0, 0] : [0, 1, 0],
          // the top goes inwards (or outwards)
          grad: (run === 0 ? 1 : 1) * (innen ? 1 : -1) * (run === 0 ? s : -s) * 90,
        },
        l = laengstes(tM[0].p).l,
        lp = tP.length ? laengstes(tP[0].p).l : 0,
        lieg = p => dreh(p, L),
        fuss = innen ? [s * (run ? 1 : 0), s * (run ? 0 : 1)] : [-s * (run ? 1 : 0), -s * (run ? 0 : 1)], // from the frame to the one at its sill
        kopf = [-fuss[0], -fuss[1]],
        X = film(),
        T = W.leute(3),
        von = t => halt(t).map(lieg);
      X.mal(griff(T[2], 'messen', lieg(halt(tM[0])[0]), kopf, { dauer: 5 }));
      serie(X, tS, T, { fest: null, n: fuss, n2: fuss, an: von });
      serie(X, tP, T, {
        fest: null,
        schnell: k !== 'h',
        n: (t, i) => (i % 2 ? kopf : fuss),
        n2: kopf,
        an: von,
      });
      serie(X, tM, T, { fest: null, schnell: true, n: kopf, n2: kopf, an: von });
      // screws through sill and plate into every post, two people
      const ends = tP.map(t => stoss(t).map(lieg));
      for (let i = 0; i < ends.length; i += k === 'h' ? 1 : 2)
        X.mal(
          griff(T[0], 'schrauben', ends[i][0], fuss, { dauer: i ? 3 : 4, schnell: i > 0 }),
          griff(T[1], 'schrauben', ends[i][1], kopf, { dauer: i ? 3 : 4, schnell: i > 0 })
        );
      const rie = [...tZ, ...tU, ...tR];
      if (rie.length)
        serie(X, rie, T, {
          schnell: true,
          n: (t, i) => (i % 2 ? fuss : kopf),
          n2: kopf,
          an: von,
          orte: t => stoss(t).map(lieg),
        });
      if (Bv.t.length) serie(X, Bv.t, T, { schnell: true, n: fuss, n2: kopf, an: von, orte: t => stoss(t).map(lieg) });
      const E = huelleVon([...S, ...M]),
        ea =
          run === 0
            ? [
                [E[0], T0[k], zf],
                [E[1], T0[k], zf + hoch],
              ]
            : [
                [T0[k], E[2], zf],
                [T0[k], E[3], zf + hoch],
              ];
      X.mal(griff(T[0], 'messen', lieg(ea[0]), fuss, { mit: T[1], an2: lieg(ea[1]), n2: kopf }));
      const F1 = OE.F.filter(q => q.k === k),
        D1 = OE.T.filter(q => q.k === k && !(k === 'v' && q.nr === '0')),
        text = {
          k,
          name,
          l,
          lp,
          np: tP.length,
          nr: rie.length,
          kg: alle.reduce((q, t) => q + t.kg, 0),
          oeff: [
            ...F1.map(q => `ein Fenster von ${Math.round((q.a1 - q.a0) * 100)} × ${tcm(q.h - q.s)}`),
            ...D1.map(
              q =>
                `eine ${q.nr === 'd' ? 'Öffnung zum Haus' : 'Tür'} von ${Math.round((q.a1 - q.a0) * 100)} × ${tcm(q.h - q.s)}`
            ),
          ],
          bruest: tU.length > 0,
          diag: Math.hypot(l, hoch),
          glas,
          innen,
          hoch: k === 'v' ? hv - hh : k === 'h' ? hh - hv : 0,
          schalung: Bv.m2,
          lfm: alle.reduce((q, t) => q + laengstes(t.p).l, 0),
        };
      // the same words for several windows of one size
      text.oeff = [...new Set(text.oeff)].map(q => {
        const z = text.oeff.filter(e => e === q).length;
        return z > 1 ? q.replace(/^ein(e?) (\S+)/, (_, e, w) => `${zahl(z)} ${w === 'Tür' ? 'Türen' : w}`) : q;
      });
      W.schritt('wand-' + k + '-bauen', 3, TX.wandBauen(text), {
        setzt: [...alle, ...Bv.t],
        film: X,
        liegt: L,
        hin: innen ? [-n[0], -n[1]] : n,
        minuten: 45 + alle.length * 7 + Bv.t.length * 3,
      });
      // ---- up with it: everyone lifts, then props, level, screws
      const Y = film(),
        U4 = W.leute(4),
        pos = P.map(am),
        haus = an && k === 'h',
        wahl =
          haus || k === 'v'
            ? []
            : k === 'h'
              ? [pos[Math.min(1, pos.length - 1)], pos[Math.max(0, pos.length - 2)]]
              : [pos[pos.length - 1]],
        st = [...new Set(wahl)].map((a, i) => ({
          a,
          t: wandstuetze(W, `stuetze-${k}${i + 1}`, k, a, T0[k], zf + Math.min(1.62, hoch * 0.8)),
        })),
        pt = (a, z) => (run === 0 ? [a, T0[k] - s * DICK, z] : [T0[k] - s * DICK, a, z]),
        hin = innen ? [-n[0], -n[1]] : n, // they stand where the frame lay
        mid = [0.12, 0.38, 0.62, 0.88].map(q => (run === 0 ? E[0] + (E[1] - E[0]) * q : E[2] + (E[3] - E[2]) * q));
      Y.mal(U4.map((w, i) => griff(w, 'halten', pt(mid[i], zf + 1.25), hin, { teil: tM[0].id, dauer: 8 })));
      if (st.length)
        Y.mal(
          st.map((q, i) =>
            griff(U4[i], 'setzen', mitte(huelle(q.t.p[0])), run === 0 ? [i ? 1 : -1, 0.2 * s] : [0.2 * s, 1], {
              teil: q.t.id,
            })
          ),
          st.length < 2 ? griff(U4[1], 'halten', pt(mid[2], zf + 1.25), hin) : null,
          griff(U4[2], 'halten', pt(mid[1], zf + 1.25), hin)
        );
      if (st.length)
        Y.mal(
          st.map((q, i) =>
            griff(
              U4[i],
              'haemmern',
              huelle(q.t.p[1])
                .slice(0, 4)
                .reduce((v, e, j) => (j % 2 ? v : [...v, (e + huelle(q.t.p[1])[j + 1]) / 2]), [])
                .concat([0.32]),
              n,
              {}
            )
          ),
          griff(U4[3], 'wasserwaage', pt(mid[2], zf + 1.3), hin)
        );
      if (haus)
        for (let i = 0; i < 2; i++)
          Y.mal(
            griff(U4[0], 'bohren', pt(mid[i], zf + (i ? 0.5 : 1.6)), hin),
            griff(U4[1], 'schrauben', pt(mid[i + 2], zf + (i ? 0.5 : 1.6)), hin),
            griff(U4[3], 'halten', pt(mid[3 - i], zf + 1.1), hin)
          );
      Y.mal(
        griff(U4[0], 'schrauben', pt(mid[0], zf + 0.05), hin),
        griff(U4[1], 'schrauben', pt(mid[2], zf + 0.05), hin),
        griff(U4[2], 'wasserwaage', pt(mid[1], zf + 1.3), hin)
      );
      if (k !== 'h')
        Y.mal(
          griff(U4[0], 'schrauben', pt(run === 0 ? E[0] + 0.05 : E[2] + 0.05, zf + 1.1), hin),
          k === 'v' ? griff(U4[1], 'schrauben', pt(E[1] - 0.05, zf + 1.1), hin) : null
        );
      W.schritt(
        'wand-' + k + '-stellen',
        3,
        TX.wandStellen({
          k,
          name,
          kg: text.kg,
          haus,
          stuetzen: st.length,
          licht: 2 * hw - 2 * DICK,
          l,
          h: hoch,
          anker: 3 * Math.max(2, Math.ceil(l / 0.6)),
          nk: Math.ceil(l / 0.5) + 1 + (k === 'v' ? 6 : k === 'h' ? 0 : 3),
        }),
        { setzt: st.map(q => q.t), film: Y, richtet: L, minuten: haus ? 90 : 45 }
      );
    }
    // ---- square it, a batten across every wall inside, then the props outside may go
    const X = film(),
      T = W.leute(3),
      K = an ? ['l', 'r', 'v'] : ['h', 'l', 'r', 'v'],
      zo = Math.min(hv, hh, zt('l') - zf),
      D = K.map(k => {
        const { n, run, name } = WAND[k],
          s = n[0] + n[1],
          li = (run === 0 ? hw : hd) - DICK - 0.06,
          w = Math.min(2 * li, zo * 1.15),
          u = T0[k] - s * (DICK + 0.0125),
          pt = (a, z) => (run === 0 ? [a, u, z] : [u, a, z]);
        return {
          k,
          n,
          t: W.teil('strebe-' + k, 'Latte schräg, ' + name, [stab(pt(-li, zf + 0.06), pt(-li + w, zf + zo - 0.06))], {
            hilf: 'strebe',
            kg: 3,
            lager: 'holz',
          }),
        };
      });
    X.mal(
      griff(T[0], 'messen', [-hw, -hd, zf + zo], [1, 1], { mit: T[1], an2: [hw, hd, zf + zo], n2: [-1, -1], dauer: 6 })
    );
    D.forEach((q, i) => {
      const [a, b] = stoss(q.t),
        n = [-q.n[0], -q.n[1]];
      X.mal(
        griff(T[0], 'setzen', halt(q.t)[0], n, {
          teil: q.t.id,
          mit: schwer(q.t) ? T[1] : null,
          an2: halt(q.t)[1],
          n2: n,
          dauer: i ? 3 : 4,
          schnell: i > 0,
        })
      );
      X.mal(
        griff(T[0], 'schrauben', a, n, { dauer: 3, schnell: i > 0 }),
        griff(T[1], 'schrauben', b, n, { dauer: 3, schnell: i > 0 })
      );
    });
    const weg = W.weg('stuetze');
    X.mal(griff(T[2], 'schrauben', [hw, hd * 0.8, zf + 1.4], [1, 0]));
    W.schritt('aussteifen', 3, TX.aussteifen({ n: K.length, diag: Math.hypot(2 * hw, 2 * hd) }), {
      setzt: D.map(q => q.t),
      nimmt: weg,
      film: X,
      minuten: 60,
    });
    if (glas)
      W.annahme(
        'In die Eckfelder eines Glashauses gehören gekreuzte Stahlbänder, sie halten es im Wind. Sie sind nicht gezeichnet.'
      );
    else W.annahme('Je Wand steift ein Windrispenband das Gerüst aus. Es ist nicht gezeichnet.');
  }
  // the porch's posts, plate and side purlins: they carry the roof
  function verandaGeruest(W, hd, ver) {
    const P = W.nimm('Verandapfosten'),
      M = W.nimm('Verandarähm'),
      Q = W.nimm('Fußpfette');
    if (!P.length) return;
    // the porch's boards come late – but the foremost ones the posts stand on
    const Di = W.nimm('Verandadiele'),
      yv = huelleVon(P)[2] - 0.005,
      vorn = Di.map(p => scheibe(p, 'y', yv, INF)).filter(Boolean);
    W.dielen = Di.map(p => scheibe(p, 'y', -INF, yv)).filter(Boolean);
    const X = film(),
      T = W.leute(4),
      Vd = vorn.length ? W.teil('verandadiele-vorn', 'Vorderste Verandadiele', vorn) : null,
      Pt = P.map((p, i) => W.teil('verandapfosten-' + (i + 1), 'Verandapfosten ' + (i + 1), [p])),
      St = P.map((p, i) => {
        const c = mitte(huelle(p)),
          z = Math.min(1.5, huelle(p)[5] - 0.3),
          s = i === P.length - 1 ? -1 : 1;
        return W.teil(
          'pfostenstuetze-' + (i + 1),
          'Stützen am Verandapfosten ' + (i + 1),
          [
            stab([c[0], c[1] + 0.95, 0.06], [c[0], c[1] + 0.085, z]),
            stab([c[0] + s * 0.9, c[1], huelle(p)[4] + 0.03], [c[0] + s * 0.085, c[1], z]),
          ],
          { hilf: 'pfostenstuetze', kg: 5, mass: null, lager: 'holz' }
        );
      });
    const setzt = [];
    if (Vd) {
      serie(X, [Vd], T, { n: [0, 1] });
      setzt.push(Vd);
    }
    Pt.forEach((t, i) => {
      const a = halt(t)[0];
      if (i === 0) bringen(X, t, T, [0, 1]);
      else
        X.mal(
          griff(T[0], 'setzen', a, [0, 1], {
            teil: t.id,
            mit: schwer(t) ? T[3] : null,
            an2: a,
            n2: [1, 0],
            dauer: 2,
            schnell: true,
          })
        );
      X.mal(
        griff(T[1], 'setzen', [a[0], a[1] + 0.5, 0.8], [1, 0.4], { teil: St[i].id, dauer: i ? 3 : 4, schnell: i > 0 }),
        griff(T[2], 'wasserwaage', a, [-1, 0], { dauer: i ? 3 : 4, schnell: i > 0 }),
        griff(T[0], 'halten', a, [0, 1], { dauer: i ? 3 : 4, schnell: i > 0 })
      );
      X.mal(griff(T[0], 'schrauben', [a[0], a[1], huelle(P[i])[4] + 0.05], [0, 1], { dauer: 3, schnell: i > 0 }));
      setzt.push(t, St[i]);
    });
    W.schritt('verandapfosten', 3, TX.verandaPfosten({ n: P.length, l: laengstes(Pt[0].p).l, ver }), {
      setzt,
      film: X,
      minuten: 30 + P.length * 20,
    });
    if (!M.length) return;
    const Y = film(),
      U = W.leute(4),
      Mt = W.teil('verandaraehm', 'Verandarähm', M),
      Qt = Q.map((p, i) =>
        W.teil('fusspfette-' + (i + 1), 'Fußpfette ' + (mitte(huelle(p))[0] < 0 ? 'links' : 'rechts'), [p])
      );
    bringen(Y, Mt, U, [0, 1]);
    for (let i = 0; i < P.length; i += 2) {
      const e = j => {
        const h = huelle(P[j]);
        return [(h[0] + h[1]) / 2, h[3], h[5]];
      };
      Y.mal(
        griff(U[0], 'schrauben', e(i), [0, 1], { schnell: i > 0 }),
        P[i + 1] ? griff(U[1], 'schrauben', e(i + 1), [0, 1], { schnell: i > 0 }) : null
      );
    }
    if (Qt.length) serie(Y, Qt, U, { art: 'setzen', schnell: true, n: t => [Math.sign(mitte(huelle(t.p[0]))[0]), 0] });
    Y.mal(griff(U[2], 'wasserwaage', halt(Mt)[0], [0, 1]));
    W.schritt(
      'verandaraehm',
      3,
      TX.verandaRaehm({
        l: laengstes(M).l,
        kg: Mt.kg,
        fuss: Q.length > 0,
        lf: Q.length ? laengstes(Q).l : 0,
        n: P.length,
      }),
      {
        setzt: [Mt, ...Qt],
        film: Y,
        minuten: 45,
      }
    );
    void hd;
  }
  // ---------------------------------------------------------------- the roof ----------------------------------------------------------------
  // its faces as the rafters give them: ax: the axis along the ridge (or the eaves), b across it from the eaves (bT, low) to the ridge or
  // high edge (bF); aus: the sign of „outwards“ at the eaves; tv: the rafters' plumb height
  function dachflaechen(B) {
    const M = new Map();
    for (const p of B.parts) if (p.bt === 'Sparren') M.set(p.bg || '0', [...(M.get(p.bg || '0') || []), p]);
    return [...M].map(([i, P]) => {
      const q = P[0].poly,
        ax = P[0].ax,
        [u, o] = q[0][1] < q[1][1] ? [q[0], q[1]] : [q[1], q[0]],
        tan = (o[1] - u[1]) / Math.max(1e-6, Math.abs(o[0] - u[0])),
        cos = Math.cos(Math.atan(tan)),
        aus = Math.sign(u[0] - o[0]) || 1,
        tv = Math.abs(q[3][1] - q[0][1]),
        a = P.map(p => (p.a0 + p.a1) / 2).sort((x, y) => x - y),
        d = {
          i,
          ax,
          aus,
          tan,
          cos,
          tv,
          bT: u[0],
          bF: o[0],
          a,
          a0: Math.min(...P.map(p => p.a0)),
          a1: Math.max(...P.map(p => p.a1)),
          lang: Math.abs(o[0] - u[0]) / cos,
          unter: b => u[1] + Math.abs(b - u[0]) * tan,
          pkt: (aa, b, z) => (ax === 'y' ? [b, aa, z] : [aa, b, z]),
          n: ax === 'y' ? [aus, 0] : [0, aus], // outwards at the eaves
          l: ax === 'y' ? [0, 1] : [1, 0], // along the ridge
        };
      d.k = ax === 'y' ? (aus > 0 ? 'r' : 'l') : aus > 0 ? 'v' : 'h';
      d.name = { r: 'rechts', l: 'links', v: 'vorn', h: 'hinten' }[d.k];
      d.grad = (Math.atan(tan) * 180) / Math.PI;
      return d;
    });
  }
  const TRAEGER = ['Rähm', 'Fußpfette', 'Verandarähm', 'Pfette', 'Streichbalken', 'Dachpfette', 'Zange'];
  // x: { auf: „dem Rähm“, beide: „beide Rähme“, boden: the height temporary props under the ridge stand on, rueck: high at the back }
  function dachstuhl(W, x) {
    const { B } = W,
      D = dachflaechen(B);
    if (!D.length) return D;
    const glas = W.sieh('Sparren')[0].m === 'trim',
      paar = D.length === 2,
      d0 = D[0],
      tr = B.parts.filter(p => TRAEGER.includes(p.bt)),
      trh = tr.map(huelle),
      traegt = p => {
        const h = huelle(p);
        return tr.filter((q, i) => fern(h, trh[i]) <= 0.03 && abstand(p, q) <= 0.03).length;
      },
      R = D.map(d =>
        W.nimm('Sparren', d.i)
          .sort((a, b) => a.a0 - b.a0)
          .map((p, i) => ({ p, i, fest: traegt(p) >= (paar ? 1 : 2) }))
      ),
      nS = R.reduce((s, L) => s + L.length, 0),
      fest = R[0].filter(q => q.fest),
      flug = R[0].filter(q => !q.fest),
      teil = (d, q) =>
        (q.t =
          q.t ||
          W.teil(`sparren-${paar ? d.k : ''}${q.i + 1}`, `Sparren ${paar ? d.name + ' ' : ''}${q.i + 1}`, [q.p])),
      qs = `6 × ${Math.round(d0.tv * d0.cos * 100)}`,
      S = W.platz.saege,
      zR = d0.unter(d0.bF), // the rafters' underside at the ridge
      amFuss = (d, q, u = 0.12) => {
        const b = d.bT - d.aus * u;
        return d.pkt((q.p.a0 + q.p.a1) / 2, b, d.unter(b) + d.tv / 2);
      },
      amFirst = (d, q) => d.pkt((q.p.a0 + q.p.a1) / 2, d.bF + d.aus * 0.05, zR + d.tv / 2);
    // ---- king posts (or two props under an open roof), a batten along the ridge
    if (paar) {
      const G = W.nimm('Giebelpfosten'),
        X = film(),
        T = W.leute(2),
        ai = d0.ax === 'y' ? 1 : 0;
      let Gt,
        am,
        zo = zR - 0.02;
      if (G.length) {
        G.sort((p, q) => mitte(huelle(p))[ai] - mitte(huelle(q))[ai]);
        Gt = G.map((p, i) =>
          W.teil(
            'giebelpfosten-' + (i + 1),
            'Giebelpfosten ' + (i ? (ai ? 'vorn' : 'rechts') : ai ? 'hinten' : 'links'),
            [p]
          )
        );
        am = G.map(p => mitte(huelle(p))[ai]);
        zo = huelleVon(G)[5];
      } else {
        am = [fest[0], fest[fest.length - 1]].map((q, i) =>
          q ? (q.p.a0 + q.p.a1) / 2 + (i ? -0.12 : 0.12) : i ? 0.5 : -0.5
        );
        Gt = am.map((a, i) => {
          const c = d0.pkt(a, 0, 0);
          return W.teil(
            'hilfsstuetze-' + (i + 1),
            'Hilfsstütze ' + (i + 1),
            [
              box('holz', c[0] - 0.035, c[0] + 0.035, c[1] - 0.035, c[1] + 0.035, x.boden || 0, zo, 'z'),
              // two sloping feet, so that it stands alone
              stab([c[0] + 0.62, c[1], (x.boden || 0) + 0.04], [c[0] + 0.045, c[1], (x.boden || 0) + 1.05]),
              stab([c[0], c[1] + 0.62, (x.boden || 0) + 0.04], [c[0], c[1] + 0.045, (x.boden || 0) + 1.05]),
            ],
            { hilf: 'first', lager: 'holz' }
          );
        });
      }
      const setzt = [...Gt];
      Gt.forEach((t, i) => {
        const c = halt(t)[0],
          n = [d0.l[0] * (i ? -1 : 1), d0.l[1] * (i ? -1 : 1)];
        if (i === 0) bringen(X, t, T, n);
        else X.mal(griff(T[0], 'setzen', c, n, { teil: t.id, mit: schwer(t) ? T[1] : null, n2: [-n[0], -n[1]] }));
        X.mal(griff(T[0], 'schrauben', [c[0], c[1], huelle(t.p[0])[4] + 0.05], n), griff(T[1], 'wasserwaage', c, d0.n));
      });
      if (!glas) {
        const p0 = d0.pkt(am[0] - 0.05, -0.02, 0),
          p1 = d0.pkt(am[1] + 0.05, 0.02, 0),
          Lt = W.teil(
            'firstlatte',
            'Latte am First',
            [box('schal', p0[0], p1[0], p0[1], p1[1], zo, zo + 0.02, d0.ax)],
            { hilf: 'first', lager: 'holz' }
          );
        setzt.push(Lt);
        X.mal(
          griff(T[0], 'legen', d0.pkt(am[0], 0, zo + 0.01), [d0.l[0], d0.l[1]], {
            teil: Lt.id,
            mit: T[1],
            an2: d0.pkt(am[1], 0, zo + 0.01),
            n2: [-d0.l[0], -d0.l[1]],
          })
        );
      }
      const h = huelleVon(Gt.map(t => t.p[0]));
      W.schritt(
        G.length ? 'giebelpfosten' : 'hilfsstuetzen',
        4,
        (G.length ? TX.giebelpfosten : TX.hilfsstuetzen)({
          l: h[5] - h[4],
          latte: !glas,
          schraeg: Math.hypot(d0.bT * 1 - d0.aus * (x.ueb || 0), 0) / d0.cos,
        }),
        {
          setzt,
          film: X,
          minuten: 40,
        }
      );
    }
    // ---- the pattern
    {
      const X = film(),
        T = W.leute(3),
        w = W.teil(
          'musterholz',
          'Sparren auf den Böcken',
          [box('holz', S[0] - 1.25, S[0] + 1.25, S[1] - 0.03, S[1] + 0.03, 0.76, 0.88, 'x')],
          { hilf: 'muster' }
        ),
        s1 = [S[0] + 0.95, S[1], 0.88];
      bringen(X, w, T, [0, 1], { art: 'legen' });
      X.mal(griff(T[1], 'messen', [S[0] - 0.4, S[1], 0.88], [0, -1], { ort: 'saege' }));
      X.mal(
        griff(T[0], 'saegen', s1, [0, 1], { ort: 'saege', dauer: 8 }),
        griff(T[1], 'halten', [S[0] - 0.8, S[1], 0.85], [0, -1], { ort: 'saege', dauer: 8 })
      );
      W.schritt(
        'sparren-saegen',
        4,
        TX.sparrenSaegen({
          paar,
          q: qs,
          l: laengstes([R[0][0].p]).l,
          neig: d0.grad,
          n: nS,
          steig: Math.abs(d0.unter(d0.bF - 0) - d0.unter(d0.bT)) * (x.spann ? x.spann / Math.abs(d0.bF - d0.bT) : 1),
          flach: W.o.dach === 'flach',
          rueck: x.rueck,
          glas,
          auf: x.beide,
        }),
        { setzt: [w], film: X, minuten: 30 + nS * 8 }
      );
    }
    // ---- glass: the ridge purlin first, on wedges
    const FP = W.nimm('Firstpfette');
    if (FP.length && paar) {
      const X = film(),
        T = W.leute(3),
        t = W.teil('firstpfette', 'Firstpfette', FP),
        hp = huelleVon(FP),
        ai = d0.ax === 'y' ? 1 : 0,
        posts = W.teile.filter(e => e.id.startsWith('giebelpfosten')),
        K = posts.map((e, i) => {
          const h = huelleVon(e.p);
          return W.teil(
            'keil-' + (i + 1),
            'Hartholzkeil ' + (i + 1),
            [box('holz', h[0], h[1], h[2], h[3], h[5], hp[4], 'z')],
            { hilf: 'keil', kg: 0.3, lager: 'klein' }
          );
        });
      X.mal(
        K.map((k, i) =>
          griff(T[i], 'legen', mitte(huelle(k.p[0])), [d0.l[0] * (i ? -1 : 1), d0.l[1] * (i ? -1 : 1)], { teil: k.id })
        )
      );
      const [a, b] = stoss(t);
      bringen(X, t, T, d0.n, { an: lerp(a, b, 0.15), an2: lerp(a, b, 0.85), n2: d0.n });
      X.mal(
        griff(T[2], 'wasserwaage', mitte(hp), d0.n),
        griff(T[0], 'schrauben', lerp(a, b, 0.05), d0.n),
        griff(T[1], 'schrauben', lerp(a, b, 0.95), d0.n)
      );
      W.schritt('firstpfette', 4, TX.firstpfetteGlas({ l: hp[2 * ai + 1] - hp[2 * ai], kg: t.kg }), {
        setzt: [...K, t],
        nimmt: W.weg('muster'),
        film: X,
        minuten: 45,
      });
    }
    // ---- rafters: the outer ones exactly, the rest fast
    const setzePaare = (X, T, I, schnell) => {
      const out = [];
      I.forEach((ix, k) => {
        const q = D.map((d, j) => ({ d, q: R[j][ix], t: teil(d, R[j][ix]) })),
          sch = schnell || k > 0,
          dr = sch ? 3 : 5,
          zu = q.some(e => schwer(e.t));
        if (k === 0 && !schnell)
          q.forEach((e, j) =>
            bringen(X, e.t, j ? [T[1], T[3] != null ? T[3] : T[2]] : [T[0], T[2]], e.d.n, {
              an: amFuss(e.d, e.q),
              an2: amFirst(e.d, e.q),
              n2: e.d.l,
            })
          );
        else
          X.mal(
            q.map((e, j) =>
              griff(T[j], 'setzen', amFuss(e.d, e.q), e.d.n, {
                teil: e.t.id,
                mit: zu ? T[j + 2] : null,
                an2: amFirst(e.d, e.q),
                n2: j ? e.d.l : [-e.d.l[0], -e.d.l[1]],
                dauer: 3,
                schnell: true,
              })
            )
          );
        X.mal(
          q.map((e, j) => griff(T[j], 'schrauben', amFuss(e.d, e.q), e.d.n, { dauer: dr - 1, schnell: sch })),
          griff(T[2], 'schrauben', amFirst(q[0].d, q[0].q), d0.l, { dauer: dr - 1, schnell: sch })
        );
        out.push(...q.map(e => e.t));
      });
      return out;
    };
    const setzePult = (X, T, I, schnell) => {
      const d = d0,
        out = [];
      I.forEach((ix, k) => {
        const q = R[0][ix],
          t = teil(d, q),
          oben = d.pkt((q.p.a0 + q.p.a1) / 2, d.bF + d.aus * 0.3, d.unter(d.bF + d.aus * 0.3) + d.tv / 2),
          no = x.innenOben ? d.n : [-d.n[0], -d.n[1]],
          sch = schnell || k > 0;
        if (!sch) bringen(X, t, T, d.n, { an: amFuss(d, q), an2: oben, n2: no });
        else
          X.mal(
            griff(T[0], 'setzen', amFuss(d, q), d.n, {
              teil: t.id,
              mit: T[1],
              an2: oben,
              n2: no,
              dauer: 3,
              schnell: true,
            })
          );
        X.mal(
          griff(T[0], 'schrauben', amFuss(d, q), d.n, { dauer: sch ? 3 : 4, schnell: sch }),
          griff(T[1], 'schrauben', oben, no, { dauer: sch ? 3 : 4, schnell: sch })
        );
        out.push(t);
      });
      return out;
    };
    const ix = fest.map(q => q.i),
      rand = ix.length > 1 ? [ix[0], ix[ix.length - 1]] : ix,
      innenI = ix.slice(1, -1),
      ab = R[0].length > 1 ? d0.a[1] - d0.a[0] : 0.6,
      og = flug.length ? Math.min(...flug.map(q => q.p.a0)) : 0;
    if (rand.length) {
      const X = film(),
        T = W.leute(4),
        L = paar ? setzePaare(X, T, rand, false) : setzePult(X, T, rand, false);
      W.schritt(
        paar ? 'sparren-1' : 'sparren-rand',
        4,
        paar ? TX.erstesPaar({ glas, auf: x.auf }) : TX.pultRand({ ueb: x.ueb || 0 }),
        { setzt: L, nimmt: [...W.weg('muster'), ...W.weg('keil')], film: X, minuten: 60 }
      );
    }
    if (innenI.length) {
      const X = film(),
        T = W.leute(4),
        L = paar ? setzePaare(X, T, innenI, true) : setzePult(X, T, innenI, true);
      X.mal(griff(T[3], 'messen', amFuss(d0, R[0][innenI[0]], 0.05), d0.n));
      W.schritt(
        'sparren-2',
        4,
        (paar ? TX.weiterePaare : TX.pultRest)({ n: innenI.length, ab, glas, offen: x.offen }),
        {
          setzt: L,
          film: X,
          minuten: 30 + innenI.length * (paar ? 25 : 15),
        }
      );
      if (paar && !glas)
        W.annahme(
          `Sparrenpaare schieben ${x.offen ? 'ihre Auflager' : 'die Wände'} auseinander. Waagerechte Bretter als Zangen halten sie zusammen, sie sind nicht gezeichnet. Im Zweifel einen Zimmermann fragen.`
        );
    }
    // ---- glass: the bars at mid-height
    const Q = W.nimm('Querholz');
    if (Q.length) {
      const X = film(),
        T = W.leute(3),
        Qt = Q.map((p, i) => W.teil('querholz-' + (i + 1), Q.length > 1 ? 'Querholz ' + D[i].name : 'Querholz', [p]));
      serie(X, Qt, T, {
        art: 'setzen',
        fest: 'haemmern',
        n: (t, i) => [-D[i].l[0], -D[i].l[1]],
        n2: (t, i) => D[i].l,
        an: stoss,
      });
      W.schritt('querholz', 4, TX.querholz({ n: Q.length, l: laengstes([Q[0]]).l }), {
        setzt: Qt,
        film: X,
        minuten: 60 * Q.length,
      });
    }
    // ---- the rafters outside the walls: hung from battens across the others (under glass: from purlin and bars)
    if (flug.length) {
      const X = film(),
        T = W.leute(4),
        L = [],
        anz = glas ? 0 : paar ? 1 : 2;
      if (anz)
        D.forEach(d => {
          for (let j = 0; j < anz; j++) {
            const b = d.bT + (d.bF - d.bT) * (anz === 1 ? 0.62 : j ? 0.8 : 0.3),
              s = Math.sin(Math.atan(d.tan)),
              nn = d.ax === 'y' ? [d.aus * s, 0, d.cos] : [0, d.aus * s, d.cos],
              z = d.unter(b) + d.tv,
              e = a => d.pkt(a, b, z).map((v, i) => r3(v + nn[i] * 0.013));
            L.push(
              W.teil(
                'montagelatte-' + (L.length + 1),
                'Montagelatte ' + (L.length + 1),
                [{ t: 'stab', m: 'schal', von: e(d.a0 - 0.02), bis: e(d.a1 + 0.02), q: [0.08, 0.024], n: nn.map(r3) }],
                {
                  hilf: 'latte',
                  lager: 'holz',
                }
              )
            );
          }
        });
      if (L.length) serie(X, L, T, { art: 'legen', n: [-d0.l[0], -d0.l[1]], n2: d0.l, an: stoss });
      const fl = flug.flatMap(q => D.map((d, j) => ({ d, q: R[j][q.i], t: teil(d, R[j][q.i]) })));
      fl.forEach((e, i) => {
        const n = e.q.i === 0 ? [-e.d.l[0], -e.d.l[1]] : e.d.l,
          mi = (e.d.bT + e.d.bF) / 2,
          [a, b] = [0.25, 0.75].map(u => {
            const bb = e.d.bT + (e.d.bF - e.d.bT) * u;
            return e.d.pkt((e.q.p.a0 + e.q.p.a1) / 2, bb, e.d.unter(bb) + e.d.tv / 2);
          });
        void mi;
        X.mal(
          griff(T[0], 'setzen', a, n, { teil: e.t.id, mit: T[1], an2: b, n2: n, dauer: i ? 3 : 5, schnell: i > 0 }),
          griff(T[2], 'schrauben', b, n, { dauer: i ? 3 : 5, schnell: i > 0 })
        );
      });
      W.schritt(
        'randsparren',
        4,
        TX.flugsparren({
          n: fl.length,
          latten: L.length,
          ueb: Math.abs(x.ueb || 0) || Math.abs(og),
          l: d0.a1 - d0.a0,
          first: FP.length > 0,
          offen: x.offen,
        }),
        {
          setzt: [...L, ...fl.map(e => e.t)],
          nimmt: W.weg('pfostenstuetze'),
          film: X,
          minuten: 30 + fl.length * 10,
        }
      );
    }
    return D;
  }
  // x: { ueb: overhang at the gables, an: at a wall }
  function dachhaut(W, D, x) {
    if (!D || !D.length) return;
    const { o, B } = W,
      d0 = D[0],
      seiten = D.length,
      deck = (W.sieh('Deckung')[0] || { m: 'dach_pappe' }).m.slice(5),
      glas = deck === 'glas',
      kgm2 = deckKg(deck),
      nl = [-d0.l[0], -d0.l[1]],
      // boards, rows, sheets that run along the ridge: held at their two ends, one stands at each gable
      quer = { n: nl, n2: d0.l, an: stoss },
      // strips of a face from the eaves up, about b wide (measured on the slope)
      streifen = (P, d, b) => {
        const h = huelleVon(P),
          i = d.ax === 'y' ? 0 : 2,
          n = Math.max(1, Math.round((h[i + 1] - h[i]) / d.cos / b)),
          G = [];
        for (let k = 1; k < n; k++) G.push(h[i] + ((h[i + 1] - h[i]) * k) / n);
        const R = bahnen(P, d.ax === 'y' ? 'x' : 'y', G);
        return d.aus > 0 ? R.reverse() : R;
      },
      wechsel = L => {
        const out = [];
        for (let i = 0; i < Math.max(...L.map(l => l.length)); i++) for (const l of L) if (l[i]) out.push(l[i]);
        return out;
      },
      nm = d => (seiten > 1 ? d.name + ' ' : ''),
      kk = d => (seiten > 1 ? d.k : ''),
      L0 = d0.a1 - d0.a0;
    let m2 = 0;
    // ---- sheathing
    const Sp = D.map(d => W.nimm('Dachschalung', d.i));
    if (Sp.some(P => P.length)) {
      const R = D.map((d, i) => {
          m2 += d.lang * (d.a1 - d.a0);
          return streifen(Sp[i], d, 0.15 * W.breit).map((p, j) =>
            W.teil(`dachbrett-${kk(d)}${j + 1}`, `Dachbrett ${nm(d)}${j + 1}`, p)
          );
        }),
        alle = wechsel(R),
        n1 = Math.min(alle.length, seiten > 1 ? 4 : 3),
        // (boards as they really are, whatever the packages)
        nG = seiten * anzahl(0, d0.lang, 0.15),
        breite = (d0.lang * seiten) / nG;
      let X = film(),
        T = W.leute(4);
      serie(X, alle.slice(0, n1), T, Object.assign({ fest: 'haemmern', pruef: 'schauen' }, quer));
      W.schritt(
        'dachschalung-1',
        5,
        TX.schalungStart({
          seiten,
          b: breite,
          l: laengstes(alle[0].p).l,
          ueb: x.ueb,
          m2,
          n: nG,
          sparren: d0.a.length,
        }),
        { setzt: alle.slice(0, n1), film: X, minuten: 40 }
      );
      if (alle.length > n1) {
        X = film();
        T = W.leute(4);
        serie(X, alle.slice(n1), T, Object.assign({ fest: 'haemmern', schnell: true }, quer));
        const la = [...W.hilf.values()].filter(v => v === 'latte').length;
        W.schritt(
          'dachschalung-2',
          5,
          TX.schalungRest({ seiten, n: Math.round((nG * (alle.length - n1)) / alle.length), latten: la }),
          {
            setzt: alle.slice(n1),
            nimmt: [...W.weg('latte'), ...W.weg('first')],
            film: X,
            minuten: 20 + (alle.length - n1) * 7,
          }
        );
      }
    } else for (const d of D) m2 += d.lang * (d.a1 - d.a0);
    // ---- the boards round the edge
    const rand = () => {
      const O = W.nimm('Ortgangbrett'),
        Tb = W.nimm('Traufbrett');
      if (!O.length && !Tb.length) return;
      const X = film(),
        T = W.leute(3),
        ai = d0.ax === 'y' ? 1 : 0,
        Tt = Tb.map((p, i) =>
          W.teil(
            'traufbrett-' + (i + 1),
            p.bg === 'oben' ? 'Traufbrett oben' : 'Traufbrett' + (seiten > 1 ? ' ' + D[i].name : ''),
            [p]
          )
        ),
        Ot = O.map((p, i) => W.teil('windbrett-' + (i + 1), 'Windbrett ' + (i + 1), [p])),
        bi = 1 - ai,
        aus = t => {
          const c = mitte(huelleVon(t.p))[bi] - (d0.bT + (seiten > 1 ? -d0.bT : d0.bF)) / 2;
          return d0.ax === 'y' ? [Math.sign(c) || 1, 0] : [0, Math.sign(c) || 1];
        },
        ga = t => (mitte(huelleVon(t.p))[ai] > (d0.a0 + d0.a1) / 2 ? d0.l : nl);
      if (Tt.length) serie(X, Tt, T, { art: 'setzen', n: aus, n2: (t, i) => aus(Tt[i]) });
      if (Ot.length) serie(X, Ot, T, { art: 'setzen', schnell: true, n: ga, n2: (t, i) => ga(Ot[i]) });
      W.schritt(
        'randbretter',
        5,
        TX.randbretter({
          lt: Tb.length ? laengstes([Tb[0]]).l : 0,
          lo: O.length ? laengstes([O[0]]).l : 0,
          nt: Tb.length,
          no: O.length,
          neig: d0.grad,
        }),
        {
          setzt: [...Tt, ...Ot],
          film: X,
          minuten: 30 + (Tb.length + O.length) * 15,
        }
      );
    };
    if (!glas) rand();
    // ---- the roofing
    const C = D.map(d => W.nimm('Deckung', d.i)),
      am = (d, a, u) => {
        const b = d.bT + (d.bF - d.bT) * u;
        return d.pkt(a, b, d.unter(b) + d.tv + 0.03);
      },
      traufe = { n: (t, i) => t.d_.n, n2: t => t.d_.n }; // sheets up the slope: pushed up from the eaves
    void traufe;
    // sheets up the slope: two people at the eaves
    const hoch = (X, L, T, seite, fest) => {
      L.forEach((t, i) => {
        const d = seite(t),
          h = huelleVon(t.p),
          ai = d.ax === 'y' ? 1 : 0,
          a = [h[2 * ai] * 0.75 + h[2 * ai + 1] * 0.25, h[2 * ai] * 0.25 + h[2 * ai + 1] * 0.75],
          p1 = am(d, a[0], 0.03),
          p2 = am(d, a[1], 0.03),
          y = { teil: t.id, mit: schwer(t) ? T[1] : null, an2: p2, n2: d.n };
        if (i === 0) {
          X.mal(griff(T[0], 'holen', p1, d.n, y));
          X.mal(griff(T[0], 'tragen', p1, d.n, y));
        }
        X.mal(griff(T[0], 'legen', p1, d.n, Object.assign(i ? { dauer: 2, schnell: true } : { dauer: 5 }, y)));
        X.mal(
          griff(T[0], fest, p1, d.n, { dauer: i ? 3 : 4, schnell: i > 0 }),
          griff(T[1], fest, p2, d.n, { dauer: i ? 3 : 4, schnell: i > 0 }),
          i > 0 && T[2] != null ? griff(T[2], 'schauen', am(d, d.a0, 0.5), nl, { dauer: 2, schnell: true }) : null
        );
      });
    };
    if (C.some(P => P.length)) {
      const sd = new Map(); // component → its face
      const mach = (d, P, i, name, xx) => {
        const t = W.teil(`deckung-${kk(d)}${i + 1}`, `${name} ${nm(d)}${i + 1}`, P, xx);
        sd.set(t.id, d);
        return t;
      };
      if (deck === 'glas') {
        // a pane from rafter to rafter
        const L = wechsel(
            D.map((d, i) =>
              bahnen(C[i], d.ax, d.a.slice(1, -1)).map((p, j) => mach(d, p, j, 'Dachscheibe', { m: 'dach_glas' }))
            )
          ),
          mi = Math.min(1, L.length - 1),
          b = Math.round(massVon(L[mi].p)[1]) / 100;
        let X = film(),
          T = W.leute(3);
        hoch(X, L.slice(0, 1), T, t => sd.get(t.id), 'schrauben');
        W.schritt('dachscheibe-1', 5, TX.glasdach1({ b, l: laengstes(L[0].p).l, kg: L[0].kg }), {
          setzt: L.slice(0, 1),
          film: X,
          minuten: 45,
        });
        if (L.length > 1) {
          X = film();
          T = W.leute(3);
          hoch(X, L.slice(1), T, t => sd.get(t.id), 'schrauben');
          W.schritt('dachscheiben', 5, TX.glasdach2({ n: L.length - 1, l: laengstes(L[0].p).l, seiten }), {
            setzt: L.slice(1),
            film: X,
            minuten: 30 + L.length * 20,
          });
        }
        W.annahme(
          'Dachglas ist Verbundsicherheitsglas, zwei Scheiben von 4 mm mit Folie. Dicke und Auflager prüft ein Statiker oder der Glaser.'
        );
        rand();
      } else if (deck === 'gruen') {
        // layers: the membrane, fleece and drainage, substrate, the sedum in mats
        const q = (s, t, w) => [s[0] + (t[0] - s[0]) * w, s[1] + (t[1] - s[1]) * w],
          lage = (P, u, v, m) =>
            P.map(p => {
              const [a, b, c, e] = p.poly;
              return Object.assign({}, p, { m, poly: [q(a, e, u), q(b, c, u), q(b, c, v), q(a, e, v)] });
            }),
          mats = Math.max(2, Math.round(L0));
        for (const [id, name, u, v, m, n, text, art, kgq] of [
          ['abdichtung', 'Dichtbahn', 0, 0.1, 'dach_pappe', 1, TX.gruenDicht, 'abziehen', 3],
          ['draenung', 'Vlies und Dränplatten', 0.1, 0.3, 'dach_blech', 2, TX.gruenDraen, 'schneiden', 2],
          ['substrat', 'Substrat', 0.3, 0.86, 'erde', Math.min(4, mats), TX.gruenSubstrat, 'abziehen', 60],
          ['sedum', 'Sedummatte', 0.86, 1, 'dach_gruen', mats, TX.gruenSedum, 'giessen', 25],
        ]) {
          const X = film(),
            T = W.leute(3),
            t = wechsel(
              D.map((d, i) =>
                bahnen(lage(C[i], u, v, m), d.ax, raster(d.a0 - 0.03, d.a1 + 0.03, (L0 + 0.06) / n)).map((p, j, A) => {
                  const e = W.teil(
                    `${id}${seiten > 1 ? '-' + d.k : ''}${A.length > 1 ? '-' + (j + 1) : ''}`,
                    `${name}${seiten > 1 ? ' ' + d.name : ''}${A.length > 1 ? ' ' + (j + 1) : ''}`,
                    p,
                    {
                      kg: (d.lang * (L0 + 0.06) * kgq) / A.length,
                      mass: null,
                      lager: id === 'substrat' ? 'schuett' : 'platten',
                    }
                  );
                  sd.set(e.id, d);
                  return e;
                })
              )
            );
          hoch(X, t, T, e => sd.get(e.id), art);
          W.schritt(id, 5, text({ m2, kgm2, rand: 2 * (d0.lang + L0) }), {
            setzt: t,
            film: X,
            minuten: 30 + m2 * 8,
          });
        }
        W.annahme(
          'Vlies, Dränplatten und Kiesstreifen des Gründachs sind als dünne Lagen gezeichnet, die Mengen sind gerechnet.'
        );
      } else {
        // the layer under it: no part of the model, but nobody may forget it
        const b = { schindel: 0.145, pappe: 0.9, ziegel: 0.34 }[deck],
          laengs = b != null, // rows along the eaves
          R = D.map((d, i) =>
            (laengs
              ? streifen(C[i], d, b * (deck === 'schindel' && W.stufe > 1 ? (W.stufe > 3 ? 3 : 2) : 1))
              : bahnen(C[i], d.ax, raster(d.a0 - 0.03, d.a1 + 0.03, deck === 'blech' ? 0.53 : 0.8))
            ).map((p, j) => {
              const l = laengstes(p).l,
                k = Math.round(kante(p[0].poly) * 100),
                w = Math.round((p[0].a1 - p[0].a0) * 100);
              return mach(
                d,
                p,
                j,
                {
                  schindel: 'Schindelreihe',
                  pappe: 'Bahn Dachpappe',
                  ziegel: 'Ziegelreihe',
                  blech: 'Blechbahn',
                  well: 'Wellblechtafel',
                }[deck],
                {
                  mass: laengs ? [deck === 'ziegel' ? 4 : 0.4, k, Math.round(l * 100)] : [0.1, w, k],
                }
              );
            })
          );
        if (deck !== 'well') {
          const X = film(),
            T = W.leute(3);
          [0.15, 0.45, 0.75].forEach((u, i) =>
            X.mal(
              griff(T[0], 'legen', am(d0, d0.a0, u), nl, {
                mit: T[1],
                an2: am(d0, d0.a1, u),
                n2: d0.l,
                dauer: i ? 4 : 6,
                schnell: i > 0,
              }),
              griff(T[2], 'haemmern', am(d0, (d0.a0 + d0.a1) / 2, 0.03), d0.n, { dauer: i ? 4 : 6, schnell: i > 0 })
            )
          );
          W.schritt(
            'unterlage',
            5,
            TX.unterlage({ deck, m2, lt: L0 * seiten, seiten, ab: 0.34, reihen: R[0].length }),
            { setzt: [], film: X, minuten: 30 + m2 * (deck === 'ziegel' ? 14 : 5) }
          );
        }
        const X = film(),
          T = W.leute(deck === 'ziegel' ? 4 : 3),
          L = wechsel(R);
        if (laengs)
          serie(X, L, T, Object.assign({ fest: deck === 'ziegel' ? 'klopfen' : 'haemmern', pruef: 'messen' }, quer));
        else hoch(X, L, T, t => sd.get(t.id), deck === 'blech' ? 'klopfen' : 'schrauben');
        const e0 = laengstes(R[0][0].p);
        W.schritt(
          'deckung',
          5,
          TX.decken({
            deck,
            n: laengs ? anzahl(0, d0.lang, b) : R[0].length,
            seiten,
            b: laengs ? d0.lang / anzahl(0, d0.lang, b) : (L0 + 0.06) / R[0].length,
            l: deck === 'blech' || deck === 'well' ? kante(R[0][0].p[0].poly) : e0.l,
            m2,
            kgm2,
          }),
          { setzt: L, film: X, minuten: 30 + m2 * { schindel: 25, pappe: 12, blech: 30, well: 12, ziegel: 25 }[deck] }
        );
      }
    }
    // ---- ridge, valley, the joint at the house
    const Fi = W.nimm('Firstabdeckung');
    if (Fi.length) {
      const X = film(),
        T = W.leute(3),
        h = huelleVon(Fi),
        ai = d0.ax === 'y' ? 2 : 0,
        n = Math.max(1, Math.round(h[ai + 1] - h[ai])),
        L = bahnen(Fi, d0.ax, raster(h[ai], h[ai + 1], (h[ai + 1] - h[ai]) / n)).map((p, i) =>
          W.teil('first-' + (i + 1), 'Firststück ' + (i + 1), p, {
            kg: ((h[ai + 1] - h[ai]) / n) * 4,
            mass: [0.4, 20, Math.round(((h[ai + 1] - h[ai]) / n) * 100)],
          })
        );
      serie(X, L, T, {
        fest: deck === 'schindel' || deck === 'pappe' ? 'haemmern' : 'schrauben',
        n: (t, i) => (i < L.length / 2 ? nl : d0.l),
        an: t => [stoss(t)[0], stoss(t)[1]],
      });
      W.schritt('first', 5, TX.first({ deck, l: h[ai + 1] - h[ai] }), { setzt: L, film: X, minuten: 45 });
    }
    const Ke = W.nimm('Kehlrinne'),
      Wa = W.nimm('Wandanschluss'),
      Z = Ke.length ? Ke : Wa;
    if (Z.length) {
      const X = film(),
        T = W.leute(3),
        l = laengstes(Z).l,
        t = W.teil(Ke.length ? 'kehlrinne' : 'anschlussblech', Ke.length ? 'Kehlrinne' : 'Anschlussblech', Z, {
          kg: l * (Ke.length ? 3 : 1.6),
          mass: [0.1, Ke.length ? 60 : 28, Math.round(l * 100)],
        });
      serie(X, [t], T, Object.assign({}, quer));
      W.schritt('wandanschluss', 5, TX.wandanschluss({ l, kehle: Ke.length > 0 }), {
        setzt: [t],
        film: X,
        minuten: Ke.length ? 180 : 60,
      });
    }
    void o;
    void B;
  }
  // ---------------------------------------------------------------- the façade ----------------------------------------------------------------
  const flaechen = P =>
    P.reduce(
      (s, p) =>
        p.t === 'box' ? s + Math.max(p.a[1] - p.a[0], p.a[3] - p.a[2]) * (p.a[5] - p.a[4]) : s + inhalt(p.poly),
      0
    );
  // the boards of a wall below the roof: upright ones jointed every 15 cm (the battens' places), lying ones in rows of 14 cm
  function wandbretter(W, k) {
    const { run } = WAND[k],
      A = W.nimm('Schalung', k),
      I = W.nimm('Innenseite', k);
    if (!A.length) return { t: [], m2: 0, l: 0, n: 0 };
    const h = huelleVon(A),
      hochkant = W.o.wand === 'deckel',
      // (a block house's wall that is boarded before it stands takes its plank ends along)
      Q = W.nimm('Bohlenkopf', ['hl', 'hr'], p => k === 'h' && (p.a[0] > h[1] - 1e-6 || p.a[1] < h[0] + 1e-6)),
      G = hochkant ? fugen(h[run], h[run + 1], W.paket) : raster(h[4], h[5], 0.14 * W.paket),
      R = bahnen([...A, ...I, ...Q], hochkant ? (run === 0 ? 'x' : 'y') : 'z', G),
      t = R.map((p, i) =>
        W.teil(`brett-${k}${i + 1}`, `${hochkant ? 'Brett' : 'Brettreihe'} ${WAND[k].name} ${i + 1}`, p)
      );
    return {
      t,
      m2: flaechen(A),
      l: Math.max(...t.map(q => laengstes(q.p).l)),
      n: hochkant ? fugen(h[run], h[run + 1], 1).length + 1 : anzahl(h[4], h[5], 0.14),
    };
  }
  // the joints of upright boards: multiples of 15 cm, no sliver at the ends
  function fugen(lo, hi, paket) {
    const G = [];
    for (let i = Math.ceil((lo + 0.05) / 0.15), n = 0; i * 0.15 < hi - 0.05; i++, n++)
      if (n % paket === 0) G.push(i * 0.15);
    return G;
  }
  function giebelbretter(W, k) {
    const { run } = WAND[k],
      A = W.nimm('Giebelschalung', k),
      I = W.nimm('Giebelinnenseite', k);
    if (!A.length) return { t: [], m2: 0, l: 0, n: 0 };
    const h = huelleVon(A),
      hochkant = W.o.wand === 'deckel',
      R = bahnen(
        [...A, ...I],
        hochkant ? (run === 0 ? 'x' : 'y') : 'z',
        hochkant ? fugen(h[run] + 0.1, h[run + 1] - 0.1, W.paket) : raster(h[4], h[5], 0.14 * W.paket)
      ),
      t = R.map((p, i) =>
        W.teil(`giebelbrett-${k}${i + 1}`, `${hochkant ? 'Giebelbrett' : 'Giebelreihe'} ${WAND[k].name} ${i + 1}`, p)
      );
    return {
      t,
      m2: flaechen(A),
      l: Math.max(...t.map(q => laengstes(q.p).l)),
      h: h[5] - h[4],
      n: hochkant ? fugen(h[run] + 0.1, h[run + 1] - 0.1, 1).length + 1 : anzahl(h[4], h[5], 0.14),
    };
  }
  // two walls at once: one on each, whoever is free fixes; long boards by two pairs
  function doppelt(X, A, B, T, na, nb, x = {}) {
    const fest = x.fest || 'schrauben',
      zwei = T.length > 3 && [...A, ...B].some(schwer),
      f = (w, t, n) => t && griff(w, fest, stoss(t)[0], n, { dauer: 2, schnell: true }),
      setz = (t, n, w, m) =>
        t &&
        griff(w, 'setzen', halt(t)[0], n, {
          teil: t.id,
          mit: zwei ? m : null,
          an2: halt(t)[1],
          n2: n,
          dauer: 3,
          schnell: true,
        });
    for (let i = 0; i < Math.max(A.length, B.length); i++) {
      const a = A[i],
        b = B[i],
        erst = i === 0 && a && !x.schnell;
      if (erst) bringen(X, a, T, na);
      if (zwei) {
        X.mal(erst ? null : setz(a, na, T[0], T[1]), setz(b, nb, T[2], T[3]));
        if (i % 3 === 0) X.mal(f(T[0], a, na), f(T[2], b, nb));
        continue;
      }
      X.mal(
        erst ? f(T[0], a, na) : setz(a, na, T[0]),
        setz(b, nb, T[1]),
        i > 0 && T[2] != null ? f(T[2], A[i - 1], na) : null,
        i > 0 && T[3] != null ? f(T[3], B[i - 1], nb) : null
      );
    }
    X.mal(f(T[0], A[A.length - 1], na), f(T[zwei ? 2 : 1], B[B.length - 1], nb));
  }
  function fassade(W, an) {
    const { o } = W,
      glas = o.wand === 'glas',
      OE = oeffnungen(W),
      hat = ks =>
        OE.F.some(q => ks.includes(q.k)) || OE.T.some(q => ks.includes(q.k) && !(q.k === 'v' && q.nr === '0')),
      pult = o.dach !== 'sattel',
      rueck = W.T0.anbau === 'raum' && pult,
      g0 = W.sieh('Giebelschalung')[0],
      neig = dachflaechen(W.B)[0] ? dachflaechen(W.B)[0].grad : 0,
      farbe = GBKAT.FARBEN.find(f => f.id === o.farbe) || GBKAT.FARBEN[0],
      S = W.platz.saege,
      offen = flaechen(
        [...W.sieh('Schalung'), ...W.sieh('Giebelschalung')].filter(p => !(an && p.bt === 'Schalung' && p.bg === 'h'))
      );
    if (glas) return glashaus(W, an);
    // ---- paint first: on the trestles, all round
    if (farbe.id !== 'natur') {
      const X = film(),
        T = W.leute(3),
        w = W.teil(
          'streichholz',
          'Bretter auf den Böcken',
          [-0.17, 0, 0.17].map(y =>
            box(
              o.wand === 'deckel' ? 'fassV' : 'fassH',
              S[0] - 1.05,
              S[0] + 1.05,
              S[1] + y - 0.07,
              S[1] + y + 0.07,
              0.76,
              0.78,
              'x'
            )
          ),
          { hilf: 'streichen', kg: 9 }
        );
      bringen(X, w, T, [0, 1], { art: 'legen' });
      X.mal(
        griff(T[0], 'streichen', [S[0] - 0.5, S[1] + 0.1, 0.79], [0, 1], { ort: 'saege', dauer: 7 }),
        griff(T[1], 'streichen', [S[0] + 0.5, S[1] - 0.1, 0.79], [0, -1], { ort: 'saege', dauer: 7 })
      );
      X.mal(griff(T[2], 'schauen', [S[0] + 1.0, S[1], 0.79], [1, 0], { ort: 'saege' }));
      W.schritt('anstrich', 6, TX.anstrich({ farbe: farbe.id, name: farbe.name, m2: offen }), {
        setzt: [w],
        film: X,
        minuten: 30 + offen * (farbe.id === 'schwarz' ? 12 : 8),
        warten: farbe.id === 'schwarz' ? 1 : 12,
      });
    }
    const weg = [];
    if (o.wand === 'block') {
      // course by course all round
      const K = ['h', 'l', 'r', 'v'].filter(k => W.sieh('Schalung', k).length && !(an && k === 'h')),
        A = new Map(K.map(k => [k, [...W.nimm('Schalung', k), ...W.nimm('Innenseite', k)]])),
        hx = W.o.w / 2;
      for (const p of W.nimm('Bohlenkopf')) {
        const quer = p.a[0] > hx - 1e-6 || p.a[1] < -hx + 1e-6,
          k = quer ? p.bg[0] : p.bg[1];
        (A.get(k) || A.get(p.bg[1])).push(p);
      }
      const alle = [...A.values()].flat(),
        h = huelleVon(alle.filter(p => p.bt === 'Schalung')),
        G = raster(h[4], h[5], 0.14 * W.paket),
        L = [-INF, ...G, INF],
        runden = [];
      let m2 = 0;
      for (const k of K) m2 += flaechen(A.get(k).filter(p => p.bt === 'Schalung'));
      for (let i = 0; i + 1 < L.length; i++) {
        const r = K.map(k => ({
          k,
          p: A.get(k)
            .map(p => scheibe(p, 'z', L[i], L[i + 1]))
            .filter(Boolean),
        }))
          .filter(q => q.p.length)
          .map(q => ({ k: q.k, t: W.teil(`bohle-${q.k}${i + 1}`, `Bohle ${WAND[q.k].name} ${i + 1}`, q.p) }));
        if (r.length) runden.push(r);
      }
      const seite = new Map(runden.flat().map(q => [q.t.id, WAND[q.k].n])),
        b = G.length ? G[0] - h[4] : 0.14;
      let X = film(),
        T = W.leute(4);
      serie(
        X,
        runden[0].map(q => q.t),
        T,
        { art: 'setzen', fest: 'klopfen', pruef: 'wasserwaage', n: t => seite.get(t.id) }
      );
      W.schritt('bohlen-1', 6, TX.blockErste({ m2, b }), {
        setzt: runden[0].map(q => q.t),
        nimmt: W.weg('streichen'),
        film: X,
        minuten: 45,
      });
      const rest = runden
        .slice(1)
        .flat()
        .map(q => q.t);
      if (rest.length) {
        X = film();
        T = W.leute(4);
        for (let i = 0; i < rest.length; i += 2) {
          const f = (t, a, b2) => {
            const [p, q] = halt(t),
              n = seite.get(t.id);
            return griff(a, 'setzen', p, n, {
              teil: t.id,
              mit: schwer(t) ? b2 : null,
              an2: q,
              n2: n,
              dauer: 3,
              schnell: true,
            });
          };
          X.mal(f(rest[i], T[0], T[1]), rest[i + 1] && f(rest[i + 1], T[2], T[3]));
          if (i % 8 === 6)
            X.mal(
              griff(T[0], 'klopfen', halt(rest[i])[0], seite.get(rest[i].id), { schnell: true }),
              griff(T[2], 'wasserwaage', halt(rest[i])[1], seite.get(rest[i].id), { dauer: 2, schnell: true })
            );
        }
        W.schritt('bohlen-2', 6, TX.blockRest({ n: runden.length }), {
          setzt: rest,
          nimmt: W.weg('strebe'),
          film: X,
          minuten: 30 + m2 * 15,
        });
      }
      const g = ['h', 'l', 'r', 'v'].map(k => ({ k, ...giebelbretter(W, k) })).filter(q => q.t.length);
      if (g.length) {
        X = film();
        T = W.leute(4);
        doppelt(X, g[0].t, g[1] ? g[1].t : [], T, WAND[g[0].k].n, g[1] ? WAND[g[1].k].n : [0, 1], { fest: 'klopfen' });
        W.schritt('giebel', 6, TX.blockGiebel({ keil: pult, neig, m2: g.reduce((s, q) => s + q.m2, 0) }), {
          setzt: wechselnd(g.map(q => q.t)),
          film: X,
          minuten: 60,
        });
      }
    } else {
      const deckel = o.wand === 'deckel',
        text = deckel ? TX.bodenbretter : TX.stulp,
        SCH = [
          ['h', ['h']],
          ['s', ['l', 'r']],
          ['v', ['v']],
        ];
      const last = SCH.filter(([, ks]) => ks.some(k => W.sieh('Schalung', k).length && !(an && k === 'h'))).pop()[0];
      for (const [teil, ks] of SCH) {
        if (an && teil === 'h') continue;
        const Bw = ks.map(k => wandbretter(W, k)).filter(q => q.t.length);
        if (!Bw.length) continue;
        const X = film(),
          T = W.leute(4),
          alle = wechselnd(Bw.map(q => q.t));
        if (Bw.length > 1) doppelt(X, Bw[0].t, Bw[1].t, T, WAND[ks[0]].n, WAND[ks[1]].n, {});
        else serie(X, Bw[0].t, T.slice(0, 3), { art: 'setzen', pruef: 'wasserwaage', n: WAND[ks[0]].n });
        const m2 = Bw.reduce((s, q) => s + q.m2, 0);
        W.schritt(
          'schalung-' + teil,
          6,
          text({
            teil,
            n: deckel ? Bw.reduce((q, e) => q + e.n, 0) : Bw[0].n,
            l: Math.max(...Bw.map(q => q.l)),
            oeff: hat(ks),
            m2,
            b: 0.14,
            neig,
            an,
          }),
          {
            setzt: alle,
            nimmt: [...W.weg('streichen'), ...(teil === last ? W.weg('strebe') : [])],
            film: X,
            minuten: 30 + m2 * 18,
          }
        );
      }
      if (g0) {
        const g = ['h', 'l', 'r', 'v'].map(k => ({ k, ...giebelbretter(W, k) })).filter(q => q.t.length),
          X = film(),
          T = W.leute(4),
          m2 = g.reduce((s, q) => s + q.m2, 0);
        doppelt(X, g[0].t, g[1] ? g[1].t : [], T, WAND[g[0].k].n, g[1] ? WAND[g[1].k].n : [0, 1]);
        W.schritt(
          'giebel',
          6,
          text({
            teil: 'g',
            n: deckel ? g.reduce((s, q) => s + q.n, 0) : g[0].n,
            l: Math.max(...g.map(q => q.l)),
            m2,
            neig,
            keil: pult,
            hoch: g[0].h,
            rueck,
          }),
          { setzt: wechselnd(g.map(q => q.t)), film: X, minuten: 45 + m2 * 25 }
        );
      }
      // ---- battens over the joints
      const Le = [];
      for (const k of ['h', 'l', 'r', 'v'])
        for (const bt of ['Deckleiste', 'Giebelleiste']) {
          const M = new Map(),
            { run } = WAND[k];
          for (const p of W.nimm(bt, k)) {
            const c = Math.round(mitte(huelle(p))[run / 2] * 1000);
            M.set(c, [...(M.get(c) || []), p]);
          }
          const pos = [...M.keys()].sort((a, b) => a - b);
          for (let i = 0; i < pos.length; i += W.leisten)
            Le.push({
              k,
              t: W.teil(
                `${bt === 'Deckleiste' ? 'leiste' : 'giebelleiste'}-${k}${i / W.leisten + 1}`,
                `${W.leisten > 1 ? 'Deckleisten' : 'Deckleiste'} ${WAND[k].name} ${i / W.leisten + 1}`,
                pos.slice(i, i + W.leisten).flatMap(c => M.get(c))
              ),
            });
        }
      if (Le.length) {
        const X = film(),
          T = W.leute(4),
          a = Le.filter(q => q.k === 'h' || q.k === 'l'),
          b = Le.filter(q => q.k === 'r' || q.k === 'v'),
          N = new Map(Le.map(q => [q.t.id, WAND[q.k].n])),
          L = wechselnd([a.map(q => q.t), b.map(q => q.t)]);
        const lang = L.some(schwer);
        L.forEach((t, i) => {
          if (i === 0) bringen(X, t, T, N.get(t.id));
          else if (i % 2) {
            const u = L[i + 1],
              h = [t, u].map(e => e && halt(e));
            if (lang) {
              X.mal(
                [t, u].map(
                  (e, j) =>
                    e &&
                    griff(T[2 * j], 'setzen', h[j][0], N.get(e.id), {
                      teil: e.id,
                      mit: T[2 * j + 1],
                      an2: h[j][1],
                      n2: N.get(e.id),
                      dauer: 2,
                      schnell: true,
                    })
                )
              );
              return;
            }
            X.mal(
              griff(T[0], 'setzen', halt(t)[0], N.get(t.id), { teil: t.id, dauer: 2, schnell: true }),
              u && griff(T[1], 'setzen', halt(u)[0], N.get(u.id), { teil: u.id, dauer: 2, schnell: true }),
              griff(T[2], 'schrauben', stoss(L[i - 1])[0], N.get(L[i - 1].id), { dauer: 2, schnell: true }),
              i > 1 && griff(T[3], 'schrauben', stoss(L[i - 2])[0], N.get(L[i - 2].id), { dauer: 2, schnell: true })
            );
          }
        });
        const lfm = Le.reduce((s, q) => s + q.t.p.reduce((v, p) => v + enden(p).l, 0), 0);
        W.schritt('deckleisten', 6, TX.deckleisten({ lfm }), { setzt: L, film: X, minuten: 30 + lfm * 2 });
      }
      const Ek = W.nimm('Eckbrett');
      if (Ek.length) {
        const M = new Map();
        for (const p of Ek) M.set(p.bg, [...(M.get(p.bg) || []), p]);
        const X = film(),
          T = W.leute(3),
          L = [...M].map(([k, P]) => ({
            k,
            t: W.teil(
              'eckbrett-' + k,
              `Eckbretter ${k[0] === 'v' ? 'vorn' : 'hinten'} ${k[1] === 'l' ? 'links' : 'rechts'}`,
              P
            ),
          })),
          N = new Map(L.map(q => [q.t.id, [WAND[q.k[1]].n[0], an && q.k[0] === 'h' ? 0.2 : WAND[q.k[0]].n[1]]]));
        serie(
          X,
          L.map(q => q.t),
          T,
          { art: 'setzen', pruef: 'wasserwaage', n: t => N.get(t.id) }
        );
        W.schritt('eckbretter', 6, TX.eckbretter({ n: L.length, h: Math.max(...L.map(q => laengstes(q.t.p).l)) }), {
          setzt: L.map(q => q.t),
          film: X,
          minuten: 20 + L.length * 15,
        });
      }
    }
    void weg;
  }
  // from several lists by turns: a1 b1 a2 b2 …
  const wechselnd = L => {
    const out = [];
    for (let i = 0; i < Math.max(0, ...L.map(l => l.length)); i++) for (const l of L) if (l[i]) out.push(l[i]);
    return out;
  };
  // walls of glass: the boarded base, a pane per field, the gables
  function glashaus(W, an) {
    const K = ['h', 'l', 'r', 'v'].filter(k => W.sieh('Schalung', k).length),
      A = new Map(K.map(k => [k, [...W.nimm('Schalung', k), ...W.nimm('Innenseite', k)]])),
      alle = [...A.values()].flat();
    if (alle.length) {
      const h = huelleVon(alle),
        L = [-INF, ...raster(h[4], h[5], 0.14), INF],
        X = film(),
        T = W.leute(4),
        N = new Map(),
        t = [];
      for (let i = 0; i + 1 < L.length; i++)
        for (const k of K) {
          const p = A.get(k)
            .map(q => scheibe(q, 'z', L[i], L[i + 1]))
            .filter(Boolean);
          if (!p.length) continue;
          const e = W.teil(`brett-${k}${i + 1}`, `Brettreihe ${WAND[k].name} ${i + 1}`, p);
          N.set(e.id, WAND[k].n);
          t.push(e);
        }
      serie(X, t, T, { art: 'setzen', pruef: 'wasserwaage', n: e => N.get(e.id) });
      const m2 = flaechen(alle.filter(p => p.bt === 'Schalung'));
      W.schritt('bruestung', 6, TX.bruestung({ n: L.length - 1, m2 }), { setzt: t, film: X, minuten: 30 + m2 * 18 });
    }
    // panes: the back first, the front last, over the door at the very end
    const P = ['h', 'l', 'r', 'v'].flatMap(k => {
        const { run } = WAND[k];
        return W.nimm('Scheibe', k)
          .sort(
            (a, b) =>
              (b.a[5] - b.a[4] > 1) - (a.a[5] - a.a[4] > 1) || mitte(huelle(a))[run / 2] - mitte(huelle(b))[run / 2]
          )
          .map((p, i) => ({ k, t: W.teil(`scheibe-${k}${i + 1}`, `Scheibe ${WAND[k].name} ${i + 1}`, [p]) }));
      }),
      N = new Map(P.map(q => [q.t.id, WAND[q.k].n])),
      glasen = (X, L, T, exakt) =>
        L.forEach((t, i) => {
          const n = N.get(t.id),
            h = huelleVon(t.p),
            c = mitte(h),
            r = Math.abs(n[1]) > 0.5 ? [1, 0] : [0, 1],
            b = Math.max(h[1] - h[0], h[3] - h[2]) * 0.4,
            z = Math.min(c[2], h[4] + 0.9),
            a1 = [c[0] - r[0] * b, c[1] - r[1] * b, z],
            a2 = [c[0] + r[0] * b, c[1] + r[1] * b, z],
            y = { teil: t.id, mit: T[1], an2: a2, n2: n };
          if (i === 0 && exakt) {
            X.mal(griff(T[0], 'holen', a1, n, y));
            X.mal(griff(T[0], 'tragen', a1, n, y));
            X.mal(griff(T[0], 'setzen', a1, n, Object.assign({ dauer: 6 }, y)));
            X.mal(griff(T[1], 'halten', a2, n), griff(T[0], 'schrauben', [a1[0], a1[1], h[4] + 0.05], n));
          } else
            X.mal(
              griff(T[0], 'setzen', a1, n, Object.assign({ dauer: 4, schnell: true }, y)),
              i > 0 && T[2] != null
                ? griff(T[2], 'schrauben', mitte(huelleVon(L[i - 1].p)), N.get(L[i - 1].id), {
                    dauer: 4,
                    schnell: true,
                  })
                : null
            );
        });
    if (P.length) {
      let X = film(),
        T = W.leute(2);
      const h = huelleVon(P[0].t.p);
      glasen(X, [P[0].t], T, true);
      W.schritt('scheibe-1', 6, TX.scheibe1({ b: Math.max(h[1] - h[0], h[3] - h[2]), h: h[5] - h[4] }), {
        setzt: [P[0].t],
        film: X,
        minuten: 45,
      });
      const rest = P.slice(1).map(q => q.t);
      if (rest.length) {
        X = film();
        T = W.leute(3);
        glasen(X, rest, T, false);
        W.schritt('scheiben', 6, TX.scheiben({ n: rest.length, m2: flaechen(rest.flatMap(t => t.p)) }), {
          setzt: rest,
          film: X,
          minuten: 30 + rest.length * 20,
        });
      }
    }
    // gables: left and right of the king post
    const G = ['h', 'l', 'r', 'v'].flatMap(k =>
      W.nimm('Giebelscheibe', k).flatMap(p =>
        bahnen([p], WAND[k].run === 0 ? 'x' : 'y', W.o.dach === 'sattel' ? [0] : []).map((q, i, A2) => ({
          k,
          t: W.teil(
            `giebelscheibe-${k}${A2.length > 1 ? i + 1 : ''}`,
            `Giebelscheibe ${WAND[k].name}${A2.length > 1 ? ' ' + (i + 1) : ''}`,
            q
          ),
        }))
      )
    );
    if (G.length) {
      const X = film(),
        T = W.leute(3);
      for (const q of G) N.set(q.t.id, WAND[q.k].n);
      glasen(
        X,
        G.map(q => q.t),
        T,
        true
      );
      W.schritt('giebelscheiben', 6, TX.giebelglas({ n: G.length, keil: W.o.dach !== 'sattel' }), {
        setzt: G.map(q => q.t),
        nimmt: W.weg('strebe'),
        film: X,
        minuten: 60 + G.length * 20,
      });
    }
    void an;
  }
  // ---------------------------------------------------------------- windows, doors, steps ----------------------------------------------------------------
  function fensterUndTueren(W) {
    const { B, o } = W,
      OE = oeffnungen(W),
      ps = (k, a, z, t) => (WAND[k].run === 0 ? [a, t, z] : [t, a, z]),
      aussen = k => ({ h: -o.d / 2, v: o.d / 2, l: -o.w / 2, r: o.w / 2 })[k];
    // ---- windows: the frame with its pane, boards outside, sills, handle
    const Fe = OE.F.map(q => {
      const id = q.id,
        rahmen = [...W.nimm('Fensterrahmen', id), ...W.nimm('Fensterscheibe', id)],
        key = q.k + Math.round((q.a0 + q.a1) * 50),
        t = [
          W.teil('fenster-' + id, `Fenster ${WAND[q.k].wo}`, rahmen, {
            kg: (q.a1 - q.a0) * (q.h - q.s) * 28,
            mass: [7, Math.round((q.a1 - q.a0) * 100), Math.round((q.h - q.s) * 100)],
            lager: 'glas',
          }),
        ],
        fa = W.nimm('Fasche', id),
        fb = W.nimm('Fensterbrett', id),
        ib = W.nimm('Innenbrett', key),
        gr = W.nimm('Griff', key);
      if (fa.length) t.push(W.teil('faschen-' + id, 'Bretter um das Fenster', fa, { lager: 'bretter' }));
      if (fb.length) t.push(W.teil('fensterbrett-' + id, 'Fensterbrett außen', fb, { lager: 'bretter' }));
      if (ib.length) t.push(W.teil('innenbrett-' + id, 'Fensterbrett innen', ib, { lager: 'bretter' }));
      if (gr.length) t.push(W.teil('griff-' + id, 'Fenstergriff', gr, { kg: 0.3, mass: null, lager: 'klein' }));
      return Object.assign(q, { t, fix: !gr.length, innen: ib.length > 0 });
    });
    const einbau = (X, T, q, genau) => {
      const n = WAND[q.k].n,
        ni = [-n[0], -n[1]],
        ta = aussen(q.k),
        c = (q.a0 + q.a1) / 2,
        z = Math.min(q.h - 0.15, Math.max(q.s + 0.15, (q.s + q.h) / 2)),
        [f, ...rest] = q.t,
        a1 = ps(q.k, q.a0 + 0.05, z, ta),
        a2 = ps(q.k, q.a1 - 0.05, z, ta);
      if (genau) {
        X.mal(griff(T[0], 'holen', a1, n, { teil: f.id, mit: T[1], an2: a2, n2: n }));
        X.mal(griff(T[0], 'tragen', a1, n, { teil: f.id, mit: T[1], an2: a2, n2: n }));
      }
      X.mal(
        griff(T[0], 'setzen', a1, n, { teil: f.id, mit: T[1], an2: a2, n2: n, dauer: genau ? 5 : 4, schnell: !genau })
      );
      if (genau)
        X.mal(
          griff(T[1], 'wasserwaage', ps(q.k, c, q.s + 0.05, ta), n),
          griff(T[0], 'klopfen', ps(q.k, q.a0, q.s + 0.05, ta), n)
        );
      X.mal(griff(T[0], 'schrauben', a1, n, { schnell: !genau }), griff(T[1], 'schrauben', a2, n, { schnell: !genau }));
      rest.forEach((t, i) => {
        const drin = /^(innenbrett|griff)/.test(t.id),
          m = mitte(huelleVon(t.p));
        const zu = schwer(t),
          h = halt(t);
        X.mal(
          griff(T[i % 2], 'setzen', zu ? h[0] : m, drin ? ni : n, {
            teil: t.id,
            mit: zu ? T[1 - (i % 2)] : null,
            an2: h[1],
            n2: drin ? ni : n,
            dauer: 3,
            schnell: !genau,
          })
        );
      });
    };
    if (Fe.length) {
      let X = film(),
        T = W.leute(2);
      const f = Fe[0];
      einbau(X, T, f, true);
      W.schritt(
        'fenster-1',
        6,
        TX.fenster1({
          b: f.a1 - f.a0,
          h: f.h - f.s,
          wo: WAND[f.k].wo,
          fix: f.fix,
          kg: f.t[0].kg,
          n: Fe.length,
          innen: f.innen,
        }),
        { setzt: f.t, film: X, minuten: 75 }
      );
      if (Fe.length > 1) {
        X = film();
        T = W.leute(2);
        for (const q of Fe.slice(1)) einbau(X, T, q, false);
        W.schritt(
          'fenster-2',
          6,
          TX.fenster2({ n: Fe.length - 1, wo: und([...new Set(Fe.slice(1).map(q => WAND[q.k].wo))]) }),
          { setzt: Fe.slice(1).flatMap(q => q.t), film: X, minuten: (Fe.length - 1) * 50 }
        );
      }
    }
    // ---- doors: threshold and lining, then the leaves (they hang from B.doors in the finished building)
    const fass = o.wand === 'deckel' ? 'fassV' : 'fassH';
    OE.T.forEach((q, i) => {
      const id = q.id,
        k = q.k,
        n = WAND[k].n,
        sw = W.nimm('Türschwelle', id),
        fu = W.nimm('Türfutter', id),
        ta = aussen(k),
        b = q.a1 - q.a0,
        zf = huelleVon(fu)[4],
        haupt = k === 'v' && q.nr === '0',
        blatt = B.doors.filter(d =>
          haupt ? d.key === 'a' || d.key === 'b' : d.key === 't' + q.nr + 'a' || d.key === 't' + q.nr + 'b'
        ),
        t = [];
      let X = film(),
        T = W.leute(2);
      if (sw.length) t.push(W.teil('tuerschwelle-' + id, 'Türschwelle', sw, { lager: 'bretter' }));
      fu.sort((x, y) => mitte(huelle(x))[2] - mitte(huelle(y))[2]).forEach((p, j) =>
        t.push(
          W.teil(`tuerfutter-${id}${j + 1}`, 'Futterbrett ' + ['links', 'rechts', 'oben'][j], [p], { lager: 'bretter' })
        )
      );
      serie(X, t, T, { art: 'setzen', pruef: 'messen', n });
      X.mal(
        griff(T[0], 'wasserwaage', ps(k, q.a0, zf + 1.2, ta), n),
        griff(T[1], 'klopfen', ps(k, q.a1, zf + 1.6, ta), n)
      );
      W.schritt('tuerrahmen' + (i ? '-' + (i + 1) : ''), 6, TX.zarge({ b, h: q.h - zf, nr: i, durch: !blatt.length }), {
        setzt: t,
        film: X,
        minuten: 60,
      });
      if (!blatt.length) return;
      X = film();
      T = W.leute(2);
      const g = haupt ? [...W.nimm('Schließblech')] : [],
        L = blatt.map((d, j) => {
          const xy = d.ay
              ? (a0, a1, u0, u1, z0, z1, m) => box(m, u0, u1, a0, a1, z0, z1, 'z')
              : (a0, a1, u0, u1, z0, z1, m) => box(m, a0, a1, u0, u1, z0, z1, 'z'),
            an0 = d.ay ? d.y : d.x,
            tq = d.ay ? d.x : d.y,
            a = Math.min(an0, an0 + d.dir * d.w) + 0.004,
            e = Math.max(an0, an0 + d.dir * d.w) - 0.004,
            z0 = d.z0 + 0.008,
            z1 = d.z1 - 0.004,
            r = 0.08,
            p = d.glass
              ? [
                  xy(a, a + r, tq - 0.03, tq + 0.03, z0, z1, 'trim'),
                  xy(e - r, e, tq - 0.03, tq + 0.03, z0, z1, 'trim'),
                  xy(a + r, e - r, tq - 0.03, tq + 0.03, z0, z0 + 0.12, 'trim'),
                  xy(a + r, e - r, tq - 0.03, tq + 0.03, z1 - r, z1, 'trim'),
                  xy(a + r, e - r, tq - 0.004, tq + 0.004, z0 + 0.12, z1 - r, 'glas'),
                ]
              : [xy(a, e, tq - 0.025, tq + 0.025, z0, z1, fass)];
          for (const s of p) s.ph = 6;
          return W.teil(
            'tuer-' + d.key,
            blatt.length > 1 ? 'Türflügel ' + (d.dir > 0 ? 'links' : 'rechts') : 'Türflügel',
            p,
            {
              tuer: d.key,
              kg: d.w * (d.z1 - d.z0) * (d.glass ? 19 : 17),
              mass: [5, Math.round(d.w * 100), Math.round((d.z1 - d.z0) * 100)],
              lager: d.glass ? 'glas' : 'bretter',
              m: d.glass ? 'trim' : fass,
              j,
            }
          );
        });
      L.forEach((e, j) => {
        const h = huelleVon(e.p),
          c = mitte(h),
          d = blatt[j],
          bd = d.ay ? d.y : d.x; // the hinges' side
        bringen(X, e, T, n, { an: [c[0], c[1], zf + 1.0], an2: [c[0], c[1], zf + 0.4], n2: n });
        X.mal(
          griff(T[0], 'schrauben', ps(k, bd, zf + 1.7, ta), n),
          griff(T[1], 'halten', ps(k, bd + d.dir * d.w * 0.8, zf + 0.9, ta), n)
        );
        X.mal(
          griff(T[0], 'schrauben', ps(k, bd, zf + 0.3, ta), n),
          griff(T[1], 'halten', ps(k, bd + d.dir * d.w * 0.8, zf + 0.9, ta), n)
        );
      });
      const s = g.length ? [W.teil('schliessblech', 'Schließblech', g, { kg: 0.3, mass: null, lager: 'klein' })] : [];
      if (s.length) X.mal(griff(T[0], 'schrauben', mitte(huelleVon(s[0].p)), [-n[0], -n[1]], { teil: s[0].id }));
      X.mal(griff(T[1], 'schauen', ps(k, (q.a0 + q.a1) / 2, zf + 1.2, ta), n));
      W.schritt(
        'tuer' + (i ? '-' + (i + 1) : ''),
        6,
        TX.tuer({
          h: q.h - zf,
          lw: blatt[0].w,
          dbl: blatt.length > 1,
          glas: blatt[0].glass,
          kg: L[0].kg,
          durch: false,
          nr: i,
        }),
        { setzt: [...L, ...s], film: X, minuten: 60 * blatt.length }
      );
    });
    // ---- steps before the doors (the porch has its own, later)
    const St = W.nimm('Trittstufe', null, p => p.ph === 6 || p.ph === 3);
    if (St.length) {
      const X = film(),
        T = W.leute(2),
        L = St.map((p, i) =>
          W.teil('trittstufe' + (St.length > 1 ? '-' + (i + 1) : ''), 'Trittstufe', [p], {
            kg: 0.04 * 0.3 * 590 * laengstes([p]).l * 1.6,
          })
        ),
        N = St.map(p => {
          const c = mitte(huelle(p));
          return Math.abs(c[1]) / o.d > Math.abs(c[0]) / o.w ? [0, Math.sign(c[1])] : [Math.sign(c[0]), 0];
        });
      X.mal(griff(T[0], 'graben', mitte(huelle(St[0])).slice(0, 2).concat([0]), N[0]));
      serie(X, L, T, { fest: 'klopfen', pruef: 'wasserwaage', n: (t, i) => N[i] });
      const h = huelle(St[0]);
      W.schritt('trittstufe', 6, TX.stufe({ h: h[5], b: laengstes([St[0]]).l, n: St.length }), {
        setzt: L,
        film: X,
        minuten: 40 * St.length,
      });
    }
  }
  // ---------------------------------------------------------------- porch boards, railing, gutter ----------------------------------------------------------------
  function veranda(W) {
    const D = W.dielen || W.nimm('Verandadiele');
    if (D.length) {
      const h = huelleVon(D),
        X = film(),
        T = W.leute(3),
        L = bahnen(D, 'y', raster(h[2], h[3], 0.145 * W.breit)).map((p, i) =>
          W.teil('verandadiele-' + (i + 1), 'Verandadiele ' + (i + 1), p)
        );
      serie(X, L, T, { pruef: 'messen', n: [0, 1] });
      W.schritt(
        'verandadielen',
        7,
        TX.verandaDielen({
          n: L.length,
          l: h[1] - h[0],
          balken: W.sieh('Bodenbalken').length,
          m2: (h[1] - h[0]) * (h[3] - h[2]),
        }),
        { setzt: L, film: X, minuten: 30 + L.length * 12 }
      );
    }
    const H = ['l', 'r'].map(k => W.nimm('Geländerholm', k)),
      S = ['l', 'r'].map(k => W.nimm('Geländerstab', k));
    if (H.some(L => L.length)) {
      const X = film(),
        T = W.leute(4),
        pk = 3,
        Ht = H.map((L, i) =>
          L.sort((a, b) => a.a[4] - b.a[4]).map((p, j) =>
            W.teil(`holm-${'lr'[i]}${j + 1}`, `Holm ${i ? 'rechts' : 'links'} ${j ? 'oben' : 'unten'}`, [p])
          )
        ),
        St = S.map((L, i) => {
          const out = [];
          for (let j = 0; j < L.length; j += pk)
            out.push(
              W.teil(
                `staebe-${'lr'[i]}${j / pk + 1}`,
                `Stäbe ${i ? 'rechts' : 'links'} ${j / pk + 1}`,
                L.slice(j, j + pk)
              )
            );
          return out;
        }),
        nl = [-1, 0],
        nr = [1, 0];
      doppelt(X, Ht[0], Ht[1], T, nl, nr);
      doppelt(X, St[0], St[1], T, nl, nr, { schnell: true });
      X.mal(griff(T[0], 'halten', halt(Ht[0][Ht[0].length - 1])[0], nl));
      const h0 = huelleVon(H[0]),
        zd = huelleVon(W.sieh('Verandadiele'))[5];
      W.schritt(
        'gelaender',
        7,
        TX.gelaender({ staebe: S[0].length + S[1].length, l: laengstes(H[0]).l, h: h0[5] - zd }),
        { setzt: [...wechselnd(Ht), ...wechselnd(St)], film: X, minuten: 120 }
      );
    }
    const St = W.nimm('Trittstufe');
    if (St.length) {
      const X = film(),
        T = W.leute(2),
        t = W.teil('verandastufe', 'Stufe vor der Veranda', St, { kg: 14 }),
        h = huelleVon(St);
      X.mal(griff(T[0], 'graben', [0, h[3] - 0.1, 0], [0, 1]));
      serie(X, [t], T, { fest: 'klopfen', pruef: 'wasserwaage', n: [0, 1] });
      W.schritt('verandastufe', 7, TX.verandaStufe({ b: h[1] - h[0], h: h[5] }), { setzt: [t], film: X, minuten: 40 });
    }
  }
  function rinnen(W, D) {
    const R = W.nimm('Dachrinne');
    if (!R.length) return;
    const X = film(),
      T = W.leute(3),
      f = i => D[i] || D[0],
      L = R.map((p, i) =>
        W.teil('rinne-' + (i + 1), 'Dachrinne' + (R.length > 1 ? ' ' + f(i).name : ''), [p], {
          kg: p.len * 1.9,
          mass: [6, 12, Math.round(p.len * 100)],
        })
      );
    X.mal(griff(T[0], 'messen', enden(R[0]).a, f(0).n, { mit: T[1], an2: enden(R[0]).b, n2: f(0).n }));
    serie(X, L, T, { art: 'setzen', n: (t, i) => f(i).n, n2: (t, i) => f(i).n });
    W.schritt('rinne', 7, TX.rinne({ n: R.length, l: R[0].len }), { setzt: L, film: X, minuten: 60 * R.length });
    const Fa = W.nimm('Fallrohr'),
      To = W.nimm('Regentonne');
    if (!Fa.length && !To.length) return;
    const Y = film(),
      U = W.leute(2),
      t = [];
    // v25-sinn: a saddle roof has a pipe and a butt on each side – one side after the other
    const seiten = Math.max(Fa.length, gruppen(To).length);
    for (let i = 0; i < seiten; i++) {
      const nr = i ? '-' + (i + 1) : '',
        e = [];
      if (Fa[i])
        e.push(
          W.teil('fallrohr' + nr, 'Fallrohr', [Fa[i]], {
            kg: Fa[i].len * 1.4,
            mass: [8, 8, Math.round(Fa[i].len * 100)],
          })
        );
      const P = (gruppen(To)[i] || [])[1];
      if (P) e.push(W.teil('regentonne' + nr, 'Regentonne', P, { kg: 9, mass: [60, 60, 95] }));
      if (!e.length) continue;
      const c = mitte(huelleVon(e[e.length - 1].p));
      Y.mal(griff(U[0], 'graben', [c[0], c[1], 0], f(i).n));
      for (const q of e) bringen(Y, q, U, f(i).n);
      Y.mal(griff(U[0], 'schrauben', halt(e[0])[0], f(i).n), griff(U[1], 'wasserwaage', [c[0], c[1], 0.94], f(i).l));
      t.push(...e);
    }
    W.schritt('fallrohr', 7, TX.fallrohr({ l: Fa.length ? Fa[0].len : 1, n: seiten }), {
      setzt: t,
      film: Y,
      minuten: 60 * seiten,
    });
  }
  // ---------------------------------------------------------------- inside ----------------------------------------------------------------
  // a direction into the room from a wall
  const hinein = k => [-WAND[k].n[0], -WAND[k].n[1]];
  function gruppen(L) {
    const M = new Map();
    for (const p of L) M.set(p.bg || '', [...(M.get(p.bg || '') || []), p]);
    return [...M];
  }
  // the loose things of the furnishing (B.innen.liste) by name: „Bank, Tisch, zwei Hocker“
  function dinge(B) {
    const L = (B.innen && B.innen.liste) || [],
      M = new Map();
    for (const e of L) {
      const d = GGDATEN.byId.get(e.d),
        n = d ? d.name : e.d === 'kopfstuetze' ? 'Kopfstütze' : null;
      if (n) M.set(n, (M.get(n) || 0) + 1);
    }
    return [...M].map(([n, z]) => (z > 1 ? `${z} × ${n}` : n));
  }
  function einrichten(W) {
    const { B, o } = W,
      art = o.innen;
    if (art === 'sauna') sauna(W);
    // natur-innen: ceiling, walls, floor, strips, switches, a stove's flue – before anything hangs on the walls
    for (const g of GBINNENRAUM.SCHRITTE) restVon(W, g.ph, g);
    // ---- what is screwed to the walls
    const Rb = W.nimm('Regalbrett'),
      Ko = W.nimm('Konsole'),
      Wa = W.nimm('Regalwange'),
      Ga = W.nimm('Garderobe'),
      Ja = W.nimm('Jacke');
    if (Wa.length) {
      const X = film(),
        T = W.leute(2),
        L = [
          ...Wa.map((p, i) => W.teil('wange-' + (i + 1), 'Regalwange ' + (i + 1), [p])),
          ...Rb.sort((a, b) => a.a[4] - b.a[4]).map((p, i) =>
            W.teil('regalboden-' + (i + 1), 'Regalboden ' + (i + 1), [p])
          ),
        ],
        h = huelleVon(Rb);
      serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n: [0, 1] });
      W.schritt('regal', 8, TX.einbauSchuppen({ l: h[1] - h[0], t: h[3] - h[2] }), { setzt: L, film: X, minuten: 90 });
    } else if (Rb.length || Ga.length) {
      const X = film(),
        T = W.leute(2),
        k = Rb.length ? Rb[0].bg[0] : 'h',
        L = [],
        N = new Map(),
        dazu = (t, w) => {
          N.set(t.id, hinein(w));
          L.push(t);
        };
      // (a board with its brackets is one piece: it is screwed together on the trestles)
      Rb.forEach((p, i) =>
        dazu(W.teil('regalbrett-' + (i + 1), 'Regalbrett ' + (i + 1), [p, ...Ko.filter(q => q.bg === p.bg)]), p.bg[0])
      );
      if (Ga.length) dazu(W.teil('garderobe', 'Hakenleiste', Ga), Ga[0].bg);
      if (Ja.length)
        dazu(W.teil('jacke', 'Arbeitsjacke am Haken', Ja, { kg: 1, mass: null, lager: 'klein' }), Ja[0].bg);
      serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n: t => N.get(t.id) });
      W.schritt(
        'regal',
        8,
        TX.einbauLaube({
          regal: Rb.length > 0,
          garderobe: Ga.length > 0,
          wo: WAND[k].an,
          l: Rb.length ? laengstes(Rb).l : 0,
        }),
        { setzt: L, film: X, minuten: 60 }
      );
    }
    // ---- a greenhouse's beds
    const Bk = W.nimm('Beetkante'),
      Be = W.nimm('Beeterde');
    if (Bk.length) {
      const X = film(),
        T = W.leute(3),
        k = gruppen(Bk).map(([g, P]) => W.teil('beetkante-' + g, 'Beetbretter ' + (g === 'l' ? 'links' : 'rechts'), P)),
        e = Be.map(p =>
          W.teil('beet-' + p.bg, 'Beeterde ' + (p.bg === 'l' ? 'links' : 'rechts'), [p], { lager: 'schuett' })
        ),
        h = k.map(t => huelleVon(t.p)),
        weg = h.length > 1 ? Math.max(...h.map(q => q[0])) - Math.min(...h.map(q => q[1])) : 0.6,
        v = Be.reduce((s, p) => s + vol(p), 0);
      serie(X, k, T, { art: 'setzen', n: t => [mitte(huelleVon(t.p))[0] < 0 ? 1 : -1, 0] });
      e.forEach((t, i) => {
        const c = mitte(huelleVon(t.p)),
          n = [c[0] < 0 ? 1 : -1, 0];
        X.mal(
          griff(T[0], 'schaufeln', c, n, { teil: t.id, dauer: 6, schnell: i > 0 }),
          griff(T[1], 'schaufeln', [c[0], c[1] - 0.6, c[2]], n, { dauer: 6, schnell: i > 0 })
        );
      });
      W.schritt('beete', 8, TX.beete({ weg, m3: v, karren: karren(v), lfm: Bk.reduce((s, p) => s + enden(p).l, 0) }), {
        setzt: [...k, ...e],
        film: X,
        minuten: 120,
      });
    }
    const Pf = W.nimm('Pflanze');
    if (Pf.length && art === 'gewaechshaus') {
      const X = film(),
        T = W.leute(2),
        L = Pf.map((p, i) =>
          W.teil('pflanze-' + (i + 1), p.art === 'tomate' ? 'Tomate' : p.art === 'salat' ? 'Salat' : 'Erdbeere', [p], {
            kg: 0.4,
            mass: null,
          })
        );
      for (let i = 0; i < L.length; i += 2)
        X.mal(
          [L[i], L[i + 1]].map(
            (t, j) =>
              t &&
              griff(T[j], 'setzen', t.p[0].c, [t.p[0].c[0] < 0 ? 1 : -1, 0], {
                teil: t.id,
                dauer: i ? 3 : 5,
                schnell: i > 0,
              })
          )
        );
      X.mal(griff(T[0], 'giessen', Pf[0].c, [Pf[0].c[0] < 0 ? 1 : -1, 0]));
      W.schritt('pflanzen', 8, TX.pflanzen({ tomaten: Pf.filter(p => p.art === 'tomate').length }), {
        setzt: L,
        film: X,
        minuten: 60,
      });
    } else if (Pf.length) for (const p of Pf) W.frei.add(p.von_);
    // ---- table and benches, firewood
    tischUndBaenke(W, 8);
    brennholz(W);
    W.rest(8);
    // ---- the loose things
    const L = dinge(B);
    if (L.length) {
      const X = film(),
        T = W.leute(3),
        d = B.door ? 0 : 0,
        P = B.innen.liste.slice(0, 6);
      P.forEach((e, i) =>
        X.mal(
          griff(
            T[i % 3],
            i % 2 ? 'setzen' : 'tragen',
            [e.x, e.y, (B.o && B.innen.raum ? 0.247 : 0) + (e.z || 0) + 0.4],
            [0, 1],
            { dauer: i ? 3 : 5, schnell: i > 0 }
          )
        )
      );
      void d;
      W.schritt(
        'einraeumen',
        8,
        TX.einraeumen({
          art,
          liste: und(L.length > 7 ? [...L.slice(0, 6), 'einiges Kleine'] : L),
          dinge: L.slice(0, 12),
        }),
        { setzt: [], film: X, minuten: 60, dinge: B.innen.liste }
      );
    }
  }
  function tischUndBaenke(W, ph) {
    const Lt = W.nimm('Möbelleiste'),
      Ge = W.nimm('Möbelgestell');
    if (!Lt.length) return;
    const X = film(),
      T = W.leute(3),
      L = [],
      G = new Map(gruppen(Ge));
    for (const [g, P] of gruppen(Lt)) {
      const n = g.toLowerCase().replace(/\s+/g, '-') || 'bank',
        w = g || 'Bank';
      if (G.has(g)) L.push(W.teil('gestell-' + n, 'Gestell ' + w, G.get(g), { mass: null, lager: 'holz' }));
      L.push(W.teil('platte-' + n, 'Bretter ' + w, P));
    }
    const To = W.nimm('Topf'),
      Pf = W.nimm('Pflanze'),
      tisch = L.some(t => /tisch/.test(t.id));
    if (To.length) L.push(W.teil('topf', 'Blumentopf', [...To, ...Pf], { kg: 2, mass: null, lager: 'klein' }));
    serie(X, L, T, {
      art: 'setzen',
      pruef: 'wasserwaage',
      n: t => (mitte(huelleVon(t.p))[1] < -0.2 ? [0, -1] : [0, 1]),
    });
    const h = huelleVon(Lt);
    W.schritt('tisch', ph, TX.tisch({ tisch, l: h[1] - h[0], lfm: Lt.reduce((s, p) => s + enden(p).l, 0) }), {
      setzt: L,
      film: X,
      minuten: tisch ? 300 : 90,
    });
  }
  function brennholz(W) {
    const P = W.nimm('Brennholz');
    if (!P.length) return;
    const h = huelleVon(P.filter(p => p.t === 'box')),
      n = Math.max(2, Math.min(6, Math.round((h[5] - h[4]) / 0.28))),
      X = film(),
      T = W.leute(3),
      L = bahnen(P, 'z', raster(h[4], h[5], (h[5] - h[4]) / n)).map((p, i) =>
        W.teil('holzlage-' + (i + 1), 'Brennholz, Lage ' + (i + 1), p, { mass: null })
      );
    L.forEach((t, i) => {
      const z = mitte(huelleVon(t.p))[2],
        w = (h[1] - h[0]) / 4;
      X.mal(
        griff(T[0], 'legen', [-w, h[3], z], [0, 1], {
          teil: t.id,
          mit: T[1],
          an2: [w, h[3], z],
          n2: [0, 1],
          dauer: i ? 4 : 6,
          schnell: i > 0,
        }),
        griff(T[2], 'tragen', [0, h[3] + 0.4, 0.6], [0, 1], { dauer: i ? 4 : 6, schnell: i > 0 })
      );
    });
    W.schritt('brennholz', 8, TX.brennholz({ rm: (h[1] - h[0]) * (h[5] - h[4]) * (h[3] - h[2]) }), {
      setzt: L,
      film: X,
      minuten: 60,
    });
  }
  function sauna(W) {
    const V = W.nimm('Verkleidung'),
      De = W.nimm('Decke'),
      kw = W.B.facts.strom || 0; // planer: one that runs on current (gbau/gb_sauna.js)
    if (!V.length) return;
    const h = huelleVon(V),
      hm = [(h[0] + h[1]) / 2, (h[2] + h[3]) / 2],
      m2w = flaechen(V),
      m2d = (h[1] - h[0]) * (h[3] - h[2]);
    // ---- insulation and vapour barrier: nothing of it is drawn
    let X = film(),
      T = W.leute(3);
    for (const [i, k] of ['h', 'l', 'r'].entries()) {
      const n = hinein(k),
        p = [k === 'h' ? hm[0] : k === 'l' ? h[0] : h[1], k === 'h' ? h[2] : hm[1], h[4] + 1.1];
      X.mal(
        griff(T[0], 'setzen', p, n, { dauer: 5, schnell: i > 0 }),
        griff(T[1], 'schneiden', [hm[0], hm[1], h[4] + 0.05], [0, 1], { dauer: 5, schnell: i > 0 }),
        griff(T[2], 'klopfen', [p[0] + n[1] * 0.5, p[1] + n[0] * 0.5, p[2] + 0.5], n, { dauer: 5, schnell: i > 0 })
      );
    }
    W.schritt('daemmung', 8, TX.saunaDaemmen({ m2: m2w + m2d, strom: kw > 0 }), {
      setzt: [],
      film: X,
      minuten: 60 + (m2w + m2d) * 12,
    });
    // ---- lining, course by course round the room
    const K = ['h', 'l', 'r', 'v'],
      A = new Map(gruppen(V)),
      G = [-INF, ...raster(h[4], h[5], 0.13 * Math.max(1, W.paket)), INF],
      N = new Map(),
      t = [];
    for (let i = 0; i + 1 < G.length; i++)
      for (const k of K) {
        const p = (A.get(k) || []).map(q => scheibe(q, 'z', G[i], G[i + 1])).filter(Boolean);
        if (!p.length) continue;
        const e = W.teil(`profilholz-${k}${i + 1}`, `Profilholz ${WAND[k].name} ${i + 1}`, p);
        N.set(e.id, hinein(k));
        t.push(e);
      }
    X = film();
    T = W.leute(3);
    serie(X, t, T, { art: 'setzen', fest: 'klopfen', pruef: 'wasserwaage', n: e => N.get(e.id) });
    W.schritt('verkleidung', 8, TX.saunaWand({ n: G.length - 1, m2: m2w }), {
      setzt: t,
      film: X,
      minuten: 60 + m2w * 20,
    });
    if (De.length) {
      X = film();
      T = W.leute(3);
      const L = bahnen(De, 'y', raster(h[2], h[3], 0.13 * Math.max(1, W.paket))).map((p, i) =>
        W.teil('deckenbrett-' + (i + 1), 'Deckenbrett ' + (i + 1), p)
      );
      serie(X, L, T, { art: 'setzen', fest: 'klopfen', n: [0, 1] });
      W.schritt('decke', 8, TX.saunaDecke({ n: L.length, l: h[1] - h[0], m2: m2d, strom: kw > 0 }), {
        setzt: L,
        film: X,
        minuten: 45 + m2d * 25,
      });
    }
    // ---- benches
    const Bl = W.nimm('Bankleiste'),
      Bb = W.nimm('Bankbock'),
      Rl = W.nimm('Rückenlehne'),
      Kk = W.nimm('Kopfkeil');
    if (Bl.length) {
      X = film();
      T = W.leute(3);
      const L = [];
      for (const g of ['oben', 'unten']) {
        const M = new Map();
        for (const p of Bb.filter(q => q.bg === g)) {
          const x = Math.round(mitte(huelle(p))[0] * 100);
          M.set(x, [...(M.get(x) || []), p]);
        }
        [...M]
          .sort((a, b) => a[0] - b[0])
          .forEach(([, P], i) =>
            L.push(W.teil(`bankbock-${g}${i + 1}`, `Bankbock ${g} ${i + 1}`, P, { lager: 'holz' }))
          );
        Bl.filter(q => q.bg === g).forEach((p, i) =>
          L.push(W.teil(`bankleiste-${g}${i + 1}`, `Bankleiste ${g} ${i + 1}`, [p], { lager: 'holz' }))
        );
      }
      Rl.forEach((p, i) => L.push(W.teil('lehne-' + (i + 1), 'Lehnbrett ' + (i + 1), [p])));
      if (Kk.length) L.push(W.teil('kopfkeil', 'Kopfstütze', Kk));
      serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n: [0, 1] });
      const ob = huelleVon(Bl.filter(q => q.bg === 'oben'));
      W.schritt(
        'baenke',
        8,
        TX.saunaBank({
          to: ob[3] - ob[2],
          boecke: L.filter(e => /^bankbock/.test(e.id)).length,
          lfm: Bl.reduce((s, p) => s + enden(p).l, 0),
        }),
        { setzt: L, film: X, minuten: 240 }
      );
    }
    // ---- the stove: slab, shields, the stove itself, its stones, the flue
    const Op = W.nimm('Ofenplatte'),
      Hs = W.nimm('Hitzeschutz'),
      Of = W.nimm('Ofen');
    if (Of.length) {
      X = film();
      T = W.leute(3);
      const kgO = kw ? 25 : 65,
        a = W.teil('ofenplatte', 'Steinplatte unter dem Ofen', Op),
        b = Hs.map((p, i) => W.teil('hitzeschutz-' + (i + 1), 'Hitzeschutzplatte ' + (i + 1), [p])),
        c = W.teil('ofen', 'Saunaofen', Of, { kg: kgO, mass: kw ? [43, 43, 75] : [48, 56, 82] }),
        q = mitte(huelleVon(Of));
      for (const e of [a, ...b]) bringen(X, e, T, [0, -1], { art: e === a ? 'legen' : 'setzen' });
      const y = { teil: c.id, mit: T[1], an2: [q[0], q[1] - 0.28, q[2]], n2: [0, -1] },
        si = Math.sign(-q[0]) || 1;
      X.mal(griff(T[0], 'holen', [q[0] + si * 0.24, q[1], q[2]], [si, 0], y));
      X.mal(griff(T[0], 'tragen', [q[0] + si * 0.24, q[1], q[2]], [si, 0], y));
      X.mal(
        griff(T[0], 'setzen', [q[0] + si * 0.24, q[1], q[2]], [si, 0], Object.assign({ dauer: 6 }, y)),
        griff(T[2], 'schauen', [q[0], q[1], h[4] + 0.05], [si, -1])
      );
      X.mal(griff(T[2], 'wasserwaage', [q[0], q[1], huelleVon(Of)[5]], [si, -0.6]));
      W.schritt('ofen', 8, kw ? TX.saunaStrom({ kg: kgO, kw }) : TX.saunaOfen({ kg: kgO }), {
        setzt: [a, ...b, c],
        film: X,
        minuten: kw ? 60 : 120,
      });
      const St = W.nimm('Ofenstein');
      if (St.length) {
        X = film();
        T = W.leute(1);
        const s = [...St].sort((e, f) => e.c[2] - f.c[2]),
          L = [0, 1].map(i =>
            W.teil(
              'saunasteine-' + (i + 1),
              i ? 'Saunasteine, obere Lage' : 'Saunasteine, untere Lage',
              s.slice((i * s.length) / 2, ((i + 1) * s.length) / 2),
              { mass: null, kg: 12 }
            )
          );
        for (const [i, e] of L.entries())
          X.mal(griff(T[0], 'setzen', mitte(huelleVon(e.p)), [si, -0.6], { teil: e.id, dauer: i ? 4 : 6 }));
        W.schritt('saunasteine', 8, TX.saunaSteine({ strom: kw > 0 }), { setzt: L, film: X, minuten: 20 });
      }
      const Sg = W.nimm('Saunasteuerung');
      if (Sg.length) {
        X = film();
        T = W.leute(2);
        const e = W.teil('steuerung', 'Steuergerät', Sg, { kg: 4, mass: [22, 7, 26] }),
          p = mitte(huelleVon(Sg.filter(s => s.t === 'box')));
        bringen(X, e, T, [0, 1], { art: 'setzen' });
        X.mal(griff(T[0], 'schrauben', p, [0, 1], { dauer: 5 }), griff(T[1], 'schauen', p, [0, 1]));
        W.schritt('anschluss', 8, TX.saunaAnschluss(), { setzt: [e], film: X, minuten: 90 });
      }
      const Ro = W.nimm('Ofenrohr'),
        Du = W.nimm('Dachdurchführung'),
        Ha = W.nimm('Regenhaube');
      if (Ro.length) {
        X = film();
        T = W.leute(3);
        const r = huelleVon(Ro),
          zd = Du.length ? Du[0].c[2] : r[5] - 0.6,
          p = [r[0] + 0.06, r[2] + 0.06],
          L = bahnen(Ro, 'z', [])
            .flatMap(P => {
              const e = P[0],
                u = e.c[2] - e.len / 2,
                n = Math.max(2, Math.round(e.len / 0.9));
              return Array.from({ length: n }, (_, i) =>
                Object.assign({}, e, { c: [e.c[0], e.c[1], u + (e.len * (i + 0.5)) / n], len: e.len / n })
              );
            })
            .map((e, i, A2) =>
              // (its cap comes with the last piece)
              W.teil('ofenrohr-' + (i + 1), 'Ofenrohr, Stück ' + (i + 1), i === A2.length - 1 ? [e, ...Ha] : [e], {
                kg: e.len * 6,
                mass: [12, 12, Math.round(e.len * 100)],
              })
            );
        if (Du.length) L.push(W.teil('durchfuehrung', 'Dachdurchführung', Du, { kg: 2, mass: null }));
        X.mal(griff(T[0], 'saegen', [p[0], p[1], h[5]], [si, -0.6]));
        for (const [i, e] of L.entries()) {
          const c2 = mitte(huelleVon(e.p)),
            auf = c2[2] > zd - 0.3;
          X.mal(
            griff(auf ? T[1] : T[0], 'setzen', c2, auf ? [0, 1] : [si, -0.6], { teil: e.id, dauer: i ? 4 : 5 }),
            griff(T[2], 'halten', [p[0], p[1], h[4] + 1.4], [si, -0.6])
          );
        }
        W.schritt('ofenrohr', 8, TX.saunaRohr({ l: r[5] - r[4], ueber: r[5] - zd }), {
          setzt: L,
          film: X,
          minuten: 180,
        });
      }
      const Gi = W.nimm('Ofengitter'),
        Lu = W.nimm('Lüftungsgitter');
      if (Gi.length || Lu.length) {
        X = film();
        T = W.leute(2);
        const L = [];
        if (Gi.length) L.push(W.teil('ofengitter', 'Ofengitter', Gi, { mass: null, lager: 'holz' }));
        Lu.forEach((e, i) =>
          L.push(W.teil('lueftung-' + (i + 1), i ? 'Abluftgitter' : 'Zuluftgitter', [e], { kg: 0.5, lager: 'klein' }))
        );
        serie(X, L, T, { art: 'setzen', n: e => (mitte(huelleVon(e.p))[1] > 0 ? [si, -0.6] : [0, 1]) });
        X.mal(griff(T[0], 'schauen', [q[0], q[1] - 0.28, q[2]], [0, -1]));
        W.schritt('probeheizen', 8, TX.saunaFertig({ strom: kw > 0 }), { setzt: L, film: X, minuten: kw ? 90 : 180 });
      }
    }
  }
  // ---------------------------------------------------------------- the end ----------------------------------------------------------------
  function schluss(W, R, haus) {
    const X = film(),
      T = W.leute(4),
      f = GBKAT.FARBEN.find(q => q.id === W.o.farbe),
      farbe = f && f.id !== 'natur' && f.id !== 'schwarz' && !!W.T0 && !(W.T0.fest || []).includes('farbe'),
      S = W.platz.saege,
      y = R[3];
    X.mal(
      griff(T[0], 'schrauben', [R[1] - 0.1, y, 1.2], [0, 1]),
      farbe
        ? griff(T[1], 'streichen', [R[0] + 0.4, y, 1.4], [0, 1], { dauer: 7 })
        : griff(T[1], 'schrauben', [R[0] + 0.1, y, 1.2], [0, 1]),
      griff(T[2], 'holen', [S[0], S[1], 0.7], [0, 1], { teil: 'boecke' })
    );
    X.mal(T.map((w, i) => griff(w, 'schauen', [R[0] + ((R[1] - R[0]) * (i + 0.5)) / 4, y, 1.4], [0, 1], { dauer: 5 })));
    W.schritt('fertig', 9, TX.fertig({ farbe, name: f ? f.name : '', haus, rinne: W.sieh('Dachrinne').length > 0 }), {
      setzt: [],
      nimmt: [...W.hilf.keys()],
      film: X,
      minuten: 180,
    });
    W.hilf.clear();
  }
  // parts of a phase nobody named or placed: a plain step, from the ground up
  // natur-budget: what more money buys (base, insulation, shutters …) comes in steps of its own words before it (g: { id, bt, worte })
  function rest(W, ph) {
    for (const g of GBBDAT.SCHRITTE) if (g.ph === ph) restVon(W, ph, g);
    restVon(W, ph, null);
  }
  function restVon(W, ph, g) {
    const P = [];
    for (const i of [...W.frei]) {
      const p = W.B.parts[i];
      if (p.ph !== ph || (g && !g.bt.includes(p.bt))) continue; // natur-budget
      W.frei.delete(i);
      P.push(Object.assign({}, p, { von_: i }));
    }
    if (!P.length) return;
    // natur-innen: a ceiling, a wall, a floor in strips of 60 cm two people carry through the door (g.bahn: along which axis a part is cut)
    if (g && g.bahn) {
      const A = new Map();
      for (const p of P.splice(0)) {
        const k = g.bahn(p) + (p.bg || '');
        A.set(k, [...(A.get(k) || []), p]);
      }
      for (const [k, Q] of A) {
        const h = huelleVon(Q),
          i = { x: 0, y: 2, z: 4 }[k[0]];
        bahnen(Q, k[0], raster(h[i], h[i + 1], 0.6)).forEach((q, n) =>
          P.push(...q.map(p => Object.assign({}, p, { bahn_: n + 1 })))
        );
      }
    }
    const NAME = {
        holz: 'Holz',
        trim: 'Leisten',
        trimw: 'Leisten',
        boden: 'Bretter',
        moebel: 'Möbel',
        fassV: 'Bretter',
        fassH: 'Bretter',
        schal: 'Bretter',
        glas: 'Glas',
        zink: 'Blech',
        stahl: 'Stahlteile',
        beton: 'Beton',
        platte: 'Platten',
        liner: 'Verkleidung',
        kies: 'Kies',
        erde: 'Erde',
        ton: 'Töpfe',
        pflanze: 'Pflanzen',
      },
      M = new Map();
    P.sort((a, b) => huelle(a)[4] - huelle(b)[4]);
    // small things together by their material, at most forty components
    for (const [i, p] of P.entries()) {
      // (natur-budget: its parts by their name and place: a shutter, a flower box, a lantern is one thing)
      const k = g
        ? p.bt + '|' + (p.bg || '') + '|' + (p.bahn_ || '')
        : P.length > 40
          ? p.m + '|' + Math.floor(huelle(p)[4] / 0.4)
          : String(i);
      M.set(k, [...(M.get(k) || []), p]);
    }
    const nm = p =>
        p.bt ||
        NAME[p.m] ||
        (p.m.startsWith('bl') || p.m.startsWith('dach') ? (p.m.startsWith('dach') ? 'Deckung' : 'Grünes') : 'Zubehör'),
      L = [...M.values()].map((q, i) => W.teil((g ? g.id : 'teil-' + ph) + '-' + (i + 1), nm(q[0]), q)), // natur-budget
      X = film(),
      T = W.leute(3);
    // (natur-innen: facing the wall it belongs to)
    serie(X, L, T, { art: 'setzen', n: g && g.bahn ? e => (WAND[e.p[0].bg] ? hinein(e.p[0].bg) : [0, 1]) : [0, 1] });
    // natur-budget
    if (g) {
      const worte = Object.assign({ sicher: '', material: [] }, g.worte);
      W.schritt(g.id, ph, worte, { setzt: L, film: X, minuten: 30 + L.length * 5 });
      return;
    }
    W.schritt(
      'weiteres-' + ph,
      ph,
      GBLASTBAU.schritt(P.map(nm)) || // natur-last: braces across, ground anchors
        TX.weiteres({ phase: W.phase(ph) || 'Weiteres', namen: [...new Set(P.map(nm))].slice(0, 6) }),
      { setzt: L, film: X, minuten: 30 + L.length * 5 }
    );
  }
  // ---------------------------------------------------------------- the building plans by kind ----------------------------------------------------------------
  function haus(W) {
    const { o, T0 } = W,
      hw = o.w / 2,
      hd = o.d / 2,
      ver = o.veranda > 0 ? o.veranda : 0,
      an = T0.anbau === 'raum' && !!o.an,
      R = [-hw, hw, -hd, hd + ver],
      sattel = o.dach === 'sattel';
    W.annahme('Links und rechts gelten, wenn man im Haus steht und zur Tür schaut.', 'modell');
    W.annahme('Maße und Stückzahlen stammen aus dem Modell, Gewichte aus üblichen Rohdichten.', 'modell');
    W.annahme(
      'Zeiten für geübte Laien, ohne Pausen und Wege. Keine Statik: Bei Glas über Kopf, großen Weiten und viel Schnee vorher einen Zimmermann fragen.'
    );
    anfang(W, R, an);
    fundamentHaus(W, R, an);
    W.rest(1);
    boden(W, ver);
    W.rest(2);
    waende(W, hw, hd, an);
    verandaGeruest(W, hd, ver);
    W.rest(3);
    const og = Math.min(o.ueb, 0.35),
      D = dachstuhl(W, {
        auf: 'dem Rähm',
        beide: 'beide Rähme',
        ueb: og,
        rueck: T0.anbau === 'raum' && !sattel,
        innenOben: an,
        spann: 2 * hd + ver,
        boden: 0.247,
      });
    W.rest(4);
    dachhaut(W, D, { ueb: og, an });
    W.rest(5);
    fassade(W, an);
    fensterUndTueren(W);
    W.rest(6);
    veranda(W);
    rinnen(W, D);
    W.rest(7);
    einrichten(W);
    schluss(W, R, true);
  }
  // ---------------------------------------------------------------- open structures and lean-tos ----------------------------------------------------------------
  // footings of poured concrete with a post base: holes, frames of boards, concrete. P: the parts, k: the holes' side
  function betonpunkte(W, P, k, an, x = {}) {
    if (!P.length) return;
    const C = eckenZuerst(P),
      n = C.length,
      S = W.platz.aushub,
      G = buendel(C),
      m3 = n * k * k * 0.75,
      am = (i, z) => [C[i].c[0], C[i].c[1], z],
      zo = Math.max(...P.map(p => huelle(p)[5]));
    let X = film(),
      T = W.leute(3);
    const H = haufen(W, S, n * k * k * 0.8),
      Lo = C.map((q, i) => loch(W, i, q.c, k, 0.8)),
      rand = [S[0] + H.p[0].r * 0.8, S[1], 0.12];
    X.mal(
      griff(T[0], 'graben', am(0, 0), [0, 1], { teil: Lo[0].id, dauer: 7 }),
      griff(T[2], 'schaufeln', rand, [1, 0], { teil: H.id, dauer: 7 })
    );
    X.mal(griff(T[1], 'messen', am(0, 0), [1, 0.4]));
    for (let i = 1; i < n; i += 2)
      X.mal(
        griff(T[0], 'graben', am(i, 0), [0, 1], { teil: Lo[i].id, dauer: 4, schnell: true }),
        i + 1 < n && griff(T[1], 'graben', am(i + 1, 0), [0, 1], { teil: Lo[i + 1].id, dauer: 4, schnell: true }),
        griff(T[2], 'stampfen', am(i - 1, 0), [1, 0.3], { dauer: 4, schnell: true })
      );
    W.schritt('graben', 1, TX.betonLoecher({ n, an, k }), { setzt: [H, ...Lo], film: X, minuten: 20 + n * 45 });
    // frames
    X = film();
    T = W.leute(3);
    const Sch = G.map((Q, i) =>
      W.teil(
        'schalung-' + (i + 1),
        'Schalrahmen ' + (i + 1),
        Q.flatMap(q => {
          const h = huelle(q.p),
            d = 0.024;
          return [
            box('schal', h[0] - d, h[1] + d, h[3], h[3] + d, 0, h[5] + 0.01, 'x'),
            box('schal', h[0] - d, h[1] + d, h[2] - d, h[2], 0, h[5] + 0.01, 'x'),
            box('schal', h[0] - d, h[0], h[2], h[3], 0, h[5] + 0.01, 'y'),
            box('schal', h[1], h[1] + d, h[2], h[3], 0, h[5] + 0.01, 'y'),
          ];
        }),
        { hilf: 'schalung', kg: 2 * Q.length, mass: null, lager: 'bretter' }
      )
    );
    serie(X, Sch, T, {
      art: 'setzen',
      fest: 'haemmern',
      pruef: 'wasserwaage',
      n: [0, 1],
      an: t => [mitte(huelle(t.p[0])), mitte(huelle(t.p[0]))],
      orte: t => [mitte(huelle(t.p[0]))],
    });
    W.schritt('schalung', 1, TX.betonSchalen({ n, ueber: zo, k }), { setzt: Sch, film: X, minuten: 20 + n * 15 });
    // concrete
    X = film();
    T = W.leute(4);
    const Mi = W.platz.misch,
      Ku = W.teil(
        'mischkuebel',
        'Mischkübel',
        [
          box('tonne', Mi[0] - 0.45, Mi[0] + 0.45, Mi[1] - 0.3, Mi[1] + 0.3, 0, 0.04, 'x'),
          box('tonne', Mi[0] - 0.45, Mi[0] + 0.45, Mi[1] - 0.3, Mi[1] - 0.27, 0.04, 0.28, 'x'),
          box('tonne', Mi[0] - 0.45, Mi[0] + 0.45, Mi[1] + 0.27, Mi[1] + 0.3, 0.04, 0.28, 'x'),
          box('tonne', Mi[0] - 0.45, Mi[0] - 0.42, Mi[1] - 0.27, Mi[1] + 0.27, 0.04, 0.28, 'y'),
          box('tonne', Mi[0] + 0.42, Mi[0] + 0.45, Mi[1] - 0.27, Mi[1] + 0.27, 0.04, 0.28, 'y'),
          box('beton', Mi[0] - 0.42, Mi[0] + 0.42, Mi[1] - 0.27, Mi[1] + 0.27, 0.04, 0.2, 'x'),
        ],
        { hilf: 'misch', kg: 6, mass: null, lager: 'klein' }
      ),
      Fu = C.map((q, i) =>
        W.teil('fund-' + (i + 1), 'Fundament ' + (i + 1), [q.p], {
          kg: k * k * 0.75 * 2300,
          mass: [k * 100, k * 100, 80].map(Math.round),
          lager: 'schuett',
        })
      ),
      mi = [Mi[0], Mi[1], 0.22];
    X.mal(griff(T[3], 'setzen', mi, [1, 0], { teil: Ku.id }));
    X.mal(
      griff(T[3], 'mischen', mi, [1, 0], { ort: 'misch', dauer: 8 }),
      griff(T[2], 'schaufeln', mi, [0, 1], { ort: 'misch', dauer: 8 })
    );
    // the first slowly, then two at a time: one pours, the other as well, the third draws the one before level
    X.mal(
      griff(T[0], 'giessen', am(0, zo), [0, 1], { teil: Fu[0].id }),
      griff(T[1], 'stampfen', am(0, 0.02), [1, 0.4]),
      griff(T[3], 'mischen', mi, [1, 0], { ort: 'misch', dauer: 6 })
    );
    for (let i = 1; i < n; i += 2)
      X.mal(
        griff(T[0], 'giessen', am(i, zo), [0, 1], { teil: Fu[i].id, dauer: 4, schnell: true }),
        i + 1 < n && griff(T[2], 'giessen', am(i + 1, zo), [0, 1], { teil: Fu[i + 1].id, dauer: 4, schnell: true }),
        griff(T[1], 'abziehen', am(i - 1, zo), [1, 0.4], { dauer: 4, schnell: true }),
        griff(T[3], 'mischen', mi, [1, 0], { ort: 'misch', dauer: 4, schnell: true })
      );
    X.mal(griff(T[1], 'abziehen', am(n - 1, zo), [1, 0.4]), griff(T[0], 'wasserwaage', am(0, zo), [0, 1]));
    W.schritt('beton', 1, TX.betonGiessen({ n, m3, schuh: x.schuh !== false }), {
      setzt: [Ku, ...Fu],
      danach: W.weg('misch'),
      film: X,
      minuten: 60 + n * 25,
      warten: 48,
    });
    W.annahme(
      'Fundamente 80 cm tief, so tief friert es hier; im Mittelgebirge ist 1 m besser. Gezeichnet ist nur der Kopf. Der Boden ist gewachsen und trägt.'
    );
  }
  // the posts, each with two props until the braces hold; then the plates on them
  function pfosten(W, x) {
    const c = p => mitte(huelle(p)),
      A = W.nimm('Pfosten').sort((a, b) => c(b)[1] - c(a)[1] || c(a)[0] - c(b)[0]),
      n0 = A.length;
    if (!n0) return;
    const q = Math.round((huelle(A[0])[1] - huelle(A[0])[0]) * 100),
      Pt = A.map((p, i) =>
        W.teil('pfosten-' + (i + 1), 'Pfosten ' + (c(p)[1] > 0 ? 'vorn ' : 'hinten ') + (i + 1), [p])
      ),
      // the props lean outwards, at a wall only to the front and the side
      St = A.map((p, i) => {
        const m = c(p),
          z = Math.min(1.45, huelle(p)[5] - 0.4),
          sy = x.an ? 1 : Math.sign(m[1]) || 1,
          sx = Math.sign(m[0]) || 1,
          e = q / 200 + 0.035;
        return W.teil(
          'pfostenstuetze-' + (i + 1),
          'Stützen am Pfosten ' + (i + 1),
          [
            stab([m[0], m[1] + sy * 1.0, 0.05], [m[0], m[1] + sy * e, z]),
            stab([m[0] + sx * 1.0, m[1], 0.05], [m[0] + sx * e, m[1], z]),
            box('holz', m[0] + 0.02, m[0] + 0.07, m[1] + sy * 1.0 - 0.025, m[1] + sy * 1.0 + 0.025, 0, 0.3, 'z'),
            box('holz', m[0] + sx * 1.0 - 0.025, m[0] + sx * 1.0 + 0.025, m[1] + 0.02, m[1] + 0.07, 0, 0.3, 'z'),
          ],
          { hilf: 'pfostenstuetze', kg: 6, mass: null, lager: 'holz' }
        );
      }),
      stelle = (X, T, i, s) => {
        const a = halt(Pt[i])[0],
          m = c(A[i]),
          sy = x.an ? 1 : Math.sign(m[1]) || 1,
          sx = Math.sign(m[0]) || 1,
          d = s ? 3 : 5;
        if (!s) bringen(X, Pt[i], [T[0], T[1]], [0, sy]);
        else
          X.mal(
            griff(T[0], 'setzen', a, [0, sy], {
              teil: Pt[i].id,
              mit: schwer(Pt[i]) ? T[1] : null,
              an2: a,
              n2: [sx, 0],
              dauer: 3,
              schnell: true,
            })
          );
        X.mal(
          griff(T[0], 'halten', a, [0, sy], { dauer: d, schnell: s }),
          griff(T[1], 'setzen', [m[0] + sx * 0.5, m[1], 0.75], [0.3 * sx, 1], { teil: St[i].id, dauer: d, schnell: s }),
          griff(T[2], 'wasserwaage', a, [-sx, 0.2 * sy], { dauer: d, schnell: s })
        );
        X.mal(
          griff(T[0], 'schrauben', [m[0], m[1], 0.1], [0, sy], { dauer: 3, schnell: s }),
          griff(T[1], 'haemmern', [m[0] + sx, m[1], 0.32], [sx, 0], { dauer: 3, schnell: s })
        );
      },
      l = i => laengstes([A[i]]).l;
    let X = film(),
      T = W.leute(3);
    X.mal(
      griff(T[1], 'haemmern', [c(A[0])[0], c(A[0])[1] + 0.16, 0.06], [0, 1]),
      griff(T[2], 'schaufeln', [c(A[0])[0] + 0.2, c(A[0])[1], 0], [1, 0.2])
    );
    stelle(X, T, 0, false);
    W.schritt('pfosten-1', 3, TX.pfosten1({ q, l: l(0) }), {
      setzt: [Pt[0], St[0]],
      nimmt: [...W.weg('schalung'), ...W.weg('grube'), ...W.weg('schnur')],
      film: X,
      minuten: 45,
    });
    if (n0 > 1) {
      X = film();
      T = W.leute(3);
      const setzt = [];
      for (let i = 1; i < n0; i++) {
        stelle(X, T, i, true);
        setzt.push(Pt[i], St[i]);
      }
      const l2 = Math.max(...A.map((p, i) => l(i)));
      X.mal(
        griff(T[0], 'messen', [c(A[0])[0], c(A[0])[1], l(0)], [0, 1], {
          mit: T[1],
          an2: [c(A[n0 - 1])[0], c(A[n0 - 1])[1], l(0)],
          n2: [0, x.an ? 1 : -1],
        })
      );
      W.schritt(
        'pfosten-2',
        3,
        TX.pfosten2({
          n: n0 - 1,
          q,
          l: l(0),
          l2,
          hoch: c(A[A.findIndex((p, i) => l(i) === l2)])[1] > 0 ? 'vorn' : 'hinten',
        }),
        { setzt, film: X, minuten: (n0 - 1) * 25 }
      );
    }
  }
  function pfetten(W) {
    const P = W.nimm('Pfette').sort((a, b) => mitte(huelle(b))[1] - mitte(huelle(a))[1]),
      F2 = W.nimm('Fußpfette'),
      Z = W.nimm('Zange'),
      Q = F2.length ? F2 : Z,
      K = W.nimm('Kopfband');
    if (P.length) {
      const X = film(),
        T = W.leute(4),
        L = [
          ...P.map((p, i) =>
            W.teil(
              'pfette-' + (i + 1),
              P.length > 1 ? 'Pfette ' + (mitte(huelle(p))[1] > 0 ? 'vorn' : 'hinten') : 'Pfette',
              [p]
            )
          ),
          ...Q.map((p, i) =>
            W.teil(
              (F2.length ? 'fusspfette-' : 'zange-') + (i + 1),
              (F2.length ? 'Fußpfette ' : 'Zange ') + (mitte(huelle(p))[0] < 0 ? 'links' : 'rechts'),
              [p]
            )
          ),
        ];
      serie(X, L, T, {
        art: 'setzen',
        pruef: 'wasserwaage',
        n: t => {
          const c = mitte(huelleVon(t.p));
          return /pfette-|zange-/.test(t.id) && !t.id.startsWith('pfette')
            ? [Math.sign(c[0]) || 1, 0]
            : [0, Math.sign(c[1]) || 1];
        },
      });
      W.schritt(
        'pfetten',
        3,
        TX.pfetten({
          n: P.length,
          l: laengstes(P).l,
          kg: L[0].kg,
          quer: F2.length ? 'Fußpfette' : Z.length ? 'Zange' : null,
          lq: Q.length ? laengstes(Q).l : 0,
          pf: W.teile.filter(t => /^pfosten-\d/.test(t.id)).length, // v25-praxis
        }),
        {
          setzt: L,
          film: X,
          minuten: 30 + L.length * 20,
        }
      );
    }
    if (K.length) {
      const X = film(),
        T = W.leute(3),
        c = p => mitte(huelle(p)),
        L = K.sort((a, b) => c(b)[1] - c(a)[1] || c(a)[0] - c(b)[0]).map((p, i) =>
          W.teil('kopfband-' + (i + 1), 'Kopfband ' + (i + 1), [p])
        );
      serie(X, L, T, { art: 'setzen', n: t => [0, Math.sign(mitte(huelleVon(t.p))[1]) || 1] });
      X.mal(griff(T[1], 'halten', halt(L[0])[0], [0, 1], { dauer: 4 }));
      W.schritt('kopfbaender', 3, TX.kopfbaender({ n: K.length }), {
        setzt: L,
        nimmt: W.weg('pfostenstuetze'),
        film: X,
        minuten: 20 + K.length * 12,
      });
    }
  }
  // what a lean-to hangs on: a plate on the wall, or one on brackets over the house's roof
  function wandauflager(W) {
    const Sb = W.nimm('Streichbalken'),
      An = W.nimm('Anker'),
      Dp = W.nimm('Dachpfette'),
      Sh = W.nimm('Sparrenhalter');
    if (Sb.length) {
      const X = film(),
        T = W.leute(4),
        h = huelleVon(Sb),
        t = W.teil('streichbalken', 'Streichbalken', Sb),
        st = [0.2, 0.8].map((u, i) => {
          const x0 = h[0] + (h[1] - h[0]) * u;
          return W.teil(
            'balkenstuetze-' + (i + 1),
            'Stütze unter dem Balken ' + (i + 1),
            [stab([x0, h[3] + 0.35, 0.03], [x0, (h[2] + h[3]) / 2 + 0.01, h[4] - 0.03])],
            { hilf: 'balkenstuetze', kg: 4, lager: 'holz' }
          );
        }),
        a = An.length
          ? W.teil('anker', An.length + ' Anker', An, { kg: 0.3 * An.length, mass: null, lager: 'klein' })
          : null;
      X.mal(griff(T[0], 'messen', [h[0], h[3], h[5]], [0, 1], { mit: T[1], an2: [h[1], h[3], h[5]], n2: [0, 1] }));
      X.mal(st.map((e, i) => griff(T[i], 'setzen', halt(e)[0], [i ? 0.4 : -0.4, 1], { teil: e.id })));
      bringen(X, t, [T[0], T[1]], [0, 1], { n2: [0, 1] });
      X.mal(griff(T[2], 'wasserwaage', mitte(h), [0, 1]));
      An.forEach((p, i) =>
        X.mal(
          griff(T[i % 2], i ? 'schrauben' : 'bohren', p.c, [0, 1], {
            teil: i ? null : a.id,
            dauer: i ? 2 : 5,
            schnell: i > 0,
          }),
          griff(T[2], 'halten', [p.c[0] + (i % 2 ? -0.6 : 0.6), p.c[1], p.c[2]], [0, 1], {
            dauer: i ? 2 : 5,
            schnell: i > 0,
          })
        )
      );
      W.schritt('streichbalken', 3, TX.streichbalken({ l: laengstes(Sb).l, kg: t.kg, n: An.length, h: h[5] }), {
        setzt: [...st, t, ...(a ? [a] : [])],
        danach: W.weg('balkenstuetze'),
        film: X,
        minuten: 60 + An.length * 10,
      });
    }
    if (Dp.length) {
      const X = film(),
        T = W.leute(4),
        H = gruppen(Sh).map(([, P], i) =>
          W.teil('sparrenhalter-' + (i + 1), 'Sparrenhalter ' + (i + 1), P, { kg: 3, lager: 'klein' })
        ),
        t = W.teil('dachpfette', 'Pfette auf dem Dach', Dp),
        h = huelleVon(Dp);
      serie(X, H, T, { art: 'setzen', n: [0, 1], orte: e => [mitte(huelleVon(e.p))] });
      bringen(X, t, T, [0, 1], { n2: [0, 1] });
      X.mal(
        griff(T[0], 'schrauben', [h[0] + 0.2, h[3], h[4]], [0, 1]),
        griff(T[1], 'schrauben', [h[1] - 0.2, h[3], h[4]], [0, 1]),
        griff(T[2], 'wasserwaage', mitte(h), [0, 1])
      );
      W.schritt('dachpfette', 3, TX.dachhalter({ n: H.length, l: laengstes(Dp).l }), {
        setzt: [...H, t],
        film: X,
        minuten: 60 + H.length * 25,
      });
      W.annahme(
        'Die Pfette steht auf dem Dach des Hauses. Ob dessen Sparren die Last tragen, ist nicht gerechnet: vorher einen Zimmermann fragen.'
      );
    }
  }
  // the deck of a veranda or a timber terrace: joists, boards, fascias
  function holzdeck(W, ph, x) {
    const J = W.nimm('Deckbalken').sort((a, b) => a.a[0] - b.a[0]),
      D = W.nimm('Terrassendiele'),
      Bl = W.nimm('Blende');
    const Uz = W.nimm('Unterzug').sort((a, b) => b.a[2] - a.a[2]);
    if (Uz.length) {
      const X = film(),
        T = W.leute(3),
        L = Uz.map((p, i) => W.teil('unterzug-' + (i + 1), 'Unterzug ' + (i + 1), [p]));
      serie(X, L, T, { pruef: 'wasserwaage', n: [-1, 0], n2: [1, 0], an: stoss });
      W.schritt(
        'unterzuege',
        ph[0],
        TX.unterzuege({ n: Uz.length, l: laengstes(Uz).l, ab: Uz.length > 1 ? Uz[0].a[2] - Uz[1].a[2] : 0 }),
        {
          setzt: L,
          nimmt: [...W.weg('schalung'), ...W.weg('grube'), ...W.weg('schnur')],
          film: X,
          minuten: 30 + L.length * 20,
        }
      );
    }
    if (J.length) {
      const X = film(),
        T = W.leute(3),
        ord = [J[0], J[J.length - 1], ...J.slice(1, -1)].filter((p, i, A) => A.indexOf(p) === i),
        L = ord.map(p => W.teil('deckbalken-' + (J.indexOf(p) + 1), 'Deckbalken ' + (J.indexOf(p) + 1), [p]));
      serie(X, L, T, { pruef: 'wasserwaage', n: (t, i) => (i === 0 ? [-1, 0] : [1, 0]) });
      W.schritt(
        'deckbalken',
        ph[0],
        TX.deckbalken({ n: J.length, l: laengstes(J).l, ab: J.length > 1 ? J[1].a[0] - J[0].a[0] : 0.5, frei: !x.an }),
        {
          setzt: L,
          nimmt: [...W.weg('schalung'), ...W.weg('grube'), ...W.weg('schnur')],
          film: X,
          minuten: 30 + J.length * 12,
        }
      );
    }
    if (D.length) {
      const h = huelleVon(D),
        X = film(),
        T = W.leute(3),
        R = bahnen(D, 'y', raster(h[2], h[3], 0.145 * W.breit)),
        L = R.map((p, i) => W.teil('terrassendiele-' + (i + 1), 'Terrassendiele ' + (i + 1), p));
      serie(X, L, T, { pruef: 'messen', n: [0, 1] });
      W.schritt(
        'terrassendielen',
        ph[1],
        TX.deckdielen({
          n: anzahl(h[2], h[3], 0.145),
          l: h[1] - h[0],
          balken: J.length,
          m2: (h[1] - h[0]) * (h[3] - h[2]),
          dick: h[5] - h[4],
          frei: !x.an,
        }),
        { setzt: L, film: X, minuten: 30 + L.length * 12 }
      );
    }
    const St = W.nimm('Trittstufe');
    if (Bl.length) {
      const X = film(),
        T = W.leute(3),
        nn = t => {
          const h = huelleVon(t.p),
            c = mitte(h);
          return h[1] - h[0] > h[3] - h[2] ? [0, Math.sign(c[1]) || 1] : [Math.sign(c[0]) || 1, 0];
        },
        L = Bl.map((p, i) => W.teil('blende-' + (i + 1), 'Blende ' + (i + 1), [p]));
      serie(X, L, T, { art: 'setzen', n: nn, n2: nn });
      W.schritt(
        'blenden',
        ph[1],
        TX.blenden({ n: Bl.length, lfm: Bl.reduce((s, p) => s + enden(p).l, 0), luft: huelleVon(Bl)[4] }),
        {
          setzt: L,
          film: X,
          minuten: 20 + Bl.length * 15,
        }
      );
    }
    if (St.length) {
      const X = film(),
        T = W.leute(2),
        t = W.teil('trittstufe', 'Trittstufe', St, { kg: 14 }),
        h = huelleVon(St);
      serie(X, [t], T, { art: 'setzen', fest: 'klopfen', pruef: 'wasserwaage', n: [0, 1] });
      W.schritt('trittstufe', ph[1], TX.verandaStufe({ b: h[1] - h[0], h: h[5], wo: x.an ? 'Veranda' : 'Terrasse' }), {
        setzt: [t],
        film: X,
        minuten: 40,
      });
    }
  }
  function gelaender(W, ph) {
    const Po = W.nimm('Geländerpfosten'),
      H = W.nimm('Geländerholm'),
      S = W.nimm('Geländerstab');
    if (!H.length) return;
    const X = film(),
      T = W.leute(4),
      pk = Math.max(3, Math.ceil(S.length / 24)),
      nn = t => {
        const h = huelleVon(t.p),
          c = mitte(h);
        return h[1] - h[0] > h[3] - h[2] + 0.1 ? [0, 1] : [Math.sign(c[0]) || 1, 0];
      },
      L = Po.map((p, i) => W.teil('gelaenderpfosten-' + (i + 1), 'Geländerpfosten ' + (i + 1), [p])),
      M = [];
    for (const [, P] of gruppen(H))
      M.push(
        ...P.sort((a, b) => a.a[4] - b.a[4]).map(p => W.teil('holm-' + (M.length + 1), 'Holm ' + (M.length + 1), [p]))
      );
    for (const [, P] of gruppen(S))
      for (let i = 0; i < P.length; i += pk) M.push(W.teil('staebe-1', 'Stäbe', P.slice(i, i + pk)));
    serie(X, [...L, ...M], T, { art: 'setzen', n: nn, n2: nn });
    const h = huelleVon(H),
      zd = Math.min(...H.map(p => p.a[4]));
    W.schritt(
      'gelaender',
      ph,
      TX.gelaenderDeck({ felder: H.length / 2, staebe: S.length, h: h[5] - zd + 0.1, pfosten: Po.length }),
      { setzt: [...L, ...M], film: X, minuten: 60 + S.length * 4 }
    );
  }
  function offen(W) {
    const { o, T0 } = W,
      hw = o.w / 2,
      hd = o.d / 2,
      an = !!T0.anbau && !!o.an,
      lehnt = !!T0.anbau,
      R = [-hw, hw, -hd, hd],
      og = o.dach === 'pergola' ? 0 : Math.min(o.ueb, lehnt ? 0.3 : 0.35);
    W.annahme('Links und rechts gelten, wenn man unter dem Dach steht und nach vorn schaut.', 'modell');
    W.annahme('Maße und Stückzahlen stammen aus dem Modell, Gewichte aus üblichen Rohdichten.', 'modell');
    W.annahme(
      'Zeiten für geübte Laien, ohne Pausen und Wege. Keine Statik: Bei großen Weiten und viel Schnee vorher einen Zimmermann fragen.'
    );
    anfang(W, R, an);
    betonpunkte(W, W.nimm('Fundament'), 0.3, an);
    const U = W.nimm('Unterlage');
    if (U.length) {
      const C = eckenZuerst(U),
        G = buendel(C),
        X = film(),
        T = W.leute(3),
        L = G.map((Q, i) =>
          W.teil(
            'unterlage-' + (i + 1),
            Q.length > 1 ? 'Betonsteine ' + (i + 1) : 'Betonstein ' + (i + 1),
            Q.map(q => q.p),
            { kg: Math.min(24, 8 * Q.length), mass: [8, 20, 20] }
          )
        ),
        p1 = t => [mitte(huelle(t.p[0]))];
      serie(X, L, T, { fest: 'klopfen', pruef: 'wasserwaage', n: [0, 1], orte: p1, an: t => [p1(t)[0], p1(t)[0]] });
      W.schritt('unterlagen', 1, TX.unterlagen({ n: U.length, h: huelleVon(U)[5] }), {
        setzt: L,
        film: X,
        minuten: 30 + U.length * 8,
      });
    }
    W.rest(1);
    wandauflager(W);
    pfosten(W, { an });
    pfetten(W);
    W.rest(3);
    const Au = W.nimm('Auflageholz').sort((a, b) => a.a[0] - b.a[0]);
    let D = null;
    if (Au.length) {
      const X = film(),
        T = W.leute(4),
        L = Au.map((p, i) => W.teil('auflage-' + (i + 1), 'Auflageholz ' + (i + 1), [p]));
      // one stands in front, one behind: each at his end
      serie(X, L, T, {
        n: [0, 1],
        n2: [0, -1],
        an: t => [stoss(t)[1], stoss(t)[0]],
        orte: t => [stoss(t)[1], stoss(t)[0]],
      });
      W.schritt(
        'auflagehoelzer',
        4,
        TX.auflage({ n: Au.length, l: laengstes(Au).l, ab: Au.length > 1 ? Au[1].a[0] - Au[0].a[0] : 0.5, ueb: o.ueb }),
        { setzt: L, film: X, minuten: 30 + Au.length * 15 }
      );
    } else {
      D = dachstuhl(W, {
        auf: lehnt ? 'beiden Balken' : o.dach === 'sattel' && o.first === 'giebel' ? 'der Fußpfette' : 'der Pfette',
        beide: lehnt ? (an ? 'den Balken am Haus und die Pfette vorn' : 'beide Pfetten') : 'beide Pfetten',
        ueb: og,
        rueck: lehnt,
        innenOben: an,
        offen: true,
        spann: 2 * hd,
        boden: 0,
      });
      W.rest(4);
      dachhaut(W, D, { ueb: og, an });
      if (T0.eigen) GBWWERK.licht(W, WERKZEUG); // v25-werkstatt
      W.rest(5);
    }
    if (T0.eigen) GBWWERK.seiten(W, WERKZEUG); // v25-werkstatt
    // ---- a wood store's slatted walls: from the ground up, all three sides
    const La = W.nimm('Latte');
    if (La.length) {
      const X = film(),
        T = W.leute(4),
        N = new Map(),
        L = La.sort((a, b) => a.a[4] - b.a[4]).map((p, i) => {
          const c = mitte(huelle(p)),
            k = p.bg === 'h' ? 'h' : c[0] < 0 ? 'l' : 'r',
            t = W.teil(
              'latte-' + (i + 1),
              'Latte ' +
                WAND[k].name.toLowerCase().replace('rückwand', 'Rückwand').replace('wand', 'Wand') +
                ' ' +
                (Math.floor(i / 3) + 1),
              [p]
            );
          N.set(t.id, WAND[k].n);
          return t;
        });
      serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n: t => N.get(t.id) });
      W.schritt(
        'latten',
        6,
        TX.latten({ reihen: Math.round(La.length / 3), lfm: La.reduce((s, p) => s + enden(p).l, 0) }),
        { setzt: L, nimmt: W.weg('pfostenstuetze'), film: X, minuten: 30 + La.length * 5 }
      );
    }
    W.rest(6);
    holzdeck(W, [7, 7], { an });
    gelaender(W, 7);
    const Lg = W.nimm('Lagerholz');
    if (Lg.length) {
      const X = film(),
        T = W.leute(2),
        L = Lg.map((p, i) => W.teil('lagerholz-' + (i + 1), 'Lagerholz ' + (i + 1), [p]));
      serie(X, L, T, { fest: 'klopfen', pruef: 'wasserwaage', n: [0, 1] });
      W.schritt('lagerhoelzer', 7, TX.lagerUnten({ n: Lg.length, l: laengstes(Lg).l }), {
        setzt: L,
        film: X,
        minuten: 20 + Lg.length * 10,
      });
    }
    kiesflaeche(W, W.nimm('Kiesboden'), 7, 'kiesboden');
    if (T0.eigen) GBWWERK.boden(W, WERKZEUG); // v25-werkstatt
    rinnen(W, D || []);
    W.rest(7);
    einrichten(W);
    schluss(W, R, false);
  }
  // a floor of gravel, filled in strips from the back
  function kiesflaeche(W, P, ph, id, x = {}) {
    if (!P.length) return;
    const h = huelleVon(P),
      n = Math.max(2, Math.min(4, Math.round(h[3] - h[2]))),
      X = film(),
      T = W.leute(3),
      m2 = (h[1] - h[0]) * (h[3] - h[2]),
      L = bahnen(P, 'y', raster(h[2], h[3], (h[3] - h[2]) / n)).map((p, i) =>
        W.teil('kies-' + (i + 1), 'Kies, Feld ' + (i + 1), p, { mass: null, lager: 'schuett' })
      );
    X.mal(
      griff(T[0], 'graben', [h[0] + 0.4, h[3] - 0.2, 0], [0, 1]),
      griff(T[1], 'graben', [h[1] - 0.4, h[3] - 0.2, 0], [0, 1])
    );
    L.forEach((t, i) => {
      const c = mitte(huelleVon(t.p));
      X.mal(
        griff(T[0], 'schaufeln', [h[0] + (h[1] - h[0]) * 0.3, c[1], 0.03], [0, 1], {
          teil: t.id,
          dauer: i ? 4 : 6,
          schnell: i > 0,
        }),
        griff(T[2], 'schaufeln', [h[0] + (h[1] - h[0]) * 0.7, c[1], 0.03], [0, 1], { dauer: i ? 4 : 6, schnell: i > 0 })
      );
    });
    X.mal(griff(T[1], 'abziehen', [(h[0] + h[1]) / 2, h[3] - 0.3, 0.03], [0, 1]));
    W.schritt(id, ph, TX.kiesboden({ m2 }), { setzt: L, nimmt: x.nimmt || [], film: X, minuten: 30 + m2 * 12 });
  }
  // the tools for the small things' plans (gbau/gb_werk_klein.js)
  const WERKZEUG = {
    r3,
    film,
    griff,
    serie,
    bringen,
    halt,
    stoss,
    dreh,
    mitte,
    huelle,
    huelleVon,
    enden,
    vol,
    box,
    stab,
    bahnen,
    raster,
    gruppen,
    boecke,
    haufen,
    massVon,
    schwer,
    anfang,
    betonpunkte,
    holzdeck,
    gelaender,
    schluss,
    kiesflaeche,
    tischUndBaenke,
    abstand, // natur-haeuser
    fern, // natur-haeuser
  };
  function bauplan(W) {
    W.rest = ph => rest(W, ph);
    const T = W.T0;
    if (W.B.bau) return void GBWHAUS.plan(W, WERKZEUG); // natur-haeuser: a house of a file of its own names its steps
    if (T.kind === 'haus') return haus(W);
    if (T.kind === 'offen') return offen(W);
    if (GBWKLEIN.plan(W, WERKZEUG)) {
      for (let ph = 1; ph <= 8; ph++) W.rest(ph);
      return null;
    }
    // until their own plan is written: phase by phase
    const { o } = W,
      R = [-o.w / 2, o.w / 2, -o.d / 2, o.d / 2],
      an = !!o.an;
    anfang(W, R, an);
    for (let ph = 1; ph <= 8; ph++) W.rest(ph);
    schluss(W, R, false);
  }
  // ---------------------------------------------------------------- the laws ----------------------------------------------------------------
  // What is wrong with a plan of the building B, as sentences ([]: nothing). Works for every plan of the contract, this module's and others’
  // (gbau/gb_wg_plan.js, gbau/gb_gelaende_werk.js …). x: { streng: false } leaves out what only this module's plans promise (exact
  // distances between slanted parts, two people named in every grip); x.wand: parts may also hang on a wall behind them (y ≤ x.wand)
  function pruefe(B, W, x = {}) {
    const out = [],
      sag = t => {
        if (out.length < 200) out.push(t);
      };
    if (!W) return ['kein Plan'];
    const T = new Map(),
      nah = 0.031,
      wand = x.wand != null ? x.wand : B && B.o && B.o.an ? -B.o.d / 2 + 0.07 : null,
      kasten = new Map(),
      K = t => {
        if (!kasten.has(t.id)) kasten.set(t.id, { h: huelleVon(t.p), q: t.p.map(p => ({ p, h: huelle(p) })) });
        return kasten.get(t.id);
      },
      paare = new Map(),
      beruehrt = (a, b) => {
        const A = K(a),
          C = K(b);
        if (fern(A.h, C.h) > nah) return false;
        const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
        if (!paare.has(k))
          paare.set(
            k,
            A.q.some(p => C.q.some(q => fern(p.h, q.h) <= nah && (x.streng === false || abstand(p.p, q.p) <= nah)))
          );
        return paare.get(k);
      },
      // natur waerme: a stove set into a house stands on its floor (vs/vs_waerme_ort.js zb), its chimney goes through its roof (zd)
      boden = 0.031 + ((B && B.o && B.o.zb) || 0),
      // on the ground, or on the wall of the house it leans on
      ruht = t => !t.p.length || K(t).h[4] <= boden || (wand != null && K(t).h[2] <= wand);
    for (const t of W.teile) {
      if (T.has(t.id)) sag(`Teil ${t.id}: doppelte Kennung`);
      T.set(t.id, t);
      if (
        !t.name ||
        !(t.kg > 0) ||
        !['holz', 'bretter', 'platten', 'glas', 'stein', 'schuett', 'blech', 'klein'].includes(t.lager)
      )
        sag(`Teil ${t.id}: Name, Gewicht oder Lager fehlt`);
    }
    const da = new Map(),
      oft = new Map(),
      sids = new Set(),
      worte = new Map();
    W.schritte.forEach((s, i) => {
      const wo = `Schritt ${s.nr} (${s.id})`;
      if (s.nr !== i + 1) sag(`${wo}: falsche Nummer`);
      if (sids.has(s.id)) sag(`${wo}: doppelte Kennung`);
      sids.add(s.id);
      for (const k of ['titel', 'was', 'achten', 'fehler', 'phase'])
        if (!s[k] || s[k].length < 4) sag(`${wo}: ${k} fehlt`);
      for (const k of ['titel', 'was', 'achten', 'fehler', 'sicher'])
        if (/undefined|NaN|null|\[object|Infinity| {2}|\s[.,]|\.\.(?!\.)/.test(s[k] || ''))
          sag(`${wo}: ${k} hat einen Fehler im Text: ${s[k]}`);
      for (const k of ['titel', 'was', 'achten', 'fehler']) {
        const w = k + '|' + s[k];
        if (worte.has(w)) sag(`${wo}: ${k} wie in Schritt ${worte.get(w)}`);
        worte.set(w, s.nr);
      }
      if (!s.werkzeug || !s.werkzeug.length) sag(`${wo}: kein Werkzeug`);
      if (!s.griffe || !s.griffe.length) sag(`${wo}: kein Griff`);
      if (!(s.minuten > 0) || !(s.leute >= 1 && s.leute <= 4)) sag(`${wo}: Zeit oder Leute`);
      for (const id of s.nimmt || []) {
        const t = T.get(id);
        if (!t || !t.hilf) sag(`${wo}: nimmt ${id}, das kein Hilfsteil ist`);
        else if (!da.has(id)) sag(`${wo}: nimmt ${id}, das nicht steht`);
      }
      // set one after the other: each touches the ground or what already stands
      const neu = [];
      for (const id of s.setzt || []) {
        const t = T.get(id);
        if (!t) {
          sag(`${wo}: setzt das unbekannte ${id}`);
          continue;
        }
        oft.set(id, (oft.get(id) || 0) + 1);
        if (!ruht(t)) {
          let ok = [...neu, ...da.values()].some(e => beruehrt(t, e));
          // (a plan of others may name the parts of a step in any order)
          if (!ok && x.streng === false) ok = s.setzt.some(e => e !== id && T.has(e) && beruehrt(t, T.get(e)));
          if (!ok) sag(`${wo}: ${id} hängt in der Luft`);
        }
        if (schwer(t) && s.leute < 2) sag(`${wo}: ${id} (${t.kg} kg) braucht zwei Leute`);
        neu.push(t);
      }
      for (const t of neu) da.set(t.id, t);
      for (const id of s.nimmt || []) da.delete(id);
      // … and when the step is done nothing floats: everything standing hangs together down to the ground
      const alle = [...da.values()],
        fest = new Set(alle.filter(ruht).map(t => t.id));
      let offen = alle.filter(t => !fest.has(t.id)),
        front = alle.filter(t => fest.has(t.id));
      while (front.length && offen.length) {
        const nun = [];
        offen = offen.filter(t => {
          if (!front.some(e => beruehrt(t, e))) return true;
          nun.push(t);
          return false;
        });
        front = nun;
      }
      if (offen.length)
        sag(
          `${wo}: danach hängen ${offen
            .slice(0, 4)
            .map(t => t.id)
            .join(', ')} in der Luft`
        );
      // grips
      const zeiten = new Map(),
        gefasst = new Set();
      for (const g of s.griffe || []) {
        if (!(g.wer >= 0 && g.wer <= 3) || !g.an || g.an.length !== 3 || !g.an.every(Number.isFinite) || !(g.dauer > 0))
          sag(`${wo}: Griff ${g.art} unvollständig`);
        if (!DAUER[g.art]) sag(`${wo}: unbekannter Griff ${g.art}`);
        if (!g.n || Math.abs(Math.hypot(g.n[0], g.n[1]) - 1) > 0.01) sag(`${wo}: Griff ${g.art} ohne Richtung`);
        if (g.teil) {
          if (!T.has(g.teil)) sag(`${wo}: Griff am unbekannten ${g.teil}`);
          else if (
            T.get(g.teil) &&
            x.streng !== false &&
            ['holen', 'tragen', 'setzen', 'legen'].includes(g.art) &&
            schwer(T.get(g.teil)) &&
            g.mit == null
          )
            sag(`${wo}: ${g.teil} (${T.get(g.teil).kg} kg) trägt einer allein`);
          gefasst.add(g.teil);
        }
        if (x.streng !== false)
          for (const w of [g.wer, g.mit])
            if (w != null) {
              const z = g.zeit + '|' + w;
              if (zeiten.has(z)) sag(`${wo}: Person ${w} macht zweierlei zugleich (${zeiten.get(z)}, ${g.art})`);
              zeiten.set(z, g.art);
            }
      }
      if (x.streng !== false) for (const t of neu) if (!gefasst.has(t.id)) sag(`${wo}: niemand setzt ${t.id}`);
    });
    for (const t of W.teile) {
      if (oft.get(t.id) !== 1) sag(`${t.id}: ${oft.get(t.id) || 0} Mal gesetzt`);
      if (t.hilf && da.has(t.id)) sag(`${t.id}: Hilfsteil bleibt stehen`);
      if (!t.hilf && !da.has(t.id)) sag(`${t.id}: Teil fehlt am Ende`);
    }
    // the sum is the building: by number, or – where surfaces are cut into boards – by volume
    if (B && B.parts) {
      const bleibt = W.teile.filter(t => !t.hilf && !t.tuer).flatMap(t => t.p),
        soll = B.parts.filter(p => p.ph > 0);
      if (bleibt.some(p => p.von_ != null)) {
        const V = new Map(),
          H = new Map();
        for (const p of bleibt) {
          V.set(p.von_, (V.get(p.von_) || 0) + (p.t === 'pflanze' ? 1 : vol(p)));
          H.set(p.von_, [...(H.get(p.von_) || []), p]);
        }
        B.parts.forEach((p, i) => {
          if (!(p.ph > 0)) return;
          const v = p.t === 'pflanze' ? 1 : vol(p);
          if (Math.abs((V.get(i) || 0) - v) > 1e-6 + v * 1e-3)
            sag(`Bauteil ${i} (${p.bt || p.m}): ${((V.get(i) || 0) / v).toFixed(3)} davon gesetzt`);
          else if (H.has(i)) {
            const a = huelle(p),
              b = huelleVon(H.get(i));
            if (a.some((q, j) => Math.abs(q - b[j]) > 2e-3)) sag(`Bauteil ${i} (${p.bt || p.m}): andere Umrisse`);
          }
        });
      } else if (bleibt.length !== soll.length) sag(`${bleibt.length} Teile gesetzt, der Bau hat ${soll.length}`);
      if (W.teile.filter(t => t.tuer).length !== (B.doors || []).length)
        sag(`${W.teile.filter(t => t.tuer).length} Türflügel, der Bau hat ${(B.doors || []).length}`);
    }
    return out;
  }
  // ---------------------------------------------------------------- the plan ----------------------------------------------------------------
  function planVon(B) {
    if (!B || !B.o) return null;
    if (typeof B.werk === 'function') return B.werk();
    const T0 = GBKAT.typ(B.typ);
    if (!T0 || T0.fl || !B.parts.some(p => p.ph > 0)) return null;
    let P = null;
    // every board for itself; where that is too many the packages get wider
    for (let stufe = 0; stufe < 6; stufe++) {
      const W = werkstatt(B, stufe);
      bauplan(W);
      P = {
        v: 1,
        typ: B.typ,
        name: B.facts.name,
        annahmen: W.annahmen,
        teile: W.teile,
        schritte: W.schritte,
        platz: W.platz,
      };
      if (W.teile.filter(t => t.tief == null).length <= MAX) break;
    }
    return P;
  }
  const plan = (typ, o) => planVon(GBBAU.build(typ, o || {}));
  // the turn of a frame that lies while it is put together (s.liegt) or is just being raised (s.richtet): round the axis through `um`
  function lage(s) {
    const L = s && (s.liegt || s.richtet);
    return L ? { um: L.um, achse: L.achse, winkel: (L.grad * Math.PI) / 180, teile: L.teile } : null;
  }
  return { planVon, plan, pruefe, lage, abstand, huelleVon, vol, enden, gewicht, scheibe, MAX };
})();
// v25-praxis: the project list speaks of the hours of this plan, not of a rule of thumb beside it
GBPROJ.EXT.std = B => {
  const W = GBWERK.planVon(B);
  return W ? GBTRUPP.arbeit(W) : 0;
};
if (typeof window !== 'undefined') window.GBWERK = GBWERK;
