// ===================== echt-bauen baukasten 3: „Reparieren“ – the smallest change that makes a free building hold (GBFREIHILF, pure) =====================
// What does not hold gets a proposal as a carpenter would make it: a thicker timber, a post in the middle, a brace, a footing – tried out
// with the calculation (gb_frei_statik.js) before it is proposed. A change keeps what is around it fitting: a beam that grows 4 cm in height
// gets shorter posts (the deck stays where it is) or lifts what lies on it.
//   vorschlag(L, o)  → { L: the changed list, text, art, i: ids changed, P: the check afterwards } | null   the next step
//   repariere(L, o)  → { L, schritte: [text], vorher, nachher, P }   step by step until it holds (or nothing helps any more)
//   dicker(L, i, q)  a bar (with its equals in the same layer) with another section, everything round it fitted
import { GBFREI as F } from './gb_frei.js';
import { GBFREISTATIK as S } from './gb_frei_statik.js';
export const GBFREIHILF = (() => {
  const { add, sub, mul, dot, len, mm, klemm } = F.v,
    { ARTEN } = F,
    de = F.de;
  const mit = (p, o) => {
    const q = Object.assign({}, p, o);
    q.a = q.a.map(mm);
    q.b = q.b.map(mm);
    return q;
  };
  const tausche = (L, M) => L.map(p => M.get(p.i) || p);
  // new parts at the end of the list, each with an id of its own
  function dazu(L, N) {
    let i = F.frei(L);
    return L.concat(N.map(p => Object.assign({}, p, { i: i++ })));
  }
  const GRUND = (x, y, z = 0, q = [40, 40]) => F.neu('fundament', [x, y, z - 0.8], [x, y, z + 0.06], { q });
  // words: „Den Balken“, „einen Pfosten“, „3 Streben“
  const DEN = p => ({ der: 'Den ', die: 'Die ', das: 'Das ' })[ARTEN[p.k].der] + ARTEN[p.k].name,
    zahl = (n, k) =>
      n > 1 ? n + ' ' + ARTEN[k].viele : { der: 'einen ', die: 'eine ', das: 'ein ' }[ARTEN[k].der] + ARTEN[k].name,
    Gross = t => t[0].toUpperCase() + t.slice(1),
    qt = q => `${de(q[0], 1)} × ${de(q[1], 1)} cm`;
  // ---------------------------------------------------------------- bars that belong together ----------------------------------------------------------------
  // the bars of the same kind and section lying parallel at the same height: one layer (joists under one deck are changed together)
  function schicht(L, p) {
    const r = F.rahmen(p),
      z = (p.a[2] + p.b[2]) / 2;
    // (posts: all of the same section – one building, one size of post)
    if (F.steht(p)) return L.filter(q => q.k === p.k && q.q[0] === p.q[0] && q.q[1] === p.q[1] && F.steht(q));
    if (!F.liegt(p)) return [p];
    return L.filter(q => {
      if (q.k !== p.k || q.q[0] !== p.q[0] || q.q[1] !== p.q[1]) return false;
      return Math.abs(dot(F.rahmen(q).u, r.u)) > 0.985 && Math.abs((q.a[2] + q.b[2]) / 2 - z) < 0.012;
    });
  }
  // everything from the height z on lifted by dz; what reaches from below up to it goes along with its upper end
  function hebe(L, z, dz, ausser) {
    return L.map(p => {
      if (ausser.has(p.i)) return p;
      const o = Math.max(p.a[2], p.b[2]),
        b = F.aabb(F.kaesten(p)[0]);
      if (b[4] >= z - 0.012) return mit(p, { a: add(p.a, [0, 0, dz]), b: add(p.b, [0, 0, dz]) });
      if (o >= z - 0.03 && ['treppe', 'leiter', 'haengesteg', 'seil'].includes(p.k))
        return mit(p, p.a[2] > p.b[2] ? { a: add(p.a, [0, 0, dz]) } : { b: add(p.b, [0, 0, dz]) });
      return p;
    });
  }
  function dicker(L, i, q) {
    const p = L.find(e => e.i === i);
    if (!p) return null;
    const G = schicht(L, p),
      ids = new Set(G.map(e => e.i)),
      dh = (q[1] - p.q[1]) / 100;
    if (F.steht(p) || Math.abs(dh) < 1e-6 || ARTEN[p.k].form !== 'stab')
      return { L: tausche(L, new Map(G.map(e => [e.i, mit(e, { q })]))), ids: [...ids] };
    // what carries the layer from below: only posts – then they get shorter and the top stays; else everything above is lifted
    const K = F.kontakte(L),
      unter = new Map(),
      streben = new Map();
    let pfosten = true;
    for (const g of G)
      for (const e of K.an.get(g.i)) {
        const j = F.andere(e, g.i),
          o = L.find(x => x.i === j);
        if (ids.has(j) || F.weg(e, g.i)[2] > -0.5) continue;
        if (o.k === 'strebe') streben.set(j, o);
        else if (F.istStab(o) && F.steht(o)) unter.set(j, o);
        else pfosten = false;
      }
    const M = new Map();
    if (pfosten && unter.size) {
      for (const g of G) M.set(g.i, mit(g, { q, a: add(g.a, [0, 0, -dh / 2]), b: add(g.b, [0, 0, -dh / 2]) }));
      for (const [j, o] of unter)
        M.set(j, mit(o, o.a[2] > o.b[2] ? { a: add(o.a, [0, 0, -dh]) } : { b: add(o.b, [0, 0, -dh]) }));
      for (const [j, o] of streben) M.set(j, mit(o, { a: add(o.a, [0, 0, -dh]), b: add(o.b, [0, 0, -dh]) }));
      return { L: tausche(L, M), ids: [...ids] };
    }
    const oben = Math.max(...G.map(g => F.aabb(F.kaesten(g)[0])[5])),
      H = hebe(L, oben, dh, ids);
    for (const g of G) M.set(g.i, mit(g, { q, a: add(g.a, [0, 0, dh / 2]), b: add(g.b, [0, 0, dh / 2]) }));
    return { L: tausche(H, M), ids: [...ids] };
  }
  // an area thicker: its underside stays, what stands on it is lifted
  function dickereFlaeche(L, i, d) {
    const p = L.find(e => e.i === i),
      dh = (d - p.q[1]) / 100,
      b = F.aabb(F.kaesten(p)[0]),
      n = mul(F.rahmen(p).w, dh / 2);
    const H = hebe(L, b[5], dh, new Set([i]));
    return tausche(H, new Map([[i, mit(p, { q: [p.q[0], d], a: add(p.a, n), b: add(p.b, n) })]]));
  }
  // ---------------------------------------------------------------- new posts, braces, joists ----------------------------------------------------------------
  // the underside of a lying bar at the place t along it
  function unterkante(p, t) {
    const r = F.rahmen(p),
      c = add(r.a, mul(r.u, t));
    return [c[0], c[1], c[2] - (p.q[1] / 200) * Math.abs(r.w[2]) - (p.q[0] / 200) * Math.abs(r.v[2])];
  }
  // nothing in the way of a new post (a deck or a beam it would run through)?
  const frei = (L, x, y, z0, z1, m = 0.09) =>
    !L.some(p =>
      F.kaesten(p).some(k => {
        if (k.zu === 'g') return false;
        const b = F.aabb(k);
        return x > b[0] - m && x < b[1] + m && y > b[2] - m && y < b[3] + m && b[5] > z0 + 0.03 && b[4] < z1 - 0.03;
      })
    );
  function pfostenUnter(L, p, t, o) {
    const q = unterkante(p, t),
      g = o.boden ? o.boden(q[0], q[1]) : 0;
    if (q[2] - g < 0.12 || !frei(L, q[0], q[1], g + 0.07, q[2])) return null;
    const dick = klemm(Math.ceil((p.q[0] || 10) / 2) * 2, 8, 14);
    if (q[2] - g < 0.32) return dazu(L, [F.neu('stein', [q[0], q[1], g], q)]);
    return dazu(L, [GRUND(q[0], q[1], g), F.neu('pfosten', [q[0], q[1], g + 0.06], q, { q: [dick, dick] })]);
  }
  // braces along an axis: wherever a lying bar that runs that way passes over a standing one (on it, or on the beam it carries) –
  // [{ B: the lying bar, S: [new braces] }]
  function streben(L, achse, o = {}) {
    const out = new Map(),
      n = achse === 'x' ? 0 : 1,
      steht = L.filter(a => F.istStab(a) && F.steht(a) && a.k !== 'strebe'),
      liegt = L.filter(b => F.istStab(b) && F.liegt(b) && b.k !== 'brett' && Math.abs(F.rahmen(b).u[n]) > 0.6);
    for (const a of steht)
      for (const b of liegt) {
        const rb = F.rahmen(b),
          c = a.a[2] > a.b[2] ? a.a : a.b,
          d = sub([c[0], c[1], rb.a[2]], rb.a),
          t0 = dot(d, rb.u),
          neben = Math.abs(dot(d, rb.v)),
          uk = unterkante(b, klemm(t0, 0, rb.L))[2],
          hoch = uk - Math.min(a.a[2], a.b[2]);
        // (over the post, at most a beam's height between them)
        if (neben > a.q[0] / 200 + 0.03 || t0 < -0.12 || t0 > rb.L + 0.12) continue;
        if (uk < c[2] - 0.35 || uk > c[2] + 0.35) continue;
        const ha = (Math.abs(rb.u[0]) > 0.7 ? a.q[0] : a.q[1]) / 200;
        for (const s of [1, -1]) {
          const weit = s > 0 ? rb.L - t0 : t0,
            // (on the post below its head, on the lying bar as far out as the brace is high: 45°)
            l = Math.min(o.l || (uk > c[2] + 0.04 ? 0.8 : 0.65), hoch * 0.42, (weit - ha) * 0.48);
          if (l < Math.max(0.25, uk - c[2] + 0.12)) continue;
          const u = [rb.u[0] * s, rb.u[1] * s, 0],
            p0 = [c[0] - rb.v[0] * dot(d, rb.v), c[1] - rb.v[1] * dot(d, rb.v)], // in the plane of the lying bar
            A = [p0[0] + u[0] * ha, p0[1] + u[1] * ha, uk - l],
            B = [p0[0] + u[0] * (ha + l), p0[1] + u[1] * (ha + l), uk],
            m = F.v.mitte(A, B);
          // (not where a brace stands already, not through another timber)
          if (L.some(p => p.k === 'strebe' && len(sub(p.a, A)) < 0.35 && len(sub(p.b, B)) < 0.35)) continue;
          const imWeg = k => {
            const e = sub(m, k.c);
            return (
              Math.abs(dot(e, k.u)) < k.hu + 0.04 &&
              Math.abs(dot(e, k.v)) < k.hv + 0.04 &&
              Math.abs(dot(e, k.w)) < k.hw + 0.04
            );
          };
          if (L.some(p => p !== a && p !== b && F.kaesten(p).some(imWeg))) continue;
          if (!out.has(b.i)) out.set(b.i, []);
          out.get(b.i).push(F.neu('strebe', A, B, { q: Math.min(a.q[0], b.q[0]) >= 10 ? [8, 10] : [8, 8] }));
        }
      }
    return [...out].map(([i, N]) => ({ B: L.find(p => p.i === i), S: N }));
  }
  // no lying bar over the posts that way: a rail between two posts (from face to face, right under their heads) with its two braces
  function riegel(L, achse) {
    const n = achse === 'x' ? 0 : 1,
      m = 1 - n,
      P = L.filter(a => F.istStab(a) && F.steht(a) && a.k !== 'strebe').map(a => ({
        a,
        c: a.a[2] > a.b[2] ? a.a : a.b,
      })),
      N = [];
    P.sort((x, y) => x.c[m] - y.c[m] || x.c[n] - y.c[n]);
    for (let i = 1; i < P.length; i++) {
      const x = P[i - 1],
        y = P[i],
        l = y.c[n] - x.c[n];
      if (Math.abs(x.c[m] - y.c[m]) > 0.03 || l < 0.7 || l > 4.2) continue;
      const z = Math.min(x.c[2], y.c[2]) - 0.08,
        A = [0, 0, z],
        B = [0, 0, z];
      A[n] = x.c[n] + x.a.q[n] / 200;
      B[n] = y.c[n] - y.a.q[n] / 200;
      A[m] = B[m] = (x.c[m] + y.c[m]) / 2;
      const r = F.neu('balken', A, B, { q: [8, 12] });
      if (r) N.push(r);
    }
    if (!N.length) return null;
    const M = dazu(L, N),
      S1 = streben(M, achse)
        .filter(b => !L.some(p => p.i === b.B.i))
        .flatMap(b => b.S);
    return { L: dazu(M, S1), n: N.length, s: S1.length };
  }
  // a prop for a post that stands alone: a strut from two thirds of its height down to a footing beside it
  function stuetze(L, p, achse, o) {
    const n = achse === 'x' ? 0 : 1,
      unten = p.a[2] < p.b[2] ? p.a : p.b,
      h = Math.max(p.a[2], p.b[2]) - unten[2];
    if (h < 0.5) return null;
    for (const s of [1, -1]) {
      const u = n ? [0, s, 0] : [s, 0, 0],
        ha = p.q[n] / 200,
        w = ha + h * 0.45,
        g = o.boden ? o.boden(unten[0] + u[0] * w, unten[1] + u[1] * w) : 0,
        z = unten[2] + h * 0.62,
        f = [unten[0] + u[0] * w, unten[1] + u[1] * w, g + 0.06];
      if (!frei(L, f[0], f[1], g + 0.07, z * 0.6)) continue;
      return dazu(L, [
        GRUND(f[0], f[1], g),
        F.neu('strebe', f, [unten[0] + u[0] * ha, unten[1] + u[1] * ha, z], { q: [8, 10] }),
      ]);
    }
    return null;
  }
  // joists between the joists an area lies on, where the gaps are wider than weit
  function zwischen(L, p, weit) {
    const r = F.rahmen(p),
      K = F.kontakte(L),
      by = new Map(L.map(q => [q.i, q])),
      A = [];
    for (const e of K.an.get(p.i)) {
      const q = by.get(F.andere(e, p.i));
      if (F.weg(e, p.i)[2] < -0.5 && F.istStab(q) && F.liegt(q)) A.push({ t: dot(sub(e.c, r.a), r.u), q });
    }
    A.sort((a, b) => a.t - b.t);
    const neu = [];
    for (let k = 1; k < A.length; k++) {
      const a = A[k - 1].q,
        b = A[k].q,
        n = Math.ceil((A[k].t - A[k - 1].t) / weit - 0.02) - 1;
      if (n < 1 || a === b) continue;
      // (both run the same way: the new one lies between them)
      const gl = dot(F.rahmen(a).u, F.rahmen(b).u) > 0;
      for (let m = 1; m <= n; m++) {
        const x = m / (n + 1),
          q = F.neu(a.k, F.v.lerp(a.a, gl ? b.a : b.b, x), F.v.lerp(a.b, gl ? b.b : b.a, x), { q: a.q.slice() });
        if (q) neu.push(q);
      }
    }
    return neu.length ? { L: dazu(L, neu), n: neu.length, k: neu[0].k } : null;
  }
  // ---------------------------------------------------------------- how bad is it ----------------------------------------------------------------
  // (what has no hold or breaks hides what comes after it – the beams below a deck without joists carry nothing yet: such a finding counts
  // more than everything its repair brings to light)
  const SCHWER = new Set(['luft', 'liegt', 'dreht', 'oben', 'unten', 'ende', 'steht', 'brettbruch', 'glasweite']);
  function schaden(P) {
    let s = 0;
    for (const e of P.teile.values()) {
      if (e.stufe === 2) s += (e.L.some(m => m.stufe === 2 && SCHWER.has(m.k)) ? 1000 : 10) + Math.min(6, e.last || 0);
      else if (e.stufe) s += 1 + 0.1 * Math.min(2, e.last || 0);
    }
    for (const g of P.gesamt) if (!g.recht) s += g.stufe === 2 ? 25 + Math.min(20, g.v || 0) : 3 + (g.v || 0);
    return s;
  }
  // ---------------------------------------------------------------- proposals for one finding ----------------------------------------------------------------
  // each { L, text, preis } – preis: how big the change is (the smallest that helps wins)
  function kandidaten(L, P, m, o) {
    const out = [],
      p = m.i ? L.find(e => e.i === m.i) : null,
      gz = q => (o.boden ? o.boden(q[0], q[1]) : 0),
      gib = (l, text, preis, art) => {
        if (l) out.push({ L: F.norm(l), text, preis, art: art || m.k });
      },
      eins = q => tausche(L, new Map([[p.i, mit(p, q)]])),
      schub = d => ({ a: add(p.a, d), b: add(p.b, d) });
    const staerker = q => {
      const D = q && p ? dicker(L, p.i, q) : null;
      if (!D) return;
      const n = D.ids.length;
      gib(
        D.L,
        `${n > 1 ? (F.steht(p) ? `Alle ${n} ${ARTEN[p.k].viele}` : `Die ${n} ${ARTEN[p.k].viele} dieser Lage`) : DEN(p)} mit ${qt(q)} statt ${qt(p.q)} nehmen.`,
        (q[0] * q[1]) / (p.q[0] * p.q[1]),
        'dicker'
      );
    };
    switch (m.k) {
      case 'biegung':
      case 'durchbiegung':
      case 'knickt': {
        const Q = (ARTEN[p.k].Q || []).filter(q => q[0] * q[1] > p.q[0] * p.q[1]);
        staerker(m.q || Q[Q.length - 1]);
        if (F.liegt(p) && Number.isFinite(m.t)) {
          // a post under the worst place – under every bar of the layer that suffers the same
          let l = L,
            n = 0;
          for (const q of schicht(L, p)) {
            const e = P.teile.get(q.i);
            if (!e || !e.L.some(x => x.k === m.k)) continue;
            const x = pfostenUnter(l, q, klemm(m.t, 0.05, len(sub(q.b, q.a)) - 0.05), o);
            if (x) {
              l = x;
              n++;
            }
          }
          if (n)
            gib(
              l,
              `${n > 1 ? n + ' Pfosten' : 'Einen Pfosten'} mit Fundament in die Mitte stellen: halbe Spannweite, ein Viertel der Biegung.`,
              2.2 * n,
              'pfosten'
            );
        }
        break;
      }
      case 'knapp':
      case 'schlank':
        staerker((ARTEN[p.k].Q || []).find(q => q[0] * q[1] > p.q[0] * p.q[1]));
        break;
      case 'brettbruch':
      case 'federt': {
        const D = (ARTEN[p.k].D || []).filter(x => x > p.q[1]),
          d = m.d || D[D.length - 1];
        if (d && F.istFlaeche(p))
          gib(
            dickereFlaeche(L, p.i, d),
            p.k === 'dach'
              ? `Die Sparren ${de(d, 0)} cm hoch statt ${de(p.q[1], 0)} cm nehmen.`
              : `${p.k === 'dielen' ? 'Dielen' : 'Eine Platte'} ${de(d, 1)} cm dick statt ${de(p.q[1], 1)} cm nehmen.`,
            m.d ? 1.2 : 1.6,
            'dicker'
          );
        for (const w of [m.enger, (m.enger || 0.6) * 0.8]) {
          const Z = w ? zwischen(L, p, w) : null;
          if (Z)
            gib(
              Z.L,
              `${Gross(zahl(Z.n, Z.k))} dazwischenlegen: kürzere Stützweite für ${p.k === 'dielen' ? 'die Dielen' : 'das Holz'}.`,
              0.9 * Z.n,
              'dazwischen'
            );
        }
        break;
      }
      case 'wackelt': {
        const B = streben(L, m.achse, o),
          satz = n =>
            `${Gross(zahl(n, 'strebe'))} zwischen Pfosten und Balken setzen: das macht den Bau in dieser Richtung steif.`;
        // the braces of one beam, then of all beams that way
        for (const b of B) gib(dazu(L, b.S), satz(b.S.length), 0.8 * b.S.length, 'strebe');
        if (B.length > 1) {
          const A = B.flatMap(b => b.S);
          gib(dazu(L, A), satz(A.length), 0.8 * A.length, 'strebe');
        }
        if (!B.length) {
          const r = riegel(L, m.achse);
          if (r)
            gib(
              r.L,
              `${Gross(zahl(r.n, 'balken'))} zwischen die Pfosten setzen, dazu ${zahl(r.s, 'strebe')}: das macht den Bau in dieser Richtung steif.`,
              0.9 * r.n + 0.6 * r.s,
              'strebe'
            );
        }
        // thicker posts
        const steht = e => F.istStab(e) && F.steht(e) && e.k !== 'strebe',
          po = p && steht(p) ? p : L.find(steht);
        for (const q of po ? (ARTEN[po.k].Q || []).filter(x => x[0] > po.q[0]).slice(0, 4) : []) {
          const G = L.filter(e => e.k === po.k && e.q[0] === po.q[0] && F.steht(e));
          gib(
            tausche(L, new Map(G.map(e => [e.i, mit(e, { q })]))),
            `${G.length > 2 ? 'Alle ' + G.length : G.length > 1 ? 'Beide' : 'Den'} Pfosten mit ${qt(q)} statt ${qt(po.q)} nehmen.`,
            1.1 * G.length + q[0] / po.q[0],
            'dicker'
          );
        }
        if (po && !B.length)
          gib(stuetze(L, po, m.achse, o), 'Eine schräge Stütze mit eigenem Fundament danebenstellen.', 3, 'stuetze');
        break;
      }
      case 'dreht':
        if (F.liegt(p)) {
          const K = P.kontakte.an.get(p.i),
            r = F.rahmen(p),
            t = K.length ? klemm(dot(sub(K[0].c, r.a), r.u), 0, r.L) : 0;
          gib(
            pfostenUnter(L, p, t > r.L / 2 ? 0.05 : r.L - 0.05, o),
            'Einen zweiten Pfosten mit Fundament unter das andere Ende stellen.',
            2.5,
            'pfosten'
          );
        } else if (F.steht(p))
          for (const a of ['x', 'y'])
            gib(stuetze(L, p, a, o), 'Eine schräge Stütze mit eigenem Fundament danebenstellen.', 3, 'stuetze');
        break;
      case 'luft': {
        // let down onto what lies below (at most a metre), or footings and posts under a bar's ends
        const b = F.aabb(F.kaesten(p)[0]);
        let z = null;
        for (const q of L) {
          if (q === p || !P.getragen.has(q.i)) continue;
          for (const k of F.kaesten(q)) {
            if (k.zu === 'g') continue;
            const c = F.aabb(k);
            if (c[1] < b[0] + 0.02 || c[0] > b[1] - 0.02 || c[3] < b[2] + 0.02 || c[2] > b[3] - 0.02) continue;
            if (c[5] <= b[4] + 0.05 && (z == null || c[5] > z)) z = c[5];
          }
        }
        if (z == null && !F.istFlaeche(p)) z = gz(F.kaesten(p)[0].c);
        const tiefer = z == null ? 9 : b[4] - z;
        if (tiefer < 1.05 && Math.abs(tiefer) > 0.001)
          gib(
            eins(schub([0, 0, -tiefer])),
            `${DEN(p)} ${de(Math.abs(tiefer) * 100, 0)} cm ${tiefer > 0 ? 'tiefer' : 'höher'} legen: dann liegt ${{ der: 'er', die: 'sie', das: 'es' }[ARTEN[p.k].der]} auf.`,
            0.6,
            'tiefer'
          );
        if (F.istStab(p) && F.liegt(p)) {
          const l = len(sub(p.b, p.a)),
            e = Math.min(0.1, l * 0.1),
            x = pfostenUnter(L, p, e, o);
          gib(x && pfostenUnter(x, p, l - e, o), 'Zwei Pfosten mit Fundamenten daruntersetzen.', 3.5, 'pfosten');
        }
        break;
      }
      case 'erdreich': {
        const unten = p.a[2] > p.b[2] ? 'b' : 'a',
          g = gz(p[unten]),
          r = F.rahmen(p),
          // the foot 6 cm over the ground, along the bar
          k = (g + 0.06 - p[unten][2]) / Math.abs(r.u[2]),
          f = add(p[unten], mul(r.u, unten === 'a' ? k : -k)),
          gross = P.teile.get(p.i).L.some(x => x.k === 'boden') ? 50 : 40;
        gib(
          dazu(eins({ [unten]: f }), [GRUND(f[0], f[1], g, [gross, gross])]),
          `Ein Fundament mit Stützenfuß unter ${DEN(p)[0].toLowerCase() + DEN(p).slice(1)} setzen.`,
          1.5,
          'fundament'
        );
        break;
      }
      case 'boden':
      case 'hebt':
      case 'kippt':
        if (!p || p.k !== 'fundament') break;
        for (const q of ARTEN.fundament.Q.filter(x => x[0] * x[1] > p.q[0] * p.q[1])) {
          const G =
            m.k === 'boden' ? [p] : L.filter(e => e.k === 'fundament' && P.teile.get(e.i).L.some(x => x.k === m.k));
          gib(
            tausche(
              L,
              new Map(
                G.map(e => [e.i, mit(e, { q, v: 'punkt', a: [e.a[0], e.a[1], Math.min(e.a[2], gz(e.a) - 0.8)] })])
              )
            ),
            `${G.length > 1 ? G.length + ' Fundamente' : 'Das Fundament'} mit ${qt(q)} statt ${qt(p.q)} nehmen.`,
            1 + q[0] / 40 + 0.3 * G.length,
            'fundament'
          );
        }
        break;
      case 'frost':
      case 'platte':
        gib(
          eins({ v: 'punkt', a: [p.a[0], p.a[1], gz(p.a) - 0.8] }),
          'Das Fundament 80 cm tief gründen.',
          1,
          'fundament'
        );
        break;
      case 'seil': {
        const steg = p.k === 'haengesteg';
        if (m.q)
          gib(
            eins({ q: steg ? [p.q[0], m.q[1]] : m.q.slice() }),
            `${steg ? 'Tragseile' : 'Ein Seil'} von ${de((steg ? m.q[1] : m.q[0]) * 10, 0)} mm nehmen.`,
            1,
            'seil'
          );
        if (p.v === 'tau') gib(eins({ v: 'stahl', q: [1, 1] }), 'Ein Stahlseil von 10 mm nehmen.', 1.4, 'seil');
        if (p.s)
          gib(
            eins({ s: p.s * 1.5 }),
            `${de(p.s * 150, 0)} cm statt ${de(p.s * 100, 0)} cm durchhängen lassen.`,
            1.2,
            'seil'
          );
        break;
      }
      case 'straff':
      case 'schlaff': {
        const s = len(sub(p.b, p.a)) / 10;
        gib(eins({ s }), `Den Steg ${de(s * 100, 0)} cm durchhängen lassen.`, 0.5, 'seil');
        break;
      }
      case 'kopf':
        gib(eins({ v: 'vsg' }), 'Verbundsicherheitsglas (VSG) nehmen.', 0.5, 'glas');
        break;
      case 'glasweite': {
        const Z = zwischen(L, p, 1.2);
        if (Z) gib(Z.L, `${Gross(zahl(Z.n, Z.k))} unter die Scheibe legen.`, Z.n, 'dazwischen');
        break;
      }
      case 'liegt': {
        // cut the deck to what is carried
        const r = F.rahmen(p),
          hb = p.q[0] / 200;
        let s0 = 1e9,
          s1 = -1e9;
        for (const e of P.kontakte.an.get(p.i)) {
          if (F.weg(e, p.i)[2] > -0.5) continue;
          const s = dot(sub(e.c, r.a), r.v),
            l = (Math.abs(dot(e.e1, r.v)) * e.a + Math.abs(dot(e.e2, r.v)) * e.b) / 2;
          s0 = Math.min(s0, s - l);
          s1 = Math.max(s1, s + l);
        }
        s0 = Math.max(s0 - 0.02, -hb);
        s1 = Math.min(s1 + 0.02, hb);
        if (s1 - s0 > hb * 0.8 && s1 - s0 < 2 * hb - 0.03)
          gib(
            eins(Object.assign({ q: [Math.round((s1 - s0) * 100), p.q[1]] }, schub(mul(r.v, (s0 + s1) / 2)))),
            `${DEN(p)} auf ${de(s1 - s0, 2)} m Breite kürzen: so weit reichen die Balken.`,
            0.8,
            'kuerzer'
          );
        break;
      }
      case 'steckt': {
        const e = P.kontakte.an.get(p.i).find(x => F.andere(x, p.i) === m.mit);
        if (!e) break;
        const n = mul(F.weg(e, p.i), -e.tief);
        gib(
          eins(schub(n)),
          `${DEN(p)} ${de(e.tief * 100, 0)} cm ${Math.abs(n[2]) > 0.7 * len(n) ? (n[2] > 0 ? 'höher' : 'tiefer') : 'zur Seite'} setzen.`,
          0.5,
          'schieben'
        );
        break;
      }
      default:
    }
    return out;
  }
  // which finding first: what is the cause of others comes before its consequences
  const RANG = [
    'luft',
    'steckt',
    'erdreich',
    'frost',
    'platte',
    'liegt',
    'kopf',
    'glasweite',
    'dreht',
    'seil',
    'straff',
    'schlaff',
    'wackelt',
    'brettbruch',
    'federt',
    'biegung',
    'durchbiegung',
    'knickt',
    'boden',
    'kippt',
    'hebt',
    'schlank',
    'knapp',
  ];
  function befunde(P) {
    const A = P.gesamt.filter(g => !g.recht);
    for (const e of P.teile.values()) A.push(...e.L);
    return A.filter(m => RANG.includes(m.k)).sort((a, b) => b.stufe - a.stufe || RANG.indexOf(a.k) - RANG.indexOf(b.k));
  }
  const TWIN = ['fundament', 'pfosten', 'rund', 'balken', 'seil', 'strebe', 'dielen', 'brett', 'platte'];
  // what is plainly missing, before anything is made thicker: a post on an empty footing under a timber, a footing under a post that ends
  // in the air, and – most things built are the same on both sides – the part that stands opposite and has no fellow here
  function fehlende(L, P, o) {
    const out = [],
      v = F.v,
      gibt = (k, N, text, preis) => out.push({ L: dazu(L, [N]), text, art: k, preis }),
      auf = i => (P.kontakte.an.get(i) || []).some(e => F.weg(e, i)[2] > 0.5),
      unter = i => (P.kontakte.an.get(i) || []).some(e => F.weg(e, i)[2] < -0.5);
    for (const f of L) {
      if (f.k !== 'fundament' || auf(f.i)) continue;
      const [x, y, z] = f.b;
      let zo = null;
      for (const b of L) {
        if (!F.istStab(b) || !F.liegt(b) || b.k === 'strebe') continue;
        const r = F.rahmen(b),
          d = v.sub([x, y, r.a[2]], r.a),
          t = v.dot(d, r.u);
        if (t < -0.02 || t > r.L + 0.02 || Math.abs(v.dot(d, r.v)) > b.q[0] / 200 + 0.03) continue;
        const u = r.a[2] + r.u[2] * t - (b.q[1] / 200) * Math.abs(r.w[2]);
        if (u > z + 0.2 && u < z + 6 && (zo == null || u < zo)) zo = u;
      }
      const n = L.find(p => p.k === 'pfosten') || { q: [10, 10] };
      if (zo != null)
        gibt(
          'pfosten',
          { k: 'pfosten', a: [x, y, z], b: [x, y, zo], q: n.q.slice() },
          'Auf das leere Fundament wieder einen Pfosten stellen.',
          1
        );
    }
    for (const p of L) {
      if (!(p.k === 'pfosten' || p.k === 'rund') || F.liegt(p) || P.kontakte.boden.has(p.i) || unter(p.i)) continue;
      const u = p.a[2] < p.b[2] ? p.a : p.b,
        g = o.boden ? o.boden(u[0], u[1]) : 0,
        n = L.find(q => q.k === 'fundament');
      if (u[2] > g + 0.02 && u[2] < g + 0.45)
        gibt(
          'fundament',
          {
            k: 'fundament',
            a: [u[0], u[1], Math.max(g - 0.8, u[2] - 1.2)],
            b: u.slice(),
            q: n ? n.q.slice() : [40, 40],
          },
          `Unter ${{ der: 'den', das: 'das' }[ARTEN[p.k].der]} ${ARTEN[p.k].name}, der in der Luft endet, ein Fundament setzen.`.replace(
            'das Rundholz, der',
            'das Rundholz, das'
          ),
          1
        );
    }
    // (the middle: of the footings, else of what stands)
    const S0 = L.filter(p => p.k === 'fundament'),
      St = S0.length > 1 ? S0 : L.filter(p => F.istStab(p) && F.steht(p));
    if (St.length > 1) {
      const m = [0, 1].map(ax => Math.min(...St.map(p => p.a[ax])) + Math.max(...St.map(p => p.a[ax]))),
        nah = (a, b) => v.len(v.sub(a, b)) < 0.06,
        bild = (p, sx, sy) => {
          const sp = q => [sx ? v.mm(m[0] - q[0]) : q[0], sy ? v.mm(m[1] - q[1]) : q[1], q[2]];
          return Object.assign({}, p, { a: sp(p.a), b: sp(p.b), r: p.r ? (sx !== sy ? -p.r : p.r) : 0 });
        },
        gleich = (p, q) => p.k === q.k && ((nah(p.a, q.a) && nah(p.b, q.b)) || (nah(p.a, q.b) && nah(p.b, q.a))),
        // (one end the same: this very part, only longer or shorter)
        dort = (p, q) => p.k === q.k && [p.a, p.b].some(a => nah(a, q.a) || nah(a, q.b)),
        T = [];
      for (const p of L) {
        if (!TWIN.includes(p.k)) continue;
        for (const [sx, sy] of [
          [1, 0],
          [0, 1],
        ]) {
          const t = bild(p, sx, sy);
          if (L.some(q => dort(q, t)) || T.some(e => gleich(e.t, t))) continue;
          // how many of its other mirror images are there (or are the part itself): three – it is plainly the one that is missing
          const n = [
            [1, 0],
            [0, 1],
            [1, 1],
          ].filter(([x, y]) => {
            const u = bild(t, x, y);
            return gleich(u, t) || L.some(q => gleich(q, u));
          }).length;
          if (n > 1) T.push({ t, w: (3 - n) * 1e6 + TWIN.indexOf(p.k) * 1e4 - p.q[0] * p.q[1] });
        }
      }
      // (then what carries first, thicker timbers before thinner ones)
      T.sort((a, b) => a.w - b.w);
      for (const { t } of T.slice(0, 6)) gibt(t.k, t, `${Gross(zahl(1, t.k))} wie gegenüber einsetzen.`, 1.5);
    }
    return out;
  }
  function vorschlag(L, o = {}, P0) {
    const P = P0 || S.pruefe(L, o),
      s0 = schaden(P),
      min = o.min || 1;
    let n = 0;
    if (P.stufe > 1) {
      let best = null;
      for (const k of fehlende(L, P, o).slice(0, 8)) {
        const Q = S.pruefe(k.L, o),
          s = schaden(Q) + k.preis * 0.1;
        if (s < s0 - 0.25 && (!best || s < best.s))
          best = Object.assign(k, { P: Q, s, weg: false, i: 0, fuer: null, wert: s0 - s });
        if (best && best.P.stufe === 0) break;
      }
      if (best) return best;
    }
    for (const m of befunde(P)) {
      if (m.stufe < min || n > (o.versuche || 26)) break;
      const K = kandidaten(L, P, m, o)
        .sort((a, b) => a.preis - b.preis)
        .slice(0, 7);
      let best = null;
      for (const k of K) {
        n++;
        const Q = S.pruefe(k.L, o),
          s = schaden(Q),
          da = m.i && Q.teile.has(m.i) && !m.achse ? Q.teile.get(m.i).L : Q.gesamt,
          weg = !da.some(x => x.k === m.k && x.stufe >= m.stufe && (!m.achse || x.achse === m.achse)),
          e = Object.assign({}, k, { P: Q, weg, i: m.i || 0, fuer: m, wert: s0 - s - k.preis * 0.6 });
        // it must make things better as a whole: a yellow note must not cost a red one
        if (s > s0 - 0.25) continue;
        // the first that solves it is the smallest change (K is sorted by it); else the one that helps most
        if (weg) {
          best = e;
          break;
        }
        if (!best || e.wert > best.wert) best = e;
      }
      if (best) return best;
    }
    return null;
  }
  function repariere(L0, o = {}) {
    let L = L0,
      P = S.pruefe(L, o);
    const schritte = [],
      vorher = P.stufe;
    for (let k = 0; k < (o.max || 14); k++) {
      const v = vorschlag(L, o, P);
      if (!v) break;
      L = v.L;
      P = v.P;
      schritte.push(v.text);
    }
    return { L, schritte, vorher, nachher: P.stufe, P };
  }
  return {
    vorschlag,
    repariere,
    dicker,
    dickereFlaeche,
    hebe,
    schicht,
    streben,
    riegel,
    pfostenUnter,
    zwischen,
    schaden,
    dazu,
    tausche,
    mit,
    GRUND,
  };
})();
if (typeof window !== 'undefined') window.GBFREIHILF = GBFREIHILF;
