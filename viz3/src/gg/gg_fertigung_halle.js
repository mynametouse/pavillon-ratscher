// ===================== V42: the workshop stands there, from the first picture to the last (GGFHALLE) =====================
// Falko, 25.12.2026, 0:17: „… bisher ist es so, dass in der Fertigung die Maschinen einfach so erscheinen und dann wieder verschwinden … Auch diese ganzen Trockenschränke und
// Wässerschränke und so weiter müssen ja irgendwo stehen. Die können nicht einfach so erscheinen. Das hilft mir nicht für die spätere Planung.“ So „Vom Block zum Brett“ plays in a
// workshop that is laid out beside the band mill before it begins (fert/fert_halle.js says where every place lies; what stands in the garden already stays where it stands). At every
// place that rests there is a still picture of what stands there: the first picture of its scene without what wanders, put together to a net a material; the scene that plays takes
// its place for as long. All of it in a group of its own beside the film's, in the frame of the saw (x along the rails, +y the side one looks from, z up, metres): nothing of it
// is touched from picture to picture.
//   GGFHALLE.grundriss(P, A, ways, o) → K     P: the saw in the garden { x, y, az, key }, A: the story (FBLOCK.ablauf), o: { stufe, platz(k): the drum sander | the table saw of the
//                                 garden (GGFWERK.platz), fraese: does the router stand, ohne: keys of things that do not count } → { F: FHALLE.folge, plan: FHALLE.plan, dinge: place → key of the garden's own thing there
//                                 (FPLATZ.DING; 'place+1': what came with it), z: place → how high that stands }
//   GGFHALLE.bau(P, K, GR) → H    the floor of slabs, everything else empty; it lies where GR lies      .lage(H, id) → { x, y, z, az }      .hoehe(H, x, y)  how high the floor is there
//   GGFHALLE.raum(P, H)           what of the garden is in the way steps aside, no high grass; (null) all as before
//   GGFHALLE.bild(H, id, key, L, o)   a still picture of the objects L, as they stand now, for place id      .hat(H, id, key)
//                                 o: { holz: with its wood, teile: only what stands in these rectangles, moved: [{ x, y, az: the place, r: [x0, x1, y0, y1], um: [dx, dy] in its frame }] }
//   GGFHALLE.zeig(H, id, key)     which of them stands there now (null: none, there somebody works)
//   GGFHALLE.sicht(H, eyes, aims) once a shot: what stands between an eye and its aims ([x, y, z] …), or right before the eye, is left out of the picture as long as the shot goes on
//   GGFHALLE.draussen(P, plan, from) → { tor, aussen } [x, y] where they come from and go to: outside the gate, or in the garden (V65)
//   GGFHALLE.klar(H, a, b)        → true: nothing stands between two places (boxes only)       .ueberblick(H, aspect) → [eye, aim, angle]       .worte(H) → how many places, how much roof
//   GGFHALLE.oben(H, aspect, at)  V52: from above over all of it, the yard at the lower edge, leaning to where the work is (at: [x, y]) → [eye, aim, angle]      .OB what whoever looks made of it
//   H.garage                      does a place of the story lie in the garage?
//   GGFHALLE.zahl(H) → { bilder, netze, dreiecke }  (tests)      .frei(H)
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { floorAt } from '../game/walkable.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { FHALLE } from '../fert/fert_halle.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
import { BUILD, DOORS } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GARAGE } from '../garden/garage.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
export const GGFHALLE = (() => {
  const { min, max, abs, hypot, sin, cos, tan, atan2, PI, round, ceil } = Math,
    { clamp, v3, ort } = GGFKIT,
    D2R = PI / 180,
    { n360 } = WPREIN;
  // ---------------------------------------------------------------- the ground plan ----------------------------------------------------------------
  const WEIT = 24, // farther away it belongs to another corner of the garden
    FLACH = /^(rasen|wiese|platten|terrasse|weg|kies|beet)/, // one walks over it
    DACH = /^(werkschuppen|fert-zelt)$/, // … or under it
    drehen = (x, y, az) => [x * cos(az * D2R) + y * sin(az * D2R), y * cos(az * D2R) - x * sin(az * D2R)];
  // how large a thing of the draft is on the ground
  const mass = it => {
    const T = GBKAT.typ(it.typ),
      o = T && GBKAT.opts(it.typ, it.o);
    if (!o) return null;
    const m = T.masch ? T.masch.masse(o) : o;
    return m.w > 0 && m.d > 0 ? [m.w, m.d] : null;
  };
  // where the catalogue's place e lies for one who counts from the saw P
  const vom = (P, e) => {
    const q = WPREIN.lokal(P, e.x, e.y);
    return { x: q[0], y: q[1], az: n360(e.az - P.az) };
  };
  function grundriss(P, A, wege, { stufe = '', platz = () => null, fraese = false, ohne = [] } = {}) {
    const F = FHALLE.folge(A, wege).filter(f => fraese || f.ort !== 'fraese'),
      fest = {},
      dinge = {},
      z = {}, // how high a thing of the garden stands: on the lawn, on the floor of a hall
      belegt = new Set([P.key, ...ohne]),
      g0 = KERN.ground(P.x, P.y);
    for (const [id, k] of [
      ['trommel', 'trommel'],
      ['kreis', 'saege'],
    ]) {
      const e = F.some(f => f.ort === id) && platz(k);
      if (!e) continue;
      fest[id] = vom(P, e);
      z[id] = KERN.ground(e.x, e.y) - g0 + (e.heute ? 0.02 : 0);
      dinge[id] = e.key;
      belegt.add(e.key);
    }
    // (which thing stands for which place, and what comes with it: FPLATZ.DING; the router counts wherever it is)
    const nah = (GBAU.state.items || [])
        .map(it => ({
          key: 'g:' + it.id,
          typ: it.typ,
          o: GBKAT.typ(it.typ) ? GBKAT.opts(it.typ, it.o) : {},
          d: hypot(it.x - P.x, it.y - P.y),
          ...vom(P, it),
        }))
        .filter(q => (q.d < WEIT || q.typ === 'fert-fraese') && !belegt.has(q.key))
        .sort((a, b) => a.d - b.d),
      S = FPLATZ.suche(
        F.filter(f => !fest[f.ort]),
        wege,
        nah
      );
    for (const [id, q] of Object.entries(S.fest)) {
      const L = GB3D.LIVE.get(+q.key.slice(2)),
        p = WPREIN.welt(P, q.x, q.y);
      fest[id] = { x: q.x, y: q.y, az: q.az };
      z[id] = (L && L.group ? L.group.position.y : KERN.ground(p[0], p[1])) - g0;
    }
    Object.assign(dinge, S.dinge);
    for (const k of Object.values(S.dinge)) belegt.add(k);
    const plan = FHALLE.plan(F, { stufe, fest, sperr: umfeld(P, belegt), arm: wege.wenden === 'arm' });
    // where a cart waits in the garden it waits in the film
    for (const was of ['bretter', 'block']) {
      const [e] = FPLATZ.dinge('park:' + was),
        t = plan.park && nah.find(q => q.typ === e.typ && !belegt.has(q.key));
      if (!t) continue;
      const q = FPLATZ.platz(t, e);
      plan.park[was] = [q.x, q.y, q.az];
      dinge['park:' + was] = t.key;
    }
    return { F, dinge, z, plan };
  }
  // trees, houses, walls, whatever else stands at the workshop: rectangles in the frame of the saw
  function umfeld(P, belegt) {
    const S = window.GPLAN && window.GPLAN.site ? window.GPLAN.site() : {},
      L = [],
      nah = (x, y) => hypot(x - P.x, y - P.y) < WEIT + 6,
      dazu = (e, w, d) => w > 0 && d > 0 && L.push(Object.assign(vom(P, e), { w, d })),
      // the walls W of something that stands at q, given in its own frame
      duenn = (q, W) => {
        for (const r of W) {
          const p = WPREIN.welt(q, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2);
          dazu({ x: p[0], y: p[1], az: q.az }, r[1] - r[0], r[3] - r[2]);
        }
      };
    // (a trunk as thick as garden/trees.js draws it, and a hand's breadth)
    for (const t of S.trees || []) {
      const d = 2 * min(0.28, 0.06 + (t[3] || 6) * 0.012) + 0.12;
      if (nah(t[0], t[1])) dazu({ x: t[0], y: t[1], az: P.az }, d, d);
    }
    for (const t of window.BAUMLISTE || [])
      if (/^bush/.test(t.kind) && nah(t.x, t.y)) dazu({ x: t.x, y: t.y, az: P.az }, 1.5 * t.r, 1.5 * t.r);
    for (const b of S.buildings || []) {
      if (!b.foot || b.key === 'werkstatt' || !b.foot.some(p => nah(p[0], p[1]))) continue;
      // v44-werk: cleared out it is a room of the workshop: its sheets stand there, through its gate one walks
      const R = b.key === 'garage' && GARAGE.frei && BUILD.garage && BUILD.garage.jetzt && BUILD.garage.jetzt();
      if (R) {
        duenn({ x: R[0].c[0], y: R[0].c[1], az: R[0].az }, FWERKST.GARAGE);
        continue;
      }
      const E = b.foot.map(p => WPREIN.lokal(P, p[0], p[1])),
        K = [0, 1].map(i => [min(...E.map(p => p[i])), max(...E.map(p => p[i]))]);
      L.push({ x: (K[0][0] + K[0][1]) / 2, y: (K[1][0] + K[1][1]) / 2, az: 0, w: K[0][1] - K[0][0], d: K[1][1] - K[1][0] }); // prettier-ignore
    }
    // (the lean-to of today; planned halls with their gates, v44-werk: an L-shaped workshop has two)
    const G = WPLATZ.gebaeude && WPLATZ.gebaeude(),
      hallen = (GBAU.state.items || []).filter(it => it.typ === 'werkschuppen' && nah(it.x, it.y));
    if (G && nah(G.x, G.y) && !hallen.some(it => hypot(it.x - G.x, it.y - G.y) < 0.5)) for (const w of WPREIN.waende(G)) dazu(w, w.w, w.d); // prettier-ignore
    for (const it of hallen) duenn(it, FWERKST.seiten(GBKAT.opts(it.typ, it.o)));
    // V52 (Falko, 27.12.2026: „teilweise überlappen sich … auch immernoch maschinen bzw. der rollwaren und die maschinen“): the shelves, the stove, the ladder along the walls of a
    // workshop do not step aside like a bench on the lawn: no cart waits in them, nobody walks through them
    const raeume = hallen.map(it => [it, ...mass(it)]);
    if (GARAGE.frei && BUILD.garage && BUILD.garage.jetzt && BUILD.garage.jetzt()) raeume.push([{ x: BUILD.garage.jetzt()[0].c[0], y: BUILD.garage.jetzt()[0].c[1], az: BUILD.garage.jetzt()[0].az }, 4, 4]); // prettier-ignore
    if (G) raeume.push([G, G.w + 0.6, G.d + 0.6]);
    for (const it of GBAU.state.items || []) {
      if (it.typ !== 'ding' || belegt.has('g:' + it.id) || !nah(it.x, it.y) || !it.o || !it.o.moebel || (it.o.moebel[0] || {}).z > 0.5) continue; // prettier-ignore
      const da = raeume.some(([q, w, d]) => (p => abs(p[0]) < w / 2 + 0.1 && abs(p[1]) < d / 2 + 0.1)(WPREIN.lokal(q, it.x, it.y))); // prettier-ignore
      if (da) dazu(it, it.o.w, it.o.d);
    }
    // (today's benches and the generator; the draft's small things step aside, a hall does not)
    for (const e of WPLATZ.liste()) if (e.heute && !e.weg && !belegt.has(e.key) && nah(e.x, e.y)) dazu(e, e.w, e.d);
    for (const it of GBAU.state.items || []) {
      const m = !FLACH.test(it.typ) && !DACH.test(it.typ) && !belegt.has('g:' + it.id) && nah(it.x, it.y) && mass(it);
      // (V52: a machine this story has no use for – the smoking box while light boards are made – stands there all the same)
      if (m && (m[0] * m[1] >= 14 || /^(fert|ws)-/.test(it.typ))) dazu(it, m[0], m[1]);
    }
    return L.filter(e => !(abs(e.x) < 0.9 && abs(e.y) < 0.6));
  }
  // V65: where it stays dry: the halls of the draft, the lean-to, the garage once it is cleared out – [{ x, y, az, w, d }] in the frame of the saw
  function daecher(P) {
    const nah = e => hypot(e.x - P.x, e.y - P.y) < WEIT,
      G = WPLATZ.gebaeude && WPLATZ.gebaeude(),
      R = GARAGE.frei && BUILD.garage && BUILD.garage.jetzt && BUILD.garage.jetzt(),
      L = (GBAU.state.items || []).filter(it => it.typ === 'werkschuppen' && nah(it)).map(it => (([w, d]) => ({ ...vom(P, it), w, d }))(mass(it) || [0, 0])); // prettier-ignore
    if (G && nah(G)) L.push({ ...vom(P, G), w: G.l, d: G.d });
    if (R) L.push({ ...vom(P, { x: R[0].c[0], y: R[0].c[1], az: R[0].az }), w: 3.84, d: 3.84 });
    return L;
  }
  // ---------------------------------------------------------------- the floor ----------------------------------------------------------------
  const PL = 0.9, // a slab
    RASEN = [-3.95, 1.1, -2.1, 1.75]; // the mill and the gluing table beside it stand on the lawn, as today
  function boden(H) {
    const { plan, P } = H,
      R = [];
    for (const e of plan.L) {
      if (e.fest || e.aussen || e.id === 'saege' || H.K.dinge[e.id] || (e.id === 'leim' && H.nah)) continue;
      R.push(...e.moebel, ...e.frei, [e.wagen[0] - 0.55, e.wagen[0] + 0.55, e.wagen[1] - 0.55, e.wagen[1] + 0.55]);
    }
    if (!R.length) return;
    const K = [0, 1, 2, 3].map(i => (i % 2 ? max : min)(...R.map(r => r[i])) + (i % 2 ? 0.25 : -0.25)),
      // (glued farther away, its place may begin right behind the table before the rails)
      C = [clamp(max(-9, ...R.filter(r => r[0] < -3.3 && r[2] < RASEN[3] && r[3] > RASEN[2]).map(r => r[1])) + 0.1, RASEN[0], -3.3), ...RASEN.slice(1)], // prettier-ignore
      hoch = (x, y) => {
        const p = WPREIN.welt(P, x, y);
        return KERN.ground(p[0], p[1]) - H.g0;
      },
      linien = (a, b, ...m) => {
        const E = [a, ...m.filter(v => v > a + 0.05 && v < b - 0.05), b];
        return E.slice(1).flatMap((v, i) => {
          const n = max(1, ceil((v - E[i]) / PL));
          return Array.from({ length: n }, (_, k) => [E[i] + ((v - E[i]) * k) / n, E[i] + ((v - E[i]) * (k + 1)) / n]);
        });
      },
      L = [];
    for (const [x0, x1] of linien(K[0], K[1], C[0], C[1]))
      for (const [y0, y1] of linien(K[2], K[3], C[2], C[3])) {
        const x = (x0 + x1) / 2,
          y = (y0 + y1) / 2;
        if (!(x > C[0] && x < C[1] && y > C[2] && y < C[3])) L.push([x0, x1, y0, y1]);
      }
    // it lies on the highest place of the lawn there, its rim goes down to the lowest
    const Z = L.flatMap(([a, b, c, d]) => [hoch(a, c), hoch(b, c), hoch(a, d), hoch(b, d)]),
      z = (H.z = max(...Z) + 0.03),
      lo = min(...Z) - 0.12,
      N = FNETZ.neu(),
      wirr = FNETZ.zufall(11);
    H.flur = K;
    H.rasen = C;
    N.teil('fest').stoff('matt');
    for (const [a, b, c, d] of L) {
      const g = 0.5 + 0.06 * wirr();
      N.quader(a + 0.003, b - 0.003, c + 0.003, d - 0.003, z - 0.05, z, [g * 0.7, g * 0.68, g * 0.64], { f: 0.003 });
      N.quader(a, b, c, d, lo, z - 0.012, '#55524a', { f: 0 });
    }
    const g = FSTOFF.gruppe(N.fertig(), 'fest');
    g.traverse(q => (q.castShadow = false));
    ruhig(g);
    H.G.add(g);
  }
  // nothing in it moves: its matrices are worked out once
  const ruhig = g => {
    g.traverse(o => {
      o.userData.noMerge = true;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
    return g;
  };
  // the lawn round the saw or the floor of a hall, the slabs, between them a hand's breadth of slope for a wheel
  function hoehe(H, x, y) {
    const p = WPREIN.welt(H.P, x, y),
      w = KERN.ground(p[0], p[1]),
      // (a hall of the garden has a floor of its own: what stands in it stands on that, gbau/gb_3d.js)
      g = max(w, min(w + 0.9, floorAt(p[0], p[1], w + 0.5))) - H.g0,
      K = H.flur,
      C = H.rasen;
    if (!K) return g;
    const rein = min(x - K[0], K[1] - x, y - K[2], K[3] - y, max(C[0] - x, x - C[1], C[2] - y, y - C[3]));
    return g + (H.z - g) * clamp(rein / 0.3 + 1, 0, 1);
  }
  function lage(H, id) {
    const e = H.plan.ort[id];
    if (!e) return { x: 0, y: 0, z: 0, az: 0 };
    const rasen = () => KERN.ground(...WPREIN.welt(H.P, e.x, e.y)) - H.g0,
      wie = H.K.dinge[id] || e.aussen,
      z = H.K.z[id] !== undefined ? H.K.z[id] : wie ? rasen() : e.fest || id === 'saege' || (id === 'leim' && H.nah) ? 0 : H.z; // prettier-ignore
    return { x: e.x, y: e.y, z, az: e.az };
  }
  function bau(P, K, GR) {
    const G = new THREE.Group();
    G.name = 'fert-halle';
    G.userData.noMerge = true;
    if (GR) {
      G.position.copy(GR.position);
      G.quaternion.copy(GR.quaternion);
    } else {
      const e = WPREIN.welt(P, 1, 0);
      G.position.copy(V(P.x, P.y, KERN.ground(P.x, P.y)));
      G.rotation.y = Math.atan2(e[1] - P.y, e[0] - P.x);
    }
    const l = K.plan.ort.leim,
      // the gluing table stands right before the rails, as today
      nah = !!l && abs(l.x - FHALLE.TISCH[0]) < 0.05 && abs(l.y - FHALLE.TISCH[1]) < 0.05 && !(l.az % 360),
      H = { G, P, K, plan: K.plan, nah, g0: KERN.ground(P.x, P.y), z: 0, flur: null, B: new Map(), da: new Map(), weg: new Set() }; // prettier-ignore
    H.garage = inGarage(H);
    scene.add(G);
    ruhig(G);
    G.updateMatrixWorld(true);
    boden(H);
    G.updateMatrixWorld(true);
    return H;
  }
  // ---------------------------------------------------------------- the garden steps aside ----------------------------------------------------------------
  const BEISEITE = [],
    SAEGE = [-3.9, 1.05, -2.0, 1.75]; // what the mill itself needs, with the gluing table beside it
  // as long as one watches: no high grass where all this stands, and what stands there of the garden is put aside – first of all the still mill. Afterwards all is as before
  function raum(P, H) {
    for (const [g, v] of BEISEITE.splice(0)) g.visible = v;
    const G = window.GRASS,
      R = P ? [['fert-block', SAEGE], ['fert-halle', H && H.flur]].filter(q => q[1]) : [], // prettier-ignore
      E = R.map(([, k]) => WPREIN.viereck(P, k));
    if (G && G.bare)
      (G.bareBuendel || (f => f()))(() => {
        for (const id of ['fert-block', 'fert-halle']) {
          const i = R.findIndex(q => q[0] === id);
          if (i < 0) {
            G.bare(id, null);
            continue;
          }
          const [x0, x1, y0, y1] = R[i][1];
          G.bare(id, { c: WPREIN.welt(P, (x0 + x1) / 2, (y0 + y1) / 2), az: P.az - 90, hx: (y1 - y0) / 2, hy: (x1 - x0) / 2, P: E[i] }); // prettier-ignore
        }
      });
    if (!P) return;
    const weg = g => {
        if (!g || BEISEITE.some(q => q[0] === g)) return;
        BEISEITE.push([g, g.visible]);
        g.visible = false;
      },
      S = WSTUECK.von(P.key),
      // (the router works at its place by itself: gg/gg_fertigung_fraese.js)
      ersetzt = new Set(H ? Object.entries(H.K.dinge).filter(([id]) => !/^(fraese|trommel|kreis)\b/.test(id)).map(e => e[1]) : []); // prettier-ignore
    if (S) weg(S.g);
    for (const it of GBAU.state.items || []) {
      const D = GB3D.LIVE.get(it.id),
        m = D && mass(it),
        key = 'g:' + it.id;
      if (!m) continue;
      if (key === P.key || ersetzt.has(key)) {
        weg(D.group);
        continue;
      }
      // (a roof, a lawn, a terrace stay)
      if (!(m[0] * m[1] < 14) || FLACH.test(it.typ) || DACH.test(it.typ) || Object.values(H ? H.K.dinge : {}).includes(key)) continue; // prettier-ignore
      const q = WPREIN.viereck(it, [-m[0] / 2, m[0] / 2, -m[1] / 2, m[1] / 2]);
      if (E.some(e => FPLATZ.abstand(e, q) < 0.02)) weg(D.group);
    }
  }
  // ---------------------------------------------------------------- still pictures ----------------------------------------------------------------
  const _inv = new THREE.Matrix4(),
    _m = new THREE.Matrix4(),
    _i = new THREE.Matrix4(),
    _c = new THREE.Color();
  // which net a mesh goes into: bare metal, lacquer, dull things by the colours of their corners; the workshop's own material; clear panels each as they are
  function eimer(M) {
    if (M.name === 'mw' || M.name === 'mw_klar' || M.name === 'fert_glas') return M.name;
    if (M.transparent && M.opacity < 0.98) return 'fert_glas';
    if (M.metalness > 0.5) return 'metall';
    return M.roughness < 0.7 ? 'lack' : 'matt';
  }
  const HOLZ = /^fert_holz/;
  // everything of the objects L that is seen and is no loose thing, in few nets, in the frame of the hall
  // arm: true only what is the arm just now (userData.arm), false all but it
  function einfrieren(H, L, { holz = false, teile = null, arm = null } = {}) {
    const by = new Map();
    let n = 0;
    _inv.copy(H.G.matrixWorld).invert();
    const nimm = (o, M, g, von, zahl, mat, faerb) => {
      if (!mat || (!holz && HOLZ.test(mat.name || '')) || (mat.transparent && mat.opacity < 0.05)) return;
      const k = HOLZ.test(mat.name || '') ? mat : eimer(mat);
      if (!by.has(k)) by.set(k, { nv: 0, ni: 0, L: [], M: mat });
      const E = by.get(k);
      E.L.push({ g, von, zahl, mat, M: M.clone(), faerb });
      E.nv += g.attributes.position.count;
      E.ni += zahl;
    };
    const netz = o => {
      const g = o.geometry,
        P = g.attributes.position,
        alle = g.index ? g.index.count : P ? P.count : 0,
        teile = Array.isArray(o.material) ? g.groups.map(q => [q.start, min(q.count, alle - q.start), o.material[q.materialIndex]]) : [[0, alle, o.material]], // prettier-ignore
        je = (M, f) => {
          for (const [a, b, m] of teile) if (b > 0) nimm(o, M, g, a, b, m, f);
        };
      if (!alle) return;
      n++;
      _m.multiplyMatrices(_inv, o.matrixWorld);
      if (!o.isInstancedMesh) return je(_m, null);
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _i);
        // (what is not there just now is as small as a grain)
        if (_i.getMaxScaleOnAxis() < 0.01) continue;
        if (o.instanceColor) o.getColorAt(i, _c);
        je(_i.premultiply(_m), o.instanceColor ? [_c.r, _c.g, _c.b] : null);
      }
    };
    const geh = (o, am) => {
      if (!o.visible || o.userData.lose || o.isSprite) return;
      am = am || !!o.userData.arm;
      if (o.isMesh && (arm === null || arm === am)) netz(o);
      for (const c of o.children) geh(c, am);
    };
    for (const o of L) {
      if (!o) continue;
      o.updateWorldMatrix(true, true);
      geh(o, false);
    }
    const G = new THREE.Group();
    for (const [k, E] of by) {
      const m = zusammen(k, E);
      if (!teile || nurTeile(m.geometry, teile)) G.add(m);
    }
    G.userData.n = n;
    return ruhig(G);
  }
  function zusammen(k, { nv, ni, L, M }) {
    const mw = k === 'mw',
      eigen = typeof k !== 'string', // wood with its own picture
      klar = k === 'fert_glas' || k === 'mw_klar',
      farbig = !klar,
      nf = mw ? 4 : 3,
      pos = new Float32Array(3 * nv),
      nor = new Float32Array(3 * nv),
      col = farbig ? new Float32Array(nf * nv) : null,
      uv = mw || eigen ? new Float32Array(2 * nv) : null,
      idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0,
      i = 0;
    for (const { g, von, zahl, mat, M: T, faerb } of L) {
      const e = T.elements,
        A = g.attributes,
        P = A.position.array,
        N = A.normal ? A.normal.array : null,
        C = farbig && (mat.vertexColors || mw || eigen) && A.color ? A.color.array : null,
        cs = C ? A.color.itemSize : 0,
        c = A.position.count,
        // (length of an edge: things are scaled, too)
        um = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]) < 0, // prettier-ignore
        f = eigen || mw ? [1, 1, 1] : [mat.color.r, mat.color.g, mat.color.b];
      if (faerb) for (const q of [0, 1, 2]) f[q] *= faerb[q];
      _inv.copy(T).invert();
      const w = _inv.elements;
      for (let j = 0; j < c; j++) {
        const x = P[3 * j],
          y = P[3 * j + 1],
          z = P[3 * j + 2],
          o = 3 * (v + j);
        pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
        pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (N) {
          const a = N[3 * j],
            b = N[3 * j + 1],
            d = N[3 * j + 2],
            X = w[0] * a + w[1] * b + w[2] * d,
            Y = w[4] * a + w[5] * b + w[6] * d,
            Q = w[8] * a + w[9] * b + w[10] * d,
            l = hypot(X, Y, Q) || 1;
          nor[o] = X / l;
          nor[o + 1] = Y / l;
          nor[o + 2] = Q / l;
        }
      }
      if (col)
        for (let j = 0; j < c; j++) {
          const o = nf * (v + j);
          for (let q = 0; q < 3; q++) col[o + q] = (C ? C[cs * j + q] : 1) * f[q];
          if (mw) col[o + 3] = cs === 4 ? C[4 * j + 3] : 0;
        }
      if (uv && A.uv) uv.set(A.uv.array.length === 2 * c ? A.uv.array : A.uv.array.subarray(0, 2 * c), 2 * v);
      const I = g.index ? g.index.array : null;
      for (let j = 0; j < zahl; j += 3) {
        const p = I ? I[von + j] : von + j,
          q = I ? I[von + j + 1] : von + j + 1,
          r = I ? I[von + j + 2] : von + j + 2;
        idx[i++] = v + p;
        idx[i++] = v + (um ? r : q);
        idx[i++] = v + (um ? q : r);
      }
      v += c;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, nf));
    if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, eigen || mw || klar ? M : FSTOFF.mat(k));
    m.name = 'halle:' + (eigen ? 'holz' : k);
    // (rods and fittings throw no shadow one would miss)
    m.castShadow = !klar && k !== 'metall';
    m.receiveShadow = !klar;
    if (klar) m.renderOrder = 2;
    return m;
  }
  // only the triangles over these rectangles of the floor, each moved with its rectangle → is anything left
  function nurTeile(g, teile) {
    const P = g.attributes.position,
      I = g.index.array,
      T = teile.map(q => ({ ...q, s: sin(q.az * D2R), c: cos(q.az * D2R), d: drehen(q.um[0], q.um[1], q.az) })),
      neu = new Map(),
      idx = [],
      von = [],
      wo = (x, y) =>
        T.find(({ x: a, y: b, s, c, r }) => {
          const u = (x - a) * c - (y - b) * s,
            v = (x - a) * s + (y - b) * c;
          return u > r[0] && u < r[1] && v > r[2] && v < r[3];
        });
    for (let i = 0; i < I.length; i += 3) {
      const E = [I[i], I[i + 1], I[i + 2]],
        q = wo((P.getX(E[0]) + P.getX(E[1]) + P.getX(E[2])) / 3, -(P.getZ(E[0]) + P.getZ(E[1]) + P.getZ(E[2])) / 3);
      if (!q) continue;
      for (const e of E) {
        if (!neu.has(e)) {
          neu.set(e, von.length);
          von.push([e, q.d]);
        }
        idx.push(neu.get(e));
      }
    }
    if (!idx.length) return false;
    for (const [k, a] of Object.entries(g.attributes)) {
      const n = a.itemSize,
        A = new Float32Array(n * von.length);
      for (const [j, [e, d]] of von.entries()) {
        A.set(a.array.subarray(n * e, n * e + n), n * j);
        if (a !== P) continue;
        A[3 * j] += d[0];
        A[3 * j + 2] -= d[1];
      }
      g.setAttribute(k, new THREE.BufferAttribute(A, n));
    }
    g.setIndex(idx);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return true;
  }
  const hat = (H, id, key) => H.B.has(id + '|' + key);
  function bild(H, id, key, L, o) {
    const k = id + '|' + key,
      alt = H.B.get(k);
    if (alt) wegBild(H, k, alt);
    // (the arm apart: while it serves the router it is drawn there, alive)
    const G = einfrieren(H, L, id === 'arm' ? Object.assign({}, o, { arm: false }) : o),
      arme = id === 'arm' ? einfrieren(H, L, Object.assign({}, o, { arm: true })).children.slice() : [];
    if (arme.length) G.add(...arme);
    G.name = 'halle:' + k;
    G.visible = false;
    const box = new THREE.Box3();
    for (const m of G.children) box.union(m.geometry.boundingBox);
    H.B.set(k, { id, key, G, box, arme });
    H.G.add(G);
    G.updateMatrixWorld(true);
    return H.B.get(k);
  }
  function ohneArm(H, ja) {
    for (const B of H.B.values()) for (const m of B.arme) m.visible = !ja;
  }
  function wegBild(H, k, B) {
    B.G.removeFromParent();
    for (const m of B.G.children) m.geometry.dispose();
    H.B.delete(k);
    if (H.da.get(B.id) === B) H.da.delete(B.id);
  }
  function zeig(H, id, key) {
    const neu = key === null ? null : H.B.get(id + '|' + key) || null,
      alt = H.da.get(id) || null;
    if (neu === alt) return;
    if (alt) alt.G.visible = false;
    if (neu) {
      neu.G.visible = !H.weg.has(neu);
      H.da.set(id, neu);
    } else H.da.delete(id);
  }
  // ---------------------------------------------------------------- nothing in the way ----------------------------------------------------------------
  // where a line from a to b (three's axes, the frame of the hall) meets a box, 0 … 1 along it; 2: not at all
  function trifft(B, a, b, luft = 0) {
    let t0 = 0,
      t1 = 1;
    for (const k of ['x', 'y', 'z']) {
      const d = b[k] - a[k],
        u = B.min[k] - luft,
        v = B.max[k] + luft;
      if (abs(d) < 1e-9) {
        if (a[k] < u || a[k] > v) return 2;
        continue;
      }
      const p = (u - a[k]) / d,
        q = (v - a[k]) / d;
      t0 = max(t0, min(p, q));
      t1 = min(t1, max(p, q));
      if (t0 > t1) return 2;
    }
    return t0;
  }
  // … or one of its triangles
  function schneidet(g, a, b) {
    const P = g.attributes.position.array,
      I = g.index.array,
      dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z;
    for (let i = 0; i < I.length; i += 3) {
      const p = 3 * I[i],
        q = 3 * I[i + 1],
        r = 3 * I[i + 2],
        ux = P[q] - P[p],
        uy = P[q + 1] - P[p + 1],
        uz = P[q + 2] - P[p + 2],
        vx = P[r] - P[p],
        vy = P[r + 1] - P[p + 1],
        vz = P[r + 2] - P[p + 2],
        hx = dy * vz - dz * vy,
        hy = dz * vx - dx * vz,
        hz = dx * vy - dy * vx,
        det = ux * hx + uy * hy + uz * hz;
      if (abs(det) < 1e-12) continue;
      const sx = a.x - P[p],
        sy = a.y - P[p + 1],
        sz = a.z - P[p + 2],
        u = (sx * hx + sy * hy + sz * hz) / det;
      if (u < 0 || u > 1) continue;
      const qx = sy * uz - sz * uy,
        qy = sz * ux - sx * uz,
        qz = sx * uy - sy * ux,
        w = (dx * qx + dy * qy + dz * qz) / det;
      if (w < 0 || u + w > 1) continue;
      const t = (vx * qx + vy * qy + vz * qz) / det;
      if (t > 0.01 && t < 0.97) return true;
    }
    return false;
  }
  const _a = v3(),
    _b = v3();
  // is something of it nearer to the eye than r?
  const nahe = (g, a, r) => {
    const P = g.attributes.position.array;
    for (let i = 0; i < P.length; i += 3) if (abs(P[i] - a.x) < r && abs(P[i + 1] - a.y) < r && abs(P[i + 2] - a.z) < r) return true; // prettier-ignore
    return false;
  };
  // v44-werk: a planned hall has its walls and its roof off while one watches (gg/gg_werkstatt.js oeffneDach). A post or the open gate right before the eye, or between it and the work: then
  // posts, rafters and gate go as well, as long as the shot lasts. lok: a place of the film in the frame of the hall, w, d: its sides, D: its posts [x, y, radius]
  // (V50: an eye that goes along with a trolley has aims of its own at every spot of its way: then ziele[i] are those of augen[i])
  const bei = (Z, i) => (Z.length && Array.isArray(Z[0][0]) ? Z[i] : Z);
  function pfostenDavor(lok, w, d, D, augen, ziele) {
    const innen = (p, r) => abs(p[0]) < w / 2 - r && abs(p[1]) < d / 2 - r;
    return augen.some((a, i) => {
      const e = lok(a);
      return bei(ziele, i).some(z => {
        const t = lok(z),
          dx = t[0] - e[0],
          dy = t[1] - e[1],
          l = hypot(dx, dy) || 1;
        // (through a wall one looks through its studs, from outside as from inside: the smoking box stands before the hall)
        if ((!innen(e, 0.12) && innen(t, 0)) || (innen(e, 0) && !innen(t, -0.12))) return true;
        return D.some(([x, y, r]) => {
          const u = ((x - e[0]) * dx + (y - e[1]) * dy) / l, // so far before the eye …
            q = abs((x - e[0]) * dy - (y - e[1]) * dx) / l; // … and so far beside the line
          return u > -0.1 && u < l - 0.25 && (q < r || (u < 1.25 && q < r + 0.74 * u));
        });
      });
    });
  }
  // the garage's own frame, from its middle: the corners, the sides of its door (garden/garage.js)
  const ECKEN = [[-1.95, -1.95, 0.1], [1.95, -1.95, 0.1], [-1.95, 1.95, 0.1], [1.95, 1.95, 0.1], [-1.25, 1.95, 0.1], [1.25, 1.95, 0.1]], // prettier-ignore
    // does a place of the story lie in it?
    inGarage = H => Object.values(H.plan.ort).some(q => !q.aussen && GARAGE.inside(...WPREIN.welt(H.P, q.x, q.y)));
  function geruest(H, augen, ziele) {
    for (const it of GBAU.state.items || []) {
      const L = it.typ === 'werkschuppen' && GB3D.LIVE.get(it.id);
      if (!L) continue;
      const o = GBKAT.opts(it.typ, it.o),
        lok = q => WPREIN.lokal(it, ...WPREIN.welt(H.P, q[0], q[1])),
        D = FWERKST.pfosten(o).map(p => [...p, 0.16]);
      if (o.sv === 'tor') {
        // (its leaf stands open before the field beside it)
        const [p, q] = FWERKST.torFeld(o);
        for (let x = q; x < q + (q - p); x += 0.3) D.push([x, o.d / 2 + 0.06, 0.2]);
      }
      const davor = pfostenDavor(lok, o.w, o.d, D, augen, ziele),
        ohne = !!(window.GGWOBEN && window.GGWOBEN.ohneBalken); // (V52: the beams are off as long as one wants them off)
      for (const me of L.group.children)
        if (me.userData.geruest) {
          me.visible = !davor && !ohne;
          me.layers.mask = me.visible ? 1 : 0;
        }
      for (const k of L.doors) if (DOORS[k]) (DOORS[k].halter || DOORS[k].group).visible = !davor && !ohne;
    }
    // V49: … and the garage's as well: the oiling in the L-shape was a picture of its door frame, in the barn one looks from its door to the bench
    const lokG = q => GARAGE.innen(...WPREIN.welt(H.P, q[0], q[1])).map(v => v - 2);
    GARAGE.gestell(pfostenDavor(lokG, 4, 4, ECKEN, augen, ziele) || !!(window.GGWOBEN && window.GGWOBEN.ohneBalken));
  }
  // does the line from a to b go through the box [half its width, half its depth, from, to]?
  const durch = (a, b, [x, y, z0, z1]) => {
    let t0 = 0,
      t1 = 1;
    for (const [p, q, lo, hi] of [[a[0], b[0], -x, x], [a[1], b[1], -y, y], [a[2], b[2], z0, z1]]) {
      const d = q - p;
      if (abs(d) < 1e-9) {
        if (p < lo || p > hi) return false;
        continue;
      }
      t0 = max(t0, min((lo - p) / d, (hi - p) / d));
      t1 = min(t1, max((lo - p) / d, (hi - p) / d));
    }
    return t0 <= t1;
  }; // prettier-ignore
  // natur-einfuehrung (the oiling in the gable hall was a picture of the back of a board): what hangs or stands in it and is no machine – the tool wall, a
  // shelf, the ladder – makes way as well while it is between the eye and the work
  function moebel(H, augen, ziele) {
    for (const it of GBAU.state.items || []) {
      const L = it.typ === 'ding' && GB3D.LIVE.get(it.id),
        o = it.o || {};
      if (!L || !o.w) continue;
      const lok = q => [...WPREIN.lokal(it, ...WPREIN.welt(H.P, q[0], q[1])), q[2]],
        z0 = min(...(o.moebel && o.moebel.length ? o.moebel : [{}]).map(m => m.z || 0)),
        K = [o.w / 2 + 0.08, o.d / 2 + 0.08, z0 - 0.08, z0 + o.h + 0.08];
      // (V52: from above nothing hangs on a wall that is not there: gg/gg_werk_oben.js)
      const O = window.GGWOBEN;
      L.group.visible =
        !(O && O.ohneBalken && O.haengt(it)) &&
        !augen.some((a, i) => {
          const e = lok(a),
            // (V49: … and so does a shelf right beside the eye that fills a side of the picture)
            c = [clamp(e[0], -K[0], K[0]) - e[0], clamp(e[1], -K[1], K[1]) - e[1]],
            eng = K[3] > e[2] - 0.5 && hypot(c[0], c[1]) < 0.9;
          return bei(ziele, i).some(z => {
            const t = lok(z),
              v = [t[0] - e[0], t[1] - e[1]],
              w = hypot(v[0], v[1]) || 1,
              u = (c[0] * v[0] + c[1] * v[1]) / w,
              l = hypot(w, t[2] - e[2]),
              k = max(0.1, 1 - 0.3 / l); // (what one looks at stands on something)
            if (eng && u > 0 && abs(c[0] * v[1] - c[1] * v[0]) / w < 0.1 + 0.74 * u) return true;
            return durch(e, e.map((v, i) => v + (t[i] - v) * k), K); // prettier-ignore
          });
        });
    }
  }
  function sicht(H, augen, ziele) {
    geruest(H, augen, ziele);
    moebel(H, augen, ziele);
    H.weg.clear();
    for (const B of H.da.values()) {
      let zu = false;
      // (walls, posts and shelves step aside for the whole trip, a machine only where it is in the way at once: nothing shall be gone that was there a moment ago)
      for (const auge of B.box.isEmpty() ? [] : bei(ziele, 0) === ziele ? augen : augen.slice(0, 1)) {
        ort(...auge, _a);
        // (the eye among its things)
        zu = zu || (trifft(B.box, _a, _a, 0.3) < 2 && B.G.children.some(m => nahe(m.geometry, _a, 0.3)));
        for (const z of bei(ziele, 0)) {
          if (zu) break;
          ort(...z, _b);
          // (half a metre before the aim: what one looks at stands on something)
          const l = _a.distanceTo(_b);
          _b.lerp(_a, min(0.9, 0.3 / (l || 1)));
          if (trifft(B.box, _a, _b) > 1) continue;
          zu = B.G.children.some(m => !/klar|glas/.test(m.name) && trifft(m.geometry.boundingBox, _a, _b) < 2 && schneidet(m.geometry, _a, _b)); // prettier-ignore
        }
      }
      if (zu) H.weg.add(B);
      B.G.visible = !zu;
    }
    return H.weg.size;
  }
  const klar = (H, a, b) => {
    ort(...a, _a);
    ort(...b, _b);
    for (const B of H.da.values()) if (!B.box.isEmpty() && trifft(B.box, _a, _b) < 1) return false;
    return true;
  };
  // ---------------------------------------------------------------- the whole of it ----------------------------------------------------------------
  // so far away that the points E are in the picture (above the strip at its lower edge), seen from az (0: from +y), el high → [eye, aim, distance]
  function passe(E, az, el, asp, fov) {
    const s = sin(az * D2R),
      c = cos(az * D2R),
      se = sin(el * D2R),
      ce = cos(el * D2R),
      th = tan((fov * D2R) / 2),
      rechts = [-c, s, 0],
      hoch = [-se * s, -se * c, ce],
      vor = [-ce * s, -ce * c, -se],
      am = (p, m, v) => (p[0] - m[0]) * v[0] + (p[1] - m[1]) * v[1] + (p[2] - m[2]) * v[2],
      M = [0, 1].map(i => (min(...E.map(p => p[i])) + max(...E.map(p => p[i]))) / 2);
    let m = [M[0], M[1], 0.6],
      r = 10;
    for (let k = 0; k < 5; k++) {
      r = max(...E.map(p => max(abs(am(p, m, rechts)) / (th * asp * 0.93), am(p, m, hoch) / (th * 0.9), -am(p, m, hoch) / (th * 0.72)) - am(p, m, vor))); // prettier-ignore
      // (its middle to the middle of the picture)
      const X = E.map(p => am(p, m, rechts) / (r + am(p, m, vor))),
        dx = ((min(...X) + max(...X)) / 2) * r;
      m = m.map((v, i) => v + dx * rechts[i]);
    }
    return [m.map((v, i) => v - r * vor[i]), m, r];
  }
  const ecken = (L, h) =>
    L.flatMap(({ r }) => [0, h].flatMap(z => [[r[0], r[2], z], [r[1], r[2], z], [r[1], r[3], z], [r[0], r[3], z]])); // prettier-ignore
  // V52 (Falko, 27.12.2026: „… ähnlich wie jetzt bei GTA 2 oder bei den Sims, zuschauen zu können, wie das Ganze dann abläuft“): from above over all of it, the yard at the lower edge.
  // It leans to where the work is, the nearer one is the more. OB: turned (az), raised (el), how near (nah, 1: all of it in the picture) – by the mouse of whoever looks
  const OB = { az: 0, el: 62, nah: 1 };
  function oben(H, asp = 1.78, wo = null, fov = 38) {
    const k = [asp.toFixed(2), OB.az.toFixed(1), OB.el.toFixed(1)].join();
    if (!H.von || H.von.k !== k) {
      const [a, b] = [LAGE.nach(0, 0), LAGE.nach(0, 1)].map(q => WPREIN.lokal(H.P, q[0], q[1])),
        az = Math.atan2(b[0] - a[0], b[1] - a[1]) / D2R + OB.az,
        // (what runs outside alone – the generator – need not be in it)
        L = H.plan.L.filter(e => hypot(e.x, e.y) < WEIT && !/^(aggregat|karre)$/.test(e.id));
      H.von = { k, az, E: passe(ecken(L.length ? L : H.plan.L, 1.9), az, OB.el, asp, fov) };
    }
    const [e, m] = H.von.E,
      // (the nearer, the more it goes along with the work)
      nah = clamp((1 - OB.nah) * 2, 0, 1) * (wo ? 1 : 0),
      z = wo ? [m[0] + (wo[0] - m[0]) * nah, m[1] + (wo[1] - m[1]) * nah, m[2]] : m;
    return [e.map((v, i) => z[i] + (v - m[i]) * OB.nah), z, fov];
  }
  // half from above, from the side one looks from; from where no crown stands before it
  function ueberblick(H, asp = 1.78, fov = 44) {
    if (H.ueber && abs(H.ueber.asp - asp) < 0.02) return H.ueber.K;
    const L = H.plan.L.filter(e => hypot(e.x, e.y) < WEIT),
      E = ecken(L, 1.5),
      S = window.GPLAN && window.GPLAN.site ? window.GPLAN.site() : {},
      T = (S.trees || []).map(q => [...WPREIN.lokal(H.P, q[0], q[1]), q[2] || 2, q[3] || 6]);
    let best = null;
    for (const az of [-16, 16, 0, -32, 32, 180])
      for (const el of [36, 46, 28]) {
        const [e, m, r] = passe(E, az, el, asp, fov);
        let zu = 0;
        for (const q of L)
          for (const [x, y, br, ho] of T) {
            // the crown as an egg on its stem
            const z = ho * 0.61,
              D = [q.x - e[0], q.y - e[1], 0.6 - e[2]],
              k = clamp(((x - e[0]) * D[0] + (y - e[1]) * D[1] + (z - e[2]) * D[2]) / (D[0] ** 2 + D[1] ** 2 + D[2] ** 2), 0, 1); // prettier-ignore
            if (hypot((e[0] + D[0] * k - x) / br, (e[1] + D[1] * k - y) / br, (e[2] + D[2] * k - z) / (ho * 0.41)) < 1) zu++; // prettier-ignore
          }
        const wert = zu * 3 + abs(az) / 60 + abs(el - 36) / 30 + r / 40;
        if (!best || wert < best.wert) best = { wert, K: [e, m, fov] };
      }
    H.ueber = { asp, K: best.K };
    return best.K;
  }
  const de = v => v.toLocaleString('de-DE', { maximumFractionDigits: 0 });
  function worte(H) {
    const p = H.plan,
      n = p.L.length,
      muss = p.dach ? p.dach.muss : 0;
    // (v44-werk: a workshop that stands there with all of it needs no advice)
    if (p.L.every(e => e.aussen || e.id === 'saege' || H.K.dinge[e.id]))
      return [`Eure Werkstatt: ${n} Plätze`, 'Jedes Gerät steht dort, wo ihr es hingestellt habt.'];
    return [`Die Werkstatt: ${n} Plätze`, `${de(p.m2)} m² Fläche. Unter Dach gehören ${de(muss)} m², der Rest darf bei trockenem Wetter draußen stehen.`]; // prettier-ignore
  }
  function zahl(H) {
    let netze = 0,
      dreiecke = 0;
    H.G.traverse(o => {
      if (!o.isMesh) return;
      netze++;
      dreiecke += o.geometry.index.count / 3;
    });
    return { bilder: H.B.size, netze, dreiecke: round(dreiecke) };
  }
  function frei(H) {
    // (V49: what stepped aside for the last shot stands there again)
    geruest(H, [], []);
    moebel(H, [], []);
    for (const [k, B] of [...H.B]) wegBild(H, k, B);
    FSTOFF.frei(H.G);
    H.G.removeFromParent();
  }
  // V65: before the gates of the halls, as wide as they are: [[x0, x1, y0, y1] …] in the frame of the saw. Nothing is put down there
  function tore(P) {
    const L = [];
    for (const it of GBAU.state.items || []) {
      if (it.typ !== 'werkschuppen' || hypot(it.x - P.x, it.y - P.y) > WEIT) continue;
      const o = GBKAT.opts(it.typ, it.o);
      if (o.sv !== 'tor') continue;
      const [a, b] = FWERKST.torFeld(o),
        E = [[a, o.d / 2 - 0.5], [b, o.d / 2 - 0.5], [b, o.d / 2 + 2.2], [a, o.d / 2 + 2.2]].map(q => WPREIN.lokal(P, ...WPREIN.welt(it, q[0], q[1]))); // prettier-ignore
      L.push([min(...E.map(q => q[0])), max(...E.map(q => q[0])), min(...E.map(q => q[1])), max(...E.map(q => q[1]))]); // prettier-ignore
    }
    return L;
  }
  // V65: where they come from in the morning and go to in the evening: some steps outside the gate of the hall the work stands in; a workshop under the open sky they enter from the garden
  // (its middle, wherever a way leads there) → { tor: [x, y] a few steps before it, aussen: [x, y] as far off as nobody looks any more } in the frame of the saw, or null
  function draussen(P, plan, von) {
    const meter = FHALLE.gehweit(plan, von),
      zu = (it, x, y) => WPREIN.lokal(P, ...WPREIN.welt(it, x, y)),
      [vx, vy] = WPREIN.welt(P, von[0], von[1]);
    // straight on from there, as far as nothing stands in the way
    const R = FHALLE.hindernisse(plan),
      weiter = (p, dx, dy, m) => {
        let k = 0;
        while (k < m && !R.some(q => !(q[4] < 0.15) && p[0] + (k + 0.5) * dx > q[0] - 0.4 && p[0] + (k + 0.5) * dx < q[1] + 0.4 && p[1] + (k + 0.5) * dy > q[2] - 0.4 && p[1] + (k + 0.5) * dy < q[3] + 0.4)) k += 0.25; // prettier-ignore
        return { tor: p, aussen: [p[0] + k * dx, p[1] + k * dy] };
      };
    let best = null;
    for (const it of GBAU.state.items || []) {
      if (it.typ !== 'werkschuppen' || hypot(it.x - P.x, it.y - P.y) > WEIT) continue;
      const o = GBKAT.opts(it.typ, it.o);
      if (o.sv !== 'tor') continue;
      const [a, b] = FWERKST.torFeld(o),
        p = zu(it, (a + b) / 2, o.d / 2 + 2),
        v = WPREIN.lokal(it, vx, vy),
        // (the hall they work in, not the one beside it)
        l = meter(p) + (abs(v[0]) < o.w / 2 + 0.3 && abs(v[1]) < o.d / 2 + 0.3 ? 0 : 40);
      if (l < 90 && (!best || l < best.l)) best = { p, q: zu(it, (a + b) / 2, o.d / 2 + 3), l };
    }
    if (best) return weiter(best.p, best.q[0] - best.p[0], best.q[1] - best.p[1], 6);
    // (round all of it, the machines that stand beside today's mill as well)
    const E = plan.L.filter(e => !e.aussen).flatMap(e => e.moebel).filter(q => abs(q[0]) < 26 && abs(q[2]) < 26), // prettier-ignore
      K = [0, 1, 2, 3].map(i => (i % 2 ? max : min)(...E.map(q => q[i]), plan.rahmen[i])),
      m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
      g = WPREIN.lokal(P, ...LAGE.nach(2, 2)),
      a0 = atan2(g[0] - m[0], g[1] - m[1]);
    let frei = null;
    for (const d of [0, 20, -20, 40, -40, 60, -60, 85, -85, 110, -110, 140, -140, 180]) {
      const s = sin(a0 + d * D2R),
        c = cos(a0 + d * D2R),
        r = min((K[1] - K[0]) / 2 / (abs(s) || 1e-6), (K[3] - K[2]) / 2 / (abs(c) || 1e-6)) + 1.9,
        p = [m[0] + r * s, m[1] + r * c];
      if (!(meter(p) < 60)) continue;
      // (rather a little to the side than two steps to the next hedge)
      const q = weiter(p, s, c, 8),
        w = (8 - hypot(q.aussen[0] - p[0], q.aussen[1] - p[1])) * 1.2 + abs(d) / 25;
      if (!frei || w < frei.w) frei = { q, w };
    }
    return frei && frei.q;
  }
  return {
    grundriss,
    daecher,
    tore,
    draussen,
    bau,
    lage,
    hoehe,
    raum,
    bild,
    ohneArm,
    hat,
    zeig,
    sicht,
    klar,
    ueberblick,
    oben,
    OB,
    worte,
    zahl,
    frei,
  };
})();
if (typeof window !== 'undefined') window.GGFHALLE = GGFHALLE;
