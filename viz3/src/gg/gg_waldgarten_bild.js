// ===================== v27-fenster: the little pictures of the window „Waldgarten“ (GGWALDBILD) =====================
// Real ones, no signs: a plant is the photo of its card (gbau/gb_bilder.js), what one eats is painted from the harvest's own models (gg/gg_ernte_bild.js), a
// hedgehog, a robin, a lizard from the bodies that walk through the garden (tiere/garten_tierchen_koerper.js), and the smallest – bees, hoverfly, ladybird,
// butterflies – are drawn here, because nobody would know them on a model of a few pixels.
//   GGWALDBILD.pflanze(id) → url or ''     .ernte(p) → { bild, rund } or null (p: a plant of the planner's list)
//   GGWALDBILD.tier(id, name) → html       the picture, or a place for it that fills by itself in a moment (one animal per picture of the page)
//   GGWALDBILD.flaechen(pos, col, idx, o)  a net seen from one side as flat triangles, those at the back first (pure)
//   GGWALDBILD.insekt(art) → '<svg …>'     (pure)
import { GGERNTEBILD } from './gg_ernte_bild.js';
import { GPERNTE } from '../gplan/gp_ernte.js';
export const GGWALDBILD = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        console.warn('gg_waldgarten_bild', e);
        return d;
      }
    };
  const pflanze = id => (window.GBBILD && window.GBBILD.url ? window.GBBILD.url('pflanze', id) : ''),
    gilde = id => (window.GBBILD && window.GBBILD.url ? window.GBBILD.url('gilde', id) : ''),
    bau = id =>
      window.GBBILD && window.GBBILD.url ? window.GBBILD.url('bau', id) || window.GBBILD.url('moebel', id) : '';
  // a painted picture is a long text; in the page it goes by a short name, so that sixty of them on twelve plates are drawn again in no time (the slider)
  const NAME = new Map();
  function kurz(u) {
    const m = /^data:(image\/(?:png|jpeg|webp));base64,/.exec(u || '');
    if (!m) return u;
    if (!NAME.has(u))
      NAME.set(
        u,
        safe(() => {
          const b = atob(u.slice(m[0].length)),
            a = new Uint8Array(b.length);
          for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
          return URL.createObjectURL(new Blob([a], { type: m[1] }));
        }, u)
      );
    return NAME.get(u);
  }
  // three eggs, for those who keep hens
  const EIER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#8d6748" stroke-width="1"><path d="M23 14c7 0 13 11 13 19s-6 13-13 13-13-5-13-13 6-19 13-19z" fill="#d9ab82" transform="rotate(-14 23 32)"/><path d="M42 16c7 0 12 10 12 18s-5 12-12 12-12-4-12-12 5-18 12-18z" fill="#ecd6bb" transform="rotate(12 42 32)"/><path d="M32 26c7 0 13 10 13 17s-6 12-13 12-13-5-13-12 6-17 13-17z" fill="#e3bb94"/></g><path d="M25 36c1-4 3-6 5-7" stroke="#fff" stroke-width="2.200" stroke-linecap="round" fill="none" opacity=".7"/></svg>'); // prettier-ignore
  // what one eats of a plant: painted from its own model – else its photo
  function ernte(p) {
    if (p === 'ei') return { bild: EIER, rund: false };
    if (!p) return null;
    const s = safe(() => GPERNTE.sorte(p), ''),
      q = s && GPERNTE.SORTEN[s],
      u = q ? GGERNTEBILD.bildchen(q.ding, { k: 1 }) : '';
    if (u) return { bild: kurz(u), rund: false };
    const f = pflanze(p.id);
    return f ? { bild: f, rund: true } : null;
  }
  // ---------------- a net as a flat picture ----------------
  function flaechen(pos, col, idx, { az = 0.9, el = 0.32, px = 112, rand = 5 } = {}) {
    const n = pos.length / 3,
      ca = Math.cos(az),
      sa = Math.sin(az),
      ce = Math.cos(el),
      se = Math.sin(el),
      X = new Float32Array(n),
      Y = new Float32Array(n),
      T = new Float32Array(n);
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3] * ca + pos[i * 3 + 2] * sa,
        z = -pos[i * 3] * sa + pos[i * 3 + 2] * ca,
        y = pos[i * 3 + 1];
      X[i] = x;
      Y[i] = -(y * ce - z * se);
      T[i] = y * se + z * ce;
      a = Math.min(a, X[i]);
      b = Math.max(b, X[i]);
      c = Math.min(c, Y[i]);
      d = Math.max(d, Y[i]);
    }
    const m = (px - rand * 2) / Math.max(b - a, d - c, 1e-6),
      ox = px / 2 - ((a + b) / 2) * m,
      oy = px / 2 - ((c + d) / 2) * m,
      L = [],
      s = v =>
        Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
    for (let t = 0; t < idx.length; t += 3) {
      const [i, j, k] = [idx[t], idx[t + 1], idx[t + 2]],
        ux = X[j] - X[i],
        uy = Y[j] - Y[i],
        uz = T[j] - T[i],
        vx = X[k] - X[i],
        vy = Y[k] - Y[i],
        vz = T[k] - T[i],
        // the face's own direction, towards the eye: light from the upper left and from the front
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx,
        l = Math.hypot(nx, ny, nz);
      if (!l) continue;
      const v = nz > 0 ? -1 : 1, // (seen from behind: turned, fur and feathers have only one side)
        h = 0.5 + 0.72 * Math.max(0, (v * (-0.42 * nx - 0.68 * ny - 0.58 * nz)) / l),
        f = [0, 1, 2].map(q => ((col[i * 3 + q] + col[j * 3 + q] + col[k * 3 + q]) / 3) * h * 1.15);
      L.push([
        T[i] + T[j] + T[k],
        ox + X[i] * m,
        oy + Y[i] * m,
        ox + X[j] * m,
        oy + Y[j] * m,
        ox + X[k] * m,
        oy + Y[k] * m,
        `rgb(${s(f[0])},${s(f[1])},${s(f[2])})`,
      ]);
    }
    return L.sort((p, q) => p[0] - q[0]);
  }
  // ---------------- the larger animals, from their bodies ----------------
  // body, seen from the side (0 the nose towards us, 1.57 to the right), a little from above
  const KOERPER = {
    igel: ['igel', 1.05, 0.3],
    rotkehlchen: ['rotkehlchen', 0.95, 0.12],
    amsel: ['amsel', 1.1, 0.14],
    kohlmeise: ['kohlmeise', 0.95, 0.14],
    blaumeise: ['blaumeise', 0.95, 0.14],
    haussperling: ['haussperling', 1.0, 0.14],
    bachstelze: ['bachstelze', 1.15, 0.12],
    eichhoernchen: ['eichhoernchen', 1.1, 0.12],
    maus: ['maus', 1.1, 0.25],
    frosch: ['frosch', 0.75, 0.42],
    kroete: ['kroete', 0.75, 0.42],
    molch: ['molch', 0.95, 0.75],
    eidechse: ['eidechse', 0.95, 0.75],
    blindschleiche: ['blindschleiche', 0.9, 0.85],
    schnecke: ['schnecke', 1.2, 0.2],
    fledermaus: ['fledermaus', 0.35, 0.95],
  };
  // whom a name means: first word that fits
  const WER = [
    [/rotschwanz/, 'rotschwanz'],
    [/stieglitz|distelfink/, 'stieglitz'],
    [/ohrwurm|ohrw(ue|ü)rm/, 'ohrwurm'],
    [/schlupfw/, 'schlupfwespe'],
    [/aurorafalter/, 'aurorafalter'],
    [/^cfalter|c-falter/, 'cfalter'],
    [/pelzbiene/, 'pelzbiene'],
    [/igel/, 'igel'],
    [/rotkehl/, 'rotkehlchen'],
    [/blaumeise/, 'blaumeise'],
    [/meise/, 'kohlmeise'],
    [/amsel|drossel/, 'amsel'],
    [/sperling|spatz/, 'haussperling'],
    [/bachstelze/, 'bachstelze'],
    [/eich(h|hoe|hö)rn/, 'eichhoernchen'],
    [/fleder/, 'fledermaus'],
    [/maus/, 'maus'],
    [/kr(oe|ö)te/, 'kroete'],
    [/molch/, 'molch'],
    [/frosch/, 'frosch'],
    [/blindschl/, 'blindschleiche'],
    [/eidechse/, 'eidechse'],
    [/schnecke/, 'schnecke'],
    [/hummel/, 'hummel'],
    [/honigbiene|^biene$/, 'honigbiene'],
    [/mauerbiene/, 'mauerbiene'],
    [/holzbiene/, 'holzbiene'],
    [/sandbiene|wildbiene|biene/, 'sandbiene'],
    [/schwebflieg/, 'schwebfliege'],
    [/florflieg/, 'florfliege'],
    [/marienk/, 'marienkaefer'],
    [/laufk|gold(laeufer|läufer)|k(ae|ä)fer/, 'laufkaefer'],
    [/zitronenf/, 'zitronenfalter'],
    [/pfauenaug/, 'pfauenauge'],
    [/fuchs/, 'fuchs'],
    [/schwalbenschw/, 'schwalbenschwanz'],
    [/bl(ae|ä)uling/, 'blaeuling'],
    [/gl(ue|ü)hw|leucht/, 'gluehwuermchen'],
    [/falter|schmetterling|admiral/, 'pfauenauge'],
    [/wurm(?!farn)|wuermer|würmer/, 'regenwurm'],
    [/libelle/, 'libelle'],
    [/spinne/, 'spinne'],
    [/zaunk|specht|kleiber|finke?|vogel|voegel|vögel|star\b|schwanz/, 'vogel'],
  ];
  function wer(id, name) {
    for (const t of [String(id || '').toLowerCase(), String(name || '').toLowerCase()])
      for (const [re, k] of WER) if (re.test(t)) return k;
    return 'blatt';
  }
  const FERTIG = new Map(),
    WARTET = [];
  let laeuft = false;
  // one animal: its body in its resting pose, painted once
  function male(k) {
    const K = window.GTKOERPER,
      [art, az, el] = KOERPER[k];
    if (!K || !K.arten.includes(art)) return '';
    const A = K.make(art, {}),
      M = A.mesh;
    A.g.updateMatrixWorld(true);
    M.skeleton.update();
    const G = M.geometry,
      n = G.attributes.position.count,
      pos = new Float32Array(n * 3),
      v = M.position.clone();
    for (let i = 0; i < n; i++) {
      M.getVertexPosition(i, v);
      pos[i * 3] = v.x;
      pos[i * 3 + 1] = v.y;
      pos[i * 3 + 2] = v.z;
    }
    const L = flaechen(pos, G.attributes.color.array, G.index.array, { az, el, px: 128 });
    A.dispose();
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    if (!x) return '';
    x.lineWidth = 0.8;
    for (const q of L) {
      x.fillStyle = x.strokeStyle = q[7];
      x.beginPath();
      x.moveTo(q[1], q[2]);
      x.lineTo(q[3], q[4]);
      x.lineTo(q[5], q[6]);
      x.closePath();
      x.fill();
      x.stroke();
    }
    return kurz(cv.toDataURL('image/png'));
  }
  function naechstes() {
    const k = WARTET.shift();
    if (!k) return void (laeuft = false);
    const u = safe(() => male(k), '') || '';
    FERTIG.set(k, u);
    for (const e of document.querySelectorAll(`[data-tierbild="${k}"]`))
      e.innerHTML = u ? `<img alt="" src="${u}">` : insekt('blatt');
    setTimeout(naechstes, 30);
  }
  function tier(id, name) {
    const k = wer(id, name);
    if (!KOERPER[k]) return `<span class="gg-wald-tier">${insekt(k)}</span>`;
    const u = FERTIG.get(k);
    if (u !== undefined) return `<span class="gg-wald-tier">${u ? `<img alt="" src="${u}">` : insekt('blatt')}</span>`;
    if (!WARTET.includes(k)) WARTET.push(k);
    if (!laeuft) {
      laeuft = true;
      setTimeout(naechstes, 40);
    }
    return `<span class="gg-wald-tier" data-tierbild="${k}"></span>`;
  }
  // ---------------- the smallest, drawn: seen from above, the head at the top ----------------
  const beine = (w, y, f = '#2b241e') =>
      `<path d="M-2 ${y - 5}L${-w} ${y - 11}M2 ${y - 5}L${w} ${y - 11}M-2 ${y}L${-w - 1} ${y + 1}M2 ${y}L${w + 1} ${y + 1}M-2 ${y + 4}L${-w} ${y + 12}M2 ${y + 4}L${w} ${y + 12}" stroke="${f}" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,
    fuehler = (y, w = 6, f = '#2b241e') =>
      `<path d="M-1.6 ${y}q-2 -5 ${-w} -7M1.6 ${y}q2 -5 ${w} -7" stroke="${f}" stroke-width="1.1" stroke-linecap="round" fill="none"/>`,
    glas = (x, y, a, b, dreh, f = '#dfe9ee') =>
      [-1, 1]
        .map(
          s =>
            `<ellipse cx="${s * x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${s * dreh} ${s * x} ${y})" fill="${f}" fill-opacity=".72" stroke="#7f8f96" stroke-width=".7"/>`
        )
        .join('');
  // a bee: fur on the thorax, the abdomen in rings
  function biene({
    dick = 7,
    lang = 13,
    brust = '#8a6a3a',
    leib = '#5a3f22',
    ringe = '#d9a441',
    n = 4,
    kopf = '#2b2119',
    pelz = 0,
    ende = '',
  }) {
    let s = glas(11, -5, 10, 4.2, -24) + glas(9, 2, 7, 3.2, 14) + beine(dick + 5, -2);
    s += `<ellipse cx="0" cy="${6 + lang * 0.42}" rx="${dick}" ry="${lang}" fill="${leib}"/>`;
    for (let i = 0; i < n; i++) {
      const y = 1.5 + (i * lang * 1.75) / n,
        k = Math.sqrt(Math.max(0.1, 1 - Math.pow((y - 6 - lang * 0.42) / lang, 2)));
      s += `<path d="M${(-dick * k).toFixed(1)} ${y.toFixed(1)}q${(dick * k).toFixed(1)} 3.4 ${(dick * k * 2).toFixed(1)} 0" stroke="${ringe}" stroke-width="${pelz ? 3.6 : 2.3}" fill="none"/>`;
    }
    if (ende)
      s += `<ellipse cx="0" cy="${(3 + lang * 1.32).toFixed(1)}" rx="${(dick * 0.66).toFixed(1)}" ry="${(lang * 0.27).toFixed(1)}" fill="${ende}"/>`;
    s += `<circle cy="-6" r="${dick * 0.92}" fill="${brust}"/>`;
    if (pelz) {
      let p = '';
      for (let i = 0; i < 26; i++) {
        const a = i * 0.2417 * 2 * Math.PI * 0.62;
        p += `M${(Math.cos(a) * dick * 0.7).toFixed(1)} ${(-6 + Math.sin(a) * dick * 0.7).toFixed(1)}l${(Math.cos(a) * 2.6).toFixed(1)} ${(Math.sin(a) * 2.6).toFixed(1)}`;
      }
      s += `<path d="${p}" stroke="${brust}" stroke-width="1.1" stroke-linecap="round"/>`;
    }
    return (
      s +
      `<ellipse cy="${-7 - dick * 1.25}" rx="${dick * 0.62}" ry="${dick * 0.48}" fill="${kopf}"/>` +
      fuehler(-8 - dick * 1.6)
    );
  }
  function falter({ f, rand, punkt = '', unten = f, leib = '#4a3a2c', spitz = false, tip = '', flecken = '' }) {
    let s = '';
    for (const v of [-1, 1]) {
      s += `<path d="M0 -2C${v * 6} ${spitz ? -24 : -22} ${v * 22} ${spitz ? -27 : -22} ${v * 25} ${spitz ? -19 : -13}C${v * 25} -4 ${v * 13} 2 0 2z" fill="${f}" stroke="${rand}" stroke-width="1.5"/>`;
      s += `<path d="M0 1C${v * 11} 1 ${v * 20} 5 ${v * 18} 14C${v * 15} 24 ${v * 4} 22 0 8z" fill="${unten}" stroke="${rand}" stroke-width="1.4"/>`;
      if (punkt)
        s += `<circle cx="${v * 17}" cy="-14" r="4" fill="${punkt}"/><circle cx="${v * 16.4}" cy="-13.6" r="2" fill="#2a2330"/><circle cx="${v * 12}" cy="13" r="3.6" fill="${punkt}"/><circle cx="${v * 12}" cy="13" r="1.8" fill="#2a2330"/>`;
      else if (tip)
        s += `<path d="M${v * 13} -22.500C${v * 21} -24 ${v * 25} -19 ${v * 24.5} -12C${v * 20} -12.500 ${v * 15} -16 ${v * 13} -22.500z" fill="${tip}"/><circle cx="${v * 11}" cy="-12" r="1.300" fill="#3a3a34"/>`;
      else if (flecken)
        s += [[8, -14], [14, -17], [19, -13], [13, -9], [6, -7], [9, 7], [14, 11], [8, 15]].map(([x, y]) => `<circle cx="${v * x}" cy="${y}" r="1.900" fill="${flecken}"/>`).join(''); // prettier-ignore
      else if (spitz)
        s += `<circle cx="${v * 13}" cy="-10" r="1.5" fill="#d98a2b"/><circle cx="${v * 10}" cy="9" r="1.5" fill="#d98a2b"/>`;
    }
    return (
      s +
      `<path d="M0 -10V14" stroke="${leib}" stroke-width="3.4" stroke-linecap="round"/><path d="M-1 -11Q-3 -19 -7 -22M1 -11Q3 -19 7 -22" stroke="${leib}" stroke-width="1" fill="none"/>`
    );
  }
  // a small bird from the side
  const piep = ({ ruecken, brust, kopf, fluegel, schwanz, gesicht = '', binde = '' }) =>
    `<path d="M-12 5L-27 13L-24.500 17L-8 12z" fill="${schwanz}"/><path d="M1 13L0 21M6 12L6.500 20" stroke="#5a4636" stroke-width="1.400" stroke-linecap="round"/><path d="M-15 8C-14 -4 -3 -13 7 -13C14 -12 16 -6 15 0C13 10 5 15.500 -4 15C-11 14.500 -15 12 -15 8z" fill="${brust}"/><path d="M-15 8C-14 -4 -3 -13 7 -13C6 -4 -3 5 -15 8z" fill="${ruecken}"/><circle cx="9" cy="-11" r="8.200" fill="${kopf}"/>${gesicht}<path d="M-16 9C-11 -3 0 -7 7 -3C4 5 -5 11 -16 9z" fill="${fluegel}"/>${binde ? `<path d="M-8 5C-4 0 0 -2 5 -2.500" stroke="${binde}" stroke-width="3.400" fill="none"/>` : ''}<path d="M16.200 -13L23.500 -10.500L16.200 -8.600z" fill="#4a4038"/><circle cx="11.600" cy="-12.600" r="1.500" fill="#15110e"/><circle cx="12.100" cy="-13.100" r=".5" fill="#fff"/>`;
  const KLEIN = {
    rotschwanz: () =>
      piep({
        ruecken: '#84909c',
        brust: '#dc7a30',
        kopf: '#84909c',
        fluegel: '#6e5c4c',
        schwanz: '#c4581f',
        gesicht:
          '<path d="M4 -5.500C7 -2 14 -2.500 17 -8L17 -12.500C13 -14.500 8 -13 5 -10z" fill="#221e1b"/><path d="M8 -18.800C12.500 -19.500 16 -17 17 -13C14 -15 11 -15.500 7.500 -15.500z" fill="#f3efe6"/>',
      }),
    stieglitz: () =>
      piep({
        ruecken: '#a87a50',
        brust: '#f0e7d9',
        kopf: '#f6f1e6',
        fluegel: '#25211e',
        schwanz: '#25211e',
        binde: '#f0c92e',
        gesicht:
          '<path d="M1.500 -8C1 -15 5 -20 10 -19.200C7.500 -16 6 -12 6.500 -5C4 -4 2 -5.500 1.500 -8z" fill="#25211e"/><path d="M9 -4C7.500 -9 8 -16 12 -18.500C15.500 -17.500 17.500 -14.500 17.200 -10.500C16 -6 12.500 -3 9 -4z" fill="#c9332a"/>',
      }),
    ohrwurm: () =>
      beine(9, -7, '#7a5227') +
      fuehler(-21, 11, '#6e4522') +
      '<path d="M-2 19C-9 21 -8 29 -1.500 28M2 19C9 21 8 29 1.500 28" stroke="#8a5526" stroke-width="2.400" stroke-linecap="round" fill="none"/><ellipse cy="8" rx="5.800" ry="12.500" fill="#5e3219"/><path d="M-5 2q5 2.400 10 0M-5.600 7q5.600 2.400 11.200 0M-5.200 12q5.200 2.400 10.400 0M-4 17q4 1.800 8 0" stroke="#8c5a33" stroke-width="1.100" fill="none"/><ellipse cy="-8" rx="5.400" ry="7.500" fill="#a06a35"/><path d="M0 -14V-1" stroke="#6e4522" stroke-width="1"/><ellipse cy="-15" rx="4.600" ry="2.800" fill="#7b4a22"/><circle cy="-20" r="3.800" fill="#4c2814"/>',
    schlupfwespe: () =>
      glas(10, -7, 10, 3.6, -20) +
      glas(8, -1, 7, 2.8, 12) +
      beine(11, -5, '#c2702c') +
      fuehler(-20, 12, '#2a241f') +
      '<path d="M0 18V28" stroke="#2a241f" stroke-width="1" stroke-linecap="round"/><path d="M0 -3V4" stroke="#2a241f" stroke-width="1.800"/><ellipse cy="11" rx="3.200" ry="8.500" fill="#b04e20"/><path d="M-3 9q3 1.500 6 0M-2.800 14q2.800 1.500 5.600 0" stroke="#2a241f" stroke-width="1.300" fill="none"/><ellipse cy="-9" rx="4" ry="6.500" fill="#26211d"/><circle cy="-17.500" r="3.700" fill="#26211d"/>',
    aurorafalter: () => falter({ f: '#f8f5ea', unten: '#eaeedb', rand: '#a8a792', tip: '#ee8a2a', leib: '#5a594f' }),
    cfalter: () => falter({ f: '#e18a34', unten: '#cc772b', rand: '#5a3a20', flecken: '#4a2f1b' }),
    pelzbiene: () =>
      biene({ dick: 8.6, lang: 10.5, brust: '#a08c68', leib: '#4a3c2c', ringe: '#b3a07c', n: 3, pelz: 1 }),
    hummel: () =>
      biene({
        dick: 10,
        lang: 13.5,
        brust: '#2c2622',
        leib: '#2c2622',
        ringe: '#e0a62c',
        n: 2,
        pelz: 1,
        ende: '#f3efe4',
      }),
    honigbiene: () => biene({ dick: 6.6, lang: 13.5, brust: '#9a7440', leib: '#4c3520', ringe: '#cf9a45', n: 5 }),
    mauerbiene: () =>
      biene({ dick: 7, lang: 11.5, brust: '#7d5531', leib: '#5b3520', ringe: '#c4622c', n: 3, pelz: 1 }),
    sandbiene: () => biene({ dick: 6, lang: 11.5, brust: '#a77a45', leib: '#33271f', ringe: '#e6d9bf', n: 4 }),
    holzbiene: () => biene({ dick: 9, lang: 14, brust: '#23212b', leib: '#1d1c26', ringe: '#33304a', n: 3 }),
    schwebfliege: () =>
      glas(12, -3, 12, 4.4, 18) +
      beine(9, -2, '#5a4326') +
      '<ellipse cy="11" rx="5.6" ry="13" fill="#2b2620"/><path d="M-5 4q5 3 10 0M-5.6 10q5.600 3 11.200 0M-5 16q5 3 10 0M-3 21q3 2 6 0" stroke="#e8b62f" stroke-width="3.2" fill="none"/><circle cy="-6" r="6" fill="#5b5340"/><ellipse cx="-3.300" cy="-14" rx="3.600" ry="4" fill="#8a3b2c"/><ellipse cx="3.300" cy="-14" rx="3.600" ry="4" fill="#8a3b2c"/>',
    florfliege: () =>
      glas(9, 5, 7, 20, 14, '#dff0d6') +
      '<path d="M0 -10V17" stroke="#7fae4e" stroke-width="4" stroke-linecap="round"/><circle cy="-14" r="3.600" fill="#8fbf5a"/><circle cx="-2.400" cy="-15" r="1.500" fill="#c9962b"/><circle cx="2.400" cy="-15" r="1.500" fill="#c9962b"/>' +
      fuehler(-17, 11, '#6d9443'),
    marienkaefer: () =>
      beine(13, 2) +
      fuehler(-15, 5) +
      '<ellipse cy="-11" rx="8" ry="6" fill="#231f1d"/><circle cx="-4.600" cy="-12" r="1.900" fill="#f3efe4"/><circle cx="4.600" cy="-12" r="1.900" fill="#f3efe4"/><ellipse cy="4" rx="13" ry="14" fill="#c8352a"/><path d="M0 -10V18" stroke="#231f1d" stroke-width="1.300"/><g fill="#231f1d"><circle cx="0" cy="-7" r="2.600"/><circle cx="-7" cy="-1" r="2.500"/><circle cx="7" cy="-1" r="2.500"/><circle cx="-7.500" cy="8" r="2.500"/><circle cx="7.500" cy="8" r="2.500"/><circle cx="-3.600" cy="13" r="2"/><circle cx="3.600" cy="13" r="2"/></g><path d="M-9 0Q-7 -7 -3 -8" stroke="#f2b7a8" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".7"/>',
    laufkaefer: () =>
      beine(13, 0, '#3a2c22') +
      fuehler(-19, 9) +
      '<ellipse cy="-17" rx="4.400" ry="4.600" fill="#2f3a30"/><ellipse cy="-9.500" rx="6.600" ry="5.600" fill="#4a6b45"/><ellipse cy="8" rx="8.600" ry="14" fill="#557f49"/><path d="M0 -5V21M-3 -4Q-4 8 -3 20M3 -4Q4 8 3 20" stroke="#34502f" stroke-width="1" fill="none"/><path d="M-6 0Q-7 8 -5 15" stroke="#c9d88a" stroke-width="1.500" stroke-linecap="round" fill="none" opacity=".7"/>',
    zitronenfalter: () => falter({ f: '#ead94a', unten: '#e4d244', rand: '#c3b232', spitz: true, leib: '#7d7448' }),
    pfauenauge: () => falter({ f: '#b5402a', unten: '#a53a27', rand: '#4f3527', punkt: '#7f9fd6' }),
    fuchs: () => falter({ f: '#de7a2a', unten: '#cf6c26', rand: '#3a2a20' }),
    blaeuling: () => falter({ f: '#7fa3dc', unten: '#7398d4', rand: '#e9edf5', leib: '#4a4f66' }),
    // yellow with black borders, a blue band and the red eye on the hind wing, and its tails
    schwalbenschwanz: () =>
      [-1, 1]
        .map(
          v =>
            `<path d="M${v * 9} 17L${v * 12} 28L${v * 14.5} 16z" fill="#26211c"/><path d="M0 -2C${v * 5} -22 ${v * 20} -28 ${v * 26} -24C${v * 26} -12 ${v * 15} 1 0 2z" fill="#f0da6a" stroke="#26211c" stroke-width="1.4"/><path d="M${v * 26} -24C${v * 26} -13 ${v * 17} -2 ${v * 6} 1.500L${v * 9} -3C${v * 17} -7 ${v * 21} -14 ${v * 21.5} -24.500z" fill="#26211c"/><path d="M${v * 9} -17L${v * 12} -8M${v * 14} -21L${v * 17} -13" stroke="#26211c" stroke-width="2"/><path d="M0 1C${v * 9} 0 ${v * 19} 4 ${v * 18} 12C${v * 15} 21 ${v * 5} 21 0 9z" fill="#f0da6a" stroke="#26211c" stroke-width="1.400"/><path d="M${v * 17.5} 12Q${v * 13} 17 ${v * 6} 16" stroke="#4f78b8" stroke-width="3.400" fill="none"/><circle cx="${v * 5.5}" cy="15" r="2" fill="#c8452e"/>`
        )
        .join('') +
      '<path d="M0 -10V13" stroke="#2a241d" stroke-width="3.200" stroke-linecap="round"/><path d="M-1 -11Q-3 -19 -7 -22M1 -11Q3 -19 7 -22" stroke="#2a241d" stroke-width="1" fill="none"/>',
    // the female without wings, her light at the end
    gluehwuermchen: () =>
      '<circle cy="17" r="13" fill="#d8f27a" opacity=".35"/><circle cy="17" r="8" fill="#e6fa8c" opacity=".55"/>' +
      beine(8, -8, '#4a3a2c') +
      '<path d="M0 -15V17" stroke="#6b5140" stroke-width="11" stroke-linecap="round"/><path d="M-5 -9q5 2.400 10 0M-5.400 -4q5.400 2.400 10.800 0M-5.400 1q5.400 2.400 10.800 0M-5.200 6q5.200 2.400 10.400 0" stroke="#b98d6f" stroke-width="1.300" fill="none"/><path d="M-4.800 11.500h9.600M-4.400 16h8.800" stroke="#e4fb6e" stroke-width="3.600" stroke-linecap="round"/><ellipse cy="-17" rx="5" ry="4" fill="#4a382c"/>',
    regenwurm: () =>
      '<path d="M-20 8C-12 -6 -4 16 4 3S18 -12 21 -3" stroke="#a9695a" stroke-width="6.400" stroke-linecap="round" fill="none"/><path d="M-20 7C-12 -7 -4 15 4 2S18 -13 21 -4" stroke="#d59a8a" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M-3 7L2 5" stroke="#c98474" stroke-width="7.200"/>',
    libelle: () =>
      glas(13, -8, 13, 3.2, 8, '#d9ecf2') +
      glas(12, -1, 12, 3.4, -10, '#d9ecf2') +
      '<path d="M0 -4V25" stroke="#3a78a8" stroke-width="3.400" stroke-linecap="round"/><path d="M0 2V25" stroke="#1f3b52" stroke-width="3.400" stroke-dasharray="1 4" fill="none"/><circle cy="-8" r="4.600" fill="#3f6d52"/><circle cx="-2.800" cy="-14" r="3.200" fill="#36617f"/><circle cx="2.800" cy="-14" r="3.200" fill="#36617f"/>',
    spinne: () =>
      '<path d="M-3 -4Q-15 -16 -20 -8M3 -4Q15 -16 20 -8M-3 -2Q-14 -6 -22 2M3 -2Q14 -6 22 2M-3 0Q-13 6 -18 14M3 0Q13 6 18 14M-2 2Q-8 14 -9 21M2 2Q8 14 9 21" stroke="#5a4634" stroke-width="1.500" stroke-linecap="round" fill="none"/><ellipse cy="8" rx="8" ry="9.500" fill="#8a6a48"/><path d="M0 1V15M-4 5H4M-3 10H3" stroke="#e9dcc2" stroke-width="1.600" stroke-linecap="round"/><ellipse cy="-4" rx="4.600" ry="4.600" fill="#6b5138"/>',
    vogel: () =>
      '<path d="M-19 5C-13 -9 4 -17 13 -9C20 -7 17 -2 13 0C9 11 -6 13 -14 9L-24 13z" fill="#7a6650"/><path d="M-15 6C-7 -2 3 -4 9 1C3 8 -8 10 -15 6z" fill="#5d4c3b"/><path d="M15 -7L23 -5.500L15 -3z" fill="#c98a2f"/><circle cx="11" cy="-6.500" r="1.500" fill="#1d1712"/><path d="M-1 11V18M4 10V17" stroke="#6b4e34" stroke-width="1.400"/>',
    blatt: () =>
      '<path d="M-14 14C-16 -6 0 -18 17 -17C18 1 6 16 -14 14z" fill="#7f9f5a"/><path d="M-14 14C-4 6 6 -4 17 -17M-6 8L-7 -3M1 2L1 -8M-1 6L9 5M7 -3L14 -4" stroke="#55733a" stroke-width="1.500" stroke-linecap="round" fill="none"/>',
  };
  const insekt = art => `<svg viewBox="-28 -30 56 60" aria-hidden="true">${(KLEIN[art] || KLEIN.blatt)()}</svg>`;
  return { pflanze, gilde, bau, ernte, tier, insekt, flaechen, wer, KOERPER, KLEIN, esc, FERTIG };
})();
window.GGWALDBILD = GGWALDBILD;
