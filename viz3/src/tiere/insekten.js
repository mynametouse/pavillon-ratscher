// ===================== natur-insekten: the garden hums (INSEKTEN) =====================
// Falko, 22.12.2026: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken und so
// weiter … wirklich schöne kleine Details“. This part looks where something blooms round the eye, how warm, windy and wet it is and where the
// sun stands, lets as many of each kind fly as belong there now (tiere/insekten_rein.js knows who and how), draws them
// (tiere/insekten_bild.js) and hands the nearest to the sound (tiere/insekten_ton.js).
// What blooms is read from what is really drawn: the pictures of the bed plants (gbau/gb_karten.js – every mesh in that material, whoever
// planned it: beds, drifts, pots, the planner's perennials), card by card, and on each card the very pixels in the colour of the blossom, so
// a bee lands on the lavender's spike and not beside it; the dots of blossom on planned trees and shrubs; and the flowers of lawn and
// meadow from the vegetation's own table (bewuchs/bw_arten.js: which species, how many, how high, on this day of the year).
// Nothing at all in winter, in the rain, at night, from above (plan, Vogelblick) or away from the garden: no mesh, no step, no picture asked
// for. ?noinsekten leaves them out.
//   INSEKTEN.stand()        { an, da, lage, zahl: { kind: n }, orte, nah, fern, ms, laut, gesehen, err } (tests)
//   INSEKTEN.quelle(fn)     more places to visit from another module: fn(x, y, r, doy) → [{ x, y, z, n?, r?, art }] (site metres)
//   INSEKTEN.debug          zwinge(id, n) a number of a kind whatever the hour · setze(id, x, y, z) · leer() · orte() · tiere() · lage(o)
import * as THREE from 'three';
import { cam, COARSE, QS, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { markDirty } from '../core/assets.js';
import { sun, sunDir } from '../garden/env.js';
import { GRASS } from '../garden/grass.js';
import { MODE } from '../render/modes.js';
import { warmUp } from '../render/render.js';
import { CSMU } from '../foto/schatten_glsl.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { BWARTEN } from '../bewuchs/bw_arten.js';
import { BWKARTE } from '../bewuchs/bw_karte.js';
import { TARTEN } from './tiere_arten.js';
import { TIERE } from './tiere.js';
import { INSREIN } from './insekten_rein.js';
import { INSBILD } from './insekten_bild.js';
import { INSTON } from './insekten_ton.js';
export const INSEKTEN = (() => {
  const I = INSREIN,
    A = I.ARTEN,
    S = {
      an: !QS.has('noinsekten') && !COARSE,
      da: false,
      L: null,
      tiere: [],
      orte: [],
      ox: NaN,
      oy: NaN,
      doy: NaN,
      takt: 0,
      bild: null,
      ms: 0,
      err: '',
      zwang: {},
      lageZwang: null,
      quellen: [],
      neu: true,
      seh: {},
      letzt: 0,
      frisch: true,
    };
  const hyp = Math.hypot,
    R = Math.random,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    grund = (x, y) => {
      const z = KERN.ground(x, y);
      return Number.isFinite(z) ? z : 0;
    },
    h01 = (a, b, c = 0) => {
      const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
      return s - Math.floor(s);
    };
  // how many of each kind may be round one at the most, and how rich the flowers must be for that; near: how far off one still sees it
  const VIEL = {
      biene: { n: 11, halb: 16 },
      hummel: { n: 5, halb: 18 },
      schwebfliege: { n: 4, halb: 14 },
      zitronenfalter: { n: 1, halb: 9 },
      pfauenauge: { n: 1.2, halb: 9 },
      fuchs_kl: { n: 1.2, halb: 9 },
      weissling: { n: 1.6, halb: 9 },
      blaeuling: { n: 1.6, halb: 12 },
    },
    ZEILE = {
      biene: ['biene'],
      hummel: ['erd', 'acker', 'stein'],
      schwebfliege: ['schweb'],
      zitronenfalter: ['zitrone'],
      pfauenauge: ['pfau'],
      fuchs_kl: ['fuchs'],
      weissling: ['weiss'],
      blaeuling: ['blau'],
    },
    // the colour they have as a dot (linear)
    FARBE = {
      biene: [0.11, 0.065, 0.03],
      hummel: [0.05, 0.035, 0.02],
      schwebfliege: [0.22, 0.14, 0.03],
      zitronenfalter: [0.72, 0.66, 0.1],
      pfauenauge: [0.28, 0.07, 0.03],
      fuchs_kl: [0.5, 0.17, 0.04],
      weissling: [0.8, 0.78, 0.68],
      blaeuling: [0.16, 0.24, 0.66],
    };

  // ---------------- the moment: day of the year, the sun, the weather ----------------
  function lage() {
    const t = CLOCK.t,
      min = ((t % 1440) + 1440) % 1440;
    let doy = 160,
      el = 40;
    try {
      const jd = DN.jdOf(t),
        d = new Date((jd - 2440587.5) * 864e5);
      doy = (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1;
      // (a fixed mood of the light – the menu's „Tag“, „Gold“, „Abend“ – is what one sees, whatever the clock says)
      el = DN.active ? DN.sky(jd).sunEl : MODE === 'day' ? 46 : MODE === 'gold' ? 11 : 1.5;
    } catch (e) {}
    const W = WETTER && WETTER.S,
      w = W && W.w,
      c = (W && W.cur) || {};
    const L = {
      doy,
      min,
      el,
      T: w && Number.isFinite(w.temp) ? w.temp : I.klima(doy, min),
      regen: (c.rain || 0) + (c.snow || 0),
      wind: c.wind || 0,
      dir: c.dir || 0,
      wolken: c.cover || 0,
    };
    return S.lageZwang ? Object.assign(L, S.lageZwang) : L;
  }

  // ---------------- what blooms: the bed plants' pictures ----------------
  // cell of the bed atlas → the species that has its blossom there
  const BLUEHT = new Map();
  for (const [art, b] of Object.entries(BWARTEN.beet || {})) {
    const z = b.bilder && b.bilder.bluete && b.bilder.bluete.zelle;
    if (Array.isArray(z)) BLUEHT.set(z[0] + ',' + z[1], { art, farbe: b.farbe });
  }
  const FLECK = new Map();
  let probe = null;
  // where in a cell's picture the blossoms are: up to 14 spots [across 0–1, up 0–1], found by the colour of the species' flower
  function flecken(key) {
    if (FLECK.has(key)) return FLECK.get(key);
    const K = window.GBKARTEN,
      im = K && K.bereit && K.material().map && K.material().map.image,
      B = BLUEHT.get(key);
    if (!im || !im.width || !B) return null;
    const out = [];
    try {
      const [c, r] = key.split(',').map(Number),
        n = 64,
        q = im.width / 8;
      if (!probe) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = n;
        probe = cv.getContext('2d', { willReadFrequently: true });
      }
      probe.clearRect(0, 0, n, n);
      probe.drawImage(im, c * q, r * q, q, q, 0, 0, n, n);
      const d = probe.getImageData(0, 0, n, n).data,
        f = [1, 3, 5].map(i => parseInt(B.farbe.slice(i, i + 2), 16)),
        gut = (x, y) => {
          if (x < 0 || y < 0 || x >= n || y >= n) return 0;
          const o = (y * n + x) * 4;
          if (d[o + 3] < 150) return 0;
          // like the flower's colour, whatever its light
          const a = Math.max(40, d[o] + d[o + 1] + d[o + 2]),
            b = f[0] + f[1] + f[2],
            e = Math.abs(d[o] / a - f[0] / b) + Math.abs(d[o + 1] / a - f[1] / b) + Math.abs(d[o + 2] / a - f[2] / b);
          return e < 0.2 && a > b * 0.45 ? 1 - e * 3 : 0;
        },
        P0 = [];
      for (let y = 1; y < n - 1; y++)
        for (let x = 1; x < n - 1; x++) {
          const g = gut(x, y);
          if (g > 0.35 && gut(x - 1, y) + gut(x + 1, y) + gut(x, y - 1) + gut(x, y + 1) > 1.4)
            P0.push([x, y, g + h01(x, y, c + r * 8) * 0.9]);
        }
      P0.sort((a, b) => b[2] - a[2]);
      for (const [x, y] of P0) {
        if (out.length >= 14) break;
        if (out.every(p => hyp(p[0] * n - x, (1 - p[1]) * n - y) > 7)) out.push([(x + 0.5) / n, 1 - (y + 0.5) / n]);
      }
    } catch (e) {}
    FLECK.set(key, out);
    return out;
  }
  // a mesh of plant pictures (24 corners a plant: two crossed cards, each from both sides – gbau/gb_karten.js karte) → its blossoms in the
  // mesh's own frame, kept with the geometry
  const GEO = new WeakMap();
  function kartenOrte(m) {
    const g = m.geometry;
    let L = GEO.get(g);
    if (L) return L;
    const p = g.attributes.position,
      t = g.attributes.uv;
    if (!p || !t || p.count % 24) return [];
    L = [];
    const v = (i, a) => ((a[0] = p.getX(i)), (a[1] = p.getY(i)), (a[2] = p.getZ(i)), a),
      a = [0, 0, 0],
      b = [0, 0, 0],
      d = [0, 0, 0];
    for (let i = 0; i < p.count; i += 24) {
      const u0 = t.getX(i),
        u1 = t.getX(i + 2),
        v1 = t.getY(i + 2),
        col = Math.floor(((u0 + u1) / 2) * 8),
        row = Math.round((1 - v1) * 8),
        key = col + ',' + row;
      if (!BLUEHT.has(key)) continue;
      const F = flecken(key);
      if (!F) return [];
      if (!F.length) continue;
      const art = BLUEHT.get(key).art;
      for (const k of [0, 12]) {
        v(i + k, a);
        v(i + k + 1, b);
        v(i + k + 5, d);
        const ex = b[0] - a[0],
          ey = b[1] - a[1],
          ez = b[2] - a[2],
          fx = d[0] - a[0],
          fy = d[1] - a[1],
          fz = d[2] - a[2],
          bu = t.getX(i + k + 1) - t.getX(i + k),
          H = hyp(fx, fy, fz) || 1,
          W = hyp(ex, ey, ez) || 1;
        // the card's face (site axes: three's x, −z, y)
        const nx = (ey * fz - ez * fy) / (H * W),
          ny = (ez * fx - ex * fz) / (H * W),
          nz = (ex * fy - ey * fx) / (H * W);
        F.forEach(([cx, cy], j) => {
          if ((j + (k ? 1 : 0)) % 2) return;
          const s = (cx / 8 + col / 8 - t.getX(i + k)) / (bu || 1),
            w = h01(i, j, k) < 0.5 ? 1 : -1;
          if (s < 0.02 || s > 0.98) return;
          L.push({
            x: a[0] + ex * s + fx * cy + nx * w * 0.002,
            y: a[1] + ey * s + fy * cy + ny * w * 0.002,
            z: a[2] + ez * s + fz * cy + nz * w * 0.002,
            nx: nx * w,
            ny: ny * w,
            nz: nz * w,
            r: clamp(H * 0.022, 0.003, 0.014),
            art,
          });
        });
      }
    }
    GEO.set(g, L);
    return L;
  }
  const _m = new THREE.Matrix4(),
    _v = new THREE.Vector3(),
    _n = new THREE.Vector3();
  function ausNetzen(L, x, y, r) {
    const K = window.GBKARTEN;
    if (!K || !K.bereit) return;
    const mat = K.material(),
      netze = [];
    const G = window.GB3D;
    if (G && G.LIVE)
      for (const e of G.LIVE.values()) {
        const g = e.group;
        if (!g || !g.visible || hyp(e.it.x - x, e.it.y - y) > r + 14) continue;
        g.traverse(m => {
          if (m.isMesh && m.material === mat) netze.push(m);
        });
      }
    const Q = window.GP3D && window.GP3D.group;
    if (Q && Q.visible)
      for (const m of Q.children) {
        if (m.isMesh && m.material === mat) netze.push(m);
        // blossom on trees and shrubs: small dots, all of one size (gplan/gplan_3d.js)
        else if (m.isInstancedMesh && m.visible && m.count > 0) punkte(L, m, x, y, r);
      }
    for (const m of netze) {
      const B = kartenOrte(m);
      if (!B.length) continue;
      _m.copy(m.matrixWorld);
      for (const b of B) {
        _v.set(b.x, b.y, b.z).applyMatrix4(_m);
        if (Math.abs(_v.x - x) > r || Math.abs(-_v.z - y) > r) continue;
        _n.set(b.nx, b.ny, b.nz).transformDirection(_m);
        L.push({ x: _v.x, y: -_v.z, z: _v.y, n: [_n.x, -_n.z, _n.y], r: b.r, art: b.art, frei: 0 });
        if (L.length > 900) return;
      }
    }
  }
  function punkte(L, m, x, y, r) {
    const a = m.instanceMatrix.array,
      s = a[0];
    if (!(s > 0.012 && s < 0.05) || Math.abs(a[5] - s) > 1e-4) return;
    const st = Math.max(1, Math.floor(m.count / 500));
    for (let i = 0; i < m.count; i += st) {
      const o = i * 16,
        X = a[o + 12],
        Y = -a[o + 14],
        Z = a[o + 13];
      if (Math.abs(X - x) > r || Math.abs(Y - y) > r || Z > 4.5) continue;
      L.push({ x: X, y: Y, z: Z + a[o] * 0.4, n: [0, 0, 1], r: 0.006, art: 'apfel', frei: 0 });
      if (L.length > 900) return;
    }
  }
  // ---------------- … and the flowers of lawn and meadow, by the vegetation's own table ----------------
  let MIX = {},
    mixT = NaN;
  function mischung(k, doy) {
    if (Math.floor(doy) !== mixT) {
      MIX = {};
      mixT = Math.floor(doy);
    }
    if (MIX[k]) return MIX[k];
    const F = (BWARTEN.flaechen || {})[k === 18 ? 1 : k],
      out = { d: 0, L: [], rasen: [1, 2, 5, 15, 16, 17, 18].includes(k) };
    for (const [id, n] of Object.entries((F && F.blumen) || {})) {
      const B = BWARTEN.blumen[id];
      if (!B || !(n > 0)) continue;
      let s = 0;
      for (const [st, a, b, teil] of B.jahr || [])
        if (st === 'bluete' && doy >= a && doy <= b) s = Math.max(s, teil === undefined ? 1 : teil);
      if (s > 0) {
        out.d += n * s;
        out.L.push([out.d, id, B.hoehe_m]);
      }
    }
    return (MIX[k] = out);
  }
  const MASCHE = 0.62;
  function ausRasen(L, x, y, r, doy) {
    if (!BWKARTE || !BWKARTE.codeAt) return;
    const M = GRASS && GRASS.MOW,
      t = CLOCK.t,
      i0 = Math.floor((x - r) / MASCHE),
      i1 = Math.floor((x + r) / MASCHE),
      j0 = Math.floor((y - r) / MASCHE),
      j1 = Math.floor((y + r) / MASCHE);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const px = (i + h01(i, j, 1)) * MASCHE,
          py = (j + h01(i, j, 2)) * MASCHE;
        if (hyp(px - x, py - y) > r) continue;
        const k = BWKARTE.codeAt(px, py) & 31;
        if (!k) continue;
        const X = mischung(k, doy);
        if (!X.d || h01(i, j, 3) > X.d * MASCHE * MASCHE) continue;
        // (just mown: no flowers for some days)
        if (M && M.grid) {
          const cx = Math.floor((px - M.x0) / M.c),
            cy = Math.floor((py - M.y0) / M.c);
          if (cx >= 0 && cy >= 0 && cx < M.nx && cy < M.ny && t - M.grid[cy * M.nx + cx] < 4 * 1440) continue;
        }
        const q = h01(i, j, 4) * X.d,
          e = X.L.find(p => q <= p[0]) || X.L[X.L.length - 1],
          h0 = e[2][0] + (e[2][1] - e[2][0]) * h01(i, j, 5),
          h = X.rasen ? Math.min(h0, 0.11) : h0 * 0.9;
        L.push({
          x: px,
          y: py,
          z: grund(px, py) + h,
          n: [(h01(i, j, 6) - 0.5) * 0.5, (h01(i, j, 7) - 0.5) * 0.5, 0.95],
          r: 0.007,
          art: e[1],
          wiese: 1,
          frei: 0,
        });
      }
  }
  // ---------------- the houses round one: today's (gplan/gplan.js site) and the planned ones with walls ----------------
  // (the carport and whatever else is open one flies through)
  const OFFEN = new Set(['carport']);
  function haeuser(x, y) {
    const H = [];
    const kasten = (cx, cy, ax, ay, hx, hy, z1) => {
      if (hyp(cx - x, cy - y) > 26) return;
      const l = hyp(ax, ay) || 1,
        g = grund(cx, cy);
      H.push({ x: cx, y: cy, c: ax / l, s: ay / l, hx, hy, z0: g - 1, z1: g + z1 });
    };
    try {
      const G = window.GPLAN && window.GPLAN.site && window.GPLAN.site();
      for (const b of (G && G.buildings) || []) {
        if (OFFEN.has(b.key)) continue;
        // (before the pavilion is built the old garage stands on its slab)
        const alt = b.key === 'pavillon' && (window.PHASE | 0) < 1 && b.platte,
          f = alt ? b.platte : b.foot;
        if (!f || f.length !== 4) continue;
        const mx = (f[0][0] + f[2][0]) / 2,
          my = (f[0][1] + f[2][1]) / 2,
          ux = f[1][0] - f[0][0],
          uy = f[1][1] - f[0][1];
        kasten(mx, my, ux, uy, hyp(ux, uy) / 2, hyp(f[2][0] - f[1][0], f[2][1] - f[1][1]) / 2, alt ? 2.3 : b.h || 3);
      }
      const L = window.GB3D && window.GB3D.LIVE;
      if (L)
        for (const e of L.values()) {
          const F = e.B && e.B.facts;
          if (!F || !F.geschlossen || !e.group || !e.group.visible) continue;
          const a = (e.it.az * Math.PI) / 180;
          kasten(e.it.x, e.it.y, Math.sin(a), Math.cos(a), e.B.foot.hx, e.B.foot.hy, F.first || 3);
        }
    } catch (e) {
      S.err = 'haeuser: ' + ((e && e.message) || e);
    }
    return H;
  }
  function orteNeu(x, y, doy) {
    W.haus = haeuser(x, y);
    // (whoever sits keeps its place: it is let go when it flies on)
    const L = [];
    ausNetzen(L, x, y, 9);
    ausRasen(L, x, y, 8, doy);
    for (const f of S.quellen)
      try {
        for (const o of f(x, y, 9, doy) || [])
          if (Number.isFinite(o.x + o.y + o.z)) L.push(Object.assign({ n: [0, 0, 1], r: 0.006, art: '', frei: 0 }, o));
      } catch (e) {
        S.err = 'quelle: ' + ((e && e.message) || e);
      }
    // (what blooms behind glass is out of reach)
    if (W.haus.length)
      for (let i = L.length - 1; i >= 0; i--) if (I.drin(L[i].x, L[i].y, L[i].z, W.haus)) L.splice(i, 1);
    // how much each kind is drawn here
    const Z = {};
    for (const id of Object.keys(A)) Z[id] = 0;
    for (const o of L) {
      o.g = {};
      for (const id of Object.keys(A)) {
        const g = I.lockt(o.art, id);
        o.g[id] = g;
        Z[id] += g;
      }
    }
    S.orte = L;
    S.zieht = Z;
    S.ox = x;
    S.oy = y;
    S.oT = 0;
    S.neu = false;
  }

  // ---------------- the world as an insect sees it ----------------
  const W = {
    R,
    boden: grund,
    haus: [],
    beob: [0, 0, 0],
    v: 0,
    wind: [0, 0],
    sonne: [0, 0, 1],
    weg: [-0.7, 0.7, 0],
    // somebody comes near: only who moves is noticed
    stoert(a, r) {
      if (P.mode !== 'walk') return false;
      const d = hyp(a.x - P.x, a.y - P.y);
      return d < r + 0.2 && (W.v > 0.35 || d < 0.22) && a.z < P.feet + 2;
    },
    // the next blossom: one close by, now and then one further off, nearer the eye rather than away from it; not the last ones again
    wahl(a, weit) {
      const L = S.orte;
      if (!L.length) return null;
      let best = null,
        bw = 0;
      const n = L.length,
        st = n > 320 ? 2 : 1;
      for (let i = Math.floor(R() * st); i < n; i += st) {
        const o = L[i],
          g = o.g[a.id];
        if (!g || o.frei > 1 || o === a.site || (a.war && a.war.includes(o))) continue;
        const d = hyp(o.x - a.x, o.y - a.y);
        if (!weit && d > 3.5) continue;
        const e = hyp(o.x - W.beob[0], o.y - W.beob[1]);
        const w = ((g * g) / (1 + 3 * o.frei)) * (weit ? 1 / (1 + e * e * 0.08) : 1 / (0.06 + d * d)) * R();
        // (no house in the way)
        if (w > bw && !I.verstellt(a.x, a.y, o.x, o.y, Math.max(a.z, o.z) + 0.3, W.haus)) {
          bw = w;
          best = o;
        }
      }
      if (best) {
        a.war = a.war || [];
        a.war.push(best);
        if (a.war.length > 4) a.war.shift();
      } else if (!weit) return W.wahl(a, true);
      return best;
    },
  };

  // ---------------- how many ----------------
  function soll(id) {
    if (S.zwang[id] !== undefined) return S.zwang[id];
    const k = I.aktiv(id, S.L),
      V = VIEL[id];
    if (!k || !V) return 0;
    const z = (S.zieht && S.zieht[id]) || 0;
    return k * V.n * (z / (z + V.halb));
  }
  function herein(id, gleich) {
    // gleich: the garden was full of them before one came – at a blossom or on the way; else it comes in from the side
    const w = R() * Math.PI * 2;
    let x = W.beob[0] + Math.cos(w) * (7 + R() * 3),
      y = W.beob[1] + Math.sin(w) * (7 + R() * 3),
      z = 0.8 + R() * 1.8;
    if (gleich) {
      const t = I.neu(id, W.beob[0], W.beob[1], 1, R),
        o = W.wahl(t, true);
      if (o) {
        const f = R();
        x = o.x + (R() - 0.5) * 0.7 * f;
        y = o.y + (R() - 0.5) * 0.7 * f;
        z = o.z - grund(o.x, o.y) + 0.03 + R() * 0.4 * f;
      }
    }
    if (I.drin(x, y, grund(x, y) + z, W.haus)) return null;
    const a = I.neu(id, x, y, grund(x, y) + z, R),
      Z = ZEILE[id] || ['biene'];
    a.zeile = INSBILD.KIND[Z[Math.floor(R() * R() * Z.length)]];
    if (gleich) a.blueten = Math.floor(R() * 8);
    S.tiere.push(a);
    return a;
  }
  function bestand() {
    const da = {};
    for (const a of S.tiere) da[a.id] = (da[a.id] || 0) + 1;
    for (const id of Object.keys(A)) {
      const s = soll(id),
        n = da[id] || 0;
      if (S.frisch) {
        const m = Math.floor(s) + (R() < s - Math.floor(s) ? 1 : 0);
        for (let i = n; i < m; i++) herein(id, true);
      } else if (n < s && R() < Math.min(0.6, (s - n) * (I.istFalter(id) ? 0.09 : 0.3))) herein(id, false);
      else if (n > s + 1.6) {
        // too many (the weather turns, evening comes): one after the other flies home
        const a = S.tiere.find(q => q.id === id && q.st !== 'weg');
        if (a) a.satt = 0;
        if (a && s < 0.05 && R() < 0.4) {
          I.frei(a);
          a.st = 'weg';
          a.t = 12;
        }
      }
    }
    S.frisch = false;
  }
  function leeren() {
    for (const a of S.tiere) I.frei(a);
    S.tiere.length = 0;
    S.frisch = true;
    if (S.bild) {
      S.bild.anfang();
      S.bild.ende();
    }
  }

  // ---------------- the picture ----------------
  function bild() {
    if (S.bild) return S.bild;
    const B = (S.bild = INSBILD.neu({ nah: 56, fern: 260 }));
    scene.add(B.nah);
    scene.add(B.fern);
    B.nah.visible = B.fern.visible = true;
    warmUp(B.nah);
    warmUp(B.fern);
    B.nah.visible = B.fern.visible = false;
    return B;
  }
  function licht(B) {
    const U = B.U,
      Q = DN.LOOK,
      env = scene.environmentIntensity;
    U.uL.value.copy(sunDir).normalize();
    U.uSo.value.copy(sun.color).multiplyScalar(sun.intensity);
    // the sky above and the light the ground throws back
    if (Q && Q.zen)
      U.uHi.value
        .copy(Q.zen)
        .lerp(Q.hor, 0.45)
        .multiplyScalar(0.95 * env);
    U.uBo.value.setRGB(0.16, 0.18, 0.09).multiplyScalar(0.55 * env + 0.12 * sun.intensity * Math.max(0, U.uL.value.y));
    const M = sun.shadow && sun.shadow.map;
    if (M && M.texture) {
      U.tSM.value = M.texture;
      U.uSMx.value.copy(sun.shadow.matrix);
      U.uSMw.value.set(1, CSMU.P[1] || 1, 0.0006);
    } else U.uSMw.value.x = 0;
    U.uZ.value = S.zeit;
    U.uPx.value = (stage.clientHeight || 700) / (2 * Math.tan((cam.fov * Math.PI) / 360));
  }
  const _fr = new THREE.Frustum(),
    _pm = new THREE.Matrix4();
  function zeichne(dt) {
    const B = bild(),
      px = (stage.clientHeight || 700) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    licht(B);
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pm);
    B.anfang();
    let zu = 0;
    for (const a of S.tiere) {
      _v.set(a.x, a.z, -a.y);
      if (!_fr.containsPoint(_v)) continue;
      const K = A[a.id],
        d = _v.distanceTo(cam.position),
        falter = K.falter !== undefined,
        g = ((falter ? K.spann * 0.8 : K.lang) * px) / Math.max(d, 0.05);
      if (g < 0.5) continue;
      zu++;
      if (g > (falter ? 3.2 : 3.4)) {
        const luft = a.st === 'sitz' ? 0 : a.st === 'land' ? 0.6 : 1,
          tf = falter && a.fl0 !== undefined ? clamp((a.fl - a.fl0) / Math.max(dt, 0.008) / 60, -1, 1) : 0;
        // (two of three collect pollen: more on their legs with every blossom)
        const poll = a.muster > 0.35 && (a.id === 'biene' || a.id === 'hummel') ? -clamp(a.blueten / 14, 0, 1) : 0;
        B.einer(a.x, a.y, a.z, K.lang * a.gr, a.f, a.u, a.fl, falter ? tf : a.blur, a.zeile, a.muster, luft, poll);
      } else {
        // (a butterfly far off flickers with its wings)
        const s = falter ? K.spann * (0.35 + 0.4 * Math.abs(Math.cos(a.fl))) : K.lang * 0.62;
        B.punkt(a.x, a.y, a.z, s, FARBE[a.id] || FARBE.biene, a.vx * 0.012, a.vy * 0.012, a.vz * 0.012, 0);
      }
      a.fl0 = a.fl;
      sehen(a, d, dt);
    }
    B.ende();
    S.sicht = zu;
    return zu;
  }

  // ---------------- seen for the first time: the discovery book ----------------
  // the kinds take their place among the animals (tiere/tiere_arten.js): so the book lists them before they are found, with a hint
  const wiki = (t, p) => [t + ' (Wikipedia)', 'https://de.wikipedia.org/wiki/' + p],
    SEITE = {
      biene: ['Westliche Honigbiene', 'Westliche_Honigbiene'],
      hummel: ['Hummeln', 'Hummeln'],
      schwebfliege: ['Hainschwebfliege', 'Hainschwebfliege'],
      zitronenfalter: ['Zitronenfalter', 'Zitronenfalter'],
      pfauenauge: ['Tagpfauenauge', 'Tagpfauenauge'],
      fuchs_kl: ['Kleiner Fuchs', 'Kleiner_Fuchs'],
      weissling: ['Kleiner Kohlweißling', 'Kleiner_Kohlwei%C3%9Fling'],
      blaeuling: ['Hauhechel-Bläuling', 'Hauhechel-Bl%C3%A4uling'],
    };
  for (const [id, K] of Object.entries(A))
    if (TARTEN && TARTEN.A && !TARTEN.A[id])
      TARTEN.A[id] = {
        name: K.name,
        latin: K.latin,
        group: 'insekt',
        profile: { wo: K.wo, wann: K.wann, rolle: K.text },
        sources: SEITE[id] ? [wiki(SEITE[id][0], SEITE[id][1])] : [],
      };
  function sehen(a, d, dt) {
    if (S.seh[a.id] === true || P.mode !== 'walk') return;
    const K = A[a.id],
      nah = K.falter !== undefined ? 7 : a.id === 'hummel' ? 3.4 : 2.6;
    if (d > nah) return;
    S.seh[a.id] = (S.seh[a.id] || 0) + dt;
    if (S.seh[a.id] < 1.1 || S.zeit - S.letzt < 20) return;
    S.seh[a.id] = true;
    S.letzt = S.zeit;
    try {
      if (
        TIERE &&
        TIERE.discover &&
        TIERE.discover('art', a.id, K.name, TARTEN.sourceOf ? TARTEN.sourceOf(a.id) : undefined)
      ) {
        S.gesehen = a.id;
        // one plain sentence, once
        const G = window.PLAY;
        if (G && G.think) G.think(K.name + ' – ' + K.text, 6500);
      }
    } catch (e) {
      S.err = 'buch: ' + ((e && e.message) || e);
    }
  }

  // ---------------- each frame ----------------
  S.zeit = 0;
  function ruhe() {
    if (S.tiere.length || (S.bild && (S.bild.nah.visible || S.bild.fern.visible))) {
      leeren();
      markDirty();
    }
    S.da = false;
    INSTON.schritt(0, [], null, 0);
  }
  function schritt(dt) {
    const cx = cam.position.x,
      cy = -cam.position.z,
      cz = cam.position.y;
    S.takt -= dt;
    if (S.takt <= 0 || !S.L) {
      S.takt = 0.6;
      S.L = lage();
      const gz = grund(cx, cy),
        nah = hyp(cx - LAGE.C[0], cy - LAGE.C[1]) < 95 && cz - gz < 9 && P.mode !== 'top';
      let wer = 0;
      if (nah) for (const id of Object.keys(A)) wer += S.zwang[id] !== undefined ? S.zwang[id] : I.aktiv(id, S.L);
      S.da = nah && wer > 0;
      if (S.da) {
        S.oT = (S.oT || 0) + 0.6;
        const weg = hyp(cx - S.ox, cy - S.oy);
        if (weg > 14) S.frisch = true;
        if (S.neu || !(weg < 2.5) || S.oT > 20) orteNeu(cx, cy, S.L.doy);
        const w = S.L.wind,
          r = (S.L.dir * Math.PI) / 180;
        W.wind[0] = -Math.sin(r) * w * 0.3;
        W.wind[1] = -Math.cos(r) * w * 0.3;
        W.sonne[0] = sunDir.x;
        W.sonne[1] = -sunDir.z;
        W.sonne[2] = sunDir.y;
        bestand();
      }
    }
    if (!S.da) return ruhe();
    W.beob[0] = cx;
    W.beob[1] = cy;
    W.beob[2] = cz;
    W.v = P.mode === 'walk' ? P.speed || 0 : 0;
    for (let i = S.tiere.length - 1; i >= 0; i--) {
      const a = S.tiere[i];
      I.schritt(a, dt, W);
      if (a.weg || !Number.isFinite(a.x + a.y + a.z) || hyp(a.x - cx, a.y - cy) > 17) {
        I.frei(a);
        S.tiere.splice(i, 1);
      }
    }
    if (zeichne(dt)) markDirty();
    INSTON.schritt(dt, S.tiere, S.L, S.zieht ? S.zieht.biene + S.zieht.hummel : 0);
  }
  function tick(dt) {
    if (!S.an) return;
    const t0 = performance.now();
    dt = Math.min(dt, 0.12);
    S.zeit += dt;
    try {
      schritt(dt);
    } catch (e) {
      if (!S.err) console.warn('insekten', e);
      S.err = String((e && (e.stack || e.message)) || e).slice(0, 300);
      if (++S.fehler > 5) S.an = false;
    }
    S.ms += (performance.now() - t0 - S.ms) * 0.03;
  }
  S.fehler = 0;
  KERN.tick(tick, 'tiere/insekten');
  // something was planned, moved, planted, mown: look again what blooms
  const wieder = () => (S.neu = true);
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'gbau:modus', 'gg:modus', 'gg:ansicht']) KERN.on(e, wieder);

  const zahl = () => {
    const z = {};
    for (const a of S.tiere) z[a.id] = (z[a.id] || 0) + 1;
    return z;
  };
  return {
    S,
    quelle: f => (typeof f === 'function' && S.quellen.push(f), wieder(), S.quellen.length),
    stand: () => ({
      an: S.an,
      da: S.da,
      lage: S.L && Object.fromEntries(Object.entries(S.L).map(([k, v]) => [k, +(+v).toFixed(2)])),
      zahl: zahl(),
      orte: S.orte.length,
      haeuser: W.haus.length,
      zieht: S.zieht && Object.fromEntries(Object.entries(S.zieht).map(([k, v]) => [k, +v.toFixed(1)])),
      sicht: S.sicht || 0,
      nah: S.bild ? S.bild.n[0] : 0,
      fern: S.bild ? S.bild.n[1] : 0,
      tris: S.bild ? S.bild.n[0] * S.bild.tris : 0,
      ms: +S.ms.toFixed(3),
      ton: INSTON.stand(),
      gesehen: S.gesehen || '',
      err: S.err,
    }),
    debug: {
      zwinge(id, n) {
        if (n === null || n === undefined) delete S.zwang[id];
        else S.zwang[id] = n;
        S.takt = 0;
        S.frisch = true;
      },
      lage(o) {
        S.lageZwang = o;
        S.L = null;
      },
      setze(id, x, y, z) {
        const a = herein(id, true) || herein(id, false);
        if (a) Object.assign(a, { x, y, z: z === undefined ? grund(x, y) + 0.5 : z });
        return S.tiere.length;
      },
      leer: leeren,
      // tests: the picture again for a camera set by hand
      zeichne: () => zeichne(0),
      neu() {
        S.neu = true;
        S.frisch = true;
        S.takt = 0;
      },
      orte: () =>
        S.orte.map(o => ({
          x: +o.x.toFixed(3),
          y: +o.y.toFixed(3),
          z: +o.z.toFixed(3),
          art: o.art,
          wiese: o.wiese || 0,
        })),
      tiere: () =>
        S.tiere.map(a => ({
          id: a.id,
          x: +a.x.toFixed(3),
          y: +a.y.toFixed(3),
          z: +a.z.toFixed(3),
          st: a.st,
          blueten: a.blueten,
          art: a.site ? a.site.art : '',
          n: a.site ? a.site.n.map(v => +v.toFixed(2)) : null,
          imHaus: I.drin(a.x, a.y, a.z, W.haus),
          d: a.site ? +hyp(a.x - a.site.x, a.y - a.site.y, a.z - a.site.z).toFixed(3) : -1,
        })),
    },
  };
})();
window.INSEKTEN = INSEKTEN;
