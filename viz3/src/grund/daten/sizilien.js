// ===================== planer: the open maps of Sicily around a place (SIZILIEN, pure) =====================
// The Region keeps them on one server that answers every page, CC BY 4.0 (docs/planer/karte.md, „Sizilien“): the land register with the outline of every building, renewed every few months, and the
// technical map 1 : 10,000 (Carta Tecnica Regionale, drawn from aerial photos until 2013), which knows how high the eaves are, and walls, fences, single trees, groves and basins as well.
//   await SIZILIEN.hole({ ort: { lat, lon } }, { netz: NETZ.mach(…), radius = 120, meldung(text, share 0 … 1), stand }) → { haeuser: [haus …], dinge: [mauer | zaun | hecke | baum | wasser |
//       flaeche …], quellen: [{ was, von, lizenz, stand, link }], hinweise, unbekannt }      metres around ort; houses whole, the rest cut to the square of radius + 10 m
//       A house of it has z, the height of its eaves above the sea, when the map knows it: it becomes one of the packet by
//   SIZILIEN.haus(haus, { boden(x, y): metres above the origin, meer: the origin above the sea | null }) → traufe, first, dach, az, as houses are built there. What is guessed says so
//   SIZILIEN.lies(answer of the register, answer of the map, ort, radius) → the same as hole, without a net
// Pitfalls: in an old town the register parts a block into its houses, the map draws it as one: the heights go by the nearest corner of the map. The points for olives, vines and oranges fill their
// groves like a pattern and stand for no single tree. „Tetto“ is nowhere: whether a roof has tiles or is a terrace is drawn by lot, by the height of the place above the sea.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { BAULOOK } from '../bau/bau_look.js';
import { MISCH } from './misch.js';
import { PASSEND } from './passend.js';
export const SIZILIEN = (() => {
  const SERVER = 'https://map.sitr.regione.sicilia.it/gis/rest/services/',
    KATASTER = SERVER + 'catasto/cartografia_catastale/MapServer/7/query', // the buildings
    KARTE = SERVER + 'ctr_10000/ctr_2013_dbtrs/MapServer/identify',
    LAGEN = [35, 24, 6, 26, 27, 37], // buildings, walls and fences, signs of plants, areas of plants, groves of oranges and lemons, basins
    LINK = 'https://www.sitr.regione.sicilia.it/geoportale/it/Home/Terms',
    { drin, laenge, mitte } = GBFORM,
    { inhalt, r2 } = GRUND;

  // ---------------- its words and ours ----------------
  const BAU = { B001: '', B002: 'halle', B003: 'kirche', B004: '', B006: 'schuppen', B007: 'ueberdachung', B008: 'ueberdachung', B009: 'technik', B010: 'gewaechshaus', B011: 'stall', B021: 'silo' }, // prettier-ignore
    // typ, art, height (m). E006 is the foot of the wall whose top is E005
    WAND = {
      E001: ['hecke', undefined, 1.7],
      E002: ['zaun', 'draht', 1.2],
      E003: ['mauer', 'stein', 1.6],
      E004: ['mauer', 'trocken', 1],
      E005: ['mauer', 'stuetzmauer', 1.2],
      E006: null,
      E007: ['mauer', 'stein', 4],
    },
    // kind, crown, height; null: a sign that fills an area
    BAUM = { G003: ['', 5, 5.5], G016: null, G017: null, G018: null, G019: null, G020: null, G021: ['tanne', 5, 12], G022: ['pinie', 8, 10], G023: ['zypresse', 1.8, 11], G024: ['eiche', 9, 11], G025: ['buche', 9, 14], G026: ['esskastanie', 8, 10], G028: ['pappel', 5, 15], G029: ['korkeiche', 7, 8], G030: null, G031: ['eukalyptus', 8, 16], G033: null }, // prettier-ignore
    FLAECHE = { G004: 'park', G005: 'garten', G006: 'wein', G007: 'obst', G008: 'obst', G009: 'gehoelz', G015: 'schilf', G032: null, G034: 'obst' }, // prettier-ignore
    WASSER = { C009: null, C010: 'becken', C011: 'becken' };

  // ---------------- asking ----------------
  // (the system both maps are kept in: nothing is bent on the way)
  function kastenVon(ort, r) {
    const E = [[-r, -r], [r, -r], [r, r], [-r, r]].map(p => GRUNDGEO.utm(...GRUNDGEO.grad(ort, ...p), 33)); // prettier-ignore
    return [0, 1].map(k => Math.min(...E.map(p => p[k]))).concat([0, 1].map(k => Math.max(...E.map(p => p[k])))).map(v => v.toFixed(1)).join(','); // prettier-ignore
  }
  const text = o => Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); // prettier-ignore
  const fragen = (ort, r) => {
    const k = kastenVon(ort, r);
    return [
      `${KATASTER}?${text({ where: '1=1', geometry: k, geometryType: 'esriGeometryEnvelope', inSR: 25833, outSR: 25833, spatialRel: 'esriSpatialRelIntersects', outFields: 'OBJECTID', returnGeometry: true, geometryPrecision: 2, f: 'json' })}`, // prettier-ignore
      `${KARTE}?${text({ geometry: k, geometryType: 'esriGeometryEnvelope', sr: 25833, layers: 'all:' + LAGEN.join(), tolerance: 0, mapExtent: k, imageDisplay: '600,600,96', returnGeometry: true, returnZ: true, geometryPrecision: 2, f: 'json' })}`, // prettier-ignore
    ];
  };

  // ---------------- reading ----------------
  // rings as the server writes them: outlines clockwise, holes the other way, all in one list → [{ umriss, loecher? }], [x, y, z?] in metres
  function flaechen(ringe, meter) {
    const R = (ringe || []).map(r => r.map(meter).filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1])).map(r => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r)).filter(r => r.length > 2), // prettier-ignore
      aussen = R.filter(r => inhalt(r) < 0).map(r => ({ umriss: r.slice().reverse() }));
    for (const l of R.filter(r => inhalt(r) > 0)) {
      const a = aussen.filter(q => drin(q.umriss, l[0][0], l[0][1])).sort((p, q) => inhalt(p.umriss) - inhalt(q.umriss))[0]; // prettier-ignore
      // (drawn the wrong way round, and in nothing: an outline)
      if (a) (a.loecher = a.loecher || []).push(l);
      else if (!aussen.length || R.length === 1) aussen.push({ umriss: l });
    }
    return aussen;
  }
  const flach = P => P.map(p => [p[0], p[1]]),
    mittel = L => L.sort((a, b) => a - b)[L.length >> 1];

  function lies(register, karte, ort, radius = 120) {
    const R = radius + 10,
      quadrat = [[-R, -R], [R, -R], [R, R], [-R, R]], // prettier-ignore
      innen = (x, y) => R - Math.max(Math.abs(x), Math.abs(y)),
      meter = p => {
        const q = GRUNDGEO.meter(ort, ...GRUNDGEO.utmGrad(p[0], p[1], 33)).map(r2);
        return Number.isFinite(p[2]) ? [...q, p[2]] : q;
      },
      E = ((karte && karte.results) || []).map(q => ({ lage: q.layerId, code: String((q.attributes || {}).CODICE || ''), g: q.geometry || {}, a: q.attributes || {} })), // prettier-ignore
      dinge = [],
      unbekannt = {},
      nimm = (tafel, code) => {
        if (!(code in tafel)) unbekannt[code] = (unbekannt[code] || 0) + 1;
        return tafel[code];
      },
      dazu = (sicher, d) => {
        for (const k in d) if (d[k] === undefined) delete d[k];
        dinge.push({ ...d, quelle: 'ctr', sicher });
      };

    // ---------------- houses ----------------
    const hier = u => innen(...mitte(u)) >= 0,
      bauten = E.filter(q => q.lage === 35).flatMap(q => flaechen(q.g.rings, meter).map(f => ({ ...f, funktion: nimm(BAU, q.code) }))), // prettier-ignore
      ecken = bauten.flatMap(b => b.umriss.filter(p => p[2] > 0)),
      haeuser = [];
    for (const f of (register && register.features) || [])
      for (const { umriss, loecher } of flaechen((f.geometry || {}).rings, meter)) {
        const a = inhalt(umriss);
        // (a strip, a step: the register draws them too)
        if (a < 5 || !hier(umriss) || (4 * Math.PI * a) / laenge(umriss, true) ** 2 < 0.08) continue;
        const m = mitte(umriss),
          dort = bauten.find(b => drin(b.umriss, m[0], m[1])),
          nah = ecken.filter(p => Math.abs(GBFORM.abstand(umriss, p[0], p[1])) < 1.5 || drin(umriss, p[0], p[1])).map(p => p[2]), // prettier-ignore
          z = nah.length > 1 ? mittel(nah) : dort ? mittel(dort.umriss.map(p => p[2]).filter(v => v > 0)) : undefined;
        haeuser.push({ typ: 'haus', grundriss: flach(umriss), ...(loecher && { loecher: loecher.map(flach) }), ...(dort && dort.funktion && { funktion: dort.funktion }), ...(z > 0 && { z }), quelle: 'catasto', sicher: 0.9 }); // prettier-ignore
      }
    for (const { umriss, loecher, funktion } of bauten) {
      if (!hier(umriss) || inhalt(umriss) < 4) continue;
      const z = mittel(umriss.map(p => p[2]).filter(v => v > 0));
      haeuser.push({ typ: 'haus', grundriss: flach(umriss), ...(loecher && { loecher: loecher.map(flach) }), ...(funktion && { funktion }), ...(z > 0 && { z }), quelle: 'ctr', sicher: 0.8 }); // prettier-ignore
    }

    // ---------------- walls, trees, groves, basins ----------------
    const rund = L => L.map(p => p.map(r2)).filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1]),
      linien = L => (L.length > 1 ? MISCH.teile(flach(L), innen).filter(t => t.innen).map(t => rund(t.linie)).filter(l => l.length > 1 && laenge(l) > 0.5) : []), // prettier-ignore
      stuecke = ringe => flaechen(ringe, meter).flatMap(f => MISCH.schnitt({ umriss: flach(f.umriss), ...(f.loecher && { loecher: f.loecher.map(flach) }) }, quadrat)).filter(s => inhalt(s.umriss) > 1).map(s => ({ umriss: rund(s.umriss), ...(s.loecher && { loecher: s.loecher.map(rund) }) })); // prettier-ignore
    for (const { lage, code, g, a } of E) {
      if (lage === 24) {
        const w = nimm(WAND, code);
        if (!w) continue;
        const [typ, art, hoehe] = w;
        for (const P of g.paths || []) for (const linie of linien(P.map(meter))) dazu(0.8, { typ, art, linie, hoehe, hoeheGeschaetzt: true, ...(typ === 'hecke' ? { breite: 1, breiteGeschaetzt: true } : typ === 'mauer' ? { breite: art === 'trocken' ? 0.6 : 0.35, breiteGeschaetzt: true } : {}) }); // prettier-ignore
      } else if (lage === 6) {
        const b = nimm(BAUM, code);
        if (!b || !Number.isFinite(g.x)) continue;
        const [x, y] = meter([g.x, g.y]);
        if (innen(x, y) >= 0) dazu(0.7, { typ: 'baum', x, y, krone: b[1], hoehe: b[2], art: b[0] || undefined, geschaetzt: true }); // prettier-ignore
      } else if (lage === 26 || lage === 27) {
        const art = nimm(FLAECHE, code);
        if (!art) continue;
        // (coppice is a wood, what grows by itself on dry ground – macchia – a thicket)
        const wald = /CEDUO|BOSCO|FUSTAIA|PIN|QUERC|CASTAGN|FAGG/i.test(a.DENOMESSNZ || '');
        for (const s of stuecke(g.rings)) dazu(0.75, { typ: 'flaeche', art: art === 'gehoelz' && wald ? 'wald' : art, ...s, ...(art === 'gehoelz' && { holz: /PIN|ABET|CIPRES/i.test(a.DENOMESSNZ || '') ? 'nadel' : 'laub' }) }); // prettier-ignore
      } else if (lage === 37) {
        const art = nimm(WASSER, code);
        if (art) for (const s of stuecke(g.rings)) dazu(0.8, { typ: 'wasser', art, ...s });
      }
    }
    return { haeuser, dinge, unbekannt };
  }

  // ---------------- a house of the packet ----------------
  const STEIL = Math.tan((18 * Math.PI) / 180), // tiles lie there as flat as the rain allows
    TERRASSE = nn => Math.min(0.55, Math.max(0.12, 0.55 - 0.0009 * (nn || 0))); // the share of flat roofs: every second one at the sea, one in eight in the mountains
  function haus({ z, hoehe, dachhoehe, quer, ...h }, { boden = () => 0, meer = null } = {}) {
    const P = h.grundriss,
      a = Math.abs(inhalt(P)),
      K = PASSEND.kasten(P),
      lang = a / Math.max(0.5, K.breite),
      wuerfel = BAULOOK.zufall(BAULOOK.saat(h)),
      [w1, w2] = [wuerfel(), wuerfel()],
      m = mitte(P),
      funktion = h.funktion || (a < 18 ? 'schuppen' : a < 32 ? 'garage' : 'wohnhaus'),
      neben = PASSEND.nebenbei(funktion, a),
      o = { ...h, funktion };
    if (!h.funktion) o.funktionGeschaetzt = true;
    // its eaves: measured, else told by its storeys or its height, else as usual
    const gemessen = z > 0 && meer !== null ? z - meer - boden(...m) : NaN,
      geht = gemessen >= 1.9 && gemessen < Math.max(7.5, 3.2 * Math.sqrt(a) + (/kirche|silo/.test(funktion) ? 20 : 3)),
      oben = hoehe > 1.5 ? hoehe : 0,
      flachdach = h.dach ? h.dach === 'flach' : a > 450 || !!h.loecher || (neben && a < 30) || (funktion !== 'gewaechshaus' && w1 < TERRASSE(meer)), // prettier-ignore
      hoch = flachdach ? 0 : dachhoehe > 0 ? dachhoehe : Math.min(3.2, Math.max(0.35, (STEIL * K.breite) / (a < 30 ? 1.4 : 2))); // prettier-ignore
    let wand = geht ? gemessen : oben ? Math.max(2, oben - hoch) : h.geschosse > 0 ? 0.4 + 3.1 * h.geschosse : neben ? 2.5 : a < 90 ? 3.5 : 6.3; // prettier-ignore
    if (!geht && !oben) o.hoeheGeschaetzt = true;
    o.traufe = r2(wand);
    o.first = r2(wand + hoch);
    if (!h.dach) {
      // (a bent outline gets the roof that follows it)
      o.dach = flachdach ? 'flach' : a / (K.breite * lang || 1) < 0.8 || P.length > 8 ? 'unbekannt' : a < 30 ? 'pult' : lang > 1.3 * K.breite || w2 < 0.6 ? 'sattel' : 'walm'; // prettier-ignore
      o.dachGeschaetzt = true;
    }
    if (o.dach !== 'flach' && o.dach !== 'unbekannt' && o.az === undefined) o.az = quer ? (K.az + 90) % 180 : K.az;
    if (o.dach === 'flach' && h.loecher) o.flaechen = PASSEND.offen({ umriss: P, loecher: h.loecher }).map(F => F.map(p => [r2(p[0]), r2(p[1]), o.traufe])); // prettier-ignore
    return o;
  }

  async function hole({ ort }, { netz, radius = 120, meldung = () => {}, stand } = {}) {
    meldung(T('Häuser und Mauern laden'), 0.1);
    const jahr = stand || new Date().toISOString().slice(0, 10),
      [r, k] = await Promise.all(
        fragen(ort, radius + 10).map(u =>
          netz.hole(u, 'json').then(
            j => (j && (j.features || j.results) ? j : null),
            e => {
              if (e.art === 'abbruch') throw e;
              return null;
            }
          )
        )
      );
    meldung(T('Häuser und Mauern laden'), 1);
    return {
      ...lies(r, k, ort, radius),
      quellen: [
        r && { was: 'Häuser', von: 'Agenzia delle Entrate, Regione Siciliana – S.I.T.R. (Daten bearbeitet)', lizenz: 'CC BY 4.0', stand: jahr, link: LINK }, // prettier-ignore
        k && { was: 'Höhe der Häuser, Mauern, Bäume', von: 'Regione Siciliana – S.I.T.R., Carta Tecnica Regionale (Daten bearbeitet)', lizenz: 'CC BY 4.0', stand: '2013', link: LINK }, // prettier-ignore
      ].filter(Boolean),
      hinweise: r || k ? [] : [T('Die amtliche Karte von Sizilien antwortet gerade nicht.')],
    };
  }
  return { hole, lies, haus, fragen };
})();
