// ===================== natur-haeuser: one picture for everything small in a house (HBUNT; the table is pure, malen() needs a page) =====================
// Falko, 23.12.2026: „… wesentlich detaillierter sein und liebevoll ausgestattet“. Cups, books, quilts, rugs, pictures, herbs – a hundred things in a
// hundred colours would be a hundred draw calls. So all of them share one picture of 512 × 512 (painted here, in the browser, once): plain colours
// with a little grain, and patterns that are a whole thing each – a quilt, a woven rug, a small landscape, a clock's face. A part made of 'bunt' or
// 'glanz' (gb_haus_stoff.js: the same picture, dull or glazed) says by its texture coordinates which field it wears.
//   HBUNT.feld(name) → [u0, v0, u1, v1]     HBUNT.name(i, liste) picks one of a list by a seed
export const HBUNT = (() => {
  const N = 512;
  // patterns: [x, y, w, h] in the picture (y from the top)
  const F = {
    quilt: [0, 0, 128, 128],
    kelim: [128, 0, 128, 128],
    flicken: [256, 0, 128, 128],
    rund: [384, 0, 128, 128],
    bild1: [0, 128, 64, 64],
    bild2: [64, 128, 64, 64],
    bild3: [128, 128, 64, 64],
    uhr: [192, 128, 64, 64],
    karo: [256, 128, 64, 64],
    streifen: [320, 128, 64, 64],
    blumen: [384, 128, 64, 64],
    strick: [448, 128, 64, 64],
    korb: [0, 192, 64, 64],
    ringe: [64, 192, 64, 64],
    tafel: [128, 192, 64, 64],
    kalender: [192, 192, 64, 64],
    brot: [256, 192, 64, 64],
    fell: [320, 192, 64, 64],
    seiten: [384, 192, 64, 64],
    schrift: [448, 192, 64, 64],
    matte: [0, 384, 128, 64],
    heuballen: [0, 448, 64, 64],
    moos: [64, 448, 64, 64],
    rolle: [128, 384, 64, 128],
    wellen: [192, 384, 64, 64],
    sterne: [192, 448, 64, 64],
    maserung: [256, 384, 128, 64],
    kupferdach: [256, 448, 128, 64],
    landkarte: [384, 384, 128, 128],
  };
  // plain colours, 32 × 32 each, sixteen to a row from y = 256 on
  const C = {
    creme: 0xf1e6cd,
    weiss: 0xf6f3ea,
    milch: 0xe6dcc6,
    sand: 0xd6bf94,
    stroh: 0xd3b069,
    honig: 0xc48c3c,
    senf: 0xc2932d,
    ocker: 0xb3752a,
    rost: 0xa24e2a,
    ziegel: 0x97472f,
    terra: 0xb0664a,
    wein: 0x6b2430,
    beere: 0x86304a,
    rosa: 0xd59da4,
    flieder: 0x9a88b4,
    lavendel: 0x7768a4,
    blau: 0x3d5f89,
    tinte: 0x25354c,
    taube: 0x7e95a4,
    petrol: 0x2e5d64,
    salbei: 0x91a07f,
    moos: 0x5d6b3b,
    tanne: 0x2e4636,
    blatt: 0x4c7835,
    blatthell: 0x7ba04a,
    blattgrau: 0x8a9879,
    kaffee: 0x4a3122,
    leder: 0x78492a,
    nuss: 0x5d3e27,
    eiche: 0x9d784a,
    kiefer: 0xcba46c,
    birke: 0xe0c698,
    kork: 0xb48a58,
    asche: 0x7b766e,
    schiefer: 0x42464a,
    schwarz: 0x1e1c1a,
    kupfer: 0xb16d40,
    messing: 0xb79354,
    wachs: 0xefe2bf,
    papier: 0xeee5cf,
    gelb: 0xe3be3c,
    orange: 0xd6782b,
    rot: 0xb0302a,
    emailgruen: 0x5a7a66,
    emailblau: 0x3c5b7b,
    stein: 0xa09888,
    ton: 0xbd8a61,
    heu: 0xb09859,
    zimt: 0x87582f,
    zwiebel: 0xb0642f,
    pflaume: 0x4d3450,
    haut: 0xe2b793,
    apfel: 0xa8341f,
    apfelgelb: 0xc9b23c,
    jeans: 0x4c637d,
    grauwolle: 0x9a948a,
    lehm: 0xc79f72,
    rinde: 0x5f4c39,
    borke: 0x7a6349,
    holzhell: 0xd9b685,
    holzgrau: 0x9b9488,
    eisen: 0x35332f,
    nacht: 0x14171c,
    schnee: 0xfdfcf8,
  };
  const NAMEN = Object.keys(C);
  const feld = name => {
    let q = F[name],
      e = 1.5;
    if (!q) {
      const i = Math.max(0, NAMEN.indexOf(name));
      q = [(i % 16) * 32, 256 + Math.floor(i / 16) * 32, 32, 32];
      e = 7;
    }
    return [(q[0] + e) / N, 1 - (q[1] + q[3] - e) / N, (q[0] + q[2] - e) / N, 1 - (q[1] + e) / N];
  };
  const kennt = name => !!F[name] || name in C;
  // ---------------------------------------------------------------- the painter ----------------------------------------------------------------
  // (v26-fluss: a field at a time – vorab(luft) paints it ahead with a breath between them, before the first house with it is drawn; in one go it took a
  // tenth of a second and more)
  let DA = null;
  function malen(doc) {
    if (DA) return DA;
    const M = malt(doc);
    let r = M.next();
    while (!r.done) r = M.next();
    return (DA = r.value);
  }
  async function vorab(luft) {
    if (DA) return;
    const M = malt(document);
    let r = M.next();
    while (!r.done) {
      await luft();
      r = M.next();
    }
    DA = DA || r.value;
  }
  function* malt(doc) {
    const cv = doc.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d'),
      css = v => '#' + (typeof v === 'string' ? C[v] : v).toString(16).padStart(6, '0');
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646,
      wahl = L => L[Math.floor(r() * L.length)],
      rechteck = (f, x, y, w, h) => {
        g.fillStyle = f;
        g.fillRect(x, y, w, h);
      },
      in_ = (name, f) => {
        const q = F[name];
        g.save();
        g.beginPath();
        g.rect(q[0], q[1], q[2], q[3]);
        g.clip();
        g.translate(q[0], q[1]);
        f(q[2], q[3]);
        g.restore();
      },
      // threads: fine light and dark strokes over a cloth
      weben = (w, h, a = 0.1, q = 2) => {
        for (let y = 0; y < h; y += q)
          rechteck(`rgba(${r() < 0.5 ? '255,250,235' : '30,20,10'},${(a * r()).toFixed(3)})`, 0, y, w, 1);
        for (let x = 0; x < w; x += q)
          rechteck(`rgba(${r() < 0.5 ? '255,250,235' : '30,20,10'},${(a * r()).toFixed(3)})`, x, 0, 1, h);
      },
      korn = (w, h, a = 0.12, n = 1) => {
        for (let i = 0; i < w * h * 0.35 * n; i++)
          rechteck(
            `rgba(${r() < 0.5 ? '255,248,230' : '25,18,10'},${(a * r()).toFixed(3)})`,
            r() * w,
            r() * h,
            1.4,
            1.4
          );
      };
    // plain colours, each with its grain
    NAMEN.forEach((k, i) => {
      const x = (i % 16) * 32,
        y = 256 + Math.floor(i / 16) * 32;
      rechteck(css(k), x, y, 32, 32);
      g.save();
      g.beginPath();
      g.rect(x, y, 32, 32);
      g.clip();
      g.translate(x, y);
      korn(32, 32, 0.07);
      g.restore();
    });
    // a patchwork quilt: patches of every cloth left over, a border, the seams quilted
    yield;
    in_('quilt', (w, h) => {
      const P = [
          'creme',
          'rosa',
          'wein',
          'blau',
          'taube',
          'senf',
          'salbei',
          'rost',
          'milch',
          'flieder',
          'petrol',
          'sand',
        ],
        n = 6,
        b = 10,
        q = (w - 2 * b) / n;
      rechteck(css('wein'), 0, 0, w, h);
      rechteck(css('creme'), 4, 4, w - 8, h - 8);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const x = b + i * q,
            y = b + j * q,
            c = P[(i * 5 + j * 7 + ((i * j) % 3)) % P.length],
            art = (i * 3 + j) % 5;
          rechteck(css(c), x, y, q, q);
          g.fillStyle = art === 0 ? 'rgba(255,250,238,.6)' : 'rgba(255,250,238,.36)';
          if (art === 0)
            for (let k = 0; k < 9; k++) g.fillRect(x + 2.5 + (k % 3) * 5.4, y + 2.5 + Math.floor(k / 3) * 5.4, 2, 2);
          else if (art === 1) for (let k = 0; k < 5; k++) g.fillRect(x + k * 3.8, y, 1.4, q);
          else if (art === 2) {
            for (let k = 0; k < 4; k++) g.fillRect(x + k * 4.6, y, 2, q);
            for (let k = 0; k < 4; k++) g.fillRect(x, y + k * 4.6, q, 2);
          } else if (art === 3) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + q, y);
            g.lineTo(x, y + q);
            g.fill();
          } else {
            g.beginPath();
            g.arc(x + q / 2, y + q / 2, q * 0.28, 0, 7);
            g.fill();
          }
        }
      g.strokeStyle = 'rgba(70,45,30,.5)';
      g.lineWidth = 0.8;
      for (let i = 0; i <= n; i++) {
        g.beginPath();
        g.moveTo(b + i * q, b);
        g.lineTo(b + i * q, h - b);
        g.moveTo(b, b + i * q);
        g.lineTo(w - b, b + i * q);
        g.stroke();
      }
      weben(w, h, 0.07);
    });
    // a woven rug: bands, a row of lozenges, steps
    yield;
    in_('kelim', (w, h) => {
      rechteck(css('ziegel'), 0, 0, w, h);
      const B = [
        ['tinte', 0, 7],
        ['creme', 7, 3],
        ['senf', 10, 5],
        ['tinte', 15, 3],
        ['petrol', 34, 6],
        ['creme', 40, 2],
        ['creme', 86, 2],
        ['petrol', 88, 6],
        ['tinte', 110, 3],
        ['senf', 113, 5],
        ['creme', 118, 3],
        ['tinte', 121, 7],
      ];
      for (const [c, y, d] of B) rechteck(css(c), 0, y, w, d);
      const raute = (x, y, a, b, c) => {
        g.fillStyle = css(c);
        g.beginPath();
        g.moveTo(x - a, y);
        g.lineTo(x, y - b);
        g.lineTo(x + a, y);
        g.lineTo(x, y + b);
        g.fill();
      };
      for (let i = 0; i < 4; i++) {
        const x = 16 + i * 32;
        raute(x, 64, 15, 20, i % 2 ? 'senf' : 'creme');
        raute(x, 64, 10, 13, 'tinte');
        raute(x, 64, 5.5, 7, i % 2 ? 'rost' : 'taube');
        raute(x + 16, 64, 4, 5, 'senf');
      }
      for (let i = 0; i < 11; i++) {
        raute(6 + i * 12, 26, 4.6, 5.5, i % 2 ? 'creme' : 'senf');
        raute(6 + i * 12, 102, 4.6, 5.5, i % 2 ? 'senf' : 'creme');
      }
      weben(w, h, 0.2);
    });
    // a rag rug: strips of old cloth
    yield;
    in_('flicken', (w, h) => {
      const P = [
        'taube',
        'creme',
        'blau',
        'milch',
        'rosa',
        'salbei',
        'grauwolle',
        'wein',
        'sand',
        'jeans',
        'creme',
        'senf',
      ];
      for (let y = 0; y < h;) {
        const d = 1.6 + r() * 2.6,
          c = wahl(P);
        for (let x = 0; x < w; x += 3)
          rechteck(css(r() < 0.9 ? c : 'creme'), x, y + Math.sin(x * 0.2 + y) * 0.5, 3.2, d + 0.6);
        y += d;
      }
      rechteck(css('creme'), 0, 0, 3, h);
      rechteck(css('creme'), w - 3, 0, 3, h);
      weben(w, h, 0.16);
    });
    // a round braided rug: rings of plaits
    yield;
    in_('rund', (w, h) => {
      rechteck(css('sand'), 0, 0, w, h);
      const P = [
        'sand',
        'creme',
        'taube',
        'sand',
        'rost',
        'creme',
        'salbei',
        'sand',
        'tinte',
        'creme',
        'senf',
        'sand',
        'taube',
      ];
      for (let i = 0; i < 13; i++) {
        const R = w * 0.5 * (1 - i / 13);
        g.fillStyle = css(P[i]);
        g.beginPath();
        g.arc(w / 2, h / 2, R, 0, 7);
        g.fill();
        const n = Math.max(6, Math.round(R * 1.1));
        g.strokeStyle = 'rgba(50,35,20,.28)';
        g.lineWidth = 0.9;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * 6.283;
          g.beginPath();
          g.moveTo(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R);
          g.lineTo(
            w / 2 + Math.cos(a + 0.09 + 1.6 / Math.max(6, R)) * (R - 4.6),
            h / 2 + Math.sin(a + 0.09 + 1.6 / Math.max(6, R)) * (R - 4.6)
          );
          g.stroke();
        }
      }
      korn(w, h, 0.1);
    });
    // small pictures: hills in the evening, a jug with flowers, a pressed fern
    yield;
    in_('bild1', (w, h) => {
      const G = g.createLinearGradient(0, 0, 0, h);
      G.addColorStop(0, '#c9d5d6');
      G.addColorStop(0.45, '#f0dcb4');
      G.addColorStop(0.6, '#e8c48c');
      rechteck(G, 0, 0, w, h);
      const huegel = (y, a, c, p) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w; x += 2)
          g.lineTo(x, y + Math.sin(x * 0.07 + p) * a + Math.sin(x * 0.19 + p * 2) * a * 0.3);
        g.lineTo(w, h);
        g.fill();
      };
      huegel(34, 5, '#93a3a0', 1);
      huegel(40, 4, '#71875f', 2.6);
      huegel(47, 4, '#8a9a4e', 4.4);
      rechteck('#efe7d6', 38, 38, 9, 6);
      g.fillStyle = '#9a4a35';
      g.beginPath();
      g.moveTo(36.5, 38.5);
      g.lineTo(42.5, 33.5);
      g.lineTo(48.5, 38.5);
      g.fill();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#2f4a38';
        g.beginPath();
        g.moveTo(7 + i * 5, 46 + (i % 2) * 3);
        g.lineTo(9.6 + i * 5, 32 + (i % 3) * 3);
        g.lineTo(12.2 + i * 5, 46 + (i % 2) * 3);
        g.fill();
      }
      korn(w, h, 0.1);
    });
    yield;
    in_('bild2', (w, h) => {
      rechteck('#e9dfc8', 0, 0, w, h);
      rechteck('#cdb58c', 0, 46, w, 18);
      g.fillStyle = '#3c5b7b';
      g.beginPath();
      g.moveTo(24, 34);
      g.quadraticCurveTo(18, 48, 26, 54);
      g.lineTo(38, 54);
      g.quadraticCurveTo(46, 48, 40, 34);
      g.fill();
      for (let i = 0; i < 17; i++) {
        const a = -2.75 + (i / 16) * 2.35,
          d = 13 + r() * 13,
          x = 32 + Math.cos(a) * d,
          y = 33 + Math.sin(a) * d;
        g.strokeStyle = '#5d6b3b';
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(32, 35);
        g.quadraticCurveTo(32 + Math.cos(a) * d * 0.3, 24, x, y);
        g.stroke();
        g.fillStyle = css(wahl(['rot', 'orange', 'gelb', 'schnee', 'flieder', 'rosa']));
        g.beginPath();
        g.arc(x, y, 2.6 + r() * 1.6, 0, 7);
        g.fill();
        g.fillStyle = '#4a3122';
        g.beginPath();
        g.arc(x, y, 0.9, 0, 7);
        g.fill();
      }
      korn(w, h, 0.1);
    });
    yield;
    in_('bild3', (w, h) => {
      rechteck('#f1e9d6', 0, 0, w, h);
      g.strokeStyle = '#4c6b35';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(32, 58);
      g.quadraticCurveTo(29, 32, 35, 7);
      g.stroke();
      for (let i = 0; i < 13; i++) {
        const y = 52 - i * 3.5,
          l = 17 * Math.sin(((i + 2.2) / 15.5) * Math.PI);
        for (const q of [-1, 1]) {
          g.fillStyle = i % 2 ? '#5d7f3f' : '#4c6b35';
          g.beginPath();
          g.ellipse(31.5 + (i / 13) * 2.5 + (q * l) / 2, y - 1.6, l / 2, 1.5, q * -0.32, 0, 7);
          g.fill();
        }
      }
      rechteck('rgba(70,50,30,.7)', 22, 59.5, 20, 0.9);
      korn(w, h, 0.06);
    });
    yield;
    in_('uhr', (w, h) => {
      rechteck('#f3ecd9', 0, 0, w, h);
      g.translate(w / 2, h / 2);
      for (let i = 0; i < 60; i++) {
        g.save();
        g.rotate((i / 60) * 6.283);
        rechteck('#2b2622', -(i % 5 ? 0.3 : 1), -29, i % 5 ? 0.6 : 2, i % 5 ? 2 : 6);
        g.restore();
      }
      for (const [a, l, b] of [
        [5.35, 15, 2.6],
        [0.9, 23, 1.8],
      ]) {
        g.save();
        g.rotate(a);
        rechteck('#2b2622', -b / 2, -l, b, l + 4);
        g.restore();
      }
      g.fillStyle = '#b79354';
      g.beginPath();
      g.arc(0, 0, 2.6, 0, 7);
      g.fill();
    });
    yield;
    in_('karo', (w, h) => {
      rechteck(css('creme'), 0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        rechteck('rgba(160,52,40,.5)', i * 16, 0, 8, h);
        rechteck('rgba(160,52,40,.5)', 0, i * 16, w, 8);
        rechteck('rgba(37,53,76,.4)', i * 16 + 11, 0, 1.2, h);
        rechteck('rgba(37,53,76,.4)', 0, i * 16 + 11, w, 1.2);
      }
      weben(w, h, 0.12);
    });
    yield;
    in_('streifen', (w, h) => {
      rechteck(css('creme'), 0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        rechteck(css('blau'), i * 16 + 2, 0, 4, h);
        rechteck(css('taube'), i * 16 + 8, 0, 1.4, h);
        rechteck(css('taube'), i * 16 + 10.6, 0, 1.4, h);
      }
      weben(w, h, 0.12);
    });
    yield;
    in_('blumen', (w, h) => {
      rechteck(css('milch'), 0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const x = (i % 5) * 13 + (Math.floor(i / 5) % 2) * 6 + r() * 3,
          y = Math.floor(i / 5) * 12 + r() * 4,
          c = wahl(['wein', 'rosa', 'blau', 'flieder', 'rost']);
        g.fillStyle = '#7d8c5e';
        g.beginPath();
        g.ellipse(x + 3.4, y + 3, 3, 1.1, 0.8, 0, 7);
        g.ellipse(x - 3, y + 3.4, 3, 1.1, -0.8, 0, 7);
        g.fill();
        g.fillStyle = css(c);
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.arc(x + Math.cos(k * 1.257) * 1.9, y + Math.sin(k * 1.257) * 1.9, 1.7, 0, 7);
          g.fill();
        }
        g.fillStyle = css('gelb');
        g.beginPath();
        g.arc(x, y, 1, 0, 7);
        g.fill();
      }
      weben(w, h, 0.1);
    });
    yield;
    in_('strick', (w, h) => {
      rechteck(css('creme'), 0, 0, w, h);
      for (let y = 0; y < h; y += 4)
        for (let x = 0; x < w; x += 5) {
          const zopf = Math.floor(x / 20) % 2;
          g.strokeStyle = zopf ? 'rgba(110,90,62,.42)' : 'rgba(110,90,62,.24)';
          g.lineWidth = 1.1;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 2.5, y + 3);
          g.lineTo(x + 5, y);
          g.stroke();
        }
    });
    yield;
    in_('korb', (w, h) => {
      rechteck('#8a673c', 0, 0, w, h);
      for (let y = 0; y < h; y += 5)
        for (let x = 0; x < w; x += 8) {
          const v = (y / 5) % 2 ? 4 : 0;
          rechteck(r() < 0.5 ? '#c19a62' : '#b38b54', x + v - 4, y + 0.6, 6.6, 3.8);
          rechteck('rgba(60,38,18,.4)', x + v + 2.6, y, 1.4, 5);
          rechteck('rgba(255,240,205,.28)', x + v - 4, y + 1, 6.6, 0.9);
        }
    });
    // the end of a log: rings, a crack or two
    yield;
    in_('ringe', (w, h) => {
      rechteck('#d4ad78', 0, 0, w, h);
      for (let i = 14; i > 0; i--) {
        g.strokeStyle = `rgba(112,72,34,${0.22 + 0.16 * r()})`;
        g.lineWidth = 0.7 + r();
        g.beginPath();
        g.ellipse(w * 0.49, h * 0.52, i * 2.3, i * 2.2, 0.4, 0, 7);
        g.stroke();
      }
      g.strokeStyle = 'rgba(70,42,20,.55)';
      g.lineWidth = 0.9;
      for (const a of [0.4, 2.2, 4.4]) {
        g.beginPath();
        g.moveTo(w * 0.49, h * 0.52);
        g.lineTo(w * 0.49 + Math.cos(a) * 26, h * 0.52 + Math.sin(a) * 26);
        g.stroke();
      }
      korn(w, h, 0.12);
    });
    yield;
    in_('tafel', (w, h) => {
      rechteck('#2c302c', 0, 0, w, h);
      g.fillStyle = 'rgba(240,238,225,.85)';
      g.font = 'italic 11px Georgia, serif';
      g.fillText('Heute', 6, 15);
      g.font = '8px Georgia, serif';
      g.fillText('Holz holen', 7, 29);
      g.fillText('Tee kochen', 7, 40);
      g.fillText('nichts tun', 7, 51);
      rechteck('rgba(240,238,225,.7)', 6, 18, 30, 0.9);
      korn(w, h, 0.05);
    });
    yield;
    in_('kalender', (w, h) => {
      rechteck('#f4eedd', 0, 0, w, h);
      rechteck(css('tanne'), 0, 0, w, 22);
      g.fillStyle = '#7ba04a';
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.arc(r() * w, 13 + r() * 9, 4 + r() * 4, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 28; i++)
        rechteck(i % 7 === 6 ? '#b0302a' : '#4a4540', 6 + (i % 7) * 7.6, 30 + Math.floor(i / 7) * 8, 3.4, 3);
    });
    yield;
    in_('brot', (w, h) => {
      rechteck('#a4692f', 0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(${r() < 0.6 ? '236,206,152' : '74,40,16'},${0.12 + 0.2 * r()})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 2 + r() * 5, 1 + r() * 2, r() * 3, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 4; i++) rechteck('rgba(244,222,178,.75)', 8 + i * 14, 14, 2.4, 36);
      korn(w, h, 0.1);
    });
    yield;
    in_('fell', (w, h) => {
      rechteck('#ece2cd', 0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = r() * w,
          y = r() * h,
          a = r() * 6.283;
        g.strokeStyle = `rgba(${r() < 0.5 ? '255,252,244' : '150,128,96'},${0.2 + 0.3 * r()})`;
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + Math.cos(a) * 3,
          y + Math.sin(a) * 3,
          x + Math.cos(a + 1.2) * 4.5,
          y + Math.sin(a + 1.2) * 4.5
        );
        g.stroke();
      }
    });
    yield;
    in_('seiten', (w, h) => {
      rechteck('#f0e8d4', 0, 0, w, h);
      for (let y = 0; y < h; y += 2.2) rechteck('rgba(110,90,60,.25)', 0, y, w, 0.7);
    });
    // an open book: lines of print, a small drawing
    yield;
    in_('schrift', (w, h) => {
      rechteck('#f3ecd8', 0, 0, w, h);
      for (const x of [5, 35])
        for (let y = 7; y < 58; y += 3.4)
          if (!(x > 30 && y > 14 && y < 36)) rechteck('rgba(50,42,34,.62)', x, y, y % 5 < 1.2 ? 14 : 23 - r() * 3, 1);
      g.strokeStyle = '#5d6b3b';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(46, 35);
      g.quadraticCurveTo(44, 24, 49, 16);
      g.moveTo(46, 28);
      g.lineTo(39, 22);
      g.moveTo(46.5, 25);
      g.lineTo(54, 20);
      g.stroke();
      rechteck('rgba(80,60,40,.35)', 31.3, 0, 1.4, h);
    });
    // a mat of rush: fine ribs across, a band of cloth along both sides
    yield;
    in_('matte', (w, h) => {
      rechteck('#c9b478', 0, 0, w, h);
      for (let x = 0; x < w; x += 1.6)
        rechteck(`rgba(${r() < 0.5 ? '255,246,206' : '104,84,38'},${(0.1 + 0.16 * r()).toFixed(3)})`, x, 0, 1, h);
      for (let y = 6; y < h; y += 7) rechteck('rgba(110,90,44,.16)', 0, y, w, 1);
      for (const y of [0, h - 5]) {
        rechteck('#2e4636', 0, y, w, 5);
        for (let x = 2; x < w; x += 7) rechteck('rgba(205,190,130,.55)', x, y + 1.6, 2.4, 1.6);
      }
    });
    yield;
    in_('heuballen', (w, h) => {
      rechteck('#c4a24f', 0, 0, w, h);
      for (let i = 0; i < 620; i++) {
        const x = r() * w,
          y = r() * h,
          a = (r() - 0.5) * 1.1,
          l = 4 + r() * 9;
        g.strokeStyle = `rgba(${['250,226,150', '146,110,42', '222,186,98', '98,72,26'][Math.floor(r() * 4)]},${(0.35 + 0.4 * r()).toFixed(2)})`;
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      }
    });
    yield;
    in_('moos', (w, h) => {
      rechteck('#54682f', 0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        g.fillStyle = `rgba(${['126,150,66', '66,84,36', '92,118,48', '150,160,88'][Math.floor(r() * 4)]},${(0.3 + 0.4 * r()).toFixed(2)})`;
        g.beginPath();
        g.arc(r() * w, r() * h, 0.8 + r() * 1.8, 0, 7);
        g.fill();
      }
    });
    // a hanging scroll: a branch in flower, two birds, a red seal
    yield;
    in_('rolle', (w, h) => {
      rechteck('#54603f', 0, 0, w, h);
      rechteck('#efe5cc', 7, 16, w - 14, h - 34);
      korn(w, h, 0.07);
      g.strokeStyle = '#3a2c22';
      g.lineCap = 'round';
      const ast = (P, b) => {
        g.lineWidth = b;
        g.beginPath();
        g.moveTo(P[0][0], P[0][1]);
        g.quadraticCurveTo(P[1][0], P[1][1], P[2][0], P[2][1]);
        g.stroke();
      };
      ast(
        [
          [9, 98],
          [30, 82],
          [34, 52],
        ],
        3
      );
      ast(
        [
          [31, 70],
          [44, 58],
          [52, 34],
        ],
        1.8
      );
      ast(
        [
          [34, 54],
          [25, 42],
          [18, 32],
        ],
        1.5
      );
      for (const [x, y] of [
        [52, 35],
        [47, 48],
        [18, 33],
        [24, 42],
        [34, 52],
        [39, 62],
        [29, 74],
        [20, 86],
        [50, 41],
        [13, 95],
      ])
        for (let k = 0; k < 5; k++) {
          g.fillStyle = k % 2 ? '#d98a96' : '#e9b6bc';
          g.beginPath();
          g.arc(x + Math.cos(k * 1.257) * 1.9, y + Math.sin(k * 1.257) * 1.9, 1.7, 0, 7);
          g.fill();
        }
      g.fillStyle = '#33404a';
      for (const [x, y, s] of [
        [27, 28, 1],
        [38, 22, -1],
      ]) {
        g.beginPath();
        g.ellipse(x, y, 3.8, 1.5, 0.3 * s, 0, 7);
        g.moveTo(x, y);
        g.lineTo(x - 5 * s, y - 5);
        g.lineTo(x + 1.4 * s, y - 1);
        g.fill();
      }
      rechteck('#b0302a', 46, 94, 6, 6);
    });
    // waves of half circles, white on blue
    yield;
    in_('wellen', (w, h) => {
      rechteck('#2f4a6b', 0, 0, w, h);
      g.strokeStyle = 'rgba(238,232,214,.85)';
      g.lineWidth = 1;
      for (let j = 8; j >= -1; j--)
        for (let i = -1; i < 5; i++) {
          const x = i * 16 + (j % 2 ? 8 : 0),
            y = h - j * 8;
          g.fillStyle = '#2f4a6b';
          g.beginPath();
          g.arc(x, y, 8, Math.PI, 0);
          g.fill();
          for (const q of [7.4, 5, 2.6]) {
            g.beginPath();
            g.arc(x, y, q, Math.PI, 0);
            g.stroke();
          }
        }
      weben(w, h, 0.08);
    });
    // knitted stars, white on red
    yield;
    in_('sterne', (w, h) => {
      rechteck('#8f2c2a', 0, 0, w, h);
      g.fillStyle = '#f1e8d5';
      for (const [cx, cy] of [
        [16, 16],
        [48, 16],
        [16, 48],
        [48, 48],
      ]) {
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * 6.283;
          for (let d = 2; d < 11; d += 2)
            g.fillRect(Math.round((cx + Math.cos(a) * d) / 2) * 2, Math.round((cy + Math.sin(a) * d) / 2) * 2, 2, 2);
        }
      }
      for (let x = 0; x < w; x += 6) for (const y of [0, 31, 62]) g.fillRect(x, y, 3, 2);
      for (let y = 0; y < h; y += 2) rechteck('rgba(40,10,10,.12)', 0, y, w, 0.8);
    });
    // a board of old wood, its grain running along
    yield;
    in_('maserung', (w, h) => {
      rechteck('#6b4a2e', 0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        const y0 = r() * h,
          a = 1 + r() * 3;
        g.strokeStyle = `rgba(${r() < 0.5 ? '168,122,78' : '46,28,16'},${(0.14 + 0.22 * r()).toFixed(2)})`;
        g.lineWidth = 0.6 + r() * 1.2;
        g.beginPath();
        for (let x = 0; x <= w; x += 6) g.lineTo(x, y0 + Math.sin(x * 0.04 + i) * a);
        g.stroke();
      }
      for (const [x, y] of [
        [34, 22],
        [92, 44],
      ]) {
        g.fillStyle = 'rgba(36,20,10,.7)';
        g.beginPath();
        g.ellipse(x, y, 3.6, 2.2, 0, 0, 7);
        g.fill();
      }
    });
    yield;
    in_('kupferdach', (w, h) => {
      rechteck('#6f8f82', 0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${['150,186,168', '92,74,52', '120,160,146', '74,96,88'][Math.floor(r() * 4)]},${(0.12 + 0.2 * r()).toFixed(2)})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 1 + r() * 4, 2 + r() * 9, 0, 0, 7);
        g.fill();
      }
    });
    // a map drawn by a child: an island, a path of dashes, a cross
    yield;
    in_('landkarte', (w, h) => {
      rechteck('#d9c08e', 0, 0, w, h);
      korn(w, h, 0.14);
      g.fillStyle = '#9fb6b0';
      g.fillRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#cdb878';
      g.beginPath();
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * 6.283,
          q = 38 + 7 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 7);
        g.lineTo(62 + Math.cos(a) * q, 66 + Math.sin(a) * q * 0.86);
      }
      g.fill();
      g.strokeStyle = '#6b4a2e';
      g.lineWidth = 1.4;
      g.stroke();
      for (const [x, y] of [
        [48, 48],
        [56, 44],
        [52, 54],
        [78, 78],
        [84, 74],
      ]) {
        g.fillStyle = '#4c6b35';
        g.beginPath();
        g.moveTo(x - 4, y);
        g.lineTo(x, y - 10);
        g.lineTo(x + 4, y);
        g.fill();
      }
      g.setLineDash([4, 3]);
      g.strokeStyle = '#8f2c2a';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(34, 84);
      g.bezierCurveTo(52, 96, 58, 66, 74, 62);
      g.stroke();
      g.setLineDash([]);
      g.lineWidth = 2.4;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(78 - 4, 58 - 4 * s);
        g.lineTo(78 + 4, 58 + 4 * s);
        g.stroke();
      }
      g.strokeStyle = '#4a3122';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(103, 25, 9, 0, 7);
      g.moveTo(103, 13);
      g.lineTo(103, 37);
      g.moveTo(91, 25);
      g.lineTo(115, 25);
      g.stroke();
    });
    return cv;
  }
  return { N, F, C, feld, kennt, malen, vorab };
})();
