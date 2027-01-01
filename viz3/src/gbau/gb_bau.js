// ===================== feat/gartenbau 2: the construction of a garden building from its options (GBBAU, pure) =====================
// One description for everything: the 3D model (gbau/gb_3d.js draws the parts), the colliders and floors of the walker, the doors, the
// plan view's outline, and the timber and material list (gbau/gb_liste.js) – what is listed is what stands there.
// Local frame of a building: x along the front (−w/2 … w/2), y the depth (front wall with the door at +d/2, a porch further out),
// z up from the ground. Parts:
//   { t: 'box',   m, a: [x0, x1, y0, y1, z0, z1], g }           g: grain axis of the texture ('x' | 'y' | 'z')
//   { t: 'prism', m, ax: 'x' | 'y', a0, a1, poly: [[b, z] …] }  a cross-section in the vertical plane across ax, extruded along ax
//                                                               (b is y for ax 'x', x for ax 'y') – everything that slopes
//   { t: 'pipe',  m, ax: 'x' | 'y' | 'z', c: [x, y, z], len, r, half, r2 }   a round bar, pipe or pot (half: an open gutter)
//   { t: 'ball',  m, c: [x, y, z], r, sz }                      foliage, stones, fruit (sz: flattening in z)
// m is a material key (gb_3d.js MATS). build(typ, o) → { o, parts, cols, walks, doors, foot, facts, list }.
import { GBWG } from './gb_wg.js'; // echt-bauen
import { GBBDAT } from './gb_budget_daten.js'; // natur-budget
import { ROBGLAS } from '../pflege/rob_glas.js'; // v25-roboter
import { GBBBAU } from './gb_budget_bau.js'; // natur-budget
import { GBFREI } from './gb_frei.js'; // echt-bauen baukasten
import { GBMULDE } from './gb_mulde.js'; // echt-bauen gelaende
import { GBPASSREIN } from './gb_passung_rein.js'; // echt-bauen passung
import { GBGEL } from './gb_gelaende.js'; // echt-bauen gelaende: walls, terraces, steps, mounds
import { GBGELWERK } from './gb_gelaende_werk.js'; // echt-bauen gelaende: … and how they are built, step by step
import { GBKAT } from './gb_katalog.js';
import { GBMEHR } from './gb_mehr.js'; // natur
import { VSWBAU } from '../vs/vs_waerme_bau.js'; // natur-waerme
import { GBFORM } from './gb_form.js'; // natur-wege
import { GBOEFFREIN } from './gb_oeffnung_rein.js'; // garten-oeffnung
import { GBLASTBAU } from './gb_last_bau.js'; // natur-last
import { GBSAUNA } from './gb_sauna.js'; // planer: a sauna that runs on current
export const GBBAU = (() => {
  const TAN = d => Math.tan((d * Math.PI) / 180),
    COS = d => Math.cos((d * Math.PI) / 180);
  const F = 0.07, // frame timber of the walls (7 × 7 cm)
    CL = 0.02, // cladding
    T = F + CL; // wall thickness
  const r2 = v => Math.round(v * 100) / 100;
  // garten-innen: the loose furniture of a building comes from gbau/gb_innen.js, which registers itself here (it stands below this
  // module in modules.txt): EXT.innen.fuer(T0, o) – it furnishes this type; .bau(T0, o, B, K, extra) – the room, the list of things and
  // their colliders. Without it (this module alone, its unit tests) the furnishing is built in as before.
  const EXT = { innen: null };
  function ctx() {
    const P = [],
      L = [],
      C = [],
      W = [];
    const K = {
      P,
      L,
      C,
      W,
      box(m, x0, x1, y0, y1, z0, z1, g, x = {}) {
        if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
        P.push(Object.assign({ t: 'box', m, a: [x0, x1, y0, y1, z0, z1], g: g || null }, x));
      },
      prism(m, ax, a0, a1, poly, x = {}) {
        if (a1 - a0 < 1e-4) return;
        P.push(Object.assign({ t: 'prism', m, ax, a0, a1, poly }, x));
      },
      pipe(m, ax, c, len, r, x = {}) {
        P.push(Object.assign({ t: 'pipe', m, ax, c, len, r }, x));
      },
      // echt-bauen: a bar of square cross-section at any slant from von to bis ([x, y, z]): a brace, a prop, a ladder's rail, a steel
      // strap; q: [width, height] m, n: where its height points (a slope's normal; default upright)
      stab(m, von, bis, q, x = {}) {
        P.push(Object.assign({ t: 'stab', m, von, bis, q }, x));
      },
      // x (garten-realismus, V21b – a field stone): knorrig: a seed – the ball pushed in and out a little, s: [along x, along y]
      // drawn out, rot: turned about the vertical
      ball(m, c, r, sz = 1, det = 1, x = null) {
        P.push(Object.assign({ t: 'ball', m, c, r, sz, det }, x));
      },
      // echt-bauen gelaende: a stone of a wall, a step, a slab – its outline and its two ends (gb_gelaende.js: netz makes its triangles)
      stein(m, x) {
        const p = Object.assign({ t: 'stein', m }, x);
        p.a = GBGEL.huelle(p);
        P.push(p);
      },
      // garten-pflanzen (V20s): a plant of a bed as the picture of its species – gbau/gb_karten.js draws two crossed cards in the picture
      // of the day; art: an id of the species of the beds (bewuchs/bw_arten.js BWARTEN.beet: salat, kohl, tomate, lavendel …), c: its
      // foot, h: a scale of the species' height, k: its seed (when it comes, how tall, which way it turns)
      pflanze(art, c, h = 1, k = 0, x = null) {
        P.push(Object.assign({ t: 'pflanze', m: 'pflanze', art, c, h, k }, x));
      },
      // garten-pflanzen (V20s): the leafy skin of a cut hedge – leaf sprays on the sides, the top and the ends of a box (gbau/gb_karten.js
      // huelle), dichte: sprays per square metre, k: the seed
      huelle(m, x0, x1, y0, y1, z0, z1, dichte = 70, k = 0, ende = [true, true]) {
        P.push({ t: 'huelle', m, a: [x0, x1, y0, y1, z0, z1], dichte, k, ende });
      },
      // a surface lying on the ground, cut into cells so that it can follow the terrain (gbau/gb_3d.js drapes areas)
      plane(m, x0, x1, y0, y1, z, cell = 0.45) {
        if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return;
        P.push({ t: 'plane', m, a: [x0, x1, y0, y1], z, cell });
      },
      // timber by the piece: kat, name, cross-section [b, h] in cm, length in m, count
      holz(kat, bez, q, len, n = 1) {
        if (len > 0.02 && n > 0) L.push({ kat, bez, q, len: Math.ceil(len * 20) / 20, n });
      },
      // by area (m²) or by the piece without a cross-section
      fl(kat, bez, m2, einheit = 'm²') {
        if (m2 > 0) L.push({ kat, bez, m2, einheit });
      },
      col(x0, x1, y0, y1, z0, z1) {
        C.push([x0, x1, y0, y1, z0, z1]);
      },
      walk(x0, x1, y0, y1, zt) {
        W.push([x0, x1, y0, y1, zt]);
      },
    };
    // garten-aufbau (to the end mark): every part and every list row carries the building phase it belongs to (`ph`;
    // gbau/gb_aufbau.js names the phases). K.phase(n) sets it for what follows; K.phase(n, { material or list category:
    // phase }) for the parts among them that are built earlier or later. 0 = no phase (areas).
    let ph = 0,
      phBy = null,
      bt = '', // echt-bauen werkplan
      bg = '';
    K.phase = (n, by) => {
      ph = n;
      phBy = by || null;
      bt = bg = ''; // echt-bauen werkplan
    };
    // echt-bauen werkplan: names what the parts after it are – bt, and bg: which one (the wall, the window, the door …). Only a name:
    // gbau/gb_werk.js makes the step-by-step plan from it. K.phase(n) clears it; a part without a name goes into a plain step of its phase.
    K.teil = (n, g) => {
      bt = n || '';
      bg = g == null ? '' : String(g);
    };
    // (natur-versorgung: stab too – the devices' slanted bars belong to a phase; one that says itself where it belongs keeps it: a log in the fire)
    for (const f of ['box', 'prism', 'pipe', 'ball', 'plane', 'stein', 'holz', 'fl', 'pflanze', 'huelle', 'stab']) {
      const put = K[f],
        A = f === 'holz' || f === 'fl' ? L : P;
      K[f] = (...a) => {
        const n = A.length;
        put(...a);
        if (f === 'stab' && A.length > n && A[n].ph != null) return;
        if (A.length > n) A[n].ph = phBy && phBy[a[0]] != null ? phBy[a[0]] : ph;
        // echt-bauen werkplan
        if (bt && A === P && A.length > n) {
          A[n].bt = bt;
          if (bg) A[n].bg = bg;
        }
      };
    }
    // garten-aufbau end
    // natur-wege: a free surface – pos [x, y, z, …] in the thing's frame, tri [i, j, k, …] (anticlockwise seen from above or outside), f: per point
    // [r, g, b, cover 0 … 1, …] or null, nor: [x, y, z, …] or null (upwards), uv: [u, v, …] in metres or null (x, y)
    K.netz = (m, x) => {
      if (x.tri.length) P.push(Object.assign({ t: 'netz', m, ph: 0 }, x));
    };
    return K;
  }
  // free stretches of [a0, a1] beside the openings ops [{ a0, a1 }] (sorted)
  function gaps(a0, a1, ops) {
    const out = [];
    let a = a0;
    for (const o of ops.slice().sort((p, q) => p.a0 - q.a0)) {
      if (o.a0 > a + 1e-6) out.push([a, Math.min(o.a0, a1)]);
      a = Math.max(a, o.a1);
    }
    if (a1 > a + 1e-6) out.push([a, a1]);
    return out;
  }
  // rectangles of a wall face [a0, a1] × [z0, z1] around the openings [{ a0, a1, s, h }] (s: sill, h: head)
  function cut(a0, a1, z0, z1, ops) {
    const out = [];
    for (const [p, q] of gaps(a0, a1, ops)) out.push([p, q, z0, z1]);
    for (const o of ops) {
      const p = Math.max(a0, o.a0),
        q = Math.min(a1, o.a1);
      if (q <= p) continue;
      if (o.s > z0 + 1e-6) out.push([p, q, z0, Math.min(o.s, z1)]);
      if (o.h < z1 - 1e-6) out.push([p, q, Math.max(o.h, z0), z1]);
    }
    return out;
  }
  // evenly spread positions from a to b, no step longer than max (both ends included)
  function spread(a, b, max) {
    const n = Math.max(1, Math.ceil((b - a) / max - 1e-6)),
      out = [];
    for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n);
    return out;
  }
  // ---------------------------------------------------------------- the roof ----------------------------------------------------------------
  // R: { kind: 'sattel' | 'pult', ax (the axis the roof is extruded along: the ridge, or the eaves of a mono-pitch), a0, a1 (its ends
  // with the gable overhang), half (sattel: half the span) or b0, b1 (pult: low and high wall line), zE (top of the wall plate), neig, ov,
  // deck, open (no sheathing shown from below: rafters only – glass) }. Returns zTop(b): the roof's upper face.
  // garten-anbau (V20x): a mono-pitch roof with dir: -1 rises towards smaller b (b0: its low line, b1: its high line, below b0); with
  // wand its high edge ends at a wall – no fascia there but a flashing up the wall.
  function roof(K, R, o) {
    const tan = TAN(R.neig),
      cos = COS(R.neig),
      rb = o.qBalken ? 0.04 : 0.03, // natur-budget: half a rafter's width – 6 × 12, or 8 × 16 cm
      sh = R.deck === 'gruen' || o.qBalken ? 0.16 : 0.12,
      tv = sh / cos,
      glass = R.deck === 'glas',
      ts = glass ? 0 : 0.02 / cos,
      tc =
        { schindel: 0.012, pappe: 0.008, blech: 0.012, well: 0.03, ziegel: 0.045, gruen: 0.09, glas: 0.008 }[R.deck] /
        cos,
      len = R.a1 - R.a0;
    // one roof face: from the wall line bw outward to the eaves at be (|b| grows), underside zu(b)
    // one roof face: b runs from b0 to be, underside zu(b); world position B(f, b). A saddle roof's faces start at the ridge (b0 = 0)
    // and end at the eaves; a mono-pitch roof's one face starts at its low edge (the eaves) and ends at the high edge.
    const faces =
      R.kind === 'sattel'
        ? [1, -1].map(s => ({ s, b0: 0, be: R.half + R.ov, zu: b => R.zE + (R.half - b) * tan }))
        : [
            {
              s: 1,
              b0: 0,
              be: Math.abs(R.b1 - R.b0) + 2 * R.ov + (R.fwd || 0),
              zu: b => R.zE + (b - R.ov) * tan,
              off: R.dir < 0 ? R.b0 + R.ov : R.b0 - R.ov,
              dir: R.dir < 0 ? -1 : 1,
            },
          ];
    const B = (f, b) => (f.off != null ? f.off + f.dir * b : f.s * b);
    const quad = (f, zl, zh) => [
      [B(f, f.b0), f.zu(f.b0) + zl],
      [B(f, f.be), f.zu(f.be) + zl],
      [B(f, f.be), f.zu(f.be) + zh],
      [B(f, f.b0), f.zu(f.b0) + zh],
    ];
    // a fascia board along the extrusion axis at the world position b (outward sign out), its foot at z
    const fascia = (b, out, z, fh) => {
      const lo = Math.min(b, b + out * 0.022),
        hi = Math.max(b, b + out * 0.022);
      if (R.ax === 'y') K.box('trim', lo, hi, R.a0 - 0.022, R.a1 + 0.022, z - fh, z + tv + ts, 'y');
      else K.box('trim', R.a0 - 0.022, R.a1 + 0.022, lo, hi, z - fh, z + tv + ts, 'x');
    };
    const raft = spread(R.a0 + 0.03, R.a1 - 0.03, glass ? 0.62 : 0.68);
    for (const f of faces) {
      K.phase(4); // garten-aufbau: the rafters (and the purlin under a glass roof)
      K.teil('Sparren', faces.indexOf(f)); // echt-bauen werkplan (and the names below)
      for (const a of raft) K.prism(glass ? 'trim' : 'holz', R.ax, a - rb, a + rb, quad(f, 0, tv));
      const rl = (f.be - f.b0) / cos;
      K.holz('Dach', 'Sparren', [rb * 200, Math.round(sh * 100)], rl, raft.length);
      if (!glass) {
        K.phase(5); // garten-aufbau: sheathing
        K.teil('Dachschalung', faces.indexOf(f));
        K.prism('schal', R.ax, R.a0, R.a1, quad(f, tv, tv + ts));
        K.fl('Dach', 'Dachschalung (Rauspund 20 mm)', rl * len);
      } else {
        // glazing bars on the rafters are the rafters themselves; one purlin under the panes at mid-span keeps them from sagging
        const bm = (f.b0 + f.be) / 2;
        K.teil('Querholz', faces.indexOf(f));
        K.prism('trim', R.ax, R.a0, R.a1, [
          [B(f, bm - 0.025), f.zu(bm - 0.025) + tv - 0.05],
          [B(f, bm + 0.025), f.zu(bm + 0.025) + tv - 0.05],
          [B(f, bm + 0.025), f.zu(bm + 0.025) + tv],
          [B(f, bm - 0.025), f.zu(bm - 0.025) + tv],
        ]);
      }
      K.phase(5); // garten-aufbau: covering, barge and eaves boards
      K.teil('Deckung', faces.indexOf(f));
      K.prism(
        'dach_' + R.deck,
        R.ax,
        R.a0 - 0.03,
        R.a1 + 0.03,
        // (garten-anbau: at a wall the covering ends on the wall's line)
        quad({ ...f, be: f.be + (R.wand ? 0 : 0.03), b0: f.off != null ? -0.03 : 0 }, tv + ts, tv + ts + tc),
        { glass }
      );
      K.fl('Dach', GBKAT.nameOf(GBKAT.DECKUNG, R.deck), (rl + 0.03) * (len + 0.06));
      // barge boards at both ends and the fascias at the eaves (a mono-pitch roof: at the high edge too)
      const fh = o.dach === 'flach' ? 0.1 : 0;
      K.teil('Ortgangbrett', faces.indexOf(f));
      for (const [p, q] of [
        [R.a0 - 0.022, R.a0],
        [R.a1, R.a1 + 0.022],
      ])
        K.prism('trim', R.ax, p, q, quad(f, -fh, tv + ts + tc * 0.5));
      K.holz('Dach', 'Ortgangbrett', [2.2, 14], rl, 2);
      if (f.off != null) {
        f.eb = B(f, 0);
        f.ez = f.zu(0);
        f.out = -f.dir;
        if (R.wand) {
          // garten-anbau (V20x): the high edge lies against a wall – a zinc flashing on the covering and up the wall
          const bw = B(f, f.be),
            zw = f.zu(f.be) + tv + ts + tc,
            b2 = bw - f.dir * 0.12;
          K.teil('Wandanschluss');
          K.prism('zink', R.ax, R.a0, R.a1, [
            [bw, zw + 0.002],
            [b2, zw - 0.12 * tan + 0.002],
            [b2, zw - 0.12 * tan + 0.008],
            [bw, zw + 0.008],
          ]);
          K.prism('zink', R.ax, R.a0, R.a1, [
            [bw, zw],
            [bw + f.dir * 0.006, zw],
            [bw + f.dir * 0.006, zw + 0.14],
            [bw, zw + 0.14],
          ]);
          K.fl('Dach', 'Wandanschlussblech (Zink)', len, 'm');
        } else {
          K.teil('Traufbrett', 'oben');
          fascia(B(f, f.be), f.dir, f.zu(f.be), fh);
          K.holz('Dach', 'Traufbrett', [2.2, 14], len, 1);
        }
      } else {
        f.eb = B(f, f.be);
        f.ez = f.zu(f.be);
        f.out = f.s;
      }
      K.teil('Traufbrett', faces.indexOf(f));
      fascia(f.eb, f.out, f.ez, fh);
      K.holz('Dach', 'Traufbrett', [2.2, 14], len, 1);
    }
    if (R.kind === 'sattel' && !glass && R.deck !== 'gruen') {
      const zr = R.zE + R.half * tan + tv + ts + tc;
      K.teil('Firstabdeckung');
      if (R.ax === 'y') K.box('dach_' + R.deck, -0.1, 0.1, R.a0 - 0.03, R.a1 + 0.03, zr - 0.04, zr + 0.025, 'y');
      else K.box('dach_' + R.deck, R.a0 - 0.03, R.a1 + 0.03, -0.1, 0.1, zr - 0.04, zr + 0.025, 'x');
      K.fl('Dach', 'Firstabdeckung', len + 0.06, 'm');
    } else if (R.kind === 'sattel' && glass) {
      K.phase(4); // garten-aufbau: the ridge purlin
      const zr = R.zE + R.half * tan + tv;
      K.teil('Firstpfette');
      if (R.ax === 'y') K.box('trim', -0.04, 0.04, R.a0, R.a1, zr - 0.1, zr + 0.03, 'y');
      else K.box('trim', R.a0, R.a1, -0.04, 0.04, zr - 0.1, zr + 0.03, 'x');
      K.holz('Dach', 'Firstpfette', [8, 12], len, 1);
    }
    // gutters at the eaves, one downpipe into a rain barrel
    if (o.regen) {
      K.phase(7); // garten-aufbau: gutters, downpipe, rain barrel
      faces.forEach((f, i) => {
        const side = f.out,
          bg = f.eb + f.out * 0.085,
          zg = f.ez + 0.02;
        const c = R.ax === 'y' ? [bg, (R.a0 + R.a1) / 2, zg] : [(R.a0 + R.a1) / 2, bg, zg];
        K.teil('Dachrinne', i);
        K.pipe('zink', R.ax, c, len + 0.04, 0.06, { half: true });
        K.fl('Regen', 'Dachrinne (halbrund, Zink)', len + 0.04, 'm');
        {
          // downpipe at the rear end of this gutter, the barrel below it (v25-sinn: one on each side – the water of the other half ran over its gutter's end,
          // and without a water main every litre counts)
          // (… and not where the door at the left end of the front opens)
          const ae = R.ax === 'x' && f.out > 0 && o.tuerpos === 'links' ? R.a1 - 0.12 : R.a0 + 0.12,
            p = R.ax === 'y' ? [bg, ae] : [ae, bg],
            zb = 0.95;
          K.teil('Fallrohr', i ? '2' : '');
          K.pipe('zink', 'z', [p[0], p[1], (zg + zb) / 2], zg - zb, 0.035);
          // (v25-sinn: with a narrow eave the butt stood with its rim in the footing – it keeps clear of the wall)
          const weg = Math.max(0.12, R.kind === 'sattel' ? R.half + 0.36 - Math.abs(bg) : 0) * side,
            q = R.ax === 'y' ? [bg + weg, ae] : [ae, bg + weg];
          K.teil('Regentonne', i ? '2' : '');
          K.pipe('tonne', 'z', [q[0], q[1], 0.47], 0.9, 0.3, { r2: 0.27, cap: true });
          K.pipe('tonne', 'z', [q[0], q[1], 0.93], 0.03, 0.31, { cap: true });
          K.col(q[0] - 0.3, q[0] + 0.3, q[1] - 0.3, q[1] + 0.3, 0, 0.95);
          K.fl('Regen', 'Fallrohr', r2(zg - zb), 'm');
          K.fl('Regen', 'Regentonne 200 l', 1, 'Stück');
        }
      });
    }
    const f0 = faces[0];
    return {
      // the roof's upper face above a point of the plan (b across the extrusion axis)
      top: b => {
        if (R.kind === 'sattel') return R.zE + (R.half - Math.abs(b)) * tan + tv + ts + tc;
        return f0.zu((b - f0.off) * f0.dir) + tv + ts + tc;
      },
      under: b => (R.kind === 'sattel' ? R.zE + (R.half - Math.abs(b)) * tan : f0.zu((b - f0.off) * f0.dir)),
      dick: tv + ts + tc, // garten-anbau: the roof's build-up, measured plumb
      sparren: tv, // v51: … of it the rafters: where a wall has to go on up to between them
      area: faces.reduce((s, f) => s + ((f.be - f.b0) / cos) * len, 0),
    };
  }
  // ------------------------------------------------------------ closed houses ------------------------------------------------------------
  function haus(K, T0, o) {
    const hw = o.w / 2,
      hd = o.d / 2,
      zs = o.qSockel ? GBBDAT.STEIN : 0.12, // natur-budget: a base of stone lifts the floor frame out of the splash water
      zf = zs + 0.1 + 0.027,
      glasW = o.wand === 'glas',
      fass = o.wand === 'deckel' ? 'fassV' : 'fassH',
      tan = TAN(o.neig),
      sattel = o.dach === 'sattel',
      ridgeY = sattel && o.first === 'giebel',
      ver = o.veranda || 0;
    // ---- wall heights: v front, h back, l (−x), r (+x) ----
    // garten-anbau (V20y): a room built on to a house (T0.anbau 'raum') has its mono-pitch roof high at the back, where the house
    // stands, and falling to the front: rueck. an: it stands at a wall (passung: not when it stands before the house with a joint)
    const rueck = T0.anbau === 'raum' && !sattel,
      an = rueck && !!o.an && o.form !== 'frei',
      rise = sattel ? 0 : o.d * tan,
      hv = o.h + (rueck ? 0 : rise), // a mono-pitch roof is high at the front (a room at a house: at the back)
      hb = o.h + (rueck ? rise : 0),
      zE = zf + o.h;
    // ---- foundation and floor ----
    const fx = spread(-hw + 0.15, hw - 0.15, 1.5),
      fy = spread(-hd + 0.15, hd - 0.15 + ver, 1.5);
    K.phase(1); // garten-aufbau: foundation
    K.teil('Fundament'); // echt-bauen werkplan (and the names below)
    if (o.fund === 'streifen')
      GBBBAU.streifen(K, o, zs, fx, ver); // natur-budget
    else if (o.fund === 'beton') {
      K.box('beton', -hw - 0.05, hw + 0.05, -hd - 0.05, hd + 0.05 + ver, -0.02, zs, 'x');
      K.fl('Fundament', 'Betonplatte 15 cm', (o.w + 0.1) * (o.d + 0.1 + ver));
    } else
      for (const x of fx)
        for (const y of fy) {
          if (o.fund === 'punkt') K.box('beton', x - 0.15, x + 0.15, y - 0.15, y + 0.15, -0.05, zs, 'z');
          else if (o.fund === 'platten') {
            K.box('platte', x - 0.25, x + 0.25, y - 0.25, y + 0.25, zs - 0.05, zs, 'x');
            // echt-bauen werkplan: the bed of gravel the slab lies in (it used to float 7 cm above the ground)
            K.teil('Kiesbett');
            K.box('kies', x - 0.3, x + 0.3, y - 0.3, y + 0.3, -0.05, zs - 0.05, 'x', { cast: false });
            K.teil('Fundament');
          } else K.pipe('stahl', 'z', [x, y, zs / 2], zs, 0.045, { cap: true });
        }
    if (o.fund !== 'beton' && o.fund !== 'streifen')
      K.fl('Fundament', GBKAT.nameOf(GBKAT.FUNDAMENTE, o.fund), fx.length * fy.length, 'Stück');
    // floor frame: bearers along x under the joists' ends and at every row of foundations, joists along y
    K.phase(2); // garten-aufbau: floor
    K.teil('Lagerholz');
    for (const y of fy) K.box('holz', -hw + 0.02, hw - 0.02, y - 0.04, y + 0.04, zs, zs + 0.05, 'x');
    K.holz('Boden', 'Lagerholz', [8, 5], o.w - 0.04, fy.length);
    const jx = spread(-hw + 0.05, hw - 0.05, 0.5);
    K.teil('Bodenbalken');
    for (const x of jx) K.box('holz', x - 0.03, x + 0.03, -hd + 0.02, hd - 0.02 + ver, zs + 0.05, zs + 0.1, 'y');
    K.holz('Boden', 'Bodenbalken', [6, 5], o.d - 0.04 + ver, jx.length);
    const stone = o.innen === 'orangerie' || o.innen === 'gewaechshaus';
    K.teil('Diele');
    K.box(stone ? 'platte' : 'boden', -hw + T, hw - T, -hd + T, hd - T, zs + 0.1, zf, 'x', { cast: false }); // garten-innen: 'x' – the boards across the joists
    K.fl('Boden', stone ? 'Bodenplatten (Naturstein)' : 'Dielen 27 mm', (o.w - 2 * T) * (o.d - 2 * T));
    K.walk(-hw + T - 0.02, hw - T + 0.02, -hd + T - 0.02, hd + 0.02, zf);
    // ---- openings ----
    const dbl = o.tuer === 'doppel' || o.tuer === 'doppelglas',
      dW = dbl ? Math.min(1.5, o.w - 0.7) : Math.min(0.85, o.w - 0.6),
      // (v25-sinn: where the eave runs over the door, the leaf has to pass under the gutter – it knocked against it after a hand's breadth)
      dT = (sattel && !ridgeY) || rueck ? o.h - o.ueb * tan - (o.regen ? 0.06 : 0.02) : 9,
      dH = Math.min(1.95, o.h - 0.12, Math.max(1.5, dT)),
      dC = o.tuerpos === 'links' ? -hw + 0.35 + dW / 2 : o.tuerpos === 'rechts' ? hw - 0.35 - dW / 2 : 0,
      door = { a0: dC - dW / 2, a1: dC + dW / 2, s: zf, h: zf + dH };
    const OPS = { v: [door], h: [], l: [], r: [] },
      WIN = [];
    const win = (wall, a0, a1, s, h, x = {}) => {
      const w = Object.assign({ wall, a0, a1, s: zf + s, h: zf + h }, x);
      OPS[wall].push(w);
      WIN.push(w);
    };
    // the wider free stretch of the front beside the door
    const freeL = door.a0 - 0.18 - (-hw + 0.3),
      freeR = hw - 0.3 - (door.a1 + 0.18),
      fr = freeR >= freeL ? [door.a1 + 0.18, hw - 0.3] : [-hw + 0.3, door.a0 - 0.18],
      frLen = fr[1] - fr[0],
      frC = (fr[0] + fr[1]) / 2;
    const wTop = Math.min(1.85, o.h - 0.2);
    if (!glasW) {
      if (o.fenster === 'eins' || o.fenster === 'zwei') {
        if (frLen >= 1.0) win('v', frC - 0.4, frC + 0.4, 0.95, wTop);
        else win('r', -0.4, 0.4, 0.95, wTop);
        if (o.fenster === 'zwei') {
          if (frLen >= 1.0) win('r', -0.4, 0.4, 0.95, wTop);
          else win('l', -0.4, 0.4, 0.95, wTop);
        }
      } else if (o.fenster === 'band') {
        // (a room at a house: its back is the house's wall – the band looks out of a side wall)
        const bl = Math.min((rueck ? o.d : o.w) - 1.0, 3.2);
        win(rueck ? 'r' : 'h', -bl / 2, bl / 2, Math.max(1.3, o.h - 0.75), o.h - 0.2, {
          n: Math.max(2, Math.round(bl / 0.8)),
        });
        if (frLen >= 0.9) win('v', frC - 0.3, frC + 0.3, 0.12, wTop, { fix: true });
      } else if (o.fenster === 'tief') {
        if (frLen >= 1.1) win('v', frC - 0.45, frC + 0.45, 0.12, wTop, { fix: true });
        else win('r', -0.45, 0.45, 0.12, wTop, { fix: true });
      }
      if (o.innen === 'sauna') {
        // a sauna keeps its heat: one small window only, in the side wall away from the stove
        OPS.v = [door];
        OPS.r = [];
        OPS.l = [];
        OPS.h = [];
        WIN.length = 0;
        win(door.a0 + door.a1 > 0 ? 'r' : 'l', -0.25, 0.25, 1.1, 1.6, { fix: true });
      }
    }
    // garten-oeffnung (to the end mark): TUEREN – every door of the house with its wall (wall, lw: a leaf's width, dbl; offen: a
    // passage without a leaf; durch: it leads into a room built on – or from that room into its house); the first is the house's
    // door in the front wall. Openings set one by one (o.oeff – GBKAT.opts has checked them with gbau/gb_oeffnung_rein.js) take the
    // place of the presets above.
    Object.assign(door, { wall: 'v', dbl, lw: dbl ? dW / 2 : dW, nr: 0 });
    const TUEREN = [door];
    if (o.oeff) {
      for (const k of ['v', 'h', 'l', 'r']) OPS[k].length = 0;
      WIN.length = 0;
      for (const [i, q] of GBOEFFREIN.masse(o.oeff, o).entries()) {
        if (!q.tuer) {
          win(q.w, q.a0, q.a1, q.s, q.h, q.x);
          continue;
        }
        const D = Object.assign(i ? {} : door, {
          a0: q.a0,
          a1: q.a1,
          s: zf,
          h: zf + q.h,
          wall: q.w,
          dbl: q.dbl,
          lw: q.dbl ? (q.a1 - q.a0) / 2 : q.a1 - q.a0,
          nr: i,
          offen: q.offen,
          durch: q.anbau,
        });
        OPS[q.w].push(D);
        if (i) TUEREN.push(D);
      }
    }
    // the passage of a room built on into its house (o.durch, set by gbau/gb_anbau.js): the same opening in the room's back wall,
    // without a leaf – a door there hangs in the house's wall
    if (an && o.durch) {
      const D = {
        a0: o.durch.a - o.durch.b / 2,
        a1: o.durch.a + o.durch.b / 2,
        s: zf,
        h: zf + Math.min(o.durch.h, hb - 0.12),
        wall: 'h',
        dbl: false,
        lw: o.durch.b,
        nr: 'd',
        offen: true,
        durch: true,
      };
      OPS.h.push(D);
      TUEREN.push(D);
    }
    // garten-oeffnung end
    // ---- walls: frame, cladding, colliders ----
    const WALLS = {
      v: { run: 'x', a0: -hw, a1: hw, out: 1, t: hd, top: hv },
      h: { run: 'x', a0: -hw, a1: hw, out: -1, t: -hd, top: hb },
      l: { run: 'y', a0: -hd, a1: hd, out: -1, t: -hw, top: o.h },
      r: { run: 'y', a0: -hd, a1: hd, out: 1, t: hw, top: o.h },
    };
    // a box of a wall: along the run a0..a1, across the wall from depth p to q (0 = outer face, growing inward), heights z0..z1
    const wb = (m, Wl, a0, a1, p, q, z0, z1, g, x) => {
      const t0 = Wl.t - Wl.out * q,
        t1 = Wl.t - Wl.out * p,
        lo = Math.min(t0, t1),
        hi = Math.max(t0, t1);
      if (Wl.run === 'x') K.box(m, a0, a1, lo, hi, z0, z1, g, x);
      else K.box(m, lo, hi, a0, a1, z0, z1, g, x);
    };
    let cladArea = 0,
      glassArea = 0;
    const postLen = [];
    // garten-aufbau: the frame; panes and cladding come later, the floor's strips under the sills belong to the floor
    K.phase(3, { glas: 6, fassV: 6, fassH: 6, schal: 6, boden: 2, platte: 2, Boden: 2 });
    for (const k of ['v', 'h', 'l', 'r']) {
      const Wl = WALLS[k],
        ops = OPS[k],
        zt = zf + Wl.top,
        // garten-anbau (V20y): a glass room's back at a house is the house's wall – the frame stands against it without panes
        bloss = an && glasW && k === 'h',
        // the frame of the side walls runs between the front and back walls' frames
        i0 = Wl.run === 'x' ? Wl.a0 + CL : Wl.a0 + T,
        i1 = Wl.run === 'x' ? Wl.a1 - CL : Wl.a1 - T,
        // garten-oeffnung: the doors of this wall – sill plate, floor strip and collider stop at each
        tk = TUEREN.filter(d => d.wall === k);
      // plates
      K.teil('Schwelle', k);
      for (const [p, q] of gaps(i0, i1, tk)) wb('holz', Wl, p, q, CL, T, zf, zf + F, Wl.run);
      // garten-aufbau: the floor runs on under the sills – they used to float 27 mm above the joists
      K.teil('Diele', k);
      for (const [p, q] of gaps(i0, i1, tk)) {
        wb(stone ? 'platte' : 'boden', Wl, p, q, CL, T, zs + 0.1, zf, Wl.run, { cast: false });
        K.fl('Boden', stone ? 'Bodenplatten (Naturstein)' : 'Dielen 27 mm', (q - p) * F);
      }
      K.teil('Rähm', k);
      wb('holz', Wl, i0, i1, CL, T, zt - F, zt, Wl.run);
      K.holz('Wände', 'Schwelle und Rähm', [7, 7], i1 - i0, 2);
      // posts: ends, beside the openings, and no field wider than 0.9 m (0.75 m under glass)
      const xs = new Set([r2(i0 + F / 2), r2(i1 - F / 2)]);
      for (const op of ops) {
        xs.add(r2(op.a0 - F / 2));
        xs.add(r2(op.a1 + F / 2));
      }
      for (const [p, q] of gaps(
        i0 + F,
        i1 - F,
        ops.map(op => ({ a0: op.a0 - F, a1: op.a1 + F }))
      ))
        if (q - p > (glasW ? 0.75 : 0.9))
          for (const a of spread(p - F / 2, q + F / 2, glasW ? 0.75 : 0.9).slice(1, -1)) xs.add(r2(a));
      const posts = [...xs].sort((a, b) => a - b);
      K.teil('Pfosten', k);
      for (const a of posts) {
        wb(glasW ? 'trim' : 'holz', Wl, a - F / 2, a + F / 2, CL, T, zf + F, zt - F, 'z');
        postLen.push(Wl.top - 2 * F);
      }
      // rails: over and under the openings, one mid rail in the closed fields
      for (const op of ops) {
        K.teil('Sturz', k);
        const sth = o.qBalken && !glasW ? Math.max(F, Math.min(2 * F, zt - F - op.h)) : F; // natur-budget: under strong rafters a lintel up to twice as high
        wb(glasW ? 'trim' : 'holz', Wl, op.a0 - F, op.a1 + F, CL, T, op.h, op.h + sth, Wl.run);
        K.holz('Wände', 'Riegel', [7, Math.round(sth * 100)], op.a1 - op.a0 + 2 * F, 1);
        if (op.s > zf + 0.05) {
          K.teil('Brüstungsriegel', k);
          wb('holz', Wl, op.a0 - F, op.a1 + F, CL, T, op.s - F, op.s, Wl.run);
          K.holz('Wände', 'Riegel', [7, 7], op.a1 - op.a0 + 2 * F, 1);
        }
        if (glasW && zt - F - (op.h + F) > 0.06) {
          K.teil('Scheibe', k);
          wb('glas', Wl, op.a0, op.a1, CL + F / 2 - 0.004, CL + F / 2 + 0.004, op.h + F, zt - F, null, { glass: true });
          glassArea += (op.a1 - op.a0) * (zt - 2 * F - op.h);
        }
      }
      const bh = glasW ? 0.5 : 0; // the glass houses' boarded base
      for (let i = 0; i + 1 < posts.length; i++) {
        const p = posts[i] + F / 2,
          q = posts[i + 1] - F / 2,
          mid = (p + q) / 2;
        if (q - p < 0.05 || ops.some(op => mid > op.a0 - F && mid < op.a1 + F)) continue;
        const zr = glasW ? zf + bh : zf + Math.min(1.05, Wl.top / 2);
        K.teil('Riegel', k);
        wb(glasW ? 'trim' : 'holz', Wl, p, q, CL, T, zr, zr + F, Wl.run);
        K.holz('Wände', 'Riegel', [7, 7], q - p, 1);
        if (glasW && !bloss) {
          // a pane per field, in the middle of the frame
          K.teil('Scheibe', k);
          wb('glas', Wl, p, q, CL + F / 2 - 0.004, CL + F / 2 + 0.004, zr + F, zt - F, null, { glass: true });
          glassArea += (q - p) * (zt - F - zr - F);
        }
      }
      // cladding (the glass houses: only the base)
      const cz1 = glasW ? zf + bh + F : zt;
      for (const [p, q, z0, z1] of bloss
        ? []
        : cut(Wl.a0, Wl.a1, zs + 0.02, cz1, glasW ? ops.filter(op => tk.includes(op)) : ops)) {
        K.teil('Schalung', k);
        wb(glasW ? 'fassH' : fass, Wl, p, q, 0, CL, z0, z1, o.wand === 'deckel' && !glasW ? 'z' : Wl.run);
        // seen from inside the boards are bare wood (paint is outside only)
        K.teil('Innenseite', k);
        wb('schal', Wl, p, q, CL, CL + 0.004, Math.max(z0, zf), z1, 'z', { cast: false });
        cladArea += (q - p) * (z1 - z0);
        // (garten-anbau: no battens on a back wall that stands against a house)
        K.teil('Deckleiste', k);
        if (o.wand === 'deckel' && !glasW && !(an && k === 'h'))
          for (let a = Math.ceil((p + 0.03) / 0.15) * 0.15; a < q - 0.03; a += 0.15)
            wb(fass, Wl, a - 0.0225, a + 0.0225, -0.014, 0, z0, z1, 'z', { cast: false });
      }
      // colliders: the wall, open at the door
      for (const [p, q] of gaps(Wl.a0, Wl.a1, tk)) {
        if (Wl.run === 'x') K.col(p, q, Math.min(Wl.t, Wl.t - Wl.out * T), Math.max(Wl.t, Wl.t - Wl.out * T), 0, zt);
        else K.col(Math.min(Wl.t, Wl.t - Wl.out * T), Math.max(Wl.t, Wl.t - Wl.out * T), p, q, 0, zt);
      }
    }
    // corners: corner boards on boarded walls, crossed plank ends on a block house
    K.phase(6); // garten-aufbau: façade
    if (!glasW)
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          const x = sx * hw,
            y = sy * hd,
            zt = zf + (sy > 0 ? hv : hb),
            bx = (p, q) => [Math.min(p, q), Math.max(p, q)];
          // garten-anbau (V20y): at a house nothing of the back corners reaches behind the wall's line
          const hint = an && sy < 0;
          K.teil(o.wand === 'block' ? 'Bohlenkopf' : 'Eckbrett', (sy > 0 ? 'v' : 'h') + (sx > 0 ? 'r' : 'l'));
          if (o.wand === 'block') {
            K.box(fass, ...bx(x, x + sx * 0.07), ...bx(y - sy * 0.045, y), zs + 0.02, zt, 'x');
            if (!hint) K.box(fass, ...bx(x - sx * 0.045, x), ...bx(y, y + sy * 0.07), zs + 0.02, zt, 'y');
            // garten-aufbau: the planks run on 7 cm past the corner – those ends are plank too
            cladArea += (hint ? 1 : 2) * 0.07 * (zt - zs - 0.02);
          } else {
            if (!hint)
              K.box('trim', ...bx(x - sx * 0.09, x + sx * 0.013), ...bx(y, y + sy * 0.013), zs + 0.02, zt, 'z', {
                cast: false,
              });
            K.box('trim', ...bx(x, x + sx * 0.013), ...bx(y - sy * 0.09, y), zs + 0.02, zt, 'z', { cast: false });
          }
        }
    K.phase(3); // garten-aufbau: the posts' row belongs to the frame
    K.holz('Wände', glasW ? 'Pfosten (gehobelt, gestrichen)' : 'Pfosten', [7, 7], Math.max(...postLen), postLen.length);
    K.phase(6); // garten-aufbau: cladding, windows, the door
    if (cladArea > 0)
      K.fl('Wände', glasW ? 'Schalung der Brüstung' : GBKAT.nameOf(GBKAT.WAENDE, o.wand), cladArea * 1.08);
    // ---- windows: frame, bars, pane, casing boards outside ----
    for (const w of WIN) {
      const Wl = WALLS[w.wall],
        n = w.n || (w.a1 - w.a0 > 0.7 && !w.fix ? 2 : 1);
      K.teil('Fensterrahmen', w.wall + WIN.indexOf(w));
      const fb = (a0, a1, z0, z1) => wb('trim', Wl, a0, a1, CL + 0.005, T - 0.005, z0, z1, null, { cast: false });
      fb(w.a0, w.a1, w.s, w.s + 0.05);
      fb(w.a0, w.a1, w.h - 0.05, w.h);
      fb(w.a0, w.a0 + 0.05, w.s + 0.05, w.h - 0.05);
      fb(w.a1 - 0.05, w.a1, w.s + 0.05, w.h - 0.05);
      for (let i = 1; i < n; i++) {
        const a = w.a0 + ((w.a1 - w.a0) * i) / n;
        fb(a - 0.02, a + 0.02, w.s + 0.05, w.h - 0.05);
      }
      K.teil('Fensterscheibe', w.wall + WIN.indexOf(w));
      wb('glas', Wl, w.a0 + 0.05, w.a1 - 0.05, CL + F / 2 - 0.004, CL + F / 2 + 0.004, w.s + 0.05, w.h - 0.05, null, {
        glass: true,
      });
      glassArea += (w.a1 - w.a0 - 0.1) * (w.h - w.s - 0.1);
      // casing boards and the sill
      K.teil('Fasche', w.wall + WIN.indexOf(w));
      for (const [a0, a1, z0, z1] of [
        [w.a0 - 0.07, w.a0, w.s - 0.02, w.h + 0.07],
        [w.a1, w.a1 + 0.07, w.s - 0.02, w.h + 0.07],
        [w.a0, w.a1, w.h, w.h + 0.07],
      ])
        wb('trim', Wl, a0, a1, -0.016, 0, z0, z1, null, { cast: false });
      K.teil('Fensterbrett', w.wall + WIN.indexOf(w));
      wb('trim', Wl, w.a0 - 0.09, w.a1 + 0.09, -0.04, CL, w.s - 0.033, w.s + 0.002, null, { cast: false }); // (natur-budget: over the boards' ends)
      K.fl(
        'Türen und Fenster',
        `Fenster ${Math.round((w.a1 - w.a0) * 100)} × ${Math.round((w.h - w.s) * 100)} cm${w.fix ? ' (fest verglast)' : ''}`,
        1,
        'Stück'
      );
    }
    // ---- the doors: casing, threshold, leaves (garten-oeffnung: every door of TUEREN in its wall, to the end mark) ----
    const glassDoor = o.tuer === 'glas' || o.tuer === 'doppelglas' || glasW,
      doors = [],
      // a rectangle of a wall for the walker: along the run a0..a1, across the wall from depth p to q
      wr = (Wl, a0, a1, p, q) => {
        const t0 = Wl.t - Wl.out * q,
          t1 = Wl.t - Wl.out * p,
          lo = Math.min(t0, t1),
          hi = Math.max(t0, t1);
        return Wl.run === 'x' ? [a0, a1, lo, hi] : [lo, hi, a0, a1];
      };
    for (const D of TUEREN) {
      const Wl = WALLS[D.wall],
        quer = Wl.run === 'y',
        bW = Math.round((D.a1 - D.a0) * 100),
        bH = Math.round((D.h - zf) * 100);
      K.teil('Türfutter', D.wall + D.nr);
      // (natur-budget: 3 mm before the posts in the opening, 2 mm behind their other side – in one plane with them the two flickered)
      for (const [a0, a1, z0, z1] of [
        [D.a0 - 0.068, D.a0 + 0.003, zf, D.h + 0.068],
        [D.a1 - 0.003, D.a1 + 0.068, zf, D.h + 0.068],
        [D.a0 + 0.003, D.a1 - 0.003, D.h - 0.003, D.h + 0.068],
      ])
        // (a passage: the lining ends flush with the wall that stands against it)
        wb('trim', Wl, a0, a1, D.offen || D.durch ? 0 : -0.016, T + 0.004, z0, z1, null, { cast: false });
      K.teil('Türschwelle', D.wall + D.nr);
      wb('boden', Wl, D.a0, D.a1, -0.006, T, zs + 0.1, zf, Wl.run, { cast: false }); // (natur-budget: a nose before the boards below it)
      // the walker's floor runs through the wall under every door but the house's (the room's floor reaches under that one)
      if (D !== door) K.walk(...wr(Wl, D.a0, D.a1, -0.02, T), zf);
      if (D.offen) {
        // a passage without a leaf: the lining's boards only
        K.fl(
          'Wände',
          `Futter und Bekleidung des Durchgangs ${bW} × ${bH} cm`,
          r2((2 * (D.h - zf) + D.a1 - D.a0) * (T + 0.14))
        );
        continue;
      }
      // the leaf hangs 3,5 cm inside the wall's outer face and swings out (into the room, where one is built on there)
      const t = Wl.t - Wl.out * 0.035,
        sg = D.wall === 'v' || D.wall === 'l' ? 1 : -1,
        leaf = (a, dir, key) =>
          Object.assign(
            {
              key,
              x: quer ? t : a,
              y: quer ? a : t,
              dir,
              w: D.lw,
              z0: zf,
              z1: D.h,
              sign: sg * dir,
              glass: glassDoor,
              out: true,
            },
            // (a leaf along the building's y axis: gbau/gb_oeffnung.js turns it until gbau/gb_3d.js does)
            quer ? { ay: true } : null
          ),
        kA = D === door ? 'a' : 't' + D.nr + 'a',
        kB = D === door ? 'b' : 't' + D.nr + 'b';
      if (D.dbl) doors.push(leaf(D.a0, 1, kA), leaf(D.a1, -1, kB));
      else doors.push(leaf(D.a0, 1, kA));
      // (every further door has a row of its own: gbau/gb_liste.js prices a row of doors as one door)
      const wo =
        D === door
          ? ''
          : D.durch
            ? ' (zum Anbau)'
            : ` (${TUEREN.filter(q => !q.offen && !q.durch).indexOf(D) + 1}. Tür)`;
      K.fl(
        'Türen und Fenster',
        `${D.dbl ? 'Doppeltür' : 'Tür'}${glassDoor ? ' mit Glas' : ''} ${bW} × ${bH} cm${wo}`,
        1,
        'Stück'
      );
      // a step before every further door that leads outside (not onto the porch: its deck lies at the floor's height)
      if (D !== door && !D.durch && !(ver > 0 && D.wall === 'v')) {
        K.teil('Trittstufe', D.wall + D.nr);
        wb('boden', Wl, D.a0 - 0.1, D.a1 + 0.1, -0.32, 0, 0, zf / 2 + 0.01, Wl.run);
        K.walk(...wr(Wl, D.a0 - 0.1, D.a1 + 0.1, -0.32, 0), zf / 2 + 0.01);
        K.holz('Boden', 'Trittstufe', [30, 4], D.a1 - D.a0 + 0.2, 1);
      }
    }
    // garten-oeffnung end
    // ---- roof ----
    const og = Math.min(o.ueb, 0.35);
    let R;
    if (sattel) {
      R = ridgeY
        ? {
            kind: 'sattel',
            ax: 'y',
            a0: -hd - og,
            a1: hd + og + ver,
            half: hw,
            zE,
            neig: o.neig,
            ov: o.ueb,
            deck: o.deck,
          }
        : { kind: 'sattel', ax: 'x', a0: -hw - og, a1: hw + og, half: hd, zE, neig: o.neig, ov: o.ueb, deck: o.deck };
    } else if (rueck)
      // garten-anbau (V20y): low at the front, high at the back; at a house the roof ends on the wall's line with a zinc flashing up
      // the wall
      R = {
        kind: 'pult',
        ax: 'x',
        a0: -hw - og,
        a1: hw + og,
        b0: hd,
        b1: -hd,
        dir: -1,
        zE,
        neig: o.neig,
        ov: o.ueb,
        deck: o.deck,
        fwd: an ? -o.ueb : 0,
        wand: an,
      };
    else
      R = {
        kind: 'pult',
        ax: 'x',
        a0: -hw - og,
        a1: hw + og,
        b0: -hd,
        b1: hd,
        zE,
        neig: o.neig,
        ov: o.ueb,
        deck: o.deck,
        fwd: ver,
      };
    const RF = roof(K, R, o);
    // gable triangles of a saddle roof, or the side walls' wedges under a mono-pitch roof
    const gableM = glasW ? 'glas' : fass;
    K.phase(6, { holz: 4, trim: 4, Wände: 4 }); // garten-aufbau: gables; king posts with the rafters
    if (sattel) {
      const half = R.half,
        zr = zE + half * tan;
      for (const s of [-1, 1]) {
        const t = s * (ridgeY ? hd : hw),
          a0 = s > 0 ? t - CL : t,
          a1 = s > 0 ? t : t + CL,
          wd = ridgeY ? (s > 0 ? 'v' : 'h') : s > 0 ? 'r' : 'l'; // echt-bauen werkplan
        if (glasW) {
          const m0 = s > 0 ? t - CL - F / 2 - 0.004 : t + CL + F / 2 - 0.004;
          K.teil('Giebelscheibe', wd);
          K.prism(
            'glas',
            R.ax,
            m0,
            m0 + 0.008,
            [
              [-half + T, zE],
              [half - T, zE],
              [0, zr - T * tan],
            ],
            { glass: true }
          );
          glassArea += half * half * tan;
        } else {
          K.teil('Giebelschalung', wd);
          K.prism(
            gableM,
            R.ax,
            a0,
            a1,
            [
              [-half, zE],
              [half, zE],
              [0, zr],
            ],
            { g: o.wand === 'deckel' ? 'z' : 'h' }
          );
          const b0 = s > 0 ? a0 - 0.004 : a1;
          K.teil('Giebelinnenseite', wd);
          K.prism('schal', R.ax, b0, b0 + 0.004, [
            [-half + CL, zE],
            [half - CL, zE],
            [0, zr - CL * tan],
          ]);
        }
        // king post and the two gable rafters as a frame
        const f0 = s > 0 ? t - T : t + CL,
          f1 = f0 + F;
        K.teil('Giebelpfosten', wd);
        if (R.ax === 'y') K.box(glasW ? 'trim' : 'holz', -F / 2, F / 2, f0, f1, zE, zr - 0.02, 'z');
        else K.box(glasW ? 'trim' : 'holz', f0, f1, -F / 2, F / 2, zE, zr - 0.02, 'z');
        K.holz('Wände', 'Giebelpfosten', [7, 7], half * tan, 1);
        K.teil('Giebelleiste', wd);
        if (!glasW && o.wand === 'deckel')
          for (let b = Math.ceil((-half + 0.03) / 0.15) * 0.15; b < half - 0.03; b += 0.15) {
            const zt = zE + (half - Math.abs(b) - 0.0225) * tan - 0.005;
            if (zt - zE < 0.03) continue;
            const o0 = s > 0 ? t : t - 0.014,
              o1 = o0 + 0.014;
            if (R.ax === 'y') K.box(fass, b - 0.0225, b + 0.0225, o0, o1, zE, zt, 'z', { cast: false });
            else K.box(fass, o0, o1, b - 0.0225, b + 0.0225, zE, zt, 'z', { cast: false });
          }
        if (!glasW) cladArea += half * half * tan;
      }
    } else {
      for (const s of [-1, 1]) {
        const t = s * hw,
          a0 = s > 0 ? t - CL : t,
          a1 = s > 0 ? t : t + CL,
          wd = s > 0 ? 'r' : 'l'; // echt-bauen werkplan
        if (glasW) {
          const m0 = s > 0 ? t - CL - F / 2 - 0.004 : t + CL + F / 2 - 0.004;
          K.teil('Giebelscheibe', wd);
          K.prism(
            'glas',
            'x',
            m0,
            m0 + 0.008,
            [[-hd + T, zE], [hd - T, zE], rueck ? [-hd + T, zE + (o.d - T) * tan] : [hd - T, zE + (o.d - T) * tan]],
            { glass: true }
          );
        } else {
          K.teil('Giebelschalung', wd);
          K.prism(gableM, 'x', a0, a1, [[-hd, zE], [hd, zE], rueck ? [-hd, zE + rise] : [hd, zE + rise]], {
            g: o.wand === 'deckel' ? 'z' : 'h',
          });
          const b0 = s > 0 ? a0 - 0.004 : a1;
          K.teil('Giebelinnenseite', wd);
          K.prism('schal', 'x', b0, b0 + 0.004, [
            [-hd + CL, zE],
            [hd - CL, zE],
            rueck ? [-hd + CL, zE + rise - 2 * CL * tan] : [hd - CL, zE + rise - 2 * CL * tan],
          ]);
        }
        K.teil('Giebelleiste', wd);
        if (!glasW && o.wand === 'deckel')
          for (let b = Math.ceil((-hd + 0.03) / 0.15) * 0.15; b < hd - 0.03; b += 0.15) {
            const zt = zE + (rueck ? hd - b - 0.0225 : b - 0.0225 + hd) * tan - 0.005;
            if (zt - zE < 0.03) continue;
            const o0 = s > 0 ? t : t - 0.014;
            K.box(fass, o0, o0 + 0.014, b - 0.0225, b + 0.0225, zE, zt, 'z', { cast: false });
          }
      }
    }
    // garten-aufbau: the gables' boards – and the side walls' wedges under a mono-pitch roof, of boards or of glass – belong to the
    // list too: the cladding's row was written before them
    K.phase(6);
    if (!glasW)
      K.fl('Wände', GBKAT.nameOf(GBKAT.WAENDE, o.wand), (sattel ? 2 * R.half * R.half * tan : o.d * rise) * 1.08);
    else if (!sattel) glassArea += (o.d - 2 * T) * (o.d - T) * tan;
    if (glassArea > 0) K.fl('Glas', glasW ? 'Verglasung der Wände (ESG 4 mm)' : 'Fensterglas', glassArea);
    // ---- step, or the porch ----
    if (ver > 0) {
      K.phase(7); // garten-aufbau: the porch's boards
      K.teil('Verandadiele');
      K.box('boden', -hw, hw, hd, hd + ver, zs + 0.1, zf, 'x');
      K.fl('Veranda', 'Terrassendielen 27 mm', o.w * ver);
      K.walk(-hw, hw, hd, hd + ver + 0.02, zf);
      const px = spread(-hw + 0.06, hw - 0.06, 2.4),
        zt = sattel ? zE : zE + (o.d + ver - 0.06) * tan;
      K.phase(3); // garten-aufbau: its posts and plate carry the roof – they stand with the walls' frame
      K.teil('Verandapfosten');
      for (const x of px) {
        K.box('holz', x - 0.045, x + 0.045, hd + ver - 0.105, hd + ver - 0.015, zf, zt - 0.12, 'z');
        K.col(x - 0.06, x + 0.06, hd + ver - 0.12, hd + ver, 0, zt);
      }
      K.holz('Veranda', 'Pfosten', [9, 9], zt - zf - 0.12, px.length);
      K.teil('Verandarähm');
      K.box('holz', -hw, hw, hd + ver - 0.105, hd + ver - 0.015, zt - 0.12, zt, 'x');
      K.holz('Veranda', 'Rähm', [9, 12], o.w, 1);
      // garten-aufbau: under a saddle roof the eaves run on over the porch – a purlin on each side, hung between the house wall and
      // the porch's plate, carries the rafters' feet there (they used to hang in the air)
      if (sattel) {
        K.teil('Fußpfette');
        for (const x of [-hw + 0.06, hw - 0.06])
          K.box('holz', x - 0.045, x + 0.045, hd - CL, hd + ver - 0.105, zt - 0.12, zt, 'y');
        K.holz('Veranda', 'Fußpfette', [9, 12], ver - 0.105 + CL, 2);
      }
      K.phase(7); // garten-aufbau: railings and the step
      // railings at both sides, the front stays open
      for (const s of [-1, 1]) {
        const x = s * (hw - 0.06);
        K.teil('Geländerholm', s > 0 ? 'r' : 'l');
        for (const z of [zf + 0.45, zf + 0.9])
          K.box('holz', x - 0.02, x + 0.02, hd, hd + ver - 0.1, z - 0.035, z + 0.035, 'y', { cast: false });
        K.teil('Geländerstab', s > 0 ? 'r' : 'l');
        for (const y of spread(hd + 0.12, hd + ver - 0.2, 0.13))
          K.box('holz', x - 0.012, x + 0.012, y - 0.02, y + 0.02, zf, zf + 0.45, 'z', { cast: false });
        K.col(x - 0.04, x + 0.04, hd, hd + ver, 0, zf + 0.95);
        K.holz('Veranda', 'Geländerholm', [4, 7], ver - 0.1, 2);
      }
      // one step up to the porch
      K.teil('Trittstufe');
      K.box('boden', -0.6, 0.6, hd + ver, hd + ver + 0.3, 0, zf / 2, 'x');
      K.walk(-0.6, 0.6, hd + ver, hd + ver + 0.3, zf / 2);
    } else {
      K.teil('Trittstufe');
      K.box('boden', door.a0 - 0.1, door.a1 + 0.1, hd, hd + 0.32, 0, zf / 2 + 0.01, 'x');
      K.walk(door.a0 - 0.1, door.a1 + 0.1, hd, hd + 0.32, zf / 2 + 0.01);
      K.holz('Boden', 'Trittstufe', [30, 4], (o.oeff ? r2(door.a1 - door.a0) : dW) + 0.2, 1); // garten-oeffnung: a door set by hand has its own width
    }
    if (!rueck) return { zf, zE, door, doors, RF, WALLS, OPS, R, ver, hv };
    // ---- garten-anbau (V20y): the room at a house – how it meets the wall ----
    if (an) {
      // (small parts: no price of their own – gbau/gb_liste.js reckons them with the surcharge for small parts)
      K.phase(3);
      K.fl(
        'Tragwerk',
        'Schwerlastanker M10 (Rückwand an die Hauswand)',
        Math.max(4, 2 * Math.ceil(o.w / 1.2)),
        'Stück'
      );
      K.phase(6);
      K.fl('Tragwerk', 'Fugendichtband und Deckleiste zur Hauswand', 2 * r2(hb), 'm');
    }
    return {
      zf,
      zE,
      door,
      doors,
      RF,
      WALLS,
      OPS,
      R,
      ver,
      hv,
      first: RF.top(an ? -hd : -hd - o.ueb),
      roofRect: [-hw - o.ueb - 0.03, hw + o.ueb + 0.03, an ? -hd : -hd - o.ueb - 0.03, hd + o.ueb + 0.03],
      anbau: {
        art: 'raum',
        an: o.an || '',
        // echt-bauen passung: how it meets the house ('pult' under the eaves, 'frei' before the overhang with a joint of fuge metres)
        form: o.an ? (an ? 'pult' : 'frei') : '',
        fuge: o.an && !an ? r2(o.fuge || 0) : 0,
        schmaler: !!(o.wn && o.wn > o.w + 0.05), // narrower than wished
        wand: r2(RF.top(-hd)), // the roof's skin at the wall
        auf: false,
        licht: r2(o.h), // the room's height at the low side (the front wall)
        neig: Math.round(o.neig * 10) / 10,
        flacher: !!o.flacher,
        tiefer: !!o.tiefer,
      },
    };
  }
  // garten-anbau (V20y): the height and pitch of a room built on to a house that fit at the wall it stands at. Under the eaves
  // (o.traufe: how high its roof's skin may reach there) the roof is laid flatter (5° at least), then the room built lower.
  // echt-bauen passung: where one could not stand under them it stands free before the overhang (form 'frei' – gbau/gb_passung_rein.js
  // chooses that where it is placed; here only for a plan that says nothing of it). It never rises through the house's roof.
  function raumFit(T0, o) {
    let U = null;
    // (a saddle roof that could not be built – nothing measured to go by: rather free than through the house's roof)
    if (o.form === 'giebel') return { form: 'frei' };
    if (o.an && o.traufe > 0 && o.form !== 'frei') {
      U = GBPASSREIN.unterDach(T0, o, o.traufe);
      if (!o.form && U.h < Math.min(1.95, o.h) - 0.02) return { form: 'frei' };
    }
    if (!U) return {};
    const neig = (Math.atan(U.tan) * 180) / Math.PI;
    return { h: U.h, neig, flacher: neig < o.neig - 0.05, tiefer: U.h < o.h - 0.005 };
  }
  // ---------------------------------------------------------- open structures ----------------------------------------------------------
  function offen(K, T0, o) {
    const hw = o.w / 2,
      hd = o.d / 2,
      tan = TAN(o.neig),
      ps = o.latten ? 0.09 : 0.12,
      zE = o.h;
    const px = spread(-hw + ps / 2, hw - ps / 2, o.latten ? 1.5 : 3.2),
      rows = [-hd + ps / 2, hd - ps / 2];
    const pult = o.dach === 'pult' || o.dach === 'flach',
      topOf = y => (pult ? zE + (y + hd) * tan : zE);
    K.phase(3, { beton: 1, Fundament: 1 }); // garten-aufbau: posts, beams and braces; their footings first
    for (const y of rows)
      for (const x of px) {
        K.teil('Fundament'); // echt-bauen werkplan (and the names below)
        K.box('beton', x - 0.14, x + 0.14, y - 0.14, y + 0.14, -0.05, 0.06, 'z');
        K.teil('Pfosten', y > 0 ? 'v' : 'h');
        K.box('holz', x - ps / 2, x + ps / 2, y - ps / 2, y + ps / 2, 0.06, topOf(y) - 0.14, 'z');
        K.col(x - ps / 2 - 0.02, x + ps / 2 + 0.02, y - ps / 2 - 0.02, y + ps / 2 + 0.02, 0, topOf(y));
      }
    K.fl('Fundament', 'Punktfundamente mit Pfostenschuh', px.length * 2, 'Stück');
    K.holz('Tragwerk', 'Pfosten', [ps * 100, ps * 100], topOf(hd) - 0.2, px.length * 2);
    // beams on the post rows, knee braces at every post
    for (const y of rows) {
      const zt = topOf(y);
      K.teil('Pfette', y > 0 ? 'v' : 'h');
      K.box('holz', -hw - 0.25, hw + 0.25, y - 0.04, y + 0.04, zt - 0.14, zt, 'x');
      K.teil('Kopfband', y > 0 ? 'v' : 'h');
      if (!o.latten)
        for (const x of px)
          for (const s of [-1, 1]) {
            if (x + s * 0.6 < -hw - 0.2 || x + s * 0.6 > hw + 0.2) continue;
            // garten-aufbau: a timber of 7 × 7 cm at 45°, cut plumb at the post and level under the beam (it was 5.3 cm thin, its
            // ends cut level in the air)
            K.prism('holz', 'y', y - 0.035, y + 0.035, [
              [x + s * ps * 0.5, zt - 0.14 - 0.55],
              [x + s * (ps * 0.5 + 0.55), zt - 0.14],
              [x + s * (ps * 0.5 + 0.55 - 0.07 * Math.SQRT2), zt - 0.14],
              [x + s * ps * 0.5, zt - 0.14 - 0.55 + 0.07 * Math.SQRT2],
            ]);
          }
    }
    K.holz('Tragwerk', 'Pfette', [8, 14], o.w + 0.5, 2);
    if (!o.latten) K.holz('Tragwerk', 'Kopfband', [7, 7], 0.55 * Math.SQRT2, px.length * 4 - 4); // garten-aufbau: its long edge
    let RF = null,
      R = null;
    if (o.dach === 'pergola') {
      K.phase(4); // garten-aufbau: the pergola's cross beams
      const xs = spread(-hw - 0.1, hw + 0.1, 0.48);
      K.teil('Auflageholz');
      for (const x of xs) K.box('holz', x - 0.025, x + 0.025, -hd - o.ueb, hd + o.ueb, zE, zE + 0.14, 'y');
      K.holz('Tragwerk', 'Auflageholz', [5, 14], o.d + 2 * o.ueb, xs.length);
    } else {
      const og = Math.min(o.ueb, 0.35);
      if (o.dach === 'sattel') {
        const ry = o.first === 'giebel';
        R = ry
          ? { kind: 'sattel', ax: 'y', a0: -hd - og, a1: hd + og, half: hw, zE, neig: o.neig, ov: o.ueb, deck: o.deck }
          : { kind: 'sattel', ax: 'x', a0: -hw - og, a1: hw + og, half: hd, zE, neig: o.neig, ov: o.ueb, deck: o.deck };
        // beams along y at both ends: the eaves plates of a roof with its gable in front, the tie beams of one with the eaves in front
        K.teil(ry ? 'Fußpfette' : 'Zange');
        for (const s of [-1, 1])
          K.box('holz', s * (hw - ps / 2) - 0.04, s * (hw - ps / 2) + 0.04, -hd, hd, zE - 0.14, zE, 'y');
        K.holz('Tragwerk', ry ? 'Fußpfette' : 'Zange', [8, 14], o.d, 2);
      } else
        R = {
          kind: 'pult',
          ax: 'x',
          a0: -hw - og,
          a1: hw + og,
          b0: -hd,
          b1: hd,
          zE,
          neig: o.neig,
          ov: o.ueb,
          deck: o.deck,
        };
      RF = roof(K, R, o);
    }
    if (o.latten) {
      K.phase(6, { holz: 7, Boden: 7 }); // garten-aufbau: slatted walls; the bearers on the ground come last
      // slatted walls at the back and both sides, the floor of slats on bearers
      const zt = zE - 0.16;
      for (let z = 0.16; z < zt; z += 0.14) {
        K.teil('Latte', 'h');
        K.box('fassH', -hw, hw, -hd, -hd + 0.02, z, z + 0.09, 'x', { cast: false });
        K.teil('Latte', 's');
        for (const s of [-1, 1])
          K.box('fassH', s * hw - (s > 0 ? 0.02 : 0), s * hw + (s > 0 ? 0 : 0.02), -hd, hd, z, z + 0.09, 'y', {
            cast: false,
          });
      }
      const nl = Math.floor((zt - 0.16) / 0.14) + 1;
      K.holz('Wände', 'Latten', [9, 2], o.w, nl);
      K.holz('Wände', 'Latten', [9, 2], o.d, nl * 2);
      K.col(-hw, hw, -hd - 0.02, -hd + 0.04, 0, zt);
      for (const s of [-1, 1]) K.col(s * hw - 0.03, s * hw + 0.03, -hd, hd, 0, zt);
      K.teil('Lagerholz');
      for (const y of spread(-hd + 0.12, hd - 0.12, 0.45))
        K.box('holz', -hw + 0.03, hw - 0.03, y - 0.04, y + 0.04, 0.02, 0.1, 'x');
      // garten-aufbau: the bearers under the stack are timber to saw too – they were missing in the list
      K.holz('Boden', 'Lagerholz', [8, 8], o.w - 0.06, spread(-hd + 0.12, hd - 0.12, 0.45).length);
    } else if (o.dach !== 'pergola' && !T0.eigen) {
      K.phase(7); // garten-aufbau: the gravel floor after the roof
      K.teil('Kiesboden');
      K.box('kies', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0, 0.035, 'x', { cast: false });
      K.fl('Boden', 'Kies 8/16, 5 cm', (o.w - 0.04) * (o.d - 0.04));
    }
    return { zf: o.latten ? 0.1 : 0.03, zE, doors: [], RF, R, ver: 0 };
  }
  // ------------------------------------------------- garten-anbau (V20x): lean-tos -------------------------------------------------
  // Falko, 10.12.2026: „bestehende Gebäude verändern … oder erweitern zu können, denn das passiert ja auch im echten Leben, dass man
  // Bestehendes verändert, vielleicht Anbauten macht. Anbauten finde ich sogar wichtiger als verschieben.“ A canopy (Vordach) or a
  // veranda against the wall of a building that stands – of today or planned. Its frame: x along that wall, y away from it (the wall's
  // line at −d/2, the open front at +d/2). Built as a carpenter would: a wall plate (Streichbalken) anchored to the wall carries the
  // rafters' heads, a plate on posts with knee braces their feet; the mono-pitch roof falls away from the wall, a zinc flashing closes
  // the joint, the gutter hangs at the front. o.traufe: the height the roof's skin may reach at the wall (under the eaves of the house
  // it leans on – gbau/gb_anbau.js measures it): the pitch is taken back to 5° at least, then the front plate is lowered. Without a
  // wall (o.an empty: it stands free) a second row of posts carries the high side.
  // Under low eaves (a bungalow's are at 1.8 m) nobody could stand under such a roof. Then – where the house's roof rises behind the
  // wall (o.aufz: its skin over the wall) – the lean-to is set on the roof instead, as terrace roofs on bungalows are: steel brackets
  // through the covering onto the rafters carry a plate up to 35 cm above the roof, over the wall that takes the load, and the lean-to's
  // roof starts there, above the eaves (which drain under it as before). echt-bauen passung: which of the two, or free before the
  // overhang with two rows of posts, o.form says ('pult' | 'auf' | 'frei' – gbau/gb_passung_rein.js).
  // The veranda has a deck of boards on joists and railings between the posts, the middle of the front open.
  function anbau(K, T0, o) {
    const hw = o.w / 2,
      hd = o.d / 2,
      ps = 0.12,
      an = !!o.an && o.form !== 'frei' && o.form !== 'giebel',
      deck = T0.anbau === 'veranda',
      zB = deck ? 0.16 : 0, // the floor: the deck's boards, or the ground
      y1 = hd - ps / 2, // the posts' row at the front
      span = o.d;
    // the pitch and the front plate's height that fit: under the eaves – or, where nobody could stand under that, on the roof
    const U = an && o.traufe > 0 ? GBPASSREIN.unterDach(T0, o, o.traufe) : { h: o.h - 0.14, tan: TAN(o.neig) };
    let F = { tan: U.tan, zE: U.h + 0.14 + zB },
      auf = 0; // how far behind the wall's line the plate stands on the roof
    if (an && o.aufz > 0 && (o.form ? o.form === 'auf' : U.h < Math.min(2, o.h - 0.14) - 0.04)) {
      const G = GBPASSREIN.aufDach(T0, o, o.aufz);
      if (G) {
        F = G;
        auf = GBPASSREIN.MASS.AUF;
      }
    }
    const tan = F.tan,
      zE = F.zE,
      neig = (Math.atan(tan) * 180) / Math.PI,
      topOf = y => zE + (hd - y) * tan,
      zW = topOf(-hd - auf),
      // an odd number of bays no wider than 3.2 m: the middle of the front is a bay, not a post (the way in, the door behind it)
      nb = Math.max(1, Math.ceil((o.w - ps) / 3.2)) | 1,
      px = Array.from({ length: nb + 1 }, (_, i) => -hw + ps / 2 + ((o.w - ps) * i) / nb),
      rows = an ? [y1] : [y1, -hd + ps / 2];
    K.phase(3, { beton: 1, Fundament: 1 }); // garten-aufbau: posts, plates and braces; their footings first
    for (const y of rows) {
      const zt = topOf(y);
      for (const x of px) {
        K.teil('Fundament'); // echt-bauen werkplan (and the names below)
        K.box('beton', x - 0.14, x + 0.14, y - 0.14, y + 0.14, -0.05, 0.06, 'z');
        K.teil('Pfosten', y > 0 ? 'v' : 'h');
        K.box('holz', x - ps / 2, x + ps / 2, y - ps / 2, y + ps / 2, 0.06, zt - 0.14, 'z');
        K.col(x - ps / 2 - 0.02, x + ps / 2 + 0.02, y - ps / 2 - 0.02, y + ps / 2 + 0.02, 0, zt);
      }
      K.teil('Pfette', y > 0 ? 'v' : 'h');
      K.box('holz', -hw - 0.2, hw + 0.2, y - 0.04, y + 0.04, zt - 0.14, zt, 'x');
      K.teil('Kopfband', y > 0 ? 'v' : 'h');
      for (const x of px)
        for (const sg of [-1, 1]) {
          if (x + sg * 0.6 < -hw - 0.15 || x + sg * 0.6 > hw + 0.15) continue;
          K.prism('holz', 'y', y - 0.035, y + 0.035, [
            [x + sg * ps * 0.5, zt - 0.14 - 0.55],
            [x + sg * (ps * 0.5 + 0.55), zt - 0.14],
            [x + sg * (ps * 0.5 + 0.55 - 0.07 * Math.SQRT2), zt - 0.14],
            [x + sg * ps * 0.5, zt - 0.14 - 0.55 + 0.07 * Math.SQRT2],
          ]);
        }
    }
    K.fl('Fundament', 'Punktfundamente mit Pfostenschuh', px.length * rows.length, 'Stück');
    K.holz('Tragwerk', 'Pfosten', [ps * 100, ps * 100], topOf(y1) - 0.2, px.length * rows.length);
    K.holz('Tragwerk', 'Pfette', [8, 14], o.w + 0.4, rows.length);
    K.holz('Tragwerk', 'Kopfband', [7, 7], 0.55 * Math.SQRT2, Math.max(0, px.length * 2 - 2) * rows.length);
    if (an && auf) {
      // on the roof: a plate 8 × 14 on steel brackets that go through the covering onto the house's rafters, one every 90 cm
      const yp = -hd - auf,
        zr = o.aufz, // the house's roof under the plate
        bx = spread(-hw + 0.2, hw - 0.2, 0.9);
      K.teil('Dachpfette');
      K.box('holz', -hw, hw, yp - 0.04, yp + 0.04, zW - 0.14, zW, 'x');
      K.holz('Tragwerk', 'Pfette auf dem Dach', [8, 14], o.w, 1);
      for (const x of bx) {
        K.teil('Sparrenhalter', bx.indexOf(x));
        K.box('zink', x - 0.03, x + 0.03, yp - 0.03, yp + 0.03, zr - 0.1, zW - 0.14, 'z');
        K.box('zink', x - 0.07, x + 0.07, yp - 0.06, yp + 0.06, zr - 0.1, zr + 0.012, 'x', { cast: false });
      }
      K.fl('Tragwerk', 'Dachsparrenhalter (Stahl, verzinkt) mit Abdichtung', bx.length, 'Stück');
    } else if (an) {
      // the wall plate: 6 × 16 cm flat against the wall, its top under the rafters; an anchor every 60 cm
      K.teil('Streichbalken');
      K.box('holz', -hw, hw, -hd, -hd + 0.06, zW - 0.16, zW, 'x');
      K.holz('Tragwerk', 'Streichbalken an der Wand', [6, 16], o.w, 1);
      const na = Math.max(2, Math.ceil(o.w / 0.6) + 1);
      K.teil('Anker');
      for (const x of spread(-hw + 0.15, hw - 0.15, 0.6))
        K.pipe('zink', 'y', [x, -hd + 0.062, zW - 0.08], 0.012, 0.014, { cap: true });
      K.fl('Tragwerk', 'Schwerlastanker M12 mit Scheibe', na, 'Stück');
    }
    const og = Math.min(o.ueb, 0.3),
      R = {
        kind: 'pult',
        ax: 'x',
        a0: -hw - og,
        a1: hw + og,
        b0: hd,
        b1: -hd - auf,
        dir: -1,
        zE,
        neig,
        ov: o.ueb,
        // at a wall the roof ends on its line; on the roof a hand's breadth behind the plate
        fwd: an ? (auf ? 0.1 : 0) - o.ueb : 0,
        wand: an && !auf,
        deck: o.deck,
      },
      RF = roof(K, R, o);
    if (deck) {
      // the deck: joists 6 × 12 across the boards (away from the wall) on footings, larch boards 27 mm along the wall, a fascia in front
      K.phase(7, { beton: 1, Fundament: 1 });
      const jx = spread(-hw + 0.05, hw - 0.05, 0.5),
        fy = spread(-hd + 0.2, hd - 0.2, 1.5);
      for (const x of jx) {
        K.teil('Deckbalken', jx.indexOf(x));
        K.box('holz', x - 0.03, x + 0.03, -hd + 0.02, hd - 0.03, zB - 0.147, zB - 0.027, 'y', { cast: false });
        K.teil('Unterlage', jx.indexOf(x));
        for (const y of fy)
          if (Math.abs(y - y1) > 0.3 || px.every(q => Math.abs(q - x) > 0.3))
            K.box('beton', x - 0.1, x + 0.1, y - 0.1, y + 0.1, -0.05, zB - 0.147, 'z', { cast: false });
      }
      K.holz('Boden', 'Lagerholz', [6, 12], o.d - 0.05, jx.length);
      K.fl('Fundament', 'Betonplatten 30 × 30 unter den Lagerhölzern', jx.length * fy.length, 'Stück');
      K.teil('Terrassendiele');
      K.box('boden', -hw, hw, -hd, hd, zB - 0.027, zB, 'x');
      K.teil('Blende');
      K.box('boden', -hw, hw, hd - 0.022, hd, 0.01, zB - 0.027, 'x', { cast: false });
      for (const sg of [-1, 1])
        K.box('boden', sg > 0 ? hw - 0.022 : -hw, sg > 0 ? hw : -hw + 0.022, -hd, hd - 0.022, 0.01, zB - 0.027, 'y', {
          cast: false,
        });
      K.fl('Boden', 'Terrassendielen Lärche 27 mm', o.w * o.d);
      K.walk(-hw, hw, -hd, hd, zB);
      // railings: a top and a bottom rail with balusters between the posts – the bay in the middle of the front stays open, and so
      // do the sides' ends at the wall when the veranda stands free
      if (o.gelaender) {
        const zh = zB + 0.92,
          zu = zB + 0.1,
          feld = (a0, a1, quer, c) => {
            // a0 … a1 along x (quer false, at y = c) or along y (quer true, at x = c)
            if (a1 - a0 < 0.25) return;
            K.teil('Geländerholm', quer ? (c > 0 ? 'r' : 'l') : 'v' + r2(a0));
            const B2 = (lo, hi, z0, z1, g) =>
              quer
                ? K.box('holz', c - lo, c + lo, a0, a1, z0, z1, g, { cast: false })
                : K.box('holz', a0, a1, c - lo, c + lo, z0, z1, g, { cast: false });
            B2(0.03, 0.03, zh - 0.045, zh, quer ? 'y' : 'x');
            B2(0.02, 0.02, zu, zu + 0.06, quer ? 'y' : 'x');
            K.teil('Geländerstab', quer ? (c > 0 ? 'r' : 'l') : 'v' + r2(a0));
            for (const t of spread(a0 + 0.1, a1 - 0.1, 0.12))
              if (quer)
                K.box('holz', c - 0.014, c + 0.014, t - 0.014, t + 0.014, zu + 0.06, zh - 0.045, 'z', { cast: false });
              else
                K.box('holz', t - 0.014, t + 0.014, c - 0.014, c + 0.014, zu + 0.06, zh - 0.045, 'z', { cast: false });
            if (quer) K.col(c - 0.04, c + 0.04, a0, a1, 0, zh);
            else K.col(a0, a1, c - 0.04, c + 0.04, 0, zh);
            K.holz('Geländer', 'Handlauf', [6, 4.5], a1 - a0, 1);
            K.holz('Geländer', 'Untergurt', [4, 6], a1 - a0, 1);
            K.holz('Geländer', 'Stab', [2.8, 2.8], zh - zu - 0.105, spread(a0 + 0.1, a1 - 0.1, 0.12).length);
          };
        // the front: every bay between two posts but the one nearest the middle (with two posts only: the left and right thirds)
        const bays = px.slice(0, -1).map((x, i) => [x + ps / 2, px[i + 1] - ps / 2]),
          mid = bays.reduce(
            (b, q, i) => (Math.abs((q[0] + q[1]) / 2) < Math.abs((bays[b][0] + bays[b][1]) / 2) ? i : b),
            0
          );
        bays.forEach((q, i) => {
          if (i !== mid) return feld(q[0], q[1], false, y1);
          const w = q[1] - q[0],
            c = (q[0] + q[1]) / 2,
            tor = Math.min(1.2, Math.max(0.9, w * 0.4));
          if (w - tor > 0.7) {
            // a wide bay: railings left and right of the way in, each ending at a short post
            for (const sg of [-1, 1]) {
              const xe = c + sg * (tor / 2 + 0.045);
              K.teil('Geländerpfosten', 'v');
              K.box('holz', xe - 0.045, xe + 0.045, y1 - 0.045, y1 + 0.045, zB, zh + 0.03, 'z');
              K.col(xe - 0.06, xe + 0.06, y1 - 0.06, y1 + 0.06, 0, zh + 0.03);
              feld(sg > 0 ? xe + 0.045 : q[0], sg > 0 ? q[1] : xe - 0.045, false, y1);
            }
            K.holz('Geländer', 'Pfosten am Zugang', [9, 9], zh + 0.03 - zB, 2);
          }
        });
        // the sides: from the front post to the wall (a short post there when it leans on a wall, the back post when it stands free)
        for (const sg of [-1, 1]) {
          const x = sg * (hw - ps / 2);
          if (an) {
            K.teil('Geländerpfosten', sg > 0 ? 'r' : 'l');
            K.box('holz', x - 0.045, x + 0.045, -hd + 0.01, -hd + 0.1, zB, zh + 0.03, 'z');
            K.holz('Geländer', 'Wandpfosten', [9, 9], zh + 0.03 - zB, 1);
          }
          feld(-hd + (an ? 0.1 : ps), y1 - ps / 2, true, x);
        }
      }
    }
    return {
      zf: zB,
      zE,
      doors: [],
      RF,
      R,
      ver: 0,
      bare: deck,
      first: RF.top(-hd - auf - (auf ? 0.1 : 0)),
      roofRect: [
        -hw - og - 0.03,
        hw + og + 0.03,
        an ? -hd - auf - (auf ? 0.13 : 0) : -hd - o.ueb - 0.03,
        hd + o.ueb + 0.03,
      ],
      anbau: {
        art: T0.anbau,
        an: o.an || '',
        form: o.an ? (auf ? 'auf' : an ? 'pult' : 'frei') : '', // echt-bauen passung
        fuge: o.an && !an ? r2(o.fuge || 0) : 0,
        schmaler: !!(o.wn && o.wn > o.w + 0.05),
        wand: r2(RF.top(-hd)), // the roof's skin at the wall
        auf: auf > 0, // set on the house's roof (above its eaves) instead of under them
        licht: r2(zE - 0.14 - zB), // headroom under the front plate
        neig: Math.round(neig * 10) / 10,
        flacher: neig < o.neig - 0.05,
        tiefer: zE < o.h + zB - 0.005,
      },
    };
  }
  // ------------------------------------------------------------ furnishing ------------------------------------------------------------
  // a slatted top (bench, table, shelf) on legs: x0..x1 × y0..y1, top at zt
  function slat(K, x0, x1, y0, y1, zt, o = {}) {
    const along = o.along || (x1 - x0 >= y1 - y0 ? 'x' : 'y'),
      wid = along === 'x' ? y1 - y0 : x1 - x0,
      n = Math.max(1, Math.round(wid / 0.1)),
      sw = wid / n - 0.012,
      m = o.m || 'moebel';
    K.teil(o.tb || 'Möbelleiste', o.tn); // echt-bauen werkplan (and the names below)
    for (let i = 0; i < n; i++) {
      const c = (along === 'x' ? y0 : x0) + (i + 0.5) * (wid / n);
      if (along === 'x') K.box(m, x0, x1, c - sw / 2, c + sw / 2, zt - 0.028, zt, 'x', { cast: false });
      else K.box(m, c - sw / 2, c + sw / 2, y0, y1, zt - 0.028, zt, 'y', { cast: false });
    }
    if (o.legs !== false) {
      const z0 = o.z0 || 0,
        l = 0.05;
      K.teil('Möbelgestell', o.tn);
      for (const [x, y] of [
        [x0 + 0.03, y0 + 0.03],
        [x1 - 0.03 - l, y0 + 0.03],
        [x0 + 0.03, y1 - 0.03 - l],
        [x1 - 0.03 - l, y1 - 0.03 - l],
      ])
        K.box(m, x, x + l, y, y + l, z0, zt - 0.028, 'z', { cast: false });
      if (along === 'x')
        for (const y of [y0 + 0.03, y1 - 0.03 - l])
          K.box(m, x0 + 0.03, x1 - 0.03, y, y + l, zt - 0.108, zt - 0.028, 'x', { cast: false }); // v25-praxis: 5 × 8 and 5 × 5 cm, as one can buy it
      else
        for (const x of [x0 + 0.03, x1 - 0.03 - l])
          K.box(m, x, x + l, y0 + 0.03, y1 - 0.03, zt - 0.108, zt - 0.028, 'y', { cast: false });
      // v25-sinn: the battens across under the slats, at both ends and in the middle of a long top – the inner boards hung in the air
      const [a0, a1, b0, b1] = along === 'x' ? [x0, x1, y0, y1] : [y0, y1, x0, x1],
        Q = [a0 + 0.03, a1 - 0.03 - l];
      if (a1 - a0 > 1.3) Q.push((a0 + a1 - l) / 2);
      if (n > 2)
        for (const a of Q)
          if (along === 'x')
            K.box(m, a, a + l, b0 + 0.03 + l, b1 - 0.03 - l, zt - 0.078, zt - 0.028, 'y', { cast: false });
          else K.box(m, b0 + 0.03 + l, b1 - 0.03 - l, a, a + l, zt - 0.078, zt - 0.028, 'x', { cast: false });
    }
  }
  // a plant in a terracotta pot: kind 'zitrus' | 'olive' | 'feige' | 'lorbeer' | 'tomate' | 'salat'
  function kuebel(K, x, y, z, kind, s = 1) {
    const big = kind !== 'tomate' && kind !== 'salat',
      pr = (big ? 0.21 : 0.12) * s,
      ph = (big ? 0.34 : 0.2) * s;
    K.pipe('ton', 'z', [x, y, z + ph / 2], ph, pr, { r2: pr * 0.78, cap: true });
    K.pipe('erde', 'z', [x, y, z + ph - 0.015], 0.02, pr * 0.92, { cap: true });
    const zt = z + ph;
    if (kind === 'zitrus' || kind === 'lorbeer' || kind === 'olive') {
      const th = (kind === 'olive' ? 0.75 : 0.62) * s,
        cr = (kind === 'olive' ? 0.36 : 0.32) * s,
        m = kind === 'olive' ? 'blattgrau' : 'blattdunkel';
      K.pipe('stamm', 'z', [x, y, zt + th / 2], th, 0.02 * s);
      K.ball(m, [x, y, zt + th + cr * 0.75], cr, kind === 'olive' ? 1.05 : 0.95);
      K.ball(m, [x + cr * 0.4, y + cr * 0.15, zt + th + cr * 0.5], cr * 0.6);
      K.ball(m, [x - cr * 0.35, y - cr * 0.3, zt + th + cr * 0.55], cr * 0.62);
      if (kind === 'zitrus')
        for (const [dx, dy, dz] of [
          [0.26, 0.1, 0.55],
          [-0.2, 0.24, 0.8],
          [0.05, -0.29, 0.62],
          [-0.27, -0.08, 0.45],
          [0.18, -0.2, 1.0],
        ])
          K.ball(
            dz > 0.7 ? 'zitrone' : 'orange',
            [x + dx * cr * 1.15, y + dy * cr * 1.15, zt + th + cr * dz],
            0.035 * s
          );
    } else if (kind === 'feige') {
      for (const [dx, dy, h, r] of [
        [0, 0, 0.75, 0.3],
        [0.2, 0.1, 0.5, 0.26],
        [-0.18, 0.12, 0.55, 0.24],
        [0.02, -0.2, 0.45, 0.25],
      ]) {
        K.pipe('stamm', 'z', [x + dx * 0.4 * s, y + dy * 0.4 * s, zt + (h * s) / 2], h * s, 0.014 * s);
        K.ball('blatt', [x + dx * s, y + dy * s, zt + h * s], r * s, 0.8);
      }
    } else if (kind === 'tomate') {
      K.pipe('stab', 'z', [x, y, zt + 0.7], 1.4, 0.008);
      for (const [h, r] of [
        [0.3, 0.2],
        [0.65, 0.19],
        [1.0, 0.16],
        [1.25, 0.11],
      ])
        K.ball('blatt', [x + ((h * 7) % 1) * 0.06 - 0.03, y, zt + h], r, 1.15);
      for (const [dx, dy, h] of [
        [0.13, 0.05, 0.35],
        [-0.1, 0.1, 0.5],
        [0.08, -0.12, 0.72],
        [-0.12, -0.05, 0.85],
      ])
        K.ball('tomate', [x + dx, y + dy, zt + h], 0.032);
    } else K.ball('blatthell', [x, y, zt + 0.04], pr * 1.05, 0.55);
  }
  // garten-innen (to the end mark): what is built into an arbour when the loose things come from gbau/gb_innen.js – the wall shelf on
  // brackets and the coat rail by the door (with a jacket), each on a stretch of wall without a window (the old furnishing hung the
  // shelf and the rail across the side windows). Returns the shelf's boards (where small things stand) and the built-in boxes.
  // A wall stretch: wall 'h' | 'v' | 'l' | 'r', a0..a1 along it (x for h/v, y for l/r), p..q the depth from the inner face.
  const wandRect = (hw, hd, wand, a0, a1, p, q) =>
    wand === 'h'
      ? [a0, a1, -hd + p, -hd + q]
      : wand === 'v'
        ? [a0, a1, hd - q, hd - p]
        : wand === 'l'
          ? [-hw + p, -hw + q, a0, a1]
          : [hw - q, hw - p, a0, a1];
  function wandBox(K, m, hw, hd, wand, a0, a1, p, q, z0, z1, g) {
    const r = wandRect(hw, hd, wand, a0, a1, p, q);
    K.box(m, ...r, z0, z1, g || (wand === 'h' || wand === 'v' ? 'x' : 'y'), { cast: false });
    return r;
  }
  // a free stretch of length len on one of the walls (in this order) between heights z0..z1 above the floor: { wand, a0, a1 } or null;
  // at: 'hinten' | 'vorn' – the end of a side wall it keeps to
  function wandFrei(B, o, walls, len, z0, z1, at) {
    const hw = o.w / 2 - T,
      hd = o.d / 2 - T;
    for (const w of walls) {
      const side = w === 'l' || w === 'r',
        r0 = (side ? -hd : -hw) + 0.06,
        r1 = (side ? hd : hw) - 0.06,
        ops = (B.OPS[w] || [])
          .filter(op => op.s - B.zf < z1 + 0.05 && op.h - B.zf > z0 - 0.05)
          .map(op => ({ a0: op.a0 - 0.12, a1: op.a1 + 0.12 }));
      if (w === 'v') ops.push({ a0: B.door.a0 - 0.15, a1: B.door.a1 + 0.15 });
      const free = gaps(r0, r1, ops).filter(([p, q]) => q - p >= len - 1e-6);
      if (!free.length) continue;
      const [p, q] = at === 'vorn' && side ? free[free.length - 1] : free[0];
      return at === 'vorn' && side ? { wand: w, a0: q - len, a1: q } : { wand: w, a0: p, a1: p + len };
    }
    return null;
  }
  // natur-budget: three pegs on the rail, a work jacket on the middle one – it hangs in folds, its sleeves down (it was a blue box and looked like the
  // back of a door) – and a straw hat beside it
  function jacke(K, hw, hd, G, zf) {
    const ma = (G.a0 + G.a1) / 2 - 0.02,
      quer = G.wand === 'h' || G.wand === 'v' ? 'y' : 'x', // away from the wall
      // a point: along the wall from the middle peg, from its inner face, above the floor
      pt = (a, p, z) => {
        const r = wandRect(hw, hd, G.wand, ma + a, ma + a, p, p);
        return [r[0], r[2], zf + z];
      };
    for (const a of [-0.24, 0, 0.24]) K.pipe('stahl', quer, pt(a, 0.05, 1.64), 0.06, 0.007, { cap: true });
    K.teil('Jacke', G.wand);
    const rund = (a, b, d) =>
      K.stab('stoff', pt(...a), pt(...b), [d, d], { rund: 9, cast: false, ph: 8, bt: 'Jacke', bg: String(G.wand) });
    // the body in soft folds, a little wider at the hem; it opens in the middle
    for (const [a, r, unten] of [
      [-0.108, 0.056, 0.972],
      [-0.038, 0.06, 0.955],
      [0.038, 0.06, 0.962],
      [0.108, 0.056, 0.95],
    ])
      K.pipe('stoff', 'z', pt(a, 0.022, (unten + 1.46) / 2), 1.46 - unten, r, {
        r2: r * 1.1,
        seg: 14,
        cap: true,
        cast: false,
      });
    for (let i = 0; i < 4; i++)
      K.pipe('stahl', quer, pt(0.012, 0.074, 1.05 + i * 0.11), 0.008, 0.007, { cap: true, cast: false });
    // shoulders, sleeves that bend at the elbow, the two halves of the collar
    for (const s of [-1, 1]) {
      rund([s * 0.02, 0.04, 1.51], [s * 0.165, 0.04, 1.44], 0.09);
      rund([s * 0.168, 0.042, 1.46], [s * 0.192, 0.05, 1.22], 0.082);
      rund([s * 0.192, 0.05, 1.235], [s * 0.176, 0.068, 0.99], 0.072);
      rund([s * 0.045, 0.045, 1.56], [s * 0.012, 0.082, 1.455], 0.036);
    }
    K.pipe('stoff', 'z', pt(0, 0.042, 1.525), 0.06, 0.04, { r2: 0.05, seg: 12, cap: true, cast: false });
    K.pipe('stroh', quer, pt(0.255, 0.035, 1.5), 0.012, 0.15, { seg: 18, cap: true, cast: false });
    K.pipe('stroh', quer, pt(0.255, 0.075, 1.5), 0.08, 0.08, { seg: 14, cap: true, cast: false });
  }
  function laubeFest(K, o, B) {
    const hw = o.w / 2 - T,
      hd = o.d / 2 - T,
      zf = B.zf,
      regal = [],
      fest = [];
    // the shelf: up to a metre long, two boards 22 cm deep at 1,25 and 1,60 m, a bracket under each end
    const sl = Math.min(1.0, (o.d - 2 * T) * 0.5),
      S = sl >= 0.5 && wandFrei(B, o, ['l', 'r', 'h'], sl, 1.05, 1.9, 'hinten');
    if (S) {
      // echt-bauen werkplan: into the corner, so that its end is screwed to the corner post (it hung between two posts in a small arbour)
      if (S.a0 + (S.wand === 'h' ? hw : hd) < 0.07) S.a0 -= 0.045;
      // over a bench at the back wall the boards go higher – a seated head reaches about 1,35 m
      const zs = S.wand === 'h' ? [1.45, 1.8] : [1.25, 1.6];
      for (const z of zs) {
        K.teil('Regalbrett', S.wand + zs.indexOf(z));
        const bx = wandBox(K, 'moebel', hw, hd, S.wand, S.a0, S.a1, 0, 0.22, zf + z, zf + z + 0.025);
        K.teil('Konsole', S.wand + zs.indexOf(z));
        for (const a of [S.a0 + 0.1, S.a1 - 0.1])
          wandBox(K, 'moebel', hw, hd, S.wand, a - 0.015, a + 0.015, 0, 0.03, zf + z - 0.16, zf + z, 'z');
        regal.push(bx.concat([z + 0.025, S.wand]));
      }
      fest.push(wandRect(hw, hd, S.wand, S.a0, S.a1, 0, 0.22).concat([zs[0] - 0.16, zs[0] + 0.025]));
    }
    // the coat rail by the door: 70 cm at 1,60 m with a jacket on it
    const G = wandFrei(B, o, ['r', 'l', 'v'], 0.7, 0.9, 1.75, 'vorn');
    if (G && !(S && S.wand === G.wand && G.a0 < S.a1 && G.a1 > S.a0)) {
      if (G.a0 + (G.wand === 'v' ? hw : hd) < 0.07) G.a0 -= 0.045; // echt-bauen werkplan: … to the corner post
      K.teil('Garderobe', G.wand);
      wandBox(K, 'moebel', hw, hd, G.wand, G.a0, G.a1, 0, 0.02, zf + 1.6, zf + 1.68);
      jacke(K, hw, hd, G, zf);
      fest.push(wandRect(hw, hd, G.wand, G.a0 + 0.12, G.a1 - 0.16, 0.02, 0.11).concat([0.95, 1.68]));
    }
    K.fl('Ausstattung', 'Wandregal auf Konsolen, Garderobenleiste', 1, 'Satz');
    return { regal, fest };
  }
  // the inner finish of a closed house (all of them, with gbau/gb_innen.js or without): the lock's strike plate on the latch side of the
  // door frame; inside every window a sill board and, where it opens, a handle; in a sauna the stove's guard rail of aspen slats (open
  // before the fire door), the fresh air in low beside the stove and the stale air out under the upper bench on the far side. (The door
  // leaves have their handles already – core/geo.js boardLeaf, glassLeaf.)
  function ausbau(K, o, B, extra) {
    if (!B.door || !B.WALLS) return;
    const hw = o.w / 2,
      hd = o.d / 2,
      zf = B.zf,
      dbl = B.doors.length > 1,
      W = B.WALLS;
    // strike plate, sills and handles come with the windows and the door; the sauna's guard and vents with its fitting out
    K.phase(6);
    if (!dbl) {
      // the leaf hangs at a0 and swings out; its latch meets the frame at a1
      const a = B.door.a1;
      K.teil('Schließblech', 'v0');
      K.box('stahl', a - 0.004, a + 0.002, hd - 0.075, hd - 0.035, zf + 0.97, zf + 1.13, 'z', { cast: false });
      K.box('stahl', a - 0.002, a + 0.006, hd - 0.062, hd - 0.048, zf + 1.04, zf + 1.07, 'z', { cast: false });
    }
    let n = 0,
      sill = 0;
    for (const k of ['v', 'h', 'l', 'r'])
      for (const op of B.OPS[k] || []) {
        if (op === B.door || W[k].top === undefined) continue;
        if (op.lw) continue; // echt-bauen werkplan: a further door or a passage has no window handle (it hung in the air there)
        const Wl = W[k],
          at = (a0, a1, p, q, z0, z1, m) => {
            const t0 = Wl.t - Wl.out * q,
              t1 = Wl.t - Wl.out * p,
              lo = Math.min(t0, t1),
              hi = Math.max(t0, t1);
            if (Wl.run === 'x') K.box(m, a0, a1, lo, hi, z0, z1, Wl.run, { cast: false });
            else K.box(m, lo, hi, a0, a1, z0, z1, Wl.run, { cast: false });
          };
        // the inner sill (painted like the window): from the window frame 6 cm into the room, 4 cm wider than the opening
        if (op.s > zf + 0.2 && o.innen !== 'sauna') {
          K.teil('Innenbrett', k + Math.round((op.a0 + op.a1) * 50));
          at(op.a0 - 0.04, op.a1 + 0.04, CL, T + 0.06, op.s - 0.02, op.s + 0.002, 'trim'); // natur-budget: over the rail, not in one plane with it
          sill += op.a1 - op.a0 + 0.08;
        }
        // the handle (an olive) on the inner face of the opening sash, mid-height
        if (!op.fix) {
          const zm = (op.s + op.h) / 2,
            a = op.a1 - 0.025; // (v25-sinn: on the sash's stile – it hung before the pane)
          K.teil('Griff', k + Math.round((op.a0 + op.a1) * 50));
          at(a - 0.012, a + 0.012, T - 0.005, T + 0.02, zm - 0.02, zm + 0.02, 'stahl');
          at(a - 0.008, a + 0.008, T + 0.014, T + 0.026, zm - 0.11, zm + 0.01, 'stahl');
        }
        n++;
      }
    K.phase(8);
    // (listed with the fittings: a few boards' offcuts, no price of their own)
    if (n && sill > 0 && o.innen !== 'leer')
      K.fl('Ausstattung', 'Fensterbänke innen (Brett 22 mm, gestrichen)', +sill.toFixed(2), 'm');
    if (extra && extra.stove) {
      const [sx, sy] = extra.stove,
        sd = sx > 0 ? 1 : -1,
        gx = sx - sd * 0.31,
        gy = sy - 0.35;
      // the guard rail: posts and two rails on the room's side of the stove and before it, open at the fire door
      K.teil('Ofengitter');
      for (const [x, y] of [
        [gx, gy],
        [gx, sy + 0.2],
        [sx + sd * 0.2, gy],
      ])
        K.box('liner', x - 0.02, x + 0.02, y - 0.02, y + 0.02, zf + 0.03, zf + 0.78, 'z', { cast: false });
      for (const z of [0.35, 0.72]) {
        K.box('liner', gx - 0.012, gx + 0.012, gy, sy + 0.2, zf + z, zf + z + 0.06, 'y', { cast: false });
        if (extra.kw) {
          // (planer: no fire door, so nothing stays open)
          const q = [gx, sx + sd * 0.2].sort((a, b) => a - b);
          K.box('liner', ...q, gy - 0.012, gy + 0.012, zf + z, zf + z + 0.06, 'x', { cast: false });
          continue;
        }
        K.box(
          'liner',
          Math.min(gx, sx - sd * 0.12),
          Math.max(gx, sx - sd * 0.12),
          gy - 0.012,
          gy + 0.012,
          zf + z,
          zf + z + 0.06,
          'x',
          { cast: false }
        );
        K.box(
          'liner',
          Math.min(sx + sd * 0.12, sx + sd * 0.2),
          Math.max(sx + sd * 0.12, sx + sd * 0.2),
          gy - 0.012,
          gy + 0.012,
          zf + z,
          zf + z + 0.06,
          'x',
          { cast: false }
        );
      }
      K.col(Math.min(gx, sx + sd * 0.3) - 0.02, Math.max(gx, sx + sd * 0.3) + 0.02, gy - 0.03, sy + 0.3, zf, zf + 0.8);
      // fresh air low in the front wall beside the stove, stale air out under the upper bench on the far side
      const ix = hw - T,
        vx = Math.max(-ix + 0.15, Math.min(ix - 0.15, sx - sd * 0.42));
      K.teil('Lüftungsgitter');
      K.box('stahl', vx - 0.12, vx + 0.12, hd - T - 0.016, hd - T - 0.008, zf + 0.06, zf + 0.18, 'x', { cast: false });
      K.box(
        'stahl',
        -sd * (ix - 0.35) - 0.12,
        -sd * (ix - 0.35) + 0.12,
        -hd + T + 0.008,
        -hd + T + 0.016,
        zf + 0.3,
        zf + 0.42,
        'x',
        { cast: false }
      );
      K.holz('Sauna', 'Ofenschutzgitter Espe', [4, 4], 0.75, 3);
      K.fl('Sauna', 'Zu- und Abluftgitter', 2, 'Stück');
    }
  }
  // garten-innen: the shed's rack along the back wall stays built in (three boards between uprights); tools, barrow, boxes are things
  function schuppenFest(K, o, B) {
    const hw = o.w / 2 - T,
      hd = o.d / 2 - T,
      zf = B.zf,
      d = Math.min(0.4, o.d * 0.28);
    K.teil('Regalwange');
    for (const x of [-hw + 0.02, 0, hw - 0.06])
      K.box('moebel', x, x + 0.04, -hd, -hd + d, zf, zf + 1.75, 'z', { cast: false });
    K.teil('Regalbrett');
    for (const z of [0.5, 1.05, 1.6])
      K.box('moebel', -hw + 0.02, hw - 0.02, -hd, -hd + d, zf + z, zf + z + 0.025, 'x', { cast: false });
    K.col(-hw, hw, -hd, -hd + d, zf, zf + 1.75);
    K.fl('Ausstattung', 'Regal an der Rückwand', 1, 'Stück');
    return {
      regal: [0.5, 1.05, 1.6].map(z => [-hw + 0.02, hw - 0.02, -hd, -hd + d, z + 0.025, 'h']),
      // the boards themselves (what stands on them only touches them) and the uprights
      fest: [0.5, 1.05, 1.6]
        .map(z => [-hw, hw, -hd, -hd + d, z, z + 0.025])
        .concat([-hw + 0.02, 0, hw - 0.06].map(x => [x, x + 0.04, -hd, -hd + d, 0, 1.75])),
    };
  }
  // garten-innen end
  const INNEN = {
    laube(K, o, B, X) {
      if (X) return laubeFest(K, o, B); // garten-innen: the loose things come from gbau/gb_innen.js
      const hw = o.w / 2 - T,
        hd = o.d / 2 - T,
        zf = B.zf;
      // a bench along the back wall, a table before it, two stools, a shelf with pots at the left wall
      const bl = Math.min(1.8, o.w - 2 * T - 0.5),
        bx0 = hw - 0.08 - bl;
      slat(K, bx0, bx0 + bl, -hd + 0.04, -hd + 0.46, zf + 0.45, { z0: zf });
      K.box('moebel', bx0, bx0 + bl, -hd + 0.01, -hd + 0.035, zf + 0.6, zf + 0.9, 'x', { cast: false });
      const tl = Math.min(1.2, bl - 0.2),
        tx = bx0 + bl / 2;
      if (o.d > 2.1) {
        slat(K, tx - tl / 2, tx + tl / 2, -hd + 0.6, -hd + 1.25, zf + 0.74, { z0: zf });
        K.col(tx - tl / 2, tx + tl / 2, -hd + 0.6, -hd + 1.25, zf, zf + 0.74);
        // an oil lantern and two cups
        K.pipe('zink', 'z', [tx, -hd + 0.92, zf + 0.78], 0.08, 0.05, { cap: true });
        K.pipe('lampe', 'z', [tx, -hd + 0.92, zf + 0.88], 0.13, 0.04, { cap: true });
        K.pipe('zink', 'z', [tx, -hd + 0.92, zf + 0.96], 0.03, 0.05, { r2: 0.02, cap: true });
        for (const dx of [-0.3, 0.27])
          K.pipe('tasse', 'z', [tx + dx, -hd + 0.82, zf + 0.785], 0.09, 0.04, { cap: true });
        if (o.d > 2.5)
          for (const dx of [-0.3, 0.3])
            slat(K, tx + dx - 0.19, tx + dx + 0.19, -hd + 1.4, -hd + 1.78, zf + 0.45, { z0: zf });
      }
      K.col(bx0, bx0 + bl, -hd, -hd + 0.46, zf, zf + 0.9);
      // shelf at the −x wall: two boards on brackets with pots and a box
      for (const z of [1.25, 1.6]) {
        K.box('moebel', -hw, -hw + 0.22, -hd + 0.25, -hd + 1.25, zf + z, zf + z + 0.025, 'y', { cast: false });
        for (const y of [-hd + 0.35, -hd + 1.15])
          K.box('moebel', -hw, -hw + 0.03, y - 0.015, y + 0.015, zf + z - 0.16, zf + z, 'z', { cast: false });
      }
      kuebel(K, -hw + 0.11, -hd + 0.45, zf + 1.275, 'salat', 0.55);
      kuebel(K, -hw + 0.11, -hd + 0.75, zf + 1.275, 'salat', 0.5);
      K.box('kiste', -hw + 0.02, -hw + 0.2, -hd + 0.9, -hd + 1.2, zf + 1.275, zf + 1.42, 'y', { cast: false });
      K.box('kiste', -hw + 0.02, -hw + 0.2, -hd + 0.3, -hd + 0.62, zf + 1.625, zf + 1.78, 'y', { cast: false });
      // a rag rug, coat hooks with a jacket beside the door
      if (o.d > 2.1)
        K.box('teppich', tx - 0.75, tx + 0.75, -hd + 0.5, -hd + 1.45 + (o.d > 2.5 ? 0.45 : 0), zf, zf + 0.008, 'x', {
          cast: false,
        });
      const G = wandFrei(B, o, ['r', 'l', 'v'], 0.7, 0.9, 1.75, 'vorn'); // natur-budget: not across a window
      if (G) {
        wandBox(K, 'moebel', hw, hd, G.wand, G.a0, G.a1, 0, 0.02, zf + 1.6, zf + 1.68);
        jacke(K, hw, hd, G, zf);
      }
      K.fl('Ausstattung', 'Sitzbank, Tisch, Hocker, Wandregal', 1, 'Satz');
    },
    schuppen(K, o, B, X) {
      if (X) return schuppenFest(K, o, B); // garten-innen: the loose things come from gbau/gb_innen.js
      const hw = o.w / 2 - T,
        hd = o.d / 2 - T,
        zf = B.zf;
      // a rack along the back wall: three boards between uprights, pots, boxes, a watering can
      const d = Math.min(0.4, o.d * 0.28);
      for (const x of [-hw + 0.02, 0, hw - 0.06])
        K.box('moebel', x, x + 0.04, -hd, -hd + d, zf, zf + 1.75, 'z', { cast: false });
      for (const z of [0.5, 1.05, 1.6])
        K.box('moebel', -hw + 0.02, hw - 0.02, -hd, -hd + d, zf + z, zf + z + 0.025, 'x', { cast: false });
      K.col(-hw, hw, -hd, -hd + d, zf, zf + 1.75);
      const sx = spread(-hw + 0.25, hw - 0.25, 0.42);
      sx.forEach((x, i) => {
        if (i % 3 === 0)
          K.box('kiste', x - 0.15, x + 0.15, -hd + 0.05, -hd + d - 0.05, zf + 0.525, zf + 0.72, 'x', { cast: false });
        else K.pipe('ton', 'z', [x, -hd + d / 2, zf + 0.6], 0.15, 0.085, { r2: 0.06, cap: true });
        if (i % 2 === 0) K.pipe('zink', 'z', [x, -hd + d / 2, zf + 1.2], 0.25, 0.1, { cap: true });
        else
          K.box('kiste', x - 0.14, x + 0.14, -hd + 0.06, -hd + d - 0.06, zf + 1.075, zf + 1.22, 'x', { cast: false });
      });
      // spade, rake and hoe leaning in the −x corner, a broom
      const tools = [
        ['spaten', 0.12],
        ['rechen', 0.3],
        ['hacke', 0.48],
      ];
      for (const [k, dy] of tools) {
        const x = -hw + 0.07,
          y = hd - 0.25 - dy;
        K.pipe('stiel', 'z', [x, y, zf + 0.78], 1.35, 0.016);
        if (k === 'spaten')
          K.box('zink', x - 0.01, x + 0.01, y - 0.09, y + 0.09, zf + 0.02, zf + 0.3, 'z', { cast: false });
        else if (k === 'rechen')
          K.box('zink', x - 0.02, x + 0.02, y - 0.2, y + 0.2, zf + 1.42, zf + 1.47, 'y', { cast: false });
        else K.box('zink', x - 0.015, x + 0.1, y - 0.06, y + 0.06, zf + 1.42, zf + 1.45, 'x', { cast: false });
      }
      // a wheelbarrow at the +x side: tray, wheel, handles
      if (o.w >= 2.2 && o.d >= 1.4) {
        // (natur-budget: 1,42 m long, shorter in a shallow shed – its handles stuck out through the back wall)
        const k = Math.min(0.86, (2 * hd - 0.08) / 1.66),
          x = hw - 0.42,
          y = hd - 0.04 - 0.71 * k;
        K.prism('zink', 'x', x - 0.28, x + 0.28, [
          [y - 0.38 * k, zf + 0.34],
          [y + 0.38 * k, zf + 0.3],
          [y + 0.5 * k, zf + 0.58],
          [y - 0.5 * k, zf + 0.58],
        ]);
        K.pipe('reifen', 'x', [x, y + 0.71 * k - 0.19, zf + 0.19], 0.09, 0.19, { cap: true });
        for (const s of [-1, 1])
          K.prism('stiel', 'x', x + s * 0.24 - 0.015, x + s * 0.24 + 0.015, [
            [y + 0.5 * k, zf + 0.22],
            [y + 0.5 * k, zf + 0.26],
            [y - 0.95 * k, zf + 0.6],
            [y - 0.95 * k, zf + 0.56],
          ]);
        for (const s of [-1, 1])
          K.box(
            'stiel',
            x + s * 0.2 - 0.015,
            x + s * 0.2 + 0.015,
            y - 0.4 * k,
            y - 0.4 * k + 0.03,
            zf,
            zf + 0.36,
            'z',
            {
              cast: false,
            }
          );
        K.col(x - 0.3, x + 0.3, y - 0.95 * k, y + 0.7 * k, zf, zf + 0.6);
      }
      K.fl('Ausstattung', 'Regal, Gartengeräte, Schubkarre', 1, 'Satz');
    },
    sauna(K, o, B, X) {
      const hw = o.w / 2 - T,
        hd = o.d / 2 - T,
        zf = B.zf,
        zc = zf + o.h - 0.03;
      // lining of aspen boards on all walls and a flat ceiling – the hot room is closed and smooth
      K.teil('Verkleidung', 'v');
      for (const [p, q, z0, z1] of cut(-hw, hw, zf, zc, [B.door]))
        K.box('liner', p, q, hd - 0.012, hd, z0, z1, 'x', { cast: false });
      K.teil('Verkleidung', 'h');
      K.box('liner', -hw, hw, -hd, -hd + 0.012, zf, zc, 'x', { cast: false });
      K.teil('Verkleidung', 'l');
      for (const [p, q, z0, z1] of cut(-hd, hd, zf, zc, B.OPS.l))
        K.box('liner', -hw, -hw + 0.012, p, q, z0, z1, 'y', { cast: false });
      K.teil('Verkleidung', 'r');
      for (const [p, q, z0, z1] of cut(-hd, hd, zf, zc, B.OPS.r))
        K.box('liner', hw - 0.012, hw, p, q, z0, z1, 'y', { cast: false });
      K.teil('Decke');
      K.box('liner', -hw, hw, -hd, hd, zc, zc + 0.02, 'x', { cast: false, decke: true }); // garten-innen: decke – left out when furnishing from above
      K.fl(
        'Sauna',
        'Innenverkleidung Espe/Fichte 15 mm, mit Dämmung 50 mm und Alu-Dampfsperre',
        2 * (o.w + o.d - 4 * T) * o.h + (o.w - 2 * T) * (o.d - 2 * T)
      );
      // two benches along the back wall: the upper one deep enough to lie on, the lower one a step and a seat; a backrest, a head rest
      const u0 = -hd + 0.012,
        ud = Math.min(0.62, o.d * 0.3),
        ld = Math.min(0.5, o.d * 0.24);
      // garten-innen: where the lower bench would reach the stove (small saunas) it stops before the stove's guard rail
      const sx0 = B.door.a0 + B.door.a1 > 0 ? -hw + 0.36 : hw - 0.36,
        kurz = u0 + ud + ld > hd - 0.4 - 0.37,
        lx0 = kurz && sx0 < 0 ? sx0 + 0.39 : -hw + 0.012,
        lx1 = kurz && sx0 > 0 ? sx0 - 0.39 : hw - 0.012;
      slat(K, -hw + 0.012, hw - 0.012, u0, u0 + ud, zf + 0.95, {
        m: 'liner',
        along: 'x',
        legs: false,
        tb: 'Bankleiste',
        tn: 'oben',
      });
      // garten-innen: lx0, lx1
      slat(K, lx0, lx1, u0 + ud - 0.02, u0 + ud + ld, zf + 0.5, {
        m: 'liner',
        along: 'x',
        legs: false,
        tb: 'Bankleiste',
        tn: 'unten',
      });
      for (const x of spread(-hw + 0.08, hw - 0.08, 0.9)) {
        K.teil('Bankbock', 'oben');
        K.box('liner', x - 0.025, x + 0.025, u0, u0 + ud, zf + 0.82, zf + 0.922, 'y', { cast: false });
        K.box('liner', x - 0.025, x + 0.025, u0 + ud - 0.06, u0 + ud - 0.01, zf, zf + 0.82, 'z', { cast: false });
        if (x < lx0 || x > lx1) continue; // garten-innen: no support where the lower bench stops
        K.teil('Bankbock', 'unten');
        K.box('liner', x - 0.025, x + 0.025, u0 + ud, u0 + ud + ld, zf + 0.37, zf + 0.472, 'y', { cast: false });
        K.box('liner', x - 0.025, x + 0.025, u0 + ud + ld - 0.06, u0 + ud + ld - 0.01, zf, zf + 0.37, 'z', {
          cast: false,
        });
      }
      K.teil('Rückenlehne');
      for (const z of [1.22, 1.4])
        K.box('liner', -hw + 0.012, hw - 0.012, u0, u0 + 0.02, zf + z, zf + z + 0.09, 'x', { cast: false });
      K.teil('Kopfkeil');
      K.prism('liner', 'x', hw - 0.5, hw - 0.1, [
        [u0 + 0.03, zf + 0.95],
        [u0 + 0.5, zf + 0.95],
        [u0 + 0.5, zf + 0.97],
        [u0 + 0.03, zf + 1.07],
      ]);
      K.col(-hw, hw, -hd, u0 + ud, zf, zf + 0.95);
      K.col(lx0 - 0.012, lx1 + 0.012, u0 + ud, u0 + ud + ld, zf, zf + 0.5); // garten-innen: lx0, lx1
      K.holz('Sauna', 'Bankleisten Espe', [9, 2.8], o.w - 2 * T, Math.round(ud / 0.1) + Math.round((ld + 0.02) / 0.1));
      // the wood stove beside the door (opposite the hinge side of the room), on a stone slab, a shield of stone boards behind it
      const sx = B.door.a0 + B.door.a1 > 0 ? -hw + 0.36 : hw - 0.36,
        sy = hd - 0.4,
        sd = sx > 0 ? 1 : -1,
        baenke = { u0, ud, ld, zo: 0.95, zu: 0.5, xu0: lx0, xu1: lx1, kopf: [hw - 0.5, hw - 0.1] },
        kuebel = () => {
          // garten-innen: the bucket with its ladle is a loose thing when gbau/gb_innen.js furnishes
          K.teil('');
          if (!X)
            K.pipe('liner', 'z', [-sd * (hw - 0.3), u0 + ud + ld * 0.5, zf + 0.6], 0.2, 0.11, { r2: 0.095, cap: true });
          if (!X) K.pipe('stiel', 'y', [-sd * (hw - 0.3), u0 + ud + ld * 0.5 + 0.12, zf + 0.72], 0.34, 0.01);
        };
      // planer: one that runs on current – no flue, no shields, no embers
      if (GBSAUNA.ist(o)) {
        const kw = GBSAUNA.bau(K, o, B, { hw, hd, zf, sx, sy, sd });
        kuebel();
        return { stove: [sx, sy], kw, flue: null, baenke, zc: zc - zf };
      }
      // garten-innen: the floor plate reaches 50 cm before the fire door and 30 cm to its sides (Feuerungsverordnung § 4 Abs. 8)
      K.teil('Ofenplatte');
      K.box('platte', Math.max(-hw, sx - 0.42), Math.min(hw, sx + 0.42), sy - 0.75, hd - 0.012, zf, zf + 0.03, 'x', {
        cast: false,
      });
      K.teil('Hitzeschutz');
      K.box('platte', sx + sd * 0.33, sx + sd * 0.345, sy - 0.4, hd - 0.012, zf + 0.03, zf + 1.3, 'y', { cast: false });
      K.box('platte', sx - 0.34, sx + 0.34, hd - 0.03, hd - 0.014, zf + 0.03, zf + 1.3, 'x', { cast: false });
      K.teil('Ofen');
      for (const [dx, dy] of [
        [-0.17, -0.2],
        [0.17, -0.2],
        [-0.17, 0.2],
        [0.17, 0.2],
      ])
        K.box('ofen', sx + dx - 0.02, sx + dx + 0.02, sy + dy - 0.02, sy + dy + 0.02, zf + 0.03, zf + 0.13, 'z', {
          cast: false,
        });
      K.box('ofen', sx - 0.21, sx + 0.21, sy - 0.25, sy + 0.25, zf + 0.13, zf + 0.68, 'z');
      K.box('glut', sx - 0.11, sx + 0.11, sy - 0.258, sy - 0.25, zf + 0.22, zf + 0.42, 'z', { cast: false });
      K.box('ofen', sx - 0.24, sx + 0.24, sy - 0.28, sy + 0.28, zf + 0.68, zf + 0.82, 'z', { cast: false });
      // the stones in the basket on top
      K.teil('Ofenstein');
      for (let i = 0; i < 22; i++) {
        const a = i * 2.399,
          r = 0.05 + ((i * 37) % 11) * 0.011;
        K.ball(
          'ofenstein',
          [sx + Math.cos(a) * r * 1.4, sy + Math.sin(a) * r * 1.9, zf + 0.84 + ((i * 13) % 5) * 0.012],
          0.045 + ((i * 7) % 4) * 0.008,
          0.8
        );
      }
      // the flue: straight up through ceiling and roof, 0.6 m above it, with a rain cap; a bucket with a ladle on the lower bench
      const fy = sy + 0.14,
        zr = B.RF ? B.RF.top(B.R.ax === 'x' ? fy : sx) : zc + 0.3,
        // v25-sinn: 40 cm over the ridge or the high edge, else the wind presses the smoke down again
        zo = Math.max(
          zr + 0.6,
          !B.RF ? 0 : B.R.kind === 'sattel' ? B.RF.top(0) + 0.43 : B.RF.top(hd + (B.ver || 0) + 0.2) + 0.41
        );
      K.teil('Ofenrohr');
      K.pipe('ofen', 'z', [sx, fy, (zf + 0.82 + zo) / 2], zo - zf - 0.82, 0.06);
      K.teil('Dachdurchführung');
      K.pipe('zink', 'z', [sx, fy, zr + 0.03], 0.06, 0.12, { cap: true });
      // v25-sinn: the hot pipe keeps a hand's breadth from the ceiling's boards – a sheet of steel closes the gap
      K.box('zink', sx - 0.18, sx + 0.18, fy - 0.18, Math.min(hd, fy + 0.18), zc - 0.006, zc, 'x', {
        cast: false,
        decke: true,
      });
      K.teil('Regenhaube');
      K.pipe('ofen', 'z', [sx, fy, zo + 0.06], 0.03, 0.11, { r2: 0.04, cap: true });
      // (v25-sinn: the three straps the cap sits on – it hung above the pipe)
      for (let i = 0; i < 3; i++) {
        const x = sx + Math.cos(i * 2.094) * 0.056,
          y = fy + Math.sin(i * 2.094) * 0.056;
        K.pipe('ofen', 'z', [x, y, zo + 0.005], 0.09, 0.008, { seg: 5, cast: false });
      }
      K.col(sx - 0.26, sx + 0.26, sy - 0.3, sy + 0.3, zf, zf + 0.85);
      kuebel();
      K.fl('Sauna', 'Holz-Saunaofen mit Steinen (etwa 10–16 kW)', 1, 'Stück');
      K.fl('Sauna', 'Ofenrohr doppelwandig mit Dachdurchführung und Regenhaube', r2(zo - zf - 0.82), 'm');
      K.fl('Sauna', 'Hitzeschutzplatten und Bodenplatte am Ofen', 1, 'Satz');
      // garten-innen: the benches (upper from u0, ud deep; lower ld deep in front of it) and the ceiling for gbau/gb_innen.js
      return {
        stove: [sx, sy],
        flue: [sx, fy, zo],
        baenke,
        zc: zc - zf,
      };
    },
    gewaechshaus(K, o, B, X) {
      const hw = o.w / 2 - T,
        hd = o.d / 2 - T,
        zf = B.zf,
        bw = Math.min(0.75, (o.w - 2 * T - 0.6) / 2);
      // two soil beds along the long walls with board edging, the path between them; tomatoes left, lettuce and herbs right
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? hw - bw : -hw,
          x1 = x0 + bw;
        K.teil('Beeterde', s > 0 ? 'r' : 'l');
        K.box('erde', x0 + 0.025, x1 - 0.025, -hd + 0.025, hd - 0.35, zf, zf + 0.2, 'y', { cast: false });
        K.teil('Beetkante', s > 0 ? 'r' : 'l');
        K.box('moebel', s > 0 ? x0 : x1 - 0.025, s > 0 ? x0 + 0.025 : x1, -hd, hd - 0.33, zf, zf + 0.23, 'y', {
          cast: false,
        });
        K.box('moebel', x0, x1, hd - 0.355, hd - 0.33, zf, zf + 0.23, 'x', { cast: false });
        K.col(x0, x1, -hd, hd - 0.33, zf, zf + 0.25);
        const ys = spread(-hd + 0.3, hd - 0.65, 0.55);
        K.teil('Pflanze', s > 0 ? 'r' : 'l');
        ys.forEach((y, i) => {
          if (s < 0) kuebelFree(K, (x0 + x1) / 2, y, zf + 0.2, 'tomate');
          else if (i % 2)
            for (const dx of [-0.2, 0, 0.2])
              K.pflanze(
                'salat',
                [(x0 + x1) / 2 + dx, y, zf + 0.2],
                wuchs('salat', i * 10 + Math.round(dx * 5)) || 0.5,
                i * 10 + dx * 50 + 7
              );
          // natur-stauden: sizes
          else
            for (const dx of [-0.18, 0.12])
              K.pflanze('erdbeere', [(x0 + x1) / 2 + dx, y, zf + 0.2], 1, i * 10 + dx * 50 + 3);
        });
      }
      // a watering can at the back of the path
      K.teil('');
      // garten-innen: the watering can is a thing when gbau/gb_innen.js furnishes; the beds are built in
      if (X) {
        K.fl('Ausstattung', 'Beeteinfassung, Tomatenstäbe', 1, 'Satz');
        return {
          fest: [-1, 1].map(s =>
            s > 0 ? [hw - bw, hw, -hd, hd - 0.33, 0, 0.25] : [-hw, -hw + bw, -hd, hd - 0.33, 0, 0.25]
          ),
        };
      }
      K.pipe('zink', 'z', [0, -hd + 0.3, zf + 0.15], 0.28, 0.11, { cap: true });
      K.pipe('zink', 'y', [0, -hd + 0.52, zf + 0.22], 0.3, 0.015);
      K.fl('Ausstattung', 'Beeteinfassung, Tomatenstäbe, Gießkanne', 1, 'Satz');
    },
    orangerie(K, o, B, X) {
      // garten-innen: tub plants, the plant table and the bench are things when gbau/gb_innen.js furnishes – the stone floor is all
      if (X) return { fest: [] };
      const hw = o.w / 2 - T,
        hd = o.d / 2 - T,
        zf = B.zf;
      // tub plants along the back and the sides: citrus, olive, fig, bay; a plant table with small pots; a bench to sit among them
      const xs = spread(-hw + 0.45, hw - 0.45, 0.95),
        kinds = ['zitrus', 'olive', 'zitrus', 'feige', 'lorbeer', 'zitrus', 'olive'];
      xs.forEach((x, i) => {
        kuebel(K, x, -hd + 0.42, zf, kinds[i % kinds.length], 1 + ((i * 3) % 4) * 0.08);
        K.col(x - 0.24, x + 0.24, -hd + 0.18, -hd + 0.66, zf, zf + 1.4);
      });
      if (o.d > 2.6) {
        kuebel(K, -hw + 0.42, 0.25, zf, 'feige', 1.15);
        K.col(-hw + 0.18, -hw + 0.66, 0.01, 0.49, zf, zf + 1.4);
        slat(K, hw - 0.55, hw - 0.08, -0.35, 0.95, zf + 0.8, { z0: zf, along: 'y' });
        for (const [dy, k] of [
          [-0.15, 'salat'],
          [0.2, 'salat'],
          [0.55, 'salat'],
          [0.8, 'salat'],
        ])
          kuebel(K, hw - 0.3, dy, zf + 0.8, k, 0.6 + (dy > 0.3 ? 0.15 : 0));
        K.col(hw - 0.55, hw, -0.35, 0.95, zf, zf + 0.85);
      }
      // a garden bench by the door side wall
      const bx = Math.min(-0.2, -hw + 1.9);
      if (o.w > 3.4) {
        slat(K, bx - 0.7, bx + 0.7, hd - 0.55, hd - 0.1, zf + 0.44, { z0: zf, along: 'x' });
        K.col(bx - 0.7, bx + 0.7, hd - 0.55, hd - 0.1, zf, zf + 0.5);
      }
      K.fl('Ausstattung', 'Pflanztisch, Gartenbank', 1, 'Satz');
      K.fl('Ausstattung', 'Kübelpflanzen (Zitrus, Olive, Feige, Lorbeer)', xs.length + (o.d > 2.6 ? 1 : 0), 'Stück');
    },
    sitz(K, o, B) {
      const zf = B.zf,
        tl = Math.min(1.6, o.w - 1.4),
        tw = 0.8;
      if (tl < 0.9 || o.d < 2.1) {
        slat(K, -Math.min(0.8, o.w / 2 - 0.4), Math.min(0.8, o.w / 2 - 0.4), -0.22, 0.22, zf + 0.45, {
          z0: zf,
          tn: 'Bank',
        });
        K.col(-0.8, 0.8, -0.22, 0.22, zf, zf + 0.5);
        return;
      }
      slat(K, -tl / 2, tl / 2, -tw / 2, tw / 2, zf + 0.74, { z0: zf, tn: 'Tisch' });
      K.col(-tl / 2, tl / 2, -tw / 2, tw / 2, zf, zf + 0.74);
      for (const s of [-1, 1]) {
        const y0 = s > 0 ? tw / 2 + 0.12 : -tw / 2 - 0.5;
        slat(K, -tl / 2, tl / 2, y0, y0 + 0.38, zf + 0.45, { z0: zf, tn: s > 0 ? 'Bank vorn' : 'Bank hinten' });
        K.col(-tl / 2, tl / 2, y0, y0 + 0.38, zf, zf + 0.45);
      }
      K.teil('Topf');
      K.pipe('ton', 'z', [0, 0, zf + 0.81], 0.14, 0.09, { r2: 0.07, cap: true });
      K.pflanze('lavendel', [0, 0, zf + 0.87], 0.75, 11); // garten-pflanzen: lavender in the pot
      K.fl('Ausstattung', 'Tisch und zwei Bänke', 1, 'Satz');
    },
    holz(K, o, B) {
      // split logs, 33 cm long, stacked two rows deep between the posts – seen from the front as their cut ends
      const hw = o.w / 2 - 0.12,
        hd = o.d / 2,
        z0 = 0.1,
        zt = Math.min(o.h - 0.35, 1.7),
        rows = Math.max(1, Math.min(3, Math.floor((o.d - 0.1) / 0.36))),
        yF = -hd + 0.04 + rows * 0.34;
      K.teil('Brennholz');
      K.box('scheit', -hw, hw, -hd + 0.04, yF - 0.02, z0, zt, 'y');
      let n = 0;
      for (let z = z0 + 0.07, r = 0; z < zt - 0.03; z += 0.115, r++)
        for (let x = -hw + 0.07 + (r % 2) * 0.062; x < hw - 0.05; x += 0.125) {
          const j = ((n * 7919) % 13) / 13;
          K.pipe(
            'scheitend',
            'y',
            [x + (j - 0.5) * 0.02, yF - 0.02 + j * 0.03, z + (j - 0.5) * 0.014],
            0.06,
            0.052 + j * 0.012,
            { seg: 6, cap: true, rot: j * 3 }
          );
          n++;
        }
      K.col(-hw, hw, -hd, yF + 0.02, 0, zt);
      K.fl('Ausstattung', 'Brennholz, gestapelt (Raummeter)', r2(2 * hw * (zt - z0) * rows * 0.33), 'rm');
    },
  };
  // a plant standing in a bed (no pot) – garten-pflanzen (V20s): the picture of its species (a tomato on its stake, a lettuce …) instead
  // of a column of balls; kind: an id of BWARTEN.beet
  function kuebelFree(K, x, y, z, kind) {
    K.pflanze(kind === 'tomate' ? 'tomate' : kind, [x, y, z], 1, Math.round((x * 31 + y * 17 + z * 7) * 100));
  }
  // ------------------------------------------------ areas and beds: lying on the ground, following it ------------------------------------------------
  // deterministic scatter: the same bed looks the same every time it is built
  const rnd = (i, k = 0) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  // garten-pflanzen (V20s): what grows in the beds – ids of bewuchs/bw_arten.js BWARTEN.beet (their pictures: gbau/gb_karten.js). The
  // vegetable garden's crops in the order the rows take them, each at its spacing in the row (m, as gardeners plant them, carrots and
  // onions as their clumps); the perennials of the template „Staudenbeet“ with their shares
  const GEMUESE = [
      'salat',
      'kohl',
      'moehre',
      'zwiebel',
      'bohne',
      'lauch',
      'tomate',
      'erdbeere',
      'kartoffel',
      'rhabarber',
      'kuerbis',
    ],
    GEMUESE_AB = {
      salat: 0.28,
      kohl: 0.48,
      moehre: 0.12,
      zwiebel: 0.14,
      bohne: 0.42,
      lauch: 0.16,
      tomate: 0.6,
      erdbeere: 0.3,
      kartoffel: 0.38,
      rhabarber: 0.95,
      kuerbis: 1.1,
    },
    STAUDEN = [
      ['lavendel', 0.15],
      ['katzenminze', 0.15],
      ['sonnenhut_gelb', 0.15],
      ['sonnenhut_rot', 0.1],
      ['fetthenne', 0.12],
      ['aster', 0.1],
      ['frauenmantel', 0.1],
      ['chinaschilf', 0.05],
      ['beetrose', 0.08],
    ];
  // natur-stauden: a row of vegetables is no row of tin soldiers. The size of the plant at place n of a bed: heads of lettuce and cabbage differ by about a
  // quarter, one in ten is missing (cut, or eaten by a slug), one in twelve has just been planted again; the others differ less. 0: a gap
  const KOEPFE = { salat: 1, kohl: 1, gruenkohl: 1, mangold: 1 },
    LUECKE = {
      salat: 0.1,
      kohl: 0.09,
      gruenkohl: 0.08,
      mangold: 0.08,
      zwiebel: 0.05,
      lauch: 0.05,
      moehre: 0.04,
      erdbeere: 0.05,
      kartoffel: 0.04,
    };
  function wuchs(art, n, k = 0) {
    const r = rnd(n, 61 + k);
    if (r < (LUECKE[art] || 0)) return 0;
    if (!KOEPFE[art]) return 0.86 + 0.26 * rnd(n, 67 + k);
    return r > 0.92 ? 0.42 + 0.2 * rnd(n, 71 + k) : 0.76 + 0.46 * rnd(n, 67 + k);
  }
  // a wild fruit hedge (Wildobst-Hecke): ids of BWARTEN.straeucher with shares
  const WILDHECKE = [
    ['hasel', 0.2],
    ['holunder', 0.14],
    ['schlehe', 0.15],
    ['hundsrose', 0.15],
    ['kornelkirsche', 0.12],
    ['felsenbirne', 0.12],
    ['weissdorn', 0.12],
  ];
  // one of [[id, share] …] by r in [0, 1)
  function waehle(L, r) {
    const sum = L.reduce((t, e) => t + e[1], 0);
    let a = r * sum;
    for (const e of L) if ((a -= e[1]) < 0) return e[0];
    return L[L.length - 1][0];
  }
  // a board or a steel band on edge along one side, in pieces of about a metre so that it follows the ground
  function edge(K, m, x0, y0, x1, y1, h, t) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))),
      dx = (x1 - x0) / n,
      dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const ax = x0 + dx * i,
        ay = y0 + dy * i;
      if (dx) K.box(m, ax, ax + dx, ay - t / 2, ay + t / 2, 0, h, 'x', { cast: false });
      else K.box(m, ax - t / 2, ax + t / 2, ay, ay + dy, 0, h, 'y', { cast: false });
    }
  }
  // ---------------- water of overlapping discs (garten-realismus V21b, garten-wasser V21f) ----------------
  const WASSER_UFER = 0.2;
  // discs in a row from x0 to x1: [[x, y, r] …] – a gentle bend (a: its swing, none at the ends), the width swelling and narrowing
  // (mod), close enough to leave no waist (eng: closer still, for a pond)
  function kette(x0, x1, r, { a = 0, mod = 0, k = 0, eng = false } = {}) {
    const L = Math.max(0, x1 - x0),
      n = Math.max(1, Math.ceil(L / (r * (eng ? 0.55 : 0.7)))),
      D = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        e = Math.sin(Math.PI * t);
      D.push([x0 + L * t, a * Math.sin(2 * Math.PI * t), r * (1 + mod * e * Math.sin(t * 9.4 + k))]);
    }
    return D;
  }
  // All of it lies level ('w_' materials – gb_3d sets it on the highest ground under it, a dam of earth below hides the step on
  // falling ground): the water (flat discs at one height: where they overlap no rim of one shows in the other; its picture in
  // metres), round it a hand lower a band of pebbles (the liner's edge under them), rounded field stones on the water line – every
  // fifth place stays open, every fifth stone is a big one –, pebbles behind them, reeds and bulrushes in the shallows, water lilies.
  // O: wasser (the water's material), ufer (the band's width, 20 cm), uvm, stein (the chance of a stone at a place), gross (every n-th is big), kiesel (per place),
  // offen [x0, x1] (stones, pebbles and reeds only there – the open ends of a staked piece), schilf(x, y, sin, k) → reeds here?,
  // rosen (lilies), rosenIn (in the first n discs), imWasser (stones in the water), gr (the stones' size, 1) → the number of field stones
  function gewaesser(K, D, O = {}) {
    const UFER = O.ufer ?? WASSER_UFER,
      STEIN = ['w_stein1', 'w_stein2', 'w_stein3'],
      mat = O.wasser || 'w_wasser',
      pStein = O.stein ?? 0.8,
      gr = O.gr || 1,
      gross = O.gross || 5,
      nKiesel = O.kiesel ?? 2,
      offen = O.offen || [-1e9, 1e9],
      seg = D.length > 6 ? 20 : 30;
    const inside = (x, y, skip, m) => D.some((d, j) => j !== skip && Math.hypot(x - d[0], y - d[1]) < d[2] - m);
    let ns = 0;
    D.forEach((d, i) => {
      K.pipe(mat, 'z', [d[0], d[1], 0.05], 0, d[2], { scheibe: true, seg, uvm: O.uvm || 1.2 });
      K.pipe('w_ufer', 'z', [d[0], d[1], 0.03], 0, d[2] + UFER, { scheibe: true, seg, uvm: 1 });
      // (garten-wasser2: O.boeschung – the dam widens downwards by so much, a bank instead of a wall: a brook lifted by a weir
      // step lies on a low mound)
      K.pipe('w_damm', 'z', [d[0], d[1], -0.575], 1.2, d[2] + UFER - 0.012, {
        seg,
        r2: d[2] + UFER - 0.012 + (O.boeschung || 0),
      });
      const n = Math.round((2 * Math.PI * d[2]) / 0.27);
      for (let k = 0; k < n; k++) {
        const q0 = k + i * 100,
          a = ((k + (rnd(q0, 35) - 0.5) * 0.5) / n) * Math.PI * 2,
          ca = Math.cos(a),
          sa = Math.sin(a),
          x = d[0] + ca * d[2],
          y = d[1] + sa * d[2];
        if (inside(x, y, i, 0.05) || x < offen[0] || x > offen[1]) continue;
        if (rnd(q0, 36) < pStein) {
          const r = ((k % gross === 0 ? 0.13 : 0.075) + rnd(q0, 31) * 0.06) * gr,
            ro = d[2] + (rnd(q0, 37) - 0.35) * 0.09;
          K.ball(
            STEIN[Math.floor(rnd(q0, 38) * 3)],
            [d[0] + ca * ro, d[1] + sa * ro, 0.045 + r * 0.22],
            r,
            0.5 + rnd(q0, 39) * 0.25,
            1,
            {
              knorrig: q0,
              s: [1 + rnd(q0, 44) * 0.5, 0.75 + rnd(q0, 45) * 0.35],
              rot: rnd(q0, 46) * 6.283,
            }
          );
          ns++;
        }
        // pebbles on the band behind the stones (fist-sized)
        for (let b = 0; b < nKiesel; b++) {
          const q = q0 * 5 + b,
            ro = d[2] + 0.05 + rnd(q, 47) * (UFER - 0.07),
            aa = a + (rnd(q, 48) - 0.5) * 0.28,
            px = d[0] + Math.cos(aa) * ro,
            py = d[1] + Math.sin(aa) * ro;
          if (inside(px, py, i, -UFER)) continue;
          K.ball(STEIN[(q0 + b) % 3], [px, py, 0.04], 0.03 + rnd(q, 49) * 0.03, 0.6, 0);
        }
        // reeds and bulrushes in the shallow water (of a pond: on the far side, local −y)
        if (O.schilf && O.schilf(x, y, sa, k))
          for (let b = 0; b < 5; b++) {
            const q = k * 7 + b + i * 300,
              hh = 0.8 + rnd(q, 32) * 0.6,
              px = x - ca * 0.24 + (rnd(q, 33) - 0.5) * 0.25,
              py = y - sa * 0.24 + (rnd(q, 34) - 0.5) * 0.2;
            K.pipe('w_halm', 'z', [px, py, 0.05 + hh / 2], hh, 0.004, { r2: 0.012, seg: 3 });
            if (b === 0) K.pipe('w_kolben', 'z', [px, py, 0.05 + hh + 0.02], 0.13, 0.018, { seg: 5, cap: true });
          }
      }
    });
    const nIn = Math.max(1, Math.min(D.length, O.rosenIn || D.length));
    for (let k = 0; k < (O.rosen || 0); k++) {
      const d = D[nIn <= 2 ? k % nIn : Math.floor(rnd(k, 40) * nIn)],
        a = rnd(k, 41) * 6.283,
        rr = rnd(k, 42) * d[2] * 0.6,
        x = d[0] + Math.cos(a) * rr,
        y = d[1] + Math.sin(a) * rr;
      if (x < offen[0] || x > offen[1]) continue;
      K.pipe('w_blatt', 'z', [x, y, 0.058], 0.004, 0.09 + rnd(k, 43) * 0.06, { cap: true, seg: 10 });
      if (k % 3 === 0) K.ball(k % 2 ? 'w_rosa' : 'w_weiss', [x + 0.05, y + 0.03, 0.085], 0.05, 0.6, 0);
    }
    // stones lying in the water of a brook: flat, wet, the water runs round them
    for (let k = 0; k < (O.imWasser || 0); k++) {
      const d = D[Math.min(D.length - 1, 1 + Math.floor(rnd(k, 61) * Math.max(1, D.length - 2)))],
        a = rnd(k, 62) * 6.283,
        rr = rnd(k, 63) * d[2] * 0.55,
        r = (0.07 + rnd(k, 64) * 0.07) * (gr < 1 ? 0.8 : 1);
      K.ball(STEIN[(k + 1) % 3], [d[0] + Math.cos(a) * rr, d[1] + Math.sin(a) * rr, 0.04 + r * 0.15], r, 0.45, 1, {
        knorrig: 900 + k,
        s: [1 + rnd(k, 65) * 0.4, 0.8 + rnd(k, 66) * 0.3],
        rot: rnd(k, 67) * 6.283,
      });
      ns++;
    }
    return ns;
  }
  // ---------------- garten-wasser2: what a brook and a pond still need (to the end mark) ----------------
  // A spring stone's classes by the size of its place (the smaller side): alone, for a trickle, a brook, a wide brook. stein: the
  // boulder (m), becken: the basin under the pebbles [diameter m, litres], pumpe: [name, litres an hour, watts], schlauch: [inner
  // diameter mm, metres in the list]. Rules of thumb: 1000–1500 l/h per 10 cm of the brook's width; a hose of 25 mm up to
  // 4000 l/h, 32 mm up to 8000 l/h, 38 mm above
  const QUELLE = [
    { name: 'allein', stein: 0.4, becken: [0.7, 90], pumpe: ['Quellsteinpumpe', 600, 8], schlauch: [13, 1.5] },
    { name: 'für ein Rinnsal', stein: 0.5, becken: [0.9, 150], pumpe: ['Bachlaufpumpe', 3500, 40], schlauch: [25, 10] },
    { name: 'für einen Bach', stein: 0.6, becken: [1.1, 240], pumpe: ['Bachlaufpumpe', 6000, 65], schlauch: [32, 10] },
    {
      name: 'für einen breiten Bach',
      stein: 0.7,
      becken: [1.4, 400],
      pumpe: ['Bachlaufpumpe', 10000, 110],
      schlauch: [38, 10],
    },
  ];
  const quellKlasse = o => {
    const g = Math.min(o.w, o.d);
    return g < 1.1 ? 0 : g < 1.3 ? 1 : g < 1.6 ? 2 : 3;
  };
  // The spring stone: a drilled boulder on a basin that lies under a grating covered with pebbles; the water wells on its crown,
  // runs down it and seeps away between the pebbles. Round, the same from every side (a brook may start at any side). All of it
  // lies level ('w_'): raised with its brook, it stands on a mound (the dam below it slopes 1 : 1).
  function quellstein(K, o, B) {
    const kl = quellKlasse(o),
      Q = QUELLE[kl],
      Rb = Math.min(o.w, o.d) / 2 - 0.06,
      rs = Q.stein / 2,
      STEIN = ['w_stein1', 'w_stein2', 'w_stein3'],
      seed = 41 + kl,
      sz = 0.8,
      zc = 0.03 + rs * sz * 0.6,
      q = seed * 1.37,
      // the boulder's crown as gb_3d.js shapes a field stone (knorrig): the ball's pole pushed in or out
      top =
        zc +
        rs *
          sz *
          (1 + 0.15 * Math.sin(q) * Math.cos(1.9 + q * 1.7) + 0.1 * Math.sin(q * 0.6) + 0.05 * Math.sin(4.7 + q * 2.3));
    K.pipe('w_ufer', 'z', [0, 0, 0.03], 0, Rb, { scheibe: true, seg: 30, uvm: 1 });
    K.pipe('w_damm', 'z', [0, 0, -0.575], 1.2, Rb - 0.012, { seg: 30, r2: Rb + 1.188 });
    // dark: it is wet. A lens of water on the crown, a rim of water round the foot
    K.ball('w_nass', [0, 0, zc], rs, sz, 3, { knorrig: seed, s: [1.1, 0.94], rot: 0.6 });
    K.ball('w_bach', [0, 0, top - rs * 0.045], rs * 0.36, 0.2, 2);
    K.pipe('w_bach', 'z', [0, 0, 0.046], 0, rs * 1.22, { scheibe: true, seg: 24, uvm: 1.2 });
    // field stones round the bed (they hide the basin's rim), loose pebbles on it
    let ns = 0;
    const n = Math.round((2 * Math.PI * Rb) / 0.2);
    for (let k = 0; k < n; k++) {
      if (rnd(k, 72) > 0.88) continue;
      const a = ((k + (rnd(k, 71) - 0.5) * 0.5) / n) * 6.2832,
        r = 0.055 + rnd(k, 73) * 0.05 + (k % 6 === 0 ? 0.04 : 0),
        ro = Rb - 0.01 + (rnd(k, 74) - 0.5) * 0.06;
      K.ball(
        STEIN[Math.floor(rnd(k, 75) * 3)],
        [Math.cos(a) * ro, Math.sin(a) * ro, 0.03 + r * 0.25],
        r,
        0.5 + rnd(k, 76) * 0.25,
        1,
        { knorrig: 500 + k, s: [1 + rnd(k, 77) * 0.5, 0.75 + rnd(k, 78) * 0.35], rot: rnd(k, 79) * 6.283 }
      );
      ns++;
    }
    const np = Math.round(Rb * Rb * 110);
    for (let k = 0; k < np; k++) {
      const a = rnd(k, 81) * 6.2832,
        ro = rs * 0.95 + Math.sqrt(rnd(k, 82)) * (Rb - 0.1 - rs * 0.95);
      K.ball(STEIN[k % 3], [Math.cos(a) * ro, Math.sin(a) * ro, 0.04], 0.028 + rnd(k, 83) * 0.03, 0.6, 0);
    }
    K.col(-rs * 0.75, rs * 0.75, -rs * 0.75, rs * 0.75, 0, top);
    const kg = Math.round(((4 / 3) * Math.PI * rs * rs * rs * sz * 2700) / 10) * 10;
    K.fl('Garten', `Quellstein ${Math.round(Q.stein * 100)} cm, gebohrt (Findling, etwa ${kg} kg)`, 1, 'Stück');
    K.fl('Garten', `Wasserbecken ${Q.becken[1]} l mit Abdeckgitter, Ø ${Math.round(Q.becken[0] * 100)} cm`, 1, 'Stück');
    K.fl('Garten', `${Q.pumpe[0]} ${Q.pumpe[1]} l/h (${Q.pumpe[2]} W)`, 1, 'Stück');
    K.fl('Garten', `Spiralschlauch ${Q.schlauch[0]} mm`, Q.schlauch[1], 'm');
    K.fl('Garten', 'Kies 16/32 zum Abdecken des Beckens, 5 cm', Math.round(Math.PI * Rb * Rb * 10) / 10);
    K.fl('Garten', 'Feldsteine für den Rand', ns, 'Stück');
    B.top = Math.round(top * 100) / 100;
    B.info = {
      quelle: { kl, lh: Q.pumpe[1], watt: Q.pumpe[2], becken: Q.becken[1], mm: Q.schlauch[0], schlauch: Q.schlauch[1] },
    };
  }
  // A weir step across a brook, staked from bank to bank: local x runs across the brook, the water along local y – which way,
  // the brook under it says (wasserplan below; gb_3d.js lowers what lies downstream of the step's line by the fall). So it is
  // built the same on both sides of its line: field stones set on edge from wing to wing ('w_wehr…': they stand, whatever the
  // water does – reaching from under the lower water to the upper), before and behind them a sheet of the brook's water with a
  // narrow strip between (the strip becomes the fall), foam ('w_gischt', drowned on the upper side) and a few stones.
  function staustufe(K, o, B) {
    const f = Math.max(0.05, Math.min(0.15, o.h)),
      // the step's own water between the wings: narrower than the brook's (its staked width reaches from bank to bank, over
      // the wings) – beside it the brook's own water runs down more gently
      wb = Math.max(0.2, o.w - 0.56),
      ry = Math.min(o.d / 2 - 0.03, 0.2 + o.w * 0.2),
      STEIN = ['w_stein1', 'w_stein2', 'w_stein3'],
      zw = 0.051;
    K.plane('w_bach', -wb / 2, wb / 2, -ry, -0.012, zw);
    K.plane('w_bach', -wb / 2, wb / 2, -0.012, 0.012, zw);
    K.plane('w_bach', -wb / 2, wb / 2, 0.012, ry, zw);
    let ns = 0;
    const n = Math.max(2, Math.round(wb / 0.21));
    for (let k = 0; k < n; k++) {
      const r = 0.1 + rnd(k, 92) * 0.025,
        // every third a finger under the upper water: there it runs over
        top = 0.05 + (k % 3 === 1 ? -0.012 : 0.012 + rnd(k, 93) * 0.02),
        sz = (f + 0.12) / (2 * r * 0.92);
      K.ball(
        k % 2 ? 'w_wehr1' : 'w_wehr2',
        [-wb / 2 + ((k + 0.5) * wb) / n + (rnd(k, 91) - 0.5) * 0.03, (rnd(k, 94) - 0.5) * 0.03, top - r * sz * 0.92],
        r,
        sz,
        1,
        { knorrig: 700 + k, s: [1.15 + rnd(k, 95) * 0.2, 0.62 + rnd(k, 96) * 0.15], rot: (rnd(k, 97) - 0.5) * 0.5 }
      );
      ns++;
    }
    // the wings: a big stone on each bank – the water must not run round the step
    for (const sg of [-1, 1]) {
      const r = 0.15 + rnd(sg + 3, 98) * 0.02,
        sz = Math.max(0.75, (f + 0.2) / (2 * r * 0.92));
      K.ball('w_wehr1', [sg * (wb / 2 + 0.1), 0, 0.15 - r * sz * 0.92], r, sz, 2, {
        knorrig: 720 + sg,
        s: [1, 1.25],
        rot: 0.4 * sg,
      });
      ns++;
    }
    for (let k = 0; k < Math.max(3, Math.round(wb / 0.12)); k++) {
      const x = -wb / 2 + 0.05 + rnd(k, 101) * (wb - 0.1),
        y = 0.075 + rnd(k, 102) * 0.09,
        r = 0.02 + rnd(k, 103) * 0.03;
      for (const sg of [-1, 1])
        K.pipe('w_gischt', 'z', [x + sg * 0.02, sg * y, 0.058], 0, r, { scheibe: true, seg: 8 });
    }
    for (let k = 0; k < 3; k++) {
      const x = (rnd(k, 104) - 0.5) * (wb - 0.2),
        y = 0.19 + rnd(k, 105) * Math.max(0.02, ry - 0.26),
        r = 0.045 + rnd(k, 106) * 0.03;
      for (const sg of [-1, 1])
        K.ball(STEIN[k % 3], [x * sg, sg * y, 0.04 + r * 0.2], r, 0.5, 1, {
          knorrig: 740 + k,
          s: [1.2, 0.9],
          rot: rnd(k, 107) * 6,
        });
    }
    K.fl('Garten', 'Feldsteine für die Staustufe, flach, 20 bis 30 cm', ns, 'Stück');
    K.fl('Garten', 'Trasszementmörtel zum Abdichten der Stufe (Sack 25 kg)', 1, 'Stück');
    B.top = 0.2;
    B.info = { stufe: { fall: Math.round(f * 100) / 100, breit: Math.round(wb * 100) / 100 } };
  }
  // A timber footbridge, staked from bank to bank (local x along it): two beams (three when it is wide) on paving slabs in a
  // bed of gravel at each bank, planks across with a finger's gap, a handrail on both sides when o.h says so. The beams by the
  // span, for 500 kg per m²: 8/14 up to 2.5 m, 8/18 up to 3.2 m, 10/20 up to 4 m. Level ('w_'): gb_3d.js lifts it with the water
  // below; walkable, the handrails stop the walker.
  function holzsteg(K, o, B) {
    const L = o.w,
      hb = o.d / 2,
      hl = o.h >= 0.5 ? o.h : 0,
      q = L <= 2.5 ? [8, 14] : L <= 3.2 ? [8, 18] : [10, 20],
      bb = q[0] / 100,
      z0 = 0.07,
      zd = z0 + q[1] / 100,
      zt = zd + 0.04,
      nb = o.d > 1.1 ? 3 : 2,
      yb = hb - 0.12;
    for (const sg of [-1, 1]) {
      const x0 = sg > 0 ? L / 2 - 0.5 : -L / 2,
        xm = sg * (L / 2 - 0.2);
      K.plane('w_ufer', x0, x0 + 0.5, -hb, hb, 0.02);
      K.box('w_stein3', xm - 0.2, xm + 0.2, -hb + 0.02, hb - 0.02, 0.02, z0, 'y');
      // earth below the bearing and below the step before it: lifted with a dammed brook, the bridge's ends stand on mounds
      K.pipe('w_damm', 'z', [sg * (L / 2 - 0.25), 0, -0.585], 1.2, hb + 0.06, { seg: 14, r2: hb + 1.26 });
      K.pipe('w_damm', 'z', [sg * (L / 2 + 0.22), 0, -0.645], 1.2, hb + 0.02, { seg: 14, r2: hb + 1.22 });
    }
    for (let k = 0; k < nb; k++) {
      const y = nb === 2 ? (k ? yb : -yb) : (k - 1) * yb;
      K.box('w_balken', -L / 2, L / 2, y - bb / 2, y + bb / 2, z0, zd, 'x');
    }
    const np = Math.max(1, Math.floor((L + 0.008) / 0.148)),
      st = L / np;
    for (let k = 0; k < np; k++)
      K.box('w_holz', -L / 2 + k * st + 0.004, -L / 2 + (k + 1) * st - 0.004, -hb, hb, zd, zt, 'y');
    K.walk(-L / 2, L / 2, -hb, hb, zt);
    // a stone step before each end, half the deck's height: the way up – also when the bridge is lifted with a dammed brook
    for (const sg of [-1, 1]) {
      const x0 = sg > 0 ? L / 2 + 0.02 : -L / 2 - 0.42;
      K.box('w_stein1', x0, x0 + 0.4, -hb + 0.08, hb - 0.08, -0.04, zt / 2, 'y');
      K.walk(x0, x0 + 0.4, -hb + 0.08, hb - 0.08, zt / 2);
    }
    const xs = spread(-L / 2 + 0.06, L / 2 - 0.06, 1.3);
    if (hl)
      for (const sg of [-1, 1]) {
        const ys = sg * (hb - 0.035);
        for (const x of xs) K.box('w_balken', x - 0.035, x + 0.035, ys - 0.035, ys + 0.035, z0, zt + hl - 0.045, 'z');
        K.box('w_holz', -L / 2, L / 2, ys - 0.045, ys + 0.045, zt + hl - 0.045, zt + hl, 'x');
        K.box('w_holz', -L / 2 + 0.06, L / 2 - 0.06, ys - 0.015, ys + 0.015, zt + hl * 0.5, zt + hl * 0.5 + 0.07, 'x', {
          cast: false,
        });
        K.col(-L / 2, L / 2, ys - 0.05, ys + 0.05, 0, zt + hl);
      }
    K.holz('Garten', 'Steg: Tragbalken', q, L, nb);
    K.holz('Garten', 'Steg: Bohlen, sägerau', [14, 4], o.d, np);
    if (hl) {
      K.holz('Garten', 'Steg: Geländerpfosten', [7, 7], zt + hl - z0, 2 * xs.length);
      K.holz('Garten', 'Steg: Handlauf', [9, 4.5], L, 2);
      K.holz('Garten', 'Steg: Knieleiste', [7, 3], L, 2);
      K.fl('Garten', 'Tellerkopfschrauben 8 × 160', 4 * xs.length, 'Stück');
    }
    K.fl('Garten', 'Gehwegplatten 40 × 40 als Auflager', 2 * nb, 'Stück');
    K.fl('Garten', 'Trittplatten aus Naturstein als Antritt, 40 cm tief', 2, 'Stück');
    K.fl('Garten', 'Kies 16/32 unter den Auflagern, 10 cm', Math.round(o.d * 10) / 10);
    K.fl('Garten', 'Terrassenschrauben 5 × 80, Edelstahl', np * 2 * nb, 'Stück');
    B.top = Math.round((zt + hl) * 100) / 100;
    B.info = { steg: { spann: L, q, hl, deck: Math.round(zt * 100) / 100 } };
  }
  // Stepping stones, staked as a line: slabs of natural stone a pace apart (60–65 cm from middle to middle), each a hand's
  // width above the lawn; in water gb_3d.js lifts them over it. Each carries the walker.
  function trittsteine(K, o, B) {
    const L = o.w,
      n = Math.max(2, Math.round(L / 0.63)),
      st = L / n,
      STEIN = ['w_stein3', 'w_stein1', 'w_stein2'],
      top = 0.045;
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + (k + 0.5) * st,
        y = (rnd(k, 111) - 0.5) * 0.08,
        r = 0.2 + rnd(k, 112) * 0.035;
      // the slab, and the plinth it stands on (in water one sees it; in the lawn it is the bed below the sod)
      K.pipe(STEIN[k % 3], 'z', [x, y, top - 0.03], 0.06, r, {
        r2: r * 1.04,
        seg: 6 + (k % 3),
        cap: true,
        rot: rnd(k, 113) * 6.283,
      });
      K.pipe('w_stein2', 'z', [x, y, top - 0.18], 0.24, r * 0.72, { seg: 8 });
      K.walk(x - r * 0.7, x + r * 0.7, y - r * 0.7, y + r * 0.7, top);
    }
    K.fl('Garten', 'Trittplatten aus Naturstein, 40 bis 50 cm, 6 cm stark', n, 'Stück');
    K.fl('Garten', 'Splittbett 2/5 unter den Platten, 5 cm', Math.round(n * 2.5) / 10);
    B.top = 0.1;
    B.info = { tritt: { n, schritt: Math.round(st * 100) } };
  }
  function amWasser(K, id, o, B) {
    if (id === 'quellstein') quellstein(K, o, B);
    else if (id === 'staustufe') staustufe(K, o, B);
    else if (id === 'holzsteg') holzsteg(K, o, B);
    else trittsteine(K, o, B);
  }
  // How the plan's waters hang together, and at which level each lies – pure. D: [{ id, typ, x, y, az, B }] (B: what build
  // returned); hoehe(it): the level of its own, the highest ground under it (gb_3d.js; without it everything lies at 0).
  //  · A brook is a chain of pieces whose ends meet (within 60 cm, as a pond's pieces) or of which one ends in another's bed;
  //    its water runs from the first stake to the next (a piece's local +x). No piece lies lower than the one it runs into.
  //  · A brook that ends in a pond lies at the pond's level or above it, never below.
  //  · A weir step lies on the piece whose bed holds its middle: the water above it stands higher by its fall – the upper part
  //    of that piece and every piece that runs into it. (On no brook it shows its fall towards its front.)
  //  · A spring stone belongs to the brook an end of which lies in or at its bed, and stands at that end's level.
  //  · A footbridge is lifted with the water below it; stepping stones in water stand 6 cm higher than on the lawn.
  // → { lauf: Map piece id → index of its chain,
  //     ketten: [{ ids, laenge (m), breit (the widest water, m), flaeche (water, m²), quellen: [ids of spring stones], unten:
  //       the first spring stands where the water runs to, stufen (their number), fall (all their falls, m), teich: id of the
  //       pond it ends in | null }],
  //     quelle: Map spring id → index | -1, stufe: Map step id → id of its piece | null, ueber: Map bridge or stones id →
  //       { wasser: something of it lies over water, enden: [its first end in water, its last] }, muendet: Map piece id → id
  //       of the pond it ends in,
  //     eben: Map id → level, schnitt: Map id → [{ c: [x, y], n: [nx, ny], d, R, uv }] – what lies beyond the line through c
  //       (on n's side; within R of c when R is given) lies higher by d (uv: the frame { x, y, az } its water's picture follows),
  //     hoeheBei(p) → the water's level at a place | null }
  function wasserplan(D, hoehe) {
    const dreh = it => {
        const a = (it.az * Math.PI) / 180;
        return [Math.sin(a), Math.cos(a)];
      },
      ort = (it, lx, ly) => {
        const [c, s] = dreh(it);
        return [it.x + lx * c - ly * s, it.y + lx * s + ly * c];
      },
      lokal = (it, p) => {
        const [c, s] = dreh(it),
          dx = p[0] - it.x,
          dy = p[1] - it.y;
        return [dx * c + dy * s, -dx * s + dy * c];
      },
      ab = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]),
      h0 = it => {
        const z = hoehe ? hoehe(it) : 0;
        return Number.isFinite(z) ? z : 0;
      },
      eben = new Map(),
      schnitt = new Map(),
      schneide = (id, s) => {
        if (!schnitt.has(id)) schnitt.set(id, []);
        schnitt.get(id).push(s);
      };
    // ---- ponds: staked pieces whose ends meet are one water, at the highest level of theirs (V21f)
    const T = D.filter(it => it.B && GBKAT.wasser(it.typ) === 'teich').map(it => ({
      it,
      hx: it.B.foot.hx,
      hy: it.B.foot.hy,
      bx: it.B.foot.bareX || 0,
      lvl: h0(it),
    }));
    {
      const g = T.map((_, i) => i),
        f = i => (g[i] === i ? i : (g[i] = f(g[i]))),
        E = T.map(q => (q.bx ? [ort(q.it, -q.hx, 0), ort(q.it, q.hx, 0)] : null)),
        top = new Map();
      for (let i = 0; i < T.length; i++)
        for (let j = i + 1; j < T.length; j++)
          if (E[i] && E[j] && E[i].some(a => E[j].some(b => ab(a, b) < 0.6))) g[f(i)] = f(j);
      T.forEach((q, i) => top.set(f(i), Math.max(top.get(f(i)) ?? -1e9, q.lvl)));
      T.forEach((q, i) => {
        q.lvl = top.get(f(i));
        eben.set(q.it.id, q.lvl);
      });
    }
    // the pond a place lies in (rand: so far outside its bank still counts)
    const imTeich = (p, rand = 0) =>
      T.find(q => {
        const l = lokal(q.it, p);
        return q.bx
          ? Math.abs(l[0]) <= q.hx + q.bx && Math.abs(l[1]) <= q.hy + rand
          : (l[0] / (q.hx + rand)) ** 2 + (l[1] / (q.hy + rand)) ** 2 <= 1;
      }) || null;
    // ---- brooks
    const L = D.filter(it => it.B && GBKAT.wasser(it.typ) === 'lauf').map(it => ({
      it,
      hx: it.B.foot.hx,
      hy: it.B.foot.hy,
      bx: it.B.foot.bareX || 0,
      n: dreh(it),
      a: ort(it, -it.B.foot.hx, 0),
      e: ort(it, it.B.foot.hx, 0),
      zu: [], // the pieces its water runs into
      stufen: [], // the weir steps on it: { id, t (where along it), fall, c }
      lvl: h0(it),
      teich: null,
    }));
    const G = L.map((_, i) => i),
      find = i => (G[i] === i ? i : (G[i] = find(G[i])));
    for (let i = 0; i < L.length; i++)
      for (let j = 0; j < L.length; j++) {
        if (i === j) continue;
        const p = L[i],
          q = L[j],
          lp = lokal(q.it, p.e);
        // i ends where j begins, or in j's bed
        if (ab(p.e, q.a) < 0.6 || (Math.abs(lp[0]) < q.hx - 0.3 && Math.abs(lp[1]) < q.hy + 0.15)) p.zu.push(j);
        if (p.zu.includes(j) || ab(p.a, q.a) < 0.6 || ab(p.e, q.e) < 0.6) G[find(i)] = find(j);
      }
    for (const p of L) p.teich = imTeich(p.e, 0.25);
    // ---- weir steps: each on the piece whose bed holds its middle (at a joint: the piece it lies on, not the one it lies before)
    const stufe = new Map();
    for (const it of D) {
      if (!it.B || GBKAT.amWasser(it.typ) !== 'stufe') continue;
      const c = [it.x, it.y];
      let best = null;
      L.forEach((p, i) => {
        const l = lokal(p.it, c),
          aus = Math.max(0, Math.abs(l[0]) - p.hx);
        if (aus > 0.3 || Math.abs(l[1]) > p.hy + 0.3) return;
        const w = aus * 10 + Math.abs(l[1]);
        if (!best || w < best.w) best = { w, i, t: l[0] };
      });
      stufe.set(it.id, best ? L[best.i].it.id : null);
      if (!best) {
        // on no brook: it shows its fall all the same, towards its front (local +y) – a hand above the ground behind its line
        const [c0, s0] = dreh(it),
          fall = (it.B.extra && it.B.extra.stufe && it.B.extra.stufe.fall) || 0.1;
        eben.set(it.id, h0(it) + fall);
        schneide(it.id, { c, n: [-s0, c0], d: -fall });
      }
      if (best)
        L[best.i].stufen.push({
          id: it.id,
          t: best.t,
          fall: (it.B.extra && it.B.extra.stufe && it.B.extra.stufe.fall) || 0.1,
          c,
        });
    }
    const F = p => p.stufen.reduce((s, q) => s + q.fall, 0);
    // ---- levels: a piece lies at least as high as the upper end of every piece it runs into, and as the pond it ends in
    for (let k = 0, neu = true; neu && k < L.length + 2; k++) {
      neu = false;
      for (const p of L) {
        let z = p.lvl;
        for (const j of p.zu) z = Math.max(z, L[j].lvl + F(L[j]));
        if (p.teich) z = Math.max(z, p.teich.lvl);
        if (z > p.lvl + 1e-9) {
          p.lvl = z;
          neu = true;
        }
      }
    }
    L.forEach((p, i) => {
      eben.set(p.it.id, p.lvl);
      const R = p.hy + p.bx + 0.4;
      for (const s of p.stufen) {
        // the step itself lies at the upper level; its own water beyond its line falls
        eben.set(s.id, p.lvl + p.stufen.reduce((q, r) => q + (r.t >= s.t ? r.fall : 0), 0));
        schneide(s.id, { c: s.c, n: p.n, d: -s.fall, uv: { x: p.it.x, y: p.it.y, az: p.it.az } });
        // its piece: what lies above the line stands higher
        schneide(p.it.id, { c: s.c, n: [-p.n[0], -p.n[1]], d: s.fall });
        // near a joint: the neighbours' half discs reach across the line
        if (s.t < -p.hx + R)
          L.forEach((q, j) => {
            if (j !== i && q.zu.includes(i)) schneide(q.it.id, { c: s.c, n: p.n, d: -s.fall, R });
          });
        if (s.t > p.hx - R) for (const j of p.zu) schneide(L[j].it.id, { c: s.c, n: [-p.n[0], -p.n[1]], d: s.fall, R });
      }
    });
    const hoeheBei = pt => {
      for (const p of L) {
        const l = lokal(p.it, pt);
        if (Math.abs(l[0]) <= p.hx + p.bx && Math.abs(l[1]) <= p.hy)
          return p.lvl + p.stufen.reduce((q, r) => q + (r.t > l[0] ? r.fall : 0), 0);
      }
      const q = imTeich(pt);
      return q ? q.lvl : null;
    };
    // ---- the chains
    const ketten = [],
      nr = new Map(),
      lauf = new Map();
    L.forEach((p, i) => {
      const g = find(i);
      if (!nr.has(g)) {
        nr.set(g, ketten.length);
        ketten.push({
          ids: [],
          laenge: 0,
          breit: 0,
          flaeche: 0,
          quellen: [],
          unten: false,
          stufen: 0,
          fall: 0,
          teich: null,
        });
      }
      const k = ketten[nr.get(g)],
        b = (p.it.B.extra && p.it.B.extra.breit) || Math.max(0.2, 2 * p.hy - 0.4);
      k.ids.push(p.it.id);
      k.laenge += 2 * p.hx;
      k.breit = Math.max(k.breit, b);
      k.flaeche += 2 * p.hx * b;
      k.stufen += p.stufen.length;
      k.fall = Math.round((k.fall + F(p)) * 100) / 100;
      if (p.teich && !k.teich) k.teich = p.teich.it.id;
      lauf.set(p.it.id, nr.get(g));
    });
    // ---- spring stones: the nearest end of a brook in or at the bed
    const quelle = new Map();
    for (const it of D) {
      if (!it.B || GBKAT.amWasser(it.typ) !== 'quelle') continue;
      const reach = Math.min(it.B.foot.hx, it.B.foot.hy) + 0.6;
      let best = null;
      L.forEach((p, i) => {
        for (const [pt, art] of [
          [p.a, 'a'],
          [p.e, 'e'],
        ]) {
          const d = ab(pt, [it.x, it.y]);
          if (d <= reach && (!best || d < best.d)) best = { d, i, art };
        }
      });
      eben.set(it.id, best ? Math.max(h0(it), L[best.i].lvl + (best.art === 'a' ? F(L[best.i]) : 0)) : h0(it));
      if (!best) {
        quelle.set(it.id, -1);
        continue;
      }
      const k = ketten[nr.get(find(best.i))];
      quelle.set(it.id, nr.get(find(best.i)));
      // at a piece's far end that runs into no other piece: the water runs towards this spring
      if (!k.quellen.length) k.unten = best.art === 'e' && !L[best.i].zu.length;
      k.quellen.push(it.id);
    }
    // ---- footbridges and stepping stones: over which water?
    const ueber = new Map();
    for (const it of D) {
      const art = it.B && GBKAT.amWasser(it.typ);
      if (art !== 'steg' && art !== 'tritt') continue;
      const hx = it.B.foot.hx,
        W = [-1, -0.5, 0, 0.5, 1].map(f => hoeheBei(ort(it, f * hx, 0))),
        nass = W.filter(z => z != null);
      ueber.set(it.id, { wasser: nass.length > 0, enden: [W[0] != null, W[4] != null] });
      eben.set(it.id, nass.length ? Math.max(h0(it), Math.max(...nass) + (art === 'tritt' ? 0.06 : 0)) : h0(it));
    }
    const muendet = new Map(L.filter(p => p.teich).map(p => [p.it.id, p.teich.it.id]));
    return { lauf, ketten, quelle, stufe, ueber, muendet, eben, schnitt, hoeheBei };
  }
  // garten-wasser2 end
  function flaeche(K, T0, o, B) {
    const hw = o.w / 2,
      hd = o.d / 2,
      A = o.w * o.d,
      id = T0.id;
    B.drape = true;
    B.top = 0.1;
    if (id === 'rasen') {
      // garten-pflanzen (V20s): the real blades of the vegetation template grow there as a lawn mown short (bewuchs/bw_karte.js reads
      // the class: gbau/gb_3d.js stamps it) – no flat green lanes any more
      B.bare = false;
      B.klasse = 1;
      K.fl('Garten', 'Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', A);
    } else if (id === 'wiese') {
      // garten-pflanzen (V20s): a hay meadow of the template – its grasses, their heads and its wildflowers through the year (daisies,
      // margerites, buttercups, bellflowers, clover …), cut twice a year – instead of balls on stems
      B.bare = false;
      B.klasse = 4;
      B.top = 0.6;
      K.fl('Garten', 'Blumenwiesen-Saatgut aus der Region (4 g je m²)', A);
    } else if (id === 'gemuese') {
      // beds 1.2 m wide along the width with paths of straw between them, boards around the whole; a different crop in every row
      B.top = 0.45;
      K.plane('fl_erde', -hw, hw, -hd, hd, 0.04);
      const nb = Math.max(1, Math.round((o.d + 0.3) / 1.5)),
        bw = (o.d - (nb - 1) * 0.3) / nb;
      for (let b = 0; b < nb; b++) {
        const y0 = -hd + b * (bw + 0.3);
        if (b) K.plane('stroh', -hw + 0.03, hw - 0.03, y0 - 0.3, y0, 0.055);
        const rows = Math.max(1, Math.floor((bw - 0.3) / 0.33) + 1),
          rs = rows > 1 ? (bw - 0.3) / (rows - 1) : 0;
        // garten-pflanzen (V20s): a crop to a row at its spacing, as the pictures of Ratscher's vegetable gardens in the picture of the
        // day (bare soil in winter) – before: green balls
        for (let r = 0; r < rows; r++) {
          const y = y0 + (rows > 1 ? 0.15 + r * rs : bw / 2),
            art = GEMUESE[(b * 5 + r * 3) % GEMUESE.length],
            step = GEMUESE_AB[art] || 0.3,
            xs = spread(-hw + 0.2, hw - 0.2, step);
          xs.forEach((x, i) => {
            const n = i + r * 50 + b * 500,
              gr = wuchs(art, n), // natur-stauden
              q = KOEPFE[art] ? 2 : 1;
            if (gr)
              K.pflanze(
                art,
                [x + (rnd(n, 1) - 0.5) * 0.05 * q, y + (rnd(n, 2) - 0.5) * 0.04 * q, 0.05],
                gr,
                i + r * 97 + b * 997
              );
          });
        }
      }
      for (const s of [-1, 1]) {
        edge(K, 'moebel', -hw, s * hd, hw, s * hd, 0.12, 0.025);
        edge(K, 'moebel', s * hw, -hd, s * hw, hd, 0.12, 0.025);
      }
      K.holz('Garten', 'Beeteinfassung (Bretter)', [12, 2.5], o.w, 2);
      K.holz('Garten', 'Beeteinfassung (Bretter)', [12, 2.5], o.d, 2);
      K.fl('Garten', 'Kompost zum Einarbeiten, 3 cm', +(A * 0.03).toFixed(2), 'm³');
      K.fl('Garten', 'Saatgut und Jungpflanzen', A);
    } else if (id === 'stauden') {
      // clumps on mulch; a kind repeats in drifts of a few plants: [leaf, flower, radius, height]
      B.top = 0.7;
      K.plane('mulch', -hw, hw, -hd, hd, 0.045);
      // garten-pflanzen (V20s): the perennials of the template „Staudenbeet“ of the beds of Ratscher (lavender, catmint, coneflowers,
      // stonecrop, asters, lady's mantle, a grass, a rose) in drifts – a kind repeats over a few plants, about six to the square metre,
      // each in the picture of the day – before: balls with coloured dots
      const nx = Math.max(2, Math.round(o.w / 0.42)),
        ny = Math.max(1, Math.round(o.d / 0.42)),
        arten = {}; // planer-pruefer: which kinds, for the nursery (gbau/gb_einkauf.js)
      let n = 0;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const k = i * 31 + j * 17,
            x = -hw + (i + 0.5) * (o.w / nx) + (rnd(k, 1) - 0.5) * 0.16,
            y = -hd + (j + 0.5) * (o.d / ny) + (rnd(k, 2) - 0.5) * 0.16,
            art = waehle(STAUDEN, rnd(Math.floor(i / 2) * 7 + Math.floor(j / 2) * 13, 3));
          K.pflanze(art, [x, y, 0.05], 1, k * 3 + 1);
          arten[art] = (arten[art] || 0) + 1;
          n++;
        }
      B.info = { pflanzen: n, arten };
      K.fl('Garten', 'Stauden im 9-cm-Topf', n, 'Stück');
      K.fl('Garten', 'Rindenmulch oder Häcksel, 5 cm', A);
    } else if (id === 'kies') {
      K.plane('fl_kies', -hw, hw, -hd, hd, 0.04);
      // pebbles lighter and darker than the bed: gravel, not a slab
      const np = Math.min(420, Math.round(A * 14));
      for (let i = 0; i < np; i++)
        K.ball(
          i % 3 ? 'kiesel1' : 'kiesel2',
          [-hw + 0.06 + rnd(i, 11) * (o.w - 0.12), -hd + 0.06 + rnd(i, 12) * (o.d - 0.12), 0.047],
          0.03 + rnd(i, 13) * 0.035,
          0.45,
          0
        );
      for (const s of [-1, 1]) {
        edge(K, 'stahl', -hw, s * hd, hw, s * hd, 0.07, 0.006);
        edge(K, 'stahl', s * hw, -hd, s * hw, hd, 0.07, 0.006);
      }
      K.fl('Garten', 'Kies 8/16, 5 cm', A);
      K.fl('Garten', 'Einfassung aus Stahlband', 2 * (o.w + o.d), 'm');
    } else if (id === 'platten') {
      // slabs 60 × 40 cm in running bond on a bed of chippings, open joints
      B.terrasse = true;
      K.plane('fl_kies', -hw, hw, -hd, hd, 0.02);
      const sl = 0.6,
        j = 0.016,
        ny = Math.max(1, Math.round(o.d / 0.4)),
        dd = o.d / ny;
      for (let r = 0; r < ny; r++) {
        const y0 = -hd + r * dd;
        for (let x = -hw - (r % 2 ? sl / 2 : 0); x < hw - 1e-6; x += sl) {
          const a = Math.max(x, -hw),
            b = Math.min(x + sl, hw);
          if (b - a > 0.08)
            K.box('platte', a + j / 2, b - j / 2, y0 + j / 2, y0 + dd - j / 2, 0.02, 0.055, 'x', { cast: false });
        }
      }
      K.fl('Garten', 'Natursteinplatten 3–4 cm (Sandstein, Muschelkalk)', A);
      K.fl('Garten', 'Splittbett 2/5, 5 cm, darunter Schotter', A);
    } else if (GBKAT.wasser(id)) {
      // garten-realismus (V21b), garten-wasser (V21f): water – overlapping discs make a natural outline (gewaesser below). The pond's
      // three shapes stay inside their place; the staked pieces (a pond in any shape, a brook) run from end to end of theirs and
      // half a disc beyond, so that each piece runs into the next at the corner (B.bareX: no lawn under that either)
      const lauf = id === 'wasserlauf',
        frei = id === 'teichfrei' || lauf,
        UFER = lauf ? 0.12 : WASSER_UFER; // a brook's band of pebbles is narrower
      B.top = lauf ? 0.4 : 1.4;
      let D, ns, AW; // AW: a staked piece's water area, roughly
      if (frei) {
        // the widest place of the water, its bend and the band stay inside the piece's width (the lawn is cleared there)
        const a = Math.min(lauf ? 0.06 : 0.12, o.w * 0.03),
          mod = lauf ? 0.12 : 0.1,
          r = (hd - UFER - a) / (1 + mod);
        D = kette(-hw, hw, r, { a, mod, k: Math.round(o.w * 7) });
        B.bareX = r + UFER;
        AW = o.w * 2 * r;
        ns = gewaesser(K, D, {
          wasser: lauf ? 'w_bach' : 'w_wasser',
          ufer: UFER,
          uvm: lauf ? -1.2 : 1.2,
          stein: lauf ? 0.42 : 0.8,
          gr: lauf ? 0.62 : 1, // a brook's stones are smaller
          gross: lauf ? 9 : 5,
          kiesel: lauf ? 1 : 2,
          // stones, pebbles and reeds keep half the water's half width away from the ends: at a corner the next piece's water
          // lies there (clean up to a bend of 50° – one stakes water in gentle bends, the liner folds at sharp corners); the
          // two ends of a pond are flat beaches of pebbles, a way out for hedgehogs
          offen: [-hw + r * 0.5, hw - r * 0.5],
          schilf: lauf ? null : (x, y, sa, k) => sa < -0.35 && Math.floor((x + hw) / 1.3) % 2 === 0 && k % 2 === 0,
          rosen: lauf ? 0 : Math.round(A * 0.5),
          // a brook: stones in the water too, where it runs over them
          imWasser: lauf ? Math.max(1, Math.round(o.w * 0.6)) : 0,
          boeschung: lauf ? 1.2 : 0, // garten-wasser2: a brook's dam slopes 1 : 1
        });
      } else {
        const r0 = Math.min(hw, hd);
        D =
          id === 'teich-rund'
            ? [
                [-r0 * 0.05, r0 * 0.02, Math.max(0.5, r0 * 0.93 - UFER)],
                [r0 * 0.36, r0 * 0.3, r0 * 0.44],
                [-r0 * 0.34, -r0 * 0.36, r0 * 0.4],
              ]
            : id === 'teich-lang'
              ? kette(-(hw - hd), hw - hd, (hd - UFER - Math.min(0.3, hd * 0.18)) / 1.16, {
                  a: Math.min(0.3, hd * 0.18),
                  mod: 0.16,
                  k: Math.round(o.w * 5),
                  eng: true,
                })
              : [
                  [-hw * 0.28, -hd * 0.05, hd * 0.82],
                  [hw * 0.3, hd * 0.1, hd * 0.72],
                  [0, -hd * 0.1, hd * 0.6],
                ];
        ns = gewaesser(K, D, {
          schilf: (x, y, sa, k) =>
            sa < -0.35 && k % 2 === 0 && (id !== 'teich-lang' || Math.floor((x + hw) / 1.3) % 2 === 0),
          rosen: Math.round(A * (id === 'teich-lang' ? 0.5 : 0.9)),
          rosenIn: id === 'teich' ? 2 : D.length,
        });
      }
      K.fl(
        'Garten',
        'Teichfolie EPDM 1 mm mit Schutzvlies',
        frei ? (o.w + (lauf ? 0.6 : 1)) * (o.d + (lauf ? 1.2 : 1.8)) : (o.w + 2.4) * (o.d + 2.4)
      );
      K.fl('Garten', 'Feldsteine für das Ufer', ns, 'Stück');
      K.fl(
        'Garten',
        'Kies 16/32 für den Uferstreifen (20 cm breit, 5 cm stark)',
        frei
          ? Math.round(2 * o.w * UFER * 10) / 10 + 0.1
          : Math.round(2 * Math.PI * Math.sqrt((hw * hw + hd * hd) / 2) * UFER * 10) / 10
      );
      if (!lauf)
        K.fl(
          'Garten',
          'Wasserpflanzen (Seerose, Rohrkolben, Sumpfdotterblume, Tannenwedel)',
          frei ? Math.max(1, Math.round(A / 10)) : 1,
          'Satz'
        );
      B.info = lauf
        ? {
            lauf: Math.round(o.w * 10) / 10,
            liter: Math.round((AW * 0.12 * 1000) / 10) * 10,
            breit: Math.round((AW / o.w) * 100) / 100, // garten-wasser2: the water's width (m) – the pump is sized by it
          }
        : {
            // echt-bauen gelaende: what the basin holds that the work plan digs (gb_mulde.js), and how deep it is
            ...(M => ({ teich: GBMULDE.liter(M), tief: M.tief }))(GBMULDE.teich(D.map(d => [d[0], d[1], d[2] + UFER]))),
          };
    } else if (GBKAT.amWasser(id)) {
      amWasser(K, id, o, B); // garten-wasser2: spring stone, weir step, footbridge, stepping stones
    } else if (id === 'hecke') {
      // garten-pflanzen (V20s): a cut hornbeam hedge – a core of deep leaves and a skin of leaf tufts on every face, in the colour of the
      // season (fresh in May, the dry brown leaves through the winter: hornbeam keeps them); the top and the flanks a little uneven,
      // in pieces of half a metre that follow the ground – before: green boxes with swellings
      B.top = o.h;
      K.plane('mulch', -hw, hw, -hd - 0.1, hd + 0.1, 0.04);
      const n = Math.max(2, Math.round(o.w / 0.5)),
        L = o.w / n;
      for (let i = 0; i < n; i++) {
        const x = -hw + i * L,
          dy = hd * (0.94 + rnd(i, 51) * 0.06),
          zt = o.h - rnd(i, 52) * 0.05;
        // the core the same depth in every piece (no seams), well inside the skin: its faces carry the deeper leaves
        // (v25-sinn: from the ground – the hedge hung a finger's breadth above its mulch)
        K.box('heckekern', x, x + L, -hd + 0.1, hd - 0.1, 0.02, o.h - 0.13, 'x');
        K.huelle(
          'heckelaub',
          x - (i ? 0 : 0.03),
          x + L + (i === n - 1 ? 0.03 : 0),
          -dy,
          dy,
          0.1,
          zt,
          64,
          7000 + i * 31,
          [i === 0, i === n - 1]
        );
      }
      K.col(-hw, hw, -hd, hd, 0, o.h);
      K.fl('Garten', 'Heckenpflanzen Hainbuche 80–100 cm (3 bis 4 je Meter)', Math.round(o.w * 3.5), 'Stück');
      K.fl('Garten', 'Rindenmulch oder Häcksel, 5 cm', o.w * (o.d + 0.2));
    } else if (id === 'wildhecke') {
      // garten-pflanzen (V20s): free-growing shrubs of the vegetation template – hazel, elder, sloe, dog rose, cornelian cherry,
      // serviceberry, hawthorn – one every good metre in a loose double row, each its own height; their leaves, blossom and berries
      // through the year (bewuchs/bw_strauch.js draws them: B.straeucher, placed by gbau/gb_3d.js) – before: green balls with dots
      B.top = o.h;
      K.plane('mulch', -hw, hw, -hd, hd, 0.04);
      const n = Math.max(2, Math.round(o.w / 1.05)),
        L = o.w / n;
      B.straeucher = [];
      for (let i = 0; i < n; i++) {
        const sp = waehle(WILDHECKE, rnd(i, 60)),
          x = -hw + (i + 0.5) * L + (rnd(i, 61) - 0.5) * 0.3,
          y = (i % 2 ? 0.22 : -0.22) * hd + (rnd(i, 62) - 0.5) * hd * 0.3,
          hh = o.h * (0.75 + rnd(i, 64) * 0.35),
          ww = Math.min(o.d * 1.15, Math.max(L * 1.5, hh * 0.85));
        B.straeucher.push({ sp, x, y, h: hh, w: ww, rot: rnd(i, 65) });
      }
      K.col(-hw, hw, -hd * 0.6, hd * 0.6, 0, Math.min(1.6, o.h));
      K.fl(
        'Garten',
        'Wildsträucher im Container (Hasel, Holunder, Schlehe, Hundsrose, Kornelkirsche, Felsenbirne, Weißdorn)',
        n,
        'Stück'
      );
      K.fl('Garten', 'Rindenmulch oder Häcksel, 5 cm', A);
    } else if (id === 'zaun' || id === 'sichtschutz') {
      // posts every 1.8 m, two rails; pales standing (the fence) or slats lying (the screen). Laid on the ground piece by piece.
      B.top = o.h;
      B.bare = false;
      const fields = Math.max(1, Math.round(o.w / 1.8)),
        L = o.w / fields,
        zaun = id === 'zaun';
      for (let i = 0; i <= fields; i++) {
        const x = -hw + i * L;
        K.box('holz', x - 0.045, x + 0.045, -0.045, 0.045, 0, o.h + (zaun ? 0.06 : 0.04), 'z');
      }
      for (let i = 0; i < fields; i++) {
        const x0 = -hw + i * L + 0.045,
          x1 = x0 + L - 0.09;
        if (zaun) {
          for (const z of [0.28, o.h - 0.22])
            for (const x of spread(x0, x1, 0.6).slice(0, -1))
              K.box(
                'moebel',
                x,
                Math.min(x1, x + (x1 - x0) / Math.max(1, Math.ceil((x1 - x0) / 0.6))),
                0.045,
                0.075,
                z,
                z + 0.07,
                'x',
                { cast: false }
              );
          for (const x of spread(x0 + 0.05, x1 - 0.05, 0.11))
            K.box('moebel', x - 0.022, x + 0.022, 0.075, 0.095, 0.08, o.h - (Math.round(x * 53) % 3) * 0.02, 'z', {
              cast: false,
            });
        } else {
          for (let z = 0.12; z < o.h - 0.04; z += 0.105)
            for (const x of spread(x0, x1, 0.6).slice(0, -1))
              K.box(
                'fassH',
                x,
                Math.min(x1, x + (x1 - x0) / Math.max(1, Math.ceil((x1 - x0) / 0.6))),
                -0.011,
                0.011,
                z,
                z + 0.085,
                'x',
                { cast: false }
              );
        }
      }
      K.col(-hw, hw, -0.06, 0.1, 0, o.h);
      K.holz('Garten', zaun ? 'Zaunpfosten' : 'Pfosten', [9, 9], o.h + 0.6, fields + 1);
      if (zaun) {
        K.holz('Garten', 'Zaunriegel', [7, 3], L, 2 * fields);
        K.fl('Garten', 'Staketen 4,5 × 2 cm, angespitzt', Math.round((o.w / 0.11) * 1), 'Stück');
      } else K.holz('Garten', 'Lärchenlatten', [8.5, 2.2], L, fields * Math.round((o.h - 0.16) / 0.105));
      K.fl('Garten', 'Einschlaghülsen oder Pfostenschuhe', fields + 1, 'Stück');
    } else if (ZAUN_NEU.has(id)) {
      zaunNeu(K, id, o, B);
    } else {
      // the mulch path between logs
      K.plane('mulch', -hw, hw, -hd + 0.06, hd - 0.06, 0.05);
      const n = Math.max(1, Math.round(o.w)),
        L = o.w / n;
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1])
          K.pipe('stamm', 'x', [-hw + (i + 0.5) * L, s * (hd - 0.045), 0.045], L, 0.045, { seg: 6, cap: true });
      K.fl('Garten', 'Rindenmulch oder Häcksel, 7 cm', A);
      K.holz('Garten', 'Randhölzer (Rundholz Ø 9 cm)', [9, 9], o.w, 2);
    }
    return B;
  }
  // ---------------- garten-zaeune (V21e – Falko, 10.12.2026: „verschiedene Zäune“): six more fences, two gates ----------------
  // Local frame: x along the fence, z up; the fair side faces local +y. All of them lie on the ground piece by piece (as the pale
  // fence), stop the walker and keep the lawn under them. The gates' leaves are hinged doors (B.doors, tor: true – gb_3d builds a
  // leaf of pales); they open to the garden's side (local −y).
  const ZAUN_NEU = new Set([
    'maschendraht',
    'stabmatte',
    'jaegerzaun',
    'lattenzaun',
    'koppelzaun',
    'weidenzaun',
    'gartentor',
    'einfahrtstor',
  ]);
  // a convex outline [[x, z] …] cut to x0 … x1
  function clipX(poly, x0, x1) {
    for (const [lim, keep] of [
      [x0, x => x >= x0],
      [x1, x => x <= x1],
    ]) {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length],
          ka = keep(a[0]),
          kb = keep(b[0]);
        if (ka) out.push(a);
        if (ka !== kb) {
          const t = (lim - a[0]) / (b[0] - a[0]);
          out.push([lim, a[1] + (b[1] - a[1]) * t]);
        }
      }
      poly = out;
      if (poly.length < 3) return null;
    }
    return poly;
  }
  function zaunNeu(K, id, o, B) {
    const hw = o.w / 2,
      h = o.h,
      m1 = v => Math.round(v * 10) / 10;
    B.top = h;
    B.bare = false;
    const felder = L0 => Math.max(1, Math.round(o.w / L0));
    if (id === 'maschendraht') {
      // steel tube posts every 2.5 m at most, a strut at each end, three tension wires, the mesh on the fair side
      const n = Math.max(1, Math.ceil(o.w / 2.5 - 1e-6)),
        L = o.w / n;
      for (let i = 0; i <= n; i++)
        K.pipe('zaunpf', 'z', [-hw + i * L, 0, (h + 0.05) / 2], h + 0.05, 0.019, { seg: 8, cap: true });
      for (const s of [-1, 1]) {
        const x0 = s * (hw - 0.02),
          x1 = s * (hw - Math.min(0.9, L * 0.45));
        K.prism('zaunpf', 'y', -0.014, 0.014, [
          [x1 - 0.014, 0.02],
          [x1 + 0.014, 0.02],
          [x0 + 0.014, h * 0.72],
          [x0 - 0.014, h * 0.72],
        ]);
      }
      K.box('maschen', -hw, hw, 0.019, 0.021, 0.04, h - 0.01, 'z', { cast: false });
      for (const z of [0.07, h / 2, h - 0.04])
        K.box('zaunpf', -hw, hw, 0.021, 0.025, z, z + 0.004, 'x', { cast: false });
      K.col(-hw, hw, -0.03, 0.04, 0, h);
      K.fl('Garten', `Maschendrahtgeflecht ${Math.round(h * 100)} cm hoch, grün ummantelt`, m1(o.w), 'm');
      K.fl('Garten', 'Zaunpfosten Stahlrohr 38 mm, grün', n + 1, 'Stück');
      K.fl('Garten', 'Zaunstreben mit Schelle', 2, 'Stück');
      K.fl('Garten', 'Spanndraht mit Spannern', m1(o.w * 3), 'm');
      K.fl('Garten', 'Punktfundamente 30 × 30 × 60 cm', n + 3, 'Stück');
    } else if (id === 'stabmatte') {
      // rigid panels of 2.5 m between box posts
      const n = Math.max(1, Math.ceil(o.w / 2.5 - 1e-6)),
        L = o.w / n;
      for (let i = 0; i <= n; i++) {
        const x = -hw + i * L;
        K.box('anthrazit', x - 0.03, x + 0.03, -0.02, 0.02, 0, h + 0.06, 'z');
        K.box('anthrazit', x - 0.034, x + 0.034, -0.024, 0.024, h + 0.06, h + 0.07, 'x', { cast: false });
      }
      for (let i = 0; i < n; i++)
        K.box('stabmatte', -hw + i * L + 0.03, -hw + (i + 1) * L - 0.03, 0.02, 0.026, 0.05, h, 'z', { cast: false });
      K.col(-hw, hw, -0.03, 0.04, 0, h);
      K.fl('Garten', `Doppelstabmatten 6/5/6, 250 × ${Math.round(h * 100)} cm, anthrazit`, n, 'Stück');
      K.fl('Garten', 'Stabmattenpfosten 60 × 40 mm mit Klemmen', n + 1, 'Stück');
      K.fl('Garten', 'Punktfundamente 30 × 30 × 60 cm', n + 1, 'Stück');
    } else if (id === 'jaegerzaun') {
      // crossed half-round slats (a lattice of lozenges) on two rails between wooden posts, the tips free above the upper rail
      const n = felder(2),
        L = o.w / n,
        dx = (h - 0.06) / Math.tan((62 * Math.PI) / 180),
        sw = 0.04;
      for (let i = 0; i <= n; i++) {
        const x = -hw + i * L;
        K.box('holz', x - 0.045, x + 0.045, -0.09, 0, 0, h - 0.08, 'z');
      }
      for (const z of [0.2, h - 0.26]) K.box('moebel', -hw, hw, 0, 0.03, z, z + 0.06, 'x', { cast: false });
      let ns = 0;
      for (const [dir, y0] of [
        [1, 0.03],
        [-1, 0.05],
      ])
        for (let x = -hw - dx; x < hw + dx; x += 0.135) {
          const a = dir > 0 ? x : x + dx,
            b = dir > 0 ? x + dx : x,
            P = clipX(
              [
                [a, 0.06],
                [a + sw, 0.06],
                [b + sw, h - 0.03],
                [b + sw / 2, h],
                [b, h - 0.03],
              ],
              -hw,
              hw
            );
          if (!P) continue;
          K.prism('moebel', 'y', y0, y0 + 0.02, P, { cast: false });
          ns++;
        }
      K.col(-hw, hw, -0.09, 0.08, 0, h);
      K.fl('Garten', `Jägerzaun ${Math.round(h * 100)} cm, Kiefer kesseldruckimprägniert (Rolle)`, m1(o.w), 'm');
      K.holz('Garten', 'Zaunpfosten', [9, 9], h + 0.5, n + 1);
      K.fl('Garten', 'Einschlaghülsen oder Pfostenschuhe', n + 1, 'Stück');
      B.info = { latten: ns };
    } else if (id === 'lattenzaun') {
      // boards standing close on two rails, each cut on the slant at its top; posts behind
      const n = felder(1.8),
        L = o.w / n,
        bw = 0.095,
        fuge = 0.015,
        nb = Math.max(1, Math.floor((o.w + fuge) / (bw + fuge))),
        st = o.w / nb;
      for (let i = 0; i <= n; i++) {
        const x = -hw + i * L;
        K.box('holz', x - 0.045, x + 0.045, -0.09, 0, 0, h - 0.1, 'z');
      }
      for (const z of [0.22, h - 0.3]) K.box('moebel', -hw, hw, 0, 0.035, z, z + 0.07, 'x', { cast: false });
      for (let i = 0; i < nb; i++) {
        const x = -hw + i * st + (st - bw) / 2;
        K.prism('fassV', 'y', 0.035, 0.055, [
          [x, 0.05],
          [x + bw, 0.05],
          [x + bw, h - 0.035],
          [x, h],
        ]);
      }
      K.col(-hw, hw, -0.09, 0.06, 0, h);
      K.holz('Garten', 'Zaunlatten', [9.5, 2], h - 0.05, nb);
      K.holz('Garten', 'Zaunriegel', [7, 3.5], L, 2 * n);
      K.holz('Garten', 'Zaunpfosten', [9, 9], h + 0.5, n + 1);
      K.fl('Garten', 'Einschlaghülsen oder Pfostenschuhe', n + 1, 'Stück');
    } else if (id === 'koppelzaun') {
      // round posts, three rails of round wood on the fair side
      const n = Math.max(1, Math.ceil(o.w / 2.5 - 1e-6)),
        L = o.w / n;
      for (let i = 0; i <= n; i++) {
        const x = -hw + i * L;
        K.pipe('moebel', 'z', [x, -0.02, (h + 0.08) / 2], h + 0.08, 0.06, { seg: 10, cap: true });
      }
      for (const f of [0.3, 0.62, 0.93])
        for (let i = 0; i < n; i++)
          K.pipe('moebel', 'x', [-hw + (i + 0.5) * L, 0.075, h * f], L, 0.04, { seg: 8, cap: true });
      K.col(-hw, hw, -0.08, 0.09, 0, h);
      K.holz('Garten', 'Rundpfosten Ø 12 cm, gespitzt', [12, 12], h + 0.7, n + 1);
      K.holz('Garten', 'Riegel aus Rundholz Ø 8 cm', [8, 8], L, 3 * n);
      K.fl('Garten', 'Tellerkopfschrauben 8 × 160', 6 * n, 'Stück');
    } else if (id === 'weidenzaun') {
      // hazel stakes every 40 cm, willow rods woven round them: in front of one stake, behind the next – and the other way a row up
      const n = Math.max(2, Math.round(o.w / 0.4)),
        L = o.w / n,
        rh = 0.032,
        rows = Math.max(3, Math.floor((h - 0.05) / rh));
      for (let i = 0; i <= n; i++)
        K.pipe('stamm', 'z', [-hw + i * L, 0, (h + 0.04) / 2], h + 0.04, 0.02, { seg: 6, cap: true });
      for (let r = 0; r < rows; r++) {
        const z = 0.03 + r * rh;
        for (let i = 0; i <= n; i++) {
          const x = -hw + i * L,
            x0 = Math.max(-hw - 0.03, x - L / 2 - 0.02),
            x1 = Math.min(hw + 0.03, x + L / 2 + 0.02),
            y = (i + r) % 2 ? 0.028 : -0.028;
          K.box(r % 3 === 1 ? 'weide2' : 'weide1', x0, x1, y - 0.011, y + 0.011, z, z + rh - 0.006, 'x', {
            cast: r % 2 === 0,
          });
        }
      }
      K.col(-hw, hw, -0.05, 0.05, 0, h);
      K.fl(
        'Garten',
        'Weidenruten 2 m, frisch (Bund zu 50 Stück)',
        Math.max(1, Math.ceil((rows * o.w) / 1.7 / 50)),
        'Bund'
      );
      K.fl('Garten', 'Haselpfähle Ø 4 cm, gespitzt', n + 1, 'Stück');
      B.info = { ruten: Math.ceil((rows * o.w) / 1.7) };
    } else {
      // a gate: posts with caps, a stop, the leaves as doors. One leaf (Gartentor) or two (Einfahrtstor)
      const zwei = id === 'einfahrtstor',
        pw = zwei ? 0.14 : 0.1,
        ph = h + 0.18,
        spalt = 0.012,
        lw = zwei ? (o.w - 2 * pw - 3 * spalt) / 2 : o.w - 2 * pw - 2 * spalt;
      for (const s of [-1, 1]) {
        const x = s * (hw - pw / 2);
        K.box('holz', x - pw / 2, x + pw / 2, -pw / 2, pw / 2, 0, ph, 'z');
        K.box('moebel', x - pw / 2 - 0.012, x + pw / 2 + 0.012, -pw / 2 - 0.012, pw / 2 + 0.012, ph, ph + 0.025, 'x');
        K.box('beton', x - pw / 2 - 0.06, x + pw / 2 + 0.06, -pw / 2 - 0.06, pw / 2 + 0.06, 0, 0.03, 'x', {
          cast: false,
        });
        K.col(x - pw / 2, x + pw / 2, -pw / 2, pw / 2, 0, ph);
        // the pins of the strap hinges
        for (const z of [0.3, h - 0.22])
          K.pipe('stahl', 'z', [x - s * (pw / 2 + 0.006), -0.02, z], 0.07, 0.008, { seg: 6, cap: true });
      }
      // what the leaves close against: a stop on the latch post, or a drop-bolt stone in the middle of two leaves
      if (zwei) K.box('beton', -0.09, 0.09, -0.09, 0.09, 0, 0.035, 'x', { cast: false });
      else K.box('moebel', hw - pw - 0.006, hw - pw, 0.005, 0.03, 0.12, h - 0.05, 'z', { cast: false });
      const z0 = 0.07,
        leaf = (x, dir, key) => ({
          key,
          x,
          y: 0,
          dir,
          w: lw,
          z0,
          z1: h,
          sign: dir,
          glass: false,
          out: false,
          tor: true,
        });
      B.doors = zwei
        ? [leaf(-hw + pw + spalt, 1, 'a'), leaf(hw - pw - spalt, -1, 'b')]
        : [leaf(-hw + pw + spalt, 1, 'a')];
      const nl = Math.max(3, Math.round(lw / 0.115)) * (zwei ? 2 : 1);
      K.holz('Garten', 'Torpfosten', [pw * 100, pw * 100], ph + 0.8, 2);
      K.holz('Garten', 'Torlatten', [8.5, 2], h - z0, nl);
      K.holz('Garten', 'Torrahmen (Riegel und Strebe)', [7, 3.5], lw * 1.5, zwei ? 4 : 2);
      K.fl(
        'Garten',
        zwei
          ? 'Torbeschlag: vier Ladenbänder mit Kloben, Bodenriegel, Überwurf'
          : 'Torbeschlag: zwei Ladenbänder mit Kloben, Riegel',
        1,
        'Satz'
      );
      K.fl('Garten', 'Punktfundamente 30 × 30 × 60 cm', 2, 'Stück');
      B.info = { fluegel: zwei ? 2 : 1, licht: Math.round((o.w - 2 * pw) * 100) / 100 };
    }
  }
  // ------------------------------------------------ small things of the garden ------------------------------------------------
  function klein(K, T0, o) {
    const hw = o.w / 2,
      hd = o.d / 2,
      h = o.h,
      B = { zf: 0, zE: h, doors: [], RF: null, R: null, ver: 0 };
    if (T0.fl && GBMEHR.klein[T0.id]) return GBMEHR.klein[T0.id](K, T0, o, B) || B; // natur-wege: lies on the ground and builds itself
    if (T0.fl) return flaeche(K, T0, o, B);
    if (T0.gel) return GBGEL.baue(K, T0, o, B); // echt-bauen gelaende: gb_gelaende.js
    if (GBMEHR.klein[T0.id]) return GBMEHR.klein[T0.id](K, T0, o, B) || B; // natur: gb_mehr.js
    if (T0.id === 'ding') return B; // feat/einrichtung-draussen: a thing on its own – nothing built, the thing is its furnishing (B.innen)
    if (T0.id === 'wassertank') {
      // a caged tank on a stand of squared timbers, high enough for a watering can under the tap (local +y)
      const tw = o.w - 0.2,
        td = o.d - 0.2,
        z0 = 0.36,
        z1 = h - 0.14;
      K.phase(1, { stahl: 2, tank: 2, sack: 2, tomate: 2 }); // garten-aufbau: the stand; then tank, cage and tap
      K.teil('Kantholz', 'unten'); // echt-bauen werkplan (and the names below)
      for (const x of [-tw / 2 + 0.06, 0, tw / 2 - 0.06])
        K.box('holz', x - 0.05, x + 0.05, -td / 2, td / 2, 0, 0.24, 'y');
      K.teil('Kantholz', 'oben');
      for (const y of [-td / 2 + 0.06, td / 2 - 0.06])
        K.box('holz', -tw / 2, tw / 2, y - 0.05, y + 0.05, 0.24, 0.34, 'x');
      K.teil('Tank');
      K.box('stahl', -tw / 2, tw / 2, -td / 2, td / 2, 0.34, z0, 'x', { cast: false });
      K.box('tank', -tw / 2 + 0.03, tw / 2 - 0.03, -td / 2 + 0.03, td / 2 - 0.03, z0, z1, 'z');
      for (const s of [-1, 1]) {
        for (const z of [z0 + 0.02, (z0 + z1) / 2, z1 - 0.02]) {
          K.box('stahl', -tw / 2, tw / 2, s * (td / 2) - 0.01, s * (td / 2) + 0.01, z - 0.012, z + 0.012, 'x', {
            cast: false,
          });
          K.box('stahl', s * (tw / 2) - 0.01, s * (tw / 2) + 0.01, -td / 2, td / 2, z - 0.012, z + 0.012, 'y', {
            cast: false,
          });
        }
        for (const x of spread(-tw / 2, tw / 2, 0.2))
          K.box('stahl', x - 0.008, x + 0.008, s * (td / 2) - 0.008, s * (td / 2) + 0.008, z0, z1, 'z', {
            cast: false,
          });
        for (const y of spread(-td / 2, td / 2, 0.2))
          K.box('stahl', s * (tw / 2) - 0.008, s * (tw / 2) + 0.008, y - 0.008, y + 0.008, z0, z1, 'z', {
            cast: false,
          });
      }
      K.pipe('sack', 'z', [0, 0, z1 + 0.02], 0.05, 0.11, { cap: true });
      K.teil('Hahn');
      K.pipe('stahl', 'y', [0, td / 2 + 0.05, z0 + 0.08], 0.14, 0.025);
      K.box('tomate', -0.05, 0.05, td / 2 + 0.08, td / 2 + 0.1, z0 + 0.11, z0 + 0.15, 'x', { cast: false });
      K.col(-tw / 2, tw / 2, -td / 2, td / 2, 0, z1);
      const liter = Math.round((tw * td * 0.85 * 1000) / 100) * 100;
      K.holz('Garten', 'Podest (Kanthölzer)', [10, 10], td, 3);
      K.holz('Garten', 'Podest (Kanthölzer)', [10, 10], tw, 2);
      K.phase(2); // garten-aufbau
      K.fl('Garten', `IBC-Tank ${liter} l im Gitterkorb (gebraucht, lebensmittelecht)`, 1, 'Stück');
      K.fl('Garten', 'Auslaufhahn mit Schlauchanschluss, Zulauf vom Fallrohr', 1, 'Satz');
      B.info = { tank: liter };
    } else if (T0.id === 'gartenbank') {
      const bw = hw - 0.06;
      K.phase(2); // garten-aufbau: the seat's slats
      slat(K, -bw, bw, -0.08, 0.3, 0.45, { legs: false, tb: 'Sitzlatte' });
      K.phase(1); // garten-aufbau: the two side frames
      // v25-praxis: made of two cross-sections one can buy, 6 × 6 and 9 × 2.8 cm (there were five, two of them for 40 cm of timber each)
      for (const s of [-1, 1]) {
        const x = s * (bw - 0.03);
        K.teil('Seitenteil', s > 0 ? 'r' : 'l');
        K.box('moebel', x - 0.03, x + 0.03, 0.24, 0.3, 0, 0.622, 'z');
        K.box('moebel', x - 0.03, x + 0.03, -0.2, -0.14, 0, h, 'z');
        K.box('moebel', x - 0.03, x + 0.03, -0.14, 0.24, 0.362, 0.422, 'y', { cast: false });
        K.box('moebel', x - 0.045, x + 0.045, -0.14, 0.32, 0.622, 0.65, 'y', { cast: false });
      }
      K.phase(2); // garten-aufbau: the back's slats
      K.teil('Lehnenlatte');
      for (let i = 0; i < 3; i++)
        K.box('moebel', -bw, bw, -0.14, -0.112, 0.525 + i * 0.125, 0.615 + i * 0.125, 'x', { cast: false });
      K.col(-hw, hw, -0.22, 0.32, 0, 0.5);
      K.phase(1); // garten-aufbau
      K.holz('Garten', 'Bank: Pfosten hinten', [6, 6], h, 2);
      K.holz('Garten', 'Bank: Beine vorn', [6, 6], 0.62, 2);
      K.holz('Garten', 'Bank: Querhölzer unter dem Sitz', [6, 6], 0.38, 2);
      K.holz('Garten', 'Bank: Armlehnen', [9, 2.8], 0.46, 2);
      K.phase(2); // garten-aufbau
      K.holz('Garten', 'Bank: Latten für Sitz und Lehne', [9, 2.8], 2 * bw, 7);
    } else if (T0.id === 'schaukel') {
      // two A-frames of squared timber, a beam on top, the seats on ropes; it swings along local y
      const zb = h - 0.07,
        sp = hd - 0.05,
        seats = o.w >= 2.6 ? [-0.55, 0.55] : [0];
      K.phase(1, { stab: 2, moebel: 2 }); // garten-aufbau: the frame; then ropes and seats
      for (const s of [-1, 1]) {
        const x = s * (hw - 0.06);
        K.teil('Schrägstütze', s > 0 ? 'r' : 'l');
        for (const t of [-1, 1])
          K.prism('holz', 'x', x - 0.045, x + 0.045, [
            [t * sp - 0.05, 0],
            [t * sp + 0.05, 0],
            [t * 0.02 + 0.05, zb],
            [t * 0.02 - 0.05, zb],
          ]);
        K.teil('Querriegel', s > 0 ? 'r' : 'l');
        K.box('holz', x - 0.03, x + 0.03, -sp * 0.5, sp * 0.5, zb * 0.48, zb * 0.48 + 0.09, 'y', { cast: false });
        K.col(x - 0.08, x + 0.08, -sp, sp, 0, 1);
      }
      K.teil('Balken');
      K.box('holz', -hw, hw, -0.06, 0.06, zb - 0.02, h, 'x');
      for (const sx of seats) {
        K.teil('Schaukelsitz', seats.indexOf(sx));
        for (const t of [-1, 1]) K.pipe('stab', 'z', [sx + t * 0.2, 0, (zb + 0.5) / 2], zb - 0.5, 0.008, { seg: 5 });
        K.box('moebel', sx - 0.24, sx + 0.24, -0.08, 0.08, 0.47, 0.5, 'x');
      }
      K.holz('Garten', 'Schaukel: Schrägstützen', [9, 9], Math.hypot(sp, zb), 4);
      K.holz('Garten', 'Schaukel: Querriegel', [6, 9], sp, 2);
      K.holz('Garten', 'Schaukel: Balken', [12, 9], o.w, 1);
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Schaukelsitze mit Seil und Schaukelhaken', seats.length, 'Satz');
    } else if (T0.id === 'sandkasten') {
      K.phase(1, { sand: 2, bl_rot: 2, bl_blau: 2 }); // garten-aufbau: the box; then the sand
      for (const s of [-1, 1]) {
        K.teil('Bohle', s > 0 ? 'v' : 'h');
        K.box('moebel', -hw, hw, s > 0 ? hd - 0.04 : -hd, s > 0 ? hd : -hd + 0.04, 0, h, 'x');
        K.teil('Bohle', s > 0 ? 'r' : 'l');
        K.box('moebel', s > 0 ? hw - 0.04 : -hw, s > 0 ? hw : -hw + 0.04, -hd + 0.04, hd - 0.04, 0, h, 'y');
        // boards to sit on along the rim
        K.teil('Sitzbrett');
        K.box(
          'moebel',
          -hw - 0.04,
          hw + 0.04,
          s * hd - (s > 0 ? 0.1 : 0.04),
          s * hd + (s > 0 ? 0.04 : 0.1),
          h,
          h + 0.03,
          'x',
          { cast: false }
        );
        K.box(
          'moebel',
          s * hw - (s > 0 ? 0.1 : 0.04),
          s * hw + (s > 0 ? 0.04 : 0.1),
          -hd + 0.1,
          hd - 0.1,
          h,
          h + 0.03,
          'y',
          { cast: false }
        );
      }
      K.teil('Sand');
      K.box('sand', -hw + 0.04, hw - 0.04, -hd + 0.04, hd - 0.04, 0.02, h - 0.09, 'x', { cast: false });
      K.ball('sand', [-hw * 0.35, -hd * 0.25, h - 0.09], Math.min(hw, hd) * 0.32, 0.4);
      K.teil('Spielzeug');
      K.pipe('bl_rot', 'z', [hw * 0.4, hd * 0.3, h - 0.02], 0.14, 0.075, { r2: 0.055, cap: true });
      K.box('bl_blau', hw * 0.1, hw * 0.1 + 0.22, -hd * 0.5, -hd * 0.5 + 0.035, h - 0.09, h - 0.07, 'x', {
        cast: false,
      });
      K.col(-hw, hw, -hd, hd, 0, h);
      K.fl('Garten', 'Lärchenbohlen 4 cm', 2 * (o.w + o.d) * (h + 0.14));
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Spielsand 0/2, gewaschen', +((o.w - 0.08) * (o.d - 0.08) * (h - 0.11)).toFixed(2), 'm³');
      K.fl('Garten', 'Unkrautvlies unter dem Sand, Abdeckplane', o.w * o.d);
    } else if (T0.id === 'rosenbogen') {
      // two ladders of slim posts, an arch of two bands over them, roses climbing on both sides
      const R = hw - 0.05,
        zc = h - R - 0.03,
        pd = hd - 0.05;
      const arch = t => {
        const A = [];
        for (let i = 0; i <= 12; i++) A.push([Math.cos((i / 12) * Math.PI) * R, zc + Math.sin((i / 12) * Math.PI) * R]);
        for (let i = 12; i >= 0; i--)
          A.push([Math.cos((i / 12) * Math.PI) * (R - t), zc + Math.sin((i / 12) * Math.PI) * (R - t)]);
        return A;
      };
      K.phase(1, { blatt: 2, blattdunkel: 2, blatthell: 2, bl_rosa: 2, bl_weiss: 2, beetrose: 2 }); // garten-aufbau: arch; roses
      for (const s of [-1, 1]) {
        K.teil('Bogen', s > 0 ? 'v' : 'h');
        K.prism('trimw', 'y', s * pd - 0.02, s * pd + 0.02, arch(0.04));
        for (const t of [-1, 1]) {
          K.teil('Pfosten', (s > 0 ? 'v' : 'h') + (t > 0 ? 'r' : 'l'));
          K.box(
            'trimw',
            t * R - (t > 0 ? 0.04 : 0),
            t * R + (t > 0 ? 0 : 0.04),
            s * pd - 0.02,
            s * pd + 0.02,
            0,
            zc,
            'z'
          );
        }
      }
      K.teil('Sprosse', 'oben');
      for (let i = 1; i < 12; i += 2) {
        const a = (i / 12) * Math.PI,
          x = Math.cos(a) * (R - 0.02),
          z = zc + Math.sin(a) * (R - 0.02);
        K.box('trimw', x - 0.012, x + 0.012, -pd, pd, z - 0.012, z + 0.012, 'y', { cast: false });
      }
      K.teil('Sprosse', 'seite');
      for (const t of [-1, 1])
        for (let z = 0.3; z < zc; z += 0.35)
          K.box('trimw', t * (R - 0.02) - 0.012, t * (R - 0.02) + 0.012, -pd, pd, z - 0.012, z + 0.012, 'y', {
            cast: false,
          });
      // garten-pflanzen (V20s): two climbing roses in the picture of the day (gbau/gb_karten.js, the bed roses' drawings): up each post
      // from the ground, then along the bow – the cards follow it – where the canes meet over the middle; bare in winter
      let k = 0;
      for (const t of [-1, 1]) {
        K.teil('Rose', t > 0 ? 'r' : 'l');
        // up the post: pictures of their natural size one above the other (a stretched one has leaves the size of hands)
        for (let z = 0.02; z < zc - 0.1; z += 0.5)
          for (let q = 0; q < 2; q++)
            K.pflanze(
              'beetrose',
              [t * (R - 0.04) + (rnd(k, 31) - 0.5) * 0.14, (q - 0.5) * pd * 0.7, z],
              1.05,
              4100 + k++
            );
        // the bow from the post's top to the middle, in four pieces, each grown along it
        for (let i = 0; i < 4; i++) {
          const th = (Math.PI / 2) * (i / 4),
            x = t * Math.cos(th) * R,
            z = zc + Math.sin(th) * R,
            tg = [-t * Math.sin(th), 0, Math.cos(th)];
          K.pflanze('beetrose', [x, (rnd(k, 32) - 0.5) * pd * 0.8, z], 0.85, 4100 + k++, { auf: tg, quer: [0, 1, 0] });
        }
      }
      for (const t of [-1, 1]) K.col(t * R - 0.1, t * R + 0.1, -hd, hd, 0, zc);
      K.holz('Garten', 'Rosenbogen: Pfosten', [4, 4], zc, 4);
      K.fl('Garten', 'Rosenbogen: Bögen und Sprossen (Stahl oder gebogene Leisten)', 1, 'Satz');
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Kletterrosen im Container', 2, 'Stück');
    } else if (T0.id === 'fruehbeet') {
      // a box, high at the back and low at the front (local +y, towards the sun), glazed lids lying on the slope
      const zf = 0.25,
        n = Math.max(1, Math.round(o.w / 0.75)),
        lw = o.w / n;
      K.phase(1, { glas: 2, trimw: 2, erde: 3, blatthell: 3 }); // garten-aufbau: the box; the lids; soil and seedlings
      K.teil('Kastenbrett');
      K.box('moebel', -hw, hw, -hd, -hd + 0.03, 0, h, 'x');
      K.box('moebel', -hw, hw, hd - 0.03, hd, 0, zf, 'x');
      for (const s of [-1, 1])
        K.prism('moebel', 'x', s > 0 ? hw - 0.03 : -hw, s > 0 ? hw : -hw + 0.03, [
          [-hd + 0.03, 0],
          [hd - 0.03, 0],
          [hd - 0.03, zf],
          [-hd + 0.03, h],
        ]);
      K.teil('Erde');
      K.box('erde', -hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, 0.02, 0.12, 'x', { cast: false });
      K.teil('Pflanze');
      for (const x of spread(-hw + 0.15, hw - 0.15, 0.22))
        for (const y of spread(-hd + 0.18, hd - 0.18, 0.24))
          K.pflanze(
            'salat',
            [x, y, 0.12],
            0.6 * (wuchs('salat', Math.round(x * 97 + y * 31), 9) || 0.7),
            Math.round(x * 97 + y * 31)
          ); // natur-stauden: sizes
      for (let i = 0; i < n; i++) {
        const x0 = -hw + i * lw;
        K.teil('Deckfenster', i);
        K.prism('glas', 'x', x0 + 0.04, x0 + lw - 0.04, [
          [-hd, h + 0.012],
          [-hd, h + 0.02],
          [hd, zf + 0.02],
          [hd, zf + 0.012],
        ]);
        for (const x of [x0, x0 + lw - 0.04])
          K.prism('trimw', 'x', x, x + 0.04, [
            [-hd, h],
            [-hd, h + 0.035],
            [hd, zf + 0.035],
            [hd, zf],
          ]);
      }
      K.col(-hw, hw, -hd, hd, 0, h);
      K.fl('Garten', 'Lärchenbohlen 3 cm für den Kasten', o.w * (h + zf) + o.d * (h + zf));
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Frühbeetfenster (altes Fenster oder Stegplatte im Rahmen)', n, 'Stück');
    } else if (T0.id === 'grill') {
      // clinker walls on three sides, the fire tray between them, a grate above; with room, a worktop of larch beside
      const gw = o.w >= 1.5 ? Math.min(0.95, o.w - 0.6) : o.w,
        gx0 = -hw,
        gx1 = gx0 + gw;
      K.phase(1, { ofen: 2, glut: 2, stahl: 2, moebel: 2 }); // garten-aufbau: the walls; then tray, grate and worktop
      K.teil('Mauer');
      K.box('klinker', gx0, gx0 + 0.115, -hd, hd, 0, 0.85, 'z');
      K.box('klinker', gx1 - 0.115, gx1, -hd, hd, 0, 0.85, 'z');
      K.box('klinker', gx0 + 0.115, gx1 - 0.115, -hd, -hd + 0.115, 0, h, 'z');
      K.box('klinker', gx0 + 0.115, gx1 - 0.115, -hd + 0.115, hd, 0, 0.42, 'z');
      K.teil('Feuerwanne');
      // (v25-sinn: tray and grate lie in the joints of the side walls – they hung between them)
      K.box('ofen', gx0 + 0.105, gx1 - 0.105, -hd + 0.13, hd - 0.03, 0.55, 0.6, 'x', { cast: false });
      K.box('glut', gx0 + 0.16, gx1 - 0.16, -hd + 0.16, hd - 0.08, 0.6, 0.63, 'x', { cast: false });
      K.teil('Rost');
      for (let x = gx0 + 0.14; x < gx1 - 0.13; x += 0.035)
        K.box('stahl', x, x + 0.008, -hd + 0.125, hd - 0.02, 0.74, 0.748, 'y', { cast: false });
      for (const y of [-hd + 0.16, hd - 0.07])
        K.box('stahl', gx0 + 0.105, gx1 - 0.105, y, y + 0.012, 0.728, 0.74, 'x', { cast: false }); // v25-sinn
      if (o.w >= 1.5) {
        K.teil('Mauer');
        K.box('klinker', hw - 0.115, hw, -hd, hd, 0, 0.82, 'z');
        K.teil('Ablage');
        K.box('moebel', gx1, hw, -hd, hd, 0.82, 0.86, 'x');
      }
      K.col(-hw, hw, -hd, hd, 0, 0.9);
      K.fl(
        'Garten',
        'Klinker im Normalformat, frostfest, mit Mörtel',
        // v25-praxis: counted over the walls that stand there, as the steps do (the list had 166, the steps 220)
        Math.ceil(
          (((2 * o.d * 0.85 + (o.w >= 1.5 ? o.d * 0.82 : 0) + (gw - 0.23) * h) * 0.115 +
            (gw - 0.23) * (o.d - 0.115) * 0.42) /
            0.115) *
            4.8
        ) * 10,
        'Stück'
      );
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Grillrost und Feuerwanne aus Stahl', 1, 'Satz');
      if (o.w >= 1.5) K.fl('Garten', 'Lärchenbohlen 4 cm für die Ablage', +((hw - gx1) * o.d).toFixed(2)); // v25-praxis
      K.phase(1); // garten-aufbau
      K.fl('Garten', 'Fundament aus Schotter und Beton, frostfrei 80 cm tief', +(o.w * o.d * 0.8).toFixed(2), 'm³'); // v25-praxis: the pit of the steps
    } else if (T0.id === 'insektenhotel') {
      // a box with a little roof on a post, its front (local +y) full of nesting places
      const z0 = h - 0.75,
        bw = hw - 0.04,
        cw = bw - 0.02;
      K.phase(1, { moebel: 2, scheitend: 2, stroh: 2, ton: 2, dach_pappe: 2 }); // garten-aufbau: post; box
      K.teil('Pfosten');
      K.box('holz', -0.045, 0.045, -0.045, 0.045, 0, z0, 'z');
      K.teil('Kasten');
      K.box('moebel', -bw, bw, -0.14, 0.14, z0, z0 + 0.02, 'x');
      for (const s of [-1, 1])
        K.box('moebel', s > 0 ? bw - 0.02 : -bw, s > 0 ? bw : -bw + 0.02, -0.14, 0.14, z0 + 0.02, z0 + 0.56, 'z');
      K.box('moebel', -bw, bw, -0.14, -0.12, z0 + 0.02, z0 + 0.56, 'x');
      K.teil('Füllung');
      [
        ['scheitend', 0, 0],
        ['stroh', 1, 0],
        ['ton', 0, 1],
        ['scheitend', 1, 1],
      ].forEach(([m, i, j]) =>
        K.box(
          m,
          -bw + 0.02 + i * cw + 0.006,
          -bw + 0.02 + (i + 1) * cw - 0.006,
          -0.12,
          0.13,
          z0 + 0.03 + j * 0.265,
          z0 + 0.283 + j * 0.265,
          'y',
          { cast: false }
        )
      );
      // natur-insekten: what lives there needs doors – reeds standing out of their field, rows of holes in wood and clay (Falko: „liebevoll … und
      // detailliert“). The dark of a hole is the roofing felt's: no material and no draw call more
      K.teil('Löcher');
      const zuf = q => {
          const s = Math.sin(q * 127.1 + 3.7) * 43758.5453;
          return s - Math.floor(s);
        },
        loch = (x, y, z, r) => K.pipe('dach_pappe', 'y', [x, y, z], 0.002, r, { seg: 6, cap: true, cast: false }),
        feld = (i, j) => [-bw + 0.026 + i * cw, z0 + 0.03 + j * 0.265];
      {
        const [x0, z1] = feld(1, 0),
          // (a wide box is filled with thicker reeds)
          r = cw > 0.36 ? 0.0145 : 0.0115,
          n = Math.floor((cw - 0.012) / (2 * r)),
          hoch = Math.floor((0.253 - 2 * r) / (1.98 * r)) + 1;
        for (let k = 0; k < hoch; k++)
          for (let q = 0; q < n - (k % 2); q++) {
            const l = 0.008 + 0.012 * zuf(q + k * 31),
              x = x0 + (cw - 0.012 - 2 * r * n) / 2 + r * (1 + (k % 2)) + q * 2 * r,
              z = z1 + r + k * r * 1.98;
            K.pipe('stroh', 'y', [x, 0.13 + l / 2, z], l, r * (0.86 + 0.14 * zuf(q * 7 + k)), {
              seg: 7,
              cap: true,
              cast: false,
            });
            loch(x, 0.131 + l, z, r * (0.42 + 0.2 * zuf(q * 3 + k * 5)));
          }
      }
      for (const [i, j, art] of [
        [0, 0, 1],
        [1, 1, 2],
        [0, 1, 0],
      ]) {
        const [x0, z1] = feld(i, j),
          n = Math.max(3, Math.round((cw - 0.012) / (art ? 0.042 : 0.055))),
          m = art ? 6 : 4;
        for (let k = 0; k < m; k++)
          for (let q = 0; q < n; q++) {
            // (bored by hand: two to nine millimetres, no two rows alike; the clay's in even rows)
            const s = q + k * 17 + art * 97,
              w = art ? 0.3 : 0.08;
            loch(
              x0 + ((q + 0.5 + (zuf(s) - 0.5) * w) / n) * (cw - 0.012),
              0.131,
              z1 + ((k + 0.5 + (zuf(s + 9) - 0.5) * w) / m) * 0.253,
              art ? 0.0022 + 0.0034 * zuf(s + 5) : 0.0055
            );
          }
      }
      K.teil('Zwischenboden');
      K.box('moebel', -bw + 0.02, bw - 0.02, -0.12, 0.14, z0 + 0.283, z0 + 0.295, 'x', { cast: false });
      K.teil('Dach');
      K.prism('dach_pappe', 'x', -bw - 0.05, bw + 0.05, [
        [-0.2, z0 + 0.56],
        [0.2, z0 + 0.56],
        [0.2, z0 + 0.6],
        [0, z0 + 0.74],
        [-0.2, z0 + 0.6],
      ]);
      K.col(-bw, bw, -0.15, 0.15, 0, h);
      K.holz('Garten', 'Pfosten', [9, 9], z0 + 0.6, 1);
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Insektenhotel: Bretter, Hartholzklötze mit Bohrlöchern 2–9 mm, Schilfhalme, Lehm', 1, 'Satz');
    } else if (T0.id === 'holzdeck') {
      // joists 6/12 on point foundations, larch boards 28 mm across them, fascia boards around; level also on a slope
      // echt-bauen gelaende: every joist lies on something – from 28 cm on bearers 6/12 over the rows of foundations; a lower deck has
      // no room for two layers of timber: a concrete slab on ballast under every joist
      const nj = Math.max(2, Math.ceil(o.w / 0.5) + 1),
        hoch = h >= 0.28,
        fx = hoch
          ? spread(-hw + 0.15, hw - 0.15, 1.4)
          : Array.from({ length: nj }, (_, i) => Math.max(-0.5, Math.min(0.5, -0.5 + i / (nj - 1))) * (o.w - 0.26)),
        fy = spread(-hd + 0.15, hd - 0.15, 1.4),
        zj = Math.max(0.01, h - 0.148),
        zf = Math.max(0.01, h - (hoch ? 0.268 : 0.148));
      K.phase(2, { beton: 1, boden: 3 }); // garten-aufbau: the joists; their footings before, the boards after
      K.teil('Deckbalken');
      for (let i = 0; i < nj; i++) {
        const x = -hw + 0.05 + (i * (o.w - 0.1)) / (nj - 1);
        K.box('holz', x - 0.03, x + 0.03, -hd + 0.025, hd - 0.025, zj, h - 0.028, 'y', {
          cast: false,
        });
      }
      if (hoch) K.teil('Unterzug');
      if (hoch)
        for (const y of fy)
          K.box('holz', -hw + 0.03, hw - 0.03, y - 0.03, y + 0.03, zf, h - 0.148, 'x', {
            cast: false,
            wk: 'tragbalken',
          });
      K.teil('Fundament');
      for (const x of fx)
        for (const y of fy)
          K.box('beton', x - 0.12, x + 0.12, y - 0.12, y + 0.12, -0.05, zf, 'z', {
            cast: false,
          });
      K.teil('Terrassendiele');
      K.box('boden', -hw, hw, -hd, hd, h - 0.028, h, 'x');
      K.teil('Blende');
      for (const s of [-1, 1]) {
        K.box(
          'boden',
          -hw,
          hw,
          s > 0 ? hd - 0.022 : -hd,
          s > 0 ? hd : -hd + 0.022,
          Math.max(0, h - 0.17),
          h - 0.028,
          'x',
          { cast: false }
        );
        K.box(
          'boden',
          s > 0 ? hw - 0.022 : -hw,
          s > 0 ? hw : -hw + 0.022,
          -hd + 0.022,
          hd - 0.022,
          Math.max(0, h - 0.17),
          h - 0.028,
          'y',
          { cast: false }
        );
      }
      K.walk(-hw, hw, -hd, hd, h);
      if (h > 0.24) {
        K.teil('Trittstufe');
        K.box('boden', -0.5, 0.5, hd, hd + 0.3, 0, h / 2, 'x');
        K.walk(-0.5, 0.5, hd, hd + 0.3, h / 2);
      }
      K.holz('Garten', 'Unterkonstruktion', [6, 12], o.d, nj);
      if (hoch) K.holz('Garten', 'Tragbalken', [6, 12], o.w, fy.length); // echt-bauen gelaende
      K.phase(3); // garten-aufbau
      K.fl('Garten', 'Dielen Lärche 28 mm', o.w * o.d);
      K.phase(1); // garten-aufbau
      if (hoch)
        K.fl('Garten', 'Punktfundamente (Schraubfundament oder Beton im Schalrohr)', fx.length * fy.length, 'Stück');
      else {
        K.fl('Garten', 'Betonplatten als Auflager auf Schotter', fx.length * fy.length, 'Stück');
        K.fl('Garten', 'Schotter 0/32, verdichtet', Math.round(o.w * o.d * 0.12 * 100) / 100, 'm³');
      }
      B.top = h;
      B.terrasse = true;
    } else if (T0.id === 'hochbeet') {
      // larch planks 4 cm on corner posts, a rim board to sit on, soil to a hand below the rim; lettuce, herbs, two tomatoes
      K.phase(1, { erde: 2, stab: 3, blatt: 3, blattdunkel: 3, blatthell: 3, tomate: 3 }); // garten-aufbau
      for (const s of [-1, 1]) {
        K.teil('Bohle', s > 0 ? 'v' : 'h');
        K.box('moebel', -hw, hw, s > 0 ? hd - 0.04 : -hd, s > 0 ? hd : -hd + 0.04, 0, h, 'x');
        K.teil('Bohle', s > 0 ? 'r' : 'l');
        K.box('moebel', s > 0 ? hw - 0.04 : -hw, s > 0 ? hw : -hw + 0.04, -hd + 0.04, hd - 0.04, 0, h, 'y');
        // (v25-praxis: the posts stand inside the planks – they stood half in them)
        K.teil('Eckpfosten');
        for (const t of [-1, 1])
          K.box(
            'holz',
            s > 0 ? hw - 0.11 : -hw + 0.04,
            s > 0 ? hw - 0.04 : -hw + 0.11,
            t > 0 ? hd - 0.11 : -hd + 0.04,
            t > 0 ? hd - 0.04 : -hd + 0.11,
            0,
            h - 0.02,
            'z'
          );
        // v25-praxis: wet soil pushes with half a tonne against a long side: planks of 4 cm need a post at least every 1.25 m, else they belly out
        const nm = o.w > 1.6 ? Math.ceil(o.w / 1.25) : 1;
        K.teil('Mittelpfosten');
        for (let i = 1; i < nm; i++) {
          const x = -hw + (i * o.w) / nm;
          K.box(
            'holz',
            x - 0.035,
            x + 0.035,
            s > 0 ? hd - 0.11 : -hd + 0.04,
            s > 0 ? hd - 0.04 : -hd + 0.11,
            0,
            h - 0.02,
            'z'
          );
        }
        if (s > 0) K.holz('Garten', 'Mittelpfosten', [7, 7], h - 0.02, 2 * (nm - 1));
      }
      K.teil('Randbrett');
      for (const s of [-1, 1]) {
        K.box(
          'moebel',
          -hw - 0.03,
          hw + 0.03,
          s > 0 ? hd - 0.07 : -hd - 0.03,
          s > 0 ? hd + 0.03 : -hd + 0.07,
          h,
          h + 0.03,
          'x'
        );
        K.box(
          'moebel',
          s > 0 ? hw - 0.07 : -hw - 0.03,
          s > 0 ? hw + 0.03 : -hw + 0.07,
          -hd + 0.07,
          hd - 0.07,
          h,
          h + 0.03,
          'y'
        );
      }
      K.teil('Erde');
      K.box('erde', -hw + 0.04, hw - 0.04, -hd + 0.04, hd - 0.04, h - 0.5, h - 0.07, 'x', { cast: false });
      K.teil('Pflanze');
      const xs = spread(-hw + 0.28, hw - 0.28, 0.34);
      xs.forEach((x, i) => {
        if (i === 0 || i === xs.length - 1) kuebelFree(K, x, 0, h - 0.07, 'tomate');
        else
          for (const y of spread(-hd + 0.22, hd - 0.22, 0.3)) {
            const art = i % 2 ? 'salat' : i % 4 ? 'zwiebel' : 'erdbeere',
              n = Math.round(x * 97 + y * 31) + i,
              gr = wuchs(art, n, 5); // natur-stauden
            if (gr) K.pflanze(art, [x + (rnd(n, 73) - 0.5) * 0.05, y + (rnd(n, 79) - 0.5) * 0.06, h - 0.07], gr, n);
          }
      });
      K.col(-hw, hw, -hd, hd, 0, h);
      K.fl('Garten', 'Lärchenbohlen 4 cm', 2 * (o.w + o.d) * h);
      K.holz('Garten', 'Eckpfosten', [7, 7], h - 0.02, 4);
      // v25-praxis: the list buys what the steps use: the rim, the membrane, and only the upper 43 cm of soil – below lie branches, turf and leaves of one's own
      K.holz('Garten', 'Randbrett', [10, 3], o.w + 0.06, 2);
      K.holz('Garten', 'Randbrett', [10, 3], o.d - 0.14, 2);
      K.fl('Garten', 'Noppenbahn für die Innenseiten', 2 * (o.w + o.d) * h);
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Erde und reifer Kompost', Math.ceil((o.w - 0.08) * (o.d - 0.08) * 4.3) / 10, 'm³');
      K.fl('Garten', 'Wühlmausgitter unter dem Beet', o.w * o.d);
      B.top = h + 0.03;
    } else if (T0.id === 'kompost') {
      const n = Math.max(1, Math.round(o.w)),
        cw = o.w / n;
      K.phase(1, {
        moebel: 2,
        erde: 3,
        laub: 3,
        blatthell: 3,
        halm: 3,
        halmgras: 3,
        tomate: 3,
        zitrone: 3,
        orange: 3,
        bl_weiss: 3,
      }); // garten-aufbau: posts; slats; first filling
      for (let i = 0; i <= n; i++) {
        const x = -hw + i * cw;
        K.teil('Pfosten');
        for (const y of [-hd + 0.035, hd - 0.035]) K.box('holz', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, h, 'z');
        K.teil('Latte', 'q' + i);
        for (let z = 0.06; z < h - 0.05; z += 0.14)
          K.box('moebel', x - 0.012, x + 0.012, -hd + 0.07, hd - 0.07, z, z + 0.1, 'y', { cast: false });
      }
      for (let z = 0.06; z < h - 0.05; z += 0.14) {
        K.teil('Latte', 'h');
        K.box('moebel', -hw, hw, -hd, -hd + 0.024, z, z + 0.1, 'x', { cast: false });
        K.teil('Latte', 'v');
        if (z < h * 0.55) K.box('moebel', -hw, hw, hd - 0.024, hd, z, z + 0.1, 'x', { cast: false });
      }
      for (let i = 0; i < n; i++) {
        const x0 = -hw + i * cw + 0.05,
          x1 = x0 + cw - 0.1;
        K.teil('Füllung', i);
        if (i === n - 1 && n > 1) K.box('erde', x0, x1, -hd + 0.05, hd - 0.05, 0, h * 0.45, 'x', { cast: false });
        else {
          // natur-szenen: a heap as it lies there – lumps of leaves, soil and grass cuttings, higher in the middle, kitchen scraps on it;
          // the pumpkin (garten-pflanzen) creeps along its rim instead of standing on top like a figure
          K.box('erde', x0, x1, -hd + 0.05, hd - 0.05, 0, h * 0.34, 'x', { cast: false });
          const cx = (x0 + x1) / 2,
            lx = (x1 - x0) / 2,
            ly = hd - 0.05,
            hoch = e => h * (0.64 - 0.36 * e * e);
          for (let q = 0; q < 34; q++) {
            const a = q * 2.4 + i,
              e = Math.sqrt((q + 0.2) / 34),
              r = 0.1 + rnd(q, 71 + i) * 0.055;
            K.ball(
              ['laub', 'erde', 'laub', 'halm', 'erde', 'laub', 'erde', 'halmgras'][(q * 5) % 8],
              [cx + Math.cos(a) * e * (lx - r), Math.sin(a) * e * (ly - r), hoch(e) - r * 0.4],
              r,
              0.55 + rnd(q, 72) * 0.25,
              1,
              { knorrig: 300 + i * 40 + q, s: [1 + rnd(q, 73) * 0.45, 0.9 + rnd(q, 74) * 0.3], rot: a }
            );
          }
          ['tomate', 'zitrone', 'bl_weiss', 'orange', 'blatthell', 'bl_weiss', 'tomate'].forEach((m, q) => {
            const a = q * 2.1 + 0.6,
              e = 0.25 + 0.4 * rnd(q, 75);
            K.ball(
              m,
              [cx + Math.cos(a) * e * lx, Math.sin(a) * e * ly, hoch(e) + 0.015],
              0.03 + rnd(q, 76) * 0.012,
              0.55,
              1,
              {
                knorrig: 480 + q,
                s: [1.3, 0.9],
                rot: a * 3,
                cast: false,
              }
            );
          });
          for (const [px, py, k] of [
            [0.78, 0.62, 5],
            [0.35, 0.8, 6],
            [0.86, 0.05, 8],
          ])
            K.pflanze('kuerbis', [cx + px * lx, py * ly, hoch(0.9) - 0.02], 0.42, k);
        }
      }
      K.col(-hw, hw, -hd, hd, 0, h);
      K.holz('Garten', 'Pfosten', [7, 7], h, 2 * (n + 1));
      K.phase(2); // garten-aufbau
      K.holz('Garten', 'Latten', [10, 2.4], o.w, Math.round(h / 0.14) + Math.round((h * 0.55) / 0.14));
      K.holz('Garten', 'Latten', [10, 2.4], o.d, Math.round(h / 0.14) * (n + 1));
    } else if (T0.id === 'feuerstelle') {
      const R = Math.min(hw, hd);
      K.phase(1, { asche: 2, scheit: 2, glut: 2, stamm: 2, scheitend: 2 }); // garten-aufbau: bed and ring; the rest
      K.teil('Kiesbett');
      K.pipe('kies', 'z', [0, 0, 0.02], 0.04, R, { cap: true, seg: 28, uvm: 1 });
      K.teil('Asche');
      K.pipe('asche', 'z', [0, 0, 0.05], 0.04, 0.5, { cap: true, seg: 18 });
      K.teil('Stein');
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * Math.PI * 2;
        // (garten-realismus, V21d) field stones, each its own rounded shape, a little in and out of the ring
        K.ball(
          'ofenstein',
          [Math.cos(a) * (0.62 + (rnd(i, 51) - 0.5) * 0.05), Math.sin(a) * (0.62 + (rnd(i, 51) - 0.5) * 0.05), 0.1],
          0.14 + ((i * 5) % 3) * 0.015,
          0.7 + rnd(i, 52) * 0.15,
          1,
          { knorrig: i + 60, s: [1 + rnd(i, 53) * 0.25, 0.85 + rnd(i, 54) * 0.2], rot: a + (rnd(i, 55) - 0.5) }
        );
      }
      // natur-aussen: a fire laid as one lays it – split logs leaning together, bark outside, bright wood inside, their heads charred, sticks
      // across under them; embers on the ash (gg/gg_feuer.js shows them only while it burns)
      for (let i = 0; i < 7; i++) {
        const x = { ph: 2, bt: 'Scheit', bg: String(i) },
          a = ((i + 0.5 * (rnd(i, 61) - 0.5)) / 7) * Math.PI * 2,
          u = [Math.cos(a), Math.sin(a)],
          f = 0.31 + rnd(i, 62) * 0.08,
          q = 1.4 * (rnd(i, 64) - 0.5),
          von = [u[0] * f, u[1] * f, 0.1],
          bis = [-u[0] * 0.05 - u[1] * q * 0.05, -u[1] * 0.05 + u[0] * q * 0.05, 0.43 + rnd(i, 63) * 0.13],
          am = (t, aus) => von.map((v, k) => v + (bis[k] - v) * t + (k < 2 ? u[k] * aus : aus * 0.6)),
          d = 0.082 + rnd(i, 65) * 0.026;
        K.stab('scheitend', am(0, 0), am(0.96, 0), [d, d], Object.assign({ rund: 3 }, x));
        K.stab('scheit', am(0.012, 0.015), am(0.9, 0.015), [d * 0.84, d * 0.84], Object.assign({ rund: 6 }, x));
        K.stab('sack', am(0.66, 0.005), am(1, 0.005), [d * 1.02, d * 1.02], Object.assign({ rund: 5 }, x));
        const w = a + 0.7 + rnd(i, 66),
          l = 0.17 + rnd(i, 67) * 0.09,
          z = 0.085 + 0.014 * i;
        K.stab(
          'stab',
          [Math.cos(w) * l, Math.sin(w) * l, z],
          [-Math.cos(w) * l * 0.8, -Math.sin(w) * l * 0.8, z + 0.02],
          [0.015, 0.015],
          Object.assign({ rund: 5 }, x)
        );
      }
      K.teil('Glut');
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4,
          e = 0.19 * Math.sqrt((i + 0.3) / 15);
        K.ball('glut', [Math.cos(a) * e, Math.sin(a) * e, 0.082], 0.034 + rnd(i, 68) * 0.018, 0.7, 0, {
          knorrig: i + 80,
          s: [1.25, 1],
          rot: a,
        });
      }
      // stumps to sit on, a stack of wood at hand
      const ns = R > 1.8 ? 5 : 4;
      for (let i = 0; i < ns; i++) {
        const a = Math.PI * (0.15 + (i * 1.7) / ns),
          x = Math.cos(a) * (R - 0.4),
          y = Math.sin(a) * (R - 0.4);
        K.teil('Sitzklotz', i);
        K.pipe('stamm', 'z', [x, y, 0.21], 0.42, 0.19, { cap: false, seg: 12 });
        K.pipe('scheitend', 'z', [x, y, 0.425], 0.01, 0.19, { cap: true, seg: 12 });
        K.col(x - 0.19, x + 0.19, y - 0.19, y + 0.19, 0, 0.42);
      }
      // (natur-aussen: split logs of 33 cm in a heap, their bright ends to the seats)
      K.teil('Holzstapel');
      for (let r = 0, j = 0; r < 4; r++)
        for (let c = 0; c < 6 - r; c++, j++) {
          const q = 0.047 + rnd(j, 71) * 0.012,
            x = R - 0.72 + r * 0.053 + c * 0.106 + (rnd(j, 72) - 0.5) * 0.012,
            y = -R + 0.42 + (rnd(j, 73) - 0.5) * 0.05,
            z = 0.02 + q + r * 0.087,
            seg = [4, 6, 3, 5][j % 4],
            rot = rnd(j, 74) * 6.28;
          K.pipe('scheit', 'y', [x, y, z], 0.33, q, { seg, rot });
          for (const e of [-1, 1])
            K.pipe('scheitend', 'y', [x, y + e * 0.1655, z], 0.006, q * 0.98, { seg, rot, cap: true });
        }
      K.col(-0.7, 0.7, -0.7, 0.7, 0, 0.3);
      K.fl('Garten', 'Feldsteine für den Ring', 13, 'Stück');
      K.fl('Garten', 'Kies 8/16, 5 cm', Math.PI * R * R);
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Sitzklötze (Stammabschnitte 40 cm)', ns, 'Stück');
      B.top = 0.5;
    } else if (T0.id === 'badezuber') {
      // the tub stands at the back left, its stove beside it, the steps in front (local +y)
      const r = Math.min(hd - 0.45, hw - 0.45, 1.1),
        cx = -hw + r + 0.1,
        cy = -hd + r + 0.1;
      K.phase(1, { wasser: 2 }); // garten-aufbau: the tub; its water comes last
      K.teil('Fass');
      K.pipe('moebel', 'z', [cx, cy, h / 2 + 0.03], h, r, { cap: true, seg: 28 });
      for (const z of [0.25, h - 0.18]) K.pipe('stahl', 'z', [cx, cy, z], 0.035, r + 0.008, { seg: 28 });
      K.pipe('moebel', 'z', [cx, cy, h + 0.03], 0.04, r + 0.03, { r2: r + 0.03, cap: true, seg: 28 });
      K.teil('Wasser');
      K.pipe('wasser', 'z', [cx, cy, h + 0.035], 0.035, r - 0.07, { cap: true, seg: 28 });
      // the stove beside the tub: fed from outside, two pipes carry the water through it; its flue with a rain cap
      K.phase(2); // garten-aufbau: stove, flue and steps
      const sx = cx + r + 0.32;
      K.teil('Ofen');
      K.box('ofen', sx - 0.2, sx + 0.2, cy - 0.28, cy + 0.28, 0.12, 0.72, 'z');
      for (const y of [-0.2, 0.2])
        K.box('ofen', sx - 0.18, sx + 0.18, cy + y - 0.03, cy + y + 0.03, 0, 0.12, 'z', { cast: false });
      K.box('glut', sx - 0.12, sx + 0.12, cy + 0.28, cy + 0.286, 0.2, 0.42, 'z', { cast: false });
      K.teil('Wasserrohr');
      for (const z of [0.3, 0.6]) K.pipe('stahl', 'x', [sx - 0.26, cy, z], 0.16, 0.03);
      K.teil('Ofenrohr');
      K.pipe('ofen', 'z', [sx, cy, 1.45], 1.5, 0.06);
      K.pipe('ofen', 'z', [sx, cy, 2.23], 0.03, 0.04, { r2: 0.12, cap: true });
      // (v25-sinn: the straps of the cap)
      for (const d of [-0.05, 0.05]) K.pipe('ofen', 'z', [sx + d, cy, 2.19], 0.062, 0.008, { seg: 5, cast: false });
      // two steps in front
      const y0 = cy + r + 0.02;
      K.teil('Stufe');
      K.box('boden', cx - 0.4, cx + 0.4, y0, y0 + 0.3, 0, 0.52, 'x');
      K.box('boden', cx - 0.4, cx + 0.4, y0 + 0.3, y0 + 0.6, 0, 0.26, 'x');
      K.walk(cx - 0.4, cx + 0.4, y0, y0 + 0.3, 0.52);
      K.walk(cx - 0.4, cx + 0.4, y0 + 0.3, y0 + 0.6, 0.26);
      K.col(cx - r, cx + r, cy - r, cy + r, 0, h + 0.05);
      K.col(sx - 0.22, sx + 0.22, cy - 0.3, cy + 0.3, 0, 0.75);
      const liter = Math.PI * (r - 0.07) ** 2 * (h - 0.2) * 1000;
      K.phase(1); // garten-aufbau
      K.fl(
        'Garten',
        `Badefass Ø ${Math.round(r * 20) * 10} cm aus Lärche oder Fichte, etwa ${Math.round(liter / 100) * 100} l`,
        1,
        'Stück'
      );
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Außenofen aus Edelstahl mit Ofenrohr', 1, 'Stück');
      K.fl('Garten', 'Treppe, Abdeckung', 1, 'Satz');
      B.top = 2.25;
      B.info = { liter };
    } else if (T0.id === 'sitzplatz') {
      K.phase(1, { moebel: 2, ton: 2, blatthell: 2 }); // garten-aufbau: the gravel bed; then table and benches
      K.teil('Kiesbett');
      K.box('kies', -hw, hw, -hd, hd, 0, 0.035, 'x', { cast: false });
      B.zf = 0.035;
      INNEN.sitz(K, o, B);
      for (let i = K.L.length - 1; i >= 0; i--) if (K.L[i].kat === 'Ausstattung') K.L.splice(i, 1);
      B.top = 0.8;
      K.fl('Garten', 'Kies 8/16, 5 cm', o.w * o.d);
      K.fl('Garten', 'Einfassung aus Randsteinen oder Stahlband', 2 * (o.w + o.d), 'm');
      K.phase(2); // garten-aufbau
      K.fl('Garten', 'Tisch und zwei Bänke aus Bohlen', 1, 'Satz');
    } else if (T0.id === 'dusche') {
      // a slatted screen on two sides, the shower post with arm and rose, a black water bag on the post, a grate to stand on
      const zt = Math.min(1.9, h - 0.25);
      K.phase(1, { fassH: 2, moebel: 2, stahl: 3, sack: 3 }); // garten-aufbau: the posts; screen and grate; the shower
      for (const [x, y] of [
        [-hw + 0.045, -hd + 0.045],
        [hw - 0.045, -hd + 0.045],
        [-hw + 0.045, hd - 0.045],
      ]) {
        K.teil('Pfosten');
        K.box('holz', x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, zt + 0.05, 'z');
      }
      for (let z = 0.25; z < zt; z += 0.11) {
        K.teil('Latte', 'h');
        K.box('fassH', -hw, hw, -hd, -hd + 0.022, z, z + 0.08, 'x', { cast: false });
        K.teil('Latte', 'l');
        K.box('fassH', -hw, -hw + 0.022, -hd, hd, z, z + 0.08, 'y', { cast: false });
      }
      K.teil('Brausepfosten');
      K.box('holz', hw - 0.09, hw, -hd + 0.09, -hd + 0.18, 0, h, 'z');
      K.teil('Brause');
      K.pipe('stahl', 'x', [hw - 0.32, -hd + 0.135, h - 0.06], 0.5, 0.012);
      K.pipe('stahl', 'z', [hw - 0.56, -hd + 0.135, h - 0.09], 0.04, 0.07, { r2: 0.02, cap: true });
      K.teil('Wassersack');
      K.box('sack', hw - 0.14, hw - 0.09, -hd + 0.02, -hd + 0.34, h - 0.75, h - 0.25, 'z', { cast: false });
      // (v25-sinn: along y – the slats lie across the two bearers)
      slat(K, -hw + 0.12, hw - 0.12, -hd + 0.12, hd - 0.12, 0.07, {
        legs: false,
        along: 'y',
        m: 'moebel',
        tb: 'Rostlatte',
      });
      K.teil('Rostholz');
      for (const y of [-hd + 0.2, hd - 0.2])
        K.box('moebel', -hw + 0.12, hw - 0.12, y - 0.03, y + 0.03, 0, 0.045, 'x', { cast: false });
      K.walk(-hw + 0.1, hw - 0.1, -hd + 0.1, hd - 0.1, 0.07);
      K.col(-hw, hw, -hd - 0.01, -hd + 0.04, 0, zt);
      K.col(-hw - 0.01, -hw + 0.04, -hd, hd, 0, zt);
      K.holz('Garten', 'Pfosten', [9, 9], h, 4);
      K.phase(2); // garten-aufbau
      K.holz('Garten', 'Latten', [8, 2.2], o.w, Math.round((zt - 0.25) / 0.11));
      K.holz('Garten', 'Latten', [8, 2.2], o.d, Math.round((zt - 0.25) / 0.11));
      K.phase(3); // garten-aufbau
      K.fl('Garten', 'Solardusche (Sack oder Tank 20–35 l), Brausearm', 1, 'Satz');
    }
    return B;
  }
  // ------------------------------------------------------------- the whole -------------------------------------------------------------
  function build(typ, opts) {
    const T0 = GBKAT.typ(typ),
      o0 = GBKAT.opts(typ, opts);
    if (!T0 || !o0) return null;
    // echt-bauen baukasten: put together from single parts
    if (T0.id === 'frei') return GBFREI.baue(ctx(), T0, o0);
    if (GBMEHR.ganz[T0.id]) return GBMEHR.ganz[T0.id](ctx(), T0, o0); // natur: gb_mehr.js
    // echt-bauen: a winter garden or a room at a gable – a saddle roof under the house's verge, ridge below ridge (gbau/gb_wg.js: every
    // timber, its own step-by-step plan)
    if (o0.form === 'giebel' && GBWG.TYPEN.has(T0.id)) {
      const G = GBWG.baue(ctx(), T0, o0);
      if (G) {
        // passung: what the adviser and the properties read
        if (G.facts)
          G.facts.anbau = Object.assign(
            { art: 'raum', an: o0.an || '', fuge: 0, auf: false, schmaler: !!(o0.wn && o0.wn > o0.w + 0.05) },
            G.facts.anbau,
            { form: 'giebel' }
          );
        return G;
      }
    }
    // garten-anbau (V20y): a room at a house is built as it fits at the wall (the options stay as they were wished)
    const o = T0.anbau === 'raum' ? Object.assign({}, o0, raumFit(T0, o0)) : o0;
    const K = ctx(),
      // garten-anbau (V20x): a lean-to against a wall
      B =
        T0.anbau && T0.kind !== 'haus'
          ? anbau(K, T0, o)
          : T0.kind === 'haus'
            ? haus(K, T0, o)
            : T0.kind === 'klein'
              ? klein(K, T0, o)
              : offen(K, T0, o);
    if (GBMEHR.dazu[T0.id]) GBMEHR.dazu[T0.id](K, T0, o, B); // v25-werkstatt: its sides, its floor
    GBBBAU.dazu(K, T0, o, B); // natur-budget: what more money buys
    if (o.klima === 'wachs' && T0.kind === 'haus') ROBGLAS.bau(K, o, B); // v25-roboter: a greenhouse that opens and shades itself
    let extra = null;
    K.phase(8); // garten-aufbau: furnishing
    // garten-innen: X – gbau/gb_innen.js furnishes this type: INNEN builds only what is built in, the loose things are a list (B.innen)
    const X = EXT.innen && EXT.innen.fuer(T0, o) ? EXT.innen : null;
    if (T0.kind !== 'klein' && o.innen && o.innen !== 'leer' && INNEN[o.innen])
      extra = INNEN[o.innen](K, o, B, X) || null;
    if (T0.kind === 'haus') ausbau(K, o, B, extra); // garten-innen: strike plate, window sills and handles, the sauna's guard and vents
    const innen = X ? X.bau(T0, o, B, K, extra) : null; // garten-innen: the room, the list of things, their colliders
    if (o.klima === 'wachs' && T0.kind === 'haus') ROBGLAS.tropf(K); // v25-roboter: a drip pipe past its plants
    if (T0.kind === 'haus' && o.innenhaut) VSWBAU.innenhaut(K, o, B, cut); // natur-waerme: an insulated house is boarded inside (where its room is not yet)
    const hw = o.w / 2,
      hd = o.d / 2,
      tan = TAN(o.neig),
      sattel = o.dach === 'sattel',
      ridgeY = sattel && o.first === 'giebel',
      zf = B.zf,
      wallH = o.h + (T0.kind === 'haus' ? zf : 0),
      // highest point: the ridge, or the high eaves of a mono-pitch roof
      rise =
        o.dach === 'pergola'
          ? 0.14
          : sattel
            ? (ridgeY ? hw : hd) * tan + 0.17
            : (o.d + (B.ver || 0) + o.ueb) * tan + 0.17,
      first = B.first != null ? B.first : T0.kind === 'klein' ? B.top || o.h : wallH + rise,
      // mean wall height as building law measures it (ground to the roof's skin at the wall, the gable's mean)
      wandMittel = T0.kind === 'klein' ? o.h : sattel ? wallH + 0.15 : wallH + (o.d * tan) / 2 + 0.15,
      ov = o.dach === 'pergola' ? o.ueb : o.ueb + 0.03,
      roofRect = B.roofRect
        ? B.roofRect
        : ridgeY || !sattel
          ? [-hw - ov, hw + ov, -hd - ov, hd + ov + (B.ver || 0)]
          : [-hw - ov, hw + ov, -hd - ov, hd + ov];
    const facts = {
      name: (T0.id === 'ding' && innen && innen.name) || T0.name, // feat/einrichtung-draussen: the thing's own name
      kind: T0.kind,
      grund: r2(o.w * (o.d + (B.ver || 0))),
      innen: T0.kind === 'haus' ? r2((o.w - 2 * T) * (o.d - 2 * T)) : 0,
      raum: T0.kind === 'haus' ? r2(o.w * o.d * (wallH + rise / (sattel ? 2 : 2))) : 0,
      wand: r2(wallH),
      wandMittel: r2(wandMittel),
      first: r2(first),
      dach: B.RF ? r2(B.RF.area) : 0,
      feuer: o.innen === 'sauna' && !GBSAUNA.ist(o),
      ...(extra && extra.kw ? { strom: extra.kw } : null), // planer: what its heater draws (kW)
      ofen: !!(innen && innen.rohre && Object.keys(innen.rohre).length), // natur-innen: a stove among its furniture, its flue goes through the roof
      funken: typ === 'feuerstelle' || typ === 'badezuber' || typ === 'grill' || !!B.feuer2, // (natur-hirnholz: an outdoor kitchen with a hearth)
      klein: T0.kind === 'klein',
      flaeche: !!T0.fl,
      linie: T0.gruppe === 'Hecken und Zäune' || (!!T0.gel && T0.pflock === 'linie'), // (echt-bauen gelaende: a wall is a line too)
      gel: (B.info && B.info.gel && B.info.gel.art) || null, // echt-bauen gelaende: 'mauer' | 'stuetz' | 'terrasse' …
      terrasse: !!B.terrasse,
      // (planer: a sauna is used for hours, not lived in; on current it is a small building like a shed – VG Bayreuth, 14 August 2024, B 2 K 22.692. With a stove the stove decides, as ever)
      aufenthalt: (['laube', 'sauna', 'orangerie'].includes(o.innen) && !GBSAUNA.ist(o)) || ['pulthaus', 'kubus'].includes(typ), // prettier-ignore
      geschlossen: T0.kind === 'haus',
      glas: o.wand === 'glas',
      anbau: B.anbau || null, // garten-anbau (V20x): a lean-to { art, an: the wall it leans on, wand, licht, neig, flacher, tiefer }
    };
    if (B.fakten) Object.assign(facts, B.fakten); // v25-werkstatt
    GBLASTBAU.anwenden(K, T0, o, B, facts); // natur-last: stronger rafters, a ridge beam, braces, ground anchors
    // natur-wege: a free form (gb_form.js) – its outline, its real area, a line's length and width
    const form = B.umriss || (o.f ? GBFORM.umriss(o.f) : null); // (B.umriss: v65-dinge – paving ends square and is as wide as it says)
    if (form) {
      facts.grund = r2(GBFORM.inhalt(form));
      facts.umfang = r2(GBFORM.laenge(form, true));
      if (B.name) facts.name = B.name;
      if (!o.f.zu) Object.assign(facts, { lang: r2(GBFORM.laenge(GBFORM.kurve(o.f.p))), breit: o.f.b });
    }
    const G = {
      typ,
      o: o0,
      parts: K.P,
      cols: K.C,
      walks: K.W,
      doors: B.doors || [],
      // outlines for the plan: the walls (or posts' rectangle), the roof, the porch, the door's place
      foot: {
        hx: hw,
        hy: hd,
        ver: B.ver || 0,
        roof: roofRect,
        door: B.door ? [B.door.a0, B.door.a1] : null,
        bare: B.bare !== undefined ? B.bare : T0.kind !== 'offen' || o.dach !== 'pergola',
        bareL: B.bareL || null, // echt-bauen gelaende: the lawn goes there, rectangle by rectangle [[x0, x1, y0, y1] …]
        bareX: B.bareX || 0, // garten-wasser (V21f): no lawn this far beyond both ends either (the staked water's half discs)
        drape: !!B.drape,
        achse: B.achse || null, // (planer) the line of a wall { s: step, h: its height, P: [[x, y] …] } in its own frame
        klasse: B.klasse || 0, // garten-pflanzen: what grows there by the vegetation template (1 lawn, 4 hay meadow; 0: as the map says)
        form, // natur-wege: the outline of a free form in its own frame [[x, y] …], or null
        bareForm: B.bareForm || null, // … and where the lawn goes, when that is not the whole of it: an outline, or a list of them
        rang: B.rang || 0, // … what grows there (klasse) goes before a thing's of a lower rank
        straeucher: B.straeucher || null, // garten-pflanzen: shrubs drawn by the vegetation template [{ sp, x, y, h, w, rot }] (local)
      },
      facts,
      list: K.L,
      extra: extra || B.info || null,
      phasen: B.phasen || null, // echt-bauen gelaende: the names and texts of its phases (gbau/gb_aufbau.js)
      ...(B.licht ? { licht: B.licht, lichtRaum: B.lichtRaum } : null), // natur-budget: the lantern by the door, for the evening (gb_haus_schein.js of natur-haeuser)
      innen, // garten-innen: { raum, liste, eigen } of gbau/gb_innen.js, or null
    };
    // echt-bauen gelaende: how it is built, step by step, from these very parts – asked for only when it is shown (gb_gelaende_werk.js)
    if (GBGELWERK.hat(typ)) G.werk = () => GBGELWERK.plan(G);
    return G;
  }
  return {
    build,
    F,
    CL,
    T,
    EXT, // garten-innen: where gbau/gb_innen.js registers itself
    wasserplan, // garten-wasser2: brooks as chains, their spring stones and weir steps, the level of every water
    QUELLE, // garten-wasser2: a spring stone's classes
  };
})();
