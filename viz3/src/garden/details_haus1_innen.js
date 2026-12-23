// ===================== natur-haus1: the rooms of today lived in (HI) – kitchen, table, sofa corner, books, coats, bed corner, window sills of the bungalow =====================
// Falko, 23.12.2026: „Auch die Gebäude von innen, die bestehenden …, sollen wesentlich detaillierter sein und liebevoll ausgestattet und realistisch und
// detailreich und möglichst so, dass man sich einfach grundsätzlich wohlfühlen kann“. What stands where is Falko's (garden/bungalow.js: kitchen right
// behind the front door, the sofa beyond it, the dove-blue wardrobe, the bed in the annex, the bare bulb); here is what makes it a place somebody loves:
// things on the shelves, in the drawers' reach, on hooks and sills. Everything stands, lies or hangs on something; what touches the floor or a wall has
// its soft shadow there (schatten). Cloth comes from garden/details_haus1_stoff.js, small things from details_haus1_dinge.js. One picture of
// 512 px holds what is printed: book backs, labels, game boxes, little pictures, cards.
import * as THREE from 'three';
import { V } from '../core/head.js';
import { ANISO, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { gB, MATS } from './site_base.js';
import { FACE, KM, leaf, pot, put, rng } from './garten_kit.js';
import { HAUS1 } from './details_haus1.js';
import { HD } from './details_haus1_dinge.js';
import { HS } from './details_haus1_stoff.js';
export const HI = (() => {
  const { F, hier, lathe, draht, zyl, kugel, stab, spur } = HAUS1,
    N = { cast: false },
    HOLZ = MAT.oak,
    WEISS = MATS.white;
  // ---------------- the picture of what is printed ----------------
  const DN_ = 512,
    RUECKEN = [
      ['Kräuter', 0x4f6b3c, 0xe9dfc0],
      ['Pilze', 0x8a4b2f, 0xf0e2c0],
      ['Obstbau', 0xb58a3a, 0x3a2a18],
      ['Bienen', 0xd6a532, 0x2b2318],
      ['Vögel', 0x35566f, 0xf2ead2],
      ['Goethe', 0x6a2a26, 0xd9b45a],
      ['Fontane', 0x2f3f5a, 0xd9b45a],
      ['Storm', 0x3f5a50, 0xd9c48a],
      ['Märchen', 0x7a2f3f, 0xe9c76a],
      ['Rennsteig', 0xe6ddc6, 0x8a2f26],
      ['Suppen', 0xc9583a, 0xfaf0d8],
      ['Brot', 0xcaa06a, 0x4a2f1a],
      ['Sterne', 0x1f2a4a, 0xf0e6c0],
      ['Atlas', 0x8f8a7c, 0x22201c],
      ['Holz', 0x7a5a38, 0xf0e0c0],
      ['Knoten', 0xdfe3df, 0x2f4f7a],
      ['Rosen', 0xb04a5f, 0xf6e6dc],
      ['Krimi', 0x1c1c1c, 0xd0342a],
      ['Gedichte', 0xefe7d2, 0x55483a],
      ['Wildblumen', 0x7f9a52, 0xfbf6e4],
      ['Imkerei', 0x5a4326, 0xe0b040],
      ['Reisen', 0x3f7f86, 0xf6efe0],
      ['Wolken', 0xa9c0cf, 0x2a3a4a],
      ['Garten', 0x2f5f3f, 0xf3e7b8],
      ['Band I', 0x4a2f28, 0xc9a24a],
      ['Band II', 0x4a2f28, 0xc9a24a],
      ['Band III', 0x4a2f28, 0xc9a24a],
      ['Bäume', 0x6b7f3f, 0xf7f0d8],
      ['Einmachen', 0xd9c9a8, 0xa33a2c],
      ['Schach', 0x3a3a3a, 0xe9e4d6],
    ],
    ETIKETT = [
      'Mehl',
      'Zucker',
      'Nudeln',
      'Linsen',
      'Kaffee',
      'Tee',
      'Salz',
      'Pfeffer',
      'Paprika',
      'Kümmel',
      'Majoran',
      'Thymian',
      'Honig',
      'Quitte',
    ],
    DR = {
      muehle: [0, 98, 96, 96],
      halma: [98, 98, 96, 64],
      wuerfel: [196, 98, 96, 64],
      puzzle: [294, 98, 96, 64],
      s0: [98, 164, 96, 14],
      s1: [98, 180, 96, 14],
      s2: [196, 164, 96, 14],
      s3: [196, 180, 96, 14],
      baro: [392, 98, 64, 64],
      k0: [458, 98, 24, 34],
      k1: [484, 98, 24, 34],
      k2: [458, 134, 24, 34],
      k3: [484, 134, 24, 34],
      zuend: [392, 164, 40, 26],
      skala: [294, 164, 96, 30],
      karte: [0, 198, 150, 110],
      b0: [152, 198, 84, 64],
      b1: [238, 198, 84, 64],
      b2: [324, 198, 84, 64],
      b3: [410, 198, 84, 64],
      b4: [152, 264, 84, 64],
      b5: [238, 264, 84, 64],
      b6: [324, 264, 84, 64],
      b7: [410, 264, 84, 64],
      rezept: [0, 310, 64, 88],
      raetsel: [0, 400, 90, 110],
      platte: [92, 400, 100, 100],
      heft: [194, 400, 78, 108],
      wecker: [70, 314, 32, 32],
      spiegel: [276, 392, 96, 96],
      gblatt: [376, 392, 96, 96],
    };
  RUECKEN.forEach((r, i) => (DR['r' + i] = [i * 17, 0, 16, 96]));
  ETIKETT.forEach((r, i) => (DR['e' + i] = [144 + (i % 7) * 49, 332 + Math.floor(i / 7) * 26, 48, 24]));
  let druckM = null;
  function druck() {
    if (druckM) return druckM;
    const c = document.createElement('canvas');
    c.width = c.height = DN_;
    const q = c.getContext('2d'),
      R = rng(4242),
      hex = h => '#' + h.toString(16).padStart(6, '0'),
      feld = (k, f) => {
        const [x, y, w, h] = DR[k];
        q.save();
        q.translate(x, y);
        q.beginPath();
        q.rect(0, 0, w, h);
        q.clip();
        f(w, h);
        q.restore();
      },
      text = (t, x, y, s, col, art = 'bold', align = 'center') => {
        q.fillStyle = col;
        q.textAlign = align;
        q.font = art + ' ' + s + 'px Georgia, serif';
        q.fillText(t, x, y);
      },
      kreis = (x, y, r, col, ry = r, a = 0) => {
        q.fillStyle = col;
        q.beginPath();
        q.ellipse(x, y, r, ry, a, 0, 6.3);
        q.fill();
      },
      huegel = (w, h, y0, a, f, p, col) => {
        q.fillStyle = col;
        q.beginPath();
        q.moveTo(0, h);
        for (let x = 0; x <= w; x += 3) q.lineTo(x, y0 + Math.sin(x * f + p) * a + Math.sin(x * f * 2.6 + p) * a * 0.3);
        q.lineTo(w, h);
        q.fill();
      },
      grund = (w, h, a, b) => {
        const g = q.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, a);
        g.addColorStop(1, b);
        q.fillStyle = g;
        q.fillRect(0, 0, w, h);
      },
      tannen = (n, y0, dy, s, col, w) => {
        for (let i = 0; i < n; i++) {
          const x = R() * w,
            y = y0 + R() * dy,
            k = s * (0.7 + R() * 0.6);
          q.fillStyle = col;
          q.beginPath();
          q.moveTo(x, y - k * 2.6);
          q.lineTo(x - k * 0.8, y);
          q.lineTo(x + k * 0.8, y);
          q.fill();
        }
      };
    q.fillStyle = '#cfc4ac';
    q.fillRect(0, 0, DN_, DN_);
    // book backs: cloth or leather, a title along the back, bands or a label; rubbed at head and foot
    RUECKEN.forEach(([t, a, b], i) =>
      feld('r' + i, (w, h) => {
        q.fillStyle = hex(a);
        q.fillRect(0, 0, w, h);
        const g = q.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(0,0,0,0.32)');
        g.addColorStop(0.3, 'rgba(255,255,255,0.12)');
        g.addColorStop(1, 'rgba(0,0,0,0.3)');
        q.fillStyle = g;
        q.fillRect(0, 0, w, h);
        const m = i % 4;
        if (m === 0)
          for (const y of [8, 11, 84, 87]) {
            q.fillStyle = hex(b);
            q.fillRect(1, y, w - 2, 1.2);
          }
        if (m === 1) {
          q.fillStyle = hex(b);
          q.fillRect(1.5, 14, w - 3, 58);
        }
        if (m === 2)
          for (const y of [10, 26, 74, 88]) {
            q.fillStyle = 'rgba(0,0,0,0.35)';
            q.fillRect(0, y, w, 2.4);
            q.fillStyle = 'rgba(255,255,255,0.18)';
            q.fillRect(0, y - 1, w, 1);
          }
        q.save();
        q.translate(w / 2, m === 1 ? 43 : 48);
        q.rotate(Math.PI / 2);
        text(t, 0, 3.6, Math.min(11, 74 / (t.length * 0.62)), m === 1 ? hex(a) : hex(b));
        q.restore();
        q.fillStyle = 'rgba(230,215,190,0.35)';
        q.fillRect(0, 0, w, 1);
        q.fillRect(0, h - 1, w, 1);
      })
    );
    // game boxes
    feld('muehle', (w, h) => {
      q.fillStyle = '#7a3b26';
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#ead9b0';
      q.fillRect(6, 6, w - 12, h - 12);
      q.strokeStyle = '#2d2019';
      q.lineWidth = 1.6;
      for (const e of [14, 24, 34]) q.strokeRect(e, e, w - 2 * e, h - 2 * e);
      q.beginPath();
      for (const [a, b, x, y] of [
        [48, 14, 48, 34],
        [48, 62, 48, 82],
        [14, 48, 34, 48],
        [62, 48, 82, 48],
      ]) {
        q.moveTo(a, b);
        q.lineTo(x, y);
      }
      q.stroke();
      for (const [x, y, s] of [
        [14, 14, 0],
        [48, 24, 1],
        [82, 48, 0],
        [34, 62, 1],
        [62, 34, 0],
        [24, 72, 1],
      ])
        kreis(x, y, 4.4, s ? '#f6efdc' : '#2a1d18');
    });
    feld('halma', (w, h) => {
      grund(w, h, '#2f5f8a', '#1f4566');
      text('HALMA', w / 2, 24, 19, '#f3e4b8');
      for (let i = 0; i < 9; i++) kreis(16 + i * 8, 44 + (i % 2) * 6, 3.6, ['#d8453a', '#f0c040', '#4f9a50'][i % 3], 5);
    });
    feld('wuerfel', (w, h) => {
      grund(w, h, '#b5432f', '#8c2f22');
      text('Würfelspiele', w / 2, 20, 13, '#fbeecb');
      for (const [x, y, a, n] of [
        [30, 42, -0.2, 5],
        [64, 40, 0.35, 3],
      ]) {
        q.save();
        q.translate(x, y);
        q.rotate(a);
        q.fillStyle = '#f7f1e0';
        q.fillRect(-11, -11, 22, 22);
        for (const [u, v] of [
          [0, 0],
          [-6, -6],
          [6, 6],
          [6, -6],
          [-6, 6],
        ].slice(0, n))
          kreis(u, v, 2.3, '#2a201c');
        q.restore();
      }
    });
    feld('puzzle', (w, h) => {
      grund(w, h, '#8fc0dc', '#dfe8c8');
      huegel(w, h, 38, 5, 0.07, 1, '#6f9a68');
      huegel(w, h, 48, 4, 0.05, 3, '#4d7a48');
      q.strokeStyle = 'rgba(40,40,40,0.35)';
      q.lineWidth = 0.8;
      for (let x = 12; x < w; x += 12) q.strokeRect(x, 0, 0.1, h);
      for (let y = 12; y < h; y += 12) q.strokeRect(0, y, w, 0.1);
      text('500 Teile', w - 26, 12, 10, '#22303a');
    });
    [
      ['Mühle und Dame', '#7a3b26', '#ead9b0'],
      ['HALMA', '#1f4566', '#f3e4b8'],
      ['Würfelspiele', '#8c2f22', '#fbeecb'],
      ['Puzzle · 500 Teile', '#3f6f52', '#f3eed8'],
    ].forEach(([t, a, b], i) =>
      feld('s' + i, (w, h) => {
        q.fillStyle = a;
        q.fillRect(0, 0, w, h);
        text(t, w / 2, 10.5, 9.5, b);
      })
    );
    feld('baro', (w, h) => {
      kreis(w / 2, h / 2, 32, '#efe8d6');
      q.strokeStyle = '#3a2a1c';
      q.lineWidth = 1;
      for (let i = 0; i < 40; i++) {
        const a = 2.2 + (i / 40) * 5,
          r = i % 5 ? 25 : 22;
        q.beginPath();
        q.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
        q.lineTo(w / 2 + Math.cos(a) * 28, h / 2 + Math.sin(a) * 28);
        q.stroke();
      }
      text('Regen', 17, 27, 7, '#3a2a1c', '');
      text('schön', 48, 27, 7, '#3a2a1c', '');
      q.strokeStyle = '#a5302a';
      q.lineWidth = 1.6;
      q.beginPath();
      q.moveTo(w / 2 - 6, h / 2 + 6);
      q.lineTo(w / 2 + 14, h / 2 - 17);
      q.stroke();
      kreis(w / 2, h / 2, 3, '#b08d57');
    });
    feld('wecker', (w, h) => {
      kreis(16, 16, 16, '#f4efe2');
      for (let i = 0; i < 12; i++)
        kreis(
          16 + Math.sin((i / 6) * Math.PI) * 12.5,
          16 - Math.cos((i / 6) * Math.PI) * 12.5,
          i % 3 ? 0.8 : 1.5,
          '#22201c'
        );
      q.strokeStyle = '#22201c';
      q.lineWidth = 1.7;
      q.beginPath();
      q.moveTo(16, 16);
      q.lineTo(10, 11);
      q.moveTo(16, 16);
      q.lineTo(18, 5.5);
      q.stroke();
    });
    // what the washhouse's mirror shows: the wall across from it – boards, the small window, the shelf with its towels
    feld('spiegel', (w, h) => {
      const b = w / 9.5;
      for (let i = 0; i < 10; i++) {
        const k = 0.82 + R() * 0.24;
        q.fillStyle = `rgb(${Math.round(182 * k)},${Math.round(138 * k)},${Math.round(94 * k)})`;
        q.fillRect(i * b, 0, b + 1, h);
        for (let j = 0; j < 3; j++)
          kreis(i * b + b * (0.25 + 0.5 * R()), R() * h, 0.9 + R() * 0.8, 'rgba(58,33,17,.55)');
        q.fillStyle = 'rgba(38,22,11,.6)';
        q.fillRect(i * b, 0, 1.1, h);
      }
      q.fillStyle = '#5d432b';
      q.fillRect(50, 12, 34, 26);
      q.fillStyle = '#dfe8ea';
      q.fillRect(53, 15, 28, 11);
      q.fillStyle = '#93a878';
      q.fillRect(53, 26, 28, 9);
      q.fillStyle = '#5d432b';
      q.fillRect(66, 13, 2.4, 24);
      q.fillStyle = 'rgba(28,16,8,.35)';
      q.fillRect(8, 64, 66, 4);
      q.fillStyle = '#7a5836';
      q.fillRect(8, 59, 66, 4.4);
      for (const [x, y, u, v, c] of [
        [13, 50, 19, 9, '#8fae9f'],
        [14, 45, 17, 5, '#e6e2d6'],
        [42, 46, 7, 13, '#cfd9d6'],
        [56, 49, 11, 10, '#c9b48c'],
      ]) {
        q.fillStyle = c;
        q.fillRect(x, y, u, v);
      }
      kreis(45.5, 42, 5, '#b7638f', 3.6);
      // (old silvering: a little paler, a sheen across it, darker towards the rim)
      q.fillStyle = 'rgba(206,222,228,.2)';
      q.fillRect(0, 0, w, h);
      for (const [a, b, k] of [
        [10, 26, 0.2],
        [32, 37, 0.16],
      ]) {
        q.fillStyle = `rgba(255,255,255,${k})`;
        q.beginPath();
        q.moveTo(a + 34, 0);
        q.lineTo(b + 34, 0);
        q.lineTo(b - 34, h);
        q.lineTo(a - 34, h);
        q.fill();
      }
      q.strokeStyle = 'rgba(30,26,22,.28)';
      q.lineWidth = 5;
      q.strokeRect(0, 0, w, h);
    });
    // a cucumber's leaf from above, its stalk's end at the middle, 58 % down: veins into the five lobes, blistered between them
    feld('gblatt', (w, h) => {
      q.fillStyle = '#4f7a36';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++)
        kreis(R() * w, R() * h, 0.7 + R() * 1.5, R() < 0.5 ? 'rgba(52,86,34,.32)' : 'rgba(120,158,78,.26)');
      const X = w / 2,
        Y = h * 0.583,
        ader = (x, y, a, l, b, c) => {
          q.strokeStyle = c;
          q.lineWidth = b;
          q.beginPath();
          q.moveTo(x, y);
          q.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l);
          q.stroke();
        };
      for (const a of [0, 1.1, -1.1, 2.15, -2.15])
        for (let i = 1; i < 6; i++)
          for (const e of [-1, 1])
            ader(
              X + Math.sin(a) * i * 8,
              Y - Math.cos(a) * i * 8,
              a + e * 0.85,
              13 - i * 1.4,
              0.8,
              'rgba(150,182,108,.55)'
            );
      for (const [a, l] of [
        [0, 52],
        [1.1, 42],
        [-1.1, 42],
        [2.15, 34],
        [-2.15, 34],
      ])
        ader(X, Y, a, l, 1.7, 'rgba(178,204,136,.9)');
    });
    // playing cards: ace, seven, king's frame, back
    for (const [k, t, s, col] of [
      ['k0', 'A', '♥', '#b5322a'],
      ['k1', '7', '♠', '#1d1d1b'],
      ['k2', '10', '♦', '#b5322a'],
    ])
      feld(k, (w, h) => {
        q.fillStyle = '#f7f3e8';
        q.fillRect(0, 0, w, h);
        text(t, 5, 9, 8, col);
        text(t, w - 5, h - 3, 8, col);
        text(s, w / 2, h / 2 + 6, 17, col, '');
      });
    feld('k3', (w, h) => {
      q.fillStyle = '#f7f3e8';
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#35608a';
      q.fillRect(2, 2, w - 4, h - 4);
      q.strokeStyle = 'rgba(247,243,232,0.6)';
      q.lineWidth = 0.7;
      for (let i = -h; i < w; i += 4) {
        q.beginPath();
        q.moveTo(i, 2);
        q.lineTo(i + h, h);
        q.moveTo(i + h, 2);
        q.lineTo(i, h);
        q.stroke();
      }
    });
    feld('zuend', (w, h) => {
      q.fillStyle = '#d9b23c';
      q.fillRect(0, 0, w, h);
      q.fillStyle = '#a5302a';
      q.fillRect(3, 3, w - 6, h - 6);
      text('Zündhölzer', w / 2, 12, 7, '#f7e6b8');
      kreis(w / 2, 18, 3, '#f0c040', 4.4);
    });
    feld('skala', (w, h) => {
      grund(w, h, '#f0d89a', '#d9b468');
      q.strokeStyle = '#4a2f1a';
      q.lineWidth = 0.8;
      for (const y of [9, 17, 25]) {
        q.strokeRect(5, y, w - 10, 0.1);
        for (let x = 7; x < w - 6; x += 5) q.strokeRect(x, y - (x % 2 ? 3 : 2), 0.1, 3);
      }
      for (const [t, x, y] of [
        ['Berlin', 18, 7],
        ['Prag', 48, 7],
        ['Wien', 76, 7],
        ['Suhl', 30, 15],
        ['Leipzig', 64, 15],
        ['Oslo', 20, 23],
        ['Rom', 52, 23],
        ['Paris', 80, 23],
      ])
        text(t, x, y, 5.5, '#4a2f1a', '');
      q.fillStyle = '#b5322a';
      q.fillRect(57, 2, 1.4, h - 4);
    });
    // a walking map: contour lines, the lake, paths
    feld('karte', (w, h) => {
      q.fillStyle = '#e3e6c8';
      q.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++)
        kreis(24 + R() * 110, 16 + R() * 80, 12 + R() * 16, 'rgba(120,160,90,0.32)', 9 + R() * 12, R() * 3);
      q.strokeStyle = 'rgba(150,100,50,0.55)';
      q.lineWidth = 0.7;
      for (const [cx, cy, n] of [
        [38, 30, 7],
        [116, 78, 8],
        [122, 22, 5],
      ])
        for (let i = 1; i <= n; i++) {
          q.beginPath();
          for (let t = 0; t <= 6.4; t += 0.25) {
            const r = i * 4.6 * (1 + 0.22 * Math.sin(t * 2 + cx) + 0.1 * Math.sin(t * 5));
            if (t) q.lineTo(cx + Math.cos(t) * r * 1.25, cy + Math.sin(t) * r);
            else q.moveTo(cx + Math.cos(t) * r * 1.25, cy + Math.sin(t) * r);
          }
          q.stroke();
        }
      kreis(66, 74, 19, '#8fb9d6', 9, -0.5);
      kreis(80, 64, 9, '#8fb9d6', 6, -0.8);
      q.strokeStyle = '#b5322a';
      q.lineWidth = 1.6;
      q.beginPath();
      q.moveTo(4, 96);
      q.quadraticCurveTo(40, 96, 52, 58);
      q.quadraticCurveTo(62, 26, 146, 44);
      q.stroke();
      q.strokeStyle = '#5f7fa8';
      q.lineWidth = 1.1;
      q.beginPath();
      q.moveTo(82, 60);
      q.quadraticCurveTo(100, 40, 96, 2);
      q.stroke();
      text('Wanderkarte', 40, 11, 9.5, '#33402a');
      q.strokeStyle = 'rgba(80,70,50,0.35)';
      q.lineWidth = 1;
      q.strokeRect(50, 0, 0.1, h);
      q.strokeRect(100, 0, 0.1, h);
      q.strokeRect(0, 55, w, 0.1);
    });
    // little pictures: a lake at dusk, a snowed-in hut, a fox, a child's drawing, mushrooms, birches, two on a bench seen from behind, a sailing boat
    feld('b0', (w, h) => {
      grund(w, h * 0.6, '#e9a56a', '#f6dfb0');
      huegel(w, h, 32, 5, 0.06, 0.4, '#7a7f86');
      huegel(w, h, 38, 3, 0.09, 2, '#4a5a4c');
      q.fillStyle = '#c9b08a';
      q.fillRect(0, 42, w, 22);
      for (let i = 0; i < 26; i++) {
        q.fillStyle = 'rgba(255,240,205,0.55)';
        q.fillRect(R() * w, 43 + R() * 20, 4 + R() * 12, 0.8);
      }
    });
    feld('b1', (w, h) => {
      grund(w, h, '#a9b9cf', '#eef2f6');
      huegel(w, h, 44, 4, 0.05, 1, '#f4f7fa');
      tannen(9, 40, 6, 5, '#3f544c', w);
      q.fillStyle = '#5a3d28';
      q.fillRect(34, 36, 20, 13);
      q.fillStyle = '#f8fbff';
      q.beginPath();
      q.moveTo(30, 38);
      q.lineTo(44, 25);
      q.lineTo(58, 38);
      q.fill();
      q.fillStyle = '#f0c25a';
      q.fillRect(41, 40, 5, 5);
    });
    feld('b2', (w, h) => {
      grund(w, h, '#dfe3c9', '#c9d0a2');
      kreis(42, 42, 16, '#c0622c', 10);
      kreis(26, 30, 8, '#c0622c', 7);
      for (const x of [21, 31]) {
        q.fillStyle = '#c0622c';
        q.beginPath();
        q.moveTo(x - 3.5, 27);
        q.lineTo(x, 17);
        q.lineTo(x + 3.5, 27);
        q.fill();
      }
      kreis(24, 34, 4, '#f3e6d2', 3);
      kreis(23, 29, 1, '#1c1614');
      kreis(62, 48, 11, '#c0622c', 5, -0.5);
      kreis(70, 43, 4, '#f3e6d2', 3);
      for (let i = 0; i < 40; i++) {
        q.strokeStyle = '#7f9150';
        q.lineWidth = 0.9;
        q.beginPath();
        const x = R() * w;
        q.moveTo(x, h);
        q.lineTo(x + R() * 6 - 3, h - 6 - R() * 9);
        q.stroke();
      }
    });
    feld('b3', (w, h) => {
      q.fillStyle = '#f6f2e6';
      q.fillRect(0, 0, w, h);
      q.lineWidth = 2;
      q.lineCap = 'round';
      q.strokeStyle = '#d8453a';
      q.strokeRect(28, 30, 22, 18);
      q.beginPath();
      q.moveTo(25, 31);
      q.lineTo(39, 16);
      q.lineTo(53, 31);
      q.stroke();
      q.strokeStyle = '#4f9a50';
      q.beginPath();
      for (let x = 3; x < 82; x += 4) {
        q.moveTo(x, 56);
        q.lineTo(x + 2, 49);
      }
      q.stroke();
      q.strokeStyle = '#e8b030';
      q.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.3;
        q.moveTo(70 + Math.cos(a) * 7, 13 + Math.sin(a) * 7);
        q.lineTo(70 + Math.cos(a) * 11, 13 + Math.sin(a) * 11);
      }
      q.stroke();
      kreis(70, 13, 5, '#f0c040');
      q.strokeStyle = '#3f6fb0';
      q.beginPath();
      q.moveTo(13, 49);
      q.lineTo(13, 38);
      q.moveTo(8, 42);
      q.lineTo(18, 42);
      q.stroke();
      kreis(13, 34, 4, '#f3c9a0');
    });
    feld('b4', (w, h) => {
      q.fillStyle = '#efe7d2';
      q.fillRect(0, 0, w, h);
      for (const [x, y, s, a, b] of [
        [24, 46, 1.2, '#a5402c', '#f2e8d2'],
        [46, 50, 0.9, '#8a5a34', '#eadbbc'],
        [64, 45, 1.1, '#d6a640', '#f3e9cf'],
      ]) {
        q.fillStyle = b;
        q.fillRect(x - 3 * s, y - 14 * s, 6 * s, 18 * s);
        q.fillStyle = a;
        q.beginPath();
        q.ellipse(x, y - 13 * s, 12 * s, 9 * s, 0, Math.PI, 2 * Math.PI);
        q.fill();
        kreis(x - 4 * s, y - 17 * s, 1.4 * s, '#f6eeda');
        kreis(x + 4 * s, y - 16 * s, 1.1 * s, '#f6eeda');
      }
      text('Fungi', w / 2, 62, 7, '#6b5b45', 'italic');
    });
    feld('b5', (w, h) => {
      grund(w, h, '#d9e2dc', '#c9cfa0');
      for (const x of [14, 27, 45, 58, 72]) {
        q.fillStyle = '#eceae2';
        q.fillRect(x - 2, 0, 4, h - 6);
        for (let i = 0; i < 9; i++) {
          q.fillStyle = '#3a3834';
          q.fillRect(x - 2 + R() * 2, R() * (h - 8), 1.6 + R(), 0.9);
        }
      }
      for (let i = 0; i < 120; i++) kreis(R() * w, R() * 24, 1.4, ['#b8c25a', '#d9c24a', '#8fa848'][i % 3]);
    });
    feld('b6', (w, h) => {
      grund(w, h * 0.62, '#d9d5cc', '#efece4');
      huegel(w, h, 36, 4, 0.05, 1.4, '#9c9890');
      q.fillStyle = '#b9b5ab';
      q.fillRect(0, 42, w, 22);
      q.fillStyle = '#3c3934';
      q.fillRect(24, 45, 36, 3);
      q.fillRect(26, 48, 2, 9);
      q.fillRect(56, 48, 2, 9);
      q.fillRect(24, 37, 36, 2);
      for (const [x, c1] of [
        [36, '#5a564e'],
        [48, '#77726a'],
      ]) {
        kreis(x, 40, 5, c1, 7);
        kreis(x, 30, 3.4, '#4a453e');
      }
    });
    feld('b7', (w, h) => {
      grund(w, h * 0.6, '#7fb2d6', '#dcebf2');
      q.fillStyle = '#3f7ea0';
      q.fillRect(0, 38, w, 26);
      for (let i = 0; i < 22; i++) {
        q.fillStyle = 'rgba(235,245,250,0.5)';
        q.fillRect(R() * w, 39 + R() * 24, 3 + R() * 9, 0.8);
      }
      q.fillStyle = '#f7f4ea';
      q.beginPath();
      q.moveTo(42, 8);
      q.lineTo(42, 40);
      q.lineTo(24, 40);
      q.fill();
      q.fillStyle = '#c8453a';
      q.beginPath();
      q.moveTo(45, 13);
      q.lineTo(45, 40);
      q.lineTo(58, 40);
      q.fill();
      q.fillStyle = '#6a4326';
      q.beginPath();
      q.moveTo(22, 42);
      q.lineTo(62, 42);
      q.lineTo(56, 48);
      q.lineTo(28, 48);
      q.fill();
    });
    feld('rezept', (w, h) => {
      q.fillStyle = '#f3ead2';
      q.fillRect(0, 0, w, h);
      text('Apfelkuchen', w / 2, 13, 10, '#4a2f6a', 'italic');
      q.fillStyle = 'rgba(50,50,110,0.6)';
      for (let i = 0; i < 9; i++) q.fillRect(6, 22 + i * 7, 26 + R() * 24, 1.2);
      kreis(47, 70, 7, 'rgba(150,90,40,0.18)');
    });
    feld('raetsel', (w, h) => {
      q.fillStyle = '#f0ece0';
      q.fillRect(0, 0, w, h);
      text('Rätsel', 26, 15, 13, '#a5302a');
      const s = 8;
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 10; j++) {
          const sw = R() < 0.24;
          q.fillStyle = sw ? '#23211e' : '#fbf8f0';
          q.fillRect(8 + i * s, 22 + j * s, s - 0.8, s - 0.8);
          if (!sw && R() < 0.4)
            text('ABEGILNORST'[Math.floor(R() * 11)], 8 + i * s + 3.6, 22 + j * s + 6.2, 6.5, '#2f3f8a', '');
        }
    });
    feld('platte', (w, h) => {
      grund(w, h, '#d9a24a', '#a5522c');
      kreis(50, 56, 34, '#2a1f1a');
      kreis(50, 56, 12, '#e9d8b0');
      kreis(50, 56, 2, '#2a1f1a');
      text('Tanzmusik', 50, 15, 14, '#3a1f14');
    });
    feld('heft', (w, h) => {
      grund(w, h, '#a8c890', '#5f8f4f');
      text('Mein Garten', w / 2, 16, 11, '#fbf8ea');
      for (let i = 0; i < 14; i++) {
        const x = 8 + R() * 62,
          y = 44 + R() * 52,
          r = 4 + R() * 4,
          k = ['#e0503f', '#f0b040', '#f4f0e6', '#b85a9a'][i % 4];
        for (let a = 0; a < 6; a++)
          kreis(x + Math.cos(a * 1.05) * r * 0.7, y + Math.sin(a * 1.05) * r * 0.7, r * 0.5, k);
        kreis(x, y, r * 0.4, '#f3cf4a');
      }
    });
    ETIKETT.forEach((t, i) =>
      feld('e' + i, (w, h) => {
        q.fillStyle = '#f4ecd6';
        q.fillRect(0, 0, w, h);
        q.strokeStyle = i % 2 ? '#3f5f8f' : '#a5402f';
        q.lineWidth = 1.2;
        q.strokeRect(2, 2, w - 4, h - 4);
        text(t, w / 2, 16, Math.min(13, 60 / (t.length * 0.62)), '#2a2622', 'italic');
      })
    );
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    druckM = plain({ map: t, roughness: 0.72 });
    druckM.name = 'haus1-druck';
    return druckM;
  }
  const aufDruck = (geo, k) => HAUS1.aufFeld(geo, k, DN_, DR);
  // a printed piece as a flat picture: w × h, its middle at x, y, z, turned as o says (ry: which way it looks, rx −90°: lying)
  const blatt = (g, k, w, h, x, y, z, o = {}) =>
    put(g, aufDruck(new THREE.PlaneGeometry(w, h), k), druck(), x, y, z, Object.assign({ cast: false }, o));
  const liegt = (g, k, w, h, x, y, z, grad = 0) =>
    blatt(g, k, w, h, x, y, z, { rx: -Math.PI / 2, rz: (grad * Math.PI) / 180 });

  // ---------------- soft shadows where things stand, lie and hang ----------------
  // One small picture: four strengths of a shadow that fades to nothing over a quarter circle. A shadow under a box is its corners, its edges
  // and its middle; one along a wall is an edge. They lie 2 mm before the surface, all of them one mesh.
  const ST = [0.62, 0.44, 0.3, 0.18];
  let schM = null;
  function schattenM() {
    if (schM) return schM;
    const n = 64,
      d = new Uint8Array(4 * n * n * 4);
    for (let y = 0; y < 2 * n; y++)
      for (let x = 0; x < 2 * n; x++) {
        const s = ST[(y < n ? 0 : 2) + (x < n ? 0 : 1)],
          u = ((x % n) - 1.5) / (n - 3),
          v = ((y % n) - 1.5) / (n - 3),
          t = Math.max(0, 1 - Math.hypot(Math.max(0, u), Math.max(0, v))),
          i = (y * 2 * n + x) * 4;
        d[i] = 26;
        d[i + 1] = 17;
        d[i + 2] = 11;
        d[i + 3] = 255 * s * Math.pow(t, 1.7);
      }
    const t = new THREE.DataTexture(d, 2 * n, 2 * n, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    schM = plain({ map: t, transparent: true, depthWrite: false, roughness: 1 });
    schM.polygonOffset = true;
    schM.polygonOffsetFactor = -1;
    schM.polygonOffsetUnits = -1;
    schM.name = 'haus1-schatten';
    return schM;
  }
  // rectangles [p0, p1, q0, q1, u0, u1, v0, v1] in the plane of the surface; at(p, q) → [x, y, z], n: its normal [x, y, z]
  function schattenTeile(g, L, at, n, st) {
    const p = [],
      nn = [],
      uv = [],
      ix = [],
      e = 1.5 / 64,
      k = 1 - 3 / 64,
      ou = st % 2 ? 0.5 : 0,
      ov = st > 1 ? 0.5 : 0,
      nv = V(...n);
    for (const [p0, p1, q0, q1, u0, u1, v0, v1] of L) {
      if (p1 - p0 < 1e-4 || q1 - q0 < 1e-4) continue;
      const i = p.length / 3;
      for (const [a, b, u, v] of [
        [p0, q0, u0, v0],
        [p1, q0, u1, v0],
        [p1, q1, u1, v1],
        [p0, q1, u0, v1],
      ]) {
        const c = V(...at(a, b));
        p.push(c.x, c.y, c.z);
        nn.push(nv.x, nv.y, nv.z);
        uv.push(ou + (e + u * k) / 2, ov + (e + v * k) / 2);
      }
      ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    if (!ix.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // (the first triangle tells which way round it is)
    const a = new THREE.Vector3(...p.slice(0, 3)),
      b = new THREE.Vector3(...p.slice(3, 6)).sub(a),
      c = new THREE.Vector3(...p.slice(6, 9)).sub(a);
    if (b.cross(c).dot(nv) < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    geo.setIndex(ix);
    const me = new THREE.Mesh(geo, schattenM());
    me.castShadow = me.receiveShadow = false;
    me.renderOrder = 1;
    g.add(me);
  }
  const kasten = (p0, p1, q0, q1, m, i = 0) => {
    // (i: the full shadow begins so far inside)
    const a = p0 + i,
      b = p1 - i,
      c = q0 + i,
      d = q1 - i;
    return [
      [a, b, c, d, 0, 0, 0, 0],
      [b, b + m, c, d, 0, 1, 0, 0],
      [a - m, a, c, d, 1, 0, 0, 0],
      [a, b, d, d + m, 0, 0, 0, 1],
      [a, b, c - m, c, 0, 0, 1, 0],
      [b, b + m, d, d + m, 0, 1, 0, 1],
      [a - m, a, d, d + m, 1, 0, 0, 1],
      [b, b + m, c - m, c, 0, 1, 1, 0],
      [a - m, a, c - m, c, 1, 0, 1, 0],
    ];
  };
  // the room a shadow stays in: rectangles [x0, x1, y0, y1] on the floor (a room round a corner has two), its floor and ceiling; whatever reaches
  // out of it is cut off – a shadow under a cupboard must not come out of the wall behind it
  let RAUM = null;
  const imRaum = (R, z0, z1, fn) => {
    const alt = RAUM;
    RAUM = { R, z0, z1 };
    fn();
    RAUM = alt;
  };
  // the pieces L [p0, p1, q0, q1, u0, u1, v0, v1] cut to p between a0 and a1, q between b0 and b1
  const schneide = (L, a0, a1, b0, b1) =>
    L.map(([p0, p1, q0, q1, u0, u1, v0, v1]) => {
      const P0 = Math.max(p0, a0),
        P1 = Math.min(p1, a1),
        Q0 = Math.max(q0, b0),
        Q1 = Math.min(q1, b1);
      if (P1 - P0 < 1e-4 || Q1 - Q0 < 1e-4) return [0, 0, 0, 0, 0, 0, 0, 0];
      const u = p => u0 + ((u1 - u0) * (p - p0)) / (p1 - p0),
        v = q => v0 + ((v1 - v0) * (q - q0)) / (q1 - q0);
      return [P0, P1, Q0, Q1, u(P0), u(P1), v(Q0), v(Q1)];
    });
  // of the room's rectangles the one that takes most of x0 … x1, y0 … y1
  const teilRaum = (x0, x1, y0, y1) => {
    let best = null,
      f = -1;
    for (const r of RAUM.R) {
      const a =
        Math.max(0, Math.min(x1, r[1]) - Math.max(x0, r[0])) * Math.max(0, Math.min(y1, r[3]) - Math.max(y0, r[2]));
      if (a > f) {
        f = a;
        best = r;
      }
    }
    return best;
  };
  // under something on the floor (or a table) at the height z: x0 … x1, y0 … y1, fading over m; st 0 (dark) … 3 (faint)
  const amBoden = (g, x0, x1, y0, y1, z, m = 0.12, st = 1, i = 0.02) => {
    const L = kasten(x0, x1, y0, y1, m, Math.min(i, (x1 - x0) / 2.2, (y1 - y0) / 2.2));
    schattenTeile(g, RAUM ? schneide(L, ...teilRaum(x0, x1, y0, y1)) : L, (a, b) => [a, b, z + 0.002], [0, 0, 1], st);
  };
  const rund = (g, x, y, r, z, m = 0.06, st = 1) =>
    amBoden(g, x - r * 0.62, x + r * 0.62, y - r * 0.62, y + r * 0.62, z, r * 0.38 + m, st, 0);
  // on a wall: an 'x' wall runs along x at y = c (its room side towards dir ±1), a 'y' wall along y at x = c. Behind a thing …
  const anWand = (g, run, c, dir, a0, a1, z0, z1, m = 0.08, st = 2, i = 0.02) => {
    let L = kasten(a0, a1, z0, z1, m, Math.min(i, (a1 - a0) / 2.2, (z1 - z0) / 2.2));
    if (RAUM) {
      const r = run === 'x' ? teilRaum(a0, a1, c - 0.1, c + 0.1) : teilRaum(c - 0.1, c + 0.1, a0, a1);
      L = schneide(L, ...(run === 'x' ? r.slice(0, 2) : r.slice(2)), RAUM.z0, RAUM.z1);
    }
    schattenTeile(
      g,
      L,
      (a, b) => (run === 'x' ? [a, c + dir * 0.002, b] : [c + dir * 0.002, a, b]),
      run === 'x' ? [0, dir, 0] : [dir, 0, 0],
      st
    );
  };
  // … or along an edge: dark at z0, gone at z1 (z1 below z0: from above downwards)
  const wandKante = (g, run, c, dir, a0, a1, z0, z1, st = 2) =>
    schattenTeile(
      g,
      [z1 > z0 ? [a0, a1, z0, z1, 0, 0, 0, 1] : [a0, a1, z1, z0, 0, 0, 1, 0]],
      (a, b) => (run === 'x' ? [a, c + dir * 0.002, b] : [c + dir * 0.002, a, b]),
      run === 'x' ? [0, dir, 0] : [dir, 0, 0],
      st
    );
  // … upright in a corner: dark at a0, gone at a1
  const wandEcke = (g, run, c, dir, a0, a1, z0, z1, st = 2) =>
    schattenTeile(
      g,
      [a1 > a0 ? [a0, a1, z0, z1, 0, 1, 0, 0] : [a1, a0, z0, z1, 1, 0, 0, 0]],
      (a, b) => (run === 'x' ? [a, c + dir * 0.002, b] : [c + dir * 0.002, a, b]),
      run === 'x' ? [0, dir, 0] : [dir, 0, 0],
      st
    );
  // … on the floor or the ceiling along a wall: dark at p0, gone at p1
  const bodenKante = (g, run, a0, a1, p0, p1, z, st = 2, unten = false) =>
    schattenTeile(
      g,
      [p1 > p0 ? [a0, a1, p0, p1, 0, 0, 0, 1] : [a0, a1, p1, p0, 0, 0, 1, 0]],
      (a, b) => (run === 'x' ? [a, b, z + (unten ? -0.002 : 0.002)] : [b, a, z + (unten ? -0.002 : 0.002)]),
      [0, 0, unten ? -1 : 1],
      st
    );

  // ---------------- books and games ----------------
  // one book standing at 0, 0, 0: its back looks to +x (d deep behind it), t thick along y, h high; i: which one
  function einBuch(g, i, t, h, d) {
    const [, c] = RUECKEN[i % RUECKEN.length],
      m = F(c, 0.75),
      p = F(i % 3 ? 0xe9dfc6 : 0xddcfae, 0.95),
      c2 = 0.0022;
    gB(g, -d, 0, -t / 2, -t / 2 + c2, 0, h, m, N);
    gB(g, -d, 0, t / 2 - c2, t / 2, 0, h, m, N);
    gB(g, -0.003, -0.0004, -t / 2 + c2, t / 2 - c2, 0, h, m, N);
    gB(g, -d + 0.003, -0.003, -t / 2 + c2, t / 2 - c2, 0.003, h - 0.0035, p, N);
    blatt(g, 'r' + (i % RUECKEN.length), t, h, 0.0004, 0, h / 2, { ry: Math.PI / 2 });
  }
  // a row of books on a board, their backs towards `grad` (0: +x): from a0 to a1 along the board, the last ones leaning; at(a) gives the place
  // on the board of the backs' line; → where the row ends
  function buecher(g, at, a0, a1, grad, hmax, R, o = {}) {
    let a = a0,
      n = o.von ?? Math.floor(R() * 30);
    const voll = a1 - (o.frei ?? 0.1);
    while (a < voll) {
      const i = n++ % RUECKEN.length,
        band = i >= 24 && i <= 26,
        t = band ? 0.034 : R.r(0.016, 0.044),
        h = Math.min(hmax, band ? 0.225 : R.r(0.165, 0.275)),
        d = Math.min(o.tief ?? 0.2, band ? 0.15 : h * R.r(0.62, 0.72));
      if (a + t > voll) break;
      const [x, y, z] = at(a + t / 2);
      hier(g, x, y, z, grad, q => {
        const w = new THREE.Group();
        w.position.x = -R() * 0.012;
        q.add(w);
        einBuch(w, i, t, h, d);
      });
      a += t + 0.0008;
    }
    // the last one leans against the others: its foot a little away, its head at the row
    if (o.lehnt !== false && a + 0.09 < a1) {
      const h = Math.min(hmax, 0.21),
        t = 0.022,
        w = 0.2,
        [x, y, z] = at(a + Math.sin(w) * h);
      hier(g, x, y, z, grad, q => {
        const k = new THREE.Group();
        // (it stands on the edge of its cover: raised by half its thickness)
        k.position.y = (t / 2) * Math.sin(w);
        k.rotation.x = -w * (o.seite ?? 1);
        q.add(k);
        einBuch(k, n++ % RUECKEN.length, t, h, 0.145);
      });
      a += Math.sin(w) * h + t;
    }
    return a;
  }
  // books lying on each other at 0, 0, 0, their backs to +x, each turned a little; → the height of the pile
  function stapel(g, liste, R) {
    let z = 0;
    for (const [i, t, h, d] of liste) {
      hier(g, 0, 0, z + t / 2, (R() - 0.5) * 16, q => {
        const k = new THREE.Group();
        k.rotation.x = Math.PI / 2;
        k.position.copy(V(d / 2, h / 2, 0));
        q.add(k);
        einBuch(k, i, t, h, d);
      });
      z += t + 0.0004;
    }
    return z;
  }
  // a flat box of a game: its lid's picture k up, its long side to +x with the name s; w along y, d along x
  function spiel(g, k, s, w, d, h, farbe) {
    gB(g, -d, 0, -w / 2, w / 2, 0, h, F(farbe, 0.75), N);
    blatt(g, k, w, d, -d / 2, 0, h + 0.0005, { rx: -Math.PI / 2, rz: Math.PI / 2 });
    blatt(g, s, w, h, 0.0006, 0, h / 2, { ry: Math.PI / 2 });
  }
  // ---------------- frames on a wall ----------------
  // a small picture k in a frame on a wall: an 'x' wall at y = c or a 'y' wall at x = c, the room towards dir; a: its middle, z; w × h; pp: a mount
  function rahmen(g, run, c, dir, a, z, w, h, k, m, o = {}) {
    const f = o.f ?? 0.014,
      t = o.t ?? 0.016,
      pp = o.pp ?? 0,
      W = w + 2 * pp,
      H = h + 2 * pp,
      b = (p0, p1, q0, q1, t0, t1, mm) =>
        run === 'x'
          ? gB(g, p0, p1, Math.min(c + dir * t0, c + dir * t1), Math.max(c + dir * t0, c + dir * t1), q0, q1, mm, N)
          : gB(g, Math.min(c + dir * t0, c + dir * t1), Math.max(c + dir * t0, c + dir * t1), p0, p1, q0, q1, mm, N);
    b(a - W / 2 - f, a + W / 2 + f, z - H / 2 - f, z - H / 2, 0.002, t, m);
    b(a - W / 2 - f, a + W / 2 + f, z + H / 2, z + H / 2 + f, 0.002, t, m);
    b(a - W / 2 - f, a - W / 2, z - H / 2, z + H / 2, 0.002, t, m);
    b(a + W / 2, a + W / 2 + f, z - H / 2, z + H / 2, 0.002, t, m);
    b(a - W / 2, a + W / 2, z - H / 2, z + H / 2, 0.002, t * 0.5, F(0xf1ebdd, 0.9));
    const q = c + dir * (t * 0.5 + 0.0008);
    blatt(g, k, w, h, run === 'x' ? a : q, run === 'x' ? q : a, z, {
      ry: FACE[(dir > 0 ? '+' : '-') + (run === 'x' ? 'y' : 'x')],
    });
    anWand(g, run, c, dir, a - W / 2 - f, a + W / 2 + f, z - H / 2 - f - 0.012, z + H / 2 + f - 0.012, 0.03, 2, 0.01);
  }
  // ---------------- flowers in a jug ----------------
  function bluete(g, p, r, art, R, neig, az) {
    const G = new THREE.Group();
    G.position.copy(V(...p));
    G.rotation.order = 'YXZ';
    G.rotation.y = az;
    G.rotation.x = neig;
    g.add(G);
    const B = (n, m, l, w, a0, z = 0) => {
      for (let i = 0; i < n; i++) leaf(G, 0, 0, z, l / 0.98, (i / n) * 6.283 + a0, 1.25 + R() * 0.22 - w, m);
    };
    if (art === 'margerite') {
      B(11, F(0xf6f3ea, 0.8, 0, true), r, 0, 0);
      kugel(G, 0, 0, 0.002, r * 0.3, F(0xe0ab2e, 0.9), [1, 0.5, 1], 7);
    } else if (art === 'cosmea') {
      B(8, F(0xd77fa6, 0.8, 0, true), r * 1.05, 0.12, 0.2);
      kugel(G, 0, 0, 0.002, r * 0.2, F(0xd9a531, 0.9), [1, 0.6, 1], 6);
    } else if (art === 'ringel') {
      B(12, F(0xe58a2c, 0.8, 0, true), r, 0.05, 0);
      B(10, F(0xf0a83a, 0.8, 0, true), r * 0.72, 0.42, 0.3, 0.003);
      kugel(G, 0, 0, 0.004, r * 0.26, F(0x9c5a1e, 0.9), [1, 0.6, 1], 6);
    } else if (art === 'korn') {
      B(9, F(0x4666b8, 0.8, 0, true), r * 0.9, 0.35, 0);
      B(6, F(0x3a4f9a, 0.8, 0, true), r * 0.5, 0.8, 0.4, 0.002);
    } else if (art === 'mohn') {
      B(5, F(0xc93a2c, 0.75, 0, true), r * 1.15, 0.45, 0.5);
      kugel(G, 0, 0, 0.006, r * 0.24, F(0x2b2a22, 0.9), [1, 1, 1], 6);
    }
  }
  // a bunch: stems from a mouth of radius rm at 0, 0, 0, h high, spread out; what grows in it: garden flowers, lavender, grasses
  function strauss(g, h, rm, breite, n, seed, arten = ['margerite', 'cosmea', 'ringel', 'korn', 'margerite', 'mohn']) {
    const R = rng(seed),
      gr = F(0x5f7d3c, 0.85),
      gl = F(0x6b8a45, 0.85, 0, true);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + R() * 0.5,
        q = Math.sqrt((i + 0.4) / n),
        l = h * (1.06 - 0.34 * q + (R() - 0.5) * 0.14),
        x = Math.cos(a) * q * breite,
        y = Math.sin(a) * q * breite,
        p0 = [Math.cos(a) * rm * 0.6 * q, Math.sin(a) * rm * 0.6 * q, -h * 0.25],
        p1 = [x, y, l];
      draht(g, [p0, [p0[0] + (x - p0[0]) * 0.35, p0[1] + (y - p0[1]) * 0.35, l * 0.5], p1], 0.0015, gr, 5, 3);
      const neig = 0.25 + q * 0.75,
        az = a + Math.PI / 2,
        k = i % 8;
      if (k === 6) {
        // lavender: a spike
        for (let j = 0; j < 6; j++)
          kugel(
            g,
            x,
            y,
            l - 0.02 + j * 0.0085,
            0.0052 - j * 0.0004,
            F(j % 2 ? 0x7d6bb0 : 0x6a5a9c, 0.9),
            [1, 0.9, 1],
            5
          );
      } else if (k === 7) {
        // a grass: a drooping ear
        for (let j = 0; j < 7; j++)
          kugel(
            g,
            x + Math.cos(a) * j * 0.005,
            y + Math.sin(a) * j * 0.005,
            l + 0.012 + j * 0.008 - j * j * 0.0009,
            0.0034,
            F(0xc9b478, 0.95),
            [1, 1.6, 1],
            4
          );
      } else bluete(g, p1, 0.026 + R() * 0.012, arten[i % arten.length], R, neig, az);
      if (i % 2 === 0) {
        const t = 0.45 + R() * 0.3;
        leaf(
          g,
          p0[0] + (x - p0[0]) * t,
          p0[1] + (y - p0[1]) * t,
          l * t,
          0.055 + R() * 0.02,
          az + (R() - 0.5),
          0.8 + R() * 0.5,
          gl
        );
      }
    }
    // greenery close to the mouth
    for (let i = 0; i < 9; i++)
      leaf(
        g,
        Math.cos(i * 0.7) * rm * 0.6,
        Math.sin(i * 0.7) * rm * 0.6,
        0,
        0.07 + R() * 0.03,
        i * 0.7 + Math.PI / 2,
        0.7 + R() * 0.45,
        gl
      );
  }
  // ---------------- what grows in the pots indoors ----------------
  // foot of the plant at 0, 0, 0 (the soil), r about its half width: basilikum (pairs of full leaves), petersilie (curly heads on many stems),
  // schnittlauch (thin blades), lilie (a spider plant: long striped leaves that arch over)
  // (wand: how far it is to a wall at +x – leaves that way stay shorter)
  function kraut(g, r, art, seed, wand = 9) {
    const R = rng(seed * 53 + 11),
      m1 = F(0x55833a, 0.8, 0, true),
      m2 = F(0x6f9c4a, 0.8, 0, true),
      st = F(0x7d9a55, 0.85);
    if (art === 'schnittlauch') {
      for (let i = 0; i < 46; i++) {
        const a = R() * 6.28,
          q = Math.sqrt(R()) * r * 0.42,
          w = q * 0.8 + R() * r * 0.35,
          l = r * (1.9 + R() * 0.9),
          p = [Math.cos(a) * q, Math.sin(a) * q, 0],
          e = [Math.cos(a) * (q + w * 0.4), Math.sin(a) * (q + w * 0.4), l * 0.62],
          f = [Math.cos(a) * (q + w), Math.sin(a) * (q + w), l * (i % 6 ? 1 : 0.7)];
        stab(g, p, e, 0.0014, i % 3 ? F(0x4f7f3a, 0.8) : F(0x6b9648, 0.8), 3, 0.0013, N);
        stab(g, e, f, 0.0013, i % 3 ? F(0x4f7f3a, 0.8) : F(0x6b9648, 0.8), 3, 0.0005, N);
      }
      return;
    }
    if (art === 'lilie') {
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4 + R() * 0.4,
          l = Math.min(r * (1.5 + R() * 0.9), wand / Math.max(0.05, Math.cos(a))),
          hoch = r * (0.75 + R() * 0.7),
          fall = 0.5 + R() * 0.6,
          b = 0.0085 + R() * 0.003,
          c = Math.cos(a),
          s = Math.sin(a),
          P = b2 => (u, v) => {
            const x = l * (v * 0.35 + v * v * 0.65),
              z = hoch * Math.sin(Math.min(1, v * 1.15) * 2.1) * (1 - 0.1 * v) - fall * r * v * v * v,
              w = (u - 0.5) * 2 * b2 * Math.sin(Math.min(1, 0.18 + v * 0.95) * Math.PI) ** 0.7;
            return [c * x - s * w, s * x + c * w, z + Math.abs(u - 0.5) * 0.004];
          };
        HS.netz(g, HS.flaeche(2, 7, P(b)), i % 2 ? m1 : F(0x5f8f45, 0.8, 0, true));
        HS.netz(
          g,
          HS.flaeche(1, 7, (u, v) => {
            const q = P(b * 0.4)(u, v);
            return [q[0], q[1], q[2] + 0.0008];
          }),
          F(0xdfe6bd, 0.8, 0, true)
        );
      }
      return;
    }
    const n = art === 'petersilie' ? 26 : 13;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + R() * 0.7,
        q = Math.sqrt((i + 0.5) / n),
        l = r * (art === 'petersilie' ? 1.15 : 1.35) * (1.1 - 0.35 * q + R() * 0.25),
        e = [Math.cos(a) * q * r * 0.95, Math.sin(a) * q * r * 0.95, l],
        p = [Math.cos(a) * r * 0.22 * q, Math.sin(a) * r * 0.22 * q, 0];
      draht(g, [p, [(p[0] + e[0]) * 0.42, (p[1] + e[1]) * 0.42, l * 0.55], e], 0.0013, st, 4, 3);
      if (art === 'petersilie')
        for (let j = 0; j < 9; j++) {
          const b = j * 2.4,
            w = r * (0.1 + 0.16 * R());
          leaf(
            g,
            e[0] + Math.cos(b) * w,
            e[1] + Math.sin(b) * w,
            e[2] - 0.004 + R() * r * 0.16,
            r * (0.24 + R() * 0.12),
            b + Math.PI / 2,
            0.7 + R() * 0.8,
            j % 3 ? m1 : m2
          );
        }
      else
        for (let k = 0; k < 4; k++) {
          const t = 0.4 + k * 0.2,
            x = p[0] + (e[0] - p[0]) * t,
            y = p[1] + (e[1] - p[1]) * t,
            z = l * t,
            w = r * (0.62 - 0.1 * k) * (0.85 + R() * 0.3);
          for (const s of [0, Math.PI])
            leaf(g, x, y, z, w, a + k * 1.57 + s, 1.0 + R() * 0.35 - k * 0.12, k > 1 ? m2 : m1);
        }
    }
  }
  // a pot of clay on its saucer with such a plant, its foot at 0, 0, 0
  function topf(g, r, h, art, seed, m = KM.terracotta, wand = 9) {
    HD.untersetzer(g, r * 0.95);
    const z = pot(g, 0, 0, 0.006, r, h, m);
    zyl(g, 0, 0, z - 0.012, z + 0.001, r * 0.88, HD.ERDE, 14);
    hier(g, 0, 0, z, 0, q => kraut(q, r * (art === 'lilie' ? 1.5 : 1.25), art, seed, wand));
  }
  // a teapot of porcelain: its foot at 0, 0, 0, the spout to +x
  function teekanne(g, m, s = 1) {
    const K = new THREE.Group();
    K.scale.setScalar(s);
    g.add(K);
    put(
      K,
      lathe(
        [
          [0, 0],
          [0.036, 0],
          [0.04, 0.005],
          [0.066, 0.03],
          [0.074, 0.056],
          [0.066, 0.084],
          [0.046, 0.102],
          [0.034, 0.106],
        ],
        26
      ),
      m,
      0,
      0,
      0,
      N
    );
    put(
      K,
      lathe(
        [
          [0.038, 0.105],
          [0.039, 0.109],
          [0.026, 0.118],
          [0.008, 0.122],
          [0.006, 0.127],
          [0.011, 0.133],
          [0.008, 0.139],
          [0, 0.14],
        ],
        22
      ),
      m,
      0,
      0,
      0,
      N
    );
    // the spout, narrower towards its lip
    const L = [
      [0.058, 0.036, 0.0165],
      [0.082, 0.05, 0.0135],
      [0.098, 0.074, 0.0105],
      [0.107, 0.098, 0.0085],
      [0.118, 0.108, 0.0088],
    ];
    for (let i = 0; i + 1 < L.length; i++)
      stab(K, [L[i][0], 0, L[i][1]], [L[i + 1][0], 0, L[i + 1][1]], L[i][2], m, 10, L[i + 1][2], N);
    for (const [x, z, r] of L.slice(1, 4)) kugel(K, x, 0, z, r * 1.01, m, [1, 1, 1], 10);
    draht(
      K,
      [
        [-0.05, 0, 0.09],
        [-0.092, 0, 0.1],
        [-0.112, 0, 0.074],
        [-0.1, 0, 0.044],
        [-0.066, 0, 0.032],
      ],
      0.0062,
      m,
      18,
      7
    );
  }
  // an enamel jug with a spout, a handle and a dark rim; its foot at 0, 0, 0, the spout to +x
  function kanne(g, m, h = 0.2, r = 0.062, rand = F(0x24303c, 0.35, 0.1)) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [r * 0.86, 0],
          [r * 0.9, 0.006],
          [r, h * 0.34],
          [r * 0.86, h * 0.68],
          [r * 0.66, h * 0.86],
          [r * 0.76, h],
          [r * 0.7, h - 0.003],
          [r * 0.6, h * 0.86],
          [r * 0.6, h * 0.7],
          [0, h * 0.7],
        ],
        22
      ),
      m,
      0,
      0,
      0,
      N
    );
    put(g, new THREE.TorusGeometry(r * 0.75, 0.0026, 5, 24), rand, 0, 0, h, { rx: Math.PI / 2, cast: false });
    const s = new THREE.ConeGeometry(r * 0.34, r * 0.6, 8, 1, true);
    put(g, s, m, r * 0.72, 0, h - r * 0.16, { rz: Math.PI * 0.8, s: [1, 1, 0.8], cast: false });
    draht(
      g,
      [
        [-r * 0.7, 0, h * 0.93],
        [-r * 1.35, 0, h * 0.95],
        [-r * 1.62, 0, h * 0.7],
        [-r * 1.4, 0, h * 0.42],
        [-r * 0.95, 0, h * 0.34],
      ],
      0.0058,
      m,
      16,
      6
    );
  }
  // a jar with something in it, a lid and a label towards +x
  function glas(g, r, h, inhalt, etikett, deckel = MAT.brass, voll = 0.72) {
    put(g, new THREE.CylinderGeometry(r * 0.92, r * 0.92, h * voll, 12), inhalt, 0, 0, (h * voll) / 2 + 0.003, N);
    put(g, new THREE.CylinderGeometry(r, r, h, 14, 1, true), KM.glassJar, 0, 0, h / 2, N);
    zyl(g, 0, 0, h * 0.97, h * 1.07, r * 1.03, deckel, 14);
    if (etikett !== null && etikett !== undefined) {
      const w = Math.min(r * 1.5, 0.07),
        geo = new THREE.CylinderGeometry(r * 1.012, r * 1.012, w * 0.5, 6, 1, true, -w / r / 2 + Math.PI / 2, w / r);
      put(g, aufDruck(geo, 'e' + etikett), druck(), 0, 0, h * 0.45, N);
    }
  }
  // a cooking spoon hanging from its end at 0, 0, 0 (the wall behind at x = 0)
  function loeffel(g, l = 0.28, m = HD.STIEL, art = 'loeffel') {
    stab(g, [0.012, 0, -0.004], [0.014, 0, -l * 0.74], 0.0045, m, 6, 0.0055, N);
    if (art === 'loeffel') kugel(g, 0.015, 0, -l * 0.87, l * 0.13, m, [0.3, 1.2, 0.72], 10);
    else if (art === 'kelle') {
      put(g, new THREE.SphereGeometry(0.038, 14, 7, 0, 6.3, 1.57, 1.57), m, 0.038, 0, -l * 0.8, N);
    } else if (art === 'wender') gB(g, 0.012, 0.015, -0.034, 0.034, -l, -l * 0.7, m, N);
    else if (art === 'besen')
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI;
        draht(
          g,
          [
            [0.014, 0, -l * 0.6],
            [0.014 + Math.cos(a) * 0.026, Math.sin(a) * 0.026, -l * 0.84],
            [0.014, 0, -l],
            [0.014 - Math.cos(a) * 0.026, -Math.sin(a) * 0.026, -l * 0.84],
            [0.014, 0, -l * 0.6],
          ],
          0.0009,
          HD.STAHL,
          14,
          3
        );
      }
    put(g, new THREE.TorusGeometry(0.005, 0.0012, 4, 8), m, 0.012, 0, -0.004, { ry: Math.PI / 2, cast: false });
  }
  // a cast-iron pan hanging flat before the wall: its handle's eye at 0, 0, 0, the wall behind at x = 0
  function pfanne(g, r = 0.115, m = F(0x26241f, 0.55, 0.45)) {
    const P = put(
      g,
      lathe(
        [
          [0, 0],
          [r * 0.8, 0],
          [r, 0.034],
          [r * 0.975, 0.035],
          [r * 0.79, 0.005],
          [0, 0.005],
        ],
        26
      ),
      m,
      0.004,
      0,
      -0.17 - r,
      { rz: -Math.PI / 2, cast: false }
    );
    P.renderOrder = 0;
    stab(g, [0.02, 0, -0.17], [0.012, 0, -0.012], 0.009, m, 7, 0.0075, N);
    put(g, new THREE.TorusGeometry(0.01, 0.0035, 5, 12), m, 0.011, 0, 0, { ry: Math.PI / 2, cast: false });
  }
  // a hook screwed to the wall (x = 0)
  const haken = (g, m = MAT.brass) => {
    zyl(g, 0.003, 0, -0.008, 0.008, 0.007, m, 8);
    draht(
      g,
      [
        [0.002, 0, 0.004],
        [0.016, 0, 0.002],
        [0.021, 0, -0.008],
        [0.016, 0, -0.016],
        [0.011, 0, -0.012],
      ],
      0.0019,
      m,
      10,
      5
    );
  };
  // a cup hanging by its handle from a hook under a board (the hook at 0, 0, 0)
  function haengeTasse(g, m) {
    draht(
      g,
      [
        [0, 0, 0],
        [0, 0, -0.012],
        [0.008, 0, -0.018],
        [0.012, 0, -0.01],
      ],
      0.0016,
      MAT.brass,
      8,
      4
    );
    hier(g, 0.006, 0, -0.024, 0, q => {
      const k = new THREE.Group();
      k.rotation.z = -Math.PI / 2 - 0.12;
      q.add(k);
      // (the handle's inside rests on the hook, the cup hangs under it, its mouth to the side)
      put(k, new THREE.CylinderGeometry(0.036, 0.029, 0.066, 16, 1, true), m, 0.05, 0, 0, N);
      put(
        k,
        new THREE.CylinderGeometry(0.0335, 0.027, 0.063, 16, 1, true),
        F(0xe4dfd2, 0.4, 0, true),
        0.05,
        0,
        0.0015,
        N
      );
      put(k, new THREE.CylinderGeometry(0.029, 0.028, 0.004, 16), m, 0.05, 0, -0.033, N);
      put(k, new THREE.TorusGeometry(0.019, 0.0045, 6, 14), m, 0.008, 0, 0.002, N);
    });
  }
  function ei(g, x, y, z, m) {
    kugel(g, x, y, z + 0.02, 0.021, m, [1, 1.25, 1], 9);
  }
  function apfel(g, x, y, z, r, c) {
    kugel(g, x, y, z + r * 0.92, r, F(c, 0.5), [1, 0.92, 1], 10);
    stab(g, [x, y, z + r * 1.7], [x + 0.004, y + 0.002, z + r * 2.15], 0.0012, F(0x5a3d22, 0.9), 4, 0.0012, N);
  }
  return {
    DR,
    RUECKEN,
    ETIKETT,
    druck,
    aufDruck,
    blatt,
    liegt,
    schattenM,
    imRaum,
    amBoden,
    rund,
    anWand,
    wandKante,
    wandEcke,
    bodenKante,
    einBuch,
    buecher,
    stapel,
    spiel,
    rahmen,
    bluete,
    strauss,
    kraut,
    topf,
    teekanne,
    kanne,
    glas,
    loeffel,
    pfanne,
    haken,
    haengeTasse,
    ei,
    apfel,
    _: { HOLZ, WEISS, spur, KM },
  };
})();
window.HI = HI;
