// ===================== echt-bauen: the builders in the app – files, materials, ground and camera handed to gg/gg_hand.js (GGHANDAPP) =====================
// GGHANDAPP.an() once before the first GGHAND.figur(…); GGHANDAPP.geht → false where figures are not loaded (phones, ?lowfig, ?nofig). Nothing loads
// before somebody asks for a figure.
import * as THREE from 'three';
import { BASE, cam, COARSE, QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { loadModel, markDirty, MODELS, plain } from '../core/assets.js';
import { CHL, prepModel } from '../npc/npc_real.js';
import { GGHAND } from './gg_hand.js';
export const GGHANDAPP = (() => {
  const PM = window.PLAYERMAN || {},
    CM = window.CHARMAN || {};
  // the figures' files by the names of gg/gg_hand.js PERSON (Falko, Christoph, Sarah as the player figures, Ronald as the neighbour)
  const DATEI = {
    player_m: PM.player_m,
    player_christoph: PM.player_c,
    player_sarah: PM.player_f,
    ronald_rb: CM.ronald_rb,
  };
  const geht = !!(PM.pclips_m && PM.player_m && !QS.get('lowfig') && !QS.get('nofig') && !COARSE);
  const clips = {};
  let da = false;
  function lade(art, name) {
    if (art === 'figur') {
      const f = DATEI[name] || PM.player_m;
      return CHL.loadAsync(BASE + 'chars/' + f).then(gl => {
        prepModel(gl.scene, 1.8); // the app's look for skin, cloth and hair; the size follows in gg/gg_hand_rig.js
        return gl;
      });
    }
    if (art === 'clips') {
      if (!clips[name]) {
        const FL = new THREE.FileLoader();
        FL.setResponseType('json');
        clips[name] = FL.loadAsync(BASE + 'chars/' + (PM[name] || PM.pclips_m)).catch(e => {
          delete clips[name];
          throw e;
        });
      }
      return clips[name];
    }
    if (art === 'modell') {
      // the stock lists its models under names of its own: the one with this file
      const id = Object.keys(MODELS).find(k => MODELS[k].file === name + '.glb.json');
      return id ? new Promise(ok => loadModel(id, ok)) : Promise.resolve(null);
    }
    return Promise.reject(new Error('gg_hand_app: ' + art));
  }
  // o: what the caller wants otherwise (its own scene, ground …)
  function an(o = {}) {
    if (!geht) return false;
    if (!da || o.scene)
      GGHAND.umgebung({
        scene,
        lade,
        boden: (x, y) => KERN.ground(x, y),
        dirty: () => markDirty(false, true),
        mat: plain,
        cam,
        schatten: true,
        ...o,
      });
    da = true;
    return true;
  }
  return { an, geht, lade };
})();
window.GGHANDAPP = GGHANDAPP;
