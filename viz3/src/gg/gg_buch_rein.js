// ===================== natur-verweilen: the garden book – its pages and how a page bends (GGBUCHREIN, pure) =====================
// Falko, 23.12.2026: „vielleicht im Buch blättern“. A book about this garden: a page for every kind of plant that stands in the plan or already grows there – its
// name, a drawing, a few sentences, when it blooms and bears –, and between them poems of the season (gg/gg_buch_texte.js). Here is what goes on which page, how a
// page is set (on any 2D context), and the shape of an open book: two blocks of paper that rise out of the fold and fall to the outer edge, the sheet between them
// bending as paper does – its length never changes, the corner one lifts goes first, the air holds it back when it falls.
//   GGBUCHREIN.seiten({ pflanzen, baeume, monat, jahr })   → [page] (0 the endpaper on the left, 1 the title …, always an even number)
//       pflanzen: [{ p: the plant's data (gartenplaner/pflanzen.json), n: how many }], baeume: ['apple', …] the kinds that stand there today
//   GGBUCHREIN.male(c, S, W, H, nr)       draws a page
//   GGBUCHREIN.profil(s, dicke)           the paper's surface: angle at s (0 the fold … 1 the edge), rad
//   GGBUCHREIN.bogen(k, v, dR, dL, n)     the sheet k (0 lies right … 1 lies left) at the height v (0 foot … 1 head): n + 1 points [x, z] in page widths
import { GGBUCHTEXTE } from './gg_buch_texte.js';
import { GGBUCHBILDER } from './gg_buch_bilder.js';
export const GGBUCHREIN = (() => {
  const { sin, cos, PI, min, max, exp, floor } = Math,
    MON = [
      'Januar',
      'Februar',
      'März',
      'April',
      'Mai',
      'Juni',
      'Juli',
      'August',
      'September',
      'Oktober',
      'November',
      'Dezember',
    ],
    MASS = { w: 0.148, h: 0.21 }, // m: a page
    SCHRIFT = '"Palatino Linotype","Iowan Old Style","Book Antiqua",Palatino,"Liberation Serif",Georgia,serif',
    TINTE = '#3a3024',
    LEISE = '#7d6a4c',
    AKZENT = '#8a5a2b';
  // ================================================ what is in it ================================================
  const monate = m => {
    if (!m || !m.length) return '';
    const [a, b] = [m[0], m[m.length - 1]];
    return a === b
      ? MON[a - 1]
      : (b - a + 12) % 12 === 1
        ? `${MON[a - 1]}, ${MON[b - 1]}`
        : `${MON[a - 1]} bis ${MON[b - 1]}`;
  };
  const kurz = (t, n) => {
    // whole sentences, as many as fit
    const S = String(t || '').match(/[^.!?]+[.!?]+(\s|$)/g) || [String(t || '')];
    let out = '';
    for (const s of S) {
      if (out && out.length + s.length > n) break;
      out += s;
    }
    return out.trim();
  };
  function seiten({ pflanzen = [], baeume = [], monat = 6, jahr = 2026 } = {}) {
    const P = [];
    // what already stands there, then the plan: what blooms or bears just now first
    const da = new Set();
    for (const k of baeume) {
      const b = GGBUCHTEXTE.baeume[k];
      if (b && !da.has(k)) {
        da.add(k);
        P.push({
          art: 'pflanze',
          id: b.id,
          name: b.name,
          latein: b.art,
          text: b.text,
          bluete: b.bluete,
          ernte: b.ernte,
          farben: b.farben,
          form: GGBUCHBILDER.art(b),
          n: 0,
          heute: true,
        });
      }
    }
    const drin = m => !!m && !!m.length && (monat - m[0] + 12) % 12 <= (m[m.length - 1] - m[0] + 12) % 12;
    const jetzt = p => (drin(p.bluete && p.bluete.monate) ? 0 : drin(p.ernte && p.ernte.monate) ? 1 : 2);
    const arten = new Map();
    for (const { p, n } of pflanzen) {
      if (!p) continue;
      const k = p.name + '|' + p.art,
        a = arten.get(k);
      if (a) {
        a.n += n || 1;
        if (p.sorte && !a.sorten.includes(p.sorte)) a.sorten.push(p.sorte);
      } else arten.set(k, { p, n: n || 1, sorten: p.sorte ? [p.sorte] : [] });
    }
    for (const { p, n, sorten } of [...arten.values()]
      .sort((a, b) => jetzt(a.p) - jetzt(b.p) || b.n - a.n)
      .slice(0, 18))
      P.push({
        art: 'pflanze',
        id: p.id,
        name: String(p.name).replace(/\s*\(.*\)/, ''),
        latein: String(p.art).replace(/\s*\(.*\)/, ''),
        sorte: sorten.length === 1 ? sorten[0] : sorten.length ? sorten.slice(0, 3).join(', ') : '',
        text: kurz(p.text, 330),
        bluete: p.bluete && p.bluete.monate,
        ernte: p.ernte && p.ernte.monate,
        farben: p.darstellung || {},
        form: GGBUCHBILDER.art(p),
        n,
      });
    // the poems: those of the month first, then those that always fit, then the rest of the year
    const G = GGBUCHTEXTE.gedichte
      .map((g, i) => ({ g, i, r: !g.mo ? 1 : g.mo.includes(monat) ? 0 : 2 }))
      .sort((a, b) => a.r - b.r || a.i - b.i)
      .map(e => Object.assign({ art: 'gedicht' }, e.g));
    // … before all of it the month itself: what blooms in this garden now, what can be picked
    const was = k => [...new Set(P.filter(p => drin(p[k])).map(p => p.name))].slice(0, 9),
      out = [
        { art: 'vorsatz' },
        { art: 'titel', monat, jahr },
        Object.assign(
          { art: 'monat', monat, name: MON[monat - 1], blueht: was('bluete'), reif: was('ernte') },
          GGBUCHTEXTE.monate[monat - 1]
        ),
      ];
    // a poem after every two plants; what is left of the poems at the end
    let g = 0;
    if (!P.length) out.push(...G.splice(0));
    P.forEach((p, i) => {
      if (i % 2 === 0 && g < G.length) out.push(G[g++]);
      out.push(p);
    });
    out.push(...G.slice(g));
    out.push({ art: 'ende' });
    if (out.length % 2) out.push({ art: 'vorsatz' });
    return out;
  }
  // ================================================ setting a page ================================================
  const font = (c, px, o = {}) => (c.font = `${o.kursiv ? 'italic ' : ''}${o.fett ? '600 ' : ''}${px}px ${SCHRIFT}`);
  // … as large as it goes: at most px, and the text no wider than b
  const passend = (c, text, px, b, o) => {
    font(c, px, o);
    const w = c.measureText(text).width;
    if (w > b) font(c, Math.floor(((px * b) / w) * 10) / 10, o);
  };
  // text into lines no longer than `b`
  function umbruch(c, text, b) {
    const L = [];
    let z = [];
    for (const w of String(text).split(/\s+/)) {
      if (z.length && c.measureText([...z, w].join(' ')).width > b) {
        L.push(z);
        z = [];
      }
      z.push(w);
    }
    if (z.length) L.push(z);
    return L;
  }
  // a paragraph from (x, y), lines of width b; spread to both edges where the gaps stay small. → the y below it
  function absatz(c, text, x, y, b, zh, o = {}) {
    const L = umbruch(c, text, b),
      lz = c.measureText(' ').width;
    L.forEach((z, i) => {
      const w = c.measureText(z.join(' ')).width,
        rest = b - w,
        voll = i < L.length - 1 && z.length > 2 && rest / (z.length - 1) < lz * 1.7;
      if (o.mitte) {
        c.textAlign = 'center';
        c.fillText(z.join(' '), x + b / 2, y);
        c.textAlign = 'left';
      } else if (voll) {
        let u = x;
        for (const s of z) {
          c.fillText(s, u, y);
          u += c.measureText(s).width + lz + rest / (z.length - 1);
        }
      } else c.fillText(z.join(' '), x, y);
      y += zh;
    });
    return y;
  }
  function sperr(c, t, x, y, px, farbe, weit = 0.16) {
    // small capitals: capitals set wide
    font(c, px);
    c.fillStyle = farbe;
    const Z = [...t.toUpperCase()],
      ab = px * weit,
      b = Z.reduce((s, z) => s + c.measureText(z).width + ab, -ab);
    c.textAlign = 'left';
    let u = x - b / 2;
    for (const z of Z) {
      c.fillText(z, u, y);
      u += c.measureText(z).width + ab;
    }
  }
  // W × H px; nr: the page's number (even: a left page)
  function male(c, S, W, H, nr) {
    const s = W / 744; // everything below is thought for 744 × 1056
    c.save();
    c.scale(s, s);
    const links = nr % 2 === 0,
      innen = 88,
      aussen = 66,
      x0 = links ? aussen : innen,
      b = 744 - innen - aussen,
      m = x0 + b / 2;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.fillStyle = TINTE;
    if (S.art === 'vorsatz') vorsatz(c);
    else if (S.art === 'titel') titel(c, S, m);
    else if (S.art === 'pflanze') pflanze(c, S, x0, b, m);
    else if (S.art === 'gedicht') gedicht(c, S, x0, b, m);
    else if (S.art === 'monat') monatsblatt(c, S, x0, b, m);
    else ende(c, m, x0, b);
    if (S.art === 'pflanze' || S.art === 'gedicht' || S.art === 'monat') {
      font(c, 19);
      c.fillStyle = LEISE;
      c.textAlign = 'center';
      c.fillText(String(nr), m, 1012);
      c.textAlign = 'left';
    }
    c.restore();
  }
  function pflanze(c, S, x0, b, m) {
    sperr(c, S.heute ? 'Steht schon da' : 'Im Garten', m, 74, 14, LEISE, 0.22);
    passend(c, S.name, 52, b);
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.fillText(S.name, m, 132);
    const latein = S.latein + (S.sorte ? ` – ${S.sorte}` : '');
    passend(c, latein, 25, b, { kursiv: true });
    c.fillStyle = AKZENT;
    c.fillText(latein, m, 168);
    c.textAlign = 'left';
    // the words first: many of them are set a little smaller, and the drawing gives way
    let px2 = 24.5,
      zh = 34;
    font(c, px2);
    let n = umbruch(c, S.text, b).length;
    if (n > 5) {
      font(c, (px2 = 22.5));
      zh = 30;
      n = umbruch(c, S.text, b).length;
    }
    const y0 = min(742, 900 - (n - 1) * zh),
      g = min(1, (y0 - 252) / 490);
    c.save();
    c.translate(m - 262 * g, 200);
    c.scale(g, g);
    let k = 0;
    for (const z of S.id) k = (k * 31 + z.charCodeAt(0)) % 9973;
    GGBUCHBILDER.pflanze(
      c,
      Object.assign({ farben: S.farben }, S.form),
      524,
      S.form.blatt === 'gefiedert' ? 456 : 490,
      k
    );
    c.restore();
    font(c, px2);
    c.fillStyle = TINTE;
    const y = absatz(c, S.text, x0, y0, b, zh);
    const F = [];
    if (S.bluete) F.push('Blüte ' + monate(S.bluete));
    if (S.ernte) F.push('Ernte ' + monate(S.ernte));
    if (S.n) F.push(S.n === 1 ? 'eine im Garten' : `${S.n} im Garten`);
    GGBUCHBILDER.zierde(c, m, max(922, y + 4), 240);
    const zeile = F.join('  ·  ');
    passend(c, zeile, 20.5, b, { kursiv: true });
    c.fillStyle = LEISE;
    c.textAlign = 'center';
    c.fillText(zeile, m, max(958, y + 40));
    c.textAlign = 'left';
  }
  const liste = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || '');
  function monatsblatt(c, S, x0, b, m) {
    sperr(c, 'Gerade jetzt', m, 74, 14, LEISE, 0.22);
    passend(c, S.name, 52, b);
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.fillText(S.name, m, 132);
    c.textAlign = 'left';
    c.save();
    c.translate(m - 216, 176);
    c.scale(1.15, 1.15);
    GGBUCHBILDER.vignette(c, S.bild, 376, 138);
    c.restore();
    font(c, 27);
    c.fillStyle = TINTE;
    let y = absatz(c, S.text, x0 + 20, 420, b - 40, 40, { mitte: true });
    GGBUCHBILDER.zierde(c, m, y + 14, 240);
    y += 78;
    for (const [kopf, L, leer] of [
      [
        'Es blüht',
        S.blueht,
        S.monat > 10 || S.monat < 3 ? 'Nichts. Der Garten ruht sich aus.' : 'Noch nichts. Im Plan ist Platz.',
      ],
      ['Zu ernten', S.reif, ''],
    ]) {
      if (!L.length && !leer) continue;
      sperr(c, kopf, m, y, 15, AKZENT, 0.2);
      font(c, 24.5, { kursiv: !L.length });
      c.fillStyle = L.length ? TINTE : LEISE;
      y = absatz(c, L.length ? liste(L) : leer, x0, y + 40, b, 34, { mitte: true }) + 34;
    }
  }
  function gedicht(c, S, x0, b, m) {
    const n = S.zeilen.length,
      leer = S.zeilen.filter(z => !z).length,
      hoch = zh => (n - leer) * zh + leer * zh * 0.62,
      // a long one: its picture smaller, the title higher
      lang = hoch(38) > 600,
      oben = lang ? 230 : 268,
      platz = (S.zusatz ? 832 : 930) - oben - 18;
    let px = 27,
      zh = 38;
    if (hoch(zh) > platz) {
      zh = platz / hoch(1);
      px = min(px, zh / 1.26);
    }
    font(c, px);
    const weit = max(...S.zeilen.map(z => c.measureText(z).width));
    if (weit > b) font(c, (px = floor((px * b) / weit)));
    c.save();
    c.translate(m - 188 * (lang ? 0.74 : 1), lang ? 58 : 62);
    if (lang) c.scale(0.74, 0.74);
    GGBUCHBILDER.vignette(c, S.bild, 376, 138);
    c.restore();
    passend(c, S.titel, 38, b);
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.fillText(S.titel, m, oben);
    c.textAlign = 'left';
    font(c, px);
    const br = max(...S.zeilen.map(z => c.measureText(z).width)),
      x = m - br / 2;
    let y = oben + 18 + max(0, (platz - hoch(zh)) * 0.3) + zh;
    for (const z of S.zeilen) {
      if (z) c.fillText(z, x, y);
      y += z ? zh : zh * 0.62;
    }
    font(c, 22, { kursiv: true });
    c.fillStyle = AKZENT;
    c.textAlign = 'right';
    c.fillText(S.von + (S.jahr ? `, ${S.jahr}` : ''), min(x0 + b, x + br + 40), y + 14);
    c.textAlign = 'left';
    if (S.zusatz) {
      font(c, 19, { kursiv: true });
      c.fillStyle = LEISE;
      absatz(c, S.zusatz, x0 + 40, max(y + 66, 900), b - 80, 26, { mitte: true });
    }
  }
  function titel(c, S, m) {
    // a wreath, the title in it
    const R = GGBUCHBILDER.zufall(4),
      n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        x = m + cos(a) * 224,
        y = 430 + sin(a) * 224;
      for (const z of [-1, 1]) {
        c.save();
        c.translate(x, y);
        c.rotate(a + PI / 2 + z * 0.62);
        GGBUCHBILDER.blatt(
          c,
          i % 3 ? 'oval' : 'lanzett',
          62 + R() * 16,
          i % 3 ? 30 : 17,
          ['#6b8a45', '#55773b', '#7f9a52'][i % 3],
          R,
          { adern: 3 }
        );
        c.restore();
      }
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * PI + 0.2;
      c.save();
      c.translate(m + cos(a) * 226, 430 + sin(a) * 226);
      c.rotate(R() * 2);
      GGBUCHBILDER.bluete(
        c,
        i % 3 === 2 ? 'korb' : 'stern5',
        i % 3 === 2 ? 25 : 21,
        ['#f0c9d2', '#8f86cf', '#f3efe2'][i % 3],
        R,
        {}
      );
      c.restore();
    }
    font(c, 74);
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.fillText('Garten', m, 418);
    c.fillText('buch', m, 492);
    GGBUCHBILDER.zierde(c, m, 740, 300);
    font(c, 28, { kursiv: true });
    c.fillStyle = AKZENT;
    c.fillText('Was hier wächst, und was man', m, 800);
    c.fillText('dabei lesen kann', m, 838);
    c.textAlign = 'left';
    sperr(c, `Ratscher · ${MON[S.monat - 1]} ${S.jahr}`, m, 930, 17, LEISE, 0.2);
  }
  function ende(c, m, x0, b) {
    c.save();
    c.translate(m - 200, 250);
    GGBUCHBILDER.vignette(c, 'bluemchen', 400, 150);
    c.restore();
    font(c, 30, { kursiv: true });
    c.fillStyle = TINTE;
    c.textAlign = 'center';
    c.fillText('Zwischen diese Seiten', m, 500);
    c.fillText('passt noch eine Blume.', m, 542);
    c.textAlign = 'left';
    GGBUCHBILDER.zierde(c, m, 610, 240);
    void x0;
    void b;
  }
  // the coloured paper inside the cover: sprigs in rows, each a little different
  function vorsatz(c) {
    c.fillStyle = '#8fa284';
    c.fillRect(0, 0, 744, 1056);
    const R = GGBUCHBILDER.zufall(12);
    for (let j = -1; j < 10; j++)
      for (let i = -1; i < 7; i++) {
        c.save();
        c.translate(i * 128 + (j % 2 ? 64 : 0) + 30, j * 118 + 60);
        c.rotate((j % 2 ? 0.5 : -0.4) + (R() - 0.5) * 0.3);
        c.strokeStyle = 'rgba(244,238,220,0.75)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-34, 8);
        c.quadraticCurveTo(0, -8, 36, 2);
        c.stroke();
        for (let q = 0; q < 6; q++) {
          c.beginPath();
          c.ellipse(-24 + q * 11, (q % 2 ? 9 : -9) + sin(q) * 2, 9, 3.6, q % 2 ? 0.7 : -0.7, 0, 2 * PI);
          c.fillStyle = q === 5 ? 'rgba(214,150,140,0.85)' : 'rgba(244,238,220,0.62)';
          c.fill();
        }
        c.restore();
      }
  }
  // ================================================ paper ================================================
  // dicke: the block's height over the board at the fold, in page widths. Out of the fold it rises steeply, then it lies nearly flat, sinking a little
  function profil(s, dicke) {
    const L = 0.085,
      steil = min(1.35, (dicke / L) * 1.05 + 0.06),
      // (it sinks by 0.037 at most – a few sheets by less: at the outer edge the paper still lies on the board, not in it)
      sinkt = clamp((steil * L - 0.45 * dicke) / 0.037, 0, 1);
    return steil * exp(-s / L) - sinkt * (0.05 * s + 0.012);
  }
  const NEIG = 0.16; // rad: the boards rise to their outer edges – the hands hold the book like a bowl
  const flaeche = (dicke, n = 32, bis = 1) => {
    const P = [[0, 0]];
    for (let i = 1; i <= n; i++) {
      const s = ((i - 0.5) / n) * bis,
        w = NEIG + profil(s, dicke),
        p = P[i - 1];
      P.push([p[0] + (cos(w) * bis) / n, p[1] + (sin(w) * bis) / n]);
    }
    return P;
  };
  const glatt = k => k * k * (3 - 2 * k),
    clamp = (v, a, b) => max(a, min(b, v));
  function bogen(k, v, dR, dL, n = 32) {
    const P = [[0, 0]],
      bauch = sin(PI * k),
      // the lifted corner is at the foot; it goes ahead, and comes down ahead as well
      ecke = (0.5 - v) * 0.13 * bauch,
      // first the edge leads (a finger draws it up), then the air holds it back
      fuehrt = 0.34 * bauch * cos(PI * min(1, k * 1.15)),
      steif = 0.46 * bauch * bauch * (1 - glatt(clamp((k - 0.42) / 0.3, 0, 1)));
    for (let i = 1; i <= n; i++) {
      const s = (i - 0.5) / n,
        a = NEIG + profil(s, dR),
        b = PI - NEIG - profil(s, dL),
        t = clamp(k + (fuehrt + ecke) * (s - 0.35) * 1.25, 0, 1),
        // near the fold the sheet keeps to its block longer
        // … and it never stands stiff: on its way up it lags below and goes ahead above
        w =
          a +
          (b - a) * glatt(t) +
          0.275 * bauch * (0.5 - s) * (1 - 2 * k) -
          steif * sin(2 * PI * s) * min(1, 0.3 + s * 2),
        p = P[i - 1];
      P.push([p[0] + cos(w) / n, p[1] + sin(w) / n]);
    }
    return P;
  }
  // how far a page has turned after u (0 … 1) of its time: lifted slowly, over quickly, laid down softly
  const wenden = u => {
    const x = clamp(u, 0, 1);
    return x < 0.18 ? 0.055 * glatt(x / 0.18) : 0.055 + 0.945 * (1 - Math.pow(1 - glatt((x - 0.18) / 0.82), 1.15));
  };
  return { MASS, SCHRIFT, NEIG, seiten, male, umbruch, monate, kurz, profil, flaeche, bogen, wenden };
})();
