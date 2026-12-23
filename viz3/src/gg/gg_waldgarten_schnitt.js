// ===================== v27-fenster: the garden cut open, drawn (GGWALDSCHNITT, pure) =====================
// „Waldgarten: Aufbau“ shows the storeys of the garden as a section along its length: crowns, small trees, shrubs, herbs, the ground, what grows in it –
// every plant of the draft where it stands, today's trees pale behind them, a storey that is missing as a dashed outline of what could stand there.
// Not to scale: a chive would be two pixels high beside an apple tree, so heights are pressed together (hoch) and nothing is narrower than it can be seen.
//   GGWALDSCHNITT.bild({ dinge, schichten, breit }) → '<svg …>'
//     dinge: [{ key, schicht, q: 0…1 along the garden, h, r (m), laub, bluete?, frucht?, form?, heute? }]     schichten: [{ id, stand: 'da' | 'duenn' | 'fehlt' }]
//   data-k: the key of a plant, data-s: the storey a label or an outline stands for
// Knows nothing of the page; the same garden gives the same picture (every plant has its own seed).
export const GGWALDSCHNITT = (() => {
  // the storeys from the top down: name, height of their label, what stands there as an outline when they are missing
  const SCHICHT = {
    krone: { name: 'Kronen', y: 34, h: 9, r: 3 },
    unterkrone: { name: 'Kleine Bäume', y: 75, h: 4.5, r: 1.8 },
    kletter: { name: 'Ranken', y: 104, h: 2.6, r: 0.9 },
    strauch: { name: 'Sträucher', y: 130, h: 1.9, r: 1.1 },
    staude: { name: 'Stauden', y: 154, h: 0.8, r: 0.6 },
    pilz: { name: 'Pilze', y: 175, h: 0.3, r: 0.8 },
    boden: { name: 'Bodendecker', y: 196, h: 0.15, r: 1.2 },
    wurzel: { name: 'Wurzeln', y: 219, h: 0.4, r: 0.5 },
  };
  const FOLGE = Object.keys(SCHICHT);
  const LINKS = 106, // the column of the labels
    ERDE = 186, // where the ground is
    HOCH = 240,
    MAXH = 13;
  const f1 = v => (Math.round(v * 10) / 10).toString();
  const klemm = (v, a, b) => (v < a ? a : v > b ? b : v);
  // a small random of its own for every plant
  function zufall(s) {
    let a = 2166136261;
    for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const zahl = c => {
    const m = /^#?([0-9a-f]{6})$/i.exec(c || '');
    return m ? parseInt(m[1], 16) : 0x6b8f4a;
  };
  // a colour towards another one, k 0…1
  function misch(a, b, k) {
    const x = zahl(a),
      y = zahl(b),
      q = s => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k);
    return '#' + ((1 << 24) | (q(16) << 16) | (q(8) << 8) | q(0)).toString(16).slice(1);
  }
  const hoch = h => 158 * Math.pow(klemm(h, 0.05, MAXH) / MAXH, 0.6);
  // a round, slightly uneven outline through n points
  function blase(cx, cy, rx, ry, R, n = 9, un = 0.13) {
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        k = 1 - un + R() * un * 2;
      P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    let d = `M${f1((P[n - 1][0] + P[0][0]) / 2)} ${f1((P[n - 1][1] + P[0][1]) / 2)}`;
    for (let i = 0; i < n; i++) {
      const p = P[i],
        q = P[(i + 1) % n];
      d += `Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`;
    }
    return d + 'Z';
  }
  const punkte = (L, r, fill, rand) =>
    L.map(
      ([x, y]) =>
        `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${fill}"${rand ? ` stroke="${rand}" stroke-width=".5"` : ''}/>`
    ).join('');
  // points inside an ellipse, spread evenly enough
  function streu(cx, cy, rx, ry, n, R) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + R() * 0.7,
        k = Math.sqrt((i + 0.6) / n) * 0.86;
      L.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return L;
  }
  // ---------------- the kinds of plants ----------------
  const rund = (x, y, r) =>
    `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(r * 2)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-r * 2)} 0`;
  // foliage: lobes around a middle, dark below, the colour of the leaf over it, light from the upper left, single leaves on it
  function laubwerk(cx, cy, rx, ry, laub, R, n = 9) {
    const dunkel = misch(laub, '#22331d', 0.36),
      hell = misch(laub, '#f4f2c4', 0.27),
      lappen = (k, dx, dy, g, nn, a0 = 0, a1 = Math.PI * 2) => {
        let p = '';
        for (let i = 0; i < nn; i++) {
          const a = a0 + ((a1 - a0) * (i + 0.5 * R())) / nn,
            q = 0.6 * k;
          p += rund(
            cx + dx + Math.cos(a) * rx * q,
            cy + dy + Math.sin(a) * ry * q,
            Math.min(rx, ry) * g * k * (0.86 + R() * 0.3)
          );
        }
        return p;
      };
    let s = `<path d="${lappen(1, 0, 1.5, 0.46, n)}${rund(cx, cy, Math.min(rx, ry) * 0.7)}" fill="${dunkel}"/>`;
    s += `<path d="${lappen(0.86, -rx * 0.07, -ry * 0.1, 0.45, n - 1)}${rund(cx, cy - ry * 0.1, Math.min(rx, ry) * 0.6)}" fill="${laub}"/>`;
    s += `<path d="${lappen(0.72, -rx * 0.16, -ry * 0.22, 0.3, 5, Math.PI * 0.95, Math.PI * 1.75)}" fill="${hell}" fill-opacity=".7"/>`;
    let b = '';
    for (const [x, y] of streu(cx, cy, rx * 0.95, ry * 0.95, Math.round(6 + rx * 0.7), R))
      b += `M${f1(x)} ${f1(y)}l${f1(1.4 + R())} ${f1(-1 - R())}`;
    return (
      s +
      `<path d="${b}" stroke="${misch(laub, '#fbf9d6', 0.42)}" stroke-width="1.5" stroke-linecap="round" stroke-opacity=".8"/>`
    );
  }
  function baum(d, x, m, R) {
    // (what is higher than the picture ends at different heights all the same)
    const H = hoch(d.h) * (d.h > MAXH * 0.8 ? 0.86 + 0.18 * R() : 1),
      w = klemm(d.r * m * 1.6, 11, 38),
      laub = d.laub || '#6b8f4a',
      oben = ERDE - H,
      st = klemm(H * 0.03, 1.8, 4.6),
      cx = x + (R() - 0.5) * 5;
    if (d.form === 'nadel') {
      let z = '',
        l = '';
      for (let i = 0; i < 6; i++) {
        const y0 = oben + (H * 0.84 * i) / 6,
          b = w * (0.24 + 0.125 * i),
          y1 = y0 + H * 0.23;
        z += `M${f1(x)} ${f1(y0 - 2)}L${f1(x + b)} ${f1(y1)}q${f1(-b * 0.5)} -3 ${f1(-b)} 0q${f1(-b * 0.5)} -3 ${f1(-b)} 0z`;
        l += `M${f1(x - 1)} ${f1(y0 + 1)}L${f1(x - b * 0.8)} ${f1(y1 - 2)}`;
      }
      return `<path d="M${f1(x - st)} ${ERDE}h${f1(st * 2)}V${f1(ERDE - H * 0.3)}h${f1(-st * 2)}z" fill="#6f5845"/><path d="${z}" fill="${misch(laub, '#1d3020', 0.3)}"/><path d="${l}" stroke="${misch(laub, '#e9f0c8', 0.18)}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
    }
    const ry = Math.min(H * 0.38, w * 1.1),
      cy = oben + ry,
      ast = (dx, dy) =>
        `M${f1(cx - 0.2)} ${f1(cy + ry * 0.95)}Q${f1(cx + dx * 0.3)} ${f1(cy + ry * 0.5)} ${f1(cx + dx)} ${f1(cy + dy)}`;
    let s = `<path d="M${f1(x - st * 1.5)} ${ERDE}Q${f1(x - st * 0.5)} ${f1(ERDE - H * 0.12)} ${f1(cx - st * 0.55)} ${f1(cy)}h${f1(st * 1.1)}Q${f1(x + st * 0.6)} ${f1(ERDE - H * 0.12)} ${f1(x + st * 1.5)} ${ERDE}z" fill="#75604b"/><path d="${ast(w * 0.45, ry * 0.2)}${ast(-w * 0.45, ry * 0.25)}" stroke="#75604b" stroke-width="${f1(st * 0.6)}" fill="none"/>`;
    s += laubwerk(cx, cy, w, ry, laub, R, 10);
    if (d.frucht)
      s += punkte(streu(cx, cy + ry * 0.1, w * 0.82, ry * 0.74, 8, R), 1.9, d.frucht, misch(d.frucht, '#2b1d14', 0.45));
    return s;
  }
  function busch(d, x, m, R) {
    const H = klemm(hoch(d.h), 18, 66),
      w = klemm(d.r * m * 1.8, H * 0.36, 25),
      laub = d.laub || '#5f8a48';
    let s = `<path d="M${f1(x)} ${ERDE}l${f1(-w * 0.55)} ${f1(-H * 0.5)}M${f1(x)} ${ERDE}l${f1(w * 0.5)} ${f1(-H * 0.52)}M${f1(x)} ${ERDE}v${f1(-H * 0.5)}" stroke="#75604b" stroke-width="1.5" fill="none"/>`;
    s += laubwerk(x, ERDE - H * 0.53, w, H * 0.46, laub, R, 8);
    if (d.frucht)
      s += punkte(streu(x, ERDE - H * 0.5, w * 0.84, H * 0.36, 9, R), 1.55, d.frucht, misch(d.frucht, '#2b1d14', 0.4));
    else if (d.bluete)
      s += punkte(streu(x, ERDE - H * 0.58, w * 0.8, H * 0.34, 8, R), 1.7, d.bluete, misch(d.bluete, '#4a3a30', 0.35));
    return s;
  }
  function staude(d, x, m, R) {
    const H = klemm(hoch(d.h) * 1.05, 11, 52),
      w = klemm(d.r * m * 1.6, 6, 13),
      laub = d.laub || '#6c9450';
    let s = '',
      K = [];
    for (let i = 0; i < 7; i++) {
      const k = (i - 3) / 3,
        hy = H * (1 - Math.abs(k) * 0.42) * (0.86 + R() * 0.2),
        ex = x + k * w;
      s += `<path d="M${f1(x + k * 1.6)} ${ERDE}Q${f1(x + k * w * 0.4)} ${f1(ERDE - hy * 0.7)} ${f1(ex)} ${f1(ERDE - hy)}" stroke="${i % 2 ? laub : misch(laub, '#2c4022', 0.25)}" stroke-width="2.1" stroke-linecap="round" fill="none"/>`;
      K.push([ex, ERDE - hy - 1]);
    }
    if (d.bluete) s += punkte(K, 2.1, d.bluete, misch(d.bluete, '#4a3a30', 0.4));
    return s;
  }
  function boden(d, x, m, R) {
    const w = klemm(d.r * m * 1.6, 9, 24),
      laub = d.laub || '#5d8c46';
    let s = '';
    for (let i = 0; i < 9; i++) {
      const k = (i / 8) * 2 - 1;
      s += `<ellipse cx="${f1(x + k * w)}" cy="${f1(ERDE - 2.2 - R() * 3)}" rx="3.4" ry="2.1" transform="rotate(${f1((R() - 0.5) * 60)} ${f1(x + k * w)} ${ERDE - 3})" fill="${i % 2 ? laub : misch(laub, '#2c4022', 0.28)}"/>`;
    }
    const t = d.frucht || d.bluete;
    if (t)
      s += punkte(
        [-0.6, -0.1, 0.45].map(k => [x + k * w, ERDE - 5 - R() * 2]),
        1.7,
        t
      );
    return s;
  }
  function wurzel(d, x, m, R) {
    const laub = d.laub || '#7ba354',
      f = d.frucht || '#c98f52',
      lang = d.form !== 'knolle';
    let s = '';
    for (const k of [-1, -0.45, 0.1, 0.6, 1])
      s += `<path d="M${f1(x)} ${ERDE}Q${f1(x + k * 3)} ${f1(ERDE - 9)} ${f1(x + k * 8)} ${f1(ERDE - 12 + Math.abs(k) * 4 - R() * 2)}" stroke="${laub}" stroke-width="1.7" stroke-linecap="round" fill="none"/>`;
    if (lang)
      return (
        s +
        `<path d="M${f1(x - 3.6)} ${ERDE + 1}Q${f1(x)} ${ERDE - 1} ${f1(x + 3.6)} ${ERDE + 1}Q${f1(x + 2.6)} ${ERDE + 15} ${f1(x)} ${ERDE + 25}Q${f1(x - 2.6)} ${ERDE + 15} ${f1(x - 3.6)} ${ERDE + 1}Z" fill="${f}"/>`
      );
    s += `<path d="M${f1(x)} ${ERDE}l-6 9M${f1(x)} ${ERDE}l5 12M${f1(x)} ${ERDE}v16" stroke="#a98a68" stroke-width="1" fill="none"/>`;
    return (
      s +
      [
        [-6, 11],
        [5, 14],
        [0, 19],
      ]
        .map(
          ([a, b]) =>
            `<ellipse cx="${f1(x + a)}" cy="${ERDE + b}" rx="4.6" ry="3.6" fill="${f}" stroke="${misch(f, '#3b2a1c', 0.4)}" stroke-width=".7"/>`
        )
        .join('')
    );
  }
  function kletter(d, x, m, R) {
    const H = klemm(hoch(d.h), 44, 74),
      laub = d.laub || '#5b8b45',
      f = d.frucht;
    let s = `<path d="M${f1(x - 11)} ${ERDE}V${f1(ERDE - H)}M${f1(x + 11)} ${ERDE}V${f1(ERDE - H)}M${f1(x - 14)} ${f1(ERDE - H * 0.52)}h28M${f1(x - 14)} ${f1(ERDE - H * 0.93)}h28" stroke="#93775a" stroke-width="1.7" fill="none"/>`;
    s += `<path d="M${f1(x - 3)} ${ERDE}Q${f1(x + 8)} ${f1(ERDE - H * 0.3)} ${f1(x - 5)} ${f1(ERDE - H * 0.52)}T${f1(x + 7)} ${f1(ERDE - H * 0.97)}" stroke="#6f7a3e" stroke-width="1.6" fill="none"/>`;
    for (let i = 0; i < 15; i++) {
      const k = i / 14,
        a = x + Math.sin(k * 9) * 10 + (R() - 0.5) * 6,
        b = ERDE - 6 - k * (H - 4);
      s += `<ellipse cx="${f1(a)}" cy="${f1(b)}" rx="4" ry="3.1" transform="rotate(${f1((R() - 0.5) * 80)} ${f1(a)} ${f1(b)})" fill="${i % 3 ? laub : misch(laub, '#26361f', 0.3)}"/>`;
    }
    if (f)
      s += punkte(
        [
          [x - 7, ERDE - H * 0.45],
          [x + 8, ERDE - H * 0.8],
          [x + 3, ERDE - H * 0.4],
        ],
        2.3,
        f
      );
    return s;
  }
  function pilz(d, x) {
    let s = `<rect x="${f1(x - 16)}" y="${ERDE - 9}" width="32" height="9" rx="4" fill="#8a6b4c"/><ellipse cx="${f1(x + 15)}" cy="${ERDE - 4.5}" rx="3" ry="4.5" fill="#d9bd92"/>`;
    for (const [a, r] of [
      [-10, 4],
      [-3, 5],
      [5, 4.2],
    ])
      s += `<path d="M${f1(x + a - 0.9)} ${ERDE - 8}v-5h1.8v5z" fill="#efe6d4"/><path d="M${f1(x + a - r)} ${ERDE - 12}q${r} ${f1(-r * 1.5)} ${r * 2} 0z" fill="${d.laub || '#c7a377'}"/>`;
    return s;
  }
  const FORM = { krone: baum, unterkrone: baum, strauch: busch, staude, boden, wurzel, kletter, pilz };
  // the outline of a storey that is missing
  function luecke(id, x) {
    const q = SCHICHT[id],
      H = id === 'wurzel' ? 0 : Math.max(12, hoch(q.h)),
      R = zufall('luecke' + id),
      st = 'fill="none" stroke="#c0722a" stroke-width="1.4" stroke-dasharray="4 3.2" stroke-linecap="round"';
    let d;
    if (id === 'krone' || id === 'unterkrone')
      d =
        blase(x, ERDE - H * 0.66, id === 'krone' ? 25 : 16, H * 0.33, R, 10, 0.08) +
        `M${x - 1.5} ${ERDE}V${f1(ERDE - H * 0.34)}M${x + 1.5} ${ERDE}V${f1(ERDE - H * 0.34)}`;
    else if (id === 'strauch') d = blase(x, ERDE - H * 0.5, 16, H * 0.46, R, 10, 0.08);
    else if (id === 'staude') d = blase(x, ERDE - 12, 9, 11, R, 8, 0.1);
    else if (id === 'kletter')
      d = `M${x - 10} ${ERDE}V${f1(ERDE - H)}M${x + 10} ${ERDE}V${f1(ERDE - H)}M${x - 13} ${f1(ERDE - H * 0.9)}h26M${x - 13} ${f1(ERDE - H * 0.5)}h26`;
    else if (id === 'boden') d = blase(x, ERDE - 4, 22, 5, R, 9, 0.08);
    else if (id === 'pilz')
      d = `M${x - 14} ${ERDE - 9}h28v9h-28zM${x - 8} ${ERDE - 11}q4 -8 8 0zM${x + 1} ${ERDE - 11}q4 -8 8 0z`;
    else d = blase(x - 5, ERDE + 13, 5, 4, R, 7, 0.06) + blase(x + 6, ERDE + 18, 5, 4, R, 7, 0.06);
    return `<g data-s="${id}" class="gg-wald-leer"><path d="${d}" ${st}/></g>`;
  }
  // of many like things in one place some are enough: at most n of a storey, those that stand apart
  function auswahl(L, n) {
    if (L.length <= n) return L;
    const A = L.slice().sort((a, b) => a.q - b.q),
      out = [];
    for (let i = 0; i < n; i++) out.push(A[Math.round((i * (A.length - 1)) / (n - 1))]);
    return [...new Set(out)];
  }
  // the middle of the widest gap between the things of these storeys
  function platzQ(L) {
    const Q = [0.03, ...L.map(d => d.q).sort((a, b) => a - b), 0.97];
    let b = 0,
      w = 0.5;
    for (let i = 1; i < Q.length; i++)
      if (Q[i] - Q[i - 1] > b) {
        b = Q[i] - Q[i - 1];
        w = (Q[i] + Q[i - 1]) / 2;
      }
    return klemm(w, 0.09, 0.91);
  }
  function bild({ dinge = [], schichten = [], breit = 396, wahl = '' } = {}) {
    const W = breit,
      m = (W - LINKS) / 70, // the garden is about seventy metres long
      X = q => LINKS + 8 + q * (W - LINKS - 18),
      ST = new Map(schichten.map(s => [s.id, s.stand]));
    let s = `<svg class="gg-wald-schnitt" viewBox="0 0 ${W} ${HOCH}" width="${W}" height="${HOCH}" role="img" aria-label="Schnitt durch den Garten, Stockwerk für Stockwerk">`;
    s +=
      '<defs><linearGradient id="ggwe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b6d50"/><stop offset=".35" stop-color="#7a5e45"/><stop offset="1" stop-color="#5f4936"/></linearGradient><linearGradient id="ggwh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9ea"/><stop offset="1" stop-color="#f3f4ea"/></linearGradient>' +
      // (a crown at the edge ends with the picture, not on the labels)
      `<clipPath id="ggwc"><rect x="${LINKS}" y="0" width="${W - LINKS}" height="${HOCH}" rx="10"/></clipPath></defs>`;
    s += `<rect x="${LINKS}" y="0" width="${W - LINKS}" height="${HOCH}" rx="10" fill="url(#ggwh)"/>`;
    s += `<path d="M${LINKS} ${ERDE}H${W}V${HOCH - 10}q0 10 -10 10H${LINKS + 10}q-10 0 -10 -10z" fill="url(#ggwe)"/>`;
    // from the back to the front: today's trees, crowns, small trees, climbers, shrubs, then what is low
    const male = (L, matt) =>
      L.map(d => {
        const R = zufall(d.key),
          an = wahl && wahl === d.key;
        return `<g data-k="${d.key}" class="${an ? 'an' : ''}"${matt ? ' opacity=".5"' : ''}>${(FORM[d.schicht] || staude)(d, X(klemm(d.q, 0, 1)), m, R)}</g>`;
      }).join('');
    const von = id => dinge.filter(d => d.schicht === id);
    s += '<g clip-path="url(#ggwc)">';
    s += male(
      auswahl(
        dinge.filter(d => d.heute && (d.schicht === 'krone' || d.schicht === 'unterkrone')),
        12
      ),
      true
    );
    for (const id of ['krone', 'unterkrone', 'kletter', 'strauch', 'pilz', 'wurzel', 'staude', 'boden'])
      s += male(
        auswahl(
          von(id).filter(d => !(d.heute && (id === 'krone' || id === 'unterkrone'))),
          id === 'krone' ? 9 : id === 'staude' || id === 'boden' ? 16 : 12
        ),
        false
      );
    s += '</g>';
    // grass along the edge of the cut, so that the ground is no ruler
    let g = '';
    const R = zufall('gras');
    for (let x = LINKS + 5; x < W - 4; x += 5.5)
      g += `M${f1(x)} ${ERDE + 1}l${f1((R() - 0.5) * 3)} ${f1(-3 - R() * 3)}`;
    s += `<path d="${g}" stroke="#6f8f4c" stroke-width="1.1" stroke-linecap="round" fill="none"/>`;
    // what is missing, each in the widest gap between its neighbours and the other outlines
    const NAH = {
        krone: ['krone', 'unterkrone'],
        unterkrone: ['krone', 'unterkrone'],
        strauch: ['strauch', 'kletter'],
        kletter: ['strauch', 'kletter'],
      },
      schon = [];
    for (const id of FOLGE)
      if (ST.get(id) === 'fehlt') {
        const q = platzQ(dinge.filter(d => (NAH[id] || [id]).includes(d.schicht)).concat(schon));
        schon.push({ q });
        s += luecke(id, X(q));
      }
    // the labels at the left: a full dot, a half one, a dashed ring
    for (const id of FOLGE) {
      const q = SCHICHT[id],
        st = ST.get(id) || 'fehlt',
        z =
          st === 'da'
            ? '<circle cx="7" r="4.2" fill="#5b8c46"/>'
            : st === 'duenn'
              ? '<circle cx="7" r="3.7" fill="none" stroke="#5b8c46" stroke-width="1.3"/><path d="M7 -3.7a3.7 3.7 0 0 0 0 7.4z" fill="#5b8c46"/>'
              : '<circle cx="7" r="3.7" fill="none" stroke="#c0722a" stroke-width="1.3" stroke-dasharray="2.4 2"/>';
      s += `<g data-s="${id}" class="gg-wald-stock ${st}" transform="translate(0 ${q.y})">${z}<text x="17" y="4">${q.name}</text></g>`;
    }
    return s + '</svg>';
  }
  return { SCHICHT, FOLGE, bild, hoch, misch, zufall, platzQ, auswahl, ERDE, HOCH };
})();
if (typeof window !== 'undefined') window.GGWALDSCHNITT = GGWALDSCHNITT;
