// ===================== planer: the greenhouse of old windows, in the garden (IDALTGLAS) =====================
// What a picture of such a house leads to: this very kind of house, in the colours of the picture, and not a greenhouse out of a catalogue. A thing like any other one (id_eigen.js), but
// its name says all there is to it – size, the colour of timber and paint, what grows in it –, so it stands on every device as it is, in a link and in a file too.
//   IDALTGLAS.id({ hoehe, holz, lack, inhalt })   → 'eigen-h…', a thing's id       holz, lack: '8c7b64' or '' as in the picture it was built after       inhalt: 's' succulents, 'k' herbs, '0' nothing
//   IDALTGLAS.aus(I)                              → what the idea says of it: { holz, lack, inhalt }
//   IDALTGLAS.NAME, .BILD                         what it is called, a small picture of it
//   await IDALTGLAS.probe(id, stoff)              → { G, mass }: its body for a stage beside the garden, of that stage's materials (BAUBUEHNE.stoff), or null
// Its shape is worked out beside the page (id_altglas.js in grund/lazy/altglas.js), its surfaces are pictures in planer/blick/stoff/, fetched with the first one.
import * as THREE from 'three';
import { ANISO, plain } from '../../core/assets.js';
import { BASE } from '../../core/head.js';
import { IDEIGEN } from './id_eigen.js';
import { IDFORM } from './id_form.js';
import { IDORT } from './id_ort.js';
export const IDALTGLAS = (() => {
  const NR = 'glas',
    MASS = [2.12, 2.29, 1.85], // (as in id_altglas.js, which stays out of the page)
    NAME = 'Gewächshaus aus alten Fenstern',
    ort = n => IDORT.zu('blick/stoff/' + n + '.webp'),
    S = { w: null, nr: 0, offen: new Map(), stoffe: null, fertig: new Map(), fehler: '' };
  // ---------------- its name ----------------
  const farbe = f => (/^[0-9a-f]{6}$/.test(f || '') ? f : '');
  function id({ hoehe = MASS[1], holz = '', lack = '', inhalt = 's' } = {}) {
    const f = Math.min(1.35, Math.max(0.85, hoehe / MASS[1])),
      mehr = (farbe(lack) || '000000') + (farbe(holz) ? '1' : '0') + (farbe(lack) ? '1' : '0') + (/^[sk0]$/.test(inhalt) ? inhalt : 's') + '000'; // prettier-ignore
    return IDFORM.kurz({ art: 'haus', mass: MASS.map(v => v * f), farbe: farbe(holz) || '8c7b64', mehr, nr: NR });
  }
  const lies = q => {
    const m = q.mehr || '000000000000';
    return { w: q.mass[0], h: q.mass[1], d: q.mass[2], holz: m[6] === '1' ? q.farbe : '', lack: m[7] === '1' ? m.slice(0, 6) : '', inhalt: m[8] === 'k' || m[8] === '0' ? m[8] : 's' }; // prettier-ignore
  };
  const aus = I => ({ inhalt: (I.b.sukkulente || 0) < 0.35 && (I.b.kraeuter || 0) >= 0.5 ? 'k' : 's' });
  // ---------------- its shape, beside the page ----------------
  function arbeite(q) {
    if (!S.w) {
      S.w = new Worker(new URL('lazy/altglas.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      S.w.onmessage = ({ data }) => {
        const o = S.offen.get(data.nr);
        S.offen.delete(data.nr);
        if (o) o(data.L);
      };
      S.w.onerror = e => {
        S.fehler = e.message || 'Arbeiter';
        for (const o of S.offen.values()) o(null);
        S.offen.clear();
        S.w = null;
      };
    }
    return new Promise(gut => {
      const nr = ++S.nr;
      S.offen.set(nr, gut);
      S.w.postMessage({ ...q, nr });
    });
  }
  // ---------------- its surfaces ----------------
  const bild = (n, farbig) =>
    new Promise(gut =>
      new THREE.TextureLoader().load(
        ort(n),
        t => {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = ANISO;
          if (farbig) t.colorSpace = THREE.SRGBColorSpace;
          gut(t);
        },
        undefined,
        () => gut(null)
      )
    );
  async function stoffe() {
    const [holz, holzN, lack, lackN, ton, tonN, kies, kiesN] = await Promise.all(['holz', 'holz_n', 'lack', 'lack_n', 'ton', 'ton_n', 'kies', 'kies_n'].map((n, i) => bild(n, i % 2 === 0))), // prettier-ignore
      M = (r, map, normalMap, ns, o) => {
        const m = plain({ vertexColors: true, roughness: r, ...(map ? { map } : {}), ...(normalMap ? { normalMap } : {}), ...o }); // prettier-ignore
        if (normalMap) m.normalScale.set(ns, ns);
        m.name = 'altglas';
        return m;
      },
      G = (color, opacity, roughness) => {
        const m = plain({ color, transparent: true, opacity, roughness, side: THREE.DoubleSide, depthWrite: false });
        m.name = 'altglas-scheibe';
        return m;
      };
    return {
      holz: M(0.9, holz, holzN, 1.1),
      lack: M(0.78, lack, lackN, 0.7),
      ton: M(0.86, ton, tonN, 0.38),
      kies: M(0.95, kies, kiesN, 1),
      eisen: M(0.75),
      blatt: M(0.52, null, null, 1, { side: THREE.DoubleSide }),
      glas: G(0xcfdcd4, 0.24, 0.08),
      dachglas: G(0xe6efec, 0.26, 0.12),
    };
  }
  // ---------------- the body ----------------
  // (the last few stay: a copy, or the same one in the hand and in the garden, is there at once)
  function form(q) {
    const k = JSON.stringify(q);
    if (!S.fertig.has(k)) {
      if (S.fertig.size > 5) S.fertig.delete(S.fertig.keys().next().value);
      S.fertig.set(k, arbeite(q).then(L => (L ? L.map(netz) : (S.fertig.delete(k), null)))); // prettier-ignore
    }
    return S.fertig.get(k);
  }
  function netz(t) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(t.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(t.far, 3));
    g.setIndex(new THREE.BufferAttribute(t.idx, 1));
    return [t.name, g];
  }
  async function baue(q) {
    const [L, M] = await Promise.all([form(lies(q)), (S.stoffe = S.stoffe || stoffe())]);
    if (!L) return null;
    const G = new THREE.Group();
    for (const [n, g] of L) if (g.index.count && M[n]) G.add(new THREE.Mesh(g, M[n]));
    return G;
  }
  // … and for a stage beside the garden, which has a light of its own (bau_buehne.js stoff)
  async function probe(id, stoff) {
    const q = IDFORM.lies(id),
      G = await baue(q),
      M = new Map();
    if (!G) return null;
    for (const e of G.children) {
      const { map, normalMap, vertexColors, color, roughness, transparent, opacity, side, depthWrite } = e.material;
      if (!M.has(e.material)) M.set(e.material, stoff({ ...(map && { map }), ...(normalMap && { normalMap }), vertexColors, color, roughness, transparent, opacity, side, depthWrite })); // prettier-ignore
      e.material = M.get(e.material);
    }
    return { G, mass: q.mass };
  }
  IDEIGEN.S.haus = { [NR]: { name: NAME, text: 'Fünfeckig, aus alten Fenstern und Balken, vorn offen, mit drei Borden voller Töpfe. Gebaut nach einem Bild, in seinen Farben.', baue, mass: MASS } }; // prettier-ignore
  return { S, id, lies, aus, probe, NAME, MASS, NR, BILD: ort('altglas') };
})();
