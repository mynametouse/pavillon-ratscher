// ===================== planer: the doors of a house, put where they really are (TUERENREIN, pure) =====================
// Where one goes in, and out into the garden, nobody sees from above: the 3D house guesses it (bau/bau_wand_plan.js). In step 3 whoever knows the house pulls the doors to their
// places. karte/tueren.js shows them on the photo, baeume/funde_rein.js keeps what was set in the packet: bestand[house].tueren = [{ x, y, art }]. A kind the list names is not guessed
// any more; { …, weg: true } says that there is none. Told as a whole: docs/planer/karte.md, „Türen“.
//   TUERENREIN.waende(house, closed = []) → its walls, counter-clockwise as BAUHAUS.rein has them: [{ i, a, b, l, d: along, n: outwards, zu: a neighbour stands against it }]
//   TUERENREIN.stelle(walls, [x, y], width) → { x, y, n, wand, t, fern } the place nearest to a point where a door that wide has room, null: nowhere
//   TUERENREIN.zeichen(house, walls, built, height) → the signs [{ x, y, n, breite, art, nr: which of house.tueren it is, −1: only guessed }]; built: BAUHAUS.netz(…).daten.tueren
//   TUERENREIN.dort(house, signs, i, { x, y, art }) → the list with sign i there (what is not given stays as it is; i −1: a door more)      .ohne(house, signs, i) → … with sign i gone
//   TUERENREIN.versuch(house, walls, signs, i, { x, y, art }, build, height) → { tueren: that list, s: the sign, just where the 3D house puts it } | null: it has no room there, or
//                       another door would have none any more                 build(house) → BAUHAUS.netz(…).daten.tueren
//   TUERENREIN.gemerkt(house, signs) → the list with the guesses besides, { …, geschaetzt: true }: the doors as the photo shows them. Whoever comes back to step 3 finds them guessed
//                       anew (baeume/funde_rein.js)
//   TUERENREIN.arten(house) → the kinds of doors such a building has
import { BAUHAUS } from '../bau/bau_haus.js';
import { BAULOOK } from '../bau/bau_look.js';
export const TUERENREIN = (() => {
  const { hypot, max, min, sin, cos, round, PI } = Math,
    ECKE = 0.22, // metres from a door's edge to the corner of the house, as the 3D house keeps them
    OBEN = 2.2, // a door that high above the ground leads nowhere
    NAHE = 1.6, // so far at most the 3D house moves one along its wall
    // the names of the 3D house → what the packet calls it (a side door of a house is built as its front door, one of a shed has boards)
    SORTE = { tuer: ['haustuer', 'neben'], terrasse: ['terrasse'], bretter: ['neben'], tor: ['tor'] },
    r2 = v => round(v * 100) / 100 + 0,
    sorte = t => ({ tuer: 'haustuer', bretter: 'neben' })[t.art] || t.art || 'haustuer';
  const arten = d =>
    ({ garage: ['tor', 'neben'], scheune: ['tor', 'neben'], schuppen: ['neben'], technik: ['neben'], gewerbe: ['haustuer', 'tor', 'neben'] })[BAULOOK.art(d)] || ['terrasse', 'haustuer', 'neben']; // prettier-ignore

  function waende(d, zu = []) {
    const P = BAUHAUS.rein(d.grundriss);
    return P.map((a, i) => {
      const b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
        r = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      return { i, a, b, l, d: r, n: [r[1], -r[0]], zu: zu.includes(i) };
    });
  }
  function stelle(W, p, breite, ecke = ECKE) {
    let s = null;
    for (const w of W) {
      const rand = breite / 2 + ecke;
      if (w.zu || w.l < 2 * rand) continue;
      const t = max(rand, min(w.l - rand, (p[0] - w.a[0]) * w.d[0] + (p[1] - w.a[1]) * w.d[1])),
        x = w.a[0] + w.d[0] * t,
        y = w.a[1] + w.d[1] * t,
        fern = hypot(p[0] - x, p[1] - y);
      if (!s || fern < s.fern) s = { x, y, n: w.n, wand: w.i, t, fern };
    }
    return s;
  }

  function zeichen(d, W, gebaut, hoehe = () => 0) {
    const gesetzt = (d.tueren || []).map((t, nr) => ({ ...t, art: sorte(t), nr })).filter(t => !t.weg);
    return gebaut.flatMap(b => {
      const S = SORTE[b.art],
        ort = b.an || [b.x, b.y]; // (x, y: where one arrives, on a slope the foot of its steps)
      if (!S || b.balkon || b.z - hoehe(b.x, b.y) > OBEN) return [];
      const n = [sin((b.az * PI) / 180), cos((b.az * PI) / 180)],
        Q = W.filter(w => w.n[0] * n[0] + w.n[1] * n[1] > 0.9).map(w => ({ ...w, zu: false })),
        s = stelle(Q, ort, 0, 0);
      if (!s) return [];
      const fern = t => hypot(t.x - s.x, t.y - s.y),
        [t] = gesetzt.filter(t => S.includes(t.art) && fern(t) < NAHE).sort((p, q) => fern(p) - fern(q));
      if (t) gesetzt.splice(gesetzt.indexOf(t), 1);
      return [{ x: r2(s.x), y: r2(s.y), n: s.n, breite: b.breite, art: t ? t.art : S[0], nr: t ? t.nr : -1 }];
    });
  }

  const als = ({ x, y, art }) => ({ x: r2(x), y: r2(y), art }),
    // what the list says besides sign i (one somebody has set, and the 3D house had no room for it, is forgotten)
    rest = (d, L, i) =>
      (d.tueren || []).filter((t, nr) => (t.weg || L.some(s => s.nr === nr)) && !(L[i] && L[i].nr === nr)),
    // the other guesses of its kind: they stay where they are, although the kind is named from now on
    andere = (L, i) => L.filter((q, k) => k !== i && L[i].nr < 0 && q.nr < 0 && q.art === L[i].art).map(als);
  function dort(d, L, i, neu = {}) {
    const s = L[i] || {},
      t = als({ ...s, ...neu }),
      // (only a block of flats has more than one front door)
      eine = t.art === 'haustuer' && s.art !== 'haustuer' && BAULOOK.art(d) === 'wohnhaus',
      Q = rest(d, L, i).filter(q => !(sorte(q) === t.art && (q.weg || eine)));
    return [...Q, ...(L[i] ? andere(L, i) : []), t];
  }
  function ohne(d, L, i) {
    const s = L[i],
      Q = [...rest(d, L, i), ...andere(L, i)];
    return Q.some(q => sorte(q) === s.art) ? Q : [...Q, { ...als(s), weg: true }];
  }
  const gemerkt = (d, L) => [...(d.tueren || []), ...L.filter(s => s.nr < 0).map(s => ({ ...als(s), geschaetzt: true }))].slice(0, 20); // prettier-ignore
  function versuch(d, W, L, i, neu, baue, hoehe) {
    const tueren = dort(d, L, i, neu),
      q = { ...d, tueren },
      M = zeichen(q, W, baue(q), hoehe),
      s = M.find(m => m.nr === tueren.length - 1);
    if (!s || !stelle(W, [s.x, s.y], 0, 0) || stelle(W, [s.x, s.y], 0, 0).fern > 0.05) return null; // (against a neighbour's wall)
    // the others are still there, a guess perhaps elsewhere
    const zahl = (Z, art) => Z.filter(m => m.art === art).length,
      B = L.filter((m, k) => k !== i && !(m.art === s.art && (m.nr < 0 || s.art === 'haustuer')));
    if (B.some(m => m.art !== s.art && zahl(M, m.art) < zahl(B, m.art))) return null;
    tueren[tueren.length - 1] = als({ ...s, art: tueren[tueren.length - 1].art });
    return { tueren, s };
  }
  return { arten, waende, stelle, zeichen, dort, ohne, gemerkt, versuch };
})();
