// ===================== planer: which development plan holds for a property (BPLAN; pure but for the request) =====================
// Where a town has made a plan, it decides where a house or a hut may stand and what has to be planted. Five states hand out the outlines (NW only those its towns have sent in), most with a link to
// the plan itself; what it orders stands in no service, only on its paper. So the planner says that there is one and where to read it, never what may be built.
//   paket.bplan = { stand: '2026-12-28', plaene: [{ art, nr, name?, jahr?, neu?, anteil, flaechen?, plan?, text?, gruende?, seite? } …] }      an empty list: none that the state's map knows of
//       art: 'voll' | 'einfach' (orders only a part) | 'vorhaben' (made for one project) | 'innen' | 'aussen' | 'vorschrift' (statutes that are no such plan) | '' not told
//       neu: in the making, jahr is the year it was begun      anteil: the share of the property; below 1 flaechen say where (ANTEIL.wo)      plan, text, gruende: PDF, seite: a page of the office
//   await BPLAN.fuer({ ort, grenze }, { holen }) → such a field | null (no service for that state, or no answer)
//   BPLAN.quelle('BE', its day) → { was, von, lizenz, link } | null, whose list that is (some want the day beside their name)      BPLAN.trageEin(paket, bplan) → the packet with it and its source      BPLAN.lies(bplan) → its plans as they may be used: a file or a link brings anything
//   BPLAN.vorn(bplan) → those of them it is about: what is in force, or if there is nothing, what is in the making
//   BPLAN.zeile(bplan) → { satz, rat, plaene: [{ wort, links: [{ wort, link, wo?: 'stadt.de', where no office we know is }], flaechen, vorn: is the line about it? }] } | null for the page
//   BPLAN.wort(plan) „Bebauungsplan IX-45 „Am Ufer“, gilt seit 1968“      BPLAN.titel(plan) … without the year      BPLAN.kurz(plan) „Bebauungsplan IX-45“
//   BPLAN.links(plan) → [{ wort, link, wo? } …] where it can be read, the plan itself first        BPLAN.heisst(plan) → the sentences about that one plan
// Sources, which states are missing and why: docs/planer/karte.md, „Bebauungsplan“
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { ANTEIL } from './anteil.js';
import { GML } from './gml.js';
export const BPLAN = (() => {
  const { min, max, round, floor, ceil } = Math,
    GEDULD = 12000, // ms
    HOECHSTENS = 4, // plans: some simple ones change all the others of a district
    ALT = 15; // years: a plan that has been in the making for longer is asleep

  // ---------------- the services ----------------
  // („1968-01-19“, „30.12.2021“)
  const jahr = s => +((/^(?:\d\d?\.\d\d?\.)?((?:19|20)\d\d)/.exec(s || '') || [])[1] || 0);
  // the kinds, as the standard of the states calls them (XPlanung, BP_PlanArt), written out and as its numbers
  const ART = [[/^qualifi/i, 'voll'], [/^einfach/i, 'einfach'], [/^vorhaben/i, 'vorhaben'], [/^(innen|klar|entwick|erg)/i, 'innen'], [/^au(ß|ss)enb/i, 'aussen'], [/bauvorschrift/i, 'vorschrift']], // prettier-ignore
    art = s => (ART.find(([m]) => m.test(s || '')) || [, ''])[1],
    NUMMER = { 10000: 'einfach', 10001: 'voll', 3000: 'vorhaben', 3100: 'vorhaben', 4000: 'innen', 40000: 'innen', 40001: 'innen', 40002: 'innen', 5000: 'aussen', 7000: 'vorschrift' }; // prettier-ignore
  // the state of the procedure (BP_Rechtsstand): 1000 begun … 3000 decided, 4000 in force, 4500 a part of it no longer, from 5000 on it is gone
  const vorbei = s => s >= 5000,
    entsteht = s => s < 4000;
  // „Bebauungsplan Nr. 12 – Am Wald“ → „12 – Am Wald“; and without the number that stands elsewhere already → „Am Wald“
  const ohneWort = s => String(s ?? '').replace(/_+/g, ' ').trim().replace(/^(?:vorhabenbezogener\s+)?(?:bebauungsplan|b-?plan|bp|vep)\b[\s.:–-]*/i, '').replace(/^(?:nr\b\.?|nummer\b)\s*/i, ''), // prettier-ignore
    ohneNr = (s, nr) => {
      const t = ohneWort(s),
        rest = nr && t.toLowerCase().startsWith(nr.toLowerCase()) ? t.slice(nr.length) : t;
      return (/^[\p{L}\p{N}]/u.test(rest) ? t : rest).replace(/^[\s,;:.–-]+|[\s,;:–-]+$/g, '');
    };
  // number and name in one field: „Nr. 1 "Neuer Markt/Plantage"“, „05/98 Wohngebiet“
  function zerlegt(s) {
    const t = ohneWort(s),
      m =
        /^([^"„“”]{0,20}\d[^"„“”]{0,12}?)\s*["„“”](.*)$/.exec(t) ||
        /^(?!\d+\.\s*(?:Änd|Erg|Erw|Teil))(\S*\d\S*)(?:\s+(.*))?$/i.exec(t);
    return m ? { nr: m[1], name: ohneNr((m[2] || '').replace(/["„“”]/g, ''), '') } : { nr: '', name: t };
  }
  // A service speaks WFS in the metres of its zone and answers in JSON (`form`) or GML, or it is an OGC API and speaks of degrees (no zone)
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
        const s = +p.rechtsstand;
        if (vorbei(s)) return null;
        // „BPlan Nr. 5  Roggentin Wohngebiet Kösterbeck 4. Änderung 4. Änderung“: number and village stand elsewhere already
        const ort = ((p.gemeinde || [])[0] || {}).gemeindename || '',
          kopf = p.anzeigename.indexOf(ort),
          name = (ort && kopf >= 0 ? p.anzeigename.slice(kopf + ort.length) : '')
            .replace(/_PV\b|\s*\bUrsprungsplan\s*$/g, '')
            .trim()
            .replace(/(\S.*?)(\s+\1)+$/, '$1')
            .replace(/^Plan$/, '')
            .replace(/\bOT (?=\S)/g, 'Ortsteil ');
        return { art: art(p.planart_text), nr: /^0$|^\d{8}-/.test(p.nummer) ? '' : p.nummer, name, jahr: jahr(entsteht(s) ? p.aufstellungsbeschlussdatum : p.inkrafttretensdatum), neu: entsteht(s), seite: p.link }; // prettier-ignore
      },
    },
    // the next three answer only a browser at somebody's home (docs/planer/karte.md, „Was nur von zu Hause antwortet“)
    NW: {
      url: 'https://ogc-api.nrw.de/inspire-lu-bplan/v1/collections/spatialplan/items',
      typen: [''],
      mitTag: true, // („Land NRW, Abrufdatum“)
      quelle: { von: 'Land NRW', lizenz: 'dl-de/by-2-0', link: 'https://ogc-api.nrw.de/inspire-lu-bplan/v1' }, // prettier-ignore
      lies(p) {
        const s = +p['processStepGeneral.code'],
          nr = ohneWort(p.nr).replace(/^0$/, '');
        if (vorbei(s)) return null;
        return { art: NUMMER[p['planart.code']] || '', nr, name: ohneNr(p.officialTitle, nr), jahr: entsteht(s) ? 0 : jahr(p.validFrom), neu: entsteht(s), plan: p.officialDocument, text: p.texturl === p.officialDocument ? '' : p.texturl }; // prettier-ignore
      },
    },
    BB: {
      url: 'https://plis-bb.de/plisproject/inspire/index.php/geoserver/bebauungsplaene_rechtswirksam_wfs/wfs',
      typen: ['bebauungsplaene_rechtswirksam_wfs:bp_rechtswirksam_flaechen'],
      form: 'application/json',
      zone: 33,
      urn: true,
      quelle: { von: 'GL Berlin-Brandenburg', lizenz: 'dl-de/by-2-0', link: 'https://gl.berlin-brandenburg.de' },
      lies: p => (/^rechtsw/i.test(p.bp_t_ent_g || 'rechtsw') ? { art: art(p.bp_t_part), ...zerlegt(p.bp_bez), jahr: jahr(p.bp_dat_bek) } : null), // prettier-ignore
    },
    HH: {
      url: 'https://geodienste.hamburg.de/HH_WFS_Bebauungsplaene',
      typen: ['app:hh_hh_festgestellt'],
      zone: 32,
      urn: true,
      quelle: { von: 'Freie und Hansestadt Hamburg, Behörde für Stadtentwicklung und Wohnen', lizenz: 'dl-de/by-2-0', link: 'https://geoportal-hamburg.de' }, // prettier-ignore
      // (the plans from before 1960 hold on, most of them as plans that order only a part)
      lies: p => ({ art: /^(?:baustufen|teilbebauungs|fluchtlinien)plan/i.test(p.geltendes_planrecht) ? 'einfach' : '', nr: p.geltendes_planrecht, jahr: jahr(p.feststellungsdatum), plan: p.planrecht, gruende: p.begruendung }), // prettier-ignore
    },
  };

  async function fuer({ ort, grenze }, { holen = (...a) => fetch(...a) } = {}) {
    const D = Object.hasOwn(DIENST, ort.bundesland || '') && DIENST[ort.bundesland];
    if (!D) return null;
    const K = ANTEIL.gitter(grenze),
      wie = ANTEIL.messer(grenze, K),
      [w, o, s, n] = GBFORM.kasten(grenze),
      E = [[w, s], [o, s], [o, n], [w, n]].map(p => GRUNDGEO.grad(ort, ...p)).map(p => (D.zone ? GRUNDGEO.utm(...p, D.zone) : p)), // prettier-ignore
      [x0, x1, y0, y1] = GBFORM.kasten(E),
      crs = (D.urn ? 'urn:ogc:def:crs:EPSG::258' : 'EPSG:258') + D.zone,
      offen = R => (R[0][0] === R.at(-1)[0] && R[0][1] === R.at(-1)[1] ? R.slice(1) : R), // (its first point stands at the end again)
      meter = p => GRUNDGEO.meter(ort, ...(D.zone ? GRUNDGEO.utmGrad(p[0], p[1], D.zone) : p)),
      frage = typ => (D.zone ? { SERVICE: 'WFS', VERSION: '2.0.0', REQUEST: 'GetFeature', TYPENAMES: typ, ...(D.form && { OUTPUTFORMAT: D.form }), SRSNAME: crs, BBOX: [floor(x0), floor(y0), ceil(x1), ceil(y1), crs].join(), COUNT: 50 } : { f: 'json', limit: 50, bbox: [x0, y0, x1, y1].map(v => v.toFixed(6)).join() }), // prettier-ignore
      // [[fields, [[outer ring, hole …] …]] …]
      dinge = async (r, typ) => D.form || !D.zone ? (await r.json()).features.map(({ geometry: g, properties }) => [properties, !g ? [] : g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]]) : GML.dinge(await r.text(), typ.split(':')[1]).map(d => [d.felder, d.flaechen]); // prettier-ignore
    const liste = async (typ, neu) => {
      const r = await holen(D.url + '?' + new URLSearchParams(frage(typ)), { signal: AbortSignal.timeout(GEDULD) }),
        L = [];
      for (const [felder, G] of await dinge(r, typ)) {
        const q = G.length && D.lies(felder, neu);
        if (!q || (q.neu && q.jahr && q.jahr < new Date().getFullYear() - ALT)) continue;
        const F = new Uint8Array(K.b * K.h),
          P = G.map(p => p.map(R => offen(R).map(meter)));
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
  function quelle(land, stand) {
    if (!Object.hasOwn(DIENST, land || '')) return null;
    const { quelle: q, mitTag } = DIENST[land];
    return { was: 'Bebauungspläne', ...q, ...(mitTag && stand && { von: `${q.von}, ${new Date(stand).toLocaleDateString('de-DE')}` }) }; // prettier-ignore
  }
  function trageEin(paket, bplan) {
    const q = bplan && quelle(paket.ort.bundesland);
    if (!q) return paket;
    q.stand = bplan.stand;
    return { ...paket, bplan, quellen: [...(paket.quellen || []).filter(k => k.was !== q.was), q] };
  }
  // A link leads to an office we know, or the page says beside it where it leads: a town in North Rhine-Westphalia keeps its plans where it likes, and a packet may come from anybody
  const AMT =
      /^(.+\.)?(berlin\.de|stadt-berlin\.de|geodaten-mitte\.de|tk\.gis-broker\.de|bauportal-mv\.de|daten-hamburg\.de)$/,
    NAME = /^(?:[a-z0-9-]+\.)+[a-z]{2,12}$/;
  function link(s) {
    try {
      const u = new URL(s);
      return /^https?:$/.test(u.protocol) && NAME.test(u.hostname) && !u.username && !u.password && u.href.length < 400 ? u.href : ''; // prettier-ignore
    } catch {
      return '';
    }
  }
  // (what it is in the end: „www.berlin.de.example.org“ is example.org)
  const haus = s => {
    const h = new URL(s).hostname;
    return AMT.test(h) ? '' : h.split('.').slice(-2).join('.');
  };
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
        text: link(p.text),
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
  // („Baustufenplan Volksdorf“ says already what it is)
  const PLAN = nr => (!nr ? T('Bebauungsplan') : /plan\b/i.test(nr) ? nr : T('Bebauungsplan {nr}', { nr }));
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
  // what one plan means for whoever builds there
  const heisst = p =>
    [
      !p.neu && RAT[p.art] && RAT[p.art](),
      !p.neu && istPlan(p) && T('Er kann festlegen, wo gebaut werden darf und was gepflanzt werden muss.'),
      !p.neu && p.art === 'einfach' && T('Er regelt nur einen Teil, sonst zählt, was in die Umgebung passt.'),
      istPlan(p) ? T('Die Karte kennt nur seinen Umriss: Was genau gilt, steht im Plan.') : T('Die Karte kennt nur ihren Umriss: Was genau gilt, steht in der Satzung.'), // prettier-ignore
      p.neu && T('Bis er gilt, kann das Bauamt neue Vorhaben zurückstellen (§ 15 Baugesetzbuch).'),
    ].filter(Boolean).join(' '); // prettier-ignore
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
        heisst(p),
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
        links: links(q),
      })),
    };
  }
  // where a plan can be read
  function links(p) {
    const da = new Set();
    return [
      [T('Plan ansehen'), p.plan],
      [T('Text zum Plan'), p.text],
      [T('Begründung'), p.gruende],
      [/bauportal-mv/.test(p.seite) ? T('Im Bauportal ansehen') : T('Beim Bezirksamt'), p.seite],
    ].filter(l => l[1]).map(([wort, link]) => { const wo = haus(link), neu = wo && !da.has(wo); da.add(wo); return { wort, link, ...(neu && { wo }) }; }); // prettier-ignore
  }
  return { fuer, quelle, trageEin, lies, vorn, zeile, heisst, links, wort, titel, kurz, istPlan };
})();
