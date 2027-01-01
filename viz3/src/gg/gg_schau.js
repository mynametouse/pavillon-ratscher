// ===================== echt-bauen „schau“: watch four people build a planned thing, step by step (GGSCHAU) =====================
// Falko, 22.12.2026: „… auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut dokumentiert
// umsetzen.“ The section „Echt bauen“ in the properties of every planned building: „Zuschauen“ plays its building plan on the spot in the
// Vogelblick, „Selbst bauen“ lets one do it on foot (gg/gg_mitbau.js), „Bauheft“ prints it (GGHEFT).
//   GGSCHAU.starte(id, { art: 'zuschauen' | 'selbst', schritt })   GGSCHAU.ende()   GGSCHAU.an   GGSCHAU.B (the stage)   GGSCHAU.plan(B)
// Here is only the connection: figures, materials, the ground, what is in the way, the camera of the Vogelblick, the keys, events (contract:
// docs/plans/auftraege/echt-bauen.md). The stage is gg/gg_schau_kern.js, the screenplay gg/gg_schau_buch.js, the panels gg/gg_schau_ui.js.
// While it runs the planned building itself rests (GB3D.jahrSicht: its meshes, doors, colliders; the lawn is back where it will stand);
// afterwards everything is as before: view, building, selection. Nothing exists before the first start, nothing runs after the end.
import * as THREE from 'three';
import { $, BASE, cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { loadModel, markDirty, plain } from '../core/assets.js';
import { MOTION } from '../render/render.js';
import { toast } from '../audio/audio.js';
import { COL } from '../core/geo.js';
import { cellItems, CG, P, phOk, toLocal } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { CHL, fsAdd, prepModel } from '../npc/npc_real.js';
import { NPCS } from '../npc/npc.js';
import { STREAM } from '../garden/stream_geo.js';
import { TREES } from '../garden/trees.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { ABEND } from '../time/abend.js'; // V53
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGHAND } from './gg_hand.js';
import { GGLOCH } from './gg_loch.js';
import { GGSCHBUCH } from './gg_schau_buch.js';
import { GGSCHKERN } from './gg_schau_kern.js';
import { GGSCHUI } from './gg_schau_ui.js';
import { GGSLICHT } from './gg_schau_licht.js'; // V53
import { GBTRUPP } from '../gbau/gb_trupp.js';
import { GGTRUPP } from './gg_schau_trupp.js'; // natur-trupp
import { GGMAHD } from './gg_schau_mahd.js'; // natur-trupp
export const GGSCHAU = (() => {
  const S = {
    an: false,
    art: '',
    id: 0,
    L: null,
    B: null,
    ui: null,
    off: null,
    vor: null,
    ebenen: null,
    kam: null,
    min: 0,
    aus: [],
    n: 0,
  };
  const VERS = new Map(); // the figures that throw the soft figure shadow already
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_schau', e);
      return d;
    }
  };
  // ---------------------------------------------------------------- the plan of a building ----------------------------------------------------------------
  const PLAENE = new WeakMap();
  function plan(B) {
    if (!B || !B.parts || !B.parts.length) return null;
    if (PLAENE.has(B)) return PLAENE.get(B);
    let W = null;
    if (window.GBWERK && window.GBWERK.planVon) W = safe(() => window.GBWERK.planVon(B), null);
    if (!W && typeof B.werk === 'function') W = safe(() => B.werk(), null);
    // (houses and small things: their parts by phase – areas, hedges and fences only with a plan of their own)
    if (!W && !B.facts.flaeche && !B.facts.linie && B.parts.some(p => p.ph > 0))
      W = safe(() => GGSCHBUCH.notplan(B), null);
    if (W && !(W.schritte && W.schritte.length && W.teile && W.teile.length)) W = null;
    PLAENE.set(B, W);
    return W;
  }
  // ---------------------------------------------------------------- the surroundings of figures and stage ----------------------------------------------------------------
  const DATEI = {
    player_m: ['PLAYERMAN', 'player_m'],
    player_christoph: ['PLAYERMAN', 'player_c'],
    player_sarah: ['PLAYERMAN', 'player_f'],
    ronald_rb: ['CHARMAN', 'ronald_rb'],
    vk_m16: ['CHARMAN', 'vk_m16'], // natur-trupp: the two helpers
    vk_f12: ['CHARMAN', 'vk_f12'],
    pclips_m: ['PLAYERMAN', 'pclips_m'],
    pclips_f: ['PLAYERMAN', 'pclips_f'],
  };
  const FL = new THREE.FileLoader();
  FL.setResponseType('json');
  const CLIPS = {};
  function lade(art, name) {
    if (art === 'modell')
      return new Promise((ok, no) => loadModel(name, o => (o ? ok(o) : no(new Error('kein Modell ' + name)))));
    const [man, key] = DATEI[name] || [],
      f = man && window[man] && window[man][key];
    if (!f) return Promise.reject(new Error('keine Datei ' + name));
    if (art === 'clips') return CLIPS[name] || (CLIPS[name] = FL.loadAsync(BASE + 'chars/' + f));
    return CHL.loadAsync(BASE + 'chars/' + f).then(gl => {
      // the garden's own treatment of people's materials (skin, hair, the indoor shade), their programs compiled before they show
      prepModel(gl.scene, 1.8);
      gl.scene.traverse(x => {
        if (x.isSkinnedMesh && x.material.name === 'player_christoph_head') kragen(x);
        for (const m of x.isMesh ? (Array.isArray(x.material) ? x.material : [x.material]) : [])
          if (m && /hair|lash|brow/i.test(m.name || '')) {
            m.alphaTest = Math.max(m.alphaTest || 0, 0.4);
            m.transparent = false;
          }
      });
      return gl;
    });
  }
  // His head comes from another figure, with a piece of its chest under the collar: whenever he bent down it came through the shirt. What lies more than a finger's
  // breadth below the neckline is left out (measured at the file: the neckline runs from 0.638 in front, y −0.048, to 0.718 behind, y 0.093)
  function kragen(o) {
    const g = o.geometry,
      p = g.attributes.position,
      ix = g.index,
      v = new THREE.Vector3(),
      L = [];
    if (!ix) return;
    const unten = i => {
      v.fromBufferAttribute(p, i).applyMatrix4(o.bindMatrix);
      return v.z < 0.624 + 0.567 * (v.y + 0.048);
    };
    for (let t = 0; t < ix.count; t += 3) {
      const q = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
      if (!q.every(unten)) L.push(...q);
    }
    g.setIndex(L);
  }
  let bereit = false;
  function umgebung() {
    if (bereit) return;
    bereit = true;
    GGHAND.umgebung({ scene, cam, lade, boden, dirty: sh => markDirty(sh), mat: o => plain(o), schatten: false }); // echt-bauen hand: dirty(sh)
  }
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // where material may lie and people may go: on the own ground, not in houses, water, planned things, walls, trunks
  // (ohne: planned things one walks into – a hall that is furnished: its walls are among the colliders)
  function frei(id, haus, ohne) {
    const site = safe(() => GPLAN.site(), null) || { buildings: [], trees: [], boundary: null },
      H = site.buildings.filter(b => !haus || b.key !== haus).map(b => b.foot), // (echt-bauen umbau: haus – a building of today that is worked on)
      D = [];
    for (const it of GBAU.state.items) {
      if (it.id === id || (ohne && ohne.has(it.id))) continue;
      const B = safe(() => GBAU.built(it), null);
      if (B && (!B.facts.flaeche || GBKAT.wasser(it.typ))) D.push(GBREGELN.corners(it, GBREGELN.wallRect(B)));
    }
    // … and round the garden's furniture: table, chairs, parasol, bench, clothes line (where they stand in this draft)
    for (const d of (window.GBBEST && window.GBBEST.dinge && safe(() => window.GBBEST.dinge(), [])) || [])
      if (d && !d.weg && !d.fehlt && d.r && d.r.hx < 4 && d.r.hy < 4)
        D.push(GBREGELN.corners({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]));
    if (window.GGWBAU) D.push(...window.GGWBAU.reste()); // v45-aufbau: what lies about from the film before
    const polys = [...H, ...D].map(p => ({
        p,
        x0: Math.min(...p.map(q => q[0])) - 0.4,
        x1: Math.max(...p.map(q => q[0])) + 0.4,
        y0: Math.min(...p.map(q => q[1])) - 0.4,
        y1: Math.max(...p.map(q => q[1])) + 0.4,
      })),
      inP = GBREGELN.inP,
      grenze = site.boundary;
    return (x, y) => {
      if (grenze && !inP([x, y], grenze)) return false;
      for (const q of polys) {
        if (x < q.x0 || x > q.x1 || y < q.y0 || y > q.y1) continue;
        for (const [a, b] of [
          [0, 0],
          [0.3, 0],
          [-0.3, 0],
          [0, 0.3],
          [0, -0.3],
        ])
          if (inP([x + a, y + b], q.p)) return false;
      }
      for (const t of site.trees) if (Math.hypot(t[0] - x, t[1] - y) < 0.45) return false;
      if (STREAM.inDitch(x, y, 0.35) && !STREAM.onBridge(x, y)) return false;
      const g = boden(x, y);
      for (const i of cellItems(CG, x, y)) {
        const c = COL[i];
        if (!phOk(c) || c[5] <= g + 0.25 || c[4] >= g + 1.8) continue;
        const l = c[9] ? toLocal(c, x, y) : [x, y];
        if (l[0] > c[0] - 0.2 && l[0] < c[1] + 0.2 && l[1] > c[2] - 0.2 && l[1] < c[3] + 0.2) return false;
      }
      return true;
    };
  }
  // houses and crowns that may stand between the camera and the site: [x0, x1, y0, y1, z0, z1]
  // (bei: { x, y } – round this place, where it is no planned thing; ohne: planned things one looks into)
  function hindernis(id, haus, bei, ohne) {
    const O = [],
      site = safe(() => GPLAN.site(), null);
    if (!haus && window.GGWAERME) haus = safe(() => window.GGWAERME.hausVon(id), null); // natur waerme: the house that is opened for the show
    if (!site) return O;
    const kiste = (p, h) => {
      const x = p.map(q => q[0]),
        y = p.map(q => q[1]),
        g = boden((Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2);
      O.push([Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y), g, g + h]);
    };
    for (const b of site.buildings)
      if ((!haus || b.key !== haus) && !(ohne && ohne.has(b.key))) kiste(b.foot, b.h * 0.93); // (echt-bauen umbau)
    // every tree and bush that is drawn near the site, as a round crown: [x, y, height, radius, until which phase, its index]
    const it0 = bei || GBAU.state.items.find(q => q.id === id) || { x: 0, y: 0 };
    for (const K of Object.values(TREES))
      for (const [x, y, h, r, ph, i] of K.items) {
        if (Math.hypot(x - it0.x, y - it0.y) > 26 + r || (ph != null && (window.PHASE | 0) >= ph)) continue;
        if (i != null && window.GBBEST && window.GBBEST.baumWeg && window.GBBEST.baumWeg(i)) continue;
        const g = boden(x, y);
        O.push([x - r, x + r, y - r, y + r, g + (h > 4 ? h * 0.2 : 0), g + h * 1.03, 1]);
        // (v45-aufbau: one sees through its leaves, not through its trunk – and the camera keeps away from it)
        if (h > 4) O.push([x - 0.55, x + 0.55, y - 0.55, y + 0.55, g, g + h * 0.4]);
      }
    for (const it of GBAU.state.items) {
      const B = it.id !== id && it.id !== haus && !(ohne && ohne.has(it.id)) && safe(() => GBAU.built(it), null); // prettier-ignore
      if (B && !B.facts.flaeche && B.facts.first > 1.3)
        kiste(GBREGELN.corners(it, GBREGELN.wallRect(B)), B.facts.first);
    }
    return O;
  }
  const _pv = new THREE.Vector3();
  function punkt(p, o) {
    _pv.set(p[0], p[2], -p[1]).project(cam);
    o[0] = ((_pv.x + 1) / 2) * stage.clientWidth;
    o[1] = ((1 - _pv.y) / 2) * stage.clientHeight;
    o[2] =
      _pv.z > 1 || _pv.z < -1 ? -1 : Math.hypot(cam.position.x - p[0], cam.position.y - p[2], cam.position.z + p[1]);
    return o;
  }
  function haken(L, id) {
    return {
      scene,
      geoOf: GB3D.geoOf,
      mat: k => GB3D.mat(k, L.B.o),
      figur: w => GGHAND.figur(w),
      schlaege: (a, d) => (GGHAND.schlaege ? GGHAND.schlaege(a, d) : null),
      loch: () => GGLOCH.feld(plain(GGLOCH.MAT)),
      blick: () => (window.GGLEBEN ? window.GGLEBEN.blick() : null), // echt-bauen spiel
      auge: () => [cam.position.x, -cam.position.z, cam.position.y],
      boden,
      leute: GGTRUPP.da(), // natur-trupp: who is there
      frei: frei(id),
      innen: window.GGWAERME ? window.GGWAERME.innenraum(id) : null, // natur waerme
      hindernis: () => hindernis(id),
      dirty: s => markDirty(s),
      melde: (n, d) => {
        if (n === 'schau:schritt') S.min = Math.max(S.min, 0);
        KERN.emit(n, d);
      },
      kamera: {
        fov: 45,
        lies: () => ({ tgt: P.tgt, r: P.r, az: P.az, el: P.el }),
        setze(k) {
          P.tgt = k.tgt;
          P.r = k.r;
          P.az = k.az;
          P.el = k.el;
          S.kam = { x: k.tgt[0], y: k.tgt[1], r: k.r, az: k.az, el: k.el };
        },
        durch: (z, r) => Object.assign(BAUMLICHT.BLICK.value, { x: z[0], y: z[2], z: -z[1], w: r }), // v45-aufbau
        rand: () =>
          Object.assign(S.ui ? S.ui.rand() : { l: 0, r: 0, t: 0, b: 0 }, {
            W: stage.clientWidth,
            H: stage.clientHeight,
          }),
      },
    };
  }
  // ---------------------------------------------------------------- start and end ----------------------------------------------------------------
  // echt-bauen umbau: besides the planned things of the draft, a rebuilding at a building of today (gg/gg_huelle_schau.js: L with its
  // own hooks haken, its focus fokus and zeig(on), which clears its place in the model and gives it back)
  // v45-aufbau: … or a stage of the workshop that is built (gg/gg_werkbau.js)
  // planer „Ideen“ (F23): … or a thing that was built after a picture: no people, a stage of its own, L.buehne(hooks) (grund/ideen/bau_schau.js)
  const eigen = i => (window.BAUSCHAU && window.BAUSCHAU.L(i)) || null;
  const lebt = i =>
    eigen(i) ||
    GB3D.LIVE.get(i) ||
    (window.GGHUSCHAU && window.GGHUSCHAU.L(i)) ||
    (window.GGWBAU && window.GGWBAU.L(i)) ||
    undefined;
  const sicht = () => ({
    mode: P.mode,
    tgt: P.tgt.slice(),
    r: P.r,
    az: P.az,
    el: P.el,
    tx: P.tx,
    ty: P.ty,
    th: P.th,
    x: P.x,
    y: P.y,
    feet: P.feet,
    yaw: P.yaw,
    pitch: P.pitch,
  });
  // the year slider of the projects may hide things too: ours on top of its own
  const jahrWeg = () => new Set((window.GGPROJEKTE && GGPROJEKTE.jahrNun != null && GGPROJEKTE.jahrWeg) || []);
  // what the workplace draws over the ground and over what is chosen – where it fits, the sun map, handles, measures – is away for the time:
  // nothing is chosen or armed; → what it was, for zurueck()
  function ebenenWeg() {
    const GG = window.GG,
      an = GG && GG.on,
      E = {
        sel: an && GG.sel ? { art: GG.sel.art, id: GG.sel.id } : GBAU.ui.sel ? { art: 'bau', id: GBAU.ui.sel } : null,
        sonne: !!(window.GGSONNE && window.GGSONNE.an),
      };
    safe(() => an && GG.arm(null));
    safe(() => (an ? GG.waehle(null) : GBAU.select(0)));
    if (E.sonne) safe(() => window.GGSONNE.zeige(false));
    if (window.GGMASSE && window.GGMASSE.misst) safe(() => window.GGMASSE.messen(false));
    if (window.GGZONEN) safe(() => window.GGZONEN.zeige(null));
    if (window.GGGEIST) safe(() => window.GGGEIST.weg());
    return E;
  }
  function ebenenZurueck(E) {
    if (!E) return;
    const GG = window.GG;
    if (E.sonne) safe(() => window.GGSONNE.zeige(true));
    if (E.sel && !(E.sel.art === 'bau' && !GB3D.LIVE.get(E.sel.id)))
      safe(() => (GG && GG.on ? GG.waehle(E.sel.art, E.sel.id) : GBAU.select(E.sel.id)));
  }
  function verbirg(id) {
    if (S.L && S.L.zeig) return void S.L.zeig(true); // echt-bauen umbau
    const w = jahrWeg();
    w.add(id);
    GB3D.jahrSicht(w);
  }
  function starte(id, o = {}) {
    if (S.an) ende();
    const L = lebt(id), // echt-bauen umbau
      W = L && (L.W || plan(L.B)),
      allein = !!(L && L.buehne);
    if (!W) {
      toast('Für dieses Teil gibt es noch keinen Bauablauf.', 2600);
      return false;
    }
    if (!allein) umgebung();
    // tables, chairs, a parasol on the building site are cleared away first (one step of „Rückgängig“)
    if (window.GBPLATZ && GBPLATZ.raeumen && !allein) {
      const r = safe(() => GBPLATZ.raeumen(id), null);
      if (r && r.text) toast(r.text, 3600);
    }
    if (window.GGAUFBAU) safe(() => GGAUFBAU.ende());
    const L2 = lebt(id) || L; // echt-bauen umbau
    S.an = true;
    S.n++;
    S.art = o.art === 'selbst' && !allein ? 'selbst' : 'zuschauen';
    S.id = id;
    S.L = L2;
    S.vor = S.vor || sicht();
    S.ebenen = S.ebenen || ebenenWeg();
    S.min = 0;
    S.t0 = performance.now();
    document.body.dataset.ggschau = S.art === 'selbst' ? 'mit' : 'zu';
    const kahl = allein ? null : GGMAHD.kahl(); // natur-trupp
    verbirg(id);
    if (S.art === 'zuschauen' && P.mode !== 'orbit') {
      if (window.GGANSICHT)
        window.GGANSICHT.geh('vogel', { fokus: L2.fokus || { art: 'bau', id } }); // echt-bauen umbau
      else GBAU.view('3d');
    }
    const it = L2.it,
      host = ($('npcpanel') && $('npcpanel').parentNode) || stage;
    if (allein) return alleine(L2, host, o);
    S.B = GGSCHKERN.buehne(L2.haken ? Object.assign(haken(L2, id), L2.haken) : haken(L2, id), W, {
      x: it.x,
      y: it.y,
      az: it.az,
      z: L2.gz,
    });
    // V53: two floodlights beside it when it is dark (haken.strahler false: there is light already)
    if (L2.haken && L2.haken.strahler === false) GGSLICHT.aus(true);
    else safe(() => GGSLICHT.an(S.B));
    safe(() => GGMAHD.an(S.B, (GPLAN.site() || {}).boundary, kahl)); // natur-trupp: nobody builds knee-deep in the meadow
    S.name = L2.B.facts.name || W.name;
    S.host = host;
    if (S.art === 'zuschauen') {
      S.ui = GGSCHUI.baue(host, S.B, {
        name: S.name,
        punkt,
        ende: () => ende(),
        selbst: window.GGMIT && !L2.kette ? () => wechsle('selbst') : null,
        trupp: truppVon(W),
        kette: L2.kette || null, // v45-aufbau: one of several films, see gg/gg_werkbau.js
        abend: { an: () => ABEND.nacht, um: () => GGSLICHT.abend() }, // V53
      });
      S.B.zu(o.schritt | 0);
    }
    S.off = KERN.tick(takt, 'gg/gg_schau');
    // the plan changed under it (undo, another draft): over
    S.aus = [
      KERN.on('gbau:geaendert', () => {
        const N = lebt(S.id); // echt-bauen umbau
        if (S.an && N !== S.L) ende();
        else if (S.an) verbirg(S.id);
      }),
      KERN.on('gbau:modus', d => d && !d.on && ende()),
    ];
    KERN.emit('schau:start', { id, name: S.name, art: S.art });
    if (S.art === 'selbst') window.GGMIT.starte(S, { schritt: o.schritt | 0, host, punkt, trupp: truppVon(W) });
    else S.B.spiel(o.spiel !== false);
    markDirty(true);
    return true;
  }
  // planer „Ideen“ (F23): the same bar, card, keys and camera without people, floodlights and a mown site
  function alleine(L2, host, o) {
    S.B = L2.buehne(haken(L2, S.id));
    if (!S.B) {
      ende();
      return false;
    }
    S.name = L2.W.name;
    S.host = host;
    S.ui = GGSCHUI.baue(host, S.B, { name: S.name, ende: () => ende() });
    S.B.zu(o.schritt | 0);
    S.off = KERN.tick(takt, 'gg/gg_schau');
    S.aus = [
      KERN.on('gbau:geaendert', () => S.an && lebt(S.id) !== S.L && ende()),
      KERN.on('gbau:modus', d => d && !d.on && ende()),
    ];
    S.B.spiel(o.spiel !== false);
    markDirty(true);
    return true;
  }
  // natur-trupp: what the panels ask about the crew: the row of heads, the timetable, this step with these people
  function truppVon(W) {
    return {
      zeile: () => GGTRUPP.zeile(W),
      plan: () => GGTRUPP.plan(W),
      klick: t => GGTRUPP.klick(t),
      schritt(i) {
        const E = GGTRUPP.plan(W),
          s = W.schritte[i],
          n = GGTRUPP.wahl().n;
        if (!E || !s) return null;
        const r = GBTRUPP.rat(W, s, n);
        return { min: E.schritte[i].min, wann: E.uhr(i, 0).text, rat: r, kopf: GGSCHUI.ZU[n] };
      },
    };
  }
  KERN.on('trupp:neu', () => {
    if (S.an && S.L && S.L.buehne) return;
    if (S.an && S.B) {
      const da = GGTRUPP.da();
      if (S.art === 'selbst') window.GGMIT.leute(da);
      else if (!S.B.besetze(da) && S.ui) S.ui.trupp();
    } else if (window.GG && GG.on) GG.neu();
  });
  // from watching to building along and back, at the same step
  function wechsle(art) {
    const id = S.id,
      i = S.B ? Math.min(S.B.i, S.B.N - 1) : 0,
      vor = S.vor;
    ende({ still: true });
    S.vor = vor;
    return starte(id, { art, schritt: i });
  }
  // v45-aufbau: from one film straight to the next – the view of before is kept for the end
  // (dazwischen: what is done while neither plays)
  function weiter(id, o, dazwischen) {
    const vor = S.vor,
      ebenen = S.ebenen;
    ende({ still: true });
    if (dazwischen) safe(dazwischen);
    Object.assign(S, { vor, ebenen });
    return starte(id, o);
  }
  function ende(o = {}) {
    if (!S.an) return false;
    const B = S.B,
      fertig = !!(B && B.fertig),
      art = S.art,
      allein = !!(S.L && S.L.buehne),
      vor = S.vor;
    S.an = false;
    if (art === 'selbst' && window.GGMIT) safe(() => window.GGMIT.ende());
    if (S.off) S.off();
    S.off = null;
    for (const f of S.aus.splice(0)) f();
    if (S.ui) S.ui.weg();
    S.ui = null;
    if (!allein) safe(() => GGSLICHT.aus(o.still)); // V53 (before the stage clears away what hangs in it)
    if (B) safe(() => B.ende());
    if (!allein) safe(() => GGMAHD.aus()); // natur-trupp
    BAUMLICHT.BLICK.value.w = 0; // v45-aufbau
    S.B = null;
    if (S.L && S.L.zeig) safe(() => S.L.zeig(false)); // echt-bauen umbau
    S.L = null;
    S.kam = null;
    delete document.body.dataset.ggschau;
    safe(() => {
      const w = jahrWeg();
      GB3D.jahrSicht(w.size ? w : null);
    });
    if (!allein) KERN.emit('schau:ende', { fertig, art, minuten: Math.round((performance.now() - S.t0) / 6000) / 10 });
    S.vor = null;
    // the workplace's layers and what was chosen
    if (!o.still) {
      ebenenZurueck(S.ebenen);
      S.ebenen = null;
    }
    // the view as it was
    if (!o.still && vor) {
      if (vor.mode === 'orbit' && P.mode === 'orbit') {
        P.tgt = vor.tgt;
        P.r = vor.r;
        P.az = vor.az;
        P.el = vor.el;
      } else if (window.GG && GG.on && vor.mode !== P.mode) {
        const v = { top: 'plan', orbit: 'vogel', walk: 'fuss' }[vor.mode];
        if (v) safe(() => GG.ansicht(v));
        if (vor.mode === 'walk' && P.mode === 'walk')
          Object.assign(P, { x: vor.x, y: vor.y, feet: vor.feet, yaw: vor.yaw, body: vor.yaw, pitch: vor.pitch });
      }
      if (window.GG && GG.on) GG.neu();
    }
    if (!o.still && !allein && !(window.GGWB && window.GGWB.an)) GGSLICHT.heim(); // V53
    markDirty(true);
    return true;
  }
  // ---------------------------------------------------------------- per frame ----------------------------------------------------------------
  function wirft(f) {
    if (f && f.da() && !VERS.has(f)) {
      VERS.set(f, true);
      safe(() => fsAdd(f, 1.05, 0.9));
    }
    return f;
  }
  // V28c: one of these people for another scene (gg/gg_fertigung_zwei.js) – loads on the first call, with his shadow as soon as he is there
  function wer(w) {
    umgebung();
    return wirft(GGHAND.figur(w));
  }
  function schatten() {
    if (!S.B.LEUTE.length) return;
    for (const e of S.B.LEUTE) wirft(e.fig);
    // the neighbour Ronald is on the site himself
    const r = NPCS.ronald && NPCS.ronald.fig;
    if (r && r.g.visible && S.B.LEUTE[3].sichtbar) r.g.visible = false;
  }
  function takt(dt) {
    if (!S.an || !S.B) return;
    try {
      schatten();
      if (S.art === 'selbst') return void window.GGMIT.takt(dt);
      const B = S.B,
        k = S.kam;
      // the picture turned, moved or zoomed by hand: the view is the user's until he gives it back
      if (
        B.folgt &&
        k &&
        !document.body.dataset.ggFlug &&
        (Math.abs(P.az - k.az) > 0.3 ||
          Math.abs(P.el - k.el) > 0.3 ||
          Math.abs(P.r - k.r) > 0.05 ||
          Math.hypot(P.tgt[0] - k.x, P.tgt[1] - k.y) > 0.05)
      ) {
        S.kam = null;
        B.folge(false);
      }
      if (!B.folgt) S.kam = null;
      B.takt(Math.min(dt, 0.12));
      // people at work: quick frames, as while walking (game/game.js) – a film in the slow frames of a standing picture would stutter
      if (B.laeuft) MOTION.lastMove = performance.now();
      if (P.mode === 'orbit') {
        applyCam();
        cam.updateMatrixWorld();
      }
      S.ui.takt(dt);
    } catch (e) {
      console.warn('gg_schau', e);
      if (window.LOADLOG) window.LOADLOG.err('Schau: ' + ((e && (e.stack || e.message)) || e));
      ende();
      toast('Das Zuschauen musste abbrechen.', 3000);
    }
  }
  // ---------------------------------------------------------------- the section in the properties, keys ----------------------------------------------------------------
  const zeit = W => {
    let s = 0;
    for (const q of W.schritte)
      s += Math.max(6, Math.min(24, 5 + (q.setzt || []).length * 0.4 + (q.griffe || []).length * 0.35));
    return Math.max(1, Math.round(s / 60));
  };
  function html(id) {
    if (eigen(id)) return window.BAUSCHAU.html(id);
    const L = GB3D.LIVE.get(id),
      W = L && plan(L.B);
    if (!W) return '';
    const n = W.schritte.length,
      bis = window.GGMIT ? Math.min(window.GGMIT.stand(L.it), n - 1) : 0;
    return (
      // (menues-schlank, 22.12.2026: one line and the buttons in a row – what it is, is said where the pointer rests)
      `<div class="gg-schau-ein" title="Falko, Christoph, Sarah und Ronald bauen es auf, jeder Handgriff mit Material und Maß."><p><b>Echt bauen</b> ${n} ${n === 1 ? 'Schritt' : 'Schritte'} · etwa ${zeit(W)} ${zeit(W) === 1 ? 'Minute' : 'Minuten'}</p>` +
      `<div class="gg-akt"><button type="button" class="gg-btn acc" data-schau="zu">${GGSCHUI.ic('spiel', 14)}Zuschauen</button>` +
      (window.GGMIT
        ? `<button type="button" class="gg-btn" data-schau="selbst"${bis ? ` title="Weiter bei Schritt ${bis + 1} von ${n}"` : ''}>${bis ? 'Weiterbauen' : 'Selbst bauen'}</button>`
        : '') +
      (window.GGHEFT
        ? '<button type="button" class="gg-btn" data-schau="heft" title="Alle Schritte mit Bildern, Maßen und Material zum Drucken">Bauheft</button>'
        : '') +
      '</div>' +
      trupp(W) +
      '</div>'
    );
  }
  // who builds along: in the workplace one line until it is asked for (natur-ordnung, 23.12.2026 – a house without scrolling), in the phone's window the row
  function trupp(W) {
    const G = window.GG && window.GG.on ? window.GG : null,
      E = G && GGTRUPP.plan(W);
    if (!E) return GGTRUPP.zeile(W);
    const kurz = E.satz.split(/ fertig|[.,] /)[0].replace(' in ', ' · in ');
    return `<details class="gg-falt gg-trupp-falt" data-falt="eig:schau-trupp"${G.falt.offen('eig:schau-trupp') ? ' open' : ''}><summary><span class="gg-falt-n">Wer baut mit?</span><span class="gg-falt-w">${GGSCHUI.esc(kurz)}</span></summary>${GGTRUPP.zeile(W)}</details>`;
  }
  // one of the section's buttons, here and in the phone's window (gbau/gb_modus.js)
  function klick(k, id) {
    if (k === 'heft') safe(() => window.GGHEFT.oeffne(id));
    else if (k === 'selbst') starte(id, { art: 'selbst', schritt: window.GGMIT.stand(GB3D.LIVE.get(id).it) });
    else starte(id, { art: 'zuschauen' });
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.eigenschaften.teil({
      id: 'schau',
      order: 28,
      fuer: sel => !!sel && sel.art === 'bau' && !!GB3D.LIVE.get(sel.id) && !!(eigen(sel.id) || plan(GB3D.LIVE.get(sel.id).B)), // prettier-ignore
      html: sel => html(sel.id),
      klick(t, sel) {
        if (GGTRUPP.klick(t)) return;
        const b = t.closest('[data-schau]');
        if (b) klick(b.dataset.schau, sel.id);
      },
    });
    // the keys while one watches: the workplace's own wait
    const nur = f => e => {
      if (!S.an || S.art !== 'zuschauen') return false;
      if (f && !(e && e.repeat)) f(e);
      return true;
    };
    GG.taste(
      ' ',
      nur(() => S.B.spiel())
    );
    GG.taste(
      'arrowright',
      nur(() => S.B.vor())
    );
    GG.taste(
      'arrowleft',
      nur(() => S.B.zurueck())
    );
    GG.taste(
      'escape',
      nur(() => ende())
    );
    for (const k of ['tab', 'delete', 'backspace', 'r', 'b', 'v', 'h', '?', 'arrowup', 'arrowdown', 'enter', 'm', 'f1'])
      GG.taste(k, nur(null));
    for (const k of ['z', 'y', 'd']) GG.taste(k, nur(null), { strg: true });
    // … and while one builds along: Esc ends it, N leaves something to the others, I folds the explanation; the workplace's own wait
    const mit = f => e => {
      if (!S.an || S.art !== 'selbst') return false;
      if (f && !(e && e.repeat)) f(e);
      return true;
    };
    GG.taste(
      'escape',
      mit(() => ende())
    );
    GG.taste(
      'n',
      mit(() => window.GGMIT.lass())
    );
    GG.taste(
      'i',
      mit(() => window.GGMIT.klapp())
    );
    GG.taste(
      'q',
      mit(() => window.PLAY && window.PLAY.hold && window.PLAY.secondary())
    );
    for (const k of ['tab', 'delete', 'backspace', 'r', 'b', 'alt', '?', '1', '2', '3', '4', '5', '6', '7', '8', '9'])
      GG.taste(k, mit(null));
    for (const k of ['z', 'y', 'd']) GG.taste(k, mit(null), { strg: true });
  });
  // ---------------------------------------------------------------- ?szenario=wintergarten ----------------------------------------------------------------
  // the winter garden at the south gable of the bungalow, in the plan that has one or in a free draft, and the film begins
  async function szenario() {
    if (!GBAU.on) GBAU.enter();
    await KERN.until(() => window.GG && GG.on && safe(() => GPLAN.site().buildings.length, 0) > 0, 30).catch(() => {});
    const TYP = 'anbau-wintergarten';
    let it = GBAU.state.items.find(q => q.typ === TYP);
    if (!it) {
      const b = GPLAN.site().buildings.filter(q => q.key === 'bungalow')[0];
      if (!b) return void toast('Der Bungalow ist nicht da.', 2600);
      if (GBAU.state.items.length && window.GG && GG.entwurf) GG.entwurf.neu('Wintergarten', { items: [] });
      // the wall that looks south
      let best = null;
      const c = [
        b.foot.reduce((s, p) => s + p[0] / b.foot.length, 0),
        b.foot.reduce((s, p) => s + p[1] / b.foot.length, 0),
      ];
      b.foot.forEach((p, i) => {
        const q = b.foot[(i + 1) % b.foot.length],
          m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
        if (l > 1.5 && (!best || -n[1] > best.s)) best = { s: -n[1], m, n };
      });
      const o = { w: 3.6, d: 3.1 },
        x = best.m[0] + best.n[0] * (o.d / 2 + 0.02),
        y = best.m[1] + best.n[1] * (o.d / 2 + 0.02),
        id = GBAU.add(TYP, x, y, { az: ((Math.atan2(best.n[0], best.n[1]) * 180) / Math.PI + 90 + 360) % 360, o });
      it = GBAU.state.items.find(q => q.id === id);
    }
    if (!it) return;
    await KERN.until(() => GB3D.LIVE.get(it.id), 20).catch(() => {});
    GBAU.select(it.id);
    if (window.GGANSICHT) window.GGANSICHT.geh('vogel', { fokus: { art: 'bau', id: it.id }, sofort: true });
    starte(it.id, { art: 'zuschauen' });
  }
  KERN.scenario('wintergarten', { label: 'Wintergarten bauen – zuschauen', order: 14, run: () => szenario() });
  return {
    S,
    plan,
    truppVon,
    starte,
    weiter,
    ende: () => ende(),
    wechsle,
    html,
    klick,
    frei,
    hindernis,
    punkt,
    boden,
    V,
    wer,
    get an() {
      return S.an;
    },
    get B() {
      return S.B;
    },
  };
})();
window.GGSCHAU = GGSCHAU;
