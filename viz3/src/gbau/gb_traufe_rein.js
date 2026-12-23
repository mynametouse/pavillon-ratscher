// ===================== natur-sinn: what the snow slides onto (GBTRAUFE, pure) =====================
// Falko, 23.12.2026: „prüfe auch, was physisch Sinn macht“. Sheet metal and glass let the snow go in one piece as soon as it thaws a little – right down in front
// of the eave. Harmless on the lawn, not on a door, a bench or a way. Said in the adviser's form [{ id, lvl: 'hint', k: 'dachlawine', text, grund }], once a
// building and only where something is there.
//   GBTRAUFE.pruefe(items)    items [{ id, typ, x, y, az, B: as built, name, P: its outline in site metres, art: 'sitz' | 'weg' | null }]
// Settled snow: 200 kg a cubic metre (gb_last.js WICHTE). From 18° on and as far as 1.3 m before the eave: a rule of thumb, assumed.
import { GBKAT } from './gb_katalog.js';
import { GBREGELN } from './gb_regeln.js';
export const GBTRAUFE = (() => {
  const GLATT = { blech: 'Blech', well: 'Wellblech', glas: 'Glas' },
    AB = 18,
    WEIT = 1.3,
    HOCH = 0.3;
  // the eaves the snow leaves by, in the building's frame: [x0, x1, y0, y1] of the strip before each, and which side it is
  function streifen(typ, o, F) {
    const [x0, x1, y0, y1] = F.roof,
      vorn = [x0, x1, y1, y1 + WEIT, 'vorn'],
      hinten = [x0, x1, y0 - WEIT, y0, 'hinten'];
    if (o.dach === 'sattel')
      return o.first === 'giebel'
        ? [
            [x0 - WEIT, x0, y0, y1, 'links'],
            [x1, x1 + WEIT, y0, y1, 'rechts'],
          ]
        : [vorn, hinten];
    // a mono-pitch roof falls to the back, a room at a house to the front
    return o.dach === 'pult' ? [GBKAT.typ(typ).anbau === 'raum' ? vorn : hinten] : [];
  }
  // is something of the outline P in the strip?
  function drin(it, s, P) {
    const Z = GBREGELN.corners(it, s.slice(0, 4)),
      m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
    if (P.some(p => GBREGELN.inP(p, Z)) || GBREGELN.inP(m, Z)) return true;
    const L = Math.max(s[1] - s[0], s[3] - s[2]),
      laengs = s[1] - s[0] > s[3] - s[2];
    for (let t = 0.2; t < L; t += 0.3) {
      const q = laengs ? [s[0] + t, (s[2] + s[3]) / 2] : [(s[0] + s[1]) / 2, s[2] + t];
      if (GBREGELN.inP(GBREGELN.corners(it, [q[0], q[0], q[1], q[1]])[0], P)) return true;
    }
    return false;
  }
  // what helps: a snow guard on metal, on glass nothing does; a ridge turned round puts the door under the gable
  const rat = (o, tuer) =>
    (o.deck === 'glas' ? 'Auf Glas hält ihn nichts' : 'Ein Schneefang hält ihn oben') +
    (tuer
      ? o.dach === 'sattel'
        ? (o.deck === 'glas' ? '. Wird' : ', oder man') +
          (o.deck === 'glas'
            ? ' der First gedreht, liegt die Tür unter dem Giebel.'
            : ' dreht den First, dann liegt die Tür unter dem Giebel.')
        : '. Nach starkem Schneefall erst das Dach frei machen, dann hinausgehen.'
      : o.deck === 'glas'
        ? ' – dort lieber 1,5 m frei lassen.'
        : '.');
  function pruefe(items) {
    const out = [];
    for (const it of items) {
      const B = it.B,
        o = B && B.o,
        F = B && B.foot;
      if (!o || !F || !F.roof || !GLATT[o.deck] || !(o.neig >= AB) || !B.facts || !B.facts.geschlossen) continue;
      const S = streifen(it.typ, o, F);
      let was = null;
      for (const s of S) {
        // its own door on that side (one steps out of it right under the eave)
        const T = (B.doors || []).some(
          d => s[4] === 'vorn' && !d.durch && Math.abs(d.y - F.hy) < 0.35 && d.x > s[0] && d.x < s[1]
        );
        if (T) was = ['vor die Tür', 3];
        for (const q of items) {
          if (q === it || !q.art || !q.P || q.P.length < 3 || Math.hypot(q.x - it.x, q.y - it.y) > 60) continue;
          const v = q.art === 'sitz' ? 2 : 1;
          if ((!was || was[1] < v) && drin(it, s, q.P)) was = [v > 1 ? `auf „${q.name}“` : 'auf den Weg', v];
        }
      }
      if (!was) continue;
      const lang = (o.dach === 'sattel' ? 0.5 : 1) * (o.dach === 'sattel' && o.first === 'giebel' ? o.w : o.d),
        kg = Math.round((lang * HOCH * 200) / 10) * 10;
      out.push({
        id: it.id,
        lvl: 'hint',
        k: 'dachlawine',
        text: `Vom Dach von „${it.name}“ rutscht der Schnee ${was[0]}.`,
        grund: `${GLATT[o.deck]} ist glatt: Bei ${Math.round(o.neig)}° geht der Schnee in einem Stück ab, sobald es taut. Liegen 30 cm, sind das hier rund ${kg} kg je Meter Dachkante. ${rat(o, was[1] === 3)}`,
      });
    }
    return out;
  }
  return { pruefe };
})();
window.GBTRAUFE = GBTRAUFE;
