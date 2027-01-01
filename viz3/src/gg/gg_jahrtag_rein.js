// ===================== planer/schoenheit 8: the year and the day as two strips to draw along (GGJTREIN, pure) =====================
// For the window „Jahreszeit und Licht“ (gg/gg_jahrtag.js): what is painted on the two strips, where a day and an hour lie on them, and the words beside
// them. Pure: no page, no clock, no garden – tested in node (viz3/test/unit/planer_jahrtag.test.mjs).
// The year is one tree in a meadow, twelve times: bare, in bud, in blossom, green, golden, bare again. The day is the sky from midnight to midnight, as long
// as the sun of that day and that place makes it, with the sun's way drawn in.
//   GGJTREIN.nr(m, d)            the day of the year, 1 … 365        .tag(n) → { m, d }        .datum(n) → '1. Mai'        .uhr(min) → '14:05'
//   GGJTREIN.ZEITEN / .STUNDEN   the seasons and the times of day as pieces of their strip: [key, name, from, to]     .zeit(n) / .stunde(min) → key
//   GGJTREIN.stelle(v, von, bis, w, rand) → where v lies on a strip of w px whose handle is 2 · rand wide
//   GGJTREIN.jahr({ w, h, rand }) · .himmel({ w, h, rand, auf, unter, hoch })   the pictures (SVG); auf, unter: hours, null where the sun stays up or down;
//                                hoch(h): its height in degrees
//   GGJTREIN.sonne(el, h) → { y, farbe }   where in the sky the handle stands, and its colour: sun, low sun, moon
//   GGJTREIN.blueht(rows, n)     what is in bloom that day, from the rows of GPBLUETE.zeilen: { text, kurz: … in less room, alle: the names }
export const GGJTREIN = (() => {
  const { min, max, round, sin, cos, PI } = Math,
    klemm = (v, a, b) => max(a, min(b, v)),
    MON = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' '),
    TAG1 = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]; // days before each month (no leap year: the strip has 365)
  const nr = (m, d) => klemm(TAG1[m - 1] + d, 1, 365);
  function tag(n) {
    const q = klemm(round(n), 1, 365);
    let m = 1;
    while (q > TAG1[m]) m++;
    return { m, d: q - TAG1[m - 1] };
  }
  const datum = n => {
    const q = tag(n);
    return q.d + '. ' + MON[q.m - 1];
  };
  const zwei = v => String(v).padStart(2, '0'),
    uhr = t => {
      const q = ((round(t) % 1440) + 1440) % 1440;
      return Math.floor(q / 60) + ':' + zwei(q % 60);
    };
  // (the seasons of the weather service: whole months)
  const ZEITEN = [
      ['winter', 'Winter', 1, 59],
      ['fruehling', 'Frühling', 60, 151],
      ['sommer', 'Sommer', 152, 243],
      ['herbst', 'Herbst', 244, 334],
      ['winter', '', 335, 365],
    ],
    STUNDEN = [
      ['nacht', '', 0, 300],
      ['morgen', 'Morgen', 300, 660],
      ['mittag', 'Mittag', 660, 960],
      ['abend', 'Abend', 960, 1260],
      ['nacht', 'Nacht', 1260, 1440],
    ];
  const zeit = n => ZEITEN.find(z => n >= z[2] && n <= z[3])[0],
    stunde = t => STUNDEN.find(z => t >= z[2] && t < z[3])?.[0] || 'nacht';
  const stelle = (v, von, bis, w, rand) => rand + ((v - von) / (bis - von)) * (w - 2 * rand);
  // ---------------- painting ----------------
  const h01 = (k, s) => {
      let x = Math.imul((k | 0) ^ Math.imul(s | 0, 0x9e3779b1), 0x85ebca6b);
      x ^= x >>> 13;
      x = Math.imul(x, 0xc2b2ae35);
      x ^= x >>> 16;
      return (x >>> 0) / 4294967296;
    },
    f1 = v => String(round(v * 10) / 10);
  // month by month: the sky at the top and at the horizon, the meadow, the leaves (dark, middle, light), how many of a hundred are there, what else hangs in the tree
  // (its colour, how many), how large a leaf is
  const M = [
    ['#cdd8de', '#e7eaea', '#b6b99c', null, 0],
    ['#cfdbe2', '#e9ecea', '#b2b88f', null, 0],
    ['#c6dbe6', '#e8eee9', '#a6b97c', ['#8a9a4c', '#a3b45a', '#b9c86c'], 64, null, 0.42],
    ['#bcdaea', '#e6f0ea', '#97be66', ['#a7c364', '#f0d6dc', '#fbeff0'], 82, ['#ffffff', 26], 0.86],
    ['#aed4ec', '#e3f0ee', '#86b854', ['#7fae4a', '#97c25e', '#b5d67c'], 100, ['#fff7f8', 26]],
    ['#a3cfec', '#e2f0ee', '#7bae4a', ['#4f8a37', '#68a546', '#8dc163'], 100],
    ['#9ccbea', '#e4f0ea', '#82ac4a', ['#3f7a30', '#549239', '#76ae52'], 100],
    ['#a4cce6', '#eaf0e2', '#9aab52', ['#44782f', '#5b8c39', '#7ea650'], 100],
    ['#b0cfe0', '#efeedd', '#a0aa55', ['#6b8433', '#8a9a3d', '#b0b04f'], 100, ['#c2382c', 9]],
    ['#bacfd9', '#f1e8d3', '#aa9f55', ['#a8541f', '#cf7d28', '#e7ab3f'], 96],
    ['#c4ced1', '#ebe6da', '#a59a6c', ['#8a5a2c', '#a9713a', '#c08f52'], 24],
    ['#cad4d9', '#e8e9e7', '#b3b39b', null, 0],
  ];
  // the bare tree: trunk and boughs, in the frame of its foot
  const HOLZ =
    'M0,0C-.4,-5 .3,-9 0,-14M0,-9C-2,-12 -5.4,-13 -7.4,-17.4M0,-10.5C2.6,-13 5,-14.4 7,-18.6M0,-13.6C-1,-17.4 -2.6,-20 -3,-25M0,-13.6C1.4,-17 2.6,-20.6 3.4,-24.4M-4.6,-13.8C-6.6,-14 -8.4,-13.4 -10,-13.6M4.2,-14.2C6.4,-14 8,-13.2 10,-13M-1.6,-18.4C-3.6,-20 -5.4,-21 -6.8,-22.4M1.9,-18.8C3.8,-20 6,-21 7.4,-22.6';
  // the crown: dabs over a round of 11 px, those at the top left in the light
  const TUPFER = Array.from({ length: 62 }, (_, i) => {
    const a = i * 2.39996,
      r = 10.6 * Math.sqrt((i + 0.5) / 62);
    return { x: cos(a) * r, y: sin(a) * r * 0.92, r: 1.9 + 1.3 * h01(i, 3), k: h01(i, 7) };
  });
  function baum(x, y, i) {
    const [, , , laub, dicht, dazu, blatt = 1] = M[i];
    let s = `<g transform="translate(${f1(x)} ${f1(y)}) scale(1.1)"><path d="${HOLZ}" fill="none" stroke="#5d4c3c" stroke-width="1.15" stroke-linecap="round"/><path d="M0,0C-.4,-5 .3,-9 0,-14" stroke="#5d4c3c" stroke-width="2.3" stroke-linecap="round" fill="none"/>`;
    if (laub) {
      const L = TUPFER.filter((q, j) => h01(j, 11) * 100 < dicht).map(q => {
        const licht = -(q.x * 0.55 + q.y) / 11 + (q.k - 0.5) * 0.9;
        return { q, t: licht < -0.28 ? 0 : licht < 0.34 ? 1 : 2 };
      });
      for (const t of [0, 1, 2]) {
        const d = L.filter(e => e.t === t);
        if (d.length)
          s += `<g fill="${laub[t]}">${d.map(e => `<circle cx="${f1(e.q.x)}" cy="${f1(e.q.y - 17.5)}" r="${f1(e.q.r * blatt)}"/>`).join('')}</g>`;
      }
      if (dazu) {
        const D = TUPFER.filter(
          (q, j) => h01(j, 17) * 100 < dazu[1] * 1.6 && (dazu[1] > 12 || q.x * q.x + q.y * q.y < 80)
        ).slice(0, dazu[1]);
        s += `<g fill="${dazu[0]}">${D.map(q => `<circle cx="${f1(q.x + (q.k - 0.5) * 3)}" cy="${f1(q.y - 17.2)}" r="${dazu[1] > 12 ? '1.25' : '1.35'}"/>`).join('')}</g>`;
      }
      // what has fallen
      if (i === 9 || i === 10)
        s += `<g fill="${laub[1]}">${Array.from({ length: i === 9 ? 7 : 12 }, (_, j) => `<circle cx="${f1((h01(j, 21) - 0.5) * 23)}" cy="${f1(0.4 + h01(j, 22) * 4)}" r=".95"/>`).join('')}</g>`;
    }
    return s + '</g>';
  }
  const stufen = (L, w, rand) =>
    L.map(([v, c]) => `<stop offset="${f1((100 * stelle(v, 0, 1, w, rand)) / w)}%" stop-color="${c}"/>`).join('');
  function jahr({ w = 346, h = 42, rand = 3.5 } = {}) {
    // (a tree stands where the handle is in the middle of its month)
    const mitte = i => stelle((TAG1[i] + TAG1[i + 1] + 1) / 2, 1, 365, w, rand),
      quer = k => M.map((q, i) => [(i + 0.5) / 12, q[k]]),
      fuss = h - 7;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true"><defs>`;
    s += `<linearGradient id="gjo">${stufen(quer(0), w, rand)}</linearGradient><linearGradient id="gju">${stufen(quer(1), w, rand)}</linearGradient><linearGradient id="gjw">${stufen(quer(2), w, rand)}</linearGradient>`;
    s += `<linearGradient id="gjm" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="gjk"><rect width="${w}" height="${h}" fill="url(#gjm)"/></mask></defs>`;
    s += `<rect width="${w}" height="${h}" fill="url(#gju)"/><rect width="${w}" height="${h}" fill="url(#gjo)" mask="url(#gjk)"/>`;
    s += `<path d="M0,${f1(fuss - 1.5)}Q${f1(w * 0.18)},${f1(fuss - 5)} ${f1(w * 0.4)},${f1(fuss - 2.4)}T${f1(w * 0.76)},${f1(fuss - 2.6)}T${w},${f1(fuss - 3)}V${h}H0Z" fill="url(#gjw)"/>`;
    for (let i = 0; i < 12; i++) s += baum(mitte(i), fuss + 1.6, i);
    return s + '</svg>';
  }
  // ---------------- the sky of a day ----------------
  // how high the sun's picture stands on the strip: from the horizon (0) to 62 degrees, the highest there is in Germany; below the horizon the moon goes its low way
  const HOEHE = 24, // px between the horizon and the top of the sun's way
    HORIZONT = 33; // px from the top
  const sonne = el => {
    const t = klemm(el / 62, 0, 1),
      nacht = el < -1.5;
    return {
      y: nacht ? HORIZONT - 13 : HORIZONT - 3 - (HOEHE - 5) * Math.sqrt(t),
      farbe: nacht ? '#e6ebf5' : el < 7 ? '#ff9646' : el < 16 ? '#ffbe4d' : '#ffd94f',
      nacht,
    };
  };
  function himmel({ w = 346, h = 42, rand = 3.5, auf = 6, unter = 18, hoch = null } = {}) {
    const N = '#18223f',
      // hours before or after sunrise and sunset → the sky at the horizon and above
      V = [
        [-1.7, N, '#101831'],
        [-0.9, '#3a4168', '#1d294d'],
        [-0.35, '#a0728a', '#4d5b86'],
        [0.05, '#f0a878', '#8d9fbf'],
        [0.7, '#f5d9b0', '#a4c4df'],
        [2, '#d6e8ee', '#8dbfe4'],
      ],
      s1 = [],
      s2 = [];
    const setz = (t, a, b) => {
      if (t < 0 || t > 24) return;
      s1.push([t / 24, a]);
      s2.push([t / 24, b]);
    };
    if (auf === null || unter === null) {
      // (the sun does not rise or does not set that day)
      const hell = hoch && hoch(12) > 0;
      setz(0, hell ? '#f5d9b0' : N, hell ? '#a4c4df' : '#101831');
      setz(24, hell ? '#f5d9b0' : N, hell ? '#a4c4df' : '#101831');
    } else {
      const m = (auf + unter) / 2;
      setz(0, N, '#101831');
      for (const [d, a, b] of V) if (auf + d < m) setz(auf + d, a, b);
      for (const [d, a, b] of [...V].reverse()) if (unter - d > m) setz(unter - d, a, b);
      setz(24, N, '#101831');
    }
    const X = t => stelle(t, 0, 24, w, rand);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="gth">${stufen(s1, w, rand)}</linearGradient><linearGradient id="gto">${stufen(s2, w, rand)}</linearGradient><linearGradient id="gtm" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".95" stop-color="#000"/></linearGradient><mask id="gtk"><rect width="${w}" height="${h}" fill="url(#gtm)"/></mask></defs>`;
    s += `<rect width="${w}" height="${h}" fill="url(#gth)"/><rect width="${w}" height="${h}" fill="url(#gto)" mask="url(#gtk)"/>`;
    // stars, where it is dark
    if (auf !== null && unter !== null) {
      let q = '';
      for (let i = 0; i < 46; i++) {
        const t = h01(i, 31) * 24;
        if (t > auf - 1.3 && t < unter + 1.3) continue;
        q += `<circle cx="${f1(X(t))}" cy="${f1(3 + h01(i, 32) * 22)}" r="${f1(0.45 + h01(i, 33) * 0.4)}"/>`;
      }
      s += `<g fill="#dfe6f7">${q}</g>`;
    }
    // the sun's way over the land
    if (hoch) {
      const p = [];
      for (let t = 0; t <= 24.001; t += 0.25) {
        const el = hoch(t);
        if (el > -1) p.push(f1(X(t)) + ',' + f1(sonne(max(el, 0)).y));
      }
      if (p.length > 2)
        s += `<polyline points="${p.join(' ')}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-dasharray="1.5 3" stroke-linecap="round"/>`;
    }
    // a hedge, some trees and a house against the sky: by day green, at night dark, and the house has its lamps on
    const y0 = HORIZONT + 1,
      busch = (t, b, z) =>
        `M${f1(X(t) - b)},${y0 + 1}q${f1(b * 0.1)},${f1(-z)} ${f1(b * 0.6)},${f1(-z * 0.9)}q${f1(b * 0.4)},${f1(-z * 0.7)} ${f1(b * 0.8)},0q${f1(b * 0.5)},${f1(z * 0.1)} ${f1(b * 0.6)},${f1(z * 0.9)}Z`,
      land = `M0,${y0}H${w}V${h}H0Z${busch(2.6, 10, 5)}${busch(3.8, 7, 3.4)}${busch(9.4, 8, 3)}${busch(15.3, 9, 4)}${busch(23.1, 9, 4.6)}`,
      hx = X(20.75),
      haus = `M${f1(hx - 8)},${y0 + 0.6}v-5.6l8,-5.4l8,5.4v5.6Z`;
    const g = auf === null ? [[0, '#6f9a4e'], [1, '#6f9a4e']] : [[0, '#0d1424'], [klemm((auf - 0.9) / 24, 0, 1), '#141d2e'], [klemm((auf + 1.2) / 24, 0, 1), '#5f8a48'], [0.5, '#6f9f4d'], [klemm((unter - 1.2) / 24, 0, 1), '#5f8a48'], [klemm((unter + 0.9) / 24, 0, 1), '#141d2e'], [1, '#0d1424']]; // prettier-ignore
    s = s.replace('</defs>', `<linearGradient id="gtl">${stufen(g, w, rand)}</linearGradient></defs>`);
    return (
      s +
      `<path d="${land}${haus}" fill="url(#gtl)"/><path d="M${f1(hx - 4.4)},${y0 - 4.2}h2.6v2.8h-2.6zM${f1(hx + 1.8)},${y0 - 4.2}h2.6v2.8h-2.6z" fill="#ffd98a"/></svg>`
    );
  }
  // ---------------- what is in bloom ----------------
  // rows: GPBLUETE.zeilen – { name, schau: how much it catches the eye (0: nobody sees it), quelle, n, tage: [[from, to, how much]] }; what one sees most of comes first,
  // a tree before a bed
  // → { text: with two of them, kurz: with one, alle: their names }
  function blueht(rows, n) {
    const da = ([a, b, s]) => (s ?? 1) >= 0.4 && (a <= b ? n >= a && n <= b : n >= a || n <= b),
      alles = (rows || []).filter(z => (z.schau ?? 1) > 0 && (z.tage || []).length),
      baum = z => +(z.quelle === 'heute' || /baum/.test((z.p && z.p.darstellung && z.p.darstellung.typ) || '')),
      alle = alles
        .filter(z => z.tage.some(da))
        .sort((a, b) => baum(b) - baum(a) || (b.schau || 0) - (a.schau || 0) || (b.n || 1) - (a.n || 1))
        .map(z => z.name);
    if (!alle.length) {
      const text = alles.length ? 'Gerade blüht nichts' : '';
      return { text, kurz: text, alle };
    }
    const satz = k =>
      'Blüht: ' + alle.slice(0, k).join(', ') + (alle.length > k ? ` und ${alle.length - k} weitere` : '');
    return { text: satz(alle.length === 3 ? 3 : 2), kurz: satz(1), alle };
  }
  // ---------------- the window ----------------
  // moods: [key, name, tip]; what is said and where the handles stand is filled in by gg/gg_jahrtag.js – the frame is built once, or the strip one holds would go
  const skala = (L, attr, von, bis) =>
    `<div class="gg-jt-skala" role="group" aria-label="${attr === 'zeit' ? 'Jahreszeit' : 'Tageszeit'}" style="grid-template-columns:${L.map(z => z[3] - z[2] + (bis === 365 ? 1 : 0) + 'fr').join(' ')}">${L.map(([k, n]) => (n ? `<button type="button" data-${attr}="${k}">${n}</button>` : '<i></i>')).join('')}</div>`;
  // (uhr: this page has a clock window of its own, with the weather of its game: a small clock beside the hour leads there)
  const UHR =
    '<button type="button" class="gg-jt-uhr" data-uhr title="Tag und Uhrzeit genau einstellen" aria-label="Uhr stellen"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.3 1.5"/></svg></button>';
  const html = ({ stimmungen = [], licht = false, uhr: genau = false } = {}) =>
    `<section class="gg-jt-t" data-teil="tag"><div class="gg-jt-kopf"><b data-sagt="tag"></b><span data-sagt="blueht"></span></div><div class="gg-jt-band"><div class="gg-jt-bild">${jahr()}</div><input type="range" class="gg-jt-jahr" min="1" max="365" step="1" data-band="tag" aria-label="Tag im Jahr"></div>${skala(ZEITEN, 'zeit', 1, 365)}</section>` +
    `<section class="gg-jt-t" data-teil="stunde"><div class="gg-jt-kopf"><b data-sagt="stunde"></b>${genau ? UHR : ''}<span data-sagt="sonne"></span></div><div class="gg-jt-band"><div class="gg-jt-bild" data-himmel></div><input type="range" class="gg-jt-tag" min="0" max="1425" step="15" data-band="stunde" aria-label="Uhrzeit"></div>${skala(STUNDEN, 'stunde', 0, 1440)}</section>` +
    (stimmungen.length
      ? `<div class="gg-stim gg-jt-stim" role="group" aria-label="Stimmung">${stimmungen.map(([k, n, tipp]) => `<button type="button" class="gg-stim-b gg-stim-${k}" data-stim="${k}" title="${tipp}"><i></i><span>${n}</span></button>`).join('')}</div>`
      : '') +
    `<div class="gg-jt-fuss">${licht ? '<button type="button" class="gg-chip sm" data-licht="1" title="Laternen, Kerzen und Feuer, Lampen in den Häusern: in der Dämmerung gehen sie von selbst an">Alle Lichter an</button>' : ''}<span></span><button type="button" class="gg-btn sm" data-heute title="Tag, Uhrzeit und Wetter wie vorher">Zurücksetzen</button><button type="button" class="gg-btn sm" data-zu>Fertig</button></div>`;
  return { html, nr, tag, datum, uhr, ZEITEN, STUNDEN, zeit, stunde, stelle, jahr, himmel, sonne, blueht, HORIZONT };
})();
