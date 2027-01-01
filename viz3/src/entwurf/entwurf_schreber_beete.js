// ===================== entwurf 4p1: ground plans for an allotment, in straight lines (ENTPARZELLEA, pure) =====================
// Falko, 31.12.2026 (F17, package 4): „Schrebergarten 300 m² nach den Regeln für Kleingärten … Jede Vorlage auf jedes legen, ansehen, nachbessern.“
// Nine themes whose beds lie square to the hut. Each is { weg: { belag, b, x: 'mitte' | 'rand' | so far across, weich, fest: what the other ways are made of }, plan(E), neben: [parts for the
// rooms beside it], busch, obst: the trees it likes best }. E, the room: entwurf_schreber_teile.js. The others: entwurf_schreber_wiese.js.
import { ENTTEILE } from './entwurf_klein_teile.js';
import { ENTPARTEILE } from './entwurf_schreber_teile.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTPARZELLEA = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    T = ENTWORTE.T,
    { sonneSatz } = ENTTEILE,
    { GANG, SONNE, kasten, kreis, eck, inhalt, ohne, als, stamm, kueche, beet, kiste, reihen, rasen, teich, sitz, bogen, lavendel, glashaus, stangen, teil, stapel, saum, schluss, hauptweg, quer, komma } = ENTPARTEILE; // prettier-ignore

  // four (or six) beds round a crossing of ways, each with a clipped edge: every year the vegetables move on by one
  const bauerngarten = {
    weg: { belag: 'kies', b: 1.1, x: 'mitte' },
    busch: ['johannisbeere-rot', 'bauernhortensie', 'aronia'],
    plan(E) {
      const { z, w, xw, xl, xr, alt } = E,
        e = schluss(E, 2.7, 3.2),
        // (so wide, or the way paved already: then the crossing lies in the beds, beside the way)
        doppelt = (alt || xl > 4.3) && xl > 3.2,
        q = 0.85, // (the way across)
        s = 0.6, // (the way between two columns)
        ende = doppelt ? e.a : Math.min(e.a, e.b),
        n = clamp(Math.round(ende / 4.3), 1, 4),
        t = (ende - 0.3 - (n - 1) * q) / n,
        Y = i => 0.3 + i * (t + q),
        c = Math.floor((n - 2) / 2), // (the crossing with the round)
        yc = Y(c) + t + q / 2,
        bl = doppelt ? Math.min(2.7, (xl - 0.06 - s) / 2) : Math.min(3.3, xl - 0.06),
        br = Math.min(3.3, w - xr - 0.06),
        S = [...(doppelt ? [[xl - 0.06 - 2 * bl - s, xl - 0.06 - bl - s]] : []), [xl - 0.06 - bl, xl - 0.06], ...(br > 0.9 ? [[xr + 0.06, xr + 0.06 + br]] : [])], // prettier-ignore
        xc = doppelt ? xl - 0.06 - bl - s / 2 : xw,
        kreuz = n > 1 && (doppelt || !alt),
        links = S[0][0],
        r = doppelt ? Math.min(1.1, bl * 0.5, t * 0.5) : Math.min(1.45, t / 2),
        nische = n > 1 && !e.K && xl > 3.2 && [Math.max(0, links - 0.9), yc - 1.05, Math.max(0, links - 0.9) + 1.7, yc + 1.05], // prettier-ignore
        WAS = [['gemuese', 'kraeuter', 'bauern'], ['bauern', 'gemuese', 'kraeuter'], ['gemuese', 'bauern', 'gemuese'], ['kraeuter', 'gemuese', 'bauern']], // prettier-ignore
        NAME = { gemuese: 'Gemüse in Buchs', kraeuter: 'Kräuter in Buchs', bauern: 'Blumen zum Schneiden' },
        GRUND = { gemuese: T('Beete um ein Wegekreuz, wie in alten Bauerngärten: Jedes Jahr rückt das Gemüse ein Beet weiter, so wird der Boden nicht müde.'), kraeuter: T('Petersilie, Schnittlauch und Salbei gleich an der Laube: Zum Abschneiden sind es zehn Schritte.'), bauern: T('Dahlien, Ringelblumen und Kosmeen zwischen dem Gemüse, zum Anschauen und für die Vase.') }, // prettier-ignore
        da = new Set();
      for (let i = 0; i < n; i++)
        S.forEach(([x0, x1], j) => {
          const rechts = br > 0.9 && j === S.length - 1;
          for (const P of ohne(
            kasten(x0, Y(i), x1, Y(i) + t),
            kreuz && !(doppelt && rechts) && kreis(xc, yc, r + 0.1),
            nische && !rechts && kasten(nische[0] - 0.1, nische[1] - 0.1, nische[2] + 0.06, nische[3] + 0.1)
          )) {
            // prettier-ignore
            const was = WAS[i % 4][(rechts && !doppelt ? 1 : j) % 3];
            beet(E, P, was, { kante: true, still: da.has(was), name: NAME[was], grund: da.has(was) ? '' : GRUND[was] });
            da.add(was);
            if (was === 'gemuese' && inhalt(P) > 7) z.ding('bohnentipi', 'Bohnentipi', (x0 + x1) / 2, Y(i) + (i <= c ? t * 0.42 : t * 0.58), 0, -1, { ueber: true }); // prettier-ignore
          }
        });
      hauptweg(E, [[xw, 0], [xw, e.w]]); // prettier-ignore
      for (let i = 0; i < n - 1; i++) {
        const y = Y(i) + t + q / 2,
          b = i === c || !doppelt ? q : s + 0.1;
        quer(E, [[nische && i === c ? nische[2] - 0.05 : links, y], [xl + 0.02, y]], b); // prettier-ignore
        if (br > 0.9) quer(E, [[xr - 0.02, y], [xr + 0.06 + br, y]], b); // prettier-ignore
      }
      if (doppelt) quer(E, [[xc, Y(0)], [xc, Y(n - 1) + t]], s, 'Weg zwischen den Beeten'); // prettier-ignore
      if (kreuz) {
        z.flaeche({ id: 'rondell', art: 'platz', belag: 'kies', name: 'Wegekreuz', kurz: 'Wegekreuz', raum: 'kreuz', drueber: true, P: eck(kreis(xc, yc, r)), grund: T('In der Mitte treffen sich alle Wege an einer Vogeltränke. Amseln holen dafür die Schnecken aus dem Salat.') }).fertig = true; // prettier-ignore
        z.ding('vogeltraenke', 'Vogeltränke', xc, yc, 0, -1);
      }
      if (nische) sitz(E, ...nische, { nach: 'rechts', belag: 'kies', name: 'Bank am Wegekreuz', kurz: 'Bank', grund: T('Am Ende des Querwegs, mit Blick über alle Beete.') }); // prettier-ignore
      if (e.K) sitz(E, ...e.K, { moebel: 'bogen', belag: 'kies', name: 'Rosenbank', kurz: 'Rosenbank', grund: T('Der gerade Weg führt genau hierher: Man sieht die Bank schon von der Terrassentür.') }); // prettier-ignore
      bogen(E, xw, 0.55, { grund: T('Unter Rosen hindurch in den Garten.') });
      E.baum.push({ x: w - 0.3, y: ende * 0.55 }, { x: 0.3, y: ende - 0.6 });
    },
  };

  // a walk of rose arches from the gate to the hut, lavender at its feet, a round lawn in a square of roses beside it
  const rosengarten = {
    weg: { belag: 'kies', b: 1.15 },
    busch: ['johannisbeere-rot', 'rispenhortensie', 'bauernhortensie'],
    plan(E) {
      const { w, d, xw, xl, xr } = E,
        e = schluss(E, 2.9, 3.4),
        n = clamp(Math.round(e.w / 2.9), 2, 6),
        Y = Array.from({ length: n }, (_, i) => 0.6 + ((e.w - 1.1) * i) / (n - 1));
      hauptweg(E, [[xw, 0], [xw, e.w]]); // prettier-ignore
      Y.forEach((y, i) => bogen(E, xw, y, i ? {} : { name: 'Rosengang', grund: T('{n} Bögen vom Tor bis zur Laube: Im Juni geht man durch einen Gang aus Rosen, und jeder Schritt duftet.', { n }) })); // prettier-ignore
      stapel(E, [0, xl - 0.06], [0.3, e.a], [
        teil(3.6, 5, 1, (a, y0, c, y1) => {
          const s = Math.min(c - a, y1 - y0),
            [x, y, r] = [c - s / 2, (y0 + y1) / 2, s / 2 - 0.35],
            N = !e.K && [c - s, y - 0.95, c - s + 1.25, y + 0.95];
          for (const [i, P] of ohne(kasten(c - s, y - s / 2, c, y + s / 2), kreis(x, y, r + 0.05), kasten(x, y - 0.45, c + 0.2, y + 0.45), N && kasten(N[0] - 0.1, N[1] - 0.05, x, N[3] + 0.05)).entries()) beet(E, P, 'rosen', { still: !!i, raum: i ? '' : 'beet', name: 'Rosen im Quadrat', kurz: 'Rosen', grund: T('Vier Ecken voller Rosen um ein Rund aus Rasen: Man sitzt in der Mitte und hat sie ringsum.') }); // prettier-ignore
          const f = rasen(E, eck(kreis(x, y, r)), { name: 'Rasenrund', grund: T('{b} m im Durchmesser, gerade recht für zwei Stühle und eine Decke.', { b: komma(2 * r) }) }); // prettier-ignore
          quer(E, [[x + r - 0.1, y], [xl + 0.02, y]], 0.75, 'Zum Rasenrund'); // prettier-ignore
          if (N) sitz(E, ...N, { nach: 'rechts', belag: 'kies', drin: f, name: 'Rosenbank', kurz: 'Bank', grund: T('Hier blickt man über das Rund und quer durch die Bögen.') }); // prettier-ignore
        }, { weg: 1, breit: 3.2, abend: 1, stamm: 0.7 }), // prettier-ignore
        teil(2.75, 7.5, 1.6, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { name: 'Gemüse hinter Rosen', kurz: 'Gemüse', grund: (n, h) => T('{n} Beete, quer zum Weg: Salat und Möhren stehen in Reihen, der Lavendel davor hält die Läuse fern.', { n }) + sonneSatz(h) }), { sonne: SONNE }), // prettier-ignore
      ]); // prettier-ignore
      if (e.K) sitz(E, ...e.K, { rund: true, moebel: 'bogen', belag: 'kies', name: 'Rosenrund', kurz: 'Rosenrund', grund: T('Am Ende des Rosengangs ein Rund aus Kies, die Bank steht unter dem letzten Bogen.') }); // prettier-ignore
      if (w - xr > 1.6) {
        for (let i = 1; i < n; i++) if (Y[i] < e.b + 0.5) lavendel(E, [[xr + 0.3, Y[i - 1] + 0.45], [xr + 0.3, Y[i] - 0.45]]); // prettier-ignore
        saum(E, xr + 0.62, Math.min(w, xr + 3.2), 0.3, e.b, [['kraeuter', { name: 'Kräuter und Duft', kurz: 'Kräuter', grund: T('Salbei, Thymian und Ysop auf der anderen Seite der Bögen: Auch sie blühen, und die Bienen wissen es.') }], ['essbar'], ['rosen']]); // prettier-ignore
      }
      E.baum.push({ x: w - 0.3, y: d * 0.62 }, { x: 0.3, y: d * 0.5 });
    },
  };

  // beds across the whole width, from the hut to the far end: a garden that feeds
  const selbstversorger = {
    weg: { belag: 'mulch', b: 1.1 },
    busch: ['johannisbeere-rot', 'jostabeere'],
    neben: ['werk', 'glas', 'obst'],
    plan(E) {
      const { w, d, xw, xl, xr } = E,
        e = schluss(E, 2.1, 2.9),
        bank = { belag: 'splitt', name: 'Bank an den Beeten', kurz: 'Bank', grund: T('Zum Erbsenpahlen und Verschnaufen, mit Blick auf die Beete.') }; // prettier-ignore
      hauptweg(E, [[xw, 0], [xw, e.w]]); // prettier-ignore
      stapel(E, [0, xl], [0.3, e.a], [
        teil(2.85, 5, 1, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { kasten: true, name: 'Gemüse in Reihen', kurz: 'Gemüse', grund: (n, h) => T('Quer über die ganze Breite, jedes Beet 1,20 m breit: So erreicht man von beiden Seiten die Mitte und tritt nie auf die Erde.') + sonneSatz(h) }), { sonne: SONNE }), // prettier-ignore
        teil(1.25, 1.4, 0.1, (a, y0, c, y1) => stangen(E, a, y0, c, y1), { weg: 1, luft: GANG, breit: 2.2, stamm: 2 }),
        teil(2.85, 6.7, 1.4, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { kasten: true, still: true, ton: 3 }), { weg: 2, luft: GANG, sonne: SONNE }), // prettier-ignore
      ]); // prettier-ignore
      const B = [xr, Math.min(w, xr + 3.1)],
        dauer = (still, ton) => (a, y0, c, y1) => reihen(E, a, y0, c, y1, { laengs: true, kopf: 0, was: 'essbar', still, ton, name: 'Was jedes Jahr wiederkommt', kurz: 'Dauerbeete', grund: () => T('Rhabarber, Erdbeeren und Spargel bleiben an ihrem Platz: Sie haben Beete für sich, die niemand umgräbt.') }); // prettier-ignore
      if (B[1] - B[0] > 1)
        stapel(E, B, [0.3, e.b], [
          teil(2.4, 5.4, 1, dauer(false, 0)),
          !e.K && teil(1.95, 2.1, 0.1, (a, y0, c, y1) => sitz(E, a + 0.02, y0, Math.min(c, a + 1.7), y1, { nach: 'links', ...bank }), { breit: 1.3, abend: 1, luft: 0.4, stamm: 3 }), // prettier-ignore
          teil(2.4, 5.4, 1, dauer(true, 1), { weg: 1, luft: 0.4 }),
        ]); // prettier-ignore
      if (e.K) sitz(E, ...e.K, bank);
      E.baum.push({ x: w - 0.3, y: d - 0.6 }, { x: 0.2, y: d - 0.5 });
    },
  };

  // the long table stands in the middle, what comes onto it grows an arm's length away on both sides
  const tafelgarten = {
    weg: { belag: 'platten', b: 1.1, fest: 'splitt' },
    busch: ['johannisbeere-rot', 'rispenhortensie'],
    plan(E) {
      const { w, d, xw, xl, xr, durch } = E;
      hauptweg(E, [[xw, 0], [xw, durch ? d : d * 0.72]]); // prettier-ignore
      stapel(E, [0, xl], [0.3, d], [
        teil(1.2, 1.3, 0.1, (a, y0, c, y1) => beet(E, kasten(a, y0, c - 0.06, y1), 'kraeuter', { raum: 'beet', name: 'Kräuter zum Abzupfen', kurz: 'Kräuter', grund: T('Basilikum, Dill und Kresse direkt neben dem Tisch: Jeder nimmt sich selbst.') }), { weg: 2, fest: true }), // prettier-ignore
        teil(3.3, 4, 0.6, (a, y0, c, y1) => sitz(E, Math.max(a, c - 4.8), y0, c, y1, { moebel: 'tafel', belag: 'kies', name: 'Tafel zwischen den Beeten', kurz: 'Lange Tafel', grund: T('Die Tafel steht mitten im Garten, nicht am Rand: Was auf den Tisch kommt, wächst eine Armlänge weiter.') }), { luft: 0.25, abend: 0.5, stamm: 3 }), // prettier-ignore
        teil(2.85, 7.6, 1.5, (a, y0, c, y1) => reihen(E, a, y0, c - 0.02, y1, { laengs: true, name: 'Gemüse für alle', kurz: 'Gemüse', grund: (n, h) => T('{n} lange Beete, von der Tafel bis nach hinten: Tomaten, Zucchini und Salat für zehn Leute.', { n }) + sonneSatz(h) }), { luft: 0.25, sonne: SONNE }), // prettier-ignore
      ]); // prettier-ignore
      if (w - xr > 1) saum(E, xr + 0.06, Math.min(w, xr + 2.4), 0.3, d, [['bauern', { name: 'Blumen für den Tisch', kurz: 'Schnittblumen', grund: T('Dahlien, Zinnien und Kosmeen: Aus diesem Beet kommen die Sträuße für die Tafel.') }], ['essbar'], ['gemuese']]); // prettier-ignore
      E.baum.push({ x: 0.1, y: d * 0.35, g: 1.4 }, { x: w - 0.3, y: d - 0.5 });
    },
  };

  // one sits where the sun goes down, in a ring of white flowers; the beds lie before it
  const abendgarten = {
    weg: { belag: 'platten', b: 1.1, fest: 'splitt' },
    busch: ['rispenhortensie', 'johannisbeere-gold'],
    plan(E) {
      const { z, w, d, xw, xl, xr, durch } = E;
      stapel(E, [0, xl], [0.3, d], [
        teil(2.85, 7, 1.1, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { kasten: true, name: 'Hochbeete', kurz: 'Gemüse', grund: (n, h) => T('{n} Kästen auf dem Weg zum Abendplatz: Man erntet im Vorbeigehen, was gleich auf den Grill kommt.', { n }) + sonneSatz(h) }), { sonne: SONNE }), // prettier-ignore
        teil(4, 6.2, 1.4, (a, y0, c, y1) => {
          const s = Math.min(c - a, y1 - y0),
            x = c - Math.min(c - a, s + 0.8) / 2,
            y = (y0 + y1) / 2,
            r = clamp(s / 2 - 0.85, 1.35, 1.9);
          for (const [i, P] of ohne(kasten(Math.max(a, 2 * x - c), y0, c - 0.06, y1), kreis(x, y, r + 0.05), kasten(x, y - 0.5, c + 0.2, y + 0.5)).entries()) beet(E, P, 'weiss', { still: !!i, raum: i ? '' : 'beet', name: 'Weiße Blüten', grund: T('Weiße Blüten ringsum: In der Dämmerung leuchten sie, wenn alle anderen Farben schon weg sind.') }); // prettier-ignore
          quer(E, [[x + r - 0.1, y], [xl + 0.02, y]], 0.85, 'Zum Abendplatz'); // prettier-ignore
          sitz(E, x - r, y - r, x + r, y + r, { nach: 'rechts', rund: true, moebel: 'grill', belag: 'splitt', name: 'Abendplatz', kurz: 'Abendplatz', grund: T('Grill, zwei Sessel und Laternen. Ein offenes Feuer erlauben viele Anlagen nicht, eine Glut im Grill schon.') }); // prettier-ignore
        }, { abend: 1.4, stamm: 2.5, breit: 2.6 }), // prettier-ignore
      ]); // prettier-ignore
      hauptweg(E, [[xw, 0], [xw, durch ? d : d - 1.5]]); // prettier-ignore
      if (w - xr > 1) saum(E, xr + 0.06, Math.min(w, xr + 2.3), 0.3, d, [['kraeuter', { name: 'Kräuter am Weg', kurz: 'Kräuter', grund: T('Minze, Zitronenmelisse und Salbei für den Tee am Abend.') }], ['weiss'], ['graeser']]); // prettier-ignore
      if (w - xr > 0.4) for (let y = 1.6; y < d - 0.5; y += 3.4) z.ding('laterne-haken', 'Laterne', xr + 0.2, y, -1, 0, { ueber: true }); // prettier-ignore
      E.baum.push({ x: w - 0.3, y: d * 0.5 }, { x: 0.2, y: d * 0.45 });
    },
  };

  // a lawn before the terrace with nothing in it, the sand across the way where one sees it from the table, and for every child a bed of its own
  const familiengarten = {
    weg: { belag: 'platten', b: 1.1, fest: 'splitt' },
    busch: ['johannisbeere-rot', 'johannisbeere-gold'],
    plan(E) {
      const { z, w, d, xw, xl, xr, durch } = E,
        neben = w - xr > 1.85, // (else the sand lies in a corner of the lawn)
        x1 = Math.min(w, xr + 2.4),
        sand = (a, y0, c, y1) => {
          const s = 1.4, // (two square metres: no site asks for less)
            zelt = y1 - y0 > 3.2,
            f = z.flaeche({ id: 'spiel', art: 'spiel', name: 'Sandplatz', raum: 'spiel', drueber: true, P: z.rechteck(a, y0, c, y1), grund: zelt ? T('Ein Sandkasten und ein Spielzelt, nicht höher als 1,50 m und an einem Nachmittag wieder abgebaut: So wollen es die meisten Anlagen.') : T('Ein Sandkasten, an einem Nachmittag wieder abgebaut: So wollen es die meisten Anlagen.') }); // prettier-ignore
          ((f.fertig = true), (f.imRasen = !neben));
          z.sache('sandkasten', 'Sandkasten', (a + c) / 2, y0 + 0.9, s, s, 0, -1, { o: { w: s, d: s }, farbe: '#efdca2', bild: 'sand' }); // prettier-ignore
          if (zelt) z.ding('kinderzelt', 'Spielzelt', (a + c) / 2, y0 + 2.6, neben ? -1 : 1, 0);
        },
        bank = { belag: 'splitt', name: 'Bank an der Wiese', kurz: 'Bank', grund: T('Von hier hat man Sand, Zelt und Ball im Blick, und der Kaffee steht außer Reichweite.') }, // prettier-ignore
        nasch = ['essbar', { name: 'Naschbeet', grund: T('Erdbeeren und Kräuter am Weg: Man pflückt im Vorbeilaufen.') }]; // prettier-ignore
      hauptweg(E, [[xw, 0], [xw, durch ? d : d * 0.8]]); // prettier-ignore
      stapel(E, [0, xl], [0.15, d], [
        teil(4.6, 7.4, 2, (a, y0, c, y1) => {
          const f = rasen(E, z.rechteck(a, y0, c, y1), { name: 'Spielwiese', frei: true, grund: T('{b} × {t} m ohne ein Beet dazwischen, für Ball, Planschbecken und Zelt.', { b: komma(c - a), t: komma(y1 - y0) }) }); // prettier-ignore
          if (neben) return;
          sand(a + 0.05, y0 + 0.3, a + 1.85, y0 + (y1 - y0 > 5.4 ? 3.8 : 2.1));
          sitz(E, c - 1.55, y1 - 2.15, c - 0.05, y1 - 0.1, { nach: 'links', drin: f, ...bank });
        }, { stamm: 0.6, luft: 0 }), // prettier-ignore
        teil(1.25, 1.45, 0.1, (a, y0, c, y1) => {
          const n = clamp(Math.floor((c - a + 0.4) / 1.6), 2, 4),
            b = (c - a - (n - 1) * 0.4) / n;
          z.flaeche({ id: 'kinderbeete', art: 'kueche', name: 'Kinderbeete', kurz: 'Kinderbeete', raum: 'kinder', P: z.rechteck(a, y0, c, y1), grund: T('Für jedes Kind ein eigener Kasten: Was es selbst sät, isst es auch.') }).fertig = true; // prettier-ignore
          for (let i = 0; i < n; i++) kiste(E, [a + i * (b + 0.4), y0, a + i * (b + 0.4) + b, y1], i, { was: i % 2 ? 'gemuese' : 'essbar' }); // prettier-ignore
        }, { weg: 1, luft: 0.35, fest: true, stamm: 2 }), // prettier-ignore
        teil(2.85, 6.6, 1.3, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { name: 'Gemüse für alle', kurz: 'Gemüse', grund: (n, h) => T('{n} Beete hinter der Wiese: Dorthin rollt kein Ball.', { n }) + sonneSatz(h) }), { luft: 0.55, fest: true }), // prettier-ignore
      ]); // prettier-ignore
      if (neben)
        stapel(E, [xr + 0.06, x1], [0.25, d], [
          teil(3.5, 3.7, 0.1, sand, { fest: true, stamm: 2 }),
          teil(1.95, 2.1, 0.1, (a, y0, c, y1) => sitz(E, a, y0, Math.min(c, a + 1.65), y1, { nach: 'links', ...bank }), { luft: 0.1, stamm: 2 }), // prettier-ignore
          teil(2, 12, 2, (a, y0, c, y1) => saum(E, a, c, y0, y1, [nasch, ['bauern']]), { luft: 0.45, fest: true, stamm: 0 }), // prettier-ignore
        ]); // prettier-ignore
      else if (w - xr > 0.9) saum(E, xr + 0.06, x1, 0.3, d, [nasch, ['bauern'], ['essbar']]);
      E.baum.push({ x: w - 0.3, y: d * 0.55, g: 1.3 }, { x: 0.3, y: d - 0.4 });
    },
  };

  // squares of one size in mown grass, like a board: boxes, water, a tree, grasses
  const modern = {
    weg: { belag: 'platten', b: 1.1, fest: 'splitt' },
    busch: ['rispenhortensie', 'johannisbeere-rot'],
    plan(E) {
      const { z, w, d, xw, xl, xr } = E,
        g = 0.5,
        n = clamp(Math.round((xl - 0.3 + g) / (2.1 + g)), 1, 4),
        m = Math.min(2.4, (xl - 0.3 + g) / n - g),
        k = clamp(Math.floor((d - 0.7 + g) / (m + g) + 0.15), 1, 7),
        h = (d - 0.7 + g) / k - g,
        Y = j => 0.6 + j * (h + g),
        fA = rasen(E, z.rechteck(0, 0.15, xl, d), { name: 'Rasen mit Quadraten', kurz: 'Rasen', grund: T('Alle Felder haben dasselbe Maß und liegen wie auf einem Brett: Mehr Linien braucht dieser Garten nicht.') }), // prettier-ignore
        fB = w - xr > 1.4 && rasen(E, z.rechteck(xr, 0.15, w, d), { still: true }),
        da = new Set();
      hauptweg(E, [[xw, 0], [xw, d]]); // prettier-ignore
      const lege = (x, y, m, h, soll, auf) => {
        const was = soll && soll !== 'graeser' && stamm(E, [x, y, x + m, y + h], 0.1).length ? 'graeser' : soll, // (round an old trunk only grasses)
          erst = !da.has(was),
          P = kasten(x, y, x + m, y + h);
        da.add(was);
        if (was === 'kasten') {
          // (wider than an arm reaches: two boxes side by side)
          const q = m > 1.5 ? 2 : 1,
            b = (m - (q - 1) * 0.4) / q,
            f = z.flaeche({ id: 'kueche', art: 'kueche', name: 'Hochbeete', kurz: 'Hochbeete', still: !erst, drueber: true, P: eck(P), grund: erst ? T('Kästen aus Lärche in jedem zweiten Feld, {n} m im Quadrat: Gemüse, das aussieht wie gebaut.', { n: komma(m) }) : '' }); // prettier-ignore
          kueche(E, f);
          (auf.loecher = auf.loecher || []).push(f.P.map(p => [p[0], p[1]]));
          for (let i = 0; i < q; i++) kiste(E, [x + i * (b + 0.4), y, x + i * (b + 0.4) + b, y + h], i + da.size * 2 + Math.round(y)); // prettier-ignore
        } else if (was === 'wasser') teich(E, x, y, x + m, y + h, { eckig: true, drin: auf, name: 'Wasserbecken', grund: m2 => T('Ein Quadrat aus Wasser, {m2} m²: Darin liegt der Himmel, und abends das Licht aus der Laube.', { m2 }) }); // prettier-ignore
        else if (was === 'sitz') sitz(E, x, y, x + m, y + h, { moebel: 'lang', belag: 'platten', drin: auf, name: 'Sitzmauer', kurz: 'Sitzmauer', grund: T('Eine Mauer in Sitzhöhe auf einem der Felder, Gräser im Rücken.') }); // prettier-ignore
        else if (was) beet(E, P, was, { drin: auf, still: !erst, raum: erst ? 'beet' : '', grund: was === 'graeser' ? T('Ein Feld nur aus Gräsern: Bei jedem Wind läuft eine Welle hindurch.') : T('Ein Feld nur aus Kräutern, so nah an der Laube wie möglich.') }); // prettier-ignore
      };
      // what stands on which field, from the terrace to the far end, for one column, two, three and four of them
      const WAS = [[], [['kraeuter'], ['kasten'], ['wasser'], ['kasten'], ['sitz'], ['kasten'], ['graeser']], [['kraeuter', 'wasser'], ['kasten', 'graeser'], ['kasten', 'kasten'], ['sitz', 'kasten'], ['graeser', 'kasten'], ['kasten', 'kraeuter']], [['kraeuter', '', 'wasser'], ['kasten', 'graeser', 'kasten'], ['kasten', 'sitz', 'kasten'], ['graeser', 'kasten', ''], ['kasten', '', 'kasten']], [['kraeuter', '', 'kasten', 'wasser'], ['kasten', 'graeser', 'kasten', ''], ['sitz', 'kasten', '', 'kasten'], ['kasten', '', 'graeser', 'kasten']]][n], // prettier-ignore
        R = WAS.slice(0, k);
      // (the seat does not fall away because the garden is short)
      if (!R.some(q => q.includes('sitz'))) R[R.length - 1] = R[R.length - 1].map((q, i) => (i ? q : 'sitz'));
      for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) lege(xl - 0.3 - m - (n - 1 - i) * (m + g), Y(j), m, h, R[j % R.length][i], fA); // prettier-ignore
      if (fB) for (let j = 0; j < k; j++) lege(xr + 0.3, Y(j), Math.min(m, w - xr - 0.35), h, ['graeser', 'kasten', 'kraeuter', 'kasten', 'graeser', 'kasten'][j % 6], fB); // prettier-ignore
      E.baum.push({ x: w - 0.2, y: d * 0.5 }, { x: 0, y: d - 0.3 });
    },
  };

  // terraces of herbs between low walls of field stones, a spiral, a table at the warm wall
  const mediterran = {
    weg: { belag: 'kies', b: 1.1 },
    busch: ['johannisbeere-gold', 'sommerflieder'],
    plan(E) {
      const { z, w, d, xw, xl, xr } = E,
        e = schluss(E, 2.4, 3.2),
        mauer = (x0, x1, y) => x1 - x0 > 1 && z.linie('mauer-frei', 'Trockenmauer', [[x0, y], [x1, y]], 0.35, { mauer: 'trocken', h: 0.35 }, { farbe: '#b8a98e' }), // prettier-ignore
        tisch = { moebel: 'bistro', belag: 'splitt', name: 'Platz an der warmen Mauer', kurz: 'Bistrotisch', grund: T('Ein kleiner Tisch, zwei Stühle, Töpfe: mehr braucht es nicht für den Kaffee am Vormittag.') }; // prettier-ignore
      hauptweg(E, [[xw, 0], [xw, e.w]]); // prettier-ignore
      const o = stapel(E, [0, xl], [0.35, e.a - (e.K ? 0 : 0.3)], [
        teil(1.5, 1.9, 0.3, (a, y0, c, y1) => beet(E, kasten(a, y0, c - 0.06, y1), 'kraeuter', { raum: 'beet', name: 'Thymian und Salbei', kurz: 'Kräuter', grund: T('Die erste Stufe liegt gleich an der Terrasse: Thymian, Salbei und Rosmarin, magerer Boden, volle Sonne.') }), { fest: true }), // prettier-ignore
        teil(2.85, 6.4, 1.2, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { name: 'Tomaten und Paprika', kurz: 'Gemüse', grund: (n, h) => T('Tomaten, Paprika und Auberginen zwischen den Mauern: Die Steine geben nachts die Wärme des Tages zurück.') + sonneSatz(h) }), { luft: 0.5, sonne: SONNE }), // prettier-ignore
        teil(2, 3.4, 0.6, (a, y0, c, y1) => {
          const n = Math.max(2, Math.floor((y1 - y0) / 0.95));
          z.flaeche({ id: 'mitte', art: 'platz', belag: 'splitt', name: 'Lavendelreihen', raum: als(E, 'mitte'), P: z.rechteck(a, y0, c, y1), grund: T('Reihe an Reihe Lavendel: im Juli blau, das ganze Jahr im Duft.') }).fertig = true; // prettier-ignore
          for (let i = 0; i < n; i++) {
            const y = y0 + 0.4 + ((y1 - y0 - 0.8) * i) / (n - 1);
            z.linie('hecke-frei', 'Lavendel', [[a + 0.3, y], [c - 0.35, y]], 0.5, { hecke: 'lavendel', h: 0.45 }, { farbe: '#8f78b8' }); // prettier-ignore
          }
        }, { weg: 1, luft: 0.5 }), // prettier-ignore
        !e.K && teil(2.3, 2.6, 0.2, (a, y0, c, y1) => sitz(E, Math.max(a, c - 3.4), y0, c, y1, tisch), { luft: 0.5, abend: 0.8, fest: true, stamm: 3 }), // prettier-ignore
      ]); // prettier-ignore
      for (const q of o.slice(1)) mauer(0.05, xl - 0.4, q.y0 - 0.25);
      if (o.length && !e.K) mauer(Math.max(0.05, xl - 3.4), xl - 0.1, o[o.length - 1].y1 + 0.22);
      if (e.K) {
        sitz(E, ...e.K, tisch);
        mauer(e.K[0], e.K[2], e.K[3] + 0.22);
      }
      if (w - xr > 1) {
        const x1 = Math.min(w, xr + 2.6),
          ym = e.b * 0.45,
          g = x1 - xr > 1.9 ? 1.1 : 0.25; // (room for the spiral between both)
        beet(E, kasten(xr + 0.06, 0.35, x1, ym - g), 'kraeuter', { still: true });
        if (e.b - ym > 2.4) beet(E, kasten(xr + 0.06, ym + g, x1, e.b), 'lavendel', { still: true });
        if (g > 1) z.ding('sz-kraeuterspirale', 'Kräuterspirale', xr + 1.05, ym, -1, 0);
      }
      E.baum.push({ x: w - 0.3, y: d * 0.75, g: 1.3 }, { x: 0.3, y: d - 0.5 });
    },
  };

  // a boardwalk dead straight through a meadow, boxes of larch left and right in one beat
  const skandinavisch = {
    weg: { belag: 'bohlen', b: 1.2, x: 'mitte', fest: 'splitt' },
    busch: ['johannisbeere-rot', 'aronia'],
    plan(E) {
      const { z, w, d, xw, xl, xr, alt } = E,
        e = schluss(E, 2.7, 3.6),
        ende = Math.min(e.a, e.b),
        deckSitz = { moebel: 'deck', belag: 'holz', name: 'Holzdeck', kurz: 'Holzdeck', grund: T('Ein Deck aus Lärche, zwei Sessel mit Fell, Laternen für den Abend: So sitzt man auch im März draußen.') }, // prettier-ignore
        fA = rasen(E, z.rechteck(0, 0.15, alt ? xl : w, d), { art: 'wiese', name: 'Wiese', grund: alt ? T('Gras, Kornblumen und Margeriten, zweimal im Jahr gemäht: Sie steht bis an den Weg.') : T('Gras, Kornblumen und Margeriten, zweimal im Jahr gemäht: Sie steht bis an den Steg.') }), // prettier-ignore
        fB = alt && w - xr > 0.9 ? rasen(E, z.rechteck(xr, 0.15, w, d), { art: 'wiese', still: true }) : fA;
      hauptweg(E, [[xw, 0], [xw, e.w]], { grund: T('Ein Steg aus Lärche, schnurgerade: Man geht trocken, und die Wiese wächst bis an die Bretter.') }); // prettier-ignore
      const n = Math.max(2, Math.floor((ende - 0.5) / 2.1)),
        platz = (ende - 0.5) / n,
        // (two beats at the far end of the wide side: a deck. Where the deck lies at the end of the way already: a greenhouse)
        deck = !e.K && n > 3 && xl > 3 ? n - 2 : -1,
        glas = e.K && ende > 8 && xl > 2.9 ? n - 1 : -1,
        ORTE = [];
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1]) {
          const l = clamp((s < 0 ? xl : w - xr) - 0.7, 0, 4),
            y = 0.5 + platz * i + (platz - 1.2) / 2,
            x0 = s < 0 ? xl - 0.25 - l : xr + 0.25;
          if (l < 0.95) continue;
          if (s < 0 && deck > 0 && i >= deck) {
            if (i === deck) sitz(E, xl - Math.min(3.4, xl - 0.2), y + 0.1, xl + 0.04, y + platz + 1.1, { ...deckSitz, drin: fA }); // prettier-ignore
          } else if (s < 0 && i === glas) glashaus(E, xl - 0.25 - 1.3, y + 0.5, 2.1, 2.5, 1, 0);
          else if (!stamm(E, [x0, y, x0 + l, y + 1.2], 0.3).length) ORTE.push([x0, y, x0 + l, y + 1.2, i * 2 + (s > 0 ? 1 : 0), s < 0 ? fA : fB]); // prettier-ignore
        }
      ORTE.forEach(([a, c, b, t, farbe, auf], i) => {
        const f = z.flaeche({ id: 'kueche', art: 'kueche', name: 'Kästen im Takt', kurz: 'Hochbeete', still: i > 0, drueber: true, P: z.rechteck(a, c, b, t), grund: i ? '' : T('{n} Kästen im selben Takt, links und rechts vom Weg: Salat, Dill, Kartoffeln und Mangold.', { n: ORTE.length }) }); // prettier-ignore
        kueche(E, f);
        (auf.loecher = auf.loecher || []).push(f.P.map(p => [p[0], p[1]]));
        kiste(E, [a, c, b, t], farbe);
      });
      if (e.K) sitz(E, ...e.K, { ...deckSitz, drin: fA });
      E.baum.push({ x: w - 0.3, y: d * 0.6, g: 1.3 }, { x: 0.1, y: d - 0.4 });
    },
  };
  return { bauerngarten, rosengarten, selbstversorger, tafelgarten, abendgarten, familiengarten, modern, mediterran, skandinavisch }; // prettier-ignore
})();
