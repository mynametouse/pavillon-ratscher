// ===================== planer: what stands beside the map on the sheet „Das Grundstück“ (LAGEWORTE, pure) =====================
// STECKBRIEF knows about 650 words on a property. On the one sheet that somebody takes along into the garden or gives to a gardener stands what is asked for there, each with what
// follows from it: what grows in the sun and what in the shade, whether a digger gets in, what the soil wants, how far from the border one plants, and whom to ask before.
//   LAGEWORTE.blatt(paket, { klima, boden, sonne, weg, plan, himmel, nass }) → {        klima, boden: STANDORT.klima(), .boden()        sonne: LAGESONNE.karte        weg: LAGEZUGANG.weg        plan: LAGEPLAN.aus
//       titel, heute, karte: { strasse, zur, eng }: words on the map,        sonne: { titel, wie, klassen: [{ id: 'sonne' | 'halb' | 'schatten', was, ab, m2, text }] } | null,
//       wetter, gelaende: { titel, zeilen: [{ was, text, teile: [„…“] }] },        abstand: { titel, zeilen, fuss, gesetz: „§ 6 Abs. 7 ThürBO“, stern } | null: no law known (in a colony of allotments what holds there),
//           (stern: what the lines with .stern have a star for, '' where none has)        legende: { titel, zeichen: [{ art: 'sonne' | 'tuer' | 'baum' | 'hoehe' | 'nass', was }] }: only what is on this map,
//       fragen: { titel, zeilen: [{ wer, was }], fertig },        zeichnen: { titel, zeichen: [{ art, was }] } }
//   LAGEWORTE.hinein(weg) → what gets into the garden with that width        LAGEWORTE.breite(weg) → the words at the narrowest place on the map, '' where nothing is narrow
//   LAGEWORTE.baum(d) → „Erle, 16 m“        LAGEWORTE.linie(d) → „Hecke, 1,5 m hoch“
import { GBBESTREIN } from '../../gbau/gb_bestand_rein.js';
import { KLEINGARTEN } from '../../gbau/gb_kleingarten.js';
import { FUNDEREIN } from '../baeume/funde_rein.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { KLIMA } from '../klima/klima.js';
import { RECHTBAUTEN } from '../klima/recht_bauten.js';
import { ANTEIL } from './anteil.js';
import { BPLAN } from './bplan.js';
import { NASS } from './nass.js';
import { SCHUTZ } from './schutz.js';
import { STARKREGEN } from './starkregen.js';
import { STECKBRIEF } from './steckbrief.js';
export const LAGEWORTE = (() => {
  const { abs, round } = Math,
    zahl = (v, n = 1) => v.toLocaleString(T.sprache === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: n }),
    // the first sentences of a line („u. a.“, „§ 6 Abs. 7“ end none)
    saetze = (t, n) => String(t || '').split(/(?<=[^.\s]{3}[.!?]|\d m[.]|[\d%²°“)][.!?]) (?=[\p{Lu}„\d])/u).slice(0, n).join(' '); // prettier-ignore

  // ---------------- the way in ----------------
  // how wide the machines are and where that is from: docs/planer/schoenheit.md, „Das Blatt ‚Das Grundstück‘“
  const FREI = 4; // metres: from there on nothing on the way is narrow
  function hinein(weg) {
    if (!weg) return T('Miss die engste Stelle zwischen Straße und Garten. Unter 80 cm passt nur die Schubkarre durch.'); // prettier-ignore
    if (!weg.m) return T('Ums Haus führt kein Weg: Erde, Steine und Pflanzen müssen durchs Haus oder über das Nachbargrundstück.'); // prettier-ignore
    if (weg.m >= FREI) return T('Platz für jede Maschine, eng ist höchstens das Tor.');
    const m = zahl(weg.m);
    if (weg.m < 0.8) return T('An der engsten Stelle etwa {m} m: Da passt nur die Schubkarre durch, gegraben wird von Hand.', { m }); // prettier-ignore
    if (weg.m < 1.1) return T('An der engsten Stelle etwa {m} m: Da passen die Schubkarre und der kleinste Bagger durch.', { m }); // prettier-ignore
    if (weg.m < 1.8) return T('An der engsten Stelle etwa {m} m: Da passt ein Minibagger durch.', { m });
    if (weg.m < 3) return T('An der engsten Stelle etwa {m} m: Da passen Minibagger und kleiner Radlader durch, ein Lastwagen nicht.', { m }); // prettier-ignore
    return T('An der engsten Stelle etwa {m} m: Da kommt auch ein Lastwagen durch.', { m });
  }
  const breite = weg => (weg && weg.m && weg.m < FREI ? T('{m} m breit', { m: zahl(weg.m) }) : '');

  // ---------------- what stands there ----------------
  function baum(d) {
    const A = GBBESTREIN.ARTEN[FUNDEREIN.baumart(d.art || '') || ''],
      egal = !d.art || /^(laubbaum|nadelbaum|baum)$/.test(d.art),
      name = d.name || (A && !egal ? T(A.name) : ''),
      h = d.hoehe ? T('{h} m', { h: zahl(round(d.hoehe)) }) : '';
    return [name, h].filter(Boolean).join(', ');
  }
  const LINIE = { hecke: () => T('Hecke'), mauer: () => T('Mauer'), zaun: () => T('Zaun') };
  const linie = d => (LINIE[d.typ] ? [LINIE[d.typ](), d.hoehe && T('{h} m hoch', { h: zahl(d.hoehe) })].filter(Boolean).join(', ') : ''); // prettier-ignore

  // ---------------- the sheet ----------------
  const KLASSE = {
    sonne: () => [T('Sonne'), T('ab 6 Stunden'), T('Gemüse, Obst, Rosen, Lavendel')],
    halb: () => [T('Halbschatten'), T('3 bis 6'), T('Hortensien, Johannisbeeren, Storchschnabel')],
    schatten: () => [T('Schatten'), T('unter 3'), T('Farne, Funkien, Elfenblumen')],
  };
  // whole square metres that add up to all there are
  function teile(L, alle) {
    const s = L.reduce((a, b) => a + b, 0) || 1,
      V = L.map(v => (v * alle) / s),
      N = V.map(Math.floor);
    V.map((v, i) => [v - N[i], i]).sort((a, b) => b[0] - a[0]).slice(0, alle - N.reduce((a, b) => a + b, 0)).forEach(([, i]) => N[i]++); // prettier-ignore
    return N;
  }
  function sonne(K, lat, frei) {
    if (!K) return null;
    const N = teile(Object.keys(KLASSE).map(id => K.m2[id]), frei); // prettier-ignore
    return {
      titel: T('Sonne und Schatten'),
      wie: lat < 0 ? T('Klarer Tag im November, je heller, desto länger.') : T('Klarer Tag im Mai, je heller, desto länger.'), // prettier-ignore
      klassen: Object.entries(KLASSE).map(([id, f], i) => ((w) => ({ id, was: w[0], ab: w[1], text: w[2], m2: T('{m2} m²', { m2: N[i] }) }))(f())), // prettier-ignore
    };
  }
  function wetter(k) {
    if (!k) return [];
    const mm = round(k.regen.reduce((a, b) => a + b, 0)),
      frost = [T('Meist vom {a} bis {b}.', { a: KLIMA.wort(k.frostfrei[1]), b: KLIMA.wort(k.frostfrei[0]) }), k.spaet && T('Tomaten erst nach dem {tag} hinaus.', { tag: KLIMA.wort(k.spaet) })]; // prettier-ignore
    return [
      [T('Frost'), ...(KLIMA.frei(k) >= KLIMA.NIE ? [T('Hier friert es fast nie.')] : frost)],
      [T('Winterhärtezone'), T('{zone}, bis etwa {grad} °C.', { zone: k.zone, grad: String(round(k.tmin)).replace('-', '−') })], // prettier-ignore
      [T('Regen'), mm < 620 ? T('{mm} mm im Jahr, das ist wenig.', { mm }) : mm > 950 ? T('{mm} mm im Jahr, das ist viel.', { mm }) : T('{mm} mm im Jahr.', { mm })], // prettier-ignore
    ];
  }
  function gefaelle(h) {
    if (!h) return [];
    const d = zahl(h.hoch),
      stufe = round(h.p * 0.8) * 5; // cm that a level place four metres deep takes
    if (h.hoch < 0.05) return [T('Eben.')];
    if (h.hoch < 0.4 || (h.klar && h.p < 1)) return [T('Fast eben, nur {d} m Unterschied.', { d })];
    if (!h.klar) return [T('Uneben, bis zu {d} m Unterschied.', { d })];
    return [
      T('Etwa {p} % nach {himmel}, insgesamt {d} m.', { himmel: h.himmel, p: round(h.p), d }),
      stufe >= 25 && T('Ein 4 m tiefer Sitzplatz braucht eine {hoch} hohe Mauer oder Böschung.', { hoch: stufe < 100 ? T('{cm} cm', { cm: stufe }) : T('{m} m', { m: zahl(stufe / 100) }) }), // prettier-ignore
    ];
  }
  // where a heavy rain gathers: the striped places on the map
  function regen(paket) {
    const F = ANTEIL.lies((paket.nass || {}).flaechen);
    if (!F) return [];
    const haeuser = (paket.bestand || []).filter(d => d.typ === 'haus').map(d => d.grundriss),
      B = STARKREGEN.bilanz(NASS.raster(paket.nass.flaechen), paket.grenze, haeuser);
    if (!B.tief) return [T('Bei Starkregen steht nirgends mehr als 10 cm Wasser.')];
    return [
      T('Bei Starkregen stehen {f} m² unter Wasser (blau gestreift), an der tiefsten Stelle {t}.', { f: round(B.nass), t: STARKREGEN.spanne(B.tief) }), // prettier-ignore
      // (nobody needs that advice who has one)
      B.anteil < 0.7 && !STECKBRIEF.gewaesser(paket).some(w => w.drin && /^(teich|see)$/.test(w.art)) && T('Dorthin passt ein Teich oder eine Mulde.'), // prettier-ignore
    ];
  }
  // a low building at the border, in one sentence where the state's law has no more to it than that
  function anGrenze(land, sonst) {
    const L = RECHTBAUTEN[land],
      g = L && L.grenzbau;
    if (!g || !g.laenge || g.raum || g.wandflaeche || g.unsicher || !(g.ohne || []).includes('feuer')) return sonst;
    return T('An der Grenze nur ohne Wohnraum und Ofen, die Wand bis {wand} m hoch und {laenge} m lang. Sonst mindestens {min} m Abstand.', { wand: g.wand, laenge: g.laenge, min: L.abstandsflaeche.min }); // prettier-ignore
  }
  // „§ 45 ThürNRG“, „§ 44 ThürNRG“, „§ 6 Abs. 7 ThürBO“ → „§§ 44, 45 ThürNRG, § 6 Abs. 7 ThürBO“
  function stellen(L) {
    const M = new Map();
    for (const q of new Set(L.filter(q => /\d/.test(q || '')))) {
      const [, n, gesetz] = /^§ (\d+\w*) (?!Abs)(.+)$/.exec(q) || [0, '', q];
      M.set(gesetz, [...(M.get(gesetz) || []), n].filter(Boolean));
    }
    return [...M].map(([g, N]) => (N.length ? `${N.length > 1 ? '§§' : '§'} ${N.sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).join(', ')} ${g}` : g)).join(', '); // prettier-ignore
  }
  // (teile: the same words piece by piece, as another language takes them)
  const reihen = L => L.map(([was, ...t]) => ({ was, teile: t.filter(Boolean) })).filter(z => z.teile.length).map(z => ({ ...z, text: z.teile.join(' ') })); // prettier-ignore
  // in a colony of allotments the distances of the state do not hold, but one law of its own and what the club has written down (docs/features/kleingarten.md)
  function schreber(paket) {
    const m2 = P => abs(GRUND.inhalt(P)),
      steht = round((paket.bestand || []).reduce((s, d) => s + (d.typ === 'haus' ? m2(d.grundriss) : 0), 0));
    return {
      titel: T('Im Schrebergarten'),
      zeilen: reihen([
        [T('Laube'), T('Eine, bis 24 m² mit überdachtem Sitzplatz, nicht zum Wohnen.'), steht && T('Heute stehen hier {m2} m².', { m2: steht })], // prettier-ignore
        [T('Obst und Gemüse'), T('Etwa ein Drittel der Fläche, hier {m2} m².', { m2: round(m2(paket.grenze) / 3) })],
        [T('Hecken, Bäume, Abstände'), T('Was erlaubt ist, steht in der Gartenordnung des Vereins.')],
      ]),
      ...hinweis('§ 3 BKleingG, BGH III ZR 281/03'),
    };
  }
  // what the signs on the map mean, of those that are on it
  function legende(plan, himmel, nass) {
    const P = plan || { baeume: [], tueren: [], hoehen: [] },
      B = P.baeume.filter(q => q.eigen && !q.busch);
    return {
      titel: T('Auf der Karte'),
      zeichen: [
        ['sonne', (himmel || []).length && T('Auf- und Untergang')],
        ['tuer', P.tueren.length && T('Tür')],
        ['baum', B.length && (B.some(q => q.h) ? T('Baum mit Höhe') : T('Baum'))],
        ['hoehe', P.hoehen.some(q => q.P.length > 1) && (P.ueberNN ? T('Höhe über dem Meer') : T('Höhe des Geländes'))], // prettier-ignore
        ['nass', (nass || []).length && T('Wasser bei Starkregen')],
      ].flatMap(([art, was]) => (was ? [{ art, was }] : [])),
    };
  }
  // what the rules say of themselves where nobody has read the law itself yet: on the sheet once, its lines have a star
  const mitStern = ({ was, text }) => {
    const satz = T('Das ist noch nicht ganz am Gesetzestext geprüft.'),
      rein = text.replace(satz, '').replace(/ {2,}/g, ' ').trim();
    return rein === text ? { was, text } : { was, text: rein, stern: true };
  };
  // (the law stands by itself: it is looked up under this name in every language)
  const hinweis = gesetz => ({ fuss: T('Ein Hinweis, keine Zusage.'), gesetz: gesetz.replace(/(§|Abs\.|Art\.|Nr\.) (?=\d)/g, '$1\u00a0') }); // prettier-ignore
  function blatt(
    paket,
    { klima = null, boden = null, sonne: K = null, weg = null, plan = null, himmel = null, nass = null } = {}
  ) {
    const B = STECKBRIEF.blatt(paket, { klima, boden }),
      land = STECKBRIEF.land(paket.ort),
      teil = id => B.find(t => t.id === id) || { titel: '', zeilen: [] },
      // the text of a line, or only the first n sentences of it
      sagt = (id, was, n = 99) => ((z) => (z ? saetze(z.text, n) : ''))(teil(id).zeilen.find(z => z.was === was)), // prettier-ignore
      kolonie = KLEINGARTEN.gilt(paket.kleingarten),
      baeume = (paket.bestand || []).filter(d => d.typ === 'baum'),
      hecken = (paket.bestand || []).some(d => d.typ === 'hecke' || d.typ === 'strauch'),
      bebaut = teil('grund').zeilen.find(z => z.was === T('Bebaut')) || { text: '', frei: 0 },
      // (what is left between the houses; on a pond nothing is planted)
      frei = round(bebaut.frei - (paket.bestand || []).reduce((s, d) => s + (d.typ === 'wasser' && d.umriss ? abs(GRUND.inhalt(d.umriss)) : 0), 0)); // prettier-ignore
    const A = teil('abstand'),
      GARAGE = T('Garage, Gartenhaus'),
      dabei = A.zeilen.filter(z => [T('Pflanzen'), T('Bäume, Sträucher, Hecken'), T('Sträucher und Hecken'), T('Hecke'), T('Sträucher'), T('Obstbäume'), T('Bäume'), GARAGE].includes(z.was)), // prettier-ignore
      regeln = dabei.map(({ was, text }) => mitStern({ was, text: was === GARAGE ? anGrenze(land, text) : text }));
    return {
      titel: T('Das Grundstück'),
      heute: T('Wie es heute ist'),
      karte: { strasse: T('Straße'), zur: T('zur Straße'), eng: breite(weg) },
      sonne: sonne(K, paket.ort.lat, frei),
      wetter: { titel: T('Wetter'), zeilen: reihen(wetter(klima)) },
      gelaende: {
        titel: T('Gelände und Boden'),
        zeilen: reihen([
          // (the second sentence there: how much of it is left for the garden)
          [T('Größe'), T('{m2} m².', { m2: round(abs(GRUND.inhalt(paket.grenze))) }), bebaut.text.slice(saetze(bebaut.text, 1).length).trim()], // prettier-ignore
          [T('Gefälle'), ...gefaelle(STECKBRIEF.hang(paket))],
          [T('Zugang'), hinein(weg)],
          [T('Bodenart'), sagt('boden', T('Bodenart')) || sagt('offen', T('Bodenart'))],
          [T('Wasser'), sagt('boden', T('Gewässer')), sagt('boden', T('Nässe')), ...regen(paket)],
          [
            T('Bäume'),
            sagt('bestand', T('Bäume'), 1).replace(/^1\.$/, ''), // (one whose height nobody knows)
            baeume.length > 1 && T('Unter den Kronen nicht graben, auffüllen oder fahren.'),
            baeume.length === 1 && T('Unter der Krone nicht graben, auffüllen oder fahren.'),
          ],
          [T('Hecken, Sträucher'), hecken && sagt('gilt', T('Hecken schneiden')) && T('Roden nur von Oktober bis Februar.')], // prettier-ignore
        ]),
      },
      abstand: kolonie
        ? schreber(paket)
        : dabei.length
          ? {
              titel: A.titel,
              zeilen: regeln,
              stern: regeln.some(z => z.stern) ? T('Noch nicht ganz am Gesetzestext geprüft.') : '',
              ...hinweis(stellen(dabei.map(z => z.quelle))),
            }
          : null,
      fragen: fragen(paket, B, { baeume: baeume.length, kolonie }),
      legende: legende(plan, himmel, nass),
      zeichnen: {
        titel: T('Selbst eintragen'),
        zeichen: [
          ['W', T('Wasser')],
          ['S', T('Strom')],
          ['R', T('Regenrohr')],
          ['D', T('Schachtdeckel')],
          ['F', T('Nachbarfenster')],
          ['linie', T('Leitung')],
          ['tor', T('Torbreite')],
        ].map(([art, was]) => ({ art, was })),
      },
    };
  }

  // ---------------- whom one asks before ----------------
  // by the office, for one goes there once. What a map has answered already is not asked for again: a plan or an area that holds stands there with its name
  function fragen(paket, B, { baeume, kolonie }) {
    const offen = (B.find(t => t.id === 'offen') || { zeilen: [] }).zeilen,
      fragt = was => offen.some(z => z.was === was),
      nachbarn = { wer: T('Nachbarn'), was: T('Hecke, Zaun, Zufahrt') },
      netz = { wer: T('Netzbetreiber'), was: T('Leitungen im Boden') },
      titel = T('Vorher fragen');
    // (what lies in the ground there belongs to the club)
    if (kolonie) return { titel, zeilen: [{ wer: T('Verein'), was: T('Gartenordnung für Laube, Bäume, Hecken und Abstände, Leitungen im Boden') }, { wer: T('Landkreis oder Stadt'), was: T('Altlasten') }, { ...nachbarn, was: T('Hecke, Zaun') }], fertig: '' }; // prettier-ignore
    if (fragt(T('Regeln vor Ort'))) return { titel, zeilen: [{ wer: T('Gemeinde'), was: T('Was du bauen und pflanzen darfst, geschützte Bäume, Abstände zur Grenze') }, netz, nachbarn], fertig: '' }; // prettier-ignore
    const gilt = B.flatMap(t => (/^(gilt|boden)$/.test(t.id) ? t.zeilen : [])),
      weiss = was => gilt.some(z => z.was === was), // (a map has answered)
      S = SCHUTZ.lies(paket.schutz),
      name = g => [SCHUTZ.ist(g), g.name && T('„{name}“', { name: g.name })].filter(Boolean).join(' '),
      flut = S.filter(g => g.art === 'usg').map(name),
      natur = S.filter(g => !SCHUTZ.WASSER.has(g.art)).map(name),
      nass = S.filter(g => SCHUTZ.WASSER.has(g.art) && g.art !== 'usg').map(name),
      plaene = BPLAN.vorn(paket.bplan).slice(0, 2).map(BPLAN.titel),
      eins = L => [...new Set(L.filter(Boolean))].join(', '),
      amt = (L, was, frei) => (L.length ? L : weiss(frei) ? [] : [was]),
      nein = [
        !flut.length && weiss(T('Hochwasser')) && T('kein Überschwemmungsgebiet'),
        !natur.length && weiss(T('Naturschutz')) && T('kein Schutzgebiet der Natur'),
        !nass.length && weiss(T('Wasserschutz')) && T('kein Wasserschutzgebiet'),
      ].filter(Boolean);
    return {
      titel,
      zeilen: [
        // (Bavaria keeps no list of encumbrances)
        { wer: T('Bauamt'), was: eins([...(plaene.length ? plaene : [T('Bebauungsplan')]), STECKBRIEF.land(paket.ort) !== 'BY' && T('Baulasten'), T('Denkmalschutz')]) }, // prettier-ignore
        { wer: T('Gemeinde'), was: eins([T('Regeln für Zaun und Vorgarten'), baeume && T('geschützte Bäume'), fragt(T('Starkregen')) && T('Starkregen')]) }, // prettier-ignore
        { wer: T('Landkreis oder Stadt'), was: eins([...amt(flut, T('Überschwemmungsgebiet'), T('Hochwasser')), ...amt(natur, T('Naturschutz'), T('Naturschutz')), ...amt(nass, T('Wasserschutz'), T('Wasserschutz')), T('Altlasten')]) }, // prettier-ignore
        netz,
        { wer: T('Grundbuch, Vermessungsamt'), was: T('Wegerechte, Grenzsteine') },
        nachbarn,
      ],
      fertig: nein.length ? T('Schon in amtlichen Karten nachgesehen: {was}.', { was: nein.join(', ') }) : '',
    };
  }
  return { blatt, hinein, breite, baum, linie };
})();
