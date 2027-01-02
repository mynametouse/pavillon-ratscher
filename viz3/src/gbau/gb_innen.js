// ===================== feat/garten-innen: the furnishing of the planned buildings as data (GBINNEN, pure) =====================
// Falko, 3.12.2026: the buildings „hochrealistisch …, auch was den äußeren und inneren Aufbau angeht … auch was die Benutzung der
// Gegenstände in den jeweiligen Bauten angeht. Und es sollte dann auch bis auf die Inneneinrichtung möglich sein, den Garten zu
// gestalten.“ A building's loose furniture is a list in its options – o.moebel = [{ d, x, y, az, z }] (d: a thing of GGDINGE or of
// EIGEN below; metres in the building's own frame as gbau/gb_bau.js uses it: x along the front, y the depth with the door at +y, the
// origin in the middle; az: the direction of the thing's own x axis in that frame, compass-like – 90 = facing the front like the
// building, 270 = facing the back wall; z: only for things on a table, shelf or bench, or the height of a hanging thing's top, above
// the floor). Without o.moebel a set applies (o.einr: 'schlicht' | 'gemuetlich' | 'leer', else the kind's default), laid out for the
// building at its size. o.innen stays what it was: the built-ins (sauna benches and stove, the arbour's shelf) or 'leer'.
// The list lives in o, so drafts, saving, undo, copies and the ideas carry it (GBAU.setOpt(id, 'moebel', liste)).
// This module registers itself with GBBAU (GBBAU.EXT.innen): GBBAU.build then leaves the loose pieces out of the geometry, puts the
// loose things' boxes into B.cols and returns B.innen = { raum, liste, eigen, satz }.
//   GBINNEN.vorschlag(typ, o, satz?)  the set for this type at this size: fits, keeps the way in, the windows and the stove's distances
//   GBINNEN.pruefe(typ, o, liste?)    notes with reasons in the adviser's form [{ lvl: 'warn' | 'hint' | 'gut', k, text, grund, i }]
//   GBINNEN.nutzen(typ, o, liste?)    what can be done there: [{ art, x, y, z, yaw, eye, label, d, i, k, zu }] in the building's frame
//                                     (z and eye above the floor; yaw compass-like in that frame: 0 = towards the front)
//   GBINNEN.stelle(typ, o, d, x, y, liste?, az?)  where a thing goes near a point: walls, tables, shelves, benches, the ceiling
// Pure: no three.js, no DOM (viz3/test/unit/garten_innen.test.mjs).
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GGDATEN } from '../gg/gg_dinge_daten.js';
import { HKIT } from './gb_haus_kit.js'; // natur-haeuser
import { GBRAEUME } from './gb_innen_saetze.js'; // natur-innen: ready rooms
import { GBINNENRAUM } from './gb_innen_raum.js'; // natur-innen: walls, ceiling, floor inside

export const GBINNEN = (() => {
  const rad = d => (d * Math.PI) / 180,
    cm = v => Math.round(v * 100) / 100,
    de = (v, n = 2) =>
      v
        .toFixed(n)
        .replace('.', ',')
        .replace(/,(\d)0$/, ',$1');
  // ---------------------------------------------------------------- own things ----------------------------------------------------------------
  // What GGDINGE does not have (since modelle's step 3 it has the rug, the sand glass, the thermometer, the bucket with its ladle and
  // the sauna lamp – only the head rest is left here): built here from parts like a building's (gg/gg_innen.js draws them with GB3D's materials – no new
  // shader programs). Same fields as gg/gg_dinge_daten.js; bau: 'innen'.
  const EIGEN = [
    {
      id: 'kopfstuetze',
      name: 'Kopfstütze',
      text: 'Schräge Kopfstütze aus Espe für die obere Saunabank.',
      kat: 'schlafen',
      bau: 'innen',
      mass: [0.4, 0.13, 0.3],
      klein: true,
      passt: ['sauna'],
      preis: 35,
    },
  ];
  const EIGEN_BY = new Map(EIGEN.map(d => [d.id, d]));
  const ding = id => GGDATEN.byId.get(id) || EIGEN_BY.get(id) || null;
  HKIT.DINGE.finde = ding; // natur-haeuser: the houses with a file of their own load earlier
  // the parts of an own thing in its frame (origin at the base centre, front +y, z up) – the part format of gbau/gb_bau.js
  function teile(id) {
    const P = [],
      box = (m, x0, x1, y0, y1, z0, z1, g) => P.push({ t: 'box', m, a: [x0, x1, y0, y1, z0, z1], g: g || null });
    if (id === 'kopfstuetze') {
      // a wedge rising towards its back (−y), on two runners
      P.push({
        t: 'prism',
        m: 'liner',
        ax: 'x',
        a0: -0.2,
        a1: 0.2,
        poly: [
          [-0.15, 0.02],
          [0.15, 0.02],
          [0.15, 0.04],
          [-0.15, 0.13],
        ],
      });
      for (const x of [-0.16, 0.16]) box('liner', x - 0.02, x + 0.02, -0.15, 0.15, 0, 0.02, 'y');
    }
    return P;
  }
  // ------------------------------------------------------------- kinds and sets -------------------------------------------------------------
  // which buildings this module furnishes: the type's own furnishing (GBKAT def.innen) → the kind of room
  const ART = {
    laube: 'laube',
    sauna: 'sauna',
    schuppen: 'schuppen',
    gewaechshaus: 'gewaechshaus',
    orangerie: 'orangerie',
  };
  // types with nothing to furnish but something built in to use: small things of the garden, the glass house, the seats under a roof
  const NUTZ_TYP = new Set([
      'feuerstelle',
      'badezuber',
      'schaukel',
      'ding', // feat/einrichtung-draussen: a thing for outdoors standing on its own (gbau/gb_katalog.js)
      'dusche',
      'hochbeet',
      'fruehbeet',
      'wassertank',
      'gartenbank',
      'sitzplatz',
    ]),
    NUTZ_INNEN = new Set(['sitz']);
  const SATZNAME = { schlicht: 'Schlicht', gemuetlich: 'Gemütlich', leer: 'Leer' };
  const STANDARD = {
    laube: 'gemuetlich',
    sauna: 'gemuetlich',
    schuppen: 'gemuetlich',
    gewaechshaus: 'schlicht',
    orangerie: 'gemuetlich',
  };
  // what a set is called where „gemütlich“ does not fit
  const SATZNAME_ART = {
    schuppen: { schlicht: 'Das Nötigste', gemuetlich: 'Gut sortiert' },
    gewaechshaus: { gemuetlich: 'Mit Pflanztisch' },
    orangerie: { schlicht: 'Nur Pflanzen', gemuetlich: 'Mit Sitzplatz' },
  };
  // a set: requests in order of importance, each placed where it fits or left out. id names a placed thing for later requests;
  // alt: other things to try. Where: wand (walls in order, an: 'mitte' | 'ecke' | 'hinten' | 'vorn'), vor (in front of a thing),
  // um (n seats round a table), auf (on a table), unter (a rug under a table), decke (hanging over a thing), regal (on the shelf
  // board i), ecke (floor corners), veranda (on the porch), bank ('oben' | 'unten': on a sauna bench), hoch (a wall thing's height)
  const SAETZE = {
    laube: {
      schlicht: [
        { d: 'bank', wand: ['h', 'l', 'r'], an: 'mitte', id: 'B' },
        { d: 'tisch-holz', vor: 'B', alt: ['tisch-rund', 'beistelltisch'], id: 'T' },
        { d: 'hocker', um: 'T', n: 2 },
        { d: 'laterne', auf: 'T' },
        { d: 'korb', regal: 0 },
        { d: 'gartenstuhl', veranda: true, n: 2 },
      ],
      gemuetlich: [
        { d: 'bank', wand: ['h', 'l', 'r'], an: 'mitte', id: 'B' },
        { d: 'tisch-holz', vor: 'B', alt: ['tisch-rund', 'beistelltisch'], id: 'T' },
        { d: 'teppich', unter: 'T' },
        { d: 'holzstuhl', um: 'T', n: 2 },
        { d: 'haengelampe', decke: 'T' },
        { d: 'vase', auf: 'T' },
        { d: 'becher', auf: 'T' },
        { d: 'tagesbett', wand: ['l', 'r', 'h'], an: 'hinten', alt: ['schaukelstuhl', 'sessel'] },
        { d: 'topfpflanze', ecke: ['vl', 'vr', 'hl', 'hr'] },
        { d: 'buecher', regal: 1 },
        { d: 'sukkulente', regal: 0 },
        { d: 'schaukelstuhl', veranda: true },
        { d: 'beistelltisch', veranda: true, id: 'VT' },
        { d: 'petroleumlampe', auf: 'VT' },
      ],
      leer: [],
    },
    sauna: {
      schlicht: [
        { d: 'saunakuebel', bank: 'unten', alt: ['holzeimer'] },
        { d: 'saunalampe', wand: ['l', 'r', 'h'], an: 'mitte' },
      ],
      gemuetlich: [
        { d: 'saunakuebel', bank: 'unten', alt: ['holzeimer'] },
        { d: 'saunalampe', wand: ['l', 'r', 'h'], an: 'mitte' },
        { d: 'kopfstuetze', bank: 'oben', n: 2 },
        { d: 'klimamesser', wand: ['l', 'r', 'h'], an: 'hinten' },
        { d: 'sanduhr', wand: ['l', 'r', 'h'], an: 'hinten' },
        { d: 'handtuch', veranda: true },
        { d: 'bank', veranda: true },
        { d: 'hocker', veranda: true },
      ],
      leer: [],
    },
    schuppen: {
      schlicht: [
        { d: 'spaten', wand: ['l', 'r'], an: 'vorn' },
        { d: 'rechen', wand: ['l', 'r'], an: 'vorn' },
        { d: 'schubkarre', wand: ['r', 'l'], an: 'mitte' },
        { d: 'giesskanne', regal: 0 },
      ],
      gemuetlich: [
        { d: 'werkzeugkiste', wand: ['l', 'r'], an: 'hinten', alt: ['werkzeugkasten'] },
        { d: 'spaten', wand: ['l', 'r'], an: 'vorn' },
        { d: 'rechen', wand: ['l', 'r'], an: 'vorn' },
        { d: 'hacke', wand: ['l', 'r'], an: 'vorn' },
        { d: 'besen', wand: ['l', 'r'], an: 'vorn' },
        { d: 'schubkarre', wand: ['r', 'l'], an: 'mitte' },
        { d: 'giesskanne', regal: 0 },
        { d: 'zinkeimer', regal: 0 },
        { d: 'tontopf', regal: 1, n: 2 },
        { d: 'werkzeugkasten', regal: 1 },
        { d: 'klappkiste', regal: 2 },
        { d: 'gummistiefel', ecke: ['vl', 'vr'] },
      ],
      leer: [],
    },
    gewaechshaus: {
      schlicht: [
        { d: 'giesskanne', wand: ['h'], an: 'mitte' },
        { d: 'zinkeimer', wand: ['h'], an: 'mitte' },
      ],
      gemuetlich: [
        { d: 'pflanztisch', wand: ['h'], an: 'mitte', alt: ['tontopf'] },
        { d: 'giesskanne', wand: ['h'], an: 'mitte' },
        { d: 'zinkeimer', wand: ['h'], an: 'mitte' },
        { d: 'tontopf', wand: ['h'], an: 'mitte', n: 2 },
      ],
      leer: [],
    },
    orangerie: {
      schlicht: [
        { d: 'zitrone', wand: ['h'], an: 'ecke' },
        { d: 'olive', wand: ['h'], an: 'ecke' },
        { d: 'lorbeer', wand: ['h', 'l', 'r'], an: 'ecke' },
        { d: 'feige', wand: ['l', 'r', 'h'], an: 'hinten' },
        { d: 'bank', wand: ['l', 'r', 'h'], an: 'vorn' },
      ],
      gemuetlich: [
        { d: 'zitrone', wand: ['h'], an: 'ecke' },
        { d: 'olive', wand: ['h'], an: 'ecke' },
        { d: 'lorbeer', wand: ['h', 'l', 'r'], an: 'ecke' },
        { d: 'feige', wand: ['l', 'r', 'h'], an: 'hinten' },
        { d: 'tisch-rund', mitte: true, id: 'T' },
        { d: 'holzstuhl', um: 'T', n: 2 },
        { d: 'kraeuter', auf: 'T' },
        { d: 'laterne', auf: 'T' },
      ],
      leer: [],
    },
  };
  // the side a wall thing looks to (its back to the wall): az in the building's frame
  const WANDAZ = { h: 90, v: 270, l: 180, r: 0 };
  // the kind of room of a type: 'laube' | 'sauna' | null
  // natur-innen: a room built on to a house is furnished like an arbour, a winter garden like an orangery (they say innen: 'leer')
  const ANBAU = { 'anbau-raum': 'laube', 'anbau-wintergarten': 'orangerie' };
  const artVon = T0 => ANBAU[T0.id] || ART[T0.def.innen] || null;
  const art = typ => {
    const T0 = GBKAT.typ(typ);
    return T0 ? artVon(T0) : null;
  };
  // ------------------------------------------------------------- geometry of a thing -------------------------------------------------------------
  // a thing's frame in the building's: x axis (sin az, cos az), y axis (−cos az, sin az) – its front looks along the y axis
  const achse = az => [Math.sin(rad(az)), Math.cos(rad(az))];
  function lokal(e, ax, ay) {
    const [s, c] = achse(e.az);
    return [e.x + ax * s - ay * c, e.y + ax * c + ay * s];
  }
  // where a thing hangs from at (x, y), above the floor: the ceiling where there is one; in a room open to a saddle roof the rafters
  // above it (8 cm under their top line), so a lamp over the table hangs from the roof and not at head height from the wall's top
  function hangZ(R, x, y) {
    const D = R && R.dach;
    if (!D) return R ? R.zh : 2;
    const a = D.first === 'giebel' ? D.w / 2 - Math.abs(x) : D.d / 2 - Math.abs(y);
    return cm(Math.max(R.zh, Math.min(R.zh + 1.2, R.zh + Math.max(0, a) * D.tan - 0.08)));
  }
  // natur-innen: the top of a hanging thing on a cord (d.seil) whose lower end shall be h m above the floor – never above the ceiling
  const hangSeil = (R, d, x, y, h) => {
    const zo = hangZ(R, x, y);
    return d.seil && h !== undefined ? cm(Math.min(zo, h + d.mass[1])) : zo;
  };
  // the box a thing fills in the building's frame: [x0, x1, y0, y1, z0, z1], z above the floor
  function huelle(e, raum) {
    const d = ding(e.d);
    if (!d) return null;
    const [s, c] = achse(e.az),
      w = d.mass[0] / 2,
      t = d.mass[2] / 2,
      hx = Math.abs(w * s) + Math.abs(t * c),
      hy = Math.abs(w * c) + Math.abs(t * s),
      h = d.mass[1],
      top = d.decke ? (Number.isFinite(e.z) ? e.z : raum ? hangZ(raum, e.x, e.y) : 2) : (e.z || 0) + h;
    return [e.x - hx, e.x + hx, e.y - hy, e.y + hy, top - h, top];
  }
  const schneidet = (a, b, g = 0) =>
    a[0] < b[1] - g && a[1] > b[0] + g && a[2] < b[3] - g && a[3] > b[2] + g && a[4] < b[5] - g && a[5] > b[4] + g;
  const flaecheSchn = (a, b, g = 0) => a[0] < b[1] - g && a[1] > b[0] + g && a[2] < b[3] - g && a[3] > b[2] + g;
  const rectDist = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));
  // things standing on the floor (they block the way): not on a table, not hanging, not flat, not high on a wall
  const flach = d => !!d.flach || d.mass[1] < 0.03;
  const amBoden = (d, h) => !d.klein && !d.decke && !flach(d) && h[4] < 1.0;
  // ------------------------------------------------------------------ the room ------------------------------------------------------------------
  // from the construction (inside GBBAU.build): the inner rectangle, floor and plate height, the door, windows, porch, the stove,
  // the sauna's benches, the arbour's shelf boards and what else is built in
  function raumVon(T0, o, B, extra) {
    const T = T0.kind === 'haus' ? GBBAU.T : 0,
      kind = T0.kind === 'haus' ? artVon(T0) : null,
      hw = o.w / 2 - T,
      hd = o.d / 2 - T,
      X = extra || {},
      fenster = [];
    for (const w of ['v', 'h', 'l', 'r'])
      for (const op of (B.OPS && B.OPS[w]) || [])
        if (op !== B.door) fenster.push({ wand: w, a0: op.a0, a1: op.a1, s: cm(op.s - B.zf), h: cm(op.h - B.zf) });
    const R = {
      kind,
      typ: T0.id,
      w: o.w,
      d: o.d,
      hw: cm(hw),
      hd: cm(hd),
      zf: B.zf,
      zh: X.zc || (T0.kind === 'haus' ? o.h : Math.max(2.2, o.h || 0)),
      // open to a saddle roof (no ceiling): what hangs goes up to the rafters (hangZ)
      dach:
        !X.zc && T0.kind === 'haus' && o.dach === 'sattel' && o.neig > 0
          ? { first: o.first, w: o.w, d: o.d, tan: Math.tan((o.neig * Math.PI) / 180) }
          : null,
      tuer: B.door ? { a0: B.door.a0, a1: B.door.a1, lw: (B.doors[0] && B.doors[0].w) || B.door.a1 - B.door.a0 } : null,
      fenster,
      ver: B.ver || 0,
      veranda: B.ver > 0 ? [-o.w / 2 + 0.08, o.w / 2 - 0.08, o.d / 2 + 0.02, o.d / 2 + B.ver - 0.14] : null,
      ofen: null,
      baenke: null,
      regal: (X.regal || []).map(r => ({ r: r.slice(0, 4), z: r[4], wand: r[5] })),
      sims: [], // natur-innen: the window sills, small things stand on them
      inS: 0, // natur-innen: how far a lining stands before the studs
      fest: (X.fest || []).map(f => f.slice()),
    };
    // natur-innen: the sills inside (gbau/gb_bau.js ausbau: from the window's frame 6 cm into the room)
    if (T0.kind === 'haus' && o.wand !== 'glas')
      for (const f of fenster) {
        if (f.s < 0.2 || kind === 'sauna') continue;
        const a = [f.a0 + 0.02, f.a1 - 0.02],
          p = -0.05,
          q = 0.06;
        R.sims.push({
          wand: f.wand,
          z: f.s,
          r:
            f.wand === 'h'
              ? [...a, -hd + p, -hd + q]
              : f.wand === 'v'
                ? [...a, hd - q, hd - p]
                : f.wand === 'l'
                  ? [-hw + p, -hw + q, ...a]
                  : [hw - q, hw - p, ...a],
        });
      }
    if (X.stove) {
      const [sx, sy] = X.stove;
      // the stove's body (the guard and the stones on it), its door to the room side (−y)
      R.ofen = { x: sx, y: sy, r: [sx - 0.24, sx + 0.24, sy - 0.28, sy + 0.28, 0, 0.9], auf: [0, -1] };
      if (X.kw) R.ofen.strom = X.kw; // planer: no fire door, no flue
      // the stove with its guard rail (gbau/gb_bau.js ausbau: 31 cm beside it on the room's side, 35 cm before it)
      const sd = sx > 0 ? 1 : -1;
      R.fest.push([
        Math.min(sx - sd * 0.33, sx + sd * 0.3),
        Math.max(sx - sd * 0.33, sx + sd * 0.3),
        sy - 0.37,
        sy + 0.3,
        0,
        0.9,
      ]);
    }
    if (X.baenke) {
      const { u0, ud, ld, zo, zu } = X.baenke,
        xu0 = X.baenke.xu0 ?? -hw + 0.012,
        xu1 = X.baenke.xu1 ?? hw - 0.012;
      R.baenke = { u0, ud, ld, zo, zu, x0: -hw + 0.012, x1: hw - 0.012, xu0, xu1 };
      R.fest.push([-hw, hw, u0, u0 + ud, 0, zo], [xu0, xu1, u0 + ud - 0.02, u0 + ud + ld, 0, zu]);
      // the head rest built onto the upper bench
      if (X.baenke.kopf) R.fest.push([X.baenke.kopf[0], X.baenke.kopf[1], u0, u0 + 0.5, zo, zo + 0.12]);
    }
    R.eingebaut = eingebaut(T0, o, B, X, R);
    return R;
  }
  // what is built in and can be used – the positions as gbau/gb_bau.js builds them (the unit test holds them against its parts).
  // z and eye above the floor (B.zf); yaw compass-like in the building's frame (0 = towards its front, +y)
  function eingebaut(T0, o, B, X, R) {
    const out = [],
      hw = o.w / 2,
      hd = o.d / 2,
      h = o.h,
      add = (art, x, y, z, label, more) =>
        out.push(
          Object.assign(
            { art, x: cm(x), y: cm(y), z: cm(z), label, d: null, i: -1, k: out.length, fest: art },
            more || {}
          )
        ),
      sitz = (x, y, z, yaw, label, more) =>
        add('sitzen', x, y, z, label, Object.assign({ eye: cm(z + 0.76), yaw, zu: [cm(x), cm(y)] }, more));
    const id = T0.id;
    if (X.stove) {
      // the sauna's stove: wood in through the fire door (it faces the room, −y), the stones on top for the Aufguss
      const [sx, sy] = X.stove;
      add('ofen', sx, sy - 0.62, 0.35, 'Saunaofen', {
        ...(X.kw ? { strom: X.kw } : null), // planer: one that runs on current is switched on (gbau/gb_sauna.js)
        flue: X.flue ? [cm(X.flue[0]), cm(X.flue[1]), cm(X.flue[2] - B.zf)] : null,
        ofen: [sx, sy],
      });
      add('aufguss', sx, sy, 0.86, 'Aufguss', { r: 1.7, ofen: [sx, sy] });
    } else if (id === 'feuerstelle') {
      const Rr = Math.min(hw, hd),
        ns = Rr > 1.8 ? 5 : 4;
      add('feuer', 0, 0, 0.25, 'Feuerstelle', { r: 1.6 });
      for (let i = 0; i < ns; i++) {
        const a = Math.PI * (0.15 + (i * 1.7) / ns),
          x = Math.cos(a) * (Rr - 0.4),
          y = Math.sin(a) * (Rr - 0.4);
        // on the stump, looking into the fire
        sitz(x, y, 0.43, ((((Math.atan2(-x, -y) * 180) / Math.PI) % 360) + 360) % 360, 'Ans Feuer setzen');
      }
    } else if (id === 'badezuber') {
      const r = Math.min(hd - 0.45, hw - 0.45, 1.1),
        cx = -hw + r + 0.1,
        cy = -hd + r + 0.1,
        sx = cx + r + 0.32;
      // in the water up to the shoulders, the eyes over the rim; in through the steps in front
      add('baden', cx, cy + r * 0.3, h - 0.45, 'Ins Fass steigen', {
        eye: cm(h + 0.22),
        yaw: 0,
        zu: [cm(cx), cm(cy + r + 0.75)],
        wasser: [cm(cx), cm(cy), cm(h)],
        liter: Math.round((Math.PI * (r - 0.07) ** 2 * (h - 0.2) * 1000) / 100) * 100,
      });
      add('ofen', sx, cy + 0.62, 0.35, 'Zuberofen', { flue: [cm(sx), cm(cy), 2.25], ofen: [sx, cy], zuber: true });
    } else if (id === 'schaukel') {
      const zb = h - 0.07,
        seats = o.w >= 2.6 ? [-0.55, 0.55] : [0];
      for (const sx of seats)
        add('schaukeln', sx, 0, 0.5, 'Schaukeln', { eye: 1.26, yaw: 0, zu: [cm(sx), 0.6], pivot: cm(zb) });
    } else if (id === 'dusche') {
      add('wasser', hw - 0.56, -hd + 0.45, 0.07, 'Duschen', {
        was: 'dusche',
        brause: [cm(hw - 0.56), cm(-hd + 0.135), cm(h - 0.09)],
      });
    } else if (id === 'wassertank') {
      const td = o.d - 0.2;
      add('wasser', 0, td / 2 + 0.12, 0.44, 'Gießkanne füllen', { was: 'hahn' });
    } else if (id === 'hochbeet') add('giessen', 0, hd + 0.3, Math.min(0.9, h), 'Hochbeet gießen');
    else if (id === 'fruehbeet') {
      add('giessen', -Math.min(0.4, hw / 2), hd + 0.35, 0.3, 'Frühbeet gießen');
      add('oeffnen', Math.min(0.4, hw / 2), hd + 0.35, 0.35, 'Fenster öffnen', { was: 'fruehbeet' });
    } else if (id === 'gartenbank') {
      const bw = hw - 0.06;
      for (const x of o.w >= 1.1 ? [-bw / 2, bw / 2] : [0]) sitz(x, 0.1, 0.45, 0, 'Hinsetzen');
    } else if (T0.def.innen === 'sitz' || id === 'sitzplatz') {
      // natur-gaeste: the gravel seat 'sitzplatz' is built by the same INNEN.sitz – until now nobody could sit down there
      // the table and benches of a seat (gbau/gb_bau.js INNEN.sitz)
      const zf = 0,
        tl = Math.min(1.6, o.w - 1.4),
        tw = 0.8;
      if (tl < 0.9 || o.d < 2.1) for (const x of [-0.4, 0.4]) sitz(x, 0, zf + 0.45, 0, 'Hinsetzen');
      else
        for (const s of [-1, 1]) {
          const y0 = s > 0 ? tw / 2 + 0.12 : -tw / 2 - 0.5;
          for (const x of [-tl / 4, tl / 4]) sitz(x, y0 + 0.19, zf + 0.45, s > 0 ? 180 : 0, 'Hinsetzen');
        }
    } else if (T0.def.innen === 'gewaechshaus') {
      const hd2 = o.d / 2 - GBBAU.T;
      add('giessen', 0, 0, 0.5, 'Beete gießen');
      add('oeffnen', 0, hd2 - 0.35, 1.0, 'Lüften', { was: 'gewaechshaus' });
    }
    void R;
    return out;
  }
  // the ways that must stay free: inside the door (it opens outwards – inside one walks in), on the porch the door's swing and the way
  // to the step
  function freiZonen(R) {
    const out = [];
    if (!R.tuer) return out;
    out.push({ k: 'tuer', r: [R.tuer.a0 - 0.05, R.tuer.a1 + 0.05, R.hd - 0.7, R.hd + 0.2] });
    if (R.veranda) {
      const a0 = Math.min(R.tuer.a0, -0.6) - 0.08,
        a1 = Math.max(R.tuer.a1, 0.6) + 0.08;
      out.push({ k: 'veranda', r: [a0, a1, R.veranda[2] - 0.1, R.veranda[3] + 0.2] });
    }
    return out;
  }
  // ------------------------------------------------------------------ the way ------------------------------------------------------------------
  // A grid of 8 cm over the room (and the porch): free where a person fits (20 cm to every wall and every thing on the floor), filled
  // from inside the door and from the porch's step. Returns { ok(x, y, r): a free cell within r reached, start: cells to start from }.
  const ZELLE = 0.08,
    LUFT = 0.2;
  function weg(R, liste) {
    const T = GBBAU.T,
      x0 = -R.w / 2,
      y0 = -R.d / 2,
      y1 = R.d / 2 + (R.veranda ? R.ver : 0),
      nx = Math.ceil(R.w / ZELLE),
      ny = Math.ceil((y1 - y0) / ZELLE),
      frei = new Uint8Array(nx * ny),
      hin = new Uint8Array(nx * ny);
    const hind = [];
    for (const e of liste) {
      const d = ding(e.d),
        h = d && huelle(e, R);
      if (h && amBoden(d, h) && h[5] > 0.12) hind.push(h);
    }
    for (const f of R.fest) if (f[4] < 1.0) hind.push(f);
    const inR = (x, y, r, c) => x >= r[0] + c && x <= r[1] - c && y >= r[2] + c && y <= r[3] - c;
    const innen = [-R.hw, R.hw, -R.hd, R.hd],
      ver = R.veranda ? [-R.w / 2 + 0.06, R.w / 2 - 0.06, R.d / 2, y1 - 0.02] : null,
      gang = R.tuer ? [R.tuer.a0, R.tuer.a1, R.hd - 0.3, R.d / 2 + 0.3] : null;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * ZELLE,
          y = y0 + (j + 0.5) * ZELLE;
        let ok = inR(x, y, innen, LUFT) || (ver && inR(x, y, ver, LUFT)) || (gang && inR(x, y, gang, LUFT * 0.9));
        if (ok)
          for (const h of hind)
            if (x > h[0] - LUFT && x < h[1] + LUFT && y > h[2] - LUFT && y < h[3] + LUFT) {
              ok = false;
              break;
            }
        frei[j * nx + i] = ok ? 1 : 0;
      }
    // where one comes in: just inside the door; on the porch at its step
    const start = [];
    const mark = (x, y) => {
      const i = Math.floor((x - x0) / ZELLE),
        j = Math.floor((y - y0) / ZELLE);
      if (i >= 0 && j >= 0 && i < nx && j < ny && frei[j * nx + i]) start.push(j * nx + i);
    };
    if (R.tuer)
      for (let x = R.tuer.a0; x <= R.tuer.a1; x += ZELLE / 2) for (const dy of [0.25, 0.33, 0.41]) mark(x, R.hd - dy);
    const drinnen = start.length;
    if (R.veranda) for (let x = -0.5; x <= 0.5; x += ZELLE / 2) for (const dy of [0.3, 0.4, 0.5]) mark(x, y1 - dy);
    const Q = start.slice();
    for (const s of Q) hin[s] = 1;
    while (Q.length) {
      const c = Q.pop(),
        i = c % nx,
        j = (c - i) / nx;
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const a = i + di,
          b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
        const n = b * nx + a;
        if (frei[n] && !hin[n]) {
          hin[n] = 1;
          Q.push(n);
        }
      }
    }
    void T;
    return {
      drinnen,
      start: start.length,
      // a cell reached within r of (x, y)
      ok(x, y, r) {
        const i0 = Math.max(0, Math.floor((x - r - x0) / ZELLE)),
          i1 = Math.min(nx - 1, Math.floor((x + r - x0) / ZELLE)),
          j0 = Math.max(0, Math.floor((y - r - y0) / ZELLE)),
          j1 = Math.min(ny - 1, Math.floor((y + r - y0) / ZELLE));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++)
            if (hin[j * nx + i] && Math.hypot(x0 + (i + 0.5) * ZELLE - x, y0 + (j + 0.5) * ZELLE - y) <= r) return true;
        return false;
      },
      // the share of the free floor inside that one reaches (0 … 1)
      anteil() {
        let a = 0,
          b = 0;
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const x = x0 + (i + 0.5) * ZELLE,
              y = y0 + (j + 0.5) * ZELLE;
            if (!inR(x, y, innen, LUFT)) continue;
            b++;
            if (hin[j * nx + i]) a++;
          }
        return b ? a / b : 0;
      },
    };
  }
  // --------------------------------------------------------------- what is done there ---------------------------------------------------------------
  const ARTNAME = {
    sitzen: 'Hinsetzen',
    liegen: 'Hinlegen',
    licht: 'Licht',
    wasser: 'Wasser',
    feuer: 'Feuer',
    nehmen: 'Nehmen',
  };
  // the use points of the built-ins: the sauna's benches (sit along both, lie on the upper one), the stove
  function nutzenFest(R) {
    const out = (R.eingebaut || []).map(n => Object.assign({}, n));
    if (R.baenke) {
      const B = R.baenke,
        zu = [0, B.u0 + B.ud + B.ld + 0.3],
        ofenX = R.ofen ? R.ofen.x : null,
        n = Math.max(1, Math.floor((B.x1 - B.x0) / 0.62)),
        xs = [];
      for (let i = 0; i < n; i++) xs.push(B.x0 + ((B.x1 - B.x0) * (i + 0.5)) / n);
      for (const x of xs) {
        out.push({
          art: 'sitzen',
          x,
          y: B.u0 + B.ud * 0.45,
          z: B.zo,
          eye: B.zo + 0.8,
          yaw: 0,
          label: 'Oben hinsetzen',
          d: null,
          i: -1,
          k: 0,
          zu: [x, zu[1]],
          fest: 'oben',
        });
        if ((ofenX === null || Math.abs(x - ofenX) > 0.45) && x >= B.xu0 && x <= B.xu1)
          out.push({
            art: 'sitzen',
            x,
            y: B.u0 + B.ud + B.ld * 0.45,
            z: B.zu,
            eye: B.zu + 0.8,
            yaw: 0,
            label: 'Unten hinsetzen',
            d: null,
            i: -1,
            k: 1,
            zu: [x, zu[1]],
            fest: 'unten',
          });
      }
      // lying along the upper bench, the head away from the stove
      const kopf = ofenX !== null && ofenX > 0 ? -1 : 1;
      out.push({
        art: 'liegen',
        x: (B.x0 + B.x1) / 2,
        y: B.u0 + B.ud * 0.5,
        z: B.zo,
        eye: B.zo + 0.28,
        yaw: kopf > 0 ? 270 : 90,
        label: 'Oben hinlegen',
        d: null,
        i: -1,
        k: 2,
        zu: [0, zu[1]],
        fest: 'oben',
      });
    }
    return out;
  }
  function nutzenVon(R, liste) {
    const out = nutzenFest(R);
    liste.forEach((e, i) => {
      const d = ding(e.d);
      if (!d) return;
      const h = huelle(e, R),
        z0 = h[4];
      (d.nutzen || []).forEach((n, k) => {
        if (n.art === 'nehmen') return;
        const at = n.at || [0, 0, 0],
          [x, y] = lokal(e, at[0], at[1]),
          p = {
            art: n.art,
            x: cm(x),
            y: cm(y),
            z: cm(z0 + (at[2] || 0)),
            label: ARTNAME[n.art] || n.art,
            d: e.d,
            i,
            k,
          };
        if (n.art === 'sitzen' || n.art === 'liegen') {
          p.eye = cm(z0 + n.eye);
          p.yaw = (((e.az - 90 + n.yaw) % 360) + 360) % 360;
          p.zu = [p.x, p.y];
        }
        if (n.art === 'licht') {
          Object.assign(p, { farbe: n.farbe, weite: n.weite, staerke: n.staerke });
          // a fixed lamp (ceiling, wall) has its switch by the door (on the latch side, 1,05 m – where switches sit)
          if ((d.decke || (d.wand && d.hoch)) && R.tuer) {
            const sx = R.tuer.a1 + 0.14 < R.hw - 0.05 ? R.tuer.a1 + 0.14 : R.tuer.a0 - 0.14;
            p.schalter = [cm(sx), cm(R.hd - 0.02), 1.05];
          }
        }
        if (n.art === 'wasser') p.liter = n.liter || 0;
        if (n.art === 'tun') Object.assign(p, { was: n.was, label: n.label }); // natur-aussen: something of its own (gg/gg_dinge_tun.js)
        out.push(p);
      });
    });
    return out;
  }
  // ----------------------------------------------------------------- the rules -----------------------------------------------------------------
  // Sources: Feuerungsverordnung der Länder (Muster-FeuVO; in Bayern BayFeuV § 4): Abs. 7 – a fireplace keeps the distances its maker
  // names from anything that burns, without them 40 cm; Abs. 8 – in front of the fire door of a stove for solid fuel a floor that burns
  // gets a plate that does not, 50 cm to the front and 30 cm to the sides. In front of the fire door makers ask for the radiation zone
  // (usually 80 cm) to stay free.
  const OFEN_ABSTAND = 0.4,
    OFEN_VORN = 0.8;
  // what is wrong with thing i where it stands (the others as they are): [{ lvl, k, text, grund }]
  function stoerung(R, liste, i, nurHart) {
    const e = liste[i],
      d = ding(e.d),
      out = [];
    if (!d)
      return [
        {
          lvl: 'hint',
          k: 'unbekannt',
          text: 'Unbekanntes Ding',
          grund: 'Dieses Ding gibt es in der Bibliothek nicht mehr.',
        },
      ];
    const h = huelle(e, R),
      name = d.name,
      add = (lvl, k, text, grund) => out.push({ lvl, k, text, grund });
    // inside the room or on the porch
    const innen = [-R.hw, R.hw, -R.hd, R.hd],
      drin = r => h[0] >= r[0] - 0.005 && h[1] <= r[1] + 0.005 && h[2] >= r[2] - 0.005 && h[3] <= r[3] + 0.005,
      teils = r => flaecheSchn(h, r);
    const aufVer = R.veranda && teils(R.veranda) && !teils(innen);
    // natur-innen: a small thing on a window sill stands partly in the window's niche
    const aufSims =
      d.klein &&
      (R.sims || []).some(
        q => Math.abs(q.z - h[4]) < 0.04 && drin([q.r[0] - 0.05, q.r[1] + 0.05, q.r[2] - 0.05, q.r[3] + 0.05])
      );
    if (aufSims) {
      liste.forEach((q, j) => {
        const dq = ding(q.d);
        if (j !== i && dq && !flach(dq) && schneidet(h, huelle(q, R), 0.015))
          add('warn', 'ueber', `${name} steckt in ${dq.name}`, 'Zwei Dinge können nicht am selben Platz stehen.');
      });
      return out;
    }
    if (!drin(innen) && !(R.veranda && drin(R.veranda))) {
      if (teils(innen) || (R.veranda && teils(R.veranda)))
        add(
          'warn',
          'wand',
          `${name} steht halb in der Wand`,
          'Ein Ding muss ganz im Raum stehen – zur Mitte schieben oder drehen.'
        );
      else add('warn', 'draussen', `${name} steht nicht im Bau`, 'Es liegt außerhalb der Wände.');
      return out;
    }
    if (h[5] > (d.decke ? hangZ(R, e.x, e.y) : R.zh) + 0.02 && !aufVer)
      add(
        'warn',
        'hoch',
        `${name} ist zu hoch für den Raum`,
        `Der Raum ist ${de(R.zh)} m hoch, das Ding reicht bis ${de(h[5])} m.`
      );
    // standing on something: small things need a table, a shelf or a bench under them
    if (d.klein) {
      const z = h[4];
      let traeger = z < 0.03;
      for (const r of R.regal) if (Math.abs(r.z - z) < 0.04 && flaecheSchn(h, r.r, 0.02)) traeger = true;
      if (R.baenke) {
        const B = R.baenke;
        if (Math.abs(z - B.zo) < 0.04 && h[2] < B.u0 + B.ud && h[3] > B.u0) traeger = true;
        if (Math.abs(z - B.zu) < 0.04 && h[2] < B.u0 + B.ud + B.ld && h[3] > B.u0 + B.ud - 0.02) traeger = true;
      }
      liste.forEach((q, j) => {
        const dq = ding(q.d);
        if (j === i || !dq || dq.klein || dq.decke) return;
        const hq = huelle(q, R);
        if (Math.abs(hq[5] - z) < 0.04 && flaecheSchn(h, hq, 0.02)) traeger = true;
      });
      if (!traeger)
        add('hint', 'luft', `${name} steht in der Luft`, 'Kleines gehört auf einen Tisch, ein Brett oder eine Bank.');
    }
    // overlaps: with the other things and with what is built in
    if (!flach(d))
      liste.forEach((q, j) => {
        if (j === i) return;
        const dq = ding(q.d);
        if (!dq || flach(dq)) return;
        const hq = huelle(q, R);
        // a small thing on a table touches it from above – that is meant
        if (schneidet(h, hq, 0.015))
          add('warn', 'ueber', `${name} steckt in ${dq.name}`, 'Zwei Dinge können nicht am selben Platz stehen.');
      });
    // v25-sinn: a rug or a fleece keeps clear of a stove set loose in the room (its plate reaches 30 cm to the sides, 50 cm before the door) – one lay
    // half under the fire
    if (flach(d) && !d.wand && d.kat !== 'ofen' && d.id !== 'ofenplatte')
      for (const q of liste) {
        const dq = ding(q.d);
        if (!dq || dq === d || !/^(kaminofen|holzofen)$/.test(q.d)) continue;
        const a = rectDist(h, huelle(q, R));
        if (a < 0.3)
          add(
            'warn',
            'ofen',
            `${name} liegt ${a < 0.01 ? 'unter dem' : 'nur ' + Math.round(a * 100) + ' cm vom'} Ofen`,
            'Funken und Glut fallen aus der Tür. Der Boden vor dem Ofen bleibt 50 cm weit und an den Seiten 30 cm frei von allem, was brennt.'
          );
      }
    for (const f of R.fest)
      if (!flach(d) && schneidet(h, f, 0.015))
        add(
          'warn',
          'fest',
          `${name} steckt in dem, was eingebaut ist`,
          'Bänke, Ofen, Regal und Garderobe sind fest eingebaut.'
        );
    // natur-innen: what hangs on the wall keeps clear of the built-in shelf boards and of what stands on them
    if (
      d.wand &&
      d.hoch &&
      R.tuer &&
      schneidet(h, [R.tuer.a0 - 0.06, R.tuer.a1 + 0.06, R.hd - 0.15, R.hd + 0.3, 0, 2.0], 0.005)
    )
      add('warn', 'tuer', `${name} hängt vor der Tür`, 'Neben die Tür hängen, nicht darüber oder davor.');
    if (d.wand && d.hoch)
      for (const r of R.regal)
        if (schneidet(h, [...r.r, r.z - 0.18, r.z + 0.28], 0.015))
          add('warn', 'fest', `${name} hängt vor dem Wandregal`, 'Regalbretter brauchen Platz über und unter sich.');
    if (nurHart && out.some(q => q.lvl === 'warn')) return out;
    // the ways: inside the door, on the porch the door's swing and the step
    if (amBoden(d, h) && !flach(d))
      for (const z of freiZonen(R))
        if (flaecheSchn(h, z.r, 0.005)) {
          if (z.k === 'tuer')
            add(
              'warn',
              'tuer',
              `${name} versperrt den Eingang`,
              'Gleich hinter der Tür braucht man einen Schritt Platz zum Hereinkommen.'
            );
          else
            add(
              'warn',
              'tuer',
              `Die Tür geht nicht auf: ${name} steht im Weg`,
              'Die Tür schlägt nach außen auf die Veranda, dort bleibt Platz für sie und den Weg zur Stufe.'
            );
        }
    // windows: nothing higher than the sill right in front of one
    if (!aufVer && !flach(d) && !d.klein && !d.fenster)
      // natur-innen: fenster – a curtain hangs there
      for (const f of R.fenster) {
        const wr =
          f.wand === 'h'
            ? [f.a0, f.a1, -R.hd, -R.hd + 0.4]
            : f.wand === 'v'
              ? [f.a0, f.a1, R.hd - 0.4, R.hd]
              : f.wand === 'l'
                ? [-R.hw, -R.hw + 0.4, f.a0, f.a1]
                : [R.hw - 0.4, R.hw, f.a0, f.a1];
        if (flaecheSchn(h, wr, 0.03) && h[5] > f.s + 0.03 && h[4] < f.h - 0.05)
          add(
            'hint',
            'fenster',
            `${name} verstellt ein Fenster`,
            `Das Fenster beginnt ${de(f.s)} m über dem Boden – davor nur, was niedriger ist, sonst geht es nicht auf und das Licht fehlt.`
          );
      }
    // the stove: its distances (wood and cloth burn)
    if (R.ofen && !aufVer) {
      const o = R.ofen.r,
        a = rectDist(h, o),
        A = R.ofen.auf || [0, -1], // natur-haeuser: the way its door looks (a sauna's to the back)
        vorn = A[0]
          ? [A[0] > 0 ? o[1] : o[0] - OFEN_VORN, A[0] > 0 ? o[1] + OFEN_VORN : o[0], o[2] - 0.3, o[3] + 0.3]
          : [o[0] - 0.3, o[1] + 0.3, A[1] > 0 ? o[3] : o[2] - OFEN_VORN, A[1] > 0 ? o[3] + OFEN_VORN : o[2]];
      if (a < OFEN_ABSTAND - 0.005)
        add(
          'warn',
          'ofen',
          `${name} ist ${a < 0.01 ? 'direkt am' : 'nur ' + Math.round(a * 100) + ' cm vom'} Ofen`,
          R.ofen.strom
            ? `Was brennen kann, bleibt ${Math.round(OFEN_ABSTAND * 100)} cm vom Ofen weg, wenn in seiner Anleitung nichts anderes steht.`
            : `Was brennen kann, bleibt ${Math.round(OFEN_ABSTAND * 100)} cm vom Ofen weg, wenn der Hersteller nichts anderes sagt (Feuerungsverordnung § 4 Abs. 7).`
        );
      else if (!d.wand && !R.ofen.strom && flaecheSchn(h, vorn, 0.01))
        add(
          'warn',
          'ofen',
          `${name} steht vor der Ofentür`,
          'Vor der Feuertür bleibt der Strahlungsbereich frei – meist 80 cm (Herstellerangabe); dort wird auch Holz nachgelegt.'
        );
    }
    return out;
  }
  // the first seat or bed one cannot get to (null: all reached) – one place of a thing (or of a sauna bench) is enough: one slides along
  function ohneWeg(R, liste, W) {
    const G = new Map();
    for (const n of nutzenVon(R, liste)) {
      if (!(n.art === 'sitzen' || n.art === 'liegen') || !n.zu) continue;
      const k = n.d ? 'i' + n.i : 'f' + n.fest,
        g = G.get(k) || { n, ok: false };
      // (natur-innen: a wide bed is reached from its edge, not from its middle)
      const breit = n.d && n.art === 'liegen' ? Math.min(ding(n.d).mass[0], ding(n.d).mass[2]) / 2 + 0.3 : 0;
      if (!g.ok && W.ok(n.zu[0], n.zu[1], n.fest ? 0.45 : Math.max(0.65, breit))) g.ok = true;
      G.set(k, g);
    }
    for (const g of G.values()) if (!g.ok) return g.n;
    return null;
  }
  function pruefeR(R, liste) {
    const out = [];
    liste.forEach((e, i) => {
      for (const n of stoerung(R, liste, i)) out.push(Object.assign(n, { i }));
    });
    // the way to every seat and bed
    const W = weg(R, liste);
    if (R.tuer && !W.drinnen)
      out.push({
        lvl: 'warn',
        k: 'eingang',
        text: 'Der Eingang ist zugestellt',
        grund: 'Hinter der Tür steht etwas – man kommt nicht herein.',
        i: -1,
      });
    else if (R.tuer) {
      // (open buildings and small things are reached from every side)
      const n = ohneWeg(R, liste, W);
      if (n) {
        const nm = n.d ? ding(n.d).name : n.fest === 'oben' ? 'obere Bank' : 'untere Bank';
        out.push({
          lvl: 'warn',
          k: 'weg',
          text: `Kein Weg zu: ${nm}`,
          grund: 'Zwischen den Dingen bleibt kein Durchgang (eine Person braucht rund 45 cm).',
          i: n.i,
        });
      }
    }
    // too much for the room: more than half of the floor covered, or only little of it reached
    const fl = 2 * R.hw * (2 * R.hd);
    let belegt = 0;
    liste.forEach(e => {
      const d = ding(e.d),
        h = d && huelle(e, R);
      if (h && amBoden(d, h) && flaecheSchn(h, [-R.hw, R.hw, -R.hd, R.hd])) belegt += (h[1] - h[0]) * (h[3] - h[2]);
    });
    // (feat/einrichtung-draussen: a thing on its own fills its own small place – no note)
    if (
      R.typ !== 'ding' &&
      (belegt > fl * 0.55 || ((R.kind === 'laube' || R.kind === 'orangerie') && W.drinnen && W.anteil() < 0.25))
    )
      out.push({
        lvl: 'hint',
        k: 'voll',
        text: 'Zu viel für den Raum',
        grund: `Möbel bedecken ${Math.round((belegt / fl) * 100)} % des Bodens – mehr als die Hälfte wirkt vollgestellt.`,
        i: -1,
      });
    // the built-ins themselves: the sauna's lower bench beside the stove
    if (R.ofen && R.baenke) {
      const B = R.baenke,
        a = Math.min(
          rectDist(R.ofen.r, [B.x0, B.x1, B.u0, B.u0 + B.ud]),
          rectDist(R.ofen.r, [B.xu0, B.xu1, B.u0, B.u0 + B.ud + B.ld])
        );
      if (a < 0.1)
        out.push({
          lvl: 'hint',
          k: 'ofenbank',
          text: `Die Bänke sind ${Math.round(a * 100)} cm vom Ofen`,
          grund:
            'Saunaöfen nennen ihren Abstand zu den Bänken (oft 10–20 cm mit Schutzgitter) – im Zweifel 40 cm (Feuerungsverordnung § 4 Abs. 7). Ein größerer Raum oder der Ofen auf der anderen Seite hilft.',
          i: -1,
        });
    }
    if (!out.some(n => n.lvl === 'warn') && liste.length)
      out.push({
        lvl: 'gut',
        k: 'passt',
        text: 'Alles hat Platz',
        grund: 'Der Eingang ist frei, zu jedem Sitz führt ein Weg.',
        i: -1,
      });
    return out;
  }
  // --------------------------------------------------------------- laying out a set ---------------------------------------------------------------
  // natur-innen (to the end mark): the poses for the requests only the ready rooms have (gbau/gb_innen_saetze.js), or null
  const wand1 = (R, d, w, a) => {
    const hy = d.mass[2] / 2 + 0.01 + (R.kind === 'sauna' ? 0.012 : R.inS || 0),
      az = WANDAZ[w];
    return w === 'h'
      ? { x: a, y: -R.hd + hy, az }
      : w === 'v'
        ? { x: a, y: R.hd - hy, az }
        : w === 'l'
          ? { x: -R.hw + hy, y: a, az }
          : { x: R.hw - hy, y: a, az };
  };
  // small turns and shifts, the same every time: from the request's number and the variant
  const zufallK = (rq, k) => {
    const v = Math.sin((rq.nr || 0) * 12.9898 + (rq.v || 0) * 78.233 + k * 37.719) * 43758.5453;
    return (v - Math.floor(v)) * 2 - 1;
  };
  function kandidatenRaum(R, rq, d, platz) {
    const hx = d.mass[0] / 2,
      hy = d.mass[2] / 2,
      C = [],
      fertig = () =>
        C.map(q =>
          Object.assign({ d: d.id }, q, {
            x: cm(q.x),
            y: cm(q.y),
            z: cm(q.z || 0),
            az: ((Math.round(q.az) % 360) + 360) % 360,
          })
        ),
      vorn = p => {
        const [s, c] = achse(p.az);
        return [-c, s, s, c]; // its front and its side
      };
    // a lamp stands beside the chair, hangs on the wall behind it when it is a wall lamp
    if (rq.bei && platz[rq.bei] && !(d.wand && d.hoch)) {
      const p = platz[rq.bei],
        dp = ding(p.d),
        [fx, fy, sx, sy] = vorn(p),
        tief = Math.max(-dp.mass[2] / 2 + hy, -0.1);
      for (const t of [tief, 0, 0.2, -dp.mass[2] / 2 + hy, 0.35])
        for (const sg of (rq.v || 0) % 2 ? [-1, 1] : [1, -1])
          for (const g of [0.04, 0.12, 0.22]) {
            const a = sg * (dp.mass[0] / 2 + hx + g);
            C.push({ x: p.x + sx * a + fx * t, y: p.y + sy * a + fy * t, az: Math.round(p.az / 90) * 90 });
          }
      return fertig();
    }
    if (rq.ueber) {
      const p = platz[rq.ueber];
      if (!p || !d.hoch) return [];
      const w = Object.keys(WANDAZ).find(k => WANDAZ[k] === p.az);
      if (!w) return [];
      const a = w === 'h' || w === 'v' ? p.x : p.y,
        top = huelle(p, R)[5],
        z = Math.max(rq.hoch || d.hoch, top < 1.3 ? top + 0.08 : 0);
      for (const t of [0, 0.1, -0.1, 0.25, -0.25, 0.45, -0.45, 0.7, -0.7])
        C.push(Object.assign(wand1(R, d, w, a + t), { z }));
      return fertig();
    }
    if (rq.fenster) {
      for (const f of R.fenster) {
        if (f.s < 0.2 || f.a1 - f.a0 > d.mass[0] - 0.1) continue;
        const z = f.h - d.mass[1] + 0.09;
        C.push(Object.assign(wand1(R, d, f.wand, (f.a0 + f.a1) / 2), { z }));
      }
      return fertig();
    }
    if (rq.sims) {
      for (const q of R.sims || []) {
        const lang = q.wand === 'l' || q.wand === 'r',
          [a0, a1] = lang ? [q.r[2], q.r[3]] : [q.r[0], q.r[1]],
          m = lang ? (q.r[0] + q.r[1]) / 2 : (q.r[2] + q.r[3]) / 2;
        for (const t of [0.62, 0.4, 0.75, 0.25]) {
          const a = a0 + (a1 - a0) * t;
          if (a - hx < a0 || a + hx > a1) continue;
          C.push(Object.assign(lang ? { x: m, y: a } : { x: a, y: m }, { az: WANDAZ[q.wand], z: q.z }));
        }
      }
      return fertig();
    }
    if (rq.auf && rq.p && platz[rq.auf]) {
      const p = platz[rq.auf],
        dp = ding(p.d),
        [fx, fy, sx, sy] = vorn(p),
        rund = Math.abs(dp.mass[0] - dp.mass[2]) < 0.05 && dp.mass[0] > 0.5 ? 0.8 : 1;
      rq.p.concat([[0, 0]]).forEach(([u, v], k) => {
        const a = u * (dp.mass[0] / 2) * rund,
          b = v * (dp.mass[2] / 2) * rund;
        if (Math.abs(a) + hx > dp.mass[0] / 2 + 0.02 || Math.abs(b) + hy > dp.mass[2] / 2 + 0.02) return;
        C.push({
          x: p.x + sx * a + fx * b,
          y: p.y + sy * a + fy * b,
          az: p.az + (rq.dreh || 0) + (rq.wirr || 0) * zufallK(rq, k),
          z: (p.z || 0) + dp.mass[1],
        });
      });
      return fertig();
    }
    if (rq.auf0 && platz[rq.auf0]) {
      const p = platz[rq.auf0];
      for (const [a, b] of [
        [0.1, 0.05],
        [0, 0],
        [-0.1, 0.1],
      ])
        C.push({ x: p.x + a, y: p.y + b, az: 90 + 24 * zufallK(rq, 1), z: 0 });
      return fertig();
    }
    // a small rug before a bed or a chair
    if (rq.vor0 && platz[rq.vor0] && flach(d)) {
      const p = platz[rq.vor0],
        dp = ding(p.d),
        [fx, fy, sx, sy] = vorn(p);
      for (const g of [0.06, -0.12, 0.2, -0.3])
        for (const a of [0, 0.25, -0.25, 0.5, -0.5])
          C.push({
            x: p.x + fx * (dp.mass[2] / 2 + hy + g) + sx * a,
            y: p.y + fy * (dp.mass[2] / 2 + hy + g) + sy * a,
            az: p.az + 5 * zufallK(rq, 2),
          });
      if (!rq.mitte) return fertig();
    }
    if (rq.ecke && rq.schraeg) {
      for (const k of rq.ecke) {
        const sx = k[1] === 'l' ? -1 : 1,
          sy = k[0] === 'h' ? -1 : 1,
          // the front looks to the middle: its front is the y axis (−cos az, sin az)
          az = (Math.atan2(-sy, sx) * 180) / Math.PI,
          [s, c] = achse(az),
          ex = Math.abs(hx * s) + Math.abs(hy * c) + 0.02 + (rq.wandweg || 0),
          ey = Math.abs(hx * c) + Math.abs(hy * s) + 0.02 + (rq.wandweg || 0);
        // the back corners may stand close: the box of a turned thing is larger than the thing – 6 cm nearer the corner
        for (const g of [0, 0.12]) C.push({ x: sx * (R.hw - ex - g), y: sy * (R.hd - ey - g), az });
        for (const a of sy < 0 ? [90, sx < 0 ? 180 : 0] : [sx < 0 ? 180 : 0]) {
          const [s2, c2] = achse(a),
            e2 = Math.abs(hx * s2) + Math.abs(hy * c2) + 0.02 + (rq.wandweg || 0) * 0.6,
            f2 = Math.abs(hx * c2) + Math.abs(hy * s2) + 0.02 + (rq.wandweg || 0) * 0.6;
          C.push({ x: sx * (R.hw - e2), y: sy * (R.hd - f2), az: a });
        }
      }
      return fertig();
    }
    if (rq.decke && d.decke && rq.h !== undefined) {
      const p = platz[rq.decke],
        P = p
          ? [[p.x, p.y]]
          : rq.decke === 'ecke'
            ? [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([a, b]) => [a * ((rq.v || 0) % 2 ? -1 : 1) * (R.hw - hx - 0.12), b * (R.hd - hy - 0.12)])
            : [
                [0, 0],
                [0, -0.3],
                [0, 0.3],
                [0.3, 0],
                [-0.3, 0],
              ];
      for (const [x, y] of P) {
        const z = hangSeil(R, d, x, y, rq.h);
        // over the heads, or over a table or in a corner where nobody walks
        if (!p && rq.decke !== 'ecke' && z - d.mass[1] < 1.84) continue;
        C.push({ x, y, az: 90, z });
      }
      return fertig();
    }
    return null;
  }
  // natur-innen end
  // the poses to try for one request, best first
  function kandidaten(R, rq, d, platz) {
    const E = kandidatenRaum(R, rq, d, platz); // natur-innen
    if (E) return E;
    const C = [],
      hx = d.mass[0] / 2,
      hy = d.mass[2] / 2,
      steps = (a0, a1, pref) => {
        const out = [],
          L = a1 - a0;
        if (L < 0) return out;
        const st = 0.05,
          n = Math.floor(L / st + 1e-6);
        for (let k = 0; k <= n; k++) out.push(a0 + k * st);
        if (pref === 'mitte') out.sort((p, q) => Math.abs(p - (a0 + a1) / 2) - Math.abs(q - (a0 + a1) / 2));
        else if (pref === 'vorn' || pref === 'ende') out.reverse();
        return out;
      };
    if (rq.wand) {
      const z = d.wand && d.hoch ? rq.hoch || d.hoch : 0;
      for (const w of rq.wand) {
        const az = WANDAZ[w],
          inS = R.kind === 'sauna' ? 0.012 : R.inS || 0;
        if (w === 'h' || w === 'v') {
          const y = w === 'h' ? -R.hd + inS + hy + 0.01 : R.hd - inS - hy - 0.01;
          for (const x of steps(
            -R.hw + hx + 0.02,
            R.hw - hx - 0.02,
            rq.an === 'mitte' ? 'mitte' : rq.an === 'ecke' ? 'anfang' : 'mitte'
          ))
            C.push({ d: d.id, x, y, az, z });
        } else {
          const x = w === 'l' ? -R.hw + inS + hy + 0.01 : R.hw - inS - hy - 0.01;
          for (const y of steps(
            -R.hd + hx + 0.02,
            R.hd - hx - 0.02,
            rq.an === 'vorn' ? 'vorn' : rq.an === 'mitte' ? 'mitte' : 'hinten'
          ))
            C.push({ d: d.id, x, y, az, z });
        }
      }
    } else if (rq.mitte) {
      // the middle of the room, then round it
      for (let k = 0; k < 25; k++) {
        const r = 0.1 * Math.ceil(k / 8) * 2,
          a = (k % 8) * (Math.PI / 4);
        C.push({ d: d.id, x: Math.cos(a) * r, y: Math.sin(a) * r - (R.tuer ? 0.15 : 0), az: 90, z: 0 });
      }
    } else if (rq.vor && platz[rq.vor]) {
      // in front of a thing (a table before the bench): centred, then sliding along it
      const p = platz[rq.vor],
        dp = ding(p.d),
        [s, c] = achse(p.az),
        fx = -c,
        fy = s,
        off = dp.mass[2] / 2 + 0.08 + hy,
        span = Math.max(0, dp.mass[0] / 2);
      for (let k = 0; k <= 12; k++) {
        const t = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05;
        if (Math.abs(t) > span) continue;
        C.push({ d: d.id, x: p.x + fx * off + s * t, y: p.y + fy * off + c * t, az: p.az, z: 0 });
      }
    } else if (rq.um && platz[rq.um]) {
      // seats round a table, looking at it: along its free long side, then at its ends
      const p = platz[rq.um],
        dp = ding(p.d),
        [s, c] = achse(p.az),
        fx = -c,
        fy = s,
        tw = dp.mass[0] / 2,
        tt = dp.mass[2] / 2,
        tief = hy + 0.02;
      for (const t of [-0.28, 0.28, 0, -0.45, 0.45])
        if (Math.abs(t) <= tw)
          C.push({
            d: d.id,
            x: p.x + fx * (tt + tief) + s * t,
            y: p.y + fy * (tt + tief) + c * t,
            az: (p.az + 180) % 360,
            z: 0,
          });
      for (const sg of [-1, 1])
        C.push({
          d: d.id,
          x: p.x + s * sg * (tw + tief),
          y: p.y + c * sg * (tw + tief),
          az: (p.az + (sg > 0 ? 270 : 90)) % 360,
          z: 0,
        });
      for (const t of [-0.28, 0.28, 0])
        if (Math.abs(t) <= tw)
          C.push({ d: d.id, x: p.x - fx * (tt + tief) + s * t, y: p.y - fy * (tt + tief) + c * t, az: p.az, z: 0 });
    } else if (rq.auf && platz[rq.auf]) {
      const p = platz[rq.auf],
        dp = ding(p.d),
        [s, c] = achse(p.az);
      for (const t of [0, 0.2, -0.2, 0.35, -0.35])
        if (Math.abs(t) + hx <= dp.mass[0] / 2)
          C.push({ d: d.id, x: p.x + s * t, y: p.y + c * t, az: p.az, z: (p.z || 0) + dp.mass[1] });
    } else if (rq.unter && platz[rq.unter]) {
      const p = platz[rq.unter];
      for (const [dx, dy] of [
        [0, 0],
        [0, 0.1],
        [0, -0.1],
        [0.1, 0],
        [-0.1, 0],
      ])
        C.push({ d: d.id, x: p.x + dx, y: p.y + dy, az: p.az, z: 0 });
    } else if (rq.decke) {
      const p = platz[rq.decke];
      if (p) C.push({ d: d.id, x: p.x, y: p.y, az: p.az, z: hangZ(R, p.x, p.y) });
      C.push({ d: d.id, x: 0, y: 0, az: 90, z: hangZ(R, 0, 0) });
    } else if (rq.regal !== undefined) {
      const B = R.regal[rq.regal] || R.regal[0];
      if (B) {
        const az = WANDAZ[B.wand],
          lang = B.wand === 'l' || B.wand === 'r',
          [a0, a1] = lang ? [B.r[2], B.r[3]] : [B.r[0], B.r[1]],
          // the back of the thing against the wall the board hangs on (a deep thing may stand out over its edge)
          m = { h: B.r[2] + hy + 0.01, v: B.r[3] - hy - 0.01, l: B.r[0] + hy + 0.01, r: B.r[1] - hy - 0.01 }[B.wand],
          w2 = Math.max(hx, hy);
        for (const a of steps(a0 + w2 + 0.03, a1 - w2 - 0.03, 'anfang'))
          C.push(lang ? { d: d.id, x: m, y: a, az, z: B.z } : { d: d.id, x: a, y: m, az, z: B.z });
      }
    } else if (rq.ecke) {
      for (const k of rq.ecke) {
        const sx = k[1] === 'l' ? -1 : 1,
          sy = k[0] === 'h' ? -1 : 1,
          m = Math.max(hx, hy) + 0.03;
        C.push({ d: d.id, x: sx * (R.hw - m), y: sy * (R.hd - m), az: 90, z: 0 });
      }
    } else if (rq.veranda && R.veranda) {
      const V = R.veranda,
        y = V[2] + hy + 0.03;
      for (const x of steps(V[0] + hx, V[1] - hx, 'anfang').sort((p, q) => Math.abs(q) - Math.abs(p)))
        C.push({ d: d.id, x, y, az: 90, z: 0 });
    } else if (rq.bank && R.baenke) {
      const B = R.baenke,
        oben = rq.bank === 'oben',
        y = oben ? B.u0 + B.ud / 2 : B.u0 + B.ud + B.ld / 2,
        z = oben ? B.zo : B.zu,
        weit = R.ofen ? (R.ofen.x > 0 ? -1 : 1) : 1;
      if (oben)
        for (const sg of [weit, -weit]) C.push({ d: d.id, x: sg * (B.x1 - hx - 0.04), y, az: sg > 0 ? 0 : 180, z });
      else
        for (const x of steps(B.x0 + hx + 0.03, B.x1 - hx - 0.03, R.ofen && R.ofen.x > 0 ? 'ende' : 'anfang'))
          C.push({ d: d.id, x, y, az: 90, z });
    }
    // natur-innen: a chair pushed back a little, not quite straight (rq.wirr: degrees)
    if (rq.wirr)
      C.forEach((q, k) => (q.az = (((Math.round(q.az + rq.wirr * zufallK(rq, k + 3)) % 360) + 360) % 360) | 0));
    return C.map(q => Object.assign(q, { x: cm(q.x), y: cm(q.y), z: cm(q.z || 0) }));
  }
  // a set laid out for the room: the requests in order, each at the first pose that disturbs nothing and keeps every seat reachable
  function lege(R, satz) {
    const rqs = (SAETZE[R.kind] || {})[satz] || GBRAEUME.satz(R.kind, satz) || [], // natur-innen: the ready rooms
      liste = [],
      platz = {};
    for (const rq of rqs) {
      const n = rq.n || 1;
      for (let k = 0; k < n; k++) {
        let gesetzt = null;
        for (const id of [rq.d, ...(rq.alt || [])]) {
          const d = ding(id);
          if (!d) continue;
          for (const c of kandidaten(R, rq, d, platz)) {
            liste.push(c);
            const i = liste.length - 1,
              bad = stoerung(R, liste, i, true).some(q => q.lvl === 'warn' || q.k === 'fenster' || q.k === 'luft');
            let ok = !bad;
            if (
              ok &&
              (amBoden(d, huelle(c, R)) || (d.nutzen || []).some(u => u.art === 'sitzen' || u.art === 'liegen'))
            ) {
              const W = weg(R, liste);
              ok = !R.tuer || (W.drinnen > 0 && !ohneWeg(R, liste, W));
            }
            if (ok) {
              gesetzt = c;
              break;
            }
            liste.pop();
          }
          if (gesetzt) break;
        }
        if (gesetzt && rq.id && !platz[rq.id]) platz[rq.id] = gesetzt;
      }
    }
    return liste;
  }
  // ------------------------------------------------------------- with GBBAU.build -------------------------------------------------------------
  const MEMO = new Map();
  const merke = (k, f) => {
    if (MEMO.has(k)) return MEMO.get(k);
    const v = f();
    if (MEMO.size > 300) MEMO.delete(MEMO.keys().next().value);
    MEMO.set(k, v);
    return v;
  };
  const satzVon = (kind, o) =>
    o.einr && ((SAETZE[kind] && SAETZE[kind][o.einr]) || GBRAEUME.raum(kind, o.einr)) ? o.einr : STANDARD[kind]; // natur-innen: ready rooms
  // natur-innen: the finish of walls, ceiling and floor in effect
  const lookVon = (kind, o) => {
    const r = GBRAEUME.raum(kind, o.einr);
    return GBINNENRAUM.look(o, r && r.look);
  };
  // the hook GBBAU.build calls: the room, the list in effect, the loose things' colliders
  const HOOK = {
    fuer: (T0, o) =>
      !!o && ((T0.kind === 'haus' && !!artVon(T0)) || NUTZ_TYP.has(T0.id) || NUTZ_INNEN.has(T0.def.innen)),
    bau(T0, o, B, K, extra) {
      const R = raumVon(T0, o, B, extra);
      // natur-innen: a ready room brings its own things to hang coats on – without the plain built-in rail and its jacket
      if (R.kind === 'laube' && GBRAEUME.raum(R.kind, o.einr)) {
        const n = K.P.length;
        for (let i = n - 1; i >= 0; i--) if (K.P[i].bt === 'Garderobe' || K.P[i].bt === 'Jacke') K.P.splice(i, 1);
        if (K.P.length < n)
          R.fest = R.fest.filter(f => !(Math.abs(f[4] - 0.95) < 0.001 && Math.abs(f[5] - 1.68) < 0.001));
      }
      // natur-innen: the finish of the room; under a flat ceiling nothing reaches up to the rafters
      if (R.kind && T0.kind === 'haus') {
        const LK = lookVon(R.kind, o);
        R.inS = GBINNENRAUM.baue(K, T0, o, B, GBBAU.T, LK);
        if (GBINNENRAUM.istFlach(LK.decke) && GBINNENRAUM.kann(T0, o)) R.dach = null;
      }
      const satz = satzVon(R.kind, o),
        key = T0.id + '|' + JSON.stringify(Object.assign({}, o, { moebel: 0, einr: 0 })) + '|' + satz,
        eigen = Array.isArray(o.moebel),
        liste = eigen
          ? o.moebel.filter(e => !!ding(e.d))
          : o.innen === 'leer' && !(ANBAU[T0.id] && o.einr) // natur-innen: a room at a house is empty until one furnishes it
            ? []
            : merke(key, () => lege(R, satz)).map(e => Object.assign({}, e));
      // natur-aussen: torches, a lamp on a hook, an arch stand in the lawn; what hangs on a wall has no foot
      if (T0.id === 'ding' && liste.length && liste.every(e => ding(e.d).rasen || (ding(e.d).wand && ding(e.d).hoch)))
        B.bare = false;
      // colliders: what stands on the floor and is more than a hand high (a chair, not a rug; nothing on a table or high on a wall)
      for (const e of liste) {
        const d = ding(e.d),
          h = huelle(e, R);
        // natur-szenen: an arch, a string of lights between two posts is solid only where it says so (d.fest, in its own frame)
        if (h && d.fest && e.az === 90) {
          for (const f of d.fest) K.col(e.x + f[0], e.x + f[1], e.y + f[2], e.y + f[3], B.zf + h[4], B.zf + f[4]);
          // (planer „Ideen“: a building out of a picture has its floor and its doors, grund/ideen/id_eigen.js)
          for (const f of d.boeden || []) K.walk(e.x + f[0], e.x + f[1], e.y + f[2], e.y + f[3], B.zf + f[4]);
          for (const q of d.tueren || [])
            B.doors.push({ ...q, x: e.x + q.x, y: e.y + q.y, dir: 1, z0: B.zf + q.z0, z1: B.zf + q.z1 });
        } else if (h && amBoden(d, h) && h[5] - h[4] > 0.12) K.col(h[0], h[1], h[2], h[3], B.zf + h[4], B.zf + h[5]);
      }
      // natur-innen: a stove's flue goes on from its pipe through ceiling and roof → where the smoke comes out
      const rohre = {};
      if (T0.kind === 'haus')
        liste.forEach((e, i) => {
          const q = ding(e.d).rohr;
          if (!q) return;
          const flach =
              !!(extra && extra.zc) || (GBINNENRAUM.kann(T0, o) && GBINNENRAUM.istFlach(lookVon(R.kind, o).decke)),
            m = GBINNENRAUM.rohr(
              K,
              B,
              ...lokal(e, ...q.at),
              { r: q.r, z: q.z + (e.z || 0) },
              flach ? B.zf + R.zh : null
            );
          if (m) rohre[i] = m;
        });
      return {
        raum: R,
        liste,
        eigen,
        rohre, // natur-innen
        satz: eigen ? 'eigen' : (o.innen === 'leer' && !(ANBAU[T0.id] && o.einr)) || !R.kind ? 'leer' : satz,
        // feat/einrichtung-draussen: a thing on its own is called by its name
        name: T0.id === 'ding' && liste[0] && ding(liste[0].d) ? ding(liste[0].d).name : undefined,
        // … and costs what it costs (natur-szenen: with everything that stands on it – a set table)
        preis: T0.id === 'ding' && liste[0] ? liste.reduce((s, e) => s + ((ding(e.d) || {}).preis || 0), 0) : undefined,
        // … and wants so much free room all round, metres (a trampoline, a slide: gb_regeln.js)
        platz: (T0.id === 'ding' && liste[0] && (ding(liste[0].d) || {}).platz) || undefined,
        // … or only before it (a heat pump)
        vorn: (T0.id === 'ding' && liste[0] && (ding(liste[0].d) || {}).vorn) || undefined,
        // natur-aussen: … and hangs on the wall of a house (a lamp, a wreath)
        offen: (T0.id === 'ding' && !!liste[0] && !!ding(liste[0].d) && ding(liste[0].d).fest) || undefined, // natur-szenen
        // (V53: … or over one's head: a lamp under the rafters is in no table's way)
        haengt:
          T0.id === 'ding' &&
          !!liste[0] &&
          !!ding(liste[0].d) &&
          (!!(ding(liste[0].d).wand && ding(liste[0].d).hoch) || liste.every(e => (e.z || 0) >= 1.9)),
        // natur-aussen: … was put on the lawn: the grass is short below it, not trodden to the ground – that only round a fire (gb_3d.js bare)
        frisch:
          T0.id === 'ding' &&
          !liste.some(e => ((ding(e.d) || {}).nutzen || []).some(n => n.art === 'feuer' && n.at[2] < 0.3)),
      };
    },
  };
  if (GBBAU.EXT) GBBAU.EXT.innen = HOOK;
  // ---- planer „Ideen“ (F23): what one uses is on the same side of a wall as oneself ----
  // the walls of a building in its own frame, [x0, x1, y0, y1, how high they go]. What stands in its room is none, nor is a post; a house out of a picture lists its own
  const waende = B => {
    const { hw, hd } = B.innen.raum,
      aussen = ([x0, x1, y0, y1]) => x0 < -hw - 0.02 || x1 > hw + 0.02 || y0 < -hd - 0.02 || y1 > hd + 0.02;
    return (
      B.innen.offen ||
      B.cols
        .filter(c => aussen(c) && Math.max(c[1] - c[0], c[3] - c[2]) > 0.3)
        .map(([x0, x1, y0, y1, , z]) => [x0, x1, y0, y1, z])
    );
  };
  // is a wall of the building B between two places of its frame, h metres over its ground, or a door that is shut (zu(door) says so)
  function wand(B, [x, y], [u, v], h, zu) {
    // (do the ways from here to there and from p to q cross)
    const schneidet = (px, py, qx, qy) => {
      const d = (u - x) * (qy - py) - (v - y) * (qx - px);
      if (Math.abs(d) < 1e-9) return false;
      const s = ((px - x) * (qy - py) - (py - y) * (qx - px)) / d,
        t = ((px - x) * (v - y) - (py - y) * (u - x)) / d;
      return s > 0 && s < 1 && t >= 0 && t <= 1;
    };
    return (
      waende(B).some(([x0, x1, y0, y1, z]) => z > h && (schneidet(x0, y0, x1, y1) || schneidet(x0, y1, x1, y0))) ||
      B.doors.some(d => {
        const a = rad(d.dreh || 0),
          w = (d.dir || 1) * d.w;
        return schneidet(d.x, d.y, d.x + Math.cos(a) * w, d.y + Math.sin(a) * w) && zu(d);
      })
    );
  }
  // the furnishing in effect of a building: B.innen (or null for a type this module does not furnish)
  const von = (typ, o) => {
    const B = GBBAU.build(typ, o || {});
    return B && B.innen ? B.innen : null;
  };
  // the room of a type with these options (without its furniture)
  const raum = (typ, o) => {
    const I = von(typ, Object.assign({}, o, { moebel: [] }));
    return I ? I.raum : null;
  };
  // the set for this type at this size (satz: 'schlicht' | 'gemuetlich' | 'leer'; default: o.einr or the kind's own)
  function vorschlag(typ, o = {}, satz) {
    const R = raum(typ, o);
    if (!R) return [];
    const s = satz && (SAETZE[R.kind][satz] || GBRAEUME.raum(R.kind, satz)) ? satz : satzVon(R.kind, o); // natur-innen
    return lege(R, s).map(e => Object.assign({}, e));
  }
  const listeVon = (typ, o, liste) => {
    if (Array.isArray(liste)) return { R: raum(typ, o), L: liste.filter(e => e && ding(e.d)) };
    const I = von(typ, o);
    return I ? { R: I.raum, L: I.liste } : { R: null, L: [] };
  };
  function pruefe(typ, o = {}, liste) {
    const { R, L } = listeVon(typ, o, liste);
    return R ? pruefeR(R, L) : [];
  }
  function nutzen(typ, o = {}, liste) {
    const { R, L } = listeVon(typ, o, liste);
    return R ? nutzenVon(R, L) : [];
  }
  // where thing d goes near the point (x, y) of the building's frame: a wall thing to the nearest wall, a small thing onto the table,
  // shelf or bench under the point, a hanging thing to the ceiling, anything else on the floor with its back to the nearest wall when
  // it is close to one. → { d, x, y, az, z } (az: the one given, or what suits)
  function stelle(typ, o, id, x, y, liste, az) {
    const d = ding(id),
      { R, L } = listeVon(typ, o, liste);
    if (!d || !R) return null;
    const hx = d.mass[0] / 2,
      hy = d.mass[2] / 2,
      wd = { h: y + R.hd, v: R.hd - y, l: x + R.hw, r: R.hw - x },
      near = Object.keys(wd).sort((a, b) => wd[a] - wd[b])[0],
      inS = R.kind === 'sauna' ? 0.012 : R.inS || 0;
    const anWand = w => {
      const a = WANDAZ[w];
      if (w === 'h') return { x, y: -R.hd + inS + hy + 0.01, az: a };
      if (w === 'v') return { x, y: R.hd - inS - hy - 0.01, az: a };
      if (w === 'l') return { x: -R.hw + inS + hy + 0.01, y, az: a };
      return { x: R.hw - inS - hy - 0.01, y, az: a };
    };
    let p;
    if (d.wand && d.hoch) p = Object.assign(anWand(near), { z: d.hoch });
    else if (d.decke)
      p = { x, y, az: Number.isFinite(az) ? az : 90, z: hangSeil(R, d, x, y, d.unten ?? 1.95) }; // natur-innen: on its cord
    else if (d.klein) {
      // the highest surface under the point: a table, a shelf board, a sauna bench – else the floor
      let z = 0,
        a = Number.isFinite(az) ? az : 90;
      for (const r of R.regal)
        if (x >= r.r[0] - 0.05 && x <= r.r[1] + 0.05 && y >= r.r[2] - 0.05 && y <= r.r[3] + 0.05 && r.z > z) {
          z = r.z;
          a = WANDAZ[r.wand];
          if (r.wand === 'l' || r.wand === 'r') x = (r.r[0] + r.r[1]) / 2;
          else y = (r.r[2] + r.r[3]) / 2;
        }
      // natur-innen: a window sill
      for (const r of R.sims || [])
        if (x >= r.r[0] - 0.05 && x <= r.r[1] + 0.05 && y >= r.r[2] - 0.12 && y <= r.r[3] + 0.12 && r.z > z) {
          z = r.z;
          a = WANDAZ[r.wand];
          if (r.wand === 'l' || r.wand === 'r') x = (r.r[0] + r.r[1]) / 2;
          else y = (r.r[2] + r.r[3]) / 2;
        }
      if (R.baenke) {
        const B = R.baenke;
        if (y >= B.u0 && y <= B.u0 + B.ud && B.zo > z) z = B.zo;
        else if (y > B.u0 + B.ud && y <= B.u0 + B.ud + B.ld && B.zu > z) z = B.zu;
      }
      for (const q of L) {
        const dq = ding(q.d);
        if (!dq || dq.klein || dq.decke || flach(dq)) continue;
        const hq = huelle(q, R);
        if (x >= hq[0] && x <= hq[1] && y >= hq[2] && y <= hq[3] && hq[5] > z && hq[5] < 1.3) z = hq[5];
      }
      p = { x, y, az: a, z };
    } else if (d.wand || wd[near] < Math.max(hx, hy) + 0.25) p = Object.assign(anWand(near), { z: 0 });
    else p = { x, y, az: 90, z: 0 };
    if (Number.isFinite(az) && !(d.wand && d.hoch)) p.az = ((Math.round(az) % 360) + 360) % 360;
    return { d: id, x: cm(p.x), y: cm(p.y), az: Math.round(p.az), z: cm(p.z || 0) };
  }
  // the sets of a type for the chips: [{ id, name }]; which one is in effect ('eigen' when the list was changed by hand)
  const saetze = typ => {
    const k = art(typ);
    return k ? Object.keys(SAETZE[k]).map(id => ({ id, name: (SATZNAME_ART[k] || {})[id] || SATZNAME[id] || id })) : [];
  };
  // natur-innen: the ready rooms of a type: [{ id, name, text }]
  const raeume = typ => {
    const k = art(typ),
      r = (k && GBRAEUME.RAEUME[k]) || {};
    return Object.keys(r).map(id => ({ id, name: r[id].name, text: r[id].text }));
  };
  function satz(typ, o = {}) {
    const k = art(typ);
    if (!k) return null;
    return Array.isArray(o.moebel) ? 'eigen' : o.innen === 'leer' && !(ANBAU[typ] && o.einr) ? 'leer' : satzVon(k, o);
  }
  // how many things and what they cost roughly (prices of 2026, bought new)
  function kosten(liste) {
    let eur = 0,
      n = 0;
    for (const e of liste || []) {
      const d = ding(e.d);
      if (!d) continue;
      n++;
      eur += d.preis || 0;
    }
    return { n, eur: Math.round(eur / 10) * 10 };
  }
  // the things that fit into a type's room (kind of the library: GGDATEN.KAT), own ones included
  function passend(typ, kat) {
    const g = GGDATEN.gruppe(typ) || art(typ);
    return GGDATEN.DINGE.concat(EIGEN).filter(d => (!kat || d.kat === kat) && (!g || d.passt.includes(g)));
  }
  return {
    EIGEN,
    SAETZE,
    SATZNAME,
    STANDARD,
    WANDAZ,
    OFEN_ABSTAND,
    art,
    ding,
    teile,
    huelle,
    hangZ,
    flach,
    lokal,
    raum,
    von,
    vorschlag,
    pruefe,
    nutzen,
    stelle,
    nutzenR: nutzenVon, // the use points of a room and a list (gg/gg_nutzen.js: from B.innen without building again)
    wand,
    pruefeR, // the notes of a room and a list
    saetze,
    raeume, // natur-innen
    look: (typ, o) => lookVon(art(typ), o || {}), // natur-innen
    satz,
    kosten,
    passend,
    // inner pieces for the unit test
    _weg: weg,
    _frei: freiZonen,
  };
})();
if (typeof window !== 'undefined') window.GBINNEN = GBINNEN;
