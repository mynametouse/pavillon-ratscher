// ===================== v25-haerte: earlier states of a draft, kept by themselves (GGSTAENDE) =====================
// A plan lives in this browser only, and „Rückgängig“ ends with the visit. So the workplace keeps the draft shown from time to time: when it is opened, after every
// twenty minutes of planning, before it is emptied, before the older plan of another window takes its place – the last five, and of every earlier day the last
// one (gg/gg_staende_rein.js). They wait folded up in the drafts’ menu (the „+“ beside the letters). One taken back is a new draft: nothing that is there is replaced. Kept as a draft’s file is (gg/gg_datei.js), so
// that reading one is the same as loading a file – with the garden at its other place, with things only another version knows.
//   GGSTAENDE.merke(p?)  keep the draft shown (or this package) → true if it was not kept yet
//   GGSTAENDE.liste()    → [{ t, wann, name, inhalt }], the youngest first
//   GGSTAENDE.weniger()  the store is full: all but the youngest go → true if there was something to give
//   GGSTAENDE.hole(t)    → the letter of the new draft or null                    GGSTAENDE.html()  the fold-out for the drafts’ menu
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGDATEI } from './gg_datei.js';
import { GGSTAENDEREIN as R } from './gg_staende_rein.js';
export const GGSTAENDE = (() => {
  const K = SAVE.key('pav-gbau-staende-v1', {
      owner: 'Garten gestalten: frühere Stände der Entwürfe',
      kind: 'json',
      def: null,
      check: R.ok,
    }),
    PAUSE = 20 * 60e3,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let GGr = null,
    zuletzt = 0,
    warte = 0,
    eigen = false; // something was planned in this window since the plan was read
  const alle = () => (SAVE.get(K) || { L: [] }).L;
  // (without the plans of what was built after pictures: they lie in this browser anyway)
  function merke(p = GGDATEI.paket(undefined, false)) {
    zuletzt = Date.now();
    const L = alle();
    if (R.leer(p) || R.schon(L, p)) return false;
    // (its time is what a state is called by: never two of the same)
    const t = L.reduce((m, q) => Math.max(m, q.t + 1), zuletzt);
    return SAVE.set(K, { v: 1, L: R.bleiben([...L, { t, p }]) });
  }
  // Another window has written the plan, and this one is about to read it. As a rule that is the same plan, one step on. But an old tab, open since before an
  // update, knows nothing of what was planned here and writes its old plan over the new one. So every draft of which three things or more would be gone is
  // kept first – at once, also when this window lies behind the other and is never looked at again – and it is said.
  const KB = 'pav-gbau-v1',
    KP = 'pav-gplan-v1';
  function sage() {
    if (document.hidden) return void document.addEventListener('visibilitychange', sage, { once: true });
    setTimeout(
      () =>
        toast(
          'Das andere Fenster hatte einen älteren Plan. Was hier geplant war, liegt bei „Frühere Stände“ im Menü „+“ neben den Entwürfen.',
          9000
        ),
      600
    );
  }
  function rette(key) {
    if (!eigen || (key !== KB && key !== KP)) return;
    const neu = SAVE.get(KB),
      E = neu && neu.entw,
      P = key === KP ? (SAVE.get(KP) || {}).items : null;
    if (!E || !E.rest) return;
    let n = 0;
    for (const k of GBAU.ALLE.filter(q => GBAU.draftUsed(q))) {
      const p = GGDATEI.paket([k], false),
        a = p.entwuerfe[0],
        b = k === E.cur ? neu : E.rest[k] || {};
      if (!a) continue;
      if (
        R.verlust(a, { items: b.items, best: b.best, pflanzen: k === E.cur ? P || a.pflanzen : b.pfl }) > 2 &&
        merke(p)
      )
        n++;
    }
    if (n) sage();
  }
  SAVE.ehe(rette);
  const liste = () =>
    alle()
      .slice()
      .sort((a, b) => b.t - a.t)
      .map(q => ({
        t: q.t,
        wann: R.wann(q.t, Date.now()),
        name: q.p.entwuerfe[0].name || 'Entwurf ' + (q.p.entwuerfe[0].k || ''),
        inhalt: R.inhalt(q.p),
      }));
  function hole(t) {
    const q = alle().find(e => e.t === t);
    if (!q) return null;
    const p = JSON.parse(JSON.stringify(q.p)),
      e = p.entwuerfe[0],
      wann = R.wann(q.t, Date.now());
    e.name = `${(e.name || 'Entwurf ' + (e.k || '')).slice(0, 40 - wann.length - 2)}, ${wann}`;
    const r = GGDATEI.lies(JSON.stringify(p));
    toast(
      r.ok
        ? `Der Stand von ${wann} ist zurück, als Entwurf ${r.namen[0]}.`
        : r.voll
          ? 'Alle acht Entwürfe sind belegt – erst einen leeren.'
          : 'Dieser Stand lässt sich nicht öffnen.',
      3600
    );
    return r.ok ? r.namen[0] : null;
  }
  // the store is full: only the youngest state stays, or none → true if that made room
  function weniger() {
    const L = alle();
    if (!L.length) return false;
    if (L.length > 1) return SAVE.set(K, { v: 1, L: L.slice(-1) });
    SAVE.del(K);
    return true;
  }
  function html() {
    const L = liste(),
      voll = !GBAU.ALLE.some(k => !GBAU.draftUsed(k));
    if (!L.length || !GGr) return '';
    return (
      `<details class="gg-falt gg-staende" data-falt="pop:staende"${GGr.falt.offen('pop:staende') ? ' open' : ''}><summary><span class="gg-falt-n">Frühere Stände</span><span class="gg-falt-w">${L.length === 1 ? 'einer' : L.length}, von selbst aufgehoben</span></summary>` +
      L.map(
        q =>
          `<div class="gg-stand"><span><b>${esc(q.wann)}</b><small>${esc(q.name)} · ${esc(q.inhalt)}</small></span><button type="button" class="gg-btn sm" data-akt="stand:${q.t}"${voll ? ' disabled' : ''} title="Diesen Stand als neuen Entwurf öffnen">Zurückholen</button></div>`
      ).join('') +
      `<p class="gg-fein">Ein zurückgeholter Stand kommt als neuer Entwurf dazu, ersetzt wird nichts.${voll ? ' Gerade sind alle acht Entwürfe belegt.' : ''}</p></details>`
    );
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    // the plan as it stands when one begins, and the one a change of drafts brings (a moment later: the plants, the lean-tos have found their place)
    const beginn = () => {
      clearTimeout(warte);
      zuletzt = Date.now();
      warte = setTimeout(() => GG.on && GPLAN.ready && merke(), 5000);
    };
    KERN.on('gg:modus', d => d && d.on && beginn());
    KERN.on('gbau:entwurf', () => GG.on && beginn());
    for (const k of ['gbau:geaendert', 'gplan:geaendert'])
      KERN.on(k, () => {
        eigen = true;
        if (GG.on && Date.now() - zuletzt > PAUSE) merke();
      });
    KERN.on('gbau:gelesen', () => setTimeout(() => (eigen = false)));
    if (GG.on) beginn();
    // folded up or down: as one left it (the menu is written anew with every change)
    document.addEventListener(
      'toggle',
      e => {
        const d = e.target;
        if (d && d.dataset && d.dataset.falt === 'pop:staende') GG.falt.setze('pop:staende', d.open);
      },
      true
    );
  });
  return { merke, liste, hole, html, weniger, KEY: K };
})();
window.GGSTAENDE = GGSTAENDE;
