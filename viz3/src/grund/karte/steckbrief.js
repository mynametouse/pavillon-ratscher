// ===================== planer: what offices, maps and laws say about a property (STECKBRIEF, pure) =====================
// All that is known at one look: how large, which way it falls, what stands there, frost and rain, soil and water, what holds there, how far from the border one plants, and whom one asks for
// the rest. Lines without a page: the printed garden plan sets them (grund/welt/papier_ort.js). Nothing is asked for here, it all stands in the packet or in the planner's tables.
//   STECKBRIEF.blatt(paket, { klima, boden }) → [{ id, titel, zeilen: [{ was, text, art, quelle?, links? }] } …]        klima, boden: STANDORT.klima(), .boden()
//       id: one of STECKBRIEF.TEILE, in that order; a part with nothing to say is left out        was: 24 letters at most        text: whole sentences, what comes out of it first
//       art: whose word it is, STECKBRIEF.ART[art] says it: 'amtlich' (an office's map) | 'gemessen' | 'berechnet' | 'geschaetzt' | 'gesetz' | 'fragen' (no map knows)
//       quelle: the giver, or the paragraph        links: [{ wort, link, wo: 'gesetze-im-internet.de' }]: on paper one reads where
//   STECKBRIEF.hang(paket) → { p: percent, himmel: „Süden“, where it falls to, hoch: metres between the highest and the lowest point, klar: is it one slope? } | null: no heights known
//   STECKBRIEF.land(ort) → 'BE' | '' where no German law holds        .gewaesser(paket) → [{ art, d: metres beyond the border, drin: does it lie on the property? } …], the nearest of each kind
//   What nobody answered stands in the last part alone, „offen“, with the office that knows. Where every sentence comes from: docs/planer/karte.md, „Steckbrief“.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { BODEN } from '../klima/boden.js';
import { KLIMA } from '../klima/klima.js';
import { RECHT } from '../klima/recht.js';
import { STANDORT } from '../klima/standort.js';
import { ANTEIL } from './anteil.js';
import { BPLAN } from './bplan.js';
import { LAND } from './laender.js';
import { NASS } from './nass.js';
import { SCHUTZ } from './schutz.js';
import { STARKREGEN } from './starkregen.js';
export const STECKBRIEF = (() => {
  const { abs, atan2, hypot, max, min, round, sign, tan, PI } = Math,
    TEILE = ['grund', 'bestand', 'wetter', 'boden', 'gilt', 'abstand', 'offen'],
    ART = { amtlich: T('amtlich'), gemessen: T('gemessen'), berechnet: T('berechnet'), geschaetzt: T('geschätzt'), gesetz: T('Gesetz'), fragen: T('nachfragen') }, // prettier-ignore
    HIMMEL = [T('Norden'), T('Nordosten'), T('Osten'), T('Südosten'), T('Süden'), T('Südwesten'), T('Westen'), T('Nordwesten')], // prettier-ignore
    himmel = (x, y) => (round(atan2(x, y) / (PI / 4)) + 8) % 8;

  // ---------------- a line ----------------
  const wo = link => new URL(link).hostname.replace(/^www\./, ''),
    weiter = (wort, link) => ({ wort, link, wo: wo(link) }),
    gesetz = link => weiter(T('Gesetz lesen'), link);
  const zeile = (was, text, art, { quelle, links = [] } = {}) => ({ was, text: [text].flat().filter(Boolean).join(' '), art, ...(quelle && { quelle }), ...(links.length && { links }) }); // prettier-ignore
  // who gave it: the packet may come from anybody, so a name is plain text and short
  const rein = s => String(s ?? '').replace(/[<>{}]/g, ' ').replace(/\s*\(Daten (bearbeitet|verändert)\)/g, '').replace(/\s+/g, ' ').trim().slice(0, 120), // prettier-ignore
    quellen = (paket, muster) => (Array.isArray(paket.quellen) ? paket.quellen : []).filter(q => q && muster.test(q.was || '')), // prettier-ignore
    von = L => [...new Set(L.map(q => rein(q.von)).filter(Boolean))].join(', ');
  const zahl = v => v.toLocaleString(T.sprache === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 }),
    r1 = v => round(v * 10) / 10 + 0,
    reihe = L => (L.length < 2 ? L.join() : T('{a} und {b}', { a: L.slice(0, -1).join(', '), b: L.at(-1) }));

  // ---------------- the ground ----------------
  // places all over the property, half a metre to a few metres apart
  function punkte(G) {
    const [x0, x1, y0, y1] = GBFORM.kasten(G),
      q = max(0.5, max(x1 - x0, y1 - y0) / 60),
      P = [];
    for (let x = x0 + q / 2; x < x1; x += q)
      for (let y = y0 + q / 2; y < y1; y += q) if (GBFORM.drin(G, x, y)) P.push([x, y]);
    return P;
  }
  const mitte = L => [0, 1].map(k => L.reduce((s, p) => s + p[k], 0) / L.length);
  // on which side of the property something lies: 'Nordosten'; '' when it is in the middle or nearly everywhere
  function seite(G, P, trifft) {
    const A = P.filter(p => trifft(...p));
    if (!A.length || A.length > 0.85 * P.length) return '';
    const [x0, x1, y0, y1] = GBFORM.kasten(G),
      [a, b] = mitte(P),
      [c, d] = mitte(A),
      u = (c - a) / (x1 - x0),
      v = (d - b) / (y1 - y0);
    return hypot(u, v) < 0.12 ? '' : HIMMEL[himmel(u, v)];
  }
  // the narrowest box round it, however it lies: [long, wide]
  function masse(G) {
    let b = [Infinity, 1];
    for (let g = 0; g < 90; g++) {
      const [c, s] = [Math.cos((g * PI) / 180), Math.sin((g * PI) / 180)],
        [x0, x1, y0, y1] = GBFORM.kasten(G.map(([x, y]) => [x * c + y * s, y * c - x * s]));
      if ((x1 - x0) * (y1 - y0) < b[0] * b[1] - 1e-6) b = [x1 - x0, y1 - y0];
    }
    return b.sort((p, q) => q - p);
  }
  // the plane that fits the ground best, and how much of the ground it tells
  function hang(paket, P) {
    const h = GRUND.hoehe(paket),
      Q = [...P, ...paket.grenze].map(([x, y]) => [x, y, h(x, y)]),
      m = [0, 1, 2].map(k => Q.reduce((s, p) => s + p[k], 0) / Q.length),
      S = (i, k) => Q.reduce((s, p) => s + (p[i] - m[i]) * (p[k] - m[k]), 0),
      [xx, xy, yy, xz, yz] = [S(0, 0), S(0, 1), S(1, 1), S(0, 2), S(1, 2)],
      n = xx * yy - xy * xy,
      x = (xz * yy - yz * xy) / n,
      y = (yz * xx - xz * xy) / n,
      spanne = f => Q.reduce(([a, b], p) => [min(a, f(p)), max(b, f(p))], [Infinity, -Infinity]).reduce((a, b) => b - a), // prettier-ignore
      hoch = spanne(p => p[2]);
    return { x, y, p: 100 * hypot(x, y), hoch, klar: spanne(p => p[0] * x + p[1] * y) >= 0.6 * hoch };
  }
  // which way the wall next to a point looks
  function wand(R, x, y) {
    const s = sign(GRUND.inhalt(R));
    let b = null;
    R.forEach((p, i) => {
      const q = R[(i + 1) % R.length],
        d = [q[0] - p[0], q[1] - p[1]],
        l = hypot(...d) || 1e-9,
        t = max(0, min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1]) / (l * l))),
        f = hypot(p[0] + t * d[0] - x, p[1] + t * d[1] - y);
      if (!b || f < b.f - 1e-6) b = { f, x: (s * d[1]) / l, y: (-s * d[0]) / l };
    });
    return himmel(b.x, b.y);
  }
  const TUERSONNE = [
    () => T('Dort scheint nur im Sommer früh und spät die Sonne.'),
    () => T('Dort scheint nur früh am Morgen die Sonne.'),
    () => T('Dort scheint am Vormittag die Sonne.'),
    () => T('Dort scheint vom Morgen bis nach Mittag die Sonne.'),
    () => T('Dort scheint fast den ganzen Tag die Sonne.'),
    () => T('Dort scheint vom Mittag bis zum Abend die Sonne.'),
    () => T('Dort scheint am Nachmittag und abends die Sonne.'),
    () => T('Dort scheint nur am späten Nachmittag und abends die Sonne.'),
  ];
  function grund({ paket, G, P, haeuser }) {
    const Q = quellen(paket, /^(Grenze|Flurstücke)/),
      quelle = von(Q),
      bild = Q.some(q => /abgelesen/.test(q.was)),
      amt = bild || Q.some(q => /amtliche|ALKIS/.test(q.was)),
      hand = Q.some(q => /von Hand geändert/.test(q.was)),
      m2 = abs(GRUND.inhalt(G)),
      [a, b] = masse(G),
      L = [zeile(T('Größe'), T('{m2} m², an den weitesten Stellen {a} × {b} m. Die Grenze ist {u} m lang.', { m2: round(m2), a: round(a), b: round(b), u: round(GRUND.umfang(G)) }), amt ? 'gemessen' : 'geschaetzt', { quelle: amt && quelle })]; // prettier-ignore
    if (Q.length)
      L.push(
        zeile(T('Grenze'), [
          bild ? T('Vom amtlichen Kartenbild abgelesen, auf etwa 20 cm genau.') : amt ? T('Amtlich, aus dem Liegenschaftskataster.') : T('Von Hand gezeichnet, also nur ungefähr.'), // prettier-ignore
          hand && T('Ein Teil ist von Hand geändert.'),
          amt && !bild && T('Bei alten Vermessungen kann die Karte danebenliegen.'),
          T('Such für einen Zaun die Grenzsteine.'),
        ], !amt ? 'geschaetzt' : bild ? 'gemessen' : 'amtlich', { quelle: amt && quelle }) // prettier-ignore
      );

    if (paket.gelaende && P.length > 3) {
      const h = hang(paket, P),
        m = round(paket.ort.hoehe || 0), // (0 is what a packet says when nobody knows)
        meer = m > 0 ? T('Das Grundstück liegt {h} m über dem Meeresspiegel.', { h: m }) : m < 0 && T('Das Grundstück liegt {h} m unter dem Meeresspiegel.', { h: -m }), // prettier-ignore
        d = { d: r1(h.hoch) },
        Q = quellen(paket, /^Gelände$/);
      L.push(
        zeile(T('Gefälle'), [
          h.hoch < 0.05
            ? T('Eben.')
            : h.hoch < 0.4 || (h.klar && h.p < 1)
              ? T('Fast eben, nur {d} m Unterschied.', d)
              : h.klar
                ? T('Fällt nach {himmel}, etwa {p} %. Zwischen dem höchsten und dem tiefsten Punkt liegen {d} m.', { ...d, p: round(h.p), himmel: HIMMEL[himmel(-h.x, -h.y)] }) // prettier-ignore
                : T('Uneben, zwischen dem höchsten und dem tiefsten Punkt liegen {d} m.', d),
          meer,
        ], Q.some(q => /Mapterhorn/.test(q.von)) ? 'gemessen' : 'geschaetzt', { quelle: von(Q) }) // prettier-ignore
      );
    }

    const K = ANTEIL.gitter(G),
      zelle = R => ANTEIL.fuelle(new Uint8Array(K.b * K.h), K, R),
      innen = zelle([G]),
      alle = innen.reduce((s, f) => s + f, 0) || 1,
      zaehle = F => F.reduce((s, f, q) => s + (f & innen[q]), 0) / alle, // the share of the property
      dach = new Uint8Array(K.b * K.h);
    for (const d of haeuser) zelle([d.grundriss, ...(d.loecher || [])]).forEach((f, q) => (dach[q] |= f));
    const bau = zaehle(dach);
    L.push(
      { ...zeile(T('Bebaut'), bau ? T('{m2} m² ({p} %), Gebäude: {n}. Für Garten und Wege bleiben {frei} m².', { m2: round(bau * m2), p: max(1, round(100 * bau)), n: haeuser.length, frei: round((1 - bau) * m2) }) : T('Nichts, das ganze Grundstück ist frei.'), 'gemessen'), frei: round((1 - bau) * m2) } // prettier-ignore
    );

    const [t, d] = haeuser.flatMap(d => (d.tueren || []).filter(t => t.art === 'terrasse' && !t.weg).map(t => [t, d]))[0] || []; // prettier-ignore
    if (t) {
      const i = wand(d.grundriss, t.x, t.y);
      L.push(
        zeile(T('Terrassentür'), [
          T('Nach {himmel}.', { himmel: HIMMEL[i] }),
          TUERSONNE[paket.ort.lat < 0 ? (12 - i) % 8 : i](),
          T('Bäume und Nachbarhäuser sind dabei nicht mitgerechnet.'),
        ], t.geschaetzt ? 'geschaetzt' : 'gemessen') // prettier-ignore
      );
    }
    return { zeilen: L, zaehle, zelle, K };
  }

  // ---------------- what is there ----------------
  const lang = L => round(L.reduce((s, d) => s + (d.linie ? GBFORM.laenge(d.linie) : 0), 0)),
    hoch = L => max(0, ...L.map(d => d.hoehe || 0)),
    hoehe = h => zahl(h < 10 ? r1(h) : round(h));
  function bestand({ paket }, { zaehle, K }) {
    const L = [],
      D = typ => (paket.bestand || []).filter(d => d.typ === typ),
      viele = (L, h) => (!h ? T('{n}.', { n: L.length }) : L.length > 1 ? T('{n}, der höchste ist {h} m hoch.', { n: L.length, h: hoehe(h) }) : T('Einer, {h} m hoch.', { h: hoehe(h) })), // prettier-ignore
      sicher = L => (L.every(d => d.gemessen) ? 'gemessen' : 'geschaetzt'),
      quelle = von(quellen(paket, /^Höhe von Bäumen/)),
      baeume = D('baum'),
      straeucher = D('strauch'),
      hecken = D('hecke').filter(d => d.linie);
    if (baeume.length) {
      const F = new Uint8Array(K.b * K.h);
      for (const { x, y, krone } of baeume)
        ANTEIL.fuelle(F, K, [Array.from({ length: 24 }, (_, i) => [x + (krone / 2) * Math.cos((i * PI) / 12), y + (krone / 2) * Math.sin((i * PI) / 12)])]); // prettier-ignore
      const p = { p: round(100 * zaehle(F)) },
        n = baeume.filter(d => d.gemessen).length;
      L.push(
        zeile(T('Bäume'), [
          viele(baeume, hoch(baeume)),
          p.p > 0 && (baeume.length > 1 ? T('Ihre Kronen reichen über {p} % der Fläche.', p) : T('Seine Krone reicht über {p} % der Fläche.', p)), // prettier-ignore
          n > 0 && n < baeume.length && T('Vom Flugzeug aus gemessen: {n}.', { n }),
        ], sicher(baeume), { quelle: n && quelle }) // prettier-ignore
      );
    }
    if (straeucher.length) L.push(zeile(T('Sträucher'), viele(straeucher, hoch(straeucher)), sicher(straeucher), { quelle: straeucher.some(d => d.gemessen) && quelle })); // prettier-ignore
    if (hecken.length) {
      const h = hoch(hecken),
        m = lang(hecken);
      L.push(zeile(hecken.length > 1 ? T('Hecken zusammen') : T('Hecke'), h ? T('{m} m, bis {h} m hoch.', { m, h: hoehe(h) }) : T('{m} m.', { m }), sicher(hecken), { quelle: hecken.some(d => d.gemessen) && quelle })); // prettier-ignore
    }
    const zaun = lang(D('zaun')),
      mauer = lang(D('mauer'));
    if (zaun || mauer) L.push(zeile(T('Zäune und Mauern'), [zaun && T('Zaun: {m} m.', { m: zaun }), mauer && T('Mauer: {m} m.', { m: mauer })], 'gemessen')); // prettier-ignore
    return L;
  }

  // ---------------- climate ----------------
  function wetter({ paket, klima: k }) {
    const L = [];
    if (k) {
      const S = KLIMA.saetze(k),
        heiss = k.heiss >= 1 ? S.pop() : '',
        regen = S.pop(),
        [zone, ...frost] = S,
        art = k.geschaetzt ? 'geschaetzt' : 'gemessen',
        [q] = quellen(paket, /^Klima$/), // (the second is about the hours of sunshine)
        wie = { quelle: k.quelle ? rein(k.quelle) : q && rein(q.von).split(', ')[0] };
      L.push(zeile(T('Winter'), zone, art, wie), zeile(T('Frost'), frost, art, wie), zeile(T('Regen'), regen, art, wie)); // prettier-ignore
      if (heiss) L.push(zeile(T('Hitze'), heiss, art, wie));
    }
    // (how high it stands at noon on the longest and on the shortest day follows from the place alone)
    const b = abs(paket.ort.lat),
      a = round(90 - abs(b - 23.44)),
      w = 90 - b - 23.44;
    L.push(
      zeile(T('Sonne'), w > 3 ? T('Mittags steht sie im Sommer {a}° hoch, im Winter nur {b}°: Dann wirft ein 2 m hoher Zaun {l} m Schatten.', { a, b: round(w), l: r1(2 / tan((w * PI) / 180)) }) : T('Mittags steht sie im Sommer {a}° hoch, im Winter kommt sie kaum über den Horizont.', { a }), 'berechnet') // prettier-ignore
    );
    return L;
  }

  // ---------------- soil and water ----------------
  const GEWAESSER = { bach: () => T('Ein Bach'), graben: () => T('Ein Graben'), fluss: () => T('Ein Fluss'), teich: () => T('Ein Teich'), see: () => T('Ein See') }, // prettier-ignore
    UFER = 5; // metres: the strip along a water outside the villages (§ 38 WHG)
  // the waters on the property and next to it, of each kind the nearest: [{ art, d: metres beyond the border, drin: does it lie on it? } …]
  function gewaesser({ paket, G }) {
    const W = [];
    for (const d of [...(paket.bestand || []), ...((paket.umgebung || {}).wasser || [])]) {
      const R = d.linie || d.umriss;
      if (d.typ !== 'wasser' || !Object.hasOwn(GEWAESSER, d.art) || !R) continue;
      const n = R.length - (d.linie ? 1 : 0);
      let t = -Infinity;
      for (let i = 0; i < n; i++) {
        const p = R[i],
          q = R[(i + 1) % R.length],
          k = max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1])));
        for (let j = 0; j <= k; j++) t = max(t, GBFORM.abstand(G, p[0] + ((q[0] - p[0]) * j) / k, p[1] + ((q[1] - p[1]) * j) / k)); // prettier-ignore
      }
      const f = -t - (d.linie ? (d.breite || 0) / 2 : 0);
      if (f < 50) W.push({ art: d.art, d: f, drin: t > 1 });
    }
    return W.sort((a, b) => a.d - b.d).filter((w, i, L) => L.findIndex(v => v.art === w.art) === i);
  }
  function wasserwort({ art, d, drin }) {
    const was = GEWAESSER[art]();
    if (drin) return T('{was}, auf dem Grundstück.', { was });
    return d < 2 ? T('{was}, direkt an der Grenze.', { was }) : T('{was}, etwa {m} m neben dem Grundstück.', { was, m: round(d) }); // prettier-ignore
  }
  function erde(o) {
    const { paket, G, P, boden: b, haeuser, wasser: W } = o,
      L = [];
    if (b && BODEN.ART[b.art]) {
      const karte = b.quelle === 'Bodenkarte',
        art = karte ? 'amtlich' : !b.quelle || b.quelle === 'SoilGrids' ? 'geschaetzt' : 'gemessen',
        wie = { quelle: von(quellen(paket, /^Boden$/)) },
        { text, tun } = BODEN.ART[b.art];
      L.push(zeile(T('Bodenart'), [STANDORT.bodenart(b) + ':', text, tun, karte && T('Die Karte kennt nur die Gegend, nicht dein Beet.')], art, wie)); // prettier-ignore
      const nass = STANDORT.bodennass(b);
      if (nass) L.push(zeile(T('Nässe'), nass, art, wie));
    }
    if (paket.nass && Array.isArray(paket.nass.flaechen)) {
      const K = NASS.raster(paket.nass.flaechen),
        B = STARKREGEN.bilanz(K, G, haeuser.map(d => d.grundriss)), // prettier-ignore
        s = B.tief && seite(G, P, (x, y) => STARKREGEN.tiefe(K, x, y) > 0);
      L.push(
        zeile(T('Starkregen'), [
          STARKREGEN.satz(B),
          s && T('Das meiste davon liegt im {himmel}.', { himmel: s }),
          T('Gerechnet ist das für einen Regen, wie er einmal in 100 Jahren vorkommt.'),
          STARKREGEN.rat(B),
        ], 'amtlich', { quelle: von(quellen(paket, /Starkregen/)) }) // prettier-ignore
      );
    }
    L.push(
      ...gebiet(o, ['usg'], T('Hochwasser'), T('Nein, die amtliche Karte zeigt hier kein Überschwemmungsgebiet.'))
    );
    if (W.length) L.push(zeile(T('Gewässer'), W.slice(0, 2).map(wasserwort), 'gemessen'));
    return L;
  }

  // ---------------- what holds here ----------------
  // (on paper no picture shows which part it is)
  const anteil = (p, h) => (h ? T('Etwa {p} % deines Grundstücks gehören dazu, vor allem der {himmel}.', { p, himmel: h }) : T('Etwa {p} % deines Grundstücks gehören dazu.', { p })); // prettier-ignore
  function gebiet({ paket, land, G, P }, arten, was, nein) {
    const s = paket.schutz;
    if (!land || !s || !Array.isArray(s.gebiete)) return [];
    const da = s.gebiete.filter(g => g && arten.includes(g.art)),
      [z] = SCHUTZ.saetze({ ...s, gebiete: da }, land, { teil: (p, g) => anteil(p, seite(G, P, (x, y) => SCHUTZ.drin(g, x, y))) }); // prettier-ignore
    if (z) return [zeile(was, [z.satz + ':', z.rat], 'amtlich', { quelle: von(z.quellen), links: [weiter(z.wort, z.link)] })]; // prettier-ignore
    if (SCHUTZ.fehlt(land, s).some(a => arten[0] === a)) return [];
    const Q = quellen(paket, { usg: /Überschwemmung/, wsg: /Wasserschutz/ }[arten[0]] || /^(Landschaftss|S)chutzgebiete$/); // prettier-ignore
    return [zeile(was, nein, 'amtlich', { quelle: von(Q.length ? Q : quellen(paket, /^Schutzgebiete$/)) })];
  }
  const NATUR = ['nsg', 'np', 'br', 'nd', 'glb', 'lsg', 'ffh', 'spa'];
  function plaene({ paket, land, G, P }) {
    const b = paket.bplan,
      q = land && b && Array.isArray(b.plaene) && BPLAN.quelle(land, b.stand);
    if (!q) return [];
    const wie = { quelle: von([q]) },
      L = BPLAN.lies(b).slice(0, 4),
      gesagt = new Set();
    if (!L.length)
      return [zeile(T('Bebauungsplan'), T('Keiner in der Karte des Landes. Dann muss Neues meist in die Umgebung passen (§ 34 Baugesetzbuch), sicher weiß es das Bauamt.'), 'amtlich', wie)]; // prettier-ignore
    return L.map((p, i) => {
      const h = BPLAN.heisst(p),
        S = [p.anteil < 1 && anteil(round(p.anteil * 100), seite(G, P, (x, y) => ANTEIL.drin(p.flaechen, x, y))), !gesagt.has(h) && h].filter(Boolean); // prettier-ignore
      gesagt.add(h);
      return zeile(
        i ? [T('Zweiter Plan'), T('Dritter Plan'), T('Vierter Plan')][i - 1] : BPLAN.istPlan(p) ? T('Bebauungsplan') : T('Satzung'), // prettier-ignore
        [BPLAN.wort(p) + (S.length ? ':' : '.'), ...S],
        'amtlich',
        { ...wie, links: BPLAN.links(p).map(({ wort, link }) => weiter(wort, link)) }
      );
    });
  }
  // what one may build without a permit; a thing the tables do not know goes to the office
  const FREI = { schuppen: () => T('Gartenhaus'), zaun: () => T('Zaun'), becken: () => T('Pool'), aufschuettung: () => T('Erdarbeiten') }; // prettier-ignore
  const frei = land => Object.keys(FREI).map(id => [FREI[id](), RECHT.frei(land, id, {}).regel]);
  function gilt(o) {
    const { land, wasser: W } = o;
    if (!land) return [];
    return [
      ...plaene(o),
      ...gebiet(o, NATUR, T('Naturschutz'), T('Nein, die amtliche Karte zeigt hier kein Schutzgebiet.')),
      ...gebiet(o, ['wsg', 'hqs'], T('Wasserschutz'), T('Nein, die amtliche Karte zeigt hier kein Wasserschutzgebiet.')), // prettier-ignore
      ...frei(land).filter(([, r]) => r).map(([was, r]) => zeile(was, r.text, 'gesetz', { quelle: r.paragraf, links: [gesetz(r.link)] })), // prettier-ignore
      zeile(T('Hecken schneiden'), T('Vom 1. März bis 30. September nur in Form. Stark zurückschneiden oder roden darfst du Hecken und Sträucher nur im Winterhalbjahr. Schau vorher nach Nestern.'), 'gesetz', { quelle: '§ 39 Abs. 5 BNatSchG', links: [gesetz('https://www.gesetze-im-internet.de/bnatschg_2009/__39.html')] }), // prettier-ignore
      W.some(w => w.d <= UFER && /^(bach|fluss|see)$/.test(w.art)) &&
        zeile(T('Gewässerrand'), T('Außerorts gilt ein 5 m breiter Randstreifen: Dort bleiben heimische Gehölze stehen, und nichts lagert, was wegschwimmen kann (§ 38 WHG). Manche Länder regeln es anders, die Wasserbehörde weiß es.'), 'gesetz', { quelle: '§ 38 WHG', links: [gesetz('https://www.gesetze-im-internet.de/whg_2009/__38.html')] }), // prettier-ignore
    ].filter(Boolean);
  }

  // ---------------- how far from the border ----------------
  const GRUPPE = {
      hecke: ['hecke-bis-1m', 'hecke-bis-1-5m', 'hecke-bis-2m', 'hecke-ueber-2m'],
      strauch: ['strauch-uebrige', 'strauch-stark'],
      obst: ['obst-schwach', 'obst-stark'],
      baum: ['baum-uebrige', 'baum-stark', 'baum-sehr-stark'],
    },
    // (what every state's law has in that class)
    GROSS = {
      strauch: [m => T('Große wie Flieder und Forsythie: {m} m.', { m })],
      obst: [m => T('Hochstämme und stark wachsende: {m} m.', { m })],
      baum: [m => T('Stark wachsende wie die Birke: {m} m.', { m }), m => T('Sehr große wie Linde und Eiche: {m} m.', { m })], // prettier-ignore
    },
    NAME = {
      hecke: () => T('Hecke'),
      strauch: () => T('Sträucher'),
      obst: () => T('Obstbäume'),
      baum: () => T('Bäume'),
      'hecke strauch': () => T('Sträucher und Hecken'),
      'hecke strauch obst baum': () => T('Bäume, Sträucher, Hecken'),
    },
    // „§ 16 Abs. 1 Nr. 4 Buchst. a NRG“ → „§ 16 NRG“
    paragraf = s => s.replace(/(\d+\w*)(?:,? (?:Abs\.|Nr\.|Satz|Buchst\.|und|\d+\w?|[a-z])(?=[ ,]))+/, '$1');
  // a rule by the height, as steps: [[up to this height, metres] …, [null, metres, how it goes on: 'mehr' (what it is higher) | 'anteil' (a third of the height)]]; null: the height does not matter
  function stufen({ stufen: s, mehr, anteil }) {
    if (mehr) return [[mehr.ab, mehr.m], [null, mehr.m, 'mehr']]; // prettier-ignore
    if (anteil) return [[anteil.ab, 0], [null, 0, 'anteil']]; // prettier-ignore
    return s || null;
  }
  function hecken(A) {
    const alle = stufen(A[0]);
    if (alle) return alle;
    // here the tables have the heights only in their words: „Hecken über 1,2 m bis 2 m Höhe“
    const S = new Map();
    for (const r of A) {
      const h = r.text.match(/bis ([\d,]+) m/);
      S.set(h ? +h[1].replace(',', '.') : null, r.mehr ? [r.mehr.m, 'mehr'] : [r.abstand_m]);
    }
    return [...S].map(([h, m]) => [h, ...m]);
  }
  function stufensatz(S, text) {
    const ueblich = /Wuchshöhe/.test(text), // (it counts how high a plant gets, not how high it is)
      teile = /für jeden Teil/.test(text);
    return S.map(([h, m, wie], i) => {
      if (h !== null && i) return T('Bis {h} m: {m} m.', { h, m });
      if (h !== null) return m ? T('Bis {h} m Höhe: {m} m.', { h, m }) : ueblich ? T('Bis {h} m üblicher Wuchshöhe: kein Abstand.', { h }) : T('Bis {h} m Höhe: kein Abstand.', { h }); // prettier-ignore
      if (wie === 'mehr') return T('Darüber: {m} m und dazu, was sie höher als {h} m ist.', { m, h: S[i - 1][0] });
      if (wie) return teile ? T('Darüber: ein Drittel der Höhe, für jeden Teil der Pflanze.') : T('Darüber: ein Drittel der Höhe.'); // prettier-ignore
      return T('Darüber: {m} m.', { m });
    }).join(' ');
  }
  function pflanzen(land) {
    const R = RECHT.regeln(land).grenzabstand,
      gleich = (a, b) => JSON.stringify([stufen(a), stufen(a) ? 0 : a.abstand_m]) === JSON.stringify([stufen(b), stufen(b) ? 0 : b.abstand_m]); // prettier-ignore
    const Z = Object.entries(GRUPPE).map(([g, ids]) => {
      const A = ids.map(id => R.find(r => r.id === id)),
        [a, ...mehr] = A,
        S = g === 'hecke' ? hecken(A) : stufen(a),
        Q = ids.map(id => RECHT.abstand(land, id)),
        innen = A.map(r => r.text.match(/Innerortslage(?: gilt bis ([\d,]+) m Höhe kein Abstand)?/)).find(Boolean);
      const text = [
        S ? stufensatz(S, a.text) : T('{m} m.', { m: a.abstand_m }),
        ...(GROSS[g] || []).map((satz, i) => !gleich(mehr[i], A[i]) && satz(mehr[i].abstand_m)),
        innen && (innen[1] ? T('Innerorts bis {h} m Höhe: kein Abstand.', { h: innen[1] }) : T('Innerorts genügt oft weniger.')), // prettier-ignore
        // (Thuringia's doubt is about how the adviser rounds, not about the law)
        Q.some(q => q.unsicher && !/^Das Gesetz gibt eine Formel/.test(q.unsicher)) && T('Das ist noch nicht ganz am Gesetzestext geprüft.'), // prettier-ignore
      ];
      return { g, text: text.filter(Boolean).join(' '), quelle: paragraf(a.paragraf), link: Q[0].link };
    });
    // what is said in the same words is said once
    const nach = new Map();
    for (const z of Z) nach.set(z.text, [...(nach.get(z.text) || []), z]);
    const sag = (was, [z, ...L]) => zeile(was, z.text, 'gesetz', { quelle: [...new Set([z, ...L].map(q => q.quelle))].join(', '), links: [gesetz(z.link)] }); // prettier-ignore
    return [...nach.values()].flatMap(L => {
      const name = NAME[L.map(z => z.g).join(' ')];
      return name ? [sag(name(), L)] : L.map(z => sag(NAME[z.g](), [z]));
    });
  }
  // does something of that kind begin at the border?
  const daneben = ({ paket, G }, art) =>
    ((paket.umgebung || {}).flaechen || []).some(f => art.test(f.art) && f.umriss && G.some((p, i) => [0, 0.25, 0.5, 0.75].some(t => { const q = G[(i + 1) % G.length]; return GBFORM.abstand(f.umriss, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) > -4; }))); // prettier-ignore
  function abstaende(o) {
    const { land } = o;
    if (!land) return [];
    const ohne = RECHT.abstand(land, 'baum-stark').kein,
      F = Object.fromEntries(RECHT.fakten(land).map(f => [f.id, f])),
      b = RECHT.grenzbau(land),
      fakt = (was, f) => f && zeile(was, f.text, 'gesetz', { quelle: f.paragraf, links: [gesetz(f.link)] }),
      a = ohne && RECHT.abstand(land, 'baum-stark');
    const gesehen = new Set();
    return [
      ...(ohne ? [fakt(T('Pflanzen'), a)] : pflanzen(land)),
      daneben(o, /^(acker|wiese|obst|weinberg)$/) && fakt(T('Neben Feld und Wiese'), F.landwirtschaft),
      fakt(T('Außerdem'), F.rechnung),
      fakt(T('Ausnahmen'), F.ausnahmen),
      !ohne && zeile(T('So wird gemessen'), RECHT.hecke(land, 1).messung, 'gesetz'),
      fakt(T('Garage, Gartenhaus'), b.grenze),
      fakt(T('Andere Gebäude'), b.abstand),
      zeile(T('Wichtig'), T('Das ist ein Hinweis, keine Zusage: Es gilt das Gesetz, und Bebauungsplan oder Gemeinde können mehr verlangen.'), 'gesetz'), // prettier-ignore
    ]
      .filter(Boolean)
      .map(({ links, ...z }) => {
        const neu = (links || []).filter(l => !gesehen.has(l.link)); // (the same law four times over is no help)
        neu.forEach(l => gesehen.add(l.link));
        return { ...z, ...(neu.length && { links: neu }) };
      });
  }

  // ---------------- what no map knows ----------------
  function offen({ paket, land, boden: b }) {
    const frage = (was, text, links) => zeile(was, text, 'fragen', { links }),
      L = [];
    if (!b || !BODEN.ART[b.art]) L.push(frage(T('Bodenart'), T('Keine Karte kennt sie hier. Mit drei Handgriffen im 3D-Garten findest du heraus, was du hast.'))); // prettier-ignore
    if (land) {
      const s = paket.schutz && Array.isArray(paket.schutz.gebiete) ? paket.schutz : null,
        fehlt = s ? SCHUTZ.fehlt(land, s) : [];
      if (!paket.bplan || !BPLAN.quelle(land)) L.push(frage(T('Bebauungsplan'), T('Ob einer gilt und was er festlegt, sagt das Bauamt. Viele Gemeinden zeigen ihre Pläne auch im Internet.'))); // prettier-ignore
      if (!paket.nass) {
        const o = STARKREGEN.ohne(land);
        L.push(
          /^(BY|BW)$/.test(land)
            ? frage(T('Starkregen'), [o.satz, o.rat.replace(/:$/, '.')], [weiter(o.wort, o.link)])
            : frage(T('Starkregen'), T('Wo bei Starkregen Wasser steht, wissen die Gemeinde und die Nachbarn.'))
        );
      }
      const da = a => !!s && !fehlt.includes(a);
      if (!da('usg')) L.push(frage(T('Hochwasser'), T('Ob hier ein Überschwemmungsgebiet gilt, sagt die Wasserbehörde beim Landkreis oder bei der Stadt.'))); // prettier-ignore
      if (!s) L.push(frage(T('Naturschutz'), T('Ob hier ein Schutzgebiet liegt, sagt die Naturschutzbehörde beim Landkreis oder bei der Stadt.'))); // prettier-ignore
      else if (!da('lsg')) L.push(frage(T('Landschaftsschutz'), T('Ob hier Landschaftsschutz gilt, sagt die Naturschutzbehörde beim Landkreis oder bei der Stadt.'))); // prettier-ignore
      if (!da('wsg')) L.push(frage(T('Wasserschutz'), T('Ob hier ein Wasserschutzgebiet gilt, sagt die Wasserbehörde beim Landkreis oder bei der Stadt.'))); // prettier-ignore
      const bau = frei(land).filter(([, r]) => !r).map(([was]) => was); // prettier-ignore
      if (bau.length) L.push(frage(T('Genehmigung'), T('Ob du für {was} eine Genehmigung brauchst, sagt das Bauamt.', { was: reihe(bau) }))); // prettier-ignore
    } else L.push(frage(T('Regeln vor Ort'), T('Amtliche Karten und Gesetze kennt der Planer nur für Deutschland. Was du hier bauen und pflanzen darfst, sagt die Gemeinde.'))); // prettier-ignore
    L.push(
      frage(T('Leitungen im Boden'), T('Wo Strom, Gas, Wasser und Telefon liegen, wissen die Netzbetreiber. Frag sie, bevor du tief gräbst.'), land && [weiter(T('Kabel der Telekom'), 'https://trassenauskunftkabel.telekom.de/')]) // prettier-ignore
    );
    if (land)
      L.push(
        frage(T('Baumschutz'), T('Viele Gemeinden schützen Bäume ab einer bestimmten Dicke, auch im eigenen Garten. Frag bei der Gemeinde, bevor du einen fällst.'), [weiter('§ 29 BNatSchG', 'https://www.gesetze-im-internet.de/bnatschg_2009/__29.html')]), // prettier-ignore
        frage(T('Denkmalschutz'), T('Ob Haus, Garten oder ein Haus nebenan ein Denkmal ist, sagt die untere Denkmalschutzbehörde. Dann braucht auch der Garten oft eine Erlaubnis.')), // prettier-ignore
        frage(T('Altlasten'), T('Ob früher Gewerbe oder eine Müllkippe hier war, weiß die Bodenschutzbehörde beim Landkreis oder bei der Stadt.')), // prettier-ignore
        frage(T('Rechte anderer'), land === 'BY' ? T('Wege- und Leitungsrechte stehen im Grundbuch beim Amtsgericht.') : T('Wege- und Leitungsrechte stehen im Grundbuch beim Amtsgericht, Baulasten im Baulastenverzeichnis beim Bauamt.')), // prettier-ignore
        frage(T('Grenzsteine'), T('Findest du einen nicht, zeigt dir das Vermessungsamt die Grenze vor Ort. Das kostet Geld.')) // prettier-ignore
      );
    return L;
  }

  // ---------------- the sheet ----------------
  const landVon = ort => (LAND.NAME[ort.bundesland] ? ort.bundesland : ort.land && ort.land !== 'DE' ? '' : LAND.bei(ort.lon, ort.lat, 0.05)[0] || ''); // prettier-ignore
  function blatt(paket, { klima = null, boden = null } = {}) {
    const { ort, grenze: G } = paket || {};
    if (!ort || !Number.isFinite(ort.lat) || !Number.isFinite(ort.lon) || !Array.isArray(G) || G.length < 3) return [];
    const land = landVon(ort),
      o = { paket, land, G, klima, boden, P: punkte(G), haeuser: (paket.bestand || []).filter(d => d.typ === 'haus' && d.grundriss), wasser: gewaesser({ paket, G }) }, // prettier-ignore
      g = grund(o),
      Z = { grund: g.zeilen, bestand: bestand(o, g), wetter: wetter(o), boden: erde(o), gilt: gilt(o), abstand: abstaende(o), offen: offen(o) }, // prettier-ignore
      TITEL = { grund: T('Lage und Größe'), bestand: T('Was heute da ist'), wetter: T('Klima'), boden: T('Boden und Wasser'), gilt: T('Was hier gilt'), abstand: T('Abstand zur Grenze {wo}', { wo: RECHT.wo(land) }), offen: T('Was keine Karte weiß') }; // prettier-ignore
    return TEILE.map(id => ({ id, titel: TITEL[id], zeilen: Z[id] })).filter(t => t.zeilen.length);
  }
  return {
    TEILE,
    ART,
    blatt,
    land: landVon,
    gewaesser: paket => gewaesser({ paket, G: paket.grenze }),
    hang(p) {
      const P = punkte(p.grenze),
        h = p.gelaende && P.length > 3 ? hang(p, P) : null;
      return h && { ...h, himmel: HIMMEL[himmel(-h.x, -h.y)] };
    },
  };
})();
