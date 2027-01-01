// ===================== planer: the surfaces of a built thing (BAUSTOFF) =====================
// What the materials of a plan (bau_plan.js) look like in the garden. Timber, paint, clay and gravel are photographs (planer/blick/stoff/, as the greenhouse of old windows has them), put into the
// colour the plan names; bricks, boards, tiles, sheet, cloth, wicker, rust and stone were drawn out of numbers (bau_bild.js, beside the page); glass and water are clear.
//   await BAUSTOFF.netze({ L, B, plan }, make) → a THREE.Group      L: the bodies (bau_form.js), B: the drawn surfaces by the name of their material      make: how a material is made, by
//     itself the garden's own way (core/assets.js plain)
import * as THREE from 'three';
import { ANISO, plain } from '../../core/assets.js';
import { IDORT } from './id_ort.js';
export const BAUSTOFF = (() => {
  const S = { bilder: new Map() },
    ort = n => IDORT.zu('blick/stoff/' + n + '.webp'),
    // the photographs: how many metres they show, their mean colour
    FOTO = {
      wood: { n: 'holz', m: [1, 1], mittel: 0xa89a86, rau: 0.9, relief: 1.1 },
      paint: { n: 'lack', m: [0.62, 1.1], mittel: 0xccd0bf, rau: 0.74, relief: 0.6 },
      clay: { n: 'ton', m: [0.5, 0.5], mittel: 0xd2d0cb, rau: 0.86, relief: 0.38 },
      gravel: { n: 'kies', m: [0.5, 0.5], mittel: 0xb9b2a6, rau: 0.95, relief: 1 },
    },
    // a photograph shows colours in the light, a material is given them without it
    LICHT = 0.86;
  const lin = h => new THREE.Color().setHex(typeof h === 'string' ? parseInt(h, 16) : h, THREE.SRGBColorSpace);
  // … and a dark one half as much again: between the light and the screen a picture loses most at its dark end, and the dark grey of a plan stood in the sun a fifth too dark, in the shade black.
  // (of stripes and checks the lightest colour counts)
  const licht = q => {
    const hell = Math.max(...[q.color, q.color2, ...(q.bands || []).map(b => b[0])].filter(Boolean).map(h => lin(h)).map(c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b)), // prettier-ignore
      t = Math.min(1, Math.max(0, (hell - 0.04) / 0.2));
    return LICHT * (1.5 - 0.5 * t * t * (3 - 2 * t));
  };
  function foto(n, farbig) {
    const k = n + farbig;
    if (!S.bilder.has(k))
      S.bilder.set(
        k,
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
        )
      );
    return S.bilder.get(k);
  }
  // the photograph shows paint that is flaking off. Where a plan says it is better kept, only the middles of the bare places stay, or none of them: the rest is paint, and lies flat
  const LACK = [211, 218, 205];
  function gepflegt(worn) {
    const k = worn < 0.12 ? 0 : worn < 0.28 ? 0.9 : worn < 0.44 ? 0.81 : 0.7;
    if (!S.bilder.has('lack:' + k))
      S.bilder.set(
        'lack:' + k,
        Promise.all([foto('lack', true), foto('lack_n', false)]).then(T => {
          if (!T[0] || !T[1]) return T;
          const [b, h] = [T[0].image.width, T[0].image.height],
            [f, n] = T.map(t => {
              const c = document.createElement('canvas'),
                g = c.getContext('2d', { willReadFrequently: true });
              c.width = b;
              c.height = h;
              g.drawImage(t.image, 0, 0, b, h);
              return { c, g, d: g.getImageData(0, 0, b, h) };
            }),
            N = b * h,
            kahl = new Float32Array(N),
            zwei = new Float32Array(N),
            r = 9;
          for (let i = 0; i < N; i++) kahl[i] = Math.min(1, Math.max(0, (LACK[0] - f.d.data[i * 4] - 28) / 40));
          // (the mean of its surroundings, over the edges of the picture)
          for (const [von, nach, lang, quer, s, z] of [
            [kahl, zwei, b, h, 1, b],
            [zwei, kahl, h, b, b, 1],
          ])
            for (let q = 0; q < quer; q++) {
              let u = 0;
              const ort = i => q * z + ((i + lang) % lang) * s;
              for (let i = -r; i <= r; i++) u += von[ort(i)];
              for (let i = 0; i < lang; i++)
                ((nach[ort(i)] = u / (2 * r + 1)), (u += von[ort(i + r + 1)] - von[ort(i - r)]));
            }
          const summe = [0, 0, 0];
          for (let i = 0; i < N; i++) {
            const v = k ? Math.min(1, Math.max(0, (kahl[i] - k) / 0.09)) : 0,
              o = i * 4;
            for (let e = 0; e < 3; e++) {
              const a = f.d.data[o + e],
                // (the fine grain of the brush stays everywhere)
                rein = LACK[e] + Math.max(-14, Math.min(8, (a - LACK[e]) * 0.35));
              f.d.data[o + e] = rein + (a - rein) * v;
              summe[e] += (f.d.data[o + e] / 255) ** 2.2;
              if (e < 2) n.d.data[o + e] = 128 + (n.d.data[o + e] - 128) * (0.3 + 0.7 * v);
            }
          }
          const aus = [f, n].map((q, i) => {
            q.g.putImageData(q.d, 0, 0);
            const t = T[i].clone();
            t.image = q.c;
            t.source = new THREE.Source(q.c);
            t.needsUpdate = true;
            return t;
          });
          aus.mittel = new THREE.Color().setRGB(...summe.map(v => v / N));
          return aus;
        })
      );
    return S.bilder.get('lack:' + k);
  }
  // the photograph shows timber that has stood outside for years: spots, patches, light lying on it. What is newer shows its grain and little else: whatever is broader than that is taken back
  function gehobelt(worn) {
    const k = worn < 0.12 ? 0.95 : worn < 0.36 ? 0.8 : 0.45;
    if (!S.bilder.has('holz:' + k))
      S.bilder.set(
        'holz:' + k,
        Promise.all([foto('holz', true), foto('holz_n', false)]).then(T => {
          if (!T[0]) return T;
          const c = document.createElement('canvas'),
            g = c.getContext('2d', { willReadFrequently: true }),
            [b, h] = [(c.width = T[0].image.width), (c.height = T[0].image.height)],
            N = b * h;
          g.drawImage(T[0].image, 0, 0, b, h);
          const D = g.getImageData(0, 0, b, h),
            hell = new Float32Array(N),
            zaehlt = new Float32Array(N),
            zwei = new Float32Array(N),
            r = Math.max(2, Math.round(b * 0.009));
          let summe = 0,
            viele = 0;
          for (let i = 0; i < N; i++) {
            const l = (D.data[i * 4] * 0.3 + D.data[i * 4 + 1] * 0.59 + D.data[i * 4 + 2] * 0.11) / 255;
            // (the joints between the boards do not count)
            if (l < 0.34) continue;
            zaehlt[i] = 1;
            hell[i] = l;
            summe += l;
            viele++;
          }
          // the mean of its surroundings, three times over, across the edges of the picture
          for (const F of [hell, zaehlt])
            for (let mal = 0; mal < 6; mal++) {
              const [von, nach, lang, quer, s, z] = mal % 2 ? [zwei, F, h, b, b, 1] : [F, zwei, b, h, 1, b]; // prettier-ignore
              for (let q = 0; q < quer; q++) {
                let u = 0;
                const ort = i => q * z + ((i + lang) % lang) * s;
                for (let i = -r; i <= r; i++) u += von[ort(i)];
                for (let i = 0; i < lang; i++) {
                  nach[ort(i)] = u / (2 * r + 1);
                  u += von[ort(i + r + 1)] - von[ort(i - r)];
                }
              }
            }
          const mitte = summe / viele,
            ton = [0, 0, 0];
          for (let i = 0; i < N; i++) {
            const f = zaehlt[i] > 0.02 ? Math.min(1.9, Math.max(0.6, mitte / (hell[i] / zaehlt[i]))) ** k : 1;
            for (let e = 0; e < 3; e++) ton[e] += ((D.data[i * 4 + e] = D.data[i * 4 + e] * f) / 255) ** 2.2;
          }
          g.putImageData(D, 0, 0);
          const t = T[0].clone();
          t.image = c;
          t.source = new THREE.Source(c);
          t.needsUpdate = true;
          const aus = [t, T[1]];
          aus.mittel = new THREE.Color().setRGB(...ton.map(v => v / N));
          return aus;
        })
      );
    return S.bilder.get('holz:' + k);
  }
  function gemalt(B, feld, farbig) {
    // (the garden and the stage show the same picture)
    const da = (B.fertig = B.fertig || {});
    if (da[feld]) return da[feld];
    const t = (da[feld] = new THREE.DataTexture(B[feld], B.b, B.h, THREE.RGBAFormat));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = ANISO;
    if (farbig) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }
  async function stoff(name, q, B, plain) {
    const gloss = q.gloss ?? 0;
    let m;
    if (name === '·') {
      m = plain({ vertexColors: true, roughness: 0.56, side: THREE.DoubleSide });
    } else if (q.kind === 'glass') {
      m = plain({
        transparent: true,
        opacity: 1 - 0.86 * (q.clear ?? 0.85),
        roughness: 0.07,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      m.color.copy(lin(q.color));
    } else if (q.kind === 'glow' && q.color2) {
      // (a fire: nothing but light, each point with the colour bau_form.js gave it)
      m = new THREE.MeshBasicMaterial({ vertexColors: true });
    } else if (q.kind === 'glow') {
      // (a flame, a lamp that is lit, embers: as bright by day as a lamp is by day, and it stays so when it gets dark)
      m = plain({ roughness: 0.6 });
      m.color.copy(lin(q.color)).multiplyScalar(0.35);
      m.emissive.copy(lin(q.color));
      m.emissiveIntensity = 0.9 + 1.2 * gloss;
    } else if (q.kind === 'water') {
      m = plain({ transparent: true, opacity: 0.8, roughness: 0.05 });
      m.color.copy(lin(q.color)).multiplyScalar(0.55);
    } else if (B) {
      const k = [1 / B.tile[0], 1 / B.tile[1]];
      m = plain({ vertexColors: true, map: gemalt(B, 'farbe', true), normalMap: gemalt(B, 'normal', false), roughness: B.rau, metalness: B.metall || 0 }); // prettier-ignore
      for (const t of [m.map, m.normalMap]) t.repeat.set(...k);
      m.color.setScalar(licht(q));
    } else if (FOTO[q.kind]) {
      const F = FOTO[q.kind],
        // (as bau_bild.js lack: paint of which nothing is said is whole)
        ab = q.worn ?? (q.kind === 'paint' ? 0 : 0.3),
        T = await (q.kind === 'paint' && ab < 0.6
          ? gepflegt(ab)
          : q.kind === 'wood' && ab < 0.55
            ? gehobelt(ab)
            : Promise.all([foto(F.n, true), foto(F.n + '_n', false)])),
        [map, normalMap] = T.map(t => {
          if (!t) return null;
          const c = t.clone();
          c.repeat.set(1 / F.m[0], 1 / F.m[1]);
          return c;
        });
      m = plain({ vertexColors: true, roughness: Math.max(0.2, F.rau - 0.55 * gloss), ...(map ? { map } : {}), ...(normalMap ? { normalMap } : {}) }); // prettier-ignore
      if (normalMap) m.normalScale.setScalar(F.relief * (0.5 + (q.worn ?? 0.5)));
      const a = lin(q.color),
        b = map ? T.mittel || lin(F.mittel) : new THREE.Color(1, 1, 1);
      m.color.setRGB(...['r', 'g', 'b'].map(c => Math.min(1.25, a[c] / b[c]) * licht(q)));
    } else {
      m = plain({ vertexColors: true, roughness: Math.max(0.15, (q.kind === 'leaves' ? 0.75 : 0.62) - 0.45 * gloss) });
      m.color.copy(lin(q.color)).multiplyScalar(licht(q));
    }
    m.name = 'bau-' + (q ? q.kind : 'blatt');
    return m;
  }
  async function netze({ L, B = {}, plan, mats = {} }, mache = plain) {
    const G = new THREE.Group(),
      // (the leaf of a door is a body of its own and made of the same)
      da = new Map(),
      je = k => da.get(k) || da.set(k, stoff(k, mats[k] || plan.mats[k] || { kind: 'leaves', color: '5c7c46' }, B[k], mache)).get(k), // prettier-ignore
      M = await Promise.all(L.map(t => je(t.mat)));
    L.forEach((t, i) => {
      if (!t.idx.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(t.uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(t.far, 3));
      g.setIndex(new THREE.BufferAttribute(t.idx, 1));
      // (which piece of the plan is where in it: bau_film.js)
      if (t.st) g.userData.st = t.st;
      const n = new THREE.Mesh(g, M[i]);
      if (M[i].transparent) n.renderOrder = 2;
      if (t.teil) n.userData.blatt = t.teil; // (the leaf of a door: id_eigen.js hangs it on its hinge)
      G.add(n);
    });
    return G;
  }
  return { S, netze, stoff };
})();
