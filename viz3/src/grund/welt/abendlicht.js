// ===================== planer: the evening round the houses of today (ABENDLICHT) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, in dem auf den Wiesen … alles was sozusagen gemütlich macht“.
// The panes of these houses shine in the evening (grund/bau/), but their light stopped at the glass: the terrace before a lit door lay in the dark, and „Lampenabend“ had no lamp.
// 1. Out of the lit openings of the ground floor light falls onto the ground, and round the lamp at the front door the wall is bright. As at the bungalow of the other garden and at
//    planned houses (garden/details_haus1_licht.js FENSTERLICHT) no light and no program of its own: a picture multiplies what is drawn behind it, colour × (1 + light). A net for
//    each house of the property, which goes with it when it is moved or taken away, and one for all the neighbours'. Built with the first evening, laid anew where the ground changed.
// 2. The light of dusk is a photographed violet sky, and the garden's moods turn it to blue (render/stimmung.js). Grey things that look up took all of it: a slate roof was royal blue,
//    a road looked like the brook. Part of that is taken back here; the sky itself stays as it is.
// 3. The leaves of a crown throw the sun's light on from one to the next. Without a sun there is nothing to throw on, yet crowns kept it: at dusk they were brighter than the lawn.
//   ABENDLICHT.netze   the nets there are      ABENDLICHT.neu()   laid again
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { BAUMLICHT } from '../../garden/baum_licht.js';
import { FENSTERLICHT } from '../../garden/details_haus1_licht.js';
import { STIMFARBE } from '../../render/render.js';
import { STIMMUNG } from '../../render/stimmung.js';
import { ABEND } from '../../time/abend.js';
import { DN } from '../../time/daynight.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { ABENDLICHTREIN as REIN } from './abendlicht_rein.js';
export const ABENDLICHT = (() => {
  const HOCH = 0.14, // m over the ground: the short grass is lit with it
    WEIT = 160; // m: no light round houses further away
  let netze = [],
    k = 0,
    acc = 9,
    M = null;
  // ---------------- the colour of the sky's light ----------------
  const vorher = DN.hook.look;
  DN.hook.look = (L, s) => {
    if (vorher) vorher(L, s);
    const q = STIMMUNG.aktiv() && STIMMUNG.S.L,
      F = q && REIN.farbe(q);
    BAUMLICHT.RUNDUM.value = F ? F.laub : 1;
    if (!F) return;
    for (let i = 0; i < 3; i++) {
      L.tint[i] *= F.bild[i];
      STIMFARBE.s[i] += (F.schatten[i] - STIMFARBE.s[i]) * F.k;
    }
  };
  // ---------------- the light that falls out ----------------
  const uv = (f, u, v) => [(f * 64 + 0.8 + u * 62.4) / 192, (0.8 + v * 62.4) / 64];
  function netz(Q, hoehe, wohin, fern) {
    const p = [],
      t = [],
      c = [],
      ix = [],
      punkt = (x, y, z, f, u, v, stark) => {
        p.push(x, z, -y);
        t.push(...uv(f, u, v));
        c.push(stark, stark, stark);
        return p.length / 3 - 1;
      };
    for (const q of Q) {
      for (const { stark, feld, N } of REIN.flecken(q, fern)) {
        const I = N.map(r => r.map(([x, y, u, v, z = hoehe(x, y) + HOCH]) => punkt(x, y, z, feld, u, v, stark)));
        for (let j = 0; j + 1 < I.length; j++)
          for (let i = 0; i + 1 < I[j].length; i++) {
            const [a, b, d, e] = [I[j][i], I[j][i + 1], I[j + 1][i], I[j + 1][i + 1]];
            ix.push(a, d, b, b, d, e);
          }
      }
      if (q.lampe) {
        const { stark, feld, F } = REIN.schimmer(q),
          I = F.map(([x, y, z, u, v]) => punkt(x, y, z, feld, u, v, stark));
        for (let i = 1; i + 1 < I.length; i++) ix.push(I[0], I[i], I[i + 1]);
      }
    }
    if (!ix.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    if (!M) (M = FENSTERLICHT.stoff()).vertexColors = true;
    const me = new THREE.Mesh(g, M);
    me.name = 'abendlicht';
    me.castShadow = me.receiveShadow = false;
    me.renderOrder = 3;
    me.raycast = () => {}; // a click on the lawn before a window is a click on the lawn
    me.userData.noMerge = true;
    wohin.add(me);
    netze.push(me);
  }
  function weg() {
    for (const me of netze) {
      me.removeFromParent();
      me.geometry.dispose();
    }
    netze = [];
  }
  function neu() {
    weg();
    for (const G of HAEUSER.dinge.values()) netz(G.userData.lichter || [], KERN.ground, G);
    const U = HAEUSER.umgebung;
    if (U) netz((U.userData.lichter || []).filter(q => Math.hypot(q.x, q.y) < WEIT), GELAENDE.hoehe, scene, true); // prettier-ignore
    zeig();
  }
  const farbe = () => M && M.color.setRGB(6.4 * k, 4.3 * k, 2.0 * k);
  function zeig() {
    farbe();
    for (const me of netze) me.visible = k > 0.01;
    markDirty();
  }
  KERN.on('boden:geformt', () => (k > 0.01 ? neu() : weg()));
  KERN.on('haus:anders', () => netze.length && (k > 0.01 ? neu() : weg())); // (its light hung on the house that went: haeuser.js)
  KERN.tick(dt => {
    if ((acc += dt) < 0.2 && !ABEND.laeuft) return;
    acc = 0;
    // (with the panes: grund/bau/bau_wand_stoff.js)
    const n = Math.round(Math.max(0, (ABEND.haus - 0.15) / 0.85) * 50) / 50;
    if (n === k) return;
    k = n;
    if (k > 0.01 && !netze.length) neu();
    else zeig();
  }, 'grund/abendlicht');
  return {
    neu,
    get netze() {
      return netze;
    },
    get k() {
      return k;
    },
  };
})();
window.ABENDLICHT = ABENDLICHT;
