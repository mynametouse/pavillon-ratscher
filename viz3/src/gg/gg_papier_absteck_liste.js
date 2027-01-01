// ===================== planer: the pegs on the phone – the list, packed into an address (GGABSTECKLISTE, pure) =====================
// The sheets of the folder (gg_papier_absteck.js) get wet and dirty outside, and nobody finds his line again. So the same pegs are to be had on the phone, to tick off: a code on the paper holds
// all of them behind the # of an address. No server sees what is in it, nobody has to sign in, and once the page is open it needs no net (viz3/planer/abstecken.js reads it).
// A garden of 1,000 m² has some 140 pegs: 1,100 bytes, a code of six centimetres. It carries places, not lengths: from them the phone can work out the lengths anew when the house turns out to
// be a hand longer than in the plan (.gemessen).
//   GGABSTECKLISTE.packe(D, A, nur) → bytes   D: the garden as plain data (GGPAPIER.lies), A: its pegs (GGABSTECKREIN.plan), nur: only these things (a Set)
//   GGABSTECKLISTE.lies(bytes) → the list, null when it is none: { garten, entwurf, tag: 'JJJJ-MM-TT', schraeg, haus: [{ name, nb, P }], grenze: [], ecken: [{ b, x, y, was, wo, hilf, q }],
//                               paare: [{ i, j, d }], teile: [{ id, name, Z: [thing] }], n }      a thing as GGABSTECKREIN.plan has it, without its shape
//   GGABSTECKLISTE.masse(T, soll)             the lengths of every peg into the list, from its corners as they are planned or measured (soll: gemessen())
//   GGABSTECKLISTE.gemessen(T, { 'A–B': 10.42 }) → [[x, y] of every corner]   where the corners stand when these distances are right
//   GGABSTECKLISTE.wort(bytes, code) → letters for the address, code: such as a printed code holds best      .bytes(letters) → bytes | null
//   GGABSTECKLISTE.code(address, letters) → { n, d }   the code as an svg path of n × n fields, null when there is too much in it for paper
//   GGABSTECKLISTE.mappe(D, A, address) → { link, codes: [{ name, svg, n, mm }] }   for the folder: the list to open on this computer, and one code or a few to print
//   GGABSTECKLISTE.worte(z) → { art, rest }   what one has to know about a thing's pegs besides their places, as html
import qrcode from 'qrcode-generator';
export const GGABSTECKLISTE = (() => {
  const { round, hypot, abs, max } = Math,
    r2 = v => round(v * 100) / 100,
    TEIL = ['erde', 'fest', 'teich', 'bau', 'gehoelz', 'stauden', 'saat'],
    TEILE = { erde: 'Boden formen', fest: 'Wege, Plätze und Mauern', teich: 'Teich', bau: 'Bauten, Zäune, Hochbeete', gehoelz: 'Bäume, Sträucher und Hecken', stauden: 'Beete', saat: 'Rasen und Wiese' }, // prettier-ignore
    FORM = ['umriss', 'linie', 'kreis', 'kasten', 'baum', 'rundum'],
    WO = ['Ost', 'Nordost', 'Nord', 'Nordwest', 'West', 'Südwest', 'Süd', 'Südost'],
    BUCH = 'abcdefghijklmnopqrstuvwxyz',
    buch = i => (i >= 26 ? BUCH[Math.floor(i / 26) - 1] : '') + BUCH[i % 26],
    weit = (p, q) => hypot(p[0] - q[0], p[1] - q[1]);

  // ---------------- in words ----------------
  const de = (v, n = 2) => v.toFixed(n).replace('.', ','),
    und = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || ''),
    cm = v => (v >= 0.995 ? de(v).replace(/,?0+$/, '') + '\u00a0m' : round(v * 100) + '\u00a0cm'),
    qm = v => (v >= 9.95 ? String(round(v)) : de(round(v * 10) / 10, 1).replace(/,0$/, '')) + '\u00a0m²',
    kreis = n => `<i class="nr">${n}</i>`,
    AM = { Haus: 'am Haus', Grenze: 'an der Grenze', Hecke: 'an der Hecke', Mauer: 'an der Mauer', Zaun: 'am Zaun', Weg: 'am Weg', Terrasse: 'an der Terrasse', Hof: 'am Hof', Stellplatz: 'am Stellplatz', Nachbarhaus: 'am Nachbarhaus', Garage: 'an der Garage', Carport: 'am Carport', Schuppen: 'am Schuppen', Stall: 'am Stall', Scheune: 'an der Scheune', Werkstatt: 'an der Werkstatt', Laube: 'an der Laube', Bungalow: 'am Bungalow' }; // prettier-ignore
  // what the edge of a thing lies against: „am Haus, am Weg und an 3, 14“
  function an(z) {
    const alt = [
        ...new Set(
          z.an
            .filter(w => !w.nr)
            .map(w => AM[w.name] || (/^[A-ZÄÖÜ][a-zäöüß]+haus$/.test(w.name) ? 'am ' + w.name : 'am Gebäude'))
        ),
      ],
      nr = [...new Set(z.an.filter(w => w.nr).map(w => w.nr))].sort((a, b) => a - b).map(kreis);
    return und([...alt, ...(nr.length ? ['an ' + nr.join('')] : [])]);
  }
  function worte(z) {
    if (z.form === 'rundum') return { art: `wie ${kreis(z.um.nr)}, ringsum ${cm(z.um.rand)} größer` };
    if (z.form === 'baum') return { art: '' };
    if (z.form === 'kreis') return { art: `Mitte, dann mit der Schnur ${cm(z.r)} rundherum` };
    if (z.form === 'kasten') return { art: z.probe ? `vier Ecken, Diagonale ${cm(z.probe)} zur Probe` : `lange Kante ${cm(z.b)}, ${cm(z.tief)} tief` }; // prettier-ignore
    if (z.form === 'linie') return { art: z.L.length ? `Mittellinie, ${cm(z.b)} breit` : `liegt auf ${kreis((z.an[0] || {}).nr || '')}` }; // prettier-ignore
    if (!z.L.length) return { art: `ohne Pflock, liegt ${an(z)}` };
    return { art: z.m2 ? qm(z.m2) : '', rest: z.an.length ? `sonst ${an(z)}` : '' };
  }

  // ---------------- bits ----------------
  // Numbers in groups of k bits, one more bit says whether another group follows: small ones stay small. 140 pegs take 1,100 bytes that way, as text it would be five times as much
  const ABC = ' abcdefghijklmnopqrstuvwxyzäöüßABCDEFGHIJKLMNOPQRSTUVWXYZ,.-‚‘'; // (letters of 6 bits; anything else follows the 63rd)
  function schreiber() {
    const B = [],
      S = [];
    let n = 0;
    const bits = (v, k) => {
        for (let i = k - 1; i >= 0; i--) {
          if (!(n & 7)) B.push(0);
          if (Math.floor(v / 2 ** i) % 2) B[B.length - 1] |= 128 >> (n & 7);
          n++;
        }
      },
      u = (v, k = 6) => {
        v = max(0, round(v));
        for (; v >= 2 ** k; v = Math.floor(v / 2 ** k)) (bits(v % 2 ** k, k), bits(1, 1));
        bits(v, k);
        bits(0, 1);
      },
      s = (v, k) => ((v = round(v)), u(v < 0 ? -2 * v - 1 : 2 * v, k)),
      t = w => {
        const L = [...String(w)].slice(0, 80);
        u(L.length, 5);
        for (const c of L) ((i) => (i < 0 ? (bits(63, 6), u(c.codePointAt(0), 7)) : bits(i, 6)))(ABC.indexOf(c)); // prettier-ignore
      },
      // a word that comes again is only named
      w = q => {
        const i = S.indexOf(q);
        u(i + 1, 4);
        if (i < 0) (S.push(q), t(q));
      };
    return { B, bits, u, s, t, w };
  }
  function leser(B) {
    let n = 0;
    const S = [],
      bits = k => {
        let v = 0;
        for (; k > 0; k--, n++) {
          if (n >> 3 >= B.length) throw new Error('kurz');
          v = v * 2 + ((B[n >> 3] >> (7 - (n & 7))) & 1);
        }
        return v;
      },
      u = (k = 6) => {
        for (let v = 0, f = 1, i = 0; i < 12; i++, f *= 2 ** k) {
          v += bits(k) * f;
          if (!bits(1)) return v;
        }
        throw new Error('zahl');
      },
      s = k => ((v) => (v % 2 ? -(v + 1) / 2 : v / 2))(u(k)), // prettier-ignore
      // (a count nobody means)
      n1 = (m, k) => ((v) => { if (v > m) throw new Error('viel'); return v; })(u(k)), // prettier-ignore
      t = () => Array.from({ length: n1(80, 5) }, () => ((i) => (i === 63 ? String.fromCodePoint(n1(0x10ffff, 7)) : ABC[i] || ''))(bits(6))).join(''), // prettier-ignore
      w = () => {
        const k = n1(S.length, 4);
        if (!k) S.push(t());
        return S[k ? k - 1 : S.length - 1];
      };
    return { bits, u, s, t, w, n: n1 };
  }
  const tage = d => round((Date.parse(d + 'T12:00Z') - Date.UTC(2020, 0, 1, 12)) / 864e5) || 0,
    KIND = { nr: 0, wie: 1, wand: 2, nah: 3, ohne: 4 };
  // points as steps in centimetres, each from the one before
  function packe(D, A, nur) {
    const W = schreiber(),
      E = A.ecken,
      linie = P => (W.u(P.length, 3), P.forEach(q => p(q[0], q[1])));
    let x = 0,
      y = 0;
    const p = (px, py) => {
      const [X, Y] = [round(px * 100), round(py * 100)];
      (W.s(X - x, 10), W.s(Y - y, 10));
      [x, y] = [X, Y];
    };
    W.bits(1, 4);
    W.bits(A.schraeg ? 1 : 0, 1);
    W.t(D.name || 'Garten');
    W.t(D.titel || D.entwurf || '');
    W.u(tage(D.tag), 12);
    const H = D.haus.filter(h => !h.weg && !h.nachbar);
    W.u(H.length, 3);
    for (const h of H) (W.w(h.name || 'Haus'), linie(h.P));
    linie(D.grenze);
    W.u(E.length, 4);
    for (const e of E) {
      p(e.x, e.y);
      W.bits(e.hilf ? 1 : 0, 1);
      if (e.hilf) W.u(e.q, 3);
      else (W.w(e.was), W.bits(max(0, WO.indexOf(e.wo)), 3));
    }
    W.u(A.paare.length, 3);
    for (const q of A.paare) (W.u(q.i, 3), W.u(q.j, 3));
    // how much longer a tape is than the way through the air
    const mehr = (e, f, l) => A.schraeg && W.s((l - r2(weit([e.x, e.y], [f.x, f.y]))) * 100, 5);
    for (const e of E) if (e.hilf) (mehr(e, E[A.paare[e.q].i], e.a), mehr(e, E[A.paare[e.q].j], e.b2));
    for (const q of A.paare) mehr(E[q.i], E[q.j], q.d);
    const wo = new Map(), // pegs by their names
      namen = new Map(), // … and what the numbers mean
      T = nur ? A.teile.map(t => ({ ...t, Z: t.Z.filter(z => nur.has(z)) })).filter(t => t.Z.length) : A.teile;
    let nr = 0;
    W.u(T.length, 3);
    for (const t of T) {
      W.bits(TEIL.indexOf(t.id), 3);
      W.u(t.Z.length, 5);
      for (const z of t.Z) {
        const q0 = (z.L.find(e => !e.wie) || {}).q,
          // (nearly always: every peg from the same two corners, and none of them special)
          glatt = z.L.every(e => !(e.wie && wo.has(e.id)) && !e.wand && e.von && e.q >= 0 && e.q === q0 && e.von[0][0] === E[A.paare[e.q].i].b); // prettier-ignore
        W.s(z.nr - nr, 2);
        nr = z.nr;
        if (namen.get(nr) !== z.name) (W.bits(1, 1), W.w(z.name), namen.set(nr, z.name));
        else W.bits(0, 1);
        W.bits(FORM.indexOf(z.form), 3);
        W.bits(z.zu ? 1 : 0, 1);
        W.bits(glatt ? 1 : 0, 1);
        if (z.form === 'rundum') (W.u(z.um.nr, 4), W.u(z.um.rand * 10, 3));
        if (z.form === 'kreis') W.u(z.r * 100, 8);
        if (z.form === 'linie') W.u((z.b || 0) * 100, 7);
        if (z.form === 'baum') W.u(((z.d && z.d.w) || 0) * 2, 4);
        if (z.form === 'kasten') (W.u((z.probe || 0) * 100, 10), z.probe || (W.u(z.b * 100, 9), W.u(z.tief * 100, 8)));
        if (z.form === 'umriss') W.u(z.m2 * 10, 7);
        if (/^(umriss|linie)$/.test(z.form)) {
          const N = [...new Map(z.an.map(w => [w.nr || w.name, w])).values()];
          W.u(N.length, 2);
          for (const w of N) (W.bits(w.nr ? 1 : 0, 1), w.nr ? W.u(w.nr, 4) : W.w(w.name));
        }
        if (z.form === 'umriss') {
          // the free stretches between other things
          W.u(z.zuege.length, 2);
          let v = 0;
          for (const [a, b] of z.zuege) (W.u(max(0, a - v), 2), W.u(b - a, 2), (v = a));
        }
        W.u(z.L.length, 3);
        if (glatt && z.L.length) W.u(q0, 2);
        for (const e of z.L) {
          // (one that stands already – unless that was a step this code does not hold)
          const kind = e.wie ? (wo.has(e.id) ? 'wie' : 'ohne') : e.wand ? 'wand' : !e.von ? 'ohne' : !(e.q >= 0) || /\d/.test(e.von[0][0] + e.von[1][0]) || e.von[0][0] !== E[A.paare[e.q].i].b ? 'nah' : 'nr'; // prettier-ignore
          if (!glatt) (W.bits(KIND[kind], 3), kind === 'nr' && W.u(e.q, 2));
          if (kind === 'wie') {
            W.u(wo.get(e.id), 6);
            continue;
          }
          p(e.x, e.y);
          W.bits(e.ecke ? 1 : 0, 1);
          wo.set(e.id, wo.size);
          if (kind === 'wand')
            (W.u(E.findIndex(f => f.b === e.wand.b), 3), W.u(e.wand.l * 100, 10), W.u(e.wand.vor * 100, 6)); // prettier-ignore
          else if (kind === 'nah')
            for (const [b, l] of e.von) ((k) => (W.u(k + 1, 3), k < 0 && W.t(b), W.u(l * 100, 10)))(E.findIndex(f => f.b === b)); // prettier-ignore
          else if (kind === 'nr') (mehr(e, E[A.paare[e.q].i], e.a), mehr(e, E[A.paare[e.q].j], e.b));
        }
      }
    }
    return Uint8Array.from(W.B);
  }
  function lies(B) {
    try {
      const R = leser(B);
      let x = 0,
        y = 0;
      const p = () => [(x += R.s(10)) / 100, (y += R.s(10)) / 100],
        linie = () => Array.from({ length: R.n(400, 3) }, p);
      if (R.bits(4) !== 1) return null;
      const T = { schraeg: !!R.bits(1), garten: R.t(), entwurf: R.t(), tag: new Date(Date.UTC(2020, 0, 1, 12) + R.n(60000, 12) * 864e5).toISOString().slice(0, 10) }; // prettier-ignore
      T.haus = Array.from({ length: R.n(200, 3) }, () => ({ name: R.w(), P: linie() }));
      T.grenze = linie();
      T.ecken = Array.from({ length: R.n(60, 4) }, (_, i) => {
        const [x, y] = p(),
          e = { b: String.fromCharCode(65 + i), x, y };
        return R.bits(1) ? { ...e, was: 'Hilfspflock', wo: '', hilf: true, q: R.u(3) } : { ...e, was: R.w(), wo: WO[R.bits(3)] }; // prettier-ignore
      });
      const n = T.ecken.length;
      T.paare = Array.from({ length: R.n(80, 3) }, () => ({ i: R.n(n - 1, 3), j: R.n(n - 1, 3) }));
      const m = T.paare.length,
        mehr = () => (T.schraeg ? R.s(5) / 100 : 0);
      if (T.ecken.some(e => e.hilf && e.q >= m)) return null;
      for (const e of T.ecken) if (e.hilf) ((e.ma = mehr()), (e.mb = mehr()));
      for (const q of T.paare) q.md = mehr();
      const alle = [],
        zahl = new Map(),
        namen = new Map();
      let nr = 0;
      T.teile = Array.from({ length: R.n(TEIL.length, 3) }, () => {
        const id = TEIL[R.bits(3)];
        if (!id) throw new Error('teil');
        return { id, name: TEILE[id], Z: Array.from({ length: R.n(3000, 5) }, ding) };
      });
      function ding() {
        nr += R.s(2);
        if (R.bits(1)) namen.set(nr, R.w());
        const z = { nr, name: namen.get(nr) || '', an: [], form: FORM[R.bits(3)], zu: !!R.bits(1) },
          glatt = R.bits(1);
        if (!z.form || nr < 0) throw new Error('form');
        if (z.form === 'rundum') z.um = { nr: R.u(4), rand: R.u(3) / 10 };
        if (z.form === 'kreis') z.r = R.u(8) / 100;
        if (z.form === 'linie') z.b = R.u(7) / 100;
        if (z.form === 'baum') z.breit = R.u(4) / 2;
        if (z.form === 'kasten') {
          z.probe = R.u(10) / 100;
          if (!z.probe) ((z.b = R.u(9) / 100), (z.tief = R.u(8) / 100));
        }
        if (z.form === 'umriss') z.m2 = R.u(7) / 10;
        if (/^(umriss|linie)$/.test(z.form)) z.an = Array.from({ length: R.n(200, 2) }, () => (R.bits(1) ? { nr: R.u(4) } : { name: R.w() })); // prettier-ignore
        if (z.form === 'umriss') {
          let v = 0;
          z.zuege = Array.from({ length: R.n(200, 2) }, () => ((a) => [(v = a), a + R.u(2)])(v + R.u(2))); // prettier-ignore
        }
        const l = R.n(2000, 3),
          q0 = glatt && l ? R.n(m - 1, 2) : 0;
        z.L = Array.from({ length: l }, () => {
          const k = glatt ? KIND.nr : R.bits(3),
            q = glatt ? q0 : k === KIND.nr ? R.n(m - 1, 2) : -1;
          if (k === KIND.wie) return { wie: true, von: R.n(alle.length - 1, 6) };
          const [x, y] = p(),
            e = { x, y, nr: z.nr, n: zahl.get(nr) || 0 };
          if (R.bits(1)) e.ecke = true;
          alle.push(e);
          zahl.set(nr, e.n + 1);
          if (k === KIND.wand) e.wand = { b: T.ecken[R.n(n - 1, 3)].b, l: R.u(10) / 100, vor: R.u(6) / 100 };
          else if (k === KIND.nah)
            e.nah = [0, 1].map(() => ((c) => [c ? T.ecken[c - 1].b : R.t(), R.u(10) / 100])(R.n(n, 3))); // prettier-ignore
          else if (k === KIND.nr) ((e.q = q), (e.ma = mehr()), (e.mb = mehr()));
          return e;
        });
        return z;
      }
      for (const e of alle) e.id = e.nr + (zahl.get(e.nr) > 1 ? buch(e.n) : '');
      for (const t of T.teile) for (const z of t.Z) z.L = z.L.map(e => (e.wie ? ((w) => ({ wie: true, id: w.id, x: w.x, y: w.y, ...(w.ecke ? { ecke: true } : null) }))(alle[e.von]) : e)); // prettier-ignore
      T.n = alle.length;
      return masse(T);
    } catch {
      return null;
    }
  }

  // ---------------- lengths ----------------
  function masse(T, soll) {
    const E = T.ecken.map((e, i) => (soll && soll[i]) || [e.x, e.y]),
      l = (k, p, m) => r2(max(0, r2(weit(E[k], p)) + (m || 0)));
    for (const e of T.ecken) if (e.hilf) ((e.a = l(T.paare[e.q].i, [e.x, e.y], e.ma)), (e.b2 = l(T.paare[e.q].j, [e.x, e.y], e.mb)), (e.von = [[T.ecken[T.paare[e.q].i].b, e.a], [T.ecken[T.paare[e.q].j].b, e.b2]])); // prettier-ignore
    for (const q of T.paare) q.d = l(q.i, E[q.j], q.md);
    for (const t of T.teile)
      for (const z of t.Z)
        for (const e of z.L) {
          if (e.nah) e.von = e.nah;
          else if (e.q !== undefined) e.von = [[T.ecken[T.paare[e.q].i].b, l(T.paare[e.q].i, [e.x, e.y], e.ma)], [T.ecken[T.paare[e.q].j].b, l(T.paare[e.q].j, [e.x, e.y], e.mb)]]; // prettier-ignore
        }
    return T;
  }
  // the house is not quite as in the plan: its corners move as little as they can until the distances are those one measured
  function gemessen(T, M) {
    const E = T.ecken.map(e => [e.x, e.y]),
      Z = T.paare.map(q => [q.i, q.j, M[T.ecken[q.i].b + '–' + T.ecken[q.j].b], q.md || 0]).filter(q => q[2] > 0 && !T.ecken[q[0]].hilf && !T.ecken[q[1]].hilf); // prettier-ignore
    if (!Z.length) return null;
    // (what was not measured counts as planned, with less weight)
    const L = [...Z.map(q => [...q, 1]), ...T.paare.filter(q => !T.ecken[q.i].hilf && !T.ecken[q.j].hilf && !Z.some(z => z[0] === q.i && z[1] === q.j)).map(q => [q.i, q.j, weit(E[q.i], E[q.j]), 0, 0.15])]; // prettier-ignore
    for (let n = 0; n < 400; n++)
      for (const [i, j, d, m, g] of L) {
        const c = weit(E[i], E[j]) || 1e-6,
          k = ((c - (d - m)) / c / 2) * g * 0.8,
          [dx, dy] = [(E[j][0] - E[i][0]) * k, (E[j][1] - E[i][1]) * k];
        E[i] = [E[i][0] + dx, E[i][1] + dy];
        E[j] = [E[j][0] - dx, E[j][1] - dy];
      }
    return E;
  }

  // ---------------- letters ----------------
  // 41 signs that a printed code packs closely and an address leaves as they are: two bytes are three of them. (In messages the usual 64, which no program takes for bold print)
  const Z41 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-.',
    MAX = 9000;
  function wort(B, code) {
    if (!code)
      return (
        'L' +
        btoa(String.fromCharCode(...B))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '')
      );
    let s = 'Q';
    for (let i = 0; i < B.length; i += 2) {
      const ein = i + 1 >= B.length,
        v = ein ? B[i] : B[i] * 256 + B[i + 1];
      s += Z41[v % 41] + Z41[Math.floor(v / 41) % 41] + (ein ? '' : Z41[Math.floor(v / 1681)]);
    }
    return s;
  }
  function bytes(w) {
    if (typeof w !== 'string' || w.length < 8 || w.length > MAX) return null;
    if (w[0] === 'L') {
      if (!/^L[A-Za-z0-9_-]+$/.test(w)) return null;
      try {
        return Uint8Array.from(atob(w.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      } catch {
        return null;
      }
    }
    if (w[0] !== 'Q' || (w.length - 1) % 3 === 1) return null;
    const B = [];
    for (let i = 1; i < w.length; i += 3) {
      const v = [0, 1, 2].map(k => (i + k < w.length ? Z41.indexOf(w[i + k]) : 0));
      if (v.some(k => k < 0)) return null;
      const q = v[0] + v[1] * 41 + v[2] * 1681;
      if (i + 2 < w.length) {
        if (q > 65535) return null;
        B.push(q >> 8, q & 255);
      } else B.push(q & 255);
    }
    return Uint8Array.from(B);
  }
  function code(adresse, w) {
    try {
      const q = qrcode(0, 'L');
      q.addData(adresse + '#', 'Byte');
      q.addData(w, 'Alphanumeric');
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let l = 0;
          while (x + l < n && q.isDark(y, x + l)) l++;
          if (l) d += `M${x} ${y}h${l}v1h-${l}z`;
          x += l;
        }
      return { n, d };
    } catch {
      return null;
    }
  }
  // A camera wants three and a half of its points to every field, tilted and in poor light too. A hand's length above the paper these are half a millimetre: so large the fields are printed. One code
  // of up to 129 fields has its place beside the first words; what takes more goes into several of up to 117, three beside each other
  const FELD = 0.5,
    PLATZ = [[129, 28, 1468], [117, 25, 1276]], // [fields, version, bytes it holds with the least repair]
    passt = (adresse, w, [, v, b]) => (v > 26 ? 37 : 35) + 8 * (adresse.length + 1) + Math.ceil(5.5 * w.length) <= 8 * b,
    bild = c => `<svg viewBox="-3 -3 ${c.n + 6} ${c.n + 6}" shape-rendering="crispEdges" role="img" aria-label="Code für die Kamera"><path fill="#23241f" d="${c.d}"/></svg>`; // prettier-ignore
  // 13, 14, 15, 32 → „13 bis 15, 32“
  const nummern = N =>
    [...new Set(N)]
      .sort((a, b) => a - b)
      .reduce((L, n) => (L.length && L[L.length - 1][1] === n - 1 ? (L[L.length - 1][1] = n) : L.push([n, n]), L), [])
      .map(([a, b]) => (a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a} bis ${b}`))
      .join(', ');
  function mappe(D, A, adresse) {
    const mach = (w, name) => ((c) => c && { name, svg: bild(c), n: c.n, mm: max(45, (c.n + 6) * FELD) })(code(adresse, w)), // prettier-ignore
      link = adresse + '#' + wort(packe(D, A)),
      ganz = wort(packe(D, A), true);
    if (passt(adresse, ganz, PLATZ[0])) return { link, codes: [mach(ganz, '')].filter(Boolean) };
    // what has one number stays together; a code holds as much as it can, but rather ends where a step of the work ends
    const G = [],
      codes = [];
    for (const t of A.teile)
      for (const z of t.Z) {
        const v = G[G.length - 1];
        if (v && v.t === t && v.Z[0].nr === z.nr) v.Z.push(z);
        else G.push({ t, Z: [z] });
      }
    const stueck = (i, k) => wort(packe(D, A, new Set(G.slice(i, k).flatMap(g => g.Z))), true),
      n = (i, k) => G.slice(i, k).reduce((s, g) => s + g.Z.reduce((s, z) => s + 1 + z.L.length, 0), 0);
    for (let i = 0; i < G.length;) {
      let k = i,
        w = '';
      for (let zu = G.length + 1; zu - k > 1;) {
        const m = (k + zu) >> 1,
          q = stueck(i, m);
        if (passt(adresse, q, PLATZ[1])) [k, w] = [m, q];
        else zu = m;
      }
      if (k < G.length && k > i) {
        let e = k;
        while (e > i && G[e - 1].t === G[k].t) e--;
        if (e > i && n(i, e) > n(i, k) * 0.7) w = stueck(i, (k = e));
      }
      // (three hundred trees of one kind: on the computer, not on paper)
      if (w)
        codes.push(mach(w, [...new Set(G.slice(i, k).map(g => g.t))].map(t => ((M) => t.name + (M.length === G.filter(g => g.t === t).length ? '' : ', Nr. ' + nummern(M.map(g => g.Z[0].nr))))(G.slice(i, k).filter(g => g.t === t))).join('\n'))); // prettier-ignore
      i = max(k, i + 1);
    }
    return { link, codes: codes.filter(Boolean) };
  }
  return { packe, mappe, bild, lies, masse, gemessen, wort, bytes, code, worte, an, und, de, cm, TEILE, abs };
})();
if (typeof window !== 'undefined') window.GGABSTECKLISTE = GGABSTECKLISTE;
