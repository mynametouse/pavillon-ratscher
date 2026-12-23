// ===================== V14 quests: four tasks with the neighbours and in the workshop; journal (J), tracker with distance and arrow, =====================
// a marker over the goal; progress is kept in this browser. Builds on 23_play (acts, things in the hand, seats) and the neighbours (16_npc).
import * as THREE from 'three';
import { LATE } from '../core/late.js';
import { SAVE } from '../core/save.js';
import { KERN } from '../core/kern.js';
import { $, OFFLINE, QS, scene, V } from '../core/head.js';
import { LOAD, loadModel, markDirty, plain, whenLoaded } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { B, BUILD, phase, PHN } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { mulberry } from '../garden/grass.js';
import { HOF, SHEDS } from '../garden/hof_hubert.js';
import { GARAGE, oliveCan } from '../garden/garage.js';
import { SAW_PH } from '../garden/workshop.js';
import { DOOR, G, ORT, P, PHASE, poseDoor, toggleDoor } from './walkable.js';
import { audio, toast } from '../audio/audio.js';
import {
  bleat,
  GOATS,
  headingTo,
  inView,
  lerpAngle,
  NM,
  NPCS,
  PAD,
  startDrive,
  TRACTOR,
  TRACTOR_HOME,
} from '../npc/npc.js';
import { PLAN } from '../pavilion/plan.js';
import { HELD, PLAY, SFX } from './play.js';
import { STOVE } from './home.js';
import { PIANO } from '../audio/music.js';
phase(null);
export const QUESTS = (() => {
  const FRIEND = []; // befriend(f): f(who) → true makes the neighbour friendly as a finished task does
  const LSK = 'pav-quests-v1',
    LS = {
      get() {
        try {
          return JSON.parse(SAVE.raw(LSK) || 'null');
        } catch (e) {
          return null;
        }
      },
      set(v) {
        try {
          SAVE.setRaw(LSK, JSON.stringify(v));
        } catch (e) {}
      },
      del() {
        try {
          SAVE.del(LSK);
        } catch (e) {}
      },
    };
  const Q = {
    goat: { st: 'new', fed: [] },
    fire: { st: 'new', chopped: 0 },
    diesel: { st: 'new', empty: false, thanked: false },
    board: { st: 'new', shown: false },
    // feat/nachbarn (23.10.2026): tasks from the neighbours' day
    holz: { st: 'new', n: 0 },
    werkzeug: { st: 'new' },
    stall: { st: 'new', in: [] },
  };
  const KEYS = ['goat', 'fire', 'diesel', 'board', 'holz', 'werkzeug', 'stall'];
  let track = 'goat';
  const TITLES = {
    goat: 'Futter für die Ziegen',
    fire: 'Feuer im Ofen',
    diesel: 'Diesel für Hubert',
    board: 'Ein Brett für Ronald',
    holz: 'Holz für die Trockenhütte',
    werkzeug: 'Ein Schlüssel für Hubert',
    stall: 'Ziegen in den Stall',
  };
  const WHO = {
    goat: 'Ronald',
    fire: 'Bibliothek',
    diesel: 'Hubert',
    board: 'Ronald · Werkstatt',
    holz: 'Hubert · Holzplatz',
    werkzeug: 'Hubert · Auto',
    stall: 'Ronald · abends',
  };
  const ON = !OFFLINE && !QS.get('noplay');
  const R = () => NPCS.ronald,
    H = () => NPCS.hubert,
    goat = n => GOATS.find(g => g.gname === n),
    FRIEDA = () => goat('Frieda');
  const near = (w, d) => w && Math.hypot(P.x - w.x, P.y - w.y) < d;
  const WT = (x, y) => (window.BUILD && BUILD.werkstatt ? BUILD.werkstatt.tf(x, y) : [x, y]); // workshop coordinates → where the workshop stands now
  const WDA = () => ((window.BUILD && BUILD.werkstatt ? BUILD.werkstatt.da : 0) * Math.PI) / 180;
  const saidAt = {};
  function bark(w, id, gap = 40) {
    if (!w || !audio) return;
    const now = performance.now() / 1000;
    if (now - (saidAt[id] || -1e9) < gap) return;
    saidAt[id] = now;
    w.sayId(w.name + '_' + id);
  }
  // ---------------- props ----------------
  const hayMat = NM.hay,
    splitMat = plain({ color: 0xd9b88c, roughness: 0.85 }),
    endMat = MAT.logEnd;
  function hayBundle(s = 1) {
    const g = new THREE.Group();
    const R0 = mulberry(7);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.13 + R0() * 0.06, 10, 8), hayMat);
      m.position.set((R0() - 0.5) * 0.28, (R0() - 0.5) * 0.1, (R0() - 0.5) * 0.18);
      m.scale.set(1.2, 0.55, 0.9);
      g.add(m);
    }
    const sg = new THREE.BoxGeometry(0.004, 0.004, 0.22);
    for (let i = 0; i < 60; i++) {
      const m = new THREE.Mesh(sg, hayMat);
      m.position.set((R0() - 0.5) * 0.4, (R0() - 0.5) * 0.14, (R0() - 0.5) * 0.25);
      m.rotation.set(R0() * 3, R0() * 3, R0() * 3);
      g.add(m);
    }
    g.scale.setScalar(s);
    return g;
  }
  function halfLog(r = 0.07, L = 0.32) {
    const g = new THREE.CylinderGeometry(r, r, L, 10, 1, false, 0, Math.PI);
    const m = new THREE.Mesh(g, [MAT.logs, endMat, endMat]);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, L), splitMat);
    f.rotation.y = Math.PI / 2;
    const grp = new THREE.Group();
    grp.add(m, f);
    return grp;
  }
  function woodBundle() {
    const g = new THREE.Group();
    [
      [-0.07, 0, 0.3],
      [0.07, 0.01, -0.2],
      [0, 0.11, 0.1],
      [-0.08, 0.2, 2.9],
      [0.08, 0.19, 3.3],
    ].forEach(([x, y, a]) => {
      const h = halfLog(0.068, 0.34);
      h.rotation.set(Math.PI / 2, 0, a);
      h.position.set(x, y, 0);
      g.add(h);
    });
    return g;
  }
  // ---- marker over the goal ----
  const MARK = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const q = c.getContext('2d');
    q.translate(64, 64);
    q.rotate(Math.PI / 4);
    q.fillStyle = 'rgba(20,18,15,0.55)';
    q.fillRect(-30, -30, 60, 60);
    q.fillStyle = '#ffd36b';
    q.fillRect(-24, -24, 48, 48);
    q.fillStyle = 'rgba(255,255,255,0.55)';
    q.fillRect(-24, -24, 48, 14);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 })
    );
    s.renderOrder = 999;
    s.visible = false;
    s.userData.noMerge = true;
    scene.add(s);
    return s;
  })();
  // ---------------- things you can carry ----------------
  const PROPS = {};
  function glbThing(id, model, o) {
    const world = new THREE.Group(),
      held = new THREE.Group();
    const T = PLAY.thing(Object.assign({ id, world, held }, o));
    loadModel(model, root => {
      if (!root) return;
      const h = o.size / Math.max(...new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).toArray());
      root.scale.setScalar(h);
      root.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(root),
        c = bb.getCenter(new THREE.Vector3());
      root.position.sub(new THREE.Vector3(c.x, bb.min.y, c.z));
      root.updateMatrixWorld(true);
      if (o.prep) o.prep(root);
      const hc = root.clone(true);
      world.add(o.wrap ? o.wrap(root) : root);
      held.add(hc);
      setTimeout(() => {
        if (T.onPlace) T.onPlace();
      }, 0);
      world.updateMatrixWorld(true);
      markDirty(true);
    });
    return T;
  }
  // the axe: the model stands upright along its y axis; the head is found from the mesh (the wider end) and turned to the top
  const AXE_LEN = { v: 0.72 };
  const AXE = glbThing('axe', 'axe', {
    name: 'Axt',
    carry3: 'tool',
    grip3: {
      at: 0.28,
      get len() {
        return AXE_LEN.v;
      },
    },
    desc: 'Spaltaxt mit 70-cm-Eschenstiel, gut 2 kg. Am Hackklotz Holz spalten.',
    size: 0.72,
    r: 1.3,
    hz: 0.35,
    vm: { x: 0.3, y: -0.2, z: -0.55, rx: -0.25, rz: 0.32 },
    mode: 'stuck',
    onPlace: () => axePose(),
    prep: root => {
      let top = 0,
        bot = 0;
      const bb = new THREE.Box3().setFromObject(root),
        mid = (bb.min.y + bb.max.y) / 2,
        v = new THREE.Vector3();
      root.traverse(m => {
        if (!m.isMesh) return;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 7) {
          v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
          const w = Math.abs(v.z) + Math.abs(v.x);
          if (v.y > mid) top = Math.max(top, w);
          else bot = Math.max(bot, w);
        }
      });
      if (bot > top) {
        root.rotation.x += Math.PI;
        root.updateMatrixWorld(true);
        const b2 = new THREE.Box3().setFromObject(root);
        root.position.y -= b2.min.y;
        root.updateMatrixWorld(true);
      }
      const b3 = new THREE.Box3().setFromObject(root);
      AXE_LEN.v = b3.max.y - b3.min.y;
      AXE_LEN.t = Math.max(0.02, (b3.max.x - b3.min.x) / 2);
    },
    wrap: root => {
      const pv = new THREE.Group();
      pv.add(root);
      return pv;
    },
  });
  // poses of the axe lying in the world (AXE.world → pivot → model): 'stuck' = head down in the block, handle up and tilted about the head; 'lying' = flat on its side
  function axePose() {
    const pv = AXE.world.children[0];
    if (!pv) return;
    const L = AXE_LEN.v;
    pv.rotation.set(0, 0, 0);
    pv.position.set(0, 0, 0);
    if (AXE.mode === 'stuck') {
      pv.rotation.x = Math.PI;
      pv.position.y = L;
      AXE.world.rotation.set(0.42, AXE.yaw || 0, 0, 'YXZ');
    } else {
      pv.rotation.z = Math.PI / 2;
      pv.position.set(L / 2, AXE_LEN.t || 0.03, 0);
    }
    AXE.world.updateMatrixWorld(true);
    markDirty(true);
  }
  AXE.onTake = () => {
    AXE.mode = 'lying';
    if (Q.fire.st === 'axe') setSt('fire', 'chop');
  };
  const HAYIN = hayBundle(0.9),
    HAYH = new THREE.Group();
  HAYH.add(HAYIN);
  const HAY = PLAY.thing({
    id: 'hay',
    name: 'Heu',
    carry3: 'arms',
    grip3: { fwd: 0.2, dy: -0.06 },
    desc: 'Ein Arm voll Wiesenheu aus Ronalds Unterstand – für Lotte, Frieda und Egon.',
    world: hayBundle(1),
    held: HAYH,
    r: 1.4,
    hz: 0.15,
    vm: { x: 0.02, y: -0.36, z: -0.52, rx: 0.25 },
    sfx: () => SFX.hay(),
    onTake: () => {
      if (Q.goat.st === 'hay') {
        setSt('goat', 'feed');
        bark(R(), 'hay', 300);
      }
    },
  });
  const WOOD = PLAY.thing({
    id: 'wood',
    name: 'Brennholz',
    carry3: 'arms',
    grip3: { fwd: 0.18, dy: -0.08 },
    desc: 'Frisch gespaltene Scheite für den Ofen in der Bibliothek.',
    world: woodBundle(),
    held: woodBundle(),
    r: 1.4,
    hz: 0.15,
    vm: { x: 0.06, y: -0.34, z: -0.5, rx: 0.3 },
    sfx: () => SFX.clunk(),
    onTake: () => {
      if (Q.fire.st === 'gather') setSt('fire', 'carry');
    },
  });
  // feat/garage: Hubert's diesel can stands in the old garage (phase 0) or at the garage at the south end (GARAGE.home), olive green –
  // the red can is the petrol (garden/garage_play.js); not to be taken through the closed garage
  const CAN = glbThing('can', 'jerrycan', {
    name: 'Kanister',
    prep: oliveCan,
    can: () => !GARAGE.reach || GARAGE.reach(CAN.pos),
    carry3: 'side',
    grip3: { hang: 0.44 },
    desc: () => (CAN.empty ? 'Leerer 20-Liter-Kanister.' : '20 Liter Diesel für Huberts Traktor.'),
    size: 0.47,
    r: 1.3,
    hz: 0.3,
    vm: { x: 0.34, y: -0.5, z: -0.58, ry: 1.35, rz: 0.08 },
    sfx: () => SFX.clunk(),
    takeLabel: () => (CAN.empty ? 'Kanister nehmen (leer)' : 'Dieselkanister nehmen'),
  });
  HAY.gone();
  WOOD.gone();
  // planner items replaced by the carriable ones (the axe lying by the block)
  const hideItems = () => {
    for (const it of window.GLB_PLACED || [])
      if (it.type === 'axe' && it.bld === 'werkstatt' && it.root && it.root.visible) it.root.visible = false;
  };
  // ---- the chopping place: block, a log on it, split halves; the axe stuck in the block ----
  const BLOCK = { lx: -7.4, ly: -36.25, top: 0.48 };
  const blockPos = () => WT(BLOCK.lx, BLOCK.ly);
  function axeInBlock() {
    const [x, y] = blockPos();
    AXE.mode = 'stuck';
    AXE.place(x + 0.03, y - 0.02, BLOCK.top - 0.05, 0.4 + WDA());
  }
  const LOG = (() => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.3, 14), [MAT.logs, endMat, endMat]);
    m.position.y = 0.15;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    g.visible = false;
    scene.add(g);
    return g;
  })();
  const HALVES = [];
  for (let i = 0; i < 6; i++) {
    const h = halfLog(0.125, 0.3);
    h.traverse(x => {
      if (x.isMesh) {
        x.castShadow = true;
        x.receiveShadow = true;
      }
    });
    h.visible = false;
    scene.add(h);
    HALVES.push(h);
  }
  function logOnBlock(v) {
    const [x, y] = blockPos();
    LOG.position.copy(V(x, y, BLOCK.top));
    LOG.visible = v;
    markDirty(true);
  }
  // Falko 30.10.2026: the chopping place west of the workshop (block, the axe stuck in it, the log on it, split halves) comes with the
  // workshop hall (construction phase 1, garden/workshop.js SAW_PH); in the garden of today it is not there – nor the axe stuck in it
  const chopOn = () => PHASE >= SAW_PH;
  let chopPh = null;
  function chopPhase() {
    const on = chopOn();
    if (on === chopPh) return;
    chopPh = on;
    if (!on) {
      if (AXE.state === 'world' && AXE.mode === 'stuck') AXE.gone();
      LOG.visible = false;
      showPile(0);
    } else {
      if (AXE.state === 'gone' && AXE.mode === 'stuck') axeInBlock();
      if (Q.fire.st === 'gather') showPile(6);
      else if (Q.fire.st === 'chop') showPile(Q.fire.chopped * 2);
    }
    markDirty(true);
  }
  function pileSpot(i) {
    const [x, y] = blockPos(),
      a = WDA() + 0.9 + (i % 3) * 0.32,
      r = 0.62 + Math.floor(i / 3) * 0.12;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  }
  function showPile(n) {
    for (let i = 0; i < 6; i++) {
      const h = HALVES[i];
      if (i < n) {
        const [x, y] = pileSpot(i);
        h.position.copy(V(x, y, 0.07));
        h.rotation.set(Math.PI / 2, 0, 0.8 * i, 'XYZ');
        h.visible = true;
      } else h.visible = false;
    }
    markDirty(true);
  }
  // ---- the cabbage bed on Hubert's side (Frieda's favourite) ----
  // (lage: it lies on Hubert's side of the garden's west border and turns with the garden; 3.5 m further west and 15 m further south in the
  // drawing then – the real border runs further west, and where it was his way and his car are now. BED stays in the drawing, CAB.pts are
  // places of the world.)
  const [BDX, BDY] = LAGE.an ? [-3.5, -15] : [0, 0],
    BED = { x0: -16.3 + BDX, x1: -12.7 + BDX, y0: -11.4 + BDY, y1: -8.6 + BDY };
  const CAB = (() => {
    LAGE.stelle(B(BED.x0, BED.x1, BED.y0, BED.y1, 0, 0.07, MAT.soil, { col: false, cast: false }));
    const pts = [];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 5; c++)
        pts.push(LAGE.nach(BED.x0 + 0.45 + c * 0.68 + (r % 2) * 0.15, BED.y0 + 0.5 + r * 0.9));
    const head = new THREE.SphereGeometry(0.15, 12, 9);
    {
      const p = head.attributes.position,
        v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const k = 1 + 0.07 * Math.sin(v.x * 40) * Math.sin(v.z * 37 + v.y * 20);
        p.setXYZ(i, v.x * k, v.y * k * 0.85, v.z * k);
      }
      head.computeVertexNormals();
    }
    const leaf = new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
    leaf.scale(1, 0.55, 1);
    const hm = plain({ color: 0x9bc27a, roughness: 0.6 }),
      lm = plain({ color: 0x5f8a4c, roughness: 0.75, side: THREE.DoubleSide });
    const IH = new THREE.InstancedMesh(head, hm, pts.length),
      IL = new THREE.InstancedMesh(leaf, lm, pts.length * 2),
      m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler();
    const set = (i, s) => {
      const [x, y] = pts[i];
      m4.compose(V(x, y, 0.13 * s + 0.04), q.setFromEuler(e.set(0, i * 1.3, 0)), new THREE.Vector3(s, s, s));
      IH.setMatrixAt(i, m4);
      for (let k = 0; k < 2; k++) {
        m4.compose(
          V(x, y, 0.05),
          q.setFromEuler(e.set(k ? 0.35 : -0.3, i * 0.7 + k * 1.6, k ? 0.3 : -0.2)),
          new THREE.Vector3(s * (1.05 + k * 0.15), s, s * (1.05 + k * 0.15))
        );
        IL.setMatrixAt(i * 2 + k, m4);
      }
      IH.instanceMatrix.needsUpdate = IL.instanceMatrix.needsUpdate = true;
    };
    pts.forEach((_, i) => set(i, 0.9 + ((i * 37) % 10) / 40));
    for (const im of [IH, IL]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.userData.noMerge = true;
      scene.add(im);
    }
    const size = pts.map((_, i) => 0.9 + ((i * 37) % 10) / 40);
    return {
      pts,
      eat(i, dt) {
        size[i] = Math.max(0.35, size[i] - dt * 0.03);
        set(i, size[i]);
      },
      reset() {
        pts.forEach((_, i) => {
          size[i] = 0.9 + ((i * 37) % 10) / 40;
          set(i, size[i]);
        });
      },
    };
  })();
  // ---------------- state ----------------
  function setSt(k, st, quiet) {
    const prev = Q[k].st;
    Q[k].st = st;
    track = st === 'done' ? nextOpen() || track : k;
    if (!quiet) {
      if (prev === 'new' && st !== 'done') banner('Neue Aufgabe', TITLES[k]);
      else if (st === 'done') {
        banner('Erledigt', TITLES[k] + REWARD[k]);
        SFX.chime();
        if (allDone()) setTimeout(() => banner('Alle Aufgaben erledigt', 'Willkommen in Ratscher!'), 4200);
      } else SFX.note();
    }
    save();
    renderJournal();
  }
  const REWARD = {
    goat: ' · Ronald schenkt dir Ziegenkäse',
    fire: ' · der Ofen bullert',
    diesel: ' · Hubert taut auf',
    board: ' · Samstag wird gegrillt',
    holz: ' · Hubert brummt: „Nicht schlecht.“',
    werkzeug: ' · der Kombi springt wieder an',
    stall: ' · Ronald lädt dich zum Skat ein',
  };
  // V15b: the board is made in the workshop game (werk/werk.js) – finished, it goes to Ronald
  function boardMade() {
    if (Q.board.st === 'make') setSt('board', 'deliver');
  }
  const allDone = () => Object.values(Q).every(q => q.st === 'done');
  // the stove of the pavilion exists only from the built-ins on (the start is phase 0, the old garage – boot/boot.js)
  const avail = k => k !== 'fire' || PHASE >= PHN.builtins;
  const nextOpen = () =>
    KEYS.find(k => avail(k) && Q[k].st !== 'done' && Q[k].st !== 'new') ||
    KEYS.find(k => avail(k) && Q[k].st !== 'done');
  let saveT = null;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const things = {};
      for (const [id, T] of Object.entries(PLAY.things))
        if (!T.wp && !T.tool) {
          const [kx, ky, w] = ORT.merke(T.pos[0], T.pos[1]); // lage: kept in the drawing's coordinates
          things[id] = {
            state: T.state,
            pos: [kx, ky, T.pos[2]],
            yaw: w ? (T.yaw || 0) + (w * Math.PI) / 180 : T.yaw,
            empty: T.empty || false,
            mode: T.mode || null,
            slot: PLAY.slotOf(T),
          };
        }
      LS.set({ v: 1, q: Q, track, things, sel: PLAY.inv.sel, stove: STOVE.lit });
    }, 300);
  }
  // objective text and goal position per quest and step
  function objective(k) {
    const q = Q[k],
      st = q.st,
      H_ = T => PLAY.has(T);
    switch (k) {
      case 'goat':
        return {
          new: ['Sprich mit Ronald an der Ziegenweide.', () => [R().x, R().y]],
          hay: ['Hol Heu aus dem Unterstand hinten in der Weide.', () => [PAD.hay[0], PAD.hay[1] - 0.35]],
          feed:
            H_(HAY) || q.fed.length
              ? [
                  'Leg Lotte, Frieda und Egon Heu hin (' + q.fed.length + '/3).',
                  () => {
                    const g = GOATS.filter(g => !q.fed.includes(g.gname)).sort((a, b) => a.dist() - b.dist())[0];
                    return g ? [g.x, g.y] : null;
                  },
                ]
              : ['Hol Heu aus dem Unterstand.', () => [PAD.hay[0], PAD.hay[1] - 0.35]],
          search: ['Frieda ist ausgebüxt! Finde sie – hör auf ihr Meckern.', () => [FRIEDA().x, FRIEDA().y]],
          lead: [
            'Führe Frieda zurück in Ronalds Weide (durchs Gatter an der Westseite).',
            () => [PAD.x0 + 2.2, PAD.gy],
          ],
          report: ['Sag Ronald, dass Frieda wieder da ist.', () => [R().x, R().y]],
          done: ['Erledigt. Ronald hat dir Ziegenkäse geschenkt.', null],
        }[st];
      case 'fire':
        return {
          new: ['Der Ofen in der Bibliothek ist kalt. Schau ihn dir an.', () => LAGE.nach(G.STV[0], G.STV[1])],
          axe: [
            'Hol die Axt vom Hackklotz am Holzplatz (westlich der Werkstatt).',
            () => (AXE.state === 'world' ? AXE.pos : blockPos()),
          ],
          chop: H_(AXE)
            ? ['Spalte drei Scheite am Hackklotz (' + q.chopped + '/3).', () => blockPos()]
            : ['Nimm die Axt, um Holz zu spalten.', () => (AXE.state === 'world' ? AXE.pos : blockPos())],
          gather: ['Sammle das gespaltene Holz auf.', () => pileSpot(2)],
          carry: H_(WOOD)
            ? ['Bring das Holz zum Ofen in der Bibliothek.', () => LAGE.nach(G.STV[0], G.STV[1] - 0.6)]
            : ['Nimm das Brennholz wieder auf.', () => WOOD.pos],
          done: ['Erledigt. Der Ofen brennt.', null],
        }[st];
      case 'diesel':
        return {
          new: ['Hubert sieht aus, als bräuchte er Hilfe. Sprich mit ihm.', () => [H().x, H().y]],
          fetch: H_(CAN)
            ? ['Bring den Kanister zu Huberts Traktor und tank ihn auf.', () => tankPos()]
            : [
                PHASE <= PHN.bestand
                  ? 'Hol den grünen Dieselkanister aus der alten Garage (das Schiebetor aufschieben).'
                  : 'Hol den grünen Dieselkanister von der Garage am Südende des Gartens.',
                () => CAN.pos,
              ],
          tell: ['Sag Hubert, dass der Traktor voll ist.', () => [H().x, H().y]],
          mount: ['Steig auf den Traktor (links auf den Kotflügel).', () => mountPos()],
          ride: ['Festhalten! Hubert fährt eine Runde über den Feldweg.', null],
          done: ['Erledigt. Hubert ist jetzt freundlicher.', null],
        }[st];
      case 'board': {
        if (st === 'new') return ['Ronald hat eine Bitte – frag ihn nach deiner Holzwerkstatt.', () => [R().x, R().y]];
        if (st === 'done') return ['Erledigt. Ronald hängt das Brett an die Wand.', null];
        if (window.WERK && LATE.WERK.hasFinished()) return ['Bring das Schneidebrett zu Ronald.', () => [R().x, R().y]];
        if (st === 'deliver')
          return [
            PHASE >= SAW_PH
              ? 'Nimm ein fertiges Schneidebrett (Regal, obere Ablage) und bring es Ronald.'
              : 'Nimm ein fertiges Schneidebrett (Brett über der weißen Werkbank) und bring es Ronald.',
            () => LATE.WERK.posOf('shelf'),
          ];
        const o = window.WERK && LATE.WERK.objective();
        return (
          o || ['Bau ein Stirnholz-Schneidebrett in der Werkstatt (Werkstattbuch: B).', () => LATE.WERK.posOf('rack')]
        );
      }
      case 'holz': {
        const hut = HOF.huts[HOF.stackHut];
        if (st === 'new')
          return [
            'Hubert stapelt Holz in seine Trockenhütten. Frag ihn, ob du mit anpacken kannst.',
            () => [H().x, H().y],
          ];
        if (st === 'done') return ['Erledigt. Die fünfte Hütte füllt sich.', null];
        return H_(SCHEITE)
          ? ['Schichte die Scheite in die fünfte Trockenhütte (' + q.n + '/4).', () => hutPut(hut)]
          : ['Nimm Scheite vom Haufen am Hackklotz (' + q.n + '/4).', () => HOF.heap];
      }
      case 'werkzeug':
        if (st === 'new') return ['Hubert schraubt an seinem Kombi. Frag ihn, was das Auto hat.', () => [H().x, H().y]];
        if (st === 'done') return ['Erledigt. Der Kombi läuft wieder – fürs Erste.', null];
        return H_(KEY)
          ? ['Gib Hubert den Ringschlüssel – er steht am Auto.', () => [H().x, H().y]]
          : ['Hol den 13er-Ringschlüssel von der Werkbank in Huberts Werkstatt (hinter dem Auto).', () => KEY.pos];
      case 'stall': {
        if (st === 'new')
          return evening()
            ? ['Ronald holt die Ziegen in den Stall. Frag ihn, ob du helfen kannst.', () => [R().x, R().y]]
            : ['Abends (ab halb sechs) holt Ronald die Ziegen in den Stall – frag ihn dann.', () => [R().x, R().y]];
        if (st === 'done') return ['Erledigt. Lotte, Frieda und Egon sind im Stall.', null];
        const g = GOATS.filter(g => !q.in.includes(g.gname)).sort((a, b) => a.dist() - b.dist())[0];
        return [
          'Treib die Ziegen in den Unterstand (' + q.in.length + '/3): geh hinter ihnen her.',
          () => (g ? [g.x, g.y] : [PAD.hay[0], PAD.hay[1]]),
        ];
      }
    }
  }
  const evening = () => {
    const m = window.CLOCK ? ((LATE.CLOCK.t % 1440) + 1440) % 1440 : 0;
    return m >= 17 * 60 + 30 && m < 21 * 60 + 45;
  };
  const atCar = () => !!(H().life && H().life.cur === 'car');
  // ---------------- dialogue: topics that apply right now ----------------
  function topics(who) {
    if (!ON) return [];
    const out = [],
      hasB = !!(window.WERK && LATE.WERK.hasFinished()),
      g = Q.goat.st,
      d = Q.diesel.st,
      b = Q.board.st;
    if (who === 'hubert') {
      if (d === 'new') out.push({ k: 'q_hilfe', label: 'Brauchst du Hilfe?' });
      if (d === 'fetch') out.push({ k: 'q_kanister', label: 'Wo ist der Kanister?' });
      if (d === 'tell') out.push({ k: 'q_voll', label: 'Der Traktor ist voll' });
      if (d === 'mount') out.push({ k: 'q_auf', label: 'Kann ich mitfahren?' });
      if (d === 'done' && !Q.diesel.thanked) out.push({ k: 'q_fahrt', label: 'Danke für die Fahrt' });
      if (g === 'search' || g === 'lead') out.push({ k: 'q_frieda', label: 'Hast du Frieda gesehen?' });
      if (hasB && !Q.board.shown) out.push({ k: 'q_brett', label: 'Mein Schneidebrett' });
      if (Q.holz.st === 'new') out.push({ k: 'q_holz', label: 'Soll ich mit anpacken?' });
      if (Q.werkzeug.st === 'new' && atCar()) out.push({ k: 'q_auto', label: 'Was hat das Auto?' });
    } else {
      if (g === 'new') out.push({ k: 'q_helfen', label: 'Kann ich dir helfen?' });
      if (g === 'hay' || g === 'feed') out.push({ k: 'q_heu', label: 'Wo ist das Heu?' });
      if (g === 'search' || g === 'lead') out.push({ k: 'q_wo', label: 'Wo ist Frieda?' });
      if (g === 'report') out.push({ k: 'q_frieda', label: 'Frieda ist zurück' });
      if (b === 'new') out.push({ k: 'q_werkstatt', label: 'Meine Holzwerkstatt' });
      if (b === 'make') out.push({ k: 'q_wie', label: 'Wie geht so ein Brett?' });
      if ((b === 'make' || b === 'deliver') && hasB) out.push({ k: 'q_brett', label: 'Dein Schneidebrett' });
      if (Q.stall.st === 'new' && evening() && (g === 'new' || g === 'done'))
        out.push({ k: 'q_stall', label: 'Soll ich die Ziegen reintreiben?' });
    }
    return out;
  }
  function ask(who, k) {
    if (who === 'hubert')
      switch (k) {
        case 'q_hilfe': // feat/garage: the can is in the garage now (text instead of the recorded line, which named the generator)
          return {
            text: [
              'Hilfe? Ich brauch keine Hilfe. Na gut. Der Traktor ist leer, und mit meinem Rücken schlepp ich keinen Kanister.',
              (PHASE <= PHN.bestand
                ? 'In deiner alten Blechgarage steht ein Dieselkanister, der grüne.'
                : 'Hinten an deiner Garage am Ende vom Garten steht ein Dieselkanister, der grüne.') +
                ' Bring mir den. Dann sehen wir weiter.',
            ],
            after: () => setSt('diesel', 'fetch'),
          };
        case 'q_kanister':
          return {
            text: [
              PHASE <= PHN.bestand
                ? 'In der alten Blechgarage, rechts vorn in der Ecke. Das Tor schiebt man auf. Ich warte hier nicht ewig.'
                : 'Hinten an deiner Garage, am Ende vom Garten. Ich warte hier nicht ewig.',
            ],
          };
        case 'q_voll':
          return {
            after: () => {
              setSt('diesel', 'mount');
              hubertToTractor();
            },
            end: true,
          };
        case 'q_auf':
          return { after: () => hubertToTractor(), end: true };
        case 'q_fahrt':
          return {
            after: () => {
              Q.diesel.thanked = true;
              save();
            },
          };
        case 'q_brett':
          return {
            after: () => {
              Q.board.shown = true;
              save();
            },
          };
        case 'q_holz':
          return {
            text: [
              'Anpacken? Hm. Na gut.',
              'Die Scheite vom Haufen am Hackklotz in die fünfte Hütte. Ordentlich schichten, Rinde nach oben.',
            ],
            after: () => {
              Q.holz.n = 0;
              setSt('holz', 'stack');
            },
          };
        case 'q_auto':
          return {
            text: [
              'Der Krümmer zieht Luft. Hört man doch.',
              'In der Werkstatt hinter dem Auto liegt auf der Bank der Dreizehner-Ringschlüssel. Bringst du mir den mal?',
            ],
            after: () => setSt('werkzeug', 'fetch'),
          };
      }
    else
      switch (k) {
        case 'q_helfen':
          return { after: () => setSt('goat', 'hay') };
        case 'q_frieda':
          return {
            after: () => {
              setSt('goat', 'done');
              const d = DOOR.paddockgate;
              if (d && d.target > 0.5) toggleDoor('paddockgate');
            },
            end: false,
          };
        case 'q_werkstatt':
          return {
            after: () => {
              setSt('board', 'make');
              if (window.WERK && LATE.WERK.finished().some(w => w.where !== 'ronald')) boardMade();
            },
          };
        case 'q_brett':
          return {
            before: () => {
              if (window.WERK) LATE.WERK.handOver();
            },
            after: () => setSt('board', 'done'),
          };
        case 'q_stall':
          return {
            text: [
              'Au ja, gern! Die drei wollen abends nie rein.',
              'Geh einfach hinter ihnen her, dann laufen sie vor dir weg. Rein in den Unterstand, hinten in der Ecke.',
            ],
            after: () => startHerd(),
            end: true,
          };
      }
    return null;
  }
  // ---------------- goats: feeding, petting, Frieda's escape, leading her back ----------------
  const tufts = [];
  function tuft(x, y) {
    const t = hayBundle(0.45);
    t.position.copy(V(x, y, 0.05));
    t.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
    scene.add(t);
    tufts.push({ t, life: 14 });
    markDirty(true);
  }
  function eatCtl(g, sec, tx, ty) {
    let t = 0;
    g.ctl = dt => {
      t += dt;
      g.az = lerpAngle(g.az, headingTo(g.x, g.y, tx, ty), Math.min(1, dt * 4));
      g.v = 0;
      g.fig.graze = 1;
      g.fig.anim(dt, 0);
      if (t > sec) {
        g.ctl = null;
        g.target = null;
        g.wait = 1.5;
      }
      return true;
    };
  }
  function petCtl(g, sec) {
    let t = 0;
    g.ctl = dt => {
      t += dt;
      g.az = lerpAngle(g.az, headingTo(g.x, g.y, P.x, P.y), Math.min(1, dt * 4));
      g.v = 0;
      g.fig.graze = 0;
      g.headUp = 1;
      g.fig.anim(dt, 0);
      if (t > sec) {
        g.ctl = null;
        g.target = null;
        g.wait = 2;
      }
      return true;
    };
  }
  const FEEDING = () => ['new', 'hay', 'feed'].includes(Q.goat.st);
  // the hay in the shelter at the back of the paddock: an armful each time
  PLAY.act({
    id: 'goat:haypile',
    r: 1.9,
    prio: 0.5,
    pos: [PAD.hay[0], PAD.hay[1], 0.5],
    label: () =>
      ON && FEEDING() && !PLAY.has(HAY) && HAY.state !== 'world' && Q.goat.fed.length < 3 ? 'Heu nehmen' : null,
    run: () => {
      HAYIN.scale.setScalar(0.9 * (1 - Q.goat.fed.length * 0.25));
      HAY.state = 'gone';
      PLAY.give(HAY);
    },
  });
  for (const name of ['Lotte', 'Frieda', 'Egon']) {
    PLAY.act({
      id: 'goat:feed:' + name,
      r: 1.9,
      prio: 0.6,
      obj: () => goat(name) && goat(name).fig.g,
      need: HAY,
      label: () =>
        ON && PLAY.has(HAY) && FEEDING() && !Q.goat.fed.includes(name) && !goat(name).ctl
          ? name + ' Heu hinlegen'
          : null,
      pos: () => {
        const g = goat(name);
        return [g.x, g.y, 0.5];
      },
      run: () => feed(name),
    });
    PLAY.act({
      id: 'goat:pet:' + name,
      r: 1.5,
      prio: 0.2,
      obj: () => goat(name) && goat(name).fig.g,
      label: () => {
        const g = goat(name);
        if (!g || g.ctl || PLAY.carry === HAY) return null;
        if (name === 'Frieda' && (Q.goat.st === 'search' || Q.goat.st === 'lead')) return null;
        return name + ' streicheln';
      },
      pos: () => {
        const g = goat(name);
        return [g.x, g.y, 0.5];
      },
      run: () => {
        const g = goat(name);
        petCtl(g, 3);
        bleat(g);
        if (near(R(), 12)) setTimeout(() => bark(R(), 'pet', 90), 900);
      },
    });
  }
  function feed(name) {
    const g = goat(name),
      q = Q.goat;
    if (q.st !== 'feed') setSt('goat', 'feed');
    const tx = g.x + (P.x - g.x) * 0.35,
      ty = g.y + (P.y - g.y) * 0.35;
    tuft(tx, ty);
    SFX.hay();
    eatCtl(g, 9, tx, ty);
    q.fed.push(name);
    HAYIN.scale.setScalar(0.9 * (1 - q.fed.length * 0.25));
    if (q.fed.length === 1 && name !== 'Egon' && near(R(), 30)) setTimeout(() => bark(R(), 'egon', 1e9), 1400);
    if (q.fed.length >= 3) {
      PLAY.take(HAY);
      HAY.gone();
      HAYIN.scale.setScalar(0.9);
      setTimeout(escape, 2600);
    }
    save();
    renderJournal();
  }
  // Frieda runs off through the gate (or over it), out of sight she ends up in Hubert's cabbage
  function escape() {
    const f = FRIEDA(),
      open = DOOR.paddockgate && DOOR.paddockgate.t > 0.5;
    bark(R(), open ? 'fed_open' : 'fed_jump', 1e9);
    setSt('goat', 'search');
    const path = [
      [PAD.x0 + 0.8, PAD.gy],
      [PAD.x0 - 2.6, PAD.gy + 0.2],
      [PAD.x0 - 3.2, PAD.gy + 7],
      [PAD.x0 - 3.0, PAD.gy + 14],
    ];
    let i = 0,
      t = 0;
    f.ctl = dt => {
      t += dt;
      const [tx, ty] = path[Math.min(i, path.length - 1)],
        dx = tx - f.x,
        dy = ty - f.y,
        d = Math.hypot(dx, dy);
      if (d < 0.4 && i < path.length - 1) i++;
      f.az = lerpAngle(f.az, Math.atan2(dx, dy), Math.min(1, dt * 5));
      const sp = 2.3,
        mv = Math.min(d, sp * dt);
      f.x += Math.sin(f.az) * mv;
      f.y += Math.cos(f.az) * mv;
      f.v = sp;
      f.fig.graze = 0;
      f.fig.anim(dt, sp);
      const seen = inView(f.x, f.y, 0.6) && f.dist() < 45;
      if ((t > 3 && !seen) || t > 22) {
        lost(LAGE.nach(-14.6 + BDX + Math.random() * 1.4, -10.2 + BDY + Math.random() * 1.0));
      }
      return true;
    };
  }
  function lost(at) {
    const f = FRIEDA();
    if (at) {
      f.x = at[0];
      f.y = at[1];
    }
    let t = 0,
      bt = 2 + Math.random() * 3,
      tgt = null,
      wait = 0;
    const home = [f.x, f.y],
      [bx, by] = LAGE.zurueck(f.x, f.y),
      inBed = bx > BED.x0 - 0.5 && bx < BED.x1 + 0.5 && by > BED.y0 - 0.5 && by < BED.y1 + 0.5;
    f.ctl = dt => {
      t += dt;
      bt -= dt;
      if (bt <= 0) {
        bt = 6 + Math.random() * 5;
        bleat(f);
      }
      if (!tgt && (wait -= dt) <= 0)
        tgt = inBed
          ? LAGE.nach(
              BED.x0 + 0.4 + Math.random() * (BED.x1 - BED.x0 - 0.8),
              BED.y0 + 0.4 + Math.random() * (BED.y1 - BED.y0 - 0.8)
            )
          : [home[0] + (Math.random() - 0.5) * 3, home[1] + (Math.random() - 0.5) * 3];
      if (tgt) {
        const dx = tgt[0] - f.x,
          dy = tgt[1] - f.y,
          d = Math.hypot(dx, dy);
        if (d < 0.25) {
          tgt = null;
          wait = 5 + Math.random() * 8;
        } else {
          f.az = lerpAngle(f.az, Math.atan2(dx, dy), Math.min(1, dt * 3));
          const mv = Math.min(d, 0.45 * dt);
          f.x += Math.sin(f.az) * mv;
          f.y += Math.cos(f.az) * mv;
          f.v = 0.45;
          f.fig.graze = 0;
          f.fig.anim(dt, 0.45);
          return true;
        }
      }
      f.v = 0;
      f.fig.graze = 1;
      f.fig.anim(dt, 0);
      if (inBed) {
        let bi = -1,
          bd = 0.5;
        CAB.pts.forEach((p, i) => {
          const dd = Math.hypot(p[0] - f.x, p[1] - f.y);
          if (dd < bd) {
            bd = dd;
            bi = i;
          }
        });
        if (bi >= 0) CAB.eat(bi, dt);
      }
      if (inBed && near(f, 13) && Math.hypot(H().x - f.x, H().y - f.y) < 28 && !H().drive) bark(H(), 'frieda', 1e9);
      return true;
    };
  }
  const trail = [];
  let trailLast = null;
  PLAY.act({
    id: 'goat:lead',
    r: 1.7,
    prio: 0.8,
    obj: () => FRIEDA() && FRIEDA().fig.g,
    label: () => (ON && Q.goat.st === 'search' && FRIEDA().ctl ? 'Frieda am Halsband nehmen' : null),
    pos: () => {
      const f = FRIEDA();
      return [f.x, f.y, 0.5];
    },
    run: () => lead(),
  });
  function lead() {
    const f = FRIEDA();
    setSt('goat', 'lead');
    trail.length = 0;
    trailLast = [P.x, P.y];
    bleat(f);
    PLAY.think('Komm, Frieda. Nach Hause.', 2500);
    f.ctl = dt => {
      if (trailLast && Math.hypot(P.x - trailLast[0], P.y - trailLast[1]) > 0.25) {
        trail.push([P.x, P.y]);
        trailLast = [P.x, P.y];
        if (trail.length > 200) trail.shift();
      }
      const dp = Math.hypot(P.x - f.x, P.y - f.y);
      if (dp > 12 || P.mode !== 'walk') {
        PLAY.think('Frieda ist stehen geblieben.');
        Q.goat.st = 'search';
        lost();
        renderJournal();
        return true;
      }
      let tgt = null,
        acc = 0;
      for (let i = trail.length - 1; i > 0; i--) {
        acc += Math.hypot(trail[i][0] - trail[i - 1][0], trail[i][1] - trail[i - 1][1]);
        if (acc > 1.25) {
          tgt = trail[i - 1];
          break;
        }
      }
      if (!tgt) {
        if (dp > 1.6) tgt = [P.x, P.y];
      }
      if (tgt && dp > 1.0) {
        const dx = tgt[0] - f.x,
          dy = tgt[1] - f.y,
          d = Math.hypot(dx, dy),
          sp = Math.min(2.6, Math.max(0.6, (dp - 1.0) * 1.6));
        if (d > 0.08) {
          f.az = lerpAngle(f.az, Math.atan2(dx, dy), Math.min(1, dt * 6));
          const mv = Math.min(d, sp * dt);
          f.x += Math.sin(f.az) * mv;
          f.y += Math.cos(f.az) * mv;
        }
        f.v = sp;
        f.fig.graze = 0;
        f.fig.anim(dt, sp);
      } else {
        f.v = 0;
        f.az = lerpAngle(f.az, headingTo(f.x, f.y, P.x, P.y), Math.min(1, dt * 3));
        f.fig.graze = 0;
        f.fig.anim(dt, 0);
      }
      if (f.x > PAD.x0 + 0.9 && f.x < PAD.x1 - 0.5 && f.y > PAD.y0 + 0.5 && f.y < PAD.y1 - 0.5) {
        f.ctl = null;
        f.target = null;
        f.wait = 2;
        setSt('goat', 'report');
        bark(R(), 'back', 1e9);
        bleat(f);
      }
      return true;
    };
  }
  // ---------------- fire ----------------
  const stoveFront = () => [...LAGE.nach(G.STV[0], G.STV[1] - 0.62), G.zF + 0.5];
  PLAY.act({
    id: 'fire:stove',
    r: 1.5,
    prio: 0.5,
    obj: () => window.stoveGlow,
    pos: stoveFront,
    need: () => (PLAY.has(WOOD) ? WOOD : null),
    label: () => {
      if (!ON || PHASE < PHN.stove || STOVE.lit || P.feet > G.zE) return null;
      if (PLAY.has(WOOD)) return 'Holz einlegen und anzünden';
      return 'Ofen ansehen';
    },
    hold: () => (PLAY.has(WOOD) ? 3.4 : 0),
    holdLabel: 'Feuer machen …',
    anim3: 'kneel',
    start: () => {
      SFX.clunk();
    },
    work: k => {
      if (k > 0.55 && !fireSnd.m) {
        fireSnd.m = 1;
        SFX.match();
      }
      if (k > 0.8 && !fireSnd.w) {
        fireSnd.w = 1;
        SFX.whoomp();
      }
    },
    cancel: () => {
      fireSnd.m = fireSnd.w = 0;
    },
    run: () => {
      fireSnd.m = fireSnd.w = 0;
      if (PLAY.has(WOOD)) {
        PLAY.take(WOOD);
        WOOD.gone();
        STOVE.light();
        setSt('fire', 'done');
        setTimeout(() => PLAY.think('So. Jetzt wird es gemütlich.'), 1200);
        return;
      }
      const st = Q.fire.st;
      if (st === 'new') {
        PLAY.think(
          'Der Ofen ist kalt. Für ein Feuer brauche ich gespaltenes Holz – am Holzplatz westlich der Werkstatt liegen Stämme, die Axt steckt im Hackklotz.',
          6500
        );
        setSt('fire', PLAY.has(AXE) ? 'chop' : 'axe');
      } else PLAY.think(objective('fire')[0]);
    },
  });
  const fireSnd = { m: 0, w: 0 };
  let chopping = false;
  PLAY.act({
    id: 'fire:chop',
    r: 1.5,
    prio: 0.6,
    obj: () => LOG,
    pos: () => {
      const [x, y] = blockPos();
      return [x, y, BLOCK.top];
    },
    need: AXE,
    gest3: false,
    label: () =>
      ON &&
      chopOn() &&
      PLAY.has(AXE) &&
      (Q.fire.st === 'chop' || Q.fire.st === 'axe') &&
      Q.fire.chopped < 3 &&
      !chopping
        ? 'Holz spalten (' + Q.fire.chopped + '/3)'
        : null,
    run: async () => {
      if (chopping) return;
      chopping = true;
      if (Q.fire.st === 'axe') Q.fire.st = 'chop';
      logOnBlock(true);
      SFX.swing();
      await HELD.play(
        0.5,
        k =>
          k < 0.62
            ? { rx: -1.1 * (k / 0.62), dy: 0.14 * (k / 0.62), dz: 0.05 * (k / 0.62) }
            : { rx: -1.1 + 2.3 * Math.min(1, (k - 0.62) / 0.16), dy: 0.14 - 0.3 * Math.min(1, (k - 0.62) / 0.16) },
        'chop'
      );
      SFX.chop();
      const n = Q.fire.chopped;
      LOG.visible = false;
      splitFly(n);
      Q.fire.chopped = n + 1;
      markDirty(true);
      await HELD.play(0.45, k => ({ rx: 1.2 * (1 - k), dy: -0.16 * (1 - k) }), 'chopback');
      if (Q.fire.chopped >= 3) {
        setSt('fire', 'gather');
      } else {
        setTimeout(() => logOnBlock(true), 350);
        save();
        renderJournal();
      }
      chopping = false;
    },
  });
  function splitFly(n) {
    const [bx, by] = blockPos();
    const a = HALVES[n * 2],
      b = HALVES[n * 2 + 1];
    let t = 0;
    const s0 = V(bx, by, BLOCK.top + 0.15);
    const tg = [pileSpot(n * 2), pileSpot(n * 2 + 1)];
    for (const h of [a, b]) {
      h.visible = true;
      h.position.copy(s0);
    }
    const step = dt => {
      t += dt;
      const k = Math.min(1, t / 0.45);
      [a, b].forEach((h, j) => {
        const e = V(tg[j][0], tg[j][1], 0.07);
        h.position.lerpVectors(s0, e, k);
        h.position.y += Math.sin(k * Math.PI) * 0.35;
        h.rotation.set((Math.PI / 2) * k + (j ? 0.2 : -0.2), 0, 0.8 * (n * 2 + j) * k, 'XYZ');
      });
      markDirty();
      return k < 1;
    };
    const fn = dt => {
      if (!step(dt)) {
        const i = window.TICKS.indexOf(fn);
        if (i >= 0) window.TICKS.splice(i, 1);
      }
    };
    window.TICKS.push(fn);
  }
  PLAY.act({
    id: 'fire:gather',
    r: 1.5,
    prio: 0.6,
    obj: () => HALVES[0],
    pos: () => {
      const [x, y] = pileSpot(2);
      return [x, y, 0.1];
    },
    label: () =>
      ON && chopOn() && Q.fire.st === 'gather' && WOOD.state !== 'world' && !PLAY.has(WOOD)
        ? 'Brennholz aufsammeln'
        : null,
    run: () => {
      showPile(0);
      WOOD.state = 'gone';
      PLAY.give(WOOD);
    },
  });
  // ---------------- Hubert's diesel and the ride along ----------------
  const tr = () => TRACTOR.g,
    home = () => !H().drive && Math.hypot(tr().position.x - TRACTOR_HOME.x, -tr().position.z - TRACTOR_HOME.y) < 0.6;
  const trLocal = (lx, ly) => {
    const az = -tr().rotation.y,
      x = tr().position.x,
      y = -tr().position.z;
    return [x + Math.sin(az) * ly + Math.cos(az) * lx, y + Math.cos(az) * ly - Math.sin(az) * lx];
  }; // lx: to the right, ly: forwards
  const tankPos = () => {
      const [x, y] = trLocal(0, 0.55);
      return [x, y];
    },
    mountPos = () => trLocal(-1.0, -0.45);
  PLAY.act({
    id: 'diesel:fill',
    r: 1.9,
    prio: 0.7,
    obj: () => tr(),
    pos: () => [...tankPos(), 1.2],
    need: CAN,
    label: () => (ON && PLAY.has(CAN) && !CAN.empty && Q.diesel.st === 'fetch' && home() ? 'Traktor tanken' : null),
    hold: 4.4,
    holdLabel: 'Tanken …',
    anim3: 'pour',
    start: () => {
      SFX.glug(4.2);
      if (near(H(), 9)) bark(H(), 'fill', 120);
    },
    work: k => {
      HELD.anim = {
        t: 0,
        dur: 1,
        f: () => ({ rz: -1.0 * Math.min(1, k * 4), dy: 0.22 * Math.min(1, k * 4), dx: -0.12 * Math.min(1, k * 4) }),
        res: () => {},
        kind: 'pour',
      };
    },
    cancel: () => {
      HELD.anim = null;
    },
    run: () => {
      HELD.anim = null;
      CAN.empty = true;
      const [x, y] = trLocal(-1.3, 0.9);
      PLAY.take(CAN);
      CAN.place(x, y, 0, -tr().rotation.y);
      setSt('diesel', 'tell');
      PLAY.think('Voll. Jetzt Hubert Bescheid sagen.', 2600);
    },
  });
  PLAY.act({
    id: 'diesel:mount',
    r: 2.3,
    prio: 0.8,
    obj: () => tr(),
    pos: () => [...mountPos(), 1.0],
    label: () => (ON && Q.diesel.st === 'mount' && home() && !PLAY.seat ? 'Auf den Traktor steigen' : null),
    run: () => mount(),
  });
  function hubertToTractor() {
    const h = H();
    h.tractorT = 1e9;
    const [tx, ty] = trLocal(1.0, -0.9);
    h.ctl = dt => {
      if (h.talking || h.drive) return false;
      const dx = tx - h.x,
        dy = ty - h.y,
        d = Math.hypot(dx, dy);
      if (d > 0.3) {
        h.az = lerpAngle(h.az, Math.atan2(dx, dy), Math.min(1, dt * 3));
        const sp = 1.0,
          mv = Math.min(d, sp * dt);
        h.x += Math.sin(h.az) * mv;
        h.y += Math.cos(h.az) * mv;
        h.v = sp;
        h.fig.anim(dt, sp);
      } else {
        h.v = 0;
        h.az = lerpAngle(h.az, headingTo(h.x, h.y, tr().position.x, -tr().position.z), Math.min(1, dt * 2));
        h.fig.anim(dt, 0);
        if (Q.diesel.st === 'ride' && PLAY.seat && PLAY.seat.kind === 'ride' && !h.drive) {
          h.ctl = null;
          startDrive(h);
          h.drive.passenger = true;
          bark(h, 'ride_1', 0);
        }
      }
      return true;
    };
  }
  let rideYaw = null;
  function mount() {
    setSt('diesel', 'ride', true);
    renderJournal();
    if (!H().ctl && !H().drive) hubertToTractor();
    const seatF = () => {
      const [x, y] = trLocal(-0.62, -0.42);
      return { x, y, z: 2.05 };
    };
    rideYaw = -tr().rotation.y;
    PLAY.sit({
      kind: 'ride',
      lock: true,
      lockMsg: 'Während der Fahrt wird nicht abgesprungen.',
      follow: () => {
        const az = -tr().rotation.y;
        if (rideYaw != null) {
          let d = az - rideYaw;
          while (d > Math.PI) d -= 2 * Math.PI;
          while (d < -Math.PI) d += 2 * Math.PI;
          P.yaw += (d * 180) / Math.PI;
        }
        rideYaw = az;
        return seatF();
      },
      yaw: (-tr().rotation.y * 180) / Math.PI,
      pitch: -4,
      back: [...mountPos(), 0],
      onSit: () => SFX.clunk(),
    });
  }
  const RIDE_LINES = { 3: 'ride_2', 5: 'ride_4', 7: 'ride_3' };
  function driveWp(i) {
    const h = H();
    if (!(h.drive && h.drive.passenger)) return;
    const id = RIDE_LINES[i];
    if (id) bark(h, id, 0);
  }
  function driveEnd(w) {
    if (Q.diesel.st !== 'ride') return;
    const [x, y] = mountPos();
    if (PLAY.seat) {
      PLAY.seat.back = [x, y, 0];
      PLAY.stand(true);
    }
    rideYaw = null;
    bark(w, 'ride_end', 0);
    w.tractorT = 300 + Math.random() * 200;
    w.avoidUntil = 0;
    setTimeout(() => setSt('diesel', 'done'), 2400);
  }
  // ---------------- feat/nachbarn: wood for Hubert's drying hut ----------------
  // (the huts stand along the lane, their open fronts to it – garden/hof_hubert.js: where one stands to fill it is the hut's front)
  function hutPut(h) {
    const f = h.front || [h.x + 0.95, h.y];
    return [h.x + (f[0] - h.x) * 0.6, h.y + (f[1] - h.y) * 0.6];
  }
  const SCHEITE = PLAY.thing({
    id: 'scheite',
    name: 'Scheite',
    carry3: 'arms',
    grip3: { fwd: 0.18, dy: -0.08 },
    desc: 'Gespaltenes Holz von Huberts Hackplatz – für seine Trockenhütte.',
    world: woodBundle(),
    held: woodBundle(),
    r: 1.4,
    hz: 0.15,
    vm: { x: 0.06, y: -0.34, z: -0.5, rx: 0.3 },
    sfx: () => SFX.clunk(),
  });
  SCHEITE.gone();
  PLAY.act({
    id: 'holz:take',
    r: 1.7,
    prio: 0.6,
    pos: () => [HOF.heap[0], HOF.heap[1], 0.3],
    label: () => (ON && Q.holz.st === 'stack' && !PLAY.has(SCHEITE) ? 'Scheite aufnehmen' : null),
    run: () => {
      SCHEITE.state = 'gone';
      PLAY.give(SCHEITE);
      renderJournal();
    },
  });
  PLAY.act({
    id: 'holz:put',
    r: 1.9,
    prio: 0.7,
    need: SCHEITE,
    pos: () => [...hutPut(HOF.huts[HOF.stackHut]), 0.9],
    label: () =>
      ON && Q.holz.st === 'stack' && PLAY.has(SCHEITE) ? 'In die Trockenhütte schichten (' + Q.holz.n + '/4)' : null,
    hold: 1.6,
    holdLabel: 'Schichten …',
    run: () => {
      PLAY.take(SCHEITE);
      SCHEITE.gone();
      SFX.clunk();
      Q.holz.n++;
      const h = HOF.huts[HOF.stackHut];
      HOF.fillHut(Math.min(1, h.fill + 0.05));
      if (Q.holz.n >= 4) {
        setSt('holz', 'done');
        if (near(H(), 25)) setTimeout(() => H().sayText('Nicht schlecht. Du kannst ja doch was.'), 900);
      } else {
        if (Q.holz.n === 2 && near(H(), 20)) H().sayText('Rinde nach oben, hab ich gesagt.');
        save();
        renderJournal();
      }
    },
  });
  // ---------------- feat/nachbarn: the spanner for Hubert's car ----------------
  const KEYM = plain({ color: 0x8d9398, metalness: 0.85, roughness: 0.3 });
  function spanner() {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.24, 0.012), KEYM);
    h.position.y = 0.13;
    g.add(h);
    for (const y of [0.0, 0.26]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 12), KEYM);
      r.position.y = y;
      g.add(r);
    }
    return g;
  }
  const KEY = PLAY.thing({
    id: 'ringschluessel',
    name: '13er-Ringschlüssel',
    carry3: 'tool',
    grip3: { at: 0.4, len: 0.28 },
    desc: 'Huberts Dreizehner-Ringschlüssel. Ölig.',
    world: (() => {
      const g = spanner();
      g.rotation.z = Math.PI / 2; // lying on the bench
      const w = new THREE.Group();
      w.add(g);
      g.position.y = 0.012;
      return w;
    })(),
    held: spanner(),
    r: 1.3,
    hz: 0.1,
    vm: { x: 0.3, y: -0.25, z: -0.5, rx: -0.4, rz: 0.3 },
    onTake: () => renderJournal(),
  });
  const keyHome = () => {
    const s = SHEDS[3] || SHEDS[0],
      b = s ? s.bench : HOF.carShed;
    return [b[0] + (s ? s.v[0] * 0.5 : 0), b[1] + (s ? s.v[1] * 0.5 : 0)];
  };
  PLAY.act({
    id: 'werkzeug:give',
    r: 2.3,
    prio: 0.9,
    need: KEY,
    obj: () => H().fig.g,
    pos: () => [H().x, H().y, 1.0],
    label: () =>
      ON && Q.werkzeug.st === 'fetch' && PLAY.has(KEY) && !H().drive && H().fig.g.visible
        ? 'Hubert den Schlüssel geben'
        : null,
    run: () => {
      PLAY.take(KEY);
      const [x, y] = keyHome();
      KEY.place(x, y, 0.9, 0.3);
      setSt('werkzeug', 'done');
      H()
        .sayText('Na also. Der Dreizehner.')
        .then(() => H().sayText('So. Der hält wieder. Bis zum nächsten Mal.'));
      // and the engine runs for a moment (the tractor's recording, higher)
      setTimeout(() => {
        if (!audio.ready()) return;
        audio.loopAt('kombi', 'tractor', HOF.car.x, HOF.car.y + 2, { vol: 0.5, ref: 9, rate: 1.8 });
        setTimeout(() => audio.stopLoop('kombi', 1.2), 5000);
      }, 3500);
    },
  });
  // ---------------- feat/nachbarn: the goats into the shelter in the evening (herding: they run away from the visitor) ----------------
  const SHELTER = () => ({ x0: PAD.x1 - 3.6, x1: PAD.x1 - 0.6, y0: PAD.y1 - 3.6, y1: PAD.y1 - 0.7 });
  const inShelter = g => {
    const S = SHELTER();
    return g.x > S.x0 && g.x < S.x1 && g.y > S.y0 && g.y < S.y1;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function startHerd() {
    Q.stall.in = [];
    setSt('stall', 'herd');
    for (const g of GOATS) if (!g.ctl) herdCtl(g);
  }
  function herdCtl(g) {
    let tgt = null,
      sp = 0;
    g.ctl = dt => {
      if (Q.stall.st !== 'herd') {
        g.ctl = null;
        return false;
      }
      const S = SHELTER();
      if (Q.stall.in.includes(g.gname)) {
        // inside: a few steps now and then, eating
        if (!tgt && Math.random() < dt / 6)
          tgt = [S.x0 + 0.5 + Math.random() * (S.x1 - S.x0 - 1), S.y0 + 0.4 + Math.random() * (S.y1 - S.y0 - 0.8)];
        sp = 0.4;
      } else if (Math.hypot(P.x - g.x, P.y - g.y) < 3.4 && P.mode === 'walk') {
        // away from the visitor, drawn towards the open side of the shelter
        const ax = g.x - P.x,
          ay = g.y - P.y,
          L = Math.hypot(ax, ay) || 1,
          ex = S.x0 - 0.3 - g.x,
          ey = (S.y0 + S.y1) / 2 - g.y,
          M = Math.hypot(ex, ey) || 1,
          dx = (ax / L) * 0.6 + (ex / M) * 0.8,
          dy = (ay / L) * 0.6 + (ey / M) * 0.8,
          K = Math.hypot(dx, dy) || 1;
        tgt = [
          clamp(g.x + (dx / K) * 2.2, PAD.x0 + 0.6, PAD.x1 - 0.6),
          clamp(g.y + (dy / K) * 2.2, PAD.y0 + 0.6, PAD.y1 - 0.6),
        ];
        if (M < 1.6) tgt = [S.x0 + 1.2, (S.y0 + S.y1) / 2]; // at the opening: in
        sp = 1.6;
      }
      if (tgt) {
        const dx = tgt[0] - g.x,
          dy = tgt[1] - g.y,
          d = Math.hypot(dx, dy);
        if (d < 0.15) tgt = null;
        else {
          g.az = lerpAngle(g.az, Math.atan2(dx, dy), Math.min(1, dt * 6));
          const mv = Math.min(d, sp * dt);
          g.x += Math.sin(g.az) * mv;
          g.y += Math.cos(g.az) * mv;
          g.v = sp;
          g.fig.graze = 0;
          g.fig.anim(dt, sp);
        }
      }
      if (!tgt) {
        g.v = 0;
        g.fig.graze = 1;
        g.fig.anim(dt, 0);
      }
      if (!Q.stall.in.includes(g.gname) && inShelter(g)) {
        Q.stall.in.push(g.gname);
        bleat(g);
        tgt = null;
        if (Q.stall.in.length >= 3) {
          setSt('stall', 'done');
          setTimeout(() => R().sayText('Na bitte, alle drei drin! Freitag kommst du mit zum Skat, ja?'), 700);
        } else {
          if (Q.stall.in.length === 1) R().sayText(g.gname + ' ist drin. Weiter so!');
          save();
          renderJournal();
        }
      }
      return true;
    };
  }
  // ---------------- journal, tracker, banner ----------------
  const jr = (() => {
    const el = document.createElement('aside');
    el.id = 'quests';
    el.hidden = true;
    el.setAttribute('aria-label', 'Aufgaben');
    ($('p-3d') || document.body).appendChild(el);
    return el;
  })();
  const tk = $('qtrack'),
    bn = (() => {
      const el = document.createElement('div');
      el.id = 'qbanner';
      el.hidden = true;
      ($('p-3d') || document.body).appendChild(el);
      return el;
    })();
  let bnT = null;
  function banner(a, b) {
    bn.innerHTML = '<small></small><b></b>';
    bn.querySelector('small').textContent = a;
    bn.querySelector('b').textContent = b;
    bn.hidden = false;
    bn.classList.remove('go');
    void bn.offsetWidth;
    bn.classList.add('go');
    clearTimeout(bnT);
    bnT = setTimeout(() => {
      bn.hidden = true;
    }, 4200);
  }
  const STATUS = st => (st === 'done' ? 'erledigt' : st === 'new' ? 'offen' : 'läuft');
  // phase 2 (building block 2): one journal for the tasks of every feature – the neighbours' tasks here, the village and the office add
  // theirs as sources of KERN.tasks (core/kern.js); the tracked task is a key 'source:id' (the neighbours' own keys also without source)
  KERN.tasks.source({
    id: 'nachbarn',
    order: 10,
    list: () =>
      KEYS.filter(avail).map(k => {
        const o = objective(k) || ['', null],
          st = Q[k].st;
        return {
          id: k,
          title: TITLES[k],
          who: WHO[k],
          status: STATUS(st),
          text: o[0],
          target: o[1] || null,
          z: k === 'fire' && (st === 'carry' || st === 'new') ? G.zF : 0,
        };
      }),
  });
  const keyOf = t => (t && t.includes(':') ? t : 'nachbarn:' + t);
  // tasks defined as data (core/tasks.js) announce themselves like the neighbours' tasks
  KERN.on('task:start', d => {
    banner('Neue Aufgabe', d.title);
    SFX.note();
    const cur = KERN.tasks.list().find(e => e.key === keyOf(track));
    if (!cur || cur.status === 'erledigt') {
      track = 'aufgaben:' + d.id;
      save();
    }
    renderJournal();
  });
  KERN.on('task:step', d => {
    PLAY.think(d.title + ': ' + d.step, 6500);
    renderJournal();
  });
  KERN.on('task:done', d => {
    banner('Erledigt', d.title + (d.done ? ' · ' + d.done : ''));
    SFX.chime();
    renderJournal();
  });
  const esc = t => String(t == null ? '' : t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  function renderJournal() {
    if (jr.hidden) {
      updateBtn();
      return;
    }
    const tr = keyOf(track);
    jr.innerHTML =
      '<h3>Aufgaben<button type="button" class="x" aria-label="Schließen">×</button></h3>' +
      KERN.tasks
        .list()
        .map(e => {
          const done = e.status === 'erledigt',
            on = tr === e.key;
          // the neighbours' texts are written here (with markup); other sources give plain text
          const txt = e.src === 'nachbarn' ? e.text : esc(e.text);
          return `<div class="qi${on ? ' tr' : ''}${done ? ' dn' : ''}" data-q="${esc(e.key)}"><div class="qh"><b>${esc(e.title)}</b><span class="qs ${done ? 'ok' : e.status === 'offen' ? '' : 'run'}">${esc(e.status)}</span></div><div class="qw">${esc(e.who)}</div><p>${txt}</p>${!done ? `<button type="button" class="qt" data-track="${esc(e.key)}" aria-pressed="${on}">${on ? 'Wird verfolgt' : 'Verfolgen'}</button>` : ''}</div>`;
        })
        .join('') +
      '<div class="qf"><span>E / Knopf: handeln · Q: ablegen, aufstehen · J: Aufgaben</span><button type="button" id="qreset">Neu beginnen</button></div>';
    jr.querySelector('.x').addEventListener('click', () => toggleJournal(false));
    jr.querySelectorAll('[data-track]').forEach(b =>
      b.addEventListener('click', () => {
        track = b.dataset.track;
        save();
        renderJournal();
      })
    );
    const rs = $('qreset');
    rs.addEventListener('click', () => {
      if (rs.dataset.sure) {
        reset();
        return;
      }
      rs.dataset.sure = '1';
      rs.textContent = 'Wirklich alles zurücksetzen?';
      setTimeout(() => {
        if (rs.isConnected) {
          delete rs.dataset.sure;
          rs.textContent = 'Neu beginnen';
        }
      }, 4000);
    });
    updateBtn();
  }
  function updateBtn() {
    const b = $('questbtn');
    if (!b) return;
    const n = KERN.tasks.list().filter(e => e.status !== 'erledigt').length;
    b.querySelector('span').textContent = n ? n + ' offen' : 'alle erledigt';
    b.setAttribute('aria-pressed', jr.hidden ? 'false' : 'true');
  }
  function toggleJournal(v) {
    jr.hidden = !(v ?? jr.hidden);
    renderJournal();
  }
  $('questbtn')?.addEventListener('click', () => toggleJournal());
  window.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || (window.PIANO && PIANO.on)) return;
    if (e.key === 'j' || e.key === 'J') {
      toggleJournal();
      e.preventDefault();
    }
  });
  let tkLast = '',
    tkTxt = '',
    tkFull = 0,
    mkAcc = 0;
  // the card shows the whole task for a few seconds when it changes, then folds to title, arrow and distance (Falko, 23.10.2026: the
  // displays should not cover the view all the time); a tap unfolds it, a tap on the open card opens the journal
  const TK_FULL = 8000;
  // the tracked entry: the neighbours' own every frame (cheap), another source's four times a second
  let teAcc = 1,
    teLast = null;
  function trackedEntry(dt) {
    const key = keyOf(track);
    if (key.startsWith('nachbarn:')) {
      const k = key.slice(9);
      if (!Q[k] || !avail(k)) return null;
      const o = objective(k) || ['', null];
      return {
        key,
        src: 'nachbarn',
        title: TITLES[k],
        status: STATUS(Q[k].st),
        text: o[0],
        target: o[1] || null,
        z: k === 'fire' && (Q.fire.st === 'carry' || Q.fire.st === 'new') ? G.zF : 0,
      };
    }
    teAcc += dt;
    if (teAcc > 0.25 || !teLast || teLast.key !== key) {
      teAcc = 0;
      teLast = KERN.tasks.list().find(e => e.key === key) || null;
    }
    return teLast;
  }
  function updateTracker(dt) {
    if (!ON || !tk) return;
    // (v25-erleben: nor while one plans the garden – its yellow sign hung over the neighbour there, and asked for four pictures a second)
    const show =
      P.mode === 'walk' && !(typeof PLAN !== 'undefined' && PLAN.on) && document.body.dataset.gbmodus !== '1';
    const e = show ? trackedEntry(dt) : null;
    let txt = '',
      arrow = null,
      dist = null,
      tp = null;
    if (e && e.status !== 'erledigt') {
      txt = e.text;
      try {
        tp = e.target ? e.target() : null;
      } catch (err) {
        tp = null;
      }
      if (tp) {
        dist = Math.hypot(tp[0] - P.x, tp[1] - P.y);
        arrow = (Math.atan2(tp[0] - P.x, tp[1] - P.y) * 180) / Math.PI - P.yaw;
      }
    }
    const key = txt + '|' + (dist != null ? Math.round(dist) : '') + '|' + (arrow != null ? Math.round(arrow / 8) : '');
    if (txt !== tkTxt) {
      tkTxt = txt;
      tkFull = performance.now() + TK_FULL;
      tk.classList.remove('mini');
    } else if (txt && tkFull && performance.now() > tkFull) {
      tkFull = 0;
      tk.classList.add('mini');
    }
    if (key !== tkLast) {
      tkLast = key;
      tk.hidden = !txt;
      if (txt) {
        tk.innerHTML =
          `<b>${esc(e.title)}</b><span>${e.src === 'nachbarn' ? txt : esc(txt)}</span>` +
          (dist != null && dist > 2.5
            ? `<i style="transform:rotate(${arrow.toFixed(0)}deg)">↑</i><em>${Math.round(dist)} m</em>`
            : '');
      }
    }
    // marker over the goal (feat/zombie-ziele: a target that draws its own marker says so – target.ownMark, zombie/z_ziele.js)
    if (tp && dist > 3.5 && show && !(e.target && e.target.ownMark)) {
      const z = (e.z || 0) + 2.1 + Math.sin(performance.now() / 400) * 0.06;
      MARK.position.copy(V(tp[0], tp[1], z));
      const s = THREE.MathUtils.clamp(dist * 0.03, 0.22, 1.1);
      MARK.scale.set(s, s, 1);
      if (!MARK.visible) {
        MARK.visible = true;
        markDirty();
      }
      mkAcc += dt;
      if (mkAcc > 0.25) {
        mkAcc = 0;
        markDirty();
      }
    } else if (MARK.visible) {
      MARK.visible = false;
      markDirty();
    }
  }
  tk?.addEventListener('click', () => {
    if (tk.classList.contains('mini')) {
      tk.classList.remove('mini');
      tkFull = performance.now() + TK_FULL;
    } else toggleJournal(true);
  });
  // ---------------- per frame ----------------
  let hintShown = false;
  window.TICKS.push(dt => {
    if (!ON) return;
    hideItems();
    chopPhase();
    for (let i = tufts.length - 1; i >= 0; i--) {
      const t = tufts[i];
      t.life -= dt;
      if (t.life < 3) {
        t.t.scale.setScalar(Math.max(0.01, (0.45 * t.life) / 3));
        markDirty();
      }
      if (t.life <= 0) {
        scene.remove(t.t);
        tufts.splice(i, 1);
      }
    }
    const h = H();
    if (['fetch', 'tell', 'mount', 'ride'].includes(Q.diesel.st) && !h.drive) h.tractorT = Math.max(h.tractorT, 1e8);
    updateTracker(dt);
    if (!hintShown && P.mode === 'walk' && LOAD.ready) {
      hintShown = true;
      const seen = !SAVE.once('pav-v14'); // one-time hint /* (V15: the menu's word about the new controls replaces this one) */
    }
  });
  // ---------------- load / reset ----------------
  function placeDefaults() {
    axeInBlock();
    chopPh = null; // the next tick hides it again if the chopping place is not there in this phase
    SCHEITE.gone();
    {
      const [x, y] = keyHome();
      KEY.place(x, y, 0.9, 0.3);
    }
    CAN.empty = false;
    canHome();
    HAY.gone();
    WOOD.gone();
    logOnBlock(false);
    showPile(0);
  }
  // feat/garage: where the diesel can stands by default (the garage of the current phase)
  function canHome() {
    const h = GARAGE.home(PHASE).diesel;
    CAN.place(h[0], h[1], h[2], (-h[3] * Math.PI) / 180);
  }
  function load() {
    const s = LS.get();
    placeDefaults();
    if (!s || s.v !== 1) {
      renderJournal();
      return;
    }
    for (const k of Object.keys(Q)) if (s.q && s.q[k]) Object.assign(Q[k], s.q[k]);
    track = s.track || track;
    // steps that cannot survive a reload fall back to the last safe one
    if (Q.goat.st === 'lead') Q.goat.st = 'search';
    if (Q.diesel.st === 'ride') Q.diesel.st = 'mount';
    if (Q.fire.st === 'chop' && Q.fire.chopped >= 3) Q.fire.st = 'gather';
    if (Q.stall.st === 'herd') Q.stall.st = 'new'; // (where the goats were is not kept)
    if (!Array.isArray(Q.stall.in)) Q.stall.in = [];
    if (!(Q.holz.n >= 0 && Q.holz.n <= 4)) Q.holz.n = 0;
    if (Q.board.stage !== undefined) {
      if (['saw', 'plane', 'glue', 'endgrain', 'sand', 'oil', 'deliver'].includes(Q.board.st)) Q.board.st = 'make';
      delete Q.board.stage;
    } // (V14 steps: the board is now made in the workshop game)
    const inv = [];
    for (const [id, t] of Object.entries(s.things || {})) {
      const T = PLAY.things[id];
      if (!T || T.wp || T.tool) continue;
      if (t.empty) T.empty = true;
      if (t.mode) T.mode = t.mode;
      if (t.state === 'world' && t.pos) {
        if (T === AXE && t.mode === 'stuck') axeInBlock();
        // lage: the spanner still on Hubert's bench (0.9 m high) stays on it – his workshop has its own way to its real place
        else if (T === KEY && LAGE.an && Math.abs(t.pos[2] - 0.9) < 0.02) continue;
        else {
          const [x, y, w] = ORT.lies(t.pos[0], t.pos[1]);
          T.place(x, y, t.pos[2], (t.yaw || 0) + (w * Math.PI) / 180);
        }
      } else if (t.state === 'gone') T.gone();
      else if (t.state === 'hand' || t.state === 'inv') {
        inv.push([T, t.slot]);
        T.gone();
      }
    }
    // feat/garage: a can left where it stood before (by the generator at the workshop) goes to the garage
    if (CAN.state === 'world' && Math.hypot(CAN.pos[0] - WT(3.78, -37.95)[0], CAN.pos[1] - WT(3.78, -37.95)[1]) < 0.6)
      canHome();
    if (inv.length)
      setTimeout(() => {
        for (const [T, sl] of inv) PLAY.give(T, sl);
        PLAY.select(s.sel ?? inv[0][1] ?? 0, true);
      }, 50);
    if (Q.fire.st === 'gather') showPile(6);
    else if (Q.fire.st === 'chop') showPile(Q.fire.chopped * 2);
    if (Q.goat.st === 'search') lost(LAGE.nach(-14.6 + BDX, -9.8 + BDY));
    if (Q.goat.st === 'done') {
      const d = DOOR.paddockgate;
      if (d) {
        d.t = d.target = 0;
        poseDoor(d);
      }
    }
    if (Q.diesel.st === 'mount') hubertToTractor();
    if (s.stove || Q.fire.st === 'done') STOVE.light(true);
    renderJournal();
  }
  function reset() {
    LS.del();
    for (const k of Object.keys(Q)) {
      for (const f of Object.keys(Q[k])) delete Q[k][f];
    }
    Object.assign(Q.goat, { st: 'new', fed: [] });
    Object.assign(Q.fire, { st: 'new', chopped: 0 });
    Object.assign(Q.diesel, { st: 'new', empty: false, thanked: false });
    Object.assign(Q.board, { st: 'new', shown: false });
    Object.assign(Q.holz, { st: 'new', n: 0 });
    Object.assign(Q.werkzeug, { st: 'new' });
    Object.assign(Q.stall, { st: 'new', in: [] });
    if (PLAY.seated()) PLAY.stand(true);
    PLAY.clearInv();
    HAYIN.scale.setScalar(0.9);
    for (const g of GOATS) {
      g.ctl = null;
    }
    FRIEDA().x = PAD.x1 - 3;
    FRIEDA().y = PAD.y0 + 10;
    H().ctl = null;
    H().tractorT = 120;
    CAB.reset();
    STOVE.put();
    if (window.WERK) LATE.WERK.reset();
    if (window.GEAR) LATE.GEAR.reset();
    const d = DOOR.paddockgate;
    if (d) {
      d.t = d.target = 1;
      poseDoor(d);
    }
    track = 'goat';
    placeDefaults();
    save();
    renderJournal();
    KERN.emit('reset', {}); // features with their own saved progress start anew too (npc/ki.js: what the neighbours remember)
    toast('Alle Aufgaben zurückgesetzt.');
  }
  if (ON) whenLoaded(() => setTimeout(load, 300));
  return {
    topics,
    ask,
    event(n) {
      if (n === 'hubertbench' && near(H(), 16)) bark(H(), 'bench', 120);
    },
    friendly: who =>
      (who === 'hubert'
        ? Q.diesel.st === 'done' || Q.holz.st === 'done' || Q.werkzeug.st === 'done'
        : Q.goat.st === 'done' || Q.board.st === 'done') || FRIEND.some(f => f(who)),
    // more reasons to be friends, from later modules (npc/ki.js: the neighbour's opinion of the player after free conversations)
    befriend: f => FRIEND.push(f),
    // feat/nachbarn (npc/life.js): what a task needs of the neighbours' day – holds(kind): keep the tractor at home / the goats free;
    // wants(who): the activity a task needs right now (Hubert at his car while you fetch the spanner, Ronald at the shelter while you herd)
    holds: k =>
      k === 'tractor'
        ? ['fetch', 'tell', 'mount', 'ride'].includes(Q.diesel.st)
        : k === 'goats'
          ? Q.stall.st === 'herd'
          : false,
    wants: who =>
      who === 'hubert' ? (Q.werkzeug.st === 'fetch' ? 'car' : null) : Q.stall.st === 'herd' ? 'stall' : null,
    driveWp,
    driveEnd,
    objective,
    Q,
    things: { AXE, HAY, WOOD, CAN, SCHEITE, KEY },
    startHerd,
    reset,
    toggleJournal,
    get track() {
      return track;
    },
    set track(k) {
      track = k;
      renderJournal();
    },
    boardMade,
    banner,
    lost,
    escape,
    CAB,
    on: ON,
  };
})();
LATE.QUESTS = QUESTS;
window.QUESTS = QUESTS;
