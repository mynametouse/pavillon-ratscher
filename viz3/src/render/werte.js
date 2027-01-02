// ===================== werte (22.12.2026): what all materials share is handed to a shader once per picture (WERTE) =====================
// Falko, 20.12.2026: „… dass es inzwischen relativ ruckelig ist.“ Measured on his laptop: of the 19 ms a picture took, 17 ms were three's
// own JavaScript before anything was drawn. Every change of material went through all of a shader's values again – about 105, of which
// some 85 are the same for every material (the lamps, the sky's light, the shadows' matrices, the haze). Here:
//   · the shared values are looked at once per shader and picture; every further material with that shader only hands over its own ones
//     (its uniform list without them – three keeps the list per material, R.properties; the pictures (samplers) always stay in it, their
//     places are counted out anew each time);
//   · planer/scharf (2.1.2027): … and of the shared ones only what has changed since that shader was told last. By day none of the lamps is lit, and yet each of the thirty shaders in a picture
//     heard six times where they are, seen from the camera: a fifth of all calls to the graphics, which in Safari are messages to another process, one by one. The shadows' matrices, the lamps
//     close by and the mood of the day are lists, and three hands a list over whether it is the same or not;
//   · an instanced mesh with no instance to draw is skipped before anything is set up for it (the vegetation keeps one ready per species
//     and level: 78 of the 740 calls in the Vogelblick);
//   · a mesh parked by a bundle (gbau/gb_buendel.js, render/farb_buendel.js: an own sphere no frustum meets) is left out at a glance.
// The picture is the same. Only the scene itself; other scenes (thumbnails, previews) and the shadow pass go through three as before.
// ?nowerte: all of it off, ?noreihe: … but the order.   WERTE.pruefe() (tests): the shared values really are the same for all materials of a shader.
import * as THREE from 'three';
import { GERAET } from '../boot/geraet.js';
import { QS, R, scene } from '../core/head.js';
import { PROGRAMME } from './programme.js'; // natur-fluss
import { CSMU } from '../foto/schatten_glsl.js'; // v25-fluss

export const WERTE = (() => {
  const S = { an: !QS.has('nowerte'), ganz: 0, kurz: 0, leer: 0, ruht: 0 }; // ruht: shared values left out because the shader knew them
  // the same for every material of the scene within one picture: three's lights and haze, the baked sky light (core/assets.js SV, GI), the
  // figures' shadow (FIGSH), the sun's cascades (foto/schatten_glsl.js CSMU), the air (foto/luft.js) – no samplers in here
  const ALLE = new Set([
    'ambientLightColor',
    'lightProbe',
    'directionalLights',
    'directionalLightShadows',
    'directionalShadowMatrix',
    'spotLights',
    'spotLightShadows',
    'spotLightMatrix',
    'pointLights',
    'pointLightShadows',
    'pointShadowMatrix',
    'hemisphereLights',
    'rectAreaLights',
    'fogColor',
    'fogDensity',
    'fogNear',
    'fogFar',
    'uSVMin',
    'uSVSize',
    'uSVOn',
    'uSVFloor',
    'uSVGain',
    'uGIOn',
    'uGILo',
    'uGIHi',
    'uGIK',
    'uGITint',
    'uGIMin',
    'uGISize',
    'uFSMat',
    'uFSOn',
    'uFSTexel',
    'uFSWTexel',
    'uFSRange',
    'uFSBias',
    'csmM',
    'csmN',
    'csmP',
    'csmQ',
    'csmL',
    'csmH',
    'luftA',
    'luftS',
    'luftG',
    // v25-fluss: the lamps close by (core/assets.js NAHLICHT: 29 vectors, handed over anew at every change of material), the switch of the
    // near grain, the wind (wetter/wx_wind.js), the sward's maps (bewuchs/bw_halm.js, bw_karte.js: not its rings uBwR/uBwQ, those are a
    // material's own), the ground's year (garden/boden_glsl.js), the forest's canopy (world/forest.js CU) – one object each for all
    'uNahL',
    'uNahAn',
    'wxSw',
    'wxSwD',
    'wxGr',
    'wxLW',
    'uBwG',
    'uBwS',
    'uBwM',
    'uBwF',
    'uBwAB',
    'uBwP',
    'uBwTa',
    'uBwTb',
    'uBwTr',
    'uBoB',
    'uBoJ',
    'uSunBox',
    'bCan',
  ]);
  const P = R.properties,
    PS = PROGRAMME.S;
  let bild = 1, // the number of the picture (a render of the scene with one camera)
    kam = null;
  const teile = L => ({ ganz: L, kurz: L.filter(u => !ALLE.has(u.id)), alle: L.filter(u => ALLE.has(u.id)) });
  // planer/scharf: the numbers of a shared value as they were when it was last looked at, and the picture since which they are these. Lamps of which none is lit are all the same lamps
  const STAND = new Map();
  let fach = [],
    n = 0;
  function zahlen(v) {
    if (typeof v === 'number') fach[n++] = v;
    else if (v === null || v === undefined || typeof v !== 'object') fach[n++] = v;
    else if (v.isColor) ((fach[n++] = v.r), (fach[n++] = v.g), (fach[n++] = v.b));
    else if (v.elements) for (let i = 0, E = v.elements; i < E.length; i++) fach[n++] = E[i];
    else if (Array.isArray(v) || ArrayBuffer.isView(v)) for (let i = 0; i < v.length; i++) zahlen(v[i]);
    else if (v.isTexture) fach[n++] = v;
    else if (v.isVector2 || v.isVector3 || v.isVector4)
      ((fach[n++] = v.x), (fach[n++] = v.y), (fach[n++] = v.z), (fach[n++] = v.w));
    else for (const k in v) zahlen(v[k]);
  }
  function seit(id, v) {
    let s = STAND.get(id);
    if (s === undefined) STAND.set(id, (s = { L: [], seit: bild, bild: 0 }));
    if (s.bild === bild) return s.seit;
    s.bild = bild;
    n = 0;
    if (id === 'pointLights' && v && v.length && ersteLampe(v) === v.length) fach[n++] = 'dunkel';
    else zahlen(v);
    const L = s.L;
    let gleich = L.length === n;
    for (let i = 0; gleich && i < n; i++) gleich = L[i] === fach[i];
    if (!gleich) {
      fach.length = n;
      s.L = fach;
      fach = L;
      s.seit = bild;
    }
    return s.seit;
  }
  // the list for a shader that has been told everything in an earlier picture
  const wenig = [];
  function geaendert(w, U, zuletzt) {
    wenig.length = 0;
    for (let i = 0; i < w.alle.length; i++) {
      const u = w.alle[i];
      if (seit(u.id, U[u.id].value) > zuletzt) wenig.push(u);
      else S.ruht++;
    }
    if (!wenig.length) return w.kurz;
    for (let i = 0; i < w.kurz.length; i++) wenig.push(w.kurz[i]);
    return wenig;
  }
  const vor = scene.onBeforeRender;
  scene.onBeforeRender = function (r, sc, cam, rt) {
    bild++;
    if (vor) vor.call(this, r, sc, cam, rt);
  };
  const zeichne = R.renderBufferDirect;
  // v25-fluss: by day none of the nine lamps is lit, and every pixel went through all of them. The first one that is, looked up once a picture in the list
  // three has just gathered (one array for all the scene's pictures), goes to the shaders in csmQ.w (core/head.js); other scenes go through all of theirs
  let lampen = null,
    lampenBild = -1,
    listeBild = -1;
  function ersteLampe(L = lampen) {
    if (!L) return 0;
    const i = L.findIndex(l => !l || !l.color || l.color.r > 0 || l.color.g > 0 || l.color.b > 0);
    return i < 0 ? L.length : i;
  }
  R.renderBufferDirect = function (camera, sc, geometry, material, object, group) {
    if (sc !== scene || !S.an) {
      CSMU.Q[3] = 0;
      lampenBild = -1;
      zeichne.call(this, camera, sc, geometry, material, object, group);
      // (planer/scharf: a shader that has heard somebody else's values knows nothing of the scene's any more)
      const q = P.get(material).currentProgram;
      if (q) q._bild = q._gesagt = 0;
      return;
    }
    // (v26-fluss: … and one whose places are in the mesh of its kind, render/instanzen.js)
    if (object.isInstancedMesh === true && (object.count === 0 || object._zusammen === true)) {
      S.leer++;
      return;
    }
    if (camera !== kam) {
      kam = camera;
      bild++;
    }
    if (lampenBild !== bild) {
      lampenBild = bild;
      CSMU.Q[3] = ersteLampe();
    }
    const mp = P.get(material),
      p = mp.currentProgram,
      L = mp.uniformsList;
    let liste = null;
    if (L && p && mp.__version === material.version) {
      let w = mp._werte;
      if (w === undefined || w.ganz !== L) w = mp._werte = teile(L);
      if (p._bild === bild) {
        liste = w.kurz;
        S.kurz++;
      } else {
        liste = p._gesagt ? geaendert(w, mp.uniforms, p._gesagt) : L;
        p._bild = p._gesagt = bild;
        S.ganz++;
      }
      mp.uniformsList = liste;
    }
    PS.aus = false;
    zeichne.call(this, camera, sc, geometry, material, object, group);
    if (liste !== null && mp.uniformsList === liste) mp.uniformsList = L; // (three makes the list anew with another shader, and that one stays)
    if (listeBild !== bild && mp.uniforms && mp.uniforms.pointLights) {
      listeBild = bild;
      if (mp.uniforms.pointLights.value !== lampen) {
        lampen = mp.uniforms.pointLights.value;
        CSMU.Q[3] = 0; // (not known yet for this picture: all of them)
        STAND.clear(); // (… and told to some of its shaders only)
      }
    }
    const q = mp.currentProgram;
    if (PS.aus) {
      // natur-fluss: its program is still being made (render/programme.js) – nothing was handed over; what wore another material before wears it a little longer
      if (q) q._bild = q._gesagt = 0;
      const alt = object._pavMat;
      if (alt && alt !== material && !group) {
        PS.alt++;
        zeichne.call(this, camera, sc, geometry, alt, object, null);
      }
      return;
    }
    if (object._pavMat !== material) object._pavMat = material;
    if (q && material._shader !== q.id) material._shader = q.id;
    if (q !== p && q) q._bild = q._gesagt = bild; // a shader chosen in this call: three made its list anew and handed over all of it
    mp._gemalt = bild;
  };
  // planer/scharf: three draws solid things in the order in which their materials were made, and goes to and fro between the shaders: 57 times a picture for thirty of them, and every time the
  // pictures on the surfaces are laid out anew. On a phone what wears the same shader is drawn together; and first what has no holes: behind it no leaf has to be worked out any more. What only
  // lies on another thing (it writes no depth) comes last, in the order it always had
  const rang = m =>
    m.depthWrite === false || m.depthTest === false ? 2e6 : (m.alphaTest > 0 ? 1e6 : 0) + (m._shader || 0);
  function reihe(a, b) {
    return (
      a.groupOrder - b.groupOrder ||
      a.renderOrder - b.renderOrder ||
      (a.material === b.material ? 0 : rang(a.material) - rang(b.material) || a.material.id - b.material.id) ||
      a.z - b.z ||
      a.id - b.id
    );
  }
  const ordne = an => R.setOpaqueSort(an ? reihe : null);
  ordne(GERAET.leicht && !QS.has('noreihe'));
  const F = THREE.Frustum.prototype,
    trifft = F.intersectsObject;
  function sieht(object) {
    const s = object.boundingSphere;
    if (s !== undefined && s !== null && s.radius === -Infinity) return false;
    return trifft.call(this, object);
  }
  function schalte(an) {
    S.an = !!an;
    F.intersectsObject = S.an ? sieht : trifft;
    if (!S.an)
      scene.traverse(o => {
        for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
          const q = P.get(m).currentProgram;
          if (q) q._bild = q._gesagt = 0;
        }
      });
    return S.an;
  }
  schalte(S.an);
  // tests: every shared value has the same content for all materials that use a shader → [[shader, value], …] where it has not
  const gleich = (a, b) => {
    if (a === b) return true;
    if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) || ArrayBuffer.isView(a))
      return a.length === b.length && [...a].every((x, i) => gleich(x, b[i]));
    if (a.isColor) return b.isColor && a.equals(b);
    if (a.elements) return !!b.elements && a.elements.every((x, i) => x === b.elements[i]);
    if (typeof a.equals === 'function') return a.equals(b);
    return Object.keys(a).every(k => gleich(a[k], b[k]));
  };
  function pruefe() {
    const erst = new Map(),
      falsch = [];
    let n = 0;
    scene.traverse(o => {
      for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
        const mp = P.get(m),
          p = mp.currentProgram,
          w = mp._werte;
        if (!p || !w || mp._geprueft === p || mp._gemalt !== bild) continue; // (drawn in the last picture: the others get their lamps anew when they are)
        mp._geprueft = p;
        for (const u of w.ganz)
          if (ALLE.has(u.id)) {
            const k = p.id + ':' + u.id,
              v = mp.uniforms[u.id] && mp.uniforms[u.id].value;
            n++;
            if (!erst.has(k)) erst.set(k, v);
            else if (!gleich(erst.get(k), v)) falsch.push([p.name + '#' + p.id, u.id]);
          }
      }
    });
    scene.traverse(o => {
      for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [])
        delete P.get(m)._geprueft;
    });
    return { n, falsch };
  }
  return { S, schalte, ordne, pruefe, ALLE };
})();
window.WERTE = WERTE;
