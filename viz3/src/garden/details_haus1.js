// ===================== natur-haus1 (Falko, 22.12.2026: „wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude herum“): =====================
// what the bungalow, the greenhouse and the washhouse of today carry of daily life and of weather. Three parts, used by the buildings' own modules
// (garden/bungalow.js, greenhouse.js, washhouse.js) while they build:
//   HAUS1.nah(g, r, fn)     small things: fn builds them into a group of its own; nearly all are plain colours (the palette of
//                           garden/garten_kit.js), so render/zmerge.js makes one mesh a building of them all, as small for CULL (core/assets.js)
//                           as the largest piece r says – a cup is drawn from 20 m on, a tub from 60 m. No shader program of its own.
//   HAUS1.stueck(g, r, fn)  the same for what moves by itself
//   HAUS1.spur(…), .band(…) traces of weather and use – splashed earth, algae, rust under screws, dust and old putty on the panes, drips, a
//                           cobweb – as flat pictures 3 mm before the surface, all from one picture of 512 px painted here (SPUR); they go
//                           with the walls when a draft opens one (garden/huelle.js: H.flaeche, H.haengt)
//   the things themselves   besen(), laterne(), windspiel(), giesskanne … each stands, lies or hangs on something; what can be used registers
//                           itself with garden/garten_in.js (GACTS, GLAMPS)
// Everything in metres in the building's own frame (x along its heading, y to its left, z up); random numbers of its own (rng), so nothing
// further down changes. Rule for the extension planner (gbau/gb_passung.js measures what juts out above 1.5 m): on the walls one may build at,
// things stay below 1.5 m or within 10 cm of the wall.
import * as THREE from 'three';
import { V } from '../core/head.js';
import { LADEVORRAT } from '../boot/laden_vorrat.js'; // natur-start
import { ANISO, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { tagPh } from '../core/geo.js';
import { gB, MATS } from './site_base.js';
import { GACTS, KM, leaf, mergeGroup, paletteize, put, rng, twin } from './garten_kit.js';
export const HAUS1 = (() => {
  const LISTE = []; // { key, name, haus } what there is (tests, docs)
  // ---- plain colours, one material each ----
  const FM = new Map();
  const F = (c, r = 0.85, m = 0, d = false) => {
    const k = c + '|' + r + '|' + m + '|' + d;
    if (!FM.has(k))
      FM.set(k, plain({ color: c, roughness: r, metalness: m, side: d ? THREE.DoubleSide : THREE.FrontSide }));
    return FM.get(k);
  };
  // ---- one picture for what is printed or painted: signs, scales, pages, labels, the mat ----
  const BN = 512,
    BR = {
      schild: [0, 0, 192, 124],
      null: [196, 0, 88, 60],
      therm: [452, 0, 60, 280],
      kalender: [0, 128, 156, 220],
      uhr: [160, 128, 128, 128],
      buch: [288, 0, 160, 112],
      zeitung: [292, 116, 156, 116],
      matte: [0, 352, 256, 156],
      tuete1: [260, 352, 78, 108],
      tuete2: [342, 352, 78, 108],
      gelb: [452, 284, 56, 100],
      korb: [292, 236, 156, 112],
      zettel0: [160, 260, 128, 21],
      zettel1: [160, 283, 128, 21],
      zettel2: [160, 306, 128, 21],
      zettel3: [160, 329, 128, 21],
    };
  let bildM = null;
  function bild() {
    if (bildM) return bildM;
    const c = document.createElement('canvas');
    c.width = c.height = BN;
    const q = c.getContext('2d'),
      R = rng(77),
      feld = (k, f) => {
        const [x, y, w, h] = BR[k];
        q.save();
        q.translate(x, y);
        f(w, h);
        q.restore();
      };
    q.fillStyle = '#d8cfba';
    q.fillRect(0, 0, BN, BN);
    // the enamel sign: white, a blue line round it, blue letters; chipped at the screws
    feld('schild', (w, h) => {
      q.fillStyle = '#f3f1e8';
      q.fillRect(0, 0, w, h);
      q.strokeStyle = '#24447e';
      q.lineWidth = 5;
      q.strokeRect(8, 8, w - 16, h - 16);
      q.fillStyle = '#24447e';
      q.textAlign = 'center';
      q.font = 'bold 33px Georgia, serif';
      q.fillText('Bitte', w / 2, 44);
      q.font = 'bold 27px Georgia, serif';
      q.fillText('Füße', w / 2, 74);
      q.fillText('abtreten', w / 2, 102);
      for (const [x, y] of [
        [15, 15],
        [w - 15, 15],
        [15, h - 15],
        [w - 15, h - 15],
      ]) {
        q.fillStyle = '#5b2f1c';
        q.beginPath();
        q.arc(x, y, 5 + R() * 3, 0, 6.3);
        q.fill();
        q.fillStyle = '#2b2320';
        q.beginPath();
        q.arc(x, y, 3, 0, 6.3);
        q.fill();
      }
    });
    feld('null', (w, h) => {
      q.fillStyle = '#f3f1e8';
      q.fillRect(0, 0, w, h);
      q.strokeStyle = '#1d1d1b';
      q.lineWidth = 3;
      q.strokeRect(4, 4, w - 8, h - 8);
      q.fillStyle = '#1d1d1b';
      q.textAlign = 'center';
      q.font = 'bold 44px Georgia, serif';
      q.fillText('00', w / 2, 46);
    });
    // the thermometer's scale: −30 … +50 °C, a line every two degrees
    feld('therm', (w, h) => {
      q.fillStyle = '#f4f2e9';
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#26324a';
      q.font = '10px sans-serif';
      for (let t = -30; t <= 50; t += 2) {
        const y = h - 44 - ((t + 30) / 80) * (h - 66),
          l = t % 10 ? 5 : 11;
        q.fillRect(w / 2 - 6 - l, y, l, 1.4);
        q.fillRect(w / 2 + 6, y, l, 1.4);
        if (t % 10 === 0) {
          q.textAlign = 'right';
          q.fillText(String(Math.abs(t)), w / 2 - 18, y + 4);
        }
      }
      q.textAlign = 'center';
      q.fillText('°C', w - 12, 14);
      q.fillStyle = '#d9d9d2';
      q.fillRect(w / 2 - 3, 10, 6, h - 40);
    });
    // a wall calendar: a picture of the hills over the month's days
    feld('kalender', (w, h) => {
      q.fillStyle = '#f5f2ea';
      q.fillRect(0, 0, w, h);
      const g = q.createLinearGradient(0, 0, 0, 96);
      g.addColorStop(0, '#9fc3d9');
      g.addColorStop(1, '#e9dfc0');
      q.fillStyle = g;
      q.fillRect(6, 6, w - 12, 100);
      for (const [y0, a, f, p, col] of [
        [66, 9, 0.05, 0.4, '#7d9a77'],
        [80, 7, 0.08, 2, '#5c7f4c'],
        [94, 5, 0.06, 4, '#476a38'],
      ]) {
        q.fillStyle = col;
        q.beginPath();
        q.moveTo(6, 106);
        for (let x = 6; x <= w - 6; x += 4) q.lineTo(x, y0 + Math.sin(x * f + p) * a);
        q.lineTo(w - 6, 106);
        q.fill();
      }
      q.fillStyle = '#7a2f2a';
      q.textAlign = 'center';
      q.font = 'bold 14px Georgia, serif';
      q.fillText('Mo Di Mi Do Fr Sa So', w / 2, 126);
      q.font = '12px Georgia, serif';
      for (let d = 1; d <= 31; d++) {
        const k = d + 0;
        q.fillStyle = k % 7 === 0 ? '#b8352c' : '#2b2b2b';
        q.fillText(String(d), 18 + ((k - 1) % 7) * 20, 144 + Math.floor((k - 1) / 7) * 17);
      }
      q.strokeStyle = '#b8352c';
      q.lineWidth = 1.6;
      q.beginPath();
      q.arc(78, 174, 9, 0, 6.3);
      q.stroke();
    });
    feld('uhr', (w, h) => {
      q.fillStyle = '#efe9da';
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#22201c';
      for (let i = 0; i < 60; i++) {
        q.save();
        q.translate(w / 2, h / 2);
        q.rotate((i / 60) * Math.PI * 2);
        q.fillRect(i % 5 ? -0.7 : -1.6, -59, i % 5 ? 1.4 : 3.2, i % 5 ? 4 : 8);
        q.restore();
      }
      q.textAlign = 'center';
      q.font = 'bold 16px sans-serif';
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        q.fillText(String(i), w / 2 + Math.sin(a) * 42, h / 2 - Math.cos(a) * 42 + 6);
      }
    });
    const zeilen = (x0, y0, w, n, dy, col = 'rgba(40,36,30,0.55)') => {
      q.fillStyle = col;
      for (let i = 0; i < n; i++) {
        let x = x0 + (i % 6 === 0 ? 6 : 0);
        while (x < x0 + w - 3) {
          const l = Math.min(3 + R() * 9, x0 + w - x);
          q.fillRect(x, y0 + i * dy, l, 1.3);
          x += l + 2;
          if (i % 6 === 5 && x > x0 + w * 0.6) break;
        }
      }
    };
    feld('buch', (w, h) => {
      q.fillStyle = '#f0e8d4';
      q.fillRect(0, 0, w, h);
      zeilen(10, 12, w / 2 - 20, 20, 4.4);
      zeilen(w / 2 + 10, 12, w / 2 - 20, 19, 4.4);
      const g = q.createLinearGradient(w / 2 - 14, 0, w / 2 + 14, 0);
      g.addColorStop(0, 'rgba(90,70,40,0)');
      g.addColorStop(0.5, 'rgba(90,70,40,0.55)');
      g.addColorStop(1, 'rgba(90,70,40,0)');
      q.fillStyle = g;
      q.fillRect(w / 2 - 14, 0, 28, h);
    });
    feld('zeitung', (w, h) => {
      q.fillStyle = '#e4dfd2';
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#22201c';
      q.textAlign = 'center';
      q.font = 'bold 15px Georgia, serif';
      q.fillText('Gartenblatt', w / 2, 16);
      q.fillRect(6, 20, w - 12, 1.2);
      q.fillStyle = '#7f8a78';
      q.fillRect(8, 26, 62, 40);
      zeilen(76, 27, 72, 9, 4.6);
      for (let k = 0; k < 3; k++) zeilen(8 + k * 48, 72, 44, 9, 4.6);
    });
    // coir: short fibres every way, two dark stripes inside the edge
    feld('matte', (w, h) => {
      q.fillStyle = '#8a6a42';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        const k = R();
        q.fillStyle = k < 0.45 ? 'rgba(190,150,96,0.5)' : k < 0.8 ? 'rgba(74,54,32,0.45)' : 'rgba(222,190,130,0.35)';
        const v = R() < 0.5;
        q.fillRect(R() * w, R() * h, v ? 1 : 2 + R() * 3, v ? 2 + R() * 3 : 1);
      }
      q.strokeStyle = 'rgba(38,30,24,0.72)';
      q.lineWidth = 6;
      q.strokeRect(14, 14, w - 28, h - 28);
      q.lineWidth = 2.5;
      q.strokeRect(24, 24, w - 48, h - 48);
      // worn and trodden where one stands
      const g = q.createRadialGradient(w / 2, h * 0.55, 6, w / 2, h * 0.55, 84);
      g.addColorStop(0, 'rgba(60,46,32,0.42)');
      g.addColorStop(1, 'rgba(60,46,32,0)');
      q.fillStyle = g;
      q.fillRect(0, 0, w, h);
    });
    // seed bags, drawn by hand: marigolds, radishes
    for (const [k, t, a, b] of [
      ['tuete1', 'Ringelblume', '#e98a2a', '#f3b43c'],
      ['tuete2', 'Radieschen', '#c23a4a', '#e8708a'],
    ])
      feld(k, (w, h) => {
        q.fillStyle = '#efe6cf';
        q.fillRect(0, 0, w, h);
        q.fillStyle = '#4f7442';
        for (let i = 0; i < 5; i++) {
          q.beginPath();
          q.ellipse(w / 2 + (i - 2) * 11, h * 0.66 - Math.abs(i - 2) * 3, 5, 17, (i - 2) * 0.35, 0, 6.3);
          q.fill();
        }
        for (const [x, y, r] of [
          [w * 0.32, h * 0.42, 12],
          [w * 0.66, h * 0.36, 14],
          [w * 0.52, h * 0.56, 11],
        ]) {
          q.fillStyle = a;
          q.beginPath();
          q.arc(x, y, r, 0, 6.3);
          q.fill();
          q.fillStyle = b;
          q.beginPath();
          q.arc(x, y, r * 0.55, 0, 6.3);
          q.fill();
        }
        q.fillStyle = '#2f3a2a';
        q.textAlign = 'center';
        q.font = 'bold 11px Georgia, serif';
        q.fillText(t, w / 2, 16);
      });
    feld('gelb', (w, h) => {
      q.fillStyle = '#e9c522';
      q.fillRect(0, 0, w, h);
      q.fillStyle = 'rgba(40,34,20,0.75)';
      for (let i = 0; i < 46; i++) q.fillRect(3 + R() * (w - 6), 8 + R() * (h - 12), 1 + R() * 1.6, 1 + R() * 1.2);
    });
    feld('korb', (w, h) => {
      const s = 13;
      q.fillStyle = '#6d4c2c';
      q.fillRect(0, 0, w, h);
      for (let j = 0; j * 7 < h; j++)
        for (let i = -1; i * s < w; i++) {
          const x = i * s + ((j % 2) * s) / 2,
            k = 0.85 + R() * 0.3;
          q.fillStyle = `rgb(${Math.round(178 * k)},${Math.round(134 * k)},${Math.round(82 * k)})`;
          q.fillRect(x + 1, j * 7 + 1, s - 2, 5);
          q.fillStyle = 'rgba(255,235,190,0.25)';
          q.fillRect(x + 1, j * 7 + 1, s - 2, 1.6);
        }
    });
    ['Tomate', 'Gurke', 'Basilikum', 'Salat'].forEach((t, i) =>
      feld('zettel' + i, (w, h) => {
        q.fillStyle = '#ddc9a0';
        q.fillRect(0, 0, w, h);
        q.fillStyle = '#2a2622';
        q.textAlign = 'left';
        q.font = 'italic 17px Georgia, serif';
        q.fillText(t, 8, 16);
      })
    );
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    bildM = plain({ map: t, roughness: 0.75 });
    bildM.name = 'haus1-bild';
    return bildM;
  }
  // a geometry's UVs (0 … 1) into a field of the picture
  function aufFeld(geo, k, N = BN, T = BR) {
    const [x, y, w, h] = T[k],
      uv = geo.attributes.uv,
      e = 0.6;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (x + e + uv.getX(i) * (w - 2 * e)) / N, 1 - (y + e + (1 - uv.getY(i)) * (h - 2 * e)) / N);
    return geo;
  }
  const tafel = (g, k, w, h, x, y, z, o = {}) =>
    put(g, aufFeld(new THREE.PlaneGeometry(w, h), k), bild(), x, y, z, Object.assign({ cast: false }, o));

  // ---------------- traces of weather and use: one picture, painted once ----------------
  // (RGB and alpha apart, so that no dark seam shows round what is faint)
  const SN = 512,
    SR = {
      fuss: [0, 0, 512, 96], // 2.56 m along the wall, 48 cm high – runs on at its ends
      algen: [2, 98, 188, 188],
      bleich: [194, 98, 92, 188],
      erde: [290, 98, 92, 188],
      rost0: [386, 98, 28, 124],
      rost1: [418, 98, 28, 124],
      rost2: [450, 98, 28, 124],
      netz: [386, 226, 124, 124],
      scheibe: [2, 290, 124, 124],
      tropf: [130, 290, 252, 60],
      laub: [130, 354, 124, 124],
      tritt: [258, 354, 60, 124],
      rand: [322, 354, 60, 60],
      kruemel: [322, 418, 60, 60],
      riss: [386, 354, 124, 124],
      moos: [2, 418, 124, 92],
      // v25-drinnen: what living in a room leaves – the foot of a door that shoes push open, fingers round a handle and a switch, soot over a stove
      kante: [130, 482, 252, 28],
      griff: [386, 482, 60, 28],
      russ: [450, 482, 60, 28],
    };
  const HA = (x, y, s) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  // value noise; per: repeats after so many cells along x
  const rausch = (x, y, s, per = 0) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      w = k => (per ? ((k % per) + per) % per : k);
    const p = HA(w(i), j, s),
      q = HA(w(i + 1), j, s),
      r = HA(w(i), j + 1, s),
      t = HA(w(i + 1), j + 1, s);
    return p + (q - p) * a + (r - p + (p - q - r + t) * a) * b;
  };
  const glatt = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // pure: the picture as bytes, row 0 at the bottom (test/unit/natur_haus1.test.mjs)
  function malen() {
    const D = new Uint8Array(SN * SN * 4);
    const feld = (k, rgb, fn) => {
      const [x0, y0, w, h] = SR[k];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = fn(x, y, w, h), // y down from the field's top → [alpha, r?, g?, b?]
            i = ((SN - 1 - y0 - y) * SN + x0 + x) * 4,
            m = Array.isArray(c) ? c : [c, ...rgb];
          D[i] = m[1];
          D[i + 1] = m[2];
          D[i + 2] = m[3];
          D[i + 3] = Math.max(0, Math.min(1, m[0])) * 255;
        }
    };
    // earth splashed up the foot of a wall: dense below, a ragged edge, single drops above; green where it stays damp
    feld('fuss', [98, 84, 62], (x, y, w, h) => {
      const z = (h - y) / h,
        n =
          rausch(x / 32, y / 24, 1, 16) * 0.55 +
          rausch(x / 8, y / 8, 2, 64) * 0.3 +
          rausch(x / 2.67, y / 2.67, 3, 192) * 0.15,
        a = glatt(0.95, 0.05, z + (0.5 - n) * 0.75) * 0.62,
        d = rausch(x / 2, y / 2, 4, 256) > 0.86 + z * 0.1 ? 0.45 * (1 - z) : 0,
        gr = glatt(0.5, 0.72, rausch(x / 21.33, y / 20, 5, 24)) * glatt(0.6, 0.1, z);
      return [Math.max(a, d) * glatt(0, 0.06, 1 - z), 98 - gr * 30, 84 + gr * 6, 62 - gr * 22];
    });
    // a green film in patches, thicker below
    feld('algen', [74, 92, 52], (x, y, w, h) => {
      // (it creeps up along the joints of the boards: drawn out upwards, no clouds)
      const n =
          rausch(x / 9, y / 46, 11) * 0.42 + rausch(x / 4.2, y / 13, 12) * 0.33 + rausch(x / 1.9, y / 3, 13) * 0.25,
        r = Math.min(x, w - 1 - x, y, h - 1 - y) / 24;
      return Math.min(1, r) * glatt(0.4, 0.86, n + ((y / h) * 0.5 - 0.2)) * 0.5;
    });
    // bleached by sun and rain: pale streaks down the boards
    feld('bleich', [214, 212, 200], (x, y, w, h) => {
      const n = rausch(x / 3.2, y / 60, 21) * 0.6 + rausch(x / 9, y / 24, 22) * 0.4,
        r = Math.min(x, w - 1 - x, y, h - 1 - y) / 26;
      return Math.min(1, r) * glatt(0.35, 0.9, n) * 0.3;
    });
    // trodden earth, soft at its edges
    feld('erde', [96, 80, 58], (x, y, w, h) => {
      const n = rausch(x / 14, y / 14, 25) * 0.5 + rausch(x / 5, y / 5, 26) * 0.3 + rausch(x / 2, y / 2, 27) * 0.2,
        r = Math.min(x, w - 1 - x, (y * w) / h, ((h - 1 - y) * w) / h) / 30,
        k = 0.78 + 0.5 * rausch(x / 3, y / 3, 28);
      return [glatt(0.1, 0.75, Math.min(1, r) + (n - 0.5) * 0.7) * 0.85, 92 * k, 76 * k, 55 * k];
    });
    for (let k = 0; k < 3; k++)
      feld('rost' + k, [122, 62, 26], (x, y, w, h) => {
        const m = w / 2 + Math.sin(y / 17 + k * 2) * 1.8,
          b = 1.4 + (1 - y / h) * (2.4 + k) + rausch(y / 9, k, 31) * 3,
          a =
            glatt(b, b * 0.25, Math.abs(x - m)) * glatt(1, 0.15, y / h) * (0.55 + 0.45 * rausch(x / 2, y / 5, 32 + k)),
          kopf = glatt(4.4, 2, Math.hypot(x - w / 2, y - 5));
        return Math.max(a * 0.85, kopf);
      });
    // a cobweb across a corner: spokes from the top left, threads between them hanging a little
    feld('netz', [232, 232, 226], (x, y, w) => {
      const r = Math.hypot(x, y) / w,
        t = (Math.atan2(y, x) / (Math.PI / 2)) * 7,
        f = t - Math.floor(t),
        s = Math.min(f, 1 - f),
        faden = r < 0.93 ? glatt(1.3, 0.2, s * r * w * 0.22) : 0,
        ri = (r + s * 0.05) * 13 + Math.floor(t) * 0.13,
        ring = r > 0.1 && r < 0.9 ? glatt(0.13, 0.03, Math.abs(ri - Math.round(ri))) : 0,
        l = HA(Math.floor(t), Math.round(ri), 41) > 0.16 ? 1 : 0;
      return Math.max(faden * 0.75, ring * l * 0.55) * (r > 0.95 ? 0 : 1);
    });
    // an old pane: putty along the edge, dust in the corners, rain spots
    feld('scheibe', [222, 218, 206], (x, y, w, h) => {
      const e = Math.min(x, w - 1 - x, y, h - 1 - y),
        kitt = e < 4.5 + rausch(x / 9, y / 9, 51) * 2.4 ? 0.92 : 0,
        ex = Math.min(x, w - 1 - x) / w,
        ey = (h - 1 - y) / h,
        staub = glatt(0.34, 0, Math.hypot(ex, ey * 1.2)) * 0.5 + glatt(0.2, 0, ey) * 0.28 + 0.05,
        sp = rausch(x / 2.6, y / 2.6, 52) > 0.8 ? 0.16 : 0,
        lauf = glatt(0.62, 0.9, rausch(x / 3, y / 46, 53)) * 0.14;
      return kitt ? [kitt, 214, 208, 190] : [staub * (0.6 + 0.6 * rausch(x / 7, y / 7, 54)) + sp + lauf, 206, 202, 186];
    });
    // drips under a sill or an eaves board
    feld('tropf', [58, 54, 44], (x, y, w, h) => {
      const n = rausch(x / 4.2, 0.5, 61) * 0.65 + rausch(x / 1.7, y / 40, 62) * 0.35,
        l = 0.15 + 0.85 * rausch(x / 6, 3.5, 63);
      return glatt(0.42, 0.8, n) * glatt(l, l * 0.2, y / h) * 0.5 * Math.min(1, Math.min(x, w - 1 - x) / 6);
    });
    // a few dry leaves blown into a corner
    const RL = rng(9),
      B = Array.from({ length: 15 }, () => [14 + RL() * 96, 14 + RL() * 96, RL() * 6.28, 5 + RL() * 5, RL()]);
    feld('laub', [120, 82, 40], (x, y) => {
      for (const [bx, by, a, s, k] of B) {
        const dx = x - bx,
          dy = y - by,
          u = (dx * Math.cos(a) + dy * Math.sin(a)) / s,
          v = (-dx * Math.sin(a) + dy * Math.cos(a)) / s,
          b = 0.52 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.25 * u);
        if (Math.abs(u) < 1 && Math.abs(v) < b) {
          const rippe = Math.abs(v) < 0.07 ? 0.72 : 1 - 0.18 * Math.abs(Math.sin((u + Math.abs(v)) * 9));
          return [1, (118 + k * 58) * rippe, (78 + k * 34) * rippe, (38 + k * 14) * rippe];
        }
      }
      return [0, 120, 82, 40];
    });
    // two prints of a muddy boot
    feld('tritt', [84, 66, 44], (x, y, w, h) => {
      let a = 0;
      for (const [cx, cy, s] of [
        [w * 0.3, h * 0.3, 1],
        [w * 0.7, h * 0.72, -1],
      ]) {
        const dx = (x - cx) * s,
          dy = y - cy,
          vorn = Math.hypot(dx / 9.5, (dy + 9) / 15) < 1,
          ferse = Math.hypot(dx / 7.5, (dy - 17) / 9) < 1;
        if (vorn || ferse)
          a = Math.max(a, (Math.floor((dy + 100) / 3.4) % 2 ? 0.62 : 0.24) * (0.5 + 0.7 * rausch(x / 5, y / 5, 71)));
      }
      return a;
    });
    // the ring a pot leaves
    feld('rand', [70, 62, 50], (x, y, w) => {
      const r = Math.hypot(x - w / 2, y - w / 2) / (w / 2);
      return glatt(0.16, 0.02, Math.abs(r - 0.78)) * (0.3 + 0.5 * rausch(x / 6, y / 6, 81)) * 0.8;
    });
    feld('kruemel', [150, 112, 66], (x, y, w) => {
      const r = Math.hypot(x - w / 2, y - w / 2) / (w / 2),
        n = HA(x >> 1, y >> 1, 91);
      return [n > 0.93 + r * 0.05 && r < 0.95 ? 1 : 0, 130 + n * 60, 96 + n * 44, 54 + n * 24];
    });
    // cracks from the heart of a block of wood, the years round it
    feld('riss', [74, 50, 30], (x, y, w) => {
      const dx = x - w / 2,
        dy = y - w / 2,
        r = Math.hypot(dx, dy) / (w / 2),
        t = Math.atan2(dy, dx);
      let a = r < 1 ? glatt(0.2, 0.0, Math.abs(((r * 13 + rausch(t * 2 + 9, 1, 95) * 0.8) % 1) - 0.5)) * 0.2 : 0;
      for (const [w0, l, b] of [
        [0.4, 0.95, 1.5],
        [2.3, 0.8, 1.1],
        [3.6, 0.9, 1.3],
        [5.2, 0.7, 0.9],
      ]) {
        const d = Math.atan2(Math.sin(t - w0 - r * 0.2), Math.cos(t - w0 - r * 0.2)) * r * (w / 2);
        if (Math.abs(d) < b * (0.3 + r) && r < l) a = 0.85;
      }
      return r < 1 ? a : 0;
    });
    feld('moos', [86, 104, 44], (x, y, w, h) => {
      const n =
          rausch(x / 13, y / 13, 101) * 0.5 + rausch(x / 4, y / 4, 102) * 0.32 + rausch(x / 1.6, y / 1.6, 103) * 0.18,
        r = Math.min(x, w - 1 - x, y, h - 1 - y) / 20,
        k = 0.75 + 0.5 * rausch(x / 2, y / 2, 104);
      return [glatt(0.5, 0.62, n - (1 - Math.min(1, r)) * 0.4) * 0.92, 78 * k, 96 * k, 38 * k];
    });
    // v25-drinnen: grey from soles, densest at the edge, black strokes where a heel went along, paint knocked off to the wood
    const RK = rng(2512),
      STR = Array.from({ length: 15 }, () => [
        RK() * 252,
        6 + RK() * 18,
        6 + RK() * 26,
        (RK() - 0.5) * 0.5,
        0.5 + RK() * 0.8,
        RK(),
      ]),
      AB = Array.from({ length: 12 }, () => [RK() * 252, 20 + RK() * 8, 1.4 + RK() * 3.4, 0.8 + RK() * 1.7]);
    feld('kante', [82, 74, 62], (x, y, w, h) => {
      const z = (h - y) / h,
        n = rausch(x / 11, y / 7, 111) * 0.6 + rausch(x / 3, y / 3, 112) * 0.4,
        rand = Math.min(1, Math.min(x, w - 1 - x) / 5, y / 3);
      for (const [bx, by, rx, ry] of AB)
        if (Math.hypot((x - bx) / rx, (y - by) / ry) < 0.75 + 0.5 * n) return [0.85 * rand, 158, 126, 86];
      let s = 0;
      for (const [sx, sy, l, a, b, k] of STR) {
        const dx = x - sx,
          dy = y - sy,
          u = dx * Math.cos(a) + dy * Math.sin(a),
          v = -dx * Math.sin(a) + dy * Math.cos(a);
        if (u > 0 && u < l)
          s = Math.max(s, glatt(b, 0, Math.abs(v)) * (0.3 + 0.35 * k) * glatt(0, 4, u) * glatt(l, l - 5, u));
      }
      return Math.max(glatt(0.9, 0, z + (0.5 - n) * 0.9) * 0.46, s) * rand;
    });
    // a few fingers wide, greasy, soft; densest in its middle
    feld('griff', [104, 92, 74], (x, y, w, h) => {
      const u = (x - w / 2) / (w / 2),
        v = (y - h / 2) / (h / 2),
        r = Math.hypot(u, v),
        n = rausch(x / 5, y / 5, 121) * 0.6 + rausch(x / 2, y / 2, 122) * 0.4;
      return glatt(1, 0.1, r + (0.5 - n) * 0.5) * 0.34 * (0.55 + 0.8 * n);
    });
    // soot: densest low in the middle, drawn out upwards
    feld('russ', [44, 40, 36], (x, y, w, h) => {
      const u = Math.abs(x - w / 2) / (w / 2),
        z = (h - y) / h,
        n = rausch(x / 7, y / 9, 131);
      return glatt(1, 0.05, u * (0.9 + 0.5 * z) + (0.5 - n) * 0.3) * glatt(1, 0.1, z) * glatt(0, 0.12, z) * 0.42;
    });
    return D;
  }
  let spurM = null;
  function spuren() {
    if (spurM) return spurM;
    const t = new THREE.DataTexture(LADEVORRAT.hole('haus1 spuren', malen), SN, SN, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = ANISO;
    t.needsUpdate = true;
    spurM = plain({ map: t, transparent: true, depthWrite: false, roughness: 0.95 });
    spurM.polygonOffset = true;
    spurM.polygonOffsetFactor = -1.5;
    spurM.polygonOffsetUnits = -1.5;
    spurM.name = 'haus1-spur';
    return spurM;
  }
  const DREH = { '+x': Math.PI / 2, '-x': -Math.PI / 2, '-y': 0, '+y': Math.PI };
  // one trace: field k, w × h, its middle at (x, y, z) on a surface facing `an` ('+x', '-x', '+y', '-y', or 'auf': lying); o: { dreh (radians in its
  // own plane), kipp: a lying one on a slope (as slopeSlab turns), v0, v1, u0, u1 (a part of the field), ab: how far before the surface }
  function spur(g, k, an, x, y, z, w, h, o = {}) {
    const geo = new THREE.PlaneGeometry(w, h),
      uv = geo.attributes.uv,
      [X, Y, W, H] = SR[k],
      u0 = o.u0 ?? 0,
      u1 = o.u1 ?? 1,
      v0 = o.v0 ?? 0,
      v1 = o.v1 ?? 1,
      e = 0.5,
      ab = o.ab ?? 0.003;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (X + e + (u0 + uv.getX(i) * (u1 - u0)) * (W - 2 * e)) / SN,
        1 - (Y + e + (1 - v0 - uv.getY(i) * (v1 - v0)) * (H - 2 * e)) / SN
      );
    if (o.dreh) geo.rotateZ(o.dreh);
    const me = new THREE.Mesh(geo, klasse(spuren(), 1));
    if (an === 'auf') {
      me.rotation.x = -Math.PI / 2 + (o.kipp || 0);
      me.position.copy(V(x, y, z + ab));
    } else {
      const d = an[0] === '-' ? -ab : ab;
      me.rotation.y = DREH[an];
      me.position.copy(V(x + (an[1] === 'x' ? d : 0), y + (an[1] === 'y' ? d : 0), z));
    }
    me.castShadow = false;
    me.receiveShadow = true;
    me.renderOrder = 1;
    g.add(me);
    return tagPh(me);
  }
  // v25-drinnen: several traces as one mesh – on a door's leaf, which moves: [[field, an, x, y, z, w, h, o], …]
  function spurenAuf(g, L) {
    const G = new THREE.Group();
    for (const q of L) spur(G, ...q);
    g.add(G);
    mergeGroup(G, { cast: false });
    G.traverse(o => o.isMesh && tagPh(o));
    return G;
  }
  // … what a door gets on its inner side (site_base.js ldoor: its leaf runs along x from the hinge, `innen` is the side it shows the room, d its thickness)
  function tuerSpuren(leaf, w, d, { innen = '+y', griff = [0.09, 1.0], a0 = 0.006, a1 = w - 0.006 } = {}) {
    const s = innen === '+y' ? 1 : -1,
      m = (a0 + a1) / 2,
      b = a1 - a0;
    return spurenAuf(leaf, [
      ['kante', innen, m, s * d, 0.076, b, 0.14, { ab: 0.0016, u1: Math.min(1, b / 1.26) }],
      ['griff', innen, w - griff[0], s * d, griff[1], 0.27, 0.15, { ab: 0.0016, dreh: 1.35 }],
      ['griff', innen, w - 0.03, s * d, griff[1] + 0.34, 0.2, 0.07, { ab: 0.0018, dreh: 1.57 }],
    ]);
  }
  // … along a wall W of garden/huelle.js from a0 to a1, z0 to z1: the field runs on every `je` metres; cut out where openings are
  // (H.flaeche), k: a field that runs on at its ends ('fuss') or one set side by side, st: how strong is up to the field
  function band(H, W, k, a0, a1, z0, z1, je, ab = 0.003) {
    const an = (W.k > 0 ? '+' : '-') + (W.run === 'x' ? 'y' : 'x');
    H.flaeche(W, a0, a1, z0, z1, (G, p0, p1, q0, q1) => {
      for (let i = Math.floor((p0 - a0) / je + 1e-6); a0 + i * je < p1 - 1e-4; i++) {
        const b0 = Math.max(p0, a0 + i * je),
          b1 = Math.min(p1, a0 + (i + 1) * je),
          t0 = (b0 - a0) / je - i,
          t1 = (b1 - a0) / je - i;
        if (b1 - b0 < 1e-3) continue;
        const m = (b0 + b1) / 2,
          sp = i % 2 && k !== 'fuss' ? [1 - t0, 1 - t1] : [t0, t1], // every second one the other way round: no pattern
          [u0, u1] = an === '+x' || an === '-y' ? sp : [sp[1], sp[0]];
        spur(G, k, an, W.run === 'x' ? m : W.aus, W.run === 'x' ? W.aus : m, (q0 + q1) / 2, b1 - b0, q1 - q0, {
          u0,
          u1,
          v0: (q0 - z0) / (z1 - z0),
          v1: (q1 - z0) / (z1 - z0),
          ab,
        });
      }
    });
  }

  // ---------------- small things as one mesh per material, drawn from near only ----------------
  // the same material for what is drawn from near only: a twin (same shader program) for cups and keys (drawn up to 20 m) and one for tubs
  // and stools (up to 60 m) – so render/zmerge.js puts all of a building's small things into one mesh per material and reach, together with
  // the parts of the hull they hang on. What has a photo or changes with the interior style keeps its material: it goes into the mesh the
  // building has for it anyway.
  const REICH = [0.085, 0.25],
    ZW = [new Map(), new Map()],
    eigenes = m => m.name === 'garten-palette' || m.name.startsWith('haus1-') || m === KM.glassJar;
  function klasse(m, k) {
    if (!eigenes(m) || m.userData.fernR) return m;
    // (the pictures and the glass have few triangles: one mesh each, whatever hangs on them)
    if (m.name !== 'garten-palette') k = 1;
    if (!ZW[k].has(m)) {
      const c = twin(m);
      c.name = m.name;
      c.userData.fernR = REICH[k];
      c.polygonOffset = m.polygonOffset;
      c.polygonOffsetFactor = m.polygonOffsetFactor;
      c.polygonOffsetUnits = m.polygonOffsetUnits;
      ZW[k].set(m, c);
    }
    return ZW[k].get(m);
  }
  function nah(g, r, fn, o = {}) {
    const G = new THREE.Group();
    G.name = 'haus1';
    fn(G);
    paletteize(G, o.eigen || []);
    G.traverse(me => {
      if (!me.isMesh) return;
      if (!me.userData.keep && !Array.isArray(me.material)) me.material = klasse(me.material, r > 0.13 ? 1 : 0);
      if (o.cast !== undefined) me.castShadow = o.cast;
      tagPh(me);
    });
    g.add(G);
    return G;
  }
  // … and for what moves on its own (a broom that falls, a wind chime): one mesh per material in its own group
  function stueck(g, r, fn, o = {}) {
    const G = new THREE.Group();
    fn(G);
    paletteize(G, o.eigen || []);
    for (const me of mergeGroup(G, o.cast === undefined ? {} : { cast: o.cast })) {
      me.userData.fernR = r;
      tagPh(me);
    }
    g.add(G);
    return G;
  }
  // a frame of its own for a thing: its foot at (x, y, z), turned by grad (counter-clockwise from above)
  function hier(g, x, y, z, grad, fn) {
    const G = new THREE.Group();
    G.position.copy(V(x, y, z));
    G.rotation.y = (grad * Math.PI) / 180;
    g.add(G);
    fn(G);
    return G;
  }
  const lathe = (P, n = 16) =>
    new THREE.LatheGeometry(
      P.map(([r, h]) => new THREE.Vector2(r, h)),
      n
    );
  // a wire, a rope, a handle through points
  const draht = (g, P, r, m, n = 0, seg = 5, o = {}) =>
    put(
      g,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(P.map(p => V(...p))),
        n || Math.max(4, P.length * 4),
        r,
        r < 0.0028 ? Math.min(seg, 3) : seg,
        false
      ),
      m,
      0,
      0,
      0,
      Object.assign({ cast: false }, o)
    );
  const zyl = (g, x, y, z0, z1, r, m, n = 12, r1 = r, o = {}) =>
    put(g, new THREE.CylinderGeometry(r1, r, z1 - z0, n), m, x, y, (z0 + z1) / 2, Object.assign({ cast: false }, o));
  const kugel = (g, x, y, z, r, m, s = [1, 1, 1], n = 10, o = {}) =>
    put(
      g,
      new THREE.SphereGeometry(r, n, Math.max(5, Math.round(n * 0.7))),
      m,
      x,
      y,
      z,
      Object.assign({ s, cast: false }, o)
    );
  // a stick from p to q
  const stab = (g, p, q, r, m, n = 7, r1 = r, o = {}) => {
    const a = V(...p),
      b = V(...q),
      // (a thread, a stalk, a needle: nobody sees its ends)
      geo = new THREE.CylinderGeometry(
        r1,
        r,
        a.distanceTo(b),
        r < 0.0035 ? Math.min(n, 4) : n,
        1,
        Math.max(r, r1) < 0.0045
      ),
      me = new THREE.Mesh(geo, m);
    me.position.copy(a).add(b).multiplyScalar(0.5);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    me.castShadow = o.cast ?? true;
    me.receiveShadow = true;
    g.add(me);
    return me;
  };
  const merke = (haus, key, name) => void LISTE.push({ haus, key, name });
  return {
    LISTE,
    F,
    bild,
    BR,
    aufFeld,
    tafel,
    malen,
    SR,
    SN,
    spuren,
    spur,
    band,
    nah,
    stueck,
    hier,
    lathe,
    draht,
    zyl,
    kugel,
    stab,
    merke,
    rausch,
    spurenAuf,
    tuerSpuren,
    // what the things below use of the kit
    _: { gB, MAT, MATS, KM, leaf, put, GACTS },
  };
})();
window.HAUS1 = HAUS1;
