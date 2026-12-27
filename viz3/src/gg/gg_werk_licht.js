// ===================== V53: the workshop after dark (GGWLICHT) =====================
// Falko, 27.12.2026, 9:35: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt.“ Every hall has its LED battens (fert/fert_licht.js, gg/gg_dinge_licht.js
// ledleiste). Here is said when they burn: after dark, as long as somebody is in there or looks at it – on foot near them, in the area „Werkstatt“, in one of the films –, and twenty seconds
// longer, as with a motion sensor. Nobody there: dark, and the few places for small lights (core/assets.js NAHLICHT) stay with the lanterns of the garden. Today's lean-to follows the same rule.
// The clear sheets in the roof glow with it: from outside one sees that somebody is still at work. And each hangs by two wires from what is over it.
//   GGWLICHT.soll(it)   should the batten of this thing burn        .S { an: somebody is there, k: how much the roof glows }
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { GARAGE } from '../garden/garage.js';
import { WLAMP } from '../garden/workshop_lamp.js';
import { ABEND } from '../time/abend.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGNUTZEN } from './gg_nutzen.js';
export const GGWLICHT = (() => {
  const S = { an: false, k: 0, seit: 99 };
  const NAH = 8; // metres
  // the area is open, or a film plays in the workshop
  function schaut() {
    const w = window;
    return !!((w.GGWB && w.GGWB.an) || (w.GGFBLOCK && w.GGFBLOCK.S.an) || (w.GGFRAESE && w.GGFRAESE.S.an) || (w.GGRUNDGANG && w.GGRUNDGANG.an && w.GGRUNDGANG.werk)); // prettier-ignore
  }
  const istLeiste = it => it.typ === 'ding' && !!it.o && (it.o.moebel || []).some(m => m.d === 'ledleiste');
  // lamps less than six metres from each other hang on one switch: who comes in at the gate has light to the far end
  let KREIS = new Map(); // thing → the first one of its circuit
  function kreise(L) {
    KREIS = new Map();
    for (const a of L) {
      if (KREIS.has(a.id)) continue;
      KREIS.set(a.id, a.id);
      const offen = [a];
      while (offen.length) {
        const q = offen.pop();
        for (const b of L)
          if (!KREIS.has(b.id) && Math.hypot(b.x - q.x, b.y - q.y) < 6) {
            KREIS.set(b.id, a.id);
            offen.push(b);
          }
      }
    }
  }
  const LETZT = new Map(); // circuit → when somebody was last near one of its lamps
  let uhr = 0;
  function soll(it) {
    if (!ABEND.drin) return false;
    return schaut() || uhr - (LETZT.get(KREIS.get(it.id)) ?? -99) < 20;
  }
  GGNUTZEN.arbeitslicht(soll);
  // looked at from above, without beams, the batten itself is not drawn, but it shines (a thing whose group is out of sight gives no light: gg/gg_dinge_schein.js) – so its single parts are
  // hidden, by both switches: the planned things' bundle looks at visible (gbau/gb_buendel.js), what is far or small at the layer (core/assets.js). Its parts can come a moment later
  function koerper(e, da) {
    e.group.visible = true;
    e.group.traverse(o => {
      const u = o.userData;
      if (!o.isMesh || !!u.fort === !da) return;
      u.fort = !da;
      o.layers.mask = da ? 1 : 0;
      if (!da) u.zeigte = o.visible;
      o.visible = da && u.zeigte !== false;
    });
  }
  // ---------------- the two wires it hangs by, up to the rafter or the boards over it ----------------
  // (how high that is over a point tells the model itself: straight up through the triangles of the halls and of the garage, whether they are drawn just now or not)
  const _m = new THREE.Matrix4(),
    _p = new THREE.Vector3(),
    _q = new THREE.Vector3();
  function darueber(netze, p) {
    let best = Infinity;
    for (const o of netze) {
      const g = o.geometry,
        A = g.attributes.position.array,
        I = g.index,
        n = I ? I.count : g.attributes.position.count,
        at = i => 3 * (I ? I.getX(i) : i);
      const { x, y, z } = _q.copy(p).applyMatrix4(_m.copy(o.matrixWorld).invert());
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox;
      if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z || y > b.max.y) continue;
      for (let i = 0; i < n; i += 3) {
        const a = at(i),
          c = at(i + 1),
          d = at(i + 2),
          ux = A[c] - A[a],
          uz = A[c + 2] - A[a + 2],
          vx = A[d] - A[a],
          vz = A[d + 2] - A[a + 2],
          D = ux * vz - uz * vx;
        if (Math.abs(D) < 1e-9) continue;
        const s = ((x - A[a]) * vz - (z - A[a + 2]) * vx) / D,
          t = ((z - A[a + 2]) * ux - (x - A[a]) * uz) / D;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const h = A[a + 1] + s * (A[c + 1] - A[a + 1]) + t * (A[d + 1] - A[a + 1]) - y;
        if (h > -0.02 && h < best) best = h;
      }
    }
    return best;
  }
  let ZINK = null;
  function draht(e, daecher) {
    const g = e.group.getObjectByName('ding:ledleiste'),
      u = g && g.userData;
    if (!g) return;
    const wo = [e.it.x, e.it.y].map(v => v.toFixed(2)).join();
    if (u.draht === wo) return;
    if (u.seil) {
      g.remove(u.seil);
      u.seil.geometry.dispose();
      u.seil = null;
    }
    g.updateWorldMatrix(true, false);
    const L = [-0.42, 0.42].map(x => [x, darueber(daecher(), _p.set(x, 0.16, 0).applyMatrix4(g.matrixWorld))]);
    // (the hall may come a moment after its lamps)
    if (L.some(q => q[1] > 2.5) && (u.versuch = (u.versuch || 0) + 1) < 24) return;
    u.draht = wo;
    const T = L.filter(q => q[1] > 0.02 && q[1] <= 2.5).map(([x, h]) => new THREE.BoxGeometry(0.005, h, 0.005).translate(x, 0.16 + h / 2, 0)); // prettier-ignore
    if (!T.length) return;
    ZINK = ZINK || plain({ color: 0x8d9396, roughness: 0.5 });
    const m = (u.seil = new THREE.Mesh(T.length > 1 ? mergeGeometries(T) : T[0], ZINK));
    m.name = 'draht';
    m.userData.ding = 'ledleiste'; // (drawn with its like: gbau/gb_buendel.js)
    g.add(m);
    markDirty(true);
  }
  // ---------------- the clear sheets of the roof ----------------
  let GLUT = null;
  function glut(k) {
    // (the same kind of material as the sheets by day, gbau/gb_3d.js wgsteg, only that it shines: no new shader program)
    GLUT = GLUT || plain({ color: 0xe9f1f2, roughness: 0.35, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true, emissive: 0xfff1de }); // prettier-ignore
    GLUT.emissiveIntensity = 0.62 * k;
    GLUT.opacity = 0.46 + 0.34 * k;
    return GLUT;
  }
  let acc = 0;
  KERN.tick(dt => {
    uhr += dt;
    acc += dt;
    if (acc < 0.25) return;
    acc = 0;
    WLAMP.S.wach = schaut();
    const L = [...GB3D.LIVE.values()];
    let N = null;
    const daecher = () => {
      if (N) return N;
      N = [];
      for (const g of [GARAGE.alt, ...L.filter(e => e.it.typ === 'werkschuppen').map(e => e.group)]) {
        g.updateMatrixWorld(true);
        g.traverse(o => o.isMesh && !o.isInstancedMesh && N.push(o));
      }
      return N;
    };
    const leisten = L.filter(e => istLeiste(e.it));
    kreise(leisten.map(e => e.it));
    if (P.mode === 'walk' && P.feet < 6) for (const { it } of leisten) if (Math.hypot(P.x - it.x, P.y - it.y) < NAH) LETZT.set(KREIS.get(it.id), uhr); // prettier-ignore
    for (const e of leisten) {
      draht(e, daecher);
      koerper(e, !(window.GGWOBEN && window.GGWOBEN.ohneBalken));
    }
    let k = 0;
    if (ABEND.drin) {
      S.an = leisten.some(e => soll(e.it));
      if (S.an) k = ABEND.haus;
    } else S.an = false;
    if (k === 0 && S.k === 0) return;
    const neu = Math.abs(k - S.k) > 0.01;
    S.k = k;
    if (k > 0) glut(k);
    let anders = neu;
    for (const e of L)
      if (e.it.typ === 'werkschuppen')
        for (const m of e.group.children) {
          if (!m.userData.lichtplatte) continue;
          const tag = m.userData.tagstoff;
          if (k > 0 && m.material !== GLUT) {
            m.userData.tagstoff = tag || m.material;
            m.material = GLUT;
            anders = true;
          } else if (k === 0 && tag && m.material !== tag) {
            m.material = tag;
            anders = true;
          }
        }
    if (anders) markDirty(true);
  }, 'gg/gg_werk_licht');
  return { S, soll, schaut };
})();
window.GGWLICHT = GGWLICHT;
