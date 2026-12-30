// ===================== feat/wetter: wet ground and roofs, snow lying on them (WXBODEN) =====================
// Rain darkens what it falls on and makes it glossy – asphalt most, soil and lawn less – and it stays so for a while after the rain (the
// wetness comes from the precipitation of the last hours, wetter/wetter.js). Only the materials' colour and roughness change (uniforms –
// no program is touched): the land of the 2.4 km square (world/ratscher.js 'geoterrain'), the far fields ('fields'), the tiles of the
// wider world ('welt-tile', also built later – looked for again while it is wet), bridge decks, the garden's ground (garden/env.js, its
// painted map), the lawn's grass tufts and the roofs (a little). The original values are kept and come back exactly when it dries.
// Snow lying (the snow depth of the data, a few centimetres cover it all): the same surfaces turn white – their own colour damped, a white
// that follows the light of the moment added as emission (grey under clouds, faint at night; walls, trees and grass stay as they are, as
// they do under a thin snow cover).
import * as THREE from 'three'; // feat/zukunft
import { markDirty } from '../core/assets.js';
import { scene } from '../core/head.js';
import { gpTex } from '../garden/env.js';
import { GBWEG3D } from '../gbau/gb_weg3d.js'; // v25-blick
const DRYC = new THREE.Color(0xb59a58); // feat/zukunft
export const WXBODEN = (() => {
  // ground material → { c: original colour, r: original roughness, k: how much it darkens, g: how glossy it gets }; materials that are
  // not ground are remembered as such (weakly: dropped zones are not held)
  const M = new Map(),
    NO = new WeakSet();
  const S = { dry: 0, wet: 0, shown: 0, snow: 0, snowShown: 0, frostShown: 0, lightShown: 1, scanT: 1e9, wege: 0 };
  function kind(m, o) {
    if (!m || !m.isMeshStandardMaterial) return null;
    // the lawn's grass tufts (garden/grass.js: instanced, thinned with distance): a little darker and glossier when wet, white under
    // snow and hoarfrost (frost whitens the blades first)
    if (o && o.isInstancedMesh && o.userData && o.userData.thin) return { k: 0.08, g: 0.15, s: 0.75, f: 1, dk: 0.8 };
    if (m.map === gpTex) return { k: 0.26, g: 0.25, s: 1, f: 0.45, dk: 0.5 };
    let key = '';
    try {
      key = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : '';
    } catch (e) {}
    if (/^geoterrain(?!\|zinnen)/.test(key) || key.startsWith('welt-tile') || key.startsWith('fields'))
      return { k: 0.3, g: 0.45, dk: 0.55 };
    if (key.startsWith('roaddeck')) return { k: 0.35, g: 0.5 };
    if (key.startsWith('georoof') || key.startsWith('v16e-roof')) return { k: 0.16, g: 0.3, s: 0.9 };
    // natur-stimmung: ways and places of gravel, chippings, bark and soil in the draft (gbau/gb_weg3d.js) lie under the snow like the lawn
    // beside them (their wetness: render/stimmung.js)
    if (key.startsWith('wegflur-pflaster')) return { k: 0.36, g: 0.55, s: 0.9 }; // (v65-dinge: stones go dark in the rain and shine)
    if (key.startsWith('wegflur')) return { k: 0, g: 0, s: 0.9 };
    // the dug earth round today's young trees (garden/garten_heute.js): it lay like dark holes in the snow; dark enough as it is when it rains
    if (m.name === 'erde_jung') return { k: 0, g: 0.1, s: 0.85 };
    return null;
  }
  function scan() {
    const seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh || !o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || NO.has(m)) continue;
        if (M.has(m)) {
          seen.add(m);
          continue;
        }
        const q = kind(m, o);
        if (!q) {
          NO.add(m);
          continue;
        }
        const e = {
          c: m.color.clone(),
          r: m.roughness,
          em: m.emissive.clone(),
          k: q.k,
          g: q.g,
          s: q.s ?? 1,
          f: q.f ?? 0.4,
          dk: q.dk ?? 0, // feat/zukunft: how far a dry summer turns it to straw
        };
        M.set(m, e);
        seen.add(m);
        paint(m, e);
      }
    });
    // materials of zones dropped meanwhile are let go – in their own colours (v25-blick, found by `sinn`: the material of a gravel way taken
    // up in winter is used again, and the way laid in summer came out white)
    for (const [m, e] of [...M]) {
      if (seen.has(m)) continue;
      m.color.copy(e.c);
      m.emissive.copy(e.em);
      m.roughness = e.r;
      M.delete(m);
    }
  }
  // hoarfrost (0–1) greys the grass most, roofs much, bare ground and roads little; a faint blue in its white
  function paint(m, e) {
    const w = S.shown,
      sn = S.snowShown * e.s,
      fr = 0.38 * S.frostShown * e.f,
      wh = Math.max(sn, fr);
    m.color.copy(e.c).multiplyScalar((1 - e.k * w) * (1 - 0.72 * wh));
    if (S.dry > 0.01 && e.dk) m.color.lerp(DRYC, S.dry * e.dk); // feat/zukunft: dry summer, colour towards straw
    m.roughness = e.r - (e.r - 0.25) * e.g * w * (1 - wh);
    const L = S.lightShown;
    m.emissive.copy(e.em);
    m.emissive.r += (0.62 * sn + 0.33 * fr) * L;
    m.emissive.g += (0.62 * sn + 0.35 * fr) * L;
    m.emissive.b += (0.62 * sn + 0.4 * fr) * L;
  }
  // the wetness (0 dry – 1 soaked) and the snow lying (0–1) to show, eased by the caller, and the light of the moment (the white of the
  // snow follows it); a visible step repaints
  function set(wet, dt, snow = 0, light = 1, frost = 0) {
    S.wet = wet;
    S.snow = snow;
    const any =
      wet > 0.01 || snow > 0.01 || frost > 0.01 || S.shown > 0.01 || S.snowShown > 0.01 || S.frostShown > 0.01;
    // v25-blick: a way or a place laid while the snow lies is looked for at once (it stayed dark for up to six seconds and then jumped to white)
    if (S.wege !== GBWEG3D.S.lege) {
      S.wege = GBWEG3D.S.lege;
      S.scanT = Math.max(S.scanT, 5.6);
    }
    if ((S.scanT += dt) > 6 && any) {
      S.scanT = 0;
      scan();
    }
    const lk = snow > 0.01 || frost > 0.01 ? light : S.lightShown;
    if (
      Math.abs(wet - S.shown) < 0.02 &&
      !(wet === 0 && S.shown > 0) &&
      Math.abs(snow - S.snowShown) < 0.02 &&
      !(snow === 0 && S.snowShown > 0) &&
      Math.abs(frost - S.frostShown) < 0.02 &&
      !(frost === 0 && S.frostShown > 0) &&
      Math.abs(lk - S.lightShown) < Math.max(0.01, S.lightShown * 0.04)
    )
      return;
    S.shown = wet < 0.01 ? 0 : wet;
    S.snowShown = snow < 0.01 ? 0 : snow;
    S.frostShown = frost < 0.01 ? 0 : frost;
    S.lightShown = lk;
    for (const [m, e] of M) paint(m, e);
    markDirty();
  }
  // feat/zukunft: a dry summer (0–1) – ground and grass turn to straw; colours only, no program is touched
  function setDry(v) {
    v = Math.max(0, Math.min(1, +v || 0));
    if (Math.abs(v - S.dry) < 0.005) return;
    S.dry = v;
    scan();
    for (const [m, e] of M) paint(m, e);
    markDirty();
  }
  return { set, setDry, S, count: () => M.size };
})();
