// ===================== natur-insekten: how the small ones look (INSBILD) =====================
// A bee is 13 mm long: a few pixels from two metres, forty when one kneels before the lavender. So all kinds share ONE body – head, thorax,
// abdomen as rings, six jointed legs, feelers, a tongue that is let down into the blossom, four wing plates and a coat of single hairs for the furry
// ones, grown only when one is near enough to see them (about 1100 triangles) – whose measures, colours and wings come from a table per kind in the
// vertex shader, and ONE picture of 512² painted here at the first use: the wings of the butterflies from above and below,
// the veined wings of bee, fly and dragonfly, the smear of a wing that beats 230 times a second, and a strip per kind for the body (hair,
// bands, eyes). One instanced mesh for everybody near, one cloud of points for everybody far off, for midges and glow-worms: two draw calls
// and two small programs in all (no lamps, no image light in them: the sun, the sky from above, the ground from below; the sun's own shadow
// map is asked once per insect, so a bee that flies out of the shade flashes up).
//   INSBILD.KIND          names → row of the table;  INSBILD.neu({ nah, fern }) → { nah: Mesh, fern: Points, U, setzeNah(i, …), … }
// Knows nothing of the app (only three.js), so it can be looked at on a page of its own.
import * as THREE from 'three';
export const INSBILD = (() => {
  // ---------------- the picture ----------------
  const N = 512,
    C = 128;
  // where the wings lie in the picture: [x0, y0, x1, y1] in cells of 128 px, the root on the left, the front edge at the top
  const CELL = (c, r, w = 1, h = 1) => [c * C, r * C, (c + w) * C, (r + h) * C];
  const RECT = {
    zitrone: CELL(0, 0),
    zitrone_u: CELL(1, 0),
    pfau: CELL(2, 0),
    pfau_u: CELL(3, 0),
    fuchs: CELL(0, 1),
    fuchs_u: CELL(1, 1),
    weiss: CELL(2, 1),
    weiss_u: CELL(3, 1),
    blau: CELL(0, 2),
    blau_u: CELL(1, 2),
    biene: CELL(2, 2, 0.5, 0.5),
    fliege: CELL(2.5, 2, 0.5, 0.5),
    schlag: CELL(2, 2.5, 0.5, 0.5),
    motte: CELL(2.5, 2.5, 0.5, 0.5),
    mosaik: CELL(3, 2, 1, 0.25),
    mosaik_h: CELL(3, 2.25, 1, 0.25),
    pracht: CELL(3, 2.5, 1, 0.25),
    azur: CELL(3, 2.75, 1, 0.25),
  };
  const RID = Object.keys(RECT);
  const h01 = (a, b = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  // the outline of a butterfly's wings on one side, 0–1 in its cell (the root at the left edge)
  const FORM = {
    // [fore wing, hind wing] as cubic segments
    zitrone: [
      'M0 .4C.22 .17 .55 .04 .95 .05C.9 .17 .87 .3 .85 .4C.83 .5 .79 .56 .74 .6C.5 .59 .2 .55 0 .52Z',
      'M0 .46C.25 .45 .55 .47 .74 .57C.78 .66 .77 .75 .7 .83C.6 .93 .42 .98 .27 .94C.12 .86 .04 .68 0 .56Z',
    ],
    edel: [
      'M0 .4C.22 .15 .58 .02 .9 .05C.965 .07 .955 .15 .905 .22C.9 .3 .87 .42 .79 .57C.55 .59 .2 .55 0 .52Z',
      'M0 .46C.25 .43 .56 .46 .77 .56C.83 .64 .8 .74 .755 .79C.72 .88 .6 .955 .44 .965C.3 .985 .2 .93 .14 .84C.06 .72 .02 .62 0 .56Z',
    ],
    weiss: [
      'M0 .4C.24 .17 .58 .04 .86 .06C.95 .08 .955 .17 .9 .28C.86 .4 .81 .52 .75 .6C.5 .6 .2 .55 0 .52Z',
      'M0 .46C.25 .44 .56 .47 .75 .57C.81 .68 .76 .82 .62 .92C.47 .99 .28 .985 .19 .9C.09 .78 .03 .66 0 .56Z',
    ],
    blau: [
      'M0 .4C.24 .17 .55 .08 .82 .1C.9 .12 .9 .22 .87 .3C.84 .42 .8 .52 .74 .6C.5 .6 .2 .56 0 .52Z',
      'M0 .46C.25 .45 .54 .48 .72 .57C.78 .66 .75 .8 .62 .89C.46 .96 .27 .95 .18 .87C.08 .76 .03 .65 0 .56Z',
    ],
    motte: [
      'M0 .36C.3 .2 .65 .12 .95 .18C.99 .3 .92 .5 .82 .62C.55 .64 .2 .58 0 .52Z',
      'M0 .48C.3 .5 .6 .54 .74 .62C.78 .74 .66 .9 .46 .94C.24 .95 .08 .8 0 .58Z',
    ],
  };
  function* malen(cv) {
    cv.width = cv.height = N;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.clearRect(0, 0, N, N);
    const inCell = (r, f) => {
      const [x0, y0, x1, y1] = RECT[r];
      x.save();
      x.beginPath();
      x.rect(x0, y0, x1 - x0, y1 - y0);
      x.clip();
      x.translate(x0, y0);
      f(x1 - x0, y1 - y0);
      x.restore();
    };
    const path = (d, s) => {
      const p = new Path2D();
      p.addPath(new Path2D(d), new DOMMatrix([s, 0, 0, s, 0, 0]));
      return p;
    };
    const dot = (cx, cy, r, col, ry = r) => {
      x.fillStyle = col;
      x.beginPath();
      x.ellipse(cx, cy, r, ry, 0, 0, 6.2832);
      x.fill();
    };
    // fine scales: a grain over what was painted, only where there is wing
    const schuppen = (w, h, k = 10) => {
      x.save();
      x.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 900; i++) {
        x.fillStyle = h01(i, 3) < 0.5 ? `rgba(255,255,255,${k / 255})` : `rgba(0,0,0,${k / 255})`;
        x.fillRect(h01(i, 1) * w, h01(i, 2) * h, 1.5, 1.5);
      }
      x.restore();
    };
    // the veins of a wing: from the root outwards in a fan
    const adern = (s, col, lw, hinten) => {
      x.save();
      x.globalCompositeOperation = 'source-atop';
      x.strokeStyle = col;
      x.lineWidth = lw;
      const R0 = hinten ? [0.02, 0.52] : [0.0, 0.43],
        E = hinten
          ? [
              [0.76, 0.6],
              [0.78, 0.72],
              [0.68, 0.86],
              [0.52, 0.95],
              [0.34, 0.97],
              [0.18, 0.88],
            ]
          : [
              [0.9, 0.09],
              [0.93, 0.18],
              [0.9, 0.28],
              [0.86, 0.38],
              [0.82, 0.48],
              [0.76, 0.57],
            ];
      for (const [ex, ey] of E) {
        const mx = (R0[0] + ex) * 0.45,
          my = R0[1] + (ey - R0[1]) * 0.28;
        x.beginPath();
        x.moveTo(R0[0] * s, R0[1] * s);
        x.quadraticCurveTo(mx * s, my * s, ex * s, ey * s);
        x.stroke();
      }
      x.restore();
    };
    // one side of a butterfly: hind wing first, the fore wing over it (from below the other way round); f(paint inside a wing)
    function falter(cell, form, unten, vorn, hinten, rand) {
      inCell(cell, w => {
        const F = path(FORM[form][0], w),
          H = path(FORM[form][1], w),
          mal = (p, f, hint) => {
            x.save();
            x.clip(p);
            f(w);
            x.restore();
            adern(w, rand || 'rgba(40,24,10,.25)', 0.7, hint);
            x.save();
            x.strokeStyle = 'rgba(20,14,8,.35)';
            x.lineWidth = 0.8;
            x.stroke(p);
            x.restore();
          };
        if (unten) {
          mal(F, vorn, false);
          mal(H, hinten, true);
        } else {
          mal(H, hinten, true);
          mal(F, vorn, false);
        }
        schuppen(w, w);
      });
    }
    const flaeche = (w, a, b, c = b) => {
      const g = x.createRadialGradient(0, w * 0.47, 0, 0, w * 0.47, w);
      g.addColorStop(0, a);
      g.addColorStop(0.55, b);
      g.addColorStop(1, c);
      x.fillStyle = g;
      x.fillRect(0, 0, w, w);
    };
    const saum = (form, i, w, col, lw) => {
      x.strokeStyle = col;
      x.lineWidth = lw;
      x.stroke(path(FORM[form][i], w));
    };
    yield;
    // ---- brimstone: sulphur yellow, an orange dot on each wing; from below a pale green leaf with ribs ----
    falter(
      'zitrone',
      'zitrone',
      false,
      w => {
        flaeche(w, '#e3d63e', '#f0e84e', '#f4ee62');
        dot(w * 0.55, w * 0.3, w * 0.022, '#e8862a');
        saum('zitrone', 0, w, 'rgba(160,110,40,.35)', 2);
      },
      w => {
        flaeche(w, '#d9d24a', '#ece556', '#f0ea68');
        dot(w * 0.46, w * 0.73, w * 0.026, '#e8862a');
      },
      'rgba(150,140,30,.35)'
    );
    falter(
      'zitrone_u',
      'zitrone',
      true,
      w => {
        flaeche(w, '#d8dc8c', '#dfe090', '#d6d884');
        dot(w * 0.55, w * 0.3, w * 0.016, '#a2622e');
      },
      w => {
        flaeche(w, '#cfd796', '#d3da94', '#c6cf84');
        dot(w * 0.46, w * 0.73, w * 0.018, '#a2622e');
      },
      'rgba(120,140,60,.55)'
    );
    yield;
    // ---- peacock: rust red with four eyes; from below nearly black ----
    falter(
      'pfau',
      'edel',
      false,
      w => {
        flaeche(w, '#6d2a18', '#a83a1e', '#9a3520');
        // the front edge: black and cream patches
        x.fillStyle = '#17100d';
        x.fill(path('M.18 .28C.3 .2 .4 .14 .47 .12L.5 .27C.44 .32 .3 .34 .22 .36Z', w));
        x.fillStyle = '#e6c878';
        x.fill(path('M.47 .115C.53 .095 .58 .08 .62 .075L.62 .24C.58 .29 .53 .3 .49 .29Z', w));
        x.fillStyle = '#17100d';
        x.fill(path('M.61 .075C.66 .06 .7 .055 .73 .055L.68 .24C.66 .27 .63 .28 .6 .27Z', w));
        // the eye at the tip
        dot(w * 0.8, w * 0.18, w * 0.115, '#d9a45a', w * 0.105);
        dot(w * 0.8, w * 0.185, w * 0.085, '#7a2a28', w * 0.08);
        dot(w * 0.785, w * 0.175, w * 0.052, '#5b6fc0', w * 0.055);
        dot(w * 0.765, w * 0.165, w * 0.02, '#1c1420');
        for (const [a, b] of [
          [0.845, 0.25],
          [0.835, 0.32],
          [0.815, 0.39],
          [0.8, 0.12],
        ])
          dot(w * a, w * b, w * 0.014, '#eef0f8');
        saum('edel', 0, w, '#4a3128', 7);
      },
      w => {
        flaeche(w, '#5a2616', '#8c3520', '#6e3a2a');
        // the hind eye: a pale ring round black with blue
        dot(w * 0.6, w * 0.65, w * 0.135, '#c9b79c', w * 0.115);
        dot(w * 0.61, w * 0.655, w * 0.1, '#14101a', w * 0.088);
        dot(w * 0.63, w * 0.64, w * 0.045, '#4d6fd0', w * 0.038);
        dot(w * 0.585, w * 0.675, w * 0.022, '#6d8be0', w * 0.018);
        saum('edel', 1, w, '#4c3a32', 8);
      },
      'rgba(30,12,8,.3)'
    );
    falter(
      'pfau_u',
      'edel',
      true,
      w => {
        flaeche(w, '#2a211d', '#1b1614', '#3a302a');
        for (let i = 0; i < 26; i++) {
          x.strokeStyle = i % 2 ? 'rgba(8,6,6,.5)' : 'rgba(92,78,66,.28)';
          x.beginPath();
          x.moveTo(w * (0.1 + i * 0.034), 0);
          x.quadraticCurveTo(w * (0.16 + i * 0.034), w * 0.4, w * (0.08 + i * 0.032), w);
          x.stroke();
        }
      },
      w => {
        flaeche(w, '#231b18', '#191412', '#332a25');
        for (let i = 0; i < 24; i++) {
          x.strokeStyle = i % 2 ? 'rgba(6,5,5,.5)' : 'rgba(92,78,66,.25)';
          x.beginPath();
          x.moveTo(0, w * (0.45 + i * 0.025));
          x.quadraticCurveTo(w * 0.5, w * (0.55 + i * 0.02), w, w * (0.42 + i * 0.03));
          x.stroke();
        }
      },
      'rgba(0,0,0,.35)'
    );
    yield;
    // ---- small tortoiseshell: orange, black and yellow patches along the front, a row of blue moons round the edge ----
    const monde = (w, P) => {
      for (const [a, b] of P) {
        dot(w * a, w * b, w * 0.022, '#5a8ad8', w * 0.017);
        dot(w * (a - 0.006), w * (b + 0.004), w * 0.012, '#9cc0f0', w * 0.009);
      }
    };
    falter(
      'fuchs',
      'edel',
      false,
      w => {
        flaeche(w, '#a4501e', '#e06a22', '#dd6a28');
        x.fillStyle = '#1a1210';
        x.fill(path('M.2 .27C.25 .23 .3 .2 .34 .18L.37 .31C.32 .35 .27 .36 .24 .35Z', w));
        x.fillStyle = '#eec867';
        x.fill(path('M.34 .18C.39 .155 .43 .14 .46 .13L.48 .28C.45 .31 .41 .32 .37 .315Z', w));
        x.fillStyle = '#1a1210';
        x.fill(path('M.46 .13C.51 .115 .55 .1 .58 .095L.59 .26C.56 .29 .52 .29 .485 .285Z', w));
        x.fillStyle = '#eec867';
        x.fill(path('M.58 .095C.63 .08 .67 .07 .7 .068L.69 .22C.66 .25 .63 .26 .6 .255Z', w));
        x.fillStyle = '#1a1210';
        x.fill(path('M.7 .066C.75 .06 .78 .06 .8 .06L.77 .22C.74 .24 .72 .24 .695 .23Z', w));
        dot(w * 0.815, w * 0.115, w * 0.022, '#f4ece0', w * 0.03);
        dot(w * 0.56, w * 0.41, w * 0.028, '#1a1210');
        dot(w * 0.6, w * 0.33, w * 0.024, '#1a1210');
        dot(w * 0.44, w * 0.49, w * 0.055, '#1a1210', w * 0.035);
        dot(w * 0.52, w * 0.5, w * 0.03, '#eec867', w * 0.025);
        saum('edel', 0, w, '#2a1a14', 11);
        monde(w, [
          [0.885, 0.2],
          [0.875, 0.28],
          [0.85, 0.36],
          [0.82, 0.44],
          [0.785, 0.52],
        ]);
      },
      w => {
        flaeche(w, '#2a1a14', '#2e1c14', '#d8661f');
        x.fillStyle = '#e2701f';
        x.fill(path('M.42 .5C.6 .5 .72 .56 .75 .64C.74 .76 .6 .88 .42 .9C.5 .8 .52 .64 .42 .5Z', w));
        saum('edel', 1, w, '#2a1a14', 11);
        monde(w, [
          [0.765, 0.64],
          [0.735, 0.73],
          [0.675, 0.82],
          [0.58, 0.89],
          [0.47, 0.925],
          [0.35, 0.93],
        ]);
      },
      'rgba(40,16,6,.3)'
    );
    falter(
      'fuchs_u',
      'edel',
      true,
      w => {
        flaeche(w, '#4a3a2e', '#8a7050', '#4a3c30');
        x.fillStyle = 'rgba(190,160,110,.55)';
        x.fill(path('M.45 .13C.55 .1 .66 .08 .76 .07L.68 .56C.58 .57 .48 .56 .42 .54Z', w));
      },
      w => {
        flaeche(w, '#2c221c', '#3a2e26', '#6a5642');
        x.fillStyle = 'rgba(150,122,84,.6)';
        x.fill(path('M.44 .5C.6 .5 .72 .56 .76 .62C.74 .78 .6 .9 .42 .94C.52 .8 .54 .64 .44 .5Z', w));
        saum('edel', 1, w, '#241c18', 6);
      },
      'rgba(20,12,8,.4)'
    );
    yield;
    // ---- small white: cream white, a grey tip, black dots; the hind wing yellowish from below ----
    falter(
      'weiss',
      'weiss',
      false,
      w => {
        flaeche(w, '#d8d6cc', '#f3f1e8', '#f5f3ea');
        x.fillStyle = 'rgba(58,56,58,.85)';
        x.fill(path('M.7 .02L1 .02L1 .3L.915 .24C.88 .17 .82 .13 .72 .1Z', w));
        dot(w * 0.62, w * 0.27, w * 0.034, 'rgba(52,50,52,.9)');
        dot(w * 0.6, w * 0.46, w * 0.03, 'rgba(52,50,52,.8)');
      },
      w => {
        flaeche(w, '#dcd9cc', '#f4f2e6', '#f1eedf');
        dot(w * 0.62, w * 0.53, w * 0.026, 'rgba(60,58,58,.6)');
      },
      'rgba(120,118,108,.35)'
    );
    falter(
      'weiss_u',
      'weiss',
      true,
      w => {
        flaeche(w, '#e8e5cf', '#f3f1e6', '#e9e4ac');
        dot(w * 0.62, w * 0.27, w * 0.03, 'rgba(60,58,58,.6)');
        dot(w * 0.6, w * 0.46, w * 0.028, 'rgba(60,58,58,.55)');
      },
      w => {
        flaeche(w, '#d9d7a2', '#e6e2a8', '#ece8b4');
        x.fillStyle = 'rgba(110,112,80,.16)';
        x.fillRect(0, 0, w, w);
      },
      'rgba(120,120,80,.45)'
    );
    yield;
    // ---- common blue: the male from above; from below grey-brown with ringed dots and orange moons ----
    falter(
      'blau',
      'blau',
      false,
      w => {
        flaeche(w, '#5a63b8', '#6f86e2', '#7b93ea');
        saum('blau', 0, w, '#f2f4fa', 7);
        saum('blau', 0, w, '#2a2c48', 3);
      },
      w => {
        flaeche(w, '#5a63b8', '#6c82de', '#7b93ea');
        saum('blau', 1, w, '#f2f4fa', 7);
        saum('blau', 1, w, '#2a2c48', 3);
      },
      'rgba(40,46,110,.35)'
    );
    const ring = (w, P) => {
      for (const [a, b] of P) {
        dot(w * a, w * b, w * 0.027, '#f4f0e6');
        dot(w * a, w * b, w * 0.015, '#241c18');
      }
    };
    const orange = (w, P) => {
      for (const [a, b] of P) {
        dot(w * a, w * b, w * 0.026, '#ee8a2c');
        dot(w * (a + 0.016), w * (b + 0.01), w * 0.011, '#241c18');
      }
    };
    falter(
      'blau_u',
      'blau',
      true,
      w => {
        flaeche(w, '#9c9aa0', '#c2b8a8', '#c8bda8');
        ring(w, [
          [0.42, 0.33],
          [0.58, 0.26],
          [0.68, 0.24],
          [0.71, 0.32],
          [0.69, 0.41],
          [0.63, 0.49],
        ]);
        orange(w, [
          [0.8, 0.27],
          [0.79, 0.36],
          [0.76, 0.45],
        ]);
        saum('blau', 0, w, '#f6f2ea', 4);
      },
      w => {
        flaeche(w, '#8c98a4', '#b4aa98', '#c0b298');
        ring(w, [
          [0.24, 0.56],
          [0.3, 0.68],
          [0.44, 0.6],
          [0.56, 0.6],
          [0.58, 0.7],
          [0.5, 0.78],
          [0.38, 0.8],
        ]);
        orange(w, [
          [0.68, 0.62],
          [0.69, 0.71],
          [0.62, 0.81],
          [0.52, 0.87],
          [0.4, 0.89],
        ]);
        saum('blau', 1, w, '#f6f2ea', 4);
      },
      'rgba(70,60,50,.3)'
    );
    yield;
    // ---- a moth: brown-grey, two pale wavy lines and a kidney spot ----
    inCell('motte', w => {
      for (const i of [1, 0]) {
        const p = path(FORM.motte[i], w);
        x.save();
        x.clip(p);
        flaeche(w, i ? '#a89a86' : '#6e5f50', i ? '#b6a994' : '#86765f', i ? '#8c7c68' : '#5c4f42');
        if (!i) {
          x.strokeStyle = 'rgba(226,212,186,.75)';
          x.lineWidth = 1.2;
          for (const k of [0.36, 0.68]) {
            x.beginPath();
            x.moveTo(w * k, 0);
            x.bezierCurveTo(w * (k + 0.07), w * 0.2, w * (k - 0.05), w * 0.4, w * (k + 0.02), w * 0.7);
            x.stroke();
          }
          dot(w * 0.55, w * 0.32, w * 0.05, 'rgba(60,46,36,.8)', w * 0.035);
        }
        x.restore();
      }
      schuppen(w, w, 22);
    });
    yield;
    // ---- the clear wings: a membrane one hardly sees, brown veins ----
    const haut = (r, f, v, mem, vein) =>
      inCell(r, (w, h) => {
        x.fillStyle = mem;
        const F = f.map(q => {
          const p = new Path2D();
          p.addPath(new Path2D(q), new DOMMatrix([w, 0, 0, h, 0, 0]));
          return p;
        });
        for (const p of F) x.fill(p);
        x.strokeStyle = vein;
        for (const p of F) {
          x.lineWidth = 1;
          x.stroke(p);
        }
        x.save();
        x.lineWidth = 0.8;
        for (const q of v) {
          const p = new Path2D();
          p.addPath(new Path2D(q), new DOMMatrix([w, 0, 0, h, 0, 0]));
          x.stroke(p);
        }
        x.restore();
      });
    haut(
      'biene',
      [
        'M0 .36C.25 .16 .7 .1 .95 .2C1 .34 .9 .52 .72 .58C.4 .62 .15 .55 0 .44Z',
        'M0 .52C.2 .58 .5 .64 .66 .7C.66 .84 .5 .92 .34 .88C.16 .82 .05 .66 0 .56Z',
      ],
      [
        'M0 .4C.3 .24 .6 .2 .9 .22',
        'M0 .42C.3 .36 .5 .36 .62 .36L.6 .2',
        'M.62 .36C.7 .36 .8 .4 .82 .44M.44 .36L.42 .56M.62 .36L.6 .58',
        'M.05 .56C.25 .66 .4 .7 .6 .74M.3 .66L.34 .84',
      ],
      'rgba(214,206,190,.24)',
      'rgba(74,50,26,.8)'
    );
    haut(
      'fliege',
      ['M0 .36C.25 .12 .7 .06 .94 .2C1.02 .4 .86 .7 .6 .82C.36 .9 .14 .8 .08 .66C.03 .56 0 .48 0 .42Z'],
      [
        'M0 .38C.3 .2 .6 .14 .84 .16',
        'M0 .42C.3 .34 .6 .3 .95 .3',
        'M.02 .46C.3 .46 .6 .5 .88 .52',
        'M.05 .5C.25 .6 .45 .7 .6 .8M.5 .32L.5 .49M.68 .51C.72 .42 .8 .34 .92 .3',
      ],
      'rgba(206,210,210,.22)',
      'rgba(52,46,40,.75)'
    );
    yield;
    // the smear of a wing too quick to see: a soft fan, denser where the stroke turns round (top and bottom edge)
    inCell('schlag', (w, h) => {
      const im = x.createImageData(w, h);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const s = (i + 0.5) / w,
            c = Math.abs(((j + 0.5) / h) * 2 - 1),
            rand = Math.max(0, 1 - Math.pow(s, 7)) * Math.min(1, s * 5),
            um = 0.34 + 0.66 * Math.pow(c, 2.2),
            ende = c > 0.86 ? (1 - c) / 0.14 : 1,
            streif = 0.86 + 0.14 * Math.sin(s * 31 + Math.sin(c * 9) * 1.2),
            a = rand * um * ende * streif * (0.45 + 0.55 * s) * 0.42,
            o = (j * w + i) * 4;
          im.data[o] = 214;
          im.data[o + 1] = 208;
          im.data[o + 2] = 196;
          im.data[o + 3] = Math.round(255 * a);
        }
      const [x0, y0] = RECT.schlag;
      x.putImageData(im, x0, y0);
    });
    yield;
    // ---- dragonflies: long, a net of fine cells, the dark mark near the tip ----
    const libelle = (r, breit, mem, vein, mal, netz) =>
      inCell(r, (w, h) => {
        const p = new Path2D();
        p.addPath(
          new Path2D(
            breit
              ? 'M0 .4C.1 .16 .5 .06 .9 .1C1 .2 1 .5 .9 .66C.7 .9 .3 1 .14 .9C.06 .8 0 .62 0 .5Z'
              : 'M0 .38C.12 .2 .5 .12 .92 .16C1 .26 .99 .5 .9 .62C.6 .8 .25 .82 .1 .7C.04 .62 0 .56 0 .5Z'
          ),
          new DOMMatrix([w, 0, 0, h, 0, 0])
        );
        x.fillStyle = mem;
        x.fill(p);
        x.save();
        x.clip(p);
        x.strokeStyle = vein;
        x.lineWidth = netz;
        for (let k = 0; k < 6; k++) {
          x.beginPath();
          x.moveTo(0, h * 0.45);
          x.quadraticCurveTo(w * 0.4, h * (0.14 + k * 0.15), w, h * (0.16 + k * 0.12));
          x.stroke();
        }
        for (let i = 0; i < 30; i++) {
          x.beginPath();
          x.moveTo(w * (i / 30 + 0.01), 0);
          x.lineTo(w * (i / 30 + 0.02 + h01(i) * 0.02), h);
          x.stroke();
        }
        if (mal) {
          x.fillStyle = mal;
          x.fillRect(w * 0.83, h * 0.14, w * 0.055, h * 0.11);
        }
        x.restore();
        x.lineWidth = 1;
        x.stroke(p);
      });
    libelle('mosaik', false, 'rgba(206,214,206,.2)', 'rgba(34,28,20,.5)', 'rgba(40,26,16,.95)', 0.5);
    libelle('mosaik_h', true, 'rgba(206,214,206,.2)', 'rgba(34,28,20,.5)', 'rgba(40,26,16,.95)', 0.5);
    yield;
    libelle('azur', false, 'rgba(214,222,226,.18)', 'rgba(40,40,44,.45)', 'rgba(30,30,34,.9)', 0.4);
    libelle('pracht', true, 'rgba(13,24,54,.95)', 'rgba(44,84,140,.42)', null, 0.5);

    // ---------------- the bodies: a strip of 256 × 10 px per kind – along it head (48 px), thorax (64), abdomen (144); down from the back to the belly
    // (asked for sixty thousand pixels: each colour is taken apart once)
    const COL = new Map(),
      col = h => {
        let c = COL.get(h);
        if (!c) COL.set(h, (c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))));
        return c;
      },
      mix = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * Math.max(0, Math.min(1, k))),
      ss = (a, b, v) => {
        const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
    // rows of hair: long grain along the body
    const haar = (u, v, k) =>
      (h01(Math.floor(u * 190), Math.floor(v * 16)) - 0.5) * k +
      (h01(Math.floor(u * 60), Math.floor(v * 9) + 7) - 0.5) * k * 0.7;
    // (on the face, where the strip runs together in a point, no grain)
    const flaum = (u, v, k) => haar(u, v, k) * ss(0.06, 0.34, u);
    const auge = (u, v, farbe, gross = 0) =>
      ss(0.27 - gross, 0.36 - gross, v) *
      (1 - ss(0.66 + gross, 0.76 + gross, v)) *
      ss(0.08 - gross * 0.3, 0.22 - gross * 0.3, u) *
      (1 - ss(0.78 + gross * 0.5, 0.92 + gross * 0.5, u)) *
      (farbe ? 1 : 0);
    // each: (part 0 head · 1 thorax · 2 abdomen, u front → back, v back → belly) → colour
    const K = {
      biene(p, u, v) {
        if (p === 0)
          return mix(mix(col('#6a4a26'), col('#8a6a3c'), flaum(u, v, 1) + 0.5), col('#120d0a'), auge(u, v, 1));
        if (p === 1) return mix(col('#7a5628'), col('#b08a4e'), 0.45 + haar(u, v, 0.45) - v * 0.3);
        // dark rings with pale felt behind each, the first ones amber
        const r = u * 5.4,
          f = r - Math.floor(r),
          amber = mix(col('#9a5a1c'), col('#2a1a10'), ss(0.15, 0.62, u)),
          filz = col('#c8a468');
        let c = mix(amber, col('#1d120c'), ss(0.45, 0.8, f));
        c = mix(c, filz, (1 - ss(0.0, 0.3, f)) * (0.85 - u * 0.4) * (r > 0.8 ? 1 : 0.4));
        return mix(c, col('#8a6a40'), ss(0.62, 0.95, v) * 0.5);
      },
      erd(p, u, v) {
        const s = col('#15110f'),
          g = col('#d99e1c');
        if (p === 0) return mix(mix(s, col('#2e2620'), flaum(u, v, 1) + 0.4), col('#080606'), auge(u, v, 1));
        if (p === 1) return mix(mix(g, s, ss(0.2, 0.34, u + haar(u, v, 0.1))), s, ss(0.7, 0.9, v));
        const w = col('#ece6d6');
        let c = mix(s, g, ss(0.17, 0.23, u + haar(u, v, 0.06)) * (1 - ss(0.4, 0.46, u + haar(u, v, 0.06))));
        c = mix(c, w, ss(0.7, 0.77, u + haar(u, v, 0.07)));
        return mix(c, s, ss(0.75, 0.95, v) * 0.8);
      },
      stein(p, u, v) {
        const s = col('#141011');
        if (p === 0) return mix(mix(s, col('#2a2224'), flaum(u, v, 1) + 0.4), col('#070506'), auge(u, v, 1));
        if (p === 1) return mix(s, col('#2c2424'), 0.3 + haar(u, v, 0.9));
        return mix(mix(s, col('#c8481a'), ss(0.62, 0.7, u + haar(u, v, 0.08))), s, ss(0.8, 1, v) * 0.7);
      },
      acker(p, u, v) {
        const o = col('#b0621e');
        if (p === 0)
          return mix(mix(col('#6a4a34'), col('#94704e'), flaum(u, v, 1) + 0.4), col('#0c0807'), auge(u, v, 1));
        if (p === 1) return mix(mix(o, col('#d08a3c'), haar(u, v, 1) + 0.3), col('#a08a6c'), ss(0.55, 0.85, v));
        const r = u * 5,
          f = r - Math.floor(r);
        let c = mix(col('#a8957a'), col('#2c241e'), ss(0.3, 0.6, f) * (1 - ss(0.55, 0.75, u)));
        c = mix(c, o, ss(0.55, 0.78, u));
        return mix(c, col('#a89a82'), ss(0.7, 0.95, v) * 0.6);
      },
      schweb(p, u, v) {
        if (p === 0)
          return mix(mix(col('#d8b84c'), col('#7a5a28'), flaum(u, v, 0.6)), col('#6a1f16'), auge(u, v, 1, 0.12));
        if (p === 1) {
          // bronze with dull stripes along it
          const st = 0.5 + 0.5 * Math.cos(v * 26);
          return mix(mix(col('#4c4a34'), col('#7c7a52'), st * 0.7), col('#d2a83a'), ss(0.36, 0.5, v));
        }
        // orange yellow, on each ring a broad black band and a thin one
        const r = u * 4,
          f = r - Math.floor(r),
          b = Math.max(ss(0.62, 0.7, f), ss(0.2, 0.25, f) * (1 - ss(0.3, 0.36, f)));
        return mix(mix(col('#e8a020'), col('#17110c'), b * (1 - ss(0.62, 0.75, v))), col('#e6c66a'), ss(0.7, 0.95, v));
      },
      fliege(p, u, v) {
        if (p === 0) return mix(col('#8a867c'), col('#7a1e14'), auge(u, v, 1, 0.1));
        if (p === 1)
          return mix(
            mix(col('#5c5a54'), col('#88857c'), 0.5 + haar(u, v, 0.5)),
            col('#23211e'),
            (0.5 + 0.5 * Math.cos(v * 34)) * 0.75 * (1 - ss(0.35, 0.5, v))
          );
        return mix(
          mix(col('#6e675a'), col('#3a352e'), (0.5 + haar(u * 0.4, v, 1.4)) * (1 - ss(0.4, 0.6, v))),
          col('#b0a070'),
          ss(0.45, 0.8, v) * 0.7
        );
      },
      gold(p, u, v) {
        if (p === 0) return mix(col('#9a9c92'), col('#6a1c14'), auge(u, v, 1, 0.1));
        const g = mix(col('#1f7a3c'), col('#5cb43a'), 0.5 + 0.5 * Math.cos(v * 5 + u * 3 + p));
        return mix(g, col('#10402a'), ss(0.6, 0.95, v) * 0.7 + (p === 2 ? 0.35 * ss(0.8, 1, (u * 4) % 1) : 0));
      },
      hell(p, u, v) {
        // brimstone, white: a dark furry back, a pale belly
        if (p === 0) return mix(col('#8a7a5c'), col('#1e2418'), auge(u, v, 1, 0.05));
        return mix(mix(col('#3e3c34'), col('#8c8a78'), 0.45 + haar(u, v, 1.2)), col('#dcd8b4'), ss(0.35, 0.75, v));
      },
      braun(p, u, v) {
        if (p === 0) return mix(col('#4a3020'), col('#140e0c'), auge(u, v, 1, 0.05));
        return mix(mix(col('#3a2416'), col('#8a5a30'), 0.35 + haar(u, v, 1.3)), col('#4a382a'), ss(0.5, 0.9, v));
      },
      blaufell(p, u, v) {
        if (p === 0) return mix(col('#7a86a0'), col('#1c1a20'), auge(u, v, 1, 0.05));
        return mix(mix(col('#3c4870'), col('#a8b8dc'), 0.5 + haar(u, v, 1.2)), col('#d8d8d4'), ss(0.4, 0.8, v));
      },
      mosaik(p, u, v) {
        // the southern hawker: green spots on brown black, the last rings blue
        if (p === 0)
          return mix(col('#c8d860'), mix(col('#3a7a5a'), col('#4a7ab0'), ss(0.3, 0.7, v)), auge(u, v, 1, 0.24));
        if (p === 1)
          return mix(
            mix(col('#2c1e14'), col('#7cb82e'), ss(0.05, 0.1, v) * (1 - ss(0.16, 0.22, v))),
            col('#86c034'),
            ss(0.3, 0.36, v) * (1 - ss(0.52, 0.6, v)) + ss(0.68, 0.74, v) * 0.7
          );
        const r = u * 9,
          f = r - Math.floor(r),
          fl = ss(0.5, 0.6, f) * (1 - ss(0.86, 0.94, f)) * ss(0.03, 0.08, v) * (1 - ss(0.26, 0.34, v)),
          c = mix(col('#8cc83a'), col('#3f86d8'), Math.max(ss(0.74, 0.8, u), ss(0.4, 0.55, v)));
        return mix(
          col('#241912'),
          c,
          Math.max(
            fl,
            ss(0.78, 0.8, u) * (1 - ss(0.3, 0.4, v)) * ss(0.35, 0.5, f),
            ss(0.45, 0.5, v) * (1 - ss(0.62, 0.7, v)) * ss(0.45, 0.6, f)
          )
        );
      },
      pracht(p, u, v) {
        if (p === 0) return mix(col('#1a4a6a'), col('#1a0e0c'), auge(u, v, 1, 0.1));
        // (black legs: their colour is asked from under the breast)
        if (p === 1 && v > 0.8 && u < 0.42) return col('#101318');
        const g = 0.5 + 0.5 * Math.cos(v * 4 + u * 2);
        return mix(mix(col('#0a2a5e'), col('#146a78'), g), col('#07142a'), ss(0.6, 1, v) * 0.8);
      },
      azur(p, u, v) {
        const b = col('#4aa6e6'),
          s = col('#17181c');
        if (p === 0) return mix(b, col('#22405c'), auge(u, v, 1, 0.15));
        if (p === 1 && v > 0.8 && u < 0.42) return s;
        if (p === 1) return mix(b, s, 1 - ss(0.12, 0.18, v) + ss(0.26, 0.3, v) * (1 - ss(0.38, 0.42, v)));
        const r = u * 8,
          f = r - Math.floor(r);
        return mix(
          b,
          s,
          Math.max(ss(0.72, 0.78, f), ss(0.72, 0.75, u) * (1 - ss(0.86, 0.88, u))) * (1 - ss(0.6, 0.8, v) * 0.7)
        );
      },
      motte(p, u, v) {
        if (p === 0) return mix(col('#7a6a56'), col('#0e0b0a'), auge(u, v, 1));
        return mix(mix(col('#5c4c3c'), col('#a08e74'), 0.5 + haar(u, v, 1.3)), col('#b4a68e'), ss(0.5, 0.9, v));
      },
      leucht(p, u, v) {
        // a glow-worm beetle: dull brown, the last rings of its belly pale
        if (p < 2) return mix(col('#4a3c2c'), col('#6e5a40'), 0.5 + haar(u, v, 0.5));
        return mix(col('#3e3226'), col('#e6efb0'), ss(0.62, 0.7, u) * ss(0.4, 0.6, v));
      },
      kaefer(p, u, v) {
        // the seven-spot ladybird
        const s = col('#14100f');
        if (p === 0) return mix(s, col('#f0ece0'), auge(u, v, 1) * 0.8);
        if (p === 1) return mix(s, col('#f0ece0'), ss(0.3, 0.36, v) * (1 - ss(0.48, 0.54, v)) * (1 - ss(0.45, 0.6, u)));
        const P = [
          [0.12, 0.0, 0.09],
          [0.4, 0.2, 0.1],
          [0.32, 0.42, 0.09],
          [0.72, 0.24, 0.09],
        ];
        let d = 0;
        for (const [a, b, r] of P) d = Math.max(d, 1 - ss(r * 0.75, r, Math.hypot((u - a) * 1.1, (v - b) * 1.25)));
        d = Math.max(d, 1 - ss(0.006, 0.02, v));
        return mix(mix(col('#c8240e'), col('#e0401a'), 0.4 + 0.4 * Math.cos(v * 3)), s, Math.max(d, ss(0.58, 0.64, v)));
      },
      mauer(p, u, v) {
        // the red mason bee: foxy felt, the abdomen copper with a dark end
        if (p === 0)
          return mix(mix(col('#2a211c'), col('#d8ccb4'), flaum(u, v, 1.2) + 0.35), col('#0c0908'), auge(u, v, 1));
        if (p === 1) return mix(col('#7c4a22'), col('#bb8040'), 0.45 + haar(u, v, 1.2) - v * 0.2);
        const f = (u * 5) % 1;
        return mix(mix(col('#b4531a'), col('#2b1a13'), ss(0.55, 0.85, u)), col('#7a3412'), ss(0.75, 0.95, f) * 0.6);
      },
      ameise(p, u, v) {
        if (p === 0) return mix(col('#1c1613'), col('#070505'), auge(u, v, 1) * 0.8);
        if (p === 1) return mix(col('#2c211b'), col('#17110e'), v);
        return mix(mix(col('#15100e'), col('#2a211d'), ss(0.8, 1, (u * 4) % 1)), col('#0e0a09'), v);
      },
      hopper(p, u, v) {
        // the meadow grasshopper: green, a pale line along the side, brown wings on the back
        const g = mix(col('#5f8a2c'), col('#7fae3e'), 0.5 + haar(u * 0.5, v, 0.5));
        if (p === 0) return mix(g, col('#3a2c1c'), auge(u, v, 1, -0.02));
        if (p === 1)
          return mix(
            mix(g, col('#6e5a34'), 1 - ss(0.18, 0.26, v)),
            col('#d8d8a0'),
            ss(0.26, 0.3, v) * (1 - ss(0.33, 0.37, v))
          );
        return mix(mix(col('#a8b458'), col('#c8c878'), ss(0.5, 0.9, v)), col('#5c4a2c'), (1 - ss(0.3, 0.45, v)) * 0.8);
      },
      muecke(p, u, v) {
        if (p === 0) return mix(col('#6a5a46'), col('#15100d'), auge(u, v, 1, 0.12));
        if (p === 1) return mix(col('#7a6248'), col('#a08a6a'), 0.5 + haar(u, v, 0.8));
        const f = (u * 7) % 1;
        return mix(col('#5c4a38'), col('#c8b898'), (1 - ss(0.12, 0.3, f)) * 0.9 + ss(0.6, 0.9, v) * 0.4);
      },
      grille(p, u, v) {
        // the field cricket: a shining black head, the short wings brown with a pale yellow root
        if (p === 0) return mix(col('#120f0e'), col('#3a2e26'), auge(u, v, 1) * 0.25 + (0.5 + flaum(u, v, 0.5)) * 0.2);
        if (p === 1) return mix(col('#15110f'), col('#2c241e'), 0.4 + haar(u, v, 0.6));
        const w = 1 - ss(0.42, 0.52, v),
          ader = 0.5 + 0.5 * Math.cos(u * 34 + Math.sin(v * 21) * 2);
        return mix(
          mix(col('#2a211b'), col('#5c4a34'), ss(0.6, 0.9, v)),
          mix(mix(col('#3a2616'), col('#6e4c28'), ader * 0.7), col('#c89a44'), 1 - ss(0.05, 0.14, u)),
          w * (1 - ss(0.66, 0.74, u))
        );
      },
      heupferd(p, u, v) {
        // the great green bush-cricket: leaf green, a rusty line along the back
        const g = mix(col('#5c9a2a'), col('#86c040'), 0.5 + haar(u * 0.6, v, 0.35) + v * 0.3),
          r = 1 - ss(0.03, 0.09, v);
        if (p === 0) return mix(mix(g, col('#8a5a30'), r * 0.8), col('#6a5a2a'), auge(u, v, 1, -0.04));
        if (p === 1) return mix(g, col('#8a5a30'), r);
        return mix(mix(g, col('#c6d88a'), ss(0.6, 0.95, v)), col('#4a7a22'), ss(0.8, 1, (u * 8) % 1) * 0.5);
      },
      wespe(p, u, v) {
        // the common wasp: yellow and black, each ring with a black band and a dot on both sides
        const y = col('#f0c01c'),
          s = col('#15110d');
        if (p === 0)
          return mix(mix(y, s, (1 - ss(0.2, 0.3, v)) * ss(0.2, 0.4, u)), col('#1a0f0a'), auge(u, v, 1, -0.02));
        // (a yellow collar on both sides, spots behind; the shins too, whose colour is asked from under the breast)
        if (p === 1)
          return mix(
            mix(s, col('#3a3026'), haar(u, v, 0.8) + 0.2),
            v > 0.8 ? col('#ffc428') : y,
            v > 0.8
              ? ss(0.2, 0.23, u) * (1 - ss(0.33, 0.36, u))
              : Math.max(
                  ss(0.2, 0.24, v) * (1 - ss(0.27, 0.31, v)) * (1 - ss(0.4, 0.46, u)),
                  1 - ss(0.05, 0.09, Math.hypot((u - 0.78) * 0.8, v - 0.16))
                ) * 0.92
          );
        const r = u * 5.2,
          f = r - Math.floor(r),
          pk = 1 - ss(0.05, 0.085, Math.hypot((f - 0.55) * 0.2, v - 0.3)),
          sp = ss(0.0, 0.06, 0.1 - v) * (1 - ss(0.62, 0.8, f)),
          b = 1 - ss(0.26 + 0.1 * Math.cos(v * 9), 0.34 + 0.1 * Math.cos(v * 9), f);
        return mix(mix(y, s, Math.max(b, pk * 0.95, sp)), col('#e8c040'), ss(0.8, 1, v) * 0.4);
      },
    };
    const im = x.createImageData(256, ZH);
    for (let r = 0; r < KOERPER.length; r++) {
      yield;
      const f = K[KOERPER[r]];
      for (let j = 0; j < ZH; j++)
        for (let i = 0; i < 256; i++) {
          const p = i < 48 ? 0 : i < 112 ? 1 : 2,
            u = p === 0 ? i / 47 : p === 1 ? (i - 48) / 63 : (i - 112) / 143,
            c = f(p, u, (j + 0.5) / ZH),
            o = (j * 256 + i) * 4;
          for (let q = 0; q < 3; q++) im.data[o + q] = Math.max(0, Math.min(255, Math.round(c[q])));
          im.data[o + 3] = 255;
        }
      x.putImageData(im, (r % 2) * 256, 384 + (r >> 1) * ZH);
    }
    return cv;
  }
  const ganz = g => {
      for (;;) {
        const q = g.next();
        if (q.done) return q.value;
      }
    },
    male = cv => ganz(malen(cv));
  const ZH = 10; // how high a strip is (px)
  const KOERPER = [
    'biene',
    'erd',
    'stein',
    'acker',
    'schweb',
    'fliege',
    'gold',
    'hell',
    'braun',
    'blaufell',
    'mosaik',
    'pracht',
    'azur',
    'motte',
    'leucht',
    'kaefer',
    'mauer',
    'ameise',
    'hopper',
    'muecke',
    'grille',
    'heupferd',
    'wespe',
  ];

  // ---------------- the kinds' measures (in body lengths) ----------------
  // kopf: [y, z, half width, half height, half length] · brust: [y, z, half width, half height, half length] · leib: [front y, length, half width,
  // half height, a, b (how it swells: sin(π·uᵃ)ᵇ)] · neige: how far the abdomen hangs in flight, at rest (rad) · pelz: hair on thorax, abdomen ·
  // glanz · fl: [mode 0 butterfly · 1 bee and fly · 2 dragonfly · 3 damselfly, length, width, root y, root z] · hfl: the hind wings (dragonflies) ·
  // bild: the wings' cell above, below (dragonflies: fore, hind) · beine, fuehler: length · hoeschen: 1 carries pollen on its hind legs ·
  // sprung: 1 hind legs to jump with, the wings like a roof along the body · falt: 1 a moth, its wings laid back at rest
  const T = {
    biene: {
      k: 'biene',
      kopf: [0.4, -0.02, 0.145, 0.125, 0.085],
      brust: [0.2, 0.025, 0.172, 0.165, 0.165],
      leib: [0.12, 0.56, 0.178, 0.165, 0.62, 0.5],
      neige: [0.42, 0.16],
      pelz: [0.9, 0.3],
      glanz: 0.35,
      fl: [1, 0.72, 0.46, 0.22, 0.13],
      bild: ['biene', 'schlag'],
      beine: 0.95,
      fuehler: 0.2,
      hoeschen: 1,
    },
    erd: {
      k: 'erd',
      kopf: [0.4, -0.03, 0.12, 0.12, 0.09],
      brust: [0.19, 0.03, 0.2, 0.19, 0.18],
      leib: [0.13, 0.56, 0.228, 0.212, 0.6, 0.48],
      neige: [0.35, 0.1],
      pelz: [1, 1],
      glanz: 0.1,
      fl: [1, 0.74, 0.42, 0.24, 0.16],
      bild: ['biene', 'schlag'],
      beine: 1,
      fuehler: 0.18,
    },
    stein: { k: 'stein', wie: 'erd' },
    acker: { k: 'acker', wie: 'erd' },
    schweb: {
      k: 'schweb',
      kopf: [0.42, 0, 0.135, 0.12, 0.075],
      brust: [0.22, 0.01, 0.125, 0.115, 0.145],
      leib: [0.09, 0.58, 0.13, 0.055, 0.78, 0.6],
      neige: [0.05, 0.04],
      pelz: [0.15, 0],
      glanz: 0.6,
      fl: [1, 0.86, 0.34, 0.24, 0.09],
      bild: ['fliege', 'schlag'],
      beine: 0.7,
      fuehler: 0.05,
    },
    fliege: {
      k: 'fliege',
      kopf: [0.41, 0, 0.16, 0.14, 0.09],
      brust: [0.19, 0.02, 0.165, 0.155, 0.18],
      leib: [0.04, 0.5, 0.175, 0.15, 0.7, 0.62],
      neige: [0.1, 0.16],
      pelz: [0.1, 0.05],
      glanz: 0.45,
      fl: [1, 0.86, 0.46, 0.2, 0.12],
      bild: ['fliege', 'schlag'],
      beine: 1.05,
      fuehler: 0.04,
    },
    gold: { k: 'gold', wie: 'fliege', glanz: 1.3 },
    zitrone: {
      k: 'hell',
      kopf: [0.42, 0, 0.075, 0.075, 0.07],
      brust: [0.24, 0.01, 0.095, 0.1, 0.14],
      leib: [0.12, 0.62, 0.075, 0.08, 0.7, 0.5],
      neige: [0.12, 0.1],
      pelz: [0.7, 0.3],
      glanz: 0.1,
      fl: [0, 1.32, 1.4, 0.27, 0.05],
      bild: ['zitrone', 'zitrone_u'],
      beine: 0.9,
      fuehler: 0.34,
    },
    pfau: { k: 'braun', wie: 'zitrone', fl: [0, 1.42, 1.5, 0.27, 0.05], bild: ['pfau', 'pfau_u'], fuehler: 0.46 },
    fuchs: { k: 'braun', wie: 'zitrone', fl: [0, 1.34, 1.42, 0.27, 0.05], bild: ['fuchs', 'fuchs_u'], fuehler: 0.46 },
    weiss: { k: 'hell', wie: 'zitrone', fl: [0, 1.32, 1.42, 0.27, 0.05], bild: ['weiss', 'weiss_u'], fuehler: 0.46 },
    blau: { k: 'blaufell', wie: 'zitrone', fl: [0, 1.34, 1.42, 0.27, 0.05], bild: ['blau', 'blau_u'], fuehler: 0.42 },
    mosaik: {
      k: 'mosaik',
      kopf: [0.46, 0.0, 0.066, 0.05, 0.045],
      brust: [0.35, 0.0, 0.055, 0.068, 0.085],
      leib: [0.28, 0.76, 0.03, 0.032, 0.4, 0.22],
      neige: [0.02, 0.05],
      pelz: [0.1, 0],
      glanz: 0.5,
      fl: [2, 0.7, 0.17, 0.39, 0.05],
      hfl: [0.68, 0.22, 0.31],
      bild: ['mosaik', 'mosaik_h'],
      beine: 0.34,
      fuehler: 0.02,
    },
    pracht: {
      k: 'pracht',
      kopf: [0.47, 0, 0.062, 0.04, 0.035],
      brust: [0.37, 0, 0.04, 0.052, 0.075],
      leib: [0.3, 0.78, 0.018, 0.019, 0.4, 0.16],
      neige: [0.02, -0.04],
      pelz: [0, 0],
      glanz: 1.4,
      fl: [3, 0.7, 0.23, 0.38, 0.045],
      hfl: [0.67, 0.23, 0.33],
      bild: ['pracht', 'pracht'],
      beine: 0.4,
      fuehler: 0.05,
    },
    azur: {
      k: 'azur',
      kopf: [0.47, 0, 0.06, 0.036, 0.032],
      brust: [0.38, 0, 0.036, 0.047, 0.07],
      leib: [0.31, 0.79, 0.016, 0.017, 0.4, 0.16],
      neige: [0.02, -0.03],
      pelz: [0, 0],
      glanz: 0.6,
      fl: [3, 0.62, 0.13, 0.39, 0.04],
      hfl: [0.6, 0.13, 0.34],
      bild: ['azur', 'azur'],
      beine: 0.34,
      fuehler: 0.04,
    },
    motte: {
      k: 'motte',
      kopf: [0.42, 0, 0.1, 0.1, 0.08],
      brust: [0.22, 0.01, 0.15, 0.15, 0.17],
      leib: [0.08, 0.56, 0.12, 0.12, 0.75, 0.6],
      neige: [0.1, 0.05],
      pelz: [1, 0.7],
      glanz: 0.02,
      fl: [0, 1.05, 1.2, 0.26, 0.09],
      bild: ['motte', 'motte'],
      falt: 1,
      beine: 0.8,
      fuehler: 0.36,
    },
    leucht: {
      k: 'leucht',
      kopf: [0.42, 0, 0.09, 0.06, 0.08],
      brust: [0.26, 0.01, 0.15, 0.07, 0.14],
      leib: [0.14, 0.62, 0.15, 0.085, 0.85, 0.35],
      neige: [0.1, 0.05],
      pelz: [0, 0],
      glanz: 0.2,
      fl: [1, 0.8, 0.4, 0.2, 0.08],
      bild: ['biene', 'schlag'],
      beine: 0.7,
      fuehler: 0.16,
    },
    kaefer: {
      k: 'kaefer',
      kopf: [0.42, -0.06, 0.16, 0.11, 0.08],
      brust: [0.3, -0.01, 0.27, 0.17, 0.1],
      leib: [0.26, 0.74, 0.4, 0.27, 0.86, 0.5],
      neige: [0.02, 0.02],
      pelz: [0, 0],
      glanz: 1.6,
      fl: [1, 0.9, 0.42, 0.1, 0.2],
      bild: ['biene', 'schlag'],
      beine: 0.85,
      fuehler: 0.1,
    },
    mauer: { k: 'mauer', wie: 'biene', brust: [0.2, 0.025, 0.178, 0.17, 0.165] },
    ameise: {
      k: 'ameise',
      kopf: [0.36, 0.02, 0.135, 0.105, 0.14],
      brust: [0.05, 0, 0.075, 0.08, 0.19],
      leib: [-0.15, 0.37, 0.165, 0.15, 0.75, 0.6],
      neige: [0, 0.05],
      pelz: [0, 0],
      glanz: 0.9,
      fl: [1, 0, 0, 0, 0],
      bild: ['biene', 'schlag'],
      beine: 1.35,
      fuehler: 0.42,
    },
    hopper: {
      k: 'hopper',
      kopf: [0.4, 0.05, 0.08, 0.12, 0.09],
      brust: [0.22, 0.04, 0.09, 0.125, 0.18],
      leib: [0.08, 0.56, 0.08, 0.105, 0.5, 0.35],
      neige: [0.02, 0],
      pelz: [0, 0],
      glanz: 0.35,
      fl: [1, 0.72, 0.19, 0.16, 0.1],
      bild: ['fliege', 'schlag'],
      beine: 0.8,
      fuehler: 0.3,
      sprung: 1,
    },
    muecke: {
      k: 'muecke',
      kopf: [0.36, -0.05, 0.07, 0.07, 0.06],
      brust: [0.22, 0.05, 0.095, 0.125, 0.13],
      leib: [0.12, 0.62, 0.05, 0.05, 0.5, 0.3],
      neige: [0.12, 0.05],
      pelz: [0.2, 0],
      glanz: 0.2,
      fl: [1, 0.8, 0.22, 0.2, 0.12],
      bild: ['fliege', 'schlag'],
      beine: 2.3,
      fuehler: 0.3,
    },
    grille: {
      k: 'grille',
      kopf: [0.39, 0.0, 0.155, 0.145, 0.12],
      brust: [0.2, 0.01, 0.16, 0.135, 0.13],
      leib: [0.12, 0.62, 0.17, 0.135, 0.5, 0.3],
      neige: [0, 0.02],
      pelz: [0, 0],
      glanz: 0.9,
      fl: [1, 0, 0, 0, 0],
      bild: ['biene', 'schlag'],
      beine: 0.72,
      fuehler: 0.62,
      sprung: 1,
    },
    heupferd: {
      k: 'heupferd',
      kopf: [0.42, 0.02, 0.078, 0.11, 0.085],
      brust: [0.25, 0.045, 0.082, 0.105, 0.16],
      leib: [0.1, 0.56, 0.07, 0.09, 0.5, 0.35],
      neige: [0, -0.02],
      pelz: [0, 0],
      glanz: 0.45,
      fl: [1, 1.22, 0.3, 0.24, 0.12],
      bild: ['fliege', 'schlag'],
      beine: 0.95,
      fuehler: 1.25,
      sprung: 1,
    },
    wespe: {
      k: 'wespe',
      kopf: [0.42, 0, 0.13, 0.12, 0.075],
      brust: [0.23, 0.01, 0.128, 0.13, 0.15],
      leib: [0.075, 0.57, 0.142, 0.135, 0.56, 0.86],
      neige: [0.22, 0.12],
      pelz: [0.25, 0],
      glanz: 0.8,
      fl: [1, 0.78, 0.21, 0.24, 0.1],
      bild: ['biene', 'schlag'],
      beine: 1,
      fuehler: 0.22,
    },
  };
  const KIND = Object.fromEntries(Object.keys(T).map((k, i) => [k, i])),
    NK = Object.keys(T).length,
    NV = 9;
  function tafel() {
    const a = new Float32Array(NK * NV * 4);
    Object.values(T).forEach((t0, i) => {
      const t = Object.assign({}, t0.wie ? T[t0.wie] : null, t0),
        h = t.hfl || [0, 0, 0],
        o = i * NV * 4;
      a.set([t.kopf[0], t.kopf[1], t.kopf[2], t.kopf[3]], o);
      a.set([t.kopf[4], t.brust[0], t.brust[1], t.brust[4]], o + 4);
      a.set([t.brust[2], t.brust[3], t.leib[0], t.leib[1]], o + 8);
      a.set([t.leib[2], t.leib[3], t.leib[4], t.leib[5]], o + 12);
      a.set([t.neige[0], t.neige[1], t.pelz[0], t.glanz], o + 16);
      a.set([t.fl[1], t.fl[2], t.fl[3], t.fl[0]], o + 20);
      a.set([RID.indexOf(t.bild[0]), RID.indexOf(t.bild[1]), h[0], h[1]], o + 24);
      a.set([KOERPER.indexOf(t.k), t.beine, t.pelz[1], t.fuehler], o + 28);
      a.set([t.fl[4], h[2], t.hoeschen || t.falt || 0, t.sprung || 0], o + 32);
    });
    return a;
  }

  // ---------------- the shared body as triangles ----------------
  // aT: [part, side, u, angle]; parts: 0 head, 1 thorax, 2 abdomen, 3 leg, 4 feeler (side 0: the tongue), 5 fore wing, 6 hind wing, 7 a hair (side:
  // the part it grows on). aQ: more per part
  function netz() {
    const T4 = [],
      Q = [],
      I = [];
    let n = 0;
    const v = (t, q) => {
      T4.push(...t);
      Q.push(...q);
      return n++;
    };
    const RUND = 12;
    for (const [part, ringe] of [
      [0, 7],
      [1, 7],
      [2, 13],
    ]) {
      const s = n;
      for (let i = 0; i <= ringe; i++)
        for (let j = 0; j <= RUND; j++) v([part, 0, i / ringe, (j / RUND) * Math.PI * 2], [0, 0, 0]);
      for (let i = 0; i < ringe; i++)
        for (let j = 0; j < RUND; j++) {
          const a = s + i * (RUND + 1) + j,
            b = a + RUND + 1;
          // (outward: seen from outside counter-clockwise)
          I.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    // legs: hip – knee – foot, three-sided
    for (const side of [-1, 1])
      for (let l = 0; l < 3; l++) {
        const s = n;
        for (let k = 0; k <= 3; k++)
          for (let e = 0; e < 3; e++)
            v([3, side, l, k / 3], [Math.cos((e / 3) * 6.2832), Math.sin((e / 3) * 6.2832), 1 - k * 0.24]);
        for (let k = 0; k < 3; k++)
          for (let e = 0; e < 3; e++) {
            const a = s + k * 3 + e,
              b = s + k * 3 + ((e + 1) % 3);
            I.push(a, b, a + 3, b, b + 3, a + 3);
          }
      }
    // feelers: a thin three-sided rod with a bend, a knob at the end (butterflies)
    for (const side of [-1, 1]) {
      const s = n;
      for (let k = 0; k <= 2; k++)
        for (let e = 0; e < 3; e++) v([4, side, k / 2, 0], [Math.cos((e / 3) * 6.2832), Math.sin((e / 3) * 6.2832), 1]);
      for (let k = 0; k < 2; k++)
        for (let e = 0; e < 3; e++) {
          const a = s + k * 3 + e,
            b = s + k * 3 + ((e + 1) % 3);
          I.push(a, b, a + 3, b, b + 3, a + 3);
        }
    }
    // the tongue: a thin rod in six pieces
    {
      const s = n;
      for (let k = 0; k <= 6; k++)
        for (let e = 0; e < 3; e++) v([4, 0, k / 6, 0], [Math.cos((e / 3) * 6.2832), Math.sin((e / 3) * 6.2832), 1]);
      for (let k = 0; k < 6; k++)
        for (let e = 0; e < 3; e++) {
          const a = s + k * 3 + e,
            b = s + k * 3 + ((e + 1) % 3);
          I.push(a, b, a + 3, b, b + 3, a + 3);
        }
    }
    // the coat: single hairs, a sliver each, scattered evenly over head, thorax and abdomen (the back more than the belly)
    for (const [part, zahl] of [
      [0, 70],
      [1, 330],
      [2, 330],
    ])
      for (let i = 0; i < zahl; i++) {
        const u =
            part === 2
              ? 0.05 + 0.9 * ((i + 0.5) / zahl)
              : Math.acos(1 - 2 * (0.06 + 0.88 * ((i + 0.5) / zahl))) / Math.PI,
          ph = i * 2.39996 + part + (h01(i, 40 + part) - 0.5) * 0.4;
        if (Math.cos(ph) < -0.7 && i % 3) continue;
        const a = v([7, part, u, ph], [-1, h01(i, part), 0]);
        v([7, part, u, ph], [1, h01(i, part), 0]);
        v([7, part, u, ph], [0, h01(i, part), 1]);
        I.push(a, a + 1, a + 2);
      }
    // wings last: they are seen through (drawn over the body of the same insect)
    for (const part of [6, 5])
      for (const side of [-1, 1]) {
        const s = n,
          nu = 7,
          nc = 4;
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nc; j++) v([part, side, i / nu, j / nc], [0, 0, 0]);
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nc; j++) {
            const a = s + i * (nc + 1) + j,
              b = a + nc + 1;
            // the front face is the upper side
            if (side > 0) I.push(a, a + 1, b, a + 1, b + 1, b);
            else I.push(a, b, a + 1, a + 1, b, b + 1);
          }
      }
    const g = new THREE.InstancedBufferGeometry();
    // (three wants a „position“; the shader makes its own)
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Q), 3));
    g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T4), 4));
    g.setIndex(I);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    return g;
  }

  const LICHT = /* glsl */ `#include <packing>
uniform vec3 uL, uSo, uHi, uBo, uLa; uniform sampler2D tSM; uniform mat4 uSMx; uniform vec3 uSMw;
// is the sun on it? one look into the sun's own shadow map (its share of the atlas in uSMw.y; 0: no map)
float sonnig( vec3 p ) {
  if ( uSMw.x < 0.5 ) return 1.0;
  vec4 c = uSMx * vec4( p, 1.0 );
  c.xyz /= c.w;
  if ( c.x < 0.01 || c.y < 0.01 || c.x > 0.99 || c.y > 0.99 || c.z > 1.0 ) return 1.0;
  float d = unpackRGBAToDepth( textureLod( tSM, vec2( c.x * uSMw.y, c.y ), 0.0 ) );
  return step( c.z - uSMw.z, d );
}
`;
  const VS = /* glsl */ `attribute vec4 aT; attribute vec4 iP, iF, iU, iA, iL;
uniform vec4 uK[ ${NK * NV} ]; uniform vec4 uR[ ${RID.length} ]; uniform float uZ, uPx;
${LICHT}
varying vec2 vUv, vUv2; varying vec3 vN, vV; varying vec4 vM; varying vec3 vSo, vLa;
// vM: x what it is (0 body, 1 a wing with a picture, 2 a clear wing, 3 the smear), y shine, z hair, w glow
float schwell( float u, float a, float b ) { return pow( max( sin( 3.14159 * pow( u, a ) ), 0.0 ), b ); }
vec2 feld( vec4 r, vec2 q ) { return mix( r.xy, r.zw, q ); }
vec4 k0, k1, k2, k3, k4, k5, k6, k7, k8; float neig;
// a point of the body: head (0), thorax (1), abdomen (2); u from the front to the back, ph round it (0: the back)
void rumpf( float part, float u, float ph, out vec3 p, out vec3 n, out vec2 uv ) {
  float sp = sin( ph ), cp = cos( ph ), r, y, dr;
  if ( part < 1.5 ) {
    r = sin( 3.14159 * u ); y = cos( 3.14159 * u );
    vec4 h = part < 0.5 ? vec4( k0.zw, k1.x, 0.0 ) : vec4( k2.xy, k1.w, 0.0 );
    vec3 c = part < 0.5 ? vec3( 0.0, k0.xy ) : vec3( 0.0, k1.yz );
    p = c + vec3( sp * r * h.x, y * h.z, cp * r * h.y );
    n = normalize( vec3( sp * r / h.x, y / h.z, cp * r / h.y ) );
  } else {
    // (rings closer together at both ends)
    float w = 0.5 - 0.5 * cos( 3.14159 * u );
    r = schwell( w, k3.z, k3.w );
    dr = schwell( min( w + 0.02, 1.0 ), k3.z, k3.w ) - schwell( max( w - 0.02, 0.0 ), k3.z, k3.w );
    if ( w < 0.005 || w > 0.995 ) r = 0.0;
    u = w;
    p = vec3( sp * r * k3.x, - w * k2.w, cp * r * k3.y );
    n = normalize( vec3( sp / k3.x, dr / ( 0.04 * k2.w ), cp / k3.y ) );
    if ( w < 0.005 ) n = vec3( 0.0, 1.0, 0.0 );
    if ( w > 0.995 ) n = vec3( 0.0, -1.0, 0.0 );
    float cn = cos( neig * ( 0.4 + 0.8 * w ) ), sn = sin( neig * ( 0.4 + 0.8 * w ) );
    p.yz = vec2( p.y * cn + p.z * sn, p.y * sn + p.z * cn );
    n.yz = vec2( n.y * cn + n.z * sn, n.y * sn + n.z * cn );
    p += vec3( 0.0, k2.z, k1.z );
  }
  float v = acos( clamp( cp, -1.0, 1.0 ) ) / 3.14159;
  float x0 = part < 0.5 ? 0.0 : part < 1.5 ? 48.0 : 112.0, x1 = part < 0.5 ? 47.0 : part < 1.5 ? 111.0 : 255.0;
  uv = vec2( mod( k7.x, 2.0 ) * 256.0 + mix( x0 + 0.8, x1 - 0.3, u ), 384.0 + floor( k7.x * 0.5 ) * ${ZH}.0 + mix( 0.8, ${ZH - 0.8}, v ) ) / 512.0;
}
void main() {
  int k = int( iA.x + 0.5 ) * ${NV};
  k0 = uK[ k ]; k1 = uK[ k + 1 ]; k2 = uK[ k + 2 ]; k3 = uK[ k + 3 ]; k4 = uK[ k + 4 ]; k5 = uK[ k + 5 ]; k6 = uK[ k + 6 ]; k7 = uK[ k + 7 ]; k8 = uK[ k + 8 ];
  float part = aT.x, side = aT.y, luft = iA.z, bild = iA.y, poll = 0.0;
  vec3 p = vec3( 0.0 ), n = vec3( 0.0, 0.0, 1.0 );
  vM = vec4( 0.0, k4.w, 0.0, 0.0 );
  vUv = vUv2 = vec2( 0.0 );
  // the abdomen breathes; it hangs in flight
  neig = mix( k4.y, k4.x, luft ) + 0.05 * sin( uZ * 9.0 + bild * 40.0 ) * ( 1.0 - luft );
  if ( part < 2.5 ) {
    rumpf( part, aT.z, aT.w, p, n, vUv );
    vM.z = part < 1.5 ? k4.z : k7.z;
    if ( part < 0.5 ) vM.yz = vec2( max( k4.w, 0.5 ), k4.z * 0.5 );
  } else if ( part > 6.5 ) {
    // a hair: out of the skin and swept back, no two alike; grown only when the insect is large in the picture (thinner than a pixel it would flicker)
    float fell = ( side < 0.5 ? 0.7 * k4.z : side < 1.5 ? k4.z : k7.z ), z1 = position.y, z2 = fract( z1 * 17.31 ), z3 = fract( z1 * 91.7 );
    float len = max( 0.0, fell - 0.12 ) * ( k5.w < 0.5 ? 0.028 + 0.03 * z2 : 0.04 + 0.06 * z2 ) * smoothstep( 38.0, 85.0, iP.w * uPx / max( distance( cameraPosition, iP.xyz ), 0.03 ) );
    if ( len < 0.004 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    rumpf( side, aT.z, aT.w, p, n, vUv );
    // (on the thorax they stand up, on the abdomen they lie back)
    vec3 ri = normalize( n + vec3( 0.55 * ( z1 - 0.5 ), - ( side < 1.5 ? 0.35 : 0.95 ) - 0.3 * z2, 0.55 * ( z3 - 0.5 ) ) ), qu = normalize( cross( ri, vec3( 0.13, 0.97, 0.2 ) ) );
    p += position.z > 0.5 ? ri * len : qu * position.x * 0.0034 - n * 0.006;
    n = normalize( n + ri * 0.5 );
    vM = vec4( 0.0, 0.0, 0.28, 0.0 );
  } else if ( part < 3.5 ) {
    // a leg: hip under the thorax, the knee out and up, the foot on the ground; in flight they hang down and back
    float l = aT.z, t = aT.w, ll = k7.y;
    vec3 a = vec3( side * k2.x * 0.55, k1.y + ( 1.0 - l ) * k1.w * 0.62, k1.z - k2.y * 0.6 );
    vec3 bS = a + vec3( side * 0.15, ( 0.9 - l ) * 0.17, 0.07 ) * ll, cS = a + vec3( side * ( 0.25 + 0.03 * l ), ( 0.95 - l ) * 0.34, - 0.16 ) * ll;
    cS.z = -0.235;
    vec3 bF = a + vec3( side * 0.07, -0.02 - 0.03 * l, -0.12 ) * ll, cF = a + vec3( side * 0.05, -0.12 - 0.09 * l, -0.24 - 0.04 * l ) * ll;
    // to jump with: the knee high over the back, the thigh thick, the shin long
    float spr = k8.w * step( 1.5, l );
    bS = mix( bS, a + vec3( side * 0.09, -0.3, 0.27 ), spr ); cS = mix( cS, vec3( a.x + side * 0.12, a.y - 0.52, -0.235 ), spr );
    bF = mix( bF, a + vec3( side * 0.07, -0.34, 0.02 ), spr ); cF = mix( cF, a + vec3( side * 0.08, -0.72, -0.06 ), spr );
    vec3 b = mix( bS, bF, luft ), c = mix( cS, cF, luft );
    vec3 m = t < 0.34 ? mix( a, b, t / 0.3334 ) : t < 0.67 ? mix( b, c, 0.45 ) : c;
    n = normalize( vec3( position.x, position.y * 0.7, position.y ) );
    // pollen packed on the shins of the hind legs, the more the longer it has been out
    poll = k8.z * step( 1.5, l ) * step( 0.3, t ) * step( t, 0.7 ) * max( - iA.w, 0.0 );
    p = m + n * ( 0.017 * position.z * ( k5.w > 1.5 ? 0.45 : k5.w < 0.5 ? 0.7 : 1.0 ) * ( 1.0 + spr * 3.4 * step( t, 0.2 ) ) + 0.038 * poll );
    vUv = vec2( mod( k7.x, 2.0 ) * 256.0 + 58.0 + 7.0 * step( 0.5, t ), 384.0 + floor( k7.x * 0.5 ) * ${ZH}.0 + ${ZH - 1.5} ) / 512.0;
    vM = vec4( 0.0, 0.3, -1.0, 0.0 );
  } else if ( part < 4.5 && abs( side ) < 0.5 ) {
    // the tongue of bees and butterflies: at rest let down in a bow into the blossom before the forefeet, in flight rolled up under the head
    float t = aT.z, stich = step( 2.0, k7.y ), hat = k5.w < 0.5 ? 1.0 - step( 0.5, k8.z ) : k5.w < 1.5 && ( k4.z > 0.5 || stich > 0.5 ) ? 1.0 : 0.0;
    if ( hat < 0.5 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
    vec3 a = vec3( 0.0, k0.x + k1.x * 0.7, k0.y - k0.w * 0.6 );
    float bo = k5.w < 0.5 ? 0.15 : 0.05, ro = 0.036 * ( 1.0 - 0.72 * t ), dw = t * 10.0;
    vec3 ab = vec3( 0.0, a.y + bo * sin( 2.7 * t ) + 0.03 * t, mix( a.z, -0.237, t * ( 0.35 + 0.65 * t ) ) );
    vec3 zu = a + vec3( 0.0, 0.03 - ro * cos( dw ) + 0.036, - 0.02 - ro * sin( dw ) );
    n = normalize( vec3( position.x, position.y * 0.6, position.y * 0.8 ) );
    // (a mosquito's is straight and stiff)
    p = mix( mix( ab, zu, luft ), a + vec3( 0.0, 0.3, -0.24 ) * t, stich ) + n * 0.0075 * ( 1.0 - 0.45 * t );
    vUv = vec2( mod( k7.x, 2.0 ) * 256.0 + 30.0, 384.0 + floor( k7.x * 0.5 ) * ${ZH}.0 + 5.0 ) / 512.0;
    vM = vec4( 0.0, 0.4, -1.0, 0.0 );
  } else if ( part < 4.5 ) {
    float t = aT.z, la = k7.w;
    vec3 a = vec3( side * k0.z * 0.35, k0.x + k1.x * 0.6, k0.y + k0.w * 0.55 ),
      d = k5.w < 0.5 ? vec3( side * 0.42, 0.86, 0.36 ) : vec3( side * ( 0.35 + 0.35 * t ), 0.8, 0.3 - 0.75 * t );
    n = normalize( vec3( position.x, 0.2, position.y ) );
    p = a + d * la * t + n * ( k5.w < 0.5 ? ( k8.z > 0.5 ? 0.0075 - 0.003 * t : 0.009 + 0.014 * step( 0.9, t ) ) : la > 0.5 ? 0.0062 - 0.0035 * t : 0.012 );
    vUv = vec2( mod( k7.x, 2.0 ) * 256.0 + 20.0, 384.0 + floor( k7.x * 0.5 ) * ${ZH}.0 + 1.5 ) / 512.0;
    vM = vec4( 0.0, 0.2, -1.0, 0.0 );
  } else {
    float s = aT.z, c = aT.w, hint = step( 5.5, part ), art = k5.w;
    vec3 w = vec3( side * 0.03, k5.z, k8.x + k1.z );
    if ( art < 0.5 ) {
      // butterfly: the plate holds both wings of a side; hinged on the body, the tips lag behind the stroke (iU.w: its speed)
      if ( hint > 0.5 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
      float th = iF.w - 0.3 * iU.w * s * s, cs = cos( th ), sn = sin( th );
      // (a moth at rest lays them back over its abdomen, one over the other)
      float zk = k8.z * ( 1.0 - luft ) * 1.02, cz = cos( zk ), sz = sin( zk );
      vec3 d = vec3( side * cs * cz, - sz, sn * cz ), ch = vec3( side * sz * 0.9, cz, 0.0 );
      p = w + d * s * k5.x + ch * ( 0.47 - c ) * k5.y;
      p.z += zk * ( 0.012 * side - 0.05 * s );
      // (a little hollow, not a sheet of card)
      vec3 o = normalize( cross( d, ch ) ) * side;
      p += o * ( 0.05 * sin( 3.14159 * s ) * ( 1.0 - 1.6 * abs( c - 0.45 ) ) * k5.x );
      n = o;
      vec4 r0 = uR[ int( k6.x + 0.5 ) ], r1 = uR[ int( k6.y + 0.5 ) ];
      vUv = feld( r0, vec2( s, c ) ); vUv2 = feld( r1, vec2( s, c ) );
      vM = vec4( 1.0, 0.12, 0.0, 0.0 );
    } else if ( art < 1.5 ) {
      if ( hint > 0.5 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
      float bl = iU.w;
      // in flight: the fan the wing sweeps, tilted forward; at rest: laid back over the abdomen (iF.w: how far they spread)
      float an = ( 0.5 - c ) * 2.3 + 0.1, ti = 0.34;
      vec3 fw = vec3( 0.0, cos( ti ), - sin( ti ) );
      vec3 pf = w + ( vec3( side * cos( an ), 0.0, 0.0 ) + fw * sin( an ) ) * s * k5.x;
      pf.z += 0.12 * s;
      float sw = 0.16 + iF.w, cs = cos( sw ), sn = sin( sw );
      vec3 d = vec3( side * sn, - cs, 0.03 ), e = vec3( side * cs, sn, -0.2 );
      vec3 pr = w + d * s * k5.x * 0.98 + e * ( ( 0.36 - c ) * -1.0 ) * k5.y * 0.72 * ( iF.w > 0.2 ? 1.0 : 0.8 );
      pr.z += 0.02;
      // like a roof along the body: the ridge above the back, the leaf hanging down beside it, narrow towards its round end
      if ( k8.w > 0.5 ) { float q = sin( 1.5708 * s ); pr = vec3( side * ( 0.012 + 0.075 * sqrt( c ) ), w.y - q * k5.x, w.z + 0.035 - q * 0.05 - ( 0.08 + 0.92 * c ) * k5.y * ( 0.75 + 0.25 * q ) * sqrt( max( 0.0, 1.0 - pow( q, 7.0 ) ) ) ); }
      if ( bl > 0.5 ) { p = pf; n = normalize( cross( vec3( 1.0, 0.0, 0.0 ), fw ) ); vUv = feld( uR[ int( k6.y + 0.5 ) ], vec2( s, c ) ); vM = vec4( 3.0, 0.0, 0.0, 0.0 ); }
      else { p = pr; n = normalize( k8.w > 0.5 ? vec3( side, 0.0, 0.45 ) : vec3( side * 0.2, 0.0, 1.0 ) ); vUv = feld( uR[ int( k6.x + 0.5 ) ], vec2( s, c ) ); vM = vec4( 2.0, 0.9, 0.0, 0.0 ); }
      vUv2 = vUv;
      // (the leaf in the colours of the body: back and side of the abdomen's strip)
      if ( k8.w > 0.5 && bl < 0.5 ) { vUv = vUv2 = vec2( mod( k7.x, 2.0 ) * 256.0 + 124.0 + 120.0 * s, 384.0 + floor( k7.x * 0.5 ) * ${ZH}.0 + 0.8 + ${ZH * 0.62} * c ); vM = vec4( 0.0, 0.16, 0.0, 0.0 ); }
    } else {
      // dragonfly: four wings of their own, the hind pair half a beat behind; damselflies fold them over the back at rest
      float L = hint > 0.5 ? k6.z : k5.x, B = hint > 0.5 ? k6.w : k5.y;
      w.y = hint > 0.5 ? k8.y : k5.z;
      float th = luft > 0.5 ? ( hint > 0.5 ? - iF.w * 0.9 : iF.w ) : iF.w;
      float fo = art > 2.5 ? ( 1.0 - luft ) * 1.15 : 0.0;
      // sideways, then swept back when folded
      vec3 d = vec3( side * cos( th ), 0.0, sin( th ) );
      vec3 b = vec3( 0.0, 1.0, 0.0 );
      vec3 d2 = normalize( mix( d, vec3( side * 0.05, -0.92, 0.38 ), clamp( fo, 0.0, 1.0 ) ) );
      b = normalize( mix( b, vec3( 0.0, 0.38, 0.92 ), clamp( fo, 0.0, 1.0 ) ) );
      p = w + d2 * s * L + b * ( 0.42 - c ) * B;
      n = normalize( cross( d2, b ) ) * side;
      if ( n.z < 0.0 && fo < 0.5 ) n = - n;
      vUv = feld( uR[ int( ( hint > 0.5 ? k6.y : k6.x ) + 0.5 ) ], vec2( s, c ) ); vUv2 = vUv;
      vM = vec4( art > 2.5 && k4.w > 1.0 ? 1.0 : 2.0, 1.0, 0.0, 0.0 );
    }
    vUv /= 512.0; vUv2 /= 512.0;
  }
  // into the world: right = forward × up
  vec3 F = iF.xyz, U = iU.xyz, Rr = cross( F, U );
  vec3 wp = iP.xyz + iP.w * ( Rr * p.x + F * p.y + U * p.z );
  vN = Rr * n.x + F * n.y + U * n.z;
  vV = cameraPosition - wp;
  vSo = uSo * sonnig( iP.xyz + U * iP.w * 0.6 );
  vLa = iL.xyz;
  vM.w = poll > 0.0 ? - poll : max( iA.w, 0.0 );
  gl_Position = projectionMatrix * viewMatrix * vec4( wp, 1.0 );
}`;
  const FS = /* glsl */ `uniform sampler2D tB; uniform vec3 uL, uHi, uBo, uLa;
varying vec2 vUv, vUv2; varying vec3 vN, vV; varying vec4 vM; varying vec3 vSo, vLa;
// the picture, never so small that the strips of two kinds run together
vec4 hol( vec2 uv, float mx ) { vec2 a = dFdx( uv ) * 512.0, b = dFdy( uv ) * 512.0; return textureLod( tB, uv, clamp( 0.5 * log2( max( dot( a, a ), dot( b, b ) ) + 1e-6 ) - 0.35, 0.0, mx ) ); }
void main() {
  vec3 v = normalize( vV ), n = normalize( vN );
  vec3 c; float a = 1.0;
  // a lamp near by (its direction, as long as it is strong)
  float ls = length( vLa ); vec3 la = ls > 1e-4 ? vLa / ls : n;
  if ( vM.x < 0.5 ) {
    vec4 t = hol( vUv, 2.0 );
    vec3 col = vM.z < -0.5 ? t.rgb * 0.45 : t.rgb;
    col = mix( col, vec3( 0.78, 0.4, 0.045 ), clamp( - vM.w, 0.0, 1.0 ) );
    float nl = dot( n, uL ), nv = max( dot( n, v ), 0.0 ), hair = max( vM.z, 0.0 );
    vec3 amb = mix( uBo, uHi, n.y * 0.5 + 0.5 );
    // hair lets the light creep round, chitin does not
    c = col * ( vSo * max( 0.0, ( nl + 0.35 * hair ) / ( 1.0 + 0.35 * hair ) ) * 0.3183 + amb );
    c += col * vSo * hair * 0.22 * pow( 1.0 - nv, 2.0 ) * max( 0.0, nl + 0.6 );
    c += col * uLa * ls * ( 0.05 + max( 0.0, ( dot( n, la ) + 0.3 ) / 1.3 ) );
    float g = max( vM.y, 0.0 ) * ( 1.0 - 0.75 * hair );
    vec3 h = normalize( uL + v );
    c += g * ( vSo * pow( max( dot( n, h ), 0.0 ), 38.0 ) * 0.22 + uHi * 0.35 * pow( 1.0 - nv, 3.0 ) * max( 0.0, n.y + 0.4 ) );
    // a furry outline is never sharp
    a = mix( 1.0, smoothstep( 0.0, 0.42, nv + 0.12 ), hair * 0.85 );
    // the light of a glow-worm: the pale end of its belly
    c += max( vM.w, 0.0 ) * vec3( 0.55, 1.0, 0.12 ) * smoothstep( 0.55, 0.8, t.g ) * 2.6;
  } else {
    vec4 t = hol( gl_FrontFacing ? vUv : vUv2, vM.x > 2.5 ? 2.0 : 3.5 );
    if ( t.a < 0.012 ) discard;
    if ( ! gl_FrontFacing ) n = - n;
    if ( dot( n, v ) < 0.0 ) n = - n;
    float nl = dot( n, uL );
    vec3 amb = mix( uBo, uHi, n.y * 0.5 + 0.5 );
    // light from the other side shines through (a butterfly against the sun glows)
    float durch = vM.x < 1.5 ? 0.5 : 0.8;
    c = t.rgb * ( vSo * ( max( nl, 0.0 ) + durch * max( - nl, 0.0 ) ) * 0.3183 + amb + uLa * ls * ( 0.12 + 0.88 * abs( dot( n, la ) ) ) );
    vec3 h = normalize( uL + v );
    float sp = pow( abs( dot( n, h ) ), 60.0 );
    // a clear wing flashes in the sun, with a breath of colour
    a = t.a;
    if ( vM.x > 1.5 && vM.x < 2.5 ) {
      c += vSo * sp * ( 0.9 + 0.5 * cos( vec3( 0.0, 2.1, 4.2 ) + dot( n, v ) * 14.0 ) ) * 0.9;
      a = min( 1.0, a * ( 1.0 + 1.6 * sp ) );
    } else if ( vM.x < 1.5 && vM.y > 0.9 ) c += vSo * sp * vec3( 0.12, 0.3, 0.5 ) + uHi * vec3( 0.006, 0.022, 0.055 );
  }
  gl_FragColor = vec4( c, a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // (the cover last: tone mapping and the screen's curve belong to the colour alone)
  gl_FragColor.rgb *= gl_FragColor.a;
}`;
  // ---------------- far off, and the smallest: points ----------------
  // iP: place and size (m); iC: colour (linear) and how much of it covers; iG: x glow (light of its own), y how long a streak its flight
  // draws (m, along iV)
  const PVS = /* glsl */ `attribute vec4 iC; attribute vec4 iV; uniform float uPx;
${LICHT}
varying vec4 vC; varying vec3 vG; varying vec3 vS;
void main() {
  vec4 q = viewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * q;
  float px = uPx / max( - q.z, 0.05 );
  // the way it flies, as a streak on the picture
  vec4 e = projectionMatrix * viewMatrix * vec4( position + iV.xyz, 1.0 );
  vec2 d = ( e.xy / max( e.w, 1e-3 ) - gl_Position.xy / max( gl_Position.w, 1e-3 ) ) * uPx * 0.5;
  float w = abs( iV.w ), glut = step( iV.w, 0.0 ) * step( 1e-6, w );
  // against the low sun tiny wings light up like gold dust
  float gegen = pow( max( dot( normalize( position - cameraPosition ), uL ), 0.0 ), 10.0 );
  float gr = max( iC.w * px, 0.0 ), sm = max( gr, glut > 0.5 ? 2.5 : 1.35 );
  float l = min( length( d ), 14.0 );
  vS = vec3( l > 0.6 ? normalize( d ) : vec2( 1.0, 0.0 ), l / ( sm + l ) );
  gl_PointSize = min( ( sm + l ) * ( glut > 0.5 ? 4.0 : 1.25 ), 64.0 );
  // smaller than a pixel: fainter, not bigger
  float deck = min( 1.0, gr * gr / ( sm * sm ) + 0.2 ) * ( sm / ( sm + 0.6 * l ) );
  vC = vec4( iC.rgb * ( uSo * sonnig( position ) * ( 0.16 + 0.75 * gegen ) + mix( uBo, uHi, 0.6 ) + uLa * max( iV.w, 0.0 ) ), deck * ( glut > 0.5 ? 0.0 : 1.0 ) );
  vG = glut * w * iC.rgb;
}`;
  const PFS = /* glsl */ `varying vec4 vC; varying vec3 vG; varying vec3 vS;
void main() {
  vec2 q = ( gl_PointCoord - 0.5 ) * 2.0; q.y = - q.y;
  if ( vC.a > 0.0 ) {
    vec2 r = vec2( dot( q, vS.xy ), dot( q, vec2( - vS.y, vS.x ) ) );
    r.y /= max( 1.0 - vS.z, 0.12 );
    float a = vC.a * ( 1.0 - smoothstep( 0.45, 1.0, dot( r, r ) ) );
    if ( a < 0.004 ) discard;
    gl_FragColor = vec4( vC.rgb, a );
  } else {
    float d = dot( q, q ), k = exp( - d * 26.0 ) * 5.0 + exp( - d * 5.0 ) * 0.55;
    if ( d > 1.0 ) discard;
    gl_FragColor = vec4( vG * k * ( 1.0 - d ), 1.0 );
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vC.a > 0.0 ? vec4( gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a ) : vec4( gl_FragColor.rgb, 0.0 );
}`;
  const leer = () => {
    const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  };

  // the picture as data, its colours not multiplied by their cover (a browser does that before the screen's curve is taken off: a clear wing
  // came out five times too dark), and under the clear pixels the mean colour of their wing, so that no edge turns dark in the smaller pictures
  function* daten(cv) {
    const im = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, N, N),
      d = new Uint8Array(im.data.buffer.slice(0));
    for (const [x0, y0, x1, y1] of Object.values(RECT)) {
      yield;
      let r = 0,
        g = 0,
        b = 0,
        s = 0;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const o = (y * N + x) * 4,
            a = d[o + 3];
          r += d[o] * a;
          g += d[o + 1] * a;
          b += d[o + 2] * a;
          s += a;
        }
      if (!s) continue;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const o = (y * N + x) * 4;
          if (d[o + 3] > 6) continue;
          d[o] = r / s;
          d[o + 1] = g / s;
          d[o + 2] = b / s;
        }
    }
    return d;
  }

  // everything made piece by piece: each next() a millisecond or two, the finished thing as its return value (whoever is in no hurry spreads it over some
  // frames); neu(o) the same at once
  function* bauen({ nah = 48, fern = 260 } = {}) {
    const cv = yield* malen(document.createElement('canvas'));
    yield;
    const tB = new THREE.DataTexture(yield* daten(cv), N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    yield;
    tB.colorSpace = THREE.SRGBColorSpace;
    tB.generateMipmaps = true;
    tB.minFilter = THREE.LinearMipmapLinearFilter;
    tB.magFilter = THREE.LinearFilter;
    tB.needsUpdate = true;
    const U = {
      uL: { value: new THREE.Vector3(0.4, 0.8, 0.45) },
      uSo: { value: new THREE.Color(3.4, 3.2, 2.9) },
      uHi: { value: new THREE.Color(0.55, 0.65, 0.8) },
      uBo: { value: new THREE.Color(0.18, 0.2, 0.12) },
      // the light of lamps and candles
      uLa: { value: new THREE.Color(1, 0.66, 0.34) },
      uZ: { value: 0 },
      uPx: { value: 700 },
      tB: { value: tB },
      tSM: { value: leer() },
      uSMx: { value: new THREE.Matrix4() },
      uSMw: { value: new THREE.Vector3(0, 1, 0.0006) },
      uK: { value: tafel() },
      uR: { value: new Float32Array(RID.flatMap(r => RECT[r].map((v, i) => v + (i < 2 ? 0.75 : -0.75)))) },
    };
    const PM = {
      uniforms: U,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquation: THREE.AddEquation,
      fog: false,
    };
    const g = netz(),
      A = {};
    for (const k of ['iP', 'iF', 'iU', 'iA', 'iL']) {
      A[k] = new THREE.InstancedBufferAttribute(new Float32Array(nah * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, A[k]);
    }
    g.instanceCount = 0;
    const M = new THREE.ShaderMaterial(
      Object.assign({}, PM, { vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, depthWrite: true })
    );
    M.name = 'insekten-nah';
    const nm = new THREE.Mesh(g, M);
    nm.name = 'insekten nah';
    const pg = new THREE.BufferGeometry(),
      B = {
        position: new THREE.BufferAttribute(new Float32Array(fern * 3), 3).setUsage(THREE.DynamicDrawUsage),
        iC: new THREE.BufferAttribute(new Float32Array(fern * 4), 4).setUsage(THREE.DynamicDrawUsage),
        iV: new THREE.BufferAttribute(new Float32Array(fern * 4), 4).setUsage(THREE.DynamicDrawUsage),
      };
    for (const [k, b] of Object.entries(B)) pg.setAttribute(k, b);
    pg.setDrawRange(0, 0);
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const PMt = new THREE.ShaderMaterial(
      Object.assign({}, PM, { vertexShader: PVS, fragmentShader: PFS, depthWrite: false })
    );
    PMt.name = 'insekten-fern';
    const pm = new THREE.Points(pg, PMt);
    pm.name = 'insekten fern';
    for (const m of [nm, pm]) {
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = false;
      m.userData.noMerge = true;
      m.renderOrder = 3;
      m.visible = false;
    }
    let n1 = 0,
      n2 = 0;
    const p1 = A.iP.array,
      f1 = A.iF.array,
      u1 = A.iU.array,
      a1 = A.iA.array,
      l1 = A.iL.array;
    return {
      nah: nm,
      fern: pm,
      U,
      bild: cv,
      tris: g.index.count / 3,
      get n() {
        return [n1, n2];
      },
      anfang() {
        n1 = n2 = 0;
      },
      // one near: site coordinates (x east, y north, z up); f, u forward and up; fl the wing angle, bl the blur (butterflies: how fast the
      // wing moves, −1…1), art the row of the table, muster 0–1, luft 1 in flight – 0 sitting, glut the glow, lampe [x, y, z] towards a lamp, as long
      // as its light is strong there
      einer(x, y, z, gr, f, u, fl, bl, art, muster, luft, glut, lampe) {
        if (n1 >= nah) return false;
        const o = n1++ * 4;
        p1[o] = x;
        p1[o + 1] = z;
        p1[o + 2] = -y;
        p1[o + 3] = gr;
        f1[o] = f[0];
        f1[o + 1] = f[2];
        f1[o + 2] = -f[1];
        f1[o + 3] = fl;
        u1[o] = u[0];
        u1[o + 1] = u[2];
        u1[o + 2] = -u[1];
        u1[o + 3] = bl;
        a1[o] = art;
        a1[o + 1] = muster;
        a1[o + 2] = luft;
        a1[o + 3] = glut || 0;
        l1[o] = lampe ? lampe[0] : 0;
        l1[o + 1] = lampe ? lampe[2] : 0;
        l1[o + 2] = lampe ? -lampe[1] : 0;
        return true;
      },
      // one far: colour linear [r, g, b], gr its size (m), (vx, vy, vz) the way it flew while the picture was taken (m); glut > 0: a light;
      // lampe: how strongly a lamp near by lights it
      punkt(x, y, z, gr, c, vx, vy, vz, glut, lampe) {
        if (n2 >= fern) return false;
        const i = n2++,
          a = B.position.array,
          b = B.iC.array,
          d = B.iV.array;
        a[i * 3] = x;
        a[i * 3 + 1] = z;
        a[i * 3 + 2] = -y;
        b[i * 4] = c[0];
        b[i * 4 + 1] = c[1];
        b[i * 4 + 2] = c[2];
        b[i * 4 + 3] = gr;
        d[i * 4] = vx;
        d[i * 4 + 1] = vz;
        d[i * 4 + 2] = -vy;
        d[i * 4 + 3] = glut ? -glut : lampe || 0;
        return true;
      },
      ende() {
        g.instanceCount = n1;
        nm.visible = n1 > 0;
        if (n1)
          for (const k of ['iP', 'iF', 'iU', 'iA', 'iL']) {
            A[k].clearUpdateRanges();
            A[k].addUpdateRange(0, n1 * 4);
            A[k].needsUpdate = true;
          }
        pg.setDrawRange(0, n2);
        pm.visible = n2 > 0;
        if (n2)
          for (const [k, b] of Object.entries(B)) {
            b.clearUpdateRanges();
            b.addUpdateRange(0, n2 * b.itemSize);
            b.needsUpdate = true;
          }
      },
    };
  }
  const neu = o => ganz(bauen(o));
  return { KIND, T, RECT, KOERPER, male, bauen, neu };
})();
if (typeof window !== 'undefined') window.INSBILD = INSBILD;
