// ===================== entwurf 4t: what a small garden is put together from (ENTTEILE, pure) =====================
// Falko, 31.12.2026 (F17, package 4): „Reihenhaus 6 × 20 m, Vorgarten 8 × 4 m, … Hof. Jede Vorlage auf jedes legen, ansehen, nachbessern.“
//   ENTTEILE.THEMEN   { id of the template: { weg, teile, dazu, flanke, baum, … } }
//   a part: { min, max, gew, kern, ab, bis, lege(E, y0, y1) }: how deep it is at least and at most, who gets what is left over, whether the theme is about it (kern: it goes last, even in a yard
//     of five metres by three), and from which depth of the garden on it comes at all
//   E, the room it is laid in (entwurf_klein.js zimmer): { z: the tools of ENTZEICHNER.an, w, d, xi … xe: where the open figure lies, xw, b: the way, xg: its far edge, rb, rf, hb: how deep the
//     planting is at both sides and at the end, schuppen, werk, gurt: [], baum: [] (spots for a tree), sitz }   x to the right, y away from the terrace, in metres
import { GBFORM } from '../gbau/gb_form.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTTEILE = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r1 = v => Math.round(v * 10) / 10,
    T = ENTWORTE.T,
    DUNKEL = 3.4, // (fewer hours of sun on a day in May: no grass grows there)
    GEMUESE = 4.8; // (… and no vegetable)
  const teil = (min, max, gew, lege, q = {}) => ({ min, max, gew, lege, ...q });
  // the second lawn of a garden is no 'mitte': every room has a name of its own
  const als = (E, n) => (E.Z.raum[n] ? n + '2' : n);
  // may a small tree stand there? (the law's distance to the neighbour and a hand's breadth more, two metres to the wall, no old crown above it: entwurf_pflanzung.js asks more precisely afterwards)
  const baumGeht = (E, x, y, art = 'felsenbirne') =>
    E.z.vomRand(x, y) >= Math.max(1.2, E.Z.o.abstand ? E.Z.o.abstand(4, 'baum', art) : 2) + 0.05 && !(E.L.haus && E.z.feld(E.L.dH, x, y) < 1.9) && !E.z.feld(E.L.krone, x, y); // prettier-ignore
  const sonneSatz = h => (h >= 2 ? ' ' + T('Im Mai scheint hier rund {h} Stunden die Sonne.', { h }) : '');
  const abendSatz = h => (h >= 1 ? ' ' + T('Abends scheint hier noch rund {h} Stunden die Sonne.', { h }) : '');
  // ---------------- the parts ----------------
  const TEIL = {
    // ---- the open figure, always one clear shape
    rasen: (q = {}) => teil(q.min ?? 2.5, q.max ?? 5, q.gew ?? 1.4, (E, y0, y1) => {
        const { z } = E,
          [x0, x1] = [E.xi, E.xe],
          [xm, ym] = [(x0 + x1) / 2, (y0 + y1) / 2],
          [a, b] = [(x1 - x0) / 2, (y1 - y0) / 2],
          r = Math.min(a, b),
          n = E.neben && !(E.stamm && y0 - E.neben.ab > 0.6) ? E.neben : null, // (beside the sand it reaches up to the terrace, and the sandpit stands on it. Not with an old tree between the two)
          P = n ? z.eckig(n.x - x0 > 0.3 ? [[x0, n.y], [n.x, n.y], [n.x, n.ab], [x1, n.ab], [x1, y1], [x0, y1]] : [[x0, n.ab], [x1, n.ab], [x1, y1], [x0, y1]]) : q.form === 'kreis' ? z.oval(xm, ym, r, r) : q.form === 'oval' ? z.oval(xm, ym, a, b) : q.form === 'weich' ? z.weich(x0, y0, x1, y1, 1.1) : z.rechteck(x0, y0, x1, y1); // prettier-ignore
        E.neben = null;
        if (q.ohneBaum) E.ohneBaum = true;
        if (q.obst) E.obst = true; // (a tree that bears fruit, whatever the theme plants elsewhere)
        E.baum.push({ x: xm, y: ym, wo: 'mitte', r });
        if (z.sonne(xm, ym) < DUNKEL && /^(kreis|oval|weich)$/.test(q.form || '') && !E.Z.raum.wasser && !E.Z.raum.quelle && !E.Z.klein.sachen.some(s => s.ding === 'wasserschale')) {
          // (light gravel, and a bowl of water that holds the sky: the old means for a dark court)
          z.ding('wasserschale', 'Wasserschale', xm, ym, 0, -1);
          return z.flaeche({ id: 'mitte', art: 'platz', belag: 'splitt', name: q.form === 'kreis' ? 'Kiesrund' : 'Helle Lichtung', raum: als(E, 'mitte'), P, grund: T('Für Rasen ist es hier zu dunkel. Heller Splitt wirft das Licht zurück, und in der Schale liegt der Himmel.') }); // prettier-ignore
        }
        if (z.sonne(xm, ym) < DUNKEL) {
          // (somebody is to play or to dine there, or ferns grow in it: an empty rectangle of gravel is a parking space)
          const f = z.flaeche({ id: 'mitte', art: 'platz', belag: 'splitt', name: q.frei ? 'Heller Splitt' : 'Farn im Splitt', raum: als(E, 'mitte'), P, grund: q.frei ? T('Für Rasen ist es hier zu dunkel. Heller Splitt wirft das Licht zurück, und der Regen versickert.') : T('Für Rasen ist es hier zu dunkel. Heller Splitt wirft das Licht zurück, und Farn und Funkien stehen darin in großen Inseln.') }); // prettier-ignore
          if (!q.frei) inseln(E, { x0, x1, y0, y1 }, ['schatten']);
          return f;
        }
        const f = z.flaeche({ id: 'mitte', art: q.wiese ? 'wiese' : 'rasen', name: q.name || (q.wiese ? 'Blumenwiese' : 'Rasen'), ...(q.kurz && { kurz: q.kurz }), raum: als(E, 'mitte'), P, grund: q.grund ? q.grund(E, 2 * a, 2 * b) : q.wiese ? T('Zweimal im Jahr gemäht, sonst darf hier alles blühen.') : T('Eine klare Fläche von {b} × {t} m, groß genug für eine Decke. Drumherum darf es wild sein.', { b: r1(2 * a), t: r1(2 * b) }) }); // prettier-ignore
        if (n && n.sand) [f.ganz, n.sand.imRasen] = [z.umriss(z.rechteck(x0, n.y, Math.max(x1, n.sand.x1), y1)), true];
        return f;
      }, { gras: true, ...q }), // prettier-ignore
    // ---- water: a basin with straight edges, or a small pond
    becken: (q = {}) => teil(2.2, 4.4, 1.2, (E, y0, y1) => {
        const { z, W } = E,
          [b0, t0] = [E.xe - E.xi, y1 - y0],
          quer = b0 > 1.3 * t0, // (a wide yard: along the terrace)
          [b, t] = quer ? [clamp(b0 - 0.4, 1.8, 4.2), clamp(t0 - 0.6, 1.6, 1.9)] : [clamp(b0 * 0.5, 1.6, 1.9), t0 - 0.6],
          x0 = quer ? (E.xi + E.xe - b) / 2 : E.xi + 0.3;
        if (W.kinder || W.ohneWasser) return quelle(E, (E.xi + E.xe) / 2, (y0 + y1) / 2);
        z.flaeche({ id: 'wasser', art: 'wasser', name: 'Wasserbecken', raum: 'wasser', P: z.rechteck(x0, y0 + 0.3, x0 + b, y0 + 0.3 + t), grund: T('Das Wasser beginnt drei Schritte vor der Terrasse: {b} × {t} m, der Himmel liegt darin, und am Abend das Licht aus dem Haus.', { b: r1(b), t: r1(t) }) }); // prettier-ignore
      }, q), // prettier-ignore
    teich: (q = {}) => teil(2.3, 3.4, 0.7, (E, y0, y1) => {
        const { z, W } = E,
          [xm, ym] = [(E.xi + E.xe) / 2, (y0 + y1) / 2],
          a = clamp((E.xe - E.xi) / 2 - 0.15, 0.95, 2.1),
          b = clamp((y1 - y0) / 2 - 0.3, 0.85, 1.4);
        if (W.kinder || W.ohneWasser) return quelle(E, xm, ym);
        const P = [[-1, 0.1], [-0.72, -0.72], [0, -1], [0.62, -0.82], [1, -0.18], [0.86, 0.55], [0.3, 0.8], [-0.2, 0.72], [-0.7, 0.86]].map(([i, j]) => [xm + a * i, ym + b * j]); // prettier-ignore
        z.flaeche({ id: 'wasser', art: 'wasser', name: 'Kleiner Teich', raum: 'wasser', P, grund: T('Schon ein Teich von {m2} m² reicht für Libellen und badende Amseln. Ein flaches Ufer lässt jeden Igel wieder heraus.', { m2: Math.round(Math.PI * a * b * 0.85) }) }); // prettier-ignore
      }, q), // prettier-ignore
    // ---- vegetables: beds in a frame, a path between them (the beds themselves: entwurf_pflanzung.js richte)
    beete: (q = {}) => teil(q.min ?? 2.4, q.max ?? 4.6, q.gew ?? 1.3, (E, y0, y1) => {
        const { z } = E,
          [xm, ym] = [(E.xi + E.xe) / 2, (y0 + y1) / 2],
          h = Math.round(z.sonne(xm, ym));
        if (z.sonne(xm, ym) < GEMUESE) return pilze(E, y0, y1);
        // (so that one reaches every bed from the path in its middle)
        const b = Math.min(E.xe + 0.15 - E.xi, 5);
        z.flaeche({ id: 'kueche', art: 'kueche', name: q.name || 'Küchengarten', ...(q.kurz && { kurz: q.kurz }), raum: als(E, 'kueche'), P: z.rechteck(E.xi + 0.02, y0 + 0.1, E.xi + b, y1 - 0.05), grund: (q.grund ? q.grund(E) : T('Das Gemüse liegt gleich an der Terrasse, wo sonst der Rasen wäre: {m} Schritte bis zur Küche.', { m: Math.round((y0 + 5) / 0.75) })) + sonneSatz(h) }); // prettier-ignore
      }, q), // prettier-ignore
    // ---- two beds with a clipped edge, left and right of the way in the middle
    parterre: (q = {}) => teil(2.2, 3.6, 1, (E, y0, y1) => {
        const { z } = E,
          [l, r] = [E.xw - E.b / 2 - 0.12, E.xw + E.b / 2 + 0.12],
          // (an arm reaches over a metre and twenty, from both sides)
          links = [Math.max(E.rb - 0.1, l - 2.4), l],
          rechts = [r, Math.min(E.w - E.rf + 0.1, r + 2.4)];
        for (const [i, [a, c]] of [links, rechts].entries())
          if (c - a > 0.8) z.flaeche({ id: 'parterre', art: 'beet', name: 'Beete mit Buchskante', pflanzung: z.sonne((a + c) / 2, (y0 + y1) / 2) < DUNKEL ? 'schatten' : q.pflanzung ? q.pflanzung[i % q.pflanzung.length] : 'bauern', P: z.rechteck(a, y0 + 0.2, c, y1 - 0.2), raum: als(E, 'parterre'), grund: q.grund || T('Links und rechts vom Weg dasselbe Maß, innen darf es durcheinander wachsen: Salat neben Ringelblumen, dahinter Stockrosen.') }); // prettier-ignore
      }, { paar: true, ...q }), // prettier-ignore
    // ---- a bed of one kind, in a clear figure of its own
    beet: (q = {}) => teil(q.min ?? 2.2, q.max ?? 4, q.gew ?? 1, (E, y0, y1) => {
        const { z } = E,
          [xm, ym] = [(E.xi + E.xe) / 2, (y0 + y1) / 2],
          [a, b] = [Math.min((E.xe - E.xi) / 2, 2.6), (y1 - y0) / 2 - 0.1],
          P = q.eckig ? z.rechteck(xm - a, ym - b, xm + a, ym + b) : z.oval(xm, ym, a, b),
          zuDunkel = z.sonne(xm, ym) < DUNKEL && !/^(schatten|wild)$/.test(q.pflanzung);
        if (zuDunkel && q.pflanzung === 'essbar' && !E.Z.raum.beet) return pilze(E, y0, y1);
        const n = zuDunkel ? q.dunkel || SCHATTEN : q;
        z.flaeche({ id: 'beet' + q.pflanzung, art: 'beet', beet: true, pflanzung: zuDunkel ? 'schatten' : q.pflanzung, name: n.name, ...(n.kurz && { kurz: n.kurz }), raum: als(E, 'beet'), P, grund: n.grund() }); // prettier-ignore
      }, q), // prettier-ignore
    // ---- rows of lavender in gravel, as they stand in the Provence
    reihen: (q = {}) => teil(q.min ?? 2.4, q.max ?? 4.2, q.gew ?? 1, (E, y0, y1) => {
        const { z } = E,
          [x0, x1] = [E.xi, Math.min(E.xe, E.xi + 6)],
          n = Math.max(2, Math.floor((y1 - y0 - 0.5) / 0.85));
        if (z.sonne((x0 + x1) / 2, (y0 + y1) / 2) < 5) return TEIL.beet({ pflanzung: 'rosen', name: 'Rosenbeet', dunkel: ASTILBEN, grund: () => T('Rosen mit Lavendel zu ihren Füßen, dazwischen blaue Kerzen.') }).lege(E, y0, y1); // prettier-ignore
        z.flaeche({ id: 'mitte', art: 'platz', belag: 'kies', name: 'Lavendelfeld', raum: als(E, 'mitte'), P: z.rechteck(x0, y0, x1, y1), grund: T('Reihe an Reihe Lavendel im hellen Kies: im Juli blau, das ganze Jahr im Duft.') }); // prettier-ignore
        for (let i = 0; i < n; i++) {
          const y = y0 + 0.45 + ((y1 - y0 - 0.9) * i) / (n - 1);
          z.linie('hecke-frei', 'Lavendel', [[x0 + 0.35, y], [x1 - 0.35, y]], 0.45, { hecke: 'lavendel', h: 0.45 }, { farbe: '#8f78b8' }); // prettier-ignore
        }
      }, q), // prettier-ignore
    // ---- a field of gravel one looks at, or walks through and plants. ganz: from the terrace to the seat, without a way
    kies: (q = {}) => teil(q.min ?? 2.6, q.max ?? 5, q.gew ?? 1.2, (E, y0, y1) => {
        const { z } = E,
          [x0, x1] = q.ganz ? [Math.min(E.rb, E.xi), E.w - Math.max(0.5, E.rf - 0.25)] : [E.xi, E.xe],
          ya = q.ganz ? y0 - 0.02 : y0,
          bucht = q.ganz && !E.stamm && y1 - y0 > 5 && x1 - x0 > 3.4 && x1 - x0 < 6.6 && buchten(E, x0, ya, x1, y1, q.gerade),
          P = bucht ? bucht.P : q.eckig ? z.rechteck(x0, ya, x1, y1) : z.weich(x0, ya, x1, y1, q.ganz ? 0.6 : 1),
          [xm, ym] = [(x0 + x1) / 2, (y0 + y1) / 2],
          dunkel = z.sonne(xm, ym) < DUNKEL,
          // (no tree so near to the neighbour, no lavender in the shade: then what does grow there, and by its own name)
          statt = q.solitaer && (!baumGeht(E, xm, ym) || (E.vor && ym < 2.4)) ? (dunkel ? FARN : GRAESER) : dunkel && q.dunkel,
          n = statt || { name: q.name || 'Kiesfläche', kurz: q.kurz, grund: q.grund || (() => T('Kies statt Rasen: Hier wird nicht gemäht und kaum gegossen, und der Regen versickert.')) }, // prettier-ignore
          f = z.flaeche({ id: 'mitte', art: 'platz', belag: 'kies', name: n.name, ...(n.kurz && { kurz: n.kurz }), raum: als(E, 'mitte'), P, grund: n.grund(E) }); // prettier-ignore
        // (a gravel garden is flat, so it needs one thing one can stand under: a tree alone in its far half, and round it nothing but gravel)
        const yb = y0 + Math.max((y1 - y0) * 0.64, 3.5),
          xb = [0.56, 0.5, 0.62, 0.44].map(i => E.w * i).find(x => baumGeht(E, x, yb));
        let stamm = null;
        for (const t of bucht ? bucht.tief : []) E.baum.push({ ...t, wo: 'mitte' });
        if (q.ganz && !bucht && !E.alt && yb < y1 - 1.2 && xb !== undefined && !E.baum.some(e => e.allein)) {
          stamm = [xb, yb];
          f.licht = true;
          E.baum.push({ x: xb, y: yb, wo: 'mitte', r: 1, allein: true });
        }
        if (q.solitaer && statt) inseln(E, { x0, x1, y0, y1 }, statt.inseln);
        else if (q.solitaer) {
          // one tree alone in the gravel: that is the picture
          f.licht = true;
          E.baum.push({ x: xm, y: ym, wo: 'mitte', r: 1, allein: true });
        }
        if (q.darin) q.darin(E, { x: xm, y: ym, a: (x1 - x0) / 2, b: (y1 - y0) / 2, x0, x1, y0, y1, f, stamm, bucht });
      }, q), // prettier-ignore
    // ---- a paved court from wall to wall, the tree in its middle and a bench round the trunk (entwurf_pflanzung.js hofbaum)
    hofplatz: (q = {}) => teil(3.2, 5.4, 2, (E, y0, y1) => {
        const { z, K } = E,
          [x0, x1] = [E.rb, E.w - Math.max(E.rb, E.rf - 0.3)],
          y = Math.min(y1, E.d - 0.5),
          [xm, ym] = [(x0 + x1) / 2, (y0 + y) / 2],
          f = z.flaeche({ id: 'mitte', art: 'platz', belag: K.belag.platz, name: 'Hofplatz', raum: als(E, 'mitte'), P: z.rechteck(x0, y0 - 0.02, x1, y), grund: T('Ein Belag von der Tür bis zur Wand, und mittendrin der Baum mit einer Bank um den Stamm. Irgendwo ist immer Schatten.') }), // prettier-ignore
          // (no room for a crown, or an old tree beside it: the seat hangs, and water sounds where the trunk would be)
          ohneBaum = () => {
            if (z.platzFuer(x1 - 0.75, y - 0.75, 1.04, 1.04, 0, -1)) z.ding('haengesessel', 'Hängesessel', x1 - 0.75, y - 0.75, -0.7, -0.7); // prettier-ignore
            z.ding('wasserschale', 'Wasserschale', xm - 0.3, ym, 0, -1);
            f.grund = E.alt ? T('Ein Belag von der Tür bis zur Wand, darauf ein Hängesessel und eine Schale mit Wasser. Den Schatten gibt der alte Baum.') : T('Ein Belag von der Tür bis zur Wand, darauf ein Hängesessel und eine Schale mit Wasser. Für einen Baum wären die Wände zu nah.'); // prettier-ignore
          };
        // (an old tree whose crown ends well before it does not mind a second one)
        const m = z.welt(xm, ym);
        if ((E.L.site.trees || []).some(q => Math.hypot(q[0] - m[0], q[1] - m[1]) < q[2] + 2.4)) ohneBaum();
        else z.baum(xm, ym, { arten: K.pflanz.haus, wozu: 'hof', hof: f.nr, grund: 'Im Sommer ein Dach aus Laub, im Winter lässt er die Sonne in den Hof.', sonst: ohneBaum }); // prettier-ignore
        E.hof = true;
      }, { hof: true, ...q }), // prettier-ignore
    // ---- the hollow for the rain
    mulde: (q = {}) => teil(2.4, 3.6, 0.9, (E, y0, y1) => {
        const { z } = E,
          [xm, ym] = [(E.xi + E.xe) / 2, (y0 + y1) / 2],
          a = clamp((E.xe - E.xi) / 2 - 0.05, 1, 2.3),
          b = clamp((y1 - y0) / 2 - 0.25, 0.9, 1.6);
        const f = z.flaeche({ id: 'mulde', art: 'beet', mulde: 0.3, pflanzung: 'feucht', name: 'Mulde für den Regen', kurz: 'Regenmulde', raum: 'mulde', P: z.oval(xm, ym, a, b, 12), grund: T('Hierhin läuft der Regen vom Dach und versickert in einem Tag. Iris, Seggen und Blutweiderich mögen beides, nass und trocken.') }); // prettier-ignore
        f.r = Math.min(a, b);
      }, q), // prettier-ignore
    // ---- sand and a little house, in sight of the terrace
    spiel: (q = {}) => teil(2, 2.4, 0.2, (E, y0, y1) => {
        const { z } = E,
          s = Math.min(1.7, y1 - y0 - 0.35),
          // (where no way runs beside it the lawn does, a good metre wide: nobody climbs through the sand)
          gang = E.mitWeg ? 0 : 1.2,
          platz = E.xe + 0.1 - E.xi - gang,
          // (a little house only where one can look past it into the garden)
          haus = platz > s + 1.95 && E.w > 7.4,
          b = haus ? s + 2.05 : Math.min(platz, s + 1.5),
          [x0, x1] = [E.xe + 0.1 - b, E.xe + 0.1],
          ym = (y0 + y1) / 2,
          f = z.flaeche({ id: 'spiel', art: 'spiel', name: 'Sandplatz', raum: 'spiel', P: z.rechteck(x0, y0 + 0.05, x1, y1 - 0.05), grund: T('Direkt vor der Terrasse: Man sieht die Kinder vom Tisch aus, und der Sand bleibt draußen.') }); // prettier-ignore
        f.fertig = true;
        if (E.ohneRasen && x0 - E.xi > 1.7) TEIL.rasen({ name: 'Spielwiese', frei: true }).lege({ ...E, xe: x0 - 0.02 }, y0, y1); // prettier-ignore
        else E.neben = { x: gang || x0 - E.xi > 0.8 ? x0 - 0.02 : E.xi, y: y0 - 0.02, ab: y1 - 0.03, sand: Object.assign(f, { x1 }) }; // prettier-ignore
        z.sache('sandkasten', 'Sandkasten', x1 - 0.12 - s / 2, ym, s, s, 0, -1, { o: { w: s, d: s }, farbe: '#efdca2', bild: 'sand' }); // prettier-ignore
        if (haus) z.ding('al-spielhaus', 'Spielhaus', x0 + 0.95, ym, 1, 0);
        else if (b > s + 0.75) z.ding('al-matschkueche', 'Matschküche', x0 + 0.3, ym, 1, 0);
      }, q), // prettier-ignore
    // ---- a hammock in high grass
    matte: (q = {}) => teil(q.min ?? 3.2, q.max ?? 5, q.gew ?? 1.4, (E, y0, y1) => {
        const { z } = E,
          [x0, x1] = [E.xi - 0.1, E.xe + 0.2],
          [xm, ym] = [(x0 + x1) / 2, (y0 + y1) / 2],
          g = (y1 - y0 > x1 - x0 ? 58 : 32) * (Math.PI / 180),
          P = z.oval(xm, ym, (x1 - x0) / 2, (y1 - y0) / 2);
        if (z.sonne(xm, ym) < 2) z.flaeche({ id: 'mitte', art: 'platz', belag: 'splitt', name: 'Platz mit Hängematte', kurz: 'Hängematte', raum: als(E, 'mitte'), P, grund: T('Die Hängematte hängt zwischen Farn und Efeu. Im August ist das der kühlste Platz am Haus.') }); // prettier-ignore
        else z.flaeche({ id: 'mitte', art: 'wiese', name: 'Hängematte in der Wiese', kurz: 'Hängematte', raum: als(E, 'mitte'), P, grund: T('Die Hängematte steht mitten im Garten, weil es um sie geht: Rundum Gras bis zur Hüfte, und von der Straße hört man nichts.') }); // prettier-ignore
        z.ding('haengematte', 'Hängematte', xm, ym, -Math.sin(g), Math.cos(g));
      }, q), // prettier-ignore
    // ---- planting right across the garden, but for the way: the next room begins behind it
    gurt: (q = {}) => teil(q.min ?? 0.9, q.max ?? 1.3, q.gew ?? 0.15, (E, y0, y1) => {
        const { z } = E,
          ym = (y0 + y1) / 2,
          bb = clamp(E.b + 0.5, 1.4, 1.9);
        if (q.hecke) {
          z.hecke([[E.w - 0.3, ym], [E.xg + 0.12, ym]], { art: q.hecke, b: 0.55, h: q.h || 1.5, quer: true }); // prettier-ignore
          if (E.xg - E.b > 0.9) z.hecke([[E.xg - E.b - 0.12, ym], [0.3, ym]], { art: q.hecke, b: 0.55, h: q.h || 1.5, quer: true }); // prettier-ignore
        }
        if (q.bogen && E.mitWeg && z.sonne(E.xw, ym) >= DUNKEL) z.sache('rosenbogen', 'Rosenbogen', E.xw, ym, bb, 0.6, 0, -1, { o: { w: bb, d: 0.6, h: 2.4 }, farbe: '#d9788f', bild: 'bogen', ueber: true, grund: T('Unter Rosen hindurch in den hinteren Garten.') }); // prettier-ignore
        for (const x of q.strauch ? [E.xg + 0.9, E.xg + 2.2, E.xg + 3.5] : []) if (x < E.w - 0.8) z.strauch(x, ym, q.strauch, { eng: true }); // prettier-ignore
        E.gurt.push(ym);
        E.baum.push({ x: clamp(E.w * 0.6, E.xg + 0.5, E.w - 0.5), y: ym, wo: 'gurt' });
      }, { gurt: true, ...q }), // prettier-ignore
    // ---- where one sits, away from the house
    sitz: (q = {}) => teil(q.min ?? 2.3, q.max ?? 3.1, q.gew ?? 0.5, (E, y0, y1) => sitzplatz(E, y0, y1, q), { sitz: true, ...q }), // prettier-ignore
    // ---- behind it, out of sight: shed and compost, and a hedge that hides them
    werk: (q = {}) => teil(2.9, 3.1, 0.05, (E, y0, y1) => {
        const { z, w } = E,
          b = clamp(w - 3.4, 1.7, 2.6),
          y = y0 + 0.5,
          [sx, sy] = z.innen(w - 0.3 - b / 2, y + 0.95 + 0.62, b, 1.2, 0.27);
        z.hecke([[w - 0.3, y0 + 0.2], [E.xg + 0.12, y0 + 0.2]], { art: 'schnitt', b: 0.5, h: 1.6, quer: true }); // prettier-ignore
        const f = z.flaeche({ id: 'hof', art: 'hof', name: 'Arbeitsplatz', kurz: 'Schuppen', raum: 'hof', P: z.rechteck(E.xg - E.b, y, w - 0.3, y + 0.95), grund: T('Hinter der Hecke, wo ihn niemand sieht: Schuppen und Kompost, und der Weg führt mit der Schubkarre bis davor.') }); // prettier-ignore
        f.fertig = true;
        schuppen(E, sx, sy, b, 1.2, 0, -1);
        const [kx, ky] = z.innen(sx - b / 2 - 0.65, y + 1.1, 1, 0.9, 1.03);
        if (z.platzFuer(kx, ky, 1, 0.9, 0, -1)) z.sache('kompost', 'Kompost', kx, ky, 1, 0.9, 0, -1, { o: { w: 1, d: 0.9 }, farbe: '#6f5236', bild: 'kompost' }); // prettier-ignore
      }, { ab: 13.8, werk: true, ...q }), // prettier-ignore
  };
  const SCHATTEN = { name: 'Farn und Funkien', grund: () => T('Für Sonnenstauden ist es hier zu dunkel. Farn, Funkien und Astilben machen daraus die kühlste Ecke des Gartens.') }, // prettier-ignore
    GRAESER = { name: 'Kies mit Gräsern', inseln: ['graeser'], grund: () => T('Chinaschilf und Federgras in hellem Kies. Für einen Baum wäre die Grenze zu nah, für Gräser nicht.') }, // prettier-ignore
    PATIO = { name: 'Schattiger Patio', kurz: 'Patio', grund: () => T('Wie in den schattigen Innenhöfen des Südens: heller Kies, Farn und Funkien in großen Inseln, Töpfe an der Wand.') }, // prettier-ignore
    KIESFARN = { name: 'Kies und Farn', grund: () => T('Für Lavendel und Prärie ist es hier zu dunkel. Farn und Funkien wachsen in hellem Kies ebenso gut, und gemäht wird auch hier nie.') }, // prettier-ignore
    ASTILBEN = { name: 'Astilben und Farn', grund: () => T('Für Rosen ist es hier zu dunkel. Astilben blühen auch im Schatten, rosa und weiß, dazwischen steht Farn.') }, // prettier-ignore
    FARN = { name: 'Farn im Splitt', inseln: ['schatten'], grund: () => T('Farn und Funkien in großen Inseln, dazwischen heller Splitt, der das Licht zurückwirft.') }; // prettier-ignore
  // a shed stands on a bed of stones a hand wider than it is: nothing grows into its walls, and no hedge through them
  function schuppen(E, x, y, w, d, dx, dy) {
    const { z } = E,
      [a, b] = Math.abs(dx) > 0.5 ? [d / 2 + 0.1, w / 2 + 0.1] : [w / 2 + 0.1, d / 2 + 0.1];
    z.flaeche({ id: 'schuppenplatz', art: 'hof', name: 'Schuppen', still: true, drueber: true, P: z.rechteck(x - a, y - b, x + a, y + b), grund: '' }).fertig = true; // prettier-ignore
    z.sache('schuppen', 'Geräteschuppen', x, y, w, d, dx, dy, { o: { w, d, h: E.d < 9 ? 1.95 : 2.1 }, bau: true, farbe: '#a8825a', grund: T('Mit dem Rücken zur Grenze, die Tür zum Sitzplatz: Rasenmäher und Kissen sind mit einem Griff da.') }); // prettier-ignore
  }
  const quelle = (E, x, y) => {
    E.z.sache('quellstein', 'Quellstein', x, y, 1, 1, 0, -1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle', grund: T('Wasser, das man hört, ohne ein Becken: Mit kleinen Kindern im Garten ist das die sichere Art.') }); // prettier-ignore
    E.Z.raum.quelle = { id: 'quelle', art: 'beet', name: 'Quellstein', m: E.z.p(x, y) };
  };
  // too dark for vegetables: what one can eat all the same
  function pilze(E, y0, y1) {
    const { z } = E,
      [x0, x1, ym] = [E.xi, E.xe, (y0 + y1) / 2];
    z.flaeche({ id: 'beetschatten', art: 'beet', beet: true, pflanzung: 'wild', name: 'Schattenküche', raum: als(E, 'beet'), P: z.rechteck(x0, y0 + 0.15, x1, y1 - 0.1), grund: T('Für Gemüse ist es hier zu dunkel. Bärlauch, Waldmeister und Walderdbeeren kommen mit wenig Sonne aus, und auf den Stämmen wachsen Austernpilze.') }); // prettier-ignore
    z.ding('sz-totholz', 'Pilzstämme', (x0 + x1) / 2, ym, 0, -1, { ueber: true });
  }
  // ---------------- the seat at the end ----------------
  // q: { moebel, belag, rund, name, kurz, breit, lage, grund(E, h) }; the shed stands beside it, its door to the seat, where there is no yard of its own behind
  function sitzplatz(E, y0, y1, q) {
    const { z, w } = E,
      hinten = E.werk ? 0.25 : E.hb, // what grows behind it (before a yard its hedge does)
      tief = clamp(y1 - hinten - y0, 1.5, 3.3),
      haus = E.schuppen && !E.werk && w > 4.6 && tief > 1.55 && E.d > 4.4,
      // (in a short garden a cupboard for tools is enough: a real shed would be all one sees)
      st = w < 5.3 || E.d < 9 ? 1.05 : 1.3,
      sb = clamp(y1 - y0 - 0.5, 1.5, E.d < 9 ? 1.7 : 2.2),
      // (beside the way that goes on to the yard, otherwise where the way ends)
      x0 = E.durch && E.mitWeg ? E.xg + 0.02 : E.rb,
      xr0 = w - E.rf + 0.25,
      x1 = haus ? w - 0.3 - st - 0.15 : xr0,
      breit = Math.min(x1 - x0, q.breit || 4.2),
      // (no wider than people need who sit there: the rest is planted, on the side away from the way. In a yard without one each theme has its own side: 0 by the door, 1 in the far corner)
      lage = E.mitWeg ? 0 : (q.lage ?? 0),
      xs0 =
        E.weg.wo === 'mitte' && !haus
          ? clamp(E.xw - breit / 2, x0, x1 - breit)
          : haus
            ? x1 - breit
            : x0 + (x1 - breit - x0) * lage,
      xs1 = xs0 + breit,
      xm = (xs0 + xs1) / 2,
      r = Math.min(breit / 2, tief / 2 + 0.05),
      rund = q.rund && r > 1.1,
      xr = rund
        ? haus
          ? xs1 - r
          : lage
            ? x0 + r + (x1 - x0 - 2 * r) * lage
            : clamp(E.durch ? xs0 + r : E.xw + 0.25, xs0 + r, xs1 - r)
        : xm,
      ym = y0 + tief / 2,
      h = Math.round(z.abend(rund ? xr : xm, ym));
    if (haus) {
      const [sx, sy] = z.innen(w - 0.3 - st / 2, y1 - 0.3 - sb / 2, st, sb, 0.27);
      schuppen(E, sx, sy, sb, st, -1, 0);
    }
    const P = rund ? z.oval(xr, ym, r, r) : z.rechteck(xs0, y0, xs1, y0 + tief),
      f = z.flaeche({ id: 'ziel', art: 'platz', belag: q.belag || E.K.belag.platz, name: q.name || 'Sitzplatz', kurz: q.kurz || 'Sitzplatz', raum: als(E, 'ziel'), P, grund: (q.grund ? q.grund(E, h) : T('Am Ende des Gartens, mit etwas im Rücken: Von hier sieht man das Haus, nicht umgekehrt.')) + abendSatz(h) }); // prettier-ignore
    f.fertig = true;
    if (rund) f.r = r;
    const S = {
      x: rund ? xr : xm, y: ym, b: rund ? 2 * r : breit, t: rund ? 2 * r : tief, r, rund, f,
      x0: rund ? xr - r : xs0, x1: rund ? xr + r : xs1, y0: rund ? ym - r : y0, y1: rund ? ym + r : y0 + tief,
      P: z.dichtP(z.umriss(P)),
      // how far back something so wide can stand
      rueck: b => (rund ? ym + Math.sqrt(Math.max(0, r * r - (b / 2 + 0.04) ** 2)) : y0 + tief) - 0.04,
    }; // prettier-ignore
    S.haus = haus;
    E.sitz = S;
    MOEBEL[q.moebel || 'bank'](E, S);
    E.baum.push({ x: S.x, y: S.y0 - 0.8, wo: 'sitz' }, { x: S.x1 + 0.8, y: S.y, wo: 'sitz' }, { x: S.x0 - 0.8, y: S.y, wo: 'sitz' }); // prettier-ignore
    return f;
  }
  // puts something there where there is room for it, trying the spots [x, y, dx, dy] in turn → the thing, or null. Where the way comes in nothing stands
  const stelle = (E, S, id, name, O, q) => {
    const [w, d] = ENTZEICHNER.DINGE[id],
      zu = E.mitWeg && E.xw > S.x0 - 0.2 && E.xw < S.x1 + 0.2 ? [clamp(E.xw, S.x0 + 0.4, S.x1 - 0.4), S.y0 + 0.2] : null, // prettier-ignore
      o = O.find(
        o => E.z.platzFuer(o[0], o[1], w, d, o[2] ?? 0, o[3] ?? -1, { auf: S.P }) && !(zu && Math.abs(o[0] - zu[0]) < w / 2 + 0.3 && o[1] - d / 2 < zu[1] + 0.15) // prettier-ignore
      );
    return o ? E.z.ding(id, name, o[0], o[1], o[2] ?? 0, o[3] ?? -1, q) : null;
  };
  // (a bowl of fire: three metres and a half to one's own house, three to everybody else's)
  const feuerGeht = (E, x, y) => E.z.feld(E.L.dH, x, y) > 3.6 && [...(E.L.site.neigh || []), ...(E.L.site.buildings || []).map(b => b.foot)].every(P => !(P && P.length > 2) || GBFORM.abstand(P, ...E.z.welt(x, y)) < -3); // prettier-ignore
  // S: { x, y: its middle, b × t: how wide and deep it is, rueck(b) }. Backs to the border, faces to the garden
  const MOEBEL = {
    bank: (E, S) => {
      const y = S.rueck(1.64) - 0.32,
        x = S.b > 3.5 ? S.x - 0.5 : S.x;
      stelle(E, S, 'sz-gartenbank', 'Bank', [[x, y], [S.x, y]]); // prettier-ignore
      // (the table a knee's length before it, or beside it where that is too near)
      stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[x - 0.05, y - 1.02], [x - 1.27, y], [x + 1.27, y]]); // prettier-ignore
      if (S.b > 3.1) stelle(E, S, 'lehnsessel', 'Sessel', [[S.x + S.b / 2 - 0.55, y - 0.95, -1, 0], [S.x - S.b / 2 + 0.55, y - 0.95, 1, 0]]); // prettier-ignore
    },
    stamm: (E, S) => {
      const y = S.rueck(1.8) - 0.22;
      stelle(E, S, 'stammbank', 'Bank aus einem Stamm', [[S.x, y]]);
      stelle(E, S, 'sitzkloetze', 'Sitzklötze', [[S.x + 0.1, y - 1.15], [S.x + 0.1, y - 1]]); // prettier-ignore
    },
    feuer: (E, S) => {
      const { z } = E,
        y = S.rueck(1.64) - 0.32,
        yf = Math.min(S.y - 0.15, y - 1.3),
        weit = feuerGeht(E, S.x, yf);
      stelle(E, S, 'sz-gartenbank', 'Bank', [[S.x, y]]);
      if (
        weit &&
        stelle(E, S, 'feuerschale', 'Feuerschale', [
          [S.x, yf],
          [S.x, yf + 0.2],
          [S.x + 0.5, yf],
        ])
      )
        S.f.feuerschale = true; // prettier-ignore
      else {
        stelle(E, S, 'laternen-gruppe', 'Laternen', [
          [S.x, yf],
          [S.x + 0.5, yf],
        ]);
        Object.assign(S.f, { name: 'Platz mit Laternen', kurz: 'Laternen', grund: T('Drei Sitze, ringsum Laternen und weiße Blüten. Für ein offenes Feuer stehen die Wände zu nah.') }); // prettier-ignore
      }
      for (const s of [1, -1]) stelle(E, S, 'lehnsessel', 'Sessel', [1.42, 1.3, 1.2].flatMap(a => [0, 0.25, -0.2].map(v => [S.x + s * a, yf + v, -s, 0]))); // prettier-ignore
      stelle(E, S, 'laternen-gruppe', 'Laternen', [[S.x + S.b / 2 - 0.5, S.y + 0.2], [S.x - S.b / 2 + 0.5, S.y + 0.2]]); // prettier-ignore
    },
    deck: (E, S) => {
      const { z } = E,
        y = S.rueck(1.6) - 0.5;
      for (const s of S.b > 2.3 ? [-0.5, 0.5] : [0]) stelle(E, S, 'fellsessel', 'Sessel mit Fell', [[S.x + s, y, -s * 0.3, -1]]); // prettier-ignore
      if (feuerGeht(E, S.x, y - 1.3) && stelle(E, S, 'feuerschale', 'Feuerschale', [[S.x, y - 1.3], [S.x + S.b / 2 - 0.6, y - 1.2], [S.x - S.b / 2 + 0.6, y - 1.2]])) S.f.feuerschale = true; // prettier-ignore
      else Object.assign(S.f, { name: 'Holzdeck', grund: T('Ein Deck aus Lärche, zwei Sessel mit Fell, Laternen für den Abend: So sitzt man auch im März draußen.') }); // prettier-ignore
      stelle(E, S, 'laternen-gruppe', 'Laternen', [[S.x + S.b / 2 - 0.45, y + 0.2], [S.x - S.b / 2 + 0.45, y + 0.2], [S.x + S.b / 2 - 0.45, S.y0 + 0.3]]); // prettier-ignore
    },
    lounge: (E, S) => {
      if (!stelle(E, S, 'al-lounge', 'Lounge', [[S.x + S.b / 2 - 1.2, S.rueck(0.1) - 0.9], [S.x, S.rueck(0.1) - 0.9]])) MOEBEL.bank(E, S); // prettier-ignore
    },
    lang: (E, S) => {
      // a long low wall to sit on, as wide as the place
      let l = Math.min(S.b - 0.2, 3.6),
        y = S.rueck(l) - 0.26;
      // (half a metre from its back to the neighbour)
      const luft = () => Math.min(E.z.vomRand(S.x - l / 2, y), E.z.vomRand(S.x + l / 2, y)) >= 0.75;
      for (let i = 0; i < 5 && !luft(); i++) y -= 0.1;
      while (l > 1.6 && !luft()) l -= 0.1;
      E.z.linie('mauer-frei', 'Sitzmauer', [[S.x - l / 2, y], [S.x + l / 2, y]], 0.45, { mauer: 'sitz', h: 0.45, sitz: 'holz' }, { farbe: '#b8a27e', bank: true }); // prettier-ignore
      stelle(E, S, 'tisch-holz', 'Niedriger Tisch', [[S.x - 0.4, y - 0.95]]);
      stelle(E, S, 'al-graeserkuebel', 'Gräser im Kübel', [[S.x + S.b / 2 - 0.3, S.y0 + 0.75, -1, 0]]);
    },
    bistro: (E, S) => {
      const x = S.b > 3.2 ? S.x - 0.5 : S.x,
        y = S.y;
      if (!stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[x, y], [S.x, y]])) return; // prettier-ignore
      for (const s of [-1, 1]) stelle(E, S, 'bauernstuhl', 'Stuhl', [[x + s * 0.74, y, -s, 0], [x + s * 0.7, y + 0.2, -s, 0]]); // prettier-ignore
      stelle(E, S, 'terrakotta-gruppe', 'Töpfe', [[S.x1 - 0.7, S.y1 - 0.56], [S.x1 - 0.7, S.y0 + 0.56]]); // prettier-ignore
    },
    tafel: (E, S) => {
      if (!stelle(E, S, 'tafel', 'Lange Tafel', [[S.x, S.y], [S.x, S.y1 - 0.95]])) return MOEBEL.bank(E, S); // prettier-ignore
      E.kette = [[S.x0 + 0.05, S.y0 + 0.05], [S.x1 - 0.05, S.y1 - 0.05]]; // prettier-ignore
    },
    liegen: (E, S) => {
      const x = S.b > 2.7 ? S.x - 0.45 : S.x;
      for (const s of [-0.42, 0.42]) stelle(E, S, 'liegestuhl', 'Liegestuhl', [[x + s, S.y + 0.05, 0.12, -1], [x + s, S.y, 0, -1]]); // prettier-ignore
      stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[x + 1.2, S.y + 0.1], [x - 1.2, S.y + 0.1]]); // prettier-ignore
    },
    schaukel: (E, S) => {
      if (!stelle(E, S, 'al-hollywood', 'Hollywoodschaukel', [[S.x, S.rueck(1.82) - 0.65]])) return MOEBEL.bank(E, S);
      stelle(E, S, 'sitzkloetze', 'Sitzklötze', [[S.x + S.b / 2 - 0.45, S.y, -1, 0], [S.x, S.y0 + 0.45]]); // prettier-ignore
    },
    bogen: (E, S) => {
      const y = S.rueck(1.64) - 0.32;
      if (E.z.sonne(S.x, S.y) < DUNKEL) {
        // (too dark for roses)
        stelle(E, S, 'sz-gartenbank', 'Bank', [[S.x, y]]);
        for (const s of [1, -1]) stelle(E, S, 'fasshortensie', 'Hortensie im Fass', [1.4, 1.2].map(a => [S.x + s * a, y - 0.1])); // prettier-ignore
        stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[S.x, y - 1.02]]);
        Object.assign(S.f, { name: 'Bank zwischen Hortensien', kurz: 'Hortensien', grund: T('Für Rosen ist es hier zu dunkel. Hortensien blühen auch im Schatten, und die Bank steht zwischen ihnen.') }); // prettier-ignore
        return;
      }
      E.z.sache('rosenbogen', 'Rosenbogen', S.x, y, 2.1, 0.7, 0, -1, { o: { w: 2.1, d: 0.7, h: 2.4 }, farbe: '#d9788f', bild: 'bogen', ueber: true }); // prettier-ignore
      stelle(E, S, 'sz-gartenbank', 'Bank unter Rosen', [[S.x, y]]);
      stelle(E, S, 'tisch-rund', 'Kleiner Tisch', [[S.x, y - 1.02], [S.x + 1.3, y - 0.9], [S.x - 1.3, y - 0.9]]); // prettier-ignore
    },
  };
  // a gravel garden of five metres by twelve is no car park: planting reaches into it from both sides in turn, and one walks in bows between. gerade: the planting has
  // straight edges, like the terraces of the south → { P: the outline of the gravel, tief: where the planting is deepest, far enough from the terrace for a tree }
  function buchten(E, x0, y0, x1, y1, gerade) {
    const [b, t] = [x1 - x0, y1 - y0],
      n = clamp(Math.round((t - 1.5) / 3.5), 1, 5),
      p = (t - 1.5) / n, // from one to the next
      a = clamp(b - 1.75, 0.7, 2.5), // how far they reach in
      h = gerade ? (p - 1.1) / 2 : p * 0.72, // half as long as one is
      // (the first lies opposite the door, where the table stands)
      B = Array.from({ length: n }, (_, i) => ({ links: i % 2 > 0, y: y0 + 0.95 + p * (i + 0.5) })),
      rand = (links, s) => {
        const x = links ? x0 : x1;
        if (gerade) return B.filter(o => o.links === links).flatMap(o => [[x, o.y - h, 1], [x + s * a, o.y - h, 1], [x + s * a, o.y + h, 1], [x, o.y + h, 1]]); // prettier-ignore
        const m = Math.max(4, Math.round(t / Math.max(0.5, t / 24)));
        return Array.from({ length: m - 1 }, (_, i) => {
          const y = y0 + (t * (i + 1)) / m;
          return [x + s * B.filter(o => o.links === links && Math.abs(y - o.y) < h).reduce((v, o) => v + a * Math.cos(((y - o.y) / h) * (Math.PI / 2)) ** 2, 0), y]; // prettier-ignore
        });
      };
    return {
      P: [[x0, y0, 1], ...rand(true, 1), [x0, y1, 1], [x1, y1, 1], ...rand(false, -1).reverse(), [x1, y0, 1]], // prettier-ignore
      tief: B.filter(o => o.y > 3.2).map(o => ({ x: clamp(o.links ? x0 + a * 0.6 : x1 - a * 0.6, 2.05, Math.max(2.05, E.w - 2.05)), y: o.y })), // prettier-ignore
    };
  }

  // ---------------- what lies in the gravel ----------------
  // rounds of plants, a large one, a small one, a middling one: never in a row, a good step between them and to both edges (whoever comes from the terrace walks straight on)
  const STELLEN = { lang: [[0.74, 0.2], [0.2, 0.44], [0.78, 0.7], [0.24, 0.93]], breit: [[0.24, 0.3], [0.6, 0.78], [0.9, 0.16], [0.08, 0.95]], rund: [[0.76, 0.24], [0.16, 0.62], [0.82, 0.92], [0.3, 0]] }; // prettier-ignore
  function inseln(E, q, pflanzung) {
    const { z } = E,
      [b, t] = [q.x1 - q.x0, q.y1 - q.y0],
      r0 = clamp(Math.min(b * 0.22, t * 0.28), 0.5, 1.25),
      n = clamp(Math.round((b * t) / 8), 1, 4),
      O = STELLEN[t > 1.6 * b ? 'lang' : b > 1.35 * t ? 'breit' : 'rund'],
      da = [];
    for (let i = 0; i < n; i++) {
      const r = r0 * [1, 0.68, 0.84, 0.6][i],
        x = q.x0 + r + 0.3 + (b - 2 * r - 0.6) * O[i][0],
        y = q.y0 + r + 0.6 + (t - 2 * r - 1.05) * O[i][1],
        was = z.sonne(x, y) < DUNKEL ? 'schatten' : pflanzung[i % pflanzung.length];
      if (t < 2 * r + 1.05 || da.some(o => Math.hypot(o[0] - x, o[1] - y) < o[2] + r + 0.75)) continue;
      if (q.stamm && Math.hypot(q.stamm[0] - x, q.stamm[1] - y) < r + 1.3) continue;
      const f = z.flaeche({ id: 'insel' + (i + 1), art: 'beet', insel: true, drueber: true, still: true, name: 'Insel', pflanzung: was, P: z.oval(x, y, r, r * 0.88, 10), grund: '' }); // prettier-ignore
      f.r = r;
      da.push([x, y, r]);
    }
    return da;
  }

  // ---------------- the themes ----------------
  // weg: { belag, b, wo: 'seite' | 'mitte' | 'ohne', weich }; teile: from the terrace to the end; dazu: what a second room is (a yard round the corner, the far side of a corner plot); flanke: the
  // strip beside the house; tisch: people at the terrace's table; topf: what stands beside the door; baum: where its tree stands ('gurt' in the planting across, 'sitz' at the seat, 'mitte' in the
  // open figure); baeume: how many a long garden gets; zusatz(E): what comes on top
  const SITZ = TEIL.sitz,
    WIESE = (name = 'Blumenwiese', grund) => TEIL.rasen({ wiese: true, form: 'weich', name, max: 6.5, ...(grund && { grund }) }), // prettier-ignore
    OBSTWIESE = () => TEIL.rasen({ wiese: true, obst: true, form: 'weich', name: 'Obstwiese', max: 6.5, grund: () => T('Ein kleiner Obstbaum im Gras, darunter blüht es im Mai.') }); // prettier-ignore
  const THEMEN = {
    waldgarten: {
      busch: ['aronia', 'johannisbeere-gold'],
      weg: { belag: 'mulch', b: 0.9, weich: true },
      teile: [
        TEIL.gurt({ strauch: 'beeren', min: 1.4, max: 2.2, ab: 9.5 }),
        TEIL.rasen({ wiese: true, form: 'oval', name: 'Lichtung', grund: () => T('Die Lichtung zwischen Obst und Beeren: Hier fällt die Sonne bis auf den Boden, und die Kinder finden immer etwas zu essen.') }), // prettier-ignore
        TEIL.gurt({ strauch: 'beeren', ab: 11 }),
        SITZ({ kern: true, moebel: 'stamm', rund: true, belag: 'splitt', name: 'Platz unterm Obstbaum', kurz: 'Stammbank', grund: () => T('Ein Stamm als Bank, darüber die Quitte: im Mai Blüten, im Oktober der Duft.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beet({ pflanzung: 'essbar', name: 'Naschbeet', grund: () => T('Erdbeeren, Rhabarber und Kräuter am Rand des Wäldchens: Man pflückt im Vorbeigehen.') })], // prettier-ignore
      flanke: [OBSTWIESE()],
      baum: 'sitz',
      obst: true,
      baeume: 3,
      beeren: true,
    },
    naturgarten: {
      busch: ['aronia', 'johannisbeere-gold'],
      weg: { belag: 'kies', b: 0.85, weich: true },
      teile: [
        TEIL.teich({ kern: true }),
        TEIL.gurt({ strauch: 'wild', ab: 14 }),
        TEIL.rasen({ wiese: true, form: 'oval', name: 'Blumenwiese', ab: 7.6 }),
        SITZ({ moebel: 'stamm', rund: true, belag: 'kies', name: 'Platz am Insektenhaus', kurz: 'Stammbank', grund: () => T('Ein Stamm zum Sitzen, daneben Totholz und ein Haus für Wildbienen: Von Mai an summt es hier.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [WIESE('Hohe Wiese')],
      flanke: [WIESE()],
      baum: 'gurt',
      baeume: 2,
      zusatz: E => {
        const s = E.sitz,
          O = [[s.x1 + 0.55, s.y1 - 0.25], [s.x0 - 0.55, s.y1 - 0.25], [s.x, s.y1 + 0.25], [s.x1 + 0.55, s.y0 - 0.1]]; // prettier-ignore
        const o = O.find(([x, y]) => E.z.frei(x, y, 0.87, 0.33, 0.06));
        if (o) E.z.ding('insektenhaus', 'Insektenhaus', o[0], o[1], 0, -1);
        const t = O.find(([x, y]) => E.z.frei(x, y - 0.6, 1.89, 0.84, 0.06));
        if (t) E.z.ding('sz-totholz', 'Totholz', t[0], t[1] - 0.6, 0, -1);
      },
    },
    familiengarten: {
      busch: ['johannisbeere-rot', 'aronia'],
      weg: { belag: 'platten', b: 0.9 },
      teile: [
        TEIL.spiel({ kern: true }),
        TEIL.rasen({ kern: true, name: 'Spielwiese', frei: true, min: 2.6, max: 7.5, gew: 3, grund: (E, a, b) => T('So groß, wie der Garten es hergibt: {b} × {t} m ohne ein Beet dazwischen, für Ball, Planschbecken und Zelt.', { b: r1(a), t: r1(b) }) }), // prettier-ignore
        TEIL.gurt({ strauch: 'beeren', ab: 11 }),
        SITZ({ moebel: 'schaukel', name: 'Platz mit Schaukel', kurz: 'Schaukel', grund: () => T('Eine Hollywoodschaukel, auf der drei Kinder und eine Oma Platz haben, und davor der ganze Rasen.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beete({ name: 'Naschbeete', grund: () => T('Naschbeete gleich am Rasen: Was die Kinder selbst säen, essen sie auch.') })], // prettier-ignore
      flanke: [TEIL.rasen({ name: 'Ballwiese', frei: true, max: 9, ohneBaum: true, grund: (E, a, b) => T('Hier darf gebolzt werden: {b} × {t} m Rasen ohne Baum und Beet, weit weg vom Kaffeetisch.', { b: r1(a), t: r1(b) }) })], // prettier-ignore
      tisch: 6,
      baum: 'sitz',
    },
    abendgarten: {
      busch: ['rispenhortensie', 'bauernhortensie', 'aronia'],
      weg: { belag: 'platten', b: 0.9 },
      teile: [
        TEIL.gurt({ min: 1.5, max: 3.2, gew: 0.8, ab: 4.4 }),
        TEIL.rasen({ form: 'oval', name: 'Kleiner Rasen', max: 4.2, ab: 9.5, grund: () => T('Ein heller Fleck Gras zwischen den weißen Blüten: Er ist das Letzte, was man abends noch sieht.') }), // prettier-ignore
        TEIL.gurt({ min: 1.1, max: 2.2, gew: 0.4, ab: 12 }),
        SITZ({ kern: true, moebel: 'feuer', rund: true, lage: 1, belag: 'splitt', min: 2.8, max: 4.2, gew: 1.2, name: 'Feuerplatz', kurz: 'Feuerplatz', grund: () => T('Durch weiße Blüten geht man zum Feuer: eine Schale, drei Sitze, ringsum Laternen.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.rasen({ form: 'oval', name: 'Kleiner Rasen', max: 4.2 })],
      flanke: [TEIL.beet({ pflanzung: 'weiss', name: 'Weiße Stauden', max: 7, grund: () => T('Weiße Blüten am Weg: In der Dämmerung leuchten sie, wenn alle anderen Farben schon weg sind.') })], // prettier-ignore
      topf: 'laternen-gruppe',
      baum: 'nah',
    },
    selbstversorger: {
      busch: ['johannisbeere-rot', 'jostabeere'],
      weg: { belag: 'splitt', b: 0.9 },
      teile: [
        TEIL.beete({ kern: true, max: 5.4 }),
        TEIL.rasen({ name: 'Obstwiese', wiese: true, min: 2.8, max: 4.4, ab: 9.5, grund: () => T('Ein kleiner Obstbaum im Gras, darunter blüht es im Mai.') }), // prettier-ignore
        TEIL.gurt({ strauch: 'beeren', ab: 11.5 }),
        SITZ({ moebel: 'bank', breit: 3.2, name: 'Bank am Schuppen', kurz: 'Bank', grund: () => T('Zum Erbsenpahlen und Verschnaufen, mit Blick auf die Beete.') }), // prettier-ignore
        TEIL.werk({ ab: 12.5 }),
      ],
      dazu: [TEIL.beet({ pflanzung: 'essbar', name: 'Rhabarber und Erdbeeren', kurz: 'Naschbeet', grund: () => T('Rhabarber, Erdbeeren und Kräuter: Was jedes Jahr wiederkommt, hat ein Beet für sich und wird nicht umgegraben.') })], // prettier-ignore
      flanke: [OBSTWIESE()],
      baum: 'mitte',
      obst: true,
      baeume: 2,
      beeren: 'hinten',
      topf: 'kraeuterkisten',
      tonne: true,
    },
    bauerngarten: {
      busch: ['bauernhortensie', 'johannisbeere-rot'],
      weg: { belag: 'klinker', b: 1, wo: 'mitte' },
      teile: [
        TEIL.parterre({ kern: true, pflanzung: ['bauern', 'essbar'] }),
        TEIL.parterre({ pflanzung: ['kraeuter', 'bauern'], ab: 10.5 }),
        TEIL.gurt({ bogen: true, ab: 12.5 }),
        SITZ({ moebel: 'bogen', belag: 'klinker', breit: 3, name: 'Rosenbank', kurz: 'Rosenbank', grund: () => T('Der gerade Weg führt genau hierher: Man sieht die Bank schon von der Terrassentür.') }), // prettier-ignore
      ],
      dazu: [WIESE('Bleichwiese', () => T('Hier lag früher die Wäsche zum Bleichen in der Sonne. Heute blühen Gänseblümchen zwischen den Hemden.'))], // prettier-ignore
      flanke: [OBSTWIESE()],
      baum: 'gurt',
      obst: true,
      baeume: 2,
    },
    rosengarten: {
      busch: ['rispenhortensie', 'bauernhortensie', 'aronia'],
      weg: { belag: 'kies', b: 0.95 },
      teile: [
        TEIL.gurt({ bogen: true, min: 1, max: 1.6, ab: 4.4 }),
        TEIL.rasen({ form: 'kreis', name: 'Rasenrund', max: 4.4, ab: 7.6, grund: () => T('Ein runder Rasen, die Rosen stehen im Kreis darum und duften in die Mitte.') }), // prettier-ignore
        TEIL.gurt({ min: 0.9, max: 1.6, ab: 12 }),
        SITZ({ kern: true, moebel: 'bogen', rund: true, lage: 0.5, belag: 'kies', max: 3.9, gew: 1, name: 'Rosenrund', kurz: 'Rosenrund', grund: () => T('Ein Rund aus Kies, die Bank unter dem Rosenbogen, Lavendel davor: Im Juni sitzt man mitten im Duft.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.reihen()],
      flanke: [TEIL.beet({ pflanzung: 'rosen', name: 'Rosenbeet', dunkel: ASTILBEN, max: 7, grund: () => T('Rosen mit Lavendel zu ihren Füßen, dazwischen blaue Kerzen.') })], // prettier-ignore
      lavendel: true,
      baum: 'gurt',
    },
    wassergarten: {
      busch: ['rispenhortensie', 'bauernhortensie', 'aronia'],
      weg: { belag: 'bohlen', b: 0.95 },
      teile: [
        TEIL.becken({ kern: true }),
        TEIL.rasen({ name: 'Rasen', min: 2.8, ab: 10.4 }),
        TEIL.gurt({ ab: 12.5 }),
        SITZ({ moebel: 'bank', belag: 'holz', name: 'Holzdeck am Wasser', kurz: 'Holzdeck', grund: () => T('Der Steg führt am Wasser entlang bis auf dieses Deck. Hier sitzt man, wenn die Libellen kommen.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.rasen({ name: 'Rasen' })],
      flanke: [TEIL.mulde(), WIESE('Feuchte Wiese')],
      baum: 'sitz',
    },
    tafelgarten: {
      busch: ['rispenhortensie', 'bauernhortensie', 'johannisbeere-rot'],
      weg: { belag: 'platten', b: 0.95 },
      teile: [
        TEIL.rasen({ name: 'Rasen', frei: true, max: 5, grund: (E, a, b) => T('Platz für den zweiten Tisch, wenn alle kommen: {b} × {t} m, eben und ohne Kante zur Terrasse.', { b: r1(a), t: r1(b) }) }), // prettier-ignore
        TEIL.gurt({ hecke: 'schnitt', h: 1.4, ab: 10 }),
        SITZ({ bis: 6.8, moebel: 'bank', breit: 2.8, name: 'Bank an den Kräutern', kurz: 'Bank', grund: () => T('Für ein Glas vor dem Essen. Die Tafel selbst steht auf der Terrasse, unter der Lichterkette.') }), // prettier-ignore
        SITZ({ kern: true, ab: 6.8, moebel: 'tafel', min: 2.7, max: 3.6, gew: 0.8, name: 'Tafel unter Lichtern', kurz: 'Lange Tafel', grund: () => T('Eine lange Tafel für acht am Ende des Gartens, darüber die Lichterkette: Hier fängt der Abend an.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beete({ name: 'Küchenkräuter', max: 3.2, grund: () => T('Salat und Kräuter, die zehn Schritte weiter auf dem Tisch stehen.') })], // prettier-ignore
      flanke: [OBSTWIESE()],
      tisch: 6,
      topf: 'kraeuterkisten',
      grill: true,
      baum: 'nah',
    },
    haengematte: {
      busch: ['aronia', 'johannisbeere-gold'],
      weg: { belag: 'tritt', b: 0.7, weich: true },
      teile: [
        TEIL.gurt({ min: 1, max: 1.8, ab: 9 }),
        TEIL.matte({ kern: true }),
        TEIL.gurt({ min: 0.9, max: 1.6, ab: 12 }),
        SITZ({ moebel: 'liegen', breit: 3.2, min: 1.9, max: 2.7, name: 'Leseplatz', kurz: 'Leseplatz', grund: () => T('Zwei Liegestühle im hohen Gras, für alle, die nicht in die Hängematte gekommen sind.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [WIESE('Hohe Wiese')],
      flanke: [OBSTWIESE()],
      baum: 'gurt',
    },
    modern: {
      busch: ['rispenhortensie', 'berberitze'],
      weg: { belag: 'platten', b: 1 },
      teile: [
        TEIL.rasen({ name: 'Rasenrechteck', max: 5.4, grund: (E, a, b) => T('Ein Rechteck von {b} × {t} m mit einer Kante aus Stahl, daneben ein Plattenweg: Mehr Linien braucht dieser Garten nicht.', { b: r1(a), t: r1(b) }) }), // prettier-ignore
        TEIL.gurt({ hecke: 'schnitt', h: 1.2, ab: 9.5 }),
        TEIL.kies({ eckig: true, solitaer: true, name: 'Kies mit Solitär', min: 3, max: 4.2, ab: 13.6, grund: () => T('Ein mehrstämmiger Baum allein im hellen Kies: abends von unten angestrahlt, tagsüber sein Schatten.') }), // prettier-ignore
        SITZ({ kern: true, moebel: 'lang', breit: 4.2, name: 'Sitzmauer', kurz: 'Sitzmauer', grund: () => T('Eine Mauer in Sitzhöhe quer über den ganzen Platz, Gräser dahinter: Hier haben sechs Leute Platz, ohne dass Stühle herumstehen.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.kies({ eckig: true, solitaer: true, name: 'Kies mit Solitär', grund: () => T('Ein mehrstämmiger Baum allein im hellen Kies: abends von unten angestrahlt, tagsüber sein Schatten.') })], // prettier-ignore
      flanke: [TEIL.beet({ pflanzung: 'graeser', eckig: true, name: 'Gräserfeld', max: 7, grund: () => T('Chinaschilf, Reitgras und Federgras: Bei jedem Wind läuft eine Welle hindurch.') })], // prettier-ignore
      baum: 'gurt',
      topf: 'al-graeserkuebel',
    },
    landhaus: {
      busch: ['rispenhortensie', 'bauernhortensie', 'aronia'],
      weg: { belag: 'kies', b: 0.9, weich: true },
      teile: [
        TEIL.rasen({ kern: true, form: 'kreis', name: 'Rasenrund', max: 4.6, grund: () => T('Ein runder Rasen, die Staudenbeete laufen darum herum: So wirkt ein schmaler Garten breit.') }), // prettier-ignore
        TEIL.gurt({ bogen: true, min: 1.1, ab: 9.5 }),
        TEIL.rasen({
          form: 'oval',
          wiese: true,
          name: 'Wiese mit Obstbaum',
          kurz: 'Obstwiese',
          min: 2.8,
          max: 4,
          ab: 14,
        }),
        SITZ({ moebel: 'bank', rund: true, belag: 'kies', max: 3.5, name: 'Teeplatz', kurz: 'Teeplatz', grund: () => T('Eine weiße Bank, ein kleiner Tisch, Hortensien im Rücken: der Platz für den Nachmittag.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [WIESE()],
      flanke: [OBSTWIESE()],
      topf: 'fasshortensie',
      baum: 'gurt',
      baeume: 2,
    },
    mediterran: {
      busch: ['sommerflieder', 'garteneibisch', 'berberitze'],
      weg: { wo: 'ohne', belag: 'kies' },
      teile: [
        TEIL.kies({ kern: true, ganz: true, gerade: true, dicht: true, name: 'Kiesgarten mit Lavendel', kurz: 'Kiesgarten', dunkel: PATIO, max: 30, gew: 9, darin: (E, q) => {
          // islands of lavender and thyme in the gravel, and the olive where one sees it from the table
          if (!q.bucht) inseln(E, q, ['lavendel', 'kraeuter', 'steingarten']);
          const o = [[q.x0 + 0.65, q.y0 + 0.75], [q.x1 - 0.65, q.y0 + 0.75], [q.x, q.y0 + 1.2]].find(([x, y]) => inKies(E, q, x, y, 0.45)); // prettier-ignore
          if (o && E.z.sonne(o[0], o[1]) < DUNKEL) E.z.ding('lorbeer', 'Lorbeer im Topf', o[0], o[1], 0, -1); // prettier-ignore
          else if (o) E.z.ding('olive', 'Olive im Topf', o[0], o[1], 0, -1, { grund: T('Im Topf, damit sie im Winter ins Haus kann.') }); // prettier-ignore
        }, grund: () => T('Kies von der Terrasse bis nach hinten, darin Lavendel und Thymian: Man geht, wo man will, und jeder Schritt knirscht.') }), // prettier-ignore
        SITZ({ moebel: 'bistro', belag: 'pflaster', breit: 3.2, name: 'Platz an der warmen Mauer', kurz: 'Bistrotisch', grund: () => T('Ein kleiner Tisch, zwei Stühle, Töpfe: mehr braucht es nicht für den Kaffee am Vormittag.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beete({ name: 'Kräuter und Tomaten', kurz: 'Kräuter', max: 3.2, grund: () => T('Kräuter und Tomaten vor der Küche: die halbe Mahlzeit steht schon da.') })], // prettier-ignore
      flanke: [TEIL.reihen({ max: 7 })],
      topf: 'terrakotta-gruppe',
      baum: 'sitz',
    },
    japanisch: {
      busch: ['fargesia', 'berberitze', 'bauernhortensie'],
      weg: { belag: 'tritt', b: 0.7, weich: true },
      teile: [
        TEIL.kies({ kern: true, name: 'Kiesfeld', max: 4.4, darin: (E, q) => {
          const { z } = E;
          z.sache('quellstein', 'Quellstein', q.x + q.a * 0.4, q.y + q.b * 0.25, 1, 1, 0, -1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle' }); // prettier-ignore
          E.Z.raum.quelle = { id: 'quelle', art: 'beet', name: 'Quellstein', m: z.p(q.x + q.a * 0.4, q.y + q.b * 0.25) };
        }, grund: () => T('Den Kies betritt man nicht, man schaut ihn an: geharkt, mit einem Stein, aus dem Wasser quillt. Er gehört zur Terrasse wie ein Bild zum Zimmer.') }), // prettier-ignore
        TEIL.gurt({ min: 1.4, max: 3.6, gew: 0.7, ab: 8.4 }),
        SITZ({ moebel: 'bank', belag: 'holz', breit: 2.8, name: 'Teeplatz', kurz: 'Teeplatz', grund: () => T('Über Trittsteine durch Farn und Moos: Man muss auf seine Schritte achten, und dann sitzt man still.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beet({ pflanzung: 'schatten', name: 'Farn und Funkien', grund: () => T('Ein stilles Stück nur aus Grün: Farn, Funkien und Elfenblumen in vielen Tönen.') })], // prettier-ignore
      flanke: [TEIL.beet({ pflanzung: 'graeser', name: 'Gräserfeld', max: 6, grund: () => T('Chinaschilf, Reitgras und Federgras: Bei jedem Wind läuft eine Welle hindurch.') })], // prettier-ignore
      baum: 'gurt',
      baumArten: ['faecherahorn', 'felsenbirne'],
    },
    skandinavisch: {
      busch: ['aronia', 'berberitze'],
      weg: { belag: 'bohlen', b: 0.9 },
      teile: [
        TEIL.rasen({ wiese: true, form: 'weich', name: 'Wiese', max: 4.6, grund: () => T('Gras und Margeriten, zweimal im Jahr gemäht, daneben der Steg aus Bohlen.') }), // prettier-ignore
        TEIL.gurt({ min: 1, max: 1.8, ab: 9.5 }),
        SITZ({ kern: true, moebel: 'deck', belag: 'holz', max: 3.4, gew: 0.8, breit: 3.6, name: 'Holzdeck mit Feuerschale', kurz: 'Holzdeck', grund: () => T('Ein Deck aus Lärche, zwei Sessel mit Fell, eine Schale für das Feuer: So sitzt man auch im März draußen.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beete({ name: 'Hochbeete', max: 3.2, grund: () => T('Kästen aus Lärche für Salat und Kräuter, auf Höhe der Hände.') })], // prettier-ignore
      flanke: [WIESE('Wiese')],
      topf: 'laternen-gruppe',
      baum: 'gurt',
    },
    kiesgarten: {
      busch: ['sommerflieder', 'berberitze'],
      weg: { wo: 'ohne', belag: 'kies' },
      teile: [
        TEIL.kies({ kern: true, ganz: true, dicht: true, name: 'Kiesfläche', dunkel: KIESFARN, max: 30, gew: 9, darin: (E, q) => q.bucht || inseln(E, q, ['graeser', 'steingarten', 'praerie']), grund: () => T('Gräser und Blüten wachsen aus dem Kies, jedes Jahr ein wenig anders. Nach dem ersten Sommer gießt hier niemand mehr.') }), // prettier-ignore
        SITZ({ moebel: 'bank', belag: 'splitt', breit: 3.4, name: 'Bank im Kies', kurz: 'Bank', grund: () => T('Eine Bank, wo der Kies zu Ende ist, und rundum rascheln die Gräser.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beet({ pflanzung: 'praerie', name: 'Präriebeet', max: 4.6, grund: () => T('Sonnenhut, Astern und Federgras: Ende August leuchtet es hier am meisten.') })], // prettier-ignore
      flanke: [WIESE('Trockene Wiese')],
      baum: 'sitz',
    },
    regengarten: {
      busch: ['rispenhortensie', 'bauernhortensie', 'aronia'],
      weg: { belag: 'splitt', b: 0.9, weich: true },
      teile: [
        TEIL.mulde({ kern: true }),
        TEIL.rasen({ form: 'weich', name: 'Rasen', min: 2.4, max: 4.4, ab: 7.4 }),
        TEIL.gurt({ ab: 12 }),
        SITZ({ moebel: 'bank', rund: true, belag: 'splitt', name: 'Bank an der Mulde', kurz: 'Bank', grund: () => T('Von hier sieht man bei jedem Regen zu, wie die Mulde sich füllt.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [WIESE('Feuchte Wiese')],
      flanke: [WIESE()],
      baum: 'gurt',
    },
    gartenzimmer: {
      busch: ['rispenhortensie', 'bauernhortensie', 'berberitze'],
      weg: { belag: 'platten', b: 0.95 },
      teile: [
        TEIL.rasen({ name: 'Das erste Zimmer', min: 2, max: 4.4, grund: () => T('Vorn ein Zimmer aus Rasen. Was dahinter kommt, verrät die Hecke nicht.') }), // prettier-ignore
        TEIL.gurt({ kern: true, hecke: 'schnitt', h: 1.6, min: 0.75, max: 1 }),
        TEIL.kies({ eckig: true, solitaer: true, name: 'Das zweite Zimmer', min: 2.8, max: 4, ab: 10.4, grund: () => T('Kies und ein kleiner Baum in der Mitte: ein Raum nur zum Durchgehen, und man bleibt doch stehen.') }), // prettier-ignore
        TEIL.gurt({ hecke: 'schnitt', h: 1.6, min: 0.75, max: 1, ab: 10.4 }),
        SITZ({ kern: true, moebel: 'bank', min: 1.9, name: 'Das versteckte Zimmer', kurz: 'Versteck', grund: () => T('Hinter der Hecke eine Bank, von der Terrasse nicht zu sehen: Hier findet einen niemand, der nicht sucht.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beet({ pflanzung: 'weiss', name: 'Das weiße Zimmer', eckig: true, grund: () => T('Ein Raum nur aus weißen Blüten, wie Vita Sackville-West ihn in Sissinghurst angelegt hat.') })], // prettier-ignore
      flanke: [TEIL.rasen({ name: 'Das grüne Zimmer', max: 8 })],
      baum: 'nah',
    },
    hof: {
      busch: ['rispenhortensie', 'bauernhortensie', 'berberitze'],
      weg: { belag: 'pflaster', b: 1 },
      teile: [
        TEIL.hofplatz({ kern: true }),
        TEIL.gurt({ min: 1, max: 2, gew: 0.6, ab: 9 }),
        SITZ({ moebel: 'bank', ab: 9, breit: 3.2, name: 'Bank an der Wand', kurz: 'Bank', grund: () => T('Ein zweiter Platz am Ende, von Grün umgeben: Wer allein sein will, geht hierher.') }), // prettier-ignore
        TEIL.werk(),
      ],
      dazu: [TEIL.beet({ pflanzung: 'schatten', name: 'Schattenbeet', eckig: true, grund: () => T('Farn, Funkien und Astilben: Sie machen aus einem dunklen Hof einen grünen.') })], // prettier-ignore
      flanke: [WIESE()],
      topf: 'lorbeer',
    },
  };
  // (on the gravel, and clear of its islands)
  const inKies = (E, q, x, y, r) =>
    x - r > q.x0 && x + r < q.x1 && y - r > q.y0 && y + r < q.y1 && !E.Z.flaechen.some(f => f.insel && f.xy && x + r > f.xy[0] && x - r < f.xy[2] && y + r > f.xy[1] && y - r < f.xy[3]); // prettier-ignore
  return { THEMEN, TEIL, MOEBEL, DUNKEL, GEMUESE, baumGeht, feuerGeht, stelle, sonneSatz, abendSatz };
})();
