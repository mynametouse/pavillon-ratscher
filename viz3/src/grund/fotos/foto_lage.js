// ===================== planer: from the notes of a photo to a camera in the garden (FOTOLAGE, pure) =====================
//   FOTOLAGE.start(notes (FOTOEXIF.lies), { paket, hoehe(x, y), fov }) → { kam: { x, y, z, yaw, pitch, roll, fov } | null: taken somewhere else, fern: metres from the border,
//                                                                     genau: how far off it may be (m), blick: the notes say which way it looks }
//   FOTOLAGE.loese(pairs, k0, { a, fovSicher, genau, hoehe(x, y) }) → as GGTBKAM.loese, with the doubt about the place (genau) and the ground one stood on
//   FOTOLAGE.spiel(genau, n) → { lage }   how far the place may move while n spots are laid on top of each other
//   FOTOLAGE.abweichung(lon) → degrees the magnetic needle points east of north in Germany
// The phone's place is good to about five metres, its compass to ten or twenty degrees: a beginning, the three spots do the rest (foto_griffe.js).
import { GGTBKAM } from '../../gg/gg_tagebuch_kamera.js';
import { GRUNDGEO } from '../grund_geo.js';
export const FOTOLAGE = (() => {
  const roh = GGTBKAM.loese; // (fotos.js puts the one below in its place)
  const AUGE = 1.6,
    WEIT = 150, // metres from the border: farther away it is another place
    WAND = 0.8, // … before a wall, when the place lies inside a house
    UNGEFAEHR = 8, // metres, when the phone does not say
    { abs, atan2, hypot, max, min, PI } = Math;
  // estimated: a little over 3 degrees on the Rhine, 5 to 6 on the Oder in 2026, growing by a fifth of a degree a year
  const abweichung = lon => 3.4 + 0.3 * (max(5, min(16, lon)) - 7);
  const drin = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  };
  // the nearest place on a closed line
  function rand(P, x, y) {
    let m = null;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
        q = [a[0] + dx * t, a[1] + dy * t],
        d = hypot(x - q[0], y - q[1]);
      if (!m || d < m.d) m = { d, q, dx, dy };
    });
    return m;
  }
  const haeuser = p => [...(p.bestand || []).filter(d => d.typ === 'haus'), ...((p.umgebung && p.umgebung.haeuser) || [])].map(d => d.grundriss); // prettier-ignore
  // out of a house by the nearest wall – and once more, should another one stand right there
  function hinaus(p, x, y) {
    const H = haeuser(p);
    for (let n = 0; n < 4; n++) {
      const P = H.find(h => drin(h, x, y));
      if (!P) break;
      const r = rand(P, x, y),
        l = hypot(r.dx, r.dy) || 1,
        s = drin(P, r.q[0] + (r.dy / l) * 0.05, r.q[1] - (r.dx / l) * 0.05) ? -1 : 1;
      [x, y] = [r.q[0] + (r.dy / l) * WAND * s, r.q[1] - (r.dx / l) * WAND * s];
    }
    return [x, y];
  }
  function start(N, { paket: p, hoehe, fov }) {
    const [x0, y0] = GRUNDGEO.meter(p.ort, N.lon, N.lat),
      fern = drin(p.grenze, x0, y0) ? 0 : rand(p.grenze, x0, y0).d,
      genau = N.genau || UNGEFAEHR,
      blick = N.richtung !== null && N.richtung !== undefined;
    if (fern > WEIT) return { kam: null, fern, genau, blick };
    const [x, y] = hinaus(p, x0, y0),
      X = p.grenze.map(q => q[0]),
      Y = p.grenze.map(q => q[1]),
      m = [(min(...X) + max(...X)) / 2, (min(...Y) + max(...Y)) / 2],
      yaw = blick ? N.richtung + (N.magnetisch ? abweichung(p.ort.lon) : 0) : (atan2(m[0] - x, m[1] - y) * 180) / PI;
    return { kam: { x, y, z: hoehe(x, y) + AUGE, yaw: ((yaw % 360) + 360) % 360, pitch: -2, roll: 0, fov }, fern, genau, blick }; // prettier-ignore
  }
  const spiel = (genau, n) => ({ lage: n > 3 ? 8 : max(1.5, min(15, genau)) });
  // The solver expects the eyes at the height they had where the search began. On a slope that is wrong a few metres on: wanted is the height z that fits the ground at the place
  // found with it – a root, by secants.
  function loese(paare, k0, o) {
    const { genau, hoehe, ...rest } = o,
      n = paare.length,
      q = genau ? { ...rest, spiel: { ...spiel(genau, n), ...(o.spiel || {}) } } : rest;
    let E = roh(paare, k0, q);
    if (!E || !hoehe || n < 2 || n > 3) return E && gerecht(E, genau);
    const auge = k0.z - hoehe(k0.x, k0.y),
      daneben = e => hoehe(e.k.x, e.k.y) + auge;
    let z0 = k0.z,
      f0 = daneben(E) - z0,
      z1 = z0 + f0;
    for (let i = 0; i < 6 && abs(f0) > 0.02; i++) {
      const N = roh(paare, { ...k0, z: z1 }, q);
      if (!N) break;
      const f1 = daneben(N) - z1;
      if (abs(f1) > abs(f0) * 1.5) {
        z1 = (z0 + z1) / 2; // (too far: half way)
        continue;
      }
      const s = f1 - f0,
        z2 = abs(s) > 1e-6 ? z1 - max(-3, min(3, (f1 * (z1 - z0)) / s)) : z1 + f1;
      [z0, f0, z1, E] = [z1, f1, z2, N];
    }
    return gerecht(E, genau);
  }
  // (with few spots a camera more than 4.5 m from where one said is judged bad – not when it was the phone that said so)
  function gerecht(E, genau) {
    const { k, rms, weg, spanne } = E;
    if (E.guete !== 'schlecht' || !(weg > 4.5) || weg > 2 * (genau || 0) || rms > 0.022) return E;
    if (abs(k.roll) > 7 || k.fov < 14 || k.fov > 100 || spanne < 0.12) return E;
    return { ...E, guete: rms < 0.008 ? 'gut' : 'fast' };
  }
  return { start, loese, spiel, abweichung, drin, rand, UNGEFAEHR, AUGE };
})();
