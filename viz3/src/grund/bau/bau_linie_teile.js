// ===================== bau3d: hedges, fences, walls – what today's makers do not have, and their materials (BAULINTEILE, pure) =====================
import { BAUNETZ } from './bau_netz.js';
export const BAULINTEILE = (() => {
  const { farbe } = BAUNETZ,
    { max, min, hypot, floor, ceil, round, sin, cos, PI } = Math;
  const rnd = (i, k = 0) => {
    const v = sin(i * 127.1 + k * 311.7 + 4.1) * 43758.5453;
    return v - floor(v);
  };
  // the line as a way: the place at s metres { x, y, tx, ty, nx, ny (left) }; its points
  function weg(P) {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const G = S[S.length - 1];
    const at = s => {
      let i = 0;
      while (i < P.length - 2 && S[i + 1] < s) i++;
      const l = S[i + 1] - S[i] || 1,
        t = (s - S[i]) / l,
        tx = (P[i + 1][0] - P[i][0]) / l,
        ty = (P[i + 1][1] - P[i][1]) / l;
      return { x: P[i][0] + tx * l * t, y: P[i][1] + ty * l * t, tx, ty, nx: -ty, ny: tx, i };
    };
    return { P, S, G, at };
  }
  // the ground under a wall: the lower side of it, the same across its thickness
  function mauergrund(P, b, hoehe) {
    const W = weg(P);
    let hint = 0;
    return (x, y) => {
      // the nearest piece of the line, from where it was last
      let best = 1e9,
        q = null;
      for (let k = 0; k < P.length - 1; k++) {
        const i = (hint + k) % (P.length - 1),
          a = P[i],
          c = P[i + 1],
          dx = c[0] - a[0],
          dy = c[1] - a[1],
          l2 = dx * dx + dy * dy || 1,
          t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)),
          px = a[0] + dx * t,
          py = a[1] + dy * t,
          e = (x - px) ** 2 + (y - py) ** 2;
        if (e < best) {
          best = e;
          const l = Math.sqrt(l2);
          q = [px, py, -dy / l, dx / l, i];
          if (e < (b * 0.55) ** 2 && !k) break;
        }
      }
      hint = q[4];
      return min(
        hoehe(q[0] + (q[2] * b) / 2, q[1] + (q[3] * b) / 2),
        hoehe(q[0] - (q[2] * b) / 2, q[1] - (q[3] * b) / 2)
      );
    };
  }
  // the bare earth a hedge stands in: a little dome whose edges dip into the ground
  function erdstreifen(N, P, b, hoehe) {
    const W = weg(P),
      n = max(1, ceil(W.G / 0.7)),
      t = N.teil('linie-erde'),
      k = t.pos.length / 3,
      R = [-0.62, -0.36, 0, 0.36, 0.62],
      Z = [-0.05, 0.025, 0.05, 0.025, -0.05];
    for (let i = 0; i <= n; i++) {
      const q = W.at((W.G * i) / n);
      R.forEach((r, j) => {
        const v = r * b * (0.93 + 0.14 * rnd(i, j)),
          x = q.x + q.nx * v,
          y = q.y + q.ny * v;
        t.pos.push(x, y, hoehe(x, y) + Z[j]);
        t.nor.push(q.nx * r * 0.4, q.ny * r * 0.4, 0.95);
        t.uv.push(x, y);
        t.col.push(0.8, 0.72, 0.62);
      });
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const a = k + i * 5 + j;
        t.idx.push(a, a + 6, a + 5, a, a + 1, a + 6);
      }
  }

  function schlicht(N, typ, Z, P, H) {}
  const matte = () => {},
    bretter = () => {},
    gitter = () => {},
    weide = () => {},
    ziegel = () => {},
    beton = () => {},
    putz = () => {},
    gabione = () => {};

  // ---------------------------------------------------------------- materials ----------------------------------------------------------------
  // the year of the leaves: factors on the picture (June: 1), as in gbau/gb_linie_bild.js JAHR; the third number is the alpha test, 9 – none
  const JAHR = {
    hb: [[1, [2.7, 0.74, 1.25]], [105, [2.7, 0.74, 1.25]], [128, [1.7, 1.6, 1.15]], [160, [1, 1, 1]], [262, [1.05, 0.96, 0.95]], [288, [3.4, 1.5, 0.85]], [312, [3.2, 0.98, 1]], [366, [2.7, 0.74, 1.25]]], // prettier-ignore
    ig: [[1, [1.05, 0.88, 0.95]], [100, [1.05, 0.9, 0.95]], [135, [1.25, 1.25, 1.05]], [170, [1, 1, 1]], [300, [1, 0.96, 0.98]], [366, [1.05, 0.88, 0.95]]], // prettier-ignore
    so: [[1, [1.6, 1.5, 0.95], 9], [102, [1.6, 1.5, 0.95], 9], [103, [1.6, 1.5, 0.95], 0.94], [128, [1.32, 1.34, 1], 0.5], [156, [1, 1, 1], 0.42], [262, [1.02, 0.94, 0.9], 0.42], [286, [2.1, 1.16, 0.7], 0.45], [306, [2.5, 1, 0.6], 0.66], [318, [2.2, 0.82, 0.6], 0.95], [319, [2.2, 0.82, 0.6], 9], [366, [2.2, 0.82, 0.6], 9]], // prettier-ignore
    // privet keeps half its leaves through a mild winter, dull and thin
    lg: [[1, [1.25, 0.86, 0.95], 0.62], [95, [1.25, 0.9, 0.95], 0.62], [120, [1.3, 1.35, 1], 0.46], [156, [1, 1, 1], 0.42], [290, [1.02, 0.95, 0.92], 0.42], [335, [1.2, 0.88, 0.92], 0.56], [366, [1.25, 0.86, 0.95], 0.62]], // prettier-ignore
  };
  // from which day to which flowers and berries are seen
  const ZEIT = { fr: [96, 128], ma: [122, 158], ju: [146, 188], ro: [150, 288], he: [232, 345] };
  const BLATT = { hb: ['hecke', 'hb'], ig: ['hecke', 'ig'], lg: ['hecke', 'lg'], fa: ['hecke', 'so'], sk: ['hecke', 'so'], so: ['wild', 'so'], ef: ['mauer', 'ig'] }; // prettier-ignore
  // → { farbe, alpha (null: as it is), da }
  function jahr(art, d) {
    if (ZEIT[art]) return { farbe: [1, 1, 1], alpha: null, da: d >= ZEIT[art][0] && d <= ZEIT[art][1] };
    const J = JAHR[(BLATT[art] || BLATT.ig)[1]];
    let i = 0;
    while (i < J.length - 2 && d > J[i + 1][0]) i++;
    const t = max(0, min(1, (d - J[i][0]) / max(1, J[i + 1][0] - J[i][0]))),
      a = J[i].length > 2 ? J[i][2] + (J[i + 1][2] - J[i][2]) * t : null;
    return { farbe: J[i][1].map((v, c) => v + (J[i + 1][1][c] - v) * t), alpha: a === null ? null : min(a, 0.98), da: a === null || a < 1 }; // prettier-ignore
  }
  // leaves: a picture of sprays with a colour at every corner
  function blattwerk(S, THREE, name) {
    const art = name.split(':')[1],
      m = new THREE.MeshStandardMaterial({
        map: S.bild(`gbau/linie/${(BLATT[art] || ['wild'])[0]}.webp`, { farbe: true }),
        alphaTest: 0.42,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0,
        envMapIntensity: 0.55,
      });
    // (a skin of leaves whose corners all look the same way would shine as one body: a fifth of the highlight is left – gb_linie_bild.js)
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.2; reflectedLight.indirectSpecular *= 0.2;'
      );
    };
    m.customProgramCacheKey = () => 'linienblatt';
    S.beiZeit(({ tag }) => {
      const J = jahr(art, tag);
      m.color.setRGB(...J.farbe);
      m.visible = J.da;
      if (J.alpha !== null) m.alphaTest = J.alpha;
    });
    return m;
  }
  // a sheet of wire: the picture of its wires is drawn here (as gbau/gb_3d.js draht), its uv are metres
  function draht(hex, je, male) {
    return (S, THREE) => {
      const n = 128,
        c = document.createElement('canvas');
      c.width = c.height = n;
      const q = c.getContext('2d');
      q.fillStyle = q.strokeStyle = '#fff';
      male(q, n);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.setScalar(1 / je);
      t.anisotropy = 8;
      return new THREE.MeshStandardMaterial({
        color: hex,
        alphaMap: t,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.55,
        metalness: 0.25,
        depthWrite: false,
        forceSinglePass: true,
      });
    };
  }
  const STOFFE = {
    'linie-holz': { tex: 'deck', kachel: [1, 1], rau: 1.25, glanz: 0.75 },
    'linie-rinde': { tex: 'bark', kachel: [1, 1], rau: 1.1, relief: 1.1, glanz: 0.75 },
    'linie-stein': { tex: 'flagstone', kachel: [1.5, 1.5], rau: 1.3, relief: 1.1, glanz: 0.75 },
    'linie-erde': { tex: 'forestfloor', kachel: [3, 3], rau: 1.1, schatten: false },
    'linie-stahl': { metall: 0.35, rau: 0.5 },
    'linie-blatt': { mach: blattwerk },
    'linie-maschen': {
      schatten: false,
      mach: draht(0x2e4a2b, 0.2, (q, n) => {
        q.lineWidth = 3.2;
        q.lineCap = 'round';
        for (let k = -2; k <= 4; k++)
          for (const s of [-1, 1]) {
            q.beginPath();
            q.moveTo(k * 32 + s * 64, 0);
            q.lineTo(k * 32 - s * 64, n);
            q.stroke();
          }
      }),
    },
  };
  return { STOFFE, jahr, weg, mauergrund, erdstreifen, schlicht, matte, bretter, gitter, weide, ziegel, beton, putz, gabione, rnd, BLATT }; // prettier-ignore
})();
