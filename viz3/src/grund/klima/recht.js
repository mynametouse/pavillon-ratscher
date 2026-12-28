// ===================== planer: how near to the boundary, and what needs a permit (RECHT, pure) =====================
// Hints after the neighbour laws and building codes of the sixteen states, each with its paragraph and a link – never a promise. What is not in the tables is said to be
// open and sent to the building office; nothing is guessed. The tables: recht_pflanzen.js, recht_bauten.js; what is checked and what is open: docs/planer/klima.md
//   RECHT.hinweise('HE', { ding, abstand, hoehe, laenge, tiefe, flaeche, raum, feuer, aufenthalt, aussen }) → [{ art, text, paragraf, link, von }]     metres, m², m³; what is not given is not judged
//       ding: a plant's entry (its nachbarrecht and grown height), a category of regeln.json, or a kind: 'baum', 'obstbaum', 'strauch', 'hecke', 'schuppen', 'gewaechshaus', 'garage',
//             'pavillon', 'pergola' (without a roof), 'terrassendach', 'zaun', 'mauer', 'becken', 'aufschuettung', or a type of the planner's catalogue ('laube', 'sauna', 'stabmatte' …: RECHT.kind)
//       abstand: to the boundary, a plant from the middle of its stem, a building from its wall      feuer, aufenthalt: it has a stove, a room to live in      aussen: true outside the village
//       art: 'zu-nah', 'genehmigung' (needs a permit), 'regel', 'offen' (not known here), and last 'vorbehalt'.   [] for things nobody has rules for
//   RECHT.abstand('HE', 'baum-stark', { hoehe }) → { m, text, paragraf, link, von, unsicher, kein? } | null      kein: the state has no such law
//   RECHT.hecke('HE', 1.8) → { m, seite, doppelt, text, paragraf, messung, … }      seite: measured from the side of the hedge, not its middle; doppelt: twice as far beside farmland
//   RECHT.grenzbau('HE') → { min, faktor, wand, laenge?, gesamt, abstand: { text, paragraf … }, grenze: { … } }      nichtAnGrenze(land, { hoehe, laenge, raum, feuer, aufenthalt }) → '' or why not
//   RECHT.frei('HE', ding, { name, raum, flaeche, feuer, aufenthalt … }) → { regel: what is free without a permit | null, gruende: why this one is not }      RECHT.wo('HE') → „in Hessen“
//   RECHT.regeln('HE') → the state's rules in the form of regeln.json (gplan_schema.js), so that the garden's adviser works with them; null for an unknown state
//   RECHT.fakten('HE') → [{ id, text, paragraf, link, jahre? }] deadlines, farmland, exceptions      RECHT.LAENDER   RECHT.kind(typ)
import { T } from '../grund_text.js';
import { RECHTPFLANZEN as P } from './recht_pflanzen.js';
import { RECHTBAUTEN as B } from './recht_bauten.js';
export const RECHT = (() => {
  const zahl = Number.isFinite,
    r2 = v => Math.round(v * 100) / 100,
    LAENDER = Object.keys(P),
    in_ = L => (L.name === 'Saarland' ? T('im Saarland') : T('in {land}', { land: L.name })),
    gross = s => s[0].toUpperCase() + s.slice(1);
  // the categories of regeln.json, for states that have no such law or are not here yet
  const ALLE = 'baum-sehr-stark baum-stark baum-uebrige walnuss-saemling obst-stark obst-schwach strauch-stark strauch-uebrige brombeere beerenobst rebstock hecke-bis-1m hecke-bis-1-5m hecke-bis-2m hecke-ueber-2m krautig'.split(' '); // prettier-ignore
  const quelle = (L, q) => {
    const s = L.quellen[q] || Object.values(L.quellen)[0];
    return { link: s.url.replace(/^http:/, 'https:'), von: s.titel };
  };
  const satz = (L, e) => ({ text: T(e.t), paragraf: e.p, ...quelle(L, e.q) });

  // ---------------- plants ----------------
  function meter(g, hoehe) {
    if (!zahl(hoehe)) return g.m;
    if (g.anteil) return hoehe > g.anteil.ab ? r2(hoehe * g.anteil.faktor) : 0;
    if (g.mehr) return r2(g.mehr.m + Math.max(0, hoehe - g.mehr.ab));
    if (!g.stufen) return g.m;
    return g.stufen.find(([bis]) => bis === null || hoehe <= bis + 1e-9)[1];
  }
  function abstand(land, id, { hoehe } = {}) {
    const L = P[land];
    if (!L) return null;
    if (L.kein) return { m: 0, kein: true, unsicher: '', ...satz(L, L.kein) };
    const g = L.grenz[id];
    return g ? { m: meter(g, hoehe), unsicher: g.unsicher || '', ...satz(L, g) } : null;
  }
  // a kind of plant and its height → the category
  function kategorie(ding, h) {
    if (ding === 'hecke')
      return h <= 1 ? 'hecke-bis-1m' : h <= 1.5 ? 'hecke-bis-1-5m' : !(h > 2) ? 'hecke-bis-2m' : 'hecke-ueber-2m';
    if (ding === 'baum') return h > 15 ? 'baum-sehr-stark' : h <= 8 ? 'baum-uebrige' : 'baum-stark';
    if (ding === 'obstbaum') return h <= 4.5 ? 'obst-schwach' : 'obst-stark';
    if (ding === 'strauch') return h <= 2 ? 'strauch-uebrige' : 'strauch-stark';
    return ALLE.includes(ding) || ding === 'spalier-pergola' ? ding : null;
  }
  function hecke(land, h) {
    const L = P[land],
      a = abstand(land, kategorie('hecke', h), { hoehe: h });
    return a && { ...a, seite: !!L.heckeSeite, doppelt: !!L.doppelt, messung: T(L.messung) };
  }
  function vorbehalt(L) {
    return { art: 'vorbehalt', text: T('Das ist ein Hinweis, keine Zusage: Es gilt das Gesetz, und Bebauungsplan oder Gemeinde können mehr verlangen.'), paragraf: L.gesetz, ...quelle(L, L.kein && 'bgb910') }; // prettier-ignore
  }
  const PFLANZE = { baum: 'Baum', obstbaum: 'Obstbaum', strauch: 'Strauch', hecke: 'Hecke' };
  function pflanzen(L, land, id, name, d, hoehe) {
    const a = abstand(land, id, { hoehe }),
      w = { name, wo: in_(L), Wo: gross(in_(L)), m: a && a.m, d },
      dazu = a && a.unsicher ? ' ' + T('Das ist noch nicht ganz am Gesetzestext geprüft.') : '';
    if (!a) return [];
    if (a.kein) return [{ ...a, art: 'regel' }, vorbehalt(L)].map(auf);
    const H = [];
    if (!a.m)
      H.push({
        ...a,
        art: 'regel',
        text: T('{name}: Dafür ist {wo} kein Abstand zur Grenze vorgeschrieben.', w) + dazu,
      });
    else {
      const nah = zahl(d) && d < a.m - 0.005;
      H.push({
        ...a,
        art: nah ? 'zu-nah' : 'regel',
        text: (nah
          ? T('{name}: {Wo} sind mindestens {m} m bis zur Grenze vorgeschrieben, hier sind es {d} m.', w)
          : T('{name}: {Wo} sind mindestens {m} m bis zur Grenze vorgeschrieben.', w)) + dazu, // prettier-ignore
      });
      H.push({ ...a, art: 'regel', text: T(L.messung) });
    }
    H.push({ ...a, art: 'regel' });
    return [...H, vorbehalt(L)].map(auf);
  }
  const auf = ({ art, text, paragraf, link, von }) => ({ art, text, paragraf, link, von });

  // ---------------- buildings ----------------
  const DING = { schuppen: 'Gartenhaus', gewaechshaus: 'Gewächshaus', garage: 'Carport oder Garage', pavillon: 'Pavillon', pergola: 'Pergola', terrassendach: 'Terrassendach', zaun: 'Zaun', mauer: 'Mauer', becken: 'Pool', aufschuettung: 'Aufschüttung' }, // prettier-ignore
    REGEL = { pavillon: 'schuppen', gewaechshaus: 'schuppen', mauer: 'zaun' }, // where the law has no line of its own for it
    // too much of it: what one says
    MASS = {
      raum: '{name}: Ab {n} m³ umbautem Raum braucht es {wo} eine Genehmigung, hier sind es {ist} m³.',
      flaeche: '{name}: Ab {n} m² Grundfläche braucht es {wo} eine Genehmigung, hier sind es {ist} m².',
      tiefe: '{name}: Ab {n} m Tiefe braucht es {wo} eine Genehmigung, hier sind es {ist} m.',
      hoehe: '{name}: Ab {n} m Höhe braucht es {wo} eine Genehmigung, hier sind es {ist} m.',
    };
  const OHNE = { feuer: 'Mit Feuerstätte', aufenthalt: 'Mit Aufenthaltsraum' };
  const KIND = {
    schuppen:
      'laube laube-veranda pulthaus kubus blockhaus schaeferwagen jurte rundhaus teehaus sauna sauna-veranda fass-sauna werkschuppen holzlager gartenhaus',
    gewaechshaus: 'orangerie',
    garage: 'carport',
    pavillon: 'sitzpavillon',
    pergola: '',
    terrassendach: 'anbau-vordach anbau-veranda',
    zaun: 'sichtschutz maschendraht stabmatte jaegerzaun lattenzaun koppelzaun weidenzaun gartentor einfahrtstor zaun-frei',
    mauer: 'trockenmauer mauer-frei hangterrasse',
    becken: 'pool schwimmbecken teich teich-rund teich-lang teichfrei teich-frei',
    aufschuettung: 'huegel-frei',
    hecke: 'wildhecke hecke-frei',
  };
  const VON = {};
  for (const [k, s] of Object.entries(KIND)) for (const t of [k, ...s.split(' ').filter(Boolean)]) VON[t] = k;
  const kind = typ => VON[typ] || (PFLANZE[typ] ? typ : null);
  const bau = land => P[land] && { ...P[land], ...B[land], name: P[land].name };
  function grenzbau(land) {
    const L = bau(land);
    if (!L) return null;
    const { min, faktor } = L.abstandsflaeche,
      { wand, laenge, gesamt } = L.grenzbau;
    return { min, faktor, wand, laenge, gesamt, abstand: satz(L, L.abstandsflaeche), grenze: satz(L, L.grenzbau) };
  }
  // why a building may not stand at the boundary; '' when it may
  function nichtAnGrenze(land, o) {
    const g = bau(land).grenzbau,
      ohne = g.ohne || [],
      ueber = (v, max) => v > (max || Infinity) + 0.005;
    if (o.feuer && ohne.includes('feuer')) return T('Mit Feuerstätte');
    if (o.aufenthalt && ohne.includes('aufenthalt')) return T('Mit Aufenthaltsraum');
    if (ueber(o.hoehe, g.wand)) return T('Mit mehr als {n} m Wandhöhe', { n: g.wand });
    if (ueber(o.laenge, g.laenge)) return T('Mit mehr als {n} m Länge', { n: g.laenge });
    if (ueber(o.raum, g.raum)) return T('Mit mehr als {n} m³ umbautem Raum', { n: g.raum });
    if (ueber(o.laenge * o.hoehe, g.wandflaeche)) return T('Mit mehr als {n} m² Wand zur Grenze', { n: g.wandflaeche });
    return '';
  }
  // what the state lets one build without a permit, and why this one needs one: { regel | null, gruende: [] }
  function frei(land, ding, o = {}) {
    const L = bau(land),
      k = kind(ding) || ding,
      r = L[k] || L[REGEL[k]];
    if (!r) return { regel: null, gruende: [] };
    const w = { name: o.name || T(DING[k]), wo: in_(L) },
      hoch = k === 'zaun' || k === 'mauer' || k === 'aufschuettung', // the others' height is that of their wall
      s = satz(L, r),
      warum = (text, werte) => ({ ...s, art: 'genehmigung', text: T(text, { ...w, ...werte }) });
    return {
      regel: { ...s, text: s.text + (r.unsicher ? ' ' + T('Das ist noch nicht ganz am Gesetzestext geprüft.') : '') },
      gruende: [
        ...Object.entries(MASS)
          .filter(([m]) => zahl(r[m]) && o[m] > r[m] + 0.005 && (m !== 'hoehe' || hoch))
          .map(([m, text]) => warum(text, { n: r[m], ist: o[m] })),
        ...Object.entries(OHNE)
          .filter(([m]) => o[m] && (r.ohne || []).includes(m))
          .map(([, was]) => warum('{name}: {mit} braucht es {wo} eine Genehmigung.', { mit: T(was) })),
      ],
    };
  }
  function bauten(land, k, o) {
    const L = bau(land),
      name = T(DING[k]),
      w = { name, wo: in_(L), Wo: gross(in_(L)) },
      H = [];
    if (['schuppen', 'gewaechshaus', 'garage', 'pavillon', 'terrassendach'].includes(k)) {
      const f = L.abstandsflaeche,
        g = L.grenzbau,
        weit = r2(Math.max(f.min, zahl(o.hoehe) ? f.faktor * o.hoehe : 0));
      if (!zahl(o.abstand)) H.push({ art: 'regel', ...satz(L, f) });
      else if (o.abstand >= weit - 0.005)
        H.push({ ...satz(L, f), art: 'regel', text: T('{name}: Mit {d} m ist genug Abstand zur Grenze, {m} m sind {wo} nötig.', { ...w, d: o.abstand, m: weit }) }); // prettier-ignore
      else if (k === 'pavillon' || k === 'terrassendach')
        H.push({ ...satz(L, f), art: 'zu-nah', text: T('{name}: {Wo} sind mindestens {m} m bis zur Grenze nötig, hier sind es {d} m.', { ...w, d: o.abstand, m: weit }) }); // prettier-ignore
      else {
        const v = { ...w, d: o.abstand, m: weit },
          grund = nichtAnGrenze(land, o),
          darf = !grund;
        H.push({
          ...satz(L, g),
          art: darf ? 'regel' : 'zu-nah',
          text: darf
            ? T('{name}: Darf {wo} so nah an der Grenze stehen, solange die Wand niedrig und kurz bleibt.', v)
            : T('{name}: {grund} sind {wo} mindestens {m} m bis zur Grenze nötig, hier sind es {d} m.', {
                ...v,
                grund,
              }),
        });
        H.push({ art: 'regel', ...satz(L, g) });
      }
    }
    const { regel, gruende } = frei(land, k, o);
    H.push(...gruende, regel ? { ...regel, art: 'regel' } : { ...quelle(L), art: 'offen', paragraf: L.gesetz, text: T('{name}: Ob es {wo} eine Genehmigung braucht, ist hier noch nicht geprüft. Bitte beim Bauamt fragen.', w) }); // prettier-ignore
    if (o.aussen) H.push({ art: 'genehmigung', text: T('Außerhalb des Orts braucht fast jeder Bau eine Genehmigung: vorher beim Bauamt fragen.'), paragraf: '§ 35 BauGB', link: 'https://www.gesetze-im-internet.de/bbaug/__35.html', von: 'Baugesetzbuch' }); // prettier-ignore
    const R = { 'zu-nah': 0, genehmigung: 1, offen: 2, regel: 3 };
    return [...H.sort((a, b) => R[a.art] - R[b.art]), vorbehalt(L)].map(auf);
  }

  function hinweise(land, o = {}) {
    const L = P[land],
      p = o.ding && typeof o.ding === 'object' ? o.ding : null;
    if (!L) return [{ art: 'offen', text: T('Für Grenzabstände muss das Bundesland bekannt sein.'), paragraf: '', link: 'https://www.gesetze-im-internet.de/bgb/__910.html', von: 'BGB' }]; // prettier-ignore
    if (p) return pflanzen(L, land, p.nachbarrecht, p.name, o.abstand, zahl(o.hoehe) ? o.hoehe : Array.isArray(p.hoehe_m) ? p.hoehe_m[1] : undefined); // prettier-ignore
    const k = kind(o.ding) || o.ding;
    if (DING[k]) return bauten(land, k, o);
    const id = kategorie(k, o.hoehe);
    return id ? pflanzen(L, land, id, T(PFLANZE[k] || 'Pflanze'), o.abstand, o.hoehe) : [];
  }

  // ---------------- the state's rules for the garden's adviser ----------------
  function regeln(land) {
    const L = P[land];
    if (!L) return null;
    const erste = Object.keys(L.quellen)[0],
      ohne = L.kein,
      quellen = {};
    for (const [k, q] of Object.entries(L.quellen))
      quellen[k] = { titel: q.titel, url: q.url, herausgeber: q.herausgeber, abgerufen: q.stand };
    const f = Object.entries(L.fakten || {}).map(([id, e]) => ({
      id: 'grenzabstand-' + id,
      text: e.t + (e.p ? ` (${e.p})` : ''),
      quelle: e.q,
    }));
    return {
      version: 1,
      stand: L.stand,
      land,
      name: L.name,
      gesetz: L.gesetz,
      quellen,
      messung: L.messung,
      grenzabstand: ohne
        ? ALLE.map(id => ({ id, text: ohne.t, abstand_m: 0, paragraf: ohne.p, quelle: ohne.q || erste }))
        : Object.entries(L.grenz).map(([id, g]) => ({ id, text: g.t, abstand_m: g.m, paragraf: g.p, quelle: g.q, ...(g.stufen ? { stufen: g.stufen } : {}), ...(g.anteil ? { anteil: g.anteil } : {}), ...(g.mehr ? { mehr: g.mehr } : {}) })), // prettier-ignore
      fakten: f.length ? f : [{ id: 'grenzabstand-ohne', text: ohne.t, quelle: ohne.q || erste }],
    };
  }
  function fakten(land) {
    const L = P[land];
    return L
      ? Object.entries(L.fakten || {}).map(([id, e]) => ({ id, ...satz(L, e), ...(e.jahre ? { jahre: e.jahre } : {}) }))
      : [];
  }
  const wo = land => (P[land] ? in_(P[land]) : '');
  return { hinweise, abstand, hecke, grenzbau, nichtAnGrenze, frei, regeln, fakten, kind, wo, LAENDER };
})();
