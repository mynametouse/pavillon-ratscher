// ===================== natur-erleben 3: „Rundgang“ – the finished garden shows itself (GGRUNDGANG) =====================
// Falko, 23.12.2026: „… für ein absolut großartiges Erlebnis … der aber insgesamt immer noch stimmig, harmonisch und funktional ist.“ One click under a finished
// garden or in the window „Werkzeuge“: the picture dissolves into the gate, one walks in on a clear morning, and in a good minute a whole day passes – what
// blooms, the piece that carries the garden, the whole from above, the low sun, the lights coming on, the night over it. Then one may stay where it was
// finest, or go back to planning exactly where one was. It works for every draft and, without one, for the garden of today.
//   which places, from where, how the camera goes, at which hour: gg/gg_rundgang_rein.js (GGRUNDREIN); how one picture dissolves into the next: render/blende.js
//   staying: gg/gg_verweilen.js; the quiet guitar: gg/gg_musik.js; what stands in the garden: the same sources as the guests' (gg/gg_gaeste.js)
// And once one stands at its finest place in the last picture: „Ein Jahr ansehen“ – the same place from April to the snow in half a minute.
// „Als Film sichern“ writes either of them into a file: gg/gg_film.js.
//   GGRUNDGANG.an  .start()  .jahr()  .ende(bleiben)  .weiter(±1)  .pause(v)  .lies()  .stand()
//   .start({ werk })   natur-film (V48): the same through one's own workshop (gg/gg_rundgang_werk.js); werk: GGWB.S.E
// The hour is only lent: clock, weather, view, figure, music are as before when it is over. Nothing runs before it starts.
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { COL } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { SAVE } from '../core/save.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from '../garden/stream_geo.js';
import { BAUMLICHT } from '../garden/baum_licht.js'; // V48
import { sunDir } from '../garden/env.js';
import { MLEVELS, MOTION, setMotionUser } from '../render/render.js';
import { setMode } from '../render/modes.js';
import { BLENDE } from '../render/blende.js';
import { CAMSET, FAR0, GGCAM } from '../game/camera.js';
import { CAM3, go, opt } from '../game/player.js';
import { floorAt, P, phOk, toWorld } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { HELD, PLAY } from '../game/play.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGSONNE } from './gg_sonne.js';
import { GGVTASTEN } from './gg_verweilen_tasten.js';
import { GGVERWEILEN } from './gg_verweilen.js';
import { audio } from '../audio/audio.js'; // natur-film
import { GGMUSIK } from './gg_musik.js';
import { GGRUNDREIN } from './gg_rundgang_rein.js';
export const GGRUNDGANG = (() => {
  const RN = GGRUNDREIN;
  const S = {
    an: false,
    film: [],
    i: -1,
    t: 0,
    halt: false, // the new picture is still being made under the old one
    pause: false,
    schluss: false, // the last picture stands, one is asked
    vor: null, // what was before
    lichtT: 0,
    sitzt: 0, // s left to have sat down after „Hier bleiben“, the tools wait so long
    n: 0,
  };
  // natur-film (V48): does somebody speak while one walks? (gg/gg_film_ton.js)
  const KEY = 'pav-gg-rundgang-v1';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Rundgang: mit Stimme', kind: 'json', def: null, check: v => !!v && typeof v === 'object' });
  let STIMME = true;
  try {
    STIMME = (SAVE.get(KEY) || {}).stimme !== false;
  } catch (e) {
    /* a closed store: with the voice */
  }
  const safe = (fn, d) => {
    try {
      return fn();
    } catch (e) {
      return d;
    }
  };
  const boden = (x, y) => safe(() => KERN.ground(x, y), 0) || 0;
  const schwer = P0 => P0.reduce((s, p) => [s[0] + p[0] / P0.length, s[1] + p[1] / P0.length], [0, 0]);
  // ---------------------------------------------------------------- the garden as it is ----------------------------------------------------------------
  function lies() {
    const T = GPLAN.site(),
      W = {
        rand: T.boundary,
        koerper: [],
        kronen: [],
        staemme: [],
        dinge: [],
        pflanzen: [],
        gruen: [],
        boden,
        nass: (x, y) => safe(() => STREAM.inDitch(x, y, 0.35) && !STREAM.onBridge(x, y), false),
        steht: safe(() => GGANSICHT.steht(), null),
      };
    // what stands up thin and tall: posts, poles, lamps – never across the picture
    W.pfosten = [];
    const M = schwer(T.boundary);
    for (const c of COL) {
      if (!(c[5] - c[4] > 1.3) || c[1] - c[0] > 0.45 || c[3] - c[2] > 0.45 || !phOk(c)) continue;
      const q = toWorld(c, (c[0] + c[1]) / 2, (c[2] + c[3]) / 2);
      if (Math.abs(q[0] - M[0]) < 45 && Math.abs(q[1] - M[1]) < 45) W.pfosten.push(q);
    }
    // where today's houses have their doors: that side is their face
    const tueren = (safe(() => window.GGIDEEN.site0().doors, []) || []).map(d => LAGE.nach(d.ax, d.ay));
    // the houses of today, each once
    const H = new Map();
    for (const b of T.buildings) {
      if (b.key === 'pavillon' && (window.PHASE | 0) < 1) continue;
      const c = schwer(b.foot),
        g = boden(c[0], c[1]),
        id = 'h:' + b.key,
        r = Math.max(...b.foot.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])));
      W.koerper.push({ poly: b.foot, z0: g - 1, z1: g + b.h, id });
      if (!H.has(id) || H.get(id).r < r) {
        const t = tueren
          .map(q => [Math.hypot(q[0] - c[0], q[1] - c[1]), q])
          .sort((p, q) => p[0] - q[0])
          .find(q => q[0] < r + 2.2);
        H.set(id, {
          id,
          x: c[0],
          y: c[1],
          r,
          h: b.h,
          // (the caravan under its roof has light in its windows in the evening)
          art: b.key === 'carport' ? 'stube' : 'haus',
          name: b.name || '',
          front: t ? RN.kompass(c, t[1]) : null,
          heute: true,
        });
      }
    }
    W.dinge.push(...H.values());
    for (const t of T.trees) {
      W.kronen.push({ x: t[0], y: t[1], z: boden(t[0], t[1]) + t[3] * 0.65, rh: t[2], rv: t[3] * 0.32 });
      W.staemme.push([t[0], t[1], Math.min(0.5, Math.max(0.18, t[2] * 0.085))]); // (an old tree has a trunk one does not want beside the lens)
    }
    // the small things of today: the benches, the table, the old fireplace
    for (const d of safe(() => window.GBBEST.dinge(), []) || []) {
      if (!d || d.weg || d.fehlt || !d.r || /^(weg|zaun|jung)$/.test(d.art)) continue;
      const n = d.name + ' ' + d.key;
      W.dinge.push({
        id: d.key,
        x: d.r.c[0],
        y: d.r.c[1],
        r: Math.max(0.4, Math.max(d.r.hx, d.r.hy)),
        h: 0.9,
        art: /bank/i.test(n) ? 'sitz' : /tisch mit/i.test(n) ? 'tisch' : /beet/i.test(n) ? 'beet' : 'alt',
        name: d.name,
        front: null,
        heute: true,
      });
    }
    // the draft
    const wege = [];
    for (const it of GBAU.state.items) {
      const B = safe(() => GBAU.built(it), null);
      if (!B) continue;
      const Y = GBKAT.typ(it.typ) || {},
        M = (it.o && it.o.moebel && it.o.moebel[0]) || null,
        dd = M && GGDATEN.byId.get(M.d),
        f = it.o && it.o.f && Array.isArray(it.o.f.p) ? it.o.f : null,
        art = RN.art({
          typ: it.typ,
          gruppe: Y.gruppe,
          zu: !!B.facts.geschlossen,
          d: M && M.d,
          nutzen: ((dd && dd.nutzen) || []).map(q => q.art),
        }),
        h = Math.max(0.3, B.facts.first || (dd && dd.mass && dd.mass[1]) || 1),
        g = boden(it.x, it.y);
      if (art === 'weg') {
        const L = f ? safe(() => GBFORM.welt(it, GBFORM.kurve(f.p, false, 0.5)), null) : null;
        if (L && L.length > 1) wege.push({ L, b: f.b || 1 });
        continue;
      }
      if (!art) continue;
      const U = f ? safe(() => GBFORM.welt(it, GBFORM.umriss(f)), null) : null,
        ecken = U || GBREGELN.corners(it, GBREGELN.wallRect(B)),
        c = U ? GBFORM.mitte(U) : [it.x, it.y];
      if (art === 'haus' || (art === 'blick' && h > 1.3))
        W.koerper.push({ poly: ecken, z0: g - 1, z1: g + h, id: it.id });
      if (art === 'blick') continue;
      if (art === 'beet' || art === 'wiese')
        W.gruen.push({ poly: ecken, z0: g - 1, z1: g + (art === 'beet' ? 0.95 : 0.5), id: it.id });
      W.dinge.push({
        id: it.id,
        x: c[0],
        y: c[1],
        r: Math.max(0.3, Math.max(...ecken.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) * 0.8),
        h,
        art,
        name: (dd && dd.name) || (B.facts && B.facts.name) || Y.name || '',
        front: f ? null : GBREGELN.frontDeg(it),
      });
    }
    if (GPLAN.ready)
      for (const e of GPLAN.entries()) {
        if (!e.vis || e.age === null) continue;
        const s = GPLAN.M.sizeAt(e.p, e.age, e.seed);
        W.pflanzen.push({
          x: e.x,
          y: e.y,
          h: s.h,
          w: s.w,
          bunt: /stauden|kraut|zwiebel|blume/i.test(String(e.p.schicht || '')),
        });
        if (s.h > 2.2) {
          W.kronen.push({ x: e.x, y: e.y, z: boden(e.x, e.y) + s.h * 0.65, rh: s.w / 2, rv: s.h * 0.32 });
          W.staemme.push([e.x, e.y, 0.12]);
        } else if (s.h > 0.9)
          W.kronen.push({ x: e.x, y: e.y, z: boden(e.x, e.y) + s.h * 0.5, rh: s.w / 2, rv: s.h * 0.48 });
      }
    // the way in: from the track through the gate (its rusty leaves stand open: garden/garten_heute.js) and over the bridge, then the widest planned way that
    // begins there – without one the way one goes today
    const e = STREAM.bridgeGardenEnd,
      vor = STREAM.wpt(STREAM.TB, STREAM.cOff(STREAM.TB) - STREAM.WT - 1.7);
    W.tor = [e[0], e[1]];
    let best = null;
    for (const w of wege)
      for (const L of [w.L, w.L.slice().reverse()]) {
        const d = Math.hypot(L[0][0] - e[0], L[0][1] - e[1]),
          l = RN.linie(L).lang,
          s = w.b * 10 + Math.min(l, 40) - d;
        if (d < 6 && l > 6 && (!best || s > best.s)) best = { L, s };
      }
    const weg = best ? best.L : (T.paths && T.paths[0]) || null;
    W.weg = [[vor[0], vor[1]], [e[0], e[1]], ...(weg || [])];
    return W;
  }
  // where the sun stands at some hours of today (compass directions in the garden's frame)
  function sonnen(H) {
    const nord = safe(() => {
      const st = DN.state;
      const a = (Math.atan2(sunDir.x, -sunDir.z) * 180) / Math.PI;
      return st && Number.isFinite(st.sunAz) ? a - st.sunAz : 0;
    }, 0);
    const n0 = Math.floor(CLOCK.t / 1440) * 1440,
      az = m => safe(() => (DN.sky(DN.jdOf(n0 + m)).sunAz + nord + 720) % 360, null);
    return { morgen: az(H.blume), mittag: az(H.platz), nachmittag: az(H.oben), abend: az(H.gold) };
  }
  // ---------------------------------------------------------------- what stands over the picture ----------------------------------------------------------------
  const el = {};
  const IC = {
    pause: '<path d="M7 4.5v11M13 4.5v11"/>',
    los: '<path d="M7 4.5l8 5.5-8 5.5z"/>',
    vor: '<path d="M8 4.5l6 5.5-6 5.5"/>',
    aus: '<path d="M5 5l10 10M15 5L5 15"/>',
    stimme:
      '<path d="M3.500 4.500h13v8.500h-7l-3.500 3v-3h-2.500z"/><path d="M7 8.800h.1M10 8.800h.1M13 8.800h.1" stroke-width="2.200"/>',
    still: '<path d="M3.500 4.500h13v8.500h-7l-3.500 3v-3h-2.500z" opacity=".55"/><path d="M4 17.500 16.500 3"/>',
    datei: '<path d="M10 3v9.500M6.200 9 10 12.700 13.800 9M4 16.500h12"/>',
  };
  const ic = k =>
    `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
  function bauen() {
    if (el.wand) return;
    const wand = document.createElement('div');
    wand.id = 'ggrund';
    wand.hidden = true;
    wand.innerHTML =
      '<div class="gr-ort" role="status" aria-live="polite"><b></b><span></span></div>' +
      '<div class="gr-leiste" role="toolbar" aria-label="Rundgang"><div class="gr-weg" aria-hidden="true"></div>' +
      `<button type="button" data-gr="pause" aria-label="Anhalten" title="Anhalten (Leertaste)">${ic('pause')}</button>` +
      `<button type="button" data-gr="vor" aria-label="Weiter" title="Zum nächsten Bild (→)">${ic('vor')}</button>` +
      `<button type="button" data-gr="stimme"></button>` +
      `<button type="button" data-gr="sichern" aria-label="Als Film sichern" title="Als Film sichern: eine Datei zum Verschicken">${ic('datei')}</button>` +
      `<button type="button" data-gr="aus" aria-label="Beenden" title="Rundgang beenden (Esc)">${ic('aus')}</button></div>` +
      '<div class="gr-schluss" role="dialog" aria-label="Ende des Rundgangs" hidden><h2></h2><p></p><div>' +
      '<button type="button" class="gr-haupt" data-gr="bleiben">Hier bleiben</button>' +
      '<button type="button" data-gr="jahr" title="Derselbe Platz von April bis in den Schnee">Ein Jahr ansehen</button>' +
      '<button type="button" data-gr="noch">Noch einmal</button>' +
      '<button type="button" data-gr="zurueck">Zurück</button></div>' +
      '<p class="gr-sichern" title="Eine MP4-Datei zum Verschicken. Sie entsteht in deinem Browser und kostet nichts."><span>Als Film sichern</span>' +
      '<button type="button" data-gr="film:stimme">mit Stimme</button><button type="button" data-gr="film:musik">nur Musik</button><button type="button" data-gr="film:stumm">ohne Ton</button></p></div>' +
      '<div class="gr-film" role="status" hidden><span></span><i aria-hidden="true"><u></u></i><button type="button" data-gr="filmaus">Abbrechen</button></div>';
    $('p-3d').appendChild(wand);
    Object.assign(el, {
      wand,
      ort: wand.querySelector('.gr-ort'),
      leiste: wand.querySelector('.gr-leiste'),
      weg: wand.querySelector('.gr-weg'),
      schluss: wand.querySelector('.gr-schluss'),
      film: wand.querySelector('.gr-film'),
      pause: wand.querySelector('[data-gr="pause"]'),
      stimme: wand.querySelector('[data-gr="stimme"]'),
    });
    stimmeZeig();
    wand.addEventListener('click', e => {
      const b = e.target.closest('[data-gr]');
      if (b) tu(b.dataset.gr);
      else wach();
      e.stopPropagation();
    });
    wand.addEventListener('pointermove', wach, { passive: true });
    for (const k of ['pointerdown', 'wheel', 'dblclick', 'contextmenu'])
      wand.addEventListener(k, e => {
        e.stopPropagation();
        if (k !== 'pointerdown') e.preventDefault();
      });
  }
  let wachT = 0;
  function wach() {
    wachT = 2.6;
    if (el.wand) el.wand.classList.add('wach');
  }
  function tu(k) {
    if (k === 'pause') pause();
    else if (k === 'vor') weiter(1);
    else if (k === 'noch') vonVorn();
    else if (k === 'jahr') jahr();
    else if (k === 'stimme') stimme(!STIMME);
    else if (k === 'sichern') schluss('', true);
    else if (k.startsWith('film:'))
      safe(() =>
        window.GGFILM.start(k.slice(5)).then(ok => {
          if (!ok && S.schluss && !S.filmt)
            el.schluss.querySelector('p').textContent = 'Dieser Browser kann leider keinen Film schreiben.';
        })
      );
    else if (k === 'filmaus') safe(() => window.GGFILM.halt());
    else if (k === 'bleiben') ende(true);
    else ende(false);
  }
  // what is said depends on what is shown: the draft's name, and whether something is planned at all
  const woran = () => ({ name: name(), viel: S.film.some(q => q.art === 'heute'), werk: !!S.werk });
  const redet = () => !!(STIMME && opt.sound && !S.filmt && window.GGFILMTON);
  function schweig() {
    if (window.GGFILMTON) safe(() => window.GGFILMTON.ruhe());
    safe(() => audio.platz(1));
  }
  function stimmeZeig() {
    el.stimme.innerHTML = ic(STIMME ? 'stimme' : 'still');
    el.stimme.title = STIMME ? 'Ohne Stimme weitergehen' : 'Mit Stimme';
    el.stimme.setAttribute('aria-label', 'Stimme');
    el.stimme.setAttribute('aria-pressed', String(STIMME));
  }
  function stimme(v) {
    STIMME = !!v;
    safe(() => SAVE.set(KEY, { v: 1, stimme: STIMME }));
    stimmeZeig();
    if (!STIMME) schweig();
    wach();
  }
  const hm = m => {
    const n = ((Math.round(m) % 1440) + 1440) % 1440;
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  };
  function zeigeOrt(q) {
    const [a, b] = [el.ort.querySelector('b'), el.ort.querySelector('span')];
    a.textContent = q.name;
    b.textContent = q.tag || q.vorher || q.steht || q.ohneUhr ? '' : hm(q.min) + ' Uhr';
    el.ort.classList.toggle('da', !!q.name);
    el.weg.innerHTML = S.film
      .map((_, i) => `<i class="${i < S.i ? 'war' : i === S.i ? 'ist' : ''}"><u></u></i>`)
      .join('');
  }
  // ---------------------------------------------------------------- the light of the hour ----------------------------------------------------------------
  function stelle(min, tag) {
    const n = Math.floor(CLOCK.t / 1440);
    if (tag) DN.e0 = GGSONNE.nachher(tag[0], tag[1]) - n;
    CLOCK.t = n * 1440 + min;
    safe(() => CLOCK.ui());
    safe(() => DN.update(true));
    markDirty(true);
  }
  // ---------------------------------------------------------------- the camera ----------------------------------------------------------------
  const _z = new THREE.Vector3();
  function bild() {
    const q = S.film[Math.max(0, S.i)];
    return q ? q.kam(S.u === undefined ? 0 : S.u) : null;
  }
  function kamera() {
    if (!S.an) return false;
    const c = bild();
    if (!c) return false;
    cam.near = c.p[2] - boden(c.p[0], c.p[1]) > 5 ? 0.4 : 0.07;
    cam.far = FAR0();
    cam.up.set(0, 1, 0);
    cam.position.set(c.p[0], c.p[2], -c.p[1]);
    cam.lookAt(_z.set(c.b[0], c.b[2], -c.b[1]));
    if (Math.abs(cam.fov - c.fov) > 1e-3) cam.fov = c.fov;
    cam.updateProjectionMatrix();
    durch(c);
    return true;
  }
  // V48: no twig right before the lens: on foot the leaves on the way from the eye to what the picture is about are left out (in the forest garden a hazel filled half of
  // the evening's picture). From above nothing hangs in the way; a place in the workshop sees to it itself (gg/gg_fertigung_block.js)
  function durch(c) {
    const q = S.film[Math.max(0, S.i)],
      B = BAUMLICHT.BLICK.value;
    if (q.art === 'werk' || q.art === 'fraese') return;
    if (c.p[2] - boden(c.p[0], c.p[1]) > 3.4) return void (B.w = 0);
    // (at least five metres ahead: the bed at one's feet keeps its frame of leaves)
    const d = Math.hypot(c.b[0] - c.p[0], c.b[1] - c.p[1], c.b[2] - c.p[2]) || 1,
      k = Math.max(1, 5 / d);
    Object.assign(B, {
      x: c.p[0] + (c.b[0] - c.p[0]) * k,
      y: c.p[2] + (c.b[2] - c.p[2]) * k,
      z: -(c.p[1] + (c.b[1] - c.p[1]) * k),
      w: 2.2,
    });
  }
  // the figure goes along unseen: what is only worked out near a walker (blades, drops, small animals, sounds) is worked out here
  function figur() {
    const c = bild();
    if (!c) return;
    const hoch = c.p[2] - boden(c.p[0], c.p[1]) > 3.4;
    // (from above it waits in the middle of what one sees, never inside a house: there the ear and the eye would be indoors)
    const q = S.film[Math.max(0, S.i)];
    if (hoch) q.ort = q.ort || safe(() => GGANSICHT.platz(c.b[0], c.b[1]), null) || { x: c.b[0], y: c.b[1] };
    [P.x, P.y] = hoch ? [q.ort.x, q.ort.y] : [c.p[0], c.p[1]];
    CAMSET.schatten = hoch ? [c.b[0], c.b[1], 32] : null;
    P.feet = safe(() => floorAt(P.x, P.y, boden(P.x, P.y) + 0.4), boden(P.x, P.y));
    P.vz = 0;
    P.air = false;
    P.speed = 0;
    P.yaw = P.body = RN.kompass(c.p, c.b);
    P.pitch = (Math.atan2(c.b[2] - c.p[2], Math.hypot(c.b[0] - c.p[0], c.b[1] - c.p[1])) * 180) / Math.PI;
  }
  // ---------------------------------------------------------------- how finely it is drawn ----------------------------------------------------------------
  // While the view moves the page draws as finely as fifty pictures a second allow (render/render.js) – right for turning round quickly. A slow walk looks calm
  // at thirty and may be finer: judged over each picture of the walk, changed only under the held one, so that the sharpness never jumps before one's eyes
  const FEIN = { frei: false, vor: 0, dt: [], t: 0 };
  function feinAn() {
    FEIN.frei = MOTION.user == null && !window.FREEZE; // (a step chosen by hand stays)
    FEIN.vor = MOTION.level;
    FEIN.dt.length = FEIN.t = 0;
    if (FEIN.frei) setMotionUser(MOTION.level);
  }
  function feinMass() {
    const n = performance.now(),
      d = n - FEIN.t;
    FEIN.t = n;
    if (FEIN.frei && d > 0 && d < 250) FEIN.dt.push(d);
  }
  function feinNeu() {
    const L = FEIN.dt.sort((a, b) => a - b),
      m = L[L.length >> 1];
    FEIN.dt = [];
    if (!FEIN.frei || S.filmt || L.length < 40) return;
    const l = m > 41 ? MOTION.level + 1 : m < 27 ? MOTION.level - 1 : MOTION.level;
    if (l !== MOTION.level && l >= 0 && l < MLEVELS.length) setMotionUser(l);
  }
  function feinAus() {
    if (!FEIN.frei) return;
    FEIN.frei = false;
    setMotionUser(FEIN.vor);
    MOTION.user = null;
  }
  // ---------------------------------------------------------------- start, on, over ----------------------------------------------------------------
  function start(o = {}) {
    if (S.an) return true;
    if (HUD.open) return false;
    if (GGVERWEILEN.an) PLAY.stand();
    if (PLAY.seat) PLAY.stand(true);
    bauen();
    const G = window.GG && window.GG.on ? window.GG : null,
      von = P.mode;
    if (GGANSICHT.vorherAn) GGANSICHT.vorher(false);
    // (a change of view still on its way ends here)
    if (GGANSICHT.fliegt) {
      GGANSICHT.S.fl = null;
      GGCAM.fn = null;
      document.body.dataset.ggFlug = '';
    }
    if (G) safe(() => G.waehle(null));
    S.vor = {
      mode: von,
      P: {
        x: P.x,
        y: P.y,
        feet: P.feet,
        yaw: P.yaw,
        pitch: P.pitch,
        tx: P.tx,
        ty: P.ty,
        th: P.th,
        tgt: P.tgt.slice(),
        r: P.r,
        az: P.az,
        el: P.el,
      },
      t: CLOCK.t,
      e0: DN.e0,
      want: CAM3.want,
      cur: CAM3.cur,
      preset: WETTER.S.preset,
      musik: GGMUSIK.an,
      licht: window.MODE_NOW,
      tasten: GGVTASTEN.runter,
      planer: !!G,
    };
    // (the picture of now comes nearer at once, also while the walk is still being worked out)
    BLENDE.halte('still');
    if (!DN.active || DN.mode !== 'auto') safe(() => setMode('auto'));
    const t0 = performance.now(),
      rs = safe(() => DN.riseSet(CLOCK.t, 'sun'), null) || {},
      H = RN.stunden(rs.up, rs.down),
      W = lies(),
      t1 = performance.now();
    W.sonne = sonnen(H);
    S.W = W;
    S.nacht = H.nacht;
    // worked out picture by picture while the one of now is held; on a frozen page at once
    S.film = [];
    S.werk = o.werk || null;
    S.plan = S.werk ? null : RN.schritte(W, { auf: rs.up, unter: rs.down });
    S.ms = [Math.round(t1 - t0), 0, 0]; // reading the garden, working out the walk, its longest step
    if (S.werk) {
      S.film = S.tag = safe(() => window.GGRUNDWERK.film(S.werk, H, W), []);
      S.ms[1] = Math.round(performance.now() - t1);
    }
    if (window.FREEZE) while (S.plan) planen(true);
    if (P.mode !== 'walk') go('garten');
    S.an = true;
    HELD.ohne.add('rundgang'); // (what one carries does not hang in the film)
    feinAn();
    S.n++;
    S.i = -1;
    S.pause = S.schluss = false;
    CAM3.want = false;
    CAMSET.fn = kamera;
    GGVTASTEN.runter = taste;
    document.body.dataset.rundgang = '1';
    if (HUD.unlock) safe(() => HUD.unlock());
    el.wand.hidden = false;
    el.schluss.hidden = true;
    el.leiste.querySelector('[data-gr="sichern"]').hidden = !safe(() => window.GGFILM.kann(), false);
    if (window.GGFILMTON) safe(() => (window.GGFILMTON.vonVorn(), redet() && window.GGFILMTON.bereit()));
    // a day one would come out for – unless a weather or a mood was chosen, or snow lies
    const w = WETTER.S,
      trueb = !w.preset && !(w.snowC > 0.25) && (w.cur.cover > 0.5 || w.cur.rain > 0.02 || w.cur.vis < 9000);
    // (and a light breeze: the planner's own weather stands still)
    if (trueb || w.preset === 'planer') {
      WETTER.preset('sonnig');
      safe(() => WETTER.snap());
      S.vor.wetter = 'sonnig';
    }
    if (opt.sound && !GGMUSIK.an) safe(() => GGMUSIK.schalte(true));
    if (!S.plan) zu(0);
    wach();
    KERN.emit('ggrundgang', { an: true });
    return true;
  }
  // the next picture of the walk worked out; with the last one it begins
  function planen(still) {
    const t = performance.now(),
      n = safe(() => S.plan.next(), { done: true, value: null }),
      d = performance.now() - t;
    S.ms[1] = Math.round(S.ms[1] + d);
    S.ms[2] = Math.max(S.ms[2], Math.round(d));
    if (!n.done) return;
    S.plan = null;
    S.film = S.tag = n.value || [];
    if (still) return;
    if (S.film.length) zu(0);
    else ende(false);
  }
  const ruhig = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // the next picture: the one of now is held, hour and place change under it
  function zu(i) {
    const q = S.film[i];
    if (!q) return;
    if (S.i >= 0) {
      // (through the year, and where today turns into the draft, the camera stands where it stood: nothing may move but what changes)
      BLENDE.halte('motion', (q.tag && i) || q.steht ? 'steht' : '');
      feinNeu();
    }
    if (!q.tag) schweig();
    // (a picture with a life of its own – a place in the workshop – puts away what it had)
    const war = S.film[S.i];
    if (war && war.raus) safe(() => war.raus(q));
    S.i = i;
    S.wart = 0;
    S.t = 0;
    S.u = 0;
    S.bilder = 0;
    S.haltT = 0;
    S.tritt = 0;
    S.halt = true;
    // in the evening the lamps wait until one is there to see them come on
    if (q.art === 'licht') {
      S.lichtT = 1.7;
      safe(() => GGABEND.alle(false));
    } else if (S.lichtT > 0 || S.lichtAus) {
      S.lichtT = 0;
      safe(() => GGABEND.alle(null));
    }
    S.lichtAus = q.art === 'licht';
    el.ort.classList.remove('da');
    if (GGANSICHT.vorherAn !== !!q.vorher) safe(() => GGANSICHT.vorher(!!q.vorher, true));
    if (q.wetter && WETTER.S.preset !== q.wetter) {
      WETTER.preset(q.wetter);
      safe(() => WETTER.snap());
    }
    if (q.auf) safe(() => q.auf());
    figur();
    stelle(q.min, q.tag);
    zeigeOrt(Object.assign({}, q, { name: '' }));
  }
  function weiter(n = 1) {
    if (!S.an || S.schluss) return;
    const i = Math.max(0, S.i + n);
    if (i >= S.film.length) return schluss();
    S.pause = false;
    zu(i);
  }
  function vonVorn() {
    if (window.GGFILMTON) safe(() => window.GGFILMTON.vonVorn());
    S.schluss = false;
    el.schluss.hidden = true;
    el.wand.classList.remove('ende');
    zu(0);
  }
  // the day and the weather there were before
  function heim(wetter) {
    const V = S.vor;
    DN.e0 = V.e0;
    if (WETTER.S.preset !== wetter) {
      WETTER.preset(wetter);
      safe(() => WETTER.snap());
    }
  }
  // the finest place through a year
  function jahr() {
    if (!S.an) return;
    const n = Math.floor(CLOCK.t / 1440),
      alt = DN.e0,
      L = RN.jahr(S.W, (m, d) => {
        try {
          DN.e0 = GGSONNE.nachher(m, d) - n;
          const q = DN.riseSet(CLOCK.t, 'sun');
          return { auf: q.up, unter: q.down };
        } catch (e) {
          return null;
        } finally {
          DN.e0 = alt;
        }
      });
    if (!L.length) return;
    S.film = L;
    vonVorn();
  }
  function pause(v) {
    if (!S.an || S.schluss) return;
    S.pause = v === undefined ? !S.pause : !!v;
    if (S.pause) schweig();
    const q = S.film[S.i];
    if (q && q.halt) safe(() => q.halt(S.pause));
    el.pause.innerHTML = ic(S.pause ? 'los' : 'pause');
    el.pause.setAttribute('aria-label', S.pause ? 'Weitergehen' : 'Anhalten');
    wach();
  }
  // the last picture stands: stay, once more, back
  // (sichern: one came by the button „Als Film sichern“ in the bar)
  function schluss(satz, sichern) {
    if (S.schluss) return;
    S.schluss = true;
    const q = S.film[S.i];
    if (q && q.halt) safe(() => q.halt(true));
    // (the film's last picture is still being written: gg/gg_film.js calls filmen(false) when it is done)
    if (S.filmt) return;
    el.schluss.querySelector('h2').textContent = name();
    const J = S.film !== S.tag;
    el.schluss.querySelector('p').textContent =
      satz ||
      (sichern
        ? S.film.reduce((l, q) => l + q.t, 0) < 45
          ? 'Eine halbe Minute Film. Das Schreiben dauert rund eine Minute.'
          : 'Eine Minute Film. Das Schreiben dauert rund zwei Minuten.'
        : S.werk
          ? 'Vom Leimen bis zum fertigen Brett.'
          : J
            ? 'Ein Jahr, von einem Platz aus.'
            : 'Ein Tag, vom Tor bis in die Nacht.');
    el.schluss.querySelector('.gr-sichern').hidden = !safe(() => window.GGFILM.kann(), false);
    schweig();
    el.schluss.querySelector('[data-gr="jahr"]').hidden = J || !!S.werk;
    el.schluss.hidden = false;
    el.wand.classList.add('ende');
    el.ort.classList.remove('da');
    const b = el.schluss.querySelector('.gr-haupt');
    b.hidden = !!S.werk || !safe(() => GGVERWEILEN.platz(), null);
    safe(() =>
      (sichern
        ? el.schluss.querySelector('.gr-sichern button')
        : b.hidden
          ? el.schluss.querySelector('[data-gr="zurueck"]')
          : b
      ).focus({ preventScroll: true })
    );
  }
  // „Als Film sichern“ (gg/gg_film.js): the walk plays once more, as finely as it can be drawn; at its end – or stopped – one is asked again
  function filmen(an, satz) {
    if (!S.an || an === !!S.filmt) return;
    S.filmt = an;
    el.wand.classList.toggle('filmt', an);
    el.film.hidden = !an;
    if (FEIN.frei) {
      if (an) FEIN.sonst = MOTION.level;
      setMotionUser(an ? 0 : FEIN.sonst);
    }
    if (an) {
      S.filmAb = performance.now();
      filmStand(0);
      vonVorn();
    } else {
      S.schluss = false;
      schluss(satz);
    }
  }
  function filmStand(k) {
    const s = (performance.now() - S.filmAb) / 1000,
      rest = k > 0.04 ? (s / k) * (1 - k) : 0,
      t =
        'Der Film wird gesichert, bitte das Fenster offen lassen' +
        (rest > 90
          ? ` – noch etwa ${Math.round(rest / 60)} Minuten`
          : rest > 0
            ? ` – noch ${Math.max(5, Math.round(rest / 5) * 5)} Sekunden`
            : ' …');
    const w = el.film.querySelector('span');
    if (w.textContent !== t) w.textContent = t;
    el.film.querySelector('u').style.transform = `scaleX(${k.toFixed(3)})`;
  }
  const name = () =>
    S.werk
      ? S.werk.name || 'Unsere Werkstatt'
      : (S.vor && S.vor.planer ? safe(() => entwurfName(), '') : '') || 'Unser Garten';
  function entwurfName() {
    const st = GBAU.state,
      n = st.entw && st.entw.namen && st.entw.namen[st.entw.cur];
    return n || (window.GGIDEEN && window.GGIDEEN.regal && window.GGIDEEN.regal.gezeigt) || '';
  }
  function ende(bleiben) {
    if (!S.an) return;
    if (S.filmt) {
      S.filmt = false;
      el.wand.classList.remove('filmt');
      el.film.hidden = true;
      safe(() => window.GGFILM.halt());
    }
    S.plan = null;
    const V = S.vor;
    BLENDE.halte('motion');
    S.an = false;
    schweig();
    if (S.werk) safe(() => window.GGRUNDWERK.ende());
    HELD.ohne.delete('rundgang');
    feinAus();
    CAMSET.fn = CAMSET.schatten = null;
    BAUMLICHT.BLICK.value.w = 0;
    GGVTASTEN.runter = V.tasten;
    CAM3.want = V.want;
    CAM3.cur = CAM3.d;
    el.wand.hidden = true;
    el.wand.classList.remove('ende', 'wach');
    safe(() => GGABEND.alle(null));
    if (GGANSICHT.vorherAn) safe(() => GGANSICHT.vorher(false));
    // the day of before: the clock first, then – for whoever stays – the evening as a mood of the planner („Zurück zu heute“ brings the day back)
    CLOCK.t = V.t;
    safe(() => CLOCK.ui());
    heim(bleiben && V.wetter ? V.wetter : V.preset);
    if (bleiben) {
      safe(() => GGSONNE.stelle(DN.e0 + Math.floor(CLOCK.t / 1440), S.nacht / 60));
      const z = safe(() => GGVERWEILEN.platz(), null);
      if (z) {
        P.x = z.vor[0];
        P.y = z.vor[1];
        P.feet = floorAt(P.x, P.y, boden(P.x, P.y) + 0.6);
        if (z.yaw !== undefined) P.yaw = P.body = z.yaw;
        // (one sits down under the held picture, and the garden stays alone: the tools come back when one gets up)
        safe(() => z.a.run());
        if (PLAY.seat) S.sitzt = 1.5;
      }
    } else {
      if (V.licht && V.licht !== 'auto') safe(() => setMode(V.licht));
      if (!V.musik && GGMUSIK.an) safe(() => GGMUSIK.schalte(false));
      if (V.mode !== 'walk') go(V.mode === 'top' ? 'draufsicht' : 'modell');
      Object.assign(P, V.P);
      P.body = P.yaw;
      if (V.mode === 'top' && window.SITEPLAN && window.SITEPLAN.S.on) safe(() => window.SITEPLAN.drawOverlay());
    }
    safe(() => DN.update(true));
    markDirty(true);
    BLENDE.bald({ min: 0.15 });
    if (!S.sitzt) offen();
    KERN.emit('ggrundgang', { an: false, bleiben: !!bleiben });
    S.werk = null;
    if (window.GG && window.GG.neu) safe(() => window.GG.neu());
  }
  // the tools fade in again
  function offen() {
    const B = document.body.dataset;
    B.rundgang = '2';
    setTimeout(() => B.rundgang === '2' && (B.rundgang = ''), 600);
  }
  // ---------------------------------------------------------------- keys and time ----------------------------------------------------------------
  function taste(e) {
    if (!S.an) return;
    if (HUD.open) return;
    const k = e.key;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(k)) return;
    if (S.filmt) {
      if (k === 'Escape') safe(() => window.GGFILM.halt());
    } else if (k === 'Escape' || k === 'q' || k === 'Q') ende(false);
    else if (S.schluss) {
      if (k === 'Tab' || k === 'Enter' || k === ' ') return; // (the three buttons)
    } else if (k === ' ') pause();
    else if (k === 'ArrowRight' || k === 'Enter') weiter(1);
    else if (k === 'ArrowLeft') weiter(-1);
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function takt(dt) {
    if (S.sitzt > 0 && !S.an) {
      S.sitzt = Math.max(0, S.sitzt - dt);
      if (GGVERWEILEN.an) {
        S.sitzt = 0;
        safe(() => GGVERWEILEN.ruhe(true));
        document.body.dataset.rundgang = '';
      } else if (!S.sitzt) offen();
    }
    if (!S.an) return;
    if (S.plan) return planen();
    if (HUD.open) return;
    if (S.filmt && window.GGFILM.staut()) return void markDirty();
    if (wachT > 0 && (wachT -= dt) <= 0) el.wand.classList.remove('wach');
    // (standing – the end, a pause – the view is drawn as finely as any standing one)
    if (!S.pause && (!S.schluss || S.filmt)) {
      MOTION.lastMove = performance.now();
      if (!S.halt) feinMass();
      else FEIN.t = performance.now();
    }
    markDirty();
    const q = S.film[S.i];
    // the picture under the held one: drawn a few times, its light ready
    if (S.halt) {
      // (a place in the workshop: everybody is there and at work before one sees it)
      if (q.bereit && !safe(() => q.bereit(), true)) {
        if ((S.wart += dt) < 40) return;
      }
      S.haltT += dt;
      S.bilder++;
      // (another season: beds, trees and lawn follow a moment after the light)
      if (S.haltT < 2.6 && (S.haltT < (q.tag ? 0.55 : 0.15) || S.bilder < (q.tag ? 6 : 3) || !BLENDE.bereit())) return;
      S.halt = false;
      BLENDE.los((q.tag && S.i) || q.steht ? 1500 : S.i ? 1100 : 900);
      return;
    }
    if (S.pause) return;
    S.t += dt;
    if (q.je) safe(() => q.je(S.t));
    if (redet() && !S.schluss)
      audio.platz(safe(() => window.GGFILMTON.sprich(S.film, S.i, S.t, woran()), false) ? 0.15 : 1);
    if (S.lichtT > 0 && (S.lichtT -= dt) <= 0) safe(() => GGABEND.alle(null));
    if (S.t > (q.tag ? 0.25 : 0.5) && !S.schluss && q.name && !el.ort.classList.contains('da') && S.t < q.t - 1.6)
      zeigeOrt(q);
    if (S.t > Math.min(5, q.t - 1.4)) el.ort.classList.remove('da');
    // an even pace; the walk begins and the last picture ends softly
    const k = S.t / q.t;
    // one hears oneself walk
    if (q.weg) {
      const n = Math.floor((q.weg * (S.u || 0)) / 0.74);
      if (n > (S.tritt || 0)) {
        S.tritt = n;
        safe(() => window.KLANG.schrittBei(P.x, P.y, 0.26));
      }
    } else S.tritt = 0;
    S.u = ruhig() ? 0.5 : S.i === 0 ? sanftAn(k) : q.ende ? sanftAus(k) : Math.min(1, k);
    const i = el.weg.children[S.i];
    if (i) i.firstChild.style.transform = `scaleX(${Math.min(1, k).toFixed(3)})`;
    figur();
    if (k >= 1) {
      if (q.ende) schluss();
      else zu(S.i + 1);
    }
  }
  const sanftAn = k => (k < 0.25 ? 2 * k * k : k - 0.125) / 0.875,
    sanftAus = k => {
      const c = Math.min(1, k);
      return 1 - Math.pow(1 - c, 1.6);
    };
  KERN.tick(takt, 'gg/gg_rundgang');
  KERN.on('gg:modus', d => d && !d.on && S.an && ende(false));
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'rundgang',
        name: 'Rundgang',
        order: 5,
        an: () => S.an,
        schalte: () => (S.an ? ende(false) : start()),
      });
  });
  return {
    S,
    start,
    jahr,
    ende,
    weiter,
    pause,
    lies,
    // where the sun stands at the hours of the film (gg/gg_papier.js takes its pictures from it)
    sonnen,
    kamera,
    // gg/gg_film.js
    filmen,
    filmStand,
    name,
    woran,
    uhr: m => hm(m) + ' Uhr',
    get an() {
      return S.an;
    },
    stand: () => ({
      an: S.an,
      i: S.i,
      art: S.film[S.i] ? S.film[S.i].art : null,
      t: +S.t.toFixed(2),
      halt: S.halt,
      ms: S.ms,
      schluss: S.schluss,
      pause: S.pause,
      bilder: S.film.map(q => [q.art, q.name, +q.t.toFixed(1), q.min]),
    }),
  };
})();
window.GGRUNDGANG = GGRUNDGANG;
