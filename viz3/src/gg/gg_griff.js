// ===================== feat/garten-griff 3: touching things in the garden mode – on foot and in the Vogelblick (GGGRIFF) =====================
// Falko, 3.12.2026: setting things and plants „sowohl beim Begehen als auch bei der Draufsicht“ – the same handling everywhere.
// On foot (P.mode 'walk'), a building game's handling: what is armed (the library, the quick bar, GBAU.arm, GGGRIFF.arm) stands as a
// translucent preview (gg/gg_geist.js) where the crosshair meets the ground, 2 to 14 m away, its front to the walker; the wheel turns
// it (15°, with Shift 5°), a click sets it and it stays armed, Q or the right button ends; Alt held frees the mouse for the library
// and the properties. A label says what it is, what it costs and whether it fits here. With the mouse free (no pointer lock: the
// setting, a test, a refusal of the browser) the preview follows the pointer and a click without dragging sets it.
// Vogelblick (P.mode 'orbit'): the armed thing follows the pointer over the ground, a click sets it, R turns it (Shift+wheel: finely) –
// the wheel alone zooms as ever. With nothing armed a click chooses a thing (its outline, a ring with a knob that turns it), a second click
// on the same place takes what lies below. Dragging moves what is chosen (one undo step), and nothing else: in a planted garden there is
// something under the pointer everywhere, and whoever only wants to turn the view shoved it about (Falko, 1.1.2027). What fills a good part of
// the picture, a meadow, a hut from close by, is moved by the cross in its middle: dragging on it turns the view round it.
// Moving what stands there while one walks is gg/gg_zufuss.js (V65: a click takes it, one carries the thing itself); what it carries stands in S.hand here, and this
// module keeps still meanwhile. Areas, hedges, fences and paths are staked out: a click for the start, a click for the end (an area between two
// opposite corners; a line in pieces, the next one starting where the last ended – a corner at every click), Q ends.
// With the frame of the workplace (gg/gg_rahmen.js, window.GG): what is armed and chosen is the frame's, keys come through GG.taste,
// several changes are one step of its history (GG.verlauf.gruppe), and its action „hier setzen“ gives way to this module's own
// (the preview stands where it will be set).
// The game's own click (game/hud.js with the mouse caught, game/input.js with it free) is kept away without a hook in those files: this
// module listens first (capture at the window) and stops the event; after a click with the free mouse it hands game/input.js a
// pointercancel, so that its list of pressed pointers is cleared as its own pointerup would have done.
// Nothing runs before the mode starts (the listeners and the tick come with „gbau:modus“) and everything goes when it ends.
import * as THREE from 'three';
import { cam, COARSE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { cv } from '../game/input.js';
import { PLAN } from '../pavilion/plan.js';
import { PLAY } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { toast } from '../audio/audio.js';
import { DOORS } from '../core/geo.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBANBAU } from '../gbau/gb_anbau.js'; // echt-bauen passung
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGGEIST } from './gg_geist.js';
import { GGFINGER } from './gg_finger.js';
export const GGGRIFF = (() => {
  RN.achse = GBLAGE.achse; // lage: steps of degrees run along the garden
  const S = {
    an: false,
    // armed through GGGRIFF.arm when neither the frame nor GBAU keeps it: a plant
    eigen: null,
    aKey: '',
    // the direction given by the wheel or R (az); null: the front looks to the walker (on foot), the type's own (Vogelblick)
    dreh: null,
    // where the preview stands: { x, y, az }
    ziel: null,
    zeigt: false,
    maus: { x: 0, y: 0, auf: false, je: false, alt: false },
    ab: null,
    alt: null,
    rad: 0,
    radT: 0,
    letzte: '',
    // Vogelblick: what the pointer is over, what is being dragged ({ wie: 'zieh' | 'dreh', ding, … }), the knob's place in the picture
    hover: null,
    hoverT: 0,
    hoverK: '',
    zug: null,
    knopf: null,
    // the cross that moves a large one: where it lies on the page (null: the thing itself is dragged); how often it was said that a click comes first
    kreuz: null,
    gesagt: 0,
    laedt: false,
    hin: null,
    rahmen: false,
    // on foot, written by gg/gg_zufuss.js: what is offered under the crosshair ({ c: { art, id }, p, name }) and what is in the hand ({ c, name, az, a })
    fass: null,
    hand: null,
    // staking out: { art: 'linie' | 'flaeche', a: [x, y] the corner the piece in hand starts at, start: the line's first point, vor: the
    // direction of the piece before (null: none), teile: [{ ids, von, vor, n0, n }] the pieces set so far, corner by corner, t: when
    // the last corner was set, m: where on the page }; punkt: the ground point under the look or the pointer – caught (fang: by what)
    pflock: null,
    punkt: null,
    fang: null,
    // changes of the plan counted (gbau:schritt, gplan:schritt): is the last step of „Rückgängig“ still this module's own?
    schritte: 0,
    // the thing set last while its type is still armed: it can be dragged at once ({ id })
    neu: null,
    // the fence line a gate takes its place in at the place just asked for (ort) – or null
    torIn: null,
    // the whole line of the chosen piece taken („Ganze Linie“ in the properties): { ids } or null
    linie: null,
    // the pointer's arrow as this module last set it
    zeiger: '',
    // counted for the tests: things set, clicks kept from the game
    gesetzt: 0,
    geschont: 0,
    kontext: 0,
    fehler: '',
  };
  const rad = d => (d * Math.PI) / 180;
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  // ---------------- what is armed ----------------
  function armiert() {
    if (S.hand) return S.hand.a;
    const g = rahmen();
    if (g && 'armiert' in g) {
      const a = typeof g.armiert === 'function' ? g.armiert() : g.armiert;
      // only what this module sets (other arts of the frame, e.g. furniture, belong to their own modules)
      return a && WAS.has(a.art) && a.id != null ? a : null;
    }
    if (GBAU.ui.arm) return { art: 'bau', id: GBAU.ui.arm };
    return S.eigen;
  }
  const WAS = new Set(['bau', 'pflanze', 'gilde']);
  const vorlage = id => GBKAT.vorlage(String(id).startsWith('v:') ? String(id).slice(2) : id);
  // arm('bau', type or group) · arm('pflanze', plant id) · arm(null) – through the frame when it is there, else GBAU keeps the catalogue's
  // things and this module the plants
  function arm(art, id) {
    if (S.hand) zurueck();
    S.dreh = null;
    S.pflock = null;
    const g = rahmen();
    if (g && g.arm) return void g.arm(art || null, id);
    if (!art || id == null) {
      S.eigen = null;
      if (GBAU.ui.arm) GBAU.arm(null);
    } else if (art === 'bau') {
      S.eigen = null;
      GBAU.arm(GBKAT.typ(id) ? id : vorlage(id) ? 'v:' + vorlage(id).id : null);
    } else {
      if (GBAU.ui.arm) GBAU.arm(null);
      S.eigen = { art, id };
    }
    markDirty();
  }
  // the least distance on foot: one does not stand inside what one sets
  function nahGrenze(a) {
    if (a.art !== 'bau') return 2;
    const T = GBKAT.typ(a.id);
    if (T) {
      const o = GBKAT.opts(a.id, a.o || {});
      return Math.max(2, Math.max(o.w / 2, o.d / 2 + (o.veranda || 0)) + 1);
    }
    const Vg = vorlage(a.id);
    if (!Vg) return 2;
    return Math.max(4, ...Vg.items.map(([typ, gx, gy]) => Math.hypot(gx, gy) * 0.6 + 2.5));
  }
  const eigenAz = a => {
    if (a.art !== 'bau') return 0;
    const T = GBKAT.typ(a.id),
      Vg = T ? null : vorlage(a.id);
    return GBLAGE.lies(T ? (T.def.veranda > 0 ? 0 : 270) : Vg ? Vg.az : 270); // lage: along the garden
  };
  // ---------------- the look: a ray through the crosshair (the mouse caught) or through the pointer (the mouse free) ----------------
  const _o = new THREE.Vector3(),
    _d = new THREE.Vector3();
  function strahl(mitte) {
    let nx = 0,
      ny = 0;
    // (a free pointer over a window – the library, the properties – leaves the preview at the crosshair)
    if (!mitte && S.maus.je && (S.maus.auf || S.zug)) {
      const r = cv.getBoundingClientRect();
      nx = ((S.maus.x - r.left) / Math.max(1, r.width)) * 2 - 1;
      ny = -((S.maus.y - r.top) / Math.max(1, r.height)) * 2 + 1;
    }
    cam.updateMatrixWorld();
    _o.setFromMatrixPosition(cam.matrixWorld);
    _d.set(nx, ny, 0.5).unproject(cam).sub(_o).normalize();
    // the scene's axes to the site's: x = X, y = −Z, z = Y
    return { o: [_o.x, -_o.z, _o.y], d: [_d.x, -_d.z, _d.y] };
  }
  // where a thing would stand: on the grid the plan keeps (10 cm; plants 5 cm), snapped where GGMASSE knows a better place
  // frei: no snapping (Alt held while dragging in the Vogelblick; on foot Alt frees the mouse instead)
  // still (V65, carried on foot): it lines up without the lines that say with what
  function ort(a, x, y, az, id = 0, frei = false, still = false) {
    if (a.art !== 'bau') return GBLAGE.rund(x, y, v => Math.round(v * 20) / 20);
    // garten-griff3: a gate takes its place in the fence line it is held over – its place there and its turn (Alt: it stands free)
    // (a gate that stands and is moved: the fence closes where it stood – also when Alt leaves it free)
    const steht = id ? dingBau(id) : null,
      tp = torOrt(a.id, a.o, x, y, az, id, steht);
    S.torIn = tp && frei ? (tp.luecke ? { luecke: tp.luecke } : null) : tp;
    if (S.torIn && S.torIn.zaun) {
      rasteAus();
      return [S.torIn.x, S.torIn.y, S.torIn.az];
    }
    let [rx, ry] = GBLAGE.rund(x, y, RN.r1);
    const mz = window.GGMASSE;
    if (mz && mz.raste && GBKAT.typ(a.id))
      try {
        const r = mz.raste({ id, typ: a.id, x: rx, y: ry, az, o: a.o || {} }, rx, ry, {
          frei: frei || !!GBKAT.typ(a.id).frei,
          still,
          ...(still ? { tol: 0.2 } : {}),
        }); // natur-wege: a free form has no side that could snap
        if (r && Number.isFinite(r.x) && Number.isFinite(r.y)) {
          [rx, ry] = GBLAGE.rund(r.x, r.y, RN.r1);
        }
      } catch (e) {}
    // natur-bach: what belongs to the brook springs to its bank
    const uf = GBAU.uferOrt ? GBAU.uferOrt(a.id, a.o, x, y) : null;
    if (uf) return [uf.x, uf.y, uf.az];
    // garten-anbau (V20x): a lean-to takes hold of the wall within reach – its place and its turn (the third value)
    if (!frei && GBKAT.typ(a.id) && (GBKAT.typ(a.id).anbau || GBKAT.typ(a.id).anWand) && GBAU.anbauOrt) {
      const an = GBAU.anbauOrt(a.id, a.o || {}, x, y, id);
      if (an) return [an.x, an.y, an.az, an]; // (the fourth: how it fits there – echt-bauen passung)
    }
    return [rx, ry];
  }
  // echt-bauen passung: the preview of a canopy or a room shows it as it will be built at this wall (its form, its width, its height
  // under the eaves) – or as it stands free. What was measured goes along only where the construction reads it: the preview is built
  // anew for every new set of options.
  function passform(a, an) {
    const T = a.art === 'bau' && GBKAT.typ(a.id);
    if (!T || !T.anbau) return a.o;
    const o = GBANBAU.umgelegt(a.id, a.o || {}, null);
    delete o.durch;
    if (!an || !an.o) return o;
    const q = an.o;
    // (heights in steps of 5 cm: along a gable they change with every centimetre)
    Object.assign(o, {
      an: q.an,
      form: q.form,
      traufe: Math.floor(q.traufe * 20) / 20,
      aufz: Math.ceil(q.aufz * 20) / 20,
      w: q.w,
      d: q.d,
    });
    if (q.form === 'giebel') o.wirt = q.wirt;
    return o;
  }
  function zeige(a, x, y, az) {
    // a guild of plants: no preview of its own (the planner spreads it round the point) – only the place
    if (a.art === 'gilde') {
      if (S.zeigt) weg();
      const q = GBLAGE.rund(x, y, v => Math.round(v * 20) / 20);
      S.ziel = { x: q[0], y: q[1], az: 0 };
      return true;
    }
    // (garten-griff3: Alt held in the Vogelblick and the plan leaves the preview free, as it leaves a dragged thing – on foot Alt
    // frees the mouse)
    const [rx, ry, azWand, an] = ort(a, x, y, az, a.hand || 0, S.maus.alt && !zuFuss());
    // garten-anbau (V20x): at a wall a lean-to stands square to it, whatever the wheel turned
    if (azWand != null) az = azWand;
    // (tor: the fence line a gate takes its place in, the gap that closes where it stood – garten-griff3)
    const tor = a.art === 'bau' ? S.torIn : null;
    S.ziel = { x: rx, y: ry, az, tor };
    // (what is carried is left out of the adviser's look: it does not stand in its own way)
    const ok = GGGEIST.zeige(a.art, a.id, {
      x: rx,
      y: ry,
      az,
      o: passform(a, an),
      schild: true,
      ohne: a.art === 'bau' ? a.hand || 0 : 0,
      mass:
        tor && tor.zaun
          ? schildTor(tor)
          : an && an.F
            ? `${RN.de(an.F.w)} × ${RN.de(an.F.d)} m · ${an.F.name.toLowerCase()}${an.F.form === 'giebel' ? ', First unter First' : ''}`
            : undefined,
    });
    S.zeigt = S.zeigt || ok;
    // a plant's data come on demand (the planner fetches them when it opens)
    if (!ok && a.art === 'pflanze' && !GPLAN.ready && !S.laedt) {
      S.laedt = true;
      Promise.resolve(GPLAN.loadData())
        .catch(() => {})
        .then(() => {
          S.laedt = false;
          markDirty();
        });
    }
    if (!ok) S.ziel = null;
    return ok;
  }
  function weg() {
    S.ziel = null;
    if (S.zeigt) {
      S.zeigt = false;
      GGGEIST.weg();
      rasteAus();
    }
  }
  // the measures' guide lines of a snap end with the preview or the drag (gg/gg_masse.js)
  function rasteAus() {
    const mz = window.GGMASSE;
    if (mz && mz.raste)
      try {
        mz.raste(null);
      } catch (e) {}
  }
  // ---------------- garten-griff3: a gate takes its place in a fence line ----------------
  // (fences, not hedges: a hedge is not cut open for a gate by a click)
  const istZaun = typ => {
    const T = GBKAT.typ(typ);
    return !!T && T.gruppe === 'Hecken und Zäune' && !T.tor && !/hecke/.test(typ);
  };
  // ---------------- garten-griff3: a staked line as a whole ----------------
  const istTor = typ => !!(GBKAT.typ(typ) || {}).tor;
  // the pieces that hang together with the piece id: line pieces of its type whose ends meet (to 2 mm) – and in a fence line the
  // gates between its pieces; [ids] with id first, [] when it is no line piece
  function linieVon(id) {
    const it0 = dingBau(id);
    if (!it0 || !(istLinie(it0.typ) || istTor(it0.typ))) return [];
    const zaun = istZaun(it0.typ) || istTor(it0.typ),
      passt = it => it.typ === it0.typ || (zaun && (istZaun(it.typ) || istTor(it.typ))),
      E = new Map();
    for (const it of GBAU.state.items) {
      if (!passt(it)) continue;
      const B = GBAU.built(it);
      if (B) E.set(it.id, { typ: it.typ, e: RN.enden({ x: it.x, y: it.y, az: it.az, w: B.o.w }) });
    }
    const out = [id],
      offen = [id],
      nah = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.002;
    while (offen.length) {
      const q = E.get(offen.pop());
      if (!q) continue;
      for (const [k, v] of E) {
        // (a fence line: fences of one type, and the gates in it – two fences of different types meeting are two lines)
        if (out.includes(k) || (!istTor(q.typ) && !istTor(v.typ) && v.typ !== q.typ)) continue;
        if (q.e.some(a => v.e.some(b => nah(a, b)))) {
          out.push(k);
          offen.push(k);
        }
      }
    }
    return out;
  }
  // the whole line taken (the properties' „Ganze Linie“): its ids while one of them is chosen, else null
  function linieAn() {
    const L = S.linie,
      c = L ? gewaehlt() : null;
    return c && c.art === 'bau' && L.ids.includes(c.id) ? L.ids : null;
  }
  function linieSchalte(id, an) {
    const L = an ? linieVon(id) : [];
    S.linie = L.length > 1 ? { ids: L } : null;
    markDirty();
    return !!S.linie;
  }
  // the others of the whole line with where they stand (for a drag that moves them along): [{ id, x, y, az }] or null
  function linieMit(id) {
    const L = linieAn();
    if (!L || !L.includes(id)) return null;
    return L.filter(i => i !== id)
      .map(dingBau)
      .filter(Boolean)
      .map(q => ({ id: q.id, x: q.x, y: q.y, az: q.az }));
  }
  // the whole line moved by (dx, dy), or removed – one step of „Rückgängig“
  function linieSetze(g) {
    let ok = false;
    einSchritt('Linie verschieben', () => {
      ok = !!GBAU.setze(g.ding.id, { x: g.x, y: g.y });
      for (const q of g.mit) if (dingBau(q.id)) GBAU.setze(q.id, { x: q.x + g.mx, y: q.y + g.my });
    });
    return ok;
  }
  function linieWeg() {
    const L = linieAn();
    if (!L) return false;
    einSchritt('Linie löschen', () => {
      for (const id of L) if (dingBau(id)) GBAU.remove(id);
    });
    S.linie = null;
    S.letzte = 'bau';
    markDirty(true);
    return true;
  }
  // the fence pieces of the plan as gg_griff_rein.js wants them (ohne: not this thing)
  function zaunStuecke(ohne = 0) {
    const L = [];
    for (const it of GBAU.state.items) {
      if (it.id === ohne || !istZaun(it.typ)) continue;
      const B = GBAU.built(it),
        lim = GBKAT.typ(it.typ).lim.w;
      if (B)
        L.push({
          id: it.id,
          x: it.x,
          y: it.y,
          az: it.az,
          w: B.o.w,
          // (two pieces are of one kind when only their length differs)
          k: it.typ + '|' + JSON.stringify(Object.assign({}, it.o, { w: 0 })),
          min: lim[0],
          max: lim[1],
          name: B.facts.name,
        });
    }
    return L;
  }
  // the gate's label in words: its length, and the fence it takes its place in (its name) – the same words in the
  // Vogelblick and on foot (garten-griff3); the plan's own outline (gbau/gb_modus.js draw) would take them from here too
  const schildTor = tor => (tor && tor.zaun ? RN.de(tor.w) + ' m · reiht sich ein: ' + tor.name : undefined);

  // The fence piece a gate of this type, held at (x, y), takes its place in – the nearest within reach (14 pixels of the picture,
  // half a metre to a metre): { x, y, az, w, zaun: the piece's id, name, links, rechts, luecke } (gg_griff_rein.js torInZaun), or null.
  // von = { x, y, az }: where the gate stands now (a gate that is moved; ohne: its id) – the fence closes behind it first (luecke,
  // gg_griff_rein.js torLuecke), so a gate pushed along its own fence finds one whole piece. Without a place in a line but with a
  // gap to close: { luecke } alone.
  function torOrt(typ, o, x, y, az, ohne = 0, von = null) {
    const T = GBKAT.typ(typ);
    if (!T || !T.tor) return null;
    const w = GBKAT.opts(typ, o || {}).w,
      quer = Math.min(1, Math.max(0.5, meterJePixel([x, y]) * 14));
    let Z = zaunStuecke(ohne),
      best = null;
    const lk = von ? RN.torLuecke({ x: von.x, y: von.y, az: von.az, w }, Z) : null;
    if (lk) Z = Z.filter(z => z.id !== lk.weg).map(z => (z.id === lk.id ? Object.assign({}, z, lk) : z));
    for (const z of Z) {
      const r = RN.torInZaun({ x, y, w, az }, z, [z.min, z.max], { quer });
      if (r && (!best || r.d < best.d)) best = Object.assign(r, { w, zaun: z.id, name: z.name });
    }
    if (best) best.luecke = lk;
    return best || (lk ? { luecke: lk } : null);
  }
  // the fence closes where a gate stood (lk), and makes room where it stands now (tp: shortened, split in two, or gone when it is
  // hardly longer than the gate) – inside one step
  function zaunTeile(tp) {
    const lk = tp.luecke;
    if (lk && dingBau(lk.id)) {
      GBAU.setze(lk.id, { w: lk.w, x: lk.x, y: lk.y });
      if (lk.weg && dingBau(lk.weg)) GBAU.remove(lk.weg);
    }
    const z = tp.zaun ? dingBau(tp.zaun) : null,
      erst = tp.links || tp.rechts;
    if (!z) return;
    if (!erst) return void GBAU.remove(z.id);
    GBAU.setze(z.id, { w: erst.w, x: erst.x, y: erst.y });
    if (tp.links && tp.rechts)
      GBAU.add(z.typ, tp.rechts.x, tp.rechts.y, {
        az: z.az,
        o: Object.assign({}, z.o, { w: tp.rechts.w }),
        genau: true,
      });
  }
  // a new gate set into the line: fence, gate, fence run through – one step of „Rückgängig“
  function torSetze(a, tp) {
    let id = 0;
    einSchritt('Tor im Zaun', () => {
      zaunTeile(tp);
      id = GBAU.add(a.id, tp.x, tp.y, { az: tp.az, o: a.o || {}, genau: true });
    });
    return id;
  }
  // a gate that stands, moved (dragged, or set down from the hand): into a line (tp.zaun), or to a free place (x, y, az) while the
  // fence closes where it stood (tp.luecke) – one step
  function torZiehe(id, tp, x, y, az) {
    let ok = false;
    einSchritt('Tor versetzen', () => {
      zaunTeile(tp);
      ok = !!GBAU.setze(
        id,
        tp.zaun
          ? { x: tp.x, y: tp.y, az: tp.az }
          : (([x, y]) => ({ x, y, az: GBLAGE.azRund(az) }))(GBLAGE.rund(x, y, RN.r1))
      );
    });
    return ok;
  }
  // the measuring tape has the clicks and E while it measures; a camera flight has the wheel and the drags
  const misst = () => !!(window.GGMASSE && window.GGMASSE.misst) || !!document.body.dataset.ggschau; // echt-bauen schau: nothing is taken while one watches or builds
  const fliegt = () => !!(window.GGANSICHT && window.GGANSICHT.fliegt);
  // ---------------- on foot ----------------
  function fuss(a) {
    const st = strahl(HUD.LOCK.on),
      hit = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 80 }),
      yaw = rad(P.yaw),
      z = RN.ziel([P.x, P.y], hit, [Math.sin(yaw), Math.cos(yaw)], { min: S.pflock ? 0.5 : nahGrenze(a), max: 14 });
    // (on foot Alt frees the mouse – a corner is always caught there)
    S.punkt = fange(a, [z.x, z.y], false);
    if (S.pflock) return void zeigeSpanne(a, S.punkt);
    const az = S.dreh != null ? S.dreh : a.art === 'bau' ? RN.azZumGeher([P.x, P.y], [z.x, z.y]) : 0;
    zeige(a, S.punkt[0], S.punkt[1], az);
  }
  // ---------------- Vogelblick (and the plan, for what is staked out): the armed thing follows the pointer ----------------
  function vogel(a) {
    if (!S.maus.auf) return weg();
    const st = strahl(false),
      hit = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 900, st: 1 });
    if (!hit) return weg();
    S.punkt = fange(a, [hit[0], hit[1]], S.maus.alt);
    if (S.pflock) return void zeigeSpanne(a, S.punkt);
    zeige(a, S.punkt[0], S.punkt[1], S.dreh != null ? S.dreh : eigenAz(a));
  }
  // ---------------- staking out: what catches the hand (garten-griff3) ----------------
  // metres on the ground per pixel of the picture at a point of the site
  function meterJePixel(p) {
    const c = cam.position,
      d = Math.hypot(p[0] - c.x, p[1] + c.z, boden(p[0], p[1]) - c.y);
    return (2 * Math.tan((cam.fov * Math.PI) / 360) * d) / Math.max(1, cv.clientHeight || 1);
  }
  const istLinie = typ => {
    const T = GBKAT.typ(typ);
    return !!T && (T.gruppe === 'Hecken und Zäune' || typ === 'mulchweg' || T.pflock === 'linie');
  };
  // the garden's boundary and the corners of the buildings of today, looked up once a second at most (the site is put together anew
  // at every call)
  let GRENZE = { t: -1e9, bd: null, haus: [] };
  function gelaende() {
    const now = performance.now();
    if (now - GRENZE.t > 1000) {
      let bd = null;
      const haus = [];
      try {
        const s = GPLAN.site ? GPLAN.site() : null;
        bd = s && s.boundary && s.boundary.length > 2 ? s.boundary : null;
        for (const b of (s && s.buildings) || []) for (const q of b.foot || []) haus.push([q[0], q[1], 'Hausecke']);
      } catch (e) {}
      GRENZE = { t: now, bd, haus };
    }
    return GRENZE;
  }
  const grenze = () => gelaende().bd;
  // the direction of the boundary's side at p – within three metres of it (a fence runs along the boundary; farther inside the garden
  // the boundary's many short sides would only pull at the hand) –, or null
  function grenzRichtung(p) {
    const bd = grenze();
    let best = null;
    for (let i = 0; bd && i < bd.length; i++) {
      const a = bd[i],
        b = bd[(i + 1) % bd.length],
        ex = b[0] - a[0],
        ey = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))),
        d = Math.hypot(p[0] - a[0] - t * ex, p[1] - a[1] - t * ey);
      if (!best || d < best.d) best = { d, az: RN.richtung(a, b) };
    }
    return best && best.d < 3 ? best.az : null;
  }
  // the points that catch a line's corner: the ends of the lines that stand (a fence goes on where another ends, a brook runs into the
  // pond's piece), the line's own start once it has two pieces (the shape closes), the corners of the boundary and of the buildings
  // of today (a fence from the corner of the house to the boundary)
  function fangPunkte() {
    const L = [],
      pf = S.pflock;
    if (pf && pf.teile.length > 1) L.push([pf.start[0], pf.start[1], 'Anfang']);
    for (const it of GBAU.state.items) {
      if (!istLinie(it.typ)) continue;
      const B = GBAU.built(it);
      if (!B) continue;
      for (const q of RN.enden({ x: it.x, y: it.y, az: it.az, w: B.o.w })) L.push([q[0], q[1], 'Ende']);
    }
    for (const q of grenze() || []) L.push([q[0], q[1], 'Grenzecke']);
    for (const q of gelaende().haus) L.push(q);
    return L;
  }
  // the point the hand gets for p: a line's corners are caught by points and directions (frei: nothing catches – Alt held); everything
  // else stands where the hand asks
  function fange(a, p, frei) {
    const pa = pflockArt(a),
      pf = S.pflock;
    if (pa !== 'linie') {
      S.fang = null;
      return p;
    }
    if (pf && pf.grenz === undefined) pf.grenz = grenzRichtung(pf.a);
    const r = RN.pflockPunkt(p, pf ? pf.a : null, {
      frei,
      punkte: fangPunkte(),
      vor: pf ? pf.vor : null,
      richtungen: pf && pf.grenz != null ? [{ az: pf.grenz, was: 'grenze' }] : [],
      // ten pixels of the picture, at most 60 cm; four degrees
      tolP: Math.min(0.6, Math.max(0.08, meterJePixel(p) * 10)),
      tolW: 4,
    });
    S.fang = r.art ? r : null;
    return r.p;
  }
  // ---------------- staking out: areas, hedges, fences, paths ----------------
  // 'linie' (hedges, fences, the bark path: pieces in a row, a corner at every click), 'flaeche' (an area between two opposite
  // corners) or null (everything else is set at once)
  function pflockArt(a) {
    if (!a || a.art !== 'bau' || a.hand != null) return null;
    const T = GBKAT.typ(a.id);
    if (!T) return null;
    if (T.frei) return null; // natur-wege: a free form is drawn (gg/gg_zeichnen.js)
    if (T.ufer) return null; // natur-bach: it springs to the bank as it is
    if (T.tor) return null; // garten-zaeune (V21e): a gate is set at once
    // (T.pflock, garten-wasser V21f: a pond in any shape and a brook are staked out as lines too)
    if (T.gruppe === 'Hecken und Zäune' || a.id === 'mulchweg' || T.pflock === 'linie') return 'linie';
    return T.fl ? 'flaeche' : null;
  }
  // from the start to p: { x, y, az, o: { w, d } the whole span, st: the pieces to set [{ x, y, az, w, d? }], mass: in words }
  function spanne(a, art, p) {
    const T = GBKAT.typ(a.id),
      f = GBKAT.opts(a.id, a.o || {}),
      A = S.pflock.a;
    if (art === 'linie') {
      // a caught direction is kept exactly (to a hundredth of a degree): square stays square, the line runs through the caught point
      const st = RN.linie(A, p, T.lim.w, S.fang && S.fang.az != null ? { az: S.fang.az } : {});
      if (!st.length) return null;
      const L = st.reduce((sum, q) => sum + q.w, 0),
        e = RN.linienEnde(A, st);
      return {
        x: (A[0] + e[0]) / 2,
        y: (A[1] + e[1]) / 2,
        az: st[0].az,
        o: { w: RN.r1(L), d: f.d },
        st,
        // its length, its pieces, and the corner's angle against the piece before (the first piece: the compass)
        mass:
          RN.de(L) +
          ' m lang' +
          (st.length > 1 ? ' · ' + st.length + ' Stücke' : '') +
          ' · ' +
          RN.winkelText(st[0].az, S.pflock.vor),
      };
    }
    const r = RN.flaeche(A, p, S.dreh != null ? S.dreh : GBLAGE.lies(90), T.lim);
    return { x: r.x, y: r.y, az: r.az, o: { w: r.w, d: r.d }, st: [r], mass: RN.mass(r, { flaeche: true }) };
  }
  function zeigeSpanne(a, p) {
    const sp = spanne(a, S.pflock.art, p);
    if (!sp) return void weg();
    S.ziel = { x: sp.x, y: sp.y, az: sp.az, st: sp.st };
    const ok = GGGEIST.zeige('bau', a.id, {
      x: sp.x,
      y: sp.y,
      az: sp.az,
      o: sp.o,
      spanne: true,
      schild: true,
      mass: sp.mass,
    });
    S.zeigt = S.zeigt || ok;
    if (!ok) S.ziel = null;
  }
  // several changes of the plan as one undo step: the frame's history when it is there, else GBAU's own pile (its later snapshots go)
  function einSchritt(name, fn) {
    const g = rahmen();
    let r;
    if (g && g.verlauf && g.verlauf.gruppe) {
      g.verlauf.gruppe(name, () => {
        r = fn();
      });
      return r;
    }
    let n = 0;
    const off = KERN.on('gbau:schritt', () => n++);
    try {
      r = fn();
    } finally {
      if (off) off();
    }
    const U = GBAU.ui.undo;
    if (n > 1 && Array.isArray(U)) U.splice(Math.max(0, U.length - (n - 1)), n - 1);
    return r;
  }
  // the second click: the area, or the pieces of the line (then the next line starts where this one ended)
  function pflockSetze(a) {
    const z = S.ziel,
      pf = S.pflock,
      flaeche = pf.art === 'flaeche';
    if (!z || !z.st || !z.st.length) return 0;
    const ids = [],
      n0 = S.schritte;
    einSchritt(flaeche ? 'Fläche' : 'Linie', () => {
      for (const q of z.st) {
        const o = Object.assign({}, a.o || {}, { w: q.w });
        if (flaeche) o.d = q.d;
        // garten-griff3: a line's pieces keep their place exactly (GBAU.add rounds to 10 cm otherwise – two pieces then stood up to
        // 14 cm apart: a gap in a fence, a kink in a brook)
        const id = GBAU.add(a.id, q.x, q.y, { az: q.az, o, genau: !flaeche });
        if (id) ids.push(id);
      }
    });
    if (GBAU.ui.sel) GBAU.select(0);
    if (flaeche || !ids.length) {
      if (flaeche) S.pflock = null;
      return ids[0] || 0;
    }
    // the corner is remembered: Rücktaste takes it back
    pf.teile.push({ ids, von: pf.a.slice(), vor: pf.vor, n0, n: S.schritte });
    const zu = S.fang && S.fang.was === 'Anfang';
    pf.a = RN.linienEnde(pf.a, z.st);
    pf.vor = z.st[0].az;
    pf.grenz = undefined;
    pf.t = wann();
    pf.m = [S.maus.x, S.maus.y];
    // back at its own start: the shape is closed, the line is done
    if (zu) S.pflock = null;
    return ids[0];
  }
  // Rücktaste: the last corner goes – its pieces through „Rückgängig“ while that is still this line's own last step (the history stays
  // clean), else they are removed in one step; the line goes on from the corner before. Only the start set: the start goes.
  function eckeZurueck() {
    const pf = S.pflock;
    if (!pf) return false;
    const t = pf.teile.pop();
    if (!t) {
      S.pflock = null;
      markDirty();
      return true;
    }
    const da = () => t.ids.filter(id => dingBau(id));
    if (S.schritte === t.n && da().length) {
      const g = rahmen(),
        v = g && g.verlauf && g.verlauf.zurueck && g.verlauf.vor ? g.verlauf : null;
      if (v) v.zurueck();
      else GBAU.undo();
      if (!da().length) S.schritte = t.n0;
      // (the step taken back was another one's after all: it comes back, the pieces are removed below)
      else if (v) v.vor();
      else GBAU.redo();
    }
    if (da().length)
      einSchritt('Ecke zurück', () => {
        for (const id of da()) GBAU.remove(id);
      });
    pf.a = t.von;
    pf.vor = t.vor;
    pf.grenz = undefined;
    pf.t = 0;
    S.letzte = 'bau';
    markDirty(true);
    return true;
  }
  // Eingabe, a double click: the line is done (what is set stays; the type stays armed for the next line)
  function pflockFertig() {
    if (!S.pflock) return false;
    S.pflock = null;
    markDirty();
    return true;
  }
  // ---------------- turning, setting, ending ----------------
  function drehe(n, step = 15) {
    const a = armiert();
    if (!a || a.art !== 'bau') return false;
    const az0 = S.dreh != null ? S.dreh : S.ziel ? S.ziel.az : eigenAz(a);
    S.dreh = RN.drehe(az0, n, step);
    markDirty();
    return true;
  }
  // a line being staked out: is this click the second of a double click? (at once, and at the same place – with the mouse caught:
  // while the look has not moved on)
  const wann = () => S.klick || performance.now(); // the click's own time while one is being answered
  function doppelt() {
    const pf = S.pflock;
    if (!pf || pf.art !== 'linie' || wann() - pf.t > 450) return false;
    return HUD.LOCK.on
      ? !S.ziel || !S.punkt || Math.hypot(S.punkt[0] - pf.a[0], S.punkt[1] - pf.a[1]) < 0.3
      : Math.hypot(S.maus.x - pf.m[0], S.maus.y - pf.m[1]) < (GGFINGER.an() ? 24 : 8);
  }
  function setze() {
    const a = armiert();
    // a double click ends a line (its second click set a stub of the least length before, or nothing)
    if (a && doppelt()) {
      pflockFertig();
      return 0;
    }
    const z = S.ziel;
    if (!a || !z || S.hand) return 0;
    const pa = pflockArt(a);
    // staking out: the first click marks the start
    if (pa && !S.pflock) {
      if (!S.punkt) return 0;
      S.pflock = {
        a: S.punkt.slice(),
        start: S.punkt.slice(),
        art: pa,
        vor: null,
        teile: [],
        t: wann(),
        m: [S.maus.x, S.maus.y],
      };
      markDirty();
      return 0;
    }
    let id = 0;
    if (pa) {
      id = pflockSetze(a);
      if (id) S.letzte = 'bau';
    } else if (a.art === 'bau') {
      if (GBKAT.typ(a.id)) {
        id =
          z.tor && z.tor.zaun ? torSetze(a, z.tor) : GBAU.add(a.id, z.x, z.y, { az: z.az, o: a.o || {}, stufe: true });
        // armed means placing: nothing stays chosen (R, Entf and the properties belong to the next one)
        if (id && GBAU.ui.sel) GBAU.select(0);
        // garten-griff3: … but what was just set can be taken at once (Vogelblick: a press on it drags it)
        S.neu = id ? { id } : null;
      } else {
        const Vg = vorlage(a.id),
          ids = Vg ? GBAU.addGroup(Vg.id, z.x, z.y, z.az) : [];
        id = ids[0] || 0;
        // a whole group is set once
        if (id) arm(null);
      }
      if (id) S.letzte = 'bau';
    } else if (a.art === 'pflanze') {
      // what is set shall be seen: the planned plants stand in the garden from now on
      if (!GPLAN.state.show) GPLAN.setShow(true);
      const i = GPLAN.add(a.id, z.x, z.y);
      id = i >= 0 ? i + 1 : 0;
      if (id) S.letzte = 'pflanze';
    } else if (a.art === 'gilde' && GPLAN.ready) {
      if (!GPLAN.state.show) GPLAN.setShow(true);
      const n = GPLAN.placeGuild ? GPLAN.placeGuild(a.id, z.x, z.y) : 0;
      id = n > 0 ? n : 0;
      if (id) {
        S.letzte = 'pflanze';
        // a guild is set once (as the frame does)
        arm(null);
      }
    }
    if (id) {
      S.gesetzt++;
      KERN.emit('gg:gesetzt', { art: a.art, id: a.id, x: z.x, y: z.y, az: z.az });
      markDirty(true);
    }
    return id;
  }
  // Q, the right button, Esc: what is in hand goes back
  function ende() {
    if (S.hand) return zurueck();
    if (S.pflock) {
      S.pflock = null;
      markDirty();
      return true;
    }
    if (!armiert()) return false;
    arm(null);
    return true;
  }
  // ---------------- on foot: what stands there is moved by gg/gg_zufuss.js ----------------
  const FUSS = () => window.GGZUFUSS || null;
  const nimm = (c, o) => !!FUSS() && FUSS().nimm(c, o);
  const zurueck = () => !!FUSS() && FUSS().doch(true);
  // the game's action button (E, the button, a tap): while something new is armed it sets it where the preview stands
  const AKT = {
    id: 'gg:griff',
    r: 16,
    get prio() {
      return S.an && !S.hand && armiert() ? 40 : 2;
    },
    label() {
      if (!S.an || S.hand || !zuFuss() || misst()) return null;
      const a = armiert();
      if (!a || !S.ziel) return null;
      if (S.pflock) return S.pflock.art === 'linie' ? 'Stück setzen' : 'Fläche setzen';
      const g = rahmen(),
        nm = a.art === 'gilde' ? (g && g.armName && g.armName()) || 'Gilde' : GGGEIST.S.name || 'Es';
      return nm + (pflockArt(a) ? ': Anfang hier' : ' hier setzen');
    },
    pos() {
      return S.an && !S.hand && armiert() && S.ziel ? [S.ziel.x, S.ziel.y, P.feet + 0.4] : null;
    },
    run() {
      if (S.hand || !armiert()) return;
      jetzt();
      setze();
    },
  };
  // Entf in the Vogelblick: what is chosen goes (a plant in the ground stays – it is cleared in the planner)
  function entferne() {
    const c = gewaehlt(),
      l = lage(c);
    if (!l || l.fest) return false;
    if (c.art === 'bau') GBAU.remove(c.id);
    else GPLAN.remove(c.id);
    S.letzte = c.art;
    S.hover = null;
    markDirty(true);
    return true;
  }
  function nimmZurueck() {
    const pf = () => !!(GPLAN.undo && GPLAN.undo()),
      bau = () => !!GBAU.undo();
    return S.letzte === 'pflanze' ? pf() || bau() : bau() || pf();
  }
  // ---------------- what stands and lies in the garden, for a ray ----------------
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const dingBau = id => GBAU.state.items.find(q => q.id === id) || null;
  const _ray = new THREE.Raycaster();
  // every planned thing and every plant that stands, with the distance at which the ray meets it (null: not met)
  function dinge(st) {
    const out = [],
      g = st.boden;
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it),
        L = GB3D.LIVE.get(it.id);
      if (!B || !L || !L.group.visible) continue;
      const f = B.foot,
        fa = B.facts;
      if (fa.flaeche && !fa.linie)
        // what lies: the ray's point on the ground inside its outline
        out.push({
          art: 'bau',
          id: it.id,
          liegt: true,
          t:
            g && GBREGELN.inP(g, f.form ? GBREGELN.grundriss(it, B) : GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]))
              ? g[3]
              : null, // natur-wege
        });
      else
        out.push({
          art: 'bau',
          id: it.id,
          liegt: false,
          t: RN.strahlKasten(st.o, st.d, {
            x: it.x,
            y: it.y,
            az: it.az,
            r: fa.klein ? [-f.hx, f.hx, -f.hy, f.hy + f.ver] : f.roof,
            z0: L.gz - (fa.linie ? 0.4 : 0),
            z1: L.gz + Math.max(0.3, fa.first || B.o.h || 1),
          }),
        });
    }
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          if (!e.vis || e.age === null) continue;
          const c = M.crown(e.p, M.sizeAt(e.p, e.age, e.seed)),
            gz = boden(e.x, e.y),
            w = Math.max(0.15, c.tr * 2),
            tc = RN.strahlKrone(st.o, st.d, [e.x, e.y, gz + c.zc], Math.max(0.2, c.r), Math.max(0.2, c.a)),
            tt =
              c.zb > 0.2
                ? RN.strahlKasten(st.o, st.d, { x: e.x, y: e.y, az: 0, r: [-w, w, -w, w], z0: gz, z1: gz + c.zb })
                : null;
          out.push({ art: 'pflanze', id: e.i, liegt: false, t: tc == null ? tt : tt == null ? tc : Math.min(tc, tt) });
        }
    } catch (e) {}
    // nothing behind the ground (a thing beyond a rise)
    if (g) for (const q of out) if (q.t != null && !q.liegt && q.t > g[3] + 0.6) q.t = null;
    return out;
  }
  // the planned thing whose surface the ray meets first (its real shape: the table under a pergola, not the pergola's box)
  function exakt(st) {
    const gs = [];
    for (const L of GB3D.LIVE.values()) if (L.group.visible) gs.push(L.group);
    if (!gs.length) return null;
    _ray.set(_o.set(st.o[0], st.o[2], -st.o[1]), _d.set(st.d[0], st.d[2], -st.d[1]));
    _ray.far = st.boden ? st.boden[3] + 0.6 : 900;
    const h = _ray.intersectObjects(gs, true)[0];
    return h && h.object.userData.gbau ? { art: 'bau', id: h.object.userData.gbau, t: h.distance } : null;
  }
  // garten-griff3: a small thing is hard to hit from far above (a rain barrel, a post, a fence seen along its line) – what stands
  // within a few pixels of the pointer is taken too: the nearest edge of its box in the picture → { id, d } or null
  function nahe(weitPx) {
    const Bd = GGGEIST.bild(),
      r = cv.getBoundingClientRect(),
      mx = S.maus.x - r.left,
      my = S.maus.y - r.top,
      pix = (c, z) => RN.punkt(RN.szene(c[0], c[1], z), Bd.V, Bd.P, Bd.W, Bd.H);
    let best = null;
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it),
        L = GB3D.LIVE.get(it.id);
      if (!B || !L || !L.group.visible) continue;
      const f = B.foot,
        fa = B.facts;
      if (fa.flaeche && !fa.linie) continue;
      const C = GBREGELN.corners(it, fa.klein ? [-f.hx, f.hx, -f.hy, f.hy + f.ver] : f.roof),
        z1 = L.gz + Math.max(0.3, fa.first || B.o.h || 1),
        Q = [...C.map(c => pix(c, L.gz)), ...C.map(c => pix(c, z1))];
      if (Q.some(q => !q)) continue;
      for (let i = 0; i < 4; i++)
        for (const [a, b] of [
          [Q[i], Q[(i + 1) % 4]],
          [Q[4 + i], Q[4 + ((i + 1) % 4)]],
          [Q[i], Q[4 + i]],
        ]) {
          const ex = b[0] - a[0],
            ey = b[1] - a[1],
            t = Math.max(0, Math.min(1, ((mx - a[0]) * ex + (my - a[1]) * ey) / (ex * ex + ey * ey || 1))),
            d = Math.hypot(mx - a[0] - t * ex, my - a[1] - t * ey);
          if (d <= weitPx && (!best || d < best.d)) best = { id: it.id, d, gz: L.gz };
        }
    }
    return best;
  }
  // what the pointer would take: { cands: [{ art, id }], p: [x, y, z] the point where the first is met }
  function greife(st, weit = 900) {
    st.boden = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: weit, st: weit > 100 ? 1 : 0.35 });
    const D = dinge(st).filter(q => q.t == null || q.t <= weit),
      ex = exakt(st),
      cands = RN.kandidaten(D, ex && ex.t <= weit ? ex : null);
    // (Vogelblick: nothing that stands is met – what stands beside the pointer, nearer when the pointer is on an area)
    const exD = ex ? D.find(q => RN.gleich(q, ex)) : null;
    if (weit > 100 && S.maus.je && !(exD && !exD.liegt) && !D.some(q => q.t != null && !q.liegt)) {
      const n = nahe(cands.length ? 6 : 12),
        pn = n ? RN.ebene(st.o, st.d, n.gz) : null;
      if (pn) {
        cands.unshift({ art: 'bau', id: n.id });
        return { cands, p: [pn[0], pn[1], n.gz], nah: true };
      }
    }
    if (!cands.length) return { cands, p: null };
    const q = D.find(x => RN.gleich(x, cands[0])),
      t = ex && RN.gleich(ex, cands[0]) ? ex.t : q.t;
    return { cands, p: [st.o[0] + st.d[0] * t, st.o[1] + st.d[1] * t, st.o[2] + st.d[2] * t] };
  }
  // ---------------- what is chosen ----------------
  function gewaehlt() {
    const g = rahmen();
    if (g && 'sel' in g) return g.sel && g.sel.art ? g.sel : null;
    if (GBAU.ui.sel) return { art: 'bau', id: GBAU.ui.sel };
    return GPLAN.ui.sel >= 0 && GPLAN.state.items[GPLAN.ui.sel] ? { art: 'pflanze', id: GPLAN.ui.sel } : null;
  }
  function waehle(c) {
    const g = rahmen();
    if (g && g.waehle) return void g.waehle(c ? c.art : null, c ? c.id : null);
    if ((c && c.art === 'bau' ? c.id : 0) !== GBAU.ui.sel) GBAU.select(c && c.art === 'bau' ? c.id : 0);
    if ((c && c.art === 'pflanze' ? c.id : -1) !== GPLAN.ui.sel) GPLAN.select(c && c.art === 'pflanze' ? c.id : -1);
    markDirty();
  }
  // where a chosen thing is: { x, y, az, B | null (a plant), r: the crown's radius now }
  function lage(c) {
    if (!c) return null;
    if (c.art === 'bau') {
      const it = dingBau(c.id);
      return it ? { x: it.x, y: it.y, az: it.az, B: GBAU.built(it), typ: it.typ, o: it.o } : null;
    }
    // garten-bestand: a building of today – its footprint as the outline; never taken up or removed here (gg/gg_bestand.js moves it)
    // garten-bestand (V20t): a small thing of today the same way ('h:' + its key in the draft)
    if (c.art === 'bestand' || c.art === 'heute') {
      const U = window.GGBEST ? window.GGBEST.umriss(c.art === 'heute' ? 'h:' + c.id : c.id) : null;
      if (!U) return null;
      const a = (U.az * Math.PI) / 180,
        ux = [Math.sin(a), Math.cos(a)],
        vy = [-Math.cos(a), Math.sin(a)],
        poly = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => [
          U.x + (ux[0] * U.w * i + vy[0] * U.d * j) / 2,
          U.y + (ux[1] * U.w * i + vy[1] * U.d * j) / 2,
        ]);
      return { x: U.x, y: U.y, az: 0, B: null, r: 0, poly, fest: true };
    }
    // garten-richtig (V20v): a tree of today – the ring round its trunk that takes it (gg/gg_bestand.js moves it)
    if (c.art === 'baum') {
      const R = window.GBBEST && window.GBBEST.rechtecke ? window.GBBEST.rechtecke('b:' + c.id)[0] : null;
      return R && !window.GBBEST.baumWeg(c.id) ? { x: R.c[0], y: R.c[1], az: 0, B: null, r: R.hx, fest: true } : null;
    }
    if (c.art !== 'pflanze') return null;
    const it = GPLAN.state.items[c.id],
      p = it && GPLAN.data.db.byId.get(it.id);
    if (!p) return null;
    const age = GPLAN.ageNow(it, p),
      s = M.sizeAt(p, age === null ? 0 : age, M.seedOf(it));
    return {
      x: it.x,
      y: it.y,
      az: 0,
      B: null,
      r: Math.max(0.3, s.w / 2),
      h: s.h,
      pid: it.id,
      fest: it.st === 'gepflanzt' || !!it.sch,
    };
  }
  // ---------------- a thing moved and turned in one step: one undo ----------------
  function verschiebe(id, x, y, az) {
    if (GBAU.moveTo) return GBAU.moveTo(id, x, y, az);
    // V20m: several values in one undo step
    if (GBAU.setze) {
      const it = dingBau(id),
        v = {};
      if (!it) return false;
      // (lage: the steps run along the garden – both together)
      const q = GBLAGE.rund(Number.isFinite(x) ? x : it.x, Number.isFinite(y) ? y : it.y, RN.r1),
        w = Number.isFinite(az) ? GBLAGE.azRund(az) : it.az;
      if (Number.isFinite(x) && (GBLAGE.an ? Math.abs(q[0] - it.x) > 1e-4 : q[0] !== it.x)) v.x = q[0];
      if (Number.isFinite(y) && (GBLAGE.an ? Math.abs(q[1] - it.y) > 1e-4 : q[1] !== it.y)) v.y = q[1];
      if (GBLAGE.an && (v.x != null || v.y != null)) [v.x, v.y] = q;
      if (Number.isFinite(az) && (GBLAGE.an ? Math.abs(w - it.az) > 1e-4 : w !== it.az)) v.az = w;
      return Object.keys(v).length ? !!GBAU.setze(id, v) : false;
    }
    // until GBAU has moveTo: its setOpt takes one undo step per value – together one step (einSchritt)
    const it = dingBau(id);
    if (!it) return false;
    const L = [
      ['x', x],
      ['y', y],
      ['az', az],
    ].filter(([k, v]) => Number.isFinite(v) && (k === 'az' ? RN.norm(Math.round(v)) : RN.r1(v)) !== it[k]);
    if (!L.length) return false;
    einSchritt('Verschieben', () => {
      for (const [k, v] of L) GBAU.setOpt(id, k, v);
    });
    return true;
  }
  function pflanzeNach(i, x, y) {
    if (GPLAN.moveTo) return GPLAN.moveTo(i, x, y);
    // until the planner has moveTo: its own „Ausgewählte hierher“ puts the chosen plant 2.2 m before the walker – who is thought
    // there for the length of this call (one undo step of the planner's own)
    const keep = [P.x, P.y, P.yaw];
    let ok = false;
    try {
      GPLAN.select(i);
      P.x = x;
      P.y = y - 2.2;
      P.yaw = 0;
      ok = !!GPLAN.moveHere();
    } finally {
      P.x = keep[0];
      P.y = keep[1];
      P.yaw = keep[2];
    }
    return ok;
  }
  // a thing back where it stands in the plan (a drag given up, or one that ended where it began): the group and its doors
  function stelleZurueck(id) {
    const it = dingBau(id),
      inf = it && GB3D.info(id);
    if (!inf) return;
    GB3D.move(id, it.x, it.y, it.az);
    const L = GB3D.LIVE.get(id);
    if (L) L.group.visible = true;
    for (const k of inf.doors) if (DOORS[k]) DOORS[k].group.visible = true;
    markDirty(true);
  }
  // ---------------- Vogelblick: choosing, dragging, the ring ----------------
  // nur: only this thing is taken (the one set last, while its type is still armed – garten-griff3)
  function zugAb(e, nur) {
    const fin = finger(e),
      st = strahl(false),
      sel = nur ? null : gewaehlt(),
      L = sel && sel.art === 'bau' ? lage(sel) : null;
    // the ring's knob of what is chosen: turning
    if (L && S.knopf && Math.hypot(e.clientX - S.knopf[0], e.clientY - S.knopf[1]) < (fin ? 26 : 16)) {
      S.zug = { wie: 'dreh', ding: sel, x: L.x, y: L.y, az: L.az, az0: L.az, z: boden(L.x, L.y), bewegt: false };
      return true;
    }
    // the cross of a large one: taken there it moves, and nowhere else
    const K = !nur && S.kreuz,
      amKreuz = !!K && Math.hypot(e.clientX - K[0], e.clientY - K[1]) < (fin ? 30 : 20);
    if (K && !amKreuz) return false;
    const lk = amKreuz ? lage(sel) : null,
      pk = lk && RN.ebene(st.o, st.d, boden(lk.x, lk.y)),
      G = amKreuz ? { cands: pk ? [sel] : [], p: pk && [pk[0], pk[1], boden(lk.x, lk.y)] } : greife(st);
    if (!G.cands.length) return false;
    // what is chosen is dragged, nothing else: things would be shoved about whenever one only wants to look round
    const c = nur ? G.cands[0] : G.cands.find(q => RN.gleich(q, sel)),
      l = c && lage(c);
    if (!l || (nur && !RN.gleich(c, nur)) || l.fest) return false;
    S.zug = {
      wie: 'zieh',
      ding: c,
      cands: G.cands,
      vorher: sel,
      px: e.clientX,
      py: e.clientY,
      // the level plane through the point that was grasped: it stays under the pointer
      z: G.p[2],
      dx: l.x - G.p[0],
      dy: l.y - G.p[1],
      x: l.x,
      y: l.y,
      az: l.az,
      fest: !!l.fest,
      bewegt: false,
      arm: !!nur,
      kreuz: amKreuz,
      // garten-griff3: the whole line – the others go along by what this one moves (mx, my)
      mit: c.art === 'bau' && !nur ? linieMit(c.id) : null,
      x0: l.x,
      y0: l.y,
      mx: 0,
      my: 0,
    };
    return true;
  }
  function zugLauf(e) {
    const g = S.zug,
      st = strahl(false);
    if (g.wie === 'dreh') {
      const p = RN.ebene(st.o, st.d, g.z);
      if (!p) return;
      let az = RN.azAus([g.x, g.y], p, e.shiftKey);
      // the measures know the directions of the neighbours (parallel to the house, the boundary): those first, unless Alt
      const mz = window.GGMASSE,
        l = !e.shiftKey && mz && mz.rasteWinkel && g.ding.art === 'bau' ? dingBau(g.ding.id) : null;
      if (l)
        try {
          const r = mz.rasteWinkel(l, RN.azAus([g.x, g.y], p, true), { frei: e.altKey });
          if (r && r.art && Number.isFinite(r.az)) az = GBLAGE.azRund(r.az);
        } catch (er) {}
      if (az === g.az && g.bewegt) return;
      g.az = az;
      g.bewegt = true;
    } else {
      if (!g.bewegt && Math.hypot(e.clientX - g.px, e.clientY - g.py) < 5) return;
      const p = RN.ebene(st.o, st.d, g.z);
      if (!p) return;
      // garten-griff3: the whole line moves in steps of 10 cm (Alt: 1 cm) – no snapping of one piece pulls the others
      if (g.mit) {
        const k = e.altKey ? 100 : 10,
          [mx, my] = GBLAGE.schub(p[0] + g.dx - g.x0, p[1] + g.dy - g.y0, v => Math.round(v * k) / k);
        if (mx === g.mx && my === g.my && g.bewegt) return;
        g.mx = mx;
        g.my = my;
        g.x = g.x0 + mx;
        g.y = g.y0 + my;
        g.bewegt = true;
        for (const q of g.mit) GB3D.move(q.id, q.x + mx, q.y + my, q.az);
        GB3D.move(g.ding.id, g.x, g.y, g.az);
        GBAU.ui.drag = { id: g.ding.id, moved: true, griff: true };
        KERN.emit('gbau:zieht', { id: g.ding.id, x: g.x, y: g.y, az: g.az, ende: false });
        return void markDirty();
      }
      const l = lage(g.ding),
        [x, y, azWand, an] = ort(
          g.ding.art === 'bau' ? { art: 'bau', id: l.typ, o: g.o0 || l.o } : { art: 'pflanze' },
          p[0] + g.dx,
          p[1] + g.dy,
          g.az,
          g.ding.art === 'bau' ? g.ding.id : 0,
          !!e.altKey
        );
      // (garten-griff3: the fence line a gate is held over – let go there, it takes its place in it)
      g.tor = g.ding.art === 'bau' ? S.torIn : null;
      if (x === g.x && y === g.y && g.bewegt && (azWand == null || azWand === g.az)) return;
      g.x = x;
      g.y = y;
      if (azWand != null) g.az = azWand; // garten-anbau (V20x)
      g.bewegt = true;
      if (g.ding.art === 'bau') umform(g, l.typ, an);
    }
    if (g.ding.art === 'bau') {
      GB3D.move(g.ding.id, g.x, g.y, g.az);
      // others follow a drag (the place finder, the measures): the mode's own mark and the event the plan's drag gives
      GBAU.ui.drag = { id: g.ding.id, moved: true, griff: true };
      KERN.emit('gbau:zieht', { id: g.ding.id, x: g.x, y: g.y, az: g.az, ende: false });
    }
    markDirty();
  }
  // echt-bauen passung: a canopy or a room dragged from wall to wall takes the shape that fits there under way – never the one of the last
  // wall through the roof of the next (built anew only when its shape changes; the plan gets it when the drag ends)
  function umform(g, typ, an) {
    const T = GBKAT.typ(typ),
      it = T && T.anbau ? dingBau(g.ding.id) : null;
    if (!it) return;
    const o = passform({ art: 'bau', id: typ, o: g.o0 || it.o }, an),
      k = JSON.stringify(o);
    if (k === g.ok) return;
    g.ok = k;
    if (!g.o0) g.o0 = it.o;
    it.o = o;
    GB3D.sync(GBAU.state.items);
  }
  function zugEnde(e, abbruch) {
    const g = S.zug;
    S.zug = null;
    if (!g) return;
    rasteAus();
    const bau = g.ding.art === 'bau';
    if (bau && GBAU.ui.drag && GBAU.ui.drag.griff) GBAU.ui.drag = null;
    if (!g.bewegt) {
      // garten-griff3: a click on the thing just set, its type still armed: nothing is set onto it – it is chosen, the type let go
      if (g.arm) {
        if (!abbruch) {
          arm(null);
          waehle(g.ding);
        }
        return;
      }
      // a click: on what was chosen already it takes the next thing behind it
      if (!abbruch && g.wie === 'zieh' && RN.gleich(g.vorher, g.ding) && g.cands.length > 1)
        waehle(RN.amKlick(g.cands, g.vorher));
      return;
    }
    // (echt-bauen passung: into the plan goes the thing as it was, moved – one step of „Rückgängig“; it is fitted there anew)
    if (g.o0 && dingBau(g.ding.id)) dingBau(g.ding.id).o = g.o0;
    let ok = false;
    if (!abbruch) {
      if (bau && g.mit) ok = linieSetze(g);
      else if (bau) ok = g.tor ? torZiehe(g.ding.id, g.tor, g.x, g.y, g.az) : verschiebe(g.ding.id, g.x, g.y, g.az);
      else ok = pflanzeNach(g.ding.id, g.x, g.y);
      if (ok) S.letzte = bau ? 'bau' : 'pflanze';
    }
    if (bau) {
      if (!ok && g.o0) GB3D.sync(GBAU.state.items);
      if (!ok) stelleZurueck(g.ding.id);
      if (!ok && g.mit) for (const q of g.mit) stelleZurueck(q.id);
      KERN.emit('gbau:zieht', { id: g.ding.id, x: g.x, y: g.y, az: g.az, ende: true });
    }
    markDirty(true);
  }
  // the pointer rests over a thing: what a click would take
  function schwebe() {
    const now = performance.now(),
      k = [S.maus.auf && !S.ab, S.maus.x, S.maus.y, P.az, P.el, P.r, P.tgt, GBAU.state.items.length].join();
    // only when the pointer or the camera moved, and not more often than a ray's work is worth
    if (k === S.hoverK || now - S.hoverT < 70) return;
    S.hoverT = now;
    S.hoverK = k;
    const h = S.maus.auf && !S.ab ? greife(strahl(false)).cands[0] || null : null;
    if (!RN.gleich(h, S.hover) && (h || S.hover)) S.hover = h;
    S.maus.amKnopf = !!(S.maus.auf && S.knopf && Math.hypot(S.maus.x - S.knopf[0], S.maus.y - S.knopf[1]) < 16);
    S.maus.amKreuz = !!(S.maus.auf && S.kreuz && Math.hypot(S.maus.x - S.kreuz[0], S.maus.y - S.kreuz[1]) < 20);
  }
  // ---------------- over the picture: what is chosen, its ring and knob, what the pointer is over ----------------
  let Z = null;
  function zeichen() {
    if (Z && Z.g.isConnected) return Z;
    const svg = GGGEIST.seite().svg,
      g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('data-g', 'griff');
    g.innerHTML =
      '<path class="gg-griff-hv"/><path class="gg-griff-u"/><path class="gg-griff-s"/><path class="gg-griff-u gg-griff-ru"/><path class="gg-griff-r"/>' +
      '<g class="gg-griff-k" hidden=""><circle r="11"/><path d="M4.6,-2.6A5.3,5.3 0 1 0 5.2,1.2M5.3,-5.6V-2.3H2"/></g>' +
      '<g class="gg-griff-x" hidden=""><circle r="16"/><path d="M-9,0H9M0,-9V9M-6,-3L-9,0L-6,3M6,-3L9,0L6,3M-3,-6L0,-9L3,-6M-3,6L0,9L3,6"/></g>';
    svg.appendChild(g);
    const q = c => g.querySelector(c);
    Z = {
      g,
      hv: q('.gg-griff-hv'),
      su: q('.gg-griff-u'),
      s: q('.gg-griff-s'),
      ru: q('.gg-griff-ru'),
      r: q('.gg-griff-r'),
      k: q('.gg-griff-k'),
      x: q('.gg-griff-x'),
      last: {},
    };
    return Z;
  }
  // the outline of a thing on the ground, as a path in the picture
  function umriss(l, Bd) {
    if (!l) return '';
    if (l.poly) return GGGEIST.spur(l.poly, Bd, null); // garten-bestand
    if (!l.B) return GGGEIST.spur(RN.kreis(l.x, l.y, l.r, 32), Bd);
    if (l.B.foot.form) return GGGEIST.spur(GBREGELN.grundriss(l, l.B), Bd, null); // natur-wege: a free form's own outline
    const f = l.B.foot;
    return GGGEIST.spur(
      GBREGELN.corners(l, [-f.hx, f.hx, -f.hy, f.hy + f.ver]),
      Bd,
      l.B.facts.flaeche ? null : boden(l.x, l.y)
    );
  }
  // an: the Vogelblick's marks (on foot: gg/gg_zufuss.js)
  function maleGriff(an) {
    if (!an && !Z) return;
    const z = zeichen(),
      put = (el, k, v) => {
        if (z.last[k] === v) return;
        z.last[k] = v;
        el.setAttribute('d', v);
      };
    let hv = '',
      su = '',
      ru = '',
      kn = null,
      kx = null;
    if (an) {
      const Bd = GGGEIST.bild(),
        g = S.zug,
        // (garten-griff3: while a type is armed, the thing set last under the pointer – its outline, no ring)
        neu = !g && S.neu && armiert() ? { art: 'bau', id: S.neu.id } : null,
        sel = g ? g.ding : neu || gewaehlt();
      let l = lage(sel);
      if (l && g && g.bewegt) l = Object.assign({}, l, { x: g.x, y: g.y, az: g.az });
      if (S.hover && !g && !RN.gleich(S.hover, sel)) hv = umriss(lage(S.hover), Bd);
      su = umriss(l, Bd);
      // garten-griff3: the whole line – every piece's outline (where it is being dragged to), no ring (it is not turned as a whole)
      const ganz = !neu && sel && sel.art === 'bau' ? linieAn() : null;
      if (ganz && l)
        su = ganz
          .map(id => {
            const q = lage({ art: 'bau', id }),
              m = g && g.mit && g.bewegt && id !== g.ding.id;
            return id === sel.id
              ? umriss(l, Bd)
              : umriss(m && q ? Object.assign({}, q, { x: q.x + g.mx, y: q.y + g.my }) : q, Bd);
          })
          .join('');
      if (l && l.B && !neu && !ganz && !(g && g.arm)) {
        // the ring that turns it and its knob before the front
        // (for a finger at least so wide that the knob does not lie on the thing itself, however far away one is)
        const R = RN.ring(l, l.B.foot, GGFINGER.an() ? Math.max(1, 56 * meterJePixel([l.x, l.y])) : 1),
          zz = l.B.facts.flaeche ? null : boden(l.x, l.y);
        ru = GGGEIST.spur(RN.kreis(R.x, R.y, R.r, 56), Bd, zz);
        kn = RN.punkt(RN.szene(R.knopf[0], R.knopf[1], boden(R.knopf[0], R.knopf[1]) + 0.05), Bd.V, Bd.P, Bd.W, Bd.H);
      }
      if (l && !neu && !(g && (g.wie === 'dreh' || !g.kreuz))) kx = kreuzVon(l, Bd, !!g);
    }
    put(z.hv, 'hv', hv);
    put(z.su, 'su', su);
    put(z.s, 's', su);
    put(z.ru, 'ru', ru);
    put(z.r, 'r', ru);
    const ort = (el, k, p) => {
      const t = p ? `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})` : '';
      if (z.last[k] === t) return;
      z.last[k] = t;
      el.toggleAttribute('hidden', !p);
      if (p) el.setAttribute('transform', t);
    };
    ort(z.k, 'k', kn);
    ort(z.x, 'x', kx);
    // the knob's place on the page (the pointer's coordinates), and the cross's
    const r = kn || kx ? cv.getBoundingClientRect() : null;
    S.knopf = kn ? [r.left + kn[0], r.top + kn[1]] : null;
    S.kreuz = kx ? [r.left + kx[0], r.top + kx[1]] : null;
  }
  // ---------------- a large one ----------------
  // What takes up a good part of the picture cannot be its own handle: whoever looks round it would shove it about. Where its cross lies in the picture, or null: small enough
  const GROSS = 0.085;
  let KR = { k: '', v: null };
  function kreuzVon(l, Bd, zieht) {
    if (!l || l.fest || (!l.B && !l.r)) return null;
    const F = GGGEIST.raum(Bd.W, Bd.H),
      k = [l.x, l.y, l.az, l.typ || l.pid, l.B ? l.B.facts.first : l.h, P.az, P.el, P.r, P.tgt, Bd.W, Bd.H, F, !!zieht].join(); // prettier-ignore
    if (KR.k === k) return KR.v;
    const f = l.B && l.B.foot,
      flach = !!f && (!!f.form || !!l.B.facts.flaeche),
      E = !f ? RN.kreis(l.x, l.y, l.r, 12) : f.form ? GBREGELN.grundriss(l, l.B) : GBREGELN.corners(l, [-f.hx, f.hx, -f.hy, f.hy + f.ver]), // prettier-ignore
      hoch = flach ? 0 : (l.B ? l.B.facts.first : l.h) || 0,
      bild = z =>
        RN.insBild(
          E.map(p => RN.szene(p[0], p[1], boden(p[0], p[1]) + z)),
          Bd.V,
          Bd.P,
          Bd.W,
          Bd.H
        ),
      Q = flach ? bild(0.05) : RN.huelle(bild(0).concat(bild(hoch))),
      m = Q.length > 2 ? RN.mitteIm(Q, F) : null;
    // (once it is being dragged by its cross it keeps it, and there is none while it is dragged itself)
    KR = { k, v: m && (zieht || m.anteil > (S.kreuz ? GROSS * 0.85 : GROSS)) ? [m.x, m.y] : null };
    return KR.v;
  }
  // ---------------- garten-griff3: staking – the corners set so far, and what has caught the hand ----------------
  let ZP = null;
  function malePflock(a) {
    const pf = a ? S.pflock : null,
      f = a && S.fang && S.zeigt ? S.fang : null;
    if (!pf && !f && !ZP) return;
    if (!ZP || !ZP.g.isConnected) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('data-g', 'pflock');
      g.innerHTML =
        '<path class="gg-griff-fuehr"/><path class="gg-griff-eu"/><path class="gg-griff-ecken"/><path class="gg-griff-fang"/>';
      GGGEIST.seite().svg.appendChild(g);
      ZP = { g, fuehr: g.children[0], eu: g.children[1], ecken: g.children[2], fang: g.children[3], last: {} };
    }
    const Bd = GGGEIST.bild(),
      pix = q => RN.punkt(RN.szene(q[0], q[1], boden(q[0], q[1]) + 0.06), Bd.V, Bd.P, Bd.W, Bd.H),
      ring = (c, r) =>
        `M${(c[0] - r).toFixed(1)},${c[1].toFixed(1)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;
    let ecken = '',
      fuehr = '',
      fang = '';
    if (pf) {
      // the line's start, every corner set, the corner the piece in hand starts at
      const L = pf.art === 'linie' ? [pf.start, ...pf.teile.slice(1).map(t => t.von), pf.a] : [pf.a];
      L.forEach((q, i) => {
        if (i && Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) < 0.02) return;
        const c = pix(q);
        if (c) ecken += ring(c, 4.5);
      });
    }
    if (f && S.punkt) {
      const c = pix(S.punkt);
      if (f.art === 'punkt' && c) fang = ring(c, 8);
      else if (f.art === 'winkel' && pf) {
        // the direction that caught: a thin line from the corner through the hand's point and a little beyond
        const r = (f.az * Math.PI) / 180,
          L = Math.hypot(S.punkt[0] - pf.a[0], S.punkt[1] - pf.a[1]) + 2.5;
        fuehr = GGGEIST.spur([pf.a, [pf.a[0] + Math.sin(r) * L, pf.a[1] + Math.cos(r) * L]], Bd, null).replace(
          /Z$/,
          ''
        );
      }
    }
    const put = (el, k, v) => {
      if (ZP.last[k] === v) return;
      ZP.last[k] = v;
      el.setAttribute('d', v);
    };
    put(ZP.fuehr, 'fuehr', fuehr);
    put(ZP.eu, 'eu', ecken);
    put(ZP.ecken, 'ecken', ecken);
    put(ZP.fang, 'fang', fang);
  }
  // ---------------- garten-griff3: the pointer's arrow says what a press would do ----------------
  // crosshair: a click sets what is armed · pointer: a click chooses the thing under it · grab: a press takes it (it is chosen) · grabbing: it is
  // being dragged or turned
  function zeigerArt(a) {
    if (misst()) return '';
    const g = S.zug;
    if (g) return 'grabbing';
    if (P.mode === 'top') return '';
    if (a) return zuFuss() ? '' : S.maus.ueberNeu ? 'grab' : 'crosshair';
    if (P.mode !== 'orbit') return '';
    // (over a handle of the chosen thing the measures show their own arrow – on the stage, below the picture's own)
    if (window.GGMASSE && window.GGMASSE.amGriff) return '';
    if (S.maus.amKnopf || S.maus.amKreuz) return 'grab';
    if (!S.hover) return '';
    const l = lage(S.hover);
    if (!l || !l.fest) return !S.kreuz && RN.gleich(S.hover, gewaehlt()) ? 'grab' : 'pointer';
    // (what stands today is dragged at once while „Verschieben“ is on for it – gg/gg_bestand.js)
    const B = window.GGBEST && window.GGBEST.S ? window.GGBEST.S.an : null,
      k = S.hover.art === 'heute' ? 'h:' + S.hover.id : S.hover.art === 'baum' ? 'b:' + S.hover.id : S.hover.id;
    return B != null && String(B) === String(k) ? 'grab' : 'pointer';
  }
  // v27-ferne: a tree chosen that can only be taken out (a shrub the map's growth has strewn)
  const nurWeg = () => {
    const c = gewaehlt();
    return !!c && c.art === 'baum' && !!window.GBBEST && window.GBBEST.fest('b:' + c.id);
  };
  function zeiger(a) {
    const c = zeigerArt(a);
    if (c === S.zeiger) return;
    S.zeiger = c;
    cv.style.cursor = c;
  }
  // ---------------- the mouse ----------------
  const fein = window.matchMedia ? matchMedia('(pointer: fine)') : { matches: true };
  // would this click into the picture catch the mouse (game/hud.js canLock)? Then it only catches it and sets nothing.
  const wirdFangen = () =>
    !!(
      HUD.LOCK.want &&
      fein.matches &&
      !COARSE &&
      !HUD.open &&
      !HUD.invOpen &&
      !HUD.panelOpen() &&
      HUD.LOCK.fail < 3 &&
      cv.requestPointerLock &&
      !window.FREEZE
    );
  // (natur-geniessen: while one enjoys the garden nothing is taken up, outlined or set)
  const zuFuss = () => P.mode === 'walk' && !PLAN.on && !PLAY.seated() && !(window.GGGENUSS && window.GGGENUSS.an);
  // (a finger: gg/gg_finger.js. One finger turns the view, two move it; a tap is the click. It rests nowhere, so there is no preview under it and nothing it is over;
  // on foot the preview stands where one looks, and a tap anywhere sets it there)
  const finger = e => !!e.pointerType && e.pointerType !== 'mouse';
  function onMove(e) {
    S.maus.auf = e.target === cv && (!finger(e) || !!S.zug);
    if ((S.maus.auf || S.zug) && !HUD.LOCK.on) {
      // garten-tempo (V20u): a new frame only where the picture changes with the pointer – a preview following it, a thing dragged.
      // (The pointer wandering over the Vogelblick asked for a full frame with every move; its marks are drawn over the picture.)
      if ((S.maus.x !== e.clientX || S.maus.y !== e.clientY) && (S.zug || armiert())) markDirty();
      S.maus.x = e.clientX;
      S.maus.y = e.clientY;
      S.maus.je = true;
      S.maus.alt = !!e.altKey;
    }
    if (S.zug) {
      // the button was let go where the page did not hear it
      if (e.buttons === 0) return void zugEnde(e, false);
      applyCam();
      zugLauf(e);
    }
  }
  // the place for this very moment (a click may come before the tick has seen the last move of the look or the pointer)
  function jetzt() {
    const a = armiert();
    if (!a) return;
    applyCam();
    if (zuFuss()) fuss(a);
    else if (P.mode === 'orbit' || (P.mode === 'top' && pflockArt(a))) vogel(a);
  }
  // garten-griff3: the plan hands a tap over (gbau/gb_modus.js HOOK.tap) – what is staked out is staked there as in the other views
  function planKlick(e) {
    const a = S.an && P.mode === 'top' ? armiert() : null;
    if (!a || !pflockArt(a) || misst()) return false;
    S.maus.x = e.clientX;
    S.maus.y = e.clientY;
    S.maus.auf = S.maus.je = true;
    S.maus.alt = !!e.altKey;
    jetzt();
    setze();
    return true;
  }
  // while a type is armed in the Vogelblick: is the pointer over the thing set last? (as often as a ray's work is worth)
  function ueberNeu() {
    if (!S.neu || P.mode !== 'orbit' || !S.maus.auf) return (S.maus.ueberNeu = false);
    const now = performance.now(),
      k = [S.maus.x, S.maus.y, P.az, P.el, P.r, P.tgt, S.neu.id, 'neu'].join();
    if (k === S.hoverK || now - S.hoverT < 70) return !!S.maus.ueberNeu;
    S.hoverT = now;
    S.hoverK = k;
    return (S.maus.ueberNeu = RN.gleich(greife(strahl(false)).cands[0], { art: 'bau', id: S.neu.id }));
  }
  // while a thing is dragged: its outline in the colour of the place, and the label
  function zeigeZug() {
    const g = S.zug,
      l = g && g.bewegt ? lage(g.ding) : null;
    if (l && l.B)
      S.zeigt =
        GGGEIST.zeige('bau', l.typ, {
          x: g.x,
          y: g.y,
          az: g.az,
          o: l.o,
          ohne: g.ding.id,
          schild: true,
          rand: true,
          mass: g.tor && g.tor.zaun ? schildTor(g.tor) : undefined,
        }) || S.zeigt;
    else if (l) S.zeigt = GGGEIST.zeige('pflanze', l.pid, { x: g.x, y: g.y, schild: true }) || S.zeigt;
    else weg();
  }
  function onDown(e) {
    if (S.hand) return; // V65: gg/gg_zufuss.js
    const fin = finger(e);
    if (fin && !GGFINGER.tippt(e)) return;
    S.ab = null;
    if (misst() || fliegt()) return;
    // V20q: while a building is furnished, its things and its floor are furnishing's (gg/gg_einrichten.js)
    if (window.GGEINR && GGEINR.faengt && GGEINR.faengt(e)) return;
    if (window.GGFREI && GGFREI.faengt()) return; // echt-bauen baukasten: a building open in the kit – the pointer is the kit's
    if (window.GGZEICHNEN && GGZEICHNEN.faengt(e)) return; // natur-wege: a free form is being drawn, or one of its points is under the pointer
    if (window.GGSZENEN && GGSZENEN.faengt()) return; // natur-szenen: a ready-made corner is held – the pointer is its
    if (GBAU.geprobt) return; // v43-vor: a proposal is only looked at – the pointer is the camera's
    if (!armiert()) {
      // Vogelblick: a thing under the pointer is taken (chosen, and dragged if the pointer moves); free ground is the camera's
      if (P.mode !== 'orbit' || e.target !== cv || e.button !== 0) return;
      S.maus.x = e.clientX;
      S.maus.y = e.clientY;
      S.maus.auf = S.maus.je = true;
      applyCam();
      // garten-griff3: a handle of the chosen thing under the pointer is the measures' (gg/gg_masse.js: its size, not its place)
      if (window.GGMASSE && window.GGMASSE.nimmt && window.GGMASSE.nimmt(e)) return;
      if (zugAb(e)) {
        e.stopPropagation();
        e.preventDefault();
        // the drag goes on when the pointer leaves the picture
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (er) {}
      } else {
        // the camera's. What the press lay on says later whether somebody wanted to move it (sagEs)
        const c = greife(strahl(false)).cands[0] || null,
          l = c && !RN.gleich(c, gewaehlt()) ? lage(c) : null;
        S.ab = { x: e.clientX, y: e.clientY, t: e.timeStamp, b: 0, tipp: true, auf: l && !l.fest && !(l.B && l.B.facts.flaeche) ? c : null }; // prettier-ignore
      }
      return;
    }
    if (zuFuss()) {
      if (HUD.LOCK.on) {
        // the mouse is caught: the click sets the thing and nothing else (the game would act on what is in the middle)
        e.stopPropagation();
        e.preventDefault();
        if (e.button === 0) {
          jetzt();
          klick(e);
        } else if (e.button === 2) ende();
        return;
      }
      if (e.target !== cv || (e.button !== 0 && e.button !== 2)) return;
      S.ab = { x: e.clientX, y: e.clientY, t: e.timeStamp, b: e.button, fang: e.button === 0 && wirdFangen() };
    } else if (P.mode === 'orbit') {
      if (e.target !== cv || (e.button !== 0 && e.button !== 2)) return;
      // garten-griff3: the thing set last can be taken at once – a press on it drags it (a click on it chooses it)
      if (e.button === 0 && S.neu) {
        S.maus.x = e.clientX;
        S.maus.y = e.clientY;
        S.maus.auf = S.maus.je = true;
        applyCam();
        if (zugAb(e, { art: 'bau', id: S.neu.id })) {
          e.stopPropagation();
          e.preventDefault();
          try {
            cv.setPointerCapture(e.pointerId);
          } catch (er) {}
          return;
        }
      }
      S.ab = { x: e.clientX, y: e.clientY, t: e.timeStamp, b: e.button, fang: false };
    }
  }
  function onUp(e) {
    if (S.hand) return void (S.ab = null);
    const fin = finger(e);
    if (S.zug) {
      e.stopPropagation();
      zugEnde(e, false);
      if (fin) S.maus.auf = false;
      return;
    }
    const d = S.ab;
    S.ab = null;
    if (!d || misst() || (fin && GGFINGER.mehr)) return;
    // a click, not a drag (dragging turns the view). How long: by the events' own time – while a slow machine draws, both wait for their turn, and measured at
    // their turn a short click was a long one and did nothing
    const weit = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (d.auf && weit > 24) sagEs(fin);
    if (weit > 6 || e.timeStamp - d.t > 700) return;
    // a click chooses what lies under it, on free ground it lets go. Once more on what is chosen: the next one behind it (a finger means what it sees)
    if (d.tipp) {
      if (P.mode !== 'orbit') return;
      S.maus.x = e.clientX;
      S.maus.y = e.clientY;
      S.maus.auf = S.maus.je = true;
      applyCam();
      const G = greife(strahl(false)).cands,
        sel = gewaehlt(),
        c = !fin && sel && G.length > 1 && RN.gleich(G[0], sel) ? RN.amKlick(G, sel) : G[0] || null;
      if (fin) S.maus.auf = false;
      if (c || sel) waehle(c);
      return;
    }
    if (!armiert()) return;
    const walk = zuFuss();
    if (!walk && P.mode !== 'orbit') return;
    if (d.b === 2) {
      S.kontext = performance.now();
      ende();
      return;
    }
    if (d.fang) return;
    // on foot the game's own click would act on a door or a thing here (game/input.js clickPick): it does not get this one – and is
    // told that the pointer is up
    if (walk) {
      e.stopPropagation();
      try {
        cv.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));
      } catch (er) {}
      S.geschont++;
    }
    S.maus.x = e.clientX;
    S.maus.y = e.clientY;
    S.maus.auf = S.maus.je = true;
    if (fin && walk) S.maus.auf = false;
    jetzt();
    klick(e);
    if (fin) S.maus.auf = false;
  }
  // pulled at something that was not chosen: the view has turned. Said twice, then one knows it
  function sagEs(fin) {
    if (S.gesagt > 1 || gewaehlt()) return;
    S.gesagt++;
    toast(fin ? 'So verschiebst du etwas: erst antippen, dann ziehen.' : 'So verschiebst du etwas: erst anklicken, dann ziehen.', 7000); // prettier-ignore
  }
  // a second finger came down: the drag of the first ends where it began, its tap is none
  function zuZweit() {
    S.ab = null;
    if (S.zug) zugEnde(null, true);
  }
  function onCancel(e) {
    if (finger(e) && e.isPrimary) zuZweit();
  }
  function klick(e) {
    S.klick = e.timeStamp;
    setze();
    S.klick = 0;
  }
  function onWheel(e) {
    if (e.ctrlKey || S.hand || !armiert() || fliegt()) return;
    const walk = zuFuss();
    if (walk ? !(HUD.LOCK.on || e.target === cv) : !(P.mode === 'orbit' && e.shiftKey && e.target === cv)) return;
    // (two fingers on a trackpad look round, also with something in hand: gg/gg_ansicht.js; R turns it)
    if (walk && !HUD.LOCK.on && window.GGANSICHT && window.GGANSICHT.vomPad && window.GGANSICHT.vomPad(e)) return;
    e.preventDefault();
    // (the views' own wheel listens at the window too: it must not zoom while the wheel turns the preview)
    e.stopImmediatePropagation();
    // one notch of a wheel is one step; a touch pad's many small moves add up
    const dl =
        (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) *
        (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1),
      now = performance.now();
    if (now - S.radT > 300) S.rad = 0;
    S.radT = now;
    S.rad += dl;
    const n = Math.trunc(S.rad / 50);
    if (n) {
      S.rad -= n * 50;
      drehe(Math.sign(n), walk && !e.shiftKey ? 15 : 5);
    }
  }
  const onOut = e => {
    if (!e.relatedTarget) S.maus.auf = false;
  };
  function onContext(e) {
    if (S.kontext && performance.now() - S.kontext < 500) e.preventDefault();
  }
  // ---------------- Alt held frees the mouse ----------------
  function altAn() {
    if (S.alt || !zuFuss()) return;
    S.alt = { want: HUD.LOCK.want, war: HUD.LOCK.on };
    // while Alt is held a click must not catch the mouse again (game/hud.js canLock asks LOCK.want)
    HUD.LOCK.want = false;
    HUD.unlock();
    document.body.dataset.ggfrei = '1';
  }
  // fang: catch the mouse again (not when the window lost the keys: a refused request counts against the game's own tries)
  function altAus(fang = true) {
    const a = S.alt;
    if (!a) return;
    S.alt = null;
    HUD.LOCK.want = a.want;
    document.body.dataset.ggfrei = '';
    if (fang && a.war && zuFuss() && document.hasFocus()) HUD.lockNow();
  }
  // ---------------- keys ----------------
  const tasteQ = () => ende();
  const tasteR = e => drehe(e && e.shiftKey ? -1 : 1, 15);
  function onKey(e) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const k = e.key;
    if (S.hand && k !== 'z' && k !== 'Z') return;
    if (k === 'Alt') {
      // no menu bar of the browser on Alt alone
      if (zuFuss() && !HUD.open) {
        e.preventDefault();
        if (!e.repeat) altAn();
      } else if (S.pflock || S.zug || armiert()) {
        // garten-griff3: in the plan and the Vogelblick Alt leaves the hand free (nothing catches, nothing snaps) – at once, not only
        // with the pointer's next move
        e.preventDefault();
        S.maus.alt = true;
        markDirty();
      }
      return;
    }
    if (e.repeat || HUD.open || (S.rahmen && rahmen())) return;
    let done = false;
    if (S.zug && (k === 'Escape' || k === 'q' || k === 'Q')) {
      zugEnde(null, true);
      done = true;
    } else if ((k === 'q' || k === 'Q') && !e.ctrlKey && !e.metaKey) done = tasteQ();
    else if (k === 'Escape') done = !!(S.eigen || S.pflock) && ende();
    // garten-griff3: while a line or an area is staked out, Rücktaste takes back the last corner and Eingabe ends the line
    else if (k === 'Backspace' && S.pflock) done = eckeZurueck();
    else if (k === 'Enter' && S.pflock) done = pflockFertig();
    else if ((k === 'Delete' || k === 'Backspace') && P.mode === 'orbit') done = entferne();
    else if ((k === 'r' || k === 'R') && !e.ctrlKey && !e.metaKey) done = (P.mode !== 'top' || !!S.pflock) && tasteR(e);
    else if ((k === 'z' || k === 'Z') && (e.ctrlKey || e.metaKey)) done = P.mode !== 'top' && nimmZurueck();
    if (done) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  function onKeyUp(e) {
    if (e.key !== 'Alt') return;
    if (S.maus.alt) {
      S.maus.alt = false;
      if (S.pflock || S.zug || armiert()) e.preventDefault();
      markDirty();
    }
    if (S.alt) {
      e.preventDefault();
      altAus();
    }
  }
  const onBlur = () => {
    altAus(false);
    S.ab = null;
  };
  // ---------------- the line of hints ----------------
  const K = t => `<kbd>${t}</kbd>`;
  function hinweis(a) {
    let h = '';
    const pa = a && pflockArt(a);
    // (a thing dragged or turned: that first – also while a type is armed and the thing just set is dragged)
    if (P.mode === 'orbit' && S.zug && S.zug.wie === 'dreh')
      h = `Front nach ${GBREGELN.dirName(GBREGELN.frontDeg(S.zug))} · ${K('Umschalt')} frei drehen · ${K('Esc')} zurück`;
    else if (P.mode === 'orbit' && S.zug && S.zug.bewegt)
      h = `loslassen setzt ab · ${K('Alt')} ohne Einrasten · ${K('Esc')} zurück`;
    // garten-griff3: staking says how it goes on, how it ends and how a corner is taken back (on foot Esc belongs to the mouse: Q)
    else if (a && S.pflock) {
      const fuss = P.mode === 'walk',
        esc = fuss ? K('Q') : K('Esc');
      h =
        S.pflock.art === 'linie'
          ? `<b>Klick</b>: Ecke · <b>Doppelklick</b> oder ${K('Eingabe')}: fertig · ${K('Rücktaste')}: Ecke zurück` +
            (fuss ? ` · ${esc} Schluss` : ` · ${K('Alt')} frei`)
          : `<b>Klick</b> setzt die Fläche · ${fuss ? '<b>Mausrad</b>' : K('R')} dreht sie · ${K('Rücktaste')} oder ${esc}: zurück`;
    } else if (pa)
      h = `<b>Klick</b> setzt ${pa === 'linie' ? 'den Anfang, jeder weitere eine Ecke' : 'die erste Ecke, der zweite die Ecke gegenüber'} · ${P.mode === 'walk' ? K('Q') : K('Esc')} legt weg`;
    else if (a && a.art === 'gilde') h = `<b>Klick</b> setzt die Gilde rund um diesen Punkt · ${K('Q')} abbrechen`;
    else if (a && P.mode === 'walk')
      h = HUD.LOCK.on
        ? `<b>Mausrad</b> dreht · <b>Klick</b> setzt · ${K('Q')} abbrechen · ${K('Alt')} Maus frei`
        : `<b>Klick</b> setzt · ${K('R')} dreht · ${K('Q')} abbrechen`;
    else if (a && P.mode === 'orbit')
      h = S.neu
        ? `<b>Klick</b> setzt noch eins · das eben Gesetzte lässt sich gleich <b>ziehen</b> · ${K('R')} dreht · ${K('Esc')} legt weg`
        : a.art === 'bau' && (GBKAT.typ(a.id) || {}).tor
          ? `<b>Klick</b> setzt · auf einem Zaun reiht es sich ein (${K('Alt')} frei) · ${K('R')} dreht · ${K('Esc')} legt weg`
          : `<b>Klick</b> setzt · ${K('R')} dreht · <b>Mausrad</b> zoomt · ${K('Esc')} legt weg`;
    else if (
      P.mode === 'orbit' &&
      gewaehlt() &&
      (gewaehlt().art === 'bestand' || gewaehlt().art === 'heute' || gewaehlt().art === 'baum')
    )
      // garten-bestand: a building of today moves only with „Verschieben“ (gg/gg_bestand.js sets its own line then)
      h =
        window.GGBEST && window.GGBEST.S.an
          ? ''
          : (nurWeg()
              ? '<b>Steht nicht (mehr)</b> in den Eigenschaften nimmt es weg'
              : `<b>Verschieben</b> in den Eigenschaften lässt es ziehen`) + ' · Klick daneben hebt die Auswahl auf';
    // v27-ferne: what does not stand in reality is neither dragged nor turned
    else if (P.mode === 'orbit' && gewaehlt() && gewaehlt().art === 'fehlt')
      h = '<b>Steht doch</b> in den Eigenschaften holt es zurück · Klick daneben hebt die Auswahl auf';
    else if (P.mode === 'orbit' && window.GGEINR && window.GGEINR.id)
      h = `<b>Möbel</b> anklicken und ziehen · neue links aus dem Regal setzen`; // natur-innen
    else if (P.mode === 'orbit' && linieAn())
      h = `<b>Ganze Linie</b> (${linieAn().length} Stücke) · <b>Ziehen</b> verschiebt alle · ${K('Entf')} löscht alle · Klick daneben hebt die Auswahl auf`;
    else if (P.mode === 'orbit' && gewaehlt())
      // (F20: a thing out of a picture says how it grows)
      h = S.kreuz
        ? `Am <b>Kreuz</b> ziehen verschiebt · der <b>Ring</b> dreht · ${K('Entf')} löscht · sonst dreht Ziehen die Ansicht`
        : GBAU.eigenMass(gewaehlt().art === 'bau' ? dingBau(gewaehlt().id) : null)
          ? `<b>Ziehen</b> verschiebt · an den <b>Ecken</b> wird es größer oder kleiner · der <b>Ring</b> dreht · ${K('Entf')} löscht`
          : `<b>Ziehen</b> verschiebt · der <b>Ring</b> dreht · ${K('Entf')} löscht · Klick daneben hebt die Auswahl auf`;
    // the line names what is in hand first (as the frame's own line does)
    if (h && a) {
      const g = rahmen(),
        nm = (g && g.armName && g.armName()) || GGGEIST.S.name || '';
      if (nm) h = `<b>${nm.replace(/[<>&]/g, '')}</b> · ` + h;
    }
    if (h === (S.hin || '')) return;
    S.hin = h;
    const g = rahmen();
    if (g && g.hinweis) return void g.hinweis(h ? h.replace(/<[^>]+>/g, '') : null);
    const root = GGGEIST.seite().root;
    let el = root.querySelector('.gg-griff-hin');
    if (!el) {
      el = document.createElement('div');
      el.className = 'gg-griff-hin';
      root.appendChild(el);
    }
    el.hidden = !h;
    el.innerHTML = h;
  }
  // ---------------- every frame while the mode runs ----------------
  function takt() {
    if (!S.an) return;
    try {
      const mode = P.mode,
        walk = zuFuss();
      // V65: something that stood there is carried (gg/gg_zufuss.js): no preview, no line of hints of this module
      if (S.hand) {
        S.hover = null;
        weg();
        maleGriff(false);
        malePflock(null);
        hinweis(null);
        zeiger(null);
        return;
      }
      // echt-bauen baukasten: while a building is open in the kit nothing else is taken, outlined or previewed (gg/gg_frei.js)
      if (window.GGFREI && GGFREI.faengt()) {
        S.hover = S.fass = null;
        weg();
        maleGriff(false);
        malePflock(null);
        hinweis(null);
        zeiger(null);
        return;
      }
      // natur-wege: a free form is drawn: its own preview, its own line of hints (gg/gg_zeichnen.js)
      if (window.GGZEICHNEN && GGZEICHNEN.fuehrt) {
        S.hover = S.fass = null;
        weg();
        maleGriff(false);
        malePflock(null);
        S.hin = null;
        zeiger(null);
        return;
      }
      // natur-szenen: a ready-made corner follows the pointer: its own preview, its own line of hints (gg/gg_szenen.js)
      if (window.GGSZENEN && GGSZENEN.fuehrt) {
        S.hover = S.fass = null;
        weg();
        maleGriff(false);
        malePflock(null);
        S.hin = null;
        zeiger(null);
        return;
      }
      // (the plan: only what is staked out is this module's there – single things the plan sets itself, gbau/gb_modus.js)
      const a0 = walk || mode === 'orbit' || mode === 'top' ? armiert() : null,
        a = mode === 'top' && !(a0 && pflockArt(a0)) ? null : a0,
        key = a ? a.art + ':' + a.id + ':' + (a.hand != null ? a.hand : '') : '';
      if (key !== S.aKey) {
        S.aKey = key;
        S.dreh = null;
        S.pflock = S.fang = S.neu = null;
      }
      if (S.neu && !dingBau(S.neu.id)) S.neu = null;
      // (the whole line goes when something else is chosen or a piece is gone)
      if (S.linie && (!linieAn() || S.linie.ids.some(id => !dingBau(id)))) S.linie = null;
      // garten-griff3: „Rückgängig“ (Strg+Z) while a line is staked out took its last pieces: the line goes on from the corner before,
      // as after Rücktaste
      for (const pf = S.pflock; pf && pf.teile && pf.teile.length;) {
        const t = pf.teile[pf.teile.length - 1];
        if (t.ids.some(id => dingBau(id))) break;
        pf.teile.pop();
        pf.a = t.von;
        pf.vor = t.vor;
        pf.grenz = undefined;
        pf.t = 0;
        S.schritte = t.n0;
      }
      if (S.alt && !walk) altAus();
      if (S.zug && mode !== 'orbit') zugEnde(null, true);
      if (!a) {
        const vogelfrei = mode === 'orbit',
          // natur-innen: while a house is furnished from above (its roof off) its outline, ring and knob would lie across the room
          moebel = vogelfrei && !S.zug && !!window.GGEINR && !!window.GGEINR.id;
        if (vogelfrei) {
          applyCam();
          if (!S.zug) schwebe();
          zeigeZug();
        } else {
          weg();
          if (S.hover) S.hover = null;
        }
        maleGriff(vogelfrei && !moebel);
        malePflock(null);
        hinweis(null);
        zeiger(null);
        return;
      }
      if (S.hover) S.hover = null;
      // the camera of this frame (the frame loop sets it only after the ticks)
      applyCam();
      // garten-griff3: the thing set last, under the pointer or dragged: its outline shows that it can be taken – the preview of the
      // next one waits meanwhile (it stood red in the thing just set)
      const ueber = ueberNeu(),
        neuAn = mode === 'orbit' && !!S.neu && (!!S.zug || ueber);
      maleGriff(neuAn);
      // placing: nothing stays chosen meanwhile
      if (GBAU.ui.sel && !rahmen()) GBAU.select(0);
      if (S.zug) zeigeZug();
      else if (neuAn) weg();
      else if (walk) fuss(a);
      else vogel(a);
      malePflock(a);
      hinweis(a);
      zeiger(a);
    } catch (e) {
      if (!S.fehler) {
        S.fehler = String((e && e.stack) || e);
        console.warn('GGGRIFF', e);
      }
    }
  }
  // ---------------- the mode starts and ends ----------------
  const HOEREN = [
    ['pointermove', onMove, true],
    ['mouseout', onOut, true],
    ['pointerdown', onDown, true],
    ['pointerup', onUp, true],
    ['pointercancel', onCancel, true],
    ['wheel', onWheel, { capture: true, passive: false }],
    ['contextmenu', onContext, true],
    ['keydown', onKey, true],
    ['keyup', onKeyUp, true],
    ['blur', onBlur, false],
  ];
  let off = null,
    offs = [];
  function an() {
    if (S.an) return;
    S.an = true;
    for (const [t, f, o] of HOEREN) window.addEventListener(t, f, o);
    off = KERN.tick(takt, 'gg/gg_griff');
    KERN.act(AKT);
    // garten-griff3: changes of the plan counted – Rücktaste takes a line's last corner back through „Rückgängig“ only while that
    // corner is still the last change
    const zaehle = () => S.schritte++;
    offs = [KERN.on('gbau:schritt', zaehle), KERN.on('gplan:schritt', zaehle), GGFINGER.beiZwei(zuZweit)];
  }
  function aus() {
    if (!S.an) return;
    S.an = false;
    for (const [t, f, o] of HOEREN) window.removeEventListener(t, f, o);
    if (off) off();
    off = null;
    for (const f of offs.splice(0)) if (typeof f === 'function') f();
    KERN.unact(AKT.id);
    altAus();
    if (S.zug) zugEnde(null, true);
    if (S.hand) zurueck();
    S.eigen =
      S.ziel =
      S.ab =
      S.dreh =
      S.hin =
      S.hover =
      S.knopf =
      S.fass =
      S.pflock =
      S.punkt =
      S.fang =
      S.neu =
      S.linie =
        null;
    S.aKey = '';
    S.zeigt = false;
    S.zeiger = '';
    cv.style.cursor = '';
    Z = ZP = null;
    // the preview and the page's layer with everything in it
    GGGEIST.frei();
  }
  const folge = () => (GBAU.on || rahmen() ? an() : aus());
  KERN.on('gbau:modus', folge);
  KERN.on('gg:modus', folge);
  // the frame let go of what was armed (Esc, a card again): the line follows at once, not only with the next frame's tick
  KERN.on('gg:arm', () => {
    if (!S.an) return;
    try {
      const a = armiert();
      hinweis(P.mode === 'walk' || P.mode === 'orbit' || (P.mode === 'top' && a && pflockArt(a)) ? a : null);
    } catch (e) {}
  });
  whenLoaded(folge);
  // the frame hands its keys over: Q ends, R turns what is armed (the frame's own R turns what is chosen)
  (window.GGQ = window.GGQ || []).push(GG => {
    try {
      const wenn = () => S.an && !S.hand && !!armiert();
      GG.taste('q', () => tasteQ(), { wenn });
      GG.taste('r', e => (P.mode !== 'top' || !!S.pflock) && tasteR(e), { wenn });
      // Esc: a drag given up, what is in the hand put back, the staking ended – before the frame lets go of what is armed or chosen
      GG.taste('escape', () => (S.zug ? (zugEnde(null, true), true) : ende()), {
        wenn: () => S.an && !S.hand && !!(S.zug || S.pflock),
      });
      // garten-griff3: a piece of a staked line – „Ganze Linie“ takes all its pieces (drag moves them, Entf removes them)
      if (GG.eigenschaften && GG.eigenschaften.teil)
        GG.eigenschaften.teil({
          id: 'griff3-linie',
          order: 12,
          fuer: sel => !!(S.an && sel && sel.art === 'bau' && linieVon(sel.id).length > 1),
          html(sel) {
            const L = linieVon(sel.id),
              m = L.reduce((sum, id) => {
                const it = dingBau(id),
                  B = it && GBAU.built(it);
                return sum + (B ? B.o.w : 0);
              }, 0),
              an = !!(S.linie && S.linie.ids.includes(sel.id));
            return `<div class="gg-row"><button type="button" class="gg-chip${an ? ' on' : ''}" data-griff3-linie aria-pressed="${an}">Ganze Linie</button><span class="gg-leise">${L.length} Stücke · ${RN.de(m)} m${an ? ' · ziehen verschiebt alle' : ''}</span></div>`;
          },
          klick(t, sel) {
            if (!t.closest('[data-griff3-linie]')) return;
            linieSchalte(sel.id, !(S.linie && S.linie.ids.includes(sel.id)));
            if (GG.neu) GG.neu();
          },
        });
      GG.taste('delete', () => linieWeg(), { wenn: () => S.an && !!linieAn() });
      GG.taste('backspace', () => linieWeg(), { wenn: () => S.an && !S.pflock && !!linieAn() });
      // garten-griff3: staking – Rücktaste takes back the last corner (before the frame's own Rücktaste removes what is chosen),
      // Eingabe ends the line
      GG.taste('backspace', () => eckeZurueck(), { wenn: () => S.an && !!S.pflock });
      GG.taste('enter', () => pflockFertig(), { wenn: () => S.an && !!S.pflock });
      S.rahmen = true;
      // the frame's „hier setzen“ puts things a few steps ahead; here they are set where the preview stands (AKT)
      KERN.unact('gg:hier');
      // garten-griff3: the help of each view (agent klar) says how staking goes – this module owns the gesture, so its lines take the
      // frame's own ids ('abstecken'); the gate needs no line of its own (it takes its place in a fence by itself)
      if (GG.hilfe && GG.hilfe.zeile) {
        GG.hilfe.zeile({
          id: 'abstecken',
          order: 15,
          ansicht: ['plan', 'vogel'],
          was: 'Abstecken',
          wie: 'Klick je Ecke · Doppelklick: fertig · Rücktaste: Ecke zurück · Tor reiht sich ein',
          finger: 'Ecke für Ecke tippen, dann „Fertig“ unten. Ein Tor reiht sich in den Zaun ein.',
        });
        GG.hilfe.zeile({
          id: 'abstecken-fuss',
          order: 15,
          ansicht: ['fuss'],
          was: 'Abstecken',
          wie: 'Klick je Ecke · Doppelklick: fertig · Rücktaste: Ecke zurück · Q: Schluss',
          finger: 'Ecke für Ecke tippen, dann „Fertig“ unten.',
        });
      }
    } catch (e) {}
  });
  return {
    S,
    arm,
    armiert,
    setze,
    ende,
    drehe,
    gewaehlt,
    waehle,
    sagEs: () => sagEs(false),
    greife: () => greife(strahl(false)),
    verschiebe,
    nimm,
    zurueck,
    // V65: what gg/gg_zufuss.js carries things with
    lage,
    ort,
    einSchritt,
    torZiehe,
    stelleZurueck,
    wirdFangen, // v27-ferne: would this click catch the mouse?
    pflockArt,
    // garten-griff3: for the plan (gbau/gb_modus.js): a tap while something is armed that is staked out; is this type staked out?
    planKlick,
    steckbar: typ => !!pflockArt({ art: 'bau', id: typ }),
    // … a gate: where a thing of the plan (or one about to be set: { typ, o, az }) held at (x, y) takes its place in a fence line
    // ({ x, y, az, zaun, links, rechts } or null), and a new gate set there in one step (its id; 0: it is not on a fence)
    // von = { x, y, az }: where a gate that is dragged stood (the plan moves the thing itself while it drags) – the answer then also
    // has luecke: { id, weg, x, y, w } – the fence piece that closes the gap there
    // (places to a tenth of a millimetre, as the plan keeps them)
    // the gate's label in words (length, and the fence it takes its place in) – for the plan and for tests
    schildTor,
    torOrt(it, x, y, von) {
      const tp = S.an ? torOrt(it.typ, it.o, x, y, it.az, it.id || 0, von || null) : null,
        r4 = q => {
          if (q && Number.isFinite(q.x)) {
            q.x = Math.round(q.x * 1e4) / 1e4;
            q.y = Math.round(q.y * 1e4) / 1e4;
          }
        };
      if (tp) [tp, tp.links, tp.rechts, tp.luecke].forEach(r4);
      return tp;
    },
    torSetzen(typ, x, y, frei) {
      const tp = S.an && !frei ? torOrt(typ, {}, x, y, 270, 0) : null;
      return tp && tp.zaun ? torSetze({ art: 'bau', id: typ, o: {} }, tp) : 0;
    },
    eckeZurueck,
    pflockFertig,
    // … the whole line: its pieces, on or off, the others with where they stand (the plan's drag), is a piece part of it
    linieVon,
    linie: (id, an) => linieSchalte(id, an !== false),
    linieMit,
    inLinie: id => !!(linieAn() || []).includes(id),
    get an() {
      return S.an;
    },
    // the mouse is free although one walks (Alt held)
    get mausFrei() {
      return !!S.alt;
    },
  };
})();
window.GGGRIFF = GGGRIFF;
window.GGGRIFFREIN = RN; // for tests and the console
