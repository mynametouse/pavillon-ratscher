// ===================== luftbild (22.12.2026): the official aerial photo over the plan, today put right against it (GGLUFT) =====================
// Falko, 22.12.2026, 20:39: „Bzgl. Karten und Gebäudeanordnung Vergleich mit Karten und Satelliten Daten bzw. ermögliche leichtes korrigieren
// später im Planer“.
//   · a tool of the plan's row, „Luftbild“ (registered through window.GGQ): the photo lies on the ground under the plan's outlines and names, a
//     slider goes from the model to the photo. Picture: extra/luftbild (128 × 128 m in world coordinates, 07.04.2024, © GDI-Th, dl-de/by-2-0),
//     loaded when it is first asked for. It is an image element over the picture of the plan, laid on the ground with the projection the
//     plan's overlay hands to its hooks (as gg/gg_sonne.js does) – no texture, no shader.
//   · what the model has today in lines over it: the houses, the small things, the crowns, the neighbours' buildings, brook and track.
//   · while the photo is on, a house, a small thing or a tree that is dragged (or pushed with the arrow keys, turned with R by 1°) is put
//     right: it says where it really stands, for every draft and the game (gg/gg_bestand.js asks GGLUFT.richtig).
//   · the garden as drawn is turned against the photo; a button shows it like that (?lage=alt, core/gartenrahmen.js) and at its real place again.
// ?luftbild (with ?modus=garten): the garden mode opens in the plan with the photo on.
//   GGLUFT.zeige(bool) · .mix(0 … 100) · .richtig · .zustand() (tests)
import { $, BASE, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { BUILD, bldRects, rectCorners } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { STREAM } from '../garden/stream_geo.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GGBEST } from './gg_bestand.js';
export const GGLUFT = (() => {
  // where the photo lies: its edges in world coordinates
  const X0 = -64,
    X1 = 64,
    Y0 = -60,
    Y1 = 68;
  const U = {
    an: false,
    mix: 65,
    bild: null,
    da: false,
    pan: null,
    panKey: '',
    auto: QS.has('luftbild'),
    war: false,
    linien: null, // brook and track, worked out once
    t: 0,
  };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const modusAn = () => !!(GBAU.on || rahmen());
  const plan = () => P.mode === 'top';
  // ---------------- the picture ----------------
  function bild() {
    if (U.bild) return U.bild;
    const el = new Image();
    el.className = 'gg-luft-bild';
    el.alt = '';
    el.setAttribute('aria-hidden', 'true');
    el.draggable = false;
    el.style.display = 'none';
    el.onload = () => {
      U.da = true;
      neuZeichnen();
    };
    el.src = BASE + 'luftbild/garten.jpg';
    const svg = $('topsvg');
    if (svg && svg.parentNode) svg.parentNode.insertBefore(el, svg);
    else stage.appendChild(el);
    U.bild = el;
    return el;
  }
  function neuZeichnen() {
    if (plan() && SITEPLAN.S && SITEPLAN.S.on) {
      applyCam();
      SITEPLAN.drawOverlay();
    }
  }
  // ---------------- the model of today in lines ----------------
  function linien() {
    if (U.linien) return U.linien;
    const bach = [[], []],
      weg = [[], []];
    for (let t = -70; t <= 86; t += 2) {
      const c = STREAM.cOff(t),
        p = STREAM.pathOff(t);
      bach[0].push(STREAM.wpt(t, c - STREAM.WT));
      bach[1].push(STREAM.wpt(t, c + STREAM.WT));
      weg[0].push(STREAM.wpt(t, p - 1.9));
      weg[1].push(STREAM.wpt(t, p + 1.9));
    }
    return (U.linien = { bach, weg });
  }
  const punkte = (L, pr) =>
    L.map(p => {
      const q = pr(p[0], p[1], 0.05);
      return q[0].toFixed(1) + ',' + q[1].toFixed(1);
    }).join(' ');
  function umrisse(pr) {
    let h = '';
    const poly = (L, cls) => (h += `<polygon class="${cls}" points="${punkte(L, pr)}"/>`),
      zug = (L, cls) => (h += `<polyline class="${cls}" points="${punkte(L, pr)}"/>`),
      Z = linien();
    for (const l of Z.weg) zug(l, 'gg-luft-weg');
    for (const l of Z.bach) zug(l, 'gg-luft-bach');
    for (const p of window.SITE.neigh || []) poly(p, 'gg-luft-nb');
    for (const b of GGBEST.baeume()) {
      const c = pr(b.x, b.y, 0.05),
        e = pr(b.x + b.r, b.y, 0.05);
      h += `<circle class="gg-luft-baum" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.hypot(e[0] - c[0], e[1] - c[1]).toFixed(1)}"/>`;
    }
    for (const d of GBBEST.dinge()) if (!d.weg && !d.fest) poly(rectCorners(d.r), 'gg-luft-ding');
    // the slab with the garage of today; the garage by the workshop comes with the pavilion only
    const spaeter = (window.PHASE | 0) > 0 || (window.GARAGE && window.GARAGE.stand === 'neu');
    poly(rectCorners(LAGE.kasten([0, 4, 0, 4])), 'gg-luft-haus');
    for (const k of GBBEST.KEYS) {
      if (!BUILD[k] || BUILD[k].weg || GBBEST.fehlt(k) || (k === 'garage' && !spaeter)) continue;
      for (const r of bldRects(BUILD[k])) poly(rectCorners(r), 'gg-luft-haus');
    }
    return h;
  }
  // the plan's overlay calls its hooks at every redraw (it looks straight down: three corners give place, size and turn of the picture)
  function draw(pr) {
    const el = U.bild;
    if (!U.an || !modusAn() || !plan()) {
      if (el) el.style.display = 'none';
      return '';
    }
    if (U.da) {
      const w = el.naturalWidth || 1024,
        h = el.naturalHeight || 1024,
        a = pr(X0, Y1, 0.05),
        b = pr(X1, Y1, 0.05),
        d = pr(X0, Y0, 0.05),
        m = [(b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, a[0], a[1]];
      // (on the flight into the plan the camera still looks at an angle: no picture until it looks straight down)
      const gu = Math.hypot(m[0], m[1]),
        gv = Math.hypot(m[2], m[3]);
      if (
        !m.every(Number.isFinite) ||
        Math.abs(gu - gv) > gu * 0.02 ||
        Math.abs(m[0] * m[2] + m[1] * m[3]) > gu * gv * 0.02
      )
        el.style.display = 'none';
      else {
        el.style.transform = 'matrix(' + m.map(v => v.toFixed(5)).join(',') + ')';
        el.style.opacity = (U.mix / 100).toFixed(2);
        el.style.display = U.mix > 0 ? 'block' : 'none';
      }
    }
    return umrisse(pr);
  }
  SITEPLAN.hooks.push({ draw });
  // ---------------- the panel ----------------
  function panel() {
    const zeig = U.an && modusAn() && plan();
    if (!zeig) {
      if (U.pan) U.pan.hidden = true;
      return;
    }
    if (!U.pan) {
      const el = document.createElement('div');
      el.id = 'ggluft';
      el.className = 'gg-luft-pan';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', 'Luftbild');
      el.addEventListener('input', e => {
        if (e.target.matches('[data-luft-mix]')) mix(+e.target.value);
      });
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-luft]');
        if (!b) return;
        if (b.dataset.luft === 'lage') lage();
        else if (b.dataset.luft === 'zu') zeige(false);
      });
      for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      U.pan = el;
    }
    U.pan.hidden = false;
    const key = String(LAGE.an);
    if (U.panKey === key) return;
    U.panKey = key;
    U.pan.innerHTML =
      `<div class="gg-luft-z"><b>Luftbild</b><label class="gg-luft-regler"><span>Modell</span><input type="range" min="0" max="100" step="5" value="${U.mix}" data-luft-mix aria-label="Wie stark das Luftbild zu sehen ist"><span>Foto</span></label>` +
      (LAGE.an
        ? `<button type="button" class="gg-luft-l" data-luft="lage" title="Der Garten wieder so, wie er in deiner Zeichnung lag">Alte Lage</button>`
        : `<button type="button" class="gg-btn sm acc" data-luft="lage">Am echten Platz zeigen</button>`) +
      `<button type="button" class="gg-sq sm" data-luft="zu" title="Luftbild ausblenden" aria-label="Luftbild ausblenden">×</button></div>` +
      (LAGE.an
        ? `<p>Haus, Bank oder Baum antippen und an den echten Platz ziehen – gilt überall, nicht nur in diesem Entwurf.</p>`
        : `<p>Dein Garten liegt hier noch wie in deiner Zeichnung, um 23° gegen das Luftbild verdreht.</p>`) +
      `<small>Luftbild vom 7. April 2024 © GDI-Th, dl-de/by-2-0</small>`;
  }
  // the garden at its real place, or as drawn: the whole model is built anew, straight back into the plan with the photo
  function lage() {
    const u = new URL(window.location.href);
    if (LAGE.an) u.searchParams.set('lage', 'alt');
    else if (LAGE.normal) u.searchParams.delete('lage');
    else u.searchParams.set('lage', 'echt'); // the test server, where nothing given is the drawing
    u.searchParams.set('modus', 'garten');
    u.searchParams.set('luftbild', '1');
    if (SITEPLAN.sichere) SITEPLAN.sichere();
    window.location.assign(u.pathname + u.search + u.hash);
  }
  function mix(v) {
    U.mix = Math.max(0, Math.min(100, Math.round(+v) || 0));
    const r = U.pan && U.pan.querySelector('[data-luft-mix]');
    if (r && +r.value !== U.mix) r.value = U.mix;
    if (U.bild) {
      U.bild.style.opacity = (U.mix / 100).toFixed(2);
      if (U.da && plan() && U.an) U.bild.style.display = U.mix > 0 ? 'block' : 'none';
    }
    return U.mix;
  }
  // ---------------- on, off, the mode's beat ----------------
  function zeige(v) {
    v = !!v;
    if (v === U.an) return U.an;
    U.an = v;
    if (v) bild();
    else if (U.bild) U.bild.style.display = 'none';
    panel();
    neuZeichnen();
    const G = rahmen();
    if (G && G.neu) G.neu();
    return U.an;
  }
  function weg() {
    U.an = false;
    for (const k of ['bild', 'pan'])
      if (U[k]) {
        U[k].remove();
        U[k] = null;
      }
    U.da = false;
    U.panKey = '';
  }
  let sicht = '';
  function takt() {
    if (!modusAn()) {
      if (U.war) weg();
      U.war = false;
      return;
    }
    U.war = true;
    // asked for in the address: into the plan, the photo on (once the mode stands and its first flight is over)
    if (U.auto && rahmen() && !(window.GGANSICHT && window.GGANSICHT.fliegt)) {
      U.auto = false;
      rahmen().ansicht('plan');
      zeige(true);
    }
    // the flight into the plan is over: the picture onto the ground (the overlay was last drawn on the way)
    const t = performance.now();
    if (U.an && plan() && U.da && U.mix > 0 && U.bild.style.display === 'none' && t - U.t > 200) {
      U.t = t;
      neuZeichnen();
    }
    if (P.mode !== sicht) {
      sicht = P.mode;
      if (U.an) {
        panel();
        if (U.bild && !plan()) U.bild.style.display = 'none';
      }
    }
  }
  KERN.tick(() => {
    try {
      takt();
    } catch (e) {
      console.warn('luftbild', e);
    }
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'luftbild',
        name: 'Luftbild',
        order: 10,
        an: () => U.an,
        schalte: v => zeige(v),
        ansichten: ['plan'],
      });
  });
  const zustand = () => ({
    an: U.an,
    da: U.da,
    mix: U.mix,
    zeigt: !!U.bild && U.bild.style.display !== 'none',
    transform: U.bild ? U.bild.style.transform : '',
    panel: !!U.pan && !U.pan.hidden,
  });
  return {
    zeige,
    mix,
    lage,
    zustand,
    get an() {
      return U.an;
    },
    // moving something of today now means: it really stands there
    get richtig() {
      return U.an && plan() && modusAn();
    },
  };
})();
window.GGLUFT = GGLUFT;
