// ===================== planer, map: a small house in a colony of allotments is a hut (SCHREBERHAUS, pure) =====================
// The maps call it a house, a dwelling or a building for trade, and most of them say nothing of its height. Once it is known to stand in a colony (schreber_anlage.js), it is called what it is and is as
// high as one builds them: eaves one can stand at, a low roof. The true roofs that come when the garden opens (daten/frisch.js) go through the same door.
//   SCHREBERHAUS.huette(house) → the same house as a hut, `funktion` 'laube' or, where it is tiny, 'schuppen'; what is larger than 100 m² comes back as it is
//   SCHREBERHAUS.hoehe(outline) → { traufe, first } of a hut with a gable nobody has measured
//   SCHREBERHAUS.dach(hut, { flach, laengs, quer, leer } | null) → the same hut with the roof the photo shows (daten/dachlicht.js): half of them are flat, and every second gable has its ridge
//       along the shorter side. How often that is right: docs/planer/schreber.md
import { GBFORM } from '../../gbau/gb_form.js';
import { PASSEND } from '../daten/passend.js';
export const SCHREBERHAUS = (() => {
  const { min, max, round } = Math,
    GROSS = 100, // m²: what is larger is the club’s house, or somebody lives there
    LAUBE = 8, // m²: what is smaller is a shed for tools
    STEHT = 2.05, // m: a wall one can stand at
    FLACH = 2.5, // m: as high as most huts with a flat roof are
    STEIL = 0.9, // rise per metre: a hut with a steeper roof is a tree that was measured
    KAHL = 0.4, // as sure as that of a flat roof is it one
    r2 = v => round(v * 100) / 100,
    breite = P => PASSEND.kasten(P).breite,
    hoehe = (P, weit = breite(P)) => ({ traufe: 2.2, first: r2(2.2 + 0.2 * min(weit, 6)) });
  function huette(h) {
    const P = h.grundriss,
      flach = h.dach === 'flach',
      { traufe: t, first: f } = h;
    if (GBFORM.inhalt(P) > GROSS) return h;
    const { funktionGeschaetzt, geschosse, ...o } = h; // eslint-disable-line no-unused-vars
    o.funktion = GBFORM.inhalt(P) < LAUBE ? 'schuppen' : 'laube';
    // nobody has measured it, or what was measured is a tree above it
    if (h.hoeheGeschaetzt || !(t > 0) || (!flach && f - t > max(0.8, (STEIL * breite(P)) / 2))) {
      delete o.flaechen;
      Object.assign(o, flach ? { traufe: FLACH, first: FLACH } : hoehe(P));
      return { ...o, dach: flach || h.dach === 'pult' ? h.dach : 'sattel', dachGeschaetzt: true, hoeheGeschaetzt: true }; // prettier-ignore
    }
    const d = STEHT - t;
    if (d <= 0) return o;
    if (h.flaechen) o.flaechen = h.flaechen.map(E => E.map(p => [p[0], p[1], r2(p[2] + d)]));
    return { ...o, traufe: STEHT, first: r2(f + d) };
  }
  function dach(h, q) {
    if (!q) return h;
    const o = { ...h, dachGeschaetzt: true },
      { az, breite: b } = PASSEND.kasten(h.grundriss);
    delete o.flaechen;
    if (q.flach > KAHL * (1 - q.leer)) return { ...o, dach: 'flach', traufe: FLACH, first: FLACH };
    return q.quer > q.laengs
      ? { ...o, dach: 'sattel', az: (az + 90) % 180, ...hoehe(h.grundriss, GBFORM.inhalt(h.grundriss) / b) }
      : { ...o, dach: 'sattel', az, ...hoehe(h.grundriss, b) };
  }
  return { huette, hoehe, dach };
})();
