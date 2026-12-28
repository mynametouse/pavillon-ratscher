// ===================== planer: contour lines, a cut through the ground, and what is said about an earthwork (FORMENLINIEN, pure) =====================
//   FORMENLINIEN.stufe(relief) → metres between two contour lines        .hoehenlinien(h, [x0, x1, y0, y1], { schritt, stufe }) → [{ z, haupt, zu, P: [[x, y] …] }]
//        .ohneDach(lines, [outline …]) → the same, interrupted where a building stands
//   FORMENLINIEN.schnitt(K, i) → { a, b, lang, q: [{ s, vor, nach }] }    down the hill through the middle of work i of a chain (formen_rein.js), a: its lower end
//        of a way with steps: along it from its lower end, nach: what one treads on; stufen: [{ s0, s1, oben, unten }] its stones, upwards; linie: [[x, y] …] where the cut runs
//   FORMENLINIEN.bild(S, { b }) → svg          the land before and after, true to scale (a long way: its heights twice or three times, and said so), taken away and put on in two colours
//   FORMENLINIEN.stufenmass(K, i) → { n, hoch: [from, to], tief: [from, to] (m), steigt (m) }      the steps of work i
//   FORMENLINIEN.hinweise(K, i, { grenze, baeume: [{ x, y, r }], haeuser: [outline …], land: 'HE' }) → [{ id, text, von?, link? }]
//   FORMENLINIEN.dach(wasser) → m² of roof whose downpour (REGEN l/m²) a hollow of so many m³ takes      .QUELLE.regen → { von, link }
import { GBFORM } from '../../gbau/gb_form.js';
import { RECHT } from '../klima/recht.js';
import { T } from '../grund_text.js';
import { FORMENWEG } from './formen_weg.js';
export const FORMENLINIEN = (() => {
  const { abs, min, max, round, ceil, floor, hypot } = Math,
    HAUPT = { 0.1: 0.5, 0.25: 1, 0.5: 1, 1: 5, 2: 10, 5: 20, 10: 50 };
  const stufe = hoch => [0.1, 0.25, 0.5, 1, 2, 5].find(s => hoch / s <= 13) || 10;

  // points that do not bend the line by more than e are left out
  function schlank(P, e = 0.02) {
    if (P.length < 3) return P;
    const [a, b] = [P[0], P[P.length - 1]],
      l = hypot(b[0] - a[0], b[1] - a[1]);
    let weit = 0,
      k = 0;
    for (let i = 1; i < P.length - 1; i++) {
      const d =
        l < 1e-9
          ? hypot(P[i][0] - a[0], P[i][1] - a[1])
          : abs((b[0] - a[0]) * (P[i][1] - a[1]) - (b[1] - a[1]) * (P[i][0] - a[0])) / l;
      if (d > weit) [weit, k] = [d, i];
    }
    return weit <= e ? [a, b] : [...schlank(P.slice(0, k + 1), e).slice(0, -1), ...schlank(P.slice(k), e)];
  }
  // marching squares: where the line crosses the sides of the cells, joined into runs
  function hoehenlinien(h, [x0, x1, y0, y1], o = {}) {
    const nx = max(1, round((x1 - x0) / (o.schritt || 1))),
      ny = max(1, round((y1 - y0) / (o.schritt || 1))),
      X = i => x0 + ((x1 - x0) * i) / nx,
      Y = j => y0 + ((y1 - y0) * j) / ny,
      H = new Float64Array((nx + 1) * (ny + 1));
    let lo = 1e9,
      hi = -1e9;
    for (let j = 0, k = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++, k++) {
        H[k] = h(X(i), Y(j));
        lo = min(lo, H[k]);
        hi = max(hi, H[k]);
      }
    const st = o.stufe || stufe(hi - lo),
      gross = HAUPT[st] || st * 5,
      aus = [],
      m = nx + 1;
    for (let n = floor(lo / st) + 1; n * st < hi - 1e-9; n++) {
      const z = round(n * st * 1000) / 1000 || 0,
        N = new Map(), // the side of a cell → the sides its line goes on to
        an = (a, b) => {
          for (const [p, q] of [[a, b], [b, a]]) N.has(p) ? N.get(p).push(q) : N.set(p, [q]); // prettier-ignore
        };
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const k = j * m + i,
            [c, d, a, b] = [H[k] >= z, H[k + 1] >= z, H[k + m] >= z, H[k + m + 1] >= z],
            // its sides: below, right, above, left – named by the point they begin at and their direction
            S = [];
          if (c !== d) S.push(k * 2);
          if (d !== b) S.push((k + 1) * 2 + 1);
          if (a !== b) S.push((k + m) * 2);
          if (c !== a) S.push(k * 2 + 1);
          if (S.length === 2) an(S[0], S[1]);
          else if (S.length === 4) {
            const mitte = (H[k] + H[k + 1] + H[k + m] + H[k + m + 1]) / 4 >= z;
            if (mitte === c) (an(S[0], S[1]), an(S[2], S[3]));
            else (an(S[0], S[3]), an(S[1], S[2]));
          }
        }
      const ort = s => {
        const k = s >> 1,
          l = k + (s & 1 ? m : 1),
          t = (z - H[k]) / (H[l] - H[k]),
          p = q => [X(q % m), Y((q - (q % m)) / m)],
          [u, v] = [p(k), p(l)];
        return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      };
      const lauf = von => {
        const L = [von];
        for (let s = von; ;) {
          const w = N.get(s).pop();
          if (w === undefined) break;
          const z2 = N.get(w);
          z2.splice(z2.indexOf(s), 1);
          L.push((s = w));
        }
        return L;
      };
      for (const enden of [true, false])
        for (const [s, w] of N) {
          if (!w.length || (enden && w.length !== 1)) continue;
          const L = lauf(s),
            zu = L.length > 2 && L[0] === L[L.length - 1];
          aus.push({ z, haupt: abs(z / gross - round(z / gross)) < 1e-6, zu, P: schlank(L.map(ort)) });
        }
    }
    return aus;
  }

  // … and not across a roof: of the lines Q what lies more than `rand` beside the buildings F = [outline …] (von: the line a piece is of)
  function ohneDach(Q, F, rand = 0.5) {
    const unter = p => F.some(f => GBFORM.abstand(f, ...p) > -rand), // (inside it is positive)
      aus = [];
    for (const q of Q) {
      let Z = [], // the piece that is being drawn
        ab = unter(q.P[0]); // something was left out
      const ende = () => {
        if (Z.length > 1) aus.push({ ...q, zu: false, P: Z, von: q });
        Z = [];
        ab = true;
      };
      if (!ab) Z.push(q.P[0]);
      for (let i = 1; i < q.P.length; i++) {
        const [a, b] = [q.P[i - 1], q.P[i]],
          n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.25)),
          bei = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        let da = unter(a);
        for (let k = 1; k <= n; k++) {
          const jetzt = unter(bei(k / n));
          if (jetzt !== da) {
            let [u, v] = [(k - 1) / n, k / n];
            for (let j = 0; j < 8; j++) {
              const m = (u + v) / 2;
              if (unter(bei(m)) === da) u = m;
              else v = m;
            }
            Z.push(bei(da ? v : u));
            if (jetzt) ende();
          }
          da = jetzt;
        }
        if (!da) Z.push(b);
      }
      if (ab) ende();
      else aus.push(q);
    }
    return aus;
  }

  // ---------------- a cut through the ground ----------------
  // along a way: from its lower end to its upper one, over the stones of its steps
  function laengs(K, W) {
    const L = W.L,
      ort = FORMENWEG.ort(L),
      N = [0]; // metres along the line to each of its points
    for (let j = 1; j < L.length; j++) N.push(N[j - 1] + hypot(L[j][0] - L[j - 1][0], L[j][1] - L[j - 1][1]));
    const ende = N[N.length - 1],
      auf = K.hoehe(...L[L.length - 1]) >= K.hoehe(...L[0]),
      // (a stair that stands free counts its steps by itself: where on the line they are)
      bei = (x, y) => {
        let [d, s] = [1e9, 0];
        for (let j = 1; j < L.length; j++) {
          const [a, b] = [L[j - 1], L[j]],
            l = N[j] - N[j - 1] || 1e-9,
            t = max(0, min(l, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)),
            e = hypot(x - a[0] - ((b[0] - a[0]) * t) / l, y - a[1] - ((b[1] - a[1]) * t) / l);
          if (e < d) [d, s] = [e, N[j - 1] + t];
        }
        return s;
      },
      roh = W.stufen.map(q => {
        const [v, h] = q.frei ? [bei(q.x, q.y), bei(q.x - q.u[0] * q.tief, q.y - q.u[1] * q.tief)] : [q.s, q.s - q.dir * q.tief]; // prettier-ignore
        return [min(v, h), max(v, h), q.oben, q.unten];
      }),
      // (a stair cut into the place above begins beyond the end of the line)
      [s0, s1] = [min(0, ...roh.map(q => q[0])), max(ende, ...roh.map(q => q[1]))],
      lang = s1 - s0,
      stufen = roh
        .map(([v, h, oben, unten]) => ({ s0: auf ? v - s0 : s1 - h, s1: auf ? h - s0 : s1 - v, oben, unten }))
        .filter(q => q.s1 - q.s0 > 0.02)
        .sort((p, q) => p.s0 - q.s0),
      an = s => {
        const { x, y } = ort(auf ? s0 + s : s1 - s),
          drauf = stufen.filter(q => s > q.s0 && s < q.s1).map(q => q.oben);
        return { s, vor: K.grund(x, y), nach: drauf.length ? max(...drauf) : K.hoehe(x, y) };
      },
      n = min(600, max(40, ceil(lang / 0.05))),
      S = Array.from({ length: n + 1 }, (_, j) => (lang * j) / n);
    for (const q of stufen) for (const s of [q.s0, q.s1]) S.push(s - 1e-3, s + 1e-3);
    return {
      a: [(p => [p.x, p.y])(ort(auf ? s0 : s1))][0],
      b: [(p => [p.x, p.y])(ort(auf ? s1 : s0))][0],
      lang,
      q: S.filter(s => s >= 0 && s <= lang).sort((p, q) => p - q).map(an), // prettier-ignore
      stufen,
      linie: schlank(auf ? L : [...L].reverse(), 0.05).map(p => [p[0], p[1]]),
    };
  }
  function schnitt(K, i) {
    if (K.werke[i].art === 'stufen' && K.werke[i].L.length > 1) return laengs(K, K.werke[i]);
    const W = K.werke[i],
      B = W.kasten,
      M = W.P ? GBFORM.mitte(W.P) : [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2],
      [w, h] = [(B[1] - B[0]) / 2, (B[3] - B[2]) / 2];
    // the way the land falls there; on level land along the longer side
    let gx = 0,
      gy = 0;
    for (const t of [-0.6, -0.2, 0.2, 0.6]) {
      gx += K.grund(M[0] + w, M[1] + h * t) - K.grund(M[0] - w, M[1] + h * t);
      gy += K.grund(M[0] + w * t, M[1] + h) - K.grund(M[0] + w * t, M[1] - h);
    }
    gx /= 8 * w;
    gy /= 8 * h;
    const l = hypot(gx, gy),
      d = l > 0.01 ? [gx / l, gy / l] : w > h ? [1, 0] : [0, 1],
      weit = min(w / max(1e-6, abs(d[0])), h / max(1e-6, abs(d[1]))) + 0.8,
      lang = 2 * weit,
      ort = s => [M[0] + d[0] * (s - weit), M[1] + d[1] * (s - weit)],
      an = s => ((p => ({ s, vor: K.grund(p[0], p[1]), nach: K.hoehe(p[0], p[1]) }))(ort(s))), // prettier-ignore
      n = min(400, max(40, ceil(lang / 0.1))),
      q = [an(0)];
    for (let j = 1; j <= n; j++) {
      let a = q[q.length - 1];
      const b = an((lang * j) / n);
      // a wall: both sides of the step a centimetre apart
      if (abs(b.nach - a.nach) > max(0.1, (b.s - a.s) * 0.9)) {
        let c = b;
        while (c.s - a.s > 0.01) {
          const e = an((a.s + c.s) / 2);
          if (abs(e.nach - a.nach) < abs(c.nach - e.nach)) a = e;
          else c = e;
        }
        q.push(a, c);
      }
      q.push(b);
    }
    return { a: ort(0), b: ort(lang), lang, q };
  }
  const zahl = (v, n = 2) => (v < 0 ? '−' : '+') + abs(v).toFixed(n).replace('.', ',');
  function bild(S, o = {}) {
    const b = o.b || 260,
      R = 6,
      A = S.q.flatMap(q => [q.vor, q.nach]),
      [lo, hi] = [min(...A), max(...A)],
      f = min((b - 2 * R) / S.lang, 96 / max(0.6, hi - lo)),
      // (steps of a long way would be a pixel high)
      fach = S.stufen ? [1, 2, 3].find(k => (hi - lo) * f * k > 44) || 3 : 1,
      h = round((hi - lo) * f * fach + 34),
      x0 = (b - S.lang * f) / 2,
      X = s => (x0 + s * f).toFixed(1),
      Y = z => (18 + (hi - z) * f * fach).toFixed(1),
      weg = (L, k) => L.map(q => X(q.s) + ' ' + Y(k(q))).join('L'),
      zurueck = [...S.q].reverse(),
      zwischen = k => 'M' + weg(S.q, q => q.vor) + 'L' + weg(zurueck, k) + 'Z',
      tief = S.q.reduce((p, q) => (q.vor - q.nach > p.vor - p.nach ? q : p)),
      hoch = S.q.reduce((p, q) => (q.nach - q.vor > p.nach - p.vor ? q : p)),
      // a step in no length at all is a wall
      tritt = s => (S.stufen || []).some(q => abs(q.s0 - s) < 0.02 || abs(q.s1 - s) < 0.02),
      wand = S.q
        .map((q, j) => [S.q[j - 1], q])
        .filter(([a, c]) => a && c.s - a.s < 0.011 && abs(c.nach - a.nach) > 0.1 && !tritt(a.s))
        .map(([a, c]) => `<path class="wand" d="M${X(a.s)} ${Y(a.nach)}V${Y(c.nach)}"/>`)
        .join(''),
      ende = (t, x) => `<text class="ende" x="${x}" y="${h - 5}" text-anchor="middle">${t}</text>`,
      stufe = (S.stufen || [])
        .map(q => `<path class="stufe" d="M${X(q.s0)} ${Y(q.unten - 0.06)}V${Y(q.oben)}H${X(q.s1)}V${Y(q.unten - 0.06)}Z"/>`)
        .join(''),
      text = (q, k) => (abs(q.nach - q.vor) < (S.stufen ? 0.15 : 0.05) ? '' : `<text class="${k}t" x="${X(min(S.lang - 22 / f, max(22 / f, q.s)))}" y="${(Y(max(q.vor, q.nach)) - 4).toFixed(1)}" text-anchor="middle">${zahl(q.nach - q.vor)} m</text>`); // prettier-ignore
    return (
      `<svg class="gp-schnitt" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}" role="img" aria-label="${S.stufen ? T('Schnitt entlang des Weges, vorher und nachher') : T('Schnitt durch den Hang, vorher und nachher')}">` +
      `<path class="erde" d="M${weg(S.q, q => min(q.nach, q.vor))}L${X(S.lang)} ${h}L${X(0)} ${h}Z"/>` +
      `<path class="ab" d="${zwischen(q => min(q.vor, q.nach))}"/><path class="auf" d="${zwischen(q => max(q.vor, q.nach))}"/>` +
      `<path class="vor" d="M${weg(S.q, q => q.vor)}"/><path class="nach" d="M${weg(S.q, q => q.nach)}"/>${stufe}${wand}${ende('A', R + 8)}${ende('B', b - R - 8)}${text(tief, 'ab')}${text(hoch, 'auf')}` +
      (fach > 1
        ? `<text class="fach" x="${b / 2}" y="${h - 5}" text-anchor="middle">${T('Höhe {n}-fach', { n: fach })}</text>`
        : '') + // prettier-ignore
      '</svg>'
    );
  }
  function stufenmass(K, i) {
    const W = K.werke[i],
      Q = W.stufen || [],
      von = k => (Q.length ? [min(...Q.map(k)), max(...Q.map(k))] : [0, 0]),
      L = W.L;
    return { n: Q.length, hoch: von(q => q.oben - q.unten), tief: von(q => q.lang), steigt: abs(K.hoehe(...L[L.length - 1]) - K.hoehe(...L[0])) }; // prettier-ignore
  }

  // ---------------- what is said about it ----------------
  // where a rule stands that one can read
  const QUELLE = {
    mauer: {
      von: 'Musterbauordnung § 38, in deinem Bundesland kann es anders sein',
      link: 'https://bauministerkonferenz.de/Dokumente/42323530.pdf',
    },
    bayern: { von: 'Bayerische Bauordnung, Art. 36 (Abschrift)', link: 'https://gesetze.legal/bayern/baybo/36' },
    haus: {
      von: 'BG BAU, Ausschachtungen neben Gebäuden (DIN 4123)',
      link: 'https://www.bgbau.de/fileadmin/Medien-Objekte/Medien/Bausteine/c_467/c_467.pdf',
    },
    wurzeln: {
      von: 'Merkblatt Baumschutz auf Baustellen, Bremen 2025',
      link: 'https://umwelt.bremen.de/sixcms/media.php/13/SUKW_Merkblatt%2BBaumschutz%2Bauf%2BBaustellen_16-12-2025.pdf',
    },
    stufen: {
      von: 'Godelmann, Technische Informationen Stufen: zwei Steigungen und ein Auftritt sind ein Schritt, 63 bis 65 cm',
      link: 'https://www.godelmann.de/en/content/download/7360/file/Technische-Informationen-Stufen.pdf',
    },
    handlauf: {
      von: 'Baunetz Wissen, Handlauf: 85 bis 90 cm hoch, 30 cm über die Treppe hinaus (DIN 18040)',
      link: 'https://www.baunetzwissen.de/treppen/fachwissen/treppenelemente/handlauf-167534',
    },
    regen: {
      von: 'Deutscher Wetterdienst, Warnstufen für Starkregen',
      link: 'https://www.dwd.de/DE/service/lexikon/begriffe/S/Starkregen.html',
    },
  };
  // the roof whose rain a hollow of so many m³ takes: 30 l/m² in an hour, a downpour the weather service gives its severe warning for (from 25 l/m²)
  const REGEN = 30;
  const dach = wasser => round((wasser * 1000) / REGEN / 5) * 5;
  // what the state's building law says about it, only where it wants a permit or where nobody knows and it is a lot; one sentence is enough
  function recht(land, hoch, hub, m2) {
    if (!land || !RECHT.LAENDER.includes(land)) return [];
    const L = [
      ...(hoch > 0 ? RECHT.hinweise(land, { ding: 'mauer', hoehe: round(hoch * 10) / 10 }) : []),
      ...RECHT.hinweise(land, { ding: 'aufschuettung', hoehe: round(hub * 10) / 10, flaeche: round(m2) }),
    ];
    const h = L.find(h => h.art === 'genehmigung' || (h.art === 'offen' && (hub > 1 || m2 > 100)));
    return h ? [{ id: 'recht', text: h.text, von: h.paragraf, link: h.link }] : [];
  }
  // gel: is there a railing (of steps: a handrail)?
  function hinweise(K, i, { grenze, baeume = [], haeuser = [], land = '', gel = false }) {
    const W = K.werke[i],
      B = W.kasten,
      vor = K.nach(i),
      nach = K.nach(i + 1),
      nah = Object.fromEntries(['grenze', 'wurzeln', 'haus'].map(k => [k, false])),
      q = min(0.5, max(0.15, (B[1] - B[0] + B[3] - B[2]) / 120)),
      KRONEN = baeume.filter(
        t => t.x + t.r + 1.5 > B[0] && t.x - t.r - 1.5 < B[1] && t.y + t.r + 1.5 > B[2] && t.y - t.r - 1.5 < B[3]
      ),
      F = haeuser.filter(f =>
        ((k = GBFORM.kasten(f)) => k[0] < B[1] + 2 && k[1] > B[0] - 2 && k[2] < B[3] + 2 && k[3] > B[2] - 2)()
      );
    let hub = 0,
      m2 = 0;
    for (let y = B[2] + q / 2; y < B[3]; y += q)
      for (let x = B[0] + q / 2; x < B[1]; x += q) {
        const d = nach(x, y) - vor(x, y);
        if (abs(d) < 0.05) continue;
        hub = max(hub, abs(d));
        m2 += q * q;
        if (!nah.grenze && grenze && GBFORM.abstand(grenze, x, y) < -0.05) nah.grenze = true;
        if (!nah.wurzeln && abs(d) > 0.1 && KRONEN.some(t => hypot(x - t.x, y - t.y) < t.r + 1.5)) nah.wurzeln = true;
        if (!nah.haus && d < -0.3 && F.some(f => GBFORM.abstand(f, x, y) > -2)) nah.haus = true;
      }
    const hoch = max(0, ...K.mauern(i).map(M => M.hoch)),
      weg = W.art === 'stufen',
      S = [];
    if (weg && W.eng)
      S.push({
        id: 'eng',
        text: T('Für bequeme Stufen ist es hier zu steil. Zieh den Weg schräg am Hang entlang oder in einem Bogen.'),
        ...QUELLE.stufen,
      });
    if (W.endlos)
      S.push({
        id: 'endlos',
        text: T(
          'Der Hang ist so steil, dass die Böschung nicht ausläuft. Nimm eine Mauer oder eine steilere Böschung.'
        ),
      });
    if (nah.grenze)
      S.push({
        id: 'grenze',
        text: weg
          ? T('Die Böschung reicht über deine Grenze. Rück den Weg weg oder nimm Mauern an den Seiten.')
          : T('Die Böschung reicht über deine Grenze. Rück die Fläche weg oder nimm dort eine Mauer.'),
      });
    if (nah.haus)
      S.push({
        id: 'haus',
        text: T('So nah am Haus nur mit Fachleuten graben: Sein Fundament braucht den Boden daneben.'),
        ...QUELLE.haus,
      });
    // (beside steps the railing always stands, formen_stufen.js)
    if (hoch > 1)
      S.push({
        id: 'mauer',
        text:
          gel || weg
            ? T('Die Mauer wird höher als 1 m: Ein Statiker sollte sie berechnen.')
            : T('Über 1 m Höhe gehört oben ein Geländer hin, und ein Statiker sollte die Mauer berechnen.'),
        ...QUELLE.mauer,
      });
    else if (land === 'BY' && hoch > 0.5 && !gel && !weg)
      S.push({
        id: 'gelaender',
        text: T('In Bayern gehört schon ab 50 cm Höhe ein Geländer an Flächen, auf denen man geht.'),
        ...QUELLE.bayern,
      });
    S.push(...recht(land, hoch, hub, m2));
    if (nah.wurzeln)
      S.push({
        id: 'wurzeln',
        text: T('Hier liegen Wurzeln: Unter der Krone und 1,5 m darum herum nichts abgraben und nichts aufschütten.'),
        ...QUELLE.wurzeln,
      });
    // (three steps and more in one stair)
    if (
      weg &&
      !gel &&
      [...W.laeufe.map(l => [l.n, abs(l.b - l.a) / l.n]), ...W.frei.map(q => [q.n, q.l])].some(
        ([n, t]) => n > 2 && t < 0.55
      )
    )
      S.push({
        id: 'handlauf',
        text: T('Mit einem Handlauf geht es sich ab drei Stufen sicherer, vor allem bei Nässe und im Alter.'),
        ...QUELLE.handlauf,
      });
    return S;
  }
  return { stufe, hoehenlinien, ohneDach, schnitt, bild, stufenmass, hinweise, dach, REGEN, QUELLE };
})();
