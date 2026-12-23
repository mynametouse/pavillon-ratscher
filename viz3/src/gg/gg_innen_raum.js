// ===================== natur-innen: ready rooms, walls and floor in the properties; cords; daylight in a room (GGINNENRAUM) =====================
// - What gg/gg_einrichten.js shows under the sets of a chosen building: „Fertige Räume“ (gbau/gb_innen_saetze.js), „Anders einrichten“ (the next variant), „Wände,
//   Decke, Boden“ (gbau/gb_innen_raum.js) as small swatches. A click is one step of the one undo.
// - „Farben der Stoffe“ (o.is: gg/gg_dinge_innen_bild.js INNENWELT) and „Abendlicht“ (o.il): which lamps of a room burn by themselves in the evening and how
//   bright – all of them bright; dimmed ceiling lamp, small lamps, candles and the stove; or candles, stove and strings of lights alone. gg/gg_nutzen.js and
//   gg/gg_feuer.js ask lampe() and ofen(); what somebody switches by hand holds until the day turns, as before.
// - What the room can do in one line: beds, seats, stove, storage, free floor.
// - seil(): a hanging thing on a cord (d.seil: its radius) hangs at the height one wants; what is missing up to the rafters is drawn as cord.
// - By day a room without a burning lamp was dark as a cellar: the light that comes in through door and windows and is thrown back by walls and floor.
//   The garden's one shared lamp (garden/garten_in.js GARTEN) lends itself for it while somebody is inside by day – no new light, no new program.
// - In the evening that lamp stands at the brightest one that burns; the others – the floor lamp, the one by the bed – light what is near them through the
//   numbers all materials read (natur-aussen's GGABEND). Only for the room one stands in: this light knows no walls – and for the glass houses, from everywhere.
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
import { INNENWELT } from './gg_dinge_innen_bild.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGSCHEIN } from './gg_dinge_schein.js';
export const GGINNENRAUM = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  // ---------------- the light of the evening ----------------
  const LICHT = [
    { id: 'hell', name: 'Hell', text: 'Alle Lampen brennen, die Deckenlampe am hellsten – zum Arbeiten und Kochen.' },
    { id: 'gemuetlich', name: 'Gemütlich', text: 'Deckenlampe gedimmt, dazu die kleinen Lampen, Kerzen und der Ofen.' },
    { id: 'kerzen', name: 'Nur Kerzen', text: 'Kerzen, Ofen und Lichterketten, sonst nichts.' },
  ];
  // what holds for a building: what was chosen, else dim in a ready room, bright as ever elsewhere
  const abendVon = it => {
    const o = (it && it.o) || {};
    return LICHT.some(q => q.id === o.il)
      ? o.il
      : GBINNEN.raeume(it.typ).some(q => q.id === GBRAEUME.teile(o.einr).id)
        ? 'gemuetlich'
        : 'hell';
  };
  const KETTE = new Set(['lichterkette', 'lichterglas']);
  // a room is dark before the garden is
  let dunkelT = -1,
    dunkelV = false;
  function dunkel() {
    const t = Math.floor(CLOCK.t / 2);
    if (t !== dunkelT) {
      dunkelT = t;
      try {
        dunkelV = DN.mode === 'night' || (DN.active && DN.sky(DN.jdOf(CLOCK.t)).sunEl < 2.5);
      } catch (e) {
        dunkelV = false;
      }
    }
    return dunkelV;
  }
  const kerzenDa = L =>
    L.B.innen.liste.some(
      e => ((GBINNEN.ding(e.d) || {}).nutzen || []).some(n => n.art === 'feuer') || (GBINNEN.ding(e.d) || {}).zuend
    );
  // a lamp in a closed room: { an: burns by itself in the evening, k: how much of its strength }
  function lampe(lp, L) {
    const w = abendVon(L.it),
      d = GBINNEN.ding(lp.n.d) || {},
      oben = !!d.decke && !KETTE.has(d.id),
      nacht = dunkel();
    if (w === 'hell') return { an: nacht && lp.elektrisch, k: 1 };
    if (w === 'gemuetlich') return { an: nacht && (lp.elektrisch || !!d.zuend), k: oben ? 0.6 : 1 };
    // candles alone; in a room without any, the small lamps low
    if (!lp.elektrisch || KETTE.has(d.id)) return { an: nacht, k: 1 };
    return kerzenDa(L) ? { an: false, k: 1 } : { an: nacht && !oben, k: 0.45 };
  }
  // does the stove of this building burn by itself in the evening
  const ofen = L =>
    !!(L && L.it.typ !== 'ding' && L.B.innen && L.B.innen.raum.tuer && abendVon(L.it) !== 'hell' && dunkel());
  // ---------------- what a room can do ----------------
  const BETT = { 'bett-doppel': 2, etagenbett: 2 },
    zahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele),
    komma = (v, n = 1) => v.toFixed(n).replace('.', ',');
  function kann(I) {
    const R = I.raum,
      out = [];
    let bett = 0,
      sitz = 0,
      vol = 0,
      voll = 0,
      feuer = '',
      koch = false;
    for (const e of I.liste) {
      const d = GBINNEN.ding(e.d);
      if (!d || e.y > R.hd) continue;
      const N = d.nutzen || [],
        l = N.filter(n => n.art === 'liegen').length;
      if (l && d.kat === 'schlafen') bett += BETT[d.id] || 1;
      sitz += N.filter(n => n.art === 'sitzen').length;
      if (N.some(n => n.art === 'feuer') || (d.kat === 'ofen' && /ofen/.test(d.id))) feuer = feuer || 'Ofen';
      if (d.id === 'kuechenzeile') koch = true;
      if (d.kat === 'regal' && !d.klein && !/garderobe/.test(d.id)) vol += d.mass[0] * d.mass[1] * d.mass[2] * 0.6;
      if (/truhe/.test(d.id)) vol += d.kat === 'regal' ? 0 : d.mass[0] * 0.34 * d.mass[2] * 0.7;
      const h = GBINNEN.huelle(e, R);
      if (h && h[4] < 0.3 && !d.klein && !d.decke && !GBINNEN.flach(d)) voll += d.mass[0] * d.mass[2];
    }
    if (bett) out.push(zahl(bett, 'Schlafplatz', 'Schlafplätze'));
    if (sitz) out.push(zahl(sitz, 'Sitzplatz', 'Sitzplätze'));
    if (koch) out.push('Kochen');
    if (feuer) out.push(feuer);
    if (vol > 0.03) out.push(komma(vol) + ' m³ Stauraum');
    const frei =
      4 * R.hw * R.hd -
      voll -
      (R.fest || []).filter(f => f[4] < 0.3).reduce((q, f) => q + (f[1] - f[0]) * (f[3] - f[2]), 0);
    if (I.liste.length && frei > 0.3) out.push(komma(frei) + ' m² Boden frei');
    return out;
  }
  // ---------------- the properties ----------------
  const FELD = [
    ['iw', 'wand', 'Wände', GBINNENRAUM.WAND],
    ['ik', 'decke', 'Decke', GBINNENRAUM.DECKE],
    ['ib', 'boden', 'Boden', GBINNENRAUM.BODEN],
  ];
  // a choice as a round patch: one colour, or the stripes of a cloth; a ceiling as the section of a house – open up to the roof, or flat
  const streifen = L =>
    `linear-gradient(90deg,${L.map((c, i) => `${hex(c)} ${(i * 100) / L.length}% ${((i + 1) * 100) / L.length}%`).join(',')})`;
  const haus = (c, flach) =>
    `<svg viewBox="0 0 20 18" width="20" height="18" aria-hidden="true" style="display:block"><path d="M2 8 10 2l8 6v8H2z" fill="none" stroke="currentColor" opacity=".55"/><path d="${
      flach ? 'M2 7h16v3H2z' : 'M2 8 10 2l8 6v3l-8-6-8 6z'
    }" fill="${hex(c)}" stroke="rgba(0,0,0,.35)" stroke-width=".6"/></svg>`;
  const knopf = (ri, v, an, name, inhalt, o = {}) =>
    `<button type="button"${o.c ? ` class="sw" style="--c:${o.c}"` : inhalt.startsWith('<svg') ? ' style="padding:3px 6px"' : ''} data-ri="${ri}" data-v="${v}" aria-pressed="${an}" title="${esc(o.titel || name)}"${inhalt === esc(name) ? '' : ` aria-label="${esc(name)}"`}>${inhalt}</button>`;
  const zeile = (name, inhalt) =>
    `<div class="gb-row" role="group" aria-label="${name}"><label>${name}</label><div class="gb-chips">${inhalt}</div></div>`;
  function html(it, I) {
    const R = GBINNEN.raeume(it.typ),
      jetzt = GBRAEUME.teile(I.satz).id,
      r = R.find(q => q.id === jetzt),
      o = it.o || {},
      k = kann(I);
    let out = k.length ? `<p class="gg-leise">${esc(k.join(' · '))}</p>` : '';
    if (R.length)
      out +=
        '<h4>Fertige Räume</h4><div class="gb-chips" role="group" aria-label="Fertige Räume">' +
        R.map(q => knopf('raum', q.id, q.id === jetzt, q.name, esc(q.name), { titel: q.text })).join('') +
        '</div>' +
        (r
          ? `<p class="gg-leise">${esc(r.text)}</p><div class="gg-akt"><button type="button" class="gg-btn sm" data-ri="anders" title="Dasselbe Zimmer mit anderen Möbeln, an anderen Wänden">Anders einrichten</button></div>`
          : '');
    if (I.liste.length && I.raum.tuer) {
      const w = o.is || 'natur',
        l = abendVon(it);
      out +=
        '<h4>Stimmung</h4>' +
        zeile(
          'Stoffe',
          INNENWELT.LISTE.map(q =>
            knopf('is', q.id, w === q.id, 'Stoffe: ' + q.name, '', { c: streifen(q.farben), titel: q.name })
          ).join('')
        ) +
        zeile('Abends', LICHT.map(q => knopf('il', q.id, l === q.id, q.name, esc(q.name), { titel: q.text })).join(''));
    }
    if (GBINNENRAUM.kann(GBKAT.typ(it.typ), I.o || GBKAT.opts(it.typ, it.o))) {
      const L = GBINNEN.look(it.typ, it.o);
      out +=
        '<details class="gg-falt gg-innenraum" style="margin:10px 0 8px"' +
        (offen ? ' open' : '') +
        '><summary><span class="gg-falt-n">Wände, Decke und Boden</span></summary>' +
        FELD.map(([ri, f, name, liste]) =>
          zeile(
            name,
            liste
              .map(q =>
                ri === 'ik'
                  ? knopf(ri, q.id, L[f] === q.id, name + ': ' + q.name, haus(q.hex, q.flach), { titel: q.name })
                  : knopf(ri, q.id, L[f] === q.id, name + ': ' + q.name, '', { c: hex(q.hex), titel: q.name })
              )
              .join('')
          )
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
    } else if (ds.ri === 'is' || ds.ri === 'il') GBAU.setOpt(id, ds.ri, ds.v);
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
  function lampen(ids) {
    const jetzt = new Set(),
      cur = GARTEN.cur();
    for (const id of ids) {
      const vorn = 'gginnen:' + id + ':';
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
    const glas = []; // the glass houses: nothing holds their light back, their lamps shine from wherever one looks
    if (GB3D.LIVE.size)
      for (const [id, L] of GB3D.LIVE) {
        const I = L.B.innen,
          R = I && I.raum;
        if (!R || !R.tuer || !L.B.facts) continue;
        // (… and the room one furnishes from above, its roof off)
        if (L.B.facts.glas || (P.mode !== 'walk' && window.GGEINR && window.GGEINR.id === id)) {
          glas.push(id);
          continue;
        }
        if (P.mode !== 'walk') continue;
        const dx = P.x - L.r.cx,
          dy = P.y - L.r.cy,
          x = dx * L.r.c + dy * L.r.s,
          y = -dx * L.r.s + dy * L.r.c;
        if (Math.abs(x) <= R.hw && Math.abs(y) <= R.hd && Math.abs(P.feet - L.gz - R.zf) < 1) hier = [id, L, R];
      }
    lampen(hier ? [hier[0], ...glas] : glas);
    let el = 45;
    if (hier && DN.active) {
      try {
        el = DN.sky(DN.jdOf(CLOCK.t)).sunEl;
      } catch (e) {
        el = 45;
      }
    }
    // (v25-drinnen: where the room has its own light, worked out from its windows, no lamp has to stand for the day)
    const eigen = hier && window.RAUMLICHT && window.RAUMLICHT.in === hier[0],
      hell = DN.mode === 'night' || eigen ? 0 : Math.max(0, Math.min(1, (el + 3) / 14));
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
      // … and at least 95 cm from it: nearer it would burn a spot into the wall or the door
      ab = h => Math.max(0, Math.min(h * 0.45, h - 0.95)),
      pos =
        !f || f.wand === 'v'
          ? [f ? m * 0.5 : 0, ab(R.hd)]
          : f.wand === 'h'
            ? [m * 0.5, -ab(R.hd)]
            : f.wand === 'l'
              ? [-ab(R.hw), m * 0.5]
              : [ab(R.hw), m * 0.5],
      inten = +(hell * Math.min(1, 0.55 + flaeche * 0.3) * Math.min(3.4, 1.5 + R.hw * R.hd * 0.55)).toFixed(2),
      neu = tag.id !== id || Math.abs(tag.inten - inten) > 0.08;
    if (!neu) return;
    Object.assign(tag, {
      id,
      inten,
      lx: pos[0],
      ly: pos[1],
      z: L.gz + R.zf + Math.min(R.zh, 2.3) - (R.dach ? 0.35 : 0.75), // (close under a flat ceiling it would burn a spot into it)
      dist: 3.4 + R.hw + R.hd,
      color: el < 6 ? 0xffd9b0 : 0xfff3e2,
    });
    tag.b = { c: [L.it.x, L.it.y], az: L.it.az };
    GARTEN.set(tag.key, true, true);
    GARTEN.place(true);
    markDirty(true);
  }, 'gg/gg_innen_raum');
  return { html, klick, seil, tag, LICHT, abendVon, lampe, ofen, kann };
})();
window.GGINNENRAUM = GGINNENRAUM;
