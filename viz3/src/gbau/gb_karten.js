// ===================== garten-pflanzen: the plants of planned beds as pictures, like Ratscher's beds (GBKARTEN) =====================
// Falko, 9.12.2026: „Schau auch, dass die Pflanzen und Darstellungen wirklich realistisch sind und nicht so spielzeughaft.“ The vegetables,
// perennials, roses and herbs of a planned bed, a raised bed, a cold frame or the glass house were green balls; now they are drawn the way
// the vegetation template draws the beds of Ratscher: the helper bewuchs-pflanzen's drawings (dist/bewuchs/beete.png – 8 × 8 cells of
// 128 px, one plant from the side, its foot at the bottom middle; beete.json: how wide and how high each drawing reaches in its cell) on two
// crossed cards per plant, each side its own triangles with a normal leaning upwards (no dark back), in the picture of the day – young,
// ripe, in bloom, in fruit – from the species' year (bewuchs/bw_arten.js BWARTEN.beet: jahr, bilder, hoehe_m, streuung_tage), each plant
// a few days earlier or later and a little taller or smaller than the next; none where the species has nothing in the bed at that time
// (lettuce in January: bare soil). One material for every planned plant (the atlas, alpha test, the garden's light patch): one program.
// The geometry is the thing's own – gbau/gb_3d.js merges a thing's parts by material, so a bed is one draw call more. A thing with
// plants is built anew when the week of the year changes (gbau/gb_3d.js keyOf) and when the pictures have come.
// natur-stauden (23.12.2026): kinds with a model of their own (gb_staude_bau.js: all perennials, grasses, roses …) are drawn by GBSTAUDE – small models near,
// their own pictures far; what has none yet stands on cards with the old drawings. Both on one sheet and in one material (gb_staude.js), so a bed stays
// one draw call.
//   GBKARTEN.lade()            → Promise (once; the pictures and their measures)
//   GBKARTEN.bereit            the pictures are there (before: no cards)
//   GBKARTEN.material()        the shared material
//   GBKARTEN.karte(p, doy)     the cards of one plant part { art, c: [x, y, z], h, k } (gbau/gb_bau.js K.pflanze) as a BufferGeometry in
//                              the thing's frame (three: x, z up, −y), or null (not in the bed today, or the pictures not there yet)
//   GBKARTEN.woche()           the week of the year of the game's clock (0 before the clock runs)
//   GBKARTEN.doy()             the day of the year of the game's clock
//   GBKARTEN.bild(art, doy, k) { stufe, zelle, hoehe } – the picture of that plant on that day, or null (tests)
import * as THREE from 'three';
import { BASE, scene } from '../core/head.js';
import { markDirty, patchSV, TXL } from '../core/assets.js';
import { BWARTEN } from '../bewuchs/bw_arten.js';
import { warmUp } from '../render/render.js';
import { GBSTAUDE } from './gb_staude.js';
import { NACHHER } from '../grund/tempo/an.js';
import { GBSTAUDEBAU } from './gb_staude_bau.js';
export const GBKARTEN = (() => {
  const S = { bereit: false, laed: null, err: '', karten: 0 };
  // the cells' measures: [oben, breite] by 'col,row' (without the table: the drawing reaches the top, full width)
  const ZELLE = new Map();
  // a hash of a seed and a salt → [0, 1)
  const h01 = (k, s) => {
    let x = Math.imul((k | 0) ^ Math.imul(s | 0, 0x9e3779b1), 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  };
  let gehalten = null; // natur-jahre: the day the beds were built for, held while the years run (gg/gg_jahre.js draws their pictures)
  function doy() {
    if (gehalten !== null) return gehalten;
    if (!window.DN || !window.CLOCK || !DN.jdOf) return 160;
    const d = new Date((DN.jdOf(CLOCK.t) - 2440587.5) * 864e5);
    return (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  }
  const woche = () => (window.DN && window.CLOCK ? Math.floor((doy() - 1) / 7) : 0);
  function lade() {
    if (S.laed) return S.laed;
    const A = BWARTEN.atlas_beete || { bild: 'bewuchs/beete.png', daten: 'bewuchs/beete.json' };
    const tabelle = fetch(BASE + A.daten)
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        for (const z of (j && j.zellen) || [])
          if (z && Array.isArray(z.zelle))
            ZELLE.set(z.zelle[0] + ',' + z.zelle[1], [
              Number.isFinite(z.oben) ? Math.max(0.3, Math.min(1, z.oben)) : 0.97,
              Number.isFinite(z.breite) ? Math.max(0.2, Math.min(1, z.breite)) : 1,
            ]);
      })
      .catch(() => null);
    // (as WebP, a fifth of the size: tools/bewuchs/webp.py; a browser that cannot read it gets the PNG it was made from)
    const hole = datei =>
        new Promise(res =>
          TXL.load(
            BASE + datei,
            t => res(t),
            undefined,
            () => res(null)
          )
        ),
      bild = hole(A.bild.replace('.png', '.webp')).then(t => t || hole(A.bild));
    S.laed = Promise.all([bild, tabelle]).then(([t]) => {
      if (!t) {
        S.err = 'beete.png nicht geladen';
        return false;
      }
      ALTBILD = t.image;
      GBSTAUDE.netzBereit();
      S.bereit = true;
      markDirty(true);
      return true;
    });
    return S.laed;
  }
  // the old drawings stand on the sheet of all cards one by one, when they are first needed (128 px each); their light: leaning up, as the cards'
  // normals did
  let ALTBILD = null,
    LICHT = null;
  // (on a phone the sheet is there at half its size, core/assets.js TEXHALF: k)
  function ausschnitt(q, x, y, w, h, k = 1) {
    // a picture's rows from the bottom up, as the sheet counts them
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(0, h);
    g.scale(1, -1);
    g.drawImage(q, x * k, y * k, w * k, h * k, 0, 0, w, h);
    if (!LICHT) {
      LICHT = new Uint8Array(64 * 64 * 4);
      for (let i = 0; i < LICHT.length; i += 4) LICHT.set([128, 222, 70, 235], i);
    }
    return [new Uint8Array(g.getImageData(0, 0, w, h).data.buffer), LICHT];
  }
  const altePlatz = (b, art) =>
    b.code
      ? GBSTAUDE.altesBild('code:' + art, 128, 128, () => ausschnitt(codeBild(), CODE[art] * 128, 0, 128, 128))
      : GBSTAUDE.altesBild('alt:' + b.zelle, 128, 128, () =>
          ausschnitt(ALTBILD, b.zelle[0] * 128, b.zelle[1] * 128, 128, 128, ALTBILD.width / 1024)
        );
  function material() {
    lade();
    return GBSTAUDE.material();
  }
  // ---------------- Gemuese mit eigener Zeichnung (E4.3: Gruenkohl, Mangold, Liebstoeckel) ----------------
  // The beete atlas is full (64 of 64 cells), so these three are drawn in code on a 3-cell strip (own texture, same alpha test) – no borrowed picture, no new program.
  const CODE = { gruenkohl: 0, mangold: 1, liebstoeckel: 2 };
  // (natur-stauden: they lie in the shared picture like all others – nothing needs a material of its own any more)
  const istCode = () => false;
  function steck(c, x0, y0, x1, y1, w, col) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
  // one leaf from (x, y): length l (px), angle a, colour; rund = round (kale), else a pointed blade (chard, lovage)
  function blattCode(c, x, y, l, a, col, rund) {
    const w = l * (rund ? 0.6 : 0.34);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = col;
    c.beginPath();
    if (rund) c.ellipse(l * 0.5, 0, l * 0.5, w * 0.5, 0, 0, 6.2832);
    else {
      c.moveTo(0, 0);
      c.bezierCurveTo(l * 0.3, -w * 0.5, l * 0.7, -w * 0.5, l, 0);
      c.bezierCurveTo(l * 0.7, w * 0.5, l * 0.3, w * 0.5, 0, 0);
    }
    c.fill();
    c.restore();
  }
  function gruenkohl(c, ox, n) {
    const cx = ox + n / 2,
      base = n - 10;
    steck(c, cx, base, cx, 20, 5, '#3c682e'); // the upright stem
    const cols = ['#4a7a38', '#417032', '#558a42'];
    for (let i = 0; i < 9; i++) {
      const y = base - 10 - i * 9.5,
        side = i % 2 ? 1 : -1,
        l = 44 - i * 2.2;
      blattCode(c, cx, y, l, side * (0.38 + i * 0.05), cols[i % 3], true); // round, curled
      blattCode(c, cx, y + 2, l * 0.7, side * (0.9 - i * 0.04), cols[(i + 1) % 3], true); // a smaller one above
    }
  }
  function mangold(c, ox, n) {
    const cx = ox + n / 2,
      base = n - 8;
    // the coloured stems (white and pink) fan out, a large blade at the tip
    const S = [
      [-0.55, '#e8a050'],
      [-0.28, '#f0ead8'],
      [0, '#e8a0b0'],
      [0.28, '#f0ead8'],
      [0.55, '#e8a050'],
    ];
    for (const [dx, col] of S) {
      const tx = cx + dx * n * 0.46,
        ty = 16 + Math.abs(dx) * n * 0.16;
      steck(c, cx, base, tx, ty, 5, col);
      blattCode(c, tx, ty, 40, Math.PI / 2 + dx * 0.5, '#5a9a4a', false);
      blattCode(c, tx, ty, 30, Math.PI / 2 + dx * 0.9, '#69a85a', false);
    }
  }
  function liebstoeckel(c, ox, n) {
    const cx = ox + n / 2,
      base = n - 8;
    for (let s = -1; s <= 1; s++) {
      const sx = cx + s * n * 0.16;
      steck(c, sx, base, sx + s * 5, 14, 3, '#5a8a4a');
      for (let i = 0; i < 7; i++) {
        const y = 26 + i * 10,
          side = i % 2 ? 1 : -1,
          l = 30 - i * 1.6;
        blattCode(c, sx + s * 3, y, l * 0.55, side * (0.95 + i * 0.04), '#6aaa5a', false);
        blattCode(c, sx + s * 3, y, l * 0.55, side * (0.55 + i * 0.04), '#78b468', false);
      }
    }
  }
  function codeBild() {
    const n = 128,
      cv = document.createElement('canvas');
    cv.width = n * 3;
    cv.height = n;
    const c = cv.getContext('2d');
    gruenkohl(c, 0, n);
    mangold(c, n, n);
    liebstoeckel(c, 2 * n, n);
    return cv;
  }
  // the picture of a plant on day d: its stage from the species' year, a few days earlier or later by its seed; null when the species
  // has nothing in the bed then, or this plant is not among the share of that stage
  function bild(art, d, k = 0) {
    const P = BWARTEN.beet && BWARTEN.beet[art];
    // natur-stauden: a kind the table of the beds does not know, but which has a model with a year of its own
    if (!P && GBSTAUDE.kennt(art))
      return GBSTAUDEBAU.zustand(GBSTAUDEBAU.kennt(art), 1, d) ? { stufe: 'modell', hoehe: 1 } : null;
    if (!P || !Array.isArray(P.jahr) || !P.bilder) return null;
    const sp = P.streuung_tage || 0,
      t = ((((d + (h01(k, 1) - 0.5) * 2 * sp - 1) % 365) + 365) % 365) + 1;
    for (const e of P.jahr) {
      const [stufe, von, bis, anteil] = e;
      if (t < von || t > bis) continue;
      if (Number.isFinite(anteil) && h01(k, 2) > anteil) return null;
      const b = P.bilder[stufe];
      if (!b) return null;
      if (b.code) return { stufe, code: true, hoehe: b.hoehe || 1 };
      if (!Array.isArray(b.zelle)) return null;
      return { stufe, zelle: b.zelle, hoehe: b.hoehe || 1 };
    }
    return null;
  }
  // the cards of one plant. With a model: GBSTAUDE (three cards that give way to the small model near the eye). Else two crossed cards with the old
  // drawing; upright by default; p.auf: the direction the plant grows (model [x, y, z], a rose along the bow of an arch), p.quer: the width of
  // the first card (else turned by the seed)
  const norm = v => {
    const L = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / L, v[1] / L, v[2] / L];
  };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // how large a plant with a model is: its kind's height in the table of the beds (or the model's own), a little more or less by its seed
  function groesse(art, k, h = 1) {
    const A = GBSTAUDEBAU.ARTEN[GBSTAUDEBAU.kennt(art)],
      P = BWARTEN.beet[art],
      hm = (P && P.hoehe_m) || [A.hoch * 0.9, A.hoch * 1.1];
    return ((hm[0] + (hm[1] - hm[0]) * (0.25 + 0.6 * h01(k, 3))) * h) / A.hoch;
  }
  // the day the clock shows, or another (the planner's month): its own pictures, so that both can stand side by side
  const andererTag = d => Math.abs(d - doy()) > 12;
  function karte(p, d = doy()) {
    if (!S.bereit) return null;
    const b = bild(p.art, d, p.k);
    if (!b) return null;
    S.karten++;
    if (GBSTAUDE.kennt(p.art))
      return GBSTAUDE.geo(
        [{ art: p.art, c: p.c, s: groesse(p.art, p.k, p.h || 1), k: p.k, auf: p.auf }],
        d,
        andererTag(d)
      );
    const P = BWARTEN.beet[p.art];
    const q0 = altePlatz(b, p.art);
    if (!q0) return null;
    const [oben, breite] = b.code ? [1, 1] : ZELLE.get(b.zelle[0] + ',' + b.zelle[1]) || [0.97, 1],
      u0 = (q0.x + 64 - 63.5 * breite) / 2048,
      u1 = (q0.x + 64 + 63.5 * breite) / 2048,
      v0 = q0.y / 2048,
      v1 = (q0.y + 128) / 2048;
    const hm = P.hoehe_m || [0.3, 0.5],
      hp = (hm[0] + (hm[1] - hm[0]) * h01(p.k, 3)) * b.hoehe * (p.h || 1),
      H = hp / oben,
      W = H * breite,
      c = p.c,
      auf = norm(p.auf || [0, 0, 1]),
      a0 = h01(p.k, 4) * Math.PI;
    // the first card's width: given, else turned by the seed – square to the growing direction either way
    let w1 = p.quer || [Math.cos(a0), Math.sin(a0), 0];
    const dt = w1[0] * auf[0] + w1[1] * auf[1] + w1[2] * auf[2];
    w1 = norm([w1[0] - auf[0] * dt, w1[1] - auf[1] * dt, w1[2] - auf[2] * dt]);
    const w2 = norm(kreuz(auf, w1)),
      // model (x, y, z up) → three (x, z, −y)
      T = v => [v[0], v[2], -v[1]],
      pos = [],
      nor = [],
      uv = [];
    for (const w of [w1, w2]) {
      const N = T(norm(kreuz(w, auf))),
        at = (i, j) =>
          T([
            c[0] + (w[0] * W * i) / 2 + auf[0] * (H * j - 0.02),
            c[1] + (w[1] * W * i) / 2 + auf[1] * (H * j - 0.02),
            c[2] + (w[2] * W * i) / 2 + auf[2] * (H * j - 0.02),
          ]),
        q = [
          [...at(-1, 0), u0, v0],
          [...at(1, 0), u1, v0],
          [...at(1, 1), u1, v1],
          [...at(-1, 1), u0, v1],
        ];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(q[i][0], q[i][1], q[i][2]);
        nor.push(N[0], N[1], N[2]);
        uv.push(q[i][3], q[i][4]);
      }
    }
    const g = GBSTAUDE.leereGeo(),
      n = pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('farbe', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(0.5), 4));
    g.setAttribute('zusatz', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4));
    return g;
  }
  // natur-stauden: the parts of a thing as they are drawn – the plants of a free bed (gb_flaeche.js: { t: 'gruen', liste }) stand on cards and near as
  // models like all others; a meadow's many stems stay the net of gb_gruen_3d.js
  function teile(parts) {
    const frei = p => (p.t === 'gruen' || p.t === 'bausatz') && !p.schnitt;
    if (!parts.some(frei)) return parts;
    const out = [];
    for (const p of parts) {
      if (!frei(p)) {
        out.push(p);
        continue;
      }
      const a = p.liste.filter(e => GBSTAUDE.kennt(e.art)),
        b = p.liste.filter(e => !GBSTAUDE.kennt(e.art));
      // (what stands in a dug pond is laid and drawn with it: gb_teich_3d.js)
      if (a.length)
        out.push(
          Object.assign({}, p, { t: 'stauden', m: p.m === 'teich_gruen' ? 'teich_pflanze' : 'pflanze', liste: a })
        );
      if (b.length) out.push(Object.assign({}, p, { liste: b }));
    }
    return out;
  }
  // the plants of such a bed on the day of the clock
  function beet(p, d = doy()) {
    return GBSTAUDE.geo(
      p.liste
        .filter(e => GBSTAUDEBAU.zustand(GBSTAUDEBAU.kennt(e.art), 1, d))
        .map(e => ({
          art: e.art,
          c: [e.x, e.y, (e.z || 0) - 0.005],
          s: (e.h || 1) * (0.88 + 0.24 * h01(e.k, 3)),
          k: e.k,
        })),
      d,
      andererTag(d)
    );
  }
  // ---------------- a cut hedge's skin (garten-pflanzen V20s) ----------------
  // A clipped hornbeam hedge is a wall of leaves: its leaves are drawn once in the page (no picture to fetch) – oval, 5 to 9 cm, a
  // pointed tip, the midrib and the fine parallel side veins of the hornbeam, the deeper ones darker. Two canvases: HAUT – a seamless
  // tile (HAUT_M metres a side) of leaves over a dark ground on the faces of the core; BUESCHEL – a round tuft of leaves and twigs on
  // a transparent ground for the sprays of the skin (round: no card shows a straight edge). The leaves are drawn pale and neutral; the
  // colour of the season sits on the two shared materials (fresh in May, deep green, yellow in October, the dry brown leaves through
  // the winter – hornbeam keeps them), the core a shade darker than the skin.
  const HAUT_M = 0.6;
  let LAUB = null,
    KERN = null,
    HB = null;
  const farbe = (h, r) =>
    'rgb(' +
    [h * (1 + 0.06 * r), h, h * (0.9 - 0.1 * r)].map(v => Math.round(255 * Math.max(0, Math.min(1, v)))).join(',') +
    ')';
  // one leaf: centre x, y, length l (px), angle a, lightness h (0..1), hue r (−1 yellowish … 1 bluish)
  function blatt(c, x, y, l, a, h, r) {
    const w = l * 0.52;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const g = c.createLinearGradient(-w / 2, -l * 0.1, w / 2, l * 0.1);
    g.addColorStop(0, farbe(h * 1.02, r));
    g.addColorStop(1, farbe(h * 0.7, r));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, -l / 2);
    c.bezierCurveTo(w * 0.8, -l * 0.26, w * 0.62, l * 0.32, 0, l / 2);
    c.bezierCurveTo(-w * 0.62, l * 0.32, -w * 0.8, -l * 0.26, 0, -l / 2);
    c.fill();
    c.strokeStyle = 'rgba(12,16,6,0.2)';
    c.lineWidth = Math.max(0.5, l * 0.028);
    c.beginPath();
    c.moveTo(0, -l * 0.46);
    c.lineTo(0, l * 0.5);
    for (let i = -3; i <= 3; i++) {
      const yy = i * l * 0.1 + l * 0.05;
      c.moveTo(0, yy);
      c.lineTo(w * 0.36, yy - l * 0.1);
      c.moveTo(0, yy);
      c.lineTo(-w * 0.36, yy - l * 0.1);
    }
    c.stroke();
    c.restore();
  }
  function heckenBilder() {
    if (HB) return HB;
    const mach = (n, f) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = n;
      f(cv.getContext('2d'), n);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    let k = 101;
    const haut = mach(512, (c, n) => {
      c.fillStyle = 'rgb(58,60,50)';
      c.fillRect(0, 0, n, n);
      const px = n / HAUT_M,
        N = 680;
      for (let i = 0; i < N; i++, k++) {
        // from the deep leaves to the outer ones
        const t = i / N,
          l = (0.045 + h01(k, 1) * 0.03) * px,
          x = h01(k, 2) * n,
          y = h01(k, 3) * n,
          h = 0.3 + t * 0.55 + h01(k, 5) * 0.15;
        // seamless: a leaf over an edge is drawn again on the other side
        for (const dx of [-n, 0, n])
          for (const dy of [-n, 0, n])
            if (Math.abs(x + dx - n / 2) < n / 2 + l && Math.abs(y + dy - n / 2) < n / 2 + l)
              blatt(c, x + dx, y + dy, l, h01(k, 4) * 6.2832, h, h01(k, 6) * 2 - 1);
      }
    });
    haut.wrapS = haut.wrapT = THREE.RepeatWrapping;
    haut.repeat.set(1 / HAUT_M, 1 / HAUT_M);
    const bueschel = mach(256, (c, n) => {
      // a card of about 40 cm: the tuft keeps its leaves inside the round
      const px = n / 0.4,
        m = n / 2,
        lmax = 0.09 * px,
        R = m - lmax / 2 - 2;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++, k++) {
        const a = h01(k, 7) * 6.2832,
          rr = R * (0.55 + h01(k, 8) * 0.4);
        c.strokeStyle = 'rgb(96,84,66)';
        c.lineWidth = 1.4 + h01(k, 9) * 1.2;
        c.beginPath();
        c.moveTo(m, m);
        c.quadraticCurveTo(
          m + Math.cos(a + 0.35) * rr * 0.5,
          m + Math.sin(a + 0.35) * rr * 0.5,
          m + Math.cos(a) * rr,
          m + Math.sin(a) * rr
        );
        c.stroke();
      }
      const N = 130;
      for (let i = 0; i < N; i++, k++) {
        const t = i / N,
          l = (0.045 + h01(k, 1) * 0.03) * px,
          rr = R * Math.sqrt(h01(k, 10)) * (0.78 + 0.22 * h01(k, 11)) - l * 0.25,
          a = h01(k, 12) * 6.2832;
        blatt(
          c,
          m + Math.cos(a) * rr,
          m + Math.sin(a) * rr,
          l,
          h01(k, 4) * 6.2832,
          0.4 + t * 0.4 + h01(k, 5) * 0.12,
          h01(k, 6) * 2 - 1
        );
      }
    });
    HB = { haut, bueschel };
    return HB;
  }
  function laubMaterial() {
    if (LAUB) return LAUB;
    LAUB = patchSV(
      new THREE.MeshStandardMaterial({
        alphaTest: 0.5,
        roughness: 0.8,
        metalness: 0,
        envMapIntensity: 0.6,
      })
    );
    LAUB.name = 'hecke-laub';
    LAUB.map = heckenBilder().bueschel;
    jahreszeit(doy());
    // natur-stauden: the plants' pictures, whose program the hedge shared, have one of their own now – so the hedge's is compiled with the first hedge,
    // in the background, and not in the frame in which one first looks at it
    setTimeout(() => {
      const g = new THREE.PlaneGeometry(0.1, 0.1),
        m = new THREE.Mesh(g, LAUB);
      m.receiveShadow = true;
      warmUp(m);
      g.dispose();
    }, 0);
    return LAUB;
  }
  function kernMaterial() {
    if (KERN) return KERN;
    KERN = patchSV(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.5 }));
    KERN.name = 'hecke-kern';
    KERN.map = heckenBilder().haut;
    jahreszeit(doy());
    return KERN;
  }
  // the hornbeam's year as the tint of its pale leaves (linear rgb): [day, tint]; the core takes KERN_F of it
  const KERN_F = 0.8;
  const JAHR = [
    [1, [0.3, 0.15, 0.055]],
    [105, [0.3, 0.15, 0.055]],
    [128, [0.17, 0.34, 0.055]],
    [160, [0.085, 0.175, 0.035]],
    [262, [0.09, 0.17, 0.035]],
    [288, [0.42, 0.31, 0.05]],
    [312, [0.36, 0.19, 0.06]],
    [366, [0.3, 0.15, 0.055]],
  ];
  function jahreszeit(d) {
    let i = 0;
    while (i < JAHR.length - 2 && d > JAHR[i + 1][0]) i++;
    const [d0, a0] = JAHR[i],
      [d1, a1] = JAHR[i + 1],
      t = Math.max(0, Math.min(1, (d - d0) / Math.max(1, d1 - d0))),
      m = a0.map((v, j) => v + (a1[j] - v) * t);
    if (LAUB) LAUB.color.setRGB(m[0], m[1], m[2]);
    if (KERN) KERN.color.setRGB(m[0] * KERN_F, m[1] * KERN_F, m[2] * KERN_F);
  }
  function huelle(p) {
    const [x0, x1, y0, y1, z0, z1] = p.a,
      ende = p.ende || [true, true],
      faces = [
        // [normal, centre, axis u (half), axis v (half)]
        [
          [0, 1, 0],
          [(x0 + x1) / 2, y1, (z0 + z1) / 2],
          [(x1 - x0) / 2, 0, 0],
          [0, 0, (z1 - z0) / 2],
        ],
        [
          [0, -1, 0],
          [(x0 + x1) / 2, y0, (z0 + z1) / 2],
          [(x1 - x0) / 2, 0, 0],
          [0, 0, (z1 - z0) / 2],
        ],
        [
          [0, 0, 1],
          [(x0 + x1) / 2, (y0 + y1) / 2, z1],
          [(x1 - x0) / 2, 0, 0],
          [0, (y1 - y0) / 2, 0],
        ],
      ];
    if (ende[0])
      faces.push([
        [-1, 0, 0],
        [x0, (y0 + y1) / 2, (z0 + z1) / 2],
        [0, (y1 - y0) / 2, 0],
        [0, 0, (z1 - z0) / 2],
      ]);
    if (ende[1])
      faces.push([
        [1, 0, 0],
        [x1, (y0 + y1) / 2, (z0 + z1) / 2],
        [0, (y1 - y0) / 2, 0],
        [0, 0, (z1 - z0) / 2],
      ]);
    const pos = [],
      nor = [],
      uv = [],
      T = v => [v[0], v[2], -v[1]];
    let k = p.k | 0;
    for (const [n, c, U, V] of faces) {
      const area = 4 * Math.hypot(...U) * Math.hypot(...V),
        cnt = Math.max(1, Math.round(area * (p.dichte || 64)));
      for (let q = 0; q < cnt; q++, k++) {
        const fu = h01(k, 11) * 2 - 1,
          fv = h01(k, 12) * 2 - 1,
          off = -0.03 + h01(k, 13) * 0.08,
          s = 0.26 + h01(k, 14) * 0.16,
          ctr = [0, 1, 2].map(j => c[j] + U[j] * fu + V[j] * fv + n[j] * off);
        // a direction along the face, turned at random (on the sides mostly upwards), and the card tilted out of the face by up to 40°
        const a = n[2] === 1 ? h01(k, 15) * 6.2832 : (h01(k, 15) - 0.5) * 2.4 + Math.PI / 2,
          eu = norm(U),
          ev = norm(V),
          t1 = norm([0, 1, 2].map(j => eu[j] * Math.cos(a) + ev[j] * Math.sin(a))),
          al = (h01(k, 16) - 0.5) * 1.4,
          nn = norm([0, 1, 2].map(j => n[j] * Math.cos(al) + t1[j] * Math.sin(al))),
          a1 = norm([0, 1, 2].map(j => t1[j] * Math.cos(al) - n[j] * Math.sin(al))),
          a2 = norm(kreuz(nn, a1));
        const cs = [
          [-1, -1, 0, 0],
          [1, -1, 1, 0],
          [1, 1, 1, 1],
          [-1, 1, 0, 1],
        ].map(([i, j, u, v]) => [...T([0, 1, 2].map(m => ctr[m] + (a1[m] * i * s) / 2 + (a2[m] * j * s) / 2)), u, v]);
        // the winding so that the side towards the face's normal is the front
        const e1 = [cs[1][0] - cs[0][0], cs[1][1] - cs[0][1], cs[1][2] - cs[0][2]],
          e2 = [cs[2][0] - cs[0][0], cs[2][1] - cs[0][1], cs[2][2] - cs[0][2]],
          tn = kreuz(e1, e2),
          nT = T(n),
          vorn = tn[0] * nT[0] + tn[1] * nT[1] + tn[2] * nT[2] >= 0,
          // both sides, each its own triangles with the same normal leaning out and up: a card seen from behind is lit like its
          // front, never a dark sliver (a double-sided material would turn its normal round)
          tri = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2],
          N = T(norm([0, 1, 2].map(j => n[j] * 0.55 + nn[j] * 0.3 + (j === 2 ? 0.35 : 0))));
        if (!vorn) tri.reverse();
        for (const i of tri) {
          pos.push(cs[i][0], cs[i][1], cs[i][2]);
          nor.push(N[0], N[1], N[2]);
          uv.push(cs[i][3], cs[i][4]);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  // how tall a species of the bed atlas grows (m) – the planner scales its pictures to its plants (gplan/gplan_3d.js)
  const hoehe = art => {
    if (!BWARTEN.beet[art] && GBSTAUDE.kennt(art)) return GBSTAUDEBAU.ARTEN[GBSTAUDEBAU.kennt(art)].hoch; // natur-stauden
    const h = BWARTEN.beet[art] && BWARTEN.beet[art].hoehe_m;
    return Array.isArray(h) ? (h[0] + h[1]) / 2 : +h || 0;
  };
  return {
    S,
    halte: d => (gehalten = Number.isFinite(d) ? d : null), // natur-jahre
    get gehalten() {
      return gehalten;
    },
    lade,
    hoehe,
    material,
    materialCode: material,
    istCode,
    teile,
    beet,
    leer: GBSTAUDE.leereGeo,
    laubMaterial,
    kernMaterial,
    jahreszeit,
    huelle,
    karte,
    bild,
    doy,
    woche,
    get bereit() {
      return S.bereit;
    },
  };
})();
window.GBKARTEN = GBKARTEN;
// garten-tempo (V20u): the pictures belong to the start (they were fetched with the first thing that has plants); planer: with SITE.tempo they come when the network is
// free, a garden with beds asks for them when those are laid out
NACHHER.dann(() => GBKARTEN.lade());
