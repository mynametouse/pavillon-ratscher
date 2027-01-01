// ===================== planer/schoenheit 8: „Jahreszeit und Licht“ as two strips to draw along (GGJAHRTAG) =====================
// The person, 28.12.2026: „auf sinnhafte Logik und auch Ästhetik und Grafik hin verbessern“. The window had buttons for four days of the year and four hours, and
// a clock that knew no hours. Now it holds the year and the day themselves: a tree through its twelve months, the sky from midnight to midnight with the sun on its
// way (gg/gg_jahrtag_rein.js paints them). One draws along them and the garden goes with it – light, sky and trees at once, the beds as fast as they are made
// (gbau/gb_3d.js saison) –, while the window steps back so that one sees it. Under a strip stands what its pieces are called; a click goes to their best day or hour
// (gg/gg_sonne.js), the picture dissolves into the new one when everything in it is ready. Beside the day: what is in bloom in this garden then.
// It fills the window of gg/gg_sonne.js (GGSONNE.inhalt); only where a page asks for the quiet look (<html data-look="ruhig">), else that window is what it was.
//   GGJAHRTAG.zustand()   { tag, min, sagt: { tag, stunde, blueht, sonne }, hand, wartet } for the tests
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPBLUETE } from '../gplan/gp_bluete.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGSONNE } from './gg_sonne.js';
import { GGBLUETE } from './gg_bluete.js';
import { GGJTREIN as R } from './gg_jahrtag_rein.js';
export const GGJAHRTAG = (() => {
  // the moods the strips do not have: another weather (the noon in summer and the autumn are a place on them)
  const STIMMUNGEN = [
    ['nebel', 'Nebel'],
    ['regen', 'Nach Regen'],
    ['abend', 'Abendlicht'],
    ['lampen', 'Lampen'],
    ['schnee', 'Schnee'],
  ];
  const U = {
    el: null,
    hand: '', // the strip a hand is on: 'tag' | 'stunde'
    tag: 0, // what is shown: the day of the year …
    min: -1, // … the minute of the day
    wunsch: { tag: null, stunde: null }, // drawn to, not set yet: once a picture is enough
    rows: null, // what blooms here in the course of the year
    himmel: '',
    bl: '',
    takt: 0,
    lauf: 0,
    wartet: false,
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_jahrtag', e);
      return d;
    }
  };
  const q = s => U.el.querySelector(s),
    offen = () => !!U.el && !U.el.hidden && U.el.isConnected,
    setz = (el, attr, v) => el.getAttribute(attr) !== String(v) && el.setAttribute(attr, v),
    sagt = (k, t) => {
      const e = q(`[data-sagt="${k}"]`);
      if (e.textContent !== t) e.textContent = t;
    };
  const tagNr = () => Math.floor(CLOCK.t / 1440),
    heute = () => {
      const d = new Date((DN.e0 + tagNr()) * 864e5);
      return R.nr(d.getUTCMonth() + 1, d.getUTCDate());
    },
    minute = () => Math.round((((CLOCK.t % 1440) + 1440) % 1440) * 100) / 100,
    hoehe = min => DN.sky(DN.jdOf(tagNr() * 1440 + min)).sunEl;
  // ---------------- what is seen ----------------
  function bau(el) {
    const M = (window.GGSTIMMUNG && window.GGSTIMMUNG.MOODS) || {};
    U.el = el;
    U.tag = 0;
    U.himmel = U.bl = '';
    U.min = -1;
    el.classList.add('gg-jt');
    el.innerHTML = R.html({
      stimmungen: STIMMUNGEN.filter(([k]) => M[k]).map(([k, n]) => [k, n, M[k].tipp]),
      licht: !!window.GGABEND,
      // (where nothing but the garden is, both strips say all there is to say about day and hour)
      uhr: !!document.getElementById('clockbtn') && !(window.SITE && window.SITE.nurGarten),
    });
    for (const i of el.querySelectorAll('input[data-band]')) band(i);
  }
  function zeige() {
    if (!U.el) return;
    if (!U.rows) blumen();
    const n = heute(),
      m = minute();
    if (n !== U.tag) {
      U.tag = n;
      const i = q('[data-band="tag"]');
      if (U.wunsch.tag === null) i.value = n;
      sagt('tag', R.datum(n));
      setz(i, 'aria-valuetext', R.datum(n));
      const z = R.zeit(n);
      for (const b of U.el.querySelectorAll('[data-zeit]')) setz(b, 'aria-pressed', b.dataset.zeit === z);
      U.min = -1; // (the sun of that day)
    }
    const bl = U.rows ? R.blueht(U.rows, n) : { text: '', kurz: '' };
    if (bl.text !== U.bl) {
      U.bl = bl.text;
      // (as much as fits beside the longest date; not measured: reading a width back costs ten milliseconds in a page this large, at every step of the hand)
      sagt('blueht', bl.text.length > 40 ? bl.kurz : bl.text);
    }
    if (Math.floor(m) !== Math.floor(U.min)) {
      U.min = m;
      const i = q('[data-band="stunde"]'),
        rs = safe(() => DN.riseSet(CLOCK.t, 'sun'), null) || {},
        auf = rs.up == null ? null : rs.up / 60,
        unter = rs.down == null ? null : rs.down / 60,
        so = R.sonne(hoehe(m));
      if (U.wunsch.stunde === null) i.value = m;
      sagt('stunde', R.uhr(Math.floor(m)) + ' Uhr');
      setz(i, 'aria-valuetext', R.uhr(Math.floor(m)) + ' Uhr');
      i.style.setProperty('--sonne', so.farbe);
      i.style.setProperty('--hoch', so.y.toFixed(1) + 'px');
      const z = R.stunde(m);
      for (const b of U.el.querySelectorAll('[data-stunde]')) setz(b, 'aria-pressed', b.dataset.stunde === z);
      const key = U.tag + '|' + (auf === null ? '' : auf.toFixed(2)) + '|' + (unter === null ? '' : unter.toFixed(2));
      if (key !== U.himmel) {
        U.himmel = key;
        q('[data-himmel]').innerHTML = R.himmel({ auf, unter, hoch: h => hoehe(h * 60) });
        sagt('sonne', auf === null || unter === null ? '' : `Sonne von ${R.uhr(auf * 60)} bis ${R.uhr(unter * 60)}`);
      }
    }
    const S = window.GGSTIMMUNG;
    for (const b of U.el.querySelectorAll('[data-stim]')) setz(b, 'aria-pressed', !!S && S.cur === b.dataset.stim);
    const L = q('[data-licht]');
    if (L) {
      setz(L, 'aria-pressed', window.GGABEND.an);
      L.classList.toggle('on', !!window.GGABEND.an);
    }
    q('[data-heute]').disabled = !GGSONNE.zeit().heute;
  }
  const blumen = () => (U.rows = safe(() => GPBLUETE.zeilen(GGBLUETE.sammle()), []));
  // ---------------- a hand on a strip ----------------
  const band = i => {
    const k = i.dataset.band;
    let x0 = null;
    i.addEventListener('input', () => {
      U.wunsch[k] = +i.value;
    });
    // (a click leads there; the window steps back only for somebody who draws)
    i.addEventListener('pointerdown', e => {
      U.hand = k;
      x0 = e.clientX;
    });
    i.addEventListener('pointermove', e => {
      if (x0 === null || U.hand !== k || Math.abs(e.clientX - x0) < 4) return;
      U.el.classList.add('zieht');
      i.closest('.gg-jt-t').classList.add('hand');
    });
    const los = () => {
      if (x0 === null) return;
      x0 = null;
      U.hand = '';
      U.el.classList.remove('zieht');
      i.closest('.gg-jt-t').classList.remove('hand');
      // (on foot the keys are one's legs)
      if (P.mode === 'walk') i.blur();
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) i.addEventListener(t, los);
    // (let go, or a key: what waits for the end follows)
    i.addEventListener('change', () => {
      wende();
      GGSONNE.nachZeit();
    });
    i.addEventListener('keydown', e => /^(Arrow|Page|Home|End)/.test(e.key) && e.stopPropagation());
  };
  // the day and the hour the strips say, set once a picture
  function wende() {
    const { tag, stunde } = U.wunsch;
    if (tag === null && stunde === null) return;
    const J = window.GGJAHRE,
      jahre = !!(J && J.an);
    // (while the years are shown the day is theirs, and every one of them is worked out anew: only where the hand comes to rest)
    if (tag !== null && jahre && U.hand) return;
    U.wunsch.tag = U.wunsch.stunde = null;
    if (tag !== null && tag !== U.tag) {
      const d = R.tag(tag);
      if (jahre) J.tag(d.m, d.d);
      else {
        GGSONNE.zieh(GGSONNE.nachher(d.m, d.d), null);
        GB3D.saison();
      }
    }
    if (stunde !== null) GGSONNE.zieh(null, stunde);
    sonne();
    zeige();
  }
  // (every day and every hour has its sun at another place of the sky: no cloud may stand there just then, or a whole season would look dull)
  const sonne = () => window.GGSTIMMUNG && window.GGSTIMMUNG.freieSonne(true);
  // ---------------- a click: the picture dissolves into the new one, as soon as that is ready ----------------
  const warte = ms => new Promise(r => setTimeout(r, ms));
  async function hin(fn) {
    const B = P.mode !== 'top' ? window.BLENDE : null,
      nr = ++U.lauf;
    U.wartet = true;
    if (B && !B.haelt) B.halte();
    fn();
    sonne();
    zeige();
    // (the beds of the new season; a slow machine with a large garden: they come up afterwards)
    await Promise.race([GB3D.saison(), warte(2600)]);
    if (nr !== U.lauf) return;
    U.wartet = false;
    if (B) B.bald({ ms: 900 });
  }
  function klick(b) {
    const d = b.dataset;
    if (d.zeit) hin(() => GGSONNE.jahreszeit(d.zeit));
    else if (d.stunde) hin(() => GGSONNE.tageszeit(d.stunde));
    else if (d.stim) hin(() => window.GGSTIMMUNG.waehle(d.stim));
    else if ('heute' in d) hin(() => GGSONNE.heute());
    else return false;
    return true;
  }
  KERN.tick(dt => {
    if (!offen()) return;
    wende();
    // (the clock goes on by itself, somebody else may set it)
    U.takt += dt;
    if (U.takt < 0.25) return;
    U.takt = 0;
    if (U.hand) CLOCK.ui();
    else zeige();
  }, 'gg/gg_jahrtag');
  // another garden: other blossoms
  const neu = () => {
    U.rows = null;
  };
  KERN.on('gbau:geaendert', neu);
  KERN.on('gplan:geaendert', neu);
  KERN.on('phase', neu);
  if (document.documentElement.dataset.look === 'ruhig') GGSONNE.inhalt({ bau, zeige, klick });
  return {
    zustand: () => ({
      offen: offen(),
      tag: heute(),
      min: minute(),
      hand: U.hand,
      wartet: U.wartet,
      sagt: offen()
        ? Object.fromEntries([...U.el.querySelectorAll('[data-sagt]')].map(e => [e.dataset.sagt, e.textContent]))
        : null,
      blueht: safe(() => R.blueht(U.rows || blumen(), heute()).alle, []),
    }),
  };
})();
window.GGJAHRTAG = GGJAHRTAG;
