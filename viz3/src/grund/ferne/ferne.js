// ===================== planer: the land beyond the near ground, to the horizon (FERNE) =====================
// The near ground ends 120 m from the garden's middle. From its edge on one net with the real heights reaches to 15 km (ferne_rein.js), painted with what grows and stands
// there on the day of the garden (ferne_daten.js: out of the open maps, once, then kept in gp-ferne; ferne_muster.js: invented, for the invented gardens). The near ground
// runs out into the same picture (GEOGU.uFernT, planer/naht_ferne.py), so no seam shows. Woods stand as high as they are, haze lies over the distance. A worker reckons
// it all (ferne_werk.js, grund/lazy/ferne.js), here it is only shown: first a plain in the day's green, then the land. docs/planer/ferne.md
//   FERNE.on, .ready, .art ('echt' | 'erfunden' | 'leer')      FERNE.fertig   Promise: it stands      FERNE.hoehe(x, y)   its heights
//   What stands on it one by one: ferne_koerper.js (FERNE.S.baeume, await FERNE.S.haeuser; FERNE.takt(): work in short pieces)
//   FERNE.stand()   { art, stufe: 'ring' | 'vorab' | 'land', wo: 'arbeiter' | 'seite', dreiecke, aufrufe, ms, tag, geladen: { anfragen, bytes } } (tests, docs)      ?noferne   as before: a plain ring
import * as THREE from 'three';
import { BASE, QS, R, scene } from '../../core/head.js';
import { ANISO, markDirty, patchSV } from '../../core/assets.js';
import { FIELD_GLSL, FIELDU, GEOGU } from '../../garden/env.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { ROADS } from '../../world/roads.js';
import { GELAENDE } from '../welt/gelaende.js';
import { FERNEREIN } from './ferne_rein.js';
import { FERNEWERK } from './ferne_werk.js';
export const FERNE = (() => {
  const P = window.GRUNDSTUECK,
    { STUFEN } = FERNEWERK,
    S = {
      on: !QS.has('noferne'),
      ready: false,
      art: '',
      stufe: 'ring',
      wo: '',
      err: '',
      ms: {},
      tag: 0,
      quellen: [],
      netze: [],
      baeume: null,
      haeuser: null, // Promise: { netze, zahl } | null
      zahl: null,
      stueck: 0, // ms: the longest piece of work on the page
      hoch: 0, // ms: the longest wait for the graphics, while a picture went up
      hoehe: GELAENDE.hoehe,
    };

  // ---------- work in short pieces ----------
  const ruhe = () => new Promise(r => setTimeout(r));
  // await t(): goes on at once, or after the next picture when it has worked for 5 ms      t.hoch(f): f sends something to the graphics, where it may have to wait until
  // the picture being drawn is done. That is no work of the page and is counted by itself (where no graphics card draws, a third of a second and more)
  function takt(ms = 5) {
    let t = performance.now(),
      hoch = 0;
    const halt = async () => {
      const d = performance.now() - t;
      if (d < ms) return;
      S.stueck = Math.max(S.stueck, d - hoch);
      S.hoch = Math.max(S.hoch, hoch);
      await ruhe();
      t = performance.now();
      hoch = 0;
    };
    halt.hoch = f => {
      const a = performance.now();
      f();
      hoch += performance.now() - a;
    };
    return halt;
  }
  // (only where there is no worker: a third of the time, however long the pictures take meanwhile)
  async function nach(gen) {
    for (let t = performance.now(), lang = 8, r = gen.next(); ; r = gen.next()) {
      if (r.done) return r.value;
      const a = performance.now();
      if (a - t < lang) continue;
      await ruhe();
      t = performance.now();
      lang = Math.min(200, Math.max(8, (t - a) / 2));
    }
  }

  // ---------- what it is made of ----------
  const leer = c => {
    const t = new THREE.DataTexture(Uint8Array.from([...c, 118]), 1, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const U = {
    uF0: { value: leer([122, 141, 80]) },
    uF1: { value: null },
    uF2: { value: null },
    uFM: { value: new THREE.Vector3(...STUFEN.map(s => 1 / (2 * s[1]))) },
    uFW: { value: new THREE.Color(0x46592f) }, // the woods' colour on that day
  };
  U.uF1.value = U.uF2.value = U.uF0.value;
  function stoff() {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.8 });
    m.name = 'ferne';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, FIELDU);
      sh.vertexShader =
        'attribute float hub; varying vec3 vFern;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vFern = vec3( position.xy, hub );'
        );
      sh.fragmentShader =
        ROADS.shader(sh) +
        FIELD_GLSL +
        `uniform sampler2D uF0, uF1, uF2; uniform vec3 uFM, uFW; varying vec3 vFern; float fWas = 0.0;
        // the roof of a wood is crowns side by side, each brightest in its middle: 0 between them … 1
        float fKrone( vec2 p ) { vec2 i = floor( p ), f = p - i; float d = 1.0;
          for ( int a = -1; a < 2; a ++ ) for ( int b = -1; b < 2; b ++ ) { vec2 g = vec2( float( a ), float( b ) ), h = fract( sin( vec2( dot( i + g, vec2( 12.99, 78.23 ) ), dot( i + g, vec2( 39.35, 11.14 ) ) ) ) * 4375.55 );
            vec2 q = g + 0.15 + 0.7 * h - f; d = min( d, dot( q, q ) * ( 0.75 + 0.6 * h.x ) ); }
          return 1.0 - d; }\n` +
        sh.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        { vec2 p = vFern.xy; float r = max( abs( p.x ), abs( p.y ) );
          vec4 c = mix( texture2D( uF2, p * uFM.z + 0.5 ), texture2D( uF1, p * uFM.y + 0.5 ), 1.0 - smoothstep( 2150.0, 2500.0, r ) );
          c = mix( c, texture2D( uF0, p * uFM.x + 0.5 ), 1.0 - smoothstep( 420.0, 500.0, r ) );
          c.rgb *= mix( vec3( 1.0 ), vec3( 1.1, 1.04, 0.74 ), clamp( ( c.g - c.r ) * 16.0 + 0.1, 0.0, 1.0 ) );   // (as the near ground takes this picture: geoAlbN in garden/env.js)
          fWas = ( 1.0 - smoothstep( 0.1, 0.32, c.a ) ) * ( 1.0 - smoothstep( 0.2, 1.2, vFern.z ) );   // (where a wood rises out of the water's picture it is wood)
          float w = smoothstep( 0.6, 0.9, c.a ), hoch = smoothstep( 0.8, 3.0, vFern.z );
          // the edge of a wood: leaves down to the ground, whatever lies in front of it
          // (lower than the trees that stand there one by one: in their shade)
          c.rgb *= 1.0 - 0.45 * hoch * w * ( 1.0 - smoothstep( 520.0, 700.0, length( p ) ) );
          c.rgb = mix( c.rgb, uFW * ( 0.75 + 0.5 * jgN( vec2( dot( p, vec2( 0.8, 0.6 ) ) * 0.21, vFern.z * 0.3 ) ) ), hoch * ( 1.0 - w ) );
          float fa = length( fwidth( p ) );
          if ( w * hoch > 0.01 && fa < 5.0 ) c.rgb *= mix( 1.0, 0.42 + 1.05 * fKrone( p / 7.5 ), w * hoch * ( 1.0 - smoothstep( 2.0, 5.0, fa ) ) );
          c.rgb = landDetail( p, c.rgb, length( vViewPosition ) );
          c.rgb *= 1.0 - uCloudK * cloudSh( p );
          // water near by is as deep and dark as the garden's own (bau/bau_boden_stoff.js), further off it takes on the colour of the sky's haze
          c.rgb *= mix( vec3( 1.0 ), mix( vec3( 0.21, 0.445, 0.47 ), vec3( 1.0 ), smoothstep( 125.0, 640.0, r ) ), fWas );
          diffuseColor.rgb *= c.rgb; }`
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness, 0.13, fWas );')
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
        reflectedLight.indirectSpecular *= mix( 0.4, 1.0, fWas ); reflectedLight.directSpecular *= mix( 0.3, 1.0, fWas );`
          );
    };
    m.customProgramCacheKey = () => 'gp-ferne';
    return patchSV(m);
  }
  let mat = null;
  function netzAus({ pos, nor, hub, ix }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('hub', new THREE.BufferAttribute(hub || new Float32Array(pos.length / 3), 1));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    if (!nor) g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    m.userData.noMerge = true;
    m.name = 'ferne';
    m.raycast = () => {}; // (nothing is planned out there)
    scene.add(m);
    return m;
  }
  function weg(L) {
    for (const m of L) {
      scene.remove(m);
      m.geometry.dispose();
    }
  }

  // ---------- what the worker sends ----------
  // the pictures go to the graphics one by one, then all are changed at once
  async function male(farben, wald, tag, t) {
    const T = [];
    for (const daten of farben) {
      const n = Math.sqrt(daten.length / 4),
        q = new THREE.DataTexture(daten, n, n);
      q.colorSpace = THREE.SRGBColorSpace;
      q.magFilter = THREE.LinearFilter;
      q.minFilter = THREE.LinearMipmapLinearFilter;
      q.generateMipmaps = true;
      q.anisotropy = ANISO;
      q.needsUpdate = true;
      t.hoch(() => R.initTexture(q));
      T.push(q);
      await t();
    }
    const alt = new Set([U.uF0.value, U.uF1.value, U.uF2.value]);
    T.forEach((q, i) => (U['uF' + i].value = q));
    // the last metres of the near ground run out into the same picture (planer/naht_ferne.py)
    GEOGU.uFernT.value = U.uF0.value;
    GEOGU.uFernK.value = 1 / (2 * STUFEN[0][1]);
    U.uFW.value.setRGB(...wald, THREE.SRGBColorSpace);
    for (const q of alt) q.dispose();
    S.tag = tag;
    markDirty();
  }
  async function zeig({ netze, farben, wald, tag }) {
    const t = takt();
    await male(farben, wald, tag, t);
    const alt = S.netze;
    S.netze = netze.map(netzAus);
    S.dreiecke = netze.reduce((s, q) => s + q.ix.length / 3, 0);
    weg(alt);
    await t();
  }
  let stehtDa, hausDa, weiter = Promise.resolve(); // prettier-ignore
  async function nimm(o) {
    if (o.art === 'vorab') {
      await zeig(o.bild);
      S.stufe = 'vorab';
    } else if (o.art === 'land') {
      await zeig(o.bild);
      S.hoehe = FERNEWERK.see(FERNEREIN.hoehen({ nah: GELAENDE.hoehe, felder: o.felder }), P, GELAENDE.roh);
      Object.assign(S, { art: o.was, quellen: o.quellen, baeume: o.baeume, zahl: o.geladen, stufe: 'land', ready: true }); // prettier-ignore
      Object.assign(S.ms, o.ms);
      if (!o.dorf) hausDa(null);
      markDirty(true);
      stehtDa();
    } else if (o.art === 'haeuser') hausDa(o);
    else if (o.art === 'tag') await male(o.farben, o.wald, o.tag, takt());
  }
  const an = o => (weiter = weiter.then(() => nimm(o)).catch(aus)); // (one after the other, as they come)
  function aus(e) {
    S.err = String((e && e.message) || e);
    console.warn('ferne:', e);
    stehtDa();
    hausDa(null);
  }

  // ---------- who reckons ----------
  let tag = LAUBJAHR.jetzt().doy || 152,
    werk = null; // { tag(d) }
  function hier() {
    S.wo = 'seite';
    werk = FERNEWERK.mach({ paket: P, tag, nah: GELAENDE.hoehe, roh: GELAENDE.roh, nach, atem: ruhe, sende: an });
    werk.los().catch(aus);
  }
  function los() {
    let w = null,
      da = false;
    // (none in this browser, or no sign of life for twenty seconds: the page does it itself)
    const ohne = () => {
      if (da) return;
      da = true;
      if (w) w.terminate();
      hier();
    };
    try {
      if (QS.has('ohnearbeiter')) return ohne();
      w = new Worker(new URL('lazy/ferne.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      // (it begins at once, while the garden is still being built; and what it said meanwhile is heard first)
      w.postMessage({ paket: P, tag });
      werk = { tag: d => w.postMessage({ tag: d }) };
      const uhr = setTimeout(() => setTimeout(ohne, 3000), 20000);
      w.onmessage = ({ data }) => {
        if (data.art === 'da') {
          if (da) return;
          da = true;
          clearTimeout(uhr);
          S.wo = 'arbeiter';
        } else if (data.art === 'fehler') aus(data.was);
        else an(data);
      };
      w.onerror = e => {
        e.preventDefault && e.preventDefault();
        clearTimeout(uhr);
        da ? aus(e.message || 'worker') : ohne();
      };
    } catch (e) {
      ohne();
    }
  }
  LAUBJAHR.folge(d => {
    if (d !== tag) {
      tag = d;
      if (werk) werk.tag(d);
    }
    return false;
  });
  let fertig = Promise.resolve();
  if (S.on) {
    mat = stoff();
    const R = GELAENDE.ring(); // until it is there: a plain ring, level far out
    S.netze = [netzAus({ pos: R.attributes.position.array, ix: R.index.array })];
    fertig = new Promise(r => (stehtDa = r));
    S.haeuser = new Promise(r => (hausDa = r));
    los();
  }
  return {
    fertig,
    get on() {
      return S.on;
    },
    get ready() {
      return S.ready;
    },
    get art() {
      return S.art;
    },
    get quellen() {
      return S.quellen;
    },
    hoehe: (x, y) => S.hoehe(x, y),
    takt,
    stand: () => ({
      art: S.art,
      stufe: S.stufe,
      wo: S.wo,
      ready: S.ready,
      err: S.err,
      dreiecke: S.dreiecke,
      aufrufe: S.netze.length,
      ms: S.ms,
      tag: S.tag,
      stueck: Math.round(S.stueck * 10) / 10,
      hoch: Math.round(S.hoch),
      geladen: S.zahl && { ...S.zahl },
    }),
    S,
  };
})();
window.FERNE = FERNE;
