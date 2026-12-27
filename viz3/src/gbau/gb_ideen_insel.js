// ===================== v27-insel: a forest garden on this plot (GBIDINSEL, pure) =====================
// Falko, 23.12.2026: „aus Waldgartenperspektive und aus Ökosystemperspektive … ich möchte mich auch von dem Garten ernähren können und er soll sich möglichst mit
// wenig Aufwand aber selbst erhalten können“. The finished garden „Waldgarten“ (gb_ideen_gaerten.js) is a clearing in the sun with plant islands round it, wet-loving
// shrubs towards the brook and a corner that is left alone. The islands are those of the shelf „Ecken“ (gb_szenen_inseln.js): the recipe is read here as plain
// lists and laid out by the generator's own rules, so nothing stands on a trail, in a crown or too near the border – and the garden gives way when Falko
// corrects what stands there today.
//   waldlichtung a glade of short grass and flowers where the sun is longest, a bench on its north side, fruit trees behind and beside it – its south stays open
//   insel-…      each island a piece of its own, how it lies is said in organ.inseln: [{ id, g, zu: [headings one looks in], sonne: hours in June, nah, baum }]
//                nah: 'lichtung' beside the clearing ('nord': on its north side, where a tree shades nobody) · 'haus' near the kitchen · 'rand' along the border · 'ruhe' far from the yard · 'sitz' where one sits
//                baum: 'apple' | 'cherry' – round the old tree of today
//   bachwald     elder, willow, honeyberries on the ground that stays wet, their gap where the bench looks at the water
//   wildecke     dead wood, stones, leaves, a house for the hedgehog where nobody walks; nesting boxes at the fruit trees
import { GBSZINSELN } from './gb_szenen_inseln.js';
export const GBIDINSEL = X => {
  const { N, F, clamp, weit, richt, inP, edgeDist, feld, satz, ziel, platz, himmel } = X,
    { suchePfl, passtPfl, pflanz, entferne, legForm, passtForm, umwelt, istBaum, passt, leg } = X,
    { ding, mitteFuer } = X.Z3,
    { sin, cos, PI, max, min, abs, hypot, floor } = Math,
    RAD = PI / 180,
    BY = new Map(GBSZINSELN.map(z => [z.id, z])),
    // (what the beds' own mixtures bring already is not planted once more, plant by plant, in a whole garden)
    IM_BEET = new Set([
      'narzisse',
      'schnittlauch',
      'gartenerdbeere',
      'walderdbeere',
      'baerlauch',
      'waldmeister',
      'minze',
      'akelei',
      'kapuzinerkresse',
    ]),
    STUECK = {};
  // mulberry32, as in gb_szenen.js
  function zufall(s) {
    let a = (Math.imul((s | 0) + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // an island as lists in its own frame: x to the right, y ahead, turns clockwise from ahead
  function plan(id, g, k) {
    const Z = BY.get(id);
    if (!Z) return null;
    const R = zufall(k * 97 + g * 13 + 5),
      r = (a, b) => a + (b - a) * R(),
      L = { id, beete: [], wege: [], dinge: [], bauten: [], pflanzen: [] },
      nichts = () => null;
    Z.baue({
      g,
      k,
      R,
      r,
      oft: p => R() < p,
      eins: A => A[floor(R() * A.length) % A.length],
      gr: (a, b, c) => [a, b, c][g],
      gibt: () => true,
      ring: (a, q, mx = 0, my = 0) => [mx + sin(a * RAD) * q, my + cos(a * RAD) * q],
      beet: (P, art) => void L.beete.push({ art: 'beet', P, o: { pflanzung: art, rand: 'weich' } }),
      wiese: (P, art) => void L.beete.push({ art: 'wiese', P, o: { wiese: art } }),
      platz: (x, y, wx, dy, belag, rand, dreh = 0) => {
        const c = cos(dreh * RAD),
          s = sin(dreh * RAD);
        L.beete.push({
          art: 'platz',
          P: F.rund(wx, dy, floor(R() * 900), { wellig: 0.1 }).map(p => [
            x + p[0] * c + p[1] * s,
            y - p[0] * s + p[1] * c,
          ]),
          o: { belag: belag === 'mulch' ? 'splitt' : belag, rand: 'weich' },
        });
      },
      maehen: nichts,
      ufer: nichts,
      seil: nichts,
      wand: nichts,
      weg: (P, b, belag) => void L.wege.push({ P, b, belag }),
      stell: (ids, x, y, w = 0, q = {}) => void L.dinge.push({ ids, x, y, w, q }),
      bau: (ids, x, y, w = 0, o = {}) => void L.bauten.push({ ids, x, y, w, o }),
      pflanze: (i, x, y, q = {}) =>
        void (IM_BEET.has(i) || L.pflanzen.push({ id: i, x, y, baum: !!q.baum, fest: !!q.fest })),
    });
    L.r = max(...L.beete.flatMap(b => b.P.map(p => hypot(p[0], p[1]))));
    return L;
  }
  // the island's frame at m, looking in the compass direction a → the garden's metres
  const setzer = (m, a) => {
    const u = richt(a),
      v = richt(a + 90);
    return (x, y) => [m[0] + v[0] * x + u[0] * y, m[1] + v[1] * x + u[1] * y];
  };
  const RULE = { beet: 'stauden', wiese: 'wiese', platz: 'platten' };
  // may the island lie there? every bed must, and every plant it is nothing without (fehlt: how many of those may stay away)
  // v51: at the foot of an old tree one of its beds may stay away as well (the workshop stands beside the cherry): a tree cannot step aside for the island
  function passtInsel(W, L, m, a, q, fehlt = 0) {
    const an = setzer(m, a),
      E = umwelt(W);
    if (E.innen(m[0], m[1]) < 1 || E.klar(m[0], m[1]) < (q.baum ? -9 : 0.3)) return null;
    // first a cheap look at the outlines on the raster (most places fall here), then the exact rules
    const G = W.gang,
      K = W.L,
      weg = [], // the beds that stay away
      teil = q.baum && fehlt > 0 && L.beete.length > 1;
    for (const b of L.beete) {
      const frei = b.P.every(p => {
        const z = an(p[0], p[1]);
        if (E.innen(z[0], z[1]) < 0.7 || (!q.baum && E.klar(z[0], z[1]) < 0.12)) return false;
        const k = K.idx(z[0], z[1]);
        return k >= 0 && !(G && G[k]);
      });
      if (frei) continue;
      if (!teil) return null;
      weg.push(b);
    }
    const imWeg = p => weg.some(b => inP([p.x, p.y], b.P));
    let ohne = 0;
    for (const p of L.pflanzen) {
      if (!p.fest || (p.baum && q.baum) || imWeg(p)) continue;
      const P = W.db.byId.get(p.id),
        z = an(p.x, p.y);
      if (P && !passtPfl(W, P, z[0], z[1], { licht: false }) && (istBaum(P) || ++ohne > fehlt)) return null;
    }
    const B = [];
    for (const b of L.beete) {
      if (weg.includes(b)) continue;
      const e = { b, P: b.P.map(p => an(p[0], p[1])) };
      e.U = N.umriss(b.art, e.P);
      if (
        b.art === 'platz' ||
        (passtForm(W, RULE[b.art], e.U, { fuge: 0.35, luft: 0.35, rand: 0.75, stammOk: !!q.baum }) &&
          // (the hedge of today stays: a bed may lie at a shrub's foot, not where it stands – as gb_strauch_rein.js weicht())
          !(W.L.site.busch || []).some(s => inP([s[0], s[1]], e.U) && edgeDist(s[0], s[1], e.U) > 0.15))
      ) {
        B.push(e);
        continue;
      }
      if (!teil) return null;
      weg.push(b);
    }
    if (weg.length && !B.some(e => e.b.art === 'beet')) return null;
    // one comes in from ahead: that ground is free
    const tor = L.wege.length ? L.wege[0].P : null,
      z = tor ? (hypot(...tor[0]) > hypot(...tor[tor.length - 1]) ? tor[0] : tor[tor.length - 1]) : [0, L.r + 0.6],
      vor = an(z[0], z[1]);
    if (E.innen(vor[0], vor[1]) < 0.9 || E.klar(vor[0], vor[1]) < 0.45) return null;
    // … and light enough for what the island is nothing without, now and when all of it has grown (last: that is the longest sum)
    ohne = 0;
    for (const p of L.pflanzen) {
      if (!p.fest || (p.baum && q.baum) || imWeg(p)) continue;
      const P = W.db.byId.get(p.id),
        y = an(p.x, p.y);
      if (P && !passtPfl(W, P, y[0], y[1]) && (istBaum(P) || ++ohne > fehlt)) return null;
    }
    return { an, B, vor, imWeg };
  }
  // … and its plants, beds, things: what finds no room stays away
  function legInsel(W, L, a, T, st, q) {
    const da = [],
      db = W.db;
    for (const p of L.pflanzen) {
      if ((p.baum && q.baum) || T.imWeg(p)) continue;
      const P = db.byId.get(p.id),
        z = T.an(p.x, p.y).map(v => Math.round(v * 10) / 10);
      if (!P) continue;
      const holz = istBaum(P) || P.schicht === 'strauch';
      if (!passtPfl(W, P, z[0], z[1], { licht: holz ? undefined : false, krone: !q.baum })) {
        // a shrub gives way a little
        let n = null;
        if (holz)
          for (let s = 0.4; s < 1 && !n; s += 0.4)
            for (let i = 0; i < 8 && !n; i++) {
              const y = [z[0] + cos((i * PI) / 4) * s, z[1] + sin((i * PI) / 4) * s].map(v => Math.round(v * 10) / 10);
              if (T.B.some(e => inP(y, e.U)) && passtPfl(W, P, y[0], y[1], { krone: !q.baum })) n = y;
            }
        if (!n) continue;
        z[0] = n[0];
        z[1] = n[1];
      }
      da.push(pflanz(W, p.id, z[0], z[1], st));
    }
    const beete = [];
    for (const e of T.B) {
      if (e.b.art === 'platz' && !passtForm(W, 'platten', e.U, { fuge: 0, luft: 0.2, rand: 0.75 })) continue;
      beete.push(
        legForm(
          W,
          e.b.art,
          e.P,
          e.b.o,
          st,
          e.b.art === 'platz' ? { typ: 'platten', hof: true } : e.b.art === 'beet' ? { pad: 0.35 } : {}
        )
      );
    }
    for (const d of L.dinge) {
      const z = T.an(d.x, d.y),
        blick = Array.isArray(d.w) ? T.an(d.w[0], d.w[1]) : a + d.w;
      ding(W, d.ids, z[0], z[1], blick, {
        st,
        spiel: d.q.kern ? 0.5 : 0.75,
        auf: d.q.auf,
        luft: 0.05,
        amHaus: !!q.baum,
        hecke: true,
      });
    }
    for (const d of L.bauten) {
      const typ = d.ids.find(i => X.typ(i)),
        z = T.an(d.x, d.y),
        u = Array.isArray(d.w) ? T.an(d.w[0], d.w[1]) : null,
        az = u ? Math.atan2(u[0] - z[0], u[1] - z[1]) / RAD : a + d.w;
      if (typ) stellBau(W, typ, d.o, z, SUED[typ] ? zurSonne(az, SUED[typ]) + 90 : az + 90, st);
    }
    return { da, beete };
  }
  // what wants the sun or the lee: its front turns to within a few degrees of that compass direction, whatever the island looks at
  const SUED = { insektenhotel: 165, steinhaufen: 180, igelhaus: 130, nistkasten: 112 },
    zurSonne = (a, s) => s + clamp(((a - s + 540) % 360) - 180, -22, 22);
  // a small thing of the catalogue near z
  function stellBau(W, typ, o, z, az, st, weitM = 1) {
    for (let s = 0; s <= weitM + 1e-6; s += 0.5)
      for (let i = 0; i < (s ? 8 : 1); i++) {
        const x = Math.round((z[0] + cos((i * PI) / 4) * s) * 10) / 10,
          y = Math.round((z[1] + sin((i * PI) / 4) * s) * 10) / 10;
        if (passt(W, typ, o, x, y, az, { frei: true, aufTyp: ['wiese'], gangHalten: true }))
          return leg(W, typ, o, x, y, az, st);
      }
    return null;
  }
  // ---------------- the clearing ----------------
  // A forest garden lives from its glades: what bears fruit wants half a day of sun. So the glade comes first, long from north to south where the sun is longest;
  // whoever sits at its north end has the trees behind and the light in front
  STUECK.waldlichtung = W => {
    if (!W.db) return false;
    const st = 'waldlichtung',
      L = W.L,
      O = W.organ,
      pal = W.pal || {},
      mx = (L.box[0] + L.box[1]) / 2,
      my = (L.box[2] + L.box[3]) / 2;
    for (const [w, d] of [
      [8.4, 12],
      [7.6, 10.5],
      [6.8, 9],
      [6, 7.5],
    ]) {
      let best = null;
      const forme = [0, 14, -14, 26].map(dr => {
        const c = cos(dr * RAD),
          s = sin(dr * RAD);
        return N.niere(w, d, W.seed + dr, { bucht: 0.14, wellig: 0.1 }).map(p => [
          p[0] * c - p[1] * s,
          p[0] * s + p[1] * c,
        ]);
      });
      const C = [];
      for (let y = Math.ceil(L.box[2]) + d / 2; y <= L.box[3] - d / 2; y += 1)
        for (let x = Math.ceil(L.box[0]); x <= L.box[1]; x += 1) {
          if (feld(W, 'dG', x, y) < 3 || feld(W, 'dBau', x, y) < 3 || feld(W, 'dB', x, y) < 14) continue;
          let s = 0;
          for (const [a, b] of [
            [0, 0],
            [0, 0.36],
            [0, -0.36],
            [0.36, 0],
            [-0.36, 0],
          ])
            s += feld(W, 's6', x + a * w, y + b * d) / 5;
          // (the young trees of today grow up: a glade with an apple in its middle is none in ten years)
          for (const t of L.site.young || []) if (abs(t[0] - x) < w / 2 && abs(t[1] - y) < d / 2) s -= 2.2;
          C.push({
            x,
            y,
            v: 0.55 * s - 0.11 * abs(y - (my + 1)) - 0.03 * abs(x - mx) + 0.5 * F.rnd(x * 3 + y * 11, W.seed),
          });
        }
      C.sort((a, b) => b.v - a.v);
      suche: for (const c of C.slice(0, 300))
        for (const f of forme) {
          const P = f.map(p => [c.x + p[0], c.y + p[1]]);
          if (!passtForm(W, 'wiese', N.umriss('wiese', P), { rand: 1.5, luft: 0.8, bach: 10.4 })) continue;
          best = { c, P };
          break suche;
        }
      if (!best) continue;
      // (fest: the ways go round it)
      const e = legForm(W, 'wiese', best.P, { wiese: (O.wiese || ['margerite'])[0] }, st, { fest: true }),
        m = [e.cx, e.cy];
      W.ankerE = W.ankerE || e;
      // the seat at its north end, on a deck of its own
      let sitz = null;
      for (const a of [0, 25, -25, 50, -50]) {
        const u = richt(a);
        let t = 1;
        while (t < 12 && inP([m[0] + u[0] * t, m[1] + u[1] * t], e.poly)) t += 0.2;
        for (const [dw, dd] of [
          [4.2, 3],
          [3.4, 2.5],
        ]) {
          const z = [m[0] + u[0] * (t + dd / 2 + 0.15), m[1] + u[1] * (t + dd / 2 + 0.15)],
            Q = F.rund(dw, dd, W.seed + 4, { wellig: 0.05 }).map(p => {
              const v = richt(a + 90);
              return [z[0] + v[0] * p[0] + u[0] * p[1], z[1] + v[1] * p[0] + u[1] * p[1]].map(
                q => Math.round(q * 100) / 100
              );
            });
          if (!passtForm(W, 'platten', N.umriss('platz', Q), { fuge: 0.02, rand: 1, luft: 0.4 })) continue;
          const D = legForm(W, 'platz', Q, { belag: O.sitz || 'holz', rand: 'weich' }, st, {
              typ: 'platten',
              hof: true,
            }),
            b = ding(W, ['stammbank', 'bank'], z[0] + u[0] * 0.55, z[1] + u[1] * 0.55, a + 180, {
              st,
              spiel: 0.5,
              auf: [[['kissen-decke'], 0.42, 0, 0, 'sitz']],
            });
          if (b) {
            ding(W, ['laternen-gruppe', 'laterne'], ...at(b.it, 1.35, 0.15), a + 180, { st, spiel: 0.5 });
            (W.sicht = W.sicht || {})[st] = { m: [b.cx, b.cy], a: (a + 180) % 360 };
          }
          sitz = { D, b, a };
          break;
        }
        if (sitz) break;
      }
      ziel(W, sitz ? [sitz.D.cx, sitz.D.cy] : m, 2, 2);
      W.lichtung = { e, sitz, baeume: [] };
      platz(W, st, e, null);
      W.stuecke.includes(st) || W.stuecke.push(st);
      satz(
        W,
        10,
        () =>
          `In der Mitte liegt eine Lichtung (${Math.round(F.inhalt(e.poly))} m²), dort, wo die Sonne am längsten scheint${W.lichtung.baeume.length ? '; nach Norden hin wird es höher: ' + [...new Set(W.lichtung.baeume.map(t => t.p.name.replace(/ \(.*/, '')))].slice(0, 4).join(', ') : ''}. Nach Süden bleibt sie offen, so bekommt jede Insel ringsum ihr Licht${sitz && sitz.b ? ', und die Bank an ihrem Nordrand hat es den ganzen Tag im Gesicht' : ''}.`
      );
      return true;
    }
    return false;
  };
  // … and its trees, once the main way is drawn: they stand off it
  STUECK.lichtungsbaeume = W => {
    if (!W.db || !W.lichtung) return false;
    const st = 'lichtungsbaeume',
      O = W.organ,
      pal = W.pal || {},
      { e, sitz } = W.lichtung,
      m = [e.cx, e.cy];
    // small fruit trees behind it and along its sides, never to the south: their shade falls outwards
    const ids = (pal.gehoelz || []).filter(id => W.db.byId.has(id)),
      n = O.randbaeume ?? 5,
      B = [];
    for (let i = 0; i < ids.length * 2 && B.length < n; i++) {
      const id = ids[i % ids.length],
        R0 = X.endBreite(W.db.byId.get(id)) / 2,
        c = suchePfl(W, id, {
          box: [m[0] - 13, m[0] + 13, m[1] - 7, m[1] + 15],
          max: 700,
          wert: (x, y) => {
            if (inP([x, y], e.poly)) return -Infinity;
            const a = (Math.atan2(x - m[0], y - m[1]) / RAD + 360) % 360,
              nord = min(a, 360 - a);
            if (nord > 112) return -Infinity;
            if (sitz && weit([sitz.D.cx, sitz.D.cy], [x, y]) < R0 + 1.6) return -Infinity;
            let v = -abs(edgeDist(x, y, e.poly) - (0.6 * R0 + 1 + 1.4 * F.rnd(i, W.seed))) - 0.008 * nord;
            for (const t of B) if (hypot(t.x - x, t.y - y) < 0.92 * (R0 + t.r)) v -= 3;
            return v;
          },
        });
      if (c) B.push(pflanz(W, id, c.x, c.y, st));
    }
    // at the foot of each what is eaten and covers the ground – grass there takes a young tree's water and nitrogen –, and beside two of them a shrub that
    // brings nitrogen from the air
    const sammler = (pal.sammler || []).filter(id => W.db.byId.has(id));
    for (const [i, t] of B.entries()) {
      if (i < sammler.length) {
        // (near enough that their roots meet)
        const c = suchePfl(W, sammler[i], {
          box: [t.x - 3.5, t.x + 3.5, t.y - 3.5, t.y + 3.5],
          schritt: 0.5,
          max: 200,
          wert: (x, y) => -abs(weit([t.x, t.y], [x, y]) - 1.9) - 0.05 * (y - t.y),
        });
        if (c) pflanz(W, sammler[i], c.x, c.y, st);
      }
      fussbeet(W, t, i, (O.beet || ['essbar'])[0], st, { weit: true });
    }
    if (!B.length) return false;
    W.lichtung.baeume = B;
    W.stuecke.push(st);
    return true;
  };
  const at = (it, x, y) => {
    const u = richt(it.az - 90),
      v = richt(it.az);
    return [it.x + v[0] * x + u[0] * y, it.y + v[1] * x + u[1] * y];
  };
  // ---------------- the islands ----------------
  // one piece each: the garden is laid in slices, nobody waits for all of them at once
  for (const [nr, id] of [...BY.keys()].entries())
    STUECK[id] = W =>
      insel(
        W,
        (W.organ.inseln || []).find(q => q.id === id) || { id, g: 0, zu: [180, 150, 210], sonne: 8, nah: 'ruhe' },
        nr
      );
  function insel(W, q, nr) {
    if (!W.db) return false;
    const S = W.L.site,
      E = umwelt(W),
      A = W.ankerE,
      haus = W.L.haus,
      box = W.L.box,
      gelegt = (W.inseln = W.inseln || []);
    for (const g of q.g > 0 ? [q.g, q.g - 1] : [q.g]) {
      const Ls = [0, 1].map(i => plan(q.id, g, W.seed * 3 + nr * 7 + i)).filter(Boolean),
        C = [];
      if (!Ls.length) return false;
      const r = Ls[0].r,
        wert = (x, y) => {
          const s6 = feld(W, 's6', x, y);
          let v = 0.32 * min(s6, 13) - 0.9 * max(0, (q.sonne || 0) - s6);
          if (q.nord && A) v += 0.16 * clamp(y - A.cy, -12, 12);
          if (q.nah === 'lichtung' && A)
            v -= 0.22 * abs((inP([x, y], A.poly) ? -1 : 1) * edgeDist(x, y, A.poly) - (r * 0.8 + 0.6));
          if (q.nah === 'haus' && haus) v -= 0.11 * weit([x, y], [haus.x, haus.y]);
          if (q.nah === 'rand') v -= 0.5 * abs(feld(W, 'dG', x, y) - 3.4) + 0.05 * abs(y - (A ? A.cy : 0));
          if (q.nah === 'ruhe') v += 1.6 * feld(W, 'ruhe', x, y) - 0.05 * max(0, y - (box[2] + 14));
          if (q.nah === 'sitz' && A) v -= 0.12 * weit([x, y], [A.cx, A.cy]);
          // one island does not crowd the next
          for (const o of gelegt) v -= 0.5 * max(0, (o.r + r) * 0.95 - weit(o.m, [x, y]));
          return v;
        };
      if (q.baum) {
        for (const t of S.trees || [])
          if (t[4] === q.baum && inP([t[0], t[1]], S.boundary)) C.push({ x: t[0], y: t[1], v: 0 });
      } else
        for (let y = Math.ceil(box[2]) + 0.5 * (W.seed % 2); y <= box[3]; y += 1)
          for (let x = Math.ceil(box[0]) + 0.5 * ((W.seed >> 1) % 2); x <= box[1]; x += 1) {
            if (E.innen(x, y) < 2 || E.bach(x, y) < 10.4 || E.klar(x, y) < 0.3) continue;
            C.push({ x, y, v: wert(x, y) + 0.25 * F.rnd(x * 7 + y * 13, W.seed + nr) });
          }
      C.sort((a, b) => b.v - a.v);
      let best = null;
      suche: for (const fehlt of [0, 1])
        for (const c of C.slice(0, fehlt ? 500 : 1800))
          for (const zu of q.zu)
            for (const L of Ls) {
              const T = passtInsel(W, L, [c.x, c.y], zu, q, fehlt);
              if (!T) continue;
              best = { L, T, a: zu, m: [c.x, c.y] };
              break suche;
            }
      if (!best) continue;
      const B = legInsel(W, best.L, best.a, best.T, q.id, q);
      gelegt.push({ id: q.id, m: best.m, r: best.L.r, a: best.a, da: B.da });
      platz(W, q.id, { cx: best.m[0], cy: best.m[1] }, null);
      // its own stepping stones, and a mown way of the garden to where they begin
      for (const w of best.L.wege) {
        const P = w.P.map(p => best.T.an(p[0], p[1])),
          U = N.umriss('weg', P, w.b);
        if (
          passtForm(W, 'platten', U, { fuge: 0.02, luft: 0.02, rand: 0.6, aus: B.beete.filter(e => e.art === 'platz') })
        )
          legForm(W, 'weg', P, { b: w.b, belag: w.belag, rand: 'weich' }, q.id, { typ: 'platten' });
      }
      // (logs with mushrooms, where the shade is deepest)
      if (q.pilze)
        for (const p of [
          [-2.4, -2.9],
          [2.6, -2.9],
          [-3.3, 1.9],
          [3.2, 2.2],
        ])
          if (
            ding(W, ['sz-pilzstaemme'], ...best.T.an(p[0], p[1]), best.m, {
              st: q.id,
              spiel: 0.75,
              luft: 0.1,
              amHaus: true,
            })
          )
            break;
      ziel(W, best.T.vor, 2, 0.8);
      W.ziele[W.ziele.length - 1].art = 'pfad';
      const Z = BY.get(q.id),
        h = B.da.filter(t => t.woody).map(t => t.p.name.replace(/ \(.*/, ''));
      satz(
        W,
        9 - nr * 0.5,
        `${Z.name} im ${himmel(richtungVon(W, best.m))} des Gartens${h.length ? ` (${[...new Set(h)].slice(0, 4).join(', ')})` : ''}: ${Z.gut}`
      );
      return true;
    }
    return false;
  }
  // the compass direction from the garden's middle
  const richtungVon = (W, m) => {
    const b = W.L.box;
    return (Math.atan2(m[0] - (b[0] + b[1]) / 2, m[1] - (b[2] + b[3]) / 2) / RAD + 360) % 360;
  };
  // ---------------- wet feet ----------------
  STUECK.bachwald = W => {
    if (!W.db) return false;
    const st = 'bachwald',
      E = umwelt(W),
      blick = W.stand
        .filter(s => s.st === 'bachufer' && s.it.o.moebel)
        .map(s => ({ m: [s.cx, s.cy], a: s.it.az - 90 })),
      imBlick = (x, y, r) =>
        blick.some(b => {
          const d = weit(b.m, [x, y]),
            w = abs(((Math.atan2(x - b.m[0], y - b.m[1]) / RAD - b.a + 540) % 360) - 180);
          return d < r + 1.4 || (d < 16 && w < 24 + (55 * r) / max(1, d));
        }),
      gruppen = [
        ['holunder', 'faulbaum', 'maibeere', 'maibeere', 'beinwell-bocking-14', 'minze', 'maedesuess'], // (the brimstone lays its eggs on nothing but alder buckthorn)
        ['korbweide', 'maibeere', 'maibeere', 'beinwell-bocking-14', 'minze'],
      ],
      out = [];
    for (const [g, ids] of gruppen.entries()) {
      let kopf = null;
      for (const id of ids) {
        const P = W.db.byId.get(id);
        if (!P) continue;
        const R = X.endBreite(P) / 2,
          c = suchePfl(W, id, {
            schritt: kopf ? 0.5 : 1,
            box: kopf ? [kopf.x - 5, kopf.x + 5, kopf.y - 5, kopf.y + 5] : undefined,
            max: 900,
            wert: (x, y) => {
              const d = E.bach(x, y);
              if (d < 6.4 || d > 15 || imBlick(x, y, R)) return -Infinity;
              let v = -0.35 * abs(d - (kopf ? 9.6 : 8.2));
              if (!kopf) {
                for (const t of out) if (weit([t.x, t.y], [x, y]) < 9) return -Infinity;
                return v + 0.3 * F.rnd(x * 5 + y * 3, W.seed + g);
              }
              const soll = kopf.r + R * 0.9,
                zu = weit([kopf.x, kopf.y], [x, y]);
              v -= 0.9 * abs(zu - soll);
              for (const t of out) if (t !== kopf && weit([t.x, t.y], [x, y]) < 0.85 * (t.r + R)) v -= 3;
              return v;
            },
          });
        if (!c) {
          if (!kopf) break;
          continue;
        }
        const e = pflanz(W, id, c.x, c.y, st);
        kopf = kopf || e;
        out.push(e);
      }
    }
    // (honeyberries bear only in twos)
    const mai = W.baeume.filter(t => t.id === 'maibeere');
    if (mai.length === 1 && mai[0].st === st) entferne(W, mai[0]);
    if (out.filter(t => t.woody).length < 2) return false;
    if ((W.organ.fuss || {}).weit)
      for (const [i, t] of out.entries())
        if (t.woody && t.r > 1.4) fussbeet(W, t, i, 'waldboden', st, { weit: true, bach: 6 });
    W.stuecke.push(st);
    satz(
      W,
      6,
      'Zum Bach hin wird der Garten höher und kühler: Holunder, Korbweide und Maibeeren vertragen nasse Füße, ihre Wurzeln halten den Boden, die Maibeere ist im Juni als Erste reif. Zwischen ihnen bleibt der Blick auf das Wasser frei.'
    );
    return true;
  };
  // ---------------- what every garden can do ----------------
  // (the ten gardens and eight styles looked through as a forest gardener would, with gplan/gp_waldgarten.js: nothing starves and nothing stands in the dark, but the
  // ground under the young fruit trees was bare lawn – grass takes a young tree's water and nitrogen – and nowhere was a piece of dead wood.) At the very end, so that
  // nothing else of a garden moves. organ.fuss: { art: the planting that suits the style, n: how many trees, nord: on their shaded side, strauch: under large shrubs too }
  // (q.weit: as wide as the crown is after five years, moved to where there is room – the stem stays in it; else a small round one at the stem)
  function fussbeet(W, t, i, art, st, q = {}) {
    const nord = q.nord ? 0.55 : -0.12,
      B = t.tree ? clamp(1.15 * t.r, 2.3, 3.6) : clamp(1.75 * t.r, 1.8, 3.4),
      weg = q.weit
        ? [[0, nord], [0.6, 0.2], [-0.6, 0.2], [0, -0.6], [0, 0.9], [0.8, -0.5], [-0.8, -0.5]] // prettier-ignore
        : [[0, nord]];
    return (q.weit ? [B, 0.8 * B, 0.62 * B, 0.5 * B] : [2.7, 2.3, 1.9]).some((w, nr) =>
      weg.some(z => {
        if (w < 1.5 || hypot(z[0], z[1]) > 0.42 * w) return false;
        const P = F.rund(w, w * 0.84, W.seed * 5 + i + (q.weit ? 40 * nr : 0), { wellig: 0.13 }).map(p => [
            t.x + p[0] + z[0],
            t.y + p[1] + z[1],
          ]),
          U = N.umriss('beet', P);
        if (!passtForm(W, 'stauden', U, { fuge: 0.15, luft: 0.25, rand: 0.7, stammOk: true, bach: q.bach }))
          return false;
        // (nothing in it that belongs to another piece)
        if (W.baeume.some(b => b !== t && b.st !== t.st && inP([b.x, b.y], U))) return false;
        if ((W.L.site.busch || []).some(b => inP([b[0], b[1]], U) && edgeDist(b[0], b[1], U) > 0.15)) return false;
        legForm(W, 'beet', P, { pflanzung: art, rand: W.organ.beetRand || 'weich' }, st, { pad: 0.35 });
        return true;
      })
    );
  }
  STUECK.baumfuss = W => {
    const q = W.organ.fuss,
      st = 'baumfuss';
    if (!q) return false;
    const m = W.ankerE ? [W.ankerE.cx, W.ankerE.cy] : W.L.tor,
      // (strauch: large shrubs too – hazel, elder)
      T = W.baeume
        .filter(t => t.tree || (q.strauch && t.woody && t.r > (q.weit ? 0.85 : 1.5)))
        .sort((a, b) => weit([a.x, a.y], m) - weit([b.x, b.y], m))
        // (what stands in a bed already has its ground)
        .filter(t => !q.weit || !W.flaechen.some(e => e.art === 'beet' && inP([t.x, t.y], e.poly))),
      da = [];
    for (const [i, t] of T.entries()) {
      if (da.length >= (q.n || 3)) break;
      if (fussbeet(W, t, i, q.art, st, q)) da.push(t);
    }
    if (!da.length) return false;
    W.stuecke.push(st);
    satz(
      W,
      1,
      q.art === 'waldboden'
        ? 'Unter den Bäumen wächst Waldboden statt Gras: Waldmeister, Farn und Walderdbeeren halten die Erde bedeckt und feucht.'
        : 'Am Fuß der jungen Bäume wächst kein Gras, sondern ein kleines Beet: So bleiben ihnen Wasser und Nährstoffe.'
    );
    return true;
  };
  STUECK.waldfuss = W => STUECK.baumfuss(W); // (the same before the meadows are laid: they go round it)
  // what a garden is not one without, in every mixture (organ.altholz): what found no room where it belongs lies somewhere else in the shade, away from seats and
  // ways. Last of all, so that nothing else moves
  STUECK.altholz = W => {
    const st = 'altholz',
      E = umwelt(W),
      box = W.L.box,
      sitz = W.stand.filter(s => /bank|stuhl|sessel|liege|tisch|tafel/.test(s.d || s.typ)),
      neu = [];
    for (const id of W.organ.altholz || []) {
      if (W.items.some(it => it.o && it.o.moebel && it.o.moebel[0].d === id)) continue;
      const C = [];
      for (let y = Math.ceil(box[2]); y <= box[3]; y += 1)
        for (let x = Math.ceil(box[0]); x <= box[1]; x += 1) {
          if (E.innen(x, y) < 1 || E.bach(x, y) < 10.6 || E.klar(x, y) < 0.5) continue;
          if (sitz.some(s => weit([s.cx, s.cy], [x, y]) < 3)) continue;
          // (mushrooms want it dark and damp, beetles half shade)
          const s6 = feld(W, 's6', x, y);
          C.push({
            x,
            y,
            v:
              (id === 'sz-pilzstaemme' ? -0.5 * s6 : -0.3 * abs(s6 - 6)) +
              1.2 * feld(W, 'ruhe', x, y) -
              0.1 * abs(feld(W, 'dG', x, y) - 2.4),
          });
        }
      C.sort((a, b) => b.v - a.v);
      if (C.some(c => [20, 80, 140].some(a => ding(W, [id], c.x, c.y, a, { st, spiel: 0.25, luft: 0.1 }))))
        neu.push(id);
    }
    if (!neu.length) return false;
    W.stuecke.push(st);
    satz(
      W,
      1,
      'Altes Holz darf liegen bleiben: In dem einen Stamm wohnen Käfer und Wildbienen, auf dem anderen wachsen Pilze.'
    );
    return true;
  };
  STUECK.totholz = W => {
    const st = 'totholz',
      sitz = W.stand.filter(s => /bank|stuhl|sessel|liege|tisch|tafel/.test(s.d || s.typ)),
      T = W.baeume.filter(t => t.woody).sort((a, b) => feld(W, 'dG', a.x, a.y) - feld(W, 'dG', b.x, b.y));
    for (const t of T)
      for (const a of [200, 160, 240, 120, 280, 20]) {
        const u = richt(a),
          z = [t.x + u[0] * (0.55 * t.r + 1), t.y + u[1] * (0.55 * t.r + 1)];
        if (sitz.some(s => weit([s.cx, s.cy], z) < 3.5)) continue;
        if (!ding(W, ['sz-totholz'], z[0], z[1], a + 20, { st, spiel: 0.5, luft: 0.15 })) continue;
        W.stuecke.push(st);
        satz(W, 1, 'Ein alter Stamm darf liegen bleiben: Darin wohnen Wildbienen und Käfer, darunter die Kröte.');
        return true;
      }
    return false;
  };
  // ---------------- a warm wall ----------------
  // the layer that needs no ground: a vine where a wall of today stands in the sun longest
  STUECK.rankwand = W => {
    const st = 'rankwand',
      ids = ((W.pal && W.pal.ranken) || []).filter(id => W.db && W.db.byId.has(id)),
      da = [];
    for (const id of ids) {
      const c = suchePfl(W, id, {
        schritt: 0.5,
        max: 500,
        wert: (x, y) => {
          const d = feld(W, 'dBau', x, y);
          if (d > 1.15) return -Infinity;
          // (a shelter on posts has no wall to climb)
          let wand = null,
            w0 = Infinity;
          for (const b of W.L.site.buildings) {
            const w = edgeDist(x, y, b.foot);
            if (w < w0) {
              w0 = w;
              wand = b.key;
            }
          }
          if (!wand || wand === 'carport') return -Infinity;
          for (const t of da) if (weit([t.x, t.y], [x, y]) < 2.6) return -Infinity;
          return 0.5 * feld(W, 's6', x, y) - 0.8 * d + (da.length ? -0.1 * weit([da[0].x, da[0].y], [x, y]) : 0);
        },
      });
      if (c) da.push(pflanz(W, id, c.x, c.y, st));
    }
    if (!da.length) return false;
    W.stuecke.push(st);
    satz(W, 3, 'An der wärmsten Wand klettert Wein nach oben: Er braucht kaum Boden und gibt im September Trauben.');
    return true;
  };
  // ---------------- left alone ----------------
  STUECK.wildecke = W => {
    const st = 'wildecke',
      S = W.stand.filter(s => /bank|stuhl|liege|tisch|tafel/.test(s.d || s.typ)),
      c = mitteFuer(
        W,
        2.1,
        (x, y) => {
          let v =
            1.2 * feld(W, 'ruhe', x, y) - 0.4 * abs(feld(W, 'dG', x, y) - 2.9) - 0.06 * max(0, y - (W.L.box[2] + 10));
          for (const s of S) if (weit([s.cx, s.cy], [x, y]) < 8) v -= 1.2;
          return v;
        },
        { rand: 0.8, luft: 0.3, bach: 10.4, nimm: 2, schritt: 1 }
      );
    if (!c) return false;
    const m = [c.x, c.y],
      hin = [(W.L.box[0] + W.L.box[1]) / 2, (W.L.box[2] + W.L.box[3]) / 2],
      a = Math.atan2(hin[0] - m[0], hin[1] - m[1]) / RAD,
      an = setzer(m, a),
      hat = [],
      nimm = (n, e) => e && hat.push(n);
    nimm('ein alter Stamm', ding(W, ['sz-totholz', 'sz-hackklotz'], ...an(-0.1, 0.1), a + 14, { st, spiel: 0.75 }));
    nimm(
      'Lesesteine in der Sonne',
      stellBau(W, 'steinhaufen', { w: 1.5, d: 1.2 }, an(1.75, 0.9), zurSonne(a, SUED.steinhaufen) + 90, st, 3)
    );
    nimm('ein Laubhaufen', stellBau(W, 'laubhaufen', { w: 1.5, d: 1.2 }, an(-1.9, -0.5), a + 70, st, 2.5));
    nimm('ein Igelhaus', stellBau(W, 'igelhaus', {}, an(0.6, -1.35), zurSonne(a, SUED.igelhaus) + 90, st, 2));
    if (hat.length < 2) return false;
    for (const id of ['holunder', 'hundsrose']) {
      const e = suchePfl(W, id, {
        box: [m[0] - 5.5, m[0] + 5.5, m[1] - 5.5, m[1] + 5.5],
        schritt: 0.5,
        max: 220,
        wert: (x, y) => -abs(weit(m, [x, y]) - 3.4) - 0.3 * abs(feld(W, 'dG', x, y) - 2),
      });
      if (e) pflanz(W, id, e.x, e.y, st);
    }
    // … and what peacock and small tortoiseshell, orange tip and blues need: their caterpillars eat nothing else (nobody has to walk through the nettles)
    for (const [i, id] of ['brennnessel', 'brennnessel', 'knoblauchsrauke', 'rotklee', 'weissklee'].entries()) {
      const e =
        W.db.byId.has(id) &&
        suchePfl(W, id, {
          box: [m[0] - 5, m[0] + 5, m[1] - 5, m[1] + 5],
          schritt: 0.5,
          max: 260,
          wert: (x, y) => {
            // (no nettle where one picks berries or sits)
            if (i < 2 && W.flaechen.some(q => q.art === 'beet' && weit([q.cx, q.cy], [x, y]) < q.rad + 1.6))
              return -Infinity;
            if (i < 2 && S.some(s => weit([s.cx, s.cy], [x, y]) < 4)) return -Infinity;
            return -abs(weit(m, [x, y]) - (i < 3 ? 2.1 : 3)) + 0.4 * F.rnd(x * 3 + y, W.seed + i);
          },
        });
      if (e) pflanz(W, id, e.x, e.y, st);
    }
    // nesting boxes where the fruit is: tits feed a brood with caterpillars from these very trees
    const T = W.baeume.filter(t => t.tree && ['insel-apfel', 'lichtungsbaeume'].includes(t.st));
    let nk = 0;
    for (const t of T) {
      if (nk >= 2) break;
      const z = [t.x + 2.2 * cos(t.x), t.y - 1.6 - 0.4 * sin(t.y)];
      if (stellBau(W, 'nistkasten', {}, z, 90 + SUED.nistkasten + 15 * sin(t.x), st, 1.5)) nk++;
    }
    platz(W, st, { cx: m[0], cy: m[1] }, null);
    satz(
      W,
      5,
      `In einer Ecke, in die niemand muss, bleibt liegen, was sonst zum Wertstoffhof fährt: ${hat.slice(0, -1).join(', ')} und ${hat[hat.length - 1]}. Dort wohnen, die im Garten die Arbeit machen – Igel, Kröten, Wildbienen, Laufkäfer.`
    );
    return true;
  };
  return { STUECK, plan };
};
