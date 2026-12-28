// ===================== natur-verweilen: spending time in the garden (GGVERWEILEN) =====================
// Falko, 23.12.2026: „… auch tagsüber in der Hängematte liegen, die Seele baumeln lassen, vielleicht im Buch blättern, um einfach mal ein Gefühl dafür
// zu bekommen, wie es ist, … Zeit in dem Garten zu verbringen … ob jetzt bei Tag oder Nacht“.
// Whoever sits or lies anywhere in the garden (planned things, furnished houses, the seats of today – all go through PLAY.sit) comes to rest:
//   · one looks through one's own eyes; after three seconds everything to click is gone but a small bar: Musik · Buch · Bis zum Abend · Augen zu ·
//     Aufstehen. The picture breathes (moved by the page, not drawn anew: the still view stays as sharp as it is), the wheel goes nearer, softly,
//     dragging or the arrow keys look around, closed eyes leave only the sounds. The clock slows down: a quarter of an hour in a minute.
//   · in the hammock one gets in over its edge and swings (gg/gg_verweilen_matte.js); under a tree one looks into its crown.
//   · „Bis zum Abend“: the day runs to dusk in 30 to 60 seconds, slowest while the light is best; the fire, candles, lanterns and lamps round about
//     come on one after the other, the first stars stand in the sky. At night the same button leads to the morning.
//   · music (gg/gg_musik.js) and the garden book (gg/gg_buch.js) register themselves: GGVERWEILEN.teil({ … }).
// Nothing runs while nobody sits; standing up brings everything back as it was.
//   GGVERWEILEN.hin(): the button „Verweilen“ – flies to the best place to rest and sits or lies down there
//   GGVERWEILEN.an  .ruht  .stand()  .taste(k)  .abend()  .augen(v)  .stups()  .auf()  .ruhe(v)  .teil(o)  .vor(o, w): called by gg/gg_nutzen.js
//   before one sits down on a planned thing (the hammock takes over there)
import * as THREE from 'three';
import { $, cam, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MOTION } from '../render/render.js';
import { setMode } from '../render/modes.js';
import { P } from '../game/walkable.js';
import { CAM3, go } from '../game/player.js';
import { CAMSET, FAR0 } from '../game/camera.js';
import { PLAY } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { NPCUI } from '../npc/npc.js';
import { audio, toast } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGFEUER } from './gg_feuer.js';
import { GGVREIN } from './gg_verweilen_rein.js';
import { GGVTASTEN } from './gg_verweilen_tasten.js';
import { GGVTON } from './gg_verweilen_ton.js';
import { GGMATTE } from './gg_verweilen_matte.js';
import { GGFINGER } from './gg_finger.js';
export const GGVERWEILEN = (() => {
  const VR = GGVREIN,
    FOV = 70,
    NAH = 14; // m: whose lamps and fires come on in the evening
  const R = {
    seat: null, // PLAY's seat one rests on
    an: false,
    ruht: false, // the controls are away
    t: 0,
    von: null, // the camera one came with: { p, q, fov, t, T }
    matte: null, // { auge, yaw, rand, von, k } while in the hammock
    zoom: 1,
    zoomZ: 1,
    zu: false,
    dreh: { l: 0, r: 0, u: 0, d: 0, vx: 0, vy: 0 }, // looking around with the arrow keys
    abend: null, // { F: the way, t: seconds, L: the lamps, wohin }
    eye0: 0,
    wachT: 0,
    roll: 0,
    n: { ruhe: 0, abend: 0, matte: 0 },
  };
  const TEILE = []; // the other parts: { id, order, knopf: () => html, an: () => bool, klick, taste, takt(dt), ende(), esc() → true, offen }
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg/gg_verweilen', e);
      return d;
    }
  };
  const el = {};
  const sonne = t => safe(() => DN.sky(DN.jdOf(t)).sunEl, 30);
  // ---------------- the bar ----------------
  const IC = {
    abend:
      '<path d="M2.5 15.5h15M5.6 15.5a4.4 4.4 0 0 1 8.8 0"/><path d="M10 4.2v3.4M7.9 5.9 10 8l2.1-2.1M3.6 9.6l1.5 1.1M16.4 9.6l-1.5 1.1"/>',
    morgen:
      '<path d="M2.5 15.5h15M5.6 15.5a4.4 4.4 0 0 1 8.8 0"/><path d="M10 8V4.4M7.9 6.4 10 4.2l2.1 2.2M3.6 9.6l1.5 1.1M16.4 9.6l-1.5 1.1"/>',
    augen:
      '<path d="M2.6 9.2c2 2.7 4.5 4 7.4 4s5.4-1.3 7.4-4"/><path d="M4.4 11.6 3 13.3M8 13l-.6 2.1M12 13l.6 2.1M15.6 11.6l1.4 1.7"/>',
    auf: '<path d="M5 16.5h10M10 13V4M6.4 7.4 10 3.8l3.6 3.6"/>',
    stups: '<path d="M2.6 5.5c2.4 6.2 12.4 6.2 14.8 0"/><path d="M3.4 14.6h6M7.4 12.6l2.2 2-2.2 2"/>',
  };
  const ic = n =>
    `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${n}</svg>`;
  function bauen() {
    if (el.bar) return;
    const host = ($('npcpanel') && $('npcpanel').parentNode) || stage,
      mk = (id, cls) => {
        const e = document.createElement('div');
        e.id = id;
        e.className = 'vw-bleibt' + (cls ? ' ' + cls : '');
        e.hidden = true;
        host.appendChild(e);
        return e;
      };
    el.lider = mk('vwlider');
    el.lider.innerHTML = '<i></i><i></i>';
    el.lider.setAttribute('aria-hidden', 'true');
    el.bar = mk('vwleiste');
    el.bar.setAttribute('role', 'toolbar');
    el.bar.setAttribute('aria-label', 'Verweilen');
    el.zeile = mk('vwzeile');
    el.zeile.setAttribute('role', 'status');
    el.bar.addEventListener('click', e => {
      const b = e.target.closest('[data-vw]');
      if (!b) return;
      b.blur();
      tu(b.dataset.vw);
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu'])
      el.bar.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    // Esc and the free mouse: the bar is one of the game's windows while it shows
    safe(() => HUD.fenster(el.bar, () => zurueck()));
    el.lider.addEventListener('pointerdown', e => {
      e.stopPropagation();
      augen(false);
    });
    window.addEventListener('pointermove', wach, { passive: true });
    stage.addEventListener(
      'wheel',
      e => {
        if (!R.an || PLAY.seat !== R.seat) return;
        e.preventDefault();
        e.stopPropagation();
        wach();
        if (TEILE.some(t => t.rad && t.offen && t.offen() && safe(() => t.rad(e.deltaY), false))) return;
        R.zoomZ = VR.clamp(R.zoomZ * Math.exp(-e.deltaY * 0.0011), 1, 3.2);
        markDirty();
      },
      { capture: true, passive: false }
    );
    GGVTASTEN.runter = taste0;
    GGVTASTEN.hoch = e => pfeil(e, false);
  }
  const wach = () => {
    if (!R.an) return;
    R.wachT = 0;
    if (el.bar && el.bar.classList.contains('leise')) el.bar.classList.remove('leise');
  };
  let html0 = '';
  function malen() {
    if (!el.bar || !R.an) return;
    const nacht = sonne(CLOCK.t) < -9,
      k = (id, icon, name, titel, an) =>
        `<button type="button" data-vw="${id}"${an === undefined ? '' : ` aria-pressed="${!!an}"`}${an ? ' class="an"' : ''} title="${titel}">${icon}<span>${name}</span></button>`;
    let h = '';
    for (const t of TEILE) h += safe(() => t.knopf(k), '');
    h += R.abend
      ? k(
          'abend',
          ic(R.abend.wohin === 'morgen' ? IC.morgen : IC.abend),
          `<b>${CLOCK.hm()}</b>`,
          'Hier anhalten (T)',
          true
        )
      : nacht
        ? k('abend', ic(IC.morgen), 'Bis zum Morgen', 'Die Nacht zieht vorbei, bis die Sonne kommt (T)')
        : k('abend', ic(IC.abend), 'Bis zum Abend', 'Hierbleiben, bis es dämmert und die Lichter angehen (T)');
    if (R.matte) h += k('stups', ic(IC.stups), 'Anstupsen', 'Die Hängematte in Schwung bringen (Leertaste)');
    const s = R.seat,
      pl = s && s.primary && s.primaryLabel ? safe(() => s.primaryLabel(), '') : '';
    if (pl) h += k('primaer', '', pl, pl);
    h += k('augen', ic(IC.augen), 'Augen zu', 'Die Augen schließen und nur zuhören (C)', R.zu);
    h +=
      '<i class="vw-tr"></i>' +
      k(
        'auf',
        ic(IC.auf),
        (s && typeof s.leaveLabel === 'string' && s.leaveLabel) || 'Aufstehen',
        'Aufstehen (Q oder Esc)'
      );
    if (h !== html0) {
      html0 = h;
      el.bar.innerHTML = h;
    }
    // (the running time is written into its place: a button made anew under the mouse would miss the click)
    const uhr = R.abend && el.bar.querySelector('[data-vw="abend"] b');
    if (uhr) uhr.textContent = CLOCK.hm();
  }
  function sage(t, ms = 5200) {
    if (!el.zeile) return;
    clearTimeout(sage.t);
    el.zeile.textContent = t;
    el.zeile.hidden = false;
    requestAnimationFrame(() => el.zeile.classList.add('da'));
    sage.t = setTimeout(() => {
      el.zeile.classList.remove('da');
      sage.t = setTimeout(() => (el.zeile.hidden = true), 900);
    }, ms);
  }
  function tu(id) {
    wach();
    if (id === 'auf') return void auf();
    if (id === 'abend') return void abend();
    if (id === 'augen') return void augen();
    if (id === 'stups') return void stups();
    if (id === 'primaer') return void (R.seat && R.seat.primary && R.seat.primary());
    for (const t of TEILE) if (safe(() => t.klick(id), false) === true) return malen();
  }
  // ---------------- keys: while one rests they belong to it ----------------
  const PFEIL = { arrowleft: 'l', arrowright: 'r', arrowup: 'u', arrowdown: 'd' };
  function pfeil(e, an) {
    const k = PFEIL[String(e.key || '').toLowerCase()];
    if (!k) return false;
    if (!an) {
      R.dreh[k] = 0;
      return false;
    }
    R.dreh[k] = 1;
    return true;
  }
  function taste(k) {
    if (!R.an) return false;
    for (const t of TEILE) if (t.taste && safe(() => t.taste(k), false) === true) return true;
    if (k === 't') abend();
    else if (k === 'c') augen();
    else if (k === ' ') {
      if (R.zu) augen(false);
      else if (R.matte) stups();
      else return true;
    } else if (k === 'escape') zurueck();
    else return false;
    return true;
  }
  function taste0(e) {
    if (!R.an || HUD.open || HUD.invOpen || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName)) return;
    const k = String(e.key || '').toLowerCase();
    wach();
    let mein = false;
    if (!e.repeat || PFEIL[k])
      mein = (!PFEIL[k] || TEILE.some(t => t.offen && t.offen())) && !e.repeat ? taste(k) : false;
    if (!mein && PFEIL[k]) mein = pfeil(e, true);
    if (mein) {
      e.preventDefault();
      e.stopImmediatePropagation();
      malen();
    }
  }
  // Esc: what is open closes first (the book, the choice of music), then one gets up
  function zurueck() {
    if (R.zu) return void augen(false);
    for (const t of TEILE) if (t.esc && safe(() => t.esc(), false) === true) return void malen();
    auf();
  }
  function auf() {
    if (PLAY.seat) PLAY.stand();
  }
  const stups = () => GGMATTE.stups();
  // ---------------- the eyes ----------------
  function augen(v) {
    const z = v === undefined ? !R.zu : !!v;
    if (z === R.zu || !el.lider) return;
    R.zu = z;
    el.lider.hidden = false;
    // by day the light comes red through the lids
    el.lider.style.setProperty('--licht', VR.glatt((sonne(CLOCK.t) + 2) / 22).toFixed(2));
    requestAnimationFrame(() => requestAnimationFrame(() => el.lider.classList.toggle('zu', R.zu)));
    if (!z)
      setTimeout(() => {
        if (!R.zu) el.lider.hidden = true;
      }, 1300);
    document.body.dataset.augenzu = z ? '1' : '';
    KERN.emit('ggverweilen:augen', { zu: z });
    malen();
  }
  // ---------------- till the evening, till the morning ----------------
  // what may come on: [{ key, art, d, an() }]
  function lichterHier() {
    const L = [],
      ich = R.seat ? [R.seat.x, R.seat.y] : [P.x, P.y],
      N = window.GGNUTZEN,
      zur = (id, x, y) => {
        const l = GB3D.LIVE.get(id);
        if (!l) return null;
        const p = GB3D.toSite(l.r, x, y);
        return Math.hypot(p[0] - ich[0], p[1] - ich[1]);
      };
    if (N && N.LAMPEN)
      for (const lp of N.LAMPEN.values()) {
        const d = zur(lp.id, lp.n.x, lp.n.y);
        if (d !== null && d < NAH)
          L.push({
            key: lp.key,
            art: lp.elektrisch ? 'lampe' : 'kerze',
            d,
            an: () => lp.an,
            mach: () => N.schalte(lp.key, true),
          });
      }
    for (const q of GGFEUER.Q.values()) {
      const d = zur(q.id, q.x, q.y);
      if (d === null || d > NAH || q.sauna || q.zuber || (q.art === 'ofen' && !(N && N.drin(q.id, ich[0], ich[1]))))
        continue;
      L.push({
        key: 'feuer:' + q.key,
        art: 'feuer',
        d,
        an: () => q.brennt,
        mach: () => {
          if (q.brennt) return;
          ton('streichholz', 0.35);
          GGFEUER.einlegen(q.key);
          GGFEUER.anzuenden(q.key);
        },
      });
    }
    // the lamp of today's building one sits in
    for (const l of GLAMPS) {
      if (String(l.key).startsWith('gginnen') || !l.sw || !safe(() => l.room(P.x, P.y, P.feet + 1), false)) continue;
      L.push({
        key: 'heute:' + l.key,
        art: 'lampe',
        d: 1,
        an: () => GARTEN.isOn(l.key),
        mach: () => GARTEN.set(l.key, true, true),
      });
    }
    return L;
  }
  function abend() {
    if (R.abend) return void halt(true);
    if (!R.an) return;
    const t0 = CLOCK.t,
      morgen = sonne(t0) < -9,
      t1 = morgen ? VR.ziel(t0, sonne, 2.5, false) : VR.ziel(t0, sonne, -9.2, true);
    if (t1 === null) return void sage('Heute wird es hier nicht mehr richtig dunkel.');
    if (!DN.active || DN.mode !== 'auto') safe(() => setMode('auto'));
    const F = VR.fahrt(t0, t1, sonne),
      L = morgen ? [] : lichterHier(),
      B = new Map(L.map(l => [l.key, l])),
      plan = VR.lichter(L, F, sonne).map(q => ({ s: q.s, l: B.get(q.key), an: false }));
    R.abend = { F, t: 0, t0, t1, L: plan, wohin: morgen ? 'morgen' : 'abend' };
    R.n.abend++;
    CLOCK.wait(t1 - t0, morgen ? 'Nacht' : 'Abend', () => halt(false));
    if (CLOCK.warp) CLOCK.warp.r = 0.02;
    KERN.emit('ggverweilen:abend', { von: t0, bis: t1, dauer: F.dauer, lichter: L.length });
    malen();
  }
  function abendTakt(dt) {
    const A = R.abend;
    if (!A || HUD.open) return;
    const w = CLOCK.warp;
    if (!w) return void halt(false);
    A.t += dt;
    // the pace of the clock's own time-lapse, set anew for each step
    w.r = Math.max(0.02, (A.F.bei(A.t + dt) - CLOCK.t) / Math.max(dt, 1e-3));
    for (const q of A.L) if (A.t >= q.s && !q.an) anMachen(q);
  }
  function anMachen(q) {
    q.an = true;
    if (!q.l.an()) safe(() => q.l.mach());
  }
  function halt(hand) {
    const A = R.abend;
    if (!A) return;
    R.abend = null;
    if (hand) CLOCK.cancel();
    else {
      for (const q of A.L) if (!q.an) anMachen(q);
      R.lampen = A.L; // a lamp lit before night fell goes out when it does (gg/gg_nutzen.js): looked after for a while
      R.lampenT = 0;
      sage(A.wohin === 'morgen' ? `${CLOCK.hm()} Uhr. Guten Morgen.` : `${CLOCK.hm()} Uhr. Bleib, solange du magst.`);
    }
    KERN.emit('ggverweilen:da', { t: CLOCK.t, hand: !!hand });
    malen();
  }
  function ton(art, vol) {
    if (!audio.ready || !audio.ready()) return;
    const A = audio.raw(),
      x = GGVTON.rechne(art, Math.floor(Math.random() * 9));
    if (!A || !x) return;
    const b = A.ctx.createBuffer(1, x.length, GGVTON.SR);
    b.copyToChannel(x, 0);
    const s = A.ctx.createBufferSource(),
      g = A.ctx.createGain();
    s.buffer = b;
    g.gain.value = vol;
    s.connect(g);
    g.connect(A.sfx);
    s.start();
  }
  // ---------------- the camera: one's own eyes ----------------
  const _p = new THREE.Vector3(),
    _q = new THREE.Quaternion(),
    _q2 = new THREE.Quaternion(),
    _z = new THREE.Vector3(0, 0, 1),
    _M = new THREE.Matrix4(),
    _u = new THREE.Vector3(0, 1, 0);
  function richtung(yaw, pitch, roll, aus) {
    const y = (yaw * Math.PI) / 180,
      p = (pitch * Math.PI) / 180;
    _M.lookAt(_p.set(0, 0, 0), V(Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)), _u);
    aus.setFromRotationMatrix(_M);
    // roll > 0: the head leans to the right
    if (roll) aus.multiply(_q2.setFromAxisAngle(_z, (-roll * Math.PI) / 180));
    return aus;
  }
  function kamera() {
    const s = R.seat;
    if (!R.an || !s || PLAY.seat !== s || P.mode !== 'walk') return false;
    const c = P.cam || { x: s.x, y: s.y, z: s.eye };
    cam.near = 0.06;
    cam.far = FAR0();
    cam.up.set(0, 1, 0);
    let fov = VR.winkel(window.FOVX || FOV, R.zoom);
    const M = R.matte;
    if (M && M.k < 1) {
      const h = VR.hinein(M.von, M.rand, { p: M.auge, yaw: M.yaw, pitch: M.pitch }, M.k);
      cam.position.copy(V(...h.p));
      cam.quaternion.copy(richtung(h.yaw, h.pitch, h.roll * M.seite, _q));
      fov = M.von.fov + (fov - M.von.fov) * VR.glatt(M.k * 1.6);
    } else {
      cam.position.copy(V(c.x, c.y, c.z));
      cam.quaternion.copy(richtung(P.yaw, P.pitch, R.roll, _q));
      const B = R.von;
      if (B && B.t < B.T) {
        const k = VR.glatt(B.t / B.T);
        cam.position.lerpVectors(B.p, _p.copy(cam.position), k);
        cam.quaternion.slerpQuaternions(B.q, _q.copy(cam.quaternion), k);
        fov = B.fov + (fov - B.fov) * k;
      }
    }
    if (Math.abs(cam.fov - fov) > 1e-3) cam.fov = fov;
    cam.updateProjectionMatrix();
    return true;
  }
  // ---------------- coming to rest and getting up ----------------
  const nahe = () => (window.GG && window.GG.on) || (Math.abs(P.x) <= 60 && Math.abs(P.y) <= 65);
  const darf = s =>
    !!s &&
    (s.kind === 'sit' || s.kind === 'lie') &&
    !s.lock &&
    !s.drive &&
    s.ruhe !== false &&
    P.mode === 'walk' &&
    nahe() &&
    !(window.GL && window.GL.on) &&
    !(window.Z && window.Z.on) &&
    !NPCUI.cur();
  function beginn(s) {
    bauen();
    Object.assign(R, { seat: s, an: true, ruht: false, t: 0, zoom: 1, zoomZ: 1, wachT: 0, roll: 0, eye0: s.eye });
    Object.assign(R.dreh, { l: 0, r: 0, u: 0, d: 0, vx: 0, vy: 0 });
    const vorher = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
    R.von = Object.assign(vorher, { t: 0, T: CAM3.on ? 1.7 : 0.9 });
    R.war3 = CAM3.on;
    s.fp = true; // through one's own eyes (game/player.js CAM3.on)
    document.body.dataset.view = '1';
    CAMSET.fn = kamera;
    // time passes slowly here: 15 minutes a minute (never quicker than the player's own pace)
    CLOCK.drive(() => (R.an ? Math.min(0.25, CLOCK.RATES[CLOCK.rate] ? CLOCK.RATES[CLOCK.rate].r : 0.25) : 0));
    document.body.dataset.verweilt = '1';
    KERN.emit('ggverweilen:an', { kind: s.kind });
    markDirty(true);
  }
  function ruhe(v) {
    if (v === R.ruht) return;
    R.ruht = v;
    document.body.dataset.ruhe = v ? '1' : '';
    el.bar.hidden = !v;
    if (v) {
      R.n.ruhe++;
      html0 = '';
      // the thing chosen last is let go: with it its window and the coloured ground of the place finder (gg/gg_zonen.js)
      safe(() => (window.GG && window.GG.on ? window.GG.waehle(null) : GBAU.ui.sel && GBAU.select(0)));
      if (HUD.unlock) HUD.unlock();
      malen();
      requestAnimationFrame(() => el.bar.classList.add('da'));
      wach();
      // what no button says – once a visit
      if (R.n.ruhe === 1)
        sage(GGFINGER.an() ? 'Wischen: umsehen.' : 'Maus ziehen: umsehen. Mausrad: näher heran.', 4600);
    } else el.bar.classList.remove('da');
  }
  function ende() {
    if (!R.an) return;
    if (R.abend) halt(true);
    for (const t of TEILE) if (t.ende) safe(() => t.ende());
    if (R.zu) augen(false);
    ruhe(false);
    if (CAMSET.fn === kamera) CAMSET.fn = null;
    CLOCK.drive(null);
    if (R.matte) GGMATTE.auf();
    R.an = false;
    R.seat = null;
    R.matte = null;
    R.lampen = null;
    document.body.dataset.verweilt = '';
    document.body.dataset.view = CAM3.on ? '3' : '1';
    if (CAM3.on) CAM3.cur = Math.min(CAM3.cur, 1.2);
    if (el.zeile) el.zeile.hidden = true;
    KERN.emit('ggverweilen:aus', {});
    markDirty(true);
  }
  // ---------------- the hammock: gg/gg_nutzen.js asks before one sits down on a planned thing ----------------
  function baeume(x, y) {
    const L = [];
    safe(() => {
      // (a tree of today: [x, y, half its crown's width, height, kind])
      for (const t of GPLAN.site().trees || []) L.push({ x: t[0], y: t[1], h: t[3] || 6, w: 2 * (t[2] || 2) });
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          if (!e.vis) continue;
          const s = GPLAN.M.sizeAt(e.p, e.age === null ? 0 : e.age, e.seed);
          L.push({ x: e.x, y: e.y, h: s.h, w: s.w });
        }
    });
    return L.filter(t => Math.hypot(t.x - x, t.y - y) < 14);
  }
  // o: what PLAY.sit will get; w: { id, n: the use, l: the building }
  function vor(o, w) {
    if (!w || !w.n) return o;
    if (w.n.d === 'haengematte' && w.n.art === 'liegen') {
      const ich = [P.x, P.y],
        M = safe(() => GGMATTE.legen(w.id, w.n.i, ich), null);
      if (!M) return o;
      const b = VR.blick({ x: M.auge[0], y: M.auge[1], z: M.auge[2] }, M.yaw, baeume(M.auge[0], M.auge[1]));
      GGMATTE.schatten = b.krone ? 0.35 : 1;
      R.vormatte = {
        auge: M.auge,
        yaw: M.yaw,
        pitch: b.pitch,
        krone: b.krone,
        rand: M.rand,
        seite: GGMATTE.Z.seite,
        k: 0,
        von: { p: [cam.position.x, -cam.position.z, cam.position.y], yaw: P.yaw, pitch: P.pitch, fov: cam.fov },
      };
      Object.assign(o, { x: M.auge[0], y: M.auge[1], eye: M.auge[2], yaw: M.yaw, pitch: b.pitch, matte: true });
    }
    return o;
  }
  // ---------------- „Verweilen“: one click to the best place to rest ----------------
  // the hammock of the plan, then its benches and chairs outdoors – in the evening first those at a fire –, then the benches that stand here
  // today (the one by the brook first, however far away), then what is furnished; of equal ones the nearest → { a: its action, vor: [x, y] to stand
  // before it, yaw }
  const HEUTE = ['seat:garten:bank-am-bach', 'seat:garten:weisse-bank'];
  function platz() {
    const L = [],
      spaet = sonne(CLOCK.t) < 5;
    for (const a of KERN.acts()) {
      const id = String(a.id),
        g = id.match(/^gginnen:(\d+):(\d+)$/),
        h = HEUTE.indexOf(id);
      if (!g && h < 0) continue;
      const l = safe(() => a.label(), null),
        p = l ? safe(() => a.pos(), null) : null;
      if (!p || !/setzen|legen/i.test(l)) continue;
      const e = { a, vor: [p[0], p[1]], yaw: undefined, r: 3 + h };
      if (g) {
        const B = GB3D.LIVE.get(+g[1]),
          n = B && safe(() => GBINNEN.nutzenR(B.B.innen.raum, B.B.innen.liste)[+g[2]], null);
        if (!n) continue;
        const frei = B.it.typ === 'ding';
        e.r = !frei ? 5 : n.art === 'liegen' ? 0 : 2;
        if (frei) {
          // a step before it, looking at it
          e.vor = GB3D.toSite(B.r, n.x, n.y + 1.3);
          e.yaw = (Math.atan2(p[0] - e.vor[0], p[1] - e.vor[1]) * 180) / Math.PI;
        }
        if (spaet)
          for (const q of GGFEUER.Q.values()) {
            const F = q.art === 'ofen' || q.sauna || q.zuber ? null : GB3D.LIVE.get(q.id),
              f = F && GB3D.toSite(F.r, q.x, q.y);
            if (f && Math.hypot(f[0] - p[0], f[1] - p[1]) < 4.5) e.r = Math.min(e.r, -1);
          }
      }
      e.r += Math.min(0.9, Math.hypot(p[0] - P.x, p[1] - P.y) / 100);
      L.push(e);
    }
    return L.sort((a, b) => a.r - b.r)[0] || null;
  }
  let unterwegs = null; // { a, t, musik }: on the way there
  function hin() {
    if (R.an || PLAY.seat) return true;
    const z = platz();
    if (!z) {
      toast('Stell eine Bank oder eine Hängematte in den Garten.', 3600);
      return false;
    }
    const A = window.GGANSICHT;
    if (A && A.an) A.hier(z.vor[0], z.vor[1], { yaw: z.yaw });
    else {
      if (P.mode !== 'walk') GBAU.view('walk');
      Object.assign(P, { x: z.vor[0], y: z.vor[1], feet: KERN.ground(z.vor[0], z.vor[1]) || 0 });
      if (z.yaw !== undefined) P.yaw = P.body = z.yaw;
      markDirty(true);
    }
    unterwegs = { a: z.a, t: 0 };
    return true;
  }
  function ankommen(dt) {
    const w = unterwegs,
      A = window.GGANSICHT;
    w.t += dt;
    if (PLAY.seat || w.t > 12) unterwegs = null;
    // down there one stands before it for a moment, then sits down
    else if (P.mode === 'walk' && !(A && A.fliegt)) {
      w.da = (w.da || 0) + dt;
      if (w.da < 0.7) return;
      unterwegs = null;
      safe(() => w.a.run());
      if (w.musik && window.GGMUSIK && !window.GGMUSIK.an) safe(() => window.GGMUSIK.schalte(true));
    }
  }
  // a scene of the game's menu, and ?szenario=feierabend: the sun stands low, one sits by the brook (or where the plan has a better place), a guitar
  // plays – from there on the evening is one's own
  function feierabend() {
    if (PLAY.seat) PLAY.stand();
    if (CLOCK.warp) CLOCK.cancel();
    const t = VR.ziel(CLOCK.t, sonne, 9, true);
    if (t !== null) CLOCK.t = t;
    safe(() => setMode('auto'));
    safe(() => DN.update(true));
    if (P.mode !== 'walk' || !nahe()) go('garten');
    if (hin() && unterwegs) unterwegs.musik = true;
  }
  KERN.scenario('feierabend', {
    label: 'Feierabend im Garten',
    order: 11,
    ask: 'stellt die Spieluhr auf den frühen Abend',
    run: feierabend,
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'verweilen',
        name: 'Verweilen',
        order: 60,
        an: () => R.an || !!unterwegs,
        schalte: () => (R.an ? auf() : unterwegs ? (unterwegs = null) : hin()),
      });
  });
  // ---------------- per frame ----------------
  function takt(dt) {
    if (unterwegs) ankommen(dt);
    const s = PLAY.seat;
    if (s !== R.seat) {
      if (R.an) ende();
      if (darf(s)) {
        beginn(s);
        if (s.matte && R.vormatte) {
          R.matte = R.vormatte;
          R.n.matte++;
        }
      } else if (s && s.matte) GGMATTE.auf();
      R.vormatte = null;
    }
    if (!R.an) return vorbereiten(dt);
    if (P.mode !== 'walk') return ende();
    R.t += dt;
    if (R.von && R.von.t < R.von.T) {
      R.von.t += dt;
      markDirty();
    }
    // into the hammock, then with it
    const M = R.matte;
    if (M) {
      if (M.k < 1) {
        M.k = Math.min(1, M.k + dt / 2.7);
        GGMATTE.hinein(M.k);
        P.yaw = M.yaw;
        P.pitch = M.pitch;
        markDirty();
      }
      GGMATTE.takt(dt);
      const a = GGMATTE.auge();
      if (!a) return void auf();
      s.x = a[0];
      s.y = a[1];
      s.eye = a[2];
      // the head goes along with the cloth, the eyes hold against it a little
      R.roll = (GGMATTE.winkel * 180 * 0.62) / Math.PI;
    }
    // looking around with the arrow keys: it starts and stops softly
    const D = R.dreh,
      zx = (D.r - D.l) * 26,
      zy = (D.u - D.d) * 18,
      e = 1 - Math.exp(-dt * 4);
    D.vx += (zx - D.vx) * e;
    D.vy += (zy - D.vy) * e;
    if (Math.abs(D.vx) + Math.abs(D.vy) > 0.05) {
      P.yaw += D.vx * dt;
      P.pitch = VR.clamp(P.pitch + D.vy * dt, -75, 78);
      markDirty();
    }
    if (Math.abs(R.zoomZ - R.zoom) > 1e-3) {
      R.zoom = VR.naeher(R.zoom, R.zoomZ, dt);
      MOTION.lastMove = performance.now();
      markDirty();
    }
    if (!R.ruht && R.t > (M ? 3.6 : 3)) ruhe(true);
    if (R.ruht) {
      R.wachT += dt;
      if (R.wachT > 4.5 && !el.bar.matches(':hover')) el.bar.classList.add('leise');
      R.malT = (R.malT || 0) + dt;
      if (R.malT > 0.4) {
        R.malT = 0;
        malen();
      }
    }
    abendTakt(dt);
    if (R.lampen) {
      R.lampenT += dt;
      for (const q of R.lampen) if (!q.l.an()) safe(() => q.l.mach());
      if (R.lampenT > 4) R.lampen = null;
    }
    for (const t of TEILE) if (t.takt) safe(() => t.takt(dt));
  }
  // a hammock within a few steps: its cloth and the lying body are made ahead, so that getting in does not stutter
  let vorT = 0,
    bereit = false;
  function vorbereiten(dt) {
    vorT += dt;
    if (bereit || vorT < 1.5) return;
    vorT = 0;
    if (P.mode !== 'walk') return;
    for (const [id, E] of (window.GGINNEN && window.GGINNEN.ALL) || []) {
      const l = GB3D.LIVE.get(id);
      if (!l || Math.hypot(l.it.x - P.x, l.it.y - P.y) > 9) continue;
      if (E.things.some(t => t.e.d === 'haengematte' && t.g)) {
        // first the hammock, a moment later what the other parts need (the hands with the book)
        bereit = !!GGMATTE.S.gebaut;
        const f = () => safe(() => (bereit ? TEILE.forEach(t => t.bereit && t.bereit()) : GGMATTE.baue()));
        if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 900 });
        else setTimeout(f, 200);
        return;
      }
    }
  }
  KERN.tick(dt => safe(() => takt(dt)), 'gg/gg_verweilen');
  function teil(o) {
    const i = TEILE.findIndex(t => t.id === o.id);
    if (i >= 0) TEILE[i] = o;
    else TEILE.push(o);
    TEILE.sort((a, b) => (a.order || 50) - (b.order || 50));
    malen();
    return o;
  }
  const api = {
    R,
    TEILE,
    get an() {
      return R.an;
    },
    get ruht() {
      return R.ruht;
    },
    el,
    vor,
    teil,
    tu,
    taste,
    abend,
    augen,
    stups,
    auf,
    hin,
    platz,
    feierabend,
    ruhe,
    malen,
    sage,
    ton,
    lichterHier,
    kamera,
    stand: () => ({
      an: R.an,
      ruht: R.ruht,
      matte: R.matte ? { k: +R.matte.k.toFixed(2), krone: R.matte.krone, pitch: R.matte.pitch } : null,
      abend: R.abend
        ? {
            t: R.abend.t,
            dauer: R.abend.F.dauer,
            wohin: R.abend.wohin,
            n: R.abend.L.length,
            an: R.abend.L.filter(q => q.an).length,
          }
        : null,
      zu: R.zu,
      zoom: +R.zoom.toFixed(2),
      n: Object.assign({}, R.n),
    }),
  };
  return api;
})();
window.GGVERWEILEN = GGVERWEILEN;
