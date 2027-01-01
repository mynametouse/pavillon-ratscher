// ===================== natur-flaechen 3: beds and meadows with a natural outline (GBFLAECHE, pure) =====================
// Falko, 22.12.2026: „auch die sonstigen Teile wie Beete, Blumenwiesen und so weiter … organisch vorbereitet“. Types with a free form
// (frei: 'flaeche', o.f – gb_form.js): the soil, its edging and what lies on it are those of the ways (gb_weg.js belag, rand), what grows in it comes
// from the rules of gb_pflanzung.js and is built plant by plant in gb_gruen.js. The first card of a type stands in the garden with one click: every
// type has an outline of its own (form).
//   GBFLAECHE.SORTEN      { typen, klein } for gb_mehr_formen.js
//   GBFLAECHE.boden(D)    how high a bed's soil stands d metres inside its outline (a bed is never flat: it is filled up and settles at the edge)
import { GBFORM } from './gb_form.js';
import { GBFLPLATZ } from './gb_flaeche_platz.js';
import { GBHUEGEL } from './gb_huegel.js';
import { GBPFLANZUNG } from './gb_pflanzung.js';
import { GBPFLASTER } from './gb_pflaster.js'; // v65-dinge
import { GBTEICH } from './gb_teich.js';
import { GBWEG } from './gb_weg.js';
import { GPKUECHE } from '../gplan/gp_ernte_arten.js'; // natur-ernte: the kitchen garden
export const GBFLAECHE = (() => {
  const { rnd } = GBFORM,
    { min, max, round, hypot } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    },
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100;
  // the seed of a thing: its first point – the kinds stay while the rest of the outline is being drawn
  const saat = f => Math.abs(round(f.p[0][0] * 7.3) * 31 + round(f.p[0][1] * 5.9) * 17) % 997;
  const boden = D => {
    const h = min(0.13, 0.04 + D * 0.08);
    return d => (d <= 0 ? 0 : h * glatt(0, min(0.9, D), d));
  };
  // what was laid flat (gb_weg.js belag: soil, loose chips, blades) follows the bed's curve; the soil under and close to the plants is darker
  function woelbe(K, n0, P, hoch, pfl) {
    const D = GBFORM.feld(P, 0.2),
      // the shade of the plants on a grid of 20 cm: each darkens what lies up to 62 cm round it
      B = GBFORM.kasten(P),
      q = 0.2,
      x0 = B[0] - 1,
      y0 = B[2] - 1,
      nx = Math.ceil((B[1] - x0 + 1) / q) + 1,
      ny = Math.ceil((B[3] - y0 + 1) / q) + 1,
      S = pfl && pfl.length ? new Float32Array(nx * ny) : null;
    if (S)
      for (const p of pfl) {
        const a = Math.floor((p.x - x0) / q),
          b = Math.floor((p.y - y0) / q);
        for (let j = max(0, b - 3); j <= min(ny - 1, b + 4); j++)
          for (let i = max(0, a - 3); i <= min(nx - 1, a + 4); i++) {
            const dx = x0 + i * q - p.x,
              dy = y0 + j * q - p.y,
              d = Math.sqrt(dx * dx + dy * dy);
            if (d < 0.62) S[j * nx + i] += (1 - d / 0.62) * 0.55;
          }
      }
    const schatten = (x, y) => {
      const u = (x - x0) / q,
        v = (y - y0) / q,
        i = Math.floor(u),
        j = Math.floor(v);
      if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return 0;
      const a = u - i,
        b = v - j,
        o = j * nx + i;
      return (S[o] * (1 - a) + S[o + 1] * a) * (1 - b) + (S[o + nx] * (1 - a) + S[o + nx + 1] * a) * b;
    };
    for (let j = n0; j < K.P.length; j++) {
      const t = K.P[j];
      if (t.t !== 'netz') continue;
      const p = t.pos,
        n = p.length;
      for (let i = 0; i < n; i += 3) p[i + 2] += hoch(D(p[i], p[i + 1]));
      if (!t.f || !S) continue;
      for (let i = 0, o = 0; i < n; i += 3, o += 4) {
        const f = 1 - 0.55 * min(1, schatten(p[i], p[i + 1]));
        t.f[o] *= f;
        t.f[o + 1] *= f;
        t.f[o + 2] *= f;
      }
    }
  }
  // how well the mulch covers a place, 0.3 … 1: thick in broad patches, scratched away by blackbirds in others
  const decke = (x, y, k, mehr = 0) => {
    const w =
      0.55 +
      0.3 * Math.sin(x * 2.3 + rnd(1, k) * 6.3) * Math.cos(y * 2.7 + rnd(2, k) * 6.3) +
      0.24 * Math.sin((x - y) * 4.6 + rnd(3, k) * 6.3);
    return clamp(0.42 + mehr + 0.75 * glatt(0.2, 0.75, w), 0.3, 1);
  };
  // a leaf of last autumn (hazel, cherry, beech): two halves bent up along the rib, the tip curled – a: half its length
  function altlaub(S, x, y, z, a, w, k) {
    const co = Math.cos(w),
      si = Math.sin(w),
      f = 0.12 + 0.42 * rnd(k, 58),
      g = 0.1 + 0.4 * rnd(k, 59),
      T = [
        [0.17, 0.092, 0.032],
        [0.235, 0.15, 0.05],
        [0.115, 0.066, 0.03],
        [0.21, 0.105, 0.036],
        [0.16, 0.12, 0.07],
      ][Math.floor(rnd(k, 60) * 5)],
      h = 0.75 + 0.5 * rnd(k, 61),
      E = [
        [-1, 0, 0.02],
        [1, 0, g * 0.5],
        [-0.1, 0, 0],
        [-0.45, 0.46, f],
        [0.3, 0.44, f * 1.15 + g * 0.1],
        [-0.45, -0.46, f * 0.9],
        [0.3, -0.42, f * 0.7 + g * 0.1],
      ].map(([u, v, q], i) => {
        const l = i === 2 ? 0.85 : i > 2 ? 1.12 : 1;
        S.pos.push(x + (u * co - v * si) * a, y + (u * si + v * co) * a, z + q * a);
        const nx = v * -0.7,
          n = hypot(nx, 1);
        S.nor.push((-nx * si) / n, (nx * co) / n, 1 / n);
        S.c.push(T[0] * h * l, T[1] * h * l, T[2] * h * l);
        S.uv.push(u, v);
        return S.n++;
      });
    S.tri.push(
      E[0],
      E[2],
      E[3],
      E[2],
      E[4],
      E[3],
      E[2],
      E[1],
      E[4],
      E[0],
      E[5],
      E[2],
      E[2],
      E[5],
      E[6],
      E[2],
      E[6],
      E[1]
    );
  }
  // what lies on a bed beside its mulch: crumbs of soil in the thin places, leaves of last year blown together
  function krume(K, P, A, k) {
    const S = GBWEG.sammler(),
      B = GBFORM.kasten(P),
      ort = (i, s) => [B[0] + (B[1] - B[0]) * rnd(i, k + s), B[2] + (B[3] - B[2]) * rnd(i, k + s + 1)],
      nK = min(420, round(A * 26)),
      nL = min(160, round(A * 5.5));
    for (let i = 0; i < nK; i++) {
      const [x, y] = ort(i, 151);
      if (GBFORM.abstand(P, x, y) < 0.05 || decke(x, y, k) > 0.62 + 0.4 * rnd(i, k + 153)) continue;
      const g = 0.007 + 0.017 * Math.pow(rnd(i, k + 154), 2.2),
        f = 0.7 + 0.6 * rnd(i, k + 155);
      GBWEG.kuppe(
        S,
        x,
        y,
        0.03,
        g,
        g * (0.7 + 0.3 * rnd(i, k + 156)),
        g * 0.85,
        rnd(i, k + 157) * 6.283,
        [0.085 * f, 0.062 * f, 0.044 * f],
        {
          n: 5,
          k: i,
        }
      );
    }
    for (let i = 0; i < nL; i++) {
      const [x, y] = ort(i, 161),
        d = GBFORM.abstand(P, x, y),
        // they gather where the wind drops them: in some corners many, elsewhere none
        w = 0.5 + 0.5 * Math.sin(x * 1.4 + rnd(4, k) * 6.3) * Math.cos(y * 1.7 + rnd(5, k) * 6.3);
      if (d < 0.02 || rnd(i, k + 163) > 0.25 + 0.95 * w * w) continue;
      altlaub(
        S,
        x,
        y,
        0.046 + 0.008 * rnd(i, k + 164),
        0.021 + 0.018 * rnd(i, k + 165),
        rnd(i, k + 166) * 6.283,
        i + k
      );
    }
    GBWEG.ablegen(K, 'weg_lose', S);
  }

  const zaehle = pfl => {
    const z = {};
    for (const p of pfl) z[p.art] = (z[p.art] || 0) + 1;
    return z;
  };

  // how far inside the innermost place of an outline lies
  const tiefste = (P, A) => {
    let d = 0.35;
    for (const q of GBFORM.streu(P, max(0.25, Math.sqrt(A / 700)), 1)) d = max(d, GBFORM.abstand(P, q[0], q[1]));
    return d;
  };
  // the area of a rubber band round an outline: a bed much smaller than that is bent
  function bauch(P) {
    const L = P.map(q => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      halb = Q => {
        const H = [];
        for (const q of Q) {
          while (H.length > 1) {
            const a = H[H.length - 2],
              b = H[H.length - 1];
            if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
            H.pop();
          }
          H.push(q);
        }
        return H.slice(0, -1);
      };
    return GBFORM.inhalt([...halb(L), ...halb(L.reverse())]);
  }
  const PFLANZUNG = [
    { id: 'stauden', name: 'Stauden', text: 'blüht von Mai bis Oktober, in Gruppen gepflanzt' },
    { id: 'praerie', name: 'Präriebeet', text: 'Gräser und Sonnenhut, luftig, kaum Pflege' },
    { id: 'rosen', name: 'Rosenbeet', text: 'Rosen in drei Höhen, Lavendel und Rittersporn dazwischen' },
    {
      id: 'weiss',
      name: 'Mondbeet',
      text: 'weiße Blüten, silbernes Laub – leuchtet noch in der Dämmerung, Phlox duftet am Abend',
    },
    { id: 'falter', name: 'Schmetterlingsbeet', text: 'Nektar von Mai bis Oktober für Falter und Hummeln' },
    { id: 'graeser', name: 'Gräserbeet', text: 'bewegt sich bei jedem Wind, steht den Winter über im Raureif' },
    {
      id: 'bauern',
      name: 'Bauerngartenbeet',
      text: 'Stockrosen, Dahlien, Pfingstrosen, Ringelblumen – auch für die Vase',
    },
    {
      id: 'feucht',
      name: 'Feuchtbeet',
      text: 'Iris, Blutweiderich, Taglilien – am Wasser und wo der Boden nass bleibt',
    }, // v25-stimmig
    { id: 'schatten', name: 'Schattenbeet', text: 'Farne, Funkien, Astilben – unter Bäumen und an der Nordseite' },
    { id: 'kraeuter', name: 'Kräuterbeet', text: 'Salbei, Thymian, Rosmarin, Schnittlauch, Ringelblumen' },
    // v27-insel: the two layers of a forest garden near the ground
    {
      id: 'essbar',
      name: 'Essbares Beet',
      text: 'Rhabarber, Liebstöckel, Erdbeeren, Kräuter – kommt jedes Jahr wieder',
    },
    { id: 'waldboden', name: 'Waldboden', text: 'Farn, Funkie, Bärlauch, Waldmeister, Walderdbeeren – unter Bäumen' },
    { id: 'steingarten', name: 'Steingarten', text: 'Findlinge im Splitt, Polster und Gräser, trocken und sonnig' },
    // what closes the ground: under shrubs and on a bank, and dry in chippings
    {
      id: 'teppich',
      name: 'Bodendecker Schatten',
      text: 'Elfenblume, Storchschnabel, Frauenmantel – unter Sträuchern und Bäumen',
    },
    {
      id: 'polster',
      name: 'Bodendecker Sonne',
      text: 'Katzenminze, Storchschnabel, Lavendel – hält auch eine Böschung',
    },
    { id: 'kiesbeet', name: 'Kiesbeet', text: 'Lavendel, Salbei, Thymian, Federgras im Splitt – trocken und sonnig' },
    // natur-flaechen, natur-ernte: vegetables and herbs in rows, to harvest
    { id: 'gemuese', name: 'Küchengarten', text: 'Tomaten, Bohnen, Salat, Möhren und Kräuter in Reihen, zum Ernten' },
    { id: 'leer', name: 'leer', text: 'gemulcht, zum selbst Bepflanzen' },
  ];
  function beet(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      k = saat(o.f),
      A = GBFORM.inhalt(P),
      U = GBFORM.laenge(P, true),
      leer = o.pflanzung === 'leer',
      gemuese = o.pflanzung === 'gemuese',
      fels = o.pflanzung === 'steingarten',
      splitt = fels || o.pflanzung === 'kiesbeet',
      // a kitchen garden to harvest (natur-ernte): straight rows, the tall ones behind (gplan/gp_ernte_arten.js garten); in a bed bent like a kidney or a
      // sickle straight rows would be cut to pieces – there they follow the edge, the tall ones in the middle (gb_pflanzung.js gemuese)
      gerade = gemuese && !o.skizze && A > 0.88 * bauch(P),
      Q = leer
        ? { pflanzen: [], D: tiefste(P, A) }
        : gerade
          ? GPKUECHE.garten(P, { k, abstand: GBFORM.abstand })
          : gemuese
            ? GPKUECHE.sorten(GBPFLANZUNG.gemuese(P, { k, leicht: o.skizze }))
            : GBPFLANZUNG.beet(P, o.pflanzung, { k, leicht: o.skizze }),
      hoch = boden(Q.D || 0.5),
      gras = o.rand === 'weich' ? 0.9 : 0.5,
      // (the net under a large bed is wider)
      zelle = max(0.3, Math.sqrt(A / 800)),
      n0 = K.P.length;
    if (o.skizze)
      GBWEG.belag(K, P, splitt ? 'splitt' : gemuese ? 'erde' : 'mulch', {
        rand: o.rand,
        k,
        zelle: zelle * 1.4,
        lose: 0,
        gras: 0,
      });
    else if (splitt) {
      // a rock garden, a gravel bed: poor and dry, fine chippings between the boulders and the plants
      GBWEG.belag(K, P, 'splitt', { rand: o.rand, k, zelle, lose: 1, gras });
      K.fl('Garten', 'Wegesplitt 5/8, 4 cm', r2(A * 0.05), 'm³');
    } else {
      // loose soil, on it mulch that lies thick here and thin there – under the plants one sees the crumbs between the chips; vegetables
      // stand in raked soil
      GBWEG.belag(K, P, 'erde', {
        rand: o.rand,
        k,
        zelle: zelle * 1.3,
        lose: gemuese ? 1 : 0,
        gras: gemuese ? gras : 0,
        hoch: 0.034,
      });
      const n1 = K.P.length;
      if (!gemuese) GBWEG.belag(K, P, 'mulch', { rand: o.rand, k, zelle, lose: 0.55, gras });
      for (let j = n1; j < K.P.length; j++) {
        const t = K.P[j];
        if (t.t === 'netz' && t.f)
          for (let i = 0; i < t.pos.length / 3; i++)
            t.f[i * 4 + 3] *= decke(t.pos[i * 3], t.pos[i * 3 + 1], k, leer ? 0.22 : 0);
      }
      krume(K, P, A, k);
      if (gemuese) K.fl('Garten', 'Kompost zum Einarbeiten, 3 cm', r2(A * 0.03), 'm³');
      else K.fl('Garten', 'Mulch oder Häcksel, 5 cm', r2(A * 0.05), 'm³');
    }
    woelbe(K, n0, P, hoch, Q.pflanzen);
    GBWEG.rand(K, P, o.rand, { zu: true, k, aussen: aussen(P) });
    GBWEG.randListe(K, U, o.rand);
    if (Q.steine && Q.steine.length) {
      const S = [GBWEG.sammler(), GBWEG.sammler(), GBWEG.sammler()];
      for (const s of Q.steine) {
        const b = s.a * (0.66 + 0.26 * rnd(s.k, 3)),
          h = b * (0.8 + 0.4 * rnd(s.k, 4));
        GBTEICH.findling(
          S[Math.floor(rnd(s.k, 5) * 3)],
          s.x,
          s.y,
          hoch(s.d) + 0.02 + h * 0.16,
          s.a,
          b,
          h,
          rnd(s.k, 6) * 6.283,
          s.k,
          s.a > 0.2 ? 13 : 10
        );
      }
      S.forEach((q, j) => {
        if (q.tri.length) K.netz('weg_feld' + (j + 1), { pos: q.pos, nor: q.nor, tri: q.tri, uv: q.uv });
      });
      K.fl('Garten', `Findlinge und Natursteine 20 bis ${fels ? 100 : 60} cm`, Q.steine.length, 'Stück');
    }
    if (Q.pflanzen.length) {
      K.P.push({
        t: 'gruen',
        m: 'gruen',
        ph: 0,
        // natur-ernte: numbered plants – what was pulled is missing, stakes only in the season (GPKUECHE.beet) · v26-haerte: a herb bed is cut from, too
        kueche: gemuese || ['kraeuter', 'essbar', 'waldboden'].includes(o.pflanzung),
        c: [0, 0, 0.3],
        r: hypot(o.w, o.d) / 2,
        // a large bed takes fewer leaves to the plant: about 60 000 triangles, whatever its size
        fein: clamp(Math.sqrt(95 / Q.pflanzen.length), 0.4, 1),
        liste: Q.pflanzen.map(p => ({ art: p.art, x: p.x, y: p.y, z: 0.03 + hoch(p.d), h: p.h, k: p.k })),
      });
      if (gemuese) K.fl('Garten', 'Saatgut und Jungpflanzen', r1(A));
      else K.fl('Garten', 'Stauden im 9-cm-Topf', Q.pflanzen.length, 'Stück');
      B.info = { pflanzen: Q.pflanzen.length, arten: zaehle(Q.pflanzen), gerade };
    }
    B.drape = true;
    B.top = leer ? 0.15 : fels ? 0.7 : 1.2;
    B.name = {
      praerie: 'Präriebeet',
      rosen: 'Rosenbeet',
      weiss: 'Mondbeet',
      falter: 'Schmetterlingsbeet',
      graeser: 'Gräserbeet',
      bauern: 'Bauerngartenbeet',
      schatten: 'Schattenbeet',
      kraeuter: 'Kräuterbeet',
      essbar: 'Essbares Beet', // v27-insel
      waldboden: 'Waldboden',
      steingarten: 'Steingarten',
      teppich: 'Bodendecker',
      polster: 'Bodendecker',
      kiesbeet: 'Kiesbeet',
      gemuese: 'Küchengarten',
    }[o.pflanzung];
    return B;
  }
  // which side of a closed line is the outer one: 1 its left
  function aussen(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s > 0 ? -1 : 1;
  }

  const WIESEN = [
    { id: 'bunt', name: 'bunt', text: 'Margerite, Kornblume, Mohn, Schafgarbe, Glockenblume, Klee' },
    { id: 'margerite', name: 'Margeriten', text: 'weiß und gelb im Juni, dazwischen Glockenblumen' },
    { id: 'mohn', name: 'Mohn und Kornblume', text: 'rot und blau wie am Feldrand' },
    { id: 'hoch', name: 'hohes Gras', text: 'Rispen und Dolden, für Falter und Igel' },
  ];
  // what the vegetation template lets grow there (bewuchs/bw_phaeno.js 31): the sward of a poor hay meadow without the flowers it draws elsewhere
  const KLASSE = 31,
    SCHNITT = [196, 268]; // … and is cut on the same days
  function wiese(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      k = saat(o.f),
      A = GBFORM.inhalt(P),
      Q = GBPFLANZUNG.wiese(P, o.wiese, { k, leicht: o.skizze, alle: o.halme });
    const teil = { ph: 0, c: [0, 0, 0.3], r: hypot(o.w, o.d) / 2, schnitt: SCHNITT },
      von = L => L.map(p => ({ art: p.art, x: p.x, y: p.y, z: 0, h: p.h, k: p.k })),
      nah = Q.pflanzen.filter(p => p.nah);
    if (nah.length) K.P.push(Object.assign({ t: 'bausatz', m: 'gruen', liste: von(nah) }, teil));
    K.P.push(
      Object.assign({ t: 'halme', m: 'wiese', liste: von(Q.pflanzen.filter(p => !p.nah)), halme: Q.halme }, teil)
    );
    K.fl('Garten', 'Blumenwiesen-Saatgut aus der Region (4 g je m²)', r1(A));
    B.drape = true;
    B.bareForm = []; // the sward stays – as a meadow
    B.klasse = KLASSE;
    B.top = 0.7;
    B.info = { pflanzen: Q.pflanzen.length, arten: zaehle(Q.pflanzen) };
    return B;
  }

  // ---------------- a gentle mound (gb_huegel.js): the lawn itself rises; what covers it lies on it ----------------
  const DECKEN = [
    { id: 'rasen', name: 'Rasen', text: 'der Rasen läuft ohne Kante darüber' },
    { id: 'wiese', name: 'Blumenwiese', text: 'oben hohe Gräser, Margeriten, Mohn' },
    { id: 'beet', name: 'Stauden', text: 'rundum bepflanzt, das Hohe oben' },
  ];
  const HNAME = { rasen: 'Rasenhügel', wiese: 'Blütenhügel', beet: 'Staudenhügel' };
  function huegel(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      F = GBHUEGEL.feld(o.f, o.h),
      A = GBFORM.inhalt(P),
      N = GBFORM.netz(P, max(0.4, Math.sqrt(A / 900)), 0.2);
    K.P.push({
      t: 'haut',
      m: 'hg_haut',
      ph: 0,
      c: [0, 0, 0],
      r: hypot(o.w, o.d) / 2,
      pos: N.pos,
      tri: N.tri,
      z: 0.003,
    });
    if (o.decke === 'beet') beet(K, T0, Object.assign({}, o, { pflanzung: 'stauden', rand: 'weich' }), B);
    else if (o.decke === 'wiese') wiese(K, T0, Object.assign({}, o, { wiese: 'bunt' }), B);
    else {
      K.fl('Garten', 'Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', r1(A));
      B.bareForm = [];
      B.klasse = 1;
    }
    K.fl('Garten', 'Hügelerde, in Lagen geschüttet und angetreten', r1(F.m3 * 1.1), 'm³');
    B.drape = true;
    B.name = HNAME[o.decke];
    B.top = max(o.h, F.hoch + (o.decke === 'rasen' ? 0.05 : 0.2));
    B.info = Object.assign(B.info || {}, { hoch: r2(F.hoch), m3: r1(F.m3), steil: r2(F.steil) });
    return B;
  }

  const wahl = (k, name, def, opt) => ({ k, name, def, opt });
  const RAENDER = GBWEG.RAENDER;
  // the outline a type has when nobody drew one: w × d, softly swinging (saat: another one of the same kind)
  const form =
    (k, wellig) =>
    (r, saat = 0) => ({ p: GBFORM.rund(r.w, r.d, k + saat, { wellig }), zu: true });
  const typen = (H, KLEIN) =>
    [
      {
        id: 'beet-frei',
        name: 'Blumenbeet',
        text: 'Beet in jeder Form: hohe Stauden in der Mitte, niedrige am Rand, in Gruppen gepflanzt, die ineinander laufen – es blüht von Mai bis Oktober.',
        w: 5.2,
        d: 2.8,
        k: 3,
        wellig: 0.13,
        lim: { w: [0.8, 40], d: [0.8, 40], h: [0.1, 0.1] },
        wahl: [wahl('pflanzung', 'Bepflanzung', 'stauden', PFLANZUNG), wahl('rand', 'Rand', 'weich', RAENDER)],
        karten: [
          {
            id: 'stauden',
            name: 'Staudenbeet',
            text: 'Rittersporn, Salbei, Margeriten, Frauenmantel – in Gruppen, hoch in der Mitte.',
            o: { pflanzung: 'stauden' },
          },
          {
            id: 'praerie',
            name: 'Präriebeet',
            text: 'Gräser, Sonnenhut, Schafgarbe – luftig, trocken, wenig Arbeit.',
            o: { pflanzung: 'praerie' },
          },
          {
            id: 'rosen',
            name: 'Rosenbeet',
            text: 'Rosen in drei Höhen, zu ihren Füßen Lavendel, dazwischen Rittersporn und Salbei.',
            o: { pflanzung: 'rosen' },
          },
          {
            id: 'weiss',
            name: 'Mondbeet',
            text: 'Weiße Blüten über silbernem Laub: Sie leuchten noch, wenn es dunkel wird. Neben der Bank.',
            o: { pflanzung: 'weiss' },
          },
          {
            id: 'falter',
            name: 'Schmetterlingsbeet',
            text: 'Sonnenhut, Fetthenne, Oregano, Eisenkraut – von Mai bis Oktober voller Falter und Hummeln.',
            o: { pflanzung: 'falter' },
          },
          {
            id: 'bauern',
            name: 'Bauerngartenbeet',
            text: 'Stockrosen, Dahlien, Pfingstrosen und Ringelblumen bunt durcheinander – genug für die Vase.',
            o: { pflanzung: 'bauern' },
          },
          {
            id: 'graeser',
            name: 'Gräserbeet',
            text: 'Chinaschilf, Reitgras, Federgras: jeder Windhauch ist zu sehen, im Winter Raureif.',
            o: { pflanzung: 'graeser' },
          },
          {
            id: 'schatten',
            name: 'Schattenbeet',
            text: 'Farne, Funkien, Astilben, Elfenblumen – unter Bäumen und an der Nordseite.',
            o: { pflanzung: 'schatten' },
          },
          {
            id: 'kraeuter',
            name: 'Kräuterbeet',
            text: 'Salbei, Thymian, Rosmarin, Schnittlauch, Ringelblumen – für Küche und Bienen.',
            o: { pflanzung: 'kraeuter' },
          },
          {
            id: 'essbar',
            name: 'Essbares Beet',
            text: 'Rhabarber, Liebstöckel, Minze, Schnittlauch, Erdbeeren: einmal gepflanzt, jedes Jahr wieder da.',
            o: { pflanzung: 'essbar' },
          },
          {
            id: 'waldboden',
            name: 'Waldboden',
            text: 'Bärlauch, Waldmeister, Farn und Walderdbeeren – unter Bäumen, wo sonst nichts wächst.',
            o: { pflanzung: 'waldboden' },
          },
          {
            id: 'steingarten',
            name: 'Steingarten',
            text: 'Findlinge im Splitt, dazwischen Polster und Gräser – sonnig und trocken.',
            o: { pflanzung: 'steingarten' },
          },
          {
            id: 'kiesbeet',
            name: 'Kiesbeet',
            text: 'Lavendel, Salbei, Thymian und Federgras im Splitt: nach dem ersten Sommer ohne Gießen.',
            o: { pflanzung: 'kiesbeet' },
          },
          {
            id: 'teppich',
            name: 'Bodendecker Schatten',
            text: 'Elfenblume, Storchschnabel, Frauenmantel in großen Gruppen: Nach zwei Jahren ist der Boden zu.',
            o: { pflanzung: 'teppich' },
          },
          {
            id: 'polster',
            name: 'Bodendecker Sonne',
            text: 'Katzenminze, Storchschnabel und Lavendel in großen Gruppen: bunt, trocken, auch an der Böschung.',
            o: { pflanzung: 'polster' },
          },
          {
            id: 'gemuese',
            name: 'Küchengarten',
            text: 'Tomaten am Stab, Bohnen, Salat, Möhren, Erdbeeren und Kräuter – hingehen und ernten.',
            o: { pflanzung: 'gemuese', rand: 'holz' },
          },
        ],
        zeichen: { fuell: '#6b5a45' },
      },
      {
        id: 'wiese-frei',
        name: 'Blumenwiese',
        text: 'Wiese in jeder Form mit Margeriten, Kornblumen, Mohn und Schafgarbe zwischen hohen Gräsern – zweimal im Jahr gemäht, voller Leben.',
        w: 7,
        d: 4.6,
        k: 5,
        wellig: 0.16,
        lim: { w: [1.5, 60], d: [1.5, 60], h: [0.1, 0.1] },
        // (halme: how many single stems it may have, where several meadows share out what a picture bears – entwurf/entwurf_dinge.js)
        passe(r, o) {
          if (Number.isFinite(o.halme)) r.halme = clamp(Math.round(o.halme), 30, 2100);
        },
        wahl: [wahl('wiese', 'Blumen', 'bunt', WIESEN)],
        karten: WIESEN.map(e => ({
          id: e.id,
          name: { bunt: 'Blumenwiese', margerite: 'Margeritenwiese', mohn: 'Mohn und Kornblumen', hoch: 'Hohes Gras' }[
            e.id
          ],
          text: e.text,
          o: { wiese: e.id },
        })),
        zeichen: { fuell: '#a9cf7c' },
      },
      {
        id: 'huegel-frei',
        name: 'Sanfter Hügel',
        gruppe: 'Gelände',
        text: 'Flacher Erdhügel in jeder Form, ohne Kante aus dem Rasen heraus: man geht darüber, Bänke, Beete und Wege liegen darauf. Der Aushub vom Teich findet hier seinen Platz.',
        w: 6.6,
        d: 4.8,
        h: 0.55,
        k: 9,
        wellig: 0.14,
        lim: { w: [2, 40], d: [2, 40], h: [0.2, 1.2] },
        // (hoch: another word for its height, for those who set one from outside)
        passe(r, o) {
          if (!Number.isFinite(o.h) && Number.isFinite(o.hoch)) r.h = Math.round(clamp(o.hoch, 0.2, 1.2) * 20) / 20;
        },
        wahl: [wahl('decke', 'Darauf', 'rasen', DECKEN)],
        karten: DECKEN.map(e => ({ id: e.id, name: HNAME[e.id], text: e.text, o: { decke: e.id } })),
        zeichen: { fuell: '#8fb466' },
      },
      {
        id: 'teich-frei',
        name: 'Naturteich',
        text: 'Teich in jeder Form, in den Boden gegraben: vorn ein flacher Kiesstrand, dazwischen Feldsteine und überhängende Stauden, hinten Schilf und Rohrkolben, in der Mitte Seerosen.',
        w: 5.4,
        d: 3.8,
        k: 7,
        wellig: 0.2,
        wasser: 'teich',
        lim: { w: [1.6, 26], d: [1.6, 26], h: [0.1, 0.1] },
        wahl: [wahl('ufer', 'Ufer', 'natur', GBTEICH.UFER)],
        karten: GBTEICH.UFER.map(e => ({
          id: e.id,
          name: { natur: 'Naturteich', kies: 'Teich mit Kiesufer', wild: 'Wilder Teich' }[e.id],
          text: e.text,
          o: { ufer: e.id },
        })),
        zeichen: { fuell: '#7fa9b5' },
      },
      {
        id: 'platz-frei',
        name: 'Platz',
        text: 'Sitzplatz oder Hof in jeder Form: Naturstein, Pflaster, Klinker, Kies oder ein flaches Holzdeck, am Rand im Bogen gearbeitet.',
        w: 4.2,
        d: 3.4,
        k: 11,
        wellig: 0.13,
        lim: { w: [1.2, 30], d: [1.2, 30], h: [0.1, 0.1] },
        wahl: [
          wahl('belag', 'Belag', 'platten', GBFLPLATZ.BELAEGE),
          Object.assign(wahl('rand', 'Rand', 'weich', RAENDER), { wenn: o => o.belag !== 'holz' }),
          ...GBPFLASTER.WAHL, // v65-dinge
        ],
        rein: GBPFLASTER.rein,
        karten: [
          ['platten', { belag: 'platten', rand: 'weich' }],
          ['kies', { belag: 'kies', rand: 'stein' }],
          ['holz', { belag: 'holz', rand: 'weich' }],
          ['splitt', { belag: 'splitt', rand: 'stahl' }],
        ]
          .map(([id, o]) => ({
            id,
            name: GBFLPLATZ.NAME[id],
            text: GBFLPLATZ.BELAEGE.find(e => e.id === id).text,
            o,
          }))
          .concat(GBPFLASTER.PLATZ),
        zeichen: { fuell: '#cfc5b0' },
      },
      {
        id: 'rasen-frei',
        name: 'Rasen',
        text: 'Kurz gemähter Rasen in jeder Form, mit Gänseblümchen und Klee oder ganz grün – als Insel in der hohen Wiese, mit oder ohne Kante.',
        w: 6.5,
        d: 5,
        k: 5,
        wellig: 0.16,
        lim: { w: [1, 60], d: [1, 60], h: [0.1, 0.1] },
        wahl: [
          wahl('gras', 'Gras', 'kraeuter', [
            {
              id: 'kraeuter',
              name: 'mit Blüten',
              text: 'Gänseblümchen, Weißklee, Ehrenpreis – alle drei Wochen gemäht',
            },
            { id: 'kurz', name: 'nur Gras', text: 'dicht und grün, zum Spielen, jede Woche gemäht' },
          ]),
          wahl('rand', 'Rand', 'weich', RAENDER),
        ],
        karten: [
          {
            id: 'kraeuter',
            name: 'Blumenrasen',
            text: 'Gänseblümchen, Klee und Ehrenpreis im kurzen Gras – zum Barfußlaufen.',
            o: { gras: 'kraeuter', rand: 'weich' },
          },
          {
            id: 'stahl',
            name: 'Rasen mit Stahlkante',
            text: 'dichtes Gras, klarer Rand zum Beet',
            o: { gras: 'kurz', rand: 'stahl' },
          },
        ],
        zeichen: { fuell: '#9cc26a' },
      },
    ].map(T => ({
      id: T.id,
      name: T.name,
      gruppe: T.gruppe || 'Flächen und Beete',
      kind: 'klein',
      fl: true,
      frei: 'flaeche',
      text: T.text,
      def: Object.assign(
        H({
          w: T.w,
          d: T.d,
          h: T.h || 0.1,
          dach: 'pergola',
          neig: 0,
          ueb: 0,
          farbe: 'natur',
          innen: T.id,
          regen: false,
        }),
        Object.fromEntries(T.wahl.map(e => [e.k, e.def]))
      ),
      gr: [],
      lim: T.lim,
      fest: KLEIN,
      wahl: T.wahl,
      karten: T.karten,
      zeichen: T.zeichen,
      passe: T.passe,
      rein: T.rein,
      wasser: T.wasser || null,
      form: form(T.k, T.wellig),
    }));
  // ---------------- the adviser's words (gb_regeln.js asks for them): [level, id, text, more] ----------------
  const de = v => String(r1(v)).replace('.', ',');
  function rat(typ, B, { schatten = [] } = {}) {
    const o = B.o,
      A = B.facts.grund,
      I = B.extra || {},
      out = [];
    if (typ === 'beet-frei') {
      const n = I.pflanzen || 0,
        sonnig = o.pflanzung === 'stauden' || o.pflanzung === 'praerie';
      if (sonnig && schatten.length)
        out.push([
          'hint',
          'beet-schatten',
          `Das Beet liegt unter ${schatten[0]} – die meisten dieser Stauden brauchen Sonne.`,
          'Vier Stunden Sonne am Tag sollten es sein. Unter Bäumen halten sich Storchschnabel, Frauenmantel, Purpurglöckchen, Funkien und Farne; Baumwurzeln nehmen dem Beet viel Wasser.',
        ]);
      if (n && o.pflanzung === 'gemuese')
        // natur-ernte
        out.push([
          'tipp',
          'kueche',
          `Küchengarten ${de(A)} m²: ${n} Pflanzen in ${Object.keys(I.arten).length} Arten, ${I.gerade ? 'das Hohe hinten' : 'die Reihen folgen dem Bogen'}.`,
          'Möhren, Zwiebeln und Salat ab April, Tomaten, Bohnen und Zucchini erst nach den Eisheiligen Mitte Mai: auf 400 m friert es bis dahin. Im nächsten Jahr die Reihen tauschen, dann bleibt der Boden gesund. ' +
            (I.gerade
              ? 'Die hohe Reihe gehört nach Norden, damit sie den Salat nicht beschattet.'
              : 'Was man oft schneidet, steht am Rand, da kommt man von allen Seiten heran.'),
        ]);
      else if (n)
        out.push([
          'tipp',
          'stauden',
          Object.keys(I.arten).length === 1
            ? `${B.facts.name} ${de(A)} m²: ${n} Pflanzen einer Art, zu dreien, fünfen und siebenen gesetzt.`
            : `${B.facts.name} ${de(A)} m²: ${n} Pflanzen in ${Object.keys(I.arten).length} Arten, zu dreien, fünfen und siebenen gesetzt.`,
          'Im Oktober oder April pflanzen. Die Töpfe erst auslegen und von allen Seiten ansehen: Hohes in die Mitte, Niedriges an den Rand, nie in Reihen. Im ersten Sommer gießen, danach kommt das Beet allein zurecht; 5 cm Mulch sparen Wasser und Jäten. Die trockenen Stängel über den Winter stehen lassen – darin schlafen Wildbienen, an den Samen picken die Finken – und erst Ende Februar schneiden.',
        ]);
      else
        out.push([
          'tipp',
          'beet-leer',
          `Leeres Beet ${de(A)} m²: Platz für etwa ${round(A * 7)} Stauden.`,
          'Den Rasen abstechen und kopfüber einbauen, 5 cm Kompost darüber, mulchen. Pflanzen aus der Bibliothek hineinsetzen oder oben eine Bepflanzung wählen.',
        ]);
    } else if (typ === 'huegel-frei') {
      const h = Math.round(I.hoch * 100);
      if (o.h > I.hoch + 0.07)
        out.push([
          'hint',
          'huegel-schmal',
          `Für ${de(o.h)} m Höhe ist der Hügel zu schmal: so wird er ${h} cm hoch.`,
          'Steiler als 1 : 2 rutscht die Erde, und der Mäher kippt. Breiter ziehen, dann wächst er mit.',
        ]);
      if (schatten.length)
        out.push([
          'hint',
          'huegel-baum',
          `Der Hügel liegt unter ${schatten[0]}: Erde über den Wurzeln schadet dem Baum.`,
          'Schon 10 cm Auftrag nehmen den Wurzeln die Luft. Mit dem Fuß des Hügels außerhalb der Krone bleiben.',
        ]);
      out.push([
        'tipp',
        'huegel',
        `${B.facts.name} ${h} cm hoch: ${de(I.m3)} m³ Erde – etwa ${Math.round((I.m3 * 1000) / 70 / 5) * 5} Schubkarren.`,
        'Die Grasnarbe vorher abstechen und beiseitelegen, sonst verrottet sie darunter. Unten Aushub vom Teich, in Lagen von 20 cm antreten, oben 15 cm Mutterboden; er setzt sich im ersten Jahr um ein Zehntel. Flacher als 1 : 3 lässt er sich gut mähen. Das Wasser läuft an seinem Fuß zusammen – ihn nicht an eine Hauswand schieben.',
      ]);
    } else if (typ === 'platz-frei' && GBPFLASTER.ist(o.belag)) out.push(...GBPFLASTER.rat(B));
    else if (typ === 'platz-frei')
      out.push([
        'tipp',
        'platz',
        `${B.facts.name} ${de(A)} m²: ${A < 3 ? 'reicht für eine Bank' : A < 8.5 ? 'reicht für zwei Stühle und einen kleinen Tisch' : A < 13 ? 'reicht für einen Tisch mit vier Stühlen' : 'reicht für eine lange Tafel'}.`,
        o.belag === 'holz'
          ? 'Die Dielen zuerst überstehen lassen, dann die Rundung anzeichnen und mit der Stichsäge schneiden; außen herum eine dünne Bohle biegen (einsägen oder wässern). Darunter Schotter, damit das Holz trocknet.'
          : 'Erst Tisch und Stühle hinstellen und mit einem Schlauch oder Sand umlegen, was sich gut anfühlt; dann ausheben. 2 % Gefälle vom Haus weg, 15 cm Schotter darunter, kein Beton: Der Regen versickert.',
      ]);
    else if (typ === 'teich-frei')
      out.push([
        'tipp',
        'teich-aushub',
        `Aushub: ${de(I.m3)} m³ Erde – daraus wird daneben ein sanfter Hügel.`,
        'Zuerst den Mutterboden abtragen und für Beete aufheben; der Lehm darunter ergibt den Kern eines Hügels. Der Rand muss ringsum gleich hoch liegen (Richtscheit oder Schlauchwaage), sonst sieht man auf einer Seite die Folie. Die Folie am Ufer hochstellen und unter Steinen und Kies enden lassen.',
      ]);
    else if (typ === 'wiese-frei')
      out.push([
        'tipp',
        'wiese',
        `Blumenwiese ${de(A)} m²: zweimal im Jahr mähen, Mitte Juli und Ende September, nicht düngen.`,
        'Das Heu ein paar Tage liegen lassen, damit die Samen ausfallen, dann abräumen – auf magerem Boden blüht es am reichsten. Die Grasnarbe vor der Saat abtragen oder fräsen, mit Sand mischen, im September oder April säen (4 g je m²) und andrücken. Im ersten Jahr kommen Mohn und Kornblume, ab dem zweiten die Margeriten. Ein gemähter Streifen ringsum zeigt: das ist gewollt.',
      ]);
    return out;
  }
  const SORTEN = {
    typen,
    klein: {
      'beet-frei': beet,
      'wiese-frei': wiese,
      'huegel-frei': huegel,
      'teich-frei': GBTEICH.bau,
      'platz-frei': GBFLPLATZ.platz,
      'rasen-frei': GBFLPLATZ.rasen,
    },
    ganz: {},
  };
  return { SORTEN, rat, boden, saat, aussen, woelbe, PFLANZUNG, WIESEN, zaehle, glatt, rnd };
})();
if (typeof window !== 'undefined') window.GBFLAECHE = GBFLAECHE;
