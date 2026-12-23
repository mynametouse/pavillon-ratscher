// ===================== natur-innen: cloths, pictures and dyed materials of the things for inside (INNENBILD, INNENMAT) =====================
// gg/gg_dinge.js asks here for the kinds of stuff gg/gg_dinge_innen.js names: `mat: 'i-…'` a twin of one of the page's photo materials in another colour (the
// same shader program), `bild: '…'` a picture painted in the browser when a thing first needs it (own drawings – landscapes, a quilt, a kilim, a clock
// face; 128 … 512 px, no file). Everything is made once and shared.
import * as THREE from 'three';
import { ANISO, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { twin } from '../garden/garten_kit.js';

export const INNENMAT = (() => {
  const C = new Map(),
    // a dyed twin; colours above 1 lighten a dark photograph
    t = (m, r, g, b, rauh) => () => {
      const c = twin(m, rauh === undefined ? {} : { roughness: rauh });
      c.color.setRGB(r, g, b);
      return c;
    };
  const M = {
    'i-weiss': t(MAT.linen, 1.42, 1.5, 1.6),
    'i-senf': t(MAT.linen, 0.72, 0.4, 0.075),
    'i-rost': t(MAT.linen, 0.5, 0.135, 0.06),
    'i-salbei': t(MAT.linen, 0.31, 0.37, 0.25),
    'i-blau': t(MAT.linen, 0.125, 0.2, 0.29),
    'i-wolle': t(MAT.woolLight, 1.0, 0.95, 0.84),
    'i-braun': t(MAT.woolLight, 0.36, 0.19, 0.09),
    'i-buche': t(MAT.kvh, 0.92, 0.7, 0.5),
    'i-mahagoni': t(MAT.oak, 0.5, 0.2, 0.12),
    'i-schwarzholz': t(MAT.oak, 0.11, 0.09, 0.075),
    'i-weissholz': t(MAT.kvh, 1.25, 1.42, 1.65),
    'i-holzsalbei': t(MAT.kvh, 0.37, 0.6, 0.72),
    'i-fichtedecke': t(MAT.kvh, 1.0, 0.82, 0.55),
    'i-spiegel': () => plain({ map: INNENBILD.spiegel(), roughness: 0.16 }),
    // clear glass in a room: hardly any sky in it
    'i-glas': () => {
      const m = plain({ color: 0xe6eeea, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.27 });
      m.envMapIntensity = 0.35;
      m.depthWrite = false;
      return m;
    },
    'i-bernstein': () => {
      const m = plain({
        color: 0xc9822e,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      m.depthWrite = false;
      return m;
    },
  };
  const out = {};
  for (const k of Object.keys(M))
    out[k] = () => {
      if (!C.has(k)) C.set(k, M[k]());
      return C.get(k);
    };
  return out;
})();

export const INNENBILD = (() => {
  // random numbers of a picture's own (always the same picture)
  const zufall = seed => {
    let s = seed % 2147483647 || 1;
    const f = () => (s = (s * 16807) % 2147483647) / 2147483647;
    f.r = (a, b) => a + (b - a) * f();
    return f;
  };
  const rgb = (c, k = 1, a = 1) => `rgba(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')},${a})`;
  const leinwand =
    (w, h, rep, zeichne, o = {}) =>
    () => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      zeichne(c.getContext('2d', { willReadFrequently: true }), w, h, zufall(o.k || w * 3 + h));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = o.fest ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      t.repeat.set(rep[0], rep[1]);
      t.anisotropy = ANISO;
      return t;
    };
  // woven threads over what is painted already: fine light and dark lines both ways, a slub here and there
  const faden = (q, w, h, R, st = 0.07, s = 2) => {
    for (let x = 0; x < w; x += s) {
      q.fillStyle = `rgba(${R() > 0.5 ? '255,250,240' : '20,14,8'},${R.r(0, st)})`;
      q.fillRect(x, 0, 1, h);
    }
    for (let y = 0; y < h; y += s) {
      q.fillStyle = `rgba(${R() > 0.5 ? '255,250,240' : '20,14,8'},${R.r(0, st)})`;
      q.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < (w * h) / 26; i++) {
      q.fillStyle = `rgba(${R() > 0.5 ? '255,250,240' : '20,14,8'},${R.r(0, st * 0.9)})`;
      if (R() > 0.5) q.fillRect(R() * w, R() * h, R.r(1, 5), 1);
      else q.fillRect(R() * w, R() * h, 1, R.r(1, 5));
    }
  };
  // soft fleecy noise
  const flausch = (q, w, h, R, n, a) => {
    for (let i = 0; i < n; i++) {
      q.strokeStyle = `rgba(${R() > 0.5 ? '255,250,240' : '30,20,12'},${R.r(0.02, a)})`;
      q.lineWidth = 1;
      const x = R() * w,
        y = R() * h,
        d = R.r(2, 7),
        b = R() * 6.28;
      q.beginPath();
      q.moveTo(x, y);
      q.quadraticCurveTo(x + Math.cos(b) * d, y + Math.sin(b) * d, x + Math.cos(b + 1) * d, y + Math.sin(b + 1) * d);
      q.stroke();
    }
  };
  // a plaid: stripes both ways, laid over each other half transparent; [colour, width, alpha] in shares of the picture
  const karo = (q, w, h, grund, S) => {
    q.fillStyle = rgb(grund);
    q.fillRect(0, 0, w, h);
    for (const [c, a, b, al] of S) {
      q.fillStyle = rgb(c, 1, al);
      q.fillRect(a * w, 0, b * w, h);
      q.fillRect(0, a * h, w, b * h);
    }
  };
  // ---------------------------------------------------------------- landscapes in oil ----------------------------------------------------------------
  // painted from far to near: sky, clouds, ridges fading into haze, trees, water or meadow – then a few thousand short strokes that take the
  // colour under them, a little lighter or darker, along the form
  const oel = (q, w, h, R, n, richtung) => {
    const D = q.getImageData(0, 0, w, h).data;
    q.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = R() * w,
        y = R() * h,
        p = (Math.floor(y) * w + Math.floor(x)) * 4,
        k = R.r(0.86, 1.15),
        l = R.r(3, 11),
        a = richtung(x / w, y / h) + R.r(-0.35, 0.35);
      q.strokeStyle = rgb([D[p], D[p + 1], D[p + 2]], k, 0.62);
      q.lineWidth = R.r(1, 3.4);
      q.beginPath();
      q.moveTo(x - Math.cos(a) * l * 0.5, y - Math.sin(a) * l * 0.5);
      q.lineTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5);
      q.stroke();
    }
  };
  const verlauf = (q, x0, y0, x1, y1, st) => {
    const g = q.createLinearGradient(x0, y0, x1, y1);
    st.forEach(([t, c]) => g.addColorStop(t, c));
    return g;
  };
  const grat = (q, w, h, y0, amp, f, ph, c) => {
    q.fillStyle = c;
    q.beginPath();
    q.moveTo(0, h);
    for (let x = 0; x <= w; x += 3)
      q.lineTo(
        x,
        y0 + amp * (Math.sin(x * f + ph) + 0.45 * Math.sin(x * f * 2.3 + ph * 2) + 0.16 * Math.sin(x * f * 6.1 + ph))
      );
    q.lineTo(w, h);
    q.fill();
  };
  const fichte = (q, R, x, y, s, c) => {
    for (let i = 0; i < 9; i++) {
      const t = i / 9,
        b = s * 0.3 * (0.12 + t) * R.r(0.85, 1.15);
      q.fillStyle = rgb(c, R.r(0.82, 1.18));
      q.beginPath();
      q.moveTo(x, y - s * (1 - t));
      q.quadraticCurveTo(x - b * 0.4, y - s * (0.94 - t), x - b, y - s * (0.82 - t) + R.r(0, 2));
      q.lineTo(x + b * R.r(0.9, 1.1), y - s * (0.82 - t) + R.r(0, 2));
      q.quadraticCurveTo(x + b * 0.4, y - s * (0.94 - t), x, y - s * (1 - t));
      q.fill();
    }
  };
  const wolken = (q, R, w, y0, y1, n, c) => {
    for (let i = 0; i < n; i++) {
      const x = R() * w,
        y = R.r(y0, y1),
        s = R.r(16, 52);
      for (let j = 0; j < 9; j++) {
        const a = x + R.r(-s, s),
          b = y + R.r(-s * 0.16, s * 0.12),
          r = R.r(s * 0.14, s * 0.36),
          g = q.createRadialGradient(a, b, 0, a, b, r);
        g.addColorStop(0, rgb(c, 1, 0.4));
        g.addColorStop(1, rgb(c, 1, 0));
        q.fillStyle = g;
        q.fillRect(a - r, b - r, 2 * r, 2 * r);
      }
    }
  };
  const B = {
    // cotton bedding: white with a fine woven stripe
    bettzeug: leinwand(256, 256, [1 / 0.32, 1 / 0.32], (q, w, h, R) => {
      q.fillStyle = '#efebe2';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        q.fillStyle = 'rgba(122,142,152,0.5)';
        q.fillRect(i * 32 + 6, 0, 3, h);
        q.fillStyle = 'rgba(122,142,152,0.28)';
        q.fillRect(i * 32 + 12, 0, 1.6, h);
      }
      faden(q, w, h, R, 0.055);
    }),
    bettzeugblau: leinwand(256, 256, [1 / 0.3, 1 / 0.3], (q, w, h, R) => {
      q.fillStyle = '#a7b6c4';
      q.fillRect(0, 0, w, h);
      // little sprigs, scattered evenly
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          const x = ((i + (j % 2) * 0.5) * w) / 6 + 12,
            y = (j * h) / 6 + 18;
          q.strokeStyle = 'rgba(244,241,233,0.95)';
          q.lineWidth = 1.6;
          q.beginPath();
          q.moveTo(x, y + 8);
          q.lineTo(x + 1, y - 7);
          q.stroke();
          q.fillStyle = 'rgba(244,241,233,0.95)';
          for (const [a, b] of [
            [-4, 2],
            [5, 0],
            [-4, -4],
            [4, -6],
            [1, -10],
          ]) {
            q.beginPath();
            q.ellipse(x + a, y + b, 3.1, 1.7, a < 0 ? 0.6 : -0.6, 0, 7);
            q.fill();
          }
        }
      faden(q, w, h, R, 0.05);
    }),
    // a quilt of old cloths: six kinds of patches in a nine-patch, stitched
    quilt: leinwand(
      512,
      512,
      [1 / 0.96, 1 / 0.96],
      (q, w, h, R) => {
        const F = [
            [178, 92, 66],
            [222, 208, 180],
            [94, 122, 138],
            [205, 160, 84],
            [128, 142, 112],
            [238, 231, 214],
            [150, 74, 78],
            [70, 88, 104],
          ],
          n = 8,
          s = w / n;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            const x = i * s,
              y = j * s,
              f = F[Math.floor(R() * F.length)],
              g = (i + j) % 2 ? f : F[(i * 3 + j * 5) % 2 ? 5 : 1];
            q.fillStyle = rgb(g, R.r(0.92, 1.05));
            q.fillRect(x, y, s, s);
            const art = Math.floor(R() * 5);
            q.save();
            q.beginPath();
            q.rect(x, y, s, s);
            q.clip();
            if (art === 0)
              for (let a = 0; a < 5; a++)
                for (let b = 0; b < 5; b++) {
                  q.fillStyle = 'rgba(250,246,236,0.85)';
                  q.beginPath();
                  q.arc(x + a * 14 + (b % 2) * 7 + 4, y + b * 14 + 5, 2.2, 0, 7);
                  q.fill();
                }
            else if (art === 1)
              for (let a = 0; a < 8; a++) {
                q.fillStyle = 'rgba(250,246,236,0.5)';
                q.fillRect(x + a * 8, y, 3, s);
              }
            else if (art === 2)
              for (let a = 0; a < 6; a++) {
                q.fillStyle = 'rgba(60,48,40,0.22)';
                q.fillRect(x + a * 11, y, 5, s);
                q.fillRect(x, y + a * 11, s, 5);
              }
            else if (art === 3 && (i + j) % 2) {
              // a triangle patch
              q.fillStyle = rgb(F[(i + 2 * j) % F.length]);
              q.beginPath();
              q.moveTo(x, y);
              q.lineTo(x + s, y);
              q.lineTo(x, y + s);
              q.fill();
            }
            q.restore();
            // the seam: a shadow line, and quilting stitches beside it
            q.strokeStyle = 'rgba(40,28,20,0.38)';
            q.lineWidth = 1.6;
            q.strokeRect(x, y, s, s);
            q.strokeStyle = 'rgba(255,252,244,0.75)';
            q.lineWidth = 1.1;
            q.setLineDash([4, 3]);
            q.strokeRect(x + 5, y + 5, s - 10, s - 10);
            q.setLineDash([]);
          }
        faden(q, w, h, R, 0.05);
      },
      { k: 91 }
    ),
    wollplaid: leinwand(256, 256, [1 / 0.42, 1 / 0.42], (q, w, h, R) => {
      karo(
        q,
        w,
        h,
        [84, 104, 96],
        [
          [[214, 203, 176], 0.05, 0.16, 0.42],
          [[42, 56, 56], 0.3, 0.12, 0.45],
          [[186, 128, 62], 0.5, 0.025, 0.8],
          [[42, 56, 56], 0.6, 0.12, 0.45],
          [[214, 203, 176], 0.8, 0.03, 0.55],
          [[150, 66, 46], 0.9, 0.02, 0.8],
        ]
      );
      faden(q, w, h, R, 0.1);
      flausch(q, w, h, R, 2600, 0.13);
    }),
    karotuch: leinwand(128, 128, [1 / 0.1, 1 / 0.1], (q, w, h, R) => {
      karo(
        q,
        w,
        h,
        [240, 236, 226],
        [
          [[86, 118, 142], 0, 0.25, 0.55],
          [[86, 118, 142], 0.5, 0.25, 0.55],
        ]
      );
      faden(q, w, h, R, 0.08);
    }),
    frotteeweich: leinwand(128, 128, [1 / 0.12, 1 / 0.12], (q, w, h, R) => {
      q.fillStyle = '#e9e4d9';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const x = R() * w,
          y = R() * h;
        q.fillStyle = `rgba(96,84,66,${R.r(0.03, 0.12)})`;
        q.fillRect(x, y + 1.4, 2, 1.4);
        q.fillStyle = `rgba(255,253,247,${R.r(0.15, 0.5)})`;
        q.fillRect(x, y, 2, 1.6);
      }
    }),
    // a red tabby: short hair along the body, darker bands across it
    katzenfell: leinwand(256, 256, [1, 1], (q, w, h, R) => {
      q.fillStyle = '#c4874f';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const y = (i + 0.5) * (h / 9);
        q.strokeStyle = 'rgba(140,78,38,0.34)';
        q.lineWidth = R.r(6, 11);
        q.beginPath();
        for (let x = -8; x <= w + 8; x += 8)
          q.lineTo(x, y + 5 * Math.sin((x / w) * 12.566 + i) + 2 * Math.sin((x / w) * 25.13));
        q.stroke();
      }
      for (let i = 0; i < 9000; i++) {
        q.strokeStyle = `rgba(${R() > 0.5 ? '246,206,156' : '104,54,24'},${R.r(0.08, 0.32)})`;
        q.lineWidth = 0.9;
        const x = R() * w,
          y = R() * h;
        q.beginPath();
        q.moveTo(x, y);
        q.lineTo(x + R.r(-2, 2), y + R.r(5, 11));
        q.stroke();
      }
    }),
    // a fleece: curls of wool, thousands of small arcs from shade to light
    fell: leinwand(256, 256, [1 / 0.3, 1 / 0.3], (q, w, h, R) => {
      q.fillStyle = '#c9bca2';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        const t = i / 5200,
          x = R() * w,
          y = R() * h,
          r = R.r(2.5, 7),
          a = R() * 6.28,
          k = 0.8 + 0.28 * t + R.r(-0.06, 0.06);
        q.strokeStyle = rgb([238, 228, 206], k, 0.75);
        q.lineWidth = R.r(0.8, 2);
        for (const dx of x < 8 ? [0, w] : [0])
          for (const dy of y < 8 ? [0, h] : [0]) {
            q.beginPath();
            q.arc(x + dx, y + dy, r, a, a + R.r(1.6, 4));
            q.stroke();
          }
      }
    }),
    // knitted wool: rows of V stitches with a cable every few of them
    strick: leinwand(256, 256, [1 / 0.16, 1 / 0.16], (q, w, h, R) => {
      q.fillStyle = '#b9ab92';
      q.fillRect(0, 0, w, h);
      const n = 16,
        s = w / n;
      for (let j = 0; j < 22; j++)
        for (let i = 0; i < n; i++) {
          const x = i * s + s / 2,
            y = (j * h) / 22 + 6,
            k = R.r(0.93, 1.06),
            zopf = i % 8 > 4 ? Math.sin((j / 22) * 6.28 * 2 + i) * 2.4 : 0;
          for (const e of [-1, 1]) {
            q.strokeStyle = rgb([226, 214, 190], k * (e < 0 ? 1 : 0.95));
            q.lineWidth = 5.4;
            q.lineCap = 'round';
            q.beginPath();
            q.moveTo(x + e * 5.4 + zopf, y - 5);
            q.quadraticCurveTo(x + e * 4.4 + zopf, y + 1, x + e * 1 + zopf, y + 6.5);
            q.stroke();
            q.strokeStyle = 'rgba(255,250,238,0.35)';
            q.lineWidth = 1.4;
            q.stroke();
          }
        }
      flausch(q, w, h, R, 1100, 0.14);
    }),
    // a flat woven rug: a border, stepped diamonds, little combs – drawn in woven steps (the picture is the whole rug)
    kelim: leinwand(
      512,
      336,
      [1, 1],
      (q, w, h, R) => {
        const rot = [158, 66, 46],
          nacht = [44, 56, 72],
          sand = [226, 208, 174],
          ocker = [196, 140, 62],
          gruen = [104, 118, 92],
          u = 8;
        const kachel = (a, b, c) => {
          q.fillStyle = rgb(c, R.r(0.9, 1.07));
          q.fillRect(a * u, b * u, u, u);
        };
        const nx = w / u,
          ny = h / u;
        for (let a = 0; a < nx; a++)
          for (let b = 0; b < ny; b++) {
            const rand = Math.min(a, b, nx - 1 - a, ny - 1 - b);
            let c = rot;
            if (rand < 1) c = nacht;
            else if (rand < 5) {
              const t = (a < 5 || a > nx - 6 ? b : a) % 6;
              c = rand === 1 || rand === 4 ? sand : t < 3 - Math.abs(rand - 2) || t === 5 ? nacht : ocker;
            } else {
              // three big diamonds of steps in the field
              const px = (a - 5) / (nx - 10),
                m = Math.floor(px * 3),
                cx = 5 + ((m + 0.5) * (nx - 10)) / 3,
                d = Math.floor(Math.abs(a + 0.5 - cx) * 1.35 + Math.abs(b + 0.5 - ny / 2));
              c =
                d < 2
                  ? rot
                  : d < 4
                    ? sand
                    : d < 6
                      ? nacht
                      : d < 9
                        ? ocker
                        : d < 10
                          ? sand
                          : d < 12
                            ? gruen
                            : (a * 3 + b * 5) % 17 === 0
                              ? sand
                              : rot;
              void m;
            }
            kachel(a, b, c);
          }
        // the shades of each row of yarn, the ribs of the weave
        for (let y = 0; y < h; y += 2) {
          q.fillStyle = `rgba(${R() > 0.5 ? '255,240,215' : '20,8,4'},${R.r(0.02, 0.11)})`;
          q.fillRect(0, y, w, 1.2);
        }
        for (let i = 0; i < 9; i++) {
          q.fillStyle = `rgba(${R() > 0.5 ? '255,236,205' : '40,16,8'},0.07)`;
          q.fillRect(0, R() * h, w, R.r(4, 22));
        }
        faden(q, w, h, R, 0.08);
      },
      { fest: true }
    ),
    // braided strips sewn into a spiral (the picture is the whole rug)
    rundgeflecht: leinwand(
      512,
      512,
      [1, 1],
      (q, w, h, R) => {
        const F = [
          [118, 132, 120],
          [201, 189, 162],
          [87, 104, 116],
          [176, 120, 82],
          [222, 212, 188],
          [98, 110, 98],
        ];
        q.fillStyle = rgb([70, 72, 66]);
        q.fillRect(0, 0, w, h);
        const M = w / 2;
        for (let r = 5, k = 0; r < M; r += 11.6, k++) {
          const n = Math.max(6, Math.round((r * 6.283) / 10.5)),
            a = F[Math.floor(k / 2.6) % F.length],
            b = F[(Math.floor(k / 2.6) + 2) % F.length];
          for (let i = 0; i < n; i++) {
            const w0 = (i / n) * 6.283 + k * 0.4,
              x = M + Math.cos(w0) * r,
              y = M + Math.sin(w0) * r;
            q.save();
            q.translate(x, y);
            q.rotate(w0 + 1.5708 + (i % 2 ? 0.55 : -0.55));
            const c = i % 3 === 0 ? b : a,
              f = R.r(0.88, 1.1);
            q.fillStyle = rgb(c, f * 0.62);
            q.beginPath();
            q.ellipse(0.8, 1.2, 8.2, 4.4, 0, 0, 7);
            q.fill();
            q.fillStyle = rgb(c, f);
            q.beginPath();
            q.ellipse(0, 0, 7.6, 3.8, 0, 0, 7);
            q.fill();
            q.fillStyle = rgb(c, f * 1.14, 0.7);
            q.beginPath();
            q.ellipse(-0.6, -1.2, 5.4, 1.5, 0, 0, 7);
            q.fill();
            q.restore();
          }
        }
      },
      { fest: true }
    ),
    webtuch: leinwand(256, 128, [1 / 0.4, 1 / 0.2], (q, w, h, R) => {
      q.fillStyle = '#ddd0b4';
      q.fillRect(0, 0, w, h);
      for (const [x, b, c] of [
        [20, 22, [90, 112, 116]],
        [52, 6, [176, 96, 62]],
        [110, 34, [201, 152, 72]],
        [156, 5, [90, 112, 116]],
        [200, 14, [176, 96, 62]],
      ]) {
        q.fillStyle = rgb(c, 1, 0.85);
        q.fillRect(x, 0, b, h);
      }
      faden(q, w, h, R, 0.13, 3);
    }),
    vorhangleinen: leinwand(256, 256, [1 / 0.3, 1 / 0.3], (q, w, h, R) => {
      q.fillStyle = '#e8e0cf';
      q.fillRect(0, 0, w, h);
      faden(q, w, h, R, 0.13);
      for (let i = 0; i < 60; i++) {
        q.fillStyle = `rgba(150,128,92,${R.r(0.08, 0.2)})`;
        if (R() > 0.5) q.fillRect(R() * w, R() * h, R.r(14, 60), 1.4);
        else q.fillRect(R() * w, R() * h, 1.4, R.r(14, 60));
      }
    }),
    zelttuch: leinwand(256, 256, [1 / 0.4, 1 / 0.4], (q, w, h, R) => {
      q.fillStyle = '#efe8d8';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = (i + (j % 2) * 0.5) * 64 + 20,
            y = j * 64 + 28;
          q.fillStyle = rgb(
            [
              [186, 108, 74],
              [104, 128, 134],
              [204, 160, 84],
            ][(i + j) % 3],
            1,
            0.82
          );
          q.beginPath();
          q.moveTo(x, y - 9);
          q.lineTo(x + 9, y + 7);
          q.lineTo(x - 9, y + 7);
          q.fill();
        }
      faden(q, w, h, R, 0.09);
    }),
    // ---- pictures ----
    gemaelde1: leinwand(
      512,
      384,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = verlauf(q, 0, 0, 0, h * 0.6, [
          [0, '#8fa9b8'],
          [0.55, '#d9cfae'],
          [1, '#f0d6a2'],
        ]);
        q.fillRect(0, 0, w, h);
        wolken(q, R, w, 30, 130, 12, [246, 228, 196]);
        grat(q, w, h, 178, 16, 0.011, 0.4, '#a5b2b1');
        grat(q, w, h, 200, 15, 0.014, 2.2, '#8b9d98');
        grat(q, w, h, 224, 10, 0.02, 4.1, '#6f8579');
        for (let i = 0; i < 46; i++) fichte(q, R, R() * w, 236 + R.r(-6, 8), R.r(20, 40), [74, 98, 82]);
        // mist over the meadow
        q.fillStyle = verlauf(q, 0, 214, 0, 274, [
          [0, 'rgba(240,226,196,0)'],
          [0.5, 'rgba(240,228,200,0.75)'],
          [1, 'rgba(226,214,170,0)'],
        ]);
        q.fillRect(0, 214, w, 60);
        q.fillStyle = verlauf(q, 0, 258, 0, h, [
          [0, '#c3b878'],
          [0.4, '#8f9c56'],
          [1, '#55692f'],
        ]);
        q.fillRect(0, 258, w, h);
        // a path winding in, big spruces at the side, a birch
        q.fillStyle = 'rgba(214,190,140,0.9)';
        q.beginPath();
        q.moveTo(230, h);
        q.bezierCurveTo(300, 330, 180, 310, 262, 262);
        q.lineTo(270, 262);
        q.bezierCurveTo(214, 312, 360, 330, 320, h);
        q.fill();
        for (const [x, y, s] of [
          [40, 340, 220],
          [92, 330, 170],
          [8, 372, 250],
          [452, 322, 150],
          [496, 350, 210],
          [132, 318, 110],
        ])
          fichte(q, R, x, y, s, [42, 62, 44]);
        q.strokeStyle = '#d9d2c0';
        q.lineWidth = 5;
        q.beginPath();
        q.moveTo(398, 330);
        q.quadraticCurveTo(404, 240, 392, 150);
        q.stroke();
        for (let i = 0; i < 260; i++) {
          q.fillStyle = rgb([188, 160, 62], R.r(0.75, 1.2), 0.8);
          q.beginPath();
          q.ellipse(394 + R.r(-44, 44), 176 + R.r(-52, 60), R.r(2, 5), R.r(1.5, 3), R() * 3, 0, 7);
          q.fill();
        }
        for (let i = 0; i < 240; i++) {
          q.fillStyle = rgb(
            [
              [236, 226, 190],
              [206, 120, 74],
              [232, 196, 92],
            ][i % 3],
            1,
            0.85
          );
          q.fillRect(R() * w, 290 + Math.pow(R(), 0.6) * 94, 2.4, 2);
        }
        oel(q, w, h, R, 7000, (x, y) => (y > 0.68 ? 1.35 : y < 0.45 ? 0.1 : 0.4));
      },
      { fest: true, k: 7 }
    ),
    gemaelde2: leinwand(
      512,
      384,
      [1, 1],
      (q, w, h, R) => {
        const see = 214;
        q.fillStyle = verlauf(q, 0, 0, 0, see, [
          [0, '#6e93ad'],
          [0.7, '#c6d3d2'],
          [1, '#ecdcbc'],
        ]);
        q.fillRect(0, 0, w, see);
        wolken(q, R, w, 20, 90, 10, [250, 244, 230]);
        grat(q, w, see, 120, 34, 0.012, 1.1, '#9aaab4');
        grat(q, w, see, 152, 26, 0.016, 3.4, '#71899a');
        grat(q, w, see, 184, 14, 0.024, 0.2, '#4d6a62');
        for (let i = 0; i < 70; i++) fichte(q, R, R() * w, see + 2, R.r(12, 34), [44, 70, 58]);
        // the lake: the picture above upside down, darker, broken by lines of light
        const c = document.createElement('canvas');
        c.width = w;
        c.height = see;
        c.getContext('2d').drawImage(q.canvas, 0, 0, w, see, 0, 0, w, see);
        q.save();
        q.translate(0, see);
        q.scale(1, -0.8);
        q.drawImage(c, 0, -see);
        q.restore();
        q.fillStyle = 'rgba(38,66,82,0.4)';
        q.fillRect(0, see, w, h - see);
        for (let i = 0; i < 260; i++) {
          const y = see + 4 + Math.pow(R(), 1.4) * (h - see - 8);
          q.strokeStyle = `rgba(${R() > 0.4 ? '236,232,214' : '24,44,56'},${R.r(0.08, 0.4)})`;
          q.lineWidth = R.r(0.8, 2);
          const x = R() * w;
          q.beginPath();
          q.moveTo(x, y);
          q.lineTo(x + R.r(8, 60), y + R.r(-0.6, 0.6));
          q.stroke();
        }
        // a jetty and a boat, reeds in front
        q.fillStyle = '#4a3b2e';
        q.save();
        q.translate(330, 296);
        q.beginPath();
        q.moveTo(-44, -4);
        q.quadraticCurveTo(0, 22, 48, -6);
        q.quadraticCurveTo(0, 6, -44, -4);
        q.fill();
        q.fillStyle = '#a3683e';
        q.fillRect(-20, -2, 30, 2.6);
        q.restore();
        for (let i = 0; i < 130; i++) {
          const x = R.r(0, 150) * (i % 3 ? 1 : 0.5),
            y = h + 4;
          q.strokeStyle = rgb([112, 122, 62], R.r(0.6, 1.35));
          q.lineWidth = R.r(1, 2.6);
          q.beginPath();
          q.moveTo(x, y);
          q.quadraticCurveTo(x + R.r(-8, 8), y - 50, x + R.r(-16, 22), y - R.r(60, 118));
          q.stroke();
        }
        oel(q, w, h, R, 6500, (x, y) => (y > 0.56 ? 0.02 : 0.45));
      },
      { fest: true, k: 17 }
    ),
    gemaelde3: leinwand(
      512,
      384,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = verlauf(q, 0, 0, 0, 230, [
          [0, '#31425f'],
          [0.6, '#7d88a4'],
          [1, '#d9b6a2'],
        ]);
        q.fillRect(0, 0, w, h);
        grat(q, w, h, 176, 18, 0.012, 0.9, '#707c98');
        grat(q, w, h, 206, 14, 0.017, 2.9, '#57637f');
        for (let i = 0; i < 60; i++) fichte(q, R, R() * w, 226 + R.r(-6, 10), R.r(18, 44), [58, 70, 90]);
        q.fillStyle = verlauf(q, 0, 220, 0, h, [
          [0, '#b7c0d2'],
          [0.5, '#d6dbe4'],
          [1, '#aab6cc'],
        ]);
        q.beginPath();
        q.moveTo(0, 246);
        q.bezierCurveTo(140, 214, 300, 260, w, 226);
        q.lineTo(w, h);
        q.lineTo(0, h);
        q.fill();
        const haus = (x, y, s, dach) => {
          q.fillStyle = rgb([124, 100, 90], R.r(0.85, 1.1));
          q.fillRect(x, y - s * 0.6, s, s * 0.6);
          q.fillStyle = dach;
          q.beginPath();
          q.moveTo(x - s * 0.1, y - s * 0.56);
          q.lineTo(x + s * 0.5, y - s * 1.12);
          q.lineTo(x + s * 1.1, y - s * 0.56);
          q.fill();
          for (const a of [0.18, 0.58]) {
            const g = q.createRadialGradient(
              x + s * (a + 0.12),
              y - s * 0.3,
              0,
              x + s * (a + 0.12),
              y - s * 0.3,
              s * 0.42
            );
            g.addColorStop(0, 'rgba(255,196,96,0.55)');
            g.addColorStop(1, 'rgba(255,196,96,0)');
            q.fillStyle = g;
            q.fillRect(x - s * 0.3, y - s, s * 1.6, s * 1.3);
            q.fillStyle = '#ffd68a';
            q.fillRect(x + s * a, y - s * 0.4, s * 0.22, s * 0.2);
          }
        };
        haus(70, 262, 44, '#e6eaf2');
        haus(136, 252, 36, '#dfe5ee');
        haus(246, 262, 50, '#e9edf4');
        haus(330, 250, 38, '#dfe5ee');
        haus(196, 244, 28, '#d6deea');
        // the church
        q.fillStyle = '#8f8690';
        q.fillRect(292, 178, 20, 72);
        q.fillStyle = '#404b62';
        q.beginPath();
        q.moveTo(288, 180);
        q.lineTo(302, 122);
        q.lineTo(316, 180);
        q.fill();
        for (const [x, y, s] of [
          [28, 372, 190],
          [470, 366, 230],
          [420, 380, 150],
          [506, 384, 260],
        ]) {
          fichte(q, R, x, y, s, [48, 62, 76]);
          for (let i = 0; i < 60; i++) {
            q.fillStyle = 'rgba(232,238,248,0.75)';
            const t = R();
            q.fillRect(x + (R() - 0.5) * s * 0.5 * t, y - s * (1 - t * 0.95), R.r(3, 11), 2.2);
          }
        }
        oel(q, w, h, R, 6200, (x, y) => (y > 0.62 ? 0.12 : 0.5));
        for (let i = 0; i < 260; i++) {
          q.fillStyle = `rgba(246,248,252,${R.r(0.35, 0.9)})`;
          q.beginPath();
          q.arc(R() * w, R() * h, R.r(0.6, 1.8), 0, 7);
          q.fill();
        }
      },
      { fest: true, k: 27 }
    ),
    // six little prints, 3 × 2: fern, poppy, mushroom, hills in ink, a leaf, a bird
    blaetterbild: leinwand(
      512,
      384,
      [1, 1],
      (q, w, h, R) => {
        const cw = w / 3,
          ch = h / 2;
        const feld = (i, j, f) => {
          q.save();
          q.translate(i * cw, j * ch);
          q.beginPath();
          q.rect(0, 0, cw, ch);
          q.clip();
          q.fillStyle = ['#f3ecdc', '#efe6d2', '#f2ede0'][(i + j) % 3];
          q.fillRect(0, 0, cw, ch);
          for (let k = 0; k < 500; k++) {
            q.fillStyle = `rgba(120,96,60,${R.r(0, 0.05)})`;
            q.fillRect(R() * cw, R() * ch, 2, 2);
          }
          q.translate(cw / 2, ch / 2);
          f();
          q.restore();
        };
        const farn = (s, c) => {
          q.strokeStyle = c;
          q.fillStyle = c;
          q.lineWidth = 2;
          q.beginPath();
          q.moveTo(0, s);
          q.quadraticCurveTo(10, 0, -6, -s);
          q.stroke();
          for (let i = 0; i < 17; i++) {
            const t = i / 17,
              y = s * (0.8 - t * 1.75),
              l = s * 0.62 * Math.sin((0.12 + t * 0.88) * Math.PI) + 3;
            for (const e of [-1, 1]) {
              q.save();
              q.translate(4 * Math.sin(t * 3), y);
              q.rotate(e * (0.25 + t * 0.3) * -1);
              q.beginPath();
              q.ellipse(e * l * 0.5, 0, l * 0.5, 3.6, 0, 0, 7);
              q.fill();
              q.restore();
            }
          }
        };
        feld(0, 0, () => farn(74, '#55734a'));
        feld(1, 0, () => {
          q.strokeStyle = '#6a7c4c';
          q.lineWidth = 2.4;
          for (const [x, y, s] of [
            [-20, -34, 26],
            [24, -10, 20],
            [4, 22, 14],
          ]) {
            q.beginPath();
            q.moveTo(2, 86);
            q.quadraticCurveTo(x * 0.4, 40, x, y);
            q.stroke();
            for (let k = 0; k < 5; k++) {
              q.fillStyle = `rgba(${200 - k * 12},${66 + k * 6},${44},0.8)`;
              q.beginPath();
              q.ellipse(
                x + Math.cos(k * 1.26) * s * 0.42,
                y + Math.sin(k * 1.26) * s * 0.34,
                s * 0.62,
                s * 0.46,
                k * 1.26,
                0,
                7
              );
              q.fill();
            }
            q.fillStyle = '#2f2a26';
            q.beginPath();
            q.arc(x, y, s * 0.2, 0, 7);
            q.fill();
          }
        });
        feld(2, 0, () => {
          for (const [x, y, s] of [
            [-14, 20, 40],
            [34, 44, 24],
          ]) {
            q.fillStyle = '#e8d9b8';
            q.beginPath();
            q.ellipse(x, y + s * 0.5, s * 0.22, s * 0.75, 0, 0, 7);
            q.fill();
            q.fillStyle = '#9c5a36';
            q.beginPath();
            q.ellipse(x, y - s * 0.1, s, s * 0.62, 0, Math.PI, 0);
            q.quadraticCurveTo(x, y + s * 0.16, x - s, y - s * 0.1);
            q.fill();
            q.fillStyle = 'rgba(255,240,214,0.25)';
            q.beginPath();
            q.ellipse(x - s * 0.3, y - s * 0.36, s * 0.4, s * 0.16, -0.3, 0, 7);
            q.fill();
          }
          q.strokeStyle = '#7f8c56';
          for (let k = 0; k < 40; k++) {
            const x = R.r(-60, 60);
            q.lineWidth = 1.4;
            q.beginPath();
            q.moveTo(x, 82);
            q.quadraticCurveTo(x + 2, 66, x + R.r(-8, 8), R.r(48, 66));
            q.stroke();
          }
        });
        feld(0, 1, () => {
          for (let k = 0; k < 5; k++) {
            q.fillStyle = `rgba(52,64,78,${0.12 + k * 0.13})`;
            q.beginPath();
            q.moveTo(-100, 100);
            for (let x = -100; x <= 100; x += 4)
              q.lineTo(x, -34 + k * 20 + Math.sin(x * 0.04 + k * 2) * 12 + Math.sin(x * 0.11 + k) * 4);
            q.lineTo(100, 100);
            q.fill();
          }
          q.fillStyle = 'rgba(196,92,60,0.8)';
          q.beginPath();
          q.arc(26, -52, 13, 0, 7);
          q.fill();
        });
        feld(1, 1, () => {
          q.fillStyle = '#7d8f6b';
          for (let k = 0; k < 11; k++) {
            const t = k / 10,
              e = k % 2 ? 1 : -1;
            q.save();
            q.translate(0, 62 - t * 128);
            q.rotate(e * 0.9);
            q.beginPath();
            q.ellipse(0, -20, 8.5, 19, 0, 0, 7);
            q.fill();
            q.restore();
          }
          q.strokeStyle = '#55633f';
          q.lineWidth = 2;
          q.beginPath();
          q.moveTo(0, 80);
          q.lineTo(0, -70);
          q.stroke();
        });
        feld(2, 1, () => {
          // a robin on a twig
          q.fillStyle = '#7a6650';
          q.beginPath();
          q.ellipse(2, -6, 30, 25, -0.35, 0, 7);
          q.fill();
          q.beginPath();
          q.ellipse(-16, -28, 17, 15, 0, 0, 7);
          q.fill();
          q.beginPath();
          q.moveTo(24, -8);
          q.lineTo(60, 8);
          q.lineTo(26, 8);
          q.fill();
          q.fillStyle = '#c4622f';
          q.beginPath();
          q.ellipse(-16, -14, 15, 19, 0.2, 0, 7);
          q.fill();
          q.fillStyle = '#ece2cc';
          q.beginPath();
          q.ellipse(-2, 9, 18, 9, -0.2, 0, 7);
          q.fill();
          q.fillStyle = '#1e1b18';
          q.beginPath();
          q.arc(-20, -32, 2.6, 0, 7);
          q.fill();
          q.beginPath();
          q.moveTo(-31, -30);
          q.lineTo(-42, -27);
          q.lineTo(-31, -25);
          q.fill();
          q.strokeStyle = '#5a4632';
          q.lineWidth = 4;
          q.beginPath();
          q.moveTo(-80, 34);
          q.quadraticCurveTo(0, 14, 80, 30);
          q.stroke();
          q.lineWidth = 1.8;
          for (const x of [-6, 6]) {
            q.beginPath();
            q.moveTo(x, 14);
            q.lineTo(x - 2, 24);
            q.stroke();
          }
        });
      },
      { fest: true, k: 5 }
    ),
    kinderbild: leinwand(
      256,
      256,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = '#f5f1e7';
        q.fillRect(0, 0, w, h);
        const krakel = (c, b, f) => {
          q.strokeStyle = c;
          q.lineWidth = b;
          q.lineCap = 'round';
          for (let i = 0; i < 2; i++) {
            q.beginPath();
            f(i * 1.6);
            q.stroke();
          }
        };
        for (let i = 0; i < 60; i++)
          krakel('#6da04e', 3, () => (q.moveTo(i * 4.4, 224), q.lineTo(i * 4.4 + R.r(-3, 5), 206 + R.r(-8, 6))));
        krakel(
          '#c2452f',
          4,
          d => (q.moveTo(70 + d, 206), q.lineTo(72, 130 + d), q.lineTo(150 - d, 131), q.lineTo(149, 206), q.closePath())
        );
        krakel('#3f6aa0', 4, d => (q.moveTo(60, 132 + d), q.lineTo(112 + d, 84), q.lineTo(162, 132 - d)));
        krakel(
          '#7a5232',
          4,
          d => (q.moveTo(102 + d, 206), q.lineTo(103, 168), q.lineTo(122, 168 + d), q.lineTo(121, 206))
        );
        krakel('#e0a62c', 5, d => q.arc(206, 52, 22 + d, 0, 6.4));
        for (let a = 0; a < 9; a++)
          krakel(
            '#e0a62c',
            4,
            () => (
              q.moveTo(206 + Math.cos(a * 0.7) * 30, 52 + Math.sin(a * 0.7) * 30),
              q.lineTo(206 + Math.cos(a * 0.7) * 44, 52 + Math.sin(a * 0.7) * 44)
            )
          );
        krakel(
          '#7a4a8a',
          4,
          d => (
            q.arc(194, 160, 9 + d, 0, 6.4),
            q.moveTo(194, 170),
            q.lineTo(194, 192),
            q.lineTo(186, 210),
            q.moveTo(194, 192),
            q.lineTo(203, 210),
            q.moveTo(180, 178),
            q.lineTo(209, 176)
          )
        );
      },
      { fest: true }
    ),
    uhrblatt: leinwand(
      256,
      256,
      [1, 1],
      (q, w) => {
        q.fillStyle = '#f2ecdf';
        q.fillRect(0, 0, w, w);
        q.translate(128, 128);
        for (let i = 0; i < 60; i++) {
          q.save();
          q.rotate((i / 60) * 6.28319);
          q.fillStyle = '#2b2824';
          if (i % 5 === 0) q.fillRect(-2.4, -117, 4.8, 17);
          else q.fillRect(-0.8, -115, 1.6, 7);
          q.restore();
        }
        q.fillStyle = '#2b2824';
        q.font = '600 25px Georgia, serif';
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        for (const n of [12, 3, 6, 9])
          q.fillText(String(n), Math.sin((n / 12) * 6.283) * 82, -Math.cos((n / 12) * 6.283) * 82 + 1);
      },
      { fest: true }
    ),
    muehlbrett: leinwand(
      256,
      256,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = '#cfa673';
        q.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 1.5) {
          q.fillStyle = `rgba(${R() > 0.5 ? '255,226,176' : '92,54,22'},${R.r(0, 0.1)})`;
          q.fillRect(0, y + Math.sin(y * 0.05) * 2, w, 1.2);
        }
        q.strokeStyle = q.fillStyle = 'rgba(52,32,18,0.9)';
        q.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          const a = (0.04 + k * 0.124 + 0.06) * w * 1.0,
            e = [0.1, 0.224, 0.348][k] * w;
          void a;
          q.strokeRect(e, e, w - 2 * e, w - 2 * e);
          for (const [x, y] of [
            [0, 0],
            [0.5, 0],
            [1, 0],
            [0, 0.5],
            [1, 0.5],
            [0, 1],
            [0.5, 1],
            [1, 1],
          ]) {
            q.beginPath();
            q.arc(e + x * (w - 2 * e), e + y * (w - 2 * e), 5, 0, 7);
            q.fill();
          }
        }
        for (const [x0, y0, x1, y1] of [
          [0.5, 0.1, 0.5, 0.348],
          [0.5, 0.652, 0.5, 0.9],
          [0.1, 0.5, 0.348, 0.5],
          [0.652, 0.5, 0.9, 0.5],
        ]) {
          q.beginPath();
          q.moveTo(x0 * w, y0 * w);
          q.lineTo(x1 * w, y1 * w);
          q.stroke();
        }
      },
      { fest: true }
    ),
    // the end of a spruce trunk: rings a little off centre, a crack
    jahrringe: leinwand(
      512,
      512,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = '#d9b588';
        q.fillRect(0, 0, w, h);
        const cx = 268,
          cy = 246;
        for (let r = 262, i = 0; r > 2; r -= R.r(2.6, 6.4), i++) {
          q.strokeStyle = `rgba(${118 + R.r(-12, 18)},${76 + R.r(-10, 12)},${40},${R.r(0.24, 0.6)})`;
          q.lineWidth = R.r(0.8, 2.2);
          q.beginPath();
          for (let k = 0; k <= 60; k++) {
            const a = (k / 60) * 6.2832,
              q2 =
                r *
                (1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.028 * Math.sin(a * 5 + 1) + 0.006 * Math.sin(a * 9 + i * 0.05)),
              t = r / 262,
              x = cx * (1 - t) + 256 * t + Math.cos(a) * q2 * 0.97,
              y = cy * (1 - t) + 256 * t - Math.sin(a) * q2 * 0.97;
            k ? q.lineTo(x, y) : q.moveTo(x, y);
          }
          q.stroke();
        }
        for (let i = 0; i < 900; i++) {
          const a = R() * 6.28,
            r = R.r(10, 250);
          q.strokeStyle = `rgba(92,58,30,${R.r(0.02, 0.12)})`;
          q.beginPath();
          q.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          q.lineTo(cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12));
          q.stroke();
        }
        q.fillStyle = '#4a2f1b';
        q.beginPath();
        q.moveTo(cx, cy);
        q.quadraticCurveTo(360, 212, 505, 170);
        q.lineTo(508, 186);
        q.quadraticCurveTo(364, 222, cx, cy + 3);
        q.fill();
      },
      { fest: true }
    ),
    schrift: leinwand(
      256,
      256,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = '#f3eddd';
        q.fillRect(0, 0, w, h);
        for (const x0 of [16, 142])
          for (let y = 26; y < 232; y += 8) {
            let x = x0 + ((y - 26) % 56 === 0 ? 10 : 0);
            const ende = (y - 26) % 56 === 48 ? x0 + R.r(30, 70) : x0 + 98;
            while (x < ende) {
              const l = R.r(4, 15);
              q.fillStyle = `rgba(52,46,40,${R.r(0.5, 0.75)})`;
              q.fillRect(x, y, Math.min(l, ende - x), 2.6);
              x += l + 3;
            }
          }
      },
      { fest: true }
    ),
    // what a mirror in such a room shows: warm walls, the bright window, a dark beam – soft
    spiegel: leinwand(
      128,
      192,
      [1, 1],
      (q, w, h) => {
        q.fillStyle = verlauf(q, 0, 0, w, h, [
          [0, '#8d8676'],
          [0.5, '#a49a86'],
          [1, '#6c6252'],
        ]);
        q.fillRect(0, 0, w, h);
        q.filter = 'blur(3px)';
        q.fillStyle = '#5b4a38';
        q.fillRect(0, 26, w, 9);
        q.fillStyle = '#e6ece8';
        q.fillRect(74, 50, 38, 58);
        q.fillStyle = '#7d8f6d';
        q.fillRect(74, 84, 38, 24);
        q.fillStyle = '#f3efe4';
        q.fillRect(91, 50, 3, 58);
        q.fillStyle = '#5a4a3a';
        q.fillRect(10, 128, 44, 30);
        q.filter = 'none';
        q.fillStyle = verlauf(q, 0, 0, w, h * 0.6, [
          [0, 'rgba(255,255,255,0.32)'],
          [0.35, 'rgba(255,255,255,0.05)'],
          [1, 'rgba(255,255,255,0)'],
        ]);
        q.fillRect(0, 0, w, h);
      },
      { fest: true }
    ),
    // light in a paper ball: brightest at the height of the bulb, the wire's rings a little darker
    reispapier: leinwand(
      64,
      256,
      [1, 1],
      (q, w, h, R) => {
        q.fillStyle = verlauf(q, 0, 0, 0, h, [
          [0, '#b99d77'],
          [0.3, '#ead9b8'],
          [0.55, '#ffffff'],
          [0.8, '#e6d2ad'],
          [1, '#a98d68'],
        ]);
        q.fillRect(0, 0, w, h);
        for (let i = 0; i < 12; i++) {
          q.fillStyle = 'rgba(96,72,44,0.35)';
          q.fillRect(0, (i * h) / 11 - 1, w, 2);
        }
        for (let i = 0; i < 300; i++) {
          q.fillStyle = `rgba(140,110,70,${R.r(0.03, 0.12)})`;
          q.fillRect(R() * w, R() * h, R.r(2, 14), 1);
        }
      },
      { fest: true }
    ),
    schirmstoff: leinwand(128, 128, [1, 1], (q, w, h, R) => {
      q.fillStyle = verlauf(q, 0, 0, 0, h, [
        [0, '#c9ae82'],
        [0.45, '#fff6e2'],
        [1, '#d9c096'],
      ]);
      q.fillRect(0, 0, w, h);
      faden(q, w, h, R, 0.16);
    }),
  };
  const C = new Map(),
    out = {};
  for (const k of Object.keys(B))
    out[k] = () => {
      if (!C.has(k)) C.set(k, B[k]());
      return C.get(k);
    };
  return out;
})();
// ===================== natur-innen: the cloths of a room in other colours (INNENWELT) =====================
// Falko, 23.12.2026: „eine wunderschöne Stimmung, aber auch Funktionalität …, die im Planer gestaltbar ist“. One choice per building (o.is) dyes everything
// woven in it to go together: cushions, blankets, rugs, the cover of a chair. The painted cloths are dyed picture by picture when a room first wants
// them: every colour keeps its lightness and moves to the nearest hue of the world – warm colours to one, cold ones to another, greens to a third –,
// undyed linen stays undyed. The dyed linens and wools of the photographs are exchanged for others.
//   INNENWELT.LISTE              [{ id, name, farben: three swatches }]
//   INNENWELT.mat(welt, key, base) → the material that stands for `base` (its key in gg/gg_dinge.js) in this world, or null: it stays
export const INNENWELT = (() => {
  const LISTE = [
    { id: 'natur', name: 'Wie entworfen', farben: [0xc9983f, 0xa8593a, 0x5a7288] },
    { id: 'blau', name: 'Meerblau', farben: [0x4f6d8c, 0x8fa9bb, 0xe9e2d2] },
    { id: 'gruen', name: 'Waldgrün', farben: [0x5d7350, 0x9aa67f, 0xe6ddc4] },
    { id: 'herbst', name: 'Herbst', farben: [0xb0552f, 0xd19a3c, 0x7c4a34] },
    { id: 'beere', name: 'Beere', farben: [0x8a3f55, 0xc9929b, 0xe8dcd4] },
  ];
  // hue (degrees) for warm (−40 … 65), green (65 … 165), cold (165 … 320) colours; s, l: factors for strength and lightness
  const W = {
    blau: { warm: 212, gruen: 192, kalt: 216, s: 0.62, l: 1 },
    gruen: { warm: 78, gruen: 108, kalt: 146, s: 0.6, l: 0.98 },
    herbst: { warm: 24, gruen: 44, kalt: 14, s: 0.98, l: 1 },
    beere: { warm: 346, gruen: 14, kalt: 334, s: 0.62, l: 1 },
  };
  // the dyed linens and wools: [red, green, blue] of the twin (as INNENMAT)
  const LEINEN = {
    blau: {
      'i-senf': [0.33, 0.42, 0.52],
      'i-rost': [0.09, 0.17, 0.3],
      'i-salbei': [0.52, 0.6, 0.66],
      'i-blau': [0.125, 0.2, 0.29],
    },
    gruen: {
      'i-senf': [0.4, 0.44, 0.2],
      'i-rost': [0.12, 0.2, 0.1],
      'i-salbei': [0.31, 0.37, 0.25],
      'i-blau': [0.1, 0.19, 0.15],
    },
    herbst: {
      'i-senf': [0.72, 0.4, 0.075],
      'i-rost': [0.5, 0.135, 0.06],
      'i-salbei': [0.6, 0.28, 0.1],
      'i-blau': [0.27, 0.1, 0.06],
    },
    beere: {
      'i-senf': [0.62, 0.32, 0.36],
      'i-rost': [0.27, 0.055, 0.1],
      'i-salbei': [0.66, 0.5, 0.48],
      'i-blau': [0.34, 0.12, 0.2],
    },
  };
  const TUCH = new Set([
    'quilt',
    'wollplaid',
    'karotuch',
    'kelim',
    'rundgeflecht',
    'webtuch',
    'bettzeugblau',
    'strick',
  ]);
  const C = new Map();
  function gefaerbt(t, w) {
    const a = t.image,
      c = document.createElement('canvas');
    c.width = a.width;
    c.height = a.height;
    const q = c.getContext('2d', { willReadFrequently: true });
    q.drawImage(a, 0, 0);
    const im = q.getImageData(0, 0, c.width, c.height),
      d = im.data;
    // (a cloth has few colours: the dyed ones are remembered, 5 bits a channel)
    const M = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
      let v = M.get(k);
      if (!v) {
        const r = d[i] / 255,
          g = d[i + 1] / 255,
          b = d[i + 2] / 255,
          mx = Math.max(r, g, b),
          mn = Math.min(r, g, b),
          D = mx - mn,
          l = (mx + mn) / 2,
          s = D < 1e-4 ? 0 : D / (1 - Math.abs(2 * l - 1) + 1e-6);
        let h = D < 1e-4 ? 0 : mx === r ? ((g - b) / D) % 6 : mx === g ? (b - r) / D + 2 : (r - g) / D + 4;
        h = (h * 60 + 360) % 360;
        // how much dye the colour holds: undyed yarn none
        const f = Math.max(0, Math.min(1, (s - 0.22) / 0.2)),
          art = h < 65 || h > 320 ? 'warm' : h < 165 ? 'gruen' : 'kalt',
          mitte = art === 'warm' ? 22 : art === 'gruen' ? 110 : 212,
          dh = ((((h - mitte + 180) % 360) + 360) % 360) - 180,
          H = (w[art] + dh * 0.22 + 360) % 360,
          S = Math.min(0.9, s * w.s),
          L = Math.min(0.96, l * w.l),
          A = S * Math.min(L, 1 - L),
          fn = n => {
            const z = (n + H / 30) % 12;
            return L - A * Math.max(-1, Math.min(z - 3, 9 - z, 1));
          };
        v = [fn(0) * 255 - d[i], fn(8) * 255 - d[i + 1], fn(4) * 255 - d[i + 2]].map(x => x * f);
        M.set(k, v);
      }
      d[i] += v[0];
      d[i + 1] += v[1];
      d[i + 2] += v[2];
    }
    q.putImageData(im, 0, 0);
    const n = new THREE.CanvasTexture(c);
    n.colorSpace = t.colorSpace;
    n.wrapS = t.wrapS;
    n.wrapT = t.wrapT;
    n.repeat.copy(t.repeat);
    n.anisotropy = t.anisotropy;
    return n;
  }
  function mat(welt, key, base) {
    const w = W[welt];
    if (!w || !base) return null;
    const k = welt + '|' + key;
    if (C.has(k)) return C.get(k);
    let m = null;
    const bild = key.startsWith('bild:') ? key.slice(5) : '';
    if (LEINEN[welt][key]) {
      m = twin(base);
      m.color.setRGB(...LEINEN[welt][key]);
    } else if (TUCH.has(bild) && base.map && base.map.image) {
      m = twin(base);
      m.map = gefaerbt(base.map, w);
    }
    C.set(k, m);
    return m;
  }
  return { LISTE, mat };
})();
