// ===================== HAENGER: what was going on when the page stood still =====================
// Falko, 25.12.2026, 2:09: „… hängt sich das Spiel bei mir auf“. A page that hangs cannot say so any more. So it notes meanwhile where one is, and afterwards every standstill of more
// than a second and a half. A visit that ended in the middle (frozen and closed, crashed) is found by the next one. Another tab with the game open is told: two at once take twice the
// memory, on a laptop with eight gigabytes that alone makes everything stand still. All of it stays in this browser; the report (boot/report.js) shows it.
//   HAENGER.zeilen() → lines for the report      HAENGER.neu(L, e) the list with one more, pure (tests)      HAENGER.wo() what one is doing      .S (tests)
import { toast } from '../audio/audio.js';
import { SAVE } from '../core/save.js';
import { P } from '../game/walkable.js';

export const HAENGER = (() => {
  const AB = 1500, // ms without a picture: a standstill …
    BIS = 180000, // … up to here; longer ones are a laptop that slept
    PULS = 5000,
    MAX = 14;
  const LISTE = SAVE.key('pav-haenger', { owner: 'boot/haenger', def: [], check: Array.isArray }),
    HERZ = SAVE.key('pav-puls', { owner: 'boot/haenger', def: null });
  const S = { ich: Math.random().toString(36).slice(2, 8), seit: 0, tabs: 0, an: false };
  const safe = f => {
    try {
      return f();
    } catch (e) {
      return '';
    }
  };
  // where one is: the film and its step, the router, the walk through the garden, planning with its open window, on foot …
  function wo() {
    const W = window;
    return (
      safe(() => W.GGFRAESE.S.an && 'Fräse') ||
      safe(() => W.GGFBLOCK.S.an && 'Film ' + W.GGFBLOCK.wo.s.id) ||
      safe(() => W.GGSCHAU.an && 'Bauen zusehen') ||
      safe(() => W.GGGENUSS.an && 'Garten genießen') ||
      safe(() => W.GG.on && 'Planen' + (W.GG.fenster ? ', Fenster ' + W.GG.fenster : '') + ' (' + P.mode + ')') ||
      safe(() => P.mode) ||
      '?'
    );
  }
  // newest last; the same place again within a minute is one entry with a count, the longest time counts
  function neu(L, e) {
    const l = L[L.length - 1];
    if (l && e.art === l.art && e.wo === l.wo && e.t - l.t < 60000) {
      const m = Object.assign({}, l, { t: e.t, n: (l.n || 1) + 1, ms: Math.max(l.ms || 0, e.ms || 0) });
      return L.slice(0, -1).concat(m);
    }
    return L.concat(e).slice(-MAX);
  }
  const merke = e => safe(() => SAVE.set(LISTE, neu(SAVE.get(LISTE) || [], e)));
  function zeilen() {
    const L = safe(() => SAVE.get(LISTE)) || [];
    if (!L.length) return [];
    const wann = t => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); // prettier-ignore
    return ['', 'Stillstände (die letzten ' + L.length + '):'].concat(
      L.map(
        e =>
          '  ' +
          wann(e.t) +
          '  ' +
          (e.art === 'ende'
            ? 'mitten im Spiel geschlossen oder abgestürzt'
            : e.art === 'tab'
              ? 'zwei Tabs zugleich offen'
              : (e.ms / 1000).toFixed(1) + ' s' + (e.n > 1 ? ' (' + e.n + '×)' : '')) +
          ' · ' +
          e.wo +
          (e.min ? ' · nach ' + e.min + ' min' : '') +
          (e.src ? ' · Stand ' + e.src : '')
      )
    );
  }
  const seit = () => Math.round((performance.now() - S.seit) / 60000),
    src = () => (window.PAV_BUILD && window.PAV_BUILD.src) || '';
  function puls(ende) {
    safe(() => SAVE.set(HERZ, { t: Date.now(), ich: S.ich, wo: wo(), min: seit(), src: src(), ende: ende ? 1 : 0 }));
  }
  // (from the moment the garden can be seen: while it loads, waiting is no standstill – that has a log of its own)
  function an() {
    if (S.an) return;
    S.an = true;
    S.seit = performance.now();
    const alt = safe(() => SAVE.get(HERZ));
    let bc = null;
    if (window.BroadcastChannel)
      safe(() => {
        bc = new BroadcastChannel(SAVE.name('pav-tab'));
        bc.onmessage = m => {
          if (!m.data || m.data.ich === S.ich) return;
          if (m.data.frage) return bc.postMessage({ ich: S.ich });
          if (S.tabs++) return;
          merke({ t: Date.now(), art: 'tab', wo: wo(), src: src() });
          toast('Das Spiel ist noch in einem anderen Tab offen. Zwei zugleich brauchen doppelt so viel Speicher: den anderen am besten schließen.', 9000); // prettier-ignore
        };
        bc.postMessage({ ich: S.ich, frage: 1 });
      });
    // the visit before this one: no goodbye, and no other tab that answers
    if (alt && alt.t && !alt.ende)
      setTimeout(() => {
        if (!S.tabs) merke({ t: alt.t, art: 'ende', wo: alt.wo, min: alt.min, src: alt.src });
      }, 1500);
    let t = performance.now();
    const bild = () => {
      const n = performance.now(),
        d = n - t;
      t = n;
      if (d > AB && d < BIS && !document.hidden)
        merke({ t: Date.now(), art: 'steht', ms: Math.round(d), wo: wo(), min: seit(), src: src() });
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
    document.addEventListener('visibilitychange', () => {
      t = performance.now();
      puls(document.hidden);
    });
    window.addEventListener('pagehide', () => puls(true));
    window.addEventListener('pageshow', () => (t = performance.now()));
    setInterval(() => document.hidden || puls(false), PULS);
    puls(false);
  }
  const iv = setInterval(() => {
    if (!window.PAV_LOADED) return;
    clearInterval(iv);
    an();
  }, 1000);
  return { S, zeilen, neu, wo, an };
})();
window.HAENGER = HAENGER;
