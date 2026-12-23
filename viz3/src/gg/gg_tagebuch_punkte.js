// ===================== natur-tagebuch: the places the photos were taken from, as small camera points in the garden (GGTBPUNKTE) =====================
// One point per standpoint of the diary (gg/gg_tagebuch.js): in the plan with the cone of view, in the Vogelblick as a small round sign that shows
// the last photo when the pointer rests on it, on foot from a few steps away and as an action („E“). A click opens the photos of that place beside the
// model. Drawn as page elements over the picture – no mesh, no material, nothing per frame while the camera stands.
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GGTBKAM } from './gg_tagebuch_kamera.js';
import { GGTBREIN } from './gg_tagebuch_rein.js';
import { GGTAGEBUCH } from './gg_tagebuch.js';
export const GGTBPUNKTE = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const S = { L: [], el: null, key: '', neu: true, unter: null, n: 0 };
  const an = () =>
    !!(window.GG && window.GG.on) &&
    !document.body.dataset.ggtb &&
    !document.body.dataset.ggschau &&
    !document.body.dataset.ggVorher &&
    S.L.length > 0;
  const BILD =
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.6h2.6L5.7 4h4.6l1.1 1.6H14v7.2H2z"/><circle cx="8" cy="9" r="2.4"/></svg>';
  function lies() {
    S.L = GGTAGEBUCH.standpunkte();
    S.neu = true;
    if (P.mode === 'top' && SITEPLAN.S && SITEPLAN.S.on) SITEPLAN.drawOverlay();
  }
  KERN.on('ggtagebuch:geaendert', lies);
  // ---------------- in the plan ----------------
  const px = (pr, s) => pr(s.kam.x, s.kam.y, 0.1);
  let letzte = null; // the plan's projection as it last drew (to find a point under the pointer)
  const HAKEN = {
    draw(pr) {
      letzte = pr;
      if (!an() || P.mode !== 'top') return '';
      let h = '';
      for (const s of S.L) {
        const c = px(pr, s),
          half = (Math.atan(GGTBKAM.T(s.kam.fov) * (s.R[0].f.w / s.R[0].f.h)) * 180) / Math.PI,
          e = d => {
            const a = ((s.kam.yaw + d) * Math.PI) / 180,
              p = pr(s.kam.x + Math.sin(a), s.kam.y + Math.cos(a), 0.1),
              l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
            return [c[0] + ((p[0] - c[0]) / l) * 34, c[1] + ((p[1] - c[1]) / l) * 34];
          },
          f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
        h += `<g class="gg-tb-p"><polygon points="${f(c)} ${f(e(-half))} ${f(e(half))}"/><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="9"/><g transform="translate(${(c[0] - 6).toFixed(1)} ${(c[1] - 6.4).toFixed(1)}) scale(.75)"><path d="M2 5.6h2.6L5.7 4h4.6l1.1 1.6H14v7.2H2z"/><circle class="l" cx="8" cy="9" r="2.4"/></g></g>`;
      }
      return h;
    },
    // a press on a point is the point's: the tap opens it, nothing under it is taken
    down(e, gp) {
      if (!an() || P.mode !== 'top' || e.button > 0) return false;
      S.unter = bei(gp);
      return S.unter ? 'take' : false;
    },
    up(e, gp, tipp) {
      const s = S.unter;
      S.unter = null;
      if (s && tipp) GGTAGEBUCH.vergleiche(s.id);
    },
  };
  function bei(gp) {
    if (!gp || !letzte) return null;
    const q = letzte(gp[0], gp[1], 0.1);
    let best = null;
    for (const s of S.L) {
      const c = px(letzte, s),
        d = Math.hypot(c[0] - q[0], c[1] - q[1]);
      if (d < 13 && (!best || d < best.d)) best = { s, d };
    }
    return best && best.s;
  }
  SITEPLAN.hooks.unshift(HAKEN);
  // ---------------- in the Vogelblick and on foot ----------------
  function baue() {
    const el = document.createElement('div');
    el.id = 'ggtbp';
    el.className = 'gg-tb-punkte';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-sp]');
      if (!b) return;
      if (document.activeElement === b) b.blur();
      GGTAGEBUCH.vergleiche(b.dataset.sp);
    });
    for (const k of ['pointerdown', 'pointerup', 'dblclick'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    return (S.el = el);
  }
  function setze() {
    if (!S.el) baue();
    S.el.innerHTML = S.L.map(
      s =>
        `<button type="button" data-sp="${esc(s.id)}" aria-label="${esc(s.name)}: ${s.R.length} Fotos">${BILD}<span>${esc(s.name)}<small>${s.R.length === 1 ? '1 Foto' : s.R.length + ' Fotos'}, zuletzt ${esc(GGTBREIN.kurz(s.R[s.R.length - 1].e.tag))}</small></span></button>`
    ).join('');
  }
  const _v = new THREE.Vector3();
  function takt() {
    const z = an() && P.mode !== 'top' && !document.body.dataset.ggFlug;
    if (!z) {
      if (S.el && !S.el.hidden) {
        S.el.hidden = true;
        S.key = '';
      }
      return;
    }
    if (S.neu) {
      setze();
      S.neu = false;
      S.key = '';
    }
    const p = cam.position,
      q = cam.quaternion,
      key = [p.x, p.y, p.z, q.x, q.y, q.z, cam.fov].map(v => v.toFixed(3)).join('|') + '|' + stage.clientWidth;
    if (key === S.key && !S.el.hidden) return;
    S.key = key;
    S.el.hidden = false;
    S.n++;
    const W = stage.clientWidth,
      H = stage.clientHeight,
      fuss = P.mode === 'walk';
    S.L.forEach((s, i) => {
      const b = S.el.children[i];
      if (!b) return;
      _v.set(s.kam.x, s.kam.z, -s.kam.y);
      const d = _v.distanceTo(p);
      _v.project(cam);
      const da =
        _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 && d > (fuss ? 1.8 : 2.5) && d < (fuss ? 16 : 160);
      b.hidden = !da;
      if (da)
        b.style.transform = `translate(${(((_v.x + 1) / 2) * W).toFixed(1)}px,${(((1 - _v.y) / 2) * H).toFixed(1)}px) scale(${Math.max(0.72, Math.min(1, 34 / d)).toFixed(3)})`;
    });
  }
  KERN.tick(() => {
    try {
      takt();
    } catch (e) {
      console.warn('gg_tagebuch_punkte', e);
    }
  }, 'gg/gg_tagebuch_punkte');
  // on foot, standing where a photo was taken: „E“ shows it
  const hier = () => {
    if (!an() || P.mode !== 'walk' || (window.GG && window.GG.armiert)) return null;
    let best = null;
    for (const s of S.L) {
      const d = Math.hypot(s.kam.x - P.x, s.kam.y - P.y);
      if (d < 1.7 && (!best || d < best.d)) best = { s, d };
    }
    return best && best.s;
  };
  KERN.act({
    id: 'ggtb:hier',
    r: 2,
    prio: 1,
    label: () => (hier() ? 'Fotos von hier ansehen' : null),
    pos: () => {
      const s = hier();
      return s ? [s.kam.x, s.kam.y, P.feet + 0.6] : [1e6, 1e6, 0];
    },
    run: () => {
      const s = hier();
      if (s) GGTAGEBUCH.vergleiche(s.id);
    },
  });
  return {
    get S() {
      return S;
    },
    lies,
  };
})();
window.GGTBPUNKTE = GGTBPUNKTE;
