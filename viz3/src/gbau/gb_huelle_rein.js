// ===================== echt-bauen umbau: openings in the walls of a building of today – the rules of the frame (GBHREIN, pure) =====================
// Falko, 22.12.2026: „Umbauten in jeglicher Form“ at his real buildings. garden/huelle.js gives the walls of a building of today as data:
//   { id, name, run: 'x' | 'y', k: 1 | −1, a0, a1, aus, inn, zb, zf, zw: [[a, z] …], zs, traegt, last, ops, innen, aussen }
//     run   the wall runs along the building's local x or y; k: which way along the other axis is outside
//     a0,a1 its outer corners along the run; aus, inn: the outer and the inner face across it
//     zb,zf foot of the wall and top of the floor over the ground; zw: the top of the wall as a line [[a, z] …] (a gable is higher in the
//           middle); zs: the head the windows of this wall share
//     traegt what rests on it: 'sparren' (rafters), 'first' (the ridge in the middle of a gable), '' (nothing); last: the metres of roof
//           across the wall that rest on it
//     ops   the openings of today [{ id, art: 'fenster' | 'tuer', a0, a1, s, h, tuer? }] – s, h: sill and head over the ground
//     innen, aussen  what stands before it [{ a0, a1, z0, z1, name, wer? }]: „der Kleiderschrank“ …
// A draft's change of one building (GBAU.state.best.oeff[key]):
//   { zu: [id …], neu: [{ id, w, art, a, b, s, h, von?, band? }], dach?: { wall: metres } }
//     zu    openings of today that are closed; neu: new ones – w the wall, a the middle along it, b the clear width; von: the opening of
//           today that was taken out for it (moved, made wider): its window or door is used again; band 1: hinged at the far end
//     art   'fenster' | 'tuer' (a leaf, opens outwards, a step before it) | 'dtuer' (a door into a room built on) | 'durch' (open)
//     dach  the roof's overhang over a wall cut back to so many metres (never longer than today: waende.dach has today's)
// Rules, as a carpenter opens a wall: a stud on each side (no opening nearer than RAND to a corner – the corner post stands there – and
// ABST between two openings), the plate stays whole (KOPF under the wall's top), nothing fixed stands before it.
export const GBHREIN = (() => {
  const RAND = 0.25,
    ABST = 0.15,
    KOPF = 0.12,
    UEBER = 0.05, // what stays of an overhang cut back: the fascia board and the drip edge
    EPS = 1e-6,
    MAX = 12;
  const ARTEN = {
    fenster: { name: 'Fenster', b: [0.6, 0.8, 0.9, 1.2] },
    tuer: { name: 'Tür', b: [0.8, 0.9], tuer: true },
    durch: { name: 'Durchgang', b: [0.9, 1.2], tuer: true, durch: true },
    dtuer: { name: 'Tür zum Anbau', b: [0.8, 0.9], tuer: true, durch: true },
  };
  const r3 = v => Math.round(v * 1e3) / 1e3,
    r2 = v => Math.round(v * 100) / 100;
  const istTuer = art => !!(ARTEN[art] && ARTEN[art].tuer),
    istDurch = art => !!(ARTEN[art] && ARTEN[art].durch);
  const laenge = W => W.a1 - W.a0;
  // the top of the wall over a stretch: its lowest point there (zw: a line through points sorted by a)
  function oben(W, a0, a1) {
    const L = W.zw,
      at = a => {
        if (a <= L[0][0]) return L[0][1];
        for (let i = 1; i < L.length; i++)
          if (a <= L[i][0] + EPS) {
            const [p, q] = [L[i - 1], L[i]];
            return p[1] + ((q[1] - p[1]) * (a - p[0])) / Math.max(EPS, q[0] - p[0]);
          }
        return L[L.length - 1][1];
      };
    let z = Math.min(at(a0), at(a1));
    for (const [a, h] of L) if (a > a0 && a < a1) z = Math.min(z, h);
    return z;
  }
  // the timber left whole over an opening: KOPF – or as little as an opening of today in this wall shows (the wash house's door)
  const kopf = W => Math.max(0.05, Math.min(KOPF, ...W.ops.map(o => oben(W, o.a0, o.a1) - o.h)));
  // sill and head an opening of this kind has by itself in a wall: windows as those of the house (their heads in one line), doors 1.98 m
  // clear, lower where the wall is low
  function hoehen(W, art, bruest) {
    if (istTuer(art)) return { s: W.zb, h: r3(Math.min(W.zf + 1.98, Math.max(...W.zw.map(p => p[1])) - kopf(W))) };
    const h = W.zs || r3(Math.min(W.zf + 1.85, Math.min(...W.zw.map(p => p[1])) - kopf(W)));
    return { s: r3(W.zf + (bruest == null ? 0.95 : bruest)), h };
  }
  // the lowest clear height a door may have (ducking through is no door)
  const TUERH = 1.85;
  // what of the things before a wall an opening s … h would run into
  const steht = (L, s, h) => (L || []).filter(q => q.z1 > s + 0.02 && q.z0 < h - 0.02);
  // where the middle of an opening b wide with sill s and head h may be: stretches [[von, bis] …], sorted. belegt: [{ a, b }] the others
  function frei(W, belegt, b, s, h, tuer) {
    let out = [[W.a0 + RAND + b / 2, W.a1 - RAND - b / 2]];
    if (out[0][1] < out[0][0] - EPS) return [];
    const weg = (lo, hi) => {
      const next = [];
      for (const [p0, p1] of out) {
        if (hi <= p0 + EPS || lo >= p1 - EPS) next.push([p0, p1]);
        else {
          if (lo >= p0 - EPS) next.push([p0, Math.max(p0, lo)]);
          if (hi <= p1 + EPS) next.push([Math.min(p1, hi), p1]);
        }
      }
      out = next;
    };
    for (const q of belegt || []) weg(q.a - q.b / 2 - ABST - b / 2, q.a + q.b / 2 + ABST + b / 2);
    // (a door needs the way free from the floor up; a window only where its light is)
    for (const q of steht(W.innen, tuer ? W.zf : s, h).concat(steht(W.aussen, tuer ? 0 : s, h)))
      weg(q.a0 - b / 2 + 0.02, q.a1 + b / 2 - 0.02);
    // under a sloping top: only where the plate stays whole
    if (W.zw.some(p => p[1] !== W.zw[0][1]) || W.zw[0][1] - kopf(W) < h - EPS) {
      const next = [];
      for (const [p0, p1] of out) {
        let von = null;
        const n = Math.max(1, Math.ceil((p1 - p0) / 0.01));
        for (let i = 0; i <= n; i++) {
          const a = p0 + ((p1 - p0) * i) / n,
            ok = oben(W, a - b / 2, a + b / 2) - kopf(W) >= h - EPS;
          if (ok && von === null) von = a;
          if (von !== null && (!ok || i === n)) {
            next.push([von, ok ? a : p0 + ((p1 - p0) * (i - 1)) / n]);
            von = null;
          }
        }
      }
      out = next;
    }
    return out;
  }
  // … and the place nearest to a (null: none on that wall)
  function platz(W, belegt, b, s, h, tuer, a) {
    let best = null;
    for (const [p0, p1] of frei(W, belegt, b, s, h, tuer)) {
      const c = Math.max(p0, Math.min(p1, a));
      if (best === null || Math.abs(c - a) < Math.abs(best - a) - EPS) best = c;
    }
    return best === null ? null : r3(best);
  }
  // why it does not fit: one sentence
  function grund(W, belegt, art, b, s, h, a) {
    const tuer = istTuer(art),
      A = ARTEN[art] || ARTEN.fenster;
    if (tuer && Math.min(h, Math.max(...W.zw.map(p => p[1])) - kopf(W)) - W.zf < TUERH - EPS)
      return `Diese Wand ist für eine Tür zu niedrig: unter dem Balken blieben ${de(Math.max(...W.zw.map(p => p[1])) - kopf(W) - W.zf)} m.`;
    if (b > laenge(W) - 2 * RAND + EPS)
      return `Die Wand ist nur ${de(laenge(W))} m lang – an jeder Ecke bleiben ${de(RAND * 100, 0)} cm für den Eckpfosten.`;
    const q = steht(W.innen, tuer ? W.zf : s, h).find(e => a > e.a0 - b / 2 && a < e.a1 + b / 2);
    if (q) return `Innen steht dort ${q.name}.`;
    const u = steht(W.aussen, tuer ? 0 : s, h).find(e => a > e.a0 - b / 2 && a < e.a1 + b / 2);
    if (u) return `Außen steht dort ${u.name}.`;
    if (oben(W, a - b / 2, a + b / 2) - kopf(W) < h - EPS)
      return 'Dort ist die Wand zu niedrig: der Balken oben muss ganz bleiben.';
    return `Dafür ist dort kein Platz: ${A.name} und Pfosten brauchen ${de(b + 2 * ABST)} m.`;
  }
  const de = (v, n = 2) => (+v).toFixed(n).replace('.', ',');
  const mitte = o => ({ a: (o.a0 + o.a1) / 2, b: o.a1 - o.a0 });
  // the openings of a building as the change has them: [{ id, w, art, a, b, s, h, neu, von?, tuer? }], those of today first
  function stand(c, waende) {
    const zu = new Set((c && c.zu) || []),
      out = [];
    for (const W of waende)
      for (const o of W.ops)
        if (!zu.has(o.id))
          out.push(
            Object.assign({ id: o.id, w: W.id, art: o.art, s: o.s, h: o.h, neu: false, tuer: o.tuer || null }, mitte(o))
          );
    for (const e of (c && c.neu) || []) out.push(Object.assign({}, e, { neu: true }));
    return out;
  }
  const belegt = (L, w, ohne) => L.filter(e => e.w === w && e.id !== ohne);
  const gut = (e, waende) =>
    !!e &&
    typeof e === 'object' &&
    Number.isInteger(e.id) &&
    e.id > 0 &&
    typeof e.art === 'string' &&
    Object.prototype.hasOwnProperty.call(ARTEN, e.art) &&
    waende.some(W => W.id === e.w) &&
    [e.a, e.b, e.s, e.h].every(Number.isFinite);
  // a change cleaned up against the walls: every new opening inside its wall and clear of the others (moved to the nearest free place,
  // left out where there is none); one that is again what it was goes back to being today's. null: nothing changed
  function norm(c, waende) {
    if (!c || typeof c !== 'object' || !Array.isArray(waende)) return null;
    const alt = new Map();
    for (const W of waende) for (const o of W.ops) alt.set(o.id, { o, W });
    const zu = [...new Set((Array.isArray(c.zu) ? c.zu : []).filter(id => alt.has(id)))],
      src = (Array.isArray(c.neu) ? c.neu : []).filter(e => gut(e, waende)).slice(0, MAX),
      neu = [],
      ids = new Set();
    for (const e of src) {
      if (ids.has(e.id)) continue;
      const W = waende.find(q => q.id === e.w),
        b = r3(Math.max(0.3, Math.min(2.4, e.b))),
        tuer = istTuer(e.art),
        h = r3(Math.min(e.h, Math.max(...W.zw.map(p => p[1])) - kopf(W))),
        s = tuer ? W.zb : r3(Math.max(W.zf + 0.1, Math.min(h - 0.3, e.s))),
        q = e.von && alt.get(e.von);
      if (tuer && h - W.zf < TUERH - EPS) continue;
      // (moved back to where it was, as it was: today's opening again)
      if (q && q.W.id === e.w && q.o.art === e.art && zu.includes(e.von)) {
        const m = mitte(q.o);
        if (
          Math.abs(m.a - e.a) < 0.004 &&
          Math.abs(m.b - b) < 0.004 &&
          Math.abs(q.o.h - h) < 0.004 &&
          (tuer || Math.abs(q.o.s - s) < 0.004)
        ) {
          zu.splice(zu.indexOf(e.von), 1);
          continue;
        }
      }
      const L = stand({ zu, neu }, waende),
        a = platz(W, belegt(L, e.w), b, s, h, tuer, e.a);
      if (a === null) continue;
      const n = { id: e.id, w: e.w, art: e.art, a, b, s: r3(s), h };
      if (q && zu.includes(e.von) && !neu.some(x => x.von === e.von)) n.von = e.von;
      if (e.band === 1 && tuer) n.band = 1; // the hinges at the other end
      ids.add(e.id);
      neu.push(n);
    }
    zu.sort();
    const D = waende.dach || {},
      dach = {};
    for (const k of Object.keys(D)) {
      const v = c.dach && typeof c.dach === 'object' ? c.dach[k] : null;
      if (!Number.isFinite(v)) continue;
      const m = r2(Math.max(UEBER, Math.min(D[k], v)));
      if (m < D[k] - 0.005) dach[k] = m;
    }
    const out = { zu, neu };
    if (Object.keys(dach).length) out.dach = dach;
    return zu.length || neu.length || out.dach ? out : null;
  }
  const naechste = c => Math.max(0, ...((c && c.neu) || []).map(e => e.id)) + 1;
  const kopie = c => ({
    zu: [...((c && c.zu) || [])],
    neu: ((c && c.neu) || []).map(e => Object.assign({}, e)),
    dach: Object.assign({}, c && c.dach),
  });
  // the overhang over a wall cut back to m metres (null: as today)
  function ueberstand(c, waende, w, m) {
    if (!waende.dach || !(w in waende.dach)) return null;
    const n = kopie(c);
    if (m == null) delete n.dach[w];
    else n.dach[w] = m;
    return { c: norm(n, waende) };
  }
  // ---- changes, each a new change (cleaned) or null when it cannot be ----
  // one more opening on wall w as near to a as it fits: { c, id }
  function dazu(c, waende, w, art, a, b, s, h) {
    const W = waende.find(q => q.id === w);
    if (!W || !ARTEN[art]) return null;
    const H = hoehen(W, art),
      ss = istTuer(art) ? W.zb : s == null ? H.s : s,
      hh = h == null ? H.h : h,
      tuer = istTuer(art);
    if (hh - W.zf < TUERH - EPS && tuer) return null;
    const n = kopie(c),
      p = platz(W, belegt(stand(n, waende), w), b, ss, hh, tuer, a);
    if (p === null || n.neu.length >= MAX) return null;
    const id = naechste(n);
    n.neu.push({ id, w, art, a: p, b: r3(b), s: r3(ss), h: r3(hh) });
    const k = norm(n, waende);
    return k && k.neu.some(e => e.id === id) ? { c: k, id } : null;
  }
  // an opening changed: vals { a, b, s, h, art, w }. One of today is taken out and set anew (its window or door used again). → { c, id }
  function aendere(c, waende, id, vals) {
    const n = kopie(c),
      e = stand(n, waende).find(q => q.id === id);
    if (!e) return null;
    const z = Object.assign({ w: e.w, art: e.art, a: e.a, b: e.b, s: e.s, h: e.h }, vals),
      W = waende.find(q => q.id === z.w);
    if (!W || !ARTEN[z.art]) return null;
    const tuer = istTuer(z.art),
      p = platz(W, belegt(stand(n, waende), z.w, id), z.b, tuer ? W.zf : z.s, z.h, tuer, z.a);
    if (p === null) return null;
    z.a = p;
    let nid = id;
    if (e.neu)
      Object.assign(
        n.neu.find(q => q.id === id),
        z
      );
    else {
      nid = naechste(n);
      n.zu.push(id);
      n.neu.push(Object.assign({ id: nid, von: id }, z));
    }
    const k = norm(n, waende),
      da = k ? stand(k, waende).find(q => q.id === nid) : null;
    // (back at its place of today: it is today's again)
    return { c: k, id: da ? nid : e.von || id };
  }
  // closed: one of today is shut, a new one is gone (one that was moved: today's stays shut – wieder() brings it back)
  function schliesse(c, waende, id) {
    const n = kopie(c),
      i = n.neu.findIndex(e => e.id === id);
    if (i >= 0) n.neu.splice(i, 1);
    else if (waende.some(W => W.ops.some(o => o.id === id)) && !n.zu.includes(id)) n.zu.push(id);
    else return null;
    return { c: norm(n, waende) };
  }
  // one of today as it was: open again at its place – what was set there since gives way
  function wieder(c, waende, id) {
    const n = kopie(c),
      i = n.zu.indexOf(id);
    if (i < 0) return null;
    n.zu.splice(i, 1);
    n.neu = n.neu.filter(e => e.von !== id);
    const W = waende.find(q => q.ops.some(o => o.id === id)),
      m = mitte(W.ops.find(o => o.id === id));
    n.neu = n.neu.filter(e => e.w !== W.id || Math.abs(e.a - m.a) >= (e.b + m.b) / 2 + ABST - EPS);
    return { c: norm(n, waende) };
  }
  // ---- the header over an opening: solid timber C24, one span, simply supported ----
  // Snow on the roof 0.97 kN/m² (docs/plans/auftraege/echt-bauen.md), roof itself 0.35 kN/m²; bending ≤ 14.8 N/mm² (k_mod 0.9, γ 1.3, of
  // 1.35 g + 1.5 s), sag ≤ l/300. What the wall carries besides (the ridge in a gable) asks a carpenter – ankuendigung in the texts.
  const HOLZ = [
    [6, 12],
    [6, 16],
    [8, 16],
    [8, 20],
    [10, 20],
    [10, 24],
  ];
  function sturz(W, b) {
    const l = b + 0.1,
      br = W.traegt ? W.last || 1.5 : 0.4,
      g = 0.35 * br + 0.15,
      s = 0.97 * br,
      qd = 1.35 * g + 1.5 * s, // kN/m
      qk = g + s;
    for (const [bb, hh] of HOLZ) {
      const wy = (bb * hh * hh) / 6, // cm³
        iy = (bb * hh * hh * hh) / 12, // cm⁴
        sig = ((qd * l * l) / 8 / wy) * 1000, // N/mm²
        f = ((5 * qk * Math.pow(l, 4)) / (384 * 11000 * iy)) * 1e8; // mm (qk in N/mm, l in m, E in N/mm², iy in cm⁴)
      if (sig <= 14.8 && f <= (l * 1000) / 300) return { b: bb, h: hh, sig: r2(sig), f: r2(f) };
    }
    return { b: 10, h: 24, frage: true };
  }
  // ---- words ----
  const name = e => ARTEN[e.art].name;
  function text(L) {
    const t = L.filter(e => e.art === 'tuer').length,
      d = L.filter(e => istDurch(e.art)).length,
      f = L.length - t - d,
      out = [];
    if (t) out.push(t === 1 ? '1 Tür' : t + ' Türen');
    if (f) out.push(f === 1 ? '1 Fenster' : f + ' Fenster');
    if (d) out.push(d === 1 ? '1 Durchgang' : d + ' Durchgänge');
    return out.join(' · ') || 'keine Öffnung';
  }
  return {
    RAND,
    ABST,
    KOPF,
    TUERH,
    UEBER,
    ARTEN,
    istTuer,
    istDurch,
    laenge,
    oben,
    hoehen,
    frei,
    platz,
    grund,
    stand,
    belegt,
    norm,
    dazu,
    aendere,
    schliesse,
    wieder,
    ueberstand,
    sturz,
    name,
    text,
  };
})();
if (typeof window !== 'undefined') window.GBHREIN = GBHREIN;
