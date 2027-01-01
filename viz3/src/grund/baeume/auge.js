// ===================== planer: what lies on the ground of a garden, seen from above (AUGE) =====================
// No official map knows a paved yard, a drive, a terrace or the shed in the corner: without them every garden arrives as a lawn with a house in it. A small net says of every half metre of the
// photo what it is: paved, roof, lawn, tree, soil or water. It has learnt it where infrared, measured heights and the official map leave no doubt (3,450 homes at random in seven states), and
// it is told here what the page knows anyway: where the walls of the map are, and, where a state has them, how green it is in infrared and how high. Without these it goes by the photo.
// How it was taught and how good it is: docs/planer/auge.md.
//   await AUGE.boden(bild, { grenze, haeuser, infrarot, hoch, wege, bestand, holen, geduld }) → the yards, ways, terraces and sheds of a garden as things of the packet (boden_fund.js); [] when there is
//                                     no photo, nothing on it, no net, or it takes too long: it never fails      bild as for BAEUME.finde, haeuser: everything with a grundriss that is known there or near by
//   AUGE.samt(finder, (list) → { hoch, wege, bestand, haeuser }, { holen }) → a finder for step 3: the list of that one, as soon as before, and on it .spaeter: the promise of boden(), which begins when the
//                                     trees and hedges are found (a photo is looked at by one net after the other), with the houses of the page, those of the answer and the sheds on the list
//   await AUGE.karte(bild, { grenze, haeuser, infrarot, hoch, holen, geduld }) → { aus: [paved, roof, lawn, tree, soil, water] 0 … 1, R, G, B, b, h, m: 0.5, x0, y0, rot, hoch } | null      first row north;
//                                     rot, hoch: infrared, heights were known for most of it
//   await AUGE.baeume(bild, { grenze, infrarot, holen, geduld }) → what the finder of trees (baeume_finde.js, o.baum) wants to know of a photo: { P: tree, dach: roof, rasen: lawn, 0 … 1 per cell,
//                                     gruen: how green its trees are in the sun (null: next to no trees), b, h, m, x0, y0 } | null. Worked out once for every photo, and it needs
//                                     nothing but that: weiter.js asks for it while the offices still look for the houses
//   AUGE.sinne(grid, { haeuser: [{ grundriss }], infrarot: ImageData | null, mProPx, hoch: { H, b, h, m, x0, y1 } | null }) → [walls, green, known, height, known]   in the cells of the grid
//                                     (NETZBILD.gitter). infrarot: of the same place as the photo, near infrared as red, red as green; hoch: metres above the ground (karte/oberflaeche.js)
import { GBFORM } from '../../gbau/gb_form.js';
import { NETZBILD } from '../karte/netz_bild.js';
import { BAEUME } from './baeume_finde.js';
import { BODENFUND } from './boden_fund.js';
export const AUGE = (() => {
  const { min, max, floor, ceil } = Math,
    ORDNER = 'netz/auge',
    GEDULD = 20, // s
    LEER = 0.6, // so much of a picture without any grain, and it is no photo
    UMFELD = 12, // m: so much round the plot the net looks at too (the photo goes far beyond it, for the neighbours’ trees)
    klemme = (v, a, b) => max(a, min(b, v));

  // the cells whose middle lies in one of the outlines, or that far within (metres)
  function decke({ b, h, m, x0, y0 }, L, innen = 0) {
    const F = new Uint8Array(b * h);
    for (const P of L) {
      const k = GBFORM.kasten(P),
        [i0, i1] = [max(0, floor((k[0] - x0) / m)), min(b - 1, ceil((k[1] - x0) / m))],
        [j0, j1] = [max(0, floor((y0 - k[3]) / m)), min(h - 1, ceil((y0 - k[2]) / m))];
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const [x, y] = [x0 + (i + 0.5) * m, y0 - (j + 0.5) * m];
          if (!F[j * b + i] && GBFORM.drin(P, x, y) && (!innen || GBFORM.abstand(P, x, y) > innen)) F[j * b + i] = 1;
        }
    }
    return F;
  }

  // the numbers are those of the lessons (tools/planer/auge/lerne.py, sinne)
  function sinne(G, { haeuser = [], infrarot = null, mProPx = 0.2, hoch = null } = {}) {
    const { b, h, m, x0, y0 } = G,
      n = b * h,
      [mauer, gruen, gruenDa, hoehe, hoeheDa] = Array.from({ length: 5 }, () => new Float32Array(n)),
      P = haeuser.map(d => d.grundriss).filter(g => g && g.length > 2),
      M = decke(G, P);
    for (let q = 0; q < n; q++) if (M[q]) mauer[q] = 1.5;
    if (infrarot) {
      const { width: w, height: v, data: D } = infrarot,
        hell = new Float32Array(n),
        px = (a, g) => klemme(floor(a / mProPx), 0, g - 1) * 4;
      for (let j = 0, q = 0; j < h; j++)
        for (let i = 0; i < b; i++, q++) {
          // (a cell is the mean of four places in it)
          let [r, g] = [0, 0];
          for (const t of [0.25, 0.75])
            for (const s of [0.25, 0.75]) {
              const o = px((j + t) * m, v) * w + px((i + s) * m, w);
              ((r += D[o] / 4), (g += D[o + 1] / 4));
            }
          hell[q] = r + g;
          gruen[q] = (r - g) / (r + g + 8);
        }
      // a roof is not green: what it says is the zero of this photo
      const I = decke(G, P, 0.8),
        dach = gruen.filter((_, q) => I[q] && hell[q] > 95).sort(),
        null_ = dach.length > 100 ? dach[dach.length >> 1] : 0;
      for (let q = 0; q < n; q++) {
        gruenDa[q] = hell[q] > 40 ? 1 : 0;
        gruen[q] = gruenDa[q] && klemme((gruen[q] - null_) / 0.2, -2, 3);
      }
    }
    if (hoch)
      for (let j = 0, q = 0; j < h; j++)
        for (let i = 0; i < b; i++, q++) {
          const Z = [];
          for (const t of [0.25, 0.75])
            for (const s of [0.25, 0.75]) {
              const u = floor((x0 + (i + s) * m - hoch.x0) / hoch.m),
                v = floor((hoch.y1 - y0 + (j + t) * m) / hoch.m),
                z = u >= 0 && v >= 0 && u < hoch.b && v < hoch.h ? hoch.H[v * hoch.b + u] : NaN;
              if (Number.isFinite(z)) Z.push(z);
            }
          if (!Z.length) continue;
          Z.sort((a, c) => a - c);
          hoeheDa[q] = 1;
          hoehe[q] = klemme((Z[(Z.length - 1) >> 1] + Z[Z.length >> 1]) / 8, -0.25, 2.5);
        }
    return [mauer, gruen, gruenDa, hoehe, hoeheDa];
  }

  // the plot and a little round it, cut out of the photo and of the same in infrared
  function ausschnitt(bild, { grenze, infrarot }) {
    const { data, mProPx: m, x0, y0 } = bild,
      [l, r, u, o] = grenze ? GBFORM.kasten(grenze) : [-1e9, 1e9, -1e9, 1e9],
      [i0, i1] = [max(0, floor((l - UMFELD - x0) / m)), min(data.width, ceil((r + UMFELD - x0) / m))],
      [j0, j1] = [max(0, floor((y0 - o - UMFELD) / m)), min(data.height, ceil((y0 - u + UMFELD) / m))],
      [width, height] = [i1 - i0, j1 - j0],
      schneide = ({ data: D, width: w, height: h }) => {
        const A = new Uint8ClampedArray(width * height * 4);
        for (let j = 0; j < height && j + j0 < h; j++) {
          const a = ((j + j0) * w + i0) * 4;
          A.set(D.subarray(a, a + 4 * min(width, max(0, w - i0))), j * width * 4);
        }
        return { data: A, width, height };
      };
    if (width < 20 || height < 20 || width * height > 0.9 * data.width * data.height) return { bild, infrarot };
    return { bild: { ...bild, data: schneide(data), x0: x0 + i0 * m, y0: y0 - j0 * m }, infrarot: infrarot && schneide(infrarot) }; // prettier-ignore
  }

  // Is there a photo at all? Where a service has none it answers with one colour, or with a few words on it, and out of that a net reads roofs. In a real photo next to no pixel is
  // the same as the one beside and the one below it (at most 9 of 100, measured in seven states); in such a picture nearly all are
  function koernig({ data: { data: D, width: w, height: h } }) {
    let gleich = 0;
    for (let v = 0; v < h - 1; v++)
      for (let u = 0, k = v * w * 4; u < w - 1; u++, k += 4) {
        let c = 0;
        while (c < 3 && D[k + c] === D[k + 4 + c] && D[k + c] === D[k + w * 4 + c]) c++;
        if (c > 2) gleich++;
      }
    return gleich < LEER * (w - 1) * (h - 1);
  }

  async function lies(ganz, { ordner = ORDNER, holen, ...o }) {
    const { bild, infrarot } = ausschnitt(ganz, o);
    if (!koernig(bild)) return null;
    o.infrarot = infrarot;
    const S = sinne(NETZBILD.gitter(bild), { mProPx: bild.mProPx, ...o }),
      meist = F => F.reduce((s, v) => s + v, 0) > 0.6 * F.length,
      K = await NETZBILD.lies(bild, { ordner, ...(holen && { holen }), karten: S });
    return Object.assign(K, { rot: meist(S[2]), hoch: meist(S[4]) });
  }
  async function karte(bild, { geduld = GEDULD, ...o } = {}) {
    let uhr;
    try {
      return await Promise.race([lies(bild, o), new Promise(ok => (uhr = setTimeout(ok, geduld * 1000, null)))]);
    } catch (e) {
      console.info('planer: no net for the ground:', String((e && e.message) || e));
      return null;
    } finally {
      clearTimeout(uhr);
    }
  }
  // How green are its trees? Bare ones are not. What the air adds to the colours is taken off (the darkest four per thousand are nearly black), and only the sunny part of the crowns counts
  const quantil = (A, t) => Float32Array.from(A).sort()[min(A.length - 1, floor(A.length * t))];
  function gruen({ aus, R, G, B }) {
    const [r0, g0, b0] = [R, G, B].map(F => min(75, quantil(F, 0.004))),
      L = [];
    for (let q = 0; q < R.length; q++) {
      if (aus[3][q] <= 0.6) continue;
      const [r, g, b] = [max(0, R[q] - r0), max(0, G[q] - g0), max(0, B[q] - b0)],
        s = r + g + b + 6;
      L.push([s, (2 * g - r - b) / s]);
    }
    if (L.length < 150) return null;
    const hell = quantil(L.map(q => q[0]), 0.4); // prettier-ignore
    return quantil(L.filter(q => q[0] > hell).map(q => q[1]), 0.5); // prettier-ignore
  }
  const GEHOELZ = new WeakMap(); // photo → the promise of its trees
  function baeume(bild, o = {}) {
    const wo = bild.data;
    if (!GEHOELZ.has(wo))
      GEHOELZ.set(
        wo,
        karte(bild, o).then(K => {
          if (!K) return (GEHOELZ.delete(wo), null);
          const { aus, b, h, m, x0, y0 } = K;
          return { P: aus[3], dach: aus[1], rasen: aus[2], gruen: gruen(K), b, h, m, x0, y0 };
        })
      );
    return GEHOELZ.get(wo);
  }
  async function boden(bild, o) {
    const K = bild && (await karte(bild, o));
    try {
      return K ? await BODENFUND.nebenbei(K, o, { luft: BAEUME.luft }) : [];
    } catch (e) {
      console.warn('planer: the ground on the photo:', e);
      return [];
    }
  }
  const samt = (sucht, mehr, wie) => async (bild, o) => {
    const L = await sucht(bild, o);
    if (bild && L)
      L.spaeter = (async () => {
        const { haeuser = [], ...m } = await mehr(L);
        return boden(bild, { ...o, ...m, ...wie, haeuser: [...(o.haeuser || []), ...haeuser, ...L.filter(d => d.grundriss)] }); // prettier-ignore
      })().catch(e => (console.warn('planer: the ground on the photo:', e), []));
    return L;
  };
  return { sinne, karte, baeume, boden, samt };
})();
