// ===================== natur-verweilen: the garden book in one's hands (GGBUCH) =====================
// Falko, 23.12.2026: „vielleicht im Buch blättern, um einfach mal ein Gefühl dafür zu bekommen, wie es ist, … Zeit in dem Garten zu verbringen“.
// While one rests (gg/gg_verweilen.js) B or the button takes the book up: two hands hold it open before one's eyes, it stays where it is when one looks
// up into the garden. A click on a page turns it, dragging a page takes it along as far as one likes, the arrow keys and ‹ › turn too, the wheel brings
// it nearer. In the evening a lantern stands beside the reader, on a hook in the grass, and lights the pages.
//   · what stands in it: gg/gg_buch_rein.js (a page for every kind that grows here, poems between them); its shape: gg/gg_buch_form.js
//   · drawn as something held (game/play.js HELD): nothing of the garden cuts into it, sun, sky and the garden's lamps light it
//   · one shader program for all of it (a picture and a colour at every corner – the soft shadow of the bending sheet is worked out there);
//     nine draw calls while a page turns, seven at rest; the pictures of six pages at most, all of them gone when it is put away
//   GGBUCH.auf()  .zu()  .blaettern(±1)  .gehe(spread)  .offen  .S  .stand()
import * as THREE from 'three';
import { R as GL, cam, scene, stage } from '../core/head.js';
import { ANISO, markDirty, plain } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { sun, sunDir } from '../garden/env.js';
import { collide, floorInfo, P } from '../game/walkable.js';
import { cv } from '../game/input.js';
import { HELD, PLAY } from '../game/play.js';
import { MOTION } from '../render/render.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPLAN } from '../gplan/gplan.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGDINGE } from './gg_dinge.js';
import { GGVREIN } from './gg_verweilen_rein.js';
import { GGMATTE } from './gg_verweilen_matte.js';
import { GGVERWEILEN } from './gg_verweilen.js';
import { GGBUCHREIN } from './gg_buch_rein.js';
import { GGBUCHFORM } from './gg_buch_form.js';
export const GGBUCH = (() => {
  const B = GGBUCHREIN,
    F = GGBUCHFORM,
    VW = GGVERWEILEN,
    { clamp, glatt } = GGVREIN,
    { w: BR, h: HO } = B.MASS,
    PW = 744,
    PH = 1056,
    WEG = 0.37, // m: from the eye to the page
    NEIGUNG = -0.2, // rad: the head of the page leans away
    DAUER = 1.05; // s: a page turns
  const S = {
    offen: false, // in the hands (also while it is taken up)
    auf: 0, // 0 put away … 1 before one's eyes
    geht: false, // on its way down
    i: 0, // the spread one reads: pages 2i and 2i + 1
    seiten: [],
    sig: '',
    w: null, // the sheet on its way: { a: between the spreads a and a + 1, r: 1 forward | −1 back, p: how far, von, t, T, hand }
    mehr: 0, // pages still to turn (keys pressed quickly)
    lese: null, // where one looks while reading: { yaw, pitch }
    vor: null, // what was before: { yaw, pitch, zoom, held }
    blickT: 9,
    kerze: false,
    hub: [0, 0], // how far each hand has given way
    ms: 0,
    gemalt: 0,
    malMs: 0, // the slowest page
    blaetter: 0,
    fertig: false,
  };
  let T = null; // the meshes, built once
  // ================================================ pictures ================================================
  const leinwand = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    return c;
  };
  const bild = c => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    return t;
  };
  let KORN = null;
  // the paper: warm white, a fine grain, here and there a fibre
  function papier(q) {
    if (!KORN)
      KORN = leinwand(256, 256, (k, w, h) => {
        const im = k.createImageData(w, h);
        let a = 11;
        const z = () => (a = (a * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < w * h; i++) {
          const v = 236 + z() * 19;
          im.data.set([v, v - 1, v - 4, 255], i * 4);
        }
        k.putImageData(im, 0, 0);
        k.lineWidth = 0.7;
        for (let i = 0; i < 46; i++) {
          const x = z() * w,
            y = z() * h,
            r = z() * 6.3;
          k.strokeStyle = `rgba(${i % 2 ? '150,128,92' : '255,255,255'},${0.1 + z() * 0.12})`;
          k.beginPath();
          k.moveTo(x, y);
          k.quadraticCurveTo(
            x + Math.cos(r) * 7,
            y + Math.sin(r) * 7,
            x + Math.cos(r + 0.6) * 14,
            y + Math.sin(r + 0.6) * 14
          );
          k.stroke();
        }
      });
    q.fillStyle = '#f4ecd9';
    q.fillRect(0, 0, PW, PH);
    q.globalCompositeOperation = 'multiply';
    q.fillStyle = q.createPattern(KORN, 'repeat');
    q.fillRect(0, 0, PW, PH);
    q.globalCompositeOperation = 'source-over';
  }
  // what lies on every page: the dusk of the fold, a breath of age at the edges
  function schatten(q, links) {
    const X = u => (links ? PW * (1 - u) : PW * u);
    q.globalCompositeOperation = 'multiply';
    let g = q.createLinearGradient(X(0), 0, X(0.3), 0);
    for (const [a, c] of [
      [0, '#9c8a6c'],
      [0.06, '#c4b594'],
      [0.2, '#e4d9c0'],
      [0.5, '#f6f0e2'],
      [1, '#ffffff'],
    ])
      g.addColorStop(a, c);
    q.fillStyle = g;
    q.fillRect(links ? PW * 0.7 : 0, 0, PW * 0.3, PH);
    g = q.createLinearGradient(X(1), 0, X(0.93), 0);
    g.addColorStop(0, '#efe3c8');
    g.addColorStop(1, '#ffffff');
    q.fillStyle = g;
    q.fillRect(links ? 0 : PW * 0.93, 0, PW * 0.07, PH);
    q.globalCompositeOperation = 'source-over';
  }
  const TEX = new Map(); // page → texture
  function seite(nr) {
    let t = TEX.get(nr);
    if (t) return t;
    const t0 = performance.now(),
      s = S.seiten[nr];
    t = bild(
      leinwand(PW, PH, q => {
        papier(q);
        if (s) B.male(q, s, PW, PH, nr);
        schatten(q, nr % 2 === 0);
      })
    );
    TEX.set(nr, t);
    S.gemalt++;
    S.malMs = Math.max(S.malMs, Math.round(performance.now() - t0));
    return t;
  }
  // which pages may be wanted next, the nearest first
  const nahe = () => {
    const i = S.w ? S.w.a + (S.w.r > 0 ? 1 : 0) : S.i;
    return [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3, 2 * i - 1, 2 * i - 2].filter(n => n >= 0 && n < S.seiten.length);
  };
  // one page ahead at a time, while nothing moves
  function voraus() {
    const N = nahe(),
      fehlt = N.find(n => !TEX.has(n));
    if (fehlt === undefined) return true;
    GL.initTexture(seite(fehlt));
    for (const [n, t] of TEX)
      if (TEX.size > 8 && !N.includes(n) && !benutzt(t)) {
        t.dispose();
        TEX.delete(n);
      }
    return false;
  }
  const benutzt = t => T && T.blaetter.some(m => m.visible && m.material.map === t);
  function leeren() {
    for (const t of TEX.values()) t.dispose();
    TEX.clear();
  }
  // cover, paper edges, ribbon: one picture (GGBUCHFORM.FELD, v upwards)
  function einband() {
    return bild(
      leinwand(512, 512, (q, w, h) => {
        const feld = ([u0, v0, u1, v1], f) => {
          q.save();
          q.beginPath();
          q.rect((u0 - 0.02) * w, (1 - v1 - 0.02) * h, (u1 - u0 + 0.04) * w, (v1 - v0 + 0.04) * h);
          q.clip();
          f((1 - v1 - 0.02) * h, (v1 - v0 + 0.04) * h);
          q.restore();
        };
        let a = 5;
        const z = () => (a = (a * 16807) % 2147483647) / 2147483647;
        // linen: threads both ways
        feld(F.FELD.leinen, (y, hh) => {
          q.fillStyle = '#41604c';
          q.fillRect(0, y, w, hh);
          for (let i = 0; i < w; i += 2) {
            q.fillStyle = `rgba(${z() < 0.5 ? '18,34,24' : '140,170,140'},${0.05 + z() * 0.12})`;
            q.fillRect(i, y, 1, hh);
          }
          for (let j = 0; j < hh; j += 2) {
            q.fillStyle = `rgba(${z() < 0.5 ? '18,34,24' : '150,178,150'},${0.05 + z() * 0.13})`;
            q.fillRect(0, y + j, w, 1);
          }
        });
        // a hundred sheets, seen from their edge
        feld(F.FELD.schnitt, (y, hh) => {
          q.fillStyle = '#e6dabf';
          q.fillRect(0, y, w, hh);
          for (let j = 0; j < hh; j++) {
            q.fillStyle = `rgba(120,98,62,${z() * z() * 0.42})`;
            q.fillRect(0, y + j, w, 1);
          }
        });
        feld(F.FELD.innen, (y, hh) => {
          q.fillStyle = '#8fa284';
          q.fillRect(0, y, w, hh);
        });
        feld(F.FELD.band, (y, hh) => {
          q.fillStyle = '#a3342b';
          q.fillRect(0, y, w, hh);
          for (let i = 0; i < w; i += 3) {
            q.fillStyle = `rgba(255,190,170,${z() * 0.16})`;
            q.fillRect(i, y, 1, hh);
          }
        });
      })
    );
  }
  function leinen() {
    const t = bild(
      leinwand(128, 128, (q, w, h) => {
        q.fillStyle = '#9db3c6'; // the shirt one wears in the hammock too (gg/gg_verweilen_matte.js)
        q.fillRect(0, 0, w, h);
        let a = 3;
        const z = () => (a = (a * 16807) % 2147483647) / 2147483647;
        for (let j = 0; j < h; j += 4)
          for (let i = 0; i < w; i += 4) {
            const oben = ((i + j) / 4) % 2 === 0;
            q.fillStyle = oben ? `rgba(255,255,255,${0.1 + z() * 0.16})` : `rgba(60,76,88,${0.08 + z() * 0.16})`;
            q.fillRect(i, j, 3, 3);
          }
      })
    );
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 26);
    return t;
  }
  // ================================================ the meshes ================================================
  const attr = (a, n) => new THREE.BufferAttribute(a, n);
  const weiss = n => new Float32Array(n * 3).fill(1);
  function geo(n, col) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attr(n.pos, 3));
    g.setAttribute('normal', attr(n.nor, 3));
    g.setAttribute('uv', attr(n.uv, 2));
    g.setAttribute('color', attr(col || weiss(n.pos.length / 3), 3));
    g.setIndex(attr(Uint32Array.from(n.idx), 1));
    return g;
  }
  function baue() {
    if (T) return T;
    const t0 = performance.now(),
      g = new THREE.Group(),
      mesh = (ge, mt, name) => {
        const m = new THREE.Mesh(ge, mt);
        m.name = 'buch:' + name;
        m.frustumCulled = false;
        m.userData.noMerge = true;
        g.add(m);
        return m;
      },
      stoffe = [],
      stoff = (map, rauh = 0.94) => {
        const m = plain({ map, vertexColors: true, roughness: rauh });
        m.userData.papier = rauh === 0.94;
        stoffe.push(m);
        return m;
      },
      band = einband();
    g.name = 'natur-verweilen:buch';
    const N = F.blattNetz(),
      n3 = N.n * 3,
      pos = attr(new Float32Array(n3), 3),
      blatt = (uv, idx) => {
        const q = new THREE.BufferGeometry();
        q.setAttribute('position', pos);
        q.setAttribute('normal', attr(new Float32Array(n3), 3));
        q.setAttribute('uv', attr(uv, 2));
        q.setAttribute('color', attr(weiss(N.n), 3));
        q.setIndex(attr(idx, 1));
        return q;
      };
    const rechts = mesh(geo(F.seite(true, 0.05)), stoff(band), 'rechts'),
      links = mesh(geo(F.seite(false, 0.05)), stoff(band), 'links'),
      vorn = mesh(blatt(N.vorn, N.iv), stoff(band), 'blatt vorn'),
      hinten = mesh(blatt(N.hinten, N.ih), stoff(band), 'blatt hinten'),
      koerper = mesh(geo(F.koerper(0.05, 0.05)), stoff(band, 0.86), 'einband');
    vorn.visible = hinten.visible = false;
    // the hands: skin and sleeve, right and left each for itself – one gives way while a page turns
    const H = F.haende(),
      haut = stoff(bild(leinwand(128, 32, GGMATTE.rampeMalen)), 0.62),
      aermel = stoff(leinen(), 0.96),
      hand = [0, 1].map(s => {
        const e = new THREE.Group();
        for (let i = 1; i < H.haut[s].uv.length; i += 2) H.haut[s].uv[i] = 0.75;
        for (const [net, mt, nm] of [
          [H.haut[s], haut, 'hand'],
          [H.aermel[s], aermel, 'ärmel'],
        ]) {
          const m = mesh(geo(net), mt, nm);
          e.add(m);
        }
        g.add(e);
        return e;
      });
    T = {
      g,
      stoffe,
      rechts,
      links,
      vorn,
      hinten,
      koerper,
      hand,
      pos,
      blaetter: [rechts, links, vorn, hinten],
      dR: -1,
      dL: -1,
    };
    S.ms = Math.round(performance.now() - t0);
    return T;
  }
  // ---------------- how light it is on a page under (or over) the sheet that stands at the angle a to it ----------------
  // a point s of the page's width away from the fold sees the sky from the outer edge up to the sheet's edge; paper lets some light through
  const licht = (s, a) => {
    const d = Math.atan2(Math.sin(a), Math.cos(a) - s),
      v = (1 - Math.cos(d)) / 2;
    return 0.4 + 0.6 * Math.pow(clamp(v, 0, 1), 0.85);
  };
  // … and the shadow of the thumb that lies on it (d: 1 it lies there … 0 it is away)
  const DAUMEN = [];
  for (let j = 0; j <= F.NV; j++)
    for (let i = 0; i <= F.NU; i++) {
      const x = (i / F.NU - 0.99) * BR,
        y = (j / F.NV - 0.125) * HO,
        // a little oblique, as the thumb lies
        u = (x * 0.88 + y * 0.48) / 0.0105,
        v = (y * 0.88 - x * 0.48) / 0.0185;
      DAUMEN.push(0.42 * Math.exp(-(u * u + v * v) / 2));
    }
  function toenen(m, a, d) {
    const c = m.geometry.attributes.color,
      A = c.array,
      n = F.NU + 1;
    for (let i = 0; i < n; i++) {
      const f = licht(i / F.NU, a),
        rot = Math.pow(f, 0.88), // (the light that comes through paper is warm)
        blau = Math.pow(f, 1.16);
      for (let q = i; q < c.count; q += n) {
        const t = 1 - d * DAUMEN[q];
        A[q * 3] = rot * t;
        A[q * 3 + 1] = f * t;
        A[q * 3 + 2] = blau * t;
      }
    }
    c.needsUpdate = true;
  }
  const dicken = i => {
    const f = S.seiten.length > 2 ? i / (S.seiten.length / 2 - 1) : 0.5;
    return [0.02 + 0.085 * (1 - f), 0.02 + 0.085 * f];
  };
  const tausche = (m, net) => {
    const a = m.geometry.attributes;
    a.position.copyArray(net.pos).needsUpdate = true;
    a.normal.copyArray(net.nor).needsUpdate = true;
  };
  // the open book at the spread i: its two pages, the blocks under them as thick as what is left to read
  function aufschlagen(i) {
    S.i = i;
    const [dR, dL] = dicken(i);
    if (Math.abs(dR - T.dR) > 1e-5) {
      T.dR = dR;
      T.dL = dL;
      tausche(T.rechts, F.seite(true, dR));
      tausche(T.links, F.seite(false, dL));
      tausche(T.koerper, F.koerper(dR, dL));
    }
    T.links.material.map = seite(2 * i);
    T.rechts.material.map = seite(2 * i + 1);
    T.vorn.visible = T.hinten.visible = false;
    const w = winkel(1);
    toenen(T.rechts, w, 1);
    toenen(T.links, w, 1);
    markDirty();
  }
  // the angle between the two pages, and of the sheet between them, from the right page
  function winkel(k) {
    const E = p => Math.atan2(p[1], p[0]),
      r = E(B.flaeche(T.dR, F.NU)[F.NU]),
      l = Math.PI - E(B.flaeche(T.dL, F.NU)[F.NU]);
    return k === 1 ? l - r : E(B.bogen(k, 0.5, T.dR, T.dL, F.NU)[F.NU]) - r;
  }
  function blattSetzen(k) {
    const N = T.vorn.geometry.attributes.normal,
      M = T.hinten.geometry.attributes.normal;
    F.blatt(k, T.dR, T.dL, T.pos.array, N.array, M.array);
    T.pos.needsUpdate = N.needsUpdate = M.needsUpdate = true;
    const a = k <= 0 ? 0 : k >= 1 ? winkel(1) : winkel(k),
      b = winkel(1) - a;
    haendeWeg(k);
    // (which page a thumb lies on: the sheet's while it lies there, the one under it afterwards)
    const [dr, dl] = [1 - S.hub[0], 1 - S.hub[1]];
    toenen(T.rechts, Math.max(0.02, a), k < 0.3 ? 0 : dr);
    toenen(T.vorn, Math.max(0.02, b), k < 0.3 ? dr : 0);
    toenen(T.links, Math.max(0.02, b), k > 0.8 ? 0 : dl);
    toenen(T.hinten, Math.max(0.02, a), k > 0.8 ? dl : 0);
    markDirty();
  }
  // the thumb lets go before the page lifts, and lets the other side's page slip under it
  const hub = (x, a, b, c, d) => glatt(clamp((x - a) / (b - a), 0, 1)) * (1 - glatt(clamp((x - c) / (d - c), 0, 1)));
  function haendeWeg(k) {
    const r = hub(k, 0, 0.05, 0.34, 0.66),
      l = hub(k, 0.42, 0.72, 0.95, 1),
      [R, L] = T.hand;
    S.hub = [r, l];
    R.position.set(0.03 * r, -0.014 * r, 0.006 * r);
    R.rotation.set(-0.1 * r, 0.12 * r, -0.1 * r);
    L.position.set(-0.03 * l, -0.014 * l, 0.006 * l);
    L.rotation.set(-0.1 * l, -0.12 * l, 0.1 * l);
  }
  // ================================================ turning ================================================
  const letzte = () => S.seiten.length / 2 - 1;
  function beginne(r, hand) {
    const a = r > 0 ? S.i : S.i - 1;
    if (a < 0 || a >= letzte()) return false;
    S.w = { a, r, p: 0, von: 0, t: 0, T: DAUER, hand: !!hand };
    T.vorn.material.map = seite(2 * a + 1);
    T.hinten.material.map = seite(2 * a + 2);
    T.links.material.map = seite(2 * a);
    T.rechts.material.map = seite(2 * a + 3);
    blattSetzen(r > 0 ? 0 : 1);
    T.vorn.visible = T.hinten.visible = true;
    S.blaetter++;
    if (!hand) VW.ton('blatt', 0.32);
    return true;
  }
  function blaettern(r) {
    if (!S.offen || S.geht) return false;
    if (S.w) {
      // quickly again: the sheet hurries, the next one follows
      S.mehr = clamp(S.mehr + r, -9, 9);
      return true;
    }
    return beginne(r > 0 ? 1 : -1, false);
  }
  function gehe(i) {
    if (!S.offen) return;
    S.w = null;
    S.mehr = 0;
    haendeWeg(0);
    aufschlagen(clamp(Math.round(i), 0, letzte()));
  }
  function wende(dt) {
    const w = S.w;
    if (!w) return;
    if (w.hand) {
      // it follows the finger, a little behind it
      const p = w.p + (w.ziel - w.p) * (1 - Math.exp(-dt * 16));
      if (Math.abs(p - w.p) < 1e-4) return;
      w.p = p;
    } else {
      w.t += dt * (S.mehr ? 2 : 1);
      const u = Math.min(1, w.t / w.T);
      w.p = w.von ? w.von + (w.nach - w.von) * glatt(u) : w.nach === 0 ? 0 : B.wenden(u);
      if (u >= 1) return void fertig(w.nach === 0 ? 0 : 1);
    }
    blattSetzen(w.r > 0 ? w.p : 1 - w.p);
  }
  function fertig(da) {
    const w = S.w,
      i = da ? (w.r > 0 ? w.a + 1 : w.a) : w.r > 0 ? w.a : w.a + 1;
    S.w = null;
    haendeWeg(0);
    aufschlagen(i);
    if (S.mehr) {
      const r = Math.sign(S.mehr);
      S.mehr -= r;
      if (!beginne(r, false)) S.mehr = 0;
    }
  }
  // ---------------- finger and mouse on the pages ----------------
  const _a = new THREE.Vector3(),
    _b = new THREE.Vector3();
  // where a pointer meets the open book: [x, y] in its frame, or null
  function trifft(e) {
    if (!T || S.auf < 0.9) return null;
    const r = cv.getBoundingClientRect();
    _a.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).unproject(cam);
    T.g.updateWorldMatrix(true, false);
    T.g.worldToLocal(_a);
    T.g.worldToLocal(_b.copy(cam.position));
    const d = _a.sub(_b),
      t = (0.018 - _b.z) / d.z;
    if (!(t > 0)) return null;
    return [_b.x + d.x * t, _b.y + d.y * t];
  }
  let zug = null; // { x0, r, t, weit }
  function runter(e) {
    if (!S.offen || S.geht || zug || e.target !== cv || (e.button !== undefined && e.button > 0)) return;
    const p = trifft(e);
    if (!p || Math.abs(p[0]) > BR + 0.012 || Math.abs(p[1]) > HO / 2 + 0.012) return;
    e.preventDefault();
    e.stopPropagation();
    zug = { x0: p[0], r: p[0] > 0 ? 1 : -1, t: e.timeStamp, weit: 0, id: e.pointerId };
  }
  function zieht(e) {
    if (!zug || e.pointerId !== zug.id) return;
    e.stopPropagation();
    if (!S.offen || S.geht) return;
    const p = trifft(e);
    if (!p) return;
    const weg = (zug.x0 - p[0]) * zug.r;
    zug.weit = Math.max(zug.weit, Math.abs(weg));
    if (zug.weit < 0.007) return;
    if (!S.w && !zug.lief) {
      zug.lief = true;
      if (beginne(zug.r, true)) {
        zug.w = S.w;
        VW.ton('blatt', 0.2);
      }
    }
    if (zug.w && S.w === zug.w) S.w.ziel = clamp(weg / (2 * Math.max(0.07, Math.abs(zug.x0))), 0, 1);
  }
  function hoch(e) {
    if (!zug || e.pointerId !== zug.id) return;
    e.stopPropagation();
    const z = zug,
      kurz = e.timeStamp - z.t < 420;
    zug = null;
    if (z.w && S.w === z.w) {
      // let go: over it falls, or back
      const w = S.w;
      w.nach = w.p > 0.4 || (kurz && w.ziel > 0.06) ? 1 : 0;
      w.von = Math.max(w.p, 1e-3);
      w.hand = false;
      w.t = 0;
      w.T = 0.25 + 0.6 * Math.abs(w.nach - w.p);
    } else if (z.weit < 0.007 && kurz) blaettern(z.r); // (does nothing any more once it is put away)
  }
  stage.addEventListener('pointerdown', runter, { capture: true });
  window.addEventListener('pointermove', zieht, { capture: true });
  window.addEventListener('pointerup', hoch, { capture: true });
  window.addEventListener('pointercancel', hoch, { capture: true });
  // ================================================ what stands in it ================================================
  function inhalt() {
    const M = new Map();
    let baeume = [],
      monat = 6,
      jahr = 2026;
    try {
      const d = DN.dateStr(CLOCK.t, true).match(/(\d{4})\s*$/);
      if (d) jahr = +d[1];
      monat = clamp(Math.round(GPLAN.seasonMonth()) || 6, 1, 12);
      baeume = [...new Set((GPLAN.site().trees || []).map(t => t[4]))];
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          if (!e.p || e.vis === false) continue;
          const a = M.get(e.p.id);
          if (a) a.n++;
          else M.set(e.p.id, { p: e.p, n: 1 });
        }
    } catch (e) {
      console.warn('gg/gg_buch', e);
    }
    const L = [...M.values()],
      sig = [monat, jahr, baeume.join(), L.map(e => e.p.id + e.n).join()].join('|');
    if (sig === S.sig) return;
    S.sig = sig;
    S.seiten = B.seiten({ pflanzen: L, baeume, monat, jahr });
    S.i = 0;
    leeren();
  }
  // ================================================ taking it up, putting it away ================================================
  const _e = new THREE.Euler(),
    _q = new THREE.Quaternion(),
    _k = new THREE.Quaternion(),
    _o = new THREE.Vector3();
  const D2R = Math.PI / 180;
  // its place: before the reader, not before the camera – one can look up from it (called by HELD each frame)
  function stelle() {
    if (!T || !S.lese) return;
    const e = S.geht ? glatt(S.auf) : 1 - Math.pow(1 - S.auf, 3),
      t = 1 - e;
    _q.setFromEuler(_e.set(S.lese.pitch * D2R, -S.lese.yaw * D2R, -VW.R.roll * D2R, 'YXZ'));
    _o.set(0.02 * t, 0.004 - 0.36 * t, -WEG + 0.08 * t).applyQuaternion(_q);
    T.g.position.copy(cam.position).add(_o);
    T.g.quaternion.copy(_q).multiply(_k.setFromEuler(_e.set(NEIGUNG - 0.9 * t, 0, 0.05 * t, 'YXZ')));
  }
  function auf() {
    const s = VW.R.seat;
    if (!VW.an || !s || S.offen) return false;
    baue();
    inhalt();
    aufschlagen(Math.min(S.i, letzte()));
    haendeWeg(0);
    const liegt = s.kind === 'lie';
    S.vor = {
      yaw: P.yaw,
      pitch: P.pitch,
      zoom: VW.R.zoomZ,
      held: { obj: HELD.obj, vm: HELD.vm, post: HELD.post, fov: HELD.fov, away: HELD.away },
    };
    // sitting one looks down a little; lying the book is held up against the sky
    S.lese = { yaw: P.yaw, pitch: liegt ? clamp(P.pitch - 6, -4, 16) : clamp(P.pitch - 8, -15, -9) };
    S.offen = true;
    S.geht = false;
    S.auf = 0;
    S.blickT = 0;
    S.mehr = 0;
    S.w = null;
    HELD.set(T.g, { x: 0, y: 0, z: -WEG, s: 1 });
    HELD.post = stelle;
    HELD.fov = 0;
    VW.R.zoomZ = Math.max(VW.R.zoomZ, 1.55);
    GGMATTE.arm(false);
    VW.ruhe(true);
    VW.ton('blatt', 0.22);
    stelle();
    kerzeT = 1; // (light and candle at once)
    KERN.emit('ggbuch:auf', { seiten: S.seiten.length });
    return true;
  }
  function zu() {
    if (!S.offen || S.geht) return;
    S.mehr = 0;
    if (S.w) fertig(S.w.p > 0.5 ? 1 : 0);
    S.geht = true;
    VW.ton('zuklapp', 0.4);
    S.blickT = 0;
    const V = S.vor;
    if (Math.abs(VW.R.zoomZ - 1.55) < 0.02) VW.R.zoomZ = V.zoom;
  }
  // gone: what one held before is back
  function weg() {
    if (!S.offen) return;
    const H = S.vor.held;
    S.offen = S.geht = false;
    S.auf = 0;
    S.w = null;
    zug = null;
    HELD.set(H.obj, H.vm);
    HELD.post = H.post || null;
    HELD.fov = H.fov || 0;
    HELD.away = !!H.away;
    GGMATTE.arm(true);
    kerze(false);
    S.vor = S.lese = null;
    leeren();
    KERN.emit('ggbuch:zu', {});
    markDirty();
  }
  // By day a page with the sun behind it would be dark grey before the bright garden. The eye gets used to it, and the sunlit lawn and one's own shirt throw
  // light on it: the sky's light counts for more on the paper, the less the sun itself falls on it (hands and cover a little). While the sun stands low
  // it counts most: then the sky before one is bright and one's own shade dark (measured 23.12.2026: pages 61, 71, 77 before a sky of 204, 201, 196)
  const _n = new THREE.Vector3();
  function hell(el) {
    const U = HELD.scene.environment ? HELD.scene : scene;
    if (!U.environment) return;
    _n.set(0, 0, 1).applyQuaternion(T.g.quaternion);
    const s = Math.max(0, _n.dot(sunDir)) * sun.intensity * 0.9,
      f = glatt(clamp((el + 3) / 12, 0, 1)) * (1 - glatt(clamp(s / 1.4, 0, 1))),
      tief = 1 - glatt(clamp((el - 8) / 18, 0, 1));
    for (const m of T.stoffe) {
      m.envMap = U.environment;
      m.envMapRotation.copy(U.environmentRotation);
      m.envMapIntensity = U.environmentIntensity * (1 + f * (m.userData.papier ? 3.3 + 9 * tief : 1.2 + 6 * tief));
    }
    S.hell = f;
  }
  // ---------------- the lantern beside the reader ----------------
  // One sees what one reads by: a lantern on a forged hook (a thing of the garden, gg/gg_dinge_licht.js), left of the book in the grass, on the right where
  // something is in the way, none on a floor or in a house. It stands there from the late afternoon on, is lit at dusk and stays until one gets up.
  let LAT = null; // { g: the thing | null: no room for it, an: lit }
  function laterne(da, an) {
    if (!da) {
      if (LAT && LAT.g) GGDINGE.weg(LAT.g);
      LAT = null;
      return;
    }
    if (!LAT) {
      const L = (LAT = { g: null, an: false }),
        a = S.lese.yaw * D2R,
        rx = Math.cos(a),
        ry = -Math.sin(a),
        auge = cam.position.y,
        liegt = VW.R.seat && VW.R.seat.kind === 'lie';
      // (beside a hammock in its stand a little further out, and further ahead to stay in sight: there its feet are in the way)
      for (const [r, s, v] of [
        [0.54, 0.9],
        [0.74, 1.1],
        [0.84, 1.2],
        [0.92, 1.3],
      ].flatMap(w => [
        [-1, ...w],
        [1, ...w],
      ])) {
        const x = cam.position.x + Math.sin(a) * v + rx * s * r,
          y = -cam.position.z + Math.cos(a) * v + ry * s * r,
          [z, art] = floorInfo(x, y, P.feet),
          m = (auge - z + (liegt ? 0.02 : -0.25)) / 0.86,
          q = [x, y];
        if (art !== 'ground' || m < 0.8 || m > 1.45 || KERN.inside(x, y, z + 1)) continue;
        collide(q, z, true);
        if (Math.hypot(q[0] - x, q[1] - y) > 0.02) continue;
        GGDINGE.bau('laterne-haken', g => {
          // (one may have got up in the meantime)
          if (!g || LAT !== L) return;
          // its light hangs 11 cm beside the thing's middle: towards the book
          g.position.set(x + rx * r * 0.11 * m, z, -(y + ry * r * 0.11 * m));
          g.rotation.y = -a + (r > 0 ? Math.PI : 0);
          g.scale.setScalar(m);
          scene.add(g);
          g.updateMatrixWorld(true);
          L.g = g;
          GGDINGE.licht(g, L.an);
          markDirty(true);
        });
        break;
      }
    }
    if (LAT.an !== an) {
      LAT.an = an;
      if (LAT.g) GGDINGE.licht(LAT.g, an);
    }
  }
  // what falls from it on the pages
  let kerzeT = 0;
  function kerze(an) {
    if (an) {
      _o.set(-0.34, 0.1, -0.17).applyQuaternion(_q);
      GGABEND.melde('vw:buchkerze', {
        x: cam.position.x + _o.x,
        y: -(cam.position.z + _o.z),
        z: cam.position.y + _o.y,
        farbe: 0xffb464,
        cd: 0.85,
        weite: 2.4,
        gr: 0.05,
        fl: 0.32,
        s: 11,
      });
    } else if (S.kerze) GGABEND.weg('vw:buchkerze');
    S.kerze = an;
  }
  // ---------------- per frame (gg/gg_verweilen.js calls it while one rests) ----------------
  let ruhT = 0;
  function takt(dt) {
    if (!S.offen) {
      // the first quiet moment: hands, covers and the shader program are made ready
      ruhT += dt;
      if (!S.fertig && VW.ruht && ruhT > 1.4) vorbereiten();
      // the book is closed, the lantern still there: it goes on with the evening
      if (LAT && (kerzeT += dt) > 0.5) {
        kerzeT = 0;
        laterne(true, DN.sky(DN.jdOf(CLOCK.t)).sunEl < (LAT.an ? 1.2 : 0.5));
      }
      return;
    }
    if (S.auf < 1 || S.geht) {
      S.auf = clamp(S.auf + (S.geht ? -dt / 0.6 : dt / 1.15), 0, 1);
      if (S.geht && S.auf <= 0) return weg();
      MOTION.lastMove = performance.now();
      markDirty();
    }
    // the eyes go to the page, and back up from it
    if (S.blickT < 1.2) {
      S.blickT += dt;
      const z = S.geht ? S.vor : S.lese,
        k = 1 - Math.exp(-dt * (S.geht ? 5 : 3.2));
      if (!z || Math.abs(VW.R.dreh.vx) + Math.abs(VW.R.dreh.vy) > 0.05) S.blickT = 9;
      else {
        P.yaw += (((z.yaw - P.yaw + 540) % 360) - 180) * k;
        P.pitch += (z.pitch - P.pitch) * k;
        markDirty();
      }
    }
    wende(dt);
    if (!S.w && S.auf >= 1 && !zug) voraus();
    if (HELD.obj !== T.g) return weg(); // something else was taken in the hand
    kerzeT += dt;
    if (kerzeT > 0.25) {
      kerzeT = 0;
      const el = DN.sky(DN.jdOf(CLOCK.t)).sunEl;
      hell(el);
      if (el < 0.5 || S.kerze) kerze(el < 1.2);
      if (el < 9 || LAT) laterne(true, S.kerze);
    }
  }
  function vorbereiten() {
    S.fertig = true;
    const f = () => {
      try {
        const neu = !T;
        baue();
        if (!neu || S.offen) return;
        // compiled for the scene it will be drawn in: its own sun and lamp, the world's sky
        const alt = GL.getRenderTarget(),
          rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
        HELD.scene.environment = scene.environment;
        GL.setRenderTarget(rt);
        try {
          GL.compile(T.g, cam, HELD.scene);
        } finally {
          GL.setRenderTarget(alt);
          rt.dispose();
        }
      } catch (e) {
        console.warn('gg/gg_buch', e);
      }
    };
    if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 1500 });
    else setTimeout(f, 60);
  }
  // ---------------- its place in the bar ----------------
  const sv = d =>
      `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`,
    IC = {
      buch: sv(
        '<path d="M10 5.7C8.4 4.5 6 4.1 2.8 4.3v10.2c3.2-.2 5.6.2 7.2 1.4 1.6-1.2 4-1.6 7.2-1.4V4.3C14 4.1 11.6 4.5 10 5.7Z"/><path d="M10 5.7v10.2"/>'
      ),
      l: sv('<path d="M11.8 5 7 10l4.8 5"/>'),
      r: sv('<path d="M8.2 5 13 10l-4.8 5"/>'),
    };
  VW.teil({
    id: 'buch',
    order: 20,
    knopf: k =>
      S.offen && !S.geht
        ? k('buch-', IC.l, '', 'Zurückblättern (Pfeil links)') +
          k('buch', IC.buch, 'Zuklappen', 'Das Buch weglegen (B)', true) +
          k('buch+', IC.r, '', 'Weiterblättern (Pfeil rechts)')
        : k('buch', IC.buch, 'Buch', 'Im Gartenbuch blättern (B)'),
    klick(id) {
      if (id === 'buch') S.offen && !S.geht ? zu() : auf();
      else if (id === 'buch+') blaettern(1);
      else if (id === 'buch-') blaettern(-1);
      else return false;
      return true;
    },
    taste(k) {
      if (k === 'b') {
        if (S.offen) zu();
        else auf();
        return true;
      }
      if (!S.offen || S.geht) return false;
      if (k === 'arrowright' || k === 'pagedown') return (blaettern(1), true);
      if (k === 'arrowleft' || k === 'pageup') return (blaettern(-1), true);
      return false;
    },
    takt,
    offen: () => S.offen && !S.geht,
    esc() {
      if (!S.offen || S.geht) return false;
      zu();
      return true;
    },
    ende() {
      weg();
      laterne(false);
    },
    bereit: vorbereiten,
  });
  return {
    S,
    TEX,
    get T() {
      return T;
    },
    get offen() {
      return S.offen && !S.geht;
    },
    auf,
    zu,
    weg,
    blaettern,
    gehe,
    stelle,
    inhalt,
    stand: () => ({
      offen: S.offen && !S.geht,
      auf: +S.auf.toFixed(2),
      i: S.i,
      n: S.seiten.length,
      wendet: S.w ? +S.w.p.toFixed(3) : null,
      bilder: TEX.size,
      kerze: S.kerze,
      laterne: LAT && LAT.g ? (LAT.an ? 'an' : 'aus') : null,
      ms: S.ms,
      malMs: S.malMs,
      hell: S.hell === undefined ? null : +S.hell.toFixed(2),
      blaetter: S.blaetter,
      held: HELD.obj === (T && T.g),
      sitzt: !!PLAY.seat,
    }),
  };
})();
window.GGBUCH = GGBUCH;
