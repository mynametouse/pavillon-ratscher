// ===================== entwurf 4p: seventeen ground plans for an allotment (ENTPARZELLE, pure) =====================
//   ENTPARZELLE.THEMEN          { id of the template: what it is made of } (entwurf_schreber_beete.js, entwurf_schreber_wiese.js)
//   ENTPARZELLE.neben(E, Zi)    what a second room gets: what the theme had no room for, compost, fruit trees
//   ENTPARZELLE.baeume(Z, Zi)   the fruit trees of all rooms, where their shade does no harm
// Every theme lays vegetables (raum.kueche), together with berries and trees at least a third of the garden, and every one has a place to go to besides the terrace.
import { GBFORM } from '../gbau/gb_form.js';
import { ENTTEILE } from './entwurf_klein_teile.js';
import { ENTPARZELLEA } from './entwurf_schreber_beete.js';
import { ENTPARTEILE } from './entwurf_schreber_teile.js';
import { ENTPARZELLEB } from './entwurf_schreber_wiese.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTPARZELLE = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    T = ENTWORTE.T,
    { sonneSatz } = ENTTEILE,
    { SONNE, kasten, beet, reihen, rasen, werk, glashaus, teil, stapel, hauptweg } = ENTPARTEILE,
    THEMEN = { ...ENTPARZELLEA, ...ENTPARZELLEB };

  // ---------------- the rooms beside it ----------------
  const NEBEN = {
    werk: E => !E.Z.klein.werk && teil(1.9, 2.4, 0.05, (a, y0, c, y1) => werk(E, a, y0, c, y1), { breit: 1.7, stamm: 2, fern: 1 }), // prettier-ignore
    obst: E => teil(2.6, 9, 2, (a, y0, c, y1) => { rasen(E, E.z.weich(a, y0, c, y1, 1), { art: 'wiese', name: 'Obstwiese', grund: T('Ein kleiner Obstbaum im Gras, darunter blüht es im Mai.') }); E.baum.push({ x: (a + c) / 2, y: (y0 + y1) / 2, g: 2 }); }, { breit: 2.4, weg: 1, stamm: -0.5 }), // prettier-ignore
    // (its long side to the south, where the room is wide enough for that)
    glas: E => {
      const quer = E.w > 3.2 && Math.abs(E.z.himmel(90)[0]) > 0.64;
      return teil(quer ? 2.3 : 3.1, quer ? 2.6 : 3.4, 0.1, (a, y0, c, y1) => glashaus(E, (a + c) / 2, (y0 + y1) / 2, quer ? 2.9 : 2, quer ? 2 : 2.9), { breit: 2.4, stamm: 3, sonne: 6 }); // prettier-ignore
    },
    beete: E => teil(2.9, 6.6, 1.4, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { still: !!E.Z.raum.kueche, name: 'Gemüsebeete', grund: (n, h) => T('{n} Beete, je 1,20 m breit: So erreicht man von beiden Seiten die Mitte.', { n }) + sonneSatz(h) }), { breit: 2, sonne: SONNE }), // prettier-ignore
  };
  // (behind the last bed, beside the way: entwurf_schreber.js lege)
  const hof = E => werk(E, Math.max(0, E.xl - 3.1), E.d + 0.4, E.xl - 0.06, E.d + 2.35);
  function neben(E, Zi) {
    const { w, d, xw, xl, xr, V, hinten } = E,
      durch = E.durch && !hinten && !E.Z.klein.tor;
    let [von, bis] = [0.2, d];
    if (durch) {
      const f = hauptweg(E, [[xw, 0], [xw, d]]); // prettier-ignore
      E.Z.klein.tor = !!E.G;
      // (where it swings in from the terrace, or out to the gate, the beds keep clear of it)
      if (!E.alt)
        for (const [x, y] of GBFORM.kurve(f.dicht.map(p => p.slice()), false, 0.15).map(p => E.z.rein(E.L.R.lok(p[0], p[1])))) {
          if (x - E.b / 2 > xl - 0.03 || y < -0.5 || y > d + 0.5) continue;
          if (y < d / 2) von = Math.max(von, y + (Math.abs(x - xw) > 0.3 ? E.b / 2 : 0) + 0.1);
          else bis = Math.min(bis, y - (Math.abs(x - xw) > 0.3 ? E.b / 2 : 0) - 0.1);
        } // prettier-ignore
    }
    const wer = V.neben || (Zi.length > 1 ? ['obst', 'werk'] : durch || w * d > 45 ? ['beete', 'obst', 'werk'] : ['obst', 'werk']), // prettier-ignore
      teile = wer.map(n => NEBEN[n](E)).filter(Boolean);
    // (grass and yard meet without a border between: one walks across)
    const o = stapel(E, [0, durch ? xl : w], [von, bis], teile, 0.05);
    if (o.length && !durch && !hinten) zugang(E, o[0]);
    if (durch && w - xr > 1.1) beet(E, kasten(xr + 0.06, 0.3, w, d), 'bauern', { still: true });
  }

  // from the terrace to the first thing in a room beside it, where that does not touch it
  function zugang(E, { y0, y1 }) {
    const { Z, w, z } = E,
      { tb } = Z,
      b = 0.85,
      // the terrace, in the frame of this room
      T0 = [[tb.u0, tb.v0], [tb.u1, tb.v1]].map(z.rein), // prettier-ignore
      [a, c] = [Math.min(T0[0][0], T0[1][0]), Math.max(T0[0][0], T0[1][0])],
      [e, g] = [Math.min(T0[0][1], T0[1][1]), Math.max(T0[0][1], T0[1][1])];
    if (c > 0.3 && a < w - 0.3 && y0 - g < 0.35) return null; // (it lies right behind it)
    const q = { belag: Z.klein.neben || 'splitt', wart: 'neben', grund: T('Kompost, Tonnen und Gerät liegen neben der Laube: zwei Schritte von der Terrasse.') }, // prettier-ignore
      [l, r] = [Math.max(a, 0) + b / 2, Math.min(c, w) - b / 2];
    // (straight out of it, where it lies before the room)
    if (r >= l) return z.weg([[(l + r) / 2, g - 0.05], [(l + r) / 2, Math.min(y1, y0 + 0.1)]], b, 'Weg neben der Laube', q); // prettier-ignore
    const links = (a + c) / 2 < w / 2,
      x = links ? b / 2 : w - b / 2,
      y = clamp(y0 - b / 2 - 0.05, e + b / 2, g - b / 2);
    return z.weg([[links ? c - 0.05 : a + 0.05, y], [x, y], [x, Math.min(y1, y0 + 0.1)]], b, 'Weg neben der Laube', q); // prettier-ignore
  }

  // ---------------- the trees ----------------
  // fruit that stays small, two or three in all: near the spots the plan thought of, never where its shade falls on vegetables (it falls to the north), never in the middle of a lawn
  const OBST = ['quitte', 'zwetsche-jojo', 'mirabelle', 'sauerkirsche-jade'];
  function baeume(Z, Zi) {
    const { L, K, R, art, flaechen, o, klein, raum } = Z,
      V = THEMEN[K.id],
      arten = V.obst || OBST,
      soll = Math.max(1.5, o.abstand ? o.abstand(4, 'baum', arten[0]) : 2) + 0.06,
      da = (L.site.trees || []).map(t => R.lok(t[0], t[1])),
      zahl = clamp(Math.round(L.typ.garten / (Zi.some(e => e.wald) ? 65 : 105)) - da.length, da.length ? 0 : 1, 4),
      BEETE = [...flaechen.filter(f => f.P && (f.art === 'kueche' || (f.art === 'beet' && !/^(schatten|feucht|graeser|wild)$/.test(f.pflanzung)))).map(f => [GBFORM.kurve(f.P, true, 0.4), f.art === 'kueche' || f.pflanzung === 'gemuese' ? 1 : 0.6]), ...(klein.reihen || []).map(r => [r.P, 1])], // prettier-ignore
      WIESE = flaechen.filter(f => f.P && f.art === 'wiese').map(f => GBFORM.kurve(f.P, true, 0.4));
    for (let n = 0; n < zahl; n++) {
      const O = [];
      for (const E of Zi)
        for (let x = -0.2; x <= E.w + 0.2; x += 0.3)
          for (let y = 0.6; y <= E.d; y += 0.3) {
            const m = E.z.p(x, y),
              k = R.zelle(...m);
            if (k < 0 || !L.innen[k] || (art[k] && flaechen[art[k] - 1].art !== 'wiese')) continue;
            if (E.z.vomRand(x, y) < soll || L.dH[k] < 1.9 || L.krone[k]) continue;
            if (da.some(q => Math.hypot(q[0] - m[0], q[1] - m[1]) < 4.2)) continue;
            if (raum.feuer && Math.hypot(raum.feuer.m[0] - m[0], raum.feuer.m[1] - m[1]) < 3.4) continue; // (no crown above a fire)
            const p = R.welt(...m),
              nah = BEETE.reduce((a, [P, g]) => Math.max(a, g * clamp(Math.max(GBFORM.abstand(P, p[0], p[1]), GBFORM.abstand(P, p[0], p[1] + 1.5) - 0.3) + 1.7, 0, 1.7)), 0), // prettier-ignore
              // (rather at the edge of a meadow than in its middle)
              mitten = WIESE.reduce((a, P) => Math.max(a, clamp(GBFORM.abstand(P, p[0], p[1]) - 0.9, 0, 1.2)), 0),
              wunsch = E.baum.reduce(
                (a, q) => Math.max(a, (q.g || 1) * Math.exp(-Math.hypot(q.x - x, q.y - y) / 1.7)),
                0
              ),
              davor = E.sitze.some(s => x > s[0] - 0.3 && x < s[2] + 0.3 && y > s[1] - 1.8 && y < s[1]) ? 0.3 : 0;
            O.push({ m, wert: wunsch - nah * 0.5 - davor - mitten * 0.25 });
          }
      O.sort((a, b) => b.wert - a.wert);
      if (!O.length || (n > 0 && O[0].wert < -0.5)) break;
      const M = [];
      for (const q of O) {
        if (M.length > 9) break;
        if (!M.some(e => Math.hypot(e.m[0] - q.m[0], e.m[1] - q.m[1]) < 0.7)) M.push(q);
      }
      klein.baeume.push({ m: M[0].m, auch: M.slice(1).map(q => q.m), arten: [...arten.slice(n % arten.length), ...arten.slice(0, n % arten.length)], breit: 4.6, wozu: 'obst', streu: 0.3, grund: 'Ein kleiner Obstbaum, der sich allein befruchtet und mit der Leiter zu ernten ist.' }); // prettier-ignore
      da.push(M[0].m);
    }
  }
  return { THEMEN, neben, werk: hof, baeume };
})();
