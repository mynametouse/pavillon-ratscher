// ===================== Garten gestalten – the way through a fence, a hedge, a wall (GGLINIEN) =====================
// A line drawn by hand (gbau/gb_linie.js) gets a gate or a gap anywhere along it: a section „Durchgang“ of the properties. A fence has a gate in its own
// make or an open gap, a hedge and a wall have a gap. Two sliders say where it is and how wide; while they move a pale shape stands in the line at that
// place, and the thing is built anew once the slider is let go – one step of „Rückgängig“.
//   GGLINIEN.setze(id, art, { s, w })   art: '' | 'tor' | 'luecke'; s: metres along the line, w: clear width → true when it changed
//   GGLINIEN.stand(id)                  { art, s, w, lang, tor: may it have a gate } or null
// And on the oak boards of a sitting wall one sits down (the action button), looking to the side one came from.
//   GGLINIEN.S.sitz                     the seat in reach: { x, y, z, yaw } or null
import * as THREE from 'three';
import { markDirty } from '../core/assets.js';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { PLAY } from '../game/play.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBLINIE } from '../gbau/gb_linie.js';
export const GGLINIEN = (() => {
  const WEITE = [0.8, 1.6],
    RAND = 0.6; // a gate is not set closer to an end
  const S = { zeig: null, zug: null, sitz: null };
  const item = id => GBAU.state.items.find(it => it.id === id) || null;
  function stand(id) {
    const it = item(id);
    if (!it || !GBLINIE.hat(it.typ)) return null;
    const o = GBKAT.opts(it.typ, it.o);
    if (!o || !o.f) return null;
    const lang = GBLINIE.linie(o.f, 0.25).G;
    if (lang < 2.4) return null;
    const da = Number.isFinite(o.tor),
      tor = it.typ === 'zaun-frei';
    return {
      it,
      o,
      lang,
      tor,
      art: !da ? '' : tor && o.torart !== 'luecke' ? 'tor' : 'luecke',
      s: da ? o.tor : lang / 2,
      w: o.torw,
    };
  }
  function setze(id, art, x = {}) {
    const Z = stand(id);
    if (!Z) return false;
    const s = Math.max(RAND, Math.min(Z.lang - RAND, x.s ?? Z.s)),
      w = Math.max(WEITE[0], Math.min(WEITE[1], x.w ?? Z.w)),
      vals = art ? { tor: Math.round(s * 100) / 100, torw: w } : { tor: null };
    if (Z.tor && art) vals.torart = art;
    const g = window.GG,
      tu = () => GBAU.setze(id, vals);
    zeige(null);
    return g && g.verlauf && g.verlauf.gruppe
      ? (g.verlauf.gruppe(art === 'tor' ? 'Tor' : 'Durchgang', tu), true)
      : tu();
  }
  // the pale shape: where the gate will be
  function zeige(Z, s, w) {
    if (!Z) {
      if (S.zeig && S.zeig.visible) {
        S.zeig.visible = false;
        markDirty();
      }
      return;
    }
    if (!S.zeig) {
      S.zeig = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({
          color: 0xf2c14e,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          toneMapped: false,
        })
      );
      S.zeig.name = 'linien:tor';
      S.zeig.renderOrder = 6;
      S.zeig.userData.noMerge = true;
      scene.add(S.zeig);
    }
    const q = GBLINIE.linie(Z.o.f, 0.1).at(s),
      r = GB3D.rotOf(Z.it),
      [x, y] = GB3D.toSite(r, q.x, q.y),
      // the line's direction on the site
      tx = q.tx * r.c - q.ty * r.s,
      ty = q.tx * r.s + q.ty * r.c,
      h = Z.o.h + 0.12,
      g = KERN.ground(x, y);
    S.zeig.scale.set(w, h, Math.max(0.16, (Z.o.f.b || 0.12) + 0.06));
    S.zeig.position.set(x, (Number.isFinite(g) ? g : 0) + h / 2, -y);
    S.zeig.rotation.set(0, Math.atan2(ty, tx), 0);
    S.zeig.visible = true;
    markDirty();
  }

  // ---- sitting on the wall ----
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 0.35) return;
    acc = 0;
    S.sitz = null;
    const o = !PLAY.seat && KERN.where();
    if (!o) return;
    let nah = 1.7;
    for (const L of GB3D.LIVE.values()) {
      const Z = L.it.typ === 'mauer-frei' && L.B.extra && L.B.extra.sitze;
      if (!Z || !Z.length || Math.hypot(o[0] - L.it.x, o[1] - L.it.y) > 45) continue;
      const r = GB3D.rotOf(L.it);
      for (const [x0, y0, z, nx, ny] of Z) {
        const [x, y] = GB3D.toSite(r, x0, y0),
          d = Math.hypot(o[0] - x, o[1] - y);
        if (d >= nah) continue;
        nah = d;
        const [ex, ey] = GB3D.toSite(r, x0 + nx, y0 + ny),
          s = (o[0] - x) * (ex - x) + (o[1] - y) * (ey - y) < 0 ? -1 : 1,
          dx = (ex - x) * s,
          dy = (ey - y) * s;
        S.sitz = {
          x: x + dx * 0.05,
          y: y + dy * 0.05,
          z: KERN.ground(x, y) + z,
          yaw: (((Math.atan2(dx, dy) * 180) / Math.PI) % 360) + (Math.atan2(dx, dy) < 0 ? 360 : 0),
        };
      }
    }
  }, 'gg/gg_linien:sitz');
  KERN.act({
    id: 'linien:sitz',
    r: 1.6,
    // (in the workplace on foot E would take the wall up: at the seat, sitting comes first)
    get prio() {
      return -0.12 + (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
    },
    label: () => (S.sitz && !PLAY.seat ? 'Auf die Mauer setzen' : null),
    pos: () => S.sitz && [S.sitz.x, S.sitz.y, S.sitz.z + 0.1],
    gest3: null,
    run: () => {
      const q = S.sitz;
      if (q) PLAY.sit({ x: q.x, y: q.y, eye: q.z + 0.73, yaw: q.yaw, pitch: -5, kind: 'sit', leaveLabel: 'Aufstehen' });
    },
  });

  (window.GGQ = window.GGQ || []).push(GG => {
    const { de } = GG;
    const zeile = (name, k, v, a, b, st, text, title) =>
      `<div class="gb-row gb-num" title="${title}"><label>${name}</label><span><input type="range" data-lin="${k}" min="${a}" max="${b}" step="${st}" value="${v}" aria-label="${name} in Metern"> <output>${text}</output></span></div>`;
    const wo = s => `${de(s, 1)} m`,
      weit = w => `${de(w, 2).replace(/0$/, '')} m`;
    GG.eigenschaften.teil({
      id: 'linien',
      order: 13.2,
      fuer: s => s.art === 'bau' && !!stand(s.id),
      html(s) {
        const Z = stand(s.id),
          knopf = (art, t, title) =>
            `<button type="button" data-lin-art="${art || '-'}" aria-pressed="${Z.art === art}" title="${title}">${t}</button>`;
        let h = `<div class="gb-row"><label>Durchgang</label><div class="gb-chips">${knopf('', 'keiner', 'Die Linie ist geschlossen')}${Z.tor ? knopf('tor', 'Tor', 'Ein Flügel, passend zum Zaun – geht mit einem Klick auf') : ''}${knopf('luecke', 'Lücke', 'Offen, zum Durchgehen')}</div></div>`;
        if (Z.art)
          h +=
            zeile(
              'Stelle',
              's',
              de2(Z.s),
              RAND,
              de2(Z.lang - RAND),
              0.1,
              wo(Z.s),
              'So viele Meter vom Anfang der Linie'
            ) +
            zeile(
              'Weite',
              'w',
              Z.w,
              WEITE[0],
              WEITE[1],
              0.05,
              weit(Z.w),
              'Die Schubkarre braucht 0,80 m, der Aufsitzmäher 1,10 m'
            );
        return h;
      },
      klick(t, s) {
        const b = t.closest('[data-lin-art]');
        if (b) setze(s.id, b.dataset.linArt === '-' ? '' : b.dataset.linArt);
      },
      // the slider moves: only the pale shape goes along
      live(t, s) {
        if (!t.matches('[data-lin]')) return;
        const Z = stand(s.id),
          k = t.dataset.lin,
          v = +t.value,
          o = t.parentElement.querySelector('output');
        if (!Z) return;
        if (o) o.textContent = k === 's' ? wo(v) : weit(v);
        zeige(Z, k === 's' ? v : Z.s, k === 'w' ? v : Z.w);
      },
      eingabe(t, s) {
        if (!t.matches('[data-lin]')) return;
        const Z = stand(s.id);
        if (Z) setze(s.id, Z.art, { [t.dataset.lin]: +t.value });
      },
    });
  });
  const de2 = v => (Math.round(v * 100) / 100).toFixed(2);
  return { S, stand, setze, zeige };
})();
window.GGLINIEN = GGLINIEN;
