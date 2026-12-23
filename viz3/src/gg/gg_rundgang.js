// ===================== natur-erleben 3: „Rundgang“ – the finished garden shows itself (GGRUNDGANG) =====================
// Falko, 23.12.2026: „… für ein absolut großartiges Erlebnis … der aber insgesamt immer noch stimmig, harmonisch und funktional ist.“ One click under a finished
// garden or in the window „Werkzeuge“: the view comes down to the gate, one walks in on a clear morning, and in a good minute a whole day passes – what
// blooms, the piece that carries the garden, the whole from above, the low sun, the lights coming on, the night over it. Then one may stay where it was
// finest, or go back to planning exactly where one was. It works for every draft and, without one, for the garden of today.
//   which places, from where, how the camera goes, at which hour: gg/gg_rundgang_rein.js (GGRUNDREIN); how one picture dissolves into the next: render/blende.js
//   staying: gg/gg_verweilen.js; the quiet guitar: gg/gg_musik.js; what stands in the garden: the same sources as the guests' (gg/gg_gaeste.js)
//   GGRUNDGANG.an  .start()  .ende(bleiben)  .weiter(±1)  .pause(v)  .lies()  .stand()
// The hour is only lent: clock, weather, view, figure, music are as before when it is over. Nothing runs before it starts.
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { STREAM } from '../garden/stream_geo.js';
import { sunDir } from '../garden/env.js';
import { MOTION } from '../render/render.js';
import { setMode } from '../render/modes.js';
import { BLENDE } from '../render/blende.js';
import { CAMSET, FAR0, GGCAM } from '../game/camera.js';
import { CAM3, go, opt } from '../game/player.js';
import { floorAt, P } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { PLAY } from '../game/play.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGSONNE } from './gg_sonne.js';
import { GGVTASTEN } from './gg_verweilen_tasten.js';
import { GGVERWEILEN } from './gg_verweilen.js';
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
    flug: null, // the way down to the gate: { A, t, T }
    pause: false,
    schluss: false, // the last picture stands, one is asked
    vor: null, // what was before
    lichtT: 0,
    n: 0,
  };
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
        boden,
        nass: (x, y) => safe(() => STREAM.inDitch(x, y, 0.35) && !STREAM.onBridge(x, y), false),
      };
    // the houses of today, each once
    const H = new Map();
    for (const b of T.buildings) {
      if (b.key === 'pavillon' && (window.PHASE | 0) < 1) continue;
      const c = schwer(b.foot),
        g = boden(c[0], c[1]),
        id = 'h:' + b.key,
        r = Math.max(...b.foot.map(p => Math.hypot(p[0] - c[0], p[1] - c[1])));
      W.koerper.push({ poly: b.foot, z0: g - 1, z1: g + b.h, id });
      if (!H.has(id) || H.get(id).r < r)
        H.set(id, { id, x: c[0], y: c[1], r, h: b.h, art: 'haus', name: b.name || '', front: null, heute: true });
    }
    W.dinge.push(...H.values());
    for (const t of T.trees) {
      W.kronen.push({ x: t[0], y: t[1], z: boden(t[0], t[1]) + t[3] * 0.65, rh: t[2], rv: t[3] * 0.32 });
      W.staemme.push([t[0], t[1], 0.25]);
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
        }
      }
    // the way in: over the bridge, then the widest planned way that begins there – without one the way one goes today
    const e = STREAM.bridgeGardenEnd,
      br = STREAM.BR.c;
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
    W.weg = [[(br[0] + e[0]) / 2, (br[1] + e[1]) / 2], [e[0], e[1]], ...(weg || [])];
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
      `<button type="button" data-gr="aus" aria-label="Beenden" title="Rundgang beenden (Esc)">${ic('aus')}</button></div>` +
      '<div class="gr-schluss" role="dialog" aria-label="Ende des Rundgangs" hidden><h2></h2><p></p><div>' +
      '<button type="button" class="gr-haupt" data-gr="bleiben">Hier bleiben</button>' +
      '<button type="button" data-gr="noch">Noch einmal</button>' +
      '<button type="button" data-gr="zurueck">Zurück</button></div></div>';
    $('p-3d').appendChild(wand);
    Object.assign(el, {
      wand,
      ort: wand.querySelector('.gr-ort'),
      leiste: wand.querySelector('.gr-leiste'),
      weg: wand.querySelector('.gr-weg'),
      schluss: wand.querySelector('.gr-schluss'),
      pause: wand.querySelector('[data-gr="pause"]'),
    });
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
    else if (k === 'bleiben') ende(true);
    else ende(false);
  }
  const hm = m => {
    const n = ((Math.round(m) % 1440) + 1440) % 1440;
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  };
  function zeigeOrt(q) {
    const [a, b] = [el.ort.querySelector('b'), el.ort.querySelector('span')];
    a.textContent = q.name;
    b.textContent = hm(q.min) + ' Uhr';
    el.ort.classList.toggle('da', !!q.name);
    el.weg.innerHTML = S.film
      .map((_, i) => `<i class="${i < S.i ? 'war' : i === S.i ? 'ist' : ''}"><u></u></i>`)
      .join('');
  }
  // ---------------------------------------------------------------- the light of the hour ----------------------------------------------------------------
  function stelle(min) {
    CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + min;
    safe(() => CLOCK.ui());
    safe(() => DN.update(true));
    markDirty(true);
  }
  // ---------------------------------------------------------------- the camera ----------------------------------------------------------------
  const _z = new THREE.Vector3();
  function bild() {
    const q = S.film[Math.max(0, S.i)];
    if (!q) return null;
    if (S.flug) {
      const F = S.flug,
        A = q.kam(0),
        h = Math.hypot(A.b[0] - A.p[0], A.b[1] - A.p[1]),
        B = {
          p: A.p,
          h: RN.kompass(A.p, A.b),
          n: (Math.atan2(A.b[2] - A.p[2], h) * 180) / Math.PI,
          fov: A.fov,
          nah: 0.08,
          d: null,
        },
        r = GGAR.flug(F.A, B, RN.sanft(F.t / F.T), boden);
      return { p: r.p, b: [r.p[0] + r.f[0] * 5, r.p[1] + r.f[1] * 5, r.p[2] + r.f[2] * 5], fov: r.fov, nah: r.nah };
    }
    return q.kam(S.u === undefined ? 0 : S.u);
  }
  function kamera() {
    if (!S.an) return false;
    const c = bild();
    if (!c) return false;
    cam.near = Math.max(0.05, Math.min(0.5, c.nah || (c.p[2] - boden(c.p[0], c.p[1]) > 5 ? 0.4 : 0.07)));
    cam.far = FAR0();
    cam.up.set(0, 1, 0);
    cam.position.set(c.p[0], c.p[2], -c.p[1]);
    cam.lookAt(_z.set(c.b[0], c.b[2], -c.b[1]));
    if (Math.abs(cam.fov - c.fov) > 1e-3) cam.fov = c.fov;
    cam.updateProjectionMatrix();
    return true;
  }
  // the figure goes along unseen: what is only worked out near a walker (blades, drops, small animals, sounds) is worked out here
  function figur() {
    const c = bild();
    if (!c) return;
    const hoch = c.p[2] - boden(c.p[0], c.p[1]) > 3.4;
    // (from above it waits in the middle of what one sees, never inside a house: there the ear and the eye would be indoors)
    const q = S.film[Math.max(0, S.i)];
    if (hoch && !S.flug) q.ort = q.ort || safe(() => GGANSICHT.platz(c.b[0], c.b[1]), null) || { x: c.b[0], y: c.b[1] };
    [P.x, P.y] = !hoch ? [c.p[0], c.p[1]] : S.flug ? q.kam(0).p : [q.ort.x, q.ort.y];
    CAMSET.schatten = hoch ? [c.b[0], c.b[1], 32] : null;
    P.feet = safe(() => floorAt(P.x, P.y, boden(P.x, P.y) + 0.4), boden(P.x, P.y));
    P.vz = 0;
    P.air = false;
    P.speed = 0;
    P.yaw = P.body = RN.kompass(c.p, c.b);
    P.pitch = (Math.atan2(c.b[2] - c.p[2], Math.hypot(c.b[0] - c.p[0], c.b[1] - c.p[1])) * 180) / Math.PI;
  }
  // ---------------------------------------------------------------- start, on, over ----------------------------------------------------------------
  function start() {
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
      want: CAM3.want,
      cur: CAM3.cur,
      preset: WETTER.S.preset,
      musik: GGMUSIK.an,
      licht: window.MODE_NOW,
      tasten: GGVTASTEN.runter,
      planer: !!G,
    };
    if (!DN.active || DN.mode !== 'auto') safe(() => setMode('auto'));
    const rs = safe(() => DN.riseSet(CLOCK.t, 'sun'), null) || {},
      H = RN.stunden(rs.up, rs.down),
      W = lies();
    W.sonne = sonnen(H);
    S.film = RN.film(W, { auf: rs.up, unter: rs.down });
    // from above the view comes down to the gate; on foot the first picture dissolves in
    const A = von === 'walk' ? null : pose();
    BLENDE.halte('still');
    if (P.mode !== 'walk') go('garten');
    S.an = true;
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
    // a day one would come out for – unless a weather or a mood was chosen, or snow lies
    const w = WETTER.S,
      trueb = !w.preset && !(w.snowC > 0.25) && (w.cur.cover > 0.5 || w.cur.rain > 0.02 || w.cur.vis < 9000);
    if (trueb) {
      WETTER.preset('sonnig');
      safe(() => WETTER.snap());
      S.vor.wetter = 'sonnig';
    }
    if (opt.sound && !GGMUSIK.an) safe(() => GGMUSIK.schalte(true));
    S.flug = A && !ruhig() ? { A, t: 0, T: 4.4 } : null;
    zu(0);
    wach();
    KERN.emit('ggrundgang', { an: true, bilder: S.film.map(q => q.art) });
    return true;
  }
  const ruhig = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // the camera of now as the flight wants it
  function pose() {
    const f = _z.set(0, 0, -1).applyQuaternion(cam.quaternion),
      a = [f.x, -f.z, f.y],
      u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion),
      b = GGAR.blick(a, [u.x, -u.z, u.y]),
      p = [cam.position.x, -cam.position.z, cam.position.y];
    return {
      p,
      h: b.h,
      n: b.n,
      fov: cam.fov,
      nah: cam.near,
      d:
        P.mode === 'top'
          ? P.th / (2 * Math.tan((cam.fov * Math.PI) / 360))
          : Math.hypot(p[0] - P.tgt[0], p[1] - P.tgt[1], p[2] - P.tgt[2]),
    };
  }
  // the next picture: the one of now is held, hour and place change under it
  function zu(i) {
    const q = S.film[i];
    if (!q) return;
    if (S.i >= 0) BLENDE.halte('motion');
    S.i = i;
    S.t = 0;
    S.u = 0;
    S.bilder = 0;
    S.haltT = 0;
    S.halt = true;
    if (i > 0) S.flug = null;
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
    figur();
    stelle(q.min);
    zeigeOrt(Object.assign({}, q, { name: '' }));
  }
  function weiter(n = 1) {
    if (!S.an || S.schluss) return;
    if (S.flug) return void ((S.flug.t = S.flug.T), wach());
    const i = Math.max(0, S.i + n);
    if (i >= S.film.length) return schluss();
    S.pause = false;
    zu(i);
  }
  function vonVorn() {
    S.schluss = false;
    el.schluss.hidden = true;
    el.wand.classList.remove('ende');
    zu(0);
  }
  function pause(v) {
    if (!S.an || S.schluss) return;
    S.pause = v === undefined ? !S.pause : !!v;
    el.pause.innerHTML = ic(S.pause ? 'los' : 'pause');
    el.pause.setAttribute('aria-label', S.pause ? 'Weitergehen' : 'Anhalten');
    wach();
  }
  // the last picture stands: stay, once more, back
  function schluss() {
    if (S.schluss) return;
    S.schluss = true;
    const e = S.vor && S.vor.planer ? safe(() => entwurfName(), '') : '';
    el.schluss.querySelector('h2').textContent = e || 'Unser Garten';
    el.schluss.querySelector('p').textContent = 'Ein Tag, vom Tor bis in die Nacht.';
    el.schluss.hidden = false;
    el.wand.classList.add('ende');
    el.ort.classList.remove('da');
    const b = el.schluss.querySelector('.gr-haupt');
    b.hidden = !safe(() => GGVERWEILEN.platz(), null);
    safe(() => (b.hidden ? el.schluss.querySelector('[data-gr="zurueck"]') : b).focus({ preventScroll: true }));
  }
  function entwurfName() {
    const st = GBAU.state,
      n = st.entw && st.entw.namen && st.entw.namen[st.entw.cur];
    return n || (window.GGIDEEN && window.GGIDEEN.regal && window.GGIDEEN.regal.gezeigt) || '';
  }
  function ende(bleiben) {
    if (!S.an) return;
    const V = S.vor,
      abends = CLOCK.t;
    BLENDE.halte('motion');
    S.an = false;
    S.flug = null;
    CAMSET.fn = CAMSET.schatten = null;
    GGVTASTEN.runter = V.tasten;
    CAM3.want = V.want;
    CAM3.cur = CAM3.d;
    document.body.dataset.rundgang = '2';
    setTimeout(() => document.body.dataset.rundgang === '2' && (document.body.dataset.rundgang = ''), 600);
    el.wand.hidden = true;
    el.wand.classList.remove('ende', 'wach');
    safe(() => GGABEND.alle(null));
    // the day of before: the clock first, then – for whoever stays – the evening as a mood of the planner („Zurück zu heute“ brings the day back)
    CLOCK.t = V.t;
    safe(() => CLOCK.ui());
    if (V.wetter && WETTER.S.preset === V.wetter && !bleiben) {
      WETTER.preset(V.preset);
      safe(() => WETTER.snap());
    }
    if (bleiben) {
      safe(() => GGSONNE.stelle(DN.e0 + Math.floor(CLOCK.t / 1440), (((abends % 1440) + 1440) % 1440) / 60));
      const z = safe(() => GGVERWEILEN.platz(), null);
      if (z) {
        P.x = z.vor[0];
        P.y = z.vor[1];
        P.feet = floorAt(P.x, P.y, boden(P.x, P.y) + 0.6);
        if (z.yaw !== undefined) P.yaw = P.body = z.yaw;
      }
      safe(() => GGVERWEILEN.hin());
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
    KERN.emit('ggrundgang', { an: false, bleiben: !!bleiben });
    if (window.GG && window.GG.neu) safe(() => window.GG.neu());
  }
  // ---------------------------------------------------------------- keys and time ----------------------------------------------------------------
  function taste(e) {
    if (!S.an) return;
    if (HUD.open) return;
    const k = e.key;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(k)) return;
    if (k === 'Escape' || k === 'q' || k === 'Q') ende(false);
    else if (S.schluss) {
      if (k === 'Tab' || k === 'Enter' || k === ' ') return; // (the three buttons)
    } else if (k === ' ') pause();
    else if (k === 'ArrowRight' || k === 'Enter') weiter(1);
    else if (k === 'ArrowLeft') weiter(-1);
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function takt(dt) {
    if (!S.an) return;
    if (HUD.open) return;
    if (wachT > 0 && (wachT -= dt) <= 0) el.wand.classList.remove('wach');
    MOTION.lastMove = performance.now();
    markDirty();
    const q = S.film[S.i];
    // the picture under the held one: drawn a few times, its light ready
    if (S.halt) {
      S.haltT += dt;
      S.bilder++;
      if (S.haltT < 2.4 && (S.haltT < 0.15 || S.bilder < 3 || !BLENDE.bereit())) return;
      S.halt = false;
      BLENDE.los(S.i ? 1100 : 900);
      return;
    }
    if (S.pause) return;
    if (S.flug) {
      S.flug.t += dt;
      figur();
      if (S.flug.t >= S.flug.T) S.flug = null;
      return;
    }
    S.t += dt;
    if (S.lichtT > 0 && (S.lichtT -= dt) <= 0) safe(() => GGABEND.alle(null));
    if (S.t > 0.5 && !S.schluss && q.name && !el.ort.classList.contains('da') && S.t < q.t - 1.6) zeigeOrt(q);
    if (S.t > Math.min(5, q.t - 1.4)) el.ort.classList.remove('da');
    // an even pace; the walk begins and the last picture ends softly
    const k = S.t / q.t;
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
    ende,
    weiter,
    pause,
    lies,
    kamera,
    get an() {
      return S.an;
    },
    stand: () => ({
      an: S.an,
      i: S.i,
      art: S.film[S.i] ? S.film[S.i].art : null,
      t: +S.t.toFixed(2),
      halt: S.halt,
      flug: S.flug ? +(S.flug.t / S.flug.T).toFixed(2) : null,
      schluss: S.schluss,
      pause: S.pause,
      bilder: S.film.map(q => [q.art, q.name, +q.t.toFixed(1), q.min]),
    }),
  };
})();
window.GGRUNDGANG = GGRUNDGANG;
