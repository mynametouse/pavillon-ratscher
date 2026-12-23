// ===================== natur-erleben 4: going in (GGHINEIN) =====================
// 23.12.2026: „Der Wechsel zwischen Planen und Gehen soll sich anfühlen wie Hineingehen.“ The quick flights between the views (gg/gg_ansicht.js) stay as they
// are; what is new is that one arrives:
//   on foot        coming down takes its time (1.65 s, 0.95 when one was down there a moment ago), over the crowns instead of through them. The figure walks the
//                  last steps to its place, one hears them on the ground that lies there, and the garden's sound opens on the way (audio/audio.js: the ear
//                  goes with the camera)
//   the plan       its light is always that of noon; leaving or entering it the two pictures dissolve into each other instead of switching
//   the first time whoever chose „Garten planen“ on the start page comes in by the gate and over the bridge at eye height, then the picture dissolves into the garden
//                  from above; the tools come to hand up there
//   GGHINEIN.vor(von, zu)       gg_ansicht.js asks it right before a flight changes the view (P.mode of both)
//   GGHINEIN.ankommen(immer)    the first time; immer: also without the click on the start page
//   GGHINEIN.senken()           the Vogelblick settles: from a breath too far away to where it is
//   GGHINEIN.S                  its state (immer: also while the page is frozen, for its test)
// A click, a key or the next change of view ends it at once, everything stands where it would have stood without it. Nothing of it with „weniger Bewegung“.
import { FAR0, CAMSET, GGCAM } from '../game/camera.js';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MOTION } from '../render/render.js';
import { BLENDE } from '../render/blende.js';
import { DN } from '../time/daynight.js';
import { keys } from '../game/input.js';
import { floorAt, P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGRUNDREIN } from './gg_rundgang_rein.js';
import { GGRUNDGANG } from './gg_rundgang.js';
export const GGHINEIN = (() => {
  const LANG = 1.65, // s, down into the garden
    KURZ = 0.95, // … when one was there a moment ago
    EBEN = 14, // s: a moment
    WEG = 1.35, // m the figure walks at the end
    TOR = 3.8, // s in by the gate …
    TORWEG = 5.4; // … and how far (m)
  const S = {
    immer: false,
    uhr: 0,
    zuletzt: -99,
    von: null, // the view the flight leaves
    geht: null, // the figure on its last steps: { F: the flight, z: its place, d: which way, L: how far, schritt, x, y }
    gewaehlt: false, // „Garten planen“ was clicked on the start page
    da: false, // one has come in by the gate
    tor: null, // coming in: { kam, t }
    sinkt: null, // the Vogelblick settles: { r: where it will be, t, ist }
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
    if (S.tor) torZu();
    S.sinkt = null;
    if (!geht() || (von === 'top') === (zu === 'top')) return;
    // (something else dissolves already – a finished garden coming up: this change happens under the same picture)
    if (!safe(() => DN.active, false) || BLENDE.S.wartet) return;
    S.n.blende++;
    BLENDE.halte('motion', zu === 'top' ? '' : 'hinein');
    BLENDE.bald({ min: 0.04, max: 0.5, ms: 460 });
  }
  // ---------------- down on foot ----------------
  // how far back from its place the figure can begin: free and level all the way
  function weg(z, d) {
    if (PLAY.seat || Math.abs(z.feet - boden(z.x, z.y)) > 0.25) return 0;
    const frei = GGANSICHT.steht();
    let L = 0,
      h = z.feet;
    for (let s = WEG / 5; s <= WEG + 1e-6; s += WEG / 5) {
      const x = z.x - d[0] * s,
        y = z.y - d[1] * s,
        f = floorAt(x, y, boden(x, y) + 0.4);
      if (!frei(x, y) || Math.abs(f - h) > 0.1) break;
      h = f;
      L = s;
    }
    return L > 0.5 ? L : 0;
  }
  // how steeply it comes down: the first way that leads through no crown and no house (else the one with the least of it)
  function steil(F) {
    const H = GGANSICHT.hindernisse(),
      B = GGANSICHT.eigeneKamera();
    let best = null;
    for (const q of [0, 0.5, 1, 1.7, 2.6, 4]) {
      let n = 0;
      for (let i = 2; i < 30; i++) {
        const p = GGAR.flug(F.A, B, GGAR.ease(i / 30), boden, q).p;
        if (
          H.kronen.some(
            k => Math.hypot((p[0] - k.x) / (k.rh + 0.4), (p[1] - k.y) / (k.rh + 0.4), (p[2] - k.z) / (k.rv + 0.4)) < 1
          ) ||
          H.koerper.some(k => p[2] < k.z1 + 0.3 && GGAR.inPoly(p[0], p[1], k.poly))
        )
          n++;
      }
      if (!best || n < best.n) best = { n, q };
      if (!n) break;
    }
    return best.q;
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
    if (!d || !d.an || !F || d.v !== 'fuss' || S.von === 'walk' || !geht()) return void (S.geht = null);
    const kurz = S.uhr - S.zuletzt < EBEN,
      a = P.yaw * RAD,
      z = { x: P.x, y: P.y, feet: P.feet },
      r = [Math.sin(a), Math.cos(a)],
      L = kurz ? 0 : safe(() => weg(z, r), 0);
    F.T = Math.max(F.T, kurz ? KURZ : LANG);
    F.steil = safe(() => steil(F), 0);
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
      safe(() => window.KLANG.schrittBei(P.x, P.y, 0.3));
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
    if ((!wollte && !immer) || S.da || P.mode !== 'orbit' || CAMSET.fn || !geht()) return false;
    const W = safe(() => GGRUNDGANG.lies(), null),
      A = W && safe(() => GGRUNDREIN.ankommen(W, { weg: TORWEG }), null);
    if (!A) return false;
    // (the way up to the whole garden is not flown: it would lead through the trees at the gate)
    if (GGANSICHT.fliegt) {
      GGANSICHT.S.fl = null;
      GGCAM.fn = null;
      document.body.dataset.ggFlug = '';
    }
    S.da = true;
    S.n.tor++;
    S.tor = { kam: A.kam, t: 0, tritt: 0 };
    // the figure waits where one has come in, looking along the way: „Zu Fuß“ goes on from there
    const e = GGRUNDREIN.ankommen(W, { weg: TORWEG + 4 }).kam(1),
      q = safe(() => GGANSICHT.platz(e.p[0], e.p[1]), null);
    if (q && q.ok) {
      Object.assign(P, { x: q.x, y: q.y, yaw: GGRUNDREIN.kompass(e.p, e.b), pitch: -2, vz: 0, air: false });
      P.body = P.yaw;
      P.feet = floorAt(q.x, q.y, boden(q.x, q.y) + 0.6);
    }
    CAMSET.fn = torKamera;
    document.body.dataset.ankommen = '1';
    markDirty(true);
    return true;
  }
  function torKamera() {
    const T = S.tor;
    if (!T) return false;
    // (no stop at the end: the picture dissolves while one still walks)
    const c = T.kam(Math.min(1, T.t / (TOR + 0.4)));
    cam.near = 0.08;
    cam.far = FAR0();
    cam.up.set(0, 1, 0);
    cam.position.set(c.p[0], c.p[2], -c.p[1]);
    cam.lookAt(c.b[0], c.b[2], -c.b[1]);
    cam.fov = c.fov;
    cam.updateProjectionMatrix();
    return true;
  }
  let zuT = 0;
  function torZu(weich) {
    if (!S.tor) return;
    if (weich) BLENDE.halte('motion');
    S.tor = null;
    if (CAMSET.fn === torKamera) CAMSET.fn = null;
    markDirty(true);
    if (weich) {
      senken();
      BLENDE.bald({ min: 0.05, max: 0.7, ms: 1100 });
    }
    // (the tools fade in)
    document.body.dataset.ankommen = '2';
    clearTimeout(zuT);
    zuT = setTimeout(() => (document.body.dataset.ankommen = ''), 1000);
  }
  for (const k of ['pointerdown', 'keydown', 'wheel'])
    window.addEventListener(k, () => S.tor && S.tor.t > 0.15 && torZu(), { capture: true, passive: true });
  // ---------------- the view from above settles ----------------
  function senken() {
    if (P.mode === 'orbit' && geht()) S.sinkt = { r: P.r, t: 0, ist: P.r };
  }
  function sinken(dt) {
    const Q = S.sinkt;
    // (whoever turns the wheel or changes the view has it at once)
    if (P.mode !== 'orbit' || Math.abs(P.r - Q.ist) > 1e-6) return void (S.sinkt = null);
    Q.t += dt;
    const k = Math.min(1, Q.t / 2.4);
    Q.ist = P.r = Q.r * (1 + 0.075 * Math.pow(1 - k, 3));
    MOTION.lastMove = performance.now();
    markDirty();
    if (k >= 1) {
      P.r = Q.r;
      S.sinkt = null;
    }
  }
  KERN.tick(dt => {
    S.uhr += dt;
    if (P.mode === 'walk' && !GGANSICHT.S.fl) S.zuletzt = S.uhr;
    if (S.geht) schritte(dt);
    if (S.sinkt) sinken(dt);
    if (S.tor) {
      // (one sets out when the light of the planner has come in)
      if (!BLENDE.S.wartet) S.tor.t += dt;
      MOTION.lastMove = performance.now();
      markDirty();
      const n = Math.floor((S.tor.t / TOR) * (TORWEG / 0.74));
      if (n > S.tor.tritt) {
        S.tor.tritt = n;
        const p = S.tor.kam(S.tor.t / (TOR + 0.4)).p;
        safe(() => window.KLANG.schrittBei(p[0], p[1], 0.26));
      }
      if (S.tor.t >= TOR) torZu(true);
    }
  }, 'gg/gg_hinein');
  return { vor, ankommen, senken, S };
})();
window.GGHINEIN = GGHINEIN;
