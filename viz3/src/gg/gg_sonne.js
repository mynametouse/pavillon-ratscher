// ===================== feat/garten-sonne 2: the sun map in the plan and the Vogelblick (GGSONNE) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Sonnenkarte: Sonnenstunden je Stelle für Juni, März, Dezember, mit den geplanten Bauten und den
// Bäumen in 10 und 20 Jahren“. The hours come from gplan/gp_sonnenkarte.js (GPSONNE, pure); this module shows them and follows the plan:
//   · a tool of the frame's row „Sonnenkarte“ (registered through window.GGQ, never imported); off: nothing runs, nothing is shown.
//   · the plan: one picture (a canvas, a pixel per metre, softened by the browser) under the plan's outlines, laid over the ground with
//     the projection the plan's overlay hands to its hooks – the way of the place finder (gg/gg_zonen.js), not its file.
//   · the Vogelblick: the same canvas as the texture of one mesh draped over the terrain (one draw call, one unlit material kept until
//     the mode ends – no new shader program after the first use); not on phones (plan only) and not on foot.
//   · a small panel under the bar: „Sonnenstunden“ with its scale (grey-blue < 2 h … warm orange > 8 h), months März · Juni ·
//     September · Dezember (and the game's month when it is none of them), years heute · in 10 J. · in 20 J., mit Geplantem / ohne.
//   · a click in the plan: „Hier 6,5 h Sonne am 21. Juni (9:10–15:40)“ in the panel and at the place.
//   · worked out anew a moment after the plan changed (gbau:geaendert, gplan:geaendert, the phase, the site; debounced).
//   · season and evening at one click: a button in the frame's bar (before the clock) with a small menu Frühling · Sommer · Herbst ·
//     Winter (15 April, 21 June, 10 October, 15 January – the next one from today) and Morgen · Mittag · Abend (8:00, 13:00, 19:30),
//     „Zurück zu heute“; it sets the game's date and clock as the clock window does (DN.e0, CLOCK.t) – plants, leaves, light and
//     shadows follow by themselves. A winter evening is dark: the hint says so. „Beenden“ goes back to today.
// Without the frame (old windows, tests) the same through the API:
//   GGSONNE.zeige(bool) · .monat(m) · .jahre(0 | 10 | 20) · .geplant(bool) · .punkt(x, y) → the place as GPSONNE.punkt with .satz ·
//   .zustand() → what is shown (tests) · .karte → the map · .jahreszeit('fruehling' | 'sommer' | 'herbst' | 'winter') ·
//   .tageszeit('morgen' | 'mittag' | 'abend') · .heute() → back to today · .zeit() → what is set
import * as THREE from 'three';
import { $, scene, stage, V, COARSE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { toast } from '../audio/audio.js';
export const GGSONNE = (() => {
  // the mesh: a vertex every MASCHE cells, a little over the ground; recomputing waits WARTE ms after the last change
  const MASCHE = 2,
    HOCH = 0.06,
    WARTE = 220,
    MONATE = [3, 6, 9, 12],
    JAHRE = [0, 10, 20];
  const U = {
    an: false,
    monat: 0, // 0: the game's month
    jahre: 0,
    geplant: true,
    R: null,
    Rb: null,
    H: null,
    K: null,
    lauf: null,
    tag: null,
    sig: '',
    sigT: 0,
    neu: 0,
    cv: null,
    ctx: null,
    gemalt: false,
    mesh: null,
    mat: null,
    tex: null,
    pan: null,
    panKey: '',
    pkt: null, // the place clicked: GPSONNE.punkt + satz
    pr: null, // the plan's projection as its overlay last drew (site point → pixels of the picture)
    down: null,
    hoert: false,
    stat: { rechnungen: 0, ms: 0, kartenMs: 0, bestMs: 0, bildMs: 0, netzMs: 0, tris: 0 },
  };
  const jetzt = () => performance.now();
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const modusAn = () => !!(GBAU.on || rahmen());
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  // ---------------- the day: the 21st of the month chosen, in the game's year ----------------
  function spielTag() {
    const e = safe(() => GPLAN.gameDay(), null);
    const d = Number.isFinite(e) ? new Date(e * 864e5) : new Date();
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
  }
  const monatNow = () => U.monat || spielTag().m;
  const tag = () => ({ y: spielTag().y, m: monatNow(), d: 21 });
  // ---------------- what casts shade ----------------
  const site = () => safe(() => (GPLAN.site ? GPLAN.site() : null), null);
  function pflanzen() {
    if (!safe(() => GPLAN.ready, false)) return [];
    const Y = safe(() => GPLAN.year(), 0),
      out = [];
    for (const e of safe(() => GPLAN.entries(), [])) {
      // without what is planned: only what is planted
      if (!U.geplant && !e.planted) continue;
      let age = e.age;
      if (U.jahre) {
        if (age !== null && age !== undefined) age += U.jahre;
        else if (e.it && Number.isFinite(e.it.jahr) && e.it.jahr <= Y + U.jahre) age = Y + U.jahre - e.it.jahr;
      }
      out.push({ x: e.x, y: e.y, p: e.p, age, seed: e.seed });
    }
    return out;
  }
  function hindernisse(S) {
    return GPSONNE.hindernisse({
      site: S,
      phase: window.PHASE | 0,
      items: U.geplant && GBAU.state && Array.isArray(GBAU.state.items) ? GBAU.state.items : [],
      bau: it => GBAU.built(it),
      pflanzen: pflanzen(),
      monat: monatNow(),
    });
  }
  // a short signature of everything the map depends on – looked at twice a second while the map is on
  function signatur() {
    const S = site(),
      it = GBAU.state && Array.isArray(GBAU.state.items) ? GBAU.state.items : [],
      pl = safe(() => GPLAN.state.items, []) || [];
    let h = 0;
    for (const q of it)
      h = (h * 31 + Math.round(q.x * 10) * 7 + Math.round(q.y * 10) * 13 + Math.round(q.az) + q.typ.length) % 1e9;
    for (const q of pl) h = (h * 31 + Math.round(q.x * 10) * 7 + Math.round(q.y * 10) * 13 + (q.jahr | 0)) % 1e9;
    return [
      U.monat,
      monatNow(),
      spielTag().y,
      U.jahre,
      U.geplant,
      window.PHASE | 0,
      S ? S.buildings.length + ':' + S.trees.length : '-',
      it.length,
      pl.length,
      h,
      safe(() => GPLAN.ready, false),
    ].join('|');
  }
  let siteObj = null;
  function rechne() {
    const t0 = jetzt(),
      S = site();
    U.neu = 0;
    if (!S || !Array.isArray(S.boundary) || S.boundary.length < 3) return false;
    if (S !== siteObj) siteObj = S;
    if (!U.R || U.Rb !== S.boundary) {
      U.R = GPSONNE.raster(S.boundary, { zelle: 1, rand: 5 });
      U.Rb = S.boundary;
    }
    U.tag = tag();
    U.H = hindernisse(S);
    U.lauf = GPSONNE.lauf(U.tag);
    U.K = GPSONNE.karte(U.R, U.H, U.tag, { lauf: U.lauf });
    U.sig = signatur();
    if (U.pkt) U.pkt = punkt(U.pkt.x, U.pkt.y, true);
    male();
    U.stat.rechnungen++;
    U.stat.kartenMs = U.K.ms;
    U.stat.bestMs = U.stat.bestMs ? Math.min(U.stat.bestMs, U.K.ms) : U.K.ms;
    U.stat.ms = +(jetzt() - t0).toFixed(1);
    panel();
    return true;
  }
  const bald = () => {
    if (U.an) U.neu = jetzt() + WARTE;
  };
  // ---------------- the picture: one canvas – the plan's overlay and the mesh's texture ----------------
  function leinwand(w, h) {
    if (!U.cv) {
      const c = document.createElement('canvas');
      c.className = 'gg-sonne-bild';
      c.style.display = 'none';
      c.setAttribute('aria-hidden', 'true');
      const svg = $('topsvg');
      if (svg && svg.parentNode) svg.parentNode.insertBefore(c, svg);
      else stage.appendChild(c);
      U.cv = c;
    }
    if (U.cv.width !== w || U.cv.height !== h) {
      U.cv.width = w;
      U.cv.height = h;
      U.cv.style.width = w + 'px';
      U.cv.style.height = h + 'px';
      U.ctx = null;
      netzWeg();
    }
    if (!U.ctx) U.ctx = U.cv.getContext('2d');
    return U.cv;
  }
  function male() {
    const K = U.K;
    if (!K) return;
    const t0 = jetzt();
    leinwand(K.nx, K.ny);
    const B = GPSONNE.bild(K);
    U.ctx.putImageData(new ImageData(B.data, B.w, B.h), 0, 0);
    U.gemalt = true;
    if (U.tex) U.tex.needsUpdate = true;
    U.stat.bildMs = +(jetzt() - t0).toFixed(1);
    zeigeAn();
  }
  // the overlay in the plan, the mesh in the Vogelblick; nothing on foot
  function zeigeAn() {
    const da = U.an && U.gemalt && !!U.K && modusAn(),
      plan = P.mode === 'top',
      vogel = P.mode === 'orbit' && !COARSE;
    if (da && vogel) netz(U.K);
    if (U.mesh) U.mesh.visible = da && vogel;
    if (U.cv) {
      if (!da || !plan) U.cv.style.display = 'none';
      // newly in the plan: the camera is set once more – that redraws the plan's overlay, whose hook lays the picture on the ground
      else if (U.cv.style.display === 'none' && SITEPLAN.S && SITEPLAN.S.on) applyCam();
    }
    if (SITEPLAN.drawOverlay && plan) safe(() => SITEPLAN.drawOverlay());
    markDirty();
  }
  // the plan's overlay calls its hooks at every redraw with the projection (site point → stage pixels): it says where the picture lies;
  // the place clicked is a ring with its hours
  function draw(pr) {
    const K = U.K,
      c = U.cv;
    if (!c || !K || !U.an || !U.gemalt || P.mode !== 'top' || !modusAn()) {
      if (c) c.style.display = 'none';
      return '';
    }
    const t = pr.auflage([K.x0, K.y0, K.x0 + K.nx * K.st, K.y0 + K.ny * K.st], c.width, c.height, HOCH);
    if (!t) return '';
    U.pr = pr;
    c.style.display = 'block';
    c.style.transform = t;
    const p = U.pkt;
    if (!p) return '';
    const q = pr(p.x, p.y, HOCH);
    if (!q.every(Number.isFinite)) return '';
    const kurz = GPSONNE.de(Math.round(p.h * 2) / 2) + ' h';
    return `<g class="gg-sonne-pkt"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="7"/><circle class="k" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.2"/><text x="${(q[0] + 11).toFixed(1)}" y="${(q[1] + 4).toFixed(1)}">${esc(kurz)}</text></g>`;
  }
  SITEPLAN.hooks.push({ draw });
  // ---------------- the Vogelblick: one mesh draped over the terrain, the picture its texture ----------------
  const boden = (x, y) => {
    const z = KERN.ground ? safe(() => KERN.ground(x, y), 0) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  function netz(K) {
    if (U.mesh) return U.mesh;
    const t0 = jetzt(),
      mx = Math.ceil(K.nx / MASCHE),
      my = Math.ceil(K.ny / MASCHE),
      pos = new Float32Array((mx + 1) * (my + 1) * 3),
      uv = new Float32Array((mx + 1) * (my + 1) * 2),
      idx = [];
    for (let j = 0; j <= my; j++)
      for (let i = 0; i <= mx; i++) {
        const ci = Math.min(K.nx, i * MASCHE),
          cj = Math.min(K.ny, j * MASCHE),
          x = K.x0 + ci * K.st,
          y = K.y0 + cj * K.st,
          p = V(x, y, boden(x, y) + HOCH),
          q = j * (mx + 1) + i;
        pos[q * 3] = p.x;
        pos[q * 3 + 1] = p.y;
        pos[q * 3 + 2] = p.z;
        uv[q * 2] = ci / K.nx;
        uv[q * 2 + 1] = cj / K.ny;
      }
    // only quads with a cell of the map inside
    const drin = (i, j) => {
      for (let cj = j * MASCHE; cj < (j + 1) * MASCHE; cj++)
        for (let ci = i * MASCHE; ci < (i + 1) * MASCHE; ci++)
          if (ci < K.nx && cj < K.ny && K.innen[cj * K.nx + ci]) return true;
      return false;
    };
    for (let j = 0; j < my; j++)
      for (let i = 0; i < mx; i++) {
        if (!drin(i, j)) continue;
        const a = j * (mx + 1) + i,
          b = a + 1,
          c = a + mx + 1,
          d = c + 1;
        // seen from above: counter-clockwise in three's axes (x east, z south)
        idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    if (!U.tex) {
      U.tex = new THREE.CanvasTexture(U.cv);
      U.tex.colorSpace = THREE.SRGBColorSpace;
      U.tex.wrapS = U.tex.wrapT = THREE.ClampToEdgeWrapping;
      U.tex.minFilter = THREE.LinearFilter;
      U.tex.magFilter = THREE.LinearFilter;
      U.tex.generateMipmaps = false;
    }
    if (!U.mat)
      U.mat = new THREE.MeshBasicMaterial({
        map: U.tex,
        transparent: true,
        // unlit over the lit ground it looks stronger than in the plan: softer
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -6,
        side: THREE.DoubleSide,
      });
    else U.mat.map = U.tex;
    const m = new THREE.Mesh(g, U.mat);
    m.name = 'gg-sonne';
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 1;
    m.matrixAutoUpdate = false;
    scene.add(m);
    U.mesh = m;
    U.stat.netzMs = +(jetzt() - t0).toFixed(1);
    U.stat.tris = idx.length / 3;
    return m;
  }
  function netzWeg() {
    if (U.mesh) {
      scene.remove(U.mesh);
      U.mesh.geometry.dispose();
      U.mesh = null;
    }
    if (U.tex) {
      U.tex.dispose();
      U.tex = null;
      if (U.mat) U.mat.map = null;
    }
  }
  // ---------------- the panel: legend, months, years, with or without what is planned, the place clicked ----------------
  const MON = GPSONNE.MON;
  function monatsChips() {
    const L = MONATE.slice(),
      g = spielTag().m;
    if (!L.includes(g)) L.push(g);
    return L.sort((a, b) => a - b);
  }
  function panel() {
    const zeig = U.an && modusAn() && P.mode !== 'walk';
    if (!zeig) {
      if (U.pan) U.pan.hidden = true;
      return;
    }
    if (!U.pan) {
      const el = document.createElement('div');
      el.id = 'ggsonne';
      el.className = 'gg-sonne-pan';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', 'Sonne und Platz: Sonne');
      el.addEventListener('click', klickPanel);
      for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      U.pan = el;
    }
    U.pan.hidden = false;
    const m = monatNow(),
      g = spielTag().m,
      K = U.K,
      tg = U.tag || tag(),
      p = U.pkt;
    const key = [m, g, U.jahre, U.geplant, K ? K.max.toFixed(2) : '', p ? p.satz : '', !!rahmen()].join('|');
    if (key === U.panKey) return;
    U.panKey = key;
    const chip = (attr, v, on, txt, tip) =>
      `<button type="button" class="gg-chip sm${on ? ' on' : ''}" data-sonne-${attr}="${v}" aria-pressed="${on}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(txt)}</button>`;
    let h = `${window.GGORD.kopf('sonne', 'data-weg')}<p class="gg-sonne-was">Stunden Sonne am ${tg.d}. ${MON[tg.m - 1]}${K && K.max ? ', der Tag hat ' + GPSONNE.de(Math.round(K.max * 2) / 2) : ''}</p>`; // v26-praxis: the head of all windows
    h += `<div class="gg-sonne-skala" aria-hidden="true"><i style="background:${GPSONNE.verlauf(2, 8)}"></i><span>&lt; 2 h</span><span>5 h</span><span>&gt; 8 h</span></div>`;
    h += '<div class="gg-sonne-reihe" role="group" aria-label="Monat">';
    for (const k of monatsChips())
      h += chip('monat', k, k === m, MON[k - 1], k === g ? 'der Monat auf der Uhr' : '21. ' + MON[k - 1]);
    h += '</div><div class="gg-sonne-reihe" role="group" aria-label="Jahre">';
    for (const j of JAHRE)
      h += chip(
        'jahre',
        j,
        j === U.jahre,
        j ? 'in ' + j + ' J.' : 'heute',
        j ? 'die geplanten Pflanzen in ' + j + ' Jahren' : 'die Pflanzen so groß wie heute'
      );
    h += '</div><div class="gg-sonne-reihe" role="group" aria-label="Geplantes">';
    h += chip('geplant', 1, U.geplant, 'mit Geplantem', 'mit den geplanten Bauten und Pflanzen');
    h += chip('geplant', 0, !U.geplant, 'ohne', 'nur was heute steht und gepflanzt ist');
    h += '</div>';
    h += `<p class="gg-sonne-satz">${p ? esc(p.satz) : window.GGFINGER && window.GGFINGER.an() ? 'In den Plan tippen: so viel Sonne hat die Stelle' : 'Klick in den Plan: so viel Sonne hat die Stelle'}</p>`;
    U.pan.innerHTML = h;
  }
  function klickPanel(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if ('weg' in b.dataset) return void zeige(false); // v25-menue: every window has its ×
    if ('sonneMonat' in b.dataset) monat(+b.dataset.sonneMonat);
    else if ('sonneJahre' in b.dataset) jahre(+b.dataset.sonneJahre);
    else if ('sonneGeplant' in b.dataset) geplant(b.dataset.sonneGeplant === '1');
    if (e.detail > 0 && document.activeElement === b) b.blur();
  }
  // ---------------- a click in the plan: the hours of that place ----------------
  function punkt(x, y, still) {
    if (!U.K || !U.H) rechne();
    if (!U.H || !U.tag) return null;
    const p = GPSONNE.punkt(x, y, U.tag, U.H, { lauf: U.lauf });
    p.satz = GPSONNE.satz(p, U.tag);
    if (!still) {
      U.pkt = p;
      panel();
      zeigeAn();
    }
    return p;
  }
  const imBild = t => !!t && (t === stage || stage.contains(t));
  function unten(e) {
    U.down = null;
    if (!U.an || P.mode !== 'top' || (e.button !== undefined && e.button > 0) || !imBild(e.target)) return;
    U.down = { x: e.clientX, y: e.clientY, t: jetzt(), id: e.pointerId };
  }
  function oben(e) {
    const d = U.down;
    U.down = null;
    if (!d || d.id !== e.pointerId || !U.an || P.mode !== 'top') return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || jetzt() - d.t > 600) return;
    const g = SITEPLAN.ground ? safe(() => SITEPLAN.ground(e), null) : null;
    if (g && Number.isFinite(g[0])) punkt(g[0], g[1]);
  }
  function hoere(on) {
    if (on === U.hoert) return;
    U.hoert = on;
    const o = { capture: true, passive: true };
    if (on) {
      window.addEventListener('pointerdown', unten, o);
      window.addEventListener('pointerup', oben, o);
    } else {
      window.removeEventListener('pointerdown', unten, o);
      window.removeEventListener('pointerup', oben, o);
    }
  }
  // ---------------- on, off, the end ----------------
  function zeige(v) {
    v = !!v;
    if (v === U.an) return U.an;
    U.an = v;
    if (v) {
      U.panKey = '';
      hoere(true);
      rechne();
    } else weg();
    const G = rahmen();
    if (G && G.neu) G.neu();
    return U.an;
  }
  function weg() {
    U.an = false;
    U.pkt = null;
    U.neu = 0;
    U.down = null;
    hoere(false);
    if (U.cv) U.cv.style.display = 'none';
    if (U.pan) U.pan.hidden = true;
    // the mesh and its texture go with the map; the material stays for the next time until the mode ends (no program built twice)
    netzWeg();
    if (SITEPLAN.drawOverlay && P.mode === 'top') safe(() => SITEPLAN.drawOverlay());
    markDirty();
  }
  function ende() {
    zeitEnde();
    weg();
    if (U.mat) {
      U.mat.dispose();
      U.mat = null;
    }
    for (const k of ['cv', 'pan'])
      if (U[k]) {
        U[k].remove();
        U[k] = null;
      }
    U.ctx = null;
    U.gemalt = false;
    U.K = null;
    U.H = null;
    U.R = null;
    U.Rb = null;
    U.panKey = '';
    U.monat = 0;
    U.jahre = 0;
    U.geplant = true;
    siteObj = null;
  }
  function monat(m) {
    m = Math.round(+m);
    if (!(m >= 1 && m <= 12)) return monatNow();
    U.monat = m === spielTag().m && !MONATE.includes(m) ? 0 : m;
    if (U.an) rechne();
    return monatNow();
  }
  function jahre(j) {
    U.jahre = JAHRE.includes(+j) ? +j : 0;
    if (U.an) rechne();
    return U.jahre;
  }
  function geplant(v) {
    U.geplant = !!v;
    if (U.an) rechne();
    return U.geplant;
  }
  // ---------------- the mode's beat: nothing while the map is off ----------------
  let modeWar = '',
    warAn = false;
  function takt() {
    const on = modusAn();
    if (!on) {
      if (warAn || U.an || U.cv || U.mat || U.pan || Z.menu || Z.heute) ende();
      warAn = false;
      return;
    }
    warAn = true;
    const t = jetzt();
    if (Z.hinT && t > Z.hinT) {
      Z.hinT = 0;
      const G = rahmen();
      if (G && G.hinweis) G.hinweis(null);
    }
    // the open menu follows the clock and its button (a few times a second)
    if (Z.offen && t - Z.menuT > 250) {
      Z.menuT = t;
      menu();
    }
    if (!U.an) return;
    // the plan changes without telling (plants, buildings of today moved, the phase): looked at twice a second
    if (t - U.sigT > 500) {
      U.sigT = t;
      const S = site();
      if (S !== siteObj || signatur() !== U.sig) {
        siteObj = S;
        if (!U.neu) U.neu = t + WARTE;
      }
    }
    if (U.neu && t >= U.neu) rechne();
    if (P.mode !== modeWar) {
      modeWar = P.mode;
      zeigeAn();
      panel();
    }
  }
  KERN.tick(() => {
    try {
      takt();
    } catch (e) {
      U.neu = 0;
      console.warn('gg_sonne', e);
    }
  }, 'gg/gg_sonne');
  KERN.on('gbau:geaendert', bald);
  KERN.on('gplan:geaendert', bald);
  KERN.on('phase', bald);
  // ---------------- season and evening at one click: a button in the bar and its small menu ----------------
  const ZEITEN = {
      fruehling: { name: 'Frühling', m: 4, d: 15 },
      sommer: { name: 'Sommer', m: 6, d: 21 },
      herbst: { name: 'Herbst', m: 10, d: 10 },
      winter: { name: 'Winter', m: 1, d: 15 },
    },
    STUNDEN = {
      morgen: { name: 'Morgen', h: 8 },
      mittag: { name: 'Mittag', h: 13 },
      abend: { name: 'Abend', h: 19.5 },
      nacht: { name: 'Nacht', h: 22.5 }, // natur-aussen
    };
  // (planer: SITE.jahreszeiten – the days on which its seasons are seen best: { fruehling: [5, 1], … })
  for (const [k, q] of Object.entries((window.SITE && window.SITE.jahreszeiten) || {}))
    if (ZEITEN[k]) [ZEITEN[k].m, ZEITEN[k].d] = q;
  // heute: the game's date and clock before the first click ({ e0, t }), zeit / stunde: what was chosen
  const Z = { heute: null, zeit: '', stunde: '', menu: null, offen: false, steht: false, notiz: '', hinT: 0, menuT: 0 };
  const tagNr = () => Math.floor(CLOCK.t / 1440);
  const epochTag = () => DN.e0 + tagNr();
  function merke() {
    if (!Z.heute) Z.heute = { e0: DN.e0, t: CLOCK.t };
  }
  // the date and the clock as the clock window sets them (time/daynight.js winBind, time/clock.js)
  function setzeTag(e) {
    DN.e0 = e - tagNr();
    CLOCK.ui();
  }
  function setzeStunde(h) {
    CLOCK.t = tagNr() * 1440 + Math.round(h * 60);
  }
  // the next such day from today (the day before the first click): spring after a summer today is next year's
  function jahreszeit(k) {
    const J = ZEITEN[k];
    if (!J) return false;
    if (window.GGJAHRE && window.GGJAHRE.an) return window.GGJAHRE.tag(J.m, J.d); // natur-jahre: the next such day of the years shown
    merke();
    if (ZUSATZ) ZUSATZ.weg(); // natur-stimmung
    setzeTag(GPSONNE.naechster(Z.heute.e0 + Math.floor(Z.heute.t / 1440), J.m, J.d));
    Z.zeit = k;
    nachZeit();
    return true;
  }
  function tageszeit(k) {
    const S = STUNDEN[k];
    if (!S) return false;
    merke();
    if (ZUSATZ) ZUSATZ.weg(true); // natur-stimmung
    setzeStunde(S.h);
    Z.stunde = k;
    nachZeit();
    return true;
  }
  // natur-stimmung: gg/gg_stimmung.js puts its moods at the top of this menu and sets day and hour through here ({ html, klick, name, weg })
  let ZUSATZ = null;
  // planer/schoenheit 8: gg/gg_jahrtag.js fills the window itself, two strips to draw along ({ bau(el) once, zeige() whenever something has changed, klick(button) → it was his })
  let INHALT = null;
  // … and day and hour while a hand is on a strip (e: day, min: minute of the day, null: stays): only the light follows; when it lets go nachZeit() does the rest
  function zieh(e, min) {
    merke();
    if (ZUSATZ) ZUSATZ.weg(e === null);
    // (the bar's clock, CLOCK.ui, is told a few times a second only: gg/gg_jahrtag.js)
    if (e !== null && e !== epochTag()) DN.e0 = e - tagNr();
    if (min !== null) {
      CLOCK.t = tagNr() * 1440 + min;
      if (DN.active) DN.update();
    }
    Z.zeit = Z.stunde = '';
    markDirty();
  }
  function stelle(e, h) {
    merke();
    setzeTag(e);
    setzeStunde(h);
    Z.zeit = Z.stunde = '';
    nachZeit();
  }
  function heute() {
    if (ZUSATZ) ZUSATZ.weg(); // natur-stimmung: the weather too
    const H = Z.heute;
    Z.zeit = '';
    Z.stunde = '';
    Z.notiz = '';
    if (!H) return false;
    Z.heute = null;
    DN.e0 = H.e0;
    CLOCK.t = H.t;
    CLOCK.ui();
    nachZeit();
    return true;
  }
  // after a change: the light anew, the map follows when it shows the game's month; a dark evening is said in the hint
  function nachZeit() {
    const d = new Date(epochTag() * 864e5),
      tg = { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() },
      L = GPSONNE.lauf(tg),
      h = (((CLOCK.t % 1440) + 1440) % 1440) / 60;
    Z.notiz = '';
    const am = ' ist es am ' + tg.d + '. ' + MON[tg.m - 1];
    if (INHALT)
      Z.notiz = ''; // (one sees there how long the day is)
    else if (Z.heute && L.set !== null && h >= L.set + 0.4)
      Z.notiz = 'Um ' + GPSONNE.hm(h) + am + ' schon dunkel – die Sonne geht um ' + GPSONNE.hm(L.set) + ' unter.';
    else if (Z.heute && L.rise !== null && h < L.rise - 0.4)
      Z.notiz = 'Um ' + GPSONNE.hm(h) + am + ' noch dunkel – die Sonne geht erst um ' + GPSONNE.hm(L.rise) + ' auf.';
    const G = rahmen();
    if (Z.notiz) {
      if (G && G.hinweis) {
        G.hinweis(Z.notiz);
        Z.hinT = jetzt() + 7000;
      } else toast(Z.notiz, 5000);
    } else if (Z.hinT && G && G.hinweis) {
      G.hinweis(null);
      Z.hinT = 0;
    }
    if (U.an && !U.monat) bald();
    menu();
    markDirty();
    if (G && G.neu) G.neu();
  }
  const zeitName = () =>
    (ZUSATZ && ZUSATZ.name()) || // natur-stimmung
    [Z.zeit ? ZEITEN[Z.zeit].name : '', Z.stunde ? STUNDEN[Z.stunde].name : ''].filter(Boolean).join(' · ');
  const SONNE_IC =
    '<svg class="gg-ic" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>';
  function menu() {
    const G = rahmen();
    if (!Z.offen || !G) {
      if (Z.menu) Z.menu.hidden = true;
      Z.steht = false;
      return;
    }
    if (!Z.menu) {
      const el = document.createElement('div');
      el.id = 'ggzeit';
      el.className = 'gg-sonne-zeit';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Jahreszeit und Tageszeit');
      if (INHALT) INHALT.bau(el);
      // (a phone's sheet has a head like every other there: what it is, and a cross to close it)
      if (INHALT && window.GGDAUMEN && window.GGDAUMEN.an())
        el.insertAdjacentHTML('afterbegin', '<header class="gd-kopf"><b>Jahreszeit und Licht</b><button type="button" data-zu aria-label="Schließen"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button></header>'); // prettier-ignore
      el.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (INHALT && INHALT.klick(b)) return void (e.detail > 0 && document.activeElement === b && b.blur());
        // v25-erleben: another hour, season or mood dissolves into the picture instead of switching (render/blende.js; the plan keeps its noon)
        const d = b.dataset;
        if (window.BLENDE && P.mode !== 'top' && (d.zeit || d.stunde || d.stim || 'heute' in d))
          window.BLENDE.ueber(null, { ms: 900 });
        if (ZUSATZ && ZUSATZ.klick(b))
          menu(); // natur-stimmung
        else if (b.dataset.zeit) jahreszeit(b.dataset.zeit);
        else if (b.dataset.stunde) tageszeit(b.dataset.stunde);
        else if (b.dataset.licht) {
          // natur-aussen: the lights of the garden
          window.GGABEND.alle(!window.GGABEND.an);
          menu();
        } else if ('heute' in b.dataset) heute();
        else if ('uhr' in b.dataset) {
          // garten-klar: day and time to the minute – the game's clock, one place for time and light (the bar's own clock chip
          // gives way first when the bar is narrow)
          zeitMenu(false);
          const cb = $('clockbtn');
          if (cb) cb.click();
        } else if ('zu' in b.dataset) zeitMenu(false);
        if (e.detail > 0 && document.activeElement === b) b.blur();
      });
      for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      Z.menu = el;
    }
    if (INHALT) INHALT.zeige();
    else fuelle();
    Z.menu.hidden = false;
    // under the button in the bar (whose words change with the hour: a window one draws in does not move with them)
    if (INHALT && Z.steht) return;
    Z.steht = true;
    const b = document.querySelector('#ggtop [data-knopf="jahreszeit"]'),
      host = Z.menu.offsetParent || Z.menu.parentNode;
    if (b && host && host.getBoundingClientRect) {
      const r = b.getBoundingClientRect(),
        q = host.getBoundingClientRect(),
        w = Z.menu.offsetWidth || 280;
      // (the two strips stand as far to the left as the shelf and the button allow: what one wants to see is the garden beside them)
      const links = INHALT
        ? Math.max((parseFloat(host.style.getPropertyValue('--gg-l')) || 0) + 8, r.right - q.left - w)
        : r.left - q.left + r.width / 2 - w / 2;
      // (on a phone: as broad as the bar, under it)
      const frei = q.width - w;
      Z.menu.style.left = (INHALT && frei < 40 ? frei / 2 : Math.max(8, Math.min(frei - 8, links))) + 'px';
      // (… and clear of the bar itself, not only of its button)
      const unten = INHALT ? Math.max(r.bottom, b.closest('#ggtop').getBoundingClientRect().bottom) : r.bottom;
      Z.menu.style.top = Math.round(unten - q.top + 8) + 'px';
    }
  }
  function fuelle() {
    const chip = (attr, k, on, txt, tip) =>
      `<button type="button" class="gg-chip sm${on ? ' on' : ''}" data-${attr}="${k}" aria-pressed="${on}" title="${esc(tip)}">${esc(txt)}</button>`;
    let h = `<div class="gg-sonne-kopf"><b>Jahreszeit und Licht</b><span class="gg-mono">${esc(safe(() => DN.dateStr(CLOCK.t, true), ''))} · ${CLOCK.hm()} Uhr</span></div>${ZUSATZ ? ZUSATZ.html() : ''}<div class="gg-sonne-reihe" role="group" aria-label="Jahreszeit">`;
    for (const [k, J] of Object.entries(ZEITEN)) h += chip('zeit', k, Z.zeit === k, J.name, J.d + '. ' + MON[J.m - 1]);
    h += '</div><div class="gg-sonne-reihe" role="group" aria-label="Tageszeit">';
    for (const [k, S] of Object.entries(STUNDEN))
      h += chip('stunde', k, Z.stunde === k, S.name, GPSONNE.hm(S.h) + ' Uhr');
    if ($('clockbtn')) h += chip('uhr', '1', false, 'Uhr stellen …', 'Tag und Uhrzeit genau einstellen');
    h += '</div>';
    // natur-aussen: all lights of the garden at once (gg/gg_dinge_abend.js) – they come on by themselves at dusk
    if (window.GGABEND)
      h += `<div class="gg-sonne-reihe" role="group" aria-label="Lichter im Garten">${chip('licht', '1', window.GGABEND.an, 'Alle Lichter an', 'Laternen, Kerzen und Feuer, Lampen in den Häusern und am Bach – in der Dämmerung gehen sie von selbst an')}</div>`;
    if (Z.notiz) h += `<p class="gg-sonne-notiz">${esc(Z.notiz)}</p>`;
    h += `<div class="gg-sonne-reihe gg-sonne-fuss"><button type="button" class="gg-btn sm" data-heute${Z.heute ? '' : ' disabled'}>Zurück zu heute</button><button type="button" class="gg-btn sm" data-zu>Fertig</button></div>`;
    if (Z.menu.dataset.h !== h) {
      Z.menu.dataset.h = h;
      Z.menu.innerHTML = h;
    }
  }
  function zeitMenu(v) {
    Z.offen = v === undefined ? !Z.offen : !!v;
    hoereMenu(Z.offen);
    menu();
    const G = rahmen();
    if (G && G.neu) G.neu();
    return Z.offen;
  }
  // a click elsewhere closes the menu
  const draussen = e => {
    if (!Z.offen || !Z.menu || Z.menu.contains(e.target)) return;
    const b = e.target && e.target.closest ? e.target.closest('[data-knopf="jahreszeit"]') : null;
    if (!b) zeitMenu(false);
  };
  let menuHoert = false;
  function hoereMenu(on) {
    if (on === menuHoert) return;
    menuHoert = on;
    if (on) window.addEventListener('pointerdown', draussen, { capture: true, passive: true });
    else window.removeEventListener('pointerdown', draussen, { capture: true });
  }
  function zeitEnde() {
    // back to today when the mode ends: the season was a look ahead, not a jump of the game
    if (Z.heute) heute();
    Z.offen = false;
    hoereMenu(false);
    if (Z.menu) {
      Z.menu.remove();
      Z.menu = null;
    }
    Z.hinT = 0;
  }
  // ---------------- the frame's row of tools ----------------
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'sonne',
        name: 'Sonne',
        order: 20,
        an: () => U.an,
        schalte: v => zeige(v),
        ansichten: ['plan', 'vogel'],
      });
    if (GG && GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'jahreszeit',
        order: 30,
        html: () => SONNE_IC + '<span>' + esc(zeitName() || 'Jahreszeit') + '</span>',
        klick: () => zeitMenu(),
        an: () => Z.offen || !!Z.heute,
      });
    if (GG && GG.taste)
      GG.taste('Escape', () => (Z.offen ? (zeitMenu(false), true) : false), { wenn: () => Z.offen, fenster: 'ggzeit' });
  });
  function zustand() {
    const K = U.K;
    let summe = 0,
      n = 0,
      lo = Infinity,
      hi = -Infinity;
    if (K)
      for (let c = 0; c < K.h.length; c++)
        if (K.innen[c] === 1) {
          summe += K.h[c];
          n++;
          lo = Math.min(lo, K.h[c]);
          hi = Math.max(hi, K.h[c]);
        }
    return {
      an: U.an,
      monat: monatNow(),
      jahre: U.jahre,
      geplant: U.geplant,
      tag: U.tag,
      max: K ? K.max : 0,
      mittel: n ? summe / n : 0,
      min: n ? lo : 0,
      hoch: n ? hi : 0,
      zellen: K ? n : 0,
      hindernisse: U.H ? U.H.length : 0,
      bild: !!U.cv && U.cv.style.display !== 'none',
      netz: !!U.mesh && U.mesh.visible && U.mesh.parent === scene,
      panel: !!U.pan && !U.pan.hidden,
      satz: U.pkt ? U.pkt.satz : '',
      punkt: U.pkt ? { x: U.pkt.x, y: U.pkt.y, h: U.pkt.h, text: U.pkt.text } : null,
      feld: K ? { x0: K.x0, y0: K.y0, st: K.st, nx: K.nx, ny: K.ny } : null,
      stat: Object.assign({}, U.stat),
    };
  }
  return {
    zeige,
    monat,
    jahre,
    geplant,
    punkt: (x, y) => punkt(x, y),
    rechne,
    zustand,
    get an() {
      return U.an;
    },
    get karte() {
      return U.K;
    },
    wert: (x, y) => (U.K ? GPSONNE.wert(U.K, x, y) : null),
    // where a site point is on the screen (client pixels) – the plan's own projection, as the overlay last drew it (tests)
    schirm(x, y) {
      const host = U.cv && (U.cv.offsetParent || U.cv.parentNode);
      if (!U.pr || !host || P.mode !== 'top') return null;
      const q = U.pr(x, y, HOCH),
        r = host.getBoundingClientRect();
      return q && q.every(Number.isFinite) ? [r.left + q[0], r.top + q[1]] : null;
    },
    jahreszeit,
    tageszeit,
    heute,
    zeitMenu,
    // natur-stimmung
    stelle,
    zusatz: z => (ZUSATZ = z),
    // planer/schoenheit 8
    inhalt: z => (INHALT = z),
    zieh,
    nachZeit,
    nachher: (m, d) => GPSONNE.naechster(Z.heute ? Z.heute.e0 + Math.floor(Z.heute.t / 1440) : epochTag(), m, d),
    zeit: () => ({
      zeit: Z.zeit,
      stunde: Z.stunde,
      heute: Z.heute ? Object.assign({}, Z.heute) : null,
      offen: Z.offen && !!Z.menu && !Z.menu.hidden,
      notiz: Z.notiz,
      datum: safe(() => DN.dateStr(CLOCK.t, true), ''),
      uhr: CLOCK.hm(),
    }),
  };
})();
window.GGSONNE = GGSONNE;
window.GPSONNE = GPSONNE;
