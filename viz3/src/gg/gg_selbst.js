// ===================== natur-hand: „Selbst machen“ – taking over the step with one's own hands, in the app (GGSELBST) =====================
// Falko, 23.12.2026: „Selbst Hand anlegen: beim Bauen mitmachen, anzeichnen, sägen, bohren, schrauben, ins Wasser stellen.“ While four people build
// (gg/gg_schau.js) one press of „Selbst machen“ stops the film, the camera flies into the eyes of one's own figure, and one does the work of this
// step: marks the timber, saws it, lays the level on. What came out stays on the building. Whoever does not want to watches as before.
//   GGSELBST.starte()          the step the film is at        GGSELBST.ende({ weiter })   back to it
//   GGSELBST.an                it runs                         GGSELBST.S                  its state (tests)
// Building along on foot (gg/gg_mitbau.js) the same hands take a grip over by GGMIT.handwerk (gg/gg_selbst_griffe.js, natur-trupp's interface).
// Here is only the connection: camera, mouse, keys, sound, what one reads. The workplace is gg/gg_selbst_kern.js, the rules gg/gg_selbst_rein.js.
import * as THREE from 'three';
import { cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, plain } from '../core/assets.js';
import { MOTION } from '../render/render.js';
import { audio, toast } from '../audio/audio.js';
import { applyCam, CAMSET, FAR0 } from '../game/camera.js';
import { P as ICH } from '../game/walkable.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGHAND } from './gg_hand.js';
import { GGKLANG } from './gg_schau_klang.js';
import { GGTON } from './gg_schau_ton.js';
import { GGSCHBUCH } from './gg_schau_buch.js';
import { GGSCHREIN as Q } from './gg_schau_rein.js';
import { GGSREIN as R } from './gg_selbst_rein.js';
import { GGSBILD } from './gg_selbst_bild.js';
import { GGSARME } from './gg_selbst_arme.js';
import { GGSKERN } from './gg_selbst_kern.js';
import { GGSBAU } from './gg_selbst_bau.js';
import { GGFINGER } from './gg_finger.js';
export const GGSELBST = (() => {
  const { clamp, glatt } = R;
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_selbst', e);
      return d;
    }
  };
  let S = null; // while it runs: { B, i, L: tasks, k: which, K: the workplace, ph: 'vor' | 'flug' | 'tun' | 'karte' | 'heim', … }
  // ---------------------------------------------------------------- what is kept ----------------------------------------------------------------
  // nr: how often each kind of work was done (the sentences of craft go round), bau: what came out at which part of which building
  const KEY = 'pav-selbst-v1';
  const ok = v => !!v && v.v === 1 && !!v.nr && typeof v.nr === 'object' && !!v.bau && typeof v.bau === 'object';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Selbst Hand anlegen: was gelungen ist',
      kind: 'json',
      def: { v: 1, nr: {}, bau: {} },
      check: ok,
    });
  const lies = () => SAVE.get(KEY);
  const name = it => (it ? `${it.typ || it.t || ''}@${(+it.x || 0).toFixed(1)},${(+it.y || 0).toFixed(1)}` : '');
  // how far off it was, in the unit of that work; and what one is told when it was never better
  const FEHLER = {
    anzeichnen: [e => Math.abs(e.ab), 'Dein genauester Strich bisher.'],
    saegen: [e => Math.abs(e.gesamt), 'Dein genauester Schnitt bisher.'],
    waage: [e => Math.abs(e.n), 'So genau stand die Blase bei dir noch nie.'],
    einpassen: [e => Math.max(Math.abs(e.x), Math.abs(e.y)), 'So genau lag bei dir noch kein Balken.'],
    bohren: [e => e.winkel, 'Dein geradestes Loch bisher.'],
  };
  // → a word of praise when it was the best so far (from the second time on)
  function merke(it, teil, art, e) {
    const v = lies(),
      oft = (v.nr[art] = (v.nr[art] | 0) + 1),
      f = FEHLER[art] && FEHLER[art][0](e);
    let lob = '';
    if (Number.isFinite(f)) {
      const b = (v.best = v.best || {});
      if (oft > 1 && f < b[art] - 1e-9) lob = FEHLER[art][1];
      if (!(f >= b[art])) b[art] = f;
    }
    if (it && teil) {
      const b = (v.bau[name(it)] = v.bau[name(it)] || {}),
        q = (b[teil] = b[teil] || {});
      if (art === 'saegen') Object.assign(q, { ab: e.gesamt, w: e.winkel, lot: e.lot });
      if (art === 'waage') q.n = e.n;
      const L = Object.keys(v.bau);
      if (L.length > 24) delete v.bau[L[0]];
    }
    SAVE.set(KEY, v);
    return lob;
  }
  const wieOft = art => lies().nr[art] | 0;
  // ---------------------------------------------------------------- sound ----------------------------------------------------------------
  // The saw is heard as the hand moves it: one loop of teeth, louder and higher with the speed of the blade. The pencil: a short scratch.
  const PUF = {};
  function puffer(art) {
    const r = audio.raw && audio.raw();
    if (!r) return null;
    if (PUF[art]) return PUF[art];
    const T = GGKLANG.TON,
      SR = GGKLANG.SR,
      Z = T.zufall(art.length * 31 + 7),
      s = art === 'saege' ? 1.2 : art === 'stift' ? 0.5 : 1,
      x = new Float32Array(Math.round(SR * s));
    if (art === 'bohrer' || art === 'schrauber') {
      // a small motor under its gears: whole rounds a second, so that the end runs into the beginning; the teeth of the gears sing
      const f = art === 'bohrer' ? 96 : 118;
      for (const [h, a] of [
        [1, 0.5],
        [2, 0.42],
        [3, 0.2],
        [5, 0.16],
        [7, 0.34],
        [8, 0.12],
        [14, 0.2],
        [21, 0.1],
        [28, 0.05],
      ]) {
        const w = 2 * Math.PI * f * h,
          p0 = Z() * 6.283;
        for (let i = 0; i < x.length; i++)
          x[i] += a * Math.sin((w * i) / SR + p0) * (1 + 0.12 * Math.sin((2 * Math.PI * 9 * i) / SR + h));
      }
      // … and the bit in the wood
      const y = new Float32Array(x.length);
      T.rauschen(y, Z, 0, s, {
        f: 1900,
        q: 0.8,
        a: art === 'bohrer' ? 0.7 : 0.25,
        env: () => 1,
        unr: [40, 0.5],
        hoch: 5200,
      });
      const n = Math.round(SR * 0.05);
      for (let i = 0; i < x.length; i++) x[i] += y[i] * Math.min(1, i / n, (x.length - i) / n);
    } else if (art === 'saege') {
      // 95 teeth a second at a calm stroke: each a tiny knock, over the rush of the shavings and the hum of the timber
      for (let t = 0; t < s; t += (1 / 95) * (0.9 + 0.2 * Z()))
        T.mode(x, t, 1500 + 2600 * Z(), 0.22 + 0.2 * Z(), 0.012, 0.0002);
      T.rauschen(x, Z, 0, s, { f: 2700, q: 0.7, a: 0.5, env: () => 1, unr: [60, 0.6], hoch: 6500 });
      T.rauschen(x, Z, 0, s, { f: 420, q: 1.6, a: 0.42, env: () => 1, unr: [28, 0.5] });
      // the end runs into the beginning
      const n = Math.round(SR * 0.08);
      for (let i = 0; i < n; i++) {
        const k = i / n;
        x[i] = x[i] * k + x[x.length - n + i] * (1 - k);
      }
    } else T.rauschen(x, Z, 0, s, { f: 3900, q: 0.9, a: 0.5, env: u => Math.sin(Math.PI * u) ** 0.4, unr: [90, 0.7] });
    let m = 1e-6;
    for (const v of x) m = Math.max(m, Math.abs(v));
    const len = art === 'saege' ? x.length - Math.round(SR * 0.08) : x.length,
      b = r.ctx.createBuffer(1, len, SR),
      d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (x[i] / m) * 0.6;
    return (PUF[art] = b);
  }
  function lauf(art) {
    const r = audio.raw && audio.raw(),
      b = r && safe(() => puffer(art), null),
      still = { vol() {}, tempo() {}, aus() {} };
    if (S) S.toene.push([art, 'lauf']);
    if (!b) return still;
    const s = r.ctx.createBufferSource(),
      f = r.ctx.createBiquadFilter(),
      g = r.ctx.createGain();
    s.buffer = b;
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 5200;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(r.sfx);
    s.start();
    return {
      vol: v => g.gain.setTargetAtTime(0.34 * v, r.ctx.currentTime, 0.025),
      tempo: v => s.playbackRate.setTargetAtTime(clamp(v, 0.35, 2), r.ctx.currentTime, 0.04),
      aus() {
        g.gain.setTargetAtTime(0, r.ctx.currentTime, 0.04);
        safe(() => s.stop(r.ctx.currentTime + 0.3));
      },
    };
  }
  const TON = {
    balken: (p, q) => GGTON.spiele('holz', p, { kg: q.kg || 12, laut: 1 }),
    klack: (p, q) => GGTON.spiele('holz', p, { kg: 1, laut: 0.55 * (q.laut || 1) }),
    band: (p, q) => GGTON.spiele('massband', p, { laut: q.laut || 1 }),
    abschnitt: p => GGTON.spiele('abschnitt', p, { laut: 1 }),
    waage: p => GGTON.spiele('waage', p, { laut: 0.9 }),
    schraube: p => GGTON.spiele('schrauber', p, { p: 0.5, laut: 0.7 }),
    nagel: (p, q) => GGTON.spiele('nagel', p, q),
    schlag: (p, q) => GGTON.spiele('schlag', p, q),
    gut: p => GGTON.spiele('stab', p, { f: [392, 523.25, 659.25], laut: 0.9 }),
    sauber: p => GGTON.spiele('stab', p, { f: [392, 523.25], laut: 0.8 }),
    stift(p, q) {
      const r = audio.raw && audio.raw(),
        b = r && safe(() => puffer('stift'), null);
      if (!b) return;
      const s = r.ctx.createBufferSource(),
        g = r.ctx.createGain();
      s.buffer = b;
      s.playbackRate.value = clamp(0.5 / (q.lang || 0.4), 0.5, 1.6);
      g.gain.value = 0.1 * (q.laut || 1);
      s.connect(g);
      g.connect(r.sfx);
      s.start();
    },
  };
  function ton(n, p, q) {
    if (S) S.toene.push([n, p]);
    safe(() => TON[n] && TON[n](p, q || {}));
  }
  // ---------------------------------------------------------------- the surroundings of the workplace ----------------------------------------------------------------
  const seite = () => stage.clientWidth / Math.max(1, stage.clientHeight);
  const U = {
    scene,
    mat: o => plain(o),
    holz: null,
    figur: () => (S ? S.F : null),
    boden: (x, y) => (window.GGSCHAU ? window.GGSCHAU.boden(x, y) : KERN.ground(x, y) || 0),
    dirty: s => markDirty(s),
    ton,
    lauf,
    seite,
  };
  // a free place for the trestles near the building: long enough for the timber, room for the worker before it; he looks towards the building
  function platzFuer(B, l, ueber) {
    const G = B.P.G,
      H = B.P.bauH,
      mx = (H[0] + H[1]) / 2,
      my = (H[2] + H[3]) / 2,
      kurz = Math.min(l, 2.1); // (a very long timber may lie over something low at its far end)
    let best = null;
    for (const az of [0, 90, 180, 270]) {
      const a = (az * Math.PI) / 180,
        ax = Math.round(Math.sin(a)), // the way the worker looks
        ay = Math.round(Math.cos(a)),
        rx = ay,
        ry = -ax; // to his right
      for (const streng of [true, false])
        for (let r = 1.2; r < 8.5; r += 0.45)
          for (let q = -6; q <= 6; q += 0.5) {
            // the place of the cut
            const x = mx + (ax ? -ax * ((ax > 0 ? mx - H[0] : H[1] - mx) + r) : q),
              y = my + (ay ? -ay * ((ay > 0 ? my - H[2] : H[3] - my) + r) : q),
              E = [
                [-kurz - 0.45, -1.0],
                [ueber + 0.5, -1.0],
                [ueber + 0.5, 0.65],
                [-kurz - 0.45, 0.65],
              ].map(([u, v]) => [x + rx * u + ax * v, y + ry * u + ay * v]),
              x0 = Math.min(...E.map(e => e[0])),
              x1 = Math.max(...E.map(e => e[0])),
              y0 = Math.min(...E.map(e => e[1])),
              y1 = Math.max(...E.map(e => e[1]));
            const w = r + Math.abs(q) * 0.55 + (streng ? 0 : 6);
            if (best && w >= best.w) continue;
            if (x0 < H[1] + 0.35 && x1 > H[0] - 0.35 && y0 < H[3] + 0.35 && y1 > H[2] - 0.35) continue;
            if (x0 < G.x0 || y0 < G.y0 || x1 > G.x0 + G.nx * Q.ZELL || y1 > G.y0 + G.ny * Q.ZELL) continue;
            let n = 0;
            Q.fuer(G, x0, x1, y0, y1, 0, k => {
              if (G.lager[k]) n += 9;
              else if (G.welt[k]) n += streng ? 9 : 0.02;
            });
            if (n > 3) continue;
            best = { w, x, y, az };
          }
    }
    if (!best) best = { x: mx, y: H[3] + 2.4, az: 180 };
    const p = B.zuOrt(best.x, best.y);
    return { x: p[0], y: p[1], z: U.boden(p[0], p[1]), az: B.azOrt(best.az) + 90 };
  }
  // The meadow is mown where one works, so that no blade stands before the eyes: round the trestles, round the building. L: corners (site metres)
  function maehe(L) {
    const G = window.GRASS;
    if (!G || !G.bare) return;
    if (!L) return void G.bare('selbst', null);
    const X = L.map(p => p[0]),
      Y = L.map(p => p[1]),
      x0 = Math.min(...X),
      x1 = Math.max(...X),
      y0 = Math.min(...Y),
      y1 = Math.max(...Y);
    G.bare('selbst', { c: [(x0 + x1) / 2, (y0 + y1) / 2], az: 0, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, P: L });
  }
  function maehePlatz(K, B, l) {
    if (K.art === 'bank')
      return maehe(
        [
          [-l - 1.8, -1.9],
          [2.2, -1.9],
          [2.2, 2.1],
          [-l - 1.8, 2.1],
        ].map(q => K.P.welt([q[0], q[1], 0]))
      );
    const H = B.P.bauH;
    maehe(
      [
        [H[0] - 1.9, H[2] - 1.9],
        [H[1] + 1.9, H[2] - 1.9],
        [H[1] + 1.9, H[3] + 1.9],
        [H[0] - 1.9, H[3] + 1.9],
      ].map(q => B.zuOrt(q[0], q[1]))
    );
  }
  // ---------------------------------------------------------------- the camera ----------------------------------------------------------------
  const _v = new THREE.Vector3(),
    _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _h = new THREE.Vector3(0, 1, 0);
  let vorher = null; // what CAMSET had before
  const V = p => _v.set(p[0], p[2], -p[1]);
  function kamera() {
    if (!S || !S.kam) return false;
    const k = S.kam;
    cam.up.set(0, 1, 0);
    cam.fov = k.fov;
    cam.near = 0.07; // (one's own arms come close; nose and lashes are not drawn: gg/gg_selbst_arme.js)
    cam.far = FAR0();
    cam.updateProjectionMatrix();
    cam.position.copy(k.p);
    cam.quaternion.copy(k.q);
    cam.updateMatrixWorld();
    return true;
  }
  const blickNach = (p, z, out) => out.setFromRotationMatrix(_m.lookAt(V(p).clone(), V(z).clone(), _h));
  function kamSetzen(q) {
    // q: { p, z, fov } in site metres
    S.kam.p.copy(V(q.p));
    blickNach(q.p, q.z, S.kam.q);
    S.kam.fov = q.fov;
  }
  // a flight from the picture of now to what ziel() says, dauer seconds
  function flug(ziel, dauer, dann) {
    S.flug = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, t: 0, dauer, ziel, dann };
    S.kam = { p: S.flug.p.clone(), q: S.flug.q.clone(), fov: cam.fov };
  }
  function flugTakt(dt) {
    const F = S.flug;
    F.t += dt;
    const k = glatt(F.t / F.dauer),
      z = F.ziel();
    S.kam.p.lerpVectors(F.p, z.p, k);
    S.kam.p.y += Math.sin(Math.PI * k) * Math.min(0.5, F.p.distanceTo(z.p) * 0.06);
    S.kam.q.slerpQuaternions(F.q, z.q, k);
    S.kam.fov = F.fov + (z.fov - F.fov) * k;
    if (F.t >= F.dauer) {
      S.flug = null;
      F.dann();
    }
  }
  const zielBank = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 };
  const bankSicht = () => {
    const q = S.K.kam;
    zielBank.p.copy(V(q.p));
    blickNach(q.p, q.z, zielBank.q);
    zielBank.fov = q.fov;
    return zielBank;
  };
  // where the camera of the film or of the game would be
  const zielAlt = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 45 };
  function alteSicht() {
    const f = CAMSET.fn;
    CAMSET.fn = vorher;
    applyCam();
    CAMSET.fn = f;
    zielAlt.p.copy(cam.position);
    zielAlt.q.copy(cam.quaternion);
    zielAlt.fov = cam.fov;
    return zielAlt;
  }
  // ---------------------------------------------------------------- what one reads ----------------------------------------------------------------
  const esc = t =>
    String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const NAMEN = {
    anzeichnen: 'Anzeichnen',
    saegen: 'Sägen',
    waage: 'Ins Wasser stellen',
    einpassen: 'Einpassen',
    bohren: 'Vorbohren',
    schrauben: 'Schrauben',
    nageln: 'Nageln',
  };
  const MAUS =
      '<svg viewBox="0 0 22 30" aria-hidden="true"><rect x="2" y="2" width="18" height="26" rx="9"/><path d="M11 2v9M2 11h18"/><path class="k" d="M3 10.500C3 5.500 6 3 10.300 3v7.500z"/></svg>',
    HAND =
      '<svg viewBox="0 0 22 30" aria-hidden="true"><path d="M7.500 17V6.800a1.900 1.900 0 0 1 3.800 0V14l6 1.300a2.400 2.400 0 0 1 1.900 2.700l-.9 6.200a3.500 3.500 0 0 1-3.500 3h-3.600a3.500 3.500 0 0 1-2.900-1.500l-4.200-6.100a1.800 1.800 0 0 1 2.800-2.300z"/></svg>';
  let E = null; // the page's elements
  function oberflaeche(host) {
    const el = document.createElement('div');
    el.id = 'ggselbst';
    el.innerHTML =
      '<div class="gsb-feld"></div>' +
      '<aside class="gsb-zettel" hidden><small></small><b></b><span></span></aside>' +
      '<ol class="gsb-wege" aria-label="Was zu tun ist"></ol>' +
      '<div class="gsb-knoepfe"><button type="button" class="gg-btn" data-g="lass" title="Diesen Handgriff macht der Trupp (N)">Überspringen</button><button type="button" class="gg-btn" data-g="ende" title="Aufhören und zurück (Esc)">Zurück</button></div>' +
      `<div class="gsb-hilfe" role="status" hidden>${GGFINGER.an() ? HAND : MAUS}<div><b></b><span></span></div><kbd></kbd></div>` +
      '<div class="gsb-warn" role="status" hidden></div>' +
      '<section class="gsb-karte" hidden></section>';
    host.appendChild(el);
    const q = s => el.querySelector(s),
      feld = q('.gsb-feld');
    E = {
      el,
      q,
      feld,
      zettel: q('.gsb-zettel'),
      wege: q('.gsb-wege'),
      hilfe: q('.gsb-hilfe'),
      warn: q('.gsb-warn'),
      karte: q('.gsb-karte'),
      alt: '',
    };
    const ZEIGT = new Set(['null', 'haken', 'strich', 'winkel', 'ansetzen', 'nageln']); // the steps in which one points at a place
    let ab = null;
    const zeig = e => {
      if (!S || !S.K) return;
      const r = feld.getBoundingClientRect();
      const p = [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
      if (e.pointerType === 'touch') {
        // V60: a finger lies on what it moves: the tool is a thumb's width above it. What one pushes, holds or saws with goes on from where it is when the finger comes down again
        if (ZEIGT.has(S.K.S.ph)) {
          p[1] += Math.min(0.3, 120 / Math.max(1, r.height));
          ab = null;
        } else {
          if (!ab || e.type === 'pointerdown') ab = [S.zeig[0] - p[0], S.zeig[1] - p[1]];
          p[0] += ab[0];
          p[1] += ab[1];
        }
      }
      S.zeig = p;
      S.K.zeiger(S.zeig[0], S.zeig[1]);
    };
    feld.addEventListener('pointermove', zeig);
    // V60: a mouse points first and clicks then; a finger that comes down already presses. So it points as long as it lies there and lets go when it is right; only what one holds
    // down – the drill, the driver, the hammer drawn back – is held down from the start, and the saw follows it without any button
    let hebt = false;
    feld.addEventListener('pointerdown', e => {
      if (e.button) return;
      zeig(e);
      safe(() => feld.setPointerCapture(e.pointerId));
      const will = e.pointerType === 'touch' && S && S.K && S.ph === 'tun' ? String(S.K.hilfe.taste || '') : null;
      hebt = will !== null && /^(Klick|Loslassen|Tippen)/.test(will);
      if (will === null || /^Halten/.test(will)) taste(true);
      e.preventDefault();
    });
    for (const n of ['pointerup', 'pointercancel'])
      feld.addEventListener(n, () => {
        if (hebt && n === 'pointerup') taste(true);
        hebt = false;
        taste(false);
      });
    for (const n of ['wheel', 'contextmenu', 'dblclick'])
      feld.addEventListener(n, e => (e.preventDefault(), e.stopPropagation()), { passive: false });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-g]');
      if (!b || !S) return;
      b.blur();
      const k = b.dataset.g;
      if (k === 'ende') ende();
      else if (k === 'lass') lass();
      else if (k === 'weiter') weiter();
      else if (k === 'reparatur') repariere();
    });
  }
  function wege() {
    if (!E) return;
    E.wege.innerHTML = S.L.map(
      (a, i) =>
        `<li class="${i < S.k ? 'da' : i === S.k ? 'jetzt' : ''}${S.stufe[i] === 3 ? ' gut' : ''}">${esc(NAMEN[a.art] || a.art)}</li>`
    ).join('');
    E.wege.hidden = S.L.length < 2;
  }
  function lesen() {
    if (E && E.liest !== (S.ph !== 'tun')) E.el.classList.toggle('lesen', (E.liest = S.ph !== 'tun'));
    if (!E || !S.K) return;
    const h = S.K.hilfe,
      zu = S.ph !== 'tun',
      t = zu ? '' : [h.kopf, h.text, h.taste, h.zahl, h.warn].join('|');
    if (t === E.alt) return;
    E.alt = t;
    E.hilfe.hidden = zu || !h.kopf;
    E.q('.gsb-hilfe b').textContent = h.kopf;
    E.q('.gsb-hilfe span').textContent = h.text;
    E.q('.gsb-hilfe kbd').textContent = h.taste;
    E.warn.hidden = zu || !h.warn;
    E.warn.textContent = h.warn || '';
    E.warn.classList.toggle('sagt', !!h.sagt);
    E.zettel.hidden = zu || !h.zahl;
    const a = S.L[S.k];
    E.q('.gsb-zettel small').textContent = 'Laut Plan';
    E.q('.gsb-zettel b').textContent = h.zahl;
    E.q('.gsb-zettel span').textContent = a ? `${a.name}${a.b ? `, ${R.de(a.h)} × ${R.de(a.b)}` : ''}` : '';
  }
  const STERNE = n =>
    '<i class="gsb-sterne" aria-hidden="true">' +
    [1, 2, 3]
      .map(k => `<svg viewBox="0 0 16 16" class="${k <= n ? 'an' : ''}"><path d="M3 8.500 6.500 12 13 4.500"/></svg>`)
      .join('') +
    '</i>';
  function karte(U2, letzte) {
    E.karte.className = 'gsb-karte s' + U2.stufe;
    E.karte.innerHTML =
      `<header>${STERNE(U2.stufe)}<h3>${esc(U2.titel)}</h3></header><p>${esc(U2.text)}${U2.lob ? ` <b>${esc(U2.lob)}</b>` : ''}</p>` +
      (U2.reparatur && U2.reparatur.satz ? `<p class="gsb-rat">${esc(U2.reparatur.satz)}</p>` : '') +
      `<p class="gsb-wissen"><b>Gut zu wissen</b>${esc(U2.wissen)}</p>` +
      `<footer>${U2.reparatur ? `<button type="button" class="gg-btn${U2.stufe ? '' : ' acc'}" data-g="reparatur">${esc(U2.reparatur.text)}</button>` : ''}` +
      `<button type="button" class="gg-btn${U2.stufe || !U2.reparatur ? ' acc' : ''}" data-g="weiter">${U2.stufe ? (letzte ? (S.G ? 'Zurück an die Arbeit' : 'Zusehen, wie es weitergeht') : 'Weiter') : 'So lassen'}<kbd>E</kbd></button></footer>`;
    E.karte.hidden = false;
  }
  // ---------------------------------------------------------------- the course of things ----------------------------------------------------------------
  const KANN = new Set(['anzeichnen', 'saegen']);
  // what of this step one can do oneself
  function aufgaben(B, i) {
    const L = safe(() => R.aufgaben(B.W, i), []);
    // a long timber: with somebody at the other end
    if (B.P && B.P.da && B.P.da.length > 1) {
      const e = safe(() => GGSBAU.balken(B, i, Q.feld(B.P, Math.min(i + 1, B.N))), null),
        n = L.findIndex(a => a.art !== 'anzeichnen' && a.art !== 'saegen');
      if (e) L.splice(n < 0 ? L.length : n, 0, { art: 'einpassen', teil: e.id, name: '', g: null });
    }
    return L.filter(a => KANN.has(a.art) || safe(() => !!GGSKERN.kann && GGSKERN.kann(a.art, B, i, a), false));
  }
  const buehne = () => (window.GGSCHAU && window.GGSCHAU.an && !(window.GGSCHAU.S.L || {}).buehne ? window.GGSCHAU.B : null); // prettier-ignore
  function starte(o = {}) {
    const B = buehne();
    if (!B || S) return false;
    if (window.GGSCHAU.S.art !== 'zuschauen') return false;
    const i = Math.min(B.i, B.N - 1),
      L = aufgaben(B, i);
    if (!L.length) {
      toast('Bei diesem Schritt geht es zu Fuß: hingehen und anpacken.', 3600);
      window.GGSCHAU.wechsle('selbst');
      return true;
    }
    B.spiel(false);
    B.zu(i); // from the beginning of the step: the parts lie on their stacks
    B.hand = true;
    los(B, i, L, { weiter: o.weiter !== false });
    return true;
  }
  // G: a grip of building along on foot (gg/gg_mitbau.js) that these hands do
  function los(B, i, L, o) {
    const w = window.GGTRUPP ? window.GGTRUPP.ich() : 0;
    S = {
      B,
      i,
      L,
      G: o.G || null,
      k: -1,
      K: null,
      F: GGHAND.figur(w),
      w,
      it: window.GGSCHAU.S.L && window.GGSCHAU.S.L.it,
      ph: 'vor',
      t: 0,
      stufe: [],
      erg: [],
      toene: [],
      zeig: [0, 0],
      kam: { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov },
      flug: null,
      weiter: !!o.weiter,
    };
    if (document.pointerLockElement) safe(() => document.exitPointerLock());
    document.body.dataset.ggselbst = '1';
    oberflaeche(window.GGSCHAU.S.host || stage);
    vorher = CAMSET.fn;
    CAMSET.fn = kamera;
    KERN.emit('selbst:start', { nr: i + 1, arten: L.map(a => a.art), zuFuss: !!o.G });
    naechste();
  }
  // Building along on foot: E at the place gives the grip into these hands – each kind of work once per step; the next ones the figure does, or a
  // game of skill (gg/gg_mitbau.js). When it is done the grip counts, when one gives up it waits.
  const ZUFUSS = {
      messen: 'anzeichnen',
      saegen: 'saegen',
      wasserwaage: 'waage',
      bohren: 'bohren',
      schrauben: 'schrauben',
      haemmern: 'nageln',
    },
    gehabt = new Set();
  function zuFuss(G) {
    const B = buehne(),
      art = ZUFUSS[G.art];
    if (!B || S || !art) return false;
    // (the switch „Geschicklichkeit“ of the building site counts here too: gg/gg_schau_leben.js)
    const GL = window.GGLEBEN;
    if (GL && GL.einstellung && safe(() => GL.einstellung('probe'), true) === false) return false;
    const nr = `${G.i}:${art}`;
    if (gehabt.has(nr)) return false;
    const st = B.W.schritte[G.i],
      p = B.vonOrt(G.an[0], G.an[1]);
    let a = R.aufgaben(B.W, G.i).find(q => q.art === art) || null;
    if (art !== 'anzeichnen' && art !== 'saegen') {
      // the grip of the plan at this very place
      let g = null,
        w = 0.6;
      for (const q of (st && st.griffe) || []) {
        if (q.art !== G.art || !Array.isArray(q.an)) continue;
        const o = B.D && B.D.orte.get(q),
          an = (o && o.an) || q.an,
          d = Math.hypot(an[0] - p[0], an[1] - p[1]) + Math.abs(an[2] + B.gz - G.an[2]) * 0.5;
        if (d < w) [g, w] = [q, d];
      }
      a = g && { art, g, teil: G.teil || g.teil || null, name: (a && a.name) || '' };
    }
    if (!a || !(KANN.has(art) || GGSKERN.kann(art, B, G.i, a))) return false;
    gehabt.add(nr);
    G.selbst = true; // (the figure is posed here: gg/gg_mitbau.js, person)
    G.aus = () => {
      if (S && S.G === G) ende({ sofort: true, ab: true });
    };
    los(B, G.i, [a], { G });
    return true;
  }
  KERN.on('schau:start', d => {
    gehabt.clear();
    if (window.GGMIT && window.GGMIT.handwerk) for (const k in ZUFUSS) window.GGMIT.handwerk(k, zuFuss);
  });
  // the next piece of work: at the trestles both marking and sawing happen at the same timber
  function naechste() {
    S.k++;
    const a = S.L[S.k];
    if (!a) return heim();
    S.t = 0;
    E.karte.hidden = true;
    wege();
    const bank = a.art === 'anzeichnen' || a.art === 'saegen';
    if (bank && S.K && S.K.art === 'bank' && S.K.teil === a.teil) {
      S.K.beginne(a.art);
      S.ph = 'tun';
      return;
    }
    // the picture of the wood is painted while the camera is on its way: a little per frame
    if (S.K) S.K.ende();
    S.K = null;
    S.ph = 'vor';
    S.seed = 3 + (((a.teil || '').length * 7 + S.i * 13 + S.k) % 40);
    if (bank) {
      const seed = S.seed;
      S.holz = GGSBILD.holz({ b: a.b / 100, h: a.h / 100, seed });
      S.bau = () => {
        U.holz = safe(() => GB3D.mat('holz', {}), null);
        const l = clamp(a.l / 100, 0.18, 4.6),
          K = GGSKERN.bank(U, { ort: platzFuer(S.B, l, 0.3), b: a.b / 100, h: a.h / 100, l, seed, name: a.name });
        K.teil = a.teil;
        return K;
      };
    } else {
      S.holz = null;
      S.bau = () => GGSKERN.stelle(U, S.B, a, { w: S.w, i: S.i, zuFuss: !!S.G });
    }
  }
  function bereit() {
    const a = S.L[S.k];
    safe(() => GGSARME.bereite(S.F));
    S.K = S.bau();
    safe(() => maehePlatz(S.K, S.B, clamp((a.l || 0) / 100, 0.18, 4.6)));
    S.K.beginne(a.art);
    S.K.zeiger(S.zeig[0], S.zeig[1]);
    S.ph = 'flug';
    flug(bankSicht, clamp(0.5 + cam.position.distanceTo(bankSicht().p) * 0.09, 0.9, 1.9), () => (S.ph = 'tun'));
  }
  function geschafft(f) {
    const a = S.L[S.k],
      nr = wieOft(f.art),
      U2 = R.urteil(f.art, f.e, nr);
    S.urteil = U2;
    S.ph = 'karte';
    S.t = 0;
    S.stufe[S.k] = U2.stufe;
    S.erg[S.k] = f.e;
    U2.lob = U2.stufe >= 2 ? merke(S.it, a.teil, f.art, f.e) : (merke(S.it, a.teil, f.art, f.e), '');
    if (f.art === 'saegen') trage(S.B, a.teil, { ab: f.e.gesamt, w: f.e.winkel, lot: f.e.lot });
    ton(U2.stufe >= 3 ? 'gut' : U2.stufe === 2 ? 'sauber' : 'klack', S.K.kam.z, {});
    karte(U2, S.k === S.L.length - 1);
    KERN.emit('selbst:fertig', { art: f.art, stufe: U2.stufe, e: f.e, teil: a.teil });
    if (U2.stufe === 3 && S.B.P.da.length > 1)
      KERN.emit('leben:zeichen', { wer: S.B.P.da.find(w => w !== S.w), art: 'daumen' });
  }
  function weiter() {
    if (!S || S.ph !== 'karte') return;
    S.K.taste(false);
    naechste();
  }
  function repariere() {
    if (!S || S.ph !== 'karte' || !S.urteil.reparatur) return;
    const id = S.urteil.reparatur.id,
      a = S.L[S.k];
    E.karte.hidden = true;
    S.ph = 'tun';
    if (a.art === 'saegen') {
      if (id === 'nach') S.K.nach();
      else {
        // new wood: from the marking on
        const v = S.L.findIndex(q => q.art === 'anzeichnen' && q.teil === a.teil);
        S.K.ende();
        S.K = null;
        S.k = v < 0 ? S.k - 1 : v - 1;
        naechste();
      }
    } else S.K.beginne(a.art, id);
    wege();
  }
  // left to the others
  function lass() {
    if (!S || S.ph === 'heim' || S.ph === 'flug') return;
    if (S.ph === 'karte') return weiter();
    if (S.G) S.G.lass = true;
    naechste();
  }
  function heim() {
    S.ph = 'heim';
    E.karte.hidden = true;
    E.alt = '-';
    E.hilfe.hidden = E.warn.hidden = E.zettel.hidden = true;
    const K = S.K;
    if (K) K.still();
    if (S.F) S.F.g.visible = false;
    flug(alteSicht, 1.1, () => {
      if (K) K.ende();
      schluss();
    });
  }
  function ende(o = {}) {
    if (!S) return false;
    if (o.sofort || !S.K) {
      if (S.K) S.K.ende();
      schluss(o);
      return true;
    }
    if (S.ph !== 'heim') heim();
    return true;
  }
  function schluss(o = {}) {
    const { B, i, erg, F, G, L } = S,
      an = buehne() === B;
    CAMSET.fn = vorher;
    vorher = null;
    if (F) {
      safe(() => GGSARME.zeige(F, false));
      F.traegt(null);
      F.g.visible = false;
    }
    const w = S.weiter && !o.sofort;
    S = null;
    if (E) E.el.remove();
    E = null;
    delete document.body.dataset.ggselbst;
    safe(() => maehe(null));
    if (G) {
      // on foot: the grip counts when something came of it, or when one leaves it to the figure
      if (!o.ab && an) safe(() => (erg.some(Boolean) || G.lass ? G.fertig() : G.ab()));
    } else if (an) {
      B.hand = null;
      B.zu(i);
      safe(() => abDa(B, L, erg));
      if (w) B.spiel(true);
    }
    markDirty(true);
    KERN.emit('selbst:ende', { n: erg.filter(Boolean).length });
  }
  // the film goes on after the last grip that was done here, not from the beginning of the step
  const IM_FILM = {
    anzeichnen: 'messen',
    saegen: 'saegen',
    waage: 'wasserwaage',
    bohren: 'bohren',
    schrauben: 'schrauben',
    nageln: 'haemmern',
  };
  function abDa(B, L, erg) {
    const D = B.D;
    let t = 0;
    L.forEach((a, k) => {
      if (!erg[k]) return;
      let best = null;
      for (const g of D.griffe) {
        if (g.neben || g.art !== IM_FILM[a.art]) continue;
        const w = a.g ? Math.hypot(g.an[0] - a.g.an[0], g.an[1] - a.g.an[1], g.an[2] - a.g.an[2]) : g.a * 0.001;
        if (!best || w < best.w - 1e-6) best = { g, w };
      }
      if (best) t = Math.max(t, best.g.b);
    });
    if (!t) return;
    let tf = 0;
    while (tf < D.dauer - 0.2 && GGSCHBUCH.natur(D, tf) < t) tf += 0.1;
    B.tf = tf;
    B.tn = GGSCHBUCH.natur(D, tf);
  }
  // ---------------------------------------------------------------- what came out stays on the building ----------------------------------------------------------------
  // The part's far end is cut as one cut it: a little longer or shorter, a little out of square. bp: its points in the building's frame (three).
  function trage(B, id, e) {
    const T = B && B.Z && B.Z.TE.get(id),
      m = B && B.P.M.get(id);
    if (!T || !m) return false;
    const a = m.a[0],
      q = m.a[1],
      r = m.a[2],
      hl = m.l[0] / 2,
      tw = Math.tan(((e.w || 0) * Math.PI) / 180),
      tl = Math.tan(((e.lot || 0) * Math.PI) / 180);
    let n = 0;
    for (const t of T.stuecke) {
      if (!t.roh) t.roh = t.bp.slice();
      for (let i = 0; i < t.n * 3; i += 3) {
        const x = t.roh[i] - m.c[0],
          y = -t.roh[i + 2] - m.c[1],
          z = t.roh[i + 1] - m.c[2],
          u = x * a[0] + y * a[1] + z * a[2];
        t.bp[i] = t.roh[i];
        t.bp[i + 1] = t.roh[i + 1];
        t.bp[i + 2] = t.roh[i + 2];
        if (u < hl - 0.004) continue;
        const d = clamp(
          (e.ab || 0) / 1000 + (x * q[0] + y * q[1] + z * q[2]) * tw + (x * r[0] + y * r[1] + z * r[2]) * tl,
          -0.03,
          0.03
        );
        t.bp[i] += a[0] * d;
        t.bp[i + 1] += a[2] * d;
        t.bp[i + 2] -= a[1] * d;
        n++;
      }
    }
    // written anew where it is now
    const z = T.z.slice();
    T.z[0] = NaN;
    if (z[0] === z[0]) {
      B.Z.setze(id, [z[0], z[1], z[2]], [z[3], z[4], z[5], z[6]], z[7], !!z[8]);
      B.Z.schicke();
    }
    return n > 0;
  }
  // what was cut earlier at this building
  function trageAlles(B, it) {
    const q = lies().bau[name(it)];
    if (q) for (const id in q) if (q[id].ab !== undefined) safe(() => trage(B, id, q[id]));
  }
  // ---------------------------------------------------------------- per frame ----------------------------------------------------------------
  const RUHT = { x: 0, y: 0, z: 0, az: 0, tut: 'steh', g: null, hand: false, ding: null, blick: null, t: 0, rolle: 0 };
  // the others stand by and look
  function andere(dt) {
    const B = S.B,
      z = S.K ? B.vonOrt(S.K.P.ort.x, S.K.P.ort.y) : null;
    for (const w of B.P.da) {
      if (w === S.w || (S.K && S.K.helfer === w && S.ph !== 'vor' && S.ph !== 'heim')) continue; // (who holds the beam's other end)
      const o = B.S.leute[w];
      Object.assign(RUHT, { x: o.x, y: o.y, z: o.z, az: o.az });
      if (z) RUHT.az = Q.azVon(z[0] - o.x, z[1] - o.y);
      RUHT.blick = z ? [z[0], z[1], 0.9] : null;
      B.zeigePerson(w, RUHT, dt, 1);
    }
  }
  function takt(dt) {
    if (!S) return;
    const B = buehne();
    if (B !== S.B) return void ende({ sofort: true });
    dt = Math.min(dt, 0.1);
    S.t += dt;
    if (S.ph === 'vor') {
      // paint the wood in slices, then the place can be built; meanwhile the figure loads
      const da = !S.holz || GGSBILD.bild(S.holz, 14);
      if (da && (!S.F || S.F.da() || S.F.fehler || S.t > 8)) bereit();
    } else if (S.K && S.ph !== 'heim') {
      S.K.wartet = S.ph === 'flug';
      S.K.takt(dt);
      if (S.ph === 'tun') {
        kamSetzen(S.K.kam);
        if (S.K.fertig) geschafft(S.K.fertig);
      } else if (S.ph === 'karte') kamSetzen(S.K.kam);
    }
    if (S && S.flug) flugTakt(dt);
    if (!S) return;
    // of oneself one sees the arms as soon as the eyes have nearly arrived; from further off the whole person
    if (S.ph === 'tun' || S.ph === 'karte') safe(() => GGSARME.zeige(S.F, true, S.kam.p));
    else if (S.ph === 'flug') safe(() => GGSARME.zeige(S.F, S.kam.p.distanceTo(bankSicht().p) < 0.9, S.kam.p));
    if (!S.G) andere(dt); // (on foot the others go on with their work)
    lesen();
    MOTION.lastMove = performance.now();
    markDirty();
  }
  KERN.tick(dt => safe(() => takt(dt)), 'gg/gg_selbst', { late: true });
  // ---------------------------------------------------------------- keys, the button in the bar ----------------------------------------------------------------
  function taste(unten) {
    if (!S) return;
    if (S.ph === 'karte') {
      if (unten && S.t > 0.35) weiter();
      return;
    }
    if (S.K && S.ph === 'tun') S.K.taste(unten);
  }
  const TUT = new Set(['e', 'enter', ' ']);
  window.addEventListener('keyup', e => S && TUT.has(String(e.key).toLowerCase()) && taste(false), true);
  // (in front of the queue: gg_schau.js holds some of these keys for itself while one watches)
  const reihe = (window.GGQ = window.GGQ || []);
  reihe[Array.isArray(reihe) ? 'unshift' : 'push'](GG => {
    for (const k of TUT)
      GG.taste(k, e => {
        if (!S) return false;
        if (!(e && e.repeat)) taste(true);
        return true;
      });
    GG.taste('escape', e => !!S && (e.repeat || ende(), true));
    GG.taste('n', e => !!S && (e.repeat || lass(), true));
    for (const k of 'w a s d q v c x z i m f r b g tab shift arrowup arrowdown arrowleft arrowright delete backspace 1 2 3 4 5 6 7 8 9'.split(
      ' '
    ))
      GG.taste(k, () => !!S);
    // while one watches: M takes the step over
    GG.taste('m', () => !S && !!buehne() && window.GGSCHAU.S.art === 'zuschauen' && !(window.GGSCHAU.S.L || {}).kette && starte()); // prettier-ignore
  });
  // „Selbst machen“ in the bar of the film; what was cut before is put on
  KERN.on('schau:start', d => {
    const G = window.GGSCHAU;
    if (!G || !G.B) return;
    trageAlles(G.B, G.S.L && G.S.L.it);
    if ((d && d.art !== 'zuschauen') || (G.S.L && G.S.L.kette)) return; // (v45-aufbau: one of many films – one watches)
    const L = document.querySelector('#ggschau .gg-schau-tasten'),
      vor = L && (L.querySelector('[data-s="selbst"]') || L.querySelector('[data-s="ende"]'));
    if (!L || L.querySelector('.gsb-los')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gg-btn acc gsb-los';
    b.title = 'Diesen Schritt mit den eigenen Händen machen (M)';
    b.textContent = 'Selbst machen';
    // what there is to do in this step, asked only when the mouse comes near
    b.addEventListener('pointerenter', () => {
      const B = buehne(),
        N = B ? [...new Set(aufgaben(B, Math.min(B.i, B.N - 1)).map(a => NAMEN[a.art]))] : [];
      b.title = N.length ? `Selbst machen (M): ${N.join(', ')}` : 'Diesen Schritt macht man zu Fuß mit';
    });
    b.addEventListener('click', e => {
      e.stopPropagation();
      b.blur();
      starte();
    });
    L.insertBefore(b, vor);
    const mit = L.querySelector('[data-s="selbst"]');
    if (mit) {
      mit.classList.remove('acc');
      mit.innerHTML = 'Zu Fuß<span>&nbsp;mitbauen</span>'; // (V53: the second word only where there is room)
      mit.setAttribute('aria-label', 'Zu Fuß mitbauen');
    }
  });
  KERN.on('schau:ende', () => S && ende({ sofort: true }));
  return {
    starte,
    ende,
    lass,
    weiter,
    repariere,
    aufgaben,
    trage,
    platzFuer,
    lies,
    U,
    _q,
    get an() {
      return !!S;
    },
    get S() {
      return S;
    },
  };
})();
window.GGSELBST = GGSELBST;
