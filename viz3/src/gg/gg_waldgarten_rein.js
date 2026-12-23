// ===================== v27-fenster: what the window „Waldgarten“ says and draws, worked out (GGWALDREIN, pure) =====================
// Falko, 23.12.2026: „wie die Pflanzen untereinander interagieren, ein Ökosystem bilden können, sich nicht gegenseitig irgendwie Nährstoffe wegnehmen, sondern im
// Gegenteil Nährstoffe zuführen, gegebenenfalls Schatten spenden, Sonne erreichen … sich gegenseitig fördern“. The reckoning is GPWALD's (gplan/gp_waldgarten.js);
// here is only what a person sees of it: which lines, in which order, how a line bends, what lies on a plate, a share in words.
//   linien(paare, wahl, n, wer)   the lines to draw: of the chosen one all, without a choice the strongest n of every kind; two ways between the same two are one
//   gruppen(paare, wahl, wer)     { bekommt, gibt, leidet, stoert } – the pairs of the chosen one, the strongest first
//   bogen(a, b, o)           a line from a to b as points { x, y, z }: it rises a little and leans to one side, so that there and back lie apart
//   teller(L, o) → svg       a plate with what one eats in a month; the rim fills with the share of what two people need
//   anteil(v), kilo(v), satt(days), jahre(n), liste(L)   numbers in plain words
export const GGWALDREIN = (() => {
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], // prettier-ignore
    KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const klemm = (v, a, b) => (v < a ? a : v > b ? b : v),
    f1 = v => (Math.round(v * 10) / 10).toString();
  // ---------------- numbers in words ----------------
  function anteil(v) {
    if (!(v > 0.004)) return 'fast nichts';
    if (v >= 1) return 'alles';
    const p = v * 100;
    return (p < 10 ? Math.round(p) : p < 95 ? Math.round(p / 5) * 5 || Math.round(p) : Math.round(p)) + ' %';
  }
  function kilo(v) {
    if (!(v >= 0.05)) return 'nichts';
    if (v < 1) return Math.round(v * 20) * 50 + ' g';
    return (v < 10 ? (Math.round(v * 2) / 2).toString().replace('.', ',') : v < 100 ? Math.round(v) : Math.round(v / 10) * 10) + ' kg'; // prettier-ignore
  }
  const zahl = n => ['null', 'ein'][n] || (n <= 12 ? ZAHL[n] : String(n));
  const ZAHL = ['', 'einem', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const jahre = n => (n <= 1 ? 'Im ersten Jahr' : `In ${ZAHL[n] || n} Jahren`);
  const liste = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  // ---------------- the lines ----------------
  const GUT = 'hilft',
    SCHLECHT = 'stoert';
  // (a gram of nitrogen among twenty is true and helps nobody: too little to be told)
  const zaehlt = p => (p.wirkung === GUT || p.wirkung === SCHLECHT) && !p.klein && !(p.staerke < 0.08);
  // wer(key): what kind a plant is – without a choice every kind of help is to be seen, not the same one twenty times
  function linien(paare, wahl = '', n = 22, wer = k => k) {
    const L = (paare || []).filter(p => zaehlt(p) && p.a !== p.b && (!wahl || p.a === wahl || p.b === wahl)),
      Z = new Map();
    for (const p of L) {
      // (one line per pair and kind of effect: what flows the same way is said together when one points at it)
      const hin = p.a < p.b ? p.a + '|' + p.b : p.b + '|' + p.a,
        k = hin + '|' + p.wirkung,
        q = Z.get(k);
      if (!q)
        Z.set(k, { k, a: p.a, b: p.b, gut: p.wirkung === GUT, kraft: p.staerke || 0, beide: !!p.beide, paare: [p] });
      else {
        q.paare.push(p);
        if (p.a !== q.a) q.beide = true;
        q.kraft = Math.max(q.kraft, p.staerke || 0);
      }
    }
    const O = [...Z.values()].sort((x, y) => y.kraft - x.kraft || (x.k < y.k ? -1 : 1));
    for (const q of O) q.paare.sort((x, y) => (y.staerke || 0) - (x.staerke || 0));
    if (wahl) return O.slice(0, 40);
    const zahl = new Map(),
      noch = (k, m) => (zahl.get(k) || 0) < m && zahl.set(k, (zahl.get(k) || 0) + 1);
    const V = O.filter(q => {
      const p = q.paare[0],
        w = wer(p.a) + '|' + p.wodurch;
      return noch(w, 4) && noch(w + '|' + wer(p.b), 2);
    });
    return V.slice(0, n);
  }
  function gruppen(paare, wahl, wer = k => k) {
    const G = { bekommt: [], gibt: [], leidet: [], stoert: [] };
    for (const p of paare || []) {
      if (!zaehlt(p) || (p.a !== wahl && p.b !== wahl)) continue;
      const gut = p.wirkung === GUT;
      // (what goes both ways is told once: as what the chosen one gets)
      if (p.b === wahl || p.beide) (gut ? G.bekommt : G.leidet).push(p);
      else (gut ? G.gibt : G.stoert).push(p);
    }
    for (const k in G) {
      G[k].sort((x, y) => (y.staerke || 0) - (x.staerke || 0));
      // three goumis beside one apple are one sentence, and what a neighbour does in one way is said once
      const da = new Set(),
        neu = q => !da.has(q) && da.add(q);
      G[k] = G[k].filter(p => neu(p.satz) && neu(p.wodurch + '|' + wer(p.a === wahl ? p.b : p.a)));
    }
    return G;
  }
  // sentences that say the same of several neighbours – leaves that feed them, bumblebees that visit them – belong together: [[first, …others]]
  const GLEICH = new Set(['boden', 'bestaeubung', 'stickstoff', 'licht']);
  function gebuendelt(L) {
    const Z = new Map();
    for (const p of L) {
      const k = GLEICH.has(p.wodurch) ? p.wodurch : p.satz;
      if (Z.has(k)) Z.get(k).push(p);
      else Z.set(k, [p]);
    }
    return [...Z.values()];
  }
  // of the trees of today at most three in a storey, the highest first, never close together: a garden, not a fence of trunks
  function wenige(L, n = 3, abstand = 0.2) {
    const da = {};
    return [...L]
      .sort((a, b) => !!a.heute - !!b.heute || b.h - a.h)
      .filter(d => {
        if (!d.heute) return true;
        const T = (da[d.schicht] = da[d.schicht] || []);
        if (T.length >= n || T.some(q => Math.abs(q - d.q) < abstand)) return false;
        return T.push(d.q);
      });
  }
  // things of the section: where they stand, half pulled apart in each storey, so that one behind the other is seen beside it
  function verteilt(L) {
    const S = {};
    for (const d of L) if (!d.heute) (S[d.schicht] = S[d.schicht] || []).push(d);
    for (const k in S) {
      const T = S[k].sort((a, b) => a.q - b.q);
      if (T.length > 1) T.forEach((d, i) => (d.q = klemm(d.q, 0, 1) * 0.45 + ((i + 0.5) / T.length) * 0.55));
    }
    return L;
  }
  // how thick: three steps are enough to be told apart
  const dick = kraft => (kraft >= 0.66 ? 3 : kraft >= 0.33 ? 2 : 1);
  function bogen(a, b, { n = 14, hub = 0.16, seite = 0.1 } = {}) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      l = Math.hypot(dx, dy) || 1,
      nx = (-dy / l) * l * seite,
      ny = (dx / l) * l * seite,
      P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = 4 * t * (1 - t);
      P.push({ x: a.x + dx * t + nx * w, y: a.y + dy * t + ny * w, z: a.z + (b.z - a.z) * t + (0.35 + l * hub) * w });
    }
    return P;
  }
  // points of the picture as a soft path (Catmull-Rom through all of them)
  function weich(P) {
    if (P.length < 2) return '';
    let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i],
        p1 = P[i],
        p2 = P[i + 1],
        p3 = P[i + 2] || p2;
      d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d;
  }
  // ---------------- the plate ----------------
  // where up to six things lie on it: [x, y, size] from the middle of a plate 80 wide
  const LAGE = [
    [],
    [[0, 0, 40]],
    [
      [-11, 3, 32],
      [12, -4, 30],
    ],
    [
      [-12, 5, 28],
      [12, 6, 27],
      [0, -12, 27],
    ],
    [
      [-12, 9, 25],
      [12, 9, 24],
      [-10, -11, 24],
      [12, -10, 23],
    ],
    [
      [0, 1, 24],
      [-15, 11, 21],
      [15, 11, 21],
      [-13, -12, 21],
      [13, -13, 21],
    ],
    [
      [-8, 1, 21],
      [10, 2, 21],
      [-16, 14, 18],
      [2, 17, 18],
      [-9, -16, 19],
      [11, -14, 19],
    ],
  ];
  // L: [{ bild, rund?, matt? }] what lies on it (rund: a photo, cut round; matt: paler, from the store), anteil 0…1
  function teller(L, { anteil: v = 0, id = 't' } = {}) {
    const n = Math.min(6, L.length),
      U = 2 * Math.PI * 36.5;
    let s = `<svg viewBox="-42 -42 84 86" aria-hidden="true"><ellipse cx="0" cy="3" rx="39.5" ry="39" fill="#000" opacity=".1"/><circle r="40" fill="#fdfcf8" stroke="#d9d6c9" stroke-width=".8"/><circle r="36.5" fill="none" stroke="#ebe8dc" stroke-width="4"/>`;
    if (v > 0.002)
      s += `<circle r="36.5" fill="none" stroke="#5b8c46" stroke-width="4" stroke-linecap="${v < 0.99 && v > 0.03 ? 'round' : 'butt'}" stroke-dasharray="${f1(klemm(v, 0.012, 1) * U)} ${f1(U)}" transform="rotate(-90)"/>`;
    s += '<circle r="30.5" fill="#f8f6ee" stroke="#e4e1d4" stroke-width=".7"/>';
    LAGE[n].forEach(([x, y, g], i) => {
      const q = L[i];
      if (q.rund)
        s += `<clipPath id="${id}-${i}"><circle cx="${x}" cy="${y}" r="${f1(g * 0.44)}"/></clipPath><image href="${q.bild}" x="${f1(x - g * 0.66)}" y="${f1(y - g * 0.44)}" width="${f1(g * 1.32)}" height="${f1(g * 0.88)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}-${i})"/>`;
      else
        s += `<image href="${q.bild}" x="${f1(x - g / 2)}" y="${f1(y - g / 2)}" width="${g}" height="${g}"${q.matt ? ' opacity=".62"' : ''}/>`;
    });
    return s + '</svg>';
  }
  // what comes on the plate of a month: the most of what is fresh, then what is taken from the store; the same kind once
  function belegt(m, n = 5) {
    const da = new Set(),
      L = [];
    for (const [q, frisch] of [
      ...(m.frisch || []).map(q => [q, true]).sort((a, b) => b[0].kg - a[0].kg),
      ...(m.lager || []).map(q => [q, false]).sort((a, b) => b[0].kg - a[0].kg),
    ]) {
      const k = q.name;
      if (da.has(k) || L.length >= n) continue;
      da.add(k);
      L.push({ id: q.id, name: q.name, kg: q.kg, frisch });
    }
    return L;
  }
  // one sentence about a month; `genau`: with how much that is
  function monatSatz(m, i, genau) {
    const F = belegt({ frisch: m.frisch }, genau ? 3 : 4).map(q => q.name),
      V = belegt({ lager: m.lager }, genau ? 2 : 3).map(q => q.name);
    if (!F.length && !V.length) return `${MON[i]}: noch nichts.`;
    const kg = m.kg ?? [...(m.frisch || []), ...(m.lager || [])].reduce((s, q) => s + (q.kg || 0), 0),
      viel = genau && kg >= 0.1 ? `, ${kilo(kg)}${m.teller > 1 ? ` für ${rund(m.teller)} Portionen` : ''}` : '';
    return `${MON[i]}${viel}: ${F.length ? liste(F) + (V.length ? ', ' : ' frisch') : ''}${V.length ? 'aus dem Vorrat ' + liste(V) : ''}.`;
  }
  // where a long name may be broken („Zwergfleder|maus“): no browser knows it without a dictionary
  const silben = n =>
    n.length < 12
      ? n
      : n.replace(/([a-zäöüß]{3,})(maus|schwanz|falter|käfer|hörnchen|würmchen|fliege|biene|wespen|auge|kehlchen|sperling|schleiche|eidechse|punkt)(?=$|[^a-zäöüß])/g, '$1\u00ad$2'); // prettier-ignore
  // the first sentence of several (a date „5. Mai“ is no end)
  const erster = t => (/^(.+?[^\d\s][.!?])\s+(?=[A-ZÄÖÜ„])/.exec(t || '') || [, t || ''])[1];
  // … so short that it stands whole in two lines beside a button: what follows a comma or a colon goes, unless it is the point („… aber keine Höhle“)
  function kurzSatz(t, n = 82) {
    const s = erster(t);
    if (s.length <= n) return s;
    const T = [...s.matchAll(/(?:, (?!und |oder )|: | – )/g)].map(m => m.index).filter(i => i >= 34 && i <= n),
      i = T[T.length - 1];
    return i && !/\b(aber|fehl|kein|nicht)/.test(s.slice(i)) ? s.slice(0, i) + '.' : s;
  }
  // the calculator's sentence about what would bring more, as short as it can be seen in two lines
  // („Drei Sträucher Haselnuss bringen ausgewachsen rund 9 kg Haselnüsse im Jahr: Energie für zwei Menschen für 5 Tage, bei wenig Arbeit.“)
  function knapp(s) {
    const m = /^(.+?) (?:bringen|bringt|geben|gibt|tragen|trägt)(?: ausgewachsen)? rund ([\d,.]+ k?g)\b[^:]*: ([\s\S]+?)(?:, |\. |\.$| – )/.exec(s || ''); // prettier-ignore
    if (m) return `${m[1]}: ${m[2]} im Jahr, ${m[3].replace(/ für zwei Menschen (für .+)$/, ' $1 zu zweit')}.`;
    return erster(s);
  }
  const rund = n => (n < 12 ? Math.round(n) : n < 60 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10);
  // how long two people live on it
  const satt = t =>
    !(t >= 1)
      ? 'Zum Sattwerden reicht das noch keinen Tag.'
      : t >= 360
        ? 'Davon werden zwei Menschen das ganze Jahr satt.'
        : `Davon werden zwei Menschen ${t < 1.5 ? 'einen Tag' : `rund ${rund(t)} Tage`} satt.`;
  // the share the rim of a plate shows: of energy (what makes one full)
  const satz1 = a => (typeof a === 'number' ? a : (a && a.energie) || 0);
  return {
    MON,
    KURZ,
    anteil,
    kilo,
    jahre,
    liste,
    linien,
    gruppen,
    gebuendelt,
    wenige,
    verteilt,
    zahl,
    dick,
    bogen,
    weich,
    teller,
    belegt,
    monatSatz,
    knapp,
    erster,
    kurzSatz,
    silben,
    satt,
    satz1,
    klemm,
  };
})();
if (typeof window !== 'undefined') window.GGWALDREIN = GGWALDREIN;
