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
// Without the frame (old windows, tests) the same through the API:
//   GGSONNE.zeige(bool) · .monat(m) · .jahre(0 | 10 | 20) · .geplant(bool) · .punkt(x, y) → the place as GPSONNE.punkt with .satz ·
//   .zustand() → what is shown (tests) · .karte → the map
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
    down: null,
    hoert: false,
    stat: { rechnungen: 0, ms: 0, kartenMs: 0, bildMs: 0, netzMs: 0, tris: 0 },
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
    const B = GPSONNE.bild(K, { alpha: 0.62 });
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
  // the plan's overlay calls its hooks at every redraw with the projection (site point → stage pixels): the top view looks straight
  // down, so three corners of the picture give its place, size and turn; the place clicked is a ring with its hours
  function draw(pr) {
    const K = U.K,
      c = U.cv;
    if (!c || !K || !U.an || !U.gemalt || P.mode !== 'top' || !modusAn()) {
      if (c) c.style.display = 'none';
      return '';
    }
    const x1 = K.x0 + K.nx * K.st,
      y1 = K.y0 + K.ny * K.st,
      a = pr(K.x0, y1, HOCH),
      b = pr(x1, y1, HOCH),
      d = pr(K.x0, K.y0, HOCH),
      m = [
        (b[0] - a[0]) / c.width,
        (b[1] - a[1]) / c.width,
        (d[0] - a[0]) / c.height,
        (d[1] - a[1]) / c.height,
        a[0],
        a[1],
      ];
    if (!m.every(Number.isFinite)) return '';
    c.style.display = 'block';
    c.style.transform = 'matrix(' + m.map(v => v.toFixed(4)).join(',') + ')';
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
      el.setAttribute('aria-label', 'Sonnenkarte');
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
    let h = `<div class="gg-sonne-kopf"><b>Sonnenstunden</b><span class="gg-mono">am ${tg.d}. ${MON[tg.m - 1]}${K && K.max ? ' · Tag ' + GPSONNE.de(Math.round(K.max * 2) / 2) + ' h' : ''}</span></div>`;
    h += `<div class="gg-sonne-skala" aria-hidden="true"><i style="background:${GPSONNE.verlauf(2, 8)}"></i><span>&lt; 2 h</span><span>5 h</span><span>&gt; 8 h</span></div>`;
    h += '<div class="gg-sonne-reihe" role="group" aria-label="Monat">';
    for (const k of monatsChips())
      h += chip('monat', k, k === m, MON[k - 1], k === g ? 'der Monat im Spiel' : '21. ' + MON[k - 1]);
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
    h += `<p class="gg-sonne-satz">${p ? esc(p.satz) : 'Klick in den Plan: so viel Sonne hat die Stelle'}</p>`;
    U.pan.innerHTML = h;
  }
  function klickPanel(e) {
    const b = e.target.closest('button');
    if (!b) return;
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
      if (warAn || U.an || U.cv || U.mat || U.pan) ende();
      warAn = false;
      return;
    }
    warAn = true;
    if (!U.an) return;
    const t = jetzt();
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
  // ---------------- the frame's row of tools ----------------
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'sonne',
        name: 'Sonnenkarte',
        order: 20,
        an: () => U.an,
        schalte: v => zeige(v),
        ansichten: ['plan', 'vogel'],
      });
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
  };
})();
window.GGSONNE = GGSONNE;
window.GPSONNE = GPSONNE;
