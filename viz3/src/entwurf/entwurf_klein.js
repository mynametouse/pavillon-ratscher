// ===================== entwurf 4k: small gardens, drawn like a flat (ENTKLEIN, pure) =====================
// Falko, 31.12.2026 (F17, package 4): „Reihenhaus 6 × 20 m, Vorgarten 8 × 4 m, … Hof. Jede Vorlage auf jedes legen, ansehen, nachbessern.“ On a hundred square metres the large engine gives nineteen
// themes three plans: a crooked lawn, a bench, a shed. What a theme is about needs a corner of its own there, and for that a small garden has no room. So it is turned round here: what the theme
// is about IS the garden. The water lies at the terrace, the fire at its end, the vegetables where the lawn would be, and everything else stands back.
//   ENTKLEIN.gilt(L, K, W, o)      is this garden drawn here? (no allotment, nothing somebody has put somewhere himself)
//   ENTKLEIN.terrasse(Z)           → { u0, u1, d } its terrace: from wall to wall in a narrow garden, else at the end the door is nearer to, so that the rest is one room
//   ENTKLEIN.abzweig(Z, m)         → where the way to another door (a shed of today) branches off the garden's own
//   ENTKLEIN.lege(Z)               → true, or false where no room is large enough (then ENTPLAN goes on as it does everywhere)
//     Z: the tools of ENTZEICHNER.an and { G, frei, tb, ter, o }
// How a garden is made: first its rooms (felder), the largest rectangles before and beside the terrace, as in a flat. Each is a frame: x from the side the door is at, y away from the terrace. It is
// cut across into parts one behind the other (entwurf_klein_teile.js: each with its least and its greatest depth), a way leads along the side, the last part is where one sits. The first room holds
// what the theme is about; the others come only where too much would be left to plant. Whatever no part takes is planted (entwurf_pflanzung.js).
import { GBFORM } from '../gbau/gb_form.js';
import { ENTTEILE } from './entwurf_klein_teile.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTKLEIN = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    T = ENTWORTE.T,
    GRENZE = 135, // (m² of garden: beyond it there is room for what the large engine does)
    OFFEN = 0.44, // (so much of a garden at least is there to walk, to sit, to play or to look at: more planting than that is more work than joy)
    STAMM = 0.75, // (metres round the middle of an old trunk where nothing is laid)
    RUND = 1.5; // (… and where an old tree stands between two parts of a garden: so much on both sides of it, for the bench round its trunk)
  const { THEMEN, TEIL, DUNKEL, baumGeht } = ENTTEILE;
  const gilt = (L, K, W, o = {}) => !W.schreber && L.typ.garten < GRENZE && !!THEMEN[K.id] && !(o.ecken || []).some(e => e.m) && !(W.fest && W.fest.haus); // prettier-ignore

  // ---------------- the terrace ----------------
  function terrasse(Z) {
    const { L, K, W, R } = Z,
      t = L.typ,
      tafel = K.id === 'tafelgarten',
      gut = (u, v) => {
        const k = R.zelle(u, v);
        return k >= 0 && L.innen[k] && !L.bau[k] && !L.wasser[k];
      },
      lauf = (s, d) => {
        let u = 0;
        while (u < 14 && [0.35, d * 0.5, d - 0.1].every(v => gut(s * (u + 0.1), v))) u += 0.1;
        return u;
      };
    for (const d of [t.laenge < 6.6 ? 2.6 : t.laenge < 10.5 ? (tafel ? 3.3 : 2.9) : tafel ? 3.8 : 3.4, 2.4]) {
      const [li, re] = [lauf(-1, d), lauf(1, d)];
      if (li + re < 2.6) continue;
      if (li + re < 7.4) return { u0: 0.04 - li, u1: re - 0.04, d };
      // (the table lies in the corner the door is nearer to, and one steps out of the door towards the rest of the garden. Where it is in the middle, the side with more of the evening gets the table)
      const w = clamp((li + re) * 0.5, 4.4, W.personen > 6 ? 6.2 : 5.2),
        an = s => {
          let x = 0;
          for (let u = 1; u < 4.5; u += 0.5) for (const v of [0.8, 1.8]) if (gut(s * u, v)) x += L.abend[R.zelle(s * u, v)] + 0.3 * L.sonne[R.zelle(s * u, v)]; // prettier-ignore
          return x;
        },
        mitte = Math.abs(li - re) < 1.6,
        s = (mitte ? an(1) * (Z.o.spiegel ? 0.8 : 1) >= an(-1) : re < li) ? 1 : -1, // the side of the table
        [nah, fern] = s > 0 ? [re, li] : [li, re],
        lang = Math.min(nah - 0.04, nah < 4.6 ? nah : w - 0.95),
        kurz = Math.min(fern - 0.04, Math.max(0.95, w - lang));
      return s > 0 ? { u0: -kurz, u1: lang, d } : { u0: -lang, u1: kurz, d };
    }
    return null;
  }

  // ---------------- the way from the street into the garden ----------------
  // along the wall of the house and round its corner to the terrace, straight, with a metre for the wheelbarrow: whoever lets it look for its own way gets a bow through the middle of the next room
  // → { s: the side it comes from (1 or -1), u: where it runs there, v: where it runs behind the house (0: it does not), b, y: how far from the terrace its corner lies, nr }, or null where there is
  //   none or something stands in its way (then entwurf_plan.js vorgarten looks for one)
  function hausweg(Z) {
    const { L, K, R, art, tb } = Z,
      t = L.typ;
    if (!L.haus || !L.vorn) return null;
    const S = [1, -1].map(s => {
      const kante = s > 0 ? L.h.u1 : L.h.u0,
        g = L.gebiet[Math.max(0, R.zelle(kante + s * 0.6, (L.h.v0 + L.h.v1) / 2))];
      return { s, kante, breit: g > 2 && g !== L.vorn ? t.seiten[g - 3] : 0 };
    });
    for (const { s, kante, breit } of S.filter(q => q.breit >= 1).sort((p, q) => q.breit - p.breit)) {
      const b = clamp(breit - 0.35, 0.8, 1),
        u = kante + s * Math.min(0.35 + b / 2, breit / 2),
        v = 0.35 + b / 2,
        ende = s > 0 ? tb.u1 : tb.u0,
        // (where the terrace reaches past the corner one comes out on it)
        L0 = s * (u - ende) > 0.2 ? [[u, L.h.v0 - 0.5], [u, v], [ende, v]] : [[u, L.h.v0 - 0.5], [u, tb.v0 + 0.05]], // prettier-ignore
        z = ENTZEICHNER.an(Z, { o: [0, 0], q: [1, 0], a: [0, 1], w: 1, d: 1 });
      let [n, hang] = [0, 0];
      const zu = L0.slice(1).some((c, i) => {
        const a = L0[i],
          l = weit(a, c);
        for (let q = 0; q <= l; q += 0.2)
          for (const e of [-0.5, 0, 0.5]) {
            const k = R.zelle(a[0] + ((c[0] - a[0]) * q) / l + e * b * (a[0] === c[0] ? 1 : 0), a[1] + ((c[1] - a[1]) * q) / l + e * b * (a[0] === c[0] ? 0 : 1)); // prettier-ignore
            if (k < 0 || !L.innen[k] || L.bau[k] || L.wasser[k] || L.stamm[k] || (art[k] && q < l - 0.4)) return true;
            if (L.relief) ((n += 1), (hang += L.relief.steil[k]));
          }
        return false;
      });
      // (down a slope there are steps to be found: that is what vorgarten does)
      if (zu || (n && hang > 0.13 * n)) continue;
      const f =
        z.weg(L0, b, 'Weg ums Haus', { wart: 'neben', belag: belag(K), vorn: true, grund: T('Vom Tor in den Garten, ohne durchs Haus zu müssen. Einen Meter breit für die Schubkarre.') }); // prettier-ignore
      return { s, u, b, v: L0.length > 2 ? v : 0, y: s * (u - ende) + b / 2, nr: f.nr };
    }
    return null;
  }
  // what the ways round the house are paved with: as the garden's own, unless nobody gets over it with a wheelbarrow
  const belag = K => {
    const b = ((THEMEN[K.id] || {}).weg || {}).belag;
    return b && !/^(tritt|bohlen)$/.test(b) ? b : K.belag.weg || 'kies';
  };

  // ---------------- the rooms ----------------
  // → [{ F: a frame for ENTZEICHNER.an, xd: the door in it, vor: before the terrace, flanke: the strip beside the house }], the best first
  function felder(Z, hw, V) {
    const { L, R, art, tb, o } = Z,
      t = L.typ,
      zu = new Uint8Array(R.n),
      staemme = (L.site.trees || []).map(q => R.lok(q[0], q[1])),
      gehoert = g => g === 1 || (g > 2 && g !== L.vorn && t.seiten[g - 3] >= 3.6),
      // (the way along the wall belongs to the room beside the terrace: one way instead of two side by side. Not where the theme has none)
      mit = hw && hw.v && (V.weg || {}).wo !== 'ohne',
      gut = (u, v, haus, baum) => {
        const k = R.zelle(u, v);
        return k >= 0 && gehoert(L.gebiet[k]) && !L.bau[k] && !L.wasser[k] && !L.hart[k] && (L.frei[k] || L.krone[k]) && (!art[k] || (haus && art[k] === hw.nr && v > -0.1)) && !zu[k] && (baum || !staemme.some(m => weit(m, [u, v]) < STAMM)); // prettier-ignore
      },
      aus = [];
    // from an edge outwards: how far it is free, step by step along that edge, and the best rectangle under these lengths
    let best = null;
    const suche = (p0, a, q, s0, s1, an, wert, mehr = {}) => {
      const S = 0.1,
        n = Math.round((s1 - s0) / S),
        l = Array.from({ length: n }, (_, i) => {
          const x = s0 + (i + 0.5) * S;
          let y = 0.12;
          while (y < 21 && gut(p0[0] + q[0] * x + a[0] * y, p0[1] + q[1] * x + a[1] * y, mehr.haus, mehr.baum)) y += S;
          return y < 0.2 ? 0 : y;
        }),
        // (the old trees as this edge sees them)
        alt = mehr.baum ? staemme.map(m => [(m[0] - p0[0]) * q[0] + (m[1] - p0[1]) * q[1], (m[0] - p0[0]) * a[0] + (m[1] - p0[1]) * a[1]]) : []; // prettier-ignore
      for (let i = 0; i < n; i++) {
        let d = 99;
        for (let j = i; j < n && j - i < (mehr.flanke ? 150 : 96); j++) {
          d = Math.min(d, l[j]);
          if (d < 2) break;
          const w = (j - i + 1) * S,
            [x0, x1] = [s0 + i * S, s0 + (j + 1) * S],
            dran = an ? Math.min(x1, an[1]) - Math.max(x0, an[0]) : 9;
          if (w < 2.6 || dran < 1.1) continue;
          // (a garden is walked into: rather long than wide)
          // (one old tree in it: the garden goes on behind it, so many metres less)
          const drin = alt.filter(m => m[0] > x0 - 0.2 && m[0] < x1 + 0.2 && m[1] < d + 0.2);
          if (mehr.baum && (drin.length !== 1 || w > 8.6 || drin[0][1] < RUND || d - drin[0][1] < RUND + 3)) continue; // (one near the end closes the room: behind it there is nothing left to lay)
          const x = w * (Math.min(d, 19) - (mehr.baum ? 2 * RUND : 0)) * clamp(Math.min(w, d) / 3.6, 0.3, 1) * (mehr.flanke || aus.length ? 1 : clamp(d / w, 0.5, 1)) * wert; // prettier-ignore
          if (!best || x > best.x) best = { x, p0, a, q, x0, x1, w, d, l, i, j, ...mehr, stamm: drin[0] };
        }
      }
    };
    const merke = () => {
      const b = best;
      if (!b.flanke) {
        let [i, j] = [b.i, b.j];
        while (i > 0 && b.l[i - 1] >= b.d - 0.05) i--;
        while (j < b.l.length - 1 && b.l[j + 1] >= b.d - 0.05) j++;
        if (b.i - i < 27) ((b.x0 -= (b.i - i) * 0.1), (b.w += (b.i - i) * 0.1));
        if (j - b.j < 27) ((b.x1 += (j - b.j) * 0.1), (b.w += (j - b.j) * 0.1));
      }
      aus.push(b);
      for (let k = 0; k < R.n; k++) {
        const m = R.ort(k),
          [u, v] = [m[0] - b.p0[0], m[1] - b.p0[1]],
          x = u * b.q[0] + v * b.q[1],
          y = u * b.a[0] + v * b.a[1];
        if (x > b.x0 - 0.05 && x < b.x1 + 0.05 && y > 0 && y < b.d) zu[k] = 1;
      }
    };
    // (few and large: two rooms at the terrace, never three)
    for (let i = 0; i < 2; i++) {
      best = null;
      for (const baum of staemme.length ? [false, true] : [false]) suche([0, tb.v1], [0, 1], [1, 0], -Math.max(12, t.breite), Math.max(12, t.breite), [tb.u0, tb.u1], 1.3, { vor: true, baum }); // prettier-ignore
      for (const s of [1, -1]) suche([s > 0 ? tb.u1 : tb.u0, 0], [s, 0], [0, 1], Math.min(0, tb.v0) - 0.4, t.laenge + 2, [tb.v0, tb.v1], 1, { haus: !!mit && hw.s === s }); // prettier-ignore
      if (!best || best.x < 7) break;
      merke();
    }
    // the strip beside the house, where it is more than a passage: the way from the gate runs along the wall
    for (const s of [1, -1]) {
      const g = L.gebiet[Math.max(0, R.zelle(s > 0 ? L.h.u1 + 1.6 : L.h.u0 - 1.6, -2.5))];
      if (!L.haus || !(g > 2) || g === L.vorn || t.seiten[g - 3] < 4.2) continue;
      best = null;
      suche([s > 0 ? L.h.u1 + 1.35 : L.h.u0 - 1.35, 0], [s, 0], [0, -1], 0.3, Math.max(3, L.h.v1 - L.h.v0), null, 1, { flanke: true }); // prettier-ignore
      if (best && best.w > 3 && best.d > 2.6) merke();
    }
    return aus.map((b, i) => {
      // (a strip is walked along: its frame is turned, y runs from the terrace to the street)
      if (b.flanke) return { F: { o: [b.p0[0] + b.q[0] * b.x0, b.p0[1] + b.q[1] * b.x0], q: b.a, a: b.q, w: Math.min(b.d, 9), d: Math.min(b.w, 14) }, xd: 0, flanke: true }; // prettier-ignore
      // (the way runs on the side the door is at; where the door is in the middle, either side will do; beside the terrace it runs along the house)
      const xd = b.vor ? -b.x0 : 0,
        mitte = b.vor && Math.abs(xd - b.w / 2) < 0.2 * b.w,
        // (… unless a shed of today stands at the end: then it runs on the side its door is at, and on to it. One way instead of two)
        tor = b.vor && L.tueren.find(e => !e.haupt && e.m[1] > tb.v1 + 3 && e.m[0] > b.x0 - 1.5 && e.m[0] < b.x1 + 1.5),
        // (past an old tree on the side where there is more room)
        um = b.stamm
          ? b.stamm[0] - b.x0 < b.w / 2
          : tor
            ? tor.m[0] - b.x0 > b.w / 2
            : !!b.vor && (!mitte && xd > b.w / 2) !== (!!o.spiegel && !i),
        s = um ? b.x1 : b.x0;
      const T0 = b.vor ? [tb.u0, tb.u1] : [tb.v0, tb.v1],
        am = um ? [b.x1 - T0[1], b.x1 - T0[0]] : [T0[0] - b.x0, T0[1] - b.x0]; // (the edge of the terrace, in the frame)
      return { am, F: { o: [b.p0[0] + b.q[0] * s, b.p0[1] + b.q[1] * s], q: um ? [-b.q[0], -b.q[1]] : b.q, a: b.a, w: b.w, d: Math.min(b.d, 19) }, xd: um ? b.w - xd : xd, vor: !!b.vor, stamm: b.stamm && { x: um ? b.x1 - b.stamm[0] : b.stamm[0] - b.x0, y: b.stamm[1] }, weiter: tor && { tor, y: (tor.an[1] > tor.m[1] + 1 ? tor.an[1] : tor.m[1]) - b.p0[1] }, haus: b.haus && b.x0 < hw.v - hw.b / 2 + 0.08 ? { x: hw.v - b.x0, y: hw.y, b: hw.b } : null }; // prettier-ignore
    });
  }
  // one of them, ready to be furnished: how wide the planting is on each side, where the way runs, where the open figure lies
  function zimmer(Z, f, V, schuppen) {
    const { L, K, W } = Z,
      { F } = f,
      { w, d } = F,
      z = ENTZEICHNER.an(Z, F),
      weg = { b: 0.9, wo: 'seite', ...V.weg, ...((f.haus || (f.stamm && V.weg.wo === 'mitte')) && { wo: 'seite' }), ...(f.flanke && { wo: 'ohne' }) },
      // (the hedge along the border takes a metre and ten: half a metre behind it to cut it, and its own width. Before a neighbour's wall stands none)
      hecke = L.typ.breite >= 7.5 && !(K.hofbaum && L.typ.breite < 10),
      wand = (x, y) => (L.site.neigh || []).some(P => P.length > 2 && GBFORM.abstand(P, ...z.welt(x, y)) > -1.6),
      saum = (P, eng, breit, innen) => {
        const A = P.map(([x, y]) => z.vomRand(x, y)),
          i = A.indexOf(Math.min(...A));
        return A[i] > 1.3 ? innen : hecke && !wand(...P[i]) ? Math.max(eng, breit - Math.max(0, A[i] - 0.1)) : eng;
      },
      an = (x, y) => [0.25, 0.5, 0.8].map(q => (x === null ? [w * q, y] : [x, d * q])),
      eng = w < 5 ? 0.45 : w < 6.4 ? 0.55 : 0.9,
      hw = f.haus, // (the way along the wall, in the frame: x its middle, y how far from the terrace it turns the corner)
      rb = f.flanke ? 0.02 : hw ? Math.max(0.1, hw.x - hw.b / 2) : saum(an(0), eng, 1.5, 0.6),
      rf = saum(an(w), w < 5 ? 0.7 : w < 6.4 ? 0.95 : 1.2, 1.65, 0.6),
      hb = saum(an(null, d), 0.7, 1.35, 0.6),
      b = hw ? hw.b : W.stufenlos ? 1.3 : weg.b || 0.9,
      x0 = weg.wo === 'mitte' ? w / 2 : rb + b / 2,
      xw = hw ? hw.x : f.am && f.am[1] - f.am[0] > b ? clamp(x0, f.am[0] + b / 2, Math.max(f.am[0], f.am[1] - 0.06) - b / 2) : x0; // prettier-ignore
    return { Z, z, L, K, W, w, d, rb, rf, hb, b, xw, xg: xw + b / 2, xi: rb, xe: w - rf, xd: f.xd, weg, haus: hw, gurt: [], baum: [], schuppen, werk: false, mitWeg: false, flanke: !!f.flanke, vor: !!f.vor, stamm: f.stamm, weiter: weg.wo !== 'mitte' && !f.stamm && f.weiter, dunkel: z.sonne(w / 2, d / 2) < DUNKEL }; // prettier-ignore
  }
  // the parts one behind the other, as many as there is depth for → what found no place
  function stapel(E, teile) {
    const { z, d, weg } = E,
      geht = q => (q.ab ?? 0) <= d && (q.bis ?? 99) >= d && !(q.werk && !E.schuppen),
      // (who goes first: what only a longer garden has, then what is in the middle, then the seat, and last what the theme is about)
      rang = q => (q.kern && !(q.gras && E.dunkel) ? 0 : q.sitz ? 1 : 2 + (q.ab || 0));
    const summe = (A, k) => A.reduce((s, q) => s + q[k], 0),
      // (a seat, a yard and a court know what grows behind them; before everything else the planting at the end stays)
      hinten = (A, t) => (A.length && (A[A.length - 1].sitz || A[A.length - 1].werk || A[A.length - 1].hof) ? 0 : Math.min(E.hb, Math.max(0, t - 2.2))), // prettier-ignore
      waehle = (L0, t, ende) => {
        let A = L0;
        while (A.length > 1 && summe(A, 'min') > t - (ende ? hinten(A, t) : 0) + 0.02) {
          const raus = A.reduce((p, q) => (rang(q) >= rang(p) ? q : p));
          A = A.filter(q => q !== raus);
        }
        // (no planting across a garden that ends there)
        while (A.length > 1 && A[A.length - 1].gurt) A = A.slice(0, -1);
        return A;
      },
      // how deep each becomes: [[from, to] …]. What is left over lies between them, planted
      verteile = (A, y0, t, ende) => {
        const h = ende ? hinten(A, t) : 0,
          tiefe = A.map(q => Math.min(q.min, t - h));
        let rest = t - h - tiefe.reduce((p, q) => p + q, 0);
        for (let r = 0; r < 12 && rest > 0.02; r++) {
          const O = A.map((q, i) => (tiefe[i] < q.max - 0.01 ? q.gew : 0)),
            G = O.reduce((p, q) => p + q, 0);
          if (!G) break;
          let vergeben = 0;
          A.forEach((q, i) => {
            if (!O[i]) return;
            const p = Math.min(q.max - tiefe[i], (rest * O[i]) / G);
            tiefe[i] += p;
            vergeben += p;
          });
          rest -= vergeben;
        }
        const luft = A.length > 1 ? Math.max(0, rest) / (A.length - 1) : 0;
        // (the only one behind an old tree, a seat or a yard, lies at the end)
        let y = y0 + (y0 && A.length === 1 && (A[0].sitz || A[0].werk) ? Math.max(0, rest) : 0);
        return A.map((q, i) => {
          const von = y;
          y += tiefe[i] + luft;
          return [von, von + tiefe[i]];
        });
      },
      da = teile.filter(geht);
    let [A, ORT] = [waehle(da, d, true), []];
    if (E.stamm) {
      // an old tree in the middle: some of them lie before it, the others behind, and nothing the theme is about is lost if it can be helped
      const [vor, nach] = [E.stamm.y - RUND, d - E.stamm.y - RUND];
      let best = null;
      for (let s = 0; s <= da.length; s++) {
        const [V, H] = [[da.slice(0, s), vor, false], [da.slice(s), nach, true]].map(([L0, t, ende]) => {
            let W = t > 1.8 ? waehle(L0, t, ende) : [];
            while (W.length && W[0].gurt && !W[0].kern) W = W.slice(1);
            return W.length && summe(W, 'min') < t + 0.3 ? W : [];
          }),
          // (the seat rather behind the tree, and a shed never alone there)
          x = [...V, ...H].reduce((p, q) => p + (q.kern ? 5 : q.sitz ? 3 : q.gurt ? 0.3 : q.werk ? 1 : 1.5), 0) + (V.length && H.length ? 1 : 0) + (H.some(q => q.sitz) ? 1.5 : 0); // prettier-ignore
        if (!best || x > best.x) best = { x, V, H };
      }
      A = [...best.V, ...best.H];
      ORT = [...verteile(best.V, 0, vor, false), ...verteile(best.H, d - nach, nach, true)];
    } else ORT = verteile(A, 0, d, true);
    if (!A.length) return teile;
    const fehlt = teile.filter(q => !A.includes(q));
    E.werk = A.some(q => q.werk);
    E.durch = E.werk || !!E.weiter; // (the way goes on past the seat: to the yard behind it, or to the shed that stands there today)
    // a way only where it leads to something: to a seat farther on, to the yard, between the beds in its middle
    const zuletzt = A.length - 1,
      zumSitz = A.findIndex(q => q.sitz);
    E.mitWeg = !E.flanke && (!!E.haus || (weg.wo === 'mitte' && !E.dazu) || E.durch || (zumSitz >= 0 && ORT[zumSitz][0] > 0.5)); // prettier-ignore
    if (E.mitWeg && (weg.wo === 'seite' || E.haus)) E.xi = E.xg;
    E.ohneRasen = !A.some(q => q.gras); // (then the children's sand has a piece of lawn beside it)
    A.forEach((q, i) => q.lege(E, ORT[i][0], ORT[i][1]));
    const dazu = E.sitz && daneben(E, fehlt, ORT[zumSitz][0] + (E.mitWeg && E.sitz.x0 > E.xg + 0.1 ? E.b + 0.15 : 0), Math.min(ORT[zumSitz][1], d - E.hb)); // prettier-ignore
    // ---- the way, from the terrace along the side to the seat, and on to the shed where that stands behind
    const S = E.sitz,
      kies = A.findIndex(q => q.dicht),
      los = E.haus ? E.haus.y - 0.02 : weg.wo === 'ohne' && kies >= 0 ? ORT[kies][1] - 0.4 : 0, // (through the gravel one walks anyway)
      // (the seat may begin some metres beside the way: then the last piece leads over to it)
      ab = S && !E.durch ? (S.rund ? S.x - S.r : S.x0) - E.xw - E.b / 2 : 0,
      seitab = ab > 0.08,
      vorS = S && (S.rund ? S.y - Math.sqrt(Math.max(0, S.r ** 2 - Math.min(S.r - 0.05, Math.abs(S.x - E.xw)) ** 2)) + 0.06 : S.y0 + 0.03), // prettier-ignore
      ende = E.werk
        ? ORT[zuletzt][0] + 0.55
        : E.weiter
          ? Math.min(d - 0.1, Math.max(E.weiter.y, los + 0.5))
          : S
            ? vorS
            : ORT[zuletzt][1] - 0.2;
    if (E.mitWeg && seitab && !(weg.wo === 'ohne') && S.y0 + E.b > los) {
      const x = E.xw,
        y = S.rund ? S.y : S.y0 + Math.min(E.b / 2 + 0.02, S.t / 2),
        ex = S.rund ? S.x - S.r + 0.05 : S.x0 + 0.03,
        l = y - los,
        P = weg.weich && l > 2.4 ? [[x, los - 0.03], [x - 0.1, los + l * 0.35], [x + 0.08, y - Math.min(1.2, l * 0.35)], [x + (ex - x) * 0.45, y - 0.2], [ex, y]] : [[x, los - 0.03], [x, y], [ex, y]]; // prettier-ignore
      z.weg(P, E.b, 'Gartenweg', { belag: weg.belag, weich: weg.weich && l > 2.4, wart: 'haupt', grund: weg.belag === 'tritt' ? T('Trittsteine im Abstand eines Schritts, dazwischen wächst Thymian.') : T('An der Seite entlang, damit die Mitte frei bleibt.') }); // prettier-ignore
    } else if (E.mitWeg && !(weg.wo === 'ohne' && !E.durch) && (S || E.durch || !E.haus) && ende - los > 0.35) {
      const l = ende - los,
        x = E.xw,
        // (a soft way swings out a little: towards the open figure and back)
        s = Math.min(0.28, 0.03 * l + 0.08),
        ziel = S && S.rund && !E.durch ? clamp(S.x, x - 0.6, x + 0.6) : x,
        P = weg.weich && l > 2.4 ? [[x, los - 0.03], [x - s * 0.4, los + l * 0.3], [x + s * 0.5, los + l * 0.66], [ziel, ende - 0.35], [ziel, ende]] : [[x, los - 0.03], [x, ende]]; // prettier-ignore
      z.weg(P, E.b, 'Gartenweg', { belag: weg.belag, weich: weg.weich, wart: 'haupt', grund: weg.wo === 'mitte' ? T('Gerade durch die Mitte, von der Terrasse bis zur Bank.') : weg.belag === 'tritt' ? T('Trittsteine im Abstand eines Schritts, dazwischen wächst Thymian.') : T('An der Seite entlang, damit die Mitte frei bleibt.') }); // prettier-ignore
      if (E.weiter) E.Z.klein.ende = { p: z.p(x, ende - 0.1), tor: E.weiter.tor, belag: weg.belag };
    }
    E.ort = ORT;
    return fehlt.filter(q => q !== dazu);
  }
  // beside the seat of a wide garden there is room for one of the parts that found no depth
  function daneben(E, fehlt, y0, y1) {
    const S = E.sitz,
      q = fehlt.find(q => !(q.sitz || q.werk || q.gurt || q.hof || q.paar || q.ganz) && q.min < y1 - y0 + 0.3);
    for (const [x0, x1] of q
      ? [
          [E.xi, S.x0 - 0.5],
          [S.x1 + 0.5, S.haus ? 0 : E.xe],
        ]
      : []) {
      if (x1 - x0 < 2.6) continue;
      const [a, b] = [E.xi, E.xe];
      Object.assign(E, { xi: x0, xe: x1 });
      q.lege(E, y0, y1);
      Object.assign(E, { xi: a, xe: b });
      return q;
    }
    return null;
  }

  // ---------------- its tree ----------------
  // the spots the parts thought of, and all round them on a raster what may hold a trunk: in the planting, off what one walks on, away from hedges and sheds
  function baum(E, V, wo, nr) {
    const { Z, z, L, K, w, d } = E,
      { R, art, flaechen, klein } = Z,
      obst = V.obst || E.obst,
      arten = obst ? [...OBST.slice(nr % 2), ...OBST.slice(0, nr % 2)] : [...(V.baumArten || []), ...K.pflanz.haus, 'felsenbirne'], // prettier-ignore
      // (what the law of this state asks for a small tree, and no branch against a wall)
      soll = Math.max(1.2, Z.o.abstand ? Z.o.abstand(4, 'baum', arten[0]) : 2) + 0.054,
      // (one looks down the garden from the terrace: no crown hangs before it where the tree finds a place further away)
      frei = clamp(d - soll - 0.5, 0, 3.4),
      Z1 = [E.baum.filter(q => q.allein && !q.da), E.baum.filter(q => q.wo === wo && q.y >= frei), E.baum.filter(q => q.y >= frei), E.baum.filter(q => q.wo === wo), E.baum, [{ x: w / 2, y: d / 2 }]].find(q => q.length), // prettier-ignore
      allein = Z1.find(q => q.allein && !q.da),
      S = E.sitz,
      hecken = klein.hecken.map(h => h.L.map(p => z.rein(R.lok(p[0], p[1])))),
      ab = (x, y) => Math.min(9, ...hecken.map(H => H.slice(1).reduce((b, c, i) => Math.min(b, strecke([x, y], H[i], c)), 9))), // prettier-ignore
      GRUEN = flaechen.filter(f => /^(rasen|wiese)$/.test(f.art) && f.P).map(f => z.dichtP(f.P)),
      // (vegetables and prairie want all the sun there is; roses and white borders put up with the light shade of a small tree)
      beete = W0 => flaechen.filter(f => f.P && (f.art === 'kueche' || f.beet || f.mulde || f.insel) && W0(f.art === 'kueche' ? 'praerie' : f.pflanzung || 'stauden')).map(f => z.dichtP(f.P)), // prettier-ignore
      SONNIG = beete(w => /^(stauden|praerie)$/.test(w)),
      HELL = beete(w => !/^(stauden|praerie|schatten|wild)$/.test(w)),
      SCHUPPEN = klein.sachen.filter(s => s.typ === 'schuppen').map(s => s.P),
      ueber = (F0, m, r) => F0.some(P => GBFORM.abstand(P, m[0], m[1]) > -r),
      amRand = m => Math.max(0, ...GRUEN.map(P => GBFORM.abstand(P, m[0], m[1])));
    const sammle = streng => {
      const O = [];
      for (let x = 0.4; x < w; x += 0.25)
        for (let y = 0.5; y < d; y += 0.25) {
          const k = R.zelle(...z.p(x, y));
          if (k < 0 || (art[k] && !/^(rasen|wiese)$/.test(flaechen[art[k] - 1].art))) continue;
          if (z.vomRand(x, y) < soll - 0.004 || ab(x, y) < 0.8 || (L.haus && L.dH[k] < 1.9) || L.krone[k]) continue;
          const m = z.welt(x, y);
          // (where there is a tree already, one more in one's view is none the better)
          if ((nr || E.alt) && y < frei) continue;
          if (streng && ueber(SCHUPPEN, m, 1.8)) continue;
          // (a second tree never takes the middle of the lawn: then one is enough)
          if (nr && art[k] && !E.obst && V.baum !== 'mitte' && amRand(m) > 0.7) continue;
          const n = Math.min(...Z1.map(q => Math.hypot(q.x - x, q.y - y))),
            // (not straight before the seat: one wants to see the garden from there, and the house)
            davor = S && y < S.y0 && y > S.y0 - 1.6 && Math.abs(x - S.x) < 0.5 ? 0.25 : 0,
            // (on the grass at its edge: in the middle one wants to lie)
            gras = art[k] ? 0.08 + 0.55 * Math.min(1, amRand(m) / 1.2) : 0,
            dunkel = ueber(SONNIG, m, 1.7) ? 0.35 : ueber(HELL, m, 1.2) ? 0.1 : 0,
            nah = y < frei ? 0.25 + 0.6 * (1 - y / frei) : 0;
          O.push({ x, y, wert: Math.exp(-n / 1.8) - davor - dunkel - nah - (wo === 'mitte' ? gras * 0.5 : gras) });
        }
      return O.sort((p, q) => q.wert - p.wert);
    };
    // (no crown over the shed, unless there is no other place at all)
    let O = sammle(true);
    if (!O.length && !nr && !E.alt) O = sammle(false);
    // (a handful of spots, a step apart)
    const M = allein ? [allein] : [];
    for (const o of O) {
      if (M.length > 13) break;
      if (!M.some(m => Math.hypot(m.x - o.x, m.y - o.y) < 0.6)) M.push(o);
    }
    if (!M.length) return;
    if (allein) allein.da = true;
    z.baum(M[0].x, M[0].y, {
      auch: M.slice(1).map(m => z.p(m.x, m.y)),
      arten,
      // (and no crown that shades the whole garden in ten years)
      breit: clamp(w * 0.8, 4, 5),
      wozu: obst ? 'obst' : 'haus',
      streu: 0.3,
      grund: obst ? 'Ein kleiner Obstbaum, der sich allein befruchtet und mit der Leiter zu ernten ist.' : 'Ein einziger kleiner Baum gibt dem Garten Höhe, ohne ihn zu verdunkeln.', // prettier-ignore
    });
  }
  const OBST = ['quitte', 'mirabelle', 'zwetsche-jojo', 'sauerkirsche-jade'];
  function strecke(p, a, b) {
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1,
      s = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2, 0, 1);
    return Math.hypot(a[0] + s * (b[0] - a[0]) - p[0], a[1] + s * (b[1] - a[1]) - p[1]);
  }

  // ---------------- a tree that was there before ----------------
  // the oldest thing in a garden gets a place of its own: a round of gravel under the crown, a bench round the trunk, stepping stones that lead to it. Nothing is dug there, the roots lie just below
  function unterm(Z, V) {
    const { L, R, art, flaechen } = Z;
    for (const [x, y, r] of [...(L.site.trees || [])].sort((p, q) => q[2] - p[2])) {
      const m = R.lok(x, y),
        k = R.zelle(...m);
      if (r < 1.6 || k < 0 || !L.innen[k] || !L.gebiet[k] || L.gebiet[k] === L.vorn) continue;
      const z = ENTZEICHNER.an(Z, { o: m, q: [1, 0], a: [0, 1], w: 1, d: 1 }),
        // (a round that gives way where something lies already: a way may pass at its edge)
        rund = Array.from({ length: 32 }, (_, i) => {
          const [a, b] = [Math.cos((i * Math.PI) / 16), Math.sin((i * Math.PI) / 16)];
          let ra = 0;
          for (; ra < Math.min(2.1, r * 0.85); ra += 0.05) {
            const c = R.zelle(...z.p(a * (ra + 0.05), b * (ra + 0.05)));
            if (c < 0 || !L.innen[c] || L.bau[c] || L.wasser[c] || L.hart[c] || art[c] || z.vomRand(a * ra, b * ra) < 0.4) break; // prettier-ignore
          }
          return ra;
        }),
        ra = rund.reduce((p, q) => p + q, 0) / 32;
      if (Math.min(...rund) < 1.1 || ra < 1.35) continue;
      const belag = /^(mulch|kies)$/.test((V.weg || {}).belag || '') ? V.weg.belag : 'splitt',
        // the nearest place where one already walks
        weit2 = new Float32Array(R.n).fill(99);
      let nah = -1;
      for (let c = 0; c < R.n; c++) {
        if (!art[c] || !/^(terrasse|weg|platz|rasen)$/.test(flaechen[art[c] - 1].art)) continue;
        weit2[c] = weit(R.ort(c), m);
        if (nah < 0 || weit2[c] < weit2[nah]) nah = c;
      }
      const f = z.flaeche({ id: 'baumplatz', art: 'platz', belag, name: 'Platz unterm Baum', kurz: 'Unterm Baum', raum: 'baumplatz', licht: true, P: rund.map((q, i) => [q * Math.cos((i * Math.PI) / 16), q * Math.sin((i * Math.PI) / 16), 1]), grund: T('Der Baum war zuerst da, darum bekommt er den schönsten Platz: eine Bank rund um den Stamm, im Sommer Schatten. Der Belag liegt nur auf, die Wurzeln bleiben unberührt.') }); // prettier-ignore
      f.fertig = true;
      f.r = ra;
      if (nah >= 0 && weit2[nah] > ra + 0.25) {
        const n = z.rein(R.ort(nah)),
          l = Math.hypot(...n);
        z.weg([n, n.map(c => (c * (ra - 0.1)) / l)], 0.7, 'Trittsteine zum Baum', { belag: 'tritt', wart: 'tritt', grund: T('Trittsteine statt eines Wegs: Hier wird nicht gegraben, die Wurzeln liegen dicht unter der Erde.') }); // prettier-ignore
      }
      z.ding('baumbank', 'Bank um den Stamm', 0, 0, 0, -1, { baum: m, alt: true });
      return f;
    }
    return null;
  }

  // ---------------- one garden ----------------
  function lege(Z) {
    const { L, K, W, R, G, art, tb, ter, klein, raum, flaechen } = Z,
      V = THEMEN[K.id],
      hw = V ? hausweg(Z) : null,
      F = V ? felder(Z, hw, V) : [];
    if (!F.length || F[0].F.w * F[0].F.d < 7) return false;
    // (a yard in town keeps its tools in the cellar, and where a shed stands today nobody needs a second one)
    // (a tree that is there is the tree of the garden)
    const alt = (L.site.trees || []).filter(q => { const k = R.zelle(...R.lok(q[0], q[1])); return k >= 0 && L.gebiet[k] !== L.vorn; }).length, // prettier-ignore
      schuppen = W.schuppen !== false && L.typ.garten > (L.vorn ? 42 : 95) && K.id !== 'hof',
      E = Object.assign(zimmer(Z, F[0], V, schuppen), { alt }),
      fehlt = stapel(E, V.teile),
      Zi = [E];
    // ---- more rooms, until there is enough to walk, to sit and to look at
    const offen = () => {
      let [n, a] = [0, 0];
      for (let k = 0; k < R.n; k++) if (G[k] && !L.bau[k]) ((n += 1), art[k] && !/^beet/.test(flaechen[art[k] - 1].id) && (a += 1)); // prettier-ignore
      return n ? a / n : 1;
    };
    const unterBaum = ({ F: q }) => {
      let [n, a] = [0, 0];
      for (let x = 0.25; x < q.w; x += 0.5) for (let y = 0.25; y < q.d; y += 0.5) ((n += 1), (a += L.krone[Math.max(0, R.zelle(q.o[0] + q.q[0] * x + q.a[0] * y, q.o[1] + q.q[1] * x + q.a[1] * y))] ? 1 : 0)); // prettier-ignore
      return a > 0.45 * n;
    };
    for (const f of F.slice(1)) {
      if (f.F.w * f.F.d < 11 || Math.min(f.F.w, f.F.d) < 2.7 || offen() > (f.flanke ? 0.6 : OFFEN) || unterBaum(f)) continue; // prettier-ignore
      const E2 = zimmer(Z, f, V, schuppen && !klein.sachen.some(s => s.typ === 'schuppen')),
        sitz = !E.sitz && fehlt.filter(q => q.sitz);
      E2.dazu = !f.flanke;
      // (what the first room had no depth for comes first: the seat)
      const schon = new Set(flaechen.map(q => q.name)),
        neu = [...(V.dazu || []), ...(V.flanke || [])].filter(q => !schon.has(q.name));
      stapel(E2, f.flanke ? [...(V.flanke || []), TEIL.werk({ ab: 5.5 })] : [...neu.slice(0, 1), ...(sitz || [])]);
      Zi.push(E2);
    }
    if (alt) unterm(Z, V);
    const S = E.sitz;
    if (Zi.some(q => q.haus)) flaechen[hw.nr - 1].vorn = false;
    // ---- trees: one that is there is the tree of the garden; a long garden gets two, and the strip beside the house one of its own. Before the terrace stands none but the one a part is about
    const n = clamp(Math.round(L.typ.garten / 62), 1, E.d > 12 ? V.baeume || 2 : 1) - alt - (E.hof ? 1 : 0),
      wo = V.baum || 'gurt';
    for (let i = 0; i < n; i++) {
      if (i) E.baum.forEach(q => (q.wo = q.y < E.d * 0.5 ? 'erst' : q.wo));
      baum(E, V, i ? 'erst' : wo === 'nah' ? 'gurt' : wo, i);
    }
    for (const q of Zi.slice(1)) if ((!alt || q.obst) && !q.ohneBaum && (q.flanke ? q.w * q.d > 20 : q.baum.some(e => e.allein))) baum(q, V, 'mitte', 1); // prettier-ignore
    // ---- what comes on top
    const z = E.z,
      bis = S ? S.y0 : E.d;
    if (V.beeren) for (let q = V.beeren === 'hinten' ? E.ort[0][1] + 0.6 : 1.1; q < bis - 0.6; q += 1.4) z.strauch(E.w - Math.min(0.75, E.rf * 0.6), q, 'beeren', { eng: true }); // prettier-ignore
    if (V.lavendel && E.mitWeg && E.weg.wo === 'seite' && S && z.sonne(E.xg + 0.24, S.y0 / 2) >= 4.5) z.linie('hecke-frei', 'Lavendel am Weg', [[E.xg + 0.24, 0.3], [E.xg + 0.24, S.y0 - (S.rund ? 0.05 : 0.3)]], 0.4, { hecke: 'lavendel', h: 0.45 }, { farbe: '#8f78b8' }); // prettier-ignore
    if (V.zusatz && S) V.zusatz(E);
    for (const q of Zi) if (q.kette) q.z.linie('lichterkette-frei', 'Lichterkette', q.kette, 0.2, { kette: 'birnen', h: 2.6 }, { luft: true, farbe: '#e8c14f' }); // prettier-ignore
    moebliere();
    if (K.id === 'tafelgarten' && !Zi.some(q => q.kette) && ter && !ter.bestand) E.z.linie('lichterkette-frei', 'Lichterkette', [[tb.u0 + 0.3, tb.v1 - 0.35], [tb.u1 - 0.3, tb.v1 - 0.35]].map(p => E.z.rein(p)), 0.2, { kette: 'birnen', h: 2.6 }, { luft: true, farbe: '#e8c14f' }); // prettier-ignore
    for (const k of Object.keys(raum)) if (raum[k] && raum[k].m2 !== undefined && raum[k].m2 < 1 && k !== 'terrasse') delete raum[k]; // prettier-ignore
    klein.linie = E.weg.weich ? 'fluss' : 'gerade';
    klein.busch = V.busch;
    return (klein.gelegt = true);

    // ---- the terrace: the table beside the way out of the door, never in it; what stands beside the door stands in a corner nobody walks through
    function moebliere() {
      const [links, rechts] = [-tb.u0, tb.u1],
        s = rechts >= links ? 1 : -1,
        breit = Math.max(links, rechts) - 0.55,
        td = tb.v1 - tb.v0,
        fuer = (V.tisch || 4) > 4 && breit > 2.6 && td > 2.5 ? 6 : 4,
        tisch = [s * (0.55 + breit / 2), tb.v0 + td * 0.52],
        tw = fuer > 4 ? [2.4, 1.75] : [1.15, 1.85];
      klein.tisch = { m: tisch, fuer };
      klein.gasse = 1.1;
      if (!ter || ter.bestand) return;
      const X = ENTZEICHNER.an(Z, { o: [0, tb.v0], q: [1, 0], a: [0, 1], w: 1, d: td }),
        stell = (id, O, name) => {
          const [w, d] = ENTZEICHNER.DINGE[id],
            o = O.map(([u, v, dx = 0, dy = 1]) => (dx ? [u, v, dx, dy, d, w] : [u, v, dx, dy, w, d])).find(([u, v, dx, dy, b, t]) => !(hw && v - t / 2 < 1.5 && Math.abs(u - (hw.s > 0 ? tb.u1 : tb.u0)) < b / 2 + 0.9) && u - b / 2 > tb.u0 + 0.04 && u + b / 2 < tb.u1 - 0.04 && Math.abs(u) > b / 2 + 0.62 && !(Math.abs(u - tisch[0]) < (b + tw[0]) / 2 + 0.25 && Math.abs(v - (tisch[1] - tb.v0)) < (t + tw[1]) / 2 + 0.2) && X.platzFuer(u, v, w, d, dx, dy)); // prettier-ignore
          if (o) X.ding(id, name, o[0], o[1], o[2], o[3], { terrasse: true });
          return o;
        },
        ecken = (w, d) => [-s, s].flatMap(q => [[q * ((q > 0 ? rechts : links) - 0.1 - w / 2), 0.1 + d / 2], [q * ((q > 0 ? rechts : links) - 0.1 - w / 2), td - 0.12 - d / 2, 0, -1]]); // prettier-ignore
      if (V.grill) stell('grill', [[s * (Math.max(links, rechts) - 0.55), td - 0.5, 0, -1], ...ecken(0.7, 0.64)], 'Grill'); // prettier-ignore
      if (V.topf) stell(V.topf, ecken(...ENTZEICHNER.DINGE[V.topf]), TOPF[V.topf]);
      if (V.tonne) stell('regentonne', ecken(0.49, 0.49), 'Regentonne');
    }
  }
  // the way to another door in this garden (m, where one stands before it) branches off what one walks on already: the garden's way, its gravel, its court, straight across to the door. Only where
  // something lies between, or the terrace is much nearer, is a way looked for as in a large garden → the spot where it branches off, or null
  function abzweig(Z, m) {
    const { L, R, art, flaechen } = Z,
      g = L.gebiet[Math.max(0, R.zelle(...m))],
      geht = k => k >= 0 && art[k] && ((f = flaechen[art[k] - 1]) => /^(weg|platz)$/.test(f.art) && !f.vorn && !f.still && !f.insel && f.id !== 'baumplatz')(); // prettier-ignore
    if (!g || g === L.vorn) return null;
    let ter = 99;
    const O = [];
    for (let k = 0; k < R.n; k++) {
      const p = R.ort(k),
        l = weit(p, m);
      if (art[k] && flaechen[art[k] - 1].art === 'terrasse') ter = Math.min(ter, l);
      // (at right angles rather than across a corner: everything in a small garden lies square to the house)
      if (geht(k)) O.push({ p, l, x: l + Math.min(Math.abs(p[0] - m[0]), Math.abs(p[1] - m[1])) });
    }
    // (as wide as the way will be, nothing in between)
    const frei = ({ p, l }) => {
      const n = [(m[1] - p[1]) / l, -(m[0] - p[0]) / l];
      for (let s = 0; s <= l; s += 0.15)
        for (const e of [-0.36, 0, 0.36]) {
          const k = R.zelle(p[0] + ((m[0] - p[0]) * s) / l + n[0] * e, p[1] + ((m[1] - p[1]) * s) / l + n[1] * e);
          if (
            k < 0 ||
            !L.innen[k] ||
            L.bau[k] ||
            L.wasser[k] ||
            L.stamm[k] ||
            (art[k] && !geht(k) && flaechen[art[k] - 1].art !== 'terrasse')
          )
            return false;
        }
      return true;
    };
    const q = O.sort((a, b) => a.x - b.x).find(q => q.l < 1.4 * ter && q.l > 0.3 && frei(q));
    return q ? q.p : null;
  }
  const TOPF = { 'laternen-gruppe': 'Laternen', kraeuterkisten: 'Kräuter in Kisten', 'al-graeserkuebel': 'Gräser im Kübel', fasshortensie: 'Hortensie im Fass', 'terrakotta-gruppe': 'Töpfe', lorbeer: 'Lorbeer im Topf' }; // prettier-ignore
  return { gilt, terrasse, felder, lege, belag, abzweig, GRENZE };
})();
