// ===================== feat/garten-ideen 3: whole gardens as ideas – in the live garden (GGIDEEN) =====================
// What gbau/gb_ideen.js (pure) needs from the running model and what it gives back to it: the site of today (construction phase 0 – the
// old garage on the slab, today's open shed as the workshop, every tree of today), an idea laid into a free draft and shown from above,
// the shelf „Ideen“ of the library (GG, the frame of the garden mode). Nothing runs before somebody asks for an idea: no request, no
// geometry, no work per frame – only the registration at the frame's queue.
import { KERN } from '../core/kern.js';
import { COL, BUILD, DOORS } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { STREAM } from '../garden/stream_geo.js';
import { FENCES } from '../garden/fences.js';
import { setPhase } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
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
  const FEUER = [-1.25, 10.0];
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
  // the footprints kept free for the plan (the pavilion, the garage's place from phase 1 on – the app's adviser counts them in every
  // phase), paths, the brook as a line with its width, trees, young trees, what stands around, doors, the gate, the lane, the neighbours
  function site0() {
    const S = GPLAN.site(),
      key =
        Object.keys(BUILD)
          .map(k => BUILD[k].dx + ',' + BUILD[k].dy + ',' + BUILD[k].da)
          .join('|') +
        '#' +
        FENCES.length;
    if (S0 && key === S0K) return S0;
    const SI = window.SITE || {},
      bd = S.boundary,
      xs = bd.map(p => p[0]),
      ys = bd.map(p => p[1]),
      bb = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      near = (p, m) => p[0] > bb[0] - m && p[0] < bb[1] + m && p[1] > bb[2] - m && p[1] < bb[3] + m,
      plan = b => b.key === 'pavillon' || b.key === 'garage',
      kopie = b => ({ key: b.key, name: b.name, g: b.g, h: b.h, foot: b.foot.map(p => p.map(r2)) });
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
    const reserve = S.buildings.filter(plan).map(kopie);
    // the brook's axis, a point every metre
    const line = [];
    for (let t = STREAM.tLim[0]; t <= STREAM.tLim[1]; t += 1) {
      const p = STREAM.wpt(t, STREAM.cOff(t)).map(r2);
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
        ].map(([x, y]) => (r ? [r.cx + x * r.c - y * r.s, r.cy + x * r.s + y * r.c] : [x, y])),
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
        const d = DOORS[d0.key];
        if (!d || d.kind !== 'hinge' || !d.pos || !(d.z < 0.45) || !TUER_NAME[d0.key]) continue;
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
    doors.push(Object.assign({ key: 'werkstatt', name: 'Werkstatt' }, WERK_TUER));
    const lane = [];
    for (let t = -20; t <= 60; t += 10) {
      const p = STREAM.pathPt(t).map(r2);
      if (near(p, 40)) lane.push(p);
    }
    const terr = STREAM.wpt(STREAM.TERR.t, STREAM.TERR.o);
    S0K = key;
    S0 = {
      v: 1,
      phase: 0,
      boundary: bd,
      buildings,
      reserve,
      paths: S.paths.map(L => L.map(p => p.map(r2))),
      pathW: S.pathW,
      bridge: S.bridge.map(p => p.map(r2)),
      bach: { line, w: 2 * STREAM.WT, ditch: S.ditch, wet: S.wet },
      trees,
      young: JUNG,
      things,
      doors,
      gate: STREAM.bridgeGardenEnd.map(r2),
      lane,
      neigh: SI.neigh || [],
      fences: FENCES.filter(f => Array.isArray(f.pts)).map(f => f.pts.map(p => p.map(r2))),
      orte: [
        { k: 'bachplatz', name: 'Sitzplatz am Bach', x: r2(terr[0]), y: r2(terr[1]), r: 1.8 },
        { k: 'feuer', name: 'alte Feuerstelle', x: FEUER[0], y: FEUER[1], r: 0.9 },
      ],
    };
    return S0;
  }
  // the generator asks here when a caller gives it no site: the garden of today, the planner's plants (once they are loaded)
  GBIDEEN.quelle = () => ({ site: GPLAN.site ? site0() : null, db: GPLAN.ready ? GPLAN.data.db : null });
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
      const seed = Number.isFinite(o.seed) ? o.seed : (U.seed = (U.seed || Math.floor(Date.now() % 100000)) + 1),
        idee = await GBIDEEN.erzeugeLangsam(
          Object.assign({}, o, {
            seed,
            // what the last ideas did, to keep the next one apart from them
            vermeide: U.zuletzt.flatMap(i => Object.entries(i.plaetze || {}).map(([s, r]) => s + '@' + r)),
          }),
          pause
        );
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
    const items = idee.items.map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: Object.assign({}, it.o) })),
      pflanzen = (idee.pflanzen || []).map(p => ({ id: p.id, x: p.x, y: p.y }));
    let entwurf = null;
    const GG = window.GG;
    if (GG && GG.entwurf && GG.entwurf.neu) entwurf = GG.entwurf.neu(idee.name, { items, pflanzen });
    else {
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
        };
        GBAU.draft(entwurf);
      }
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
        if (GG && GG.ansicht) GG.ansicht('vogel', {});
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
  return {
    site0,
    neu,
    zeige,
    get idee() {
      return U.idee;
    },
    get laeuft() {
      return U.laeuft;
    },
    // has the site of today been read yet? (nothing is read before somebody asks for an idea)
    get wach() {
      return !!S0;
    },
  };
})();
window.GGIDEEN = GGIDEEN;
window.GBIDEEN = GBIDEEN;
