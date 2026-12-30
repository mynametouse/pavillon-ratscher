// ===================== planer-pruefer: the garden's plan on one sheet, to a scale one can measure with a ruler (GBMASS, pure) =====================
// The Maßplan (gbau/gb_modus.js) drew every garden a thousand pixels wide, whatever it held. A whole garden of a hundred things was cut in two by the end of the page, its red numbers lay in
// heaps, every area was the same green. Here the drawing is made for the paper: the largest of the usual scales that fits, an area in the colour of what it is, its number inside it, equal
// things under one number, sizes where they are read (houses); the rest stands in the table.
//   GBMASS.zeichne(S, { b, h })   S: { grenze, haeuser: [{ name, foot, um }], baeume: [[x, y, r]], pflanzen: [{ x, y, r, name }], nord: degrees,
//                                      heute: [{ art: key of HEUTE, name, foot, linie: the line it runs along }]   what else is there today
//                                      tor: { p: the gate, q: a step outside of it }
//                                      dinge: [{ id, n, name, art, foot, roof, haus, flaeche, linie, frei, x, y, seiten: [{ m, n, t }], rand: { d, p, q }, oeff: [{ p, q, tuer }], … }] }
//                                 in metres of the sheet (y up)            b × h: the room on the paper in millimetres
//        → { svg, M (1 : M), b, h (mm), viele, gruppen: [{ nr, dinge }], pflanzen: [{ k: 'A', name, n }], arten: [ids of ART that are there] }
//   GBMASS.art(typ, o, facts)     what an area or a thing is on the plan: a key of ART
//   GBMASS.papier(S)              → { quer, b, h }   which way round the sheet of its own is larger
//   GBMASS.gruppen(dinge)         → { viele, gruppen: [{ nr, dinge }] }   the numbers without the drawing
//   GBMASS.tabelle(gruppen, { eigen, mehr, std: d => hours, baeume: { k, n, eur } })      GBMASS.legende(R)      GBMASS.CSS
import { GBLISTE } from './gb_liste.js';
export const GBMASS = (() => {
  const E = 4, // units of the drawing per millimetre
    MASSSTAB = [50, 75, 100, 125, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 5000],
    RAND = { l: 8, r: 8, o: 8, u: 17 }, // mm round the garden: the lengths of its sides, below them the scale and north
    FUSS = 11.5, // … which take so much of it
    VIELE = 14; // from so many things on one number stands for all that are alike
  // [name in the legend, colour]
  const ART = {
    haus: ['Gebäude', '#f4d9a0'],
    ding: ['Ausstattung', '#e9d9b6'],
    platten: ['Platten', '#d9d3c6'],
    weg: ['Kies, Splitt, Mulch', '#ece5d2'],
    holz: ['Holz', '#e5cda4'],
    rasen: ['Rasen', '#dbe9c3'],
    wiese: ['Wiese', '#e9efc9'],
    beet: ['Beet', '#efd3cf'],
    wasser: ['Wasser', '#c3dde8'],
    hecke: ['Hecke', '#a8c58d'],
    mauer: ['Mauer', '#b9b3a8'],
    zaun: ['Zaun', '#8d7b64'],
    erde: ['geformter Boden', 'none'],
  };
  // what is there today, in quiet colours: [fill, line]
  const HEUTE = {
    weg: ['#e9e6df', '#a09c92'],
    platten: ['#e3e0d9', '#a09c92'],
    gruen: ['#edf1e2', '#a9b29a'],
    hecke: ['#d3dcc7', '#8b9a7c'],
    mauer: ['#c4c0b7', '#77736a'],
    wasser: ['#d9e7ee', '#86a5b5'],
    zaun: ['none', '#77736a'],
  };
  const BELAG = b => (/platten|pflaster|klinker|stein|gitter/.test(b) ? 'platten' : /holz|dielen|hirn/.test(b) ? 'holz' : /gras|rasen/.test(b) ? 'rasen' : 'weg'); // prettier-ignore
  function art(typ, o = {}, f = {}) {
    if (/^boden-/.test(typ)) return typ === 'boden-eben' && o.belag && o.belag !== 'gras' ? BELAG(o.belag) : 'erde';
    if (/^(weg|platz)-frei$/.test(typ)) return BELAG(o.belag || 'kies');
    if (typ === 'huegel-frei') return o.decke === 'beet' ? 'beet' : o.decke === 'wiese' ? 'wiese' : 'rasen';
    const L = [
      [/^ufer-(bank|lichter|rad|wurzel|traenke)|^leitung/, 'ding'],
      [/^ufer-(tritte|stufe)|^sitzplatz/, 'platten'],
      [/^(boulebahn)/, 'weg'],
      [/teich|wasserlauf|staustufe|quellstein|badezuber/, 'wasser'],
      [/wiese|ufer-wild/, 'wiese'],
      [/^rasen/, 'rasen'],
      [/^(beet|gemuese|stauden|hochbeet|fruehbeet|ufer-(steingarten|kraeuter)|vs-schilfbeet)/, 'beet'],
      [/hecke/, 'hecke'],
      [/mauer/, 'mauer'],
      [/zaun|matte$|draht$|sichtschutz|tor$/, 'zaun'],
      [/^(platten|trittsteine)/, 'platten'],
      [/^(holzdeck|holzsteg|hirnplatz|hangterrasse|schwellenstufen|ufer-bruecke)/, 'holz'],
    ].find(e => e[0].test(typ));
    return L ? L[1] : f.linie ? 'zaun' : f.flaeche ? 'weg' : f.klein ? 'ding' : 'haus';
  }

  // ---------------- small geometry ----------------
  const hypot = Math.hypot,
    flaeche = P => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2,
    mitte = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  const abstand = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1)));
    return hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  const drin = (p, P) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; // prettier-ignore
    return c;
  };
  // places inside a shape with room around them, the roomiest first: [[x, y, room] …]
  function innen(P) {
    const xs = P.map(p => p[0]),
      ys = P.map(p => p[1]),
      [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      n = 14,
      L = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const p = [x0 + ((i + 0.5) / n) * (x1 - x0), y0 + ((j + 0.5) / n) * (y1 - y0)];
        if (drin(p, P)) L.push([...p, Math.min(...P.map((a, k) => abstand(p, a, P[(k + 1) % P.length])))]);
      }
    // (a path is all edge: of places with the same room the one nearest to its middle)
    const m = L.length ? mitte(L) : mitte(P),
      weit = hypot(x1 - x0, y1 - y0) || 1;
    L.sort((a, b) => b[2] - a[2] - (0.12 * weit * (hypot(b[0] - m[0], b[1] - m[1]) - hypot(a[0] - m[0], a[1] - m[1]))) / weit); // prettier-ignore
    return L.length ? L : [[...mitte(P), 0]];
  }
  // places along a line, from its middle outwards: [[x, y, way it runs there (degrees on the sheet, as text is read)] …]
  function entlang(L) {
    const S = L.slice(1).map((p, i) => hypot(p[0] - L[i][0], p[1] - L[i][1])),
      l = S.reduce((a, b) => a + b, 0),
      out = [];
    for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82, 0.1, 0.9]) {
      let s = t * l,
        i = 0;
      while (i < S.length - 1 && s > S[i]) s -= S[i++];
      const [a, b] = [L[i], L[i + 1]],
        u = S[i] ? s / S[i] : 0;
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, lesbar((-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI)]); // prettier-ignore
    }
    return out;
  }
  const lesbar = w => (w > 90.1 ? w - 180 : w < -89.9 ? w + 180 : w);
  // the garden's sides: corners that hardly turn are one side
  function seiten(P) {
    const L = P.filter((p, i) => {
      const a = P[(i + P.length - 1) % P.length],
        b = P[(i + 1) % P.length],
        w = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
      return hypot(p[0] - a[0], p[1] - a[1]) > 1e-6 && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) > 0.07;
    });
    return L.length > 2 ? L : P;
  }
  function ausdehnung(S) {
    const A = [...S.grenze, ...S.dinge.flatMap(d => [...d.foot, ...(d.haus ? d.roof || [] : [])])],
      xs = A.map(p => p[0]),
      ys = A.map(p => p[1]);
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  }
  function massstab(S, b, h) {
    const [x0, x1, y0, y1] = ausdehnung(S);
    return (
      MASSSTAB.find(
        M => ((x1 - x0) * 1000) / M <= b - RAND.l - RAND.r && ((y1 - y0) * 1000) / M <= h - RAND.o - RAND.u
      ) || MASSSTAB[MASSSTAB.length - 1]
    );
  }
  // A4 upright or lying, whichever shows the garden larger (what is left of the page below its heading)
  const HOCH = { quer: false, b: 186, h: 236 },
    QUER = { quer: true, b: 273, h: 152 };
  const papier = S => (massstab(S, QUER.b, QUER.h) < massstab(S, HOCH.b, HOCH.h) ? QUER : HOCH);

  // ---------------- one number for what is alike ----------------
  const REIHE = ['haus', 'ding', 'platten', 'weg', 'holz', 'rasen', 'wiese', 'beet', 'wasser', 'hecke', 'mauer', 'zaun', 'erde']; // prettier-ignore
  function gruppiere(D) {
    if (D.length <= VIELE) return { viele: false, gruppen: D.map(d => ({ nr: d.n, dinge: [d] })) };
    const M = new Map();
    for (const d of D) {
      const k = d.haus ? 'h' + d.id : [d.name, d.art, d.flaeche ? '' : d.masse, d.linie ? d.hoch : ''].join('|');
      M.has(k) ? M.get(k).push(d) : M.set(k, [d]);
    }
    const groesse = L => L.reduce((s, d) => s + d.grund, 0),
      rang = L => (L[0].haus ? -1 : REIHE.indexOf(L[0].art));
    return {
      viele: true,
      gruppen: [...M.values()].sort((a, b) => rang(a) - rang(b) || groesse(b) - groesse(a)).map((L, i) => ({ nr: i + 1, dinge: L })), // prettier-ignore
    };
  }

  // ---------------- the drawing ----------------
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    de = (v, n = 1) => v.toFixed(n).replace('.', ','),
    f1 = v => (Math.round(v * 10) / 10).toString();
  const buchstabe = i => (i < 26 ? '' : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26)); // prettier-ignore
  function zeichne(S, { b, h }) {
    const M = massstab(S, b, h),
      k = (1000 / M) * E,
      [x0, x1, y0, y1] = ausdehnung(S),
      W = (x1 - x0) * k + (RAND.l + RAND.r) * E,
      H = (y1 - y0) * k + (RAND.o + RAND.u) * E,
      X = p => [(p[0] - x0) * k + RAND.l * E, (y1 - p[1]) * k + RAND.o * E],
      pts = L => L.map(p => X(p).map(f1).join(',')).join(' '),
      T = (x, y, t, cls, dreh = 0) =>
        `<text class="${cls}" x="${f1(x)}" y="${f1(y)}"${dreh ? ` transform="rotate(${f1(dreh)} ${f1(x)} ${f1(y)})"` : ''}>${esc(t)}</text>`,
      { viele, gruppen } = gruppiere(S.dinge),
      NR = new Map(gruppen.flatMap(g => g.dinge.map(d => [d, g.nr])));
    // what has its place on the sheet already: [x0, y0, x1, y1]
    const VOLL = [],
      frei = r => r[0] > 0 && r[1] > 0 && r[2] < W && r[3] < H - FUSS * E && !VOLL.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]), // prettier-ignore
      kasten = (x, y, t, gr) => [
        x - t.length * gr * 0.31 - 1,
        y - gr * 0.62,
        x + t.length * gr * 0.31 + 1,
        y + gr * 0.62,
      ],
      // … of a text that runs askew
      schraeg = (x, y, t, gr, w) => {
        const [a, b] = [t.length * gr * 0.31 + 1, gr * 0.62],
          c = Math.abs(Math.cos((w * Math.PI) / 180)),
          s = Math.abs(Math.sin((w * Math.PI) / 180));
        return [x - a * c - b * s, y - a * s - b * c, x + a * c + b * s, y + a * s + b * c];
      };
    let boden = `<polygon class="bd" points="${pts(S.grenze)}"/>`,
      g = '',
      oben = '';

    // what is there today: ways, terraces, beds, water below all that is planned; hedges, walls and fences stand on where a bed is laid out round them
    const HE = S.heute || [],
      steht = e => /^(hecke|mauer|zaun)$/.test(e.art),
      alt = L =>
        L.map(e =>
          e.foot
            ? `<polygon class="he h-${e.art}" points="${pts(e.foot)}"/>`
            : `<polyline class="he h-${e.art}" points="${pts(e.linie)}"/>`
        ).join('');
    g += alt(HE.filter(e => !steht(e)));

    // the buildings of today: the name once, at the largest part
    const gross = new Map();
    for (const e of S.haeuser)
      if (!gross.has(e.name) || Math.abs(flaeche(e.foot)) > Math.abs(flaeche(gross.get(e.name).foot))) gross.set(e.name, e); // prettier-ignore
    for (const e of S.haeuser) g += `<polygon class="alt${e.um ? ' um' : ''}" points="${pts(e.foot)}"/>`;
    for (const q of S.baeume || []) {
      const [x, y] = X(q);
      if (x < 0 || y < 0 || x > W || y > H - FUSS * E) continue;
      g += `<circle class="kr0" cx="${f1(x)}" cy="${f1(y)}" r="${f1(q[2] * k)}"/><path class="st0" d="M${f1(x - 3)},${f1(y)}h6M${f1(x)},${f1(y - 3)}v6"/>`;
    }

    // what is planned: areas below, the larger ones first; ground that is shaped only by its outline
    const lage = d => (d.art === 'erde' ? 1 : d.flaeche && !d.linie ? 0 : d.linie ? 2 : d.haus ? 4 : 3),
      D = [...S.dinge].sort((a, z) => lage(a) - lage(z) || z.grund - a.grund),
      oberst = D.filter(d => lage(d) > 1)[0];
    for (const d of D) {
      if (d === oberst) g += alt(HE.filter(steht));
      if (d.haus && d.roof) g += `<polygon class="rf" points="${pts(d.roof)}"/>`;
      g += `<polygon class="neu a-${d.art}${d.flaeche ? ' fl' : d.haus ? '' : ' kl'}" points="${pts(d.foot)}"/>`;
      for (const e of d.oeff || []) {
        const p = X(e.p),
          q = X(e.q);
        g += `<line class="${e.tuer ? 'tuer' : 'fenster'}" data-gboff="${d.id}" x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}"/>`;
      }
    }

    if (!oberst) g += alt(HE.filter(steht));

    // planned trees and shrubs, grown up: a letter for each kind
    const SORTE = new Map();
    for (const p of S.pflanzen || []) SORTE.set(p.name, [...(SORTE.get(p.name) || []), p]);
    const sorten = [...SORTE].sort((a, z) => z[1][0].r - a[1][0].r || a[0].localeCompare(z[0], 'de'));
    for (const [, L] of sorten)
      for (const p of L) {
        const [x, y] = X([p.x, p.y]);
        if (p.r > 0.6) g += `<circle class="kr" cx="${f1(x)}" cy="${f1(y)}" r="${f1(p.r * k)}"/>`;
        g += `<circle class="st" cx="${f1(x)}" cy="${f1(y)}" r="2.2"/>`;
        VOLL.push([x - 3, y - 3, x + 3, y + 3]);
      }

    // the garden's sides, and where one comes in
    const G = seiten(S.grenze),
      um = flaeche(S.grenze) > 0 ? 1 : -1;
    G.forEach((a, i) => {
      const z = G[(i + 1) % G.length],
        l = hypot(z[0] - a[0], z[1] - a[1]),
        t = de(l, l < 100 ? 1 : 0);
      if (l * k < 34) return;
      const n = [((z[1] - a[1]) / l) * um, (-(z[0] - a[0]) / l) * um],
        m = X([(a[0] + z[0]) / 2, (a[1] + z[1]) / 2]);
      const w = lesbar((-Math.atan2(z[1] - a[1], z[0] - a[0]) * 180) / Math.PI);
      // (rotated about its own middle: a little further out where the letters stand on the side of the garden)
      const x = m[0] + n[0] * 9,
        y = m[1] - n[1] * 9,
        c = Math.cos((w * Math.PI) / 180),
        s = Math.sin((w * Math.PI) / 180);
      oben += T(x - s * 3.4, y + c * 3.4, t, 'kant', w);
      VOLL.push(schraeg(x, y, t, 10, w));
    });
    if (S.tor) {
      const p = X(S.tor.p),
        q = X(S.tor.q),
        l = hypot(p[0] - q[0], p[1] - q[1]) || 1,
        [dx, dy] = [(p[0] - q[0]) / l, (p[1] - q[1]) / l],
        m = [p[0] - dx * 5, p[1] - dy * 5];
      oben += `<path class="tor" d="M${f1(p[0] + dx * 3)},${f1(p[1] + dy * 3)}L${f1(m[0] - dx * 7 - dy * 6)},${f1(m[1] - dy * 7 + dx * 6)}L${f1(m[0] - dx * 7 + dy * 6)},${f1(m[1] - dy * 7 - dx * 6)}Z"/>`; // prettier-ignore
      VOLL.push([m[0] - 9, m[1] - 9, m[0] + 9, m[1] + 9]);
      const t = 'Eingang',
        ort = [22, 30, 38].flatMap(r => [0, 40, -40, 80, -80].map(w => [r, (w * Math.PI) / 180])).map(([r, w]) => [p[0] - (dx * Math.cos(w) - dy * Math.sin(w)) * r * (1 + 0.6 * Math.abs(dx)), p[1] - (dx * Math.sin(w) + dy * Math.cos(w)) * r]).find(q => frei(kasten(q[0], q[1], t, 10))); // prettier-ignore
      if (ort) {
        oben += T(ort[0], ort[1] + 3.4, t, 'kant');
        VOLL.push(kasten(ort[0], ort[1], t, 10));
      }
    }

    // the shortest way to the border: for everything as long as there is little, else for houses
    for (const d of D) {
      if (!d.rand || d.rand.d >= 40 || d.flaeche || (viele && !d.haus)) continue;
      const p = X(d.rand.p),
        q = X(d.rand.q),
        m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 5],
        t = de(d.rand.d) + ' m';
      g += `<line class="mass" x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}"/>`;
      oben += T(m[0], m[1], t, 'masst');
      VOLL.push(kasten(m[0], m[1] - 3, t, 10));
    }
    // sizes along two sides
    for (const d of D)
      if (!d.frei && (d.haus || !viele))
        for (const s of d.seiten || []) {
          const [x, y] = X(s.m),
            weit = 7 + Math.abs(s.n[0]) * s.t.length * 2.8 + Math.abs(s.n[1]) * 2.5, // (beside an upright side the whole word stands outside)
            u = [x + s.n[0] * weit, y - s.n[1] * weit + 3.5];
          if (viele && !frei(kasten(u[0], u[1] - 3, s.t, 10))) continue;
          oben += T(u[0], u[1], s.t, 'masst');
          VOLL.push(kasten(u[0], u[1] - 3, s.t, 10));
        }
    // names of today's houses, where they fit
    for (const e of gross.values()) {
      const [x, y] = X(innen(e.foot)[0]),
        r = kasten(x, y, e.name, 10);
      if (y > H - FUSS * E || y < 0 || x < 0 || x > W) continue;
      oben += T(x, y + 3.5, e.name, 'altt') + (e.um ? T(x, y + 14, 'Umbau', 'umt') : '');
      VOLL.push(r);
    }

    // the numbers: inside what they name, beside it with a line where it is too small
    for (const d of [...D].reverse()) {
      const t = String(NR.get(d)),
        P = innen(d.foot).map(p => [...X(p), p[2] * k]),
        passt = p => p[2] >= 5.5 && frei(kasten(p[0], p[1], t, 13)),
        p = P.find(passt);
      if (p) {
        oben += T(p[0], p[1] + 4.6, t, 'nr');
        VOLL.push(kasten(p[0], p[1], t, 13));
        continue;
      }
      const m = P[0];
      let ort = null;
      for (let r = 13; r <= 40 && !ort; r += 6)
        for (let i = 0; i < 12 && !ort; i++) {
          const w = (((i % 2 ? -1 : 1) * Math.ceil(i / 2) * 30 - 60) * Math.PI) / 180,
            q = [m[0] + Math.cos(w) * r, m[1] + Math.sin(w) * r];
          if (frei(kasten(q[0], q[1], t, 13))) ort = q;
        }
      if (ort)
        oben += `<line class="zu" x1="${f1(m[0])}" y1="${f1(m[1])}" x2="${f1(m[0] + (ort[0] - m[0]) * 0.62)}" y2="${f1(m[1] + (ort[1] - m[1]) * 0.62)}"/>`; // prettier-ignore
      else ort = m;
      oben += T(ort[0], ort[1] + 4.6, t, 'nr');
      VOLL.push(kasten(ort[0], ort[1], t, 13));
    }
    sorten.forEach(([, L], i) => {
      for (const p of L) {
        const [x, y] = X([p.x, p.y]),
          t = buchstabe(i),
          o = [1, 1.5, 2].flatMap(r => [[8, 0], [-8, 0], [0, -9.5], [0, 9.5], [8, -8], [-8, -8], [8, 8], [-8, 8]].map(q => [q[0] * r, q[1] * r])).find(q => frei(kasten(x + q[0], y + q[1], t, 10))) || [8, 0]; // prettier-ignore
        oben += T(x + o[0], y + o[1] + 3.5, t, 'pf');
        VOLL.push(kasten(x + o[0], y + o[1], t, 10));
      }
    });

    // the names of what is there today: each once, at its largest piece, where nothing planned lies over it
    const GROSS = new Map();
    for (const e of HE) {
      const a = e.foot ? Math.abs(flaeche(e.foot)) : 0;
      if (!GROSS.has(e.name) || a > GROSS.get(e.name).a) GROSS.set(e.name, { a, e });
    }
    for (const { e } of GROSS.values()) {
      const offen = p => !D.some(d => (steht(e) ? lage(d) > 1 : d.art !== 'erde') && drin(p, d.foot)) && !S.haeuser.some(h => drin(p, h.foot)), // prettier-ignore
        ort = (e.linie ? entlang(e.linie) : innen(e.foot).map(p => [p[0], p[1], 0]))
          .filter(offen)
          .map(p => [...X(p), p[2]])
          .find(p => frei(schraeg(p[0], p[1], e.name, 9.5, p[2])));
      if (!ort) continue;
      const w = (ort[2] * Math.PI) / 180;
      oben += T(ort[0] - Math.sin(w) * 3.2, ort[1] + Math.cos(w) * 3.2, e.name, 'altt', ort[2]);
      VOLL.push(schraeg(ort[0], ort[1], e.name, 9.5, ort[2]));
    }

    // below: a scale to measure with, north
    const m = [1, 2, 5, 10, 20, 50, 100].find(v => v * k >= 80) || 100,
      sy = H - 5.5 * E,
      sx = RAND.l * E;
    const fuss =
      `<rect class="fuss" x="0" y="${f1(H - FUSS * E)}" width="${f1(W)}" height="${f1(FUSS * E)}"/>` +
      `<path class="sb" d="M${f1(sx)},${f1(sy - 5)}V${f1(sy)}H${f1(sx + m * k)}V${f1(sy - 5)}M${f1(sx + (m * k) / 2)},${f1(sy - 3)}V${f1(sy)}"/>` +
      T(sx, sy - 8, '0', 'kant') +
      T(sx + m * k, sy - 8, m + ' m', 'kant') +
      `<text class="mst" x="${f1(sx + m * k + 14)}" y="${f1(sy)}">Maßstab 1 : ${M}</text>` +
      `<g transform="translate(${f1(W - 9 * E)},${f1(H - 6.2 * E)})${S.nord ? ` rotate(${f1(S.nord)})` : ''}"><path d="M0,-17 L6,7 L0,3 L-6,7 Z" fill="#222"/></g>` +
      T(W - 9 * E + 15, H - 5 * E, 'N', 'kant');
    return {
      svg: `<svg viewBox="0 0 ${f1(W)} ${f1(H)}" width="${f1(W / E)}mm" height="${f1(H / E)}mm">${boden}${g}${oben}${fuss}</svg>`,
      M,
      b: W / E,
      h: H / E,
      viele,
      gruppen,
      pflanzen: sorten.map(([name, L], i) => ({ k: buchstabe(i), name, n: L.length })),
      arten: REIHE.filter(a => S.dinge.some(d => d.art === a)),
      heute: (S.baeume || []).length > 0,
      bestand: S.haeuser.length + (S.heute || []).length > 0,
    };
  }

  // ---------------- what stands beside it ----------------
  const CSS =
    '.bd{fill:#f4f7ec;stroke:#222;stroke-width:2.2}.alt{fill:#d9d6cf;stroke:#777;stroke-width:1}.altt{font-size:10px;fill:#444;text-anchor:middle}.alt.um{fill:#ead9bd;stroke:#a8591b;stroke-width:1.6}.umt{font-size:9.5px;font-weight:700;fill:#a8591b;text-anchor:middle}\n' +
    '.neu{fill:#f4d9a0;stroke:#222;stroke-width:1.6}.neu.kl{stroke-width:.9}.neu.fl{stroke:#6b6a5c;stroke-width:.8}' +
    Object.entries(ART)
      .map(([a, [, f]]) => `.neu.a-${a}{fill:${f}}`)
      .join('') +
    '.he{stroke-width:.8}' +
    Object.entries(HEUTE)
      .map(([a, [f, l]]) => `.h-${a}{fill:${f};stroke:${l}}`)
      .join('') +
    '.h-zaun{stroke-width:1.4;stroke-dasharray:7 2 1.5 2}.tor{fill:#b3261e}' +
    '.neu.a-erde{stroke:#a8591b;stroke-width:1.1;stroke-dasharray:6 3}.neu.a-zaun{stroke:#5d4e3c}\n' +
    '.rf{fill:none;stroke:#666;stroke-width:.8;stroke-dasharray:4 3}.tuer{stroke:#fff;stroke-width:3.2}.fenster{stroke:#fff;stroke-width:1.8;stroke-dasharray:5 2.5}.mass{stroke:#b3261e;stroke-width:.9;stroke-dasharray:2 2}.zu{stroke:#222;stroke-width:.7}\n' +
    '.masst{font-size:10px;fill:#b3261e;text-anchor:middle}.nr{font-size:13px;font-weight:700;fill:#111;text-anchor:middle}.pf{font-size:10.5px;font-weight:700;fill:#23511c;text-anchor:middle}.kant{font-size:10px;fill:#333;text-anchor:middle}.mst{font-size:11.5px;font-weight:600;fill:#222}\n' +
    '.nr,.masst,.pf,.altt,.kant{paint-order:stroke;stroke:#fff;stroke-width:2.6;stroke-linejoin:round;stroke-opacity:.85}\n' +
    '.kr{fill:#9cc48a;fill-opacity:.25;stroke:#5a8f47;stroke-width:.9;stroke-dasharray:3 2}.st{fill:#3f7a2f}.kr0{fill:#aebba0;fill-opacity:.18;stroke:#8b9a7c;stroke-width:.8}.st0{fill:none;stroke:#6d7a60;stroke-width:.9}.sb{fill:none;stroke:#222;stroke-width:1.6}.fuss{fill:#fff}\n' +
    '.lgt{white-space:nowrap}.lg.alt{background:#d9d6cf}.lg{display:inline-block;width:3.2mm;height:3.2mm;margin:0 1mm 0 2.5mm;border:.25mm solid #6b6a5c;vertical-align:-.4mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}.lg.a-erde{border:.35mm dashed #a8591b}.lg.kr{border:.3mm dashed #5a8f47;border-radius:50%;background:#e6f0e1}.lg.kr0{border:.25mm solid #8b9a7c;border-radius:50%;background:#eff1ec}\n' +
    Object.entries(ART)
      .map(([a, [, f]]) => `.lg.a-${a}{background:${f}}`)
      .join('');
  function legende(R) {
    const q = (cls, t) => `<span class="lgt"><i class="lg ${cls}"></i>${t}</span>`;
    return [
      ...(R.bestand ? [q('alt', 'heute schon da')] : []),
      ...R.arten.map(a => q('a-' + a, ART[a][0])),
      ...(R.heute ? [q('kr0', 'Baum oder Strauch von heute')] : []),
      ...(R.pflanzen.length ? [q('kr', 'geplanter Baum, ausgewachsen')] : []),
    ].join(' ');
  }
  // the kinds of the planted trees and shrubs under their letters
  const pflanzen = R =>
    R.pflanzen.length ? `<p class="gb-pf">${R.pflanzen.map(p => `<b>${p.k}</b> ${p.n > 1 ? p.n + ' × ' : ''}${esc(p.name)}`).join(' · ')}</p>` : ''; // prettier-ignore
  // o: { eigen: also what it costs with timber of one's own, mehr: rows of what else is there, std: d => hours of work, baeume: { k: 'A–K', n, eur } the planted trees and shrubs }
  const summe = (L, f) => L.reduce((s, d) => s + (d[f] || 0), 0);
  function tabelle(G, o = {}) {
    const eins = g => g.dinge[0],
      alle = G.flatMap(g => g.dinge),
      viele = G.some(g => g.dinge.length > 1),
      geld = (a, e) => GBLISTE.geld(a) + (o.eigen ? ' / ' + GBLISTE.geld(e) : ''),
      std = L => (L.length ? '≈ ' + Math.round(L.reduce((s, d) => s + o.std(d), 0)) + ' Std.' : ''),
      m3 = L => (summe(L, 'm3') >= 0.005 ? de(summe(L, 'm3'), 2) + ' m³' : ''),
      m2 = v => de(v, v < 100 ? 1 : 0),
      // [heading, what stands there, right (z) or without a break (n), the sum below]
      SP = [
        ['Nr.', g => String(g.nr), 'n'],
        ['Bau', g => esc(eins(g).name), '', () => 'Zusammen'],
        ['Stück', g => (viele ? String(g.dinge.length) : ''), 'z', () => String(alle.length + (o.baeume ? o.baeume.n : 0))], // prettier-ignore
        ['Maße', g => {
          const d = eins(g),
            L = g.dinge.map(q => q.grund);
          if (L.length < 2 || !d.flaeche) return d.masse;
          if (d.lang) return `${de(summe(g.dinge, 'lang'))} m lang`;
          const [a, b] = [Math.min(...L), Math.max(...L)].map(v => de(v, v < 10 ? 1 : 0));
          return a === b ? `je ${a} m²` : `${a} bis ${b} m²`;
        }, 'n'],
        ['Grundfläche', g => (eins(g).linie || !(eins(g).grund > 0) ? '' : m2(summe(g.dinge, 'grund')) + ' m²'), 'z'],
        ['Rand', g => (eins(g).flaeche && !eins(g).linie && eins(g).umfang ? m2(summe(g.dinge, 'umfang')) + ' m' : ''), 'z'], // prettier-ignore
        [`Höhe${alle.some(d => d.haus) ? ' (First)' : ''}`, g => (eins(g).hoch ? de(eins(g).hoch, 2) + ' m' : ''), 'z'],
        ['zur Grenze', g => {
          const L = g.dinge.filter(d => d.rand).map(d => d.rand.d);
          return L.length ? de(Math.min(...L)) + ' m' : '';
        }, 'z'],
        ['Front', g => eins(g).front || ''],
        ['Holz', g => m3(g.dinge), 'z', () => m3(alle)],
        ...(o.std ? [['Arbeit', g => std(g.dinge), 'z', () => std(alle)]] : []),
        [o.eigen ? 'Kosten grob (gekauft / eigenes Holz)' : 'Kosten grob', g => geld(summe(g.dinge, 'alles'), summe(g.dinge, 'eigen')), 'z', () => { const b = o.baeume ? o.baeume.eur : 0; return geld(summe(alle, 'alles') + b, summe(alle, 'eigen') + b); }],
      ].filter(([n, f]) => (G.length ? G.some(f) : /^(Nr|Bau|Maße|Kosten)/.test(n))), // prettier-ignore
      zelle = (t, k) => `<td${k ? ` class="${k}"` : ''}>${t}</td>`,
      baum = o.baeume && { 'Nr.': o.baeume.k, Bau: 'Bäume und Sträucher', Stück: o.baeume.n, 'Kosten grob': GBLISTE.geld(o.baeume.eur) }; // prettier-ignore
    return (
      `<table class="gb-tab${SP.length > 10 ? ' eng' : ''}"><thead><tr>${SP.map(([n, , k]) => `<th${k === 'z' ? ' class="z"' : ''}>${n}</th>`).join('')}</tr></thead><tbody>` +
      G.map(g => `<tr>${SP.map(([, f, k]) => zelle(f(g) || '–', k)).join('')}</tr>`).join('') +
      (baum ? `<tr class="gb-pfl">${SP.map(([n, , k]) => zelle(baum[n] || '–', k)).join('')}</tr>` : '') +
      (o.mehr ? o.mehr(SP.map(q => q[0])) : '') +
      (G.length > 1 || baum
        ? `<tr class="gb-su">${SP.map(([, , k, f]) => zelle(f ? f() : '', k)).join('')}</tr>`
        : '') +
      '</tbody></table>'
    );
  }
  return { zeichne, gruppen: gruppiere, art, papier, massstab, innen, seiten, tabelle, legende, pflanzen, CSS, ART, VIELE }; // prettier-ignore
})();
