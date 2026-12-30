// ===================== natur-tagebuch: a real photo in front of the model – find where it was taken, compare (GGTBBLICK) =====================
// The stage of the diary (gg/gg_tagebuch.js opens it). The model's picture is the garden's own, drawn with the camera of the photo (game/camera.js
// CAMSET): place, heading, tilt, turn, angle of view; the photo is an image element over it. The photo's middle is the middle of the picture (the
// canvas is moved a little to the side, behind the panel), so the projection stays an ordinary one and the still picture is as fine as elsewhere.
//   finden     One goes to where one stood (a click and a drag in the small plan, W A S D, the mouse turns the view), clicks a spot in the photo and
//              the same spot in the model, a second pair – gg/gg_tagebuch_kamera.js works out the rest. More pairs make it better, sliders are
//              there for the last bit.
//   vergleich  photo and model side by side with a slider, one through the other, or all photos of the standpoint as a time-lapse that ends with
//              „so soll es werden“; the model as it is today or with the draft, in the light of the day the photo was taken.
// No shader, no texture, no light of its own; a spot in the model is found on the processor (rays into what stands near).
//   GGTBBLICK.finden({ bild, w, h, fov, sicher, start, platz?, standpunkte, frueher?: { bild, w, h, kam, wort }, entwurf?, stand?, titel, fertig(r), ab(stand) })
//                                                                r: { kam, sp | null, name, tiefe, paare }
//   GGTBBLICK.vergleich({ fotos: [{ id, w, h, kam, tag, zeit, wort }], i, hole(id, klein), titel, neu(), ausrichten(i), hin(), zu() })
//   GGTBBLICK.karte(w, h) → { M, h }: the garden of today as SVG and its measure (gg/gg_ansicht_rein.js miniMass)
//   GGTBBLICK.heute() → what stands in it: as GPLAN.site().buildings, on the slab the old garage
//   GGTBBLICK.zu() · .an · .S (tests)
import * as THREE from 'three';
import { $, cam, scene, stage } from '../core/head.js';
import { SAVE } from '../core/save.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from '../garden/stream_geo.js';
import { sunFollow } from '../garden/env.js';
import { P, setPhase } from '../game/walkable.js';
import { CAMSET, FAR0 } from '../game/camera.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGTBKAM } from './gg_tagebuch_kamera.js';
import { GGTBREIN } from './gg_tagebuch_rein.js';
export const GGTBBLICK = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_tagebuch_blick', e);
      return d;
    }
  };
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const ruhig = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // what is remembered between visits: photo or light of its day (gg/gg_tagebuch.js keeps the diary itself elsewhere)
  const KS = 'pav-gg-tagebuch-v1';
  if (!SAVE.keys().some(k => k.key === KS))
    SAVE.key(KS, {
      owner: 'Bautagebuch: Licht wie im Foto, Art des Vergleichs',
      kind: 'json',
      def: null,
      check: v => v === null || (!!v && v.v === 1 && typeof v === 'object'),
    });
  const wahl = Object.assign({ v: 1, licht: true, art: 'schieber' }, safe(() => SAVE.get(KS), null) || {});
  const merke = () => safe(() => SAVE.set(KS, { v: 1, licht: !!wahl.licht, art: wahl.art }));
  const S = {
    an: false,
    art: '',
    o: null,
    k: null, // the camera now
    hoch: 1.6, // … its height over the ground
    a: 4 / 3,
    r: { x: 0, y: 0, w: 0, h: 0 },
    el: null,
    q: {}, // the parts of the page
    paare: [],
    halb: null,
    erg: null,
    mix: 60,
    nurModell: false,
    zug: null,
    tasten: new Set(),
    flug: null,
    vor: null,
    cam0: null,
    aus: [],
    licht0: null,
    // compare
    i: 0,
    re: 'entwurf',
    teil: 0.5,
    film: { an: false, t: 0 },
    n: { strahlen: 0, ms: 0, netze: 0 },
    mini: null,
    vorlage: null, // an earlier photo from here instead of the model: { bild, w, h, kam, wort }
    zk: null, // … the camera the photos are laid into: { kam, w, h }
    platz: false, // it is known about where one stood
    schub: [0, 0],
    schnapp: null, // the model's picture for the magnifying glass
    zeiger: null,
  };

  // ---------------- the camera ----------------
  function kamera() {
    const k = S.k;
    if (!S.an || !k) return false;
    const A = GGTBKAM.achsen(k);
    cam.fov = GGTBKAM.leinwand(k.fov, S.r.h, Math.max(1, stage.clientHeight));
    cam.near = 0.1;
    cam.far = FAR0();
    cam.updateProjectionMatrix();
    cam.up.set(A.u[0], A.u[2], -A.u[1]);
    cam.position.set(k.x, k.z, -k.y);
    cam.lookAt(k.x + A.f[0], k.z + A.f[2], -(k.y + A.f[1]));
    return true;
  }
  // sun and shadow follow what is looked at: the model view's target a few metres ahead (game/game.js)
  function setze(k) {
    S.k = k;
    const A = GGTBKAM.achsen(k),
      d = 9;
    P.tgt = [k.x + A.f[0] * d, k.y + A.f[1] * d, clamp(k.z + A.f[2] * d, 0.3, 8)];
    P.r = d;
    P.az = GGTBKAM.norm(k.yaw + 180);
    P.el = clamp(-k.pitch, 2, 80);
    markDirty();
    male();
    if (S.halb) schnappe();
  }
  function fliege(k, T = 0.55) {
    if (!S.k || ruhig() || T <= 0) {
      S.flug = null;
      return setze(k);
    }
    S.flug = { A: S.k, B: k, t: 0, T };
  }
  const misch = (A, B, s) => ({
    x: A.x + (B.x - A.x) * s,
    y: A.y + (B.y - A.y) * s,
    z: A.z + (B.z - A.z) * s,
    yaw: GGTBKAM.norm(A.yaw + GGTBKAM.wrap(B.yaw - A.yaw) * s),
    pitch: A.pitch + (B.pitch - A.pitch) * s,
    roll: (A.roll || 0) + ((B.roll || 0) - (A.roll || 0)) * s,
    fov: GGTBKAM.fovVon(Math.exp(Math.log(GGTBKAM.T(A.fov)) * (1 - s) + Math.log(GGTBKAM.T(B.fov)) * s)),
  });

  // ---------------- the garden of today ----------------
  // A photo shows the garden as it stands: on the slab the old garage. The large house there is an idea one can try out (Falko, 23.12.2026) – no place
  // of this book is named after it, no plan here draws it, and while a photo lies over „today“ it is away.
  const heute = () => {
    const B = GPLAN.site().buildings;
    // (in building phase 0 the site itself names the old garage on the slab – or nothing, where a draft took it away)
    if (!B.some(b => b.key === 'pavillon')) return B;
    return B.filter(b => b.key !== 'garage').map(b =>
      b.key !== 'pavillon'
        ? b
        : {
            key: 'garage',
            name: 'Garage',
            g: 'f',
            h: 2.4,
            foot:
              b.platte ||
              GBLAGE.poly([
                [0, 0],
                [4, 0],
                [4, 4],
                [0, 4],
              ]),
          }
    );
  };

  // ---------------- the stage: where the photo lies ----------------
  const RAND = { finden: { l: 316, t: 58, b: 74 }, vergleich: { l: 0, t: 58, b: 144 } };
  // (a phone: the panel lies beneath the picture, as tall as shell/css/gg_tagebuch.css makes it there)
  const eng = H => (S.art === 'finden' ? { l: 0, t: 54, b: Math.round(H * 0.46) + 44 } : { l: 0, t: 124, b: 158 });
  function lege() {
    if (!S.an) return;
    const W = Math.max(320, stage.clientWidth),
      H = Math.max(240, stage.clientHeight),
      R = (S.schmal = W < 700) ? eng(H) : RAND[S.art] || RAND.vergleich,
      pad = S.schmal ? 8 : 16,
      fw = W - R.l - 2 * pad,
      fh = H - R.t - R.b - pad,
      h = Math.max(80, Math.min(fh, fw / S.a)),
      w = h * S.a,
      cx = R.l + (W - R.l) / 2,
      cy = R.t + (H - R.t - R.b) / 2;
    S.r = { x: cx - w / 2, y: cy - h / 2, w, h };
    const sx = Math.round(cx - W / 2),
      sy = Math.round(cy - H / 2);
    S.schub = [sx, sy];
    document.body.style.setProperty('--gg-tbk-x', sx + 'px');
    document.body.style.setProperty('--gg-tbk-y', sy + 'px');
    const q = S.q.rahmen;
    if (q) Object.assign(q.style, { left: S.r.x + 'px', top: S.r.y + 'px', width: w + 'px', height: h + 'px' });
    markDirty(true);
    male();
  }
  // a spot of the page → a spot of the photo (also beside it) and back
  const spot = e => {
    const b = S.el.getBoundingClientRect();
    return [(e.clientX - b.left - S.r.x) / S.r.w, (e.clientY - b.top - S.r.y) / S.r.h];
  };
  const seite = (u, v) => [S.r.x + u * S.r.w, S.r.y + v * S.r.h];
  const imFoto = (u, v) => u >= 0 && u <= 1 && v >= 0 && v <= 1;

  // ---------------- a spot in the model ----------------
  const RC = new THREE.Raycaster(),
    _s = new THREE.Sphere(),
    _v = new THREE.Vector3(),
    _o = new THREE.Vector3(),
    _d = new THREE.Vector3(),
    WEIT = 140;
  // what stands near enough to the ray and is solid: no people, no grass, no sky, no glass, no leaves
  function netze() {
    const L = [];
    scene.traverseVisible(m => {
      if (!m.isMesh || m.isSkinnedMesh || !m.geometry || !m.geometry.attributes.position) return;
      const M = Array.isArray(m.material) ? m.material[0] : m.material;
      if (!M || M.visible === false || M.side === THREE.BackSide || (M.transparent && M.opacity < 0.4)) return;
      if (M.colorWrite === false || !m.layers.test(RC.layers)) return;
      const G = m.geometry,
        n = (G.index ? G.index.count : G.attributes.position.count) / 3;
      if (!(n > 0)) return;
      let K = null;
      if (m.isInstancedMesh) {
        if (!m.count || n * m.count > 200000 || M.alphaTest > 0) return;
        if (!m.boundingSphere) m.computeBoundingSphere();
        K = m.boundingSphere;
      } else {
        if (n > 600000) return;
        if (!G.boundingSphere) G.computeBoundingSphere();
        K = G.boundingSphere;
      }
      if (!K || !(K.radius > 0)) return;
      _s.copy(K).applyMatrix4(m.matrixWorld);
      if (_s.radius > 500) return; // the land and the sky: the ground is asked of KERN
      if (_s.center.distanceTo(RC.ray.origin) - _s.radius > WEIT) return;
      if (RC.ray.distanceToPoint(_s.center) > _s.radius + 0.4) return;
      L.push(m);
    });
    return L;
  }
  const richt = (u, v) => {
    const d = GGTBKAM.strahl(S.k, S.a, u, v);
    _o.set(S.k.x, S.k.z, -S.k.y);
    _d.set(d[0], d[2], -d[1]);
    RC.set(_o, _d);
    RC.near = 0.15;
    RC.far = WEIT;
    return d;
  };
  // the spot under (u, v): the thing in front, a corner when one is close by; null: the sky
  function treffer(u, v) {
    const t0 = performance.now(),
      px = 5 / S.r.h,
      d0 = richt(u, v),
      L = netze(),
      T = [];
    let n = 0;
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ]) {
      if (n && performance.now() - t0 > 180) break; // a slow machine: the middle alone must do
      n++;
      richt(u + (i * px) / S.a, v + j * px);
      const h = safe(() => RC.intersectObjects(L, false)[0], null);
      if (h) T.push({ h, mitte: !i && !j });
    }
    S.n.strahlen += n;
    S.n.netze = L.length;
    S.n.ms = Math.round(performance.now() - t0);
    const zu = q => [q.x, -q.z, q.y];
    // beside the edge of something that stands in front, that is what was meant
    let best = null;
    for (const t of T)
      if (!best || (t.h.distance < best.h.distance * 0.94 && !t.mitte) || (t.mitte && t.h.distance < best.h.distance))
        best = t;
    // the ground
    const g = GGAR.strahlBoden([S.k.x, S.k.y, S.k.z], d0, boden, WEIT),
      gd = g ? Math.hypot(g[0] - S.k.x, g[1] - S.k.y, g[2] - S.k.z) : Infinity;
    if (!best && !g) return null;
    let p = best && best.h.distance < gd + 0.05 ? zu(best.h.point) : g,
      ecke = false;
    if (best && p !== g) {
      // a corner of what was hit: within a few pixels, on that thing, and of a face large enough to have corners one sees
      let nah = 8 / S.r.h;
      for (const { h } of T) {
        if (!h.face || h.distance > best.h.distance * 1.06) continue;
        const pos = h.object.geometry.attributes.position,
          E = [h.face.a, h.face.b, h.face.c].map(i => {
            _v.fromBufferAttribute(pos, i);
            if (h.object.isInstancedMesh && h.instanceId != null) {
              const M = new THREE.Matrix4();
              h.object.getMatrixAt(h.instanceId, M);
              _v.applyMatrix4(M);
            }
            const w = zu(_v.applyMatrix4(h.object.matrixWorld)),
              b = GGTBKAM.bild(S.k, S.a, w);
            return { w, x: b[0] * S.a, y: b[1], z: b[2] };
          });
        const lang = Math.max(...[0, 1, 2].map(i => Math.hypot(E[i].x - E[(i + 1) % 3].x, E[i].y - E[(i + 1) % 3].y)));
        if (lang * S.r.h < 26) continue;
        for (const q of E) {
          const d = Math.hypot(q.x - u * S.a, q.y - v);
          if (q.z > 0 && d < nah) {
            nah = d;
            p = q.w;
            ecke = true;
          }
        }
      }
    }
    return { p, tiefe: Math.hypot(p[0] - S.k.x, p[1] - S.k.y, p[2] - S.k.z), ecke };
  }

  // ---------------- a magnifying glass at the pointer ----------------
  const GLAS = 168,
    MAL = 3.2;
  // the model's picture as it stands, once it stands (the canvas can only be read in the task it was drawn in)
  function schnappe() {
    clearTimeout(S.schT);
    S.schnapp = null;
    if (S.art !== 'finden' || !S.halb || S.vorlage) return lupe();
    S.schT = setTimeout(() => {
      const G = window.GAME;
      if (!S.an || !S.halb || S.flug || S.zug || !G || !G.shot) return;
      safe(() => {
        G.shot();
        const cv = G.R.domElement,
          c = S.schC || (S.schC = document.createElement('canvas'));
        c.width = cv.width;
        c.height = cv.height;
        c.getContext('2d').drawImage(cv, 0, 0);
        S.schnapp = c;
      });
      lupe();
    }, 90);
  }
  function lupe(e) {
    if (e !== undefined) S.zeiger = e ? { clientX: e.clientX, clientY: e.clientY } : null;
    const q = S.q.lupe,
      z = S.zeiger;
    if (!q) return;
    const [u, v] = z ? spot(z) : [-1, -1],
      frueher = S.halb && S.vorlage,
      an =
        S.art === 'finden' &&
        !!z &&
        !(S.zug && S.zug.los && S.zug.m < 0) &&
        (S.halb ? !!S.schnapp || (frueher && imFoto(u, v)) : imFoto(u, v));
    q.hidden = !an;
    if (!an) return;
    const b = S.el.getBoundingClientRect(),
      x = z.clientX - b.left,
      y = z.clientY - b.top,
      W = b.width || 1,
      d = Math.min(2, window.devicePixelRatio || 1),
      n = GLAS / MAL; // how much of the page is seen through it (px)
    q.style.left = (x + 28 + GLAS > W - 8 ? x - 28 - GLAS : x + 28) + 'px';
    q.style.top = (y - GLAS - 22 < 58 ? y + 28 : y - GLAS - 22) + 'px';
    if (q.width !== GLAS * d) q.width = q.height = GLAS * d;
    const c = q.getContext('2d');
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, q.width, q.height);
    c.imageSmoothingQuality = 'high';
    if (S.halb && !frueher) {
      const m = S.schnapp.width / Math.max(1, stage.clientWidth);
      c.drawImage(
        S.schnapp,
        (x - S.schub[0] - n / 2) * m,
        (y - S.schub[1] - n / 2) * m,
        n * m,
        n * m,
        0,
        0,
        q.width,
        q.height
      );
      return faden(c, q.width);
    }
    const m = frueher ? S.q.b : S.q.a;
    if (!m.naturalWidth) return;
    let U = u,
      V = v,
      w = S.r.w,
      h = S.r.h;
    if (frueher) {
      // the earlier photo lies there turned a little: the glass shows the spot of it that is under the pointer
      const g = zurVorlage(u, v);
      if (!g) return void (q.hidden = true);
      [U, V] = g;
      w = h * (S.vorlage.w / S.vorlage.h);
    }
    const mx = m.naturalWidth / w,
      my = m.naturalHeight / h;
    c.fillStyle = '#26231d';
    c.fillRect(0, 0, q.width, q.height);
    c.drawImage(
      m,
      U * m.naturalWidth - (n / 2) * mx,
      V * m.naturalHeight - (n / 2) * my,
      n * mx,
      n * my,
      0,
      0,
      q.width,
      q.height
    );
    faden(c, q.width);
  }
  // the cross in the glass: open in the middle, so that one sees what it points at
  function faden(c, g) {
    const m = g / 2,
      k = g / 168;
    for (const [w, f] of [
      [3.4 * k, 'rgba(0,0,0,.45)'],
      [1.4 * k, '#fff'],
    ]) {
      c.lineWidth = w;
      c.strokeStyle = f;
      c.beginPath();
      for (const [x, y] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        c.moveTo(m + x * 7 * k, m + y * 7 * k);
        c.lineTo(m + x * 26 * k, m + y * 26 * k);
      }
      c.stroke();
    }
  }

  // ---------------- an earlier photo from here instead of the model ----------------
  // Two photos of the same place are more alike than a photo and a model: from the second one on the earlier photo lies behind the new one, drawn as
  // the camera of now would have seen it. A spot in it is a way to look; how far to go along it the model knows.
  const TIEFE = () => (S.o && S.o.tiefe) || 12;
  function zurVorlage(u, v) {
    const T = S.vorlage,
      aT = T.w / T.h,
      I = GGTBKAM.umkehr(GGTBKAM.abbildung(S.k, S.a, T.kam, aT, TIEFE()));
    if (!I) return null;
    const q = GGTBKAM.durch(I, u * S.a, v);
    return q[2] > 0 ? [q[0] / aT, q[1]] : null;
  }
  function trefferVorlage(u, v) {
    const q = zurVorlage(u, v),
      T = S.vorlage;
    if (!q || !imFoto(q[0], q[1])) return null;
    const alt = [S.k, S.a];
    S.k = T.kam;
    S.a = T.w / T.h;
    const t = safe(() => treffer(q[0], q[1]), null),
      d = GGTBKAM.strahl(T.kam, S.a, q[0], q[1]);
    [S.k, S.a] = alt;
    const w = clamp(t ? t.tiefe : TIEFE(), 2, 120);
    return { p: [T.kam.x + d[0] * w, T.kam.y + d[1] * w, T.kam.z + d[2] * w], tiefe: w, ecke: false };
  }
  function vorlage(an) {
    const F = S.o.frueher;
    S.vorlage = an && F ? F : null;
    S.el.dataset.vorlage = S.vorlage ? '1' : '';
    const b = S.q.b;
    b.hidden = !S.vorlage;
    if (S.vorlage && b.dataset.id !== 'v') {
      b.dataset.id = 'v';
      b.src = F.bild;
    }
    for (const k of S.el.querySelectorAll('[data-tbk-hinten]')) {
      const da = (k.dataset.tbkHinten === 'foto') === !!S.vorlage;
      k.classList.toggle('on', da);
      k.setAttribute('aria-pressed', String(da));
    }
    const r = S.el.querySelector('.gg-tbk-fuss .gg-tbk-regler span');
    if (r) r.textContent = S.vorlage ? F.wort : 'Modell';
    schnappe();
    sageStand();
    seiteStand();
    male();
  }

  // ---------------- the light of the day the photo was taken ----------------
  const tagNr = () => Math.floor(CLOCK.t / 1440);
  function licht(tag, zeit) {
    if (!wahl.licht || !tag) return lichtZurueck();
    if (!S.licht0) S.licht0 = { e0: DN.e0, t: CLOCK.t };
    const [y, m, d] = tag.split('-').map(Number),
      [h, min] = (zeit || '13:00').split(':').map(Number),
      e = Date.UTC(y, m - 1, d) / 864e5;
    safe(() => {
      DN.e0 = e - tagNr();
      CLOCK.t = tagNr() * 1440 + h * 60 + min;
      CLOCK.ui();
    });
    markDirty(true);
  }
  function lichtZurueck() {
    const L = S.licht0;
    if (!L) return;
    S.licht0 = null;
    safe(() => {
      DN.e0 = L.e0;
      CLOCK.t = L.t;
      CLOCK.ui();
    });
    markDirty(true);
  }

  // ---------------- begin and end ----------------
  const sicht = () => ({
    mode: P.mode,
    tgt: P.tgt.slice(),
    r: P.r,
    az: P.az,
    el: P.el,
    tx: P.tx,
    ty: P.ty,
    th: P.th,
    x: P.x,
    y: P.y,
    feet: P.feet,
    yaw: P.yaw,
    pitch: P.pitch,
  });
  const NAME = { top: 'plan', orbit: 'vogel', walk: 'fuss' };
  const vorher = on => {
    const A = window.GGANSICHT,
      ph = S.vor ? (on ? 0 : S.vor.phase) : window.PHASE | 0;
    if (A && A.an && !!A.vorherAn !== !!on) A.vorher(!!on, !!on);
    if ((window.PHASE | 0) !== ph) setPhase(ph);
  };
  function buehne(art, o) {
    if (S.an) ende(true);
    const A = window.GGANSICHT,
      G = window.GG;
    // the garden of another year has a day of its own: back to today before anything is remembered
    safe(() => window.GGJAHRE && window.GGJAHRE.an && window.GGJAHRE.zeige(false));
    if (!S.vor) {
      S.vor = Object.assign(sicht(), {
        vorher: !!(A && A.vorherAn),
        luft: !!(window.GGLUFT && window.GGLUFT.an),
        phase: window.PHASE | 0,
      });
      if (S.vor.luft) safe(() => window.GGLUFT.zeige(false));
      safe(() => window.GGSONNE && window.GGSONNE.an && window.GGSONNE.zeige(false));
      safe(() => window.GGMASSE && window.GGMASSE.misst && window.GGMASSE.messen(false));
      safe(() => window.GGZONEN && window.GGZONEN.zeige(null));
      safe(() => window.GGGEIST && window.GGGEIST.weg());
      if (G && G.on) {
        safe(() => G.arm(null));
        safe(() => G.waehle(null));
      }
      if (P.mode !== 'orbit' && A && A.geh) A.geh('vogel', { sofort: true, ganz: true });
      S.cam0 = CAMSET.fn;
      CAMSET.fn = kamera;
    }
    S.an = true;
    S.art = art;
    S.o = o;
    S.flug = null;
    S.zug = null;
    S.halb = null;
    S.erg = null;
    S.paare = [];
    S.basis = null;
    S.vorlage = null;
    S.schnapp = null;
    S.zeiger = null;
    S.tasten.clear();
    S.nurModell = false;
    S.film = { an: false, t: 0 };
    document.body.dataset.ggtbk = art;
    baue();
    if (!S.aus.length) {
      S.aus.push(KERN.tick(takt, 'gg/gg_tagebuch_blick'));
      const f = () => lege();
      window.addEventListener('resize', f);
      S.aus.push(() => window.removeEventListener('resize', f));
      // a page left meanwhile must not keep the photo's day as the garden's
      window.addEventListener('pagehide', lichtZurueck);
      S.aus.push(() => window.removeEventListener('pagehide', lichtZurueck));
    }
  }
  function ende(bleibt) {
    if (!S.an) return false;
    S.an = bleibt ? S.an : false;
    if (S.el) S.el.remove();
    S.el = null;
    S.q = {};
    S.mini = null;
    clearTimeout(S.schT);
    clearTimeout(S.planT);
    S.zk = null;
    if (S.schC) S.schC.width = S.schC.height = 0; // (the glass's picture is as large as the canvas)
    S.schC = S.schnapp = null;
    if (bleibt) return true;
    CAMSET.fn = S.cam0 || null;
    S.cam0 = null;
    S.k = null;
    for (const f of S.aus.splice(0)) f();
    delete document.body.dataset.ggtbk;
    document.body.style.removeProperty('--gg-tbk-x');
    document.body.style.removeProperty('--gg-tbk-y');
    lichtZurueck();
    const v = S.vor,
      A = window.GGANSICHT;
    S.vor = null;
    if (v) {
      vorher(v.vorher);
      if ((window.PHASE | 0) !== v.phase) setPhase(v.phase);
      safe(() => {
        if (v.mode === 'orbit') Object.assign(P, { tgt: v.tgt, r: v.r, az: v.az, el: v.el });
        else {
          if (A && A.geh) A.geh(NAME[v.mode], { sofort: true });
          if (v.mode === 'walk')
            Object.assign(P, { x: v.x, y: v.y, feet: v.feet, yaw: v.yaw, body: v.yaw, pitch: v.pitch });
          else Object.assign(P, { tx: v.tx, ty: v.ty, th: v.th });
        }
        if (v.luft) window.GGLUFT.zeige(true);
      });
    }
    markDirty(true);
    return true;
  }

  // the model as this camera sees it, with the draft: one frame, the camera and everything else back in the same task (as gg/gg_heft.js does) → data URL
  function modellbild(k, a, breit = 1200) {
    const G = window.GAME;
    if (!G || !G.shot || S.an) return '';
    const alt = { mode: P.mode, tgt: P.tgt.slice(), r: P.r, fn: CAMSET.fn, k: S.k, rr: S.r, a: S.a },
      cv = G.R.domElement,
      H = Math.max(1, stage.clientHeight),
      h = Math.min(H, stage.clientWidth / a),
      mass = cv.height / H,
      war = !!(window.GGANSICHT && window.GGANSICHT.vorherAn);
    try {
      vorher(false);
      S.an = true;
      S.r = { x: 0, y: 0, w: h * a, h };
      S.a = a;
      CAMSET.fn = kamera;
      P.mode = 'orbit';
      setze(k);
      sunFollow(P.tgt[0], P.tgt[1]);
      markDirty(true);
      G.shot();
      const c = document.createElement('canvas'),
        w = Math.min(breit, Math.round(h * a * mass));
      c.width = w;
      c.height = Math.round(w / a);
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(
        cv,
        (cv.width - h * a * mass) / 2,
        (cv.height - h * mass) / 2,
        h * a * mass,
        h * mass,
        0,
        0,
        c.width,
        c.height
      );
      return c.toDataURL('image/jpeg', 0.88);
    } finally {
      S.an = false;
      CAMSET.fn = alt.fn;
      S.k = alt.k;
      S.r = alt.rr;
      S.a = alt.a;
      P.mode = alt.mode;
      P.tgt = alt.tgt;
      P.r = alt.r;
      vorher(war);
      markDirty(true);
    }
  }

  // ---------------- the page ----------------
  const IC = {
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    kamera: '<path d="M2 5.6h2.6L5.7 4h4.6l1.1 1.6H14v7.2H2z"/><circle cx="8" cy="9" r="2.4"/>',
    spiel: '<path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/>',
    pause: '<path d="M5.2 3.5v9M10.8 3.5v9" stroke-width="2.6"/>',
    zurueck: '<path d="M9.5 3 4.5 8l5 5"/>',
    sonne:
      '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.5 3.5l1 1M11.5 11.5l1 1M3.5 12.5l1-1M11.5 4.5l1-1"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    fuss: '<circle cx="8" cy="3" r="1.6"/><path d="M8 5v5M8 6.5 5 8.5M8 6.5l3 1.5M8 10l-2.5 4M8 10l2.5 4"/>',
    ziel: '<circle cx="8" cy="8" r="5"/><path d="M8 1.5V5M8 11v3.5M1.5 8H5M11 8h3.5"/>',
  };
  const ic = (n, s = 15) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
  function baue() {
    const el = document.createElement('div');
    el.id = 'ggtbk';
    el.className = 'gg-tbk';
    el.dataset.art = S.art;
    el.innerHTML =
      '<div class="gg-tbk-feld"></div><div class="gg-tbk-rahmen"><img class="gg-tbk-b" alt="" hidden draggable="false"><div class="gg-tbk-halb"><img class="gg-tbk-a" alt="" draggable="false"></div></div><svg class="gg-tbk-svg" aria-hidden="true"></svg><canvas class="gg-tbk-lupe" hidden></canvas>' +
      '<header class="gg-tbk-kopf"></header><div class="gg-tbk-wort" role="status" aria-live="polite"></div>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    S.el = el;
    S.q = {
      feld: el.querySelector('.gg-tbk-feld'),
      rahmen: el.querySelector('.gg-tbk-rahmen'),
      a: el.querySelector('.gg-tbk-a'),
      b: el.querySelector('.gg-tbk-b'),
      halb: el.querySelector('.gg-tbk-halb'),
      svg: el.querySelector('.gg-tbk-svg'),
      kopf: el.querySelector('.gg-tbk-kopf'),
      wort: el.querySelector('.gg-tbk-wort'),
      lupe: el.querySelector('.gg-tbk-lupe'),
    };
    // what happens here stays here: the garden behind neither turns nor chooses
    for (const k of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('click', klick);
    el.addEventListener('input', eingabe);
    el.addEventListener('change', eingabe);
    const f = S.q.feld;
    f.addEventListener('pointerdown', ab);
    f.addEventListener('pointermove', zieh);
    f.addEventListener('pointerup', auf);
    f.addEventListener('pointercancel', () => (S.zug = null));
    f.addEventListener('pointerleave', () => lupe(null));
    f.addEventListener('wheel', rad, { passive: false });
  }
  const wort = t => {
    const w = S.q.wort;
    if (!w) return;
    w.innerHTML = t || '';
    w.hidden = !t;
  };

  // ================ find where it was taken ================
  function finden(o) {
    buehne('finden', o);
    S.a = o.w / o.h;
    S.mix = 62;
    S.hoch = 1.6;
    vorher(true); // the real garden is the one of today
    licht(o.tag, o.zeit);
    S.q.a.src = o.bild;
    S.q.kopf.innerHTML = `<button type="button" class="gg-btn sm" data-tbk="ab">${ic('zurueck', 13)}Zurück</button><b>Wo wurde das Foto gemacht?</b><span class="gg-tbk-leise">${esc(o.titel || '')}</span>`;
    const s = document.createElement('aside');
    s.className = 'gg-tbk-seite';
    S.el.appendChild(s);
    S.q.seite = s;
    const b = document.createElement('footer');
    b.className = 'gg-tbk-fuss';
    b.innerHTML =
      '<label class="gg-tbk-regler"><span>Modell</span><input type="range" min="0" max="100" step="1" data-tbk-mix aria-label="Wie stark das Foto zu sehen ist"><span>Foto</span></label>' +
      (window.GGFINGER && window.GGFINGER.an()
        ? '<span class="gg-tbk-leise">Wischen dreht den Blick</span>'
        : '<span class="gg-tbk-leise">Ziehen dreht den Blick, <span class="gg-key">W</span> <span class="gg-key">A</span> <span class="gg-key">S</span> <span class="gg-key">D</span> gehen, das Mausrad zoomt</span>');
    if (o.frueher)
      b.insertAdjacentHTML(
        'afterbegin',
        `<span class="gg-tbk-hinten" role="group" aria-label="Was hinter dem Foto liegt"><button type="button" class="gg-chip sm" data-tbk-hinten="foto">Foto vom ${esc(o.frueher.wort)}</button><button type="button" class="gg-chip sm" data-tbk-hinten="modell">Modell</button></span>`
      );
    // what is being built stands on the photo, and perhaps already where the draft has it: near things say best where one stood
    if (o.entwurf)
      b.insertAdjacentHTML(
        'afterbegin',
        '<button type="button" class="gg-chip sm gg-tbk-mit" data-tbk-mit aria-pressed="false" title="Zeigt auch das Geplante. Gut, wenn es auf dem Foto schon steht">Mit Entwurf</button>'
      );
    S.el.appendChild(b);
    S.q.mix = b.querySelector('[data-tbk-mix]');
    S.q.mix.value = S.mix;
    S.fs = { sp: o.sp || null, name: '', tief: 0 };
    const k = o.start || anfang(o);
    S.platz = !!o.platz;
    S.hoch = clamp(k.z - boden(k.x, k.y), 0.2, 12);
    seiteBau();
    lege();
    setze({ roll: 0, ...k });
    // found before, or broken off: the spots are there again
    const alt = o.stand;
    if (alt && alt.paare && alt.paare.length) {
      S.paare = alt.paare.map(q => ({ u: q.u, v: q.v, p: q.p.slice() }));
      S.basis = alt.basis || null;
      S.erg = { k: S.k, fehler: fehlerNun(), guete: '', zweifel: -1, spanne: 1, weg: 0 };
      S.erg.guete = Math.max(...S.erg.fehler) < 0.01 ? 'gut' : 'hand';
      if (S.paare.length > 1) seiteStand();
    }
    vorlage(!!o.frueher && !S.paare.length);
    sageStand();
    markDirty(true);
    return true;
  }
  // without a hint: at the way in, looking into the garden
  function anfang(o) {
    const v = S.vor,
      fov = o.fov || 53;
    if (v && v.mode === 'walk' && LAGE.zurueck(v.x, v.y).every(q => Math.abs(q) < 60))
      return { x: v.x, y: v.y, z: boden(v.x, v.y) + 1.6, yaw: GGTBKAM.norm(v.yaw), pitch: -2, roll: 0, fov };
    const m = LAGE.nach(1, -30),
      z = LAGE.nach(1, -10);
    return {
      x: m[0],
      y: m[1],
      z: boden(m[0], m[1]) + 1.6,
      yaw: GGAR.yawTo(m[0], m[1], z[0], z[1]),
      pitch: -2,
      roll: 0,
      fov,
    };
  }
  const MW = 276,
    MH = 268;
  function miniKarte(w = MW, h = MH) {
    const site = GPLAN.site(),
      L = {
        grenze: site.boundary,
        wege: site.paths,
        haeuser: heute().map(b => b.foot),
        dinge: [],
        pflanzen: [],
        bach: [],
      },
      tl = STREAM.tLim;
    for (let t = tl[0]; t <= tl[1]; t += 3) L.bach.push(STREAM.wpt(t, STREAM.cOff(t)));
    for (const t of site.trees) L.pflanzen.push({ x: t[0], y: t[1], r: t[2] });
    const M = GGAR.miniMass(GGAR.rahmen(site.boundary, LAGE), w, h, 6);
    return { M, h: GGAR.miniBild(M, L) };
  }
  function seiteBau() {
    const o = S.o,
      K = safe(miniKarte, null),
      SP = o.standpunkte || [];
    S.mini = K && K.M;
    let h = '<div class="gg-tbk-in">';
    h += `<section><h4><i>1</i>Wo hast du gestanden?</h4><p>Hinklicken und in die Richtung ziehen, in die du geschaut hast.</p>`;
    if (K) {
      h += `<svg class="gg-tbk-mini" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}" role="img" aria-label="Plan des Gartens – klicken setzt den Standpunkt">${K.h}`;
      for (const s of SP) {
        const c = K.M.zu(s.kam.x, s.kam.y);
        h += `<g class="gg-tbk-alt" data-sp="${esc(s.id)}"><title>${esc(s.name)}</title><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="6"/></g>`;
      }
      h += '<polygon class="gg-ansicht-m-kegel" points=""/><circle class="gg-ansicht-m-ich" r="5"/></svg>';
    }
    if (SP.length)
      h += `<div class="gg-tbk-sp"><small>Wie bei einem früheren Foto?</small>${SP.slice(0, 5)
        .map(
          s =>
            `<button type="button" class="gg-chip sm" data-sp="${esc(s.id)}">${ic('kamera', 12)}${esc(s.name)}</button>`
        )
        .join('')}</div>`;
    h +=
      '</section><section class="gg-tbk-p"><h4><i>2</i>Zwei Stellen markieren</h4><div data-tbk-paare></div></section>';
    h += '<details class="gg-tbk-fein"><summary>Fein einstellen</summary>';
    for (const [k, name, a, b, st] of [
      ['fov', 'Bildwinkel', 15, 95, 0.5],
      ['pitch', 'Neigung', -40, 40, 0.25],
      ['roll', 'Drehung', -12, 12, 0.1],
      ['hoch', 'Höhe', 0.2, 8, 0.05],
    ])
      h += `<label class="gg-tbk-s"><span>${name}</span><input type="range" min="${a}" max="${b}" step="${st}" data-tbk-s="${k}"><output></output></label>`;
    h +=
      '</details></div><div class="gg-tbk-unten"><div data-tbk-erg role="status" aria-live="polite"></div><label class="gg-tbk-name"><span>Standpunkt</span>';
    h += `<select data-tbk-wahl><option value="">neuer Standpunkt</option>${SP.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>`;
    h +=
      '<input type="text" maxlength="60" data-tbk-name aria-label="Name des Standpunkts" placeholder="Name, z. B. Blick zum Bungalow">';
    h += `<button type="button" class="gg-btn pri" data-tbk="fertig">Standpunkt speichern</button></div>`;
    S.q.seite.innerHTML = h;
    const m = S.q.seite.querySelector('.gg-tbk-mini');
    if (m) {
      const wo = e => {
        const b = m.getBoundingClientRect();
        return [((e.clientX - b.left) / b.width) * MW, ((e.clientY - b.top) / b.height) * MH];
      };
      m.addEventListener('pointerdown', e => {
        if (e.target.closest('[data-sp]')) return;
        const p = wo(e),
          w = S.mini.von(p[0], p[1]);
        safe(() => m.setPointerCapture(e.pointerId));
        S.mz = { p };
        S.flug = null;
        S.basis = null;
        S.platz = true;
        setze({ ...S.k, x: w[0], y: w[1], z: boden(w[0], w[1]) + S.hoch });
        seiteStand();
      });
      m.addEventListener('pointermove', e => {
        if (!S.mz) return;
        const p = wo(e);
        if (Math.hypot(p[0] - S.mz.p[0], p[1] - S.mz.p[1]) < 5) return;
        const w = S.mini.von(p[0], p[1]);
        setze({ ...S.k, yaw: GGAR.yawTo(S.k.x, S.k.y, w[0], w[1]), pitch: -2, roll: 0 });
        seiteStand();
      });
      const los = () => {
        if (!S.mz) return;
        S.mz = null;
        if (S.paare.length) loese(true);
        else seiteStand();
        sageStand();
      };
      m.addEventListener('pointerup', los);
      m.addEventListener('pointercancel', los);
    }
    seiteStand();
  }
  // where the look goes: the building of today nearest to the middle of the picture, else the compass
  function blickName() {
    const k = S.k;
    if (!k) return '';
    let best = null;
    const L = safe(heute, []).map(b => ({
      name: b.name,
      g: b.g,
      c: [b.foot.reduce((s, p) => s + p[0], 0) / b.foot.length, b.foot.reduce((s, p) => s + p[1], 0) / b.foot.length],
    }));
    for (const b of L) {
      const d = Math.hypot(b.c[0] - k.x, b.c[1] - k.y),
        w = Math.abs(GGTBKAM.wrap(GGAR.yawTo(k.x, k.y, b.c[0], b.c[1]) - k.yaw));
      if (d > 34 || w > 24) continue;
      const q = w + d * 0.9;
      if (!best || q < best.q) best = { q, b };
    }
    if (best) return 'Blick ' + (best.b.g === 'f' ? 'zur ' : 'zum ') + best.b.name;
    const R = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
    return 'Blick nach ' + R[Math.round(k.yaw / 45) % 8];
  }
  const GUT =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg>';
  function paareHtml() {
    const n = S.paare.length,
      E = S.erg;
    let h =
      n || S.halb
        ? ''
        : `<p>${S.vorlage ? 'Erst im neuen Foto, dann dieselbe im früheren' : 'Erst im Foto, dann dieselbe im Modell'}: eine Hausecke, ein Pfosten, der Fuß eines Baums. Den Rest rechnet der Garten aus.</p>`;
    if (n || S.halb) {
      h += '<ul class="gg-tbk-l">';
      S.paare.forEach((p, i) => {
        const f = E && E.fehler ? E.fehler[i] : 0,
          schlecht = E && (E.zweifel === i || f > 0.02),
          was = !schlecht
            ? n > 1
              ? 'liegt aufeinander'
              : 'gesetzt'
            : E.zweifel === i
              ? 'passt nicht zu den anderen'
              : 'liegt daneben';
        h += `<li class="${schlecht ? 'schlecht' : 'ok'}"><b>${i + 1}</b><span>${was}</span><button type="button" class="gg-sq sm" data-tbk-weg="${i}" aria-label="Stelle ${i + 1} entfernen" title="Diese Stelle entfernen">${ic('x', 11)}</button></li>`;
      });
      if (S.halb)
        h += `<li class="halb"><b>${n + 1}</b><span>${S.vorlage ? 'jetzt im früheren Foto …' : 'jetzt im Modell …'}</span><button type="button" class="gg-sq sm" data-tbk-weg="-1" aria-label="Zurücknehmen" title="Zurücknehmen (Esc)">${ic('x', 11)}</button></li>`;
      h += '</ul>';
    }
    return h;
  }
  const ergHtml = () =>
    S.paare.length >= 2 && !S.halb && S.erg
      ? `<p class="gg-tbk-erg ${S.erg.guete}">${S.erg.guete === 'gut' ? GUT : ''}<span>${ergText()}</span></p>`
      : '';
  function ergText() {
    const E = S.erg;
    if (!E) return '';
    if (E.guete === 'gut') {
      // two things far away say well which way one looked, but not to half a metre where one stood: what is near may still lie beside itself
      const k = E.k || S.k,
        fern = S.paare.every(q => Math.hypot(q.p[0] - k.x, q.p[1] - k.y) > 12);
      return (
        '<b>Das passt.</b>' +
        (fern && S.paare.length < 4 ? ' Liegt etwas in der Nähe daneben, nimm es als weitere Stelle dazu.' : '')
      );
    }
    if (E.guete === 'hand') return 'Von Hand verschoben. Ziehst du eine Stelle zurecht, rechnet der Garten neu.';
    if (E.zweifel >= 0)
      return `Stelle ${E.zweifel + 1} passt nicht zu den anderen. Nimm sie heraus oder zieh sie zurecht.`;
    if (!S.platz) return 'Zeig noch im Plan, wo du ungefähr gestanden hast. Dann rechnet der Garten neu.';
    if (E.spanne < 0.12) return 'Die Stellen liegen zu nah beieinander. Nimm eine, die weiter weg ist.';
    if (E.guete === 'fast') return 'Fast. Eine dritte Stelle macht es genau.';
    if (E.weg > 4.5)
      return `Danach hättest du ${Math.round(E.weg)} m daneben gestanden. Stimmt der Platz im Plan, sind es dieselben Stellen?`;
    return 'So passt es noch nicht. Sind es wirklich dieselben Stellen? Zieh sie zurecht oder nimm eine dritte.';
  }
  function sageStand() {
    if (S.art !== 'finden') return;
    const n = S.paare.length;
    if (S.halb)
      wort(
        `<b>Dieselbe Stelle ${S.vorlage ? 'im früheren Foto' : 'im Modell'}</b> markieren${window.GGFINGER && window.GGFINGER.an() ? '' : ' <span class="gg-key">Esc</span>'}`
      );
    else if (!n && !S.platz)
      wort(
        S.schmal
          ? 'Zuerst unten im Plan: <b>Wo hast du gestanden?</b>'
          : 'Zuerst links im Plan: <b>Wo hast du gestanden?</b>'
      );
    else if (!n)
      wort(`Eine feste Stelle <b>im ${S.vorlage ? 'neuen ' : ''}Foto</b> markieren, zum Beispiel eine Hausecke`);
    else if (n === 1)
      wort(
        `Gut. Jetzt eine zweite Stelle <b>im ${S.vorlage ? 'neuen ' : ''}Foto</b>, möglichst weit weg von der ersten`
      );
    else wort('');
  }
  function seiteStand() {
    const s = S.q.seite,
      k = S.k;
    if (!s || !k) return;
    const m = s.querySelector('.gg-tbk-mini');
    if (m && S.mini) {
      const q = GGAR.miniIch(S.mini, k.x, k.y, k.yaw, 40),
        half = (Math.atan(GGTBKAM.T(k.fov) * S.a) * 180) / Math.PI,
        a = ((k.yaw - (S.mini.achse || 0)) * Math.PI) / 180,
        r = 46,
        e = d => [q.cx + Math.sin(a + (d * Math.PI) / 180) * r, q.cy - Math.cos(a + (d * Math.PI) / 180) * r];
      m.querySelector('.gg-ansicht-m-kegel').setAttribute(
        'points',
        [[q.cx, q.cy], e(-half), e(0), e(half)].map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')
      );
      const c = m.querySelector('.gg-ansicht-m-ich');
      c.setAttribute('cx', q.cx.toFixed(1));
      c.setAttribute('cy', q.cy.toFixed(1));
    }
    for (const [q, h] of [
      ['[data-tbk-paare]', paareHtml()],
      ['[data-tbk-erg]', ergHtml()],
    ]) {
      const p = s.querySelector(q);
      if (p && p.dataset.h !== h) {
        p.dataset.h = h;
        p.innerHTML = h;
      }
    }
    for (const i of s.querySelectorAll('[data-tbk-s]')) {
      const q = i.dataset.tbkS,
        v = q === 'hoch' ? S.hoch : k[q] || 0;
      if (document.activeElement !== i) i.value = v;
      const out = i.parentNode.querySelector('output');
      if (out)
        out.textContent = q === 'hoch' ? GGTBREIN.de(v, 1) + ' m' : GGTBREIN.de(Math.round(v * 10) / 10, 1) + '°';
    }
    const n = s.querySelector('[data-tbk-name]'),
      w = s.querySelector('[data-tbk-wahl]');
    if (w && document.activeElement !== w) w.value = S.fs.sp || '';
    if (n) {
      n.hidden = !!S.fs.sp;
      if (!S.fs.eigen && document.activeElement !== n) n.value = blickName();
    }
  }
  // the camera out of the pairs
  function loese(still) {
    if (!S.paare.length) {
      S.erg = null;
      seiteStand();
      sageStand();
      return;
    }
    const start = { ...S.k, roll: 0 },
      E = GGTBKAM.loese(S.paare, S.basis || start, { a: S.a, fovSicher: !!S.o.sicher });
    if (!E) return;
    S.erg = E;
    S.hoch = clamp(E.k.z - boden(E.k.x, E.k.y), 0.1, 30);
    if (S.zug || still) {
      S.flug = null;
      setze(E.k);
    } else fliege(E.k);
    // near a standpoint one knows: it is that one
    if (S.paare.length >= 2 && !S.fs.fest) {
      const s = (S.o.standpunkte || []).find(q => GGTBKAM.gleicherOrt(q.kam, E.k));
      S.fs.sp = s ? s.id : null;
    }
    seiteStand();
    sageStand();
  }
  function klickFinden(e) {
    const [u, v] = spot(e);
    if (!S.halb) {
      if (!imFoto(u, v)) return void wort('Erst eine Stelle <b>im Foto</b> markieren');
      if (S.paare.length >= 12) return;
      S.halb = { u, v };
      schnappe();
      sageStand();
      seiteStand();
      return male();
    }
    const t = S.vorlage ? trefferVorlage(u, v) : treffer(u, v);
    if (!t)
      return void wort(
        S.vorlage
          ? 'Die Stelle muss auch im früheren Foto zu sehen sein'
          : 'Da ist nur Himmel. Nimm etwas Festes: eine Hausecke, einen Pfosten, den Fuß eines Baums'
      );
    // the place one walked to is what the first pairs are measured from (not the last answer: it would wander with every click)
    if (!S.basis) S.basis = { ...S.k, roll: 0 };
    S.paare.push({ u: S.halb.u, v: S.halb.v, p: t.p });
    S.halb = null;
    S.fs.tief = t.tiefe;
    loese();
    male();
  }
  function fertig() {
    const o = S.o,
      k = S.flug ? S.flug.B : S.k,
      n = S.q.seite.querySelector('[data-tbk-name]'),
      tief = S.paare.length
        ? S.paare.reduce((s, p) => s + Math.hypot(p.p[0] - k.x, p.p[1] - k.y, p.p[2] - k.z), 0) / S.paare.length
        : 0,
      r = {
        kam: { ...k },
        sp: S.fs.sp,
        name: (n && n.value.trim()) || blickName(),
        tiefe: tief || null,
        paare: S.paare.map(q => ({ ...q })),
      };
    ende();
    if (o.fertig) o.fertig(r);
  }

  // ================ compare ================
  const LINKS = f => GGTBREIN.datum(f.tag);
  function vergleich(o) {
    buehne('vergleich', o);
    S.i = clamp(o.i | 0, 0, o.fotos.length - 1);
    S.re = 'entwurf';
    S.teil = 0.5;
    S.mix = 50;
    S.k = null;
    S.q.kopf.innerHTML =
      `<button type="button" class="gg-btn sm" data-tbk="zu">${ic('zurueck', 13)}Tagebuch</button><b>${esc(o.titel || 'Vergleich')}</b><span class="gg-sp"></span>` +
      `<button type="button" class="gg-chip sm" data-tbk="licht" title="Das Modell zeigt Tag und Stunde der Aufnahme: Sonne, Schatten, Laub">${ic('sonne', 13)}Licht wie im Foto</button>` +
      (o.hin
        ? `<button type="button" class="gg-btn sm" data-tbk="hin" title="Das Buch zuklappen und an dieser Stelle im Garten stehen">${ic('fuss', 13)}Hingehen</button>`
        : '') +
      (o.ausrichten
        ? `<button type="button" class="gg-btn sm" data-tbk="ausrichten" title="Den Standpunkt dieses Fotos noch einmal einstellen">${ic('ziel', 13)}Ausrichten</button>`
        : '') +
      (o.neu
        ? `<button type="button" class="gg-btn sm" data-tbk="neu" title="Ein neues Foto, von derselben Stelle aufgenommen">${ic('plus', 13)}Foto von hier</button>`
        : '');
    S.el.insertAdjacentHTML(
      'beforeend',
      '<div class="gg-tbk-teiler" role="separator" aria-label="Grenze zwischen Foto und Modell" tabindex="0"><i></i></div>' +
        '<label class="gg-tbk-marke li"><select data-tbk-li aria-label="Links"></select></label><label class="gg-tbk-marke re"><select data-tbk-re aria-label="Rechts"></select></label>' +
        '<footer class="gg-tbk-fuss"></footer>'
    );
    Object.assign(S.q, {
      teiler: S.el.querySelector('.gg-tbk-teiler'),
      li: S.el.querySelector('[data-tbk-li]'),
      re: S.el.querySelector('[data-tbk-re]'),
      fuss: S.el.querySelector('.gg-tbk-fuss'),
    });
    S.q.teiler.addEventListener('pointerdown', e => {
      e.preventDefault();
      S.zug = { teil: true, id: e.pointerId };
      safe(() => S.q.feld.setPointerCapture(e.pointerId));
    });
    wort('');
    fussBau();
    zeigeFoto(S.i, true);
    setzeArt(wahl.art === 'film' && o.fotos.length < 2 ? 'schieber' : wahl.art);
    S.planT = setTimeout(planBild, 900);
    return true;
  }
  function fussBau() {
    const o = S.o,
      W = GGTBREIN.reihenWorte(o.fotos.map(f => f.tag)),
      n = o.fotos.length;
    S.worte = W;
    let h = '<div class="gg-tbk-arten" role="group" aria-label="Art des Vergleichs">';
    for (const [k, name] of [
      ['schieber', 'Schieber'],
      ['blende', 'Überblenden'],
      ['film', 'Zeitraffer'],
    ])
      h += `<button type="button" class="gg-chip sm" data-tbk-art="${k}"${k === 'film' && n < 2 ? ' disabled title="Ab zwei Fotos vom selben Standpunkt"' : ''}>${name}</button>`;
    h +=
      '<label class="gg-tbk-regler"><span>Modell</span><input type="range" min="0" max="100" step="1" data-tbk-mix aria-label="Wie stark das Foto zu sehen ist"><span>Foto</span></label>';
    h += `<span class="gg-tbk-film"><button type="button" class="gg-sq sm" data-tbk="spiel" aria-label="Abspielen">${ic('spiel', 12)}</button><input type="range" min="0" max="1000" step="1" value="0" data-tbk-zeit aria-label="Stelle im Zeitraffer"><b></b></span></div>`;
    h += '<div class="gg-tbk-reihe" role="list">';
    o.fotos.forEach((f, i) => {
      h += `<button type="button" class="gg-tbk-f" role="listitem" data-tbk-i="${i}" title="${esc(GGTBREIN.lang(f.tag))}"><img alt=""><span>${esc(W[i])}</span></button>`;
    });
    h += `<button type="button" class="gg-tbk-f plan" role="listitem" data-tbk-i="plan" title="Das Modell mit deinem Entwurf"><i>${ic('ziel', 18)}</i><span>so soll es werden</span></button></div>`;
    S.q.fuss.innerHTML = h;
    S.q.mix = S.q.fuss.querySelector('[data-tbk-mix]');
    S.q.zeit = S.q.fuss.querySelector('[data-tbk-zeit]');
    S.q.mix.value = S.mix;
    o.fotos.forEach((f, i) =>
      o.hole(f.id, true).then(u => {
        const m = S.an && S.q.fuss && S.q.fuss.querySelector(`[data-tbk-i="${i}"] img`);
        if (m && u) m.src = u;
      })
    );
  }
  const foto = i => S.o.fotos[i];
  // a photo beside the model: the camera is its own, the photo stays as it is
  const eigen = f => ({ kam: { ...f.kam }, w: f.w, h: f.h });
  // photo against photo and the time-lapse: a level camera amid theirs, as close as every one of them fills the picture – the film stands still
  function amid(L, tiefe) {
    const z = GGTBKAM.mitte(L.map(f => f.kam)),
      { w, h } = L[0],
      c = GGTBKAM.gemeinsam(
        z,
        w / h,
        L.map(f => ({ kam: f.kam, a: f.w / f.h })),
        tiefe
      );
    return { kam: { ...z, fov: GGTBKAM.fovVon(GGTBKAM.T(z.fov) * c) }, w, h };
  }
  function blickAuf(q, sofort) {
    S.zk = q;
    S.a = q.w / q.h;
    if (sofort || !S.k) {
      S.flug = null;
      S.k = { ...q.kam };
      lege();
      setze({ ...q.kam });
    } else {
      lege();
      fliege({ ...q.kam }, 0.4);
    }
  }
  // photo i on the left
  function zeigeFoto(i, sofort) {
    const f = foto(i);
    if (!f) return;
    S.i = i;
    const el = S.q.a;
    el.dataset.id = f.id;
    S.o.hole(f.id).then(u => {
      if (S.an && el.dataset.id === f.id && u) el.src = u;
    });
    if (S.re === 'f' + i) S.re = 'entwurf';
    rechts(sofort);
    licht(f.tag, f.zeit);
    marken();
  }
  function rechts(sofort) {
    const r = S.re;
    vorher(r === 'heute');
    const j = /^f\d+$/.test(r) ? +r.slice(1) : -1,
      f = j >= 0 ? foto(j) : null,
      b = S.q.b;
    b.hidden = !f;
    if (f) {
      b.dataset.id = f.id;
      S.o.hole(f.id).then(u => {
        if (S.an && b.dataset.id === f.id && u) b.src = u;
      });
    }
    // (photo against photo: nothing of the model is to be seen that could fly)
    blickAuf(f ? amid([foto(S.i), f], S.o.tiefe) : eigen(foto(S.i)), sofort || !!f);
    male();
    markDirty(true);
  }
  // what it shall become, small in the row of photos: the picture of this very view
  function planBild() {
    clearTimeout(S.planT);
    const t = S.an && S.art === 'vergleich' && S.q.fuss.querySelector('.gg-tbk-f.plan>i'),
      G = window.GAME;
    if (!t || !G || !G.shot) return;
    if (S.flug || S.re !== 'entwurf') {
      S.planT = setTimeout(planBild, 700);
      return;
    }
    safe(() => {
      G.shot();
      const cv = G.R.domElement,
        m = cv.width / Math.max(1, stage.clientWidth),
        c = document.createElement('canvas'),
        h = (S.r.w * 48) / 112;
      c.width = 224;
      c.height = 96;
      c.getContext('2d').drawImage(
        cv,
        (S.r.x - S.schub[0]) * m,
        (S.r.y - S.schub[1] + Math.max(0, S.r.h - h) * 0.45) * m,
        S.r.w * m,
        Math.min(h, S.r.h) * m,
        0,
        0,
        c.width,
        c.height
      );
      t.replaceChildren(c);
      t.classList.add('bild');
    });
  }
  function marken() {
    const o = S.o;
    S.q.li.innerHTML = o.fotos.map((f, i) => `<option value="${i}">${esc(LINKS(f))}</option>`).join('');
    S.q.li.value = String(S.i);
    S.q.re.innerHTML =
      `<option value="entwurf">So soll es werden</option><option value="heute">Modell von heute</option>` +
      o.fotos.map((f, i) => (i === S.i ? '' : `<option value="f${i}">${esc(LINKS(f))}</option>`)).join('');
    S.q.re.value = S.re;
    for (const b of S.q.fuss.querySelectorAll('[data-tbk-i]')) b.classList.toggle('an', b.dataset.tbkI === String(S.i));
    const l = S.q.kopf.querySelector('[data-tbk="licht"]');
    if (l) {
      l.classList.toggle('on', !!wahl.licht);
      l.setAttribute('aria-pressed', String(!!wahl.licht));
    }
  }
  function setzeArt(k) {
    wahl.art = k;
    merke();
    S.el.dataset.vart = k;
    for (const b of S.q.fuss.querySelectorAll('[data-tbk-art]')) {
      b.classList.toggle('on', b.dataset.tbkArt === k);
      b.setAttribute('aria-pressed', String(b.dataset.tbkArt === k));
    }
    if (k === 'film') {
      filmLaden();
      S.film = { an: true, t: 0 };
      S.re = 'entwurf';
      S.q.b.hidden = true;
      vorher(false);
    } else {
      S.film.an = false;
      if (S.q.film) S.q.film.forEach(m => m.remove());
      S.q.film = null;
      zeigeFoto(S.i, true);
    }
    filmKnopf();
    male();
  }
  // the time-lapse: every photo laid into one camera amid them all, one over the other
  function filmLaden() {
    const A = foto(0);
    blickAuf(eigen(A), true);
    S.tiefe = S.o.tiefe || clamp((safe(() => treffer(0.5, 0.55), null) || { tiefe: 12 }).tiefe, 4, 40);
    blickAuf(amid(S.o.fotos, S.tiefe), true);
    licht(A.tag, A.zeit);
    if (S.q.film) S.q.film.forEach(m => m.remove());
    S.q.film = S.o.fotos.map(f => {
      const m = document.createElement('img');
      m.className = 'gg-tbk-f1';
      m.alt = '';
      m.draggable = false;
      m.style.opacity = 0;
      S.q.rahmen.appendChild(m);
      S.o.hole(f.id).then(u => u && (m.src = u));
      return m;
    });
  }
  function filmKnopf() {
    const b = S.q.fuss && S.q.fuss.querySelector('[data-tbk="spiel"]');
    if (!b) return;
    b.innerHTML = ic(S.film.an ? 'pause' : 'spiel', 12);
    b.setAttribute('aria-label', S.film.an ? 'Anhalten' : 'Abspielen');
  }
  function filmBild() {
    const n = S.o.fotos.length + 1,
      F = GGTBREIN.film(n, S.film.t);
    S.q.film.forEach((m, i) => {
      const f = foto(i),
        // the one below stays full until the one above covers it; the last one gives way to the model
        op = i === F.b && F.b !== F.a ? F.k : i === F.a ? (F.b === n - 1 && F.b !== F.a ? 1 - F.k : 1) : 0;
      m.style.opacity = op.toFixed(3);
      m.style.zIndex = i === F.b ? 2 : 1;
      if (op > 0 || m.dataset.h !== String(S.r.h)) {
        m.dataset.h = String(S.r.h);
        lageVon(m, f, S.zk, S.tiefe);
      }
    });
    const i = F.k > 0.5 ? F.b : F.a,
      w = S.q.fuss.querySelector('.gg-tbk-film b');
    if (w)
      w.textContent =
        i >= n - 1
          ? 'So soll es werden'
          : S.worte[i] + (S.worte[i].match(/\d{4}/) ? '' : ' ' + foto(i).tag.slice(0, 4));
    if (S.q.zeit && document.activeElement !== S.q.zeit) S.q.zeit.value = Math.round((S.film.t / F.ganz) * 1000);
    for (const b of S.q.fuss.querySelectorAll('[data-tbk-i]'))
      b.classList.toggle('an', b.dataset.tbkI === (i >= n - 1 ? 'plan' : String(i)));
  }
  // photo f laid as the camera of photo A would have taken it
  function lageVon(m, f, A, tiefe) {
    const h = S.r.h,
      H = GGTBKAM.abbildung(A.kam, A.w / A.h, f.kam, f.w / f.h, tiefe || 12);
    m.style.width = h * (f.w / f.h) + 'px';
    m.style.height = h + 'px';
    m.style.transform = GGTBKAM.css(H, h);
  }

  // ================ drawing what lies over the picture ================
  function male() {
    if (!S.an || !S.el || !S.k) return;
    const { a, b, svg } = S.q,
      r = S.r;
    if (S.art === 'finden') {
      a.style.opacity = S.nurModell ? 0 : S.halb ? 0.14 : S.mix / 100;
      if (S.vorlage) lageVon(b, S.vorlage, { kam: S.k, w: S.a, h: 1 }, TIEFE());
      S.q.feld.style.cursor = S.zug && S.zug.los ? 'grabbing' : 'crosshair';
      let h = '';
      const kreuz = (x, y) => `<path class="k" d="M${x - 6} ${y}h12M${x} ${y - 6}v12"/>`,
        E = S.erg;
      S.paare.forEach((p, i) => {
        const f = seite(p.u, p.v),
          m = GGTBKAM.bild(S.k, S.a, p.p),
          q = m[2] > 0.05 ? seite(m[0], m[1]) : null,
          s = E && (E.zweifel === i || (E.fehler && E.fehler[i] > 0.02));
        h += `<g class="gg-tbk-pt${s ? ' schlecht' : ''}">`;
        if (q && Math.hypot(q[0] - f[0], q[1] - f[1]) > 3)
          h += `<path class="v" d="M${f[0].toFixed(1)} ${f[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}"/>`;
        if (q) h += kreuz(+q[0].toFixed(1), +q[1].toFixed(1));
        h += `<circle cx="${f[0].toFixed(1)}" cy="${f[1].toFixed(1)}" r="9"/><text x="${(f[0] + 13).toFixed(1)}" y="${(f[1] - 9).toFixed(1)}">${i + 1}</text></g>`;
      });
      if (S.halb) {
        const f = seite(S.halb.u, S.halb.v);
        h += `<g class="gg-tbk-pt halb"><circle cx="${f[0].toFixed(1)}" cy="${f[1].toFixed(1)}" r="9"/><text x="${(f[0] + 13).toFixed(1)}" y="${(f[1] - 9).toFixed(1)}">${S.paare.length + 1}</text></g>`;
      }
      if (svg.dataset.h !== h) {
        svg.dataset.h = h;
        svg.innerHTML = h;
      }
      return;
    }
    const art = wahl.art,
      f = foto(S.i),
      H = S.q.halb;
    if (!f || !S.zk) return;
    H.hidden = art === 'film';
    H.style.width = art === 'schieber' ? (S.teil * 100).toFixed(2) + '%' : '100%';
    if (art !== 'film') lageVon(a, f, S.zk, S.o.tiefe);
    a.style.opacity = art === 'schieber' ? 1 : (S.mix / 100).toFixed(3);
    if (!b.hidden) {
      const g = foto(+S.re.slice(1));
      if (g) lageVon(b, g, S.zk, S.o.tiefe);
    }
    const t = S.q.teiler;
    if (t) {
      t.hidden = art !== 'schieber';
      Object.assign(t.style, { left: r.x + S.teil * r.w + 'px', top: r.y + 'px', height: r.h + 'px' });
      for (const [e, seiteL] of [
        [S.q.li.parentNode, true],
        [S.q.re.parentNode, false],
      ]) {
        e.hidden = art === 'film';
        e.style.top = r.y + 12 + 'px';
        if (seiteL) e.style.left = r.x + 12 + 'px';
        else e.style.left = r.x + r.w - 12 + 'px';
      }
    }
    S.q.feld.style.cursor = art === 'schieber' ? 'ew-resize' : 'default';
    if (art === 'film' && S.q.film) filmBild();
  }

  // ================ hand and keys ================
  function ab(e) {
    if (e.button > 0 || !S.k) return;
    safe(() => S.q.feld.setPointerCapture(e.pointerId));
    const [u, v] = spot(e);
    let m = -1;
    if (S.art === 'finden') {
      S.flug = null;
      S.paare.forEach((p, i) => {
        if (Math.hypot((p.u - u) * S.r.w, (p.v - v) * S.r.h) < 13) m = i;
      });
    }
    S.zug = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, m, los: false, id: e.pointerId };
    if (S.art === 'vergleich' && wahl.art === 'schieber' && imFoto(u, v)) {
      S.zug.teil = true;
      S.teil = clamp(u, 0, 1);
      male();
    }
  }
  function zieh(e) {
    const Z = S.zug;
    lupe(e);
    if (!Z) return;
    const [u, v] = spot(e);
    if (Z.teil) {
      S.teil = clamp(u, 0, 1);
      return male();
    }
    if (S.art !== 'finden') return;
    if (!Z.los && Math.hypot(e.clientX - Z.x0, e.clientY - Z.y0) < 5) return;
    Z.los = true;
    if (Z.m >= 0) {
      const p = S.paare[Z.m];
      p.u = clamp(u, 0, 1);
      p.v = clamp(v, 0, 1);
      loese();
      return;
    }
    // the picture of the model follows the pointer under the photo
    const k = S.k,
      g = k.fov / S.r.h,
      dx = e.clientX - Z.x,
      dy = e.clientY - Z.y;
    Z.x = e.clientX;
    Z.y = e.clientY;
    vonHand({
      ...k,
      yaw: GGTBKAM.norm(k.yaw - (dx * g) / Math.max(0.3, Math.cos((k.pitch * Math.PI) / 180))),
      pitch: clamp(k.pitch + dy * g, -80, 80),
    });
  }
  function auf() {
    const Z = S.zug;
    S.zug = null;
    if (!Z) return;
    if (S.art === 'finden') {
      if (!Z.los && Z.m < 0) klickFinden({ clientX: Z.x0, clientY: Z.y0 });
      else if (Z.m >= 0) loese();
      male();
    } else if (wahl.art === 'film' && !Z.teil) spiel();
  }
  // turned, walked, zoomed by hand: that is where the next pairs start from
  function vonHand(k) {
    S.flug = null;
    setze(k);
    S.basis = null;
    if (S.paare.length) {
      S.erg = { ...S.erg, fehler: fehlerNun(), guete: '', k };
      S.erg.guete = Math.max(...S.erg.fehler) < 0.01 ? 'gut' : 'hand';
    }
    seiteStand();
  }
  const fehlerNun = () =>
    S.paare.map(p => {
      const b = GGTBKAM.bild(S.k, S.a, p.p);
      return b[2] > 0 ? Math.hypot((b[0] - p.u) * S.a, b[1] - p.v) : 9;
    });
  function rad(e) {
    e.preventDefault();
    if (S.art !== 'finden' || !S.k) return;
    const t = GGTBKAM.T(S.k.fov) * Math.exp(e.deltaY * 0.0007);
    vonHand({ ...S.k, fov: clamp(GGTBKAM.fovVon(t), 12, 100) });
  }
  const GEH = {
    w: [1, 0],
    arrowup: [1, 0],
    s: [-1, 0],
    arrowdown: [-1, 0],
    a: [0, -1],
    arrowleft: [0, -1],
    d: [0, 1],
    arrowright: [0, 1],
  };
  // the keys while the stage is open (gg/gg_tagebuch.js hands them on) → true when handled
  function taste(e, runter) {
    if (!S.an) return false;
    const k = String(e.key || '').toLowerCase(),
      feld = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName),
      regler = feld && document.activeElement.type === 'range';
    if (!runter) {
      S.tasten.delete(k);
      if (k === ' ' && S.nurModell) {
        S.nurModell = false;
        male();
      }
      return false;
    }
    if (k === 'escape') {
      if (feld && !regler) {
        document.activeElement.blur();
        return true;
      }
      if (S.art === 'finden' && S.halb) {
        S.halb = null;
        sageStand();
        seiteStand();
        male();
        return true;
      }
      if (S.art === 'finden') abbrechen();
      else schliesse();
      return true;
    }
    if (feld && (!regler || /^arrow|home|end|page/.test(k))) return false;
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (S.art === 'finden') {
      if (GEH[k] || k === 'shift') {
        S.tasten.add(k);
        return k !== 'shift';
      }
      if (k === ' ') {
        if (!S.nurModell) {
          S.nurModell = true;
          male();
        }
        return true;
      }
      if (k === 'backspace' || k === 'delete') {
        weg(S.halb ? -1 : S.paare.length - 1);
        return true;
      }
      return false;
    }
    if (k === 'arrowleft' || k === 'arrowright') {
      if (document.activeElement === S.q.teiler) {
        S.teil = clamp(S.teil + (k === 'arrowleft' ? -0.02 : 0.02), 0, 1);
        male();
      } else {
        const i = clamp(S.i + (k === 'arrowleft' ? -1 : 1), 0, S.o.fotos.length - 1);
        if (i !== S.i && wahl.art !== 'film') zeigeFoto(i);
      }
      return true;
    }
    if (k === ' ' && wahl.art === 'film') {
      spiel();
      return true;
    }
    return false;
  }
  function weg(i) {
    if (i < 0) S.halb = null;
    else S.paare.splice(i, 1);
    if (S.paare.length) loese();
    else {
      S.erg = null;
      S.basis = null;
    }
    sageStand();
    seiteStand();
    male();
  }
  function spiel() {
    const F = GGTBREIN.film(S.o.fotos.length + 1, 0);
    if (!S.film.an && S.film.t >= F.ganz - 0.05) S.film.t = 0;
    S.film.an = !S.film.an;
    filmKnopf();
  }
  function abbrechen() {
    const o = S.o,
      stand = S.paare.length ? { k: { ...S.k }, paare: S.paare.map(q => ({ ...q })), basis: S.basis } : null;
    ende();
    if (o.ab) o.ab(stand);
  }
  function schliesse() {
    const o = S.o;
    ende();
    if (o.zu) o.zu();
  }
  // out of the book, on foot in the garden where the photo was taken, looking the same way
  function hingehen() {
    const o = S.o,
      k = foto(S.i).kam,
      A = window.GGANSICHT;
    ende();
    o.hin();
    if (!A || !A.geh) return;
    A.geh('fuss', { sofort: true, x: k.x, y: k.y });
    Object.assign(P, { yaw: k.yaw, body: k.yaw, pitch: clamp(k.pitch, -45, 45) });
    markDirty(true);
  }
  function klick(e) {
    const b = e.target.closest('button,[data-sp]');
    if (!b || b.disabled) return;
    if (e.detail > 0 && document.activeElement === b) b.blur();
    const D = b.dataset;
    if (D.sp && S.art === 'finden') {
      const s = (S.o.standpunkte || []).find(q => q.id === D.sp);
      if (!s) return;
      S.fs.sp = s.id;
      S.fs.fest = true;
      S.basis = null;
      S.platz = true;
      sageStand();
      S.hoch = clamp(s.kam.z - boden(s.kam.x, s.kam.y), 0.1, 30);
      fliege({ ...s.kam, fov: S.o.sicher ? S.o.fov : s.kam.fov });
      return seiteStand();
    }
    if (D.tbkWeg !== undefined) return weg(+D.tbkWeg);
    if (D.tbkHinten) return vorlage(D.tbkHinten === 'foto');
    if (D.tbkMit !== undefined) {
      const mit = !b.classList.contains('on');
      b.classList.toggle('on', mit);
      b.setAttribute('aria-pressed', String(mit));
      vorher(!mit);
      markDirty(true);
      return schnappe();
    }
    if (D.tbkArt) return setzeArt(D.tbkArt);
    if (D.tbkI !== undefined) {
      if (D.tbkI === 'plan') {
        if (wahl.art === 'film') {
          S.film = { an: false, t: GGTBREIN.film(S.o.fotos.length + 1, 0).ganz };
          filmKnopf();
          return male();
        }
        S.re = 'entwurf';
        rechts();
        return marken();
      }
      if (wahl.art === 'film') {
        S.film = { an: false, t: +D.tbkI * 2.8 };
        filmKnopf();
        return male();
      }
      return zeigeFoto(+D.tbkI);
    }
    const a = D.tbk;
    if (a === 'fertig') fertig();
    else if (a === 'ab') abbrechen();
    else if (a === 'zu') schliesse();
    else if (a === 'spiel') spiel();
    else if (a === 'hin') hingehen();
    else if (a === 'licht') {
      wahl.licht = !wahl.licht;
      merke();
      const f = foto(wahl.art === 'film' ? 0 : S.i);
      licht(f.tag, f.zeit);
      marken();
    } else if (a === 'neu' || a === 'ausrichten') {
      const o = S.o,
        i = S.i;
      ende();
      o[a](i);
    }
  }
  function eingabe(e) {
    const t = e.target,
      D = t.dataset;
    if ('tbkMix' in D) {
      S.mix = +t.value;
      return male();
    }
    if ('tbkZeit' in D) {
      S.film.an = false;
      S.film.t = (+t.value / 1000) * GGTBREIN.film(S.o.fotos.length + 1, 0).ganz;
      filmKnopf();
      male();
      if (e.type === 'change') t.blur();
      return;
    }
    if (D.tbkS) {
      const v = +t.value;
      if (D.tbkS === 'hoch') {
        S.hoch = v;
        vonHand({ ...S.k, z: boden(S.k.x, S.k.y) + v });
      } else vonHand({ ...S.k, [D.tbkS]: v });
      return;
    }
    if ('tbkName' in D) {
      S.fs.eigen = !!t.value.trim();
      return;
    }
    if (e.type !== 'change') return;
    if ('tbkWahl' in D) {
      S.fs.sp = t.value || null;
      S.fs.fest = true;
      t.blur();
      return seiteStand();
    }
    if ('tbkLi' in D) {
      t.blur();
      return zeigeFoto(+t.value);
    }
    if ('tbkRe' in D) {
      S.re = t.value;
      t.blur();
      rechts();
      marken();
    }
  }
  function takt(dt) {
    if (!S.an || !S.k) return;
    const F = S.flug;
    if (F) {
      F.t += dt;
      if (F.t >= F.T) {
        S.flug = null;
        setze(F.B);
      } else setze(misch(F.A, F.B, GGAR.ease(F.t / F.T)));
      if (S.art === 'finden') seiteStand();
    }
    if (S.art === 'finden' && S.tasten.size) {
      let f = 0,
        s = 0;
      for (const k of S.tasten)
        if (GEH[k]) {
          f += GEH[k][0];
          s += GEH[k][1];
        }
      if (f || s) {
        const v = (S.tasten.has('shift') ? 4.5 : 1.5) * Math.min(dt, 0.1),
          y = (S.k.yaw * Math.PI) / 180,
          x1 = S.k.x + (Math.sin(y) * f + Math.cos(y) * s) * v,
          y1 = S.k.y + (Math.cos(y) * f - Math.sin(y) * s) * v;
        vonHand({ ...S.k, x: x1, y: y1, z: boden(x1, y1) + S.hoch });
        if (!S.platz) {
          S.platz = true;
          sageStand();
        }
      }
    }
    if (S.art === 'vergleich' && wahl.art === 'film' && S.film.an) {
      const G = GGTBREIN.film(S.o.fotos.length + 1, 0).ganz;
      S.film.t += dt;
      if (S.film.t >= G) {
        S.film.t = G;
        S.film.an = false;
        filmKnopf();
      }
      male();
    }
  }
  KERN.on('gbau:modus', d => d && !d.on && S.an && ende());
  return {
    finden,
    vergleich,
    modellbild,
    karte: miniKarte,
    heute,
    zu: () => ende(),
    taste,
    treffer,
    kamera,
    lege,
    loese,
    seite,
    get an() {
      return S.an;
    },
    get S() {
      return S;
    },
    get wahl() {
      return wahl;
    },
  };
})();
window.GGTBBLICK = GGTBBLICK;
