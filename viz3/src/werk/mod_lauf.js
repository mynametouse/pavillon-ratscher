// ===================== V25 maschinen: a machine of the draft switched on (MODLAUF) =====================
// On foot, where one stands to work with it, the action button offers „Einschalten“: the blade, the drum, the belt come up to speed and run on for a while after
// the switch, as heavy steel does; one hears it as one hears today's machines (the same loops, audio/audio.js). A compressor stops by itself when its vessel is
// full, a dust extractor within nine metres starts and stops with the machine. Whoever walks away or leaves the walk finds it switched off. Nothing of it is
// saved, nothing runs while no machine is on.
// What turns is the mesh gbau/gb_3d.js made of its own ('vsb:<name>:…', MODFORM los); a belt runs by its texture.
//   MODLAUF.schalte(id, an) · .laeuft(id) · .S (tests)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { PLAY, SFX } from '../game/play.js';
import { P } from '../game/walkable.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
export const MODLAUF = (() => {
  // los: the piece → [how, round which axis of the machine (x its width, y its depth, z up), rad/s] or ['lauf', m/s] – along the first of its two texture coordinates (MODFORM band)
  // ton: [loop, how loud, how fast]; aus: how long it runs on; bis: seconds until it stops by itself
  const ART = {
    'ws-blockbandsaege': { ton: ['saw_run', 0.9, 1], aus: 5, los: { band: ['lauf', 9] } },
    'ws-kappsaege': { ton: ['tablesaw_run', 0.6, 1.22], aus: 3, los: { blatt: ['dreh', 'x', -46] } },
    'ws-formatsaege': { ton: ['tablesaw_run', 0.8, 0.94], aus: 6, los: { blatt: ['dreh', 'x', -42] } },
    'ws-tischkreissaege': { ton: ['tablesaw_run', 0.85, 1.04], aus: 4, los: { blatt: ['dreh', 'x', -44] } },
    'ws-bandsaege': { ton: ['saw_run', 0.45, 1.18], aus: 5, los: { band: ['lauf', 11] } },
    'ws-hobel': { ton: ['planer', 0.85, 1], aus: 5, los: { welle: ['dreh', 'x', -38] } },
    'ws-trommelschleifer': { ton: ['sander', 0.75, 1], aus: 3, los: { trommel: ['dreh', 'x', 30], trommel2: ['dreh', 'x', 30], vorschub: ['lauf', 0.05] } }, // prettier-ignore
    'ws-breitband': { ton: ['sander', 0.8, 0.82], aus: 6, los: { vorschub: ['lauf', 0.08] } },
    'ws-kantenschleifer': { ton: ['sander', 0.6, 1.16], aus: 3, los: { band: ['lauf', 6] } },
    'ws-bohrmaschine': { ton: ['orbit', 0.35, 0.72], aus: 1.5, los: { spindel: ['dreh', 'z', 34] } },
    'ws-absaugung': { ton: ['thick_run', 0.5, 0.7], aus: 4, los: {} },
    'ws-kompressor': { ton: ['generator', 0.6, 1.25], aus: 0.6, bis: 45, los: {} },
    'ws-trockenkammer': { ton: ['orbit', 0.08, 0.4], aus: 3, los: { luefter: ['dreh', 'y', 16] } },
  };
  const NAH = 22,
    MEHR = 3; // so many at a time
  const S = { da: new Map(), an: 0 }; // id → { L, A, M: masch, an, w: speed 0 … 1, t, teile, acts }
  const ACHSE = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 0, -1), z: new THREE.Vector3(0, 1, 0) },
    Q = new THREE.Quaternion(),
    R = new THREE.Vector3();
  let pruef = 0,
    nr = 0;
  const name = Z => GBKAT.typ(Z.L.it.typ).name;
  function weg(id) {
    const Z = S.da.get(id);
    if (!Z) return;
    ruhe(Z);
    KERN.unact('maschine:' + id);
    S.da.delete(id);
  }
  // as it was built: its own geometry back, its loop ended
  function ruhe(Z) {
    Z.an = false;
    Z.w = 0;
    if (Z.ton) audio.stopLoop(Z.ton, 0.4);
    Z.ton = null;
    for (const e of Z.teile || []) {
      if (e.g0) {
        const g = e.m.geometry;
        e.m.geometry = e.g0;
        g.dispose();
      }
    }
    Z.teile = null;
    zaehle();
  }
  const zaehle = () => (S.an = [...S.da.values()].filter(Z => Z.an || Z.w > 0).length);
  function sammle() {
    for (const [id, Z] of S.da) if (GB3D.LIVE.get(id) !== Z.L) weg(id);
    for (const [id, L] of GB3D.LIVE) {
      if (S.da.has(id) || !ART[L.it.typ]) continue;
      const T = GBKAT.typ(L.it.typ),
        Z = {
          id,
          L,
          A: ART[L.it.typ],
          op: T.masch.frei(L.B.o).op,
          luft: T.masch.technik(L.B.o).luft > 0,
          saugt: L.it.typ === 'ws-absaugung',
          mit: false, // it runs because another one does
          an: false,
          w: 0,
          t: 0,
          teile: null,
          ton: null,
        };
      S.da.set(id, Z);
      KERN.act({
        id: 'maschine:' + id,
        r: 1.3,
        prio: -0.05,
        label: () =>
          P.mode !== 'walk' || PLAY.seat || !L.group.visible
            ? null
            : (Z.an ? 'Ausschalten · ' : 'Einschalten · ') + T.name,
        pos: () => {
          const [x, y] = GB3D.toSite(L.r, Z.op[0], Z.op[1]);
          return [x, y, L.group.position.y + 0.9];
        },
        run: () => {
          Z.mit = false;
          schalte(id, !Z.an);
        },
      });
    }
  }
  function schalte(id, an) {
    const Z = S.da.get(id);
    if (!Z || Z.an === !!an) return false;
    if (an && !Z.mit && S.an >= MEHR) return false;
    Z.an = !!an;
    Z.t = 0;
    const [x, y] = [Z.L.it.x, Z.L.it.y];
    SFX.click();
    if (an) {
      if (!Z.teile) {
        Z.teile = [];
        for (const m of Z.L.group.children) {
          const l = m.isMesh && Z.A.los[m.userData.vsb];
          if (!l) continue;
          if (l[0] === 'dreh') {
            if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
            Z.teile.push({ m, l, um: m.geometry.boundingBox.getCenter(new THREE.Vector3()), w: m.userData.mwW || 0 });
          } else {
            // (two of a kind share their geometry: only this one's belt runs)
            const g0 = m.geometry;
            m.geometry = g0.clone();
            Z.teile.push({ m, l, g0, s: 0 });
          }
        }
      }
      const [k, vol, rate] = Z.A.ton;
      Z.ton = `maschine:${id}:${++nr}`;
      audio.loopAt(Z.ton, k, x, y, { vol, ref: 5, rate: 0.45 * rate });
      audio.loopRate(Z.ton, rate, 0.6);
    } else if (Z.ton) {
      audio.loopRate(Z.ton, 0.35 * Z.A.ton[2], Z.A.aus * 0.35);
      audio.stopLoop(Z.ton, Z.A.aus * 0.7);
      Z.ton = null;
    }
    zaehle();
    markDirty();
    if (Z.luft) sauger();
    return true;
  }
  // the extractors beside machines that need one
  function sauger() {
    const L = [...S.da.values()];
    for (const A of L) {
      if (!A.saugt) continue;
      const soll = L.some(Z => Z.an && Z.luft && Math.hypot(Z.L.it.x - A.L.it.x, Z.L.it.y - A.L.it.y) < 9);
      if (soll && !A.an) {
        A.mit = true;
        schalte(A.id, true);
      } else if (!soll && A.an && A.mit) schalte(A.id, false);
    }
  }
  function bewege(Z, dt) {
    const v = Z.w * Z.w * (3 - 2 * Z.w);
    for (const e of Z.teile || []) {
      const wie = e.l[0],
        tempo = e.l[e.l.length - 1];
      if (wie === 'dreh') {
        e.m.userData.mwW = e.w = (e.w + tempo * v * dt) % (2 * Math.PI);
        Q.setFromAxisAngle(ACHSE[e.l[1]], e.w);
        R.copy(e.um).applyQuaternion(Q);
        e.m.quaternion.copy(Q);
        e.m.position.copy(e.um).sub(R);
      } else {
        const u = e.m.geometry.attributes.uv,
          d = tempo * v * dt;
        // (a picture in the pattern repeats every half metre: it never runs far)
        e.s = (e.s + d) % 4;
        const u0 = e.g0.attributes.uv.array;
        for (let i = 0; i < u.array.length; i += 2) u.array[i] = u0[i] + e.s;
        u.needsUpdate = true;
      }
    }
  }
  KERN.tick(dt => {
    pruef -= dt;
    if (pruef < 0) {
      pruef = 1;
      if (S.da.size || GB3D.LIVE.size) sammle();
    }
    if (!S.an) return;
    // (v25-fertigung: „Dem Holz folgen“ goes through a hall with eyes of its own, gg/gg_fertigung_weg.js)
    const gang = window.GGFWEG && window.GGFWEG.S.an ? window.GGFWEG.C.p : null,
      [ox, oy] = gang || [P.x, P.y],
      fuss = P.mode === 'walk' || !!gang;
    let lebt = false;
    for (const Z of S.da.values()) {
      if (!Z.an && !(Z.w > 0)) continue;
      const weit = Math.hypot(ox - Z.L.it.x, oy - Z.L.it.y);
      if (Z.an && (!fuss || weit > NAH || (Z.A.bis && (Z.t += dt) > Z.A.bis))) schalte(Z.id, false);
      Z.w = Z.an ? Math.min(1, Z.w + dt / 1.4) : Math.max(0, Z.w - dt / Z.A.aus);
      if (!Z.w) {
        ruhe(Z);
        continue;
      }
      if (fuss && weit < NAH && Z.L.group.visible) {
        bewege(Z, Math.min(dt, 0.05));
        lebt = true;
      }
    }
    if (lebt) markDirty();
  }, 'werk/mod_lauf');
  return { S, ART, schalte, laeuft: id => !!(S.da.get(id) || {}).an, name, sammle };
})();
if (typeof window !== 'undefined') window.MODLAUF = MODLAUF;
