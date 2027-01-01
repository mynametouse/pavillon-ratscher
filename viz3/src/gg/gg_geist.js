// ===================== feat/garten-griff 2: the preview – a translucent copy of what is about to be set (GGGEIST) =====================
// GGGEIST.zeige(art, id, { x, y, az, lv, text, o, ohne, schild, spanne, rand, mass }) shows or moves it, GGGEIST.weg() hides it, GGGEIST.frei()
// gives everything back (the mode ends).
//   art 'bau':     a type of the catalogue or a ready-made group ('v:<id>' or its id, gbau/gb_katalog.js) – the geometry gbau/gb_3d.js
//                  builds, taken from its store (the thing set right after needs no second build), welded into one mesh;
//                  spanne: true – a plain block of o.w × o.d instead (a hedge or an area while it is staked out: no building per step);
//                  rand: true – only the outline and the label (a standing thing while it is dragged); mass: the size in words instead
//   art 'pflanze': a plant of the planner – the trunk gplan/gplan_3d.js would draw and a soft body of its crown, ten years old, and the ring
//                  of its grown crown.
// One translucent material per state (fits, hint, not allowed) of the garden's plain kind – no new shader program – drawn in two
// passes, depth first and then colour, so that only the nearest surface shows: a faded building, not an x-ray of its frame. No shadow,
// no collision, nothing a ray can hit; moving it moves one group. What lies on the ground (areas, hedges) and the parts of a group
// follow the terrain – laid anew at most ten times a second.
// The state: lv from the caller, else GGZONEN.stufe when that module is there, else the adviser (gbau/gb_regeln.js) for this candidate,
// at most ten times a second; ohne: the id of a standing thing that is left out (the one that is being carried).
// The outline on the ground and the label (schild: true) are drawn over the picture (SVG, HTML): no shader, always sharp.
// Nothing exists before the first zeige.
import * as THREE from 'three';
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { TREES, treeLeafLevels } from '../garden/trees.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GP3D } from '../gplan/gplan_3d.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
export const GGGEIST = (() => {
  const S = {
    an: false,
    k: '',
    art: '',
    id: '',
    x: 0,
    y: 0,
    az: 0,
    gz: 0,
    lv: 0,
    text: '',
    zeile: '',
    name: '',
    mass: '',
    preis: '',
    fest: false,
    ohne: 0,
    schild: false,
    e: null,
    acc: 1,
    legen: false,
    pruefen: false,
    // cost, for the tests and the feature doc: triangles shown, ms of the last build, builds, layings, checks
    tris: 0,
    ms: 0,
    baut: 0,
    legt: 0,
    prueft: 0,
    fehler: '',
  };
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // ---------------- materials: made at the first preview, shared by everything it ever shows ----------------
  // skin and glow per state: fits, hint, not allowed (the page's own greens, ambers, reds – docs/plans/auftraege/garten-gemeinsam.md)
  const TON = [
    { haut: 0xe6f1e2, glut: 0x2f7a45 },
    { haut: 0xf6e6cb, glut: 0xa8591b },
    { haut: 0xf3c9c4, glut: 0xb3261e },
  ];
  let MT = null;
  function mats() {
    if (MT) return MT;
    const base = {
      roughness: 0.9,
      metalness: 0,
      transparent: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    };
    MT = {
      // the first pass writes only depth: behind the nearest surface of the preview nothing of it is drawn
      tief: plain(Object.assign({ colorWrite: false, depthWrite: true }, base)),
      haut: TON.map(t =>
        plain(
          Object.assign(
            { color: t.haut, emissive: t.glut, emissiveIntensity: 0.3, opacity: 0.58, depthWrite: false },
            base
          )
        )
      ),
    };
    return MT;
  }
  // ---------------- the group in the scene: one pair of meshes (depth, colour) for a thing, the bark, the leaves, the block ----------------
  let G = null;
  const MS = {};
  const LEER = new THREE.BufferGeometry();
  let BLOCK = null;
  function gruppe() {
    if (G) return G;
    const m = mats();
    G = new THREE.Group();
    G.name = 'gg-geist';
    G.userData.noMerge = true;
    G.visible = false;
    for (const k of ['d', 'b', 'l', 's'])
      for (const [p, mat, ro] of [
        ['t', m.tief, 20],
        ['h', m.haut[0], 21],
      ]) {
        const x = new THREE.Mesh(LEER, mat);
        x.castShadow = x.receiveShadow = false;
        x.frustumCulled = false;
        x.renderOrder = ro;
        x.visible = false;
        x.raycast = () => {};
        x.userData.noMerge = true;
        G.add(x);
        MS[k + p] = x;
      }
    scene.add(G);
    return G;
  }
  const paar = (k, geo, on) => {
    for (const p of ['t', 'h']) {
      const m = MS[k + p];
      if (geo) m.geometry = geo;
      m.visible = on;
    }
  };
  // ---------------- a thing or a group of the catalogue as one geometry in the preview's own frame ----------------
  // what a meadow or a pond is strewn with would be thousands of triangles to lay on the ground ten times a second: left out
  const KLEINKRAM = /^(bl_|halm|kiesel|stiel$|stab$|tomate$|w_weiss$|w_rosa$|w_blatt$)/;
  // the parts of what is shown: [{ typ, o, gx, gy, daz }] – place and turn in the frame of the whole (a group's own frame is a building's)
  function teileVon(id, o) {
    const T = GBKAT.typ(id);
    if (T)
      return {
        name: T.name,
        az: GBLAGE.lies(T.def.veranda > 0 ? 0 : 270),
        teile: [{ typ: id, o: o || {}, gx: 0, gy: 0, daz: 0 }],
      };
    const Vg = GBKAT.vorlage(String(id).startsWith('v:') ? String(id).slice(2) : id);
    if (!Vg) return null;
    return {
      name: Vg.name,
      az: GBLAGE.lies(Vg.az), // lage: along the garden
      gruppe: true,
      teile: Vg.items.map(([typ, gx, gy, daz, oo]) => ({ typ, o: oo || {}, gx, gy, daz: daz || 0 })),
    };
  }
  // a sheet over an area's footprint, in cells of a metre (it follows the ground)
  function blatt(w, d, z = 0.06) {
    const nx = Math.max(1, Math.ceil(w)),
      ny = Math.max(1, Math.ceil(d)),
      P = new Float32Array(nx * ny * 18);
    let i = 0;
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < ny; b++) {
        const x0 = -w / 2 + (w * a) / nx,
          x1 = -w / 2 + (w * (a + 1)) / nx,
          y0 = -d / 2 + (d * b) / ny,
          y1 = -d / 2 + (d * (b + 1)) / ny;
        for (const [x, y] of [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y0],
          [x1, y1],
          [x0, y1],
        ]) {
          P[i++] = x;
          P[i++] = z;
          P[i++] = -y;
        }
      }
    return P;
  }
  // rand: only what is drawn over the picture (the outline, the label) – a standing thing while it is dragged; no geometry
  function baue(def, rand) {
    const t0 = performance.now(),
      parts = [];
    let nv = 0,
      eur = 0;
    for (const t of def.teile) {
      const B = GBBAU.build(t.typ, t.o);
      if (!B) continue;
      // the store of gbau/gb_3d.js: the same geometries a standing thing of these options has (kept while the preview holds them)
      const key = rand ? '' : GB3D.keyOf({ typ: t.typ, o: t.o }),
        fl = !!B.foot.drape,
        list = rand ? [] : GB3D.geos(B, key).list.filter(e => !(fl && KLEINKRAM.test(e.m))),
        sheet = fl && !rand ? blatt(B.o.w, B.o.d) : null;
      let n = sheet ? sheet.length / 3 : 0;
      for (const e of list) n += e.g.index ? e.g.index.count : e.g.attributes.position.count;
      parts.push({ t, B, key, list, sheet, fl, v0: nv, v1: nv + n });
      nv += n;
      try {
        eur += GBLISTE.summe(B).alles;
      } catch (e) {}
    }
    if (!parts.length) return null;
    const pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3);
    for (const p of parts) {
      // the part's turn in the frame: three turns about Y, clockwise seen from above for a positive compass turn
      const a = (-p.t.daz * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      let i = p.v0 * 3;
      const put = (P, N) => {
        for (let j = 0; j < P.length; j += 3, i += 3) {
          pos[i] = p.t.gx + P[j] * c + P[j + 2] * s;
          pos[i + 1] = P[j + 1];
          pos[i + 2] = -p.t.gy - P[j] * s + P[j + 2] * c;
          if (N) {
            nor[i] = N[j] * c + N[j + 2] * s;
            nor[i + 1] = N[j + 1];
            nor[i + 2] = -N[j] * s + N[j + 2] * c;
          } else nor[i + 1] = 1;
        }
      };
      for (const e of p.list) {
        const g = e.g.index ? e.g.toNonIndexed() : e.g;
        // natur-bach: stones, walls, a bridge stay in one piece on the bank
        const uf = e.fuss && window.GBUFERMAT ? GBUFERMAT.vorschau(e, GBKAT.typ(p.t.typ), p.B.o) : null;
        put(uf || g.attributes.position.array, g.attributes.normal ? g.attributes.normal.array : null);
        if (g !== e.g) g.dispose();
      }
      if (p.sheet) put(p.sheet, null);
    }
    let g = null;
    if (!rand) {
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      S.ms = +(performance.now() - t0).toFixed(1);
      S.baut++;
    }
    const one = parts.length === 1 ? parts[0] : null,
      starr = rand || (!!one && !one.fl);
    return {
      art: 'bau',
      rand: !!rand,
      g,
      base: starr ? null : pos.slice(),
      starr,
      keys: rand ? [] : parts.map(p => p.key),
      teile: parts.map(p => ({
        typ: p.t.typ,
        o: p.t.o,
        gx: p.t.gx,
        gy: p.t.gy,
        daz: p.t.daz,
        fl: p.fl,
        v0: p.v0,
        v1: p.v1,
        dy: 0,
        B: p.B,
      })),
      tris: nv / 3,
      hoch: Math.max(...parts.map(p => p.B.facts.first || p.B.o.h || 1)),
      az: def.az,
      name: def.name,
      mass: one ? RN.mass(one.B.o, one.B.facts) : parts.length + ' Teile',
      preis: eur > 0 ? RN.eur(eur) : '',
    };
  }
  // the block while a line or an area is staked out: the type's name and limits, the size given
  function block(id, o) {
    const T = GBKAT.typ(id),
      f = T && GBKAT.opts(id, o || {});
    if (!f) return null;
    const linie = T.gruppe === 'Hecken und Zäune';
    if (!BLOCK) BLOCK = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    // (a line while it is staked out may be longer than one piece: its whole length is shown, the adviser looks at one piece)
    return {
      art: 'block',
      w: o && o.w > 0 ? o.w : f.w,
      d: o && o.d > 0 ? o.d : f.d,
      h: linie ? f.h : 0.08,
      hoch: linie ? f.h : 0.3,
      tris: 12,
      az: GBLAGE.lies(270),
      name: T.name,
      mass: RN.mass(f, { linie, flaeche: !linie }),
      preis: '',
      typ: id,
      o: { w: f.w, d: f.d },
    };
  }
  // ---------------- a plant: the planner's trunk and its crown at ten years, the ring of the grown crown ----------------
  // (V55: a tree or shrub is grown for it as it will stand there; a herb is a low bush of the garden's)
  function pflanze(id) {
    const db = GPLAN.data && GPLAN.data.db,
      p = db && db.byId.get(id);
    if (!p) return null;
    const t = p.darstellung && p.darstellung.typ,
      s = M.sizeAt(p, 10),
      G = GP3D.gestalt(p, s.h),
      K = (G && G.K) || TREES.bushB || TREES.ash || TREES.oakA || Object.values(TREES)[0] || null,
      g = M.sizeAt(p, 999);
    let sx = 1,
      sy = 1,
      leaf = null;
    if (K) {
      sy = s.h / K.H;
      sx =
        t === 'kletter'
          ? THREE.MathUtils.clamp((s.w * 0.22) / K.R, sy * 0.25, sy * 0.6)
          : THREE.MathUtils.clamp(s.w / 2 / K.R, sy * 0.5, sy * 1.8);
      // the crown as one soft body of its size in ten years (leaf cards without their texture read as splinters in the preview)
      try {
        const c = M.crown(p, s);
        leaf = new THREE.SphereGeometry(1, 20, 12);
        leaf.scale(Math.max(0.15, c.r) / sx, Math.max(0.15, c.a) / sy, Math.max(0.15, c.r) / sx);
        leaf.translate(0, c.zc / sy, 0);
      } catch (e) {
        leaf = null;
      }
      if (!leaf)
        try {
          leaf = K.lg.index ? treeLeafLevels(K)[1] : K.lg;
        } catch (e) {
          leaf = K.lg;
        }
    }
    return {
      art: 'pflanze',
      p,
      K,
      leaf,
      // (made here: given back with the preview)
      krone: leaf && leaf.type === 'SphereGeometry' ? leaf : null,
      sx,
      sy,
      R: Math.max(0.15, g.w / 2),
      hoch: s.h,
      tris: K ? Math.round(((leaf.index ? leaf.index.count : 0) + (K.bgMid.index ? K.bgMid.index.count : 0)) / 3) : 0,
      az: 0,
      name: M.fullName(p),
      mass: `in 10 Jahren ${RN.de(s.h)} m hoch, ${RN.de(s.w)} m breit`,
      preis: '',
    };
  }
  // ---------------- what is kept: the last few previews (the keys of the quick bar switch between them) ----------------
  const CACHE = new Map();
  function gib(E) {
    if (!E) return;
    if (E.g) E.g.dispose();
    if (E.krone) E.krone.dispose();
    for (const k of E.keys || []) GB3D.release(k);
  }
  function hole(art, id, a, k) {
    let E = CACHE.get(k);
    if (E) {
      CACHE.delete(k);
      CACHE.set(k, E);
      return E;
    }
    if (art === 'pflanze') E = pflanze(id);
    else if (art === 'bau') {
      if (a.spanne) E = block(id, a.o);
      else {
        const def = teileVon(id, a.o);
        E = def ? baue(def, !!a.rand) : null;
      }
    }
    if (!E) return null;
    CACHE.set(k, E);
    // blocks and mere outlines are cheap and many: not counted; of the others the three used last stay
    const leicht = e => e.art === 'block' || e.rand,
      real = [...CACHE.entries()].filter(([, e]) => !leicht(e));
    while (real.length > 3) {
      const [k0, e0] = real.shift();
      if (e0 !== S.e) {
        CACHE.delete(k0);
        gib(e0);
      }
    }
    if (CACHE.size > 24)
      for (const [k0, e0] of [...CACHE.entries()]) if (leicht(e0) && e0 !== E && e0 !== S.e) CACHE.delete(k0);
    return E;
  }
  // ---------------- heights: a group's parts stand each on their own ground, areas follow it point by point ----------------
  function lege() {
    const E = S.e;
    if (!E || E.art !== 'bau' || E.starr) return;
    const r = GB3D.rotOf(S),
      gz = S.gz,
      p = E.g.attributes.position.array,
      b = E.base;
    let ch = false;
    for (const t of E.teile) {
      if (!t.fl) {
        const q = GB3D.toSite(r, t.gx, t.gy),
          dy = boden(q[0], q[1]) - gz;
        if (Math.abs(dy - t.dy) < 0.004) continue;
        t.dy = dy;
        for (let i = t.v0 * 3 + 1; i < t.v1 * 3; i += 3) p[i] = b[i] + dy;
        ch = true;
        continue;
      }
      // heights on a half-metre grid of the frame, between its points bilinear
      const H = new Map(),
        h = (ix, iy) => {
          const k = (ix + 2048) * 4096 + iy + 2048;
          let v = H.get(k);
          if (v === undefined) {
            const q = GB3D.toSite(r, ix * 0.5, iy * 0.5);
            H.set(k, (v = boden(q[0], q[1]) - gz));
          }
          return v;
        };
      for (let i = t.v0 * 3; i < t.v1 * 3; i += 3) {
        const lx = b[i] * 2,
          ly = -b[i + 2] * 2,
          ix = Math.floor(lx),
          iy = Math.floor(ly),
          fx = lx - ix,
          fy = ly - iy;
        p[i + 1] =
          b[i + 1] +
          (h(ix, iy) * (1 - fx) + h(ix + 1, iy) * fx) * (1 - fy) +
          (h(ix, iy + 1) * (1 - fx) + h(ix + 1, iy + 1) * fx) * fy;
      }
      ch = true;
    }
    if (ch) {
      E.g.attributes.position.needsUpdate = true;
      S.legt++;
      markDirty();
    }
  }
  // ---------------- the state: fits, hint, not allowed – and the line of words ----------------
  // the part of a preview as the adviser wants a thing: { typ, x, y, az, B }
  function teilOrt(t) {
    const q = GB3D.toSite(GB3D.rotOf(S), t.gx, t.gy);
    return { typ: t.typ, x: q[0], y: q[1], az: RN.norm(S.az + t.daz), B: t.B, o: t.o };
  }
  const fussVon = it => GBREGELN.corners(it, GBREGELN.wallRect(it.B));
  // the planned things near the preview (the adviser looks at every thing it is given: those far away only cost time)
  function andere() {
    const out = [];
    for (const it of GBAU.state.items) {
      if (it.id === S.ohne || Math.hypot(it.x - S.x, it.y - S.y) > 30) continue;
      const B = GBAU.built(it);
      if (B && Math.hypot(it.x - S.x, it.y - S.y) < 14 + Math.max(B.o.w, B.o.d))
        out.push({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B });
    }
    return out;
  }
  function pflanzen() {
    const out = [];
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          const g = M.sizeAt(e.p, 999, e.seed);
          out.push({ x: e.x, y: e.y, r: g.w / 2, tree: M.isTree(e.p), name: e.p.name });
        }
    } catch (e) {}
    return out;
  }
  function zustand() {
    const E = S.e;
    if (!E) return;
    S.prueft++;
    const site = GPLAN.site ? GPLAN.site() : null;
    let R = { lv: 0, text: '', richtung: [] },
      A = null;
    if (E.art === 'pflanze') {
      const bd = site && site.boundary,
        RU = GPLAN.RULES;
      if (!S.fest)
        try {
          const y = GPLAN.year(),
            W = RU.check({ items: [{ id: E.p.id, x: S.x, y: S.y, jahr: y, st: 'geplant' }] }, GPLAN.data.db, site, {
              year: y,
              age: 10,
              light: false,
            });
          R = RN.stufePflanze(W, E.name);
        } catch (e) {}
      if (bd && RU.inPoly(S.x, S.y, bd)) A = { grenze: RU.edgeDist(S.x, S.y, bd), bau: null };
    } else {
      if (E.art === 'block' && !E.B) E.B = GBBAU.build(E.typ, E.o);
      const teile = E.art === 'block' ? [{ typ: E.typ, o: E.o, gx: 0, gy: 0, daz: 0, B: E.B }] : E.teile,
        orte = teile.filter(t => t.B).map(teilOrt);
      if (!S.fest) {
        const Z = window.GGZONEN;
        let z = null;
        // one thing: the place finder's own answer when that module is there (the same colours as the ground)
        if (orte.length === 1 && Z && Z.stufe)
          try {
            // (V64: without the thing that is being carried – moved by less than its own size it „overlapped itself“, in red)
            z = Z.stufe(orte[0].typ, orte[0].o, orte[0].az, orte[0].x, orte[0].y, S.ohne || null);
          } catch (e) {}
        if (z && Number.isFinite(z.lv))
          R = { lv: Math.max(0, Math.min(2, Math.round(z.lv))), text: z.text || '', richtung: [] };
        else {
          const rest = andere(),
            x = { plants: pflanzen() };
          for (const o of orte) {
            const r = RN.pruefe(o, rest, site, x);
            if (orte.length > 1 && r.lv) r.text = o.B.facts.name + ': ' + r.text;
            if (r.lv > R.lv || (r.lv === R.lv && !R.richtung.length && orte.length === 1)) R = r;
          }
        }
      }
      // distances of the first part (a group: its main building)
      if (orte.length) {
        const mz = window.GGMASSE;
        try {
          const m = mz && mz.abstaende ? mz.abstaende(Object.assign({ id: 0 }, orte[0])) : null;
          if (m && (m.grenze || m.bau))
            A = {
              grenze: m.grenze && Number.isFinite(m.grenze.d) ? m.grenze.d : null,
              bau:
                m.bau && Number.isFinite(m.bau.d)
                  ? {
                      d: m.bau.d,
                      name: m.bau.name,
                      g: ((site && site.buildings.find(b => b.name === m.bau.name)) || {}).g || '',
                    }
                  : null,
            };
        } catch (e) {}
        if (!A) A = RN.abstaende(fussVon(orte[0]), site);
      }
    }
    if (S.fest) R = { lv: S.lv, text: S.text, richtung: [] };
    const lv0 = S.lv;
    S.lv = R.lv;
    S.text = R.text;
    S.zeile = RN.zeile(R, A);
    S.dist = A;
    if (lv0 !== S.lv) farbe();
  }
  function farbe() {
    if (!MT) return;
    const m = MT.haut[S.lv] || MT.haut[0];
    for (const k of ['dh', 'bh', 'lh', 'sh']) MS[k].material = m;
    markDirty();
  }
  // ---------------- over the picture: the outline on the ground, the crown's ring, the label ----------------
  let D = null;
  function seite() {
    if (D) return D;
    const root = document.createElement('div');
    root.id = 'gggriff';
    root.innerHTML =
      '<svg class="gg-griff-ov" aria-hidden="true"><g data-g="geist"><path class="gg-griff-u"/><path class="gg-griff-f"/><path class="gg-griff-kr"/></g></svg>' +
      '<div class="gg-griff-schild" hidden><div class="gg-griff-name"><b></b><span></span></div><div class="gg-griff-stand"><i aria-hidden="true"></i><span></span></div></div>';
    // with the lead's frame the bars lie elsewhere (viz3/shell/css/gg_griff.css)
    if (window.GG && window.GG.on) root.classList.add('gg-griff-rahmen');
    stage.appendChild(root);
    const q = s => root.querySelector(s);
    D = {
      root,
      svg: q('svg'),
      g: q('[data-g="geist"]'),
      u: q('.gg-griff-u'),
      f: q('.gg-griff-f'),
      kr: q('.gg-griff-kr'),
      schild: q('.gg-griff-schild'),
      name: q('.gg-griff-name b'),
      mass: q('.gg-griff-name span'),
      stand: q('.gg-griff-stand'),
      zeile: q('.gg-griff-stand span'),
      last: {},
    };
    return D;
  }
  // the camera of this frame for drawing over the picture (the caller has set it: game/camera.js applyCam)
  function bild() {
    cam.updateMatrixWorld();
    return {
      W: stage.clientWidth || 1,
      H: stage.clientHeight || 1,
      V: cam.matrixWorldInverse.elements,
      P: cam.projectionMatrix.elements,
    };
  }
  // a closed line on the ground (site points) as an SVG path in the picture; z: one height for all points, else each on its own ground
  function spur(pts, Bd, z) {
    const P3 = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length],
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
      for (let k = 0; k < n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n,
          y = a[1] + ((b[1] - a[1]) * k) / n;
        P3.push(RN.szene(x, y, (z == null ? boden(x, y) : z) + 0.05));
      }
    }
    return RN.pfad(RN.insBild(P3, Bd.V, Bd.P, Bd.W, Bd.H));
  }
  // the free width of the picture between the windows at its sides (the frame's library and properties, the old windows): [left, right]
  // in pixels of the stage, looked up twice a second; then the right and the lower edge of the small plan that stands at the left on foot
  // (gg/gg_ansicht.js; natur-ordnung, 23.12.2026: it hid the beginning of the red line), 0 when it is not there
  const SEITEN = ['ggbib', 'ggeig', 'gbau', 'gplan'];
  let FREI = null;
  function zwischen(W) {
    const now = performance.now();
    if (FREI && FREI.W === W && now - FREI.t < 500) return FREI.v;
    const sr = stage.getBoundingClientRect();
    let l = 8,
      r = W - 8;
    for (const id of SEITEN) {
      const el = document.getElementById(id),
        q = el && !el.hidden ? el.getBoundingClientRect() : null;
      if (!q || q.width < 40 || q.height < 160 || q.width > W * 0.6) continue;
      if (q.left - sr.left < W * 0.25) l = Math.max(l, q.right - sr.left + 8);
      else if (sr.right - q.right < W * 0.25) r = Math.min(r, q.left - sr.left - 8);
    }
    if (r - l < 200) {
      l = 8;
      r = W - 8;
    }
    const k = document.getElementById('gg-ansicht-mini'),
      q = k && !k.hidden ? k.getBoundingClientRect() : null,
      da = !!q && q.width > 40 && r - (q.right - sr.left + 8) >= 240;
    FREI = { W, t: now, v: [l, r, da ? q.right - sr.left + 8 : 0, da ? q.bottom - sr.top + 8 : 0] };
    return FREI.v;
  }
  // the free part of the picture altogether, [left, right, top, bottom] in pixels of the stage: below the bar at the top, above the switch of the views, and on a phone above the sheet of a thing
  function raum(W, H) {
    const [l, r] = zwischen(W),
      e = document.getElementById('ggeig'),
      q = e && !e.hidden ? e.getBoundingClientRect() : null,
      unten = q && q.width > W * 0.6 && q.height > 60 ? q.top - stage.getBoundingClientRect().top - 8 : H - 76;
    return [l, r, 68, Math.max(140, Math.min(H - 76, unten))];
  }
  const setze = (el, k, v) => {
    if (D.last[k] === v) return;
    D.last[k] = v;
    if (k.startsWith('d:')) el.setAttribute('d', v);
    else if (k.startsWith('c:')) el.setAttribute('class', v);
    else if (k.startsWith('s:')) el.style.transform = v;
    else if (k.startsWith('h:')) el.hidden = v;
    else el.textContent = v;
  };
  // the outlines of what is shown, on the site: [[[x, y] × 4], …]
  function fuss() {
    const E = S.e;
    if (!E || E.art === 'pflanze') return [];
    if (E.art === 'block') return [GBREGELN.corners(S, [-E.w / 2, E.w / 2, -E.d / 2, E.d / 2])];
    return E.teile.map(t => fussVon(teilOrt(t)));
  }
  function male() {
    const E = S.e,
      d = seite(),
      Bd = bild();
    let pf = '',
      pk = '';
    if (E.art === 'pflanze') {
      pk = spur(RN.kreis(S.x, S.y, E.R, 40), Bd);
      pf = spur(RN.kreis(S.x, S.y, 0.12, 8), Bd);
    } else {
      const F = fuss(),
        r = GB3D.rotOf(S);
      F.forEach((poly, i) => {
        const t = E.art === 'bau' ? E.teile[i] : null,
          q = t ? GB3D.toSite(r, t.gx, t.gy) : [S.x, S.y];
        // what stands is level: its outline at the height of its own ground; what lies follows the ground
        pf += spur(poly, Bd, t && t.fl ? null : boden(q[0], q[1]));
      });
    }
    setze(d.g, 'c:g', 'lv' + S.lv);
    setze(d.u, 'd:u', pf);
    setze(d.f, 'd:f', pf);
    setze(d.kr, 'd:kr', pk);
    // the label over the top of the thing, kept inside the picture
    let show = S.schild;
    if (show) {
      const p = RN.punkt(RN.szene(S.x, S.y, S.gz + E.hoch + 0.3), Bd.V, Bd.P, Bd.W, Bd.H);
      if (!p || p[0] < -80 || p[0] > Bd.W + 80 || p[1] > Bd.H + 40) show = false;
      else {
        const ms = [S.mass, S.preis].filter(Boolean).join(' · '),
          fr = zwischen(Bd.W),
          bk = S.name + '|' + ms + '|' + S.zeile + '|' + (fr[1] - (fr[2] || fr[0]));
        setze(d.name, 't:name', S.name);
        setze(d.mass, 't:mass', ms);
        setze(d.zeile, 't:zeile', S.zeile);
        setze(d.stand, 'c:stand', 'gg-griff-stand lv' + S.lv);
        setze(d.schild, 'h:schild', false);
        // its width, measured when its words change: it stays between the windows at the sides
        if (d.bk !== bk) {
          d.bk = bk;
          d.stand.style.maxWidth = Math.max(160, fr[1] - (fr[2] || fr[0])) + 'px';
          d.bw = d.schild.offsetWidth || 340;
          d.bh = d.schild.offsetHeight || 70;
        }
        // (not under the buttons at the top, not over the bars at the bottom)
        const y = Math.max(190, Math.min(Bd.H - 190, p[1] - 14)),
          // beside the small plan, as long as it stands as high as that
          l = fr[2] && y - d.bh < fr[3] ? fr[2] : fr[0],
          hw = Math.min(d.bw, fr[1] - l) / 2,
          x = Math.max(l + hw, Math.min(fr[1] - hw, p[0]));
        setze(d.schild, 's:schild', `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`);
      }
    }
    if (!show) setze(d.schild, 'h:schild', true);
  }
  // ---------------- the frame's work while a preview is shown ----------------
  let off = null;
  function takt(dt) {
    if (!S.an || !S.e) return;
    try {
      S.acc += dt;
      if ((S.legen || S.pruefen) && S.acc >= 0.1) {
        S.acc = 0;
        if (S.legen) lege();
        if (S.pruefen) zustand();
        S.legen = S.pruefen = false;
      }
      male();
    } catch (e) {
      if (!S.fehler) {
        S.fehler = String((e && e.stack) || e);
        console.warn('GGGEIST', e);
      }
    }
  }
  function stelle() {
    const E = S.e;
    S.gz = boden(S.x, S.y);
    G.position.copy(V(S.x, S.y, S.gz));
    G.rotation.y = E.art === 'pflanze' ? 0 : (-(S.az - 90) * Math.PI) / 180;
    if (E.art === 'bau' && !E.starr) S.legen = true;
    G.updateMatrixWorld(true);
  }
  function zeige(art, id, a = {}) {
    const k = art + '|' + id + '|' + (a.o ? JSON.stringify(a.o) : '') + (a.spanne ? '|s' : a.rand ? '|r' : '');
    try {
      gruppe();
      let neu = false;
      if (k !== S.k || !S.e) {
        const E = hole(art, id, a, k);
        if (!E) {
          if (S.an) weg();
          return false;
        }
        S.k = k;
        S.e = E;
        S.art = art;
        S.id = id;
        S.name = E.name;
        S.mass = E.mass;
        S.preis = E.preis;
        S.tris = E.tris;
        S.az = E.az;
        S.acc = 1;
        neu = true;
        paar('d', E.art === 'bau' ? E.g : null, E.art === 'bau' && !!E.g);
        paar('s', E.art === 'block' ? BLOCK : null, E.art === 'block');
        paar('b', E.art === 'pflanze' && E.K ? E.K.bgMid : null, E.art === 'pflanze' && !!E.K);
        paar('l', E.art === 'pflanze' && E.K ? E.leaf : null, E.art === 'pflanze' && !!E.K);
        for (const p of ['t', 'h']) {
          if (E.art === 'block') MS['s' + p].scale.set(E.w, E.h, E.d);
          if (E.art === 'pflanze') for (const q of ['b', 'l']) MS[q + p].scale.set(E.sx, E.sy, E.sx);
        }
      }
      const moved = neu || !S.an || S.x !== a.x || S.y !== a.y || (Number.isFinite(a.az) && RN.norm(a.az) !== S.az);
      S.x = a.x;
      S.y = a.y;
      if (Number.isFinite(a.az)) S.az = RN.norm(a.az);
      S.ohne = a.ohne || 0;
      S.schild = !!a.schild;
      // the size in words may be given (a line staked out: its length and pieces)
      S.mass = a.mass || S.e.mass;
      S.fest = Number.isFinite(a.lv);
      if (S.fest) {
        const lv = Math.max(0, Math.min(2, Math.round(a.lv)));
        if (lv !== S.lv || (a.text || '') !== S.text) S.pruefen = true;
        S.lv = lv;
        S.text = a.text || '';
      }
      if (moved) {
        stelle();
        S.pruefen = true;
        markDirty();
      }
      // a mere outline (a standing thing while it is dragged) shows nothing in the scene
      G.visible = !S.e.rand;
      if (!S.an) {
        S.an = true;
        seite().root.dataset.geist = '1';
        // the first look at once: its state and its heights
        if (S.e.art === 'bau' && !S.e.starr) lege();
        zustand();
        S.legen = S.pruefen = false;
        S.acc = 0;
      }
      if (neu) farbe();
      if (!off) off = KERN.tick(takt, 'gg/gg_geist');
      return true;
    } catch (e) {
      if (!S.fehler) {
        S.fehler = String((e && e.stack) || e);
        console.warn('GGGEIST', e);
      }
      return false;
    }
  }
  function weg() {
    if (!S.an) return;
    S.an = false;
    if (G) G.visible = false;
    if (D) {
      D.root.dataset.geist = '';
      for (const [el, k] of [
        [D.u, 'd:u'],
        [D.f, 'd:f'],
        [D.kr, 'd:kr'],
      ])
        setze(el, k, '');
      setze(D.schild, 'h:schild', true);
    }
    if (off) off();
    off = null;
    markDirty();
  }
  // everything back: geometries, the store's shares, materials, the group, the page's layer
  function frei() {
    weg();
    for (const E of CACHE.values()) gib(E);
    CACHE.clear();
    S.e = null;
    S.k = '';
    if (G) {
      scene.remove(G);
      G = null;
    }
    if (MT) {
      MT.tief.dispose();
      for (const m of MT.haut) m.dispose();
      MT = null;
    }
    if (BLOCK) {
      BLOCK.dispose();
      BLOCK = null;
    }
    if (D) {
      D.root.remove();
      D = null;
    }
    FREI = null;
  }
  return {
    S,
    zeige,
    weg,
    frei,
    seite,
    bild,
    raum,
    spur,
    fuss,
    teileVon,
    get an() {
      return S.an;
    },
    get gruppe() {
      return G;
    },
    // the preview's materials (depth pass, then fits / hint / not allowed) – for the tests: they must reuse the garden's programs
    get mats() {
      return MT ? [MT.tief, ...MT.haut] : [];
    },
  };
})();
window.GGGEIST = GGGEIST;
