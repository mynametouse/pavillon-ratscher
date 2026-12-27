// ===================== V53: building after dark (GGSLICHT) =====================
// Falko, 27.12.2026, 9:35: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt.“ Whatever is built in the garden (gg/gg_schau.js), the workshop too
// (gg/gg_werkbau.js): when it gets dark, two floodlights on tripods burn beside it (gg/gg_dinge_licht.js baustrahler). Their places are kept free from the first step on, and they stay there
// when one film goes straight on into the next. And the switch „Abend“: the same day after dark.
//   GGSLICHT.abend(on?)  evening by the clock, once more: the time it was before      GGSLICHT.heim()  back to that time (at the end)
//   GGSLICHT.an(B)       the stage B begins      GGSLICHT.aus(weiter)  it is over (weiter: another one follows at once)      .S { orte: where they stand, da: they are up }
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { ABEND } from '../time/abend.js';
import { GGDINGE } from './gg_dinge.js';
import { GGSLREIN } from './gg_schau_licht_rein.js';
export const GGSLICHT = (() => {
  // ---------------------------------------------------------------- the switch ----------------------------------------------------------------
  let vor = null; // the time before it was used
  function setze(t) {
    if (CLOCK.warp) CLOCK.cancel();
    CLOCK.t = t;
    CLOCK.ui();
    DN.update(true);
    ABEND.sofort();
    markDirty(true);
  }
  const dunkel = t => DN.sky(DN.jdOf(t)).sunEl < -5;
  function abend(an = !ABEND.nacht) {
    if (an === ABEND.nacht) return an;
    const t0 = CLOCK.t,
      tag = Math.floor(t0 / 1440) * 1440;
    let t = vor;
    if (an) {
      let m = 16 * 60;
      while (m < 23.5 * 60 && DN.sky(DN.jdOf(tag + m)).sunEl > -7) m += 10;
      t = tag + m;
    } else if (t === null || dunkel(t)) t = tag + 13 * 60;
    vor = t === vor ? null : (vor ?? t0);
    window.BLENDE.ueber(() => setze(t), { ms: 700, min: 0.2, max: 2.5 }); // (render/blende.js comes later)
    KERN.emit('schau:abend', { an });
    return an;
  }
  function heim() {
    if (vor === null) return;
    const t = vor;
    vor = null;
    setze(t);
  }
  // ---------------------------------------------------------------- the lights ----------------------------------------------------------------
  const S = { orte: [], da: false }; // orte: on the site, in metres
  let B = null,
    G = [];
  const boden = (x, y) => (z => (Number.isFinite(z) ? z : 0))(KERN.ground ? KERN.ground(x, y) : 0);
  function auf() {
    const R = B.P.bauH,
      m = [(R[0] + R[1]) / 2, (R[2] + R[3]) / 2];
    for (const o of S.orte)
      GGDINGE.bau(
        'baustrahler',
        g => {
          if (!g || !B) return;
          const [x, y] = B.vonOrt(o[0], o[1]);
          g.position.set(x, boden(o[0], o[1]) - B.gz, -y);
          // (its front is its own +y: towards the middle of what is built)
          g.rotation.y = Math.atan2(x - m[0], m[1] - y);
          B.G.add(g);
          g.updateMatrixWorld(true);
          G.push(g);
          GGDINGE.licht(g, true);
        },
        { schatten: true }
      );
    markDirty(true);
  }
  function ab() {
    for (const g of G) GGDINGE.weg(g);
    G = [];
  }
  function an(b) {
    aus(true);
    B = b;
    const P = GGSLREIN.plaetze(B.P, B.HIND, 2, S.orte.map(o => B.vonOrt(o[0], o[1]))); // prettier-ignore
    S.orte = P.map(p => B.zuOrt(p[0], p[1]));
    GGSLREIN.sperre(B.P, P);
    schau();
  }
  function aus(weiter) {
    ab();
    S.da = false;
    B = null;
    if (!weiter) S.orte = [];
  }
  function schau() {
    const soll = !!B && ABEND.nacht;
    if (soll === S.da) return;
    S.da = soll;
    if (soll) auf();
    else ab();
  }
  let acc = 0;
  KERN.tick(dt => {
    if (!B || (acc += dt) < 0.2) return;
    acc = 0;
    schau();
  }, 'gg/gg_schau_licht');
  return {
    S,
    abend,
    heim,
    an,
    aus,
    get vor() {
      return vor;
    },
  };
})();
window.GGSLICHT = GGSLICHT;
