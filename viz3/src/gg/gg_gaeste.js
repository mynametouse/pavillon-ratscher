// ===================== natur-gaeste 6: „Gäste einladen“ – a party in one's own draft (GGGAESTE) =====================
// Falko, 22.12.2026: „Gäste und Gartenfest – bis zwölf Leute kommen, nehmen deine Wege, sitzen, grillen. Du siehst, ob Platz und Wege reichen.“ The button
// „Gäste“ of the workplace: what kind of party, how many. The garden as it is planned and as it stands becomes the grid of gbau/gb_gaeste_rein.js, the
// guests come over the bridge, the clock runs through the afternoon or the evening in a few minutes, one looks on from above, in the plan (every
// guest a dot) or walks among them. Then five findings with a mark in the plan and, where one click helps, the click. Nothing exists before the button is
// pressed and nothing stays after „Schließen“.
//   GGGAESTE.lade(fest, n, { k }) · .ende() (they all go, findings) · .gleich() (worked out to the end at once) · .weg() · .hilf(i) · .S
import * as THREE from 'three';
import { $, cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { COL } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from '../garden/stream_geo.js';
import { GSEATS } from '../garden/garten_kit.js';
import { worldOf } from '../garden/site_base.js';
import { P, floorAt, phOk, toWorld } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBGAESTE as R } from '../gbau/gb_gaeste_rein.js';
import { GBGAREGELN as B } from '../gbau/gb_gaeste_regeln.js';
import { GGGAFIG as FIG } from './gg_gaeste_fig.js';
import { GGGATON as TON } from './gg_gaeste_ton.js';
import { GGGASTIM as STIM } from './gg_gaeste_stimmung.js';
export const GGGAESTE = (() => {
  const S = {
    stand: '',
    fest: 'kaffee',
    n: 4,
    k: 1,
    F: null,
    L: [],
    figs: [],
    offen: false,
    wahl: -1,
    ms: 0,
    msMax: 0,
    welt: null,
    netzMs: 0,
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_gaeste', e);
      return d;
    }
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  // ---------------------------------------------------------------- the garden as it is ----------------------------------------------------------------
  const kreis = (x, y, r) =>
    Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.7854) * r, y + Math.sin(i * 0.7854) * r]);
  // what of the plan nobody walks into: beds, water, hedges
  const ZU =
      /gemuese|stauden|hochbeet|fruehbeet|teich|wasserlauf|hecke|beet|steingarten|kompost|quellstein|brunnen|vogelbad/,
    WEGE = /^(mulchweg|trittsteine|weg-frei|holzsteg)$/,
    PLATZ = /^(kies|platten|holzdeck|sitzplatz|pergola|sitzpavillon|feuerstelle|platz-frei)$/,
    NICHTS =
      /^(rasen|rasen-frei|kies|platten|holzdeck|platz-frei|zaun.*|.*zaun|sichtschutz|stabmatte|maschendraht|hecke.*|wildhecke|.*tor|holzlager|wassertank|kompost|sitzplatz|gartenbank|ding)$/;
  // the outline of a planned thing on the site
  function umriss(it, D) {
    if (it.o && it.o.f && Array.isArray(it.o.f.p)) {
      const U = safe(() => GBFORM.welt(it, GBFORM.umriss(it.o.f)), null);
      if (U && U.length > 2) return U.map(q => [q[0], q[1]]);
    }
    const f = D.foot;
    return GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy + (f.ver || 0)]);
  }
  function welt() {
    const T = GPLAN.site(),
      rand = T.boundary,
      kb = R.kasten(rand);
    // the way in: from the track over the bridge into the garden
    const e = STREAM.bridgeGardenEnd,
      c = STREAM.BR.c,
      l = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1,
      u = [(e[0] - c[0]) / l, (e[1] - c[1]) / l],
      zugang = [
        [c[0] - u[0] * (l + 1.2), c[1] - u[1] * (l + 1.2)],
        [c[0], c[1]],
        [e[0] + u[0] * 1.6, e[1] + u[1] * 1.6],
      ];
    const W = {
      rand,
      zugang,
      zu: [],
      zuF: null,
      teuer: [],
      wege: [],
      plaetze: [],
      sitze: [],
      orte: [],
      tisch: null,
      grill: null,
    };
    const nah = q => q[0] > kb[0] - 3 && q[0] < kb[1] + 3 && q[1] > kb[2] - 3 && q[1] < kb[3] + 3;
    // ---- the brook with its bank
    W.zuF = (x, y) => safe(() => STREAM.inDitch(x, y) && !STREAM.onBridge(x, y), false);
    // ---- the houses of today
    const haeuser = T.buildings.filter(
      b => b.foot && nah(b.foot[0]) && !(b.key === 'pavillon' && (window.PHASE | 0) < 1)
    );
    for (const b of haeuser) if (b.key !== 'carport') W.zu.push(b.foot);
    // ---- everything one bumps into: walls, fences, furniture, trunks, planned things
    for (const q of COL) {
      if (!phOk(q) || q[5] <= q[4]) continue;
      const m = toWorld(q, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2);
      if (!nah(m) || !Number.isFinite(m[0])) continue;
      const g = safe(() => KERN.ground(m[0], m[1]), 0) || 0;
      if (q[5] < g + 0.18 || q[4] > g + 1.8) continue;
      W.zu.push([toWorld(q, q[0], q[2]), toWorld(q, q[1], q[2]), toWorld(q, q[1], q[3]), toWorld(q, q[0], q[3])]);
    }
    for (const t of T.trees) W.zu.push(kreis(t[0], t[1], 0.18));
    // ---- plants of the plan that one does not walk through
    if (GPLAN.ready)
      for (const it of GPLAN.state.items) {
        const p = GPLAN.data.db.byId.get(it.id);
        if (p && !/boden|kraut|stauden|zwiebel/i.test(String(p.schicht || p.layer || '')))
          W.zu.push(kreis(it.x, it.y, 0.22));
      }
    // ---- today's paths
    T.paths.forEach((L, i) => {
      if (L.length > 1)
        W.wege.push({
          id: null,
          name: i ? 'Gartenweg' : 'Weg vom Tor',
          L,
          b: Math.max(T.pathW || 0.6, 0.6),
          art: 'heute',
        });
    });
    // ---- the plan
    for (const it of GBAU.state.items) {
      const D = safe(() => GBAU.built(it), null);
      if (!D) continue;
      const Y = GBKAT.typ(it.typ) || {},
        U = umriss(it, D),
        name = D.facts.name || Y.name || 'Ding';
      if (WEGE.test(it.typ)) {
        const o = GBKAT.opts(it.typ, it.o) || {},
          f = it.o && it.o.f;
        const L =
          f && Array.isArray(f.p)
            ? safe(() => GBFORM.welt(it, GBFORM.kurve(f.p, false, 0.5)), null)
            : [
                [-o.w / 2, 0],
                [o.w / 2, 0],
              ].map(q => GB3D.toSite(GB3D.rotOf(it), q[0], q[1]));
        if (L && L.length > 1)
          W.wege.push({
            id: it.id,
            name,
            L,
            b: f ? f.b || 1 : o.d,
            art: it.typ,
            breiter: it.typ === 'weg-frei' || it.typ === 'mulchweg',
          });
        continue;
      }
      if (/^wiese/.test(it.typ)) W.teuer.push(U);
      else if (ZU.test(it.typ)) W.zu.push(U);
      else if (D.facts.geschlossen) W.zu.push(GBREGELN.corners(it, [-D.foot.hx, D.foot.hx, -D.foot.hy, D.foot.hy]));
      if (PLATZ.test(it.typ)) W.plaetze.push({ id: it.id, name, P: U });
      const spiel =
        it.typ === 'sandkasten' || /spa(ß|ss)|spiel/i.test((Y.gruppe || '') + (D.facts.spass ? 'spass' : ''));
      if ((!NICHTS.test(it.typ) && !D.facts.linie) || spiel) {
        const f = GB3D.toSite(GB3D.rotOf(it), 0, D.foot.hy + (D.foot.ver || 0) + 0.7);
        W.orte.push({ id: it.id, name, x: f[0], y: f[1], art: it.typ, spiel, r: 3.5 });
        const o = W.orte[W.orte.length - 1];
        // (one stands in front of it and looks at it)
        o.steh = f;
        o.x = it.x;
        o.y = it.y;
        o.r = Math.hypot(D.foot.hx, D.foot.hy) + 2;
      }
      // the seats in it: what gb_innen.js knows as places to use
      const I = D.innen;
      if (I && I.raum) {
        const r = GB3D.rotOf(it),
          gz = safe(() => KERN.ground(it.x, it.y), 0) || 0;
        for (const q of safe(() => GBINNEN.nutzenR(I.raum, I.liste), []) || []) {
          if (!['sitzen', 'liegen', 'schaukeln', 'baden'].includes(q.art)) continue;
          if (I.raum.tuer) continue; // inside a closed house nobody sits at a garden party
          const [x, y] = GB3D.toSite(r, q.x, q.y);
          W.sitze.push({
            id: it.id + ':' + q.i + ':' + q.k,
            gr: 'p' + it.id,
            name,
            x,
            y,
            yaw: (((q.yaw + it.az - 90) % 360) + 360) % 360,
            z: gz + (I.raum.zf || 0),
            h: q.art === 'sitzen' ? Math.max(0.3, (q.eye || 1.21) - 0.76) : q.art === 'schaukeln' ? 0.5 : 0.42,
            art: q.art,
            feuer: it.typ === 'feuerstelle',
            bau: it.id,
            lx: q.x,
            ly: q.y,
            pivot: q.pivot || 0,
          });
        }
      }
      if (it.typ === 'grill' || (it.typ === 'ding' && I && (I.liste || []).some(q => q.d === 'grill'))) {
        const f = GBREGELN.frontDeg(it),
          t = it.typ === 'grill' && D.foot.hx > 0.7 ? GB3D.toSite(GB3D.rotOf(it), -0.3, 0) : [it.x, it.y];
        W.grill = { x: t[0], y: t[1], yaw: (f + 180) % 360, vor: D.foot.hy + 0.42, da: true };
      }
    }
    // ---- the seats of today outdoors
    for (const s of GSEATS) {
      if (!s.b || s.b.weg || s.kind === 'lie') continue;
      const [x, y] = worldOf(s.b, s.lx, s.ly);
      if (!nah([x, y]) || T.buildings.some(b => b.foot && (R.inP(b.foot, x, y) || R.zumRand(b.foot, x, y) < 0.2)))
        continue;
      W.sitze.push({
        id: 'h:' + s.key,
        gr: 'h:' + s.key,
        name: 'Bank von heute',
        x,
        y,
        yaw: (((s.b.az + (s.yaw || 0)) % 360) + 360) % 360,
        z: safe(() => KERN.ground(x, y), 0) || 0,
        h: Math.max(0.3, (s.eye || 1.2) - 0.72 - (s.eye > 1.6 ? s.eye - 1.2 : 0)),
        art: 'sitzen',
      });
    }
    // ---- worth a look today: the brook, the glass house
    const m = R.kasten(rand);
    void m;
    for (const b of haeuser)
      if (b.key === 'greenhouse' || b.key === 'holzhaus' || (b.key === 'pavillon' && (window.PHASE | 0) > 4)) {
        const q = [
          b.foot.reduce((s, p) => s + p[0], 0) / b.foot.length,
          b.foot.reduce((s, p) => s + p[1], 0) / b.foot.length,
        ];
        W.orte.push({ id: 'h:' + b.key, name: b.name, x: q[0], y: q[1], art: 'haus', r: 4.5 });
      }
    const w0 = T.paths[0];
    if (w0 && w0.length > 2) {
      // beside the bridge one looks into the water
      const q = [e[0] + u[0] * 0.9 + u[1] * 3.2, e[1] + u[1] * 0.9 - u[0] * 3.2];
      W.orte.push({ id: 'h:bach', name: 'Bach', x: q[0] - u[0] * 3, y: q[1] - u[1] * 3, steh: q, art: 'bach', r: 4 });
    }
    return W;
  }
  // where the party goes: the middle of the seats that lie together, else the first place on the way that is wide enough
  function stelle(W, N) {
    const Z = N.sitze.filter(s => s.art === 'sitzen');
    if (Z.length) {
      let best = Z[0],
        bn = -1;
      for (const s of Z) {
        const n = Z.filter(q => Math.hypot(q.x - s.x, q.y - s.y) < 6).length + (String(s.gr)[0] === 'p' ? 1.5 : 0);
        if (n > bn) {
          bn = n;
          best = s;
        }
      }
      const L = Z.filter(q => Math.hypot(q.x - best.x, q.y - best.y) < 6);
      return [L.reduce((s, q) => s + q.x, 0) / L.length, L.reduce((s, q) => s + q.y, 0) / L.length];
    }
    const L = W.wege[0] ? W.wege[0].L : W.zugang;
    return L[Math.min(L.length - 1, Math.floor(L.length * 0.6))];
  }
  const blickAz = yaw => (((yaw + 270) % 360) + 360) % 360; // a person looks at the thing's front: its az
  // the garden with what the host puts out
  function richte(fest) {
    const t0 = performance.now(),
      W = welt();
    // (somebody who looks at a thing stands in front of it if there is room)
    let N = R.netz(W);
    const m = stelle(W, N),
      frei = (bei, w, d, weg) => B.platzFuer(N, bei, w, d, weg);
    const rechteck = (x, y, az, w, d) => GBREGELN.corners({ x, y, az }, [-w / 2, w / 2, -d / 2, d / 2]);
    const P0 = { fest, tisch: null, grill: null, pfosten: [], laternen: [], m };
    const tp = frei(m, 2.2, 1.9, 1.6) || frei(m, 1.5, 1.2, 1);
    if (tp) {
      const yaw = R.azVon(tp[0] - m[0], tp[1] - m[1]); // one comes from the seats
      W.tisch = { x: tp[0], y: tp[1], yaw, vor: 0.8 };
      P0.tisch = { x: tp[0], y: tp[1], az: blickAz(yaw) };
      W.zu.push(rechteck(tp[0], tp[1], P0.tisch.az, 1.2, 0.74));
      N = R.netz(W);
    }
    if (R.FESTE[fest].grill) {
      if (!W.grill) {
        const g = frei(tp || m, 1.6, 1.9, 2.1);
        if (g) {
          const yaw = R.azVon(g[0] - (tp || m)[0], g[1] - (tp || m)[1]);
          W.grill = { x: g[0], y: g[1], yaw, vor: 0.78 };
          W.zu.push(kreis(g[0], g[1], 0.36));
          N = R.netz(W);
        }
      }
      if (W.grill) P0.grill = { x: W.grill.x, y: W.grill.y, az: blickAz(W.grill.yaw), da: !!W.grill.da };
    }
    // four poles round the place, on free ground
    const mitte = tp ? [(m[0] + tp[0]) / 2, (m[1] + tp[1]) / 2] : m,
      dreh = LAGE.az(0);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const w = (dreh * Math.PI) / 180,
        x = mitte[0] + a * 3.1 * Math.cos(w) + b * 2.7 * Math.sin(w),
        y = mitte[1] - a * 3.1 * Math.sin(w) + b * 2.7 * Math.cos(w),
        q = R.nahe(
          N,
          x,
          y,
          1.6,
          (u, v) => N.weg[N.zelle(u, v)] < 0 && P0.pfosten.every(p => Math.hypot(p[0] - u, p[1] - v) > 2.6),
          0.2
        );
      if (q) P0.pfosten.push(q);
    }
    for (const p of P0.pfosten) W.zu.push(kreis(p[0], p[1], 0.05));
    N = R.netz(W);
    for (const o of N.orte)
      if (o.steh) {
        const q = R.nahe(N, o.steh[0], o.steh[1], 1.4);
        if (q) o.zuP = q;
      }
    // the way home, a point every two metres
    const H = R.pfad(N, mitte, W.zugang[0]) || R.pfad(N, R.nahe(N, mitte[0], mitte[1], 4) || mitte, W.zugang[0]) || [];
    W.heimweg = [];
    W.heimLang = 0;
    let s = 0;
    for (let i = 0; i + 1 < H.length; i++) {
      const l = Math.hypot(H[i + 1][0] - H[i][0], H[i + 1][1] - H[i][1]);
      for (; s < l; s += 2)
        W.heimweg.push([H[i][0] + ((H[i + 1][0] - H[i][0]) * s) / l, H[i][1] + ((H[i + 1][1] - H[i][1]) * s) / l]);
      s -= l;
      W.heimLang += l;
    }
    S.netzMs = Math.round(performance.now() - t0);
    return { W, N, P0 };
  }
  // ---------------------------------------------------------------- the party ----------------------------------------------------------------
  let V0 = null, // what was before: the clock, the light
    HOLE = null;
  const boden = (x, y) => {
    const g = safe(() => KERN.ground(x, y), 0) || 0;
    return safe(() => floorAt(x, y, g + 0.05), g);
  };
  function lade(fest = S.fest, n = S.n, o = {}) {
    weg(true);
    S.fest = R.FESTE[fest] ? fest : 'kaffee';
    S.n = R.ZAHLEN.includes(n) ? n : Math.max(1, Math.min(12, n | 0));
    S.k = o.k || 1 + Math.floor(Math.random() * 1e6);
    const { W, N, P0 } = richte(S.fest);
    S.welt = W;
    S.P0 = P0;
    const d = safe(() => new Date(GPLAN.gameDay() * 864e5), new Date()),
      tag = { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() },
      auf = safe(() => GPSUN.dayLight(tag.y, tag.m, tag.d).set, 21.4) || 21.4;
    S.F = R.fest(N, { fest: S.fest, n: S.n, k: S.k, dunkel: auf * 60 + 12 });
    S.stand = 'laeuft';
    S.L = [];
    S.wahl = -1;
    S.ms = S.msMax = 0;
    if (!V0) V0 = { t: CLOCK.t, an: DN.active };
    if (!DN.active && window.GAME && GAME.setMode) safe(() => GAME.setMode('auto'));
    HOLE = Math.floor(V0.t / 1440) * 1440;
    CLOCK.t = HOLE + S.F.min;
    if (P0.tisch) safe(() => STIM.auf(Object.assign({ z: boden }, P0)));
    S.figs = [];
    FIG.lade(S.F.G, (i, f) => {
      S.figs[i] = f;
    });
    hook(true);
    // nothing chosen: no measures and no place finder over the party
    const G0 = rahmen();
    if (G0) safe(() => (G0.arm(null), G0.waehle(null)));
    // a look at the place, not from the plan's far height – unless one stands in the garden
    const G = rahmen();
    if (G && P.mode !== 'walk' && !o.still)
      safe(() => G.ansicht('vogel', { x: P0.m[0], y: P0.m[1], r: 15, fokus: null }));
    KERN.emit('gaeste:kommen', { fest: S.fest, n: S.n });
    zeichne();
    markDirty(true);
    return true;
  }
  function auswerten() {
    const F = S.F;
    if (!F) return;
    const T = GPLAN.site(),
      d = safe(() => new Date(GPLAN.gameDay() * 864e5), new Date()),
      y = d.getUTCFullYear();
    const H = safe(
      () =>
        GPSONNE.hindernisse({
          site: T,
          phase: window.PHASE | 0,
          items: GBAU.state.items,
          bau: it => GBAU.built(it),
          pflanzen: [],
          monat: 6,
        }),
      []
    );
    const sonne = (x, yy) => {
      const p = safe(() => GPSONNE.punkt(x, yy, { y, m: 6, d: 21 }, H, { z0: 0.8 }), null);
      return !!p && p.zeiten.some(z => z[0] <= 16 && z[1] >= 16);
    };
    const nachbarn = ((window.SITE || {}).neigh || []).map((P1, i) => ({
      name: 'Nachbarhaus ' + (i + 1),
      x: P1.reduce((s, p) => s + p[0], 0) / P1.length,
      y: P1.reduce((s, p) => s + p[1], 0) / P1.length,
    }));
    const lampen = GBAU.state.items
      .filter(
        it =>
          /licht|latern|lampe|leuchte|fackel/.test(it.typ) ||
          (it.typ === 'ding' && ((it.o || {}).moebel || []).some(q => (GBINNEN.ding(q.d) || {}).kat === 'licht'))
      )
      .map(it => [it.x, it.y]);
    S.L = B.befunde(F, { sonne, nachbarn, lampen });
    S.stand = 'fertig';
    S.wahl = -1;
    KERN.emit('gaeste:fertig', { fest: S.fest, n: S.n, befunde: S.L.map(q => q.k) });
    zeichne();
    markDirty(true);
  }
  // everybody goes now
  function ende() {
    if (S.stand === 'laeuft') S.F.schluss();
  }
  // worked out to the end without waiting
  function gleich() {
    if (S.stand !== 'laeuft') return;
    R.durch(S.F);
    auswerten();
  }
  function weg(still) {
    if (S.F) {
      schaukelWeg();
      feuer(false);
      FIG.weg();
      STIM.weg();
      TON.weg();
    }
    S.figs = [];
    S.F = null;
    S.welt = null;
    S.L = [];
    S.stand = '';
    S.wahl = -1;
    hook(false);
    if (V0 && !still) {
      CLOCK.t = V0.t;
      V0 = null;
      DN.update && safe(() => DN.update(true));
    }
    if (!still) zeichne();
    markDirty(true);
  }
  // ---------------- the swing swings: its ropes and seats give way to a pair of its own that hangs from the beam ----------------
  let SCHW = [];
  function schaukeln() {
    for (const s of S.F.N.sitze) {
      if (!s.pivot) continue;
      const a = s.wer === null ? null : S.F.G[s.wer],
        an = !!a && a.zust === 'schaukelt';
      s.th = 0;
      if (an) {
        if (!SCHW.some(q => q.bau === s.bau)) schaukelAn(s);
        // as wide as he has got it going, and out again before he gets off
        const L = s.pivot - s.h,
          k = Math.max(0, Math.min(1, a.t / 5, (a.tun.dauer - a.t) / 3.5));
        s.th = (a.kind ? 0.62 : 0.3) * k * k * (3 - 2 * k) * Math.sin(a.t * Math.sqrt(9.81 / L));
        s.L = L;
      }
      const q = SCHW.find(e => e.bau === s.bau),
        g = q && q.S.get(s.id);
      if (g && g.rotation.x !== s.th) g.rotation.x = s.th;
    }
  }
  function schaukelAn(s) {
    const L = GB3D.LIVE.get(s.bau);
    if (!L) return;
    const E = { bau: s.bau, weg: [], S: new Map(), G: new THREE.Group() },
      ms = GB3D.mat('stab', L.B.o),
      mm = GB3D.mat('moebel', L.B.o);
    for (const c of L.group.children)
      if (c.isMesh && c.visible && (c.material === ms || c.material === mm)) {
        c.visible = false;
        E.weg.push(c);
      }
    for (const q of S.F.N.sitze) {
      if (q.bau !== s.bau || !q.pivot) continue;
      // (the group's frame: x along the beam, y up, −z to the front)
      const g = new THREE.Group(),
        l = q.pivot - 0.5,
        teil = (geo, m) => {
          const e = new THREE.Mesh(geo, m);
          e.castShadow = e.receiveShadow = true;
          e.userData.noMerge = true;
          g.add(e);
        };
      g.position.set(q.lx, q.pivot, -q.ly);
      teil(new THREE.BoxGeometry(0.48, 0.03, 0.16).translate(0, -l - 0.015, 0), mm);
      for (const t of [-0.2, 0.2]) teil(new THREE.CylinderGeometry(0.008, 0.008, l, 5).translate(t, -l / 2, 0), ms);
      E.S.set(q.id, g);
      E.G.add(g);
    }
    L.group.add(E.G);
    SCHW.push(E);
    markDirty(true);
  }
  function schaukelWeg() {
    for (const E of SCHW) {
      for (const c of E.weg) c.visible = true;
      E.G.traverse(o => {
        if (o.isMesh) o.geometry.dispose();
      });
      if (E.G.parent) E.G.parent.remove(E.G);
    }
    SCHW = [];
  }
  // ---------------- the fire place of the plan burns from dusk on, until they have gone ----------------
  let FEUER = [];
  function feuer(an) {
    const GF = window.GGFEUER;
    if (!GF || an === FEUER.length > 0) return;
    if (!an) {
      for (const k of FEUER) {
        const q = GF.Q.get(k);
        if (q) q.rest = Math.min(q.rest, 1);
      }
      FEUER = [];
      return;
    }
    for (const it of GBAU.state.items) {
      if (it.typ !== 'feuerstelle' || !GB3D.LIVE.get(it.id)) continue;
      const k = it.id + ':0';
      safe(() => {
        if (!GF.Q.get(k))
          GF.quelle(k, { id: it.id, art: 'feuer', x: 0, y: 0, z: 0.25, flue: null, sauna: false, zuber: false, i: -1 });
        const q = GF.Q.get(k);
        if (!q.brennt) {
          q.holz = 1;
          GF.anzuenden(k);
        }
        FEUER.push(k);
      });
    }
  }
  // ---------------- a frame ----------------
  let hz = 0,
    ton = 0,
    zuPlan = 0;
  function takt(dt) {
    if (S.stand !== 'laeuft' || !(dt > 0)) return;
    const F = S.F,
      t0 = performance.now();
    F.takt(Math.min(dt, 0.25));
    CLOCK.t = HOLE + F.min;
    const wein = F.art === 'wein' ? 'wein' : F.art === 'grill' ? 'glas' : '';
    schaukeln();
    // who looks at whom: the one who speaks in one's circle
    for (const a of F.G) {
      const f = S.figs[a.i];
      if (!f) continue;
      a.schau = null;
      if (a.zust === 'sitzt' && a.tun && a.tun.s) {
        const q = F.G.find(
          b => b !== a && b.redet && b.zust === 'sitzt' && b.tun && b.tun.s && b.tun.s.gr === a.tun.s.gr
        );
        if (q) a.schau = [q.x, q.y];
      }
      if (f.naehe < 60 || (F.nr + a.i) % 5 === 0 || f.bz === undefined) f.bz = boden(a.x, a.y);
      if (a.x < -9000) continue;
      f.zeige(a, f.bz, dt, F, a.kind ? '' : wein);
    }
    FIG.schatten(S.figs);
    // the lights come on at dusk; the embers glow while somebody stands at the grill and a while after
    STIM.licht(F.min > F.dunkel - 28);
    if (F.min > F.dunkel - 28 && !FEUER.length) feuer(true);
    STIM.grillt(F.grillt !== null && F.G[F.grillt].zust === 'grillt');
    STIM.takt(dt);
    // what there is to hear
    ton += dt;
    for (const e of F.E.splice(0)) {
      const g = e.kind ? 'k' : e.g;
      if (e.art === 'lachen') TON.spiele('lachen-' + g, e.x, e.y, 0.9);
      else if (e.art === 'klirren') TON.spiele('klirren', e.x, e.y, 0.8);
      else TON.spiele(g, e.x, e.y, e.art === 'gruss' ? 1 : 0.75);
    }
    TON.takt();
    // the small card: the hour and how many are there, four times a second
    hz += dt;
    if (hz > 0.25) {
      hz = 0;
      kopf();
    }
    zuPlan += dt;
    if (P.mode === 'top' && zuPlan > 0.08) {
      zuPlan = 0;
      if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
    }
    if (P.mode !== 'walk') markDirty();
    const ms = performance.now() - t0;
    S.ms += (ms - S.ms) * 0.05;
    S.msMax = Math.max(S.msMax * 0.999, ms);
    if (F.ende) auswerten();
  }
  KERN.tick(takt, 'gg/gg_gaeste');
  // ---------------------------------------------------------------- in the plan ----------------------------------------------------------------
  const HOOK = {
    draw(pr) {
      if (!S.F || P.mode !== 'top') return '';
      let h = '';
      const p2 = (x, y) => pr(x, y, 0.06).map(v => v.toFixed(1));
      if (S.stand === 'laeuft') {
        for (const a of S.F.G) {
          if (a.zust === 'draussen' || a.zust === 'weg') continue;
          const [x, y] = p2(a.x, a.y);
          h += `<circle class="gg-gaeste-p${a.kind ? ' kind' : ''}" cx="${x}" cy="${y}" r="${a.kind ? 4 : 5.5}"/>`;
        }
        return h;
      }
      S.L.forEach((q, i) => {
        if (!q.ort) return;
        const [x, y] = p2(q.ort[0], q.ort[1]),
          e = p2(q.ort[0] + q.r, q.ort[1]),
          r = Math.max(13, Math.hypot(e[0] - x, e[1] - y));
        h += `<g class="gg-gaeste-m ${q.lv}${S.wahl === i ? ' an' : ''}"><circle class="r" cx="${x}" cy="${y}" r="${r.toFixed(1)}"/><circle class="n" cx="${x}" cy="${y}" r="10"/><text x="${x}" y="${(+y + 4).toFixed(1)}">${i + 1}</text></g>`;
      });
      return h;
    },
  };
  function hook(an) {
    const i = SITEPLAN.hooks.indexOf(HOOK);
    if (an && i < 0) SITEPLAN.hooks.push(HOOK);
    if (!an && i >= 0) SITEPLAN.hooks.splice(i, 1);
    if (SITEPLAN.S && SITEPLAN.S.on) safe(() => SITEPLAN.drawOverlay());
  }
  // ---------------------------------------------------------------- one click that helps ----------------------------------------------------------------
  function hilf(i) {
    const q = S.L[i],
      A = q && q.abhilfe;
    if (!A || q.erledigt) return false;
    const N = S.F.N,
      G = rahmen();
    let ids = [];
    const setze = () => {
      if (A.art === 'bank') {
        // three and more: a table with benches; else a garden bench, looking to where the others are
        let n = A.n;
        for (let v = 0; v < 3 && n > 0; v++) {
          const gross = n > 2,
            p = B.platzFuer(N, A.bei, gross ? 3 : 1.8, gross ? 2.6 : 1.1, gross ? 2.4 : 1.6);
          if (!p) break;
          const az = gross ? LAGE.az(90) : blickAz((R.azVon(A.bei[0] - p[0], A.bei[1] - p[1]) + 180) % 360),
            id = GBAU.add(gross ? 'sitzplatz' : 'gartenbank', p[0], p[1], { az });
          if (!id) break;
          ids.push(id);
          // (the next one not on top of it)
          for (let c = 0; c < N.zu.length; c++) {
            const m = N.mitte(c);
            if (Math.hypot(m[0] - p[0], m[1] - p[1]) < (gross ? 2.3 : 1.3)) N.zu[c] = 1;
          }
          n -= gross ? 4 : 2;
        }
      } else if (A.art === 'breiter') {
        const it = GBAU.state.items.find(e => e.id === A.id);
        if (it && it.o && it.o.f) {
          if (GBAU.setOpt(A.id, 'f', Object.assign({}, it.o.f, { b: A.b }))) ids.push(A.id);
        } else if (it && GBAU.setOpt(A.id, 'd', A.b)) ids.push(A.id);
      } else if (A.art === 'schirm' || A.art === 'tisch' || A.art === 'licht') {
        const d = A.art === 'schirm' ? 'sonnenschirm' : A.art === 'tisch' ? 'tisch-holz' : 'sturmlaterne',
          m = (GBINNEN.ding(d) || {}).mass || [0.6, 0.6, 0.6],
          o = {
            w: Math.max(0.3, Math.round((m[0] + 0.2) * 10) / 10),
            d: Math.max(0.3, Math.round((m[2] + 0.2) * 10) / 10),
            h: Math.max(0.2, Math.round(m[1] * 10) / 10),
            moebel: [{ d, x: 0, y: 0, az: 90 }],
          };
        let L;
        if (A.art === 'licht') {
          L = [];
          for (const p of A.L)
            if (L.every(q2 => Math.hypot(q2[0] - p[0], q2[1] - p[1]) > 4.5)) {
              const r = R.nahe(N, p[0], p[1], 2.2, (x, y) => N.weg[N.zelle(x, y)] < 0);
              if (r) L.push(r);
            }
          L = L.slice(0, 8);
        } else {
          const p = B.platzFuer(
            N,
            A.bei,
            A.art === 'schirm' ? 0.7 : 1.2,
            A.art === 'schirm' ? 0.7 : 1,
            A.art === 'schirm' ? 0.7 : 4
          );
          L = p ? [p] : [];
        }
        for (const p of L) {
          const id = GBAU.add('ding', p[0], p[1], { az: LAGE.az(90), o });
          if (id) ids.push(id);
        }
      }
    };
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(A.name, setze);
    else setze();
    if (!ids.length) {
      toast('Dafür ist hier kein freier Platz. Am besten selbst eine Stelle suchen.', 4200);
      return false;
    }
    q.erledigt = true;
    toast(A.name + ': erledigt. Mit „Noch einmal einladen“ zeigt sich, ob es reicht.', 4200);
    zeichne();
    return ids;
  }
  // ---------------------------------------------------------------- the window ----------------------------------------------------------------
  const IC =
    '<svg class="gg-ic" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.6" cy="5" r="2.3"/><path d="M1.5 13.5c0-2.6 1.7-4.2 4.1-4.2s4.1 1.6 4.1 4.2"/><circle cx="11.3" cy="6" r="1.8"/><path d="M11.6 9.6c1.8 0 2.9 1.2 2.9 3.2"/></svg>';
  let el = null;
  const uhr = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m) % 60).padStart(2, '0');
  function html() {
    let h = `<button type="button" class="gg-sq gg-gaeste-x" data-ga="zu" aria-label="Schließen" title="Schließen">×</button><h4>${IC}Gäste einladen</h4>`;
    if (S.stand === 'laeuft') {
      h += `<p class="gg-gaeste-lauf"><b data-ga-uhr>${uhr(S.F.min)}</b><span data-ga-da></span></p>`;
      h += '<p class="gg-leise" data-ga-was></p>';
      h += `<div class="gg-akt"><button type="button" class="gg-btn pri" data-ga="fuss">${P.mode === 'walk' ? 'Von oben zusehen' : 'Dazugehen'}</button><button type="button" class="gg-btn" data-ga="gleich" title="Das Fest zu Ende rechnen und gleich sehen, was der Garten braucht">Gleich auswerten</button>`;
      h += `<button type="button" class="gg-chip${TON.S.radio ? ' on' : ''}" data-ga="radio" aria-pressed="${TON.S.radio}">Radio</button></div>`;
      return h;
    }
    if (S.stand === 'fertig') {
      const f = R.FESTE[S.fest];
      h += `<p class="gg-leise">${esc(f.name)} mit ${S.n} Gästen – das hat sich gezeigt:</p><ol class="gg-gaeste-l">`;
      S.L.forEach((q, i) => {
        h += `<li class="${q.lv}${S.wahl === i ? ' an' : ''}"><button type="button" class="gg-gaeste-z" data-ga="zeig" data-i="${i}" title="Im Plan zeigen"><i>${i + 1}</i><span><b>${esc(q.titel)}</b>${esc(q.text)}</span></button>`;
        if (q.abhilfe)
          h += `<button type="button" class="gg-btn sm" data-ga="hilf" data-i="${i}"${q.erledigt ? ' disabled' : ''}>${q.erledigt ? 'Erledigt' : esc(q.abhilfe.name)}</button>`;
        h += '</li>';
      });
      h +=
        '</ol><div class="gg-akt"><button type="button" class="gg-btn pri" data-ga="nochmal">Noch einmal einladen</button><button type="button" class="gg-btn" data-ga="anders">Anderes Fest</button></div>';
      h +=
        '<p class="gg-fein">Lautstärke nach VDI 3770 geschätzt, Richtwerte der TA Lärm für Dörfer. Schatten für den 21. Juni gerechnet.</p>';
      return h;
    }
    h += '<h5>Was wird gefeiert?</h5><div class="gg-gaeste-r">';
    for (const k in R.FESTE)
      h += `<button type="button" class="gg-chip${S.fest === k ? ' on' : ''}" data-ga="fest" data-k="${k}" aria-pressed="${S.fest === k}">${esc(R.FESTE[k].name)}</button>`;
    h += '</div><h5>Wie viele kommen?</h5><div class="gg-gaeste-r">';
    for (const n of R.ZAHLEN)
      h += `<button type="button" class="gg-chip${S.n === n ? ' on' : ''}" data-ga="n" data-n="${n}" aria-pressed="${S.n === n}">${n}</button>`;
    const f = R.FESTE[S.fest],
      min = Math.round((f.bis - f.von) / R.TAKT / 60),
      kd = R.kinderZahl(S.fest, S.n);
    h += `</div><p class="gg-leise">${uhr(f.von)} bis ${uhr(f.bis)} Uhr, in etwa ${min} Minuten zu erleben${kd ? ` · ${kd === 1 ? 'ein Kind ist' : kd + ' Kinder sind'} dabei` : ''}. Tisch und Essen${f.grill ? ', Grill' : ''} und Lichterkette stellst du für das Fest hin, danach ist alles wieder weg.</p>`;
    h += '<div class="gg-akt"><button type="button" class="gg-btn pri" data-ga="los">Einladen</button></div>';
    return h;
  }
  function kopf() {
    if (!el || el.hidden || S.stand !== 'laeuft') return;
    const F = S.F,
      da = F.G.filter(a => a.zust !== 'draussen' && a.zust !== 'weg').length,
      set = (k, t) => {
        const e = el.querySelector('[data-ga-' + k + ']');
        if (e && e.textContent !== t) e.textContent = t;
      };
    set('uhr', uhr(F.min));
    set('da', da === F.n ? `alle ${F.n} sind da` : F.min < F.D.von + 45 ? `${da} von ${F.n} sind da` : `noch ${da} da`);
    const n = f => F.G.filter(f).length,
      T = [
        [n(a => a.zust === 'sitzt'), 'sitzen', 'sitzt'],
        [n(a => a.zust === 'steht' && a.tun && a.tun.Q), 'stehen zusammen', 'steht herum'],
        [n(a => a.zust === 'wartet'), 'stehen am Essen an', 'holt sich Essen'],
        [n(a => a.zust === 'steht' && a.tun && a.tun.ort), 'schauen sich um', 'schaut sich um'],
        [n(a => a.zust === 'boden'), 'sitzen im Gras', 'sitzt im Gras'],
        [n(a => a.kind && a.rennt), 'toben', 'tobt'],
      ].filter(q => q[0]);
    set(
      'was',
      T.map(q => q[0] + ' ' + (q[0] === 1 ? q[2] : q[1])).join(' · ') ||
        (da ? 'Sie sind unterwegs' : 'Gleich kommen die Ersten über die Brücke')
    );
  }
  function zeichne() {
    if (!el) return;
    el.hidden = !S.offen;
    if (S.offen) {
      el.innerHTML = html();
      kopf();
    }
    if (SITEPLAN.S && SITEPLAN.S.on) safe(() => SITEPLAN.drawOverlay());
    const G = rahmen();
    if (G && G.neu) G.neu();
  }
  function make() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'gggaeste';
    el.className = 'gg-pan';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Gäste einladen');
    ($('stage') || document.body).appendChild(el);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ga]');
      if (!b) return;
      e.stopPropagation();
      const k = b.dataset.ga;
      if (k === 'zu') schalte(false);
      else if (k === 'fest') S.fest = b.dataset.k;
      else if (k === 'n') S.n = +b.dataset.n;
      else if (k === 'los') lade();
      else if (k === 'nochmal') lade(S.fest, S.n, { k: S.k });
      else if (k === 'anders') weg();
      else if (k === 'gleich') gleich();
      else if (k === 'radio') radio();
      else if (k === 'fuss') dazu();
      else if (k === 'zeig') zeig(+b.dataset.i);
      else if (k === 'hilf') hilf(+b.dataset.i);
      if (['fest', 'n', 'radio', 'fuss'].includes(k)) zeichne();
      if (b.blur) b.blur();
    });
  }
  function radio() {
    const t = S.P0 && S.P0.tisch;
    TON.radio(!TON.S.radio, t ? t.x : 0, t ? t.y : 0, S.fest === 'wein' ? 'gymnopedie' : 'mapleleaf');
  }
  // among them: a few steps from the place, looking at it
  function dazu() {
    const G = rahmen(),
      m = S.P0 && S.P0.m;
    if (!G || !m) return;
    if (P.mode === 'walk') return void G.ansicht('vogel', { x: m[0], y: m[1], r: 15, fokus: null });
    const N = S.F.N;
    let q = null;
    for (const r of [6, 5, 4, 7.5]) {
      q = R.nahe(
        N,
        m[0] + (cam.position.x - m[0] > 0 ? 1 : -1) * r * 0.7,
        m[1] + (-cam.position.z - m[1] > 0 ? 1 : -1) * r * 0.7,
        2,
        (x, y) => R.gerade(N, [x, y], R.nahe(N, m[0], m[1], 3) || m),
        0.4
      );
      if (q) break;
    }
    if (!q) q = R.nahe(N, m[0], m[1], 6, null, 0.4) || m;
    G.ansicht('fuss', { x: q[0], y: q[1], yaw: R.azVon(m[0] - q[0], m[1] - q[1]), fokus: null });
  }
  function zeig(i) {
    const q = S.L[i],
      G = rahmen();
    S.wahl = S.wahl === i ? -1 : i;
    zeichne();
    if (G && q && q.ort && S.wahl === i) G.ansicht('plan', { x: q.ort[0], y: q.ort[1], fokus: null });
  }
  function schalte(v = !S.offen) {
    if (v) make();
    S.offen = !!v;
    if (!v) weg();
    zeichne();
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'gaeste',
        order: 32,
        html: () => IC + '<span>Gäste</span>',
        klick: () => schalte(),
        an: () => S.offen,
      });
    if (GG.taste)
      GG.taste('escape', () => (S.stand === 'laeuft' ? false : (schalte(false), true)), {
        wenn: () => S.offen,
        fenster: 'gggaeste',
      });
  });
  KERN.on('gg:modus', d => {
    if (!(d && d.on) && (S.offen || S.F)) schalte(false);
  });
  KERN.on('gg:ansicht', () => {
    if (S.offen && S.stand === 'laeuft') setTimeout(zeichne, 60);
  });
  // another draft: the party belongs to the garden it was in
  KERN.on('gbau:entwurf', () => {
    if (S.F) weg();
  });
  return { S, lade, ende, gleich, weg, hilf, zeig, schalte, dazu, radio, welt, richte, takt, html, FIG, TON, STIM };
})();
window.GGGAESTE = GGGAESTE;
