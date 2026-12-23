// ===================== echt-bauen „mitbau“: build it yourself, on foot, together with the others (GGMIT) =====================
// Falko, 22.12.2026: „… wie z.B. die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück … umsetzen“; clicked:
// „Selbst mitbauen“. One stands on the site as Falko, Christoph or Sarah (whoever one plays) and builds the plan step by step: the step says
// what comes next, one goes to the stack, E takes the part up, a translucent copy shows where it belongs, E sets it; with E the work itself is
// done (screws, spade, spirit level …) while a bar fills – or as one of the small games of skill (GGLEBEN.probe). The three others help: they
// take the other end of what is heavy and do the rest of many like parts at the same time. N leaves something to them.
//   GGMIT.starte(S, { schritt, host, punkt })   GGMIT.takt(dt)   GGMIT.ende()     called by gg/gg_schau.js, S = its state (S.B the stage)
//   GGMIT.stand(B's place) → the step one got to (kept in pav-mitbau-v1)
// The places to stand, the hands, the paths and the stacks are those of the film (gg_schau_buch.js, gg_schau_rein.js); here is only what a
// free player adds: units of work that people share, somebody walking at the other end of a beam, the parts as walls and floors to walk on.
// The walking, the button E and the camera are the game's own. The own figure (AVATAR) walks; for carrying and working the builder's figure
// of the same person takes its place (gg/gg_hand.js). Frame: the building's, x right, y to the front, z up (metres); compass degrees.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, plain } from '../core/assets.js';
import { COL, WALK } from '../core/geo.js';
import { MOTION } from '../render/render.js';
import { P as ICH, rebuildGrids } from '../game/walkable.js';
import { CAM3, setView3 } from '../game/player.js';
import { AVATAR } from '../game/avatar.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGSCHREIN as R } from './gg_schau_rein.js';
import { GGSCHBUCH as Q } from './gg_schau_buch.js';
import { GGSCHUI as UI } from './gg_schau_ui.js';
export const GGMIT = (() => {
  const { RAD, clamp, glatt, EINS, LEUTE, azVon, dreh, mischQ, norm2 } = R;
  const WER = { m: 0, c: 1, f: 2 }; // AVATAR.kind → the person of the plan
  const GEHT = 1.9, // m/s: the others walk, carry, hurry
    TRAEGT = 1.35;
  const TUN = {
    halten: 'Festhalten',
    schrauben: 'Schrauben',
    haemmern: 'Nageln',
    saegen: 'Zusägen',
    bohren: 'Vorbohren',
    messen: 'Nachmessen',
    wasserwaage: 'Wasserwaage anlegen',
    graben: 'Graben',
    schaufeln: 'Schaufeln',
    stampfen: 'Verdichten',
    mischen: 'Anmischen',
    giessen: 'Einfüllen',
    streichen: 'Streichen',
    abziehen: 'Glatt abziehen',
    klopfen: 'Festklopfen',
    schneiden: 'Zuschneiden',
    schauen: 'Prüfen',
    setzen: 'Setzen',
    legen: 'Legen',
    holen: 'Nehmen',
  };
  const ZIEL = 'M8 2v9M4.5 7.8 8 11.5l3.5-3.7'; // the arrow of the marker, pointing down
  let M = null,
    GMAT = null;
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_mitbau', e);
      return d;
    }
  };
  // ---------------------------------------------------------------- how far one got, per building ----------------------------------------------------------------
  const KEY = 'pav-mitbau-v1';
  const ok = v =>
    !!v &&
    v.v === 1 &&
    !!v.b &&
    typeof v.b === 'object' &&
    Object.values(v.b).every(i => Number.isInteger(i) && i >= 0 && i < 1000);
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Echt bauen: selbst bauen, bis wohin', kind: 'json', def: { v: 1, b: {} }, check: ok });
  const name = it => `${it.typ || it.t}@${it.x.toFixed(1)},${it.y.toFixed(1)}`;
  const stand = it => (it ? SAVE.get(KEY).b[name(it)] | 0 : 0);
  function merke(it, i) {
    const v = SAVE.get(KEY),
      k = name(it);
    if (i > 0) v.b[k] = i;
    else delete v.b[k];
    const L = Object.keys(v.b);
    if (L.length > 40) delete v.b[L[0]];
    SAVE.set(KEY, v);
  }
  // ---------------------------------------------------------------- a step as units of work ----------------------------------------------------------------
  // Units of the same group are done side by side by whoever is free; a group begins when the one before it is through.
  //   { art: 'teil' | 'griff' | 'guss' | 'nimm', ids, g, zwei, gr, stand: 'offen' | 'dran' | 'fertig', trupp: [w, w2], ph, t, k }
  function einheiten(P, i) {
    const A = Q.aufgaben(P, i),
      J = [],
      s = P.W.schritte[i];
    let gr = -1,
      v = null;
    const neu = (q, mit) => {
      if (!mit) gr++;
      J.push(
        Object.assign(
          {
            gr,
            nr: J.length,
            stand: 'offen',
            ph: 'hin',
            t: 0,
            k: 0,
            ids: [],
            trupp: [],
            zwei: false,
            Z: null,
            X: null,
            g: null,
          },
          q
        )
      );
    };
    // a frame that lies is raised first, by everybody
    if (s.richtet && s.richtet.teile.some(id => P.lieg.has(id))) neu({ art: 'richten', L: s.richtet }, false);
    for (const o of A.O) {
      const gleich = !!v && v.art === o.art && !!o.ids && Q.gleichartig(P, v.ids[0], o.ids[0]) && !!v.zwei === !!o.zwei;
      if (o.art === 'teil') neu({ art: 'teil', ids: o.ids.slice(), zwei: !!o.zwei }, gleich);
      else if (o.art === 'griff') {
        neu({ art: 'griff', g: o.g, teil: o.teil, zeigt: o.zeigt }, false);
        for (const e of o.mit) neu({ art: 'griff', g: e.g, teil: e.nach, zeigt: e.zeigt }, true);
      } else o.ids.forEach((id, k) => neu({ art: o.art, ids: [id], g: o.g }, k > 0 || gleich));
      v = o;
    }
    return { J, zeige: A.zeige, tilge: A.tilge, gezeigt: 0 };
  }
  // a part as it lies or stands in this step: its measure, its turn
  const jetztM = id => R.masseJetzt(M.P, id, M.i);
  // ---------------------------------------------------------------- places ----------------------------------------------------------------
  const ohneMich = w => M.DA.filter(a => a.w !== w);
  // before the stack, at the part's place; two at its two ends; not where somebody else is at it
  function stapelPlatz(u) {
    const X = u.X[0],
      p = M.P.pose.get(X.id),
      q = p.stapel;
    if (!q) return u.trupp.map(w => ({ x: M.A[w].x, y: M.A[w].y, az: M.A[w].az }));
    const bei = v => {
      const s = q.stell0(v, 0.42);
      return { x: s[0], y: s[1], az: q.az };
    };
    if (!u.zwei) {
      const v0 = clamp(p.u, -q.w / 2, q.w / 2);
      let best = null;
      for (const d of [0, 0.75, -0.75, 1.4, -1.4]) {
        const z = bei(v0 + d);
        if (d && Math.abs(v0 + d) > q.w / 2 + 0.4) continue;
        if (!best) best = z;
        if (!ohneMich(u.trupp[0]).some(a => Math.hypot((a.ziel || a).x - z.x, (a.ziel || a).y - z.y) < 0.6)) return [z];
      }
      return [best];
    }
    const h = Q.halb(X.m, X.art);
    return [bei(p.u + h), bei(p.u - h)];
  }
  function ortVon(u) {
    const D = M.B.D.orte,
      o = u.art === 'griff' ? D.get(u.g) : D.get(u.art + ':' + u.ids[0]);
    if (o) return o;
    // the film has no place for it: beside the thing
    const c = u.ids.length ? M.P.M.get(u.ids[0]).c : (u.g && u.g.an) || [0, 0, 0.8],
      z = R.freieZelle(M.F, c[0], c[1], 14),
      q = z >= 0 ? R.mitteVon(M.P.G, z) : [c[0], c[1] + 0.6];
    return { Z: [{ x: q[0], y: q[1], az: azVon(c[0] - q[0], c[1] - q[1]) }], an: c };
  }
  function setzPlatz(u) {
    const id = u.ids[u.k],
      o = M.B.D.orte.get('setz:' + id),
      m = jetztM(id),
      Z = o ? o.Z.map(q => ({ x: q.x, y: q.y, az: q.az })) : ortVon({ art: 'teil', ids: [id] }).Z.slice();
    if (u.zwei && Z.length < 2) {
      // the other end: mirrored at the part's middle
      const x = 2 * m.c[0] - Z[0].x,
        y = 2 * m.c[1] - Z[0].y,
        k = R.freieZelle(M.F, x, y, 14),
        q = k >= 0 ? R.mitteVon(M.P.G, k) : [x, y];
      Z.push({ x: q[0], y: q[1], az: azVon(m.c[0] - q[0], m.c[1] - q[1]) });
    }
    u.vor = (o && o.X && o.X.vor) || [0, 0, 0.18];
    u.seite = (o && o.X && o.X.seite) || 1;
    return u.zwei ? Z.slice(0, 2) : Z.slice(0, 1);
  }
  // ---------------------------------------------------------------- the people ----------------------------------------------------------------
  const _p = [0, 0],
    _v = [0, 0, 0],
    _w = [0, 0, 0],
    _q = [0, 0, 0, 1];
  // one of the others walks to q; → is he there?
  function gehe(a, q, v, dt) {
    if (!a.ziel || Math.hypot(a.ziel.x - q.x, a.ziel.y - q.y) > 0.05) {
      const p = R.pfad(M.F, [a.x, a.y], [q.x, q.y], ohneMich(a.w));
      a.weg = R.wegAus(p.p);
      a.s = 0;
      a.ziel = { x: q.x, y: q.y };
    }
    const rest = a.weg.L - a.s;
    if (rest < 0.03) {
      a.geht = false;
      a.v = 0;
      const d = dreh(a.az, q.az);
      a.az += d * Math.min(1, dt * 7);
      return Math.abs(d) < 14;
    }
    a.v = Math.min(a.v + 4 * dt, v * M.eile, Math.sqrt(2 * 2.4 * rest) + 0.12);
    a.s = Math.min(a.weg.L, a.s + a.v * dt);
    R.aufWeg(a.weg, a.s, _p);
    a.x = _p[0];
    a.y = _p[1];
    R.aufWeg(a.weg, Math.min(a.weg.L, a.s + 0.3), _p);
    if (Math.hypot(_p[0] - a.x, _p[1] - a.y) > 0.04)
      a.az += dreh(a.az, azVon(_p[0] - a.x, _p[1] - a.y)) * Math.min(1, dt * 8);
    a.geht = true;
    return false;
  }
  // somebody glides the last step to his place while he works there
  function rueck(a, q, dt) {
    const k = Math.min(1, dt * 9);
    if (a.ich) {
      const w = M.B.zuOrt(q.x, q.y);
      ICH.x += (w[0] - ICH.x) * k;
      ICH.y += (w[1] - ICH.y) * k;
      ICH.body += dreh(ICH.body, M.B.azOrt(q.az)) * k;
      ichLies();
    } else {
      a.x += (q.x - a.x) * k;
      a.y += (q.y - a.y) * k;
      a.az += dreh(a.az, q.az) * k;
      a.ziel = null;
    }
    a.geht = false;
  }
  function ichLies() {
    const a = M.A[M.ich],
      q = M.B.vonOrt(ICH.x, ICH.y);
    a.x = q[0];
    a.y = q[1];
    a.z = ICH.feet - M.B.gz;
    a.az = ICH.body - M.B.ort.az + 90;
    a.geht = ICH.speed > 0.08;
  }
  // who holds the other end follows like a trailer
  function folgt(u) {
    const a = M.A[u.trupp[0]],
      b = M.A[u.trupp[1]],
      L = 2 * Q.halb(u.X[0].m, u.X[0].art);
    let dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy);
    if (d < 0.05) {
      dx = -Math.sin(a.az * RAD);
      dy = -Math.cos(a.az * RAD);
      d = 1;
    }
    const x = a.x + (dx / d) * L,
      y = a.y + (dy / d) * L;
    b.geht = Math.hypot(x - b.x, y - b.y) > 0.002;
    b.x = x;
    b.y = y;
    b.az = azVon(a.x - x, a.y - y);
    b.ziel = null;
    // the first one looks ahead or back to the other, never across
    const vor = azVon(a.x - x, a.y - y);
    a.az = Math.abs(dreh(vor, a.az)) < 100 ? vor : vor + 180;
  }
  // ---------------------------------------------------------------- parts in the hands ----------------------------------------------------------------
  function setzeTeil(id, m, q, s = 1, da = true) {
    let o = M.B.S.teile.get(id);
    if (!o) M.B.S.teile.set(id, (o = { id, m: [0, 0, 0], q: [0, 0, 0, 1], s: 1, da: true }));
    for (let i = 0; i < 3; i++) o.m[i] = m[i];
    for (let i = 0; i < 4; i++) o.q[i] = q[i];
    o.s = s;
    o.da = da;
    M.B.Z.setze(id, o.m, o.q, s, da);
    return o;
  }
  const _C = { x: 0, y: 0, z: 0, h: 1.8, f: [0, 1] };
  function trupp(u) {
    const a = M.A[u.trupp[0]];
    if (u.trupp.length < 2 || !u.zwei) {
      _C.x = a.x;
      _C.y = a.y;
      _C.z = a.z;
      _C.h = LEUTE[a.w].h;
      _C.f[0] = Math.sin(a.az * RAD);
      _C.f[1] = Math.cos(a.az * RAD);
      return _C;
    }
    const b = M.A[u.trupp[1]],
      d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    _C.x = (a.x + b.x) / 2;
    _C.y = (a.y + b.y) / 2;
    _C.z = (a.z + b.z) / 2;
    _C.h = (LEUTE[a.w].h + LEUTE[b.w].h) / 2;
    _C.f[0] = (a.x - b.x) / d;
    _C.f[1] = (a.y - b.y) / d;
    return _C;
  }
  function last(u) {
    const Z = u.Zs || (u.Zs = setzPlatz(u)),
      f = u.zwei ? norm2(Z[0].x - Z[1].x, Z[0].y - Z[1].y) : [Math.sin(Z[0].az * RAD), Math.cos(Z[0].az * RAD)];
    u.X = Q.buendel(
      u.ids.map(id => ({
        id,
        m: M.P.M.get(id),
        z: jetztM(id),
        leute: u.trupp,
        art: Q.tragart(M.P.M.get(id), u.zwei),
        seite: u.seite,
        i: null,
        n: 1,
        sp: 0,
        zl: 0,
        q0: EINS,
        vz: null,
      }))
    );
    for (const X of u.X) Q.vorzeichen(X, f);
  }
  // the parts still in the hands where they are carried
  function trage(u, ab = u.k) {
    const C = trupp(u);
    for (let j = ab; j < u.X.length; j++) setzeTeil(u.X[j].id, Q.trageLage(u.X[j], C, _v), Q.trageQ(u.X[j], C.f));
  }
  // ---------------------------------------------------------------- one unit goes on ----------------------------------------------------------------
  function phase(u, ph) {
    u.ph = ph;
    u.t = 0;
    u.da = 0;
    u.warm = u.lauf = false;
    if (ph === 'heben') {
      const C = trupp(u);
      for (const X of u.X) X.q0 = Q.wendeNah(X.m.a, M.P.pose.get(X.id).q, Q.trageQ(X, C.f));
      u.dauer = u.X.length > 1 ? 1.3 : 0.95;
      klang(u, 'holen', M.P.pose.get(u.X[0].id).m, u.X[0].id);
    }
    if (ph === 'trage') u.Zs = setzPlatz(u);
    if (ph === 'setze') {
      const X = u.X[u.k],
        o = M.B.S.teile.get(X.id);
      u.m0 = o.m.slice();
      u.q0 = o.q.slice();
      u.q1 = Q.wendeNah(X.m.a, X.z.q || EINS, u.q0);
      u.dauer = u.k || u.nr > 8 ? 0.85 : 1.1;
      tausche(u);
      klang(u, setzArt(u), X.z.c, X.id);
    }
    if (u.trupp[0] === M.ich) M.ui.auf();
  }
  // of two people at the ends of a part each goes to the end he is nearer to
  function tausche(u) {
    if (!u.zwei || u.trupp.length < 2) return;
    const [a, b] = u.trupp.map(w => M.A[w]),
      Z = u.Zs,
      d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    if (d(a, Z[1]) + d(b, Z[0]) < d(a, Z[0]) + d(b, Z[1])) Z.reverse();
  }
  const setzArt = u => {
    const o = M.B.D.griffe.find(g => g.teil === u.ids[u.k] && (g.art === 'setzen' || g.art === 'legen'));
    return o ? o.art : 'setzen';
  };
  // the grip a person makes now, as the stage shows it: { art, an, n, teil, a, b, wer }
  function griff(u, w, art, an, teil, dauer) {
    const a = M.A[w];
    return { art, an, n: norm2(a.x - an[0], a.y - an[1]), teil: teil || null, a: 0, b: dauer, wer: w };
  }
  // … and as it is heard: the beginning
  function klang(u, art, an, teil) {
    u.G = { art, an: an.slice(), teil: teil || null, a: 0, b: u.dauer || 2, wer: u.trupp[0] };
    M.B.griffTakt(u.G, 0, 1e-3, 1);
  }
  // does c carry b (boxes): right under it, with a common footprint
  const traegt = (c, b) =>
    Math.abs(c[5] - b[4]) < 0.035 &&
    Math.min(b[1], c[1]) - Math.max(b[0], c[0]) > 0.012 &&
    Math.min(b[3], c[3]) - Math.max(b[2], c[2]) > 0.012;
  // how many parts that are still on their way must stand before the part id of the unit u
  function fehltNoch(u, id, nurDran) {
    const b = jetztM(id).box;
    let n = 0;
    for (const v of M.J) {
      if (
        v === u ||
        v.gr !== u.gr ||
        v.nr >= u.nr ||
        v.stand === 'fertig' ||
        v.art !== 'teil' ||
        (nurDran && v.stand !== 'dran')
      )
        continue;
      for (let j = v.k; j < v.ids.length; j++) if (traegt(jetztM(v.ids[j]).box, b)) n++;
    }
    return n;
  }
  // a part is set when what carries it stands
  const darf = u => fehltNoch(u, u.ids[u.k]) === 0;
  function sitzt(id) {
    const m = jetztM(id);
    setzeTeil(id, m.c, m.q || EINS);
    M.gesetzt.add(id);
    R.dazu(M.P, M.F, id, M.i);
    M.B.sitzt(id);
    M.wand = true;
    markDirty(true);
  }
  function fertig(u) {
    if (u.stand === 'fertig') return;
    u.stand = 'fertig';
    if (u.zeigt) sitzt(u.zeigt);
    if (u.art === 'nimm')
      for (const id of u.ids) {
        const p = M.P.pose.get(id),
          m = M.P.M.get(id);
        M.weg.add(id);
        if (p && p.stapel && m.lager !== 'klein' && !p.verdeckt) setzeTeil(id, p.m, p.q);
        else setzeTeil(id, m.c, EINS, 1, false);
        M.wand = true;
      }
    for (const w of u.trupp) {
      M.A[w].u = null;
      M.A[w].frei = 0;
    }
    if (M.mein === u) M.mein = null;
    // what comes and goes with the work: strings, heaps, a bed of gravel
    const n = M.J.length,
      k = M.J.filter(q => q.stand === 'fertig').length;
    schreite(k / n);
    M.ui.auf();
    verteile();
  }
  function schreite(k) {
    const S = M.still;
    const n = S.zeige.length + S.tilge.length;
    for (; S.gezeigt < Math.floor(k * n + 1e-6); S.gezeigt++) {
      const j = S.gezeigt,
        id = j < S.zeige.length ? S.zeige[j] : S.tilge[j - S.zeige.length];
      M.wachs.push({ id, t: 0, auf: j < S.zeige.length });
    }
  }
  // parts nobody carries grow or go within a moment
  function wachse(dt) {
    for (let j = M.wachs.length - 1; j >= 0; j--) {
      const e = M.wachs[j],
        m = M.P.M.get(e.id);
      e.t += dt / 0.8;
      const k = glatt(clamp(e.t, 0, 1));
      setzeTeil(e.id, m.c, EINS, e.auf ? Math.max(0.01, k) : Math.max(0.01, 1 - k), e.auf ? true : k < 0.99);
      if (e.t >= 1) {
        if (e.auf) {
          M.gesetzt.add(e.id);
          R.dazu(M.P, M.F, e.id, M.i);
        } else M.weg.add(e.id);
        M.wand = true;
        M.wachs.splice(j, 1);
        markDirty(true);
      }
    }
  }
  // everything of this unit at once (left to the others, a step skipped)
  function erledige(u) {
    if (u.stand === 'fertig') return;
    if (u.art === 'teil') for (let j = u.k; j < u.ids.length; j++) sitzt(u.ids[j]);
    else if (u.art === 'guss') sitzt(u.ids[0]);
    else if (u.art === 'richten') hochDamit(u, 1);
    fertig(u);
  }
  // the frame of the unit u is up by the share k
  function hochDamit(u, k) {
    for (const id of u.L.teile) {
      const z = M.P.M.has(id) && R.lage(M.P, id, M.i, k);
      if (z) setzeTeil(id, z.m, z.q);
    }
    if (k >= 1) M.wand = M.auf = true;
  }
  // who does what next: I first, then whoever is free; the units of a group side by side
  function verteile() {
    if (M.verteilt) return; // (called from inside)
    M.verteilt = true;
    for (;;) {
      const G = M.J.filter(u => u.gr === M.gr);
      if (G.some(u => u.stand !== 'fertig')) break;
      M.gr++;
      if (M.gr > (M.J.length ? M.J[M.J.length - 1].gr : -1)) {
        M.verteilt = false;
        return void schrittFertig();
      }
    }
    // the first that is open – better one that waits for nobody
    const offen = () => {
        const L = M.J.filter(u => u.gr === M.gr && u.stand === 'offen');
        return L.find(u => u.art !== 'teil' || !fehltNoch(u, u.ids[0])) || L[0];
      },
      frei = () => M.DA.filter(a => !a.ich && !a.u),
      nimm = (u, L) => {
        u.stand = 'dran';
        u.trupp = L.map(a => a.w);
        for (const a of L) {
          a.u = u;
          a.ziel = null;
        }
        if (u.art === 'teil') {
          last(u);
          u.Z = stapelPlatz(u);
        } else if (u.art === 'richten') {
          u.halt = M.DA.length < 3; // natur-trupp: in two goes, a trestle between
          u.dauer = Q.HOCH * (u.halt ? 1.75 : 1);
          u.an = u.Z[0].von.an;
        } else {
          const o = ortVon(u);
          u.Z = o.Z;
          u.an = o.an || u.g.an;
          u.dauer =
            clamp((u.g && u.g.dauer ? u.g.dauer : Q.DAUER[artVon(u)] || 2.5) * 0.85, 1.6, 4.6) *
            (u.art === 'nimm' ? 0.5 : 1);
        }
        phase(u, 'hin');
      },
      naechste = (L, u) => {
        // who is nearest to the work
        const c = u.ids.length ? M.P.pose.get(u.ids[0]).m : (u.g && u.g.an) || [0, 0, 0];
        return L.sort((a, b) => Math.hypot(a.x - c[0], a.y - c[1]) - Math.hypot(b.x - c[0], b.y - c[1]))[0];
      };
    if (!M.mein) {
      const u = offen();
      if (u && u.art === 'richten') {
        // everybody at the upper edge, I where it is nearest for me
        const o = M.B.D.orte.get('richten'),
          a = M.A[M.ich],
          Z = o.Z.slice().sort(
            (p, q) => Math.hypot(p.von.x - a.x, p.von.y - a.y) - Math.hypot(q.von.x - a.x, q.von.y - a.y)
          );
        if (frei().length === M.DA.length - 1) {
          u.R = o.R;
          u.Z = Z;
          M.mein = u;
          nimm(u, [a, ...frei()].slice(0, Z.length));
        }
      } else if (u) {
        const a = M.A[M.ich],
          L = [a],
          zu2 = u.zwei || (u.art === 'griff' && u.g.mit != null);
        const h = zu2 ? naechste(frei(), u) : null;
        if (h) L.push(h);
        if (h || !u.zwei) {
          M.mein = u;
          nimm(u, L);
        }
      }
    }
    for (;;) {
      const L = frei(),
        u = offen();
      if (!u || !L.length || u.art === 'richten' || (u.zwei && L.length < 2) || (u.zwei && !M.mein)) break;
      // (one fetches while the other sets; a third would only stand and wait)
      if (u.art === 'teil' && fehltNoch(u, u.ids[0], true) > 6) break;
      const a = naechste(L, u);
      nimm(
        u,
        u.zwei
          ? [
              a,
              naechste(
                L.filter(q => q !== a),
                u
              ),
            ]
          : [a]
      );
    }
    M.verteilt = false;
    M.ui.auf();
  }
  const artVon = u =>
    u.art === 'richten'
      ? 'halten'
      : u.art === 'nimm'
        ? 'holen'
        : u.art === 'guss'
          ? (M.B.D.orte.get('guss:' + u.ids[0]) || {}).art || u.g.art || 'schaufeln'
          : u.g.art;
  // the work itself at the share k of its time
  function arbeite(u, k) {
    if (u.art === 'guss') {
      const m = M.P.M.get(u.ids[0]),
        s = glatt(clamp((k - 0.1) / 0.85, 0, 1));
      setzeTeil(u.ids[0], m.c, EINS, Math.max(0.001, s), s > 0.002);
    } else if (u.art === 'nimm') {
      const a = M.A[u.trupp[0]],
        m = M.P.M.get(u.ids[0]),
        g = glatt(clamp((k - 0.3) / 0.6, 0, 1));
      _v[0] = m.c[0] + (a.x - m.c[0]) * g * 0.8;
      _v[1] = m.c[1] + (a.y - m.c[1]) * g * 0.8;
      _v[2] = m.c[2] + (1 - m.c[2]) * g;
      setzeTeil(u.ids[0], _v, EINS, 1, g < 0.98);
    }
  }
  const _s = { an: [0, 0, 0], x: 0, y: 0, az: 0 };
  // everybody raises the frame
  function takteRichten(u, dt) {
    if (u.ph === 'hin') {
      u.bereit = true;
      u.trupp.forEach((w, k) => {
        if (k && !gehe(M.A[w], u.Z[k].von, GEHT, dt)) u.bereit = false;
      });
      return;
    }
    const kt = clamp(u.t / u.dauer, 0, 1),
      k = Q.hub(kt, u.halt),
      D = M.B.D;
    hochDamit(u, Math.min(k, 0.999));
    if (D.hoch) M.B.hilfen(D.hoch.a + (D.hoch.b - D.hoch.a) * kt);
    u.trupp.forEach((w, j) => rueck(M.A[w], Q.schiebt(u.R, u.Z[j].t, k, _s), dt));
    // (one is carried along by the work: the place where one began goes with it)
    const h = window.PLAY && window.PLAY.hold;
    if (h) {
      h.x = ICH.x;
      h.y = ICH.y;
    }
  }
  function takteEinheit(u, dt) {
    if (u.art === 'richten') return takteRichten(u, dt);
    const a = M.A[u.trupp[0]],
      b = u.trupp.length > 1 ? M.A[u.trupp[1]] : null,
      ich = a.ich;
    if (u.ph === 'hin') {
      const da = ich || gehe(a, u.Z[0], GEHT, dt),
        db = !b || gehe(b, u.Z[1] || neben(u, u.Z[0]), GEHT, dt);
      u.bereit = db;
      if (!ich && da && db) phase(u, u.art === 'teil' ? 'heben' : 'tun');
      return;
    }
    if (u.ph === 'tun') {
      // (mine goes on with the button, the game of skill or one's own hands)
      if (!ich || M.probe || u.lauf) {
        const t0 = u.t;
        u.t += dt * (ich ? 1 : M.eile);
        if (!u.warm) {
          u.warm = true;
          klang(u, artVon(u), u.an, u.teil || u.ids[0]);
        }
        M.B.griffTakt(u.G, Math.max(1e-3, t0 % u.dauer), u.t % u.dauer || u.dauer);
      }
      rueck(a, u.Z[0], dt);
      if (b) rueck(b, u.Z[1] || neben(u, u.Z[0]), dt);
      arbeite(u, clamp(u.t / u.dauer, 0, ich ? 0.97 : 1));
      if ((!ich || u.lauf) && u.t >= u.dauer) abschluss(u);
      return;
    }
    if (u.ph === 'heben') {
      u.t += dt;
      rueck(a, u.Z[0], dt);
      if (b) rueck(b, u.Z[1], dt);
      const C = trupp(u);
      u.X.forEach((X, j) => {
        const p0 = M.P.pose.get(X.id),
          e = u.X.length > 1 ? (j / u.X.length) * 0.3 : 0,
          g = glatt(clamp((u.t / u.dauer - 0.25 - e) / 0.45, 0, 1));
        Q.trageLage(X, C, _v);
        mischQ(X.q0, Q.trageQ(X, C.f), g, _q);
        for (let i = 0; i < 3; i++) _w[i] = p0.m[i] + (_v[i] - p0.m[i]) * g;
        _w[2] += Math.sin(Math.PI * g) * 0.12;
        setzeTeil(X.id, _w, _q, 1, g > 0 || !p0.verdeckt);
      });
      if (u.t >= u.dauer) phase(u, 'trage');
      return;
    }
    if (u.ph === 'trage') {
      let da = false;
      if (!ich) {
        // of a pair the first one leads the way to the end he will stand at
        const z = u.Zs[0];
        da = gehe(a, z, TRAEGT, dt) || (!!b && Math.hypot(a.x - z.x, a.y - z.y) < 0.06);
      }
      if (b) folgt(u);
      trage(u);
      if (da && darf(u)) phase(u, 'setze');
      return;
    }
    if (u.ph === 'setze') {
      const X = u.X[u.k],
        m = X.z;
      u.t += dt;
      rueck(a, u.Zs[0], dt);
      if (b) rueck(b, u.Zs[1], dt);
      if (u.k + 1 < u.X.length) trage(u, u.k + 1);
      const k = clamp(u.t / (u.dauer * 0.94), 0, 1),
        kn = 0.66;
      if (k < kn) {
        const g = glatt(k / kn);
        for (let i = 0; i < 3; i++) _w[i] = u.m0[i] + (m.c[i] + u.vor[i] - u.m0[i]) * g;
        mischQ(u.q0, u.q1, glatt(k / kn / 0.9), _q);
        setzeTeil(X.id, _w, _q);
      } else {
        const g = glatt((k - kn) / (1 - kn));
        for (let i = 0; i < 3; i++) _w[i] = m.c[i] + u.vor[i] * (1 - g);
        setzeTeil(X.id, _w, u.q1);
      }
      if (u.t >= u.dauer) {
        sitzt(X.id);
        u.k++;
        if (u.k >= u.ids.length) fertig(u);
        else phase(u, 'trage');
      }
    }
  }
  function abschluss(u) {
    if (u.art === 'guss') sitzt(u.ids[0]);
    if (u.art === 'richten') hochDamit(u, 1);
    fertig(u);
  }
  // beside the first one: for who lends a hand
  const neben = (u, z) =>
    u.z2 || (u.z2 = { x: z.x + Math.cos(z.az * RAD) * 0.7, y: z.y - Math.sin(z.az * RAD) * 0.7, az: z.az });
  // ---------------------------------------------------------------- steps ----------------------------------------------------------------
  function schritt(i, weiter) {
    const B = M.B;
    if (i >= B.N) return schluss();
    for (const a of M.A) a.u = null;
    M.mein = null;
    M.i = i;
    M.pause = 0;
    M.wachs.length = 0;
    M.weg.clear();
    M.gesetzt.clear();
    B.zu(i, { weiter });
    M.F = R.feld(M.P, i);
    M.still = einheiten(M.P, i);
    M.J = M.still.J;
    M.gr = 0;
    M.wand = true;
    M.auf = false;
    merke(M.S.L.it, i);
    M.ui.schritt();
    verteile();
  }
  // natur-trupp: others come or go while one builds: what of the step is done stays done, what somebody had in his hands lies on the stack again
  function leute(da) {
    if (!M || !M.bereit) return false;
    if (!da.includes(M.ich)) da = [M.ich, ...da].slice(0, Math.max(1, da.length));
    spielAus();
    const B = M.B,
      G = new Set(M.J.filter(u => u.stand === 'fertig' && u.g && u.art === 'griff').map(u => u.g)),
      auf = M.J.some(u => u.art === 'richten' && u.stand === 'fertig'),
      I = new Set(M.gesetzt),
      W = new Set(M.weg),
      war = M.DA.map(a => a.w);
    if (!B.besetze(da)) return false;
    M.DA = B.P.da.map(w => M.A[w]);
    for (const a of M.A) {
      a.u = a.ziel = null;
      if (a.ich || (war.includes(a.w) && da.includes(a.w))) continue;
      // who comes, comes from where one waits
      const h = B.P.heim[a.w];
      Object.assign(a, { x: h.x, y: h.y, az: h.az, geht: false, v: 0, frei: 0 });
    }
    if (M.i >= B.N) {
      B.zu(B.N, { weiter: false });
      return true;
    }
    M.mein = null;
    M.wachs.length = 0;
    B.zu(M.i);
    M.F = R.feld(M.P, M.i);
    M.still = einheiten(M.P, M.i);
    M.J = M.still.J;
    M.gr = 0;
    M.gesetzt.clear();
    M.weg.clear();
    const da2 = id => {
      const m = jetztM(id);
      setzeTeil(id, m.c, m.q || EINS);
      M.gesetzt.add(id);
      R.dazu(M.P, M.F, id, M.i);
    };
    for (const id of I) da2(id);
    for (const id of W) {
      M.weg.add(id);
      setzeTeil(id, M.P.M.get(id).c, EINS, 1, false);
    }
    for (const u of M.J) {
      if (u.art === 'richten') {
        if (auf) {
          hochDamit(u, 1);
          u.stand = 'fertig';
        }
      } else if (u.art === 'griff') {
        if (G.has(u.g)) u.stand = 'fertig';
      } else {
        u.ids = u.ids.filter(id => !I.has(id) && !W.has(id));
        if (!u.ids.length) u.stand = 'fertig';
      }
    }
    const n = M.J.length;
    M.still.gezeigt = Math.floor(
      (n ? M.J.filter(q => q.stand === 'fertig').length / n : 1) * (M.still.zeige.length + M.still.tilge.length) + 1e-6
    );
    M.wand = true;
    M.auf = auf;
    M.ui.schritt();
    verteile();
    M.ui.auf();
    return true;
  }
  function schrittFertig() {
    schreite(1);
    M.pause = 1.5;
    M.ui.geschafft();
  }
  function schluss() {
    const B = M.B;
    M.mein = null;
    M.J = [];
    M.wachs.length = 0;
    M.weg.clear();
    M.gesetzt.clear();
    M.i = B.N;
    B.zu(B.N, { weiter: true });
    M.F = R.feld(M.P, B.N);
    M.wand = true;
    merke(M.S.L.it, 0);
    M.ui.schritt();
    geist(null);
  }
  // ---------------------------------------------------------------- what E does now ----------------------------------------------------------------
  const teilName = u => {
    const T = M.P.T.get(u.ids[u.k] || u.ids[0]),
      n = u.ids.length - u.k;
    return n > 1 ? `${n} × ${T.name}` : T.name;
  };
  // { label, orte: [[x, y]] in the building's frame, r, hold, tu }
  function tat() {
    const u = M.mein;
    if (!u || M.probe || M.hand || u.lauf || M.pause > 0) return null;
    if (u.art === 'richten')
      return {
        label: u.bereit ? 'Rahmen aufrichten, alle zusammen' : 'Die anderen kommen gleich …',
        geht: u.bereit,
        orte: [u.Z[0].von],
        r: 1.4,
        hold: u.dauer,
        art: 'halten',
      };
    const zw = u.trupp.length > 1 ? LEUTE[u.trupp[1]] : null,
      mit = zw ? zw.mit || zw.name : '';
    if (u.ph === 'hin' && u.art === 'teil') {
      const p = M.P.pose.get(u.ids[0]);
      return {
        label:
          u.bereit || !u.zwei
            ? `${teilName(u)} nehmen${mit ? ` (mit ${mit})` : ''}`
            : `${Q.namen([u.trupp[1]])} kommt gleich …`,
        geht: u.bereit || !u.zwei,
        orte: [u.Z[0], u.Z[1] || u.Z[0], { x: p.m[0], y: p.m[1] }],
        r: 1.7,
        tu() {
          // at the end of the stack where one stands
          if (u.zwei && u.Z[1]) {
            const a = M.A[M.ich];
            if (Math.hypot(a.x - u.Z[1].x, a.y - u.Z[1].y) < Math.hypot(a.x - u.Z[0].x, a.y - u.Z[0].y)) {
              const b = M.A[u.trupp[1]],
                x = u.Z[0];
              u.Z = [u.Z[1], x];
              b.ziel = null;
              u.bereit = Math.hypot(b.x - x.x, b.y - x.y) < 0.3;
              if (!u.bereit) return;
            }
          }
          phase(u, 'heben');
        },
      };
    }
    if (u.ph === 'hin' || u.ph === 'tun') {
      const art = artVon(u),
        T = u.teil || u.ids[0],
        was = T && M.P.T.get(T);
      return {
        label: (u.art === 'nimm' ? 'Wegnehmen' : TUN[art] || 'Arbeiten') + (was ? ': ' + was.name : ''),
        geht: true,
        orte: [u.Z[0], { x: u.an[0], y: u.an[1] }],
        r: 1.7,
        hold: u.dauer,
        art,
      };
    }
    if (u.ph === 'trage') {
      const m = jetztM(u.ids[u.k]),
        d = darf(u);
      return {
        label: d ? `${M.P.T.get(u.ids[u.k]).name} setzen` : 'Gleich: erst muss das Teil darunter sitzen',
        geht: d,
        orte: [...u.Zs, { x: m.c[0], y: m.c[1] }],
        r: 2,
        tu: () => phase(u, 'setze'),
      };
    }
    return null;
  }
  // the entry of the game's button (game/play.js): one for everything, its fields read when it looks
  const jetzt = () => (M && M.tat) || null;
  const AKT = {
    id: 'mit:tun',
    prio: 4,
    gest3: '',
    rMove: 1.3,
    label: () => {
      const t = jetzt();
      return t && (t.geht || t.nah) ? t.label : null;
    },
    pos: () => {
      const t = jetzt();
      if (!t) return null;
      // the nearest of the places from which it can be done
      let b = null,
        bd = 1e9;
      for (const o of t.orte) {
        const w = M.B.zuOrt(o.x, o.y),
          d = Math.hypot(w[0] - ICH.x, w[1] - ICH.y);
        if (d < bd) {
          bd = d;
          b = w;
        }
      }
      t.nah = bd < t.r;
      return b ? [b[0], b[1], ICH.feet + 0.8] : null;
    },
    r: () => (jetzt() ? jetzt().r : 0),
    // (a game of skill takes the place of the bar)
    hold: () => {
      const t = jetzt();
      if (!t || !t.hold) return 0;
      return eigen(t) || spielDran(t) ? 0 : t.hold;
    },
    holdLabel: () => (M && M.mein && TUN[artVon(M.mein)] ? TUN[artVon(M.mein)] + ' …' : 'Arbeiten …'),
    start() {
      const u = M && M.mein;
      if (!u) return;
      phase(u, 'tun');
      u.warm = true;
      klang(u, artVon(u), u.an, u.teil || u.ids[0]);
      // the place where one works counts as the place where one began – unless one stands further off: E is offered up to 1.7 m from it, and from the grip
      // itself; then one would have walked away (rMove) in the moment one begins, and nothing would ever happen
      const h = window.PLAY && window.PLAY.hold,
        z0 = u.Z[0].von || u.Z[0],
        w = M.B.zuOrt(z0.x, z0.y);
      if (h) {
        // (natur-strom: further off, half way counts – near enough from both ends, so one press does it)
        const nah = Math.hypot(w[0] - ICH.x, w[1] - ICH.y) < AKT.rMove - 0.2;
        h.x = nah ? w[0] : (w[0] + ICH.x) / 2;
        h.y = nah ? w[1] : (w[1] + ICH.y) / 2;
      }
    },
    work(k) {
      const u = M && M.mein;
      if (!u || u.ph !== 'tun') return;
      const t0 = u.t;
      u.t = k * u.dauer;
      M.B.griffTakt(u.G, Math.max(1e-3, t0), u.t);
    },
    run() {
      const u = M && M.mein,
        t = jetzt();
      if (!u || !t) return;
      if (t.hold) {
        if (M.hand || u.lauf) return;
        if (u.ph === 'tun') abschluss(u);
        else if (!eigen(t) || !beginneHand(u, t)) beginneSpiel(u, t);
      } else if (t.geht && t.tu) t.tu();
    },
    cancel() {
      const u = M && M.mein;
      if (u && u.ph === 'tun') {
        if (u.art === 'richten') hochDamit(u, 0);
        else if (u.art !== 'griff') arbeite(u, 0);
        if (u.art === 'nimm') setzeTeil(u.ids[0], M.P.M.get(u.ids[0]).c, EINS);
        phase(u, 'hin');
      }
    },
  };
  // ---------------------------------------------------------------- the small games of skill (gg/gg_schau_leben.js) ----------------------------------------------------------------
  // ---------------------------------------------------------------- one's own hands (natur-trupp: what gg/gg_selbst*.js holds on to) ----------------------------------------------------------------
  // GGMIT.handwerk(art, f) – from now on f does the grips of this kind that are mine (f = null: no longer). f(G) is asked when I begin, E at the
  // place, and says true when it takes the grip; else the game of skill comes, or the figure does it by itself. G: { art, an [x, y, z], n [nx, ny]
  // from there to me, teil, dauer, i (step), ort { x, y, z, az } where I stand – site metres, compass –, weit(k) so far it is (0 … 1, the figure
  // shows that moment and it is heard), fertig(), ab() given up }. When I walk off, leave it to the others or the site closes, G.aus() is called
  // (if f has set it) and the grip waits for another go.
  const HANDWERK = new Map();
  const handwerk = (art, f) => void (f ? HANDWERK.set(art, f) : HANDWERK.delete(art));
  const eigen = t => !!M.mein && M.mein.art === 'griff' && HANDWERK.has(t.art);
  function beginneHand(u, t) {
    const z = u.Z[0],
      w = M.B.zuOrt(z.x, z.y),
      an = welt(u.an),
      l = Math.hypot(w[0] - an[0], w[1] - an[1]) || 1;
    const dran = () => !!M && !!M.hand && M.hand.G === G,
      G = {
        art: t.art,
        an,
        n: [(w[0] - an[0]) / l, (w[1] - an[1]) / l],
        teil: u.teil || null,
        dauer: u.dauer,
        i: M.i,
        ort: { x: w[0], y: w[1], z: ICH.feet, az: M.B.azOrt(z.az) },
        aus: null,
        weit(k) {
          if (!dran()) return;
          const t0 = u.t;
          u.t = clamp(k, 0, 1) * u.dauer * 0.999;
          if (u.t > t0) M.B.griffTakt(u.G, Math.max(1e-3, t0), u.t);
        },
        fertig() {
          if (!dran()) return;
          M.hand = null;
          abschluss(u);
        },
        ab: () => dran() && handAus(false),
      };
    phase(u, 'tun');
    u.warm = true;
    klang(u, artVon(u), u.an, u.teil || u.ids[0]);
    M.hand = { G, u };
    if (safe(() => HANDWERK.get(t.art)(G), false)) return true;
    M.hand = null;
    if (spielDran(t)) phase(u, 'hin');
    else u.lauf = true;
    return !!u.lauf;
  }
  function handAus(sag = true) {
    if (!M || !M.hand) return;
    const { G, u } = M.hand;
    M.hand = null;
    if (sag && G.aus) safe(() => G.aus());
    if (u.stand !== 'fertig') phase(u, 'hin');
  }
  // not every time: each kind of work once, then again after some others
  function spielDran(t) {
    const G = window.GGLEBEN;
    if (!G || !G.probe || !M.mein || M.mein.art !== 'griff' || (M.zuletzt.get(t.art) ?? -9) > M.n - 5) return false;
    return !!safe(() => G.probe(t.art, { an: welt(M.mein.an), taste: 'E' }), null);
  }
  function beginneSpiel(u, t) {
    const pr = safe(() => window.GGLEBEN.probe(t.art, { an: welt(u.an), taste: 'E' }), null);
    if (!pr) return;
    M.zuletzt.set(t.art, M.n);
    phase(u, 'tun');
    M.probe = { pr, u };
    pr.fertig(() => {
      if (!M || !M.probe || M.probe.pr !== pr) return;
      M.probe = null;
      abschluss(u);
    });
    pr.start();
  }
  function spielAus() {
    handAus(); // natur-trupp
    if (!M || !M.probe) return;
    const { pr, u } = M.probe;
    M.probe = null;
    safe(() => pr.abbrechen());
    if (u.stand !== 'fertig') phase(u, 'hin');
  }
  const taste = unten => e => {
    if (!M || !M.probe || e.key === undefined || !['e', 'enter'].includes(e.key.toLowerCase()) || e.repeat) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName)) return;
    M.probe.pr.taste(unten);
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const finger = unten => e => {
    if (!M || !M.probe || !e.target.closest || !e.target.closest('.gle-probe') || e.target.closest('button')) return;
    M.probe.pr.taste(unten);
    e.preventDefault();
  };
  const HOERT = [
    ['keydown', taste(true)],
    ['keyup', taste(false)],
    ['pointerdown', finger(true)],
    ['pointerup', finger(false)],
  ];
  // ---------------------------------------------------------------- walls and floors of what stands ----------------------------------------------------------------
  // own places in the walker's lists: filled and emptied, never taken out (others keep numbers into these lists)
  const KC = [],
    KW = [];
  function fuelle(L, liste, plaetze, neu, leer) {
    L.forEach((v, i) => {
      if (i >= plaetze.length) {
        plaetze.push(liste.length);
        liste.push(neu());
      }
      const e = liste[plaetze[i]];
      for (const k in v) e[k] = v[k];
    });
    for (let i = L.length; i < plaetze.length; i++) leer(liste[plaetze[i]]);
  }
  const leerC = e => {
      e[0] = e[1] = e[2] = e[3] = 0;
      e[5] = e[4] - 1;
      e[9] = null;
    },
    leerW = e => {
      e[0] = e[1] = e[2] = e[3] = 0;
      e[4] = -50;
      e[9] = null;
    };
  function waende() {
    const B = M.B,
      A = B.ort.az * RAD,
      rot = { cx: B.ort.x, cy: B.ort.y, c: Math.sin(A), s: Math.cos(A) },
      C = [],
      W = [],
      wand = b => C.push([b[0], b[1], b[2], b[3], B.gz + b[4], B.gz + b[5], 'gbau', null, null, rot]),
      boden = b => W.push([b[0], b[1], b[2], b[3], B.gz + b[5], 'wood', null, null, undefined, rot]);
    for (const T of M.W.teile) {
      // (a frame on the ground: one steps over it)
      const e = M.P.lieg.get(T.id);
      if (e && (M.i < e.bis || (M.i === e.bis && !M.auf))) continue;
      if (!(M.gesetzt.has(T.id) || (R.stehtVor(M.P, T.id, M.i) && !M.weg.has(T.id)))) continue;
      const m = M.P.M.get(T.id);
      if (T.tuer || m.lager === 'klein' || /^loch/.test(T.id)) continue; // doors stand open
      for (const p of T.p) {
        if (p.t === 'stab' && Math.abs(p.bis[2] - p.von[2]) < Math.hypot(p.bis[0] - p.von[0], p.bis[1] - p.von[1]) * 3)
          continue; // slanting: one ducks
        const b = R.kasten(R.ecken(p)),
          w = b[1] - b[0],
          d = b[3] - b[2];
        if (b[5] > 0.035 && b[5] <= 0.6 && Math.min(w, d) >= 0.09) boden(b);
        else if (b[5] > 0.5 && b[4] < 1.85 && !(p.t === 'prism' && Math.min(w, d) > 0.4)) wand(b);
      }
    }
    if (!B.fertig)
      for (const q of M.P.stapel)
        if (q.R && (q.h > 0.3 || q.tisch || q.saege))
          wand([q.R[0], q.R[1], q.R[2], q.R[3], 0, Math.max(0.5, Math.min(1.2, q.h || 0.75))]);
    fuelle(C, COL, KC, () => [0, 0, 0, 0, 0, -1, 'gbau', null, null, null], leerC);
    fuelle(W, WALK, KW, () => [0, 0, 0, 0, -50, 'wood', null, null, undefined, null], leerW);
    rebuildGrids();
    M.wand = false;
    M.wandT = 0;
  }
  function waendeWeg() {
    for (const i of KC) leerC(COL[i]);
    for (const i of KW) leerW(WALK[i]);
    rebuildGrids();
  }
  // ---------------------------------------------------------------- the translucent copy ----------------------------------------------------------------
  // G: one mesh, its geometry made anew when the part changes; at the stack it lies over the part to take
  function geist(id, m, q) {
    const G = M.geist;
    if (!id) {
      if (G.mesh) G.mesh.visible = false;
      G.id = null;
      return;
    }
    if (!GMAT)
      GMAT = plain({
        color: 0xffcf5a,
        roughness: 0.6,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    if (G.id !== id) {
      if (G.mesh) {
        M.B.G.remove(G.mesh);
        G.mesh.geometry.dispose();
      }
      const L = M.P.T.get(id)
        .p.map(p => GB3D.geoOf(p))
        .filter(g => g && g.attributes.position.count);
      for (const g of L)
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      const g = L.length > 1 ? BufferGeometryUtils.mergeGeometries(L, false) || L[0] : L[0];
      if (!g) return;
      const c = M.P.M.get(id).c;
      g.translate(-c[0], -c[2], c[1]);
      G.mesh = new THREE.Mesh(g, GMAT);
      G.mesh.renderOrder = 3;
      G.mesh.userData.noMerge = true;
      G.mesh.name = 'schau:geist';
      M.B.G.add(G.mesh);
      G.id = id;
    }
    G.mesh.visible = true;
    G.mesh.position.set(m[0], m[2], -m[1]);
    G.mesh.quaternion.set(q[0], q[2], -q[1], q[3]);
    G.mesh.updateMatrixWorld(true);
  }
  // where the marker points: over the thing itself → [x, y, z] (building's frame) or null
  function zeichen() {
    const u = M.mein;
    if (!u || M.probe || M.hand || M.pause > 0) {
      geist(null);
      return null;
    }
    if (u.ph === 'hin' && u.art === 'teil') {
      const id = u.ids[0],
        p = M.P.pose.get(id);
      if (p.verdeckt) geist(null);
      else geist(id, p.m, p.q);
      return [p.m[0], p.m[1], p.m[2] + 0.45];
    }
    if (u.ph === 'trage') {
      const id = u.ids[u.k],
        m = jetztM(id);
      geist(id, m.c, m.q || EINS);
      return [m.c[0], m.c[1], Math.min(2.6, m.box[5] + 0.3)];
    }
    geist(null);
    if (u.ph === 'hin') return [u.an[0], u.an[1], Math.max(0.5, Math.min(2.6, u.an[2] + 0.35))];
    return null;
  }
  const welt = p => M.B.zuWelt(p, [0, 0, 0]);
  // ---------------------------------------------------------------- what one reads ----------------------------------------------------------------
  function oberflaeche(host, punkt, TR) {
    const el = document.createElement('div'),
      ic = UI.ic,
      N = M.B.N;
    el.id = 'ggmit';
    el.innerHTML =
      `<div class="gg-mit-ziel" hidden><i><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ZIEL}"/></svg></i><b></b></div>` +
      '<div class="gg-mit-auf" role="status"><b></b><span></span><small></small></div>' +
      '<section class="gg-mit-karte" aria-label="Der Schritt"><header><div><span class="gg-mono"></span><h3></h3></div>' +
      `<button type="button" class="gg-sq sm" data-m="karte" title="Erklärung zeigen (I)" aria-label="Erklärung zeigen">${ic('auf', 13)}</button></header>` +
      '<div class="gg-mit-balken"><i><b></b></i><span></span></div><div class="gg-schau-trupp"></div><div class="gg-schau-inhalt"></div>' +
      '<footer><button type="button" class="gg-btn" data-m="lass" title="Die anderen übernehmen, was gerade dran ist (N)">Überspringen</button>' +
      '<button type="button" class="gg-btn" data-m="schritt" title="Der Trupp macht den ganzen Schritt fertig">Schritt fertig</button>' +
      '<button type="button" class="gg-btn" data-m="zu" title="Ab hier zuschauen">Zuschauen</button>' +
      '<button type="button" class="gg-btn" data-m="ende" title="Aufhören. Beim nächsten Mal geht es hier weiter (Esc)">Beenden</button></footer></section>';
    host.appendChild(el);
    const q = s => el.querySelector(s),
      karte = q('.gg-mit-karte'),
      ziel = q('.gg-mit-ziel'),
      auf = q('.gg-mit-auf'),
      _o = [0, 0, 0],
      KLEIN = UI.klein(), // (a phone: the explanation stays folded until one wants it)
      HOCH = () => host.clientWidth <= 700;
    let offen = !KLEIN,
      txt = '',
      tz = '';
    function klapp(an) {
      offen = an === undefined ? !offen : !!an;
      karte.classList.toggle('zu', !offen);
      const b = q('[data-m="karte"]');
      b.innerHTML = ic(offen ? 'zu' : 'auf', 13);
      b.title = offen ? 'Erklärung einklappen (I)' : 'Erklärung zeigen (I)';
      b.setAttribute('aria-label', b.title);
    }
    function schreib(kopf, was, klein) {
      const t = kopf + '|' + was + '|' + klein;
      if (t === txt) return;
      txt = t;
      auf.hidden = !kopf && !was;
      auf.children[0].textContent = kopf;
      auf.children[1].textContent = was;
      auf.children[2].textContent = klein;
    }
    const groesse = id => {
      const T = M.P.T.get(id),
        m = M.P.M.get(id);
      return [Q.mass(T, m), m.kg >= 1 && m.lager !== 'schuett' ? Math.round(m.kg) + ' kg' : '']
        .filter(Boolean)
        .join(', ');
    };
    el.addEventListener('click', e => {
      if (M && TR && TR.klick(e.target)) return void (document.activeElement && document.activeElement.blur());
      const b = e.target.closest('[data-m],[data-s]');
      if (!b || !M) return;
      const k = b.dataset.m || b.dataset.s;
      if (e.detail > 0) b.blur();
      if (k === 'karte') klapp();
      else if (k === 'lass') lass();
      else if (k === 'schritt') lassSchritt();
      else if (k === 'neu') schritt(0, false);
      else if (k === 'zu') window.GGSCHAU.wechsle('zuschauen');
      else if (k === 'ende') window.GGSCHAU.ende();
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      karte.addEventListener(k, e => e.stopPropagation(), { passive: true });
    if (KLEIN)
      q('header').addEventListener('click', e => {
        if (!e.target.closest('button')) klapp();
      });
    return {
      el,
      klapp,
      schritt() {
        const s = M.W.schritte[M.i];
        q('.gg-mono').textContent = s ? `Schritt ${M.i + 1} von ${N} · ${s.phase}` : M.S.name || '';
        q('h3').textContent = s ? s.titel : 'Fertig';
        const inh = q('.gg-schau-inhalt');
        inh.innerHTML = s
          ? UI.karteHtml(s, M.i, N, TR && TR.schritt(M.i))
          : UI.schlussHtml(M.W, TR && TR.plan().satz).replace(/<button[^>]*data-s="selbst"[^>]*>[^<]*<\/button>/, '');
        inh.scrollTop = 0;
        q('footer').hidden = !s;
        q('.gg-mit-balken').hidden = !s;
        q('.gg-schau-trupp').innerHTML = TR ? TR.zeile() : '';
        q('[data-m="lass"]').title =
          M.DA.length > 1 ? 'Die anderen übernehmen, was gerade dran ist (N)' : 'Dieser Handgriff ist gemacht (N)';
        q('[data-m="schritt"]').title =
          M.DA.length > 1 ? 'Der Trupp macht den ganzen Schritt fertig' : 'Den ganzen Schritt als gemacht nehmen';
        karte.classList.remove('gut');
        klapp(!KLEIN || (s ? offen : true));
        this.auf();
      },
      geschafft() {
        karte.classList.add('gut');
        const s = M.W.schritte[M.i];
        schreib(
          'Geschafft',
          s.titel,
          s.warten
            ? `In echt jetzt ${s.warten >= 48 ? Math.round(s.warten / 24) + ' Tage' : s.warten >= 24 ? 'einen Tag' : s.warten + ' Stunden'} warten`
            : ''
        );
      },
      // what is to do now
      auf() {
        if (!M || M.i >= N) return schreib('', '', '');
        const n = M.J.length,
          f = M.J.filter(u => u.stand === 'fertig').length;
        q('.gg-mit-balken b').style.width = (n ? (f / n) * 100 : 0).toFixed(1) + '%';
        q('.gg-mit-balken span').textContent = `${f} von ${n}`;
        if (M.pause > 0) return;
        const u = M.mein;
        if (!u) {
          const L = M.DA.filter(a => !a.ich && a.u).map(a => a.w);
          return schreib(
            'Kurz warten',
            L.length ? `${Q.namen(L)} ${L.length > 1 ? 'sind' : 'ist'} gleich so weit` : 'Gleich geht es weiter',
            ''
          );
        }
        if (u.art === 'richten')
          return schreib('Aufrichten', 'der liegende Rahmen', 'alle an die Oberkante, dann hoch damit');
        const mit = u.trupp.length > 1 ? `${Q.namen([u.trupp[1]])} fasst mit an` : '';
        if (u.art === 'teil' && (u.ph === 'hin' || u.ph === 'heben'))
          schreib('Holen', teilName(u), [groesse(u.ids[0]), mit].filter(Boolean).join(' · '));
        else if (u.art === 'teil')
          schreib(
            'Setzen',
            M.P.T.get(u.ids[Math.min(u.k, u.ids.length - 1)]).name,
            u.ids.length - u.k > 1 ? `noch ${u.ids.length - u.k} in der Hand` : 'dort, wo es gelb durchscheint'
          );
        else {
          const T = M.P.T.get(u.teil || u.ids[0]);
          schreib(
            u.art === 'nimm' ? 'Wegnehmen' : TUN[artVon(u)] || 'Arbeiten',
            T ? T.name : '',
            u.g && u.g.text ? u.g.text : mit
          );
        }
      },
      // the marker over the place, at the picture's edge when it is out of sight
      ziel(p) {
        if (!p) {
          if (tz) ziel.hidden = true;
          tz = '';
          return;
        }
        punkt(welt(p), _o);
        const hoch = HOCH(),
          W = host.clientWidth - (offen && !hoch ? karte.offsetWidth + 20 : 0),
          H = host.clientHeight,
          ob = hoch ? karte.offsetHeight + 62 : 48, // (upright the card lies across the top)
          hin = _o[2] < 0,
          a = M.A[M.ich],
          m = Math.hypot(a.x - p[0], a.y - p[1]);
        let x = hin ? W - _o[0] : _o[0],
          y = hin ? H : _o[1],
          w = 0;
        const drin = !hin && x > 30 && x < W - 30 && y > ob - 4 && y < H - 190;
        if (!drin) {
          const cx = W / 2,
            cy = (H - 150) / 2,
            dx = x - cx,
            dy = y - cy;
          x = clamp(x, 34, W - 34);
          y = clamp(y, ob, H - 196);
          w = Math.round((Math.atan2(dy, dx) * 180) / Math.PI - 90);
        }
        const t = `${Math.round(x)},${Math.round(y)},${w},${m > 2 ? Math.round(m) : 0}`;
        if (t === tz) return;
        tz = t;
        ziel.hidden = false;
        ziel.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
        ziel.firstChild.style.transform = w ? `rotate(${w}deg)` : '';
        ziel.lastChild.textContent = m > 2 ? Math.round(m) + ' m' : '';
      },
      weg() {
        el.remove();
      },
    };
  }
  // ---------------------------------------------------------------- left to the others ----------------------------------------------------------------
  function lass() {
    if (!M || !M.mein || M.pause > 0) return false;
    handAus(); // natur-trupp
    if (M.probe) {
      const { pr } = M.probe;
      M.probe = null;
      safe(() => pr.abbrechen());
    }
    erledige(M.mein);
    return true;
  }
  function lassSchritt() {
    if (!M || M.pause > 0 || M.i >= M.B.N) return false;
    spielAus();
    M.verteilt = true;
    for (const u of M.J) erledige(u);
    M.verteilt = false;
    schreite(1);
    for (const e of M.wachs) e.t = Math.max(e.t, 0.6);
    verteile();
    return true;
  }
  // ---------------------------------------------------------------- the picture ----------------------------------------------------------------
  // the own figure: the game's own walks, the builder's carries and works
  function wechselFigur(an) {
    if (!AVATAR.fig) an = true; // (the game's own figure is not there yet)
    if (M.schau !== an) {
      M.schau = an;
      KERN.mute('game/avatar', an);
      if (an && AVATAR.fig) AVATAR.fig.g.visible = false;
    }
    const e = M.B.LEUTE[M.ich];
    e.sichtbar = an && CAM3.on && CAM3.cur > 0.85;
    for (const f of [e.fig, e.pup]) if (f && f.g && !e.sichtbar) f.g.visible = false;
  }
  function person(a, dt) {
    const o = a.o,
      u = a.u,
      r = u ? u.trupp.indexOf(a.w) : -1;
    o.x = a.x;
    o.y = a.y;
    if (!a.ich) a.z = R.hoeheWeich(M.F, a.x, a.y);
    o.z = a.z;
    o.az = a.az;
    o.rolle = r > 0 ? 1 : 0;
    o.g = null;
    o.t = 0;
    o.hand = false;
    o.ding = null;
    o.blick = null;
    o.tut = a.geht ? 'geh' : 'steh';
    if (u && u.art === 'richten' && u.ph === 'tun') {
      Q.schieben(o, u.R, u.Z[r].t, Q.hub(clamp(u.t / u.dauer, 0, 1), u.halt), u.L.teile[0]);
    } else if (u && u.X && ['heben', 'trage', 'setze'].includes(u.ph)) {
      const X = u.X[Math.min(u.k, u.X.length - 1)],
        p = M.B.S.teile.get(X.id);
      o.ding = X;
      if (p && (u.ph !== 'heben' || u.t > u.dauer * 0.28)) Q.haende(o, X, p);
      if (u.ph === 'heben') {
        o.tut = 'griff';
        o.t = u.t;
        o.g = griff(u, a.w, 'holen', M.P.pose.get(X.id).m, X.id, u.dauer);
      } else if (u.ph === 'setze') {
        o.tut = 'griff';
        o.t = u.t;
        o.g = griff(u, a.w, u.G.art, X.z.c, X.id, u.dauer);
      }
    } else if (u && u.ph === 'tun') {
      o.tut = 'griff';
      o.t = u.t;
      o.g =
        r > 0
          ? griff(u, a.w, 'halten', [u.an[0], u.an[1], u.an[2]], u.teil, u.dauer)
          : griff(u, a.w, artVon(u), u.an, u.teil || u.ids[0], u.dauer);
    } else if (!a.ich && !a.geht) {
      // who has nothing to do looks at the work
      const b = M.A[M.ich];
      _v[0] = b.x;
      _v[1] = b.y;
      _v[2] = b.z + 1.35;
      o.blick = _v;
    }
    if (a.ich && (!M.schau || (M.hand && M.hand.G.selbst))) return; // natur-hand: one's own hands pose the figure (gg/gg_selbst.js)
    M.B.zeigePerson(a.w, o, dt);
  }
  // those without work: out of the way, near by
  function muessig(a, dt) {
    a.frei += dt;
    const W = M.P.wand,
      ich = M.A[M.ich],
      h = M.B.fertig ? M.B.D.ende.leute[a.w] : M.P.heim[a.w],
      im = a.x > W[0] - 0.7 && a.x < W[1] + 0.7 && a.y > W[2] - 0.7 && a.y < W[3] + 0.7,
      eng = Math.hypot(a.x - ich.x, a.y - ich.y) < 0.75;
    if (a.ziel || M.B.fertig || ((im || eng) && a.frei > 0.8) || a.frei > 9) {
      if (gehe(a, h, GEHT * 0.8, dt)) a.ziel = null;
      if (!a.ziel) a.frei = 0;
      return;
    }
    a.geht = false;
    const d = dreh(a.az, azVon(ich.x - a.x, ich.y - a.y));
    if (Math.abs(d) > 40) a.dreht = true;
    if (a.dreht) {
      a.az += d * Math.min(1, dt * 2.4);
      if (Math.abs(d) < 8) a.dreht = false;
    }
  }
  function takt(dt) {
    if (!M || !M.bereit) return;
    dt = Math.min(dt, 0.1);
    const B = M.B;
    M.n0 += dt;
    ichLies();
    if (ICH.mode !== 'walk') {
      M.fort += dt;
      // another view was chosen: the building site is over
      if (M.fort > 1.2 && !document.body.dataset.ggFlug) return void window.GGSCHAU.ende();
      return;
    }
    M.fort = 0;
    M.eile = M.mein && !(M.tat && M.tat.nah && !M.tat.geht) ? 1 : 1.7;
    for (const u of M.J) if (u.stand === 'dran') takteEinheit(u, dt);
    if (!M) return;
    for (const a of M.DA) if (!a.ich && !a.u) muessig(a, dt);
    // two at the same spot give way
    for (const a of M.DA)
      for (const b of M.DA) {
        if (b.w <= a.w || (a.u && a.u === b.u)) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy);
        if (d > 0.5 || d < 1e-3) continue;
        const v = a.ich ? b : a,
          s = v === b ? 1 : -1;
        if (v.u && v.u.ph !== 'hin') continue;
        v.x += (dx / d) * s * dt * 1.2;
        v.y += (dy / d) * s * dt * 1.2;
      }
    wachse(dt);
    // a game of skill ends when one walks off
    if (M.probe || M.hand) {
      const z = (M.probe || M.hand).u.Z[0],
        w = B.zuOrt(z.x, z.y);
      if (Math.hypot(ICH.x - w[0], ICH.y - w[1]) > 1.2) spielAus();
    }
    if (M.pause > 0) {
      M.pause -= dt;
      if (M.pause <= 0) {
        M.n++;
        schritt(M.i + 1, true);
      }
    }
    if (!M) return;
    M.tat = tat();
    const u = M.mein;
    // who has looked for the way for a while may reach further
    if (u) u.da += dt;
    if (M.tat && u.da > 14) M.tat.r += Math.min(2, (u.da - 14) * 0.25);
    wechselFigur(!!u && (u.ph !== 'hin' || !!M.probe));
    for (const a of M.DA) person(a, dt);
    const z = zeichen();
    if (GMAT) GMAT.opacity = 0.36 + 0.13 * Math.sin(M.n0 * 3.2);
    M.ui.ziel(z);
    // the explanation folds away when the work begins
    if (u && u.ph !== 'hin' && !M.gelesen.has(M.i)) {
      M.gelesen.add(M.i);
      M.ui.klapp(false);
    }
    B.loecher();
    B.Z.schicke();
    B.KARREN.forEach((k, j) => {
      const h = M.P.karren[j];
      k.G.visible = !!h && !B.fertig;
      if (!h) return;
      k.G.position.set(h.x, 0, -h.y);
      k.G.rotation.y = -h.az * RAD;
      k.voll.visible = false;
    });
    M.wandT += dt;
    if (M.wand && (M.wandT > 2.5 || !u)) waende();
    MOTION.lastMove = performance.now();
    markDirty();
  }
  // ---------------------------------------------------------------- start and end ----------------------------------------------------------------
  function starte(S, o = {}) {
    ende();
    const B = S.B,
      ich = WER[AVATAR && AVATAR.kind] ?? 0;
    B.hand = true;
    B.laeuft = false;
    M = {
      S,
      B,
      P: B.P,
      W: B.W,
      ich,
      i: 0,
      J: [],
      gr: 0,
      mein: null,
      A: [],
      DA: [],
      F: null,
      gesetzt: new Set(),
      weg: new Set(),
      wachs: [],
      still: null,
      tat: null,
      probe: null,
      hand: null, // natur-trupp: somebody's own hands are at a grip: { G, u }
      zuletzt: new Map(),
      gelesen: new Set(),
      geist: { id: null, mesh: null },
      ui: null,
      n: 0,
      n0: 0,
      pause: 0,
      eile: 1,
      fort: 0,
      wand: true,
      wandT: 9,
      schau: false,
      sicht3: CAM3.want,
      bereit: false,
      verteilt: false,
    };
    const leer = Q.neuerStand();
    M.A = LEUTE.map((l, w) => {
      const h = B.P.heim[w];
      return {
        w,
        ich: w === ich,
        x: h.x,
        y: h.y,
        z: 0,
        az: h.az,
        v: 0,
        s: 0,
        weg: null,
        ziel: null,
        geht: false,
        u: null,
        frei: 5,
        o: leer.leute[w],
      };
    });
    M.DA = B.P.da.map(w => M.A[w]); // natur-trupp: who is there
    M.ui = o.ui || oberflaeche(o.host, o.punkt, o.trupp);
    if (!CAM3.want) setView3(true, true);
    schritt(clamp(o.schritt | 0, 0, B.N - 1), false);
    // on foot to a place near the first thing to do, the building before one's eyes, room behind for the camera
    const u = M.mein,
      z = u && u.Z && (u.Z[0].von || u.Z[0]),
      h = Q.startplatz(B.P, M.F, B.hind, z ? [z.x, z.y] : [B.P.heim[ich].x, B.P.heim[ich].y]),
      p = B.zuOrt(h.x, h.y);
    Object.assign(M.A[ich], { x: h.x, y: h.y, az: h.az });
    if (window.GGANSICHT)
      window.GGANSICHT.geh('fuss', { x: p[0], y: p[1], yaw: B.azOrt(h.az), fokus: null, sofort: true });
    ICH.pitch = -6;
    KERN.act(AKT);
    for (const [k, f] of HOERT) window.addEventListener(k, f, true);
    M.bereit = true;
    return true;
  }
  function ende() {
    if (!M) return;
    const m = M;
    spielAus();
    KERN.unact(AKT.id);
    for (const [k, f] of HOERT) window.removeEventListener(k, f, true);
    wechselFigur(false);
    KERN.mute('game/avatar', false);
    waendeWeg();
    if (m.geist.mesh) {
      m.B.G.remove(m.geist.mesh);
      m.geist.mesh.geometry.dispose();
    }
    m.ui.weg();
    m.B.hand = null;
    M = null;
    if (!m.sicht3) setView3(false, true);
  }
  return {
    starte,
    takt,
    ende,
    lass,
    lassSchritt,
    leute,
    handwerk,
    artVon,
    stand,
    einheiten,
    klapp: () => M && M.ui.klapp(),
    AKT,
    get M() {
      return M;
    },
  };
})();
window.GGMIT = GGMIT;
