// ===================== natur-trupp: who builds along – the row of heads, the choice kept, the timetable of a plan (GGTRUPP) =====================
// Falko, 22.12.2026, 23:04: „… einstellen können, wie viele Personen mitbauen. 1 Person, 2, 3, 4 noch mehr Optionen haben beim Bauen.“ One choice
// for all buildings, made where it is needed: in the section „Echt bauen“, on the card while one watches or builds along. The arithmetic is
// gbau/gb_trupp.js, who does what then gg/gg_schau_buch.js; the row itself is drawn by gg/gg_schau_ui.js (koepfe).
//   GGTRUPP.wahl() → { n, tempo, werkzeug, wetter }   setze({ n: 2 })   da() → the persons of R.LEUTE, the one one plays first
//   GGTRUPP.plan(W) → the timetable (kept as long as nothing changes)   zeile(W) → the row of heads and one line   klick(t) → was it for us?
//   GGTRUPP.kurz(W) → „Zu viert etwa 9 Tage“, for a folded line
//   GGTRUPP.jetzt() → who builds what at this moment, whether one watches or builds along oneself; null while nobody builds:
//     { art: 'zuschauen' | 'selbst', i, n, titel, phase, k (0 … 1 of the step), uhr: 'Do 10:45', tag,
//       leute: [{ w, id, name, ich, tut, k (0 … 1 of what he does), teil, mit: [w …], an: [x, y, z] | null, x, y, z, az, frei }] }
//     in the order of da(), site metres, compass degrees. tut: the art of a grip (schrauben, saegen, messen …), else geht, tragen, aufrichten,
//     wartet. frei: he could be asked for something. The table is written over with the next call – take out what you want to keep
//   (one's own hands at a grip: GGMIT.handwerk, gg/gg_mitbau.js)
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
  // the row of heads and one line under it: what the choice means for this building – while one points at a head, what that one would mean
  function zeile(W) {
    const E = plan(W);
    return `<div class="gg-trupp">${GGSCHUI.koepfe(wahl().n, GGSCHREIN.trupp(6, ich()), werte(W))}<p title="${E ? GGSCHUI.esc(E.satz) + ' ' : ''}Angenommen: Faustwerte für Leute, die nicht jeden Tag bauen.">${GGSCHUI.esc(kurz(W))}</p></div>`;
  }
  // „Zu viert etwa 9 Tage“ – for a folded line too
  function kurz(W) {
    const V = werte(W),
      n = wahl().n;
    return V ? `${GGSCHUI.ZU[n]} etwa ${V[n - 1].lang}` : '';
  }
  // for every head: how long with so many – days, for something small hours
  function werte(W) {
    if (!W || !W.schritte) return null;
    const L = GBTRUPP.vergleich(W, wahl()),
      tage = L[0].tage > 2;
    return L.map(e => {
      const v = tage ? e.tage : Math.max(1, Math.round(e.stunden));
      return { lang: v + (tage ? (v === 1 ? ' Tag' : ' Tage') : v === 1 ? ' Stunde' : ' Stunden') };
    });
  }
  // a click somewhere: on one of the heads?
  function klick(t) {
    const b = t && t.closest && t.closest('[data-trupp]');
    if (!b) return false;
    setze({ n: +b.dataset.trupp });
    return true;
  }
  // ---------------- who builds what just now ----------------
  const J = { art: '', i: 0, n: 0, titel: '', phase: '', k: 0, uhr: '', tag: 0, leute: [] },
    LEER = [];
  const teilweise = (a, b, t) => (b > a ? Math.max(0, Math.min(1, (t - a) / (b - a))) : 0);
  function jetzt() {
    const G = window.GGSCHAU,
      B = G && G.an ? G.B : null;
    if (!B || !B.P) return null;
    const M = G.S.art === 'selbst' && window.GGMIT ? window.GGMIT.M : null,
      i = M ? M.i : B.i,
      s = B.W.schritte[i],
      E = plan(B.W);
    J.art = G.S.art;
    J.i = i;
    J.n = B.N;
    J.titel = s ? s.titel : 'Fertig';
    J.phase = s ? s.phase : '';
    J.k = !s
      ? 1
      : M
        ? M.J.length
          ? M.J.filter(u => u.stand === 'fertig').length / M.J.length
          : 0
        : B.D
          ? teilweise(0, B.D.dauer, B.tf)
          : 0;
    const uhr = E && E.uhr(i, J.k);
    J.uhr = uhr ? uhr.text : '';
    J.tag = uhr ? uhr.tag : 0;
    J.leute.length = B.P.da.length;
    B.P.da.forEach((w, k) => {
      const q = J.leute[k] || (J.leute[k] = {}),
        l = GGSCHREIN.LEUTE[w];
      q.w = w;
      q.id = l.id;
      q.name = l.name;
      q.ich = !!M && M.ich === w;
      q.teil = null;
      q.mit = LEER;
      q.an = null;
      q.k = 0;
      q.frei = false;
      let x, y, z, az;
      if (M) {
        const a = M.A[w],
          u = a.u;
        ({ x, y, z, az } = a);
        q.tut = a.geht ? 'geht' : 'wartet';
        q.frei = !u && !a.geht;
        if (u) {
          q.teil = u.teil || u.ids[Math.min(u.k, u.ids.length - 1)] || null;
          q.mit = u.trupp.filter(v => v !== w);
          if (u.ph === 'tun') {
            q.tut = u.art === 'richten' ? 'aufrichten' : u.trupp[0] === w ? window.GGMIT.artVon(u) : 'halten';
            q.k = teilweise(0, u.dauer, u.t);
            q.an = u.an ? B.zuWelt(u.an, [0, 0, 0]) : null;
          } else if (u.ph !== 'hin') {
            q.tut = { heben: 'holen', trage: 'tragen', setze: 'setzen' }[u.ph];
            q.k = u.ph === 'trage' ? 0 : teilweise(0, u.dauer, u.t);
          }
        }
      } else {
        const o = B.S.leute[w],
          e = o.seg;
        ({ x, y, z, az } = o);
        q.k = e && e.b - e.a < 600 ? teilweise(e.a, e.b, B.tn) : 0;
        if (o.g) {
          q.tut = o.g.art;
          q.teil = o.g.teil;
          q.mit = o.g.mit || LEER;
          q.an = o.g.geste ? null : B.zuWelt(o.g.an, [0, 0, 0]); // (a sip of water, a sign: no place of work)
          q.frei = !!o.g.neben;
        } else if (e && e.art === 'richten') q.tut = 'aufrichten';
        else if (o.trag && o.trag.length) {
          q.tut = 'tragen';
          q.teil = o.trag[0].id;
          q.mit = o.trag[0].leute.filter(v => v !== w);
        } else {
          q.tut = o.tut === 'geh' ? 'geht' : 'wartet';
          q.frei = o.tut !== 'geh';
        }
      }
      const p = B.zuOrt(x, y);
      q.x = p[0];
      q.y = p[1];
      q.z = B.fuss(x, y, z);
      q.az = B.azOrt(az);
    });
    return J;
  }
  return { wahl, setze, da, ich, plan, zeile, kurz, klick, jetzt };
})();
window.GGTRUPP = GGTRUPP;
