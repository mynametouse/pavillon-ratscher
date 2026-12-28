// ===================== v26-blick: the blossoms of the planned trees and shrubs, far and near (GPBLNAH) =====================
// gplan/gplan_3d.js hands over which plants bloom and where their bunches sit. All of them are drawn as one instanced mesh of simple bunches (GPBLFORM.strauss);
// a plant within some eight metres (V55: nearer where each flower is small – a lilac's florets are dust from five) gets its own flowers instead (GPBLFORM.bauen): one mesh of its own, built in small steps while one walks up to it, kept until
// the plan changes. The insects find them there (geometry.userData.blueten, tiere/insekten.js). Both wear the material of the leaves – matt, light comes through
// – painted beside the leaf picture: no shader program more. While the years run (flott) nothing is built.
//   GPBLNAH.setze(G, P, o)   G the group; P [{ id, seed, hex, x, y, z: its foot, c: [x, y, z] the middle of its crown, r: the crown's radius, s, f, L: [[x, y, z, s] …]
//                            the bunches (three's axes) }] – o.flott: only the simple ones
//   GPBLNAH.S                { nah: plants with their own flowers now, tris: what they have, fern: simple bunches drawn }        ?nobluetennah   off
import * as THREE from 'three';
import { cam, QS } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { blattStoff, TREES } from '../garden/trees.js';
import { GPBLFORM } from './gp_bluete_form.js';
export const GPBLNAH = (() => {
  const AN = 8,
    AUS = 10.5, // (metres from the crown's rim: in, out again)
    HOECHSTENS = 7,
    GRENZE = 24000, // triangles a plant
    JE = 16, // bunches a step
    S = { nah: 0, tris: 0, fern: 0, an: !QS.has('nobluetennah') },
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    O = new THREE.Vector3(),
    G3 = new THREE.Vector3(),
    R3 = new THREE.Vector3(),
    AUF = new THREE.Vector3(0, 1, 0),
    F = new THREE.Color(),
    FERTIG = new Map(); // key → mesh, while the plan stays as it is
  let G = null,
    P = [],
    fern = null,
    stoff = null,
    bau = null, // the plant whose flowers are being built: { p, lauf }
    t = 0,
    flott = false;
  const netz = b => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(b.col, 3));
    if (b.idx) g.setIndex(new THREE.BufferAttribute(b.idx, 1));
    return g;
  };
  function material() {
    if (stoff) return stoff;
    const K = TREES.oakA || TREES.ash || Object.values(TREES)[0];
    if (!K || !K.leaf || !K.leaf.map) return null;
    return (stoff = blattStoff(K.leaf.map, 0xffffff));
  }
  let FORM = null;
  function instanzen(g, m, n) {
    const im = new THREE.InstancedMesh(g, m, n);
    im.setColorAt(0, F.setRGB(1, 1, 1));
    im.castShadow = false;
    im.receiveShadow = true;
    im.userData.noMerge = true;
    return im;
  }
  // Is the whole list still on its way to the graphics card? Then no part of it may be named, or that part alone would go there and the blossoms of the
  // garden before would keep floating in the air (26.12.2026: seen when a finished garden was changed for another).
  let voll = true;
  // the simple bunches of plant p: there, or not (its own flowers stand)
  function einfach(p, da) {
    const a = fern.instanceMatrix;
    for (let i = 0; i < p.L.length; i++) {
      const [x, y, z, s] = p.L[i],
        q = da ? s : 0;
      O.set(x, y, z);
      if (p.rispe) {
        // (V55: a panicle grows from its shoot, out of the crown, as its near one does)
        const a = x - p.c[0],
          b = (y - p.c[1]) * 0.8,
          c = z - p.c[2],
          l = Math.hypot(a, b, c) || 1,
          r = GPBLFORM.achse(p.rispe, [a / l, b / l + 0.45, c / l]);
        Q.setFromUnitVectors(AUF, R3.set(...r));
        O.addScaledVector(R3, s * p.f * 0.8);
      } else Q.setFromAxisAngle(AUF, ((p.i0 + i) * 2.4) % 6.283);
      fern.setMatrixAt(p.i0 + i, M.compose(O, Q, G3.set(q, q * p.f, q)));
    }
    if (!voll) a.addUpdateRange(p.i0 * 16, p.L.length * 16);
    a.needsUpdate = true;
  }
  const zeigt = (p, an) => {
    if (p.an === an) return;
    p.an = an;
    if (p.me) p.me.visible = an;
    einfach(p, !an);
    S.nah += an ? 1 : -1;
    S.tris += (an ? 1 : -1) * (p.me ? p.me.userData.tris : 0);
    markDirty();
  };
  function weg(me) {
    if (me.parent) me.parent.remove(me);
    me.geometry.dispose();
    me.dispose();
  }
  function setze(gruppe, liste, o = {}) {
    G = gruppe;
    flott = !!o.flott;
    bau = null;
    S.nah = S.tris = 0;
    P = liste.filter(p => p.L.length);
    let n = 0;
    const da = new Set();
    for (const p of P) {
      p.i0 = n;
      n += p.L.length;
      const Q0 = GPBLFORM.rezept(p.id);
      p.nah = Q0 && Q0.fern ? Math.min(AN, Math.max(2.5, Q0.d * 160)) : AN;
      p.rispe = Q0 && Q0.fern && Q0.art === 'traube' ? Q0 : null;
      p.an = false;
      const a = p.L[0];
      p.key = [
        p.id,
        p.seed,
        p.hex,
        p.L.length,
        p.x.toFixed(2),
        p.y.toFixed(2),
        a[0].toFixed(2),
        a[1].toFixed(2),
        a[3].toFixed(3),
      ].join('|');
      p.me = FERTIG.get(p.key) || null;
      if (p.me) {
        p.me.visible = false;
        da.add(p.key);
      }
    }
    if (!flott)
      for (const [k, me] of FERTIG)
        if (!da.has(k)) {
          weg(me);
          FERTIG.delete(k);
        }
    S.fern = n;
    if (!n) {
      if (fern) fern.visible = false;
      return;
    }
    const m = material();
    if (!m) return;
    if (!fern || fern.instanceMatrix.count < n) {
      if (fern) {
        G.remove(fern);
        fern.dispose();
      }
      fern = instanzen(FORM || (FORM = netz(GPBLFORM.strauss())), m, Math.max(64, n * 2));
      fern.name = 'gplan: Blüten';
      fern.instanceMatrix.onUpload(() => (voll = false));
      G.add(fern);
    }
    fern.instanceMatrix.clearUpdateRanges();
    voll = true;
    for (const p of P) {
      F.set(p.hex);
      for (let i = 0; i < p.L.length; i++) fern.setColorAt(p.i0 + i, F);
      einfach(p, true);
    }
    fern.instanceColor.needsUpdate = true;
    fern.count = n;
    fern.visible = true;
    fern.computeBoundingSphere();
    t = 9;
  }
  // from the plant's foot: what lies near it keeps all its digits
  const ort = p => {
    const [cx, cy, cz] = p.c;
    return p.L.map(([x, y, z]) => {
      const a = x - cx,
        b = (y - cy) * 0.8,
        c = z - cz,
        l = Math.hypot(a, b, c) || 1;
      return [x - p.x, y - p.z, z + p.y, a / l, b / l, c / l];
    });
  };
  const weit = p => Math.hypot(cam.position.x - p.c[0], cam.position.y - p.c[1], cam.position.z - p.c[2]) - p.r;
  function takt(dt) {
    if (!S.an || flott || !P.length || !fern || !G.visible || !G.parent) return;
    if (bau) {
      const q = bau.lauf.next();
      if (!q.done) return;
      const { p } = bau,
        me = instanzen(netz(q.value), stoff, 1);
      bau = null;
      me.setMatrixAt(0, M.makeTranslation(p.x, p.z, -p.y));
      me.name = 'gplan: Blüten nah';
      me.userData.tris = q.value.n;
      me.geometry.userData.blueten = q.value.blueten;
      me.geometry.userData.art = 'apfel';
      p.me = me;
      me.visible = false;
      FERTIG.set(p.key, me);
      G.add(me);
      zeigt(p, true);
      return;
    }
    if ((t += dt) < 0.3) return;
    t = 0;
    let neu = null,
      da = 0;
    for (const p of P) {
      const d = weit(p);
      if (p.an && d > p.nah + AUS - AN) zeigt(p, false);
      if (p.an) da++;
      else if (d < p.nah && (!neu || d < neu.d)) neu = { p, d };
    }
    if (!neu || da >= HOECHSTENS) return;
    if (neu.p.me) return zeigt(neu.p, true);
    let k = 7;
    for (const c of String(neu.p.seed)) k = (Math.imul(k, 31) + c.charCodeAt(0)) | 0;
    bau = { p: neu.p, lauf: GPBLFORM.bauen(neu.p.id, neu.p.hex, ort(neu.p), k, { max: GRENZE, je: JE }) };
  }
  KERN.tick(takt, 'gplan/blueten');
  return { setze, S, takt };
})();
window.GPBLNAH = GPBLNAH;
