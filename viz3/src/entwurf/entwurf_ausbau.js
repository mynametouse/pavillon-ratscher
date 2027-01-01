// ===================== entwurf 17: what stands in the parts of a large plot (ENTAUSBAU, pure) =====================
// ENTBEREICH says which parts there are and where; here each of them gets what it is there for. The order is the one of the whole garden: first the place one walks to, then the ways that
// join these places to a round, then what fills the part up to its edge: trees in rows or in groups, beds, rows of vegetables, shrubs. Nothing is left over, and nothing stands about.
//   ENTAUSBAU.schritte(A)  called by ENTPLAN with its own tools, adds to the design → { zonen: [{ …, ziel, worte }], sachen, beete, hecken, zaeune, baeume, straeucher }
//     sachen     [{ typ, name, m, w, d, g, x, y, az, P, o, st, bau }]   things of the catalogue on their place        beete  [{ P, pflanzung, name, m2 }]
//     hecken     [{ art, L, b, h }]        zaeune [L]       baeume, straeucher: wishes [{ m, was, liste, … }] – what may really stand there says ENTPFLANZ
import { GBFORM } from '../gbau/gb_form.js';
import { ENTBEREICH } from './entwurf_bereiche.js';
import { ENTECKEN } from './entwurf_ecken.js';
import { ENTFORM } from './entwurf_form.js';
import { ENTNETZ } from './entwurf_netz.js';
import { ENTTEICH } from './entwurf_teich.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTAUSBAU = (() => {
  const RAD = Math.PI / 180,
    T = ENTWORTE.T,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    r2 = v => Math.round(v * 100) / 100,
    glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)),
    zufall = (i, k) => {
      const v = Math.sin(i * 127.1 + k * 311.7 + 4.3) * 43758.5453;
      return v - Math.floor(v);
    };
  // how many of a kind a plot gets at most: a picture has to stay fluent on an office laptop, and somebody has to plant all that (docs/planer/tempo.md)
  const GRENZE = { baeume: m2 => clamp(40 + m2 / 95, 50, 230), straeucher: m2 => clamp(60 + m2 / 60, 80, 260) };

  // a spring stone without a brook: the small one, its pump and basin are enough for itself
  const ALLEIN = { w: 1, d: 1 };

  // (a generator: it stops after every part and every way)
  function* schritte(A) {
    const { L, K, W, o, form, art, flaechen, raum, teilung, tm, dT, sicht, nimm, maske, inWelt, eckig, feld, mittel } =
        A,
      R = L.R,
      nr = teilung.nr,
      gerade = form === 'gerade' || form === 'achse' || form === 'diagonal',
      gw = form === 'diagonal' ? 45 : 0,
      az0 = L.typ.az,
      saat = Math.round(L.typ.m2) + K.id.length * 7 + (o.saat || 0) * 13,
      sachen = [],
      beete = [],
      hecken = [],
      zaeune = [],
      baeume = [],
      straeucher = [],
      feuer = [], // where a fire burns
      q2 = R.q * R.q;

    // ---------------- tools: a frame of its own for a place, things, figures ----------------
    // m: the middle, g: where its front looks (house grid, degrees: 0 away from the house, 90 to the right) → (a to its right, b to its front)
    const rahmen = (m, g) => {
        const f = [Math.sin(g * RAD), Math.cos(g * RAD)];
        return (a, b) => [m[0] + f[1] * a + f[0] * b, m[1] - f[0] * a + f[1] * b];
      },
      vier = (m, w, d, g) => (F => [F(-w / 2, -d / 2), F(w / 2, -d / 2), F(w / 2, d / 2), F(-w / 2, d / 2)])(rahmen(m, g)), // prettier-ignore
      winkel = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD + 360) % 360,
      // the side of the grid that looks best to a point
      seite = (a, b) => (gerade ? (Math.round((winkel(a, b) - gw) / 90) * 90 + gw + 360) % 360 : winkel(a, b)),
      sache = (typ, name, m, w, d, g = 0, q = {}) => {
        const p = R.welt(m[0], m[1]).map(r2),
          s = { typ, name, m, w, d, g, x: p[0], y: p[1], az: (az0 + g + 90 + 720) % 360, P: inWelt(vier(m, w, d, g)).map(e => [e[0], e[1]]), ...q }; // prettier-ignore
        sachen.push(s);
        return s;
      },
      moebel = (ding, name, m, w, d, g = 0, q = {}) => sache('ding', name, m, w, d, g, { ding, h: 0.9, ...q }),
      // … the north of the garden as a direction of the house grid
      gN = ((L.lat < 0 ? 180 : 0) - az0 + 720) % 360,
      // a glass house looks south with its long side: the way it was to stand (g), or a quarter turned
      glashaus = (F, a, b, g) => {
        const quer = Math.abs(Math.cos((g - gN) * RAD)) < 0.64;
        sache('gewaechshaus', 'Gewächshaus', F(a, b), 3.2, 2.6, quer ? g + 90 : g, { bau: true, farbe: '#cfe6ea', o: { w: 3.2, d: 2.6 } }); // prettier-ignore
      },
      // … and a direction of the sky (180: where the sun stands at noon), along the grid where the garden is straight
      zurSonne = h => {
        if (h === undefined) return undefined;
        const g = (gN + h + 720) % 360;
        return gerade ? (Math.round((g - gw) / 90) * 90 + gw + 360) % 360 : g;
      };
    // the lie of the land: how many metres lie between the lowest and the highest ground under a figure (so much is dug away above and held by a wall below if it is to be level)
    const H = L.relief,
      hub = P => {
        let [a, b] = [1e9, -1e9];
        for (const p of P) {
          const k = R.zelle(p[0], p[1]);
          if (k >= 0) [a, b] = [Math.min(a, H.z[k]), Math.max(b, H.z[k])];
        }
        return Math.max(0, b - a);
      },
      hubR = (m, r) => (H ? hub(ENTFORM.rund(m, r, 8)) : 0),
      // 1: it stands there as it is, 0.8: half a metre, 0.4: a metre, nearly nothing from two metres on
      eben = h => Math.exp(-((h / 1.05) ** 2)),
      STEIL = 1.9; // more than that nobody digs for a place to sit

    // ---------------- the parts ----------------
    const B = teilung.zonen.map((z, i) => {
      const id = z.nr || i + 1,
        a = ENTBEREICH.finde(z.art);
      return {
        ...z,
        nr: id,
        a,
        id: 'z' + id,
        raeume: [],
        ziele: [],
        name: a.name,
        saat: saat + id * 31 + (z.saat || 0) * 101,
      };
    });
    // the hedge round the plot needs its strip, but not everywhere: towards open land, water and trees the wide garden stays open (entwurf_pflanzung.js asks D.offenerRand)
    const saumB = A.saum || 1.4;
    for (const z of B) {
      z.in = k => nr[k] === z.nr;
      z.innen = R.weite(maske(k => nr[k] !== z.nr)); // how deep a cell lies in its part, whatever stands there
      neu(z);
      // the middle: the cell deepest inside, near the balance point
      let [u, v, n] = [0, 0, 0];
      for (let k = 0; k < R.n; k += 3) if (z.in(k)) [u, v, n] = [u + R.ort(k)[0], v + R.ort(k)[1], n + 1];
      z.mitte = [u / (n || 1), v / (n || 1)];
      // its long axis
      let [xx, xy, yy] = [0, 0, 0];
      for (let k = 0; k < R.n; k += 3)
        if (z.in(k)) {
          const p = R.ort(k),
            [x, y] = [p[0] - z.mitte[0], p[1] - z.mitte[1]];
          [xx, xy, yy] = [xx + x * x, xy + x * y, yy + y * y];
        }
      z.fern = weit(z.mitte, tm);
      z.nord = Math.cos((winkel(tm, z.mitte) - gN) * RAD) > 0.6; // (does it lie north of the terrace?)
      z.lang = ((0.5 * Math.atan2(2 * xy, yy - xx)) / RAD + 360) % 180; // (heading of the long axis in the house grid)
      // how it slopes: metres of fall per metre, and the heading of its contour lines, along which rows, beds and trees stand
      z.hang = 0;
      if (H) {
        let [a, b, st, c] = [0, 0, 0, 0];
        for (let k = 0; k < R.n; k += 3)
          if (z.in(k)) [a, b, st, c] = [a + H.gu[k], b + H.gv[k], st + H.steil[k], c + 1];
        z.hang = st / (c || 1);
        if (Math.hypot(a, b) / (c || 1) > 0.06) z.quer = (winkel([0, 0], [a, b]) + 90) % 180;
      }
      z.reihe = z.quer ?? z.lang;
      if (gerade) z.reihe = (Math.round((z.reihe - gw) / 90) * 90 + gw + 360) % 180;
    }
    // cells of a part that are still free, and how deep each lies inside
    function neu(z) {
      z.frei = maske(k => nr[k] === z.nr && !art[k] && L.frei[k] && (z.art === 'teich' || !L.steht || !L.steht[k]));
      z.tief = R.weite(z.frei.map(v => 1 - v));
    }

    // metres to the edge of the brook: five of them are its own, nothing stands there that a flood could take
    const dB = (() => {
        const b = L.site.bach;
        if (!b || !b.line || b.line.length < 2) return null;
        const P = b.line.map(p => R.lok(p[0], p[1])),
          D = new Float32Array(R.n);
        for (let k = 0; k < R.n; k++) {
          const m = R.ort(k);
          D[k] = 1e9;
          for (let i = 1; i < P.length; i++) D[k] = Math.min(D[k], ENTFORM.segD(m[0], m[1], P[i - 1], P[i]));
          D[k] -= (b.w || 1) / 2;
        }
        return D;
      })(),
      UFER = 5.2,
      // (out in the country it is ten: a place goes there only where its part has nothing else)
      WEITES = 10.4,
      amUfer = (c, r, darf) => (!dB || darf || dB[c.k] > r + WEITES ? 1 : dB[c.k] < r + ufer ? 0 : 0.1);
    let ufer = UFER;

    // a place in a part
    const nimmIn = (z, f, Z, P) => {
        const g = nimm({ zone: z.nr, ...f }, Z, P);
        z.raeume.push(g);
        neu(z);
        return g;
      },
      // the best round place: r [smallest, largest], rand: metres of green round it
      rund = (z, r, wert, rand = 1.6, amBach) => {
        const q = ENTFORM.kreis(L, z.tief, { r: [r[0] + rand, r[1] + rand], wert: c => amUfer(c, c.r - rand, amBach) * wert({ m: c.m, k: c.k, r: c.r - rand, w: 2 * (c.r - rand), d: 2 * (c.r - rand) }), ...(H && { mal: c => eben(hubR(c.m, c.r - rand)) }) }); // prettier-ignore
        if (!q) return null;
        q.r = Math.floor((q.r - rand) * 10) / 10;
        return q;
      },
      // the best rectangle in the grid of the idea
      recht = (z, spec, rand = 1.4) => {
        // (hell: vegetables want no crown above them)
        const E = maske(k => z.tief[k] >= rand && !(dB && dB[k] < ufer) && L.dG[k] >= (spec.grenze || 1.2) && L.dH[k] >= (spec.haus || 0) && !(spec.hell && L.krone[k])),
          g = ENTFORM.kacheln(L, E, gw, spec.mod || 1),
          ecken = q => (P => [...P, ...P.map((p, i) => [(p[0] + P[(i + 1) % 4][0]) / 2, (p[1] + P[(i + 1) % 4][1]) / 2])])(g.ecken(q.i0, q.i1, q.j0, q.j1)); // prettier-ignore
        const q = ENTFORM.rechteck(g, H && !spec.schraeg ? { ...spec, mal: c => eben(hub(ecken(c))) } : spec);
        if (q) q.hub = H ? hub(ecken(q)) : 0;
        return q && !spec.schraeg && q.hub > STEIL ? null : q;
      },
      // … and where its four sides look: the side one comes in by first
      eingaenge = (q, nach = tm, seiten = () => 0) => {
        const S = [0, 90, 180, 270].map(g => {
          const h = (g + gw) % 360,
            lang = (g % 180 ? q.w : q.d) / 2,
            m = rahmen(q.m, h)(0, lang);
          return { g: h, m, B: g % 180 ? q.d : q.w, T: g % 180 ? q.w : q.d, x: weit(m, nach) + (feld(L.dG, rahmen(q.m, h)(0, lang + 1.5)[0], rahmen(q.m, h)(0, lang + 1.5)[1]) < 1 ? 40 : 0) + seiten(h, g % 180 ? q.d : q.w, g % 180 ? q.w : q.d) }; // prettier-ignore
        });
        return S.sort((a, b) => a.x - b.x);
      },
      eingang = (...A) => eingaenge(...A)[0],
      // a ready-made corner (entwurf_ecken.js) in a part
      ecke = (z, id, q = {}) => {
        const E = ENTECKEN.finde(id),
          M = E ? E.r : q.r;
        if (!M) return null;
        // (where a part is too narrow for all the air round it, what the garden is about lies closer to its edge)
        const suche = rand => rund(z, [M[0] * 0.98, M[1]], q.wert || (p => 0.5 + 0.2 * (p.r / M[1])), rand, /^bach/.test(id)), // prettier-ignore
          c = suche(q.rand ?? 1.5) || ((z.thema || []).includes(id) && suche(0.9));
        if (!c) return null;
        const g = c.r > M[1] * 0.97 && (!H || hubR(c.m, M[1]) < 0.8) ? 1 : 0,
          r = g ? M[1] : M[0];
        if (H && hubR(c.m, r) > STEIL) return null;
        const f = nimmIn(z, { id: `${z.id}-ecke-${id}`, ecke: id, art: E && E.insel ? 'beet' : 'platz', name: (E && E.name) || q.name, m: c.m, r, w: 2 * r, d: 2 * r, g, ort: R.welt(...c.m).map(r2), grund: E ? T(E.kurz) : '' }, R.maske(inWelt(ENTFORM.rund(c.m, r))), inWelt(ENTFORM.rund(c.m, r, 16))); // prettier-ignore
        if (E && E.feuer) feuer.push(c.m);
        // it looks to the sun it is there for, or over the open land of its part
        const h = E && { morgen: 100, abend: 278, sonne: L.lat < 0 ? 0 : 180 }[E.sucht];
        f.az = Math.round(((h ?? az0 + (q.blick ? winkel(c.m, q.blick) : winkel(c.m, weit(c.m, z.mitte) > 5 ? z.mitte : tm))) + 90 + 720) % 360); // prettier-ignore
        return f;
      },
      // what a place is worth: numbers from the site
      so = m => mittel(L.sonne, { m, r: 2 }),
      abend = m => clamp(mittel(L.abend, { m, r: 2 }) / 3.2, 0, 1),
      ruhig = m => 1 - mittel(L.schau, { m, r: 2 }),
      // (in the depth of its part, not at the near edge: a place to walk to)
      hinten = (z, m) => clamp(0.5 + (feld(dT, m[0], m[1]) - feld(dT, z.mitte[0], z.mitte[1])) / (1.4 * Math.sqrt(z.m2)), 0, 1), // prettier-ignore
      mittig = (z, m) => glocke(weit(m, z.mitte), 0, 0.42 * Math.sqrt(z.m2)),
      STAEMME = (L.site.trees || []).map(t => R.lok(t[0], t[1])),
      // is all of a figure free ground of its part? (one may walk under the crown of a tree of today, but nothing stands on its trunk)
      passt = (z, m, w, d, g, rand = 0.2) => {
        const F = rahmen(m, g);
        for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) if (feld(z.tief, ...F(a * w, b * d)) <= rand) return false; // prettier-ignore
        return !STAEMME.some(q => weit(q, m) < (w + d) / 2 + 0.3 && GBFORM.abstand(vier(m, w, d, g), q[0], q[1]) > -0.3); // prettier-ignore
      },
      bett = (P, pflanzung, name, q = {}) => {
        const Q = P.map(p => (p.length > 2 ? p : [...p]));
        beete.push({ P: Q, pflanzung, name, m2: r2(GBFORM.inhalt(Q)), art: 'beet', ...q });
      };

    // the corners of the theme (A.thema, their ids): each goes into the first part it belongs to that has none of them yet, or into the largest of those
    for (const id of A.thema || []) {
      const Z = (ENTBEREICH.ECKEN[id] || []).flatMap(a => B.filter(z => z.art === a)),
        r = ENTECKEN.finde(id).r[0],
        gross = Z.filter(z => ENTBEREICH.fasst(z.m2, r, ((K.ecken || [])[0] || [])[0] === id)),
        z = gross.find(z => !z.thema) || gross.sort((a, b) => b.m2 / b.thema.length - a.m2 / a.thema.length)[0];
      if (z) (z.thema ||= []).push(id);
    }
    // what stands in a part, the theme's own first: so many of them, none twice in the garden
    const schon = new Set(flaechen.filter(f => f.ecke).map(f => f.ecke)),
      wahl = (z, n, ...standard) => {
        const A0 = [...(z.thema || []), ...standard].filter((id, i, L0) => id && !schon.has(id) && L0.indexOf(id) === i).slice(0, n); // prettier-ignore
        for (const id of A0) schon.add(id);
        return A0;
      };

    // so many places in a part: one for every so many square metres (nobody walks through a meadow for the meadow alone), and each as far from the others as the part allows
    const soviele = (z, je, von, bis) => clamp(Math.round(z.m2 / je), von, bis),
      auseinander = (z, m, soll) => clamp(Math.min(soll, ...z.ziele.map(q => weit(q, m))) / soll, 0, 1);

    // ---------------- 1 the place each part is there for ----------------
    const VOR = {
      nutz(z) {
        const wert = v => p => Math.min(1, p.m2 / v) * Math.min(1, 1.9 / (Math.max(p.w, p.d) / Math.min(p.w, p.d))) * (0.7 + 0.3 * clamp(so(p.m) / 11, 0, 1)), // prettier-ignore
          gross = hell =>
            recht(z, { w: [7, 24], d: [7, 24], m2: [110, 330], wert: wert(260), hell, grenze: 2.9 }, 1.5) ||
            recht(z, { w: [7, 24], d: [7, 24], m2: [60, 330], wert: wert(260), hell }, 1.5),
          kl = hell => recht(z, { w: [5, 16], d: [5, 16], m2: [28, 90], mod: 0.5, wert: wert(80), hell }, 0.9),
          // (a strip along a yard or a wall holds one row of beds, reached from its long side)
          streif = hell => recht(z, { w: [2.5, 18], d: [2.5, 18], m2: [13, 60], mod: 0.5, hell, wert: p => Math.min(1, p.m2 / 40) * Math.min(1, Math.min(p.w, p.d) / 3) }, 0.4), // prettier-ignore
          q0 = gross(true) || kl(true) || gross(false) || kl(false);
        // on a slope it lies in steps one above the other
        if (H && (!q0 || q0.hub > 0.95 || q0.m2 < 0.45 * Math.min(260, 0.6 * z.m2)) && terrassen(z, q0)) return;
        const q = q0 || streif(true) || streif(false);
        if (!q) return;
        const e = eingang(q, tm, q0 ? undefined : (_, B, T) => (B < 0.9 * T ? 60 : 0)),
          P = eckig(q.P);
        z.garten = nimmIn(z, { id: z.id + '-kueche', art: 'kueche', name: 'Küchengarten', still: true, m: q.m, w: q.w, d: q.d, quer: !!gw, grund: T('Rund {h} Stunden Sonne im Mai, Beete von beiden Seiten zu erreichen, alles auf festen Wegen.', { h: Math.round(so(q.m)) }) }, R.maske(P), P); // prettier-ignore
        z.ein = e;
        z.ziele.push(rahmen(e.m, e.g)(0, 0.8));
        kuechengarten(z, q, e, 0, !q0);
      },
      feld(z) {
        const gross = hell => recht(z, { w: [6, 40], d: [6, 40], m2: [70, 1200], mod: 1.5, schraeg: true, hell, wert: p => Math.min(1, p.m2 / (0.72 * z.m2)) }, 1.3), // prettier-ignore
          q = gross(true) || gross(false);
        if (!q) return;
        // (its rows run along the slope, or the first storm takes the soil down with it)
        const e = eingang(q, tm, h => (z.quer === undefined ? 0 : 60 * Math.abs(Math.sin((h - z.quer) * RAD)))),
          P = eckig(q.P);
        z.garten = nimmIn(z, { id: z.id + '-feld', art: 'kueche', acker: true, name: 'Acker', still: true, m: q.m, w: q.w, d: q.d, quer: !!gw, grund: T('Lange Reihen, zwischen denen man mit der Hacke gehen kann.') }, R.maske(P), P); // prettier-ignore
        z.ein = e;
        z.ziele.push(rahmen(e.m, e.g)(0, 0.8));
        acker(z, q, e);
      },
      obst(z) {
        // (in a small one at its edge: in the middle it would take the room of all the trees)
        const wert = p =>
            0.5 * (z.m2 < 620 ? 1 - mittig(z, p.m) : mittig(z, p.m)) + 0.3 * hinten(z, p.m) + 0.2 * abend(p.m),
          [eins, ...mehr] = wahl(z, soviele(z, 650, z.m2 > 420 || z.thema ? 1 : 0, 4), W.spiel || zufall(z.saat, 1) >= 0.5 ? 'picknick' : 'leseecke', 'bienenplatz', 'insel-apfel', 'insel-nuss', 'insel-beeren'), // prettier-ignore
          f = (eins && ecke(z, eins, { wert })) || bank(z, wert, 'Bank unter den Obstbäumen');
        if (f) z.ziele.push(f.m);
        for (const id of mehr) {
          const b = ecke(z, id, { wert: p => 0.25 * clamp(mittel(L.morgen, p) / 3.5, 0, 1) + 0.75 * auseinander(z, p.m, 30) }); // prettier-ignore
          if (b) z.ziele.push(b.m);
        }
      },
      wiese(z) {
        const dreh =
          zufall(z.saat, 2) < 0.5 ? ['sterne', 'insel-hummel', 'picknick'] : ['picknick', 'sterne', 'insel-hummel'];
        for (const id of wahl(
          z,
          soviele(z, 650, 1, 8),
          ...dreh,
          'abendbank',
          'insel-nuss',
          'leseecke',
          'bienenplatz',
          'insel-apfel'
        )) {
          const f = ecke(z, id, {
            rand: z.m2 > 900 ? 3 : 1.6,
            wert: p => 0.6 * (z.ziele.length ? auseinander(z, p.m, 34) : mittig(z, p.m)) + 0.2 * hinten(z, p.m) + 0.2 * (feld(sicht, ...p.m) ? 1 : 0), // prettier-ignore
          });
          if (f) z.ziele.push(f.m);
        }
        if (!z.ziele.length) {
          const f = bank(z, p => 0.6 * hinten(z, p.m) + 0.4 * abend(p.m), 'Bank an der Blumenwiese');
          if (f) z.ziele.push(f.m);
        }
      },
      teich(z) {
        teich(z);
      },
      wald(z) {
        const wert = p => 0.6 * mittig(z, p.m) + 0.2 * hinten(z, p.m) + 0.2 * ruhig(p.m),
          haus = W.spiel && z.m2 > 500 && baumhaus(z, wert),
          E = wahl(z, soviele(z, 800, 1, 4) - (haus && z.m2 < 1200 ? 1 : 0), 'haengematte', 'insel-pilz', 'insel-schatten', 'leseecke'), // prettier-ignore
          f = haus || (E.length && ecke(z, E.shift(), { wert, rand: 2 })) || bank(z, wert, 'Waldbank');
        if (f) z.ziele.push(f.m);
        for (const id of E) {
          const g = ecke(z, id, { rand: 2, wert: p => auseinander(z, p.m, 34) * (0.6 + 0.4 * hinten(z, p.m)) });
          if (g) z.ziele.push(g.m);
        }
      },
      spiel(z) {
        const f = ecke(z, 'kinderecke', { wert: p => 0.5 * (1 - hinten(z, p.m)) + 0.3 * glocke(so(p.m), 7, 4) + 0.2 * (feld(sicht, ...p.m) ? 1 : 0) }); // prettier-ignore
        if (f) z.ziele.push(f.m);
      },
      fest(z) {
        // the fire first: it needs the most room round it; then a table, and where there is room something for the long evening
        const [feu, tisch, dritte] = wahl(z, z.m2 > 430 ? 3 : 2, 'feuerplatz', W.personen > 5 ? 'kaffeetafel' : 'grillabend', W.spiel ? 'kino' : 'boule').sort((a, b) => (b === 'feuerplatz') - (a === 'feuerplatz')), // prettier-ignore
          brennt = p => feld(L.dH, ...p.m) < 8 || L.dG[p.k] < 6.5 || feld(L.krone, ...p.m),
          f = feu && ecke(z, feu, { rand: 1.8, wert: p => ((ENTECKEN.finde(feu) || {}).feuer && brennt(p) ? 0 : 0.35 * hinten(z, p.m) + 0.3 * abend(p.m) + 0.25 * ruhig(p.m) + 0.1) }); // prettier-ignore
        if (f) z.ziele.push(f.m);
        const g = tisch && ecke(z, tisch, { rand: 1.4, wert: p => ((ENTECKEN.finde(tisch) || {}).feuer && brennt(p) ? 0.05 : 0.5 * abend(p.m) + 0.3 * (1 - hinten(z, p.m)) + 0.2 * (f ? glocke(weit(p.m, f.m), 13, 7) : 0.5)) }); // prettier-ignore
        if (g) z.ziele.push(g.m);
        const h = dritte && ecke(z, dritte, { rand: 1.2, wert: p => 0.4 + 0.3 * (f ? glocke(weit(p.m, f.m), 16, 9) : 0) }); // prettier-ignore
        if (h) z.ziele.push(h.m);
      },
      stauden(z) {
        // (the beds are cut when the ways are there; the place to walk to is a bench at the far end)
        const wert = p => 0.6 * hinten(z, p.m) + 0.25 * abend(p.m) + 0.15 * mittig(z, p.m),
          n = z.thema ? (z.m2 > 420 ? 2 : 1) : 0,
          E = wahl(z, Math.min(n, (z.thema || []).length)).map(id => {
            const f = ecke(z, id, { rand: 1.2, wert: p => wert(p) * (z.ziele.length ? clamp(Math.min(...z.ziele.map(q => weit(q, p.m))) / 16, 0.1, 1) : 1) }); // prettier-ignore
            if (f) z.ziele.push(f.m);
            return f;
          });
        if (E.some(Boolean)) return;
        const f = bank(z, wert, 'Bank zwischen den Stauden', 1.1);
        if (f) z.ziele.push(f.m);
      },
      tiere(z) {
        const w = 4.4,
          d = 2.4;
        // the coop with its back to the north, the run before it
        const g = seite([0, 0], rahmen([0, 0], gN + 180)(0, 1));
        let best = null;
        for (let k = 0; k < R.n; k += 2) {
          if (z.tief[k] < 2.6 || z.tief[k] > 5) continue;
          const m = R.ort(k),
            x = 0.4 * (1 - hinten(z, m)) + 0.3 * ruhig(m) + 0.3 * glocke(z.tief[k], 2.8, 1);
          if ((!best || x > best.x) && passt(z, m, w + 0.4, d + 0.4, g, 1.2)) best = { x, m };
        }
        if (!best) return;
        z.stall = best.m;
        const P = eckig(vier(best.m, w + 1, d + 1.2, g));
        nimmIn(z, { id: z.id + '-stall', art: 'platz', name: 'Hühnerstall', still: true, m: best.m, w: w + 1, d: d + 1.2, belag: 'splitt', grund: T('Der Stall steht trocken, sein Rücken hält den Wind ab.') }, R.maske(P), P); // prettier-ignore
        sache('pf-huehner', 'Hühnerstall', best.m, w, d, g, { bau: true, farbe: '#a8825a' });
        z.ziele.push(rahmen(best.m, g)(0, d / 2 + 1.2));
      },
      weide(z) {
        const g = seite([0, 0], rahmen([0, 0], gN + 180)(0, 1)),
          q = bank(z, p => 0.5 * mittig(z, p.m) + 0.5 * hinten(z, p.m), 'Unterstand', 3, true);
        if (!q) return;
        sache('schuppen', 'Unterstand', q.m, 4, 2.4, g, { bau: true, farbe: '#a8825a', o: { w: 4, d: 2.4 } });
        z.ziele.push(q.m);
      },
      ruhe(z) {
        saunagarten(z);
      },
      gast(z) {
        const wert = p => 0.4 * ruhig(p.m) + 0.3 * clamp(mittel(L.morgen, p) / 3.5, 0, 1) + 0.3 * hinten(z, p.m),
          f =
            // (the wagon reaches to 1.8 m from the edge of its place, and it has to stay three from the border)
            ecke(z, 'schaeferwagen', { r: [6.7, 8.5], name: 'Schäferwagen', wert: p => (feld(L.dG, ...p.m) > Math.max(6.7, p.r) + 1.3 + 0.5 * R.q ? wert(p) : 0), rand: 1.2 }) || // prettier-ignore
            bank(z, wert, 'Platz für ein Zelt', 2.4);
        if (f) z.ziele.push(f.m);
      },
      werk(z) {
        werkhof(z);
      },
      wild(z) {
        const f = bank(z, p => 0.7 * glocke(z.tief[p.k], 3.2, 1.2) + 0.3 * (1 - hinten(z, p.m)), 'Beobachterbank', 1.1);
        if (f) z.ziele.push(f.m);
        for (const id of wahl(z, soviele(z, 900, 0, 3), 'insel-hummel', 'insel-nuss', 'insel-pilz')) {
          const g = ecke(z, id, { rand: 2, wert: p => auseinander(z, p.m, 30) });
          if (g) z.ziele.push(g.m);
        }
      },
    };
    // a small round place with a bench: r 1.3 metres. ohne: only the place
    function bank(z, wert, name, r = 1.35, ohne) {
      const q = rund(z, [r, r + 0.1], wert, 1.3);
      if (!q) return null;
      const P = inWelt(ENTFORM.rund(q.m, r, 12)),
        f = nimmIn(z, { id: `${z.id}-bank`, art: 'platz', name, m: q.m, r, w: 2 * r, d: 2 * r, klein: true, belag: 'splitt', bankIn: !ohne, grund: T('Ein Ziel für den Weg, mit Blick zurück in den Garten.') }, R.maske(P), P); // prettier-ignore
      return f;
    }
    function baumhaus(z, wert) {
      // (with its bridge it is six metres long, and no part of it comes nearer to the border than three)
      const q = rund(z, [3.6, 4.2], p => wert(p) * (L.dG[p.k] > 6.5 ? 1 : L.dG[p.k] > 4.9 ? 0.5 : 0.05), 1.6);
      if (!q) return null;
      const P = inWelt(ENTFORM.rund(q.m, q.r, 14)),
        f = nimmIn(z, { id: z.id + '-baumhaus', art: 'spiel', name: 'Baumhaus', m: q.m, r: q.r, w: 2 * q.r, d: 2 * q.r, grund: T('Mitten zwischen den Bäumen, mit weichem Boden darunter.') }, R.maske(P), P); // prettier-ignore
      // (its veranda looks to the house, where somebody sits and sees the children – only not to the north, where it lies in the shade: then to one side of it)
      const g = seite(q.m, tm),
        sonnig = w => Math.cos(((az0 + w) * Math.PI) / 180) * (L.lat < 0 ? -1 : 1) < 0.68,
        innen = w => inWelt(vier(q.m, 6.2, 5.1, w)).every(p => GBFORM.abstand(L.site.boundary, p[0], p[1]) > 3.05),
        S = [g, g + 90, g - 90, g + 180],
        blick = S.find(w => sonnig(w) && innen(w)) ?? S.find(innen) ?? S.find(sonnig) ?? g;
      // (its veranda reaches farther out than its back: the middle of both is the middle of the place)
      sache('baumhaus', 'Baumhaus', rahmen(q.m, blick)(0, -0.62), 6, 3.8, (blick + 360) % 360, { m: q.m, P: inWelt(vier(q.m, 6, 3.8, blick)).map(e => [e[0], e[1]]), bau: true, farbe: '#b08a5e' }); // prettier-ignore
      return f;
    }

    // ---- the kitchen garden of a slope: up to four long level strips along it, a wall between each and the next (→ true, or false where it lies better in one)
    function terrassen(z, ganz) {
      const soll = Math.min(0.42 * z.m2, 210),
        S = [];
      let da = 0;
      const nah = m => Math.min(...S.map(s => Math.max(0, weit(s.m, m) - 0.5 * Math.min(s.w, s.d) - 3)));
      for (let i = 0; i < 4 && da < 0.85 * soll; i++) {
        const q = recht(
          z,
          {
            w: [3.75, 18],
            d: [3.75, 18],
            m2: [18, 96],
            mod: 0.75,
            wert: p =>
              Math.min(1, p.m2 / 66) *
              Math.min(1, 3.8 / (Math.max(p.w, p.d) / Math.min(p.w, p.d))) *
              (S.length ? 0.15 + 0.85 * Math.exp(-nah(p.m) / 5) : 0.6 + 0.25 * clamp(so(p.m) / 11, 0, 1) + 0.15 * glocke(weit(p.m, z.mitte), 0, 0.6 * Math.sqrt(z.m2))),
          },
          S.length ? 0.9 : 1.2
        ); // prettier-ignore
        if (!q || q.hub > 1.25 || (S.length && nah(q.m) > 7)) break;
        // (one that is as large and no steeper lies there in one piece)
        if (!i && ganz && ganz.m2 > 2.4 * q.m2 && ganz.hub < 1.25) return false;
        S.push(q);
        da += q.m2;
        // one comes in on a long side, so the beds lie along the slope
        const e = eingang(q, S.length > 1 ? S[0].m : tm, (_, B, T) => (B < 0.9 * T ? 60 : 0)),
          P = eckig(q.P),
          f = nimmIn(z, { id: `${z.id}-kueche${i || ''}`, art: 'kueche', name: 'Küchengarten', still: true, stufe: i + 1, m: q.m, w: q.w, d: q.d, quer: !!gw, grund: T('Der Hang trägt Stufen: jede ist eben, und das Wasser bleibt bei den Wurzeln.') }, R.maske(P), P); // prettier-ignore
        z.garten ||= f;
        z.ein ||= e;
        z.ziele.push(rahmen(e.m, e.g)(0, 0.6));
        kuechengarten(z, q, e, i, true);
      }
      z.stufen = S.length;
      return S.length > 0;
    }
    // ---- the kitchen garden: a cross of ways, beds on both sides, at its back the glass house, compost and water
    function kuechengarten(z, q, e, nr = 0, stufe = false) {
      // (a long terrace has the glass house at its end)
      if (stufe && !nr && e.B > 12.4 && e.T >= 3.7) {
        const F = rahmen(e.m, e.g + 180),
          b = e.T - 1.9;
        glashaus(F, e.B / 2 - 2, b, ((e.g + 180) % 360) + 180);
        e.m = F(-1.9, 0);
        e.B -= 3.8;
      }
      const F = rahmen(e.m, e.g + 180), // b runs from the entrance to the back
        g0 = (e.g + 180) % 360,
        Bq = e.B,
        Tq = e.T,
        weg = Bq > 11 ? 1.4 : Bq > 6.4 ? 1.1 : 0.9,
        hinten = Tq > 10.5 ? 3.7 : Tq > 8 ? 1.6 : 0,
        T1 = Tq - hinten,
        quer = T1 > 9.5,
        lb = (Bq - weg) / 2 - (Bq > 6.4 ? 0.75 : 0.35), // how long a bed can be
        n2 = lb > 4.9 ? 2 : 1,
        l = (lb - (n2 - 1) * 0.5) / n2,
        reihen = [];
      const h = quer ? (T1 - 1.2) / 2 : T1;
      for (const b0 of quer ? [0, h + 1.2] : [0]) {
        const n = Math.max(1, Math.floor((h - 0.7 + 0.5) / 1.7)),
          s = (h - 0.7 - n * 1.2) / Math.max(1, n - 1 || 1);
        for (let i = 0; i < n; i++) reihen.push(b0 + 0.7 + 0.6 + i * (1.2 + Math.min(0.62, n > 1 ? s : 0)));
      }
      const FARBEN = ['#7fb04a', '#5f9a4e', '#a6bf5c', '#c9705a', '#8fae6a', '#6d8f3f', '#b58ac0', '#d9a441'];
      reihen.forEach((b, i) => {
        for (const s of [-1, 1])
          for (let j = 0; j < n2; j++) {
            const a = s * (weg / 2 + 0.05 + l / 2 + j * (l + 0.5)),
              blumen = (i + (s > 0 ? 1 : 0) + j) % 5 === 4;
            bett(inWelt(vier(F(a, b), l, 1.2, g0)).map(p => [p[0], p[1], 1]), blumen ? 'bauern' : i === 0 ? 'lavendel' : 'gemuese', blumen ? 'Schnittblumen' : i === 0 ? 'Kräuter' : 'Gemüse', { rand: 'holz', zone: z.nr, farbe: blumen ? '#d98fb0' : FARBEN[(i * 2 + j + (s > 0 ? 3 : 0)) % FARBEN.length], reihe: true, m: F(a, b), w: l, d: 1.2, g: g0 }); // prettier-ignore
          }
      });
      if (hinten > 3 && Bq > 7) {
        const b = T1 + hinten / 2;
        glashaus(F, -Bq / 2 + 2.2, b, g0 + 180);
        for (const s of [0, 1.1, 2.2]) if (Bq > 9 || s < 2) sache('kompost', 'Kompost', F(Bq / 2 - 1 - s, Tq - 0.9), 1, 0.9, g0 + 180, { klein: true, farbe: '#6f5236', o: { w: 1, d: 0.9 } }); // prettier-ignore
        // (a bench between the two, where there is room for it)
        const [von, bis] = [-Bq / 2 + 4.1, Bq / 2 - (Bq > 9 ? 3.8 : 2.7)];
        if (bis - von > 1.6) sache('gartenbank', 'Bank', F((von + bis) / 2, Tq - 0.7), 1.5, 0.6, g0 + 180, { o: { w: 1.5, d: 0.7, h: 0.9 }, farbe: '#8a6240' }); // prettier-ignore
      } else if (hinten) sache('kompost', 'Kompost', F(Bq / 2 - 1.1, Tq - 0.8), 1, 0.9, g0 + 180, { klein: true, farbe: '#6f5236', o: { w: 1, d: 0.9 } }); // prettier-ignore
      if (!nr) sache('rosenbogen', 'Rosenbogen', F(0, 0.05), 1.7, 0.7, g0, { farbe: '#d9788f', o: {} });
      // (between two terraces there is a wall and no room for a hedge)
      if (stufe) return;
      // round it a low hedge, or berries where an idea likes them; open where one comes in
      const e0 = 1.25,
        [x, y0, y1] = [Bq / 2 + 0.45, -0.45, Tq + 0.45],
        lang = [[[-e0, y0], [-x, y0], [-x, y1]], [[e0, y0], [x, y0], [x, y1]]], // prettier-ignore
        beeren = K.pflanz.hecke === 'beeren' || K.pflanz.hecke === 'wild' || W.pflege > 2;
      if (beeren) {
        for (const s of [-1, 1]) for (let b = 1; b < Tq - 0.4; b += 1.5) straeucher.push({ m: F(s * (x + 0.35), b), was: 'beeren', zone: z.nr }); // prettier-ignore
      } else
        for (const Q of lang)
          hecken.push({ art: 'schnitt', L: inWelt(Q.map(p => [...F(...p), 1])), b: 0.5, h: 1, zone: z.nr });
    }
    // ---- rows as long as the field: one kind beside the other
    function acker(z, q, e) {
      const F = rahmen(e.m, e.g + 180),
        g0 = (e.g + 180) % 360,
        KULTUR = [['gemuese', 'Kartoffeln', '#8fae5a'], ['falter', 'Schnittblumen', '#d98fb0'], ['gemuese', 'Kürbisse', '#d9a441'], ['graeser', 'Getreide', '#d9c27a'], ['bauern', 'Sonnenblumen und Dahlien', '#e3b83c'], ['gemuese', 'Bohnen und Mais', '#6f9a4e']], // prettier-ignore
        n = Math.max(2, Math.floor((e.B + 0.4) / 2.9)),
        b = (e.B - (n + 1) * 0.6) / n,
        teil = Math.max(1, Math.round(e.T / 16));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < teil; j++) {
          const l = (e.T - 1.2 - (teil - 1) * 1.2) / teil,
            [pf, name, farbe] = KULTUR[(i + j * 2 + z.saat) % KULTUR.length],
            m = F(-e.B / 2 + 0.6 + b / 2 + i * (b + 0.6), 0.8 + l / 2 + j * (l + 1.2));
          bett(inWelt(vier(m, b, l, g0)).map(p => [p[0], p[1], 1]), pf, name, { rand: 'weich', zone: z.nr, farbe, reihe: true, acker: true, m, w: b, d: l, g: g0 }); // prettier-ignore
        }
    }
    // ---- the pond takes the shape of its part: an even bank all round, wide enough to walk there and for the reeds
    function teich(z) {
      // (the pond of today is the water of its part, nobody digs a second one; where somebody has shared out the land himself he gets the new one he asked for)
      if (!(A.see && teichVonHeute(z)) && !((!A.see || o.bereiche) && neuerTeich(z))) return quelle(z);
      // the deck: at the water where the evening sun is, one looks over the length of the pond. Where small children play nobody sits over the water
      if (!W.kinder) steg(z);
      // (the shore of a pond that was there before has its own beds, open towards the house: entwurf_teich.js. They lie there before the ways do, or one of those runs along the water's edge)
      if (z.wasser.see)
        if (z.wasser.zaun) for (const y of B) neu(y);
        else ENTTEICH.saum(L, z.wasser, { frei: amWasser, offen: [R.welt(...tm)], tief: 1.6 }).forEach(q => uferBeet(z, q)); // prettier-ignore
    }
    // (what may become shore: free ground of any part, and the lawn of the house garden where it comes near)
    function amWasser(k) {
      return L.innen[k] && L.frei[k] && (!art[k] || /^(rasen|wiese)$/.test(flaechen[art[k] - 1].art));
    }
    function uferBeet(z, q) {
      const n = z.raeume.filter(f => f.zu).length;
      nimmIn(z, { id: `${z.id}-ufer${n}`, art: 'beet', still: true, beet: true, zu: true, drueber: true, pflanzung: q.vorn ? 'teppich' : 'feucht', name: q.vorn ? 'Niedriger Rand am Wasser' : 'Uferpflanzen' }, q.Z || R.maske(q.P), q.P.map(p => [p[0], p[1]])); // prettier-ignore
    }
    function teichVonHeute(z) {
      const S = A.see,
        d = R.weite(S.Z),
        um = nr0 => S.Z.reduce((n, v, k) => n + (!v && d[k] < 1.6 && nr[k] && (!nr0 || nr[k] === nr0) ? 1 : 0), 0);
      if (um(z.nr) < 0.5 * um()) return false;
      z.wasser = nimmIn(z, { id: z.id + '-wasser', art: 'wasser', name: 'Teich', still: true, bestand: true, see: true, m: S.m, w: 2 * S.r, d: 2 * S.r, grund: T('Er ist schon da und bleibt: {m2} m² Wasser, {m} m von der Terrasse. Einen zweiten braucht dieser Garten nicht.', { m2: Math.round(S.m2), m: Math.round(Math.max(0, weit(S.m, tm) - S.r)) }) }, S.Z, S.P); // prettier-ignore
      // (small children: a ring of plants and a fence round it, before any way finds through)
      const U = W.kinder && ENTTEICH.zaun(L, z.wasser, { frei: amWasser, hin: R.welt(...tm) });
      if (U) {
        U.beete.forEach(q => uferBeet(z, q));
        z.wasser.zaun = { L: U.L, tor: U.tor };
        z.wasser.grund += ' ' + ENTTEICH.ZAUN();
      }
      return true;
    }
    function neuerTeich(z) {
      const soll = Math.min(0.44 * z.m2, 620),
        // (a pond keeps out of the ten metres that belong to a brook)
        E = maske(k => z.frei[k] && L.dG[k] > 3 && !L.krone[k] && L.dH[k] > 5 && !(dB && dB[k] < 10.6)),
        d0 = R.weite(E.map(v => 1 - v)),
        m2ab = (F, b) => F.reduce((n, v) => n + (v > b), 0) * q2;
      let d = d0,
        Z = null;
      // Water lies level: on a slope a pond is as wide as the ground between two contour lines, and as low as possible. A dam of half a metre is a bank of earth, more of it would be a wall
      if (H && !gerade) {
        let [lo, hi, gut] = [1e9, -1e9, 0];
        for (let k = 0; k < R.n; k++) if (E[k]) [lo, hi] = [Math.min(lo, H.z[k]), Math.max(hi, H.z[k])];
        for (const dz of [0.4, 0.7, 1.05]) {
          let best = null;
          for (let k = 0; k < R.n; k += 2) {
            if (!E[k] || d0[k] < 2.4) continue;
            const b = Math.min(2 * d0[k] - 3.4, dz / Math.max(0.01, H.steil[k]));
            if (b < 2.6) continue;
            const x = Math.min(1, (1.4 * b * b) / soll) * (0.6 + 0.4 * (1 - (H.z[k] - lo) / (hi - lo + 0.3))) * (0.85 + 0.15 * H.senke[k]); // prettier-ignore
            if (!best || x > best.x) best = { x, k };
          }
          if (!best) continue;
          // (the water lies between two contour lines, the bank may climb)
          const z0 = H.z[best.k],
            T1 = R.teile(maske(k => E[k] && Math.abs(H.z[k] - z0) <= dz / 2)),
            dE = R.weite(maske(k => T1.nr[k] < 0 || T1.nr[k] !== T1.nr[best.k])),
            F = d0.map((v, k) => Math.min(v, dE[k] > 0 ? dE[k] + 2 : 0)),
            m2 = m2ab(F, 2.6);
          if (m2 > gut) [gut, d] = [m2, F];
          if (gut > 0.62 * soll) break;
        }
        if (!gut) return false;
      }
      if (gerade) {
        const g = ENTFORM.kacheln(L, maske(k => d[k] > 2.6), gw, 1), // prettier-ignore
          rest = q => Math.exp(-((hub(g.ecken(q.i0, q.i1, q.j0, q.j1)) / 0.75) ** 2)),
          q = ENTFORM.rechteck(g, { w: [3, 40], d: [3, 40], m2: [26, soll * 1.05], mod: 1, wert: p => Math.min(1, p.m2 / soll) * Math.min(1, (H ? 4 : 2.6) / (Math.max(p.w, p.d) / Math.min(p.w, p.d))), ...(H && { mal: rest }) }); // prettier-ignore
        if (!q || (H && rest(q) < 0.12)) return false;
        z.wasser = nimmIn(z, { id: z.id + '-wasser', art: 'wasser', name: 'Teich', still: true, m: q.m, w: q.w, d: q.d, quer: !!gw }, R.maske(eckig(q.P)), eckig(q.P)); // prettier-ignore
      } else {
        const S = [];
        // (in a small or crooked part the bank is narrower)
        for (const b of [2.6, 1.7, 1.2]) if (S.length * q2 < 0.55 * soll) [(S.length = 0), d.forEach(v => v > b && S.push(v))]; // prettier-ignore
        S.sort((a, b) => b - a);
        if (S.length * q2 < 30) return false;
        const ab = S[Math.min(S.length - 1, Math.round(soll / q2))];
        // (a bay on one side and a tongue of land on the other: no egg; where it is tight all of it is water)
        const w = (z.lang + 90) * RAD,
          platz = S.length * q2 > 1.2 * soll,
          bucht = m => {
            const x = (m[0] - z.mitte[0]) * Math.sin(w) + (m[1] - z.mitte[1]) * Math.cos(w),
              y = (m[0] - z.mitte[0]) * Math.cos(w) - (m[1] - z.mitte[1]) * Math.sin(w),
              r = Math.sqrt(soll / Math.PI);
            return platz ? 0.42 * r * glocke(Math.hypot(x - r * 0.95, y - r * 0.1), 0, r * 0.55) : 0;
          };
        const roh = maske(k => d[k] >= ab && d[k] - bucht(R.ort(k)) >= ab * 0.9),
          We = ENTFORM.weich(L, roh, Math.min(2.4, Math.sqrt(soll) * 0.16)),
          Te = R.teile(We);
        let i = -1;
        Te.m2.forEach((v, j) => (i < 0 || v > Te.m2[i]) && (i = j));
        if (i < 0 || Te.m2[i] < 26) return false;
        Z = maske(k => Te.nr[k] === i);
        let [u, v, n] = [0, 0, 0];
        for (let k = 0; k < R.n; k++) if (Z[k]) [u, v, n] = [u + R.ort(k)[0], v + R.ort(k)[1], n + 1];
        z.wasser = nimmIn(z, { id: z.id + '-wasser', art: 'wasser', name: 'Teich', still: true, m: [u / n, v / n], w: Math.sqrt(n * q2), d: Math.sqrt(n * q2) }, Z); // prettier-ignore
        z.wasser.P = A.umriss(Z, { tol: 1.7 * R.q, ecke: 400 });
      }
      z.wasser.grund = T('Das Wasser liegt im tieferen, freien Teil des Gartens und ist rund {m2} Quadratmeter groß, mit flachem Ufer für Vögel und Igel.', { m2: Math.round(z.wasser.m2) }); // prettier-ignore
      return true;
    }
    function steg(z) {
      const Wm = maske(k => art[k] === z.wasser.nr),
        dW = R.weite(Wm),
        // (on a slope it lies beside the water, not above or below it: both are on one level)
        hW = H
          ? Wm.reduce((v, x, k) => v + (x ? H.z[k] : 0), 0) /
            Math.max(
              1,
              Wm.reduce((v, x) => v + x, 0)
            )
          : 0;
      let best = null;
      for (let k = 0; k < R.n; k++) {
        if (!z.in(k) || art[k] || dW[k] < 0.6 || dW[k] > 1.4 || z.tief[k] < 0.4) continue;
        const m = R.ort(k),
          g = seite(m, z.wasser.m),
          F = rahmen(m, g);
        // (behind it one has to get past)
        if (feld(nr, ...F(0, -2.6)) !== z.nr || feld(L.dG, ...F(0, -2.2)) < 1.4) continue;
        const fall = H
          ? Math.max(...[F(-2.2, -2.1), F(2.2, -2.1), F(0, -0.6)].map(p => Math.abs(feld(H.z, ...p) - hW)))
          : 0;
        if (fall > 0.8) continue;
        const x = 0.4 * abend(m) + 0.3 * ruhig(m) + 0.3 * glocke(weit(m, z.wasser.m) / Math.sqrt(z.wasser.m2), 0.75, 0.3) + (gerade ? 0.2 * glocke(Math.abs(((winkel(m, z.wasser.m) - g + 540) % 360) - 180), 0, 14) : 0) - 0.9 * fall; // prettier-ignore
        if (!best || x > best.x) best = { x, m, g };
      }
      if (!best) return;
      const F = rahmen(best.m, best.g),
        m = F(0, -0.6),
        P = eckig(vier(m, 4.4, 3, best.g));
      z.deck = nimmIn(z, { id: z.id + '-deck', art: 'platz', name: 'Deck am Wasser', belag: 'holz', m, w: 4.4, d: 3, drueber: true, grund: T('Abends liegt hier die Sonne, die Füße hängen ins Wasser.') }, R.maske(P), P); // prettier-ignore
      for (const s of [-1, 1])
        moebel('gartenstuhl', 'Stuhl', F(s * 0.75, -0.7), 0.6, 0.6, best.g + s * 12, { h: 0.9, farbe: '#7d5c3c' });
      z.ziele.push(F(0, -2.3));
    }
    // ---- too steep or too narrow for a pond: water that runs over a stone, and a bench to listen to it
    function quelle(z) {
      const f = bank(z, p => 0.5 * abend(p.m) + 0.3 * mittig(z, p.m) + 0.2 * (H ? 1 - H.hoch[p.k] : 0.5), 'Bank am Quellstein', 1.9); // prettier-ignore
      if (!f) return;
      z.name = 'Quellgarten';
      z.quelle = true;
      sache('quellstein', 'Quellstein', rahmen(f.m, seite(f.m, tm))(0, -0.9), 1, 1, 0, {
        rund: true,
        farbe: '#9fb6bf',
        o: { ...ALLEIN },
      });
      z.ziele.push(f.m);
    }
    // ---- sauna, tub, shower and a deck with loungers, all within a few steps
    function saunagarten(z) {
      // (the stove wants three metres to the border and five to a house: the hut stands 40 cm inside its place; what is measured from cell to cell may be half a cell less)
      const grenze = 3 + 0.5 * R.q;
      const q = [
        [{ w: [6, 9], d: [6, 9], m2: [38, 74], mod: 0.75, grenze, haus: 5, wert: p => 0.4 * (p.m2 / 74) + 0.35 * ruhig(p.m) + 0.25 * abend(p.m) }, 1.6], // prettier-ignore
        [{ w: [4.5, 7], d: [4.5, 7], m2: [24, 40], mod: 0.75, grenze, haus: 5, wert: p => p.m2 / 40 }, 1.1],
        [{ w: [4, 6], d: [4, 6], m2: [16, 30], mod: 0.5, grenze, haus: 4.7, wert: p => p.m2 / 30 }, 0.5],
        [{ w: [4, 6], d: [4, 6], m2: [16, 30], mod: 0.5, grenze, haus: 3, wert: p => p.m2 / 30 }, 0.5],
      ].reduce((da, [spec, rand]) => da || recht(z, spec, rand), null);
      if (!q) return;
      const e = eingang(q),
        P = eckig(q.P),
        F0 = rahmen(e.m, e.g + 180),
        g0 = (e.g + 180) % 360;
      // (sparks: where a building is nearer than five metres, the hut stands on the other side of its place, or farther in front)
      const frei = ([x, vor]) => {
          const h = inWelt(vier(F0(x * (1.7 - e.B / 2), e.T - 1.5 - vor), 2.4, 2.2, g0));
          return Math.min(9, ...(L.site.buildings || []).map(b => -Math.max(...h.map(p => GBFORM.abstand(b.foot, p[0], p[1])), ...b.foot.map(p => GBFORM.abstand(h, p[0], p[1]))))); // prettier-ignore
        },
        orte = [[1, 0], [-1, 0], ...(e.T < 5.2 ? [[1, e.T - 3], [-1, e.T - 3]] : [])], // prettier-ignore
        [sx, vor] = orte.find(o => frei(o) > 5.05) || orte.map(o => [o, frei(o)]).sort((a, b) => b[1] - a[1])[0][0],
        F = (x, y) => F0(sx * x, y);
      z.garten = nimmIn(z, { id: z.id + '-sauna', art: 'platz', name: 'Saunaplatz', still: true, belag: 'splitt', m: q.m, w: q.w, d: q.d, quer: !!gw, grund: T('Heiß, kalt, liegen: alles auf wenigen Schritten und ohne Blicke von außen.') }, R.maske(P), P); // prettier-ignore
      const [Bq, Tq] = [e.B, e.T],
        li = -Bq / 2; // its left edge
      sache('sauna', 'Sauna', F(li + 1.7, Tq - 1.5 - vor), 2.4, 2.2, g0 + 180, {
        bau: true,
        farbe: '#a8825a',
        o: { w: 2.4, d: 2.2 },
      });
      feuer.push(F(li + 1.7, Tq - 1.5 - vor));
      // (the tub has a stove of its own: two metres and more to whatever burns)
      if (Bq > 7.6) {
        sache('badezuber', 'Badezuber', F(Bq / 2 - 1.6, Tq - 1.6), 2.2, 2.2, g0 + 180, {
          farbe: '#9cc3cf',
          rund: true,
          o: {},
        });
        feuer.push(F(Bq / 2 - 1.6, Tq - 1.6));
      }
      if (Tq > 5.2)
        sache('dusche', 'Dusche', F(li + 1.05, Tq - 4), 1.3, 1.3, g0 + 90 * sx, { farbe: '#c7d3d6', o: {} });
      // (the deck lies before the hut, and on a narrow place the shower keeps its 1.8 metres beside it; on a shallow place it lies beside the hut, as wide as there is room)
      const neben = Tq < 5.6,
        db = neben ? Math.min(Bq - 3.5, 2.8) : Math.min(clamp(Bq - 3, 2.6, 3.8), Bq - 2.3),
        dx = Bq / 2 - 0.5 - db / 2,
        dy = neben ? Tq - 1.7 : 1.7,
        deck = vier(F(dx, dy), db, 2.4, g0);
      if (db > 0.9) sache('platz-frei', 'Liegedeck', F(dx, dy), db, 2.4, g0, { flach: true, farbe: '#cda477', flaeche: inWelt(deck), o: { belag: 'holz', rand: 'weich' } }); // prettier-ignore
      for (const s of db > 2 ? [-0.65, 0.65] : db > 0.9 ? [0] : [])
        moebel('sonnenliege', 'Liege', F(dx + s, dy), 0.7, 1.9, g0 + 180, { h: 0.8, farbe: '#efe7d6', dreh: 90 });
      z.ziele.push(F(0, -0.6));
    }
    // ---- the working yard: a firm place, round it what one needs
    function werkhof(z) {
      const wert = p => Math.min(1, p.m2 / 90) * Math.min(1, 1.9 / (Math.max(p.w, p.d) / Math.min(p.w, p.d))),
        // (what is built in it stands with its back to the edge, half a metre inside: three metres from the border nobody has to be asked)
        q = [
          [{ w: [6, 14], d: [5, 14], m2: [60, 110], mod: 1, grenze: 3.8 }, 1.1],
          [{ w: [6, 14], d: [5, 14], m2: [36, 110], mod: 1, grenze: 3.3 }, 1.1],
          [{ w: [4.5, 12], d: [4, 12], m2: [18, 60], mod: 0.5, grenze: 3.3 }, 0.5],
          [{ w: [4.5, 12], d: [4, 12], m2: [18, 60], mod: 0.5, grenze: 3 }, 0.5],
          [{ w: [4.5, 12], d: [4, 12], m2: [18, 60], mod: 0.5 }, 0.5],
        ].reduce((da, [spec, tiefe]) => da || recht(z, { ...spec, wert }, tiefe), null);
      if (!q) return;
      // (where the yard itself lies nearer to the border than that, the shed stands on the side of it that does not: across the far end, or along a side, there farther back or farther in front, the best way in
      // first, then the others that do not lead along the border, and a shorter shed before one the office has to hear of. vorn: so much of the yard lies before it, hinten: behind it)
      const E = eingaenge(q, L.gate ? R.lok(...L.gate) : tm).filter((e, i, [a]) => e.x < a.x + 30),
        platz = ({ e, s, l, vor }) => {
          const laengs = vor !== null,
            ws = Math.min(l, (laengs ? e.T : e.B) - 1.6),
            hinten = laengs ? 0.4 + vor * (e.T - 1.2 - ws) : 0.45,
            vorn = e.T - hinten - (laengs ? ws : 2.5),
            m = rahmen(e.m, e.g + 180)(-s * (e.B / 2 - 0.4 - (laengs ? 1.25 : ws / 2)), vorn + (laengs ? ws : 2.5) / 2);
          return { e, s, ws, vor, vorn, hinten, m, g: laengs ? e.g + 180 + s * 90 : e.g };
        },
        geht = c => c.vor === null || (c.e.B > 4.9 && c.e.T > 6 && (c.vorn > 1.8 || c.e.B > 7.2)),
        amRand = p => GBFORM.abstand(L.site.boundary, p[0], p[1]) > 3.05,
        innen = c => inWelt(vier(c.m, c.ws, 2.5, c.g)).every(amRand),
        // (and one still gets to both walls with a brush)
        HAEUSER = (L.site.buildings || []).filter(b => b.foot && b.foot.length > 2),
        frei = c => {
          const P = inWelt(vier(c.m, c.ws, 2.5, c.g)),
            Q = P.flatMap((a, i) =>
              [0, 0.25, 0.5, 0.75].map(t => [0, 1].map(j => a[j] + t * (P[(i + 1) % 4][j] - a[j])))
            );
          return !HAEUSER.some(b => Q.some(p => GBFORM.abstand(b.foot, p[0], p[1]) > -1.1));
        },
        S = [5, 4, 3.2].flatMap(l => E.flatMap(e => [null, 0, 0.5, 1].flatMap(vor => [1, -1].map(s => platz({ e, s, l, vor }))))).filter(geht), // prettier-ignore
        W = S.find(c => innen(c) && frei(c)) || S.find(innen) || S[0],
        { e, s } = W;
      const P = eckig(q.P),
        F0 = rahmen(e.m, e.g + 180),
        F = (a, b) => F0(s * a, b),
        g0 = (e.g + 180) % 360,
        [Bq, Tq] = [e.B, e.T];
      z.garten = nimmIn(z, { id: z.id + '-hof', art: 'hof', name: 'Werkhof', still: true, m: q.m, w: q.w, d: q.d, quer: !!gw, hofInnen: true, grund: T('Fester Boden, auf dem ein Anhänger wenden kann, und alles Gerät an einem Ort.') }, R.maske(P), P); // prettier-ignore
      sache('werkschuppen', 'Werkschuppen', W.m, W.ws, 2.5, W.g, { bau: true, farbe: '#a8825a', o: { w: r2(W.ws), d: 2.5 } }); // prettier-ignore
      // (a metre between the two to walk through; its roof counts at the border too, so it stands a step farther in where the yard reaches that near)
      const lager = [1, 1.3, 1.6, 2].flatMap(b => [0, 0.2, 0.5, 1].filter(a => a <= Math.max(0, Bq - 4.7 - W.ws)).map(a => F(Bq / 2 - 1.9 - a, Tq - b))); // prettier-ignore
      if (Bq > 9.9)
        sache(
          'holzlager',
          'Holzlager',
          lager.find(m => inWelt(vier(m, 3, 1.1, g0)).every(amRand)) || lager[0],
          3,
          1.1,
          g0 + 180,
          {
            bau: true,
            farbe: '#8a6240',
            o: {},
          }
        );
      // (the shed reaches over them where the yard is narrow: then they stand where more of it is free, before the shed or behind it)
      const eng = Bq < 7,
        dahinter = eng && W.hinten > W.vorn,
        n = Math.min(Tq > 8 ? 3 : 2, eng ? 1 + Math.floor((Math.max(W.vorn, W.hinten) - 1.95) / 1.15) : 3);
      for (let i = 0; i < n; i++) sache('kompost', 'Kompost', F(Bq / 2 - 0.9, dahinter ? Tq - 0.9 - i * 1.15 : (eng ? 0.9 : 1.2) + i * 1.15), 1, 0.9, g0 + 90, { klein: true, farbe: '#6f5236', o: { w: 1, d: 0.9 } }); // prettier-ignore
      z.ziele.push(F(0, 0.6));
    }

    // where the garden rises, a place high up: from there one sees all of it
    const gipfel = (() => {
      const k0 = R.zelle(...tm);
      if (!H || k0 < 0) return null;
      let best = null;
      for (let k = 0; k < R.n; k += 3) {
        if (!nr[k] || !z0frei(k) || H.z[k] - H.z[k0] < 1.6 || dT[k] < 20) continue;
        const x = H.hoch[k] - 0.4 * H.senke[k] - 1.6 * H.steil[k] + 0.1 * Math.min(1, L.dG[k] / 10);
        if (!best || x > best.x) best = { x, k, m: R.ort(k), mehr: H.z[k] - H.z[k0] };
      }
      return best;
    })();
    function z0frei(k) {
      return L.frei[k] && !L.krone[k] && L.dG[k] > 3 && L.dH[k] > 6;
    }
    for (const z of B) {
      yield;
      const vor = VOR[z.art] || (() => {});
      if (dB) {
        ufer = WEITES;
        vor(z);
        ufer = UFER;
      }
      if (!z.raeume.length) vor(z);
      if (
        gipfel &&
        nr[gipfel.k] === z.nr &&
        !z.raeume.some(f => f.m && weit(f.m, gipfel.m) < 9) &&
        !['tiere', 'weide', 'nutz', 'feld'].includes(z.art)
      ) {
        // prettier-ignore
        const f = bank(z, p => glocke(weit(p.m, gipfel.m), 0, 6), 'Bank mit Aussicht', 1.6);
        if (f) {
          f.id = z.id + '-aussicht';
          f.klein = false;
          f.grund = T('Der höchste Platz, {m} m über der Terrasse: von hier überblickt man den ganzen Garten.', { m: Math.round(gipfel.mehr) }); // prettier-ignore
          z.ziele.push(f.m);
        }
      }
      // (where what it is there for does not fit there is at least a place to sit)
      if (z.raeume.length) continue;
      const f = bank(z, p => 0.6 * mittig(z, p.m) + 0.4 * abend(p.m), 'Bank im Grünen');
      if (f) z.ziele.push(f.m);
    }

    // what covers the ground of a part, and what it is called
    const GRUND = {
      nutz: ['rasen', 'Wiese am Küchengarten'], feld: ['wiese', 'Feldrain'], obst: ['obst', 'Obstwiese'], wiese: ['wiese', 'Blumenwiese'], teich: ['wiese', 'Uferwiese'], wald: ['hain', 'Wäldchen'],
      spiel: ['rasen', 'Spielwiese'], fest: ['rasen', 'Festwiese'], stauden: ['rasen', 'Graswege'], tiere: ['rasen', 'Auslauf'], weide: ['wiese', 'Weide'], ruhe: ['rasen', 'Saunagarten'], gast: ['wiese', 'Gästeplatz'], werk: ['rasen', 'Am Werkhof'], wild: ['hain', 'Wilde Ecke'],
    }; // prettier-ignore
    const RASEN = new Set(Object.keys(GRUND).filter(a => GRUND[a][0] === 'rasen'));
    // (nobody pushes a mower up a bank: where a lawn would get too steep for it tall grass grows, cut twice a year. The ways have to know that, they are mown through it)
    const zuSteil = new Uint8Array(R.n);
    if (H)
      for (const z of B) {
        if (!RASEN.has(z.art) || z.art === 'tiere') continue;
        const X = maske(k => nr[k] === z.nr && L.innen[k] && !L.bau[k] && !L.wasser[k] && (!art[k] || flaechen[art[k] - 1].art === 'weg')), // prettier-ignore
          d = R.weite(maske(k => X[k] && H.steil[k] > 0.27)),
          e = R.weite(maske(k => d[k] > 1)),
          S = R.teile(maske(k => X[k] && e[k] > 1));
        for (let k = 0; k < R.n; k++) if (S.nr[k] >= 0 && S.m2[S.nr[k]] > 14) zuSteil[k] = 1;
      }
    // ---------------- 2 the ways: to every place, along the edges, and round ----------------
    yield* netz();
    function* netz() {
      const Kf = A.kosten(1.4),
        // (two parts meet here: the best place for a way)
        rand = R.weite(maske(k => L.innen[k] && [1, R.nu].some(d => k + d < R.n && nr[k] !== nr[k + d] && L.innen[k + d] && (nr[k] || nr[k + d])))), // prettier-ignore
        MAL = { wiese: 1.1, obst: 1.15, wald: 1, fest: 1.35, spiel: 1.5, stauden: 1.3, wild: 1.7, teich: 1.5, feld: 2.4, nutz: 3, tiere: 4, weide: 3.4, ruhe: 3.4, gast: 2.2, werk: 2.2 }, // prettier-ignore
        von = B.map(z => MAL[z.art] || 1.3),
        nass = R.weite(L.wasser);
      for (let k = 0; k < R.n; k++) {
        if (!nr[k] || Kf[k] >= 1e6) continue;
        const f = art[k] ? flaechen[art[k] - 1] : null;
        if (f && !['weg', 'bestand', 'terrasse'].includes(f.art)) Kf[k] = 9;
        else if (!f) Kf[k] = (rand[k] < 1.1 ? 0.62 : von[nr[k] - 1]) * (L.dG[k] < 2.4 ? 3 : L.dG[k] < 4 ? 1.5 : 1);
        // (not right along the wall of a house or a hall: there it has no room to bend, and nothing grows)
        if (!f && L.dH[k] < 1.6) Kf[k] *= L.dH[k] < 1 ? 6 : 1.7;
        // (past a pond or a brook of today, not along its very edge)
        if (!f && nass[k] < 1.2) Kf[k] *= 4;
        // (a way along a steep slope has to be cut into it)
        if (H && !f && H.steil[k] > 0.15) Kf[k] *= 1 + Math.min(1, 2.4 * (H.steil[k] - 0.15));
      }
      // (past the trunks of today, not over them)
      const STAMM = (L.site.trees || []).map(t => R.lok(t[0], t[1]));
      for (const m of STAMM)
        for (let u = -1.2; u < 1.21; u += R.q)
          for (let v = -1.2; v < 1.21; v += R.q) {
            const k = R.zelle(m[0] + u, m[1] + v);
            if (k >= 0 && nr[k] && Kf[k] < 9 && Math.hypot(u, v) < 1.2) Kf[k] = 9;
          }
      // what one goes to every day, or with a wheelbarrow, has a way that is dry in winter too: those come first and hang together from the terrace and the gate on. The mown ones branch off them
      const TAG = ['nutz', 'werk', 'ruhe', 'fest', 'tiere'],
        alle = B.flatMap(z =>
          z.ziele.filter(Boolean).map(m => ({ z, m, viel: TAG.includes(z.art) && weit(m, tm) < 75 }))
        ),
        S = gerade && teilung.schnitte ? teilung.schnitte : [];
      for (const fest of [true, false]) yield* lege(fest, alle.filter(q => q.viel === fest)); // prettier-ignore
      for (const z of B) neu(z);
      function* lege(viel, Q) {
        if (!Q.length) return;
        const ziele = Q.map(q => q.m),
        wem = Q.map(q => q.z),
        da = maske(k => art[k] && ['weg', 'terrasse', 'bestand'].includes(flaechen[art[k] - 1].art)),
        geht = maske(k => L.innen[k] && !nr[k] && !(art[k] && ['teich', 'bach', 'beet'].includes(flaechen[art[k] - 1].art))),
        N = yield* ENTNETZ.schritte(R, { kosten: Kf, da, geht, ziele, winkel: gw, gerade, knick: gerade ? 7 : 1.6, ringe: viel ? 0 : Math.round(clamp(teilung.m2 / 2600, 1, 4)), umweg: 40, schritt: teilung.m2 > 14000 ? 1.3 : 1, hoehe: H && H.z, sanft: !!W.stufenlos }); // prettier-ignore
        for (const w of N) {
          const z = wem[w.ziel],
            an = p => {
              const k = R.zelle(p[0], p[1]);
              return k < 0 ? 0 : art[k];
            },
            raum = w.ring ? null : z.raeume.find(f => f.m && weit(f.m, ziele[w.ziel]) < 0.1 && f.P);
          let P = w.P,
            schritt = false;
          const soll = w.ring ? null : ziele[w.ziel],
            // (a garden with an edge of its own is entered at its gate)
            tor = z.ein && soll && weit(rahmen(z.ein.m, z.ein.g)(0, 0.8), soll) < 0.1 ? z.ein.m : null;
          // (a way of the house or of another part passes that near already: then only the last step is missing)
          if (P.length < 2) {
            if (!soll) continue;
            let best = null;
            for (let k = 0; k < R.n; k++) if (da[k] || (art[k] && flaechen[art[k] - 1].art === 'weg')) {
            const d = weit(R.ort(k), soll);
            if (!best || d < best.d) best = { d, m: R.ort(k) };
          } // prettier-ignore
            if (!best || best.d > 6 + ((raum && raum.r) || 0) || (best.d < 0.5 && !tor)) continue;
            P = [best.m, soll];
            schritt = true;
          }
          const ende = tor || P[P.length - 1];
          if (gerade) P = strecken(einrasten(P, S, Kf), Kf, raum);
          else P = glatt(P);
          if (raum) P = kappen(P, raum);
          // (laid exactly on the edge of a part it may end beside its gate: then a last corner leads there)
          else if (!w.ring && weit(P[P.length - 1], ende) > 0.3) P.push(ende);
          A.anschliessen(P, an(P[0]), gerade);
          if (w.ring) {
            P.reverse();
            A.anschliessen(P, an(P[0]), gerade);
            P.reverse();
          }
          for (const t of viel ? [{ P, belag: 'kies' }] : belaege(P, z, schritt ? 0.4 : 1.2)) {
            // (narrower than 1.8 m grass gets a trodden strip, and from afar that looks like a broken line)
            const b0 = t.belag === 'gras' ? 1.8 : z.art === 'werk' && GBFORM.laenge(t.P) < 14 ? 2.2 : 1.3,
              // (a straight way cannot swing round a trunk of today: it gets narrower there)
              eng = gerade ? Math.min(9, ...STAMM.flatMap(m => t.P.slice(1).map((c, i) => ENTFORM.segD(m[0], m[1], t.P[i], c)))) : 9, // prettier-ignore
              b = Math.min(b0, Math.max(1, r2(2 * eng - 0.2))),
            f = A.legWeg(t.belag === 'gras' ? 'tritt' : 'neben', gerade ? t.P : vorbei(t.P, STAMM, b), b, w.ring ? 'Rundweg' : `Weg: ${z.name}`, { land: true }); // prettier-ignore
            f.belag = t.belag;
            f.zone = z.nr;
            f.ring = w.ring;
            (z.wege ||= []).push(f);
          }
          yield;
        }
      }
    }
    // smoothing cuts the bends, and a trunk may stand just there: the way swings round it
    function vorbei(P, STAMM, b) {
      for (let n = 0; n < 8; n++) {
        const Q = GBFORM.kurve(P, false, 0.3);
        let eng = null;
        for (const t of STAMM)
          for (let i = 1; i < Q.length - 1; i++) {
            const d = weit(Q[i], t);
            if (d < b / 2 + 0.22 && (!eng || d < eng.d)) eng = { d, t, i };
          }
        if (!eng) break;
        const { t, i } = eng,
          [x, y] = [Q[i + 1][0] - Q[i - 1][0], Q[i + 1][1] - Q[i - 1][1]],
          l = Math.hypot(x, y) || 1,
          quer = [-y / l, x / l],
          s = (Q[i][0] - t[0]) * quer[0] + (Q[i][1] - t[1]) * quer[1] < 0 ? -1 : 1,
          neu = [t[0] + quer[0] * s * (b / 2 + 0.55), t[1] + quer[1] * s * (b / 2 + 0.55)];
        // (between the two points of the line it passes there; what lies too near to it is left out)
        const lauf = P.map(
            p => Q.reduce((a, q, j) => (weit(q, p) < a.d ? { d: weit(q, p), j } : a), { d: 1e9, j: 0 }).j
          ),
          nach = lauf.findIndex((j, k) => k > 0 && j >= i);
        if (nach < 1) break;
        P = [...P.slice(0, nach), neu, ...P.slice(nach)].filter((p, k, A) => p === neu || !k || k === A.length - 1 || weit(p, neu) > 1.4); // prettier-ignore
      }
      return P;
    }
    // a way to a place ends at its edge, a hand's breadth inside
    function kappen(P, f) {
      const U = GBFORM.kurve(f.P, true, 0.3),
        aus = [P[0]];
      for (let i = 1; i < P.length; i++) {
        const l = weit(P[i - 1], P[i]);
        for (let s = 0.1; s <= l; s += 0.1) {
          const p = [P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * s) / l, P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * s) / l];
          if (GBFORM.abstand(U, ...R.welt(...p)) > 0.12) return [...aus, p];
        }
        aus.push(P[i]);
      }
      return aus;
    }
    // What one walks on changes with the land: bark between the trees, a mown path through high grass – and none at all where there is lawn anyway
    function belaege(P0, z, kurz = 1.2) {
      const Q = gerade ? feiner(P0) : GBFORM.kurve(P0, false, 0.4),
        was = Q.map(p => {
          const k = R.zelle(p[0], p[1]);
          if (k < 0) return 'gras';
          if (!nr[k]) return art[k] && flaechen[art[k] - 1].art === 'rasen' ? '' : 'gras';
          const a = B[nr[k] - 1].art;
          return a === 'wald' ? 'mulch' : RASEN.has(a) && !zuSteil[k] ? '' : 'gras';
        }),
        T0 = [];
      was.forEach((x, i) => {
        const t = T0[T0.length - 1];
        if (t && t.x === x) t.b = i;
        else T0.push({ x, a: i, b: i });
      });
      // (no surface for a few steps only: a short piece takes that of the longer one beside it. But through high grass there is always a way, be it three steps long: lawn beside it is no help there)
      const lang = t => (t.b - t.a) * 0.4,
        zu = i => [T0[i - 1], T0[i + 1]].filter(t => t && (t.x || !T0[i].x)).sort((a, b) => lang(b) - lang(a))[0];
      for (let r = 0; r < 12 && T0.length > 1; r++) {
        const i = T0.reduce((b, t, j) => (zu(j) && (b < 0 || lang(t) < lang(T0[b])) ? j : b), -1);
        if (i < 0 || lang(T0[i]) >= 7) break;
        const o = zu(i);
        o.a = Math.min(o.a, T0[i].a);
        o.b = Math.max(o.b, T0[i].b);
        T0.splice(i, 1);
        for (let j = T0.length - 1; j > 0; j--)
          if (T0[j].x === T0[j - 1].x) {
            T0[j - 1].b = T0[j].b;
            T0.splice(j, 1);
          }
      }
      const aus = T0.filter(t => t.x).map(t => ({ belag: t.x, P: A.ecken(Q.slice(Math.max(0, t.a - 1), t.b + 1), gerade ? 0.02 : 0.12) })); // prettier-ignore
      return aus.filter(t => t.P.length > 1 && GBFORM.laenge(t.P) > kurz);
    }
    function feiner(P) {
      const aus = [P[0].slice()];
      for (let i = 1; i < P.length; i++) {
        const [a, q] = [P[i - 1], P[i]],
          n = Math.max(1, Math.ceil(weit(a, q) / 0.4));
        for (let j = 1; j <= n; j++) aus.push([a[0] + ((q[0] - a[0]) * j) / n, a[1] + ((q[1] - a[1]) * j) / n]);
      }
      return aus;
    }
    // A straight way has no jog: where it steps aside for a metre or two between two pieces of the same direction, both lie on one line, if that line is free
    function strecken(P, Kf, raum) {
      if (P.length < 4) return P;
      const c = Math.cos(gw * RAD),
        s = Math.sin(gw * RAD),
        her = p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c],
        hin = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c],
        frei = (p, q) => {
          const n = Math.ceil(weit(p, q) / 0.4) || 1;
          for (let j = 0; j <= n; j++) {
            const k = R.zelle(...hin([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]));
            if (k < 0 || Kf[k] >= 1e6 || (Kf[k] >= 9 && !(raum && art[k] === raum.nr)) || L.dG[k] < 0.8 || L.dH[k] < 0.95) return false; // prettier-ignore
          }
          return true;
        };
      // is there a way, the terrace or what one walks on today, close enough to begin at?
      const beginnt = p => {
        for (let u = -0.6; u < 0.61; u += 0.3)
          for (let v = -0.6; v < 0.61; v += 0.3) {
            const k = R.zelle(p[0] + u, p[1] + v);
            if (k >= 0 && art[k] && ['weg', 'terrasse', 'bestand'].includes(flaechen[art[k] - 1].art)) return true;
          }
        return false;
      };
      let Q = P.map(her);
      for (let r = 0; r < 8; r++) {
        let neu = null;
        for (let i = 1; i < Q.length - 2 && !neu; i++) {
          const l = weit(Q[i], Q[i + 1]),
            x = Math.abs(Q[i + 1][0] - Q[i][0]) > Math.abs(Q[i + 1][1] - Q[i][1]) ? 0 : 1; // the coordinate the jog changes
          if (l > 3.4) continue;
          const [a, d] = [Q[i - 1], Q[i + 2]];
          if (Math.abs(a[x] - Q[i][x]) > 0.05 || Math.abs(d[x] - Q[i + 1][x]) > 0.05) continue;
          // (the end of the way belongs to its place, its beginning can slide along the way it leaves)
          for (const v of i + 2 === Q.length - 1 ? [Q[i + 1][x]] : [Q[i + 1][x], Q[i][x]]) {
            const [p, q] = [a.slice(), d.slice()];
            p[x] = q[x] = v;
            // (… but not beyond the end of that one)
            if (i === 1 && v !== Q[i][x] && beginnt(hin(a)) && !beginnt(hin(p))) continue;
            if (!frei(p, q)) continue;
            neu = [...Q.slice(0, i - 1), p, q, ...Q.slice(i + 3)];
            break;
          }
        }
        if (!neu) break;
        Q = neu;
      }
      return Q.map(hin);
    }
    // straight pieces lie exactly where two parts meet
    function einrasten(P, S, Kf) {
      const c = Math.cos(gw * RAD),
        s = Math.sin(gw * RAD),
        her = p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c],
        hin = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c],
        Q = P.map(her);
      // which coordinate a piece keeps, and the cut nearest to it
      const fest = Q.slice(1).map((q, i) => {
        const x = Math.abs(q[0] - Q[i][0]) < Math.abs(q[1] - Q[i][1]) ? 0 : 1,
          d = (q[x] + Q[i][x]) / 2,
          // (not where that line grazes a house or a trunk)
          frei = e => {
            const l = Math.abs(q[1 - x] - Q[i][1 - x]),
              m = Math.max(1, Math.ceil(l / 0.4));
            for (let j = 0; j <= m; j++) {
              const p = [e.d, e.d];
              p[1 - x] = Q[i][1 - x] + ((q[1 - x] - Q[i][1 - x]) * j) / m;
              const k = R.zelle(...hin(p));
              if (k >= 0 && (L.dH[k] < 0.95 || (Kf[k] >= 9 && nr[k] && !art[k]))) return false;
            }
            return true;
          },
          n = S.filter(e => e.x === x && Math.abs(e.d - d) < 1.6)
            .sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))
            .find(frei);
        return { x, d: n ? n.d : d };
      });
      const aus = Q.map((q, i) => {
        const p = q.slice();
        for (const e of [fest[i - 1], fest[i]]) if (e) p[e.x] = e.d;
        return p;
      });
      return aus.map(hin);
    }
    // (as smooth as it can be: a bend that is cut off must not lead through a corner of a house)
    function glatt(P) {
      const eng = Q => GBFORM.kurve(Q, false, 0.4).reduce((n, p) => n + (feld(L.dH, ...p) < 0.9 ? 1 : 0), 0),
        soll = eng(P);
      for (const tol of [0.9, 0.45, 0.2]) {
        const Q = A.ecken(P, tol);
        if (eng(Q) <= soll) return Q;
      }
      return P;
    }

    // ---------------- 3 what fills each part ----------------
    // the long look: from the terrace as far as one can see, nothing high stands in it; at its end stands a tree
    const weitblick = (() => {
      let best = null;
      for (let k = 0; k < R.n; k += 3) {
        if (!nr[k] || !sicht[k] || L.dG[k] < 5) continue;
        const m = R.ort(k),
          d = weit(m, tm),
          schraeg = Math.abs(((winkel(tm, m) + 180) % 360) - 180);
        if (d < 18 || schraeg > 62 || (gerade && form !== 'diagonal' && Math.abs(m[0] - tm[0]) > 2.5)) continue;
        const x = d * (1 - schraeg / 160);
        if (!best || x > best.x) best = { x, m, d };
      }
      return best;
    })();
    const imBlick = (m, r) => !!weitblick && ENTFORM.segD(m[0], m[1], tm, weitblick.m) < r * 0.6 + 1.6 && weit(m, weitblick.m) > 1.5; // prettier-ignore
    // trees: how many each part gets, so that all together stay within what a picture bears
    const WUNSCH = { obst: 60, wald: 31, wild: 105, wiese: 300, teich: 190, fest: 130, spiel: 150, tiere: 130, weide: 420, gast: 85, ruhe: 90, stauden: 190, werk: 120 }, // prettier-ignore
      // (a grove below 650 square metres is one of small trees: 15 square metres for each)
      kleinerHain = z => z.art === 'wald' && z.m2 < 650,
      viel = B.reduce((n, z) => n + z.m2 / (kleinerHain(z) ? 15 : WUNSCH[z.art] || 1e9), 0),
      weiter = Math.max(1, Math.sqrt(viel / GRENZE.baeume(teilung.m2)));
    const baum = (z, m, q) => {
      if (feld(z.tief, ...m) < (q.innen ?? 1) || (!q.frech && imBlick(m, q.r || 3))) return false;
      baeume.push({ m, zone: z.nr, ...q });
      return true;
    };
    // places in rows (raster) or by chance but evenly (streu), only where the part is free
    function raster(z, a, g, versatz, tief) {
      const F = rahmen(z.mitte, g),
        n = Math.ceil((1.2 * Math.sqrt(z.m2) * 1.8) / a),
        orte = (x, y) => {
          const aus = [];
          for (let j = -n; j <= n; j++)
            for (let i = -n; i <= n; i++) {
              const m = F((i + (versatz && j & 1 ? 0.5 : 0) + x) * a, (j + y) * a * (versatz ? 0.87 : 1));
              if (feld(z.tief, ...m) >= tief) aus.push(m);
            }
          return aus;
        };
      let best = [];
      for (const x of [0, 0.25, 0.5, 0.75])
        for (const y of [0, 0.25, 0.5, 0.75]) {
          // prettier-ignore
          const o = orte(x, y);
          if (o.length > best.length) best = o;
        }
      return best;
    }
    // evenly by chance: every cell in an order of its own, and none nearer to another one than a (which may grow or shrink from place to place)
    function streu(z, a, tief, ok = () => true, max = 400) {
      const Z = [],
        aus = [];
      for (let k = 0; k < R.n; k++)
        if (z.tief[k] >= tief && zufall(k, z.saat) < 0.34) Z.push([zufall(k + 7, z.saat + 3), k]);
      Z.sort((p, q) => p[0] - q[0]);
      for (const [, k] of Z) {
        const m = R.ort(k),
          d = typeof a === 'function' ? a(m, k) : a;
        if (aus.some(p => weit(p, m) < d) || !ok(m, k)) continue;
        aus.push(m);
        if (aus.length >= max) break;
      }
      return aus;
    }
    // a line along the edge of a part, so deep inside, in pieces: where wo(cell, point) wants it
    // (a coarse raster steps along an oblique border, and along an oblique wall: so far from both at least, in metres)
    function herein(p, d) {
      const ab = (x, y) => Math.min(GBFORM.abstand(L.site.boundary, x, y), ...(L.site.buildings || []).map(b => -GBFORM.abstand(b.foot, x, y))); // prettier-ignore
      let [x, y] = p;
      for (let i = 0; i < 4 && ab(x, y) < d; i++) {
        const [gx, gy] = [ab(x + 0.05, y) - ab(x - 0.05, y), ab(x, y + 0.05) - ab(x, y - 0.05)],
          l = Math.hypot(gx, gy) || 1,
          s = d - ab(x, y) + 0.02;
        [x, y] = [x + (gx / l) * s, y + (gy / l) * s];
      }
      return [x, y, ...p.slice(2)];
    }
    function rand(z, tiefe, wo, kurz = 3, ab = 0) {
      const E = maske(k => z.innen[k] >= tiefe && !(ab && dB && dB[k] < ab)),
        aus = [];
      for (const U of R.umriss(E, gerade ? { tol: 1.2 * R.q, ecke: 27 } : { tol: 1.4 * R.q, ecke: 400 })) {
        const Q = GBFORM.kurve(gerade ? U.P.map(p => [p[0], p[1], 1]) : U.P, true, 0.4),
          gut = Q.map(p => {
            const m = R.lok(p[0], p[1]),
              k = R.zelle(m[0], m[1]);
            return k >= 0 && z.tief[k] > 0.35 && !imBlick(m, 1.5) && wo(k, m);
          }),
          i0 = Math.max(0, gut.indexOf(false));
        let S = [];
        const fertig = () => {
          if (S.length > 2 && GBFORM.laenge(S) >= kurz) aus.push(S.map(p => herein(p, tiefe - 0.1)));
          S = [];
        };
        for (let i = 0; i <= Q.length; i++) {
          const j = (i0 + i) % Q.length;
          if (i < Q.length && gut[j]) S.push(Q[j]);
          else fertig();
        }
      }
      return aus;
    }
    const wegNah = R.weite(maske(k => art[k] && flaechen[art[k] - 1].art === 'weg')),
      // where a way comes into a part, its hedge is open
      tore = B.flatMap(z => z.ziele),
      // somebody could look in there, or it lies towards the house
      zumHaus = (z, m) => feld(dT, ...m) < feld(dT, ...z.mitte) - 2;
    function hecke(
      z,
      b,
      h,
      wo,
      tiefe = b / 2 + 0.35,
      kind = K.pflanz.hecke === 'wild' || K.pflanz.hecke === 'beeren' || !gerade ? 'wild' : 'schnitt'
    ) {
      // prettier-ignore
      for (const S of rand(z, tiefe, (k, m) => wegNah[k] > b / 2 + 0.3 && wo(k, m))) hecken.push({ art: kind, L: A.duenn(S, 0.07), b: kind === 'wild' ? Math.max(b, 1.5) : b, h, zone: z.nr }); // prettier-ignore
    }
    // shrubs in the depth of the edge, one or two rows, each on its own
    function buesche(z, tiefe, abst, liste, wo, reihen = 1) {
      for (let r = 0; r < reihen; r++)
        for (const S of rand(z, tiefe + r * 1.7, wo, 2)) {
          let s = (r * abst) / 2 + abst * 0.4 * zufall(S.length, z.saat);
          for (let i = 1; i < S.length; i++) {
            const l = weit(S[i - 1], S[i]);
            while (s <= l) {
              const p = [S[i - 1][0] + ((S[i][0] - S[i - 1][0]) * s) / l, S[i - 1][1] + ((S[i][1] - S[i - 1][1]) * s) / l], // prettier-ignore
                j = straeucher.length,
                m = R.lok(p[0] + (zufall(j, 1) - 0.5) * 0.7, p[1] + (zufall(j, 2) - 0.5) * 0.7);
              if (wegNah[Math.max(0, R.zelle(...m))] > 1.1) straeucher.push({ m, was: liste, zone: z.nr });
              s += abst * (0.85 + 0.35 * zufall(j, 3));
            }
            s -= l;
          }
        }
    }
    // a bed with a soft outline: a round one that is not round, and no larger than what there is before the border
    const klecks = (m, r0, i, l = 1) => {
      const g = zufall(i, 5) * 6.28,
        r = Math.min(r0, (feld(L.dG, ...m) - 0.45) / (1.24 * l));
      return inWelt(
        Array.from({ length: 11 }, (_, n) => {
          const a = (n / 11) * 6.283,
            q = r * (1 + 0.15 * Math.sin(2 * a + g) + 0.09 * Math.sin(3 * a + 2 * g));
          return [m[0] + q * l * Math.cos(a), m[1] + (q / l) * Math.sin(a)];
        })
      );
    };
    const FOLGE = W.natur ? ['falter', ...K.pflanz.sonne.filter(x => x !== 'falter')] : K.pflanz.sonne,
      NAME = { stauden: 'Staudenbeet', graeser: 'Gräserbeet', praerie: 'Präriebeet', rosen: 'Rosenbeet', lavendel: 'Lavendel', bauern: 'Bauerngartenbeet', falter: 'Schmetterlingsbeet', schatten: 'Schattenbeet' }, // prettier-ignore
      blumen = (z, P, i, q = {}) => {
        const pf = FOLGE[(i + z.nr) % FOLGE.length];
        bett(P, pf, NAME[pf] || 'Staudenbeet', { rand: 'weich', zone: z.nr, ...q });
      };
    // the biggest free rectangle inside a wish: its ends move in until all of it is free
    function kuerze(z, F, a0, a1, b0, b1, tief, kleinst) {
      const frei = () => {
        for (let a = a0; a <= a1 + 1e-6; a += Math.max(0.4, (a1 - a0) / 5)) for (let b = b0; b <= b1 + 1e-6; b += Math.max(0.4, (b1 - b0) / 8)) if (feld(z.tief, ...F(a, b)) < tief) return [a, b]; // prettier-ignore
        return null;
      };
      for (let n = 0; n < 40; n++) {
        const p = frei();
        if (!p) return [a0, a1, b0, b1];
        // (what costs the least of it: the side that is nearest to the spot in the way)
        const S = [[p[0] - a0, 0], [a1 - p[0], 1], [p[1] - b0, 2], [b1 - p[1], 3]].map(([d, i]) => [(d + 0.4) / (i < 2 ? a1 - a0 : b1 - b0), i]).sort((x, y) => x[0] - y[0]); // prettier-ignore
        if (S[0][1] === 0) a0 = p[0] + 0.4;
        else if (S[0][1] === 1) a1 = p[0] - 0.4;
        else if (S[0][1] === 2) b0 = p[1] + 0.4;
        else b1 = p[1] - 0.4;
        if (a1 - a0 < kleinst || b1 - b0 < kleinst) return null;
      }
      return null;
    }
    const NACH = {
      obst(z) {
        const a = clamp(Math.sqrt(WUNSCH.obst) * weiter * 1.02, 7.4, 11);
        const S = raster(z, a, gerade ? gw : z.reihe, !gerade, 2.7);
        // (a place or a tree of today in the middle leaves no room for rows: then each where there is some)
        const O = S.length < z.m2 / 130 ? [streu(z, 6.6, 2.5)].concat([S]).sort((p, q) => q.length - p.length)[0] : S;
        for (const m of O) baum(z, m, { liste: 'obst', wozu: 'obst', r: 3.2 });
      },
      wald(z) {
        // dense at the back, lighter where the way and the clearing are; the same kinds stand together
        // (a small one of small trees, so close that their crowns touch: or it would be four trees in a meadow and no wood)
        const jung = kleinerHain(z),
          darf = (o.abstand ? o.abstand(jung ? 4.5 : 9, 'baum') : jung ? 2 : 3) + 0.15,
          a = (jung ? 3.7 : Math.sqrt(31 / 0.72) * clamp(0.72 + z.m2 / 3000, 0.78, 1)) * weiter;
        // (a wood begins right beside its way: one walks under the crowns, and the trunks stand a metre off)
        streu(
          z,
          m => a * (0.86 + 0.3 * zufall(Math.round(m[0] / 9), Math.round(m[1] / 9))),
          jung ? 0.95 : 1.2,
          (m, k) =>
            L.dG[k] >= darf && !baeume.some(b => weit(b.m, m) < (b.r || 2) + 1.9) && !feuer.some(f => weit(f, m) < 5.6)
        ).forEach((m, i) => {
          const saum = jung || feld(z.tief, ...m) < 4.2;
          baum(z, m, { liste: saum ? 'saum' : 'wald', wozu: 'hain', i: Math.floor(m[0] / 11) * 3 + Math.floor(m[1] / 11) + (i % 4 ? 0 : 1), dicht: jung ? 0.8 : 0.74, r: jung ? 2.2 : 3 }); // prettier-ignore
        });
        buesche(z, 1.2, 2.6, 'schatten', (k, m) => zufall(Math.round(m[0] / 7), Math.round(m[1] / 7) + 9) < 0.55);
      },
      wild(z) {
        const n = Math.round(z.m2 / WUNSCH.wild);
        streu(z, 6.5, 1.8, undefined, Math.round(n / weiter)).forEach((m, i) => baum(z, m, { liste: 'saum', wozu: 'hain', i: i + z.saat, dicht: 0.8, r: 2.4 })); // prettier-ignore
        buesche(z, 1.2, 2.2, 'wild', (k, m) => zufall(Math.round(m[0] / 8), Math.round(m[1] / 8) + 5) < 0.7, 2);
        // what one leaves lying: stones, leaves, wood, and a roof for hedgehogs
        const D0 = [['steinhaufen', 'Steinhaufen', 1.6, 1.2], ['laubhaufen', 'Laubhaufen', 1.8, 1.3], ['igelhaus', 'Igelhaus', 0.6, 0.5], ['insektenhotel', 'Insektenhotel', 1.2, 0.5]]; // prettier-ignore
        streu(z, 6, 1.75, (m, k) => wegNah[k] < 14 && !(dB && dB[k] < 10.5), z.m2 > 500 ? 5 : 3).forEach((m, i) => {
          const [typ, name, w, d] = D0[i % D0.length];
          sache(typ, name, m, w, d, zurSonne({ steinhaufen: 180, igelhaus: 120, insektenhotel: 150 }[typ]) ?? seite(m, tm), { farbe: { steinhaufen: '#a9a398', laubhaufen: '#8a6b42' }[typ] || '#8a6240', rund: i % 4 < 2, o: {} }); // prettier-ignore
        });
      },
      wiese(z) {
        // one great tree near the place one walks to, a group of three farther off, the rest stays open
        const n = Math.max(1, Math.round(z.m2 / WUNSCH.wiese / weiter)),
          ziel = z.ziele[0] || z.mitte;
        const gross = streu(z, 9, 5.5, m => glocke(weit(m, ziel), 11, 4) > 0.5 && !imBlick(m, 5), 1)[0];
        if (gross) baum(z, gross, { liste: z.m2 > 800 ? 'gross' : 'gruppe', wozu: 'solitaer', i: z.saat, r: z.m2 > 800 ? 5 : 3 }); // prettier-ignore
        let da = gross ? 1 : 0;
        for (const m of streu(
          z,
          26,
          4,
          m => weit(m, ziel) > 16 && !imBlick(m, 6),
          clamp(Math.round(z.m2 / 900), 5, 14)
        )) {
          if (da >= n) break;
          const g = zufall(da, z.saat) * 6.28;
          for (let j = 0; j < 3 && da < n + 1; j++) if (baum(z, [m[0] + 3.4 * Math.cos(g + j * 2.1), m[1] + 3.4 * Math.sin(g + j * 2.1)], { liste: 'gruppe', wozu: 'hain', i: z.saat + da - (da % 3), dicht: 0.7, r: 2.6, innen: 2 })) da++; // prettier-ignore
        }
        buesche(z, 1.5, 2.3, 'wild', (k, m) => L.dG[k] < 5 && zufall(Math.round(m[0] / 12), Math.round(m[1] / 12) + 2) < 0.42, 2); // prettier-ignore
        // islands of tall perennials and grasses where one passes by
        for (const [i, m] of streu(z, 13, 3, (m, k) => wegNah[k] > 2.6 && wegNah[k] < 6 && !imBlick(m, 1) && !z.ziele.some(q => weit(q, m) < 8), Math.min(5, Math.round(z.m2 / 420))).entries()) blumen(z, klecks(m, 1.7 + 0.7 * zufall(i, z.saat), i + z.saat, 1.2), i); // prettier-ignore
      },
      teich(z) {
        if (!z.wasser) return;
        const dW = R.weite(maske(k => art[k] === z.wasser.nr)),
          n = Math.max(2, Math.round(z.m2 / WUNSCH.teich / weiter));
        // willows and alders where they throw no shade on the water at noon: to its north and east
        const N = rahmen([0, 0], gN)(0, 1);
        streu(z, 7, 1.6, (m, k) => dW[k] > 3.4 && dW[k] < 11 && (!z.deck || weit(m, z.deck.m) > 7) && (m[0] - z.wasser.m[0]) * N[0] + (m[1] - z.wasser.m[1]) * N[1] > -2, n).forEach((m, i) => baum(z, m, { liste: 'ufer', wozu: 'hain', i: i + z.saat, r: 2.6 })); // prettier-ignore
        // reeds and tall grasses along the far bank
        let i = 0;
        for (const S of rand(
          z,
          0.95,
          (k, m) =>
            !z.wasser.see &&
            dW[k] < 2.4 &&
            (!z.deck || weit(m, z.deck.m) > 6) &&
            zufall(Math.round(m[0] / 6), Math.round(m[1] / 6) + 1) < 0.62,
          4
        )) {
          // prettier-ignore
          const Q = A.duenn(S, 0.12),
            P = GBFORM.band(Q.map(p => [p[0], p[1]]), 1.15).P;
          if (P && P.length > 3 && i++ < 5) bett(A.duenn(P, 0.08), 'graeser', 'Schilf und Gräser', { rand: 'weich', zone: z.nr }); // prettier-ignore
        }
        buesche(
          z,
          1.3,
          2.6,
          'wild',
          (k, m) => dW[k] > 4 && zufall(Math.round(m[0] / 7), Math.round(m[1] / 7) + 4) < 0.5
        );
      },
      stauden(z) {
        staudengarten(z);
      },
      fest(z) {
        const n = Math.max(2, Math.round(z.m2 / WUNSCH.fest / weiter));
        streu(z, 6.5, 1.8, (m, k) => z.tief[k] < 4.5 && !feuer.some(f => weit(f, m) < 7.5), n).forEach((m, i) => baum(z, m, { liste: 'haus', wozu: 'rand', i: i + z.saat, r: 2 })); // prettier-ignore
        hecke(z, 0.8, 1.8, (k, m) => !zumHaus(z, m) && (L.schau[k] > 0.12 || zufall(Math.round(m[0] / 10), Math.round(m[1] / 10)) < 0.4)); // prettier-ignore
        for (const [i, m] of streu(z, 9, 2.2, (p, k) => z.tief[k] < 4, z.m2 > 400 ? 3 : 2).entries()) if (!imBlick(m, 1)) blumen(z, klecks(m, 1.6 + 0.5 * zufall(i, 3), i + z.saat, 1.25), i); // prettier-ignore
      },
      spiel(z) {
        spielwiese(z);
      },
      tiere(z) {
        // berries give shade and cover against the hawk; the fence goes all round
        for (const S of rand(z, 0.45, (k, m) => !z.ziele.some(p => weit(p, m) < 1.2) && wegNah[k] > 0.5, 1.5, WEITES)) zaeune.push({ L: A.duenn(S, 0.08), h: 1.2, zone: z.nr }); // prettier-ignore
        streu(z, 3, 1.8, m => !z.stall || weit(m, z.stall) > 4.5, Math.round(z.m2 / 38)).forEach(m => straeucher.push({ m, was: 'beeren', zone: z.nr })); // prettier-ignore
        streu(z, 7, 2.6, m => !z.stall || weit(m, z.stall) > 6, Math.max(1, Math.round(z.m2 / WUNSCH.tiere / weiter))).forEach((m, i) => baum(z, m, { liste: 'haus', wozu: 'rand', i: i + z.saat, r: 2 })); // prettier-ignore
      },
      weide(z) {
        for (const S of rand(z, 0.45, (k, m) => wegNah[k] > 0.8, 3, WEITES)) zaeune.push({ L: A.duenn(S, 0.12), h: 1.1, zone: z.nr, koppel: true }); // prettier-ignore
        streu(z, 14, 3, (m, k) => z.tief[k] < 9, Math.max(2, Math.round(z.m2 / WUNSCH.weide / weiter))).forEach((m, i) => baum(z, m, { liste: i ? 'gruppe' : 'gross', wozu: 'solitaer', i: i + z.saat, r: 4 })); // prettier-ignore
      },
      ruhe(z) {
        hecke(z, 0.8, 1.8, (k, m) => !z.ziele.some(p => weit(p, m) < 1.8), 0.8, gerade ? 'schnitt' : 'wild');
        streu(z, 5, 1.7, (m, k) => z.tief[k] < 4 && !feuer.some(f => weit(f, m) < 5.5), Math.max(1, Math.round(z.m2 / WUNSCH.ruhe))).forEach((m, i) => baum(z, m, { liste: 'haus', wozu: 'rand', i: i + z.saat, r: 2 })); // prettier-ignore
        for (const [i, m] of streu(z, 5, 1.7, undefined, 4).entries()) bett(klecks(m, Math.min(1.5, feld(z.tief, ...m) - 0.25), i + z.saat), 'graeser', 'Gräserbeet', { rand: 'weich', zone: z.nr }); // prettier-ignore
      },
      gast(z) {
        streu(z, 6, 1.8, (m, k) => z.tief[k] < 4.5, Math.max(2, Math.round(z.m2 / WUNSCH.gast / weiter))).forEach((m, i) => baum(z, m, { liste: 'gruppe', wozu: 'hain', i: i + z.saat, r: 2.5 })); // prettier-ignore
        buesche(z, 1.3, 2.3, 'wild', (k, m) => !z.ziele.some(p => weit(p, m) < 3) && zufall(Math.round(m[0] / 9), Math.round(m[1] / 9)) < 0.7); // prettier-ignore
      },
      werk(z) {
        // it is not what one wants to see from the terrace
        hecke(z, 0.8, 1.8, (k, m) => zumHaus(z, m) || L.schau[k] > 0.3, 0.75);
        streu(z, 5, 1.7, (m, k) => z.tief[k] < 4 && z.m2 > 140, 1).forEach((m, i) => baum(z, m, { liste: 'haus', wozu: 'rand', i: i + z.saat, r: 2 })); // prettier-ignore
      },
      nutz(z) {
        // the rest of the part, where the beds do not reach: berries and a fruit tree on the north side, that takes no sun
        if (!z.garten) return;
        const N = rahmen([0, 0], gN)(0, 1);
        streu(z, 2.1, 1, (m, k) => wegNah[k] > 1.2, Math.round(z.m2 / 40)).forEach(m => straeucher.push({ m, was: 'beeren', zone: z.nr })); // prettier-ignore
        streu(z, 7, 2.6, m => (m[0] - z.garten.m[0]) * N[0] + (m[1] - z.garten.m[1]) * N[1] > 3, 2).forEach(m => baum(z, m, { liste: 'obst', wozu: 'obst', r: 3.2 })); // prettier-ignore
      },
      feld(z) {
        buesche(z, 1.1, 2.4, 'beeren', (k, m) => !zumHaus(z, m) && zufall(Math.round(m[0] / 9), Math.round(m[1] / 9)) < 0.5); // prettier-ignore
      },
    };
    // ---- beds to walk through, in the language of the idea
    function staudengarten(z) {
      const max = z.m2 * (W.pflege < 2 ? 0.3 : W.pflege > 2 ? 0.5 : 0.42);
      let da = 0,
        i = 0;
      const lege = P => {
        const m2 = GBFORM.inhalt(P);
        if (da + m2 > max * 1.15 && i > 1) return false;
        da += m2;
        blumen(z, P, i++, {});
        return true;
      };
      if (form === 'kreis') {
        // rings round a middle, open in four directions
        const c = ENTFORM.kreis(L, z.tief, { r: [3.4, 11], wert: q => q.r });
        if (c) {
          const g = zufall(z.saat, 4) * 1.5;
          for (let r = 1.7; r + 1.4 < c.r - 0.3; r += 3.6) {
            const r1 = Math.min(r + 2.2, c.r - 0.3),
              n = r < 3 ? 2 : r < 6 ? 3 : 4,
              luecke = 1.5 / ((r + r1) / 2);
            for (let j = 0; j < n; j++) {
              const [a, b] = [g + (j / n) * 6.283 + luecke / 2 + r * 0.35, g + ((j + 1) / n) * 6.283 - luecke / 2 + r * 0.35],
                t = Math.max(3, Math.round(((b - a) * r1) / 1.6)),
                bogen = (q, f, t0) => Array.from({ length: t + 1 }, (_, x) => [c.m[0] + q * Math.cos(f + ((t0 - f) * x) / t), c.m[1] + q * Math.sin(f + ((t0 - f) * x) / t)]); // prettier-ignore
              lege(inWelt([...bogen(r1, a, b).map((p, x) => (x === 0 || x === t ? [...p, 1] : p)), ...bogen(r, b, a).map((p, x) => (x === 0 || x === t ? [...p, 1] : p))])); // prettier-ignore
            }
          }
          sache('quellstein', 'Quellstein', c.m, 1, 1, 0, { rund: true, farbe: '#9fb6bf', o: { ...ALLEIN } });
        }
      } else if (gerade) {
        // long beds side by side, with a grass way between them; on an axis they face each other
        const g = z.quer === undefined ? Math.round(((z.lang - gw + 360) % 180) / 90) * 90 + gw : z.reihe,
          F = rahmen(z.mitte, g),
          her = m => { const e = rahmen([0, 0], g), x = e(1, 0), y = e(0, 1); return [(m[0] - z.mitte[0]) * x[0] + (m[1] - z.mitte[1]) * x[1], (m[0] - z.mitte[0]) * y[0] + (m[1] - z.mitte[1]) * y[1]]; }, // prettier-ignore
          achse = form === 'achse',
          gang = achse ? 2.4 : 1.6;
        // the box of the free ground, in the direction of the beds
        const K0 = [1e9, -1e9, 1e9, -1e9];
        for (let k = 0; k < R.n; k += 2)
          if (z.tief[k] > 1) {
            const [a, b] = her(R.ort(k));
            K0[0] = Math.min(K0[0], a);
            K0[1] = Math.max(K0[1], a);
            K0[2] = Math.min(K0[2], b);
            K0[3] = Math.max(K0[3], b);
          }
        const [B0, L0] = [K0[1] - K0[0], K0[3] - K0[2]],
          n = achse ? 2 * Math.max(1, Math.round((B0 + gang) / (3.6 + gang) / 2)) : Math.max(1, Math.round((B0 + gang) / (3.1 + gang))), // prettier-ignore
          b0 = Math.min(4.2, (B0 - (n - 1) * gang) / n),
          a0 = K0[0] + (B0 - n * b0 - (n - 1) * gang) / 2,
          m = Math.max(1, Math.round((L0 + 1.6) / ((achse ? 18 : 9.5) + 1.6))),
          l0 = (L0 - (m - 1) * 1.6) / m;
        // (from the middle outwards, so that what is left out is at the edge)
        const reihen = Array.from({ length: n }, (_, i) => i).sort((x, y) => Math.abs(x - (n - 1) / 2) - Math.abs(y - (n - 1) / 2)); // prettier-ignore
        for (const j of Array.from({ length: m }, (_, i) => i))
          for (const x of reihen) {
            const a = a0 + x * (b0 + gang),
              b = K0[2] + j * (l0 + 1.6),
              q = b0 > 1.4 && kuerze(z, F, a, a + b0, b, b + l0, 0.7, Math.min(1.8, 0.7 * b0));
            if (q) lege(inWelt([F(q[0], q[2]), F(q[1], q[2]), F(q[1], q[3]), F(q[0], q[3])].map(p => [...p, 1])));
          }
      } else {
        // islands: a big one, smaller ones round it, and grass flows between them
        for (let n = 0; n < 12 && da < max; n++) {
          const c = ENTFORM.kreis(L, z.tief, { r: [2, n ? 3.6 : 4.4], wert: q => q.r * (0.7 + 0.3 * (n ? 1 : mittig(z, q.m))) - 0.01 * weit(q.m, z.mitte) }); // prettier-ignore
          if (!c) break;
          const r = c.r - 0.85,
            P = klecks(c.m, r / 1.12, n + z.saat, 1.06),
            Z = R.maske(GBFORM.kurve(P, true, 0.4));
          if (!lege(P)) break;
          for (let k = 0; k < R.n; k++) if (Z[k]) z.frei[k] = 0;
          z.tief = R.weite(z.frei.map(v => 1 - v));
        }
        neu(z);
      }
      // (a tree of today or a way through its middle leaves no room for that pattern: then single beds, each as large as its spot bears)
      const andere = m => beete.some(b => b.zone === z.nr && GBFORM.abstand(b.P, ...R.welt(...m)) > -1.4);
      for (const m of i < 4 && da < 0.6 * max ? streu(z, 4.6, 1.5, m => !andere(m), 6) : []) {
        if (i > 5 || da > 0.8 * max) break;
        const t = Math.min(2.3, feld(z.tief, ...m) - 0.45);
        if (t < 0.9 || andere(m)) continue;
        lege(
          gerade
            ? inWelt(vier(m, 2 * t * 0.92, 2 * t * 0.7, gw).map(p => [p[0], p[1], 1]))
            : klecks(m, t / 1.12, i + z.saat, 1.06)
        );
      }
      streu(z, 8, 2, (m, k) => z.tief[k] < 4 && !beete.some(b => b.zone === z.nr && GBFORM.abstand(b.P, ...R.welt(...m)) > -0.5), Math.max(1, Math.round(z.m2 / WUNSCH.stauden / weiter))).forEach((m, i) => baum(z, m, { liste: 'haus', wozu: 'rand', i: i + z.saat, r: 2 })); // prettier-ignore
    }
    // ---- room to run in the middle, everything to climb and swing at its edge
    function spielwiese(z) {
      const DINGE = [['riesenschaukel', 'Riesenschaukel', 3.6, 3.1, 2], ['murmelbahn', 'Murmelbahn', 6.7, 1.3, 0.8], ['schaukel', 'Schaukel', 2.4, 1.8, 2], ['wackelbruecke', 'Wackelbrücke', 4, 1.2, 1]], // prettier-ignore
        da = [];
      for (const [typ, name, w, d, luft] of DINGE.slice(0, z.m2 > 300 ? 3 : 2)) {
        let best = null;
        for (let k = 0; k < R.n; k += 2) {
          if (z.tief[k] < Math.min(w, d) / 2 + 0.9 || z.tief[k] > 6 || (dB && dB[k] < WEITES + Math.max(w, d) / 2))
            continue;
          const m = R.ort(k),
            g = seite(m, z.mitte);
          if (da.some(p => weit(p, m) < 6.5) || !passt(z, m, w + 0.6, d + 2 * luft, g, 0.2)) continue;
          const x = 0.6 * glocke(z.tief[k], d / 2 + luft + 0.8, 1.6) + 0.25 * (feld(sicht, ...m) ? 1 : 0) + 0.15 * zufall(k, z.saat); // prettier-ignore
          if (!best || x > best.x) best = { x, m, g };
        }
        if (!best) continue;
        da.push(best.m);
        sache(typ, name, best.m, w, d, best.g, { farbe: '#b0573c', o: {} });
      }
      const f = (z.m2 > 420 && rund(z, [4.2, 5.8], p => (da.some(q => weit(q, p.m) < p.r + 3.6) ? 0 : 0.5 + 0.2 * p.r), 0.8)) || rund(z, [2.6, 3.4], p => (da.some(q => weit(q, p.m) < 6.5) ? 0 : 0.5 + 0.2 * p.r), 0.8); // prettier-ignore
      if (f) {
        const P = klecks(f.m, f.r, z.saat, 1.08);
        // (as high as its foot is wide: earth lies no steeper than one in two)
        sache('huegel-frei', f.r > 4 ? 'Rodelhügel' : 'Rasenhügel', f.m, 2 * f.r, 2 * f.r, 0, {
          rund: true,
          flaeche: P,
          farbe: '#93bf68',
          o: { h: Math.floor(clamp(0.26 * GBFORM.abstand(P, ...R.welt(...f.m)), 0.3, 0.9) * 20) / 20 },
        });
        da.push(f.m);
      }
      streu(z, 7, 1.8, (m, k) => z.tief[k] < 3.4 && !da.some(q => weit(q, m) < 5), Math.max(2, Math.round(z.m2 / WUNSCH.spiel / weiter))).forEach((m, i) => baum(z, m, { liste: 'haus', wozu: 'rand', i: i + z.saat, r: 2 })); // prettier-ignore
    }
    for (const z of B) {
      yield;
      (NACH[z.art] || (() => {}))(z);
    }
    // the tree at the end of the long look; and on an axis an avenue leads the eye there
    if (weitblick) {
      const e = rahmen(weitblick.m, winkel(tm, weitblick.m)),
        z = B[nr[R.zelle(...weitblick.m)] - 1];
      if (z) baeume.unshift({ m: e(0, 2), zone: z.nr, liste: 'gross', wozu: 'solitaer', i: saat, r: 5, frech: true });
      if (form === 'achse' && weitblick.d > 34) {
        const F = rahmen(tm, winkel(tm, weitblick.m));
        for (let b = 10; b < weitblick.d - 9; b += 8.2)
          for (const s of [-1, 1]) {
            const m = F(s * 4.6, b),
              k = R.zelle(...m);
            if (k >= 0 && nr[k] && !art[k]) baeume.unshift({ m, zone: nr[k], liste: 'allee', wozu: 'rand', i: 0, r: 3.2, frech: true, dicht: 0.6 }); // prettier-ignore
          }
      }
    }

    // ---------------- 4 the ground of each part, up to its edge ----------------
    for (const z of B) {
      yield;
      const [a, name] = GRUND[z.art] || ['wiese', z.name],
        // (the ways lie on it: its outline does not ask for them)
        X = maske(k => nr[k] === z.nr && L.innen[k] && !L.bau[k] && !L.wasser[k] && (!art[k] || (flaechen[art[k] - 1].art === 'weg' && flaechen[art[k] - 1].zone))); // prettier-ignore
      z.grund = [];
      if (H && a === 'rasen') {
        const G2 = maske(k => X[k] && zuSteil[k]);
        if (G2.some(x => x)) {
          for (let k = 0; k < R.n; k++) if (G2[k]) X[k] = 0;
          boden(
            z,
            G2,
            'wiese',
            'Hangwiese',
            T('Zu steil für den Mäher: hohes Gras voller Blüten, zweimal im Jahr geschnitten.')
          );
        }
      }
      boden(z, X, a, name, '');
    }
    function boden(z, X, a, name, grund) {
      const Te = R.teile(X);
      Te.m2.forEach((m2, i) => {
        if (m2 < 5) return;
        const Y = maske(k => Te.nr[k] === i),
          U = A.umrisse(Y, { ...(gerade ? { tol: 1.1 * R.q, alleEcken: true } : { tol: 1.6 * R.q, ecke: 400 }), kreise: z.raeume.filter(f => f.r).map(f => [...R.welt(...f.m), f.r]) }); // prettier-ignore
        const f = nimm({ id: `${z.id}-grund${z.grund.length || ''}`, art: a, name, basis: true, zone: z.nr, m: z.mitte, grund }, Y); // prettier-ignore
        if (U) [f.P, f.loecher] = [U.P, U.loecher];
        z.grund.push(f);
      });
    }
    for (const z of B) {
      let best = null;
      for (let k = 0; k < R.n; k += 2) {
        if (!z.in(k) || z.innen[k] < 1.5) continue;
        const m = R.ort(k),
          x = Math.min(z.tief[k], 5) + 0.35 * Math.min(z.innen[k], 9) - 0.05 * weit(m, z.mitte);
        if (!best || x > best.x) best = { x, m };
      }
      z.wort = best ? best.m : z.mitte;
    }
    return { zonen: B, sachen, beete, hecken, zaeune, baeume, straeucher, feuer, weitblick, saat };
  }
  return { schritte, GRENZE };
})();
