#!/usr/bin/env node
// garten.mjs – the tools of the skill „gartenentwurf“: reads a plot, designs whole gardens for it, checks and draws what somebody else has designed, picks plants, plants a bed, knows the
// sun and the distances of the law. Everything is reckoned here: no network, no AI, Node 18 or newer.   node garten.mjs hilfe
// In the repository it stands on the planner's own modules (viz3/src); for the skill of an account tools/skill/packen.mjs makes one file of it all.
import './umgebung.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { GBFORM } from '../../../../viz3/src/gbau/gb_form.js';
import { GBKAT } from '../../../../viz3/src/gbau/gb_katalog.js';
import { GBBAU } from '../../../../viz3/src/gbau/gb_bau.js';
import { GBLISTE } from '../../../../viz3/src/gbau/gb_liste.js';
import { GBPROJ } from '../../../../viz3/src/gbau/gb_projekte.js';
import { GBREGELN } from '../../../../viz3/src/gbau/gb_regeln.js';
import { GBEINKAUF } from '../../../../viz3/src/gbau/gb_einkauf.js';
import { GBIDEEN } from '../../../../viz3/src/gbau/gb_ideen.js';
import { GBPFLANZUNG } from '../../../../viz3/src/gbau/gb_pflanzung.js';
import { GBARTEN } from '../../../../viz3/src/gbau/gb_gruen_arten.js';
import { KLEINGARTEN } from '../../../../viz3/src/gbau/gb_kleingarten.js';
import { BWARTEN } from '../../../../viz3/src/bewuchs/bw_arten.js';
import { GPBLDATEN } from '../../../../viz3/src/gplan/gp_bluete_daten.js';
import { GPMODEL } from '../../../../viz3/src/gplan/gplan_model.js';
import { GPSUN } from '../../../../viz3/src/gplan/gplan_sun.js';
import { GPGIFT } from '../../../../viz3/src/gplan/gp_gift.js';
import { GGDATEN } from '../../../../viz3/src/gg/gg_dinge_daten.js';
import '../../../../viz3/src/gg/gg_alltag_dinge.js'; // (bins, bicycles, letterbox: they join the same lists)
import { GGTEILE } from '../../../../viz3/src/gg/gg_teile.js';
import { GGPAPIERREIN } from '../../../../viz3/src/gg/gg_papier_rein.js';
import { GGPAPIERBAU } from '../../../../viz3/src/gg/gg_papier_bau.js';
import { GGPAPIERBLATT } from '../../../../viz3/src/gg/gg_papier_blatt.js';
import { ENTWURF } from '../../../../viz3/src/entwurf/entwurf.js';
import { ENTBILD } from '../../../../viz3/src/entwurf/entwurf_bild.js';
import { ENTFRAGEN } from '../../../../viz3/src/entwurf/entwurf_fragen.js';
import { ENTMUSTER } from '../../../../viz3/src/entwurf/entwurf_muster.js';
import { ENTWMOTOR } from '../../../../viz3/src/grund/entwuerfe/entw_motor.js';
import { ARTENNEU } from '../../../../viz3/src/grund/klima/arten_neu.js';
import { RECHT } from '../../../../viz3/src/grund/klima/recht.js';
import { STANDORT } from '../../../../viz3/src/grund/klima/standort.js';
import pflanzen from '../../../../viz3/extra/pflanzen/dist/gartenplaner/pflanzen.json' with { type: 'json' };
import regeln from '../../../../viz3/extra/pflanzen/dist/gartenplaner/regeln.json' with { type: 'json' };
import gilden from '../../../../viz3/extra/pflanzen/dist/gartenplaner/gilden.json' with { type: 'json' };

GBIDEEN.dinge = GGDATEN;
const DB = GPMODEL.index({
    pflanzen: {
      ...pflanzen,
      arten: [...pflanzen.arten, ...ARTENNEU.arten.filter(a => !pflanzen.arten.some(p => p.id === a.id))],
    },
    regeln,
    gilden,
  }),
  r1 = v => Math.round(v * 10) / 10,
  r2 = v => Math.round(v * 100) / 100,
  de = (v, n = 1) => (Math.round(v * 10 ** n) / 10 ** n).toLocaleString('de-DE'),
  euro = v => (Math.round(v / (v < 1000 ? 10 : 100)) * (v < 1000 ? 10 : 100)).toLocaleString('de-DE') + ' €',
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  LAND = { 'Baden-Württemberg': 'BW', Bayern: 'BY', Berlin: 'BE', Brandenburg: 'BB', Bremen: 'HB', Hamburg: 'HH', Hessen: 'HE', 'Mecklenburg-Vorpommern': 'MV', Niedersachsen: 'NI', 'Nordrhein-Westfalen': 'NW', 'Rheinland-Pfalz': 'RP', Saarland: 'SL', Sachsen: 'SN', 'Sachsen-Anhalt': 'ST', 'Schleswig-Holstein': 'SH', Thüringen: 'TH' }, // prettier-ignore
  HIMMEL = { N: 0, NO: 45, O: 90, SO: 135, S: 180, SW: 225, W: 270, NW: 315 },
  ende = s => {
    console.error(s);
    process.exit(1);
  };

// ---------------------------------------------------------------- the plot ----------------------------------------------------------------
// what somebody writes down (metres, x to the right, y upwards) → the plot the engine reads (north up)
function lade(datei) {
  if (/^muster:/.test(datei)) {
    const s = ENTMUSTER.ort(datei.slice(7));
    return s ? { G: { name: datei.slice(7), wuensche: {} }, site: s, dreh: p => p, zurueck: p => p } : ende('Muster: ' + ENTMUSTER.ORTE.map(o => o.id).join(', ')); // prettier-ignore
  }
  let G;
  try {
    // (lines that begin with // are remarks)
    G = JSON.parse(fs.readFileSync(datei, 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  } catch (e) {
    ende(`${datei}: ${e.message}`);
  }
  const f = pruefeForm(G);
  if (f.length) ende('Das Grundstück ist noch nicht vollständig:\n- ' + f.join('\n- '));
  for (const [k, v] of Object.entries(G.wuensche || {})) {
    const F = ENTFRAGEN.FRAGEN.find(q => q.id === k);
    if (!F) console.error(`wuensche: „${k}“ fragt niemand. Es gibt ${ENTFRAGEN.FRAGEN.map(q => q.id).join(', ')}`);
    else for (const w of [].concat(v)) if (!F.opt.some(o => o.id === w)) console.error(`wuensche.${k}: „${w}“ kenne ich nicht, es gibt ${F.opt.map(o => o.id).join(', ')}`); // prettier-ignore
  }
  return { G, ...ort(G) };
}
function pruefeForm(G) {
  const F = [],
    punkte = (P, n) => Array.isArray(P) && P.length >= n && P.every(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])); // prettier-ignore
  if (!punkte(G.grenze, 3)) F.push('grenze: mindestens drei Ecken [x, y] in Metern, der Reihe nach');
  (G.haeuser || []).forEach((h, i) => punkte(h.grundriss, 3) || F.push(`haeuser[${i}].grundriss: Ecken [x, y] in Metern`)); // prettier-ignore
  if (punkte(G.grenze, 3)) {
    const m = Math.abs(GBFORM.inhalt(G.grenze));
    if (m < 15) F.push(`grenze: nur ${de(m)} m² – sind die Zahlen in Metern?`);
    if (m > 40000) F.push(`grenze: ${de(m, 0)} m² – sind die Zahlen in Metern?`);
    for (const [i, h] of (G.haeuser || []).entries())
      if (punkte(h.grundriss, 3) && !h.nachbar && !h.grundriss.some(q => GBFORM.drin(G.grenze, q[0], q[1]))) F.push(`haeuser[${i}] (${h.name || 'Haus'}) liegt außerhalb der Grenze. Ein Haus des Nachbarn gehört zu „nachbarn“`); // prettier-ignore
  }
  return F;
}
function ort(G) {
  const a = ((G.nord || 0) * Math.PI) / 180,
    [c, s] = [Math.cos(a), Math.sin(a)],
    p = q => [r2(q[0] * c + q[1] * s), r2(-q[0] * s + q[1] * c)],
    // … and back: what is said about a place is said in the numbers of the drawing
    zurueck = q => [r1(q[0] * c - q[1] * s), r1(q[0] * s + q[1] * c)],
    L = P => (P || []).map(p),
    rund = P => (GBFORM.inhalt(P) < 0 ? P.slice().reverse() : P),
    boundary = rund(L(G.grenze)),
    buildings = (G.haeuser || []).map((h, i) => ({ key: h.key || 'haus' + (i || ''), name: h.name || (i ? 'Nebenbau' : 'Haus'), foot: rund(L(h.grundriss)), h: h.hoehe || (i ? 3 : 7) })), // prettier-ignore
    doors = [];
  (G.haeuser || []).forEach((h, i) => {
    for (const t of h.tueren || []) {
      const q = p(t.an),
        F = buildings[i].foot;
      // the wall it is in, and the way out of it
      let b = null;
      F.forEach((u, k) => {
        const v = F[(k + 1) % F.length],
          l = weit(u, v) || 1,
          f = Math.max(0, Math.min(1, ((q[0] - u[0]) * (v[0] - u[0]) + (q[1] - u[1]) * (v[1] - u[1])) / l / l)),
          w = [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f],
          d = weit(w, q);
        if (!b || d < b.d) b = { d, w, n: [(v[1] - u[1]) / l, -(v[0] - u[0]) / l] };
      });
      if (GBFORM.drin(F, b.w[0] + b.n[0] * 0.3, b.w[1] + b.n[1] * 0.3)) b.n = b.n.map(z => -z);
      doors.push({ key: buildings[i].key, name: buildings[i].name, x: r2(b.w[0]), y: r2(b.w[1]), ax: r2(b.w[0] + b.n[0] * 1.3), ay: r2(b.w[1] + b.n[1] * 1.3), art: { terrasse: 'terrasse', tor: 'tor' }[t.art] || 'tuer' }); // prettier-ignore
    }
  });
  const K = GBFORM.kasten(boundary),
    m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2];
  let boden = null;
  // the lie of the land: so many centimetres a metre downwards to one side
  if (G.gefaelle && G.gefaelle.cm_je_m) {
    const g =
        ((typeof G.gefaelle.nach === 'number' ? G.gefaelle.nach : (HIMMEL[G.gefaelle.nach] ?? 180)) * Math.PI) / 180,
      x0 = Math.floor(K[0]) - 2,
      y0 = Math.floor(K[2]) - 2,
      nx = Math.ceil(K[1] + 2 - x0) + 1,
      ny = Math.ceil(K[3] + 2 - y0) + 1,
      z = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z.push(Math.round(-G.gefaelle.cm_je_m * ((x0 + i - m[0]) * Math.sin(g) + (y0 + j - m[1]) * Math.cos(g)))); // prettier-ignore
    boden = { x0, y0, schritt: 1, nx, ny, z };
  }
  const land = LAND[G.land] || G.land || 'DE',
    lage = G.ort || { lat: 51, lon: 10 },
    site = {
      v: 1, boundary, buildings, doors, land, boden,
      gate: G.tor ? p(G.tor) : null,
      lane: G.strasse ? L(G.strasse) : null,
      trees: (G.baeume || []).map(t => [...p(t.an), r2((t.krone || 4) / 2), t.hoehe || (t.krone || 4) * 1.4, t.art || 'laub']),
      busch: (G.straeucher || []).map(t => [...p(t.an), r2((t.breite || 2) / 2), t.hoehe || 2]),
      things: [], reserve: [],
      neigh: (G.nachbarn || []).map(P => L(P.grundriss || P)),
      fences: (G.zaeune || []).map(z => L(z.linie || z)),
      belag: (G.belag || []).map((b, i) => ({ id: 'alt' + i, art: b.art || 'terrasse', P: rund(L(b.flaeche)) })),
      wege: (G.wege || []).map((w, i) => ({ id: 'weg' + (i + 1), L: L(w.linie || w), b: w.breite || 1, belag: w.belag || 'platten' })),
      bach: G.bach ? { line: L(G.bach.linie || G.bach), w: G.bach.breite || 1.5 } : null,
      ort: lage,
      ...(G.boden ? { erde: typeof G.boden === 'string' ? { art: G.boden } : G.boden } : null),
      // (the hedge along the border runs through, and what the plan lays keeps off its line)
      ring: true,
      // a garden in a colony of allotments: true, or the colony's name
      ...(G.schrebergarten ? { kleingarten: { name: typeof G.schrebergarten === 'string' ? G.schrebergarten : '' } } : null),
    }; // prettier-ignore
  return { site, dreh: p, zurueck };
}
const INFO = G => {
  const Z = G.zeigen || {},
    { dreh } = ort(G);
  return Object.fromEntries(Object.entries(Z).map(([k, L]) => [k, (Array.isArray((L || [])[0]) ? L : [L]).map(dreh)]));
};
const grund = datei => {
  const X = lade(datei);
  X.info = X.G.grenze ? { zeichen: INFO(X.G) } : {};
  try {
    STANDORT.hier({ ort: { ...X.site.ort, bundesland: X.site.land } });
  } catch (e) {
    /* without the climate of the place: nothing is left out for it */
  }
  X.L = ENTWURF.lies(X.site, X.info);
  return X;
};

// ---------------------------------------------------------------- reading ----------------------------------------------------------------
const MUSTER = `// Alles in Metern. x nach rechts, y nach oben; der Nullpunkt ist frei. Zeilen mit // sind Bemerkungen.
{
  "name": "Garten Beispiel",
  "land": "Thüringen",
  // um wie viel Grad die Oberkante deiner Zeichnung im Uhrzeigersinn von Norden wegzeigt (0: oben ist Norden)
  "nord": 0,
  "grenze": [[0, 0], [16, 0], [16, 34], [0, 34]],
  "haeuser": [
    { "name": "Haus", "grundriss": [[3, 20], [13, 20], [13, 29], [3, 29]], "hoehe": 8,
      "tueren": [{ "an": [8, 20], "art": "terrasse" }, { "an": [8, 29], "art": "haustuer" }] }
  ],
  "tor": [8, 34],
  "strasse": [[-10, 36], [26, 36]],
  "nachbarn": [[[-9, 20], [-2, 20], [-2, 29], [-9, 29]], [[18, 20], [26, 20], [26, 29], [18, 29]]],
  "baeume": [{ "an": [13, 5], "krone": 6, "hoehe": 8, "art": "apfel" }],
  "straeucher": [],
  "belag": [{ "art": "terrasse", "flaeche": [[4, 17], [10, 17], [10, 20], [4, 20]] }],
  "wege": [{ "linie": [[8, 34], [8, 29]], "breite": 1.4 }],
  // "gefaelle": { "nach": "S", "cm_je_m": 6 },   "boden": "ton",   "bach": { "linie": [[0, 0], [16, 0]], "breite": 1.5 },
  // im Schrebergarten: "schrebergarten": true, oder der Name der Anlage; die Laube steht unter „haeuser“
  // was jemand am Ort gezeigt hat: kueche, eingang, blick, einblick, laut, nass, frei
  "zeigen": { "einblick": [[15.5, 12]] },
  // Antworten, soweit es welche gibt (node garten.mjs fragen)
  "wuensche": { "wer": ["kinder"], "wofuer": ["gemuese", "feuer"], "pflege": "mittel" }
}
`;
const antworten = (G, extra) => ({ ...(G.wuensche || {}), ...(extra || {}) });
function text(X) {
  const { G, L, site } = X,
    A = antworten(G),
    m2 = Math.abs(GBFORM.inhalt(site.boundary)),
    Z = [`# ${G.name || 'Das Grundstück'}`, '', `${de(m2, 0)} m² Grundstück, davon ${de(L.typ.garten, 0)} m² Garten${L.typ.garten < m2 * 0.98 ? ' vor der Gartentür' : ''}.`, '', '| Befund | Was daraus folgt |', '|---|---|']; // prettier-ignore
  for (const b of L.befund || []) Z.push(`| ${b.satz} | ${b.folge || ''} |`);
  const S = sonneText(X);
  Z.push('', '## Sonne an einem Tag im Mai', '', ...S, '', '## Ideen, die passen', '');
  for (const a of ENTWURF.liste(L, A).slice(0, 8)) Z.push(`- **${a.K.name}** (\`${a.K.id}\`, ${de(a.wert * 100, 0)} von 100): ${a.warum || a.K.satz || ''}`); // prettier-ignore
  if (KLEINGARTEN.gilt(site.kleingarten)) Z.push('', '## Was im Schrebergarten gilt', '', ...schreber(X).regeln.map(s => '- ' + s)); // prettier-ignore
  const offen = ENTFRAGEN.fuer(L).filter(f => A[f.id] === undefined);
  if (offen.length) Z.push('', '## Was noch niemand gesagt hat', '', ...offen.map(f => `- ${f.frage} ${f.opt.map(o => o.name).join(' · ')}`)); // prettier-ignore
  return Z.join('\n') + '\n';
}
// a garden in a colony of allotments: a third for fruit and vegetables, one hut, everything else is the club's to say
const LAUBE = X => X.site.buildings.filter(b => !/gewächshaus/i.test(b.name)).reduce((s, b) => s + Math.abs(GBFORM.inhalt(b.foot)), 0); // prettier-ignore
function schreber(X, D) {
  const m2 = Math.abs(GBFORM.inhalt(X.site.boundary)),
    heute = LAUBE(X),
    traegt = p => ((DB.byId.get(p.id) || {}).funktionen || []).includes('ertrag'),
    kreis = L => L.filter(traegt).reduce((s, p) => s + Math.PI * p.r * p.r, 0);
  return {
    m2,
    heute,
    regeln: [
      `Rund ein Drittel für Obst und Gemüse, hier ${de(m2 / 3, 0)} m² (BGH, III ZR 281/03; gemeint ist die Anlage im Ganzen).`,
      `Eine Laube, höchstens 24 m² mit überdachtem Sitzplatz (Bundeskleingartengesetz § 3 Abs. 2)${heute ? `; heute stehen ${de(heute)} m²` : ''}. Wohnen darf man darin nicht.`,
      'Hecken, Baumarten, Teich, Gewächshaus und Abstände regelt die Gartenordnung des Vereins, vor dem Bauen fragen.',
    ],
    ...(D && {
      ertrag: D.F.filter(f => f.art === 'kueche' || (f.art === 'beet' && /^(essbar|kraeuter|gemuese|beeren)$/.test(f.bepflanzung || ''))).reduce((s, f) => s + f.m2, 0) + kreis(D.baeume) + kreis(D.straeucher), // prettier-ignore
      dach: heute + D.bauten.reduce((s, b) => s + Math.abs(GBFORM.inhalt(b.P)), 0),
    }),
  };
}
const feld = (X, F, p) => {
  const k = F ? X.L.R.zelle(...X.L.R.lok(p[0], p[1])) : -1;
  return k >= 0 ? F[k] : null;
};
function sonneText(X) {
  const { L, site } = X,
    R = L.R,
    V = {};
  let n = 0;
  for (let k = 0; k < R.n; k++) {
    if (!L.frei[k]) continue;
    const s = L.sonne[k],
      f =
        s >= 6 ? 'sonnig (sechs Stunden und mehr)' : s >= 3 ? 'halbschattig (drei bis sechs)' : 'schattig (unter drei)';
    V[f] = (V[f] || 0) + 1;
    n++;
  }
  const Z = Object.entries(V).sort((a, b) => b[1] - a[1]).map(([w, z]) => `- ${de((100 * z) / n, 0)} % der freien Fläche ${w}`), // prettier-ignore
    bester = (F, was) => {
      let b = -1;
      // (where one could sit: in the garden, not at the street, not at the very fence)
      for (let k = 0; k < R.n; k++) if (L.frei[k] && L.gebiet[k] && L.gebiet[k] !== L.vorn && L.dG[k] > 1.5 && (b < 0 || F[k] > F[b] + 0.05)) b = k; // prettier-ignore
      if (b >= 0 && F[b] > 0.3)
        Z.push(`- ${was} bei [${X.zurueck(R.welt(...R.ort(b))).join(', ')}], ${de(F[b])} Stunden`);
    };
  bester(L.abend, 'Am längsten Abendsonne');
  bester(L.morgen, 'Am längsten Morgensonne');
  const t = site.doors.find(d => d.art === 'terrasse') || site.doors[0];
  if (t) Z.push(`- vor der Gartentür ${de(feld(X, L.sonne, [t.ax, t.ay]) || 0)} Stunden, davon am Abend ${de(feld(X, L.abend, [t.ax, t.ay]) || 0)}`); // prettier-ignore
  return Z;
}

// ---------------------------------------------------------------- designing ----------------------------------------------------------------
// the everyday name of what grows in a bed, its latin name, height, months
const beetArt = k => (BWARTEN.beet || {})[k] || null,
  kurz = s => String(s || '').replace(/ \(.*\)$/, '');
function art(k) {
  const a = GBARTEN[k] || {},
    q = beetArt(k),
    p = DB.byId.get(k) || DB.byId.get(k.replace(/_/g, '-')) || {},
    b = GPBLDATEN.BEETE[k] || [];
  return { name: kurz(GGPAPIERREIN.OHNE[k] || (q && q.name) || b[0] || p.name || k), latein: kurz(GGPAPIERREIN.LATEIN[k] || (q && q.latein) || p.art || ''), h: a.h || 0, bl: (a.zeit && a.zeit.bl) || [], farbe: a.fb || (a.farben && a.farben[0]) || b[6] || (q && q.farbe_bluete) || '' }; // prettier-ignore
}
// a design as plain data, as the sheets want it (gg/gg_papier_rein.js … gg_papier_blatt.js)
function daten(D, k, X, o = {}) {
  const { site, G } = X,
    I = k.idee,
    heute = new Date().getFullYear(),
    arten = {},
    dinge = [],
    offen = [],
    nach = {},
    rund = P => P.map(p => [r2(p[0]), r2(p[1])]);
  I.items.forEach((it, i) => {
    let B;
    try {
      B = GBBAU.build(it.typ, it.o);
    } catch (e) {
      return;
    }
    if (!B) return;
    const f = B.facts,
      ding = it.typ === 'ding' && it.o.moebel && it.o.moebel[0] ? GGDATEN.byId.get(it.o.moebel[0].d) : null,
      S = GBLISTE.summe(B),
      A = (B.extra && B.extra.arten) || (B.info && B.info.arten) || null,
      q = { id: i + 1, typ: it.typ, name: ding ? ding.name : f.name, gruppe: GGTEILE.titel({ art: 'bau', typ: it.typ, name: f.name, ding, gruppe: (GBKAT.typ(it.typ) || {}).gruppe }), kind: f.kind, P: rund(GBREGELN.grundriss({ ...it, id: i + 1 }, B)), m2: r2(f.grund || B.o.w * B.o.d), w: B.o.w, d: B.o.d, h: f.first || 0, jahr: heute, fertig: false, eur: Math.round(S.alles || 0), eigen: Math.round(S.eigen ?? S.alles ?? 0), std: GBPROJ.arbeit(B) }; // prettier-ignore
    if (f.flaeche) q.flaeche = true;
    if (f.linie) q.linie = true;
    if (f.lang) q.lang = r2(f.lang);
    if (f.breit) q.breit = r2(f.breit);
    const e = it.o && it.o.erd;
    if (e) q.erde = { ab: e.ab || 0, auf: e.auf || 0, hoch: Math.max(0, ...(e.mauer || []).map(m => m.hoch || 0)), lang: r2((e.mauer || []).reduce((s, m) => s + (m.lang || 0), 0)) }; // prettier-ignore
    if (A && !Array.isArray(A)) {
      q.arten = { ...A };
      for (const a of Object.keys(A)) arten[a] = arten[a] || art(a);
    }
    dinge.push(q);
    offen.push(B);
    const s = GGPAPIERBAU.schritt(q);
    (nach[s] || (nach[s] = [])).push(B);
  });
  const gehoelze = I.pflanzen.map(q => {
      const p = DB.byId.get(q.id);
      if (!p) return null;
      const g = GPMODEL.sizeAt(p, 999, GPMODEL.seedOf(q));
      return { key: p.id, name: p.name + (p.sorte ? ` ‚${p.sorte}‘` : ''), latein: p.art || '', wuchs: /kraut|boden|wurzel/.test(p.schicht || '') ? 'kraut' : /baum/.test(p.schicht || '') && p.form !== 'strauch' ? 'baum' : 'strauch', x: r2(q.x), y: r2(q.y), h: r2(g.H), w: r2(g.W), bl: p.bluete || null, ernte: (p.ernte && p.ernte.monate) || null, pflanz: p.pflanzzeit || null, immer: p.laub === 'immergruen', eur: Math.round(GBPROJ.pflanzEur(p)), jahr: heute, fest: false }; // prettier-ignore
    }).filter(Boolean), // prettier-ignore
    eur = dinge.reduce((s, d) => s + d.eur, 0) + gehoelze.reduce((s, g) => s + g.eur, 0),
    recht = (() => {
      try {
        return GBIDEEN.pruefe({ items: I.items, pflanzen: I.pflanzen }, site, DB, {}).filter(
          w => !w.ok && w.lvl === 'warn'
        );
      } catch (e) {
        return [];
      }
    })();
  return {
    name: G.name || 'Garten',
    entwurf: o.nr || 'A',
    titel: k.name,
    tag: new Date().toISOString().slice(0, 10),
    grenze: rund(site.boundary),
    haus: [...site.buildings.map(b => ({ name: b.name, nachbar: false, weg: false, h: b.h, P: rund(b.foot) })), ...(site.neigh || []).map(P => ({ name: '', nachbar: true, weg: false, h: 6, P: rund(P) }))], // prettier-ignore
    alt: { flaechen: (site.belag || []).map(b => ({ art: b.art, P: rund(b.P) })), wege: (site.wege || []).map(w => ({ L: rund(w.L), b: w.b })) }, // prettier-ignore
    baeume: site.trees.map(t => [...t.slice(0, 5), false]),
    dinge,
    gehoelze,
    arten,
    einkauf: GBEINKAUF.zusammen(offen, { mehr: [] }),
    bestellen: Object.fromEntries(Object.entries(nach).map(([s, L]) => [s, GBEINKAUF.zusammen(L).gruppen.filter(g => !/^(erd|klein|umbau)$/.test(g.id)).flatMap(g => g.zeilen).filter(z => z.eur >= 25).sort((a, b) => b.eur - a.eur).slice(0, 6).map(z => ({ was: z.was, menge: z.menge, einheit: z.einheit }))])), // prettier-ignore
    idee: { name: k.name, satz: k.satz, warum: (k.gruende || []).map(q => ({ was: q.was, m2: q.m2, satz: q.satz })) },
    jahre: [],
    umbau: [],
    heute,
    leute: o.leute || 2,
    summe: { eur, eigen: eur, std: dinge.reduce((s, d) => s + d.std, 0) },
    hinweise: recht.slice(0, 12).map(w => ({ lv: 'warn', kopf: w.text, grund: '', wo: [] })),
    hoehen: [],
    quellen: [],
    amt: 'das Bauamt',
  };
}
function mappe(d, D) {
  const E = GGPAPIERBLATT.entwurf(d),
    url = s => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64'),
    B = E.plan && E.plan.B,
    // the same drawing, cut to the box of the sheet
    platt = B && ENTBILD.plan(D, { b: 1400, namen: false, umfeld: 14 }).replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, `viewBox="${[B.x0, -B.y1, B.x1 - B.x0, B.y1 - B.y0].map(r2).join(' ')}" width="1400" height="${Math.round((1400 * (B.y1 - B.y0)) / (B.x1 - B.x0))}"`), // prettier-ignore
    h = GGPAPIERBLATT.heft(d, E, { titel: url(ENTBILD.plan(D, { b: 1400, namen: false, umfeld: 1.5, form: 210 / 172 })), ...(platt ? { plan: url(platt) } : null) }, {}); // prettier-ignore
  // (in the planner the page that opens it breaks the sheets; here the document does it itself)
  return { html: h.replace('</body>', `<script>(${GGPAPIERBLATT.umbruch.toString()})(document)</script></body>`), E };
}
// the best first, and then what is furthest from it: another language of form, another middle, other plants. Three times the same garden is no choice
const anders = (a, b) => {
  const [p, q] = [a.K, b.K],
    [m, n] = [p.mitte || {}, q.mitte || {}];
  return (p.sprache !== q.sprache ? 1 : 0) + (m.art !== n.art || Math.abs((m.anteil || 0) - (n.anteil || 0)) > 0.09 ? 0.6 : 0) + (((p.pflanz || {}).sonne || [])[0] !== ((q.pflanz || {}).sonne || [])[0] ? 0.4 : 0) + ((p.pflanz || {}).hecke !== (q.pflanz || {}).hecke ? 0.3 : 0) + ((p.raeume || [])[0] !== (q.raeume || [])[0] ? 0.4 : 0); // prettier-ignore
};
function wahl(L, n) {
  const W = L.slice(0, 1);
  while (W.length < Math.min(n, L.length)) {
    let best = null;
    L.forEach((D, i) => {
      if (W.includes(D)) return;
      const w = 0.35 * Math.min(...W.map(q => anders(q, D))) - 0.05 * i;
      if (!best || w > best.w) best = { w, D };
    });
    W.push(best.D);
  }
  return W;
}
function entwerfen(datei, o) {
  const X = grund(datei),
    A = antworten(X.G),
    H = ENTWMOTOR.haken(X.site, DB),
    aus = o.aus || 'entwurf',
    n = +o.n || 3;
  let L = null;
  const g = ENTWURF.alle(X.L, A, { ...H, nur: o.idee });
  for (let s = g.next(); ; s = g.next()) {
    L = s.done ? s.value : L;
    if (s.done) break;
  }
  if (!L || !L.length) ende(o.idee ? `„${o.idee}“ passt nicht auf dieses Grundstück. Was passt: node garten.mjs lesen ${datei}` : 'Für dieses Grundstück ist kein Entwurf herausgekommen.'); // prettier-ignore
  const W = wahl(L, n);
  fs.mkdirSync(aus, { recursive: true });
  const Z = [text(X), ''],
    karten = [];
  fs.writeFileSync(path.join(aus, 'heute.svg'), ENTBILD.heute(X.L, { b: 900 }));
  W.forEach((D, i) => {
    const k = ENTWMOTOR.karte(D, X.site),
      name = `${i + 1}-${k.id}`,
      d = daten(D, k, X, { nr: 'ABCDEFGH'[i], leute: +o.leute || 2 }),
      { html, E } = mappe(d, D),
      P = GGPAPIERBAU.plan(d, E.Z),
      bild = ENTBILD.plan(D, { b: 1300, beetnamen: true });
    fs.writeFileSync(path.join(aus, name + '.svg'), bild);
    fs.writeFileSync(path.join(aus, name + '-mappe.html'), html);
    const z = D.guete.zahlen,
      G2 = [...d.gehoelze.reduce((m, q) => m.set(q.name, { ...q, n: (m.get(q.name) || { n: 0 }).n + 1 }), new Map()).values()].sort((a, b) => b.h - a.h), // prettier-ignore
      ST = d.dinge.filter(q => q.arten).reduce((m, q) => (Object.entries(q.arten).forEach(([a, v]) => (m[a] = (m[a] || 0) + v)), m), {}); // prettier-ignore
    fs.writeFileSync(path.join(aus, name + '.json'), JSON.stringify({ name: k.name, id: k.id, satz: k.satz, passt: k.warum, punkte: k.punkte, raeume: k.gruende, zahlen: z, stundenWoche: k.stunden, kosten: d.summe, zeit: P && P.satz, gehoelze: G2.map(q => ({ name: q.name, latein: q.latein, stueck: q.n, hoch: q.h, breit: q.w })), stauden: Object.entries(ST).sort((a, b) => b[1] - a[1]).map(([a, v]) => ({ name: art(a).name, latein: art(a).latein, stueck: v })) }, null, 1)); // prettier-ignore
    karten.push({
      name: k.name,
      satz: k.satz,
      passt: k.warum,
      d,
      k,
      P,
      bild: ENTBILD.plan(D, { b: 620, fragment: 'v' + i }),
    });
    Z.push(`## ${i + 1}. ${k.name}`, '', k.satz, '', `Passt, weil: ${k.warum || '–'}`, '', `Rund ${euro(d.summe.eur)} Material und Pflanzen, etwa ${de(d.summe.std, 0)} Stunden Eigenarbeit, danach rund ${de(k.stunden)} Stunden Pflege in der Woche. ${P ? P.satz : ''} (alles geschätzt)`, '', '| Raum | m² | Warum dort |', '|---|---|---|', ...(k.gruende || []).map(q => `| ${q.was} | ${q.m2 ? de(q.m2, 0) : ''} | ${q.satz} |`), '', `Dateien: \`${name}.svg\` (Plan), \`${name}-mappe.html\` (alles zum Drucken, ${E.B ? E.B.length + ' Blätter' : 'A4'}), \`${name}.json\` (Zahlen)`, ''); // prettier-ignore
  });
  fs.writeFileSync(path.join(aus, 'vergleich.html'), vergleich(X, karten));
  fs.writeFileSync(path.join(aus, 'bericht.md'), Z.join('\n'));
  console.log(Z.join('\n') + `\nAlles liegt in ${path.resolve(aus)}. Zum Ansehen: vergleich.html`);
}
const vergleich = (X, K) => `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${X.G.name || 'Garten'}: Entwürfe</title>
<style>body{margin:0;padding:24px;background:#eceee8;color:#23241f;font:15px/1.45 system-ui,sans-serif}h1{font-size:24px;margin:0 0 16px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:20px}section{background:#f7f8f3;border-radius:14px;padding:16px}svg{width:100%;height:auto;border-radius:8px}h2{font-size:18px;margin:12px 0 4px}p{margin:0 0 8px}dl{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;margin:0}dt{color:#666a61}</style>
<h1>${X.G.name || 'Garten'}</h1><main>${K.map(q => `<section>${q.bild}<h2>${q.name}</h2><p>${q.satz}</p><p>${q.passt || ''}</p><dl><dt>Material</dt><dd>${euro(q.d.summe.eur)}</dd><dt>Eigenarbeit</dt><dd>${de(q.d.summe.std, 0)} Stunden</dd><dt>Pflege</dt><dd>${de(q.k.stunden)} Stunden in der Woche</dd></dl></section>`).join('')}</main></html>`; // prettier-ignore

// ---------------------------------------------------------------- a bed ----------------------------------------------------------------
const STILWAHL = {
  sonne: { trocken: ['kiesgarten', 'steingarten', 'kraeuter', 'praerie'], frisch: ['stauden', 'falter', 'graeser', 'weiss', 'rosen', 'bauern'], feucht: ['feucht'] },
  halbschatten: { trocken: ['waldboden'], frisch: ['schatten'], feucht: ['schatten'] },
  schatten: { trocken: ['waldboden'], frisch: ['schatten'], feucht: ['schatten'] },
}; // prettier-ignore
const M12 = ['Jan', 'Feb', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  MONATE = L => ((L || []).length ? (Array.isArray(L[0]) ? L : [L]).map(([a, b]) => (a === b ? M12[a - 1] : `${M12[a - 1]} bis ${M12[b - 1]}`)).join(', ') : ''); // prettier-ignore
function bluehzeit(a) {
  const L = (a.bl || []).filter(q => q !== null && q !== undefined);
  if (!L.length) return '';
  // (days of the year or months, as the list has them)
  const m = v => (v > 12 ? Math.min(12, Math.max(1, Math.ceil(v / 30.44))) : Math.round(v)),
    P = Array.isArray(L[0]) ? L.map(q => [m(q[0]), m(q[1])]) : [[m(L[0]), m(L[L.length - 1])]];
  return MONATE(P);
}
function beet(o) {
  const l = o.licht || 'sonne',
    b = o.boden || 'frisch',
    wahl =
      (STILWAHL[l] || ende('--licht sonne, halbschatten oder schatten'))[b] ||
      ende('--boden trocken, frisch oder feucht'),
    alle = Object.keys(GBPFLANZUNG.STILE),
    stile = o.stil ? [].concat(o.stil.split(',')) : wahl.filter(s => alle.includes(s)).slice(0, +o.n || 2);
  if (stile.some(s => !alle.includes(s))) ende('Stile: ' + alle.join(', '));
  let P;
  if (o.umriss) P = JSON.parse(o.umriss).map(q => [q[0], q[1], 1]);
  else {
    const m2 = +o.m2 || 10,
      d = Math.min(+o.tief || Math.min(2.2, Math.sqrt(m2)), m2);
    P = [[0, 0, 1], [m2 / d, 0, 1], [m2 / d, d, 1], [0, d, 1]]; // prettier-ignore
  }
  const m2 = Math.abs(GBFORM.inhalt(P)),
    Z = [];
  for (const s of stile) {
    const r = GBPFLANZUNG.beet(P, s, { k: +o.saat || 7 }),
      N = {};
    for (const q of Array.isArray(r) ? r : r.pflanzen || r.P || []) N[q.a || q.art || q.id || q[2]] = (N[q.a || q.art || q.id || q[2]] || 0) + 1; // prettier-ignore
    const E = Object.entries(r.arten && !Array.isArray(r.arten) ? r.arten : N)
        .map(([k, n]) => ({ k, n, ...art(k) }))
        .sort((a, b) => b.h - a.h || b.n - a.n),
      n = E.reduce((q, e) => q + e.n, 0);
    Z.push(`## ${GBPFLANZUNG.STILE[s].name || s} (\`${s}\`), ${de(m2)} m²`, '', `${n} Pflanzen, ${de(n / m2)} je m², Zwiebeln mitgezählt.`, '', '| Pflanze | Stück | hoch | blüht |', '|---|---|---|---|', ...E.map(e => `| ${e.name}${e.latein ? ` *${e.latein}*` : ''} | ${e.n} | ${e.h ? de(e.h, 2) + ' m' : ''} | ${bluehzeit(e)} |`), ''); // prettier-ignore
  }
  console.log(Z.join('\n'));
}

// ---------------------------------------------------------------- plants, law ----------------------------------------------------------------
function sucht(o) {
  const [h0, h1] = String(o.hoehe || '0-99').split('-').map(v => +String(v).replace(',', '.')), // prettier-ignore
    land = LAND[o.land] || o.land,
    L = DB.list.filter(p => {
      const g = GPMODEL.finalSize ? GPMODEL.finalSize(p, 0.5) : { h: 0, w: 0 };
      return (
        (!o.licht || (p.licht || []).includes(o.licht)) &&
        (!o.schicht || new RegExp(o.schicht).test(p.schicht || '')) &&
        (!o.name || new RegExp(o.name, 'i').test(p.name + ' ' + (p.art || '') + ' ' + p.id)) &&
        (!o.boden || !p.boden || JSON.stringify(p.boden).includes(o.boden)) &&
        (!o.monat || (p.bluete && GPMODEL.inMonths(+o.monat, p.bluete))) &&
        (!o.ungiftig || !(GPGIFT.von && GPGIFT.von(p.id))) &&
        g.h >= h0 &&
        g.h <= h1
      );
    });
  console.log(`${L.length} von ${DB.list.length} Pflanzen\n\n| Pflanze | hoch × breit | Licht | blüht | ${land ? 'Abstand zur Grenze' : 'Schicht'} |\n|---|---|---|---|---|`); // prettier-ignore
  for (const p of L.slice(0, +o.n || 40)) {
    const g = GPMODEL.finalSize(p, 0.5),
      r = land && RECHT.abstand(land, p.nachbarrecht, { hoehe: g.h }),
      gift = GPGIFT.von && GPGIFT.von(p.id);
    console.log(`| ${p.name}${p.sorte ? ` ‚${p.sorte}‘` : ''} *${p.art || ''}* \`${p.id}\`${gift ? ' (giftig)' : ''} | ${de(g.h)} × ${de(g.w)} m | ${(p.licht || []).join(', ')} | ${p.bluete ? MONATE(p.bluete) : ''} | ${land ? (r ? (r.kein ? 'keiner vorgeschrieben' : de(r.m, 2) + ' m') : 'nicht bekannt') : p.schicht || ''} |`); // prettier-ignore
  }
}
function recht(o) {
  const land = LAND[o.land] || o.land;
  if (!RECHT.LAENDER.some(l => (l.id || l.k || l.land || l) === land)) ende('--land: ' + Object.entries(LAND).map(([n, k]) => `${k} (${n})`).join(', ')); // prettier-ignore
  const Z = [`# Abstände in ${Object.keys(LAND).find(n => LAND[n] === land)}`, '', 'Geschätzt wird hier nichts, gelesen aus dem Nachbarrecht und der Bauordnung des Landes. Verbindlich antwortet die Gemeinde oder das Bauamt.', '']; // prettier-ignore
  if (o.pflanze) {
    const p = DB.byId.get(o.pflanze) || DB.list.find(q => new RegExp(o.pflanze, 'i').test(q.name));
    if (!p) ende('Diese Pflanze kenne ich nicht: node garten.mjs pflanzen --name …');
    const g = GPMODEL.finalSize(p, 0.5),
      h = +o.hoehe || g.h,
      r = RECHT.abstand(land, p.nachbarrecht, { hoehe: h });
    Z.push(`- ${p.name}, ${de(h)} m hoch: ${r ? (r.kein ? 'kein Abstand vorgeschrieben' : `${de(r.m, 2)} m vom Stamm zur Grenze`) : 'nicht bekannt'}${r && r.text ? '. ' + r.text : ''}${r && r.paragraf ? ` (${r.paragraf})` : ''}`); // prettier-ignore
  }
  for (const h of o.hoehe && !o.pflanze ? [+o.hoehe] : [1.2, 1.8, 2.5]) {
    const r = RECHT.hecke(land, h);
    if (r) Z.push(`- Hecke, ${de(h)} m hoch: ${r.kein ? 'kein Abstand vorgeschrieben' : `${de(r.m, 2)} m${r.seite ? ', gemessen von ihrer Seite' : ''}`}${r.paragraf ? ` (${r.paragraf})` : ''}`); // prettier-ignore
  }
  const b = RECHT.grenzbau(land);
  if (b) Z.push(`- Gebäude halten mindestens ${de(b.min)} m; kleine ohne Aufenthaltsraum dürfen an die Grenze, wenn ihre Wand höchstens ${de(b.wand)} m hoch ist${b.laenge ? ` und ${de(b.laenge)} m lang` : ''}`); // prettier-ignore
  console.log(Z.join('\n'));
}

// ---------------------------------------------------------------- what somebody has drawn: check and draw ----------------------------------------------------------------
// entwurf: { flaechen: [{ art, name, P, belag }], wege: [{ linie, breite, belag }], bauten: [{ name, P, hoehe }], baeume: [{ an, krone, hoehe, name, id }], straeucher: […], hecken: [{ linie, breite, hoehe }] }
const ART = { terrasse: 1, platz: 1, rasen: 1, wiese: 1, beet: 1, gehoelz: 1, kueche: 1, gemuese: 'kueche', wasser: 1, teich: 'wasser', spiel: 1, hof: 1, stell: 1, obst: 1, hain: 1, vorgarten: 1 }, // prettier-ignore
  OFFEN = /^(rasen|wiese)$/,
  GRUEN = /^(beet|gehoelz|vorgarten|hain|obst)$/,
  FEST = /^(terrasse|platz|hof|stell)$/,
  RAUM = /^(terrasse|platz|kueche|spiel|hof|wasser)$/,
  // metres to the edge, positive outside
  aussen = (P, x, y) => -GBFORM.abstand(P, x, y);
// every bed of one's own design gets its plants: the kind it was given („bepflanzung“), or what suits the light that falls on it. What lies on top of a bed stays free
const TON = ['#5f8f4f', '#6f9a5c', '#4c7a42', '#7fa86a'];
function bepflanzen(X, F, wege) {
  const { L } = X,
    tuffs = [],
    beete = [],
    oben = (x, y) => (wege.some(w => w.dicht.some((a, i) => i && abstandStrecke([x, y], w.dicht[i - 1], a) <= w.b / 2)) ? null : F.filter(f => GBFORM.drin(f.P.map(p => [p[0], p[1]]), x, y)).pop()); // prettier-ignore
  for (const f of F) {
    if (f.art === 'gehoelz' || f.art === 'vorgarten') {
      for (const q of GBFORM.streu(f.P, 0.8, f.nr, 0.1).slice(0, 400)) if (oben(q[0], q[1]) === f) tuffs.push([q[0], q[1], 0.3 + 0.16 * q[2], TON[Math.floor(q[2] * 97) % 4], 0.55]); // prettier-ignore
      continue;
    }
    if (f.art !== 'beet') continue;
    const h = feld(X, L.sonne, GBFORM.mitte(f.P)) ?? 6,
      stil = GBPFLANZUNG.STILE[f.bepflanzung] ? f.bepflanzung : h >= 5 ? 'stauden' : 'schatten',
      n = {};
    for (const q of GBPFLANZUNG.beet(f.P, stil, { k: 7 + f.nr }).pflanzen) {
      if (oben(q.x, q.y) !== f) continue;
      const a = art(q.art);
      n[q.art] = (n[q.art] || 0) + 1;
      tuffs.push([q.x, q.y, Math.max(0.12, Math.min(0.42, (q.d || 0.4) * 0.45)), a.farbe || TON[q.k % 4], 0.85]);
    }
    beete.push({ f, stil, n });
  }
  return { tuffs, beete };
}
function eigen(X) {
  const E = X.G.entwurf || ende('In der Datei fehlt „entwurf“ (Muster: node garten.mjs probe --mit-entwurf)'),
    { dreh } = ort(X.G),
    L = P => P.map(dreh),
    F = [],
    fehlt = [];
  let nr = 1;
  for (const f of E.flaechen || []) {
    const a = ART[f.art] === 1 ? f.art : ART[f.art];
    if (!a) fehlt.push(`Fläche „${f.name || f.art}“: art ist eine von ${Object.keys(ART).join(', ')}`);
    else F.push({ id: f.id || a, nr: nr++, art: a, name: f.name || '', P: L(f.P).map(p => (f.rund ? p : [...p, 1])), belag: f.belag, bepflanzung: f.bepflanzung, m2: r2(Math.abs(GBFORM.inhalt(L(f.P)))) }); // prettier-ignore
  }
  const wege = (E.wege || []).map(w => ({ id: 'weg', nr: nr++, art: 'weg', name: w.name || '', dicht: L(w.linie), b: w.breite || 1, belag: w.belag || 'kies' })); // prettier-ignore
  if (fehlt.length) ende(fehlt.join('\n'));
  const { tuffs, beete } = bepflanzen(X, F, wege);
  return { K: { id: 'eigen', name: E.name || 'Eigener Entwurf' }, L: X.L, flaechen: [...F, ...wege], beete: [], tuffs, bepflanzt: beete, F, wege,
    hecken: (E.hecken || []).map(h => ({ art: 'hecke', L: L(h.linie), dicht: L(h.linie), b: h.breite || 0.8, h: h.hoehe || 1.6 })),
    baeume: (E.baeume || []).map(t => ((q, p) => ({ x: q[0], y: q[1], r: (t.krone || (p ? GPMODEL.finalSize(p, 0.5).w : 4)) / 2, h: t.hoehe || (p ? GPMODEL.finalSize(p, 0.5).h : 6), id: t.id, name: t.name || (p && p.name) || 'Baum' }))(dreh(t.an), DB.byId.get(t.id))),
    straeucher: (E.straeucher || []).map(t => ((q, p) => ({ x: q[0], y: q[1], r: (t.breite || (p ? GPMODEL.finalSize(p, 0.5).w : 2)) / 2, h: t.hoehe || (p ? GPMODEL.finalSize(p, 0.5).h : 2), id: t.id, name: t.name || (p && p.name) || 'Strauch' }))(dreh(t.an), DB.byId.get(t.id))),
    bauten: (E.bauten || []).map(b => ({ name: b.name || 'Bau', P: L(b.P), h: b.hoehe || 2.5, heizt: !!b.heizt })) }; // prettier-ignore
}
function pruefen(datei, o) {
  const X = grund(datei),
    D = eigen(X),
    { site, L } = X,
    R = L.R,
    A = antworten(X.G),
    H = ENTWMOTOR.haken(site, DB),
    gut = [],
    schlecht = [],
    ck = (ok, was, wie) => (ok ? gut : schlecht).push(`${was}${wie ? ': ' + wie : ''}`),
    zelle = new Int16Array(R.n),
    P2 = f => f.P.map(p => [p[0], p[1]]);
  // every spot of the free ground belongs to one thing
  let frei = 0,
    ohne = 0,
    doppelt = 0;
  const m2 = {},
    unter = new Map();
  for (let k = 0; k < R.n; k++) {
    if (!L.innen[k] || !L.frei[k]) continue;
    frei++;
    const w = R.welt(...R.ort(k)),
      T = D.F.filter(f => GBFORM.drin(P2(f), w[0], w[1])),
      weg = D.wege.find(q => q.dicht.some((a, i) => i && GBFORM.strecke ? false : i && abstandStrecke(w, q.dicht[i - 1], a) <= q.b / 2)), // prettier-ignore
      bau = D.bauten.find(b => GBFORM.drin(b.P, w[0], w[1])),
      hecke = D.hecken.find(h => h.dicht.some((a, i) => i && abstandStrecke(w, h.dicht[i - 1], a) <= h.b / 2));
    const art = weg ? 'weg' : bau ? 'bau' : T.length ? T[T.length - 1].art : hecke ? 'gehoelz' : '';
    if (!art) ohne++;
    else m2[art] = (m2[art] || 0) + 1;
    zelle[k] = art ? 1 : 0;
    const G = T.filter(f => RAUM.test(f.art));
    if (G.length > 1) {
      doppelt++;
      const n = G.map(f => f.name || f.art).sort().join(' und '); // prettier-ignore
      unter.set(n, (unter.get(n) || 0) + 1);
    }
  }
  const q = R.q * R.q,
    anteil = re =>
      (100 *
        Object.entries(m2)
          .filter(([a]) => re.test(a))
          .reduce((s, [, n]) => s + n, 0)) /
      Math.max(1, frei),
    zahl = v => de(v, 0) + ' %';
  ck(
    ohne / frei <= 0.03,
    'Jede Fläche hat eine Aufgabe',
    `${zahl(100 - (100 * ohne) / frei)} verteilt, 97 % sind das Ziel`
  );
  ck(
    anteil(OFFEN) >= 15 && anteil(OFFEN) <= 50,
    'Offene Mitte',
    `Rasen und Wiese ${zahl(anteil(OFFEN))}, gut sind 17 bis 50 %`
  );
  ck(anteil(GRUEN) >= 22 && anteil(GRUEN) <= 55, 'Pflanzung', `${zahl(anteil(GRUEN))}, gut sind 22 bis 44 % (bei viel Zeit bis 50)`); // prettier-ignore
  ck(anteil(FEST) + anteil(/^(weg|bau)$/) <= 27, 'Regen', `${zahl(anteil(FEST) + anteil(/^(weg|bau)$/))} befestigt, höchstens 27 %`); // prettier-ignore
  for (const [n, z] of unter) if (z * q > 0.3) ck(false, 'Zwei Dinge auf einer Stelle', `${n}, ${de(z * q)} m²`);
  // nothing over the border, nothing in the house
  const alles = [...D.F.map(f => [f.name || f.art, P2(f)]), ...D.bauten.map(b => [b.name, b.P])];
  for (const [n, P] of alles) {
    const raus = P.filter(p => !GBFORM.drin(site.boundary, p[0], p[1]) && aussen(site.boundary, p[0], p[1]) > 0.06);
    if (raus.length) ck(false, 'Über der Grenze', `${n} bei [${X.zurueck(raus[0]).join(', ')}]`);
    const h = site.buildings.find(b => P.some(p => GBFORM.drin(b.foot, p[0], p[1]) && aussen(b.foot, p[0], p[1]) < -0.15) || GBFORM.drin(P, ...GBFORM.mitte(b.foot))); // prettier-ignore
    if (h) ck(false, 'Im Haus', `${n} ragt in „${h.name}“`);
  }
  // every room has its way, and every way is wide enough
  const nah = f => D.wege.some(w => w.dicht.some((a, i) => i && proben(w.dicht[i - 1], a).some(p => Math.abs(aussen(P2(f), p[0], p[1])) <= w.b / 2 + 0.5 || GBFORM.drin(P2(f), p[0], p[1])))) || D.F.some(g => g !== f && (OFFEN.test(g.art) || /^(terrasse|platz)$/.test(g.art)) && P2(f).some(p => aussen(P2(g), p[0], p[1]) < 0.4)); // prettier-ignore
  for (const f of D.F.filter(f => RAUM.test(f.art))) if (!nah(f)) ck(false, 'Ohne Weg', `${f.name || f.art} ist nicht zu erreichen`); // prettier-ignore
  for (const w of D.wege) if (w.b < 0.4) ck(false, 'Weg zu schmal', `${w.name || 'Weg'} ${de(w.b, 2)} m`);
  if (!D.F.some(f => RAUM.test(f.art) && !nah(f))) gut.push('Jeder Raum ist zu erreichen');
  // the terrace, the second place, the vegetables: size and sun
  const mittel = (f, S) => {
      let s = 0,
        n = 0;
      for (let k = 0; k < R.n; k++) {
        const w = R.welt(...R.ort(k));
        if (GBFORM.drin(P2(f), w[0], w[1])) (n++, (s += S[k]));
      }
      return n ? s / n : 0;
    },
    tief = f => {
      let b = 0;
      const K = GBFORM.kasten(P2(f));
      for (let x = K[0]; x <= K[1]; x += 0.2) for (let y = K[2]; y <= K[3]; y += 0.2) if (GBFORM.drin(P2(f), x, y)) b = Math.max(b, -aussen(P2(f), x, y)); // prettier-ignore
      return 2 * b;
    },
    T = D.F.find(f => f.art === 'terrasse');
  ck(!!T && tief(T) >= 2.85, 'Terrasse', T ? `${de(T.m2)} m², an der schmalsten Stelle ${de(tief(T))} m tief, 2,90 sind nötig` : 'fehlt'); // prettier-ignore
  for (const f of D.F.filter(f => f.art === 'kueche')) ck(mittel(f, L.sonne) >= 6, 'Sonne fürs Gemüse', `${f.name || 'Küchengarten'} ${de(mittel(f, L.sonne))} Stunden im Mai, sechs sind nötig`); // prettier-ignore
  const sitz = D.F.filter(f => f.art === 'platz'),
    abends = [...(T ? [T] : []), ...sitz].map(f => mittel(f, L.abend));
  ck(sitz.length > 0, 'Ein Ziel im Garten', sitz.length ? sitz.map(f => f.name || 'Platz').join(', ') : 'es gibt keinen Platz, zu dem man geht'); // prettier-ignore
  if (abends.length) ck(Math.max(...abends) >= 1.5, 'Abendsonne', `am besten Platz ${de(Math.max(...abends))} Stunden, zwei sind schön`); // prettier-ignore
  // distances: the law of the state for what grows, three metres for what one sits or heats in
  for (const t of [...D.baeume, ...D.straeucher]) {
    const p = DB.byId.get(t.id),
      soll = H.abstand(t.h, 'baum', p ? t.id : undefined),
      ist = -aussen(site.boundary, t.x, t.y);
    if (ist < soll - 0.02) ck(false, 'Zu nah an der Grenze', `${t.name} ${de(Math.max(0, ist), 2)} m, nötig sind ${de(soll, 2)} m`); // prettier-ignore
  }
  for (const h of D.hecken) {
    const soll = H.abstand(h.h, 'hecke', undefined, h.b),
      ist = Math.min(...h.dicht.map(p => -aussen(site.boundary, p[0], p[1])));
    if (ist < soll - 0.02) ck(false, 'Hecke zu nah an der Grenze', `${de(h.h)} m hoch, Mitte ${de(ist, 2)} m, nötig sind ${de(soll, 2)} m`); // prettier-ignore
  }
  for (const b of D.bauten) {
    const ist = Math.min(...b.P.map(p => -aussen(site.boundary, p[0], p[1])));
    if (b.heizt && ist < 2.98) ck(false, 'Bau zu nah an der Grenze', `${b.name} ${de(ist, 2)} m, 3 m sind nötig, wenn man darin sitzt oder heizt`); // prettier-ignore
  }
  // in a colony of allotments its own law
  if (KLEINGARTEN.gilt(site.kleingarten)) {
    const S = schreber(X, D);
    ck(S.ertrag >= S.m2 / 3 - 1, 'Obst und Gemüse', `${de(S.ertrag, 0)} m² von ${de(S.m2, 0)}, ein Drittel sind ${de(S.m2 / 3, 0)}`); // prettier-ignore
    ck(S.dach <= 24.05, 'Laube', `${de(S.dach)} m² unter Dach, erlaubt sind 24`);
  }
  // crowns: not into each other, not over a pond
  const B = D.baeume;
  B.forEach((a, i) => B.slice(i + 1).forEach(b => weit([a.x, a.y], [b.x, b.y]) < (a.r + b.r) * 0.8 && ck(false, 'Kronen wachsen ineinander', `${a.name} und ${b.name}, ${de(weit([a.x, a.y], [b.x, b.y]))} m Abstand`))); // prettier-ignore
  for (const f of D.F.filter(f => f.art === 'wasser')) for (const t of [...B, ...site.trees.map(t => ({ x: t[0], y: t[1], r: t[2], name: 'ein Baum von heute' }))]) if (aussen(P2(f), t.x, t.y) < t.r) ck(false, 'Laub im Teich', t.name); // prettier-ignore
  void A;
  const Z = [`# Prüfung: ${D.K.name}`, '', `${gut.length} von ${gut.length + schlecht.length} Punkten gut.`, '', ...(schlecht.length ? ['## Ändern', '', ...schlecht.map(s => '- ' + s), ''] : []), '## Gut', '', ...gut.map(s => '- ' + s), '', '## Fragen, die Zahlen nicht beantworten', '', '- Wo geht man mit einer Tasse Kaffee hin, und warum dorthin?', '- Was sieht man im Januar vom Esstisch aus?', '- Kommt man mit der Schubkarre vom Tor zum Kompost?', '- Was könnte weg, ohne dass etwas fehlt?']; // prettier-ignore
  console.log(Z.join('\n'));
  if (o.bild) zeichnen(datei, o, X, D);
}
const abstandStrecke = (p, a, b) => {
    const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-9,
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l));
    return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1]));
  },
  proben = (a, b) => Array.from({ length: Math.max(2, Math.ceil(weit(a, b) / 0.4) + 1) }, (_, i, L = Math.max(2, Math.ceil(weit(a, b) / 0.4) + 1)) => [a[0] + ((b[0] - a[0]) * i) / (L - 1), a[1] + ((b[1] - a[1]) * i) / (L - 1)]); // prettier-ignore
function zeichnen(datei, o, X = grund(datei), D = X.G.entwurf ? eigen(X) : null) {
  const aus = o.bild && o.bild !== true ? o.bild : o.aus || datei.replace(/\.json$/, '') + '.svg',
    b = +o.breite || 1300;
  fs.writeFileSync(aus, D ? ENTBILD.plan(D, { b, titel: D.K.name }) : ENTBILD.heute(X.L, { b }));
  console.log('\nPlan: ' + path.resolve(aus));
  for (const { f, stil, n } of (D && D.bepflanzt) || []) if (Object.keys(n).length) console.log(`\n${f.name || 'Beet'} (${stil}): ` + Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, z]) => `${z} ${art(k).name}`).join(', ')); // prettier-ignore
}

// ---------------------------------------------------------------- commands ----------------------------------------------------------------
const HILFE = `garten.mjs – Werkzeuge zum Skill „gartenentwurf“ (rechnet alles hier, ohne Netz)

  probe [--mit-entwurf]                 ein Muster für die Datei des Grundstücks (nach grundstueck.json umleiten)
  fragen                                was man einen Menschen fragt, mit den Wörtern für „wuensche“
  lesen <datei>                         Befunde mit Folgen, Sonne, passende Ideen
  entwerfen <datei> [--n 3] [--idee id] [--aus ordner] [--leute 2]
                                        ganze Gärten: Plan (SVG), Mappe zum Drucken (HTML), Zahlen (JSON), Vergleich
  zeichnen <datei> [--bild plan.svg]    zeichnet „entwurf“ aus der Datei, sonst das Grundstück von heute
  pruefen <datei> [--bild plan.svg]     prüft „entwurf“ aus der Datei: Flächen, Wege, Sonne, Abstände, Kronen
  beet --m2 12 [--licht sonne|halbschatten|schatten] [--boden trocken|frisch|feucht] [--stil …] [--umriss "[[x,y],…]"]
  pflanzen [--name …] [--licht …] [--hoehe 1-3] [--monat 6] [--schicht baum|strauch|kraut] [--land TH] [--ungiftig]
  sonne <datei> --punkt x,y             Stunden am 21. März, Juni und Dezember
  recht --land TH [--pflanze hainbuche] [--hoehe 2]

Statt einer Datei geht muster:<name>: ${ENTMUSTER.ORTE.map(o => o.id).join(', ')}
Alle Maße in Metern. Kosten und Stunden sind geschätzt, Abstände stehen im Recht des Landes.`;
function sonne(datei, o) {
  const X = grund(datei),
    q = String(o.punkt || '').split(',').map(Number); // prettier-ignore
  if (q.length !== 2 || q.some(v => !Number.isFinite(v))) ende('--punkt x,y in den Zahlen deiner Zeichnung');
  const [x, y] = X.dreh(q),
    C = [
      ...[...X.site.buildings, ...(X.site.neigh || []).map(P => ({ foot: P, h: 6 }))].map(b => ({
        foot: b.foot,
        h: b.h,
      })),
      ...X.site.trees.map(t => ({
        x: t[0],
        y: t[1],
        c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] },
      })),
    ],
    Z = [`Sonne bei [${q.join(', ')}], 30 cm über dem Boden, Bäume belaubt gerechnet:`, ''];
  for (const [n, m, d] of [
    ['21. März', 3, 21],
    ['21. Juni', 6, 21],
    ['21. Dezember', 12, 21],
  ]) {
    const T = GPSUN.dayLight ? GPSUN.dayLight(2026, m, d) : null,
      s = GPSUN.shadeShare(x, y, 0.3, C, 2026, m, d, 60).share,
      l = T && T.length === 2 ? (T[1] - T[0]) : T && Number.isFinite(T.h) ? T.h : m === 6 ? 16.4 : m === 3 ? 12.2 : 7.9; // prettier-ignore
    Z.push(`- ${n}: rund ${de((1 - s) * l)} von ${de(l)} Stunden`);
  }
  console.log(Z.join('\n'));
}
const [was, ...rest] = process.argv.slice(2),
  O = {},
  frei = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--'))
    O[rest[i].slice(2)] = rest[i + 1] !== undefined && !rest[i + 1].startsWith('--') ? rest[++i] : true; // prettier-ignore
  else frei.push(rest[i]);
}
const datei = () => frei[0] || ende('Welche Datei? node garten.mjs probe > grundstueck.json legt ein Muster an');
const TUT = {
  probe: () => console.log(O['mit-entwurf'] ? MUSTER.replace(/\n\}\n$/, ',\n' + ENTWURFMUSTER + '\n}\n') : MUSTER),
  fragen: () => {
    for (const f of ENTFRAGEN.FRAGEN) console.log(`${f.frage}  (${f.id}${f.viele ? ', mehrere' : ''})\n  ${f.warum}\n${f.opt.map(o => `  - ${o.name}  (${o.id})`).join('\n')}\n`); // prettier-ignore
    console.log('Zum Zeigen im Plan („zeigen“): kueche, eingang, blick, einblick, laut, nass, frei – je ein Punkt [x, y] oder mehrere.'); // prettier-ignore
  },
  lesen: () => console.log(text(grund(datei()))),
  entwerfen: () => entwerfen(datei(), O),
  zeichnen: () => zeichnen(datei(), O),
  pruefen: () => pruefen(datei(), O),
  beet: () => beet(O),
  pflanzen: () => sucht(O),
  sonne: () => sonne(datei(), O),
  recht: () => recht(O),
};
const ENTWURFMUSTER = `  // ein eigener Entwurf zum Zeichnen und Prüfen. Was später kommt, liegt oben: erst die Pflanzung als Grund, dann die Räume darauf
  "entwurf": {
    "name": "Quer gegliedert",
    "flaechen": [
      { "art": "gehoelz", "name": "Sträucher ringsum", "P": [[0, 0], [16, 0], [16, 20], [0, 20]] },
      { "art": "beet", "name": "Beet an der Ostwand", "P": [[13, 20], [16, 20], [16, 29], [13, 29]] },
      { "art": "gehoelz", "name": "Neben dem Haus", "P": [[0, 20], [3, 20], [3, 29], [0, 29]] },
      { "art": "vorgarten", "name": "Vorgarten", "P": [[0, 29], [16, 29], [16, 34], [0, 34]] },
      { "art": "stell", "name": "Räder und Tonnen", "P": [[10.5, 30.8], [13.5, 30.8], [13.5, 33], [10.5, 33]] },
      { "art": "beet", "name": "Staudenbeet", "P": [[2, 3], [11, 3], [11, 7], [2, 7]] },
      { "art": "rasen", "name": "Rasen", "P": [[2, 6.6], [11, 6.6], [11, 16.2], [2, 16.2]] },
      { "art": "wiese", "name": "Wiese unter dem Apfelbaum", "P": [[10.8, 2], [14.6, 2], [14.6, 7.6], [10.8, 7.6]] },
      { "art": "kueche", "name": "Küchengarten", "P": [[12.2, 9], [15, 9], [15, 15.6], [12.2, 15.6]] },
      { "art": "platz", "name": "Abendplatz", "P": [[6.4, 2.6], [9.8, 2.6], [9.8, 6], [6.4, 6]], "belag": "kies" },
      { "art": "terrasse", "name": "Terrasse", "P": [[4, 16.2], [11, 16.2], [11, 20], [4, 20]] }
    ],
    "wege": [
      { "name": "Gartenweg", "linie": [[11.6, 19.6], [11.6, 4.4], [9.8, 4.4]], "breite": 1, "belag": "platten" },
      { "name": "Weg ums Haus", "linie": [[7.4, 31.4], [1.6, 31.4], [1.6, 18], [4, 18]], "breite": 1.2, "belag": "kies" }
    ],
    "hecken": [{ "linie": [[1.2, 1.2], [14.8, 1.2]], "breite": 0.8, "hoehe": 1.8 }],
    "baeume": [{ "an": [3.6, 8.6], "id": "felsenbirne" }],
    "bauten": []
  }`;
(TUT[was] || (() => console.log(HILFE)))();
