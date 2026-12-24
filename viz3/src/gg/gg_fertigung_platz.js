// ===================== natur-fertigung 15: „Einrichten“ – a stage set into the garden in one step (GGFPLATZ) =====================
// One click puts a roof (the workshop's own type `werkschuppen` where the catalogue has it, else a paved yard) on a free place near the workshop and under it
// what the stage needs on top of today's workshop, in the order of the wood (fert/fert_platz.js); one „Rückgängig“ takes it all back. The view goes there, a
// thin line on the ground shows the way of the wood, numbered from the saw to the parcel. Another stage takes the place of the one before.
//   GGFPLATZ.richte(stufe)     → { n, keys } or null (no room)        .fraese()   the router alone, if there is none yet → its id
//   GGFPLATZ.steht()           what was set last and still stands: { stufe, keys, n } or null          .weg()   take it away        .linie(on)
import * as THREE from 'three';
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GPLAN } from '../gplan/gplan.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
export const GGFPLATZ = (() => {
  const { min, max, abs, hypot, PI } = Math,
    rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  // ---------------------------------------------------------------- the place ----------------------------------------------------------------
  function umrisse(ohne = []) {
    const L = [];
    for (const it of GBAU.state.items || []) {
      if (ohne.includes('g:' + it.id)) continue;
      const T = GBKAT.typ(it.typ),
        o = T ? GBKAT.opts(it.typ, it.o) : null;
      if (!o || !(o.w > 0) || !(o.d > 0) || it.typ === 'rasen' || it.typ === 'wiese') continue;
      L.push(WPREIN.viereck(it, [-o.w / 2, o.w / 2, -o.d / 2, o.d / 2]));
    }
    // the machines of today, wherever the draft has moved them
    for (const e of WPLATZ.liste())
      if (e.heute && !e.weg) L.push(WPREIN.viereck(e, [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2]));
    return L;
  }
  // today's small things – a young tree, a planting hole, a bench – as outlines: better not under a roof
  const kleines = () =>
    window.GBBEST && GBBEST.dinge
      ? GBBEST.dinge()
          .filter(d => !d.weg && !d.fehlt && d.r)
          .map(d => WPREIN.viereck({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]))
      : [];
  // the garden with its hedge (garden/trees.js), as the search for a place and for a view wants it
  const ort0 = () =>
    Object.assign({}, GPLAN.site ? GPLAN.site() : {}, {
      busch: (window.BAUMLISTE || []).filter(t => /^bush/.test(t.kind)).map(t => [t.x, t.y, t.r, t.h]),
    });
  function nahe() {
    // (near the workshop as it is, not near the hall that was set here before and goes away now)
    const G = WPLATZ.gebaeude(),
      mein = (da() || { keys: [] }).keys;
    if (G && !mein.includes(G.key)) return [G.x, G.y];
    const e = WPLATZ.liste().find(q => !q.weg && !mein.includes(q.key));
    if (e) return [e.x, e.y];
    const B = BUILD && BUILD.werkstatt;
    return B && B.tf ? B.tf(-2.2, -38) : [0, -10];
  }
  function suche(id, ohne) {
    const A = FPLATZ.aufstellung(id),
      S = ort0(),
      frage = {
        w: A.w,
        d: A.d,
        nahe: nahe(),
        items: umrisse(ohne),
        klein: kleines(),
        // along the garden's own directions, as its buildings stand; the open side to the south first
        az: [270, 180, 0, 90].map(a => WPREIN.n360(a + (S.achse || 0))),
      };
    // (a yard before the hall: wood comes and goes there, and one sees into it)
    frage.vor = id === 'fraese' ? 2.6 : id === 'block' ? 3 : 7;
    // first with three metres to the neighbour, as a roof has to keep; then where there is room at all
    return (
      FPLATZ.finde(S, frage) ||
      FPLATZ.finde(S, Object.assign({}, frage, { vor: min(4, frage.vor) })) ||
      FPLATZ.finde(S, Object.assign({}, frage, { rand: 0.8, vor: 2, weit: 40 }))
    );
  }
  // … and where the garden is full: the meadow next to it. The yard, and the router one only wants to watch, stand there to be looked at and go again, so
  // nothing in the garden has to make room for them. This one always finds a place (Falko, 24.12.2026: „Da steht immer es wäre nicht genug Platz“).
  const WIESE = new Set([1, 2, 3, 4, 5, 6, 7, 10, 12, 15, 16, 18]), // lawns and meadows (bewuchs/bw_arten.js; as gg/gg_schau_mahd.js has them)
    VOR = 4.6; // so far before it stands who looks at all of it
  const WO = {};
  function draussen(id) {
    const A = FPLATZ.aufstellung(id),
      S = ort0(),
      wie = JSON.stringify([S.boundary, (S.buildings || []).map(b => b.foot && b.foot[0]), (S.trees || []).length]);
    if (WO[id] && WO[id].wie === wie) return Object.assign({}, WO[id].ort);
    const ort = sucheDraussen(A, S);
    WO[id] = { wie, ort };
    return Object.assign({}, ort);
  }
  function sucheDraussen(A, S) {
    const G = S.boundary && S.boundary.length > 2 ? S.boundary : null,
      [ax, ay] = nahe(),
      mitte = i => (G ? G.reduce((s, p) => s + p[i], 0) / G.length : i ? ay : ax),
      mx = mitte(0),
      my = mitte(1),
      M = window.BWKARTE,
      wiese = (x, y) => !M || !M.codeAt || WIESE.has(M.codeAt(x, y) & 31),
      um = hypot(A.w, A.d + 2 * VOR) / 2, // round all of it, the one who looks included
      haus = [...(S.buildings || []).map(b => b.foot), ...(S.neigh || [])]
        .filter(p => p && p.length > 2)
        .map(p => {
          const x = p.reduce((s, q) => s + q[0], 0) / p.length,
            y = p.reduce((s, q) => s + q[1], 0) / p.length;
          return { p, x, y, r: max(...p.map(q => hypot(q[0] - x, q[1] - y))) };
        }),
      baum = [
        ...(window.GBFERN && GBFERN.imBild ? GBFERN.imBild(mx - 95, my - 95, mx + 95, my + 95) : []),
        ...(window.BAUMLISTE || []),
      ],
      ORTE = [];
    // from near to far, seen from the workshop
    for (let r = 8; r <= 80; r += 2.5)
      for (let a = 0; a < 2 * PI; a += 3 / r) {
        const x = mx + r * Math.cos(a),
          y = my + r * Math.sin(a);
        if (G && FPLATZ.drin([x, y], G)) continue;
        // its back to the garden, so that one sees the garden behind it
        ORTE.push({ x, y, weg: hypot(x - ax, y - ay), az: (Math.atan2(Math.sin(a), -Math.cos(a)) * 180) / PI });
      }
    ORTE.sort((a, b) => a.weg - b.weg);
    let best = null;
    const probe = ({ x, y, weg }, az, dreh, streng, H, B) => {
      let wert = weg + dreh;
      if (best && wert >= best.wert) return;
      const P = { x, y, az },
        K = WPREIN.viereck(P, [-A.w / 2, A.w / 2, -A.d / 2, A.d / 2]),
        V = WPREIN.viereck(P, [-A.w / 2, A.w / 2, A.d / 2, A.d / 2 + VOR]);
      if (streng && ![...K, ...V].every(p => wiese(p[0], p[1]))) return;
      if (S.brook && [...K, ...V].some(p => S.brook(p[0], p[1]) < 4)) return;
      if (G && (FPLATZ.abstand(K, G) < 1 || (streng && FPLATZ.abstand(V, G) < 0.3))) return;
      if (H.some(h => FPLATZ.abstand(K, h.p) < 1.5 || FPLATZ.abstand(V, h.p) < 0.3)) return;
      // (level it has to be, or one side of it stands in the air)
      const Z = [...K, [x, y]].map(p => KERN.ground(p[0], p[1])),
        dz = max(...Z) - min(...Z);
      if (!Number.isFinite(dz) || (streng && dz > 0.7)) return;
      wert += dz * 12;
      for (const t of B) {
        const p = [t.x, t.y];
        if (FPLATZ.drin(p, K) || FPLATZ.drin(p, V)) return;
        const d = FPLATZ.abstand([p, p, p], K);
        if (d < 0.8) return;
        if (d < t.r) wert += (t.r - d) * 3;
      }
      // (between the corners, too: no path, no field)
      if (streng)
        for (let u = -0.4; u <= 0.41; u += 0.2)
          for (let v = -A.d / 2; v <= A.d / 2 + VOR; v += 1.2) if (!wiese(...WPREIN.welt(P, u * A.w, v))) return;
      if (!best || wert < best.wert) best = { x, y, az, wert };
    };
    for (const streng of [true, false]) {
      for (const o of ORTE) {
        if (best) break; // (the nearest that will do)
        if (streng && !wiese(o.x, o.y)) continue;
        const H = haus.filter(h => hypot(h.x - o.x, h.y - o.y) < h.r + um + 2),
          B = baum.filter(t => hypot(t.x - o.x, t.y - o.y) < um + t.r + 1);
        for (const q of [0, 30, -30, 90, -90]) probe(o, WPREIN.n360(o.az + q), abs(q) / 30, streng, H, B);
      }
      if (best) break;
    }
    // (that has never happened: there the garden would stand alone in the world)
    const o = best || { x: mx, y: my - 45, az: 270 };
    return { x: WPREIN.r2(o.x), y: WPREIN.r2(o.y), az: WPREIN.r2(o.az), draussen: true };
  }
  const halle = A =>
    GBKAT.typ('werkschuppen')
      ? {
          typ: 'werkschuppen',
          o: Object.assign({ h: 2.6, zu: 'drei', licht: 'halb', boden: 'beton' }, A && A.stark && { stark: A.stark }),
        }
      : A
        ? { typ: 'platten', o: {} }
        : null;
  // ---------------------------------------------------------------- set, take away ----------------------------------------------------------------
  const da = () => {
    const s = K.Z.steht;
    if (!s || !Array.isArray(s.keys)) return null;
    const keys = s.keys.filter(k => {
      const it = GBAU.state.items.find(q => 'g:' + q.id === k[0]);
      return it && it.typ === k[1];
    });
    return keys.length > 2
      ? {
          stufe: s.stufe,
          keys: keys.map(k => k[0]),
          n: keys.filter(k => /^(ws|fert)-/.test(k[1])).length,
          dach: keys.some(k => k[1] === 'werkschuppen'),
        }
      : null;
  };
  const merke = (stufe, keys) => {
    K.Z.steht = stufe
      ? { stufe, keys: keys.map(k => [k, (GBAU.state.items.find(q => 'g:' + q.id === k) || {}).typ]) }
      : null;
    K.merke();
  };
  function richte(id) {
    const A = FPLATZ.aufstellung(id);
    if (!A) return null;
    const alt = da(),
      ohne = alt ? alt.keys : [],
      ort = suche(id, ohne);
    if (!ort) return null;
    const neu = FPLATZ.setze(id, ort, { halle: halle(A) }),
      name = 'Fertigung einrichten',
      keys = WPLATZ.setzeAlle([...ohne.map(key => ({ key, weg: true })), ...neu], name).slice(ohne.length);
    GB3D.sync(GBAU.state.items);
    merke(id, keys);
    blick(ort, A);
    linie(true);
    dach(true);
    return { n: A.L.length, keys, ort };
  }
  function weg() {
    const alt = da();
    linie(false);
    if (alt)
      WPLATZ.setzeAlle(
        alt.keys.map(key => ({ key, weg: true })),
        'Fertigung weggeräumt'
      );
    merke(null);
  }
  // the router that found no room in the garden is only lent: with the last look at it it goes again
  let LEIH = null;
  KERN.on('fertigung:fraese', e => {
    if (e.an || !LEIH) return;
    const keys = LEIH.filter(k => (GBAU.state.items || []).some(q => 'g:' + q.id === k));
    LEIH = null;
    if (keys.length)
      WPLATZ.setzeAlle(
        keys.map(key => ({ key, weg: true })),
        'Portalfräse weggeräumt'
      );
  });
  function fraese() {
    const it = (GBAU.state.items || []).find(q => q.typ === 'fert-fraese');
    if (it) return it.id;
    const A = FPLATZ.aufstellung('fraese'),
      ort = suche('fraese', []) || draussen('fraese'),
      L = FPLATZ.setze('fraese', ort, { halle: halle(A) }),
      keys = WPLATZ.setzeAlle(L, 'Portalfräse');
    LEIH = ort.draussen ? keys : null;
    GB3D.sync(GBAU.state.items);
    const id = +String(keys[keys.length - 1]).slice(2);
    return GBAU.state.items.some(q => q.id === id) ? id : 0;
  }
  // ---------------------------------------------------------------- the view goes there ----------------------------------------------------------------
  const F = { an: false, t: 0, von: null, nach: null, zu: 0 }; // zu: the share of what one cannot see from there
  function blick(ort, A) {
    const GG = rahmen();
    if (!GG) return;
    const // the sheet covers the left: what one shall see goes into the middle of the rest
      blatt = document.getElementById('ggfertigung'),
      W = stage.clientWidth || 1,
      L = blatt && !blatt.hidden && blatt.offsetWidth ? blatt.offsetLeft + blatt.offsetWidth : 0,
      // seen from the open side, half from above, where no crown stands before it
      b = FPLATZ.blick(ort0(), ort, {
        w: A.w,
        d: A.d,
        r: max(9.5, A.w * 1.22),
        seite: (L / W) * Math.tan((cam.fov * PI) / 360) * cam.aspect,
      }),
      nach = {
        tgt: [b.tgt[0], b.tgt[1], (KERN.ground ? KERN.ground(ort.x, ort.y) : 0) + 0.6],
        r: b.r,
        el: b.el,
        az: b.az,
      },
      los = () => {
        if (P.mode !== 'orbit') return;
        let d = nach.az - P.az;
        d -= Math.round(d / 360) * 360;
        F.von = { tgt: P.tgt.slice(), r: P.r, el: P.el, az: P.az };
        F.nach = Object.assign({}, nach, { az: P.az + d });
        F.t = 0;
        F.an = true;
        markDirty(true);
      };
    F.zu = b.zu;
    if (P.mode === 'orbit') return los();
    GG.ansicht('vogel', { x: ort.x, y: ort.y, r: nach.r });
    setTimeout(los, 900);
  }
  function flug(dt) {
    if (!F.an) return;
    if (P.mode !== 'orbit') return void (F.an = false);
    F.t = min(1, F.t + dt / 1.5);
    const k = F.t * F.t * (3 - 2 * F.t),
      m = (a, b) => a + (b - a) * k,
      { von: a, nach: b } = F;
    P.tgt = a.tgt.map((v, i) => m(v, b.tgt[i]));
    P.r = m(a.r, b.r);
    P.el = m(a.el, b.el);
    P.az = m(a.az, b.az);
    if (F.t >= 1) {
      F.an = false;
      P.az = ((P.az % 360) + 360) % 360;
    }
    markDirty(true);
  }
  // ---------------------------------------------------------------- the way of the wood ----------------------------------------------------------------
  let W = null, // the ribbon on the ground
    MW = null;
  function punkte() {
    const s = da();
    if (!s) return null;
    const L = s.keys
      .map(k => GBAU.state.items.find(q => 'g:' + q.id === k))
      .filter(Boolean)
      .map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az }));
    // it runs before the machines, where one carries it
    return FPLATZ.weg(L).map(q => {
      const T = GBKAT.typ(q.typ),
        m = T.masch.masse({}),
        p = WPREIN.welt(q, 0, m.d / 2 + 0.28);
      return [p[0], p[1]];
    });
  }
  function linie(an) {
    if (W) {
      W.removeFromParent();
      W.geometry.dispose();
      W = null;
      markDirty(true);
    }
    if (!an) return;
    const Q = punkte();
    if (!Q || Q.length < 3) return;
    const kurve = new THREE.CatmullRomCurve3(
        Q.map(p => V(p[0], p[1], 0)),
        false,
        'centripetal'
      ),
      n = Math.ceil(kurve.getLength() / 0.15),
      pos = [],
      nor = [],
      idx = [],
      hoch = () => {
        // on top of the floor, as it lies under the first machine
        const s = da(),
          boden = s && GB3D.LIVE.get(+s.keys[0].slice(2)),
          q = Q[Math.floor(Q.length / 2)],
          p = V(q[0], q[1], KERN.ground ? KERN.ground(q[0], q[1]) + 1.2 : 2),
          ray = new THREE.Raycaster(p, new THREE.Vector3(0, -1, 0), 0, 3),
          h = boden ? ray.intersectObject(boden.group, true).filter(e => e.point.y < p.y - 0.7)[0] : null;
        return (h ? h.point.y : p.y - 1.15) + 0.014;
      },
      a = new THREE.Vector3(),
      t = new THREE.Vector3();
    const y0 = hoch();
    // dashes that point the way: each a small arrow
    for (let i = 0; i + 1 < n; i += 2) {
      kurve.getPointAt(i / n, a);
      kurve.getTangentAt(i / n, t);
      t.y = 0;
      t.normalize();
      const sx = -t.z,
        sz = t.x,
        l = 0.17,
        b = 0.042,
        o = pos.length / 3;
      for (const [u, v] of [
        [0, -b],
        [0.055, 0],
        [0, b],
        [l - 0.055, -b],
        [l, 0],
        [l - 0.055, b],
      ]) {
        pos.push(a.x + t.x * u + sx * v, y0, a.z + t.z * u + sz * v);
        nor.push(0, 1, 0);
      }
      idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 5, o + 1, o + 5, o + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    // (the kind of the marks on the workshop's floor, gg/gg_werkstatt.js: one program for both)
    MW =
      MW ||
      new THREE.MeshBasicMaterial({
        color: 0xe8892b,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8,
      });
    W = new THREE.Mesh(g, MW);
    W.name = 'fert:weg';
    W.userData.noMerge = true;
    W.castShadow = W.receiveShadow = false;
    scene.add(W);
    markDirty(true);
  }
  // ---- the roof's skin is off while the sheet is open and one looks from above, as while one furnishes the hall: gg/gg_werkstatt.js does both ----
  let offen = false;
  function dach(an = offen) {
    offen = !!an;
    const s = offen && P.mode !== 'walk' ? da() : null;
    // (v25-werkstatt: a layer alone left the roof in the bundle of gbau/gb_buendel.js, which went on drawing it)
    if (window.GGWERK) window.GGWERK.oeffneDach('fertigung', s ? [+s.keys[0].slice(2)] : []);
  }
  for (const e of ['gg:auswahl', 'gbau:ansicht', 'gg:flug', 'werk:platz', 'gbau:geaendert'])
    KERN.on(e, () => offen && setTimeout(dach, 30));
  KERN.tick(dt => flug(dt), 'gg/gg_fertigung_platz');
  // something was moved or taken back: the line follows or goes
  KERN.on('gbau:geaendert', () => W && linie(!!da()));
  KERN.on('gbau:modus', () => W && linie(false));
  return { dach, richte, steht: da, weg, fraese, geliehen: () => !!LEIH, linie, suche, draussen, blick, F, get band() { return W; } }; // prettier-ignore
})();
window.GGFPLATZ = GGFPLATZ;
