// ===================== entwurf 4q: what an allotment is put together from (ENTPARTEILE, pure) =====================
// Beds, rows, a pond, a seat, the yard with the compost: the parts the seventeen ground plans (entwurf_schreber_plaene.js) are made of, and the rules all of them share.
// A bed is as wide as an arm reaches from both sides, 1,20 m, with a way of 45 cm to the next; what is wider has a way through it. Nothing stands in the way from the gate to the hut.
//   E, the room it is drawn in (entwurf_schreber.js zimmer): { z: the tools of ENTZEICHNER.an, w, d, b, xw, xl, xr: the way, its middle and both its edges, G: the gate in the frame, durch: does the
//     way lead on to it, alt: the way is there already, ter: the edge of the terrace, staemme: old trunks [x, y, r], baum: [] spots for a new tree, sitze: [] where one sits }
//     x to the right, y away from the terrace; the wider side is left of the way
//   ENTPARTEILE.stapel(E, [x0, x1], [y0, y1], parts)   lays parts one behind the other: what does not fit stays away, and they change places where a trunk or the sun wants it
import { GBFORM } from '../gbau/gb_form.js';
import { ENTTEILE } from './entwurf_klein_teile.js';
import { ENTSCHNITT } from './entwurf_schnitt.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTPARTEILE = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100,
    komma = v => String(r1(v)).replace('.', ','),
    T = ENTWORTE.T,
    { MOEBEL, DUNKEL, GEMUESE, feuerGeht, stelle, sonneSatz, abendSatz } = ENTTEILE,
    GANG = 0.45, // (the way between two beds: a foot and a watering can)
    TEICH = 7.9, // (m²: what Hannover and Frankfurt allow)
    SONNE = 6.5, // (hours vegetables want)
    TOENE = ['#7fb04a', '#5f9a4e', '#a6bf5c', '#c9705a', '#8fae6a', '#6d8f3f'];
  // ---------------- outlines, in the frame of a room ----------------
  const kasten = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
    kreis = (x, y, r, n = 28) => oval(x, y, r, r, n),
    oval = (x, y, a, b, n = 32) => Array.from({ length: n }, (_, i) => [x + a * Math.cos((i / n) * 2 * Math.PI), y + b * Math.sin((i / n) * 2 * Math.PI)]), // prettier-ignore
    eck = P => P.map(p => [p[0], p[1], 1]),
    weich = P => P.map(p => [p[0], p[1]]),
    inhalt = P => Math.abs(GBFORM.inhalt(P)),
    ohne = (P, ...Q) => ENTSCHNITT.ohneAlle(weich(P), Q.filter(Boolean).map(weich)).filter(p => inhalt(p) > 0.5).map(eck), // prettier-ignore
    als = (E, n) => (E.Z.raum[n] ? (E.Z.raum[n + '2'] ? n + '3' : n + '2') : n),
    // old trunks in a box, luft metres round it
    stamm = (E, K, luft = 0) => E.staemme.filter(([x, y]) => x > K[0] - luft && x < K[2] + luft && y > K[1] - luft && y < K[3] + luft), // prettier-ignore
    // what a field says over a box, on average
    mittel = (f, K) => {
      let s = 0;
      for (const i of [0.2, 0.5, 0.8]) for (const j of [0.2, 0.5, 0.8]) s += f(K[0] + (K[2] - K[0]) * i, K[1] + (K[3] - K[1]) * j); // prettier-ignore
      return s / 9;
    };
  // ---------------- what a garden is made of ----------------
  const NAME = { gemuese: 'Gemüsebeet', bauern: 'Blumen zum Schneiden', kraeuter: 'Kräuter', essbar: 'Erdbeeren und Rhabarber', rosen: 'Rosen', lavendel: 'Lavendel', stauden: 'Staudenbeet', falter: 'Blüten für Falter', weiss: 'Weiße Blüten', graeser: 'Gräser', praerie: 'Präriestauden', steingarten: 'Polster und Kräuter', feucht: 'Feuchte Stauden', schatten: 'Farn und Funkien' }; // prettier-ignore
  // (the first of them is the kitchen garden the plan speaks of: entwurf_guete.js, entwurf.js)
  const kueche = (E, f) => {
    f.fertig = true;
    if (!E.Z.raum.kueche) E.Z.raum.kueche = f;
  };
  // a bed in the ground. Too dark for what was meant: what does grow there.
  //   kante: with a low clipped edge round it   drin: f, it lies in the middle of that lawn or gravel   rand: 'stein' | 'holz' what holds its earth
  function beet(E, P, was, q = {}) {
    const [x, y] = GBFORM.mitte(P),
      h = E.z.sonne(x, y),
      art = h < DUNKEL && was !== 'feucht' ? 'schatten' : was === 'gemuese' && h < GEMUESE ? 'essbar' : was,
      meint = art === was || (was === 'gemuese' && art === 'essbar'),
      f = E.z.flaeche({ id: q.kante ? 'parterre' : q.id || 'beet-' + was, art: 'beet', beet: true, pflanzung: art, name: (meint && q.name) || NAME[art] || 'Beet', ...(q.kurz && meint && { kurz: q.kurz }), ...(q.still && { still: true }), ...(q.drin && { drin: true, drueber: true }), ...(q.rand && { rand: q.rand }), ...(q.raum && { raum: als(E, q.raum) }), P: P[0].length > 2 || q.rund ? P : eck(P), grund: q.grund || '' }); // prettier-ignore
    if (q.drin) (q.drin.loecher = q.drin.loecher || []).push(E.z.dichtP(f.P).map(p => [p[0], p[1]]));
    if (was === 'gemuese') kueche(E, f);
    return f;
  }
  // one box of planks, or one bed in the earth
  function kiste(E, K0, farbe, q = {}) {
    const { z, Z, F } = E,
      u = Math.abs(F.q[0]) > 0.5,
      // (mit: the same bed with other edges, for what somebody asks for later: weiche)
      bau = K => ({ kasten: !q.boden, P: z.umriss(z.rechteck(...K)), m: z.p((K[0] + K[2]) / 2, (K[1] + K[3]) / 2), w: r2(u ? K[2] - K[0] : K[3] - K[1]), d: r2(u ? K[3] - K[1] : K[2] - K[0]), farbe: TOENE[farbe % TOENE.length], pflanzung: q.was || 'gemuese', K, rein: z.rein, mit: bau }), // prettier-ignore
      lege = K => {
        const r = bau(K);
        (Z.klein.reihen = Z.klein.reihen || []).push(r);
        return r;
      };
    if (q.boden) return lege(K0);
    // (planks throw a shadow: a long box lies north to south, one that lies across the sun becomes two short ones. And nobody reaches over more than a metre and a quarter)
    let [x0, y0, x1, y1] = K0;
    if (Math.min(x1 - x0, y1 - y0) > 1.28) x1 - x0 < y1 - y0 ? ([x0, x1] = [(x0 + x1) / 2 - 0.625, (x0 + x1) / 2 + 0.625]) : ([y0, y1] = [(y0 + y1) / 2 - 0.625, (y0 + y1) / 2 + 0.625]); // prettier-ignore
    const quer = x1 - x0 >= y1 - y0,
      [l, b] = quer ? [x1 - x0, y1 - y0] : [y1 - y0, x1 - x0],
      n = l > 1.4 * b && Math.abs(z.himmel(90)[quer ? 0 : 1]) > 0.85 ? Math.ceil((l + GANG) / (1.6 * b + GANG)) : 1,
      t = (l - (n - 1) * GANG) / n;
    return Array.from({ length: n }, (_, i) => lege(quer ? [x0 + i * (t + GANG), y0, x0 + i * (t + GANG) + t, y1] : [x0, y0 + i * (t + GANG), x1, y0 + i * (t + GANG) + t])).pop(); // prettier-ignore
  }
  // beds in a box of this room give way, with a foot's breadth round it: each keeps its longer piece, or goes where that is not worth a bed
  function weiche(E, [x0, y0, x1, y1], luft = GANG) {
    const { klein } = E.Z,
      ecken = [[x0 - luft, y0 - luft], [x1 + luft, y1 + luft]].map(p => E.z.p(...p)); // prettier-ignore
    klein.reihen = (klein.reihen || []).flatMap(r => {
      const [a, b] = ecken.map(r.rein),
        [l, u, h, o] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])],
        K = r.K;
      if (l >= K[2] - 0.01 || h <= K[0] + 0.01 || u >= K[3] - 0.01 || o <= K[1] + 0.01) return [r];
      const N = [[K[0], K[1], l, K[3]], [h, K[1], K[2], K[3]], [K[0], K[1], K[2], u], [K[0], o, K[2], K[3]]] // prettier-ignore
          .filter(q => Math.min(q[2] - q[0], q[3] - q[1]) > 0.6 && (q[2] - q[0]) * (q[3] - q[1]) > 0.9)
          .sort((p, q) => (q[2] - q[0]) * (q[3] - q[1]) - (p[2] - p[0]) * (p[3] - p[1]))[0],
        neu = N && { ...r.mit(N), auf: r.auf };
      if (r.auf) {
        r.auf.loecher = r.auf.loecher.filter(q => q !== r.loch);
        if (neu) r.auf.loecher.push((neu.loch = neu.P.map(p => [p[0], p[1]])));
      }
      return neu ? [neu] : [];
    });
  }
  // rows of vegetables. laengs: along the garden, else across it, so that every way between two beds begins at the garden's own
  //   kasten: in frames of planks, knee-high, else in the ground      gras: mown grass between them instead of bark
  function reihen(E, x0, y0, x1, y1, q = {}) {
    const { z } = E,
      kasten = q.kasten || !!E.W.hochbeet, // (who does not like to bend down gets them in frames)
      kopf = q.laengs ? (q.kopf ?? 0.5) : 0, // (lengthwise one needs a way across to get in between)
      [lang, quer] = q.laengs ? [y1 - y0 - kopf, x1 - x0] : [x1 - x0, y1 - y0],
      // (as few as an arm reaches across; where there is no room for one more they are a little narrower)
      breit = kasten ? 1.25 : 1.36,
      n0 = Math.max(1, Math.ceil((quer + GANG) / (breit + GANG))),
      n = n0 > 1 && (quer - (n0 - 1) * GANG) / n0 < 0.78 ? n0 - 1 : n0,
      b = Math.min(breit, (quer - (n - 1) * GANG) / n),
      takt = n > 1 ? (quer - b) / (n - 1) : 0,
      q0 = n > 1 ? 0 : (quer - b) / 2,
      m = Math.max(1, Math.ceil((lang + 0.5) / 4.5)), // (four metres: what a box of planks holds together, and nobody likes to walk further round one)
      l = (lang - (m - 1) * 0.5) / m,
      h = mittel(z.sonne, [x0, y0, x1, y1]),
      was = [].concat(q.was || (h < GEMUESE ? 'essbar' : 'gemuese')),
      f = z.flaeche({ id: 'kueche', art: q.gras ? 'rasen' : 'kueche', name: q.name || 'Gemüsebeete', ...(q.kurz && { kurz: q.kurz }), ...(q.still && { still: true }), ...(q.drueber && { drueber: true }), P: z.rechteck(x0, y0, x1, y1), grund: !q.grund ? '' : n * m < 2 && /\{n\}/.test(String(q.grund)) ? T('Ein Beet, 1,20 m breit: So erreicht man von beiden Seiten die Mitte.') + sonneSatz(Math.round(h)) : q.grund(n * m, Math.round(h)) }); // prettier-ignore
    kueche(E, f);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [a, c] = [q0 + i * takt, j * (l + 0.5)];
        let K = q.laengs ? [x0 + a, y0 + kopf + c, x0 + a + b, y0 + kopf + c + l] : [x0 + c, y0 + a, x0 + c + l, y0 + a + b]; // prettier-ignore
        // (round an old trunk: the longer piece beside it is the bed)
        for (const t of stamm(E, K, 0.4)) {
          const s = q.laengs ? 1 : 0,
            [vor, nach] = [t[s] - 0.5 - K[s], K[s + 2] - t[s] - 0.5];
          K = K.slice();
          if (vor > nach) K[s + 2] = t[s] - 0.5;
          else K[s] = t[s] + 0.5;
        }
        if (K[2] - K[0] < 0.6 || K[3] - K[1] < 0.6) continue;
        const r = kiste(E, K, i * 2 + j + (q.ton || 0), { boden: !kasten, was: was[(i + j) % was.length] });
        // (a bed in the earth is a hole in the bark round it)
        if (!kasten) ((r.auf = f), (f.loecher = f.loecher || []).push((r.loch = r.P.map(p => [p[0], p[1]]))));
      }
    return f;
  }
  // laid into a lawn or a border: that one keeps clear of it (but not of a box of sand that stands in the grass)
  function stanze(E, f) {
    if (!f || !f.P || f.imRasen) return f;
    const Q = E.z.dichtP(f.P).map(p => [p[0], p[1]]),
      m = GBFORM.mitte(Q);
    for (const g of E.Z.flaechen) {
      if (g === f || !g.P || !(/^(wiese|rasen|beet)$/.test(g.art) || g === E.Z.raum.mitte || (g.art === 'kueche' && g.m2 > f.m2))) continue; // prettier-ignore
      const P = E.z.dichtP(g.P);
      if (![m, ...Q].some(p => GBFORM.abstand(P, p[0], p[1]) > 0.02)) continue;
      (g.loecher = g.loecher || []).push(Q);
      if (g.belag === 'kies') (g.fest = g.fest || []).push(Q);
      // (what is left of a bed below half of it is an edge of flowers, and no place with a name)
      if (g.art === 'beet' && g.loecher.reduce((s, H) => s + GBFORM.inhalt(H), 0) > GBFORM.inhalt(P) / 2)
        g.still = true;
    }
    return f;
  }
  const rasen = (E, P, q = {}) => E.z.flaeche({ id: 'mitte', art: q.art || 'rasen', name: q.name || 'Rasen', ...(q.kurz && { kurz: q.kurz }), ...(q.still && { still: true }), ...(q.frei && { frei: true }), raum: als(E, 'mitte'), P, grund: q.grund || '' }); // prettier-ignore
  // a pond with a flat bank, never larger than the sites allow. drin: the meadow it lies in
  function teich(E, x0, y0, x1, y1, q = {}) {
    const { z, W } = E,
      [xm, ym, a, b] = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2];
    // (where others have their pond, small children have their sand: later the one becomes the other)
    if (W.kinder && !E.Z.raum.spiel && Math.min(a, b) >= 0.92 && Math.max(a, b) >= 1.05) {
      const [i, j] = [Math.min(a * (q.eckig ? 1 : 0.86), a > b ? 1.85 : 1.15), Math.min(b, a > b ? 1.15 : 1.85)],
        x = q.eckig ? xm - i : x0; // (a pond bends away from the way beside it, a box has to step back from it)
      return stanze(
        E,
        spielplatz(E, x, ym - j, x + 2 * i, ym + j, { spaeter: true, imRasen: !!q.drin && q.drin.art === 'rasen' })
      );
    }
    if (W.kinder || W.ohneWasser) return quelle(E, xm, ym);
    const P = q.eckig ? kasten(x0, y0, x1, y1) : [[-1, 0.1], [-0.72, -0.72], [0, -1], [0.62, -0.82], [1, -0.18], [0.86, 0.55], [0.3, 0.8], [-0.2, 0.72], [-0.7, 0.86]].map(([i, j]) => [xm + a * i, ym + b * j]), // prettier-ignore
      // (scaled to what is allowed: by its length where it is long, so that it keeps its breadth)
      m0 = inhalt(q.eckig ? P : GBFORM.kurve(P, true, 0.2)),
      k = Math.min(1, TEICH / m0),
      [kx, ky] = a > 1.4 * b ? [Math.max(k, Math.sqrt(k) * 0.8), Math.min(1, k / Math.max(k, Math.sqrt(k) * 0.8))] : b > 1.4 * a ? [Math.min(1, k / Math.max(k, Math.sqrt(k) * 0.8)), Math.max(k, Math.sqrt(k) * 0.8)] : [Math.sqrt(k), Math.sqrt(k)], // prettier-ignore
      Q = P.map(p => [xm + (p[0] - xm) * kx, ym + (p[1] - ym) * ky, ...(q.eckig ? [1] : [])]),
      m2 = inhalt(q.eckig ? Q : GBFORM.kurve(Q, true, 0.2));
    if (q.drin) (q.drin.loecher = q.drin.loecher || []).push(z.dichtP(z.umriss(Q)).map(p => [p[0], p[1]]));
    return Object.assign(z.flaeche({ id: 'wasser', art: 'wasser', name: q.name || 'Kleiner Teich', raum: 'wasser', drueber: true, P: Q, grund: q.grund(komma(m2)) }), { fertig: true, xy: [xm - a * kx, ym - b * ky, xm + a * kx, ym + b * ky] }); // prettier-ignore
  }
  function quelle(E, x, y) {
    E.z.sache('quellstein', 'Quellstein', x, y, 1, 1, 0, -1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle', grund: T('Wasser, das man hört, ohne ein Becken: Mit kleinen Kindern im Garten ist das die sichere Art.') }); // prettier-ignore
    E.Z.raum.quelle = { id: 'quelle', art: 'beet', name: 'Quellstein', m: E.z.p(x, y) };
    return null;
  }
  // ---------------- where one sits ----------------
  // (an open fire is not wanted in most colonies, embers in a grill are)
  const EIGEN = {
    grill: (E, S) => {
      const y = S.rueck(1.9) - 0.5;
      for (const s of [-1, 1]) stelle(E, S, 'lehnsessel', 'Sessel', [[S.x + s * 0.62, y, -s * 0.25, -1], [S.x + s * 0.5, y, 0, -1]]); // prettier-ignore
      stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[S.x, y - 1.05], [S.x + 0.1, y - 0.95]]); // prettier-ignore
      stelle(E, S, 'grill', 'Grill', [[S.x + S.b / 2 - 0.62, S.y - 0.35, -1, 0], [S.x + S.b / 2 - 0.7, S.y - 0.55, -1, 0], [S.x - S.b / 2 + 0.62, S.y - 0.35, 1, 0]]); // prettier-ignore
      stelle(E, S, 'laternen-gruppe', 'Laternen', [[S.x - S.b / 2 + 0.55, S.y - 0.2], [S.x - S.b / 2 + 0.65, S.y - 0.5], [S.x + S.b / 2 - 0.55, S.y + 0.2]]); // prettier-ignore
    },
    deck: (E, S) => {
      const y = S.rueck(1.6) - 0.5;
      for (const s of S.b > 2.3 ? [-0.55, 0.55] : [0]) stelle(E, S, 'fellsessel', 'Sessel mit Fell', [[S.x + s, y, -s * 0.3, -1]]); // prettier-ignore
      stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[S.x, y - 1], [S.x + 1.35, y]]); // prettier-ignore
      stelle(E, S, 'laternen-gruppe', 'Laternen', [[S.x + S.b / 2 - 0.45, y + 0.2], [S.x - S.b / 2 + 0.45, y + 0.2], [S.x + S.b / 2 - 0.45, S.y0 + 0.3]]); // prettier-ignore
    },
  };
  // (said with every bowl: whether an open fire is allowed differs from site to site)
  const feuerSatz = (E, m) => T('Eine Feuerschale auf festem Grund, {n} m von der Laube. Ob offenes Feuer erlaubt ist, steht in der Gartenordnung: Manche Anlagen lassen nur den Grill zu.', { n: Math.round(E.z.feld(E.L.dH, ...m)) }); // prettier-ignore
  // the box x0 … y1. nach: what one looks at, 'haus', or 'rechts' and 'links' across the garden: the back to the other side
  function sitz(E, x0, y0, x1, y1, q = {}) {
    let [z, a, c, b, e] = [E.z, x0, y0, x1, y1];
    if (q.nach === 'rechts' || q.nach === 'links') {
      const s = q.nach === 'rechts';
      z = ENTZEICHNER.an(E.Z, { o: E.z.p(s ? x1 : x0, 0), q: E.F.a, a: s ? E.F.q.map(v => -v) : E.F.q, w: y1, d: x1 - x0 }); // prettier-ignore
      [a, c, b, e] = [y0, 0, y1, x1 - x0];
    }
    const [w, t, xm, ym] = [b - a, e - c, (a + b) / 2, (c + e) / 2],
      r = Math.min(w, t) / 2,
      rund = q.rund && r > 1.05,
      P = rund ? z.oval(xm, ym, r, r, 20) : z.rechteck(a, c, b, e),
      f = z.flaeche({ id: 'ziel', art: 'platz', belag: q.belag || E.K.belag.platz, name: q.name || 'Sitzplatz', kurz: q.kurz || q.name || 'Sitzplatz', raum: q.raum || als(E, 'ziel'), drueber: true, P, grund: (q.grund || '') + abendSatz(Math.round(z.abend(xm, ym))) }); // prettier-ignore
    f.fertig = true;
    // (a fire was asked for: then it burns here, where there is room round it)
    const feuer = (E.W.fest || {}).feuer && !E.Z.raum.feuer && q.moebel !== 'tafel' && Math.min(w, t) > 2.25 && Math.max(w, t) > 2.6 && feuerGeht({ ...E, z }, xm, ym) && !z.feld(E.L.krone, xm, ym); // prettier-ignore
    if (feuer) ((E.Z.raum.feuer = f), (f.kurz = f.kurz === 'Bank' ? 'Feuer' : f.kurz), (f.grund = [f.grund, feuerSatz(E, E.z.rein(z.p(xm, ym)))].filter(Boolean).join(' '))); // prettier-ignore
    if (rund) f.r = r;
    if (q.drin) (q.drin.loecher = q.drin.loecher || []).push(z.dichtP(f.P).map(p => [p[0], p[1]]));
    const S = {
      x: xm, y: ym, b: rund ? 2 * r : w, t: rund ? 2 * r : t, r, rund, f,
      x0: rund ? xm - r : a, x1: rund ? xm + r : b, y0: rund ? ym - r : c, y1: rund ? ym + r : e,
      P: z.dichtP(z.umriss(P)),
      rueck: bb => (rund ? ym + Math.sqrt(Math.max(0, r * r - (bb / 2 + 0.04) ** 2)) : e) - 0.04,
    }; // prettier-ignore
    const E2 = { ...E, z, mitWeg: false, kette: null };
    (feuer ? MOEBEL.feuer : EIGEN[q.moebel] || MOEBEL[q.moebel || 'bank'])(E2, S);
    if (E2.kette) z.linie('lichterkette-frei', 'Lichterkette', E2.kette, 0.2, { kette: 'birnen', h: 2.6 }, { luft: true, farbe: '#e8c14f' }); // prettier-ignore
    E.sitze.push([x0, y0, x1, y1]);
    return f;
  }
  // ---------------- what stands there ----------------
  // sand of two square metres and a tent to play in, one behind the other or side by side: nothing of it higher than 1,50 m, all of it gone in an afternoon
  //   imRasen: it lies in the grass or on gravel, without a ground of its own    nah: metres from the terrace, said with it
  function spielplatz(E, x0, y0, x1, y1, q = {}) {
    const { z } = E,
      s = 1.4, // (no site asks for less)
      [b, t] = [x1 - x0, y1 - y0],
      quer = b > t,
      zelt = Math.max(b, t) > 3.2,
      [xm, ym] = [(x0 + x1) / 2, (y0 + y1) / 2],
      f = z.flaeche({ id: 'spiel', art: 'spiel', name: 'Sandplatz', raum: 'spiel', drueber: true, P: z.rechteck(x0, y0, x1, y1), grund: [zelt ? T('Ein Sandkasten und ein Spielzelt, nicht höher als 1,50 m und an einem Nachmittag wieder abgebaut: So wollen es die meisten Anlagen.') : T('Ein Sandkasten, an einem Nachmittag wieder abgebaut: So wollen es die meisten Anlagen.'), q.nah > 1 && T('Bis zur Terrasse sind es {m} m: Man sieht die Kinder vom Tisch aus.', { m: q.nah }), q.spaeter && T('Sind sie groß, wird aus der Sandgrube ein kleiner Teich.')].filter(Boolean).join(' ') }); // prettier-ignore
    ((f.fertig = true), (f.imRasen = !!q.imRasen));
    z.sache('sandkasten', 'Sandkasten', quer ? x0 + 0.95 : xm, quer ? ym : y0 + 0.9, s, s, 0, -1, { o: { w: s, d: s }, farbe: '#efdca2', bild: 'sand' }); // prettier-ignore
    if (zelt) z.ding('kinderzelt', 'Spielzelt', quer ? x0 + 2.75 : xm, quer ? ym : y0 + 2.6, ...(quer ? [0, -1] : [q.dx || 1, 0])); // prettier-ignore
    return f;
  }
  // (quer: the way under it runs across the garden)
  const bogen = (E, x, y, q = {}) => E.z.sonne(x, y) >= DUNKEL && E.z.sache('rosenbogen', q.name || 'Rosenbogen', x, y, r2(E.b + 0.5), 0.6, ...(q.quer ? [1, 0] : [0, -1]), { o: { w: r2(E.b + 0.5), d: 0.6, h: 2.4 }, farbe: q.farbe || '#d9788f', bild: 'bogen', ueber: true, ...(q.grund && { grund: q.grund }) }); // prettier-ignore
  const lavendel = (E, P, name = 'Lavendel am Weg') => E.z.linie('hecke-frei', name, P, 0.4, { hecke: 'lavendel', h: 0.45 }, { farbe: '#8f78b8' }); // prettier-ignore
  // the yard of the allotment: two boxes of compost, a barrel, a table to pot on. Behind the hut or in a far corner, a good metre from the neighbour
  function werk(E, x0, y0, x1, y1) {
    const { z } = E,
      b = Math.min(x1 - x0, 3.2),
      t = Math.min(y1 - y0, 2.3),
      [a, c] = [x1 - b, y1 - t],
      f = z.flaeche({ id: 'hof', art: 'hof', name: 'Kompost und Regentonnen', kurz: 'Kompost', raum: 'hof', P: z.rechteck(a, c, x1, y1), grund: T('Zwei Kammern für den Kompost, daneben zwei Tonnen für das Wasser vom Dach: Gießen und Umsetzen liegen nebeneinander.') }); // prettier-ignore
    f.fertig = true;
    E.Z.klein.werk = true;
    for (const [i, x] of [x1 - 0.62, x1 - 1.72].entries())
      if (x - 0.55 > a && !stamm(E, [x - 0.5, y1 - 1, x + 0.5, y1], 0.2).length) z.sache('kompost', 'Kompost', x, y1 - 0.5, 1, 0.9, 0, -1, { o: { w: 1, d: 0.9 }, farbe: i ? '#7d6244' : '#6f5236', bild: 'kompost' }); // prettier-ignore
    for (const y of [c + 0.35, c + 0.95]) if (b > 1.6 && y < y1 - 1.2) z.ding('regentonne', 'Regentonne', x1 - 0.35, y, -1, 0); // prettier-ignore
    return f;
  }
  // a greenhouse, as large as every site allows: a × b metres along x and y. Its door in the gable before which one can stand
  function glashaus(E, x, y, a, b) {
    const { z, Z } = E,
      { L, R, art, flaechen } = Z,
      [w, d] = [Math.min(a, b), Math.max(a, b)],
      vor = ([dx, dy]) => {
        const k = R.zelle(...z.p(x + dx * (a / 2 + 0.7), y + dy * (b / 2 + 0.7))),
          f = k >= 0 && art[k] && flaechen[art[k] - 1];
        if (k < 0 || !L.innen[k] || L.bau[k] || L.dH[k] < 0.6) return -9;
        return (f ? (f.art === 'beet' || f.art === 'wasser' ? -1 : 1.5) : 0) - 0.06 * Math.abs(x + dx - E.xw);
      },
      [dx, dy] = (a >= b ? [[1, 0], [-1, 0]] : [[0, -1], [0, 1]]).reduce((p, q) => (vor(q) > vor(p) ? q : p)); // prettier-ignore
    z.flaeche({ id: 'glasplatz', art: 'hof', name: 'Gewächshaus', still: true, drueber: true, P: z.rechteck(x - a / 2 - 0.08, y - b / 2 - 0.08, x + a / 2 + 0.08, y + b / 2 + 0.08), grund: '' }).fertig = true; // prettier-ignore
    return z.sache('gewaechshaus', 'Gewächshaus', x, y, w, d, dx, dy, { o: { w, d, h: 1.9 }, bau: true, farbe: '#cfe6ea', grund: T('Tomaten unter Glas, {m2} m² groß: Bis sechs erlauben die meisten Anlagen. Regen auf den Blättern macht Tomaten krank, hier bleiben sie trocken.', { m2: komma(w * d) }) }); // prettier-ignore
  }
  // tomatoes under their roof, side by side across the garden
  function stangen(E, x0, y0, x1, y1) {
    const { z } = E,
      n = Math.max(1, Math.floor((x1 - x0 + 0.2) / 2.1)),
      l = (x1 - x0) / n;
    z.flaeche({ id: 'stangen', art: 'kueche', name: 'Tomaten unter Dach', kurz: 'Tomaten', raum: 'stangen', P: z.rechteck(x0, y0, x1, y1), grund: T('Ein schmales Dach über den Tomaten: Regen auf den Blättern bringt die Braunfäule.') }).fertig = true; // prettier-ignore
    for (let i = 0; i < n; i++) if (!stamm(E, [x0 + l * i, y0, x0 + l * (i + 1), y1]).length) z.ding('tomatendach', 'Tomaten unter ihrem Dach', x0 + l * (i + 0.5), (y0 + y1) / 2, 0, -1); // prettier-ignore
  }
  // a round bed held by stones, with a slot one steps into (s: to which side it opens)
  function schluessel(E, x, y, r, s, was, q = {}) {
    if (stamm(E, [x - r, y - r, x + r, y + r], 0.3).length) return null;
    const P = kreis(x, y, r, 30).filter(p => !((p[0] - x) * s > 0 && Math.abs(p[1] - y) < 0.34)),
      // (the slot: in from the rim to the middle and out again)
      i = P.reduce((b, p, k) => (Math.hypot(p[0] - x - s * r, p[1] - y - s * 0.34) < Math.hypot(P[b][0] - x - s * r, P[b][1] - y - s * 0.34) ? k : b), 0), // prettier-ignore
      Q = [...P.slice(i), ...P.slice(0, i), [x + s * r * 0.9, y - s * 0.28, 1], [x - s * 0.05, y - s * 0.22, 1], [x - s * 0.05, y + s * 0.22, 1], [x + s * r * 0.9, y + s * 0.28, 1]]; // prettier-ignore
    return beet(E, Q, was, { rund: true, rand: 'stein', ...q });
  }

  // ---------------- parts one behind the other ----------------
  // { min, max, gew, lege(x0, y0, x1, y1), breit: so wide at least, weg: who goes first where there is too little depth (the highest), luft: planted before it, fest: it keeps its place,
  //   fern: what it costs to lie next to the terrace, sonne: hours of sun it wants, abend: does one sit there in the evening, stamm: what an old trunk in it costs (1 as a rule, 0: a lawn does not mind) }
  const teil = (min, max, gew, lege, q = {}) => ({ min, max, gew, lege, ...q });
  // where the way ends when no gate lies there: on a place to sit, t metres deep and b wide. → { K: its box or null, a, b: how deep the beds left and right of the way may go, w: how far the way }
  function schluss(E, t = 2.4, b = 3.2) {
    const { w, d, xl, xw, durch } = E;
    if (durch) return { K: null, a: d, b: d, w: d };
    // (on the narrow side and across the way, so that the wide side keeps its depth; else before the end of the whole garden)
    if (w - xl >= 2.6) return { K: [xl, d - t, Math.min(w, xl + b), d], a: d, b: d - t - 0.35, w: d - t + 0.05 };
    const x0 = clamp(xw - b / 2, 0, Math.max(0, w - b));
    return { K: [x0, d - t, Math.min(w, x0 + b), d], a: d - t - 0.35, b: d - t - 0.35, w: d - t + 0.05 };
  }
  function stapel(E, [x0, x1], [y0, y1], teile, luft = 0.7) {
    let A = teile.filter(q => q && x1 - x0 >= (q.breit ?? 1.1));
    const L0 = q => q.luft ?? luft,
      bedarf = A => A.reduce((s, q, i) => s + q.min + (i ? L0(q) : 0), 0),
      h = y1 - y0;
    while (A.length > 1 && bedarf(A) > h + 0.05) {
      const raus = A.reduce((p, q) => ((q.weg || 0) >= (p.weg || 0) ? q : p));
      A = A.filter(q => q !== raus);
    }
    if (!A.length || A[0].min > h + 0.4) return [];
    const t = new Map(A.map(q => [q, Math.min(q.min, h)]));
    let rest = h - bedarf(A);
    for (let r = 0; r < 12 && rest > 0.02; r++) {
      const O = A.filter(q => t.get(q) < q.max - 0.01),
        G = O.reduce((s, q) => s + q.gew, 0);
      if (!G) break;
      let weg = 0;
      for (const q of O) {
        const p = Math.min(q.max - t.get(q), (rest * q.gew) / G);
        t.set(q, t.get(q) + p);
        weg += p;
      }
      rest -= weg;
    }
    const mehr = A.length > 1 ? Math.min(0.6, Math.max(0, rest) / (A.length - 1)) : 0,
      orte = A => {
        let y = y0;
        return A.map((q, i) => {
          y += i ? L0(q) + mehr : 0;
          const e = { q, y0: y, y1: y + t.get(q) };
          y = e.y1;
          return e;
        });
      },
      // (in the order it is written, unless a trunk or the shade speaks against it)
      preis = B =>
        orte(B).reduce((s, { q, y0: ya, y1 }, i) => {
          const K = [x0, ya, x1, y1];
          return s + (q.fern && ya < y0 + 0.1 ? q.fern : 0) + 0.4 * Math.abs(i - A.indexOf(q)) + (q.stamm ?? 1) * 1.6 * stamm(E, K, 0.2).length + (q.sonne ? 0.7 * Math.max(0, q.sonne - mittel(E.z.sonne, K)) : 0) - (q.abend ? 0.5 * mittel(E.z.abend, K) : 0); // prettier-ignore
        }, 0);
    let best = A;
    if (A.length > 1 && A.length < 6)
      for (const B of reihenfolgen(A)) if (B.every((q, i) => !q.fest || A[i] === q) && preis(B) < preis(best) - 1e-6) best = B; // prettier-ignore
    const aus = orte(best);
    for (const e of aus) e.q.lege(x0, e.y0, x1, e.y1);
    return aus;
  }
  // a border along the way, in pieces with half a metre between them: [[planting, { name, kurz, grund }] …], the first of them nearest to the hut
  const saum = (E, x0, x1, y0, y1, was, luft = 0.45) => stapel(E, [x0, x1], [y0, y1], was.map(([w, q = {}], i) => teil(2, 6, 1, (a, c, b, e) => beet(E, kasten(a, c, b, e), w, { still: !q.name, ...(q.name && { raum: 'beet' }), ...q }), { weg: i, luft, breit: 0.9, sonne: w === 'gemuese' ? SONNE : 0 }))); // prettier-ignore
  // where the way has no narrow side and leads on to the gate: a bench beside it, and in its back a bed
  const nische = (E, was, bank, q = {}) =>
    teil(1.95, 2.2, 0.1, (a, y0, c, y1) => {
      const x = Math.max(a, c - 1.7);
      sitz(E, x, y0, c + 0.04, y1, { nach: 'rechts', ...bank });
      if (x - a > 0.9) beet(E, kasten(a, y0, x - 0.1, y1), was, { still: true });
    }, { breit: 1.7, luft: 0.35, abend: 1, stamm: 2, ...q }); // prettier-ignore
  const reihenfolgen = A => (A.length < 2 ? [A] : A.flatMap((a, i) => reihenfolgen([...A.slice(0, i), ...A.slice(i + 1)]).map(B => [a, ...B]))); // prettier-ignore

  // ---------------- ways ----------------
  // the way through a room, from the terrace to its end, and on to the gate where that lies there. The way of today, where it leads through the room: it stays
  function hauptweg(E, P, q = {}) {
    const { z, b, G, d, ter } = E,
      an = -0.03 - E.vor, // (where the terrace ends)
      w = { ...E.V.weg, ...q };
    if (E.alt) return E.alt.f;
    const mitte = clamp(P[0][0], ter[0] + b / 2 + 0.05, Math.max(ter[0] + b / 2 + 0.05, ter[1] - b / 2 - 0.05)),
      // (where two thirds of it lie before the terrace, that is enough to step out of)
      tx = Math.min(ter[1], P[0][0] + b / 2) - Math.max(ter[0], P[0][0] - b / 2) > 0.64 * b ? P[0][0] : mitte;
    let Q = P.map(p => [...p]);
    // (it begins on the terrace)
    if (Math.abs(tx - Q[0][0]) > 0.15)
      Q = w.weich ? [[tx, an], [tx + (Q[0][0] - tx) * 0.35, 0.75], ...Q.slice(1)] : [[tx, an], [tx, 0.85], [Q[0][0], 0.85], ...Q.slice(1)]; // prettier-ignore
    // (straight out of it, and only then in a bow)
    else Q = w.weich && Q[1][1] > 0.9 ? [[Q[0][0], an], [Q[0][0], 0.4], ...Q.slice(1)] : [[Q[0][0], an], ...Q.slice(1)]; // prettier-ignore
    if (G && !q.ende) {
      const l = Q[Q.length - 1],
        y = G[1] - 0.3;
      if (Math.abs(l[0] - G[0]) < 0.14) Q.push([l[0], y]);
      else if (w.weich) {
        // (held straight to the end of the room: a curve swings out before it turns, and the beds lie right beside it)
        if (Q.length > 1 && l[1] - Q[Q.length - 2][1] > 1.4) Q.splice(Q.length - 1, 0, [l[0], l[1] - 0.6]);
        Q.push([l[0] * 0.35 + G[0] * 0.65, d + (y - d) * 0.45], [G[0], y]);
      } else Q.push([l[0], d + 0.6], [G[0], d + 0.6], [G[0], y]);
    }
    // (points on one line are one piece)
    if (!w.weich) Q = Q.filter((p, i) => !i || i === Q.length - 1 || Math.abs((p[0] - Q[i - 1][0]) * (Q[i + 1][1] - p[1]) - (p[1] - Q[i - 1][1]) * (Q[i + 1][0] - p[0])) > 1e-6); // prettier-ignore
    return z.weg(Q, b, G && !q.ende ? 'Weg zum Tor' : 'Gartenweg', { belag: w.belag, weich: w.weich, wart: 'haupt', grund: w.grund || (G ? T('Vom Tor bis zur Laube, {b} m breit für die Schubkarre.', { b: komma(b) }) : T('Von der Laube durch den ganzen Garten, {b} m breit für die Schubkarre.', { b: komma(b) })) }); // prettier-ignore
  }
  const quer = (E, P, b = 0.8, name = 'Querweg', q = {}) => E.z.weg(P, b, name, { belag: E.V.weg.belag, wart: 'neben', ...q }); // prettier-ignore
  return { GANG, TEICH, SONNE, kasten, kreis, oval, eck, inhalt, ohne, als, stamm, mittel, kueche, beet, kiste, weiche, reihen, stanze, feuerSatz, rasen, teich, quelle, sitz, spielplatz, bogen, lavendel, werk, glashaus, stangen, schluessel, teil, stapel, saum, nische, schluss, hauptweg, quer, komma }; // prettier-ignore
})();
