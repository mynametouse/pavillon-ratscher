// ===================== natur-trupp: who builds along – the row of heads, the choice kept, the timetable of a plan (GGTRUPP) =====================
// Falko, 22.12.2026, 23:04: „… einstellen können, wie viele Personen mitbauen. 1 Person, 2, 3, 4 noch mehr Optionen haben beim Bauen.“ One choice
// for all buildings, made where it is needed: in the section „Echt bauen“, on the card while one watches or builds along. The arithmetic is
// gbau/gb_trupp.js, who does what then gg/gg_schau_buch.js; the row itself is drawn by gg/gg_schau_ui.js (koepfe).
//   GGTRUPP.wahl() → { n, tempo, werkzeug, wetter }   setze({ n: 2 })   da() → the persons of R.LEUTE, the one one plays first
//   GGTRUPP.plan(W) → the timetable (kept as long as nothing changes)   zeile(W) → the row and its sentence   klick(t) → was it for us?
// KERN: 'trupp:neu' { n, … } when something was chosen.
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { AVATAR } from '../game/avatar.js';
import { GBTRUPP } from '../gbau/gb_trupp.js';
import { GGSCHREIN } from './gg_schau_rein.js';
import { GGSCHUI } from './gg_schau_ui.js';
export const GGTRUPP = (() => {
  const KEY = 'pav-trupp-v1';
  const ok = v =>
    v === null || (!!v && typeof v === 'object' && v.v === 1 && Number.isInteger(v.n) && v.n >= 1 && v.n <= 6);
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Echt bauen: wie viele mitbauen, Tempo, Werkzeug', kind: 'json', def: null, check: ok });
  const WER = { m: 0, c: 1, f: 2 }; // AVATAR.kind → the person of the plan
  const ich = () => WER[AVATAR && AVATAR.kind] ?? 0;
  const wahl = () => GBTRUPP.wahl(SAVE.get(KEY));
  const da = () => GGSCHREIN.trupp(wahl().n, ich());
  function setze(q) {
    const a = wahl(),
      b = GBTRUPP.wahl({ ...a, ...q });
    if (Object.keys(b).every(k => a[k] === b[k])) return false;
    SAVE.set(KEY, { v: 1, n: b.n, tempo: b.tempo, werkzeug: b.werkzeug, wetter: b.wetter });
    KERN.emit('trupp:neu', b);
    return true;
  }
  const PLAENE = new WeakMap();
  function plan(W) {
    if (!W || !W.schritte) return null;
    const c = wahl(),
      k = [c.n, c.tempo, c.werkzeug, c.wetter].join();
    let e = PLAENE.get(W);
    if (!e || e.k !== k) PLAENE.set(W, (e = { k, E: GBTRUPP.plan(W, c) }));
    return e.E;
  }
  // the row of heads with what it means for this building
  function zeile(W) {
    const E = plan(W);
    return `<div class="gg-trupp">${GGSCHUI.koepfe(wahl().n, GGSCHREIN.trupp(6, ich()))}<p title="Angenommen: Faustwerte für Leute, die nicht jeden Tag bauen">${E ? GGSCHUI.esc(E.satz) : ''}</p></div>`;
  }
  // a click somewhere: on one of the heads?
  function klick(t) {
    const b = t && t.closest && t.closest('[data-trupp]');
    if (!b) return false;
    setze({ n: +b.dataset.trupp });
    return true;
  }
  return { wahl, setze, da, ich, plan, zeile, klick };
})();
window.GGTRUPP = GGTRUPP;
