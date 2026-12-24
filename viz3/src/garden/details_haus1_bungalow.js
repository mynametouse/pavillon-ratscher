// ===================== natur-haus1: the bungalow lived in (WOHNEN) – what stands, lies and hangs where =====================
// Called by garden/bungalow.js at the end of its room, with its measures; the pieces come from garden/details_haus1_innen.js (HI), _stoff.js (HS)
// and _dinge.js (HD). The sofa and the coffee table belong to the interior style „Wie heute“ (garden/stil_bauten.js asks for them here).
// Frame of the building: +x = north (front door), +y = west; zf the floor, all in metres. What hangs on a wall goes with it (garden/huelle.js:
// H.haengt), what stands on a sill goes with its window (H.kleid).
import * as THREE from 'three';
import { V } from '../core/head.js';
import { MAT } from '../core/mats.js';
import { gB, MATS, SINK } from './site_base.js';
import { tagPh } from '../core/geo.js';
import { GACTS, GLAMPS, KM, leaf, mergeGroup, plant, pot, put, rng, soft } from './garten_kit.js';
import { HAUS1 } from './details_haus1.js';
import { HD } from './details_haus1_dinge.js';
import { HS } from './details_haus1_stoff.js';
import { HI } from './details_haus1_innen.js';
export const WOHNEN = (() => {
  const { F, nah, hier, lathe, draht, zyl, kugel, stab, merke } = HAUS1,
    N = { cast: false },
    D = (c, r = 0.85, m = 0) => F(c, r, m, true),
    da = (k, n) => merke('bungalow', k, n);
  // ---------------- candles one can light ----------------
  // all flames of the room share one material: out of the picture while they are out (kerzen() below)
  const FLAMME = new THREE.MeshBasicMaterial({ color: 0xffc46a });
  FLAMME.visible = false;
  const flamme = (g, x, y, z, s = 1) => {
    const me = put(
      g,
      lathe(
        [
          [0, 0],
          [0.0036, 0.004],
          [0.005, 0.01],
          [0.0034, 0.019],
          [0.0012, 0.026],
          [0, 0.031],
        ],
        8
      ),
      FLAMME,
      x,
      y,
      z,
      { s: [s, s, s], cast: false }
    );
    me.receiveShadow = false;
    return me;
  };
  // the lamp they are for the garden's one light (garden/garten_in.js), lit and blown out by hand; the light trembles a little
  function kerzen({ b, inside }) {
    GLAMPS.push({
      key: 'kerzen',
      b,
      lx: 0.7,
      ly: -1.6,
      z: 1.22,
      mat: null,
      glow: 0,
      dist: 3.6,
      inten: 2.1,
      color: 0xffa650,
      sw: null,
      label: 'Kerzen',
      room: inside,
      r: 1,
    });
    GACTS.push({
      key: 'kerzen',
      b,
      lx: 0.7,
      ly: -1.55,
      z: 1.0,
      r: 1.15,
      room: inside,
      label: st => (st.k ? 'Kerzen ausblasen' : 'Kerzen anzünden'),
      run: st => {
        st.k = st.k ? 0 : 1;
        FLAMME.visible = !!st.k;
        if (st.k) st.think('Den Docht auf einen halben Zentimeter kürzen, dann rußt die Kerze nicht und brennt ruhig.');
        st.lamp('kerzen', !!st.k);
        st.dirty();
      },
      tick: (dt, st) => {
        if (!st.k) return false;
        st.t = (st.t || 0) + dt;
        const f = 0.9 + 0.1 * Math.sin(st.t * 9.1) * Math.sin(st.t * 5.3 + 1.1) + 0.05 * Math.sin(st.t * 1.7);
        FLAMME.color.setRGB(1.9 * f, 1.12 * f, 0.38 * f);
        st.flicker('kerzen', f);
        return true;
      },
    });
    da('kerzen', 'Kerzen auf Tisch und Fensterbänken zum Anzünden');
  }
  // ---------------- what the bulb and the lamps hang on: cables on the wall as they were laid in the seventies, sockets ----------------
  function elektrik({ g, H, W, zf, xi0, xi1, zw, AX, dach }) {
    const c = F(0xe6dfcd, 0.55),
      zc = zw - 0.02,
      schelle = (G, x, y, z, dx, dy, dz) => gB(G, x - dx, x + dx, y - dy, y + dy, z - dz, z + dz, c, N),
      // a round socket on a wall across x = c0 (its face towards dir), its middle at y, z
      dose = (G, c0, dir, y, z, stecker) => {
        hier(G, c0, y, z, dir > 0 ? 0 : 180, q => {
          for (const [r, x0, x1, m] of [
            [0.037, 0, 0.012, KM.porcelain],
            [0.031, 0.012, 0.0165, KM.porcelain],
            [0.0225, 0.0166, 0.0169, F(0xcfc9ba, 0.5)],
          ]) {
            const s = zyl(q, 0, 0, 0, x1 - x0, r, m, 22);
            s.rotation.z = Math.PI / 2;
            s.position.x = (x0 + x1) / 2;
            s.position.y = 0;
          }
          if (stecker) {
            stab(q, [0.016, 0, 0], [0.043, 0, 0], 0.0195, KM.bakelite, 14, 0.015, N);
            stab(q, [0.043, 0, 0], [0.052, 0, -0.004], 0.006, KM.bakelite, 8, 0.0045, N);
          } else
            for (const s of [-1, 1]) {
              const l = zyl(q, 0, 0, 0, 0.001, 0.0032, F(0x1d1b19, 0.8), 8);
              l.rotation.z = Math.PI / 2;
              l.position.copy(V(0.0172, s * 0.0095, 0));
            }
        });
      };
    nah(
      g,
      0.1,
      G => {
        // natur-innen: from the rose under the ridge purlin along its side to the gable, down there and over to the corner of the door's casing
        const y0 = -0.056,
          ya = -0.578,
          x1 = xi1 - 0.0055,
          zd = dach.z + 0.03;
        stab(G, [0.1, -0.03, dach.z - 0.006], [0.1, y0, dach.z - 0.006], 0.0046, c, 6, 0.0046, N);
        stab(G, [0.1, y0, dach.z - 0.006], [0.1, y0, zd], 0.0046, c, 6, 0.0046, N);
        stab(G, [0.1, y0, zd], [x1, y0, zd], 0.0046, c, 6, 0.0046, N);
        stab(G, [x1, y0, zd], [x1, y0, 2.3], 0.0046, c, 6, 0.0046, N);
        stab(G, [x1, y0, 2.3], [x1, ya, 2.3], 0.0046, c, 6, 0.0046, N);
        for (const x of [0.5, 0.95, 1.4, 1.85, 2.25]) schelle(G, x, y0 + 0.002, zd, 0.005, 0.0062, 0.009);
        for (const z of [2.42, 2.66, 2.88]) schelle(G, x1, y0, z, 0.0062, 0.009, 0.005);
        // the radio's flex and its plug, the reading lamp's across the floor
        dose(G, xi0, 1, 1.405, zf + 0.3, true);
        draht(
          G,
          [
            [xi0 + 0.05, 1.405, zf + 0.296],
            [xi0 + 0.075, 1.4, zf + 0.25],
            [xi0 + 0.07, 1.37, zf + 0.22],
            [xi0 + 0.03, 1.33, zf + 0.3],
            [xi0 + 0.014, 1.31, zf + 0.42],
          ],
          0.0034,
          F(0x4a3a2c, 0.8),
          16,
          5
        );
        dose(G, AX, -1, -3.56, zf + 0.22, true);
        draht(
          G,
          [
            [AX - 0.05, -3.56, zf + 0.216],
            [AX - 0.075, -3.565, zf + 0.12],
            [AX - 0.06, -3.6, zf + 0.012],
            [AX - 0.1, -3.7, zf + 0.0045],
            [AX - 0.075, -3.64, zf + 0.0045],
            [AX - 0.12, -3.64, zf + 0.0045],
          ],
          0.0034,
          F(0x4a3a2c, 0.8),
          22,
          5
        );
      },
      { cast: false }
    );
    // down beside the door to the two switches
    H.haengt(W.WN, [[-0.6, -0.55, 1.05, 2.13]], () =>
      nah(
        g,
        0.1,
        G => {
          const x = xi1 - 0.0055;
          for (const y of [-0.572, -0.584])
            stab(G, [x, y, 1.12], [x, y, dach ? 2.3 : zc - 0.012], 0.0046, c, 6, 0.0046, N); // natur-innen: 2.3
          for (const z of [1.22, 1.5, 1.8, 2.06]) schelle(G, x, -0.578, z, 0.0062, 0.017, 0.005);
          stab(G, [x, -0.572, 1.12], [x, -0.63, 1.12], 0.0046, c, 6, 0.0046, N);
          stab(G, [x, -0.584, 1.06], [x, -0.77, 1.06], 0.0046, c, 6, 0.0046, N);
          stab(G, [x, -0.584, 1.12], [x, -0.584, 1.06], 0.0046, c, 6, 0.0046, N);
          stab(G, [x, -0.8, 1.06], [x, -0.8, 1.095], 0.0046, c, 6, 0.0046, N);
          stab(G, [x, -0.77, 1.06], [x, -0.8, 1.06], 0.0046, c, 6, 0.0046, N);
        },
        { cast: false }
      )
    );
    da('leitungen', 'Aufputzleitungen, Steckdosen, Stecker an Radio und Leselampe');
  }
  // ---------------- the woodwork that ends a room: skirting, casings, a strip under the ceiling, curtain rods ----------------
  function holzwerk({ g, H, W, zf, xi0, xi1, yi1, AX, AY, zw, za, dach }) {
    const S = MATS.white,
      o = { cast: false, bevel: 0.004 },
      fuss = (run, c, dir, a0, a1) => {
        // v25-drinnen: planed to a slope on top, as such boards are – and a slope that looks into the room catches no sun through the foot of the wall behind it
        // (a level edge lay so close to the wall's inner face that its shadow missed it: short white dashes along the floor)
        const P = [
            [0.014, 0],
            [0.014, 0.04],
            [0.0005, 0.062],
          ],
          pos = [],
          nor = [],
          uv = [],
          ort = (a, t, z) => (run === 'x' ? [a, zf + z, -(c + dir * t)] : [c + dir * t, zf + z, -a]);
        for (let i = 0; i < 2; i++) {
          const [p, q] = [P[i], P[i + 1]],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]),
            nt = (q[1] - p[1]) / l, // (into the room) and up
            nz = (p[0] - q[0]) / l,
            n = run === 'x' ? [0, nz, -dir * nt] : [dir * nt, nz, 0],
            E = [
              [a0, ...p],
              [a1, ...p],
              [a1, ...q],
              [a0, ...q],
            ],
            // seen from the room its corners go round to the left
            D = (run === 'x') === dir < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
          for (const k of D) {
            pos.push(...ort(...E[k]));
            nor.push(...n);
            uv.push(E[k][2], E[k][0]);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        put(g, geo, S, 0, 0, 0, { cast: false });
      };
    const e = -2.4; // the east stub's inner face
    fuss('x', yi1, -1, xi0, -0.27);
    fuss('y', xi0, 1, 0.47, yi1);
    fuss('y', xi0, 1, AY, -0.47);
    fuss('x', AY, 1, xi0, AX);
    fuss('y', AX, -1, AY, e);
    fuss('x', e, 1, AX, xi1);
    fuss('y', xi1, -1, e, -0.52);
    // a quarter round where walls and ceiling meet
    const oben = (run, c, dir, a0, a1, z) => {
      const l = a1 - a0,
        k = new THREE.CylinderGeometry(0.017, 0.017, l, 8, 1, false);
      put(
        g,
        k,
        S,
        run === 'x' ? (a0 + a1) / 2 : c + dir * 0.004,
        run === 'x' ? c + dir * 0.004 : (a0 + a1) / 2,
        z - 0.004,
        {
          rz: run === 'x' ? Math.PI / 2 : 0,
          rx: run === 'x' ? 0 : Math.PI / 2,
          cast: false,
        }
      );
    };
    const zo = zw - 0.02,
      zu = za - 0.02;
    // (the beam over the opening to the annex is 12 cm thick: the laths run along it on both sides and end at it)
    const [b0, b1] = [-2.56, -2.44];
    // natur-innen: only under a flat ceiling – in the room itself the rafters stand on a plate now (garden/bungalow_dach.js)
    if (!dach) {
      oben('x', yi1, -1, xi0, xi1, zo);
      oben('y', xi1, -1, e, yi1, zo);
      oben('y', xi0, 1, b1, yi1, zo);
      oben('x', b1, 1, xi0, AX, zo);
      oben('x', e, 1, AX, xi1, zo);
    }
    oben('x', AY, 1, xi0, AX, zu);
    oben('x', b0, -1, xi0, AX, zu);
    oben('y', xi0, 1, AY, b0, zu);
    oben('y', AX, -1, AY, b0, zu);
    // casings round the two house doors: flat boards with a small cap
    const tuer = (id, x, dir, a, h) =>
      H.kleid(id, () => {
        const x0 = Math.min(x, x + dir * 0.016),
          x1 = Math.max(x, x + dir * 0.016);
        for (const s of [-1, 1])
          gB(
            g,
            x0,
            x1,
            Math.min(s * a, s * (a + 0.068)),
            Math.max(s * a, s * (a + 0.068)),
            zf,
            h,
            S,
            Object.assign({ grain: 'z' }, o)
          );
        gB(g, x0, x1, -a - 0.068, a + 0.068, h, Math.min(h + 0.066, zo - 0.012), S, Object.assign({ grain: 'y' }, o));
        // the reveal behind them is lined, up to the leaf
        const r0 = Math.min(x + dir * 0.002, x - dir * 0.0455),
          r1 = Math.max(x + dir * 0.002, x - dir * 0.0455);
        for (const s of [-1, 1])
          gB(g, r0, r1, Math.min(s * (a - 0.014), s * a), Math.max(s * (a - 0.014), s * a), zf, h, S, {
            grain: 'z',
            cast: false,
          });
        gB(g, r0, r1, -a, a, h - 0.013, h + 0.001, S, { grain: 'y', cast: false });
      });
    tuer('N0', xi1, -1, 0.452, 2.022);
    tuer('S0', xi0, 1, 0.402, 2.022);
    // curtain rods: turned, a knob at each end, rings over the cloth; on two small brackets
    const stange = (id, run, a0, a1, c, dir, z, R) =>
      H.kleid(id, () => {
        const P = (a, t = 0, h = 0) => (run === 'x' ? [a, c + dir * t, z + h] : [c + dir * t, a, z + h]);
        stab(g, P(a0), P(a1), 0.0085, MAT.oak, 8, 0.0085, N);
        for (const a of [a0, a1]) {
          kugel(g, ...P(a), 0.016, MAT.oak, [1, 1, 1], 9);
          const b = a + (a === a0 ? 0.045 : -0.045);
          stab(g, P(b, -0.06), P(b), 0.005, MAT.brass, 6, 0.005, N);
          kugel(g, ...P(b, -0.057), 0.012, MAT.brass, [1, 1, 1], 7);
        }
        for (const a of R)
          put(g, new THREE.TorusGeometry(0.0135, 0.0018, 4, 12), MAT.brass, ...P(a, 0, -0.004), {
            ry: run === 'x' ? Math.PI / 2 : 0,
            cast: false,
          });
      });
    const ringe = (a0, a1, b0, b1) => [0.1, 0.36, 0.64, 0.9].flatMap(t => [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t]);
    stange('W0', 'x', -1.7, -0.2, yi1 - 0.06, -1, 1.968, ringe(-1.62, -1.3, -0.6, -0.28));
    stange('N1', 'y', -2.25, -0.85, xi1 - 0.06, -1, 1.968, ringe(-2.2, -1.9, -1.2, -0.9));
    stange('S1', 'y', 0.5, 1.6, xi0 + 0.06, 1, 1.968, ringe(0.52, 0.72, 1.28, 1.54));
    stange('AE0', 'x', -1.84, -0.66, AY + 0.06, 1, 1.872, ringe(-1.78, -1.5, -1.0, -0.72));
    da('leisten', 'Fuß- und Deckenleisten, Türbekleidungen');
    da('stangen', 'Vorhangstangen mit Ringen');
  }
  // ---------------- soft shadows of the room ----------------
  function schatten({ g, zf, xi0, xi1, yi1, AX, AY, zw, za, KX, KY, kz, dach }) {
    const { amBoden, rund, anWand, wandKante, wandEcke, bodenKante } = HI,
      e = -2.4,
      z = zf + 0.011;
    nah(
      g,
      0.3,
      G => {
        // along the walls on the floor, in the corners, under the ceiling
        bodenKante(G, 'x', xi0, 0.53, yi1, yi1 - 0.42, z, 1);
        bodenKante(G, 'y', AY, yi1, xi0, xi0 + 0.4, z, 1);
        bodenKante(G, 'x', xi0, AX, AY, AY + 0.42, z, 1);
        bodenKante(G, 'y', AY, e, AX, AX - 0.4, z, 1);
        bodenKante(G, 'x', AX, xi1, e, e + 0.4, z, 1);
        bodenKante(G, 'y', e, -0.5, xi1, xi1 - 0.4, z, 1);
        for (const [run, c, d, a0, a1, zz, s] of [
          ['x', yi1, -1, xi0, xi1, zw - 0.02, 2],
          ['y', xi1, -1, e, yi1, zw - 0.02, 2],
          ['y', xi0, 1, e, yi1, zw - 0.02, 2],
          ['x', AY, 1, xi0, AX, za - 0.02, 1],
          ['y', xi0, 1, AY, e, za - 0.02, 1],
          ['y', AX, -1, AY, e, za - 0.02, 1],
          ['x', e, 1, AX, xi1, zw - 0.02, 2],
        ]) {
          // natur-innen: under the slopes a soft edge along the plate, none across the gables, which go on up to the ridge
          if (dach && zz > za) {
            if (run === 'x') wandKante(G, run, c, d, a0, a1, 1.95, 1.62, s);
            continue;
          }
          wandKante(G, run, c, d, a0, a1, zz, zz - 0.42, s);
          bodenKante(G, run, a0, a1, c, c + d * 0.45, zz, s, true);
        }
        for (const [run, c, d, a0, a1, z1] of [
          ['x', yi1, -1, xi0, xi0 + 0.45, zw],
          ['y', xi0, 1, yi1, yi1 - 0.45, zw],
          ['x', AY, 1, xi0, xi0 + 0.45, za],
          ['y', xi0, 1, AY, AY + 0.45, za],
          ['x', AY, 1, AX, AX - 0.45, za],
          ['y', AX, -1, AY, AY + 0.45, za],
          ['x', e, 1, xi1, xi1 - 0.4, zw],
          ['y', xi1, -1, e, e + 0.4, zw],
          ['x', yi1, -1, xi1, xi1 - 0.4, zw],
          ['y', xi1, -1, yi1, yi1 - 0.4, zw],
        ])
          wandEcke(G, run, c, d, a0, a1, zf, z1 - 0.02, 2);
        // the kitchen: under the plinth's set-back, under the worktop's edge, on the wall over the worktop
        amBoden(G, KX - 0.01, xi1, 0.62, yi1, z, 0.16, 0, 0);
        amBoden(G, 0.52, KX, KY - 0.01, yi1, z, 0.16, 0, 0);
        wandKante(G, 'x', KY - 0.0005, -1, 0.55, KX, kz - 0.001, kz - 0.12, 1);
        wandKante(G, 'y', KX - 0.0005, -1, 1.17, KY, kz - 0.001, kz - 0.12, 1);
        // stove, sofa, coffee table, cabinet, wardrobe, night table, bed, chair, side table, shelf, bench, table and chairs, plant
        rund(G, 0.1, 2.05, 0.24, zf + 0.02, 0.1, 0);
        rund(G, 0.1, 2.05, 0.3, z, 0.2, 2);
        amBoden(G, -2.38, -0.32, 1.52, 2.4, z, 0.2, 0, 0.03);
        amBoden(G, -1.62, -0.92, 0.86, 1.34, z, 0.16, 2, 0.1);
        for (const [x, y] of [
          [-1.58, 0.9],
          [-0.96, 0.9],
          [-1.58, 1.3],
          [-0.96, 1.3],
        ])
          amBoden(G, x - 0.018, x + 0.018, y - 0.018, y + 0.018, z, 0.05, 0, 0);
        amBoden(G, xi0, xi0 + 0.39, 0.56, 1.3, z, 0.14, 0);
        anWand(G, 'y', xi0, 1, 0.56, 1.3, zf, zf + 0.7, 0.1, 1);
        amBoden(G, xi0, xi0 + 0.56, -1.72, -0.52, z, 0.18, 0);
        anWand(G, 'y', xi0, 1, -1.75, -0.49, zf, zf + 1.96, 0.14, 1);
        amBoden(G, xi0, xi0 + 0.4, -2.24, -1.8, z, 0.12, 0);
        anWand(G, 'y', xi0, 1, -2.24, -1.8, zf, zf + 0.52, 0.1, 1);
        amBoden(G, xi0, xi0 + 2.0, AY + 0.01, AY + 1.61, z, 0.26, 0, 0.05);
        anWand(G, 'y', xi0, 1, AY, AY + 1.62, zf + 0.3, zf + 1.0, 0.12, 1);
        amBoden(G, 0.24, 1.0, AY + 0.04, AY + 0.84, z, 0.2, 0, 0.04);
        rund(G, 1.2, -3.7, 0.14, z, 0.05, 1);
        rund(G, -0.1, AY + 0.28, 0.19, z, 0.1, 2);
        amBoden(G, 1.14, 1.4, -3.32, -2.46, z, 0.14, 0);
        anWand(G, 'y', AX, -1, -3.32, -2.46, zf, zf + 0.68, 0.1, 1);
        amBoden(G, 1.55, 2.32, e, e + 0.34, z, 0.16, 1);
        anWand(G, 'x', e, 1, 1.5, 2.36, zf, zf + 0.4, 0.12, 1);
        amBoden(G, 0.38, 1.12, -1.78, -1.14, z, 0.2, 2, 0.12);
        for (const [x, y] of [
          [0.43, -1.73],
          [1.07, -1.73],
          [0.43, -1.19],
          [1.07, -1.19],
        ])
          amBoden(G, x - 0.022, x + 0.022, y - 0.022, y + 0.022, z, 0.05, 0, 0);
        for (const x of [1.42, 0.08]) amBoden(G, x - 0.2, x + 0.2, -1.67, -1.25, z, 0.1, 2, 0.06);
        rund(G, 2.02, -1.55, 0.2, z, 0.12, 0);
        rund(G, -0.1, -3.1, 0.15, z, 0.07, 1);
        rund(G, 0.38, 1.62, 0.16, z, 0.07, 1);
      },
      { cast: false }
    );
  }
  // ---------------- kitchen ----------------
  // the sink let into the worktop: rim, bowl, drain, a bent tap with two handles
  function spuele(g, x0, x1, y0, y1, zt) {
    const m = SINK,
      t = 0.016,
      zb = zt - 0.15,
      r = 0.022;
    for (const [a, b, c, d] of [
      [x0 - r, x1 + r, y0 - r, y0],
      [x0 - r, x1 + r, y1, y1 + r],
      [x0 - r, x0, y0, y1],
      [x1, x1 + r, y0, y1],
    ])
      gB(g, a, b, c, d, zt, zt + 0.005, m, N);
    gB(g, x0, x1, y0, y1, zb - 0.01, zb, m, N);
    for (const [a, b, c, d] of [
      [x0 - 0.004, x0 + t * 0.4, y0, y1],
      [x1 - t * 0.4, x1 + 0.004, y0, y1],
      [x0, x1, y0 - 0.004, y0 + t * 0.4],
      [x0, x1, y1 - t * 0.4, y1 + 0.004],
    ])
      gB(g, a, b, c, d, zb, zt + 0.004, m, N);
    const xm = (x0 + x1) / 2,
      ym = (y0 + y1) / 2;
    zyl(g, xm, ym, zb, zb + 0.0025, 0.03, HD.STAHL, 16);
    zyl(g, xm, ym, zb + 0.0025, zb + 0.003, 0.021, F(0x2a2a2a, 0.6), 14);
    HI.amBoden(g, x0, x1, y0, y1, zb, 0.001, 1, 0.08);
    // the tap
    const xt = x1 + 0.055;
    zyl(g, xt, ym, zt, zt + 0.03, 0.021, m, 14, 0.017);
    draht(
      g,
      [
        [xt, ym, zt + 0.02],
        [xt, ym, zt + 0.17],
        [xt - 0.02, ym, zt + 0.23],
        [xt - 0.08, ym, zt + 0.25],
        [xt - 0.14, ym, zt + 0.22],
        [xt - 0.15, ym, zt + 0.18],
      ],
      0.0085,
      m,
      26,
      9
    );
    for (const s of [-1, 1]) {
      zyl(g, xt, ym + s * 0.06, zt, zt + 0.035, 0.012, m, 10);
      for (const a of [0, 1.57]) {
        const q = Math.cos(a + 0.5) * 0.021,
          w = Math.sin(a + 0.5) * 0.021;
        stab(
          g,
          [xt - q, ym + s * 0.06 - w, zt + 0.041],
          [xt + q, ym + s * 0.06 + w, zt + 0.041],
          0.0045,
          m,
          6,
          0.0045,
          N
        );
      }
      kugel(g, xt, ym + s * 0.06, zt + 0.045, 0.006, s > 0 ? F(0xb5322a, 0.5) : F(0x35608a, 0.5), [1, 1, 0.5], 7);
    }
  }
  function kueche({ g, H, W, xi1, yi1, zf, KX, KY, kz, tz }) {
    spuele(g, 1.95, 2.25, 1.38, 1.78, tz);
    nah(
      g,
      0.12,
      G => {
        // ---- by the sink: soap, a brush in a beaker, a sponge
        hier(G, 2.335, 1.27, tz, 0, q => {
          put(
            q,
            lathe(
              [
                [0, 0],
                [0.026, 0],
                [0.028, 0.006],
                [0.028, 0.1],
                [0.011, 0.128],
                [0.011, 0.14],
              ],
              14
            ),
            F(0x6f9a5a, 0.3),
            0,
            0,
            0,
            N
          );
          zyl(q, 0, 0, 0.138, 0.152, 0.013, F(0xf0ece0, 0.5), 10);
          stab(q, [0, 0, 0.15], [0, 0, 0.172], 0.004, F(0xf0ece0, 0.5), 6, 0.004, N);
          stab(q, [0.004, 0, 0.172], [-0.034, 0, 0.17], 0.0042, F(0xf0ece0, 0.5), 6, 0.0035, N);
        });
        hier(G, 2.325, 1.2, tz, 0, q => {
          put(q, new THREE.CylinderGeometry(0.031, 0.027, 0.085, 14, 1, true), D(0xf2efe6, 0.3), 0, 0, 0.0425, N);
          zyl(q, 0, 0, 0, 0.004, 0.027, KM.porcelain, 14);
          stab(q, [-0.01, 0.006, 0.008], [0.016, -0.012, 0.2], 0.0055, HD.STIEL, 7, 0.0048, N);
          hier(q, 0.0175, -0.013, 0.215, 0, w => {
            kugel(w, 0, 0, 0, 0.024, HD.STIEL, [1, 1, 0.5], 9);
            zyl(w, -0.006, 0, 0.002, 0.022, 0.019, F(0xd9c79a, 1), 12, 0.021);
          });
        });
        soft(G, 2.29, 2.38, 1.83, 1.885, tz, tz + 0.024, 0.007, F(0xd6b03a, 0.95), { cast: false });
        // ---- worktop, west run: coffee mill, eggs, a wooden salt box, onions
        hier(G, 0.64, 2.27, tz, 12, q => {
          gB(q, -0.052, 0.052, -0.052, 0.052, 0.01, 0.1, MAT.oak, { cast: false, bevel: 0.004 });
          gB(q, -0.06, 0.06, -0.06, 0.06, 0, 0.012, MAT.oak, { cast: false, bevel: 0.003 });
          gB(q, -0.06, 0.06, -0.06, 0.06, 0.098, 0.11, MAT.oak, { cast: false, bevel: 0.003 });
          gB(q, -0.036, 0.036, -0.0555, -0.05, 0.02, 0.062, MAT.oak, N);
          kugel(q, 0, -0.06, 0.041, 0.007, MAT.brass, [1, 1, 1], 8);
          put(q, new THREE.SphereGeometry(0.044, 16, 8, 0, 6.3, 0, 1.57), MAT.brass, 0, 0, 0.11, N);
          stab(q, [0, 0, 0.15], [0, 0, 0.176], 0.0045, HD.EISEN, 6, 0.0045, N);
          draht(
            q,
            [
              [0, 0, 0.174],
              [0.04, 0.01, 0.182],
              [0.09, 0.022, 0.176],
            ],
            0.0038,
            HD.EISEN,
            8,
            5
          );
          stab(q, [0.09, 0.022, 0.176], [0.09, 0.022, 0.196], 0.003, HD.EISEN, 5, 0.003, N);
          kugel(q, 0.09, 0.022, 0.204, 0.011, HD.STIEL, [1, 1, 1.1], 9);
        });
        hier(G, 0.9, 2.31, tz, 0, q => {
          put(
            q,
            lathe(
              [
                [0, 0],
                [0.032, 0],
                [0.036, 0.006],
                [0.066, 0.042],
                [0.063, 0.043],
                [0.03, 0.01],
                [0, 0.008],
              ],
              22
            ),
            F(0x5f7f8f, 0.3),
            0,
            0,
            0,
            N
          );
          for (const [x, y, z, c] of [
            [-0.022, -0.012, 0.014, 0xe9d5b8],
            [0.022, -0.014, 0.014, 0xd9b48c],
            [0.0, 0.024, 0.014, 0xefe4d2],
            [0.003, -0.002, 0.036, 0xdcbb95],
          ])
            HI.ei(q, x, y, z, F(c, 0.7));
        });
        hier(G, 1.07, 2.33, tz, 0, q => {
          gB(q, -0.045, 0.045, -0.035, 0.035, 0, 0.075, HD.STIEL, { cast: false, bevel: 0.004 });
          const d = gB(q, -0.047, 0.047, -0.03, 0.04, 0.074, 0.082, HD.STIEL, N);
          d.rotation.x = 0.1;
          HI.blatt(q, 'e6', 0.06, 0.03, 0, -0.0356, 0.036, { ry: 0 });
        });
        // the boards a hand has put against the wall behind the bread
        for (const [x, w, h, m, t] of [
          [0.79, 0.2, 0.28, MAT.oak, 0.02],
          [0.76, 0.15, 0.22, HD.STIEL, 0.045],
        ]) {
          const k = gB(G, x - w / 2, x + w / 2, -0.008, 0.008, 0, h, m, { cast: false, bevel: 0.004, grain: 'z' });
          k.position.copy(V(x, yi1 - 0.012 - t - (h / 2) * 0.16, tz + (h / 2) * 0.987));
          k.rotation.x = -0.16;
        }
        HI.amBoden(G, 0.72, 1.12, 1.9, 2.2, tz, 0.05, 1);
        HI.amBoden(G, 1.47, 1.77, 2.06, 2.38, tz, 0.06, 1);
        HI.rund(G, 0.64, 2.27, 0.07, tz, 0.04, 1);
        HI.rund(G, 0.9, 2.31, 0.045, tz, 0.04, 1);
        HI.rund(G, 1.32, 2.3, 0.055, tz, 0.04, 1);
        HI.rund(G, 2.1, 2.12, 0.12, tz, 0.05, 1);
        HI.bodenKante(G, 'x', 0.53, xi1, yi1, yi1 - 0.16, tz, 2);
        HI.bodenKante(G, 'y', 0.64, yi1, xi1, xi1 - 0.16, tz, 2);
        // apples in the bowl
        for (const [x, y, z, r, c] of [
          [2.06, 2.09, 0.035, 0.036, 0xb5382c],
          [2.13, 2.08, 0.035, 0.034, 0xc9a23a],
          [2.1, 2.155, 0.035, 0.037, 0xa83a2e],
          [2.095, 2.11, 0.082, 0.034, 0xbf5a34],
        ])
          HI.apfel(G, x, y, tz + z, r, c);
        // the towel over the oven's rail (its rail stands clear of the door)
        for (const y of [0.735, 1.055])
          stab(G, [KX, y, zf + 0.608], [KX - 0.036, y, zf + 0.608], 0.0055, HD.STAHL, 6, 0.0055, N);
        stab(G, [KX - 0.036, 0.715, zf + 0.608], [KX - 0.036, 1.075, zf + 0.608], 0.0065, HD.STAHL, 8, 0.0065, N);
        hier(G, KX - 0.036, 0.93, zf + 0.608, 180, q =>
          HS.handtuch(q, 0.21, 0.27, 0.2, 'tuch1', { r: 0.0075, amp: 0.0035, seed: 4 })
        );
        // on the fridge's door: a drawing, a recipe, a card from the sea, held by magnets
        const zk = KY - 0.0012;
        for (const [k, w, h, x, z, a, c] of [
          ['b3', 0.15, 0.114, 0.74, 0.82, 0.05, 0xb5322a],
          ['rezept', 0.078, 0.107, 0.965, 0.8, -0.06, 0x35608a],
          ['b7', 0.105, 0.08, 0.9, 0.655, 0.09, 0xd9a531],
        ]) {
          HI.blatt(G, k, w, h, x, zk, z, { rz: a });
          const q = zyl(G, x + a * 0.2, zk - 0.003, 0, 0.005, 0.008, F(c, 0.4), 10);
          q.rotation.x = Math.PI / 2;
          q.position.copy(V(x + a * 0.2, zk - 0.003, z + h / 2 - 0.012));
        }
      },
      { cast: false }
    );
    // a pot with its lid on the second plate – on its own: it makes room while one cooks there (natur-korb, gg/gg_kochen.js)
    HAUS1.TOPF = HAUS1.stueck(
      g,
      0.12,
      G => {
        hier(G, 2.22, 1.0, tz + 0.015, 0, q => {
          const m = F(0x35506b, 0.25, 0.1);
          put(
            q,
            lathe(
              [
                [0, 0],
                [0.08, 0],
                [0.086, 0.008],
                [0.086, 0.1],
                [0.09, 0.103],
              ],
              24
            ),
            m,
            0,
            0,
            0,
            N
          );
          put(
            q,
            lathe(
              [
                [0, 0.128],
                [0.03, 0.125],
                [0.075, 0.112],
                [0.091, 0.104],
                [0.091, 0.1],
              ].reverse(),
              24
            ),
            m,
            0,
            0,
            0,
            N
          );
          kugel(q, 0, 0, 0.138, 0.012, F(0x1f1d1b, 0.4), [1, 1, 0.8], 9);
          for (const s of [-1, 1])
            draht(
              q,
              [
                [-0.026, s * 0.083, 0.085],
                [-0.022, s * 0.113, 0.087],
                [0.022, s * 0.113, 0.087],
                [0.026, s * 0.083, 0.085],
              ],
              0.0045,
              m,
              10,
              6
            );
        });
      },
      { cast: false }
    );
    // ---- on the walls ----
    // over the cooker: a small board with herbs and spices, under it what one cooks with
    H.haengt(W.WN, [[0.62, 1.13, 1.2, 1.78]], () =>
      nah(
        g,
        0.1,
        G => {
          gB(G, xi1 - 0.088, xi1, 0.645, 1.115, 1.655, 1.673, MAT.oak, { cast: false, bevel: 0.003, grain: 'y' });
          gB(G, xi1 - 0.09, xi1 - 0.082, 0.645, 1.115, 1.673, 1.69, MAT.oak, { cast: false, grain: 'y' });
          for (const y of [0.7, 1.06])
            gB(G, xi1 - 0.07, xi1, y - 0.008, y + 0.008, 1.6, 1.655, MAT.oak, { cast: false, bevel: 0.003 });
          [
            [8, 0x9a3a22],
            [7, 0x3a332c],
            [9, 0x7a5a34],
            [10, 0x5f6f3f],
            [11, 0x6b7a4a],
            [6, 0xf4f1ea],
          ].forEach(([e, c], i) =>
            hier(G, xi1 - 0.044, 0.69 + i * 0.075, 1.673, 180 + (i % 3) * 7 - 7, q =>
              HI.glas(q, 0.0215, 0.072, F(c, 0.95), e, F(0x2f4a3a, 0.4, 0.2))
            )
          );
          stab(G, [xi1 - 0.022, 0.655, 1.588], [xi1 - 0.022, 1.105, 1.588], 0.0045, HD.STAHL, 7, 0.0045, N);
          for (const y of [0.665, 1.095])
            stab(G, [xi1, y, 1.588], [xi1 - 0.022, y, 1.588], 0.004, HD.STAHL, 6, 0.004, N);
          [
            [0.7, 0.28, HD.STAHL, 'kelle'],
            [0.775, 0.27, HD.STIEL, 'loeffel'],
            [0.845, 0.26, HD.STAHL, 'wender'],
            [0.91, 0.27, HD.STIEL, 'besen'],
          ].forEach(([y, l, m, art]) => hier(G, xi1 - 0.012, y, 1.585, 180, q => HI.loeffel(q, l, m, art)));
          hier(G, xi1 - 0.006, 1.03, 1.583, 180, q => HI.pfanne(q, 0.082));
          HI.wandKante(G, 'y', xi1 - 0.008, -1, 0.645, 1.115, 1.655, 1.5, 2);
          HI.anWand(G, 'y', xi1 - 0.008, -1, 0.95, 1.11, 1.24, 1.4, 0.04, 2, 0.02);
        },
        { cast: false }
      )
    );
    // in the corner a towel on its hook
    H.haengt(W.WN, [[2.02, 2.36, 1.1, 1.62]], () =>
      nah(
        g,
        0.14,
        G => {
          hier(G, xi1 - 0.008, 2.2, 1.55, 180, q => {
            HI.haken(q, HD.STAHL);
            HS.hakentuch(q, 0.27, 0.36, 'tuch2', 2);
          });
          HI.anWand(G, 'y', xi1 - 0.008, -1, 2.1, 2.31, 1.18, 1.5, 0.05, 2, 0.04);
        },
        { cast: false }
      )
    );
    // the shelves: glasses, bowls, a green jug below – labelled jars and the coffee can above; cups on hooks under the lower board
    nah(
      g,
      0.12,
      G => {
        const z1 = zf + 1.365,
          z2 = zf + 1.685,
          y = yi1 - 0.12;
        for (let i = 0; i < 4; i++)
          hier(G, 1.9 + i * 0.118, yi1 - 0.15, zf + 1.34, -90 + (i % 2) * 9, q =>
            HI.haengeTasse(q, [KM.enamelGreen, KM.porcelain, KM.enamelRed, KM.porcelain][i])
          );
        for (let i = 0; i < 4; i++) {
          const h = i * 0.017;
          put(
            G,
            lathe(
              [
                [0, 0],
                [0.032, 0],
                [0.036, 0.004],
                [0.07, 0.045],
                [0.067, 0.045],
                [0.034, 0.008],
                [0, 0.006],
              ],
              20
            ),
            i % 2 ? KM.porcelain : F(0x8fa9a0, 0.3),
            1.86,
            y,
            z1 + h,
            N
          );
        }
        for (const [x, d] of [
          [1.98, 0.02],
          [2.05, -0.03],
          [2.115, 0.025],
        ])
          put(G, new THREE.CylinderGeometry(0.029, 0.025, 0.105, 14, 1, true), KM.glassJar, x, y + d, z1 + 0.0525, N);
        hier(G, 2.24, y, z1, -115, q => HI.kanne(q, KM.enamelGreen, 0.165, 0.05));
        [
          [0, KM.cream, 0.052, 0.17],
          [1, F(0xf5f2ec, 0.9), 0.046, 0.15],
          [2, F(0xe0c07a, 0.9), 0.05, 0.175],
          [3, F(0x8a5a34, 0.95), 0.044, 0.14],
          [4, F(0x3a2418, 0.95), 0.046, 0.15],
        ].forEach(([e, m, r, h], i) =>
          hier(G, 1.5 + i * 0.128, y + (i % 2) * 0.012, z2, -90 + ((i * 5) % 11) - 5, q => HI.glas(q, r, h, m, e))
        );
        hier(G, 2.2, y, z2, -70, q => {
          put(q, new THREE.CylinderGeometry(0.056, 0.056, 0.17, 20), F(0x8c2f26, 0.35, 0.25), 0, 0, 0.085, N);
          zyl(q, 0, 0, 0.17, 0.186, 0.0575, F(0xc9a24a, 0.35, 0.5), 20);
          HI.blatt(q, 'e5', 0.075, 0.038, 0.0568, 0, 0.09, { ry: Math.PI / 2 });
        });
        HI.wandKante(G, 'x', yi1 - 0.008, -1, 1.42, 2.34, zf + 1.34, zf + 1.18, 2);
        HI.wandKante(G, 'x', yi1, -1, 1.42, 2.34, zf + 1.66, zf + 1.52, 2);
      },
      { cast: false }
    );
    // basil, chives and parsley on the sill over the sink, clay pots on saucers
    H.kleid('N2', () =>
      nah(
        g,
        0.1,
        G => {
          [
            [1.27, 'basilikum', 0.052, 0.088],
            [1.55, 'schnittlauch', 0.05, 0.082],
            [1.83, 'petersilie', 0.055, 0.09],
          ].forEach(([y, art, r, h], i) =>
            hier(G, xi1 - 0.083, y, 1.12, i * 40, q =>
              HI.topf(q, r, h, art, i + 1, i === 1 ? KM.terracottaDark : KM.terracotta)
            )
          );
        },
        { cast: false }
      )
    );
    // herbs drying over the window: a stick on two nails, bunches head down
    H.haengt(W.WW, [[0.56, 1.36, 1.83, 2.08]], () =>
      nah(
        g,
        0.14,
        G => {
          stab(G, [0.6, yi1 - 0.05, 2.045], [1.33, yi1 - 0.05, 2.04], 0.008, HD.STIEL, 7, 0.0065, N);
          for (const x of [0.66, 1.27])
            stab(G, [x, yi1, 2.03], [x, yi1 - 0.056, 2.034], 0.0022, HD.EISEN, 5, 0.0022, N);
          const R = rng(77);
          [
            [0.74, 0x6a5a9c, 0x6f7a4a],
            [0.89, 0x8a8f5a, 0x6b7340],
            [1.04, 0xc79a3a, 0x7a7a48],
            [1.18, 0x7f6aa6, 0x6f7a4a],
          ].forEach(([x, c, s]) => {
            draht(
              G,
              [
                [x, yi1 - 0.042, 2.05],
                [x, yi1 - 0.05, 2.02],
                [x, yi1 - 0.05, 2.0],
              ],
              0.0016,
              KM.twine,
              3,
              4
            );
            zyl(G, x, yi1 - 0.05, 1.985, 2.003, 0.0105, KM.twine, 8);
            for (let i = 0; i < 13; i++) {
              const a = R() * 6.28,
                q = Math.sqrt(R()) * 0.042,
                l = 0.13 + R() * 0.045,
                e = [x + Math.cos(a) * q, yi1 - 0.05 + Math.sin(a) * q * 0.7, 1.99 - l];
              stab(
                G,
                [x + Math.cos(a) * 0.006, yi1 - 0.05 + Math.sin(a) * 0.006, 2.012],
                e,
                0.0012,
                F(s, 0.95),
                3,
                0.0012,
                N
              );
              for (let j = 0; j < 4; j++)
                kugel(G, e[0], e[1], e[2] + j * 0.011, 0.005 - j * 0.0006, F(c, 0.95), [1, 1, 1.2], 4);
            }
          });
        },
        { cast: false }
      )
    );
    // a small woven rug before the sink
    nah(
      g,
      0.3,
      G => {
        HS.decke(
          G,
          [
            [1.46, 1.12, zf + 0.004],
            [1.455, 1.4, zf + 0.005],
            [1.465, 1.72, zf + 0.004],
          ],
          0.46,
          [1, 0],
          'bunt',
          {
            amp: 0.0015,
            dick: 0.004,
            falten: 2,
            fransen: 0.035,
            wind: 0.012,
            nu: 6,
            nv: 6,
            saum: F(0x8c6f52, 0.95),
            boden: zf + 0.001,
          }
        );
      },
      { cast: false }
    );
    for (const n of [
      ['spuele', 'Spüle mit Becken und gebogenem Hahn'],
      ['geschirr', 'Schalen, Gläser, Tassen am Haken'],
      ['vorrat', 'Vorratsgläser mit Etiketten'],
      ['gewuerze', 'Gewürzbord mit Kelle, Löffel, Pfanne'],
      ['tuecher', 'Geschirrtücher am Haken und am Herd'],
      ['muehle', 'Kaffeemühle'],
      ['eier', 'Eier in der Schale'],
      ['kuehl', 'Kinderbild und Rezept am Kühlschrank'],
      ['kraeuter', 'Kräutersträuße zum Trocknen'],
      ['teppich', 'kleiner Teppich vor der Spüle'],
    ])
      da(n[0], n[1]);
  }
  // ---------------- the table for two ----------------
  // a square cloth laid over a table with its corners hanging down: the table x0 … x1, y0 … y1, its top at z; s: the cloth's side, UVs in metres
  function tischtuch(g, x0, x1, y0, y1, z, s, grad, m) {
    const n = 26,
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      a = (grad * Math.PI) / 180,
      hx = (x1 - x0) / 2 + 0.003,
      hy = (y1 - y0) / 2 + 0.003;
    const geo = HS.flaeche(n, n, (u, v) => {
      const p = (u - 0.5) * s,
        q = (v - 0.5) * s;
      let x = p * Math.cos(a) - q * Math.sin(a),
        y = p * Math.sin(a) + q * Math.cos(a),
        h = 0.0022;
      const ex = Math.max(0, Math.abs(x) - hx),
        ey = Math.max(0, Math.abs(y) - hy),
        e = Math.max(ex, ey);
      if (e > 0) {
        // over the edge: it hangs, a little away from the table, in a soft wave
        const w = 0.006 * Math.sin((ex > ey ? y : x) * 26) * Math.min(1, e * 9),
          r = Math.min(1, e / 0.012);
        if (ex >= ey) x = Math.sign(x) * (hx + 0.004 * r + 0.004 * e * 4 + w);
        else y = Math.sign(y) * (hy + 0.004 * r + 0.004 * e * 4 + w);
        h = 0.0022 * (1 - r) - e;
      } else h += 0.0012 * Math.max(0, Math.sin(x * 17 + y * 9)) * Math.max(0, Math.sin(y * 13));
      return [cx + x, cy + y, z + h];
    });
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s);
    return put(g, geo, m, 0, 0, 0, N);
  }
  function tisch({ g, zf }) {
    const z = zf + 0.75;
    tischtuch(g, 0.38, 1.12, -1.78, -1.14, z, 0.66, 45, KM.curtainRed);
    // a cushion on each chair, tied to its back (the painted chair, 90 cm high: its seat 42.6 cm above the floor, 41 × 43 cm, the back's posts
    // 18 cm to either side, 20 cm behind the middle of the seat)
    nah(
      g,
      0.3,
      G => {
        for (const [x, grad, k, dreh, seed] of [
          [1.391, 180, 'granny', 2, 61],
          [0.109, 0, 'bunt', -3, 62],
        ])
          hier(G, x, -1.46, zf + 0.4255, grad, q => {
            // (in the chair's frame: +x where one looks, towards the table)
            hier(q, 0.004, 0, 0.0225, dreh + 90, w =>
              HS.kissen(w, 0.385, 0.375, 0.052, k, { k2: 'leinen', seed, n: 9, paspel: F(0xefe6d2, 0.9) })
            );
            for (const s of [-1, 1])
              for (const [l, e] of [
                [0.085, 0.012],
                [0.062, -0.014],
              ])
                draht(
                  q,
                  [
                    [-0.175, s * 0.17, 0.026],
                    [-0.2, s * 0.181, 0.03],
                    [-0.219, s * (0.19 + e * 0.4), 0.012],
                    [-0.223, s * 0.19 + e, 0.03 - l],
                  ],
                  0.0024,
                  F(0xefe6d2, 0.9),
                  9,
                  4
                );
          });
      },
      { cast: false }
    );
    nah(
      g,
      0.1,
      G => {
        const t = z + 0.004;
        // the bunch from the garden in the enamel jug
        hier(G, 0.76, -1.47, t, 200, q => HI.kanne(q, KM.enamel, 0.19, 0.058));
        hier(G, 0.76, -1.47, t + 0.185, 0, q => HI.strauss(q, 0.2, 0.036, 0.115, 26, 5));
        HI.rund(G, 0.76, -1.47, 0.06, t, 0.04, 1);
        // a petal or two that fell
        for (const [x, y, c] of [
          [0.84, -1.4, 0xf6f3ea],
          [0.69, -1.36, 0xd77fa6],
          [0.87, -1.5, 0xe58a2c],
        ])
          kugel(G, x, y, t + 0.002, 0.007, F(c, 0.8), [1.3, 0.8, 0.18], 6);
        // keys with a wooden tag
        hier(G, 0.95, -1.2, t, 25, q => {
          put(q, new THREE.TorusGeometry(0.014, 0.0013, 5, 16), HD.STAHL, 0, 0, 0.0016, {
            rx: Math.PI / 2,
            cast: false,
          });
          for (const [a, l] of [
            [0.3, 0.05],
            [-0.5, 0.044],
          ])
            hier(q, Math.cos(a) * 0.014, Math.sin(a) * 0.014, 0.001, (a * 180) / Math.PI, w => {
              put(w, new THREE.TorusGeometry(0.0085, 0.0026, 4, 12), MAT.brass, 0.008, 0, 0.0028, {
                rx: Math.PI / 2,
                cast: false,
              });
              gB(w, 0.016, 0.016 + l, -0.0022, 0.0022, 0.001, 0.0048, MAT.brass, N);
              gB(w, 0.008 + l, 0.015 + l, 0.002, 0.0095, 0.001, 0.004, MAT.brass, N);
            });
          draht(
            q,
            [
              [-0.014, 0, 0.0016],
              [-0.03, 0.006, 0.0014],
              [-0.044, 0.002, 0.004],
            ],
            0.0014,
            KM.twine,
            6,
            4
          );
          zyl(q, -0.062, 0, 0.0005, 0.009, 0.019, HD.STIEL, 16);
        });
        // a candle in its holder
        hier(G, 0.7, -1.69, t, 60, q => {
          HD.kerze(q, 0.11);
          flamme(q, 0, 0, 0.133);
        });
        // matches, one of them out of the box
        hier(G, 0.56, -1.66, t, -20, q => {
          gB(q, -0.027, 0.027, -0.018, 0.018, 0, 0.014, F(0x8a5a34, 0.9), N);
          HI.liegt(q, 'zuend', 0.054, 0.036, 0, 0, 0.0142);
          stab(q, [0.035, -0.03, 0.0016], [0.075, -0.016, 0.0016], 0.0011, HD.STIEL, 4, 0.0011, N);
          kugel(q, 0.035, -0.03, 0.0018, 0.002, F(0xa5302a, 0.8), [1.3, 1, 1], 5);
        });
      },
      { cast: false }
    );
    da('strauss', 'Blumenstrauß in der Emaillekanne');
    da('tischtuch', 'kariertes Tischtuch, die Ecken hängen über');
    da('stuhlkissen', 'Kissen auf den Stühlen, an die Lehne gebunden');
    da('schluesselbund', 'Schlüsselbund und Streichhölzer auf dem Tisch');
  }
  // ---------------- coats, hats and shoes by the door ----------------
  function garderobe({ g, H, W, zf }) {
    const ey = -2.4;
    H.haengt(W.WE, [[1.5, 2.36, 0.9, 2.02]], () => {
      nah(
        g,
        0.14,
        G => {
          // a board for hats on two turned brackets, a rail with hooks under it
          const zh = zf + 1.72;
          for (let i = 0; i < 4; i++)
            gB(G, 1.52, 2.34, ey + 0.02 + i * 0.056, ey + 0.064 + i * 0.056, zh, zh + 0.014, MAT.oak, {
              cast: false,
              bevel: 0.003,
              grain: 'x',
            });
          for (const x of [1.6, 2.26]) {
            gB(G, x - 0.011, x + 0.011, ey, ey + 0.235, zh - 0.022, zh, MAT.oak, { cast: false, bevel: 0.003 });
            const s = gB(G, x - 0.01, x + 0.01, -0.1, 0.1, -0.009, 0.009, MAT.oak, { cast: false, bevel: 0.003 });
            s.position.copy(V(x, ey + 0.082, zh - 0.085));
            s.rotation.x = -0.72;
          }
          for (const x of [1.66, 1.92, 2.155]) {
            zyl(G, x, ey + 0.028, zf + 1.595, zf + 1.625, 0.011, MAT.brass, 8);
            draht(
              G,
              [
                [x, ey + 0.026, zf + 1.61],
                [x, ey + 0.05, zf + 1.6],
                [x, ey + 0.066, zf + 1.606],
                [x, ey + 0.07, zf + 1.63],
              ],
              0.0034,
              MAT.brass,
              8,
              6
            );
            kugel(G, x, ey + 0.07, zf + 1.636, 0.0075, MAT.brass, [1, 1, 1], 7);
          }
          HI.wandKante(G, 'x', ey, 1, 1.5, 2.36, zh, zh - 0.16, 1);
          HI.anWand(G, 'x', ey, 1, 1.54, 2.32, zf + 0.95, zf + 1.5, 0.08, 1, 0.06);
          // yellow oilskin with a hood, the checked jacket, a loden coat with a scarf over it
          hier(G, 1.66, ey + 0.022, zf + 1.592, 3, q =>
            HS.jacke(q, null, {
              m: D(0xd9a92e, 0.42),
              w: 0.3,
              l: 0.78,
              kapuze: true,
              knoepfe: 0x2f3a4a,
              seed: 2,
              futter: 0x6a5a30,
            })
          );
          hier(G, 1.92, ey + 0.022, zf + 1.592, -2, q =>
            HS.jacke(q, 'flanell', { w: 0.28, l: 0.68, seed: 5, knoepfe: 0xe6dcc4 })
          );
          hier(G, 2.155, ey + 0.022, zf + 1.592, -3, q =>
            HS.jacke(q, 'loden', { w: 0.29, l: 0.84, seed: 9, knoepfe: 0x6b4a2a, offen: 0.02 })
          );
          hier(G, 2.155, ey + 0.03, zf + 1.612, 0, q => HS.schal(q, 'strick2', 0.56, 0.085));
          // on the board: the straw hat, a felt hat, a woollen cap
          hier(G, 1.72, ey + 0.13, zh + 0.0145, 24, q =>
            HS.hut(q, D(0xd6bb78, 0.95), F(0x7a2f2a, 0.8), { r: 0.165, rk: 0.088, welle: 0.008 })
          );
          hier(G, 2.06, ey + 0.125, zh + 0.0145, -30, q =>
            HS.hut(q, D(0x5a4a38, 0.95), F(0x2b241d, 0.8), { r: 0.135, rk: 0.084, h: 0.1, welle: 0.014, delle: 0.03 })
          );
          hier(G, 2.265, ey + 0.12, zh + 0.014, 0, q => {
            HS.netz(
              q,
              HS.ringe(
                [
                  { c: [0, 0, 0.082], a: 0.012, b: 0.012 },
                  { c: [0, 0, 0.074], a: 0.045, b: 0.05, f: 0.04, n: 9 },
                  { c: [0, 0, 0.05], a: 0.064, b: 0.075, f: 0.05, n: 9 },
                  { c: [0, 0, 0.026], a: 0.068, b: 0.082, f: 0.03, n: 9 },
                  { c: [0, 0, 0.024], a: 0.074, b: 0.088 },
                  { c: [0, 0, 0.0], a: 0.073, b: 0.087 },
                ],
                'strick2',
                20
              )
            );
            kugel(q, 0, 0, 0.09, 0.021, F(0xe2cfa8, 1), [1, 1, 0.9], 8);
          });
        },
        { cast: false }
      );
    });
    nah(
      g,
      0.14,
      G => {
        const zb = zf + 0.42,
          zu = zf + 0.142;
        // a knitted cushion on the bench, gloves beside it
        hier(G, 1.82, ey + 0.17, zb + 0.032, 4, q =>
          HS.kissen(q, 0.4, 0.31, 0.062, 'strick2', { seed: 3, k2: 'leinen', n: 9 })
        );
        for (const [x, y, z, w, s] of [
          [2.13, 0.05, 0, 84, 1],
          [2.2, 0.06, 0.026, 101, -1],
        ])
          hier(G, x, ey + y, zb + z, w, q => HS.handschuh(q, D(0xb08a5a, 0.9), s));
        // under it the shoes: walking boots with red laces, brown shoes
        HS.paar(G, 1.72, ey + 0.045, zu, 90, D(0x6e4c30, 0.8), F(0x2a2420, 0.95), {
          l: 0.265,
          schaft: 0.105,
          senkel: F(0xb5322a, 0.9),
          aus: 3,
        });
        HS.paar(G, 2.02, ey + 0.04, zu, 90, D(0x3f4a58, 0.85), F(0xece6d8, 0.8), {
          l: 0.262,
          schaft: 0.085,
          senkel: F(0xf0ece0, 0.9),
          aus: 5,
          schief: 8,
        });
        // on a felt mat before it the children's … the small rubber boots, one tipped against the other
        gB(G, 1.44, 1.86, -2.01, -1.74, zf, zf + 0.007, F(0x6f6a62, 1), N);
        HS.paar(G, 1.54, -1.985, zf + 0.007, 88, D(0x9c2f2a, 0.35), F(0xe9e2d0, 0.8), {
          l: 0.215,
          b: 0.084,
          schaft: 0.205,
          ab: 0.052,
          aus: 6,
          spitze: 0.046,
        });
        HI.amBoden(G, 1.47, 1.62, -1.98, -1.77, zf + 0.007, 0.04, 1);
        HS.paar(G, 1.2, -2.06, zf, 74, D(0x7d7770, 1), F(0x4a4038, 0.95), {
          l: 0.258,
          schaft: 0.058,
          spitze: 0.05,
          ab: 0.066,
          aus: 7,
          vor: 0.05,
          innen: 0xb9a98f,
        });
        HI.amBoden(G, 1.16, 1.32, -2.05, -1.85, zf + 0.011, 0.05, 2);
      },
      { cast: false }
    );
    da('garderobe', 'Garderobe: Regenjacke, Karojacke, Lodenmantel mit Schal');
    da('huete', 'Strohhut, Filzhut, Wollmütze auf der Ablage');
    da('schuhe', 'Wanderschuhe, Halbschuhe, Gummistiefel auf der Matte');
  }
  // ---------------- books, games, the reading corner ----------------
  function lesen({ g, H, zf, AX, AY }) {
    const x = AX - 0.232;
    nah(
      g,
      0.13,
      G => {
        const R = rng(909),
          z0 = zf + 0.025,
          z1 = zf + 0.355;
        HI.buecher(G, a => [x, a, z1], -3.292, -2.79, 180, 0.285, R, { tief: 0.21, von: 4, seite: -1, frei: 0.09 });
        HI.buecher(G, a => [x, a, z0], -3.292, -2.86, 180, 0.285, R, { tief: 0.21, von: 13, seite: -1, frei: 0.09 });
        // games on the lower board, a pile of paperbacks and the walking map above them
        let z = z0;
        for (const [k, s, w, d, h, c, a] of [
          ['puzzle', 's3', 0.31, 0.21, 0.045, 0x3f6f52, 2],
          ['muehle', 's0', 0.29, 0.21, 0.034, 0x7a3b26, -3],
          ['halma', 's1', 0.26, 0.18, 0.04, 0x1f4566, 1],
          ['wuerfel', 's2', 0.2, 0.15, 0.035, 0x8c2f22, 5],
        ]) {
          hier(G, x - 0.002, -2.655, z, 180 + a, q => HI.spiel(q, k, s, w, d, h, c));
          z += h + 0.0005;
        }
        hier(G, x + 0.01, -2.64, z1, 180, q =>
          HI.stapel(
            q,
            [
              [21, 0.026, 0.2, 0.13],
              [17, 0.022, 0.19, 0.125],
              [9, 0.018, 0.2, 0.13],
              [22, 0.024, 0.18, 0.12],
            ],
            R
          )
        );
        // on top: the open field guide with the glasses on it, a jar with feathers, a carved bird
        hier(G, AX - 0.13, -3.13, zf + 0.685, 82, q => HD.buch(q));
        hier(G, AX - 0.12, -3.11, zf + 0.708, 70, q => HD.brille(q));
        hier(G, AX - 0.1, -2.56, zf + 0.685, 0, q => {
          put(q, new THREE.CylinderGeometry(0.03, 0.03, 0.085, 14, 1, true), KM.glassJar, 0, 0, 0.0425, N);
          zyl(q, 0, 0, 0, 0.004, 0.03, KM.glassJar, 14);
          for (const [a, w, c] of [
            [0.4, 0.24, 0x5a5148],
            [2.2, 0.3, 0xd9d3c6],
            [4.3, 0.2, 0x8a6a48],
          ]) {
            const e = [Math.cos(a) * w * 0.3, Math.sin(a) * w * 0.3, 0.2];
            stab(q, [-Math.cos(a) * 0.016, -Math.sin(a) * 0.016, 0.006], e, 0.0011, F(0xe9e2d0, 0.8), 4, 0.0007, N);
            for (let j = 0; j < 5; j++)
              leaf(
                q,
                e[0] * (0.45 + j * 0.13),
                e[1] * (0.45 + j * 0.13),
                0.09 + j * 0.026,
                0.05 - j * 0.005,
                a + (j % 2 ? 1.9 : -0.4),
                0.35,
                D(c, 0.95)
              );
          }
        });
        hier(G, AX - 0.15, -2.95, zf + 0.685, 150, q => vogel(q));
        hier(G, AX - 0.13, -2.755, zf + 0.685, 0, q => HI.topf(q, 0.07, 0.115, 'lilie', 6, F(0xe6e0d2, 0.4), 0.118));
        HI.amBoden(G, AX - 0.25, AX, -3.32, -2.46, zf + 0.685, 0.001, 3, 0.1);
        HI.wandKante(G, 'y', AX - 0.258, -1, -3.3, -2.48, zf + 0.66, zf + 0.6, 2);
      },
      { cast: false }
    );
    // the chair: a knitted cushion against its back, a crocheted blanket over its arm down to the floor
    nah(
      g,
      0.3,
      G => {
        HS.kissenAn(G, 0.6, AY + 0.4, zf + 0.435, 180, 20, 0.4, 0.38, 0.15, 'strick', {
          seed: 7,
          k2: 'strick',
          dreh: 6,
        });
        HS.decke(
          G,
          [
            [0.215, AY + 0.52, zf + 0.12],
            [0.216, AY + 0.51, zf + 0.34],
            [0.222, AY + 0.51, zf + 0.6],
            [0.262, AY + 0.51, zf + 0.678],
            [0.34, AY + 0.51, zf + 0.68],
            [0.392, AY + 0.52, zf + 0.61],
            [0.41, AY + 0.525, zf + 0.462],
            [0.52, AY + 0.53, zf + 0.452],
            [0.6, AY + 0.54, zf + 0.452],
          ],
          0.46,
          [0, 1],
          'granny',
          {
            falten: 2.4,
            amp: 0.011,
            h: [1, 0.9, 0.5, 0.1, 0.1, 0.4, 0.3, 0.15, 0.1],
            seed: 6,
            saum: F(0xe9dfc8, 0.95),
            nu: 14,
            nv: 30,
            um: true,
          }
        );
      },
      { cast: false }
    );
    da('buecher', 'Bücher mit eigenen Rücken, eins lehnt');
    da('spiele', 'Spieleschachteln: Mühle, Halma, Würfelspiele, Puzzle');
    da('haekeldecke', 'Häkeldecke über der Sessellehne');
  }
  // a small carved bird looking to +x
  function vogel(g) {
    const m = F(0xa9783f, 0.6),
      d = F(0x6f4a26, 0.65);
    kugel(g, 0, 0, 0.036, 0.024, m, [1.5, 0.85, 0.95], 12);
    kugel(g, 0.028, 0, 0.058, 0.0155, m, [1, 0.95, 1], 10);
    const s = put(g, new THREE.ConeGeometry(0.0045, 0.016, 6), d, 0.05, 0, 0.057, { rz: -Math.PI / 2, cast: false });
    s.castShadow = false;
    gB(g, -0.068, -0.03, -0.009, 0.009, 0.036, 0.042, d, N);
    for (const q of [-1, 1]) {
      kugel(g, -0.006, q * 0.018, 0.039, 0.017, d, [1.5, 0.3, 0.7], 8);
      kugel(g, 0.037, q * 0.0125, 0.061, 0.0022, F(0x1c1814, 0.3), [1, 1, 1], 5);
    }
    stab(g, [0, 0, 0.008], [0, 0, 0.016], 0.003, d, 5, 0.003, N);
    zyl(g, 0, 0, 0, 0.009, 0.019, d, 14);
  }
  // ---------------- the bed corner ----------------
  // the quilt over the mattress x0 … x1, y0 … y1 (its top at z): thick, in soft folds, hanging over the two long sides; and the pillows
  function bettzeug(g, x0, x1, y0, y1, z, m, leinen) {
    const nx = 30,
      ny = 26,
      w = y1 - y0,
      l = x1 - x0,
      R = rng(77),
      f = [R() * 6, R() * 6, R() * 6, R() * 6],
      geo = HS.flaeche(
        nx,
        ny,
        (u, v) => {
          const a = v * 2 - 1,
            // over the edge it turns down
            q = Math.max(0, (Math.abs(a) - 0.93) / 0.07),
            falten =
              0.013 * Math.sin(u * 7 + a * 2.6 + f[0]) * (1 - u * 0.4) +
              0.01 * Math.sin(u * 15 - a * 5 + f[1]) * Math.max(0, 1 - Math.abs(a)) +
              0.008 * Math.sin(a * 9 + u * 4 + f[2]) +
              0.006 * Math.sin(u * 31 + a * 11 + f[3]) * Math.abs(a),
            rand = Math.min(1, Math.min(u, 1 - u) / 0.05),
            dick = 0.105 * Math.pow(rand, 0.4) + falten * rand;
          return [
            x0 + l * u,
            y0 +
              w * v +
              Math.sign(a) * 0.018 * Math.sin(Math.min(1, q) * Math.PI * 0.5) +
              0.006 * Math.sin(u * 21 + f[1]) * q,
            z + dick * (1 - q) + (0.012 - 0.115 * q) * (q > 0 ? 1 : 0) * Math.min(1, q * 1.4),
          ];
        },
        null,
        true
      ),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l, uv.getY(i) * w);
    put(g, geo, m, 0, 0, 0, N);
    // the sheet turned down over its upper edge
    HS.decke(
      g,
      [
        [x0 + 0.01, y0 + 0.03, z + 0.108],
        [x0 + 0.0, y0 + w * 0.3, z + 0.122],
        [x0 + 0.012, y0 + w * 0.66, z + 0.12],
        [x0 + 0.004, y1 - 0.03, z + 0.108],
      ],
      0.2,
      [1, 0],
      'leinen',
      { m: leinen, amp: 0.006, dick: 0.012, falten: 1.2, nu: 6, nv: 22, seed: 3, wind: 0.01 }
    );
  }
  // little flags on a cord from a to b (points), n of them, hanging d deep in the middle; quer: which way they look
  function wimpel(g, a, b, n, d, quer) {
    const P = t => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t - d * 4 * t * (1 - t) - 0.012 * Math.abs(Math.sin(t * Math.PI * 3)),
    ];
    const K = [];
    for (let i = 0; i <= 24; i++) K.push(P(i / 24));
    draht(g, K, 0.0018, F(0xe9dfc8, 0.9), 40, 3);
    const F2 = ['bunt', 'tuch1', 'strick2', 'plaid', 'frottee', 'flanell', 'kreuz', 'jeans'];
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.14) / n,
        t1 = (i + 0.86) / n,
        p = P(t0),
        q = P(t1),
        m = P((t0 + t1) / 2),
        s = 0.012 * Math.sin(i * 2.3);
      HS.netz(
        g,
        HS.flaeche(
          4,
          4,
          (u, v) => {
            const k = (u - 0.5) * (1 - v) + 0.5,
              x = p[0] + (q[0] - p[0]) * k,
              y = p[1] + (q[1] - p[1]) * k,
              z = p[2] + (q[2] - p[2]) * k - v * 0.155 - (1 - v) * 0.003;
            return [
              x + quer[0] * (s * v + 0.004 * Math.sin(u * 6 + i)),
              y + quer[1] * (s * v + 0.004 * Math.sin(u * 6 + i)),
              Math.min(z, m[2] + 0.02),
            ];
          },
          F2[i % F2.length]
        )
      );
    }
  }
  function schlafen({ g, H, W, zf, xi0, AY }) {
    const bm = zf + 0.46;
    nah(
      g,
      0.3,
      G => {
        // the plaid across the foot of the bed, hanging over its edge
        HS.decke(
          G,
          [
            [-0.76, AY + 0.1, bm + 0.112],
            [-0.76, AY + 0.45, bm + 0.142],
            [-0.75, AY + 0.95, bm + 0.148],
            [-0.75, AY + 1.35, bm + 0.13],
            [-0.75, AY + 1.575, bm + 0.095],
            [-0.75, AY + 1.632, bm + 0.03],
            [-0.75, AY + 1.64, bm - 0.09],
            [-0.75, AY + 1.645, bm - 0.2],
          ],
          0.5,
          [1, 0],
          'plaid',
          {
            falten: 2.2,
            amp: 0.009,
            h: [0.1, 0.1, 0.1, 0.1, 0.2, 0.5, 0.9, 1],
            fransen: 0.06,
            seed: 4,
            nu: 14,
            nv: 34,
            fm: F(0xc9a04a, 0.95),
          }
        );
        // (the cat sleeps here too, when no sun falls onto the floor: katzeAuf below)
        bettzeug(G, xi0 + 0.42, xi0 + 1.94, AY + 0.031, AY + 1.615, bm - 0.008, KM.duvet, MAT.linen);
        // pillows, dented where a head lay
        for (const [y, k, s] of [
          [AY + 0.42, 0.18, 31],
          [AY + 1.17, 0.1, 32],
        ])
          hier(G, xi0 + 0.255, y, bm + 0.062, 90 + (s === 31 ? 3 : -2), q =>
            HS.kissen(q, 0.7, 0.42, 0.17, null, { m: MAT.linen, m2: MAT.linen, seed: s, knick: k, n: 12 })
          );
        // cushions at the head, a bear that has always slept here
        HS.kissenAn(G, xi0 + 0.33, AY + 0.52, bm + 0.13, 270, 24, 0.42, 0.4, 0.15, 'kreuz', {
          seed: 11,
          dreh: -4,
          paspel: F(0xa9322c, 0.9),
        });
        HS.kissenAn(G, xi0 + 0.35, AY + 1.1, bm + 0.13, 270, 27, 0.4, 0.38, 0.14, 'bunt', { seed: 12, dreh: 7 });
        hier(G, xi0 + 0.52, AY + 0.82, bm + 0.12, 10, q => baer(q));
      },
      { cast: false }
    );
    // night table: two books, the alarm clock with its bells
    nah(
      g,
      0.09,
      G => {
        const z = zf + 0.52,
          R = rng(31);
        hier(G, xi0 + 0.2, -1.91, z, 4, q =>
          HI.stapel(
            q,
            [
              [5, 0.03, 0.2, 0.135],
              [18, 0.02, 0.17, 0.115],
            ],
            R
          )
        );
        hier(G, xi0 + 0.135, -1.9, z + 0.052, 80, q => HD.brille(q));
        hier(G, xi0 + 0.31, -2.06, z, -12, q => {
          const m = F(0x3f6a5a, 0.35, 0.2);
          const t = put(q, new THREE.CylinderGeometry(0.036, 0.036, 0.03, 24), m, 0, 0, 0.05, {
            rz: Math.PI / 2,
            cast: false,
          });
          t.castShadow = false;
          put(q, HI.aufDruck(new THREE.CircleGeometry(0.032, 24), 'wecker'), HI.druck(), 0.0156, 0, 0.05, {
            ry: Math.PI / 2,
            cast: false,
          });
          put(q, new THREE.TorusGeometry(0.0335, 0.0028, 5, 24), MAT.brass, 0.0155, 0, 0.05, {
            ry: Math.PI / 2,
            cast: false,
          });
          for (const s of [-1, 1]) {
            put(q, new THREE.SphereGeometry(0.0155, 10, 6, 0, 6.3, 0, 1.6), MAT.brass, 0, s * 0.019, 0.087, {
              rx: -s * 0.45,
              cast: false,
            });
            stab(q, [0, s * 0.016, 0.02], [0, s * 0.028, 0], 0.0032, MAT.brass, 6, 0.0026, N);
          }
          stab(q, [0, 0, 0.084], [0, 0, 0.102], 0.0015, HD.STAHL, 4, 0.0015, N);
          kugel(q, 0, 0, 0.104, 0.0042, HD.STAHL, [1, 1, 1], 6);
          draht(
            q,
            [
              [0, -0.017, 0.1],
              [0, 0, 0.122],
              [0, 0.017, 0.1],
            ],
            0.0018,
            MAT.brass,
            8,
            5
          );
        });
        // a glass of water
        put(G, new THREE.CylinderGeometry(0.031, 0.026, 0.1, 14, 1, true), KM.glassJar, xi0 + 0.33, -2.18, z + 0.05, N);
        zyl(G, xi0 + 0.33, -2.18, z, z + 0.055, 0.0265, KM.glassJar, 14, 0.0285);
        HI.rund(G, xi0 + 0.15, -2.1, 0.06, z, 0.03, 2);
      },
      { cast: false }
    );
    // three small pictures round the fern
    H.haengt(
      W.WAS,
      [
        [-3.76, -3.5, 1.36, 1.62],
        [-2.76, -2.52, 1.34, 1.66],
      ],
      () =>
        nah(
          g,
          0.13,
          G => {
            HI.rahmen(G, 'y', xi0, 1, -3.62, 1.49, 0.16, 0.122, 'b5', MAT.oak, { pp: 0.022 });
            HI.rahmen(G, 'y', xi0, 1, -2.64, 1.57, 0.13, 0.099, 'b0', F(0x2a2622, 0.5), { pp: 0.02 });
            HI.rahmen(G, 'y', xi0, 1, -2.64, 1.4, 0.13, 0.099, 'b1', MAT.oak, { pp: 0.02 });
          },
          { cast: false }
        )
    );
    // little flags under the beam between the room and the annex
    nah(g, 0.16, G => wimpel(G, [-2.36, -2.425, 2.088], [1.36, -2.425, 2.088], 15, 0.045, [0, 1]), { cast: false });
    da('wimpel', 'Wimpelkette aus Stoffresten am Balken zum Anbau');
    katzeAuf(g, [-0.76, AY + 0.98, bm + 0.166], 152);
    da('katze', 'Katze, die auf dem Plaid schläft');
    da('plaid', 'Wollplaid am Fußende');
    da('baer', 'Teddybär auf dem Bett');
    da('wecker', 'Wecker mit Glocken');
  }
  // v25-drinnen: the cat is a thing of its own, no part of the bed – she lies where the sun is (drinnen/katze.js moves her while nobody looks)
  const KATZE = { g: null, bett: null };
  function katzeAuf(g, p, dreh) {
    const K = new THREE.Group();
    K.name = 'katze';
    g.add(K);
    nah(K, 0.16, G => katze(G), { cast: false });
    mergeGroup(K);
    K.traverse(o => o.isMesh && tagPh(o));
    KATZE.g = K;
    KATZE.bett = { p, dreh };
    KATZE.lege = (q, w) => {
      K.position.copy(V(...q));
      K.rotation.y = (w * Math.PI) / 180;
      K.updateMatrixWorld(true);
    };
    KATZE.lege(p, dreh);
  }
  // a tabby cat asleep, curled up: its middle at 0, 0, 0, the head towards −y
  function katze(g) {
    const W = t => (200 - 272 * t) * (Math.PI / 180),
      rad = t => {
        const L = [
          [0, 0.02],
          [0.05, 0.05],
          [0.14, 0.071],
          [0.3, 0.078],
          [0.5, 0.072],
          [0.7, 0.066],
          [0.84, 0.056],
          [0.94, 0.043],
          [1, 0.034],
        ];
        let i = 0;
        while (i < L.length - 2 && L[i + 1][0] < t) i++;
        const q = (t - L[i][0]) / (L[i + 1][0] - L[i][0]);
        return L[i][1] + (L[i + 1][1] - L[i][1]) * q * q * (3 - 2 * q);
      },
      rho = 0.084;
    // the body: a thick crescent; it lies on its side, flat below
    HS.netz(
      g,
      HS.flaeche(
        26,
        14,
        (u, v) => {
          const a = W(u),
            r = rad(u),
            b = (v - 0.25) * Math.PI * 2, // (the seam at the belly, below)
            q = rho + Math.sin(b) * r * 0.98,
            z = Math.max(0.002, r * 0.78 - Math.cos(b) * r * 0.92);
          return [Math.cos(a) * q, Math.sin(a) * q, z];
        },
        'fell'
      )
    );
    // thigh and shoulder show under the fur (the picture's pale edges – the belly – are left out here)
    const fell = geo => {
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + (uv.getY(i) - 0.5) * 0.6);
        return HAUS1.aufFeld(geo, 'fell', HS.SN, HS.SF);
      },
      F1 = (x, y, z, r, s, d) =>
        put(g, fell(new THREE.SphereGeometry(r, 14, 9).rotateX(Math.PI / 2)), HS.stoff(), x, y, z, {
          s,
          ry: d,
          cast: false,
        });
    F1(-0.088, -0.012, 0.055, 0.062, [1.15, 0.95, 1.0], 0.5);
    F1(0.066, -0.05, 0.052, 0.047, [1.1, 0.95, 1], 0.2);
    // (she is curled up tight: no hole in the middle)
    F1(-0.004, -0.02, 0.04, 0.072, [1.05, 1.0, 0.86], 1.1);
    // the head on the paws: broad, a short muzzle, closed eyes, ears that listen
    const K = hier(g, 0.012, -0.112, 0.05, -112, q => {
      q.scale.setScalar(1.14);
      q.rotation.z = -0.1;
      put(q, fell(new THREE.SphereGeometry(0.044, 18, 12).rotateZ(Math.PI / 2)), HS.stoff(), 0, 0, 0, {
        s: [1, 0.86, 1.06],
        cast: false,
      });
      const hell = F(0xe6dcc9, 0.95),
        dk = F(0x2a221c, 0.8);
      kugel(q, 0.034, 0, -0.011, 0.0185, hell, [0.95, 1.15, 0.8], 11);
      kugel(q, 0.0505, 0, -0.0045, 0.0046, F(0xb8766a, 0.6), [0.7, 1.2, 0.8], 7);
      for (const s of [-1, 1]) {
        const e = put(
          q,
          new THREE.ConeGeometry(0.0165, 0.032, 4, 1),
          F(0x6b5844, 0.95, 0, true),
          0.002,
          s * 0.0265,
          0.043,
          { rx: s * -0.32, ry: 0.78, s: [1, 1, 0.45], cast: false }
        );
        e.receiveShadow = true;
        put(q, new THREE.ConeGeometry(0.0105, 0.023, 4, 1), F(0xc79a8c, 0.9, 0, true), 0.0055, s * 0.0262, 0.0405, {
          rx: s * -0.32,
          ry: 0.78,
          s: [1, 1, 0.4],
          cast: false,
        });
        draht(
          q,
          [
            [0.0375, s * 0.011, 0.0065],
            [0.0392, s * 0.0175, 0.0042],
            [0.0352, s * 0.0245, 0.0068],
          ],
          0.0011,
          dk,
          6,
          3
        );
        for (let i = 0; i < 3; i++)
          stab(
            q,
            [0.043, s * 0.01, -0.01],
            [0.05 - i * 0.006, s * (0.05 + i * 0.003), -0.004 - i * 0.008],
            0.0004,
            hell,
            3,
            0.0002,
            N
          );
      }
    });
    K.name = 'katzenkopf';
    // paws and the tail laid round her
    for (const [x, y, d] of [
      [0.066, -0.142, 0.9],
      [0.034, -0.158, 1.2],
    ])
      F1(x, y, 0.018, 0.0195, [1.5, 0.85, 1], d);
    const S = [];
    for (let i = 0; i <= 12; i++) {
      const a = (206 + i * 11.5) * (Math.PI / 180),
        q = 0.166 + 0.006 * Math.sin(i * 0.7) - (i > 7 ? (i - 7) * 0.006 : 0);
      S.push([Math.cos(a) * q, Math.sin(a) * q, 0.0155 + 0.002 * Math.sin(i)]);
    }
    const SK = new THREE.CatmullRomCurve3(S.map(p => new THREE.Vector3(...p)));
    HS.netz(
      g,
      fell(
        HS.flaeche(26, 8, (u, v) => {
          const p = SK.getPoint(u),
            t = SK.getTangent(u),
            r = (0.0165 - 0.005 * u) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.9) / 0.1, 2))),
            w = v * Math.PI * 2,
            l = Math.hypot(t.x, t.y) || 1;
          return [p.x + (-t.y / l) * Math.cos(w) * r, p.y + (t.x / l) * Math.cos(w) * r, p.z + Math.sin(w) * r];
        })
      )
    );
    HI.rund(g, 0, 0, 0.17, 0.0005, 0.05, 1);
  }
  // a bear sitting, looking to +x
  function baer(g) {
    const m = F(0xa67a48, 1),
      h = F(0xd2b27e, 1),
      s = F(0x211a15, 0.4);
    kugel(g, 0, 0, 0.066, 0.06, m, [0.9, 1, 1.1], 14);
    kugel(g, 0.034, 0, 0.066, 0.04, h, [0.75, 0.95, 1.1], 12);
    kugel(g, 0.012, 0, 0.162, 0.048, m, [0.95, 1.06, 0.94], 14);
    kugel(g, 0.05, 0, 0.15, 0.021, h, [0.95, 1.1, 0.8], 10);
    kugel(g, 0.069, 0, 0.157, 0.0062, s, [0.8, 1.2, 0.8], 7);
    for (const q of [-1, 1]) {
      kugel(g, 0.004, q * 0.04, 0.202, 0.0185, m, [0.55, 1, 1], 9);
      kugel(g, 0.009, q * 0.04, 0.202, 0.012, h, [0.5, 1, 1], 8);
      kugel(g, 0.052, q * 0.019, 0.172, 0.0046, s, [1, 1, 1], 7);
      stab(g, [0.0, q * 0.05, 0.108], [0.042, q * 0.078, 0.056], 0.021, m, 9, 0.018, N);
      kugel(g, 0.044, q * 0.079, 0.054, 0.02, m, [1, 1, 1], 9);
      stab(g, [0.01, q * 0.036, 0.03], [0.088, q * 0.05, 0.024], 0.026, m, 9, 0.022, N);
      kugel(g, 0.094, q * 0.051, 0.03, 0.025, m, [0.7, 0.95, 1.15], 10);
      kugel(g, 0.108, q * 0.051, 0.03, 0.016, h, [0.4, 1, 1.15], 8);
    }
    // a ribbon
    put(g, new THREE.TorusGeometry(0.033, 0.006, 5, 18), F(0xa5302a, 0.8), 0.006, 0, 0.12, {
      rx: Math.PI / 2,
      cast: false,
    });
    for (const q of [-1, 1]) kugel(g, 0.044, q * 0.016, 0.117, 0.0115, F(0xa5302a, 0.8), [0.5, 1.35, 0.85], 7);
  }
  // ---------------- cabinet, stove, walls ----------------
  function ecken({ g, H, W, zf, xi0, xi1, yi1 }) {
    const rz = zf + 0.7;
    nah(
      g,
      0.12,
      G => {
        // the radio's face: a lit scale, cloth before the loudspeaker in a brass frame, ivory knobs
        const xr = xi0 + 0.3055;
        HI.blatt(G, 'skala', 0.33, 0.034, xr + 0.0012, 0.84, rz + 0.047, { ry: Math.PI / 2 });
        for (const [a, b, c, d] of [
          [0.655, 0.925, 0.074, 0.08],
          [0.655, 0.925, 0.22, 0.226],
          [0.655, 0.661, 0.08, 0.22],
          [0.919, 0.925, 0.08, 0.22],
        ])
          gB(G, xr - 0.001, xr + 0.003, a, b, rz + c, rz + d, MAT.brass, N);
        for (let i = 0; i < 7; i++)
          gB(
            G,
            xr - 0.001,
            xr + 0.0014,
            0.69 + i * 0.033,
            0.6925 + i * 0.033,
            rz + 0.08,
            rz + 0.22,
            F(0xb08d57, 0.6),
            N
          );
        for (const y of [0.96, 1.01]) {
          const k = zyl(G, xr + 0.009, y, 0, 0.012, 0.0165, KM.porcelain, 14);
          k.rotation.z = Math.PI / 2;
          k.position.copy(V(xr + 0.012, y, rz + 0.13));
        }
        for (const [x, y] of [
          [xi0 + 0.09, 0.65],
          [xi0 + 0.09, 1.03],
          [xi0 + 0.27, 0.65],
          [xi0 + 0.27, 1.03],
        ])
          zyl(G, x, y, rz - 0.0005, rz + 0.0005, 0.01, HD.EISEN, 8);
        // on it a photo in a frame that stands, a little vase with dried lavender
        hier(G, xi0 + 0.2, 0.74, rz + 0.251, 12, q => {
          const k = new THREE.Group();
          k.rotation.z = 0.2;
          k.position.x = 0;
          q.add(k);
          const m = MAT.brass;
          for (const [a, b, c, d] of [
            [-0.058, 0.058, 0, 0.007],
            [-0.058, 0.058, 0.086, 0.093],
            [-0.058, -0.051, 0.007, 0.086],
            [0.051, 0.058, 0.007, 0.086],
          ])
            gB(k, -0.004, 0.004, a, b, c, d, m, N);
          gB(k, -0.003, 0.001, -0.052, 0.052, 0.006, 0.087, F(0x3a322b, 0.9), N);
          HI.blatt(k, 'b6', 0.102, 0.079, 0.0016, 0, 0.0465, { ry: Math.PI / 2 });
          stab(q, [-0.018, 0, 0.066], [-0.05, 0, 0], 0.003, m, 5, 0.003, N);
        });
        hier(G, xi0 + 0.18, 0.94, rz + 0.25, 0, q => {
          put(
            q,
            lathe(
              [
                [0, 0],
                [0.02, 0],
                [0.029, 0.02],
                [0.024, 0.05],
                [0.011, 0.07],
                [0.013, 0.08],
                [0.01, 0.079],
              ],
              16
            ),
            F(0x4f7a86, 0.25),
            0,
            0,
            0,
            N
          );
          const R = rng(8);
          for (let i = 0; i < 9; i++) {
            const a = R() * 6.28,
              w = 0.02 + R() * 0.035,
              l = 0.13 + R() * 0.04,
              e = [Math.cos(a) * w, Math.sin(a) * w, 0.07 + l * 0.75];
            stab(q, [0, 0, 0.06], e, 0.001, F(0x7f8a5a, 0.95), 3, 0.001, N);
            for (let j = 0; j < 5; j++)
              kugel(
                q,
                e[0] * (1 + j * 0.05),
                e[1] * (1 + j * 0.05),
                e[2] + j * 0.008,
                0.0042 - j * 0.0004,
                F(j % 2 ? 0x8a7ab4 : 0x75659f, 0.95),
                [1, 1, 1.1],
                4
              );
          }
        });
        HI.amBoden(G, xi0 + 0.06, xi0 + 0.3, 0.62, 1.06, rz, 0.06, 1);
        HI.rund(G, xi0 + 0.2, 1.18, 0.06, rz, 0.04, 1);
        // its doors have knobs and a keyhole
        for (const y of [0.9, 0.96]) kugel(G, xi0 + 0.398, y, zf + 0.4, 0.0105, MAT.brass, [1, 1, 1], 9);
        gB(G, xi0 + 0.3885, xi0 + 0.3915, 0.952, 0.968, zf + 0.33, zf + 0.36, MAT.brass, N);
        // kitchen of the stove: poker, shovel and brush on a rail, matches on a ledge
        stab(G, [-0.245, yi1 - 0.045, 1.0], [-0.075, yi1 - 0.045, 1.0], 0.004, HD.EISEN, 6, 0.004, N);
        for (const x of [-0.24, -0.08])
          stab(G, [x, yi1 - 0.012, 1.0], [x, yi1 - 0.045, 1.0], 0.0035, HD.EISEN, 6, 0.0035, N);
        for (const [x, art] of [
          [-0.215, 0],
          [-0.16, 1],
          [-0.105, 2],
        ]) {
          const y = yi1 - 0.055;
          put(G, new THREE.TorusGeometry(0.01, 0.0022, 4, 10), HD.EISEN, x, yi1 - 0.047, 0.99, {
            ry: Math.PI / 2,
            cast: false,
          });
          stab(G, [x, y, 0.98], [x, y, 0.58], 0.0042, HD.EISEN, 6, 0.0042, N);
          kugel(G, x, y, 0.975, 0.0085, MAT.brass, [1, 1, 1.5], 7);
          if (art === 0)
            draht(
              G,
              [
                [x, y, 0.59],
                [x, y, 0.56],
                [x - 0.022, y, 0.548],
                [x - 0.028, y, 0.566],
              ],
              0.0042,
              HD.EISEN,
              8,
              6
            );
          else if (art === 1) {
            gB(G, x - 0.03, x + 0.03, y - 0.002, y + 0.002, 0.49, 0.585, HD.EISEN, N);
            for (const s of [-1, 1])
              gB(G, x + s * 0.03 - 0.002, x + s * 0.03 + 0.002, y - 0.02, y, 0.49, 0.585, HD.EISEN, N);
          } else {
            zyl(G, x, y, 0.56, 0.59, 0.016, HD.STIEL, 9);
            zyl(G, x, y, 0.5, 0.562, 0.021, F(0x3a2f26, 1), 10, 0.016);
          }
        }
      },
      { cast: false }
    );
    // small pictures beside the back window, over the sofa's end
    H.haengt(W.WS, [[1.62, 2.36, 1.24, 1.86]], () =>
      nah(
        g,
        0.14,
        G => {
          HI.rahmen(G, 'y', xi0, 1, 1.82, 1.66, 0.2, 0.152, 'b7', F(0xe9e2d0, 0.6), { pp: 0.03 });
          HI.rahmen(G, 'y', xi0, 1, 2.16, 1.71, 0.15, 0.114, 'b2', MAT.oak, { pp: 0.022 });
          HI.rahmen(G, 'y', xi0, 1, 2.17, 1.47, 0.17, 0.13, 'b4', F(0x2a2622, 0.5), { pp: 0.024 });
          HI.rahmen(G, 'y', xi0, 1, 1.86, 1.4, 0.13, 0.099, 'b6', MAT.oak, { pp: 0.02 });
        },
        { cast: false }
      )
    );
    // the walking map of the hills on the annex's header side: by the front door, over the switches the clock and the barometer
    H.haengt(W.WAE, [[-0.08, 0.24, 1.4, 1.64]], () =>
      nah(
        g,
        0.14,
        G => {
          HI.rahmen(G, 'x', -3.9, 1, 0.08, 1.52, 0.24, 0.176, 'karte', F(0x8a6a42, 0.6), { f: 0.012 });
        },
        { cast: false }
      )
    );
    H.haengt(W.WN, [[0.52, 0.61, 1.36, 1.56]], () =>
      nah(
        g,
        0.08,
        G => {
          // the barometer between door and kitchen
          const y = 0.572,
            z = 1.46;
          const s = put(G, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 26), MAT.oak, xi1 - 0.011, y, z, {
            rz: Math.PI / 2,
            cast: false,
          });
          s.castShadow = false;
          put(G, HI.aufDruck(new THREE.CircleGeometry(0.041, 26), 'baro'), HI.druck(), xi1 - 0.0218, y, z, {
            ry: -Math.PI / 2,
            cast: false,
          });
          put(G, new THREE.TorusGeometry(0.042, 0.0035, 6, 28), MAT.brass, xi1 - 0.0215, y, z, {
            ry: Math.PI / 2,
            cast: false,
          });
          HI.anWand(G, 'y', xi1, -1, y - 0.045, y + 0.045, z - 0.055, z + 0.04, 0.025, 2, 0.01);
        },
        { cast: false }
      )
    );
    da('radio', 'Röhrenradio mit Skala, Foto und Lavendel darauf');
    da('ofenbesteck', 'Schürhaken, Schaufel und Besen am Ofen');
    da('bilder', 'kleine Bilder in Rahmen');
    da('barometer', 'Barometer');
  }
  // ---------------- on the window sills ----------------
  function fensterbank({ g, H, xi0, xi1, yi1, AX, AY }) {
    const teelicht = (G, x, y, z, c) => {
        put(G, new THREE.CylinderGeometry(0.033, 0.028, 0.07, 14, 1, true), c, x, y, z + 0.035, N);
        zyl(G, x, y, z, z + 0.004, 0.028, c, 14);
        zyl(G, x, y, z + 0.004, z + 0.02, 0.019, F(0xf1ead6, 0.6), 12);
        stab(G, [x, y, z + 0.02], [x, y, z + 0.028], 0.0009, F(0x1d1a18, 1), 4, 0.0009, N);
        flamme(G, x, y, z + 0.025, 0.72);
      },
      kiesel = (G, L, z) =>
        L.forEach(([x, y, r, c], i) => kugel(G, x, y, z + r * 0.5, r, F(c, 0.85), [1.25, 0.95, 0.6], 8).rotateY(i));
    H.kleid('W0', () =>
      nah(
        g,
        0.09,
        G => {
          const y = yi1 - 0.066,
            z = 1.0;
          hier(G, -1.19, y, z, 200, q => vogel(q));
          teelicht(G, -1.04, y + 0.005, z, KM.glassJar);
          teelicht(G, -0.96, y - 0.012, z, KM.glassJar);
          kiesel(
            G,
            [
              [-0.83, y, 0.02, 0x8f8a80],
              [-0.79, y + 0.02, 0.014, 0xb9ae9c],
              [-0.77, y - 0.012, 0.017, 0x6f6a66],
              [-0.73, y + 0.008, 0.012, 0xcfc4b0],
            ],
            z
          );
        },
        { cast: false }
      )
    );
    H.kleid('S1', () =>
      nah(
        g,
        0.09,
        G => {
          const x = xi0 + 0.064,
            z = 1.0,
            R = rng(12);
          hier(G, x, 0.8, z, 0, q => {
            HD.untersetzer(q, 0.048);
            const zz = pot(q, 0, 0, 0.006, 0.05, 0.085);
            zyl(q, 0, 0, zz - 0.01, zz + 0.001, 0.044, HD.ERDE, 12);
            plant(q, 0, 0, zz, 0.125, 'geranium', R);
          });
          hier(G, x, 1.17, z, 0, q => HI.topf(q, 0.044, 0.075, 'petersilie', 4));
          hier(G, x + 0.004, 0.985, z, 0, q => {
            HD.kerze(q, 0.075);
            flamme(q, 0, 0, 0.098);
          });
        },
        { cast: false }
      )
    );
    H.kleid('N1', () =>
      nah(
        g,
        0.09,
        G => {
          const x = xi1 - 0.066,
            z = 0.95;
          // three bottles of coloured glass, one with a sprig; a shell
          for (const [y, h, c] of [
            [-1.36, 0.17, 0x3f6b52],
            [-1.44, 0.13, 0x35608a],
            [-1.5, 0.2, 0x8a5a2a],
          ])
            hier(G, x + (h > 0.15 ? 0.01 : -0.014), y, z, 0, q => {
              put(
                q,
                lathe(
                  [
                    [0, 0],
                    [0.024, 0],
                    [0.026, 0.006],
                    [0.026, h * 0.55],
                    [0.01, h * 0.8],
                    [0.01, h * 0.96],
                    [0.013, h],
                  ],
                  14
                ),
                F(c, 0.12, 0.1),
                0,
                0,
                0,
                N
              );
              if (h > 0.18) {
                draht(
                  q,
                  [
                    [0, 0, h * 0.8],
                    [0.004, 0.006, h + 0.06],
                    [-0.006, 0.03, h + 0.13],
                  ],
                  0.0014,
                  F(0x5f7d3c, 0.9),
                  6,
                  3
                );
                for (let i = 0; i < 6; i++)
                  leaf(q, 0, 0.006 + i * 0.004, h + 0.03 + i * 0.018, 0.045, i * 2.1, 0.9, D(0x6b8a45, 0.85));
              }
            });
          kiesel(
            G,
            [
              [x, -1.66, 0.022, 0xe6dccb],
              [x + 0.02, -1.7, 0.016, 0xc9b8a0],
              [x - 0.016, -1.72, 0.018, 0x9a9288],
            ],
            z
          );
          teelicht(G, x, -1.8, z, KM.glassJar);
        },
        { cast: false }
      )
    );
    H.kleid('AE0', () =>
      nah(
        g,
        0.09,
        G => {
          const y = AY + 0.066,
            z = 1.05;
          hier(G, -1.4, y, z, 90, q => {
            HD.kerze(q, 0.06);
            flamme(q, 0, 0, 0.083);
          });
          hier(G, -1.2, y + 0.005, z, 88, q =>
            HI.stapel(
              q,
              [
                [8, 0.022, 0.16, 0.105],
                [13, 0.026, 0.15, 0.1],
              ],
              rng(3)
            )
          );
          teelicht(G, -1.02, y, z, KM.glassJar);
        },
        { cast: false }
      )
    );
    H.kleid('AE1', () =>
      nah(
        g,
        0.09,
        G => {
          // field glasses, ready for the bird on the fence
          hier(G, 0.62, AY + 0.07, 0.95, 80, q => {
            const m = F(0x1f1d1b, 0.55),
              s = F(0x33302c, 0.8);
            for (const w of [-1, 1]) {
              for (const [x0, x1, r0, r1, mm] of [
                [0.0, 0.05, 0.0245, 0.023, m],
                [0.05, 0.1, 0.021, 0.015, s],
                [0.1, 0.118, 0.0155, 0.0165, m],
              ])
                stab(q, [x0 - 0.05, w * 0.031, 0.0246], [x1 - 0.05, w * 0.031, 0.0246], r0, mm, 14, r1, N);
              const l = zyl(q, 0, 0, 0, 0.001, 0.021, F(0x4a5f7a, 0.08, 0.4), 14);
              l.rotation.z = Math.PI / 2;
              l.position.copy(V(-0.0505, w * 0.031, 0.0246));
            }
            stab(q, [-0.02, -0.022, 0.0246], [-0.02, 0.022, 0.0246], 0.007, m, 8, 0.007, N);
            stab(q, [0.0, 0, 0.0246], [0.05, 0, 0.0246], 0.0085, m, 10, 0.0085, N);
          });
          kiesel(
            G,
            [
              [0.86, AY + 0.07, 0.018, 0x8a8378],
              [0.9, AY + 0.085, 0.013, 0xcabfae],
            ],
            0.95
          );
        },
        { cast: false }
      )
    );
    da('fensterbank', 'Teelichter, Steine, bunte Flaschen, Fernglas, Geranie auf den Fensterbänken');
  }
  // the rugs get their fringes, the runner a wave where the door has pushed it
  function teppiche({ g, zf }) {
    nah(
      g,
      0.3,
      G => {
        const R = rng(64),
          m = F(0xe0d5bd, 0.95);
        for (const [x, s] of [
          [-2.2, -1],
          [2.2, 1],
        ])
          for (let i = 0; i < 40; i++) {
            const y = -0.352 + i * 0.018;
            stab(
              G,
              [x, y, zf + 0.004],
              [x + s * (0.034 + R() * 0.018), y + (R() - 0.5) * 0.016, zf + 0.002],
              0.0024,
              m,
              3,
              0.0014,
              N
            );
          }
        for (const [y, s] of [
          [0.55, -1],
          [1.45, 1],
        ])
          for (let i = 0; i < 74; i++) {
            const x = -2.04 + i * 0.022;
            stab(
              G,
              [x, y, zf + 0.005],
              [x + (R() - 0.5) * 0.016, y + s * (0.026 + R() * 0.012), zf + 0.002],
              0.0026,
              m,
              3,
              0.0015,
              N
            );
          }
      },
      { cast: false }
    );
  }
  function bungalow(K) {
    holzwerk(K);
    HI.imRaum(
      [
        [K.xi0, K.xi1, -2.4, K.yi1],
        [K.xi0, K.AX, K.AY, K.yi1],
      ],
      K.zf,
      K.zw - 0.02,
      () => {
        schatten(K);
        kueche(K);
        tisch(K);
        garderobe(K);
        lesen(K);
        schlafen(K);
        ecken(K);
      }
    );
    fensterbank(K);
    teppiche(K);
    elektrik(K);
    kerzen(K);
  }
  // ---------------- the sofa corner of the style „Wie heute“ (garden/stil_bauten.js) ----------------
  // piping round the top of an upholstered block: the way round a rounded rectangle
  const kordel = (L, x0, x1, y0, y1, z, r, m, d = 0.0055) => {
    const P = [];
    for (const [cx, cy, a0] of [
      [x1 - r, y1 - r, 0],
      [x0 + r, y1 - r, 1],
      [x0 + r, y0 + r, 2],
      [x1 - r, y0 + r, 3],
    ])
      for (let i = 0; i <= 4; i++) {
        const a = ((a0 + i / 4) * Math.PI) / 2;
        P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]);
      }
    P.push(P[0]);
    draht(L, P, d, m, 44, 4);
  };
  function polster(L, x0, x1, y0, y1, z0, z1, m, o = {}) {
    const w = x1 - x0,
      d = y1 - y0,
      n = 14,
      R = rng(o.seed || 1),
      f = R() * 6;
    soft(L, x0, x1, y0, y1, z0, z1 - 0.018, 0.035, m, N);
    // the top is sat in: full, two hollows, small creases towards the seam
    const geo = HS.flaeche(
      n,
      n,
      (u, v) => {
        const a = u * 2 - 1,
          b = v * 2 - 1,
          q = Math.pow(Math.max(0, (1 - Math.pow(a, 6)) * (1 - Math.pow(b, 6))), 0.6),
          mu = 0.012 * Math.exp(-((a - 0.1) ** 2 + (b - 0.15) ** 2) / 0.22),
          fa =
            0.0035 * Math.sin(a * 15 + b * 4 + f) * Math.pow(Math.abs(b), 3) * q +
            0.003 * Math.sin(b * 13 + f) * Math.pow(Math.abs(a), 3) * q;
        return [x0 + 0.012 + (w - 0.024) * u, y0 + 0.012 + (d - 0.024) * v, z1 - 0.03 + (0.034 - mu) * q + fa];
      },
      null,
      true
    );
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    HS.netz(L, geo, m);
    kordel(L, x0 + 0.004, x1 - 0.004, y0 + 0.004, y1 - 0.004, z1 - 0.026, 0.035, m);
    kordel(L, x0 + 0.004, x1 - 0.004, y0 + 0.004, y1 - 0.004, z0 + 0.012, 0.035, m);
  }
  function sofa(L, B, BW) {
    const { sx0, sx1, sy0, sy1, ss, zf } = B,
      xm = (sx0 + sx1) / 2,
      m = BW.sofa,
      m2 = BW.sofaD || BW.sofa;
    for (const [x, y] of [
      [sx0 + 0.07, sy0 + 0.07],
      [sx1 - 0.07, sy0 + 0.07],
      [sx0 + 0.07, sy1 - 0.07],
      [sx1 - 0.07, sy1 - 0.07],
    ])
      put(
        L,
        lathe(
          [
            [0, 0],
            [0.013, 0],
            [0.018, 0.012],
            [0.016, 0.03],
            [0.026, 0.07],
            [0.026, 0.09],
            [0, 0.09],
          ],
          12
        ),
        BW.wood,
        x,
        y,
        zf,
        N
      );
    soft(L, sx0 + 0.03, sx1 - 0.03, sy0 + 0.012, sy1 - 0.02, zf + 0.085, zf + 0.25, 0.03, m, N);
    draht(
      L,
      [
        [sx0 + 0.05, sy0 + 0.012, zf + 0.098],
        [xm, sy0 + 0.01, zf + 0.098],
        [sx1 - 0.05, sy0 + 0.012, zf + 0.098],
      ],
      0.005,
      m,
      8,
      5
    );
    polster(L, sx0 + 0.165, xm - 0.004, sy0 + 0.005, sy1 - 0.24, zf + 0.245, ss, m, { seed: 3 });
    polster(L, xm + 0.004, sx1 - 0.165, sy0 + 0.005, sy1 - 0.24, zf + 0.245, ss, m, { seed: 8 });
    // the back: a frame, on it two loose cushions leaning
    soft(L, sx0 + 0.12, sx1 - 0.12, sy1 - 0.15, sy1 - 0.015, zf + 0.2, zf + 0.8, 0.05, m, N);
    for (const [x, s] of [
      [(sx0 + 0.165 + xm) / 2, 21],
      [(xm + sx1 - 0.165) / 2, 22],
    ])
      HS.kissenAn(L, x, sy1 - 0.29, ss - 0.012, 0, 13, 0.86, 0.45, 0.19, null, {
        m,
        m2,
        seed: s,
        n: 13,
        paspel: m,
        dreh: s === 21 ? 0.6 : -0.8,
      });
    // rolled arms: a slab, a roll on it, its round front with a seam and a button
    for (const [a0, a1, s] of [
      [sx0, sx0 + 0.17, -1],
      [sx1 - 0.17, sx1, 1],
    ]) {
      const c = (a0 + a1) / 2;
      soft(L, a0 + 0.012, a1 - 0.012, sy0 + 0.004, sy1 - 0.02, zf + 0.09, zf + 0.56, 0.03, m, N);
      const l = sy1 - sy0 - 0.03;
      const r = put(
        L,
        new THREE.CylinderGeometry(0.092, 0.092, l, 20, 1),
        m,
        c + s * 0.012,
        sy0 + l / 2 + 0.002,
        zf + 0.565,
        { rx: Math.PI / 2, s: [1, 1, 0.86], cast: false }
      );
      const uv = r.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.58, uv.getY(i) * l);
      put(L, new THREE.TorusGeometry(0.086, 0.0055, 6, 26), m, c + s * 0.012, sy0 + 0.004, zf + 0.565, {
        s: [1, 0.86, 1],
        cast: false,
      });
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 6.283;
        stab(
          L,
          [c + s * 0.012 + Math.cos(a) * 0.014, sy0 - 0.001, zf + 0.565 + Math.sin(a) * 0.013],
          [c + s * 0.012 + Math.cos(a) * 0.078, sy0 + 0.002, zf + 0.565 + Math.sin(a) * 0.067],
          0.0022,
          m,
          4,
          0.0012,
          N
        );
      }
      kugel(L, c + s * 0.012, sy0 - 0.001, zf + 0.565, 0.0125, m, [1, 0.5, 1], 9);
    }
    // cushions somebody made: crochet squares, cross-stitch on linen, knitting, loden
    HS.kissenAn(L, sx0 + 0.42, sy1 - 0.44, ss + 0.012, -14, 21, 0.44, 0.42, 0.16, 'granny', {
      seed: 5,
      k2: 'strick',
      dreh: -5,
    });
    HS.kissenAn(L, sx0 + 0.76, sy1 - 0.53, ss + 0.012, 8, 29, 0.35, 0.33, 0.13, 'kreuz', {
      seed: 2,
      dreh: 7,
      paspel: F(0xa9322c, 0.9),
    });
    HS.kissenAn(L, sx1 - 0.41, sy1 - 0.45, ss + 0.014, 17, 22, 0.42, 0.4, 0.155, null, {
      m: BW.cush,
      seed: 9,
      dreh: 6,
      knick: 0.2,
      paspel: BW.cush,
    });
    // the plaid thrown over the back, down over the seat and its edge
    const x = sx1 - 0.72;
    HS.decke(
      L,
      [
        [x + 0.03, sy1 - 0.02, zf + 0.62],
        [x + 0.02, sy1 - 0.012, zf + 0.78],
        [x + 0.01, sy1 - 0.09, zf + 0.835],
        [x, sy1 - 0.2, zf + 0.87],
        [x, sy1 - 0.31, zf + 0.8],
        [x - 0.01, sy1 - 0.4, zf + 0.62],
        [x - 0.02, sy1 - 0.43, ss + 0.045],
        [x - 0.03, sy1 - 0.52, ss + 0.018],
        [x - 0.05, sy0 + 0.2, ss + 0.022],
        [x - 0.07, sy0 + 0.03, ss + 0.01],
        [x - 0.075, sy0 - 0.018, ss - 0.05],
        [x - 0.08, sy0 - 0.02, ss - 0.17],
        [x - 0.082, sy0 - 0.018, ss - 0.26],
      ],
      0.5,
      [1, 0.02],
      'plaid',
      {
        falten: 2.6,
        amp: 0.012,
        h: [0.5, 0.4, 0.15, 0.1, 0.35, 0.5, 0.3, 0.15, 0.15, 0.2, 0.6, 1, 1],
        fransen: 0.055,
        seed: 9,
        nu: 16,
        nv: 52,
        fm: F(0xc9a04a, 0.95),
        nurEnde: true,
      }
    );
    // creases of shadow where the parts meet
    HI.bodenKante(L, 'x', sx0 + 0.17, sx1 - 0.17, sy1 - 0.27, sy1 - 0.42, ss + 0.004, 1);
  }
  function couchtisch(L, B, BW) {
    const { zf } = B,
      z = zf + 0.42;
    gB(L, -1.62, -0.92, 0.86, 1.34, z - 0.028, z, BW.wood, { bevel: 0.008, cast: false });
    gB(L, -1.58, -0.96, 0.885, 0.9, z - 0.08, z - 0.028, BW.wood, N);
    gB(L, -1.58, -0.96, 1.3, 1.315, z - 0.08, z - 0.028, BW.wood, N);
    for (const x of [-1.6, -0.955]) gB(L, x, x + 0.015, 0.9, 1.3, z - 0.08, z - 0.028, BW.wood, N);
    for (const [lx, ly] of [
      [-1.58, 0.9],
      [-0.96, 0.9],
      [-1.58, 1.3],
      [-0.96, 1.3],
    ])
      put(L, new THREE.CylinderGeometry(0.021, 0.013, 0.392, 12), BW.wood, lx, ly, zf + 0.196, N);
    // a board under it for the papers
    gB(L, -1.56, -0.98, 0.91, 1.29, zf + 0.14, zf + 0.154, BW.wood, N);
    hier(L, -1.36, 1.1, zf + 0.154, 12, q => {
      gB(q, -0.15, 0.15, -0.1, 0.1, 0, 0.004, F(0xe6e0d0, 0.9), N);
      HI.liegt(q, 'heft', 0.2, 0.28, 0, 0, 0.0046, 90);
    });
    hier(L, -1.1, 1.08, zf + 0.154, -8, q => {
      gB(q, -0.15, 0.15, -0.15, 0.15, 0, 0.0045, F(0xa5522c, 0.8), N);
      HI.liegt(q, 'platte', 0.3, 0.3, 0, 0, 0.0049);
    });
    // tea for two: the pot on its warmer, cups on saucers, a bowl of biscuits
    hier(L, -1.34, 1.13, z, 0, q => {
      put(q, new THREE.TorusGeometry(0.055, 0.0045, 6, 24), MAT.brass, 0, 0, 0.05, { rx: Math.PI / 2, cast: false });
      put(q, new THREE.TorusGeometry(0.062, 0.004, 6, 24), MAT.brass, 0, 0, 0.004, { rx: Math.PI / 2, cast: false });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        stab(
          q,
          [Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0.004],
          [Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.05],
          0.0032,
          MAT.brass,
          6,
          0.0032,
          N
        );
      }
      zyl(q, 0, 0, 0.001, 0.018, 0.019, F(0xf1ead6, 0.6), 12);
      zyl(q, 0, 0, 0.018, 0.026, 0.0012, F(0x1d1a18, 1), 4);
    });
    hier(L, -1.34, 1.13, z + 0.053, -28, q => HI.teekanne(q, KM.porcelain, 0.95));
    for (const [x, y, m, a] of [
      [-1.08, 1.2, KM.porcelain, 40],
      [-1.52, 1.19, KM.porcelain, 160],
    ]) {
      put(
        L,
        lathe(
          [
            [0, 0],
            [0.035, 0],
            [0.068, 0.011],
            [0.067, 0.013],
            [0.034, 0.004],
            [0, 0.0035],
          ],
          22
        ),
        m,
        x,
        y,
        z,
        N
      );
      hier(L, x, y, z + 0.004, a, q => {
        put(
          q,
          lathe(
            [
              [0, 0],
              [0.02, 0],
              [0.022, 0.006],
              [0.038, 0.045],
              [0.04, 0.056],
              [0.038, 0.056],
              [0.034, 0.044],
              [0, 0.042],
            ],
            20
          ),
          m,
          0,
          0,
          0,
          N
        );
        zyl(q, 0, 0, 0.042, 0.0425, 0.0335, F(0x8a4a1f, 0.12), 18);
        put(q, new THREE.TorusGeometry(0.015, 0.0032, 5, 12, 4.4), m, 0.042, 0, 0.033, { rz: -2.2, cast: false });
      });
      stab(L, [x + 0.045, y - 0.035, z + 0.0125], [x + 0.03, y + 0.05, z + 0.013], 0.0018, HD.STAHL, 5, 0.0015, N);
      HI.rund(L, x, y, 0.06, z, 0.03, 2);
    }
    hier(L, -1.29, 0.97, z, 0, q => {
      put(
        q,
        lathe(
          [
            [0, 0],
            [0.04, 0],
            [0.046, 0.006],
            [0.086, 0.036],
            [0.083, 0.037],
            [0.04, 0.009],
            [0, 0.008],
          ],
          24
        ),
        F(0x7f9f98, 0.3),
        0,
        0,
        0,
        N
      );
      const R = rng(14);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.045 * Math.sqrt(i / 9),
          k = zyl(
            q,
            Math.cos(a) * r,
            Math.sin(a) * r,
            0.012 + i * 0.0032,
            0.02 + i * 0.0032,
            0.021,
            F(i % 2 ? 0xb9854a : 0xcf9f5c, 0.95),
            12
          );
        k.rotation.x = (R() - 0.5) * 0.5;
        k.rotation.z = (R() - 0.5) * 0.5;
      }
    });
    // a hand of cards laid down, the rest of the pack
    hier(L, -1.03, 0.98, z, 18, q => {
      gB(q, -0.03, 0.03, -0.044, 0.044, 0, 0.011, F(0xf4f0e4, 0.8), N);
      HI.liegt(q, 'k3', 0.06, 0.088, 0, 0, 0.0113);
    });
    [
      ['k0', -0.045, 14],
      ['k1', 0, -2],
      ['k2', 0.044, -19],
    ].forEach(([k, d, a], i) =>
      HI.liegt(L, k, 0.058, 0.086, -1.07 + d * 0.7, 0.905 + (i === 1 ? 0.006 : 0), z + 0.0008 + i * 0.0006, a)
    );
    // the crossword with its pencil
    HI.liegt(L, 'raetsel', 0.15, 0.183, -1.5, 0.98, z + 0.0008, 12);
    stab(L, [-1.52, 0.93, z + 0.0045], [-1.42, 1.03, z + 0.0045], 0.0036, F(0xc9a23a, 0.6), 6, 0.0036, N);
    stab(L, [-1.42, 1.03, z + 0.0045], [-1.412, 1.038, z + 0.0045], 0.0036, HD.STIEL, 6, 0.0006, N);
    HI.rund(L, -1.34, 1.13, 0.07, z, 0.04, 1);
    HI.rund(L, -1.29, 0.97, 0.06, z, 0.04, 1);
  }
  return { bungalow, sofa, couchtisch, tischtuch, vogel, baer, spuele, KATZE };
})();
window.WOHNEN = WOHNEN;
