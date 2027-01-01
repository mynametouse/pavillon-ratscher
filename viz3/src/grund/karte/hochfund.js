// ===================== planer: what the photo shows and what was measured from the air, together (HOCHFUND) =====================
// The page's third step looks for trees on the photo (baeume_finde.js). Where a state measures its surface from the air, the heights know better: the laser sees the bare crown,
// the hedge in the shade and the shed no map has, and says how tall they are. Here both lists become one.
//   HOCHFUND.fuer(paket, { pixel, holen }) → a promise that never fails: { R, land, tag } | null         the heights of the property and 45 m around it (oberflaeche.js)
//   await HOCHFUND.finde(bild | null, o, hoch, { ort, sucht, spitze, geduld }) → the finds, as BAEUME.finde gives them (o as well), with
//       .kahl      the trees are bare on the photo, only evergreens are sure (never where the laser saw their crowns)
//       .quelle    where the heights are from, for paket.quellen (missing where there are none), and .satz: a line about them for the panel, if anything came of them
//       .krone(x, y, typ, k) → the crown under a click: the measured one, else k (the photo's) with the height that was measured there
//       Throws only when there is neither a photo nor heights. hoch: the promise of fuer(); it is waited for a few seconds, not for ever
//   A find out of the heights has quelle: 'hoehen'. gemessen: its height was measured – the year the laser flew, true: some year, 'bild': reckoned from the state's photos;
//   geschaetzt: true – it was not. A photo's find can have a measured height, too.
//   laser: the laser's tree stands for the photo's; where nothing stands the photo has seen a lawn or a shadow, however sure it is; on something tall that is no crown only a sure find of the photo
//   stays (looked at in public gardens in Saxony: both sure ones were right, six of eight unsure ones wrong).   bild: heights reckoned from photos of early spring miss much
//   of what is bare: that nothing is there says nothing, what is there makes a find surer; of the measured height and the usual one the greater is nearer to the truth.
import { GBFORM } from '../../gbau/gb_form.js';
import { BAEUME } from '../baeume/baeume_finde.js';
import { FUNDEREIN } from '../baeume/funde_rein.js';
import { T } from '../grund_text.js';
import { LAND } from './laender.js';
import { OBERFLAECHE } from './oberflaeche.js';
import { STREIFEN } from './streifen.js';
import { WIPFEL } from './wipfel.js';
export const HOCHFUND = (() => {
  const { min, max, hypot, floor, ceil, round } = Math,
    UM = 45, // m around the property: as far as the neighbours' trees are drawn (funde_rein.js)
    WEIT = 260, // m: larger the piece does not become for their sake
    GEDULD = 8, // s
    NAH = 12, // m: so near to the property a tall tree is asked about …
    FRAGEN = 12, // … so many of them …
    SPITZE = 5, // … and so many seconds waited for the answers
    NACHBARN = 90,
    HOCH = 5, // m: no bush is taller …
    TIEF = 3.5, // … and what is lower most people do not call a tree; the page turns one into the other
    HECKE = 4.5, // m: no hedge is taller
    NICHTS = 0.3, // m: lower than that nothing stands there
    r1 = v => round(v * 10) / 10,
    r2 = v => round(v * 100) / 100,
    hoechstens = (p, s) => Promise.race([p, new Promise(ok => setTimeout(ok, s * 1000, null))]);

  async function fuer({ ort, grenze }, wie = {}) {
    if (!OBERFLAECHE.fuer(ort.bundesland || LAND.bei(ort.lon, ort.lat, 0.05)[0])) return null;
    const [x0, x1, y0, y1] = GBFORM.kasten(grenze),
      um = max(10, min(UM, (WEIT - max(x1 - x0, y1 - y0)) / 2));
    try {
      const [R, tag] = await Promise.all([
        OBERFLAECHE.hole({ ort, kasten: [x0 - um, y0 - um, x1 + um, y1 + um] }, wie),
        OBERFLAECHE.tag(ort, wie),
      ]);
      return R && { R, land: R.land, tag };
    } catch (e) {
      console.info('planer: no heights from the air:', String((e && e.message) || e));
      return null;
    }
  }

  // ---------------- the heights at a place ----------------
  const bei = (R, x, y) => {
    const u = floor((x - R.x0) / R.m),
      v = floor((R.y1 - y) / R.m);
    return u >= 0 && v >= 0 && u < R.b && v < R.h ? R.H[v * R.b + u] : NaN;
  };
  // the greatest height within r metres | null: not known
  function stand(R, x, y, r) {
    let hoch = 0,
      n = 0,
      ohne = 0;
    for (let v = -r; v <= r; v += R.m)
      for (let u = -r; u <= r; u += R.m) {
        if (hypot(u, v) > r) continue;
        const z = bei(R, x + u, y + v);
        n++;
        if (z > hoch) hoch = z;
        else if (!(z === z)) ohne++;
      }
    return ohne > 0.4 * n ? null : hoch;
  }
  const strecke = L => {
    const P = [];
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      for (let t = 0.25; t < l; t += 0.5) P.push([a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l]);
    }
    return P;
  };
  // along a hedge: { voll: the part of it where something stands, hoehe: how high it is there, as a rule } | null: not known
  function entlang(R, d) {
    const Z = strecke(d.linie).map(p => stand(R, ...p, (d.breite || 1) / 2 + 0.4)),
      W = Z.filter(z => z !== null),
      H = W.filter(z => z > NICHTS).sort((a, b) => a - b);
    return W.length < 0.6 * Z.length || !W.length ? null : { voll: H.length / W.length, hoehe: H.length ? H[H.length >> 1] : 0 }; // prettier-ignore
  }
  // do the heights know the property at all? (a service can have an empty day)
  function kennt(R, G) {
    const [x0, x1, y0, y1] = GBFORM.kasten(G),
      s = max(R.m, (x1 - x0) / 40, (y1 - y0) / 40);
    let n = 0,
      da = 0;
    for (let y = y0; y <= y1; y += s) for (let x = x0; x <= x1; x += s) (n++, bei(R, x, y) > -5 && da++);
    return da > 0.6 * n;
  }

  // ---------------- both lists become one ----------------
  // in cells of a metre a third of the crowns are missed, the small ones first (wipfel.js, measured)
  const genauGenug = R => R.m <= 0.5;
  const pflanze = d => d.typ !== 'hecke' && d.krone > 0,
    weg = (a, b) => hypot(a.x - b.x, a.y - b.y),
    // the same tree: near as in funde_rein.js, or the photo's middle lies well within the measured crown
    gleich = (k, p) => weg(k, p) < max(0.35 * ((k.krone + p.krone) / 2) + 0.5, 0.45 * k.krone),
    gleicheHecke = (h, p) => {
      const S = strecke(p.linie);
      return S.filter(q => STREIFEN.abstand(h.linie, ...q) < (h.breite + (p.breite || 1)) / 2 + 0.6).length > 0.5 * S.length; // prettier-ignore
    },
    surer = (d, s) => ({ ...d, sicher: r2(min(0.95, s)) }),
    // how much likelier a find of the photo is where heights reckoned from photos show a crown as well, or at least that something stands there (it may be a lorry, or the next tree’s rim)
    KRONE = 6,
    ETWAS = 3,
    mehr = (s, f) => (f * s) / (f * s + 1 - s);
  function zusammen(P, W, { R, gemessen }) {
    const laser = R.art === 'laser',
      genau = genauGenug(R),
      G = W.baeume.map(k => ({ ...k })),
      HE = W.hecken.map(h => ({ typ: 'hecke', ...h, quelle: 'hoehen', gemessen })),
      raus = [],
      hoehe = z => ({ hoehe: r1(z), gemessen });
    for (const p of P) {
      if (pflanze(p)) {
        const K = G.filter(k => gleich(k, p)),
          z = stand(R, p.x, p.y, max(0.8, (laser ? 0.35 : 0.45) * p.krone));
        if (laser && K.length) {
          const k = K.sort((a, b) => weg(a, p) - weg(b, p))[0];
          k.sicher = min(0.95, max(k.sicher, p.sicher) + 0.08);
        } else if (laser && z !== null) {
          // something that is no crown: something low, a roof, a car – or, in coarse cells, a crown they have missed
          const klein = !genau && z > 1.5;
          if ((klein || p.sicher >= 0.5) && z > NICHTS && !W.haeuser.some(h => GBFORM.abstand(h.grundriss, p.x, p.y) > -0.5))
            raus.push({ ...surer(p, z < 1 ? 0.4 : klein ? max(0.5, p.sicher) : p.sicher), ...hoehe(z), typ: z < TIEF ? 'strauch' : z > HOCH ? 'baum' : p.typ }); // prettier-ignore
        } else if (!laser && (K.length || z > 1.5)) {
          const hoch = max(z || 0, ...K.map(k => k.hoehe));
          raus.push({ ...surer(p, mehr(p.sicher, K.length ? KRONE : ETWAS)), ...(hoch > p.hoehe && { ...hoehe(hoch), typ: hoch > HOCH ? 'baum' : p.typ }) }); // prettier-ignore
          for (const k of K) G.splice(G.indexOf(k), 1);
        } else raus.push(p);
      } else if (p.linie) {
        const h = HE.find(h => gleicheHecke(h, p)),
          e = h ? null : entlang(R, p);
        if (h) h.sicher = r2(min(0.95, max(h.sicher, p.sicher) + 0.08));
        // (tall crowns above it: the photo shows their shade)
        else if (e && e.voll > 0.6 && !(laser && e.hoehe >= HECKE))
          raus.push({ ...surer(p, p.sicher + 0.1), ...(e.hoehe < HECKE && (laser || e.hoehe > p.hoehe) && hoehe(e.hoehe)) }); // prettier-ignore
        else if (e && laser) e.voll > 0.3 && p.sicher >= 0.5 && raus.push(surer(p, 0.4));
        else raus.push(p);
      } else raus.push(p);
    }
    for (const { offen: _, orte: _o, geschaetzt, ...k } of G)
      raus.push({
        ...k,
        typ: k.hoehe < TIEF ? 'strauch' : 'baum',
        // of a bare tree the photos leave a piece: its crown is wider. Nobody is sure of what only those heights show (three of twelve were trees, in three public places)
        ...(!laser && { krone: r1(max(k.krone, min(8, 0.3 * k.hoehe))), sicher: k.hoehe >= 5 && k.krone >= 3 ? 0.45 : 0.3 }), // prettier-ignore
        quelle: 'hoehen',
        ...(geschaetzt ? { geschaetzt } : { gemessen }),
      });
    return [
      ...raus,
      ...HE,
      ...W.haeuser.map(h => ({ typ: 'haus', funktion: 'schuppen', ...h, quelle: 'hoehen', gemessen })),
    ];
  }

  // the neighbours' small bushes nobody sees from the garden, and of the rest the tall and near ones
  function nachbarn(L, G) {
    const A = L.filter(d => d.quelle === 'hoehen' && pflanze(d)).map(d => [-GBFORM.abstand(G, d.x, d.y), d]).filter(([w]) => w > 1.5), // prettier-ignore
      ohne = new Set(A.filter(([w, d]) => d.hoehe < 0.25 * w + 1).map(([, d]) => d)),
      R = A.filter(([, d]) => !ohne.has(d)).sort((p, q) => q[1].hoehe / (q[0] + 5) - p[1].hoehe / (p[0] + 5));
    for (const [, d] of R.slice(NACHBARN)) ohne.add(d);
    return L.filter(d => !ohne.has(d));
  }

  // the crown under a click of the person: k is what the photo shows there
  function kroneBei(R, K, gemessen, x, y, typ, k) {
    const strauch = typ === 'strauch',
      wo = c => hypot(c.x - x, c.y - y) / c.krone,
      [c] = K.filter(c => wo(c) < 0.55 && !(strauch && c.hoehe > HOCH)).sort((a, b) => wo(a) - wo(b)),
      z = c || !k ? 0 : stand(R, k.x, k.y, max(0.6, 0.4 * k.krone));
    if (c) return { x: c.x, y: c.y, krone: c.krone, hoehe: c.hoehe, ...(!c.geschaetzt && { gemessen }) };
    if (!(z > 0.5) || (strauch && z > HOCH) || (R.art !== 'laser' && z < (k.hoehe || 0))) return k;
    return { ...k, hoehe: r1(z), gemessen };
  }

  async function finde(
    bild,
    o,
    hoch,
    { ort, sucht = BAEUME.finde, spitze = OBERFLAECHE.spitze, geduld = GEDULD } = {}
  ) {
    const [P, H] = await Promise.all([bild ? sucht(bild, o) : null, hoechstens(hoch, geduld)]);
    if (!H || !kennt(H.R, o.grenze)) {
      if (!P) throw new Error('no picture');
      return P;
    }
    const laser = H.R.art === 'laser',
      jahr = +(/(\d{4})\D*$/.exec(H.tag || '') || [])[1],
      gemessen = laser ? jahr || true : 'bild',
      // (what an earlier look suggested and nobody said yes to is looked for again)
      haeuser = (o.haeuser || []).filter(h => h.quelle !== 'hoehen' || h.sicher === 1),
      W = WIPFEL.finde(H.R, { haeuser, grenze: o.grenze }),
      hohe = W.baeume.filter(k => k.offen).map(k => [GBFORM.abstand(o.grenze, k.x, k.y), k]).sort((a, b) => b[0] - a[0]); // prettier-ignore
    for (const [, k] of hohe)
      Object.assign(k, { hoehe: max(k.hoehe, FUNDEREIN.hoehe('baum', k.krone)), geschaetzt: true });
    // a browser asks six at a time: the fewer places, the more trees there are, and two for a neighbour's
    const nah = hohe.filter(([d]) => d > -NAH).slice(0, FRAGEN),
      hier = nah.filter(([d]) => d > 0).length,
      je = max(3, min(5, floor(30 / hier)));
    await hoechstens(
      Promise.all(
        nah.map(async ([d, k]) => {
          const z = await Promise.resolve(spitze(ort, k.orte.slice(0, d > 0 ? je : 2), { m: H.R.m })).catch(() => null);
          if (z > 14) (Object.assign(k, { hoehe: r1(z) }), delete k.geschaetzt);
        })
      ),
      SPITZE
    );
    const L = nachbarn(zusammen(P || [], W, { R: H.R, gemessen }), o.grenze);
    L.kahl = !(laser && genauGenug(H.R)) && !!(P && P.kahl);
    L.krone = (x, y, typ, k) => kroneBei(H.R, W.baeume, gemessen, x, y, typ, k);
    L.quelle = OBERFLAECHE.quelle(H.land, H.tag);
    if (L.some(d => d.quelle === 'hoehen' || d.gemessen))
      L.satz = !laser
        ? T('Viele Höhen sind aus Luftbildern berechnet.')
        : jahr
          ? T('Höhen {jahr} vom Flugzeug aus gemessen.', {
              jahr: String(jahr),
            })
          : T('Höhen vom Flugzeug aus gemessen.');
    return L;
  }
  return { fuer, finde, zusammen };
})();
