// ===================== natur-menue: „Nur der Garten“ – and windows that step back while one works (GGNUR) =====================
// Falko, 23.12.2026: „dass keine Menüs im Weg sind oder im Zweifel ausgeblendet werden können“.
//   G, or the eye at the lever of the views: everything goes but the garden – bar, library, windows, handles, measures, colours on the ground. G, Esc or the
//      small button at the lower right brings all of it back exactly as it was. Planning and walking remember each for itself (whoever walks off from the
//      garden without menus keeps it so); walking also for the next visit – planning always begins with its menus, so that nobody wonders at an empty page.
//      One can go on working without the menus: a click takes a thing as ever, only then its handles show; Esc lets go of it, the next Esc brings the menus.
//   On foot, while the mouse is caught and looks about: nothing can be clicked, so the menus fade after two and a half seconds, until the mouse is free.
//   V65: „Hineingehen“ leads into the new garden (GGNUR.ankunft): at first there is only the garden, as on the card's photo. Bar, lever, map, the little pictures and the line round the meadow
//      come with the first move – of the mouse, a key, a finger.
//   Something is dragged, turned, drawn: library and windows are gone until the button is let go. Something is in the hand to be set: they are a breath of
//      themselves while the pointer is over the garden, and there again when it comes back to them. A slider in the properties moves: only the library goes.
//   The hiding itself is one rule for all children of the 3D view's panel (shell/css/gg_menue.css) – a window added later needs nothing.
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGFREIN as F } from './gg_fenster_rein.js';
import { GGFINGER } from './gg_finger.js';
export const GGNUR = (() => {
  let GG = null;
  const KEY = 'pav-gg-nur-v1',
    ok = v => v === null || (!!v && v.v === 1 && typeof v.fuss === 'boolean');
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Garten gestalten: zu Fuß ohne Menüs', kind: 'json', def: null, check: ok });
  const S = {
    planen: false,
    fuss: false,
    el: null,
    ruhe: 0,
    war: null,
    greif: false,
    sel: null,
    welt: 'planen',
    geht: 0,
    da: 0, // V65: when one has arrived in the garden (0: the menus are there)
    weit: 0, // … and how far the mouse has moved since
  };
  const body = document.body;
  try {
    const v = SAVE.get(KEY);
    if (v && ok(v)) S.fuss = v.fuss;
  } catch (e) {}
  const welt = () => F.welt(GG ? GG.ansichtNow() : 'vogel');
  // another part of the workplace has the screen for itself: watching and building along, the diary, resting in the hammock, one's own hand, a test of strength,
  // arriving and the walk through the finished garden (natur-erleben)
  // (gggenuss: „Garten genießen“, gg/gg_geniessen.js – natur-geniessen)
  const GANZ = ['ggschau', 'ggtb', 'ruhe', 'ggselbst', 'gglast', 'rundgang', 'ankommen', 'gggenuss'],
    // (… and every window handed in with platz: 'ganz' – GG.melde)
    besetzt = () =>
      GANZ.some(k => !!body.dataset[k]) || (!!GG && GG.gemeldet.some(w => w.platz === 'ganz' && w.offen && w.offen()));
  const an = () => !!GG && GG.on && S[welt()] && !besetzt();
  const AUGE =
    '<svg class="gg-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 2.2l11.6 11.6M6.4 3.7A6.9 6.9 0 0 1 8 3.5c4 0 6.5 4.5 6.5 4.5a11 11 0 0 1-2 2.4M10 11.9a6 6 0 0 1-2 .6C4 12.5 1.5 8 1.5 8a11 11 0 0 1 2.6-2.9"/></svg>';
  function knopf() {
    if (S.el) return S.el;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'ggnur';
    b.title = 'Alle Menüs wieder zeigen (G oder Esc)';
    b.setAttribute('aria-label', 'Alle Menüs wieder zeigen');
    b.innerHTML = `${AUGE}<span>Menüs zeigen</span><span class="gg-key">G</span>`;
    b.hidden = true;
    b.addEventListener('click', e => {
      e.stopPropagation();
      setze(false);
      b.blur();
    });
    for (const k of ['pointerdown', 'pointerup', 'dblclick']) b.addEventListener(k, e => e.stopPropagation());
    GG.el.bib.parentNode.appendChild(b);
    return (S.el = b);
  }
  // the button says what it is for a moment, then it is only a sign, and gone when the hand rests
  function wach(lang) {
    if (!S.el) return;
    S.el.classList.toggle('wort', !!lang);
    S.el.classList.remove('still');
    S.ruhe = performance.now() + (lang ? 3800 : 2600);
  }
  function male() {
    const x = an(),
      // something was taken while the menus are away: its handles show
      g = x && !!(GG.sel || GG.armiert);
    if (S.greif !== g) body.dataset.gggreif = (S.greif = g) ? '1' : '';
    if (S.war === x) return;
    S.war = x;
    body.dataset.ggnur = x ? '1' : '';
    if (x) weg('');
    else if (GG && GG.on && S.sel) {
      // what was chosen before is chosen again
      const q = S.sel;
      if (!GG.sel && (q.art !== 'bau' || GBAU.state.items.some(it => it.id === q.id))) GG.waehle(q.art, q.id);
      S.sel = null;
    }
    if (GG && GG.el.bib) {
      const b = knopf();
      b.hidden = !x;
      if (x) wach(true);
    }
    KERN.emit('gg:nur', { an: x });
    markDirty(true);
    if (GG) GG.neu();
  }
  function setze(v = !an()) {
    if (!GG || !GG.on || besetzt()) return false;
    const w = welt();
    S[w] = !!v;
    if (v) {
      // nothing stays in the hand or marked: it is a look at the garden (the windows and what is chosen are there again afterwards)
      if (GG.armiert) GG.arm(null);
      if (GG.sel && !S.war) {
        S.sel = { art: GG.sel.art, id: GG.sel.id };
        GG.waehle(null);
      }
      if (document.activeElement && document.activeElement !== body) document.activeElement.blur();
    }
    if (w === 'fuss')
      try {
        SAVE.set(KEY, { v: 1, fuss: S.fuss });
      } catch (e) {}
    male();
    return true;
  }
  // Esc while the menus are away: what is in the hand, what is chosen, then the menus (a drag is ended by the handles themselves)
  function esc() {
    if (Z.weg === 'zieht' || (window.GGZUFUSS && window.GGZUFUSS.traegt)) return false;
    if (GG.armiert) GG.arm(null);
    else if (GG.sel) GG.waehle(null);
    else return setze(false);
    return true;
  }
  // ---------------- stepping back ----------------
  const Z = { ab: null, letzt: null, weg: '', t: 0 };
  function weg(w) {
    clearTimeout(Z.t);
    Z.t = 0;
    if (Z.weg === w) return;
    Z.weg = w;
    body.dataset.ggweg = w;
  }
  // (back a moment after the hand has let go: a second pull right after the first does not make the windows flicker. The moment is counted once: who goes
  // on to the library sees it on the way there, not only when the pointer rests – and a slow machine, which asks at every picture, comes to an end)
  function wieder(ms = 160) {
    if (Z.weg && !Z.t) Z.t = setTimeout(() => weg(''), ms);
  }
  const kam = () => [P.az, P.el, P.r, P.tgt[0], P.tgt[1], P.tx, P.ty, P.th, P.yaw, P.pitch].map(v => +v || 0);
  // over the garden itself (the picture, the handles in it) – not over a window
  const imBild = e => !!(e.target && stage.contains(e.target));
  const O = { capture: true, passive: true };
  window.addEventListener(
    'pointerdown',
    e => {
      Z.ab = Z.letzt = null;
      if (!GG || !GG.on || e.button > 0) return;
      if (imBild(e)) Z.ab = { x: e.clientX, y: e.clientY, kam: kam() };
      else if (e.target && e.target.type === 'range' && GG.el.eig.contains(e.target)) weg('regelt');
    },
    O
  );
  window.addEventListener(
    'pointermove',
    e => {
      if (!GG || !GG.on) return;
      if (S.war && !document.pointerLockElement && (e.movementX || e.movementY)) wach(false);
      if (e.buttons & 1) {
        // (the view answers a move only after this listener: what the move before this one has done is to be seen now)
        const q = Z.letzt;
        Z.letzt = { x: e.clientX, y: e.clientY };
        if (Z.ab && q && Z.weg !== 'zieht' && F.zug(Z.ab, { x: q.x, y: q.y, kam: kam() }) === 'ding') weg('zieht');
        return;
      }
      if (Z.weg === 'zieht' || Z.weg === 'regelt') return void wieder();
      // in the hand: the windows only breathe while the pointer looks for the place
      if (GG.armiert && GG.ansichtNow() !== 'fuss') weg(imBild(e) ? 'setzt' : '');
      else if (Z.weg) wieder();
    },
    O
  );
  for (const k of ['pointerup', 'pointercancel'])
    window.addEventListener(
      k,
      () => {
        const zog = Z.weg === 'zieht';
        Z.ab = null;
        if (zog || Z.weg === 'regelt') wieder();
        if (zog && window.GGFENSTER) window.GGFENSTER.frage();
      },
      O
    );
  // ---------------- arriving in a new garden (V65) ----------------
  const zeigGeht = f => (body.dataset.gggeht || '') !== f && (body.dataset.gggeht = f);
  function ankunft() {
    if (!GG || !GG.on || besetzt()) return;
    // (the flight there begins now; the planner knows some frames later that one is on foot)
    S.da = performance.now();
    S.weit = 0;
    zeigGeht('da');
  }
  function istDa() {
    if (!S.da) return;
    S.da = 0;
    zeigGeht('');
    markDirty(true);
  }
  for (const k of ['pointerdown', 'keydown', 'wheel'])
    // (the click or the key that led here is over before one has arrived)
    window.addEventListener(k, () => S.da && performance.now() - S.da > 250 && istDa(), O);
  window.addEventListener(
    'pointermove',
    e => {
      // a hand that only rests on the mouse, or lets go of it, moves it a little; nothing counts while the view is still flying there
      if (!S.da || body.dataset.ggFlug || performance.now() - S.da < 900) return;
      if ((S.weit += Math.hypot(e.movementX || 0, e.movementY || 0)) > 24) istDa();
    },
    O
  );
  let acc = 0;
  KERN.tick(dt => {
    if (!GG || !GG.on) return;
    acc += dt;
    if (acc < 0.1) return;
    acc = 0;
    male();
    // on foot the mouse looks, it cannot click anything: the menus fade until it is free again (Alt, Esc) – the words of the hint and what one can do here stay
    const geht = GG.ansichtNow() === 'fuss' && !!document.pointerLockElement && !S.war && !besetzt(),
      jetzt = performance.now();
    if (!geht) S.geht = 0;
    else if (!S.geht) S.geht = jetzt;
    if (S.da && ((GG.ansichtNow() !== 'fuss' && jetzt - S.da > 1500) || besetzt())) istDa();
    zeigGeht(S.da ? 'da' : geht && jetzt - S.geht > 2500 ? '1' : '');
    if (Z.weg === 'setzt' && !GG.armiert) wieder(60);
    if (S.war && S.el && performance.now() > S.ruhe) {
      if (S.el.classList.contains('wort')) wach(false);
      else S.el.classList.add('still');
    }
  }, 'gg/gg_nur');
  // the first walk with fingers: what they need, in the line of the hints, for a moment, once (at a laptop: gg/gg_zufuss.js lehrt)
  const WORT = 'Der Kreis unten links geht · Wischen schaut sich um';
  function ersteSchritte() {
    if (!GGFINGER.an() || !SAVE.once('pav-gg-fuss-v1')) return;
    let n = 0;
    const t = setInterval(() => {
      if (!GG.on || GG.ansichtNow() !== 'fuss' || ++n > 40) return clearInterval(t);
      if (body.dataset.ggFlug || besetzt()) return;
      clearInterval(t);
      GG.hinweis(WORT);
      // (it goes with the walk: over the plan there is no circle)
      const bis = performance.now() + 11000,
        u = setInterval(() => {
          if (GG.on && GG.ansichtNow() === 'fuss' && performance.now() < bis) return;
          clearInterval(u);
          const h = GG.el.hin && GG.el.hin.textContent;
          if (h && /schaut sich um/.test(h)) GG.hinweis(null);
        }, 300);
    }, 300);
  }
  (window.GGQ = window.GGQ || []).push(g => {
    GG = g;
    GG.taste('g', e => ((e && e.repeat) || setze(), true), { wenn: () => !besetzt() });
    // (its line in the help is the one of the views, gg/gg_rahmen.js)
    KERN.on('gg:modus', d => {
      S.planen = false;
      S.war = null;
      S.sel = null;
      weg('');
      if (d && d.on) male();
      else {
        body.dataset.ggnur = body.dataset.gggreif = body.dataset.gggeht = '';
        S.greif = false;
        S.da = 0;
        if (S.el) S.el.hidden = true;
      }
    });
    KERN.on('gg:ansicht', () => {
      if (!GG.on) return;
      // from the garden without menus one walks into the garden without menus (not kept for the next visit: that is for G on foot)
      const w = welt();
      if (w === 'fuss' && S.welt === 'planen' && S.planen) S.fuss = true;
      S.welt = w;
      male();
      if (w === 'fuss' && !navigator.webdriver) ersteSchritte();
    });
  });
  return {
    setze,
    esc,
    ankunft,
    get an() {
      return an();
    },
    get weg() {
      return Z.weg;
    },
    // something else has the whole screen (gg/gg_amding.js)
    get besetzt() {
      return besetzt();
    },
    get stand() {
      return { planen: S.planen, fuss: S.fuss };
    },
  };
})();
window.GGNUR = GGNUR;
