// ===================== natur-innen: ready rooms, walls and floor in the properties; cords; daylight in a room (GGINNENRAUM) =====================
// - What gg/gg_einrichten.js shows under the sets of a chosen building: „Fertige Räume“ (gbau/gb_innen_saetze.js), „Anders einrichten“ (the next variant), „Wände,
//   Decke, Boden“ (gbau/gb_innen_raum.js) as small swatches. A click is one step of the one undo.
// - seil(): a hanging thing on a cord (d.seil: its radius) hangs at the height one wants; what is missing up to the rafters is drawn as cord.
// - By day a room without a burning lamp was dark as a cellar: the light that comes in through door and windows and is thrown back by walls and floor.
//   The garden's one shared lamp (garden/garten_in.js GARTEN) lends itself for it while somebody is inside by day – no new light, no new program.
// - In the evening that lamp stands at the brightest one that burns; the others – the floor lamp, the one by the bed – light what is near them through the
//   numbers all materials read (natur-aussen's GGABEND). Only for the room one stands in: this light knows no walls.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { worldOf } from '../garden/site_base.js';
import { GARTEN } from '../garden/garten_in.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBRAEUME } from '../gbau/gb_innen_saetze.js';
import { GBINNENRAUM } from '../gbau/gb_innen_raum.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGSCHEIN } from './gg_dinge_schein.js';
export const GGINNENRAUM = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // ---------------- the properties ----------------
  const FELD = [
    ['iw', 'wand', 'Wände', GBINNENRAUM.WAND],
    ['ik', 'decke', 'Decke', GBINNENRAUM.DECKE],
    ['ib', 'boden', 'Boden', GBINNENRAUM.BODEN],
  ];
  function html(it, I) {
    const R = GBINNEN.raeume(it.typ),
      jetzt = GBRAEUME.teile(I.satz).id,
      r = R.find(q => q.id === jetzt);
    let out = '';
    if (R.length)
      out +=
        '<h5 class="gg-mono">Fertige Räume</h5><div class="gg-row" role="group" aria-label="Fertige Räume">' +
        R.map(
          q =>
            `<button type="button" class="gg-chip sm${q.id === jetzt ? ' on' : ''}" data-ri="raum" data-v="${q.id}" aria-pressed="${q.id === jetzt}" title="${esc(q.text)}">${esc(q.name)}</button>`
        ).join('') +
        '</div>' +
        (r
          ? `<p class="gb-facts">${esc(r.text)}</p><div class="gg-akt"><button type="button" class="gg-btn sm" data-ri="anders">Anders einrichten</button></div>`
          : '');
    if (GBINNENRAUM.kann(GBKAT.typ(it.typ), I.o || GBKAT.opts(it.typ, it.o))) {
      const L = GBINNEN.look(it.typ, it.o);
      out +=
        '<details class="gg-innenraum"' +
        (offen ? ' open' : '') +
        '><summary>Wände, Decke und Boden</summary>' +
        FELD.map(
          ([k, f, name, liste]) =>
            `<div class="gg-row" role="group" aria-label="${name}"><span class="gb-facts" style="min-width:3.6em">${name}</span>` +
            liste
              .map(
                q =>
                  `<button type="button" class="gg-chip sm${L[f] === q.id ? ' on' : ''}" data-ri="${k}" data-v="${q.id}" aria-pressed="${L[f] === q.id}" aria-label="${name}: ${esc(q.name)}" title="${esc(q.name)}"><i style="display:inline-block;width:1.15em;height:1.15em;border-radius:3px;vertical-align:-0.2em;background:${hex(q.hex)};box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)"></i></button>`
              )
              .join('') +
            '</div>'
        ).join('') +
        '</details>';
    }
    return out;
  }
  let offen = false;
  function klick(ds, id, satz) {
    const it = GBAU.state.items.find(q => q.id === id);
    if (!it) return;
    if (ds.ri === 'raum') satz(id, ds.v);
    else if (ds.ri === 'anders') satz(id, GBRAEUME.naechste(it.o.einr));
    else if (['iw', 'ik', 'ib'].includes(ds.ri)) {
      offen = true;
      GBAU.setOpt(id, ds.ri, ds.v);
    }
  }
  // ---------------- cords ----------------
  let SEIL = null;
  function seil(t, g) {
    const L = g.parent && g.parent.parent && [...GB3D.LIVE.values()].find(q => q.group === g.parent.parent),
      alt = g.children.find(c => c.userData.seil);
    if (alt) g.remove(alt);
    if (!L || !L.B.innen) return;
    const l = GBINNEN.hangZ(L.B.innen.raum, t.e.x, t.e.y) - (t.e.z || 0);
    if (!(l > 0.02 && l < 3)) return;
    if (!SEIL)
      SEIL = {
        geo: new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, 0.5, 0),
        dunkel: plain({ color: 0x3a342c, roughness: 0.9 }),
        hell: plain({ color: 0xcdb68a, roughness: 0.95 }),
      };
    const m = new THREE.Mesh(SEIL.geo, t.d.kat === 'licht' ? SEIL.dunkel : SEIL.hell);
    m.scale.set(t.d.seil, l, t.d.seil);
    m.userData.seil = true;
    m.userData.noMerge = true;
    g.add(m);
  }
  // ---------------- daylight in the room one stands in ----------------
  const tag = {
    key: 'gginnen-tag',
    b: { c: [0, 0], az: 90 },
    lx: 0,
    ly: 0,
    z: 0,
    mat: null,
    glow: 0,
    dist: 5,
    inten: 1,
    color: 0xfff3e2,
    sw: null,
    label: '',
    room: () => tag.id !== 0,
    id: 0,
  };
  GLAMPS.push(tag);
  // ---------------- the lamps of the room one stands in ----------------
  let RL = new Set(); // what is noted with GGABEND
  function lampen(id) {
    const jetzt = new Set();
    if (id) {
      const cur = GARTEN.cur(),
        vorn = 'gginnen:' + id + ':';
      for (const l of GLAMPS) {
        if (!l.key.startsWith(vorn) || l.key === cur || !GARTEN.isOn(l.key)) continue;
        // (candles light by themselves, flame by flame)
        const i = +l.key.slice(vorn.length).split(':')[0],
          t = window.GGINNEN.dinge(id).find(q => q.i === i),
          A = t && t.g && GGSCHEIN.AN.get(t.g);
        if (A && A.lampen.length) continue;
        const w = worldOf(l.b, l.lx, l.ly),
          k = 'raum:' + l.key;
        jetzt.add(k);
        GGABEND.melde(k, {
          x: w[0],
          y: w[1],
          z: l.z - 0.05,
          farbe: l.color,
          cd: l.inten * 0.62,
          weite: l.dist,
          gr: 0.14,
        });
      }
    }
    for (const k of RL) if (!jetzt.has(k)) GGABEND.weg(k);
    RL = jetzt;
  }
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 0.35) return;
    acc = 0;
    let hier = null;
    if (GB3D.LIVE.size && P.mode === 'walk')
      for (const [id, L] of GB3D.LIVE) {
        const I = L.B.innen,
          R = I && I.raum;
        if (!R || !R.tuer || !L.B.facts || L.B.facts.glas) continue;
        const dx = P.x - L.r.cx,
          dy = P.y - L.r.cy,
          x = dx * L.r.c + dy * L.r.s,
          y = -dx * L.r.s + dy * L.r.c;
        if (Math.abs(x) <= R.hw && Math.abs(y) <= R.hd && Math.abs(P.feet - L.gz - R.zf) < 1) hier = [id, L, R];
      }
    lampen(hier && hier[0]);
    let el = 45;
    if (hier && DN.active) {
      try {
        el = DN.sky(DN.jdOf(CLOCK.t)).sunEl;
      } catch (e) {
        el = 45;
      }
    }
    const hell = DN.mode === 'night' ? 0 : Math.max(0, Math.min(1, (el + 3) / 14));
    if (!hier || hell <= 0.02) {
      if (tag.id) {
        tag.id = 0;
        GARTEN.set(tag.key, false, true);
      }
      return;
    }
    const [id, L, R] = hier,
      // the light comes from the side of the biggest opening, a little below the ceiling
      F = R.fenster.filter(f => f.a1 - f.a0 > 0.3),
      flaeche = F.reduce((s, f) => s + (f.a1 - f.a0) * (f.h - f.s), 0.5),
      f = F.sort((a, b) => (b.a1 - b.a0) * (b.h - b.s) - (a.a1 - a.a0) * (a.h - a.s))[0],
      m = f ? (f.a0 + f.a1) / 2 : 0,
      an = 0.45,
      pos =
        !f || f.wand === 'v'
          ? [f ? m * 0.5 : 0, R.hd * an]
          : f.wand === 'h'
            ? [m * 0.5, -R.hd * an]
            : f.wand === 'l'
              ? [-R.hw * an, m * 0.5]
              : [R.hw * an, m * 0.5],
      inten = +(hell * Math.min(1, 0.55 + flaeche * 0.3) * Math.min(3.4, 1.5 + R.hw * R.hd * 0.55)).toFixed(2),
      neu = tag.id !== id || Math.abs(tag.inten - inten) > 0.08;
    if (!neu) return;
    Object.assign(tag, {
      id,
      inten,
      lx: pos[0],
      ly: pos[1],
      z: L.gz + R.zf + Math.min(R.zh, 2.3) - 0.35,
      dist: 3.4 + R.hw + R.hd,
      color: el < 6 ? 0xffd9b0 : 0xfff3e2,
    });
    tag.b = { c: [L.it.x, L.it.y], az: L.it.az };
    GARTEN.set(tag.key, true, true);
    GARTEN.place(true);
    markDirty(true);
  }, 'gg/gg_innen_raum');
  return { html, klick, seil, tag };
})();
window.GGINNENRAUM = GGINNENRAUM;
