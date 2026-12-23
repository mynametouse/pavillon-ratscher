// ===================== natur-aussen: what the small lamps of the evening light up, and the switch for all of them (GGABEND) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, … auf den Wiesen, … das flackernde Lagerfeuer …
// stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen gemütlich macht“. A lamp in the garden shows three things: the lamp itself (its glass, its
// flame), its glow (gg_dinge_schein.js) – and that the grass, the wall, the chair and the face next to it are lit. That third part is this module: every
// lamp that burns is noted here, and the ones that matter for the picture are written into the one array of numbers that all materials of the garden read
// (core/assets.js NAHLICHT – no point light, no new program). There is room for fourteen; are there more, the ones farthest from the eye are taken
// together – ten candles on a far table are one light. Flames flicker, each after its own number, and the light moves a little with them.
//   GGABEND.melde(key, l)    a lamp burns: { x, y, z } site metres, farbe 0x…, cd its strength (candela: 1 a candle, 60 a camp fire), weite how far it
//                            reaches (m), gr its size (m: a big one lights softer), fl its flicker 0 … 1, s a number; an: false: noted, but dark
//   GGABEND.weg(key)         it is gone
//   GGABEND.alle(v)          the switch: true all lights on, false all off, null by themselves (on at dusk) → what holds now
//   GGABEND.an               should the garden's lights burn now
//   GGABEND.dran(x, y)       … and has the turn come to the one at (x, y)? They do not all come on at once: the near ones first, in four seconds the last
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, NAHLICHT } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { RENDER } from '../render/render.js';
import { GGLICHTREIN as REIN } from './gg_dinge_abend_rein.js';
export const GGABEND = (() => {
  const S = { lampen: 0, felder: 0, geschrieben: 0, hand: null, nr: 0 }; // nr: counts the evenings – how often the lights came on
  const L = new Map(); // key → { p: [x, y, z] three's world, c: [r, g, b], cd, w, gr, fl, s, an }
  const V = NAHLICHT.v.value,
    N = NAHLICHT.n,
    // on the graphics tier for slow computers fewer of them: every point of the picture reckons with each
    platz = () => (RENDER.tier === 'schnell' ? 8 : N);
  let neu = true,
    ruhig = false, // nothing flickers and nothing moves: the numbers stand
    t = 0,
    acc = 0,
    takt = 0;
  // the places in the array: { p, c, w, gr, fl, s, k: how much of it shows (0 … 1), z: the group it stands for, or null (fading out) }
  const FELD = [];
  function melde(key, l) {
    const h = l.farbe ?? 0xffb060,
      q = v => Math.pow(((h >> v) & 255) / 255, 2.2),
      e = {
        p: [l.x, l.z, -l.y],
        c: [q(16), q(8), q(0)],
        cd: l.cd ?? 3,
        w: l.weite ?? 4,
        gr: l.gr ?? 0.12,
        fl: l.fl ?? 0,
        s: l.s ?? (l.x * 7.13 + l.y * 3.71) % 97,
        an: l.an !== false,
      };
    const a = L.get(key);
    if (a && a.an === e.an && a.cd === e.cd && a.p.every((v, i) => Math.abs(v - e.p[i]) < 1e-3)) return;
    L.set(key, e);
    S.lampen = L.size;
    neu = true;
  }
  function weg(key) {
    if (L.delete(key)) {
      S.lampen = L.size;
      neu = true;
    }
  }
  // natur-innen: this light knows no walls – what burns in a closed room nobody is in lights nothing (gg/gg_innen_fenster.js says which: f(p) → true)
  let wand = null;
  function hinterWand(f) {
    wand = f;
    neu = true;
  }
  // which lamps the array holds: what is lit, taken together from afar until there is room
  function waehle() {
    neu = false;
    const c = [cam.position.x, cam.position.y, cam.position.z],
      G = REIN.gruppen(
        [...L.values()].filter(l => l.an && !(wand && wand(l.p))), // natur-innen: wand
        c,
        platz()
      );
    // a group keeps the place that lit nearly the same spot before: the light slides over instead of jumping
    const frei = new Set(FELD);
    for (const g of G) {
      let best = null,
        bd = 2.2;
      for (const f of frei) {
        const d = Math.hypot(f.p[0] - g.p[0], f.p[1] - g.p[1], f.p[2] - g.p[2]);
        if (d < bd) {
          bd = d;
          best = f;
        }
      }
      if (best) {
        frei.delete(best);
        best.z = g;
      } else g.offen = true;
    }
    for (const f of frei) f.z = null;
    for (const g of G) {
      if (!g.offen) continue;
      delete g.offen;
      FELD.push({ p: g.p.slice(), c: g.c.slice(), w: g.w, gr: g.gr, fl: g.fl, s: g.s, k: 0, z: g });
    }
    S.felder = G.length;
  }
  function schreibe(dt) {
    let unruhig = false;
    const zu = Math.min(1, dt * 5);
    for (let i = FELD.length - 1; i >= 0; i--) {
      const f = FELD[i],
        z = f.z;
      if (z) {
        const d =
          Math.abs(1 - f.k) + Math.hypot(f.p[0] - z.p[0], f.p[1] - z.p[1], f.p[2] - z.p[2]) + Math.abs(f.c[0] - z.c[0]);
        if (d > 0.004) unruhig = true;
        f.k += (1 - f.k) * zu;
        for (let j = 0; j < 3; j++) {
          f.p[j] += (z.p[j] - f.p[j]) * zu;
          f.c[j] += (z.c[j] - f.c[j]) * zu;
        }
        f.w += (z.w - f.w) * zu;
        f.gr += (z.gr - f.gr) * zu;
        f.fl = z.fl;
        f.s = z.s;
      } else {
        unruhig = true;
        f.k -= dt * 4;
        if (f.k <= 0.01) FELD.splice(i, 1);
      }
    }
    // (while some fade out there can be more than there is room for: the strongest are written)
    const F =
      FELD.length > platz()
        ? FELD.slice()
            .sort((a, b) => b.k * b.c[0] - a.k * a.c[0])
            .slice(0, platz())
        : FELD;
    if (F.length) {
      const m = [0, 0, 0];
      for (const f of F) for (let j = 0; j < 3; j++) m[j] += f.p[j] / F.length;
      let r = 0;
      for (const f of F) r = Math.max(r, Math.hypot(f.p[0] - m[0], f.p[1] - m[1], f.p[2] - m[2]) + f.w);
      V[0] = m[0];
      V[1] = m[1];
      V[2] = m[2];
      V[3] = r;
    } else V[3] = 0;
    for (let i = 0; i < N; i++) {
      const f = F[i],
        o = 4 + i * 8;
      if (!f) {
        V[o + 3] = 0;
        continue;
      }
      const q = REIN.flacker(f.s, t, f.fl);
      if (f.fl > 0.01) unruhig = true;
      V[o] = f.p[0] + q.x;
      V[o + 1] = f.p[1] + q.y;
      V[o + 2] = f.p[2] + q.z;
      V[o + 3] = f.w;
      for (let j = 0; j < 3; j++) V[o + 4 + j] = f.c[j] * f.k * q.k;
      V[o + 7] = f.gr * f.gr + 0.07; // (never a point: what stands a hand away would burn out)
    }
    S.geschrieben++;
    return unruhig;
  }

  // without the slow coming on: for a picture taken at once (tools/garten/bilder.py, tests)
  function sofort() {
    seit = 99;
    waehle();
    for (let i = FELD.length - 1; i >= 0; i--) {
      const f = FELD[i];
      if (!f.z) {
        FELD.splice(i, 1);
        continue;
      }
      Object.assign(f, { p: f.z.p.slice(), c: f.z.c.slice(), w: f.z.w, gr: f.z.gr, k: 1 });
    }
    schreibe(0);
    ruhig = false;
  }

  // ---------------- the switch: on by themselves at dusk, or by hand until the day turns ----------------
  let hand = null, // { an, nacht }: what somebody chose, for this night or this day
    nacht = null,
    an = false;
  const istNacht = () => {
    try {
      if (DN.mode === 'night') return true;
      if (!DN.active) return false;
      return DN.sky(DN.jdOf(CLOCK.t)).sunEl < -1.2;
    } catch (e) {
      return false;
    }
  };
  // v25-erleben: at dusk the lights come on one after the other, outwards from where one stands (by hand: quicker). seit: s since the switch, von: the eye then
  let seit = 99,
    von = null,
    eile = 1;
  const dran = (x, y) => {
    if (seit > 6 || !von) return true;
    // (a number of its own for every place, so that two side by side do not come on in the same moment)
    const z = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    return seit * eile > Math.min(3.4, Math.hypot(x - von[0], y - von[1]) * 0.17) + z * 0.6;
  };
  function schalte() {
    const n = istNacht();
    if (n !== nacht) {
      nacht = n;
      if (hand && hand.nacht !== n) hand = null;
    }
    const v = hand ? hand.an : n;
    S.hand = hand ? hand.an : null;
    if (v === an) return;
    an = v;
    if (an) S.nr++;
    seit = an && !(window.FREEZE && !S.immer) ? 0 : 99; // v25-erleben
    von = [cam.position.x, -cam.position.z];
    eile = hand ? 2.4 : 1;
    KERN.emit('ggabend', { an, hand: !!hand });
  }
  function alle(v) {
    if (v === undefined) return an;
    hand = v === null ? null : { an: !!v, nacht: istNacht() };
    schalte();
    KERN.emit('ggabend', { an, hand: !!hand });
    markDirty(true);
    return an;
  }

  let ck = '';
  KERN.tick(dt => {
    if (seit < 90) seit += dt;
    acc += dt;
    if (acc > 0.35) {
      acc = 0;
      schalte();
      // the eye has moved a good step: other lamps may matter now (only when there are more than there is room for)
      const k =
        L.size > N
          ? Math.round(cam.position.x / 2) + '|' + Math.round(cam.position.y / 3) + '|' + Math.round(cam.position.z / 2)
          : '';
      if (k !== ck) {
        ck = k;
        neu = true;
      }
    }
    if (!L.size && !FELD.length) {
      if (V[3]) V[3] = 0;
      return;
    }
    t = (t + Math.min(dt, 0.1)) % 5000;
    takt += dt;
    if (neu) {
      waehle();
      ruhig = false;
    }
    if (ruhig || takt < 0.03) return;
    const u = schreibe(Math.min(takt, 0.1));
    takt = 0;
    if (!u) {
      ruhig = true;
      markDirty();
    } else if (FELD.some(f => f.fl <= 0.01 && f.k < 0.99)) markDirty(false, true); // (a lamp comes on; flames ask for their own pictures: GGSCHEIN)
  }, 'gg/gg_dinge_abend');
  return {
    S,
    L,
    FELD,
    V,
    melde,
    weg,
    hinterWand, // natur-innen
    alle,
    dran,
    sofort,
    istNacht,
    get an() {
      return an;
    },
    get hand() {
      return hand ? hand.an : null;
    },
  };
})();
window.GGABEND = GGABEND;
