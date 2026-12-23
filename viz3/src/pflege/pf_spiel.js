// ===================== v25-pflege 3: the game behind the plan (PFSPIEL) =====================
// pf_plan.js is pure; here it hears what it cannot know: which devices stand in the draft, what the clock and the calendar say, the weather over the garden,
// how often somebody is there (the two questions of „Versorgung“, pav-vs-v1). Nothing runs by itself: every question is answered when it is asked.
import { SAVE } from '../core/save.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { VSNUTZ } from '../vs/vs_nutzung.js';
import { PFGERAET } from './pf_geraete.js';
import { PFPLAN } from './pf_plan.js';
export const PFSPIEL = (() => {
  let typen = null;
  const kennt = typ => {
    typen = typen || new Set(Object.values(PFGERAET).flatMap(r => [].concat(r.typ)));
    return typen.has(typ);
  };
  // the devices of the draft that is shown, their options with defaults
  const geraete = () =>
    ((GBAU.state && GBAU.state.items) || [])
      .filter(it => kennt(it.typ) && GBKAT.typ(it.typ))
      .map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o: GBKAT.opts(it.typ, it.o) }));
  const jetzt = () => ({
    datum: new Date(((DN.e0 || 0) + Math.floor(CLOCK.t / 1440)) * 864e5),
    stunde: (CLOCK.t / 60) % 24,
  });
  const wetter = () => {
    const S = window.WETTER && window.WETTER.S;
    if (!S) return {};
    const w = S.w || {};
    return {
      regen: (S.cur.rain || 0) + (S.cur.snow || 0),
      nass: S.wet || 0,
      temp: Number.isFinite(w.temp) ? w.temp : null,
      hell: 1 - 0.75 * (S.cur.cover || 0),
    };
  };
  const wer = () => {
    let v = null;
    try {
      v = SAVE.get('pav-vs-v1');
    } catch (e) {}
    return VSNUTZ.ok(v && v.nutz).wie;
  };
  Object.assign(PFPLAN.quelle, { geraete, jetzt, wetter, wer });
  return { geraete, jetzt, wetter, wer, neu: () => (typen = null) };
})();
window.PFSPIEL = PFSPIEL;
