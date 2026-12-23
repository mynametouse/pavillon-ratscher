// ===================== natur-jahre 3: „Jahre“ – the draft from today to ten years, with what it asks for and what it gives (GGJAHRE) =====================
// Falko, 22.12.2026: „Der Garten lebt über Jahre“ – plants grow, need care, a time-lapse from today to ten years. A button in the frame's bar beside the
// season opens one slim bar: play, a slider over ten years, month and year, how much time one has for the garden („wenig Zeit“, „normal“, „mit Liebe“)
// and one line of what that means now. „Mehr“ (and „Plan & Listen“) opens the page: hours by task and month, harvest, what blooms when, privacy and
// shade, what gets too close. The rules are pure: gplan/gp_jahre.js, the rates and their sources gplan/gp_jahre_daten.js.
// What moves in the picture, and what it costs:
//   single plants    GPLAN.zeitreise: the planner's own instanced plants at their age – matrices only, the bed pictures of a month are kept (GP3D)
//   beds, climbers   their „pflanze“ mesh gets the pictures of the month at the size of the year, built once per month and size, then only exchanged
//   clipped hedges   low and thin at first: the leaf sprays in a shuffled order, only a share drawn, the core hidden until it closes; height by scale
//   wild hedges      the shrubs of the vegetation template at their size (window.SITE_STRAEUCHER), in steps
//   meadows          the flowers of the year and month over the grass, one mesh for all
//   little care      nettles, brambles, thistles, grass at the edges and in the beds: one mesh for all, sorted by when each comes up – time only moves
//                    how much of it is drawn
//   things           those of later years come in their year, wood greys (gg/gg_projekte.js, its bar stays away)
//   the date         the game's day follows month by month (DN.e0, always within this calendar year – next year's May is this year's May): sun, trees,
//                    village, lawn. On leaving everything is as it was.
//   GGJAHRE.zeige(v?) · .zeit(t) years from today · .spiele(v?) · .stufe('wenig' | 'normal' | 'liebe') · .tag(m, d) · .seite() · .zustand() (tests)
import * as THREE from 'three';
import { $, BASE, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, patchSV, TXL } from '../core/assets.js';
import { SAVE } from '../core/save.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { BWARTEN } from '../bewuchs/bw_arten.js';
import { P } from '../game/walkable.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GP3D } from '../gplan/gplan_3d.js';
import { GPJAHRE as J } from '../gplan/gp_jahre.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKARTEN } from '../gbau/gb_karten.js';
import { GBSTAUDE } from '../gbau/gb_staude.js'; // natur-stauden
import { GBWIESE3D } from '../gbau/gb_wiese_3d.js'; // v26-haerte
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGJAHREHEUTE as HEUTE } from './gg_jahre_heute.js';
export const GGJAHRE = (() => {
  const KEY = 'pav-gjahre-v1',
    DAUER = 20, // seconds for the ten years
    MON = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_jahre', e);
      return d;
    }
  };
  const U = {
    an: false,
    t: 0,
    spiel: false,
    stufe: 'normal',
    el: null,
    alt: null, // the game's date and clock before { e0, t }
    e1: 0, // the epoch day of 1 January of the garden's year
    h0: 0, // that year
    f0: 0, // how much of it is over today (0 … 1)
    g0: 0, // the garden day today
    pl: null,
    ix: [], // index of the planner's item → index in pl.P
    paare: [],
    monat: 0,
    jahr: 0,
    schritt: '',
    was: '',
    neuT: 0,
    stat: { ms: 0, msMax: 0, bilder: 0, beete: 0, karten: 0 },
  };
  try {
    const s = SAVE.get(KEY);
    if (s && J.STUFEN[s.stufe]) U.stufe = s.stufe;
  } catch (e) {}
  const G = () => (window.GG && window.GG.on ? window.GG : null);
  const h01 = (i, k = 0) => {
    const v = Math.sin(i * 127.1 + k * 311.7 + 0.71) * 43758.5453;
    return v - Math.floor(v);
  };
  // ---------------- the calendar of a time t ----------------
  const cal = t => U.f0 + t;
  const wann = t => {
    const c = cal(t),
      j = Math.floor(c + 1e-9),
      f = Math.max(0, c - j);
    return { jahr: U.h0 + j, f, monat: Math.min(12, Math.floor(f * 12) + 1), monatF: f * 12 + 0.5, doy: 1 + f * 365 };
  };
  // a thing or plant of a later year comes in its spring
  const abIn = jahr => (jahr > U.h0 ? jahr - U.h0 + 0.22 - U.f0 : 0);
  // ---------------- the plan as the rules take it ----------------
  function lies() {
    const items = GBAU.state.items
      .filter(it => GBPROJ.standOf(it) !== 'idee')
      .map(it => {
        const y = GBPROJ.jahrOf(it, U.h0);
        return {
          id: it.id,
          typ: it.typ,
          o: safe(() => GBAU.built(it).o, it.o) || it.o,
          ab: abIn(y),
          alt: y < U.h0 ? U.h0 - y : 0,
        };
      });
    const P = [];
    U.ix = [];
    const L = (GPLAN.ready && GPLAN.state && GPLAN.state.items) || [];
    L.forEach((it, i) => {
      const p = GPLAN.data.db.byId.get(it.id);
      if (!p) return;
      U.ix[i] = P.length;
      const fest = it.st === 'gepflanzt';
      P.push({
        p,
        x: it.x,
        y: it.y,
        seed: M.seedOf(it),
        ab: fest ? 0 : abIn(it.jahr),
        alt: fest ? Math.max(0, (U.g0 - it.pd) / 365) : 0,
        i,
      });
    });
    U.pl = J.plan(items, P, { heute: U.h0 });
    U.paare = J.eng(U.pl.P);
    KR.clear();
  }
  const KR = new Map(); // how plants thrive, by item, for the quarter shown
  const kraftVon = i => {
    const k = U.ix[i];
    if (k === undefined || !U.paare.length) return 1;
    const q = Math.round(U.t * 4),
      key = k + ':' + q;
    if (!KR.has(key)) KR.set(key, J.kraft(U.pl.P, k, q / 4, U.paare));
    return KR.get(key) * (U.stufe === 'wenig' ? 1 - 0.15 * clamp(U.t / 4, 0, 1) : 1);
  };
  // the age the planner's plant shows: annuals start anew every spring
  function alterVon(it, p) {
    const i = GPLAN.state.items.indexOf(it),
      e = U.pl && U.pl.P[U.ix[i]];
    if (!e) return 0;
    const a = J.alter(e, U.t);
    if (a === null) return null;
    if (p && p.form === 'einjaehrig') return clamp((wann(U.t).monatF - 4.2) / 3.5, 0, 1);
    return a;
  }
  // ---------------- the pictures of the wild and of the meadow: one small picture of its own, from the vegetation template's (own drawings) ----------------
  const ZELLEN = [
    ...Object.keys(BWARTEN.blumen).filter(k =>
      [
        'klatschmohn',
        'kornblume',
        'kamille',
        'margerite',
        'wiesenpippau',
        'hahnenfuss',
        'rotklee',
        'flockenblume',
        'glockenblume',
        'storchschnabel',
        'labkraut',
        'schafgarbe',
        'wilde_moehre',
      ].includes(k)
    ),
    'brennnessel',
    'distel',
    'gras1',
    'gras2',
    'gras3',
    'brombeere',
  ];
  const GRAS = { gras1: [0, 7], gras2: [4, 7], gras3: [5, 7] };
  const SP = 5,
    ZPX = 128;
  let MAT = null,
    WILDMAT = null,
    BILD = null;
  function brombeere(c, n) {
    // three arching canes with leaves in threes, a few berries
    c.lineCap = 'round';
    for (let r = 0; r < 6; r++) {
      const s = r % 2 ? 1 : -1,
        w = n * (0.14 + 0.3 * h01(r, 3)),
        hoch = n * (0.5 + 0.42 * h01(r, 4)),
        P0 = [n / 2 + s * 3, n - 2],
        P1 = [n / 2 + s * w * 0.5, n - hoch * 1.25],
        P2 = [n / 2 + s * w, n - hoch * 0.45];
      c.strokeStyle = r % 2 ? '#6d4a3c' : '#5c5a34';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(...P0);
      c.quadraticCurveTo(...P1, ...P2);
      c.stroke();
      for (let i = 2; i < 13; i++) {
        const u = i / 12.5,
          x = (1 - u) * (1 - u) * P0[0] + 2 * u * (1 - u) * P1[0] + u * u * P2[0],
          y = (1 - u) * (1 - u) * P0[1] + 2 * u * (1 - u) * P1[1] + u * u * P2[1];
        for (let b = 0; b < 3; b++) {
          const a = -Math.PI / 2 + (b - 1) * 1.05 + (h01(r * 20 + i, b) - 0.5) * 0.7 + (i % 2 ? 0.7 : -0.7),
            l = n * (0.058 + 0.026 * h01(i, r));
          c.save();
          c.translate(x, y);
          c.rotate(a);
          c.fillStyle = ['#3f5522', '#4d6529', '#637a35'][(i + b) % 3];
          c.beginPath();
          c.ellipse(l * 0.75, 0, l * 0.8, l * 0.44, 0, 0, 6.3);
          c.fill();
          c.restore();
        }
        if (i % 4 === 1) {
          c.fillStyle = i % 8 === 1 ? '#2a1a2e' : '#7a2430';
          c.beginPath();
          c.arc(x + 3, y + 4, 2.7, 0, 6.3);
          c.fill();
        }
      }
    }
  }
  function bild() {
    if (BILD) return BILD;
    const zeilen = Math.ceil(ZELLEN.length / SP),
      cv = document.createElement('canvas');
    cv.width = SP * ZPX;
    cv.height = zeilen * ZPX;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const cTmp = document.createElement('canvas');
    cTmp.width = cTmp.height = ZPX;
    BILD = { tex, zeilen, bereit: false };
    TXL.load(BASE + BWARTEN.atlas.bild, t => {
      const im = t.image,
        c = cv.getContext('2d'),
        q = cTmp.getContext('2d'),
        z = im.width / 8;
      ZELLEN.forEach((k, i) => {
        const x = (i % SP) * ZPX,
          y = Math.floor(i / SP) * ZPX;
        if (k === 'brombeere') {
          c.save();
          c.translate(x, y);
          brombeere(c, ZPX);
          c.restore();
          return;
        }
        const b = BWARTEN.blumen[k] && BWARTEN.blumen[k].bilder,
          zl = GRAS[k] || (b && (b.bluete || b.blatt).zelle);
        if (!zl) return;
        q.globalCompositeOperation = 'source-over';
        q.clearRect(0, 0, ZPX, ZPX);
        q.drawImage(im, zl[0] * z, zl[1] * z, z, z, 0, 0, ZPX, ZPX);
        if (GRAS[k]) {
          // grass heads are drawn pale: the green of a meadow in June
          q.globalCompositeOperation = 'multiply';
          q.fillStyle = k === 'gras2' ? '#8f9a52' : '#a5a462';
          q.fillRect(0, 0, ZPX, ZPX);
          q.globalCompositeOperation = 'destination-in';
          q.drawImage(im, zl[0] * z, zl[1] * z, z, z, 0, 0, ZPX, ZPX);
        }
        c.drawImage(cTmp, x, y);
      });
      tex.needsUpdate = true;
      BILD.bereit = true;
      markDirty();
    });
    return BILD;
  }
  const material = () => {
    if (MAT) return MAT;
    const mk = name => {
      const m = patchSV(
        new THREE.MeshStandardMaterial({
          map: bild().tex,
          alphaTest: 0.45,
          roughness: 0.82,
          metalness: 0,
          envMapIntensity: 0.6,
        })
      );
      m.name = name;
      return m;
    };
    MAT = mk('jahre-wiese');
    WILDMAT = mk('jahre-wild');
    return MAT;
  };
  // crossed cards at site points: L [{ x, y, h, b (width/height), art, k }] → one geometry (both sides, the light from above)
  function karten(L) {
    const n = L.length,
      pos = new Float32Array(n * 24),
      nor = new Float32Array(n * 24),
      uv = new Float32Array(n * 16),
      ix = new Uint32Array(n * 24),
      zeilen = bild().zeilen;
    L.forEach((e, i) => {
      const z = KERN.ground(e.x, e.y) - 0.02,
        c = ZELLEN.indexOf(e.art),
        u0 = (c % SP) / SP + 0.002,
        u1 = ((c % SP) + 1) / SP - 0.002,
        v1 = 1 - Math.floor(c / SP) / zeilen - 0.002,
        v0 = 1 - (Math.floor(c / SP) + 1) / zeilen + 0.002,
        a0 = h01(e.k, 5) * Math.PI;
      for (let q = 0; q < 2; q++) {
        const a = a0 + (q * Math.PI) / 2,
          dx = (Math.cos(a) * e.h * e.b) / 2,
          dy = (Math.sin(a) * e.h * e.b) / 2,
          o = i * 8 + q * 4;
        [
          [-1, 0, u0, v0],
          [1, 0, u1, v0],
          [1, 1, u1, v1],
          [-1, 1, u0, v1],
        ].forEach(([s, t, u, v], j) => {
          pos.set([e.x + dx * s, z + e.h * t, -(e.y + dy * s)], (o + j) * 3);
          nor.set([-Math.sin(a) * 0.25, 0.94, -Math.cos(a) * 0.25], (o + j) * 3);
          uv.set([u, v], (o + j) * 2);
        });
        ix.set([o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2], (i * 2 + q) * 12);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.computeBoundingSphere();
    return g;
  }
  const W3 = { wiese: null, wild: null, tau: [] };
  function netz(k, L, mat) {
    if (W3[k]) {
      W3[k].geometry.dispose();
      if (!L.length) {
        scene.remove(W3[k]);
        W3[k] = null;
      } else W3[k].geometry = karten(L);
    } else if (L.length) {
      const m = (W3[k] = new THREE.Mesh(karten(L), mat));
      m.name = 'natur-jahre:' + k;
      m.castShadow = false;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      scene.add(m);
    }
    U.stat.karten += L.length;
  }
  // the outline of a thing on the site
  function umriss(L) {
    const it = L.it,
      o = L.B.o,
      f = o.f && Array.isArray(o.f.p) ? o.f : null,
      F = L.B.foot;
    const P = f
      ? GBFORM.umriss(f, { q: 0.5 })
      : [
          [-F.hx, -F.hy],
          [F.hx, -F.hy],
          [F.hx, F.hy],
          [-F.hx, F.hy],
        ];
    return GBFORM.welt(it, P);
  }
  // may something wild stand here: not in a house, not on a path or another thing
  function frei(x, y, id) {
    const S = GPLAN.site ? GPLAN.site() : null;
    if (S) for (const b of S.buildings) if (GBFORM.drin(b.foot, x, y)) return false;
    for (const L of GB3D.LIVE.values()) {
      if (L.it.id === id) continue;
      const F = L.B.foot;
      if (Math.abs(L.it.x - x) > 12 || Math.abs(L.it.y - y) > 12 || !(F.hx > 0)) continue;
      const q = GBFORM.eigen(L.it, [[x, y]])[0];
      if (Math.abs(q[0]) < F.hx && Math.abs(q[1]) < F.hy) return false;
    }
    return true;
  }
  const art3 = L => U.pl.F.find(f => f.id === L.it.id) || null;
  // what comes up where nobody looks: sorted by the year each tuft appears
  function wildBauen() {
    const L = [];
    if (U.stufe === 'wenig')
      for (const Q of GB3D.LIVE.values()) {
        const f = art3(Q);
        if (!f || f.art === 'teich') continue;
        const P = umriss(Q),
          k0 = Q.it.id * 1000,
          um = GBFORM.laenge(P, true),
          nR = Math.min(170, Math.round(um * (f.art === 'rasen' ? 1.1 : f.art === 'kies' ? 1.6 : 3)));
        const kommt = r => {
          // the year in which the wild has reached the share r (the inverse of GPJAHRE.zustand)
          for (let a = 0.3; a <= J.JAHRE; a += 0.1) if (J.zustand('wenig', a, f.art).wild >= r) return a + f.ab;
          return 99;
        };
        const dazu = (x, y, art, h, b, r, k) => {
          const t = kommt(r);
          if (t < 90 && frei(x, y, Q.it.id)) L.push({ x, y, art, h, b, k, t });
        };
        // the edge
        const E = [...P, P[0]],
          cum = [0];
        for (let i = 1; i < E.length; i++)
          cum.push(cum[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
        for (let i = 0; i < nR; i++) {
          // in clumps, not in a row
          const s = (((((i + 0.9 * h01(i, k0 + 1)) / nR + 0.06 * Math.sin(i * 1.7 + k0)) % 1) + 1) % 1) * um;
          let j = 1;
          while (j < cum.length - 1 && cum[j] < s) j++;
          const u = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1),
            weit = (h01(i, k0 + 2) - 0.4) * 0.75,
            nx = -(E[j][1] - E[j - 1][1]),
            ny = E[j][0] - E[j - 1][0],
            nl = Math.hypot(nx, ny) || 1,
            x = E[j - 1][0] + (E[j][0] - E[j - 1][0]) * u + (nx / nl) * weit,
            y = E[j - 1][1] + (E[j][1] - E[j - 1][1]) * u + (ny / nl) * weit,
            w = h01(i, k0 + 3),
            hell = 0.75 + 0.5 * h01(i, k0 + 4);
          if (f.art === 'kies' || f.art === 'rasen')
            dazu(
              x,
              y,
              w < 0.7 ? 'gras2' : 'distel',
              (w < 0.7 ? 0.3 : 0.5) * hell,
              0.9,
              0.08 + 0.85 * h01(i, k0 + 6),
              k0 + i
            );
          else if (w < 0.42) dazu(x, y, 'brennnessel', 0.95 * hell, 0.62, 0.1 + 0.8 * h01(i, k0 + 6), k0 + i);
          else if (w < 0.62) dazu(x, y, 'brombeere', 0.85 * hell, 1.35, 0.3 + 0.6 * h01(i, k0 + 6), k0 + i);
          else dazu(x, y, w < 0.8 ? 'gras1' : 'gras2', 0.62 * hell, 0.8, 0.04 + 0.7 * h01(i, k0 + 6), k0 + i);
        }
        // inside: grass closes the bed, a thistle here and there; bramble canes walk into the meadow
        const dichte = { stauden: 5, gemuese: 6, wiese: 0.35, kies: 0.8, rasen: 0.5 }[f.art] || 0;
        if (dichte && !Q.B.cols.length) {
          const abst = 1 / Math.sqrt(dichte);
          GBFORM.streu(P, abst, k0 % 97, 0.1)
            .slice(0, 260)
            .forEach(([x, y, r], i) => {
              const w = h01(i, k0 + 8);
              if (f.art === 'wiese')
                dazu(x, y, w < 0.6 ? 'brombeere' : 'distel', 0.8, w < 0.6 ? 1.35 : 0.6, 0.25 + 0.7 * r, k0 + 500 + i);
              else
                dazu(
                  x,
                  y,
                  w < 0.06 ? 'distel' : w < 0.55 ? 'gras2' : 'gras1',
                  (w < 0.06 ? 0.85 : 0.5) * (0.7 + 0.6 * r),
                  w < 0.06 ? 0.55 : 0.85,
                  0.1 + 0.85 * h01(i, k0 + 9),
                  k0 + 500 + i
                );
            });
        }
      }
    L.sort((a, b) => a.t - b.t);
    L.length = Math.min(L.length, 1800);
    material();
    netz('wild', L, WILDMAT);
    W3.tau = L.map(q => q.t);
  }
  function wildZeigen() {
    if (!W3.wild) return;
    let lo = 0,
      hi = W3.tau.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (W3.tau[m] <= U.t) lo = m + 1;
      else hi = m;
    }
    W3.wild.visible = lo > 0;
    W3.wild.geometry.setDrawRange(0, lo * 24);
    // nettles and grass are dry and brown in winter, fresh in May
    const m = U.monat,
      c = m <= 3 || m === 12 ? [1.05, 0.72, 0.42] : m === 4 ? [1, 0.95, 0.62] : m >= 10 ? [1.1, 0.85, 0.5] : [1, 1, 1];
    WILDMAT.color.setRGB(c[0], c[1], c[2]);
  }
  // the flowers over the planned meadows: which kinds, how many in this year and month
  let wieseWas = '';
  function wieseBauen() {
    const w = wann(U.t),
      jahre = Math.round(Math.min(10, U.t) * 2) / 2,
      key = w.monat + ':' + jahre + ':' + U.stufe + ':' + U.neuN;
    if (key === wieseWas) return;
    wieseWas = key;
    const L = [];
    const doy = w.monat * 30.4 - 15;
    // mown at the end of June and in September (normal, with love)
    const gemaeht = U.stufe !== 'wenig' && (w.monat === 7 || w.monat === 10);
    if (w.monat >= 4 && w.monat <= 10)
      for (const Q of GB3D.LIVE.values()) {
        const f = art3(Q);
        if (!f || f.art !== 'wiese' || (d => d && (d.gruen || d.halme))(DING.get(Q.it.id))) continue;
        const a = J.alter(f, U.t);
        if (a === null) continue;
        const mix = J.wiese(a, U.stufe),
          sum = mix.reduce((s, q) => s + q.k, 0),
          P = umriss(Q);
        if (!Q.ggStreu || Q.ggStreu.n !== U.neuN)
          Q.ggStreu = { n: U.neuN, L: GBFORM.streu(P, 0.34, Q.it.id % 97, 0.12).slice(0, 900) };
        // 16 shares fill the meadow
        const voll = clamp(sum / 16, 0.1, 1);
        Q.ggStreu.L.forEach(([x, y, r], i) => {
          if (r > voll) return;
          let z = h01(i, 21) * sum,
            art = null;
          for (const q of mix)
            if ((z -= q.k) <= 0) {
              art = q.art;
              break;
            }
          const B = art && BWARTEN.blumen[art];
          if (!B || ZELLEN.indexOf(art) < 0) return;
          const s = (h01(i, 22) - 0.5) * 2 * (B.streuung_tage || 0) * 1.6;
          let blueht = B.jahr.some(([p, von, bis]) => p === 'bluete' && doy + s >= von - 6 && doy + s <= bis + 6);
          if (!blueht && B.nachbluete_bis && w.monat >= 8 && doy < B.nachbluete_bis) blueht = h01(i, 23) < 0.4;
          if (!blueht || (gemaeht && h01(i, 24) < 0.85)) return;
          const h = (B.hoehe_m[0] + (B.hoehe_m[1] - B.hoehe_m[0]) * h01(i, 25)) * (gemaeht ? 0.5 : 0.95);
          L.push({ x, y, art, h, b: 0.8, k: i });
        });
      }
    L.length = Math.min(L.length, 2000);
    netz('wiese', L, material());
  }
  // ---------------- beds, climbers and hedges: the meshes of the planned things (gbau/gb_3d.js LIVE) ----------------
  const DING = new Map(); // id → { L, pfl, geo0, laub, kern, bilder: Map(key → geometry) }
  function nehmen() {
    abgeben();
    const PM = GBKARTEN.material(),
      LM = GBKARTEN.laubMaterial(),
      KM = GBKARTEN.kernMaterial();
    for (const L of GB3D.LIVE.values()) {
      const D = {
        L,
        pfl: null,
        laub: null,
        kern: null,
        gruen: null,
        linie: [],
        bilder: new Map(),
        was: '',
        gbilder: new Map(),
        gwas: '',
        halme: null, // v26-haerte: the wide part of a large meadow, on painted cards
        hbilder: new Map(),
        hwas: '',
      };
      for (const c of L.group.children) {
        if (!c.isMesh) continue;
        if (c.material === PM && !c.renderOrder)
          D.pfl = c; // (not those of a dug pond: natur-stauden)
        else if (c.material.name === 'gruen') D.gruen = c;
        else if (c.material.name === 'wiese') D.halme = c;
        else if (/^linie:(laub|kern)/.test(c.material.name)) D.linie.push({ m: c, geo0: c.geometry, z: null });
        else if (c.material === LM) D.laub = c;
        else if (c.material === KM) D.kern = c;
      }
      const f = art3(L);
      D.f = f;
      D.teile = L.B.parts.filter(p => p.t === 'pflanze');
      D.frei = GBKARTEN.teile(L.B.parts).filter(p => p.t === 'stauden' && p.m === 'pflanze'); // natur-stauden: the plants of a free bed stand on cards like the others
      if (!D.pfl && (D.teile.length || D.frei.length)) {
        // nothing in the bed on the day it was built (a vegetable bed in winter): a mesh of our own
        D.pfl = new THREE.Mesh(new THREE.BufferGeometry(), PM);
        D.pfl.receiveShadow = true;
        GBSTAUDE.netz(D.pfl); // natur-stauden
        D.pfl.userData.gbau = L.it.id;
        D.eigen = true;
        L.group.add(D.pfl);
        D.pfl.updateMatrixWorld(true);
      }
      // (teile: natur-stauden – the kinds with a model of their own stand in D.frei)
      const gt = GBKARTEN.teile(L.B.parts).filter(p => (p.t === 'gruen' || p.t === 'bausatz') && p.m === 'gruen');
      // natur-ernte: a kitchen garden in winter has nothing above the ground – a mesh of our own, as for the cards
      if (!D.gruen && window.GBGRUEN3D && gt.length) {
        D.gruen = new THREE.Mesh(new THREE.BufferGeometry(), GBGRUEN3D.material());
        D.gruen.castShadow = D.gruen.receiveShadow = true;
        D.gruen.visible = false;
        D.gruen.userData.gbau = L.it.id;
        D.geigen = true;
        L.group.add(D.gruen);
        D.gruen.updateMatrixWorld(true);
      }
      D.gteile = D.gruen ? gt : [];
      D.hteil = D.halme && L.B.parts.find(p => p.t === 'halme' && p.m === 'wiese');
      if (!D.hteil || !f) D.halme = null;
      if (!D.pfl && !D.gruen && !D.halme && !((D.laub || D.linie.length) && f)) continue;
      D.ggeo0 = D.gruen && D.gruen.geometry;
      D.hgeo0 = D.halme && D.halme.geometry;
      for (const q of D.linie) {
        q.z = bodenVon(L, q.m);
        q.m.geometry = q.geo0.clone();
      }
      D.geo0 = D.pfl && D.pfl.geometry;
      if (D.laub) {
        D.lgeo0 = D.laub.geometry;
        D.laub.geometry = mische(D.lgeo0);
        D.kgeo0 = D.kern && D.kern.geometry;
        // height above the ground, vertex by vertex (free forms and slopes), and the same for the core
        D.lz = bodenVon(L, D.laub);
        let z0 = 1e9,
          z1 = -1e9;
        for (let i = 2; i < D.lz.p.length; i += 3) {
          z0 = Math.min(z0, D.lz.p[i]);
          z1 = Math.max(z1, D.lz.p[i]);
        }
        D.mz = (z0 + z1) / 2; // the row the plants stand in
        if (D.kern) {
          D.kz = bodenVon(L, D.kern);
          D.kern.geometry = D.kgeo0.clone();
        }
      }
      DING.set(L.it.id, D);
      if (window.GBBUENDEL) window.GBBUENDEL.zieht(L.it.id);
    }
    U.stat.beete = DING.size;
  }
  function abgeben() {
    for (const D of DING.values()) {
      if (D.eigen) {
        D.L.group.remove(D.pfl);
        D.geo0.dispose();
      } else if (D.pfl) {
        D.pfl.geometry = D.geo0;
        D.pfl.visible = true;
      }
      if (D.geigen) D.gruen.removeFromParent(); // natur-ernte
      if (D.gruen) {
        D.gruen.geometry = D.ggeo0;
        D.gruen.visible = true;
      }
      if (D.halme) {
        D.halme.geometry = D.hgeo0;
        D.halme.visible = true;
      }
      for (const g of [...D.bilder.values(), ...D.gbilder.values(), ...D.hbilder.values()]) g.dispose();
      for (const q of D.linie) {
        q.m.geometry.dispose();
        q.m.geometry = q.geo0;
      }
      if (D.laub) {
        D.laub.geometry.dispose();
        D.laub.geometry = D.lgeo0;
      }
      if (D.kern) {
        if (D.kern.geometry !== D.kgeo0) D.kern.geometry.dispose();
        D.kern.geometry = D.kgeo0;
        D.kern.visible = true;
      }
      if (window.GBBUENDEL) window.GBBUENDEL.steht(D.L.it.id);
    }
    DING.clear();
  }
  // the ground under every vertex of a mesh of a draped thing, in the thing's frame
  function bodenVon(L, m) {
    const p = m.geometry.attributes.position,
      out = new Float32Array(p.count),
      v = new THREE.Vector3();
    m.updateWorldMatrix(true, false);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      out[i] = KERN.ground(v.x, -v.z) - L.gz;
    }
    return { b: out, p: Float32Array.from(p.array) };
  }
  // the leaf sprays (12 vertices each) in a shuffled order: the first share of them thins the hedge evenly
  function mische(g) {
    const n = Math.floor(g.attributes.position.count / 12),
      O = Array.from({ length: n }, (_, i) => i).sort((a, b) => h01(a, 31) - h01(b, 31)),
      out = new THREE.BufferGeometry();
    for (const [k, A] of Object.entries(g.attributes)) {
      const w = A.itemSize * 12,
        q = new Float32Array(n * w);
      O.forEach((o, i) => q.set(A.array.subarray(o * w, (o + 1) * w), i * w));
      out.setAttribute(k, new THREE.BufferAttribute(q, A.itemSize));
    }
    if (g.boundingSphere) out.boundingSphere = g.boundingSphere.clone();
    return out;
  }
  // free beds and meadows (gbau/gb_gruen_3d.js builds every plant from triangles): the same list at the size of the year. While the years run every
  // second month and half as fine; at most a dozen pictures of a bed are kept
  const WNAME = {
    klatschmohn: 'w_mohn',
    kornblume: 'w_kornblume',
    margerite: 'w_margerite',
    hahnenfuss: 'w_hahnenfuss',
    rotklee: 'w_rotklee',
    glockenblume: 'w_glockenblume',
    schafgarbe: 'w_schafgarbe',
    wilde_moehre: 'w_moehre',
  };
  function gruenBild(D, w) {
    const f = D.f,
      art = f ? f.art : 'stauden',
      a = f ? J.alter(f, U.t) : U.t;
    if (a === null) return null;
    const Z = J.zustand(U.stufe, a, art),
      s = Math.round(J.wuchs(art, a, 1).h * 8) / 8,
      weg = Math.round(Z.gras * 6) / 6,
      m = U.spiel ? Math.min(11, w.monat | 1) : w.monat,
      jahre = art === 'wiese' ? Math.min(5, Math.round(a)) : 0,
      key = [m, s, weg, jahre, U.spiel ? 'f' : ''].join(':');
    if (D.gwas === key) return undefined;
    D.gwas = key;
    const alt = D.gbilder.get(key);
    if (alt) {
      D.gbilder.delete(key);
      D.gbilder.set(key, alt);
      return alt;
    }
    const mix = art === 'wiese' ? mischung(jahre) : null;
    const p = D.gteile[0],
      G3 = window.GBGRUEN3D;
    if (!p || !G3) return undefined;
    const liste = [];
    D.gteile.forEach(q =>
      q.liste.forEach((e, i) => {
        const blume = mix && WERTE.has(e.art);
        if (!blume && art !== 'wiese' && weg && h01(e.k || i, 41) < weg * 0.75) return;
        const id = blume ? blumeVon(mix, e, i) : e.art;
        if (!id) return;
        liste.push(Object.assign({}, e, { art: id, h: (e.h || 1) * s }));
      })
    );
    const g = G3.geo(Object.assign({}, p, { liste, tag: m * 30.4 - 15, fein: (p.fein || 1) * (U.spiel ? 0.5 : 1) }));
    if (D.L.own)
      legeAuf(
        D.L,
        g,
        G3.boden((x, y) => KERN.ground(x, y))
      );
    g.computeBoundingSphere();
    D.gbilder.set(key, g);
    U.stat.bilder++;
    if (D.gbilder.size > 12) {
      const [k0, g0] = D.gbilder.entries().next().value;
      D.gbilder.delete(k0);
      if (D.gruen.geometry !== g0) g0.dispose();
    }
    return g;
  }
  const WERTE = new Set(Object.values(WNAME));
  // the flowers of a meadow in a year of its life, and which of them stands in the place of a flower of the list – null: what the grasses take stays empty
  function mischung(jahre) {
    const mix = J.wiese(jahre, U.stufe).filter(q => WNAME[q.art]);
    mix.sum = mix.reduce((v, q) => v + q.k, 0);
    return mix;
  }
  function blumeVon(mix, e, i) {
    let z = h01(e.k || i, 43) * (U.stufe === 'wenig' ? Math.max(10, mix.sum) : mix.sum);
    for (const b of mix) if ((z -= b.k) <= 0) return WNAME[b.art];
    return null;
  }
  // v26-haerte: the wide part of a large meadow (gbau/gb_wiesenbild.js: painted cards, a tenth of the triangles) lives through the years like the plants at its
  // edge – it had stayed as it is today. Every plant is lifted by the ground under its foot. While the years run every second one, at most six pictures are kept
  function halmeBild(D, w) {
    const a = J.alter(D.f, U.t);
    if (a === null) return null;
    const p = D.hteil,
      L = D.L,
      s = Math.round(J.wuchs('wiese', a, 1).h * 8) / 8,
      m = U.spiel ? Math.min(11, w.monat | 1) : w.monat,
      jahre = Math.min(5, Math.round(a)),
      key = [m, s, jahre, U.stufe, U.spiel ? 'f' : ''].join(':');
    if (D.hwas === key) return undefined;
    D.hwas = key;
    const alt = D.hbilder.get(key);
    if (alt) {
      D.hbilder.delete(key);
      D.hbilder.set(key, alt);
      return alt;
    }
    const mix = mischung(jahre),
      da = (e, i) => !U.spiel || i % 2 === 0,
      liste = [];
    p.liste.forEach((e, i) => {
      const art = WERTE.has(e.art) ? blumeVon(mix, e, i) : e.art;
      if (art && da(e, i)) liste.push(Object.assign({}, e, { art, h: (e.h || 1) * s }));
    });
    const halme = (p.halme || []).filter(da).map(e => Object.assign({}, e, { h: (e.h || 1) * s })),
      g = GBWIESE3D.geo(Object.assign({}, p, { liste, halme, tag: m * 30.4 - 15 }));
    if (L.own)
      GBWIESE3D.lege(L, { g, base: g.attributes.position.array.slice() }, (x, y) => {
        const [sx, sy] = GB3D.toSite(L.r, x, y);
        return KERN.ground(sx, sy) - L.gz;
      });
    g.computeBoundingSphere();
    D.hbilder.set(key, g);
    U.stat.bilder++;
    if (D.hbilder.size > 6) {
      const [k0, g0] = D.hbilder.entries().next().value;
      D.hbilder.delete(k0);
      if (D.halme.geometry !== g0) g0.dispose();
    }
    return g;
  }
  // what is built flat laid on the ground of its thing
  function legeAuf(L, g, boden) {
    const p = g.attributes.position,
      r = L.r;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i),
        ly = -p.getZ(i);
      p.setY(i, p.getY(i) + boden(r.cx + lx * r.c - ly * r.s, r.cy + lx * r.s + ly * r.c) - L.gz);
    }
  }
  function beetBild(D, w) {
    const f = D.f,
      art = f ? f.art : 'stauden',
      a = f ? J.alter(f, U.t) : U.t;
    if (a === null) return null;
    const wu = J.wuchs(art, a, 1),
      Z = J.zustand(U.stufe, a, art),
      s = Math.round(wu.h * 8) / 8,
      weg = Math.round(Z.gras * 6) / 6,
      key = w.monat + ':' + s + ':' + weg + (Z.bluete > 1.1 ? '+' : '');
    if (D.was === key) return undefined;
    D.was = key;
    let g = D.bilder.get(key);
    if (g && GBSTAUDE.gilt(g, w.monat * 30.4 - 15)) return g; // (gilt: natur-stauden)
    const L = [],
      doy = w.monat * 30.4 - 15,
      hoch = Math.max(0.3, ...D.teile.map(p => p.c[2]));
    for (const p of D.teile) {
      if (weg && h01(p.k, 41) < weg * 0.75) continue;
      if (art === 'ranke' && p.c[2] > hoch * s * 1.02) continue;
      const q = GBKARTEN.karte(
        Object.assign({}, p, { h: (p.h || 1) * (art === 'ranke' ? 0.6 + 0.4 * s : s) * (Z.bluete > 1.1 ? 1.06 : 1) }),
        doy
      );
      if (q) L.push(q);
      // grown together: from the third summer on every perennial has spread, a second tuft beside it closes the gap
      if (art === 'stauden' && wu.dicht > 0.8 && !weg) {
        const w0 = h01(p.k, 44) * 6.283,
          c = [p.c[0] * 0.97 + Math.cos(w0) * 0.2, p.c[1] * 0.9 + Math.sin(w0) * 0.17, p.c[2]],
          q2 = GBKARTEN.karte(Object.assign({}, p, { c, k: p.k + 7, h: (p.h || 1) * s * 0.86 }), doy);
        if (q2) L.push(q2);
      }
    }
    // natur-stauden: a free bed
    for (const p of D.frei) {
      const liste = p.liste
        .filter(e => !weg || h01(e.k, 41) >= weg * 0.75)
        .map(e => Object.assign({}, e, { h: (e.h || 1) * s }));
      if (liste.length) L.push(GBKARTEN.beet({ liste }, doy));
    }
    g = zusammen(L);
    if (D.L.own) legeAuf(D.L, g, (x, y) => KERN.ground(x, y)); // a free bed lies on uneven ground
    g.computeBoundingSphere();
    D.bilder.set(key, g);
    U.stat.bilder++;
    return g;
  }
  function zusammen(L) {
    // natur-stauden: plants with a model carry more than places (which kind, its colour)
    if (L.length && L[0].userData.stauden) {
      const f = GBSTAUDE.fuege(L);
      for (const q of L) if (q !== f) q.dispose();
      return f;
    }
    const g = new THREE.BufferGeometry(),
      n = L.reduce((s, q) => s + q.attributes.position.count, 0);
    for (const [k, w] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ]) {
      const A = new Float32Array(n * w);
      let o = 0;
      for (const q of L) {
        A.set(q.attributes[k].array, o);
        o += q.attributes[k].array.length;
      }
      g.setAttribute(k, new THREE.BufferAttribute(A, w));
    }
    for (const q of L) q.dispose();
    return g;
  }
  function beete(w) {
    for (const D of DING.values()) {
      if (D.gruen) {
        const g = gruenBild(D, w);
        if (g !== undefined) {
          D.gruen.visible = !!g && g.attributes.position.count > 0;
          if (D.gruen.visible) D.gruen.geometry = g;
        }
      }
      if (D.halme) {
        const g = halmeBild(D, w);
        if (g !== undefined) {
          D.halme.visible = !!g && g.attributes.position.count > 0;
          if (D.halme.visible) D.halme.geometry = g;
        }
      }
      if (D.pfl) {
        const g = beetBild(D, w);
        if (g === undefined) continue;
        D.pfl.visible = !!g && g.attributes.position.count > 0;
        if (D.pfl.visible) D.pfl.geometry = g;
      }
    }
  }
  // a hedge along a curve (gbau/gb_linie.js): its nets grow in height, vertex by vertex
  function linien(D) {
    const a = J.alter(D.f, U.t),
      h = J.wuchs('hecke', a, Math.max(0.4, D.f.hoch)).h * (1 + 0.3 * J.zustand(U.stufe, a, 'hecke').wild),
      q = Math.round(Math.max(0.12, h) * 24);
    if (q === D.hq) return;
    D.hq = q;
    for (const e of D.linie) {
      const p = e.m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, e.z.b[i] + (e.z.p[i * 3 + 1] - e.z.b[i]) * (q / 24));
      p.needsUpdate = true;
    }
  }
  // a hedge of an age: young it is a row of single plants, low, each with its few twigs; they grow into one another and up to the height it is cut at.
  // The vertices are written anew only when it has grown a step (about 7 cm), not every frame
  function hecken() {
    for (const D of DING.values()) {
      if (D.f && D.linie.length) linien(D);
      if (!D.laub || !D.f) continue;
      const a = J.alter(D.f, U.t),
        W = J.wuchs('hecke', a, D.f.hoch),
        wild = J.zustand(U.stufe, a, 'hecke').wild,
        h = Math.max(0.12, W.h * (1 + 0.3 * wild)),
        d = W.dicht,
        n = D.laub.geometry.attributes.position.count / 12;
      D.laub.geometry.setDrawRange(0, Math.round(n * clamp(0.3 + 0.7 * d, 0, 1)) * 12);
      if (D.kern) D.kern.visible = d > 0.6;
      const q = Math.round(h * 24) + ':' + Math.round(d * 16);
      if (q === D.hq) continue;
      D.hq = q;
      const frei = !!D.L.B.o.f,
        P = D.laub.geometry.attributes.position,
        A = P.array,
        A0 = D.lz.p,
        B = D.lz.b;
      for (let c = 0; c < n; c++) {
        const i0 = c * 36;
        let mx = 0,
          my = 0,
          mz = 0;
        for (let k = 0; k < 36; k += 3) {
          mx += A0[i0 + k] / 12;
          my += (A0[i0 + k + 1] - B[c * 12]) / 12;
          mz += A0[i0 + k + 2] / 12;
        }
        // the twig's height on its plant: anywhere at first, at the cut later
        const r = 0.3 + 0.7 * h01(c, 33),
          y = my * h * (r + (1 - r) * d),
          x = frei ? mx : mx + (Math.round(mx / 0.33) * 0.33 - mx) * 0.75 * (1 - d),
          z = frei ? mz : D.mz + (mz - D.mz) * (0.3 + 0.7 * d),
          s = 0.62 + 0.38 * d;
        for (let k = 0; k < 36; k += 3) {
          A[i0 + k] = x + (A0[i0 + k] - mx) * s;
          A[i0 + k + 1] = B[c * 12] + Math.max(0.02, y) + (A0[i0 + k + 1] - B[c * 12] - my) * s;
          A[i0 + k + 2] = z + (A0[i0 + k + 2] - mz) * s;
        }
      }
      P.needsUpdate = true;
      if (D.kern) {
        const p = D.kern.geometry.attributes.position,
          Z = D.kz;
        for (let i = 0; i < p.count; i++) {
          p.setY(i, Z.b[i] + (Z.p[i * 3 + 1] - Z.b[i]) * h);
          if (!frei) p.setZ(i, D.mz + (Z.p[i * 3 + 2] - D.mz) * (0.4 + 0.6 * d));
        }
        p.needsUpdate = true;
      }
    }
  }
  let strWas = '';
  function straeucher(ganz) {
    const X = window.SITE_STRAEUCHER;
    if (!X || !X.A.length) return;
    let key = '';
    const A = [];
    for (const L of GB3D.LIVE.values()) {
      const S = L.B.foot.straeucher;
      if (!S || !L.group.visible) continue;
      const f = art3(L),
        W = ganz || !f ? { h: 1, dicht: 1 } : J.wuchs('wildhecke', J.alter(f, U.t), Math.max(1.5, f.hoch)),
        k = Math.round(W.h * 12) / 12;
      key += L.it.id + ':' + k + ';';
      if (!k) continue;
      for (const q of S) {
        const [x, y] = GBFORM.welt(L.it, [[q.x, q.y]])[0];
        A.push(x, y, q.sp, q.h * k, q.w * (0.35 + 0.65 * k), q.rot);
      }
    }
    if (key === strWas && !ganz) return;
    strWas = key;
    if (A.length !== X.A.length && !ganz) return; // things of later years: gb_3d.js has taken them out
    X.A = A;
    X.v++;
  }
  // the plan says where it has become too close by the year shown
  const HOOK = {
    draw(pr) {
      if (!U.an || P.mode !== 'top') return '';
      let h = '';
      for (const q of U.paare) {
        if (q.t > U.t + 0.01) continue;
        const a = U.pl.P[q.i],
          b = U.pl.P[q.j],
          A = pr(a.x, a.y, 0.06),
          B = pr(b.x, b.y, 0.06);
        h += `<line class="gj-eng" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}"/><text class="gj-engt" x="${((A[0] + B[0]) / 2).toFixed(1)}" y="${((A[1] + B[1]) / 2 - 6).toFixed(1)}">zu eng</text>`;
      }
      return h;
    },
  };
  // ---------------- a time shown ----------------
  const ZR = { alter: alterVon, kraft: kraftVon, bluete: 1, monat: 6, monatF: 6, flott: true };
  function zeige3d() {
    const t0 = performance.now(),
      w = wann(U.t),
      neuMonat = w.monat !== U.monat || w.jahr !== U.jahr;
    U.monat = w.monat;
    if (w.jahr !== U.jahr) {
      U.jahr = w.jahr;
      if ((window.GGPROJEKTE && GBAU.state.items.some(it => it.o && (it.o.jahr || it.o.stand))) || J.JAHRE)
        safe(() => window.GGPROJEKTE.still(w.jahr));
    }
    if (neuMonat) {
      // the game's day: sun, trees, village, lawn follow by themselves
      DN.e0 = U.e1 + Math.round(((w.monat - 0.5) / 12) * 365) - Math.floor(CLOCK.t / 1440);
      safe(() => CLOCK.ui());
      GBKARTEN.jahreszeit(w.monat * 30.4 - 15);
      safe(() => beete(w));
      safe(wieseBauen);
      safe(straeucher);
    }
    safe(hecken);
    safe(wildZeigen);
    safe(() => HEUTE.zeige(U.t, U.stufe));
    ZR.monat = w.monat;
    ZR.monatF = w.monatF;
    ZR.bluete = J.zustand(U.stufe, U.t, 'pflanze').bluete;
    if (GPLAN.ready && GPLAN.state.items.length) safe(() => GPLAN.zeitreise(ZR));
    if (P.mode === 'top' && SITEPLAN.S.on && (neuMonat || !U.spiel)) safe(() => SITEPLAN.drawOverlay()); // the crowns in the plan
    markDirty(neuMonat || !U.spiel);
    if (neuMonat || !U.spiel) zeile();
    const ms = performance.now() - t0;
    U.stat.ms = +ms.toFixed(1);
    U.stat.msMax = Math.max(U.stat.msMax, U.stat.ms);
  }
  // the plan changed (or the care): everything that belongs to it anew
  function neuerPlan() {
    if (!U.an) return;
    U.neuN = (U.neuN || 0) + 1;
    lies();
    nehmen();
    safe(wildBauen);
    U.monat = 0;
    strWas = '';
    wieseWas = '';
    zeige3d();
  }
  // ---------------- on and off ----------------
  function zeigeAn(v) {
    v = v === undefined ? !U.an : !!v;
    if (v === U.an) return v;
    if (!v) return ende();
    if (!GBAU.on) return false;
    safe(() => window.GGSONNE && window.GGSONNE.heute());
    U.an = true;
    U.alt = { e0: DN.e0, t: CLOCK.t };
    const tag = DN.e0 + Math.floor(CLOCK.t / 1440);
    U.h0 = new Date(tag * 864e5).getUTCFullYear();
    U.e1 = Date.UTC(U.h0, 0, 1) / 864e5;
    U.f0 = clamp((tag - U.e1) / 365, 0, 0.999);
    U.g0 = GPLAN.gday ? GPLAN.gday() : tag;
    U.t = 0;
    U.jahr = 0;
    U.stat.msMax = 0;
    // daylight: ten years at night are not worth seeing
    const h = (CLOCK.t % 1440) / 60;
    if (h < 9.5 || h > 16) CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + (h < 9.5 ? 10 : 15) * 60;
    GBKARTEN.halte(GBKARTEN.doy());
    safe(() => HEUTE.nimm());
    bar().hidden = false;
    document.body.dataset.ggJahre = '1';
    if (!SITEPLAN.hooks.includes(HOOK)) SITEPLAN.hooks.push(HOOK);
    neuerPlan();
    if (!GPLAN.ready && GPLAN.loadData) GPLAN.loadData().then(() => U.an && neuerPlan());
    render();
    const g = G();
    if (g) g.neu();
    return true;
  }
  function ende() {
    if (!U.an) return false;
    U.spiel = false;
    U.an = false;
    clearTimeout(U.neuT);
    abgeben();
    safe(() => straeucher(true));
    safe(() => HEUTE.gib());
    netz('wild', [], null);
    netz('wiese', [], null);
    safe(() => window.GGSONNE && window.GGSONNE.heute());
    if (U.alt) {
      DN.e0 = U.alt.e0;
      CLOCK.t = U.alt.t;
      safe(() => CLOCK.ui());
      U.alt = null;
    }
    GBKARTEN.halte(null);
    GBKARTEN.jahreszeit(GBKARTEN.doy());
    safe(() => window.GGPROJEKTE && window.GGPROJEKTE.still(null));
    GP3D.vorratWeg();
    safe(() => GPLAN.zeitreise(null));
    if (U.el) U.el.hidden = true;
    document.body.dataset.ggJahre = '';
    if (SITEPLAN.hooks.includes(HOOK)) SITEPLAN.hooks.splice(SITEPLAN.hooks.indexOf(HOOK), 1);
    if (P.mode === 'top' && SITEPLAN.S.on) safe(() => SITEPLAN.drawOverlay());
    markDirty(true);
    const g = G();
    if (g) {
      if (g.fenster === 'jahre') g.zeigeFenster('listen');
      g.neu();
    }
    return false;
  }
  function zeit(t) {
    if (!U.an && !zeigeAn(true)) return false;
    U.t = clamp(+t || 0, 0, J.JAHRE);
    zeige3d();
    if (U.el) U.el.querySelector('input').value = U.t;
    if (!U.spiel) seiteNeu();
    return U.t;
  }
  function spiele(v) {
    v = v === undefined ? !U.spiel : !!v;
    if (v && !U.an && !zeigeAn(true)) return false;
    if (v && U.t >= J.JAHRE - 0.01) U.t = 0;
    U.spiel = v;
    U.dreh = v && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    render();
    if (!v) {
      zeige3d();
      seiteNeu();
    }
    return v;
  }
  function stufe(s) {
    if (!J.STUFEN[s]) return U.stufe;
    U.stufe = s;
    SAVE.set(KEY, { stufe: s });
    if (U.an) neuerPlan();
    render();
    seiteNeu();
    return s;
  }
  // the next such day from the time shown (the season's menu)
  function tag(m, d) {
    const f = (m - 1 + d / 31) / 12,
      c = cal(U.t);
    let j = Math.floor(c) + (f > c - Math.floor(c) + 0.02 ? 0 : 1);
    if (j + f - U.f0 > J.JAHRE) j--;
    U.spiel = false;
    zeit(j + f - U.f0);
    render();
    return true;
  }
  // a bed built anew behind our back (gbau/gb_3d.js: another week – somebody chose „Sommer“ just before –, its pictures have come): taken up again
  const frisch = () => {
    for (const [id, D] of DING) if (GB3D.LIVE.get(id) !== D.L) return false;
    return true;
  };
  KERN.tick(dt => {
    if (!U.an) return;
    if (!frisch()) safe(neuerPlan);
    if (!U.spiel) return;
    U.t = Math.min(J.JAHRE, U.t + (Math.min(dt, 0.12) * J.JAHRE) / DAUER);
    if (U.el) U.el.querySelector('input').value = U.t;
    // from above the view walks slowly round the garden, until somebody takes hold of it
    if (U.dreh && P.mode === 'orbit') P.az += Math.min(dt, 0.12) * 1.3;
    zeige3d();
    if (U.t >= J.JAHRE) spiele(false);
  }, 'gg/gg_jahre');
  for (const k of ['pointerdown', 'wheel'])
    stage.addEventListener(k, () => (U.dreh = false), { passive: true, capture: true });
  // a change of the plan while the years are shown
  const bald = () => {
    if (!U.an) return;
    clearTimeout(U.neuT);
    U.neuT = setTimeout(() => safe(neuerPlan), 60);
  };
  for (const k of ['gbau:geaendert', 'gplan:geaendert', 'gbau:entwurf']) KERN.on(k, bald);
  KERN.on('gbau:modus', d => d && !d.on && ende());
  KERN.on('gg:modus', d => d && !d.on && ende());
  window.addEventListener('pagehide', () => ende());
  // ---------------- the bar ----------------
  const IC = {
    jahre:
      '<svg class="gg-ic" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 14.5V7.5M8 10.5C5 10.5 3.4 8.8 3.3 6.2 6 6.2 7.8 7.7 8 10.5ZM8 8C8.100 4.800 9.900 2.600 13 2.300 13 5.700 11.200 7.900 8 8ZM3 14.500h10"/></svg>',
    play: '<svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 1.500v11l9-5.500z"/></svg>',
    halt: '<svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z"/></svg>',
  };
  const chips = (attr, klein) =>
    Object.entries(J.STUFEN)
      .map(
        ([k, S]) =>
          `<button type="button" class="gg-chip${klein ? ' sm' : ''}${U.stufe === k ? ' on' : ''}" ${attr}="${attr === 'data-akt' ? 'jahre:' : ''}${k}" aria-pressed="${U.stufe === k}">${esc(S.name)}</button>`
      )
      .join('');
  function bar() {
    if (U.el) return U.el;
    const el = (U.el = document.createElement('div'));
    el.id = 'ggjahre';
    el.className = 'gg-pan';
    el.hidden = true;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Der Garten über die Jahre');
    el.innerHTML =
      `<div class="gj-z1"><button type="button" class="gg-sq gj-play" data-j="play"></button><div class="gj-r"><input type="range" min="0" max="${J.JAHRE}" step="0.01" value="0" aria-label="Zeit"><i><span>heute</span><span>5 Jahre</span><span>10 Jahre</span></i></div><b class="gj-wann" aria-live="off"></b><button type="button" class="gg-sq sm" data-j="zu" title="Zurück zu heute" aria-label="Schließen">✕</button></div>` +
      `<div class="gj-z2"><span class="gg-leise">Pflege</span><span class="gj-st" role="group" aria-label="Wie viel Pflege"></span><span class="gj-t"></span><button type="button" class="gg-chip sm" data-j="mehr">Mehr</button></div>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.j === 'play') spiele();
      else if (b.dataset.j === 'zu') zeigeAn(false);
      else if (b.dataset.j === 'mehr') {
        const g = G();
        if (g) g.zeigeFenster('jahre');
      } else if (b.dataset.st) stufe(b.dataset.st);
      if (e.detail > 0) b.blur();
    });
    el.addEventListener('input', e => {
      if (e.target.type !== 'range') return;
      U.spiel = false;
      U.t = +e.target.value;
      zieh();
    });
    el.addEventListener('change', () => {
      render();
      seiteNeu();
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    el.addEventListener('keydown', e => e.target.tagName === 'INPUT' && e.stopPropagation());
    return el;
  }
  // the slider dragged: one picture per frame
  let ziehT = 0;
  function zieh() {
    if (ziehT) return;
    ziehT = requestAnimationFrame(() => {
      ziehT = 0;
      if (!U.an) return;
      const g = U.el.querySelector('.gj-play');
      if (g.dataset.s !== 'play') render();
      zeige3d();
    });
  }
  function render() {
    if (!U.el || U.el.hidden) return;
    const p = U.el.querySelector('.gj-play'),
      s = U.spiel ? 'halt' : 'play';
    if (p.dataset.s !== s) {
      p.dataset.s = s;
      p.innerHTML = IC[s];
      p.title = U.spiel ? 'Anhalten' : 'Zehn Jahre abspielen';
      p.setAttribute('aria-label', p.title);
    }
    const st = U.el.querySelector('.gj-st'),
      h = chips('data-st', true);
    if (st.dataset.h !== U.stufe) {
      st.dataset.h = U.stufe;
      st.innerHTML = h;
    }
    zeile();
  }
  let merk = { k: '', P: null, E: null };
  // the numbers of a year, kept until year, care or plan change
  function zahlen(j) {
    const k = j + U.stufe + U.neuN;
    if (merk.k !== k) merk = { k, P: J.pflege(U.pl, j, U.stufe), E: J.ernte(U.pl, j, U.stufe) };
    return merk;
  }
  const jahrIx = () => clamp(Math.floor(U.t + 1e-6), 0, J.JAHRE - 1);
  // hours a week in words; next to nothing: „fast nichts“
  const woche = h => (h < 0.1 ? 'fast nichts zu tun' : J.stunden(h) + ' die Woche');
  function zeile() {
    if (!U.el || U.el.hidden) return;
    const w = wann(U.t),
      Z = zahlen(jahrIx());
    U.el.querySelector('.gj-wann').textContent = MON[w.monat - 1] + ' ' + w.jahr;
    const leer = !U.pl.F.length && !U.pl.P.length;
    U.el.querySelector('.gj-t').textContent = leer
      ? 'Noch nichts geplant, das wächst.'
      : woche(Z.P.woche[w.monat - 1]) + (Z.E.length ? ' · Ernte ' + J.kg(Z.E.reduce((s, q) => s + q.kg, 0)) : '');
  }
  // ---------------- the page in „Plan & Listen“ ----------------
  const seiteNeu = () => {
    const g = G();
    if (g && g.fenster === 'jahre') g.neu();
  };
  const KURZ = MON.map(m => m.slice(0, 1));
  const SEITE = { jahr: null };
  function seite() {
    if (!U.an) {
      // without the bar the page reads the plan of today
      if (!U.h0) {
        const tg = DN.e0 + Math.floor(CLOCK.t / 1440);
        U.h0 = new Date(tg * 864e5).getUTCFullYear();
        U.e1 = Date.UTC(U.h0, 0, 1) / 864e5;
        U.f0 = clamp((tg - U.e1) / 365, 0, 0.999);
        U.g0 = GPLAN.gday ? GPLAN.gday() : tg;
      }
      U.neuN = (U.neuN || 0) + 1;
      lies();
    }
    const j = U.an ? jahrIx() : SEITE.jahr === null ? 2 : SEITE.jahr,
      Z = zahlen(j),
      B = J.bluete(U.pl, j, U.stufe),
      S = J.sicht(U.pl, j + 0.5),
      maxW = Math.max(1, ...Z.P.woche);
    let h = `<button type="button" class="gg-btn sm" data-akt="listen">‹ Plan &amp; Listen</button><h4 class="gj-h">Pflege, Ernte und Blüte</h4>`;
    if (!U.pl.F.length && !U.pl.P.length)
      return (
        h +
        '<p class="gg-leise">Noch wächst hier nichts. Setze Beete, Hecken, Wiesen oder Pflanzen – dann steht hier, wie viel Arbeit sie machen und was sie geben.</p>'
      );
    h += `<div class="gg-row gj-w">${[1, 2, 3, 5, 10].map(n => `<button type="button" class="gg-chip sm${n - 1 === j ? ' on' : ''}" data-akt="jahre:j${n - 1}" aria-pressed="${n - 1 === j}">${n}. Jahr</button>`).join('')}</div><div class="gg-row gj-w">${chips('data-akt', true)}</div>`;
    const m = Z.P.woche.indexOf(Math.max(...Z.P.woche));
    h += `<p class="gj-satz"><b>${esc(J.stunden(Z.P.h))}</b> im ${j + 1}. Jahr, am meisten im ${MON[m]}: ${esc(woche(Z.P.woche[m]))}.</p>`;
    h += `<div class="gj-saeulen" role="img" aria-label="Stunden je Woche im Lauf des Jahres">${Z.P.woche.map((v, i) => `<span title="${MON[i]}: ${esc(woche(v))}"><i style="height:${Math.round((v / maxW) * 44) + 1}px"></i>${KURZ[i]}</span>`).join('')}</div>`;
    h += `<table class="gj-tab">${Z.P.aufgaben
      .filter(q => q.h >= 0.05)
      .map(
        q =>
          `<tr><td>${esc(q.name)}</td><td>${q.h < 0.95 ? Math.max(5, Math.round((q.h * 60) / 5) * 5) + ' min' : q.h.toFixed(q.h < 10 ? 1 : 0).replace('.', ',') + ' h'}</td></tr>`
      )
      .join('')}</table>`;
    if (U.stufe === 'wenig')
      h += `<p class="gg-note">Mit wenig Zeit holen sich Gräser die Beete, am Rand kommen Brennnesseln und später Brombeeren. Für Falter ist das gut – wer es ordentlich mag, nimmt weniger Beet oder mehr Wiese.</p>`;
    h += '<h4>Was er gibt</h4>';
    h += Z.E.length
      ? `<table class="gj-tab">${Z.E.slice(0, 9)
          .map(q => `<tr><td>${esc(q.name)}</td><td>${J.kg(q.kg)}</td></tr>`)
          .join('')}</table>`
      : `<p class="gg-leise">Noch keine Ernte in diesem Jahr${U.pl.P.some(e => e.p.ernte) ? ' – Beeren tragen ab dem zweiten, Obstbäume ab dem dritten bis fünften Jahr' : ''}.</p>`;
    const bm = Math.max(...B.mon, 0.01);
    // natur-ernte: the band is the short form – a click opens the bloom calendar (gg/gg_bluete.js)
    h += `<h4>Was wann blüht</h4><div class="gj-band"${window.GGBLUETE ? ' data-akt="jahre:kalender" role="button" tabindex="0" style="cursor:pointer" title="Blühkalender öffnen"' : ' role="img"'} aria-label="Blüte im Lauf des Jahres">${B.mon.map((v, i) => `<span class="${B.luecken.includes(i + 1) ? 'l' : ''}" title="${MON[i]}: ${esc(B.wer[i].slice(0, 5).join(', ') || 'nichts')}"><i style="opacity:${v < 0.05 ? 0 : (0.25 + 0.75 * Math.sqrt(v / bm)).toFixed(2)}"></i>${KURZ[i]}</span>`).join('')}</div>`;
    h += `<p class="gg-leise">${B.luecken.length ? 'Für Bienen fehlt etwas im ' + esc(B.luecken.map(i => MON[i - 1]).join(', ')) + '.' + esc(tipp(B.luecken)) : 'Von März bis Oktober finden Bienen immer etwas.'}</p>${window.GGBLUETE ? '<button type="button" class="gg-btn sm" data-akt="jahre:kalender">Blühkalender öffnen</button>' : ''}`;
    const sz = [];
    if (S.hecke)
      sz.push(
        S.ab === null
          ? 'Die Hecke bleibt niedriger als ein Mensch.'
          : S.dicht >= S.hecke - 0.1
            ? `Die Hecke ist dicht und hoch genug – niemand schaut mehr hinein.`
            : `Die Hecke schützt vor Blicken ab etwa ${wann(Math.min(29, S.ab)).jahr}.`
      );
    if (S.schatten > 1) sz.push(`Unter den geplanten Bäumen liegen etwa ${Math.round(S.schatten)} m² Schatten.`);
    if (sz.length) h += `<h4>Schutz und Schatten</h4><p>${sz.map(esc).join(' ')}</p>`;
    h += heuteHtml();
    if (U.paare.length) {
      h += `<h4>Hier wird es eng</h4><ul class="gg-hl">${U.paare
        .slice(0, 6)
        .map(q => {
          const a = U.pl.P[q.i],
            b = U.pl.P[q.j],
            d = Math.hypot(a.x - b.x, a.y - b.y);
          return `<li class="${q.ernst ? 'warn' : ''}"><button type="button" data-zeig="pflanze:${a.i}" title="Zeigen"><b>${q.t < 0.5 ? 'Von Anfang an' : 'Ab ' + wann(q.t).jahr}</b> ${esc(M.fullName(a.p))} und ${esc(M.fullName(b.p))} – nur ${d.toFixed(1).replace('.', ',')} m Abstand</button></li>`;
        })
        .join('')}</ul>${U.paare.length > 6 ? `<p class="gg-leise">und ${U.paare.length - 6} weitere</p>` : ''}`;
    }
    h +=
      '<p class="gg-fein">Geschätzt. Zeiten nach der Bayerischen Landesanstalt für Weinbau und Gartenbau, Erträge nach üblichen Werten; Wetter, Boden und Übung ändern viel.</p>';
    return h;
  }
  // the garden of today: what it asks for beside the plan
  const stdKurz = h => (h < 0.95 ? Math.max(5, Math.round((h * 60) / 5) * 5) + ' min' : Math.round(h) + ' h');
  function heuteHtml() {
    const H = safe(() => HEUTE.zahlen(), null);
    if (!H || H.gras < 20) return '';
    const Q = J.pflegeHeute(H, U.stufe),
      z = (n, v) => (v >= 0.05 ? `<tr><td>${esc(n)}</td><td>${stdKurz(v)}</td></tr>` : '');
    return `<h4>Dazu der Garten von heute</h4><table class="gj-tab">${z(`Rasen mähen, etwa ${Math.round(H.gras / 50) * 50} m²`, Q.rasen)}${z('… oder zweimal im Jahr als Wiese', Q.wiese)}${z('Sträucher am Rand auslichten', Q.hecke)}${z(H.obst === 1 ? 'Der alte Obstbaum' : `Die ${H.obst} alten Obstbäume`, Q.obst)}${z('Laub rechen', Q.laub)}</table>`;
  }
  // a plant of the planner's data that blooms in the first gap
  function tipp(L) {
    const db = GPLAN.data && GPLAN.data.db,
      m = L.find(q => q >= 3 && q <= 10);
    if (!db || !m || !db.list) return '';
    const K = db.list.filter(
      p =>
        p.bluete &&
        M.inMonths(m, p.bluete.monate) &&
        (p.funktionen || []).includes('insekten') &&
        !['baum', 'wurzel'].includes(p.schicht) &&
        p.form !== 'einjaehrig'
    );
    if (!K.length) return '';
    const n = [...new Set(K.map(p => p.name))].slice(0, 3);
    return ' Im ' + MON[m - 1] + ' hilft zum Beispiel ' + n.join(', ').replace(/, ([^,]*)$/, ' oder $1') + '.';
  }
  function klick(k) {
    if (k === 'kalender') return void (window.GGBLUETE && window.GGBLUETE.zeige(true)); // natur-ernte
    if (J.STUFEN[k]) return stufe(k);
    if (/^j\d$/.test(k)) {
      SEITE.jahr = +k.slice(1);
      if (U.an) {
        U.spiel = false;
        // the June of that year
        const c = SEITE.jahr + (0.45 - U.f0 >= 0 ? 0.45 - U.f0 : 1.45 - U.f0);
        zeit(Math.min(c, SEITE.jahr + 0.99));
        render();
      } else seiteNeu();
    }
  }
  // ---------------- the frame ----------------
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'jahre',
        order: 31,
        html: () => IC.jahre + '<span>Jahre</span>',
        klick: () => zeigeAn(),
        an: () => U.an,
      });
    if (GG.taste) GG.taste('Escape', () => (zeigeAn(false), true), { wenn: () => U.an, fenster: 'ggjahre' });
  });
  return {
    zeige: zeigeAn,
    zeit,
    spiele,
    stufe,
    tag,
    seite,
    klick,
    get an() {
      return U.an;
    },
    zustand: () =>
      Object.assign(
        {
          an: U.an,
          t: U.t,
          spiel: U.spiel,
          stufe: U.stufe,
          wann: U.h0 ? wann(U.t) : null,
          wild: W3.wild && W3.wild.visible ? W3.wild.geometry.drawRange.count / 24 : 0,
          wiese: W3.wiese ? W3.wiese.geometry.index.count / 24 : 0,
          eng: U.paare.length,
          heute: HEUTE.n,
          gras: HEUTE.gras,
          bild: !!(BILD && BILD.bereit),
          dinge: DING.size,
        },
        U.stat
      ),
  };
})();
window.GGJAHRE = GGJAHRE;
window.GPJAHRE = J;
