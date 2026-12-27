// ===================== V52: the real workshop from above – roof and beams off, names on, machines gripped, moved, turned (GGWOBEN) =====================
// Falko, 27.12.2026, 11:00: „… ich möchte die Werkstatt von oben sehen, und zwar mit offenem Dach und auch ohne diese Balken dazwischen, wenn ich das möchte … Dann möchte ich die Maschinen auch
// umstellen können, das alles auch eben von oben. Und zwar jetzt nicht nur in so einem abstrakten Hallenplan, sondern sozusagen mit der echten simulierten Werkstatt von oben“.
// The area „Werkstatt“ (gg/gg_werkbereich.js) hands over what stands there; here one grips it. A place of the film is one thing in the hand: table, machine, trolley, whatever belongs to it.
// While it is dragged its floor shines green where it may stand, red where not (fert/fert_aufstellen.js says why); let go over a red spot it goes to the nearest free one, or back.
//   GGWOBEN.zeige({ A, L, items, fest, hand(id, p), waehle(id), auf(id) })   A: FSTELL.aufgabe, L: its places, items: things of the planner with their place (ort), hand: called with a new place
//   GGWOBEN.weg()     .warte() nothing is gripped until the next zeige     .waehle(id)   .dreh(id, by)   .zeig(id) make its floor shine   .namen(bool)   .balken(away, who)   .waende(W | null) the lowest course of its walls      .S (tests)
// Nothing runs while it shows nothing.
import * as THREE from 'three';
import { $, V, cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { HEUTE } from '../garden/heute_reg.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { FSTELL } from '../fert/fert_aufstellen.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
import { DOORS } from '../core/geo.js';
import { GARAGE } from '../garden/garage.js';
export const GGWOBEN = (() => {
  const { min, max, hypot, round, sin, cos, PI } = Math,
    D2R = PI / 180,
    r2 = v => round(v * 100) / 100,
    n360 = a => ((a % 360) + 360) % 360;
  const S = {
    an: false,
    o: null,
    sel: '',
    hover: '',
    zeig: '', // a row of the list under the pointer
    wartet: false, // the area reckons just now
    zug: null, // { id, von: its place before, p: where it is now, dx, dy: where one has gripped it, bewegt }
    namen: true,
    el: null,
    ms: 0,
  };
  // why a spot does not go, in words
  const GRUND = {
    raum: 'Das steht nicht ganz unter dem Dach.',
    wand: 'Da ist eine Wand.',
    tor: 'Das Tor muss frei bleiben.',
    ofen: 'Zu nah am Ofen: Späne brennen.',
    enge: 'Hier bleibt kein Platz zum Arbeiten.',
  };
  const grund = g => (g ? GRUND[g] || `Hier steht schon: ${FSTELL.name(g)}.` : '');
  const boden = (x, y) => (KERN.ground ? KERN.ground(x, y) : 0);
  // the rectangles of a place on the floor of the drawing, and the one round them
  const liegt = (id, p) => FSTELL.liegt(S.o.A, id, p);
  const huelle = R => [min(...R.map(r => r[0])), max(...R.map(r => r[1])), min(...R.map(r => r[2])), max(...R.map(r => r[3]))]; // prettier-ignore
  // ---------------------------------------------------------------- marks on the floor ----------------------------------------------------------------
  const G = new THREE.Group();
  G.name = 'werk-oben';
  G.visible = false;
  G.userData.noMerge = true;
  scene.add(G);
  const farbe = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), // prettier-ignore
    F = {
      gut: farbe(0x5fb04a, 0.42),
      rot: farbe(0xd0402b, 0.5),
      rand: farbe(0xffffff, 0.95),
      frei: farbe(0xf2d28a, 0.2),
    };
  function flaeche(R, m, z = 0.05) {
    const p = [];
    for (const r of R) {
      const E = [
        [r[0], r[2]],
        [r[1], r[2]],
        [r[1], r[3]],
        [r[0], r[3]],
      ].map(([x, y]) => {
        // prettier-ignore
        const [a, b] = LAGE.nach(x, y),
          v = V(a, b, boden(a, b) + z);
        return [v.x, v.y, v.z];
      });
      p.push(...E[0], ...E[1], ...E[2], ...E[0], ...E[2], ...E[3]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const me = new THREE.Mesh(g, m);
    me.renderOrder = 6;
    me.userData.noMerge = true;
    me.frustumCulled = false;
    G.add(me);
  }
  const rand = ([x0, x1, y0, y1], b = 0.045) => [[x0 - b, x1 + b, y0 - b, y0], [x0 - b, x1 + b, y1, y1 + b], [x0 - b, x0, y0, y1], [x1, x1 + b, y0, y1]]; // prettier-ignore
  function male() {
    for (const m of G.children.splice(0)) {
      m.geometry.dispose();
      m.parent = null;
    }
    for (const id of S.zug ? [S.zug.id] : [...new Set([S.sel, S.zeig || S.hover])]) {
      if (!S.an || !id || !S.o.L[id]) continue;
      const p = S.zug ? S.zug.p : S.o.L[id],
        q = liegt(id, p);
      if (q) {
        if (S.zug) {
          flaeche(q.P, F.frei);
          flaeche(q.M, S.zug.grund ? F.rot : F.gut);
        } else if (id === S.sel) flaeche(q.P, F.frei);
        flaeche(rand(huelle(q.M)), F.rand, 0.06);
      }
    }
    G.visible = G.children.length > 0;
    markDirty();
  }
  // the walls are off: their lowest course stays, so that one sees where they run and where the gate is
  const WAND = new THREE.MeshLambertMaterial({ color: 0xcdb893 }),
    G2 = new THREE.Group();
  G2.name = 'werk-oben-wand';
  G2.userData.noMerge = true;
  scene.add(G2);
  let wandVon = '';
  function waende(W, h = 0.26) {
    // (where a roof stands on posts alone, the feet of these)
    const fuss = b => (['sv', 'sh', 'sl', 'sr'].some(k => b.o[k] === 'offen') ? FWERKST.pfosten(b.o).map(([x, y]) => FWERKST.lege([x - 0.08, x + 0.08, y - 0.08, y + 0.08], b.m, b.w)) : []), // prettier-ignore
      R = W ? [...FWERKST.waende(W), ...W.bau.flatMap(fuss)] : [],
      k = JSON.stringify(R);
    if (k === wandVon) return;
    wandVon = k;
    for (const m of G2.children.splice(0)) {
      m.geometry.dispose();
      m.parent = null;
    }
    if (R.length) {
      const p = [],
        n = [],
        f4 = (A, N) => {
          for (const i of [0, 1, 2, 0, 2, 3]) p.push(...A[i]);
          for (let i = 0; i < 6; i++) n.push(...N);
        };
      for (const r of R) {
        const E = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(([x, y]) => LAGE.nach(x, y)), // prettier-ignore
          z = Math.min(...E.map(q => boden(q[0], q[1]))),
          U = E.map(q => (v => [v.x, v.y, v.z])(V(q[0], q[1], z - 0.05))),
          O = E.map(q => (v => [v.x, v.y, v.z])(V(q[0], q[1], z + h)));
        f4([O[0], O[1], O[2], O[3]], [0, 1, 0]);
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4,
            dx = U[j][0] - U[i][0],
            dz = U[j][2] - U[i][2],
            l = hypot(dx, dz) || 1;
          f4([U[i], U[j], O[j], O[i]], [-dz / l, 0, dx / l]);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      const me = new THREE.Mesh(g, WAND);
      WAND.side = THREE.DoubleSide;
      me.userData.noMerge = true;
      G2.add(me);
    }
    markDirty(true);
  }
  // ---------------------------------------------------------------- the names ----------------------------------------------------------------
  function mache() {
    if (S.el) return S.el;
    const e = (S.el = document.createElement('div'));
    e.id = 'ggwbn';
    $('p-3d').appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('[data-wn]');
      if (b) waehle(S.sel === b.dataset.wn ? '' : b.dataset.wn);
    });
    // (gripped by its name as well)
    e.addEventListener('pointerdown', ev => {
      const b = ev.target.closest('[data-wn]');
      if (b && ev.button === 0) runter(ev, b.dataset.wn);
    });
    return e;
  }
  const W = new THREE.Vector3();
  function schilder() {
    const e = mache(),
      L = S.an && S.namen ? Object.keys(S.o.L).filter(id => S.o.A.FORM[id]) : [];
    e.hidden = !L.length;
    const da = new Map([...e.children].map(k => [k.dataset.wn, k]));
    for (const [id, k] of da) if (!L.includes(id)) k.remove();
    for (const id of L) {
      let k = da.get(id);
      if (!k) {
        k = document.createElement('button');
        k.type = 'button';
        k.dataset.wn = id;
        k.tabIndex = -1;
        k.textContent = FSTELL.name(id);
        e.appendChild(k);
      }
      k.className = (id === S.sel ? 'an ' : '') + (S.o.nass && S.o.nass.includes(id) ? 'nass ' : '') + (S.o.A.ruht.includes(id) ? 'ruht' : ''); // prettier-ignore
      k.title = S.o.nass && S.o.nass.includes(id) ? 'Steht im Freien, bei Regen wird es nass' : S.o.A.ruht.includes(id) ? 'Steht da, wird so aber nicht gebraucht' : 'Ziehen zum Umstellen'; // prettier-ignore
    }
    stelleNamen();
  }
  function stelleNamen() {
    if (!S.el || S.el.hidden) return;
    const b = S.el.clientWidth,
      h = S.el.clientHeight,
      weg = P.mode === 'top' || P.mode === 'walk';
    for (const k of S.el.children) {
      const id = k.dataset.wn,
        p = S.zug && S.zug.id === id ? S.zug.p : S.o.L[id],
        q = p && liegt(id, p);
      if (!q) continue;
      const R = huelle(q.M),
        [x, y] = LAGE.nach((R[0] + R[1]) / 2, (R[2] + R[3]) / 2);
      W.copy(V(x, y, boden(x, y) + 1)).project(cam);
      const da = !weg && W.z < 1 && Math.abs(W.x) < 1.02 && Math.abs(W.y) < 1.02;
      k.style.visibility = da ? 'visible' : 'hidden';
      if (da) k.style.transform = `translate(${(((W.x + 1) / 2) * b).toFixed(1)}px,${(((1 - W.y) / 2) * h).toFixed(1)}px) translate(-50%,-50%)`; // prettier-ignore
    }
  }
  // ---------------------------------------------------------------- moving ----------------------------------------------------------------
  // everything that belongs to a place goes with it: things of the planner by their distance from it, a machine of today by its change
  function versetze(id, p0, p) {
    const a = (p[2] - p0[2]) * D2R,
      s = sin(a),
      c = cos(a),
      um = it => {
        const [x, y] = LAGE.zurueck(it.x, it.y),
          dx = x - p0[0],
          dy = y - p0[1],
          [wx, wy] = LAGE.nach(p[0] + dx * c + dy * s, p[1] - dx * s + dy * c);
        return Object.assign({}, it, { x: wx, y: wy, az: it.az + LAGE.az(p[2] + 90) - LAGE.az(p0[2] + 90) });
      };
    return S.o.items.map(it => (it.ort === id ? um(it) : it));
  }
  // … shown at once, nothing reckoned yet
  function zeigeZug() {
    const t = performance.now(),
      { id, von, p } = S.zug,
      N = new Map(versetze(id, von, p).filter(it => it.ort === id).map(it => [it.id, it])); // prettier-ignore
    if (N.size) GB3D.sync((GBAU.state.items || []).map(it => (N.has(it.id) ? Object.assign({}, it, (({ x, y, az }) => ({ x, y, az }))(N.get(it.id))) : it))); // prettier-ignore
    const key = FWERKST.HEUTE[id];
    if (key) {
      const H = HEUTE.get(key.slice(2)),
        ch = S.o.heute(key, p);
      if (H && H.setze && ch) H.setze(ch);
    }
    S.ms = performance.now() - t;
  }
  const strahl = new THREE.Raycaster(),
    EBENE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  // where the pointer meets the plane z metres above the floor there, in the drawing
  function auf(ev, z = 0.7) {
    const R = stage.querySelector('canvas').getBoundingClientRect();
    strahl.setFromCamera(new THREE.Vector2(((ev.clientX - R.left) / R.width) * 2 - 1, 1 - ((ev.clientY - R.top) / R.height) * 2), cam); // prettier-ignore
    const m = LAGE.nach(...S.o.mitte);
    EBENE.constant = -(boden(m[0], m[1]) + z);
    const q = strahl.ray.intersectPlane(EBENE, W);
    return q ? LAGE.zurueck(q.x, -q.z) : null;
  }
  function treffe(ev) {
    const q = auf(ev);
    if (!q) return '';
    let best = null;
    for (const [id, p] of Object.entries(S.o.L)) {
      const l = S.o.A.FORM[id] && liegt(id, p);
      if (!l) continue;
      for (const r of l.M) {
        if (q[0] < r[0] - 0.12 || q[0] > r[1] + 0.12 || q[1] < r[2] - 0.12 || q[1] > r[3] + 0.12) continue;
        const f = (r[1] - r[0]) * (r[3] - r[2]);
        if (!best || f < best.f) best = { id, f };
      }
    }
    return best ? best.id : '';
  }
  const ohne = id => Object.fromEntries(Object.entries(S.o.L).filter(([k]) => k !== id));
  function runter(ev, id) {
    if (!S.an || S.zug || S.o.fest || S.wartet) return;
    const q = auf(ev),
      p = S.o.L[id];
    if (!q || !p) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    S.zug = { id, von: p.slice(), p: p.slice(), dx: p[0] - q[0], dy: p[1] - q[1], x: ev.clientX, y: ev.clientY, bewegt: false, grund: '', rest: ohne(id) }; // prettier-ignore
    waehle(id);
    window.addEventListener('pointermove', zieh, true);
    window.addEventListener('pointerup', hoch, true);
    window.addEventListener('pointercancel', hoch, true);
  }
  let bald = 0;
  function zieh(ev) {
    const z = S.zug;
    if (!z) return;
    ev.stopImmediatePropagation();
    if (!z.bewegt && hypot(ev.clientX - z.x, ev.clientY - z.y) < 5) return;
    z.bewegt = true;
    const q = auf(ev);
    if (!q) return;
    z.p = [r2(round((q[0] + z.dx) * 20) / 20), r2(round((q[1] + z.dy) * 20) / 20), z.p[2]];
    z.grund = FSTELL.prueft(S.o.A, z.rest, z.id, z.p);
    if (bald) return;
    bald = requestAnimationFrame(() => {
      bald = 0;
      if (!S.zug) return;
      zeigeZug();
      male();
      stelleNamen();
    });
  }
  function hoch(ev) {
    window.removeEventListener('pointermove', zieh, true);
    window.removeEventListener('pointerup', hoch, true);
    window.removeEventListener('pointercancel', hoch, true);
    const z = S.zug;
    S.zug = null;
    if (!z) return;
    if (ev) ev.stopImmediatePropagation();
    if (!z.bewegt) return void male();
    fertig(z.id, z.von, z.p, ev && ev.type === 'pointercancel');
  }
  // let go: there, at the nearest free spot, or where it was
  function fertig(id, von, p, zurueck) {
    const g = zurueck ? 'raum' : FSTELL.prueft(S.o.A, ohne(id), id, p),
      // (into the yard one may put a thing on purpose: it gets wet there, and that is said)
      hof = g === 'raum' && !zurueck && S.o.imHof(id, p),
      ort = !g || hof ? p : zurueck ? null : FSTELL.nah(S.o.A, ohne(id), id, p, 0.9);
    if (ort && String(ort) !== String(von)) {
      if (g && !hof) toast(`${grund(g)} Ein Stück daneben passt es.`, 2600);
      S.o.hand(id, ort);
      return true;
    }
    if (g && !zurueck) toast(`${grund(g)} Es geht zurück an seinen Platz.`, 2800);
    S.zug = { id, von, p: von };
    zeigeZug();
    S.zug = null;
    male();
    return false;
  }
  function dreh(id = S.sel, um = 90) {
    const p = S.an && id && S.o.L[id];
    if (!p || S.o.fest || S.wartet) return false;
    const q = [p[0], p[1], n360(p[2] + um)],
      r = ohne(id),
      ort = FSTELL.prueft(S.o.A, r, id, q) ? FSTELL.nah(S.o.A, r, id, q, 1.3) : q;
    if (!ort) {
      toast(`Gedreht passt es hier nicht: ${grund(FSTELL.prueft(S.o.A, r, id, q))}`, 2800);
      return false;
    }
    S.o.hand(id, ort);
    return true;
  }
  function waehle(id) {
    if (S.sel === id) return;
    S.sel = id;
    if (S.o && S.o.waehle) S.o.waehle(id);
    male();
    schilder();
  }
  // for the introduction (gg/gg_einf_lektion.js): where in the window the middle of a place is, and a spot near by where it would fit as well
  function punkt(id, [dx, dy] = [0, 0]) {
    const l = S.an && S.o.L[id] && liegt(id, S.o.L[id]);
    if (!l) return null;
    const m = l.M[0],
      [x, y] = LAGE.nach((m[0] + m[1]) / 2 + dx, (m[2] + m[3]) / 2 + dy),
      R = stage.querySelector('canvas').getBoundingClientRect(),
      v = V(x, y, boden(x, y) + 0.7).project(cam);
    return [R.left + ((v.x + 1) / 2) * R.width, R.top + ((1 - v.y) / 2) * R.height];
  }
  function daneben(id, von = 0.7) {
    const p = S.an && S.o.L[id],
      r = p && ohne(id);
    for (let l = von; p && l < 3; l += 0.3)
      for (let a = 0; a < 16; a++) {
        const d = [r2(sin((a * PI) / 8) * l), r2(cos((a * PI) / 8) * l)];
        if (!FSTELL.prueft(S.o.A, r, id, [p[0] + d[0], p[1] + d[1], p[2]])) return d;
      }
    return null;
  }
  // (a row of the list)
  function zeig(id) {
    if (S.zeig === id || !S.an) return;
    S.zeig = id && S.o.L[id] ? id : '';
    if (!S.zug) male();
  }
  // ---------------------------------------------------------------- the mouse ----------------------------------------------------------------
  const istBild = ev => ev.target && ev.target.tagName === 'CANVAS' && stage.contains(ev.target);
  window.addEventListener(
    'pointerdown',
    ev => {
      if (!S.an || S.zug || ev.button !== 0 || !istBild(ev) || P.mode !== 'orbit') return;
      const id = treffe(ev);
      if (id) runter(ev, id);
      else waehle('');
    },
    { capture: true }
  );
  let zuletzt = 0;
  window.addEventListener(
    'pointermove',
    ev => {
      if (!S.an || S.zug || ev.buttons) return;
      const t = performance.now();
      if (t - zuletzt < 60) return;
      zuletzt = t;
      const id = istBild(ev) && P.mode === 'orbit' ? treffe(ev) : '';
      if (id === S.hover) return;
      S.hover = id;
      stage.style.cursor = id && !S.o.fest ? 'grab' : '';
      male();
    },
    { capture: true, passive: true }
  );
  // ---------------------------------------------------------------- shown and hidden ----------------------------------------------------------------
  // (it is being reckoned: what one sees stays, nothing is gripped)
  function warte() {
    S.wartet = S.an;
    return S.an;
  }
  function zeige(o) {
    S.o = o;
    S.an = true;
    S.wartet = false;
    if (S.sel && !o.L[S.sel]) S.sel = '';
    male();
    schilder();
    return true;
  }
  function weg() {
    if (!S.an) return false;
    if (S.zug) hoch(null);
    Object.assign(S, { an: false, sel: '', hover: '', zeig: '', wartet: false });
    stage.style.cursor = '';
    male();
    if (S.el) S.el.hidden = true;
    return true;
  }
  function namen(on) {
    S.namen = !!on;
    if (S.an) schilder();
  }
  // the beams of the halls (gbau/gb_3d.js marks their nets), of today's lean-to and of the garage
  let BALKEN = false;
  // (the area wants them off, or a film seen from above)
  const OHNE = new Set();
  // of a hall all that is higher than one's knee: posts, beams, the rail of the gate, straps, the sheet that joins the garage (roof and walls: gg/gg_werkstatt.js oeffneDach)
  const hoehe = me => {
    const u = me.userData;
    if (u.hoch === undefined) {
      if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
      u.hoch = me.geometry.boundingBox.max.y > 0.6;
    }
    return u.hoch && !u.dachhaut && !u.wandhaut;
  };
  // what hangs on a wall hangs in the air without it, and before what stands behind it
  const haengt = it =>
    it.typ === 'ding' && !!it.o && (it.o.moebel || []).length > 0 && it.o.moebel.every(m => m.z > 0.35);
  // (V53: a lamp under the rafters keeps shining, gg/gg_werk_licht.js takes only its body away)
  const leuchtet = it => haengt(it) && it.o.moebel.some(m => m.d === 'ledleiste');
  function balken(weg, wer = 'bereich') {
    if (weg) OHNE.add(wer);
    else OHNE.delete(wer);
    if (BALKEN === OHNE.size > 0 && !weg) return;
    BALKEN = OHNE.size > 0;
    for (const e of GB3D.LIVE.values())
      if (haengt(e.it) && !leuchtet(e.it)) e.group.visible = !BALKEN;
      else if (e.it.typ === 'werkschuppen') {
        for (const me of e.group.children)
          if (me.isMesh && hoehe(me)) {
            me.visible = !BALKEN;
            me.layers.mask = BALKEN ? 0 : 1;
          }
        // (the leaf of its gate stands open before the machines behind the wall)
        for (const k of e.doors || []) if (DOORS[k]) (DOORS[k].halter || DOORS[k].group).visible = !BALKEN;
      }
    GARAGE.gestell(BALKEN);
    if (WSTUECK.balken) WSTUECK.balken(BALKEN);
    markDirty(true);
  }
  let M0 = '';
  KERN.tick(() => {
    if (!S.an) return;
    const e = cam.matrixWorldInverse.elements,
      m = e[12].toFixed(3) + e[13].toFixed(3) + e[14].toFixed(3) + e[0].toFixed(4) + e[6].toFixed(4) + cam.aspect.toFixed(3); // prettier-ignore
    if (m === M0) return;
    M0 = m;
    stelleNamen();
  }, 'gg/gg_werk_oben');
  return { S, zeige, warte, weg, waehle, dreh, zeig, punkt, daneben, namen, balken, haengt, waende, treffe, grund, versetze, get ohneBalken() { return BALKEN; } }; // prettier-ignore
})();
window.GGWOBEN = GGWOBEN;
