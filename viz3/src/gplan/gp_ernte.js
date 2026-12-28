// ===================== natur-ernte 6: ripe or not, how much, the basket, drying, jars, recipes (GPERNTE, pure) =====================
// Falko, 23.12.2026: „Kräuter und Gemüse ernten, trocknen, einkochen, am Feuer kochen“. The rules on the data of gp_ernte_daten.js; no page, no three
// (viz3/test/unit/natur_ernte.test.mjs). Days: tag – days since 1.1.1970 on the garden's calendar; doy – day of the year.
//   GPERNTE.sorte(p)                 the kind of harvest of a plant (pflanzen.json) or null       .beet(art, db) → { s, p } for a kind of the planned beds
//   GPERNTE.stand({ s, p, tag, alter, m })   is it ripe today: { reif, warum, satz, kg, n, farbe } – m: what was taken here { t: day, j: year, kg }
//   GPERNTE.fruechte(o)              where the fruit hangs on a plant: [{ ding, x, y, z, … }] from its size and kind
//   GPERNTE.korb                     { dazu, weg, liste, stuecke, gewicht } on a plain list [{ s, kg, n, tag }]
//   GPERNTE.trocken(s, tage)         0 … 1 how dry a bunch is after so many days, > 1 when it has long been done; .welk(tage) how faded
//   GPERNTE.rezepte(korb, vorrat)    what can be cooked now: [{ r, geht, nimmt: [[s, kg]], fehlt }]
//   GPERNTE.kochen(r, korb, o)       takes it out of the basket → { name, glaeser | teller, nimmt }
//   GPERNTE.sanitize(v)              a stored state, cleaned
import { GPMODEL as M } from './gplan_model.js';
import { GPBLUETE } from './gp_bluete.js';
import { GPEDAT as D } from './gp_ernte_daten.js';
import { GPEFORM } from './gp_ernte_form.js';
export const GPERNTE = (() => {
  const { min, max, round, floor, ceil, sqrt, cos, sin, PI } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    h01 = M.hash01,
    own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const S = D.SORTEN;
  // the kind of a plant's harvest: the longest key its id begins with
  const SK = Object.keys(D.VON).sort((a, b) => b.length - a.length),
    MERK = new Map();
  function sorte(p) {
    if (!p) return null;
    if (MERK.has(p.id)) return MERK.get(p.id);
    const k =
        p.ernte || D.ZUSATZ[p.id]
          ? SK.find(q => p.id === q || p.id.startsWith(q + '-') || (q.length > 5 && p.id.startsWith(q)))
          : null,
      s = p.id === 'kohl' ? 'kohl' : k ? D.VON[k] : null;
    MERK.set(p.id, s);
    return s;
  }
  // a kind of the planned beds stands for a plant of the planner – its months, its kilos
  function beet(art, db) {
    if (!own(D.BEET, art)) return null;
    const p = art === 'kohl' ? D.KOHL : db && db.byId.get(D.BEET[art]);
    return p ? { s: sorte(p), p } : null;
  }
  const vonArt = (art, db) => {
    const q = beet(art, db);
    if (q) return q.s ? q : null;
    const p = db && db.byId.get(art),
      s = p && sorte(p);
    return s ? { s, p } : null;
  };
  // the plants of a planned bed gathered to what one harvests in one go: L [{ n, art, x, y, z, h }] (GPKUECHE.pflanzen), soll: the kilos the whole bed
  // gives in a year (gp_jahre.js; none: as the plants say) → [{ art, s, p, k, x, y, z, pts, n: [numbers] }]
  const HAND = {
    moehre: 6,
    zwiebel: 5,
    lauch: 4,
    kartoffel: 3,
    salat: 2,
    mangold: 2,
    erdbeere: 4,
    petersilie: 2,
    schnittlauch: 2,
    thymian: 2,
    ringelblume: 2,
  };
  function gruppen(L, db, soll) {
    const V = [];
    for (const q of L) {
      const v = vonArt(q.art, db);
      if (v && fenster(v.p)) V.push(Object.assign({ v }, q));
    }
    const roh = V.reduce((a, q) => a + kgJahr(q.v.p, 3, 'b'), 0),
      f = soll && roh ? clamp(soll / roh, 0.08, 2.5) : 1,
      out = [];
    while (V.length) {
      const a = V.shift(),
        G = [a],
        N = HAND[a.v.s] || 1;
      while (G.length < N) {
        let bi = -1,
          bd = 0.62;
        V.forEach((q, i) => {
          if (q.art !== a.art) return;
          const d = min(...G.map(g => Math.hypot(g.x - q.x, g.y - q.y)));
          if (d < bd) {
            bd = d;
            bi = i;
          }
        });
        if (bi < 0) break;
        G.push(V.splice(bi, 1)[0]);
      }
      const m = k => G.reduce((x, q) => x + q[k], 0) / G.length;
      out.push({
        art: a.art,
        s: a.v.s,
        p: a.v.p,
        k: f * G.length,
        x: m('x'),
        y: m('y'),
        z: m('z'),
        pts: G.map(q => ({ x: q.x, y: q.y, z: q.z, h: q.h || 1, kind: q.kind, hw: q.hw, k: q.k })),
        n: G.map(q => q.n),
      });
    }
    return out;
  }
  // ---------------- times ----------------
  const jahrVon = tag => new Date(tag * 864e5).getUTCFullYear(),
    doyVon = tag => {
      const d = new Date(tag * 864e5);
      return round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1;
    };
  function fenster(p) {
    if (p.ernte) return GPBLUETE.erntetage(p);
    const z = D.ZUSATZ[p.id];
    return z ? [GPBLUETE.TAG1[z.monate[0] - 1], GPBLUETE.TAG1[z.monate[1]] - 1] : null;
  }
  const drin = (d, f) => (f[0] <= f[1] ? d >= f[0] && d <= f[1] : d >= f[0] || d <= f[1]),
    laenge = f => (f[0] <= f[1] ? f[1] - f[0] + 1 : 366 - f[0] + f[1]);
  // „Ende Juli“, „Mitte September“
  function wann(d) {
    d = ((round(d) - 1) % 366) + 1;
    let m = 0;
    while (m < 11 && d >= GPBLUETE.TAG1[m + 1]) m++;
    const t = d - GPBLUETE.TAG1[m] + 1;
    return (t <= 10 ? 'Anfang ' : t <= 20 ? 'Mitte ' : 'Ende ') + M.monthName(m + 1);
  }
  const einj = p => p.form === 'einjaehrig' || p.schicht === 'wurzel';
  // from which summer on it bears: annuals and herbs in their first, the others as the planner says (GPMODEL.bearingAge)
  function traegtAb(p) {
    if (einj(p) || (p.schicht === 'kraut' && p.id !== 'rhabarber')) return 0;
    return M.bearingAge(p);
  }
  // the kilos of one year: annuals and roots all of it, the others growing in – as gp_jahre.js ernte()
  function kgJahr(p, alter, seed) {
    if (p.ernte && Array.isArray(p.ernte.kg_jahr) && einj(p)) return (p.ernte.kg_jahr[0] + p.ernte.kg_jahr[1]) / 2;
    if (einj(p)) return M.kgFull(p);
    const a = p.schicht === 'kraut' && p.id !== 'rhabarber' ? max(1, alter) : alter;
    if (!p.ernte) return M.kgFull(p);
    return M.harvestKg(p, floor(a + 1e-6), seed);
  }
  const grossE = t => t.charAt(0).toUpperCase() + t.slice(1);
  // ---------------- ripe or not, in one sentence ----------------
  // o: { s, p, tag, alter (years in the ground; null: not yet), seed, m: { t, j, kg } | null, k: a factor on the year's kilos (a bed's share) }
  function stand(o) {
    const q = S[o.s],
      p = o.p,
      f = p && fenster(p);
    if (!q || !f) return { reif: false, warum: 'nichts', satz: 'Hier gibt es nichts zu ernten.' };
    const doy = doyVon(o.tag),
      j = jahrVon(o.tag),
      m = o.m && o.m.j === j ? o.m : null,
      ab = traegtAb(p);
    if (o.alter === null || o.alter === undefined || o.alter + 1e-6 < ab) {
      const n = ab - floor(o.alter || 0);
      return {
        reif: false,
        warum: 'jung',
        satz: `${p.name} ist noch zu jung. ${n <= 1 ? 'Nächstes Jahr' : 'In ' + n + ' Jahren'} gibt es die erste Ernte.`,
      };
    }
    // a season that wraps the year (leek, kale) counts from its autumn
    const saison = f[0] > f[1] && doy <= f[1] ? j - 1 : j,
      mS = o.m && (o.m.sa === undefined ? m : o.m.sa === saison ? o.m : null),
      voll = kgJahr(p, o.alter, o.seed) * (o.k || 1),
      genommen = mS ? mS.kg : 0,
      N = q.ganz ? 1 : max(1, round(laenge(f) / min(q.alle, laenge(f)))),
      je = q.ganz ? voll : voll / N;
    if (!drin(doy, f)) {
      const bis = (f[0] - doy + 366) % 366,
        vor = bis < 200;
      if (vor && bis <= 45)
        return {
          reif: false,
          warum: 'frueh',
          in: bis,
          satz: `${q.n}: noch nicht reif. Hier ist es ${wann(f[0])} so weit. Reif heißt: ${q.reif}.`,
          gruen: q.gruen ? clamp(1 - bis / q.gruen, 0, 1) : 0,
        };
      return {
        reif: false,
        warum: vor ? 'frueh' : 'vorbei',
        in: bis,
        satz: vor
          ? `${q.n} gibt es hier ab ${wann(f[0])}.`
          : `${q.n}: für dieses Jahr vorbei. Wieder ab ${wann(f[0])}.`,
      };
    }
    if (mS && genommen >= voll * 0.97)
      return {
        reif: false,
        warum: 'leer',
        satz: q.ganz
          ? 'Schon geerntet – hier ist Platz für etwas Neues.'
          : `Alles gepflückt. Nächstes Jahr gibt es wieder ${q.n}.`,
      };
    if (mS && o.tag - mS.t < q.alle && !q.ganz) {
      const n = q.alle - (o.tag - mS.t);
      return {
        reif: false,
        warum: 'gerade',
        in: n,
        satz: `Gerade geerntet. In ${n === 1 ? 'einem Tag' : n + ' Tagen'} ist wieder etwas reif.`,
      };
    }
    // what ripened since the last time: at most three pickings hang at once
    const seit = mS ? o.tag - mS.t : (doy - f[0] + 366) % 366,
      st = q.ganz ? 1 : clamp(floor(seit / q.alle) + (mS ? 0 : 1), 1, 3),
      kg = min(voll - genommen, je * st),
      n = max(1, round((kg * 1000) / q.g));
    return {
      reif: true,
      warum: 'reif',
      kg: round(kg * 1000) / 1000,
      n,
      voll,
      saison,
      satz: `${q.n}: reif – ${q.reif}.`,
      menge: menge(o.s, kg),
    };
  }
  // „etwa 400 g Tomaten“, „2 Bund Thymian“, „ein Kürbis“
  function menge(s, kg) {
    const q = S[s];
    if (!q) return '';
    if (q.bund) {
      const n = max(1, round((kg * 1000) / q.g));
      return n === 1 ? 'ein Bund ' + q.n : n + ' Bund ' + q.n;
    }
    if (q.g >= 300) {
      const n = max(1, round((kg * 1000) / q.g));
      return n === 1
        ? (/^(Kürbis|Kohlkopf|Kopf|Bund)/.test(q.e) ? 'ein ' : 'eine ') + q.e
        : n + ' ' + (q.e.startsWith('Kopf') ? 'Köpfe Salat' : q.e.startsWith('Bund') ? 'Bund ' + q.n : q.n);
    }
    return gewicht(kg) + ' ' + q.n;
  }
  function gewicht(kg) {
    if (kg >= 0.95) return M.de(kg, 1).replace(',0', '') + ' kg';
    const g = kg * 1000;
    return (g >= 100 ? round(g / 50) * 50 : max(5, round(g / 5) * 5)) + ' g';
  }
  // ---------------- where the fruit hangs ----------------
  // o: { s, x, y, z (the foot), h (height m), w (breadth m), n (pieces), seed, reif 0 … 1, zeige (most to be drawn), blatt: Float32Array of places in the very
  // crown – its leaves, three's frame, world – for trees and shrubs } → pieces [{ s, ding, o (for GPEFORM.ding), n (how many it stands for), x, y, z (site), M }]
  const { um, an, reihe, gross, stell } = GPEFORM;
  const HOCH = 2.6; // V55: metres above the foot – nobody comes near what hangs higher: it is drawn simply (gg/gg_ernte.js)
  function fruechte(o) {
    const q = S[o.s];
    if (!q || !q.sitz) return [];
    const [art, a, b, r, most0] = q.sitz,
      // V55: a grown tree shows as much as it has room for, not what a young one shows
      most = !o.blatt
        ? most0
        : round(most0 * (art === 'krone' ? clamp((o.w * o.h) / 12, 1, 3.5) : clamp(sqrt(o.w * o.h) / 1.3, 1, 1.6))),
      n = min(o.n, o.zeige === undefined ? most : min(most, o.zeige)),
      out = [],
      m = GPEFORM.MASS[q.ding] || { h: 0.05, r: 0.03 },
      zweig = art === 'stock' && q.zweig && n >= 2,
      gr = q.gross || 1,
      reif = o.reif === undefined ? 1 : o.reif;
    let i = 0,
      rest = n;
    while (rest > 0 && i < max(90, 2 * most)) {
      const k = o.seed + ':' + i,
        u1 = h01(k + 'a'),
        u2 = h01(k + 'b'),
        u3 = h01(k + 'c'),
        w = i * 2.39996 + u1 * 1.2,
        kk = floor(u1 * 4),
        O = { k: kk };
      if (reif < 1) O.reif = round(reif * 4) / 4;
      let x,
        y,
        z,
        M,
        ding = q.ding,
        nn = 1;
      i++;
      if (art === 'stock') {
        // at the stake: trusses close to the stem, the lowest first
        const T = zweig ? ceil(n / 6) : n,
          t = (i - 0.5) / T;
        z = o.h * (a + (b - a) * clamp(t, 0, 1));
        const R = zweig ? 0.012 : o.w * r * (0.5 + 0.45 * u2);
        x = cos(w) * R;
        y = sin(w) * R;
        if (zweig) {
          ding = 'tomatenrispe';
          nn = min(rest, 6);
          O.n = max(3, nn);
          O.k = kk % 2;
          z += 0.1;
          M = reihe(an(o.x + x, o.z + z, -(o.y + y)), um.y(Math.atan2(cos(w), -sin(w))));
        } else if (m.liegt)
          M = reihe(an(o.x + x, o.z + z, -(o.y + y)), um.y(u3 * 6.28), um.x(PI / 2)); // a pod hangs down
        else M = reihe(an(o.x + x, o.z + z - m.h, -(o.y + y)), um.y(u3 * 6.28));
      } else if (art === 'krone' || art === 'strauch') {
        // on the leaves of this very crown, on its outside; without them nothing (nothing hangs in the air)
        const B = o.blatt,
          N = B ? B.length / 3 : 0;
        if (!N) return [];
        let best = -1,
          bw = -1;
        for (let j = 0; j < 3; j++) {
          const c = floor(h01(k + 'q' + j) * N),
            dx = B[c * 3] - o.x,
            dz = -B[c * 3 + 2] - o.y,
            // outside, and low enough to be seen from below
            v = Math.hypot(dx, dz) - 0.25 * max(0, B[c * 3 + 1] - o.z - 2.2);
          if (v > bw) {
            bw = v;
            best = c;
          }
        }
        x = B[best * 3] - o.x;
        y = -B[best * 3 + 2] - o.y;
        // (V55: a little before its leaf, not behind it)
        const vor = min(0.035, m.h * 0.5) / (Math.hypot(x, y) || 1);
        x += x * vor;
        y += y * vor;
        z = max(0.06, B[best * 3 + 1] - o.z - m.h * gr * 0.85);
        M = reihe(an(o.x + x, o.z + z, -(o.y + y)), um.y(u3 * 6.28), um.x((u2 - 0.5) * 0.3), gross(gr));
      } else {
        // on the ground round the plant, in its heart, under the crown
        const R =
          art === 'kopf'
            ? 0
            : art === 'fall'
              ? (o.w / 2) * r * sqrt(u2)
              : art === 'rand'
                ? o.w * r * (0.74 + 0.36 * u3)
                : o.w * r * (n > 1 ? 0.7 + 0.5 * u3 : 0.5);
        x = cos(w) * R;
        y = sin(w) * R;
        z = art === 'erde' ? -m.h * 0.3 : 0;
        const e = {
          ding,
          x: o.x + x,
          y: o.z + z,
          z: -(o.y + y),
          dreh: u3 * 6.28,
          liegt: m.liegt,
          halb: m.liegt ? min(m.r, m.h / 2) : 0,
          lang: m.l,
          kipp: m.liegt ? PI / 2 : art === 'kopf' || art === 'erde' ? 0 : (u2 - 0.5) * 0.9,
          roll: 0,
        };
        M = reihe(stell(e), gross(gr * (art === 'kopf' ? o.wuchs || 1 : 1)));
      }
      const f = { s: o.s, ding, o: O, n: nn, x: o.x + x, y: o.y + y, z: o.z + z, M };
      if (z > HOCH) f.hoch = true;
      out.push(f);
      rest -= nn;
    }
    return out;
  }
  // ---------------- the basket ----------------
  const UNTEN = [
      'kartoffel',
      'kuerbis',
      'kohl',
      'zwiebel',
      'moehre',
      'quitte',
      'apfel',
      'birne',
      'lauch',
      'rhabarber',
      'walnuss',
      'haselnuss',
      'knoblauch',
      'zucchini',
      'rote-bete',
      'kohlrabi',
      'gurke',
    ],
    OBEN = ['mangold', 'gruenkohl', 'salat', 'spinat', 'radieschen', 'sonnenblume'];
  const rang = s => {
    const i = UNTEN.indexOf(s);
    return i >= 0 ? i : S[s].bund ? 60 : OBEN.includes(s) ? 50 + OBEN.indexOf(s) : 30;
  };
  const korb = {
    dazu(K, s, kg, tag) {
      if (!own(S, s) || !(kg > 0)) return K;
      const e = K.find(q => q.s === s),
        n = v => max(1, round((v * 1000) / S[s].g));
      if (e) {
        e.kg = round((e.kg + kg) * 1000) / 1000;
        e.n = n(e.kg);
        e.tag = tag;
      } else K.push({ s, kg: round(kg * 1000) / 1000, n: n(kg), tag });
      return K;
    },
    weg(K, s, kg) {
      const i = K.findIndex(q => q.s === s);
      if (i < 0) return 0;
      const e = K[i],
        g = min(kg, e.kg);
      e.kg = round((e.kg - g) * 1000) / 1000;
      e.n = max(0, round((e.kg * 1000) / S[s].g));
      if (e.kg < 0.004 || !e.n) K.splice(i, 1);
      return g;
    },
    hat: (K, s) => (K.find(q => q.s === s) || { kg: 0 }).kg,
    gewicht: K => K.reduce((a, q) => a + q.kg, 0),
    // the pieces one sees in it: of everything something, heavy things below, at most `voll` – the last picked lies on top
    stuecke(K, voll = 34) {
      const L = [];
      if (!K.length) return L;
      const gr = q => {
          const m = GPEFORM.MASS[S[q.s].ding] || { r: 0.03, h: 0.05 };
          return m.r * m.r * m.h * (m.l ? 2 : 1);
        },
        // how many of each: as many as there are, but no kind more than its share of the room
        je = K.map(q => min(q.n, max(1, round((voll / K.length) * clamp(0.00012 / gr(q), 0.12, 1.6))))),
        // as one fills a basket: hard and heavy below, soft fruit on it, salad and herbs on top
        ord = K.map((q, i) => i).sort((a, b) => rang(K[a].s) - rang(K[b].s) || gr(K[b]) - gr(K[a]));
      for (const i of ord)
        for (let n = 0; n < je[i] && L.length < voll + 12; n++)
          L.push({
            s: K[i].s,
            ding: S[K[i].s].ding === 'moehre' ? 'moehre-kurz' : S[K[i].s].ding,
            k: (i * 31 + n * 7) % 97,
          });
      return L;
    },
    text: K => K.map(q => menge(q.s, q.kg)).join(', '),
  };
  // ---------------- drying ----------------
  function trocken(s, tage) {
    const d = D.TROCKNEN[s];
    return d ? max(0, tage) / d : 0;
  }
  // the green goes in the first weeks: 0 fresh … 1 as pale as it gets (three months)
  const welk = (s, tage) => clamp(0.82 * clamp(trocken(s, tage), 0, 1) + 0.18 * clamp((tage - 14) / 76, 0, 1), 0, 1);
  function trockenSatz(s, tage) {
    const q = S[s],
      t = trocken(s, tage),
      n = q ? q.n : 'Apfelringe',
      rest = ceil((D.TROCKNEN[s] || 8) - tage);
    if (t >= 1)
      return s === 'ring'
        ? 'Apfelringe: ledrig und süß – fertig.'
        : `${n}: raschelt beim Anfassen – fertig getrocknet.`;
    if (tage < 1) return `${n}: gerade aufgehängt. Etwa ${D.TROCKNEN[s] || 8} Tage, luftig und im Schatten.`;
    return `${n}: ${t < 0.5 ? 'noch weich' : 'fast trocken'}. Noch ${rest === 1 ? 'einen Tag' : rest + ' Tage'}.`;
  }
  // ---------------- recipes ----------------
  const DAUERND = { knoblauch: 0.02 };
  // K: the basket, V: the stores { trocken: [{ s, tag, n }], glaeser: [...] }
  function rezepte(K) {
    return D.REZEPTE.map(r => {
      const nimmt = [],
        fehlt = [];
      for (const [s, kg] of Object.entries(r.braucht || {})) {
        if (korb.hat(K, s) >= kg - 1e-6) nimmt.push([s, kg]);
        else fehlt.push([s, kg]);
      }
      let haupt = null;
      if (r.eins) {
        const L = r.eins.aus
          .filter(s => korb.hat(K, s) >= r.eins.kg * 0.24)
          .sort((a, b) => korb.hat(K, b) - korb.hat(K, a));
        if (L.length) {
          haupt = L[0];
          // less than the recipe's kilo: as many jars as it gives
          nimmt.push([haupt, min(r.eins.kg, korb.hat(K, haupt))]);
        } else fehlt.push([null, r.eins.kg]);
      }
      if (r.wahl) {
        const L = r.wahl.aus.filter(s => korb.hat(K, s) > 0),
          m = r.wahl.n;
        if (L.length < m) fehlt.push([r.wahl.aus[0], 0.1, true]);
        for (const s of L.slice(0, 3))
          nimmt.push([s, S[s].bund ? S[s].g / 1000 : min(korb.hat(K, s), DAUERND[s] || 0.15), true]);
      }
      return { r, haupt, geht: !fehlt.length, nimmt, fehlt };
    });
  }
  // teas one can make now: from what hangs there dry, from the jars, or fresh from the basket → [{ s, name, c, min, wort, frisch }]
  function tees(K, V, tag) {
    const L = [];
    for (const [s, t] of Object.entries(D.TEE)) {
      const trockenDa =
          ((V && V.trocken) || []).some(q => q.s === s && trocken(s, tag - q.tag) >= 1) ||
          ((V && V.glaeser) || []).some(q => q.name.startsWith(S[s].n) && !/gelee|marmelade/i.test(q.name)),
        frisch = korb.hat(K, s) >= (S[s].g / 1000) * 0.5;
      if (trockenDa || frisch) L.push(Object.assign({ s, frisch: !trockenDa }, t));
    }
    return L;
  }
  // what is missing, in words
  function fehltSatz(q) {
    const T = q.fehlt.map(([s, kg, wahl]) =>
      s === null
        ? q.r.id === 'marmelade'
          ? 'Beeren oder Steinobst (ab 250 g)'
          : 'Obst (ab 100 g)'
        : wahl
          ? 'noch ein Gemüse dazu, zum Beispiel ' + S[s].n
          : gewicht(kg) + ' ' + S[s].n
    );
    return T.length ? 'Es fehlt: ' + T.join(', ') + '.' : '';
  }
  const MUS = s => D.MUS[s] || ['#8a2430', '#5e1620', 'Obst'];
  // the name of a dish with what is in it, its colours, how many jars
  function gericht(q) {
    const r = q.r,
      g = q.nimmt.reduce((a, e) => a + (e[2] ? 0 : e[1]), 0),
      o = {
        id: r.id,
        art: r.art,
        name: r.name,
        min: r.min,
        schritte: r.schritte,
        wort: r.wort,
        c: r.c,
        d: r.d,
        stuecke: r.stuecke,
        inhalt: r.inhalt,
        fuer: r.fuer,
      };
    if (q.haupt) {
      const m = MUS(q.haupt);
      o.c = m[0];
      o.d = m[1];
      if (r.id === 'marmelade') {
        o.name =
          m[2] === 'Holunder' || m[2] === 'Quitten'
            ? m[2] + 'gelee'
            : m[2] === 'Obst'
              ? 'Marmelade'
              : m[2] + (/n$|r$|h$/.test(m[2]) ? 'marmelade' : '-Marmelade');
        o.glaeser = max(1, floor(r.glas * (g / r.eins.kg) + 1e-6));
        o.stoff = GPBLUETE.misch(m[0], '#ffffff', 0.12);
      } else o.name = m[2] + 'kompott';
      o.schritte = r.schritte.map(t => t.replace('Obst', S[q.haupt].n));
    } else if (r.art === 'glas') {
      const haupt = Object.keys(r.braucht)[0];
      o.glaeser = r.glas;
      o.stoff = r.stoff;
      o.deckel = r.deckel;
      o.haupt = haupt;
    }
    // what is in the soup shows
    const dazu = q.nimmt.filter(e => e[2]).map(e => e[0]);
    if (dazu.length && (r.art === 'topf' || r.art === 'pfanne')) {
      const F = {
        bohne: '#5f8f36',
        lauch: '#a9c06a',
        zwiebel: '#e9dcb6',
        kohl: '#b9c98e',
        mangold: '#3f6a30',
        gruenkohl: '#3c5f3c',
        zucchini: '#9db35a',
        erbse: '#79ad48',
        moehre: '#dd7420',
        tomate: '#cf3a1c',
        knoblauch: '#efe6cf',
        kohlrabi: '#dfe8c0',
        spinat: '#2f6428',
        paprika: '#c3261a',
      };
      const L = dazu.map(s => F[s]).filter(Boolean);
      if (L.length && o.stuecke) o.stuecke = [...(o.stuecke || []).slice(0, 2), ...L];
    }
    o.kraut = dazu.some(s => S[s].bund);
    o.dazu = dazu;
    return o;
  }
  function kochen(q, K) {
    if (!q || !q.geht) return null;
    const g = gericht(q);
    for (const [s, kg] of q.nimmt) korb.weg(K, s, kg);
    g.nimmt = q.nimmt.map(([s, kg]) => [s, kg]);
    return g;
  }
  // ---------------- the state as it is stored ----------------
  const LEER = () => ({
    v: 1,
    korb: [],
    platz: null,
    trocken: [],
    glaeser: [],
    geerntet: {},
    jahr: {},
    nr: 1,
    steht: null, // natur-korb: where the basket was set down { x, y, z, a, art }
    teller: [], // … and the plates { g: the dish (gp_gerichte.js rein), rest, x, y, z, a, art, hand }
  });
  function sanitize(v) {
    const o = LEER();
    if (!v || typeof v !== 'object' || v.v !== 1) return o;
    const num = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b,
      tagOk = x => Number.isInteger(x) && x > 0 && x < 200000;
    for (const e of (Array.isArray(v.korb) ? v.korb : []).slice(0, 60))
      if (e && own(S, e.s) && num(e.kg, 0.001, 500))
        o.korb.push({
          s: e.s,
          kg: round(e.kg * 1000) / 1000,
          n: max(1, round((e.kg * 1000) / S[e.s].g)),
          tag: tagOk(e.tag) ? e.tag : 1,
        });
    for (const e of (Array.isArray(v.trocken) ? v.trocken : []).slice(0, 40))
      if (e && (e.s === 'ring' || (own(S, e.s) && own(D.TROCKNEN, e.s))) && tagOk(e.tag))
        o.trocken.push({ s: e.s, tag: e.tag });
    for (const e of (Array.isArray(v.glaeser) ? v.glaeser : []).slice(0, 48))
      if (e && typeof e.name === 'string' && e.name.length <= 40 && /^#[0-9a-f]{6}$/i.test(e.c || '') && tagOk(e.tag))
        o.glaeser.push({
          name: e.name.replace(/[<>&"]/g, ''),
          c: e.c,
          d: /^#[0-9a-f]{6}$/i.test(e.d || '') ? e.d : e.c,
          stoff: /^#[0-9a-f]{6}$/i.test(e.stoff || '') ? e.stoff : null,
          tag: e.tag,
          st: !!e.st,
        });
    if (typeof v.platz === 'string' && /^[a-z0-9:-]{1,40}$/i.test(v.platz)) o.platz = v.platz;
    const ort = q =>
      q && num(q.x, -5000, 5000) && num(q.y, -5000, 5000) && num(q.z, -50, 500) && num(q.a, -1000, 1000)
        ? Object.assign(
            { x: q.x, y: q.y, z: q.z, a: q.a, art: ['platte', 'kueche'].includes(q.art) ? q.art : 'boden' },
            // (natur-korb: the very place, [x, y, heading, garden turned or not] – x and y above are the drawing's and may be a step beside it)
            Array.isArray(q.e) && q.e.length === 4 && q.e.every(w => num(w, -5000, 5000)) ? { e: q.e.slice() } : null
          )
        : null;
    o.steht = ort(v.steht);
    for (const q of (Array.isArray(v.teller) ? v.teller : []).slice(0, 6)) {
      const w = ort(q);
      if (!w || !q.g || typeof q.g !== 'object' || Array.isArray(q.g) || !num(q.rest, 0, 1)) continue;
      o.teller.push(Object.assign({ g: q.g, rest: q.rest }, w, q.hand === true ? { hand: true } : null));
    }
    if (v.geerntet && typeof v.geerntet === 'object' && !Array.isArray(v.geerntet))
      for (const [k, e] of Object.entries(v.geerntet).slice(-400))
        if (k.length <= 90 && e && tagOk(e.t) && num(e.kg, 0, 1000)) {
          o.geerntet[k] = { t: e.t, j: jahrVon(e.t), kg: round(e.kg * 1000) / 1000 };
          if (Number.isInteger(e.sa)) o.geerntet[k].sa = e.sa;
        }
    if (v.jahr && typeof v.jahr === 'object' && !Array.isArray(v.jahr))
      for (const [j, m] of Object.entries(v.jahr).slice(0, 60))
        if (/^\d{4}$/.test(j) && m && typeof m === 'object')
          for (const [s, kg] of Object.entries(m))
            if (own(S, s) && num(kg, 0, 10000)) (o.jahr[j] = o.jahr[j] || {})[s] = round(kg * 1000) / 1000;
    return o;
  }
  // a harvest entered: where, what, how much
  function merke(Z, key, s, kg, tag, saison) {
    const j = jahrVon(tag),
      sa = saison ?? j,
      e = Z.geerntet[key];
    Z.geerntet[key] = { t: tag, j, sa, kg: round(((e && (e.sa ?? e.j) === sa ? e.kg : 0) + kg) * 1000) / 1000 };
    const J = (Z.jahr[j] = Z.jahr[j] || {});
    J[s] = round(((J[s] || 0) + kg) * 1000) / 1000;
    return Z;
  }
  return {
    SORTEN: S,
    DATEN: D,
    sorte,
    beet,
    vonArt,
    gruppen,
    fenster,
    wann,
    doyVon,
    jahrVon,
    traegtAb,
    kgJahr,
    stand,
    menge,
    gewicht,
    fruechte,
    korb,
    trocken,
    welk,
    trockenSatz,
    rezepte,
    tees,
    fehltSatz,
    gericht,
    kochen,
    MUS,
    LEER,
    sanitize,
    merke,
    grossE,
  };
})();
