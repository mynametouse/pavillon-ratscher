import * as THREE from 'three';
import { FEIN } from '../grund/tempo/fein.js';
import { NACHHER } from '../grund/tempo/an.js';
import { HOCH } from '../grund/tempo/hoch.js';
import { GBSUEDLAUB } from '../gbau/gb_suedlaub_rein.js';

// Textures are served as separate files next to the page (tree/...), loaded on first use.
const BASE=(globalThis.EZ_TREE_BASE||'tree/');
const kopien = new Map(); // natur-baeume: bark picture → its texture objects, one a scale
let textureLoader = null;   // created on first use, with the page's loading manager (so the loading screen waits for the tree textures)
const TL = () => textureLoader || (textureLoader = new THREE.TextureLoader(globalThis.EZ_TREE_MANAGER));

// V65: a texture object more for a picture that is on the graphics card already. clone() says the picture itself has changed: all of its objects were sent up once more, and a phone, whose
// page has let go of the picture (core/netz_leicht.js), read it back for that and stood still. Laying a garden did so six times
function kopie(grund) {
  const t = new grund.constructor();
  Object.defineProperty(t, 'needsUpdate', { set() {}, configurable: true });
  t.copy(grund);
  delete t.needsUpdate;
  t.version = 1;
  return t;
}

/**
 * Gets a bark texture for the specified bark type
 * @param {string} barkType 
 * @param {'ao' | 'color' | 'normal' | 'roughness'} fileType 
 * @param {THREE.Vector2} scale 
 * @returns 
 */
export function getBarkTexture(barkType, fileType, scale = { x: 1, y: 1 }) {
  // natur-baeume: a texture object per scale. There was one per picture: the kind built last set the scale for every tree with that bark (all of
  // them wore the bushes', drawn out five times over the trunk). The copies share the picture itself (three uploads a source once)
  const grund = textures.bark[barkType][fileType],
    k = scale.x + ':' + scale.y,
    K = kopien.get(grund) || kopien.set(grund, new Map()).get(grund);
  let texture = K.get(k);
  if (!texture) {
    texture = K.size ? kopie(grund) : grund;
    K.set(k, texture);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.x = scale.x;
    texture.repeat.y = 1 / scale.y;
  }
  return texture;
}

/**
 * Gets the leaf texture for the specified leaf type
 * @param {string} leafType 
 * @returns 
 */
export function getLeafTexture(leafType) {
  return textures.leaves[leafType];
}

/**
 * 
 * @param {string} url Path to texture
 * @param {THREE.Vector2} scale Scale of the texture repeat
 * @param {boolean} srgb Set to true to set texture color space to SRGB
 * @returns {THREE.Texture}
 */
const loadTexture = (url, srgb = true) => {
  // planer: with SITE.tempo relief and shine of the bark come after the first picture (grund/tempo/fein.js)
  const art = FEIN.art(url),
    kopieren = t => {
      // (the copies of other scales: their picture is there now, too)
      for (const c of (kopien.get(t) || new Map()).values()) if (c !== t) c.needsUpdate = true;
    },
    texture = art ? FEIN.leer(art) : TL().load(url, kopieren);
  if (art) NACHHER.dann(() => new THREE.ImageLoader().load(url, im => HOCH.nimm(texture, im)));
  texture.premultiplyAlpha = true;
  if (srgb) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }

  return texture;
};

// the leaves of the south (olive, citrus, palm fronds …) are no files: they are painted here when the first such plant wants them (gbau/gb_suedlaub_rein.js)
function gemalt(name) {
  const B = GBSUEDLAUB.male(name),
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = B.w;
  c.height = B.h;
  for (const [farbe, P] of B.teile) {
    g.fillStyle = farbe;
    g.beginPath();
    for (let i = 0; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const cache={};
const T=(f,srgb=true)=>{ if(!cache[f]) cache[f]=loadTexture(BASE+f,srgb); return cache[f]; };
const textures = {
  bark: new Proxy({}, { get:(o,t)=>({ get ao(){return T(t+'_ao_1k.jpg',false);}, get color(){return T(t+'_color_1k.jpg');}, get normal(){return T(t+'_normal_1k.jpg',false);}, get roughness(){return T(t+'_roughness_1k.jpg',false);} }) }),
  // natur-baeume: 'laub_…' are the garden's own leaf sprays (viz3/extra/natur-baeume, painted by tools/garten/baum_bilder.py)
  leaves: new Proxy({}, { get:(o,t)=>String(t).startsWith('sued_')?cache[t]||(cache[t]=gemalt(t)):T(String(t).startsWith('laub_')?t+'.webp':t+'_color.png') })
};
// natur-baeume: a leaf picture needed later in the year (blossom, fruit) – not through the page's loading manager (the loading screen is over);
// fn is called when it is there
const spaeter = {};
export function leafTextureLater(type, fn) {
  const L = spaeter[type] || (spaeter[type] = { t: null, da: false, fns: [] });
  if (L.da) return fn(L.t);
  L.fns.push(fn);
  if (L.t) return;
  L.t = new THREE.TextureLoader().load(BASE + type + '.webp', t => {
    L.da = true;
    for (const f of L.fns.splice(0)) f(t);
  });
  L.t.premultiplyAlpha = true;
  L.t.colorSpace = THREE.SRGBColorSpace;
}
