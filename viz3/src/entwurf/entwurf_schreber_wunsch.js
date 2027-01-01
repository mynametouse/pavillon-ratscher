// ===================== entwurf 4w: what somebody asked for on an allotment (ENTPARWUNSCH, pure) =====================
// The seventeen ground plans (entwurf_schreber_plaene.js) are drawn first, each in its own way. What was asked for and is not among it gets its place now: sand and a tent for the children, a small
// pond, a bowl with a fire, a greenhouse. And what nobody has to ask for: vegetables, and a second seat.
//   ENTPARWUNSCH.erfuelle(Z, Zi)   Zi: the rooms of this garden (entwurf_schreber.js zimmer)
// Each looks for the best box in all rooms: on open ground, at the edge of a lawn, in a border, never on vegetables, a way or something that stands there.
import { ENTTEILE } from './entwurf_klein_teile.js';
import { ENTPARTEILE } from './entwurf_schreber_teile.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTPARWUNSCH = (() => {
  const T = ENTWORTE.T,
    Q = 0.25, // (metres from one place to the next)
    { feuerGeht, sonneSatz } = ENTTEILE,
    { SONNE, mittel, reihen, sitz, teich, glashaus, spielplatz, stanze, weiche, feuerSatz } = ENTPARTEILE,
    SITZE = ['ziel', 'feuer', 'baumplatz', 'hofbaum', 'haeuschen'],
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // what lies at a place of a room: null where nothing more may stand, 0 where nothing lies yet, else the area
  //   auf: beds may give way (suche)
  function lage(Z, auf) {
    const { L, R, art, flaechen, klein } = Z,
      steht = new Uint8Array(R.n),
      dazu = M => {
        for (let k = 0; k < R.n; k++) if (M[k]) steht[k] = 1;
      };
    for (const s of klein.sachen) if (!s.ueber) dazu(R.maske(s.P));
    for (const l of klein.linien) dazu(R.linie(l.L, l.b));
    if (!auf) for (const r of klein.reihen || []) dazu(R.maske(r.P));
    return (E, x, y) => {
      const k = R.zelle(...E.z.p(x, y));
      if (k < 0 || !L.innen[k] || L.bau[k] || steht[k] || E.staemme.some(s => Math.hypot(s[0] - x, s[1] - y) < 0.55)) return null; // prettier-ignore
      return art[k] ? flaechen[art[k] - 1] : 0;
    };
  }
  // ground that may be given to something else
  const offen = Z => f =>
    f === 0 ||
    f.art === 'rasen' ||
    f.art === 'wiese' ||
    (f.art === 'beet' && f !== Z.raum.kueche && f.pflanzung !== 'gemuese' && f.id !== 'parterre' && !f.mulde) ||
    (f.art === 'platz' && f === Z.raum.mitte && !f.fertig);
  // the best box b × t of all rooms. wert(E, K, [x, y]) → what the place is worth, null: not there
  //   auf: may beds give way? (only where more than enough of them is left: a wish is worth more than the seventh bed)
  function suche(Z, Zi, formen, wert, auf = false) {
    const was = lage(Z, auf),
      gemuese = Z.flaechen.reduce((s, f) => s + (f.art === 'kueche' || f.pflanzung === 'gemuese' ? f.m2 : 0), 0),
      frei = offen(Z),
      darf = f => frei(f) || (auf && ((f.art === 'kueche' && (Z.klein.reihen || []).length > 2) || (f.id === 'parterre' && f !== Z.raum.kueche && f.pflanzung !== 'gemuese'))); // prettier-ignore
    let best = null;
    for (const E of Zi) {
      const [n, m] = [Math.floor(E.w / Q + 0.01), Math.floor(E.d / Q + 0.01)],
        G = Array.from({ length: n * m }, (_, i) => {
          const f = was(E, ((i % n) + 0.5) * Q, (Math.floor(i / n) + 0.5) * Q);
          return f === null || !darf(f) ? null : f;
        });
      for (const [nr, [b, t]] of formen.entries()) {
        const [bn, tn] = [Math.ceil(b / Q - 0.01), Math.ceil(t / Q - 0.01)];
        for (let j = 0; j + tn <= m; j++)
          for (let i = 0; i + bn <= n; i++) {
            const F = new Map();
            let gut = true;
            for (let c = j; gut && c < j + tn; c++)
              for (let a = i; a < i + bn; a++) {
                const f = G[c * n + a];
                if (f === null) {
                  gut = false;
                  break;
                }
                F.set(f, (F.get(f) || 0) + 1);
              }
            if (!gut) continue;
            // (a fifth of the garden stays for vegetables)
            const nimmt = auf ? [...F].reduce((s, [f, z]) => s + (f && (f.art === 'kueche' || f.pflanzung === 'gemuese') ? z * Q * Q : 0), 0) : 0; // prettier-ignore
            if (nimmt && gemuese - nimmt < 0.19 * Z.L.typ.garten) continue;
            const K = [i * Q, j * Q, (i + bn) * Q, (j + tn) * Q],
              w = wert(E, K, [(K[0] + K[2]) / 2, (K[1] + K[3]) / 2]);
            if (w === null) continue;
            // (open ground first, then the edge of a lawn; of a bed the whole or a piece at its end, so that no sliver is left)
            let x = w - 0.5 * nr - (E === Zi[0] ? 0 : 0.3);
            for (const [f, z] of F) {
              const anteil = z / (bn * tn),
                rest = f ? 1 - (z * Q * Q) / Math.max(f.m2, 0.1) : 1;
              if (!f) x += 0.7 * anteil;
              else if (f.art === 'beet') x -= anteil * (rest < 0.12 || rest > 0.5 ? 0.1 : 0.7);
              else {
                const innen = (a, c) => a >= 0 && c >= 0 && a < n && c < m && G[c * n + a] === f,
                  [am, cm] = [i + (bn >> 1), j + (tn >> 1)],
                  seiten = [innen(am, j - 1), innen(am, j + tn), innen(i - 1, cm), innen(i + bn, cm)].filter(Boolean).length; // prettier-ignore
                x -= anteil * (0.3 * seiten + (rest < 0.45 ? 1 : 0));
              }
            }
            if (!best || x > best.x) best = { x, E, K, auf: [...F.keys()].filter(Boolean) };
          }
      }
    }
    if (!best && !auf) return suche(Z, Zi, formen, wert, true);
    if (best && auf) {
      weiche(best.E, best.K);
      // (nobody climbs over a clipped edge: what lies in such a bed now has flowers round it, and no box)
      for (const f of best.auf) if (f.id === 'parterre') f.id = 'beet-' + f.pflanzung;
    }
    return best;
  }
  // (metres from the terrace, in the frame of a room)
  const vonTerrasse = (Z, E, p) => {
    const m = E.z.p(...p),
      { tb } = Z;
    return Math.hypot(m[0] - clamp(m[0], tb.u0, tb.u1), m[1] - clamp(m[1], tb.v0, tb.v1));
  };

  // ---------------- what nobody has to ask for ----------------
  // vegetables in the largest free box of all rooms; where there is none, in a border or a meadow
  function beete(Z, Zi) {
    for (const auf of [false, true]) {
      const was = lage(Z);
      let best = null;
      for (const E of Zi) {
        const [n, m] = [Math.floor(E.w / Q), Math.floor(E.d / Q)],
          hoch = new Array(n).fill(0);
        for (let j = 0; j < m; j++) {
          for (let i = 0; i < n; i++) {
            const f = was(E, (i + 0.5) * Q, (j + 0.5) * Q);
            hoch[i] = f === 0 || (auf && f && ['beet', 'wiese', 'rasen'].includes(f.art)) ? hoch[i] + 1 : 0;
          }
          for (let i = 0; i < n; i++)
            for (let e = i, h = 99; e < n && hoch[e]; e++) {
              h = Math.min(h, hoch[e]);
              const [b, t] = [Math.min(6, (e - i + 1) * Q), Math.min(6, h * Q)];
              if (Math.min(b, t) < 1.2 || Math.max(b, t) < 2.2 || (best && b * t <= best.x)) continue;
              best = { E, x: b * t, K: [(e + 1) * Q - b, (j + 1) * Q - t, (e + 1) * Q, (j + 1) * Q] };
            }
        }
      }
      if (!best) continue;
      const { E, K } = best,
        f = reihen(E, ...K, { laengs: K[2] - K[0] < 2.2, kopf: 0, drueber: auf, name: 'Gemüsebeete', grund: (n, h) => T('{n} Beete, je 1,20 m breit: So erreicht man von beiden Seiten die Mitte.', { n }) + sonneSatz(h) }); // prettier-ignore
      if (auf) stanze(E, f);
      return;
    }
  }
  // a bench looking across the garden or back to the hut: on ground nobody wants, in a border or at the edge of a meadow, with a way or grass before it, and where the evening sun comes
  //   fern: nothing one walks on lies before it, so it gets a way of its own (entwurf_schreber.js anschluss)
  function bank(Z, Zi, fern = false) {
    const was = lage(Z),
      darf = offen(Z),
      gehen = f => !!f && ['weg', 'bestand', 'rasen', 'wiese', 'platz', 'terrasse', 'kueche'].includes(f.art);
    let best = null;
    for (const E of Zi)
      for (const nach of ['rechts', 'links', 'haus']) {
        const [b, t] = nach === 'haus' ? [1.9, 1.6] : [1.6, 1.9];
        for (let x = 0; x + b <= E.w + 0.01; x += Q)
          for (let y = 1.5; y + t <= E.d + 0.01; y += Q) {
            let [frei, gut] = [0, true];
            for (let i = 0.15; gut && i < b; i += 0.32)
              for (let j = 0.15; gut && j < t; j += 0.32) {
                const f = was(E, x + i, y + j);
                if (f === null || (f && f.art === 'platz') || !darf(f)) gut = false;
                else frei += f === 0 ? 1 : f.art === 'beet' ? 0.5 : 0.2;
              }
            if (!gut) continue;
            const vor = [0.3, 0.5, 0.7].map(s => nach === 'haus' ? [x + b * s, y - 0.25] : [nach === 'rechts' ? x + b + 0.25 : x - 0.25, y + t * s]), // prettier-ignore
              da = vor.filter(p => gehen(was(E, ...p))).length;
            if (!da && !fern) continue;
            const m = [x + b / 2, y + t / 2],
              wert = 0.25 * da + frei * 0.03 + 0.35 * Math.min(4, E.z.abend(...m)) + 0.12 * Math.min(8, y) - (E === Zi[0] ? 0 : 0.5); // prettier-ignore
            if (!best || wert > best.wert) best = { wert, E, nach, K: [x, y, x + b, y + t] };
          }
      }
    if (!best) return fern ? null : bank(Z, Zi, true);
    stanze(best.E, sitz(best.E, ...best.K, { nach: best.nach, belag: 'splitt', name: 'Bank im Grünen', kurz: 'Bank', grund: T('Ein zweiter Platz im Garten: hier sitzt man zwischen den Beeten und sieht, was wächst.') })); // prettier-ignore
  }

  // ---------------- what somebody asked for ----------------
  // sand and a tent where one sees the children from the table, the tent left out where there is less room
  function spiel(Z, Zi) {
    const nass = Z.raum.wasser,
      p = suche(
        Z,
        Zi,
        [
          [2.1, 3.7],
          [3.7, 2.1],
          [2, 2.2],
        ],
        (E, K, m) => {
          // prettier-ignore
          const d = vonTerrasse(Z, E, m);
          if (d > 14 || (nass && Math.hypot(...nass.m.map((v, i) => v - E.z.p(...m)[i])) < 3)) return null;
          // (in the sun of the morning, not where the grown-ups want to sit in the evening)
          return -0.16 * Math.max(0, d - 2) - 0.1 * E.z.abend(...m);
        }
      );
    if (!p) return;
    const { E, K, auf } = p;
    stanze(E, spielplatz(E, ...K, { imRasen: auf.length === 1 && auf[0].art === 'rasen', nah: Math.round(vonTerrasse(Z, E, [(K[0] + K[2]) / 2, (K[1] + K[3]) / 2])) })); // prettier-ignore
  }
  // a pond as flat as a bowl; with straight edges where the whole garden has them
  function wasser(Z, Zi, V) {
    const p = suche(
      Z,
      Zi,
      [
        [3.4, 2.6],
        [2.6, 3.4],
        [2.6, 2],
        [2, 2.6],
        [1.9, 1.5],
      ],
      (E, K, m) => {
        // prettier-ignore
        const h = E.z.sonne(...m);
        if (h < 3.5 || E.z.feld(E.L.krone, ...m) || E.z.feld(E.L.dH, ...m) < 1.6) return null;
        // (seen from the table, not behind the hut, and not beside the sand)
        const sand = Z.raum.spiel ? Math.hypot(...Z.raum.spiel.m.map((v, i) => v - E.z.p(...m)[i])) : 9;
        return 0.12 * Math.min(7, h) - 0.09 * Math.max(0, vonTerrasse(Z, E, m) - 3) - (E === Zi[0] ? 0 : 0.8) - 0.6 * Math.max(0, 4.5 - sand); // prettier-ignore
      }
    );
    if (!p) return;
    const { E, K } = p,
      eckig = !(V.weg || {}).weich && !V.feucht,
      luft = 0.1,
      f = teich(E, K[0] + luft, K[1] + luft, K[2] - luft, K[3] - luft, { eckig, name: eckig ? 'Wasserbecken' : 'Kleiner Teich', grund: m2 => T('{m2} m² Wasser, flach genug für Amseln und Igel: Bis acht erlauben die meisten Anlagen.', { m2 }) }); // prettier-ignore
    if (f) stanze(E, f).drin = true; // (drawn above the gravel or the bed it lies in)
  }
  // a bowl with a fire: where no seat of the plan was large enough for it (entwurf_schreber_teile.js sitz) it gets one of its own
  function feuer(Z, Zi) {
    const p = suche(Z, Zi, [[3.2, 3.2], [2.9, 2.9], [2.8, 2.4], [2.4, 2.8], [2.75, 2.25], [2.25, 2.75]], (E, K, m) => feuerGeht(E, ...m) && !E.z.feld(E.L.krone, ...m) ? 0.3 * Math.min(4, E.z.abend(...m)) + 0.05 * Math.min(8, vonTerrasse(Z, E, m)) : null); // prettier-ignore
    if (!p) return;
    const { E, K } = p,
      quer = K[2] - K[0] >= K[3] - K[1];
    stanze(E, sitz(E, ...K, { rund: K[2] - K[0] > 2.8 && quer, nach: quer ? 'haus' : (K[0] + K[2]) / 2 > E.xw ? 'links' : 'rechts', belag: 'splitt', moebel: 'feuer', raum: 'feuer', name: 'Feuerplatz', kurz: 'Feuer', grund: feuerSatz(E, [(K[0] + K[2]) / 2, (K[1] + K[3]) / 2]) })); // prettier-ignore
  }
  // a greenhouse of six square metres, beside the vegetables and not before the view from the terrace
  function glas(Z, Zi) {
    const da = Z.klein.sachen.find(s => s.typ === 'gewaechshaus'),
      merke = s => ((Z.klein.statt = Z.klein.statt || {}).haeuschen = s);
    if (da) return merke(da);
    // (its long side to the south, if there is room for it like that: first the boxes that lie so)
    const formen = E => (Math.abs(E.z.himmel(90)[0]) > 0.7 ? [[3.2, 2.3], [2.6, 2.3], [2.3, 3.2], [2.3, 2.6], [2.5, 2.25], [2.25, 2.5]] : [[2.3, 3.2], [2.3, 2.6], [3.2, 2.3], [2.6, 2.3], [2.25, 2.5], [2.5, 2.25]]), // prettier-ignore
      p = suche(Z, Zi, formen(Zi[0]), (E, K, m) => {
        const h = mittel(E.z.sonne, K),
          k = Z.raum.kueche,
          d = vonTerrasse(Z, E, m);
        if (h < 4 || d < 1.2 || E.z.feld(E.L.krone, ...m)) return null;
        // (beside the hut rather than before the view from the table)
        const vorn = E === Zi[0] ? 0.5 + (m[0] > E.ter[0] - 1 && m[0] < E.ter[1] + 1 ? Math.max(0, 6 - d) * 0.15 : 0) : 0; // prettier-ignore
        return 0.2 * Math.min(SONNE, h) - vorn - (k ? 0.04 * Math.hypot(...k.m.map((v, i) => v - E.z.p(...m)[i])) : 0); // prettier-ignore
      });
    if (!p) return;
    const { E, K } = p,
      [b, t] = [K[2] - K[0], K[3] - K[1]];
    merke(glashaus(E, (K[0] + K[2]) / 2, (K[1] + K[3]) / 2, b >= t ? Math.min(2.9, b - 0.25) : 2, b >= t ? 2 : Math.min(2.9, t - 0.25))); // prettier-ignore
    stanze(E, Z.flaechen[Z.flaechen.length - 1]);
  }
  function erfuelle(Z, Zi, V) {
    const { raum, W } = Z,
      F = W.fest || {};
    if (!raum.kueche) beete(Z, Zi);
    if (F.haus && W.haus === 'gewaechs') glas(Z, Zi);
    if ((F.spiel || W.kinder) && !raum.spiel) spiel(Z, Zi);
    if (F.wasser && !raum.wasser) wasser(Z, Zi, V);
    if (F.feuer && !raum.feuer) feuer(Z, Zi);
    if (!SITZE.some(k => raum[k])) bank(Z, Zi);
  }
  return { erfuelle };
})();
