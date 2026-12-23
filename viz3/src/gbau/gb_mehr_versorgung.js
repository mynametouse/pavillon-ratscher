// ===================== natur versorgung: devices and lines of power, water and heat as things of the planner (VERSORGUNG, pure – gathered by gb_mehr.js) =====================
// The devices come from the three trades (vs/vs_strom.js, vs/vs_wasser.js, vs/vs_waerme.js: typen, klein, ganz); here only the line stands, the type
// `leitung`: a free form (gb_form.js) with
//   o.netz   what flows: pv | dc12 | dc48 | ac230 | kalt | trink | warm | heiz | ab | regen | rauch | daten
//   o.von, o.nach   [item id | 'b:<key of a building of today>' | 'h:<thing of today>', connection id]
//   o.q      mm² of a cable, DN of a pipe        o.weg   'erde' | 'wand' | 'luft'       o.tief   metres under the ground
//   o.hand   true: laid by hand, it is not laid anew when a device moves (its ends follow)
// Every type with `vs` keeps o.produkt (a key of its vs.produkte) and what its vs.zahl names ({ key: [min, max, step] }).
import { GBFORM } from './gb_form.js';
import { VSTROM } from '../vs/vs_strom.js';
import { VSWASSER } from '../vs/vs_wasser.js';
import { VSWAERME } from '../vs/vs_waerme.js';
import { VSWERK } from '../vs/vs_werk.js';
import { VSGRUND } from '../vs/vs_grund.js';
import { VSGRABEN } from '../vs/vs_graben.js';
export const VERSORGUNG = (() => {
  // art: cable or pipe · name of the list's row · q: sizes offered, first the usual one · tief: how deep it lies · farbe: in plan and Vogelblick
  const NETZ = {
    pv: {
      name: 'Modulkabel',
      art: 'kabel',
      reihe: 'Modulkabel',
      q: [4, 6, 10],
      tief: 0.6,
      farbe: '#e0a100',
      einheit: 'mm²',
    },
    dc12: {
      name: '12 Volt',
      art: 'kabel',
      reihe: 'Batteriekabel',
      q: [6, 10, 16, 25, 35],
      tief: 0.6,
      farbe: '#d9480f',
      einheit: 'mm²',
    },
    dc48: {
      name: '48 Volt',
      art: 'kabel',
      reihe: 'Batteriekabel',
      q: [16, 25, 35, 50],
      tief: 0.6,
      farbe: '#b02a37',
      einheit: 'mm²',
    },
    ac230: {
      name: '230 Volt',
      art: 'kabel',
      reihe: 'Erdkabel',
      q: [2.5, 1.5, 4, 6, 10],
      tief: 0.6,
      farbe: '#c2255c',
      einheit: 'mm²',
    },
    daten: {
      name: 'Datenkabel',
      art: 'kabel',
      reihe: 'Datenkabel',
      q: [0.5],
      tief: 0.4,
      farbe: '#5c6b73',
      einheit: 'mm²',
    },
    kalt: {
      name: 'Brunnenwasser',
      art: 'rohr',
      reihe: 'PE-Rohr',
      q: [25, 20, 32],
      tief: 1,
      farbe: '#1c7ed6',
      einheit: 'DN',
    },
    trink: {
      name: 'Trinkwasser',
      art: 'rohr',
      reihe: 'Trinkwasserrohr',
      q: [20, 15, 25],
      tief: 1,
      farbe: '#0ca5b8',
      einheit: 'DN',
    },
    warm: {
      name: 'Warmwasser',
      art: 'rohr',
      reihe: 'Warmwasserrohr',
      q: [15, 20],
      tief: 1,
      farbe: '#e8590c',
      einheit: 'DN',
    },
    heiz: {
      name: 'Heizung',
      art: 'rohr',
      reihe: 'Heizrohr',
      q: [20, 25, 32],
      tief: 0.8,
      farbe: '#c92a2a',
      einheit: 'DN',
    },
    ab: {
      name: 'Abwasser',
      art: 'rohr',
      reihe: 'Abwasserrohr',
      q: [100, 50, 75],
      tief: 0.8,
      farbe: '#7a5c3a',
      einheit: 'DN',
    },
    regen: {
      name: 'Regenwasser',
      art: 'rohr',
      reihe: 'Regenrohr',
      q: [100, 75],
      tief: 0.6,
      farbe: '#4dabf7',
      einheit: 'DN',
    },
    rauch: {
      name: 'Rauchrohr',
      art: 'rohr',
      reihe: 'Rauchrohr',
      q: [150, 130, 180],
      tief: 0,
      farbe: '#495057',
      einheit: 'DN',
    },
  };
  const WEGE = [
    { id: 'erde', name: 'im Boden' },
    { id: 'wand', name: 'an der Wand' },
    { id: 'luft', name: 'frei gespannt' },
  ];
  const fuss = v =>
    Array.isArray(v) &&
    v.length === 2 &&
    (Number.isInteger(v[0]) || (typeof v[0] === 'string' && /^[bh]:[a-z0-9_-]{1,24}$/i.test(v[0]))) &&
    typeof v[1] === 'string' &&
    /^[a-z0-9_-]{1,16}$/i.test(v[1])
      ? [v[0], v[1]]
      : null;
  function leitungOk(o, r) {
    const n = NETZ[o.netz] ? o.netz : 'ac230',
      e = NETZ[n];
    r.netz = n;
    r.q = e.q.includes(o.q) ? o.q : e.q[0];
    r.weg = n === 'rauch' ? 'wand' : WEGE.some(w => w.id === o.weg) ? o.weg : 'erde';
    r.tief =
      r.weg === 'erde'
        ? Math.round(Math.max(0.1, Math.min(1.2, Number.isFinite(o.tief) ? o.tief : e.tief)) * 20) / 20
        : 0;
    for (const k of ['von', 'nach']) {
      const v = fuss(o[k]);
      if (v) r[k] = v;
    }
    if (o.hand === true) r.hand = true;
  }
  function geraetOk(T) {
    return (o, r) => {
      const v = T.vs;
      if (v.produkte && v.produkte.length) r.produkt = v.produkte.includes(o.produkt) ? o.produkt : v.produkte[0];
      for (const [k, [a, b, s]] of Object.entries(v.zahl || {}))
        if (Number.isFinite(o[k])) r[k] = Math.round(Math.round(Math.max(a, Math.min(b, o[k])) / s) * s * 1e4) / 1e4;
      if (v.ok) v.ok(o, r);
    };
  }
  const G = [VSTROM, VSWASSER, VSWAERME];
  const typen = (H, FEST) => {
    const L = G.flatMap(g => g.typen(H, FEST)),
      da = new Set(L.filter(T => T.vs).map(T => T.vs.gewerk + ':' + T.vs.art));
    // a kind no trade brings: a plain stand-in
    L.push(...VSGRUND.typen(H, FEST).filter(T => !da.has(T.vs.gewerk + ':' + T.vs.art)));
    for (const T of L) {
      if (T.vs && !T.ok) T.ok = geraetOk(T);
      // a plain example without a product to buy needs no picture of its own in the library (gb_bilder.js)
      if (T.vs && !T.vs.produkte && !T.vs.bild) T.ohneBild = true; // natur-wasser: bild – it has one all the same
    }
    L.push({
      id: 'leitung',
      name: 'Leitung',
      gruppe: 'Leitungen',
      kind: 'klein',
      frei: 'linie',
      text: 'Kabel oder Rohr von einem Gerät zum anderen. Das Werkzeug „Versorgung“ legt sie von selbst.',
      def: H({ w: 3, d: 0.1, h: 0.1 }),
      form: () => ({
        p: [
          [-1.5, 0],
          [1.5, 0],
        ],
        b: 0.1,
      }),
      lim: { w: [0.1, 80], d: [0.1, 80], h: [0.1, 0.1] },
      gr: [],
      fest: FEST,
      ok: leitungOk,
      ohneKarte: true, // laid by the tool, no card in the library
      ohneBild: true,
    });
    return L;
  };
  // the line as it is built: under the ground nothing shows but the two ends rising in their conduit; on a wall or in the air one sees it whole
  // (built whole, not as a small thing: its box is a dot in the middle, so that nobody takes hold of the empty ground beside a long line)
  function leitung(K, T0, o) {
    const e = NETZ[o.netz],
      L = GBFORM.kurve(
        o.f.p.map(q => [q[0], q[1], 1]),
        false,
        0.4
      ),
      len = Math.max(0.5, GBFORM.laenge(L)),
      kabel = e.art === 'kabel',
      r = kabel ? 0.012 : Math.max(0.012, o.q / 2000 + 0.004),
      m = kabel ? 'sack' : o.netz === 'ab' ? 'ofenstein' : o.netz === 'rauch' ? 'ofen' : 'sack';
    K.phase(1);
    if (o.weg === 'erde') {
      K.teil('Leitung');
      for (const q of [L[0], L[L.length - 1]])
        K.pipe(kabel ? 'stahl' : m, 'z', [q[0], q[1], 0.06], 0.32, r + 0.008, { seg: 8 });
    } else {
      const z = o.weg === 'luft' ? 2.3 : 0.35;
      K.teil('Leitung');
      for (let i = 0; i < L.length - 1; i++)
        K.stab(m, [...L[i], z], [...L[i + 1], z], [2 * r, 2 * r], { rund: 6, cast: false });
    }
    const rund = Math.ceil((len + (o.weg === 'erde' ? 2 * o.tief + 1 : 0.5)) * 2) / 2,
      groesse = e.einheit === 'DN' ? `DN ${o.q}` : `${String(o.q).replace('.', ',')} mm²`;
    K.fl(
      'Versorgung',
      `Leitung ${e.reihe} ${o.netz === 'ac230' ? '3 × ' : o.netz === 'pv' || o.netz.startsWith('dc') ? '2 × ' : ''}${groesse}`,
      rund,
      'm'
    );
    if (o.weg === 'erde') {
      K.fl('Versorgung', 'Kabelsand für das Bett im Graben', len, 'm');
      K.fl('Versorgung', 'Trassenwarnband', len, 'm');
    } else K.fl('Versorgung', 'Kabelschellen', len, 'm');
    const G = {
      typ: 'leitung',
      o,
      parts: K.P,
      cols: [],
      walks: [],
      doors: [],
      foot: {
        hx: 0.05,
        hy: 0.05,
        ver: 0,
        roof: [-0.05, 0.05, -0.05, 0.05],
        door: null,
        bare: false,
        bareL: null,
        bareX: 0,
        drape: true,
        klasse: 0,
        straeucher: null,
      },
      facts: {
        name: e.name,
        kind: 'klein',
        grund: 0,
        innen: 0,
        raum: 0,
        wand: 0,
        wandMittel: 0,
        first: 0.25,
        dach: 0,
        feuer: false,
        funken: false,
        klein: true,
        flaeche: false,
        linie: false,
        gel: null,
        terrasse: false,
        aufenthalt: false,
        geschlossen: false,
        glas: false,
        anbau: null,
        leitung: true,
      },
      list: K.L,
      extra: { leitung: { netz: o.netz, laenge: len, q: o.q, weg: o.weg, tief: o.tief } },
      phasen: null,
      innen: null,
    };
    if (o.weg === 'erde') G.werk = () => VSGRABEN.plan(G, e);
    return G;
  }
  const alle = k => Object.assign({}, ...G.map(g => g[k] || {}));
  // a device's phases come with its words (vs.phasen)
  const klein = {};
  for (const [id, f] of Object.entries(Object.assign({}, VSGRUND.klein, alle('klein'))))
    klein[id] = (K, T0, o, B) => {
      const Q = f(K, T0, o, B) || B;
      if (!Q.phasen && T0.vs) Q.phasen = VSWERK.phasen(T0.vs);
      return Q;
    };
  return { typen, klein, ganz: Object.assign({ leitung }, alle('ganz')), NETZ, WEGE };
})();
if (typeof window !== 'undefined') window.VERSORGUNG = VERSORGUNG;
