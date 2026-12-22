// ===================== echt-bauen baukasten 7: the kit – building freely from real parts, from above and on foot (GGFREI) =====================
// Falko, 22.12.2026: „… alles was sich mit fantasieren Garten machen lässt, auch verrücktes originelles“ – „Selbst aus Teilen bauen“ –
// „Physik streng, Recht als Hinweis“. A free building is one thing of the draft (gbau/gb_katalog.js 'frei', its parts in gbau/gb_frei.js), so
// undo, saving, moving, costs and lists are the workplace's own. This module is the hand on it:
// - The shelf „Selbst bauen“: a lookout, a footbridge, a rope bridge, or four footings to begin with. What is set opens in the kit.
// - The bar at the bottom: does it hold (and if not, what gives way and what helps), „Reparieren“, the section of what is in the hand, the
//   kinds of parts. A kind chosen, one points and sees what would fit there (gbau/gb_frei_rast.js); a click sets it. Beams, boards, braces,
//   poles, ropes can also be drawn from one part to another with the button held.
// - Nothing in the hand: a click chooses a part (Shift: more), dragging moves it, its white knobs change its length; R turns, Strg+D copies,
//   M mirrors, F fills a row, Entf removes. Alt leaves the hand free, Shift while dragging goes up and down.
// - On foot the same at the crosshair: the wheel changes the kind, a click sets, a click on a part takes it up.
// - After every change the building is worked out anew (gbau/gb_frei_statik.js); what gives way turns red, what is nearly at its limit orange.
//   A rough calculation, it does not replace a structural engineer – and says so.
// Nothing runs while no building is open in the kit: the frame's queue registers, the listeners ask one variable.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam, stage, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { cv as CV } from '../game/input.js';
import { PLAY, SFX } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBFREI as F } from '../gbau/gb_frei.js';
import { GBFREISTATIK } from '../gbau/gb_frei_statik.js';
import { GBFREIHILF } from '../gbau/gb_frei_hilf.js';
import { GBFREIBSP } from '../gbau/gb_frei_beispiele.js';
import { GBFREIRAST as RA } from '../gbau/gb_frei_rast.js';
import { GGAR } from './gg_ansicht_rein.js';
export const GGFREI = (() => {
  const { ARTEN } = F,
    { mm, klemm } = F.v,
    de = F.de;
  // id: the building open in the kit; k: the kind in the hand; L: its parts; B: the building they were read from; P: what was worked out
  const S = {
    id: 0,
    k: null,
    L: [],
    B: null,
    P: null,
    pT: 0,
    hat: null,
    ziel: null,
    dreh: 0,
    von: null,
    hand: null,
    zug: null,
    ab: null,
    maus: null,
    meld: null,
    gesetzt: 0,
    fehler: '',
  };
  const OPT = {}; // what was last chosen for a kind: { q, v, l, s }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const item = id => GBAU.state.items.find(q => q.id === id) || null;
  const LIVE = id => GB3D.LIVE.get(id) || null;
  const gg = () => window.GG || null;
  const an = () => !!(gg() && GG.on);
  const ic = (n, s) => (gg() && GG.ic ? GG.ic(n, s) : '');
  const zuFuss = () => P.mode === 'walk';
  const ORDER = [
    'fundament',
    'pfosten',
    'balken',
    'strebe',
    'dielen',
    'gelaender',
    'treppe',
    'leiter',
    'dach',
    'brett',
    'platte',
    'glas',
    'rund',
    'stein',
    'seil',
    'haengesteg',
    'erde',
    'wasser',
  ];
  const KURZ = { fundament: 'Fundament', dielen: 'Dielen', dach: 'Dach', glas: 'Glas', erde: 'Erde', wasser: 'Wasser' };
  const VKURZ = {
    punkt: 'Beton',
    platte: 'Gehwegplatte',
    pappe: 'Pappe',
    blech: 'Blech',
    steg: 'Stegplatten',
    vsg: 'Sicherheitsglas',
    float: 'alter Fensterflügel',
    quader: 'Quader',
    feld: 'Feldstein',
    stahl: 'Stahl',
    tau: 'Tau',
    staebe: 'Stäbe',
    bretter: 'Bretter',
    seile: 'Seile',
    huegel: 'Hügel',
    kasten: 'eingefasst',
  };
  const TIPP = {
    fundament: 'auf den Boden klicken – es rastet in die Flucht der anderen ein',
    pfosten: 'auf ein Fundament oder einen Balken klicken, auf freiem Boden kommt das Fundament gleich mit',
    balken:
      'auf einen Pfostenkopf zeigen: er liegt bis zum nächsten · auf einen Balken: quer hinüber · oder von A nach B ziehen',
    strebe: 'dorthin zeigen, wo Pfosten und Balken sich treffen',
    dielen: 'auf die Balken zeigen: das ganze Feld auf einmal',
    gelaender: 'an eine freie Kante des Belags zeigen',
    treppe: 'an die Kante zeigen, zu der sie hinaufführt',
    leiter: 'an die Kante zeigen, an der sie lehnt',
    dach: 'auf einen Balken zeigen: das Dach geht zum nächsten, der höhere macht das Gefälle',
    brett: 'auf Balken zeigen: quer hinüber, Fuge an Fuge · oder ziehen',
    platte: 'auf Balken: Boden · an einen Pfosten: Wand, die aussteift',
    glas: 'an einen Pfosten: Windschutz bis zum nächsten · auf Balken: Glasdach',
    rund: 'wie Pfosten und Balken · oder schräg von A nach B ziehen',
    stein: 'auf den Boden oder auf einen Stein: stapeln',
    seil: 'von einem Teil zum andern ziehen',
    haengesteg: 'an eine Kante zeigen, der eine zweite gegenüberliegt',
    erde: 'auf den Boden klicken: ein Hügel · auf eine Fläche: ein Beet darauf',
    wasser: 'auf den Boden: ein Teich · in ein Becken: es füllt sich',
  };
  // ---------------- the picture of a kind (lines, 24 × 24) ----------------
  const BILD = {
    fundament: 'M4 12h16v8H4zM12 12V6M8 6h8',
    pfosten: 'M9.5 3h5v17h-5zM5 20h14',
    balken: 'M2 9h20v6H2zM5 15v5M19 15v5',
    strebe: 'M5 3v18M3 5h18M5 16L16 5',
    dielen: 'M3 6h18M3 10h18M3 14h18M3 18h18M3 6v12M21 6v12',
    gelaender: 'M2 6h20M2 19h20M4 6v13M8 6v13M12 6v13M16 6v13M20 6v13',
    treppe: 'M2 20h5v-4h4v-4h4V8h4V4h3',
    leiter: 'M8 2v20M16 2v20M8 6h8M8 10.500h8M8 15h8M8 19.500h8',
    dach: 'M2 15L12 5l10 10M5 15h14M7 15v5M17 15v5',
    brett: 'M2 11h20v3H2z',
    platte: 'M5 3h14v18H5zM8 6h.01M16 6h.01M8 18h.01M16 18h.01',
    glas: 'M5 3h14v18H5zM8 11l6-6M8 17l9-9',
    rund: 'M5 9h13M5 15h13M18 9a2 3 0 0 1 0 6a2 3 0 0 1 0-6M5 9a2 3 0 0 0 0 6',
    stein: 'M5 19l-2-6 4-7 8-2 6 7-2 8z',
    seil: 'M3 4v4M21 4v4M3 6c3 11 15 11 18 0',
    haengesteg: 'M2 9c5 7 15 7 20 0M2 4c5 5 15 5 20 0M7 8v5M12 8.500v6M17 8v5',
    erde: 'M2 19c3-8 7-11 10-11s7 3 10 11z',
    wasser: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0',
  };
  const bild = (k, s = 24) =>
    `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${BILD[k] || BILD.balken}"/></svg>`;
  const name = k => KURZ[k] || ARTEN[k].name;
  // ---------------- the building's frame: [x, y, z] in metres, z above the ground at its middle ----------------
  const grund = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const zuLokal = (L, x, y) => {
    const r = L.r,
      dx = x - r.cx,
      dy = y - r.cy;
    return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
  };
  const bodenVon = L => (x, y) => {
    const q = GB3D.toSite(L.r, x, y);
    return mm(grund(q[0], q[1]) - L.gz);
  };
  const boden = (x, y) => {
    const L = LIVE(S.id);
    return L ? bodenVon(L)(x, y) : 0;
  };
  // ---------------- rays ----------------
  const RC = new THREE.Raycaster(),
    V2 = new THREE.Vector2(),
    V3 = new THREE.Vector3();
  function strahl(e) {
    if (!e && zuFuss()) applyCam();
    cam.updateMatrixWorld();
    if (e) {
      const r = CV.getBoundingClientRect();
      V2.set(
        ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
        (-(e.clientY - r.top) / Math.max(1, r.height)) * 2 + 1
      );
    } else V2.set(0, 0);
    RC.setFromCamera(V2, cam);
    const L = LIVE(S.id),
      o = RC.ray.origin,
      d = RC.ray.direction,
      [x, y] = zuLokal(L, o.x, -o.z);
    return {
      o: [x, y, o.y - L.gz],
      d: [d.x * L.r.c - d.z * L.r.s, -d.x * L.r.s - d.z * L.r.c, d.y],
      so: [o.x, -o.z, o.y],
      sd: [d.x, -d.z, d.y],
    };
  }
  const reich = () => (zuFuss() ? 9 : 600);
  // what a ray means: the nearest part, else the ground: { i, p, q, n, t } | { q, boden, t } | null
  function trifft(R, ohne) {
    const h = RA.strahl(S.L, R.o, R.d, ohne),
      g = GGAR.strahlBoden(R.so, R.sd, grund, reich());
    let z = null;
    if (g) {
      const L = LIVE(S.id),
        [x, y] = zuLokal(L, g[0], g[1]);
      z = {
        q: [x, y, g[2] - L.gz],
        n: [0, 0, 1],
        boden: true,
        t: Math.hypot(g[0] - R.so[0], g[1] - R.so[1], g[2] - R.so[2]),
      };
    }
    if (h && (!z || h.t < z.t) && h.t < reich()) return h;
    return z;
  }
  // a point on the page (pixels) from the building's frame
  function pixel(q) {
    const L = LIVE(S.id);
    if (!L) return null;
    const s = GB3D.toSite(L.r, q[0], q[1]);
    V3.set(s[0], q[2] + L.gz, -s[1]).project(cam);
    if (V3.z > 1) return null;
    const r = CV.getBoundingClientRect();
    return [r.left + ((V3.x + 1) / 2) * r.width, r.top + ((1 - V3.y) / 2) * r.height];
  }
  // ---------------- changing the list: one step of the one undo each ----------------
  // the frame goes along with the outline's middle (the place on the plan, what the adviser measures), nothing moves by that
  function schreibe(L1) {
    const it = item(S.id),
      LV = LIVE(S.id);
    if (!it || !LV) return false;
    const z = F.zentriere(F.norm(L1));
    let T = z.L,
      x = it.x,
      y = it.y;
    if (T.length && (z.d[0] || z.d[1])) {
      [x, y] = GB3D.toSite(LV.r, z.d[0], z.d[1]).map(v => Math.round(v * 1e4) / 1e4);
      const dz = mm(grund(it.x, it.y) - grund(x, y));
      if (Math.abs(dz) > 0.0005) T = RA.schiebe(T, new Set(T.map(p => p.i)), [0, 0, dz]);
    } else if (!T.length) T = [];
    GBAU.setze(S.id, { teile: T, x, y });
    lies();
    markDirty(true);
    return true;
  }
  const klang = k => {
    try {
      SFX[{ seil: 'pick', erde: 'hay', wasser: 'note' }[k] || 'clunk']();
    } catch (e) {}
  };
  // read the building again (after a change of one's own, an undo, another module's)
  function lies() {
    const L = LIVE(S.id);
    if (!L) return;
    S.B = L.B;
    S.L = L.B.o.teile || [];
    S.key = '';
    S.pT = performance.now() + (S.P && S.P.ms > 160 ? 260 : 30);
    // (the colours of what is still there stay until the new result is in)
    faerbe();
    zeigeWahl();
    male();
  }
  function pruefe() {
    S.pT = 0;
    try {
      S.P = GBFREISTATIK.pruefe(S.L, { boden, nutz: S.B && S.B.o.nutz });
    } catch (e) {
      S.P = null;
      merk(e);
    }
    faerbe();
    male();
    neu();
  }
  const merk = e => {
    if (!S.fehler) {
      S.fehler = String((e && e.stack) || e);
      console.warn('GGFREI', e);
    }
  };
  const neu = () => gg() && GG.neu && GG.neu();
  // everything found, the worst first: [{ i, stufe, text, hilft, rechnung }]
  function befunde(E) {
    if (!E) return [];
    const out = [];
    for (const g of E.gesamt) out.push(Object.assign({ i: 0 }, g));
    for (const [i, t] of E.teile) for (const m of t.L) out.push(Object.assign({}, m, { i }));
    const rang = { luft: 0, steht: 1, unten: 1, oben: 1, ende: 1, wackelt: 2, kippt: 2 };
    return out.sort((a, b) => b.stufe - a.stufe || (rang[a.k] ?? 5) - (rang[b.k] ?? 5));
  }
  // ---------------- what is chosen ----------------
  const sel = () => {
    const s = gg() && GG.sel;
    if (!s || s.art !== 'freiteil') return new Set();
    const [id, ids] = String(s.id).split(':');
    return +id === S.id
      ? new Set(
          (ids || '')
            .split(',')
            .map(Number)
            .filter(i => S.L.some(p => p.i === i))
        )
      : new Set();
  };
  function waehle(ids) {
    const L = [...ids];
    if (!gg() || !S.id) return;
    if (L.length) GG.waehle('freiteil', S.id + ':' + L.join(','));
    else GG.waehle('bau', S.id);
    zeigeWahl();
    male();
  }
  const teil = i => S.L.find(p => p.i === i) || null;
  // ---------------- over the building: the ghost of what would be set, what is chosen with its knobs, what gives way ----------------
  let G = null,
    MA = null;
  function mats() {
    if (MA) return MA;
    const m = (color, opacity, o = {}) =>
      plain(
        Object.assign(
          {
            color,
            emissive: color,
            emissiveIntensity: 0.35,
            roughness: 1,
            transparent: true,
            opacity,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          },
          o
        )
      );
    MA = {
      geist: m(0xf4c542, 0.55),
      wahl: m(0xffd84d, 0.42),
      rot: m(0xe5352b, 0.55),
      gelb: m(0xff9f2e, 0.42),
      gut: m(0x54d17a, 0.5),
      knopf: m(0xffffff, 0.95, { depthTest: false, emissiveIntensity: 0.9 }),
    };
    return MA;
  }
  const GRUPPEN = ['geist', 'wahl', 'rot', 'gelb', 'gut'];
  function buehne() {
    if (!G) {
      G = new THREE.Group();
      G.name = 'ggfrei';
      G.userData.M = {};
    }
    if (!G.parent) scene.add(G);
    const L = LIVE(S.id);
    if (L) {
      G.position.copy(L.group.position);
      G.rotation.copy(L.group.rotation);
      G.updateMatrixWorld(true);
    }
    return G;
  }
  // one mesh per colour: its geometry is made anew only when what it shows changes
  function haut(wer, geos) {
    const g = buehne(),
      M = g.userData.M,
      m = M[wer];
    if (m) {
      g.remove(m);
      m.geometry.dispose();
      delete M[wer];
    }
    if (!geos || !geos.length) return null;
    const geo = geos.length > 1 ? BufferGeometryUtils.mergeGeometries(geos, false) : geos[0];
    if (geos.length > 1) for (const q of geos) q.dispose();
    if (!geo) return null;
    geo.computeBoundingSphere();
    const n = new THREE.Mesh(geo, mats()[wer]);
    n.name = 'ggfrei-' + wer;
    n.castShadow = n.receiveShadow = false;
    n.renderOrder = 3;
    M[wer] = n;
    g.add(n);
    markDirty();
    return n;
  }
  const geoVon = L => GBBAU.build('frei', { teile: L }).parts.map(p => GB3D.geoOf(p));
  const geoAus = ids => (S.B ? S.B.parts.filter(p => ids.has(p.f)).map(p => GB3D.geoOf(p)) : []);
  function faerbe() {
    const rot = new Set(),
      gelb = new Set();
    if (S.P) {
      for (const [i, t] of S.P.teile) if (t.stufe) (t.stufe > 1 ? rot : gelb).add(i);
      for (const g of S.P.gesamt) if (g.i && g.stufe > 1) rot.add(g.i);
    }
    haut('rot', rot.size ? geoAus(rot) : null);
    haut('gelb', gelb.size ? geoAus(gelb) : null);
  }
  // the knobs of the one part chosen
  let KN = null;
  function knoepfe(p) {
    const g = buehne();
    if (!KN) {
      KN = { g: new THREE.Group(), geo: new THREE.SphereGeometry(1, 16, 12), L: [] };
      KN.g.name = 'ggfrei-knoepfe';
    }
    if (KN.g.parent !== g) g.add(KN.g);
    KN.L = p ? RA.griffe(p) : [];
    while (KN.g.children.length < KN.L.length) {
      const m = new THREE.Mesh(KN.geo, mats().knopf);
      m.renderOrder = 6;
      KN.g.add(m);
    }
    KN.g.children.forEach((m, i) => {
      m.visible = i < KN.L.length;
      if (m.visible) m.position.set(KN.L[i].q[0], KN.L[i].q[2], -KN.L[i].q[1]);
    });
    groesse();
    markDirty();
  }
  // (always about the same size on the page)
  function groesse() {
    if (!KN || !KN.L.length) return;
    for (const m of KN.g.children)
      if (m.visible) m.scale.setScalar(klemm(m.getWorldPosition(V3).distanceTo(cam.position) * 0.0105, 0.02, 0.6));
  }
  function zeigeWahl() {
    if (!S.id) return;
    const ids = sel();
    haut('wahl', ids.size ? geoAus(ids) : null);
    knoepfe(ids.size === 1 && !zuFuss() && !S.k ? teil([...ids][0]) : null);
  }
  function geistWeg() {
    S.hat = S.von = null;
    S.key = S.hk = '';
    if (G) haut('geist', null);
    schild('');
  }
  // ---------------- what is in the hand ----------------
  const optVon = k => {
    const A = ARTEN[k],
      o = OPT[k] || (OPT[k] = {});
    if (!o.q) o.q = A.form === 'flaeche' ? [A.q[0], A.q[1]] : A.q.slice();
    if (!o.v && A.V) o.v = A.V[0][0];
    return o;
  };
  function nimm(k) {
    if (gg() && GG.armiert) GG.arm(null);
    S.k = S.k === k && !S.hand ? null : k;
    S.hand = null;
    S.dreh = 0;
    geistWeg();
    if (S.k && sel().size) GG.waehle('bau', S.id);
    zeigeWahl();
    male();
    markDirty();
  }
  // a part taken up on foot: it stands where it stood until the click sets it somewhere else
  function nimmAuf(i) {
    const p = teil(i);
    if (!p) return;
    const o = optVon(p.k);
    o.q = ARTEN[p.k].form === 'flaeche' ? [o.q[0], p.q[1]] : p.q.slice();
    if (p.v) o.v = p.v;
    S.k = p.k;
    S.hand = i;
    S.dreh = p.r || 0;
    S.handL = F.steht(p) || F.istBlock(p) ? F.v.len(F.v.sub(p.b, p.a)) : 0;
    geistWeg();
    haut('wahl', geoAus(new Set([i])));
    male();
  }
  function leg() {
    if (!S.k) return false;
    S.k = null;
    S.hand = null;
    geistWeg();
    zeigeWahl();
    male();
    return true;
  }
  const ohneHand = () => (S.hand ? S.L.filter(p => p.i !== S.hand) : S.L);
  function schlage(z, von) {
    const o = optVon(S.k);
    return RA.vorschlag(ohneHand(), S.k, z, {
      q: o.q,
      v: o.v,
      l: S.hand && S.handL ? S.handL : o.l || 0,
      s: o.s || 0,
      dreh: S.dreh,
      von,
      boden,
    });
  }
  // the ghost follows the pointer (the crosshair): looked at anew only when something moved
  function folge(e) {
    const k = [
      e ? e.clientX : '',
      e ? e.clientY : '',
      P.az,
      P.el,
      P.r,
      P.tgt,
      P.x,
      P.y,
      P.yaw,
      P.pitch,
      S.k,
      S.hand,
      S.dreh,
      JSON.stringify(OPT[S.k]),
      !!S.von,
    ].join();
    if (k === S.key) return;
    S.key = k;
    const z = trifft(strahl(e), S.hand ? new Set([S.hand]) : null);
    S.ziel = z;
    let h = null;
    if (z)
      try {
        h = schlage(z, S.von);
      } catch (er) {
        merk(er);
      }
    S.hat = h;
    const hk = h ? JSON.stringify(h.teile) : '';
    if (hk !== S.hk) {
      S.hk = hk;
      haut('geist', h ? geoVon(h.teile) : null);
    }
    schild(
      h
        ? `<b>${esc(name(S.k))}</b> ${esc(F.mass(h.teile[h.teile.length - 1]))}<i>${esc(h.fang)}</i>`
        : z
          ? `<b>${esc(name(S.k))}</b><i>${esc(TIPP[S.k])}</i>`
          : '',
      !h
    );
  }
  function setze() {
    const h = S.hat;
    if (!h) return false;
    let i = F.frei(S.L);
    const alt = ohneHand(),
      N = h.teile.map((p, j) => Object.assign({}, p, { i: S.hand && j === h.teile.length - 1 ? S.hand : i++ })),
      k = S.k,
      war = S.hand;
    if (alt.length + N.length > F.MAX) {
      melde(`Mehr als ${F.MAX} Teile in einem Bau gehen nicht – einen zweiten daneben anfangen.`);
      return false;
    }
    S.von = null;
    S.key = S.hk = '';
    haut('geist', null);
    schreibe(alt.concat(N));
    S.gesetzt++;
    klang(k);
    if (war) leg();
    KERN.emit('gbfrei:gesetzt', { id: S.id, k, n: N.length });
    return true;
  }
  // ---------------- doing something with what is chosen ----------------
  function aendere(f) {
    const ids = sel();
    if (!ids.size) return false;
    const r = f(ids);
    if (!r) return false;
    const L = Array.isArray(r) ? r : r.L,
      n = Array.isArray(r) ? ids : r.ids;
    schreibe(L);
    waehle(n);
    return true;
  }
  const stufeQ = (p, d) => {
    const A = ARTEN[p.k];
    if (A.form === 'flaeche') {
      const D = A.D,
        j = D.reduce((b, v, i) => (Math.abs(v - p.q[1]) < Math.abs(D[b] - p.q[1]) ? i : b), 0);
      return [p.q[0], D[klemm(j + d, 0, D.length - 1)]];
    }
    const Q = A.Q,
      fl = q => q[0] * 1000 + q[1],
      j = Q.reduce((b, v, i) => (Math.abs(fl(v) - fl(p.q)) < Math.abs(fl(Q[b]) - fl(p.q)) ? i : b), 0);
    return Q[klemm(j + d, 0, Q.length - 1)].slice();
  };
  // thicker, thinner – a lying timber keeps its lower side where it lies
  function staerke(d) {
    if (S.k) {
      const o = optVon(S.k);
      o.q = stufeQ({ k: S.k, q: o.q }, d);
      S.key = '';
      male();
      return true;
    }
    return aendere(ids =>
      S.L.map(p => {
        if (!ids.has(p.i)) return p;
        return mitQ(p, stufeQ(p, d));
      })
    );
  }
  function mitQ(p, q) {
    const n = Object.assign({}, p, { q });
    if ((F.istStab(p) || F.istFlaeche(p)) && !F.steht(p) && p.k !== 'strebe') {
      const w = F.rahmen(p).w,
        h = (q[1] - p.q[1]) / 200,
        s = w[2] < 0 ? -1 : 1;
      n.a = F.v.add(p.a, F.v.mul(w, h * s)).map(mm);
      n.b = F.v.add(p.b, F.v.mul(w, h * s)).map(mm);
    }
    return n;
  }
  function art(v) {
    if (S.k) {
      optVon(S.k).v = v;
      S.key = '';
      male();
      return true;
    }
    return aendere(ids => S.L.map(p => (ids.has(p.i) ? Object.assign({}, p, { v }) : p)));
  }
  // longer, shorter (cm): posts and blocks at their head, everything else at its end; ropes: the sag
  function laenge(d) {
    if (S.k) {
      const o = optVon(S.k),
        A = ARTEN[S.k];
      if (A.form === 'seil') o.s = klemm(mm((o.s || 0) + d), 0, 1.5);
      else if (S.k === 'pfosten' || S.k === 'rund' || A.form === 'block') {
        const l0 =
          o.l ||
          (S.hat && S.hat.teile.length
            ? F.v.len(F.v.sub(S.hat.teile[S.hat.teile.length - 1].b, S.hat.teile[S.hat.teile.length - 1].a))
            : A.lang[2]);
        o.l = klemm(Math.round((l0 + d) * 20) / 20, A.lang[0], A.lang[1]);
      } else return false;
      S.key = '';
      male();
      return true;
    }
    return aendere(ids =>
      S.L.map(p => {
        if (!ids.has(p.i)) return p;
        const A = ARTEN[p.k],
          r = F.rahmen(p);
        if (A.form === 'seil')
          return Object.assign({}, p, { s: klemm(mm((p.s || 0) + d), p.k === 'seil' ? 0 : r.L * 0.04, r.L * 0.35) });
        const l = klemm(r.L + d, A.lang[0], A.lang[1]),
          hoch = p.a[2] > p.b[2] && F.steht(p) ? 'a' : 'b';
        return hoch === 'a'
          ? Object.assign({}, p, { a: F.v.add(p.b, F.v.mul(r.u, -l)).map(mm) })
          : Object.assign({}, p, { b: F.v.add(p.a, F.v.mul(r.u, l)).map(mm) });
      })
    );
  }
  function drehe(w) {
    if (S.k) {
      S.dreh = ((((S.dreh + w) % 360) + 540) % 360) - 180;
      S.key = '';
      male();
      return true;
    }
    return aendere(ids => RA.drehe(S.L, ids, w));
  }
  // R: things that stand by 15°, what lies by 90° (with Shift the other way, what lies by 15°)
  function rTaste(shift) {
    if (S.k) return drehe(shift ? -15 : 15);
    const ids = sel(),
      liegt = S.L.some(p => ids.has(p.i) && !F.steht(p) && !F.istBlock(p));
    return ids.size ? drehe(liegt ? (shift ? 15 : 90) : shift ? -15 : 15) : false;
  }
  const kopiere = () =>
    aendere(ids => {
      const p = teil([...ids][0]),
        r = F.rahmen(p),
        d =
          ids.size === 1 && F.istStab(p) && F.liegt(p)
            ? F.v.mul(r.v, p.k === 'brett' ? p.q[0] / 100 + 0.006 : 0.6)
            : [F.steht(p) ? 1 : 0.6, 0, 0],
        K = RA.kopie(S.L, ids, d);
      return K;
    });
  const spiegele = achse =>
    aendere(ids => {
      const r = RA.spiegele(S.L, ids, achse);
      if (!r.ids.size) {
        melde('Gegenüber steht schon das Gleiche.');
        return null;
      }
      return r;
    });
  const fuelle = () =>
    aendere(ids => {
      const i = [...ids][0],
        p = teil(i),
        r = p && RA.reihe(S.L, i, p.k === 'brett' ? 0 : 0.6);
      if (!r) {
        melde(
          p && F.istStab(p) && F.liegt(p)
            ? 'Hier ist die Reihe schon voll.'
            : 'Auffüllen geht mit einem Balken oder Brett, das auf anderen liegt.'
        );
        return null;
      }
      klang(p.k);
      return r;
    });
  function loesche() {
    const ids = sel();
    if (!ids.size) return false;
    schreibe(RA.loesche(S.L, ids));
    waehle([]);
    return true;
  }
  const rueck = (dx, dy, dz) => aendere(ids => RA.schiebe(S.L, RA.paar(S.L, ids), [dx, dy, dz]));
  // the smallest changes that make it hold (gbau/gb_frei_hilf.js) – one step of the undo; what is new or changed shines green for a moment
  function repariere() {
    if (!S.id) return null;
    const vor = new Map(S.L.map(p => [p.i, JSON.stringify(p)]));
    let r = null;
    try {
      r = GBFREIHILF.repariere(S.L, { boden, nutz: S.B.o.nutz });
    } catch (e) {
      merk(e);
    }
    if (!r || !r.schritte.length) {
      melde('Dafür kenne ich keine einfache Hilfe. Der Satz oben sagt, woran es liegt.');
      return r;
    }
    schreibe(r.L);
    const neue = new Set(S.L.filter(p => vor.get(p.i) !== JSON.stringify(p) || !vor.has(p.i)).map(p => p.i)),
      gem = new Set(r.L.filter(p => vor.get(p.i) !== JSON.stringify(p)).map(p => p.i));
    haut('gut', geoAus(neue.size < S.L.length ? neue : gem));
    S.gutBis = performance.now() + 2600;
    klang('balken');
    const T = r.schritte.map(s => (typeof s === 'string' ? s : s.text));
    melde('Repariert: ' + T.slice(0, 3).join(' · ') + (T.length > 3 ? ` · und ${T.length - 3} weitere` : ''), 9000);
    KERN.emit('gbfrei:repariert', { id: S.id, n: T.length });
    return r;
  }
  function melde(t, ms = 5000) {
    S.meld = { t, bis: performance.now() + ms };
    male();
  }
  // ---------------- open and close ----------------
  function oeffne(id, o = {}) {
    const it = item(id),
      L = LIVE(id);
    if (!it || !L || it.typ !== 'frei' || !an()) return false;
    if (S.id && S.id !== id) schliesse(true);
    S.id = id;
    S.P = null;
    S.k = S.hand = S.zug = S.ab = S.von = S.meld = null;
    document.body.dataset.ggfrei = '1';
    lies();
    // the ground here is not level: the footings go to it, the posts grow or shrink – the deck stays level
    const g = RA.gelaende(S.L, boden);
    if (g.n && g.max > 0.02) {
      const f = () => schreibe(g.L);
      f();
      melde(`Ans Gelände angepasst: ${g.n} ${g.n === 1 ? 'Teil' : 'Teile'} bis zu ${de(g.max * 100, 0)} cm.`);
    }
    if (!zuFuss()) {
      if (P.mode !== 'orbit') GG.ansicht('vogel');
      if (!o.bleib) schau();
    }
    if (GG.armiert) GG.arm(null);
    GG.waehle('bau', id);
    if (!S.L.length || o.k) nimm(o.k || 'pfosten');
    male();
    KERN.emit('gbfrei:offen', { id, an: true });
    return true;
  }
  function schau() {
    const it = item(S.id),
      L = LIVE(S.id),
      o = L.B.o,
      r = Math.max(o.w, o.d, o.h * 1.2) * 1.35 + 4.2;
    GG.schau(it.x, it.y, L.gz + Math.min(o.h, 4) * 0.45, r, 24, it.az - 90 + 32);
  }
  function schliesse(still) {
    if (!S.id) return;
    const id = S.id;
    S.id = 0;
    S.k = S.hand = S.zug = S.ab = S.von = S.hat = S.P = S.B = S.meld = null;
    S.L = [];
    S.key = S.hk = '';
    delete document.body.dataset.ggfrei;
    if (G) {
      for (const w of GRUPPEN) haut(w, null);
      if (KN) {
        KN.L = [];
        for (const m of KN.g.children) m.visible = false;
      }
      if (G.parent) G.parent.remove(G);
    }
    schild('');
    male();
    markDirty(true);
    if (!still && an() && GG.sel && GG.sel.art === 'freiteil') GG.waehle('bau', id);
    KERN.emit('gbfrei:offen', { id, an: false });
    neu();
  }
  // ---------------- the bar and the label over the picture ----------------
  let EL = null,
    SCH = null;
  function leiste() {
    if (EL && EL.isConnected) return EL;
    const host = (document.getElementById('gghebel') || stage).parentNode;
    EL = document.createElement('div');
    EL.id = 'ggfrei';
    EL.setAttribute('aria-label', 'Baukasten');
    EL.hidden = true;
    for (const [c, r, l] of [
      ['gf-stand', 'status', ''],
      ['gf-wahl', '', ''],
      ['gf-teile', 'toolbar', 'Teile'],
    ]) {
      const d = document.createElement('div');
      d.className = c;
      if (r) d.setAttribute('role', r);
      if (l) d.setAttribute('aria-label', l);
      EL.appendChild(d);
    }
    host.appendChild(EL);
    SCH = document.createElement('div');
    SCH.id = 'ggfrei-schild';
    SCH.hidden = true;
    host.appendChild(SCH);
    EL.addEventListener('click', e => {
      const b = e.target.closest('[data-gf]');
      if (b) tue(b.dataset.gf, b.dataset.w);
    });
    for (const t of ['pointerdown', 'mousedown', 'wheel'])
      EL.addEventListener(t, e => e.stopPropagation(), { passive: true });
    return EL;
  }
  function schild(h, matt) {
    if (!SCH) return;
    if (SCH.innerHTML !== h) SCH.innerHTML = h;
    SCH.hidden = !h;
    SCH.classList.toggle('matt', !!matt);
    if (!h) return;
    const r = SCH.parentNode.getBoundingClientRect(),
      m = zuFuss() ? null : S.maus,
      x = m ? m.clientX - r.left : r.width / 2,
      y = m ? m.clientY - r.top : r.height / 2;
    SCH.style.transform = `translate(${Math.round(Math.min(x + 18, r.width - 330))}px,${Math.round(y + 20)}px)`;
  }
  const fuell = (el, h) => {
    if (el.dataset.h !== h) {
      el.dataset.h = h;
      el.innerHTML = h;
    }
  };
  const kn = (a, w, t, o = {}) =>
    `<button type="button" class="${o.c || 'gg-chip sm'}${o.on ? ' on' : ''}" data-gf="${a}"${w != null ? ` data-w="${esc(w)}"` : ''}${o.t ? ` title="${esc(o.t)}" aria-label="${esc(o.t)}"` : ''}${o.on != null ? ` aria-pressed="${!!o.on}"` : ''}>${t}</button>`;
  // section, variant, length of a kind in the hand or of the parts chosen
  function wahlHtml() {
    const ids = sel(),
      ps = S.k ? null : S.L.filter(p => ids.has(p.i)),
      p = S.k ? null : ps[0],
      k = S.k || (p && ps.every(q => q.k === p.k) ? p.k : null);
    if (!S.k && !p) return '';
    const A = k ? ARTEN[k] : null,
      o = S.k ? optVon(S.k) : p,
      q = o.q;
    let h = `<b>${esc(k ? (ps && ps.length > 1 ? `${ps.length} ${A.viele}` : name(k)) : `${ps.length} Teile`)}</b>`;
    if (A) {
      const t =
        A.form === 'flaeche'
          ? k === 'glas'
            ? de(q[1] * 10, 0) + ' mm'
            : de(q[1], 1) + ' cm'
          : k === 'gelaender'
            ? de(q[1], 0) + ' cm hoch'
            : ['treppe', 'leiter', 'haengesteg'].includes(k)
              ? de(q[0], 0) + ' cm breit'
              : F.quer(S.k ? Object.assign({ k, v: o.v, a: [0, 0, 0], b: [0, 0, 1] }, { q }) : p);
      h += `<span class="gf-st">${kn('dick', -1, '−', { c: 'gg-sq sm', t: 'Dünner, kleiner (Umschalt + Mausrad)' })}<span>${esc(t)}</span>${kn('dick', 1, '+', { c: 'gg-sq sm', t: 'Dicker, größer (Umschalt + Mausrad)' })}</span>`;
      if (A.V) h += A.V.map(([v, n]) => kn('art', v, esc(VKURZ[v] || n), { on: o.v === v, t: n })).join('');
      const seil = A.form === 'seil',
        l = S.k
          ? seil
            ? o.s
              ? de(o.s * 100, 0) + ' cm Durchhang'
              : k === 'seil'
                ? 'straff'
                : 'Durchhang von selbst'
            : S.k === 'pfosten' || S.k === 'rund' || A.form === 'block'
              ? o.l
                ? de(o.l) + ' m hoch'
                : 'Höhe von selbst'
              : ''
          : seil
            ? de((p.s || 0) * 100, 0) + ' cm Durchhang'
            : de(F.v.len(F.v.sub(p.b, p.a))) + ' m';
      if (l && k !== 'fundament')
        h += `<span class="gf-st">${kn('lang', seil ? -0.05 : -0.05, '−', { c: 'gg-sq sm', t: seil ? 'Straffer' : 'Kürzer' })}<span>${esc(l)}</span>${kn('lang', 0.05, '+', { c: 'gg-sq sm', t: seil ? 'Mehr Durchhang' : 'Länger' })}</span>`;
    }
    if (p)
      h +=
        kn('dreh', '', ic('rotr', 14), { c: 'gg-sq sm', t: 'Drehen (R)' }) +
        kn('kopie', '', ic('copy', 14), { c: 'gg-sq sm', t: 'Kopie daneben (Strg+D)' }) +
        kn('spiegel', 'x', 'Spiegeln', { t: 'Auf die andere Seite spiegeln (M, mit Umschalt nach hinten)' }) +
        (ps.length === 1 && F.istStab(p) && F.liegt(p)
          ? kn('fuell', '', 'Reihe füllen', { t: 'Bis zum Ende mit gleichen Teilen auffüllen (F)' })
          : '') +
        kn('weg', '', ic('trash', 14), { c: 'gg-sq sm', t: 'Entfernen (Entf)' });
    else if (S.hand) h += '<span class="gg-leise">klicken setzt es woanders hin · Q legt es zurück</span>';
    return h;
  }
  function standHtml() {
    const now = performance.now();
    if (S.meld && S.meld.bis < now) S.meld = null;
    const E = S.P,
      B = befunde(E),
      b = B[0],
      lv = E ? E.stufe : 0,
      fk = E && E.fakten;
    let h = `<div class="gf-satz lv${E ? lv : 'x'}"><i aria-hidden="true"></i>`;
    if (S.meld) h += `<span>${esc(S.meld.t)}</span>`;
    else if (!E) h += '<span>wird gerechnet …</span>';
    else if (!b)
      h += `<span><b>Hält.</b> ${S.L.length} Teile, ${fk.kg > 999 ? de(fk.kg / 1000, 1) + ' t' : Math.round(fk.kg) + ' kg'} über dem Boden</span>`;
    else
      h += `<button type="button" data-gf="zeig" data-w="${b.i || 0}" title="${esc((b.hilft ? 'Was hilft: ' + b.hilft + '\n' : '') + (b.rechnung || ''))}"><b>${lv > 1 ? 'Hält nicht:' : b.recht ? 'Vorschrift:' : 'Knapp:'}</b> ${esc(b.text)}${B.length > 1 ? ` <em>+${B.length - 1}</em>` : ''}</button>`;
    h += '</div>';
    if (E && lv && !b.recht)
      h += kn('rep', '', 'Reparieren', { c: 'gg-btn sm acc', t: 'Die kleinste Änderung, mit der es hält' });
    h += kn('fertig', '', 'Fertig', { c: 'gg-btn sm pri', t: 'Baukasten schließen (Esc)' });
    return h;
  }
  function male() {
    if (!S.id) {
      if (EL) EL.hidden = true;
      return;
    }
    const el = leiste(),
      [a, b, c] = el.children;
    el.hidden = false;
    fuell(a, standHtml());
    const w = wahlHtml();
    fuell(
      b,
      w ||
        `<span class="gg-leise">${zuFuss() ? 'Mausrad oder 1–9 wählt ein Teil, Klick auf ein Teil nimmt es auf' : 'Ein Teil unten wählen und setzen – oder ein stehendes anklicken und ziehen'}</span>`
    );
    fuell(
      c,
      ORDER.map((k, i) =>
        kn('teil', k, bild(k) + `<span>${esc(name(k))}</span>`, {
          c: 'gf-t',
          on: S.k === k,
          t: ARTEN[k].text + (i < 9 ? ` (${i + 1})` : ''),
        })
      ).join('')
    );
  }
  function tue(a, w) {
    if (!S.id && a !== 'auf') return;
    if (a === 'teil') nimm(w);
    else if (a === 'dick') staerke(+w);
    else if (a === 'art') art(w);
    else if (a === 'lang') laenge(+w);
    else if (a === 'dreh') rTaste(false);
    else if (a === 'kopie') kopiere();
    else if (a === 'spiegel') spiegele(w || 'x');
    else if (a === 'fuell') fuelle();
    else if (a === 'weg') loesche();
    else if (a === 'rep') repariere();
    else if (a === 'fertig') schliesse();
    else if (a === 'zeig') {
      if (+w) {
        leg();
        waehle([+w]);
        const p = teil(+w);
        if (p && P.mode === 'orbit') {
          const m = F.v.mitte(p.a, p.b),
            L = LIVE(S.id),
            q = GB3D.toSite(L.r, m[0], m[1]);
          GG.schau(q[0], q[1], L.gz + m[2], Math.min(P.r, 9), null, null);
        }
      } else waehle([]);
    }
    markDirty();
  }
  // ---------------- pointer (capture at the window: before the camera, the other hands and the game) ----------------
  const imBild = e => e.target === CV;
  const da = () => !!S.id && an() && !(HUD.open || HUD.invOpen);
  const nimmtEs = e => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // the knob under the pointer
  function knopfUnter(e) {
    if (!KN || !KN.L.length) return null;
    let b = null;
    for (const g of KN.L) {
      const q = pixel(g.q),
        d = q ? Math.hypot(q[0] - e.clientX, q[1] - e.clientY) : 1e9;
      if (d < 15 && (!b || d < b.d)) b = { g, d };
    }
    return b && b.g;
  }
  function zugAn(e, i, g) {
    const ids = sel(),
      R = strahl(e);
    if (g) {
      S.zug = { art: 'griff', i, g, x: e.clientX, y: e.clientY, L0: S.L, neu: null };
    } else {
      const h = RA.strahl(S.L, R.o, R.d);
      S.zug = {
        art: 'schieb',
        i,
        q0: h ? h.q : F.v.mitte(teil(i).a, teil(i).b),
        x: e.clientX,
        y: e.clientY,
        L0: S.L,
        wer: ids.has(i) ? ids : null,
        d: [0, 0, 0],
      };
    }
    try {
      CV.setPointerCapture(e.pointerId);
    } catch (er) {}
  }
  function zugLauf(e) {
    const Z = S.zug;
    if (!Z.bewegt && Math.hypot(e.clientX - Z.x, e.clientY - Z.y) < 5) return;
    if (!Z.bewegt) {
      Z.bewegt = true;
      if (Z.art === 'schieb') {
        if (!Z.wer) {
          waehle([Z.i]);
          Z.wer = new Set([Z.i]);
        }
        Z.ids = e.altKey ? Z.wer : RA.paar(S.L, Z.wer);
        haut('wahl', geoAus(Z.ids));
        knoepfe(null);
      }
    }
    applyCam();
    const R = strahl(e);
    if (Z.art === 'schieb') {
      let d = null;
      if (e.shiftKey || Math.abs(R.d[2]) < 0.1) {
        // up and down: where the ray passes the plumb line through the place taken hold of
        const n = F.v.eins([R.d[0], R.d[1], 0]),
          f = F.v.dot(R.d, n),
          t = F.v.dot(F.v.sub(Z.q0, R.o), n) / (Math.abs(f) < 1e-6 ? 1e-6 : f);
        d = [Z.d[0], Z.d[1], R.o[2] + R.d[2] * t - Z.q0[2]];
        d = RA.fangeSchub(Z.L0, Z.ids, d, { z: true, frei: e.altKey });
      } else {
        const q = RA.ebene(R.o, R.d, Z.q0[2]);
        if (!q || Math.hypot(q[0] - Z.q0[0], q[1] - Z.q0[1]) > 40) return;
        d = [q[0] - Z.q0[0], q[1] - Z.q0[1], Z.d[2]];
        d = RA.fangeSchub(Z.L0, Z.ids, d, { frei: e.altKey });
      }
      Z.d = d;
      const m = G && G.userData.M.wahl;
      if (m) m.position.set(d[0], d[2], -d[1]);
      schild(
        `<b>${Z.ids.size > 1 ? Z.ids.size + ' Teile' : esc(name(teil(Z.i).k))}</b> ${de(Math.hypot(d[0], d[1]))} m${Math.abs(d[2]) > 0.001 ? `, ${d[2] > 0 ? 'hoch' : 'runter'} ${de(Math.abs(d[2]) * 100, 0)} cm` : ''}<i>Umschalt: hoch und runter · Alt: ohne Einrasten</i>`
      );
    } else {
      const p = teil(Z.i),
        A = ARTEN[p.k],
        schraeg = A.form === 'seil' || p.k === 'strebe' || (p.k === 'rund' && !F.steht(p) && !F.liegt(p));
      let q = null;
      if (Z.g.art === 's') {
        const n = F.v.eins([R.d[0], R.d[1], 0]),
          t = F.v.dot(F.v.sub(Z.g.q, R.o), n) / (F.v.dot(R.d, n) || 1e-6);
        q = F.v.add(R.o, F.v.mul(R.d, t));
      } else if (schraeg || e.altKey) {
        const z = trifft(R, new Set([p.i]));
        q = z && z.i ? z.q : RA.ebene(R.o, R.d, Z.g.q[2]);
      } else {
        // along the part: the point of its line nearest to the ray
        const u = Z.g.u,
          w = F.v.sub(Z.g.q, R.o),
          b = F.v.dot(u, R.d),
          n = 1 - b * b;
        if (n < 1e-4) return;
        const t = (b * F.v.dot(w, R.d) - F.v.dot(w, u)) / n;
        q = F.v.add(Z.g.q, F.v.mul(u, t));
      }
      if (!q) return;
      const n = RA.ziehe(Z.L0, p.i, Z.g.art, q, { frei: schraeg || e.altKey });
      if (!n) return;
      const k = JSON.stringify(n);
      if (k !== Z.k) {
        Z.k = k;
        Z.neu = n;
        haut('wahl', geoVon([n]));
      }
      schild(`<b>${esc(name(n.k))}</b> ${esc(F.mass(n))}`);
    }
    markDirty();
  }
  function zugEnde(ab) {
    const Z = S.zug;
    S.zug = null;
    schild('');
    if (!Z) return;
    if (!ab && Z.bewegt) {
      if (Z.art === 'schieb' && (Z.d[0] || Z.d[1] || Z.d[2])) {
        let L = RA.schiebe(Z.L0, Z.ids, Z.d);
        // nothing below it any more: it goes down (or up a little) onto what is there
        if (!RA.getragen(L, Z.ids, { boden })) L = RA.ablegen(L, Z.ids, { boden });
        schreibe(L);
        klang(teil(Z.i) ? teil(Z.i).k : 'balken');
        return waehle(Z.wer);
      }
      if (Z.art === 'griff' && Z.neu) {
        schreibe(Z.L0.map(p => (p.i === Z.i ? Z.neu : p)));
        return waehle([Z.i]);
      }
    }
    zeigeWahl();
  }
  window.addEventListener(
    'pointerdown',
    e => {
      if (!da()) return;
      if (zuFuss()) {
        const fest = HUD.LOCK.on;
        if (!fest && !imBild(e)) return;
        // (the first click catches the mouse, as in the game)
        if (!fest && HUD.LOCK.want && HUD.LOCK.fail < 3 && CV.requestPointerLock && e.pointerType === 'mouse') return;
        if (PLAY.seated && PLAY.seated()) return;
        if (e.button === 2) {
          if (leg()) nimmtEs(e);
          return;
        }
        if (e.button !== 0) return;
        nimmtEs(e);
        if (S.k) {
          S.key = '';
          folge(null);
          if (
            RA.ZIEHEN.has(S.k) &&
            ['seil', 'strebe', 'rund'].includes(S.k) &&
            !S.von &&
            S.ziel &&
            (S.k === 'seil' || !S.hat)
          ) {
            // two clicks: from here to there
            S.von = S.ziel;
            S.key = '';
            melde(`${name(S.k)}: jetzt das andere Ende anklicken.`, 6000);
          } else if (!setze()) melde(TIPP[S.k], 3500);
        } else {
          const z = trifft(strahl(null));
          if (z && z.i) nimmAuf(z.i);
        }
        return;
      }
      if (P.mode !== 'orbit' || !imBild(e)) return;
      S.maus = { clientX: e.clientX, clientY: e.clientY };
      S.ab = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button, shift: e.shiftKey };
      if (e.button !== 0) return;
      applyCam();
      if (S.k) {
        // drawn from one part to another (the button held); on free ground the camera turns as ever
        if (RA.ZIEHEN.has(S.k) && !S.hand) {
          const z = trifft(strahl(e));
          if (z && (z.i || S.k === 'seil')) {
            S.ab.von = z;
            nimmtEs(e);
            try {
              CV.setPointerCapture(e.pointerId);
            } catch (er) {}
          }
        }
        return;
      }
      const g = knopfUnter(e);
      if (g) {
        zugAn(e, [...sel()][0], g);
        return nimmtEs(e);
      }
      const z = trifft(strahl(e));
      if (z && z.i) {
        zugAn(e, z.i, null);
        nimmtEs(e);
      }
    },
    true
  );
  window.addEventListener(
    'pointermove',
    e => {
      if (!S.id) return;
      S.maus = an() && (imBild(e) || S.zug) ? { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey } : null;
      if (S.zug) {
        e.stopImmediatePropagation();
        if (e.buttons === 0) return zugEnde(false);
        try {
          zugLauf(e);
        } catch (er) {
          merk(er);
        }
        return;
      }
      const A = S.ab;
      if (A && A.von) {
        e.stopImmediatePropagation();
        if (!S.von && Math.hypot(e.clientX - A.x, e.clientY - A.y) > 8) S.von = A.von;
      }
      if (S.k || S.zug) markDirty();
    },
    true
  );
  window.addEventListener(
    'pointerup',
    e => {
      if (!S.id || !an()) return;
      if (S.zug) {
        e.stopImmediatePropagation();
        const Z = S.zug;
        if (!Z.bewegt) {
          // a click: this part (Shift: this one too, or no longer)
          S.zug = null;
          const ids = sel();
          if (Z.art === 'griff') return zeigeWahl();
          if (e.shiftKey) {
            if (ids.has(Z.i)) ids.delete(Z.i);
            else ids.add(Z.i);
            waehle(ids);
          } else waehle([Z.i]);
          return;
        }
        zugEnde(false);
        return;
      }
      const A = S.ab;
      S.ab = null;
      if (!A || zuFuss() || P.mode !== 'orbit') return;
      const klick = Math.hypot(e.clientX - A.x, e.clientY - A.y) <= 6 && performance.now() - A.t < 700;
      S.maus = { clientX: e.clientX, clientY: e.clientY };
      if (A.von) e.stopImmediatePropagation();
      if (S.von) {
        S.key = '';
        folge(S.maus);
        if (!setze()) S.von = null;
        S.key = '';
        return;
      }
      if (!klick) return;
      if (A.b === 2) return void leg();
      if (A.b !== 0) return;
      if (S.k) {
        S.key = '';
        folge(S.maus);
        if (!setze()) melde(`${name(S.k)}: ${TIPP[S.k]}`, 4500);
      } else if (sel().size) waehle([]);
    },
    true
  );
  window.addEventListener('contextmenu', e => S.id && an() && imBild(e) && e.preventDefault(), true);
  let rad = 0,
    radT = 0;
  window.addEventListener(
    'wheel',
    e => {
      if (!da() || e.ctrlKey || (EL && EL.contains(e.target))) return;
      const fuss = zuFuss();
      if (!fuss && !(e.shiftKey && (S.k || sel().size) && imBild(e))) return;
      if (fuss && !(HUD.LOCK.on || imBild(e))) return;
      nimmtEs(e);
      const now = performance.now(),
        dl =
          (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) *
          (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
      if (now - radT > 300) rad = 0;
      radT = now;
      rad += dl;
      const n = Math.trunc(rad / 50);
      if (!n) return;
      rad -= n * 50;
      if (e.shiftKey) return void staerke(-Math.sign(n));
      const j = S.k ? ORDER.indexOf(S.k) : Math.sign(n) > 0 ? -1 : 0,
        k = ORDER[(j + Math.sign(n) + ORDER.length) % ORDER.length];
      S.k = S.hand = null;
      nimm(k);
    },
    { capture: true, passive: false }
  );
  // ---------------- per frame while a building is open ----------------
  KERN.tick(() => {
    if (!S.id) return;
    try {
      const L = LIVE(S.id),
        s = gg() && GG.sel;
      if (!an() || !item(S.id) || !L || P.mode === 'top') return schliesse();
      // something else chosen or taken in the hand: the kit closes
      if ((s && s.art !== 'freiteil' && !(s.art === 'bau' && s.id === S.id)) || (GG.armiert && !S.k))
        return schliesse(true);
      if (GG.armiert) GG.arm(null);
      if (L.B !== S.B) {
        lies();
        if (s && s.art === 'freiteil' && !sel().size) waehle([]);
      }
      buehne();
      applyCam();
      const now = performance.now();
      if (S.pT && now > S.pT && !S.zug) pruefe();
      if (S.meld && S.meld.bis < now) male();
      if (S.gutBis && now > S.gutBis) {
        S.gutBis = 0;
        haut('gut', null);
      }
      if (S.k && !S.zug) {
        if (zuFuss()) folge(null);
        else if (S.maus) folge(S.maus);
        else if (S.hat) geistWeg();
      }
      groesse();
      CV.style.cursor = zuFuss() ? '' : S.k ? 'crosshair' : S.zug && S.zug.bewegt ? 'grabbing' : '';
    } catch (e) {
      merk(e);
    }
  }, 'gg/gg_frei');
  KERN.on('gbau:geaendert', () => {
    if (S.id && LIVE(S.id) && LIVE(S.id).B !== S.B) lies();
  });
  KERN.on('gg:auswahl', () => S.id && zeigeWahl());
  // a free building just set from the shelf opens in the kit (the frame has drawn it by then)
  KERN.on('gg:gesetzt', d => {
    if (!d || d.art !== 'bau' || !/^(v:)?frei/.test(String(d.id))) return;
    const L = GBAU.state.items.filter(q => q.typ === 'frei'),
      it = L[L.length - 1];
    if (!it) return;
    let n = 0;
    const auf = () => {
      if (LIVE(it.id) && !(window.GGANSICHT && GGANSICHT.fliegt)) oeffne(it.id);
      else if (n++ < 200) requestAnimationFrame(auf);
    };
    requestAnimationFrame(auf);
  });
  // ---------------- on foot: E at a free building opens it in the kit ----------------
  const naehe = () => {
    if (S.id || !an() || !zuFuss()) return null;
    let b = null;
    for (const [id, L] of GB3D.LIVE) {
      const it = L.it;
      if (!it || it.typ !== 'frei') continue;
      const [x, y] = zuLokal(L, P.x, P.y),
        o = L.B.o,
        d = Math.hypot(Math.max(0, Math.abs(x) - o.w / 2), Math.max(0, Math.abs(y) - o.d / 2));
      if (d < 2.2 && (!b || d < b.d)) b = { id, d };
    }
    return b;
  };
  KERN.act({
    id: 'gbfrei:auf',
    r: 3,
    prio: -0.7,
    label: () => (naehe() ? 'Baukasten: hier weiterbauen' : null),
    pos: () => [P.x, P.y, P.feet + 1],
    run: () => {
      const b = naehe();
      if (b) oeffne(b.id, { bleib: true });
    },
  });
  // ---------------- the frame's parts: the shelf, the properties, keys ----------------
  const hinw = m =>
    `<li class="lv-${m.stufe > 1 ? 'warn' : 'hint'}"><details><summary><b>${m.stufe > 1 ? 'Hält nicht' : m.recht ? 'Vorschrift' : 'Knapp'}</b>${esc(m.text)}</summary><small>${m.hilft ? 'Was hilft: ' + esc(m.hilft) + '<br>' : ''}${esc(m.rechnung || '')}</small></details></li>`;
  const EHRLICH = 'Überschlägig gerechnet, ersetzt keinen Statiker.';
  // the building's result, also while it is not open: worked out once per building
  const GEM = new WeakMap();
  function ergebnis(id) {
    if (S.id === id) return S.P;
    const L = LIVE(id);
    if (!L) return null;
    if (!GEM.has(L.B)) {
      GEM.set(L.B, null);
      setTimeout(() => {
        try {
          GEM.set(L.B, GBFREISTATIK.pruefe(L.B.o.teile || [], { boden: bodenVon(L), nutz: L.B.o.nutz }));
        } catch (e) {
          merk(e);
        }
        neu();
      }, 60);
    }
    return GEM.get(L.B);
  }
  // (first in the queue: its keys come before those of the quick bar – and ask first whether a building is open in the kit)
  (window.GGQ = window.GGQ || [])[Array.isArray(window.GGQ) ? 'unshift' : 'push'](GR => {
    GR.eigenschaften.teil({
      id: 'frei',
      order: 11,
      fuer: s => s.art === 'bau' && !!item(s.id) && item(s.id).typ === 'frei',
      html(s) {
        const E = ergebnis(s.id),
          B = befunde(E),
          offen = S.id === s.id,
          f = E && E.fakten;
        return (
          `<h5 class="gg-mono">Hält es?</h5>` +
          (!E
            ? '<p class="gg-note"><span>wird gerechnet …</span></p>'
            : E.stufe < 2 && !B.filter(b => !b.recht).length
              ? `<p class="gg-note ok">${ic('check', 14)}<span>Hält: jedes Teil liegt auf, nichts biegt, knickt oder kippt zu weit.</span></p>`
              : '') +
          (B.length
            ? `<ul class="gb-warns">${B.slice(0, 6).map(hinw).join('')}</ul>${B.length > 6 ? `<p class="gb-hint">und ${B.length - 6} weitere</p>` : ''}`
            : '') +
          (f
            ? `<p class="gb-facts">${f.teile} Teile · ${f.kg > 999 ? de(f.kg / 1000, 1) + ' t' : Math.round(f.kg) + ' kg'} · gerechnet mit ${de(f.nutz, 0)} kN/m² Menschen und Schnee und Wind</p>`
            : '') +
          `<div class="gg-akt">${offen ? kn('fertig', '', 'Fertig', { c: 'gg-btn sm' }) : kn('auf', s.id, 'Weiterbauen', { c: 'gg-btn sm pri' })}${E && E.stufe > 1 ? kn('rep', s.id, 'Reparieren', { c: 'gg-btn sm acc' }) : ''}</div>` +
          `<p class="gb-hint">${EHRLICH}</p>`
        );
      },
      klick(t, s) {
        const b = t.closest('[data-gf]');
        if (!b) return;
        if (b.dataset.gf === 'auf') oeffne(s.id);
        else if (b.dataset.gf === 'rep') {
          if (S.id !== s.id) oeffne(s.id);
          repariere();
        } else tue(b.dataset.gf, b.dataset.w);
      },
    });
    GR.eigenschaften.teil({
      id: 'freiteil',
      order: 10,
      fuer: s => s.art === 'freiteil',
      html() {
        const ids = sel(),
          ps = S.L.filter(p => ids.has(p.i)),
          p = ps[0];
        if (!p) return '';
        const A = ARTEN[p.k],
          t = S.P && S.P.teile.get(p.i),
          viele = ps.length > 1;
        const last = t && Number.isFinite(t.last) ? Math.round(t.last * 100) : null;
        return (
          `<header class="gg-eh"><div><b>${esc(viele ? ps.length + ' Teile' : A.name)}</b><small>${esc(
            viele
              ? Object.entries(ps.reduce((m, q) => ((m[q.k] = (m[q.k] || 0) + 1), m), {}))
                  .map(([k, n]) => n + ' ' + (n > 1 ? ARTEN[k].viele : ARTEN[k].name))
                  .join(' · ')
              : F.mass(p)
          )}</small></div><button type="button" class="gg-sq sm" data-gf="los" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
          (viele ? '' : `<p class="gb-hint">${esc(A.text)}</p>`) +
          (!viele && A.Q && A.form !== 'block'
            ? `<h5 class="gg-mono">Stärke</h5><div class="gg-row">${A.Q.map(q => kn('q', q.join('x'), esc(F.quer(Object.assign({}, p, { q }))), { on: q[0] === p.q[0] && q[1] === p.q[1] })).join('')}</div>`
            : '') +
          (!viele && A.D
            ? `<h5 class="gg-mono">Dicke</h5><div class="gg-row">${A.D.map(d => kn('q', p.q[0] + 'x' + d, p.k === 'glas' ? de(d * 10, 0) + ' mm' : de(d, 1) + ' cm', { on: d === p.q[1] })).join('')}</div>`
            : '') +
          (!viele && last != null
            ? `<h5 class="gg-mono">Ausnutzung</h5><div class="gf-last lv${t.stufe}"><i style="width:${Math.min(100, last)}%"></i><b>${last} %</b></div>${(t.rechnung || []).length ? `<p class="gb-hint">${(Array.isArray(t.rechnung) ? t.rechnung : [t.rechnung]).map(esc).join('<br>')}</p>` : ''}`
            : '') +
          (!viele && t && t.L.length ? `<ul class="gb-warns">${t.L.map(hinw).join('')}</ul>` : '') +
          `<div class="gg-akt">${kn('dreh', '', ic('rotr', 14) + 'Drehen', { c: 'gg-btn sm' })}${kn('kopie', '', ic('copy', 14) + 'Kopie', { c: 'gg-btn sm' })}${kn('spiegel', 'x', 'Spiegeln', { c: 'gg-btn sm' })}${kn('spiegel', 'y', 'nach hinten', { c: 'gg-btn sm', t: 'Nach hinten oder vorn spiegeln' })}${!viele && F.istStab(p) && F.liegt(p) ? kn('fuell', '', 'Reihe füllen', { c: 'gg-btn sm' }) : ''}${kn('weg', '', ic('trash', 14) + 'Entfernen', { c: 'gg-btn sm' })}</div>` +
          `<p class="gb-hint">Ziehen verschiebt, mit <span class="gg-key">Umschalt</span> hoch und runter · weiße Knöpfe: länger, kürzer · <span class="gg-key">R</span> <span class="gg-key">M</span> <span class="gg-key">F</span> <span class="gg-key">Entf</span></p><p class="gb-hint">${EHRLICH}</p>`
        );
      },
      klick(t) {
        const b = t.closest('[data-gf]');
        if (!b) return;
        const a = b.dataset.gf;
        if (a === 'los') waehle([]);
        else if (a === 'q') {
          const q = b.dataset.w.split('x').map(Number);
          aendere(ids => S.L.map(p => (ids.has(p.i) ? mitQ(p, q) : p)));
        } else tue(a, b.dataset.w);
      },
    });
    GR.bibliothek.regal({
      id: 'selbst',
      name: 'Selbst bauen',
      order: 12,
      art: 'bau',
      kopf: () =>
        '<p class="gg-leise">Aus echten Teilen: Pfosten, Balken, Bretter, Steine, Seile, Glas. Ein Beispiel setzen und umbauen – oder leer anfangen. Das Programm rechnet mit, ob es hält.</p>',
      eintraege: () =>
        GBFREIBSP.BEISPIELE.map(e => ({
          id: 'v:frei-' + e.id,
          name: e.name,
          zeile: zeile(e.id),
          text: e.text,
          bild: skizze(e.id),
          such: 'Baukasten frei Teile Baumhaus Podest Brücke Seil Holz verrückt',
        })),
    });
    // keys: only while a building is open in the kit
    const w = { wenn: () => !!S.id };
    const t = (k, f, o) => GR.taste(k, f, Object.assign({}, w, o));
    for (const k of ['delete', 'backspace'])
      t(k, () => {
        if (zuFuss()) {
          const z = trifft(strahl(null));
          if (z && z.i) {
            schreibe(RA.loesche(S.L, new Set([z.i])));
            klang('balken');
          }
        } else if (S.k) leg();
        else loesche();
        return true; // (never the whole building)
      });
    t('r', e => (rTaste(e.shiftKey), true));
    t('m', e => sel().size > 0 && (spiegele(e.shiftKey ? 'y' : 'x'), true));
    t('f', () => !zuFuss() && sel().size === 1 && (fuelle(), true));
    t('d', () => (sel().size && kopiere(), true), { strg: true });
    t('a', () => (waehle(S.L.map(p => p.i)), true), { strg: true });
    t('q', () => leg());
    t('+', () => (laenge(0.05), true));
    t('-', () => (laenge(-0.05), true));
    t('enter', () => !zuFuss() && (schliesse(), true));
    t('escape', () => {
      if (S.zug) {
        zugEnde(true);
        return true;
      }
      if (S.von) {
        S.von = null;
        S.key = '';
        return true;
      }
      if (leg()) return true;
      if (zuFuss()) return false; // (the mouse is let go, the game's menu)
      if (sel().size) {
        waehle([]);
        return true;
      }
      schliesse();
      return true;
    });
    for (let i = 0; i < 9; i++) t(String(i + 1), () => (nimm(ORDER[i]), true));
    // arrows: 5 cm along the building's side nearest to the way the picture shows (Shift: 1 cm), Bild auf and ab: up and down
    const pfeil = (sx, sy) => e => {
      const L = LIVE(S.id);
      if (zuFuss() || !sel().size || !L) return false;
      const a = ((P.az + 180) * Math.PI) / 180,
        wx = sx * Math.cos(a) + sy * Math.sin(a),
        wy = -sx * Math.sin(a) + sy * Math.cos(a),
        lx = wx * L.r.c + wy * L.r.s,
        ly = -wx * L.r.s + wy * L.r.c,
        d = e.shiftKey ? 0.01 : 0.05;
      return Math.abs(lx) >= Math.abs(ly) ? rueck(Math.sign(lx) * d, 0, 0) : rueck(0, Math.sign(ly) * d, 0);
    };
    t('arrowleft', pfeil(-1, 0));
    t('arrowright', pfeil(1, 0));
    t('arrowup', pfeil(0, 1));
    t('arrowdown', pfeil(0, -1));
    t('pageup', e => !!sel().size && rueck(0, 0, e.shiftKey ? 0.01 : 0.05));
    t('pagedown', e => !!sel().size && rueck(0, 0, e.shiftKey ? -0.01 : -0.05));
    GR.hilfe.zeile({
      id: 'baukasten',
      order: 45,
      was: 'Baukasten',
      wie: 'Regal „Selbst bauen“: Teile unten wählen, klicken setzt sie dorthin, wo sie passen. Rot hält nicht – „Reparieren“ hilft.',
    });
  });
  // ---------------- the cards: a drawing of the example from the parts it is built of (parallel lines, seen from the front right) ----------------
  const SK = new Map();
  const TON = {
    holz: '#c08d55',
    moebel: '#dcb886',
    schal: '#c9a06a',
    fassH: '#cfa56b',
    scheit: '#b58857',
    beton: '#bdb9af',
    platte: '#a9a59b',
    stahl: '#5f6367',
    glas: '#cfe6ee',
    erde: '#8d6b4a',
    wasser: '#7fb4c9',
    dach_pappe: '#5d5a56',
  };
  // the faces of a drawn part one can see from there: { pts, n }
  function seiten(p) {
    const K = [],
      v = F.v,
      quader = (c, E) =>
        E.forEach(([n, h], j) => {
          const [a, ha] = E[(j + 1) % 3],
            [b, hb] = E[(j + 2) % 3];
          for (const s of [1, -1]) {
            const m = v.add(c, v.mul(n, s * h));
            K.push({
              n: v.mul(n, s),
              pts: [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
              ].map(([x, y]) => v.add(v.add(m, v.mul(a, x * ha)), v.mul(b, y * hb))),
            });
          }
        });
    if (p.t === 'box') {
      const [x0, x1, y0, y1] = p.a,
        z0 = Math.max(0, p.a[4]),
        z1 = p.a[5];
      if (z1 <= 0.01) return K;
      quader(
        [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
        [
          [[1, 0, 0], (x1 - x0) / 2],
          [[0, 1, 0], (y1 - y0) / 2],
          [[0, 0, 1], (z1 - z0) / 2],
        ]
      );
    } else if (p.t === 'pipe' && p.len > 0.05 && p.c[2] > 0) {
      const l = i => (p.ax === 'xyz'[i] ? p.len / 2 : p.r);
      quader(p.c, [
        [[1, 0, 0], l(0)],
        [[0, 1, 0], l(1)],
        [[0, 0, 1], l(2)],
      ]);
    } else if (p.t === 'stab') {
      const r = F.rahmen({ a: p.von, b: p.bis });
      let [w, h] = [r.v, r.w];
      if (p.n) {
        // (its height lies along n, as gbau/gb_3d.js draws it)
        h = v.eins(v.sub(p.n, v.mul(r.u, v.dot(p.n, r.u))));
        w = v.cross(h, r.u);
      }
      quader(v.mitte(p.von, p.bis), [
        [r.u, r.L / 2],
        [w, p.q[0] / 2],
        [h, p.q[1] / 2],
      ]);
    } else if (p.t === 'prism') {
      const q = (a, [s, z]) => (p.ax === 'x' ? [a, s, z] : [s, a, z]),
        N = p.poly.length,
        flaeche = p.poly.reduce((m, e, i) => m + e[0] * p.poly[(i + 1) % N][1] - p.poly[(i + 1) % N][0] * e[1], 0),
        s = Math.sign(flaeche) || 1;
      K.push(
        { n: q(1, [0, 0]), pts: p.poly.map(e => q(p.a1, e)) },
        { n: q(-1, [0, 0]), pts: p.poly.map(e => q(p.a0, e)) }
      );
      p.poly.forEach((e, i) => {
        const f = p.poly[(i + 1) % N],
          n = v.eins(q(0, [(f[1] - e[1]) * s, -(f[0] - e[0]) * s]));
        K.push({ n, pts: [q(p.a0, e), q(p.a1, e), q(p.a1, f), q(p.a0, f)] });
      });
    }
    return K;
  }
  function skizze(id) {
    if (SK.has(id)) return SK.get(id);
    const ca = Math.cos(0.6),
      sa = Math.sin(0.6),
      ce = Math.cos(0.42),
      se = Math.sin(0.42),
      pr = q => [q[0] * ca + q[1] * sa, q[2] * ce + (-q[0] * sa + q[1] * ca) * se],
      tief = q => (-q[0] * sa + q[1] * ca) * ce - q[2] * se,
      V = [];
    for (const p of GBBAU.build('frei', { teile: GBFREIBSP.baue(id) || [] }).parts) {
      if (p.t === 'ball' && p.r > 0.08) V.push({ ball: p, t: tief(p.c), f: TON[p.m] || '#a9a59b' });
      for (const s of seiten(p)) {
        if (tief(s.n) >= -1e-6) continue;
        const m = s.pts.reduce((a, q) => F.v.add(a, F.v.mul(q, 1 / s.pts.length)), [0, 0, 0]);
        V.push({
          pts: s.pts.map(pr),
          t: tief(m),
          f: TON[p.m] || '#c08d55',
          h: 0.8 + 0.22 * Math.max(0, s.n[2]) + 0.09 * s.n[0],
          glas: p.m === 'glas',
        });
      }
    }
    V.sort((a, b) => b.t - a.t);
    const H = F.huelle(GBFREIBSP.baue(id) || []),
      Q = V.flatMap(e => e.pts || []),
      xs = Q.map(q => q[0]),
      ys = Q.map(q => q[1]).concat(0),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      k = Math.min(262 / (x1 - x0), 140 / Math.max(0.8, y1 - y0)),
      ox = 150 - ((x0 + x1) / 2) * k,
      oy = 90 + ((y0 + y1) / 2) * k,
      px = q => (ox + q[0] * k).toFixed(1) + ',' + (oy - q[1] * k).toFixed(1),
      ton = (c, h) => {
        const n = parseInt(c.slice(1), 16);
        return `rgb(${[16, 8, 0].map(s => Math.min(255, Math.round(((n >> s) & 255) * h))).join(',')})`;
      },
      // the lawn round its foot, a bit larger than its outline
      rx = (H[1] - H[0]) / 2 + 0.7,
      ry = (H[3] - H[2]) / 2 + 0.7,
      rasen = Array.from({ length: 28 }, (_, i) =>
        px(pr([rx * 1.15 * Math.cos(i * 0.2244), ry * 1.15 * Math.sin(i * 0.2244), 0]))
      ).join(' ');
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 180"><rect width="300" height="180" fill="#e4ead9"/><polygon points="${rasen}" fill="#bccb9c"/>`;
    for (const e of V)
      s += e.ball
        ? `<circle cx="${px(pr(e.ball.c)).split(',')[0]}" cy="${px(pr(e.ball.c)).split(',')[1]}" r="${(e.ball.r * k).toFixed(1)}" fill="${e.f}" stroke="#4a3b2a" stroke-width=".4"/>`
        : `<polygon points="${e.pts.map(px).join(' ')}" fill="${ton(e.f, e.h)}"${e.glas ? ' fill-opacity=".5"' : ''} stroke="#4a3b2a" stroke-width=".35" stroke-linejoin="round"/>`;
    // (as an address: the page gets one picture, not a thousand little shapes)
    s = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s + '</svg>');
    SK.set(id, s);
    return s;
  }
  const ZE = new Map();
  function zeile(id) {
    if (!ZE.has(id)) {
      const L = GBFREIBSP.baue(id) || [],
        h = F.huelle(L);
      ZE.set(id, `${L.length} Teile · ${de(h[1] - h[0], 1)} × ${de(h[3] - h[2], 1)} m`);
    }
    return ZE.get(id);
  }
  return {
    S,
    OPT,
    ORDER,
    oeffne,
    schliesse,
    nimm,
    leg,
    waehle,
    setze,
    tue,
    repariere,
    schreibe,
    pruefe,
    befunde,
    ergebnis,
    skizze,
    GBKAT,
    // for tests: what a pointer at (x, y) on the page means, what would be set there
    ziel: (x, y) => {
      const z = trifft(strahl({ clientX: x, clientY: y }));
      return z ? { i: z.i || 0, k: z.p ? z.p.k : '', q: z.q.map(mm) } : null;
    },
    pixel,
    get hat() {
      return S.hat ? { n: S.hat.teile.length, k: S.hat.teile[S.hat.teile.length - 1].k, fang: S.hat.fang } : null;
    },
    get auswahl() {
      return [...sel()];
    },
    // gg/gg_griff.js asks before it takes a planned thing: while a building is open the pointer is the kit's
    faengt: () => !!S.id && an() && P.mode !== 'top',
    get id() {
      return S.id;
    },
  };
})();
window.GGFREI = GGFREI;
