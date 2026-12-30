// ===================== V65: the trolley is loaded and unloaded by hand – which steps show it, what lies where when (FLADEN, pure) =====================
// Falko, 25.12.2026, 0:17: „… es muss mit richtigen Werkzeugprozessen und so weiter von einer Prozessstelle zur nächsten kommen“, 26.12.: „… jegliche Zwischenschritte“. Between the pile at the mill
// and the trolley, between the trolley and a machine the wood changed its place in a cut. Now somebody carries it: the blanks off the pile, one by one, his brother lays the thin strips between
// them; at every machine the first board from the trolley onto the table and the last one back. With twenty blanks one sees two at their own pace and the others in a time lapse – the step says how
// much faster. (What a board costs is reckoned elsewhere: these steps have no minutes of their own, fert/fert_ablauf.js knows them in „Rohlinge sägen“ and in every step's grips.)
//   FLADEN.dazu(A, zeiten, weg)  the story with these steps put in (after FBLOCK.fahrten, before FSCHUTZ.dazu; weg(place): metres from the trolley to where he works): s.laden = { art: 'stapel' | 'holt' | 'bringt', n: boards in all, zu: their state,
//                               ort: at which place, bei: id of the step whose board it is }
//   FLADEN.takt(n, d)           the time table of the pile: { L: [[from, to, first board, how many] …], ab: when the time lapse begins, mal: how much faster } in seconds
//   FLADEN.weg(R, a, b, r)     the shortest way on foot between furniture (R: [[x0, x1, y0, y1, h] …], higher than 15 cm counts), as wide as r on both sides, in a narrow gap sideways → [[x, y] …] or null
//   FLADEN.lage(T, t)           → { k: which carry, u: 0 … 1 through it, liegt: boards on the trolley, weg: boards taken off the pile, i: the board in his hands, schnell }
export const FLADEN = (() => {
  const { min, max, round, ceil, abs, hypot } = Math,
    GEHT = 1.6, // metres a second, with a board before him
    GRIFFE = 1.45, // … and so long he takes it up and lays it down
    ECHT = 1.5, // seconds one board takes him: grip, turn, lay down
    ZWEI = 2, // so many one sees at that pace
    RAFF = 0.74, // … then so long is a carry one sees, and it stands for several boards
    WORT = [
      '',
      '',
      'doppelt',
      'dreimal',
      'viermal',
      'fünfmal',
      'sechsmal',
      'siebenmal',
      'achtmal',
      'neunmal',
      'zehnmal',
    ];
  function takt(n) {
    const L = [],
      e = min(ZWEI, n);
    let t = 0;
    for (let i = 0; i < e; i++) L.push([t, (t += ECHT), i, 1]);
    const ab = t,
      rest = n - e,
      gaenge = max(0, min(6, ceil(rest / 2)));
    let i = e;
    for (let g = 0; g < gaenge; g++) {
      const k = round(((g + 1) * rest) / gaenge) - round((g * rest) / gaenge);
      L.push([t, (t += RAFF), i, k]);
      i += k;
    }
    return { L, ab, d: t, mal: gaenge ? round((rest * ECHT) / (gaenge * RAFF)) : 1 };
  }
  function lage(T, t) {
    const { L } = T;
    let k = 0;
    while (k < L.length - 1 && t >= L[k][1]) k++;
    const [a, b, i, m] = L[k],
      u = min(1, max(0, (t - a) / (b - a))),
      // (taken at a third of it, laid down shortly before its end)
      hat = u > 0.26 && u < 0.86;
    return { k, u, i, hat, liegt: u >= 0.86 ? i + m : i, weg: u > 0.26 ? i + m : i, schnell: k >= ZWEI };
  }
  // One board lies on the table of these steps as they begin, as they end: the film's own (not where all of them run in rows under the drum), and scenes of one board
  const EINS = {
      an: s => (s.szene ? /^(nachschleifen|feingang|pruefen|leisten|oelregal|fraestisch|fraeskante|hobel|feile)$/.test(s.szene) : /^(trommel-o|fein-o|saeumen|schweizer|fase|rille|g120|k\d+)$/.test(s.id)), // prettier-ignore
      ab: s => (s.szene ? /^(nachschleifen|feingang|fraestisch|fraeskante|hobel|feile)$/.test(s.szene) : /^(trommel-u|fein-u|saeumen|schweizer|fase|rille|g120|k\d+|fertig)$/.test(s.id)), // prettier-ignore
    },
    NAME = (s, f) => (f.zu === 'roh' ? 'Stück' : 'Brett');
  // ---- on foot with a board in his hands: the corners of what stands about are the turning points (Dijkstra over the few that can see each other) ----
  const frei = (R, p, q) =>
    !R.some(k => {
      let u = 0,
        v = 1;
      for (const i of [0, 1]) {
        const d = q[i] - p[i],
          lo = k[i * 2],
          hi = k[i * 2 + 1];
        if (abs(d) < 1e-9) {
          if (p[i] <= lo || p[i] >= hi) return false;
          continue;
        }
        u = max(u, min((lo - p[i]) / d, (hi - p[i]) / d));
        v = min(v, max((lo - p[i]) / d, (hi - p[i]) / d));
      }
      return u < v - 1e-9;
    });
  const lang = P => P.reduce((n, p, i) => (i ? n + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
  function weg(R, a, b, r = 0.24) {
    const L = hypot(b[0] - a[0], b[1] - a[1]),
      nah = ([x, y], q) => hypot(max(q[0] - x, x - q[1], 0), max(q[2] - y, y - q[3], 0));
    let best = null;
    // (as wide as he likes it; if that is a long way round, narrower)
    for (const e of [r, r * 0.7, r * 0.45]) {
      const K = [];
      for (const q of R) {
        if (q[4] < 0.15) continue;
        // where he stands at a table he stands close to it: there it is no wider than that
        const w = min(e, nah(a, q) - 0.004, nah(b, q) - 0.004);
        if (w > -0.003) K.push([q[0] - w, q[1] + w, q[2] - w, q[3] + w]);
      }
      const N = [a, b],
        m = 0.002;
      for (const k of K) for (const p of [[k[0] - m, k[2] - m], [k[1] + m, k[2] - m], [k[0] - m, k[3] + m], [k[1] + m, k[3] + m]]) if (hypot(p[0] - a[0], p[1] - a[1]) + hypot(p[0] - b[0], p[1] - b[1]) < 2.5 * L + 6 && !K.some(q => p[0] > q[0] && p[0] < q[1] && p[1] > q[2] && p[1] < q[3])) N.push(p); // prettier-ignore
      const D = N.map(() => Infinity),
        V = N.map(() => -1),
        fertig = N.map(() => false);
      D[0] = 0;
      for (;;) {
        let i = -1;
        for (let j = 0; j < N.length; j++) if (!fertig[j] && D[j] < Infinity && (i < 0 || D[j] < D[i])) i = j;
        if (i < 0 || i === 1) break;
        fertig[i] = true;
        for (let j = 1; j < N.length; j++) {
          const d = D[i] + hypot(N[j][0] - N[i][0], N[j][1] - N[i][1]);
          if (!fertig[j] && d < D[j] - 1e-9 && frei(K, N[i], N[j])) [D[j], V[j]] = [d, i];
        }
      }
      if (D[1] === Infinity) continue;
      const P = [];
      for (let i = 1; i >= 0; i = V[i]) P.unshift(N[i]);
      if (!best || lang(P) < 0.7 * lang(best) - 0.2) best = P;
      if (lang(best) < 1.6 * L + 0.5) break;
    }
    return best;
  }
  // weit(place, which way): how far it is from the trolley to where he works, metres
  function dazu(A, zeiten, weit = () => 1.2) {
    const dauer = (ort, art) => round(10 * (GRIFFE + min(2.3, max(0.6, weit(ort, art) / GEHT)))) / 10;
    const S = A.schritte,
      halt = A.halt === undefined ? null : S.findLast(s => Math.abs(s.t0 + s.d - A.halt) < 1e-6),
      R = [];
    let nr = 0;
    const einzeln = (art, s, f, ort) => {
      const eins = /^(platten|leim)$/.test(ort) ? '' : NAME(s, f);
      return { kap: s.kap, id: 'laden-' + ++nr, d: dauer(ort, art), min: 0, text: art === 'holt' ? `Das erste ${eins} vom Wagen` : `Das letzte ${eins} zurück auf den Wagen`, tun: art === 'holt' ? (s.serie ? `Die übrigen ${f.n - 1} folgen dicht dahinter.` : `Alle ${f.n} gehen hier einzeln durch. Zu sehen ist eines.`) : f.zu === 'oel' ? 'Geölte Bretter stehen auf der Kante, so kommt Luft an beide Seiten.' : 'Dann rollt alles zusammen zum nächsten Platz.', hand: true, laden: { art, n: f.n, zu: f.zu, ort, bei: s.id }, ort: s.ort }; // prettier-ignore
    };
    for (const [i, s] of S.entries()) {
      // off the trolley: before the first step that has the board on its table (the tarpaulin comes off before that)
      const v = S.slice(0, i).findLast(q => q.id !== 'plane' && !q.schutzt),
        n = S[i + 1];
      if (v && v.fahrt && v.fahrt.was === 'bretter' && v.fahrt.n && v.fahrt.b === s.ort && v !== halt && EINS.an(s)) R.push(einzeln('holt', s, v.fahrt, s.ort)); // prettier-ignore
      R.push(s);
      // … and back onto it, as the next trip takes it along
      if (n && n.fahrt && n.fahrt.was === 'bretter' && n.fahrt.a === s.ort && EINS.ab(s)) R.push(einzeln('bringt', s, n.fahrt, s.ort)); // prettier-ignore
      const f = S[i + 1] && S[i + 1].fahrt;
      if (s.id === 'stapel' && f && f.was === 'bretter' && f.n) {
        const T = takt(f.n),
          was = f.zu === 'scheibe' ? 'Scheiben' : 'Rohlinge';
        // (one looked at the pile for six seconds: now it is seen going)
        s.d = min(s.d, 4.2);
        R.push({ kap: s.kap, id: 'laden-' + ++nr, d: round(10 * (T.d + 0.2)) / 10, min: 0, text: `Die ${was} auf den Rollwagen`, tun: `Einer trägt, einer legt dünne Leisten dazwischen, damit Luft daran kommt.${T.mal > 1 ? ` Ab ${was === 'Scheiben' ? 'der' : 'dem'} dritten ${WORT[T.mal] || T.mal + '-mal'} so schnell.` : ''}`, hand: true, laden: { art: 'stapel', n: f.n, zu: f.zu, ort: 'saege' }, ort: s.ort }); // prettier-ignore
      }
    }
    A.schritte = R;
    if (zeiten) {
      zeiten(A, A.fraese);
      if (halt) A.halt = halt.t0 + halt.d;
    }
    return A;
  }
  return { dazu, takt, lage, weg, lang, ECHT, ZWEI, GEHT };
})();
if (typeof window !== 'undefined') window.FLADEN = FLADEN;
