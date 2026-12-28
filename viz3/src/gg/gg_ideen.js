// ===================== feat/garten-ideen 3: whole gardens as ideas – in the live garden (GGIDEEN) =====================
// What gbau/gb_ideen.js (pure) needs from the running model and what it gives back to it: the site of today (construction phase 0 – the
// old garage on the slab, today's open shed as the workshop, every tree of today), an idea laid into a free draft and shown from above,
// the shelf „Ideen“ of the library (GG, the frame of the garden mode) with the wish in words. Nothing runs before somebody opens the
// shelf or asks for an idea: no request, no geometry, no work per frame – only the registration at the frame's queue.
import { KERN } from '../core/kern.js';
import { FORTSCHRITT } from '../core/haeppchen.js';
import { MELDUNG } from '../core/meldung.js';
import { COL, BUILD, DOORS } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { BASE } from '../core/head.js';
import { STREAM } from '../garden/stream_geo.js';
import { FENCES } from '../garden/fences.js';
import { haltGrids, setPhase } from '../game/walkable.js'; // (haltGrids: v26-fluss)
import { toast } from '../audio/audio.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GPLAN } from '../gplan/gplan.js';
import { GP3D } from '../gplan/gplan_3d.js'; // v25-fluss
import { GB3D } from '../gbau/gb_3d.js'; // v25-fluss
import { GBAU } from '../gbau/gb_modus.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBSTOSS } from '../gbau/gb_linie_stoss.js';
import { GBENTWURF } from '../gbau/gb_entwurf.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
import { GBIDBLICK } from '../gbau/gb_ideen_blick.js'; // v25-stimmig
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { SAVE } from '../core/save.js';
import { inRect, rectCorners } from '../core/geo.js';
export const GGIDEEN = (() => {
  const r2 = v => Math.round(v * 100) / 100;
  const inP = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const segD = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l2 = ux * ux + uy * uy,
      t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const edgeD = (p, poly) => Math.min(...poly.map((a, i) => segD(p, a, poly[(i + 1) % poly.length])));
  // ---------------- the site of today ----------------
  // facts of the garden of today that the model keeps inside its building blocks (read there, 3.12.2026):
  //   the slab with the old garage, 4 × 4 m (garden/garage.js: the garage of phase 0, its door to the north)
  const PLATTE = [-0.1, 4.2, -0.1, 4.2];
  //   the young trees Falko planted and the patches dug for more (garden/garten_heute.js): [x, y, radius kept free]
  const JUNG = [
    [-0.3, -10.9, 0.5],
    [-4.0, -7.2, 0.5],
    [-4.4, -9.6, 0.5],
    [9.1, 19.9, 0.5],
    [-5.4, -9.3, 0.45],
    [-5.0, -10.5, 0.45],
  ];
  //   the burnt-out fire place south-east of the caravan (garden/garten_heute.js)
  const FEUER = LAGE.an ? [-4.1, 10.4] : [-1.25, 10.0]; // lage: (in the drawing's coordinates) beside the real caravan
  //   today's workshop is an open lean-to (garden/workshop.js WORKS.T0): one steps in from the garden side
  const WERK_TUER = { x: -4.3, y: -37.9, ax: -4.3, ay: -36.2 };
  const TUER_NAME = {
    holzhaus: 'Holzhaus',
    greenhouse: 'Gewächshaus',
    bungalowN: 'Bungalow',
    bungalowS: 'Bungalow',
    washhouse: 'Waschhaus',
  };
  let S0 = null,
    S0K = '';
  // what the idea generator reads (the same shape as viz3/test/unit/fixtures/garten_site0.json): boundary, the buildings of today and
  // the footprint kept free for the plan (the pavilion's slab – the app's adviser counts it in every phase; the garage's later place is
  // free in phase 0), paths, the brook as a line with its width, trees, young trees, what stands around, doors, the gate, the lane, the
  // neighbours
  // garten-bestand: always the garden of today – a draft's changes to its buildings (gbau/gb_bestand.js) are taken back while it is read
  function site0() {
    const key =
      Object.keys(BUILD)
        .map(k => {
          const b = GBBEST.basis(k);
          return b.dx + ',' + b.dy + ',' + b.da;
        })
        .join('|') +
      '#' +
      FENCES.length;
    if (S0 && key === S0K) return S0;
    const gb = GBBEST.zurueck();
    try {
      return lies0(key);
    } finally {
      GBBEST.setze(gb);
    }
  }
  // lage: the ideas are drawn in the coordinates of Falko's drawing – the garden upright, its facts above as they are written there –, whatever
  // way the garden lies: everything read from the world is brought there (Z), and what an idea sets is handed out turned (zeige)
  const Z = p => LAGE.zurueck(p[0], p[1]);
  const inZeichnung = S =>
    LAGE.an
      ? Object.assign({}, S, {
          achse: 0,
          boundary: S.boundary.map(Z),
          buildings: S.buildings.map(b => Object.assign({}, b, { foot: b.foot.map(Z) })),
          paths: S.paths.map(L => L.map(Z)),
          bridge: S.bridge.map(Z),
        })
      : S;
  // the young trees where they stand now (they went along with the hut they stand by), the workshop's door with the workshop
  const jung = () => {
    const L = LAGE.an && window.HEUTE ? [...window.HEUTE].filter(([, h]) => h.art === 'jung') : [];
    // (the two holes dug for more trees are one thing with one middle: the ground round both)
    return L.length ? L.map(([k, h]) => [...Z(h.c).map(r2), k === 'pflanzloecher' ? 1.2 : 0.5]) : JUNG;
  };
  const werkTuer = () => {
    const B = BUILD.werkstatt;
    if (!LAGE.an || !B || !B.tf) return WERK_TUER;
    const a = Z(B.tf(WERK_TUER.x, WERK_TUER.y)),
      b = Z(B.tf(WERK_TUER.ax, WERK_TUER.ay));
    return { x: r2(a[0]), y: r2(a[1]), ax: r2(b[0]), ay: r2(b[1]) };
  };
  // the small things of today exactly as the adviser knows them (gbau/gb_modus.js dingeNow, gb_regeln.js heuteKlein), where they stand without a draft
  const kleines = () => {
    try {
      return GBBEST.dinge()
        .filter(d => !d.fehlt && d.key !== 'h:kram') // (v26-stimmig: behind the workshop, nothing is planned there)
        .map(d => {
          const r = GBBEST.rechtecke(d.key, null)[0];
          return r && { key: d.key, name: d.name, P: rectCorners(GBLAGE.rectZ(r)).map(p => p.map(r2)) };
        })
        .filter(Boolean);
    } catch (e) {
      return [];
    }
  };
  function lies0(key) {
    const S = inZeichnung(GPLAN.site());
    const SI = window.SITE || {},
      bd = S.boundary,
      xs = bd.map(p => p[0]),
      ys = bd.map(p => p[1]),
      bb = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      near = (p, m) => p[0] > bb[0] - m && p[0] < bb[1] + m && p[1] > bb[2] - m && p[1] < bb[3] + m,
      plan = b => b.key === 'pavillon' || b.key === 'garage',
      kopie = b => ({ key: b.key, name: b.name, g: b.g, h: b.h, foot: b.foot.map(p => p.map(r2)) });
    // (GPLAN.site() follows the phase: in phase 0 the garage's later place at the south end is free – whatever phase is shown now,
    // the ideas start from phase 0, so that garage is left out)
    const buildings = S.buildings.filter(b => !plan(b)).map(kopie);
    buildings.push({
      key: 'garage',
      name: 'Garage',
      g: 'f',
      h: 2.4,
      foot: [
        [PLATTE[0], PLATTE[2]],
        [PLATTE[1], PLATTE[2]],
        [PLATTE[1], PLATTE[3]],
        [PLATTE[0], PLATTE[3]],
      ],
    });
    // (in every phase the same: the place the large house would take stays free – the best seeds were chosen with it)
    const reserve = inZeichnung(Object.assign({}, GPLAN.site(), { buildings: [GPLAN.pavillon()] })).buildings.map(
      kopie
    );
    // the brook's axis, a point every metre
    const line = [];
    for (let t = STREAM.tLim[0]; t <= STREAM.tLim[1]; t += 1) {
      const p = Z(STREAM.wpt(t, STREAM.cOff(t))).map(r2);
      if (near(p, 25)) line.push(p);
    }
    const trees = (SI.trees || [])
      .filter(t => inP(t, bd) || edgeD(t, bd) < 8)
      .map(t => [t[0], t[1], t[2], t[3], t[4] || null, t[5] == null ? null : t[5]]);
    // what stands around today: the walker's colliders of phase 0 outside the buildings (not trees, not the fences on the boundary,
    // nothing planned)
    const inB = p => buildings.some(b => inP(p, b.foot)),
      AUS = new Set(['tree', 'fence', 'zaun0', 'culvert', 'gbau', 'gplan']),
      things = [];
    for (const e of COL) {
      if (!e || AUS.has(e[6]) || e[4] > 1 || e[5] <= e[4]) continue;
      if ((e[7] != null && e[7] > 0) || (e[8] != null && !(e[8] > 0)) || e[10] != null) continue;
      const r = e[9],
        cs = [
          [e[0], e[2]],
          [e[1], e[2]],
          [e[1], e[3]],
          [e[0], e[3]],
        ].map(([x, y]) => Z(r ? [r.cx + x * r.c - y * r.s, r.cy + x * r.s + y * r.c] : [x, y])),
        x = cs.map(c => r2(c[0])),
        y = cs.map(c => r2(c[1])),
        c = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
      if (!inP(c, bd) || inB(c)) continue;
      things.push([
        r2(Math.min(...x)),
        r2(Math.max(...x)),
        r2(Math.min(...y)),
        r2(Math.max(...y)),
        typeof e[6] === 'string' && e[6] ? e[6] : 'ding',
      ]);
    }
    // the outside doors of today's buildings: where one steps out, 1.3 m in front of the wall
    const doors = [];
    for (const k of Object.keys(BUILD))
      for (const d0 of BUILD[k].doors || []) {
        const d1 = DOORS[d0.key];
        if (!d1 || d1.kind !== 'hinge' || !d1.pos || !(d1.z < 0.45) || !TUER_NAME[d0.key]) continue;
        const d = LAGE.an ? { pos: Z(d1.pos) } : d1;
        let best = null;
        for (const b of buildings.filter(q => q.key === k)) {
          const e = edgeD(d.pos, b.foot);
          if (!best || e < best.e) best = { e, b };
        }
        if (!best || best.e > 0.8) continue;
        const f = best.b.foot,
          c = [f.reduce((s, p) => s + p[0], 0) / f.length, f.reduce((s, p) => s + p[1], 0) / f.length];
        let ne = null;
        f.forEach((a, i) => {
          const b = f[(i + 1) % f.length],
            e = segD(d.pos, a, b);
          if (!ne || e < ne.e) {
            const ux = b[0] - a[0],
              uy = b[1] - a[1],
              l = Math.hypot(ux, uy),
              m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            let n = [uy / l, -ux / l];
            if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = [-n[0], -n[1]];
            ne = { e, n };
          }
        });
        doors.push({
          key: d0.key,
          name: TUER_NAME[d0.key],
          x: r2(d.pos[0]),
          y: r2(d.pos[1]),
          ax: r2(d.pos[0] + ne.n[0] * 1.3),
          ay: r2(d.pos[1] + ne.n[1] * 1.3),
        });
      }
    doors.push({ key: 'garage', name: 'Garage', x: 2, y: PLATTE[3], ax: 2, ay: PLATTE[3] + 1.4 });
    doors.push(Object.assign({ key: 'werkstatt', name: 'Werkstatt' }, werkTuer()));
    const lane = [];
    for (let t = -20; t <= 60; t += 10) {
      const p = Z(STREAM.pathPt(t)).map(r2);
      if (near(p, 40)) lane.push(p);
    }
    const terr = Z(STREAM.wpt(STREAM.TERR.t, STREAM.TERR.o));
    S0K = key;
    S0 = {
      v: 1,
      phase: 0,
      nord: LAGE.an ? Math.round((GBLAGE.NORD - GBLAGE.achse) * 1e3) / 1e3 : 0, // natur-ideen: how the drawing lies to the sun (GPSUN.nord)
      boundary: bd,
      buildings,
      reserve,
      paths: S.paths.map(L => L.map(p => p.map(r2))),
      pathW: S.pathW,
      bridge: S.bridge.map(p => p.map(r2)),
      bach: { line, w: 2 * STREAM.WT, ditch: S.ditch, wet: S.wet },
      trees,
      // v25-stimmig: the hedge and the bushes of today (garden/trees.js), [x, y, crown radius, height] – no bench stands in them, and one looks past them
      busch: (window.BAUMLISTE || [])
        .filter(t => /^bush/.test(t.kind))
        .map(t => [...Z([t.x, t.y]).map(r2), r2(t.r), r2(t.h)])
        .filter(p => near(p, 3)),
      young: jung(),
      klein: kleines(), // natur-ideen
      things,
      doors,
      gate: Z(STREAM.bridgeGardenEnd).map(r2),
      lane,
      neigh: LAGE.an ? (SI.neigh || []).map(L => L.map(p => Z(p).map(r2))) : SI.neigh || [],
      fences: FENCES.filter(f => Array.isArray(f.pts)).map(f => f.pts.map(p => (LAGE.an ? Z(p) : p).map(r2))),
      orte: [
        { k: 'bachplatz', name: 'Sitzplatz am Bach', x: r2(terr[0]), y: r2(terr[1]), r: 1.8 },
        { k: 'feuer', name: 'alte Feuerstelle', x: FEUER[0], y: FEUER[1], r: 0.9 },
      ],
    };
    return S0;
  }
  // natur-ideen: the ground as it is in the draft that is shown (its buildings moved or pulled down), in the drawing's coordinates: what
  // „Natürlicher machen“ (gg/gg_natuerlich.js) keeps clear of → { site, tor, ziel, tueren }
  function umfeld() {
    const s0 = site0(),
      Zs = inZeichnung(GPLAN.site()),
      best = (GBAU.state && GBAU.state.best) || {},
      nurLook = ['umbau', 'oeff', 'baeume'],
      anders = k => Object.keys(best).some(b => best[b] && !nurLook.includes(b) && k.startsWith(b)),
      // the small things of today the draft has cleared away or moved
      weg = (GBBEST.dinge ? GBBEST.dinge().filter(d => d.weg || best[d.key]) : [])
        .map(d => GBBEST.rechtecke(d.key, null)[0])
        .filter(Boolean)
        .map(GBLAGE.rectZ),
      frei = (x, y) => !weg.some(r => inRect(r, x, y, 0.3)),
      tueren = s0.doors.filter(d => !anders(d.key)),
      werk = tueren.find(d => d.key === 'werkstatt'),
      G = window.GARAGE;
    // natur-haus2: today's garage where the draft has put it – its door too is kept clear
    if (anders('garage') && !(window.PHASE | 0) && G && !G.off) {
      const [a, b] = [PLATTE[3], PLATTE[3] + 1.4].map(y => Z(G.GAR.alt.toW(2, y)).map(r2));
      tueren.push({ key: 'garage', name: 'Garage', x: a[0], y: a[1], ax: b[0], ay: b[1] });
    }
    return {
      site: {
        boundary: Zs.boundary,
        // (in phase 0 the old garage stands on the pavilion's slab, whatever GPLAN.site() plans)
        buildings: [
          ...Zs.buildings.filter(b => b.key !== 'garage' || anders('garage')),
          ...(anders('garage') ? [] : s0.buildings.filter(b => b.key === 'garage')),
        ],
        paths: s0.paths,
        bach: s0.bach,
        trees: s0.trees,
        young: s0.young.filter(t => frei(t[0], t[1])),
        things: s0.things.filter(t => frei((t[0] + t[1]) / 2, (t[2] + t[3]) / 2)),
        orte: s0.orte,
      },
      tor: s0.gate,
      ziel: werk ? [werk.ax, werk.ay] : null,
      tueren,
    };
  }
  // the generator asks here when a caller gives it no site: the garden of today, the planner's plants (once they are loaded)
  GBIDEEN.quelle = () => ({ site: GPLAN.site ? site0() : null, db: GPLAN.ready ? GPLAN.data.db : null });
  if (LAGE.an) GBIDEEN.rahmen = GBLAGE.inZeichnung;
  // ---------------- garten-bestand (V20s): ideas that may take buildings of today away ----------------
  // Falko, 9.12.2026: „… wenn wirklich komplett anders aussehen können. Wenn man neue Gartenideen generiert.“ With the switch „Bestand
  // darf weichen“ an idea starts from the garden of today without one or two of its smaller buildings (seeded – the same seed, the same
  // ones). The generator plans on the free ground; the draft the idea goes into has them taken away (GBAU.state.best), so the idea looks
  // as it was drawn. Falko, 20.12.2026: „das Holzhaus nicht, die Garage schon grundsätzlich, das Betonfundament der Garage aber nicht,
  // der Bungalow nicht und auch nicht der Wohnwagen bzw. Carport.“ – so: the tin garage (its slab stays, pavilion/house_common.js, and is
  // kept free as the pavilion's place), the wash house, the greenhouse; never the wooden house, the bungalow, the carport with the caravan.
  const WEICHT = ['garage', 'washhouse', 'greenhouse'];
  function wasWeicht(seed, s) {
    let a = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
    const Z = () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296;
    // (garten-umbau V21u: only what may be pulled down by the settings „Was darf sich ändern?“)
    const U0 = R.umbau || (R.umbau = umbauLies()),
      L = WEICHT.filter(
        k => GBBEST.wegOk(k) && s.buildings.some(b => b.key === k) && (!U0[k] || U0[k].has('abreissen'))
      );
    for (let i = L.length - 1; i > 0; i--) {
      const j = Math.floor(Z() * (i + 1)),
        t = L[i];
      L[i] = L[j];
      L[j] = t;
    }
    return L.slice(0, Z() < 0.45 ? 2 : 1);
  }
  // ---------------- garten-umbau (V21u): what the ideas may do with each building of today ----------------
  // Falko, 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“ – and at 11:18: „das
  // Holzhaus nicht, die Garage schon grundsätzlich, das Betonfundament der Garage aber nicht, der Bungalow nicht und auch nicht der
  // Wohnwagen bzw. Carport. Die Werkstatt könnte theoretisch noch etwas versetzt werden.“ With „Bestand darf sich ändern“ a row per
  // building says what a style garden may do with it (saved in this browser); the style gardens weigh it: as it stands, pulled down,
  // moved, with an add-on – the variant that makes clearly more garden (GBIDEEN.wert, less a little for every change) is the one shown,
  // and its card says what changed. Paint and roofing (farbenVon) take no ground and are not weighed: what the settings allow wears the
  // style's colour. (The workshop's roof is left out: a later construction phase builds it anew anyway.)
  const UMBAU_ART = {
    versetzen: 'versetzen',
    abreissen: 'abreißen',
    anbau: 'Terrasse, Vordach, Pergola',
    schuppen: 'Schuppen, Lager',
    farbe: 'streichen',
    dach: 'Dach neu decken',
  };
  const UMBAU_DARF = {
    garage: ['versetzen', 'abreissen', 'anbau', 'schuppen', 'farbe'],
    werkstatt: ['versetzen', 'anbau', 'schuppen', 'farbe'],
    holzhaus: ['anbau', 'schuppen', 'farbe', 'dach'],
    bungalow: ['anbau', 'schuppen', 'farbe', 'dach'],
    carport: ['anbau', 'farbe', 'dach'],
    greenhouse: ['versetzen', 'abreissen'],
    washhouse: ['versetzen', 'abreissen', 'farbe', 'dach'],
  };
  const UMBAU_VOR = {
    garage: ['versetzen', 'abreissen', 'farbe'],
    werkstatt: ['versetzen', 'farbe'],
    holzhaus: ['anbau', 'farbe'],
    bungalow: ['anbau', 'farbe'],
    carport: ['anbau', 'farbe'],
    greenhouse: ['versetzen', 'abreissen'],
    washhouse: ['versetzen', 'abreissen', 'farbe'],
  };
  const UMBAU_KEY = 'pav-ideen-umbau',
    umbauOk = v =>
      v === null ||
      (!!v &&
        typeof v === 'object' &&
        !Array.isArray(v) &&
        Object.entries(v).every(([k, L]) =>
          k === 'v' ? L === 2 : UMBAU_DARF[k] && Array.isArray(L) && L.every(a => UMBAU_DARF[k].includes(a))
        ));
  if (!SAVE.keys().some(k => k.key === UMBAU_KEY))
    SAVE.key(UMBAU_KEY, {
      owner: 'Garten gestalten: Ideen – was die Gebäude von heute dürfen',
      kind: 'json',
      def: null,
      check: umbauOk,
    });
  function umbauLies() {
    let v = null;
    try {
      v = SAVE.get(UMBAU_KEY);
    } catch (e) {}
    // (saved before there was paint – without v: what it says holds, the paint comes as preset)
    const dazu = k => (v.v !== 2 && UMBAU_VOR[k].includes('farbe') ? ['farbe'] : []);
    return Object.fromEntries(
      Object.keys(UMBAU_DARF).map(k => [k, new Set(v && Array.isArray(v[k]) ? v[k].concat(dazu(k)) : UMBAU_VOR[k])])
    );
  }
  function umbauSpeichern() {
    try {
      SAVE.set(
        UMBAU_KEY,
        Object.assign({ v: 2 }, Object.fromEntries(Object.entries(R.umbau).map(([k, S]) => [k, [...S]])))
      );
    } catch (e) {}
  }
  // the rows under the switch: a building, the changes that can be set for it (on: a style garden may do it)
  function umbauZeilen() {
    const U0 = R.umbau || (R.umbau = umbauLies());
    return (
      '<div class="gg-ideen-umbau" role="group" aria-label="Was darf sich ändern?"><p class="gg-fein">Die Stil-Gärten wägen ab: versetzt, abgerissen oder angebaut wird nur, was den Garten deutlich besser macht. Gestrichen wird in der Farbe des Stils.</p>' +
      Object.keys(UMBAU_DARF)
        .map(
          k =>
            `<div class="gg-row gg-ideen-umbau-zeile"><span class="gg-fein gg-ideen-umbau-name">${esc(GBBEST.name(k))}</span>` +
            UMBAU_DARF[k]
              .map(a => {
                const on = U0[k].has(a),
                  nm = k === 'werkstatt' && a === 'versetzen' ? 'ein Stück versetzen' : UMBAU_ART[a];
                return `<button type="button" class="gg-chip sm${on ? ' on' : ''}" data-umbau="${k}:${a}" aria-pressed="${on}">${esc(nm)}</button>`;
              })
              .join('') +
            '</div>'
        )
        .join('') +
      '</div>'
    );
  }
  // the variants of a style garden: as it stands, and a few changes the settings allow (which ones: by the seed – so the next garden
  // tries others), one building at a time
  const UMBAU_STRAF = { weg: 10, versetzen: 15, anbau: 3 };
  // (natur-haus2: the garage too goes as it stands – the ideas start from today's garden, there it is the old tin one: the 4 × 4 m under its walls, its
  // door to the north. What the ideas keep free of the slab, PLATTE, is a hand's breadth more)
  function versatz(k, s0) {
    const d = (s0.doors || []).find(d => d.key === k || d.key.startsWith(k)),
      rects = s0.buildings.filter(b => b.key === k).map(b => b.foot),
      alt = k === 'garage' && rects.length > 0;
    return {
      key: k,
      name: GBBEST.name(k),
      rects: alt ? [rectCorners({ c: LAGE.D, az: 90, hx: 2, hy: 2 })] : rects,
      tuer: alt ? [LAGE.D[0], LAGE.D[1] + 2] : d ? [d.x, d.y] : null,
      nah: k === 'werkstatt' ? 2 : null,
      sonne: k === 'greenhouse',
    };
  }
  function umbauVarianten(s0, seed) {
    const U0 = R.umbau || (R.umbau = umbauLies()),
      C = [];
    for (const k of ['garage', 'greenhouse', 'washhouse', 'werkstatt']) {
      const S = U0[k];
      if (!S || !s0.buildings.some(b => b.key === k)) continue;
      if (S.has('abreissen') && GBBEST.wegOk(k)) C.push({ weg: [k], versetzen: [], straf: UMBAU_STRAF.weg });
      if (S.has('versetzen')) C.push({ weg: [], versetzen: [versatz(k, s0)], straf: UMBAU_STRAF.versetzen });
    }
    // (V21u, Teil 2) an add-on at a building: a covered deck or canopy ('anbau'), a shed or store ('schuppen')
    for (const k of Object.keys(UMBAU_DARF)) {
      const S = U0[k],
        b = s0.buildings.find(q => q.key === k);
      if (!S || !b) continue;
      for (const art of ['anbau', 'schuppen'])
        if (S.has(art))
          C.push({
            weg: [],
            versetzen: [],
            anbau: [Object.assign(versatz(k, s0), { art, h: b.h || 2.6 })],
            straf: UMBAU_STRAF.anbau,
          });
    }
    let a = (Math.imul((seed | 0) + 7, 2246822519) ^ 0x85ebca6b) >>> 0;
    const Z = () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = C.length - 1; i > 0; i--) {
      const j = Math.floor(Z() * (i + 1)),
        t = C[i];
      C[i] = C[j];
      C[j] = t;
    }
    // (23.12.2026: every garden weighs the add-ons the settings allow, beside two buildings that go or move; by chance alone the swinging
    // gardens' new seeds had none left – Falko, 20.12.: „angebaut und verändert“)
    return [
      { weg: [], versetzen: [], straf: 0 },
      ...C.filter(v => !v.anbau).slice(0, 2),
      ...C.filter(v => v.anbau),
    ].map(v => Object.assign({ anbau: [] }, v));
  }
  // a move of the generator (turned by da round the old centre, then shifted) as a draft's change of the building (gbau/gb_bestand.js:
  // turned round its own pivot, shifted on top of where the plan of the site puts it)
  function aendVon(v) {
    // natur-haus2: the old garage from its slab, whatever phase is shown while the idea is worked out
    if (v.key === 'garage') return GBBEST.garVon(v.da, LAGE.nach(v.cx + v.dx, v.cy + v.dy));
    const R1 = GBBEST.rechtecke(v.key, { dx: 0, dy: 0, da: v.da });
    if (!R1.length) return null;
    const cx = R1.reduce((a, r) => a + r.c[0], 0) / R1.length,
      cy = R1.reduce((a, r) => a + r.c[1], 0) / R1.length;
    const [x, y] = LAGE.nach(v.cx + v.dx, v.cy + v.dy); // lage: the idea's own coordinates → where it really is
    return { dx: Math.round((x - cx) * 100) / 100, dy: Math.round((y - cy) * 100) / 100, da: v.da };
  }
  // the style's paint and roofing for the buildings of today that stand in this variant and may wear it (gbau/gb_umbau_rein.js stil)
  function farbenVon(gestalt, va) {
    const G = (D.GESTALT || []).find(g => g.id === gestalt),
      U0 = R.umbau || (R.umbau = umbauLies());
    try {
      return GBUMBAUREIN.stil(
        G && G.haus,
        (k, a) => !!(U0[k] && U0[k].has(a)),
        k => (!BUILD[k] || va.weg.includes(k) || GBBEST.fehlt(k) ? null : GBUMBAU.fakten(k))
      );
    } catch (e) {
      console.warn('gg_ideen: Farben', e);
      return { umbau: null, worte: [], eur: 0 };
    }
  }
  // a style garden with the changes weighed → the idea (best, site0, text say what changed) or null
  // (nur: these variants instead of the ones the settings allow – tests)
  async function mitUmbau(o, seed, nur) {
    const s0 = site0(),
      dinge = weichtDinge();
    let best = null;
    for (const va of nur || umbauVarianten(s0, seed)) {
      const raus = [...va.weg, ...va.versetzen.map(v => v.key)],
        site = raus.length || dinge.length ? ohneBestand(s0, raus, dinge) : null;
      let idee = null;
      // (altlasten: a variant that cannot be drawn is none – one of them took every card off the shelf, „Bestand darf sich ändern“ showed nothing)
      try {
        idee = await GBIDEEN.erzeugeLangsam(
          Object.assign({}, o, site ? { site } : {}, { seed, versetzen: va.versetzen, anbau: va.anbau }),
          pause
        );
      } catch (e) {
        console.warn('gg_ideen: Umbau', o.gestalt, va.weg, va.versetzen.length, va.anbau.length, e);
      }
      if (!idee) continue;
      // a move without a place is no variant
      if (va.versetzen.length && !(idee.versetzt || []).length) continue;
      // … nor an add-on that found no wall
      if (va.anbau.length && !(idee.anbauten || []).length) continue;
      const w = GBIDEEN.wert(idee) - va.straf;
      if (!best || w > best.w) best = { w, idee, va, site };
    }
    if (!best) return null;
    const { idee, va, site } = best;
    // (V21u, Teil 2) the add-ons by name: a covered deck, a canopy, a shed
    const ANBAU_NAME = {
        'anbau-veranda': 'überdachter Terrasse',
        'anbau-vordach': 'Vordach',
        'anbau-raum': 'Schuppen-Anbau',
      },
      mitAnbau = (idee.anbauten || []).map(a => `${GBBEST.name(a.key)} mit ${ANBAU_NAME[a.typ] || 'Anbau'}`),
      wo = v => Math.round(Math.hypot(v.dx, v.dy));
    let fort = [];
    if (site) {
      fort = imWeg(idee, dinge);
      const zug = [];
      for (const v of idee.versetzt || []) {
        const c = aendVon(v);
        if (c) zug.push([v.key, c]);
      }
      idee.best = Object.fromEntries(
        va.weg
          .map(k => [k, { weg: true }])
          .concat(zug)
          .concat(fort.map(d => [d.key, { weg: true }]))
      );
      idee.site0 = site;
    }
    // (V21u, Teil 3) the style's colour and roofing
    const F = farbenVon(o.gestalt, va);
    if (F.umbau) {
      idee.best = Object.assign({}, idee.best, { umbau: F.umbau });
      if (idee.kosten) idee.kosten = Object.assign({}, idee.kosten, { alles: idee.kosten.alles + F.eur });
    }
    idee.umbau = [
      ...va.weg.map(k => `${GBBEST.name(k)} abgerissen`),
      ...(idee.versetzt || []).map(v => `${GBBEST.name(v.key)} versetzt (${wo(v)} m${v.da ? ', gedreht' : ''})`),
      ...mitAnbau,
      ...F.worte,
    ];
    const was = undListe(idee.umbau);
    idee.text =
      (was ? was[0].toUpperCase() + was.slice(1) + '. ' : '') +
      (fort.length ? 'Weggeräumt: ' + undListe(fort.map(d => d.name)) + '. ' : '') +
      (idee.text || '');
    return idee;
  }
  // the site of today without these buildings: their place, doors and what stood at them are free
  // garten-bestand (V20t): and the small things of today that may give way (the table, the benches, the tank, the young trees …): their
  // place is free – what the idea then puts there takes them away (imWeg)
  function ohneBestand(s, weg, dinge = []) {
    const W = new Set(weg),
      fort = s.buildings.filter(b => W.has(b.key)),
      nah = p => fort.some(b => inP(p, b.foot) || edgeD(p, b.foot) < 1.2),
      R = dinge
        .map(d => GBBEST.rechtecke(d.key, null)[0])
        .filter(Boolean)
        .map(GBLAGE.rectZ),
      klein = p => R.some(r => inRect(r, p[0], p[1], 0.3));
    return Object.assign({}, s, {
      buildings: s.buildings.filter(b => !W.has(b.key)),
      doors: s.doors.filter(d => !nah([d.x, d.y])),
      things: s.things.filter(t => {
        const c = [(t[0] + t[1]) / 2, (t[2] + t[3]) / 2];
        return !nah(c) && !klein(c);
      }),
      young: (s.young || []).filter(t => !klein(t)),
      klein: (s.klein || []).filter(k => !dinge.some(d => d.key === k.key)), // natur-ideen
      ohne: [...W],
    });
  }
  // garten-bestand (V20t): the small things of today that may give way – all but the fence at the field path and the stepping stones
  const weichtDinge = () => (GBBEST.dinge ? GBBEST.dinge().filter(d => !d.fest) : []);
  // … and those an idea's things or plants stand on (their place of today)
  function imWeg(idee, dinge) {
    const F = [];
    for (const it of idee.items || []) {
      const B = GBIDEEN.bau(it.typ, it.o);
      if (B && B.foot && B.foot.form)
        F.push(GBREGELN.grundriss(it, B)); // natur-ideen: a way's outline, not its box
      else if (B && B.foot) F.push(GBREGELN.corners(it, [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy]));
    }
    return dinge.filter(d => {
      const r0 = GBBEST.rechtecke(d.key, null)[0];
      if (!r0) return false;
      const r = GBLAGE.rectZ(r0);
      const P = rectCorners(r);
      return F.some(f => GBREGELN.overlap(f, P)) || (idee.pflanzen || []).some(p => inRect(r, p.x, p.y, 0.5));
    });
  }
  const undListe = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  // v25-stimmig: a garden that is finished leaves no planting hole open and nothing lying about where one looks (gbau/gb_ideen_blick.js reste) – in the draft
  // only, as the other small things that give way; idee.blicke: the places to stand of a ready-made garden
  function raeumeAuf(idee) {
    try {
      const da = new Set((GBBEST.dinge ? GBBEST.dinge() : []).map(d => (d.fehlt ? '' : d.key))),
        fort = GBIDBLICK.reste(idee, idee.site0 || site0(), idee.blicke).filter(k => da.has(k));
      if (fort.length)
        idee.best = Object.assign(Object.fromEntries(fort.map(k => [k, { weg: true }])), idee.best || {});
    } catch (e) {
      console.warn('gg_ideen: Aufräumen', e);
    }
    return idee;
  }
  // ---------------- an idea in the garden ----------------
  const U = { idee: null, seed: 0, zuletzt: [], laeuft: false };
  const pause = () => new Promise(r => setTimeout(r, 0));
  // a new idea for the garden of today: { thema | themen, dichte, seed, muss, ohne, wunsch } → the idea (the plant data are fetched first,
  // the work is done in slices so that the page stays alive)
  async function neu(o = {}) {
    if (U.laeuft) return null;
    U.laeuft = true;
    try {
      try {
        await GPLAN.loadData();
      } catch (e) {}
      const seed = Number.isFinite(o.seed) ? o.seed : (U.seed = (U.seed || Math.floor(Date.now() % 100000)) + 1);
      // garten-umbau (V21u): a style garden whose buildings may change – the changes weighed
      if (o.gestalt && o.bestand && !Array.isArray(o.weg)) {
        const idee = await mitUmbau(
          Object.assign({}, o, {
            vermeide: U.zuletzt.flatMap(i => Object.entries(i.plaetze || {}).map(([s, r]) => s + '@' + r)),
          }),
          seed
        );
        if (idee) {
          U.idee = idee;
          U.zuletzt = [idee, ...U.zuletzt].slice(0, 3);
        }
        return idee;
      }
      const // garten-bestand: o.bestand – one or two smaller buildings of today give way (o.weg: these)
        s0 = o.bestand || Array.isArray(o.weg) ? site0() : null,
        weg = s0 ? (Array.isArray(o.weg) ? o.weg.filter(k => GBBEST.wegOk(k)) : wasWeicht(seed, s0)) : [],
        dinge = s0 ? weichtDinge() : [],
        site = weg.length || dinge.length ? ohneBestand(s0, weg, dinge) : null,
        idee = await GBIDEEN.erzeugeLangsam(
          Object.assign({}, o, site ? { site } : {}, {
            seed,
            // what the last ideas did, to keep the next one apart from them
            vermeide: U.zuletzt.flatMap(i => Object.entries(i.plaetze || {}).map(([s, r]) => s + '@' + r)),
          }),
          pause
        );
      // natur-ideen: an idea by theme or wish swings as the style gardens do (o.gerade: as the generator drew it)
      if (idee && !o.gestalt && !o.gerade) {
        await pause();
        GBIDEEN.schwinge(idee, site ? { site } : {});
      }
      if (idee && site) {
        const fort = imWeg(idee, dinge);
        idee.best = Object.fromEntries(weg.map(k => [k, { weg: true }]).concat(fort.map(d => [d.key, { weg: true }])));
        idee.site0 = site;
        idee.text =
          (weg.length ? 'Ohne ' + undListe(weg.map(k => GBBEST.name(k))) + ' von heute. ' : '') +
          (fort.length ? 'Weggeräumt: ' + undListe(fort.map(d => d.name)) + '. ' : '') +
          (idee.text || '');
      }
      if (idee) {
        U.idee = idee;
        U.zuletzt = [idee, ...U.zuletzt].slice(0, 3);
      }
      return idee;
    } finally {
      U.laeuft = false;
    }
  }
  // lay an idea into a free draft – never over a draft that has something in it – and show it: construction phase 0, from above.
  // → { ok, entwurf, items, pflanzen } or { ok: false, warum }
  function zeige(idee, o = {}) {
    if (!idee || !Array.isArray(idee.items)) return { ok: false, warum: 'keine Idee' };
    raeumeAuf(idee); // v25-stimmig
    // (lage: from the drawing's coordinates to where the garden lies)
    const hin = e => {
      const [x, y] = LAGE.nach(e.x, e.y);
      return { x, y };
    };
    const items = idee.items.map(it => ({
        typ: it.typ,
        ...hin(it),
        az: LAGE.az(it.az),
        o: Object.assign({}, it.o),
      })),
      pflanzen = (idee.pflanzen || []).map(p => ({ id: p.id, ...hin(p) }));
    let entwurf = null;
    const GG = window.GG;
    if (GG && GG.entwurf && GG.entwurf.neu) {
      entwurf = GG.entwurf.neu(idee.name, { items, pflanzen, best: idee.best || {} });
      if (!entwurf) return { ok: false, warum: 'Alle acht Entwürfe sind belegt – erst einen leeren.' };
    } else {
      // without the frame (the mode as it was, tests): a free one of the drafts A, B, C
      const ST = GBAU.state,
        frei = ['A', 'B', 'C'].filter(k =>
          k === ST.entw.cur ? !ST.items.length : !(ST.entw.rest[k] && ST.entw.rest[k].items.length)
        );
      if (!frei.length) {
        const t = 'Alle drei Entwürfe sind belegt – einen davon leeren, dann legt sich die Idee hinein.';
        if (!o.still) toast(t, 5200);
        return { ok: false, warum: t };
      }
      entwurf = frei.includes(ST.entw.cur) ? ST.entw.cur : frei[0];
      if (entwurf === ST.entw.cur) for (const it of items) GBAU.add(it.typ, it.x, it.y, { az: it.az, o: it.o });
      else {
        // the waiting draft gets the idea, then it becomes the plan shown (one step: the buildings are built once)
        ST.entw.rest[entwurf] = {
          items: items.map((it, i) => Object.assign({ id: i + 1 }, it)),
          nid: items.length + 1,
          best: idee.best || {},
        };
        GBAU.draft(entwurf);
      }
      // garten-bestand: the idea's buildings of today taken away also in the draft shown (one step)
      if (idee.best && entwurf === ST.entw.cur && Object.keys(idee.best).length && !Object.keys(ST.best).length)
        GBAU.bestand(idee.best);
      GBAU.select(0);
      // the plants join the planner's plan (one step back takes them all out again)
      if (pflanzen.length && GPLAN.ready) {
        pflanzen.forEach((p, i) => GPLAN.add(p.id, p.x, p.y, i ? { quiet: true } : {}));
        GPLAN.select(-1);
        GPLAN.changed({ now: true });
      }
    }
    // the garden of today under it, the plants as they stand in ten years, the whole from above
    try {
      if ((window.PHASE | 0) !== 0) setPhase(0);
      if (pflanzen.length && GPLAN.ready) {
        GPLAN.setShow(true);
        if (GPLAN.state.age < 10) GPLAN.setAge(10);
      }
      if (!o.bleib) {
        if (GG && GG.ansicht) GG.ansicht('vogel', { ganz: true });
        else if (GBAU.on) {
          GBAU.ui.focus = null;
          GBAU.view('3d');
        }
      }
    } catch (e) {}
    markDirty(true);
    KERN.emit('ggideen:gezeigt', { name: idee.name, entwurf, n: items.length });
    return { ok: true, entwurf, items: items.length, pflanzen: pflanzen.length };
  }
  // ---------------- the shelf „Ideen“ of the library (the frame GG) ----------------
  const D = GBIDEEN.D;
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const eur = v => (Math.round(v / 100) * 100).toLocaleString('de-DE') + ' €';
  const R = {
    wunsch: '',
    themen: new Set(),
    dichte: 50,
    status: '',
    karten: [],
    kur: null,
    kurLaeuft: false,
    // feat/garten-gestalt: the eight design styles, one whole garden each (drawn when the shelf is first opened)
    stile: null,
    stileLaeuft: false,
    gezeigt: null,
    letzte: null,
    platz: null,
    spaeter: false,
    zeichnet: false,
    bestand: false, // garten-bestand: „Bestand darf weichen“
  };
  // the AI with the key the user stored in this browser (npc/ki.js) – only when it offers a plain question (KI.frage)
  const kiDa = () => !!(window.KI && typeof window.KI.frage === 'function' && window.KI.ready);
  // the wish understood: with AI when there is a key, else (and whenever the AI fails) by the key words
  async function verstehe(text) {
    const w = GBIDEEN.wunsch(text);
    if (!text.trim()) return Object.assign(w, { zeile: '' });
    const genannt = () =>
      [
        ...Object.keys(w.themen).map(k => (D.THEMEN.find(t => t.id === k) || {}).name),
        ...w.erkannt.filter(e => e.startsWith('ohne ')),
        w.dichte != null ? (w.dichte < 0.5 ? 'wenig Arbeit' : 'viel') : '',
      ].filter(Boolean);
    let grund = '';
    if (kiDa()) {
      try {
        const r = await window.KI.frage(GBIDEEN.kiFrage(text));
        const a = r && r.ok ? GBIDEEN.pruefeAntwort(r.text) : null;
        if (a)
          return Object.assign(a, {
            quelle: 'ki',
            zeile: 'Die KI hat den Wunsch gelesen' + (a.satz ? ': ' + a.satz : '.'),
          });
        grund = (r && r.why) || 'die Antwort passte nicht';
      } catch (e) {
        grund = 'kein Kontakt';
      }
    }
    const n = genannt();
    return Object.assign(w, {
      quelle: 'worte',
      zeile:
        (grund ? `Die KI hat nicht geantwortet (${grund}) – ich habe die Stichwörter genommen. ` : '') +
        (n.length ? 'Verstanden: ' + n.join(', ') + '.' : 'Kein Stichwort erkannt – ein Garten nach den Themen oben.'),
    });
  }
  // the fingerprint of a draft's things: has the user changed the idea since it was laid into it?
  const spur = items => items.map(it => [it.typ, it.x, it.y, it.az, JSON.stringify(it.o || {})].join(',')).join(';');
  const inhalt = k => {
    const ST = GBAU.state;
    return k === ST.entw.cur ? ST.items : (ST.entw.rest[k] && ST.entw.rest[k].items) || [];
  };
  // ---------------- a garden on its way ----------------
  // (28.12.2026, from the person with a plot of 7600 m²: „es ist auch nicht erkennbar, wie lange es lädt“.) From the click to the last shrub: how far it is and about how long it still
  // takes – in the notice, on the card that was clicked (its wird, gg_bibliothek.js) and, when the shelf is drawn anew, from WEG.p. n: so many gardens have to be drawn first, 0: it is
  // drawn already → core/haeppchen.js FORTSCHRITT, its parts: zeichnen, bauen, pflanzen, zeigen, steigen. The one that was asked for last is the one that is told about
  const WEG = { L: [], p: { anteil: 0, satz: 'wird angelegt …' } };
  function unterwegs(n) {
    const ich = {},
      m2 = GBFORM.inhalt(site0().boundary);
    WEG.L.push(ich);
    return FORTSCHRITT.neu(
      'garten',
      { zeichnen: n * (0.5 + m2 / 4500), bauen: 2, pflanzen: 0.2, zeigen: 0.6, steigen: 2 },
      (p, aus) => {
        const vorn = WEG.L.at(-1) === ich;
        if (aus) WEG.L = WEG.L.filter(q => q !== ich);
        if (!vorn) return;
        if (aus) return MELDUNG.fort();
        WEG.p = p;
        MELDUNG.fort(['Der Garten entsteht …', p.satz].filter(Boolean).join(' '), p.anteil);
        for (const k of document.querySelectorAll('.gg-card.wird')) {
          k.style.setProperty('--fort', p.anteil);
          const s = k.querySelector('small');
          if (s && s.textContent !== p.satz) s.textContent = p.satz;
        }
      }
    );
  }
  // v25-fluss: what a garden is about to bring – buildings, beds, trees – made ahead in small bites; laid out in one go it held the page up for two seconds
  async function vorlegen(idee, F, K = { halt: false }) {
    const P = idee.pflanzen || [],
      luft = was => async f => {
        if (K.halt) throw Object.assign(new Error('angehalten'), { halt: true }); // v26-haerte
        F.ist(was, f);
        await pause();
      };
    F.dauert('bauen', 0.3 + 0.025 * idee.items.length);
    F.dauert('pflanzen', 0.05 + 0.006 * P.length);
    F.dauert('steigen', 1.2 + 0.015 * idee.items.length);
    // (as they will lie in the draft: where hedges, fences and walls meet the one is cut to the other there. Built ahead without that, they were all built once more – on the
    // page, a second and a half on a big plot)
    const L = idee.items.map((it, i) => ({ ...it, id: i + 1 }));
    GBSTOSS.setze(L, it => GBBAU.build(it.typ, it.o));
    await GB3D.vorbau(L, luft('bauen'));
    for (const [i, q] of P.entries()) {
      GP3D.vorrat(GPLAN.data.db.byId.get(q.id));
      await luft('pflanzen')(i / P.length);
    }
  }
  // … and then put up a few things a picture, from the house outwards
  // (blende, v25-erleben: all that behind the picture of the garden as it was, which dissolves when the new one stands – the options of render/blende.js bald)
  // (v25-erleben: one garden after the other – a card clicked while a finished one still rises waits for it)
  const bild = () =>
    new Promise(r => {
      requestAnimationFrame(() => r());
      setTimeout(r, 80);
    });
  const WELLEN = { immer: false, n: 0 }; // v26-fluss (immer: for the tests' pictures)
  let zuvor = Promise.resolve();
  const zeigeLangsam = (...a) => (zuvor = zuvor.catch(() => 0).then(() => einen(...a)));
  // v26-haerte: a garden is on its way – „Rückgängig“ now stops it (it took back what was done before, and the garden came all the same).
  // → { halt: was it stopped?, ende(): the watch is over }
  function kommt(name, dann) {
    const V = window.GG && window.GG.verlauf,
      K = { halt: false, ende: () => 0 };
    if (V && V.rechnet)
      K.ende = V.rechnet(name, () => {
        K.halt = true;
        if (dann) dann();
      });
    return K;
  }
  // (blende.weg: it is under way since the click)
  async function einen(idee, wie = zeigeImRahmen, blende = null) {
    const F = (blende && blende.weg) || unterwegs(0),
      H = BUILD.bungalow && BUILD.bungalow.descs && BUILD.bungalow.descs[0] && BUILD.bungalow.descs[0].b,
      K = kommt(idee.name, () => {
        KOMMT.danach = null;
        F.ende(false);
        if (blende && blende.halt) blende.halt(); // (gg/gg_fertig.js: the next card can be clicked at once)
      });
    try {
      await vorlegen(idee, F, K);
      F.ist('zeigen', 0);
    } catch (e) {
      F.ende(false);
      if (!K.halt) throw e;
    } finally {
      K.ende();
    }
    if (K.halt) return (GB3D.vorbauWeg(), { ok: false });
    const B = blende && window.BLENDE && window.BLENDE.halte() ? window.BLENDE : null;
    // v26-fluss: the ground with its ways, then what is built, then what grows: each dissolves in over the one before, nothing jumps and nothing stands still.
    // Where one picture takes its time already (a slow graphics chip) it stays at one dissolve for all of it
    const welle =
      B && (WELLEN.immer || B.S.ms < 90)
        ? async () => {
            WELLEN.n++;
            B.bald({ ms: 620, min: 0.2, max: 1.1 });
            const t0 = performance.now();
            while (B.an && performance.now() - t0 < 2800) {
              await new Promise(q => setTimeout(q, 30));
              if (B.haelt && performance.now() - t0 > 1600) B.los(620); // (few pictures a second: not waited for any longer)
            }
            B.halte();
          }
        : null;
    if (B) await bild(); // (v26-fluss: the picture held, the draft changed, the first things put up: a picture between them)
    GB3D.langsam(H ? H.c : LAGE.C);
    let r;
    try {
      haltGrids(true);
      try {
        r = wie(idee);
      } finally {
        haltGrids(false);
      }
      await bild();
    } finally {
      await GB3D.steige((n, von) => F.ist('steigen', n / von), B ? 16 : 8, welle);
      if (B) B.bald(blende);
      F.ende(!!r);
    }
    if (R.satz) toast(R.satz, 5200);
    R.satz = '';
    return r;
  }
  // v25-erleben: … and so does a card's garden, one in a style, the next idea. dann(): what goes with it, under the same held picture. On a frozen page (tests)
  // a card's garden is there at once, as before.
  const WEICH = { ms: 1400, min: 0.7, max: 2.6, fertig: () => window.GGHINEIN && window.GGHINEIN.senken() },
    KOMMT = { jetzt: null, danach: null };
  const weich = (idee, dann, weg) =>
    zeigeLangsam(
      idee,
      i => {
        const r = zeigeImRahmen(i);
        if (dann && r.ok && r.entwurf) dann(); // (all eight drafts taken: the line about that stays)
        return r;
      },
      { ...WEICH, weg }
    );
  async function karteKommt(idee, dann, immer, weg) {
    if (window.FREEZE && !immer) {
      const r = zeigeImRahmen(idee);
      if (weg) weg.ende(true);
      if (dann && r.ok && r.entwurf) dann();
      return neuZeichnen();
    }
    if (KOMMT.danach && KOMMT.danach.weg) KOMMT.danach.weg.ende(false);
    KOMMT.danach = { idee, dann, weg };
    if (KOMMT.jetzt) return; // (one is rising: the card clicked last comes after it)
    while ((KOMMT.jetzt = KOMMT.danach)) {
      KOMMT.danach = null;
      try {
        await weich(KOMMT.jetzt.idee, KOMMT.jetzt.dann, KOMMT.jetzt.weg);
      } catch (e) {
        console.error('GGIDEEN', e);
        R.status = 'Der Garten ist nicht gelungen – bitte noch einmal antippen.';
      }
      neuZeichnen();
    }
  }
  // show an idea in the frame: a new draft (an untouched idea shown before gives its draft back), construction phase 0, the whole
  // garden from above
  function zeigeImRahmen(idee) {
    const GG = window.GG,
      alt = R.platz,
      unberuehrt = alt && GBAU.state.entw && spur(inhalt(alt.k)) === alt.spur;
    const r = zeige(idee, { bleib: true, still: true });
    if (!r.ok || !r.entwurf) {
      R.status =
        'Alle acht Entwürfe sind belegt – einen leeren (oben auf den Buchstaben, dann „leeren“), dann legt sich die Idee hinein.';
      GB3D.vorbauWeg(); // v25-fluss
      return r;
    }
    if (unberuehrt && alt.k !== r.entwurf && GBAU.draftClear) GBAU.draftClear(alt.k);
    R.platz = { k: r.entwurf, spur: spur(inhalt(r.entwurf)) };
    R.gezeigt = idee;
    try {
      if (GG && GG.ansicht) GG.ansicht('vogel', { ganz: true });
    } catch (e) {}
    if (!GB3D.steigt()) GB3D.vorbauWeg(); // v25-fluss
    // (garten-bestand V20t: the buildings by name, the small things cleared away counted)
    const K = idee.best ? Object.keys(idee.best).filter(k => !['umbau', 'oeff', 'baeume'].includes(k)) : [],
      // (garten-umbau V21u: a building moved is named so, not as gone)
      ohne = K.filter(k => !k.startsWith('h:')).map(k =>
        idee.best[k] && !idee.best[k].weg ? GBBEST.name(k) + ' versetzt' : GBBEST.name(k)
      ),
      klein = K.filter(k => k.startsWith('h:')).length;
    // (V21u, Teil 3: and what was painted or covered anew)
    const um = idee.best && idee.best.umbau ? Object.values(idee.best.umbau) : [],
      was = [
        ...ohne.map(t => (/ versetzt$/.test(t) ? t : 'ohne ' + t)),
        ...(um.some(c => c.farbe) ? ['Gebäude gestrichen'] : []),
        ...(um.some(c => c.dach) ? ['Dächer neu gedeckt'] : []),
        ...(klein ? [klein === 1 ? 'ein kleines Ding weggeräumt' : klein + ' kleine Dinge weggeräumt'] : []),
      ];
    // (v25-stimmig: said plainly)
    const satz = `„${idee.name}“ liegt jetzt in Entwurf ${r.entwurf}, auf dem Garten von heute${was.length ? ': ' + undListe(was) : ''}. ${idee.best && idee.best.garage ? 'Die Platte der Garage bleibt.' : 'Die Garage bleibt auf ihrer Platte.'}`;
    // (v25-fluss: while it rises the line below the picture counts; this one comes when it stands)
    if (GB3D.steigt()) R.satz = satz;
    else toast(satz, 5200);
    return r;
  }
  const neuZeichnen = () => {
    const GG = window.GG;
    if (!GG || !GG.neu) return;
    // a text field keeps its focus only while the shelf stays as it is: redraw when the user has left it
    const a = document.activeElement;
    if (a && a.classList && a.classList.contains('gg-ideen-wunsch')) {
      R.spaeter = true;
      return;
    }
    R.spaeter = false;
    GG.neu();
  };
  // feat/garten-gestalt: a style's garden is shown grown (the planner's age switch: plants at ten years; „heute“ turns it back)
  const gewachsen = idee => {
    try {
      if (GPLAN.setAge && GPLAN.state.age !== 10) GPLAN.setAge(10); // (v26-fluss: once is enough)
    } catch (e) {}
    // (garten-gestalt2) nearer than the whole garden: the middle of what the style laid, 46 m away
    try {
      const its = (idee && idee.items) || [];
      if (its.length && GG && GG.ansicht) {
        const xs = its.map(i => i.x).sort((a, b) => a - b),
          ys = its.map(i => i.y).sort((a, b) => a - b),
          m = v => v[Math.floor(v.length / 2)];
        const [x, y] = LAGE.nach(m(xs), m(ys));
        // (a garden that is framed as a whole stays whole: from 46 m a row house's was a strip, and of a hectare one saw a corner)
        requestAnimationFrame(() => GG.ansicht('vogel', window.SITE.punkte ? { ganz: true } : { x, y, r: 46 }));
      }
    } catch (e) {}
  };
  // feat/garten-gestalt: the next garden in the style of the last one
  // (garten-gestalt3) „Noch eine“ in a style: its curated gardens first (D.GESTALT[].beste, the best of the first twelve seeds, in order),
  // then the other seeds from 1 upwards
  function naechsterSeed(G, s) {
    const B = (G && G.beste) || [],
      i = B.indexOf(s);
    if (i >= 0 && i + 1 < B.length) return B[i + 1];
    let n = i >= 0 ? 1 : s + 1;
    while (B.includes(n)) n++;
    return n;
  }
  async function stilNoch() {
    const G = D.GESTALT.find(g => g.id === R.letzte.gestalt),
      nm = G ? G.name : 'Stil';
    R.status = `Ich zeichne den nächsten Vorschlag im Stil „${nm}“ …`;
    R.zeichnet = true;
    neuZeichnen();
    const F = unterwegs(1);
    try {
      const idee = await neu({
        gestalt: R.letzte.gestalt,
        seed: naechsterSeed(G, R.letzte.seed),
        bestand: R.bestand,
        sagt: p => F.ist('zeichnen', p),
      });
      if (!idee) {
        R.status = 'Es ist gerade schon eine Idee in Arbeit.';
        return;
      }
      R.letzte = { gestalt: R.letzte.gestalt, seed: idee.seed };
      R.karten = [{ idee, svg: plan(idee) }, ...R.karten].slice(0, 6);
      R.status = `${nm}: „${idee.name}“. So sieht der Garten in zehn Jahren aus.`; // (v25-stimmig)
      await weich(idee, () => gewachsen(idee), F); // v25-fluss, v25-erleben
    } catch (e) {
      console.error('GGIDEEN', e);
      R.status = 'Der Vorschlag ist nicht gelungen – noch einmal versuchen.';
    } finally {
      F.ende(false);
      R.zeichnet = false;
      neuZeichnen();
    }
  }
  async function start(noch) {
    if (U.laeuft || R.zeichnet) return;
    if (noch && R.letzte && R.letzte.gestalt) return stilNoch();
    const inp = document.querySelector('.gg-ideen-wunsch'),
      rng = document.querySelector('.gg-ideen-dichte input');
    if (inp) R.wunsch = inp.value.trim().slice(0, 300);
    if (rng) R.dichte = +rng.value;
    if (inp) inp.blur();
    R.status = R.wunsch ? 'Ich lese den Wunsch und zeichne …' : 'Ich zeichne …';
    R.zeichnet = true;
    neuZeichnen();
    const F = unterwegs(1);
    try {
      const w = noch && R.letzte ? R.letzte.w : await verstehe(R.wunsch),
        themen = {};
      for (const id of R.themen) themen[id] = 1;
      for (const [k, v] of Object.entries(w.themen || {})) themen[k] = Math.max(themen[k] || 0, v);
      if (w.dichte != null && !noch) R.dichte = Math.round(w.dichte * 20) * 5;
      const seed = noch && R.letzte ? R.letzte.seed + 1 : undefined;
      if (!Object.keys(themen).length) themen[D.THEMEN[Math.floor(Math.random() * D.THEMEN.length)].id] = 1;
      const idee = await neu({
        themen,
        dichte: R.dichte / 100,
        muss: w.muss,
        ohne: w.ohne,
        stuecke: w.stuecke,
        seed,
        bestand: R.bestand,
        sagt: p => F.ist('zeichnen', p),
      });
      if (!idee) {
        R.status = 'Es ist gerade schon eine Idee in Arbeit.';
        return;
      }
      if (w.name) idee.name = w.name;
      R.letzte = { w, seed: idee.seed };
      R.karten = [{ idee, svg: GBIDEEN.skizze(idee, idee.site0 || null, { b: 300, quer: true }) }, ...R.karten].slice(
        0,
        6
      );
      R.status = w.zeile || '';
      await weich(idee, null, F); // v25-fluss, v25-erleben
    } catch (e) {
      console.error('GGIDEEN', e);
      R.status = 'Die Idee ist nicht gelungen – noch einmal versuchen.';
    } finally {
      F.ende(false);
      R.zeichnet = false;
      neuZeichnen();
    }
  }
  // its plan for the card: the worker drew it along with the garden (gbau/gb_entwurf.js); one that was changed since – a house painted or moved, its ways in bends – gets a new one
  const plan = idee =>
    (!idee.best && !idee.geschwungen && idee.karte) || GBIDEEN.skizze(idee, idee.site0 || null, { b: 300, quer: true });
  // the curated gardens are drawn when the shelf is first opened, one after the other
  async function kuratiere() {
    if (R.kur || R.kurLaeuft) return;
    R.kurLaeuft = true;
    try {
      try {
        await GPLAN.loadData();
      } catch (e) {}
      const L = [];
      for (const k of GBIDEEN.kuratiert) {
        const idee = await GBIDEEN.erzeugeLangsam(Object.assign({ nebenbei: true }, k), pause);
        if (idee) L.push({ idee, svg: plan(idee) });
      }
      R.kur = L;
    } finally {
      R.kurLaeuft = false;
      neuZeichnen();
    }
  }
  // feat/garten-gestalt: one garden per style, drawn one after the other when the shelf is first opened (before the curated ones)
  async function stileZeichnen() {
    if (R.stile || R.stileLaeuft) return;
    R.stileLaeuft = true;
    const gen = R.stileGen || 0;
    try {
      try {
        await GPLAN.loadData();
      } catch (e) {}
      const L = [],
        umbau = R.bestand,
        offen = (D.GESTALT || []).slice();
      while (offen.length) {
        // (the one whose card was clicked goes first)
        const [G] = offen.splice(
            Math.max(
              0,
              offen.findIndex(g => g.id === R.stilSoll)
            ),
            1
          ),
          seed = stilSeed(G),
          wie = {
            gestalt: G.id,
            get nebenbei() {
              return R.stilSoll !== G.id;
            },
            sagt: p => R.stilSoll === G.id && R.stilWeg.ist('zeichnen', p),
          };
        let idee = null;
        // garten-umbau (V21u): with „Bestand darf sich ändern“ the changes the settings allow are weighed
        // (altlasten: a style that cannot be drawn is left out; before, the drawing began anew with every picture and the shelf stayed empty)
        try {
          idee = umbau ? await mitUmbau(wie, seed) : await GBIDEEN.erzeugeLangsam({ ...wie, seed }, pause);
        } catch (e) {
          console.warn('gg_ideen: Stil', G.id, e);
        }
        if ((R.stileGen || 0) !== gen) return; // the settings changed meanwhile: a new drawing follows
        if (idee) L.push({ G, idee, svg: plan(idee) });
        R.stile = L.slice();
        neuZeichnen();
        // (its card was clicked before it was there)
        if (R.stilSoll === G.id) {
          R.stilSoll = '';
          if (idee) stilKarte(L[L.length - 1], 0).klick(false, R.stilWeg);
          else R.stilWeg.ende(false);
        }
      }
      R.stile = L;
    } finally {
      // (a drawing out of date leaves the flag to the one after it)
      if ((R.stileGen || 0) === gen) {
        R.stileLaeuft = false;
        neuZeichnen();
      }
    }
  }
  // garten-umbau (V21u): draw the style cards again (the switch or a setting changed)
  function stileNeu() {
    R.stileGen = (R.stileGen || 0) + 1;
    R.stile = null;
    R.stileLaeuft = false;
  }
  // Its card has its place before it is drawn – nothing moves under the hand that points at one –, with the plot as it is; a click then waits for it
  const leer = () =>
    R.leer && R.leer.site === site0()
      ? R.leer.svg
      : (R.leer = { site: site0(), svg: GBIDEEN.skizze({ items: [], pflanzen: [] }, site0(), { b: 300, quer: true }) }).svg; // prettier-ignore
  // (garten-gestalt3: the style's best garden first – its curated seeds, D.GESTALT[].beste)
  const stilSeed = G => (G.beste && G.beste[0]) || 1;
  const stilPlatz = (G, i) => ({
    ...stilRahmen(G, i, leer()),
    zeile: R.stilSoll === G.id ? WEG.p.satz : 'wird gezeichnet …',
    wird: R.stilSoll === G.id ? WEG.p.anteil : undefined,
    text: `${G.idee || G.kurz + '.'} ${G.text}`,
    an: () => false,
    klick: () => {
      if (R.stilSoll === G.id) return;
      if (R.stilSoll) R.stilWeg.ende(false);
      R.stilSoll = G.id;
      R.stilWeg = unterwegs(1.5); // (another one may be half drawn)
      GBENTWURF.eilig({ gestalt: G.id, seed: stilSeed(G) });
      neuZeichnen();
    },
  });
  function stilKarten() {
    const da = new Map((R.stile || []).map(c => [c.G.id, c])),
      fertig = R.stile && !R.stileLaeuft;
    return (D.GESTALT || []).flatMap((G, i) =>
      da.has(G.id) ? stilKarte(da.get(G.id), i) : fertig ? [] : stilPlatz(G, i)
    );
  }
  const stilRahmen = (G, i, svg) => ({
    id: 'stil' + i + '-' + G.id,
    name: G.name,
    // (v25-stimmig: a photo as the ten gardens have one, the plan under it – shown while one points at the card; with „Bestand darf sich ändern“ the garden is
    // another one: only its plan)
    bild:
      G.bild && !R.bestand
        ? `<span class="gg-fertig-bild gg-stil-bild">${svg}<img class="gg-fertig-t" src="${BASE}gaerten/stil-${esc(G.id)}.jpg" alt="" loading="lazy" decoding="async"></span>`
        : svg,
    gruppe: R.bestand ? 'Acht Stile – mit Umbau' : 'Acht Stile – ganze Gärten',
    such: 'stil gestaltung ganzer garten vorschlag ' + G.name + ' ' + G.kurz + ' ' + (G.such || ''),
  });
  const stilKarte = (c, i) => ({
    ...stilRahmen(c.G, i, c.svg),
    zeile: `${eur(c.idee.kosten.alles)} · ${GBIDBLICK.lichter(c.idee)} Lichter`, // (v26-stimmig: as the ten gardens say it)
    text: `${c.G.idee || c.G.kurz + '.'} ${(c.idee.umbau || []).length ? undListe(c.idee.umbau) + '. ' : ''}${c.G.text}`, // (v25-stimmig)
    an: () => R.gezeigt === c.idee,
    klick: (immer, weg) =>
      karteKommt(
        c.idee,
        () => {
          gewachsen(c.idee);
          R.letzte = { gestalt: c.G.id, seed: c.idee.seed };
          R.status = `${c.G.idee || c.G.name + '.'} So sieht der Garten in zehn Jahren aus.`; // (v25-stimmig)
        },
        immer === true,
        weg
      ),
  });
  const zeile = i =>
    `${eur(i.kosten.alles)} · ${i.items.length} Teile${i.pflanzen.length ? ' · ' + i.pflanzen.length + ' Pflanzen' : ''}`;
  const karte = (c, gruppe, n) => ({
    id: gruppe.slice(0, 3) + n + '-' + c.idee.seed,
    name: c.idee.name,
    bild: c.svg,
    zeile: zeile(c.idee),
    text: c.idee.text,
    gruppe,
    such:
      'idee ganzer garten ' +
      Object.keys(c.idee.themen || {})
        .map(k => (D.THEMEN.find(t => t.id === k) || {}).name || k)
        .join(' '),
    an: () => R.gezeigt === c.idee,
    klick: () => karteKommt(c.idee),
  });
  // (22.12.2026, Falko, 20.12.: „Wo finde ich im Menü die vorgefertigten Gärten?“ – the wish, the themes and the rows of settings had
  // pushed the cards out of sight: now the switch comes first, the settings and an idea of one's own are folded away – GG.falt keeps what
  // is open –, and the finished gardens stand right below)
  function kopf() {
    const ki = kiDa(),
      lauf = R.zeichnet,
      // v25-erleben: the garden that lies there shows itself – one in a style or after a wish too (the finished ones have a row of their own: gg/gg_fertig.js)
      zeigtSich =
        R.gezeigt &&
        !lauf &&
        window.GGRUNDGANG &&
        !(window.GGFERTIG && window.GGFERTIG.liste.some(g => g.name === R.gezeigt.name)),
      offen = id => !!(window.GG && GG.falt && GG.falt.offen(id)),
      falt = (id, name, wert, inhalt) =>
        `<details class="gg-mehr gg-falt" data-falt="${id}"${offen(id) ? ' open' : ''}><summary><span class="gg-falt-n">${name}</span><span class="gg-falt-w">${wert}</span></summary><div class="gg-ideen-falt">${inhalt}</div></details>`;
    return (
      '<div class="gg-ideen-kopf">' +
      (window.GGNATUR ? window.GGNATUR.kopf() : '') + // natur-ideen
      (window.GGFERTIG ? window.GGFERTIG.kopf() : '') + // natur-ideen: the gardens to feel at home in, by day or in the evening
      `<div class="gg-row gg-ideen-bestand" role="group" aria-label="Bestand"><button type="button" class="gg-chip sm${R.bestand ? '' : ' on'}" data-ideen-bestand="0" aria-pressed="${!R.bestand}" title="Alles von heute bleibt, wo es ist">Bestand bleibt</button><button type="button" class="gg-chip sm${R.bestand ? ' on' : ''}" data-ideen-bestand="1" aria-pressed="${R.bestand}" title="Garage (ihr Fundament bleibt), Waschhaus oder Gewächshaus dürfen für die Idee weichen – Holzhaus, Bungalow und Carport bleiben; Tisch, Bänke, Tank und junge Bäume werden weggeräumt, wo Neues hinkommt – nur im Entwurf der Idee; was je Gebäude geht, stellst du darunter ein">Bestand darf sich ändern</button></div>` +
      (R.bestand ? falt('ideen:umbau', 'Was darf sich ändern?', 'je Gebäude einstellen', umbauZeilen()) : '') +
      falt(
        'ideen:eigen',
        'Eigene Idee zeichnen',
        'nach Wunsch und Thema',
        `<label class="gg-ideen-feld"><span>Was wünschst du dir?</span><input class="gg-ideen-wunsch" type="text" maxlength="300" placeholder="z. B. Platz für Feste mit Sauna, wenig Arbeit" value="${esc(R.wunsch)}" autocomplete="off" spellcheck="true" enterkeyhint="go"></label>` +
          `<p class="gg-fein gg-ideen-privat">${ki ? 'Mit deinem KI-Schlüssel – nur der Wunsch und die Namen aus dem Katalog verlassen den Browser.' : 'Stichwörter genügen (Sauna, Gemüse, Kinder, wenig Arbeit …) – mit KI-Schlüssel gehen nur der Wunsch und die Namen aus dem Katalog hinaus.'}</p>` +
          `<div class="gg-row gg-ideen-themen" role="group" aria-label="Themen">${D.THEMEN.map(t => `<button type="button" class="gg-chip sm${R.themen.has(t.id) ? ' on' : ''}" data-thema="${t.id}" aria-pressed="${R.themen.has(t.id)}" title="${esc(t.kurz)}">${esc(t.name)}</button>`).join('')}</div>` +
          `<label class="gg-ideen-dichte"><span>wenig</span><input type="range" min="0" max="100" step="5" value="${R.dichte}" aria-label="Wie viel in den Garten kommt"><span>viel</span></label>` +
          `<div class="gg-row gg-ideen-knoepfe"><button type="button" class="gg-btn pri gg-ideen-neu"${lauf ? ' disabled' : ''}>Neue Idee</button></div>`
      ) +
      (R.status ? `<p class="gg-note gg-ideen-status"><span>${esc(R.status)}</span></p>` : '') +
      (R.letzte || zeigtSich
        ? '<div class="gg-row gg-ideen-knoepfe">' +
          (zeigtSich
            ? '<button type="button" class="gg-btn pri sm" data-ideen-rundgang title="Ein ganzer Tag in einer Minute: vom Tor bis in die Nacht">Rundgang</button>'
            : '') +
          (R.letzte
            ? `<button type="button" class="gg-btn sm gg-ideen-noch"${lauf ? ' disabled' : ''}>${R.letzte.gestalt ? 'Noch eine in diesem Stil' : 'Noch eine'}</button>`
            : '') +
          '</div>'
        : '') +
      '</div>'
    );
  }
  function klick(t) {
    if (window.GGNATUR && window.GGNATUR.klick(t)) return; // natur-ideen
    if (window.GGFERTIG && window.GGFERTIG.klick(t)) return;
    if (t.closest('.gg-ideen-wunsch')) return;
    // a fold opened or closed: remembered at once (the browser moves it after this handler, a shelf drawn anew in between keeps it)
    const su = t.closest('summary'),
      fd = su && su.parentElement;
    if (fd && fd.dataset && fd.dataset.falt) {
      if (window.GG && GG.falt) GG.falt.setze(fd.dataset.falt, !fd.open);
      return;
    }
    const th = t.closest('[data-thema]');
    if (th) {
      const id = th.dataset.thema;
      if (R.themen.has(id)) R.themen.delete(id);
      else R.themen.add(id);
      return;
    }
    if (t.closest('.gg-ideen-dichte input')) {
      R.dichte = +t.value;
      return;
    }
    const bs = t.closest('[data-ideen-bestand]');
    if (bs) {
      const vorher = R.bestand;
      R.bestand = bs.dataset.ideenBestand === '1';
      // garten-umbau (V21u): the style cards are drawn again with the changes (or without)
      if (vorher !== R.bestand) stileNeu();
      neuZeichnen();
      return;
    }
    const ub = t.closest('[data-umbau]');
    if (ub) {
      const [k, a] = ub.dataset.umbau.split(':'),
        U0 = R.umbau || (R.umbau = umbauLies());
      if (U0[k] && UMBAU_DARF[k].includes(a)) {
        if (U0[k].has(a)) U0[k].delete(a);
        else U0[k].add(a);
        umbauSpeichern();
        stileNeu();
      }
      neuZeichnen();
      return;
    }
    if (t.closest('[data-ideen-rundgang]')) window.GGRUNDGANG.start();
    else if (t.closest('.gg-ideen-neu')) start(false);
    else if (t.closest('.gg-ideen-noch')) start(true);
  }
  function eintraege() {
    // natur-ordnung: drawn once the library is touched, not while the garden mode starts or a search goes over all shelves
    if (window.GG && GG.bibliothek.still) {
    } else if (!R.stile && !R.stileLaeuft) stileZeichnen();
    else if (R.stile && !R.stileLaeuft && !R.kur && !R.kurLaeuft) kuratiere();
    const out = window.GGFERTIG ? window.GGFERTIG.karten() : []; // natur-ideen
    out.push(...stilKarten());
    out.push(...R.karten.map((c, i) => karte(c, 'Deine Ideen', i)));
    for (const [i, c] of (R.kur || []).entries())
      out.push(karte(c, 'Ausgesucht – ganze Gärten, angesehen und für gut befunden', i));
    out.push(pavillon());
    return out;
  }
  // the large house on the slab: „das war eher so eine Spinnerei zu Beginn … optional und zur Inspiration kann es … integriert werden“ (Falko,
  // 23.12.2026). It stands from the click on the card until the next one or until another idea is shown; the garden starts with the garage every time.
  function pavillon() {
    const da = (window.PHASE | 0) > 0,
      GG = window.GG;
    let bild = '';
    try {
      bild = (window.GBBILD && window.GBBILD.url && window.GBBILD.url('bestand', 'pavillon')) || '';
    } catch (e) {
      bild = '';
    }
    return {
      id: 'pavillon-idee',
      name: 'Haus mit Dachterrasse',
      bild,
      zeile: da ? 'steht zur Probe da · nochmal klicken: weg' : 'zwei Stockwerke · nur zur Inspiration',
      text: 'Eine Zukunftsidee: Bibliothek unten, Arbeitszimmer oben, Terrasse auf dem Dach – statt der Garage auf ihrer Platte. Genehmigt wäre das hier wohl nicht.',
      gruppe: 'Zur Inspiration – groß geträumt',
      such: 'pavillon aussichtshaus turm bibliothek dachterrasse idee zukunft',
      an: () => (window.PHASE | 0) > 0,
      klick: () => {
        const weg = (window.PHASE | 0) > 0;
        setPhase(weg ? 0 : 999);
        if (weg) GG.waehle(null);
        else GG.waehle('pavillon', 'pavillon');
        if (GG.ansichtNow() !== 'fuss') GG.ansicht('vogel');
        neuZeichnen();
      },
    };
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.bibliothek.regal({ id: 'ideen', name: 'Ideen', order: 5, offen: 2, kopf, klick, eintraege });
    // Enter in the wish field starts an idea; leaving the field lets a waiting redraw happen
    document.addEventListener(
      'keydown',
      e => {
        const t = e.target;
        if (e.key !== 'Enter' || !t || !t.classList || !t.classList.contains('gg-ideen-wunsch')) return;
        e.preventDefault();
        e.stopPropagation();
        start(false);
      },
      true
    );
    document.addEventListener(
      'focusout',
      e => {
        const t = e.target;
        if (R.spaeter && t && t.classList && t.classList.contains('gg-ideen-wunsch')) setTimeout(neuZeichnen, 0);
      },
      true
    );
  });
  return {
    site0,
    wellen: WELLEN, // v26-fluss
    umfeld, // natur-ideen
    neu,
    zeige,
    // natur-ideen: a garden that was drawn beforehand (gg/gg_fertig.js), laid into a draft as a card's click does
    zeigeLangsam, // v25-fluss
    unterwegs,
    get weg() {
      return WEG.p;
    },
    kommt, // v26-haerte
    zeigeKarte(idee) {
      const r = zeigeImRahmen(idee);
      if (r && r.ok) {
        gewachsen(idee);
        R.letzte = null;
        // (its name and what it is about stand right above: gg/gg_fertig.js kopf)
        R.status = `Liegt in Entwurf ${r.entwurf}. So sieht der Garten in zehn Jahren aus.`;
      }
      return r;
    },
    // the shelf: the wish understood (tests), a new idea as the button makes it, its state
    verstehe,
    start,
    // garten-umbau (V21u): a style garden with exactly these buildings pulled down or moved (tests) → the idea or null
    probe: (o, seed, { weg = [], versetzen = [] } = {}) =>
      mitUmbau(o, seed, [{ weg, versetzen: versetzen.map(k => versatz(k, site0())), anbau: [], straf: 0 }]),
    // feat/garten-gestalt: a style's card as a click on it does (tests), → was there one
    // (langsam: as on a page that runs, behind the held picture → a promise)
    stilKarte: (i, langsam) => {
      const c = R.stile && R.stile[i],
        r = c && stilKarte(c, i).klick(langsam);
      return langsam ? r : !!c;
    },
    get regal() {
      return {
        wunsch: R.wunsch,
        themen: [...R.themen],
        dichte: R.dichte,
        status: R.status,
        karten: R.karten.length,
        kur: R.kur ? R.kur.length : 0,
        stile: R.stile ? R.stile.length : 0,
        // garten-umbau (V21u): the drawing of the style cards is done; what each card's garden changes; the settings
        stileFertig: !!R.stile && !R.stileLaeuft,
        stilUmbau: (R.stile || []).map(c => c.idee.umbau || []),
        bestand: R.bestand,
        umbau: R.umbau ? Object.fromEntries(Object.entries(R.umbau).map(([k, S]) => [k, [...S]])) : null,
        letzte: R.letzte ? { gestalt: R.letzte.gestalt || null, seed: R.letzte.seed } : null,
        gezeigt: R.gezeigt ? R.gezeigt.name : null,
        platz: R.platz,
      };
    },
    get idee() {
      return U.idee;
    },
    // (from the click until the garden lies there: since V26 it comes up in steps after it is drawn)
    get laeuft() {
      return U.laeuft || R.zeichnet;
    },
    // has the site of today been read yet? (nothing is read before somebody asks for an idea)
    get wach() {
      return !!S0;
    },
  };
})();
window.GGIDEEN = GGIDEEN;
window.GBIDEEN = GBIDEEN;
