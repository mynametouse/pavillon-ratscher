// ===================== planer: the land beyond the near ground, to the horizon (FERNE) =====================
// The near ground ends 120 m from the garden's middle. From its edge on one net with the real heights reaches to 15 km (ferne_rein.js), painted with what grows and stands
// there on the day of the garden (ferne_daten.js: out of the open maps, once, then kept in gp-ferne; ferne_muster.js: invented, for the invented gardens). The near ground
// fades into the same picture over its last 18 m (GEOGU, garden/env.js), so no seam shows. Woods stand as high as they are, haze lies over the distance. docs/planer/ferne.md
//   FERNE.on, .ready, .art ('echt' | 'erfunden' | 'leer')      FERNE.fertig   Promise: it stands      FERNE.hoehe(x, y)   its heights
//   What stands on it one by one: ferne_koerper.js (FERNE.S.land, .bilder; FERNE.nach(generator), .ruhe(): long work in short pieces)
//   FERNE.stand()   { art, dreiecke, aufrufe, ms, tag, geladen: { anfragen, bytes } } (tests, docs)                     ?noferne   as before: a plain ring
import * as THREE from 'three';
import { QS, scene } from '../../core/head.js';
import { ANISO, markDirty, patchSV } from '../../core/assets.js';
import { FIELD_GLSL, FIELDU, GEOGU } from '../../garden/env.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { ROADS } from '../../world/roads.js';
import { BAUDACH } from '../bau/bau_dach.js';
import { GELAENDE } from '../welt/gelaende.js';
import { NETZ } from '../daten/netz.js';
import { FERNEREIN } from './ferne_rein.js';
import { FERNEDATEN } from './ferne_daten.js';
import { FERNEDINGE } from './ferne_dinge.js';
import { FERNELAGER } from './ferne_lager.js';
import { FERNEMUSTER } from './ferne_muster.js';
export const FERNE = (() => {
  const P = window.GRUNDSTUECK,
    { K } = FERNEREIN,
    // the pictures, one inside the other: points along an edge, half that edge in metres
    STUFEN = [[1024, 512], [1024, 2560], [1024, 16384]], // prettier-ignore
    S = {
      on: !QS.has('noferne'),
      ready: false,
      art: '',
      err: '',
      ms: {},
      tag: 0,
      will: 0,
      malt: null,
      bilder: [],
      netze: [],
      zahl: null,
      hoehe: GELAENDE.hoehe,
    };
  // the fields are large where they were thrown together after the war, small in the south (geschätzt)
  const GROSS = { BB: 2.2, MV: 2.4, ST: 2.3, SN: 1.8, TH: 1.9, SH: 1.5, NI: 1.35, BY: 0.85, BW: 0.8 };

  // ---------- long work in short pieces ----------
  const ruhe = () => new Promise(r => setTimeout(r));
  async function nach(gen) {
    for (let t = performance.now(), r = gen.next(); ; r = gen.next()) {
      if (r.done) return r.value;
      if (performance.now() - t > (window.PAV_LOADED ? 6 : 30)) {
        await ruhe();
        t = performance.now();
      }
    }
  }
  const miss = async (n, f) => {
    const t = performance.now(),
      r = await f();
    S.ms[n] = Math.round(performance.now() - t);
    return r;
  };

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
        `uniform sampler2D uF0, uF1, uF2; uniform vec3 uFM, uFW; varying vec3 vFern; float fWas = 0.0;\n` +
        sh.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
        { vec2 p = vFern.xy; float r = max( abs( p.x ), abs( p.y ) );
          vec4 c = mix( texture2D( uF2, p * uFM.z + 0.5 ), texture2D( uF1, p * uFM.y + 0.5 ), 1.0 - smoothstep( 2150.0, 2500.0, r ) );
          c = mix( c, texture2D( uF0, p * uFM.x + 0.5 ), 1.0 - smoothstep( 420.0, 500.0, r ) );
          c.rgb *= mix( vec3( 1.0 ), vec3( 1.1, 1.04, 0.74 ), clamp( ( c.g - c.r ) * 16.0 + 0.1, 0.0, 1.0 ) );   // (as the near ground takes this picture: geoAlbN in garden/env.js)
          fWas = 1.0 - smoothstep( 0.1, 0.32, c.a );
          float w = smoothstep( 0.6, 0.9, c.a ), hoch = smoothstep( 0.8, 3.0, vFern.z );
          // the edge of a wood: leaves down to the ground, whatever lies in front of it
          // (lower than the trees that stand there one by one: in their shade)
          c.rgb *= 1.0 - 0.45 * hoch * w * ( 1.0 - smoothstep( 520.0, 700.0, length( p ) ) );
          c.rgb = mix( c.rgb, uFW * ( 0.75 + 0.5 * jgN( vec2( dot( p, vec2( 0.8, 0.6 ) ) * 0.21, vFern.z * 0.3 ) ) ), hoch * ( 1.0 - w ) );
          c.rgb = landDetail( p, c.rgb, length( vViewPosition ) );
          c.rgb *= 1.0 - uCloudK * cloudSh( p );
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

  // ---------- its colours, for the day of the garden ----------
  // the crops' calendar is that of a place at 450 m: lower down the year is ahead
  const dort = d => d + Math.max(-12, Math.min(12, (450 - (P.ort.hoehe ?? 200)) * 0.03));
  // (whoever asks while it paints waits for the same picture)
  const male = () => (S.malt = S.malt || malen().finally(() => (S.malt = null)));
  async function malen() {
    if (S.bilder.length < STUFEN.length) return;
    while (S.tag !== S.will) {
      const d = S.will,
        T = [];
      for (const B of S.bilder) {
        T.push(await nach(FERNEREIN.male(B, dort(d))));
        if (S.will !== d) break;
      }
      if (S.will !== d) continue; // (the date went on meanwhile)
      T.forEach((daten, i) => {
        const n = STUFEN[i][0],
          u = U['uF' + i];
        let t = u.value;
        if (t.image.width !== n) {
          t = u.value = new THREE.DataTexture(daten, n, n);
          t.colorSpace = THREE.SRGBColorSpace;
          t.magFilter = THREE.LinearFilter;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.generateMipmaps = true;
          t.anisotropy = ANISO;
        } else t.image.data = daten;
        t.needsUpdate = true;
      });
      const w = [0, 1, 2, 3, 4, 5, 6, 7].map(v => FERNEREIN.farbe(K.mischwald, v, dort(d)));
      U.uFW.value.setRGB(...[0, 1, 2].map(k => w.reduce((a, c) => a + c[k], 0) / 8 / 255), THREE.SRGBColorSpace);
      S.tag = d;
      GEOGU.uGeoTex.value = U.uF0.value;
      markDirty();
    }
  }
  LAUBJAHR.folge(d => {
    S.will = d;
    male();
    return false;
  });

  // near by: not on the property, not where a tree of the packet stands
  function frei() {
    const U = P.umgebung || {},
      bekannt = (P.bestand || []).filter(d => d.typ === 'baum' || d.typ === 'strauch').map(d => [d.x, d.y]).concat(U.baeume || []), // prettier-ignore
      drin = (x, y) => BAUDACH.innen(P.grenze, x, y);
    return (x, y) =>
      Math.max(Math.abs(x), Math.abs(y)) > 160 ||
      !(drin(x, y) || drin(x + 2, y) || drin(x - 2, y) || drin(x, y + 2) || drin(x, y - 2) || bekannt.some(b => Math.hypot(b[0] - x, b[1] - y) < 4)); // prettier-ignore
  }

  // ---------- all of it ----------
  async function baue(L) {
    const h = FERNEREIN.hoehen({ nah: GELAENDE.hoehe, felder: L.hoehen }),
      nn = P.ort.hoehe ?? 200;
    FERNEREIN.stelle({
      neigung: (x, y) => [(h(x + 60, y) - h(x - 60, y)) / 120, (h(x, y + 60) - h(x, y - 60)) / 120],
      gross: GROSS[P.ort.bundesland] || 1,
    });
    await miss('bild', async () => {
      for (const [n, halb] of STUFEN) {
        const B = FERNEREIN.bild(n, halb);
        await nach(FERNEDATEN.lege(B, L, { paket: P, hoehe: h, nn }));
        await nach(FERNEREIN.streue(B, { wiesen: L.wiesen, kiste: halb < 3000 ? L.kiste : null }));
        S.bilder.push(B);
      }
    });
    // what stands on it tree by tree (ferne_koerper.js draws it), and its shade
    S.baeume = await miss('baeume', () =>
      nach(
        FERNEDINGE.baeume({
          bilder: S.bilder.slice(0, 2),
          reihen: L.reihen,
          hoehe: h,
          frei: frei(),
          land: P.ort.bundesland,
        })
      )
    );
    FERNEDINGE.schatten(S.bilder.slice(0, 2), S.baeume);
    const T = await miss('netz', () =>
      nach(FERNEREIN.netzen({ hoehe: h, hub: FERNEDINGE.krone({ bilder: S.bilder }) }))
    );
    await miss('farben', male);
    const alt = S.netze;
    S.netze = T.map(netzAus);
    S.dreiecke = T.reduce((s, q) => s + q.ix.length / 3, 0);
    weg(alt);
    S.hoehe = h;
    S.land = L;
    // the last 18 m of the near ground fade into the same picture
    GEOGU.uGeoAB.value.set(1, 0);
    GEOGU.uGeoBox.value.set(STUFEN[0][1], STUFEN[0][1], 1 / (2 * STUFEN[0][1]));
    GEOGU.uGeoZone.value.set(-99, 99, -99, 99);
    GEOGU.uGeoPath.value.set(1e5, 1e5, 0, 1);
    GEOGU.uGeoTex.value = U.uF0.value;
    GEOGU.uGeoOn.value = 1;
    S.ready = true;
    markDirty(true);
  }
  const id = `${P.ort.lat},${P.ort.lon}`,
    erfunden = (P.quellen || []).some(q => /^erfunden/i.test(q.von || ''));
  async function los() {
    let L = null;
    if (erfunden) L = await miss('erfinden', () => FERNEMUSTER.mach(P));
    else {
      L = await FERNELAGER.lies(id, FERNEDATEN.V);
      if (!L) {
        const netz = NETZ.mach({ zeit: 15000 });
        L = await miss('holen', () => FERNEDATEN.hole(P.ort, { netz, atem: ruhe }));
        S.zahl = netz.zahl;
        if (L && L.ganz) FERNELAGER.schreib(id, L);
      }
    }
    S.art = erfunden ? 'erfunden' : L ? 'echt' : 'leer';
    S.quellen = (L && L.quellen) || [];
    await baue(L || { hoehen: [], grob: null, fein: null, kiste: null, wiesen: 0.35 });
  }
  let fertig = Promise.resolve();
  if (S.on) {
    mat = stoff();
    const R = GELAENDE.ring(); // until it is there: a plain ring, level far out
    S.netze = [netzAus({ pos: R.attributes.position.array, ix: R.index.array })];
    fertig = los().catch(e => {
      S.err = String((e && e.message) || e);
      console.warn('ferne:', e);
    });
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
    nach,
    ruhe,
    stand: () => ({
      art: S.art,
      ready: S.ready,
      err: S.err,
      dreiecke: S.dreiecke,
      aufrufe: S.netze.length,
      ms: S.ms,
      tag: S.tag,
      geladen: S.zahl && { ...S.zahl },
    }),
    S,
  };
})();
window.FERNE = FERNE;
