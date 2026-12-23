// ===================== natur-stimmung: the planner's moods – one click for hour, season and weather (GGSTIMMUNG) =====================
// To look at a draft in its best (or its hardest) light: Morgennebel, Sommermittag, Nach dem Regen, Abendlicht, Lampenabend, Herbst,
// Schnee. The seven sit at the top of the small menu „Jahreszeit und Licht“ (gg/gg_sonne.js), each a little painted sky; a second click
// or „Zurück zu heute“ brings back the day, the hour and the weather there were. The weather is only tried (WETTER.preset), never saved.
// What the moods are: render/stimmung_rein.js MOODS.
import { KERN } from '../core/kern.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { WXSKY } from '../wetter/wx_sky.js';
import { STIMMUNG } from '../render/stimmung.js';
import { STIMREIN } from '../render/stimmung_rein.js';
import { GGSONNE } from './gg_sonne.js';
export const GGSTIMMUNG = (() => {
  const MOODS = STIMREIN.MOODS;
  // cur: the mood shown; vor: the weather tried before the first mood ({ preset }), null: nothing to bring back
  const S = { cur: '', vor: null, wetter: '' };
  function waehle(k) {
    const M = MOODS[k];
    if (!M) return false;
    if (S.cur === k) return zurueck();
    if (!S.vor) S.vor = { preset: WETTER.S.preset };
    const e = GGSONNE.nachher(M.m, M.d),
      // the sun's times of that day (minutes of the local day)
      n = Math.floor(CLOCK.t / 1440),
      alt = DN.e0;
    let rs = { up: null, down: null };
    try {
      DN.e0 = e - n;
      rs = DN.riseSet(CLOCK.t, 'sun');
    } finally {
      DN.e0 = alt;
    }
    const h = STIMREIN.uhrzeit(k, rs.up == null ? null : rs.up / 60, rs.down == null ? null : rs.down / 60);
    S.cur = k;
    S.wetter = M.w;
    GGSONNE.stelle(e, h);
    WETTER.preset(M.w);
    WETTER.snap();
    if (DN.active) DN.update(true);
    freieSonne();
    STIMMUNG.nebel(k === 'nebel' ? 1.15 : 1);
    KERN.emit('stimmung', { mood: k });
    const G = window.GG;
    if (G && G.neu) G.neu();
    return true;
  }
  // a mood shows its light: the clouds are pushed on until none stands before the sun
  function freieSonne() {
    const st = DN.state,
      T = WXSKY.U.wxT.value,
      d = DN.SU.sunD.value;
    if (!st || st.sunEl < 0.5 || WXSKY.W.cover < 0.03) return;
    for (let k = 0; k < 60; k++) {
      const m = Math.max(
        WXSKY.deck(d.x, Math.max(d.y, 0.02), d.z),
        WXSKY.deck(d.x + 0.05, Math.max(d.y, 0.02), d.z + 0.05),
        WXSKY.deck(d.x - 0.05, Math.max(d.y, 0.02), d.z - 0.05)
      );
      if (m < 0.03 || WXSKY.W.cover > 0.9) break;
      T.x += 0.37;
      T.y += 0.21;
    }
    WXSKY.S.maskT = 1;
    WXSKY.tick(0, false);
    DN.update(true);
  }
  // the weather as before (the day and the hour are GGSONNE's); nurName: only the mood's name goes (another hour in the same weather)
  function weg(nurName) {
    if (!S.cur && !S.vor) return;
    S.cur = '';
    STIMMUNG.nebel(1);
    if (!nurName && S.vor) {
      // (another weather tried in the clock window meanwhile stays)
      if (WETTER.S.preset === S.wetter) {
        WETTER.preset(S.vor.preset);
        WETTER.snap();
      }
      S.vor = null;
    }
    KERN.emit('stimmung', { mood: '' });
  }
  function zurueck() {
    GGSONNE.heute();
    return true;
  }
  const html = () =>
    `<div class="gg-stim" role="group" aria-label="Stimmung">${Object.entries(MOODS)
      .map(
        ([k, M]) =>
          `<button type="button" class="gg-stim-b gg-stim-${k}" data-stim="${k}" aria-pressed="${S.cur === k}" title="${M.tipp}"><i></i><span>${M.name}</span></button>`
      )
      .join('')}</div>`;
  GGSONNE.zusatz({
    html,
    klick: b => (b.dataset.stim ? (waehle(b.dataset.stim), true) : false),
    name: () => (S.cur ? MOODS[S.cur].name : ''),
    weg,
  });
  return {
    waehle,
    zurueck,
    get cur() {
      return S.cur;
    },
    S,
    MOODS,
  };
})();
window.GGSTIMMUNG = GGSTIMMUNG;
