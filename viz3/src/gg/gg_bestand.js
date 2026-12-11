// ===================== garten-bestand (V20s): changing the buildings of today in the workplace (GGBEST) =====================
// Falko, 9.12.2026: „Es soll auch alles Bestehende in einem bestimmten Modus verschiebbar sein und wenn wirklich komplett anders aussehen
// können … Also alles soll grundsätzlich verschiebbar sein und veränderbar.“ A building of today chosen in the workplace (the library's
// shelf „Bestand“, a click in the plan) gets a section „Im Entwurf verändern“ under its properties:
//   Verschieben – a switch: while it is on, the building is dragged in the plan or in the Vogelblick (R or the buttons turn it by 15°,
//                 Shift+R by 5°); Esc or the switch again ends it. One drag is one step of „Rückgängig“.
//   ↺ ↻         – turned by 15° around its middle.
//   Abreißen    – taken away in this draft (it stays in the library's shelf, „Wieder aufbauen“ brings it back).
//   Ersetzen …  – taken away, and a planned building of the catalogue stands in its place: its middle, its direction, its size as far as
//                 the type allows (one step of „Rückgängig“). That is how a building of today can look completely different.
//   Zurück      – where the plan of the site puts it.
// Every change is the draft's (GBAU.bestand → gbau/gb_bestand.js): the garden of today stays the start of every draft, the other drafts and
// the plan of the site do not see it. While a building is dragged, only it moves (bldSet through GBBEST); colliders, floors and the grass
// follow when it is let go.
// A tree of today (the plan: a tap at its trunk; the Vogelblick: a click on it; the shelf „Bestand“) has the section „Baum von heute“:
// „Fällen“ takes it out of this draft – no crown, no trunk, no shade for the sun map and the advisers –, „Wieder stehen lassen“ brings
// it back (GBAU.baum, one step of „Rückgängig“). In the plan a felled tree is a dashed circle.
//   GGBEST.zieht        the drag running: { key, x0, y0, c0 } or null
//   GGBEST.bewegen(k)   the switch „Verschieben“ for k (null: off)       GGBEST.drehe(k, grad)   GGBEST.ersetze(k, typ) → id of the new thing
//   GGBEST.baumBei(x, y)  the tree of today whose trunk is near (index) or null     GGBEST.baeume()  the garden's trees of today
// garten-bestand (V20t): the small things of today (garden/heute_reg.js: the table with its chairs, the benches, the tank, the terrace at
// the brook, the young trees …) are chosen as art 'heute' (id: their key; in the draft 'h:' + key) – from the shelf „Bestand“, a tap in
// the plan, a click in the Vogelblick. Their section „Im Entwurf verändern“: Verschieben (plan and Vogelblick, R turns), ↺ ↻, Entfernen
// / Wieder hinstellen, Zurück; the fence at the field path and the stepping stones only Entfernen.
//   GGBEST.dingBei(x, y)  the small thing of today at a point (its key) or null
// garten-richtig (V20v): a tree of today can be put right – Falko, 10.12.2026: the big trees „stehen ja teilweise nicht an der echten
// Position, aber könnte ich mit ein paar Klicks an die richtige schieben und dann eben muss ich auch speichern können“. Chosen, it
// follows a drag (the plan: within reach of its trunk; the Vogelblick: on the tree itself or at its foot) and the arrow keys like the
// other things of today – but that is no change of the draft (a grown tree is not moved, it is felled and planted anew): it says where
// the tree really stands, for every draft and the game (GBBEST.grund), kept with the plan of the site in this browser at once
// (SITEPLAN.sichere) and for the other devices when the plan is published („Teilen“). One step of „Rückgängig“ each; „Zurück zum
// Grundstand“ puts it where the site has it. In the plan a thin line leads from there to where it stands.
//   GGBEST.richte(idx, { dx, dy } | null)   put a tree right (null: as the site has it) → true when it changed
// garten-richtig (V20w): a building or small thing of today that the draft moved or turned can be taken over as today – „Als Heute
// übernehmen“: it really stands like that. The plan of the site takes the change (a building's base, a small thing's: site.heute.ding),
// the draft lets go of it – one step of „Rückgängig“ –, and every draft and the game have it there. „Zurück zum Grundstand“ takes a
// small thing's base back.
//   GGBEST.uebernehme(key) → true      GGBEST.grundZurueck(key) → true
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD, bldRects, inRect, rectCorners } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
export const GGBEST = (() => {
  let GGr = null;
  // garten-tempo (V20u): „Verschieben“ is on for what is chosen (S.an: its key) unless its button switched it off (S.aus) – Falko,
  // 10.12.2026, did not find that a building of today can be moved: it had to be switched on first
  const S = {
    aus: false,
    zieht: null,
    ersetzen: null,
    n: 0,
    get an() {
      return this.aus ? null : wahlKey();
    },
    set an(k) {
      this.aus = !k;
    },
  };
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // what a key is changed by: a building or small thing in the draft, a tree (garten-richtig) against where the site has it
  const aendOf = k =>
    Object.assign(
      { dx: 0, dy: 0, da: 0, weg: false },
      (istBaum(k) ? GBBEST.grundVon(+k.slice(2)) : GBBEST.aend(k)) || {}
    );
  // garten-bestand (V20t): the footprint of a building of today or of a small thing ('h:' + key)
  const istDing = k => typeof k === 'string' && k.startsWith('h:');
  // garten-richtig (V20v): a tree of today ('b:' + its index)
  const istBaum = k => typeof k === 'string' && k.startsWith('b:');
  const gibt = k =>
    istBaum(k) ? !!GBBEST.baum(+k.slice(2)) : istDing(k) ? GBBEST.schluessel().includes(k) : !!BUILD[k];
  const rechte = k => (istDing(k) || istBaum(k) ? GBBEST.rechtecke(k) : BUILD[k] ? bldRects(BUILD[k]) : []);
  // the key in the draft of what the frame chose ({ art, id }), null for what is not of today
  const keyVon = s =>
    !s ? null : s.art === 'bestand' ? s.id : s.art === 'heute' ? 'h:' + s.id : s.art === 'baum' ? 'b:' + s.id : null;
  // the key of the frame's choice if it is a building or a small thing of today that can be moved in this draft
  function wahlKey() {
    const k = keyVon(GGr && GGr.on && GGr.sel);
    return k && gibt(k) && !GBBEST.weg(k) && !GBBEST.fest(k) ? k : null;
  }
  // ---------------- the footprint: middle, direction of the long side, length and depth (all its rectangles together) ----------------
  function umriss(k) {
    const R = rechte(k);
    if (!R.length) return null;
    const g = R.reduce((a, r) => (r.hx * r.hy > a.hx * a.hy ? r : a)),
      a = (g.az * Math.PI) / 180,
      ux = [Math.sin(a), Math.cos(a)],
      vy = [-Math.cos(a), Math.sin(a)];
    let u0 = 1e9,
      u1 = -1e9,
      v0 = 1e9,
      v1 = -1e9;
    for (const r of R)
      for (const p of rectCorners(r)) {
        const u = p[0] * ux[0] + p[1] * ux[1],
          v = p[0] * vy[0] + p[1] * vy[1];
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
        v0 = Math.min(v0, v);
        v1 = Math.max(v1, v);
      }
    const um = (u0 + u1) / 2,
      vm = (v0 + v1) / 2;
    return { x: ux[0] * um + vy[0] * vm, y: ux[1] * um + vy[1] * vm, az: g.az, w: u1 - u0, d: v1 - v0 };
  }
  // ---------------- the trees of today in the garden (garden/trees.js BAUMREG; site.js [x, y, crown radius, height, kind]) ----------------
  function baeume() {
    const T = (window.SITE && window.SITE.trees) || [],
      bd = window.SITE && window.SITE.garden,
      R = window.GPLAN && window.GPLAN.RULES,
      out = [];
    if (!window.BAUMREG || !bd || !R) return out;
    for (const idx of window.BAUMREG.keys()) {
      const b = T[idx] ? GBBEST.baum(idx) : null;
      // the garden's own (on or right at the boundary): the measured crowns round it are the neighbours'
      if (b && (R.inPoly(b.x, b.y, bd) || R.edgeDist(b.x, b.y, bd) < 1.5)) out.push(b);
    }
    return out.sort((a, c) => a.idx - c.idx);
  }
  // the trunk within reach of a point (the crown's middle third, at least 0.8 m)
  function baumBei(x, y) {
    let best = null,
      bd = 1e9;
    for (const b of baeume()) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < Math.max(0.8, b.r * 0.35) && d < bd) {
        bd = d;
        best = b.idx;
      }
    }
    return best;
  }
  // the tree an instanced mesh's instance draws (the Vogelblick's click)
  let RUECK = null;
  function baumVon(im, i) {
    if (!RUECK) {
      RUECK = new Map();
      for (const [idx, R] of window.BAUMREG || []) for (const [m, j] of R.inst) RUECK.set(m.uuid + ':' + j, idx);
    }
    const v = RUECK.get(im.uuid + ':' + i);
    if (v == null) RUECK = null; // a model tree may have come since
    return v == null ? null : v;
  }
  function faelle(idx, weg = true) {
    const ok = GBAU.baum(idx, weg);
    if (ok) S.n++;
    if (GGr) GGr.neu();
    return ok;
  }
  // ---------------- changes (each one step of „Rückgängig“) ----------------
  // ---------------- garten-richtig (V20v): a tree put right – for good, everywhere; one step of „Rückgängig“ ----------------
  const stand = () => JSON.stringify(GBBEST.grundState());
  let letzter = null; // the last such step { idx, t, s }: pushes that follow at once are the same step
  function richte(idx, c) {
    const b = GBBEST.baum(idx);
    if (!b || !window.HEUTEFIX) return false;
    const vor = GBBEST.grundState(),
      M = window.HEUTEFIX.lese(vor);
    if (c && (c.dx || c.dy)) M.set(idx, [Math.round(c.dx * 100) / 100, Math.round(c.dy * 100) / 100]);
    else M.delete(idx);
    const war = stand();
    GBBEST.grund(M);
    if (stand() === war) return false;
    SITEPLAN.sichere();
    S.n++;
    const nach = GBBEST.grundState(),
      now = performance.now();
    if (letzter && letzter.idx === idx && now - letzter.t < 1500 && JSON.stringify(letzter.s.nach) === war) {
      // the push before this one, a moment ago: one step
      letzter.s.nach = nach;
      letzter.t = now;
    } else if (GGr && GGr.verlauf) {
      const s = {
        name: b.name + ' richtiggestellt',
        vor0: vor,
        nach,
        zurueck() {
          GBBEST.grund(this.vor0);
          SITEPLAN.sichere();
        },
        vor() {
          GBBEST.grund(this.nach);
          SITEPLAN.sichere();
        },
      };
      GGr.verlauf.schritt(s);
      letzter = { idx, t: now, s };
    }
    if (GGr) GGr.neu();
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    return true;
  }
  // ---------------- garten-richtig (V20w): what the draft changed of a building or small thing, taken over as today ----------------
  const r2 = v => Math.round(v * 100) / 100;
  // the plan of the site changed and kept as one step of „Rückgängig“; dazu: what else belongs to the step (changes of the draft)
  function planSchritt(name, neu, dazu) {
    const alt = SITEPLAN.siteState(),
      tu = () => {
        GGr.verlauf.schritt({ name, zurueck: () => SITEPLAN.applySite(alt), vor: () => SITEPLAN.applySite(neu) });
        SITEPLAN.applySite(neu);
        if (dazu) dazu();
      };
    if (!GGr || !GGr.verlauf || JSON.stringify(alt) === JSON.stringify(neu)) return false;
    GGr.verlauf.gruppe(name, tu);
    S.n++;
    GGr.neu();
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    return true;
  }
  function uebernehme(k) {
    const c = GBBEST.aend(k);
    if (!c || c.weg || !(c.dx || c.dy || c.da) || istBaum(k) || !gibt(k) || GBBEST.fest(k)) return false;
    const neu = SITEPLAN.siteState(),
      g = GBBEST.basis(k),
      ziel = { dx: r2(g.dx + c.dx), dy: r2(g.dy + c.dy), da: r2(g.da + c.da) };
    if (istDing(k)) {
      neu.heute = neu.heute || {};
      neu.heute.ding = Object.assign({}, neu.heute.ding, { [k.slice(2)]: ziel });
    } else neu.bld = Object.assign({}, neu.bld, { [k]: ziel });
    return planSchritt(GBBEST.name(k) + ' als Heute übernommen', neu, () => GBAU.bestand(k, null));
  }
  // a small thing of today back where the site has it (a building's base is moved in the Draufsicht or here by „Als Heute übernehmen“)
  function grundZurueck(k) {
    if (!istDing(k) || !gibt(k)) return false;
    const neu = SITEPLAN.siteState();
    if (!neu.heute || !neu.heute.ding || !neu.heute.ding[k.slice(2)]) return false;
    neu.heute = Object.assign({}, neu.heute, { ding: Object.assign({}, neu.heute.ding) });
    delete neu.heute.ding[k.slice(2)];
    return planSchritt(GBBEST.name(k) + ' zurück zum Grundstand', neu);
  }
  function setze(k, c) {
    if (istBaum(k)) return richte(+k.slice(2), c);
    const ok = GBAU.bestand(k, c);
    if (ok) S.n++;
    if (GGr) GGr.neu();
    return ok;
  }
  function drehe(k, grad) {
    if (!gibt(k) || GBBEST.fest(k) || istBaum(k)) return false;
    const c = aendOf(k);
    c.da += grad;
    return setze(k, c);
  }
  // garten-tempo (V20u): pushed by d = [dx, dy] metres (the arrow keys of the frame); s: the frame's choice
  function schiebe(s, d) {
    const k = keyVon(s);
    if (!k || !gibt(k) || GBBEST.weg(k) || GBBEST.fest(k)) return false;
    const c = aendOf(k);
    c.dx = Math.round((c.dx + d[0]) * 20) / 20;
    c.dy = Math.round((c.dy + d[1]) * 20) / 20;
    return setze(k, c);
  }
  function abreissen(k, aus = true) {
    if (!gibt(k) || (aus && !GBBEST.wegOk(k))) return false;
    const c = aendOf(k);
    c.weg = aus;
    return setze(k, c);
  }
  function zurueck(k) {
    const c = aendOf(k);
    return setze(k, c.weg ? { weg: true } : null);
  }
  // the types that can stand in its place: buildings, open buildings and a few areas
  const ERSATZ = [
    'laube',
    'pulthaus',
    'blockhaus',
    'kubus',
    'schuppen',
    'sauna-veranda',
    'gewaechshaus',
    'orangerie',
    'sitzpavillon',
    'pergola',
    'holzlager',
    'holzdeck',
    'gemuese',
    'teich',
    'wiese',
  ];
  function ersetze(k, typ) {
    const T = GBKAT.typ(typ),
      U = umriss(k);
    if (!T || !U || !GBBEST.wegOk(k)) return 0;
    // the long side of the new thing along the long side of the old one
    const lang = U.w >= U.d,
      o = GBKAT.opts(typ, { w: lang ? U.w : U.d, d: lang ? U.d : U.w }),
      az = (((Math.round(lang ? U.az : U.az + 90) % 360) + 360) % 360) | 0;
    let id = 0;
    const tu = () => {
      abreissen(k, true);
      id = GBAU.add(typ, Math.round(U.x * 10) / 10, Math.round(U.y * 10) / 10, { az, o: { w: o.w, d: o.d } });
    };
    if (GGr && GGr.verlauf && GGr.verlauf.gruppe) GGr.verlauf.gruppe(T.name + ' statt ' + GBBEST.name(k), tu);
    else tu();
    S.ersetzen = null;
    if (id && GGr) GGr.waehle('bau', id);
    return id;
  }
  // ---------------- the switch „Verschieben“ and the drag ----------------
  function bewegen(k) {
    // on for k (chosen, if it is not), off with null
    if (k && GGr && wahlKey() !== k && gibt(k))
      GGr.waehle(
        istDing(k) ? 'heute' : istBaum(k) ? 'baum' : 'bestand',
        istDing(k) ? k.slice(2) : istBaum(k) ? +k.slice(2) : k
      );
    S.aus = !(k && wahlKey() === k);
    zeigeHinweis();
    if (GGr) GGr.neu();
  }
  // the line under the bar says what can be done with what is chosen (only ours is taken away again)
  let hin = false;
  function zeigeHinweis() {
    const k = S.an;
    if (!GGr || (!k && !hin)) return;
    hin = !!k;
    GGr.hinweis(
      k
        ? GBBEST.name(k) +
            (istBaum(k)
              ? ': ziehen stellt ihn richtig · Pfeiltasten 10 cm · gilt überall, nicht nur im Entwurf'
              : ': ziehen verschiebt (Plan und Vogelblick) · Pfeiltasten 10 cm · R dreht um 15° · Entf ' +
                (istDing(k) ? 'entfernt' : 'reißt ab') +
                ' · alles nur in diesem Entwurf')
        : null
    );
  }
  const sicht = () => (P.mode === 'top' ? 'plan' : P.mode === 'orbit' ? 'vogel' : '');
  function trifft(k, gp) {
    return !!gp && rechte(k).some(r => inRect(r, gp[0], gp[1], istBaum(k) ? 0 : istDing(k) ? 0.25 : 0.4));
  }
  // garten-tempo (V20u): a planned thing standing there goes first (a bench on the terrace of today is taken, not the terrace)
  const frei = gp => !(GBAU.treffer && GBAU.treffer(gp));
  function start(k, gp, e) {
    S.zieht = {
      key: k,
      x0: gp[0],
      y0: gp[1],
      c0: aendOf(k),
      c: null,
      px: e ? e.clientX : 0,
      py: e ? e.clientY : 0,
      los: !e,
      sch: 0,
    };
    document.body.dataset.ggBestZieht = '1';
  }
  function lauf(gp) {
    const Z = S.zieht;
    if (!Z || !gp) return;
    const c = Object.assign({}, Z.c0, {
      dx: Math.round((Z.c0.dx + gp[0] - Z.x0) * 20) / 20,
      dy: Math.round((Z.c0.dy + gp[1] - Z.y0) * 20) / 20,
    });
    if (Z.c && Z.c.dx === c.dx && Z.c.dy === c.dy) return;
    Z.c = c;
    // garten-tempo (V20u): the shadow map (as costly as a frame of everything) follows four times a second, and when it is let go
    const t = performance.now(),
      sch = t - Z.sch > 250;
    if (sch) Z.sch = t;
    if (istBaum(Z.key)) {
      // garten-richtig (V20v): the tree on its way – shown only, kept when it is let go
      const M = window.HEUTEFIX.lese(GBBEST.grundState());
      if (c.dx || c.dy) M.set(+Z.key.slice(2), [c.dx, c.dy]);
      else M.delete(+Z.key.slice(2));
      GBBEST.grund(M, { probe: true, schatten: sch });
    } else GBBEST.setze(Object.assign({}, GBAU.state.best, { [Z.key]: c }), { leicht: true, schatten: sch });
    if (GGr) GGr.hinweis(GBBEST.name(Z.key) + ': ' + de(Math.hypot(c.dx - Z.c0.dx, c.dy - Z.c0.dy)) + ' m verschoben');
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    markDirty(sch);
  }
  function ende(abbruch) {
    const Z = S.zieht;
    S.zieht = null;
    delete document.body.dataset.ggBestZieht;
    if (!Z) return;
    if (!abbruch && Z.c) setze(Z.key, Z.c);
    // nothing kept from the drag that the draft does not have (a cancel, or no change)
    GBBEST.setze(GBAU.state.best);
    if (istBaum(Z.key)) GBBEST.grund(GBBEST.grundState());
    zeigeHinweis();
  }
  // the plan view: first of the plan's hooks while „Verschieben“ is on (world/siteplan.js)
  const HAKEN = {
    down(e, gp) {
      if (!S.an || !GGr || !GGr.on || e.button > 0 || !trifft(S.an, gp) || !frei(gp)) return false;
      start(S.an, gp);
      return 'take';
    },
    move(e, gp) {
      lauf(gp);
    },
    up(e, gp) {
      ende(false);
    },
    // a building taken away in the draft: its place as a dashed outline („abgerissen“)
    draw(pr) {
      if (!GGr || !GGr.on) return '';
      let h = '';
      for (const k of GBBEST.KEYS) {
        if (!GBBEST.weg(k) || !BUILD[k]) continue;
        for (const r of bldRects(BUILD[k])) {
          const pts = rectCorners(r).map(p => pr(p[0], p[1], 0.05));
          h += `<polygon class="gg-best-weg" points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`;
        }
        const c = bldRects(BUILD[k])[0],
          q = pr(c.c[0], c.c[1], 0.1);
        h += `<text class="gg-best-weg-t" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${esc(GBBEST.name(k))} – abgerissen</text>`;
      }
      // garten-bestand (V20t): a small thing taken away – its place dashed
      for (const d of GBBEST.dinge()) {
        if (!d.weg) continue;
        const pts = rectCorners(d.r).map(p => pr(p[0], p[1], 0.05)),
          q = pr(d.r.c[0], d.r.c[1], 0.1);
        h += `<polygon class="gg-best-weg" points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`;
        h += `<text class="gg-best-weg-t klein" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${esc(d.name)} – entfernt</text>`;
      }
      // garten-richtig (V20v): a tree put right – a thin line from where the site has it; the chosen tree – the ring that takes it
      for (const q of GBBEST.grundState()) {
        const a = pr(q[0], q[1], 0.05),
          c = pr(q[0] + q[2], q[1] + q[3], 0.05);
        h += `<line class="gg-best-von" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}"/><circle class="gg-best-von" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3"/>`;
      }
      if (S.an && istBaum(S.an)) {
        const r = rechte(S.an)[0],
          c = pr(r.c[0], r.c[1], 0.05),
          e = pr(r.c[0] + r.hx, r.c[1], 0.05);
        h += `<circle class="gg-best-wahl" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.max(6, Math.hypot(e[0] - c[0], e[1] - c[1])).toFixed(1)}"/>`;
      }
      // felled trees: a dashed circle of their crown
      for (const idx of GBBEST.baeume) {
        const b = GBBEST.baum(idx);
        if (!b) continue;
        const c = pr(b.x, b.y, 0.05),
          e = pr(b.x + b.r, b.y, 0.05),
          rr = Math.max(4, Math.hypot(e[0] - c[0], e[1] - c[1]));
        h += `<circle class="gg-best-weg" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${rr.toFixed(1)}"/>`;
        h += `<text class="gg-best-weg-t" x="${c[0].toFixed(1)}" y="${(c[1] + 4).toFixed(1)}">${esc(b.name)} – gefällt</text>`;
      }
      return h;
    },
  };
  SITEPLAN.hooks.unshift(HAKEN);
  // a click in the Vogelblick on a building of today chooses it, when the handle of the workplace (gg/gg_griff.js) chose nothing there
  const RC = new THREE.Raycaster(),
    NDC = new THREE.Vector2();
  function getroffen(e) {
    const el = e.target && e.target.closest ? e.target.closest('canvas') : null;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    NDC.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
    cam.updateMatrixWorld();
    RC.setFromCamera(NDC, cam);
    const roots = GBBEST.KEYS.filter(k => BUILD[k] && !BUILD[k].weg && BUILD[k].root.visible).map(k => BUILD[k].root),
      baumMs = [],
      // garten-richtig (V20v): the registry knows a tree by its nearest bark mesh; the crown and the further levels draw the same
      // instances (one set of matrices) – whichever of them shows is what the pointer is on
      erste = new Map();
    // garten-bestand (V20t): the small things of today
    for (const H of (window.HEUTE && window.HEUTE.values()) || []) if (H.root.visible) roots.push(H.root);
    for (const R of (window.BAUMREG && window.BAUMREG.values()) || [])
      for (const [m] of R.inst) {
        // (a tree of today that went with a construction phase: its group is hidden)
        if (erste.has(m.instanceMatrix) || (m.parent && !m.parent.visible)) continue;
        erste.set(m.instanceMatrix, m);
        for (const q of m.parent ? m.parent.children : [m])
          if (q.isInstancedMesh && q.instanceMatrix === m.instanceMatrix && q.visible) baumMs.push(q);
      }
    const hits = RC.intersectObjects(roots.concat(baumMs), true).filter(h => h.object.visible);
    for (const hit of hits) {
      if (hit.object.isInstancedMesh && hit.instanceId != null) {
        const idx = baumVon(erste.get(hit.object.instanceMatrix) || hit.object, hit.instanceId);
        if (idx != null && !GBBEST.baumWeg(idx)) return { art: 'baum', id: idx };
        continue;
      }
      for (let o = hit.object; o; o = o.parent) {
        if (o.userData && o.userData.bldRoot) return { art: 'bestand', id: o.userData.bldRoot };
        if (o.userData && o.userData.heute) return { art: 'heute', id: o.userData.heute };
      }
    }
    return null;
  }
  let tipp = null;
  function waehleBeimKlick(e) {
    const t = tipp;
    tipp = null;
    if (!t || !GGr || !GGr.on || sicht() !== 'vogel' || GGr.armiert || S.zieht) return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 5 || performance.now() - t.t > 600) return;
    const g = getroffen(e);
    if (!g) return;
    setTimeout(() => {
      if (!GGr.on || (GGr.sel && GGr.sel.art !== 'bestand' && GGr.sel.art !== 'baum' && GGr.sel.art !== 'heute'))
        return;
      if (!GGr.sel || GGr.sel.art !== g.art || GGr.sel.id !== g.id) GGr.waehle(g.art, g.id);
    }, 0);
  }
  // the Vogelblick: before the handle of the workplace (gg/gg_griff.js listens from the start of the mode, this from the page's start)
  function vDown(e) {
    if (e.button === 0 && GGr && GGr.on && sicht() === 'vogel')
      tipp = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (!S.an || !GGr || !GGr.on || sicht() !== 'vogel' || e.button !== 0) return;
    const gp = SITEPLAN.ground(e);
    // garten-richtig (V20v): a tree is taken at its trunk or crown too (the ground under the pointer lies far behind it there)
    let da = trifft(S.an, gp) && frei(gp);
    if (!da && gp && istBaum(S.an)) {
      const g = getroffen(e);
      da = !!g && g.art === 'baum' && 'b:' + g.id === S.an;
    }
    if (!da) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    start(S.an, gp, e);
  }
  function vMove(e) {
    const Z = S.zieht;
    if (!Z || sicht() !== 'vogel') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    // a click is not a push: the thing follows once the pointer has gone 5 px
    if (!Z.los && Math.hypot(e.clientX - Z.px, e.clientY - Z.py) < 5) return;
    Z.los = true;
    lauf(SITEPLAN.ground(e));
  }
  function vUp(e) {
    if (!S.zieht) {
      if (e.type === 'pointerup' && e.button === 0) waehleBeimKlick(e);
      return;
    }
    if (sicht() !== 'vogel') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    ende(e.type === 'pointercancel');
  }
  window.addEventListener('pointerdown', vDown, { capture: true });
  window.addEventListener('pointermove', vMove, { capture: true });
  window.addEventListener('pointerup', vUp, { capture: true });
  window.addEventListener('pointercancel', vUp, { capture: true });
  // ---------------- the section of the properties ----------------
  function html(s) {
    const k = s.id,
      B = BUILD[k];
    if (!B || !GGr) return '';
    const { ic } = GGr,
      c = GBBEST.aend(k),
      weg = GBBEST.weg(k),
      kn = (attr, icon, text, title, an) =>
        `<button type="button" class="gg-btn sm${an ? ' on' : ''}" ${attr}${an != null ? ` aria-pressed="${an ? 'true' : 'false'}"` : ''} title="${esc(title)}">${icon ? ic(icon, 14) : ''}${esc(text)}</button>`;
    let st;
    if (weg) st = 'In diesem Entwurf abgerissen.';
    else if (c && (c.dx || c.dy) && c.da)
      st = `In diesem Entwurf ${de(Math.hypot(c.dx, c.dy))} m verschoben und um ${de(Math.abs(c.da), 0)}° gedreht.`;
    else if (c && (c.dx || c.dy)) st = `In diesem Entwurf ${de(Math.hypot(c.dx, c.dy))} m verschoben.`;
    else if (c && c.da) st = `In diesem Entwurf um ${de(Math.abs(c.da), 0)}° gedreht.`;
    else st = 'Steht, wo es heute steht.';
    let h = `<h4>Im Entwurf verändern</h4><p class="gg-note">${ic('haus', 14)}<span>${esc(st)} Gilt nur für diesen Entwurf – der Garten von heute bleibt die Ausgangslage.</span></p><div class="gg-akt">`;
    if (weg) h += kn('data-gbest="auf"', 'haus', 'Wieder aufbauen', 'Steht wieder (an seinem Platz in diesem Entwurf)');
    else {
      h += kn(
        'data-gbest="zieh"',
        'zoom',
        'Verschieben',
        'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm, R dreht. Aus: ein Zug darauf dreht die Ansicht',
        S.an === k
      );
      h += kn('data-gbest="l"', 'rotl', '', 'Um 15° nach links drehen');
      h += kn('data-gbest="r"', 'rotr', '', 'Um 15° nach rechts drehen');
      if (GBBEST.wegOk(k)) {
        h += kn('data-gbest="weg"', 'trash', 'Abreißen', 'In diesem Entwurf abreißen');
        h += kn('data-gbest="ers"', 'copy', 'Ersetzen …', 'Ein neues Gebäude an seine Stelle', S.ersetzen === k);
      }
    }
    if (c && (c.dx || c.dy || c.da)) h += kn('data-gbest="zur"', 'undo', 'Zurück', 'An seinen Platz von heute');
    h += '</div>' + heuteHtml(k, c, weg);
    if (S.ersetzen === k && !weg) {
      const U = umriss(k);
      h += `<div class="gg-best-ers"><p class="gg-note"><span>Statt ${esc(GBBEST.name(k))} (${U ? de(U.w) + ' × ' + de(U.d) + ' m' : ''}) – in seiner Größe, so weit der Typ es zulässt:</span></p><div class="gg-best-liste">`;
      for (const id of ERSATZ) {
        const T = GBKAT.typ(id);
        if (!T) continue;
        const bild = window.GBBILD && GBBILD.url ? GBBILD.url('bau', id) : '';
        h += `<button type="button" class="gg-best-typ" data-gbest-typ="${esc(id)}" title="${esc(T.name)} an seine Stelle">${bild ? `<img src="${esc(bild)}" alt="" loading="lazy">` : ''}<span>${esc(T.name)}</span></button>`;
      }
      h += '</div></div>';
    }
    return h;
  }
  // garten-richtig (V20w): under the buttons of a building or small thing – what the draft moved can be taken over as today; a
  // small thing put right says so and can go back
  function heuteHtml(k, c, weg) {
    if (!GGr || weg || GBBEST.fest(k)) return '';
    const { ic } = GGr,
      g = istDing(k) ? GBBEST.basis(k) : null,
      richtig = !!g && !!(g.dx || g.dy || g.da);
    let h = '';
    if (c && (c.dx || c.dy || c.da))
      h += `<p class="gg-fein">Steht ${istDing(k) ? 'es' : 'das Gebäude'} in echt schon so? <button type="button" class="gg-btn sm" data-gbest="heute" title="Gilt dann überall – in jedem Entwurf und im Spiel – und bleibt auf diesem Gerät gespeichert">${ic('check', 13)}Als Heute übernehmen</button></p>`;
    if (richtig)
      h += `<p class="gg-fein">Richtiggestellt: ${de(Math.hypot(g.dx, g.dy))} m${g.da ? ', ' + de(Math.abs(g.da), 0) + '° gedreht' : ''} gegenüber dem Grundstand. <button type="button" class="gg-btn sm" data-gbest="grund0" title="An den Platz, den das Modell von sich aus hat">Zurück zum Grundstand</button></p>`;
    return h;
  }
  function klick(t, s) {
    aktion(s && s.id, t);
  }
  // garten-bestand (V20t): the same buttons for a small thing of today ('h:' + its key)
  function aktion(k, t) {
    const b = t.closest('[data-gbest],[data-gbest-typ]');
    if (!b || !k) return;
    if (b.dataset.gbestTyp) return void ersetze(k, b.dataset.gbestTyp);
    const a = b.dataset.gbest;
    // garten-richtig (V20v): „Teilen“ of the plan of the site – what was put right goes to the other devices with the published plan
    if (a === 'teilen') return void (SITEPLAN.teilen && SITEPLAN.teilen());
    // (V20w)
    if (a === 'heute')
      return void (
        uebernehme(k) &&
        toast(
          GBBEST.name(k) +
            ': als Heute übernommen – gilt jetzt in jedem Entwurf und im Spiel. Für andere Geräte: Menü → Teilen.',
          4200
        )
      );
    if (a === 'grund0') return void grundZurueck(k);
    if (a === 'zieh') bewegen(S.an === k ? null : k);
    else if (a === 'l') drehe(k, 15);
    else if (a === 'r') drehe(k, -15);
    else if (a === 'weg')
      abreissen(k, true) &&
        toast(
          GBBEST.name(k) + (istDing(k) ? ' ist in diesem Entwurf entfernt.' : ' ist in diesem Entwurf abgerissen.'),
          2200
        );
    else if (a === 'auf') abreissen(k, false);
    else if (a === 'zur') zurueck(k);
    else if (a === 'ers') {
      S.ersetzen = S.ersetzen === k ? null : k;
      if (GGr) GGr.neu();
    }
  }
  // a tree of today: name, size; where it stands can be put right (for good, everywhere); felled or standing in this draft
  function baumHtml(s) {
    const b = GBBEST.baum(s.id);
    if (!b || !GGr) return '';
    const k = 'b:' + s.id,
      { ic } = GGr,
      kn = (attr, icon, text, title, an) =>
        `<button type="button" class="gg-btn sm${an ? ' on' : ''}" ${attr}${an != null ? ` aria-pressed="${an ? 'true' : 'false'}"` : ''} title="${esc(title)}">${icon ? ic(icon, 14) : ''}${esc(text)}</button>`,
      weit = Math.hypot(b.x - b.xs, b.y - b.ys),
      pub = SITEPLAN.S.published,
      draussen = JSON.stringify((pub && pub.site && pub.site.heute && pub.site.heute.baum) || []);
    let h =
      `<header class="gg-eh"><div><b>${esc(b.name)}</b><small>${b.weg ? 'im Entwurf gefällt' : 'steht heute im Garten'}</small></div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
      `<h4>Standort richtigstellen</h4><p class="gg-note">${ic('baum', 14)}<span>Etwa ${de(b.h, 0)} m hoch, Krone ${de(b.r * 2, 0)} m breit. ${
        b.richtig
          ? `Richtiggestellt: ${de(weit)} m neben dem Platz aus dem Luftbild.`
          : 'Steht er in echt woanders? Ziehen oder die Pfeiltasten stellen ihn richtig.'
      } Das gilt überall – in jedem Entwurf und im Spiel – und bleibt auf diesem Gerät gespeichert.</span></p><div class="gg-akt">`;
    if (!b.weg)
      h += kn(
        'data-gbest="zieh"',
        'zoom',
        'Verschieben',
        'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm. Aus: ein Zug darauf dreht die Ansicht',
        S.an === k
      );
    if (b.richtig) h += kn('data-gbest="zur"', 'undo', 'Zurück zum Grundstand', 'An den Platz aus dem Luftbild');
    h += '</div>';
    // what was put right is this device's until the plan is published
    if (stand() !== draussen)
      h += `<p class="gg-fein">Für andere Geräte: den Planstand veröffentlichen. <button type="button" class="gg-btn sm" data-gbest="teilen" title="Öffnet „Teilen“: Planstand für alle veröffentlichen">Teilen …</button></p>`;
    h += `<h4>In diesem Entwurf</h4><p class="gg-note"><span>${b.weg ? 'Gefällt – kein Schatten, Platz für Neues.' : 'Fällen gilt nur für diesen Entwurf – der Garten von heute bleibt die Ausgangslage.'}</span></p><div class="gg-akt">${
      b.weg
        ? kn('data-gbaum="auf"', 'baum', 'Wieder stehen lassen', 'Der Baum steht wieder')
        : kn('data-gbaum="weg"', 'trash', 'Fällen', 'In diesem Entwurf fällen')
    }</div>`;
    return h;
  }
  function baumKlick(t, s) {
    if (!s) return;
    if (t.closest('[data-gbest]')) return void aktion('b:' + s.id, t);
    const b = t.closest('[data-gbaum]');
    if (!b) return;
    if (b.dataset.gbaum === 'weg' && faelle(s.id, true))
      toast(GBBEST.baum(s.id).name + ' ist in diesem Entwurf gefällt.', 2200);
    else if (b.dataset.gbaum === 'auf') faelle(s.id, false);
  }
  // ---------------- garten-bestand (V20t): a small thing of today – its own header, what the draft did with it, the buttons ----------------
  const DING_IC = {
    moebel: 'stuhl',
    platz: 'flaeche',
    holz: 'holz',
    zaun: 'zaun',
    jung: 'baum',
    weg: 'weg',
    ding: 'haus',
  };
  function dingHtml(s) {
    const k = 'h:' + s.id,
      d = GBBEST.dinge().find(q => q.key === k);
    if (!d || !GGr) return '';
    const { ic } = GGr,
      c = GBBEST.aend(k),
      kn = (attr, icon, text, title, an) =>
        `<button type="button" class="gg-btn sm${an ? ' on' : ''}" ${attr}${an != null ? ` aria-pressed="${an ? 'true' : 'false'}"` : ''} title="${esc(title)}">${icon ? ic(icon, 14) : ''}${esc(text)}</button>`;
    let st;
    if (d.weg) st = 'In diesem Entwurf entfernt.';
    else if (c && (c.dx || c.dy) && c.da)
      st = `In diesem Entwurf ${de(Math.hypot(c.dx, c.dy))} m verschoben und um ${de(Math.abs(c.da), 0)}° gedreht.`;
    else if (c && (c.dx || c.dy)) st = `In diesem Entwurf ${de(Math.hypot(c.dx, c.dy))} m verschoben.`;
    else if (c && c.da) st = `In diesem Entwurf um ${de(Math.abs(c.da), 0)}° gedreht.`;
    else st = 'Steht, wo es heute steht.';
    const gr = `Etwa ${de(d.r.hx * 2)} × ${de(d.r.hy * 2)} m.`;
    let h =
      `<header class="gg-eh"><div><b>${esc(d.name)}</b><small>${d.weg ? 'im Entwurf entfernt' : c ? 'im Entwurf verändert' : 'steht heute im Garten'}</small></div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
      `<h4>Im Entwurf verändern</h4><p class="gg-note">${ic(DING_IC[d.art] || 'haus', 14)}<span>${esc(gr)} ${esc(st)}${d.fest ? ' Lässt sich nur entfernen.' : ''} Gilt nur für diesen Entwurf – der Garten von heute bleibt die Ausgangslage.</span></p><div class="gg-akt">`;
    if (d.weg)
      h += kn('data-gbest="auf"', 'haus', 'Wieder hinstellen', 'Steht wieder (an seinem Platz in diesem Entwurf)');
    else {
      if (!d.fest) {
        h += kn(
          'data-gbest="zieh"',
          'zoom',
          'Verschieben',
          'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm, R dreht. Aus: ein Zug darauf dreht die Ansicht',
          S.an === k
        );
        h += kn('data-gbest="l"', 'rotl', '', 'Um 15° nach links drehen');
        h += kn('data-gbest="r"', 'rotr', '', 'Um 15° nach rechts drehen');
      }
      h += kn('data-gbest="weg"', 'trash', 'Entfernen', 'In diesem Entwurf entfernen');
    }
    if (c && (c.dx || c.dy || c.da)) h += kn('data-gbest="zur"', 'undo', 'Zurück', 'An seinen Platz von heute');
    return h + '</div>' + heuteHtml(k, c, d.weg);
  }
  // Entf / Rücktaste on what stands today (gg/gg_rahmen.js): a building taken away, a small thing removed, a tree felled – as the buttons
  function entferne(art, id) {
    if (art === 'baum')
      return faelle(id, true) ? (toast(GBBEST.baum(id).name + ' ist in diesem Entwurf gefällt.', 2200), true) : false;
    const k = art === 'heute' ? 'h:' + id : art === 'bestand' ? id : null;
    if (!k || GBBEST.weg(k) || !abreissen(k, true)) return false;
    toast(
      GBBEST.name(k) + (istDing(k) ? ' ist in diesem Entwurf entfernt.' : ' ist in diesem Entwurf abgerissen.'),
      2200
    );
    return true;
  }
  // the small thing of today at a point (a tap in the plan): its key, the smallest footprint first
  function dingBei(x, y) {
    let best = null;
    for (const d of GBBEST.dinge()) {
      if (d.weg || !inRect(d.r, x, y, 0.2)) continue;
      const a = d.r.hx * d.r.hy;
      if (!best || a < best.a) best = { k: d.key.slice(2), a };
    }
    return best ? best.k : null;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({
      id: 'heute',
      order: 10,
      fuer: s => s.art === 'heute',
      html: dingHtml,
      klick: (t, s) => aktion(s && 'h:' + s.id, t),
    });
    GG.eigenschaften.teil({ id: 'bestand-aendern', order: 11, fuer: s => s.art === 'bestand', html, klick });
    GG.eigenschaften.teil({
      id: 'baum-heute',
      order: 10,
      fuer: s => s.art === 'baum',
      html: baumHtml,
      klick: baumKlick,
    });
    // R turns the building being moved (the frame's R turns a planned thing – this one while „Verschieben“ is on: V20u, whenever
    // it is chosen). Esc gives up a drag; without one it is the frame's (the choice goes, and „Verschieben“ with it)
    GG.taste('r', e => (S.an ? (drehe(S.an, e && e.shiftKey ? 5 : 15), true) : false), { wenn: () => !!S.an });
    GG.taste('escape', () => (ende(true), true), { wenn: () => !!S.zieht });
  });
  // the switch goes with the selection, the mode and the draft
  KERN.on('gg:auswahl', a => {
    // garten-tempo (V20u): what is chosen can be dragged at once; its button switches that off until something else is chosen
    S.aus = false;
    zeigeHinweis();
    if (S.ersetzen && (!a || a.id !== S.ersetzen)) S.ersetzen = null;
    // garten-richtig (V20v): the plan shows the ring of a chosen tree at once
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
  });
  KERN.on('gbau:modus', m => {
    if (m && !m.on) {
      if (S.zieht) ende(true);
      S.an = null;
      S.ersetzen = null;
    }
  });
  // garten-tempo (V20u): said once per visit, as long as this draft has left the garden of today as it is – what stands can be changed
  let gesagt = false;
  KERN.on('gg:modus', m => {
    if (!m || !m.on || gesagt) return;
    gesagt = true;
    setTimeout(() => {
      if (!GGr || !GGr.on || Object.keys(GBAU.state.best || {}).length || (GBAU.state.baeume || []).length) return;
      toast(
        'Auch was heute im Garten steht, lässt sich verändern: Gebäude, Bank oder Terrasse anklicken und ziehen, mit R drehen, mit Entf abreißen – das gilt nur im Entwurf. Steht ein Baum nicht am echten Platz: anklicken und hinziehen, das gilt dann überall.',
        9000
      );
    }, 2500);
  });
  // „Vorher | Nachher“ (gg/gg_ansicht.js): before is the garden of today – the buildings too
  KERN.on('gg:vorher', v => {
    if (S.zieht) ende(true);
    GBBEST.vorher(!!(v && v.on));
  });
  KERN.on('gbau:entwurf', () => {
    if (S.zieht) ende(true);
    zeigeHinweis();
  });
  return {
    S,
    get zieht() {
      return S.zieht;
    },
    bewegen,
    richte,
    uebernehme,
    grundZurueck,
    schiebe,
    drehe,
    abreissen,
    zurueck,
    ersetze,
    umriss,
    ERSATZ,
    baeume,
    baumBei,
    faelle,
    dingBei,
    entferne,
  };
})();
window.GGBEST = GGBEST;
