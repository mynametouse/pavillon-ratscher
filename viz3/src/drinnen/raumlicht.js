// ===================== v25-drinnen: the light of the room one stands in or looks into (RAUMLICHT) =====================
// drinnen/raum_rein.js works out how light spreads in a room; this module knows the rooms, chooses the one that counts for the picture (the one the eye is
// in, else the nearest within 16 m – seen through its windows), has it worked out beside the page (lazy/raumlicht.js, a worker; where there is none a few
// milliseconds a frame), tells it how bright it is outside now, which
// doors, curtains and lamps are open and lit, and hands the two little pictures to all materials at once (core/assets.js RAUMU). No lamp, no program, no
// draw call: walls, furniture, cups, the cat and whoever sits on the sofa read the same numbers.
//   RAUMLICHT.an(id, { rahmen, raum, stand?, lampen?, wer? })   a room: rahmen() → { cx, cy, c, s, z } where its frame lies in the garden now (c, s: its x axis),
//       raum() → what raum_rein.js wants (worked out when somebody comes near), stand() → { group: 0 … 1 }, lampen() → [{ g, farbe: [r, g, b] candela, direkt }]
//       (direkt: true where no real light stands for it), da() → false while the building is away
//   RAUMLICHT.weg(id)     gone            RAUMLICHT.neu(id)   furnished or rebuilt: work it out again
//   RAUMLICHT.in          the room that is lit so now (id) or ''          ?noraumlicht   without it (compare)
import * as THREE from 'three';
import { BASE, cam, QS, scene } from '../core/head.js';
import { GI, markDirty, RAUMU } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { sun } from '../garden/env.js';
import { DN } from '../time/daynight.js';
import { RAUMREIN as RR } from './raum_rein.js';
export const RAUMLICHT = (() => {
  const S = { an: !QS.has('noraumlicht'), in: '', job: '', ms: 0, n: 0, gemischt: 0, ms1: 0, dort: 0, fehler: '' };
  const ALL = new Map();
  const NAH = 16, // metres: from here on a room is looked into
    SCHEIBE = 4.5; // milliseconds a frame while one is worked out on the page itself
  const Y = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  function an(id, r) {
    const alt = ALL.get(id);
    if (alt) leer(alt);
    ALL.set(
      id,
      Object.assign({ id, sol: null, tex: null, job: null, sig: '', so: null, nr: 0, dort: false, soD: null }, r)
    );
  }
  function leer(E) {
    if (E.dort && W) W.postMessage({ weg: E.id });
    E.dort = false;
    E.nr++;
    if (E.tex) for (const t of [E.tex.a, E.tex.b]) t.dispose();
    E.tex = E.sol = E.job = null;
    E.sig = '';
    E.so = null;
    if (S.in === E.id) aus();
  }
  function weg(id) {
    const E = ALL.get(id);
    if (!E) return;
    leer(E);
    ALL.delete(id);
  }
  // worked out anew: the old light stays until the new one is there
  function neu(id) {
    const E = ALL.get(id);
    if (!E) return;
    E.job = null;
    E.alt = true;
    E.dort = false;
    E.nr++;
  }
  function aus() {
    if (!S.in) return;
    S.in = '';
    RAUMU.k.value.x = 0;
    markDirty();
  }
  // ---------------- how bright it is outside ----------------
  const HIMMEL = m => {
    const h = (window.SKYMAN || {})[m] || { horizon_linear: [0.7, 0.75, 0.9], zenith_linear: [0.7, 0.78, 1] };
    return [0, 1, 2].map(i => Math.PI * (0.6 * h.zenith_linear[i] + 0.4 * h.horizon_linear[i]));
  };
  // on level ground under the open sky, without the sun: as three counts it
  function draussen() {
    const w = DN.active ? DN.giWant() : { a: window.MODE_NOW || 'day', b: null, k: 0 },
      a = HIMMEL(w.a),
      b = w.b ? HIMMEL(w.b) : a,
      t = DN.active ? GI.tint.value.toArray() : [1, 1, 1],
      e = scene.environmentIntensity;
    return a.map((v, i) => (v + (b[i] - v) * w.k) * e * t[i]);
  }
  const _r = new THREE.Vector3();
  // the way to the sun in the frame F, and its light on a face that looks at it
  function sonne(F) {
    _r.copy(sun.position).sub(sun.target.position).normalize();
    const x = _r.x,
      y = -_r.z;
    return {
      w: [x * F.c + y * F.s, -x * F.s + y * F.c, _r.y],
      e: sun.visible ? sun.color.toArray().map(v => v * sun.intensity) : [0, 0, 0],
    };
  }
  // ---------------- the room that counts ----------------
  function ort(E, x, y, z) {
    const F = E.rahmen(),
      dx = x - F.cx,
      dy = y - F.cy;
    return [dx * F.c + dy * F.s, -dx * F.s + dy * F.c, z - (F.z || 0)];
  }
  // how far the eye is from the room (0: in it)
  function abstand(E) {
    const p = ort(E, cam.position.x, -cam.position.z, cam.position.y);
    if (E.sol) {
      if (RR.tiefe(E.sol.R, ...p) > -0.05) return 0;
      const b = E.sol.G.b;
      return Math.max(0.01, Math.hypot(...[0, 1, 2].map(i => Math.max(0, b[2 * i] - p[i], p[i] - b[2 * i + 1]))));
    }
    return Math.max(0.01, Math.hypot(p[0], p[1]) - (E.r || 2.5));
  }
  function waehle() {
    let best = null,
      bd = NAH;
    for (const E of ALL.values()) {
      if (E.da && !E.da()) continue;
      // (who is shown keeps the place a little: no to and fro between two houses)
      const d = abstand(E) * (E.id === S.in ? 0.8 : 1);
      if (d < bd) [best, bd] = [E, d];
    }
    return best;
  }
  // ---------------- its two pictures ----------------
  function texturen(E) {
    const [nx, ny, nz] = E.sol.G.n,
      mk = () => {
        const t = new THREE.Data3DTexture(new Uint8Array(nx * ny * nz * 4), nx, ny, nz);
        t.format = THREE.RGBAFormat;
        t.type = THREE.UnsignedByteType;
        t.minFilter = t.magFilter = THREE.LinearFilter;
        t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
        t.unpackAlignment = 1;
        return t;
      };
    if (E.tex) for (const t of [E.tex.a, E.tex.b]) t.dispose();
    E.tex = { a: mk(), b: mk(), lo: 0, hi: 1 };
  }
  // where it lies in the world: from three's world into the box of the grid
  function lage(E) {
    const F = E.rahmen(),
      { lo, gr } = E.sol.G,
      z0 = F.z || 0,
      ax = -(F.cx * F.c + F.cy * F.s),
      ay = F.cx * F.s - F.cy * F.c;
    // (three's x, y, z = the garden's x, z, −y)
    RAUMU.m.value.set(
      F.c / gr[0],
      0,
      -F.s / gr[0],
      (ax - lo[0]) / gr[0],
      -F.s / gr[1],
      0,
      -F.c / gr[1],
      (ay - lo[1]) / gr[1],
      0,
      1 / gr[2],
      0,
      (-z0 - lo[2]) / gr[2],
      0,
      0,
      0,
      1
    );
  }
  const GRUND = [0.175, 0.195, 0.125]; // how much of the light grass throws back
  // how far the evening has come: 0 by day, 1 once the sun is down (raum_rein.js: then the eye is used to the dark)
  const nacht = () => {
    const el = DN.active && DN.state ? DN.state.sunEl : ({ gold: 9, dusk: -5, night: -20 }[window.MODE_NOW] ?? 40),
      t = Math.max(0, Math.min(1, (9 - el) / 10));
    return t * t * (3 - 2 * t);
  };
  const SCHNEE = [0.72, 0.75, 0.8];
  // (asked every few seconds: snow does not fall faster)
  let schneeT = -1e9,
    schneeK = 0;
  function schneeJetzt() {
    const t = performance.now();
    if (t - schneeT > 4000 && window.WETTER && window.WETTER.state) {
      schneeT = t;
      try {
        schneeK = Math.max(0, Math.min(1, window.WETTER.state().snowCover || 0));
      } catch (e) {
        schneeK = 0;
      }
    }
    return schneeK;
  }
  // everything the light depends on now, and a mark that changes when something of it has changed so far that one sees it
  function staerken(E) {
    const F = E.rahmen(),
      H = draussen(),
      so = sonne(F),
      el = Math.max(0, so.w[2]),
      schnee = schneeJetzt(),
      lawn = GRUND.map((v, i) => v + (SCHNEE[i] - v) * schnee),
      grund = H.map((v, i) => lawn[i] * (v + 0.6 * el * so.e[i])),
      st = E.stand ? E.stand() : {},
      la = E.lampen ? E.lampen() : [],
      na = nacht();
    E.nacht = na;
    E.brennt = la.length > 0;
    const sig = [
      ...[...H, ...grund].map(v => Math.round(Math.log2(Math.max(v, 1e-4)) * 14)),
      ...Object.values(st).map(v => Math.round(v * 24)),
      ...la.map(l => l.g + (l.direkt ? 'd' : '') + l.farbe.map(v => Math.round(v * 12)).join('_')),
      F.c.toFixed(3),
      E.so ? E.so.n : 0,
      Math.round(na * 20),
    ].join();
    return {
      F,
      sig,
      w: 1 / Math.max(1e-4, Y(H)),
      so,
      S: {
        himmel: H,
        grund,
        sonne: so.e.map(v => v * 0.75),
        g: st,
        nacht: na,
        lampe: Object.fromEntries(la.map(l => [l.g, l.farbe])),
        direkt: Object.fromEntries(la.map(l => [l.g, !!l.direkt])),
      },
    };
  }
  // mixed on the page itself
  function mische(E, sofort) {
    const q = staerken(E),
      { F } = q;
    if (q.sig === E.sig && !sofort) return false;
    E.sig = q.sig;
    const t0 = performance.now(),
      M = RR.mische(
        E.sol,
        // (the way it comes from, turned into the world of three)
        { ...q.S, dreh: (x, y, z) => [x * F.c - y * F.s, z, -(x * F.s + y * F.c)] },
        { a: E.tex.a.image.data, b: E.tex.b.image.data }
      );
    nimm(E, M, q.w);
    S.ms1 = +(performance.now() - t0).toFixed(1);
    return true;
  }
  function nimm(E, M, w) {
    E.tex.lo = M.lo;
    E.tex.hi = M.hi;
    E.tex.w = w;
    E.tex.a.needsUpdate = E.tex.b.needsUpdate = true;
    S.gemischt++;
  }
  function zeige(E, sofort) {
    schalteAn(E, E.sol.Q ? mische(E, sofort) : false);
  }
  function schalteAn(E, neuer) {
    if (S.in !== E.id || neuer) {
      RAUMU.a = E.tex.a;
      RAUMU.b = E.tex.b;
      RAUMU.k.value.set(1, E.tex.lo, E.tex.hi, E.tex.w);
      S.in = E.id;
      markDirty();
    }
    const m = RAUMU.m.value.elements.slice();
    lage(E);
    if (RAUMU.m.value.elements.some((v, i) => Math.abs(v - m[i]) > 1e-5)) markDirty();
  }
  // ---------------- a few milliseconds a frame ----------------
  // the sun's beam in the room: looked up again when it has moved by a good degree
  function* sonnenlauf(E) {
    const so = sonne(E.rahmen());
    yield* RR.sonne(E.sol, so.e[1] > 0.02 ? so.w : [0, 0, -1]);
    E.so = { w: so.w, n: (E.so ? E.so.n : 0) + 1 };
  }
  function* arbeit(E) {
    const sol = yield* RR.loese(E.raum());
    E.sol = sol;
    E.alt = false;
    texturen(E);
    E.sig = '';
    yield* sonnenlauf(E);
  }
  const sonneWeiter = (E, alt = E.so) => {
    if (!alt) return true;
    const so = sonne(E.rahmen()),
      da = so.e[1] > 0.02,
      w = da ? so.w : [0, 0, -1];
    return w[0] * alt.w[0] + w[1] * alt.w[1] + w[2] * alt.w[2] < (da ? 0.9994 : 0.9);
  };
  // ---------------- beside the page ----------------
  // W: the worker, false: none here (then the page does it itself, a few milliseconds a frame); one order after the other
  let W = null,
    fragt = null;
  function werk() {
    if (W !== null) return W;
    W = false;
    if (typeof Worker === 'undefined' || QS.has('raumlichthier')) return W;
    try {
      W = new Worker(new URL('lazy/raumlicht.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      W.onmessage = e => antwort(e.data);
      W.onerror = e => ohneWerk(String((e && e.message) || 'worker'));
    } catch (e) {
      ohneWerk(String((e && e.message) || e));
    }
    return W;
  }
  function ohneWerk(f) {
    S.fehler = f;
    W = false;
    fragt = null;
    for (const E of ALL.values()) E.dort = false;
  }
  function frage(E) {
    if (fragt) return;
    const q = staerken(E),
      o = { id: E.id, nr: E.nr, S: q.S, d: [q.F.c, q.F.s] };
    if (!E.dort) {
      o.R = E.raum();
      E.dort = true;
      E.soD = null;
      S.job = E.id;
    }
    if (sonneWeiter(E, E.soD)) {
      o.w = q.so.e[1] > 0.02 ? q.so.w : [0, 0, -1];
      E.soD = { w: o.w };
    }
    if (!o.R && !o.w && q.sig === E.sig) return;
    fragt = { E, sig: q.sig, w: q.w, R: o.R };
    W.postMessage(o);
  }
  function antwort(r) {
    const o = fragt;
    fragt = null;
    if (!o || ALL.get(r.id) !== o.E || r.nr !== o.E.nr) return; // (furnished anew or gone meanwhile)
    if (r.fehler) {
      console.warn('Raumlicht:', r.id, r.fehler);
      return ohneWerk(r.fehler);
    }
    const E = o.E;
    if (r.G) {
      // (a whole solution the page has worked out itself – jetzt() – stays, as long as it is this room's)
      if (E.alt || !E.sol || !E.sol.Q) {
        E.sol = { R: o.R, G: r.G, gewinn: r.gewinn };
        E.alt = false;
        E.so = null;
        texturen(E);
      }
      S.n++;
      S.job = '';
    }
    E.tex.a.image.data = r.a;
    E.tex.b.image.data = r.b;
    E.sig = o.sig;
    nimm(E, r, o.w);
    S.ms = Math.round(r.ms);
    S.dort++;
    if (wer === E && S.an) schalteAn(E, true);
  }
  function laufe(E, zeit) {
    const t0 = performance.now();
    let q;
    do q = E.job.next();
    while (!q.done && performance.now() - t0 < zeit);
    E.ms = (E.ms || 0) + performance.now() - t0;
    if (q.done) {
      E.job = null;
      S.ms = Math.round(E.ms);
      S.n++;
      S.job = '';
      E.ms = 0;
      zeige(E, true);
    }
    return q.done;
  }
  let acc = 1,
    wer = null;
  function takt(dt) {
    if (!S.an || !ALL.size) return;
    acc += dt;
    if (acc > 0.2) {
      acc = 0;
      wer = waehle();
      if (!wer) aus();
      else if (werk()) {
        wer.job = null;
        frage(wer);
        if (wer.sol && wer.tex) schalteAn(wer, false);
        else if (S.in && S.in !== wer.id) aus();
      } else {
        if (!wer.job && (!wer.sol || !wer.sol.Q || wer.alt)) {
          wer.job = arbeit(wer);
          S.job = wer.id;
        } else if (!wer.job && sonneWeiter(wer)) wer.job = sonnenlauf(wer);
        if (wer.sol && wer.tex) zeige(wer);
        else if (S.in && S.in !== wer.id) aus();
      }
    }
    if (wer && wer.job) laufe(wer, SCHEIBE);
  }
  KERN.tick(takt, 'drinnen/raumlicht');
  // at once (tests, pictures): the room for the camera as it stands now
  function jetzt() {
    if (!S.an) return '';
    wer = waehle();
    if (!wer) {
      aus();
      return '';
    }
    if (!wer.sol || !wer.sol.Q || wer.alt) wer.job = arbeit(wer);
    else if (sonneWeiter(wer)) wer.job = sonnenlauf(wer);
    if (wer.job) laufe(wer, 1e9);
    zeige(wer);
    return wer.id;
  }
  return {
    S,
    ALL,
    an,
    weg,
    neu,
    jetzt,
    draussen,
    // the light on a small white face at p that looks along n, both in the lit room's own frame, as the materials read it (tests)
    lies(p, n) {
      const E = S.in && ALL.get(S.in);
      if (!E || !E.tex) return null;
      const F = E.rahmen(),
        e = RR.lies(E.sol, { a: E.tex.a.image.data, b: E.tex.b.image.data, lo: E.tex.lo, hi: E.tex.hi }, p, n, [
          n[0] * F.c - n[1] * F.s,
          n[2],
          -(n[0] * F.s + n[1] * F.c),
        ]);
      return e && +Y(e).toFixed(3);
    },
    // the way to the sun in a room's own frame and how strong it is, how open its groups are: { w, hell, an }
    sonne(E) {
      const so = sonne(E.rahmen()),
        st = E.stand ? E.stand() : {};
      return { w: so.w, hell: Y(so.e), an: g => (st[g] === undefined ? 1 : st[g]) };
    },
    // the floors of the closed rooms near a place (metres, y north; r: how far round it): (x, y) => is that on one of them? null: none near.
    // Nothing of the lawn lies there (render/nah.js)
    boden(x, y, r) {
      const L = [];
      for (const E of ALL.values()) {
        if (E.offen || (E.da && !E.da())) continue;
        const F = E.rahmen();
        if (Math.hypot(x - F.cx, y - F.cy) > (E.r || 2.5) * 1.5 + r) continue;
        L.push([F, E.sol ? E.sol.R.teile : E.plan || (E.plan = E.raum().teile)]);
      }
      return L.length
        ? (a, b) =>
            L.some(([F, T]) => {
              const dx = a - F.cx,
                dy = b - F.cy,
                u = dx * F.c + dy * F.s,
                v = -dx * F.s + dy * F.c;
              return T.some(({ box: B }) => u > B[0] - 0.12 && u < B[1] + 0.12 && v > B[2] - 0.12 && v < B[3] + 0.12);
            })
        : null;
    },
    // whether a place in the garden (metres, y north, z above its zero) lies in the air of a closed room (render/nah_heute.js)
    imRaum(x, y, z) {
      for (const E of ALL.values()) {
        if (E.offen || (E.da && !E.da())) continue;
        const F = E.rahmen(),
          dx = x - F.cx,
          dy = y - F.cy;
        if (Math.hypot(dx, dy) > (E.r || 2.5) * 1.5) continue;
        const T = E.sol ? E.sol.R.teile : E.plan || (E.plan = E.raum().teile);
        if (RR.tiefe({ teile: T }, dx * F.c + dy * F.s, -dx * F.s + dy * F.c, z - (F.z || 0)) > 0) return true;
      }
      return false;
    },
    // the room the eye itself is in, once its light is there: { E, F: its frame, R, w: the way to the sun in it, hell: the sun's light, an: how open a group is }
    auge() {
      const E = S.in && ALL.get(S.in);
      if (!E || !E.sol || abstand(E) > 0) return null;
      const F = E.rahmen(),
        so = sonne(F),
        st = E.stand ? E.stand() : {};
      return { E, F, R: E.sol.R, w: so.w, hell: Y(so.e), an: g => (st[g] === undefined ? 1 : st[g]) };
    },
    get in() {
      return S.in;
    },
    schalte(v) {
      S.an = !!v;
      if (!v) aus();
      acc = 1;
    },
  };
})();
window.RAUMLICHT = RAUMLICHT;
