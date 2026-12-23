// ===================== natur-spass 1c: the materials the funny things bring along (GBSPSTOFF) =====================
// Keys 'fun_…' of gbau/gb_spass*.js, made when first needed. No new shader program: the photo of larch in other tints with the garden's own
// weathering (as MAT.kvh), plain colours with a small picture (as the gravel, gb_3d.js korn). The pictures are drawn once in the browser, always
// the same: a pumpkin's skin, a sawn end with its rings, straw, a sail with its seams.
import * as THREE from 'three';
import { ANISO, grime, pbrMat, plain } from '../core/assets.js';
export const GBSPSTOFF = (() => {
  const B = new Map();
  function bild(name, w, h, mal, wieder = true) {
    if (B.has(name)) return B.get(name);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    let s = 4711 + name.length * 977 + name.charCodeAt(0) * 31;
    const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    mal(c.getContext('2d'), w, h, rnd);
    const t = new THREE.CanvasTexture(c);
    if (wieder) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    t.name = 'spass ' + name;
    B.set(name, t);
    return t;
  }
  const rgb = (r, g, b, a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
  // ---- the sawn end of a larch trunk: rings, the reddish heart, a crack or two from drying ----
  const hirn = () =>
    bild(
      'hirn',
      128,
      128,
      (q, w, h, rnd) => {
        const m = w / 2;
        q.fillStyle = '#b98f5c';
        q.fillRect(0, 0, w, h);
        for (let r = m * 1.05; r > 1; r -= 2.1 + rnd() * 1.6) {
          const kern = r < m * 0.62,
            f = 0.94 + rnd() * 0.12;
          q.fillStyle = kern ? rgb(186 * f, 128 * f, 80 * f) : rgb(214 * f, 178 * f, 124 * f);
          q.beginPath();
          q.ellipse(m + 2, m - 1, r, r * (0.97 + rnd() * 0.03), 0.4, 0, 6.2832);
          q.fill();
          q.strokeStyle = kern ? rgb(120, 74, 42, 0.55) : rgb(150, 108, 64, 0.5);
          q.lineWidth = 0.7 + rnd() * 0.5;
          q.stroke();
        }
        q.strokeStyle = rgb(62, 40, 24, 0.8);
        for (const a of [0.7, 2.5, 4.4]) {
          q.lineWidth = 1.5;
          q.beginPath();
          q.moveTo(m + 2, m - 1);
          let x = m + 2,
            y = m - 1;
          for (let i = 0; i < 6; i++) {
            x += Math.cos(a + (rnd() - 0.5) * 0.5) * m * (0.11 + 0.05 * rnd());
            y += Math.sin(a + (rnd() - 0.5) * 0.5) * m * (0.11 + 0.05 * rnd());
            q.lineTo(x, y);
          }
          q.stroke();
        }
        // where the saw went through: faint lines across
        q.globalAlpha = 0.1;
        q.fillStyle = '#4a3018';
        for (let y = 0; y < h; y += 3) q.fillRect(0, y + rnd() * 2, w, 1);
        q.globalAlpha = 1;
      },
      false
    );
  // ---- a turned ball of beech: once round it; two rings burnt in on the lathe, so that one sees it roll ----
  const buche = () =>
    bild('buche', 128, 64, (q, w, h, rnd) => {
      q.fillStyle = '#d9ab74';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const f = 0.82 + rnd() * 0.3;
        q.fillStyle = rgb(205 * f, 152 * f, 98 * f, 0.4);
        q.fillRect(rnd() * w, rnd() * h, 0.8, 2 + rnd() * 5);
      }
      for (const [y, b] of [
        [h * 0.41, 2.4],
        [h * 0.59, 2.4],
      ]) {
        q.fillStyle = '#5a321a';
        q.fillRect(0, y - b / 2, w, b);
      }
      q.fillStyle = rgb(122, 46, 30, 0.85);
      q.fillRect(0, h * 0.44, w, h * 0.12);
    });
  // ---- a pumpkin: once round it, from the blossom end (bottom) to the stalk; ribs lighter, valleys deeper, freckles, a pale lying side ----
  const kuerbis = () =>
    bild('kuerbis', 384, 128, (q, w, h, rnd) => {
      for (let x = 0; x < w; x++) {
        const a = (x / w) * 2 * Math.PI,
          tal = Math.pow(Math.abs(Math.cos(a * 6)), 0.5),
          k = 0.8 + 0.2 * tal,
          g = q.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, rgb(150 * k, 96 * k, 30 * k));
        g.addColorStop(0.1, rgb(206 * k, 112 * k, 26 * k));
        g.addColorStop(0.45, rgb(228 * k, 118 * k, 24 * k));
        g.addColorStop(0.85, rgb(222 * k, 122 * k, 34 * k));
        g.addColorStop(1, rgb(196 * k, 120 * k, 46 * k));
        q.fillStyle = g;
        q.fillRect(x, 0, 1, h);
      }
      // thin streaks along the ribs, freckles
      for (let i = 0; i < 520; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          l = 5 + rnd() * 26,
          hell = rnd() < 0.55;
        q.fillStyle = hell ? rgb(248, 176, 88, 0.14) : rgb(150, 62, 8, 0.13);
        q.fillRect(x, y, 0.8 + rnd(), l);
      }
      for (let i = 0; i < 420; i++) {
        q.fillStyle = rnd() < 0.75 ? rgb(252, 204, 130, 0.34) : rgb(120, 66, 24, 0.3);
        q.beginPath();
        q.arc(rnd() * w, rnd() * h, 0.4 + rnd() * 0.9, 0, 6.2832);
        q.fill();
      }
      // where it lay on the ground, a scratch that healed
      const p = q.createRadialGradient(80, h * 0.84, 2, 80, h * 0.84, 34);
      p.addColorStop(0, rgb(226, 178, 104, 0.7));
      p.addColorStop(1, rgb(226, 178, 104, 0));
      q.fillStyle = p;
      q.fillRect(0, h * 0.5, 200, h * 0.5);
      q.strokeStyle = rgb(186, 150, 104, 0.7);
      q.lineWidth = 1.2;
      q.beginPath();
      q.moveTo(230, 48);
      q.quadraticCurveTo(243, 58, 262, 55);
      q.stroke();
    });
  // ---- its flesh: stringy, pale towards the seeds ----
  const fleisch = () =>
    bild('fleisch', 64, 64, (q, w, h, rnd) => {
      q.fillStyle = '#f0a63c';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        q.strokeStyle = rnd() < 0.6 ? rgb(255, 208, 122, 0.4) : rgb(206, 116, 28, 0.35);
        q.lineWidth = 0.7;
        q.beginPath();
        const x = rnd() * w,
          y = rnd() * h;
        q.moveTo(x, y);
        q.quadraticCurveTo(x + rnd() * 9 - 4.5, y + 5, x + rnd() * 12 - 6, y + 11);
        q.stroke();
      }
    });
  // ---- straw pressed into a bale: stalks lying mostly one way, dark gaps between the flakes ----
  const stroh = () =>
    bild('stroh', 256, 256, (q, w, h, rnd) => {
      q.fillStyle = '#8d7036';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 3600; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          l = 9 + rnd() * 34,
          a = (rnd() - 0.5) * (rnd() < 0.75 ? 0.5 : 2.4),
          f = 0.72 + rnd() * 0.5;
        q.save();
        q.translate(x, y);
        q.rotate(a);
        q.fillStyle = rgb(66, 50, 20, 0.45);
        q.fillRect(-l / 2, 0.9, l, 1.6);
        q.fillStyle = rgb(222 * f, 186 * f, 104 * f);
        q.fillRect(-l / 2, 0, l, 1 + rnd() * 1.1);
        q.fillStyle = rgb(250, 226, 158, 0.5);
        q.fillRect(-l / 2, 0, l * 0.7, 0.5);
        q.restore();
      }
      // the cut ends that look at one
      for (let i = 0; i < 260; i++) {
        q.fillStyle = rnd() < 0.5 ? rgb(244, 220, 150, 0.9) : rgb(70, 52, 22, 0.7);
        q.beginPath();
        q.arc(rnd() * w, rnd() * h, 0.7 + rnd() * 0.7, 0, 6.2832);
        q.fill();
      }
    });
  // ---- a boule of steel: once round it, the grooves of the turner's tool ----
  const kugel = () =>
    bild('kugel', 128, 64, (q, w, h) => {
      q.fillStyle = '#ffffff';
      q.fillRect(0, 0, w, h);
      const rille = (x, y, b, l) => {
        q.fillStyle = '#5d6165';
        q.fillRect(x, y, b, l);
        q.fillStyle = '#c4c9cd';
        q.fillRect(x + b, y, l > b ? 1 : b, l > b ? l : 1);
      };
      for (const y of [h * 0.3, h * 0.5, h * 0.7]) {
        q.fillStyle = '#5d6165';
        q.fillRect(0, y - 0.8, w, 1.6);
      }
      for (const x of [w * 0.12, w * 0.62]) rille(x, 0, 1.6, h);
    });
  // ---- crushed stone 0–5 mm, rolled and raked: fine, pale, no pebble larger than a pea ----
  const splitt = () =>
    bild('splitt', 256, 256, (q, w, h, rnd) => {
      q.fillStyle = '#a79c88';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          r = 0.5 + rnd() * rnd() * 1.5,
          f = 0.74 + rnd() * 0.44,
          k = rnd();
        q.fillStyle = rgb(70, 62, 50, 0.32);
        q.fillRect(x + 0.5, y + 0.6, r * 1.5, r * 1.3);
        q.fillStyle =
          k < 0.2
            ? rgb(168 * f, 150 * f, 128 * f)
            : k < 0.3
              ? rgb(142 * f, 140 * f, 136 * f)
              : rgb(196 * f, 184 * f, 160 * f);
        q.fillRect(x, y, r * 1.5, r * 1.3);
      }
    });
  // ---- an old sail, once over the whole of it: strips of cloth sewn together, a hem with its eyelets, folds, rust below the eyelets ----
  const segel = () =>
    bild(
      'segel',
      512,
      320,
      (q, w, h, rnd) => {
        q.fillStyle = '#e4dbc4';
        q.fillRect(0, 0, w, h);
        // the weave
        q.globalAlpha = 0.05;
        for (let y = 0; y < h; y += 2) {
          q.fillStyle = y % 4 ? '#8a7a58' : '#ffffff';
          q.fillRect(0, y, w, 1);
        }
        for (let x = 0; x < w; x += 2) {
          q.fillStyle = x % 4 ? '#8a7a58' : '#ffffff';
          q.fillRect(x, 0, 1, h);
        }
        q.globalAlpha = 1;
        // folds from lying in the shed
        for (const [x, y, ww, hh] of [
          [w * 0.33, 0, 0, h],
          [w * 0.67, 0, 0, h],
          [0, h * 0.36, w, 0],
          [0, h * 0.7, w, 0],
        ]) {
          const g = hh ? q.createLinearGradient(x - 7, 0, x + 7, 0) : q.createLinearGradient(0, y - 7, 0, y + 7);
          g.addColorStop(0, rgb(120, 104, 74, 0));
          g.addColorStop(0.46, rgb(120, 104, 74, 0.2));
          g.addColorStop(0.54, rgb(255, 250, 236, 0.35));
          g.addColorStop(1, rgb(255, 250, 236, 0));
          q.fillStyle = g;
          q.fillRect(hh ? x - 7 : 0, hh ? 0 : y - 7, hh ? 14 : ww, hh || 14);
        }
        // strips, a double seam each
        for (let i = 1; i < 5; i++) {
          const x = (w * i) / 5 + (rnd() - 0.5) * 3;
          q.strokeStyle = rgb(126, 108, 76, 0.55);
          q.lineWidth = 1;
          for (const d of [-2, 2]) {
            q.setLineDash([3, 2]);
            q.beginPath();
            q.moveTo(x + d, 0);
            q.lineTo(x + d, h);
            q.stroke();
          }
          q.setLineDash([]);
        }
        // the hem
        q.strokeStyle = rgb(110, 92, 62, 0.6);
        q.lineWidth = 1.2;
        q.strokeRect(9, 9, w - 18, h - 18);
        q.fillStyle = rgb(150, 132, 98, 0.18);
        q.fillRect(0, 0, w, 9);
        q.fillRect(0, h - 9, w, 9);
        q.fillRect(0, 0, 9, h);
        q.fillRect(w - 9, 0, 9, h);
        // eyelets and what the rain drew below them; stains
        const oese = (x, y) => {
          const g = q.createLinearGradient(0, y, 0, y + 46);
          g.addColorStop(0, rgb(140, 78, 34, 0.42));
          g.addColorStop(1, rgb(140, 78, 34, 0));
          q.fillStyle = g;
          q.fillRect(x - 2.4, y, 4.8, 46);
          q.fillStyle = '#6e6a5e';
          q.beginPath();
          q.arc(x, y, 4.4, 0, 6.2832);
          q.fill();
          q.fillStyle = '#23211c';
          q.beginPath();
          q.arc(x, y, 2, 0, 6.2832);
          q.fill();
        };
        for (let i = 0; i <= 6; i++) oese(7 + ((w - 14) * i) / 6, 6);
        for (const x of [6, w - 6]) for (const y of [h * 0.5, h - 9]) oese(x, y);
        for (let i = 0; i < 16; i++) {
          const x = rnd() * w,
            y = h * (0.55 + 0.45 * rnd()),
            r = 8 + rnd() * 34,
            g = q.createRadialGradient(x, y, 1, x, y, r);
          g.addColorStop(0, rgb(134, 116, 78, 0.12));
          g.addColorStop(1, rgb(134, 116, 78, 0));
          q.fillStyle = g;
          q.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      },
      false
    );
  const FIX = {
    // peeled larch: lighter than sawn timber, weathered like it
    fun_stamm: () =>
      grime(pbrMat('larch', { fallback: 0xc9a673, color: 0xe6cfa6, nrm: 0.75, rough: 0.92, env: 0.6 }), 0.4, 0.5, 0.09),
    // ash: pale, tight – the arm of the trebuchet, seats, handles
    fun_esche: () =>
      grime(pbrMat('larch', { fallback: 0xd9c193, color: 0xfff0d2, nrm: 0.35, rough: 0.7, env: 0.7 }), 0.2, 0.4, 0.05),
    // larch that is always wet: dark, a little shine – the water wheel
    fun_nass: () =>
      grime(pbrMat('larch', { fallback: 0x7a5a3c, color: 0xa07a56, nrm: 0.7, rough: 0.42, env: 0.9 }), 0.2, 0.6, 0.1),
    // water in the air
    fun_strahl: () =>
      plain({
        color: 0xe3f0f3,
        roughness: 0.08,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    // the bars that sing: robinia, oiled
    fun_klang: () =>
      grime(pbrMat('larch', { fallback: 0xb48a4c, color: 0xdcc082, nrm: 0.4, rough: 0.5, env: 0.85 }), 0.12, 0.3, 0.04),
    fun_buche: () => plain({ color: 0xffffff, map: buche(), roughness: 0.4 }),
    fun_hirn: () => plain({ color: 0xffffff, map: hirn(), roughness: 0.95 }),
    fun_kuerbis: () => plain({ color: 0xffffff, map: kuerbis(), roughness: 0.42 }),
    fun_fleisch: () => plain({ color: 0xffffff, map: fleisch(), roughness: 0.5 }),
    fun_kern: () => plain({ color: 0xefe3bf, roughness: 0.55 }),
    fun_kuerbisstiel: () => plain({ color: 0x77763c, roughness: 0.95 }),
    fun_stroh: () => plain({ color: 0xffffff, map: stroh(), roughness: 1 }),
    fun_segel: () => plain({ color: 0xffffff, map: segel(), roughness: 0.95 }),
    fun_schnur: () => plain({ color: 0xb08a4e, roughness: 1 }),
    // fruit crates: thin boards that have stood outside for years
    fun_kiste: () =>
      grime(pbrMat('larch', { fallback: 0xb9a688, color: 0xd9cbb0, nrm: 0.8, rough: 0.96, env: 0.45 }), 0.5, 0.5, 0.12),
    // hammered enamel on a housing of sheet metal
    fun_lack: () => plain({ color: 0x66736a, roughness: 0.42, metalness: 0.25 }),
    // the boules: turned steel, three bright ones, three burnished ones
    fun_kugel: () => plain({ color: 0xd9dde0, map: kugel(), metalness: 1, roughness: 0.24 }),
    fun_kugel2: () => plain({ color: 0x7b7f86, map: kugel(), metalness: 1, roughness: 0.3 }),
    fun_splitt: () => {
      const t = splitt();
      t.repeat.set(2.2, 2.2);
      return plain({ color: 0xffffff, map: t, roughness: 1 });
    },
    fun_kupfer: () => plain({ color: 0xc07a4c, metalness: 0.85, roughness: 0.38 }),
    fun_messing: () => plain({ color: 0xc9a157, metalness: 0.9, roughness: 0.34 }),
  };
  function mat(key) {
    const f = FIX[key];
    if (!f) return null;
    const m = f();
    m.name = key;
    return m;
  }
  return { mat, bild, FIX };
})();
if (typeof window !== 'undefined') window.GBSPSTOFF = GBSPSTOFF;
