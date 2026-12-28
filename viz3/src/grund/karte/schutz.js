// ===================== planer: the protected areas a property lies in (SCHUTZ; pure but for the request) =====================
// Whoever builds a hut, a fence or a pond in a landscape protection area mostly has to ask first, and in a flood plain a wall is forbidden. The vector map of Germany (basemap.de, layer
// „Grenze_Flaeche“) carries the areas of nature with their names, the map of the Federal Institute of Hydrology those of water (bundwasser.js). Both are asked once, when the property is
// made, and what they say goes into the packet.
//   paket.schutz = { stand: '2026-12-28', gebiete: [{ art, name, zone?, anteil, flaechen? } …], fehlt: ['lsg'] }    an empty list: none that the maps know of; fehlt: kinds nobody could tell
//       art: nsg | np | br | nd | glb | lsg | ffh | spa | usg (flood plain) | wsg | hqs (healing spring), the strictest first      zone: of a wsg, 'I' | 'II' | 'III' | 'III a' | 'III b'
//       anteil: the share of the property, 0 … 1; below 1 flaechen: [{ umriss: ring, loecher?: [ring …] } …] say where, in metres, up to NASS.RAND beyond the border
//   await SCHUTZ.fuer({ ort, grenze }, { holen, pixel, zuerst }) → such a field | null (abroad, or no answer)      zuerst(field): the areas of nature, while the waters are still asked for
//   SCHUTZ.trageEin(paket, schutz) → the packet with it and its sources      SCHUTZ.lies(schutz) → its areas as they may be used: a file or a link brings anything      SCHUTZ.drin(gebiet, x, y)
//   SCHUTZ.fehlt('HE', schutz) → ['lsg'], what it could not know      SCHUTZ.WASSER.has(art): the water board's, not the nature board's
//   SCHUTZ.saetze(schutz) → [{ satz, rat, wort, link, wasser, offen }] for the page: one for nature, one for water      SCHUTZ.ist(gebiet) „Nationalpark“ .kurz „im Nationalpark“ .im „im Nationalpark „Harz““
// How exact it is, and what it leaves out: docs/planer/karte.md, „Schutzgebiete“.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { BUNDKACHEL } from './bundkachel.js';
import { BUNDWASSER } from './bundwasser.js';
import { LAND } from './laender.js';
import { NASS } from './nass.js';
export const SCHUTZ = (() => {
  const { max, min, round, ceil } = Math,
    SAUM = 3, // metres: along the border the lines of map and register may differ that much
    BNATSCHG = n => ({ wort: `§ ${n} BNatSchG`, link: `https://www.gesetze-im-internet.de/bnatschg_2009/__${n}.html` }), // prettier-ignore
    WHG = n => ({ wort: `§ ${n} WHG`, link: `https://www.gesetze-im-internet.de/whg_2009/__${n}.html` });
  // the kinds that ask something of a garden, the strictest first. Nature parks and the wide belt of a biosphere reserve do not. streng: nothing may be changed
  const ARTEN = {
    nsg: {
      klasse: 'Naturschutzgebiet',
      ist: () => T('Naturschutzgebiet'),
      im: () => T('im Naturschutzgebiet'),
      streng: true,
      ...BNATSCHG(23),
    },
    np: {
      klasse: 'Nationalpark',
      ist: () => T('Nationalpark'),
      im: () => T('im Nationalpark'),
      streng: true,
      ...BNATSCHG(24),
    },
    br: { klasse: 'Biosphärenreservat', zone: /kern|pflege/i, ist: () => T('Biosphärenreservat'), im: () => T('im Biosphärenreservat'), streng: true, ...BNATSCHG(25) }, // prettier-ignore
    nd: {
      klasse: 'Naturdenkmal',
      ist: () => T('Naturdenkmal'),
      im: () => T('im Naturdenkmal'),
      streng: true,
      ...BNATSCHG(28),
    },
    glb: { klasse: 'Geschützter Landschaftsbestandteil', ist: () => T('Geschützter Landschaftsbestandteil'), im: () => T('im geschützten Landschaftsbestandteil'), streng: true, ...BNATSCHG(29) }, // prettier-ignore
    lsg: {
      klasse: 'Landschaftsschutzgebiet',
      ist: () => T('Landschaftsschutzgebiet'),
      im: () => T('im Landschaftsschutzgebiet'),
      ...BNATSCHG(26),
    },
    ffh: {
      klasse: 'Flora-Fauna-Habitat-Gebiet',
      ist: () => T('FFH-Gebiet'),
      im: () => T('im FFH-Gebiet'),
      ...BNATSCHG(33),
    },
    spa: {
      klasse: 'Vogelschutzgebiet',
      ist: () => T('Vogelschutzgebiet'),
      im: () => T('im Vogelschutzgebiet'),
      ...BNATSCHG(33),
    },
    usg: {
      ist: () => T('Überschwemmungsgebiet'),
      im: () => T('im Überschwemmungsgebiet'),
      streng: true,
      ...WHG('78a'),
    },
    wsg: { klasse: 'Wasserschutzgebiet', ist: () => T('Wasserschutzgebiet'), im: () => T('im Wasserschutzgebiet'), ...WHG(52) }, // prettier-ignore
    hqs: { ist: () => T('Heilquellenschutzgebiet'), im: () => T('im Heilquellenschutzgebiet'), ...WHG(53) },
  };
  const REIHE = Object.keys(ARTEN),
    WASSER = new Set(['usg', 'wsg', 'hqs']);
  // the vector map has nature reserves everywhere, these two kinds only where the state hands them on (looked up in all sixteen, 28 December 2026)
  const MIT = { lsg: ['BB', 'BE', 'HH', 'SN', 'ST'], wsg: ['BE', 'HH'] },
    ohne = (land, W) => REIHE.filter(a => (MIT[a] || !ARTEN[a].klasse) && !(MIT[a] || []).includes(land) && !(WASSER.has(a) && W && !W.includes(a))), // prettier-ignore
    fehlt = (land, { fehlt: F } = {}) => (!LAND.NAME[land] ? [] : Array.isArray(F) ? F.filter(a => REIHE.includes(a)) : ohne(land)); // prettier-ignore

  // ---------------- names ----------------
  // „Naturschutzgebiet "Hammelsberg" (N 6504-301)“, „LSG Ilmaue“ → Hammelsberg, Ilmaue
  const VORN = /^(naturschutzgebiet|landschaftsschutzgebiet|geschützter landschaftsbestandteil|naturdenkmal|wasserschutzgebiet|vogelschutzgebiet|ffh-gebiet|nationalpark|biosphärenreservat|nsg|lsg|glb|nd|fnd|wsg|spa|ffh)(?![a-zäöüß-])[\s:]*/i; // prettier-ignore
  const sauber = s => String(s ?? '').replace(/&/g, ' und ').replace(/[<>"„“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90); // prettier-ignore
  const name = s => sauber(String(s ?? '').trim().replace(VORN, '').replace(/\s*\([A-Z]{0,4}[\s\d-]+\)$/, '')); // prettier-ignore
  const zone = s => (String(s ?? '').match(/\b(I{1,3})\s?([ab])?$/i) || []).slice(1).filter(Boolean).map((t, i) => (i ? t.toLowerCase() : t.toUpperCase())).join(' '); // prettier-ignore

  // ---------------- out of the map ----------------
  // the pixels of a grid inside an outline and outside its holes: line by line, from crossing to crossing
  function fuelle(F, { b, h, m, x0, y1 }, ringe) {
    const Q = Array.from({ length: h }, () => []);
    for (const R of ringe)
      R.forEach((p, i) => {
        const q = R[(i + 1) % R.length],
          [u, o] = p[1] < q[1] ? [p, q] : [q, p];
        for (let j = max(0, ceil((y1 - o[1]) / m - 0.5)); j < h; j++) {
          const y = y1 - (j + 0.5) * m;
          if (y <= u[1]) break;
          if (y <= o[1]) Q[j].push(u[0] + ((o[0] - u[0]) * (y - u[1])) / (o[1] - u[1]));
        }
      });
    Q.forEach((L, j) => {
      L.sort((a, c) => a - c);
      for (let k = 0; k + 1 < L.length; k += 2)
        for (let i = max(0, ceil((L[k] - x0) / m - 0.5)); i < b && x0 + (i + 0.5) * m < L[k + 1]; i++) F[j * b + i] = 1;
    });
  }
  async function fuer({ ort, grenze }, { holen = (...a) => fetch(...a), pixel, zuerst } = {}) {
    const land = ort.bundesland;
    if (!LAND.NAME[land]) return null;
    const [w, o, s, n] = GBFORM.kasten(grenze),
      r = NASS.RAND + 2,
      m = max(0.5, max(o - w, n - s) / 600),
      K = { b: ceil((o - w + 2 * r) / m), h: ceil((n - s + 2 * r) / m), m, x0: w - r, y1: n + r },
      M = new Map(), // one area of several tiles is one
      wasser = BUNDWASSER.fuer(ort, K, { holen, ...(pixel && { pixel }) });
    try {
      await Promise.all(
        BUNDKACHEL.kacheln(ort, [w - r, o + r, s - r, n + r]).map(async ([x, y]) => {
          const { umfang, dinge } = await BUNDKACHEL.lies(x, y, 'Grenze_Flaeche', holen),
            meter = ([u, v]) => GRUNDGEO.meter(ort, ...GRUNDGEO.kachelGrad(BUNDKACHEL.Z, x + u / umfang, y + v / umfang)); // prettier-ignore
          for (const { art: was, geo, werte } of dinge) {
            const art = REIHE.find(a => ARTEN[a].klasse === werte.klasse),
              g = { art, name: name(werte.name), zone: art === 'wsg' ? zone(werte.zone) : '' };
            if (was !== 'flaeche' || !art || (ARTEN[art].zone && !ARTEN[art].zone.test(werte.zone))) continue;
            const k = [art, g.name, g.zone].join('|');
            if (!M.has(k)) M.set(k, { ...g, K: new Uint8Array(K.b * K.h) });
            for (const { aussen, loecher = [] } of geo) fuelle(M.get(k).K, K, [aussen, ...loecher].map(R => R.map(meter))); // prettier-ignore
          }
        })
      );
    } catch (e) {
      return null; // (half an answer would be a wrong one)
    }
    const antwort = (G, W) => ({ stand: new Date().toISOString().slice(0, 10), gebiete: liegt(G, K, grenze), fehlt: ohne(land, W) }), // prettier-ignore
      natur = [...M.values()];
    if (zuerst) zuerst(antwort(natur));
    // (the zones of the first map are worth more than the plain areas of the second)
    const W = await wasser;
    return W ? antwort([...natur, ...W.filter(g => !(MIT[g.art] || []).includes(land))], BUNDWASSER.fehlt(land)) : antwort(natur); // prettier-ignore
  }
  // which of the areas reach into the property, how far, and where
  function liegt(G, K, grenze) {
    const gebiete = [],
      { m } = K;
    if (G.length) {
      const tief = GBFORM.feld(grenze),
        D = Float32Array.from({ length: K.b * K.h }, (_, q) => tief(K.x0 + ((q % K.b) + 0.5) * m, K.y1 - (((q / K.b) | 0) + 0.5) * m)), // prettier-ignore
        saum = min(SAUM, D.reduce((a, d) => max(a, d), 0) / 2);
      for (const g of G) {
        let ganz = 0,
          davon = 0,
          rein = 0, // how far the area reaches into the property …
          raus = 0; // … and what lies outside of it
        D.forEach((d, q) => {
          if (d <= 0) return;
          ganz++;
          if (g.K[q]) (davon++, (rein = max(rein, d)));
          else raus = max(raus, d);
        });
        if (rein <= saum) continue;
        const alles = raus <= saum;
        gebiete.push({
          art: g.art,
          name: g.name,
          ...(g.zone && { zone: g.zone }),
          anteil: alles ? 1 : max(0.01, round((davon / ganz) * 100) / 100),
          ...(!alles && { flaechen: NASS.flaechen({ ...K, K: g.K }, grenze).map(({ umriss, loecher }) => ({ umriss, ...(loecher && { loecher }) })) }), // prettier-ignore
        });
      }
    }
    const rang = g => REIHE.indexOf(g.art) * 10 + (g.zone || '').split(' ')[0].length;
    return gebiete.sort((a, c) => rang(a) - rang(c) || c.anteil - a.anteil);
  }

  // ---------------- in the packet ----------------
  function trageEin(paket, schutz) {
    if (!schutz) return paket;
    const q = { was: 'Schutzgebiete', von: '© GeoBasis-DE / BKG', lizenz: 'CC BY 4.0', stand: schutz.stand, link: 'https://basemap.de' }; // prettier-ignore
    // (the map of waters answered if it is not all of them that are missing)
    const Q = (schutz.fehlt || ['hqs', 'usg']).filter(a => a === 'hqs' || a === 'usg').length < 2 ? [q, { ...BUNDWASSER.QUELLE, stand: schutz.stand }] : [q]; // prettier-ignore
    return { ...paket, schutz, quellen: [...(paket.quellen || []).filter(k => !Q.some(n => n.was === k.was)), ...Q] };
  }
  function lies(schutz) {
    return (Array.isArray((schutz || {}).gebiete) ? schutz.gebiete : [])
      .filter(g => g && Object.hasOwn(ARTEN, g.art))
      .map(g => ({
        art: g.art,
        name: sauber(g.name),
        zone: zone(g.zone),
        streng: !!ARTEN[g.art].streng || (g.art === 'wsg' && /^I{1,2}$/.test(zone(g.zone))),
        anteil: min(1, max(0.01, +g.anteil || 1)),
        flaechen: Array.isArray(g.flaechen)
          ? g.flaechen
              .filter(f => f && NASS.ring(f.umriss))
              .map(f => ({ umriss: f.umriss, loecher: (Array.isArray(f.loecher) ? f.loecher : []).filter(NASS.ring) }))
          : null,
      }))
      .sort((a, c) => REIHE.indexOf(a.art) - REIHE.indexOf(c.art));
  }
  const drin = ({ flaechen }, x, y) => !flaechen || flaechen.some(f => GBFORM.drin(f.umriss, x, y) && !(f.loecher || []).some(L => GBFORM.drin(L, x, y))); // prettier-ignore

  // ---------------- in words ----------------
  const kurz = g => ARTEN[g.art].im(),
    im = g => [kurz(g), g.name && ` ${T('„{name}“', { name: g.name })}`, g.zone && `, ${T('Zone {z}', { z: g.zone })}`].filter(Boolean).join(''); // prettier-ignore
  function rat({ art, streng, zone: z }) {
    if (art === 'usg') return T('Bei Hochwasser kann dort Wasser stehen. Bauten, Mauern, Erdarbeiten und dichte Hecken sind verboten, solange die Wasserbehörde sie nicht erlaubt.'); // prettier-ignore
    if (art === 'hqs') return T('Für Brunnen und tiefe Erdarbeiten gelten dort eigene Regeln. Frag vorher bei der Wasserbehörde.'); // prettier-ignore
    if (art === 'wsg')
      return streng
        ? T('Bauten, Brunnen und Erdarbeiten sind dort meist verboten. Frag vorher bei der Wasserbehörde.')
        : [!z && T('Welche Zone gilt, weiß die Karte nicht.'), T('Für Bauten, Brunnen, Toiletten und Dünger gelten dort eigene Regeln. Frag vorher bei der Wasserbehörde.')].filter(Boolean).join(' '); // prettier-ignore
    if (streng) return T('Dort ist verboten, was das Gebiet verändert. Frag bei der Naturschutzbehörde, bevor du etwas planst.'); // prettier-ignore
    return art === 'lsg'
      ? T('Für Bauten, Zäune und Erdarbeiten brauchst du dort oft eine Erlaubnis. Frag vorher bei der Naturschutzbehörde.') // prettier-ignore
      : T('Dort darf nichts die geschützten Tiere und Pflanzen erheblich stören. Frag vor Bauten, Teichen und Erdarbeiten bei der Naturschutzbehörde.'); // prettier-ignore
  }
  // „Auch im FFH-Gebiet …“: the others that lie there
  const auch = L =>
    L.map(g => (g.anteil < 1 ? T('Zum Teil auch {im}.', { im: im(g) }) : T('Auch {im}.', { im: im(g) })));
  function saetze(schutz) {
    const G = lies(schutz),
      nass = g => WASSER.has(g.art);
    return [G.filter(g => !nass(g)), G.filter(nass).filter((g, i, L) => L.findIndex(q => q.art === g.art) === i)] // (of the zones the strictest)
      .filter(L => L.length)
      .map(([g, ...mehr]) => ({
        satz: g.anteil < 1 ? T('Zum Teil {im}', { im: im(g) }) : T('Liegt {im}', { im: im(g) }),
        rat: [g.anteil < 1 && T('Etwa {p} % deines Grundstücks gehören dazu, auf dem Bild schraffiert.', { p: round(g.anteil * 100) }), rat(g), ...auch(mehr)].filter(Boolean).join(' '), // prettier-ignore
        wasser: nass(g),
        offen: g.streng && g.art !== 'usg', // (that name says enough, and the page has little room)
        wort: ARTEN[g.art].wort,
        link: ARTEN[g.art].link,
      }));
  }
  return { WASSER, fuer, trageEin, lies, drin, fehlt, saetze, ist: g => ARTEN[g.art].ist(), im, kurz, auch };
})();
