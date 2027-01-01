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
//                         (v27-ferne: o = { krone: true }: in whose crown the point lies)   (o = { kasten: [x0, x1, y0, y1] }: all there, the neighbours' too)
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
// garten-bestand2: the garden of today put right, part 2 (gbau/gb_bestand.js applies it, gbau/gb_bestand_rein.js: the format) –
//   „Steht nicht (mehr)“   a tree, a small thing or a building of today that does not exist in reality: one click in its properties
//                          takes it out of today – every draft, „Vorher“, the game. It is then chosen as art 'fehlt' (id: its key
//                          'b:' + index, 'h:' + key, a building's key): „Steht doch“ brings it back. One step of „Rückgängig“.
//   Höhe, Krone            of a tree of today: − / + in its properties, as the new today; pushes that follow at once are one step
//   „Hier steht ein Baum“  the shelf „Richtigstellen“ of the library: a kind is armed (art 'heutebaum'), a click in the plan or
//                          the Vogelblick sets the tree – stock like the others; „Wieder entfernen“ takes it out again
//   Art wandeln            an added tree takes another kind – height kept, crown into the band of the new kind
//   the same shelf lists everything that was put right; a card chooses it
//   GGBEST.stehtNicht(key, on?) → true    GGBEST.groesse(idx, 'h' | 'r', ±1) → true    GGBEST.ergaenze(art, x, y) → idx
//   GGBEST.entferneBaum(idx) → true       GGBEST.artWandeln(idx, art) → true
//   GGBEST.liste()                       the corrections in words
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD, bldRects, inRect, PHN, rectCorners } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { toast } from '../audio/audio.js';
import { cv } from '../game/input.js'; // v27-arten
import { SITEPLAN } from '../world/siteplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBBESTREIN } from '../gbau/gb_bestand_rein.js';
import { GBBAUMART } from '../gbau/gb_baumart.js'; // v27-arten
import { GBBAUMREIN } from '../gbau/gb_baumart_rein.js'; // v27-arten
import { GGGRIFFREIN } from './gg_griff_rein.js'; // v27-arten
import { GBFERN } from '../gbau/gb_fernbaum.js'; // v27-ferne: the trees round the garden and today's shrubs
import { GBFERNREIN } from '../gbau/gb_fernbaum_rein.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBLAGE } from '../gbau/gb_lage.js';
export const GGBEST = (() => {
  let GGr = null;
  // garten-tempo (V20u): „Verschieben“ is on for what is chosen (S.an: its key) unless its button switched it off (S.aus) – Falko,
  // 10.12.2026, did not find that a building of today can be moved: it had to be switched on first
  const S = {
    aus: false,
    zieht: null,
    traegt: null, // v27-ferne: the tree carried along on foot { idx, c0, x0, y0, c }
    ersetzen: null,
    arten: false, // garten-bestand2: „Baum ergänzen …“ open in a tree's properties – the kinds to set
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
  // heute (23.12.2026): the garage on its slab, untouched by the draft – the change a drag, a push or a turn of it starts from
  const platte = k => (k === 'garage' ? GBBEST.aufPlatte() : null);
  const heuteGarage = k => k === 'garage' && (window.PHASE | 0) < PHN.garage;
  // what a key is changed by: a building or small thing in the draft, a tree (garten-richtig) against where the site has it
  const aendOf = k =>
    Object.assign(
      { dx: 0, dy: 0, da: 0, weg: false },
      (istBaum(k) ? GBBEST.grundVon(+k.slice(2)) : GBBEST.aend(k) || platte(k)) || {}
    );
  // garten-bestand (V20t): the footprint of a building of today or of a small thing ('h:' + key)
  const istDing = k => typeof k === 'string' && k.startsWith('h:');
  // v25-werkstatt: a machine or bench of the workshop
  const istWerk = k => istDing(k) && !!(GBBEST.ding(k) || {}).werk;
  // garten-richtig (V20v): a tree of today ('b:' + its index)
  const istBaum = k => typeof k === 'string' && k.startsWith('b:');
  // v27-nachbarn: a building of the neighbours – it is only ever put right (everywhere, no draft, no costs), with or without the aerial photo
  const nachbar = k => istDing(k) && GBBEST.nachbar(k);
  const gibt = k =>
    istBaum(k) ? !!GBBEST.baum(+k.slice(2)) : istDing(k) ? nachbar(k) || GBBEST.schluessel().includes(k) : !!BUILD[k];
  const rechte = k =>
    istDing(k) || istBaum(k)
      ? GBBEST.rechtecke(k)
      : BUILD[k]
        ? bldRects(BUILD[k]) // (natur-haus2: today's garage by its own walls, on its slab or where the draft has it)
        : [];
  // the key in the draft of what the frame chose ({ art, id }), null for what is not of today
  const keyVon = s =>
    !s ? null : s.art === 'bestand' ? s.id : s.art === 'heute' ? 'h:' + s.id : s.art === 'baum' ? 'b:' + s.id : null;
  // the key of the frame's choice if it is a building or a small thing of today that can be moved in this draft
  function wahlKey() {
    const k = keyVon(GGr && GGr.on && GGr.sel);
    // (against the aerial photo the garage stays on its slab: that is where the model puts everything else from)
    if (heuteGarage(k) && foto()) return null;
    return k && gibt(k) && !GBBEST.weg(k) && !GBBEST.fest(k) && !GBBEST.fehlt(k) ? k : null;
  }
  // ---------------- the footprint: middle, direction of the long side, length and depth (all its rectangles together) ----------------
  function umriss(k) {
    // v25-werkstatt: the workshop's own is that of its lean-to – what is written down for it is the hall and the yard of the plan
    const H = k === 'werkstatt' && window.WPLATZ && window.WPLATZ.heuteBau();
    if (H) return { x: H.x, y: H.y, az: H.az, w: H.l, d: H.d };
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
  // v27-ferne: o.kasten = [x0, x1, y0, y1] – every tree and shrub of today standing in that rectangle, the neighbours' too: { idx, x, y, r, h, wo }
  function baeume(o) {
    if (o && o.kasten) {
      const [x0, x1, y0, y1] = o.kasten,
        im = b => b && !b.fehlt && b.x + b.r > x0 && b.x - b.r < x1 && b.y + b.r > y0 && b.y - b.r < y1;
      return [...(window.BAUMREG ? window.BAUMREG.keys() : [])]
        .map(idx => GBBEST.baum(idx))
        .filter(im)
        .concat(GBFERN.imBild(x0, y0, x1, y1));
    }
    const T = (window.SITE && window.SITE.trees) || [],
      bd = GBLAGE.garten, // (lage: where it lies)
      R = window.GPLAN && window.GPLAN.RULES,
      out = [];
    if (!window.BAUMREG || !bd || !R) return out;
    for (const idx of window.BAUMREG.keys()) {
      const b = T[idx] ? GBBEST.baum(idx) : null;
      // the garden's own (on or right at the boundary): the measured crowns round it are the neighbours'
      // (garten-bestand2: one that does not stand in reality is no tree of today)
      if (b && !b.fehlt && (R.inPoly(b.x, b.y, bd) || R.edgeDist(b.x, b.y, bd) < 1.5)) out.push(b);
    }
    return out.sort((a, c) => a.idx - c.idx);
  }
  // the trunk within reach of a point (the crown's middle third, at least 0.8 m): the garden's own – v27-ferne: then every other tree and shrub of today (in the
  // plan seen from far at least eight pixels round it)
  // o.krone: in whose crown the point lies – with several the one whose trunk is nearest
  function baumBei(x, y, o = {}) {
    if (o.krone) {
      const L = baeume({ kasten: [x, x, y, y] })
        .map(b => [Math.hypot(b.x - x, b.y - y), b])
        .filter(([d, b]) => d < b.r && !GBBEST.baumWeg(b.idx))
        .sort((a, b) => a[0] - b[0]);
      return L.length ? L[0][1].idx : null;
    }
    const b = eigenerBaum(x, y);
    if (b != null) return b;
    const q = GBFERN.nah(x, y, P.mode === 'top' ? (P.th / Math.max(1, window.innerHeight)) * 8 : 0);
    return q ? q.idx : null;
  }
  function eigenerBaum(x, y) {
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
  function faelle(idx, weg = true) {
    const ok = GBAU.baum(idx, weg);
    if (ok) S.n++;
    if (GGr) GGr.neu();
    return ok;
  }
  // ---------------- changes (each one step of „Rückgängig“) ----------------
  // ---------------- garten-richtig (V20v): a tree put right – for good, everywhere; one step of „Rückgängig“ ----------------
  const stand = () => JSON.stringify(GBBEST.grundState());
  let letzter = null; // the last such step { idx, name, t, s }: pushes that follow at once are the same step
  // v25-haerte: … as long as it is still the last one: after another change, in another draft (whose steps begin anew) the push had no step of its own, and
  // „Rückgängig“ took back something else
  const oben = s => !GGr || !GGr.verlauf || !GGr.verlauf.oben || GGr.verlauf.oben(s);
  // garten-bestand2: one change of the trees of today (fn changes them through GBBEST) – kept in this browser at once, one step of
  // „Rückgängig“ (the whole list before and after)
  function baumSchritt(idx, name, fn) {
    const vor = GBBEST.grundState(),
      war = JSON.stringify(vor);
    fn();
    const nach = GBBEST.grundState();
    if (JSON.stringify(nach) === war) return false;
    SITEPLAN.sichere();
    S.n++;
    const now = performance.now();
    if (
      letzter &&
      letzter.idx === idx &&
      letzter.name === name &&
      now - letzter.t < 1500 &&
      oben(letzter.s) &&
      JSON.stringify(letzter.s.nach) === war
    ) {
      // the push before this one, a moment ago: one step
      letzter.s.nach = nach;
      letzter.t = now;
    } else if (GGr && GGr.verlauf) {
      const s = {
        name,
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
      letzter = { idx, name, t: now, s };
    }
    if (GGr) GGr.neu();
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    return true;
  }
  // c: { dx, dy } from where the site has the tree (null: there); a tree that was added is moved by it
  function richte(idx, c) {
    const b = GBBEST.baum(idx);
    if (!b) return false;
    return baumSchritt(idx, b.name + ' richtiggestellt', () => GBBEST.baumOrt(idx, c));
  }
  // ---------------- garten-bestand2: a tree's size, a tree that does not stand, a tree the model lacks ----------------
  function groesse(idx, was, d) {
    const b = GBBEST.baum(idx);
    if (!b || b.fehlt) return false;
    const h = was === 'h' ? GBBEST.baumStufe(idx, 'h', d) : null,
      r = was === 'r' ? GBBEST.baumStufe(idx, 'r', d) : null;
    return baumSchritt(idx, b.name + ': Größe richtiggestellt', () => GBBEST.baumGroesse(idx, h, r));
  }
  // a tree of the site back as the site has it: its place and its size
  function baumZurueck(idx) {
    const b = GBBEST.baum(idx);
    if (!b || b.neu) return false;
    return baumSchritt(idx, b.name + ' zurück zum Grundstand', () => {
      GBBEST.baumOrt(idx, null);
      GBBEST.baumGroesse(idx, null, null);
    });
  }
  // (v27-arten: h, r: its size, else the usual one; still: it is not chosen – the next one follows)
  function ergaenze(art, x, y, h, r, still) {
    const A = GBBESTREIN.ARTEN[art];
    if (!A) return -1;
    let idx = -1;
    baumSchritt(-1, A.name + ' ergänzt', () => {
      idx = GBBEST.baumNeu(art, x, y, h, r);
    });
    // (every tree added is a step of its own)
    letzter = null;
    if (idx >= 0 && GGr && GGr.on && !still) GGr.waehle('baum', idx);
    return idx;
  }
  function entferneBaum(idx) {
    const b = GBBEST.baum(idx);
    if (!b || !b.neu) return false;
    return baumSchritt(idx, b.name + ' wieder entfernt', () => GBBEST.baumEntf(idx));
  }
  // v27-arten: a tree somebody added becomes another kind; one of the site's or of the measured ones does not know what it is: it „does not stand“, and one of that
  // kind stands in its place, as high and as wide – one step for the one who clicks
  function artWandeln(idx, art) {
    const b = GBBEST.baum(idx),
      A = GBBESTREIN.ARTEN[art];
    if (!b || !A || b.fehlt || (b.neu && artVon(idx) === art)) return false;
    const name = A.name + ' statt ' + b.name;
    if (b.neu) return baumSchritt(idx, name, () => GBBEST.baumArt(idx, art));
    const nein = zuVoll(b.x, b.y);
    if (nein) return (toast(nein, 3200), false);
    let neu = -1;
    const ok = baumSchritt(-1, name, () => {
      neu = GBBEST.baumNeu(art, b.x, b.y, b.h, b.r);
      if (neu >= 0) GBBEST.baumFehlt(idx, true);
    });
    letzter = null;
    if (neu >= 0 && GGr && GGr.on) GGr.waehle('baum', neu);
    return ok;
  }
  // the kind of a tree of today, if anybody knows it
  function artVon(idx) {
    const b = GBBEST.baum(idx),
      q = window.SITE && window.SITE.trees && window.SITE.trees[idx],
      k = (b && b.art) || (q && q[4]);
    return k && Object.prototype.hasOwnProperty.call(GBBESTREIN.ARTEN, k) ? k : null;
  }
  // ---------------- garten-richtig (V20w): what the draft changed of a building or small thing, taken over as today ----------------
  const r2 = v => Math.round(v * 100) / 100;
  // the plan of the site changed and kept as one step of „Rückgängig“; dazu: what else belongs to the step (changes of the draft)
  function planSchritt(name, neu, dazu) {
    const alt = SITEPLAN.siteState(),
      tu = () => {
        SITEPLAN.applySite(neu);
        if (dazu) dazu();
        // (v25-werkstatt: noted last, so taken back first – a size in the draft counts against the one of today)
        GGr.verlauf.schritt({ name, zurueck: () => SITEPLAN.applySite(alt), vor: () => SITEPLAN.applySite(neu) });
      };
    if (!GGr || !GGr.verlauf || JSON.stringify(alt) === JSON.stringify(neu)) return false;
    GGr.verlauf.gruppe(name, tu);
    S.n++;
    GGr.neu();
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    return true;
  }
  // the plan of the site with c = { dx, dy, da } more on a building's or small thing's place of today
  function grundMit(k, c) {
    const neu = SITEPLAN.siteState(),
      g = GBBEST.basis(k),
      // (lage: a building's offsets count from where it stands today – its module may have put it there turned)
      h = !istDing(k) && SITEPLAN.heim ? SITEPLAN.heim(k) : { dx: 0, dy: 0, da: 0 },
      rV = GBLAGE.an ? v => Math.round(v * 1e6) / 1e6 : r2,
      ziel = { dx: rV(g.dx - h.dx + c.dx), dy: rV(g.dy - h.dy + c.dy), da: r2(g.da - h.da + c.da) };
    if (g.o || c.o) ziel.o = Object.assign({}, g.o, c.o); // v25-werkstatt: its real size
    if (istDing(k)) {
      neu.heute = Object.assign({}, neu.heute);
      neu.heute.ding = Object.assign({}, neu.heute.ding, {
        [k.slice(2)]: Object.assign({}, (neu.heute.ding || {})[k.slice(2)], ziel),
      });
    } else neu.bld = Object.assign({}, neu.bld, { [k]: ziel });
    return neu;
  }
  function uebernehme(k) {
    const c = GBBEST.aend(k);
    if (!c || c.weg || !(c.dx || c.dy || c.da || c.o) || istBaum(k) || !gibt(k) || GBBEST.fest(k) || heuteGarage(k))
      return false;
    return planSchritt(GBBEST.name(k) + ' als Heute übernommen', grundMit(k, c), () => GBAU.bestand(k, null));
  }
  // luftbild (22.12.2026): while the aerial photo lies over the plan (gg/gg_luftbild.js), a move or a turn says where the thing really
  // stands – straight into the garden of today; what the draft changed of it stays on top. Pushes that follow at once are one step.
  const foto = () => !!(window.GGLUFT && window.GGLUFT.richtig);
  const FOTO_SATZ =
    'Verschieben und Drehen sagt jetzt, wie es wirklich steht. Das gilt überall: in jedem Entwurf und beim Herumgehen.';
  let letzterG = null;
  function richtigOrt(k, c, c0) {
    const d = { dx: c.dx - c0.dx, dy: c.dy - c0.dy, da: c.da - c0.da };
    if (!gibt(k) || GBBEST.fest(k) || !(d.dx || d.dy || d.da)) return false;
    const war = JSON.stringify(SITEPLAN.siteState()),
      neu = grundMit(k, d),
      t = performance.now();
    if (letzterG && letzterG.k === k && t - letzterG.t < 1500 && letzterG.war === war && oben(letzterG.s))
      letzterG.s.nach = neu;
    else {
      const s = {
        name: GBBEST.name(k) + ' richtiggestellt',
        vor0: JSON.parse(war),
        nach: neu,
        zurueck() {
          SITEPLAN.applySite(this.vor0);
        },
        vor() {
          SITEPLAN.applySite(this.nach);
        },
      };
      if (GGr && GGr.verlauf) GGr.verlauf.schritt(s);
      letzterG = { k, s };
    }
    SITEPLAN.applySite(neu);
    letzterG.t = t;
    letzterG.war = JSON.stringify(SITEPLAN.siteState());
    S.n++;
    if (GGr) GGr.neu();
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    return true;
  }
  // a place or a turn worked out against the draft: the draft's change – or, with the photo, how it really is
  const ort = (k, c, c0 = aendOf(k)) => ((foto() || nachbar(k)) && !istBaum(k) ? richtigOrt(k, c, c0) : setze(k, c)); // v27-nachbarn
  // a small thing of today back where the site has it (a building's base is moved in the Draufsicht or here by „Als Heute übernehmen“)
  // (garten-bestand2: a tree – its place and its size; a building – where the model has it)
  function grundZurueck(k) {
    if (istBaum(k)) return baumZurueck(+k.slice(2));
    if (!gibt(k)) return false;
    const neu = SITEPLAN.siteState();
    if (istDing(k)) {
      if (!neu.heute || !neu.heute.ding || !neu.heute.ding[k.slice(2)]) return false;
      neu.heute = Object.assign({}, neu.heute, { ding: Object.assign({}, neu.heute.ding) });
      delete neu.heute.ding[k.slice(2)];
    } else {
      if (!neu.bld || !neu.bld[k]) return false;
      neu.bld = Object.assign({}, neu.bld);
      delete neu.bld[k];
    }
    return planSchritt(GBBEST.name(k) + ' zurück zum Grundstand', neu);
  }
  // ---------------- garten-bestand2: „Steht nicht (mehr)“ – out of the garden of today, everywhere; „Steht doch“ brings it back ----------------
  function stehtNicht(k, on = true) {
    if (!gibt(k) || !!GBBEST.fehlt(k) === !!on || (on && !GBBEST.fehltOk(k))) return false;
    const name = GBBEST.name(k) + (on ? ' steht nicht (mehr)' : ' steht doch');
    if (istBaum(k)) return baumSchritt(+k.slice(2), name, () => GBBEST.baumFehlt(+k.slice(2), on));
    // a small thing, a building: in the plan of the site (site.heute.ding); where it was put right is kept for „Steht doch“
    const neu = SITEPLAN.siteState(),
      key = istDing(k) ? k.slice(2) : 'bau:' + k;
    neu.heute = Object.assign({}, neu.heute);
    const D = (neu.heute.ding = Object.assign({}, neu.heute.ding)),
      alt = D[key] || null;
    if (on) D[key] = Object.assign({ dx: 0, dy: 0, da: 0 }, alt, { weg: true });
    else if (alt && (alt.dx || alt.dy || alt.da)) D[key] = { dx: alt.dx, dy: alt.dy, da: alt.da };
    else delete D[key];
    return planSchritt(name, neu);
  }
  // what is chosen follows what was put right: something that does not stand any more is chosen as 'fehlt' (its properties bring
  // it back), something that stands again as itself, a tree that is gone lets go
  function wahlPruefen() {
    const s = GGr && GGr.on && GGr.sel;
    if (!s) return;
    if (s.art === 'fehlt') {
      const k = s.id;
      if (GBBEST.fehlt(k)) return;
      if (!gibt(k)) return void GGr.waehle(null);
      return void GGr.waehle(
        istBaum(k) ? 'baum' : istDing(k) ? 'heute' : 'bestand',
        istBaum(k) ? +k.slice(2) : istDing(k) ? k.slice(2) : k
      );
    }
    const k = keyVon(s);
    if (!k) return;
    if (GBBEST.fehlt(k)) GGr.waehle('fehlt', k);
    else if (istBaum(k) && !gibt(k)) GGr.waehle(null);
  }
  function setze(k, c) {
    if (istBaum(k)) return richte(+k.slice(2), c);
    // heute: a garage put back exactly on its slab is today's garage again
    const p0 = heuteGarage(k) && c ? GBBEST.aufPlatte(true) : null;
    if (p0 && Math.hypot(c.dx - p0.dx, c.dy - p0.dy) < 0.04 && Math.abs(((c.da - p0.da + 540) % 360) - 180) < 0.5)
      c = c.weg ? { weg: true } : null;
    const ok = GBAU.bestand(k, c);
    if (ok) S.n++;
    if (GGr) GGr.neu();
    return ok;
  }
  function drehe(k, grad) {
    if (!gibt(k) || GBBEST.fest(k) || istBaum(k)) return false;
    const c = aendOf(k);
    c.da += (foto() || nachbar(k)) && Math.abs(grad) === 15 ? grad / 15 : grad; // (against the photo a degree at a time, with Umschalt five – v27-nachbarn too)
    return ort(k, c);
  }
  // v25-werkstatt: a way on the ground as the draft keeps it – a machine goes along with the building it stands in (werk/platz_stueck.js)
  const zug = (k, dx, dy) => {
    const H = istDing(k) && window.HEUTE && window.HEUTE.get(k.slice(2));
    return H && H.zug ? H.zug(dx, dy) : [dx, dy];
  };
  // garten-tempo (V20u): pushed by d = [dx, dy] metres (the arrow keys of the frame); s: the frame's choice
  function schiebe(s, d) {
    const k = keyVon(s);
    if (!k || !gibt(k) || GBBEST.weg(k) || GBBEST.fest(k) || GBBEST.fehlt(k)) return false;
    const c = aendOf(k),
      z = zug(k, d[0], d[1]);
    [c.dx, c.dy] = GBLAGE.schub(c.dx + z[0], c.dy + z[1], v => Math.round(v * 20) / 20);
    return ort(k, c);
  }
  function abreissen(k, aus = true) {
    if (!gibt(k) || (aus && !GBBEST.wegOk(k))) return false;
    const c = aendOf(k);
    c.weg = aus;
    return setze(k, c);
  }
  function zurueck(k) {
    const c = aendOf(k);
    // (v25-werkstatt: its place only – the size chosen for a machine stays)
    return setze(k, c.weg || c.o ? Object.assign({ weg: c.weg }, c.o && { o: c.o }) : null);
  }
  // the types that can stand in its place: buildings, open buildings and a few areas (v25-werkstatt: a workshop first in the workshop's)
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
    // the long side of the new thing along the long side of the old one (a square – today's garage: its front where the door is)
    const lang = U.w >= U.d - 0.01,
      o = GBKAT.opts(typ, { w: lang ? U.w : U.d, d: lang ? U.d : U.w }),
      az = GBLAGE.an
        ? GBLAGE.azRund(lang ? U.az : U.az + 90)
        : (((Math.round(lang ? U.az : U.az + 90) % 360) + 360) % 360) | 0;
    let id = 0;
    const tu = () => {
      abreissen(k, true);
      id = GBAU.add(typ, Math.round(U.x * 10) / 10, Math.round(U.y * 10) / 10, {
        az,
        o: { w: o.w, d: o.d },
        stufe: true,
      });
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
              ? P.mode === 'walk' // v27-ferne
                ? ': E nimmt ihn mit, ein Klick setzt ihn ab · gilt überall, nicht nur im Entwurf'
                : ': ziehen stellt ihn richtig · Pfeiltasten 10 cm · gilt überall, nicht nur im Entwurf'
              : foto() || nachbar(k)
                ? ': an den echten Platz ziehen · Pfeiltasten 10 cm · R dreht um 1° · gilt überall, nicht nur im Entwurf'
                : ': ziehen verschiebt (Plan und Vogelblick) · Pfeiltasten 10 cm · R dreht um 15° · Entf ' +
                  (istWerk(k) ? 'stellt weg' : istDing(k) ? 'entfernt' : 'reißt ab') +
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
  function start(k, gp, e, hoch) {
    S.zieht = {
      key: k,
      hoch, // v27-ferne: a tree in the Vogelblick – the height it was taken at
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
  // (v27-ferne: a tree the model has is put right by 80 m at most – there it stays on the way)
  function weitGenug(k, c) {
    const w = Math.hypot(c.dx, c.dy);
    if (w <= 79.9 || !istBaum(k) || (GBBEST.baum(+k.slice(2)) || { neu: true }).neu) return c;
    c.dx = r2((c.dx * 79.9) / w);
    c.dy = r2((c.dy * 79.9) / w);
    return c;
  }
  function lauf(gp) {
    const Z = S.zieht;
    if (!Z || !gp) return;
    const z = zug(Z.key, gp[0] - Z.x0, gp[1] - Z.y0),
      s5 = GBLAGE.schub(Z.c0.dx + z[0], Z.c0.dy + z[1], v => Math.round(v * 20) / 20),
      c = Object.assign({}, Z.c0, { dx: s5[0], dy: s5[1] });
    weitGenug(Z.key, c);
    if (Z.c && Z.c.dx === c.dx && Z.c.dy === c.dy) return;
    Z.c = c;
    // garten-tempo (V20u): the shadow map (as costly as a frame of everything) follows four times a second, and when it is let go
    const t = performance.now(),
      sch = t - Z.sch > 250;
    if (sch) Z.sch = t;
    if (istBaum(Z.key)) {
      // garten-richtig (V20v): the tree on its way – shown only, kept when it is let go
      GBBEST.baumProbe(+Z.key.slice(2), [c.dx, c.dy], { schatten: sch });
    } else GBBEST.probe(Z.key, c, { leicht: true, schatten: sch });
    if (GGr) GGr.hinweis(GBBEST.name(Z.key) + ': ' + de(Math.hypot(c.dx - Z.c0.dx, c.dy - Z.c0.dy)) + ' m verschoben');
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    markDirty(sch);
  }
  function ende(abbruch) {
    const Z = S.zieht;
    S.zieht = null;
    delete document.body.dataset.ggBestZieht;
    if (!Z) return;
    if (!abbruch && Z.c) ort(Z.key, Z.c, Z.c0); // (the drag shows the draft's change on its way – counted from where it began)
    // nothing kept from the drag that the draft does not have (a cancel, or no change)
    GBBEST.setze(GBAU.state.best);
    if (istBaum(Z.key)) GBBEST.grund(GBBEST.grundState());
    zeigeHinweis();
  }
  // v25-werkstatt: with the workshop (or something in it) chosen a press on a machine means the machine: it is chosen and follows the pointer at once
  function werkGriff(gp, e, id) {
    const s = GGr && GGr.on && GGr.sel;
    if (!id || !gp || !s || S.zieht || !frei(gp)) return false;
    if (!((s.art === 'bestand' && s.id === 'werkstatt') || (s.art === 'heute' && /^ws-/.test(s.id) && s.id !== id)))
      return false;
    GGr.waehle('heute', id);
    if (!S.an) return false;
    start('h:' + id, gp, e);
    return true;
  }
  // the plan view: first of the plan's hooks while „Verschieben“ is on (world/siteplan.js)
  const HAKEN = {
    down(e, gp) {
      // garten-bestand2: a tree of today is being set – nothing is taken, the tap sets it
      if (armB()) return 'keep';
      if (e.button <= 0 && werkGriff(gp, e, werkBei(gp[0], gp[1]))) return 'take';
      if (!S.an || !GGr || !GGr.on || e.button > 0 || !trifft(S.an, gp) || !frei(gp)) return false;
      start(S.an, gp);
      return 'take';
    },
    tap(e, gp) {
      if (armB()) return (setzeBaum(gp), true);
      // what does not stand lets go with a tap beside it (the frame then chooses what the tap is on)
      if (GGr && GGr.on && GGr.sel && GGr.sel.art === 'fehlt') GGr.waehle(null);
      return false;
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
      // (v61: its name where there is room for it. A ready-made garden takes a dozen things away, and from afar their names lay over one another and over the plan)
      const D = GBBEST.dinge({ werk: true }).filter(d => d.weg),
        platz = [],
        frei = (x, y, w) => platz.every(p => Math.abs(p[0] - x) > (p[2] + w) / 2 + 6 || Math.abs(p[1] - y) > 13);
      for (const d of D) {
        const pts = rectCorners(d.r).map(p => pr(p[0], p[1], 0.05)),
          q = pr(d.r.c[0], d.r.c[1], 0.1),
          was = `${d.name} – ${d.werk ? 'weggestellt' : 'entfernt'}`,
          w = was.length * 5.6,
          breit = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0]));
        h += `<polygon class="gg-best-weg" points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`;
        if ((D.length > 3 && breit < 0.45 * w) || !frei(q[0], q[1], w)) continue;
        platz.push([q[0], q[1], w]);
        h += `<text class="gg-best-weg-t klein" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${esc(was)}</text>`;
      }
      // garten-richtig (V20v): a tree put right – a thin line from where the site has it; the chosen tree – the ring that takes it
      // (garten-bestand2: the list has more than places – only the trees that were moved and stand get a line)
      for (const q of GBBEST.grundState()) {
        if (!Number.isFinite(q[0]) || !(q[2] || q[3]) || q[6] === 1) continue;
        const a = pr(q[0], q[1], 0.05),
          c = pr(q[0] + q[2], q[1] + q[3], 0.05);
        h += `<line class="gg-best-von" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}"/><circle class="gg-best-von" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3"/>`;
      }
      // v27-ferne: a tree or shrub outside the garden's list the same way – and the crown of the one chosen (its card is not drawn in the plan)
      for (const q of GBFERN.korrekturen()) {
        const b = q.lage && !q.fehlt ? GBBEST.baum(q.idx) : null;
        if (!b) continue;
        const a = pr(b.xs, b.ys, 0.05),
          c = pr(b.x, b.y, 0.05);
        h += `<line class="gg-best-von" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}"/><circle class="gg-best-von" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3"/>`;
      }
      if (S.an && istBaum(S.an) && GBFERN.art(+S.an.slice(2))) {
        const b = GBBEST.baum(+S.an.slice(2)),
          c = pr(b.x, b.y, 0.05),
          e = pr(b.x + b.r, b.y, 0.05);
        h += `<circle class="gg-best-von" style="fill:none" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.hypot(e[0] - c[0], e[1] - c[1]).toFixed(1)}"/>`;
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
      // garten-bestand2: what does not stand in reality has no place in the plan – only the one chosen shows where the model had it
      const f = GGr.sel && GGr.sel.art === 'fehlt' && GBBEST.fehlt(GGr.sel.id) ? GGr.sel.id : null;
      if (f) {
        const R = istBaum(f) ? [] : rechte(f),
          b = istBaum(f) ? GBBEST.baum(+f.slice(2)) : null;
        let m = null;
        for (const r of R) {
          const pts = rectCorners(r).map(p => pr(p[0], p[1], 0.05));
          h += `<polygon class="gg-best-weg fehlt" points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>`;
          m = m || pr(r.c[0], r.c[1], 0.1);
        }
        if (b) {
          const c = pr(b.x, b.y, 0.05),
            e = pr(b.x + b.r, b.y, 0.05);
          h += `<circle class="gg-best-weg fehlt" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.max(4, Math.hypot(e[0] - c[0], e[1] - c[1])).toFixed(1)}"/>`;
          m = [c[0], c[1] + 4];
        }
        if (m)
          h += `<text class="gg-best-weg-t${istDing(f) ? ' klein' : ''}" x="${m[0].toFixed(1)}" y="${m[1].toFixed(1)}">${esc(GBBEST.name(f))} – steht nicht (mehr)</text>`;
      }
      return h;
    },
  };
  SITEPLAN.hooks.unshift(HAKEN);
  // a click in the Vogelblick on a building of today chooses it, when the handle of the workplace (gg/gg_griff.js) chose nothing there
  const RC = new THREE.Raycaster(),
    NDC = new THREE.Vector2();
  // v27-ferne: the pointer's ray; on foot with the mouse caught it is what the middle of the picture shows
  // (the garden's own picture only: a window may hold a canvas too, and a click into that one is no click on the garden behind it)
  function strahl(e, ueberall) {
    const el =
      e.target && e.target.closest && !ueberall
        ? e.target.closest('#stage canvas')
        : document.querySelector('#stage canvas');
    if (!el) return false;
    const r = el.getBoundingClientRect(),
      mitte = P.mode === 'walk' && !!document.pointerLockElement;
    if (mitte) NDC.set(0, 0);
    else NDC.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
    cam.updateMatrixWorld();
    RC.setFromCamera(NDC, cam);
    return true;
  }
  // (in the site's axes: x east, y north, z up)
  const ortS = v => [v.x, -v.z, v.y];
  // the point of the level plane z metres up that is under the pointer, or null
  function aufHoehe(e, z) {
    SITEPLAN.ground(e); // (applies the camera)
    if (!strahl(e, true)) return null;
    const o = ortS(RC.ray.origin),
      d = ortS(RC.ray.direction),
      t = Math.abs(d[2]) < 0.01 ? -1 : (z - o[2]) / d[2];
    return t > 0 && t < 1500 ? [o[0] + d[0] * t, o[1] + d[1] * t] : null;
  }
  // (a crown about as high as the eye: a small turn of the hand would be a long way there – then the ground it stands on)
  const hoeheGut = (z, fuss) => (Math.abs(cam.position.y - z) > 4 ? z : fuss);
  // v27-ferne: the nearest tree of today the ray meets → { idx, t } | null: crown and trunk as simple bodies (gbau/gb_fernbaum_rein.js) – no net of leaves is
  // searched; the garden's own, then all others within 300 m, none behind a rise of the ground
  function baumImStrahl() {
    const o = ortS(RC.ray.origin),
      d = ortS(RC.ray.direction);
    let best = GBFERN.treffer(o, d, 300);
    for (const [idx, R] of window.BAUMREG || []) {
      // (a tree of today that went with a construction phase: its group is hidden)
      const m = R.inst.length ? R.inst[0][0] : null;
      if (!m || (m.parent && !m.parent.visible) || GBBEST.baumWeg(idx)) continue;
      const b = GBBEST.baum(idx),
        A = (b && b.art && GBBESTREIN.ARTEN[b.art]) || {}, // (v27-arten: an added one knows what it is)
        t = b
          ? GBFERNREIN.strahl(o, d, {
              x: b.x,
              y: b.y,
              z: b.z || 0,
              h: b.h,
              r: b.r,
              con: A.gruppe === 'nadel',
              strauch: A.gruppe === 'strauch',
            })
          : -1;
      if (t >= 0 && (!best || t < best.t)) best = { idx, t };
    }
    if (best && best.t > 60 && KERN.ground)
      for (let t = 30; t < best.t - 6; t += Math.max(4, t * 0.05))
        if (KERN.ground(o[0] + d[0] * t, o[1] + d[1] * t) > o[2] + d[2] * t + 0.4) return null;
    return best;
  }
  // what of today is under the pointer, the nearest first – in the Vogelblick and on foot: { art, id } (v27-ferne: and p, the point it was met at, for a
  // tree or a house of the neighbours')
  function getroffen(e) {
    if (!strahl(e)) return null;
    const roots = GBBEST.KEYS.filter(k => BUILD[k] && !BUILD[k].weg && BUILD[k].root.visible).map(k => BUILD[k].root),
      baum = baumImStrahl();
    // garten-bestand (V20t): the small things of today
    // (v25-werkstatt: the machines of the workshop stand in its group)
    for (const H of (window.HEUTE && window.HEUTE.values()) || []) if (!H.werk && H.root.visible) roots.push(H.root);
    // heute: the old garage on the slab
    const alt = window.GARAGE && window.GARAGE.alt;
    if (alt && alt.visible && heuteGarage('garage')) roots.push(alt);
    // (nothing beyond the tree counts: what the ray meets before it wins)
    let weit = baum ? baum.t : Infinity,
      aus = baum
        ? {
            art: 'baum',
            id: baum.idx,
            p: ortS(RC.ray.at(baum.t, new THREE.Vector3())),
          }
        : null;
    // v27-nachbarn: a house round the garden (gbau/gb_fernhaus.js)
    const haus = window.GBHAUS && window.GBHAUS.treffer ? window.GBHAUS.treffer(RC) : null;
    if (haus && haus.distance < weit) {
      weit = haus.distance;
      aus = { art: 'heute', id: haus.id, p: ortS(RC.ray.at(weit, new THREE.Vector3())) };
    }
    RC.far = weit;
    const hits = RC.intersectObjects(roots, true).filter(h => h.object.visible);
    RC.far = Infinity;
    for (const hit of hits)
      for (let o = hit.object; o; o = o.parent) {
        // v25-werkstatt: a bench is part of the building's nets until it is moved for the first time – what stands where the ray met them
        if (o.userData && o.userData.bldRoot === 'werkstatt' && hit.point.y < 1.75) {
          const w = werkBei(hit.point.x, -hit.point.z);
          if (w) return { art: 'heute', id: w };
        }
        if (o.userData && o.userData.bldRoot) return { art: 'bestand', id: o.userData.bldRoot };
        if (o === alt) return { art: 'bestand', id: 'garage' };
        if (o.userData && o.userData.heute) return { art: 'heute', id: o.userData.heute };
      }
    return aus;
  }
  let tipp = null,
    setzt = false; // garten-bestand2: the press that sets a tree of today is held
  function waehleBeimKlick(e) {
    const t = tipp;
    tipp = null;
    if (
      !t ||
      !GGr ||
      !GGr.on ||
      sicht() !== 'vogel' ||
      GGr.armiert ||
      S.zieht ||
      (window.GGFINGER && window.GGFINGER.mehr)
    )
      return;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 5 || e.timeStamp - t.t > 600) return;
    const g = getroffen(e);
    if (!g) return;
    setTimeout(() => {
      if (
        !GGr.on ||
        (GGr.sel &&
          GGr.sel.art !== 'bestand' &&
          GGr.sel.art !== 'baum' &&
          GGr.sel.art !== 'heute' &&
          GGr.sel.art !== 'fehlt')
      )
        return;
      if (!GGr.sel || GGr.sel.art !== g.art || GGr.sel.id !== g.id) GGr.waehle(g.art, g.id);
    }, 0);
  }
  // the Vogelblick: before the handle of the workplace (gg/gg_griff.js listens from the start of the mode, this from the page's start)
  function vDown(e) {
    if (GBAU.geprobt) return; // v43-vor: a proposal is only looked at
    if (e.button === 0 && GGr && GGr.on && sicht() === 'vogel') tipp = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    // garten-bestand2: a tree of today is being set – the press is this module's (nothing else takes it), the release sets the tree
    if (
      e.button === 0 &&
      armB() &&
      sicht() === 'vogel' &&
      e.target &&
      e.target.closest &&
      e.target.closest('#stage canvas')
    ) {
      setzt = true;
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    if (!S.an || !GGr || !GGr.on || sicht() !== 'vogel' || e.button !== 0) return;
    const gp = SITEPLAN.ground(e);
    if (S.an === 'werkstatt' || istWerk(S.an)) {
      const g = getroffen(e);
      if (g && g.art === 'heute' && gp && werkGriff(gp, e, g.id)) {
        tipp = null;
        e.stopImmediatePropagation();
        e.preventDefault();
        return;
      }
    }
    // garten-richtig (V20v): a tree is taken at its trunk or crown too (the ground under the pointer lies far behind it there)
    let da = trifft(S.an, gp) && frei(gp);
    if (istBaum(S.an)) {
      const g = getroffen(e),
        b = GBBEST.baum(+S.an.slice(2)),
        am = !!g && g.art === 'baum' && 'b:' + g.id === S.an,
        z = am ? hoeheGut(g.p[2], b.z || 0) : b.z || 0,
        q = aufHoehe(e, z);
      // (v27-ferne: at the crown it follows the hand at that height, at its foot on the ground it stands on)
      if (!q || !(am || (trifft(S.an, q) && frei(q)))) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      return void start(S.an, q, e, z);
    }
    // (v25-werkstatt: a machine too – one takes it at its top, the ground under the pointer lies behind it)
    if (!da && gp && (istWerk(S.an) || nachbar(S.an))) {
      // (v27-nachbarn: a building is taken at its roof or wall)
      const g = getroffen(e);
      da = !!g && g.art === 'heute' && 'h:' + g.id === S.an;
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
    lauf(Z.hoch != null ? aufHoehe(e, Z.hoch) : SITEPLAN.ground(e));
  }
  function vUp(e) {
    if (!S.zieht) {
      // garten-bestand2: a tree of today is being set – a click (not a drag) sets it where the pointer is on the ground
      if (setzt) {
        const t = tipp;
        setzt = false;
        tipp = null;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (e.type !== 'pointerup' || !t || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 5) return;
        if (e.timeStamp - t.t < 900) setzeBaum(setzOrt(e)); // v27-arten: over the hills too
        return;
      }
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
  // ---------------- v27-ferne: on foot – a click on a tree of today chooses it, „Umsetzen“ (or E) takes it along ----------------
  // The game's click asks here last (game/input.js, game/hud.js): a door, a seat, a person under the pointer goes first. A tree that is carried stands where one
  // looks on the ground; a click sets it down, Esc or Q leaves it where it was – as with a thing being set (gg/gg_griff.js).
  const zuFuss = () => P.mode === 'walk' && !!GGr && GGr.on;
  const maus = { x: 0, y: 0 }; // where the pointer was last
  function klickFuss(e) {
    if (!zuFuss() || GGr.armiert || S.traegt) return false;
    const g = getroffen(e);
    if (!g || g.art !== 'baum') return false;
    if (!GGr.sel || GGr.sel.art !== 'baum' || GGr.sel.id !== g.id) GGr.waehle('baum', g.id);
    return true;
  }
  function nimmMit(idx) {
    const b = GBBEST.baum(idx);
    if (!b || b.fehlt || b.weg || !zuFuss() || S.traegt || GBBEST.fest('b:' + idx)) return false;
    const c0 = aendOf('b:' + idx);
    S.traegt = { idx, c0, x0: b.x - c0.dx, y0: b.y - c0.dy, c: null, sch: 0, name: b.name };
    GGr.hinweis(`${b.name}: steht, wohin du schaust · Klick setzt ihn ab · Q lässt ihn, wo er war`);
    GGr.neu();
    return true;
  }
  // where the walker looks on the ground: under the pointer, with the mouse caught in the middle of the picture (at most 60 m away)
  function wohin() {
    if (!strahl({ clientX: maus.x, clientY: maus.y }, true)) return null;
    const RN = window.GGGRIFFREIN;
    return RN ? RN.bodenpunkt(ortS(RC.ray.origin), ortS(RC.ray.direction), KERN.ground, { max: 60 }) : null;
  }
  function trage() {
    const T = S.traegt;
    if (!T) return;
    if (!zuFuss() || HUD.open || !gibt('b:' + T.idx)) return void lassen();
    const q = wohin();
    if (!q || Math.hypot(q[0] - P.x, q[1] - P.y) < 0.8) return;
    const [x, y] = GBLAGE.rund(q[0], q[1], v => Math.round(v * 20) / 20),
      c = weitGenug('b:' + T.idx, Object.assign({}, T.c0, { dx: r2(x - T.x0), dy: r2(y - T.y0) }));
    if (T.c && T.c.dx === c.dx && T.c.dy === c.dy) return;
    T.c = c;
    const t = performance.now(),
      sch = t - T.sch > 250;
    if (sch) T.sch = t;
    GBBEST.baumProbe(T.idx, [c.dx, c.dy], { schatten: sch });
  }
  // shown again where it is kept, nothing carried any more
  function abgelegt(T) {
    S.traegt = null;
    GBBEST.baumProbe(T.idx, T.c0.dx || T.c0.dy ? [T.c0.dx, T.c0.dy] : null);
  }
  function lassen() {
    const T = S.traegt;
    if (!T) return false;
    abgelegt(T);
    if (GGr) {
      GGr.hinweis(null);
      GGr.neu();
    }
    return true;
  }
  function setzeAb() {
    const T = S.traegt;
    if (!T) return false;
    trage();
    if (!S.traegt) return false;
    abgelegt(T);
    const ok = !!T.c && richte(T.idx, T.c);
    if (GGr) {
      GGr.hinweis(null);
      GGr.neu();
    }
    if (ok) toast(T.name + ' steht jetzt hier – das gilt überall. „Rückgängig“ stellt ihn zurück.', 2600);
    return true;
  }
  KERN.tick(() => S.traegt && trage(), 'gg/gg_bestand');
  // the action button (E, a tap on it): the chosen tree ahead is taken along, the one carried set down
  KERN.act({
    id: 'gg:baum',
    r: 80,
    get prio() {
      return S.traegt ? 60 : 3;
    },
    label() {
      if (!zuFuss()) return null;
      if (S.traegt) return S.traegt.name + ' hier absetzen';
      // (V65: with the mouse caught a click takes the tree close by, gg/gg_zufuss.js. This is the way for the chosen one: with the free mouse a click only chooses it, and the
      // line above says „E nimmt ihn mit“ – wherever the pointer rests)
      if (window.GGZUFUSS && window.GGZUFUSS.traegt) return null;
      const s = GGr.sel,
        b = s && s.art === 'baum' && !GGr.armiert ? GBBEST.baum(s.id) : null;
      return b && !b.weg && !b.fehlt && !GBBEST.fest('b:' + s.id) ? b.name + ' umsetzen' : null;
    },
    pos() {
      const s = GGr && GGr.sel,
        b = S.traegt ? GBBEST.baum(S.traegt.idx) : s && s.art === 'baum' ? GBBEST.baum(s.id) : null;
      return b ? [b.x, b.y, P.feet + 0.4] : null;
    },
    run: () => void (S.traegt ? setzeAb() : nimmMit(GGr.sel.id)),
  });
  // the pointer while one carries a tree: a click sets it down (with the mouse caught at once; free, a drag still turns the view, and the click that catches the
  // mouse only does that)
  let absetz = null;
  function fDown(e) {
    absetz = null;
    if (!S.traegt || !zuFuss() || !e.target || !e.target.closest || !e.target.closest('#stage canvas')) return;
    if (document.pointerLockElement) {
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.button === 0) setzeAb();
      else if (e.button === 2) lassen();
    } else if (e.button === 0 && !(window.GGGRIFF && window.GGGRIFF.wirdFangen && window.GGGRIFF.wirdFangen()))
      absetz = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  }
  function fUp(e) {
    const a = absetz;
    absetz = null;
    if (!a || !S.traegt || e.type !== 'pointerup') return;
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 6 || e.timeStamp - a.t > 700) return;
    // (the game's own click does not act on what is there)
    e.stopImmediatePropagation();
    try {
      e.target.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));
    } catch (er) {}
    setzeAb();
  }
  window.addEventListener('pointerdown', fDown, { capture: true });
  window.addEventListener('pointerup', fUp, { capture: true });
  window.addEventListener('pointermove', e => ((maus.x = e.clientX), (maus.y = e.clientY)), {
    capture: true,
    passive: true,
  });
  // ---------------- the section of the properties ----------------
  function html(s) {
    const k = s.id,
      B = BUILD[k];
    if (!B || !GGr || GBBEST.fehlt(k)) return '';
    if (heuteGarage(k) && foto()) return '';
    const { ic } = GGr,
      // (heute: how far the garage was moved counts from its slab)
      c = ((e, p0) => {
        if (!e || !p0 || !(e.dx || e.dy || e.da)) return e;
        const q = v => (Math.abs(v) < 0.005 ? 0 : v);
        return Object.assign({}, e, {
          dx: q(e.dx - p0.dx),
          dy: q(e.dy - p0.dy),
          da: r2(((e.da - p0.da + 900) % 360) - 180),
        });
      })(GBBEST.aend(k), heuteGarage(k) ? GBBEST.aufPlatte(true) : null),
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
    if (heuteGarage(k) && (weg || (c && (c.dx || c.dy)))) st += ' Die Betonplatte bleibt liegen.'; // natur-haus2 (Falko, 20.12.2026)
    let h = `<h4>${foto() ? 'Nach dem Luftbild richtigstellen' : 'Im Entwurf verändern'}</h4><p class="gg-note">${ic('haus', 14)}<span>${esc(foto() ? FOTO_SATZ : st + ' Gilt nur für diesen Entwurf – der Garten von heute bleibt die Ausgangslage.')}</span></p><div class="gg-akt">`;
    if (weg) h += kn('data-gbest="auf"', 'haus', 'Wieder aufbauen', 'Steht wieder (an seinem Platz in diesem Entwurf)');
    else {
      h += kn(
        'data-gbest="zieh"',
        'zoom',
        'Verschieben',
        'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm, R dreht. Aus: ein Zug darauf dreht die Ansicht',
        S.an === k
      );
      h += kn('data-gbest="l"', 'rotl', '', `Um ${foto() ? 1 : 15}° nach links drehen`);
      h += kn('data-gbest="r"', 'rotr', '', `Um ${foto() ? 1 : 15}° nach rechts drehen`);
      if (GBBEST.wegOk(k) && !foto()) {
        h += kn('data-gbest="weg"', 'trash', 'Abreißen', 'In diesem Entwurf abreißen');
        h += kn('data-gbest="ers"', 'copy', 'Ersetzen …', 'Ein neues Gebäude an seine Stelle', S.ersetzen === k);
      }
    }
    if (c && (c.dx || c.dy || c.da)) h += kn('data-gbest="zur"', 'undo', 'Zurück', 'An seinen Platz von heute');
    h += '</div>';
    if (S.ersetzen === k && !weg) {
      const U = umriss(k);
      h += `<div class="gg-best-ers"><p class="gg-note"><span>Statt ${esc(GBBEST.name(k))} (${U ? de(U.w) + ' × ' + de(U.d) + ' m' : ''}) – in seiner Größe, so weit der Typ es zulässt:</span></p><div class="gg-best-liste">`;
      for (const id of k === 'werkstatt' ? ['werkschuppen', ...ERSATZ] : ERSATZ) {
        const T = GBKAT.typ(id);
        if (!T) continue;
        const bild = window.GBBILD && GBBILD.url ? GBBILD.url('bau', id) : '';
        h += `<button type="button" class="gg-best-typ" data-gbest-typ="${esc(id)}" title="${esc(T.name)} an seine Stelle">${bild ? `<img src="${esc(bild)}" alt="" loading="lazy">` : ''}<span>${esc(T.name)}</span></button>`;
      }
      h += '</div></div>';
    }
    return h;
  }
  // garten-richtig (V20w): what the draft moved of a building or small thing can be taken over as today; a small thing put right
  // says so and can go back. garten-bestand2: a section of its own, „Richtigstellen“ (as a tree has it), under „Im Entwurf
  // verändern“ – with „Steht nicht (mehr)“ for what does not exist in reality. Nothing of it while the draft has taken the thing away.
  function heuteHtml(s) {
    const k = keyVon(s);
    if (!GGr || !k || !gibt(k) || GBBEST.fehlt(k) || GBBEST.weg(k) || heuteGarage(k) || nachbar(k)) return ''; // (v27-nachbarn: nachbarHtml has it)
    // (a building too says when the plan of the site has it elsewhere than the model – moved in the Draufsicht or taken over)
    const { ic } = GGr,
      c = GBBEST.aend(k),
      // (lage: at the real place a building's module has turned it already – put right is what goes beyond that)
      b = GBBEST.basis(k),
      h0 = !istDing(k) && SITEPLAN.heim ? SITEPLAN.heim(k) : { dx: 0, dy: 0, da: 0 },
      g = { dx: r2(b.dx - h0.dx), dy: r2(b.dy - h0.dy), da: r2(b.da - h0.da) },
      platz = !!(g.dx || g.dy || g.da),
      richtig = platz || !!b.o; // (v25-werkstatt: or in another size)
    let h = '';
    if (!GBBEST.fest(k)) {
      if (c && (c.dx || c.dy || c.da || c.o))
        h += `<p class="gg-fein">Steht ${istDing(k) ? 'es' : 'das Gebäude'} in echt schon so? <button type="button" class="gg-btn sm" data-gbest="heute" title="Gilt dann überall – in jedem Entwurf und beim Herumgehen – und bleibt auf diesem Gerät gespeichert">${ic('check', 13)}Als Heute übernehmen</button></p>`;
      if (richtig)
        h += `<p class="gg-fein">Richtiggestellt: ${[platz && de(Math.hypot(g.dx, g.dy)) + ' m', g.da && de(Math.abs(g.da), 0) + '° gedreht', b.o && 'andere Größe'].filter(Boolean).join(', ')} gegenüber dem Grundstand. <button type="button" class="gg-btn sm" data-gbest="grund0" title="An den Platz, den das Modell von sich aus hat">Zurück zum Grundstand</button></p>`;
    }
    // what does not exist in reality goes out of the garden of today – everywhere, not only in this draft
    if (GBBEST.fehltOk(k)) h += fehltFrage(istDing(k) ? 'das' : 'das Gebäude');
    return h ? '<h4>Richtigstellen</h4>' + h : '';
  }
  const fehltFrage = wort =>
    `<p class="gg-fein">Gibt es ${wort} in echt gar nicht (mehr)? <button type="button" class="gg-btn sm" data-gbest="fehlt" title="Nimmt es aus dem Garten von heute – in jedem Entwurf, bei „Vergleichen: Heute“ und beim Herumgehen. Rückgängig holt es zurück">Steht nicht (mehr)</button></p>`;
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
            ': als Heute übernommen – gilt jetzt in jedem Entwurf und beim Herumgehen. Für andere Geräte: Menü → Teilen.',
          4200
        )
      );
    if (a === 'grund0') return void grundZurueck(k);
    // garten-bestand2
    if (a === 'fehlt')
      return void (
        stehtNicht(k, true) &&
        toast(
          GBBEST.name(k) +
            ' steht nicht (mehr): aus dem Garten von heute genommen – in jedem Entwurf und beim Herumgehen. „Steht doch“ oder Rückgängig holt es zurück.',
          4600
        )
      );
    if (a === 'doch') return void stehtNicht(k, false);
    if (istBaum(k) && /^[hr][+-]$/.test(a)) return void groesse(+k.slice(2), a[0], a[1] === '+' ? 1 : -1);
    if (istBaum(k) && a === 'entf') return void entferneBaum(+k.slice(2));
    if (istBaum(k) && a === 'mit') return void (S.traegt ? lassen() : nimmMit(+k.slice(2))); // v27-ferne
    if (istBaum(k) && a === 'zur') return void grundZurueck(k);
    if (a === 'zieh') bewegen(S.an === k ? null : k);
    else if (a === 'l') drehe(k, 15);
    else if (a === 'r') drehe(k, -15);
    else if (a === 'weg')
      abreissen(k, true) &&
        toast(
          GBBEST.name(k) +
            ` ist in diesem Entwurf ${istWerk(k) ? 'weggestellt' : istDing(k) ? 'entfernt' : 'abgerissen'}.`,
          2200
        );
    else if (a === 'auf') abreissen(k, false);
    else if (a === 'alle') wieHeute();
    else if (a === 'zur') zurueck(k);
    else if (a === 'ers') {
      S.ersetzen = S.ersetzen === k ? null : k;
      if (GGr) GGr.neu();
    }
  }
  // v27-arten: the kinds as a list, in their groups
  const GRUPPEN = { laub: 'Laubbäume', nadel: 'Nadelbäume', obst: 'Obstbäume', strauch: 'Sträucher' };
  const artWahl = art0 =>
    Object.entries(GRUPPEN)
      .map(
        ([g, name]) =>
          `<optgroup label="${name}">${Object.entries(GBBESTREIN.ARTEN)
            .filter(([, A]) => A.gruppe === g)
            .sort((p, q) => p[1].name.localeCompare(q[1].name, 'de'))
            .map(([id, A]) => `<option value="${id}"${id === art0 ? ' selected' : ''}>${esc(A.name)}</option>`)
            .join('')}</optgroup>`
      )
      .join('');
  document.addEventListener('change', e => {
    const w = e.target;
    if (!w || !w.matches || !GGr || !GGr.on) return;
    if (w.matches('[data-gbest-artsel]') && w.value && GGr.sel && GGr.sel.art === 'baum')
      artWandeln(GGr.sel.id, w.value);
    else if (w.matches('[data-gbest-setz]')) GGr.arm(w.value ? 'heutebaum' : null, w.value || undefined);
  });
  // a tree of today: where it stands and how large it is can be put right (for good, everywhere), or that it does not stand at
  // all; felled or standing in this draft
  function baumHtml(s) {
    const b = GBBEST.baum(s.id);
    if (!b || !GGr) return '';
    const k = 'b:' + s.id,
      { ic } = GGr,
      kn = (attr, icon, text, title, an) =>
        `<button type="button" class="gg-btn sm${an ? ' on' : ''}" ${attr}${an != null ? ` aria-pressed="${an ? 'true' : 'false'}"` : ''} title="${esc(title)}">${icon ? ic(icon, 14) : ''}${esc(text)}</button>`,
      weit = Math.hypot(b.x - b.xs, b.y - b.ys),
      pub = SITEPLAN.S.published,
      draussen = JSON.stringify((pub && pub.site && pub.site.heute && pub.site.heute.baum) || []),
      B = GBBEST.baumBand(s.id),
      // garten-bestand2: − value + (the buttons stop where the size ends)
      zeile = (name, was, wert, lo, hi, tief, hoch) =>
        `<div class="gb-row gg-best-gr"><label>${name}</label><div class="gb-chips"><button type="button" data-gbest="${was}-" title="${esc(tief)}" aria-label="${esc(tief)}"${lo ? ' disabled' : ''}>−</button><span class="gb-az"><b data-gbest-wert="${was}">${wert}</b></span><button type="button" data-gbest="${was}+" title="${esc(hoch)}" aria-label="${esc(hoch)}"${hi ? ' disabled' : ''}>+</button></div></div>`,
      anders = b.gross
        ? ` ${b.t ? 'Im Modell' : 'Im Luftbild'}: ${de(b.h0, 0)} m hoch, Krone ${de(b.r0 * 2, 0)} m.`
        : '',
      // v27-ferne: whose it is, and whether a draft can say anything about it (one fells what is one's own)
      eigen = !b.t && b.wo === 'garten',
      steht =
        b.wo === 'nachbar'
          ? 'steht heute nebenan'
          : b.wo === 'umgebung'
            ? 'steht heute ringsum'
            : 'steht heute im Garten',
      fuss = P.mode === 'walk';
    const groesseHtml = () => {
      if (!B || b.weg) return '';
      let q = '';
      q += zeile('Höhe', 'h', de(b.h, b.h % 1 ? 1 : 0) + ' m', b.h <= B.h[0], b.h >= B.h[1], 'Niedriger', 'Höher');
      q += zeile(
        'Krone',
        'r',
        de(b.r * 2, 1).replace(/,0$/, '') + ' m',
        b.r <= B.r[0] + 0.005,
        b.r >= B.r[1] - 0.005,
        'Krone schmaler – so weit es zu dieser Höhe passt',
        'Krone breiter – so weit es zu dieser Höhe passt'
      );
      return q;
    };
    let h =
      `<header class="gg-eh"><div><b>${esc(b.name)}</b><small>${b.weg ? 'im Entwurf gefällt' : b.neu ? 'von dir ergänzt' : steht}</small></div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
      `<h4>Richtigstellen</h4>` +
      groesseHtml() +
      `<p class="gg-note">${ic('baum', 14)}<span>${
        b.neu
          ? window.GGFINGER && window.GGFINGER.an()
            ? 'Diesen Baum hast du ergänzt. Ziehen verschiebt ihn.'
            : 'Diesen Baum hast du ergänzt. Ziehen oder die Pfeiltasten verschieben ihn.'
          : (b.t && !b.gross ? b.woher + '. ' : '') +
            (b.richtig
              ? `Richtiggestellt: ${de(weit)} m neben dem Platz ${b.t ? 'im Modell' : 'aus dem Luftbild'}.`
              : GBBEST.fest(k)
                ? ''
                : window.GGFINGER && window.GGFINGER.an()
                  ? 'Steht er in echt woanders? „Verschieben“ antippen, dann ziehen.'
                  : 'Steht er in echt woanders? Ziehen oder die Pfeiltasten stellen ihn richtig.')
      }${anders} Das gilt überall – in jedem Entwurf und beim Herumgehen – und bleibt auf diesem Gerät gespeichert.</span></p><div class="gg-akt">`;
    if (!b.weg && !GBBEST.fest(k))
      h += fuss
        ? kn(
            'data-gbest="mit"',
            'zoom',
            'Umsetzen',
            'Nimmt ihn mit: Er steht, wohin du auf den Boden schaust. Klick setzt ihn ab, Esc lässt ihn, wo er war (E)',
            !!S.traegt
          )
        : kn(
            'data-gbest="zieh"',
            'zoom',
            'Verschieben',
            'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm. Aus: ein Zug darauf dreht die Ansicht',
            S.an === k
          );
    if (b.neu)
      h += kn('data-gbest="entf"', 'trash', 'Wieder entfernen', 'Den ergänzten Baum aus dem Garten von heute nehmen');
    else if (b.richtig || b.gross)
      h += kn(
        'data-gbest="zur"',
        'undo',
        'Zurück zum Grundstand',
        `Platz und Größe wie im ${b.t ? 'Modell' : 'Luftbild'}`
      );
    h += '</div>';
    // v27-arten: what it is (an added tree changes its kind; one of the measured ones is replaced by one of that kind) – and one more like it
    if ((!b.weg || b.neu) && !b.fehlt) {
      const art0 = artVon(s.id);
      h += `<div class="gb-row gg-best-art"><label>Art</label><select data-gbest-artsel aria-label="Art des Baums">${art0 ? '' : '<option value="" selected>nicht bekannt</option>'}${artWahl(art0)}</select></div>`;
      h += `<div class="gg-akt">${kn('data-gbest="nochmal"', 'copy', 'Noch einer wie dieser', 'Gleiche Art, Höhe und Krone in die Hand nehmen: jeder Klick setzt einen')}</div>`;
    }
    if (!b.neu && !b.weg) h += fehltFrage(b.t === 'strauch' || b.t === 'wild' ? 'den Strauch' : 'den Baum');
    // garten-bestand2: a tree the model lacks – set from here (one button; the kinds behind it), in the plan or the Vogelblick
    const a = GGr.armiert && GGr.armiert.art === 'heutebaum' ? GGr.armiert.id : null;
    h += `<p class="gg-fein">Fehlt im Modell ein Baum? <button type="button" class="gg-btn sm${S.arten ? ' on' : ''}" data-gbest="arten" aria-pressed="${S.arten ? 'true' : 'false'}" title="Art wählen, dann im Plan oder im Vogelblick dorthin klicken, wo er in echt steht">Baum ergänzen …</button></p>`;
    if (S.arten)
      h += `<div class="gb-row gg-best-art"><label>Art</label><select data-gbest-setz aria-label="Art, die gesetzt wird"><option value="">wählen …</option>${artWahl(a)}</select></div>`;
    // what was put right is this device's until the plan is published
    if (stand() !== draussen)
      h += `<p class="gg-fein">Für andere Geräte: den Planstand veröffentlichen. <button type="button" class="gg-btn sm" data-gbest="teilen" title="Öffnet „Teilen“: Planstand für alle veröffentlichen">Teilen …</button></p>`;
    if (eigen || b.weg)
      h += `<h4>In diesem Entwurf</h4><p class="gg-note"><span>${b.weg ? 'Gefällt – kein Schatten, Platz für Neues.' : 'Fällen gilt nur für diesen Entwurf – der Garten von heute bleibt die Ausgangslage.'}</span></p><div class="gg-akt">${
        b.weg
          ? kn('data-gbaum="auf"', 'baum', 'Wieder stehen lassen', 'Der Baum steht wieder')
          : kn('data-gbaum="weg"', 'trash', 'Fällen', 'In diesem Entwurf fällen')
      }</div>`;
    return h;
  }
  // garten-bestand2: something of today that does not stand in reality (art 'fehlt', id: its key) – what that means, „Steht doch“
  function fehltHtml(s) {
    const k = s.id;
    if (!GGr || !GBBEST.fehlt(k)) return '';
    const { ic } = GGr,
      strauch = istBaum(k) && /^(strauch|wild)$/.test((GBBEST.baum(+k.slice(2)) || {}).t), // v27-ferne
      pub = SITEPLAN.S.published,
      ph = (pub && pub.site && pub.site.heute) || {},
      hier = SITEPLAN.siteState().heute || {},
      gleich = JSON.stringify([ph.baum || [], ph.ding || {}]) === JSON.stringify([hier.baum || [], hier.ding || {}]);
    return (
      `<header class="gg-eh"><div><b>${esc(GBBEST.name(k))}</b><small>steht nicht (mehr)</small></div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
      `<h4>Richtiggestellt</h4><p class="gg-note">${ic(istBaum(k) ? 'baum' : 'haus', 14)}<span>${strauch ? 'Diesen Strauch' : istBaum(k) ? 'Diesen Baum' : istDing(k) ? 'Das' : 'Dieses Gebäude'} gibt es in echt nicht (mehr): aus dem Garten von heute genommen – in jedem Entwurf, bei „Vergleichen: Heute“ und beim Herumgehen. Gespeichert auf diesem Gerät.</span></p>` +
      `<div class="gg-akt"><button type="button" class="gg-btn sm" data-gbest="doch" title="Steht wieder im Garten von heute – überall">${ic('undo', 14)}Steht doch</button></div>` +
      (gleich
        ? ''
        : `<p class="gg-fein">Für andere Geräte: den Planstand veröffentlichen. <button type="button" class="gg-btn sm" data-gbest="teilen" title="Öffnet „Teilen“: Planstand für alle veröffentlichen">Teilen …</button></p>`)
    );
  }
  function baumKlick(t, s) {
    if (!s) return;
    const tb = t.closest('[data-gbest="arten"]');
    if (tb && GGr) {
      S.arten = !S.arten;
      if (!S.arten && GGr.armiert && GGr.armiert.art === 'heutebaum') GGr.arm(null);
      return void GGr.neu();
    }
    if (t.closest('[data-gbest="nochmal"]')) return void nochEiner(s.id); // v27-arten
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
    maschine: 'werk', // v25-werkstatt
  };
  // v26-stimmig: the small things of today this draft has cleared away (not the machines of the workshop)
  const geraeumt = () =>
    GBBEST.dinge()
      .filter(d => d.weg && !d.fehlt)
      .map(d => d.key);
  function wieHeute() {
    const L = geraeumt();
    if (!L.length || !GBAU.bestand(Object.fromEntries(L.map(k => [k, null])))) return false;
    toast(`Wieder da: ${L.map(k => GBBEST.name(k)).join(', ')}.`, 4200);
    if (GGr) GGr.neu();
    return true;
  }
  // v27-nachbarn: a building of the neighbours – the words and buttons of a tree of today: where it really stands, everywhere, no draft, no costs
  function nachbarHtml(s, d) {
    const k = 'h:' + s.id,
      { ic } = GGr,
      kn = (attr, icon, text, title, an) =>
        `<button type="button" class="gg-btn sm${an ? ' on' : ''}" ${attr}${an != null ? ` aria-pressed="${an ? 'true' : 'false'}"` : ''} title="${esc(title)}">${icon ? ic(icon, 14) : ''}${esc(text)}</button>`,
      b = GBBEST.basis(k),
      weit = Math.hypot(b.dx, b.dy),
      anders = weit || b.da,
      pub = SITEPLAN.S.published,
      ph = (pub && pub.site && pub.site.heute && pub.site.heute.ding) || {},
      hier = (SITEPLAN.siteState().heute || {}).ding || {};
    return (
      `<header class="gg-eh"><div><b>${esc(d.name)}</b><small>steht heute ${d.haus ? 'in der Umgebung' : 'beim Nachbarn'}</small></div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
      `<h4>Richtigstellen</h4><p class="gg-note">${ic('haus', 14)}<span>Etwa ${de(d.r.hx * 2)} × ${de(d.r.hy * 2)} m. ${
        anders
          ? `Richtiggestellt: ${[weit && de(weit) + ' m verschoben', b.da && de(Math.abs(b.da), 0) + '° gedreht'].filter(Boolean).join(', ')}.`
          : window.GGFINGER && window.GGFINGER.an()
            ? 'Steht es in echt etwas anders? „Verschieben“ antippen, dann ziehen.'
            : 'Steht es in echt etwas anders? Ziehen, die Pfeiltasten oder R stellen es richtig.'
      } Das gilt überall – in jedem Entwurf und beim Herumgehen – und bleibt auf diesem Gerät gespeichert.</span></p><div class="gg-akt">` +
      kn(
        'data-gbest="zieh"',
        'zoom',
        'Verschieben',
        'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm, R dreht um 1° (mit Umschalt um 5°). Aus: ein Zug darauf dreht die Ansicht',
        S.an === k
      ) +
      kn('data-gbest="l"', 'rotl', '', 'Um 1° nach links drehen') +
      kn('data-gbest="r"', 'rotr', '', 'Um 1° nach rechts drehen') +
      (anders ? kn('data-gbest="grund0"', 'undo', 'Zurück zum Grundstand', 'Platz und Drehung wie im Modell') : '') +
      '</div>' +
      fehltFrage('das Gebäude') +
      (JSON.stringify(ph) === JSON.stringify(hier)
        ? ''
        : `<p class="gg-fein">Für andere Geräte: den Planstand veröffentlichen. <button type="button" class="gg-btn sm" data-gbest="teilen" title="Öffnet „Teilen“: Planstand für alle veröffentlichen">Teilen …</button></p>`)
    );
  }
  function dingHtml(s) {
    const k = 'h:' + s.id,
      d = GBBEST.ding(k);
    if (!d || !GGr) return '';
    if (d.nachbar) return GBBEST.fehlt(k) ? '' : nachbarHtml(s, d); // v27-nachbarn
    const { ic } = GGr,
      c = GBBEST.aend(k),
      kn = (attr, icon, text, title, an) =>
        `<button type="button" class="gg-btn sm${an ? ' on' : ''}" ${attr}${an != null ? ` aria-pressed="${an ? 'true' : 'false'}"` : ''} title="${esc(title)}">${icon ? ic(icon, 14) : ''}${esc(text)}</button>`;
    let st;
    if (d.weg) st = d.werk ? 'In diesem Entwurf weggestellt.' : 'In diesem Entwurf entfernt.';
    else if (c && (c.dx || c.dy) && c.da)
      st = `In diesem Entwurf ${de(Math.hypot(c.dx, c.dy))} m verschoben und um ${de(Math.abs(c.da), 0)}° gedreht.`;
    else if (c && (c.dx || c.dy)) st = `In diesem Entwurf ${de(Math.hypot(c.dx, c.dy))} m verschoben.`;
    else if (c && c.da) st = `In diesem Entwurf um ${de(Math.abs(c.da), 0)}° gedreht.`;
    else st = 'Steht, wo es heute steht.';
    const gr = `Etwa ${de(d.r.hx * 2)} × ${de(d.r.hy * 2)} m.`;
    let h =
      `<header class="gg-eh"><div><b>${esc(d.name)}</b><small>${d.weg ? (d.werk ? 'im Entwurf weggestellt' : 'im Entwurf entfernt') : c ? 'im Entwurf verändert' : d.werk ? 'steht heute in der Werkstatt' : 'steht heute im Garten'}</small></div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
      `<h4>${foto() ? 'Nach dem Luftbild richtigstellen' : 'Im Entwurf verändern'}</h4><p class="gg-note">${ic(DING_IC[d.art] || 'haus', 14)}<span>${foto() ? esc(gr + ' ' + FOTO_SATZ) : `${esc(gr)} ${esc(st)}${d.fest ? ' Lässt sich nur entfernen.' : ''} Gilt nur für diesen Entwurf – der Garten von heute bleibt die Ausgangslage.`}</span></p><div class="gg-akt">`;
    if (d.weg) {
      h += kn('data-gbest="auf"', 'haus', 'Wieder hinstellen', 'Steht wieder (an seinem Platz in diesem Entwurf)');
      // v26-stimmig: a finished garden clears away what lies about today – all of it back with one click
      const n = d.werk ? 0 : geraeumt().length;
      if (n > 1)
        h += kn('data-gbest="alle"', 'undo', 'Alles wie heute', `Alle ${n} weggeräumten Dinge von heute stehen wieder`);
    } else {
      if (!d.fest) {
        h += kn(
          'data-gbest="zieh"',
          'zoom',
          'Verschieben',
          'An: im Plan oder im Vogelblick ziehen, Pfeiltasten schieben 10 cm, R dreht. Aus: ein Zug darauf dreht die Ansicht',
          S.an === k
        );
        h += kn('data-gbest="l"', 'rotl', '', `Um ${foto() ? 1 : 15}° nach links drehen`);
        h += kn('data-gbest="r"', 'rotr', '', `Um ${foto() ? 1 : 15}° nach rechts drehen`);
      }
      if (!foto())
        h += d.werk
          ? kn('data-gbest="weg"', 'trash', 'Wegstellen', 'Aus der Werkstatt nehmen – lässt sich wieder hinstellen')
          : kn('data-gbest="weg"', 'trash', 'Entfernen', 'In diesem Entwurf entfernen');
    }
    if (c && (c.dx || c.dy || c.da)) h += kn('data-gbest="zur"', 'undo', 'Zurück', 'An seinen Platz von heute');
    return h + '</div>';
  }
  // Entf / Rücktaste on what stands today (gg/gg_rahmen.js): a building taken away, a small thing removed, a tree felled – as the buttons
  function entferne(art, id) {
    // luftbild: against the photo it means that the thing does not stand there in reality (v27-nachbarn: of the neighbours' always)
    if (foto() || (art === 'heute' && nachbar('h:' + id))) {
      const f = art === 'baum' ? 'b:' + id : art === 'heute' ? 'h:' + id : art === 'bestand' ? id : null;
      if (!f || !stehtNicht(f, true)) return false;
      toast(GBBEST.name(f) + ' steht nicht (mehr) – gilt überall. „Rückgängig“ holt es zurück.', 3200);
      return true;
    }
    // v27-ferne: a tree that is not the garden's is not felled in a draft – it does not stand there in reality
    if (art === 'baum') {
      const b = GBBEST.baum(id);
      if (b && !b.fehlt && (b.t || b.wo !== 'garten')) {
        if (b.neu) return entferneBaum(id);
        if (!stehtNicht('b:' + id, true)) return false;
        toast(b.name + ' steht nicht (mehr) – gilt überall. „Rückgängig“ holt ihn zurück.', 3200);
        return true;
      }
    }
    if (art === 'baum')
      return faelle(id, true) ? (toast(GBBEST.baum(id).name + ' ist in diesem Entwurf gefällt.', 2200), true) : false;
    const k = art === 'heute' ? 'h:' + id : art === 'bestand' ? id : null;
    if (!k || GBBEST.weg(k) || !abreissen(k, true)) return false;
    toast(
      GBBEST.name(k) + ` ist in diesem Entwurf ${istWerk(k) ? 'weggestellt' : istDing(k) ? 'entfernt' : 'abgerissen'}.`,
      2200
    );
    return true;
  }
  // v25-werkstatt: the machine or bench of the workshop at a point – under the roof only once the workshop (or something in it) is chosen: the first tap
  // means the building, the next what stands in it
  function werkBei(x, y) {
    if (!window.WPLATZ) return null;
    const s = GGr && GGr.sel,
      drin = !!s && ((s.art === 'bestand' && s.id === 'werkstatt') || (s.art === 'heute' && /^ws-/.test(s.id))),
      H = window.WPLATZ.gebaeude();
    let best = null;
    for (const d of GBBEST.dinge({ werk: true })) {
      if (!d.werk || d.weg || !inRect(d.r, x, y, 0.1)) continue;
      if (!drin && H && H.innen.some(P => window.WPREIN.innen(d.r.c, P))) continue;
      const a = d.r.hx * d.r.hy;
      if (!best || a < best.a) best = { k: d.key.slice(2), a };
    }
    return best ? best.k : null;
  }
  // the small thing of today at a point (a tap in the plan): its key, the smallest footprint first
  function dingBei(x, y) {
    let best = null;
    for (const d of GBBEST.dinge()) {
      if (d.weg || !inRect(d.r, x, y, 0.2)) continue;
      const a = d.r.hx * d.r.hy;
      if (!best || a < best.a) best = { k: d.key.slice(2), a };
    }
    // garten-bestand2: under a wide footprint (the fence along the field path is 25 m of it) a tap at a trunk means the tree –
    // the trees at the fence could not be chosen in the plan
    if (best && best.a > 6 && eigenerBaum(x, y) != null) return null;
    // v27-nachbarn: a building of the neighbours, a house round the garden
    if (!best) return baumBei(x, y) == null && window.GBHAUS ? window.GBHAUS.bei(x, y) : null;
    return best.k;
  }
  // ---------------- garten-bestand2: „Hier steht ein Baum“ – a kind in the hand, set with a click where it stands ----------------
  // v27-arten: anywhere within 400 m, also at the neighbours' and along the track, in the plan, in the Vogelblick and on foot. The kind stays in the hand: every click
  // sets one more. The tree itself follows the pointer, as large as it will stand; the wheel or + and − choose small, medium, grown, old. Esc ends it.
  function armB() {
    const a = GGr && GGr.on ? GGr.armiert : null;
    return a && a.art === 'heutebaum' && GBBESTREIN.ARTEN[a.id] ? a.id : null;
  }
  const SETZ = { stufe: 2, wie: null, n: 0, maus: null, ort: null, frisch: null, rad: 0, k: '' }; // wie: { art, h, r } „Noch einer wie dieser“
  const setzMass = art =>
    SETZ.wie && SETZ.wie.art === art ? [SETZ.wie.h, SETZ.wie.r] : GBBESTREIN.groesse(art, SETZ.stufe);
  function setzHinweis(art) {
    if (!GGr) return;
    const A = GBBESTREIN.ARTEN[art],
      [h, r] = setzMass(art),
      gr = SETZ.wie && SETZ.wie.art === art ? 'wie der gewählte' : GBBESTREIN.GROESSEN[SETZ.stufe];
    GGr.hinweis(
      `${A.name}, ${gr}: ${de(h, h % 1 ? 1 : 0)} m hoch, Krone ${de(r * 2, 1).replace(/,0$/, '')} m · Klick setzt ${A.gruppe === 'strauch' ? 'den Strauch' : 'den Baum'}, der nächste Klick den nächsten · Mausrad oder + / − ändert die Größe · Esc hört auf`
    );
  }
  function setzGroesse(d) {
    const art = armB();
    if (!art) return false;
    if (SETZ.wie && SETZ.wie.art === art) {
      const h = GBBESTREIN.hoeheSchritt(SETZ.wie.h, d);
      SETZ.wie = { art, h, r: GBBESTREIN.r2((SETZ.wie.r * h) / SETZ.wie.h) };
    } else SETZ.stufe = Math.max(0, Math.min(3, SETZ.stufe + (d > 0 ? 1 : -1)));
    SETZ.k = '';
    setzHinweis(art);
    return true;
  }
  // the ground under a point of the picture (nx, ny: −1 … 1), over the hills too: [x, y] or null
  const OO = new THREE.Vector3(),
    DD = new THREE.Vector3();
  function bodenBei(nx, ny, max) {
    cam.updateMatrixWorld();
    OO.setFromMatrixPosition(cam.matrixWorld);
    DD.set(nx, ny, 0.5).unproject(cam).sub(OO).normalize();
    return GGGRIFFREIN.bodenpunkt([OO.x, -OO.z, OO.y], [DD.x, -DD.z, DD.y], KERN.ground, {
      max,
      st: max > 200 ? 1 : 0.35,
    });
  }
  // where a click or the pointer means: in the plan straight down; from above and on foot along the look (on foot with the mouse caught: the middle of the picture)
  function setzOrt(e) {
    if (P.mode === 'top') return SITEPLAN.ground(e);
    const r = cv.getBoundingClientRect(),
      fest = P.mode === 'walk' && HUD.LOCK.on,
      p = bodenBei(
        fest ? 0 : ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
        fest ? 0 : 1 - ((e.clientY - r.top) / Math.max(1, r.height)) * 2,
        P.mode === 'walk' ? 120 : 900
      );
    return p ? [p[0], p[1]] : null;
  }
  // inside a house of the village: how often a line to the east meets the foot of a wall (world/ratscher.js walls)
  function imHaus(x, y) {
    const W = window.RATSCHER && window.RATSCHER.walls;
    let n = 0;
    if (W)
      for (let i = 0; i + 3 < W.length; i += 4) {
        const a = W[i + 1],
          b = W[i + 3];
        if (a > y !== b > y && W[i] + ((W[i + 2] - W[i]) * (y - a)) / (b - a) > x) n++;
      }
    return n % 2 === 1;
  }
  // too far out, or four hundred stand already – a sentence, or null
  function zuVoll(x, y) {
    if (Math.hypot(x, y) > GBBESTREIN.RAND)
      return 'Weiter als 400 m vom Garten entfernt lässt sich nichts mehr setzen.';
    if (GBBEST.baumZahl() >= GBBESTREIN.MAX_NEU)
      return 'Mehr als 400 gesetzte Bäume gehen nicht – nimm erst welche heraus.';
    return null;
  }
  // what is in the way of a tree there – a sentence, or null
  function setzGrund(x, y) {
    const voll = zuVoll(x, y);
    if (voll) return voll;
    const R = window.GPLAN && window.GPLAN.RULES,
      St = window.GPLAN && window.GPLAN.site ? window.GPLAN.site() : null,
      B = window.STREAM;
    if ((St && R && St.buildings.some(b => R.inPoly(x, y, b.foot))) || imHaus(x, y))
      return 'Dort steht ein Gebäude – der Baum braucht einen Platz daneben.';
    if (B && B.inDitch(x, y) && Math.abs(B.across(x, y)) < B.WW + 0.1 && !B.onBridge(x, y))
      return 'Im Wasser steht kein Baum – am Ufer schon.';
    return null;
  }
  function setzeBaum(gp) {
    const art = armB();
    if (!art || !gp) return false;
    const [x, y] = GBLAGE.rund(gp[0], gp[1], v => Math.round(v * 10) / 10),
      nein = setzGrund(x, y),
      A = GBBESTREIN.ARTEN[art];
    if (nein) {
      toast(nein, 3200);
      return false;
    }
    const [h, r] = setzMass(art),
      an = document.activeElement;
    // (a click into the picture takes the keys along: Esc then puts the kind away, it does not leave the shelf's card first)
    if (an && an !== document.body && an.blur) an.blur();
    GBBAUMART.geist(null);
    const idx = ergaenze(art, x, y, h, r, true);
    if (idx < 0) return false;
    S.arten = false;
    SETZ.n++;
    // (the next one shows as soon as the pointer has left the tree just set)
    SETZ.frisch = [x, y, Math.max(0.6, r * 0.5)];
    SETZ.k = '';
    if (SETZ.n === 1)
      toast(
        A.name +
          (window.GGFINGER && window.GGFINGER.an()
            ? ' steht jetzt da, überall als Baum von heute. Weiter tippen setzt den nächsten; „Weglegen“ hört auf, dann lässt sich jeder antippen und ändern.'
            : ' steht jetzt da – überall als Baum von heute. Weiter klicken setzt den nächsten; Esc hört auf, dann lässt sich jeder anklicken und ändern.'),
        5200
      );
    return true;
  }
  // „Noch einer wie dieser“: its kind, height and crown in the hand (a measured tree does not know its kind: conifer, broadleaf or shrub)
  function nochEiner(idx) {
    const b = GBBEST.baum(idx);
    if (!b || !GGr) return false;
    const art = artVon(idx) || (b.con ? 'spruce' : b.t === 'strauch' || b.h < 4 ? 'busch' : 'tree');
    if (armB() === art) GGr.arm(null);
    SETZ.wie = { art, h: b.h, r: b.r };
    GGr.arm('heutebaum', art);
    return true;
  }
  // ---- the pointer, the wheel and the keys while a kind is in the hand (before everybody else's: this module listens from the page's start)
  const imBild = e => e.target === cv;
  let setztFuss = null;
  window.addEventListener(
    'pointermove',
    e => {
      if (armB()) SETZ.maus = imBild(e) ? { clientX: e.clientX, clientY: e.clientY } : null;
    },
    { capture: true, passive: true }
  );
  // (from above and in the plan the press is taken further up: HAKEN, vDown)
  window.addEventListener(
    'pointerdown',
    e => {
      if (e.button !== 0 || P.mode !== 'walk' || !armB() || !imBild(e)) return;
      setztFuss = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    { capture: true }
  );
  window.addEventListener(
    'pointerup',
    e => {
      const q = setztFuss;
      if (!q) return;
      setztFuss = null;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (armB() && P.mode === 'walk' && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 6 && e.timeStamp - q.t < 900)
        setzeBaum(setzOrt(e));
    },
    { capture: true }
  );
  window.addEventListener(
    'wheel',
    e => {
      if (!armB() || !imBild(e) || e.ctrlKey) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      SETZ.rad += e.deltaY;
      if (Math.abs(SETZ.rad) < 40) return;
      setzGroesse(SETZ.rad < 0 ? 1 : -1);
      SETZ.rad = 0;
    },
    { capture: true, passive: false }
  );
  // the tree at the pointer
  KERN.tick(() => {
    const art = armB(),
      m = SETZ.maus || (P.mode === 'walk' && HUD.LOCK.on ? { clientX: 0, clientY: 0 } : null);
    if (!art || !m || P.mode === 'top') {
      if (SETZ.k) {
        SETZ.k = '';
        GBBAUMART.geist(null);
      }
      return;
    }
    const c = cam.position,
      q = cam.quaternion,
      k = [
        art,
        m.clientX,
        m.clientY,
        c.x.toFixed(2),
        c.y.toFixed(2),
        c.z.toFixed(2),
        q.x.toFixed(4),
        q.y.toFixed(4),
        ...setzMass(art),
      ].join();
    if (k === SETZ.k) return;
    SETZ.k = k;
    const p = setzOrt(m),
      f = SETZ.frisch;
    if (f && p && Math.hypot(p[0] - f[0], p[1] - f[1]) > f[2]) SETZ.frisch = null;
    if (!p || SETZ.frisch || setzGrund(p[0], p[1])) return void GBBAUMART.geist(null);
    const [h, r] = setzMass(art);
    GBBAUMART.geist({ art, x: p[0], y: p[1], h, r });
  }, 'gg/bestand-setzen');
  // everything that was put right, in words
  function liste() {
    return GBBEST.korrekturen().map(q => {
      const w = [];
      if (q.fehlt) w.push('steht nicht (mehr)');
      else {
        if (q.neu) w.push('ergänzt');
        if (q.lage && (q.lage.dx || q.lage.dy)) w.push(de(Math.hypot(q.lage.dx, q.lage.dy)) + ' m verschoben');
        if (q.lage && q.lage.da) w.push(de(Math.abs(q.lage.da), 0) + '° gedreht');
        if (q.groesse) w.push('andere Größe'); // v25-werkstatt
        if (q.gross)
          w.push(
            de(q.gross[0], q.gross[0] % 1 ? 1 : 0) + ' m hoch, Krone ' + de(q.gross[1] * 2, 1).replace(/,0$/, '') + ' m'
          );
      }
      return Object.assign({ was: w.join(' · ') }, q);
    });
  }
  // a card of the list chooses what it names (what does not stand: as 'fehlt' – its properties bring it back)
  function zeige(k) {
    if (!GGr) return;
    if (GBBEST.fehlt(k)) return void GGr.waehle('fehlt', k);
    if (istBaum(k)) return void GGr.waehle('baum', +k.slice(2));
    GGr.waehle(istDing(k) ? 'heute' : 'bestand', istDing(k) ? k.slice(2) : k);
    if (GGr.ansichtNow && GGr.ansichtNow() !== 'fuss') GGr.ansicht('vogel');
  }
  // the pictures of the shelf: v27-arten a silhouette per kind in its June green, with its bark, its blossom or fruit; a line drawing for the rest
  const STAMM = { birch: '#e9e6dc', espe: '#b9b8a8', buche: '#9a9a92', kiefer: '#a5623c', hartriegel: '#a03c30' },
    // how each kind stands there: crown (cx 32, cy, rx, ry), trunk
    FORMEN = {
      kuppel: 'M32 5c10 0 17 6 17 14 0 7-7 11-17 11S15 26 15 19C15 11 22 5 32 5z',
      breit: 'M32 7c12 0 21 5 21 12 0 6-9 10-21 10S11 25 11 19C11 12 20 7 32 7z',
      hoch: 'M32 3c8 0 12 8 12 15 0 8-5 13-12 13s-12-5-12-13C20 11 24 3 32 3z',
      schmal: 'M32 3c5 0 8 7 8 15 0 8-3 14-8 14s-8-6-8-14C24 10 27 3 32 3z',
      saeule: 'M32 2c3 0 4.6 8 4.6 18S35 37 32 37s-4.6-7-4.6-17S29 2 32 2z',
      kegel: 'M32 3 23 18h4l-7 8h5l-8 8h30l-8-8h5l-7-8h4z',
      schirm: 'M32 5c9 0 15 3.500 15 7.500S41 19 32 19s-15-2.500-15-6.500S23 5 32 5z',
      haengend:
        'M14 35C11 17 21 6 32 6s21 11 18 29c-1.600-6-3-8-5-2-1.600-8-3.500-8-5.500-1-1.600-8-3.500-8-5 0-1.600-8-3.500-8-5 0-2-7-3.500-7-5 1-2-6-4-5-5.500 2z',
      kopf: 'M25 22 15 6l12 14L23 3l7 16L32 2l2 17 7-16-4 17L49 6 39 22z',
      busch: 'M32 16c11 0 18 6 18 14 0 5-7 9.500-18 9.500S14 35 14 30c0-8 7-14 18-14z',
    },
    WUCHS = {
      eiche: 'breit',
      kastanie: 'breit',
      walnuss: 'breit',
      apple: 'breit',
      silberweide: 'breit',
      birch: 'schmal',
      espe: 'schmal',
      eberesche: 'schmal',
      birne: 'schmal',
      saeulenpappel: 'saeule',
      thuja: 'saeule',
      esche: 'hoch',
      pappel: 'hoch',
      alder: 'hoch',
      robinie: 'hoch',
      linde: 'hoch',
      hainbuche: 'hoch',
      vogelkirsche: 'hoch',
      kiefer: 'schirm',
      trauerweide: 'haengend',
      kopfweide: 'kopf',
      eibe: 'busch',
    };
  const artBild = (art, fehlt) => {
    const A = GBBESTREIN.ARTEN[art] || GBBESTREIN.ARTEN.tree,
      L = GBBAUMREIN.LOOK[art] || GBBAUMREIN.LOOK.tree,
      w = WUCHS[art] || (A.gruppe === 'strauch' ? 'busch' : A.gruppe === 'nadel' ? 'kegel' : 'kuppel'),
      holz = STAMM[art] || '#7a5a3c',
      tupf =
        (L.bl && !['hasel', 'schwarzerle', 'faulbaum'].includes(L.bl.id) && L.bl.hex) || (L.frucht && L.frucht.hex),
      y0 = w === 'schirm' ? 16 : w === 'busch' ? 34 : w === 'kopf' ? 20 : w === 'kegel' ? 33 : 25,
      b = w === 'kopf' ? 6 : w === 'saeule' || w === 'schmal' ? 2 : 3.2;
    let h = `<svg viewBox="0 0 64 44" aria-hidden="true"${fehlt ? ' opacity=".4"' : ''}><rect x="${32 - b / 2}" y="${y0}" width="${b}" height="${39.6 - y0}" rx="1" fill="${holz}"${art === 'birch' ? ' stroke="#8a8778" stroke-width=".5"' : ''}/><path d="${FORMEN[w]}" fill="${L.laub}"/>`;
    if (tupf)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          q = Math.sqrt((i + 0.5) / 9),
          cy = w === 'busch' ? 28 : w === 'saeule' ? 19 : 17,
          rx = w === 'saeule' ? 2.6 : w === 'schmal' ? 5.5 : w === 'breit' ? 15 : 11;
        h += `<circle cx="${(32 + Math.cos(a) * q * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * q * 8).toFixed(1)}" r="1.3" fill="${tupf}"/>`;
      }
    return h + '<line x1="2" y1="39.6" x2="62" y2="39.6" stroke="#6f8f55" stroke-width="1.6"/></svg>';
  };
  const STRICH = {
    bau: '<path d="M14 23 32 9l18 14M18 21v18h28V21M28 39V28h8v11"/>',
    ding: '<path d="M22 38V18h20v20M26 18v-4h12v4"/>',
  };
  const strichBild = (art, fehlt) =>
    `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7"${fehlt ? ' stroke-dasharray="3 3"' : ''}>${STRICH[art] || STRICH.ding}<line x1="6" y1="39.6" x2="58" y2="39.6" stroke-width="1.2"/></svg>`;
  const bildUrl = (art, id) => {
    try {
      return (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '';
    } catch (e) {
      return '';
    }
  };
  function regal() {
    const out = Object.entries(GBBESTREIN.ARTEN).map(([art, A]) => ({
      id: art,
      art: 'heutebaum',
      name: A.name,
      bild: bildUrl('heutebaum', art) || artBild(art),
      zeile: A.satz,
      text: `${A.name} – ${A.satz}. ${A.gruppe === 'strauch' ? 'Ein Strauch, der' : 'Ein Baum, der'} heute schon da steht und im Modell fehlt: wählen und dorthin setzen, wo er steht, im Garten, bei den Nachbarn oder am Weg. Etwa ${de(A.h, 0)} m hoch, die Größe lässt sich ändern.`,
      gruppe: 'Hier steht ein Baum',
      unter: GRUPPEN[A.gruppe],
      pflanze: A.pflanze || null,
    }));
    for (const q of liste()) {
      const idx = q.art === 'baum' ? +q.key.slice(2) : null,
        t = idx != null && window.SITE && window.SITE.trees ? window.SITE.trees[idx] : null;
      out.push({
        id: 'r:' + q.key,
        art: 'richtig',
        name: q.name,
        bild:
          q.art === 'baum'
            ? artBild((idx != null && artVon(idx)) || (t && t[4]) || 'tree', q.fehlt)
            : bildUrl(q.art === 'ding' ? 'heute' : 'bestand', q.art === 'ding' ? q.key.slice(2) : q.key) ||
              strichBild(q.art, q.fehlt),
        zeile: q.was,
        text: q.name + ' – ' + q.was + '. Gewählt lässt es sich zurückstellen.',
        gruppe: 'Richtiggestellt',
        sel: q.fehlt
          ? ['fehlt', q.key]
          : q.art === 'baum'
            ? ['baum', idx]
            : [q.art === 'ding' ? 'heute' : 'bestand', q.art === 'ding' ? q.key.slice(2) : q.key],
        klick: () => zeige(q.key),
      });
    }
    return out;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    // garten-bestand2: what does not stand in reality; the shelf
    GG.eigenschaften.teil({
      id: 'heute-fehlt',
      order: 10,
      fuer: s => s.art === 'fehlt',
      html: fehltHtml,
      klick: (t, s) => aktion(s && s.id, t),
    });
    // (the kinds of tree to set and the list of what was put right have no shelf of their own – the row of shelf buttons is full
    // (gg/gg_bibliothek.js, garten-klar). They are two groups of the shelf „Bestand“ once its entries ask GGBEST.regal() – a hook
    // for the lead, docs/features/garten-bestand2.md. Until then a kind is armed through GG.arm('heutebaum', art).)
    GG.eigenschaften.teil({
      id: 'heute',
      order: 10,
      fuer: s => s.art === 'heute',
      html: dingHtml,
      klick: (t, s) => aktion(s && 'h:' + s.id, t),
    });
    // („Richtigstellen“ of a building or small thing: the last section – under „Im Entwurf verändern“ and „Umbauen“, which keep
    // their place in the panel)
    GG.eigenschaften.teil({
      id: 'heute-richtig',
      order: 13,
      fuer: s => s.art === 'heute' || s.art === 'bestand',
      html: heuteHtml,
      klick: (t, s) => aktion(keyVon(s), t),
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
    // v27-ferne: the line of the small „?“ on foot
    if (GG.hilfe && GG.hilfe.zeile)
      GG.hilfe.zeile({
        id: 'baum-fuss',
        order: 22,
        ansicht: ['fuss'],
        was: 'Baum von heute',
        wie: 'Anklicken wählt ihn, <span class="gg-key">E</span> nimmt ihn mit, ein Klick setzt ihn ab – auch beim Nachbarn.',
      });
    // v27-arten: larger and smaller while a kind is in the hand (+ and − lie beside Enter; „=“ is + without Shift on many keyboards)
    for (const [z, d] of [
      ['+', 1],
      ['=', 1],
      ['-', -1],
      ['−', -1],
    ])
      GG.taste(z, () => setzGroesse(d), { wenn: () => !!armB() });
    // v27-ferne: on foot a tree that is carried stays where it was
    GG.taste('escape', () => lassen(), { wenn: () => !!S.traegt });
    GG.taste('q', () => lassen(), { wenn: () => !!S.traegt });
  });
  // garten-bestand2: the line under the bar while a tree of today is being set
  let hinArm = false;
  KERN.on('gg:arm', a => {
    const A = a && a.art === 'heutebaum' ? GBBESTREIN.ARTEN[a.id] : null;
    if (!GGr) return;
    if (A) {
      // (v27-arten: another kind from the shelf comes in the size of the last one, not in that of „Noch einer wie dieser“; nothing stays chosen meanwhile)
      if (SETZ.wie && SETZ.wie.art !== a.id) SETZ.wie = null;
      SETZ.n = 0;
      SETZ.k = '';
      SETZ.frisch = null;
      if (!hinArm && GGr.sel && !SETZ.wie) GGr.waehle(null);
      hinArm = true;
      setzHinweis(a.id);
    } else if (hinArm) {
      hinArm = false;
      SETZ.wie = SETZ.frisch = null;
      SETZ.k = '';
      GBBAUMART.geist(null);
      GGr.hinweis(null);
      zeigeHinweis();
    }
  });
  // … and what is chosen follows what was put right (also after „Rückgängig“)
  KERN.on('gbbest:geaendert', () => {
    try {
      wahlPruefen();
    } catch (e) {
      console.error('gg_bestand', e);
    }
  });
  // v27-ferne: on foot a tree is taken along, not dragged – the line says what goes in the view shown
  KERN.on('gg:ansicht', () => {
    lassen();
    zeigeHinweis();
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
      lassen(); // v27-ferne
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
      if (window.GGTEILEN && window.GGTEILEN.gast) return; // v25-praxis: somebody came to look at a garden he was sent
      const F = window.GGFINGER && window.GGFINGER.an(); // (V60: a phone has less room, and the introduction says the rest)
      toast(
        F
          ? 'Auch was heute im Garten steht, lässt sich verändern: antippen und ziehen.'
          : 'Auch was heute im Garten steht, lässt sich verändern: Gebäude, Bank oder Terrasse anklicken und ziehen, mit R drehen, mit Entf abreißen – das gilt nur im Entwurf. Steht ein Baum nicht am echten Platz, auch beim Nachbarn: anklicken und hinziehen, das gilt dann überall.',
        F ? 5000 : 9000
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
    hand: { nimm: start, lauf, ende, art: armB }, // v27-menue: only trees on the photo – every crown is taken with these (gg/gg_luftbild.js KRONEN)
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
    wieHeute, // v26-stimmig
    ersetze,
    umriss,
    ERSATZ,
    baeume,
    baumBei,
    getroffen, // V65 (gg/gg_zufuss.js): what of today lies under this point of the page
    // V65 (gg/gg_zufuss_heute.js): the change a thing of today has now – and a new one, put down on foot: one step, nothing left of its way there
    aend: aendOf,
    lege(k, c, c0) {
      const ok = ort(k, c, c0);
      GBBEST.setze(GBAU.state.best);
      return ok;
    },
    faelle,
    dingBei,
    werkBei, // v25-werkstatt
    entferne,
    // garten-bestand2
    stehtNicht,
    groesse,
    ergaenze,
    entferneBaum,
    artWandeln,
    liste,
    zeige,
    setzeBaum,
    setzGroesse, // v27-arten: d ±1
    setzGrund, // (x, y) → a sentence, or null
    nochEiner, // (idx)
    artVon, // (idx) → a kind or null
    artBild, // (art) → a drawing (svg)
    // what is in the hand while one sets: { art, h, r } or null (gg/gg_luftbild.js draws its crown at the pointer)
    inDerHand() {
      const art = armB();
      return art ? { art, h: setzMass(art)[0], r: setzMass(art)[1] } : null;
    },
    SETZ,
    regal, // the entries for the shelf „Bestand“: the groups „Hier steht ein Baum“ and „Richtiggestellt“
    treffer: getroffen, // v25-menue: what of today is under the pointer ({ art, id } or null)
    // v27-ferne: on foot
    klickFuss,
    nimmMit,
    setzeAb,
    lassen,
  };
})();
window.GGBEST = GGBEST;
