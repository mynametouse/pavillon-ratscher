// ===================== natur-stimmung: the garden at dusk – lit windows, lamps, the glow on the ground (STIMLAMPEN) =====================
// When the light goes the lamps come on by themselves while one is in the garden mode: the bungalow's, the wooden house's, the caravan's,
// the porch lamp (their switches as before, garden/garten_in.js – one shared point light, no new one). What a real light would do round
// them is painted: the window panes of the lit buildings glow warm (the panes' own shapes once more, in a plain warm colour), so do those of
// the planned houses, and a warm patch lies on the grass under the porch lamp and round a burning fire, breathing with the flames.
// By day, and when the mode ends, the lamps this module lit go out again; one that somebody switched by hand is left alone.
// Other modules of the garden paint evening light of their own; where one is there this one only switches the lamps on:
//   FENSTERLICHT (garden/details_haus1_licht.js)   the bungalow's windows, the pools under the lanterns
//   'haus2:schein' (garden/details_haus2.js)        the wooden house, the caravan
//   GGABEND (gg/gg_dinge_abend.js)                  a fire lights what sits round it
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { GARTEN } from '../garden/garten_in.js';
import { worldOf } from '../garden/site_base.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGFEUER } from '../gg/gg_feuer.js';
import { STIMMUNG } from './stimmung.js';
export const STIMLAMPEN = (() => {
  // which lamp stands for the windows of which building (GPLAN.site() keys; the caravan has no footprint: a circle round it)
  const HAUS = { bungalow: 'bungalow', holzhaus: 'holzhaus', wohnwagen: null };
  const S = { an: false, k: 0, meine: new Set(), scheiben: 0, feuer: [], acc: 0, fest: false };
  let GM = null,
    FM = null,
    PG = null;
  const PANES = [], // { m, lampe } – lampe null: a planned house
    FLECK = []; // { m, x, y, r, q (fire) }
  const boden = (x, y) => {
    const z = KERN.ground(x, y);
    return Number.isFinite(z) ? z : 0;
  };
  const still = m => {
    m.castShadow = m.receiveShadow = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
  };
  function mats() {
    if (GM) return;
    // (one white pixel as its picture: the same kind of material as the soft clouds of gg/gg_feuer.js – no program of its own)
    const w = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    w.needsUpdate = true;
    GM = new THREE.MeshBasicMaterial({
      map: w,
      color: 0xffb35c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, a] of [
      [0, 0.85],
      [0.18, 0.55],
      [0.4, 0.24],
      [0.7, 0.07],
      [1, 0],
    ])
      g.addColorStop(r, `rgba(255,255,255,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    FM = () =>
      new THREE.MeshBasicMaterial({
        map: t,
        color: 0xff9a40,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    PG = new THREE.PlaneGeometry(1, 1);
  }
  const drin = (x, y, F) => {
    let d = false;
    for (let i = 0, j = F.length - 1; i < F.length; j = i++)
      if (F[i][1] > y !== F[j][1] > y && x < ((F[j][0] - F[i][0]) * (y - F[i][1])) / (F[j][1] - F[i][1]) + F[i][0])
        d = !d;
    return d;
  };
  // the panes: every glass mesh whose middle lies in a building that has a lamp, and the glass of the planned houses
  function sammle() {
    for (const p of PANES) if (p.m.parent) p.m.parent.remove(p.m);
    PANES.length = 0;
    const st = GPLAN.site() || {},
      b = new THREE.Box3(),
      c = new THREE.Vector3(),
      cw = GARTEN.lamps.find(l => l.key === 'wohnwagen'),
      cp = cw && worldOf(cw.b, cw.lx, cw.ly),
      neu = [],
      fremd = []; // where somebody else paints lit windows: [x, y]
    scene.traverse(o => {
      if (o.isMesh && (o.name === 'fensterlicht' || o.name === 'haus2:schein')) {
        const g = o.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        b.copy(g.boundingBox).applyMatrix4(o.matrixWorld).getCenter(c);
        fremd.push([c.x, -c.z]);
      }
    });
    // (its windows are painted by the building's own module: one of their pictures lies on or right beside it)
    const eigen = (x, y, r) => fremd.some(q => Math.hypot(q[0] - x, q[1] - y) < r + 2),
      mitte = F => [F.reduce((q, p) => q + p[0], 0) / F.length, F.reduce((q, p) => q + p[1], 0) / F.length],
      belegt = new Set();
    if (cp && eigen(cp[0], cp[1], 2)) belegt.add('wohnwagen');
    for (const [lampe, key] of Object.entries(HAUS))
      for (const q of st.buildings || [])
        if (key && q.key === key && q.foot) {
          const m = mitte(q.foot);
          if (eigen(m[0], m[1], Math.hypot(q.foot[0][0] - m[0], q.foot[0][1] - m[1]))) belegt.add(lampe);
        }
    S.fremd = [...belegt];
    scene.traverse(o => {
      if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.geometry || o.name.startsWith('farb:')) return;
      const m = o.material;
      if (!m.transparent || m.isMeshBasicMaterial || !(m.opacity < 0.7) || m.roughness > 0.4) return;
      if (!o.geometry.attributes.position || !o.geometry.attributes.position.count) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(c);
      const hoch = b.max.y - b.min.y,
        x = c.x,
        y = -c.z;
      if (hoch < 0.25 || Math.hypot(x, y) > 45) return;
      if (o.material === MAT.glass) {
        for (const l of GB3D.LIVE.values())
          if (
            l.B &&
            l.B.innen &&
            (l.group === o.parent || l.group === o.parent?.parent || l.group === o.parent?.parent?.parent)
          )
            return void neu.push([o, null]);
      }
      if (cp && Math.hypot(x - cp[0], y - cp[1]) < 1.2) return void neu.push([o, 'wohnwagen']);
      for (const [lampe, key] of Object.entries(HAUS))
        for (const q of st.buildings || [])
          if (key && q.key === key && q.foot && drin(x, y, q.foot)) return void neu.push([o, lampe]);
    });
    for (const [o, lampe] of neu) {
      if (belegt.has(lampe)) continue;
      const m = still(new THREE.Mesh(o.geometry, GM));
      m.name = 'stimmung-fenster';
      m.renderOrder = 3;
      o.add(m);
      PANES.push({ m, lampe });
    }
    S.scheiben = PANES.length;
  }
  function flecken(zeigen = true) {
    const da = [];
    for (const l of GARTEN.lamps)
      if (l.key === 'aussen' && !window.FENSTERLICHT && GARTEN.isOn(l.key)) {
        const p = worldOf(l.b, l.lx + 0.5, l.ly);
        da.push({ id: 'l:' + l.key, x: p[0], y: p[1], r: 2.6, q: null });
      }
    for (const q of GGFEUER.Q.values())
      if (q.brennt && q.art === 'feuer' && !window.GGABEND) {
        const l = GB3D.LIVE.get(q.id);
        if (!l) continue;
        const p = GB3D.toSite(l.r, q.x, q.y);
        da.push({ id: 'f:' + q.key, x: p[0], y: p[1], r: 3.4, q });
      }
    if (!zeigen) da.length = 0;
    // (kept, new, gone)
    for (let i = FLECK.length - 1; i >= 0; i--)
      if (!da.some(d => d.id === FLECK[i].id)) {
        scene.remove(FLECK[i].m);
        FLECK[i].m.material.dispose();
        FLECK.splice(i, 1);
        markDirty();
      }
    for (const d of da) {
      if (FLECK.some(f => f.id === d.id)) continue;
      d.m = still(new THREE.Mesh(PG, FM()));
      d.m.name = 'stimmung-schein';
      d.m.rotation.x = -Math.PI / 2;
      d.m.scale.set(d.r * 2, d.r * 2, 1);
      d.m.position.copy(V(d.x, d.y, boden(d.x, d.y) + 0.07));
      d.m.renderOrder = 3;
      scene.add(d.m);
      FLECK.push(d);
      markDirty();
    }
  }
  function aus() {
    for (const k of S.meine) if (GARTEN.isOn(k)) GARTEN.set(k, false, true);
    S.meine.clear();
    S.k = 0;
    if (GM) GM.opacity = 0;
    for (const p of PANES) p.m.visible = false;
  }
  let neu = true,
    t = 0;
  for (const e of ['gbau:geaendert', 'phase']) KERN.on(e, () => (neu = true));
  function takt(dt) {
    t += dt;
    S.acc += dt;
    if (S.acc < 0.3) {
      flackern();
      return;
    }
    S.acc = 0;
    const L = STIMMUNG.aktiv() ? STIMMUNG.S.L : null,
      k = L ? Math.max(L.blau, L.nacht) : 0,
      an = k > (S.an ? 0.18 : 0.3);
    if (an !== S.an) {
      S.an = an;
      if (an) {
        mats();
        neu = true;
        for (const key of ['bungalow', 'holzhaus', 'wohnwagen', 'aussen'])
          if (GARTEN.lamps.some(l => l.key === key && !(l.b && l.b.weg)) && !GARTEN.isOn(key)) {
            GARTEN.set(key, true, true);
            S.meine.add(key);
          }
      } else aus();
      markDirty();
    }
    if (!an) {
      // by day only the faint breath of a fire that burns
      if (FLECK.length || (L && GGFEUER.Q.size)) {
        mats();
        flecken(!!L);
        schein(0.35);
      }
      return;
    }
    if (neu) {
      neu = false;
      sammle();
    }
    S.k = k;
    const op = Math.round(100 * (0.45 + 0.5 * k)) / 100;
    if (GM.opacity !== op) {
      GM.opacity = op;
      markDirty();
    }
    for (const p of PANES) {
      const v = !p.lampe || GARTEN.isOn(p.lampe);
      if (p.m.visible !== v) {
        p.m.visible = v;
        markDirty();
      }
    }
    flecken();
    schein(k);
  }
  let hell = 0;
  function schein(k) {
    hell = k;
    for (const f of FLECK) if (!f.q) f.m.material.opacity = 0.3 * k;
  }
  // the fire's patch breathes with the flames (they ask for the pictures themselves, gg/gg_feuer.js)
  function flackern() {
    for (const f of FLECK)
      if (f.q)
        f.m.material.opacity =
          (0.12 + 0.42 * hell) * (0.8 + 0.12 * Math.sin(t * 11.3) * Math.sin(t * 6.1 + 1) + 0.08 * Math.sin(t * 3.7));
  }
  // the mood „Lampenabend“ lights the fires that are there (planned fire places, bowls) and puts out again what it lit
  const MEINE = [];
  KERN.on('stimmung', e => {
    const abend = e && e.mood === 'lampen';
    if (abend) {
      for (const [key, q] of GGFEUER.Q)
        if (q.art === 'feuer' && !q.brennt) {
          q.holz = 1;
          if (GGFEUER.anzuenden(key)) MEINE.push(q);
        }
    } else while (MEINE.length) MEINE.pop().rest = 0.01;
  });
  KERN.tick(takt, 'render/stimmung_lampen');
  return {
    S,
    PANES,
    FLECK,
    state: () => ({ an: S.an, k: S.k, meine: [...S.meine], scheiben: PANES.length, flecken: FLECK.map(f => f.id) }),
  };
})();
window.STIMLAMPEN = STIMLAMPEN;
