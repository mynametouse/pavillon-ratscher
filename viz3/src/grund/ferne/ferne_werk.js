// ===================== planer: the work behind the far land, wherever it is done (FERNEWERK, pure but for what it is handed) =====================
// Everything between a packet and the arrays the graphics take: the maps, the pictures, the trees, the net, the houses, the colours of a day. One or two seconds of
// work. On the page it stood in line behind every picture of the garden, half a minute long; so a worker does it (grund/lazy/ferne.js), and the page only where there
// is none (ferne.js). docs/planer/ferne.md
//   const W = FERNEWERK.mach({ paket, tag, sende(answer, buffers), nach, atem, netz(), lager })        await W.los()        W.tag(day of the year): anew in its colours
//     nach(generator) → its end: how long it may work at a time      atem(): waited for between two pieces      netz, lager: tests hand in their own
//   Answers, one after the other:
//     { art: 'vorab', bild }                              while the maps are on their way: a plain in the day's green to the horizon, in which the packet's waters end softly
//     { art: 'land', bild, was: 'echt' | 'erfunden' | 'leer', quellen, felder (FERNEREIN.hoehen), baeume (FERNEDINGE.baeume), dorf: houses follow, ms,
//       geladen }
//     { art: 'haeuser', netze, zahl, ms }                 (none without a map)
//     { art: 'tag', farben, wald, tag }
//     bild = { netze (FERNEREIN.netzen), farben: [RGBA of a square, of STUFEN[i][1] metres to each side], wald: [r, g, b] of the woods, tag }
//   FERNEWERK.boden(P) → (x, y) → m     the near ground as welt/gelaende.js builds it: the net begins at its very edge
//   FERNEWERK.see(h, P, roh) → (x, y) → m     the heights h with the packet's lakes going on beyond that edge
import { GRUND } from '../grund_schema.js';
import { BAUBETT } from '../bau/bau_bett.js';
import { BAUBODEN } from '../bau/bau_boden.js';
import { BAUDACH } from '../bau/bau_dach.js';
import { NETZ } from '../daten/netz.js';
import { GELAENDEREIN } from '../welt/gelaende_rein.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { FERNEREIN } from './ferne_rein.js';
import { FERNEDATEN } from './ferne_daten.js';
import { FERNEDINGE } from './ferne_dinge.js';
import { FERNELAGER } from './ferne_lager.js';
import { FERNEMUSTER } from './ferne_muster.js';
import { SUEDEN } from '../klima/sueden.js';
export const FERNEWERK = (() => {
  const { K, rausch, zu } = FERNEREIN,
    // the pictures, one inside the other: points along an edge, half that edge in metres
    STUFEN = [[1024, 512], [1024, 2560], [1024, 16384]], // prettier-ignore
    RAND = 118, // (m: just inside the edge of the near ground)
    AUS = 110; // so far beyond it a water nobody knows more of fades away
  // the fields are large where they were thrown together after the war, small in the south (geschätzt)
  const GROSS = { BB: 2.2, MV: 2.4, ST: 2.3, SN: 1.8, TH: 1.9, SH: 1.5, NI: 1.35, BY: 0.85, BW: 0.8 };
  function boden(P) {
    const h = GRUND.hoehe(P),
      Z = [];
    for (let y = -120; y <= 120; y += 12) for (let x = -120; x <= 120; x += 12) Z.push(h(x, y));
    const flach = Math.max(...Z) - Math.min(...Z) < 0.03;
    return BAUBETT.netz(GELAENDEREIN.netz(h, 240, flach && !BAUBETT.nass(P) ? 30 : 1.5), P).hoehe;
  }
  const grund = P => {
    const h = GRUND.hoehe(P);
    return GELAENDEREIN.netz(h, 240, 1.5).hoehe;
  };
  // the heights h with the packet's lakes beyond the near ground: their bed a hand under their level as far as the packet knows them (its water lies over it there, BACH), from there
  // on up to the height the maps have. (roh: the near land before its waters, GELAENDE.roh)
  function see(h, P, roh = grund(P)) {
    const U = P.umgebung || {},
      T = BAUBETT.nass(P) ? BAUBODEN.laeufe(BAUBODEN.ganz({ ...P, umgebung: U }), roh).T : [],
      weit = U.radius || 195,
      [da, weg] = [Math.max(121, weit - 4), weit + 230];
    if (!T.length) return h;
    const K = T.map(({ P, wl }) => {
      const [x, y] = [P.map(p => p[0]), P.map(p => p[1])];
      return { P, wl, x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) };
    });
    return (x, y) => {
      const z = h(x, y),
        r = Math.max(Math.abs(x), Math.abs(y));
      if (r <= 120.001 || r >= weg) return z;
      const s = Math.min(1, da / r),
        [u, v] = [x * s, y * s],
        b = 0.05 * r; // (as far apart lie the rows of the net: so far from the water the bank begins, or it would rise in the water's colour)
      for (const t of K) {
        if (u < t.x0 - 2 * b || u > t.x1 + 2 * b || v < t.y0 - 2 * b || v > t.y1 + 2 * b) continue;
        const q = GBFORM.abstand(t.P, u, v);
        if (q <= -2 * b) continue;
        const w = 1 - zu(da, weg, r);
        if (q > 0) return z + (BAUBETT.saum(z, q, t.wl) - z) * w;
        return z + (Math.min(z, t.wl + 0.02) - z) * w * zu(120, 132, r) * (1 - zu(b, 2 * b, -q));
      }
      return z;
    };
  }
  // how much of the packet's waters is still there at a place beyond the near ground: 1 at its edge, less and less outwards
  function ufer(P) {
    const W = (P.umgebung && P.umgebung.wasser) || [];
    if (!W.length) return () => 0;
    const B = FERNEREIN.bild(512, 128);
    for (const d of W)
      d.umriss
        ? FERNEREIN.flaeche(B, [d.umriss], K.wasser)
        : d.linie && FERNEREIN.linie(B, d.linie, d.breite || 1.5, K.wasser);
    return (x, y) => {
      const r = Math.max(Math.abs(x), Math.abs(y));
      if (r > RAND + 1.3 * AUS) return 0;
      const s = Math.min(1, RAND / r),
        z = Math.max(0, r - RAND) * 0.25, // (its bank winds, the more the further out)
        u = x * s + z * (rausch(x / 21, y / 21) - 0.5),
        v = y * s + z * (rausch(x / 21 + 9, y / 21) - 0.5);
      if (B.k[Math.floor((v + 128) / B.m) * 512 + Math.floor((u + 128) / B.m)] !== K.wasser) return 0;
      return 1 - zu(RAND + 22, RAND + AUS, r + 0.5 * AUS * (rausch(x / 34, y / 34 + 5) - 0.5) * zu(RAND, RAND + 30, r));
    };
  }
  function mach({ paket: P, tag = 152, sende, nach, atem = () => Promise.resolve(), nah = null, roh, netz, lager }) {
    const lage = lager || FERNELAGER,
      ms = {},
      ort = P.ort,
      nn = ort.hoehe ?? 200,
      land = ort.bundesland || (ort.land === 'IT' ? 'IT' : ''), // (how people build there: bau/bau_look.js)
      U = P.umgebung || {},
      // the crops' calendar is that of a place at 450 m: lower down the year is ahead
      // (where the summers are dry klima/sueden.js knows the calendar)
      dort = d => (SUEDEN.hier(P) ? d : d + Math.max(-12, Math.min(12, (450 - nn) * 0.03)));
    FERNEREIN.fuer(P);
    let will = tag,
      bilder = null, // the classes of the land that stands
      rand = null, // where the picture of the nearest land is to fade into water: { i, a }
      malt = null;
    const miss = async (n, f) => {
      const t = performance.now(),
        r = await f();
      ms[n] = Math.round(performance.now() - t);
      return r;
    };
    function saum(B, u) {
      const i = [],
        a = [],
        { n, m, halb } = B,
        bis = RAND + 1.3 * AUS,
        [v0, v1] = [-bis, bis].map(v => Math.floor((v + halb) / m));
      for (let y = v0; y <= v1; y++)
        for (let x = v0; x <= v1; x++) {
          const w = u((x + 0.5) * m - halb, (y + 0.5) * m - halb);
          if (w > 0.004) (i.push(y * n + x), a.push(w));
        }
      return { i, a };
    }
    async function farben(Bs, R, d) {
      const T = [];
      for (const B of Bs) T.push(await nach(FERNEREIN.male(B, dort(d))));
      if (R) {
        const w = [...FERNEREIN.farbe(K.wasser, 0, dort(d)), 0];
        R.i.forEach((i, q) => {
          for (let c = 0; c < 4; c++) T[0][4 * i + c] += (w[c] - T[0][4 * i + c]) * R.a[q];
        });
      }
      return T;
    }
    const wald = d => {
      const w = [0, 1, 2, 3, 4, 5, 6, 7].map(v => FERNEREIN.farbe(K.mischwald, v, dort(d)));
      return [0, 1, 2].map(k => w.reduce((a, c) => a + c[k], 0) / 8 / 255);
    };
    const gib = (o, bild) => sende(o, [...bild.farben, ...(bild.netze || []).flatMap(q => [q.pos, q.nor, q.hub, q.ix]), ...(o.baeume ? [o.baeume.lage, o.baeume.mass, o.baeume.art] : [])].map(a => a.buffer)); // prettier-ignore

    // while the maps are on their way
    async function vorab(h, nochNicht) {
      const u = ufer(P),
        wasser = (x, y) => u(x, y) > 0,
        B = [FERNEREIN.bild(...STUFEN[0]), FERNEREIN.bild(4, STUFEN[1][1]), FERNEREIN.bild(4, STUFEN[2][1])];
      for (const b of B) b.k.fill(K.gruen);
      await nach(FERNEREIN.streue(B[0]));
      const d = will,
        bild = {
          netze: await nach(
            FERNEREIN.netzen({ hoehe: see(FERNEREIN.hoehen({ nah: h }), P, roh), hub: () => 0, wasser })
          ),
          farben: await farben(B, saum(B[0], u), d),
          wald: wald(d),
          tag: d,
        };
      // (further off it is as green as near by, in the mean)
      const [c, f] = [[0, 0, 0], bild.farben[0]];
      for (let i = 0; i < f.length; i += 4 * 61) for (let k = 0; k < 3; k++) c[k] += f[i + k];
      const zahl = Math.ceil(f.length / 244);
      for (const T of bild.farben.slice(1)) for (let i = 0; i < T.length; i++) if (i % 4 < 3) T[i] = c[i % 4] / zahl;
      if (nochNicht()) gib({ art: 'vorab', bild }, bild);
    }

    // near by: not on the property, not where a tree of the packet stands
    function frei(u) {
      const bekannt = (P.bestand || []).filter(d => d.typ === 'baum' || d.typ === 'strauch').map(d => [d.x, d.y]).concat(U.baeume || []), // prettier-ignore
        drin = (x, y) => BAUDACH.innen(P.grenze, x, y);
      return (x, y) =>
        Math.max(Math.abs(x), Math.abs(y)) > 160
          ? u(x, y) < 0.15
          : !(drin(x, y) || drin(x + 2, y) || drin(x - 2, y) || drin(x, y + 2) || drin(x, y - 2) || u(x, y) >= 0.15 || bekannt.some(b => Math.hypot(b[0] - x, b[1] - y) < 4)); // prettier-ignore
    }

    async function baue(L, was, bodenH, zahl) {
      const h = see(FERNEREIN.hoehen({ nah: bodenH, felder: L.hoehen }), P, roh),
        leer = was === 'leer',
        w = ufer(P),
        u = leer ? w : () => 0;
      FERNEREIN.stelle({
        neigung: (x, y) => [(h(x + 60, y) - h(x - 60, y)) / 120, (h(x, y + 60) - h(x, y - 60)) / 120],
        gross: GROSS[ort.bundesland] || 1,
      });
      // (no map goes on with the packet's waters: they fade away instead of ending)
      const paket = leer ? { umgebung: { ...U, wasser: [] } } : P,
        Bs = [];
      await miss('bild', async () => {
        for (const [n, halb] of STUFEN) {
          const B = FERNEREIN.bild(n, halb);
          await nach(FERNEDATEN.lege(B, L, { paket, hoehe: h, nn }));
          await nach(FERNEREIN.streue(B, { wiesen: L.wiesen, kiste: halb < 3000 ? L.kiste : null }));
          Bs.push(B);
        }
      });
      // what stands on it tree by tree (ferne_koerper.js draws it), and its shade
      const baeume = await miss('baeume', () => nach(FERNEDINGE.baeume({ bilder: Bs.slice(0, 2), reihen: L.reihen, hoehe: h, frei: frei(u), land }))); // prettier-ignore
      FERNEDINGE.schatten(Bs.slice(0, 2), baeume);
      const netze = await miss('netz', () =>
          nach(FERNEREIN.netzen({ hoehe: h, hub: FERNEDINGE.krone({ bilder: Bs }), wasser: (x, y) => w(x, y) > 0 }))
        ),
        R = leer ? saum(Bs[0], u) : null,
        d = will,
        bild = { netze, farben: await miss('farben', () => farben(Bs, R, d)), wald: wald(d), tag: d };
      bilder = Bs;
      rand = R;
      gib({ art: 'land', was, quellen: L.quellen || [], felder: L.hoehen, bild, baeume, dorf: !!L.nah, ms: { ...ms }, geladen: zahl }, bild); // prettier-ignore
      if (will !== d) neu(will); // (the date went on meanwhile)
      if (!L.nah) return;
      const nahe = (P.bestand || []).filter(d => d.typ === 'haus').concat(U.haeuser || []),
        H = await miss('haeuser', () =>
          nach(
            FERNEDINGE.haeuser({
              nah: L.nah,
              hoehe: h,
              land,
              ohne: (x, y) =>
                Math.hypot(x, y) < (U.radius || 0) * 0.98 || nahe.some(d => BAUDACH.innen(d.grundriss, x, y)),
            })
          )
        );
      sende(
        { art: 'haeuser', ...H, ms: ms.haeuser },
        H.netze.flatMap(q => Object.values(q).map(a => a.buffer))
      );
    }
    async function los() {
      const h = nah || boden(P);
      if ((P.quellen || []).some(q => /^erfunden/i.test(q.von || '')))
        return baue(await miss('erfinden', () => FERNEMUSTER.mach(P)), 'erfunden', h);
      const id = `${ort.lat},${ort.lon}`;
      let L = await lage.lies(id, FERNEDATEN.V),
        zahl = null;
      if (!L) {
        const N = netz ? netz() : NETZ.mach({ zeit: 15000 });
        let da = false;
        const holt = miss('holen', () => FERNEDATEN.hole(ort, { netz: N, atem })).finally(() => (da = true));
        holt.catch(() => {}); // (told below)
        await vorab(h, () => !da);
        L = await holt;
        zahl = { ...N.zahl };
        if (L && L.ganz) await lage.schreib(id, L);
      }
      return baue(
        L || { hoehen: [], grob: null, fein: null, kiste: null, wiesen: 0.35, reihen: [] },
        L ? 'echt' : 'leer',
        h,
        zahl
      );
    }
    // another day: whoever asks while it paints gets the last day asked for
    async function neu(d) {
      will = d;
      if (!bilder || malt) return malt;
      malt = (async () => {
        let t = 0;
        do {
          const T = await farben(bilder, rand, (t = will));
          if (t === will) sende({ art: 'tag', farben: T, wald: wald(t), tag: t }, T.map(a => a.buffer)); // prettier-ignore
        } while (t !== will);
      })().finally(() => (malt = null));
      return malt;
    }
    return { los, tag: neu };
  }
  return { mach, boden, see, ufer, STUFEN };
})();
