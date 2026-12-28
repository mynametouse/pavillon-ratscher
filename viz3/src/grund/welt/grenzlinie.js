// ===================== planer: the border of the property as a fine line on the land, seen from above (GRENZLINIE) =====================
// The plan draws the border dashed; in the bird's-eye view nothing told where one's own land ends but a lawn a shade lighter, unless a fence stands there. Now the plan's dashes lie on
// the ground there: as wide on the screen from everywhere (their length steps with the distance, so they never run together), hidden by what stands before them. On foot, while one
// enjoys the garden, in pictures one takes (GAME.shot) and without the garden mode there is no line. One mesh, a few hundred triangles, made after the first picture; nothing here knows a place (GBLAGE.garten, KERN.terrain).
//   GRENZLINIE.aus = true     no line at all        .netz   the mesh or null       .neu()   lays it again
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { warmUp } from '../../render/render.js';
import { GBLAGE } from '../../gbau/gb_lage.js';
import { NACHHER } from '../tempo/hoch.js';
import { GRENZREIN } from './grenzlinie_rein.js';
export const GRENZLINIE = (() => {
  const U = { uBild: { value: new THREE.Vector3(1, 1, 1) }, uTakt: { value: 1 } },
    v4 = new THREE.Vector4(),
    S = { aus: false, sicht: false, genuss: false, key: '' };
  let M = null,
    stoff = null;
  const key = () => GBLAGE.grenzeKey + '|' + GBLAGE.garten.length;
  function material() {
    if (stoff) return stoff;
    stoff = new THREE.MeshBasicMaterial({ color: '#ffe9b8', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }); // prettier-ignore
    stoff.name = 'grenzlinie';
    stoff.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec3 aHin; attribute vec2 aLage; uniform vec3 uBild; varying vec2 vLage;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 b = projectionMatrix * modelViewMatrix * vec4( position + aHin, 1.0 );
    vec2 d = ( b.xy / b.w - gl_Position.xy / gl_Position.w ) * uBild.xy; d /= max( length( d ), 1e-5 );
    // two pixels of the page wide and a soft edge; a hand's breadth nearer to the eye than the ground
    gl_Position.xy += vec2( - d.y, d.x ) * aLage.x * 2.4 * uBild.z / uBild.xy * gl_Position.w; gl_Position.z -= 0.0002 * gl_Position.w;
    vLage = vec2( aLage.x * 2.4, aLage.y ); }`); // prettier-ignore
      sh.fragmentShader = 'uniform float uTakt; varying vec2 vLage;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  { float q = abs( vLage.x ), t = abs( fract( vLage.y / uTakt ) - 0.5 ) * uTakt, w = fwidth( vLage.y ) + 1e-4, strich = 1.0 - smoothstep( 0.27 * uTakt - 0.5 * w, 0.27 * uTakt + 0.5 * w, t );
    float kern = 1.0 - smoothstep( 0.7, 1.5, q ), saum = 1.0 - smoothstep( 1.3, 2.4, q );
    // the light dash, and round it a breath of shade: it shows on paving and on snow too
    diffuseColor.rgb = mix( vec3( 0.03 ), diffuseColor.rgb, kern ); diffuseColor.a *= strich * max( kern, 0.4 * saum ); }`); // prettier-ignore
    };
    stoff.customProgramCacheKey = () => 'grenzlinie';
    return stoff;
  }
  function neu() {
    const N = GRENZREIN.netz(GBLAGE.garten, KERN.terrain),
      alt = M;
    M = null;
    if (N) {
      const g = new THREE.BufferGeometry();
      for (const [k, n] of [['position', 3], ['aHin', 3], ['aLage', 2]]) g.setAttribute(k, new THREE.BufferAttribute(N[k], n)); // prettier-ignore
      g.setIndex(new THREE.BufferAttribute(N.index, 1));
      M = new THREE.Mesh(g, material());
      M.name = 'grenzlinie';
      M.matrixAutoUpdate = false;
      M.renderOrder = 6;
      M.userData.noMerge = true;
      const m = N.mitte;
      M.onBeforeRender = (r, s, cam) => {
        // (the border put right while one looks at it)
        if (S.key !== key()) {
          S.key = key();
          setTimeout(neu);
        }
        r.getCurrentViewport(v4);
        U.uBild.value.set(v4.z / 2, v4.w / 2, v4.w / Math.max(1, window.innerHeight));
        const p = cam.position,
          weit = Math.hypot(p.x - m[0], p.y - m[1], p.z - m[2]),
          px = (weit * 2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, window.innerHeight); // metres a pixel of the page
        U.uTakt.value = GRENZREIN.takt(px);
      };
      if (!alt) warmUp(M);
      scene.add(M);
    }
    if (alt) {
      alt.removeFromParent();
      alt.geometry.dispose();
    }
    S.key = key();
    zeig();
  }
  function zeig() {
    if (!M) return;
    const an = S.sicht && !S.genuss && !S.aus;
    if (an && S.key !== key()) return void neu(); // the border was put right
    if (M.visible === an && M.userData.da) return;
    M.visible = an;
    M.userData.da = true;
    markDirty(true);
  }
  KERN.on('gbau:ansicht', ({ v }) => {
    S.sicht = v === '3d' && document.body.dataset.gbview === '3d';
    zeig();
  });
  KERN.on('gbau:modus', ({ on }) => {
    S.sicht = on && document.body.dataset.gbview === '3d';
    zeig();
  });
  KERN.on('gg:genuss', ({ an }) => {
    S.genuss = !!an;
    zeig();
  });
  // a picture somebody takes or prints (GAME.shot) shows the garden, not the marks on it
  function ohneImBild() {
    const G = window.GAME,
      shot = G && G.shot;
    if (!shot) return;
    G.shot = function (...a) {
      const L = M && M.visible ? M : null;
      if (!L) return shot.apply(this, a);
      L.visible = false;
      try {
        return shot.apply(this, a);
      } finally {
        L.visible = true;
        markDirty();
      }
    };
  }
  // after the first picture, its program made beside the page before the line is seen (57 programs may hold up the first one: test planer_tempo)
  const dann = () => {
    if (!window.PAV_LOADED) return void setTimeout(dann, 400);
    S.sicht = document.body.dataset.gbview === '3d';
    neu();
    KERN.on('boden:geformt', neu);
    ohneImBild();
  };
  NACHHER.dann(dann);
  return {
    neu,
    get netz() {
      return M;
    },
    get aus() {
      return S.aus;
    },
    set aus(v) {
      S.aus = !!v;
      zeig();
    },
  };
})();
window.GRENZLINIE = GRENZLINIE;
