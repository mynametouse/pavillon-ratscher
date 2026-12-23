// ===================== natur-tierchen 4: the small animals in the garden – who comes, where, and what it does there (GTIERCHEN) =====================
// Falko, 22.12.2026: „Kleine Tiere überall – Igel am Abend, Rotkehlchen beim Graben, Eichhörnchen, Frösche am Teich, Schnecken nach Regen.“
// While someone walks in the garden, at most five of them are alive near him (garten_tierchen_rein.js says who suits the hour, the season,
// the weather and what is planned). Each is a small script of its own (a generator: run a bit, stop, listen, pull a worm) that is broken off
// when one comes too near – then it flies, rolls up, leaps into the water or is gone in a crack, each its own way. They come out of a tree,
// a hedge, from behind a house, never out of nothing in front of one's eyes. The cat frightens the small ones too. The robin comes closer
// when somebody digs, builds or stands still.
// Cost: one draw call each (garten_tierchen_koerper.js), one more for all their soft shadows; asleep outside the garden, in the plan and in
// the view from above; no new shader program, nothing loaded.
//   GTIERCHEN.list()   GTIERCHEN.state()   GTIERCHEN.rufe(id, x?, y?) → true: one comes now (tests, pictures)
//   GTIERCHEN.probe = { el, m, temp, … }  fixed conditions (tests)   GTIERCHEN.leer()   everything gone   ?notierchen leaves them out
import * as THREE from 'three';
import { QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { collide, P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { DN } from '../time/daynight.js';
import { FOOT, inLocal, worldOf } from '../garden/site_base.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { HEUTE } from '../garden/heute_reg.js';
import { STREAM } from '../garden/stream_geo.js';
import { sun, sunDir } from '../garden/env.js';
import { BLOBS, inView } from '../npc/npc.js';
import { RENDER } from '../render/render.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { TARTEN } from './tiere_arten.js';
import { TIERE } from './tiere.js';
import { TIERE2 } from '../gbau/gb_mehr_tierchen.js';
import { GTREIN } from './garten_tierchen_rein.js';
import { GTKOERPER } from './garten_tierchen_koerper.js';
import { GTTON } from './garten_tierchen_ton.js';
import { GTORT } from './garten_tierchen_ort.js';
export const GTIERCHEN = (() => {
  const S = {
    on: !QS.has('notierchen'),
    max: 5,
    live: [],
    ruhe: {}, // species → the time it may come again
    probe: null,
    zeit: 0,
    wahlT: 0,
    drawT: 0,
    grab: { t: -1e9, x: 0, y: 0 }, // the last digging, building, planting
    stat: { gekommen: 0, gegangen: 0, geflohen: 0 },
    err: null,
    wach: false,
  };
  const TAU = Math.PI * 2,
    RAD = Math.PI / 180,
    hyp = Math.hypot,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    rnd = (a, b) => a + Math.random() * (b - a),
    wahl = L => L[Math.floor(Math.random() * L.length)],
    boden = GTORT.boden,
    gras = (x, y) => GTORT.gras(x, y, L ? L.doy : 160),
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    };
  // the species enter the book of animals (TARTEN, tiere/tiere_arten.js): the discovery book shows them like the others
  for (const [id, a] of Object.entries(GTREIN.A))
    if (!TARTEN.A[id])
      TARTEN.A[id] = {
        name: a.name,
        latin: a.latin,
        group: a.gruppeTier || 'wild',
        model: null,
        size: a.size,
        when: a.wann,
        profile: { wo: a.wo, wann: a.wann, nahrung: a.nahrung, spuren: a.spuren, rolle: a.rolle, schutz: a.schutz },
        sources: a.sources,
      };
  // ---------- the moment: sun, season, weather ----------
  const MT = [0, 1, 4, 8, 13, 16, 18, 18, 14, 9, 4, 1]; // mean temperature of the months at 400 m, where the weather says nothing
  let L = null;
  function lage() {
    const c = TIERE.cal(),
      st = DN.active && DN.state,
      el = st && Number.isFinite(st.sunEl) ? st.sunEl : 30,
      wx = window.WETTER && WETTER.S,
      w = wx && wx.w,
      cur = (wx && wx.cur) || {};
    L = {
      el,
      m: c.m,
      doy: c.doy,
      vor: true,
      temp: w && Number.isFinite(w.temp) ? w.temp : MT[c.m] + (el > 20 ? 4 : el < -5 ? -3 : 0),
      regen: cur.rain || 0,
      nass: (wx && Number.isFinite(wx.wet) && wx.wet) || 0,
      wolken: cur.cover || 0,
      wind: cur.wind || 0,
      schnee: !!(wx && wx.snowC > 0.3),
    };
    if (S.probe) Object.assign(L, S.probe);
    return L;
  }
  // ---------- the garden as an animal sees it: borders, trees, cover, water, things to sit on ----------
  let U = null,
    uSig = '';
  const inP = (x, y, p) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
        c = !c;
    return c;
  };
  const _p = [0, 0];
  function stoesst(x, y) {
    _p[0] = x;
    _p[1] = y;
    collide(_p, boden(x, y), true);
    return Math.abs(_p[0] - x) + Math.abs(_p[1] - y) > 1e-4;
  }
  // what lies flat: one walks over it (everything else planned is walked round)
  const FLACH =
    /^(rasen|wiese|platten|kies|trittsteine|mulchweg|stauden|gemuese|holzdeck|quellstein|staustufe|holzsteg)$|(weg|beet|wiese|rasen|platz|huegel)-frei/;
  function frei(x, y, rand = 0.2) {
    if (!inP(x, y, U.grenze)) return false;
    if (STREAM.inDitch(x, y, 0.1)) return false;
    for (const f of FOOT) if (inLocal(f.b, x, y, f.hx + rand, f.hy + rand, f.ox, f.oy)) return false;
    for (const q of U.ding) if (!q.flach && drin(q, x, y, rand)) return false;
    return !stoesst(x, y);
  }
  // in a planned thing's rectangle (its own frame: x along az)
  function drin(q, x, y, r) {
    const dx = x - q.x,
      dy = y - q.y;
    return Math.abs(dx * q.s + dy * q.c) < q.hx + r && Math.abs(-dx * q.c + dy * q.s) < q.hy + r;
  }
  const welt = GTORT.welt;
  // the buildings of today as boxes to sit on (their meshes are asked where the ridge is); kept until the draft moves one
  const HAUSBOX = new Map(),
    _box = new THREE.Box3();
  function hausbox(k, B) {
    const key = [B.dx, B.dy, B.da].join();
    let q = HAUSBOX.get(k);
    if (!q || q.key !== key) {
      _box.setFromObject(B.root);
      const c = _box.getCenter(new THREE.Vector3()),
        h = _box.getSize(new THREE.Vector3());
      q = { key, was: k, x: c.x, y: -c.z, s: 1, c: 0, hx: h.x / 2, hy: h.z / 2, dach: true, root: B.root };
      HAUSBOX.set(k, q);
    }
    return q;
  }
  function umgebung() {
    const items = safe(() => GBAU.state.items, []) || [],
      sig =
        items.map(i => `${i.id}${i.typ}${i.x},${i.y},${i.az},${i.o.w},${i.o.d},${i.o.h}`).join('|') +
        '|' +
        (window.PHASE | 0) +
        safe(() => JSON.stringify(GBAU.state.best || ''), '');
    if (U && sig === uSig) return U;
    const neu = !!U;
    uSig = sig;
    U = { grenze: STREAM.GARTEN, ding: [], baum: [], versteck: [], warte: [], G: GTREIN.merkmale(items) };
    for (const it of items) {
      const B = safe(() => GBAU.built(it), null),
        f = (B && B.foot) || {},
        r = it.az * RAD,
        q = {
          it,
          was: it.typ,
          x: it.x,
          y: it.y,
          s: Math.sin(r),
          c: Math.cos(r),
          hx: f.hx || (it.o.w || 1) / 2,
          hy: f.hy || (it.o.d || 1) / 2,
          h: it.o.h || 0.5,
          tags: GTREIN.zieht(it.typ, it.o),
          flach: FLACH.test(it.typ),
          sitz: TIERE2.sitz(it.typ, it.o),
          dach: !!f.roof,
          get root() {
            const l = GB3D.LIVE.get(it.id);
            return (l && l.group) || null;
          },
        };
      U.ding.push(q);
      if (!q.flach && !q.tags.includes('teich') && !q.tags.includes('lauf')) U.warte.push(q);
    }
    // the trees of today
    ((window.SITE && window.SITE.trees) || []).forEach((t, i) => {
      if (t[4] === 'fehlt' || (t[5] != null && (window.PHASE | 0) >= t[5])) return;
      const b = safe(() => GBBEST.baum(i), null);
      if (b && b.weg) return;
      const p = b ? [b.x, b.y] : LAGE.nach(t[0], t[1]);
      if (!Number.isFinite(p[0])) return;
      U.baum.push({ i, x: p[0], y: p[1], h: t[3], r: t[2], st: Math.min(0.28, 0.06 + t[3] * 0.012) });
    });
    // what a bird sits on: the small things of today (bench, table, board stack, tank …) and the roofs
    const klein = safe(() => GBBEST.dinge(), []) || [];
    for (const k of ['bretter', 'bank', 'tank', 'pflanztisch', 'tisch', 'liegestuhl', 'waesche']) {
      const H = HEUTE.get(k),
        d = klein.find(e => e.key === 'h:' + k);
      if (!H || !H.root || !H.root.visible || (d && d.weg)) continue;
      const f = (d && d.r) || H.r0,
        w = f.az * RAD;
      U.warte.push({ was: k, x: f.c[0], y: f.c[1], s: Math.sin(w), c: Math.cos(w), hx: f.hx, hy: f.hy, root: H.root });
    }
    for (const [k, B] of Object.entries(window.BUILD || {}))
      if (B && B.root && B.root.visible && !B.weg && k !== 'werkstatt') {
        const q = safe(() => hausbox(k, B), null);
        if (q && inP(q.x, q.y, U.grenze)) U.warte.push(q);
      }
    // cover: along hedges, behind heaps and stacks, along the walls and the border – points where one of them may come out or vanish
    const V = (x, y, art) => frei(x, y, 0.1) && U.versteck.push({ x, y, art });
    for (const q of U.ding) {
      if (q.flach) continue;
      const art =
        q.tags.find(t => /hecke|laub|holz|stein|kompost/.test(t)) || (q.tags.includes('igelhaus') ? 'laub' : 'wand');
      for (let k = -q.hx; k <= q.hx + 0.01; k += Math.max(0.5, q.hx / 4))
        for (const s of [1, -1]) V(...welt(q, k, s * (q.hy + 0.3)), art);
    }
    for (const f of FOOT)
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * TAU,
          e = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
          p = worldOf(
            f.b,
            (Math.cos(a) / e) * (f.hx + 0.35) + (f.ox || 0),
            (Math.sin(a) / e) * (f.hy + 0.35) + (f.oy || 0)
          );
        V(p[0], p[1], 'wand');
      }
    const g = U.grenze;
    let cx = 0,
      cy = 0;
    for (const p of g) {
      cx += p[0] / g.length;
      cy += p[1] / g.length;
    }
    for (let i = 0; i < g.length; i++) {
      const a = g[i],
        b = g[(i + 1) % g.length],
        d = hyp(b[0] - a[0], b[1] - a[1]);
      for (let k = 0.5; k < d; k += 1.6) {
        const x = a[0] + ((b[0] - a[0]) * k) / d,
          y = a[1] + ((b[1] - a[1]) * k) / d,
          e = hyp(cx - x, cy - y) || 1;
        V(x + ((cx - x) / e) * 0.6, y + ((cy - y) / e) * 0.6, 'rand');
      }
    }
    for (const t of U.baum)
      for (let k = 0; k < 3; k++)
        V(t.x + Math.cos(k * 2.1) * (t.st + 0.35), t.y + Math.sin(k * 2.1) * (t.st + 0.35), 'baum');
    // something was moved or taken away: whoever sat on it flies up
    if (neu) for (const a of S.live) if (a.sitzt || a.auf) flieh(a);
    return U;
  }
  // ---------- the walker and what frightens ----------
  let ich = { x: 0, y: 0, v: 0, still: 0 };
  const weit = (a, b = ich) => hyp(a.x - b.x, a.y - b.y);
  const sieht = (x, y, z = 0.2) => hyp(x - ich.x, y - ich.y) < 1.2 || inView(x, y, boden(x, y) + z);
  // how much one would see of an animal so high (m) in the grass there: 0 nothing … 1 all of it
  const zuSehen = (x, y, h) => clamp(1 - (gras(x, y) - h * 0.35) / h, 0, 1);
  // a point of cover between d0 and d1 from the walker, out of sight if there is one, rather where the grass is low
  function versteck(d0, d1, re, nah, h = 0.12) {
    const Z = U.versteck.filter(v => {
      const d = weit(v);
      return d > d0 && d < d1 && (!re || re.test(v.art)) && (!nah || hyp(v.x - nah.x, v.y - nah.y) < nah.r);
    });
    if (!Z.length) return null;
    const N = Z.filter(v => !sieht(v.x, v.y)),
      M = N.length ? N : Z;
    let b = null;
    for (let k = 0; k < 4; k++) {
      const v = wahl(M),
        w = zuSehen(v.x, v.y, h) + Math.random() * 0.3;
      if (!b || w > b.w) b = { w, v };
    }
    return b.v;
  }
  // free ground: d0…d1 from (x, y); vorn: rather where one looks; h: how high the animal is – of a few places the one with the lowest grass
  function platz(x, y, d0, d1, vorn, r = 0.3, h = 0.12) {
    let b = null,
      n = 0;
    for (let k = 0; k < 30 && n < 6; k++) {
      const a = vorn && k < 18 ? P.yaw * RAD + rnd(-0.6, 0.6) : rnd(0, TAU),
        d = rnd(d0, d1),
        px = x + Math.sin(a) * d,
        py = y + Math.cos(a) * d;
      if (!frei(px, py, r)) continue;
      n++;
      const w = zuSehen(px, py, h) + Math.random() * 0.25;
      if (!b || w > b.w) b = { w, x: px, y: py };
      if (w > 1.05) break;
    }
    return b;
  }
  // a thing to sit on, d0…d1 from (x, y): { x, y, z, q }
  function sitzplatz(x, y, d0, d1, re, hoch = 9) {
    const W2 = U.warte.filter(q => {
      const d = hyp(q.x - x, q.y - y);
      return d < d1 + q.hx && (!re || re.test(q.was) || (q.tags && q.tags.some(t => re.test(t))));
    });
    for (let k = 0; k < 4 && W2.length; k++) {
      const q = wahl(W2),
        p = safe(() => GTORT.warte(q), null);
      if (!p || p.z > hoch) continue;
      const d = hyp(p.x - x, p.y - y);
      if (d >= d0 && d <= d1) return { x: p.x, y: p.y, z: p.z, q };
    }
    return null;
  }
  const naechst = (LI, x, y, d1 = 40, d0 = 0) => {
    let b = null;
    for (const q of LI) {
      const d = hyp(q.x - x, q.y - y);
      if (d >= d0 && d < d1 && (!b || d < b.d)) b = { d, q };
    }
    return b && b.q;
  };
  // ---------- what every one of them can do: wait, walk, fly, climb ----------
  function* warte(a, s, f) {
    a.v = 0;
    for (let t = 0; t < s; t += a.dt) {
      if (f) f(t / s, t);
      yield;
    }
  }
  const drehe = (a, az, rate) => {
    const d = ((az - a.az + 540) % 360) - 180;
    a.az += clamp(d, -rate * a.dt, rate * a.dt);
    return Math.abs(d);
  };
  const azZu = (a, x, y) => (Math.atan2(x - a.x, y - a.y) * 180) / Math.PI;
  function* geh(a, x, y, v, o = {}) {
    const t0 = a.zeit,
      D = hyp(x - a.x, y - a.y);
    let zu = 0;
    while (a.zeit - t0 < D / v + 2.5) {
      const d = hyp(x - a.x, y - a.y);
      if (d < (o.nah || 0.1)) break;
      const ab = drehe(a, azZu(a, x, y) + (o.schwank ? Math.sin(a.zeit * 2.1) * o.schwank : 0), o.dreh || 420);
      const ziel = v * (ab > 60 ? 0.25 : 1);
      a.v += clamp(ziel - a.v, -8 * a.dt, (o.zug || 6) * a.dt);
      const nx = a.x + Math.sin(a.az * RAD) * a.v * a.dt,
        ny = a.y + Math.cos(a.az * RAD) * a.v * a.dt;
      if (!o.durch && !frei(nx, ny, 0.05) && frei(a.x, a.y, 0.05)) {
        if (++zu > 6) break;
        a.az += (zu % 2 ? 1 : -1) * 35 * zu;
      } else {
        a.x = nx;
        a.y = ny;
      }
      if (o.jedes) o.jedes(a);
      yield;
    }
    a.v = 0;
  }
  function* flieg(a, x, y, z, o = {}) {
    const p0 = [a.x, a.y, a.z],
      D = Math.max(0.2, hyp(x - a.x, y - a.y, z - a.z)),
      T = Math.max(0.3, D / (o.v || 6.5)),
      hub = o.hub ?? Math.min(1.2, D * 0.1);
    a.stamm = null;
    a.luft = true;
    a.o.flug = 1;
    const az = azZu(a, x, y);
    for (let t = 0; t < T; t += a.dt) {
      const u = t / T,
        s = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
      drehe(a, az, 900);
      a.x = p0[0] + (x - p0[0]) * s;
      a.y = p0[1] + (y - p0[1]) * s;
      // bounding flight: a burst of beats, then the wings closed – a wavy line
      const w = o.bogen ? Math.sin(t * 9) : 0;
      a.o.schlag = o.bogen && w < -0.25 && u < 0.8 ? 0 : 1;
      a.z = p0[2] + (z - p0[2]) * s + Math.sin(Math.PI * u) * hub + w * 0.12 * (o.bogen || 0);
      yield;
    }
    a.x = x;
    a.y = y;
    a.z = z;
    a.luft = false;
    a.hoch = z > boden(x, y) + 0.12;
    a.o.flug = 0;
  }
  // into a tree: a place by the trunk, high up between the leaves
  function kronenplatz(x, y, d0 = 0) {
    const t = naechst(U.baum, x, y, 45, d0) || naechst(U.baum, x, y, 60);
    if (!t) return null;
    const z = clamp(t.h * rnd(0.45, 0.62), 2.8, 7),
      q = GTORT.amStamm(t, rnd(0, TAU), Math.min(z, 6.4));
    return { x: q.x + q.nx * 0.08, y: q.y + q.ny * 0.08, z, t };
  }
  function* insGruen(a, o) {
    const k = kronenplatz(a.x + (a.x - ich.x) * 0.5, a.y + (a.y - ich.y) * 0.5, 2);
    if (k) yield* flieg(a, k.x, k.y, k.z, o);
    a.fort = true;
  }
  // on a trunk: ang round it, h above the ground, auf 1 head up … −1 head down
  function amStamm(a, t, ang, h, auf = 1) {
    const q = GTORT.amStamm(t, ang, h);
    a.stamm = { t, ang, h, auf, nx: q.nx, ny: q.ny, lx: q.lx, ly: q.ly };
    a.x = q.x + q.nx * 0.004;
    a.y = q.y + q.ny * 0.004;
    a.z = h;
    a.hoch = true;
  }
  // how far up its trunk one can go
  const hinauf = (t, h) => Math.min(h, GTORT.amStamm(t, 0, 0.3).bis - 0.1);
  // ---------- one by one ----------
  // place at a point; birds come flying out of a tree
  const setz = (a, p) => {
    a.x = p.x;
    a.y = p.y;
    a.z = p.z ?? boden(p.x, p.y);
    a.az = rnd(0, 360);
  };
  function anflug(a, ziel) {
    const k = kronenplatz(ziel.x, ziel.y, 4);
    if (!k) return false;
    setz(a, k);
    a.hoch = true;
    return true;
  }
  const kopf = a => {
    a.o.kopf = rnd(-0.9, 0.9);
    a.o.kipp = Math.random() < 0.4 ? rnd(-0.5, 0.5) : 0;
  };
  // the places a thing keeps for birds (gbau/gb_mehr_tierchen.js): the feeder's rim, the hole of the nest box; k: which one
  function platzAn(q, art, k) {
    const M = ((q && q.sitz) || []).filter(s => s.art === art);
    if (!M.length) return null;
    const s = M[(k ?? Math.floor(Math.random() * M.length)) % M.length],
      p = welt(q, s.x, s.y),
      v = welt(q, s.x + s.nx, s.y + s.ny);
    return { x: p[0], y: p[1], z: (KERN.ground(q.x, q.y) || 0) + s.z, nx: v[0] - p[0], ny: v[1] - p[1], q, art };
  }
  // where a tit goes next: its box or the feeder, a trunk, the hedge's top, a bench, an eave
  function meisenziel(a) {
    const w = Math.random();
    if (a.heim && w < 0.55) {
      const p = platzAn(a.heim, 'loch') || platzAn(a.heim, 'rand') || safe(() => GTORT.warte(a.heim), null);
      if (p) return { ...p, q: a.heim };
    }
    if (w < 0.75) {
      const B2 = U.baum.filter(t => t !== (a.stamm && a.stamm.t) && weit(t) > 2.4 && weit(t) < 17 && t.h > 5),
        t = B2.length ? wahl(B2) : null;
      if (t) {
        const ang = Math.atan2(ich.y - t.y, ich.x - t.x) + rnd(-0.9, 0.9),
          h = rnd(1, Math.max(1.1, hinauf(t, 2.4))),
          q = GTORT.amStamm(t, ang, h);
        return { x: q.x, y: q.y, z: h, t, ang };
      }
    }
    return sitzplatz(ich.x, ich.y, 2.8, 14, null, 5);
  }
  // is there room for a cat: level a hand's breadth all round
  const eben = p =>
    [0, 1, 2, 3].every(k => {
      const h = safe(
        () => GTORT.oben(p.q.root, p.x + Math.cos(k * 1.571) * 0.15, p.y + Math.sin(k * 1.571) * 0.15),
        null
      );
      return h && Math.abs(h.z - p.z) < 0.06;
    });
  // a spring up or down: crouch, off, land softly
  function* satz2(a, x, y, z) {
    const p0 = [a.x, a.y, a.z],
      az = azZu(a, x, y);
    yield* warte(a, 0.35, () => {
      drehe(a, az, 400);
      a.o.duck = 1;
    });
    a.o.duck = 0;
    const T = 0.34 + 0.1 * Math.abs(z - a.z);
    a.luft = true;
    for (let t = 0; t < T; t += a.dt) {
      const u = t / T;
      a.o.hoch = z > p0[2] ? 1 - u : -1.2 * (1 - u);
      a.x = p0[0] + (x - p0[0]) * u;
      a.y = p0[1] + (y - p0[1]) * u;
      a.z = p0[2] + (z - p0[2]) * u + Math.sin(Math.PI * u) * (0.12 + Math.max(0, z - p0[2]) * 0.35);
      yield;
    }
    a.o.hoch = 0;
    a.luft = false;
    a.x = x;
    a.y = y;
    a.z = z;
    a.hoch = z > boden(x, y) + 0.08;
  }
  const WESEN = {
    // the blackbird: runs, stands bolt upright, listens with its head on one side, strikes – and leans back against the worm
    amsel: {
      scheu: 5.2,
      ruhe: [50, 120],
      seh: 16,
      fertig: () => ({ henne: Math.random() < 0.4 }),
      start: a => {
        const p = platz(ich.x, ich.y, 6, 13, true, 0.3, 0.17);
        a.erst = Math.random() < 0.4 ? sitzplatz(ich.x, ich.y, 5, 16, null, 5) : null;
        return p && anflug(a, a.erst || p) && ((a.ziel = p), true);
      },
      *tun(a) {
        if (a.erst) {
          // first a look round from the ridge or the back of the bench: the tail goes up as it lands and sinks slowly
          const p = a.erst;
          a.erst = null;
          yield* flieg(a, p.x, p.y, p.z);
          a.sitzt = p.q;
          for (let k = 0; k < 4; k++) {
            kopf(a);
            yield* warte(a, rnd(0.9, 2.2), u => (a.o.schwanz = k ? 0 : -1.1 * (1 - u)));
          }
        }
        yield* flieg(a, a.ziel.x, a.ziel.y, boden(a.ziel.x, a.ziel.y));
        for (let n = 0; n < 22; n++) {
          a.o.lauf = 1;
          const w = a.az * RAD + rnd(-1.1, 1.1),
            d = rnd(0.5, 1.7);
          yield* geh(a, a.x + Math.sin(w) * d, a.y + Math.cos(w) * d, 1.7, { dreh: 700 });
          a.o.lauf = 0;
          kopf(a);
          a.o.schwanz = Math.random() < 0.3 ? -0.6 : 0;
          yield* warte(a, rnd(0.8, 2.6));
          if (Math.random() < 0.5) {
            const wurm = Math.random() < 0.25 + 0.45 * L.nass && L.temp > 2;
            for (let k = 0; k < (wurm ? 1 : 1 + Math.floor(Math.random() * 3)); k++) {
              a.o.kopf = a.o.kipp = 0;
              yield* warte(a, 0.16, () => (a.o.pick = 1));
              yield* warte(a, 0.14, () => (a.o.pick = 0.35));
            }
            if (wurm) {
              yield* warte(a, 0.2, () => (a.o.pick = 1));
              yield* warte(a, rnd(1.4, 2.4), (u, t) => {
                a.o.wurm = 0.3 + u * 0.7;
                a.o.pick = 0.95 - u * 0.5 + Math.sin(t * 24) * 0.05;
              });
              yield* warte(a, 1.1, (u, t) => {
                a.o.pick = 0;
                a.o.wurm = 1 - u;
                a.o.nick = Math.sin(t * 16) * 0.5 - 0.3;
                a.o.auf = 1;
              });
              a.o.wurm = 0;
              a.o.auf = 0;
              a.o.nick = 0;
              S.stat.wurm = (S.stat.wurm || 0) + 1;
            }
            a.o.pick = 0;
          }
        }
        yield* insGruen(a);
      },
      *flucht(a) {
        a.o.pick = a.o.wurm = 0;
        GTTON.play('zetern', a.x, a.y);
        yield* insGruen(a, { v: 8 });
      },
      satz: 'Eine Amsel: sie rennt, bleibt stehen, lauscht – und zieht den Wurm aus dem Rasen.',
    },
    // the robin: hops, bobs, comes to where the earth is fresh; flies up when one is almost upon it, and is back in a moment
    rotkehlchen: {
      scheu: 1.5,
      ruhe: [30, 90],
      seh: 9,
      start: a => {
        const g = S.zeit - S.grab.t < 90,
          p =
            (!g && Math.random() < 0.6 && sitzplatz(ich.x, ich.y, 2.5, 9, null, 1.7)) ||
            (g ? platz(S.grab.x, S.grab.y, 1.6, 3.5, false, 0.1, 0.1) : platz(ich.x, ich.y, 3.5, 8, true, 0.1, 0.1));
        return p && anflug(a, p) && ((a.ziel = p), true);
      },
      *tun(a) {
        if (a.ziel) yield* flieg(a, a.ziel.x, a.ziel.y, a.ziel.z ?? boden(a.ziel.x, a.ziel.y), { bogen: 1 });
        a.ziel = null;
        for (let n = 0; n < 30; n++) {
          const g = S.zeit - S.grab.t < 90,
            nah = g || ich.still > 4;
          const warteZeit = a.hoch && Math.random() < 0.62,
            // (while somebody digs its look-out is close by: the handle of the spade, the next stone)
            s =
              !a.hoch && Math.random() < 0.2
                ? sitzplatz(g ? S.grab.x : a.x, g ? S.grab.y : a.y, 0.5, g ? 3.5 : 8, null, 1.7)
                : null;
          if (warteZeit) {
            // stays on its look-out, turns round now and then
            if (Math.random() < 0.4) a.az += rnd(90, 200);
          } else if (s && weit(s) > 1.9) {
            yield* flieg(a, s.x, s.y, s.z, { bogen: 1 });
            a.sitzt = s.q;
          } else if (a.hoch) {
            const p = platz(a.x, a.y, 0.6, 2.8, false, 0.05, 0.1);
            if (p) yield* flieg(a, p.x, p.y, boden(p.x, p.y));
          } else {
            // towards the walker who digs or keeps still, never nearer than two metres
            const m = nah ? { x: g ? S.grab.x : ich.x, y: g ? S.grab.y : ich.y } : null,
              w = m && hyp(m.x - a.x, m.y - a.y) > 2.4 ? azZu(a, m.x, m.y) * RAD + rnd(-0.5, 0.5) : rnd(0, TAU),
              d = rnd(0.25, 0.9);
            // (a step that would bring it too close goes the other way)
            const s2 = hyp(a.x + Math.sin(w) * d - ich.x, a.y + Math.cos(w) * d - ich.y) < 1.8 ? -1 : 1;
            yield* geh(a, a.x + Math.sin(w) * d * s2, a.y + Math.cos(w) * d * s2, 0.9, { dreh: 900 });
          }
          kopf(a);
          const kn = Math.random();
          yield* warte(a, rnd(0.8, 2.4), (u, t) => {
            a.o.wipp = kn < 0.6 && t < 0.5 ? Math.max(0, Math.sin(t * 18)) : 0;
            a.o.schwanz = -a.o.wipp * 0.8;
          });
          if (!a.hoch && Math.random() < 0.45) {
            yield* warte(a, 0.13, () => (a.o.pick = 1));
            a.o.pick = 0;
          }
          if (Math.random() < 0.12) GTTON.play('tick', a.x, a.y);
        }
        yield* insGruen(a, { bogen: 1 });
      },
      *flucht(a) {
        a.o.pick = 0;
        a.fluchten = (a.fluchten || 0) + 1;
        GTTON.play('tick', a.x, a.y);
        const x = a.x + (a.x - ich.x) * 1.6,
          y = a.y + (a.y - ich.y) * 1.6,
          p = a.fluchten < 4 && (sitzplatz(x, y, 0, 6, null, 2.6) || platz(x, y, 1, 3.5, false, 0.1, 0.1));
        if (!p) return yield* insGruen(a, { bogen: 1, v: 8 });
        yield* flieg(a, p.x, p.y, p.z ?? boden(p.x, p.y), { bogen: 1, v: 7.5 });
        a.sitzt = p.q || null;
        yield* warte(a, 1.2);
        yield* WESEN.rotkehlchen.tun(a);
      },
      satz: 'Ein Rotkehlchen. Es kommt gern nah heran, wenn jemand gräbt oder ganz still steht.',
    },
    // tits: from trunk to trunk, head up, head down; to the nest box and the feeder when there is one
    kohlmeise: {
      scheu: 2.6,
      ruhe: [40, 100],
      seh: 12,
      start: a => {
        const z = U.ding.filter(q => (q.tags.includes('nist') || q.tags.includes('futter')) && weit(q) < 24);
        a.heim = z.length ? wahl(z) : null;
        const p = meisenziel(a);
        return p && anflug(a, p) && ((a.ziel = p), true);
      },
      *tun(a) {
        for (let n = 0; n < 14; n++) {
          const p = a.ziel || meisenziel(a);
          a.ziel = null;
          if (!p) break;
          yield* flieg(a, p.x, p.y, p.z, { bogen: 1 });
          a.sitzt = p.q || null;
          if (p.art === 'loch') {
            // at the hole: she clings to the board, looks about, slips in; from April to July the young beg inside, and soon she is out for the next beakful
            a.stamm = { t: null, ang: 0, h: p.z, auf: 1, nx: p.nx, ny: p.ny, lx: 0, ly: 0 };
            a.hoch = true;
            yield* warte(a, rnd(0.8, 1.8), (u, t) => (a.o.kopf = Math.sin(t * 5) * 0.8));
            const brut = L.m >= 3 && L.m <= 6; // (April to July)
            a.unter = true;
            S.stat.kasten = (S.stat.kasten || 0) + 1;
            if (brut) GTTON.play('meise', a.x, a.y, 0.45);
            yield* warte(a, brut ? rnd(3, 7) : rnd(1.5, 4));
            a.unter = false;
            a.o.kopf = 0;
            yield* warte(a, rnd(0.3, 0.8));
          } else if (p.t) {
            // along the bark, head up, head down, a peck into every crack
            let ang = p.ang,
              h = p.z;
            for (let k = 0; k < 6; k++) {
              amStamm(a, p.t, ang, h, Math.random() < 0.3 ? -1 : 1);
              a.o.kopf = rnd(-0.8, 0.8);
              yield* warte(a, rnd(0.4, 1.3), (u, t) => (a.o.pick = Math.sin(t * 14) > 0.6 ? 0.5 : 0));
              ang += rnd(-0.5, 0.5);
              h = clamp(h + rnd(-0.25, 0.3), 0.7, hinauf(p.t, 2.7));
            }
          } else {
            const isst = p.q && p.q === a.heim && a.heim.tags.includes('futter');
            if (p.art === 'rand') a.az = (Math.atan2(-p.nx, -p.ny) * 180) / Math.PI;
            for (let k = 0; k < (isst ? 6 : 3); k++) {
              kopf(a);
              if (Math.random() < (isst ? 0.15 : 0.4)) a.az += rnd(-120, 120);
              yield* warte(a, rnd(0.4, 1.2), (u, t) => (a.o.pick = Math.sin(t * 11) > (isst ? 0.1 : 0.75) ? 0.8 : 0));
            }
          }
          a.o.pick = 0;
          if (Math.random() < 0.3) GTTON.play('meise', a.x, a.y);
        }
        yield* insGruen(a, { bogen: 1 });
      },
      *flucht(a) {
        a.o.pick = 0;
        GTTON.play('meise', a.x, a.y, 0.7);
        yield* insGruen(a, { bogen: 1, v: 8 });
      },
      satz: 'Eine Kohlmeise – gelber Bauch, schwarzer Strich. Sie sucht die Rinde nach Raupen ab.',
    },
    blaumeise: { wie: 'kohlmeise', satz: 'Eine Blaumeise: die kleine mit der blauen Kappe turnt gern kopfüber.' },
    // sparrows, always several: hopping, pecking, quarrelling; on dry warm days a bath in the dust
    haussperling: {
      scheu: 4.2,
      ruhe: [60, 140],
      seh: 11,
      zahl: 3,
      fertig: i => ({ henne: i > 0 && Math.random() < 0.7 }),
      start: (a, i, schar) => {
        if (!i) {
          const h = U.versteck.filter(v => /hecke|wand/.test(v.art) && weit(v) > 5.5 && weit(v) < 15),
            q = h.length ? wahl(h) : null,
            f = U.ding.filter(d => (d.sitz || []).some(s => s.art === 'rand') && weit(d) > 4.4 && weit(d) < 24);
          // (a feeder draws them, in winter nearly always)
          schar.f = f.length && Math.random() < (L.m >= 10 || L.m <= 2 ? 0.9 : 0.5) ? wahl(f) : null;
          schar.p =
            (schar.f && platz(schar.f.x, schar.f.y, 0.3, 1.6, false, 0.2, 0.1)) ||
            (q && platz(q.x, q.y, 0.4, 2.5, false, 0.2, 0.1)) ||
            platz(ich.x, ich.y, 6.5, 13, true, 0.2, 0.1);
          schar.staub = L.el > 14 && L.temp > 14 && L.nass < 0.1 && Math.random() < 0.6;
          // first they sit in a row on the hedge or the eave
          schar.oben = schar.p && sitzplatz(schar.p.x, schar.p.y, 0.5, 9, null, 5);
        }
        const p = schar.p && platz(schar.p.x, schar.p.y, 0.15 + i * 0.2, 0.9 + i * 0.2, false, 0.05, 0.1),
          o = schar.f ? platzAn(schar.f, 'rand', i * 2 + 1) : schar.oben && safe(() => GTORT.warte(schar.oben.q), null);
        a.erst = o;
        return p && anflug(a, o || p) && ((a.ziel = p), true);
      },
      *tun(a) {
        yield* warte(a, rnd(0, 0.7));
        if (a.erst) {
          const o = a.erst;
          a.erst = null;
          yield* flieg(a, o.x, o.y, o.z, { bogen: 1 });
          a.sitzt = o.q || a.schar.oben.q;
          if (o.art) a.az = (Math.atan2(-o.nx, -o.ny) * 180) / Math.PI;
          for (let k = o.art ? 8 : 3; k > 0; k--) {
            kopf(a);
            if (Math.random() < (o.art ? 0.25 : 0.6)) GTTON.play('tschilp', a.x, a.y);
            yield* warte(a, rnd(0.7, 2), (u, t) => o.art && (a.o.pick = Math.sin(t * 9 + a.x) > 0.2 ? 0.8 : 0));
            a.o.pick = 0;
          }
        }
        yield* flieg(a, a.ziel.x, a.ziel.y, boden(a.ziel.x, a.ziel.y), { bogen: 1 });
        for (let n = 0; n < 26; n++) {
          if (a.schar.staub && Math.random() < 0.3) {
            // the bath: down on the breast, wings and tail whirring, a shake
            yield* warte(a, rnd(2, 4.5), (u, t) => {
              const s = Math.sin(t * 38) * (Math.sin(t * 3) > -0.2 ? 1 : 0);
              a.o.wipp = 1.6;
              a.o.dreh = s * 0.9;
              a.o.pick = 0.15 + 0.1 * Math.sin(t * 9);
              a.az += s * 1.5;
            });
            a.o.wipp = a.o.dreh = a.o.pick = 0;
            S.stat.staubbad = (S.stat.staubbad || 0) + 1;
          }
          const p = platz(a.schar.p.x, a.schar.p.y, 0.1, 1.3, false, 0.05, 0.1);
          if (p) yield* geh(a, p.x, p.y, 0.8, { dreh: 900 });
          kopf(a);
          yield* warte(a, rnd(0.2, 0.9));
          for (let k = Math.floor(Math.random() * 4); k > 0; k--) {
            yield* warte(a, 0.1, () => (a.o.pick = 1));
            yield* warte(a, 0.12, () => (a.o.pick = 0.2));
          }
          a.o.pick = 0;
          if (Math.random() < 0.3) GTTON.play('tschilp', a.x, a.y);
        }
        yield* insGruen(a, { bogen: 1 });
      },
      *flucht(a) {
        a.o.pick = a.o.wipp = a.o.dreh = 0;
        a.erst = null;
        // one goes, all go
        for (const b of S.live) if (b !== a && b.schar === a.schar && b.tut !== 'flucht') flieh(b);
        yield* warte(a, rnd(0, 0.25));
        GTTON.play('tschilp', a.x, a.y, 0.8);
        // into the hedge or up to the eave; when it is quiet again they come back
        const o =
          (a.fluchten = (a.fluchten || 0) + 1) < 3 &&
          sitzplatz(a.x + (a.x - ich.x) * 0.8, a.y + (a.y - ich.y) * 0.8, 1, 14, null, 6);
        if (!o) return yield* insGruen(a, { bogen: 1, v: 8 });
        yield* flieg(a, o.x, o.y, o.z, { bogen: 1, v: 8 });
        a.sitzt = o.q;
        yield* warte(a, rnd(5, 9), (u, t) => (a.o.kopf = Math.sin(t * 2.2 + a.zeit) * 0.9));
        while (weit(a.schar.p) < 6) yield;
        a.ziel = platz(a.schar.p.x, a.schar.p.y, 0.1, 1.3, false, 0.05, 0.1) || a.schar.p;
        yield* WESEN.haussperling.tun(a);
      },
      satz: 'Spatzen – immer mehrere. Bei trockenem Wetter baden sie im Staub.',
    },
    // the wagtail at the water's edge: trips along, the tail never still, a leap after a fly
    bachstelze: {
      scheu: 5,
      ruhe: [50, 120],
      seh: 14,
      start: a => {
        const p = ufer(6, 15, STREAM.WT + 0.4, STREAM.WT + 2) || platz(ich.x, ich.y, 7, 13, true);
        return p && anflug(a, p) && ((a.ziel = p), true);
      },
      *tun(a) {
        const wippe = () => (a.o.schwanz = Math.sin(a.zeit * 21) * (Math.sin(a.zeit * 2.3) > -0.5 ? 0.42 : 0.08));
        a.immer = wippe;
        yield* flieg(a, a.ziel.x, a.ziel.y, boden(a.ziel.x, a.ziel.y), { bogen: 1.6 });
        for (let n = 0; n < 30; n++) {
          const w = a.az * RAD + rnd(-1.3, 1.3),
            d = rnd(0.3, 1.6);
          yield* geh(a, a.x + Math.sin(w) * d, a.y + Math.cos(w) * d, 1.25, { dreh: 900 });
          a.o.kopf = rnd(-0.6, 0.6);
          yield* warte(a, rnd(0.3, 1.4));
          if (Math.random() < 0.3) yield* warte(a, 0.12, () => (a.o.pick = 0.9));
          a.o.pick = 0;
          if (Math.random() < 0.08 && L.el > 5) {
            const x = a.x,
              y = a.y;
            yield* flieg(a, x + 0.25, y + 0.2, a.z + 0.7, { v: 3, hub: 0 });
            yield* flieg(a, x + 0.5, y + 0.1, boden(x + 0.5, y + 0.1), { v: 3, hub: 0 });
          }
          if (Math.random() < 0.1) GTTON.play('zilipp', a.x, a.y);
        }
        yield* insGruen(a, { bogen: 1.6 });
      },
      *flucht(a) {
        GTTON.play('zilipp', a.x, a.y);
        const p = ufer(12, 24, STREAM.WT + 0.4, STREAM.WT + 2);
        if (p && !a.fluchten) {
          a.fluchten = 1;
          a.ziel = p;
          return yield* WESEN.bachstelze.tun(a);
        }
        yield* insGruen(a, { bogen: 1.6, v: 8 });
      },
      satz: 'Eine Bachstelze: der lange Schwanz wippt immerzu.',
    },
    // the dipper on its stone in the brook: bobs, puts its head under, goes in and comes up a little further
    wasseramsel: {
      scheu: 6,
      ruhe: [90, 200],
      seh: 18,
      start: a => {
        const p = bachpunkt(7, 18, rnd(-0.25, 0.25));
        if (!p) return false;
        a.ziel = p;
        const q = bachpunkt(18, 40, 0) || p;
        setz(a, { x: q.x, y: q.y, z: STREAM.WZ + 0.5 });
        return true;
      },
      *tun(a) {
        const nass = STREAM.WZ - 0.012;
        yield* flieg(a, a.ziel.x, a.ziel.y, nass, { v: 9, hub: 0.1 });
        a.imBach = true;
        for (let n = 0; n < 14; n++) {
          kopf(a);
          const s = 1 + Math.floor(Math.random() * 3);
          yield* warte(a, s * 0.75, (u, t) => (a.o.wipp = Math.pow(Math.max(0, Math.sin((t / 0.75) * TAU)), 2) * 1.7));
          a.o.wipp = 0;
          if (Math.random() < 0.55) {
            yield* warte(a, 0.7, () => (a.o.pick = 0.85));
            a.o.pick = 0;
          }
          if (Math.random() < 0.35) {
            const t = STREAM.loc(a.x, a.y)[0] + rnd(-1.4, 1.4),
              z = STREAM.wpt(t, STREAM.cOff(t) + rnd(-0.22, 0.22)),
              x0 = a.x,
              y0 = a.y;
            if (!STREAM.quer(t, 0.8)) {
              GTTON.play('tropf', a.x, a.y);
              yield* warte(a, 0.35, u => (a.z = nass - u * 0.24));
              a.unter = true;
              yield* warte(a, rnd(1.6, 3.4), u => {
                a.x = x0 + (z[0] - x0) * u;
                a.y = y0 + (z[1] - y0) * u;
              });
              a.unter = false;
              GTTON.play('tropf', a.x, a.y);
              yield* warte(a, 0.3, u => (a.z = nass - 0.24 * (1 - u)));
              S.stat.tauch = (S.stat.tauch || 0) + 1;
            }
          }
        }
        yield* WESEN.wasseramsel.flucht(a);
      },
      *flucht(a) {
        a.unter = false;
        a.o.pick = a.o.wipp = 0;
        GTTON.play('zrit', a.x, a.y);
        const t = STREAM.loc(a.x, a.y)[0],
          s = t > STREAM.loc(ich.x, ich.y)[0] ? 1 : -1;
        for (let k = 1; k < 7; k++) {
          const tt = clamp(t + s * k * 5, STREAM.tLim[0] + 1, STREAM.tLim[1] - 1),
            p = STREAM.wpt(tt, STREAM.cOff(tt));
          yield* flieg(a, p[0], p[1], STREAM.quer(tt, 1) ? 0.6 : STREAM.WZ + 0.35, { v: 10, hub: 0 });
        }
        a.fort = true;
      },
      satz: 'Eine Wasseramsel! Sie knickst auf ihrem Platz im Bach und läuft unter Wasser weiter.',
    },
    // the kingfisher: a whistle, and a blue streak along the brook
    eisvogel: {
      scheu: 0,
      ruhe: [240, 600],
      seh: 24,
      start: a => {
        if (Math.abs(STREAM.across(ich.x, ich.y)) > 20) return false;
        const t = STREAM.loc(ich.x, ich.y)[0];
        a.rtg = Math.random() < 0.5 ? 1 : -1;
        a.tt = clamp(t - a.rtg * 24, STREAM.tLim[0] + 1, STREAM.tLim[1] - 1);
        const p = STREAM.wpt(a.tt, STREAM.cOff(a.tt));
        setz(a, { x: p[0], y: p[1], z: STREAM.WZ + 0.8 });
        return true;
      },
      *tun(a) {
        GTTON.play('pfiff', a.x, a.y);
        yield* warte(a, 0.8);
        for (let k = 0; k < 24; k++) {
          a.tt += a.rtg * 2;
          if (a.tt < STREAM.tLim[0] + 1 || a.tt > STREAM.tLim[1] - 1) break;
          const p = STREAM.wpt(a.tt, STREAM.cOff(a.tt));
          yield* flieg(a, p[0], p[1], STREAM.quer(a.tt, 1.5) ? 1 : STREAM.WZ + 0.75, { v: 11, hub: 0 });
          if (k === 9) GTTON.play('pfiff', a.x, a.y);
        }
        a.fort = true;
      },
      satz: 'Ein Eisvogel – nur ein blauer Blitz über dem Bach.',
    },
    // the squirrel: down the trunk head first in jerks, bounds over the grass, sits up; in autumn it buries a nut and pats the earth
    eichhoernchen: {
      scheu: 6,
      ruhe: [70, 160],
      seh: 20,
      fertig: () => ({ dunkel: Math.random() < 0.35, winter: L.m <= 3 || L.m >= 9 }),
      start: a => {
        const T = U.baum.filter(t => weit(t) > 7 && weit(t) < 24 && t.h > 5 && inP(t.x, t.y, U.grenze));
        if (!T.length) return false;
        const V2 = T.filter(t => sieht(t.x, t.y, 2)),
          t = wahl(V2.length ? V2 : T);
        amStamm(a, t, Math.atan2(t.y - ich.y, t.x - ich.x), hinauf(t, Math.min(4.6, t.h * 0.5)), -1);
        return true;
      },
      *tun(a) {
        let t = a.stamm.t;
        yield* klettern(a, 0.35, -1);
        for (let n = 0; n < 7; n++) {
          a.stamm = null;
          a.hoch = false;
          const p = platz(t.x, t.y, 1.5, 6, false, 0.2, 0.12);
          if (p) {
            yield* geh(a, p.x, p.y, 2.3, { dreh: 600, schwank: 22 });
            a.o.zuck = Math.random() < 0.4 ? 1 : 0;
            yield* warte(a, rnd(0.6, 1.4), () => (a.o.lausch = 1));
            a.o.lausch = 0;
            if (L.m >= 7 && L.m <= 10 && Math.random() < 0.6) {
              // digging in quick strokes, the nut in, earth over it, patted down
              yield* warte(a, rnd(1.6, 2.6), () => (a.o.grab = 1));
              if (weit(a) < 8) GTTON.play('raschel', a.x, a.y);
              yield* warte(a, 0.5, () => (a.o.grab = 0.4));
              a.o.grab = 0;
              S.stat.nuss = (S.stat.nuss || 0) + 1;
            } else
              yield* warte(a, rnd(2, 6), (u, s) => {
                a.o.sitz = 1;
                a.o.nick = Math.sin(s * 22) * 0.05;
              });
            a.o.sitz = a.o.nick = a.o.zuck = 0;
          }
          if (Math.random() < 0.25) break;
        }
        yield* aufBaum(a);
      },
      *flucht(a) {
        a.o.sitz = a.o.grab = a.o.lausch = 0;
        if (a.stamm) {
          // round to the far side, scolding, and up
          GTTON.play('keckern', a.x, a.y);
          yield* klettern(a, hinauf(a.stamm.t, 5.4), 1, true);
          a.fort = true;
          return;
        }
        yield* aufBaum(a, 4.2);
      },
      satz: 'Ein Eichhörnchen! Am Stamm bleibt es immer auf der Seite, die man nicht sieht.',
    },
    // the hedgehog: along the hedge with its nose down, breathing loudly; near a person it is a ball
    igel: {
      scheu: 2.3,
      ruhe: [60, 160],
      seh: 8,
      start: a => {
        const v = versteck(4.5, 12, /hecke|laub|holz/, null, 0.14) || versteck(4.5, 12, null, null, 0.14);
        if (!v) return false;
        setz(a, v);
        return true;
      },
      *tun(a) {
        a.o.kugel = 0;
        for (let n = 0; n < 40; n++) {
          // from cover to cover, now and then across the lawn
          const v = Math.random() < 0.55 ? versteck(2.5, 16, null, { x: a.x, y: a.y, r: 5 }, 0.14) : null,
            p = v || platz(a.x, a.y, 1, 4, false, 0.2, 0.14);
          if (p) yield* geh(a, p.x, p.y, rnd(0.16, 0.3), { dreh: 140, schwank: 24, nah: 0.2, jedes: schnauf });
          yield* warte(a, rnd(1.2, 4), (u, t) => {
            a.o.nick = 0.45 + Math.sin(t * 5) * 0.12;
            a.o.schnupper = 1;
            a.o.kopf = Math.sin(t * 1.3) * 0.5;
            schnauf(a);
          });
          a.o.nick = a.o.kopf = a.o.schnupper = 0;
        }
        a.fort = true;
      },
      *flucht(a) {
        GTTON.play('fauch', a.x, a.y);
        a.o.nick = a.o.kopf = 0;
        S.stat.kugel = (S.stat.kugel || 0) + 1;
        let ruhig = 0;
        // a ball as long as one stands over it; it waits a while longer than one would think
        while (ruhig < 6) {
          a.v = 0;
          a.o.kugel = 1;
          ruhig = weit(a) > 2.8 || ich.still > 7 ? ruhig + a.dt : 0;
          yield;
        }
        a.o.kugel = 0.3;
        yield* warte(a, 1.6, () => (a.o.schnupper = 1));
        a.mut = a.zeit + 14; // it has got used to the one who stands there
        yield* WESEN.igel.tun(a);
      },
      satz: 'Ein Igel! Er schnauft auf Käferjagd an der Hecke entlang. Kommt man zu nah, rollt er sich ein.',
    },
    // the mouse: a dart from cover to cover, a pause with the whiskers going
    maus: {
      scheu: 2.6,
      ruhe: [50, 140],
      seh: 6,
      start: a => {
        const v = versteck(3, 9, /kompost|holz|laub|stein/, null, 0.04) || versteck(3, 9, /wand|hecke/, null, 0.04);
        if (!v) return false;
        setz(a, v);
        a.bau = v;
        return true;
      },
      *tun(a) {
        for (let n = 0; n < 16; n++) {
          const v = versteck(2.6, 12, null, { x: a.bau.x, y: a.bau.y, r: 3.2 }, 0.04);
          if (v) {
            yield* geh(a, v.x, v.y, 1.6, { dreh: 900, schwank: 16 });
            if (Math.random() < 0.3) GTTON.play('raschel', a.x, a.y, 0.6);
          }
          const s = Math.random() < 0.5 ? 1 : 0;
          yield* warte(a, rnd(0.8, 3.5), (u, t) => {
            a.o.sitz = s;
            a.o.nick = Math.sin(t * 24) * 0.05;
            a.o.schnupper = 1;
          });
          a.o.sitz = 0;
        }
        yield* geh(a, a.bau.x, a.bau.y, 1.6, { dreh: 900 });
        a.fort = true;
      },
      *flucht(a) {
        a.o.sitz = 0;
        GTTON.play('raschel', a.x, a.y);
        const v = versteck(3, 14, null, { x: a.x, y: a.y, r: 4 }) || a.bau;
        yield* geh(a, v.x, v.y, 2.6, { dreh: 1200 });
        a.fort = true;
      },
      satz: 'Eine Waldmaus huscht an der Deckung entlang – große Ohren, große Augen.',
    },
    // the neighbour's cat: in through the fence, along the beds, sits and watches; lies in the sun; to someone who keeps still she comes
    katze: {
      scheu: 0,
      ruhe: [120, 300],
      seh: 26,
      start: a => {
        const v = versteck(10, 26, /rand|hecke/) || versteck(8, 26);
        if (!v) return false;
        setz(a, v);
        return true;
      },
      *tun(a) {
        for (let n = 0; n < 9; n++) {
          const zutraulich = ich.still > 3 && Math.random() < 0.55,
            p = zutraulich ? platz(ich.x, ich.y, 1.1, 1.8) : platz((a.x + ich.x) / 2, (a.y + ich.y) / 2, 2.5, 9);
          if (!p) continue;
          a.o.schwanzHoch = zutraulich ? 1 : 0;
          yield* geh(a, p.x, p.y, 0.72, { dreh: 150, zug: 1.5, nah: 0.25 });
          a.o.schwanzHoch = 0;
          if (zutraulich && Math.random() < 0.7) GTTON.play('miau', a.x, a.y);
          const sonne = L.el > 14 && L.wolken < 0.6 && L.temp > 8,
            // a warm board stack, the bench, the wood pile: up there, if its top is broad and level enough for her
            auf =
              !zutraulich && Math.random() < 0.45
                ? sitzplatz(a.x, a.y, 0.4, 7, /bretter|bank|tisch|holz|hochbeet|kompost|deck|sitzplatz|stein/, 1.25)
                : null,
            oben = auf && eben(auf) ? auf : null;
          if (oben) {
            const w = azZu(a, oben.x, oben.y) * RAD,
              d = Math.max(0, hyp(oben.x - a.x, oben.y - a.y) - 0.9);
            yield* geh(a, a.x + Math.sin(w) * d, a.y + Math.cos(w) * d, 0.8, { dreh: 200, zug: 2, nah: 0.2 });
            yield* satz2(a, oben.x, oben.y, oben.z);
            a.sitzt = oben.q;
          }
          const wie = sonne && Math.random() < (oben ? 0.8 : 0.5) ? 'lieg' : 'sitz';
          yield* warte(a, wie === 'lieg' ? rnd(14, 34) : rnd(6, 16), (u, t) => {
            a.o[wie] = u < 0.96 ? 1 : 0;
            // she looks at whoever moves: a small one first, then the walker
            const b = naechst(
                S.live.filter(q => q !== a && !q.unter),
                a.x,
                a.y,
                9
              ),
              z = b || (weit(a) < 9 ? ich : null),
              w = z ? ((azZu(a, z.x, z.y) - a.az + 540) % 360) - 180 : Math.sin(t * 0.4) * 50;
            a.o.kopf = clamp(-w * RAD, -1.1, 1.1);
            a.o.nick = z ? 0.1 : 0;
            a.o.zuck = b ? 1 : 0;
          });
          a.o[wie] = 0;
          a.o.kopf = a.o.nick = a.o.zuck = 0;
          yield* warte(a, 0.7);
          if (a.hoch) {
            const u = platz(a.x, a.y, 0.7, 1.6, false, 0.1);
            if (u) yield* satz2(a, u.x, u.y, boden(u.x, u.y));
          }
        }
        const v = versteck(8, 40, /rand|hecke/);
        if (v) yield* geh(a, v.x, v.y, 0.8, { dreh: 150, nah: 0.3 });
        a.fort = true;
      },
      *flucht(a) {
        a.o.sitz = a.o.lieg = 0;
        if (a.hoch) {
          const u = platz(a.x, a.y, 0.7, 1.8, false, 0.1);
          if (u) yield* satz2(a, u.x, u.y, boden(u.x, u.y));
        }
        const v =
          versteck(7, 40, null, { x: a.x + (a.x - ich.x) * 2, y: a.y + (a.y - ich.y) * 2, r: 9 }) || versteck(7, 40);
        if (v) yield* geh(a, v.x, v.y, 4, { dreh: 400 });
        yield* WESEN.katze.tun(a);
      },
      satz: 'Nachbars Katze auf ihrer Runde. Wer still stehen bleibt, zu dem kommt sie.',
    },
    // frogs at the edge of pond and brook: sit, breathe, wait – and one long leap with a plop
    frosch: {
      scheu: 2.1,
      ruhe: [40, 110],
      seh: 6,
      start: a => {
        const p = wasserrand(2.6, 13, a.id === 'teichfrosch' ? 'teich' : null);
        if (!p) return false;
        setz(a, p);
        a.wasser = p;
        a.az = p.az + rnd(-50, 50);
        a.hoch = true;
        return true;
      },
      *tun(a) {
        const teich = a.id === 'teichfrosch',
          konzert = teich ? L.el < 6 && L.m >= 3 && L.m <= 6 : L.m === 2 || (L.m === 3 && L.doy < 105);
        for (let n = 0; n < 16; n++) {
          yield* warte(a, rnd(2, 6));
          if (konzert && Math.random() < 0.75) {
            for (let k = 1 + Math.floor(Math.random() * 3); k > 0; k--) {
              GTTON.play(teich ? 'quak' : 'knurr', a.x, a.y);
              yield* warte(
                a,
                teich ? 0.5 : 0.8,
                u => (a.o.kehle = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (teich ? 1 : 0.6))
              );
              a.o.kehle = 0;
              yield* warte(a, rnd(0.15, 0.5));
            }
          } else if (Math.random() < 0.35) {
            const z = a.az + rnd(-60, 60);
            yield* warte(a, 0.5, () => drehe(a, z, 160));
          }
        }
        yield* WESEN.frosch.flucht(a);
      },
      *flucht(a) {
        const w = a.wasser,
          p0 = [a.x, a.y, a.z],
          az = azZu(a, w.wx, w.wy);
        a.o.kehle = 0;
        yield* warte(a, 0.12, () => drehe(a, az, 2000));
        a.az = az;
        yield* warte(a, 0.36, u => {
          a.o.sprung = 1;
          a.x = p0[0] + (w.wx - p0[0]) * u;
          a.y = p0[1] + (w.wy - p0[1]) * u;
          a.z = p0[2] + (w.wz - p0[2]) * u + Math.sin(Math.PI * u) * 0.26;
        });
        GTTON.play('plumps', a.x, a.y);
        S.stat.plumps = (S.stat.plumps || 0) + 1;
        ring(a.x, a.y, w.wz);
        yield* warte(a, 0.16, u => (a.z = w.wz - u * 0.14));
        a.unter = true;
        yield* warte(a, 1.6);
        a.fort = true;
      },
      satz: 'Ein Grasfrosch – der dunkle Fleck hinter dem Auge verrät ihn. Plumps, weg ist er.',
    },
    teichfrosch: {
      wie: 'frosch',
      seh: 8,
      satz: 'Ein Teichfrosch. An warmen Abenden im Mai quakt er mit zwei Schallblasen.',
    },
    // the toad on foot
    kroete: {
      scheu: 0,
      ruhe: [70, 180],
      seh: 6,
      start: a => {
        const v =
          hart(2.5, 8) ||
          versteck(3, 10, /holz|laub|stein|kompost|hecke/, null, 0.05) ||
          versteck(3, 10, null, null, 0.05);
        if (!v) return false;
        setz(a, v);
        return true;
      },
      *tun(a) {
        for (let n = 0; n < 14; n++) {
          if (weit(a) > 1.4) {
            const p = platz(a.x, a.y, 0.4, 1.6, false, 0.1, 0.05);
            // (she keeps to the short grass and the paving, where one sees her)
            if (p && gras(p.x, p.y) < gras(a.x, a.y) + 0.04) yield* geh(a, p.x, p.y, 0.07, { dreh: 70, schwank: 10 });
          }
          yield* warte(a, rnd(2, 7));
        }
        a.fort = true;
      },
      satz: 'Eine Erdkröte. Sie springt nicht, sie geht – jede Nacht ihre Runde auf Schneckenjagd.',
    },
    // the newt hanging in the water: up for a breath, a slow stroke, still again
    molch: {
      scheu: 0,
      ruhe: [50, 120],
      seh: 4.5,
      start: a => {
        const T = U.ding.filter(q => q.tags.includes('teich') && weit(q) < 12 && q.root);
        let b = null;
        // (on open water, where one sees it from the bank: the nearest places first)
        for (const q of T)
          for (const p of GTORT.offen(q, 5)) {
            const d = weit(p);
            if (d > 1 && d < 9 && (!b || d < b.d) && sieht(p.x, p.y)) b = { q, p, d };
          }
        if (!b) return false;
        a.teich = b.q;
        setz(a, { x: b.p.x, y: b.p.y, z: b.p.z + 0.003 });
        a.wz = b.p.z + 0.003;
        a.platt = 0.3;
        a.hoch = true;
        return true;
      },
      *tun(a) {
        a.o.schwimm = 1;
        for (let n = 0; n < 16; n++) {
          const L = GTORT.offen(a.teich, 2).filter(p => hyp(p.x - a.x, p.y - a.y) > 0.05),
            p = L.length
              ? L.reduce((b, q) =>
                  hyp(q.x - a.x, q.y - a.y) < hyp(b.x - a.x, b.y - a.y) !== Math.random() < 0.3 ? q : b
                )
              : a,
            d = Math.min(0.9, hyp(p.x - a.x, p.y - a.y)),
            e = azZu(a, p.x, p.y) * RAD;
          if (d > 0.05)
            yield* geh(a, a.x + Math.sin(e) * d, a.y + Math.cos(e) * d, 0.12, { dreh: 110, durch: true, nah: 0.04 });
          a.o.schwimm = 0;
          yield* warte(a, rnd(2, 6));
          a.o.schwimm = 1;
        }
        yield* warte(a, 0.8, u => (a.z = a.wz - u * 0.02));
        a.unter = true;
        a.fort = true;
      },
      satz: 'Ein Bergmolch, von oben gesehen: blaugrau, der Bauch leuchtend orange.',
    },
    // lizard and slow-worm on warm stone
    eidechse: {
      scheu: 2.2,
      ruhe: [50, 130],
      seh: 6,
      fertig: () => ({ weib: Math.random() < 0.5 }),
      start: a => {
        const M = U.ding.filter(q => q.tags.some(t => t === 'stein' || t === 'holz') && weit(q) < 12 && weit(q) > 2),
          q = M.length ? wahl(M) : null,
          p = q && safe(() => GTORT.warte(q), null);
        if (p) {
          setz(a, p);
          a.auf = q;
          a.hoch = true;
          a.bau = welt(q, q.hx * (Math.random() < 0.5 ? 1 : -1) * 0.95, q.hy * 0.9);
          return true;
        }
        const v = hart(2.6, 9) || versteck(3, 10, /wand/, null, 0.03);
        if (!v) return false;
        setz(a, v);
        const u = naechst(U.versteck, v.x, v.y, 6) || v;
        a.bau = [u.x, u.y];
        return true;
      },
      *tun(a) {
        for (let n = 0; n < 14; n++) {
          yield* warte(a, rnd(2.5, 9), (u, t) => {
            a.o.hoch = 1;
            a.o.kopf = Math.sin(Math.floor(t * 0.9) * 2.4) * 0.5;
          });
          a.o.hoch = 0;
          let p = null;
          if (a.auf) {
            const q = a.auf,
              l = rnd(0.25, 1.1) * (Math.random() < 0.5 ? 1 : -1),
              lx = clamp((a.x - q.x) * q.s + (a.y - q.y) * q.c + l, -q.hx * 0.92, q.hx * 0.92),
              ly = rnd(-0.6, 0.6) * q.hy,
              e = welt(q, lx, ly),
              h = safe(() => GTORT.oben(q.root, e[0], e[1]), null);
            if (h && Math.abs(h.z - a.z) < 0.14) p = { x: e[0], y: e[1] };
          } else p = platz(a.x, a.y, 0.2, 1.3, false, 0.05, 0.03);
          // in darts: a hand's breadth, a stop, another
          if (p) {
            const x = a.x,
              y = a.y;
            for (let k = 1; k <= 3; k++) {
              yield* geh(a, x + ((p.x - x) * k) / 3, y + ((p.y - y) * k) / 3, 0.9, {
                dreh: 700,
                zug: 14,
                nah: 0.03,
                durch: !!a.auf,
              });
              yield* warte(a, rnd(0.1, 0.5));
            }
          }
        }
        a.fort = true;
      },
      *flucht(a) {
        a.o.hoch = 0;
        GTTON.play('raschel', a.x, a.y, 0.8);
        yield* geh(a, a.bau[0], a.bau[1], 2.4, { dreh: 1500, zug: 30, nah: 0.08, durch: !!a.auf });
        // over the edge and into a joint
        const z = a.z;
        a.auf = null;
        yield* warte(a, 0.15, u => (a.z = z - u * 0.12));
        a.fort = a.unter = true;
      },
      satz: 'Eine Zauneidechse wärmt sich auf dem Stein. Eine Fuge, und sie ist verschwunden.',
    },
    blindschleiche: {
      scheu: 0,
      ruhe: [90, 220],
      seh: 5,
      start: a => {
        const v =
          hart(2.5, 8) ||
          versteck(3, 9, /kompost|laub|stein|holz|hecke/, null, 0.03) ||
          versteck(3, 9, null, null, 0.03);
        if (!v) return false;
        setz(a, v);
        return true;
      },
      *tun(a) {
        for (let n = 0; n < 8; n++) {
          const p = platz(a.x, a.y, 0.6, 2, false, 0.05, 0.03);
          if (p) yield* geh(a, p.x, p.y, 0.11, { dreh: 60, schwank: 14, nah: 0.15 });
          yield* warte(a, rnd(2, 6));
        }
        a.fort = true;
      },
      satz: 'Eine Blindschleiche – keine Schlange, sondern eine Eidechse ohne Beine. Sie frisst Nacktschnecken.',
    },
    // snails: a millimetre a second, the feelers feeling; touched by a shadow they draw in
    schnecke: {
      scheu: 0,
      ruhe: [30, 90],
      seh: 3.6,
      fertig: (i, a) => ({ spur: aufStein(a) }),
      start: a => {
        const p = hart(1.4, 7) || versteck(1.4, 7, null, null, 0.03);
        if (!p) return false;
        setz(a, p);
        return true;
      },
      *tun(a) {
        for (let n = 0; n < 30; n++) {
          const w = a.az * RAD + rnd(-0.5, 0.5);
          yield* geh(a, a.x + Math.sin(w) * 0.05, a.y + Math.cos(w) * 0.05, 0.0013, { dreh: 5, nah: 0.01, zug: 1 });
          yield* warte(a, rnd(1, 5), () => (a.o.rein = weit(a) < 0.55 && ich.v > 0.2 ? 1 : 0));
          while (weit(a) < 0.6 && ich.still < 3) {
            a.o.rein = 1;
            yield;
          }
          a.o.rein = 0;
        }
        a.fort = true;
      },
      satz: 'Eine Weinbergschnecke nach dem Regen; hinter ihr glänzt die Spur.',
    },
    baenderschnecke: {
      wie: 'schnecke',
      fertig: (i, a) => ({ rosa: Math.random() < 0.35, ohne: Math.random() < 0.25, spur: aufStein(a) }),
      seh: 2.8,
      satz: 'Eine Bänderschnecke – kaum zwei Häuser sind gleich gestreift.',
    },
    // the bat: narrow loops round a lamp, over the pond, over one's head
    fledermaus: {
      scheu: 0,
      ruhe: [40, 100],
      seh: 13,
      start: a => {
        // round a lamp that burns – there the moths are –, else over the pond, else overhead
        const w = U.ding.filter(q => (q.tags.includes('lampe') || q.tags.includes('teich')) && weit(q) < 20),
          b = lampen(20),
          m = b.length ? wahl(b) : w.length ? wahl(w) : platz(ich.x, ich.y, 3, 7, true) || ich;
        // (a lamp hangs on a wall: her circle lies in front of it, where most of it is free of houses)
        a.m = { x: m.x, y: m.y, lampe: b.includes(m) };
        for (let k = 0, n0 = -1; k < 13; k++) {
          const w = (k / 12) * TAU,
            d = k ? 3.4 : 0,
            c = [m.x + Math.sin(w) * d, m.y + Math.cos(w) * d];
          let n = 0;
          for (let i = 0; i < 8; i++)
            if (!imHaus(c[0] + Math.sin(i * 0.785) * 3.6, c[1] + Math.cos(i * 0.785) * 3.6)) n++;
          if (n > n0) {
            n0 = n;
            a.m.x = c[0];
            a.m.y = c[1];
          }
        }
        setz(a, { x: m.x + 16, y: m.y + 9, z: boden(m.x, m.y) + 5 });
        return true;
      },
      *tun(a) {
        a.luft = true;
        const f1 = rnd(0.75, 0.95),
          f2 = rnd(1.15, 1.45),
          ph = rnd(0, 6);
        for (let t = 0; t < 55; t += a.dt) {
          const e = clamp(t / 3, 0, 1),
            R = (a.m.lampe ? 3.1 : 4.6) + (a.m.lampe ? 1.2 : 2) * Math.sin(t * 0.23),
            x = a.m.x + Math.sin(t * f1 + ph) * R + Math.sin(t * 3.7) * 0.5,
            y = a.m.y + Math.sin(t * f2) * R + Math.cos(t * 4.3) * 0.45,
            z = boden(a.m.x, a.m.y) + 3.4 + Math.sin(t * 0.9) * 1.1 + Math.sin(t * 5.1) * 0.22,
            nx = a.x + (x - a.x) * Math.min(1, a.dt * (1 + e * 9)),
            ny = a.y + (y - a.y) * Math.min(1, a.dt * (1 + e * 9)),
            alt = a.az;
          drehe(a, azZu(a, nx, ny), 720);
          a.o.neig = clamp((((a.az - alt + 540) % 360) - 180) / Math.max(a.dt, 0.01) / 360, -0.9, 0.9);
          a.x = nx;
          a.y = ny;
          // (over a roof, never through it)
          a.z += ((imHaus(a.x, a.y) ? Math.max(z, boden(a.m.x, a.m.y) + 5.2) : z) - a.z) * Math.min(1, a.dt * 5);
          yield;
        }
        yield* flieg(a, a.x + 26, a.y + 18, a.z + 4, { v: 7 });
        a.fort = true;
      },
      satz: 'Eine Zwergfledermaus jagt Mücken – bis zu tausend in einer Nacht.',
    },
  };
  for (const id in WESEN) if (WESEN[id].wie) WESEN[id] = Object.assign({}, WESEN[WESEN[id].wie], WESEN[id]);
  // the hedgehog breathes loudly
  function schnauf(a) {
    a.sndT = (a.sndT ?? 1) - a.dt;
    if (a.sndT > 0) return;
    a.sndT = rnd(2.2, 6);
    if (weit(a) < 9) GTTON.play(Math.random() < 0.7 ? 'schnauf' : 'raschel', a.x, a.y);
  }
  // along the trunk to the height h1, in jerks and a spiral; weg: keeping the trunk between itself and the walker
  function* klettern(a, h1, auf, weg) {
    const q = a.stamm;
    if (!q) return;
    while (Math.abs(q.h - h1) > 0.08) {
      const s = rnd(0.35, 1),
        d = Math.sign(h1 - q.h),
        dr = rnd(-0.9, 0.9);
      for (let t = 0; t < s && (h1 - q.h) * d > 0.03; t += a.dt) {
        q.h += d * a.dt * (weg ? 2 : 1.15);
        const hin = Math.atan2(q.t.y - ich.y, q.t.x - ich.x);
        q.ang += weg ? clamp(((hin - q.ang + 3 * Math.PI) % TAU) - Math.PI, -4 * a.dt, 4 * a.dt) : dr * a.dt;
        amStamm(a, q.t, q.ang, q.h, auf);
        a.stamm = q;
        q.auf = auf;
        a.v = 1.1;
        yield;
      }
      yield* warte(a, weg ? rnd(0.05, 0.2) : rnd(0.15, 1.1), (u, t) => (a.o.zuck = Math.sin(t * 3) > 0.6 ? 1 : 0));
    }
    a.o.zuck = 0;
  }
  function* aufBaum(a, v = 2.6) {
    const t =
      naechst(
        U.baum.filter(b => b.h > 5 && weit(b) > 3 && inP(b.x, b.y, U.grenze)),
        a.x,
        a.y,
        30
      ) || naechst(U.baum, a.x, a.y, 60);
    if (!t) return void (a.fort = true);
    const w = Math.atan2(a.y - t.y, a.x - t.x);
    yield* geh(a, t.x + Math.cos(w) * (t.st + 0.12), t.y + Math.sin(w) * (t.st + 0.12), v, {
      dreh: 700,
      durch: true,
      nah: 0.15,
    });
    amStamm(a, t, w, 0.25, 1);
    yield* klettern(a, hinauf(t, Math.min(5.4, t.h * 0.55)), 1, v > 3);
    a.fort = true;
  }
  // ---------- by the water ----------
  // a point beside the brook on the garden's side: a0…a1 from its middle
  function ufer(d0, d1, a0, a1) {
    const t0 = STREAM.loc(ich.x, ich.y)[0];
    for (let k = 0; k < 30; k++) {
      const t = t0 + rnd(-d1, d1),
        p = STREAM.wpt(t, STREAM.cOff(t) + rnd(a0, a1)),
        d = hyp(p[0] - ich.x, p[1] - ich.y);
      if (d > d0 && d < d1 && frei(p[0], p[1], 0.1)) return { x: p[0], y: p[1], t };
    }
    return null;
  }
  // a place in the brook itself (a: from its middle)
  function bachpunkt(d0, d1, a) {
    const t0 = STREAM.loc(ich.x, ich.y)[0];
    for (let k = 0; k < 24; k++) {
      const t = t0 + rnd(-d1, d1);
      if (t < STREAM.tLim[0] + 16 || t > STREAM.tLim[1] - 2 || STREAM.quer(t, 1.5) || Math.abs(t - STREAM.TB) < 2.4)
        continue;
      const p = STREAM.wpt(t, STREAM.cOff(t) + a),
        d = hyp(p[0] - ich.x, p[1] - ich.y);
      if (d > d0 && d < d1) return { x: p[0], y: p[1], t };
    }
    return null;
  }
  // the edge of a pond or the brook: where one sits, and (wx, wy, wz) where one would leap in
  function wasserrand(d0, d1, nur) {
    const T = U.ding.filter(q => q.tags.includes('teich') && weit(q) < d1 + 5 && q.root);
    let b = null;
    for (let k = 0; k < 26 && T.length; k++) {
      const q = wahl(T),
        w = rnd(0, TAU),
        // the way out from the middle: over the water, then its rim of stones
        lim = Math.min(q.hx / Math.max(0.05, Math.abs(Math.cos(w))), q.hy / Math.max(0.05, Math.abs(Math.sin(w)))),
        m = GTORT.oben(q.root, q.x, q.y);
      if (!m) continue;
      let innen = null;
      for (let f = 0.55; f < 1.02; f += 0.035) {
        const p = welt(q, Math.cos(w) * lim * f, Math.sin(w) * lim * f),
          h = GTORT.oben(q.root, p[0], p[1]);
        if (!h) break;
        if (Math.abs(h.z - m.z) < 0.012) innen = p;
        else if (innen && h.z > m.z && h.z < m.z + 0.3 && h.n[2] > 0.55) {
          const d = hyp(p[0] - ich.x, p[1] - ich.y);
          if (d < d0 || d > d1) break;
          // into the water: a good leap towards the middle
          const e = hyp(q.x - p[0], q.y - p[1]) || 1,
            l = Math.min(0.75, e * 0.8),
            c = {
              x: p[0],
              y: p[1],
              z: h.z,
              wx: p[0] + ((q.x - p[0]) / e) * l,
              wy: p[1] + ((q.y - p[1]) / e) * l,
              wz: m.z,
              q,
            };
          c.az = (Math.atan2(c.wx - c.x, c.wy - c.y) * 180) / Math.PI;
          c.w = (sieht(c.x, c.y) ? 1 : 0) + Math.min(0.5, (h.z - m.z) * 3) + Math.random() * 0.4;
          if (!b || c.w > b.w) b = c;
          break;
        }
      }
      if (b && b.w > 1.3) break;
    }
    if (b || nur) return b;
    for (let k = 0; k < 20; k++) {
      const s = Math.random() < 0.75 ? 1 : -1,
        p = bachpunkt(d0, d1, s * (STREAM.WW + 0.1));
      if (!p) return null;
      const e = STREAM.wpt(p.t, STREAM.cOff(p.t) + s * 0.1);
      return {
        x: p.x,
        y: p.y,
        z: Math.max(boden(p.x, p.y), STREAM.WZ + 0.01),
        wx: e[0],
        wy: e[1],
        wz: STREAM.WZ,
        az: (Math.atan2(e[0] - p.x, e[1] - p.y) * 180) / Math.PI,
      };
    }
    return null;
  }
  // hard, bare ground where a snail is seen: paving, paths, the slab
  function hart(d0, d1) {
    let b = null;
    for (let k = 0; k < 60; k++) {
      const w = rnd(0, TAU),
        d = rnd(d0, d1),
        x = ich.x + Math.sin(w) * d,
        y = ich.y + Math.cos(w) * d;
      if (gras(x, y) > 0.012 || !inP(x, y, U.grenze) || STREAM.inDitch(x, y, 0.05) || stoesst(x, y)) continue;
      if (FOOT.some(f => inLocal(f.b, x, y, f.hx + 0.03, f.hy + 0.03, f.ox, f.oy))) continue;
      if (U.ding.some(q => !q.flach && drin(q, x, y, 0.03))) continue;
      const z = boden(x, y),
        g = KERN.ground(x, y) || 0,
        c = { x, y, z, w: (z > g + 0.02 ? 0.6 : 0) + (sieht(x, y) ? 0.5 : 0) + Math.random() * 0.4 };
      if (!b || c.w > b.w) b = c;
      if (b.w > 1.2) break;
    }
    return b;
  }
  const imHaus = (x, y) => FOOT.some(f => inLocal(f.b, x, y, f.hx + 0.5, f.hy + 0.5, f.ox, f.oy));
  // the lamps that burn outside, within r of the walker (garden/garten_in.js); not those in a house
  function lampen(r) {
    const M = [];
    for (const l of GLAMPS)
      safe(() => {
        if (!GARTEN.isOn(l.key) || !l.b || l.b.weg) return;
        const [x, y] = worldOf(l.b, l.lx, l.ly);
        if (hyp(x - ich.x, y - ich.y) < r && !FOOT.some(f => inLocal(f.b, x, y, f.hx - 0.1, f.hy - 0.1, f.ox, f.oy)))
          M.push({ x, y, z: l.z });
      }, 0);
    return M;
  }
  // paving, slab, wall: where a snail's trail shines
  const aufStein = a =>
    boden(a.x, a.y) > (KERN.ground(a.x, a.y) || 0) + 0.015 ||
    U.ding.some(q => /platten|trittsteine|terrasse/.test(q.was) && drin(q, a.x, a.y, 0));
  // ---------- coming and going ----------
  function flieh(a) {
    const W2 = WESEN[a.id];
    if (!W2.flucht || a.tut === 'flucht') return;
    S.stat.geflohen++;
    a.tut = 'flucht';
    a.immer = null;
    a.gen = W2.flucht(a);
  }
  // the one that is heard singing from a roof (audio/klang.js KLANG, once it is there: S.voegel says who sits where) is seen up there,
  // its bill open while the verse lasts
  function* singt(a) {
    const K = window.KLANG && window.KLANG.S,
      v = a.stimme,
      p0 = v.p.slice();
    a.hoch = true;
    a.az = azZu(a, ich.x, ich.y) + rnd(-70, 70);
    for (let n = 0; n < 400; n++) {
      if (!K || !K.voegel.includes(v) || hyp(v.p[0] - p0[0], v.p[1] - p0[1]) > 1) break;
      yield* warte(a, 0.12, () => {
        const an = (K.stimmen || []).some(q => q.vogel && q.art === v.art && q.bis > K.t);
        a.o.sing = an ? 1 : 0;
        if (!an && Math.random() < 0.01) kopf(a);
      });
    }
    a.o.sing = 0;
    yield* insGruen(a);
  }
  function saenger() {
    const K = window.KLANG && window.KLANG.S;
    if (!K || !Array.isArray(K.voegel) || S.live.some(a => a.stimme)) return false;
    for (const v of K.voegel) {
      if (!v.p || !WESEN[v.art] || !/amsel|rotkehlchen|meise|haussperling/.test(v.art)) continue;
      if (S.live.some(a => a.id === v.art)) continue;
      const d = hyp(v.p[0] - ich.x, v.p[1] - ich.y);
      if (d < 3 || d > 32) continue;
      const q = U.warte.find(e => drin(e, v.p[0], v.p[1], 0.6)),
        p = q && safe(() => GTORT.warte(q), null);
      if (p) return auftritt(v.art, { p, v, q });
    }
    return false;
  }
  function auftritt(id, vor) {
    const W2 = WESEN[id],
      n = vor ? 1 : Math.min(W2.zahl || 1, S.max - S.live.length),
      schar = {};
    let da = 0;
    for (let i = 0; i < n; i++) {
      const a = { id, x: 0, y: 0, z: 0, az: 0, v: 0, zeit: 0, dt: 0.016, o: {}, schar, tut: 'tun', hoch: false };
      if (vor) {
        setz(a, vor.p);
        a.stimme = vor.v;
        a.sitzt = vor.q;
      } else if (!W2.start(a, i, schar)) break;
      const E = GTREIN.A[id];
      a.A = GTKOERPER.make(E.koerper, W2.fertig ? W2.fertig(i, a) : E.variante || {});
      a.sc = rnd(0.94, 1.06);
      a.A.g.scale.setScalar(a.sc);
      a.gen = vor ? singt(a) : W2.tun(a);
      a.mut = 0;
      scene.add(a.A.g);
      S.live.push(a);
      da++;
      S.stat.gekommen++;
    }
    if (da) S.ruhe[id] = S.zeit + 1e6; // (until it has gone)
    return da > 0;
  }
  function weg(a) {
    a.A.dispose();
    S.live.splice(S.live.indexOf(a), 1);
    const r = WESEN[a.id].ruhe;
    S.ruhe[a.id] = S.zeit + rnd(r[0], r[1]);
    S.stat.gegangen++;
  }
  function leer() {
    while (S.live.length) weg(S.live[0]);
    S.ruhe = {};
  }
  // who comes next: by chance, weighted with how well hour, season, weather and garden suit it
  function wer() {
    const K = GTREIN.wer(lage(), umgebung().G).filter(
      q => !(S.ruhe[q.id] > S.zeit) && !S.live.some(a => a.id === q.id)
    );
    // some moments the garden is quieter: the fewer suit, the fewer come
    const summe = K.reduce((s, q) => s + q.p, 0),
      soll = Math.min(S.max, Math.round(1 + summe * 1.4 + (S.live.length ? 1 : 0)));
    if (S.live.length < S.max && saenger()) return;
    if (S.live.length >= soll || !K.length) return;
    if (S.zeit - S.grab.t < 60) {
      const r = K.find(q => q.id === 'rotkehlchen');
      if (r && auftritt('rotkehlchen')) return;
    }
    for (let k = 0; k < 3; k++) {
      let w = Math.random() * summe,
        q = null;
      for (q of K) if ((w -= q.p) <= 0) break;
      if (q && auftritt(q.id)) return;
      if (q) S.ruhe[q.id] = S.zeit + 8; // no place for it just now
    }
  }
  // ---------- putting it where it is ----------
  const _f = new THREE.Vector3(),
    _n = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    _m = new THREE.Matrix4();
  function zeig(a, dt) {
    const g = a.A.g,
      d = weit(a);
    a.sicht = !a.unter && (S.alle || (d < 45 && (d < 2.5 || inView(a.x, a.y, a.z + 0.1))));
    g.visible = a.sicht;
    if (!a.sicht) return;
    g.position.set(a.x, a.z, -a.y);
    if (a.stamm) {
      // on the bark: the nose along the trunk's own lean, the back away from it
      const q = a.stamm;
      _f.set(q.lx, 1, -q.ly).normalize().multiplyScalar(q.auf);
      _n.set(q.nx, 0, -q.ny);
      _n.addScaledVector(_f, -_n.dot(_f)).normalize();
      _s.crossVectors(_n, _f);
      g.quaternion.setFromRotationMatrix(_m.makeBasis(_s, _n, _f));
    } else {
      // along the slope for those that lie on it
      let kx = 0;
      if (!a.luft && !a.hoch) {
        const r = a.az * RAD,
          l = 0.12,
          z1 = boden(a.x + Math.sin(r) * l, a.y + Math.cos(r) * l),
          z0 = boden(a.x - Math.sin(r) * l, a.y - Math.cos(r) * l);
        kx = clamp(-Math.atan2(z1 - z0, 2 * l), -0.6, 0.6);
      }
      g.scale.set(a.sc, a.sc * (a.platt || 1), a.sc);
      g.rotation.set(kx, Math.PI - a.az * RAD, 0, 'YXZ');
    }
    a.A.anim(dt, a.v, a.o);
  }
  // ---------- soft shadows of all of them, and the ring a frog leaves on the water: one mesh, the neighbours' blob material ----------
  const SCH = { m: null, mat: null, pos: null };
  const RINGE = [];
  const ring = (x, y, z) => RINGE.push({ x, y, z, t: 0 });
  const N = 5 + 2 * 24; // quads: five shadows, two rings of 24
  function schatten(dt) {
    if (!SCH.m) {
      const b = BLOBS.find(q => q.m && q.m.material);
      if (!b) return;
      SCH.mat = b.m.material.clone(); // the same program
      const g = new THREE.BufferGeometry(),
        uv = new Float32Array(N * 8),
        ix = [];
      SCH.pos = new Float32Array(N * 12);
      for (let i = 0; i < N; i++) {
        uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
        ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      }
      g.setAttribute('position', new THREE.BufferAttribute(SCH.pos, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(ix);
      SCH.m = new THREE.Mesh(g, SCH.mat);
      SCH.m.frustumCulled = false;
      SCH.m.renderOrder = 1;
      SCH.m.userData.noMerge = true;
      SCH.m.name = 'tierchen schatten';
      scene.add(SCH.m);
    }
    const p = SCH.pos;
    let n = 0;
    const eck = (cx, cy, z, ax, ay, bx, by) => {
      let o = n * 12;
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const x = cx + ax * i + bx * j,
          y = cy + ay * i + by * j;
        p[o++] = x;
        p[o++] = z === null ? boden(x, y) + 0.018 : z;
        p[o++] = -y;
      }
      n++;
    };
    const el = Math.asin(clamp(sunDir.y, 0.05, 1)),
      cot = Math.min(2, Math.cos(el) / Math.sin(el)),
      h = hyp(sunDir.x, sunDir.z) || 1,
      sx = -sunDir.x / h,
      sy = sunDir.z / h;
    SCH.mat.uniforms.s.value = clamp(sun.intensity / 3.6, 0.35, 1) * 0.95;
    for (const a of S.live) {
      if (!a.sicht || a.stamm || a.imBach || a.id === 'molch' || a.z - boden(a.x, a.y) > 0.35 || n >= 5) continue;
      const r = a.az * RAD,
        l = a.A.len * 0.62 * a.sc,
        w = a.A.wid * 0.75 * a.sc,
        k = a.A.hgt * cot * 0.35;
      eck(
        a.x + sx * k,
        a.y + sy * k,
        a.hoch ? a.z + 0.006 : null,
        Math.cos(r) * w,
        -Math.sin(r) * w,
        Math.sin(r) * l,
        Math.cos(r) * l
      );
    }
    while (RINGE.length > 2) RINGE.shift();
    for (let i = RINGE.length - 1; i >= 0; i--) {
      const R = RINGE[i];
      R.t += dt;
      if (R.t > 1.5) {
        RINGE.splice(i, 1);
        continue;
      }
      const r = 0.06 + R.t * 0.42,
        b = 0.028 * (1 - R.t / 1.5);
      for (let k = 0; k < 24; k++) {
        const w = (k / 24) * TAU,
          c = Math.cos(w),
          s = Math.sin(w),
          t = r * 0.14;
        eck(R.x + c * r, R.y + s * r, R.z + 0.006, c * b, s * b, -s * t, c * t);
      }
    }
    SCH.m.visible = n > 0;
    SCH.m.geometry.setDrawRange(0, n * 6);
    SCH.m.geometry.attributes.position.needsUpdate = true;
  }
  // ---------- seen for the first time ----------
  function entdeckt(a) {
    if (a.gesehen || !a.sicht) return;
    const W2 = WESEN[a.id];
    if (weit(a) > W2.seh || !inView(a.x, a.y, a.z + 0.05)) return;
    a.schau = (a.schau || 0) + a.dt;
    if (a.schau < 0.5) return;
    a.gesehen = true;
    if (TIERE.discover('art', a.id, GTREIN.A[a.id].name, TARTEN.sourceOf(a.id)) && PLAY.think)
      PLAY.think(W2.satz, 4600);
    KERN.emit('tiere:gesehen', { art: a.id, x: a.x, y: a.y, d: Math.round(weit(a)) });
  }
  // ---------- each frame ----------
  let bereit = false,
    lx = 0,
    ly = 0;
  function takt(dt) {
    if (S.halt) return; // (tests: everything as it is, for a picture)
    if (!S.on || !bereit || !TIERE.on) return ausruhen();
    dt = Math.min(dt, 0.1);
    // only on foot, in the garden or right beside it; not in the zombie night
    if (P.mode !== 'walk' || (window.VEH && window.VEH.cur) || (window.ZSTATE && window.ZSTATE.on)) return ausruhen();
    if (hyp(P.x - LAGE.C[0], P.y + 4) > 75) {
      if (S.live.length) leer();
      GTKOERPER.leeren();
      return ausruhen();
    }
    S.wach = true;
    S.zeit += dt;
    ich.v = dt > 0 ? ich.v + (hyp(P.x - lx, P.y - ly) / dt - ich.v) * Math.min(1, dt * 8) : ich.v;
    if (hyp(P.x - lx, P.y - ly) > 3) ich.v = 0; // jumped to a place
    lx = ich.x = P.x;
    ly = ich.y = P.y;
    ich.still = ich.v < 0.15 ? ich.still + dt : 0;
    if ((S.wahlT -= dt) < 0) {
      S.wahlT = S.live.length < 2 ? 0.7 : 2.2;
      wer();
    }
    let bewegt = false;
    const katze = S.live.find(a => a.id === 'katze');
    for (const a of S.live.slice()) {
      const W2 = WESEN[a.id];
      a.dt = dt;
      a.zeit += dt;
      if (
        a.tut !== 'flucht' &&
        W2.scheu &&
        W2.flucht &&
        a.zeit > 0.6 &&
        !a.luft &&
        !(a.zeit < a.mut) &&
        !(a.mut && ich.still > 7)
      ) {
        // running frightens from further off, creeping lets one come close; a long look is not yet a threat
        const f =
          W2.scheu * (ich.v > 3.4 ? 1.5 : ich.v < 0.25 ? 0.62 : 1) * (P.stance && P.stance !== 'stand' ? 0.65 : 1);
        if (weit(a) < f || (katze && katze !== a && a.id !== 'igel' && weit(a, katze) < 3 && a.z < 1)) flieh(a);
      }
      if (a.id === 'katze' && a.tut !== 'flucht' && weit(a) < 3.2 && ich.v > 3) flieh(a);
      const r = a.gen.next();
      if (r.done && !a.fort) {
        a.tut = 'tun';
        a.gen = W2.tun(a);
      }
      if (a.tut === 'flucht' && !a.fort && a.zeit < a.mut) a.tut = 'tun';
      if (a.immer) a.immer();
      if (a.luft) a.sitzt = null;
      if (a.auf && a.v > 0.02) {
        const h = safe(() => GTORT.oben(a.auf.root, a.x, a.y), null);
        if (h && Math.abs(h.z - a.z) < 0.3) a.z += (h.z - a.z) * Math.min(1, dt * 18);
      } else if (!a.luft && !a.hoch && !a.stamm) a.z = boden(a.x, a.y);
      if (![a.x, a.y, a.z].every(Number.isFinite)) a.fort = true;
      // gone: in the leaves, in its crack, under water – or simply out of sight; one that is still seen goes on standing there a while
      if (a.fort || weit(a) > 48) {
        a.fortT = (a.fortT || 0) + dt;
        if (a.unter || a.hoch || !a.sicht || a.fortT > 0.4) {
          weg(a);
          continue;
        }
      }
      zeig(a, dt);
      entdeckt(a);
      if (a.sicht && weit(a) < 30) bewegt = true;
    }
    if (S.live.length || RINGE.length || (SCH.m && SCH.m.visible)) schatten(dt);
    if (bewegt) {
      const now = performance.now() / 1000;
      if (now - S.drawT > (RENDER.hq ? 1 / 40 : 1 / 24)) {
        S.drawT = now;
        markDirty();
      }
    }
  }
  function ausruhen() {
    if (!S.wach) return;
    S.wach = false;
    for (const a of S.live) a.A.g.visible = a.sicht = false;
    if (SCH.m) SCH.m.visible = false;
  }
  // ---------- somebody digs, plants, builds: the robin has heard it ----------
  const gegraben = d => {
    S.grab.t = S.zeit;
    S.grab.x = d && Number.isFinite(d.x) ? d.x : P.x;
    S.grab.y = d && Number.isFinite(d.y) ? d.y : P.y;
    S.ruhe.rotkehlchen = Math.min(S.ruhe.rotkehlchen || 0, S.zeit + 2);
  };
  for (const n of [
    'schau:start',
    'schau:phase',
    'gplan:gepflanzt',
    'gplan:gemulcht',
    'gg:gesetzt',
    'gg:abgelegt',
    'tierchen:graben',
  ])
    KERN.on(n, d => S.wach && gegraben(d));
  Object.assign(S, {
    lage,
    umgebung,
    lampen,
    takt,
    leer,
    // everything where it is now, drawn whatever the camera saw last (pictures)
    zeige() {
      S.alle = true;
      for (const a of S.live) zeig(a, 0.0001);
      schatten(0);
      S.alle = false;
    },
    frei: (x, y) => (umgebung(), frei(x, y)),
    // one comes now; with (x, y) it stands there at once and goes about its business (pictures, tests)
    rufe(id, x, y) {
      lage();
      umgebung();
      ich.x = lx = P.x;
      ich.y = ly = P.y;
      if (!WESEN[id]) return false;
      while (S.live.length + (WESEN[id].zahl || 1) > S.max) weg(S.live[0]);
      let ok = false;
      for (let k = 0; k < 12 && !ok; k++) ok = auftritt(id);
      if (ok && Number.isFinite(x)) {
        const a = S.live[S.live.length - 1];
        a.x = x;
        a.y = y;
        a.ziel = a.ziel ? { x, y } : a.ziel;
        if (!a.stamm) a.z = boden(x, y);
      }
      return ok;
    },
    list: () =>
      S.live.map(a => ({
        id: a.id,
        x: +a.x.toFixed(2),
        y: +a.y.toFixed(2),
        z: +a.z.toFixed(2),
        v: +a.v.toFixed(2),
        tut: a.tut,
        luft: !!a.luft,
        stamm: !!a.stamm,
        unter: !!a.unter,
        sicht: !!a.sicht,
        d: +weit(a).toFixed(1),
        tri: a.A.tri,
      })),
    state: () => ({
      live: S.live.length,
      wach: S.wach,
      stat: { ...S.stat },
      lage: lage(),
      garten: { ...umgebung().G },
      wer: GTREIN.wer(lage(), umgebung().G).map(q => [q.id, +q.p.toFixed(2)]),
      verstecke: umgebung().versteck.length,
      baeume: umgebung().baum.length,
      sitze: umgebung().warte.length,
    }),
    arten: Object.keys(WESEN),
    WESEN,
  });
  whenLoaded(() => (bereit = true));
  KERN.tick(takt, 'tiere/garten_tierchen');
  return S;
})();
window.GTIERCHEN = GTIERCHEN;
// ---------- the quiet line in the plan: whom a hedge, a pond, a heap of leaves brings (the properties of the chosen thing) ----------
(window.GGQ = window.GGQ || []).push(GG => {
  const zu = s => {
    const it = s && s.art === 'bau' && GBAU.state.items.find(q => q.id === s.id);
    return it ? GTREIN.zeile(it.typ, GTREIN.merkmale(GBAU.state.items), it.o) : null;
  };
  GG.eigenschaften.teil({
    id: 'tierchen',
    order: 13,
    fuer: s => !!zu(s),
    html: s => {
      const z = zu(s);
      return z
        ? `<p class="gt-zeile" style="margin:6px 0 2px;font-size:12.5px;line-height:1.4;opacity:.78">${z.text}</p>`
        : '';
    },
  });
});
