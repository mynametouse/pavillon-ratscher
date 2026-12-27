// Where somebody stands who goes on foot for the first time: eleven metres or so before the own house (further away from a castle), the light behind them,
// the house on one side of the picture (the person stands in its middle) and the garden on the other. Without a house, or without the room for it: where the view is longest (S.start).
import { naechste, paar } from '../grund_ort.js';
const strahl = w => [Math.sin((w * Math.PI) / 180), Math.cos((w * Math.PI) / 180)];
const flaeche = F =>
  Math.abs(F.reduce((s, a, i) => s + a[0] * F[(i + 1) % F.length][1] - F[(i + 1) % F.length][0] * a[1], 0) / 2);
const drin = (F, x, y) => {
  let j = false;
  for (let i = 0, k = F.length - 1; i < F.length; k = i++)
    if (F[i][1] > y !== F[k][1] > y && x < ((F[k][0] - F[i][0]) * (y - F[i][1])) / (F[k][1] - F[i][1]) + F[i][0])
      j = !j;
  return j;
};
export function ersterBlick(p, S) {
  const H = p.bestand.filter(d => d.typ === 'haus').sort((a, b) => flaeche(b.grundriss) - flaeche(a.grundriss)),
    haus = H[0] && H[0].grundriss;
  if (!haus) return S.start;
  const baum = p.bestand.filter(d => d.typ === 'baum' || d.typ === 'strauch'),
    band = p.bestand.filter(d => (d.typ === 'hecke' || d.typ === 'mauer' || d.typ === 'wasser') && d.linie),
    zu = [...H.map(d => d.grundriss), ...p.bestand.filter(d => d.typ === 'wasser' && d.umriss).map(d => d.umriss)],
    ab = (F, x, y) => (drin(F, x, y) ? 0 : naechste([x, y], F, true).d),
    // room for a person; and what the eye meets on its way: a wall, a trunk, a bush, a hedge – a crown hides the roof only
    frei = (x, y, r) =>
      drin(p.grenze, x, y) &&
      naechste([x, y], p.grenze, true).d > r &&
      zu.every(F => ab(F, x, y) > r) &&
      baum.every(d => Math.hypot(d.x - x, d.y - y) > (d.typ === 'strauch' ? d.krone / 2 : 0.4) + r) &&
      band.every(d => naechste([x, y], d.linie, false).d > (d.breite || 0.6) / 2 + r),
    weit = (x, y, w) => {
      const [sx, sy] = strahl(w);
      let d = 1;
      while (d < 40 && frei(x + sx * d, y + sy * d, 0.2)) d++;
      return d;
    },
    m = [0, 1].map(k => haus.reduce((s, q) => s + q[k], 0) / haus.length),
    ideal = 11 + 0.8 * Math.max(0, Math.sqrt(flaeche(haus)) - 12);
  let best = null;
  for (let w = 0; w < 360; w += 10)
    for (let r = 6; r < 40 + 2 * ideal; r += 1.5) {
      const [sx, sy] = strahl(w),
        [x, y] = [m[0] + sx * r, m[1] + sy * r],
        d = ab(haus, x, y);
      if (d < 7 || d > 1.6 * ideal || !frei(x, y, 1)) continue;
      let sieht = true,
        krone = 0;
      for (let t = 1; t < d - 0.5 && sieht; t += 0.7) sieht = frei(x - sx * t, y - sy * t, 0.15);
      if (!sieht) continue;
      for (const b of baum) if (b.typ === 'baum') krone += naechste([b.x, b.y], [[x, y], m], false).d < b.krone / 2 ? 1 : 0; // prettier-ignore
      for (const seite of [-1, 1]) {
        const garten = weit(x, y, w + 180 + seite * 38),
          // the sun stands in the south-west when one arrives (17:10)
          wert =
            4 * Math.cos(((w - 205) * Math.PI) / 180) - (4.4 * Math.abs(d - ideal)) / ideal - 3 * krone + garten / 8;
        if (!best || wert > best.wert)
          best = { pos: paar([x, y]), yaw: Math.round((w + 180 + seite * 16 + 360) % 360), weit: garten, wert };
      }
    }
  return best ? { pos: best.pos, yaw: best.yaw, weit: best.weit } : S.start;
}
