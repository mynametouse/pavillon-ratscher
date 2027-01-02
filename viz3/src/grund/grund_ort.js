// ===================== planer: the packet of a property as the site the 3D program knows (ortVon, pure) ==============// The program (garden/, gplan/, gbau/ …) was written for one garden and reads it from window.SITE. planer/laden.js puts ortVon(packet) there before the program starts:
//   garden   the border                 trees   [x, y, RADIUS of the crown, height, kind] – those of the property first, then those around it (garden/trees.js)
//   neigh, bld, garage                  none: buildings come from the packet (grund/welt)           path   the track of the other garden, out of sight
//   zaeune   the fences of today: { id, kind: 'mesh' | 'wood', pts, gate } (garden/fences.js; gate: metres along the line to the middle of its gate)
//   haeuser  { key, name, g, h, gen, foot, nachbar } as the adviser takes buildings (gplan/gplan.js site()): the property's own and the neighbours' near its border
//   wege     the lines of its ways          wasser(x, y)   metres to the nearest bank (0: in the water)
//   start    where the visitor stands first: { pos, yaw (degrees, 0 north, clockwise), weit: how far the view goes (m) }
//   ankunft  how one comes in: { vor: a step outside, tor: the gate, weg: the line one follows from there }
//   mitte, umkreis   the middle of the property and how far from it one may walk (m)
//   baumVon  for each tree the id of its thing in the packet (null: one of the surroundings)
const ART = {
  apfel: 'apple', birne: 'cherry', kirsche: 'cherry', pflaume: 'cherry', zwetschge: 'cherry', quitte: 'apple', mirabelle: 'cherry',
  erle: 'alder', weide: 'willow', birke: 'birke', esche: 'ash', eiche: 'oakA', buche: 'oakB', hainbuche: 'oakB', linde: 'oakB', ahorn: 'oakB', kastanie: 'oakA', walnuss: 'oakB',
  pappel: 'aspen', espe: 'aspen', kiefer: 'pine', fichte: 'pine', tanne: 'pine', laerche: 'pine', douglasie: 'pine',
}; // prettier-ignore
export const baumArt = (art, r, h) =>
  ART[String(art || '').toLowerCase()] ||
  (r >= 4.5 ? 'oakA' : h <= 6 ? 'cherry' : r < 2.2 && h > 10 ? 'birke' : 'oakB');
const WEIT = 1e5;
// ---------------- where to begin: at one end of the longest free view through the garden, looking along it ----------------
const drin = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
      c = !c;
  return c;
};
const zurKante = (P, x, y, zu = true) => {
  let m = Infinity;
  for (let i = zu ? 0 : 1; i < P.length; i++) {
    const a = P[(i + P.length - 1) % P.length],
      b = P[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
  }
  return m;
};
// room for a person at a place: off the border, the walls, trunks, hedges and the water
function freiVon(p) {
  const P = p.grenze,
    haus = p.bestand.filter(d => d.typ === 'haus').map(d => d.grundriss),
    nass = p.bestand.filter(d => d.typ === 'wasser' && d.umriss).map(d => d.umriss),
    voll = p.bestand.filter(d => d.typ === 'baum' || d.typ === 'strauch'),
    band = p.bestand.filter(d => d.typ === 'hecke' || d.typ === 'mauer' || (d.typ === 'wasser' && d.linie));
  return (x, y, r) =>
    drin(P, x, y) &&
    zurKante(P, x, y) > r &&
    [...haus, ...nass].every(H => !drin(H, x, y) && zurKante(H, x, y) > r) &&
    voll.every(d => Math.hypot(d.x - x, d.y - y) > (d.typ === 'strauch' ? d.krone / 2 : 0.4) + r) &&
    band.every(d => zurKante(d.linie, x, y, false) > (d.breite || 0.6) / 2 + r);
}
const strahl = w => [Math.sin((w * Math.PI) / 180), Math.cos((w * Math.PI) / 180)];
export function startVon(p) {
  const P = p.grenze,
    frei = freiVon(p),
    X = P.map(q => q[0]),
    Y = P.map(q => q[1]),
    [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
    s = Math.max(1.5, Math.sqrt(((x1 - x0) * (y1 - y0)) / 260)),
    K = [];
  for (let y = y0 + s / 2; y < y1; y += s) for (let x = x0 + s / 2; x < x1; x += s) if (frei(x, y, 1.2)) K.push([x, y]);
  let best = null;
  for (const [x, y] of K)
    for (let w = 0; w < 360; w += 15) {
      const [sx, sy] = strahl(w);
      let d = 1;
      while (d < 45 && frei(x + sx * d, y + sy * d, 0.3)) d++;
      if (!best || d > best.weit) best = { pos: paar([x, y]), yaw: w, weit: d };
    }
  return best || { pos: [P[0][0], P[0][1]], yaw: 0, weit: 0 };
}
// ---------------- lines ----------------
const r2 = v => Math.round(v * 100) / 100;
export const paar = p => [r2(p[0]), r2(p[1])];
// which way round an outline is drawn: 1 against the clock, −1 with it (GBFORM.inhalt only says how large it is). What lies outside of the side a → b: [b.y − a.y, a.x − b.x] · that
export const drehsinn = P =>
  P.reduce((s, a, i) => {
    const b = P[(i + 1) % P.length];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0) < 0
    ? -1
    : 1;
// the nearest place on a line (zu: closed)
export const naechste = (p, L, zu) => {
  let m = { d: Infinity, q: null };
  for (let i = zu ? 0 : 1; i < L.length; i++) {
    const a = L[(i + L.length - 1) % L.length],
      b = L[i],
      ux = b[0] - a[0],
      uy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1))),
      q = [a[0] + ux * t, a[1] + uy * t],
      d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < m.d) m = { d, q };
  }
  return m;
};
// a point every s metres along a line
export function schritte(L, s) {
  const out = [];
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / s));
    for (let k = 0; k < n; k++)
      out.push([a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n]);
  }
  return out;
}
const kasten = P => {
  const X = P.map(q => q[0]),
    Y = P.map(q => q[1]);
  return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
};
// ---------------- the street, the gate and the way in ----------------
// the nearest way of the surroundings, a point every 8 m, as far as it lies near
export function strasseVon(p) {
  const K = kasten(p.grenze),
    m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
    W = ((p.umgebung && p.umgebung.wege) || [])
      .filter(w => w.linie && w.linie.length > 1)
      .map(w => ({ w, d: naechste(m, w.linie).d }))
      .sort((a, b) => a.d - b.d);
  return W.length
    ? schritte(W[0].w.linie, 8)
        .filter(q => q[0] > K[0] - 40 && q[0] < K[1] + 40 && q[1] > K[2] - 40 && q[1] < K[3] + 40)
        .map(paar)
    : [];
}
// the gate: that of a fence, else the one the packet knows, else where a way of the garden meets the border, else the place of the border nearest to the street
export function torVon(p, S, strasse = strasseVon(p)) {
  const P = p.grenze;
  let tor = null;
  for (const z of S.zaeune)
    if (!tor && z.gate != null) {
      let s = z.gate;
      for (let i = 1; i < z.pts.length && !tor; i++) {
        const [a, b] = [z.pts[i - 1], z.pts[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s <= l) tor = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l];
        s -= l;
      }
    }
  if (!tor && p.tor) tor = p.tor;
  if (!tor)
    for (const L of S.wege) for (const q of [L[0], L[L.length - 1]]) if (!tor && naechste(q, P, true).d < 1.2) tor = q;
  if (!tor) {
    let m = Infinity;
    for (const q of schritte([...P, P[0]], 1)) {
      const d = strasse.length ? Math.min(...strasse.map(s => Math.hypot(s[0] - q[0], s[1] - q[1]))) : -q[1];
      if (d < m) ((m = d), (tor = q));
    }
  }
  return paar(naechste(tor, P, true).q);
}
// how one comes in: a step outside the gate, the gate, and on along the way that begins there – without one towards the longest free view from the gate
function ankunftVon(p, S) {
  const P = p.grenze,
    tor = torVon(p, S),
    frei = freiVon(p),
    lang = L => L.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0), 0);
  let vor = null,
    weg = null;
  for (let w = 0; w < 360; w += 15) {
    const [sx, sy] = strahl(w),
      q = [tor[0] + sx * 1.7, tor[1] + sy * 1.7],
      d = drin(P, ...q) ? -1 : zurKante(P, ...q);
    if (!vor || d > vor.d) vor = { d, q: paar(q) };
  }
  for (const L of S.wege)
    for (const M of [L, L.slice().reverse()])
      if (
        Math.hypot(M[0][0] - tor[0], M[0][1] - tor[1]) < 3 &&
        drin(P, ...M[M.length - 1]) &&
        lang([tor, ...M]) >= 8 &&
        (!weg || lang(M) > lang(weg))
      )
        weg = M.map(paar);
  if (!weg) {
    let best = null;
    for (let w = 0; w < 360; w += 7.5) {
      const [sx, sy] = strahl(w);
      let d = 1.5;
      while (d < 20 && frei(tor[0] + sx * d, tor[1] + sy * d, 0.3)) d += 0.5;
      if (d >= 9 && (!best || d > best.d)) best = { d, sx, sy };
    }
    if (best) weg = [1.5, best.d - 0.5].map(d => paar([tor[0] + best.sx * d, tor[1] + best.sy * d]));
  }
  if (!weg) {
    const { pos, yaw, weit } = S.start,
      [sx, sy] = strahl(yaw);
    weg = [pos, paar([pos[0] + sx * Math.max(1, weit - 1), pos[1] + sy * Math.max(1, weit - 1)])];
  }
  return { vor: vor.q, tor, weg };
}
// ---------------- the buildings, with a name for the adviser's sentences ----------------
const HAUS = {
  wohnhaus: ['Haus', 'n', 'des Hauses'], haus: ['Haus', 'n', 'des Hauses'], garage: ['Garage', 'f', 'der Garage'], schuppen: ['Schuppen', 'm', 'des Schuppens'],
  scheune: ['Scheune', 'f', 'der Scheune'], carport: ['Carport', 'm', 'des Carports'], gartenhaus: ['Gartenhaus', 'n', 'des Gartenhauses'], laube: ['Laube', 'f', 'der Laube'],
  gewaechshaus: ['Gewächshaus', 'n', 'des Gewächshauses'], anbau: ['Anbau', 'm', 'des Anbaus'], stall: ['Stall', 'm', 'des Stalls'], werkstatt: ['Werkstatt', 'f', 'der Werkstatt'],
}; // prettier-ignore
const NAH = 30; // a neighbour's house within this distance of the border stands in the shade map and in the view
// a name of one's own („Halle“, „Atelier“) brings its own article; one nobody can bend stands in quotes behind the building's word („der Garage „Omas Reich““)
const ARTIKEL = {
  f: /(halle|scheune|garage|laube|hütte|werkstatt|remise|sauna|kapelle|mühle|küche|bude|baracke|villa)$/i,
  n: /(haus|häuschen|gebäude|atelier|studio|büro|lager|zimmer|zelt|heim|dach)$/i,
  m: /(stall|schuppen|carport|bau|turm|pavillon|unterstand|keller|speicher|wagen|container|flügel|wintergarten|saal|raum)$/i,
};
function genannt(name, [wort, g, gen]) {
  if (!name || name === wort) return [wort, g, gen];
  const k = !/\s/.test(name) && ['f', 'n', 'm'].find(k => ARTIKEL[k].test(name));
  if (!k) return [`${wort} „${name}“`, g, `${gen} „${name}“`];
  return [name, k, (k === 'f' ? 'der ' : 'des ') + name + (k === 'f' ? '' : /haus$/i.test(name) ? 'es' : 's')];
}
function haeuserVon(p) {
  const eins = (d, key, nachbar) => {
    const [name, g, gen] = nachbar
      ? ['Nachbarhaus', 'n', 'des Nachbarhauses']
      : genannt(
          d.name,
          HAUS[String(d.funktion || (d.name ? '' : 'haus')).toLowerCase()] || ['Gebäude', 'n', 'des Gebäudes']
        );
    return {
      key,
      name,
      g,
      h: d.first || d.traufe || 4,
      gen,
      foot: d.grundriss.map(q => [q[0], q[1]]),
      nachbar,
    };
  };
  const nah = H => H.some(q => drin(p.grenze, ...q) || zurKante(p.grenze, ...q) < NAH);
  return [
    ...p.bestand.filter(d => d.typ === 'haus').map(d => eins(d, d.id, false)),
    ...((p.umgebung && p.umgebung.haeuser) || [])
      .map((d, i) => eins(d, 'nachbar' + (i + 1), true))
      .filter(h => nah(h.foot)),
  ];
}
const wasser = p => [...p.bestand.filter(d => d.typ === 'wasser'), ...((p.umgebung && p.umgebung.wasser) || [])];
function wasserVon(p, W = wasser(p)) {
  return (x, y) =>
    W.reduce(
      (m, d) =>
        Math.min(
          m,
          d.umriss
            ? drin(d.umriss, x, y)
              ? 0
              : zurKante(d.umriss, x, y)
            : Math.max(0, zurKante(d.linie, x, y, false) - (d.breite || 1) / 2)
        ),
      WEIT
    );
}
// does a brook, a ditch or a river run through the garden or along it? (a pond or a pool is none)
function amBach(p) {
  const d = wasserVon(p, wasser(p).filter(w => w.linie || /^(bach|graben|fluss|kanal)$/.test(w.art || ''))); // prettier-ignore
  return p.grenze.some((a, i) => {
    const b = p.grenze[(i + 1) % p.grenze.length],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    for (let k = 0; k < n; k++) if (d(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n) < 8) return true;
    return false;
  });
}
// what else is there today, for the plan one prints (gbau/gb_massblatt.js HEUTE): [{ art, name, linie, breite } | { art, name, umriss } | { x, y, r } a shrub]
// prettier-ignore
const NAME = {
  weg: 'Weg', hecke: 'Hecke', mauer: 'Mauer', zaun: 'Zaun', bach: 'Bach', graben: 'Graben', fluss: 'Fluss', teich: 'Teich', see: 'See', becken: 'Becken',
  terrasse: 'Terrasse', beet: 'Beet', rasen: 'Rasen', wiese: 'Wiese', hof: 'Hof', parkplatz: 'Stellplatz', sand: 'Sand',
};
export function heuteVon(p) {
  const L = [];
  for (const d of p.bestand) {
    const flaeche = d.typ === 'flaeche',
      art = flaeche ? (/terrasse|hof|parkplatz/.test(d.art) ? 'platten' : /sand/.test(d.art) ? 'weg' : 'gruen') : d.typ;
    if (d.typ === 'strauch') L.push({ x: d.x, y: d.y, r: d.krone / 2 });
    if (!/^(weg|hecke|mauer|zaun|wasser|flaeche)$/.test(d.typ) || !(d.linie || d.umriss)) continue;
    const e = { art, name: d.name || NAME[flaeche || d.typ === 'wasser' ? d.art : d.typ] || (d.typ === 'wasser' ? 'Wasser' : 'Fläche') }; // prettier-ignore
    L.push(d.umriss ? { ...e, umriss: d.umriss.map(paar) } : { ...e, linie: d.linie.map(paar), breite: d.breite || (d.typ === 'zaun' ? 0 : 0.6) }); // prettier-ignore
  }
  // (areas below, what runs along a line above them)
  return L.sort((a, b) => !!a.linie - !!b.linie);
}
export function ortVon(p) {
  const trees = [],
    baumVon = [];
  const dazu = (x, y, krone, hoehe, art, id) => {
    const r = krone / 2,
      h = hoehe || Math.min(18, Math.max(2.5, 2.2 + krone * 1.25));
    trees.push([x, y, r, h, baumArt(art, r, h)]);
    baumVon.push(id);
  };
  for (const d of p.bestand) if (d.typ === 'baum') dazu(d.x, d.y, d.krone, d.hoehe, d.art, d.id);
  for (const [x, y, krone, hoehe, art] of (p.umgebung && p.umgebung.baeume) || []) dazu(x, y, krone, hoehe, art, null);
  const K = kasten(p.grenze),
    mitte = paar([(K[0] + K[1]) / 2, (K[2] + K[3]) / 2]);
  const S = {
    garden: p.grenze.map(q => [q[0], q[1]]),
    trees,
    baumVon,
    haeuser: haeuserVon(p),
    wege: p.bestand.filter(d => d.typ === 'weg' && d.linie).map(d => d.linie.map(q => [q[0], q[1]])),
    wasser: wasserVon(p),
    amBach: amBach(p), // what belongs to a brook is only offered where one runs: gg/gg_szenen.js
    start: startVon(p),
    mitte,
    umkreis: Math.min(
      112,
      Math.max(60, Math.max(...p.grenze.map(q => Math.hypot(q[0] - mitte[0], q[1] - mitte[1]))) + 30)
    ),
    nurGarten: true, // no game around it: gg/gg_tageslicht.js
    jahreszeiten: { fruehling: [5, 1], herbst: [10, 18] }, // the fruit trees in blossom, the leaves golden and red: gg/gg_sonne.js
    kroneRuhig: true, // a wall's crown bridges a dip of the ground: gbau/gb_3d.js krone
    bodenGemalt: true, // what grund/welt/boden_bild.js paints round the property is meant for the eye close by as well (garden/env.js)
    wieseHoch: true, // a planned meadow is drier and taller than the lawn, also seen from above; ways mown through it stay lawn (garden/boden_echt.js)
    planAufGrund: true, // the plan from above lies on the land as it is, not on the level of 0: world/siteplan.js, world/plan_grund.js
    eigenHolz: false, // no forest and no saw of one's own: what things cost is what one buys (gbau/gb_liste.js eigenes)
    titel: String(p.name || 'Mein Garten'), // over what is printed (gbau/gb_blatt.js)
    bauamt: p.ort && p.ort.land === 'IT' ? 'deine Gemeinde' : 'dein Bauamt',
    kleingarten: p.kleingarten || null, // a plot in a colony of allotments, another law holds: gbau/gb_kleingarten.js
    heute: heuteVon(p),
    tempo: true, // the first picture waits only for what it shows (grund/tempo/an.js)
    lichtraum: false, // no light baked for one house and none for its rooms: no surface carries the lines for it (core/assets.js)
    pavillon: false, // … and no lamp is dimmed where the other garden's pavilion stands
    neigh: [],
    garage: null,
    path: [
      [-10, WEIT],
      [10, WEIT],
    ],
    bld: {},
    zaeune: p.bestand
      .filter(d => d.typ === 'zaun')
      .map(d => ({
        id: d.id,
        kind: /latte|holz|bretter|staket|jaeger/i.test(d.art || '') ? 'wood' : 'mesh',
        pts: d.linie.map(q => [q[0], q[1]]),
        gate: Number.isFinite(d.tor) ? d.tor : null,
      })),
  };
  S.ankunft = ankunftVon(p, S);
  return S;
}
