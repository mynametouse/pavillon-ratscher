// ===================== garten-jahr: the village's trees wear the season (DORFJAHR) =====================
// Falko, 15.12.2026: „Sieht nicht echt genug aus“. Since V21a the garden's own trees follow the game's date (garden/laub_jahr.js);
// the village's trees around it (world/ratscher.js: every crown measured from the air, drawn with the tree kit's oakA, ash, oakB,
// aspen and pine) wore June all year – in January the garden stood bare before a green row of trees, in October nothing turned.
// The kit is shared (leaf material, pictures, leaf cards: the garden, the planner's plants, the towns draw with them), and
// world/ratscher.js is not changed. Only the village's own meshes are set, whenever LAUBJAHR applies a day (once a game day, and
// when the date jumps):
//   near (RATSCHER.mid, the 3D crowns within 100 m)
//       the colour       each tree's instance colour as built times the season's factor – each tree a few days ahead or behind
//                        of its kind (by where it stands), so a row of trees is never of one colour
//       how many leaves  the leaf meshes get a twin of their cards (the same vertices, an index of its own in a shuffled order –
//                        LAUBJAHR.zwillingNeu) and the first share of it is drawn; bare: the meshes leave the picture altogether
//                        (a layer no camera draws – no empty draw call), bark and boughs stand as built
//   far (RATSCHER.trees, crossed cards with one picture per kind from the village's atlas)
//       a card is bark and leaves in one picture – a tint would colour the trunk, and no colour makes a crown bare. So the pictures
//       are drawn again for the day, as world/ratscher.js drew them at load (the kit's own trees, the same two materials in the
//       same light: no new shader program), into an atlas of this module's own with the same columns: bark as it is, then the
//       day's share of the leaves in the day's colour. A bare crown is bark and boughs under a thin grey-brown veil of twigs (a
//       fifth of the leaf cards in the colour of twigs – what a bare crown is from 200 m). The cards' material shows this atlas
//       instead of its own while the village is not in summer; in summer the built atlas is back, untouched.
//       The material is the village's, and others draw their far trees with it (Suhl, the border zone, the future world): they
//       follow the same date. A world that dresses it itself (the border flashback's November: its colour and alpha test) keeps the
//       built atlas – its look stays as it was made.
// The days: the village's four broadleaf looks stand for what grows there (LAUBREIN.DORF) – lime and maple turn first, ash drops
// green, oak comes last, birch and the fruit trees are the first green of April. The pines stay as they are.
// Also here since garten-jahr, as V21c made it: a quarter of the village's broadleaf trees are the kit's aspen with its yellow autumn
// twig – its 3D crowns are tinted to summer green (in October the tint fades: the twig is its own autumn), its far cards are drawn
// with the pictures of the other broadleaf kinds.
// `?nolaubjahr` leaves the village as it was built (nothing here runs); `?nodorfjahr` keeps V21c only (to compare).
//   DORFJAHR.jetzt()   { doy, nah: { kind: { phase, sichtbar, anteil, baeume, netze, karten: [[drawn, all] …], faktor, lage } },
//                        fern: { eigen: this module's atlas is shown, fremd: dressed by another world, gemalt: times drawn, px } }
//   DORFJAHR.espen()   V21c's record (LAUBJAHR.dorf())
import * as THREE from 'three';
import { QS, R } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GI, markDirty, SV } from '../core/assets.js';
import { TREES } from './trees.js';
import { BAUMKARTE } from './baum_karte.js'; // v25-blick
import { BAUMLICHT } from './baum_licht.js';
import { LAUBREIN } from './laub_jahr_rein.js';
import { LAUBJAHR } from './laub_jahr.js';
export const DORFJAHR = (() => {
  const NUR_ESPEN = QS.has('nodorfjahr'),
    // the village's kinds in the order of its atlas (world/ratscher.js TK)
    TK = ['oakA', 'ash', 'oakB', 'aspen', 'pine'],
    STREU = 6, // days a tree is ahead or behind of its kind
    ZELLE = 384, // a kind's cell in this module's atlas (px): 1920 x 384 – with its mip levels 4 MB (v25-blick; 192: a wood of soft blots)
    WEISS = [1, 1, 1];
  // near: kind → { art, K, tage: its days, komp: the yellow twig's tint | null, farben: [{ attr, base, vor: days ahead per tree }],
  //                zw: leaf cards → their twin, geos, netze, key, f }
  const NAH = new Map(),
    GESEHEN = new WeakSet(),
    FARB = new Set(),
    ESP = { nah: 0, fern: 0, art: null, nadel: null, ersatz: null, komp: undefined },
    FERN = {
      mat: null,
      map0: null,
      rt: null,
      at0: 0,
      c0: [1, 1, 1],
      fremd: false,
      key: '',
      sz: null,
      gemalt: 0,
      gezeigt: 0,
      fehler: '',
    },
    M4 = new THREE.Matrix4(),
    CLR = new THREE.Color(),
    LIND = { da: false, base: null, f: null }; // the Dorflinde (world/village_props.js): its own leaf material and crown meshes
  let N = -1,
    DOY = null;
  const hash = (x, z) => {
    const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  const aus = () => 1 << ((window.CULL && Number.isFinite(window.CULL.BIT) && window.CULL.BIT) || 29);
  // the tint that turns the kit's yellow aspen twig green (null: its picture is not the yellow one)
  function espenTon() {
    if (ESP.komp !== undefined) return ESP.komp;
    const K = TREES.aspen,
      B = K && K.leaf && LAUBJAHR.gelbesBild(K.leaf) ? LAUBJAHR.bildMittel(K.leaf.map, K.leaf.color) : null; // natur-baeume: as the tint shows it
    ESP.komp = B ? B.roh.map((v, i) => THREE.MathUtils.clamp(B.gruen[i] / Math.max(0.004, v), 0.05, 2.6)) : null;
    return ESP.komp;
  }
  // a 3D crown mesh of the village taken into its kind
  function nimm(k, im) {
    let A = NAH.get(k);
    if (!A) {
      A = {
        art: k,
        K: TREES[k],
        tage: LAUBREIN.DORF[k] || LAUBREIN.ARTEN[k] || {},
        komp: k === 'aspen' ? espenTon() : null,
        farben: [],
        zw: new Map(),
        geos: [],
        netze: [],
        key: '',
        f: WEISS,
      };
      NAH.set(k, A);
    }
    if (!NUR_ESPEN) {
      let t = A.zw.get(im.geometry);
      if (t === undefined) {
        t = LAUBJAHR.zwillingNeu(im.geometry);
        A.zw.set(im.geometry, t);
        if (t) A.geos.push(t);
      }
      if (t) im.geometry = t;
      A.netze.push(im);
    }
    const c = im.instanceColor;
    if (c && !FARB.has(c)) {
      FARB.add(c);
      const vor = new Float32Array(c.count);
      for (let i = 0; i < c.count; i++) {
        im.getMatrixAt(i, M4);
        vor[i] = Math.round((hash(M4.elements[12], M4.elements[14]) * 2 - 1) * STREU);
      }
      A.farben.push({ attr: c, base: Float32Array.from(c.array), vor });
      if (k === 'aspen' && A.komp) ESP.nah += c.count;
    }
  }
  // V21c: the far cards of the aspen's kind get the picture of another broadleaf kind (not the pine's) – each mesh once
  function espenFern(Rr) {
    const K = TREES.aspen;
    if (!K || !espenTon()) return false;
    // the aspen's and the pine's numbers among the village's kinds: those of a tree whose 3D bark is the kind's
    if (ESP.art == null) {
      const nr = (Kx, sonst) => {
        const r =
          Kx && (Rr.treeRecs || []).find(t => t.inst && t.inst[0] && t.inst[0][0] && t.inst[0][0].material === Kx.bark);
        return r ? r.kind : sonst;
      };
      ESP.art = nr(K, 3);
      ESP.nadel = nr(TREES.pine, 4);
    }
    let neu = false;
    for (const im of Rr.trees) {
      const k = im.isInstancedMesh && im.geometry ? im.geometry.attributes.aKind : null;
      if (!k || GESEHEN.has(im)) continue;
      GESEHEN.add(im);
      if (!ESP.ersatz) {
        const da = new Set();
        for (const q of Rr.trees) {
          const kq = q.geometry && q.geometry.attributes.aKind;
          if (kq) for (let i = 0; i < kq.count; i++) da.add(Math.round(kq.getX(i)));
        }
        ESP.ersatz = [...da].filter(v => v !== ESP.art && v !== ESP.nadel).sort((x, y) => x - y);
      }
      if (!ESP.ersatz.length) continue;
      let m = 0;
      for (let i = 0; i < k.count; i++) {
        if (Math.round(k.getX(i)) !== ESP.art) continue;
        k.setX(i, ESP.ersatz[(i * 7 + 3) % ESP.ersatz.length]);
        m++;
      }
      if (m) {
        k.needsUpdate = true;
        ESP.fern += m;
        neu = true;
      }
    }
    return neu;
  }
  // what the village has built: looked at again when there is more of it → true when something new was taken
  function schau() {
    const Rr = window.RATSCHER;
    if (!Rr || !Array.isArray(Rr.mid) || !Array.isArray(Rr.trees)) return false;
    const n = Rr.mid.length + Rr.trees.length;
    if (n === N) return false;
    N = n;
    let neu = false;
    for (const im of Rr.mid) {
      if (!im || !im.isInstancedMesh || GESEHEN.has(im)) continue;
      GESEHEN.add(im);
      const k = TK.find(q => q !== 'pine' && TREES[q] && TREES[q].leaf === im.material);
      if (!k) continue;
      nimm(k, im);
      neu = true;
    }
    if (espenFern(Rr)) neu = true;
    const im0 = Rr.trees[0],
      m = im0 && im0.material;
    if (m && m.map && !FERN.mat) {
      FERN.mat = m;
      FERN.map0 = m.map;
      FERN.at0 = m.alphaTest;
      FERN.c0 = [m.color.r, m.color.g, m.color.b];
      neu = true;
    }
    return neu;
  }
  // ---------------------------------------------------------------- near: the 3D crowns ----------------------------------------------
  function setzeNah(d) {
    let neu = false;
    const AUSL = aus();
    for (const A of NAH.values()) {
      const Z = LAUBREIN.zustand(NUR_ESPEN ? 172 : d, A.tage),
        dd = NUR_ESPEN ? 172 : d;
      // the colours: nothing to do for a bare crown, and deep in summer every day is the same
      const ruhig =
          LAUBREIN.eigen(dd, A.tage, STREU).phase === 'sommer' && LAUBREIN.eigen(dd, A.tage, -STREU).phase === 'sommer',
        key = !Z.sichtbar ? A.key : ruhig ? 'sommer' : 'tag' + dd;
      if (key !== A.key) {
        A.key = key;
        for (const { attr, base, vor } of A.farben) {
          const a = attr.array;
          for (let i = 0; i < attr.count; i++) {
            const f = LAUBREIN.faktor(ruhig ? Z : LAUBREIN.eigen(dd, A.tage, vor[i]), A.komp).f;
            a[i * 3] = base[i * 3] * f[0];
            a[i * 3 + 1] = base[i * 3 + 1] * f[1];
            a[i * 3 + 2] = base[i * 3 + 2] * f[2];
          }
          attr.needsUpdate = true;
        }
        neu = true;
      }
      A.f = LAUBREIN.faktor(Z, A.komp).f;
      A.Z = Z;
      // how many of the cards are drawn
      for (const g of A.geos) {
        const n = g.userData.laubKarten | 0,
          zahl = !Z.sichtbar ? 0 : Z.anteil >= 1 ? Infinity : Math.max(1, Math.round(n * Z.anteil)) * 6;
        if (g.drawRange.count !== zahl) {
          g.setDrawRange(0, zahl);
          neu = true;
        }
      }
      // bare: the leaf meshes are not drawn at all
      const lage = Z.sichtbar ? 1 : AUSL;
      for (const im of A.netze)
        if (im.layers.mask !== lage) {
          im.layers.mask = lage;
          neu = true;
        }
    }
    return neu;
  }
  // ---------------------------------------------------------------- the Dorflinde (world/village_props.js) ---------------------------------
  // its own tree (buildTreeKind, seed 1888) with its own leaf material (not a shared TREES[art] one): the crown wears the
  // season like the village's near trees - the aspen's time (LAUBREIN.DORF), the colour on its own material, bare in winter
  // (its crown meshes on the layer no camera draws, the trunk as built)
  function ladeLind() {
    const P = window.VPROPS;
    if (!P || !P.lindeMeshes || !P.lindeLeaf || LIND.da) return false;
    LIND.da = true;
    LIND.base = [P.lindeLeaf.color.r, P.lindeLeaf.color.g, P.lindeLeaf.color.b]; // the summer colour as built
    return true;
  }
  function setzeLinde(d) {
    if (!LIND.da) return false;
    const P = window.VPROPS,
      Z = LAUBREIN.zustand(NUR_ESPEN ? 172 : d, LAUBREIN.DORF.aspen);
    let neu = false;
    const f = LAUBREIN.faktor(Z, null).f;
    if (!LIND.f || LIND.f[0] !== f[0] || LIND.f[1] !== f[1] || LIND.f[2] !== f[2]) {
      LIND.f = f.slice();
      P.lindeLeaf.color.setRGB(LIND.base[0] * f[0], LIND.base[1] * f[1], LIND.base[2] * f[2]);
      neu = true;
    }
    const lage = Z.sichtbar ? 1 : aus();
    for (const m of P.lindeMeshes.slice(1))
      if (m.layers.mask !== lage) {
        m.layers.mask = lage;
        neu = true;
      }
    return neu;
  }
  // ---------------------------------------------------------------- far: the cards' pictures -----------------------------------------
  // per kind what its picture is drawn with – as treeAtlas() of world/ratscher.js frames it: the tree standing on the cell's bottom,
  // the cell as wide as the full tree (with its leaves) is high or wide
  function szenen() {
    if (FERN.sz) return FERN.sz;
    const Ks = TK.map(k => TREES[k]);
    if (Ks.some(K => !K || !K.bg || !K.lg || !K.bark || !K.leaf || !K.leaf.map || !K.leaf.map.image)) return null;
    FERN.sz = Ks.map((K, i) => {
      const laubig = TK[i] !== 'pine',
        zw = laubig ? LAUBJAHR.zwillingNeu(K.lg) : null,
        sc = new THREE.Scene(),
        licht = BAUMKARTE.licht(), // v25-blick: the village's own atlas is drawn under it too
        rinde = new THREE.Mesh(K.bg, K.bark),
        laub = new THREE.Mesh(zw || K.lg, K.leaf),
        bb = new THREE.Box3();
      sc.add(licht, rinde, laub);
      for (const g of [K.bg, K.lg]) {
        if (!g.boundingBox) g.computeBoundingBox();
        bb.union(g.boundingBox);
      }
      const sz = bb.getSize(new THREE.Vector3()),
        c = bb.getCenter(new THREE.Vector3()),
        hw = (Math.max(sz.x, sz.z) / 2) * 1.02,
        s = Math.max(hw * 2, sz.y * 1.02),
        cm = new THREE.OrthographicCamera(-s / 2, s / 2, s, 0, 0.1, 400);
      cm.position.set(c.x, bb.min.y, c.z + 150);
      cm.lookAt(c.x, bb.min.y, c.z);
      return { art: TK[i], K, sc, licht, rinde, laub, zw, cm, komp: TK[i] === 'aspen' ? espenTon() : null };
    });
    return FERN.sz;
  }
  // the veil of a bare crown: the leaves' own colour (picture × the kind's tint) turned to the grey-brown of twigs. v25-blick: reckoned when the picture is
  // drawn, from what the kind wears then – since natur-baeume that is a bare twig in winter (garden/laub_jahr.js), and the twig's brown times the factor that
  // turns a green leaf grey was lilac: a wood in bloom in December
  const alsZweig = K => !!(K && K.leaf.userData.korn && K.leaf.userData.korn.value === BAUMLICHT.KORN.reisig);
  function schleier(K) {
    const B = LAUBJAHR.bildMittel(K.leaf.map, K.leaf.color), // natur-baeume: as the tint shows it
      lc = K.leaf.color;
    return {
      f: B ? LAUBREIN.schleier([B.roh[0] * lc.r, B.roh[1] * lc.g, B.roh[2] * lc.b]) : WEISS,
      anteil: alsZweig(K) ? LAUBREIN.REISIG.zweige : LAUBREIN.REISIG.anteil,
    };
  }
  // the atlas of the day: Zs – the state of each kind (null: as built, the pine) → true when drawn
  function male(Zs) {
    const S = szenen(),
      W0 = FERN.map0.image ? FERN.map0.image.width : 0,
      H0 = FERN.map0.image ? FERN.map0.image.height : 0;
    // (the village's atlas must be what this draws again: one square cell per kind in a row)
    if (!S || !H0 || W0 !== H0 * TK.length) {
      FERN.fehler = 'atlas ' + W0 + 'x' + H0;
      return false;
    }
    const C = Math.min(ZELLE, H0);
    if (!FERN.rt) {
      FERN.rt = BAUMKARTE.ziel(C * TK.length, C);
      FERN.rt.texture.name = 'dorf_jahr atlas';
    }
    const rt = FERN.rt,
      sv = SV.on.value,
      gi = GI.on.value,
      pt = R.getRenderTarget(),
      pc = R.getClearColor(new THREE.Color()),
      pa = R.getClearAlpha(),
      ac = R.autoClear,
      // (snow and rime on the leaves are the weather's of the moment – the pictures stay for the day)
      WL = window.WXWIND && window.WXWIND.U && window.WXWIND.U.wxLW,
      wl = WL ? WL.value : 0;
    SV.on.value = 0;
    GI.on.value = 0;
    if (WL) WL.value = 0;
    try {
      R.setClearColor(BAUMKARTE.GRUND, 0);
      S.forEach((q, i) => {
        const Z = Zs[i];
        rt.viewport.set(i * C, 0, C, C);
        rt.scissor.set(i * C, 0, C, C);
        rt.scissorTest = true;
        // bark and boughs, as they are
        BAUMKARTE.faerbe(q.licht, WEISS);
        q.rinde.visible = true;
        q.laub.visible = false;
        R.autoClear = true;
        R.setRenderTarget(rt);
        R.render(q.sc, q.cm);
        // the leaves over them: the day's share in the day's colour; a bare crown: the veil of twigs
        let f = WEISS;
        if (Z && q.zw) {
          const kahl = Z.sichtbar ? null : schleier(q.K),
            anteil = kahl ? kahl.anteil : Z.anteil,
            n = q.zw.userData.laubKarten | 0;
          f = kahl ? kahl.f : LAUBREIN.faktor(Z, q.komp).f;
          q.zw.setDrawRange(0, anteil >= 1 ? Infinity : Math.max(1, Math.round(n * anteil)) * 6);
        }
        BAUMKARTE.faerbe(q.licht, f);
        q.rinde.visible = false;
        q.laub.visible = true;
        R.autoClear = false;
        R.setRenderTarget(rt);
        R.render(q.sc, q.cm);
      });
    } finally {
      rt.scissorTest = false;
      rt.viewport.set(0, 0, C * TK.length, C);
      R.autoClear = ac;
      R.setRenderTarget(pt);
      R.setClearColor(pc, pa);
      SV.on.value = sv;
      GI.on.value = gi;
      if (WL) WL.value = wl;
    }
    FERN.gemalt++;
    return true;
  }
  const fremdJetzt = m =>
    m.alphaTest !== FERN.at0 || m.color.r !== FERN.c0[0] || m.color.g !== FERN.c0[1] || m.color.b !== FERN.c0[2];
  function setzeFern(d) {
    const m = FERN.mat;
    if (!m || !FERN.map0 || NUR_ESPEN) return false;
    FERN.fremd = fremdJetzt(m);
    const Zs = TK.map(k => (k === 'pine' ? null : LAUBREIN.zustand(d, LAUBREIN.DORF[k] || {}))),
      sommer = Zs.every(Z => !Z || Z.phase === 'sommer');
    let will = FERN.map0;
    if (!FERN.fremd && !sommer) {
      const r = v => Math.round(v * 50),
        key = Zs.map((Z, i) =>
          !Z
            ? '-'
            : !Z.sichtbar
              ? 'kahl' + (alsZweig(TREES[TK[i]]) ? 'z' : '') // v25-blick: drawn again when the twigs' picture has come
              : [r(Z.anteil), r(Z.gelb), ...Z.farbe.map(r)].join(',')
        ).join('|');
      let ok = key === FERN.key;
      if (!ok) {
        try {
          ok = male(Zs);
        } catch (e) {
          FERN.fehler = String(e);
          ok = false;
        }
        if (ok) FERN.key = key;
      }
      if (ok) will = FERN.rt.texture;
    }
    if (m.map === will) return FERN.gemalt !== FERN.gezeigt && ((FERN.gezeigt = FERN.gemalt), true);
    m.map = will;
    FERN.gezeigt = FERN.gemalt;
    return true;
  }
  function setze(d) {
    DOY = d;
    schau();
    const l = ladeLind(),
      a = setzeNah(d),
      b = setzeFern(d),
      c = setzeLinde(d);
    return l || a || b || c;
  }
  LAUBJAHR.folge(setze);
  // (per frame only a look whether the village has built more or another world has taken or given back the cards' material)
  KERN.tick(() => {
    if (DOY == null) return;
    const m = FERN.mat;
    if (ladeLind() || schau() || (m && !NUR_ESPEN && fremdJetzt(m) !== FERN.fremd)) {
      setzeNah(DOY);
      setzeFern(DOY);
      setzeLinde(DOY);
      markDirty();
    }
  }, 'garden/dorf_jahr');
  const r3 = v => Math.round(v * 1000) / 1000;
  const jetzt = () => {
    const nah = {};
    for (const [k, A] of NAH) {
      const Z = A.Z || {};
      nah[k] = {
        phase: Z.phase || null,
        sichtbar: !!Z.sichtbar,
        anteil: r3(Z.anteil || 0),
        gelb: r3(Z.gelb || 0),
        faktor: A.f.map(r3),
        baeume: A.farben.reduce((n, s) => n + s.attr.count, 0),
        netze: A.netze.length,
        karten: A.geos.map(g => [
          Number.isFinite(g.drawRange.count) ? g.drawRange.count / 6 : g.userData.laubKarten,
          g.userData.laubKarten,
        ]),
        gezeichnet: A.netze.filter(im => im.layers.mask === 1).length,
        // the mean of what its trees wear now (the instance colours)
        farbe: (() => {
          const s = [0, 0, 0];
          let n = 0;
          for (const { attr } of A.farben)
            for (let i = 0; i < attr.count; i++) {
              s[0] += attr.array[i * 3];
              s[1] += attr.array[i * 3 + 1];
              s[2] += attr.array[i * 3 + 2];
              n++;
            }
          return s.map(v => r3(v / Math.max(1, n)));
        })(),
      };
    }
    const m = FERN.mat;
    return {
      doy: DOY,
      nurEspen: NUR_ESPEN,
      nah,
      fern: {
        da: !!m,
        eigen: !!(m && FERN.rt && m.map === FERN.rt.texture),
        gebaut: !!(m && m.map === FERN.map0),
        fremd: FERN.fremd,
        gemalt: FERN.gemalt,
        px: FERN.rt ? [FERN.rt.width, FERN.rt.height] : null,
        key: FERN.key,
        fehler: FERN.fehler,
      },
    };
  };
  // the mean colour of each kind's cell in this module's atlas (sRGB 0…255, the covered pixels) and the share covered (tests)
  function bild() {
    if (!FERN.rt) return null;
    const rt = FERN.rt,
      C = rt.height,
      buf = new Uint8Array(C * C * 4),
      out = {},
      // (v25-blick: the atlas is stored as sRGB – garden/baum_karte.js ziel; the mean is taken in linear light as before)
      lin = Float32Array.from(
        { length: 256 },
        (_, v) => (v <= 10 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4) * 255
      );
    TK.forEach((k, i) => {
      R.readRenderTargetPixels(rt, i * C, 0, C, C, buf);
      const s = [0, 0, 0];
      let n = 0;
      for (let p = 0; p < buf.length; p += 4) {
        if (buf[p + 3] < 128) continue;
        s[0] += lin[buf[p]];
        s[1] += lin[buf[p + 1]];
        s[2] += lin[buf[p + 2]];
        n++;
      }
      CLR.setRGB(
        s[0] / Math.max(1, n) / 255,
        s[1] / Math.max(1, n) / 255,
        s[2] / Math.max(1, n) / 255
      ).convertLinearToSRGB();
      out[k] = { farbe: [CLR.r, CLR.g, CLR.b].map(v => Math.round(v * 255)), deckung: r3(n / (C * C)) };
    });
    return out;
  }
  const espen = () => ({
    nah: ESP.nah,
    fern: ESP.fern,
    art: ESP.art,
    ersatz: ESP.ersatz ? ESP.ersatz.slice() : null,
    komp: ESP.komp ? ESP.komp.slice() : null,
  });
  return { jetzt, espen, bild, STREU };
})();
window.DORFJAHR = DORFJAHR;
