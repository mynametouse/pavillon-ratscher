// ===================== natur-innen: the things of a room in few draw calls (GGINNENBUENDEL) =====================
// A ready room has 12 … 25 things of one to six meshes each. When all of them are there and nobody is furnishing the room, what stands still is drawn as one
// mesh per material (twice: the big things, and the small ones only from near). The things' own groups stay as they are – picked by the ray, used,
// switched –, only their meshes rest (visible = false; three's ray does not look at that). Lamps, embers, flames and cords stay on their own. Undone at once
// when a thing is chosen, the room is furnished or loaded anew. The same material objects: no new shader program.
// sichtbar(): from outside a closed house is looked into only where an opening faces the camera.
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { markDirty } from '../core/assets.js';
export const GGINNENBUENDEL = (() => {
  const S = { an: true, gebaut: 0, ms: 0, msMax: 0 };
  const NAH = 7; // m from the room's walls: the small things
  const kleinD = d => !!d.klein || Math.max(d.mass[0], d.mass[1], d.mass[2]) < 0.4;
  const geht = m =>
    m.isMesh &&
    !m.isInstancedMesh &&
    !m.isSkinnedMesh &&
    !Array.isArray(m.material) &&
    !m.material.vertexColors &&
    !m.userData.flamme &&
    !m.userData.leucht &&
    !m.userData.seil &&
    !m.userData.teil &&
    !m.userData.eigen &&
    m.geometry.attributes.position &&
    m.geometry.attributes.normal &&
    m.geometry.attributes.uv &&
    !Object.keys(m.geometry.morphAttributes).length;
  const V = new THREE.Vector3(),
    M4 = new THREE.Matrix4(),
    INV = new THREE.Matrix4(),
    N3 = new THREE.Matrix3();
  function baue(E) {
    const t0 = performance.now(),
      by = new Map(),
      ruht = [];
    E.group.updateWorldMatrix(true, true);
    INV.copy(E.group.matrixWorld).invert();
    for (const t of E.things) {
      if (!t.g) continue;
      const k = kleinD(t.d) ? 1 : 0;
      t.g.traverse(m => {
        if (!m.visible || !geht(m)) return;
        const key = m.material.uuid + '|' + k + '|' + m.renderOrder;
        if (!by.has(key)) by.set(key, { mat: m.material, k, ro: m.renderOrder, L: [], n: 0 });
        const b = by.get(key),
          g = m.geometry,
          n = g.index ? g.index.count : g.attributes.position.count;
        b.L.push([m, n]);
        b.n += n;
        ruht.push(m);
      });
    }
    const gross = new THREE.Group(),
      klein = new THREE.Group();
    for (const b of by.values()) {
      const P = new Float32Array(b.n * 3),
        N = new Float32Array(b.n * 3),
        U = new Float32Array(b.n * 2);
      let o = 0;
      for (const [m, n] of b.L) {
        const g = m.geometry,
          ix = g.index,
          p = g.attributes.position,
          nn = g.attributes.normal,
          uv = g.attributes.uv;
        M4.multiplyMatrices(INV, m.matrixWorld);
        N3.getNormalMatrix(M4);
        for (let i = 0; i < n; i++, o++) {
          const j = ix ? ix.getX(i) : i;
          V.fromBufferAttribute(p, j).applyMatrix4(M4);
          P[o * 3] = V.x;
          P[o * 3 + 1] = V.y;
          P[o * 3 + 2] = V.z;
          V.fromBufferAttribute(nn, j).applyMatrix3(N3).normalize();
          N[o * 3] = V.x;
          N[o * 3 + 1] = V.y;
          N[o * 3 + 2] = V.z;
          U[o * 2] = uv.getX(j);
          U[o * 2 + 1] = uv.getY(j);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.computeBoundingSphere();
      const me = new THREE.Mesh(g, b.mat);
      me.castShadow = false;
      me.receiveShadow = true;
      me.renderOrder = b.ro;
      me.raycast = () => {};
      me.userData.noMerge = true;
      (b.k ? klein : gross).add(me);
    }
    for (const m of ruht) {
      m.visible = false;
      m.userData.ruht = true;
    }
    gross.name = 'gginnen-buendel';
    klein.name = 'gginnen-buendel-klein';
    E.group.add(gross, klein);
    E.buendel = { gross, klein, ruht, calls: gross.children.length + klein.children.length };
    S.gebaut++;
    S.ms = +(performance.now() - t0).toFixed(1);
    S.msMax = Math.max(S.msMax, S.ms);
    markDirty(true);
  }
  function loese(E) {
    const B = E && E.buendel;
    if (!B) return;
    E.buendel = null;
    for (const g of [B.gross, B.klein]) {
      if (g.parent) g.parent.remove(g);
      for (const m of g.children) m.geometry.dispose();
    }
    for (const m of B.ruht) {
      m.visible = true;
      m.userData.ruht = false;
    }
    markDirty(true);
  }
  // chosen thing or furnishing: the things must be movable one by one
  function inArbeit(id) {
    const X = window.GGEINR;
    if (X && X.id === id) return true;
    const s = window.GG && GG.on && GG.sel;
    return !!s && s.art === 'moebel' && String(s.id).split(':')[0] === String(id);
  }
  function takt(E) {
    if (!S.an || E.L.it.typ === 'ding' || inArbeit(E.id)) {
      if (E.buendel) loese(E);
      return;
    }
    if (!E.buendel) {
      if (!E.wait && E.group.visible && E.things.length > 2) baue(E);
      return;
    }
    const v = abstand(E.L) < NAH;
    if (E.buendel.klein.visible !== v) {
      E.buendel.klein.visible = v;
      markDirty(true);
    }
  }
  // the camera in the building's frame
  function lokal(L) {
    const p = cam.position,
      dx = p.x - L.r.cx,
      dy = -p.z - L.r.cy;
    return [dx * L.r.c + dy * L.r.s, -dx * L.r.s + dy * L.r.c];
  }
  function abstand(L) {
    const [x, y] = lokal(L),
      R = L.B.innen.raum;
    return Math.hypot(
      Math.max(0, Math.abs(x) - R.w / 2),
      Math.max(0, Math.abs(y) - R.d / 2),
      Math.max(0, cam.position.y - L.gz - 4)
    );
  }
  function sichtbar(L) {
    const f = L.B.facts || {},
      R = L.B.innen && L.B.innen.raum;
    if (
      !S.an ||
      !R ||
      !R.tuer ||
      !f.geschlossen ||
      f.glas ||
      f.anbau ||
      R.veranda ||
      (L.B.o && L.B.o.oeff) ||
      inArbeit(L.it.id)
    )
      return true;
    const [x, y] = lokal(L);
    if (Math.abs(x) < R.w / 2 + 0.3 && Math.abs(y) < R.d / 2 + 0.3) return true;
    const offen = w => w === 'v' || R.fenster.some(q => q.wand === w);
    return (
      (y > R.d / 2 && offen('v')) ||
      (y < -R.d / 2 && offen('h')) ||
      (x < -R.w / 2 && offen('l')) ||
      (x > R.w / 2 && offen('r'))
    );
  }
  function schalte(an) {
    S.an = !!an;
    markDirty(true);
  }
  return { S, takt, loese, sichtbar, schalte, NAH };
})();
window.GGINNENBUENDEL = GGINNENBUENDEL;
