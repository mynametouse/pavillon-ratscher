// ===================== planer: what the photo and the heights tell of a small roof (KLEINBLICK, pure) =====================
// What the offices say of the roof of a shed or a garage is often nothing, or that it is flat where two slopes are to be seen. So the aerial photo is asked, and the heights measured from the air where
// a state gives them away (karte/oberflaeche.js). Both are believed only where they are clear; how often that is right: docs/planer/daecher.md, „Kleine Gebäude“. Asked when the garden opens
// (frisch.js): the judges weigh 30 kB, the steps before it do without them
//   KLEINBLICK.foto(photo) → sieht(house) → { dach: 'sattel' | 'walm' | 'zelt', az } | null: the photo shows clearly a roof with a ridge     photo: { data: { width, height, data: RGBA }, x0, y0, mProPx }
//   KLEINBLICK.hoehen(R, boden) → misst(house) → { dach: 'flach' | 'pult' | 'sattel', az?, traufe, first, sicher } | null      R: OBERFLAECHE.hole's answer. Cells of a metre only hint at it
//   KLEINBLICK.rat(house, { sieht, misst }) → { dach, az?, traufe?, first?, sicher } | null      both together; sicher: one can take it as it is
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { DACHHOCH } from './dachhoch.js';
import { DACHLICHT } from './dachlicht.js';
import { PASSEND } from './passend.js';
export const KLEINBLICK = (() => {
  const { abs, floor, max, sqrt } = Math,
    { r2 } = GRUND,
    // the photo. The judge has learnt from houses: each roof is shown to it as large as one (m²)
    ZEIGE = 110,
    FLACH = 0.06, // as likely at most is it then that no slope is there
    LAUB = 0.25, // so much of the outline may be green: half a crown over a flat roof looks like two slopes
    KLAR = 0.8, // … and the one way the ridge may run has to be that much likelier than the other
    // the measured heights: a slope has to leave so much less of them than a flat roof, rise by so many metres, and by no more for each metre than a pent roof or a gable of that size does
    FEIN = 0.5, // metres a cell: finer ones are a witness, coarser ones a hint
    NAEHER = 0.5,
    STEIGT = 0.4,
    HANG = 0.12,
    STEIL = { pult: 0.7, sattel: 1.5 },
    DICHT = 0.25; // metres the cells lie beside it at most
  const inhalt = h => abs(GRUND.inhalt(h.grundriss)),
    halb = w => Math.round((w % 180) * 10) / 10;

  // ---------------- the photo ----------------
  // how much of the outline is green
  function laub({ data: { width: b, height: h, data: D }, x0, y0, mProPx: m }, P) {
    const [u, o, v, w] = GBFORM.kasten(P),
      s = max(m, 0.2);
    let [alle, gruen] = [0, 0];
    for (let y = v + s / 2; y < w; y += s)
      for (let x = u + s / 2; x < o; x += s) {
        if (!GBFORM.drin(P, x, y)) continue;
        const [i, j] = [floor((x - x0) / m), floor((y0 - y) / m)];
        if (i < 0 || j < 0 || i >= b || j >= h) continue;
        const p = 4 * (j * b + i),
          [r, g, bl] = [D[p], D[p + 1], D[p + 2]];
        alle++;
        gruen += (2 * g - r - bl) / (r + g + bl + 1) > 0.06;
      }
    return alle ? gruen / alle : 1;
  }
  const foto = bild => h => {
    if (!bild || !bild.data) return null;
    const P = h.grundriss,
      k = sqrt(ZEIGE / inhalt(h)),
      g = { typ: 'haus', grundriss: P.map(p => p.map(v => v * k)) },
      s = DACHLICHT.mach({ ...bild, x0: bild.x0 * k, y0: bild.y0 * k, mProPx: bild.mProPx * k }, [g])(g);
    if (!s || s.leer > 0.5 || s.flach > FLACH * (1 - s.leer) || laub(bild, P) > LAUB) return null;
    const { az, breite } = PASSEND.kasten(P),
      giebel = s.laengs + s.quer;
    if (s.walm > giebel) return { dach: inhalt(h) < 1.25 * breite ** 2 ? 'zelt' : 'walm', az };
    if (max(s.laengs, s.quer) < KLAR * giebel) return null;
    return { dach: 'sattel', az: s.laengs > s.quer ? az : halb(az + 90) };
  };

  // ---------------- the heights ----------------
  function hoehen(R, boden) {
    const misst = DACHHOCH.mach(R, boden, { klein: true }),
      sicher = !!R && R.m <= FEIN;
    return h => {
      const M = misst(h);
      if (!M || !M.mass) return null;
      const [flach, laengs, quer, , pult] = M.formen,
        laeuft = laengs.rest < quer.rest ? 'laengs' : 'quer',
        giebel = laeuft === 'laengs' ? laengs : quer,
        steht = (f, sonst, k, steil) => f.rest < k * DICHT && f.rest < k * NAEHER * flach.rest && f.rest < 0.8 * sonst.rest && f.auf > STEIGT && f.steil > HANG && f.steil < steil, // prettier-ignore
        aus = (dach, [traufe, first], az) => ({ dach, ...(az === undefined ? {} : { az }), traufe: r2(traufe), first: r2(first), sicher }); // prettier-ignore
      if (M.mass.pult && steht(pult, giebel, 1, STEIL.pult)) return aus('pult', M.mass.pult, M.mass.pult[2]);
      if (M.mass[laeuft] && steht(giebel, pult, 1.2, STEIL.sattel))
        return aus('sattel', M.mass[laeuft], halb(PASSEND.kasten(h.grundriss).az + (giebel === quer ? 90 : 0)));
      // (level is what nothing rises on by more than a brick or two)
      const [dicht, auf] = sicher ? [0.2, 0.3] : [0.1, 0.2];
      return M.mass.flach && flach.rest < dicht && [laengs, quer, pult].every(f => f.auf < auf) ? aus('flach', M.mass.flach) : null; // prettier-ignore
    };
  }
  function rat(h, { sieht, misst } = {}) {
    const M = misst ? misst(h) : null;
    if (M && M.sicher) return M;
    const S = sieht ? sieht(h) : null;
    return S ? { ...S, sicher: true } : M;
  }

  return { foto, hoehen, rat };
})();
