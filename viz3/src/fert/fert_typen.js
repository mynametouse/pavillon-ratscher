// ===================== natur-fertigung 9: the machines of the board shop as things of the planner (FERTIGUNG, pure – gathered by gb_mehr.js) =====================
// The router and its cell: types of the catalogue (group „Werkstatt“, shelf „Technik“) with the field `masch` as gbau/gb_mehr_werkstatt.js describes it, so that
// they are placed, turned, priced and checked like every machine. The models stand in fert/fert_mod_*.js as nets of triangles.
import { FNETZ } from './fert_netz.js';
import { FFRAESE } from './fert_mod_fraese.js';
export const FERTIGUNG = (() => {
  const TAG = '23.12.2026',
    ANN = `Angenommen, ${TAG}`,
    r2 = v => Math.round(v * 100) / 100,
    { round } = Math;
  const f = (art, x0, x1, y0, y1) => ({ art, r: [r2(x0), r2(x1), r2(y0), r2(y1)] });
  const L = [];
  const mach = (id, name, rang, text, x) => L.push(Object.assign({ id, name, rang, text }, x));
  const still = {}; // nets of the machines at rest, made once
  const ruhe = (id, fn) => still[id] || (still[id] = fn());
  // several nets with their places as one still picture: [[net, part, [x, y, z], turn about z, turn about x]]
  function lege(S) {
    const R = {};
    for (const [netze, teil, p = [0, 0, 0], dz = 0, dx = 0] of S)
      for (const [k, g] of Object.entries(netze)) {
        const [t, s] = k.split(':');
        if (t !== teil) continue;
        const q = (R[s] = R[s] || { pos: [], nor: [], col: [], idx: [] }),
          v0 = q.pos.length / 3,
          cz = Math.cos(dz),
          sz = Math.sin(dz),
          cx = Math.cos(dx),
          sx = Math.sin(dx);
        for (let i = 0; i < g.pos.length; i += 3) {
          // three's frame: first the hinge about x, then the turn about the upright axis, then the shift
          const dreh = (x, y, z) => {
              const Y = y * cx - z * sx,
                Z = y * sx + z * cx;
              return [x * cz + Z * sz, Y, -x * sz + Z * cz];
            },
            a = dreh(g.pos[i], g.pos[i + 1], g.pos[i + 2]),
            n = dreh(g.nor[i], g.nor[i + 1], g.nor[i + 2]);
          q.pos.push(a[0] + p[0], a[1] + p[2], a[2] - p[1]);
          q.nor.push(...n);
          q.col.push(g.col[i], g.col[i + 1], g.col[i + 2]);
        }
        for (const e of g.idx) q.idx.push(e + v0);
      }
    return Object.fromEntries(Object.entries(R).map(([s, g]) => ['still:' + s, g]));
  }
  // ---- the router at rest: gantry at the back, tools in their rack, hood half open ----
  function fraeseStill() {
    const M = FFRAESE,
      N = M.bau().netze,
      y = M.MITTE[1] - 0.28,
      gy = y - M.VOR,
      S = [
        [N, 'fest'],
        [N, 'portal', [0, gy, 0]],
        [N, 'schlitten', [0, gy, 0]],
        [N, 'pinole', [0, gy, M.Z0 + 0.16]],
        [N, 'klappe', [0, M.HAUBE.knick + 0.014, M.HAUBE.z1], 0, 0],
      ];
    ['plan', 'schaft', 'kehl', 'rund', 'fase'].forEach((w, i) => {
      const q = M.werkzeug(w, { r: 6 });
      S.push([q.netze, 'wz', [M.RECHEN.x[i], M.RECHEN.y, M.RECHEN.z + 0.0065 - q.L]]);
    });
    const a = M.klemmen(512, 312),
      b = M.klemmen(500, 300, true);
    for (const t of ['spann', 'spannX', 'spannY']) {
      S.push([a.netze, t, [M.MITTE[0], M.MITTE[1] + 0.022 + 0.156, M.Z0]]);
      S.push([b.netze, t, [M.MITTE[0], M.MITTE[1] - 0.022 - 0.15, M.Z0], Math.PI]);
    }
    return lege(S.map(([n, t, p = [0, 0, 0], ...x]) => [n, t, [p[0], p[1] + M.VERSATZ, p[2]], ...x]));
  }
  mach(
    'fert-fraese',
    'Tisch-CNC mit Werkzeugwechsler',
    'fraes',
    'Rohling einlegen, Haube zu: plant beide Seiten, zieht die Saftrille, schneidet den Umriss, rundet die Kante, fräst die Schweizer Kante.',
    {
      masse: () => ({ w: 1.34, d: 1.31, h: 1.6 }),
      frei: () => ({
        flaechen: [f('person', -0.67, 0.67, 0.66, 1.56), f('tuer', -0.67, 0.67, 0.66, 1.06)],
        op: [0, 1.1],
        ein: [0.95, 0.4],
        aus: [0.95, 0.4],
        holz: [
          [0.95, 0.4],
          [0, 0],
        ],
        lang: 0.6,
      }),
      technik: () => ({
        kw: 2.6,
        volt: 230,
        anlauf: 1.5,
        luft: 360,
        stutzen: [80],
        db: 80,
        kg: 160,
        preis: [4300, 5600],
        quelle: `Herstellerangabe der Fräse (Arbeitsraum, Spindel, Vorschub, etwa 3.700 €, Stand September 2026); Schrank, Haube, Spannzeug angenommen, ${TAG}`,
        ann: ['Schrank', 'Haube', 'Spannzeug', 'Luftmenge', 'Lautstärke'],
      }),
      netze: () => ruhe('fraese', fraeseStill),
      cols: [
        [-0.66, 0.66, -0.655, 0.655, 0, 0.75],
        [-0.67, 0.67, -0.655, 0.19, 0.75, 1.6],
      ],
    }
  );
  // ---------------------------------------------------------------- for the catalogue ----------------------------------------------------------------
  const BY = new Map(L.map(M => [M.id, M]));
  const masch = Object.fromEntries(
    L.map(M => [
      M.id,
      {
        id: M.id,
        name: M.name,
        rang: M.rang,
        masse: (o = {}) => M.masse(o || {}),
        frei: (o = {}) => M.frei(o || {}),
        technik: (o = {}) => M.technik(o || {}),
      },
    ])
  );
  function klein(K, T0, o, B) {
    const M = BY.get(T0.id),
      m = M.masse(o),
      t = M.technik(o);
    K.phase(1);
    K.teil('Maschine');
    FNETZ.inK(K, M.netze(o));
    for (const c of M.cols || [[-m.w / 2, m.w / 2, -m.d / 2, m.d / 2, 0, m.h]]) K.col(...c);
    K.L.push({
      kat: 'Werkstatt',
      bez: M.name,
      m2: 1,
      einheit: 'Stück',
      eur: round((t.preis[0] + t.preis[1]) / 20) * 10,
      ph: 1,
    });
    B.zE = m.h;
    B.info = Object.assign({ werkstatt: { rang: M.rang, technik: t }, fertigung: M.id }, B.info || {});
    return B;
  }
  const typen = (H, FEST) =>
    L.map(M => {
      const def = Object.fromEntries((M.wahl || []).map(e => [e.k, e.def])),
        A = M.masse(def);
      return {
        id: M.id,
        name: M.name,
        gruppe: 'Werkstatt',
        kind: 'klein',
        text: M.text,
        def: H(Object.assign({ w: A.w, d: A.d, h: A.h, dach: 'pergola', neig: 0, ueb: 0, regen: false }, def)),
        lim: { w: [A.w, A.w], d: [A.d, A.d], h: [A.h, A.h] },
        gr: [],
        fest: FEST,
        wahl: M.wahl || [],
        ok: (o, r) => {
          for (const e of M.wahl || [])
            if (o[e.k] != null && e.opt.some(q => q.id === String(o[e.k]))) r[e.k] = String(o[e.k]);
        },
        passe: r => {
          const m = M.masse(r);
          r.w = m.w;
          r.d = m.d;
          r.h = m.h;
        },
        masch: masch[M.id],
      };
    });
  return { typen, klein: Object.fromEntries(L.map(M => [M.id, klein])), masch, KENN: L.map(M => M.id), lege, ANN };
})();
if (typeof window !== 'undefined') window.FERTIGUNG = FERTIGUNG;
