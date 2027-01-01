// ===================== entwurf 4p2: ground plans for an allotment, round meadow, lawn and water (ENTPARZELLEB, pure) =====================
// Eight themes that are about something else than beds: water, a hammock, a clearing, a round lawn. The vegetables lie round it, in front of it or in the bends of the way.
// What a theme is made of: entwurf_schreber_beete.js, where the other nine are. E, the room: entwurf_schreber_teile.js.
import { GBFORM } from '../gbau/gb_form.js';
import { ENTTEILE } from './entwurf_klein_teile.js';
import { ENTPARTEILE } from './entwurf_schreber_teile.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTPARZELLEB = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    T = ENTWORTE.T,
    { feuerGeht, sonneSatz } = ENTTEILE,
    { TEICH, SONNE, kasten, kreis, oval, inhalt, ohne, als, kueche, beet, reihen, rasen, teich, sitz, spielplatz, bogen, schluessel, teil, stapel, saum, nische, schluss, hauptweg, quer, komma } = ENTPARTEILE; // prettier-ignore

  // a way swings through a meadow; in its bays lie a small pond and round beds one reaches from the middle
  const naturgarten = {
    weg: { belag: 'mulch', b: 1.05, weich: true },
    busch: ['johannisbeere-gold', 'aronia'],
    plan(E) {
      const { z, w, d, G, xl, xr, ter, alt } = E,
        // (beside a straight way of today a narrower one swings through the wide side)
        [X1, b] = alt ? [xl - 0.25, 0.8] : [w, E.b],
        m = X1 / 2,
        s = clamp(0.21 * X1, 0.5, 1.7),
        ein = clamp(m, ter[0] + b / 2 + 0.1, Math.max(ter[0] + b / 2 + 0.1, Math.min(ter[1], X1) - b / 2 - 0.1)),
        x0 = alt && ter[0] > X1 - 0.9 ? X1 : ein,
        x1 = alt ? X1 : G ? clamp(G[0], b, w - b) : m,
        n = d > 11.5 ? 3 : 2, // (so many bays, the first on the left)
        X = y => {
          const [a, e] = [clamp(1 - y / 2, 0, 1) ** 2, clamp(1 - (d - y) / 2, 0, 1) ** 2];
          return (m + s * Math.sin((y / d) * n * Math.PI)) * (1 - a) * (1 - e) + x0 * a + x1 * e;
        },
        P = Array.from({ length: 13 }, (_, i) => [X((d * i) / 12), (d * i) / 12]),
        f = rasen(E, z.weich(0, 0.25, X1, d, 1.5), { art: 'wiese', name: 'Blumenwiese', grund: T('Margeriten, Wiesensalbei und Glockenblumen, zweimal im Jahr gemäht: Der Weg führt mitten hindurch.') }); // prettier-ignore
      if (alt) quer(E, [...P.slice(0, -1), [xl + 0.05, d - 0.25]], b, 'Pfad durch die Wiese', { weich: true });
      else hauptweg(E, P);
      // what lies in the bays: on the outer side of every bend, as much room as the way leaves
      const bucht = (i, innen) => {
          const y = (d * (i + 0.5)) / n,
            links = (i % 2 === 0) !== innen;
          return { y, links, x0: links ? 0.15 : X(y) + b / 2 + 0.3, x1: links ? X(y) - b / 2 - 0.3 : X1 - 0.15, h: innen ? 2.7 : d / n - 0.5 }; // prettier-ignore
        },
        // (in a short garden the bays lie close together: what is there first keeps its place)
        da = [],
        voll = K => da.some(k => K[0] < k[2] + 0.25 && K[2] > k[0] - 0.25 && K[1] < k[3] + 0.25 && K[3] > k[1] - 0.25),
        rund = (B, was, q) => {
          let r = clamp(Math.min((B.x1 - B.x0) / 2, B.h / 2), 0.9, 1.5);
          const [x, y] = [B.links ? B.x1 - r : B.x0 + r, B.y + (B.h < 2.8 ? 0.3 : 0)];
          // (the way comes nearer above and below than beside it)
          for (let v = Math.max(0, y - 2.5); v < Math.min(d, y + 2.5); v += 0.2) r = Math.min(r, Math.hypot(X(v) - x, v - y) - b / 2 - 0.2); // prettier-ignore
          const K = [x - r, y - r, x + r, y + r];
          if (B.x1 - B.x0 < 1.9 || r < 0.85 || voll(K)) return null;
          da.push(K);
          return schluessel(E, x, y, r, B.links ? 1 : -1, was, { drin: f, ...q });
        },
        B0 = bucht(0, false),
        tw = Math.min(B0.x1 - B0.x0, 4.4),
        th = Math.min(1.45, B0.h / 2);
      teich(E, B0.x1 - tw, B0.y - th, B0.x1, B0.y + th, { drin: f, grund: m2 => T('{m2} m², mit flachem Ufer: Libellen kommen im ersten Sommer, und jeder Igel findet wieder heraus. Mehr als acht erlauben viele Anlagen nicht.', { m2 }) }); // prettier-ignore
      da.push([B0.x1 - tw, B0.y - th, B0.x1, B0.y + th]);
      // the log one sits on looks over the meadow: across the way of today, or where the way crosses from one bay to the next
      const stammbank = { moebel: 'stamm', belag: 'splitt', name: 'Platz am Insektenhaus', kurz: 'Stammbank', grund: T('Ein Stamm zum Sitzen, daneben Totholz und ein Haus für Wildbienen: Von Mai an summt es hier.') }; // prettier-ignore
      if (alt && w - xr > 1.4) {
        const re = Math.min(w, xr + 2.3),
          [y0, y1] = [B0.y - 1, B0.y + 1];
        sitz(E, xr + 0.05, y0, Math.min(w, xr + 1.55), y1, { ...stammbank, nach: 'links' });
        if (y0 > 2) beet(E, kasten(xr + 0.06, 0.3, re, y0 - 0.45), 'kraeuter', { raum: 'beet', name: 'Kräuter am Weg', kurz: 'Kräuter', grund: T('Oregano, Thymian und Salbei: Sie schmecken uns, und die Blüten den Wildbienen.') }); // prettier-ignore
        saum(E, xr + 0.06, re, y1 + 0.45, d, [['falter', { name: 'Blüten für Falter', grund: T('Sonnenhut, Dost und Fetthenne: Hier sitzen im August die Schmetterlinge.') }], ['essbar']]); // prettier-ignore
        z.ding('insektenhaus', 'Insektenhaus', Math.min(w - 0.3, xr + 1.9), B0.y, -1, 0);
      } else {
        const y = d / n, // (between the first bay and the second)
          x = X(y) - b / 2;
        if (x > 1.9) {
          const a = Math.max(0.1, x - 2.35);
          sitz(E, a, y - 1, x - 0.1, y + 1, { ...stammbank, nach: 'rechts', drin: f });
          da.push([a, y - 1, x - 0.1, y + 1]);
          for (const [id, name, u, v] of [['insektenhaus', 'Insektenhaus', Math.max(0.2, a - 0.25), y], ['sz-totholz', 'Totholz', a + 0.7, y + 1.75]]) if (z.platzFuer(u, v, 0.9, 1, 1, 0) && !(id === 'sz-totholz' && voll([u - 0.45, v - 0.6, u + 0.45, v + 0.95]))) (z.ding(id, name, u, v, 1, 0), da.push([u - 0.45, v - 0.9, u + 0.45, v + 0.9])); // prettier-ignore
        }
      }
      rund(bucht(1, false), 'gemuese', { name: 'Schlüssellochbeete', kurz: 'Schlüssellochbeet', grund: T('Rund, mit einem Schlitz zum Hineintreten: Von der Mitte erreicht man jede Pflanze, und nichts in diesem Garten ist gerade.') }); // prettier-ignore
      if (n > 2) rund(bucht(2, false), 'gemuese', { still: true });
      // (on the inner side of a bend there is room for a smaller one)
      for (let i = 0; i < n; i++) rund(bucht(i, true), i ? 'gemuese' : 'kraeuter', { still: true });
      E.baum.push({ x: X1 - 0.5, y: d * 0.12, g: 0.8 }, { x: w - 0.3, y: d * 0.55, g: 1.4 }, { x: 0.4, y: d - 0.5 });
    },
  };

  // a clearing; fruit trees, berries and herbs stand round it in three storeys, the way goes round it
  const waldgarten = {
    weg: { belag: 'mulch', b: 1.05, weich: true },
    busch: ['aronia', 'johannisbeere-gold', 'hasel'],
    plan(E) {
      const { w, d, G, b, ter, xl, xr, alt } = E,
        bb = Math.min(d / 2 - (alt ? 0.5 : 1.7), 5),
        cy = d / 2 + (alt ? 0 : -0.1),
        breit = alt ? Math.min((xl - 0.2) / 2, 3) : Math.min((w - b) / 2 - 0.7, 3.1),
        // (an old trunk beside the way: the clearing is narrower there, and the way passes it)
        eng = alt ? [] : E.staemme.filter(t => Math.abs(t[1] - cy) < bb + 0.6 && t[0] > 1.5 + breit).map(t => (t[0] - b - 1.15) / 2), // prettier-ignore
        a = Math.min(breit, ...eng.filter(v => v > 1.5)),
        cx = alt ? xl - 0.15 - a : 0.7 + a,
        xs = cx + a + b / 2 + 0.12; // (the way outside the clearing, on the side of the gate)
      if (!alt) {
        const x0 = clamp(cx, ter[0] + b / 2 + 0.1, Math.max(ter[0] + b / 2 + 0.1, ter[1] - b / 2 - 0.1)),
          x1 = G ? clamp(G[0], b, w - b) : cx;
        hauptweg(E, [[x0, 0], [x0 + (xs - x0) * 0.6, Math.max(0.9, cy - bb)], [xs, cy - bb * 0.4], [xs, cy + bb * 0.4], [x1 + (xs - x1) * 0.55, Math.min(d - 0.5, cy + bb + 0.3)], [x1, d]]); // prettier-ignore
      }
      const f = rasen(E, oval(cx, cy, a, bb), { art: 'wiese', name: 'Lichtung', grund: T('Die Lichtung zwischen Obst und Beeren: Hier fällt die Sonne bis auf den Boden, und die Kinder finden immer etwas zu essen.') }); // prettier-ignore
      if (alt) quer(E, [[cx + a - 0.5, cy], [xl + 0.05, cy]], 0.9, 'Zur Lichtung'); // prettier-ignore
      // (round beds in it, where the sun comes longest, and between them one sits)
      const r = clamp(a * 0.52, 0.95, 1.4),
        x = cx - a * 0.2;
      schluessel(E, x, cy - bb * 0.52, r, 1, 'gemuese', { drin: f, name: 'Beete in der Lichtung', kurz: 'Gemüse', grund: T('Runde Beete, wo am längsten die Sonne scheint. Der Schlitz zeigt zum Weg.') }); // prettier-ignore
      if (bb > 3.9) schluessel(E, x, cy + bb * 0.56, r * 0.95, 1, 'gemuese', { drin: f, still: true });
      sitz(E, cx - a + 0.25, cy - 1.05, cx - a + 2.1, cy + 1.05, { nach: 'rechts', moebel: 'stamm', belag: 'splitt', drin: f, name: 'Platz unterm Obstbaum', kurz: 'Stammbank', grund: T('Ein Stamm als Bank, darüber die Quitte: im Mai Blüten, im Oktober der Duft.') }); // prettier-ignore
      if (alt && w - xr > 1) saum(E, xr + 0.06, Math.min(w, xr + 2.4), 0.3, d, [['kraeuter', { name: 'Kräuter am Waldrand', kurz: 'Kräuter', grund: T('Bärlauch, Waldmeister und Minze: das Erdgeschoss des Waldgartens.') }], ['essbar'], ['schatten']]); // prettier-ignore
      E.baum.push({ x: 0.1, y: cy, g: 2 }, { x: w - 0.2, y: cy - bb * 0.8, g: 1.6 }, { x: w - 0.3, y: d - 0.5, g: 1.5 }, { x: 0.2, y: d - 0.4 }); // prettier-ignore
      E.wald = true;
    },
  };

  // a basin with straight edges one dips the watering can in, a deck beside it, and behind it the vegetables
  const wassergarten = {
    weg: { belag: 'bohlen', b: 1.1, fest: 'splitt' },
    busch: ['johannisbeere-rot', 'rispenhortensie'],
    plan(E) {
      const { w, d, W, xw, xl, xr } = E,
        e = schluss(E, 2.4, 3.3);
      hauptweg(E, [[xw, 0], [xw, e.w]]); // prettier-ignore
      stapel(E, [0, xl], [0.35, e.a], [
        teil(5.2, 5.9, 0.5, (a, y0, c, y1) => {
          // (iris and loosestrife frame it on three sides, on the fourth one lies with one's feet almost in it)
          const l = Math.min(c - a - 0.8, 4.2),
            b = Math.min(1.9, TEICH / l),
            tief = Math.min(2.3, y1 - y0 - b - 1.15),
            [x, y] = [c - 0.06 - l, y0 + 0.85],
            yd = y + b + 0.02;
          for (const [i, P] of ohne(kasten(Math.max(a, x - 1.3), y0, c - 0.06, yd + tief), kasten(x - 0.05, y - 0.05, c + 0.2, yd + tief + 0.2)).entries()) beet(E, P, 'feucht', { still: !!i, raum: i ? '' : 'beet', name: 'Iris und Blutweiderich', kurz: 'Iris', grund: T('Was gern nasse Füße hat, steht am Wasser: Iris, Blutweiderich und Sumpfdotterblumen.') }); // prettier-ignore
          const W0 = teich(E, x, y, x + l, y + b, { eckig: true, name: 'Schöpfbecken', grund: m2 => T('{m2} m² Wasser gleich am Weg, in das man die Gießkanne taucht: Die Sonne hat es schon gewärmt, das mögen Tomaten lieber als kaltes aus der Leitung.', { m2 }) }); // prettier-ignore
          if (!W0) beet(E, kasten(x, y, x + l, y + b), 'feucht', { still: true });
          sitz(E, x, yd, c, yd + tief, { moebel: 'liegen', belag: 'holz', name: W.kinder ? 'Holzdeck am Sand' : 'Holzdeck am Wasser', kurz: 'Holzdeck', grund: W.kinder ? T('Zwei Liegestühle gleich neben dem Sand: Die Großen ruhen, die Kleinen bauen.') : T('Zwei Liegestühle, die Füße fast im Wasser. Hier sitzt man, wenn die Libellen kommen.') }); // prettier-ignore
        }, { breit: 3, abend: 1, stamm: 3 }), // prettier-ignore
        teil(1.25, 8, 1.4, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { name: 'Gemüse am Wasser', kurz: 'Gemüse', grund: (n, h) => T('{n} Beete, keines weiter als zehn Schritte vom Schöpfbecken.', { n }) + sonneSatz(h) }), { luft: 0.55, sonne: SONNE }), // prettier-ignore
      ]); // prettier-ignore
      if (w - xr > 1) saum(E, xr + 0.06, Math.min(w, xr + 2.5), 0.35, e.b, [['feucht'], ['essbar', { name: 'Rhabarber und Erdbeeren', kurz: 'Naschbeet', grund: T('Rhabarber hat große Blätter und großen Durst: Er steht dem Wasser gegenüber.') }], ['kraeuter']]); // prettier-ignore
      if (e.K) sitz(E, ...e.K, { belag: 'holz', name: 'Bank am Ende des Stegs', kurz: 'Bank', grund: T('Der Steg führt am Wasser entlang bis hierher, mit Blick zurück über den ganzen Garten.') }); // prettier-ignore
      E.baum.push({ x: w - 0.3, y: d * 0.7 }, { x: 0.2, y: d - 0.5 });
    },
  };

  // the rain from the roof runs in an open channel past the beds into a hollow where it sinks in
  const regengarten = {
    weg: { belag: 'splitt', b: 1.1 },
    busch: ['johannisbeere-rot', 'rispenhortensie', 'aronia'],
    plan(E) {
      const { z, w, d, L, xw, xl, xr, Z } = E,
        e = schluss(E, 2.3, 3),
        dach = L.haus ? Math.round(inhalt(L.haus.foot) * 20) : 0,
        bank = { belag: 'splitt', name: 'Bank an der Mulde', kurz: 'Bank', grund: T('Nach dem Gewitter sieht man hier dem Wasser beim Verschwinden zu.') }, // prettier-ignore
        xk = 0.7; // (the channel runs near the border, the beds lie between it and the way)
      let mulde = null;
      hauptweg(E, [[xw, 0], [xw, e.w]]); // prettier-ignore
      stapel(E, [0, xl], [0.3, e.a], [
          teil(1.25, 7.5, 1.3, (a, y0, c, y1) => reihen(E, a + 1.35, y0, c, y1, { name: 'Gemüse an der Rinne', kurz: 'Gemüse', grund: (n, h) => T('{n} Beete neben der Rinne: Nach jedem Regen sind sie gegossen.', { n }) + sonneSatz(h) }), { fest: true }), // prettier-ignore
          teil(2.8, 5, 1.4, (a, y0, c, y1) => {
            const f = z.flaeche({ id: 'mulde', art: 'beet', mulde: 0.3, pflanzung: 'feucht', name: 'Mulde für den Regen', kurz: 'Regenmulde', raum: 'mulde', P: z.oval((a + c) / 2, (y0 + y1) / 2, (c - a) / 2 - 0.1, (y1 - y0) / 2, 16), grund: dach ? T('Ein Gewitter bringt vom Dach der Laube rund {l} Liter. Hier versickern sie in einem Tag, Iris, Seggen und Blutweiderich mögen beides, nass und trocken.', { l: dach }) : T('Hier sammelt sich der Regen und versickert in einem Tag. Iris, Seggen und Blutweiderich mögen beides, nass und trocken.') }); // prettier-ignore
            f.r = Math.min(c - a, y1 - y0) / 2;
            mulde = { y0, y1 };
          }, { fest: true }), // prettier-ignore
          !e.K && w - xr <= 1.4 && nische(E, 'falter', bank, { fest: true, weg: 1 }),
        ]); // prettier-ignore
      const m = mulde && mulde.y0 > 1 ? mulde : null;
      if (m) {
        const P = [[xk, 0.1], [xk - 0.12, m.y0 * 0.35], [xk + 0.15, m.y0 * 0.7], [xk + 0.35, m.y0 + 0.55]], // prettier-ignore
          lu = P.map(p => z.p(p[0], p[1])),
          LW = Z.inWelt(lu),
          dicht = GBFORM.kurve(LW, false, 0.25);
        Z.nimm({ id: 'rinne', art: 'rinne', name: 'Rinne für das Dachwasser', kurz: 'Rinne', linie: LW, lu, dicht, b: 0.45, eigen: true, grund: T('Das Fallrohr der Laube endet in einer offenen Rinne aus Kies und Feldsteinen: Kinder lassen darin Rindenboote fahren.') }, L.R.linie(dicht, 0.45, true)); // prettier-ignore
      }
      if (w - xr > 1) {
        const ym = m ? (m.y0 + m.y1) / 2 : d / 2,
          hier = !e.K && w - xr > 1.4,
          re = Math.min(w, xr + 2.5);
        saum(E, xr + 0.06, re, 0.3, hier ? ym - 1.5 : e.b, [['kraeuter', { name: 'Kräuter am Weg', kurz: 'Kräuter', grund: T('Oregano, Thymian und Salbei: Sie schmecken uns, und die Blüten den Wildbienen.') }], ['essbar']]); // prettier-ignore
        if (hier) {
          sitz(E, xr + 0.05, ym - 1, Math.min(w, xr + 1.65), ym + 1, { nach: 'links', ...bank });
          if (e.b - ym > 2.6) beet(E, kasten(xr + 0.06, ym + 1.45, re, e.b), 'falter', { still: true });
        }
      }
      if (e.K) sitz(E, ...e.K, bank);
      E.baum.push({ x: w - 0.3, y: d * 0.35 }, { x: 0.3, y: d - 0.3 });
    },
  };

  // an oval of thyme and clover with the hammock in its middle, the herbs run round it like the brim of a hat
  const haengematte = {
    weg: { belag: 'splitt', b: 1.05 },
    busch: ['johannisbeere-gold', 'aronia'],
    plan(E) {
      const { z, w, d, xw, xl, xr, durch, Z } = E;
      const o = stapel(E, [0, xl], [0.3, d], [
        teil(5, 7.2, 1.4, (a, y0, c, y1) => {
          const ra = Math.min((c - a) / 2, 2.9),
            [x, y, rb] = [c - 0.06 - ra, (y0 + y1) / 2, (y1 - y0) / 2],
            rand = ra - 1 > 1.25 ? 1 : 0.75,
            innen = oval(x, y, ra - rand, rb - rand);
          for (const [i, P] of ohne(oval(x, y, ra, rb), innen, kasten(x, y - 0.5, c + 0.3, y + 0.5)).entries()) beet(E, P, 'kraeuter', { still: !!i, raum: i ? '' : 'beet', name: 'Kräuterkranz', grund: T('Lavendel, Thymian und Minze im Kranz um die Hängematte: Man liegt mitten im Duft.') }); // prettier-ignore
          // (one lies there: for the judge a place to go to)
          Z.raum.baumplatz = rasen(E, innen, { art: 'wiese', name: 'Hängematte im Gras', kurz: 'Hängematte', grund: T('Die Hängematte steht mitten im Garten, weil es um sie geht: Rundum Gras bis zur Hüfte, und von der Straße hört man nichts.') }); // prettier-ignore
          quer(E, [[x + ra - rand - 0.15, y], [xl + 0.02, y]], 0.85, 'Zur Hängematte'); // prettier-ignore
          z.ding('haengematte', 'Hängematte', x, y, -1, 0.25);
        }, { breit: 3.3, abend: 0.8, stamm: 1.2 }), // prettier-ignore
        teil(1.25, 6.6, 1.1, (a, y0, c, y1) => reihen(E, a, y0, c, y1, { name: 'Beete für zwischendurch', kurz: 'Gemüse', grund: (n, h) => T('{n} Beete, mehr nicht: Wer in der Hängematte liegt, will nicht den ganzen Sommer jäten.', { n }) + sonneSatz(h) }), { sonne: SONNE }), // prettier-ignore
      ]); // prettier-ignore
      // (to the gate, else as far as the last bed)
      hauptweg(E, [[xw, 0], [xw, durch ? d : Math.min(d, o.length ? (o[o.length - 1].y0 + o[o.length - 1].y1) / 2 + 0.3 : d * 0.6)]]); // prettier-ignore
      if (w - xr > 1)
        stapel(E, [xr, Math.min(w, xr + 3)], [0.3, d], [
          teil(3, 8, 1, (a, y0, c, y1) => rasen(E, z.weich(a + 0.05, y0, c, y1, 0.7), { art: 'wiese', name: 'Hohe Wiese', grund: T('Zweimal im Jahr gemäht, sonst darf hier alles blühen.') }), { stamm: 0.3 }), // prettier-ignore
          teil(2.6, 5, 0.8, (a, y0, c, y1) => beet(E, kasten(a + 0.06, y0, c, y1), 'essbar', { raum: 'beet' }), { weg: 1, luft: 0.5 }), // prettier-ignore
        ]); // prettier-ignore
      E.baum.push({ x: w - 0.6, y: d * 0.3, g: 1.5 }, { x: 0.3, y: d - 0.4 });
    },
  };

  // a round lawn between deep borders; the way runs round it and under roses into a kitchen garden of its own
  const landhaus = {
    weg: { belag: 'kies', b: 1, weich: true },
    busch: ['bauernhortensie', 'johannisbeere-rot', 'aronia'],
    plan(E) {
      const { w, d, b, ter, xw, xl, xr, alt, durch } = E;
      if (!alt && d > 5.2 && (w > 9 && !durch ? w > d * 0.9 : w > 7.2 && d < 9.5)) return landhausBreit(E);
      // (the way comes round the lawn to its middle)
      const e = schluss(alt ? E : { ...E, xw: w / 2, xl: w / 2 - b / 2, xr: w / 2 + b / 2 }, 2.5, 3.2),
        // (beside a way of today the lawn lies in the wide side, else in the middle, and the way goes round it)
        r = alt ? clamp(Math.min((xl - 0.9) / 2, d * 0.2), 1.3, 2.7) : clamp(Math.min((w - 2 * b - 0.3) / 2, d * 0.22), 1.7, 3),
        [cx, cy] = alt ? [xl - 0.5 - r, r + 1] : [w / 2, r + 1.05],
        rw = r + 0.1 + b / 2, // (the way round it)
        yt = alt ? cy + r + 0.55 : cy + rw + b / 2 + 0.1, // (where the borders end)
        x0 = clamp(cx + rw * 0.8, ter[0] + b / 2 + 0.1, Math.max(ter[0] + b / 2 + 0.1, ter[1] - b / 2 - 0.1)),
        ba = alt ? 1.25 : clamp(cx - r - 0.05, 1.15, 1.35),
        N = [cx - r - ba + 0.1, cy - 1, cx - r + 0.1, cy + 1], // (the white bench, in a bay of the border)
        hat = N[0] > -0.1 && !e.K,
        drueben = alt && !hat && !e.K && w - xr > 1.4, // (no bay for it: then across the way)
        bank = { belag: 'kies', name: 'Weiße Bank', kurz: 'Bank', grund: T('Eine weiße Bank im Staudenbeet, Hortensien im Rücken: der Platz für den Nachmittag.') }, // prettier-ignore
        offen = alt ? [kreis(cx, cy, r + 0.05, 36), kasten(cx, cy - 0.45, xl + 1, cy + 0.45)] : [kreis(cx, cy, rw + b / 2 + 0.05, 36), kasten(cx - b / 2, yt - 0.5, cx + b / 2, yt + 2), kasten(x0 - b / 2 - 0.1, -1, x0 + b / 2 + 0.1, 1)]; // prettier-ignore
      for (const [i, P] of ohne(kasten(Math.max(0, cx - r - 1.5), 0.35, alt ? xl - 0.06 : Math.min(w, cx + rw + b / 2 + 1.5), yt), ...offen, hat && kasten(N[0] - 0.05, N[1] - 0.05, N[2] + 0.6, N[3] + 0.05)).entries()) beet(E, P, i % 2 ? 'rosen' : 'stauden', { still: !!i, raum: i ? '' : 'beet', name: 'Staudenbeete', grund: T('Rittersporn, Phlox und Rosen füllen die Ecken um das Rund: Von der Terrasse sieht man nur Blüten.') }); // prettier-ignore
      const weiter = alt ? xw : cx, // (where the way goes on into the kitchen garden)
        yk = yt + 0.55;
      if (!alt) {
        const A = Array.from({ length: 7 }, (_, i) => -0.95 + (i * (Math.PI / 2 + 0.95)) / 6);
        hauptweg(E, [[x0, 0], ...A.map(g => [cx + rw * Math.cos(g), cy + rw * Math.sin(g)]).slice(0, -1), [cx, cy + rw + 0.02], [cx, Math.min(e.w, yt + 1.1)], ...(e.w > yt + 2 ? [[cx, e.w]] : [])].filter((p, i) => !i || p[1] > 0.55)); // prettier-ignore
      }
      const f = rasen(E, kreis(cx, cy, r), { name: 'Rasenrund', grund: alt ? T('Ein Kreis von {b} m zwischen zwei Borten: So wirkt ein schmaler Garten breit.', { b: komma(2 * r) }) : T('Ein Kreis von {b} m, um den der Weg herumführt: So wirkt ein schmaler Garten breit.', { b: komma(2 * r) }) }); // prettier-ignore
      if (alt) quer(E, [[cx + r - 0.15, cy], [xl + 0.05, cy]], 0.75, 'Zum Rasenrund'); // prettier-ignore
      if (hat) sitz(E, ...N, { nach: 'rechts', drin: f, ...bank });
      if (drueben) sitz(E, xr + 0.05, cy - 1, Math.min(w, xr + 1.65), cy + 1, { nach: 'links', ...bank });
      if (d - yk > 1.2) bogen(E, weiter, yk - 0.2, { grund: T('Unter Rosen hindurch in den Küchengarten.') });
      const li = [Math.max(0, weiter - b / 2 - (alt ? 5.4 : 3.6)), alt ? xl : weiter - b / 2],
        re = [alt ? xr : weiter + b / 2, Math.min(w, (alt ? xr : weiter + b / 2) + 3.6)],
        q = { gras: true, name: 'Küchengarten', grund: (n, h) => T('Hinter dem Rosenbogen liegen die Beete im Gras, links und rechts vom Weg.') + sonneSatz(h) }; // prettier-ignore
      if (e.a - yk > 2.4) reihen(E, li[0], yk + 0.15, li[1], e.a, q);
      if (re[1] - re[0] > 1 && e.b - yk > 2.4) reihen(E, re[0], yk + 0.15, re[1], e.b, { ...q, laengs: re[1] - re[0] < 2, kopf: 0, still: !!E.Z.raum.kueche, ton: 2, was: ['gemuese', 'bauern'] }); // prettier-ignore
      if (!E.Z.raum.kueche) reihen(E, 0, Math.min(yk, d - 1.3), li[1], d, q);
      if (alt && w - xr > 1) for (const [y0, y1, was] of drueben ? [[0.3, cy - 1.45, 'stauden'], [cy + 1.45, yt, 'rosen']] : [[0.3, yt, 'stauden']]) if (y1 - y0 > 0.9) beet(E, kasten(xr + 0.06, y0, Math.min(w, xr + 2.4), y1), was, { still: true }); // prettier-ignore
      if (e.K) sitz(E, ...e.K, { belag: 'kies', name: 'Teeplatz', kurz: 'Teeplatz', grund: T('Eine weiße Bank, ein kleiner Tisch, Hortensien im Rücken: der Platz für den Nachmittag.') }); // prettier-ignore
      E.baum.push({ x: w - 0.4, y: d * 0.55, g: 1.2 }, { x: 0.3, y: d - 0.5 });
    },
  };

  // … wider than it is deep: the lawn before the terrace, the kitchen garden beside it, under roses from one into the other
  function landhausBreit(E) {
    const { w, d, b, ter, durch, G } = E,
      bw = clamp(0.55 * w, durch ? 5 : 5.4, 7.6),
      r = clamp(Math.min((bw - b - 1.6) / 2, (d - b - 2.3) / 2), 1.4, 3),
      rw = r + 0.1 + b / 2,
      [cx, cy] = [w - bw / 2 + 0.1, r + b + 0.55],
      x0 = clamp(cx + rw * 0.35, ter[0] + b / 2 + 0.1, Math.max(ter[0] + b / 2 + 0.1, ter[1] - b / 2 - 0.1)),
      xk = w - bw - 0.2, // (where the kitchen garden begins)
      yw = Math.min(cy + 0.15, d - 2), // (the way through it)
      N = [cx - 1.05, cy + r - 0.15, cx + 1.05, Math.min(d, cy + r + 1.45)];
    const ein = [...[-1.25, -1.7, -2.15, -2.6].map(g => [cx + rw * Math.cos(g), cy + rw * Math.sin(g)]), [xk + 0.35, yw - 0.1], [xk - 0.4, yw], [0.35, yw]]; // prettier-ignore
    if (durch) {
      // (round the other side of the lawn to the gate)
      const xg = clamp(G ? G[0] : cx, cx, w - b / 2);
      hauptweg(E, [[x0, 0], ...[-0.9, -0.45, 0, 0.45].map(g => [cx + rw * Math.cos(g), cy + rw * Math.sin(g)]), [xg, Math.min(d - 0.3, cy + r + 0.6)], [xg, d]].filter((p, i) => !i || p[1] > 0.55)); // prettier-ignore
      quer(E, [[x0 - b / 2, 0.75], ...ein], 0.9, 'Zum Küchengarten', { weich: true });
    } else hauptweg(E, [[x0, 0], ...ein], { ende: true });
    for (const [i, P] of ohne(
      kasten(xk + 0.3, 0.35, w, Math.min(d, cy + r + 1.6)),
      kreis(cx, cy, r + 0.05, 36),
      // (along the way: round the lawn on the side of the terrace, and to the left)
      [...Array.from({ length: 12 }, (_, j) => -0.9 - (j * (Math.PI - 0.55)) / 11).map(g => [cx + (rw + b / 2 + 0.05) * Math.cos(g), cy + (rw + b / 2 + 0.05) * Math.sin(g)]), [cx, cy]], // prettier-ignore
      kasten(xk, yw - b / 2 - 0.15, cx, yw + b / 2 + 0.05),
      kasten(x0 - b / 2 - 0.1, -1, x0 + b / 2 + 0.1, cy),
      kasten(N[0] - 0.05, cy, N[2] + 0.05, N[3] + 0.3),
      durch && [...Array.from({ length: 9 }, (_, j) => -1 + (j * 1.6) / 8).map(g => [cx + (rw + b / 2 + 0.05) * Math.cos(g), cy + (rw + b / 2 + 0.05) * Math.sin(g)]), [w + 0.5, d + 0.2], [cx, d + 0.2], [cx, cy]] // prettier-ignore
    ).entries())
      beet(E, P, i % 2 ? 'rosen' : 'stauden', { still: !!i, raum: i ? '' : 'beet', name: 'Staudenbeete', grund: T('Rittersporn, Phlox und Rosen füllen die Ecken um das Rund: Von der Terrasse sieht man nur Blüten.') }); // prettier-ignore
    const f = rasen(E, kreis(cx, cy, r), { name: 'Rasenrund', grund: T('Ein Kreis von {b} m vor der Terrasse, ringsum Blüten: Der Blick hat eine Mitte.', { b: komma(2 * r) }) }); // prettier-ignore
    sitz(E, ...N, { belag: 'kies', drin: f, name: 'Weiße Bank', kurz: 'Bank', grund: T('Eine weiße Bank im Staudenbeet, Hortensien im Rücken: der Platz für den Nachmittag.') }); // prettier-ignore
    bogen(E, xk - 0.1, yw, { quer: true, grund: T('Unter Rosen hindurch in den Küchengarten.') });
    const q = { gras: true, laengs: xk < 3, kopf: 0, name: 'Küchengarten', grund: (n, h) => T('Hinter dem Rosenbogen liegen die Beete im Gras, links und rechts vom Weg.') + sonneSatz(h) }; // prettier-ignore
    for (const [y0, y1] of [[yw + b / 2, d], [0.3, yw - b / 2]]) if (y1 - y0 > 1.2) reihen(E, 0, y0, xk - 0.35, y1, { ...q, still: !!E.Z.raum.kueche, ton: y0 > 1 ? 0 : 2, was: y0 > 1 ? 'gemuese' : ['gemuese', 'bauern'] }); // prettier-ignore
    E.baum.push({ x: w - 0.3, y: d - 0.4, g: 1.3 }, { x: xk + 0.4, y: d - 0.3 });
  }

  // after every corner one looks at something else, and everything lies in quiet bands
  const japanisch = {
    weg: { belag: 'platten', b: 1.05, fest: 'splitt' },
    busch: ['bauernhortensie', 'berberitze', 'johannisbeere-rot'],
    obst: ['zwetsche-jojo', 'mirabelle', 'quitte'],
    plan(E) {
      const { z, w, d, xw, b, durch, alt } = E,
        s = alt ? 0 : Math.min(1.5, w * 0.19),
        x1 = alt ? xw : clamp(xw, b / 2 + s, w - b / 2 - 0.9),
        x0 = x1 - s,
        [ya, yb] = [clamp(d * 0.32, 3.2, 4.6), d - clamp(d * 0.3, 3, 4)],
        rand = alt ? b / 2 + 0.14 : b / 2 + 0.06,
        luft = alt ? 0.25 : b / 2 + 0.1, // (between two pictures: the way jumps aside there)
        X = y => (y < ya || y > yb ? x1 : x0),
        li = y => X(y) - rand,
        re = y => X(y) + rand,
        yw = ya - luft,
        yc = yb + luft + 0.1,
        // (too short for three pictures one behind the other: the vegetables lie beside the other two)
        xg = yb - ya - 2 * luft < 2.3 && li(0.5) > 5.4 ? li(0.5) - 4.2 : 0;
      hauptweg(E, [[x1, 0], [x1, ya], [x0, ya], [x0, yb], [x1, yb], [x1, durch ? d : d - 0.4]], { grund: T('Der Weg springt zweimal zur Seite: Nach jeder Ecke schaut man auf etwas anderes, so macht man in Japan kleine Gärten groß.') }); // prettier-ignore
      // three pictures, one behind the other: water, quiet bands, tea
      const tw = Math.min(li(0.5) - 0.9, xg ? 3.2 : 4),
        W0 = teich(E, li(0.5) - 0.5 - tw, 0.75, li(0.5) - 0.5, Math.min(yw - 0.35, 3.6), { name: 'Kleiner Spiegelteich', grund: m2 => T('{m2} m² stilles Wasser gleich an der Terrasse. Ringsum nur Farn, Moos und drei Steine.', { m2 }) }); // prettier-ignore
      for (const P of ohne(kasten(Math.max(xg ? xg + 0.4 : 0, li(0.5) - 5), 0.35, li(0.5), yw), W0 && GBFORM.kurve(W0.P.map(p => z.rein(E.L.R.lok(p[0], p[1]))), true, 0.2))) beet(E, P, 'schatten', { still: true }); // prettier-ignore
      reihen(E, ...(xg ? [Math.max(0, xg - 4.6), 0.35, xg, d] : [Math.max(0, li(d / 2) - 4.6), ya + luft + 0.15, li(d / 2), yb - luft]), { laengs: true, kopf: 0, name: 'Gemüse in ruhigen Bahnen', kurz: 'Gemüse', grund: (n, h) => T('{n} Bahnen nebeneinander, jede nur mit einer Sorte: Auch Kohl sieht so aus wie ein Garten in Kyoto.', { n }) + sonneSatz(h) }); // prettier-ignore
      const br = w - re(d / 2);
      if (br > 1.1) {
        beet(E, kasten(re(d / 2), ya + luft, Math.min(w, re(d / 2) + 3), yb - luft), 'graeser', { raum: 'beet', name: 'Gräser und Steine', kurz: 'Gräser', grund: T('Japangras, das sich im Wind bewegt, dazwischen drei Steine, die es nicht tun.') }); // prettier-ignore
        if (br > 1.7) z.sache('ding', 'Drei Steine', re(d / 2) + 0.95, (ya + yb) / 2, 1.5, 1.2, 0, -1, { ding: 'findlinge', ueber: true, farbe: '#a9a294', bild: 'steine', h: 0.5 }); // prettier-ignore
      }
      const xs = Math.max(0, li(d) - 3.1);
      sitz(E, xs, yc + 0.15, li(d) + 0.04, Math.min(d, yc + 2.6), { moebel: 'bank', belag: 'holz', name: 'Platz unter der Pflaume', kurz: 'Teeplatz', grund: T('In Japan ist die Pflaume der erste Baum, der blüht, noch vor der Kirsche. Hier trägt sie im August auch Früchte.') }); // prettier-ignore
      if (xs - xg > 1.1) beet(E, kasten(Math.max(xg ? xg + 0.4 : 0, xs - 1.9), yc + 0.15, xs - 0.12, Math.min(d, yc + 2.6)), 'schatten', { still: true }); // prettier-ignore
      if (w - re(d) > 1) beet(E, kasten(re(d), yc + 0.1, Math.min(w, re(d) + 2.6), d), 'kraeuter', { still: true });
      if (w - re(0.5) > 1) beet(E, kasten(re(0.5), 0.35, Math.min(w, re(0.5) + 2.6), yw), 'essbar', { still: true });
      E.baum.push({ x: Math.max(0, xs - 0.7), y: d - 0.5, g: 2.5 }, { x: w - 0.3, y: d * 0.5 });
    },
  };

  // islands of plants that never want watering, like pebbles in a stream, narrow ways of gravel between them
  const kiesgarten = {
    weg: { belag: 'kies', b: 1.05, weich: true },
    busch: ['sommerflieder', 'johannisbeere-gold'],
    plan(E) {
      const { z, w, d, xl, xr, G, alt } = E,
        grund = T('Inseln aus Thymian, Salbei und Federgras, dazwischen schmale Wege aus Kies. Ein Schottergarten, wie ihn viele Anlagen verbieten, ist das nicht: Auf zwei Dritteln der Fläche wächst etwas.'), // prettier-ignore
        seiten = alt ? [[0, xl], ...(w - xr > 1.5 ? [[xr, w]] : [])] : [[0, w]];
      seiten.forEach(([a, c], i) => {
        const f = z.flaeche({ id: 'mitte', art: 'platz', belag: 'kies', name: 'Garten ohne Gießen', kurz: 'Kiesgarten', still: i > 0, raum: als(E, 'mitte'), P: z.weich(a, 0.02, c, d, 1), grund: i ? '' : grund }); // prettier-ignore
        ((f.fertig = true), (f.licht = true));
        f.m = z.p((a + c) / 2, 0.5); // (one comes onto it before its first island)
      });
      if (!alt && G) hauptweg(E, [[clamp(G[0], 0.8, w - 0.8), d - 0.4], [G[0], d + 0.2]]); // prettier-ignore
      // (a step behind the hut: a piece of way from the terrace into it)
      if (E.vor && !alt) {
        const x = (Math.max(0, E.ter[0]) + Math.min(w, E.ter[1])) / 2;
        z.weg([[x, -E.vor - 0.03], [x, 0.3]], E.b, 'In den Kiesgarten', { belag: 'kies', wart: 'neben' }); // prettier-ignore
      }
      const gasse = 0.85,
        INSELN = [];
      for (const [s, [a, c]] of seiten.entries()) {
        const sp = Math.max(1, Math.round((c - a) / 3.5)),
          b = (c - a - 0.5 - (sp - 1) * gasse) / sp,
          k = Math.max(1, Math.round((d - 1.2) / (3.4 + gasse))),
          l0 = (d - 1.2 + gasse) / k, // (an island and the way behind it)
          // (the gaps between two columns swing like the edge of a stream)
          X = (i, y) => a + 0.25 + i * (b + gasse) - gasse / 2 + (i && i < sp ? 0.42 * Math.sin((y / 5.6) * 2 * Math.PI + i * 2.1 + s) : 0); // prettier-ignore
        for (let i = 0; i < sp; i++) {
          // (every second column begins and ends with a smaller one, so that no way runs straight across)
          const halb = (i + s) % 2 && k > 1 && l0 / 2 - gasse > 1.15,
            O = halb ? [0, ...Array.from({ length: k }, (_, j) => j + 0.5), k] : Array.from({ length: k + 1 }, (_, j) => j), // prettier-ignore
            l = y => X(i, y) + gasse / 2,
            r = y => X(i + 1, y) - gasse / 2;
          for (let j = 1; j < O.length; j++) {
            const [y0, y1] = [1 + O[j - 1] * l0, 1 + O[j] * l0 - gasse],
              ym = (y0 + y1) / 2;
            INSELN.push({ y0, y1, l, r, m: [(l(ym) + r(ym)) / 2, ym], b: r(ym) - l(ym) });
          }
        }
      }
      // one of them is a place to sit: in the far half, where the evening sun is. The vegetables lie on the sunniest, the herbs by the hut
      if (!INSELN.some(q => q.y0 > d * 0.3 && q.b > 1.6 && q.y1 - q.y0 > 1.9)) {
        const q = INSELN.filter(q => q.b > 1.6 && q.y1 - q.y0 > 4).sort((p, q) => z.abend(q.m[0], q.y1 - 1) - z.abend(p.m[0], p.y1 - 1))[0]; // prettier-ignore
        if (q) {
          const [y0, ym] = [q.y1 - 2.1, q.y1 - 1.05];
          INSELN.push({ ...q, y0, m: [(q.l(ym) + q.r(ym)) / 2, ym], b: Math.min(q.b, q.r(ym) - q.l(ym)) });
          q.y1 = y0 - gasse;
          q.m = [(q.l((q.y0 + q.y1) / 2) + q.r((q.y0 + q.y1) / 2)) / 2, (q.y0 + q.y1) / 2];
        }
      }
      const heiss = (E.W.fest || {}).feuer, // (a fire was asked for: where one may burn)
        brennt = q => +(!heiss || (feuerGeht(E, ...q.m) && !z.feld(E.L.krone, ...q.m))),
        bank = INSELN.filter(q => q.y0 > d * 0.3 && q.b > 1.6 && q.y1 - q.y0 > 1.9).sort((p, q) => brennt(q) - brennt(p) || z.abend(...q.m) - z.abend(...p.m) || q.y0 - p.y0)[0], // prettier-ignore
        B = INSELN.filter(q => q !== bank).sort((p, q) => z.sonne(...q.m) - z.sonne(...p.m)),
        gemuese = new Set(B.slice(0, Math.max(2, Math.round(B.length * 0.4)))),
        // (the island next to the terrace is one of sand, where children play)
        sand = (E.W.kinder || (E.W.fest || {}).spiel) && INSELN.filter(q => q !== bank && !gemuese.has(q) && Math.min(q.b, q.y1 - q.y0) > 1.95).sort((p, q) => p.y0 - q.y0)[0], // prettier-ignore
        REST = ['kraeuter', 'steingarten', 'graeser', 'lavendel', 'praerie'];
      let nr = 0,
        r = 0,
        erst = true;
      for (const q of INSELN) {
        const [x, y] = q.m;
        if (q === bank) {
          // (a fire wants more room, and may take it from the gravel round it)
          const [b, t] = heiss ? [Math.min(2.7, q.b + 0.5), Math.min(2.5, q.y1 - q.y0 + 0.5)] : [Math.min(2.4, q.b), Math.min(2.2, q.y1 - q.y0)]; // prettier-ignore
          sitz(E, x - b / 2, y - t / 2, x + b / 2, y + t / 2, { nach: x > w / 2 ? 'links' : 'rechts', belag: 'kies', name: 'Bank im Kies', kurz: 'Bank', grund: T('Ringsum duftet der Thymian, am stärksten abends nach einem heißen Tag.') }); // prettier-ignore
          continue;
        }
        if (q === sand) {
          const [b, t] = [Math.min(2.3, q.b), Math.min(3.6, q.y1 - q.y0)];
          spielplatz(E, x - b / 2, y - t / 2, x + b / 2, y + t / 2, { imRasen: true }); // (it stands on the gravel: nothing is cut out of that)
          continue;
        }
        // (its corners rounded, its sides along the stream)
        const u = Math.min(0.95, (q.y1 - q.y0) * 0.42, q.b * 0.42),
          e = u * (1 - Math.SQRT1_2),
          n = Math.max(2, Math.round((q.y1 - q.y0 - 2 * u) / 0.8)),
          seite = Array.from({ length: n + 1 }, (_, i) => q.y0 + u + ((q.y1 - q.y0 - 2 * u) * i) / n),
          P = [[q.l(q.y0) + u, q.y0], [q.r(q.y0) - u, q.y0], [q.r(q.y0) - e, q.y0 + e], ...seite.map(y => [q.r(y), y]), [q.r(q.y1) - e, q.y1 - e], [q.r(q.y1) - u, q.y1], [q.l(q.y1) + u, q.y1], [q.l(q.y1) + e, q.y1 - e], ...seite.slice().reverse().map(y => [q.l(y), y]), [q.l(q.y0) + e, q.y0 + e]], // prettier-ignore
          g = gemuese.has(q),
          f = z.flaeche({ id: 'insel' + ++nr, art: 'beet', insel: true, drueber: true, still: !(g && erst), name: g ? 'Gemüse, das Trockenheit mag' : 'Insel', kurz: 'Gemüse', pflanzung: g ? 'gemuese' : REST[r++ % REST.length], P, grund: g && erst ? T('Mangold, Zwiebeln, Kürbis und Artischocken kommen mit wenig Wasser aus, wenn die Erde gemulcht ist.') : '' }); // prettier-ignore
        f.r = Math.min(q.b, q.y1 - q.y0) / 2;
        if (!g) continue;
        kueche(E, f);
        erst = false;
      }
      E.baum.push({ x: w - 0.3, y: d * 0.5, g: 1.3 }, { x: 0.3, y: d - 0.4 });
    },
  };
  return { naturgarten, waldgarten, wassergarten, regengarten, haengematte, landhaus, japanisch, kiesgarten };
})();
