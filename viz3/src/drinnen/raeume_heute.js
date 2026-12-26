// ===================== v25-drinnen: the rooms of the houses of today, as their light sees them (RAEUME) =====================
// For drinnen/raumlicht.js: of which bodies a room is made, where its windows are and what stands out over them, what throws a shade in it (the furniture's
// colliders, as the houses' modules set them), how much floor, walls and ceiling throw back. In each house's own frame (garden/site_base.js rotDesc).
import { BUILD, COL, DOORS } from '../core/geo.js';
import { BLD, HAUSWAENDE, rotDesc } from '../garden/site_base.js';
import { HUELLE } from '../garden/huelle.js';
import { GACTS, GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { CV } from '../garden/carport.js';
import { GARAGE } from '../garden/garage.js';
import { WORKS } from '../garden/workshop.js';
import { RAUMREIN as RR } from './raum_rein.js';
import { RAUMLICHT } from './raumlicht.js';
export const RAEUME = (() => {
  // an opening in a wall: run 'x' | 'y' along it, c its inner face, k the way out (+1 | −1), a0 … a1 along it, s … h its sill and head; o: { g, t, dach }
  const GLAS = 0.68; // what a pane with its frame and bars lets through
  const oeffnung = (run, c, k, a0, a1, s, h, o = {}) => {
    const m = (a0 + a1) / 2,
      b = (a1 - a0) / 2,
      z = (s + h) / 2;
    return {
      g: o.g || 'fest',
      t: o.t ?? GLAS,
      dach: o.dach || null,
      c: run === 'x' ? [m, c, z] : [c, m, z],
      n: run === 'x' ? [0, -k, 0] : [-k, 0, 0],
      u: run === 'x' ? [b, 0, 0] : [0, b, 0],
      v: [0, 0, (h - s) / 2],
    };
  };
  // what stands in the house: its colliders that are no walls
  const NICHT = new Set(['wall', 'step', 'zaun']);
  const jetztDa = c => (c[7] ?? 0) <= (window.PHASE | 0) && (c[8] ?? 1e9) > (window.PHASE | 0);
  function moebel(r, box, mehr = [], nur = null) {
    const out = [];
    for (const c of COL) {
      const q = c[9];
      if (NICHT.has(c[6]) || !jetztDa(c)) continue;
      if (nur ? c[6] !== nur : !q || Math.abs(q.cx - r.cx) + Math.abs(q.cy - r.cy) + Math.abs(q.c - r.c) > 0.01)
        continue;
      const m = [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, (c[4] + c[5]) / 2];
      if (!box.some(b => m[0] > b[0] && m[0] < b[1] && m[1] > b[2] && m[1] < b[3] && m[2] > b[4] && m[2] < b[5]))
        continue;
      if (c[1] - c[0] < 0.12 || c[3] - c[2] < 0.12) continue;
      out.push(c.slice(0, 6));
    }
    return out.concat(mehr);
  }
  const lin = h => [16, 8, 0].map(s => Math.pow(((h >> s) & 255) / 255, 2.2));
  const lampen = b => () =>
    GLAMPS.filter(l => l.b === b && l.inten && GARTEN.isOn(l.key)).map(l => ({
      g: l.key,
      direkt: GARTEN.cur() !== l.key,
      farbe: lin(l.color).map(v => v * l.inten),
    }));
  // … where they hang; the lanterns outside belong to the house, not to its room
  const stellen = (b, teile, ox = 0, oy = 0) =>
    GLAMPS.filter(l => l.b === b && l.inten)
      .map(l => ({ g: l.key, c: [l.lx - ox, l.ly - oy, l.z - 0.06] }))
      .filter(l => RR.tiefe({ teile }, ...l.c) > -0.12);
  const offen = key => (DOORS[key] ? Math.min(1, Math.max(0, DOORS[key].t)) : 0);
  const vorhang = k => {
    const a = GACTS.find(q => q.key === 'vorhang:' + k);
    return 1 - 0.8 * ((a && a.st && a.st.f) || 0);
  };
  const rahmen =
    (b, ox = 0, oy = 0) =>
    () =>
      rotDesc(b, ox, oy);
  const da = b => () => !b.weg;
  // ---------------- the bungalow: its room open up to the ridge, the annex with its flat ceiling ----------------
  function bungalow() {
    const b = BLD.bungalow,
      zf = 0.14,
      VOR = { N: [1.25, 1.05], S: [0.35, 1.3], W: [0.45, 0.55], AE: [1.45, 0.4], AN: [0.12, 0.6] },
      HANG = { W0: 'sofa', N1: 'nordost', S1: 'hinten', AE0: 'anbau' };
    RAUMLICHT.an('bungalow', {
      rahmen: rahmen(b),
      da: da(b),
      r: 3.4,
      raum() {
        const k = 0.42,
          z = 2.13,
          teile = [
            RR.quader(-2.4, 2.4, -2.4, 2.4, zf, 3.2, [
              RR.ebene([0, -k, -1], [0, 2.4, z]),
              RR.ebene([0, k, -1], [0, -2.4, z]),
            ]),
            RR.quader(-2.4, 1.4, -3.9, -2.3, zf, 1.985),
          ],
          oeff = [];
        for (const W of HUELLE.waende('bungalow') || [])
          for (const o of W.ops) {
            const dach = VOR[W.id] || null;
            if (o.art === 'tuer' || o.s < 0.45) {
              const key = W.id === 'N' ? 'bungalowN' : 'bungalowS';
              if (W.id === 'N') oeff.push(oeffnung(W.run, W.inn, W.k, -0.34, 0.34, 1.06, 1.9, { t: 0.5, dach }));
              oeff.push(oeffnung(W.run, W.inn, W.k, o.a0, o.a1, zf, o.h, { g: 'tuer:' + key, t: 0.95, dach }));
            } else
              oeff.push(
                oeffnung(W.run, W.inn, W.k, o.a0, o.a1, o.s, o.h, {
                  g: HANG[o.id] ? 'vorhang:' + HANG[o.id] : 'fest',
                  dach,
                })
              );
          }
        return {
          teile,
          oeff,
          moebel: moebel(
            rotDesc(b),
            teile.map(t => t.box)
          ),
          farbe: { boden: [0.26, 0.145, 0.09], wand: [0.8, 0.77, 0.7], decke: [0.56, 0.42, 0.27] },
          lampen: stellen(b, teile),
        };
      },
      stand: () => ({
        'tuer:bungalowN': offen('bungalowN'),
        'tuer:bungalowS': offen('bungalowS'),
        ...Object.fromEntries(Object.values(HANG).map(k => ['vorhang:' + k, vorhang(k)])),
      }),
      lampen: lampen(b),
    });
  }
  // ---------------- the wooden house: one slope, a band of windows to the west ----------------
  function holzhaus() {
    const b = BLD.holzhaus,
      hx = b.L / 2,
      hy = b.W / 2,
      T = 0.08,
      zf = 0.37,
      zL = 0.35 + 2.2,
      dz = 0.32;
    RAUMLICHT.an('holzhaus', {
      rahmen: rahmen(b),
      da: da(b),
      r: 2.4,
      raum() {
        const k = dz / (2 * hx),
          teile = [
            RR.quader(-hx + T, hx - T, -hy + T, hy - T, zf, zL + dz + 0.05, [
              RR.ebene([k, 0, -1], [-hx, 0, zL + 0.03]),
            ]),
          ];
        return {
          teile,
          oeff: [
            oeffnung('y', -hx + T, -1, -1.5, 1.5, 0.35 + 0.95, 0.35 + 2.05, { dach: [0.35, 0.75] }),
            oeffnung('x', -hy + T, -1, -1.2, -0.6, 0.35 + 1.05, 0.35 + 1.65, { dach: [0.3, 1] }),
            oeffnung('x', hy - T, 1, -1.3, -0.45, zf, 0.35 + 2, { g: 'tuer', t: 0.95, dach: [0.3, 1.2] }),
          ],
          moebel: moebel(
            rotDesc(b),
            teile.map(t => t.box)
          ),
          farbe: { boden: [0.32, 0.22, 0.14], wand: [0.66, 0.55, 0.38], decke: [0.6, 0.5, 0.35] },
          lampen: stellen(b, teile),
        };
      },
      stand: () => ({ tuer: offen('holzhaus') }),
      lampen: lampen(b),
    });
  }
  // ---------------- the washhouse: one small window under the eave ----------------
  function waschhaus() {
    const b = BLD.washhouse,
      hx = b.L / 2,
      hy = b.W / 2,
      T = 0.06,
      z0 = 0.1,
      zh = 2.25,
      zl = 2.0;
    RAUMLICHT.an('washhouse', {
      rahmen: rahmen(b),
      da: da(b),
      r: 1.5,
      raum() {
        const k = (zl - zh) / (2 * hy),
          teile = [
            RR.quader(-hx + T, hx - T, -hy + T, hy - T, z0, zh + 0.08, [RR.ebene([0, k, -1], [0, -hy, zh + 0.04])]),
          ];
        return {
          teile,
          oeff: [
            oeffnung('x', hy - T, 1, -0.25, 0.25, z0 + 1.4, z0 + 1.78, { dach: [0.25, 0.4] }),
            oeffnung('y', -hx + T, -1, -0.42, 0.42, z0, z0 + 1.92, { g: 'tuer', t: 0.95, dach: [0.3, 1.1] }),
          ],
          moebel: moebel(
            rotDesc(b),
            teile.map(t => t.box)
          ),
          farbe: { boden: [0.07, 0.075, 0.085], wand: [0.44, 0.3, 0.18], decke: [0.4, 0.28, 0.17] },
          lampen: stellen(b, teile),
        };
      },
      stand: () => ({ tuer: offen('washhouse') }),
      lampen: lampen(b),
    });
  }
  // ---------------- the caravan under its carport ----------------
  function wohnwagen() {
    const b = BLD.carport;
    if (CV.cvx === undefined) return;
    const X0 = -2.465,
      X1 = 2.465,
      HW = 1.065,
      zf = 0.5,
      Z1 = 2.545;
    RAUMLICHT.an('wohnwagen', {
      trocken: true, // (no rain on its panes: scheiben.js)
      rahmen: rahmen(b, CV.cvx, CV.cvy),
      da: da(b),
      r: 2.2,
      raum() {
        // the rounded front: planes on the arc
        const rund = [22.5, 45, 67.5].map(a => {
            const w = (a * Math.PI) / 180,
              c = Math.cos(w),
              s = Math.sin(w);
            return RR.ebene([c, 0, -s], [X0 + 0.585 - 0.585 * c, 0, Z1 - 0.585 + 0.585 * s]);
          }),
          teile = [RR.quader(X0, X1, -HW, HW, zf, Z1, rund)],
          oeff = CV.windows.map(([sy, x0, x1, z0, z1]) =>
            oeffnung('x', sy * HW, sy, x0, x1, z0, z1, { t: 0.74, dach: sy > 0 ? [1.4, 1.35] : [0.75, 1.1] })
          );
        oeff.push(oeffnung('y', X0 + 0.05, -1, -0.85, 0.85, 1.32, 2.25, { t: 0.7, dach: [0.5, 1.2] }));
        oeff.push(oeffnung('y', X1, 1, -0.7, 0.7, 1.62, 2.18, { t: 0.7, dach: [0.3, 1.1] }));
        oeff.push(oeffnung('x', HW, 1, 0.2, 0.85, 0.55, 2.25, { g: 'tuer', t: 0.95, dach: [1.4, 1.3] }));
        return {
          teile,
          oeff,
          moebel: moebel(
            rotDesc(b, CV.cvx, CV.cvy),
            teile.map(t => t.box)
          ),
          farbe: { boden: [0.28, 0.21, 0.14], wand: [0.7, 0.66, 0.56], decke: [0.78, 0.76, 0.68] },
          lampen: stellen(b, teile, CV.cvx, CV.cvy),
        };
      },
      stand: () => ({ tuer: offen('caravan') }),
      lampen: lampen(b),
    });
  }
  // ---------------- the old tin garage: its gate to the north, a strip of light under the eaves ----------------
  const heute = () => (window.PHASE | 0) < 1;
  function garage() {
    const Z0 = GARAGE.Z0,
      HW = Z0 + 2.1,
      { x0, x1, z1 } = GARAGE.OP,
      T = Object.fromEntries(
        GARAGE.leaves.filter(l => l.key === 'garageW' || l.key === 'garageO').map(l => [l.key, l])
      ),
      lat = GLAMPS.find(l => l.key === 'garage-laterne');
    if (!T.garageW) return;
    RAUMLICHT.an('garage', {
      rahmen: () => GARAGE.lage(),
      da: () => heute() && !GARAGE.off,
      r: 2.8,
      raum() {
        const k = 0.4 / 2.12,
          zt = HW + 0.08 + k * 0.12,
          teile = [
            RR.quader(0.1, 3.9, 0.1, 3.9, Z0, HW + 0.5, [
              RR.ebene([k, 0, -1], [0, 0, zt]),
              RR.ebene([-k, 0, -1], [4, 0, zt]),
            ]),
          ],
          dach = [0.14, 1.2]; // (over the middle of the opening)
        return {
          teile,
          oeff: [
            oeffnung('x', 3.9, 1, x0, 2, Z0, z1, { g: 'tor:garageW', t: 1, dach }),
            oeffnung('x', 3.9, 1, 2, x1, Z0, z1, { g: 'tor:garageO', t: 1, dach }),
            // (over the side walls the sheet rests on brackets)
            oeffnung('y', 0.1, -1, 0.12, 3.88, HW, HW + 0.07, { t: 0.9, dach: [0.2, 0.03] }),
            oeffnung('y', 3.9, 1, 0.12, 3.88, HW, HW + 0.07, { t: 0.9, dach: [0.2, 0.03] }),
          ],
          moebel: moebel(
            null,
            teile.map(t => t.box),
            [],
            'garage'
          ),
          farbe: { boden: [0.3, 0.295, 0.28], wand: [0.27, 0.3, 0.31], decke: [0.34, 0.33, 0.31] },
          lampen: [{ g: 'roehre', orte: [-0.4, 0, 0.4].map(d => [2 + d, 2, HW - 0.16, 1 / 3]) }].concat(
            lat ? stellen(lat.b, teile) : []
          ),
        };
      },
      stand: () => ({ 'tor:garageW': T.garageW.k, 'tor:garageO': T.garageO.k }),
      lampen: () =>
        (GARAGE.tube.emissiveIntensity > 0.5
          ? [{ g: 'roehre', direkt: false, farbe: lin(0xeef3ff).map(v => v * 5.5) }]
          : []
        ).concat(lat ? lampen(lat.b)() : []),
    });
  }
  // ---------------- the workshop of today: a lean-to open to the north, its annex under clear sheets open to the east as well ----------------
  function werkstatt() {
    const W = BUILD.werkstatt,
      t = WORKS.T0;
    if (!W || !t) return;
    const [px, py] = W.pivot,
      A0 = t.LX0 - px,
      A1 = t.LX1 - px,
      E1 = t.EX1 - px,
      yb = t.LYB - py,
      yf = t.LYF - py,
      zf = 0.013;
    RAUMLICHT.an('werkstatt', {
      offen: true, // (the wind blows leaves in)
      rahmen() {
        const o = W.tf(px, py),
          a = W.tf(px + 1, py);
        return { cx: o[0], cy: o[1], c: a[0] - o[0], s: a[1] - o[1] };
      },
      // (V48: gone when a draft takes the lean-to away – its light stayed there, a brown patch with sharp edges on the lawn before the new hall)
      da: () => heute() && !W.weg,
      r: 3.4,
      raum() {
        const k = 0.13,
          teile = [
            RR.quader(A0, A1, yb, yf, zf, 2.5, [RR.ebene([0, k, -1], [0, yf + 0.35, 2.43])]),
            RR.quader(A1 - 0.06, E1, yb, yf, zf, 2.35, [RR.ebene([0, k, -1], [0, yf + 0.3, 2.28])]),
          ],
          ym = (yb + yf) / 2,
          hy = (yf - yb) / 2,
          zd = 2.28 + k * (ym - yf - 0.3);
        return {
          teile,
          oeff: [
            oeffnung('x', yf, 1, A0 + 0.1, A1, zf, 2.21, { t: 0.92, dach: [0.4, 1.34] }),
            oeffnung('x', yf, 1, A1, E1 - 0.1, zf, 2.08, { t: 0.92 }),
            oeffnung('y', E1, 1, yb + 0.05, yf - 0.05, zf, 1.95, { t: 0.94 }),
            oeffnung('y', A0, -1, yf - 0.75, yf - 0.05, zf, 2.2, { t: 0.94, dach: [0.3, 1.25] }),
            // the clear sheets over the annex, dull with age, on their rafters
            {
              g: 'fest',
              t: 0.5,
              dach: null,
              c: [(A1 + E1) / 2, ym, zd - 0.02],
              n: [0, k / Math.hypot(k, 1), -1 / Math.hypot(k, 1)],
              u: [(E1 - A1) / 2, 0, 0],
              v: [0, hy, k * hy],
            },
          ],
          moebel: moebel(
            this.rahmen(),
            teile.map(q => q.box)
          ),
          farbe: { boden: [0.36, 0.35, 0.34], wand: [0.5, 0.37, 0.24], decke: [0.12, 0.11, 0.1] },
          lampen: [{ g: 'strahler', c: [-3.1 - px, -39.3 - py, 1.95] }],
        };
      },
      lampen() {
        const i = window.WLAMP ? Math.round(window.WLAMP.light.intensity * 1.5) / 1.5 : 0;
        return i > 0.2 ? [{ g: 'strahler', direkt: false, farbe: lin(0xfff0dc).map(v => v * i) }] : [];
      },
    });
  }
  bungalow();
  holzhaus();
  waschhaus();
  wohnwagen();
  garage();
  werkstatt();
  return { oeffnung, moebel, stellen, lampen, offen, lin, GLAS, HAUSWAENDE };
})();
window.RAEUME = RAEUME;
