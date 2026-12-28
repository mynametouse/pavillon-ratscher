// ===================== planer: a heavy rain in the garden (REGENWELT) =====================
// The tool „Starkregen“ (window „Werkzeuge“, column „Prüfen“): where the water stands when more falls than the ground and the drains take. In the plan the areas of the official map
// (grund/karte/starkregen.js), from above and on foot the water itself over the ground (welt/regen_rein.js); in its window how much of the property is wet. The map is asked for when
// somebody wants to see it and not before. The adviser (gbau/gb_regeln.js) says what would stand in the water: it knows the wet places from the packet (grund/karte/nass.js).
//   REGENWELT.zeige(on)   .stufe('selten' | 'extrem')   .punkt(x, y) → class there        .kasten [w, s, o, n]   .netz: the water's mesh | null   .zustand()
import * as THREE from 'three';
import { markDirty } from '../../core/assets.js';
import { $, scene, stage, V } from '../../core/head.js';
import { KERN } from '../../core/kern.js';
import { applyCam } from '../../game/camera.js';
import { P } from '../../game/walkable.js';
import { GB3D } from '../../gbau/gb_3d.js';
import { GBIDEEN } from '../../gbau/gb_ideen.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { GBREGELN } from '../../gbau/gb_regeln.js';
import { GGORD } from '../../gg/gg_ordnung.js';
import { SITEPLAN } from '../../world/siteplan.js';
import { FORMEN } from '../formen/formen_boden.js';
import { T } from '../grund_text.js';
import { NASS } from '../karte/nass.js';
import { STARKREGEN as S } from '../karte/starkregen.js';
import { stil } from '../karte/stil.js';
import { LUFTREIN } from './luftbild_rein.js';
import { REGENREIN } from './regen_rein.js';
export const REGENWELT = (() => {
  // what it has to know of a garden, and all of it: the place, the border as it is now, its wet places, whether the garden is an invented one
  const { ort: ORT, grenze: GRENZE, quellen, nass } = window.GRUNDSTUECK,
    erfunden = (quellen || []).some(q => /^erfunden/.test(q.von || '')),
    grenze = () => (window.GBLAGE && window.GBLAGE.garten) || GRENZE;
  const { min, max, floor } = Math,
    U = LUFTREIN.umland(GRENZE),
    KASTEN = [U.x0, U.y0, U.x1, U.y1],
    PX = max(0.5, (U.x1 - U.x0) / 1200), // metres a pixel: the map itself is one of metres
    STUFEN = S.stufen(ORT),
    HOCH = 0.06,
    STEIGT = 1.8, // so many seconds the water takes to come up
    D = {}, // what has come, by the rain
    BEKANNT = nass ? NASS.raster(nass.flaechen) : null,
    Z = { an: false, stufe: 'selten', pkt: null, hub: 0, seit: 0, mode: '', grenze: 0, neu: 0, panel: '' };
  let cv = null,
    gemalt = null,
    netz = null,
    pan = null,
    GG = null,
    druck = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
    jetzt = () => performance.now(),
    da = () => (D[Z.stufe] && D[Z.stufe].K ? D[Z.stufe] : null),
    sichtbar = () => Z.an && GBAU.on;

  // ---------------- the map, one question for each rain ----------------
  function hole(stufe) {
    const d = D[stufe] || (D[stufe] = {});
    if (d.lauf || d.K || d.fehlt) return d.lauf || Promise.resolve();
    d.fehler = '';
    return (d.lauf = S.hole({ ort: ORT, kasten: KASTEN, mProPx: PX, stufe }).then(
      K => Object.assign(d, K.fehlt ? { fehlt: K.fehlt } : { K }),
      e => Object.assign(d, { fehler: e.message })
    )).then(() => {
      d.lauf = null;
      if (stufe === 'selten' && d.K && GBAU.on && GBAU.state.items.length) {
        GBAU.recheck();
        if (GG) GG.neu();
      }
      if (stufe === Z.stufe) zeig(true);
    });
  }

  // ---------------- in the plan: a picture under its lines ----------------
  function male(d) {
    if (!cv) {
      cv = Object.assign(document.createElement('canvas'), { className: 'gg-sonne-bild gp-regen-bild' });
      cv.setAttribute('aria-hidden', 'true');
      const svg = $('topsvg');
      if (svg) svg.before(cv);
      else stage.append(cv);
    }
    if (gemalt === d) return;
    gemalt = d;
    const B = S.malen(d.K, max(1, min(3, floor(1500 / d.K.b))));
    Object.assign(cv, { width: B.w, height: B.h });
    Object.assign(cv.style, { width: B.w + 'px', height: B.h + 'px' });
    cv.getContext('2d').putImageData(new ImageData(B.data, B.w, B.h), 0, 0);
  }
  // the plan looks straight down: three corners give the picture its place, its size and its turn
  SITEPLAN.hooks.push({
    draw(pr) {
      const d = sichtbar() && P.mode === 'top' && da();
      if (cv) cv.style.display = d && gemalt === d ? 'block' : 'none';
      if (!d || gemalt !== d) return '';
      const { K } = d,
        x1 = K.x0 + K.b * K.m,
        y0 = K.y1 - K.h * K.m,
        a = pr.ebene(K.x0, K.y1, HOCH),
        b = pr.ebene(x1, K.y1, HOCH),
        c = pr.ebene(K.x0, y0, HOCH),
        m = [(b[0] - a[0]) / cv.width, (b[1] - a[1]) / cv.width, (c[0] - a[0]) / cv.height, (c[1] - a[1]) / cv.height, a[0], a[1]]; // prettier-ignore
      if (!m.every(Number.isFinite)) return '';
      cv.style.transform = `matrix(${m.map(v => v.toFixed(5)).join(',')})`;
      if (!Z.pkt) return '';
      const q = pr(...Z.pkt, HOCH).map(v => v.toFixed(1));
      return `<g class="gp-regen-pkt" transform="translate(${q[0]} ${q[1]})"><circle r="7"/><circle class="k" r="2.2"/></g>`;
    },
  });

  // ---------------- from above and on foot: the water itself ----------------
  function weg() {
    if (!netz) return;
    scene.remove(netz);
    netz.geometry.dispose();
    netz = null;
    markDirty();
  }
  function lege(d, steigt) {
    weg();
    d.spiegel = d.spiegel || REGENREIN.spiegel(d.K, { grund: FORMEN.grund, haeuser: FORMEN.haeuser() });
    const N = REGENREIN.netz(d.K, d.spiegel, { boden: (x, y) => KERN.ground(x, y) || 0 }),
      n = N.pos.length / 3,
      pos = new Float32Array(n * 3),
      auf = new Float32Array(n * 3),
      g = new THREE.BufferGeometry();
    if (!n) return;
    for (let i = 0; i < n; i++) {
      V(N.pos[i * 3], N.pos[i * 3 + 1], N.pos[i * 3 + 2]).toArray(pos, i * 3);
      auf[i * 3 + 1] = 1;
    }
    for (const [name, a, k] of [['position', pos, 3], ['normal', auf, 3], ['uv', N.uv, 2], ['color', N.farbe, 4]]) g.setAttribute(name, new THREE.BufferAttribute(a, k)); // prettier-ignore
    g.setIndex(new THREE.BufferAttribute(N.ix, 1));
    g.computeBoundingSphere();
    // (the water of a pond, and its program: gbau/gb_teich_3d.js)
    netz = new THREE.Mesh(g, GB3D.mat('teich_wasser', {}));
    netz.name = 'starkregen';
    netz.renderOrder = 2; // after all that stands in it
    netz.receiveShadow = true;
    scene.add(netz);
    Z.hub = steigt && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
    netz.position.y = -0.6 * Z.hub;
    // (by the clock, from the first picture on that shows it)
    Z.seit = 0;
    netz.onAfterRender = () => (Z.seit = Z.seit || jetzt());
    markDirty();
  }

  // ---------------- its window ----------------
  const STIL = `.gp-regen.gg-sonne-pan{width:372px}.gp-regen .gg-sonne-was{margin:0;color:var(--muted)}
.gp-regen-skala{display:grid;grid-template-columns:repeat(6,1fr);font:500 10.5px/1 var(--f-mono);color:var(--muted)}
.gp-regen-skala i{height:9px;margin-bottom:5px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}.gp-regen-skala i:first-child{border-radius:5px 0 0 5px}.gp-regen-skala i:nth-child(6){border-radius:0 5px 5px 0}
.gp-regen-rat{margin:0}.gp-regen-bild{opacity:.88}
.gp-regen-klein{margin:0;font-size:11.5px;line-height:1.4;color:var(--muted)}.gp-regen-klein a,.gp-regen .gg-sonne-satz a{color:inherit}
.gp-regen-pkt circle{fill:none;stroke:#1d1d1b;stroke-width:2.2;filter:drop-shadow(0 0 2px #fff)}.gp-regen-pkt .k{fill:#1d1d1b;stroke:none}`;
  const link = (url, wort) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(wort)}</a>`,
    chip = (stufe, wort) => `<button type="button" class="gg-chip sm${Z.stufe === stufe ? ' on' : ''}" data-regen="${stufe}" aria-pressed="${Z.stufe === stufe}">${esc(wort)}</button>`; // prettier-ignore
  function lage() {
    const d = D[Z.stufe] || {};
    if (erfunden)
      return `<span>${T('Diesen Garten gibt es nicht wirklich, darum kennt ihn die amtliche Karte nicht.')}</span> <span>${T('In deinem eigenen siehst du hier, wo Wasser steht.')}</span>`; // prettier-ignore
    if (d.fehlt) {
      const o = S.ohne(d.fehlt);
      return `<span>${esc(o.satz)}</span>${o.link ? ` <span>${esc(o.rat)}</span> ${link(o.link, o.wort)}` : ''}`;
    }
    if (d.fehler) return `<span>${esc(d.fehler)}</span> <button type="button" class="gg-chip sm" data-regen="nochmal">${T('Noch einmal')}</button>`; // prettier-ignore
    if (!d.K) return T('Die amtliche Karte wird geholt …');
    return esc(S.satz(d.bilanz));
  }
  function hier() {
    if (!Z.pkt) return T('Klick in den Plan: so hoch steht es an der Stelle.');
    const k = S.tiefe(da().K, ...Z.pkt);
    return k ? T('Hier {t} hoch.', { t: S.spanne(k) }) : T('Hier bleibt es trocken oder unter 10 cm.');
  }
  function fenster() {
    if (!sichtbar()) {
      if (pan) pan.hidden = true;
      return;
    }
    if (!pan) {
      stil('regen', STIL);
      pan = Object.assign(document.createElement('div'), { id: 'ggregen', className: 'gg-sonne-pan gp-regen' });
      pan.setAttribute('role', 'group');
      pan.setAttribute('aria-label', T('Starkregen'));
      pan.addEventListener('click', klick);
      for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart']) pan.addEventListener(k, e => e.stopPropagation(), { passive: true }); // prettier-ignore
      (($('npcpanel') && $('npcpanel').parentNode) || stage).append(pan);
    }
    pan.hidden = false;
    const q = S.quelle(),
      d = da();
    if (d) d.bilanz = S.bilanz(d.K, grenze(), FORMEN.haeuser());
    let h = GGORD.kopf('starkregen', 'data-weg');
    if (!erfunden) h += `<p class="gg-sonne-was">${esc(S.regen(Z.stufe, ORT))}</p>`;
    // (the colours are the plan's: from above and on foot the water is water)
    if (d && P.mode === 'top')
      h +=
        `<div class="gp-regen-skala" aria-hidden="true">${S.FARBEN.slice(1).map(f => `<i style="background:${f}"></i>`).join('')}${['10 cm', '30 cm', '50 cm', '1 m', '2 m', '4 m'].map(t => `<span>${t}</span>`).join('')}</div>`; // prettier-ignore
    if (!erfunden && STUFEN.length > 1 && !(D[Z.stufe] || {}).fehlt)
      h += `<div class="gg-sonne-reihe" role="group" aria-label="${T('Regen')}">${chip('selten', T('Einmal in 100 Jahren'))}${chip('extrem', T('Extremer Regen'))}</div>`;
    h += `<p class="gg-sonne-satz">${lage()}</p>`;
    if (d) {
      const w = S.rat(d.bilanz);
      if (w) h += `<p class="gp-regen-rat">${w.split(/(?<=\.) /).map(t => `<span>${esc(t)}</span>`).join(' ')}</p>`; // prettier-ignore
      if (P.mode === 'top') h += `<p class="gp-regen-klein" data-hier>${esc(hier())}</p>`;
      h += `<p class="gp-regen-klein"><span>${T('Gerechnet, kein Bescheid: ohne Kanal, ohne Versickerung, mit dem Boden von heute.')}</span> <span>${esc(q.was)}: ${esc(q.von)}</span>, ${link(q.link, q.lizenz)}, ${link(q.daten, T('Datenquellen'))}</p>`;
    }
    if (h !== Z.panel) pan.innerHTML = Z.panel = h;
  }
  function klick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if ('weg' in b.dataset) return void zeige(false);
    if (b.dataset.regen === 'nochmal') hole(Z.stufe);
    else if (b.dataset.regen) stufe(b.dataset.regen);
    fenster();
    if (e.detail > 0 && document.activeElement === b) b.blur();
  }

  // ---------------- a click in the plan ----------------
  const imBild = t => !!t && (t === stage || stage.contains(t)),
    imPlan = e => sichtbar() && P.mode === 'top' && da() && !(e.button > 0) && imBild(e.target);
  addEventListener('pointerdown', e => (druck = imPlan(e) ? [e.clientX, e.clientY, jetzt(), e.pointerId] : null), { capture: true, passive: true }); // prettier-ignore
  addEventListener(
    'pointerup',
    e => {
      const d = druck;
      druck = null;
      if (!d || d[3] !== e.pointerId || !imPlan(e)) return;
      if (Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6 || jetzt() - d[2] > 600) return;
      const g = SITEPLAN.ground(e);
      if (!g || !Number.isFinite(g[0])) return;
      Z.pkt = [g[0], g[1]];
      fenster();
      SITEPLAN.drawOverlay();
    },
    { capture: true, passive: true }
  );

  // ---------------- on and off ----------------
  // everything as it has to be now (steigt: the water comes up anew)
  function zeig(steigt) {
    const an = sichtbar(),
      d = an && da();
    Z.mode = P.mode;
    if (d && P.mode === 'top') {
      male(d);
      applyCam(); // (sets the camera once more: that redraws the plan, whose hook lays the picture on the ground)
    }
    if (d && P.mode !== 'top') {
      if (!netz || netz.userData.d !== d) {
        lege(d, steigt);
        if (netz) netz.userData.d = d;
      }
    } else if (!an) weg();
    if (netz) netz.visible = P.mode !== 'top' && !!d;
    if (SITEPLAN.S && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    else if (cv) cv.style.display = 'none';
    fenster();
    markDirty();
  }
  function zeige(v) {
    Z.an = !!v;
    Z.pkt = null;
    if (Z.an && !erfunden) hole(Z.stufe);
    zeig(true);
    if (GG) GG.neu();
    return Z.an;
  }
  function stufe(s) {
    if (!STUFEN.includes(s) || s === Z.stufe) return Z.stufe;
    Z.stufe = s;
    if (Z.an) (hole(s), zeig(true));
    return s;
  }
  let acc = 0;
  KERN.tick(dt => {
    if (!Z.an) return;
    if (Z.hub > 0 && Z.seit && netz && netz.visible) {
      Z.hub = max(0, 1 - (jetzt() - Z.seit) / 1000 / STEIGT);
      netz.position.y = -0.6 * Z.hub ** 2;
      markDirty();
    }
    if ((acc += dt) < 0.12) return;
    acc = 0;
    if (!GBAU.on) return void zeige(false);
    if (Z.neu && jetzt() > Z.neu) {
      Z.neu = 0;
      weg();
      zeig(false);
    } else if (P.mode !== Z.mode) zeig(true);
    if (window.GBLAGE && window.GBLAGE.grenzeKey !== Z.grenze) {
      Z.grenze = window.GBLAGE.grenzeKey;
      fenster();
    }
  }, 'grund/regen');
  // the ground was shaped, a house moved: the water lies anew, a moment later
  KERN.on('boden:geformt', () => {
    if (netz) Z.neu = jetzt() + 250;
  });

  // ---------------- the adviser ----------------
  // (only where it looks at a thing in its place, not when it asks what is to be said of the thing anywhere)
  const check0 = GBREGELN.check;
  GBREGELN.check = (dinge, ort, x) => {
    const L = check0(dinge, ort, x),
      K = ort && ((D.selten && D.selten.K) || BEKANNT);
    return K ? L.concat(REGENREIN.rat(dinge, K, { hub: FORMEN.hub })) : L;
  };
  // … and no reason to take something out of a garden drawn as a whole
  GBIDEEN.ERLAUBT.bau.add('starkregen');

  // ---------------- among the tools ----------------
  GGORD.WERKZEUG.starkregen = {
    s: 'pruefen',
    r: 14,
    name: T('Starkregen'),
    satz: T('Wo bei viel Regen Wasser steht'),
    such: 'wasser ueberschwemmung ueberflutung hochwasser flut regen nass pfuetze keller unwetter',
    bild: '<path d="M4.4 2.2 3.8 4.6M8.3 2.2l-.6 2.4M12.2 2.2l-.6 2.4M6.2 5.6 5.6 8M10.1 5.6 9.5 8"/><path d="M1.8 11c1.2-1.2 2.4-1.2 3.6 0s2.6 1.2 3.8 0 2.6-1.2 3.8 0M3.2 14c1.2-1.2 2.4-1.2 3.6 0s2.6 1.2 3.8 0"/>',
  };
  (window.GGQ = window.GGQ || []).push(G => {
    if (!G) return;
    GG = G;
    G.werkzeug({ id: 'starkregen', name: T('Starkregen'), order: 14, an: () => Z.an, schalte: v => zeige(typeof v === 'boolean' ? v : !Z.an) }); // prettier-ignore
    G.melde({ id: 'ggregen', name: T('Starkregen'), platz: 'oben', el: () => pan, offen: () => !!pan && !pan.hidden, zu: () => zeige(false) }); // prettier-ignore
  });
  return {
    zeige,
    stufe,
    hole,
    punkt: (x, y) => (da() ? S.tiefe(da().K, x, y) : 0),
    kasten: KASTEN,
    get netz() {
      return netz;
    },
    zustand: () => ({ an: Z.an, stufe: Z.stufe, da: !!da(), steht: !!netz && !Z.hub, fehlt: (D[Z.stufe] || {}).fehlt || '', fehler: (D[Z.stufe] || {}).fehler || '' }), // prettier-ignore
  };
})();
window.REGENWELT = REGENWELT;
