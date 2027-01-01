// ===================== feat/garten-masse 1: the measures of a planned thing – distances with both end points, snapping while it is
// moved or turned, the arithmetic of the handles, the measuring tape (GBMASSE, pure) =====================
// Falko, 3.12.2026: the garden mode shall be „enorm nützlich … und praktisch“, for „detaillierte Planung“ – planning to the decimetre
// without typing: a chosen thing shows how far it is from the boundary and from the next building, it snaps where one wants it (the
// 3-m line of the building law, in line with what stands, a round distance), handles change its size, a tape measures anything.
// Everything here is plain geometry in site coordinates (metres, x east, y north) and runs in node (viz3/test/unit/garten_masse.test.mjs);
// the drawing and the pointer are gg/gg_masse.js.
//   an item is { id, typ, x, y, az, o } as in GBAU.state.items, optionally with B = GBBAU.build(typ, o) (else it is built here, once
//   per type and options); site is GPLAN.site(): { boundary: [[x, y] …], buildings: [{ key, name, g, foot: [[x, y] …] }] }.
import { GBBAU } from './gb_bau.js';
import { GBREGELN } from './gb_regeln.js';
import { GBKAT } from './gb_katalog.js'; // natur-aussen
export const GBMASSE = (() => {
  const RAD = Math.PI / 180;
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const r4 = v => Math.round(v * 1e4) / 1e4;
  // a little more than the round number: the adviser asks „d < 3“ and „d < 1“ – a thing snapped to the line must never fall below it
  const LUFT = 0.0005;
  // ---------------- the thing: its construction (footprint, facts), its frame, its corners ----------------
  const BAU = new Map();
  function bau(item) {
    if (!item) return null;
    if (item.B) return item.B;
    const k = item.typ + '|' + JSON.stringify(item.o || {});
    let e = BAU.get(k);
    if (e === undefined) {
      const B = GBBAU.build(item.typ, item.o || {});
      if (BAU.size > 1200) BAU.clear(); // (v26-haerte: more than a plan holds)
      BAU.set(k, (e = B ? { typ: B.typ, o: B.o, foot: B.foot, facts: B.facts } : null));
    }
    return e;
  }
  // local x runs along the front (az is its compass direction), local y to the front (az − 90°)
  const achsen = az => {
    const a = az * RAD;
    return { u: [Math.sin(a), Math.cos(a)], v: [-Math.cos(a), Math.sin(a)] };
  };
  // the footprint with its veranda, in site coordinates: back left, back right, front right, front left
  const ecken = (item, B = bau(item)) => (B ? GBREGELN.grundriss(item, B) : []); // natur-wege: a free form by its outline
  // natur-aussen: a string of lights hangs over everything – no neighbour to measure to or to snap to
  const oben = o => !!(o && (GBKAT.typ(o.typ) || {}).luft);
  // ---------------- nearest points ----------------
  // the point of the segment a–b nearest to p: [distance, point] (the same arithmetic as GBREGELN.polyDist)
  function lot(p, a, b) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l2 = ux * ux + uy * uy,
      t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
    return [Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]), [a[0] + ux * t, a[1] + uy * t]];
  }
  // the nearest points of two outlines: a on A, b on Bp, d the number GBREGELN.polyDist gives; kanten: the sides of Bp at b.
  // Where two sides run parallel at that distance the points sit in the middle of where they face each other – a dimension line
  // from the wall's middle, not from a corner.
  function naechste(A, Bp) {
    let best = null;
    const nb = Bp.length;
    for (let i = 0; i < A.length; i++)
      for (let j = 0; j < nb; j++) {
        const [d1, q1] = lot(A[i], Bp[j], Bp[(j + 1) % nb]);
        if (!best || d1 < best.d) best = { d: d1, a: A[i], b: q1, kanten: [j] };
        const [d2, q2] = lot(Bp[j], A[i], A[(i + 1) % A.length]);
        if (d2 < best.d) best = { d: d2, a: q2, b: Bp[j], kanten: [(j + nb - 1) % nb, j] };
      }
    if (!best) return null;
    let top = 0.02;
    const d = best.d;
    for (let i = 0; i < A.length; i++) {
      const a0 = A[i],
        a1 = A[(i + 1) % A.length],
        la = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
      if (la < 1e-6) continue;
      const ux = (a1[0] - a0[0]) / la,
        uy = (a1[1] - a0[1]) / la;
      for (let j = 0; j < nb; j++) {
        const b0 = Bp[j],
          b1 = Bp[(j + 1) % nb],
          lb = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
        if (lb < 1e-6 || Math.abs(ux * (b1[1] - b0[1]) - uy * (b1[0] - b0[0])) / lb > 0.002) continue;
        const s0 = (b0[0] - a0[0]) * ux + (b0[1] - a0[1]) * uy,
          s1 = (b1[0] - a0[0]) * ux + (b1[1] - a0[1]) * uy,
          lo = Math.max(0, Math.min(s0, s1)),
          hi = Math.min(la, Math.max(s0, s1));
        if (hi - lo <= top) continue;
        const t = (lo + hi) / 2,
          a = [a0[0] + ux * t, a0[1] + uy * t],
          [dd, b] = lot(a, b0, b1);
        if (Math.abs(dd - d) > 1e-4) continue;
        top = hi - lo;
        best = { d, a, b, kanten: [j] };
      }
    }
    return best;
  }
  // ---------------- names for the labels: „zur Garage“, „zum Bungalow“, „zum Hochbeet“ ----------------
  const GENUS = {
    f: 'laube laube-veranda sauna-veranda orangerie pergola feuerstelle dusche holzdeck gartenbank schaukel rasen wiese kies platten hecke wildhecke sichtschutz stabmatte',
    n: 'pulthaus blockhaus sauna gewaechshaus holzlager hochbeet fruehbeet insektenhotel gemuese stauden gartentor einfahrtstor futterhaus igelhaus',
    m: 'kubus schuppen sitzpavillon kompost nistkasten laubhaufen steinhaufen badezuber sitzplatz wassertank sandkasten rosenbogen grill teich teich-rund teich-lang teichfrei wasserlauf mulchweg zaun maschendraht jaegerzaun lattenzaun koppelzaun weidenzaun',
  };
  // garten-wasser2 (p: a plural – „bis Trittsteine“)
  GENUS.m += ' quellstein holzsteg';
  GENUS.m += ' wasserlauf-frei';
  GENUS.f += ' staustufe';
  GENUS.p = 'trittsteine';
  GENUS.f += ' trockenmauer hangterrasse natursteintreppe'; // echt-bauen gelaende
  GENUS.m += ' senkgarten erdwall';
  GENUS.p += ' holzstufen findlinge';
  GENUS.f += ' seilbahn riesenschaukel murmelbahn boulebahn wackelbruecke'; // natur-spass
  GENUS.n += ' katapult freiluftkino glockenrad';
  GENUS.f += ' hirnkueche hirnkueche-ecke hirnkueche-bogen halbstammbank schwebebank'; // natur-hirnholz
  GENUS.n += ' kuechenmodul';
  GENUS.p += ' schwellenstufen';
  const GEN = new Map();
  for (const g of Object.keys(GENUS)) for (const t of GENUS[g].split(' ')) GEN.set(t, g);
  // „Laube mit Veranda“ → „Laube“, „Offener Sitzpavillon“ → „Sitzpavillon“
  const ohne = name =>
    String(name)
      .split(' mit ')[0]
      .replace(/^Offener? /, '');
  // a type not in the table: by the ending of its name (v25-menue: of the noun itself – „Bank aus einem halben Stamm“ is a bench, no trunk)
  const kopf = name => ohne(name).split(/ (?:am|an|auf|aus|für|im|in|nach|um|unter|vom|von|vor|zum|zur) /)[0];
  // (V65: a long one by its noun alone: „0,49 m zur Bank“, on a phone „… aus einem halben Stamm“ covered what it measured)
  const kurz = name => (ohne(name).length > 20 ? kopf(name) : ohne(name));
  const genus = (typ, name) =>
    GEN.get(typ) ||
    (/(haus|beet|lager|hotel)$/i.test(kopf(name))
      ? 'n'
      : /(e|ung|wand|bank|sauna|pergola|tür|leiter|uhr|schaukel|schnur|skulptur|figur|box|station|insel|mauer|fackel|kugel|tafel)$/i.test(
            kopf(name)
          )
        ? 'f'
        : 'm');
  // v25-menue: „Breiter Holzsessel“ → „zum Breiten Holzsessel“, „Alte Gartenbank“ → „zur Alten Gartenbank“ (not „Reihe Bücher“: only what is an adjective)
  const EIGEN =
    /^(Alt|Bepflanzt|Breit|Bunt|Eigen|Fein|Gedeckt|Geschnitzt|Gestapelt|Groß|Hoh|Klein|Kurz|Lang|Leis|Neu|Niedrig|Offen|Rot|Rund|Schmal|Schwarz|Überdacht|Weiß|Wild)(er|es|e) (?=[A-ZÄÖÜ])/;
  const zu = (name, g) =>
    g === 'p'
      ? 'zu den ' + name + 'n' // garten-wasser2: a plural – „zu den Trittsteinen“
      : g === 'f' || g === 'm' || g === 'n'
        ? (g === 'f' ? 'zur ' : 'zum ') + String(name).replace(EIGEN, '$1en ')
        : 'bis ' + name;
  // metres for a label: one decimal; two where one would round a distance up to a whole or half metre – the adviser's limits (3 m to
  // the boundary, 1 m between things, the hedges' 0.5 m, 1 m, 2 m) are never said where they are not kept: 2.96 is „2,96“, 0.98 „0,98“
  const meter = d => {
    const r = Math.round(d * 10) / 10;
    return r > d + 1e-6 && Math.abs(r * 2 - Math.round(r * 2)) < 1e-9 ? de(Math.floor(d * 100 + 1e-7) / 100, 2) : de(d);
  };
  // ---------------- distances of a thing: to the boundary, to the nearest building of today, to the nearest other thing ----------------
  // → { grenze: { d, a, b, aussen }, bau: { d, a, b, name, key, g, ueber }, teil: { d, a, b, name, id, typ, g, ueber } } – a on the
  // thing's footprint (with its veranda), b on the other; null where there is none. ueber: they overlap (d is 0). Areas (lawn, beds,
  // hedges) are not counted among the other things: they lie on the ground and overlap with nothing.
  function abstaende(item, items, site) {
    const out = { grenze: null, bau: null, teil: null },
      B = bau(item);
    if (!B) return out;
    const F = ecken(item, B),
      bd = site && site.boundary,
      mit = (P, x) => {
        const ue = GBREGELN.overlap(F, P),
          n = ue ? null : naechste(F, P);
        return Object.assign(
          { d: n ? n.d : 0, a: n ? n.a : [item.x, item.y], b: n ? n.b : [item.x, item.y], ueber: ue },
          x
        );
      };
    if (bd && bd.length > 2) {
      const n = naechste(F, bd);
      out.grenze = { d: n.d, a: n.a, b: n.b, kanten: n.kanten, aussen: F.some(p => !GBREGELN.inP(p, bd)) };
      // a hedge: the neighbour law measures from the middle of the plants (as the adviser does)
      if (B.facts.linie)
        out.grenze.mitte = GBREGELN.polyDist(GBREGELN.corners(item, [-B.o.w / 2, B.o.w / 2, -0.01, 0.01]), bd);
      // natur-linien: along a curve – the nearest place of the whole line
      if (B.facts.linie && B.o.f && !B.o.f.zu) out.grenze.mitte = Math.max(0, n.d + B.o.f.b / 2);
    }
    for (const b of (site && site.buildings) || []) {
      if (!b.foot || b.foot.length < 3) continue;
      const e = mit(b.foot, { name: b.name, key: b.key, g: b.g || '' });
      if (!out.bau || e.d < out.bau.d) out.bau = e;
    }
    for (const o of items || []) {
      if (o === item || (o.id != null && o.id === item.id) || oben(o)) continue; // natur-aussen
      const Bo = bau(o);
      if (!Bo || Bo.facts.flaeche) continue;
      const e = mit(ecken(o, Bo), { name: kurz(Bo.facts.name), id: o.id, typ: o.typ, g: genus(o.typ, Bo.facts.name) });
      if (!out.teil || e.d < out.teil.d) out.teil = e;
    }
    return out;
  }
  // one line for a panel or a pill: „9,1 m zur Grenze · 2,0 m zur Garage“ (weit, nah: beyond these nothing is said)
  function text(A, o = {}) {
    const t = [];
    if (A.grenze) t.push(A.grenze.aussen ? 'über der Grenze' : meter(A.grenze.d) + ' m zur Grenze');
    if (A.bau && !A.bau.ueber && A.bau.d < (o.weit ?? 30)) t.push(meter(A.bau.d) + ' m ' + zu(A.bau.name, A.bau.g));
    if (A.teil && !A.teil.ueber && A.teil.d < (o.nah ?? 8)) t.push(meter(A.teil.d) + ' m ' + zu(A.teil.name, A.teil.g));
    return t.join(' · ');
  }
  // what the adviser (GBREGELN.check) says about this distance to the boundary: 'ok' (3 m and more), 'hint', 'warn', '' (no rule)
  function stufe(item, A) {
    const B = bau(item),
      g = A && A.grenze;
    if (!B || !g) return '';
    const f = B.facts;
    if (g.aussen) return 'warn';
    if (f.linie && (item.typ === 'hecke' || item.typ === 'wildhecke' || item.typ === 'hecke-frei')) {
      // natur-linien: hecke-frei
      // a hedge: the neighbour law measures from the middle of the plants, the distance grows with the height (ThürNRG § 45, § 47)
      const h = B.o.h,
        need = h <= 1 ? 0.25 : h <= 1.5 ? 0.5 : h <= 2 ? 0.75 : 0.75 + (h - 2),
        dm = g.mitte ?? g.d + B.o.d / 2;
      return dm < need - 1e-6 ? 'warn' : dm < 2 * need ? 'hint' : 'ok';
    }
    if (g.d >= 3 - 1e-6) return f.klein ? '' : 'ok';
    if (f.klein) return (item.typ === 'kompost' && g.d < 1) || f.funken ? 'hint' : '';
    if (!f.geschlossen) return 'hint';
    return !f.aufenthalt && !f.feuer && f.wandMittel <= 3.0 ? 'hint' : 'warn';
  }
  // ---------------- snapping while a thing is moved ----------------
  // every snap is a wish along one direction m: „move by delta along m“. Two wishes that do not run the same way are met together.
  const andere = (item, items, site) => {
    const L = [];
    for (const b of (site && site.buildings) || [])
      if (b.foot && b.foot.length > 2) L.push({ P: b.foot, name: b.name, g: b.g || '', flaeche: false });
    for (const o of items || []) {
      if (o === item || (o.id != null && o.id === item.id) || oben(o)) continue; // natur-aussen
      const Bo = bau(o);
      if (Bo)
        L.push({
          P: ecken(o, Bo),
          name: kurz(Bo.facts.name),
          g: genus(o.typ, Bo.facts.name),
          flaeche: !!Bo.facts.flaeche,
        });
    }
    return L;
  };
  // the 3-m line: the wall nearest to the side j of the boundary exactly `soll` metres inside (side by side: in a corner two hold)
  const wunschGrenze = (item, B, bd, j, soll) => pos => {
    const F = ecken({ x: pos[0], y: pos[1], az: item.az }, B);
    if (F.some(p => !GBREGELN.inP(p, bd))) return null;
    const n = naechste(F, [bd[j], bd[(j + 1) % bd.length]]);
    if (!n || n.d < 1e-6) return null;
    const m = [(n.a[0] - n.b[0]) / n.d, (n.a[1] - n.b[1]) / n.d],
      c = [n.b[0] + m[0] * soll, n.b[1] + m[1] * soll],
      L = Math.max(3, Math.hypot(B.foot.hx, B.foot.hy + B.foot.ver) + 1.5);
    return {
      m,
      delta: soll + LUFT - n.d,
      rang: n.d,
      linien: [
        { a: [c[0] + m[1] * L, c[1] - m[0] * L], b: [c[0] - m[1] * L, c[1] + m[0] * L], art: 'grenze3' },
        { a: n.a, b: n.b, art: 'abstand', text: de(soll) + ' m zur Grenze' },
      ],
    };
  };
  // a round distance to a neighbour – measured square to a wall of the thing or of the neighbour (a gap one can pace out); from
  // corner to corner across nothing snaps
  const wunschAbstand = (item, B, o, k) => pos => {
    const F = ecken({ x: pos[0], y: pos[1], az: item.az }, B);
    if (GBREGELN.overlap(F, o.P)) return null;
    const n = naechste(F, o.P);
    if (!n || n.d < 1e-6) return null;
    const m = [(n.a[0] - n.b[0]) / n.d, (n.a[1] - n.b[1]) / n.d],
      { u, v } = achsen(item.az),
      np = o.P.length,
      // along a wall of the neighbour at b the gap must not run
      quer = n.kanten.some(j => {
        const e0 = o.P[j],
          e1 = o.P[(j + 1) % np],
          le = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
        return le > 1e-6 && Math.abs((m[0] * (e1[0] - e0[0]) + m[1] * (e1[1] - e0[1])) / le) < 0.05;
      });
    if (!quer && Math.min(Math.abs(m[0] * u[0] + m[1] * u[1]), Math.abs(m[0] * v[0] + m[1] * v[1])) > 0.05) return null;
    return {
      m,
      delta: k + LUFT - n.d,
      linien: [{ a: n.a, b: n.b, art: 'abstand', text: de(k) + ' m ' + zu(o.name, o.g) }],
    };
  };
  // in line: the thing's line (its point `off` from its middle, seen along n) on the line n · p = q of another; e0, e1: that other's side
  const wunschFlucht = (item, B, n, q, off, e0, e1, art) => pos => {
    const delta = q - (n[0] * (pos[0] + off[0]) + n[1] * (pos[1] + off[1])),
      e = [-n[1], n[0]],
      F = ecken({ x: pos[0], y: pos[1], az: item.az }, B),
      ts = [...F, e0, e1].map(p => p[0] * e[0] + p[1] * e[1]),
      t0 = Math.min(...ts) - 0.6,
      t1 = Math.max(...ts) + 0.6;
    return {
      m: n,
      delta,
      linien: [
        { a: [n[0] * q + e[0] * t0, n[1] * q + e[1] * t0], b: [n[0] * q + e[0] * t1, n[1] * q + e[1] * t1], art },
      ],
    };
  };
  // raste(item, x, y, items, site, { tol, grenze, frei }) → { x, y, linien: [{ a, b, art, text }], art: [names of what took hold] }
  //   art of a line: 'grenze3' (the 3-m line), 'abstand' (a dimension with its text), 'flucht' (edges in line), 'mitte' (centres in line)
  function raste(item, x, y, items, site, opt = {}) {
    const frei = { x, y, linien: [], art: [] },
      tol = opt.tol ?? 0.3,
      B = bau(item);
    if (!B || opt.frei || !(tol > 0) || oben(item)) return frei; // natur-aussen: it finds its trees and walls itself (gg/gg_dinge_kette.js)
    const pos0 = [x, y],
      C = [],
      add = (ev, prio, art) => {
        const r = ev(pos0);
        if (r && Math.abs(r.delta) <= tol) C.push({ ev, r, prio, art, rang: r.rang ?? Math.abs(r.delta) });
      },
      bd = site && site.boundary,
      f = B.foot,
      { u, v } = achsen(item.az),
      F0 = ecken({ x, y, az: item.az }, B);
    // 1 the 3-m line of the building law (ThürBO § 6) – for buildings, closed or open; small things and areas cast no distance
    // area. The nearest side first: the adviser measures to the nearest point of the boundary.
    if (bd && bd.length > 2 && !B.facts.klein) {
      const soll = opt.grenze ?? 3,
        reach = Math.hypot(f.hx, f.hy + f.ver) + soll + tol;
      for (let j = 0; j < bd.length; j++)
        if (lot(pos0, bd[j], bd[(j + 1) % bd.length])[0] <= reach)
          add(wunschGrenze(item, B, bd, j, soll), 0, 'grenze3');
    }
    const A = andere(item, items, site);
    for (const o of A) {
      const n = GBREGELN.overlap(F0, o.P) ? null : naechste(F0, o.P);
      o.d = n ? n.d : 0;
    }
    // 2 a round distance (1 m, 2 m … 5 m) to the three nearest things that stand
    for (const o of A.filter(o => !o.flaeche && o.d > 0)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3)) {
      const k = Math.round(o.d);
      if (k >= 1 && k <= 5) add(wunschAbstand(item, B, o, k), 1, 'abstand');
    }
    // 3 edges and centres in line with the sides of what stands or lies within reach
    const mine = [
      [u, -f.hx, 'flucht'],
      [u, 0, 'mitte'],
      [u, f.hx, 'flucht'],
      [v, -f.hy, 'flucht'],
      [v, 0, 'mitte'],
      [v, f.hy + f.ver, 'flucht'],
    ];
    if (f.ver > 0) mine.push([v, f.hy, 'flucht']);
    for (const o of A) {
      if (o.d > 14) continue;
      const np = o.P.length,
        cx = o.P.reduce((s, p) => s + p[0], 0) / np,
        cy = o.P.reduce((s, p) => s + p[1], 0) / np;
      for (let j = 0; j < np; j++) {
        const e0 = o.P[j],
          e1 = o.P[(j + 1) % np],
          le = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
        if (le < 0.4) continue;
        const n = [-(e1[1] - e0[1]) / le, (e1[0] - e0[0]) / le];
        for (const [ax, k, art] of mine) {
          // only where this side runs along the thing's own (within 2°)
          if (Math.abs(n[0] * ax[1] - n[1] * ax[0]) > 0.035) continue;
          const off = [ax[0] * k, ax[1] * k];
          if (art === 'flucht') add(wunschFlucht(item, B, n, n[0] * e0[0] + n[1] * e0[1], off, e0, e1, art), 1, art);
          else if (np === 4) add(wunschFlucht(item, B, n, n[0] * cx + n[1] * cy, off, e0, e1, art), 2, art);
        }
      }
    }
    if (!C.length) return frei;
    C.sort((p, q) => p.prio - q.prio || p.rang - q.rang);
    const erst = C[0],
      zweit = C.find(c => c !== erst && Math.abs(erst.r.m[0] * c.r.m[1] - erst.r.m[1] * c.r.m[0]) > 0.5);
    // meet the wishes: distances change their direction as the thing moves – a few rounds
    const loese = use => {
      let pos = pos0.slice(),
        res = null;
      for (let i = 0; i < 8; i++) {
        res = use.map(c => c.ev(pos));
        if (res.some(r => !r)) return null;
        if (res.every(r => Math.abs(r.delta) < 2e-5)) break;
        let s;
        if (res.length === 1) s = [res[0].m[0] * res[0].delta, res[0].m[1] * res[0].delta];
        else {
          const [p, q] = res,
            det = p.m[0] * q.m[1] - p.m[1] * q.m[0];
          if (Math.abs(det) < 0.3) return null;
          s = [(p.delta * q.m[1] - p.m[1] * q.delta) / det, (p.m[0] * q.delta - q.m[0] * p.delta) / det];
        }
        pos = [pos[0] + s[0], pos[1] + s[1]];
      }
      if (res.some(r => Math.abs(r.delta) > 1e-4)) return null;
      if (Math.hypot(pos[0] - x, pos[1] - y) > tol * (use.length > 1 ? 2.2 : 1.05)) return null;
      // to a tenth of a millimetre – and never a hair below the distance asked for
      pos = [r4(pos[0]), r4(pos[1])];
      res = use.map(c => c.ev(pos));
      return res.some(r => !r)
        ? null
        : { x: pos[0], y: pos[1], linien: res.flatMap(r => r.linien), art: use.map(c => c.art) };
    };
    return (zweit && loese([erst, zweit])) || loese([erst]) || frei;
  }
  // ---------------- snapping while a thing is turned ----------------
  // rasteWinkel(item, az, items, site, { tol, schritt, frei }) → { az, art: 'grenze' | 'bau' | 'teil' | 'raster' | '', name, linien }
  // parallel (or square) to the nearest side of the boundary, of the nearest building of today or of the nearest thing – within
  // tol degrees (5); else steps of `schritt` degrees (15).
  function rasteWinkel(item, az, items, site, opt = {}) {
    const norm = w => (w >= 0 && w < 360 ? w : ((w % 360) + 360) % 360),
      tol = opt.tol ?? 5,
      schritt = opt.schritt ?? 15,
      B = bau(item);
    if (opt.frei || !B) return { az: norm(az), art: '', name: '', linien: [] };
    const F = ecken({ x: item.x, y: item.y, az }, B);
    let best = null;
    const pruef = (P, kanten, art, name, d) => {
      for (const j of kanten) {
        const q0 = P[j],
          q1 = P[(j + 1) % P.length];
        if (Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) < 0.4) continue;
        const w = Math.atan2(q1[0] - q0[0], q1[1] - q0[1]) / RAD,
          ziel = w + 90 * Math.round((az - w) / 90),
          ab = Math.abs(az - ziel);
        if (ab <= tol && (!best || ab < best.ab - 0.05 || (ab < best.ab + 0.05 && d < best.d)))
          best = { az: ziel, ab, d, art, name, linien: [{ a: q0, b: q1, art: 'parallel' }] };
      }
    };
    const bd = site && site.boundary;
    if (bd && bd.length > 2) {
      const n = naechste(F, bd);
      if (n) pruef(bd, n.kanten, 'grenze', 'Grenze', n.d);
    }
    let nb = null,
      nt = null;
    for (const b of (site && site.buildings) || []) {
      if (!b.foot || b.foot.length < 3) continue;
      const n = naechste(F, b.foot);
      if (n && (!nb || n.d < nb.n.d)) nb = { n, P: b.foot, name: b.name };
    }
    for (const o of items || []) {
      if (o === item || (o.id != null && o.id === item.id)) continue;
      const Bo = bau(o);
      if (!Bo) continue;
      const P = ecken(o, Bo),
        n = naechste(F, P);
      if (n && (!nt || n.d < nt.n.d)) nt = { n, P, name: kurz(Bo.facts.name) };
    }
    if (nb && nb.n.d < (opt.weit ?? 15)) pruef(nb.P, nb.n.kanten, 'bau', nb.name, nb.n.d);
    if (nt && nt.n.d < (opt.weit ?? 15)) pruef(nt.P, nt.n.kanten, 'teil', nt.name, nt.n.d);
    if (best) {
      const f = site && site.achse ? 1e4 : 100; // (lage: a turned wall's heading has more than two decimals)
      return { az: Math.round(norm(best.az) * f) / f, art: best.art, name: best.name, linien: best.linien };
    }
    // (lage: the steps run along the garden's own axes – site.achse, the heading of its „up“; 0 or none: along the compass)
    const achse = (site && site.achse) || 0;
    if (achse) {
      const r = norm(Math.round(norm(Math.round((az - achse) / schritt) * schritt + achse) * 1e4) / 1e4);
      return { az: r, art: 'raster', name: '', linien: [] };
    }
    return { az: norm(Math.round(az / schritt) * schritt), art: 'raster', name: '', linien: [] };
  }
  // ---------------- the handles: eight on the footprint (corners, the middles of the sides) ----------------
  // a handle is g = [sx, sy]: the sides it moves (sx: −1 left, 1 right; sy: −1 back, 1 front; 0 none). lim: { w: [min, max], d: […] }
  // of the type (GBKAT.typ(typ).lim) – a size that is fixed has no handle.
  function griffe(item, lim, B = bau(item)) {
    if (!B) return [];
    const f = B.foot,
      { u, v } = achsen(item.az),
      wOk = !lim || lim.w[1] - lim.w[0] > 1e-9,
      dOk = !lim || lim.d[1] - lim.d[0] > 1e-9,
      out = [];
    for (const sy of [-1, 0, 1])
      for (const sx of [-1, 0, 1]) {
        if ((!sx && !sy) || (sx && !wOk) || (sy && !dOk)) continue;
        const lx = sx * f.hx,
          ly = sy < 0 ? -f.hy : sy > 0 ? f.hy + f.ver : f.ver / 2;
        out.push({ g: [sx, sy], p: [item.x + lx * u[0] + ly * v[0], item.y + lx * u[1] + ly * v[1]] });
      }
    return out;
  }
  // the size and the place after the handle g went to the point p: start = { x, y, az, w, d, ver } is the thing when the drag began.
  // Steps of `schritt` (10 cm) within lim; the side opposite stays where it is (x, y to a tenth of a millimetre). am: [w, d] – −1 or 1
  // where the pointer asks for less or more than the type allows.
  // opt.gleich (F20, a thing out of a picture): pulled at a corner it keeps its shape – f: so many times as large as when the drag began.
  function groesse(start, g, p, lim, opt = {}) {
    const { u, v } = achsen(start.az),
      st = opt.schritt || 0.1,
      lx = (p[0] - start.x) * u[0] + (p[1] - start.y) * u[1],
      ly = (p[0] - start.x) * v[0] + (p[1] - start.y) * v[1],
      hx = start.w / 2,
      hy = start.d / 2,
      ver = start.ver || 0,
      kl = (val, [a, b]) => Math.round(Math.max(a, Math.min(b, Math.round(val / st) * st)) * 1e6) / 1e6;
    let w = start.w,
      d = start.d,
      dx = 0,
      dy = 0;
    const am = [0, 0],
      rand = (val, [a, b]) => (val < a - st / 2 ? -1 : val > b + st / 2 ? 1 : 0);
    if (opt.gleich && g[0] && g[1]) {
      // as far along its diagonal as the pointer is; the longer side goes in steps
      const sw = g[0] > 0 ? lx + hx : hx - lx,
        sd = g[1] > 0 ? ly + hy - ver : hy - ly,
        lang = start.w >= start.d ? 'w' : 'd',
        soll = (sw * start.w + sd * start.d) / (start.w ** 2 + start.d ** 2),
        fa = Math.max(lim.w[0] / start.w, lim.d[0] / start.d),
        fb = Math.min(lim.w[1] / start.w, lim.d[1] / start.d),
        f = kl(Math.max(0, soll) * start[lang], [fa * start[lang], fb * start[lang]]) / start[lang];
      w = Math.round(start.w * f * 1e3) / 1e3;
      d = Math.round(start.d * f * 1e3) / 1e3;
      am[0] = am[1] = rand(soll * start[lang], [fa * start[lang], fb * start[lang]]);
      dx = (g[0] * (w - start.w)) / 2;
      dy = (g[1] * (d - start.d)) / 2;
      return { w, d, f, x: r4(start.x + dx * u[0] + dy * v[0]), y: r4(start.y + dx * u[1] + dy * v[1]), am };
    }
    if (g[0]) {
      const soll = g[0] > 0 ? lx + hx : hx - lx;
      w = kl(soll, lim.w);
      am[0] = rand(soll, lim.w);
      dx = (g[0] * (w - start.w)) / 2;
    }
    if (g[1]) {
      const soll = g[1] > 0 ? ly + hy - ver : hy - ly;
      d = kl(soll, lim.d);
      am[1] = rand(soll, lim.d);
      dy = (g[1] * (d - start.d)) / 2;
    }
    return { w, d, x: r4(start.x + dx * u[0] + dy * v[0]), y: r4(start.y + dx * u[1] + dy * v[1]), am };
  }
  // ---------------- the measuring tape ----------------
  // points [[x, y] …] → the legs' lengths and their sum (lengths in the plan: what a plan is dimensioned with)
  function strecke(P) {
    const teile = [];
    for (let i = 1; i < P.length; i++) teile.push(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { teile, summe: teile.reduce((s, t) => s + t, 0) };
  }
  // a length on the tape: centimetres up to 10 m, decimetres beyond
  const band = l => de(l, l < 9.995 ? 2 : 1) + ' m';
  // where a ray meets the ground: o its origin, r its direction ([x, y, z], any length), ground(x, y) → z. → [x, y, z, t] or null
  // (looking into the sky, or the eye under the ground). Steps grow with the distance, the crossing is halved to the millimetre.
  function bodenpunkt(o, r, ground, opt = {}) {
    const L = Math.hypot(r[0], r[1], r[2]);
    if (!(L > 0)) return null;
    const d = [r[0] / L, r[1] / L, r[2] / L],
      max = opt.max || 300,
      h = t => o[2] + d[2] * t - ground(o[0] + d[0] * t, o[1] + d[1] * t);
    if (!(h(0) > 0)) return null;
    let t0 = 0;
    for (let t = 0.5; t <= max; t += Math.max(0.5, t * 0.04)) {
      if (!(h(t) > 0)) {
        let a = t0,
          b = t;
        for (let i = 0; i < 22; i++) {
          const m = (a + b) / 2;
          if (h(m) > 0) a = m;
          else b = m;
        }
        const tt = (a + b) / 2;
        return [o[0] + d[0] * tt, o[1] + d[1] * tt, o[2] + d[2] * tt, tt];
      }
      t0 = t;
    }
    return null;
  }
  // the nearest of the candidate points [[x, y] …] within tol of p – corners to measure from; → the point or null
  function fang(p, punkte, tol) {
    let best = null,
      bd = tol;
    for (const q of punkte) {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d <= bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  }
  // what catches a point of the tape: N = { punkte: [[x, y] …], kanten: [[a, b] …] }, von: the tape's last point. First a corner
  // within tol; then, on an edge, the foot of the perpendicular from `von` (the shortest way to a wall or to the boundary); then
  // the nearest point of an edge (within 0.7 tol). → { p, art: 'ecke' | 'lot' | 'kante' } or null
  function fangAn(p, N, tol, von) {
    const e = fang(p, N.punkte || [], tol);
    if (e) return { p: [e[0], e[1]], art: 'ecke' };
    let best = null,
      bd = tol;
    if (von)
      for (const [a, b] of N.kanten || []) {
        const ux = b[0] - a[0],
          uy = b[1] - a[1],
          l2 = ux * ux + uy * uy;
        if (l2 < 1e-9) continue;
        const t = ((von[0] - a[0]) * ux + (von[1] - a[1]) * uy) / l2;
        if (t < 0 || t > 1) continue;
        const q = [a[0] + ux * t, a[1] + uy * t],
          d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        // not the point one comes from
        if (d <= bd && Math.hypot(q[0] - von[0], q[1] - von[1]) > 0.05) {
          bd = d;
          best = q;
        }
      }
    if (best) return { p: best, art: 'lot' };
    bd = tol * 0.7;
    for (const [a, b] of N.kanten || []) {
      const [d, q] = lot(p, a, b);
      if (d <= bd) {
        bd = d;
        best = q;
      }
    }
    return best ? { p: best, art: 'kante' } : null;
  }
  // ---------------- the corner's place (eigene Vorlagen): a ring search for a place where every part of the saved corner fits ----------------
  // eckPlatz(V, items, site, { start, schritt, abstand, grenze, ringe }) → { x, y, az } or null.
  //   V: a corner { az, items: [[typ, gx, gy, daz, o]] } as in the catalog's groups; the parts stand around the anchor
  //   (x, y), their fronts toward az − 90° (the same arithmetic as GBAU.vorItems, without the third).
  //   items: what already stands (GBAU.state.items); site: { boundary: [[x, y] …], buildings: […] } as in the header.
  //   A part fits when its outline lies inside the boundary at grenze m from it (small things and areas cast none,
  //   as the adviser), overlaps nothing standing, and keeps abstand m from what stands (a string of lights hangs over
  //   everything). Rings grow by schritt m around start (default: the boundary's middle), first the corner's own az,
  //   then in 45° steps; the first place where every part fits is the result, otherwise null.
  function eckPlatz(V, items, site, opts = {}) {
    const bd = site && site.boundary,
      hatGrenze = !!(bd && bd.length > 2),
      P0 =
        opts.start && opts.start.length === 2
          ? [opts.start[0], opts.start[1]]
          : hatGrenze
            ? [bd.reduce((s, p) => s + p[0], 0) / bd.length, bd.reduce((s, p) => s + p[1], 0) / bd.length]
            : [0, 0],
      schritt = opts.schritt ?? 0.5,
      abstand = opts.abstand ?? 0.5,
      grenze = opts.grenze ?? 3,
      ringe = Math.max(0, opts.ringe ?? 100),
      A0 = Number.isFinite(V && V.az) ? ((V.az % 360) + 360) % 360 : 0;
    const TEILE = [];
    for (const [typ, gx, gy, daz, o] of (V && V.items) || []) {
      const B = bau({ typ, o: o || {} });
      if (!B) return null; // a part that cannot be built: the corner has no place
      TEILE.push({ gx: gx || 0, gy: gy || 0, daz: daz || 0, B, nah: !!(B.facts.klein || B.facts.flaeche) });
    }
    if (!TEILE.length) return null;
    const STEH = [];
    for (const b of (site && site.buildings) || []) if (b.foot && b.foot.length > 2) STEH.push(b.foot);
    for (const o of items || []) {
      if (oben(o)) continue; // natur-aussen: a string of lights hangs over everything
      const B = bau(o);
      if (B) STEH.push(ecken(o, B));
    }
    const passt = (x, y, A) => {
      const { u, v } = achsen(A);
      for (const t of TEILE) {
        const F = ecken({ x: x + t.gx * u[0] + t.gy * v[0], y: y + t.gx * u[1] + t.gy * v[1], az: A + t.daz, B: t.B });
        if (hatGrenze && F.some(p => !GBREGELN.inP(p, bd))) return false;
        if (hatGrenze && !t.nah && GBREGELN.polyDist(F, bd) < grenze) return false;
        for (const P of STEH) if (GBREGELN.overlap(F, P) || GBREGELN.polyDist(F, P) < abstand) return false;
      }
      return true;
    };
    for (let r = 0; r <= ringe; r++)
      for (let k = 0; k < 8; k++) {
        if (!r && k) break; // the middle: one candidate, not eight
        const A = A0 + 45 * k,
          { u } = achsen(A),
          x = P0[0] + r * schritt * u[0],
          y = P0[1] + r * schritt * u[1];
        if (passt(x, y, A)) return { x: r4(x), y: r4(y), az: A % 360 };
      }
    return null;
  }
  return {
    abstaende,
    text,
    stufe,
    raste,
    rasteWinkel,
    griffe,
    groesse,
    strecke,
    band,
    bodenpunkt,
    fang,
    fangAn,
    naechste,
    eckPlatz,
    ecken,
    achsen,
    bau,
    meter,
    zu,
    kurz,
    genus,
    de,
  };
})();
