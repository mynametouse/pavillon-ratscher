// ===================== natur-menue: the windows of the garden workplace (GGFENSTER) =====================
// Falko, 23.12.2026: „dass keine Menüs im Weg sind oder im Zweifel ausgeblendet werden können“. Every module opens its own window where it likes; what they
// have in common is decided here, once for all:
//   Esc      closes the window that was opened last – one, never two
//   a place  holds one window: a new one at the right closes the old one at the right; a list that drops from the bar goes with every window
//   garden   when windows at both sides leave less than two fifths of the width, the library folds itself and comes back when there is room again
//   bars     the lever of the views, the hint, the tools stand in the middle of what is free (--gg-l, --gg-r on the panel of the 3D view)
//   thing    the properties change to the other side when they lie on what is being worked on; a tool's window opens, and only their name stays (lead,
//            23.12.2026) – a window at the right stands under it. They unfold with the next thing chosen, with a click on the name, and when the window goes
// A new window hands itself in (the contract stands in docs/features/natur-menue.md):
//   GG.melde({ id: 'ggpflege', name: 'Pflege', platz: 'links', el: () => element, offen: () => true | false, zu: () => close it })
// The rules are pure: gg/gg_fenster_rein.js.
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GGFREIN as F } from './gg_fenster_rein.js';
export const GGFENSTER = (() => {
  let GG = null;
  const S = {
    reihe: [],
    da: new Map(),
    bib: null,
    seite: 'rechts',
    sel: '',
    frag: false,
    neu: false, // another thing was chosen: its properties begin at the right again, whatever the last one needed
    l: -1,
    r: -1,
    eng: false,
    falt: null, // the thing whose properties a window has folded ('' nothing was chosen then)
    klein: false, // the properties are folded because of a window
    auf: '', // the thing whose properties are wanted beside a window that speaks about it itself
    oben: 0,
    seiten: '', // the windows at the sides
    nb: '', // … how far they, the library and the properties reach into the picture
  };
  const $ = id => document.getElementById(id);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.error('GGFENSTER', e);
      return d;
    }
  };
  // the windows that were there before: their element's id, what they are called, where they stand; one without an Esc of its own names its tool
  const ALT = [
    { id: 'ggneu', name: 'Was ist neu?', platz: 'ganz' },
    { id: 'ggzeit', name: 'Jahreszeit und Uhr', platz: 'menue' },
    { id: 'gggaeste', name: 'Gäste', platz: 'rechts' },
    { id: 'ggassi', name: 'Was soll es werden?', platz: 'links' },
    { id: 'ggvs', name: 'Pflege und Technik: Versorgung', platz: 'links' },
    { id: 'ggernte', name: 'Gartenjahr: Ernte', platz: 'unten' },
    { id: 'ggbluete', name: 'Gartenjahr: Blüte', platz: 'unten' },
    { id: 'ggjahre', name: 'Jahre', platz: 'oben' },
    { id: 'ggsonne', name: 'Sonne und Platz: Sonne', platz: 'oben', werk: 'sonne' },
    { id: 'ggluft', name: 'Vergleichen: Luftbild', platz: 'oben', werk: 'luftbild' },
    { id: 'ggpfade', name: 'Sonne und Platz: Laufwege', platz: 'oben', werk: 'pfade' },
    { id: 'ggjahr', name: 'Jahr', platz: 'oben', werk: 'jahr' },
  ];
  const POPNAME = {
    listen: 'Plan & Listen',
    hinweise: 'Hinweise',
    werkzeuge: 'Werkzeuge',
    entwplus: 'Entwürfe',
    hilfe: 'So geht es',
  };
  const sichtbar = el => !!el && !el.hidden && el.getClientRects().length > 0;
  // everything that is open now
  function offen() {
    const L = [],
      M = GG.gemeldet || [];
    for (const w of ALT) if (!M.some(m => m.id === w.id) && sichtbar($(w.id))) L.push(w);
    const k = GG.fenster;
    if (k)
      L.push({
        id: 'ggpop:' + k,
        name: POPNAME[k] || k,
        platz: k === 'listen' || k === 'hinweise' ? 'rechts' : 'menue',
        el: () => GG.el.pop,
        pop: k,
      });
    for (const m of M) if (safe(() => (m.offen ? !!m.offen() : sichtbar(m.el && m.el())), false)) L.push(m);
    return L;
  }
  const elVon = w => (w.el ? safe(() => w.el(), null) : $(w.id));
  // close one window; e: the key event, if it was Esc (a window may have a step of its own first: the month held, the pipe chosen)
  function schliesse(w, e) {
    if (w.pop) return GG.zuFenster(w.pop);
    if (GG.escVon(w.id, e)) return true;
    // (what zu() gives back is not the point – „Pflege“ hands back whether it is open now –, but whether the window is gone)
    if (w.zu) return safe(() => w.zu() !== false || !(w.offen ? w.offen() : sichtbar(elVon(w))), false);
    if (w.werk && GG.werkzeugAn(w.werk)) {
      GG.tue(w.werk, 'w');
      return true;
    }
    return false;
  }
  // a window of a tool: not a list of the bar, not one that has the whole screen
  const werkzeug = w => w.platz !== 'menue' && w.platz !== 'ganz',
    wahl = () => (GG.sel ? GG.sel.art + ':' + GG.sel.id : '');
  // look who is open; who has just opened takes his place
  function merke() {
    const W = offen(),
      alt = S.reihe;
    S.da = new Map(W.map(w => [w.id, w]));
    S.reihe = F.reihe(
      alt,
      W.map(w => w.id)
    );
    const neu = S.reihe.filter(id => !alt.includes(id)).map(id => S.da.get(id));
    if (!W.some(werkzeug)) S.falt = null;
    if (neu.some(werkzeug)) S.falt = wahl();
    if (!neu.length) return;
    const n = neu[neu.length - 1];
    let weg = false;
    for (const id of F.weicht(n, W, feld().clientWidth < 620)) {
      const w = S.da.get(id);
      // (two that opened at the same moment belong together)
      if (!w || neu.includes(w)) continue;
      for (let i = 0; i < 3 && (w.pop ? GG.fenster === w.pop : sichtbar(elVon(w))); i++) if (!schliesse(w)) break;
      weg = true;
    }
    if (weg) {
      const D = offen();
      S.da = new Map(D.map(w => [w.id, w]));
      S.reihe = F.reihe(
        S.reihe,
        D.map(w => w.id)
      );
      GG.neu();
    }
  }
  function esc(e) {
    merke();
    for (const id of S.reihe.slice().reverse()) {
      const w = S.da.get(id);
      if (w && schliesse(w, e)) {
        GG.neu();
        return true;
      }
    }
    return false;
  }
  // ---------------- boxes, in pixels of the 3D view's panel ----------------
  const feld = () => GG.el.bib && GG.el.bib.parentNode;
  function kasten(el, H) {
    if (!sichtbar(el)) return null;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 ? [r.left - H.left, r.top - H.top, r.right - H.left, r.bottom - H.top] : null;
  }
  const seitlich = w => w.platz === 'links' || w.platz === 'rechts';
  // how far the panels at both sides reach into the picture, with a gap at each side of them: the library, the properties, the windows (GG.planRahmen), on
  // foot the small plan
  function neben() {
    const H = feld().getBoundingClientRect();
    let l = 0,
      r = 0;
    for (const el of [GG.el.bib, GG.el.eig, $('gg-ansicht-mini'), ...[...S.da.values()].filter(seitlich).map(elVon)]) {
      const q = kasten(el, H);
      if (!q || q[2] - q[0] > H.width * 0.6) continue;
      if (q[0] + q[2] < H.width) l = Math.max(l, q[2] + 12);
      else r = Math.max(r, H.width - q[0] + 12);
    }
    return [l, r];
  }
  // ---------------- room for the garden ----------------
  const merkeAn = (k, v) => {
    const t = v ? '1' : '';
    if ((document.body.dataset[k] || '') !== t) document.body.dataset[k] = t;
  };
  function ordne() {
    if (!GG || !GG.on || !GG.el.bib) return;
    merke();
    if (document.body.dataset.ggweg) return; // (while something is moved everything keeps its place)
    const host = feld(),
      H = host.getBoundingClientRect(),
      bib = GG.el.bib,
      W = [...S.da.values()].filter(w => w.platz !== 'menue' && w.platz !== 'ganz'),
      B = W.map(w => kasten(elVon(w), H)).filter(Boolean),
      eig = kasten(GG.el.eig, H),
      zu = bib.classList.contains('zu'),
      b = kasten(bib, H);
    if (b && !zu) S.bib = b;
    // what stands where, for the style sheet: a window at the left has the library's place, in a narrow picture a window at the right the properties' place
    // (gg_menue.css)
    const links = W.some(w => w.platz === 'links'),
      rechts = W.some(w => w.platz === 'rechts');
    // the properties: only their name while a window stands at their side (or takes half of a narrow picture), and for the thing that was chosen when the
    // window opened
    // (v27-fenster: … or while a window speaks itself about what is chosen, „Waldgarten: Miteinander“)
    const spricht = W.some(w => w.spricht && safe(() => w.spricht(), false)),
      klein =
        (spricht && S.auf !== wahl()) || rechts || (links && H.width < 900) || (S.falt !== null && S.falt === wahl());
    if (klein !== S.klein) {
      S.klein = klein;
      GG.neu();
    }
    // … a window at the right begins under that name
    const oben = rechts && eig && S.seite === 'rechts' && eig[3] - eig[1] < 120 ? Math.round(eig[3] + 8) : 0;
    if (oben !== S.oben) {
      S.oben = oben;
      if (oben) host.style.setProperty('--gg-ro', oben + 'px');
      else host.style.removeProperty('--gg-ro');
    }
    merkeAn('ggfl', links && W.some(w => w.platz === 'links' && w.zu));
    merkeAn('gglinks', links);
    merkeAn('ggrechts', rechts);
    const daneben = eig && S.seite === 'links', // (the properties stand at the left, beside the library)
      // (the kit has its parts in a bar of its own and needs the room: the library folds while a building is open in it)
      kit = !!(window.GGFREI && window.GGFREI.id),
      e =
        kit || (!links && F.eng(H.width, S.bib, eig && !daneben ? [...B, eig] : B, daneben ? eig[2] - eig[0] + 12 : 0));
    if (e !== S.eng) {
      S.eng = e;
      GG.bibliothek.eng(e);
      return; // (it draws the library anew and comes back here)
    }
    // … and the plan with the whole garden slides into what they leave free (gg/gg_rueck.js)
    const seiten = W.filter(seitlich)
      .map(w => w.id)
      .join();
    if (seiten !== S.seiten) {
      S.seiten = seiten;
      KERN.emit('gg:seiten', { seiten });
    }
    // the free part of the picture: from the last panel at the left to the first one at the right
    let l = 12,
      r = 12;
    for (const q of [b && !zu ? b : null, eig, ...B]) {
      // (V49: 0.7, before 0.6: beside the hall plan in a window of 1036 the lever stood under the plan)
      if (!q || q[3] - q[1] < 150 || q[2] - q[0] > H.width * 0.7) continue;
      if ((q[0] + q[2]) / 2 < H.width / 2) l = Math.max(l, q[2] + 12);
      else r = Math.max(r, H.width - q[0] + 12);
    }
    // (the plan has its scale and its sources at the lower left, also when the library is folded; in a narrow window they lie along the lower edge)
    if (GG.ansichtNow() === 'plan' && H.width >= 1000) l = Math.max(l, 324);
    if (H.width - l - r < 200) l = r = 12;
    // (signs instead of words in the lever, two lines for the hint)
    merkeAn('ggschmal', H.width - l - r < 540);
    // (half of the lever, the legend of the place finder and a gap at each side of the middle)
    merkeAn('ggleg', H.width - l - r < ((GG.el.hebel && GG.el.hebel.offsetWidth) || 324) + 324);
    // (what stands at the top – the sun's map, the aerial photo, the years – stands between the panels at the sides, not on them)
    const nb = neben()
      .map(v => Math.max(12, Math.round(v)) + 'px')
      .join(' ');
    if (nb !== S.nb) {
      S.nb = nb;
      host.style.setProperty('--gg-lw', nb.split(' ')[0]);
      host.style.setProperty('--gg-rw', nb.split(' ')[1]);
    }
    l = Math.round(l);
    r = Math.round(r);
    if (l !== S.l || r !== S.r) {
      S.l = l;
      S.r = r;
      host.style.setProperty('--gg-l', l + 'px');
      host.style.setProperty('--gg-r', r + 'px');
    }
    const s = GG.sel ? GG.sel.art + ':' + GG.sel.id : '';
    if (s !== S.sel) {
      S.sel = s;
      S.frag = S.neu = !!s;
      if (!s) stelle('rechts');
    }
  }
  // ---------------- the properties make room for the thing ----------------
  const V = new THREE.Vector3(),
    BOX = new THREE.Box3();
  // the thing's box on the screen, or null when it is behind the camera or not known
  function dingKasten(sel, H) {
    BOX.makeEmpty();
    if (sel.art === 'bau') {
      const L = GB3D.LIVE.get(sel.id);
      if (L && L.group) BOX.setFromObject(L.group);
    } else if (sel.art === 'pflanze') {
      const e = GPLAN.state.items[sel.id];
      if (e)
        BOX.setFromCenterAndSize(
          new THREE.Vector3(e.x, KERN.ground(e.x, e.y) + 1, -e.y),
          new THREE.Vector3(1.6, 2, 1.6)
        );
    } else if (sel.art === 'bestand') {
      const b = GPLAN.site().buildings.find(q => q.key === sel.id);
      if (b)
        for (const [x, y] of b.foot) {
          const z = KERN.ground(x, y) || 0;
          BOX.expandByPoint(V.set(x, z, -y));
          BOX.expandByPoint(V.set(x, z + (b.h || 2.5), -y));
        }
    } else if (sel.art === 'baum') {
      const b = GBBEST.baum(sel.id),
        z = b ? KERN.ground(b.x, b.y) || 0 : 0;
      if (b) {
        BOX.expandByPoint(V.set(b.x - b.r, z, -b.y - b.r));
        BOX.expandByPoint(V.set(b.x + b.r, z + b.h, -b.y + b.r));
      }
    } else if (sel.art === 'heute') {
      const d = GBBEST.dinge({ nachbar: true, haus: true }).find(q => q.key === 'h:' + sel.id); // v27-nachbarn: a building of the neighbours too
      if (d) {
        const [x, y] = d.r.c,
          z = KERN.ground(x, y) || 0,
          w = Math.max(d.r.hx, d.r.hy);
        BOX.expandByPoint(V.set(x - w, z, -y - w));
        BOX.expandByPoint(V.set(x + w, z + (d.nachbar ? 4 : 1), -y + w));
      }
    }
    if (BOX.isEmpty()) return null;
    cam.updateMatrixWorld();
    const q = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      V.set(i & 1 ? BOX.max.x : BOX.min.x, i & 2 ? BOX.max.y : BOX.min.y, i & 4 ? BOX.max.z : BOX.min.z).project(cam);
      if (V.z > 1) return null;
      const x = ((V.x + 1) / 2) * H.width,
        y = ((1 - V.y) / 2) * H.height;
      q[0] = Math.min(q[0], x);
      q[1] = Math.min(q[1], y);
      q[2] = Math.max(q[2], x);
      q[3] = Math.max(q[3], y);
    }
    return [Math.max(0, q[0]), Math.max(0, q[1]), Math.min(H.width, q[2]), Math.min(H.height, q[3])];
  }
  function stelle(s) {
    if (S.seite === s) return;
    S.seite = s;
    document.body.dataset.ggeig = s === 'links' ? 'links' : '';
    GG.neu();
  }
  // asked after something was chosen, after a flight and after a drag – not while the view turns: a window that hops about is worse than one in the way
  function weiche() {
    const eig = GG.el.eig,
      host = feld(),
      H = host.getBoundingClientRect(),
      E = kasten(eig, H);
    if (!GG.sel || !E) return;
    // (on foot the small plan stands at the left, and the thing is one step away anyway)
    if (GG.ansichtNow() === 'fuss') return stelle('rechts');
    const w = E[2] - E[0],
      h = E[3] - E[1],
      zu = GG.el.bib.classList.contains('zu'),
      bib = zu ? null : kasten(GG.el.bib, H),
      l = zu ? 12 : bib ? Math.round(bib[2]) + 12 : 324, // (V64: beside the library as wide as it is – the calm one takes twenty dots more)
      t = zu ? 120 : 72,
      frei = [...S.da.values()].every(q => q.platz !== 'rechts' && q.platz !== 'links'),
      d = frei ? dingKasten(GG.sel, H) : null;
    const von = S.neu ? 'rechts' : S.seite;
    S.neu = false;
    stelle(F.seite(von, d, [H.width - 12 - w, 72, H.width - 12, 72 + h], [l, t, l + w, t + h]));
  }
  // a list that drops from the bar goes with the next press beside it, on the library, the properties or the garden – as every such list does; the one of the
  // drafts lay on the library's cards until its cross was found. The gestures and the lists at the right stay: they are read while one works.
  const FAELLT = new Set(['werkzeuge', 'entwplus']);
  window.addEventListener(
    'pointerdown',
    e => {
      const t = e.target;
      if (!GG || !GG.on || !FAELLT.has(GG.fenster) || !t || !t.closest || GG.el.pop.contains(t)) return;
      if (!t.closest('#ggbib,#ggeig') && t.tagName !== 'CANVAS') return;
      if (GG.el.pop.contains(document.activeElement)) document.activeElement.blur(); // (a name just typed is taken)
      GG.zuFenster(GG.fenster);
    },
    true
  );
  let acc = 0;
  KERN.tick(dt => {
    if (!GG || !GG.on || (window.GGGENUSS && window.GGGENUSS.an)) return; // natur-geniessen: no window is to be seen
    acc += dt;
    if (acc < 0.15) return;
    acc = 0;
    ordne();
    if (S.frag && !document.body.dataset.ggFlug && !document.body.dataset.ggweg && sichtbar(GG.el.eig)) {
      S.frag = false;
      safe(weiche);
    }
  }, 'gg/gg_fenster');
  (window.GGQ = window.GGQ || []).push(g => {
    GG = g;
    KERN.on('gg:modus', d => {
      S.reihe = [];
      S.sel = S.seiten = '';
      S.eng = S.klein = false;
      S.falt = null;
      if (!(d && d.on)) S.seite = 'rechts';
      for (const k of ['ggeig', 'ggfl', 'gglinks', 'ggrechts', 'ggschmal', 'ggleg']) document.body.dataset[k] = '';
    });
    KERN.on('gg:ansicht', () => (S.frag = !!(GG.on && GG.sel)));
  });
  return {
    // the properties are folded because of a window; a click on their name: they come back, and what stands at their place goes
    get faltet() {
      return S.klein;
    },
    entfalte() {
      S.falt = null;
      S.auf = wahl();
      for (const w of [...S.da.values()])
        if (w.platz === 'rechts' || (w.platz === 'links' && feld().clientWidth < 900)) schliesse(w);
      GG.neu();
    },
    esc,
    ordne,
    merke,
    neben,
    frage: () => (S.frag = true), // after a drag: is the thing under the properties now?
    // for tests and the console
    get reihe() {
      return S.reihe.slice();
    },
    offen: () => offen().map(w => ({ id: w.id, name: w.name, platz: w.platz })),
    get frei() {
      return [S.l, S.r];
    },
    get seite() {
      return S.seite;
    },
    dingKasten: () => (GG && GG.sel ? dingKasten(GG.sel, feld().getBoundingClientRect()) : null),
  };
})();
window.GGFENSTER = GGFENSTER;
