// ===================== natur-erleben 4: going in (GGHINEIN) =====================
// 23.12.2026: „Der Wechsel zwischen Planen und Gehen soll sich anfühlen wie Hineingehen.“ The quick flights between the views (gg/gg_ansicht.js) stay as they
// are; what is new is that one arrives:
//   on foot        coming down takes its time (1.65 s, 0.95 when one was down there a moment ago). The figure walks the last steps to its place, one hears them
//                  on the ground that lies there, and the garden's sound opens on the way (audio/audio.js: the ear goes with the camera)
//   the plan       its light is always that of noon; leaving or entering it the two pictures dissolve into each other instead of switching
//   the first time whoever chose „Garten planen“ on the start page comes in by the gate and rises over the garden; the tools come to hand up there
//   GGHINEIN.vor(von, zu)       gg_ansicht.js asks it right before a flight changes the view (P.mode of both)
//   GGHINEIN.ankommen(immer)    the first time; immer: also without the click on the start page
//   GGHINEIN.S                  its state (immer: also while the page is frozen, for its test)
// A click, a key or the next change of view ends it at once, everything stands where it would have stood without it. Nothing of it with „weniger Bewegung“.
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BLENDE } from '../render/blende.js';
import { DN } from '../time/daynight.js';
import { keys } from '../game/input.js';
import { floorAt, P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGRUNDREIN } from './gg_rundgang_rein.js';
import { GGRUNDGANG } from './gg_rundgang.js';
export const GGHINEIN = (() => {
  const LANG = 1.65, // s, down into the garden
    KURZ = 0.95, // … when one was there a moment ago
    EBEN = 14, // s: a moment
    WEG = 1.35; // m the figure walks at the end
  const S = {
    immer: false,
    uhr: 0,
    zuletzt: -99,
    von: null, // the view the flight leaves
    geht: null, // the figure on its last steps: { F: the flight, z: its place, d: which way, L: how far, schritt, x, y }
    gewaehlt: false, // „Garten planen“ was clicked on the start page
    da: false, // one has come in by the gate
    tor: null, // coming in: { F, kam, t, T }
    n: { landung: 0, blende: 0, tor: 0 },
  };
  const RAD = Math.PI / 180;
  const safe = (fn, d) => {
    try {
      return fn();
    } catch (e) {
      return d;
    }
  };
  const boden = (x, y) => safe(() => KERN.ground(x, y), 0) || 0;
  // (a frozen page, as in the tests, has no time for a way in)
  const geht = () =>
    (!window.FREEZE || S.immer) &&
    !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) &&
    !GGRUNDGANG.an;
  // ---------------- before the view changes ----------------
  function vor(von, zu) {
    S.von = von;
    if (!geht() || (von === 'top') === (zu === 'top')) return;
    if (!safe(() => DN.active, false)) return;
    S.n.blende++;
    BLENDE.halte('motion', zu === 'top' ? '' : 'hinein');
    BLENDE.bald({ min: 0.04, max: 0.5, ms: 460 });
  }
  // ---------------- down on foot ----------------
  // how far back from its place the figure can begin: free and level all the way
  function weg(z, d) {
    if (PLAY.seat || Math.abs(z.feet - boden(z.x, z.y)) > 0.25) return 0;
    let L = 0,
      h = z.feet;
    for (let s = WEG / 5; s <= WEG + 1e-6; s += WEG / 5) {
      const x = z.x - d[0] * s,
        y = z.y - d[1] * s,
        q = GGANSICHT.platz(x, y),
        f = floorAt(x, y, boden(x, y) + 0.4);
      if (!q || !q.ok || q.d > 0 || Math.abs(f - h) > 0.1) break;
      h = f;
      L = s;
    }
    return L > 0.5 ? L : 0;
  }
  function stelle(G, w) {
    const r = G.L * (1 - w);
    G.x = P.x = G.z.x - G.d[0] * r;
    G.y = P.y = G.z.y - G.d[1] * r;
    P.feet = safe(() => floorAt(P.x, P.y, P.feet + 0.3), P.feet);
    P.vz = 0;
    P.air = false;
  }
  KERN.on('gg:flug', d => {
    const F = GGANSICHT.S.fl;
    if (!d || !d.an || !F) return void (S.geht = null);
    if (S.tor && S.tor.F !== F) torZu();
    if (d.v !== 'fuss' || S.von === 'walk' || !geht()) return void (S.geht = null);
    const kurz = S.uhr - S.zuletzt < EBEN,
      a = P.yaw * RAD,
      z = { x: P.x, y: P.y, feet: P.feet },
      r = [Math.sin(a), Math.cos(a)],
      L = kurz ? 0 : safe(() => weg(z, r), 0);
    F.T = Math.max(F.T, kurz ? KURZ : LANG);
    S.zuletzt = S.uhr;
    S.n.landung++;
    S.geht = L ? { F, z, d: r, L, schritt: 0, x: z.x, y: z.y } : null;
    if (L) stelle(S.geht, 0);
  });
  function schritte(dt) {
    const G = S.geht,
      F = GGANSICHT.S.fl;
    // somebody walks by himself now, or something else moved the figure: it is his
    if (keys.size || PLAY.seat || Math.hypot(P.x - G.x, P.y - G.y) > 0.05) return void (S.geht = null);
    if (F !== G.F) {
      // there, or a click ended it
      if (!F && P.mode === 'walk') stelle(G, 1);
      S.geht = null;
      return;
    }
    const k = Math.min(1, Math.max(0, (F.t / F.T - 0.14) / 0.76)),
      w = 1 - Math.pow(1 - k, 1.35),
      x0 = P.x,
      y0 = P.y;
    stelle(G, w);
    // (what the figure's gait and the ground under its feet go by)
    P.speed = Math.hypot(P.x - x0, P.y - y0) / Math.max(dt, 1e-3);
    P.mvx = G.d[0];
    P.mvy = G.d[1];
    const n = [0.28, 0.96].filter(s => G.L * w >= s).length;
    if (n > G.schritt) {
      G.schritt = n;
      safe(() => window.KLANG.schrittBei(P.x, P.y, 0.42));
    }
  }
  // ---------------- in by the gate, the first time ----------------
  document.addEventListener(
    'click',
    e => {
      if (document.body.dataset.modwahl === '1' && e.target.closest && e.target.closest('[data-go="garten"]'))
        S.gewaehlt = true;
    },
    true
  );
  function ankommen(immer) {
    const wollte = S.gewaehlt;
    S.gewaehlt = false;
    const F = GGANSICHT.S.fl;
    if ((!wollte && !immer) || S.da || !F || P.mode !== 'orbit' || !geht()) return false;
    const W = safe(() => GGRUNDGANG.lies(), null),
      A = W && safe(() => GGRUNDREIN.ankommen(W, { weg: 3 }), null);
    if (!A) return false;
    S.da = true;
    S.n.tor++;
    S.tor = { F, kam: A.kam, t: 0, T: 2.3 };
    F.T = 2.7;
    tor(0);
    document.body.dataset.ankommen = '1';
    return true;
  }
  // the first steps through the gate: the flight waits at its beginning, and its beginning walks
  function tor(dt) {
    const T = S.tor,
      F = GGANSICHT.S.fl;
    if (!F || F !== T.F) return torZu();
    T.t += dt;
    if (T.t < T.T) {
      const k = T.t / T.T,
        c = T.kam(k < 0.75 ? k * 1.14 : 1 - Math.pow(1 - k, 2) * 2.32),
        h = Math.hypot(c.b[0] - c.p[0], c.b[1] - c.p[1]);
      F.t = 0;
      F.A = Object.assign(F.A, {
        p: c.p,
        h: GGRUNDREIN.kompass(c.p, c.b),
        n: Math.atan2(c.b[2] - c.p[2], h) / RAD,
        fov: c.fov,
        nah: 0.08,
        d: null,
      });
      markDirty();
    } else if (F.t > F.T * 0.72) torZu();
  }
  let zuT = 0;
  function torZu() {
    S.tor = null;
    if (document.body.dataset.ankommen !== '1') return;
    // (the tools fade in)
    document.body.dataset.ankommen = '2';
    clearTimeout(zuT);
    zuT = setTimeout(() => (document.body.dataset.ankommen = ''), 900);
  }
  KERN.tick(dt => {
    S.uhr += dt;
    if (P.mode === 'walk' && !GGANSICHT.S.fl) S.zuletzt = S.uhr;
    if (S.geht) schritte(dt);
    if (S.tor) tor(dt);
  }, 'gg/gg_hinein');
  return { vor, ankommen, S };
})();
window.GGHINEIN = GGHINEIN;
