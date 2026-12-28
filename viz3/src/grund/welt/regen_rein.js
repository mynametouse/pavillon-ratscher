// ===================== planer: the water of a heavy rain over the land, and what of a garden minds it (REGENREIN, pure) =====================
// The official map (grund/karte/starkregen.js) knows seven depths and where one passes into the next. There, and only there, the depth is known exactly: between „10 bis 30“ and
// „30 bis 50“ it is 30 cm. Those lines hold the water's surface, between them it is as smooth as water is; so it lies level in a hollow and goes down a slope with the ground.
//   REGENREIN.spiegel(K, { grund(x, y) the land the map was reckoned on, haeuser: [ring …] }) → Float32Array: how high the water stands at every pixel, NaN where none does
//   REGENREIN.netz(K, spiegel, { boden(x, y) the ground as it is now }) → { pos, uv, farbe (rgba), ix }: the surface to draw, clear where the ground stands out of it
//   REGENREIN.rat([{ id, typ, x, y, az, B }], K, { hub(x, y) how much the ground was raised }) → hints as gbau/gb_regeln.js gives them
import { GBREGELN } from '../../gbau/gb_regeln.js';
import { STARKREGEN } from '../karte/starkregen.js';
import { T } from '../grund_text.js';
export const REGENREIN = (() => {
  const { min, max, hypot } = Math,
    AB = [0, 0.1, 0.3, 0.5, 1, 2, 4, 9], // where each class begins (m)
    STEIL = 0.03, // (m from one pixel to the next) on steeper ground such a line says little: half a metre beside it the ground is another
    HALT = 0.002, // how much the middle of its class holds a place far from every line
    GAENGE = 160,
    ZUG = 1.6; // successive over-relaxation: the smooth surface in a fifth of the steps

  // ---------------- how high it stands ----------------
  function imHaus(K, haeuser) {
    const H = new Uint8Array(K.b * K.h);
    for (const R of haeuser) {
      const X = R.map(p => p[0]),
        Y = R.map(p => p[1]);
      for (let j = max(0, Math.floor((K.y1 - max(...Y)) / K.m)); j < min(K.h, (K.y1 - min(...Y)) / K.m); j++)
        for (let i = max(0, Math.floor((min(...X) - K.x0) / K.m)); i < min(K.b, (max(...X) - K.x0) / K.m); i++)
          if (GBREGELN.inP([K.x0 + (i + 0.5) * K.m, K.y1 - (j + 0.5) * K.m], R)) H[j * K.b + i] = 1;
    }
    return H;
  }
  function spiegel(K, { grund, haeuser = [] }) {
    const { K: C, b, h, m } = K,
      L = new Float32Array(b * h).fill(NaN),
      H = imHaus(K, haeuser),
      Z = new Float32Array(b * h).fill(NaN),
      z = q => (Z[q] === Z[q] ? Z[q] : (Z[q] = grund(K.x0 + ((q % b) + 0.5) * m, K.y1 - (((q / b) | 0) + 0.5) * m))),
      nass = [];
    for (let q = 0; q < b * h; q++) if (C[q]) nass.push(q);
    const n = nass.length,
      soll = new Float32Array(n), // what is known of the place itself …
      kraft = new Float32Array(n), // … and how much it counts
      von = new Float32Array(n), // no lower and no higher than its class says, as exactly as the ground is known there
      bis = new Float32Array(n),
      N = new Int32Array(n * 4).fill(-1);
    nass.forEach((q, e) => {
      const i = q % b,
        k = C[q];
      let s = HALT * (z(q) + STARKREGEN.MITTE[k]),
        w = HALT,
        steil = 0;
      [i > 0 ? q - 1 : -1, i < b - 1 ? q + 1 : -1, q - b, q + b < b * h ? q + b : -1].forEach((r, a) => {
        if (r < 0) return;
        const d = Math.abs(z(q) - z(r));
        steil = max(steil, d);
        if (C[r]) N[e * 4 + a] = r;
        // the line between two classes that follow each other: exact on level ground, vague on a bank; at a wall the water simply ends
        if (Math.abs(C[r] - k) === 1 && !H[r] && !H[q]) {
          const g = 1 / (1 + (d / STEIL) ** 2);
          s += g * ((z(q) + z(r)) / 2 + AB[max(k, C[r])]);
          w += g;
        }
      });
      soll[e] = s;
      kraft[e] = w;
      von[e] = z(q) + AB[k] - 0.02 - 1.5 * steil;
      bis[e] = z(q) + AB[k + 1] + 0.02 + 1.5 * steil;
      L[q] = min(bis[e], max(von[e], s / w));
    });
    for (let g = 0; g < GAENGE; g++)
      for (let e = 0; e < n; e++) {
        const q = nass[e];
        let s = soll[e],
          w = kraft[e];
        for (let a = 0; a < 4; a++) {
          const r = N[e * 4 + a];
          if (r >= 0) ((s += L[r]), w++);
        }
        L[q] = min(bis[e], max(von[e], L[q] + (g < GAENGE - 8 ? ZUG : 1) * (s / w - L[q])));
      }
    return L;
  }

  // ---------------- the surface ----------------
  const farbe = t => {
    const g = min(1, max(0, t / 1.2));
    return [
      0.05 - 0.035 * g,
      0.13 - 0.08 * g,
      0.2 - 0.09 * g,
      t <= 0 ? 0 : min(0.93, 0.3 + 0.75 * (1 - Math.exp(-t * 3.2))),
    ];
  };
  function netz(K, L, { boden, schritt = 2 }) {
    const { b, h, m } = K,
      nx = Math.floor((b - 1) / schritt) + 1,
      ny = Math.floor((h - 1) / schritt) + 1,
      NR = new Int32Array(nx * ny).fill(-1),
      pos = [],
      uv = [],
      F = [],
      ix = [];
    // (a corner on dry land: as high as the water beside it, there the ground stands above it)
    const hoch = q => {
      if (L[q] === L[q]) return L[q];
      const i = q % b,
        j = (q / b) | 0;
      let s = 0,
        w = 0;
      for (let v = max(0, j - schritt); v <= min(h - 1, j + schritt); v++)
        for (let u = max(0, i - schritt); u <= min(b - 1, i + schritt); u++) {
          const e = L[v * b + u];
          if (e !== e) continue;
          const g = 1 / hypot(u - i, v - j) ** 2;
          s += g * e;
          w += g;
        }
      return w ? s / w : NaN;
    };
    const ecke = (i, j) => {
      const n = j * nx + i;
      if (NR[n] !== -1) return NR[n];
      const x = K.x0 + (i * schritt + 0.5) * m,
        y = K.y1 - (j * schritt + 0.5) * m,
        q = j * schritt * b + i * schritt,
        z = hoch(q);
      if (z !== z) return (NR[n] = -2);
      const t = z - boden(x, y);
      pos.push(x, y, z);
      uv.push(x / 1.4, y / 1.4);
      F.push(...farbe(L[q] === L[q] ? t : min(t, 0)));
      return (NR[n] = pos.length / 3 - 1);
    };
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const q = j * schritt * b + i * schritt;
        if (![0, schritt, schritt * b, schritt * b + schritt].some(d => K.K[q + d])) continue;
        const [no, nw, sw, so] = [ecke(i + 1, j), ecke(i, j), ecke(i, j + 1), ecke(i + 1, j + 1)];
        if (min(no, nw, sw, so) >= 0) ix.push(nw, sw, so, nw, so, no);
      }
    return {
      pos: Float32Array.from(pos),
      uv: Float32Array.from(uv),
      farbe: Float32Array.from(F),
      ix: Uint32Array.from(ix),
    };
  }

  // ---------------- what minds it ----------------
  const STROM = /^vs-(station|zentrale|dose|akku|wechselrichter)/,
    TROCKEN = /^baum(haus|platt)/, // it hangs above
    WASSER = /^(teich|boden-mulde|bachlauf|sumpfbeet)/;
  function was({ typ, B }) {
    const f = B.facts || {};
    if (TROCKEN.test(typ)) return null;
    if (WASSER.test(typ))
      return { lvl: 'gut', ab: 1, grund: T('Hier sammelt sich der Regen von selbst. Vorsorge: ein Überlauf dorthin, wo er niemandem schadet.') }; // prettier-ignore
    if (STROM.test(typ))
      return { ab: 1, grund: T('Strom und Wasser vertragen sich nicht: Setz Kästen und Steckdosen höher, als das Wasser steht, oder an eine trockene Stelle.') }; // prettier-ignore
    if (f.geschlossen)
      return { ab: 1, grund: T('Stell den Boden höher, als das Wasser steht, oder such im Werkzeug „Starkregen“ eine Stelle, die trocken bleibt.') }; // prettier-ignore
    if (typ === 'kompost')
      return { ab: 1, grund: T('Das Wasser schwemmt den Kompost aus. Ein paar Meter weiter, wo es trocken bleibt, steht er besser.') }; // prettier-ignore
    if (f.terrasse)
      return { ab: 2, grund: T('Leg die Fläche höher oder gib dem Wasser daneben einen Weg, zum Beispiel eine flache Mulde.') }; // prettier-ignore
    return null;
  }
  function rat(dinge, K, { hub = () => 0 } = {}) {
    const L = [];
    for (const it of dinge) {
      const w = it.B && it.B.foot && was(it);
      if (!w) continue;
      const P = GBREGELN.grundriss(it, it.B),
        k = STARKREGEN.unter(K, P);
      if (k < w.ab) continue;
      // (whoever has raised the ground there stands above it)
      if (w.lvl !== 'gut' && min(...P.map(p => hub(...p)), hub(it.x, it.y)) >= STARKREGEN.MITTE[k]) continue;
      const name = it.B.facts.name || it.typ,
        t = STARKREGEN.spanne(k),
        q = T('Aus der amtlichen Starkregenkarte (BKG) für einen Regen, wie er einmal in 100 Jahren vorkommt, gerechnet ohne Kanal und ohne Versickerung.'); // prettier-ignore
      L.push({
        id: it.id,
        lvl: w.lvl || 'hint',
        k: 'starkregen',
        ...(w.lvl === 'gut' ? {} : { kurz: T('bei Starkregen unter Wasser') }), // (in the place finder one colour stands for every depth)
        text:
          w.lvl === 'gut'
            ? T('{name}: Eine gute Stelle, bei Starkregen steht hier Wasser, {t} hoch.', { name, t })
            : T('{name}: Bei Starkregen steht hier Wasser, {t} hoch.', { name, t }),
        grund: `${w.grund} ${q}`,
      });
    }
    return L;
  }
  return { spiegel, netz, farbe, rat };
})();
