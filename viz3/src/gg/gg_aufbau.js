// ===================== feat/garten-aufbau: „Aufbau zeigen“ in the 3D garden and in the properties (GGAUFBAU) =====================
// Falko, 3.12.2026: the buildings real „auch was den äußeren und inneren Aufbau angeht“. A planned thing is shown only up to one of its
// building phases (gbau/gb_aufbau.js names them, gbau/gb_bau.js writes the phase into every part): a slider builds it up from the
// foundation to the furnishing, with the text, the parts and the cost of each phase; „Röntgen“ shows everything with cladding and
// roofing translucent, so that the frame shows; „Zuschnittliste“ opens the sheet to print.
// 3D: the thing's own meshes are hidden and stand-ins take their place – one mesh per material and phase, built once from the same
// parts (GB3D.geoOf), in the thing's own group; a change of phase only switches meshes on and off. Nothing exists before the first
// GBAUFBAU.zeige and nothing is left after the thing is whole again (geometries freed, the per-frame callback off).
// UI: a section of the frame's properties (GG.eigenschaften.teil, order 30, through the queue GGQ; GG.neu() after every change of
// state); without the frame the same section in a small panel of its own (GGAUFBAU.oeffne(id)). Leaving the selection or the mode shows
// the thing whole again.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { DOORS } from '../core/geo.js';
import { toast } from '../audio/audio.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBAUFBAU } from '../gbau/gb_aufbau.js';
export const GGAUFBAU = (() => {
  const S = { builds: 0, ms: 0, msPhase: 0, meshes: 0, tris: 0 }; // what the stand-ins cost (the feature doc quotes it)
  const ST = { id: 0, n: null, rx: false }; // what is shown: thing, phase (1 … k; null: all), X-ray
  // planer „Ideen“ (F23): what was built after a picture knows its own steps and moves its own pieces – grund/ideen/bau_schau.js sets
  // von(id) → { g: its body, phasen: [{ n, ph, id, name, kurz, text }], auf() → { g, stelle(n), weg() } } | null
  const EIGEN = { von: () => null };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // ---------------------------------------------------------------- 3D ----------------------------------------------------------------
  let PAN = null, // without the frame: the section's own panel and the thing it is open for
    panId = 0;
  let A = null, // the stand-ins of the thing shown: { id, L, group, meshes: [{ mesh, m, ph }], seen: Map(child → visible before) }
    XRAY = null,
    off = null,
    play = 0,
    lastSel = 0,
    wasOn = false;
  // cladding, its inner face, the roof's sheathing and covering: translucent under X-ray (one shared material, made at first use)
  const durch = m => m === 'fassV' || m === 'fassH' || m === 'schal' || (m.startsWith('dach_') && m !== 'dach_glas');
  const xray = () =>
    XRAY || (XRAY = plain({ color: 0xdfe6ea, roughness: 0.6, transparent: true, opacity: 0.17, depthWrite: false }));
  const phasenOf = id => {
    const L = GB3D.LIVE.get(id),
      q = L && !L.own && EIGEN.von(id);
    return q ? q.phasen : L && !L.own ? GBAUFBAU.phasenVon(L.B) : [];
  };
  function baue(id, L) {
    const q = EIGEN.von(id);
    if (q) return { id, L, eigen: q.auf(), group: new THREE.Group(), meshes: [], seen: new Map() };
    const t0 = performance.now(),
      by = new Map();
    for (const p of L.B.parts) {
      if (!(p.ph > 0)) continue;
      const q = GB3D.geoOf(p);
      if (!q) continue;
      // (v25-haerte: the plants at a tree house carry colours of their own or an index – only what carries the same can be put together, gg/gg_stile.js)
      const k = [p.m, p.ph, ...Object.keys(q.attributes).sort(), q.index ? 'index' : ''].join('|');
      if (!by.has(k)) by.set(k, { m: p.m, ph: p.ph, list: [] });
      by.get(k).list.push(q);
    }
    const group = new THREE.Group(),
      meshes = [];
    let tris = 0;
    group.name = 'gbau-aufbau:' + id;
    for (const e of by.values()) {
      const g = e.list.length > 1 ? BufferGeometryUtils.mergeGeometries(e.list, false) : e.list[0];
      if (e.list.length > 1) for (const q of e.list) q.dispose();
      if (!g) continue;
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, GB3D.mat(e.m, L.B.o));
      mesh.userData.gbau = id;
      group.add(mesh);
      meshes.push({ mesh, m: e.m, ph: e.ph });
      tris += g.attributes.position.count / 3;
    }
    // the thing's own meshes rest while the stand-ins are shown
    const seen = new Map();
    for (const c of L.group.children) {
      seen.set(c, c.visible);
      c.visible = false;
    }
    L.group.add(group);
    S.builds++;
    S.ms = +(performance.now() - t0).toFixed(1);
    S.meshes = meshes.length;
    S.tris = tris;
    return { id, L, group, meshes, seen };
  }
  function raeume(restore) {
    if (!A) return;
    if (A.eigen) A.eigen.weg();
    if (restore) for (const [c, v] of A.seen) c.visible = v;
    if (A.group.parent) A.group.parent.remove(A.group);
    for (const e of A.meshes) e.mesh.geometry.dispose();
    if (restore) for (const k of A.L.doors) if (DOORS[k]) DOORS[k].group.visible = true;
    A = null;
  }
  // the phase and the X-ray on the stand-ins; the door leaves hang from the façade's phase on
  function stelle() {
    if (A.eigen) {
      A.eigen.stelle(ST.n == null ? Infinity : ST.n);
      return void markDirty(true);
    }
    const t0 = performance.now(),
      P = GBAUFBAU.phasenVon(A.L.B),
      N = ST.n == null ? Infinity : P[ST.n - 1].ph,
      tuer = P.find(p => p.id === 'fassade');
    for (const e of A.meshes) {
      const glass = e.m === 'glas' || e.m === 'dach_glas',
        x = ST.rx && durch(e.m);
      e.mesh.visible = e.ph <= N;
      e.mesh.material = x ? xray() : GB3D.mat(e.m, A.L.B.o);
      e.mesh.castShadow = !glass && !x;
      e.mesh.receiveShadow = !glass && !x;
      e.mesh.renderOrder = x ? 3 : glass ? 2 : 0;
    }
    for (const k of A.L.doors) if (DOORS[k]) DOORS[k].group.visible = !tuer || tuer.ph <= N;
    S.msPhase = +(performance.now() - t0).toFixed(2);
    markDirty(true);
  }
  // per frame while something is shown: the thing rebuilt or gone (GB3D.sync), its doors made anew, the selection or the mode left
  function takt(dt) {
    if (!A) return;
    const L = GB3D.LIVE.get(A.id);
    if (!L || L.own) return ende(false);
    const q = A.eigen && EIGEN.von(A.id);
    if (L !== A.L || (A.eigen && (!q || q.g !== A.eigen.g))) {
      // other options: the thing was built anew – its stand-ins too, the phase stays as far as it still exists
      const n = ST.n,
        k = phasenOf(A.id).length;
      raeume(false);
      if (!k) return ende(false);
      ST.n = n == null ? null : Math.min(n, k);
      A = baue(ST.id, L);
      stelle();
      neu();
    } else if (!A.eigen) {
      const P = GBAUFBAU.phasenVon(L.B),
        N = ST.n == null ? Infinity : P[ST.n - 1].ph,
        tuer = P.find(p => p.id === 'fassade'),
        want = !tuer || tuer.ph <= N;
      for (const k of L.doors)
        if (DOORS[k] && DOORS[k].group.visible !== want) {
          DOORS[k].group.visible = want;
          markDirty();
        }
    }
    const sel = wahl(),
      on = an();
    if (sel !== lastSel) {
      lastSel = sel;
      if (sel !== ST.id) return weg();
    }
    if (wasOn && !on) return weg();
    wasOn = on;
    if (play && ST.n != null) {
      play += dt;
      if (play > 1.25) {
        play = 0.001;
        const k = phasenOf(ST.id).length;
        if (ST.n >= k) play = 0;
        else zeige(ST.id, ST.n + 1, ST.rx);
        neu();
      }
    }
  }
  // the building chosen in the frame, or in the mode's old panel
  const wahl = () => {
    const G = window.GG;
    if (G && G.on) return G.sel && G.sel.art === 'bau' ? G.sel.id : 0;
    return GBAU.ui.sel || 0;
  };
  const an = () => !!(GBAU.on || (window.GG && window.GG.on));
  function ende(restore) {
    raeume(restore !== false);
    ST.id = 0;
    ST.n = null;
    ST.rx = false;
    play = 0;
    if (off) off();
    off = null;
    markDirty(true);
    neu();
    return true;
  }
  // the selection or the mode was left: whole again, and the panel of its own (where there is no frame) goes too
  function weg() {
    if (PAN) PAN.hidden = true;
    return ST.id ? ende(true) : true;
  }
  // id: a planned thing; n: 1 … its number of phases (null: all of them); rx: X-ray. All and no X-ray: the thing as it always stands.
  // The section follows at once (still: not now – the slider being dragged sets its texts itself)
  function zeige(id, n, rx, still) {
    const L = GB3D.LIVE.get(id),
      k = phasenOf(id).length;
    if (!L || !k) return false;
    if (n == null && !rx) return ST.id === id ? ende(true) : true;
    if (A && (A.id !== id || A.L !== L)) raeume(true);
    const neuOffen = ST.id !== id;
    ST.id = id;
    ST.n = n == null ? null : Math.max(1, Math.min(k, Math.round(n)));
    ST.rx = !!rx;
    if (!A) A = baue(id, L);
    stelle();
    if (neuOffen) {
      lastSel = wahl();
      wasOn = an();
    }
    if (!off)
      off = KERN.tick(dt => {
        try {
          takt(dt);
        } catch (e) {
          console.warn('gg_aufbau', e);
          ende(false);
        }
      }, 'gg/gg_aufbau');
    if (!still) neu();
    return true;
  }
  GBAUFBAU.buehne({ zeige: (id, n, rx) => zeige(id, n, rx), stand: () => ({ id: ST.id, n: ST.n, rx: ST.rx }) });
  // a change of the plan (options, undo, another draft) reaches the stand-ins at once, not only with the next frame
  KERN.on('gbau:geaendert', () => {
    if (A)
      try {
        takt(0);
      } catch (e) {
        ende(false);
      }
  });
  KERN.on('gbau:modus', d => {
    if (d && !d.on) weg();
  });
  // another thing chosen (the mode's own selection, or the frame's): whole again at once – the per-frame check catches what tells nobody
  const andere = () => {
    if (!A) return;
    const sel = wahl();
    lastSel = sel;
    if (sel !== ST.id) weg();
  };
  KERN.on('gbau:auswahl', andere);
  KERN.on('gg:auswahl', andere);
  KERN.on('gg:modus', d => {
    if (d && !d.on) weg();
  });
  // ---------------------------------------------------------------- the section of the properties ----------------------------------------------------------------
  const IC =
    '<svg class="gg-aufbau-ic" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M2 11.5 8 14l6-2.5M2 8.5 8 11l6-2.5M8 2 2 5l6 2.5L14 5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  const eur = v => String(v).replace(/\B(?=(\d{3})+$)/g, '.') + '\u00a0€';
  function info(P, n) {
    const p = P[n - 1],
      Z = p.kurzzeilen;
    if (!p.kosten) return `<div class="gg-aufbau-text">${esc(p.text)}</div>`;
    return (
      `<div class="gg-aufbau-text">${esc(p.text)}</div>` +
      (Z.length
        ? `<div class="gg-aufbau-teile" role="list">${Z.slice(0, 7)
            .map(z => `<div role="listitem">${esc(z)}</div>`)
            .join(
              ''
            )}${Z.length > 7 ? `<div role="listitem" class="mehr">und ${Z.length - 7} weitere – alle in der Zuschnittliste</div>` : ''}</div>`
        : '') +
      `<dl class="gg-aufbau-kosten"><dt>Diese Phase</dt><dd>${p.kosten.alles ? 'etwa ' + eur(p.kosten.alles) : 'nichts zu kaufen'}${p.kosten.alles && GBAUFBAU.eigenes(p.kosten) ? `<small>${eur(p.kosten.eigen)} mit eigenem Holz</small>` : ''}</dd>` +
      `<dt>Bis hierher</dt><dd>${eur(p.bis.alles)}${GBAUFBAU.eigenes(p.bis) ? `<small>${eur(p.bis.eigen)} mit eigenem Holz</small>` : ''}</dd></dl>`
    );
  }
  const kopf = (P, n) => `<i>${n} von ${P.length}</i> ${esc(P[n - 1].name)}`;
  const marken = (P, n) =>
    P.map(
      p =>
        `<button type="button" data-aufbau="p" data-n="${p.n}" class="${p.n === n ? 'on' : p.n < n ? 'da' : ''}" title="${esc(p.name)}"><i>${p.n}</i>${esc(p.kurz)}</button>`
    ).join('');
  // the section for the building `id`: one button while the thing stands whole, the slider and what belongs to it while it is built up
  function html(id) {
    const P = phasenOf(id);
    if (!P.length) return '';
    const eigen = !P[0].kosten;
    if (ST.id !== id)
      return `<div class="gg-aufbau" data-id="${id}"><button type="button" class="gg-btn gg-aufbau-auf" data-aufbau="auf" title="${eigen ? 'Schritt für Schritt vor und zurück, so lange du willst' : 'Den Bau Phase für Phase aufbauen: vom Fundament bis zur Einrichtung, mit Teilen, Kosten und Zuschnittliste'}">${IC}<span>Aufbau zeigen</span>${window.GG && GG.ic ? GG.ic('right', 11) : ''}</button></div>`;
    const n = ST.n == null ? P.length : ST.n;
    return (
      `<div class="gg-aufbau on" data-id="${id}">` +
      `<div class="gg-aufbau-kopf"><span class="gg-mono">Aufbau</span><b class="gg-aufbau-name">${kopf(P, n)}</b><button type="button" class="gg-btn" data-aufbau="zu" title="Den Bau wieder ganz zeigen">Fertig</button></div>` +
      `<div class="gg-aufbau-regler"><button type="button" data-aufbau="-" aria-label="Eine Phase zurück" title="Eine Phase zurück">◀</button>` +
      `<input type="range" data-aufbau="n" min="1" max="${P.length}" step="1" value="${n}" aria-label="Bauphase">` +
      `<button type="button" data-aufbau="+" aria-label="Eine Phase weiter" title="Eine Phase weiter">▶</button>` +
      `<button type="button" class="spiel" data-aufbau="spiel" aria-pressed="${play ? 'true' : 'false'}" title="Vom Fundament an Phase für Phase aufbauen">${play ? 'Halt' : 'Abspielen'}</button></div>` +
      `<div class="gg-aufbau-marken" role="group" aria-label="Phasen">${marken(P, n)}</div>` +
      `<div class="gg-aufbau-info">${info(P, n)}</div>` +
      (eigen
        ? '</div>'
        : `<div class="gg-aufbau-fuss"><button type="button" class="gg-chip${ST.rx ? ' on' : ''}" data-aufbau="rx" aria-pressed="${ST.rx ? 'true' : 'false'}" title="Schalung und Dachdeckung durchscheinend: das Gerüst zeigt sich">Röntgen</button>` +
          `<button type="button" class="gg-btn" data-aufbau="liste" title="Aufbau in Phasen und Zuschnittliste – zum Drucken oder als PDF">Zuschnittliste</button></div></div>`)
    );
  }
  // while the slider is dragged: what changes with the phase, set into the section that stands (the frame does not render the
  // properties anew while a slider is held – the element under the finger stays)
  function frisch() {
    const P = phasenOf(ST.id);
    if (!P.length) return;
    const n = ST.n == null ? P.length : ST.n;
    for (const el of document.querySelectorAll('.gg-aufbau.on')) {
      if (+el.dataset.id !== ST.id) continue;
      const q = s => el.querySelector(s),
        r = q('[data-aufbau="n"]');
      if (r && +r.value !== n) r.value = n;
      q('.gg-aufbau-name').innerHTML = kopf(P, n);
      q('.gg-aufbau-marken').innerHTML = marken(P, n);
      q('.gg-aufbau-info').innerHTML = info(P, n);
    }
  }
  function drucke(id) {
    const L = GB3D.LIVE.get(id);
    if (!L) return false;
    const w = window.open('', '_blank');
    if (!w) {
      toast('Das Druckfenster wurde blockiert.', 3000);
      return false;
    }
    w.document.write(GBAUFBAU.blattVon(L.B, { datum: new Date().toLocaleDateString('de-DE') }));
    w.document.close();
    return true;
  }
  function klick(target, id) {
    const t = target && target.closest ? target.closest('[data-aufbau]') : null,
      k = t && t.dataset.aufbau;
    if (!k || k === 'n') return false;
    const n = ST.n == null ? phasenOf(id).length : ST.n;
    if (k !== 'spiel') play = 0;
    if (k === 'auf') zeige(id, 1, false);
    else if (k === 'zu') ende(true);
    else if (k === '-') zeige(id, n - 1, ST.rx);
    else if (k === '+') zeige(id, n + 1, ST.rx);
    else if (k === 'p') zeige(id, +t.dataset.n, ST.rx);
    else if (k === 'rx') zeige(id, n, !ST.rx);
    else if (k === 'liste') drucke(id);
    else if (k === 'spiel') {
      play = play ? 0 : 0.001;
      if (play && n >= phasenOf(id).length) zeige(id, 1, ST.rx);
    }
    neu();
    // a key pressed the button: the section is drawn anew – the focus goes to the same button there
    const fo = document.activeElement === t && t.dataset.aufbau !== 'zu' && t.dataset.aufbau !== 'liste';
    if (fo) {
      const sel = `.gg-aufbau[data-id="${id}"] [data-aufbau="${k === 'auf' ? '+' : k}"]${k === 'p' ? `[data-n="${t.dataset.n}"]` : ''}`;
      requestAnimationFrame(() => {
        const b = document.querySelector(sel);
        if (b && document.activeElement !== b) b.focus();
      });
    }
    return true;
  }
  // the slider: live while it is dragged (input), eingabe when it is let go (change) – both show the phase at once
  function live(target, id) {
    if (!target || !target.dataset || target.dataset.aufbau !== 'n') return false;
    play = 0;
    zeige(id, +target.value, ST.rx, true);
    frisch();
    return true;
  }
  function eingabe(target, id) {
    if (!live(target, id)) return false;
    neu();
    return true;
  }
  // ---------------------------------------------------------------- the frame, or a panel of its own ----------------------------------------------------------------
  function neu() {
    const G = window.GG;
    if (G && G.on && G.neu) G.neu();
    if (PAN && !PAN.hidden) {
      const id = ST.id || panId,
        L = GB3D.LIVE.get(id);
      if (!L || !phasenOf(id).length) PAN.hidden = true;
      else {
        panId = id;
        PAN.querySelector('h3').textContent = L.B.facts.name;
        PAN.querySelector('.gg-aufbau-box').innerHTML = html(id);
      }
    }
  }
  // without the frame: the section in a small panel (the frame shows it in its properties)
  function oeffne(id, n = 1) {
    if (!phasenOf(id).length) return false;
    if (!PAN) {
      PAN = document.createElement('aside');
      PAN.id = 'ggaufbau';
      PAN.className = 'gg-pan gg-aufbau-pan';
      PAN.setAttribute('aria-label', 'Aufbau zeigen');
      PAN.innerHTML =
        '<header><h3></h3><button type="button" data-aufbau="x" aria-label="Schließen">×</button></header><div class="gg-aufbau-box"></div>';
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(PAN);
      PAN.addEventListener('click', e => {
        if (e.target.closest('[data-aufbau="x"]')) return schliesse();
        klick(e.target, panId);
      });
      PAN.addEventListener('input', e => live(e.target, panId));
      PAN.addEventListener('change', e => eingabe(e.target, panId));
      PAN.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT') e.stopPropagation();
      });
    }
    panId = id;
    PAN.hidden = false;
    zeige(id, n, false);
    neu();
    return true;
  }
  function schliesse() {
    if (PAN) PAN.hidden = true;
    if (ST.id) ende(true);
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG || !GG.eigenschaften || !GG.eigenschaften.teil) return;
    GG.eigenschaften.teil({
      id: 'aufbau',
      order: 30,
      fuer: sel => !!sel && sel.art === 'bau' && phasenOf(sel.id).length > 0,
      html: sel => html(sel.id),
      klick: (target, sel) => klick(target, sel.id),
      eingabe: (target, sel) => eingabe(target, sel.id),
      live: (target, sel) => live(target, sel.id),
    });
  });
  return { S, EIGEN, zeige, ende: () => ende(true), html, klick, eingabe, live, drucke, oeffne, schliesse, durch };
})();
window.GGAUFBAU = GGAUFBAU;
