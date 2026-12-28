// ===================== planer: a little drawing for every earthwork (FORMENBILD, pure) =====================
// The library has a rendered picture for nearly everything; what one does to a slope is clearer as a cut through it: the land as it was (dashed), what is dug, what is filled.
//   FORMENBILD.svg('boden-eben-mauer') → '<svg …>' | ''      FORMENBILD.url(id) → 'data:image/svg+xml,…' | ''      id: type or type-card, as GBBILD.url takes them
export const FORMENBILD = (() => {
  const W = 160,
    H = 96,
    r = v => Math.round(v * 10) / 10,
    linie = L => L.map(([x, y]) => r(x) + ' ' + r(y)).join('L'),
    // the slope: up to the right; the level place lies half in it, half on it
    hang = x => 90 - 0.42 * x,
    [A, B] = [44, 112],
    Z = hang((A + B) / 2);
  // where a bank from (x, Z) meets the slope: to the valley (−1) or to the hill (1)
  const auslauf = (x, w) => {
    const e = x + (w * Math.abs(hang(x) - Z)) / (0.95 - 0.42);
    return [e, hang(e)];
  };
  const boden = (L, f) => `<path d="M${linie(L)}L${W} ${H}L0 ${H}Z" fill="${f}"/>`,
    gras = L => `<path d="M${linie(L)}" fill="none" stroke="#7fa552" stroke-width="4.5" stroke-linejoin="round"/>`,
    gestrichelt = L =>
      `<path d="M${linie(L)}" fill="none" stroke="#5f4a33" stroke-width="1.6" stroke-dasharray="4 3.500"/>`,
    baum = (x, y, k) =>
      `<path d="M${r(x)} ${r(y)}v${r(-13 * k)}" stroke="#7a5a3c" stroke-width="${r(3 * k)}"/><circle cx="${r(x)}" cy="${r(y - 19 * k)}" r="${r(10 * k)}" fill="#5f8f47"/><circle cx="${r(x - 5 * k)}" cy="${r(y - 15 * k)}" r="${r(6 * k)}" fill="#6fa053"/>`,
    // three courses of stone between two heights
    mauer = (x, y0, y1) => {
      const h = (y1 - y0) / 3;
      let s = `<rect x="${x}" y="${r(y0)}" width="9" height="${r(y1 - y0)}" fill="#8d8478"/>`;
      for (let i = 0; i < 3; i++)
        s += `<rect x="${x + 0.6}" y="${r(y0 + i * h + 0.6)}" width="${i % 2 ? 3 : 4.6}" height="${r(h - 1.2)}" rx="1" fill="#c9bfae"/><rect x="${x + (i % 2 ? 4.4 : 6)}" y="${r(y0 + i * h + 0.6)}" width="${i % 2 ? 4 : 2.4}" height="${r(h - 1.2)}" rx="1" fill="#b5aa98"/>`;
      return s;
    },
    bank = (x, y) =>
      `<path d="M${x} ${r(y)}v-7m16 7v-7m-19 0h22m-22 0v-6" fill="none" stroke="#6b4a2f" stroke-width="2.200" stroke-linecap="round"/>`,
    rahmen = s =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><rect width="${W}" height="${H}" fill="#dfeaf0"/><path d="M0 ${r(hang(0) - 26)}Q60 34 ${W} 12V${H}H0z" fill="#cfe0c4"/>${s}</svg>`;

  // what a place to sit is paved with, and the parasol that makes it one
  const BELAG = {
      platten: x => `<rect x="${x}" y="${r(Z - 3)}" width="12.500" height="5" rx="1" fill="#d5cdbd" stroke="#968c7c" stroke-width=".8"/>`,
      holz: x => `<rect x="${x}" y="${r(Z - 5)}" width="12.500" height="3.500" fill="#b9814c" stroke="#7a5230" stroke-width=".8"/><rect x="${x + 4}" y="${r(Z - 1.5)}" width="4" height="4" fill="#7a5230"/>`,
      kies: x => `<circle cx="${x + 2.5}" cy="${r(Z - 0.6)}" r="2.400" fill="#e3d8b8"/><circle cx="${x + 6.5}" cy="${r(Z - 1.2)}" r="2.500" fill="#cfc29d"/><circle cx="${x + 10.5}" cy="${r(Z - 0.6)}" r="2.400" fill="#ddd0ac"/>`,
    }, // prettier-ignore
    schirm = `<path d="M92 ${r(Z - 3)}V${r(Z - 34)}" stroke="#7a5a3c" stroke-width="2"/><path d="M73 ${r(Z - 27)}Q92 ${r(Z - 45)} 111 ${r(Z - 27)}z" fill="#d9704e"/>`;
  // a level place: a wall or a bank to the valley, a wall or a bank to the hill
  function eben(tal, berg, belag) {
    const [t, b] = [auslauf(A, -1), auslauf(B, 1)],
      L = [
        [0, hang(0)],
        ...(tal ? [[A, hang(A)]] : [t]),
        [A, Z],
        [B, Z],
        ...(berg ? [[B, hang(B)]] : [b]),
        [W, hang(W)],
      ],
      wiese = belag ? gras(L.slice(0, 2)) + gras(L.slice(-2)) : gras(L);
    return rahmen(
      baum(149, hang(149), 0.85) +
        boden(L, '#a98259') +
        // what was put on is lighter than what has always lain there
        `<path d="M${linie([tal ? [A, hang(A)] : t, [A, Z], [(A + B) / 2, Z]])}Z" fill="#c8a679"/>` +
        wiese +
        gestrichelt([tal ? [A, hang(A)] : t, berg ? [B, hang(B)] : b]) +
        (belag ? schirm + [0, 1, 2, 3, 4].map(k => BELAG[belag](A + 1 + k * 13.4)).join('') : '') +
        (tal ? mauer(A - 9, Z - 1.5, hang(A) + 7) : '') +
        (berg ? mauer(B, hang(B) - 2.5, Z + 4) : '') +
        bank(belag ? 58 : 70, Z - (belag === 'holz' ? 5 : 2))
    );
  }
  function mulde(wasser) {
    const y = 48,
      L = wasser
        ? [[0, y], [36, y], [54, y + 19], [106, y + 19], [124, y], [W, y]] // prettier-ignore
        : Array.from({ length: 41 }, (_, i) => [
            i * 4,
            y - 4 + 0.05 * i * 4 + 17 * Math.exp(-(((i * 4 - 80) / 26) ** 2)),
          ]);
    const halm = (x, h) => `<path d="M${x} ${y + 18}q${h % 2 ? 2 : -2} ${-h / 2} ${h % 2 ? 4 : -3} ${-h}" fill="none" stroke="#5f8f47" stroke-width="1.800"/>`; // prettier-ignore
    return rahmen(
      baum(18, y, 0.9) +
        boden(L, '#a98259') +
        (wasser ? `<path d="M${linie([[43, y + 7.5], [54, y + 19], [106, y + 19], [117, y + 7.5]])}Z" fill="#8fbfd6"/>` : '') + // prettier-ignore
        gras(L) +
        (wasser
          ? halm(60, 17) + halm(65, 22) + halm(98, 19) + halm(93, 14) + gestrichelt([[36, y], [124, y]]) // prettier-ignore
          : gestrichelt([[34, y - 2.3], [126, y + 2.3]])) // prettier-ignore
    );
  }
  // steps up the slope: blocks of stone or concrete, or beams with gravel behind; with walls the ground beside them stands higher
  function stufen(art, wand) {
    const n = 6,
      [x0, x1] = [36, 124],
      l = (x1 - x0) / n,
      z = i => hang(x0) - (i * (hang(x0) - hang(x1))) / n,
      F = { stein: ['#d8c39c', '#a48c63'], beton: ['#d5d5d0', '#97978f'], holz: ['#b9814c', '#7a5230'] }[art];
    let s = '';
    for (let i = 0; i < n; i++) {
      const [x, y, h] = [x0 + i * l, z(i + 1), z(i) - z(i + 1)];
      s +=
        art === 'holz'
          ? `<rect x="${r(x + 4)}" y="${r(y + 1)}" width="${r(l - 3)}" height="${r(h + 3)}" fill="#e3d8b8"/><rect x="${r(x)}" y="${r(y)}" width="5" height="${r(h + 4)}" rx=".8" fill="${F[0]}" stroke="${F[1]}" stroke-width=".8"/>`
          : `<rect x="${r(x)}" y="${r(y)}" width="${r(l + 2)}" height="${r(h + 4)}" rx="${art === 'stein' ? 1.4 : 0.4}" fill="${F[0]}" stroke="${F[1]}" stroke-width=".9"/>`;
    }
    const L = [[0, hang(0)], [x0, hang(x0)], [x1, hang(x1)], [W, hang(W)]], // prettier-ignore
      ueber = L.slice(1, 3).map(([x, y]) => [x, y - 13]);
    return rahmen(
      (wand
        ? `<path d="M${linie([L[1], ...ueber, L[2]])}Z" fill="#c9bfae" stroke="#8d8478" stroke-width="1"/><path d="M${linie(ueber.map(([x, y]) => [x, y + 5]))}" stroke="#8d8478" stroke-width=".8"/>`
        : '') +
        baum(149, hang(149), 0.85) +
        boden(L, '#a98259') +
        gras(L.slice(0, 2)) +
        gras(L.slice(2)) +
        s
    );
  }
  const BILDER = {
    'boden-eben': () => eben(false, false),
    'boden-eben-boeschung': () => eben(false, false),
    'boden-eben-mauer-unten': () => eben(true, false),
    'boden-eben-mauer-oben': () => eben(false, true),
    'boden-eben-mauer': () => eben(true, true),
    'boden-eben-terrasse': () => eben(true, true, 'platten'),
    'boden-eben-terrasse-holz': () => eben(true, true, 'holz'),
    'boden-eben-terrasse-kies': () => eben(true, true, 'kies'),
    'boden-mulde': () => mulde(true),
    'boden-mulde-eben': () => mulde(true),
    'boden-mulde-weich': () => mulde(false),
    'boden-stufen': () => stufen('stein'),
    'boden-stufen-stein': () => stufen('stein'),
    'boden-stufen-beton': () => stufen('beton'),
    'boden-stufen-holz': () => stufen('holz'),
    'boden-stufen-mauer': () => stufen('stein', true),
  };
  const da = {};
  const svg = id => (Object.hasOwn(BILDER, id) ? (da[id] = da[id] || BILDER[id]()) : '');
  const url = id => (s => s && 'data:image/svg+xml,' + encodeURIComponent(s))(svg(id));
  return { svg, url };
})();
