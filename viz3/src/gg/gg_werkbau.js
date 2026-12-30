// ===================== V45: watching a workshop being built, from the empty ground to the last shelf (GGWBAU) =====================
// Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird. Also wie eine bis mehrere Personen die Werkstatt aufbauen und einrichten …
// Und es muss wirklich jeder Schritt gezeigt werden. Also auch die Zwischenschritte sollen gezeigt werden. Und nichts soll einfach erscheinen oder plötzlich spawnen. Auch nicht die Personen“.
// The stages of the area „Werkstatt“ (fert/fert_werkstatt_bau.js) as films on the stage of gg/gg_schau.js: people come from the gate, take the garage down sheet by sheet, carry it over and put it up
// again; what stands in the model is taken apart (gg/gg_zerlegt.js), moved after a plan (gg/gg_umzug.js) and stands there at the end as the model has it. Between two films what lies about
// stays where it is (a pile, the pegs, what stands ready on the slab); where the next one needs a new yard, a new day begins: the picture dissolves and a line says what has been delivered.
//   GGWBAU.stufe(stage, o)      the films of a stage of the workshop o.E (gg/gg_werkbereich.js S.E): [{ id, name, W, L, steht, neu … }] | []
//   GGWBAU.spiele(films, { ab, jetzt, nachschub, fertig })   plays them one after the other       GGWBAU.L(id)   what the stage asks for (gg/gg_schau.js)        GGWBAU.an
//   GGWBAU.reste()              the outlines of what lies about: nobody goes or lays anything down there
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KERN } from '../core/kern.js';
import { scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { BUILD } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GARAGE } from '../garden/garage.js';
import { WORKS } from '../garden/workshop.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { WKRAM } from '../werk/platz_kram.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { BLENDE } from '../render/blende.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGZERL as Z } from './gg_zerlegt.js';
import { GGUMZUG as U } from './gg_umzug.js';
import { GGSCHAU } from './gg_schau.js';
import { GGSCHREIN } from './gg_schau_rein.js';
import { GGWERK } from './gg_werkstatt.js';
import { GGVOR } from './gg_vor.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
import { FWBAU } from '../fert/fert_werkstatt_bau.js';
export const GGWBAU = (() => {
  const { hypot, max, min, atan2, PI } = Math;
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // ---------------------------------------------------------------- things of the model, hidden while their pieces play ----------------------------------------------------------------
  // (a layer no camera draws, as werk/platz_stueck.js does it: core/assets.js CULL and render/fern.js ask `fort` first)
  // FORT: what is hidden now – all of it comes back at the end, however a film was left (v51)
  const FORT = new Set();
  function verstecke(netze, an) {
    for (const o of netze) {
      o.userData.fort = an;
      o.layers.mask = an ? 0 : 1;
      if (an) FORT.add(o);
      else FORT.delete(o);
    }
    markDirty(true);
  }
  // ---------------------------------------------------------------- what stays between two films ----------------------------------------------------------------
  // (the model knows nothing of it: the pegs, a pile of sheets, the new base before the garage stands on it, what was delivered)
  const REST = new Map(); // name → { G: its nets, u: outlines on the site, weg: nets of the model that are hidden as long as it lies there }
  function raeume(name) {
    for (const [n, e] of name ? [[name, REST.get(name)]] : [...REST]) {
      if (!e) continue;
      scene.remove(e.G);
      for (const m of e.G.children) m.geometry.dispose();
      if (e.weg.length) verstecke(e.weg, false);
      REST.delete(n);
      markDirty(true);
    }
  }
  // L: [{ p: parts of a plan or the nets of a piece, P: the pose they stand in }]; umriss: outlines nobody walks through
  function lasse(name, L, umriss = [], weg = []) {
    raeume(name);
    if (weg.length) verstecke(weg, true);
    const by = new Map(),
      G = new THREE.Group();
    for (const { p, P } of L)
      for (const q of p) {
        if (q.m === 'z:mass') continue;
        const g0 = q.geo || (Z.eigen(q) ? Z.geoOf(q) : GB3D.geoOf(q));
        if (!g0 || !g0.attributes.position.count) continue;
        if (!by.has(q.m)) by.set(q.m, []);
        by.get(q.m).push((g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(Z.matrix(P)));
      }
    for (const [m, g] of by) {
      // (a merged net wants the same from each of them)
      for (const x of g) for (const k of Object.keys(x.attributes)) if (!g.every(y => y.attributes[k])) x.deleteAttribute(k); // prettier-ignore
      const o = new THREE.Mesh(g.length > 1 ? mergeGeometries(g, false) : g[0], Z.mat(m) || GB3D.mat(m, {}));
      o.castShadow = o.receiveShadow = true;
      o.userData.noMerge = true;
      o.name = 'werkbau:' + name;
      G.add(o);
    }
    scene.add(G);
    REST.set(name, { G, u: umriss, weg });
    markDirty(true);
  }
  const reste = () => [...REST.values()].flatMap(e => e.u),
    // a rectangle w × d round the origin of a frame
    feld = (P, w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(p => U.um(P, [p[0], p[1], 0]).slice(0, 2)), // prettier-ignore
    // everything a film has put up or laid down, where it is at its end
    zuletzt = f => f.W.teile.filter(t => !t.hilf).map(t => ({ p: t.p, P: f.P })),
    // the battens of a pile that is still to come
    latten = (P, H) => ({ p: H.leisten.map(a => ({ t: 'box', m: 'holz', a })), P });
  // ---------------------------------------------------------------- a free place for the piles ----------------------------------------------------------------
  // the nearest to `ziel` where a rectangle w × d (along the frame turned by grad) lies free: on open ground, off the ways of trees and houses, outside the outlines `nicht`
  function platz(ziel, w, d, grad, nicht, frei) {
    const a = (grad * PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      passt = (x, y) => {
        for (let u = -w / 2; u <= w / 2 + 0.01; u += w / Math.ceil(w / 0.4))
          for (let v = -d / 2; v <= d / 2 + 0.01; v += d / Math.ceil(d / 0.4)) {
            const p = [x + u * c - v * s, y + u * s + v * c];
            if (!frei(p[0], p[1]) || nicht.some(q => GBREGELN.inP(p, q))) return false;
          }
        return true;
      };
    for (let r = 0; r < 14; r += 0.5)
      for (let k = 0, n = max(1, Math.round(r * 5)); k < n; k++) {
        const v = (k / n) * 2 * PI,
          x = ziel[0] + r * Math.sin(v),
          y = ziel[1] + r * Math.cos(v);
        if (passt(x, y)) return U.ort(x, y, grad, boden(x, y));
      }
    return U.ort(ziel[0], ziel[1], grad, boden(ziel[0], ziel[1]));
  }
  // ---------------------------------------------------------------- the garage ----------------------------------------------------------------
  const wo = () => {
    const g = GARAGE.lage();
    return U.ort(g.cx + 2 * g.c - 2 * g.s, g.cy + 2 * g.s + 2 * g.c, (atan2(g.s, g.c) * 180) / PI);
  };
  const G = { teile: null, netze: null, rest: null, auf: {} };
  function garage() {
    if (G.teile) return G;
    const alt = GARAGE.alt,
      tore = GARAGE.GAR.alt.leaves,
      huelle = [],
      inhalt = [];
    alt.updateMatrixWorld(true);
    const geh = (o, drin) => {
      if (o.userData.platte) return;
      const i = drin || o.name === 'garage-inhalt' || /^garage:(regale|gross|klein)$/.test(o.userData.haus2 || '');
      if (o.isMesh && !o.isInstancedMesh) (i ? inhalt : huelle).push(o);
      for (const c of o.children) if (!tore.some(t => t.g === c)) geh(c, i);
    };
    geh(alt, false);
    const zu = Z.matrix(wo()).invert(),
      Q = Z.nimm(huelle, zu, U.GARAGE.regeln(GARAGE.stoff, GARAGE.Z0, GARAGE.HW), { einzeln: m => m === GARAGE.stoff.blech || m === GARAGE.stoff.innen }); // prettier-ignore
    G.teile = Q.teile;
    G.rest = Q.rest;
    const tn = [];
    for (const [i, t] of tore.entries()) {
      const N = [];
      t.g.traverse(o => o.isMesh && N.push(o));
      tn.push(...N);
      // (so far it has still to go until it is open: its box is taken as it hangs just now)
      G.auf[i ? 'tor-o' : 'tor-w'] = t.side * t.travel * (1 - t.k);
      G.teile.push(...Z.nimm(N, zu, [{ id: i ? 'tor-o' : 'tor-w', name: 'Torflügel', art: 'tor', kg: 26, lager: 'blech', n: [0, 1], passt: () => true }]).teile); // prettier-ignore
    }
    // everything that is the garage – not the base it stands on
    G.netze = [];
    const alle = o => {
      if (o.userData.platte) return;
      if (o.isMesh) G.netze.push(o);
      o.children.forEach(alle);
    };
    alle(alt);
    G.netze.push(...tn.filter(o => !G.netze.includes(o)));
    return G;
  }
  const TOR = () => KERN.spots().eingang.pos;
  // its base at the new place: kerb stones, gravel, slabs – as a plan with a yard of its own (what is laid was delivered)
  function sockelFilm(B, zeig) {
    const S0 = GARAGE.sockel,
      N = [];
    S0.updateMatrixWorld(true);
    S0.traverse(o => o.isMesh && N.push(o));
    const { teile } = Z.nimm(N, Z.matrix(wo()).invert(), U.SOCKEL.regeln(GARAGE.stoff)),
      da = () => B,
      W = U.film({ id: 'garage-boden', name: 'Boden für die Garage', teile, von: da, nach: da, rahmen: B, dazu: U.SOCKEL.splitt(-0.04, 0.095), schritte: U.SOCKEL.bauen, ankunft: TOR(), dreh: Z.dreh }); // prettier-ignore
    for (const t of W.teile) delete t.wo;
    W.ohneHof = false;
    return film('boden', { id: 'sockel', name: 'Boden für die Garage', ort: B, W }, { zeig, nachher: f => lasse('sockel', zuletzt(f), [feld(B, 4.3, 4.3)]) }); // prettier-ignore
  }
  // (it lies there already where the film begins later)
  function sockelDa(B) {
    if (REST.has('sockel')) return;
    GARAGE.sockel.updateMatrixWorld(true);
    const zu = Z.matrix(wo()).invert(),
      p = GARAGE.sockel.children.map(o => ({ m: Z.key(o.material), geo: o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(zu, o.matrixWorld)) })); // prettier-ignore
    lasse('sockel', [{ p, P: B }], [feld(B, 4.3, 4.3)]);
  }
  // what stands in it, in things two people can move
  const I = { teile: null, netze: null, lose: [] };
  function inhalt() {
    if (I.teile) return I;
    const alt = GARAGE.alt,
      N = [];
    alt.updateMatrixWorld(true);
    const geh = (o, drin) => {
      if (o.userData.platte) return;
      const i = drin || o.name === 'garage-inhalt' || /^garage:(regale|gross|klein)$/.test(o.userData.haus2 || '');
      if (i && o.isMesh && !o.isInstancedMesh) N.push(o);
      for (const c of o.children) geh(c, i);
    };
    geh(alt, false);
    const zu = Z.matrix(wo()).invert();
    I.netze = N;
    I.teile = Z.nimm(N, zu, U.INHALT.regeln()).teile;
    // (things one can take in the game: garden/garage_play.js)
    const GP = window.GPLAY,
      kanne = T => T && T.state === 'world' && T.world;
    for (const [id, name, g, kg, roll] of [
      ['maeher', 'Rasenmäher', GP && GP.MW.g, 32, 'raeder'],
      ['kanister-1', 'Benzinkanister', GP && kanne(GP.CANT), 9, false],
      [
        'kanister-2',
        'Dieselkanister',
        window.QUESTS && window.QUESTS.things && kanne(window.QUESTS.things.CAN),
        9,
        false,
      ],
    ]) {
      if (!g) continue;
      g.updateMatrixWorld(true);
      const N2 = netzeIn(g),
        t = Z.ganz(N2, zu, { id, name, art: id.split('-')[0], kg, lager: 'platten', roll, n: [0, 1] });
      if (!t || Math.abs(t.mass.c[0]) > 2 || Math.abs(t.mass.c[1]) > 2) continue;
      I.teile.push(t);
      I.lose.push(...N2);
    }
    return I;
  }
  // … onto a tarpaulin beside it, upright and side by side
  function leerFilm(A, nicht) {
    const { teile, netze, lose } = inhalt(),
      L = teile.map(teil => ({ teil })),
      R = reihen(L, 6.4),
      frei = GGSCHAU.frei(null, 'garage'),
      gA = -U.gradVon(A),
      p = platz(U.um(A, [-(2.6 + R.d / 2 + 1.2), 0.6, 0]), R.d + 0.8, R.w + 0.8, gA, [feld(A, 5, 5), feld(U.nach(A, U.ort(0, 3.4)), 3, 3), ...nicht], frei), // prettier-ignore
      M = new Map(L.map(e => [e.teil.id, U.nach(p, U.nach(U.ort(0, 0, 90), e.lage))]));
    const F = film('garage', { id: 'leer', name: 'Garage leer räumen', ort: A, W: U.film({ id: 'garage-leer', name: 'Garage leer räumen', teile, von: () => A, nach: id => M.get(id), rahmen: A, schritte: U.INHALT.raeumen, ankunft: TOR(), dreh: Z.dreh }) }, { zeig: an => (verstecke([...netze, ...lose], an), GARAGE.offen(an, false), GGVOR.tor(an)), haus: 'garage', nachher: f => lasse('inhalt', zuletzt(f), [feld(p, R.d + 0.4, R.w + 0.4)], lose) }); // prettier-ignore
    F.feld = feld(p, R.d + 0.8, R.w + 0.8);
    return F;
  }
  // A, B: where it stands before and after; nicht: what else will be built (outlines on the site)
  function garageFilme(A, B, nicht) {
    const T = garage().teile,
      ids = T.map(t => t.id),
      frei = GGSCHAU.frei(null, 'garage'),
      reihen = U.GARAGE.haufen(ids),
      H1 = U.haeufen(T, reihen),
      H2 = U.haeufen(T, reihen.map(r => r.map(g => Object.assign({}, g, { ids: g.ids.slice().reverse() })))), // prettier-ignore
      grund = (P, e) => [[-e, -e], [e, -e], [e, e], [-e, e]].map(p => U.um(P, [p[0], p[1], 0]).slice(0, 2)), // prettier-ignore
      weg = [B.t[0] - A.t[0], B.t[1] - A.t[1]],
      l = hypot(weg[0], weg[1]) || 1,
      n = [weg[0] / l, weg[1] / l],
      um = 2 + H1.d / 2 + 1.7,
      gA = -U.gradVon(A),
      gB = -U.gradVon(B),
      p1 = platz([A.t[0] + n[0] * um, A.t[1] + n[1] * um], H1.w + 1, H1.d + 1, gA, [grund(A, 3.3), grund(B, 3.3), ...nicht], frei), // prettier-ignore
      p2 = platz([B.t[0] - n[0] * (um + 0.8), B.t[1] - n[1] * (um + 0.8)], H2.w + 1, H2.d + 1, gB, [grund(B, 3.4), ...nicht], frei), // prettier-ignore
      auf = (P, H) => id => H.lage.has(id) && U.nach(P, H.lage.get(id)),
      leisten = [{ von: p1, a: H1.leisten }, { von: p2, a: H2.leisten }], // prettier-ignore
      dreh = Z.dreh;
    const F = [
      // (V65: the gate still stands open from clearing it out. Closed, whoever is left inside walked right through it)
      { id: 'ab', name: 'Garage abbauen', ort: A, W: U.film({ id: 'garage-ab', name: 'Garage abbauen', teile: T, von: id => (G.auf[id] ? U.nach(A, U.ort(G.auf[id], 0)) : A), nach: auf(p1, H1), rahmen: A, haus: true, leisten, schritte: U.GARAGE.ab, ankunft: TOR(), dreh }) }, // prettier-ignore
      { id: 'rueber', name: 'Garage nach hinten tragen', ort: p2, W: U.film({ id: 'garage-rueber', name: 'Garage nach hinten tragen', teile: T, von: auf(p1, H1), nach: auf(p2, H2), rahmen: p2, leisten, schritte: U.GARAGE.rueber, ankunft: TOR(), dreh }) }, // prettier-ignore
      { id: 'auf', name: 'Garage aufstellen', ort: B, W: U.film({ id: 'garage-auf', name: 'Garage aufstellen', teile: T, von: auf(p2, H2), nach: () => B, rahmen: B, fertig: true, leisten, schritte: U.GARAGE.auf, ankunft: TOR(), dreh }) }, // prettier-ignore
    ].map(f => film('garage', f, { zeig: an => verstecke(G.netze, an), haus: 'garage', raus: ['sockel', 'leisten'] }));
    F.latten = [latten(p1, H1), latten(p2, H2)];
    return F;
  }
  // ---------------------------------------------------------------- today's lean-to ----------------------------------------------------------------
  const woUnterstand = () => {
    const B = BUILD.werkstatt,
      [x, y] = U.UNTERSTAND.MITTE,
      c = B.tf(x, y),
      e = B.tf(x + 1, y);
    return U.ort(c[0], c[1], (atan2(e[1] - c[1], e[0] - c[0]) * 180) / PI);
  };
  const H = { teile: null, netze: null, rest: null };
  function unterstand() {
    if (H.teile) return H;
    // (every machine and bench out of the building's nets first)
    WORKS.loese();
    BUILD.werkstatt.root.updateMatrixWorld(true);
    H.netze = WSTUECK.netze();
    const Q = Z.nimm(H.netze.filter(o => !o.isInstancedMesh), Z.matrix(woUnterstand()).invert(), U.UNTERSTAND.regeln(WORKS.T0.bau), { einzeln: m => m === WORKS.T0.bau.ply, nah: 0.35 }); // prettier-ignore
    H.teile = Q.teile;
    H.rest = Q.rest;
    return H;
  }
  // A, B: where it stands before and after (B null: it does not come back); nicht: what will be built
  function unterstandFilme(A, B, nicht) {
    const T = unterstand().teile,
      ids = T.map(t => t.id),
      frei = GGSCHAU.frei(null, 'werkstatt'),
      H1 = U.haeufen(T, U.UNTERSTAND.haufen(ids)),
      grund = P => [[-4, -2.2], [4, -2.2], [4, 2.6], [-4, 2.6]].map(p => U.um(P, [p[0], p[1], 0]).slice(0, 2)), // prettier-ignore
      gA = -U.gradVon(A),
      vorn = U.um(A, [0, 2.6 + H1.d / 2 + 0.6, 0]),
      p1 = platz(vorn, H1.w + 0.8, H1.d + 0.8, gA, [grund(A), ...(B ? [grund(B)] : []), ...nicht], frei),
      auf = id => H1.lage.has(id) && U.nach(p1, H1.lage.get(id)),
      dreh = Z.dreh,
      F = [{ id: 'ab', name: 'Unterstand abbauen', ort: A, W: U.film({ id: 'unterstand-ab', name: 'Unterstand abbauen', teile: T, von: () => A, nach: auf, rahmen: A, haus: true, leisten: [{ von: p1, a: H1.leisten }], schritte: U.UNTERSTAND.ab, ankunft: TOR(), dreh }) }]; // prettier-ignore
    if (B) F.push({ id: 'auf', name: 'Unterstand aufstellen', ort: B, W: U.film({ id: 'unterstand-auf', name: 'Unterstand aufstellen', teile: T, von: auf, nach: () => B, rahmen: B, fertig: true, leisten: [{ von: p1, a: H1.leisten }], schritte: U.UNTERSTAND.auf, ankunft: TOR(), dreh }) }); // prettier-ignore
    const L = F.map(f => film('abbau', f, { zeig: an => WSTUECK.leihe(an || !B), haus: 'werkstatt', raus: ['leisten'], nachher: B ? null : q => lasse('unterstand', zuletzt(q), [feld(p1, H1.w + 0.3, H1.d + 0.3)]) })); // prettier-ignore
    L.latten = [latten(p1, H1)];
    return L;
  }
  // ---------------------------------------------------------------- machines, benches, shelves: whole things ----------------------------------------------------------------
  const netzeIn = g => {
    const N = [];
    if (g) g.traverse(o => o.isMesh && !o.isInstancedMesh && N.push(o));
    return N;
  };
  const posen = r => U.ort(r.c[0], r.c[1], -r.az);
  // the machines and benches of today: where each of them stands in the garden as it is shown now (none: put away)
  function stehen() {
    const M = new Map();
    for (const S of WORKS.stk.values()) if (!S.weg) M.set('h:ws-' + S.key, posen(S.H.recht(S.c)));
    return M;
  }
  const KG = { saege: 120, aggregat: 85, kreissaege: 28, schleifer: 75, schubladen: 40, holz: 60, karre: 14 };
  // (not the shade on the ground, not the glow of a fire)
  const netzeZum = g =>
    netzeIn(g).filter(
      o => !o.userData.echt && !o.userData.glow && (!o.material.transparent || o.material.opacity > 0.2)
    );
  // … as pieces, each in its own frame
  function stuecke(keys) {
    WORKS.loese();
    return keys
      .map(key => {
        const S = WORKS.stk.get(key.replace(/^h:ws-/, '')),
          netze = [...netzeIn(S.g), ...(S.items || []).flatMap(it => netzeIn(it.root))],
          kg = KG[S.key] || 45;
        if (S.g) S.g.updateMatrixWorld(true);
        // (a tarpaulin that is folded away, a head that is not the one shown: only what is drawn)
        const N = netze.filter(o => sichtbar(o, S.g));
        return { key, netze, teil: Z.ganz(N, Z.matrix(posen(S.H.recht(S.c))).invert(), { id: S.key, name: S.name, kg, lager: 'platten', roll: kg > 38 }) }; // prettier-ignore
      })
      .filter(e => e.teil);
  }
  const sichtbar = (o, bis) => {
    for (let a = o; a && a !== bis; a = a.parent) if (!a.visible) return false;
    return true;
  };
  // what the planner has set for the workshop
  const KGI = { 'ws-trockenregal': 48, 'fert-oeltisch': 70, 'ws-leimtisch': 65, 'fert-leimplatz': 60, 'fert-schleifbank': 70, 'fert-raeucherkiste': 40, 'fert-palette': 90, 'ws-packtisch': 45, holzofen: 95, holzkiste: 25, 'regal-stahl': 38, 'regal-faecher': 30, werkzeugwand: 18, besen: 1, stehleiter: 9, wanduhr: 1, ledleiste: 2.2, wandleuchte: 1.1 }; // prettier-ignore
  const NEU = { von: null, M: new Map() },
    klein = it => !/^(werkschuppen|platten)$/.test(it.typ);
  // its models are fetched one after the other: the pieces are taken when they are all there, from the finished workshop as it is shown (at most `sek` seconds)
  async function vorbereiten(E, sek = 6) {
    if (NEU.von === E) return true;
    const L = E.items.filter(klein),
      da = it => (e => !!e && !!e.group && netzeZum(e.group).length > 0)(GB3D.LIVE.get(it.id));
    for (let t = 0; t < sek * 5 && !L.every(da); t++) await new Promise(ok => setTimeout(ok, 200));
    NEU.von = E;
    NEU.M.clear();
    for (const it of L) {
      if (!da(it)) continue;
      const e = GB3D.LIVE.get(it.id),
        d = it.o && it.o.moebel && it.o.moebel[0] ? it.o.moebel[0].d : it.typ,
        kg = KGI[d] || 50;
      e.group.updateMatrixWorld(true);
      const teil = Z.ganz(netzeZum(e.group), Z.matrix(U.ort(it.x, it.y, 90 - it.az)).invert(), { id: 'n' + it.id, name: (e.B && e.B.facts && e.B.facts.name) || it.was || 'Einrichtung', kg, lager: 'platten', roll: kg > 60 }); // prettier-ignore
      if (teil) NEU.M.set(it.id, teil);
      await new Promise(ok => setTimeout(ok, 0));
    }
    return true;
  }
  const neue = items => items.filter(it => NEU.M.has(it.id)).map(it => ({ teil: NEU.M.get(it.id), nach: U.ort(it.x, it.y, 90 - it.az), it })); // prettier-ignore
  // things to a film: L: [{ teil: the piece, von, nach: where it comes from, where it goes }]
  function dinge(stufe, id, name, L, o) {
    const M = new Map(L.map(e => [e.teil.id, e]));
    const W = U.film({ id: stufe + '-' + id, name, teile: L.map(e => e.teil), von: k => M.get(k).von, nach: k => M.get(k).nach, rahmen: o.rahmen, schritte: o.schritte, ankunft: TOR(), dreh: Z.dreh }); // prettier-ignore
    return film(stufe, { id, name, ort: o.rahmen, W }, o);
  }
  // side by side in rows, the deep ones first (L: [{ teil }]) → { w, d }, each with its place (lage) in the frame of their rectangle; upright as they are
  function reihen(L, breit, gasse = 0.35) {
    const G = L.map(e => {
      const b = e.teil.box;
      return { e, w: b[1] - b[0], d: b[3] - b[2], m: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, b[4]] };
    }).sort((a, b) => b.d - a.d || b.w - a.w);
    let x = 0,
      y = 0,
      tief = 0,
      w = 0;
    for (const q of G) {
      if (x > 0 && x + q.w > breit) {
        x = 0;
        y += tief + gasse;
        tief = 0;
      }
      Object.assign(q, { x: x + q.w / 2, y: y + q.d / 2 });
      x += q.w + 0.25;
      w = max(w, x - 0.25);
      tief = max(tief, q.d);
    }
    const d = y + tief;
    // (its own middle need not be the middle of what is drawn, nor its foot at nought)
    for (const q of G) q.e.lage = U.ort(q.x - w / 2 - q.m[0], d / 2 - q.y - q.m[1], 0, -q.m[2]);
    return { w, d };
  }
  // ---------------------------------------------------------------- a film for gg/gg_schau.js ----------------------------------------------------------------
  // o: { zeig(on): hides in the model what plays, haus: the building of today that is worked on, offen: ids of the halls one looks and walks into, raus: what no longer lies about when it
  // begins, vorher(), nachher(film): what is laid down before and stays afterwards }
  function film(stufe, f, o) {
    const P = f.ort,
      it = { id: `werk:${stufe}:${f.id}`, typ: 'umbau', x: P.t[0], y: P.t[1], az: 90 + U.gradVon(P), o: {} },
      B = { o: {}, doors: [], parts: f.W.teile.flatMap(t => t.p), facts: { name: f.name }, werk: () => f.W };
    return buehne(stufe, f, o, { it, B, gz: P.t[2] }, { geoOf: p => (Z.eigen(p) ? Z.geoOf(p) : GB3D.geoOf(p)), mat: m => Z.mat(m) || GB3D.mat(m, {}) }); // prettier-ignore
  }
  // (planned things that are not there yet)
  const ohne = ids => an => GB3D.jahrSicht(an ? new Set(ids) : null);
  // something the planner has a plan for (paths, the hall): the same film as anywhere in the garden, only that people come from the gate and it goes on afterwards
  function geplant(stufe, it, name, o) {
    const e = GB3D.LIVE.get(it.id),
      W0 = e && GGSCHAU.plan(e.B);
    if (!W0) return null;
    const P = U.ort(it.x, it.y, 90 - it.az, e.gz),
      W = Object.assign({}, W0, { ankunft: U.um(U.zurueck(P), [...TOR().slice(0, 2), 0]).slice(0, 2) }),
      B = { o: e.B.o, typ: e.B.typ, doors: e.B.doors, parts: e.B.parts, facts: Object.assign({}, e.B.facts, { name }), werk: () => W }; // prettier-ignore
    return buehne(stufe, { id: String(it.id), name, ort: P, W }, Object.assign({ id: it.id, zeig: ohne([it.id, ...(o.spaeter || [])]) }, o), { it, B, gz: e.gz }, {}); // prettier-ignore
  }
  // V65: posts, purlins and rafters of the halls one looks into from above (their sheets are off, the timber stays): the camera keeps out of them. By their corners on the site, with heights
  function gebaelk(ids) {
    const O = [];
    for (const it of GBAU.state.items) {
      if (!(ids || []).includes(it.id) || it.typ !== 'werkschuppen') continue;
      const B = GBAU.built(it),
        g = boden(it.x, it.y);
      for (const p of (B && B.parts) || []) {
        if (p.m !== 'holz') continue;
        const b = GGSCHREIN.kasten(GGSCHREIN.ecken(p)),
          Q = [0, 0, 0, 0, g + b[4], g + b[5]];
        Q.ecken = GBREGELN.corners(it, b);
        O.push(Q);
      }
    }
    return O;
  }
  function buehne(stufe, f, o, L, haken) {
    const id = `werk:${stufe}:${f.id}`,
      P = f.ort;
    Object.assign(L, {
      fokus: { art: 'bestand', id: 'garage' },
      zeig(an) {
        if (o.zeig) o.zeig(an);
        if (o.offen) L.auf(an);
      },
      // one looks in from above, the walls stay; at the end the roofs are on again
      auf(an) {
        L.offen = an;
        GGWERK.oeffneDach('werkbau', an ? o.offen : [], false);
        GARAGE.offen(an, false);
        GGVOR.tor(an);
      },
      haken: Object.assign(haken, {
        strahler: stufe !== 'einrichten', // V53: … then the lamps of the hall burn already
        boden,
        hindernis: () => [
          ...GGSCHAU.hindernis(o.id || null, o.haus, { x: P.t[0], y: P.t[1] }, new Set(o.offen ? [...o.offen, 'garage'] : [])), // prettier-ignore
          ...(o.waende || []),
        ],
        gebaelk: () => gebaelk(o.offen),
        // the last step of this film is done: on to the next one, if there is one
        weiter: () => {
          if (!S.an || (S.k >= S.filme.length - 1 && !mehr())) return false;
          S.weiter = true;
          return true;
        },
      }),
    });
    // (said on the card of the step; the bar has a button to the next stage)
    L.kette = {
      kopf: 'Etappe ' + (S.reihe.indexOf(stufe) + 1) + ' von ' + S.reihe.length,
      weiter: S.reihe.indexOf(stufe) < S.reihe.length - 1 && S.ganz ? () => ((S.sprung = S.weiter = true)) : null, // prettier-ignore
    };
    Object.defineProperty(L.haken, 'frei', { get: () => GGSCHAU.frei(o.id || null, o.haus, new Set(o.offen || [])), enumerable: true }); // prettier-ignore
    return { id, name: f.name, W: f.W, P, L, stufe, raus: o.raus || [], vorher: o.vorher || null, nachher: o.nachher || null }; // prettier-ignore
  }
  // ---------------------------------------------------------------- the stages of a workshop ----------------------------------------------------------------
  // the frame of the garden's drawing at (x, y)
  const zeichnung = (x, y, z = 0) => {
    const p = LAGE.nach(x, y);
    return U.ort(p[0], p[1], 90 - LAGE.az(90), z);
  };
  // the ground is cleared: what stood in the way steps aside, pegs and strings show what will be built
  function platzFilm(E) {
    const R = FWERKST.umriss(E.W),
      x0 = min(...R.map(r => r[0])),
      x1 = max(...R.map(r => r[1])),
      y0 = min(...R.map(r => r[2])),
      y1 = max(...R.map(r => r[3])),
      m = [(x0 + x1) / 2, (y0 + y1) / 2],
      teile = [],
      pf = [],
      sn = [];
    for (const [i, r] of R.entries()) {
      const Q = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(p => [p[0] - m[0], p[1] - m[1]]); // prettier-ignore
      Q.forEach((p, k) => {
        const q = Q[(k + 1) % 4],
          a = `pflock-${i + 1}-${k + 1}`,
          b = `schnur-${i + 1}-${k + 1}`;
        teile.push({ id: a, name: 'Pflock', kg: 0.6, lager: 'klein', p: [{ t: 'box', m: 'holz', a: [p[0] - 0.022, p[0] + 0.022, p[1] - 0.022, p[1] + 0.022, 0, 0.42] }] }); // prettier-ignore
        teile.push({ id: b, name: 'Schnur', kg: 0.1, lager: 'klein', spann: { von: [p[0], p[1], 0.36], bis: [q[0], q[1], 0.36] }, p: [{ t: 'stab', m: 'bl_gelb', von: [p[0], p[1], 0.36], bis: [q[0], q[1], 0.36], q: [0.006, 0.006] }] }); // prettier-ignore
        pf.push(a);
        sn.push(b);
      });
    }
    const P = zeichnung(m[0], m[1]),
      tor = U.um(U.zurueck(P), [...TOR().slice(0, 2), 0]).slice(0, 2),
      // (they lie in a bundle at the edge towards the gate)
      l = hypot(tor[0], tor[1]) || 1,
      weit = min((x1 - x0) / 2 / max(0.01, Math.abs(tor[0] / l)), (y1 - y0) / 2 / max(0.01, Math.abs(tor[1] / l))) + 1.4, // prettier-ignore
      frei = GGSCHAU.frei(null, null),
      B0 = U.nach(U.zurueck(P), platz(U.um(P, [(tor[0] / l) * weit, (tor[1] / l) * weit, 0]), 0.9, 0.7, -U.gradVon(P), [], frei)), // prettier-ignore
      LIEGT = [Math.SQRT1_2, 0, 0, Math.SQRT1_2], // (turned on its side)
      ecke = id => teile.find(t => t.id === id).p[0].a,
      an = id => (a => [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, 0.42])(ecke(id)),
      n = [0, 1],
      schritt = (id, nr, titel, x, griffe) => Object.assign({ id, nr, phase: 'Platz', titel, was: '', achten: '', fehler: '', sicher: '', werkzeug: [], material: [], leute: 2, minuten: 60, warten: 0, setzt: [], nimmt: [], griffe }, x), // prettier-ignore
      W = {
        v: 1,
        typ: 'platz',
        name: 'Platz abstecken',
        annahmen: [],
        teile,
        ohneHof: true,
        ankunft: tor,
        schritte: [
          schritt(
            'messen',
            1,
            'Einmessen und Pflöcke schlagen',
            {
              was: `Vom Zaun aus einmessen und an jede Ecke einen Pflock schlagen. Zusammen werden es rund ${Math.round(R.reduce((q, r) => q + (r[1] - r[0]) * (r[3] - r[2]), 0))} Quadratmeter.`,
              achten: E.W.alt
                ? 'Von den Grenzsteinen aus messen, nicht vom Zaun.'
                : 'Zur Grenze bleiben drei Meter frei. Von den Grenzsteinen aus messen, nicht vom Zaun.',
              fehler: 'Nach Augenmaß abstecken. Zehn Zentimeter fehlen später genau an der Fräse.',
              werkzeug: ['Maßband 20 m', 'Hammer'],
              material: [`${pf.length} Pflöcke`],
              setzt: pf,
            },
            [
              // prettier-ignore
              { wer: 1, art: 'messen', an: an(pf[0]), n, dauer: 4, zeit: 0 },
              { wer: 0, art: 'haemmern', an: an(pf[0]), n, teil: pf[0], dauer: 4, zeit: 1 },
              { wer: 2, art: 'haemmern', an: an(pf[2]), n, teil: pf[2], dauer: 4, zeit: 1 },
            ]
          ),
          schritt(
            'schnur',
            2,
            'Schnur spannen',
            {
              was: 'Von Pflock zu Pflock eine Schnur spannen. Jetzt sieht man, wie groß es wirklich wird.',
              achten: 'Beide Diagonalen gleich lang messen: Dann sind die Ecken rechtwinklig.',
              fehler: 'Die Schnur durchhängen lassen.',
              werkzeug: ['Maurerschnur', 'Maßband'],
              material: ['60 m Schnur'],
              minuten: 45,
              setzt: sn,
            },
            [
              // prettier-ignore
              { wer: 0, art: 'halten', an: an(pf[0]), n, dauer: 4, zeit: 0 },
              { wer: 1, art: 'halten', an: an(pf[1]), n, dauer: 4, zeit: 0 },
              { wer: 2, art: 'messen', an: an(pf[2]), n, dauer: 4, zeit: 1 },
            ]
          ),
        ],
      };
    pf.forEach((id, i) => (teile.find(t => t.id === id).wo = { m: [B0.t[0] + ((i % 4) - 1.5) * 0.06, B0.t[1], B0.t[2] + 0.03 + (i >> 2) * 0.046], q: LIEGT, haus: false, n: null })); // prettier-ignore
    return film('platz', { id: 'abstecken', name: 'Platz abstecken', ort: P, W }, { nachher: f => lasse('schnur', zuletzt(f)) }); // prettier-ignore
  }
  // v51: what lies about from building beside the lean-to (werk/platz_kram.js) goes first, to the way at the gate: the garage comes to stand there
  function baureste(E) {
    // (cleared away once it is a group of its own; one's own garden may have cleared it long ago)
    stelle('');
    if (WKRAM.weg) return null;
    stelle('platz');
    const A = woUnterstand(),
      M = U.UNTERSTAND.MITTE,
      WAS = [['palette', 'Holzreste auf der Palette', 70], ['saecke', 'Säcke, Rahmen und Kisten', 60], ['kiste', 'Kiste', 8]], // prettier-ignore
      N = netzeIn(WKRAM.S.g).filter(o => sichtbar(o, WKRAM.S.g)),
      T = Z.nimm(N, Z.matrix(A).invert(), WKRAM.S.kasten.map((k, i) => ({ id: WAS[i][0], name: WAS[i][1], kg: WAS[i][2], lager: 'platten', roll: WAS[i][2] > 38, n: [0, 1], passt: b => (b[0] + b[1]) / 2 + M[0] > k[0] - 0.1 && (b[0] + b[1]) / 2 + M[0] < k[1] + 0.1 && (b[2] + b[3]) / 2 + M[1] > k[2] - 0.1 && (b[2] + b[3]) / 2 + M[1] < k[3] + 0.1 })), { nah: 0.4 }).teile, // prettier-ignore
      L = T.map(teil => ({ teil, von: A }));
    stelle('');
    if (!L.length) return null;
    const R = reihen(L, 5),
      [tx, ty] = TOR(),
      l = hypot(A.t[0] - tx, A.t[1] - ty) || 1,
      s = 3.2 / l,
      nicht = FWERKST.umriss(E.W).map(r => [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(p => LAGE.nach(p[0], p[1]))), // prettier-ignore
      P = platz([tx + (A.t[0] - tx) * s, ty + (A.t[1] - ty) * s], R.w + 0.4, R.d + 0.4, -U.gradVon(A), nicht, GGSCHAU.frei(null, null)); // prettier-ignore
    for (const e of L) e.nach = U.nach(P, e.lage);
    return umraeumen('platz', 'baureste', 'Baureste wegbringen', L, A, {
      phase: 'Platz',
      zeig: an => {
        if (WKRAM.S.g) WKRAM.S.g.visible = !an && !WKRAM.weg;
      },
      nachher: f => lasse('schutt', zuletzt(f), [feld(P, R.w, R.d)]),
      texte: {
        schwer: { titel: 'Palette und Säcke wegfahren', was: 'Die Holzreste auf ihrer Palette und die Säcke neben dem Unterstand kommen an den Weg beim Tor. Dort steht bald die Garage.', achten: 'Was noch trocken ist, gibt Brennholz für den Ofen.', fehler: 'Erst wegräumen, wenn die Garage schon in Teilen daneben liegt.', werkzeug: ['Rollwagen', 'Handschuhe'], material: ['Säcke'] }, // prettier-ignore
        klein: { titel: 'Der Rest von Hand', was: 'Kisten, Leisten und was sonst im Gras liegt. Danach einmal kurz mähen.', achten: 'Schrauben und Nägel aufsammeln, sie finden sonst den Mäher.', fehler: '', werkzeug: ['Eimer', 'Magnet'], material: [] }, // prettier-ignore
      },
    });
  }
  // the garden as it is after a stage (S.hin of gg/gg_werkbereich.js), changed only where it is another one
  function stelle(k) {
    if (S.steht === k) return;
    S.steht = k;
    S.hin(k);
  }
  // the last two stages carry in what is new: it was delivered on one day and stands ready on the free concrete slab at the front, beside it what is not needed any more
  function lager(E, REIHE) {
    if (S.lager && S.lager.E === E) return S.lager;
    const da = () => new Set((GBAU.state.items || []).map(it => it.id)),
      nach = REIHE[REIHE.indexOf('strom') - 1] || '';
    stelle(nach);
    const vor = da();
    stelle('strom');
    const mit = da(),
      S0 = stehen(),
      ofen = neue(E.items.filter(it => klein(it) && mit.has(it.id) && !vor.has(it.id))),
      rest = neue(E.items.filter(it => klein(it) && !mit.has(it.id)));
    stelle('einrichten');
    const S1 = stehen();
    stelle('strom');
    const weit = q => hypot(S1.get(q).t[0] - S0.get(q).t[0], S1.get(q).t[1] - S0.get(q).t[1]),
      um = stuecke([...S0.keys()].filter(q => S1.has(q) && weit(q) > 0.3)),
      weg = stuecke([...S0.keys()].filter(q => !S1.has(q)));
    for (const e of um) Object.assign(e, { von: S0.get(e.key), nach: S1.get(e.key) });
    const L = [...ofen, ...rest, ...weg],
      R = reihen(L, 3.9),
      // (the front edge of the slab is where people come from: the first row stands there)
      platte = zeichnung(2, 4 - 0.1 - R.d / 2, GARAGE.Z0);
    for (const e of [...ofen, ...rest]) e.von = U.nach(platte, e.lage);
    for (const e of weg) Object.assign(e, { von: S0.get(e.key), nach: U.nach(platte, e.lage) });
    return (S.lager = { E, ofen, rest, um, weg, umriss: feld(platte, R.w, R.d) });
  }
  const stehend = L => L.map(e => ({ p: e.teil.netze, P: e.von }));
  // o: { E: the workshop (gg/gg_werkbereich.js S.E), reihe: the stages in their order }
  function stufe(k, o) {
    const { E } = o,
      alt = !!E.W.alt,
      REIHE = o.reihe,
      vor = REIHE[REIHE.indexOf(k) - 1] || '',
      grund = r => [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(p => LAGE.nach(p[0], p[1])), // prettier-ignore
      nicht = FWERKST.umriss(E.W).map(grund),
      ding = typ => E.items.filter(it => it.typ === typ),
      hallen = ding('werkschuppen').map(it => it.id),
      // the walls one looks over while the roofs are off (gg/gg_schau_kern.js HIND: by their corners)
      waende = FWERKST.waende(E.W).map(r => {
        const e = grund(r),
          x = e.map(p => p[0]),
          y = e.map(p => p[1]),
          z = boden((x[0] + x[2]) / 2, (y[0] + y[2]) / 2);
        return Object.assign([min(...x), max(...x), min(...y), max(...y), z, z + 2.45], { ecken: e });
      }),
      mitte = R => zeichnung((min(...R.map(r => r[0])) + max(...R.map(r => r[1]))) / 2, -31);
    if (o.hin && S.hin !== o.hin) Object.assign(S, { hin: o.hin, steht: null, lager: null });
    S.reihe = REIHE;
    let F = [];
    if (k === 'platz') {
      const R = E.best && E.best['h:kram'] ? baureste(E) : null;
      stelle('');
      F = [R, platzFilm(E)].filter(Boolean);
      F[0].steht = '';
      if (R) R.neu = 'Zuerst wird aufgeräumt.';
    } else if (k === 'abbau') {
      stelle(vor);
      const A = woUnterstand(),
        S0 = stehen();
      stelle(k);
      const B = alt ? woUnterstand() : null;
      F = unterstandFilme(A, B, nicht);
      const { latten: Lt } = F;
      if (alt) {
        // (the machines first: they roll over to where the lean-to will stand round them)
        const S1 = stehen(),
          L = stuecke([...S0.keys()].filter(q => S1.has(q) && hypot(S1.get(q).t[0] - S0.get(q).t[0], S1.get(q).t[1] - S0.get(q).t[1]) > 0.3)); // prettier-ignore
        for (const e of L) Object.assign(e, { von: S0.get(e.key), nach: S1.get(e.key) });
        if (L.length) F.unshift(umraeumen('abbau', 'maschinen', 'Maschinen herausrollen', L, B, { vorher: () => lasse('leisten', Lt) })); // prettier-ignore
      }
      F[0].neu = 'Leitern, Schubkarren und Latten zum Unterlegen liegen bereit.';
    } else if (k === 'garage') {
      stelle(k);
      const B = wo();
      stelle(vor);
      const A = wo(),
        leer = leerFilm(A, [feld(B, 5, 5), ...nicht]);
      leer.steht = vor;
      leer.neu = 'Heute zieht die Garage um.';
      const G4 = garageFilme(A, B, [leer.feld, ...nicht]);
      leer.vorher = () => {
        sockelDa(B);
        lasse('leisten', G4.latten);
      };
      F = [leer, ...G4];
    } else if (k === 'boden') {
      stelle('garage');
      const B = wo();
      stelle(k);
      const W = ding('platten'),
        ids = W.map(it => it.id);
      F = [sockelFilm(B, ohne(ids)), ...W.map((it, i) => geplant(k, it, it.was || 'Weg aus Gehwegplatten', { spaeter: ids.slice(i + 1) }))].filter(Boolean); // prettier-ignore
      F.forEach((f, i) => {
        f.neu = i ? '' : 'Randsteine, Splitt und Platten sind geliefert.';
        f.raus.push('schnur');
      });
    } else if (k === 'halle') {
      stelle(k);
      F = ding('werkschuppen').map((it, i) => geplant(k, it, it.was || E.W.name, { raus: ['schnur', 'unterstand', 'inhalt'], spaeter: hallen.slice(i + 1) })).filter(Boolean); // prettier-ignore
      F.forEach((f, i) => (f.neu = i ? '' : 'Pfosten, Balken und Dachplatten sind geliefert. Was vom Unterstand noch gut ist, wird mitverbaut.')); // prettier-ignore
    } else {
      const Q = lager(E, REIHE),
        P = mitte(FWERKST.umriss(E.W)),
        // (what stands at its new place in the garden of this stage and has not come yet)
        zeig = L => an => GB3D.jahrSicht(an ? new Set(L.map(e => e.it.id)) : null),
        neu = 'Ofen, Leuchten, Tische und Regale stehen vorn auf der freien Platte bereit.';
      if (k === 'strom') {
        if (Q.ofen.length) F = [umraeumen(k, 'ofen', 'Ofen und Licht', Q.ofen, P, { offen: hallen, waende, zeig: zeig(Q.ofen), vorher: () => lasse('neu', stehend(Q.rest), [Q.umriss]), texte: Object.assign({ klein: leuchten(E.licht, alt) }, OFEN) })]; // prettier-ignore
      } else {
        const T = [...Q.um, ...Q.weg];
        if (T.length) F.push(umraeumen(k, 'maschinen', 'Maschinen hineinrollen', T, P, { offen: hallen, waende, zeig: zeig(Q.rest), vorher: () => lasse('neu', stehend(Q.rest), [Q.umriss]), nachher: () => Q.weg.length && lasse('alt', Q.weg.map(e => ({ p: e.teil.netze, P: e.nach }))) })); // prettier-ignore
        F.push(umraeumen(k, 'tische', 'Tische und Regale hineintragen', Q.rest, P, { offen: hallen, waende, zeig: zeig(Q.rest), raus: ['neu'] })); // prettier-ignore
      }
      if (F.length) {
        F[0].neu = k === 'einrichten' && REST.has('neu') ? '' : neu;
        F[0].raus.push('schnur', 'unterstand', 'inhalt');
      }
    }
    for (const f of F) if (f.steht === undefined) f.steht = k;
    return F;
  }
  const OFEN = {
    schwer: { titel: 'Ofen hineinrollen', was: 'Ein Blech auf den Boden, darauf den Ofen. Das Rohr geht doppelwandig durch die Wand, der Schornsteinfeger nimmt es ab, bevor das erste Feuer brennt.', achten: 'Vierzig Zentimeter Abstand zu allem, was brennt, vor der Tür fünfzig.', fehler: 'Den Ofen vor der Abnahme anheizen.', sicher: 'Einer schiebt, einer hält oben dagegen.', werkzeug: ['Rollbrett', 'Wasserwaage', 'Bohrkrone'], material: ['Bodenblech', 'Ofenrohr', 'Wanddurchführung'] }, // prettier-ignore
    tragen: { titel: 'Holzkiste daneben', was: 'Die Kiste für das Brennholz und die Reste aus der Werkstatt kommt in Griffweite.', achten: 'Neben den Ofen, nicht davor.', fehler: 'Geräucherte und geölte Reste verheizen.', werkzeug: [], material: [] }, // prettier-ignore
  };
  // V53: the lamps (fert/fert_licht.js) – the last thing in this stage, so that there is light for the next one
  const leuchten = (L = [], alt) => {
    const n = L.filter(q => q.art === 'leiste').length,
      ZAHL = ['', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
    return {
      titel: 'Leuchten einhängen',
      was: `${
        alt
          ? `In der Garage kommt ${n === 1 ? 'eine LED-Leiste über den Tisch' : 'über jeden Tisch eine LED-Leiste'}, unter dem Anbau hängt schon der Strahler.`
          : `Über jeden Platz kommt eine LED-Leiste, zusammen ${ZAHL[n] || n}, und neben das Tor eine Lampe für draußen.`
      } Zwei Haken in Sparren oder Schalung, an Draht einhängen, Stecker in den Verteiler.`,
      achten:
        'Längs über den Tisch, nicht hinter den Rücken: Sonst liegt der eigene Schatten auf dem Brett.' +
        (alt ? '' : ' Über der Schleifbank hängt sie 25 cm tiefer, dort braucht man das meiste Licht.'),
      fehler: 'Eine einzige helle Lampe in der Mitte. Dann steht man an jedem Platz vor dem Licht.',
      sicher:
        'Über Säge und Fräse flimmerfreie Leuchten nehmen. In flimmerndem Licht kann ein laufendes Blatt aussehen, als stünde es.',
      werkzeug: ['Stehleiter', 'Akkuschrauber'],
      material: [
        n === 1 ? 'LED-Leiste, 36 W' : `${n} LED-Leisten, 36 W`,
        `${2 * n} Schraubhaken, Draht`,
        'Verlängerung',
      ],
    };
  };
  // machines, benches, shelves: a step for each handful, the heavy ones roll
  function umraeumen(stufe, id, name, L, P, o) {
    const G = [[], [], []];
    for (const { teil: t } of L) G[t.roll ? 0 : t.kg > 20 ? 1 : 2].push(t.id);
    const netze = L.flatMap(e => e.netze || []);
    return dinge(stufe, id, name, L, {
      rahmen: P,
      haus: 'werkstatt',
      offen: o.offen,
      waende: o.waende,
      zeig: an => {
        verstecke(netze, an);
        if (o.zeig) o.zeig(an);
      },
      raus: o.raus,
      vorher: o.vorher,
      nachher: o.nachher,
      schritte(K) {
        const x = k => (o.texte && o.texte[k]) || {},
          titel = (k, t) => x(k).titel || t;
        const hol = (ids, w) => ids.slice(0, 2).forEach((q, i) => K.hol(q, w + i * 2, null, { los: null }));
        K.schritt('schwer', o.phase || 'Einrichten', titel('schwer', 'Schweres auf den Rollwagen'), Object.assign({ was: 'Was mehr als vierzig Kilo wiegt, kommt auf ein flaches Rollbrett und wird geschoben, nicht getragen.', achten: 'Einer schiebt, einer geht voraus und räumt den Weg frei.', fehler: 'Eine Maschine am Tisch anheben. Angefasst wird nur am Gestell.', sicher: 'Stecker ab, bewegliche Teile festbinden.', werkzeug: ['Rollbrett', 'Hebeisen'], material: ['Spanngurt'], leute: 2, minuten: 60, setzt: G[0] }, x('schwer')), () => hol(G[0], 0)); // prettier-ignore
        K.schritt('tragen', o.phase || 'Einrichten', titel('tragen', 'Tische und Regale tragen'), Object.assign({ was: 'Zu zweit an ihren Platz tragen und mit der Wasserwaage ausrichten.', achten: 'Zwischen zwei Plätzen bleiben neunzig Zentimeter frei: So breit ist der Rollwagen mit Block.', fehler: 'Regale nicht festschrauben. Ein volles Regal kippt nach vorn.', sicher: '', werkzeug: ['Wasserwaage', 'Akkuschrauber'], material: ['Winkel und Schrauben'], leute: 2, minuten: 60, setzt: G[1] }, x('tragen')), () => hol(G[1], 0)); // prettier-ignore
        K.schritt('klein', o.phase || 'Einrichten', titel('klein', 'Werkzeugwand, Leiter, Uhr'), Object.assign({ was: 'Zum Schluss, was an die Wände kommt: jedes Werkzeug dort, wo es gebraucht wird.', achten: 'Was man täglich braucht, hängt zwischen Hüfte und Augen.', fehler: 'Alles an eine Wand hängen und dann ständig laufen.', sicher: '', werkzeug: ['Akkuschrauber'], material: ['Haken, Schrauben'], leute: 2, minuten: 45, setzt: G[2] }, x('klein')), () => hol(G[2], 0)); // prettier-ignore
      },
    });
  }
  // ---------------------------------------------------------------- one after the other ----------------------------------------------------------------
  // each film: { id, name, W, L, P: its frame, stufe, steht: the garden it needs (after which stage), neu: what is said when a new day begins with it (undefined: it goes straight on), raus, vorher, nachher }
  const S = { an: false, filme: [], k: 0, weiter: false, fertig: null, jetzt: null, nachschub: null, leer: false, hin: null, steht: null, lager: null, tage: null, uhr: 0, reihe: FWBAU.REIHE, ganz: false, sprung: false }; // prettier-ignore
  // is there another stage after the films that are here? (they are made when their turn comes: see the tick)
  const mehr = () => !!S.nachschub && !S.leer;
  const L = id => {
    const f = S.filme.find(q => q.id === id);
    return f ? f.L : null;
  };
  // ---- a new day: a line over the picture that dissolves ----
  let tafel = null;
  function sage(titel, satz) {
    if (!tafel) {
      tafel = document.createElement('div');
      tafel.className = 'wb-tag';
      tafel.setAttribute('role', 'status');
    }
    const host = document.getElementById('npcpanel');
    ((host && host.parentNode) || document.body).appendChild(tafel);
    tafel.innerHTML = `<b></b>${satz ? '<span></span>' : ''}`;
    tafel.firstChild.textContent = titel;
    if (satz) tafel.lastChild.textContent = satz;
    tafel.classList.remove('da');
    void tafel.offsetWidth;
    tafel.classList.add('da');
    S.uhr = satz ? 5 : 3.4;
  }
  const still = () => {
    S.uhr = 0;
    if (tafel) tafel.remove();
  };
  function starte(k, weiter) {
    const f = S.filme[k],
      dazwischen = () => {
        const v = S.filme[S.k];
        if (weiter && v && v.nachher) v.nachher(v);
        stelle(f.steht);
        for (const n of f.raus) raeume(n);
        if (f.vorher) f.vorher();
        S.k = k;
        if (S.jetzt) S.jetzt(f, k);
      };
    if (weiter) return GGSCHAU.weiter(f.id, { art: 'zuschauen' }, dazwischen);
    dazwischen();
    return GGSCHAU.starte(f.id, { art: 'zuschauen' });
  }
  // the next one begins: on a new day it is there when the picture dissolves, else it goes straight on
  function weiterMit(k, erst) {
    const f = S.filme[k],
      neu = erst || f.neu !== undefined,
      tempo = GGSCHAU.B ? GGSCHAU.B.tempoK : 1;
    if (!neu) uebergabe(f);
    if (!starte(k, !erst)) return false;
    if (tempo !== 1) GGSCHAU.B.tempo(tempo);
    if (neu) {
      GGSCHAU.B.springe();
      BLENDE.bald({ ms: 900, min: 1.2, max: 4 });
      const T = S.tage && S.tage[f.stufe];
      sage([T && (T[0] === T[1] ? `Tag ${T[0]}` : `Tag ${T[0]} ${T[1] === T[0] + 1 ? 'und' : 'bis'} ${T[1]}`), f.name].filter(Boolean).join(' · '), f.neu || ''); // prettier-ignore
    } else BLENDE.bald({ ms: 260, min: 0, max: 1.5 });
    return true;
  }
  // o: { E: the workshop, hin(stage): shows the garden as it is after this stage ('' before the first), ab: with which film, jetzt(film, k): called for each, nachschub(): the films of the
  // next stage | null, fertig(ganz): at the end }; erste(): the first films
  function spiele(erste, o = {}) {
    ende();
    Object.assign(S, { an: true, filme: [], k: o.ab || 0, weiter: false, fertig: o.fertig || null, jetzt: o.jetzt || null, nachschub: o.nachschub || null, ganz: !!o.nachschub, sprung: false, leer: false, hin: o.hin, steht: null, lager: null, tage: o.E ? FWBAU.kalender(o.E.W, o.E.st) : null }); // prettier-ignore
    BLENDE.halte();
    S.filme = erste();
    while (!S.filme.length && mehr()) {
      const N = S.nachschub();
      if (N) S.filme.push(...N);
      else S.leer = true;
    }
    if (S.filme.length && weiterMit(S.k, true)) return true;
    BLENDE.weg();
    S.an = false;
    aus();
    return false;
  }
  function aus() {
    raeume();
    if (FORT.size) verstecke([...FORT], false);
    WSTUECK.leihe(false);
    still();
    Object.assign(S, { filme: [], lager: null, steht: null, hin: null });
  }
  function ende() {
    if (!S.an) return false;
    S.an = false;
    if (GGSCHAU.an) GGSCHAU.ende();
    aus();
    return true;
  }
  // where the people of the film that ends are now, for the next one
  function uebergabe(f) {
    const B = GGSCHAU.B;
    if (!B || !B.D || !f.W) return;
    const { x, y, az } = B.ort,
      c = Math.sin((az * PI) / 180),
      s = Math.cos((az * PI) / 180),
      R = U.zurueck(U.ort(f.L.it.x, f.L.it.y, 90 - f.L.it.az));
    f.W.ankunft = B.P.da.map(w => {
      const q = B.D.ende.leute[w],
        v = U.um(R, [x + q.x * c - q.y * s, y + q.x * s + q.y * c, 0]);
      return [v[0], v[1], q.az + az - f.L.it.az];
    });
  }
  KERN.tick(dt => {
    if (S.uhr > 0 && (S.uhr -= dt) <= 0) still();
    if (!S.an) return;
    const jetzt = GGSCHAU.B && S.filme[S.k] && S.filme[S.k].L;
    if (jetzt && jetzt.offen !== undefined && jetzt.offen === !!GGSCHAU.B.fertig) jetzt.auf(!jetzt.offen);
    // (stepped over its last step by hand: on to the next film as well)
    if (!S.weiter && GGSCHAU.B && GGSCHAU.B.fertig && (S.k < S.filme.length - 1 || mehr())) S.weiter = true;
    if (S.weiter) {
      S.weiter = false;
      BLENDE.halte();
      if (S.sprung) {
        // to the next stage: the films of this one that are left are passed over
        const hier = S.filme[S.k].stufe;
        while (S.filme[S.k + 1] && S.filme[S.k + 1].stufe === hier) S.filme.splice(S.k + 1, 1);
        S.sprung = false;
      }
      // (a stage may have nothing to show here: on to the one after it)
      while (!S.filme[S.k + 1] && mehr()) {
        const N = S.nachschub();
        if (N) S.filme.push(...N);
        else S.leer = true;
      }
      if (S.filme[S.k + 1]) weiterMit(S.k + 1, false);
      else {
        BLENDE.weg();
        if (GGSCHAU.B) GGSCHAU.B.zu(GGSCHAU.B.N, { weiter: true });
      }
    } else if (!GGSCHAU.an) {
      const o = S.fertig,
        ganz = S.k === S.filme.length - 1;
      S.an = false;
      aus();
      if (o) o(ganz);
    }
  }, 'gg/gg_werkbau');
  return { S, L, stufe, vorbereiten, garage, inhalt, garageFilme, sockelFilm, unterstand, unterstandFilme, wo, woUnterstand, spiele, ende, platz, verstecke, lasse, raeume, reste, REST, get an() { return S.an; } }; // prettier-ignore
})();
window.GGWBAU = GGWBAU;
