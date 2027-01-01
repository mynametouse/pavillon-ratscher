// ===================== bau3d: hedges, fences, walls (BAULINIE, pure) =====================
// The makers of today's planner (gbau/gb_linie.js: posts at real distances, sheared hedges leaf by leaf, dry walls stone by stone) set the thing along its line; here it is chosen
// what the packet's word means (art: hainbuche, draht, trocken …), what stands in for a missing size, and everything is laid on the ground. What the makers do not have (welded mesh
// panels, boards, wrought iron, wire and posts, brick, concrete, plaster, gabions) and what stands in the surroundings, seen from far (H.fein false), is made in bau_linie_teile.js.
//   BAULINIE.netz({ typ: 'hecke' | 'zaun' | 'mauer', linie, breite?, hoehe?, art? }, H) → bag (bau_netz.js)
//   BAULINIE.stuecke(d, H) → [line …]: what stands of it where ways, gates and houses leave it open (bau_luecke.js; for those who stop a walker at it)
//   BAULINIE.tore(d, H) → [gate …]: the open gates in its gaps (bau_linie_tor.js); H.linien: Map(id → thing) the lines of the property as they stand now, without it those of
//                                   the packet       BAULINIE.tornetz(d, H) → bag: the gates alone
//   BAULINIE.sorte(d) → { art, form, hoehe, breite, … }: how a thing is read       BAULINIE.STOFFE: its materials
import { GBLINIE } from '../../gbau/gb_linie.js';
import { BAUNETZ } from './bau_netz.js';
import { BAULINIETOR } from './bau_linie_tor.js';
import { BAULINTEILE as T } from './bau_linie_teile.js';
import { BAULUECKE } from './bau_luecke.js';
export const BAULINIE = (() => {
  const { farbe } = BAUNETZ,
    { max, min, hypot, abs, atan2, PI } = Math;

  // ---------------------------------------------------------------- the words of the packet ----------------------------------------------------------------
  // form: the maker's kind, blatt: which leaves (STOFFE linie-blatt:…), zelle: 1 – the picture's lower row (needles, sprays), ton: their colour, h, b: when nothing is said
  const HECKE = {
    hainbuche: { form: 'schnitt', blatt: 'hb', ton: [1.15, 1.17, 2], h: 1.8, b: 0.8 },
    buche: { form: 'schnitt', blatt: 'hb', ton: [1.06, 1.06, 1.8], h: 1.8, b: 0.8 },
    blutbuche: { form: 'schnitt', blatt: 'hb', ton: [1.25, 0.5, 0.95], h: 1.8, b: 0.8 },
    liguster: { form: 'schnitt', blatt: 'lg', ton: [0.95, 1.03, 1.8], h: 1.6, b: 0.7 },
    thuja: { form: 'schnitt', blatt: 'ig', zelle: 1, ton: [1.1, 1.4, 1.7], h: 2, b: 0.9 },
    eibe: { form: 'schnitt', blatt: 'ig', zelle: 1, ton: [0.78, 1.2, 0.86], h: 1.8, b: 0.8 },
    kirschlorbeer: { form: 'schnitt', blatt: 'ig', ton: [1.03, 1.17, 1.45], h: 1.8, b: 1 },
    feldahorn: { form: 'schnitt', blatt: 'fa', ton: [1.18, 1.21, 1.75], h: 1.8, b: 0.9 },
    buchs: { form: 'buchs', blatt: 'ig', zelle: 1, ton: [1, 1.62, 1.08], h: 0.4, b: 0.35 },
    wild: { form: 'wild', h: 2, b: 1.8 },
    benjes: { form: 'benjes', h: 1.05, b: 0.9 },
  };
  const ZAUN = {
    draht: { form: 'maschendraht', h: 1.25 },
    stabmatte: { teil: 'matte', h: 1.4 },
    latten: { form: 'lattenzaun', h: 1.1 },
    staketen: { form: 'kastanie', h: 1 },
    jaeger: { form: 'jaegerzaun', h: 0.95 },
    koppel: { form: 'koppelzaun', h: 1.15 },
    flecht: { form: 'weidenzaun', h: 1 },
    sichtschutz: { form: 'sichtschutz', h: 1.8 },
    bretter: { teil: 'bretter', h: 1.5 },
    metall: { teil: 'gitter', h: 1.2 },
    weide: { teil: 'weide', h: 1.15 },
  };
  const MAUER = {
    trocken: { form: 'trocken', stein: 'sand', h: 0.9, b: 0.5 },
    ziegel: { teil: 'ziegel', h: 1.6, b: 0.3 },
    beton: { teil: 'beton', h: 1, b: 0.2 },
    putz: { teil: 'putz', h: 1.6, b: 0.28 },
    gabione: { teil: 'gabione', h: 1, b: 0.5 },
  };
  // other words for the same (OpenStreetMap, the people)
  const WORT = {
    hecke: [
      [/hain|carpinus/, 'hainbuche'],
      [/blut.*buche|purpurea/, 'blutbuche'],
      [/buchs|buxus|einfass/, 'buchs'],
      [/buche|fagus/, 'buche'],
      [/ligust/, 'liguster'],
      [/thuja|lebensb|zypress|scheinz|nadel|leyland|koni/, 'thuja'],
      [/eibe|taxus/, 'eibe'],
      [/lorbeer|prunus lauro|glanzmispel|photin|ilex|stechpalm|immergr/, 'kirschlorbeer'],
      [/ahorn|acer/, 'feldahorn'],
      [/benjes|totholz|reisig/, 'benjes'],
      [/wild|weissd|weißd|schleh|hasel|bl[uü]|misch|frei|rose|natur|feld|strauch|spier|forsyth|flieder|hunds/, 'wild'],
    ],
    zaun: [
      [/stab|matte|gitterm|doppelst/, 'stabmatte'],
      [/sicht|blick|paneel|lamell|wpc/, 'sichtschutz'],
      [/j[aä]e?ger|scheren|kreuz/, 'jaeger'],
      [/staket|kastan|franz/, 'staketen'],
      [/latten|picket|garten/, 'latten'],
      [/brett|plank|board/, 'bretter'],
      [/flecht|weiden(zaun|rut)|hasel|wattle/, 'flecht'],
      [/koppel|riegel|ranch|halbrund|rail(?!ing)/, 'koppel'],
      // („wood“ is all a map says of most of them: a garden has pales or boards, rails stand round a paddock)
      [/holz|wood/, 'holz'],
      [/weide|elektro|electric|stachel|barbed|litze|wildz/, 'weide'],
      [/schmied|metall|metal|eisen|stahl|gitter|iron|railing|kunstschm|alu/, 'metall'],
      [/draht|masch|chain|wire|mesh|geflecht/, 'draht'],
    ],
    mauer: [
      [/gabion|korb/, 'gabione'],
      [/ziegel|klinker|back|brick/, 'ziegel'],
      [/beton|concrete|winkel|l-stein|schal/, 'beton'],
      [/putz|plaster|verputz|haus/, 'putz'],
      [/trocken|natur|stein|stone|dry|sand|kalk|schiefer|bruch|feld|granit/, 'trocken'],
    ],
  };
  const STEIN = [
      [/kalk/, 'kalk'],
      [/schiefer/, 'schiefer'],
      [/rot|bunt/, 'rot'],
      [/feld|granit/, 'feld'],
    ],
    TAFEL = { hecke: HECKE, zaun: ZAUN, mauer: MAUER },
    SONST = { hecke: 'liguster', zaun: 'draht', mauer: 'putz' };
  const saat = d => abs(Math.round(d.linie[0][0] * 37 + d.linie[0][1] * 91)) % 9973;

  function sorte(d) {
    const w = String(d.art || '').toLowerCase(),
      A = TAFEL[d.typ],
      wort = A[w] ? w : ((WORT[d.typ].find(q => q[0].test(w)) || [])[1] ?? SONST[d.typ]),
      fund = wort !== 'holz' ? wort : d.hoehe >= 1.45 ? 'bretter' : 'latten',
      Z = A[fund],
      h = max(0.15, d.hoehe || Z.h),
      o = { ...Z, art: fund, geschaetzt: !A[w] && !WORT[d.typ].some(q => q[0].test(w)), hoehe: h };
    // (cut box is an edging: a high one is a hedge like any other)
    if (fund === 'buchs' && h > 0.75) Object.assign(o, { form: 'schnitt', b: 0.6 });
    o.breite = max(0.04, d.breite || (Z.b ? (d.typ === 'hecke' ? max(Z.b, h * 0.42) : Z.b) : 0.12));
    if (d.typ === 'mauer') {
      const s = STEIN.find(q => q[0].test(w));
      if (s) o.stein = s[1];
      if (o.form) o.breite = max(o.breite, 0.28 + 0.12 * h);
    }
    return o;
  }

  // ---------------------------------------------------------------- the line ----------------------------------------------------------------
  // as the makers want it: [x, y] in a soft bend, [x, y, 1] at a corner; what lies closer than a hand is one point
  function zug(L) {
    const P = [];
    for (const q of L) {
      const v = P[P.length - 1];
      if (!v || hypot(q[0] - v[0], q[1] - v[1]) > 0.08) P.push([q[0], q[1]]);
    }
    if (P.length < 2) P.push([P[0][0] + 0.5, P[0][1]]);
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1],
        b = P[i],
        c = P[i + 1],
        w = atan2(c[1] - b[1], c[0] - b[0]) - atan2(b[1] - a[1], b[0] - a[0]),
        k = abs(((w + 3 * PI) % (2 * PI)) - PI);
      if (k > 0.3) b.push(1);
    }
    return P;
  }
  const lang = P => P.reduce((s, q, i) => (i ? s + hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0);

  // ---------------------------------------------------------------- from a maker's parts into the bag ----------------------------------------------------------------
  // (the makers also write down a shopping list, what stops a walker, where the lawn ends: nobody asks for that here)
  function werkbank() {
    const K = { P: [], L: [], C: [], W: [], netz: (m, x) => x.tri.length && K.P.push({ t: 'netz', m, ...x }) };
    for (const k of ['box', 'prism', 'pipe', 'stab', 'ball', 'stein', 'pflanze', 'huelle', 'plane', 'holz', 'fl', 'col', 'walk', 'phase', 'teil']) K[k] = () => {}; // prettier-ignore
    return K;
  }
  // (nur: the parts wanted; stoff(m) → [name, colour factor, shift of v] | null)
  function hinein(N, P, stoff, z) {
    for (const p of P) {
      if (p.t !== 'netz') continue;
      const w = stoff(p.m);
      if (!w) continue;
      const [name, f = [1, 1, 1], dv = 0] = w,
        t = N.teil(name),
        k = t.pos.length / 3,
        n = p.pos.length / 3;
      for (let i = 0; i < n; i++) {
        const x = p.pos[i * 3],
          y = p.pos[i * 3 + 1];
        t.pos.push(x, y, p.pos[i * 3 + 2] + z(x, y, p.pos[i * 3 + 2]));
        t.nor.push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]);
        t.uv.push(p.uv[i * 2], p.uv[i * 2 + 1] + dv);
        t.col.push(p.c[i * 3] * f[0], p.c[i * 3 + 1] * f[1], p.c[i * 3 + 2] * f[2]);
      }
      for (const i of p.tri) t.idx.push(k + i);
    }
  }
  const HB = [1.24, 1.42, 1], // the colour the maker gives its hornbeam (gb_linie.js LAUB.hainbuche.ton)
    BX = [1, 1.62, 1.08];

  function hecke(N, d, Z, P, H) {
    const K = werkbank();
    GBLINIE.hecke(K, {}, { hecke: Z.form, h: Z.hoehe, f: { p: P, b: Z.breite } }, {});
    const eigen = Z.form === 'buchs' ? BX : HB,
      schub = Z.form === 'buchs' || !Z.zelle ? 0 : -0.5,
      f = Z.ton && Z.ton.map((v, i) => v / eigen[i]);
    hinein(
      N,
      Z.form === 'schnitt' ? K.P.map(p => (p.t === 'netz' && p.m.startsWith('ln_laub:') ? T.saumlaub(p) : p)) : K.P,
      m => {
        if (m.startsWith('weg_')) return null;
        const [k, art] = m.split(':');
        if (k === 'ln_rinde') return ['linie-rinde'];
        if (k === 'ln_holz') return ['linie-holz'];
        return f && (art === 'hb' || art === 'ig') ? [`linie-blatt:${Z.blatt}`, f, schub] : [`linie-blatt:${art}`];
      },
      H.hoehe
    );
    // the maker's dark body ends a hand above the ground: light would fall through under it
    const kern = Z.form !== 'wild' && K.P.find(p => p.t === 'netz' && p.m.startsWith('ln_kern:'));
    if (kern) {
      const art = kern.m.split(':')[1];
      T.fuss(N, f ? `linie-blatt:${Z.blatt}` : `linie-blatt:${art}`, P, Z.breite, H.hoehe, {
        uv: [kern.uv[0], kern.uv[1] + (f ? schub : 0)],
        farbe: [0, 1, 2].map(i => 0.2 * (Z.ton || eigen)[i]),
      });
    }
    T.erdstreifen(N, P, Z.breite * (Z.form === 'wild' ? 0.7 : 1), H.hoehe);
  }
  // (am: at its beginning, at its end a gate has its own post)
  function zaun(N, d, Z, P, H, k, am = []) {
    const gruen = farbe('#2b4429'),
      ring = T.geschlossen(P),
      S = T.strecken(P),
      holz = ['grau', 'grau', 'neu', 'moos'][saat(d) % 4];
    // stretch by stretch: the post at a corner belongs to the one before it
    S.forEach((L, i) => {
      const K = werkbank(),
        stoss = { a: { ohne: i > 0 || !!am[0] }, e: { ohne: i === S.length - 1 && (ring || !!am[1]) } };
      GBLINIE.zaun(K, {}, { zaun: Z.form, h: Z.hoehe, holz, saum: 'kahl', stoss, f: { p: L, b: 0.12 } }, {});
      hinein(N, K.P, m => ({ ln_holz: ['linie-holz'], ln_rinde: ['linie-rinde'], zaunpf: ['linie-stahl', gruen], maschen: ['linie-maschen', gruen] })[m], H.hoehe); // prettier-ignore
    });
  }
  // (tor: the one opening in it, [middle, width] – the maker counts the stones of the whole wall and cuts them as fine as so many may be)
  function mauer(N, d, Z, P, H, tor) {
    const K = werkbank(),
      z = T.mauergrund(P, Z.breite, H.hoehe),
      // where somebody has dug before a wall of today its crown stays where it was and the wall reaches down to the ground of now (it hung over the hole like a cloth)
      z0 = H.vorher && T.mauergrund(P, Z.breite, H.vorher),
      auf = z0
        ? (x, y, v) => {
            const g = z(x, y);
            return g + Math.max(0, z0(x, y) - g) * Math.min(1, Math.max(0, v / Z.hoehe));
          }
        : z,
      o = { mauer: Z.form, stein: Z.stein, wuchs: lang(d.linie) > 14 ? 'ohne' : 'etwas', h: Z.hoehe, f: { p: P, b: Z.breite } }; // prettier-ignore
    if (tor) Object.assign(o, { tor: tor[0], torw: tor[1] });
    GBLINIE.SORTEN.klein['mauer-frei'](K, {}, o, {});
    hinein(N, K.P, m => (m === 'ln_stein' ? ['linie-stein'] : m === 'ln_laub:ef' ? ['linie-blatt:ef'] : null), auf);
  }

  // ---------------------------------------------------------------- how much a property can bear ----------------------------------------------------------------
  // triangles a metre of the makers' things, and of the plainer ones that take their place (null: there is none)
  const PREIS = {
      schnitt: [690, 95],
      buchs: [600, 95],
      wild: [2500, 95],
      benjes: [2700, 95], // prettier-ignore
      maschendraht: [45],
      lattenzaun: [360, 85],
      kastanie: [740, 110],
      jaegerzaun: [360, 150],
      koppelzaun: [170],
      weidenzaun: [1750, 6],
      sichtschutz: [190, 105], // prettier-ignore
      matte: [12],
      bretter: [330, 85],
      gitter: [110],
      weide: [40],
      trocken: [2100, 18],
      ziegel: [20],
      beton: [15],
      putz: [22],
      gabione: [70], // prettier-ignore
    },
    HOECHSTENS = 58000,
    sparsam = new WeakMap();
  // the things of a packet that are drawn plainer, so that all its lines together stay below HOECHSTENS: the dearest first
  function knapp(d, H) {
    const kosten = q => {
      const Z = sorte(q),
        p = PREIS[Z.form || Z.teil],
        l = lang(q.linie) * (Z.form === 'schnitt' ? 0.45 + (0.55 * Z.hoehe) / 1.8 : 1);
      return { id: q.id, viel: p[0] * l, spart: p.length > 1 ? (p[0] - p[1]) * l : 0 };
    };
    const alle = H.paket && Array.isArray(H.paket.bestand) ? H.paket.bestand : [];
    if (!d.id || !alle.some(q => q.id === d.id)) return kosten(d).spart > 0 && kosten(d).viel > HOECHSTENS * 0.6;
    let M = sparsam.get(H.paket);
    if (!M || M.zahl !== alle.length) {
      M = new Set();
      M.zahl = alle.length;
      const K = alle.filter(q => TAFEL[q.typ] && Array.isArray(q.linie)).map(kosten);
      let summe = K.reduce((s, q) => s + q.viel, 0);
      for (const q of K.sort((a, b) => b.spart - a.spart)) {
        if (summe <= HOECHSTENS || !q.spart) break;
        M.add(q.id);
        summe -= q.spart;
      }
      sparsam.set(H.paket, M);
    }
    return M.has(d.id);
  }

  // the gates in its gaps: on the property itself only
  function tore(d, H) {
    if (!H.fein || H.fern || !d.id || !H.paket) return [];
    const D = [...(H.linien ? H.linien.values() : H.paket.bestand || [])].filter(q => TAFEL[q.typ] && Array.isArray(q.linie) && q.linie.length > 1); // prettier-ignore
    if (!D.some(q => q.id === d.id)) return [];
    return BAULINIETOR.finde(D.map(q => (q.id === d.id ? d : q)).map(q => ({ d: q, P: zug(q.linie), Z: sorte(q), k: saat(q) })), H, d.id); // prettier-ignore
  }
  const stuecke = (d, H, G = tore(d, H)) => BAULUECKE.stuecke(zug(d.linie), d, H, G);
  function tornetz(d, H, N = BAUNETZ.neu(), G = tore(d, H)) {
    const Z = sorte(d),
      k = saat(d);
    for (const g of G) BAULINIETOR.baue(N, g, Z, k, H.hoehe, Z.teil || knapp(d, H) ? T.HOLZALTER[k % 4] : undefined);
    return N;
  }
  function netz(d, H) {
    const N = BAUNETZ.neu(),
      Z = sorte(d),
      k = saat(d),
      schlank = H.fein && knapp(d, H),
      G = tore(d, H);
    if (d.typ === 'mauer' && Z.form && H.fein && !schlank) {
      const P = zug(d.linie),
        L = BAULUECKE.spannen(P, d, H),
        [a, b] = L[0] || [];
      if (L.length === 1 && a >= 0.8 && lang(P) - b >= 0.8) {
        mauer(N, d, Z, P, H, [(a + b) / 2, b - a]);
        return tornetz(d, H, N, G);
      }
    }
    const beim = q => G.some(g => [g.p, g.q].some(c => hypot(c[0] - q[0], c[1] - q[1]) < 0.03));
    for (const P of stuecke(d, H, G))
      if (!H.fein) T.schlicht(N, d.typ, Z, P, H, k);
      else if (schlank) {
        if (d.typ === 'hecke') {
          T.heckenkoerper(N, Z, P, H, true);
          T.erdstreifen(N, P, Z.breite, H.hoehe);
        } else if (d.typ === 'zaun' && Z.form !== 'weidenzaun') T.kistenzaun(N, Z, P, H, k);
        else T.schlicht(N, d.typ, Z, P, H, k);
      } else if (Z.teil) T[Z.teil](N, Z, P, H, k);
      else if (d.typ === 'zaun') zaun(N, d, Z, P, H, k, [beim(P[0]), beim(P[P.length - 1])]);
      else ({ hecke, mauer })[d.typ](N, d, Z, P, H);
    return tornetz(d, H, N, G);
  }
  return { netz, stuecke, tore, tornetz, sorte, zug, lang, STOFFE: T.STOFFE, HECKE, ZAUN, MAUER };
})();
