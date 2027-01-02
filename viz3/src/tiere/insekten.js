// ===================== natur-insekten: the garden hums (INSEKTEN) =====================
// Falko, 22.12.2026: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken und so
// weiter … wirklich schöne kleine Details“. This part looks where something blooms round the eye, how warm, windy and wet it is and where the
// sun stands, lets as many of each kind fly as belong there now (tiere/insekten_rein.js knows who and how), draws them
// (tiere/insekten_bild.js) and hands the nearest to the sound (tiere/insekten_ton.js).
// What blooms is read from what is really drawn: the pictures of the bed plants (gbau/gb_karten.js – every mesh in that material, whoever
// planned it: beds, drifts, pots, the planner's perennials), card by card, and on each card the very pixels in the colour of the blossom, so
// a bee lands on the lavender's spike and not beside it; plants with real flowers say themselves where these are (geometry.userData.blueten: [{ x, y,
// z, n, r, art }] in the mesh's own frame); the dots of blossom on planned trees and shrubs; and the flowers of lawn and meadow, which only the graphics
// card knows, asked back from it (tiere/insekten_wiese.js; where it cannot tell: by the vegetation's own table, bewuchs/bw_arten.js).
// Since 23.12.2026 (Falko: „gemütlich … ob jetzt bei Tag oder Nacht“) also those that do not come for flowers (tiere/insekten_orte.js says where): the
// dragonflies at brook and pond, flies where it smells, midges dancing in the low sun, a gnat at the ear, moths round whatever lamp, candle or
// fire burns, glow-worms in the warm nights round midsummer, grasshoppers that leap from the high grass, ants at the foot of a wall; and the
// crickets (tiere/insekten_sang.js).
// Nothing at all in winter, in the rain, from above (plan, Vogelblick) or away from the garden: no mesh, no step, no picture asked for.
// ?noinsekten leaves them out; menu → Einstellungen → Ton: „Insekten“ an – leise (no hum, no gnat) – aus.
//   INSEKTEN.stand()        { an, da, lage, zahl: { kind: n }, orte, nah, fern, ms, laut, gesehen, err } (tests)
//   INSEKTEN.quelle(fn)     more places to visit from another module: fn(x, y, r, doy) → [{ x, y, z, n?, r?, art }] (site metres)
//   INSEKTEN.modus(m)       'an' | 'leise' | 'aus' (kept: pav-insekten-v1); without m: the one that holds
//   INSEKTEN.besuch(fn)     where a butterfly may sit down on somebody who rests: fn() → { x, y, z, n } (site metres, may move) or null
//   INSEKTEN.debug          zwinge(id, n) a number of a kind whatever the hour · setze(id, x, y, z) · leer() · orte() · tiere() · lage(o)
import * as THREE from 'three';
import { cam, COARSE, QS, R as GL, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GERAET } from '../boot/geraet.js';
import { SAVE } from '../core/save.js';
import { LAGE } from '../core/gartenrahmen.js';
import { markDirty } from '../core/assets.js';
import { sun, sunDir } from '../garden/env.js';
import { GRASS } from '../garden/grass.js';
import { MODE } from '../render/modes.js';
import { warmUp } from '../render/render.js';
import { LADESHADER } from '../boot/laden_shader.js'; // altlasten
import { CSMU } from '../foto/schatten_glsl.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { WXWIND } from '../wetter/wx_wind.js';
import { BWARTEN } from '../bewuchs/bw_arten.js';
import { BWKARTE } from '../bewuchs/bw_karte.js';
import { TARTEN } from './tiere_arten.js';
import { TIERE } from './tiere.js';
import { INSREIN } from './insekten_rein.js';
import { INSBILD } from './insekten_bild.js';
import { INSTON } from './insekten_ton.js';
import { INSORTE } from './insekten_orte.js';
import { INSWIESE } from './insekten_wiese.js';
import { INSSANGREIN } from './insekten_sang_rein.js';
import { INSSANG } from './insekten_sang.js';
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
      still: false,
      lageZwang: null,
      quellen: [],
      besucher: [],
      neu: true,
      seh: {},
      letzt: 0,
      frisch: true,
      // what INSORTE found round one: water, stalks over it, what smells, lamps that burn
      um: { nass: [], halm: [], dung: [], lampe: [], innen: [], nist: [], gras: 0 },
      schwarm: [],
      strasse: null,
      rast: new Map(),
      nest: new Map(),
      sitz: null,
      fenster: new Map(),
      arbeit: null,
      mueckeT: 25,
      nah: false,
      hx: NaN,
      hy: NaN,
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
      // (from a grown-up's height one sees the butterflies and hears the bees)
      zitronenfalter: { n: 1.3, halb: 9 },
      pfauenauge: { n: 1.6, halb: 9 },
      fuchs_kl: { n: 1.6, halb: 9 },
      weissling: { n: 2.8, halb: 9 },
      blaeuling: { n: 2.2, halb: 12 },
      marienkaefer: { n: 1.2, halb: 30 },
      mauerbiene: { n: 4, halb: 9 },
      // (never more than one)
      wespe: { n: 1, halb: 0.05 },
    },
    BLUETIG = Object.keys(VIEL),
    // the others: how many belong here now, by what is round one
    WERNOCH = {
      mosaik: U => (U.nass.length ? 1.35 : 0),
      pracht: U => Math.min(3.2, U.halm.filter(h => h.art === 'bach').length / 4),
      azur: U => Math.min(5, U.halm.filter(h => h.art === 'teich').length / 3),
      fliege: U => Math.min(8, U.dung.reduce((a, d) => a + d.g, 0) * 1.5),
      motte: U => Math.min(7, U.lampe.length * 2.4),
      leucht: U => U.gras * 60,
      heuschrecke: U => U.gras * 4,
    },
    // how far off a kind may be before it is let go (m; the others 17)
    WEIT = { leucht: 34, mosaik: 26, pracht: 20 },
    ZEILE = {
      biene: ['biene'],
      hummel: ['erd', 'acker', 'stein'],
      schwebfliege: ['schweb'],
      zitronenfalter: ['zitrone'],
      pfauenauge: ['pfau'],
      fuchs_kl: ['fuchs'],
      weissling: ['weiss'],
      blaeuling: ['blau'],
      mosaik: ['mosaik'],
      pracht: ['pracht'],
      azur: ['azur'],
      fliege: ['fliege', 'fliege', 'gold'],
      stechmuecke: ['muecke'],
      motte: ['motte'],
      leucht: ['leucht'],
      marienkaefer: ['kaefer'],
      mauerbiene: ['mauer'],
      wespe: ['wespe'],
      heuschrecke: ['hopper'],
      ameise: ['ameise'],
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
      mosaik: [0.09, 0.16, 0.1],
      pracht: [0.015, 0.05, 0.16],
      azur: [0.1, 0.32, 0.6],
      fliege: [0.05, 0.045, 0.04],
      stechmuecke: [0.12, 0.1, 0.08],
      zuckmuecke: [0.2, 0.17, 0.13],
      wintermuecke: [0.24, 0.2, 0.15],
      motte: [0.2, 0.15, 0.1],
      leucht: [0.5, 1, 0.16],
      marienkaefer: [0.5, 0.05, 0.02],
      mauerbiene: [0.16, 0.075, 0.025],
      wespe: [0.3, 0.2, 0.02],
      heuschrecke: [0.12, 0.2, 0.05],
      ameise: [0.012, 0.01, 0.009],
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
  // where in a cell's picture the heads are, found by the colour of the species' flower (tiere/insekten_orte.js)
  function flecken(key) {
    const K = window.GBKARTEN,
      im = K && K.bereit && K.material().map && K.material().map.image,
      B = BLUEHT.get(key);
    if (!im || !im.width || !B) return null;
    const [c, r] = key.split(',').map(Number);
    return INSORTE.blueten('b' + key, im, 8, 8, c, r, B.farbe);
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
        F.forEach((q, j) => {
          if ((j + (k ? 1 : 0)) % 2) return;
          const s = (q.u / 8 + col / 8 - t.getX(i + k)) / (bu || 1),
            w = h01(i, j, k) < 0.5 ? 1 : -1,
            v = q.v,
            ab = q.oben ? 0 : 0.002 * w;
          if (s < 0.02 || s > 0.98) return;
          // on the upper edge of a head one stands upright, on a spike one hangs at its side; along the card there is room, across it none
          L.push({
            x: a[0] + ex * s + fx * v + nx * ab,
            y: a[1] + ey * s + fy * v + ny * ab,
            z: a[2] + ez * s + fz * v + nz * ab,
            nx: q.oben ? nx * w * 0.2 + (fx / H) * 0.95 : nx * w,
            ny: q.oben ? ny * w * 0.2 + (fy / H) * 0.95 : ny * w,
            nz: q.oben ? nz * w * 0.2 + (fz / H) * 0.95 : nz * w,
            ex: ex / W,
            ey: ey / W,
            ez: ez / W,
            r: clamp(q.b * W * 0.4, 0.002, 0.016),
            oben: q.oben,
            art,
          });
        });
      }
    }
    GEO.set(g, L);
    return L;
  }
  const _m = new THREE.Matrix4(),
    _mi = new THREE.Matrix4(),
    _v = new THREE.Vector3(),
    _n = new THREE.Vector3(),
    _e = new THREE.Vector3();
  // plants that say themselves where their flowers are (geometry.userData.blueten, in the mesh's own frame; instanced ones per copy) – the perennials of the
  // beds (gbau/gb_staude.js), bunches in a vase. All those within reach are looked through; of more than NETZE of them every second, third … counts, so
  // that the last bed has its bees as well as the first
  const NETZE = 900;
  function vonNetzen(L, M, x, y, r) {
    const Q = [];
    for (const m of M) {
      const B = m.geometry.userData.blueten,
        art = m.geometry.userData.art || '',
        eins = T => {
          for (const b of B) {
            _v.set(b.x, b.y, b.z).applyMatrix4(T);
            if (Math.abs(_v.x - x) > r || Math.abs(-_v.z - y) > r) continue;
            if (b.n) _n.set(b.n[0], b.n[1], b.n[2]).transformDirection(T);
            else _n.set(0, 1, 0);
            Q.push([_v.x, -_v.z, _v.y, _n.x, -_n.z, _n.y, b.r || 0.012, b.art || art]);
          }
        };
      if (!m.isInstancedMesh) {
        eins(m.matrixWorld);
        continue;
      }
      const a = m.instanceMatrix.array;
      for (let i = 0; i < m.count; i++) {
        _mi.fromArray(a, i * 16).premultiply(m.matrixWorld);
        const e = _mi.elements;
        if (Math.abs(e[12] - x) < r + 1 && Math.abs(-e[14] - y) < r + 1) eins(_mi);
      }
    }
    const st = Math.ceil(Q.length / NETZE) || 1;
    for (let i = 0; i < Q.length; i += st) {
      const q = Q[i];
      // (r: how wide the flower is – its feet stay near the middle, the rim of a full one bends down)
      L.push({
        x: q[0],
        y: q[1],
        z: q[2],
        n: [q[3], q[4], q[5]],
        r: Math.min(0.016, q[6] / 2),
        art: q[7],
        oben: q[5] > 0.55 ? 1 : 0,
        frei: 0,
      });
    }
  }
  // The perennials name their flowers only once their models have come, a moment after they were planted or the page was loaded, and anew whenever something
  // there changes: a number that is another one then – the places are read again at once, not in twenty seconds
  const LISTE = new WeakMap();
  let listen = 0;
  function bluetenStand() {
    let h = 0;
    const nimm = m => {
        const B = m.visible && m.geometry && m.geometry.userData.blueten;
        if (!B || !B.length) return;
        if (!LISTE.has(B)) LISTE.set(B, ++listen);
        h = (Math.imul(h, 31) + LISTE.get(B)) | 0;
      },
      G = window.GB3D,
      Q = window.GP3D && window.GP3D.group;
    if (G && G.LIVE)
      for (const e of G.LIVE.values()) if (e.group && e.group.visible) for (const m of e.group.children) nimm(m);
    if (Q && Q.visible) for (const m of Q.children) nimm(m);
    return h;
  }
  function ausNetzen(L, x, y, r) {
    const K = window.GBKARTEN,
      mat = K && K.bereit ? K.material() : null,
      netze = [],
      selbst = [],
      nimm = m => {
        if (!m.isMesh || !m.visible) return false;
        if (m.geometry && m.geometry.userData.blueten) selbst.push(m);
        else if (mat && m.material === mat) netze.push(m);
        else return false;
        return true;
      };
    const G = window.GB3D;
    if (G && G.LIVE)
      for (const e of G.LIVE.values()) {
        const g = e.group;
        if (!g || !g.visible || hyp(e.it.x - x, e.it.y - y) > r + 14) continue;
        g.traverse(nimm);
      }
    const Q = window.GP3D && window.GP3D.group;
    if (Q && Q.visible)
      for (const m of Q.children) {
        if (nimm(m)) continue;
        // blossom on trees and shrubs: small dots, all of one size (gplan/gplan_3d.js)
        if (m.isInstancedMesh && m.visible && m.count > 0) punkte(L, m, x, y, r);
      }
    vonNetzen(L, selbst, x, y, r);
    for (const m of netze) {
      const B = kartenOrte(m);
      if (!B.length) continue;
      _m.copy(m.matrixWorld);
      for (const b of B) {
        _v.set(b.x, b.y, b.z).applyMatrix4(_m);
        if (Math.abs(_v.x - x) > r || Math.abs(-_v.z - y) > r) continue;
        _n.set(b.nx, b.ny, b.nz).transformDirection(_m);
        _e.set(b.ex, b.ey, b.ez).transformDirection(_m);
        L.push({
          x: _v.x,
          y: -_v.z,
          z: _v.y,
          n: [_n.x, -_n.z, _n.y],
          e: [_e.x, -_e.z, _e.y],
          r: b.r,
          art: b.art,
          oben: b.oben,
          frei: 0,
        });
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
    if (INSWIESE.geht()) {
      // what the graphics card said last is good for a few steps; asked again when it is older than two seconds
      const Q = S.wiese,
        d = Q ? hyp(Q.x - x, Q.y - y) : 99,
        gilt = Q && d < 3.4 && Q.doy === Math.floor(doy);
      if (gilt) for (const o of Q.L) if (hyp(o.x - x, o.y - y) < r) L.push(o);
      if (gilt && d < 0.8 && S.zeit - Q.t < 2) return;
      const da = INSWIESE.frag(x, y, l => {
        S.wiese = { x, y, doy: Math.floor(doy), t: S.zeit, L: l };
        S.neu = true;
        S.takt = 0;
      });
      // (it is busy, or the flowers are not there yet: again in a moment)
      if (!da) S.nochmal = 1;
      if (INSWIESE.geht()) return;
    }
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
  // (the carport and whatever else is open one flies through; the outlines of today's houses carry a margin – here the walls themselves are meant, or a
  // lamp on the wall would hang inside: m, per outline of the house, null: an open lean-to)
  const OFFEN = new Set(['carport']),
    RAND = { bungalow: [0.3, 0.15, null], holzhaus: [0.25], greenhouse: [0.05], washhouse: [0.15] };
  function haeuser(x, y) {
    const H = [];
    const kasten = (cx, cy, ax, ay, hx, hy, z1) => {
      if (hyp(cx - x, cy - y) > 26) return;
      const l = hyp(ax, ay) || 1,
        g = grund(cx, cy);
      H.push({ x: cx, y: cy, c: ax / l, s: ay / l, hx, hy, z0: g - 1, z1: g + z1 });
    };
    try {
      const G = window.GPLAN && window.GPLAN.site && window.GPLAN.site(),
        nr = {};
      for (const b of (G && G.buildings) || []) {
        if (OFFEN.has(b.key)) continue;
        const n = (nr[b.key] = (nr[b.key] ?? -1) + 1),
          rand = RAND[b.key] ? RAND[b.key][n] : 0;
        if (rand === null) continue;
        // (before the pavilion is built the old garage stands on its slab)
        const alt = b.key === 'pavillon' && (window.PHASE | 0) < 1 && b.platte,
          f = alt ? b.platte : b.foot;
        if (!f || f.length !== 4) continue;
        const mx = (f[0][0] + f[2][0]) / 2,
          my = (f[0][1] + f[2][1]) / 2,
          ux = f[1][0] - f[0][0],
          uy = f[1][1] - f[0][1];
        kasten(
          mx,
          my,
          ux,
          uy,
          hyp(ux, uy) / 2 - (alt ? 0 : rand || 0),
          hyp(f[2][0] - f[1][0], f[2][1] - f[1][1]) / 2 - (alt ? 0 : rand || 0),
          alt ? 2.3 : b.h || 3
        );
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
  // what the others need, looked up only in the season and at the hour of who needs it
  // a table: where its top is and what stands on it is felt out (tasten), it lends its place only until then
  function tische(L) {
    const M = [];
    for (const o of L) {
      if (o.art !== 'tisch') {
        M.push(o);
        continue;
      }
      const key = 'tisch' + o.x.toFixed(2) + ',' + o.y.toFixed(2) + ',' + o.netz,
        w = S.nest.get(key);
      S.um.nist.push({ key, art: 'tisch', x: o.x, y: o.y, g: grund(o.x, o.y) });
      if (w && w.L.length) for (const p of w.L) M.push(Object.assign({}, p, { g: (o.g * 2) / w.L.length }));
      else M.push(o);
    }
    return M;
  }
  function umfeld(x, y) {
    const U = S.um,
      an = id => (S.zwang[id] !== undefined ? S.zwang[id] : I.aktiv(id, S.L)) > 0,
      am = ['mosaik', 'pracht', 'azur', 'zuckmuecke', 'stechmuecke', 'leucht'].some(an);
    U.nass = am ? INSORTE.wasser(x, y, 20) : [];
    U.halm = [];
    if (U.nass.length && (an('pracht') || an('azur'))) {
      let wart = false;
      // (what of the tufts' pictures is to be seen, the graphics card says, a moment after it was asked; many tufts share one picture)
      const G = new Map(),
        deck = map => {
          if (!G.has(map))
            G.set(
              map,
              INSWIESE.deckung(map, () => {
                S.neu = true;
                S.takt = 0;
              })
            );
          if (G.get(map) === null) wart = true;
          return G.get(map);
        };
      const H = INSORTE.halme(U.nass, x, y, 12, deck);
      U.halm = INSORTE.amWasser(U.nass, INSWIESE.halme(), x, y, 12).concat(H);
      if (wart || H.mehr) S.nochmal = 1;
    }
    U.nist = INSORTE.nisthilfen(x, y, 9);
    U.dung = an('fliege') || an('wespe') ? tische(INSORTE.dung(x, y, 9)) : [];
    U.gras = 0;
    if (an('leucht') || an('heuschrecke'))
      for (let i = 0; i < 6; i++) if (INSORTE.wiese(x, y, 2, 14, R)) U.gras += 1 / 6;
    if (U.nass.length && an('leucht')) U.gras = Math.max(U.gras, 0.6);
    // the ants' road along the foot of the nearest wall
    if (an('ameise')) {
      const p = INSORTE.ameisen(W.haus, x, y),
        key = p && p[0].map(v => v.toFixed(2)).join();
      if (!p) S.strasse = null;
      else if (!S.strasse || S.strasse.key !== key) S.strasse = { key, s: I.strasse(p, 64, R), z: null, da: false };
    } else S.strasse = null;
  }
  function orteNeu(x, y, doy) {
    // (whoever sits keeps its place: it is let go when it flies on)
    const L = [];
    ausNetzen(L, x, y, 9);
    ausRasen(L, x, y, 8, doy);
    // insect hotels, hives, bird baths: where on them, tasten() has felt out (or will in a moment)
    for (const q of S.um.nist) if (q.art !== 'tisch') for (const o of (S.nest.get(q.key) || {}).L || []) L.push(o);
    for (const o of INSORTE.baeume(x, y, 8)) L.push(o);
    if (I.aktiv('wespe', S.L)) for (const o of S.um.dung) if (o.art === 'tisch') L.push(o);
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
    for (const id of BLUETIG) Z[id] = 0;
    for (const o of L) {
      o.g = {};
      for (const id of BLUETIG) {
        const g = I.lockt(o.art, id);
        o.g[id] = g;
        Z[id] += g;
      }
    }
    S.orte = L;
    S.zieht = Z;
    S.ox = x;
    S.oy = y;
    // (the card was busy, or its program is still being made: asked again in the next breath)
    S.oT = S.nochmal ? 19.4 : 0;
    S.nochmal = 0;
    S.neu = false;
  }

  // ---------------- the world as an insect sees it ----------------
  const waehle = (L, f) => {
    let best = null,
      bw = 0;
    for (const o of L) {
      const w = f(o) * R();
      if (w > bw) {
        bw = w;
        best = o;
      }
    }
    return best;
  };
  const W = {
    R,
    boden: grund,
    haus: [],
    beob: [0, 0, 0],
    blick: [0, 1, 0],
    v: 0,
    // over the water: along the beat, now and then back towards whoever watches
    wasser(a, weit) {
      const L = S.um.nass;
      if (!L.length) return null;
      const w = L[Math.floor(R() * R() * L.length)];
      return INSORTE.punkt(w, weit ? W.beob[0] : a.x, weit ? W.beob[1] : a.y, R);
    },
    halm: a => {
      const art = a.id === 'azur' ? 'teich' : 'bach';
      return waehle(S.um.halm, h =>
        (h.frei && h !== a.site) || h.art !== art || W.vorn(h) ? 0 : (h.g || 1) / (0.4 + hyp(h.x - a.x, h.y - a.y))
      );
    },
    dung: a => waehle(S.um.dung, d => (d.frei > 3 ? 0 : d.g / (0.5 + hyp(d.x - a.x, d.y - a.y) * 0.4))),
    lampe: a => waehle(S.um.lampe, l => l.hell / (1 + hyp(l.x - a.x, l.y - a.y))),
    // another of its kind on the wing, not far off (whites, blues and small tortoiseshells chase each other all the time, now and then is enough here)
    paar: a =>
      R() < 0.12
        ? S.tiere.find(
            b =>
              b !== a &&
              b.id === a.id &&
              b.st === 'flug' &&
              !b.besuch &&
              !a.besuch &&
              hyp(b.x - a.x, b.y - a.y, b.z - a.z) < 3.5
          ) || null
        : null,
    // a place beside the lamp that a ray has found (rasten below), not one where somebody sits already
    rast: (a, l) => {
      const q = S.rast.get(l.key);
      return q ? waehle(q.L, o => (S.tiere.some(b => b.rast === o && b !== a && b.st !== 'kreist') ? 0 : 1)) : null;
    },
    wind: [0, 0],
    sonne: [0, 0, 1],
    weg: [-0.7, 0.7, 0],
    // a tall flower of the meadow right before the eye is not drawn: nobody goes there, and who is there leaves – a little earlier when one walks towards it
    vorn: o => I.vorLinse(W.beob, o, 0.05 + Math.min(0.3, W.v * 0.2)),
    // somebody comes near: only who moves is noticed
    stoert(a, r) {
      if (S.still) return false;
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
        falter = I.istFalter(a.id),
        st = n > 320 && !falter ? 2 : 1;
      for (let i = Math.floor(R() * st); i < n; i += st) {
        const o = L[i],
          g = o.g[a.id];
        if (!g || o.frei > (falter ? 0 : 1) || o === a.site || (a.war && a.war.includes(o))) continue;
        if (o.fh && W.vorn(o)) continue;
        // (a butterfly wants to stand on top of a head; at the side of a spike only if there is nothing else)
        if (falter && !o.oben && R() < 0.93) continue;
        const d = hyp(o.x - a.x, o.y - a.y);
        if (!weit && d > 3.5) continue;
        const e = hyp(o.x - W.beob[0], o.y - W.beob[1]);
        const w = ((g * g) / (1 + 3 * o.frei)) * (weit ? 1 / (1 + e * e * 0.08) : 1 / (0.06 + d * d)) * R();
        // (nobody sits there with their wings spread already; no house in the way)
        if (
          w > bw &&
          !S.tiere.some(
            b =>
              b !== a &&
              b.site &&
              b.site !== o &&
              hyp(b.site.x - o.x, b.site.y - o.y, b.site.z - o.z) < (falter || I.istFalter(b.id) ? 0.05 : 0.012)
          ) &&
          !I.verstellt(a.x, a.y, o.x, o.y, Math.max(a.z, o.z) + 0.3, W.haus)
        ) {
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
    if (k && WERNOCH[id]) return k * WERNOCH[id](S.um);
    if (!k || !V) return 0;
    const z = (S.zieht && S.zieht[id]) || 0;
    return k * V.n * (z / (z + V.halb));
  }
  // where those begin that do not come for flowers: [x, y, z] (z over the ground), or null: not here
  const VONWO = {
    mosaik: () => {
      const p = W.wasser({ x: W.beob[0] + (R() - 0.5) * 20, y: W.beob[1] + (R() - 0.5) * 20 }, false);
      return p && [p.x, p.y, p.z - grund(p.x, p.y) + 0.6 + R()];
    },
    pracht: () => ueberHalm('bach'),
    azur: () => ueberHalm('teich'),
    fliege: () => {
      const d = waehle(S.um.dung, o => o.g);
      return d && [d.x + (R() - 0.5) * 1.6, d.y + (R() - 0.5) * 1.6, d.z - grund(d.x, d.y) + 0.2 + R() * 0.8];
    },
    motte: () => {
      const l = waehle(S.um.lampe, o => o.hell),
        w = R() * 6.283,
        d = 0.8 + R() * 2.4;
      return l && [l.x + Math.cos(w) * d, l.y + Math.sin(w) * d, Math.max(0.3, l.z - grund(l.x, l.y) + (R() - 0.4))];
    },
    // along the brook and wherever the grass stands high, most of them a few steps off
    leucht: () => {
      const b = S.um.nass.find(w => w.art === 'bach'),
        // most of them where one looks
        vor = R() < 0.6 ? 4 + R() * 9 : 0,
        mx = W.beob[0] + W.blick[0] * vor,
        my = W.beob[1] + W.blick[1] * vor,
        q = vor ? 11 : 26;
      if (b && R() < 0.5) {
        const p = INSORTE.punkt(b, mx + (R() - 0.5) * q, my + (R() - 0.5) * q, R),
          w = R() * 6.283,
          d = 0.8 + R() * 2.2;
        return [p.x + Math.cos(w) * d, p.y + Math.sin(w) * d, 0.3 + R()];
      }
      const p = INSORTE.wiese(mx, my, vor ? 0.5 : 2.5, vor ? 7 : 24, R);
      return p && [p[0], p[1], 0.3 + R()];
    },
    heuschrecke: () => {
      const p = INSORTE.wiese(W.beob[0], W.beob[1], 1.3, 6, R);
      return p && [p[0], p[1], 0.1];
    },
    stechmuecke: () => {
      const w = R() * 6.283;
      return [W.beob[0] + Math.cos(w) * 3, W.beob[1] + Math.sin(w) * 3, 1.2 + R()];
    },
  };
  function ueberHalm(art) {
    const h = waehle(S.um.halm, o => (o.art === art && !o.frei ? 1 : 0));
    return h && [h.x + (R() - 0.5) * 0.5, h.y + (R() - 0.5) * 0.5, h.z - grund(h.x, h.y) + 0.15];
  }
  function herein(id, gleich) {
    // gleich: the garden was full of them before one came – at a blossom or on the way; else it comes in from the side
    const w = R() * Math.PI * 2;
    let x = W.beob[0] + Math.cos(w) * (7 + R() * 3),
      y = W.beob[1] + Math.sin(w) * (7 + R() * 3),
      z = 0.8 + R() * 1.8;
    if (VONWO[id]) {
      const p = VONWO[id]();
      if (!p) return null;
      [x, y, z] = p;
    } else if (gleich) {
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
    // (a female glow-worm sits in the grass; where none stands – over the brook, on the path – it is a male on the wing)
    if (id === 'leucht' && a.muster < 0.28 && !INSORTE.gras(x, y)) a.muster = 0.3 + R() * 0.7;
    S.tiere.push(a);
    return a;
  }
  function bestand() {
    const da = {};
    for (const a of S.tiere) if (!I.gast(a, S.L)) da[a.id] = (da[a.id] || 0) + 1;
    for (const id of Object.keys(A)) {
      // (the midges dance by the dozen, the ants walk their road: they are no single insects)
      if (TANZT.includes(id) || id === 'ameise') continue;
      if (id === 'stechmuecke' && S.zwang[id] === undefined) {
        muecke(da[id] || 0);
        continue;
      }
      const s = soll(id),
        n = da[id] || 0;
      if (S.frisch) {
        const m = Math.floor(s) + (R() < s - Math.floor(s) ? 1 : 0);
        for (let i = n; i < m; i++) herein(id, true);
      } else if (n < s && R() < Math.min(0.6, (s - n) * (I.istFalter(id) ? 0.09 : 0.3))) herein(id, false);
      else if (n > s + 1.6 || (n && s < 0.05)) {
        // too many (the weather turns, evening comes): one after the other flies home, the light of a glow-worm goes out
        const a = S.tiere.find(q => q.id === id && q.st !== 'weg' && !I.gast(q, S.L));
        if (a) a.satt = 0;
        if (a && s < 0.05 && R() < 0.5) {
          I.frei(a);
          if (id === 'leucht' || id === 'heuschrecke' || id === 'marienkaefer') a.weg = true;
          else {
            a.st = 'weg';
            a.t = 12;
          }
        }
      }
    }
    S.frisch = false;
  }
  // one gnat now and then, and only for who sits or stands outside for a while on a warm evening; never two, never in the „leise“ mode
  function muecke(n) {
    const k = I.aktiv('stechmuecke', S.L);
    if (
      n ||
      !k ||
      S.modus !== 'an' ||
      W.v > 0.3 ||
      P.mode !== 'walk' ||
      I.drin(W.beob[0], W.beob[1], W.beob[2], W.haus)
    )
      return;
    S.mueckeT -= 0.6 * k * (S.um.nass.length ? 1.5 : 0.8);
    if (S.mueckeT > 0) return;
    S.mueckeT = 45 + R() * 95;
    herein('stechmuecke', false);
  }
  // ---------------- feeling out what stands there ----------------
  // where a moth may sit beside a lamp, where the light of a room falls out of a window, how high the ants' road lies, where the holes of an insect hotel and
  // the top of a table are: what is drawn there is cut out once, then asked by rays (INSORTE.schnitt). Each of these is a piece of work in small steps
  // (yield); a frame gives a millisecond to it, and only when there is something new near by
  function* ausschneiden(x, y, z, r) {
    const q = INSORTE.schnitt(x, y, z, r);
    do yield;
    while (!q.weiter(0.7));
    yield;
    return q;
  }
  const ARBEIT = {
    *strasse(Q) {
      const P = Q.s.P,
        m = P[P.length >> 1],
        r = Math.min(5, 0.8 + Math.max(...P.map(p => hyp(p[0] - m[0], p[1] - m[1])))),
        q = yield* ausschneiden(m[0], m[1], grund(m[0], m[1]), r),
        Z = [];
      for (const p of P) {
        const g = grund(p[0], p[1]),
          h = q.strahl(p[0], p[1], g + 0.7, 0, 0, -1, 0.75);
        // (a step or a tub in the way: they go round below, not over it)
        Z.push(h && h.z < g + 0.45 ? h.z : g);
        yield;
      }
      Q.z = Z;
      Q.da = true;
    },
    // somebody sits still: what is there beside him that a butterfly could settle on
    *sitz(w) {
      w.L = yield* INSORTE.neben(w.x, w.y, w.z, yield* ausschneiden(w.x, w.y, w.z - 0.5, 1.35));
      w.da = true;
      w.ab = S.zeit + 4;
    },
    // the front of an insect hotel, the rim of a bird bath, the top of a table
    *nest(w, o) {
      w.L = yield* INSORTE.front(o, yield* ausschneiden(o.x, o.y, o.g + 0.9, 1.4));
      // (nothing there: its model is still on the way – again in a while, for some two minutes)
      w.mal = (w.mal || 0) + 1;
      w.ab = S.zeit + (w.mal < 12 ? 2.5 : 10);
      w.da = w.L.length > 0 || w.mal > 20;
      if (w.L.length) S.neu = true;
    },
    *lampe(w, l) {
      const q = yield* ausschneiden(l.x, l.y, l.z, l.feuer ? 2.25 : 1.4),
        L = [];
      for (let i = 0; i < 24 && L.length < 7; i++) {
        const o = INSORTE.rast(l, q, R);
        if (o && !I.drin(o.x + o.n[0] * 0.03, o.y + o.n[1] * 0.03, o.z, W.haus)) L.push(o);
        yield;
      }
      w.L = L;
      w.da = true;
    },
    *fenster(w, l) {
      const q = yield* ausschneiden(l.x, l.y, l.z, 3.4),
        L = [];
      // (all walls must be in it, or light would seem to fall through one)
      for (let i = 0; i < 48 && L.length < 3 && q.ganz(); i++) {
        const o = INSORTE.fenster(l, q, i, W.haus, I.drin);
        if (o && L.every(p => hyp(p.x - o.x, p.y - o.y) > 0.8))
          L.push(Object.assign(o, { key: l.key + '#' + L.length, feuer: 0, hell: l.hell * 0.4 }));
        yield;
      }
      w.L = L;
      w.da = true;
    },
  };
  // the next thing to find out, or null
  function naechste() {
    const nah = (x, y, r) => hyp(x - W.beob[0], y - W.beob[1]) < r,
      zu = (M, key) => {
        if (!M.has(key)) {
          // (the oldest is forgotten, never all at once: that would start over again and again)
          if (M.size > 120) M.delete(M.keys().next().value);
          M.set(key, { L: [], da: false });
        }
        return M.get(key);
      },
      Q = S.strasse;
    if (Q && !Q.da) {
      const m = Q.s.P[Q.s.P.length >> 1];
      if (nah(m[0], m[1], 7)) return ARBEIT.strasse(Q);
    }
    if (S.bald) {
      const q = S.sitz,
        [x, y, z] = W.beob;
      // (nothing to be seen there: the table may still be on its way)
      if (!q || !q.da || (!q.L.length && S.zeit > q.ab) || hyp(q.x - x, q.y - y, q.z - z) > 0.4)
        return ARBEIT.sitz((S.sitz = { x, y, z, L: [], da: false }));
    }
    for (const o of S.um.nist) {
      const w = zu(S.nest, o.key);
      if (!w.da && !(S.zeit < w.ab)) return ARBEIT.nest(w, o);
    }
    // (the nearest six: a garden full of candles is no work for the whole evening)
    for (const l of S.um.lampe.slice(0, 6)) {
      if (!nah(l.x, l.y, 9)) continue;
      const w = zu(S.rast, l.key),
        fort = hyp(w.x - l.x, w.y - l.y, w.z - l.z);
      // (moved, or once more every two minutes: something may have been put up or taken away)
      if (!w.da || !(fort < 0.05) || S.zeit - w.T > 120) {
        if (!(fort < 0.05)) w.L = [];
        Object.assign(w, { x: l.x, y: l.y, z: l.z, T: S.zeit });
        return ARBEIT.lampe(w, l);
      }
    }
    for (const l of S.um.innen) {
      const w = zu(S.fenster, l.key);
      if (!w.da && nah(l.x, l.y, 13)) return ARBEIT.fenster(w, l);
    }
    return null;
  }
  function tasten() {
    if (S.alt && S.zeit > S.alt) {
      S.alt = 0;
      for (const M of [S.nest, S.rast, S.fenster]) M.clear();
      S.sitz = S.arbeit = null;
      if (S.strasse) S.strasse.da = false;
    }
    if (S.tastAus) return;
    try {
      if (!S.arbeit) S.arbeit = naechste();
      if (!S.arbeit) return;
      const t1 = performance.now() + 1;
      do
        if (S.arbeit.next().done) {
          S.arbeit = null;
          return;
        }
      while (performance.now() < t1);
    } catch (e) {
      // (moths then rest on the ground at most, the ants run on it)
      S.tastAus = true;
      S.arbeit = null;
      S.err = 'tasten: ' + ((e && e.message) || e);
    }
  }

  // ---------------- who lies still for a while gets a visit ----------------
  // a butterfly on one's toes in the hammock (gg/gg_verweilen_matte.js draws one's own feet while one lies in it), or wherever another module says:
  // INSEKTEN.besuch(fn) with fn() → { x, y, z, n } (site metres) or null
  const _t = new THREE.Vector3();
  let zeh = null;
  function matte(o) {
    const g = scene.getObjectByName('natur-verweilen:matte');
    if (!g || !g.visible || !g.parent) return null;
    if (!zeh || zeh.g !== g) {
      // the highest point of the skin furthest from the head: the toes
      let best = null;
      g.traverse(m => {
        if (best || !m.isMesh || !/haut/.test(m.name) || !m.geometry.attributes.position) return;
        const p = m.geometry.attributes.position;
        let weit = -1e9;
        for (let i = 0; i < p.count; i++) weit = Math.max(weit, p.getX(i));
        let hoch = -1e9;
        for (let i = 0; i < p.count; i++)
          if (p.getX(i) > weit - 0.09 && p.getY(i) > hoch) {
            hoch = p.getY(i);
            best = { g, m, p: [p.getX(i), p.getY(i), p.getZ(i)] };
          }
      });
      zeh = best;
    }
    if (!zeh) return null;
    _t.set(zeh.p[0], zeh.p[1], zeh.p[2]).applyMatrix4(zeh.m.matrixWorld);
    o.x = _t.x;
    o.y = -_t.z;
    o.z = _t.y;
    return o;
  }
  // no toes, nobody names a place: what one looks down on from where one sits (tasten has felt it out)
  function daneben(o) {
    const q = S.sitz;
    if (!q || !q.da || hyp(q.x - W.beob[0], q.y - W.beob[1]) > 0.5) return null;
    const p = waehle(q.L, p => {
      const x = p.x - W.beob[0],
        y = p.y - W.beob[1],
        c = (x * W.blick[0] + y * W.blick[1]) / ((hyp(x, y) || 1) * (hyp(W.blick[0], W.blick[1]) || 1));
      return c > 0.6 ? c * c : 0;
    });
    return p && Object.assign(o, { x: p.x, y: p.y, z: p.z, n: p.n });
  }
  function besuche() {
    const PL = window.PLAY,
      ruht = !!(PL && PL.seat) && W.v < 0.05;
    S.ruhT = ruht ? (S.ruhT || 0) + 0.6 : 0;
    S.bald = false;
    if (!ruht || S.ruhT < 8 || S.zeit < (S.besuchT || 0) - 20) return;
    const wer = ['pfauenauge', 'fuchs_kl', 'zitronenfalter', 'weissling', 'blaeuling'].filter(
      id => I.aktiv(id, S.L) > 0.25
    );
    // (indoors nobody comes)
    if (!wer.length || I.drin(W.beob[0], W.beob[1], W.beob[2], W.haus)) return;
    S.bald = true;
    if (S.ruhT < 32 || S.zeit < (S.besuchT || 0)) return;
    const o = { x: 0, y: 0, z: 0, n: [0, 0, 1], r: 0.001, art: 'besuch', oben: 1, frei: 0 };
    o.lebt = q => {
      if (!(window.PLAY && window.PLAY.seat)) return false;
      for (const f of S.besucher) {
        const p = f();
        if (p && Number.isFinite(p.x + p.y + p.z))
          return !!Object.assign(q, { x: p.x, y: p.y, z: p.z, n: p.n || [0, 0, 1] });
      }
      // (once chosen, the place on the table stays)
      return !!(matte(q) || q.fest || (q.fest = !!daneben(q)));
    };
    S.besuchT = S.zeit + 25;
    if (!o.lebt(o)) return;
    let a = S.tiere.find(q => wer.includes(q.id) && q.st === 'flug');
    if (!a) a = herein(wer[Math.floor(R() * wer.length)], false);
    if (!a) return;
    I.frei(a);
    a.site = o;
    o.frei = 1;
    a.sx = o.x;
    a.sy = o.y;
    a.sz = o.z;
    a.st = 'flug';
    a.t = 26;
    a.umweg = 1.5;
    a.uw = R() * 6.283;
    a.hoch = 0.9;
    a.imp = a.jz = a.js = a.jh = 0;
    a.besuch = true;
    S.besuchT = S.zeit + 150 + R() * 200;
    S.besuche = (S.besuche || 0) + 1;
  }

  // ---------------- a dancing column of midges in the evening, small ones round each lamp ----------------
  const TANZT = ['zuckmuecke', 'wintermuecke'];
  function schwaerme(dt) {
    // (the two never meet: the midges of a summer evening, the winter gnats at noon)
    let k = 0,
      id = '';
    for (const q of TANZT) {
      const w = S.zwang[q] !== undefined ? S.zwang[q] : I.aktiv(q, S.L);
      if (w > k) {
        k = w;
        id = q;
      }
    }
    if (!k) S.schwarm.length = 0;
    else {
      const winter = id === 'wintermuecke';
      S.schwarm = S.schwarm.filter(s => s.id === id && hyp(s.x - W.beob[0], s.y - W.beob[1]) < 24);
      if (S.schwarm.length < (k > 0.5 ? 2 : 1) && !(S.schwarmT > 0)) {
        S.schwarmT = 3;
        // towards the low sun, where one sees them: over the water if there is some, else over the open grass
        const w0 = Math.atan2(W.sonne[0], W.sonne[1]) + (S.schwarm.length ? 1 : 0.15) * (R() - 0.5) * 1.8,
          d = 4.5 + R() * 4,
          b = S.um.nass.find(w => w.art === 'bach');
        let x = W.beob[0] + Math.sin(w0) * d,
          y = W.beob[1] + Math.cos(w0) * d,
          z = grund(x, y) + 0.95;
        if (b && S.schwarm.length === 0 && b.d < 14) {
          const p = INSORTE.punkt(b, x, y, () => 0.5);
          x = p.x;
          y = p.y;
          z = p.z + 1.15;
        }
        if (winter) {
          // in the lee: of a few places the one with a hedge or a shrub beside it
          let best = -1;
          for (let i = 0; i < 6; i++) {
            const w = w0 + (R() - 0.5) * 1.2,
              e = 3.4 + R() * 4.5,
              px = W.beob[0] + Math.sin(w) * e,
              py = W.beob[1] + Math.cos(w) * e,
              g = INSORTE.busch(px, py) + R() * 0.2;
            if (g > best) {
              best = g;
              x = px;
              y = py;
            }
          }
          z = grund(x, y) + 0.85;
        }
        if (!I.drin(x, y, z, W.haus))
          S.schwarm.push({
            id,
            x,
            y,
            z,
            s: I.schwarm(Math.round((winter ? 16 : 46) + (winter ? 26 : 50) * Math.min(1, k)), R),
          });
      }
      S.schwarmT = (S.schwarmT || 0) - dt;
      for (const s of S.schwarm) {
        const near = hyp(W.beob[0] - s.x, W.beob[1] - s.y) < 1.6;
        I.schwarmSchritt(s.s, dt, R, near ? [W.beob[0] - s.x, W.beob[1] - s.y] : null);
      }
    }
  }
  // the flowers of the meadow bend in the wind (bewuchs/bw_blume.js flPlant, the same wave): whoever sits on one sways along
  const _w = [0, 0];
  function wiegen(a, dt) {
    const o = a.site,
      an = o && o.wt && a.st === 'sitz' ? 1 : 0;
    a.wieg = (a.wieg || 0) + (an - (a.wieg || 0)) * Math.min(1, dt * 5);
    _w[0] = _w[1] = 0;
    if (!an || !WXWIND || !WXWIND.UG) return _w;
    const s = WXWIND.U.wxSw.value,
      d = WXWIND.U.wxSwD.value,
      g = WXWIND.UG.wxGr.value,
      wx = d[0],
      wy = -d[1],
      b =
        g[0] * (0.7 + 0.3 * Math.sin(s[2] * 1.9 - (o.x * wx + o.y * wy) * 0.7)) +
        g[1] * Math.sin(s[2] * 7.3 + o.x * 3.1 + o.y * 2.3);
    if (!Number.isFinite(b)) return _w;
    _w[0] = wx * b * o.wt * a.wieg;
    _w[1] = wy * b * o.wt * a.wieg;
    return _w;
  }
  // how strongly the lamps light a place: [x, y, z] towards the nearest, as long as it is strong
  const _l = [0, 0, 0];
  function lampen(x, y, z) {
    _l[0] = _l[1] = _l[2] = 0;
    for (const l of S.um.lampe) {
      const dx = l.x - x,
        dy = l.y - y,
        dz = l.z - z,
        q = dx * dx + dy * dy + dz * dz;
      if (q > 12) continue;
      const f = Math.min(7, l.hell / (3.1416 * Math.max(q, 0.03))) / Math.sqrt(q + 1e-6);
      _l[0] += dx * f;
      _l[1] += dy * f;
      _l[2] += dz * f;
    }
    return _l;
  }
  function leeren() {
    S.arbeit = null;
    S.schwarm.length = 0;
    S.strasse = null;
    S.neu = true;
    for (const a of S.tiere) I.frei(a);
    S.tiere.length = 0;
    S.frisch = true;
    if (S.bild) {
      S.bild.anfang();
      S.bild.ende();
    }
  }

  // ---------------- the picture ----------------
  // made when the first of them is there, without a hitch: painted piece by piece, three milliseconds a frame, then the two programs – translated in the
  // background where the browser can –, and drawn from the moment they are ready
  function bild() {
    if (S.bild) return S.bild;
    const t0 = performance.now(),
      Q = S.bau || (S.bau = { g: INSBILD.bauen({ nah: 72, fern: 460 }), B: null, stufe: 0, ms: 0, max: 0 });
    let zu = false;
    if (!Q.B) {
      do {
        const q = Q.g.next();
        if (q.done) {
          Q.B = q.value;
          for (const m of [Q.B.nah, Q.B.fern]) {
            scene.add(m);
            m.visible = false;
          }
        }
      } while (!Q.B && performance.now() - t0 < 3);
    } else if (Q.stufe < 2) {
      const m = Q.stufe++ ? Q.B.fern : Q.B.nah;
      m.visible = true;
      warmUp(m, true); // (it comes at a time of its own, made here and not in the frame that shows it)
      m.visible = false;
      Q.wart = 0;
    } else {
      const fertig = m => {
        const p = GL.properties.get(m.material).currentProgram;
        return !p || !p.isReady || p.isReady();
      };
      // (after three seconds whatever the browser says)
      zu = ++Q.wart > 180 || (fertig(Q.B.nah) && fertig(Q.B.fern));
    }
    const ms = performance.now() - t0;
    Q.ms += ms;
    Q.max = Math.max(Q.max, ms);
    if (!zu) return null;
    S.bau = null;
    S.baute = [+Q.ms.toFixed(1), +Q.max.toFixed(1)];
    return (S.bild = Q.B);
  }
  // altlasten: without a graphics card nothing is made beside the page – there the two programs come with the page's others, not with the first bee
  LADESHADER.dazu(() => {
    if (!(window.GLINFO && window.GLINFO.soft) || !S.an || S.modus === 'aus') return;
    for (let k = 0; k < 600 && !S.bild; k++) bild();
  });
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
    // (planer/scharf: a phone draws up to two points for one of the page)
    U.uPx.value =
      ((stage.clientHeight || 700) * (GERAET.finger ? GL.getPixelRatio() : 1)) /
      (2 * Math.tan((cam.fov * Math.PI) / 360));
  }
  const _fr = new THREE.Frustum(),
    _pm = new THREE.Matrix4(),
    _kugel = new THREE.Sphere(),
    SITZT = new Set(['sitz', 'sitzt', 'ruht', 'steigt', 'oben']),
    SINGT = {
      grille: { k: 'grille', lang: 0.023 },
      heupferd: { k: 'heupferd', lang: 0.034 },
      huepfer: { k: 'hopper', lang: 0.017 },
    },
    _f = [0, 1, 0],
    _u = [0, 0, 1],
    OBEN = [0, 0, 1];
  function zeichne(dt) {
    // (nothing is painted or compiled before the first of them is there)
    const SG = INSSANG.sichtbar(cam.position.x, -cam.position.z, 5);
    if (!S.bild && !S.tiere.length && !S.schwarm.length && !S.strasse && !S.um.lampe.length && !SG.length) return 0;
    const B = bild();
    if (!B) return 0;
    const px = (stage.clientHeight || 700) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    licht(B);
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pm);
    B.anfang();
    let zu = 0;
    S.naechst = 99;
    for (const a of S.tiere) {
      const [wx, wy] = wiegen(a, dt),
        ax = a.x + wx,
        ay = a.y + wy;
      _v.set(ax, a.z, -ay);
      if (!_fr.containsPoint(_v)) continue;
      const K = A[a.id],
        d = _v.distanceTo(cam.position),
        falter = K.falter !== undefined,
        g = ((falter ? K.spann * 0.8 : K.lang) * px) / Math.max(d, 0.05);
      const glut = a.glut > 0.02 ? a.glut : 0;
      if (g < 0.5 && !glut) continue;
      zu++;
      if (d < S.naechst) S.naechst = d;
      const lm = S.um.lampe.length ? lampen(ax, ay, a.z) : null;
      if (g > (falter ? 3.2 : 3.4)) {
        const jungfer = a.id === 'pracht' || a.id === 'azur',
          // (a damselfly that sits claps its wings open now and then: a.auf)
          luft = a.st === 'land' ? 0.6 : SITZT.has(a.st) ? (jungfer ? a.auf : 0) : 1,
          tf = falter && a.fl0 !== undefined ? clamp((a.fl - a.fl0) / Math.max(dt, 0.008) / 60, -1, 1) : 0;
        // (two of three collect pollen: more on their legs with every blossom)
        const poll = a.muster > 0.35 && (a.id === 'biene' || a.id === 'hummel') ? -clamp(a.blueten / 14, 0, 1) : 0;
        B.einer(
          ax,
          ay,
          a.z,
          K.lang * a.gr,
          a.f,
          a.u,
          a.fl,
          falter ? tf : a.blur,
          a.zeile,
          a.muster,
          luft,
          glut || poll,
          lm
        );
      } else if (!glut) {
        // (a butterfly far off flickers with its wings)
        const s = falter ? K.spann * (0.35 + 0.4 * Math.abs(Math.cos(a.fl))) : K.lang * 0.62,
          h = lm ? 0.45 * hyp(lm[0], lm[1], lm[2]) : 0;
        B.punkt(ax, ay, a.z, s, FARBE[a.id] || FARBE.biene, a.vx * 0.012, a.vy * 0.012, a.vz * 0.012, 0, h);
      }
      if (glut) {
        // the light itself, and what it throws on the grass round a female
        const h = -0.34 * K.lang * a.gr;
        B.punkt(
          ax + a.f[0] * h,
          ay + a.f[1] * h,
          a.z + a.f[2] * h - 0.0012,
          0.0045,
          FARBE.leucht,
          a.vx * 0.012,
          a.vy * 0.012,
          a.vz * 0.012,
          glut
        );
        if (a.st === 'sitzt' && d > 1.6) B.punkt(ax, ay, a.z, 0.14, FARBE.leucht, 0, 0, 0, glut * 0.02);
      }
      a.fl0 = a.fl;
      sehen(a.id, d, dt);
    }
    // the dancing columns
    for (const s of S.schwarm) {
      const Q = s.s;
      _v.set(s.x, s.z + 0.5, -s.y);
      _kugel.set(_v, 1.6);
      if (!_fr.intersectsSphere(_kugel)) continue;
      zu++;
      for (let i = 0; i < Q.n; i++) {
        const j = i * 3;
        B.punkt(
          s.x + Q.sx + Q.x[i],
          s.y + Q.sy + Q.y[i],
          s.z + Q.z[i],
          s.id === 'wintermuecke' ? 0.0086 : 0.0074,
          FARBE[s.id],
          Q.v[j] * 0.014,
          Q.v[j + 1] * 0.014,
          Q.v[j + 2] * 0.014,
          0
        );
      }
      sehen(s.id, _v.distanceTo(cam.position), dt);
    }
    // small ones round a lamp: a few dots that never come to rest
    if (S.um.lampe.length && S.klein > 0)
      for (const l of S.um.lampe.slice(0, 4)) {
        if (l.feuer) continue;
        const n = Math.round(9 * S.klein * Math.min(1, l.hell));
        for (let i = 0; i < n; i++) {
          const f = h01(i, l.x * 7),
            q = 0.05 + 0.3 * f * f,
            w = S.zeit * (2.6 + 4 * h01(i, 3)) * (i % 2 ? 1 : -1) + f * 40,
            u = Math.sin(S.zeit * (1.9 + f * 3) + i * 2.1);
          B.punkt(
            l.x + Math.cos(w) * q * (0.8 + 0.3 * u),
            l.y + Math.sin(w) * q * (0.8 - 0.2 * u),
            l.z + (l.tief ? 0.18 : 0) + (0.06 + 0.2 * f) * Math.sin(w * 0.73 + i) + 0.03 * u,
            0.003,
            FARBE.zuckmuecke,
            -Math.sin(w) * 0.012,
            Math.cos(w) * 0.012,
            0.006 * u,
            0,
            Math.min(5, l.hell / (3 * Math.max(q * q, 0.02)))
          );
        }
      }
    // a singer shows itself to who sits still: the cricket before its hole, the grasshopper in the grass, the bush-cricket on a tall stalk near its place
    for (const s of SG) {
      const T = SINGT[s.id];
      if (!T) continue;
      let x = s.x,
        y = s.y,
        z = s.z;
      const steil = s.id === 'heupferd';
      if (steil) {
        if (s.halm === undefined) {
          s.halm = null;
          let bd = 1.9;
          for (const h of INSWIESE.halme()) {
            const d = hyp(h.x - s.x, h.y - s.y);
            if (d < bd) {
              bd = d;
              s.halm = h;
            }
          }
        }
        if (!s.halm || W.vorn(s.halm)) continue;
        x = s.halm.x;
        y = s.halm.y;
        z = s.halm.z - 0.03;
      }
      _v.set(x, z, -y);
      if (!_fr.containsPoint(_v)) continue;
      const d = _v.distanceTo(cam.position),
        g = (T.lang * px) / Math.max(d, 0.05);
      if (g < 2.5) continue;
      zu++;
      const w = s.k * 6.283,
        c = Math.cos(w),
        si = Math.sin(w);
      _f[0] = steil ? si * 0.25 : si;
      _f[1] = steil ? c * 0.25 : c;
      _f[2] = steil ? 0.97 : 0.04;
      _u[0] = steil ? -si : 0;
      _u[1] = steil ? -c : 0;
      _u[2] = steil ? 0.25 : 1;
      B.einer(
        x + _u[0] * T.lang * 0.23,
        y + _u[1] * T.lang * 0.23,
        z + (steil ? 0 : T.lang * 0.23),
        T.lang * s.gr,
        _f,
        _u,
        0,
        0,
        INSBILD.KIND[T.k],
        s.k,
        0,
        0,
        S.um.lampe.length ? lampen(x, y, z) : null
      );
    }
    // the ants at the foot of the wall: only for who bends down
    if (S.strasse && S.strasse.da) {
      const Q = S.strasse;
      let nahe = 0;
      for (const a of Q.s.A) {
        const [x, y, hd] = I.strasseOrt(Q.s, a),
          i = Math.min(Q.z.length - 1, Math.round((a.s / (Q.s.lang || 1)) * (Q.z.length - 1))),
          z = Q.z[i] + 0.0015;
        _v.set(x, z, -y);
        const d = _v.distanceTo(cam.position);
        if (d > 4.5 || !_fr.containsPoint(_v)) continue;
        zu++;
        const g = (A.ameise.lang * px) / Math.max(d, 0.05);
        // (at most three dozen with legs and feelers)
        if (g > 2.6 && nahe++ < 36)
          B.einer(
            x,
            y,
            z,
            A.ameise.lang,
            [Math.sin(hd), Math.cos(hd), 0],
            OBEN,
            0,
            0,
            INSBILD.KIND.ameise,
            a.v * 20,
            0,
            0
          );
        else B.punkt(x, y, z, A.ameise.lang * 0.7, FARBE.ameise, 0, 0, 0, 0);
        sehen('ameise', d, dt / 8);
      }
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
      mosaik: ['Blaugrüne Mosaikjungfer', 'Blaugr%C3%BCne_Mosaikjungfer'],
      pracht: ['Blauflügel-Prachtlibelle', 'Blaufl%C3%BCgel-Prachtlibelle'],
      azur: ['Hufeisen-Azurjungfer', 'Hufeisen-Azurjungfer'],
      fliege: ['Stubenfliege', 'Stubenfliege'],
      zuckmuecke: ['Zuckmücken', 'Zuckm%C3%BCcken'],
      wintermuecke: ['Wintermücken', 'Winterm%C3%BCcken'],
      stechmuecke: ['Gemeine Stechmücke', 'Gemeine_Stechm%C3%BCcke'],
      motte: ['Hausmutter', 'Hausmutter_(Schmetterling)'],
      leucht: ['Kleiner Leuchtkäfer', 'Kleiner_Leuchtk%C3%A4fer'],
      marienkaefer: ['Siebenpunkt-Marienkäfer', 'Siebenpunkt-Marienk%C3%A4fer'],
      mauerbiene: ['Rote Mauerbiene', 'Rote_Mauerbiene'],
      wespe: ['Gemeine Wespe', 'Gemeine_Wespe'],
      ameise: ['Schwarze Wegameise', 'Schwarze_Wegameise'],
      heuschrecke: ['Gemeiner Grashüpfer', 'Gemeiner_Grash%C3%BCpfer'],
      grille: ['Feldgrille', 'Feldgrille'],
      heupferd: ['Grünes Heupferd', 'Gr%C3%BCnes_Heupferd'],
      strauch: ['Gewöhnliche Strauchschrecke', 'Gew%C3%B6hnliche_Strauchschrecke'],
    },
    // the singers are found by ear (the meadow grasshopper stands among the kinds already)
    SAENGER = Object.fromEntries(Object.entries(INSSANGREIN.SAENGER).filter(([, K]) => K.text)),
    ALLE = Object.assign({}, A, SAENGER);
  for (const [id, K] of Object.entries(ALLE))
    if (TARTEN && TARTEN.A && !TARTEN.A[id])
      TARTEN.A[id] = {
        name: K.name,
        latin: K.latin,
        group: 'insekt',
        profile: { wo: K.wo, wann: K.wann, rolle: K.text },
        sources: SEITE[id] ? [wiki(SEITE[id][0], SEITE[id][1])] : [],
      };
  // from how far one makes out what it is (m)
  const NAHE = {
    hummel: 3.4,
    mosaik: 6,
    pracht: 5,
    azur: 3,
    fliege: 1.7,
    zuckmuecke: 9,
    wintermuecke: 7,
    stechmuecke: 0.7,
    motte: 3,
    leucht: 14,
    marienkaefer: 1.3,
    ameise: 1.7,
    heuschrecke: 2.2,
  };
  function sehen(id, d, dt) {
    if (S.seh[id] === true || P.mode !== 'walk') return;
    if (d > (NAHE[id] || (A[id].falter !== undefined ? 7 : 2.6))) return;
    entdeckt(id, dt, 1.1);
  }
  function entdeckt(id, dt, s) {
    if (S.seh[id] === true) return;
    const K = ALLE[id];
    S.seh[id] = (S.seh[id] || 0) + dt;
    if (S.seh[id] < s || S.zeit - S.letzt < 20) return;
    S.seh[id] = true;
    S.letzt = S.zeit;
    try {
      if (
        TIERE &&
        TIERE.discover &&
        TIERE.discover('art', id, K.name, TARTEN.sourceOf ? TARTEN.sourceOf(id) : undefined)
      ) {
        S.gesehen = id;
        // one plain sentence, once
        const G = window.PLAY;
        if (G && G.think) G.think(K.name + ' – ' + K.text, 6500);
      }
    } catch (e) {
      S.err = 'buch: ' + ((e && e.message) || e);
    }
  }
  const hoeren = (id, dt) => entdeckt(id === 'huepfer' ? 'heuschrecke' : id, dt, 5);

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
      const L0 = S.L;
      S.L = lage();
      if (L0 && (Math.abs(L0.doy - S.L.doy) > 0.06 || Math.abs(L0.T - S.L.T) > 4)) {
        // (the clock was set, or the weather changed at a stroke: whoever flew flew then)
        leeren();
        S.frisch = true;
      }
      const gz = grund(cx, cy),
        nah = (S.nah = hyp(cx - LAGE.C[0], cy - LAGE.C[1]) < 95 && cz - gz < 9 && P.mode !== 'top');
      if (nah && (S.hausNeu || !(hyp(cx - S.hx, cy - S.hy) < 4))) {
        S.hausNeu = false;
        W.haus = haeuser(cx, cy);
        INSSANG.haeuser(W.haus);
        S.hx = cx;
        S.hy = cy;
      }
      let wer = 0;
      if (nah) for (const id of Object.keys(A)) wer += S.zwang[id] !== undefined ? S.zwang[id] : I.aktiv(id, S.L);
      S.da = nah && wer > 0;
      if (S.da) {
        S.oT = (S.oT || 0) + 0.6;
        const weg = hyp(cx - S.ox, cy - S.oy);
        const st = bluetenStand();
        if (st !== S.liste) {
          S.liste = st;
          S.neu = true;
        }
        if (weg > 14) S.frisch = true;
        W.beob[0] = cx;
        W.beob[1] = cy;
        W.beob[2] = cz;
        if (S.neu || !(weg < 2.5) || S.oT > 20) {
          umfeld(cx, cy);
          // (at night nobody asks for flowers)
          if (BLUETIG.some(id => (S.zwang[id] !== undefined ? S.zwang[id] : I.aktiv(id, S.L)) > 0))
            orteNeu(cx, cy, S.L.doy);
          else {
            S.orte = [];
            S.zieht = null;
            S.ox = cx;
            S.oy = cy;
            S.oT = 0;
            S.neu = false;
          }
        }
        // (a lamp is lit or goes out at any moment)
        const nk = S.zwang.motte !== undefined ? S.zwang.motte : I.aktiv('motte', S.L);
        const La = nk ? INSORTE.lampen(cx, cy, 16, W.haus, I.drin) : [];
        // (a lamp in a room counts where its light falls out of a window: the panes that shine there; a house without such panes is asked by rays)
        const Sch = nk ? INSORTE.scheiben(cx, cy, 16) : [];
        S.um.innen = (La.innen || []).filter(l => !Sch.some(q => hyp(q.x - l.x, q.y - l.y) < 5));
        for (const l of S.um.innen) if (S.fenster.has(l.key)) La.push(...S.fenster.get(l.key).L);
        La.push(...Sch);
        // the nearest first
        for (const l of La) l.d = hyp(l.x - cx, l.y - cy);
        S.um.lampe = La.sort((p, q) => p.d - q.d);
        S.klein = Math.min(1, nk) * I.sst(9, 14, S.L.T);
        for (const a of S.tiere)
          if (a.id === 'motte' && a.L && a.st !== 'weg' && !S.um.lampe.some(l => l.key === a.L.key)) {
            a.st = 'frei';
            a.L = null;
          }
        const w = S.L.wind,
          r = (S.L.dir * Math.PI) / 180;
        W.wind[0] = -Math.sin(r) * w * 0.3;
        W.wind[1] = -Math.cos(r) * w * 0.3;
        W.sonne[0] = sunDir.x;
        W.sonne[1] = -sunDir.z;
        W.sonne[2] = sunDir.y;
        bestand();
        besuche();
      }
    }
    W.v = P.mode === 'walk' ? P.speed || 0 : 0;
    INSSANG.schritt(dt, S.L, S.nah, W.v, hoeren);
    if (!S.da) return ruhe();
    W.beob[0] = cx;
    W.beob[1] = cy;
    W.beob[2] = cz;
    const e = cam.matrixWorld.elements;
    W.blick[0] = -e[8];
    W.blick[1] = e[10];
    W.blick[2] = -e[9];
    schwaerme(dt);
    tasten();
    if (S.strasse && S.strasse.da && hyp(S.strasse.s.P[7][0] - cx, S.strasse.s.P[7][1] - cy) < 6)
      I.strasseSchritt(S.strasse.s, dt, R);
    for (let i = S.tiere.length - 1; i >= 0; i--) {
      const a = S.tiere[i];
      I.schritt(a, dt, W);
      if (a.weg || !Number.isFinite(a.x + a.y + a.z) || hyp(a.x - cx, a.y - cy) > (WEIT[a.id] || 17)) {
        I.frei(a);
        S.tiere.splice(i, 1);
      }
    }
    // near ones ask for every frame, dots far off for fifteen a second
    S.bitte = (S.bitte || 0) + dt;
    if (zeichne(dt) && (S.naechst < 3.5 || S.bitte > 0.064)) {
      S.bitte = 0;
      markDirty();
    }
    INSTON.schritt(
      dt,
      S.modus === 'an' ? S.tiere : [],
      S.L,
      S.modus === 'an' && S.zieht ? S.zieht.biene + S.zieht.hummel : 0
    );
  }
  function tick(dt) {
    if (!S.an || S.modus === 'aus') return;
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
  // ---------------- the switch in the settings (menu → Einstellungen → Ton) ----------------
  const MODI = ['an', 'leise', 'aus'],
    KEY = SAVE.key('pav-insekten-v1', { owner: 'insekten', kind: 'text', def: 'an', check: v => MODI.includes(v) });
  S.modus = SAVE.get(KEY);
  function knopf() {
    const b = document.getElementById('insbtn');
    if (!b) return;
    b.setAttribute('aria-pressed', S.modus === 'aus' ? 'false' : 'true');
    b.querySelector('span').textContent = S.modus;
  }
  function modus(m) {
    if (m === undefined || !MODI.includes(m)) return S.modus;
    S.modus = m;
    SAVE.set(KEY, m);
    INSSANG.S.leise = m === 'an' ? 1 : m === 'leise' ? 0.4 : 0;
    if (m === 'aus') {
      leeren();
      INSSANG.leer();
      INSTON.schritt(0, [], null, 0);
      markDirty();
    } else S.takt = 0;
    knopf();
    return m;
  }
  const ton = document.getElementById('soundbtn');
  if (ton && ton.parentNode && !document.getElementById('insbtn')) {
    ton.insertAdjacentHTML(
      'afterend',
      '<button class="tog" id="insbtn" aria-pressed="true" title="Bienen, Falter, Libellen, Glühwürmchen und Grillen im Garten: an – leise (kein Summen, keine Mücke am Ohr) – aus">Insekten<span>an</span></button>'
    );
    document
      .getElementById('insbtn')
      .addEventListener('click', () => modus(MODI[(MODI.indexOf(S.modus) + 1) % MODI.length]));
  }
  INSSANG.S.leise = S.modus === 'an' ? 1 : S.modus === 'leise' ? 0.4 : 0;
  knopf();
  KERN.tick(tick, 'tiere/insekten');
  // something was planned, moved, planted, mown: look again what blooms
  const wieder = () => {
    S.neu = S.hausNeu = true;
    // (what was felt out is felt out anew once things have been left alone for two seconds)
    S.alt = S.zeit + 2;
  };
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'gbau:modus', 'gg:modus', 'gg:ansicht']) KERN.on(e, wieder);

  const zahl = () => {
    const z = {};
    for (const a of S.tiere) z[a.id] = (z[a.id] || 0) + 1;
    return z;
  };
  return {
    S,
    modus,
    besuch: f => (typeof f === 'function' && S.besucher.push(f), S.besucher.length),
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
      baute: S.baute || null,
      wiese: INSWIESE.stand(),
      ton: INSTON.stand(),
      sang: INSSANG.stand(),
      um: {
        nass: S.um.nass.length,
        halm: S.um.halm.length,
        dung: S.um.dung.length,
        lampe: S.um.lampe.length,
        gras: +S.um.gras.toFixed(2),
        schwarm: S.schwarm.length,
        strasse: S.strasse ? S.strasse.s.A.length : 0,
      },
      modus: S.modus,
      sonne: W.sonne.map(v => +v.toFixed(3)),
      gesehen: S.gesehen || '',
      besuche: S.besuche || 0,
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
        S.takt = 0;
      },
      // tests: the gnat comes at once
      muecke: () => ((S.mueckeT = 0), true),
      // (blick: for a picture, a dragonfly or a hoverfly stands in the air there, its head in this direction)
      setze(id, x, y, z, blick) {
        const a = herein(id, true) || herein(id, false);
        if (a) Object.assign(a, { x, y, z: z === undefined ? grund(x, y) + 0.5 : z });
        if (a && blick !== undefined) Object.assign(a, { st: 'steht', zx: a.x, zy: a.y, zz: a.z, hd: blick, vx: 0, vy: 0, vz: 0, tempo: 1, gesehen: true, t: 9 }); // prettier-ignore
        return S.tiere.length;
      },
      leer: leeren,
      // tests: the picture again for a camera set by hand
      zeichne: () => zeichne(0),
      neu() {
        S.neu = S.hausNeu = true;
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
      // (for a picture: who sits or hovers stays for so many seconds yet, however near the camera is; 0: as ever)
      halte: sek => {
        S.still = sek > 0;
        for (const a of S.tiere) if (a.st === 'sitz' || a.st === 'steht') a.t = Math.max(a.t, sek);
      },
      // (for a picture: one of this kind comes down on blossom o of S.orte at once; schon: a butterfly sits there already, its wings open to the sun)
      landet(id, o, schon = false) {
        const a = o && (herein(id, true) || herein(id, false));
        if (!a) return false;
        I.nimm(a, o, R);
        const n = o.n || [0, 0, 1],
          st = I.ARTEN[id].falter ? 'flug' : 'land';
        Object.assign(a, { x: a.sx + n[0] * 0.02, y: a.sy + n[1] * 0.02, z: a.sz + 0.02, vx: 0, vy: 0, vz: 0, umweg: 0, hoch: 0.2, imp: 0.2, jz: 0, js: 0, jh: 0, gl: 0, st, t: 3 }); // prettier-ignore
        if (schon && I.ARTEN[id].falter)
          Object.assign(a, {
            st: 'sitz',
            t: 9,
            t2: 0.4,
            sonnt: true,
            auf: 1,
            ziel: 1,
            fl: 0.2,
            blick: [-W.sonne[0], -W.sonne[1], 0.12],
          });
        return true;
      },
      bluehend: () => S.orte,
      tiere: () =>
        S.tiere.map(a => ({
          id: a.id,
          x: +a.x.toFixed(3),
          y: +a.y.toFixed(3),
          z: +a.z.toFixed(3),
          st: a.st,
          blueten: a.blueten,
          art: a.site ? a.site.art : '',
          f: a.f.map(v => +v.toFixed(2)),
          n: a.site
            ? a.site.n.map(v => +v.toFixed(2))
            : a.rast && a.st === 'ruht'
              ? a.rast.n.map(v => +v.toFixed(2))
              : null,
          imHaus: I.drin(a.x, a.y, a.z, W.haus),
          d: a.site ? +hyp(a.x - a.site.x, a.y - a.site.y, a.z - a.site.z).toFixed(3) : -1,
        })),
    },
  };
})();
window.INSEKTEN = INSEKTEN;
