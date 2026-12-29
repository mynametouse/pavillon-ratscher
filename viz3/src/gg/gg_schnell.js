// ===================== feat/garten-griff 4: the quick bar – eight things at hand on foot and in the Vogelblick (GGSCHNELL) =====================
// Eight places at the bottom of the picture, the things used last first: a click or the keys 1–8 arm one (through the frame GG when
// it is there, else GGGRIFF.arm), what is armed is marked. A thing is „used“ when it is set (event gg:gesetzt): one used again keeps its
// place (the keys stay what they were), a new one comes first, the one not used for the longest time goes (GGGRIFFREIN.schnellNimm).
// Pictures from GBBILD.url(art, id) when that module is there, else the catalogue's own drawing (GBAU.pic) and a small tree for plants.
// Kept between visits through SAVE under 'pav-gg-schnell-v1' ({ v: 1, l: [{ a: 'bau' | 'pflanze', i: id, t }] }).
// Shown only while the garden mode runs, on foot and in the Vogelblick (not in the plan, not on a seat, not in the pavilion's plan).
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAN } from '../pavilion/plan.js';
import { PLAY } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGGEIST } from './gg_geist.js';
import { GGGRIFF } from './gg_griff.js';
export const GGSCHNELL = (() => {
  const KEY = 'pav-gg-schnell-v1';
  // (the lead enters this key in core/save.js; until then it is registered here, with the same shape check)
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Garten gestalten: Schnellleiste', kind: 'json', def: null, check: RN.schnellOk });
  // what the bar holds before anything was set (Falko's picture „2 – zu Fuß“)
  const START = [
    ['bau', 'laube'],
    ['bau', 'laube-veranda'],
    ['bau', 'sauna'],
    ['bau', 'badezuber'],
    ['bau', 'hochbeet'],
    ['bau', 'gartenbank'],
    ['bau', 'feuerstelle'],
    ['pflanze', 'apfel-rebella'],
  ];
  const S = { an: false, el: null, l: null, key: '', zeigt: false, n: 0, rahmen: false, fehler: '' };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function liste() {
    if (S.l) return S.l;
    const v = SAVE.get(KEY);
    S.l = v && v.l && v.l.length ? v.l.slice() : START.map(([a, i], k) => ({ a, i, t: START.length - k }));
    return S.l;
  }
  // the entries in their places: the order of the list (the keys 1–8 stay with their things)
  const plaetze = () => liste().slice(0, 8);
  const pflanze = id => {
    const db = GPLAN.data && GPLAN.data.db;
    return db && db.byId ? db.byId.get(id) || null : null;
  };
  function name(e) {
    if (e.a === 'bau') {
      const T = GBKAT.typ(e.i),
        Vg = T ? null : GBKAT.vorlage(String(e.i).replace(/^v:/, ''));
      return T ? T.name : Vg ? Vg.name : e.i;
    }
    const p = pflanze(e.i);
    if (p) return M.fullName(p);
    // before the planner's data are there: „apfel-rebella“ → „Apfel Rebella“
    return e.i
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  const BAUM =
    '<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="30.5" y="24" width="3" height="16" fill="#7a5a3a"/><circle cx="32" cy="17" r="12" fill="#4f8a3a"/><circle cx="25" cy="15" r="2" fill="#d2452f"/><circle cx="37" cy="20" r="2" fill="#d2452f"/><circle cx="34" cy="11" r="2" fill="#d2452f"/><line x1="4" y1="40" x2="60" y2="40" stroke="#6f8f55" stroke-width="1.2"/></svg>';
  function bild(e) {
    let u = '';
    try {
      u = (window.GBBILD && window.GBBILD.url && window.GBBILD.url(e.a, e.i)) || '';
    } catch (er) {
      u = '';
    }
    if (u) return `<img src="${esc(u)}" alt="" loading="lazy" decoding="async">`;
    if (e.a === 'bau') {
      try {
        const T = GBKAT.typ(e.i),
          Vg = T ? null : GBKAT.vorlage(String(e.i).replace(/^v:/, ''));
        const s = T && GBAU.pic ? GBAU.pic(T) : Vg && GBAU.picVor ? GBAU.picVor(Vg) : '';
        if (s) return String(s).charAt(0) === '<' ? s : `<img src="${esc(s)}" alt="">`;
      } catch (er) {}
      return '';
    }
    return BAUM;
  }
  // ---------------- what is armed ----------------
  function armiert() {
    const a = GGGRIFF.armiert();
    if (!a || a.hand != null) return null;
    const id = String(a.id);
    return { a: a.art === 'gilde' ? 'gilde' : a.art, i: id };
  }
  function arm(i) {
    const e = plaetze()[i];
    if (!e) return false;
    const a = armiert();
    // the one armed already: let go
    if (a && a.a === e.a && a.i === e.i) GGGRIFF.arm(null);
    else GGGRIFF.arm(e.a, e.i);
    S.key = '';
    markDirty();
    return true;
  }
  // ---------------- remembered ----------------
  function benutzt(d) {
    if (!d || (d.art !== 'bau' && d.art !== 'pflanze') || d.id == null) return;
    S.l = RN.schnellNimm(liste(), d.art, String(d.id));
    SAVE.set(KEY, { v: 1, l: S.l });
    S.key = '';
  }
  // ---------------- on the page ----------------
  function sichtbar() {
    if (!S.an || HUD.open || PLAN.on) return false;
    if (document.body.dataset.gggaeste) return false; // natur-gaeste: a party is on, the number keys belong to it
    if (document.body.dataset.ggkoch) return false; // natur-korb: the kitchen offers dishes, 1 to 3 choose one (gg/gg_kochen.js)
    if (P.mode === 'walk') return !PLAY.seated();
    return P.mode === 'orbit';
  }
  // natur-ordnung (23.12.2026): in the Vogelblick the library beside it holds the same things and more – the bar is drawn on foot and while the
  // library is folded away; the keys 1–8 work in both
  const zeigbar = () => sichtbar() && (P.mode === 'walk' || !(window.GG && window.GG.on && window.GG.bibliothek.offen));
  function bar() {
    if (S.el && S.el.isConnected) return S.el;
    const root = GGGEIST.seite().root,
      el = document.createElement('div');
    el.className = 'gg-griff-schnell';
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', 'Schnellleiste');
    el.hidden = true;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-sl]');
      if (b) arm(+b.dataset.sl);
      e.stopPropagation();
    });
    root.appendChild(el);
    S.el = el;
    S.key = '';
    return el;
  }
  function male() {
    const zeig = zeigbar(),
      a = zeig ? armiert() : null,
      L = zeig ? plaetze() : [],
      k = zeig ? JSON.stringify([L, a, GPLAN.ready ? 1 : 0, window.GBBILD ? 1 : 0]) : '';
    if (!zeig) {
      if (S.zeigt) {
        S.zeigt = false;
        if (S.el) S.el.hidden = true;
        document.body.dataset.ggschnell = '';
        const r = S.el && S.el.parentNode;
        if (r) r.dataset.schnell = '';
      }
      return;
    }
    const el = bar();
    if (!S.zeigt) {
      S.zeigt = true;
      el.hidden = false;
      // with the frame the bars at the bottom lie elsewhere (viz3/shell/css/gg_griff.css)
      el.parentNode.classList.toggle('gg-griff-rahmen', !!(window.GG && window.GG.on));
      document.body.dataset.ggschnell = '1';
      el.parentNode.dataset.schnell = '1';
    }
    if (k === S.key) return;
    S.key = k;
    S.n++;
    el.innerHTML = L.map((e, i) => {
      const nm = name(e),
        on = a && a.a === e.a && a.i === e.i;
      return `<button type="button" class="gg-griff-sl${on ? ' on' : ''}" data-sl="${i}" aria-pressed="${!!on}" title="${esc(nm)} (${i + 1})"><span class="gg-griff-nr">${i + 1}</span><span class="gg-griff-bild">${bild(e)}</span><span class="gg-griff-nm">${esc(nm)}</span></button>`;
    }).join('');
  }
  function takt() {
    if (!S.an) return;
    try {
      male();
    } catch (e) {
      if (!S.fehler) {
        S.fehler = String((e && e.stack) || e);
        console.warn('GGSCHNELL', e);
      }
    }
  }
  // a press on the bar is not one into the picture: the game (game/hud.js on the stage) would catch the mouse, game/input.js would turn
  // the view – it stops here, at the window, before them; the button's click comes all the same
  function onDown(e) {
    if (S.el && e.target && S.el.contains(e.target)) e.stopPropagation();
  }
  // the keys 1–8 (before the game's bar of things; with the frame through GG.taste)
  function onKey(e) {
    if ((S.rahmen && window.GG && window.GG.on) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName)) return;
    const m = /^Digit([1-8])$/.exec(e.code || '');
    if (!m || !sichtbar()) return;
    if (arm(+m[1] - 1)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  let off = null,
    offG = null;
  function an() {
    if (S.an) return;
    S.an = true;
    S.key = '';
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('mousedown', onDown, true);
    offG = KERN.on('gg:gesetzt', benutzt);
    off = KERN.tick(takt, 'gg/gg_schnell');
  }
  function aus() {
    if (!S.an) return;
    S.an = false;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('mousedown', onDown, true);
    if (off) off();
    if (offG) offG();
    off = offG = null;
    if (S.el) S.el.remove();
    S.el = null;
    S.zeigt = false;
    document.body.dataset.ggschnell = '';
  }
  const folge = () => (GBAU.on || (window.GG && window.GG.on) ? an() : aus());
  KERN.on('gbau:modus', folge);
  KERN.on('gg:modus', folge);
  whenLoaded(folge);
  (window.GGQ = window.GGQ || []).push(GG => {
    try {
      for (let n = 1; n <= 8; n++) GG.taste(String(n), () => arm(n - 1), { wenn: sichtbar });
      S.rahmen = true;
    } catch (e) {}
  });
  return {
    S,
    arm,
    liste: () => plaetze().map(e => ({ art: e.a, id: e.i, name: name(e) })),
    benutzt,
    get an() {
      return S.an;
    },
  };
})();
window.GGSCHNELL = GGSCHNELL;
