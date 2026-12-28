// ===================== planer „Ideen“: one thing in the colours of a picture (GGTON) =====================
// The sofa taken over from a picture has the picture's sage-green cushions and its grey timber, not the catalogue's. A loose thing may carry up to three colours for that
// (gbau/gb_katalog.js opts, '8899aa' each): ts its cloth, ta the small cloths on it, th its timber. GGDINGE.farbwelt hands every mesh of a copy through here:
// - photographed and painted cloths and woods get a twin of their material whose colour makes the mean of the picture the wanted one; the weave, the grain, the shader
//   program stay as they are. What the picture's own dark wood cannot become (white, a paint) keeps its grain and loses only the photograph's colour;
// - plain-coloured parts share the palette of garden/garten_kit.js: the points of such a part move to the swatch of the new colour, only the uv is the mesh's own.
// Without colours a thing is what it always was. Nothing is drawn in addition and nothing compiled; what was made once is kept for every further copy.
//   GGTON.rolle(stuff)               't' cloth, 'h' timber, '' neither
//   GGTON.merke(id, stuff, geo)      (GGDINGE.baue) how much of a cloth a thing has: the largest is its main one
//   GGTON.mesh(m, id, o)             gives a mesh its colours, or takes them off again (o without any)
//   GGTON.traegt(id)                 → { stoff, holz }: what of a thing can be dyed (a panel asks before it offers colours)
import * as THREE from 'three';
import { PAL } from '../garden/garten_kit.js';
import { GBTON } from '../gbau/gb_ton.js';
import { GGDATEN } from './gg_dinge_daten.js';

export const GGTON = (() => {
  const L = s => new Set(s.split(' '));
  const TUCH = L(
    'leinen wolle wollhell flicken karo streifen frottee markise stoffhell stoffrot stoffblau stoffgruen leinensalbei leinenrost paspel sz_zelt sz_rost sz_senf sz_salbei sz_taube al_polster al_dach al_segel i_leinenweiss i_leinensenf i_leinenrost i_leinensalbei i_leinenblau i_wollhell i_wollbraun i_bettzeug i_bettzeugblau i_quilt i_wollplaid i_plaidtuch i_karotuch i_strick i_kelim i_rundgeflecht i_webtuch i_zelttuch i_vorhangleinen'
  );
  const HOLZ = L(
    'laerche eiche fichte hell diele esche hirn grau altholz weide korbweide lackpetrol al_salbei i_buche i_mahagoni i_schwarzholz i_weissholz i_holzsalbei i_weide'
  );
  // what lies on another thing: its cloth is one of the small ones
  const KLEIN = /^(sz-kissen|kissen|bodenkissen|sz-wolldecke|deckenstapel|sitzpuff)/;
  const rolle = m => (TUCH.has(m) ? 't' : HOLZ.has(m) ? 'h' : '');
  const { farbe, anstrich, LIN } = GBTON,
    hell = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  // ---- which cloth is a thing's main one ----
  const VIEL = new Map(); // thing → Map(cloth → how much of it)
  function merke(id, m, ge) {
    if (!TUCH.has(m)) return;
    ge.computeBoundingBox();
    const b = ge.boundingBox,
      x = b.max.x - b.min.x,
      y = b.max.y - b.min.y,
      z = b.max.z - b.min.z,
      e = VIEL.get(id) || VIEL.set(id, new Map()).get(id);
    e.set(m, (e.get(m) || 0) + x * y + y * z + z * x);
  }
  const haupt = id => {
    let bm = '',
      bv = 0;
    for (const [m, v] of VIEL.get(id) || []) if (v > bv) [bv, bm] = [v, m];
    return bm;
  };
  function traegt(id) {
    const d = GGDATEN.byId.get(id);
    if (!d || d.modell) return { stoff: false, holz: false };
    let M = [];
    try {
      M = GGDATEN.teile(id).map(p => rolle(p.m));
    } catch {
      /* (a thing made at run time names no parts) */
    }
    return { stoff: M.includes('t'), holz: M.includes('h') };
  }
  // the colour of a stuff in this thing, or −1: it stays
  function ziel(id, m, o) {
    const r = rolle(m);
    if (r === 'h') return farbe(o.th);
    if (r !== 't') return -1;
    const s = farbe(o.ts),
      a = farbe(o.ta);
    if (KLEIN.test(id)) return a >= 0 ? a : s;
    return m === haupt(id) ? s : a;
  }
  // ---- a picture whose coloured threads take one colour, each as light or dark as it was; the undyed ones stay ----
  function gewebe(t, n) {
    const a = t.image,
      c = document.createElement('canvas');
    c.width = a.width;
    c.height = a.height;
    const q = c.getContext('2d', { willReadFrequently: true });
    q.drawImage(a, 0, 0);
    const D = q.getImageData(0, 0, c.width, c.height),
      p = D.data,
      Z = anstrich(n),
      w = i => {
        const h = Math.max(p[i], p[i + 1], p[i + 2]),
          s = h ? (h - Math.min(p[i], p[i + 1], p[i + 2])) / h : 0;
        return Math.max(0, Math.min(1, (s - 0.16) / 0.2));
      };
    let Y = 0,
      W = 0;
    for (let i = 0; i < p.length; i += 4) {
      const v = w(i);
      W += v;
      Y += v * hell([LIN[p[i]], LIN[p[i + 1]], LIN[p[i + 2]]]);
    }
    Y = W ? Y / W : 0.3;
    const gam = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
    for (let i = 0; i < p.length; i += 4) {
      const v = w(i);
      if (!v) continue;
      const f = Math.max(0.45, Math.min(1.7, hell([LIN[p[i]], LIN[p[i + 1]], LIN[p[i + 2]]]) / Y));
      for (let k = 0; k < 3; k++) p[i + k] = p[i + k] * (1 - v) + gam(Z[k] * f) * v;
    }
    q.putImageData(D, 0, 0);
    const n2 = new THREE.CanvasTexture(c);
    n2.colorSpace = t.colorSpace;
    n2.wrapS = t.wrapS;
    n2.wrapT = t.wrapT;
    n2.repeat.copy(t.repeat);
    n2.anisotropy = t.anisotropy;
    return n2;
  }
  // ---- a material in another colour ----
  const TW = new Map();
  function zwilling(mt, st, n) {
    const B = [(st.c >> 16) & 255, (st.c >> 8) & 255, st.c & 255],
      h = Math.max(...B);
    // (a striped cloth: only its stripes)
    if (!st.bild || st.bild === 'geflecht' || (h - Math.min(...B)) / h < 0.24 || !mt.map || !(mt.map.image && mt.map.image.getContext)) return GBTON.zwilling(mt, n, st.c); // prettier-ignore
    const key = mt.uuid + '|' + n;
    let c = TW.get(key);
    if (c) return c;
    c = GBTON.kopie(mt);
    c.map = gewebe(mt.map, n);
    TW.set(key, c);
    return c;
  }
  // ---- plain-coloured parts: the same points, other swatches ----
  const GEO = new Map(),
    col = new THREE.Color();
  function gefaerbt(ge, id, o) {
    const L = ge.userData.stoffe,
      Z = L.map(([m]) => ziel(id, m, o));
    if (Z.every(z => z < 0)) return ge;
    const key = ge.uuid + '|' + Z.join();
    let g2 = GEO.get(key);
    if (g2) return g2;
    const uv = ge.attributes.uv.clone();
    let i = 0;
    L.forEach(([m, n], j) => {
      const st = GGDATEN.STOFF[m],
        t =
          Z[j] >= 0 && PAL.uv({ color: col.setRGB(...anstrich(Z[j])), roughness: st.r ?? 0.85, metalness: st.me || 0 });
      if (t) for (let k = i; k < i + n; k++) uv.setXY(k, t[0], t[1]);
      i += n;
    });
    g2 = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(ge.attributes)) g2.setAttribute(n, n === 'uv' ? uv : a);
    g2.setIndex(ge.index);
    g2.boundingSphere = ge.boundingSphere;
    g2.userData = { stoffe: L, ur: ge };
    GEO.set(key, g2);
    return g2;
  }
  // ---- a mesh of a copy (GGDINGE.farbwelt has just given it its own material back, or that of the room's colours) ----
  const UR = new WeakMap(); // the geometry a mesh came with
  function mesh(m, id, o) {
    const ge = UR.get(m) || m.geometry,
      L = ge.userData.stoffe;
    if (!L) return false;
    if (ge.userData.palette) {
      const g2 = gefaerbt(ge, id, o);
      if (g2 === m.geometry) return false;
      UR.set(m, ge);
      m.geometry = g2;
      return true;
    }
    // (one picture for several stuffs: only where all of them take the same colour)
    const n = ziel(id, L[0][0], o);
    if (n < 0 || L.some(e => ziel(id, e[0], o) !== n)) return false;
    m.material = zwilling(m.material, GGDATEN.STOFF[L[0][0]], n);
    return true;
  }
  return { rolle, merke, haupt, mesh, traegt, farbe, S: { TW, GEO } };
})();
