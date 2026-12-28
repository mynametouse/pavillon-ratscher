// ===================== planer: which development plan holds for a property (BPLAN; pure but for the request) =====================
// Where a town has made a plan, it decides where a house or a hut may stand and what has to be planted. Two states hand out the outlines of all of them with a link to the plan itself;
// what it orders stands in no service, only on its paper. So the planner says that there is one and where to read it, never what may be built.
//   paket.bplan = { stand: '2026-12-28', plaene: [{ art, nr, name?, jahr?, neu?, anteil, flaechen?, plan?, gruende?, seite? } …] }      an empty list: none that the state's map knows of
//       art: 'voll' | 'einfach' (orders only a part) | 'vorhaben' (made for one project) | 'innen' | 'aussen' | 'vorschrift' (statutes that are no such plan) | '' not told
//       neu: in the making, jahr is the year it was begun      anteil: the share of the property; below 1 flaechen say where (ANTEIL.wo)      plan, gruende: PDF, seite: a page of the office
//   await BPLAN.fuer({ ort, grenze }, { holen }) → such a field | null (no service for that state, or no answer)
//   BPLAN.quelle('BE') → { was, von, lizenz, link } | null, whose list that is      BPLAN.trageEin(paket, bplan) → the packet with it and its source      BPLAN.lies(bplan) → its plans as they may be used: a file or a link brings anything
//   BPLAN.vorn(bplan) → those of them it is about: what is in force, or if there is nothing, what is in the making
//   BPLAN.zeile(bplan) → { satz, rat, plaene: [{ wort, links: [{ wort, link }], flaechen, vorn: is the line about it? }] } | null for the page
//   BPLAN.wort(plan) „Bebauungsplan IX-45 „Am Ufer“, gilt seit 1968“      BPLAN.titel(plan) … without the year      BPLAN.kurz(plan) „Bebauungsplan IX-45“
// Sources, which states are missing and why: docs/planer/karte.md, „Bebauungsplan“
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { ANTEIL } from './anteil.js';
export const BPLAN = (() => {
  const { min, max, round, floor, ceil } = Math,
    GEDULD = 12000, // ms
    HOECHSTENS = 4, // plans: some simple ones change all the others of a district
    ALT = 15; // years: a plan that has been in the making for longer is asleep

  // ---------------- the services ----------------
  const jahr = s => +((/^(19|20)\d\d/.exec(s || '') || [])[0] || 0);
  // the kinds, as the standard of the states calls them (XPlanung, BP_PlanArt), written out
  const ART = [[/^qualifi/i, 'voll'], [/^einfach/i, 'einfach'], [/^vorhaben/i, 'vorhaben'], [/^(innen|klar|entwick|erg)/i, 'innen'], [/^au(ß|ss)enb/i, 'aussen'], [/bauvorschrift/i, 'vorschrift']], // prettier-ignore
    art = s => (ART.find(([m]) => m.test(s || '')) || [, ''])[1];
  const DIENST = {
    BE: {
      url: 'https://gdi.berlin.de/services/wfs/bplan',
      typen: ['bplan:b_bp_fs', 'bplan:a_bp_iv'], // in force; in the making
      form: 'application/json',
      zone: 33,
      quelle: { von: 'Geoportal Berlin / Bebauungspläne', lizenz: 'dl-de/zero-2-0', link: 'https://gdi.berlin.de' },
      lies: (p, neu) => ({ art: art(p.planartname), nr: p.planname, jahr: jahr(neu ? p.afs_beschl : p.festsg_am), neu, plan: p.scan_www, gruende: p.grund_www, seite: p.url_www }), // prettier-ignore
    },
    MV: {
      url: 'https://www.geodaten-mv.de/dienste/bauleitplan_wfs',
      typen: ['sm:B_Plan_wfs'],
      form: 'application/json; subtype=geojson',
      zone: 33,
      quelle: { von: 'Land Mecklenburg-Vorpommern', lizenz: 'dl-de/by-2-0', link: 'https://www.bauportal-mv.de' },
      lies(p) {
        // the state of the procedure: 1000 begun … 3000 decided, 4000 in force, 4500 a part of it no longer, from 5000 on it is gone
        const s = +p.rechtsstand;
        if (s >= 5000) return null;
        // „BPlan Nr. 5  Roggentin Wohngebiet Kösterbeck 4. Änderung 4. Änderung“: number and village stand elsewhere already
        const ort = ((p.gemeinde || [])[0] || {}).gemeindename || '',
          kopf = p.anzeigename.indexOf(ort),
          name = (ort && kopf >= 0 ? p.anzeigename.slice(kopf + ort.length) : '')
            .replace(/_PV\b|\s*\bUrsprungsplan\s*$/g, '')
            .trim()
            .replace(/(\S.*?)(\s+\1)+$/, '$1')
            .replace(/^Plan$/, '')
            .replace(/\bOT (?=\S)/g, 'Ortsteil ');
        return { art: art(p.planart_text), nr: /^0$|^\d{8}-/.test(p.nummer) ? '' : p.nummer, name, jahr: jahr(s < 4000 ? p.aufstellungsbeschlussdatum : p.inkrafttretensdatum), neu: s < 4000, seite: p.link }; // prettier-ignore
      },
    },
  };

  async function fuer({ ort, grenze }, { holen = (...a) => fetch(...a) } = {}) {
    const D = Object.hasOwn(DIENST, ort.bundesland || '') && DIENST[ort.bundesland];
    if (!D) return null;
    const K = ANTEIL.gitter(grenze),
      wie = ANTEIL.messer(grenze, K),
      [w, o, s, n] = GBFORM.kasten(grenze),
      E = [[w, s], [o, s], [o, n], [w, n]].map(p => GRUNDGEO.utm(...GRUNDGEO.grad(ort, ...p), D.zone)), // prettier-ignore
      [x0, x1, y0, y1] = GBFORM.kasten(E),
      crs = 'EPSG:258' + D.zone,
      meter = p => GRUNDGEO.meter(ort, ...GRUNDGEO.utmGrad(p[0], p[1], D.zone));
    const liste = async (typ, neu) => {
      const p = { SERVICE: 'WFS', VERSION: '2.0.0', REQUEST: 'GetFeature', TYPENAMES: typ, OUTPUTFORMAT: D.form, SRSNAME: crs, BBOX: [floor(x0), floor(y0), ceil(x1), ceil(y1), crs].join(), COUNT: 50 }, // prettier-ignore
        r = await holen(D.url + '?' + new URLSearchParams(p), { signal: AbortSignal.timeout(GEDULD) }),
        L = [];
      for (const { geometry: g, properties } of (await r.json()).features) {
        const q = g && D.lies(properties, neu);
        if (!q || (q.neu && q.jahr && q.jahr < new Date().getFullYear() - ALT)) continue;
        const F = new Uint8Array(K.b * K.h),
          P = (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]).map(p => p.map(R => R.slice(1).map(meter)));
        for (const p of P) ANTEIL.fuelle(F, K, p);
        const anteil = wie(F);
        if (anteil) L.push({ ...q, anteil, ...(anteil < 1 && { flaechen: P.map(p => ANTEIL.stueck(p, grenze)).filter(Boolean) }) }); // prettier-ignore
      }
      return L;
    };
    try {
      const L = await Promise.all(D.typen.map((t, i) => (i ? liste(t, true).catch(() => []) : liste(t)))),
        P = L.flat().sort((a, b) => !!a.neu - !!b.neu || b.anteil - a.anteil || b.jahr - a.jahr);
      return { stand: new Date().toISOString().slice(0, 10), plaene: lies({ plaene: P }).slice(0, HOECHSTENS).map(knapp) }; // prettier-ignore
    } catch {
      return null; // (half an answer would be a wrong one)
    }
  }

  // ---------------- in the packet ----------------
  const knapp = p => Object.fromEntries(Object.entries(p).filter(([k, v]) => v || k === 'art' || k === 'nr'));
  const quelle = land => (Object.hasOwn(DIENST, land || '') ? { was: 'Bebauungspläne', ...DIENST[land].quelle } : null);
  function trageEin(paket, bplan) {
    const q = bplan && quelle(paket.ort.bundesland);
    if (!q) return paket;
    q.stand = bplan.stand;
    return { ...paket, bplan, quellen: [...(paket.quellen || []).filter(k => k.was !== q.was), q] };
  }
  // links lead to an office or nowhere: the packet may come from somebody else
  const AMT = /^(.+\.)?(berlin\.de|stadt-berlin\.de|geodaten-mitte\.de|tk\.gis-broker\.de|bauportal-mv\.de)$/;
  function link(s) {
    try {
      const u = new URL(s);
      return u.protocol === 'https:' && AMT.test(u.hostname) && !u.username && !u.port && u.href.length < 400 ? u.href : ''; // prettier-ignore
    } catch {
      return '';
    }
  }
  const text = (s, n) => String(s ?? '').replace(/[<>"„“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, n).trim(); // prettier-ignore
  const kuerze = s => (s.length > 70 ? s.slice(0, 68).replace(/\s+\S*$/, '') + ' …' : s);
  function lies(bplan) {
    return (Array.isArray((bplan || {}).plaene) ? bplan.plaene : [])
      .filter(p => p && typeof p === 'object')
      .map(p => ({
        art: Object.hasOwn(IST, p.art) ? p.art : '',
        nr: text(p.nr, 40),
        name: kuerze(text(p.name, 90)),
        jahr: jahr(String(p.jahr ?? '')),
        neu: !!p.neu,
        anteil: min(1, max(0.01, +p.anteil || 1)),
        flaechen: ANTEIL.lies(p.flaechen),
        plan: link(p.plan),
        gruende: link(p.gruende),
        seite: link(p.seite),
      }));
  }

  function vorn(bplan) {
    const P = lies(bplan),
      gilt = P.filter(p => !p.neu);
    return gilt.length ? gilt : P;
  }

  // ---------------- in words ----------------
  // (its number stands in the same sentence: the English page knows a word with a gap, not every plan of a town)
  const PLAN = nr => (nr ? T('Bebauungsplan {nr}', { nr }) : T('Bebauungsplan'));
  const IST = {
    '': PLAN,
    voll: PLAN,
    einfach: PLAN,
    vorhaben: nr => (nr ? T('Vorhabenbezogener Bebauungsplan {nr}', { nr }) : T('Vorhabenbezogener Bebauungsplan')),
    innen: nr => (nr ? T('Innenbereichssatzung {nr}', { nr }) : T('Innenbereichssatzung')),
    aussen: nr => (nr ? T('Außenbereichssatzung {nr}', { nr }) : T('Außenbereichssatzung')),
    vorschrift: nr => (nr ? T('Örtliche Bauvorschrift {nr}', { nr }) : T('Örtliche Bauvorschrift')),
  };
  const istPlan = p => !/^(innen|aussen|vorschrift)$/.test(p.art);
  const kurz = p => IST[p.art](p.nr),
    titel = p => [kurz(p), p.name && T('„{name}“', { name: p.name })].filter(Boolean).join(' ');
  function wort(p) {
    const w = { was: titel(p), jahr: String(p.jahr) };
    if (p.neu) return p.jahr ? T('{was}, in Arbeit seit {jahr}', w) : T('{was}, in Arbeit', w);
    return p.jahr ? T('{was}, gilt seit {jahr}', w) : w.was;
  }
  const RAT = {
    vorhaben: () => T('Er ist für ein bestimmtes Bauvorhaben gemacht (§ 12 Baugesetzbuch).'),
    innen: () => T('Sie zählt das Grundstück zum bebauten Ort: Neues muss dort in die Umgebung passen (§ 34 Baugesetzbuch).'), // prettier-ignore
    aussen: () => T('Sie erleichtert das Bauen von Wohnhäusern außerhalb des Orts (§ 35 Baugesetzbuch).'),
    vorschrift: () => T('Sie kann regeln, wie Zäune, Dächer und Vorgärten aussehen dürfen.'),
  };
  const NEU = () => T('Bis er gilt, kann das Bauamt neue Vorhaben zurückstellen (§ 15 Baugesetzbuch).');
  function zeile(bplan) {
    const P = lies(bplan),
      L = vorn(bplan),
      [p] = L;
    if (!p) return null;
    const plaene = L.every(istPlan);
    let satz, rat;
    if (L.length === 1) {
      const teil = p.anteil < 1 && !p.neu,
        was = titel(p);
      satz = p.neu ? T('{was}, in Arbeit', { was }) : !teil ? was : plaene && p.art !== 'vorhaben' ? T('Zum Teil im {was}', { was }) : T('Zum Teil: {was}', { was }); // prettier-ignore
      rat = [
        teil && T('Etwa {p} % deines Grundstücks gehören dazu, auf dem Bild schraffiert.', { p: round(p.anteil * 100) }), // prettier-ignore
        !p.neu && RAT[p.art] && RAT[p.art](),
        !p.neu && plaene && T('Er kann festlegen, wo gebaut werden darf und was gepflanzt werden muss.'),
        !p.neu && p.art === 'einfach' && T('Er regelt nur einen Teil, sonst zählt, was in die Umgebung passt.'),
        plaene ? T('Die Karte kennt nur seinen Umriss: Was genau gilt, steht im Plan.') : T('Die Karte kennt nur ihren Umriss: Was genau gilt, steht in der Satzung.'), // prettier-ignore
        p.neu && NEU(),
      ];
    } else {
      satz =
        L.length > 2
          ? plaene ? T('{n} Bebauungspläne', { n: L.length }) : T('{n} Pläne und Satzungen', { n: L.length })
          : plaene && L.every(q => q.nr) ? T('Bebauungspläne {a} und {b}', { a: L[0].nr, b: L[1].nr }) : T('{a} und {b}', { a: kurz(L[0]), b: kurz(L[1]) }); // prettier-ignore
      rat = [
        !p.neu && T('Sie können festlegen, wo gebaut werden darf und was gepflanzt werden muss.'),
        L.some(q => q.flaechen) && T('Zeig in der Liste auf einen Plan: Auf dem Bild ist dann schraffiert, wo er gilt.'), // prettier-ignore
        T('Die Karte kennt nur ihre Umrisse: Was genau gilt, steht in den Plänen.'),
      ];
    }
    if (!p.neu && P.some(q => q.neu)) rat.push(T('Solange ein neuer Plan in Arbeit ist, kann das Bauamt Vorhaben zurückstellen (§ 15 Baugesetzbuch).')); // prettier-ignore
    return {
      satz,
      rat: rat.filter(Boolean).join(' '),
      plaene: P.map(q => ({
        wort: wort(q),
        flaechen: q.flaechen,
        vorn: !!q.neu === !!p.neu,
        links: [
          [T('Plan ansehen'), q.plan],
          [T('Begründung'), q.gruende],
          [/bauportal-mv/.test(q.seite) ? T('Im Bauportal ansehen') : T('Beim Bezirksamt'), q.seite],
        ].filter(l => l[1]).map(([w, l]) => ({ wort: w, link: l })), // prettier-ignore
      })),
    };
  }
  return { fuer, quelle, trageEin, lies, vorn, zeile, wort, titel, kurz, istPlan };
})();
