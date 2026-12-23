// natur-sinn: one planned thing looked over like a carpenter does – does every part hold on something, does the door open, does the gutter run off, is the hot
// pipe far enough from wood, are the steps ones a foot can take? Every finding: { k, lv 1 disturbs at once | 2 one notices | 3 a trifle, text, wo: [x, y, z], mass }
import { abstand, gruppen, kasten, koerper, kreuzt, nah, weite } from './form.mjs';
import { groesse, huelle, koerperVon } from './teile.mjs';
const de = (v, n = 1) => (+v).toFixed(n).replace('.', ','),
  cm = v => de(v * 100, v < 0.1 ? 1 : 0) + ' cm';
const mitte = b => [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2].map(v => Math.round(v * 100) / 100);
const quader = (x0, x1, y0, y1, z0, z1, dreh = null) => {
  // dreh: [cx, cy, angle] turned about an upright axis
  const v = (i, j, k) => {
      let x = i ? x1 : x0,
        y = j ? y1 : y0;
      if (dreh) {
        const [cx, cy, a] = dreh,
          c = Math.cos(a),
          s = Math.sin(a);
        [x, y] = [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
      }
      return [x, y, k ? z1 : z0];
    },
    T = [],
    f = (a, b, c, d) => T.push(...a, ...b, ...c, ...a, ...c, ...d);
  f(v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), v(1, 0, 0));
  f(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1));
  f(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
  f(v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0));
  f(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  f(v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1));
  return koerper(Float64Array.from(T), { konvex: true })[0];
};
// what is soft, small and loose: leaves, crumbs, shavings – a gap there is never seen
const WEICH =
    /blatt|laub|bluete|halm|stroh|gras|kraut|kraeuter|moos|lavendel|farn|blume|reisig|rose|margerite|pflanze|nadel|zweig|stiel|weg_lose|weg_mulch|mulch|sand|erde|^\s*fl_|glut|kohle|asche|flamme|wasser|w_damm|gel_/i,
  WEICH_TEIL =
    /Laub|Kräuter|Grün|Reisig|^Hecke$|Pflanze|Strauß|Blumen|Sand|Erde|Glut|Kohle|Feuer|Flamme|Wasser|Bewuchs|Eichenlaub/;
const weich = k => WEICH.test(k.p.m || '') || WEICH_TEIL.test(k.p.bt || '');
const nameVon = k => k.p.bt || String(k.p.m || 'Teil').replace(/^(i_|sp:|vsb:|weg_kante_)/, '');
// ---------------------------------------------------------------- does every part hold on something ----------------------------------------------------------------
// o: { haengt(k): it hangs on what is not here (a ceiling, a wall) }
export function schwebt(K, o = {}) {
  const tol = 0.012,
    G = gruppen(K, tol, k => k.box[4] <= 0.041 || (o.haengt ? o.haengt(k) : false)),
    out = [];
  for (const g of G) {
    if (g.boden) continue;
    const L = g.L.map(i => K[i]),
      b = huelle(L),
      gr = groesse(b),
      nurWeich = L.every(weich),
      drin = new Set(g.L);
    let d = 0.8,
      wer = null;
    for (let j = 0; j < K.length; j++) {
      if (drin.has(j) || !kreuzt(K[j].box, b, d)) continue;
      for (const k of L.length > 60 ? L.filter((_, i) => i % Math.ceil(L.length / 60) === 0) : L) {
        const e = weite(k, K[j], d);
        if (e < d) {
          d = e;
          wer = K[j];
        }
      }
    }
    if (L.every(k => k.p.t === 'plane')) continue; // a surface that is laid over the ground
    // how much one sees of it: a wide gap under something big most, a crumb never
    const lv = nurWeich
      ? d > 0.05 && gr > 0.12
        ? 3
        : 0
      : d >= 0.03 && gr >= 0.2
        ? 1
        : d >= 0.02 && gr >= 0.08
          ? 2
          : gr >= 0.04
            ? 3
            : 0;
    if (!lv) continue;
    if (lv > 1 && d < 0.045 && L.every(k => /Scheit|Brennholz|Holzkorb|Verandaschmuck/.test(k.p.bt || ''))) continue; // (in a stack of logs there are gaps)
    const N = [...new Set(L.map(nameVon))];
    out.push({
      k: 'schwebt',
      lv,
      text: `${N.slice(0, 3).join(', ')} ${d >= 0.79 ? 'hängt in der Luft' : `hält an nichts, ${cm(d)} Luft bis ${wer ? nameVon(wer) : 'zum nächsten Teil'}`} (${de(gr, 2)} m groß)`,
      wo: mitte(b),
      mass: d,
      gr,
      n: 1,
      teil: N[0],
      m: L[0].p.m,
    });
  }
  // many of the same kind: once
  const Z = new Map();
  for (const f of out) {
    const q = f.teil + '|' + f.m + '|' + f.lv;
    if (!Z.has(q)) Z.set(q, f);
    else {
      const e = Z.get(q);
      e.n++;
      if (f.mass * f.gr > e.mass * e.gr) Object.assign(e, { text: f.text, wo: f.wo, mass: f.mass, gr: f.gr });
    }
  }
  return [...Z.values()].map(f => (f.n > 1 ? { ...f, text: f.n + '× ' + f.text } : f));
}
// ---------------------------------------------------------------- doors ----------------------------------------------------------------
// the leaf swung in ten steps against everything but its own frame; the way in: 60 cm wide, up to 1,85 m high, 1,2 m before the door
const RAHMEN =
  /Türfutter|Fasche|Türschwelle|Türrahmen|Türblatt|Griff|Schließblech|Schwelle|Futter|Türschmuck|Trittstufe|Treppe|Schiene|Ladenschiene/;
export function tueren(B, K) {
  const out = [];
  for (const d of B.doors || []) {
    if (d.schiebt != null) continue;
    const aus = d.out !== false,
      s = aus ? 1 : -1;
    // the leaf from the hinge (x, y) along ±x
    const treffer = new Map();
    for (let g = 14; g <= 92; g += 13) {
      const a = (g * Math.PI) / 180,
        // (the first hand's breadth beside the hinge turns in its own frame)
        T = quader(
          d.x + (d.dir > 0 ? 0.12 : -d.w),
          d.x + (d.dir > 0 ? d.w : -0.12),
          d.y - 0.012,
          d.y + 0.012,
          d.z0 + 0.03,
          // (a leaf with a round top: only as high as it is as wide as the door)
          d.teile ? d.z0 + (d.z1 - d.z0) * 0.72 : d.z1 - 0.02,
          [d.x, d.y, d.dir * s * a]
        );
      for (const k of K) {
        if (treffer.has(k) || RAHMEN.test(k.p.bt || '') || !kreuzt(k.box, T.box, 0)) continue;
        if (nah(k, T, 0)) treffer.set(k, g);
      }
    }
    const L = [...treffer].filter(([k]) => !(weich(k) && groesse(k.box) < 0.3)).sort((a, b) => a[1] - b[1]);
    if (L.length)
      out.push({
        k: 'tuer',
        lv: L[0][1] < 70 ? 1 : 2,
        text: `Die Tür${B.doors.length > 1 ? ' ' + d.key : ''} schlägt nach ${Math.max(0, L[0][1] - 13)}° an: ${[...new Set(L.map(([k]) => nameVon(k)))].slice(0, 3).join(', ')}`,
        wo: [d.x + (d.dir * d.w) / 2, d.y + 0.3 * s, d.z0 + 1],
        mass: L[0][1],
      });
    // the way in and the way out, seen from the leaf's middle
    if (d.tor) continue;
    const m = d.x + (d.dir * d.w) / 2,
      br = Math.min(0.28, d.w / 2 - 0.05),
      // (one stoops as far as the door makes one, no further: a barrel's and a yurt's are low)
      kopfhoehe = Math.min(1.8, d.z1 - d.z0 - 0.1);
    const zw = B.doors.length > 1 && B.doors[1].dir !== B.doors[0].dir ? (B.doors[0].x + B.doors[1].x) / 2 : m;
    if (zw !== m && d !== B.doors[0]) continue;
    for (const [name, y0, y1] of [
      ['vor', d.y + 0.08, d.y + 1.1],
      ['hinter', d.y - 0.52, d.y - 0.12],
    ]) {
      const T = quader(zw - br, zw + br, y0, y1, d.z0 + 0.28, d.z0 + kopfhoehe),
        im = K.filter(k => !RAHMEN.test(k.p.bt || '') && !weich(k) && kreuzt(k.box, T.box, 0) && nah(k, T, 0)).filter(
          k => groesse(k.box) > 0.08
        );
      if (!im.length) continue;
      // how high it begins there – looked for slice by slice: a ring or a barrel goes all the way round, its box says nothing
      let u = 0.28;
      while (
        u < kopfhoehe - 0.04 &&
        !im.some(k => nah(k, quader(zw - br, zw + br, y0, y1, d.z0 + u, d.z0 + u + 0.06), 0))
      )
        u += 0.06;
      const kopf = u > 1.2;
      // half a metre beside it is enough to get in: a narrow place, no closed one
      let gasse = false;
      if (!kopf)
        for (let c = zw - d.w / 2 + 0.25; c <= zw + d.w / 2 - 0.25 + 1e-6; c += 0.03) {
          const G = quader(c - 0.25, c + 0.25, y0, y1, d.z0 + 0.28, d.z0 + kopfhoehe);
          if (!im.some(k => nah(k, G, 0))) gasse = true;
        }
      if (gasse) continue;
      out.push({
        k: 'durchgang',
        lv: kopf ? 2 : 1,
        text: `${kopf ? `Man stößt sich ${name} der Tür den Kopf (${cm(u)} über dem Boden)` : `Direkt ${name} der Tür steht etwas im Weg`}: ${[...new Set(im.map(nameVon))].slice(0, 3).join(', ')}`,
        wo: [zw, (y0 + y1) / 2, d.z0 + 1],
        mass: u,
      });
    }
  }
  return out;
}
// ---------------------------------------------------------------- gutters ----------------------------------------------------------------
export function rinnen(K) {
  // (one at a roof – not the chute the apples roll down)
  const R = K.filter(k => /Dachrinne|^Rinne/.test(k.p.bt || '') && groesse(k.box) > 0.5 && k.box[5] > 1.2),
    F = K.filter(k => /Fallrohr/.test(k.p.bt || '') || (/Regentonne/.test(k.p.bt || '') && k.p.m === 'zink')),
    T = K.filter(
      k =>
        (/Regentonne|Tank|Fass/.test(k.p.bt || '') && k.p.m !== 'zink') ||
        /Kiesbett|Kiesrand|Sickermulde/.test(k.p.bt || '')
    ),
    out = [];
  for (const r of R) {
    const f = F.filter(k => weite(k, r, 0.15) < 0.09);
    if (!f.length) {
      out.push({
        k: 'rinne',
        lv: 2,
        text: `Eine Dachrinne (${de(groesse(r.box), 1)} m) hat kein Fallrohr: das Wasser läuft über`,
        wo: mitte(r.box),
        mass: groesse(r.box),
      });
      continue;
    }
    // follow the pipe down: does it end above a barrel or at the ground?
    const L = new Set(f);
    for (let neu = true; neu;) {
      neu = false;
      for (const k of F)
        if (!L.has(k) && [...L].some(q => nah(q, k, 0.02))) {
          L.add(k);
          neu = true;
        }
    }
    const u = Math.min(...[...L].map(k => k.box[4])),
      q = [...L].find(k => k.box[4] === u);
    if (u > 0.2 && !T.some(t => nah(t, q, 0.12)))
      out.push({
        k: 'rinne',
        lv: 2,
        text: `Ein Fallrohr endet ${cm(u)} über dem Boden, darunter steht nichts`,
        wo: mitte(q.box),
        mass: u,
      });
  }
  return out;
}
// ---------------------------------------------------------------- hot pipes and stoves ----------------------------------------------------------------
const HEISS = /Ofenrohr|Rauchrohr|Schornstein|Heizrohr/,
  OFEN = /^(Ofen|Saunaofen|Ofenkörper|Herd|Kochfeld|Herdplatte|Lehmofen)$/,
  BRENNT =
    /^(holz|moebel|schal|liner|trim|trimw|boden|stoff|leinen|filz|stroh|fassV|fassH|rahmenholz|dunkelholz|rundholz|eiche|tuch|matte|seil|fichte|laerche|reet|schilf)|kissen|polster|vorhang|decke|tuch|stoff/i,
  SCHUTZ = /Dachdurchführung|Hitzeschutz|Funkenschutz|Regenhaube|Dachhaut|Deckung/;
export function heiss(K, facts = {}) {
  const out = [],
    R = K.filter(k => HEISS.test(k.p.bt || '') && !/sack/.test(k.p.m)),
    // (a tea towel on the rail of the range is no stove, a small handle not what is hot)
    O = K.filter(k => OFEN.test(k.p.bt || '') && groesse(k.box) > 0.15 && !BRENNT.test(k.p.m || '')),
    B = K.filter(
      k =>
        (BRENNT.test(k.p.m || '') || /Kissen|Polster|Vorhang/.test(k.p.bt || '')) &&
        !weich(k) &&
        !SCHUTZ.test(k.p.bt || '') &&
        !/Scheit|Brennholz|Griff|Ofengitter|Holzkorb|Holzkiste/.test(k.p.bt || '') &&
        // (the floor under a stove lies under its plate, the towel on the rail of a range belongs there)
        !/^(Herd|Diele|Bodenbrett|Terrassendiele|Lagerholz)$/.test(k.p.bt || '')
    ),
    // a sheet with air behind it, before the wood
    BLECH = K.filter(k => /Schutzblech|Hitzeschutz/.test(k.p.bt || '')),
    // a sleeve or a sheet round the pipe keeps the wood away: there it may come near
    M = K.filter(
      k =>
        /Dachdurchführung|Dachhülse|Rohrhülse/.test(k.p.bt || '') ||
        (/^(zink|stahl|platte|lehm|kupfer)$/.test(k.p.m || '') &&
          Math.min(k.box[1] - k.box[0], k.box[3] - k.box[2]) > 0.22 &&
          R.some(r => r !== k && kreuzt(r.box, k.box, 0.02)))
    );
  const seht = (Q, was, lim) => {
    let m = lim,
      a = null,
      b = null;
    for (const q of Q)
      for (const k of B) {
        if (!kreuzt(q.box, k.box, m)) continue;
        if (
          M.some(
            h =>
              kreuzt(h.box, k.box, 0.1) &&
              kreuzt(h.box, q.box, 0.1) &&
              h.box[5] > k.box[4] - 0.3 &&
              h.box[4] < k.box[5] + 0.3
          )
        )
          continue;
        const d = weite(q, k, m);
        if (d > 0.02 && BLECH.some(h => kreuzt(h.box, k.box, 0.06) && kreuzt(h.box, q.box, 0.06))) continue;
        if (d < m) {
          m = d;
          a = q;
          b = k;
        }
      }
    if (a && m < lim - 0.005)
      out.push({
        k: 'heiss',
        lv: m < 0.05 ? 1 : m < lim * 0.8 ? 2 : 3,
        text: `${was} ist ${m < 0.005 ? 'an' : cm(m) + ' neben'} ${nameVon(b)} (${b.p.m}): das verkohlt mit der Zeit, ${Math.round(lim * 100)} cm Luft oder ein Blech dazwischen`,
        wo: mitte(b.box),
        mass: m,
      });
  };
  seht(
    R.filter(k => !M.includes(k)), // (the collar round it is no pipe)
    'Das heiße Rohr',
    0.12
  );
  seht(O, 'Der Ofen', 0.055);
  // the pipe's end above the roof
  if (R.length && facts.first && facts.geschlossen) {
    const t = Math.max(...R.map(k => k.box[5]));
    if (t > facts.first - 1.2 && t < facts.first + 0.35)
      out.push({
        k: 'schornstein',
        lv: 3,
        text: `Das Rohr endet ${t < facts.first ? cm(facts.first - t) + ' unter' : 'nur ' + cm(t - facts.first) + ' über'} dem First, üblich sind 40 cm darüber (sonst drückt der Wind den Rauch zurück)`,
        wo: [0, 0, t],
        mass: t - facts.first,
      });
  }
  return out;
}
// ---------------------------------------------------------------- steps up to the door ----------------------------------------------------------------
export function stufen(B, K) {
  const zf = B.innen && B.innen.raum ? B.innen.raum.zf : null;
  if (!(zf > 0.05) || !(B.doors || []).length) return [];
  const d = B.doors[0],
    m = d.x + (d.dir * d.w) / 2,
    // what one may step on before the door – or anywhere, when stairs lead up to a deck first: flat tops, wide enough for a foot
    treppe = K.some(k => /Treppe|Leiter|Sprosse|Tritt$/.test(k.p.bt || '')),
    vor = (B.o || {}).veranda > 0, // a porch has its step where it likes
    S = K.filter(
      k =>
        (treppe ||
          vor ||
          (k.box[3] > d.y - 0.1 && k.box[2] < d.y + 2.6 && k.box[0] < m + 0.35 && k.box[1] > m - 0.35)) &&
        k.box[5] < zf + 0.05 &&
        (/Treppe|Sprosse|Leiter/.test(k.p.bt || '') || (k.box[3] - k.box[2] > 0.16 && k.box[1] - k.box[0] > 0.3))
    )
      .map(k => k.box[5])
      .filter(z => z > 0.02)
      .sort((a, b) => a - b),
    Z = [0];
  // the best climb: always the highest step within reach
  let weg = [],
    z = 0;
  for (let i = 0; i < 30 && z < zf - 0.02; i++) {
    const n = [...S, zf].filter(q => q > z + 0.02 && q <= z + 0.215);
    const h = n.length ? Math.max(...n) : Math.min(...[...S, zf].filter(q => q > z + 0.02));
    weg.push(h - z);
    z = h;
  }
  const g = Math.max(...weg, 0);
  return g > (treppe ? 0.3 : 0.24)
    ? [
        {
          k: 'stufe',
          lv: g > 0.32 ? 1 : 2,
          text: `Zur Tür sind es ${cm(g)} auf einmal (Boden ${cm(zf)} über dem Gras), bequem sind 15 bis 20 cm`,
          wo: [m, d.y + 0.4, zf],
          mass: g,
        },
      ]
    : [];
}
export function pruefeBau(B, geoOf) {
  const K = koerperVon(B.parts, geoOf),
    an = !!(B.o && B.o.an);
  return [
    ...schwebt(K, { haengt: k => an && k.box[2] < -(B.foot.hy || 0) + 0.05 }),
    ...tueren(B, K),
    ...rinnen(K),
    ...heiss(K, B.facts),
    ...stufen(B, K),
    ...gelaender(B, K),
  ];
}
export { abstand, kasten, quader, weich, nameVon, mitte, cm, de };
// ---------------------------------------------------------------- high places ----------------------------------------------------------------
// where one stands a metre and more above the ground something must hold one: a rail, a net, a rope, a wall at the height of the hip – or the next step.
// A stair needs that on one side at least.
export function gelaender(B, K) {
  const W = (B.walks || []).filter(w => w[4] >= 0.95),
    out = [];
  // (what lies at the brook counts its walks from the bed, not from the bank: gb_bachdinge.js)
  if (!W.length || /^(ufer|bach|quell)/.test(B.typ || '')) return out;
  const auf = (x, y, z) =>
      (B.walks || []).some(w => x > w[0] && x < w[1] && y > w[2] && y < w[3] && Math.abs(w[4] - z) < 0.42),
    haelt = (x, y, z) => {
      const T = quader(x - 0.24, x + 0.24, y - 0.24, y + 0.24, z + 0.5, z + 1.02);
      return K.some(k => !weich(k) && kreuzt(k.box, T.box, 0) && nah(k, T, 0));
    };
  let deck = 0,
    treppe = [],
    wo = null,
    hoch = 0;
  for (const w of W) {
    const [x0, x1, y0, y1, z] = w,
      stufe = Math.min(x1 - x0, y1 - y0) < 0.45,
      S = [
        [
          [x0, y0],
          [x1, y0],
          [0, -1],
        ],
        [
          [x1, y0],
          [x1, y1],
          [1, 0],
        ],
        [
          [x1, y1],
          [x0, y1],
          [0, 1],
        ],
        [
          [x0, y1],
          [x0, y0],
          [-1, 0],
        ],
      ],
      offen = S.map(([a, b, n]) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          m = Math.max(1, Math.round(l / 0.2));
        let frei = 0,
          lauf = 0;
        for (let i = 0; i < m; i++) {
          const t = (i + 0.5) / m,
            x = a[0] + (b[0] - a[0]) * t,
            y = a[1] + (b[1] - a[1]) * t;
          if (
            [0.12, 0.24, 0.36].some(d => auf(x + n[0] * d, y + n[1] * d, z)) ||
            haelt(x + n[0] * 0.05, y + n[1] * 0.05, z)
          ) {
            if (lauf < 0.5 && !stufe) frei -= lauf; // (a hand's breadth beside a stair is no gap to fall through)
            lauf = 0;
            continue;
          }
          lauf += l / m;
          frei += l / m;
          if (!stufe && z > hoch) {
            hoch = z;
            wo = [x, y, z];
          }
        }
        return lauf < 0.5 && !stufe ? frei - lauf : frei;
      });
    if (stufe) {
      // the two short sides of the tread
      const q = x1 - x0 > y1 - y0 ? [offen[1], offen[3]] : [offen[0], offen[2]];
      if (q[0] > 0.1 && q[1] > 0.1) treppe.push(w);
    } else deck += offen.reduce((s, v) => s + v, 0);
  }
  if (deck > 0.75)
    out.push({
      k: 'gelaender',
      lv: hoch >= 1.4 ? 1 : 2,
      text: `${de(hoch, 2)} m hoch und auf ${de(deck)} m ohne Geländer`,
      wo: wo.map(v => Math.round(v * 100) / 100),
      mass: deck,
    });
  if (treppe.length > 3) {
    const w = treppe[treppe.length - 1];
    out.push({
      k: 'gelaender',
      lv: 2,
      text: `Eine Treppe mit ${treppe.length} Stufen über einem Meter Höhe hat auf keiner Seite einen Handlauf`,
      wo: [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2, w[4]].map(v => Math.round(v * 100) / 100),
      mass: treppe.length,
    });
  }
  return out;
}
