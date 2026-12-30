// ===================== natur-erleben 5: the light one plans by (GGTAGLICHT) =====================
// 23.12.2026, found in the pictures: whoever opened „Garten planen“ saw the garden at half past seven, the sun flat behind the trees, the whole lawn in their
// shadow – the first impression, and the picture one works in for hours. Now the planner opens in the finest light of its day: the sun half high and from the
// side, so that roofs, trees and ways stand out, under a clear sky – with the internet the game shows the real weather of its day, often enough a grey one, and
// no test ever saw that (wetter/wetter.js asks nothing in an automated browser). It is lent: the game's clock waits (time/clock.js leihe), clock and weather
// are as they were when one leaves. A season, an hour, a mood, a weather one chooses stays until then; „Zurück zu heute“ leads back to this light.
//   GGTAGLICHT.schoen()   that hour (minutes) for the day there is
//   GGTAGLICHT.frueh(ja)  the light before the planner is there, while the page loads (natur-start)
//   GGTAGLICHT.S          { vor: the game's own day, minute and weather while the planner is open, or null; wetter: the one lent }
import { KERN } from '../core/kern.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { BLENDE } from '../render/blende.js';
import { LAGE } from '../core/gartenrahmen.js';
import { P } from '../game/walkable.js';
import { WETTER } from '../wetter/wetter.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGRUNDREIN } from './gg_rundgang_rein.js';
import { GGSONNE } from './gg_sonne.js';
import { GGSTIMMUNG } from './gg_stimmung.js';
export const GGTAGLICHT = (() => {
  const S = { vor: null, wetter: '' };
  const tag = () => Math.floor(CLOCK.t / 1440);
  // the hours of this day, looked through every ten minutes for the view from above as the planner opens it
  function schoen() {
    const n = tag() * 1440,
      L = [];
    for (let m = 6 * 60; m <= 20 * 60; m += 10) {
      const s = DN.sky(DN.jdOf(n + m));
      if (s && s.sunEl > 4) L.push({ m, el: s.sunEl, az: s.sunAz });
    }
    // (the sun counts from true north, the views as the map lies: time/daynight.js NORD)
    const nord = LAGE.an ? (LAGE.nord ?? 2.99) : 0;
    return GGRUNDREIN.schoenste(
      L.map(q => Object.assign(q, { az: q.az + nord })),
      window.SITE.seite ?? LAGE.az(GGAR.AZ_GANZ)
    );
  }
  let will = 0; // s: the planner opened before sun and sky were there – asked again so long
  function an() {
    if (S.vor || CLOCK.warp) return;
    if (!DN.active || DN.mode !== 'auto') return void (will = will || 8);
    will = 0;
    const m = schoen();
    if (m === null) return;
    S.vor = { e0: DN.e0, t: CLOCK.t, preset: WETTER.S.preset };
    CLOCK.leihe(true);
    CLOCK.t = tag() * 1440 + m;
    // (snow that lies stays, a weather tried before too)
    if (!WETTER.S.preset && !(WETTER.S.snowC > 0.25)) {
      WETTER.preset((S.wetter = luft()));
      WETTER.snap();
    }
    DN.update(true);
  }
  // from above nothing stirs, on foot a light breeze goes through grass and crowns
  const luft = () => (P.mode === 'walk' ? 'sonnig' : 'planer');
  function aus() {
    const V = S.vor;
    will = 0;
    if (!V) return;
    S.vor = null;
    GGSONNE.heute(); // (what was chosen goes, its weather too)
    DN.e0 = V.e0;
    CLOCK.leihe(false);
    CLOCK.t = V.t;
    S.wetter = '';
    if (WETTER.S.preset !== V.preset) {
      WETTER.preset(V.preset);
      WETTER.snap();
    }
    DN.update(true);
  }
  KERN.on('gg:modus', d => {
    if (d && !!d.on !== !!S.vor) BLENDE.ueber(d.on ? an : aus, { ms: 900, kind: 'motion' });
  });
  // where there is nothing but the garden (SITE.nurGarten: no game with a day and a weather of its own to go back to), the plain mode of a phone has this light, too
  if (window.SITE.nurGarten) KERN.on('gbau:modus', d => d && d.on && !(window.GG && window.GG.kommt()) && an());
  let acc = 0;
  KERN.tick(dt => {
    if (will > 0) {
      will -= dt;
      if (DN.active) an();
    }
    if (!S.wetter || (acc += dt) < 0.5) return;
    acc = 0;
    const w = luft();
    if (w !== S.wetter && WETTER.S.preset === S.wetter && !GGSTIMMUNG.cur) WETTER.preset((S.wetter = w));
  }, 'gg/gg_tageslicht');
  // natur-start: the planner is on its way while the page still loads (modus/modus.js): its light is there before the first picture is prepared. false: somebody chose another mode meanwhile
  const frueh = ja => (ja ? an() : S.vor && !(window.GG && window.GG.on) && aus());
  return { S, schoen, frueh };
})();
window.GGTAGLICHT = GGTAGLICHT;
