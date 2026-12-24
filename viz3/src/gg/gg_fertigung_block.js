// ===================== V28, V29: from the glued panels to the smoked board – to watch (GGFBLOCK) =====================
// Falko, 23.12.2026, 22:08: „… dann stellen wir ihn hochkant in die Blockbandsäge und lassen sie quasi wie Brotscheiben drüberlaufen …“ – and 24.12., 9:29: the saw „bleibt dort
// stehen, an der Stelle, wo sie in der Werkstatt geplant ist. Und daneben muss dann eben alles aufgebaut werden.“ So everything here is set up round the mill where it
// stands: in line with its rails the gluing table, further out the smoking box (fert/fert_mod_block.js), behind the rails the pile of blanks, for as long as one watches;
// nothing of it goes into the draft. The mill itself is the small one on its stones (werk/mod_saege_klein.js); while one watches, a copy that can move stands in its
// place. Panel lies upon panel, into the press (fert/fert_presse.js: „… gut aneinander gepresst … auf der Fläche gut verteilt … mit möglichst einfachen, aber effizienten
// Mitteln“, 24.12., 11:30), four hours; two people let the block down between the rails, pull it to the strut with two clamps, slice after slice comes off as
// low as the blade goes; then out with it, a board between the rails, the rest back on it, on to the end – then the router (gg/gg_fertigung_fraese.js) –, the sanded
// board turns dark over night in the box, last comes the oil. What happens when and for how long: fert/fert_block.js, where the two are: fert/fert_heben.js.
//   GGFBLOCK.zeig({ B, kap, fraese, steht, stelle })   starts (kap: 'leimen' | 'saegen' | 'rauch' | 'oel'); fraese(o): shows the router at work, steht(): is there one,
//                                                      stelle(o): puts one up      .ort() where the mill stands, null: nowhere
//   .zu()   .springe(t)  .lauf(bool)  .tempo(1 | 2 | 4)  .kapitel(id)     .S (tests)
import * as THREE from 'three';
import { $, cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { CAMSET } from '../game/camera.js';
import { MODFORM } from '../werk/mod_form.js';
import { KSAEGE } from '../werk/mod_saege_klein.js';
import { MODSAEGE } from '../werk/mod_saege.js';
import { MODSTOFF } from '../werk/mod_stoff.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FPRESSE } from '../fert/fert_presse.js';
import { FFORM } from '../fert/fert_form.js';
import { FHEBEN } from '../fert/fert_heben.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FTON } from '../fert/fert_ton.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FBLENDE } from './gg_fertigung_fraese.js';
import { GGFHAND } from './gg_fertigung_haende.js';
import { GGFDRUCK } from './gg_fertigung_druck.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
export const GGFBLOCK = (() => {
  const { min, max, sin, cos, PI, abs, floor, random, exp } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    teil = (t, a, b) => glatt((t - a) / (b - a)),
    mix = (a, b, k) => a + (b - a) * k,
    v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const S = {
    an: false,
    t: 0,
    tempo: 1,
    lauf: false,
    A: null,
    B: null,
    kam: 'auto',
    uhr: 0,
    fertig: false,
    halt: '',
    ms: 0,
    haende: true,
  };
  let R = null, // the rig
    W = {}, // where in the story (FBLOCK.stelle)
    o0 = {};
  // where things stand, metres in the frame of the saw (werk/mod_saege.js: +x towards the parked head, the left of the one who looks; +y his side)
  const MS = KSAEGE.M,
    SAG = KSAEGE.HEUTE,
    AUSSEN = -MS.l / 2 + MS.strebe - 0.0025, // the strut at the free end of the rails: its outer face
    INNEN = AUSSEN + 0.005, // and its inner one: against it stands the block
    Q = FPRESSE.M,
    XT = -2.65,
    YT = 0, // the gluing table in line with the rails: two people carry the block straight on, one at each side
    XA = -3.86,
    YA = -0.98, // where the upper half of the press waits, on two battens
    XP = -0.2,
    YP = -1.15, // the pile of blanks behind the rails
    XK = -4.65,
    YK = 0.1, // the smoking box
    XW = -1.35, // there the rest of the block waits while the board is laid
    XN = -1.42, // there he kneels at the clamps
    BREIT = 0.464, // the board: it lies on the flat legs of both rails, between the rods of their feet
    ZB = KSAEGE.AUF + MS.brett, // on it
    ZH = MS.ok + MS.hoch + 0.001, // the blade as high as it goes
    ZZ = 0.415, // the clamps' bars: over the strut and still under the blade
    PLATZ = [-5.5, 1.05, -1.9, 1.35]; // what all this needs
  const ort = (x, y, z, w = v3()) => w.set(x, z, -y);
  const q4 = (X, Y, Z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const AUFRECHT = new THREE.Quaternion(), // in the saw: the panels' breadth along the rails, from panel to panel across them
    // flat on the table as it was glued: down the grain runs +x, up goes from panel to panel
    LIEGT = q4(v3(0, 0, 1), v3(-1, 0, 0), v3(0, -1, 0)),
    // rolled onto its narrow side
    ROLLT = q4(v3(0, 1, 0), v3(-1, 0, 0), v3(0, 0, 1)),
    // the clamps at the strut, their jaws down and inwards, in front and behind; and lying on the ground
    ZWINGE = [1, -1].map(v => q4(v3(0, v * Math.SQRT1_2, Math.SQRT1_2), v3(-1, 0, 0), v3(0, -Math.SQRT1_2, v * Math.SQRT1_2))), // prettier-ignore
    BODEN = q4(v3(0, -1, 0), v3(0, 0, -1), v3(1, 0, 0)),
    // a board on its long edge in the box: its length runs to the front, its thickness along x
    KANTE = q4(v3(0, 0, -1), v3(1, 0, 0), v3(0, -1, 0));
  // ---------------------------------------------------------------- wood ----------------------------------------------------------------
  // a piece of the block: x along the panels' breadth, y from panel to panel, z down the grain (mm in the block, z from its foot); end grain lies on top and below
  function stueck(P, x0, x1, y0, y1, z0, z1) {
    const g = new THREE.BufferGeometry(),
      pos = [],
      nor = [],
      uv = [],
      idx = [],
      { w, t, quer } = P,
      hirn = (x, y) => (quer ? [y / t + 0.5, x / w + 0.5] : [x / w + 0.5, y / t + 0.5]),
      seite = (x, y, z, enden) => [enden ? (w + y + t / 2) / (w + t) : (x + w / 2) / (w + t), z / FBLOCK.PLATTE.l],
      vier = (E, n, f) => {
        const o = pos.length / 3;
        for (const [x, y, z] of E) {
          pos.push(x / 1000, z / 1000, -y / 1000);
          nor.push(n[0], n[2], -n[1]);
          uv.push(...f(x, y, z));
        }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
    vier([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], hirn); // prettier-ignore
    vier([[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], [0, 0, -1], hirn); // prettier-ignore
    const L = (x, y, z) => seite(x, y, z, false),
      E = (x, y, z) => seite(x, y, z, true);
    vier([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], [0, 1, 0], L); // prettier-ignore
    vier([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], L); // prettier-ignore
    vier([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], E); // prettier-ignore
    vier([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], [-1, 0, 0], E); // prettier-ignore
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
    g.setIndex(idx);
    g.addGroup(0, 12, 0);
    g.addGroup(12, 24, 1);
    return g;
  }
  // the block is as high as it still is: only its upper corners move
  function hoch(m, mm) {
    if (m.userData.mm === mm) return;
    m.userData.mm = mm;
    const p = m.geometry.attributes.position,
      u = m.geometry.attributes.uv;
    for (const i of m.userData.oben) p.setY(i, mm / 1000);
    for (const i of m.userData.oben) if (i > 7) u.setY(i, mm / FBLOCK.PLATTE.l);
    p.needsUpdate = u.needsUpdate = true;
  }
  const netz = (g, M, name) => {
    const m = new THREE.Mesh(g, M);
    m.name = 'fert:' + name;
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    m.frustumCulled = false;
    return m;
  };
  // many of one thing: its meshes instanced, placed one by one
  const _m = new THREE.Matrix4(),
    _s = v3(1, 1, 1);
  function viele(L, n) {
    const G = new THREE.Group(),
      I = L.map(([g, mt]) => {
        const m = new THREE.InstancedMesh(g, mt, n);
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.userData.noMerge = true;
        m.count = 0;
        G.add(m);
        return m;
      });
    G.userData.noMerge = true;
    return {
      G,
      setz(i, p, q = AUFRECHT, s = 1) {
        _m.compose(p, q, typeof s === 'number' ? _s.setScalar(s) : _s.copy(s));
        for (const m of I) {
          m.setMatrixAt(i, _m);
          m.instanceMatrix.needsUpdate = true;
        }
      },
      zahl(k) {
        for (const m of I) m.count = k;
      },
    };
  }
  const ausNetz = (N, t) =>
    Object.entries(N)
      .filter(([k]) => k.startsWith(t + ':'))
      .map(([k, n]) => [FSTOFF.geo(n), FSTOFF.mat(k.split(':')[1])]);
  // the side of the block as a picture, painted in the pauses
  function langholz(B) {
    const Q = FBRETT.faser(B, 1),
      c = document.createElement('canvas');
    c.width = Q.W;
    c.height = Q.H;
    const x = c.getContext('2d'),
      H = FBRETT.HOLZ[B.holz].a;
    x.fillStyle = `rgb(${H.map(v => Math.round(v * 0.94)).join()})`;
    x.fillRect(0, 0, Q.W, Q.H);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 4;
    const band = x.createImageData(Q.W, 8);
    let j = 0;
    return {
      tex,
      tu(ms) {
        if (j >= Q.H) return true;
        const t0 = performance.now();
        while (j < Q.H && performance.now() - t0 < ms) {
          const n = min(8, Q.H - j);
          for (let k = 0; k < n; k++) Q.zeile(j + k, band.data, k * Q.W * 4);
          x.putImageData(band, 0, j, 0, 0, Q.W, n);
          j += n;
        }
        if (j >= Q.H) tex.needsUpdate = true;
        return j >= Q.H;
      },
    };
  }
  // the finished board's face: light, dark, or between the two, and wet where the cloth has been
  function gesicht(hell, dunkel) {
    const c = document.createElement('canvas');
    c.width = hell.canvas.width;
    c.height = hell.canvas.height;
    const x = c.getContext('2d'),
      tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 8;
    let alt = '';
    return {
      tex,
      male(p, oel, reif) {
        const k = [floor(p * 24), floor(oel * 30), reif].join();
        if (k === alt) return;
        alt = k;
        x.globalAlpha = 1;
        x.globalCompositeOperation = 'source-over';
        x.drawImage(hell.canvas, 0, 0);
        if (dunkel && p > 0) {
          x.globalAlpha = min(1, p);
          x.drawImage(dunkel.canvas, 0, 0);
          x.globalAlpha = 1;
        }
        if (oel > 0) {
          x.globalCompositeOperation = 'multiply';
          x.fillStyle = dunkel ? 'rgb(198,180,164)' : 'rgb(226,184,128)'; // (smoked oak goes chocolate, not red)
          // (the way the cloth goes: eight lanes)
          const n = oel * 8,
            b = c.height / 8;
          for (let i = 0; i < 8; i++) {
            const u = clamp(n - i, 0, 1);
            if (u) x.fillRect(i % 2 ? c.width * (1 - u) : 0, i * b, c.width * u, b + 1);
          }
          x.globalCompositeOperation = 'source-over';
        }
        tex.needsUpdate = true;
      },
    };
  }
  // ---------------------------------------------------------------- the yard ----------------------------------------------------------------
  const holzstoff = tex => {
    const m = FSTOFF.holz(tex);
    m.userData.eigen = true;
    return m;
  };
  let SAEGE = null; // its three bodies, made once
  function saege() {
    if (SAEGE) return SAEGE;
    const bau = fn => {
      const s = MODFORM.sammler();
      fn(s, SAG);
      const g = MODSTOFF.gruppe(s);
      g.traverse(m => {
        m.userData.noMerge = true;
      });
      return g;
    };
    return (SAEGE = { bett: bau(MODSAEGE.bett), kopf: bau(MODSAEGE.kopf), einheit: bau(MODSAEGE.einheit) });
  }
  function bau(B) {
    const t0 = performance.now(),
      G = new THREE.Group(),
      P = S.A.P,
      { w, t } = P,
      von = id => S.A.von.get(id).t0,
      r = {
        G,
        P,
        xb: INNEN + w / 2000, // the middle of the block in the saw
        tHeben: von('heben'),
        tHeraus: von('ausheben'),
        tEins: von('gerade'), // the first cut of both goes
        tZwei: von('scheibe-' + (P.n1 + 1)),
      };
    G.name = 'fert-block';
    G.userData.noMerge = true;
    // ---- wood ----
    const hell = Object.assign({}, B, { holz: B.holz === 'raeucher' ? 'eiche' : B.holz });
    r.hirn = FSTOFF.maserung(hell);
    r.dunkel = S.A.rauch ? FSTOFF.maserung(B) : null;
    r.lang = langholz(hell);
    r.gesicht = gesicht(r.hirn, r.dunkel);
    r.mHirn = holzstoff(r.hirn.tex);
    r.mHirn.color.setRGB(0.86, 0.82, 0.77); // (as the band leaves it: dull)
    r.mLang = holzstoff(r.lang.tex);
    r.mBrett = holzstoff(r.gesicht.tex);
    const M2 = [r.mHirn, r.mLang];
    // ---- the gluing table with the lower half of the press, and its upper half ----
    G.add(setz(FSTOFF.gruppe(FMBLOCK.unten(w / 1000), 'unten'), XT, YT, 0));
    r.auflage = FMBLOCK.TISCH.h + FMBLOCK.AUFBAU;
    r.oben = r.auflage + t / 1000; // the stack's upper face: there the upper plate comes to lie
    {
      const O = FMBLOCK.oben(),
        ST = FMBLOCK.stange(2 * FMBLOCK.AUFBAU + t / 1000),
        KL = FMBLOCK.klemme();
      r.platteO = FSTOFF.gruppe(O, 'platte');
      r.laengsO = viele(ausNetz(O, 'laengs'), 2);
      r.balkenO = viele(ausNetz(O, 'balken'), 5);
      r.stangen = viele(ausNetz(ST, 'stange'), 10);
      r.scheiben = viele(ausNetz(ST, 'scheibe'), 10);
      r.muttern = viele(ausNetz(ST, 'mutter'), 10);
      r.klotz = viele(ausNetz(KL, 'klotz'), 2);
      r.keil = viele(ausNetz(KL, 'keil'), 2);
      r.key = FSTOFF.gruppe(FMBLOCK.schluessel(), 'key');
      for (const v of [r.laengsO, r.balkenO, r.stangen, r.scheiben, r.muttern, r.klotz, r.keil]) G.add(v.G);
      const ab = setz(FSTOFF.gruppe(FMBLOCK.bock(Q.lang, Q.breit), 'bock'), XA, YA, 0);
      ab.rotation.y = PI / 2;
      G.add(r.platteO, r.key, ab);
    }
    // the fixed corner and two battens in front, wedged against the rods: so nothing swims away on the wet glue
    r.halt = t / 1000 - 0.02; // so high (the press is to press the panels, not the corner)
    r.anschlag = FSTOFF.gruppe(FMBLOCK.anschlag(w / 1000, r.halt), 'anschlag');
    r.leisten = viele(ausNetz(FMBLOCK.leiste(r.halt), 'leiste'), 2);
    G.add(r.anschlag, r.leisten.G);
    r.vorrat = FSTOFF.gruppe(FMBLOCK.bock(0.8, w / 1000), 'bock');
    G.add(setz(r.vorrat, XT, YT - 0.98, 0));
    r.vorrat.rotation.y = PI / 2;
    r.block = new THREE.Group(); // the frame of the block: foot in the middle, z up the grain
    r.block.userData.noMerge = true;
    G.add(r.block);
    r.platten = Array.from({ length: P.platten }, (_, i) => {
      const m = netz(stueck(P, -w / 2, w / 2, i * 18 - t / 2, i * 18 + 18 - t / 2, 0, 800), M2, 'platte');
      const h = new THREE.Group();
      h.userData.noMerge = true;
      h.add(m);
      G.add(h);
      return h;
    });
    r.heb = {
      tisch: [XT, YT, r.auflage + w / 2000],
      saege: [r.xb, 0],
      brett: ZB,
      ab: [XW, 0],
      knie: [XN, 0],
      w: t / 1000,
      t: w / 1000,
      l: 0.8,
      rest: P.halb / 1000,
      griffe: [0, t / 2000 - 0.0189, ZZ - 0.0389], // the clamps' handles: x (it moves with them), so far beside the middle, z
    };
    GGFZWEI.kanten(r.block, r.heb);
    r.ganz = netz(stueck(P, -w / 2, w / 2, -t / 2, t / 2, 0, 800), M2, 'block');
    r.ganz.userData.oben = [];
    {
      const p = r.ganz.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) r.ganz.userData.oben.push(i);
      p.setUsage(THREE.DynamicDrawUsage);
    }
    r.block.add(r.ganz);
    // glue on the uppermost panel, and what is pressed out of the joints
    r.leim = netz(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), FSTOFF.mat('matt').clone(), 'leim');
    r.leim.material.vertexColors = false;
    r.leim.material.color.setHex(0xf6f1e0);
    r.leim.material.roughness = 0.35;
    r.leim.castShadow = false;
    G.add(r.leim);
    const perle = new THREE.SphereGeometry(0.0032, 6, 5);
    perle.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(perle.attributes.position.count * 3).fill(1), 3)
    );
    r.mPerle = r.leim.material.clone();
    r.perlen = viele([[perle, r.mPerle]], 420);
    r.block.add(r.perlen.G);
    // what is pressed out: a thin bead along the joint, here and there a drop that runs down (the block lies: down is +z in its own frame)
    r.perlOrt = Array.from({ length: 420 }, (_, i) => {
      const f = 1 + (i % P.fugen),
        s = i % 5 < 4 ? (i % 2 ? 1 : -1) : 0,
        zf = -(f * 18 - t / 2) / 1000,
        tropft = random() < 0.3,
        lang = 1 + 5 * random() ** 3,
        p = s ? v3((s * w) / 2000, random() * 0.8, zf) : v3((random() - 0.5) * (w / 1000), i % 10 < 5 ? 0 : 0.8, zf);
      if (tropft) {
        p.z += 0.0026 * lang;
        return { p, g: v3(0.7, 0.7, lang) };
      }
      return { p, g: s ? v3(0.45, 4 + 9 * random(), 0.4) : v3(4 + 7 * random(), 0.45, 0.4) };
    });
    r.rolle = FSTOFF.gruppe(FMBLOCK.rolle(), 'rolle');
    r.eimer = setz(FSTOFF.gruppe(FMBLOCK.eimer(), 'eimer'), XT - 0.8, YT + 0.22, 0);
    G.add(r.rolle, r.eimer);
    // ---- the saw ----
    const SG = saege();
    r.bett = SG.bett;
    r.kopf = SG.kopf;
    r.einheit = SG.einheit;
    for (const g of [r.bett, r.kopf, r.einheit]) G.add(g);
    setz(r.bett, 0, 0, 0);
    // two long clamps from the far side of the block over the strut, and the board for the second half
    {
      const Z = FMBLOCK.zwinge(w / 1000 + 0.005);
      r.spUnten = viele(ausNetz(Z, 'zwinge'), 2);
      r.spOben = viele(ausNetz(Z, 'zwoben'), 2);
      G.add(r.spUnten.G, r.spOben.G);
      r.unterlage = FSTOFF.gruppe(FMBLOCK.unterlage(0.62, BREIT, MS.brett), 'unterlage');
      G.add(r.unterlage);
    }
    r.scheibe = netz(stueck(P, -w / 2, w / 2, -t / 2, t / 2, 400, 400 + P.dicke), M2, 'scheibe');
    r.duenn = netz(stueck(P, -w / 2, w / 2, -t / 2, t / 2, 792, 800), M2, 'schwarte');
    for (const m of [r.scheibe, r.duenn]) {
      const h = new THREE.Group();
      h.userData.noMerge = true;
      m.position.y = m === r.duenn ? -0.796 : -(400 + P.dicke / 2) / 1000;
      h.add(m);
      m.userData.h = h;
      G.add(h);
    }
    // the kerf: dark behind the band, wood before it
    const dunkel = FSTOFF.mat('matt').clone();
    dunkel.vertexColors = false;
    dunkel.color.setHex(0x2b1c0f);
    r.fuge = netz(new THREE.BoxGeometry(1, 0.0022, (t + 0.6) / 1000), dunkel, 'fuge');
    const voll = dunkel.clone();
    voll.color.setRGB(...FBRETT.HOLZ[hell.holz].a.map(v => (v / 255) ** 2.2 * 0.8));
    r.voll = netz(new THREE.BoxGeometry(1, 0.0022, t / 1000), voll, 'voll');
    G.add(r.fuge, r.voll);
    r.eigen = [r.leim.material, r.mPerle, dunkel, voll];
    G.add(setz(FSTOFF.gruppe(FMBLOCK.bock(w / 1000, t / 1000), 'bock'), XP, YP, 0));
    r.stapel = viele([[r.scheibe.geometry, M2]], P.n);
    G.add(r.stapel.G);
    // sawdust
    const kr = new THREE.BoxGeometry(0.0035, 0.0018, 0.0026);
    kr.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
    const spanM = FSTOFF.mat('matt').clone();
    spanM.color.setRGB(0.72, 0.52, 0.32);
    r.eigen.push(spanM);
    r.staub = {
      v: viele([[kr, spanM]], 500),
      L: Array.from({ length: 500 }, () => ({ p: v3(0, -9, 0), v: v3(), z: 0 })),
      nr: 0,
    };
    r.staub.v.zahl(500);
    G.add(r.staub.v.G);
    // ---- the box ----
    r.nk = min(12, P.n);
    const K = (r.K = FMBLOCK.KISTE(r.nk)),
      NK = FMBLOCK.kiste({ n: r.nk }),
      kt = p => FSTOFF.gruppe(NK, p);
    r.kiste = setz(new THREE.Group(), XK, YK, 0);
    r.kiste.userData.noMerge = true;
    r.kiste.add(kt('fest'));
    r.front = kt('front');
    r.frontM = [];
    r.front.traverse(m => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      r.eigen.push(m.material);
      r.frontM.push(m);
    });
    r.klappe = setz(kt('klappe'), 0, K.d / 2, K.z0 + K.wand + 0.12);
    r.deckel = setz(kt('deckel'), 0, -K.d / 2 - 0.008, K.z0 + K.h);
    r.kiste.add(r.front, r.klappe, r.deckel);
    const F = FFORM.netz(B);
    r.brettG = FSTOFF.geo(F);
    r.bretter = viele([[r.brettG, r.mBrett]], r.nk);
    r.kiste.add(r.bretter.G);
    const SC = FMBLOCK.schale();
    r.schale = new THREE.Group();
    r.schale.userData.noMerge = true;
    r.schale.add(FSTOFF.gruppe(SC, 'schale'), (r.wasser = FSTOFF.gruppe(SC, 'wasser')));
    r.kanister = FSTOFF.gruppe(FMBLOCK.kanister(), 'kanister');
    G.add(r.kiste, r.schale, r.kanister);
    // the one board one looks at
    r.brett = new THREE.Group();
    r.brett.userData.noMerge = true;
    {
      const m = netz(r.brettG, r.mBrett, 'brett');
      m.position.y = -B.h / 2000;
      r.brett.add(m);
    }
    G.add(r.brett);
    r.lappen = FSTOFF.gruppe(FMBLOCK.lappen(), 'lappen');
    r.dose = setz(FSTOFF.gruppe(FMBLOCK.dose(), 'dose'), XT - 0.335, YT + 0.16, r.auflage);
    G.add(r.lappen, r.dose);
    // haze when the box is opened
    r.dunst = Array.from({ length: 12 }, (_, i) => {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: wolke(), transparent: true, opacity: 0, depthWrite: false })
      );
      m.userData.noMerge = true;
      m.userData.a = i * 2.4;
      r.eigen.push(m.material);
      G.add(m);
      return m;
    });
    r.griff = new THREE.Object3D();
    G.add(r.griff);
    S.msBau = Math.round(performance.now() - t0);
    return r;
  }
  let WOLKE = null;
  function wolke() {
    if (WOLKE) return WOLKE;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(245,247,248,.55)');
    g.addColorStop(1, 'rgba(245,247,248,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (WOLKE = new THREE.CanvasTexture(c));
  }
  function setz(o, x, y, z) {
    ort(x, y, z, o.position);
    return o;
  }
  // ---------------------------------------------------------------- how far a step is through ----------------------------------------------------------------
  // 0 before it, 1 after it
  const nach = id => {
    const s = S.A.von.get(id);
    return s ? clamp((S.t - s.t0) / s.d, 0, 1) : 0;
  };
  const p1 = v3(),
    p2 = v3(),
    p3 = v3(),
    _q = new THREE.Quaternion(),
    _qm = new THREE.Quaternion();
  // which way the two are on, and for how many seconds: with the whole block, or with its rest
  const gangJetzt = () => (S.t < R.tHeraus ? ['block', S.t - R.tHeben] : ['rest', S.t - R.tHeraus]);
  // from a to b over a hump
  const bogen = (a, b, u, h, w) => {
    w.lerpVectors(a, b, glatt(u));
    w.y += h * sin(PI * clamp(u, 0, 1));
    return w;
  };
  function stelle() {
    const r = R,
      P = r.P,
      { w, t } = P,
      s = W.s,
      u = W.u;
    S.traegt = null;
    // ---- the stack on the table ----
    const zwo = nach('pressen'),
      los = nach('loesen'),
      halb = t / 2000,
      liegtZ = r.auflage + halb, // the middle of the lying block over the ground
      fest = zwo > 0.999;
    for (const [i, h] of r.platten.entries()) {
      const id = i ? 'leim-' + i : 'platten',
        k = i ? teil(nach(id), 0.5, 1) : teil(nach(id), 0.45, 0.95);
      h.visible = !fest;
      if (fest) continue;
      // (its own frame is that of the block: shifted so that it lies where it is) Up over the corner, across, down, and pushed into it
      const im = i * 0.018 - halb,
        rein = 0.022 * (1 - teil(k, 0.88, 1)) * (k > 0.02 ? 1 : 0),
        auf = teil(k, 0, 0.44),
        ab = teil(k, 0.58, 0.88);
      ort(
        XT + 0.4 + rein,
        YT - 0.98 * (1 - teil(k, 0.16, 0.7)) + rein,
        mix(mix(0.09 + (P.platten - 1 - i) * 0.018 - im, r.auflage + r.halt + 0.05 - im, auf), liegtZ, ab),
        h.position
      );
      h.quaternion.copy(LIEGT);
      if (k > 0.01 && k < 0.99 && i < 4) {
        S.traegt = r.griff;
        r.griff.position.set(XT, h.position.y + (i * 18 + 9) / 1000 - halb, h.position.z);
        r.griff.quaternion.copy(AUFRECHT);
        S.mass = { l: 0.4, b: w / 2000, m: 0.009, u: k };
      }
    }
    // glue: the roller goes over the panel, white behind it
    const li = s.id.startsWith('leim-') ? s.i : 0,
      ro = li ? clamp(u / 0.46, 0, 1) : 0;
    r.leim.visible = li > 0 && u < 0.98;
    r.rolle.visible = li > 0 && u < 0.5;
    if (li) {
      const z = r.auflage + li * 0.018 + 0.0006,
        l = 0.8 * glatt(ro * 1.02);
      r.leim.scale.set(max(0.001, l), 1, (w / 1000) * 0.985);
      ort(XT + 0.4 - l / 2, YT, z, r.leim.position);
      const quer = (w / 2000 - 0.07) * sin(ro * PI * 5);
      ort(XT + 0.4 - l, YT + quer, z, r.rolle.position);
      r.rolle.rotation.y = PI / 2 + 0.25 * cos(ro * PI * 5);
    } else if (s.id === 'platten') setz(r.rolle, XT - 0.8, YT + 0.22, 0.2);
    presse(los);
    // glue comes out of the joints while they are drawn tight, and is scraped off before the saw
    const aus = teil(zwo, 0.12, 0.95) * (1 - teil(los, 0.6, 1));
    r.perlen.G.visible = aus > 0.01;
    if (r.perlen.G.visible) {
      for (const [i, e] of r.perlOrt.entries())
        r.perlen.setz(i, e.p, AUFRECHT, p2.copy(e.g).multiplyScalar(max(0.001, aus)));
      r.perlen.zahl(420);
    }
    // ---- the block: from the table between the rails, later its rest out of them and onto the board ----
    const [weg2, hs] = gangJetzt(),
      L = FHEBEN.block(weg2, max(0, hs), r.heb);
    r.ganz.visible = fest;
    if (fest || aus > 0.01) {
      ort(...L.p, p1);
      _q.copy(LIEGT).slerp(ROLLT, L.roll).slerp(AUFRECHT, L.kipp);
      r.block.quaternion.copy(_q);
      r.block.position.copy(p1).add(p2.set(0, -L.h / 2, 0).applyQuaternion(_q));
    }
    // ---- the board between the rails ----
    const bu = nach('brett'),
      bk = teil(bu, 0.06, 0.7);
    r.unterlage.visible = bu > 0.03;
    if (r.unterlage.visible) {
      bogen(ort(-0.36, 0.62, 0.42, p1), ort(INNEN + 0.365, 0, KSAEGE.AUF, p2), bk, 0.2, r.unterlage.position);
      r.unterlage.rotation.set(0.5 * (1 - bk), 0, 0);
      if (bk > 0.01 && bk < 0.99) {
        S.traegt = r.unterlage;
        S.mass = { l: 0.31, b: BREIT / 2, m: MS.brett / 2, u: bk };
      }
    }
    // ---- the two clamps: on the ground before the table, over the strut, drawn tight ----
    {
      const an = FHEBEN.zwingen(weg2, hs),
        zu = FHEBEN.fest(weg2, hs),
        lang = w / 1000 + 0.005;
      r.heb.griffe[0] = AUSSEN - 0.1825 - 0.05 * (1 - zu);
      for (const [i, v] of [
        [0, 1],
        [1, -1],
      ]) {
        ort(-1.98 + 0.1 * i, -(lang + 0.18) / 2, 0.018, p1);
        ort(-1.15, v * 0.62, 0.7, p3);
        ort(INNEN + w / 1000, v * (t / 2000 + 0.02), ZZ, p2);
        p1.multiplyScalar((1 - an) * (1 - an))
          .addScaledVector(p3, 2 * an * (1 - an))
          .addScaledVector(p2, an * an);
        _q.copy(BODEN).slerp(ZWINGE[i], an);
        r.spUnten.setz(i, p1, _q);
        r.spOben.setz(i, p1.add(p3.set(0, 0.05 * (1 - zu), 0).applyQuaternion(_q)), _q);
      }
      r.spUnten.zahl(2);
      r.spOben.zahl(2);
    }
    // ---- the saw ----
    const k = s.schnitt,
      hb = w / 2000,
      vorher = S.t < r.tEins,
      // so many are off already
      ab = vorher ? -1 : k !== undefined ? k - 1 : S.t < r.tZwei ? P.n1 : P.n,
      Hoehe = i => 800 - P.oben - i * P.hub, // what is left of the block under cut i
      fuss = i => (i > P.n1 ? ZB : 0),
      zBand = i => fuss(i) + (Hoehe(i) + 1) / 1000,
      PARK = MODSAEGE.masse(SAG).ruhe,
      ENDE = AUSSEN - 0.025,
      vH = (PARK - r.xb - hb - 0.03) / (PARK - ENDE), // where the band is just before the wood, and just behind it
      vB = (PARK - INNEN + 0.008) / (PARK - ENDE);
    let xK = PARK,
      zK = ZH,
      vor = 0;
    if (k !== undefined) {
      // down to the next cut, quickly up to the wood, slowly through it, back
      const u0 = clamp((u - 0.13) / 0.45, 0, 1);
      vor = u0 < 0.24 ? (u0 / 0.24) * vH : u0 < 0.92 ? mix(vH, vB, (u0 - 0.24) / 0.68) : mix(vB, 1, (u0 - 0.92) / 0.08); // prettier-ignore
      zK = mix(k && k !== P.n1 + 1 ? zBand(k - 1) : ZH, zBand(k), teil(u, 0, 0.13));
      xK = mix(mix(PARK, ENDE, vor), PARK, teil(u, 0.6, 0.8));
    } else if (s.id === 'tief') {
      // the last centimetre down to its lowest place, then up again as far as it goes
      zK = mix(mix(zBand(P.n1), MS.ok + MS.tief, teil(u, 0.04, 0.24)), ZH, teil(u, 0.36, 0.94));
    } else if (ab === P.n) zK = mix(zBand(P.n), ZH, nach('stapel') ? teil(nach('stapel'), 0.05, 0.5) : 0);
    setz(r.kopf, xK, 0, 0);
    setz(r.einheit, xK, 0, zK);
    S.saegt = k !== undefined && u < 0.58 && xK < r.xb + hb && xK > r.xb - hb - 0.01;
    hoch(r.ganz, vorher ? 800 : Hoehe(k ?? ab));
    // the slice over the kerf, then off to the pile
    const weg = k !== undefined ? teil(u, 0.79, 0.985) : 0,
      SL = r.scheibe.userData.h,
      DU = r.duenn.userData.h;
    SL.visible = k > 0;
    DU.visible = !vorher;
    if (!vorher) {
      const du = k === 0 ? weg : 1;
      bogen(ort(r.xb, 0, 0.796, p1), ort(-0.62, -1.68, 0.012, p2), du, 0.14, DU.position);
      DU.rotation.set(0.5 * sin(PI * du), 0.4 * du, 0);
    }
    if (SL.visible) {
      ort(r.xb, 0, fuss(k) + (Hoehe(k) + 2 + P.dicke / 2) / 1000, p1);
      SL.quaternion.copy(AUFRECHT).slerp(aufStapel(k - 1, p2), weg);
      p2.y = 0.09 + (k - 0.5) * (P.dicke / 1000);
      bogen(p1, p2, weg, 0.14 + 0.1 * (k / P.n), SL.position);
      if (weg > 0.01 && weg < 0.99 && k < 3) {
        S.traegt = SL;
        S.mass = { l: hb, b: halb, m: P.dicke / 2000, u: weg };
      }
    }
    // (laid down by hand: none exactly over the other)
    for (let i = 0; i < P.n; i++) {
      const q = aufStapel(i, p1);
      p1.y = (90 + i * P.dicke - 400) / 1000;
      r.stapel.setz(i, p1, q);
    }
    r.stapel.zahl(max(0, ab));
    r.fuge.visible = r.voll.visible = k !== undefined && weg < 0.02;
    if (r.fuge.visible) {
      const x0 = r.xb - hb,
        x1 = r.xb + hb,
        x = clamp(mix(PARK, ENDE, vor), x0, x1);
      r.fuge.scale.x = max(0.0001, x1 - x);
      ort((x + x1) / 2, 0, zBand(k), r.fuge.position);
      r.voll.scale.x = max(0.0001, x - x0);
      ort((x0 + x) / 2, 0, zBand(k), r.voll.position);
    }
    // ---- the box ----
    if (S.A.rauch) kisteStelle();
    r.brett.visible = brettStelle();
    r.dose.visible = r.lappen.visible = s.kap === 'oel' && s.id !== 'fertig';
    r.schale.visible = r.kanister.visible = S.A.rauch;
    r.kiste.visible = S.A.rauch;
  }
  // ---- the press: plate, timbers, beams from the middle outwards, the rods pushed into their slots from front and back; battens and wedges; then nut after nut ----
  // in the order in which one tightens them: beam 0 (the middle) in front and behind, then its neighbours, last the outermost
  const MUTTER = Array.from({ length: 10 }, (_, j) => [j >> 1, j % 2 ? -1 : 1]),
    zugVon = j => (j ? 0.2 + (j - 1) * 0.086 : 0.02),
    zugBis = j => (j ? 0.276 + (j - 1) * 0.086 : 0.19);
  // how tight nut j is: 0 … 1
  const zug = j => teil(nach('pressen'), zugVon(j) + 0.02, zugBis(j) - 0.01) * (1 - teil(nach('loesen'), 0.004 * j, 0.06 + 0.004 * j)); // prettier-ignore
  const _sk = v3(1, 1, 1);
  function presse(los) {
    const r = R,
      w = r.P.w / 1000,
      H = FMBLOCK.HALT,
      um = nach('auflegen'),
      rt = nach('ausrichten'),
      zu = nach('pressen'),
      fort = teil(los, 0.7, 1),
      // piece by piece from the pile beside the table onto the stack, and the other way round back there: the plate lies on top of the pile, the beams lowest.
      // u: how high in the pile, h: how high above the upper face of the panels
      lage = (x, y, u, h, k, hub) =>
        bogen(ort(XA + x, YA + y, 0.09 + u, p1), ort(XT + x, YT + y, r.oben + h + 0.0002, p2), k, hub, p1);
    lage(0, 0, Q.balken + Q.laengs[1], 0, teil(um, 0.02, 0.26) - teil(los, 0.66, 0.84), 0.3);
    r.platteO.position.copy(p1);
    for (const [i, v] of [
      [0, 1],
      [1, -1],
    ]) {
      const k = teil(um, 0.2 + i * 0.05, 0.38 + i * 0.05) - teil(los, 0.54 + i * 0.04, 0.7 + i * 0.04);
      r.laengsO.setz(i, lage(0, v * w * Q.q, Q.balken, Q.platte, k, 0.26));
    }
    r.laengsO.zahl(2);
    const bz = Q.platte + Q.laengs[1],
      unten = FMBLOCK.TISCH.h,
      oben = r.oben + bz + Q.balken;
    for (let i = 0; i < 5; i++) {
      const k = teil(um, 0.36 + i * 0.055, 0.54 + i * 0.055) - teil(los, 0.34 + i * 0.05, 0.5 + i * 0.05);
      r.balkenO.setz(i, lage(Q.x[i], 0, 0, bz, k, 0.24));
    }
    r.balkenO.zahl(5);
    for (const [j, [b, v]] of MUTTER.entries()) {
      const k = teil(um, 0.74 + j * 0.014, 0.87 + j * 0.014) - teil(los, 0.12 + j * 0.012, 0.28 + j * 0.012),
        da = k > 0.02 ? 1 : 0.0001,
        y = YT + v * (Q.y + 0.5 * (1 - k)),
        q = v > 0 ? AUFRECHT : _q.set(0, 1, 0, 0),
        // the nut: by hand down onto its steel while the rod is there, and a last bit with the key
        auf = 0.012 * (1 - teil(um, 0.86 + j * 0.01, 0.94 + j * 0.006)) + 0.012 * teil(los, 0.04, 0.12);
      r.stangen.setz(j, ort(XT + Q.x[b], y, unten, p1), q, da);
      r.scheiben.setz(j, ort(XT + Q.x[b], y, oben, p1), q, da);
      ort(XT + Q.x[b], y, oben + auf, p1);
      r.muttern.setz(j, p1, _qm.setFromAxisAngle(HOCH, -(zug(j) * 5 + auf * 400)), da);
    }
    for (const v of [r.stangen, r.scheiben, r.muttern]) v.zahl(10);
    // ---- so that nothing swims away: the corner from the beginning, now two battens in front, each with a wedge against its rod ----
    bogen(ort(XT, YT, r.auflage, p1), ort(XT, YT - 0.98, 0.09, p2), fort, 0.3, r.anschlag.position);
    const y0 = YT + w / 2 + 0.0006 + H.leiste,
      luecke = YT + Q.y - Q.stange / 2 - y0, // between batten and rod
      block = max(0, luecke - FMBLOCK.KEIL),
      mitte = r.auflage + r.halt * 0.5;
    for (const [i, v] of [
      [0, 1],
      [1, -1],
    ]) {
      const da = teil(rt, i * 0.1, 0.32 + i * 0.1),
        kl = teil(rt, 0.42 + i * 0.1, 0.62 + i * 0.1) - teil(los, 0.16 + i * 0.03, 0.3 + i * 0.03),
        ke = teil(rt, 0.6 + i * 0.12, 0.8 + i * 0.12) - teil(los, 0.1 + i * 0.03, 0.18 + i * 0.03),
        x = XT + v * H.x;
      // (between the rods it goes in from the end of the stack, there is room)
      ort(x + v * 0.3 * (1 - da), y0 - H.leiste + 0.12 * (1 - da), r.auflage - 0.12 * (1 - da), p1);
      bogen(p1, ort(x, YT - 0.7 + 0.06 * i, 0.1, p2), fort, 0.34, p1);
      r.leisten.setz(i, p1, AUFRECHT, da > 0.01 ? 1 : 0.0001);
      ort(x + v * 0.26 * (1 - kl), y0, mitte + 0.04 * (1 - kl), p1);
      _sk.set(1, 1, block * 10);
      r.klotz.setz(i, p1, AUFRECHT, kl > 0.01 && block > 0.002 ? _sk : 0.0001);
      ort(x, y0 + block, mitte + 0.16 * (1 - ke), p1);
      _sk.set(1, 1, min(1, luecke / FMBLOCK.KEIL));
      r.keil.setz(i, p1, AUFRECHT, ke > 0.01 ? _sk : 0.0001);
      if (da > 0.02 && da < 0.98 && fort === 0) {
        S.traegt = r.griff;
        ort(x + v * 0.3 * (1 - da), y0 + 0.12 * (1 - da), r.auflage + r.halt * 0.5 - 0.12 * (1 - da), r.griff.position);
        r.griff.quaternion.copy(AUFRECHT);
        S.mass = { l: 0.026, b: 0.015, m: r.halt / 2, u: da };
      }
    }
    for (const v of [r.leisten, r.klotz, r.keil]) v.zahl(2);
    // ---- the key goes from nut to nut, two pulls at each ----
    S.key = null;
    r.key.visible = zu > 0.001 && zu < 0.985 && los === 0;
    if (r.key.visible) {
      let j = 0;
      while (j < 9 && zu >= zugVon(j + 1)) j++;
      const [b, v] = MUTTER[j],
        a = zugVon(j),
        k = clamp((zu - a) / (zugBis(j) - a), 0, 1),
        an = teil(k, 0, 0.16) * (1 - teil(k, 0.9, 1)),
        // back and forth: it ratchets on the way back
        hub = j ? k * 2 : k * 3,
        zieht = hub % 1 < 0.62 ? glatt((hub % 1) / 0.62) : 1 - glatt(((hub % 1) - 0.62) / 0.38);
      ort(XT + Q.x[b], YT + v * Q.y, oben + 0.16 * (1 - an), r.key.position);
      const w0 = -0.42 + 0.78 * zieht;
      r.key.rotation.y = (v > 0 ? 0 : PI) + w0;
      S.key = v > 0 && j === 0 ? r.key : null;
    }
    S.kraft = Q.x.map((_, i) => (zug(2 * i) + zug(2 * i + 1)) / 2);
  }
  // where slice i comes to lie on the pile: put down by hand, none exactly over the other, so that one can count them
  const QST = new THREE.Quaternion(),
    HOCH = v3(0, 1, 0);
  function aufStapel(i, p) {
    const z = k => {
      const q = sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
      return q - floor(q) - 0.5;
    };
    ort(XP + 0.014 * z(1), YP + 0.012 * z(2), 0, p);
    return QST.setFromAxisAngle(HOCH, 0.05 * z(3));
  }
  const DREH = new THREE.Quaternion();
  function kisteStelle() {
    const r = R,
      K = r.K,
      B = S.B,
      ein = nach('kiste'),
      sch = nach('schale'),
      zu = nach('zu'),
      nacht = nach('nacht'),
      auf = nach('auf'),
      raus = nach('heraus');
    // open until the boards stand in it; the dish goes in through the hatch below when the lid is shut
    r.deckel.rotation.x = -1.9 * (1 - teil(sch, 0, 0.18) + teil(auf, 0.12, 0.6));
    r.klappe.rotation.x = 1.5 * (teil(sch, 0.55, 0.68) - teil(zu, 0.2, 0.8));
    const z = K.z0 + K.boden + B.b / 2000,
      n = r.nk;
    let da = 0;
    for (let i = 0; i < n; i++) {
      const a = i < 2 ? i * 0.24 : 0.48 + ((i - 2) / (n - 2)) * 0.44,
        k = clamp((ein - a) / (i < 2 ? 0.24 : 0.09), 0, 1),
        x = ((n - 1) / 2 - i) * K.abstand;
      ort(x, 0, z, p2);
      ort(x * 0.4 + 0.9, 0.62, 1.05, p1);
      bogen(p1, p2, k, 0.05, p1);
      const mitte = i === floor(n / 2);
      r.bretter.setz(i, p1, KANTE, k > 0.001 && !(mitte && raus > 0) ? 1 : 0.0001);
      if (i < 2 && k > 0.01 && k < 0.99) {
        S.traegt = r.griff;
        r.griff.position.copy(p1).add(r.kiste.position);
        r.griff.quaternion.copy(KANTE);
        S.mass = { l: B.l / 2000, b: B.b / 2000, m: B.h / 2000, u: k };
      }
      da++;
    }
    r.bretter.zahl(da);
    // the dish before the box, filled from the canister, pushed in
    const voll = teil(sch, 0.24, 0.5),
      hin = teil(sch, 0.66, 0.96);
    ort(
      XK,
      YK + K.d / 2 + mix(0.3, -0.24, hin),
      mix(0.004, K.z0 + K.wand + 0.002, teil(hin, 0, 0.35)),
      r.schale.position
    );
    r.wasser.scale.y = max(0.001, voll);
    const kipp = teil(sch, 0.18, 0.28) - teil(sch, 0.5, 0.6);
    ort(XK + 0.42 - 0.2 * kipp, YK + K.d / 2 + 0.3, 0.26 * kipp, r.kanister.position);
    r.kanister.rotation.set(0, PI / 2, 0);
    r.kanister.rotation.z = 0;
    DREH.setFromAxisAngle(p2.set(0, 0, 1), 1.75 * kipp);
    r.kanister.quaternion.premultiply(DREH);
    // through the front one sees what the night does
    const klar = teil(nacht, 0.02, 0.12) - teil(nacht, 0.93, 1);
    for (const m of r.frontM) {
      m.material.transparent = klar > 0.01;
      m.material.opacity = 1 - 0.86 * klar;
      m.material.depthWrite = klar < 0.5;
      m.castShadow = klar < 0.5;
    }
    S.dunkel = nacht > 0 ? FBLOCK.dunkel(nacht * S.A.stunden) / FBLOCK.dunkel(S.A.stunden) : 0;
    for (const m of r.dunst) {
      const t = (auf * 1.5 - (m.userData.a % 1) * 0.5) * (auf > 0 && auf < 1 ? 1 : 0),
        a = m.userData.a;
      m.material.opacity = t > 0 ? 0.17 * sin(PI * clamp(t, 0, 1)) : 0;
      m.visible = m.material.opacity > 0.01;
      const g = 0.35 + 0.7 * max(0, t);
      m.scale.set(g, g, 1);
      ort(
        XK + sin(a) * 0.4 + 0.3 * t,
        YK - 0.1 + cos(a * 1.7) * 0.16,
        K.z0 + K.h + 0.02 + 0.75 * max(0, t),
        m.position
      );
    }
  }
  // the one board: out of the box into the light, on the table under the cloth, at last held up again
  const TISCHZ = () => R.auflage; // (on the lower plate of the press)
  function brettStelle() {
    const r = R,
      s = W.s,
      u = W.u,
      B = S.B,
      b = r.brett;
    S.oel = nach('oelen') > 0 ? clamp((nach('oelen') - 0.08) / 0.8, 0, 1) : 0;
    if (s.id === 'heraus') {
      const K = r.K,
        k = teil(u, 0.02, 0.42);
      ort(XK - K.abstand / 2, YK, K.z0 + K.boden + B.b / 2000, p1);
      ort(XK + 0.1, YK + 0.72, 1.32, p2);
      bogen(p1, p2, k, 0.16, b.position);
      DREH.setFromEuler(new THREE.Euler(-1.02 + 0.2 * sin(S.uhr * 0.7), 0.28 * sin(S.uhr * 0.5), 0, 'YXZ'));
      b.quaternion.copy(KANTE).slerp(DREH, teil(u, 0.2, 0.6));
      return true;
    }
    if (s.kap !== 'oel') return false;
    ort(XT, YT, TISCHZ() + B.h / 2000 + 0.001, p1);
    if (s.id === 'fertig') {
      const k = teil(u, 0.02, 0.4);
      bogen(p1, ort(XT + 0.02, YT + 0.62, 1.24, p2), k, 0.04, b.position);
      DREH.setFromEuler(new THREE.Euler(-0.95 + 0.28 * sin(S.uhr * 0.6), 0.34 * sin(S.uhr * 0.42), 0, 'YXZ'));
      b.quaternion.copy(AUFRECHT).slerp(DREH, k);
      return true;
    }
    b.position.copy(p1);
    b.quaternion.copy(AUFRECHT);
    // the cloth in eight lanes, back and forth (as the face is painted)
    const n = S.oel * 8,
      i = min(7, floor(n)),
      f = n - i,
      x = (i % 2 ? 1 - f : f) - 0.5,
      y = ((i + 0.5) / 8 - 0.5) * (B.b / 1000);
    ort(XT + x * (B.l / 1000), YT + y, p1.y + B.h / 2000 + 0.002, r.lappen.position);
    if (u > 0.9) ort(XT - 0.335, YT - 0.02, TISCHZ(), r.lappen.position);
    r.lappen.rotation.y = 0.3 * sin(S.uhr * 3);
    S.wischt = u < 0.9;
    return true;
  }
  // ---------------------------------------------------------------- sawdust ----------------------------------------------------------------
  function staub(dt) {
    const Q = R.staub,
      P = R.P;
    if (S.saegt && S.lauf)
      for (let k = 0; k < 7; k++) {
        const e = Q.L[(Q.nr = (Q.nr + 1) % 500)];
        ort(
          R.kopf.position.x + (random() - 0.3) * 0.02,
          (P.t / 2000) * (random() < 0.7 ? 1 : random() * 2 - 1) + 0.004,
          R.einheit.position.y - 0.002,
          e.p
        );
        e.v.set((random() - 0.3) * 0.5, random() * 0.4, -(0.5 + random() * 1.1));
        e.z = 1;
      }
    for (const [i, e] of Q.L.entries()) {
      if (e.z === 1) {
        e.v.y -= 9.81 * dt;
        e.v.multiplyScalar(1 - 1.6 * dt);
        e.p.addScaledVector(e.v, dt);
        if (e.p.y < 0.004) {
          e.p.y = 0.003 + random() * 0.012;
          e.z = 2;
        }
      }
      Q.v.setz(i, e.p, AUFRECHT, e.z ? 1.2 : 0.0001);
    }
  }
  // ---------------------------------------------------------------- the eye ----------------------------------------------------------------
  const K = {
    pos: v3(),
    ziel: v3(),
    sp: v3(),
    sz: v3(),
    fov: 42,
    fj: 42,
    da: false,
    az: 0.2,
    el: 0.4,
    r: 2.4,
    f: null,
  };
  const blick = (p, z, fov) => {
    ort(...p, K.sp);
    ort(...z, K.sz);
    K.fov = fov;
  };
  // another shot: a cut, no flight
  const schnittZu = nr => {
    if (K.bild && K.bild !== nr) K.da = false;
    K.bild = nr;
  };
  function soll() {
    const s = W.s,
      u = W.u,
      P = R.P,
      a = S.uhr;
    if (S.kam === 'hand') {
      K.sp.set(-sin(K.az) * cos(K.el), sin(K.el), -cos(K.az) * cos(K.el)).multiplyScalar(-K.r);
      K.sp.y = abs(K.sp.y);
      K.sp.add(K.sz);
      return;
    }
    if (S.kam === 'ganz') return blick([-2.1, 5.3, 2.9], [-2.1, -0.2, 0.5], 50);
    const oben = R.auflage + (s.i || 0) * 0.018;
    if (s.id === 'platten') return blick([XT - 0.55 + 0.1 * sin(a * 0.3), YT + 1.75, 1.62], [XT, YT - 0.35, 0.5], 46);
    // the first panels close by, with one's own hands; then a step back, it goes faster
    if (s.kap === 'leimen' && s.i && s.i < 4) {
      const z = R.rolle.visible ? R.rolle.position.x - XT : 0,
        x = z * (z < 0 ? 1.35 : 1); // (the handle goes ahead of it to the right)
      return blick([XT + 0.5 * x + 0.03, YT + P.w / 2000 + 0.19, oben + 0.47], [XT + 0.4 * x, YT, oben + 0.02], 58);
    }
    if (s.kap === 'leimen' && s.i)
      return blick([XT - 0.5 + 0.06 * sin(a * 0.4), YT + 0.98, oben + 0.62], [XT - 0.02, YT - 0.05, oben], 46);
    const oz = R.oben + FMBLOCK.AUFBAU; // the upper side of the press
    if (s.id === 'auflegen')
      return blick([XT - 0.95 + 0.35 * u, YT + 1.95, 1.95], [mix(XT - 0.45, XT - 0.05, u), YT - 0.2, 0.82], 50);
    if (s.id === 'ausrichten')
      return blick([XT - 1.0 + 0.3 * u, YT + 1.42, 1.3], [XT, YT + 0.1, R.auflage + P.t / 2000], 46);
    if (s.id === 'pressen') {
      // the first nut with one's own hands, then a step back
      const nah = u < 0.195;
      schnittZu(nah ? 'mutter' : 'presse');
      return nah
        ? blick([XT - 0.2, YT + Q.y + 0.5, oz + 0.47], [XT - 0.13, YT + Q.y - 0.06, oz - 0.02], 58)
        : blick([XT - 1.05 + 0.45 * u, YT + 1.62, oz + 0.56], [XT - 0.12, YT, R.auflage + 0.27], 45);
    }
    if (s.id === 'loesen') return blick([XT - 1.15 + 0.25 * u, YT + 1.95, 1.85], [XT - 0.25, YT - 0.1, 0.78], 48);
    if (s.id === 'trocknen')
      return blick([XT - 0.85 + 1.2 * u, YT + 1.95, 1.62 + 0.1 * u], [XT, YT, R.auflage + P.t / 2400], 44);
    if (/^(heben|spannen|ausheben|brett|drauf|wieder)$/.test(s.id)) {
      const [w2, q] = gangJetzt(),
        Z = FHEBEN.ZEIT[w2],
        L = FHEBEN.block(w2, q, R.heb),
        k = teil(q, Z.hoch - 0.4, Z.dort),
        x = R.xb;
      // ahead of the two, they come towards one; the saw would stand before it when they tip it up: from behind them then; at the clamps from the head's side
      const nr = s.id === 'brett' ? 'brett' : q > Z.steht ? 'zwingen' : w2 === 'rest' ? s.id : q < Z.dort - 0.9 ? 'kommt' : 'kippt'; // prettier-ignore
      schnittZu(nr);
      if (nr === 'kommt') return blick([mix(-0.55, -0.08, k), mix(2.1, 2.25, k), 1.62], [L.p[0] - 0.04, 0.05, mix(0.86, 0.94, k)], 46); // prettier-ignore
      if (nr === 'kippt') return blick([x - 1.95 + 0.25 * k, 1.5, 1.68], [x - 0.08, 0.05, 0.72], 46);
      if (nr === 'zwingen') return blick([-0.28, 1.72, 1.32], [-0.98, 0.0, 0.46], 44);
      if (nr === 'brett') {
        // one bends down over the rails with it
        const b = teil(u, 0.04, 0.5);
        return blick([-0.42, mix(1.0, 0.5, b), mix(1.2, 0.94, b)], [INNEN + 0.36, mix(0.12, 0.02, b), 0.36], 62);
      }
      return blick([-2.75, 1.62, 1.6], [mix(x, XW, 0.35), 0.04, 0.55], 48);
    }
    if (s.id === 'tief') {
      schnittZu('tief');
      return blick([-1.55, 1.75, 1.2], [R.xb + 0.3, 0.02, 0.68], 46);
    }
    if (s.schnitt !== undefined) {
      const z = R.einheit.position.y,
        nah = s.schnitt < 3,
        ab = nah ? teil(u, 0.7, 0.84) * (1 - teil(u, 0.96, 1)) : 0;
      schnittZu(nah ? 'nah' : 'fern');
      return blick(
        nah
          ? [R.xb - mix(1.2, 1.05, ab), mix(0.62, 1.7, ab), z + mix(0.27, 0.44, ab)] // (ahead of the saw: one sees the band come through the wood)
          : [R.xb - 1.25 + 0.12 * sin(a * 0.3), 2.3, max(1.25, z + 0.55)],
        nah
          ? [mix(R.xb, R.xb + 0.12, ab), mix(0.03, -0.45, ab), z - mix(0.06, 0.24, ab)]
          : [R.xb + 0.12, -0.25, mix(z, 0.5, 0.5)],
        nah ? 42 : 46
      );
    }
    if (s.id === 'stapel') return blick([XP - 0.8 + 0.5 * u, YP + 1.5, 1.42], [XP, YP, 0.5], 42);
    const zk = R.K.z0 + R.K.h;
    if (s.id === 'kiste') return blick([XK - 0.15, YK + 1.45, 1.62], [XK, YK, 0.5], 46);
    if (s.id === 'schale' || s.id === 'zu') return blick([XK + 0.62, YK + 1.5, 0.86], [XK + 0.08, YK + 0.34, 0.2], 42);
    if (s.id === 'nacht') return blick([XK - 0.5 + 0.9 * u, YK + 1.55, 0.92], [XK, YK, 0.4], 42);
    if (s.id === 'auf') return blick([XK + 0.25, YK + 1.95, 1.4], [XK, YK, zk - 0.1], 46);
    if (s.id === 'heraus') return blick([XK + 0.06, YK + 1.6, 1.62], [XK + 0.08, YK + 0.6, 1.25], 38);
    if (s.id === 'oelen')
      return blick([XT + 0.02, YT + S.B.b / 2000 + 0.21, TISCHZ() + 0.45], [XT, YT + 0.01, TISCHZ() + 0.02], 54);
    return blick([XT - 0.02, YT + 1.52, 1.56], [XT + 0.02, YT + 0.52, 1.17], 38);
  }
  function kamera() {
    if (!S.an || !R) return false;
    cam.position.copy(K.pos);
    R.G.localToWorld(cam.position);
    p1.copy(K.ziel);
    R.G.localToWorld(p1);
    cam.up.set(0, 1, 0);
    cam.lookAt(p1);
    if (cam.fov !== K.f || cam.near !== 0.05) {
      K.f = K.fj;
      cam.fov = K.fj;
      cam.near = 0.05;
      cam.updateProjectionMatrix();
    }
    return true;
  }
  function fahre(dt) {
    soll();
    if (!K.da) {
      K.pos.copy(K.sp);
      K.ziel.copy(K.sz);
      K.fj = K.fov;
      K.da = true;
      return;
    }
    const k = 1 - exp(-dt * (S.kam === 'hand' ? 14 : 2.6 * max(1, S.tempo * 0.7)));
    K.pos.lerp(K.sp, k);
    K.ziel.lerp(K.sz, k);
    K.fj += (K.fov - K.fj) * k;
  }
  KERN.lights.borrow({
    id: 'fert-block',
    n: 2,
    prio: 6,
    want: () => S.an,
    on: () => markDirty(true),
    tick: ls => {
      if (!R || !W.s) return;
      const x = W.s.kap === 'leimen' || W.s.kap === 'oel' ? XT : W.s.kap === 'rauch' ? XK : R.xb,
        // (the night in the box: dusk, dark, morning)
        nacht = W.s.id === 'nacht' ? sin(PI * W.u) : 0;
      ls.forEach((l, i) => {
        ort(x + (i ? -0.9 : 0.7), i ? 1.5 : 0.9, i ? 2.0 : 1.75, p1);
        l.position.copy(R.G.localToWorld(p1));
        l.distance = 5.5;
        l.decay = 1.6;
        l.color.setHex(nacht > 0.4 ? 0xbfd0ff : 0xfff0dc);
        l.intensity = (i ? 1.5 : 1.8) * (1 - 0.55 * nacht);
      });
    },
    off: () => markDirty(true),
  });
  // ---------------------------------------------------------------- a frame ----------------------------------------------------------------
  let vor = null,
    schatten = 0;
  function schritt(dt) {
    if (!S.an) return;
    S.uhr += dt;
    const t0 = performance.now(),
      A = S.A;
    if (!R.hirn.fertig) R.hirn.tu(6);
    else if (R.dunkel && !R.dunkel.fertig) R.dunkel.tu(6);
    else if (!R.langDa) R.langDa = R.lang.tu(6);
    if (S.lauf && !S.fertig) {
      let t = S.t + min(dt, 0.1) * S.tempo;
      // it waits where the router takes over, and at the end
      const h = A.halte.find(q => q > S.t + 1e-6 && q <= t + 1e-6);
      if (h !== undefined) {
        t = h - 1e-4;
        S.halt = 'fraesen';
        lauf(false);
      }
      S.t = min(A.d, t);
      if (S.t >= A.d) {
        S.fertig = true;
        lauf(false);
        FTON.klang('fertig', 0.8);
      }
    }
    FBLOCK.stelle(A, S.t, W);
    stelle();
    R.gesicht.male(
      S.dunkel || (W.s.kap === 'oel' && A.rauch ? 1 : 0),
      S.oel || 0,
      R.hirn.fertig && (!R.dunkel || R.dunkel.fertig)
    );
    R.mBrett.roughness = 0.66 - 0.26 * (S.oel || 0);
    staub(min(dt, 0.05));
    if (W.s !== vor) {
      if (S.lauf && vor) ton1(W.s);
      vor = W.s;
      leiste();
    }
    const motor = W.s.schnitt !== undefined && S.lauf;
    if (motor || FTON.S.an)
      FTON.lauf({
        an: motor,
        rpm: motor ? 3100 : 0,
        schneiden: 1,
        last: S.saegt ? 0.75 : 0.05,
        v: motor ? 900 : 0,
        sauger: false,
        pumpe: false,
        nah: motor ? 0.8 : 0,
      });
    fahre(min(dt, 0.1));
    kamera();
    haende(dt);
    if (S.uhr - (S.uiT || 0) > 0.12) leiste();
    schatten -= dt;
    if (schatten <= 0) {
      schatten = 0.25;
      markDirty(true);
    } else markDirty();
    S.ms += (performance.now() - t0 - S.ms) * 0.1;
  }
  const TON = { leimen: 'holz', saegen: 'holz', rauch: 'holz', oel: 'tick' };
  const ton1 = s =>
    FTON.klang(
      /pressen|loesen|ausrichten/.test(s.id) ? 'ratsche' : s.id === 'schale' ? 'luft' : TON[s.kap] || 'holz',
      0.55
    );
  function haende(dt) {
    R.G.updateMatrixWorld(true);
    const [weg, h] = gangJetzt(),
      zwei = GGFZWEI.bild(weg, h > 0 && h < FHEBEN.ZEIT[weg].fort ? h : null, R.heb, R.G, dt);
    // (while the two wait one lays the board oneself)
    if (!S.haende || S.kam === 'ganz' || (zwei && W.s.id !== 'brett')) return GGFHAND.aus();
    // (what is out of an arm's reach goes by itself: better no hands than hands that hold nothing)
    if (S.traegt && S.mass) {
      S.mass.nah = true;
      return GGFHAND.tragen(S.traegt, S.mass, dt);
    }
    if (S.key) {
      p1.set(-FMBLOCK.GRIFF.l, FMBLOCK.GRIFF.h, 0).applyQuaternion(S.key.quaternion).add(S.key.position);
      return GGFHAND.greifen(R.G, p1, dt, false, true);
    }
    if (R.rolle.visible && W.s.i && W.s.i < 4) {
      p1.set(0, 0.112, -0.18).applyQuaternion(R.rolle.quaternion).add(R.rolle.position);
      return GGFHAND.greifen(R.G, p1, dt, false, true);
    }
    if (S.wischt && R.lappen.visible) {
      p1.copy(R.lappen.position);
      p1.y += 0.03;
      return GGFHAND.greifen(R.G, p1, dt, true, true);
    }
    GGFHAND.aus();
  }
  // ---------------------------------------------------------------- the strip ----------------------------------------------------------------
  let EL = null;
  const uhr = m => {
    const h = floor(m / 60);
    return h ? `${h} h ${String(floor(m % 60)).padStart(2, '0')} min` : `${floor(m)} min`;
  };
  const ZU =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
  function leisteBau() {
    if (EL) return EL;
    const e = (EL = document.createElement('section'));
    e.id = 'ggfblock';
    e.className = 'gg-pan';
    e.setAttribute('aria-label', 'Vom Block zum Brett');
    e.innerHTML = `<div class="ggf-buehne" aria-hidden="true"></div><div class="ggf-druck" hidden></div><div class="ggf-schluss" hidden></div><div class="ggf-leiste">
      <button type="button" class="gg-sq" data-f="lauf" title="Anhalten oder weiter (Leertaste)" aria-label="Anhalten oder weiter"></button>
      <div class="ggf-was"><b></b><small></small><i></i></div>
      <div class="ggf-wahl" data-w="kap"></div>
      <div class="ggf-zeit" role="slider" aria-label="Ablauf" tabindex="0"><div class="ggf-teile"></div><i></i></div>
      <span class="ggf-uhr"></span>
      <div class="ggf-wahl" data-w="tempo">${[1, 2, 4].map(q => `<button type="button" data-t="${q}">${q}×</button>`).join('')}</div>
      <div class="ggf-wahl" data-w="kam"><button type="button" data-k="auto" title="Die Kamera folgt der Arbeit">Folgt</button><button type="button" data-k="ganz" title="Der ganze Hof">Ganz</button></div>
      <button type="button" class="gg-sq sm" data-f="zu" title="Schließen (Esc)" aria-label="Schließen">${ZU}</button></div>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.f === 'lauf') knopf();
      else if (b.dataset.f === 'zu') zu();
      else if (b.dataset.f === 'stelle') fraesen(true);
      else if (b.dataset.t) tempo(+b.dataset.t);
      else if (b.dataset.k) {
        S.kam = b.dataset.k;
        leiste(true);
      } else if (b.dataset.kap) kapitel(b.dataset.kap);
      else if (b.dataset.holz) holz(b.dataset.holz);
      b.blur();
    });
    const Z = e.querySelector('.ggf-zeit');
    Z.addEventListener('pointerdown', ev => {
      const r = Z.getBoundingClientRect(),
        zieh = q => springe(clamp((q.clientX - r.left) / r.width, 0, 1) * S.A.d);
      Z.setPointerCapture(ev.pointerId);
      zieh(ev);
      Z.addEventListener('pointermove', zieh);
      Z.addEventListener('pointerup', () => Z.removeEventListener('pointermove', zieh), { once: true });
    });
    Z.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowRight') springe(S.t + 3);
      if (ev.key === 'ArrowLeft') springe(S.t - 3);
    });
    const F = e.querySelector('.ggf-buehne');
    F.addEventListener('pointerdown', ev => {
      F.setPointerCapture(ev.pointerId);
      hand();
      let x = ev.clientX,
        y = ev.clientY;
      const m = q => {
        K.az -= (q.clientX - x) * 0.006;
        K.el = clamp(K.el + (q.clientY - y) * 0.005, 0.06, 1.4);
        x = q.clientX;
        y = q.clientY;
      };
      F.addEventListener('pointermove', m);
      F.addEventListener('pointerup', () => F.removeEventListener('pointermove', m), { once: true });
    });
    F.addEventListener(
      'wheel',
      ev => {
        hand();
        K.r = clamp(K.r * exp(ev.deltaY * 0.0012), 0.5, 5);
        ev.preventDefault();
      },
      { passive: false }
    );
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    return e;
  }
  function hand() {
    if (S.kam === 'hand') return;
    p1.copy(K.pos).sub(K.ziel);
    K.r = clamp(p1.length(), 0.5, 5);
    p1.normalize();
    K.el = Math.asin(clamp(p1.y, -1, 1));
    K.az = Math.atan2(p1.x, p1.z);
    K.sz.copy(K.ziel);
    S.kam = 'hand';
    leiste(true);
  }
  function knopf() {
    if (S.fertig) springe(0);
    lauf(!S.lauf);
  }
  const de = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n });
  const steht = () => !o0.steht || o0.steht();
  function schluss() {
    const P = S.A.P;
    if (S.halt && !steht())
      return `<p><b>Die Fräse steht noch nicht.</b><span>Sie muss erst aufgebaut werden, dann läuft sie dort, wo du sie hinstellst.</span></p><button type="button" class="gg-btn acc" data-f="stelle">Fräse aufstellen</button><button type="button" class="gg-btn" data-kap="${S.A.rauch ? 'rauch' : 'oel'}">Ohne Fräse weiter</button>`;
    if (S.halt)
      return `<div><b>${P.platten}</b><span>Platten,<br>${de(P.kilo)} kg</span></div><div><b>${P.n}</b><span>Rohlinge,<br>${de(P.dicke / 10, 1)} cm dick</span></div><button type="button" class="gg-btn acc" data-kap="fraesen">Einen Rohling fräsen</button><button type="button" class="gg-btn" data-kap="${S.A.rauch ? 'rauch' : 'oel'}">${S.A.rauch ? 'Gleich räuchern' : 'Gleich ölen'}</button>${S.B.holz === 'eiche' ? '<button type="button" class="gg-btn" data-holz="raeucher">Räuchern</button>' : ''}`;
    const J = FABLAUF.rechne({ B: S.B, wege: FABLAUF.STUFEN[1].wege });
    return `<div><b>${P.n}</b><span>Bretter aus<br>${P.platten} Platten</span></div><div><b>${de(J.m)}</b><span>Minuten Arbeit<br>je Brett, mit Fräse</span></div><div><b>${de(J.tage)}</b><span>Tage bis<br>zum Paket</span></div>`;
  }
  function leiste(alles) {
    if (!S.an || !EL) return;
    S.uiT = S.uhr;
    const A = S.A,
      s = W.s || A.schritte[0],
      setzT = (e, t) => {
        if (e.textContent !== t) e.textContent = t;
      };
    if (EL.dataset.a !== A.id) {
      EL.dataset.a = A.id;
      EL.querySelector('.ggf-teile').innerHTML = A.schritte
        .map(
          x =>
            `<span class="${x.schnitt !== undefined ? 'b' : x.warten ? 'w' : 'm'}" style="width:${((x.d / A.d) * 100).toFixed(3)}%"></span>`
        )
        .join('');
      EL.querySelector('[data-w="kap"]').innerHTML = A.kapitel
        .map(k => `<button type="button" data-kap="${k.id}">${k.name}</button>`)
        .join('');
      alles = true;
    }
    const sch = EL.querySelector('.ggf-schluss'),
      zeigt = S.halt || (S.fertig ? 'ende' : '');
    if ((sch.dataset.z || '') !== zeigt) {
      sch.dataset.z = zeigt;
      sch.hidden = !zeigt;
      if (zeigt) sch.innerHTML = schluss();
    }
    setzT(EL.querySelector('.ggf-was b'), s.text);
    setzT(
      EL.querySelector('.ggf-was small'),
      s.id === 'nacht' ? `Stunde ${floor(W.u * A.stunden) + 1} von ${A.stunden}. ${s.tun}` : s.tun
    );
    // while the nuts are drawn tight: what of it arrives in the joint
    GGFDRUCK.karte(
      EL.querySelector('.ggf-druck'),
      /^(pressen|trocknen)$/.test(s.id) ? { P: A.P, kraft: S.kraft } : null
    );
    EL.querySelector('.ggf-was').classList.toggle('hand', !!s.hand);
    EL.querySelector('.ggf-zeit i').style.left = ((S.t / A.d) * 100).toFixed(2) + '%';
    setzT(EL.querySelector('.ggf-uhr'), uhr(W.min || 0));
    const b = EL.querySelector('[data-f="lauf"]'),
      z = S.lauf ? 'an' : S.fertig ? 'neu' : 'aus';
    if (b.dataset.z !== z) {
      b.dataset.z = z;
      b.innerHTML =
        z === 'an'
          ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>'
          : z === 'neu'
            ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12.7 6A5 5 0 1 0 13 9M13 3v3.4H9.6"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2.8 13 8l-8.5 5.2z"/></svg>';
    }
    const kap = S.halt || s.kap,
      w = S.tempo + S.kam + kap;
    if (alles || EL.dataset.w !== w) {
      EL.dataset.w = w;
      for (const x of EL.querySelectorAll('[data-t]')) x.classList.toggle('an', +x.dataset.t === S.tempo);
      for (const x of EL.querySelectorAll('.ggf-leiste [data-k]')) x.classList.toggle('an', x.dataset.k === S.kam);
      for (const x of EL.querySelectorAll('.ggf-leiste [data-kap]')) x.classList.toggle('an', x.dataset.kap === kap);
    }
  }
  function lauf(v) {
    S.lauf = !!v && !S.fertig;
    if (S.lauf && S.halt) {
      // (on, past the place where it waited for the router)
      S.halt = '';
      S.t += 2e-4;
    }
    if (!S.lauf) FTON.still();
    leiste(true);
    markDirty();
  }
  function tempo(v) {
    S.tempo = v;
    leiste(true);
  }
  function springe(t) {
    S.t = clamp(t, 0, S.A.d);
    S.fertig = S.t >= S.A.d;
    S.halt = '';
    S.dunkel = 0;
    FBLOCK.stelle(S.A, S.t, W);
    stelle();
    leiste(true);
    markDirty(true);
  }
  // the router is a chapter of its own: it takes one of these blanks where it stands and gives the story back when the board is milled. If it is not set up yet one
  // reads so and can do it from here (Falko, 24.12.2026: „Dann soll da die Info kommen, dass die Fräse noch aufgebaut werden soll.“)
  function fraesen(stelle) {
    const B = S.B,
      f = stelle ? o0.stelle : o0.fraese,
      alt = o0,
      nachher = S.A.rauch ? 'rauch' : 'oel';
    if (!f) return;
    if (!stelle && !steht()) {
      springe(S.A.halte[0] - 1e-4);
      S.halt = 'fraesen';
      return lauf(false);
    }
    FBLENDE(() => {
      schliesse();
      f({
        B,
        weiter: nachher === 'rauch' ? 'Weiter: räuchern' : 'Weiter: ölen',
        danach: () => zeig(Object.assign({}, alt, { B, kap: nachher })),
      });
    });
  }
  function kapitel(id) {
    if (id === 'fraesen') return fraesen();
    const k = S.A.kapitel.find(q => q.id === id);
    if (!k || k.t0 < 0) return;
    springe(k.t0 + 1e-4);
    K.da = false;
    S.kam = 'auto';
    lauf(true);
  }
  // the same boards, but smoked: the story goes on at the box, and the sheet reckons with it
  function holz(h) {
    const B = FBRETT.ok(Object.assign({}, S.B, { holz: h })),
      alt = o0,
      Q = window.GGFKETTE;
    if (Q) {
      Q.Z.B = B;
      Q.merke();
    }
    FBLENDE(() => {
      schliesse();
      zeig(Object.assign({}, alt, { B, kap: 'rauch' }));
    });
  }
  // ---------------------------------------------------------------- on, off ----------------------------------------------------------------
  const MERK = {};
  // where the mill stands: today's in the workshop, wherever the draft has it, else one of the draft's own. The end of its track with the parked head stays where it is
  function ortSaege() {
    const L = WPLATZ.liste().filter(e => e.typ === 'ws-blockbandsaege' && !e.weg),
      e = L.find(q => q.heute) || L[0];
    if (!e) return null;
    const p = WPREIN.welt(e, (e.o.l - SAG.l) / 2, 0);
    return { x: p[0], y: p[1], az: e.az, key: e.key };
  }
  // as long as one watches: no high grass where all this stands, and what stands there of the garden steps aside – first of all the still mill. Afterwards all is as before
  const BEISEITE = [];
  function raum(ortP) {
    for (const [g, v] of BEISEITE.splice(0)) g.visible = v;
    const G = window.GRASS,
      [x0, x1, y0, y1] = PLATZ;
    if (!ortP) return void (G && G.bare && G.bare('fert-block', null));
    const E = WPREIN.viereck(ortP, PLATZ);
    if (G && G.bare)
      G.bare('fert-block', { c: WPREIN.welt(ortP, (x0 + x1) / 2, (y0 + y1) / 2), az: ortP.az - 90, hx: (y1 - y0) / 2, hy: (x1 - x0) / 2, P: E }); // prettier-ignore
    const weg = g => {
      if (!g || BEISEITE.some(q => q[0] === g)) return;
      BEISEITE.push([g, g.visible]);
      g.visible = false;
    };
    const H = WSTUECK.von(ortP.key);
    if (H) weg(H.g);
    for (const it of GBAU.state.items || []) {
      const T = GBKAT.typ(it.typ),
        o = T && GBKAT.opts(it.typ, it.o),
        [w, d] = o && T.masch ? [T.masch.masse(o).w, T.masch.masse(o).d] : [o && o.w, o && o.d],
        D = GB3D.LIVE.get(it.id);
      // (a hall, a lawn, a terrace stay)
      if (!D || !(w * d < 14) || /^(rasen|wiese|platten)/.test(it.typ)) continue;
      if ('g:' + it.id === ortP.key || FPLATZ.abstand(E, WPREIN.viereck(it, [-w / 2, w / 2, -d / 2, d / 2])) < 0.02) weg(D.group); // prettier-ignore
    }
  }
  function zeig(o = {}) {
    const ortP = ortSaege();
    if (!ortP) return false;
    if (S.an) schliesse();
    const B = (S.B = FBRETT.ok(o.B || {})),
      A = (S.A = FBLOCK.ablauf(B, { rauch: B.holz === 'raeucher' }));
    A.id = String(Date.now() + random());
    A.von = new Map(A.schritte.map(s => [s.id, s]));
    A.halte = [A.kapitel.find(k => k.id === 'saegen').t1];
    o0 = o;
    S.t = o.kap ? max(0, A.kapitel.find(k => k.id === o.kap).t0) + 1e-4 : 0;
    Object.assign(S, { an: true, fertig: false, halt: '', kam: 'auto', uhr: 0, dunkel: 0, oel: 0, ort: ortP });
    W = {};
    vor = null;
    FBLOCK.stelle(A, S.t, W);
    R = bau(B);
    const e = WPREIN.welt(ortP, 1, 0);
    R.G.position.copy(V(ortP.x, ortP.y, KERN.ground(ortP.x, ortP.y)));
    R.G.rotation.y = Math.atan2(e[1] - ortP.y, e[0] - ortP.x);
    scene.add(R.G);
    R.G.updateMatrixWorld(true);
    raum(ortP);
    MERK.fn = CAMSET.fn;
    CAMSET.fn = kamera;
    MERK.schatten = CAMSET.schatten;
    CAMSET.schatten = [R.G.position.x, -R.G.position.z, 11];
    MERK.cam = { fov: cam.fov, near: cam.near };
    K.da = false;
    K.bild = '';
    GGFZWEI.hol();
    leisteBau();
    EL.hidden = false;
    document.body.dataset.ggfblock = '1';
    stelle();
    fahre(0);
    warmUp(R.G);
    lauf(o.lauf !== false);
    KERN.emit('fertigung:block', { an: true });
    markDirty(true);
    return true;
  }
  const zu = () => S.an && FBLENDE(schliesse);
  function schliesse() {
    if (!S.an) return;
    S.an = false;
    S.lauf = false;
    FTON.still();
    GGFHAND.aus();
    GGFZWEI.aus();
    raum(null);
    CAMSET.fn = MERK.fn;
    CAMSET.schatten = MERK.schatten;
    cam.fov = MERK.cam.fov;
    cam.near = MERK.cam.near;
    K.f = null;
    cam.updateProjectionMatrix();
    if (R) {
      // (the saw's three bodies stay for the next time)
      for (const g of [R.bett, R.kopf, R.einheit]) g.removeFromParent();
      R.G.removeFromParent();
      FSTOFF.frei(R.G);
      for (const m of [R.mHirn, R.mLang, R.mBrett, ...R.eigen]) m.dispose();
      for (const t of [R.hirn.tex, R.lang.tex, R.gesicht.tex, R.dunkel && R.dunkel.tex]) if (t) t.dispose();
      R = null;
    }
    if (EL) EL.hidden = true;
    delete document.body.dataset.ggfblock;
    KERN.emit('fertigung:block', { an: false });
    markDirty(true);
  }
  KERN.tick(dt => {
    if (S.an) schritt(dt);
  }, 'gg/gg_fertigung_block');
  window.addEventListener('keydown', ev => {
    if (!S.an || ev.defaultPrevented) return;
    if (ev.key === ' ' && !/input|textarea|select/i.test((ev.target && ev.target.tagName) || '')) {
      knopf();
      ev.preventDefault();
      ev.stopPropagation();
    }
  });
  return {
    S,
    zeig,
    ort: ortSaege,
    zu,
    springe,
    lauf,
    tempo,
    kapitel,
    schritt,
    get rig() {
      return R;
    },
    get wo() {
      return W;
    },
  };
})();
window.GGFBLOCK = GGFBLOCK;
