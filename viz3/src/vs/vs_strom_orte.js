// ===================== natur-strom 7: where modules go in this garden (VSORTE) =====================
// Falko, 22.12.2026: „optimale Stellen für Solarmodule finden, die passen zu den jeweiligen Powerstations“. Reads the garden as it stands: the roofs and
// walls of the buildings (their own triangles, gbau/gb_passung.js), planned houses, open ground; what throws shade (gplan/gp_sonnenkarte.js) with the leaves
// of every month. The sum is vs/vs_strom_sonne.js (pure). Nothing runs before modules stand in the draft or somebody asks.
//   VSORTE.suche({ zahl, produkt, nach, ohne })   the best places (ohne: a thing that may move): [{ art, name, x, y, az, o, kwh, dez, winter, frei, satz }] – nach 'winter' | 'jahr'
//   VSORTE.ertrag(it)                       the harvest of modules where they stand: { jahr, dez, monat: [12], frei, reihe, weit } in kWh, or null – reihe: the share
//                                           a row in front takes in December, weit: metres it would have to stand off
//   VSORTE.frei(it)                         no way, no door, no fire place, no other row's sun where these modules stand on the lawn
//   VSORTE.anlegen(items)                   modules drawn over a roof lie down on it, drawn to a wall they hang on it, else they stand on the ground
//   VSORTE.S                                { ms, n }: what the last search cost
import { BUILD } from '../core/geo.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import * as THREE from 'three';
import { GBPASSUNG } from '../gbau/gb_passung.js';
import { VSTROM } from './vs_strom.js';
import { VSSBAU } from './vs_strom_bau.js';
import { VSPSTROM } from './vs_produkte_strom.js';
import { VSSONNE as SO } from './vs_strom_sonne.js';
import { VSPLATZ } from './vs_strom_platz.js';
export const VSORTE = (() => {
  const S = { ms: 0, n: 0, faelle: 0 };
  const B0 = new Map();
  const bau = it => {
    // v26-haerte: what stands in the plan is built already. (With more than 300 things this store was emptied in the middle of every round: each change of the
    // plan built all of them anew, twice – seconds of a page that stands still)
    if (it.id && dinge().includes(it)) return window.GBAU.built(it);
    const k = it.typ + JSON.stringify(it.o || {});
    if (!B0.has(k)) {
      if (B0.size > 300) B0.clear();
      B0.set(k, GBBAU.build(it.typ, it.o || {}));
    }
    return B0.get(k);
  };
  const dinge = () => (window.GBAU && window.GBAU.state && window.GBAU.state.items) || [],
    sued = () => (180 + GPSUN.nord + 360) % 360;
  // ---------------------------------------------------------------- what throws shade ----------------------------------------------------------------
  let sig = '',
    licht = null;
  const ERT = new Map();
  function unterschrift() {
    const s = GPLAN.site();
    let h = (window.PHASE | 0) + 7;
    const rein = v => (h = (h * 31 + Math.round(v * 10)) % 1e9);
    for (const b of s.buildings) for (const p of b.foot) (rein(p[0]), rein(p[1]));
    for (const t of s.trees) (rein(t[0]), rein(t[1]), rein(t[3]));
    for (const it of dinge())
      if (!/^(vs-|leitung)/.test(it.typ)) (rein(it.x), rein(it.y), rein(it.az), rein(it.typ.length));
    for (const e of (GPLAN.state && GPLAN.state.items) || []) (rein(e.x), rein(e.y));
    return h + ':' + GPSUN.nord;
  }
  function schatten() {
    const s = unterschrift();
    if (licht && s === sig) return licht;
    sig = s;
    ERT.clear();
    const site = GPLAN.site(),
      items = dinge().filter(it => !/^(vs-|leitung)/.test(it.typ)),
      pfl =
        GPLAN.ready && GPLAN.entries
          ? GPLAN.entries().map(e => ({ x: e.x, y: e.y, p: e.p, age: e.age, seed: e.seed }))
          : [],
      HS = {};
    for (let m = 1; m <= 12; m++)
      HS[m] = GPSONNE.hindernisse({ site, phase: window.PHASE | 0, items, bau, pflanzen: pfl, monat: m });
    return (licht = SO.schatten(HS));
  }
  // rows on the lawn shade each other when the sun is low: every stand a slanted plate. Kept apart from the houses and trees, so that moving one costs little
  const TIEF = 16; // (degrees the sun stands high at noon on the shortest day here)
  const platte = (it, o) => {
    const f = VSSBAU.feld(VSPSTROM.MODUL[o.produkt], VSSBAU.lage(+o.anz)),
      n = (o.neig * Math.PI) / 180,
      t = (f.h * Math.cos(n)) / 2,
      zo = VSSBAU.UNTEN + f.h * Math.sin(n),
      [a, b, c, d] = GBREGELN.corners(it, [-f.b / 2, f.b / 2, -t, t]);
    // (its front is its own +y: there the lower edge)
    return { b: f.b, t, hoch: f.h * Math.sin(n), pts: [[...a, zo], [...b, zo], [...c, VSSBAU.UNTEN], [...d, VSSBAU.UNTEN]] }; // prettier-ignore
  };
  const reihen = ohne =>
    dinge()
      .filter(it => it.typ === 'vs-modul' && it.id !== ohne)
      .map(it => ({ it, o: GBKAT.opts(it.typ, it.o || {}) }))
      .filter(q => q.o.ort === 'boden');
  const wirft = L =>
    L.length
      ? SO.schatten(
          L.map(({ it, o }) => ({ art: 'koerper', dicht: 1, name: 'modul:' + it.id, pts: platte(it, o).pts }))
        )
      : null;
  let rSig = '',
    rLicht = null;
  // the light at a point: houses, trees, planned things – and the rows
  const mit = (A, R) =>
    R
      ? (m, x, y, z, az, el, ohne) => {
          const l = A(m, x, y, z, az, el, ohne);
          return l > 0 && el > 0.6 ? l * R(m, x, y, z, az, el, ohne) : l;
        }
      : A;
  function alles() {
    const A = schatten(),
      L = reihen(),
      k = L.map(({ it, o }) => [it.id, it.x, it.y, it.az, o.anz, o.produkt, o.neig].join()).join('|');
    if (k !== rSig) {
      rSig = k;
      rLicht = wirft(L);
      ERT.clear();
    }
    return mit(A, rLicht);
  }
  // ---------------------------------------------------------------- roofs and walls ----------------------------------------------------------------
  // the triangles of a building as it stands now, in the world (gbau/gb_passung.js measures the houses as they will be in the finished garden – the
  // workshop of today has another roof)
  const steht = (o, root) => {
    const PH = window.PHASE | 0;
    for (let q = o; q && q !== root; q = q.parent) {
      const { ph, phEnd } = q.userData;
      if (ph !== undefined ? !(ph <= PH && (phEnd === undefined || PH < phEnd)) : !q.visible) return false;
    }
    return true;
  };
  function dreiecke(B) {
    const out = [],
      v = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      I = new THREE.Matrix4(),
      E = new Float64Array(9);
    B.root.updateWorldMatrix(true, true);
    B.root.traverse(o => {
      const g = o.isMesh && o.geometry,
        p = g && g.attributes.position;
      if (!p || !steht(o, B.root)) return;
      const ix = g.index,
        n = ix ? ix.count : p.count;
      for (let k = 0, K = o.isInstancedMesh ? o.count : 1; k < K; k++) {
        M.copy(o.matrixWorld);
        if (o.isInstancedMesh) {
          o.getMatrixAt(k, I);
          M.multiply(I);
        }
        for (let i = 0; i + 2 < n; i += 3) {
          let hoch = 0;
          for (let c = 0; c < 3; c++) {
            v.fromBufferAttribute(p, ix ? ix.getX(i + c) : i + c).applyMatrix4(M);
            E[c * 3] = v.x;
            E[c * 3 + 1] = -v.z;
            E[c * 3 + 2] = v.y;
            if (v.y > 1.6) hoch++;
          }
          if (hoch > 2) out.push(...E);
        }
      }
    });
    return Float32Array.from(out);
  }
  const DACH = new Map(); // building → its faces, measured on its triangles once for every place it stands at
  function daecher() {
    const L = [];
    for (const b of GPLAN.site().buildings) {
      const B = BUILD[b.key];
      if (!B || b.key === 'pavillon' || L.some(f => f.key === b.key)) continue;
      if (b.key === 'greenhouse') continue; // (glass)
      const k = [b.key, window.PHASE | 0, B.dx, B.dy, B.da].join('|');
      if (!DACH.has(k)) {
        DACH.set(
          k,
          SO.dachflaechen(dreiecke(B), b.name, { kante: kante(b.foot) }).map(f => Object.assign(f, { key: b.key }))
        );
      }
      L.push(...DACH.get(k));
    }
    // planned houses and roofs on posts, from their construction
    for (const it of dinge()) {
      const T = GBKAT.typ(it.typ);
      if (!T || (T.kind !== 'haus' && T.kind !== 'offen')) continue;
      const B = bau(it),
        o = B && B.o,
        r = B && B.foot.roof;
      if (
        !r ||
        !['sattel', 'pult', 'flach'].includes(o.dach) ||
        ['gruen', 'glas'].includes(o.deck) ||
        o.wand === 'glas'
      )
        continue;
      const zt = B.facts.wand,
        zf = B.facts.first,
        ort = (x, y, z) => {
          const a = (it.az * Math.PI) / 180;
          return [it.x + x * Math.sin(a) - y * Math.cos(a), it.y + x * Math.cos(a) + y * Math.sin(a), z];
        },
        D = [],
        vier = (a, b, c, d) => D.push(...a, ...b, ...c, ...a, ...c, ...d),
        [x0, x1, y0, y1] = r,
        xm = (x0 + x1) / 2,
        ym = (y0 + y1) / 2;
      if (o.dach === 'sattel' && o.first === 'giebel') {
        vier(ort(x0, y0, zt), ort(x0, y1, zt), ort(xm, y1, zf), ort(xm, y0, zf));
        vier(ort(x1, y0, zt), ort(x1, y1, zt), ort(xm, y1, zf), ort(xm, y0, zf));
      } else if (o.dach === 'sattel') {
        vier(ort(x0, y0, zt), ort(x1, y0, zt), ort(x1, ym, zf), ort(x0, ym, zf));
        vier(ort(x0, y1, zt), ort(x1, y1, zt), ort(x1, ym, zf), ort(x0, ym, zf));
      } else vier(ort(x0, y0, zt), ort(x1, y0, zt), ort(x1, y1, zf), ort(x0, y1, zf));
      L.push(
        ...SO.dachflaechen(Float32Array.from(D), B.facts.name, {
          kante: kante([0, 1, 2, 3].map(i => ort(i % 3 ? x1 : x0, i > 1 ? y1 : y0, 0))),
        }).map(f => Object.assign(f, { key: 'p:' + it.id }))
      );
    }
    return L;
  }
  // of a foot's sides the outward heading nearest to the south
  function kante(P) {
    let best = 180,
      d = 999;
    const m = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        n = [(p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1]],
        a = ((Math.atan2(n[0], n[1]) * 180) / Math.PI + 360) % 360,
        e = Math.abs(((a - sued() + 540) % 360) - 180);
      if (e < d) [best, d] = [a, e];
    });
    return best;
  }
  const WAND = { unten: 0.7, neig: 75 };
  function waende() {
    const L = [];
    for (const h of GBPASSUNG.haeuser(dinge(), 0, bau))
      for (const w of h.W || []) {
        if (!['wand', 'blech'].includes(w.art) || h.key === 'pavillon' || h.key === 'greenhouse') continue;
        const az = ((Math.atan2(w.n[0], w.n[1]) * 180) / Math.PI + 360) % 360;
        if (Math.abs(((az - sued() + 540) % 360) - 180) > 70) continue; // (a wall to the north or north-west brings nothing)
        const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
          u = [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len];
        // the stretches without a window or door
        let x = 0;
        const frei = [];
        for (const q of [...(w.oeff || []), { a: len, b: len }]) {
          if (q.a - x > 1.4) frei.push([x, q.a]);
          x = Math.max(x, q.b);
        }
        // seen from outside a lies on the left: along the wall as the face's u runs
        const uu = SO.achsen({ az, neig: WAND.neig }).u,
          gleich = uu[0] * u[0] + uu[1] * u[1] > 0;
        for (const [p, q] of frei) {
          const s = gleich ? p : q;
          L.push({
            art: 'wand',
            key: h.key,
            name: h.name,
            az,
            neig: WAND.neig,
            b: q - p,
            h: 2,
            rand: 0.1,
            o: [w.a[0] + u[0] * s + w.n[0] * 0.42, w.a[1] + u[1] * s + w.n[1] * 0.42, WAND.unten],
            wand: { a: w.a, n: w.n },
            ohne: [h.name],
          });
        }
      }
    return L;
  }
  // ---------------------------------------------------------------- open ground ----------------------------------------------------------------
  // where no field stands: the fire place, benches, the ground before a door, the ways from door to door; and a second row not in the sun of the first – as
  // far off as the noon of the shortest day asks for
  const verboten = ohne => [
    ...VSPLATZ.klein(0.5),
    ...VSPLATZ.laufwege(),
    ...reihen(ohne).map(({ it, o }) => {
      const p = platte(it, o),
        weit = p.hoch / Math.tan((TIEF * Math.PI) / 180),
        [mx, my] = GBFORM.welt(it, [[0, p.t + weit / 2]])[0];
      return VSPLATZ.recht(mx, my, it.az, p.b + 0.6, weit);
    }),
  ];
  // may a field stand there on the lawn (gg/gg_versorgung_ort.js asks for places it found itself)
  function frei(it) {
    const P = platte(it, GBKAT.opts(it.typ, Object.assign({}, it.o, { ort: 'boden' }))).pts.map(p => p.slice(0, 2));
    return !verboten(it.id).some(Q => VSPLATZ.trifft(P, Q));
  }
  function boden(M, zahl, ohne) {
    const site = GPLAN.site(),
      G = site.boundary,
      g = VSSBAU.gestell(new Proxy({}, { get: () => () => {} }), { anz: String(zahl), neig: 60 }, M),
      az = sued(),
      r = Math.hypot(g.b, g.t) / 2,
      L = [],
      R = GPSONNE.raster(G, { zelle: 1.6, rand: 0 }),
      it0 = { az: az + 90 };
    const belegt = dinge().map(it => {
      if (it.id === ohne) return null;
      const T = GBKAT.typ(it.typ),
        B = T && it.typ !== 'leitung' && bau(it);
      return B ? GBREGELN.corners(it, GBREGELN.wallRect(B)) : null;
    });
    const tabu = verboten(ohne);
    for (let j = 0; j < R.ny; j++)
      for (let i = 0; i < R.nx; i++) {
        if (R.innen[j * R.nx + i] !== 1) continue;
        const x = R.x0 + (i + 0.5) * R.st,
          y = R.y0 + (j + 0.5) * R.st,
          C = GBREGELN.corners(Object.assign({ x, y }, it0), [-g.b / 2, g.b / 2, -g.t / 2, g.t / 2]);
        if (!C.every(p => GBREGELN.inP(p, G)) || GBREGELN.polyDist(C, G) < 0.5) continue;
        if (site.brook && site.brook(x, y) < r + 4) continue;
        if (site.buildings.some(b => GBREGELN.polyDist(C, b.foot) < 1 || GBREGELN.inP([x, y], b.foot))) continue;
        if (site.trees.some(t => Math.hypot(t[0] - x, t[1] - y) < r + 0.6)) continue;
        if (belegt.some(P => P && (GBREGELN.inP([x, y], P) || GBREGELN.polyDist(C, P) < 0.6))) continue;
        if (tabu.some(P => VSPLATZ.trifft(C, P))) continue;
        if (
          (site.paths || []).some(p => {
            const P = p.pts || p;
            for (let k = 0; k + 1 < P.length; k++)
              if (P[k].length && abstand([x, y], P[k], P[k + 1]) < g.t / 2 + 0.5) return true;
            return false;
          })
        )
          continue;
        L.push([x, y]);
      }
    return { L, g, az };
  }
  const abstand = (p, a, b) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      l = ux * ux + uy * uy || 1e-9,
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l));
    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
  };
  // ---------------------------------------------------------------- the search ----------------------------------------------------------------
  // „Wiese am Bungalow“, „Wiese zwischen Werkstatt und Holzhaus“
  function wiese(x, y) {
    const N = GPLAN.site()
      .buildings.filter(b => b.key !== 'pavillon' || (window.PHASE | 0) > 4)
      .map(b => [GBREGELN.polyDist([[x, y]], b.foot), b.name])
      .sort((a, b) => a[0] - b[0]);
    if (!N.length) return 'Wiese';
    const zwei = N.find(n => n[1] !== N[0][1]);
    return N[0][0] < 4 || !zwei || zwei[0] > 14 ? `Wiese nahe ${N[0][1]}` : `Wiese zwischen ${N[0][1]} und ${zwei[1]}`;
  }
  function suche(q = {}) {
    const t0 = performance.now(),
      zahl = q.zahl || 2,
      M = VSPSTROM.MODUL[q.produkt] || VSPSTROM.MODUL.m440,
      nach = q.nach || 'winter',
      kwp = (M.p * zahl) / 1000,
      L = mit(schatten(), wirft(reihen(q.ohne))),
      out = [],
      lage = VSSBAU.lage(zahl),
      wert = E => (nach === 'jahr' ? E.jahr : SO.winterWert(E));
    // one form per number, the one the stand and the hooks are built in (vs/vs_strom_bau.js lage)
    const passt = F => SO.legen(F, M.mass, zahl, F.rand).some(l => l.quer === lage.quer && l.re === lage.re);
    const FL = daecher().concat(waende()).filter(passt);
    // (modules that lie there already)
    const andere = dinge()
      .filter(it => it.typ === 'vs-modul' && it.id !== q.ohne && it.o && it.o.ort && it.o.ort !== 'boden')
      .map(it => ({ it, o: GBKAT.opts(it.typ, it.o) }));
    // (at a wall: firewood, a cupboard, a bench in front of it – what stands there already needs its place)
    const geplant = VSPLATZ.geplant(dinge(), q.ohne),
      steht = new Map(),
      davor = (F, s, l) => {
        const A = SO.achsen(F),
          n = F.wand.n,
          m = s + l.b / 2,
          x = F.o[0] + A.u[0] * m - n[0] * 0.12,
          y = F.o[1] + A.u[1] * m - n[1] * 0.12,
          P = VSPLATZ.recht(x, y, F.az + 90, l.b, 0.56);
        if (!steht.has(F))
          steht.set(
            F,
            VSPLATZ.kaesten(F.o[0], F.o[1], F.b + 2).filter(k => k.tag !== 'wall' && k.tag !== 'base')
          );
        return (
          geplant.some(Q => VSPLATZ.trifft(P, Q)) ||
          steht.get(F).some(k => k.z0 < WAND.unten + 1.7 && k.z1 > WAND.unten + 0.05 && VSPLATZ.trifft(P, k.P))
        );
      };
    const zu = (F, s, t, l) => {
      if (F.art === 'wand' && davor(F, s, l)) return true;
      const A = SO.achsen(F),
        c = Math.cos((F.neig * Math.PI) / 180) || 1;
      return andere.some(({ it, o }) => {
        const dx = it.x - F.o[0],
          dy = it.y - F.o[1],
          u = dx * A.u[0] + dy * A.u[1],
          v =
            F.art === 'wand'
              ? t + l.h / 2
              : -(dx * Math.sin((F.az * Math.PI) / 180) + dy * Math.cos((F.az * Math.PI) / 180)) / c,
          f = VSSBAU.feld(VSPSTROM.MODUL[o.produkt], VSSBAU.lage(+o.anz));
        if (o.ort !== F.art || Math.hypot(dx, dy) > 14) return false;
        return Math.abs(u - s - l.b / 2) < (f.b + l.b) / 2 + 0.1 && Math.abs(v - t - l.h / 2) < (f.h + l.h) / 2 + 0.1;
      });
    };
    for (const p of SO.plaetze(FL, M.mass, zahl, L, { nach, lage, zu })) {
      const F = p.F,
        m = SO.punkt(F, p.s + p.lage.b / 2, p.t + p.lage.h / 2),
        u = SO.punkt(F, p.s, p.t);
      out.push(eintrag(F.art, F.name, m[0], m[1], F.az, { ort: F.art, neig: Math.round(F.neig), hoch: u[2] }, p.E));
    }
    const bo = boden(M, zahl, q.ohne),
      z = VSSBAU.UNTEN + 0.75,
      gr = [];
    // (a lawn is for sitting and playing: at its edge they may bring a little less)
    const G = GPLAN.site(),
      rand = (x, y) =>
        1 -
        0.025 *
          Math.max(
            0,
            Math.min(
              6,
              Math.min(
                GBREGELN.polyDist([[x, y]], G.boundary),
                ...G.buildings.map(b => GBREGELN.polyDist([[x, y]], b.foot))
              ) - 2.5
            )
          );
    for (const [x, y] of bo.L) {
      const E = SO.ernte({ neig: 60, az: bo.az, p: [[x, y, z]] }, L);
      gr.push([wert(E) * rand(x, y), x, y]);
      S.faelle++;
    }
    gr.sort((a, b) => b[0] - a[0]);
    // the three best that are not the same place; looked at once more with both ends of the row
    const nimm = [];
    for (const e of gr) {
      if (nimm.length > 2) break;
      if (nimm.every(n => Math.hypot(n[1] - e[1], n[2] - e[2]) > 7)) nimm.push(e);
    }
    for (const [, x, y] of nimm) {
      const it = { x, y, az: bo.az + 90 },
        P = punkte(it, { ort: 'boden', anz: String(zahl), neig: 60, hoch: 0 }, M);
      out.push(
        eintrag(
          'boden',
          '',
          x,
          y,
          bo.az,
          { ort: 'boden', winkel: 'winter' },
          SO.ernte({ neig: 60, az: bo.az, p: P }, L)
        )
      );
    }
    function eintrag(art, name, x, y, front, o, E) {
      const r = {
        art,
        name,
        x,
        y,
        az: (front + 90) % 360,
        front,
        o: Object.assign({ anz: String(zahl), produkt: q.produkt || 'm440' }, o),
        kwh: E.jahr * kwp,
        dez: E.dez * kwp,
        winter: SO.winterWert(E) * kwp,
        frei: E.frei,
        monat: E.monat.map(v => v * kwp),
      };
      r.titel =
        art === 'boden'
          ? wiese(x, y)
          : `${name}, ${art === 'dach' ? (o.neig < 8 ? 'flaches Dach' : 'Dach nach ' + SO.richtung(front)) : 'Wand nach ' + SO.richtung(front)}`;
      return r;
    }
    out.sort((a, b) => (nach === 'jahr' ? b.kwh - a.kwh : b.winter - a.winter));
    S.ms = Math.round(performance.now() - t0);
    S.n = out.length;
    return out;
  }
  // ---------------------------------------------------------------- the harvest where they stand ----------------------------------------------------------------
  // the middles of the modules of a field in the world
  function punkte(it, o, M) {
    const l = VSSBAU.lage(+o.anz || 1),
      F = VSSBAU.feld(M, l),
      n = (o.neig * Math.PI) / 180,
      a = (it.az * Math.PI) / 180,
      z0 = o.ort === 'boden' ? VSSBAU.UNTEN : o.hoch + 0.1,
      P = [];
    for (let r = 0; r < l.re; r++)
      for (let k = 0; k < l.sp; k++) {
        const x = -F.b / 2 + (k + 0.5) * (F.mb + VSSBAU.SPALT),
          t = (r + 0.5) * (F.mh + VSSBAU.SPALT),
          y = (F.h * Math.cos(n)) / 2 - t * Math.cos(n);
        P.push([
          it.x + x * Math.sin(a) - y * Math.cos(a),
          it.y + x * Math.cos(a) + y * Math.sin(a),
          z0 + t * Math.sin(n),
        ]);
      }
    return P;
  }
  // what the modules lie on or hang at throws no shade on them
  function traeger(it, o) {
    if (o.ort === 'boden') return ['modul:' + it.id];
    const site = GPLAN.site(),
      L = [];
    for (const b of site.buildings)
      if (GBREGELN.inP([it.x, it.y], b.foot) || kantenAbstand([it.x, it.y], b.foot) < 1.2) L.push(b.name);
    for (const q of dinge()) {
      const T = GBKAT.typ(q.typ);
      if (!T || (T.kind !== 'haus' && T.kind !== 'offen')) continue;
      const B = bau(q),
        P = GBREGELN.corners(q, B.foot.roof);
      if (GBREGELN.inP([it.x, it.y], P) || kantenAbstand([it.x, it.y], P) < 1.2) L.push(B.facts.name);
    }
    return L;
  }
  const kantenAbstand = (p, P) => Math.min(...P.map((q, i) => abstand(p, q, P[(i + 1) % P.length])));
  function ernte(it) {
    const o = GBKAT.opts(it.typ, it.o || {}),
      falt = it.typ === 'vs-falt',
      M = falt ? VSPSTROM.MODUL.falt : VSPSTROM.MODUL[o.produkt];
    if (!M) return null;
    const L = alles(),
      k = [it.typ, it.id, it.x, it.y, it.az, o.ort, o.anz, o.produkt, o.neig, o.hoch].join('|');
    if (!ERT.has(k)) {
      if (ERT.size > 200) ERT.clear();
      const F = falt
        ? { neig: 40, p: [[it.x, it.y, 0.4]] }
        : { neig: o.neig, p: punkte(it, o, M), ohne: traeger(it, o) };
      F.az = (it.az + 270) % 360;
      ERT.set(k, SO.ernte(F, L));
    }
    return ERT.get(k);
  }
  function ertrag(it) {
    const E = ernte(it);
    if (!E) return null;
    const o = GBKAT.opts(it.typ, it.o || {}),
      M = it.typ === 'vs-falt' ? VSPSTROM.MODUL.falt : VSPSTROM.MODUL[o.produkt],
      kwp = (M.p * (+o.anz || 1)) / 1000;
    // (what the row in front takes on the shortest days, and how far off it would have to stand)
    let reihe = 0,
      weit = 0;
    if (
      it.typ === 'vs-modul' &&
      o.ort === 'boden' &&
      reihen(it.id).some(q => Math.hypot(q.it.x - it.x, q.it.y - it.y) < 9)
    ) {
      const E0 = SO.ernte({ neig: o.neig, az: (it.az + 270) % 360, p: punkte(it, o, M) }, schatten());
      reihe = E0.dez ? Math.max(0, 1 - E.dez / E0.dez) : 0;
      weit = platte(it, o).hoch / Math.tan((TIEF * Math.PI) / 180);
    }
    return {
      reihe,
      weit,
      jahr: E.jahr * kwp,
      dez: E.dez * kwp,
      winter: SO.winterWert(E) * kwp,
      monat: E.monat.map(v => v * kwp),
      frei: E.frei,
      front: (it.az + 270) % 360,
      neig: o.neig,
      ort: o.ort,
    };
  }
  // … for the year of the core: the share of the beam hour by hour
  VSTROM.EXT.licht = (N, k) => {
    if (!k.it) return null;
    try {
      const E = ernte(k.it);
      return E && { l: E.licht, himmel: E.himmel };
    } catch (e) {
      return null; // (without a garden round it: no shade)
    }
  };
  // a switchboard stands with its back to a wall, outside in its cupboard: looked at anew only when it moved
  const STEHT = new Map();
  function zentrale(it, items) {
    const k = () => [it.x, it.y, it.az, !!(it.o && it.o.schrank), window.PHASE | 0, items.length].join('|');
    if (STEHT.get(it.id) === k()) return;
    VSPLATZ.anlehnen(it, items);
    STEHT.set(it.id, k());
  }
  // ---------------------------------------------------------------- lying down on a roof ----------------------------------------------------------------
  function anlegen(items) {
    for (const it of items) if (it.typ === 'vs-zentrale') zentrale(it, items);
    const L = items.filter(it => it.typ === 'vs-modul');
    if (!L.length) return;
    let D = null,
      W = null;
    for (const it of L) {
      const o = GBKAT.opts(it.typ, it.o || {}),
        M = VSPSTROM.MODUL[o.produkt],
        l = VSSBAU.lage(+o.anz),
        f = VSSBAU.feld(M, l);
      D = D || daecher();
      let da = null;
      const anWand = () => {
        W = W || waende();
        for (const F of W) {
          const n = F.wand.n,
            d = (it.x - F.wand.a[0]) * n[0] + (it.y - F.wand.a[1]) * n[1];
          if (d < -0.3 || d > (o.ort === 'wand' ? 0.9 : 0.6) || f.b > F.b || l.re > 1) continue;
          const A = SO.achsen(F),
            s = (it.x - F.o[0]) * A.u[0] + (it.y - F.o[1]) * A.u[1];
          if (s < -0.3 || s > F.b + 0.3) continue;
          const c = Math.cos((WAND.neig * Math.PI) / 180),
            s0 = Math.max(0, Math.min(F.b - f.b, s - f.b / 2)) + f.b / 2,
            ab = (f.h * c) / 2 + 0.09, // (as vs_strom_bau.js wand stands off)
            fx = F.o[0] - n[0] * 0.42 + A.u[0] * s0 + n[0] * ab,
            fy = F.o[1] - n[1] * 0.42 + A.u[1] * s0 + n[1] * ab;
          da = { ort: 'wand', x: fx, y: fy, az: (F.az + 90) % 360, neig: WAND.neig, hoch: WAND.unten };
          break;
        }
      };
      // (what hangs at a wall stays there, also under the eaves)
      if (o.ort === 'wand') anWand();
      if (!da)
        for (const F of D) {
          // its place in the face: how far along the eaves, how far up the slope
          const A = SO.achsen(F),
            c = Math.cos((F.neig * Math.PI) / 180) || 1,
            dx = it.x - F.o[0],
            dy = it.y - F.o[1],
            s = dx * A.u[0] + dy * A.u[1],
            t = -(dx * Math.sin((F.az * Math.PI) / 180) + dy * Math.cos((F.az * Math.PI) / 180)) / c;
          if (s < -0.25 || s > F.b + 0.25 || t < -0.25 || t > F.h + 0.25) continue;
          const r = 0.12;
          if (f.b > F.b - 2 * r + 0.02 || f.h > F.h - 2 * r + 0.02) continue; // (too many for it: they stay on the ground)
          const s0 = Math.max(r, Math.min(F.b - r - f.b, s - f.b / 2)),
            t0 = Math.max(r, Math.min(F.h - r - f.h, t - f.h / 2)),
            m = SO.punkt(F, s0 + f.b / 2, t0 + f.h / 2),
            u = SO.punkt(F, s0, t0);
          if (!da || u[2] > da.hoch)
            da = { ort: 'dach', x: m[0], y: m[1], az: (F.az + 90) % 360, neig: F.neig, hoch: u[2] };
        }
      if (!da && o.ort !== 'wand') anWand();
      if (da) {
        it.x = Math.round(da.x * 1000) / 1000;
        it.y = Math.round(da.y * 1000) / 1000;
        it.az = Math.round(da.az * 100) / 100;
        it.o = Object.assign({}, it.o, {
          ort: da.ort,
          neig: Math.round(da.neig),
          hoch: Math.round(da.hoch * 100) / 100,
        });
      } else if (o.ort !== 'boden') {
        it.o = Object.assign({}, it.o, { ort: 'boden' });
        delete it.o.neig;
        delete it.o.hoch;
      }
    }
  }
  return { suche, ertrag, ernte, anlegen, frei, daecher, waende, S };
})();
window.VSORTE = VSORTE;
window.VSSONNE = SO;
