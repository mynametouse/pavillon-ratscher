// ===================== v25-drinnen: the rooms of what is planned, as their light sees them (RAEUMENEU) =====================
// The six houses to feel at home in (gbau/gb_haus_*.js: B.lichtRaum, B.licht, panes) and every planned building one can furnish (gbau/gb_innen.js: B.innen.raum
// with its windows, its things, the choice of walls, ceiling and floor). Looked after twice a second: what stands gets its room (drinnen/raumlicht.js), what
// is moved takes it along, what is rebuilt or furnished anew is worked out again.
import { DOORS } from '../core/geo.js';
import { KERN } from '../core/kern.js';
import { GLAMPS, GROOMS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { HSCHEIN } from '../gbau/gb_haus_schein.js';
import { RAUMREIN as RR } from './raum_rein.js';
import { RAUMLICHT } from './raumlicht.js';
import { RAEUME } from './raeume_heute.js';
export const RAEUMENEU = (() => {
  const { lin, oeffnung } = RAEUME;
  const TAU = Math.PI * 2;
  // floor, walls, ceiling: how much they throw back
  const HOLZ = [0.58, 0.46, 0.3],
    DIELE = [0.48, 0.36, 0.22];
  const FARBE = {
    schaeferwagen: { boden: [0.38, 0.23, 0.13], wand: [0.62, 0.55, 0.42], decke: [0.5, 0.38, 0.24] },
    jurte: { boden: [0.36, 0.22, 0.13], wand: [0.62, 0.57, 0.47], decke: [0.7, 0.64, 0.52] },
    rundhaus: { boden: [0.36, 0.22, 0.13], wand: [0.5, 0.38, 0.25], decke: [0.52, 0.42, 0.28] },
    teehaus: { boden: [0.56, 0.51, 0.33], wand: [0.5, 0.39, 0.26], decke: [0.5, 0.41, 0.27] },
    baumhaus: { boden: [0.48, 0.36, 0.22], wand: [0.6, 0.48, 0.32], decke: [0.52, 0.4, 0.26] },
    'fass-sauna': { boden: [0.46, 0.33, 0.19], wand: [0.52, 0.37, 0.21], decke: [0.52, 0.37, 0.21] },
  };
  const rahmen = L => () => ({ cx: L.r.cx, cy: L.r.cy, c: L.r.c, s: L.r.s, z: L.gz || 0 });
  // ---------------- the six houses ----------------
  // the shape of the room
  function koerper(R) {
    if (R.rund) {
      const [x, y, r, z0, z1] = R.rund;
      return R.kegel ? RR.rund(x, y, r, z0, R.kegel[0], Math.min(R.kegel[1], z1 + 0.4)) : RR.rund(x, y, r, z0, z1);
    }
    if (R.tonne)
      return RR.tonne(R.tonne[0], R.tonne[1], R.tonne[2], R.tonne[3], R.tonne[4], R.tonne[1] - R.tonne[2] * 0.62);
    const b = R.box,
      dach = [];
    if (R.bogen) {
      const [zc, r] = R.bogen,
        w1 = Math.asin(Math.min(0.98, b[1] / r));
      for (let i = -4; i <= 4; i++) {
        const w = (w1 * i) / 4;
        dach.push(RR.ebene([-Math.sin(w), 0, -Math.cos(w)], [r * Math.sin(w), 0, zc + r * Math.cos(w)]));
      }
    }
    if (R.first) {
      const [cx, zw, zf] = R.first,
        h = (b[1] - b[0]) / 2;
      dach.push(RR.ebene([-(zf - zw), 0, -h], [cx + h, 0, zw]), RR.ebene([zf - zw, 0, -h], [cx - h, 0, zw]));
    }
    return RR.quader(...b, dach);
  }
  // its panes as openings: each a square of the pane's size
  function scheiben(B) {
    return HSCHEIN.fenster(B).map(f => {
      const h = Math.sqrt(f.a) / 2,
        n = f.n,
        liegt = Math.abs(n[2]) > 0.8,
        u = liegt ? [1, 0, 0] : [-n[1], n[0], 0].map(v => v / Math.hypot(n[0], n[1])),
        v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      return { g: 'fest', t: 0.8 * f.t, dach: null, c: f.c.slice(), n, u: u.map(q => q * h), v: v.map(q => q * h) };
    });
  }
  // cloth lets the day in all over: the skin of the yurt as faint openings
  function tuch(R, t) {
    const [x, y, r, z0] = R.rund,
      [zw, zk] = R.kegel,
      out = [];
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        l = Math.hypot(r * 0.8, (zk - zw) * 0.8) / 2;
      const m = 0.58,
        nz = -r,
        nr = -(zk - zw),
        q = Math.hypot(nr, nz);
      out.push({
        g: 'fest',
        t,
        dach: null,
        c: [x + c * r * m, y + s * r * m, zw + (zk - zw) * (1 - m) - 0.05],
        n: [(c * nr) / q, (s * nr) / q, nz / q],
        u: [-s * r * 0.2, c * r * 0.2, 0],
        v: [
          ((-c * r) / Math.hypot(r, zk - zw)) * l,
          ((-s * r) / Math.hypot(r, zk - zw)) * l,
          ((zk - zw) / Math.hypot(r, zk - zw)) * l,
        ],
      });
      out.push({
        g: 'fest',
        t: t * 0.5,
        dach: null,
        c: [x + c * r, y + s * r, (z0 + zw) / 2 + 0.3],
        n: [-c, -s, 0],
        u: [-s * r * 0.3, c * r * 0.3, 0],
        v: [0, 0, (zw - z0) / 2 - 0.35],
      });
    }
    return out;
  }
  const GROSS = new Set(['glas', 'leucht', 'papierwand', 'glut', 'dach_glas', 'pflanze', 'heckelaub', 'maschen']);
  function dinge(B, T) {
    const out = [];
    for (const p of B.parts) {
      if (p.t !== 'box' || GROSS.has(p.m)) continue;
      const a = p.a;
      if ([a[1] - a[0], a[3] - a[2], a[5] - a[4]].filter(v => v > 0.24).length < 2) continue;
      if (RR.tiefe({ teile: [T] }, (a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2) < 0.06) continue;
      out.push(a.slice(0, 6));
      if (out.length > 40) break;
    }
    return out;
  }
  const tueren = L => (L.doors || []).map(k => DOORS[k]).filter(Boolean);
  const auf = L => tueren(L).reduce((m, d) => Math.max(m, Math.min(1, Math.max(0, d.t || 0))), 0);
  const tuerOeffnung = (L, zf) =>
    (L.B.doors || []).slice(0, 2).map(d => {
      const s = d.dir < 0 ? -1 : 1;
      return oeffnung('x', d.y, 1, Math.min(d.x, d.x + s * d.w), Math.max(d.x, d.x + s * d.w), zf, d.z1 || zf + 1.9, {
        g: 'tuer',
        t: 0.95,
        dach: [0.4, 1.1],
      });
    });
  // the real light that stands at one of its lamps now
  const echt = id => {
    const k = GARTEN.cur();
    return typeof k === 'string' && k.startsWith('gginnen:' + id + ':') ? k : null;
  };
  function haus(id, L) {
    const B = L.B,
      R = B.lichtRaum,
      T = koerper(R),
      // the lamps in the room: the big one (the garden's real light stands at it), and the candles, strings of bulbs and small ones together
      IN = (B.licht || []).filter(l => RR.tiefe({ teile: [T] }, ...l.c) > -0.02),
      gross = IN.reduce((m, l) => (l.k > (m ? m.k : 1) ? l : m), null),
      klein = IN.filter(l => l !== gross);
    RAUMLICHT.an(id, {
      rahmen: rahmen(L),
      r: 2.6,
      raum: () => ({
        teile: [T],
        oeff: [
          ...scheiben(B),
          ...(L.it.typ === 'jurte' ? tuch(R, 0.11) : []),
          ...tuerOeffnung(L, R.box ? R.box[4] : R.rund ? R.rund[3] : R.tonne[1] - 0.6).filter(
            q => RR.tiefe({ teile: [T] }, q.c[0], q.c[1], q.c[2]) > -0.4
          ),
        ],
        moebel: dinge(B, T),
        farbe: FARBE[L.it.typ] || { boden: DIELE, wand: HOLZ, decke: HOLZ },
        hell: { 'fass-sauna': 0.8, teehaus: 1.35 }[L.it.typ] || 1,
        lampen: [
          ...(gross ? [{ g: 'gross', c: gross.c }] : []),
          ...(klein.length ? [{ g: 'klein', orte: klein.map(l => [...l.c, l.k]) }] : []),
        ],
      }),
      stand: () => ({ tuer: auf(L) }),
      lampen() {
        const d = HSCHEIN.dunkel();
        if (d < 0.02) return [];
        const e = echt(id),
          rec = gross && e && GLAMPS.find(l => l.key === e),
          // (cosy, not lit up: the dusk itself brings the rest, raum_rein.js; the sauna's one lamp is small and shaded)
          st = { 'fass-sauna': 0.8, teehaus: 1.7, rundhaus: 1.25, schaeferwagen: 1.25 }[L.it.typ] || 1.1, // (teehaus: its lamp hangs higher since v25-sinn)
          warm = k => [1, 0.56, 0.22].map(v => v * k * st * d);
        return [
          ...(gross
            ? [
                {
                  g: 'gross',
                  direkt: !(rec && Math.hypot(rec.lx - gross.c[0], rec.ly - gross.c[1]) < 0.4),
                  farbe: warm(gross.k),
                },
              ]
            : []),
          { g: 'klein', direkt: true, farbe: warm(1) },
        ];
      },
    });
  }
  // ---------------- a planned building one can furnish ----------------
  const WANDF = { v: ['x', 1], h: ['x', -1], l: ['y', -1], r: ['y', 1] };
  const FARBWAHL = {
    // gbau/gb_innen_raum.js: walls, ceiling, floor as chosen (hex of the swatch, darkened to what it throws back)
    von(liste, v, sonst) {
      const q = v && Array.isArray(liste) ? liste.find(e => e.id === v) : null,
        c = q && q.hex;
      return Number.isFinite(c) && v !== 'roh' ? lin(c).map(w => 0.05 + 0.85 * w) : sonst;
    },
  };
  function geplant(id, L) {
    const I = L.B.innen,
      R = I.raum,
      zf = R.zf,
      // (every option, the type's own ones too: what was not chosen is not in the plan)
      o = GBKAT.opts(L.it.typ, L.it.o || {}),
      // which lining it really wears: chosen, or brought by the room's set
      traegt = k => {
        const p = (L.B.parts || []).find(q => q.m && q.m.startsWith(k));
        return p ? p.m.slice(3) : 'roh';
      };
    RAUMLICHT.an(id, {
      rahmen: rahmen(L),
      r: Math.max(R.hw, R.hd) * 1.2,
      raum() {
        const zE = zf + R.zh,
          tan = Math.tan(((o.neig || 0) * Math.PI) / 180),
          pult = o.dach === 'pult' || o.dach === 'flach',
          offen = R.kind !== 'sauna' && (R.dach || pult),
          dach = [];
        let z1 = zE;
        if (offen && R.dach) {
          const D = R.dach,
            h = (D.first === 'giebel' ? D.w : D.d) / 2,
            q = h * D.tan;
          z1 = zE + q + 0.12;
          for (const s of [-1, 1])
            dach.push(
              D.first === 'giebel'
                ? RR.ebene([-s * D.tan, 0, -1], [s * h, 0, zE + 0.12])
                : RR.ebene([0, -s * D.tan, -1], [0, s * h, zE + 0.12])
            );
        } else if (offen && pult) {
          // (gb_bau.js topOf: low at the back, the plate at o.h; the boards lie on the rafters)
          const zP = zf + (o.h || R.zh);
          z1 = zP + o.d * tan + 0.16;
          dach.push(RR.ebene([0, tan, -1], [0, -o.d / 2, zP + 0.16]));
        }
        const T = RR.quader(-R.hw, R.hw, -R.hd, R.hd, zf, z1, dach),
          ueb = Math.max(0.1, o.ueb ?? 0.3),
          oeff = R.fenster.map(f => {
            const [run, k] = WANDF[f.wand],
              c = k * (run === 'x' ? R.hd : R.hw),
              vorn = f.wand === 'v' && R.ver > 0;
            return oeffnung(run, c, k, f.a0, f.a1, zf + f.s, zf + f.h, {
              t: 0.72,
              dach: vorn
                ? [R.ver, Math.max(0.3, R.zh - (f.s + f.h) / 2 + 0.1)]
                : [ueb, Math.max(0.25, R.zh - (f.s + f.h) / 2)],
            });
          });
        if (R.tuer) {
          const glas = (L.B.doors[0] || {}).glas,
            d = [Math.max(0.3, R.ver || 0.3), 0.9];
          if (glas)
            oeff.push(
              oeffnung('x', R.hd, 1, R.tuer.a0 + 0.12, R.tuer.a1 - 0.12, zf + 0.95, zf + 1.85, { t: 0.6, dach: d })
            );
          oeff.push(oeffnung('x', R.hd, 1, R.tuer.a0, R.tuer.a1, zf, zf + 2, { g: 'tuer', t: 0.95, dach: d }));
        }
        const M = [];
        for (const e of I.liste) {
          const h = GBINNEN.huelle(e, R);
          if (!h || h[1] - h[0] < 0.25 || h[3] - h[2] < 0.25 || h[5] - h[4] < 0.05 || GBINNEN.flach(GBINNEN.ding(e.d)))
            continue;
          M.push([h[0], h[1], h[2], h[3], h[4] + zf, h[5] + zf]);
        }
        for (const f of R.fest || []) M.push([f[0], f[1], f[2], f[3], f[4] + zf, f[5] + zf]);
        const G = window.GBINNENRAUM || {};
        return {
          teile: [T],
          oeff,
          moebel: M.slice(0, 26),
          farbe: {
            boden: FARBWAHL.von(G.BODEN, traegt('ib_'), DIELE),
            wand: FARBWAHL.von(G.WAND, traegt('iw_'), HOLZ),
            decke: FARBWAHL.von(
              G.DECKE,
              traegt('ic_') === 'hell' ? 'hell' : traegt('ic_') === 'weiss' ? 'weiss' : 'roh',
              HOLZ
            ),
          },
          hell: R.kind === 'sauna' ? 0.62 : 1,
          lampen: GLAMPS.filter(l => l.key.startsWith('gginnen:' + id + ':')).map(l => ({
            g: l.key,
            c: [l.lx, l.ly, l.z - (L.gz || 0) - 0.05],
          })),
        };
      },
      stand: () => ({ tuer: auf(L) }),
      lampen: () =>
        GLAMPS.filter(l => l.key.startsWith('gginnen:' + id + ':') && GARTEN.isOn(l.key)).map(l => ({
          g: l.key,
          direkt: false, // (natur-innen: the others light what is near them through NAHLICHT)
          farbe: lin(l.color).map(v => v * l.inten * (GARTEN.cur() === l.key ? 1 : 0.62)),
        })),
    });
  }
  // ---------------- what stands ----------------
  const DA = new Map(); // id → how it was when its room was worked out
  const zeichen = L => {
    const B = L.B;
    if (B.lichtRaum) return 'h' + L.key;
    const I = B.innen;
    if (!I || !I.raum || !I.raum.tuer || !B.facts || B.facts.glas) return '';
    return (
      'i' +
      L.key +
      JSON.stringify(I.liste.map(e => [e.d, e.x, e.y, e.az, e.z])) +
      [L.it.o.iw, L.it.o.ik, L.it.o.ib].join()
    );
  };
  // by day the eye opens in them too, as in the bungalow and the wooden house (render/modes.js; how far: 1 as in the pavilion), less at an open front
  GROOMS.push((x, y, z) => {
    for (const [id, L] of GB3D.LIVE) {
      const E = DA.has(id) && RAUMLICHT.ALL.get(id);
      // (after dark that closes it a little, for the lamp's sake; where none burns it stays wide open)
      if (!E || !E.sol || (E.nacht > 0.3 && !E.brennt)) continue;
      const F = E.rahmen(),
        dx = x - F.cx,
        dy = y - F.cy;
      if (Math.abs(dx) + Math.abs(dy) > 12) continue;
      const d = RR.tiefe(E.sol.R, dx * F.c + dy * F.s, -dx * F.s + dy * F.c, z + 0.3 - F.z);
      if (d > 0) return Math.min(1, d / 0.4) * (E.nacht > 0.3 ? 0.45 : 0.8);
    }
    return 0;
  });
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 0.5) return;
    acc = 0;
    for (const id of DA.keys())
      if (!GB3D.LIVE.has(id)) {
        RAUMLICHT.weg(id);
        DA.delete(id);
      }
    for (const [id, L] of GB3D.LIVE) {
      const alt = DA.get(id);
      if (alt && alt.L === L && alt.liste === (L.B.innen && L.B.innen.liste)) continue;
      const z = zeichen(L);
      if (alt && alt.z === z && alt.L === L) {
        alt.liste = L.B.innen && L.B.innen.liste;
        continue;
      }
      DA.set(id, { L, z, liste: L.B.innen && L.B.innen.liste });
      if (!z) RAUMLICHT.weg(id);
      else if (z[0] === 'h') haus(id, L);
      else geplant(id, L);
    }
  }, 'drinnen/raeume_neu');
  return { DA, haus, geplant, koerper, scheiben, tuch };
})();
window.RAEUMENEU = RAEUMENEU;
