// ===================== v26: the lights of the evening – one clock, one switch, one strength (ABEND) =====================
// Eight places lit the garden in the evening, and each worked out for itself when it is dark: the wooden house from 4° of the sun over the horizon, furnished
// rooms from 2.5°, the bungalow's windows from 1°, lanterns and candles from −1.2°, the path lights from −2°, wagon and yurt from −3°, the brook on
// a scale of its own. And „Alle Lichter an“ reached only the lanterns and candles: put out, the brook and the houses went on shining. Now all ask here.
//   ABEND.an       should the lights in the garden burn: by themselves in the dark, or as somebody chose
//   ABEND.drin     the same for the lamps in the houses (a room is dark before the garden is)
//   ABEND.hand     null, or what somebody chose for this night or this day (true, false)
//   ABEND.alle(v)  the switch for all of them: true on, false off, null by themselves → what holds now
//   ABEND.mal      counts how often it was used: a single lamp switched by hand before that no longer goes its own way
//   ABEND.nr       counts the evenings: how often the lights came on
//   ABEND.nacht    is it dark outside (by the clock, also in the plan, which always shows midday)
//   ABEND.dunkel   how much one would see of what shines itself, ABEND.tief how far a lamp wins over the sky: 0 … 1 (time/abend_rein.js), without the switch
//   ABEND.glut     as dunkel, for the lights of the garden, with the switch; ABEND.haus as tief, for the lamps in the houses, with the switch
//   ABEND.laeuft   they are just coming on or going out; ABEND.sofort() without that (pictures, tests)
import { KERN } from '../core/kern.js';
import { LATE } from '../core/late.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { CLOCK } from './clock.js';
import { DN } from './daynight.js';
import { ABENDREIN as REIN } from './abend_rein.js';
export const ABEND = (() => {
  const S = { an: false, drin: false, nacht: false, dunkel: 0, tief: 0, w: 0, wd: 0, mal: 0, nr: 0 };
  let hand = null, // { an, nacht }
    el0 = null,
    acc = 9;
  // the height of the sun by the clock, and as the picture shows it (the plan stands in a neutral midday light)
  function hoehe() {
    if (DN.mode === 'night') return [-20, -20];
    if (DN.active) {
      const el = DN.sky(DN.jdOf(CLOCK.t)).sunEl;
      return [el, DN.state && DN.state.top ? DN.state.sunEl : el];
    }
    // the photographed moods without a clock (day, gold, dusk): what is left of the sun
    const d = sun.visible ? 1 - Math.max(0, sun.intensity) / 1.2 : 1,
      el = d > 0.5 ? -4 : 20;
    return [el, el];
  }
  function schau(gleich) {
    const [uhr, bild] = hoehe(),
      u = REIN.stufe(uhr),
      b = REIN.stufe(bild);
    hand = REIN.gilt(hand, u.nacht);
    S.nacht = u.nacht;
    S.dunkel = b.dunkel;
    S.tief = b.tief;
    S.drin = hand ? hand.an : u.drin;
    const an = hand ? hand.an : u.nacht;
    if (an && !S.an) S.nr++;
    S.an = an;
    // (the clock was set: what would have come on in between burns already)
    if (gleich || el0 === null || Math.abs(uhr - el0) > 1.5) {
      S.w = S.an ? 1 : 0;
      S.wd = S.drin ? 1 : 0;
    }
    el0 = uhr;
  }
  function alle(v) {
    if (v === undefined) return S.an;
    hand = v === null ? null : { an: !!v, nacht: S.nacht };
    S.mal++;
    schau();
    markDirty(true);
    return S.an;
  }
  function sofort() {
    schau(true);
  }
  const laeuft = () => S.w !== (S.an ? 1 : 0) || S.wd !== (S.drin ? 1 : 0);
  KERN.tick(dt => {
    if ((acc += dt) > 0.3) {
      acc = 0;
      schau();
    }
    if (!laeuft()) return;
    const dauer = hand ? 0.5 : 1.2;
    S.w = REIN.gleite(S.w, S.an ? 1 : 0, dt, dauer);
    S.wd = REIN.gleite(S.wd, S.drin ? 1 : 0, dt, dauer);
  }, 'time/abend');
  return {
    S,
    alle,
    sofort,
    get an() {
      return S.an;
    },
    get drin() {
      return S.drin;
    },
    get hand() {
      return hand ? hand.an : null;
    },
    get nacht() {
      return S.nacht;
    },
    get mal() {
      return S.mal;
    },
    get nr() {
      return S.nr;
    },
    get dunkel() {
      return S.dunkel;
    },
    get tief() {
      return S.tief;
    },
    // (switched on by day they burn too: hardly to be seen)
    get glut() {
      return S.w * Math.max(S.dunkel, hand && hand.an ? 0.12 : 0);
    },
    get haus() {
      return S.wd * S.tief;
    },
    get laeuft() {
      return laeuft();
    },
  };
})();
LATE.ABEND = ABEND;
window.ABEND = ABEND;
