// ===================== natur-gaeste 6a: the garden read for a party (GGGAWELT) =====================
// What stands, grows, flows and is planned becomes the world of gbau/gb_gaeste_netz.js: what is closed, the paths, the places, the seats of today and of the plan, what is worth
// a look – and further what guests need: the lane with room to park, places for bicycles, the door of the kitchen, toilets, beds, roofs against the rain, fires.
// How one comes to it: the garden at the brook has its lane, its bridge and its door (amBach, strasse, tuer below); a garden made from a map says itself what the map knows
// (window.SITE.gaeste, grund/welt/gaeste.js), and gbau/gb_gaeste_ort.js works out from that where one drives, parks and gets in.
//   GGGAWELT.lies() → W (site metres)      GGGAWELT.boden(x, y) the ground there
import { KERN } from '../core/kern.js';
import { COL, DOORS } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from '../garden/stream_geo.js';
import { GSEATS } from '../garden/garten_kit.js';
import { worldOf } from '../garden/site_base.js';
import { floorAt, phOk, toWorld } from '../game/walkable.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBGANETZ as NZ } from '../gbau/gb_gaeste_netz.js';
import { GBGAANREISE as AN } from '../gbau/gb_gaeste_anreise.js';
import { GBGAORT as ORT } from '../gbau/gb_gaeste_ort.js';
import { GBGAPLATZ as PL } from '../gbau/gb_gaeste_platz.js';
export const GGGAWELT = (() => {
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_gaeste_welt', e);
      return d;
    }
  };
  const boden = (x, y) => {
    const g = safe(() => KERN.ground(x, y), 0) || 0;
    return safe(() => floorAt(x, y, g + 0.05), g);
  };
  // ---------------------------------------------------------------- the garden as it is ----------------------------------------------------------------
  const kreis = PL.kreis;
  // what of the plan nobody walks into: beds, water, hedges
  const ZU =
      /gemuese|stauden|hochbeet|fruehbeet|teich|wasserlauf|hecke|beet|steingarten|kompost|quellstein|brunnen|vogelbad/,
    WEGE = /^(mulchweg|trittsteine|weg-frei|holzsteg|boden-stufen)$/,
    PLATZ = /^(kies|platten|holzdeck|sitzplatz|pergola|sitzpavillon|feuerstelle|platz-frei)$/,
    NICHTS =
      /^(rasen|rasen-frei|kies|platten|holzdeck|platz-frei|zaun.*|.*zaun|sichtschutz|stabmatte|maschendraht|hecke.*|wildhecke|.*tor|holzlager|wassertank|kompost|sitzplatz|gartenbank|ding|boden-.*|huegel-frei)$/,
    // what it is that one bumps into, for the way through it (gb_gaeste_ort.js verbinde)
    WAS = { fence: 'zaun', hecke: 'hecke', mauer: 'mauer', haus: 'haus' },
    WASPLAN = [
      [/hecke/, 'hecke'],
      [/zaun|sichtschutz|stabmatte|maschendraht/, 'zaun'],
      [/mauer|gabion/, 'mauer'],
      [/teich|wasser|brunnen|becken/, 'wasser'],
    ],
    planWas = t => (WASPLAN.find(q => q[0].test(t)) || [0, 'beet'])[1];
  // an outline with what it is (the garden's own lists stay as they are)
  const als = (P0, was) => Object.assign(P0.slice(), { art: was });
  // the outline of a planned thing on the site
  function umriss(it, D) {
    if (it.o && it.o.f && Array.isArray(it.o.f.p)) {
      const U = safe(() => GBFORM.welt(it, GBFORM.umriss(it.o.f)), null);
      if (U && U.length > 2) return U.map(q => [q[0], q[1]]);
    }
    const f = D.foot;
    return GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy + (f.ver || 0)]);
  }
  function lies() {
    const T = GPLAN.site(),
      rand = T.boundary,
      kb = NZ.kasten(rand);
    // a garden from a map says how one comes to it; else it is the one at the brook
    const G = window.SITE && window.SITE.gaeste ? safe(() => window.SITE.gaeste(), null) : null,
      A = G ? null : amBach();
    const W = {
      rand,
      zugang: A && A.zugang,
      zu: [],
      zuF: null,
      teuer: [],
      wege: [],
      plaetze: [],
      sitze: [],
      orte: [],
      tisch: null,
      grill: null,
      achse: G ? G.achse : LAGE.az(0),
      offen: A ? [A.weg(22, 88, -3.9, 1.75)] : [],
      strasse: null,
      klos: [],
      feuer: [],
      kino: null,
      haus: null,
      betten: 0,
      dach: [],
      baeume: T.trees.map(t => [t[0], t[1]]),
      bach: G ? T.brook : (x, y) => (STREAM.loc(x, y)[0] <= STREAM.TE ? Math.abs(STREAM.across(x, y)) : 99),
    };
    const kl = A && NZ.kasten(W.offen.flat());
    const nah = q =>
      (q[0] > kb[0] - 3 && q[0] < kb[1] + 3 && q[1] > kb[2] - 3 && q[1] < kb[3] + 3) ||
      (A
        ? q[0] > kl[0] && q[0] < kl[1] && q[1] > kl[2] && q[1] < kl[3] && NZ.inP(W.offen[0], q[0], q[1])
        : Math.hypot(q[0] - G.tor[0], q[1] - G.tor[1]) < 80);
    // ---- the brook with its bank
    if (A) W.zuF = A.zuF;
    // ---- the houses of today
    const haeuser = T.buildings.filter(
      b => b.foot && nah(b.foot[0]) && !(b.key === 'pavillon' && (window.PHASE | 0) < 1)
    );
    for (const b of haeuser) if (b.key !== 'carport') W.zu.push(als(b.foot, 'haus'));
    // (of the plan: its hedges, fences, walls, so that a collider of the plan has a name)
    const linien = GBAU.state.items
      .filter(it => G && /hecke|zaun|sichtschutz|stabmatte|maschendraht|mauer|gabion/.test(it.typ))
      .map(it => ({ was: planWas(it.typ), U: safe(() => umriss(it, GBAU.built(it)), null) }))
      .filter(q => q.U);
    // ---- everything one bumps into: walls, fences, furniture, trunks, planned things
    for (const q of COL) {
      if (!phOk(q) || q[5] <= q[4]) continue;
      const m = toWorld(q, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2);
      if (!nah(m) || !Number.isFinite(m[0])) continue;
      const g = safe(() => KERN.ground(m[0], m[1]), 0) || 0;
      if (q[5] < g + 0.18 || q[4] > g + 1.8) continue;
      const L = q[6] === 'gbau' && linien.find(l => NZ.inP(l.U, m[0], m[1]) || NZ.zumRand(l.U, m[0], m[1]) < 0.3);
      W.zu.push(als([toWorld(q, q[0], q[2]), toWorld(q, q[1], q[2]), toWorld(q, q[1], q[3]), toWorld(q, q[0], q[3])], L ? L.was : WAS[q[6]])); // prettier-ignore
    }
    for (const t of T.trees) W.zu.push(kreis(t[0], t[1], 0.18));
    // ---- one's own car at the edge of the lane, the tractor
    for (const v of (window.VEH && window.VEH.list) || []) {
      const c = v.st;
      if (c && nah([c.x, c.y])) W.zu.push(NZ.ecken(c.x, c.y, 90 - (c.psi * 180) / Math.PI, 4.7, 1.9));
    }
    // ---- plants of the plan that one does not walk through
    if (GPLAN.ready)
      for (const it of GPLAN.state.items) {
        const p = GPLAN.data.db.byId.get(it.id);
        if (p && !/boden|kraut|stauden|zwiebel/i.test(String(p.schicht || p.layer || '')))
          W.zu.push(kreis(it.x, it.y, 0.22));
      }
    // ---- today's paths, places and what else the map knows
    if (G) ORT.hier(W, G);
    else
      T.paths.forEach((L, i) => {
        if (L.length > 1)
          W.wege.push({
            id: null,
            name: i ? 'Gartenweg' : 'Weg vom Tor',
            L,
            b: Math.max(T.pathW || 0.6, 0.6),
            art: 'heute',
          });
      });
    // ---- the plan
    for (const it of GBAU.state.items) {
      const D = safe(() => GBAU.built(it), null);
      if (!D) continue;
      const Y = GBKAT.typ(it.typ) || {},
        U = umriss(it, D),
        name = D.facts.name || Y.name || 'Ding';
      if (WEGE.test(it.typ)) {
        const o = GBKAT.opts(it.typ, it.o) || {},
          f = it.o && it.o.f;
        const L =
          f && Array.isArray(f.p)
            ? safe(() => GBFORM.welt(it, GBFORM.kurve(f.p, false, 0.5)), null)
            : [
                [-o.w / 2, 0],
                [o.w / 2, 0],
              ].map(q => GB3D.toSite(GB3D.rotOf(it), q[0], q[1]));
        if (L && L.length > 1)
          W.wege.push({
            id: it.id,
            name,
            L,
            b: f ? f.b || 1 : o.d,
            art: it.typ,
            breiter: it.typ === 'weg-frei' || it.typ === 'mulchweg',
          });
        continue;
      }
      if (/^wiese/.test(it.typ)) W.teuer.push(U);
      else if (ZU.test(it.typ)) W.zu.push(als(U, planWas(it.typ)));
      else if (D.facts.geschlossen)
        W.zu.push(als(GBREGELN.corners(it, [-D.foot.hx, D.foot.hx, -D.foot.hy, D.foot.hy]), 'haus'));
      const belegt = it.typ === 'boden-eben' && it.o && it.o.belag && it.o.belag !== 'gras'; // (a terrace dug into a slope)
      if (PLATZ.test(it.typ) || belegt)
        W.plaetze.push({ id: it.id, name, P: U, hart: belegt || /^(kies|platten|holzdeck|sitzpavillon)$/.test(it.typ) }); // prettier-ignore
      const vorn = d => GB3D.toSite(GB3D.rotOf(it), 0, D.foot.hy + (D.foot.ver || 0) + d);
      if (/toilette|klohaus|(^|-)klo$|(^|-)wc$/.test(it.typ))
        W.klos.push({ id: it.id, name, x: it.x, y: it.y, yaw: (GBREGELN.frontDeg(it) + 180) % 360, vor: D.foot.hy + 0.55 }); // prettier-ignore
      if (/^(feuerstelle|lagerfeuer|feuerkorb|feuerschale)$/.test(it.typ))
        W.feuer.push({ id: it.id, x: it.x, y: it.y, r: Math.max(1.2, Math.min(D.foot.hx, D.foot.hy, 1.9)) });
      if (it.typ === 'freiluftkino') W.kino = { x: it.x, y: it.y, az: it.az, id: it.id };
      if (DACH.test(it.typ)) {
        // places to stand under its roof
        const r = GB3D.rotOf(it);
        for (let u = -D.foot.hx + 0.5; u <= D.foot.hx - 0.4; u += 0.75)
          for (let v = -D.foot.hy + 0.5; v <= D.foot.hy - 0.4; v += 0.75) W.dach.push(GB3D.toSite(r, u, v));
        void vorn;
      }
      const spiel =
        it.typ === 'sandkasten' || /spa(ß|ss)|spiel/i.test((Y.gruppe || '') + (D.facts.spass ? 'spass' : ''));
      if ((!NICHTS.test(it.typ) && !D.facts.linie) || spiel) {
        const f = GB3D.toSite(GB3D.rotOf(it), 0, D.foot.hy + (D.foot.ver || 0) + 0.7);
        W.orte.push({ id: it.id, name, x: f[0], y: f[1], art: it.typ, spiel, r: 3.5 });
        const o = W.orte[W.orte.length - 1];
        // (one stands in front of it and looks at it)
        o.steh = f;
        o.x = it.x;
        o.y = it.y;
        o.r = Math.hypot(D.foot.hx, D.foot.hy) + 2;
      }
      // the seats in it: what gb_innen.js knows as places to use
      const I = D.innen;
      if (I && I.liste)
        for (const q of I.liste) if (/^bett|hochbett|etagenbett|schlafsofa/.test(q.d)) W.betten += /etagen|hoch|doppel/.test(q.d) ? 2 : 1; // prettier-ignore
      if (I && I.raum) {
        const r = GB3D.rotOf(it),
          gz = safe(() => KERN.ground(it.x, it.y), 0) || 0;
        for (const q of safe(() => GBINNEN.nutzenR(I.raum, I.liste), []) || []) {
          if (!['sitzen', 'liegen', 'schaukeln', 'baden'].includes(q.art)) continue;
          if (I.raum.tuer) continue; // inside a closed house nobody sits at a garden party
          const [x, y] = GB3D.toSite(r, q.x, q.y);
          W.sitze.push({
            id: it.id + ':' + q.i + ':' + q.k,
            gr: 'p' + it.id,
            plan: true,
            name,
            x,
            y,
            yaw: (((q.yaw + it.az - 90) % 360) + 360) % 360,
            z: gz + (I.raum.zf || 0),
            h: q.art === 'sitzen' ? Math.max(0.3, (q.eye || 1.21) - 0.76) : q.art === 'schaukeln' ? 0.5 : 0.42,
            art: q.art,
            feuer: /^(feuerstelle|lagerfeuer|feuerkorb|feuerschale)$/.test(it.typ),
            bau: it.id,
            lx: q.x,
            ly: q.y,
            pivot: q.pivot || 0,
          });
        }
      }
      if (it.typ === 'grill' || (it.typ === 'ding' && I && (I.liste || []).some(q => q.d === 'grill'))) {
        const f = GBREGELN.frontDeg(it),
          t = it.typ === 'grill' && D.foot.hx > 0.7 ? GB3D.toSite(GB3D.rotOf(it), -0.3, 0) : [it.x, it.y];
        W.grill = { x: t[0], y: t[1], yaw: (f + 180) % 360, vor: D.foot.hy + 0.42, da: true, name, rost: it.typ === 'grill' && D.foot.hx > 0.7 ? 16 : 10 }; // prettier-ignore
      }
    }
    // ---- the seats of today outdoors
    for (const s of GSEATS) {
      if (!s.b || s.b.weg || s.kind === 'lie') continue;
      const [x, y] = worldOf(s.b, s.lx, s.ly);
      if (!nah([x, y]) || T.buildings.some(b => b.foot && (NZ.inP(b.foot, x, y) || NZ.zumRand(b.foot, x, y) < 0.2)))
        continue;
      W.sitze.push({
        id: 'h:' + s.key,
        gr: 'h:' + s.key,
        name: 'Bank von heute',
        x,
        y,
        yaw: (((s.b.az + (s.yaw || 0)) % 360) + 360) % 360,
        z: safe(() => KERN.ground(x, y), 0) || 0,
        h: Math.max(0.3, (s.eye || 1.2) - 0.72 - (s.eye > 1.6 ? s.eye - 1.2 : 0)),
        art: 'sitzen',
      });
    }
    // ---- worth a look today: the brook, the glass house
    for (const b of haeuser)
      if (b.key === 'greenhouse' || b.key === 'holzhaus' || (b.key === 'pavillon' && (window.PHASE | 0) > 4)) {
        const q = [
          b.foot.reduce((s, p) => s + p[0], 0) / b.foot.length,
          b.foot.reduce((s, p) => s + p[1], 0) / b.foot.length,
        ];
        W.orte.push({ id: 'h:' + b.key, name: b.name, x: q[0], y: q[1], art: 'haus', r: 4.5 });
      }
    if (G) return ORT.kommen(W, G);
    const { e, u } = A,
      w0 = T.paths[0];
    if (w0 && w0.length > 2) {
      // beside the bridge one looks into the water
      const q = [e[0] + u[0] * 0.9 + u[1] * 3.2, e[1] + u[1] * 0.9 - u[0] * 3.2];
      W.orte.push({ id: 'h:bach', name: 'Bach', x: q[0] - u[0] * 3, y: q[1] - u[1] * 3, steh: q, art: 'bach', r: 4 });
    }
    // ---- the kitchen: the bungalow's door to the garden
    const tuer = ['bungalowS', 'bungalowN'].map(k => DOORS[k]).filter(d => d && d.pos);
    if (tuer.length) W.haus = { x: tuer[0].pos[0], y: tuer[0].pos[1], name: 'Bungalow' };
    strasse(W);
    return W;
  }
  // the garden at the brook: over the bridge from the lane into the garden. e: the bridge's end in the garden, u: the way over it
  function amBach() {
    const e = STREAM.bridgeGardenEnd,
      c = STREAM.BR.c,
      l = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1,
      u = [(e[0] - c[0]) / l, (e[1] - c[1]) / l],
      zugang = [
        [c[0] - u[0] * (l + 1.2), c[1] - u[1] * (l + 1.2)],
        [c[0], c[1]],
        [e[0] + u[0] * 1.6, e[1] + u[1] * 1.6],
      ];
    return {
      e,
      u,
      zugang,
      // the lane in front of the garden, as far as guests drive and walk on it; + is the brook's side, − the field's
      weg: (t0, t1, o0, o1) => [STREAM.wpt(t0, o0), STREAM.wpt(t1, o0), STREAM.wpt(t1, o1), STREAM.wpt(t0, o1)],
      zuF: (x, y) => safe(() => STREAM.inDitch(x, y) && !STREAM.onBridge(x, y), false),
    };
  }
  const DACH = /^(sitzpavillon|laube-veranda|anbau-vordach|anbau-veranda|sauna-veranda|pavillonzelt|sonnensegel)$/;
  // where cars and bicycles find room: along the field's edge from the gate towards the village, as long as nothing stands there
  function strasse(W) {
    const L = [];
    for (let t = 88; t >= 3; t -= 2) L.push(STREAM.pathPt(t));
    const li = AN.linie(L),
      St = { L, b: 3.2, mitte: -0.45, plaetze: [], raeder: [], fuss: STREAM.wpt(76, 1.1) };
    const frei = (s, o, l, b) => {
      const q = AN.auf(li, s, o),
        P = NZ.ecken(q.x, q.y, q.az, l, b);
      return !W.zu.some(Z => P.some(p => NZ.inP(Z, p[0], p[1])) || Z.some(p => NZ.inP(P, p[0], p[1]))) && [q.x, q.y];
    };
    const tor = AN.bei(li, W.zugang[0][0], W.zugang[0][1]).s;
    for (let s = tor - 6.5; s > 12 && St.plaetze.length < 5; s -= 0.5) {
      if (St.plaetze.length && St.plaetze[St.plaetze.length - 1].s - s < 6.4) continue;
      if (frei(s, 2.4, AN.LANG + 0.6, AN.BREIT)) St.plaetze.push({ s, o: 2.4 });
    }
    for (let s = tor - 2.4; s > tor - 20 && St.raeder.length < 6; s -= 0.5) {
      if (St.raeder.length && St.raeder[St.raeder.length - 1].s - s < 1.95) continue;
      const q = frei(s, -1.42, 1.8, 0.5);
      if (q) St.raeder.push({ s, o: -1.42, az: AN.auf(li, s, 0).az });
    }
    // (parked cars are in the way for the whole party, taken or not)
    for (const p of St.plaetze) W.zu.push(AN.kasten(li, p));
    St.linie = li;
    W.strasse = St;
  }
  return { lies, boden, umriss };
})();
window.GGGAWELT = GGGAWELT;
