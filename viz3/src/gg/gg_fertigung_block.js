// ===================== V28, V29: from the glued panels to the smoked board – to watch (GGFBLOCK) =====================
// Falko, 23.12.2026, 22:08: „… dann stellen wir ihn hochkant in die Blockbandsäge und lassen sie quasi wie Brotscheiben drüberlaufen …“ – and 24.12., 9:29: the saw „bleibt dort
// stehen, an der Stelle, wo sie in der Werkstatt geplant ist. Und daneben muss dann eben alles aufgebaut werden.“ So everything here is set up round the mill where it
// stands: in line with its rails the gluing table, further out the smoking box (fert/fert_mod_block.js), behind the rails the pile of blanks, for as long as one watches;
// nothing of it goes into the draft. The mill itself is the small one on its stones (werk/mod_saege_klein.js); while one watches, a copy that can move stands in its
// place. Panel lies upon panel, into the press (fert/fert_presse.js: „… gut aneinander gepresst … auf der Fläche gut verteilt … mit möglichst einfachen, aber effizienten
// Mitteln“, 24.12., 11:30), four hours; two people let the block down between the rails, pull it to the strut with two clamps, slice after slice comes off as
// low as the blade goes; then out with it, a board between the rails, the rest back on it, on to the end – then all by hand as they do it today
// (gg/gg_fertigung_hand.js), or the router (gg/gg_fertigung_fraese.js) –, the sanded board turns dark over night in the box, last comes the oil. What happens when and
// for how long: fert/fert_block.js, where the two are: fert/fert_heben.js.
// V42 (Falko, 25.12.2026, 0:17: „… dass … die Maschinen einfach so erscheinen und dann wieder verschwinden … Diese Maschinen und Geräte müssen ja irgendwo herkommen und schon
// bereitstehen. Und irgendwie müssen die Bretter eben dahin gehen“): the whole workshop of the chosen way stands there from the first picture to the last (gg/gg_fertigung_halle.js). Every
// part of the film has a frame of its own that lies at its place: r.F.leim, .bank, .rauch, in which everything goes on being reckoned in the coordinates of the saw; what plays is
// alive, what rests is a still picture. Between two places somebody brings the wood (gg/gg_fertigung_wagen.js). While the router plays the film only waits: all of it stays.
//   GGFBLOCK.zeig({ B, kap, fraese, steht, stelle })   starts (kap: 'leimen' | 'saegen' | 'hand' | 'rauch' | 'oel'); fraese(o): shows the router at work, steht(): is there one,
//                                                      stelle(o): puts one up      .ort() where the mill stands, null: nowhere
//                                                      oben: seen from above, all of the hall in one picture (V52), neben: at the router nobody only watches, the board before is finished meanwhile
//   .zu()   .springe(t)  .lauf(bool)  .tempo(1 | 2 | 4)  .kapitel(id)     .S (tests)
//   .neben(dt)   V52: while the router plays (S.ruht) the steps after it go on with the board before, at their own places, without camera and strip → what is done just now, or null
import * as THREE from 'three';
import { $, cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { COL } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { CG, cellItems, phOk, toLocal } from '../game/walkable.js';
import { MOTION, warmUp } from '../render/render.js';
import { CAMSET } from '../game/camera.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { WORKS } from '../garden/workshop.js';
import { MODFORM } from '../werk/mod_form.js';
import { KSAEGE } from '../werk/mod_saege_klein.js';
import { MODSAEGE } from '../werk/mod_saege.js';
import { MODSTOFF } from '../werk/mod_stoff.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WPLATZ } from '../werk/platz.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FFORM } from '../fert/fert_form.js';
import { FHALLE } from '../fert/fert_halle.js';
import { FHEBEN } from '../fert/fert_heben.js';
import { FPRESSE } from '../fert/fert_presse.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FTON } from '../fert/fert_ton.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FHANDW } from '../fert/fert_hand.js';
import { FSCHUTZ } from '../fert/fert_schutz.js';
import { FLADEN } from '../fert/fert_laden.js';
import { FKOMMEN } from '../fert/fert_kommen.js';
import { FBLENDE } from './gg_fertigung_fraese.js';
import { GGFARM } from './gg_fertigung_arm.js';
import { GGFHAND } from './gg_fertigung_haende.js';
import { GGFDRUCK } from './gg_fertigung_druck.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFPRESSE } from './gg_fertigung_presse.js';
import { GGFTEIL } from './gg_fertigung_teilen.js';
import { GGFWERK } from './gg_fertigung_hand.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFSCHUTZ } from './gg_fertigung_schutz.js';
import { GGFWAGEN } from './gg_fertigung_wagen.js';
import { GGFLADEN } from './gg_fertigung_laden.js';
import { GGFHALLE } from './gg_fertigung_halle.js';
import { GGFHEUTE } from './gg_fertigung_heute.js';
export const GGFBLOCK = (() => {
  const { min, max, sin, cos, PI, abs, floor, random, exp } = Math,
    { clamp, glatt, teil, mix, v3, ort, q4, AUFRECHT, setz, bogen, netz, viele, ausNetz, stueck } = GGFKIT;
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
    msHalle: 0, // how long it took to set the workshop up
    ruht: false, // it waits while the router plays; everything stays where it is
    bau: null, // what is still to be set up before it begins
    halle: null,
  };
  let R = null, // the rig
    W = {}, // where in the story (FBLOCK.stelle)
    o0 = {};
  // where things stand, metres in the frame of the saw (werk/mod_saege.js: +x towards the parked head, the left of the one who looks; +y his side)
  const MS = KSAEGE.M,
    SAG = KSAEGE.HEUTE,
    AUSSEN = -MS.l / 2 + MS.strebe - 0.0025, // the strut at the free end of the rails: its outer face
    INNEN = AUSSEN + 0.005, // and its inner one: against it stands the block
    XT = -2.65,
    YT = 0, // the gluing table in line with the rails: two people carry the block straight on, one at each side
    XA = -3.86,
    YA = -0.98, // where the upper half of the press waits, on two battens
    XP = -0.42, // its left edge, whatever the size: so far he reaches
    YP = -1.15, // the pile of blanks behind the rails,
    HP = 0.46, // on a low stand: nobody bends down to the ground for every board
    XK = -4.65,
    YK = 0.1, // the smoking box
    XS = 0.98,
    YS = 0.16,
    HS = 0.52, // … and the stand with the sanded boards, seen from it
    XW = -1.35, // there the rest of the block waits while the board is laid
    XN = -1.42, // there he kneels at the clamps
    BREIT = 0.464, // the board: it lies on the flat legs of both rails, between the rods of their feet
    ZB = KSAEGE.AUF + MS.brett, // on it
    ZH = MS.ok + MS.hoch + 0.001, // the blade as high as it goes
    KLOTZ = FBLOCK.KLOTZ.h / 1000, // the wooden block under the last of it
    ZZ = 0.415, // the clamps' bars: over the strut and still under the blade
    BUEHNE = [-3.35, -0.2], // the zero of the scene „hubtisch“, between the gluing table and the rails
    // the middle of every part that has a place of its own, in the coordinates the film reckons it in
    ANKER = { leim: [XT, YT], bank: [GGFWERK.TISCH.x, GGFWERK.TISCH.y], rauch: [XK, YK] };
  // (AUFRECHT is how it stands in the saw: the panels' breadth along the rails, from panel to panel across them)
  const // flat on the table as it was glued: down the grain runs +x, up goes from panel to panel
    LIEGT = q4(v3(0, 0, 1), v3(-1, 0, 0), v3(0, -1, 0)),
    // rolled onto its narrow side
    ROLLT = q4(v3(0, 1, 0), v3(-1, 0, 0), v3(0, 0, 1)),
    // the clamps at the strut, their jaws down and inwards, in front and behind; and lying on the ground
    ZWINGE = [1, -1].map(v => q4(v3(0, v * Math.SQRT1_2, Math.SQRT1_2), v3(-1, 0, 0), v3(0, -Math.SQRT1_2, v * Math.SQRT1_2))), // prettier-ignore
    BODEN = q4(v3(0, -1, 0), v3(0, 0, -1), v3(1, 0, 0)),
    // a board on its long edge in the box: its length runs to the front, its thickness along x
    KANTE = q4(v3(0, 0, -1), v3(1, 0, 0), v3(0, -1, 0));
  // ---------------------------------------------------------------- wood ----------------------------------------------------------------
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
      GR = new THREE.Group(), // the frame of the saw
      G = new THREE.Group(), // … and what of the film stands in it as it is
      SP = new THREE.Group(), // of that: all round the saw (the saw itself is always there)
      P = S.A.P,
      { w, t } = P,
      von = id => (S.A.von.get(id) || S.A.fuer.get(id)).t0,
      r = {
        G: GR,
        film: G,
        saegeplatz: SP,
        F: {}, // the frames of the parts that have a place of their own
        RA: G, // the frame of the part that plays
        spielt: '',
        P,
        xb: INNEN + w / 2000, // the middle of the block in the saw
        tHeben: S.A.von.has('heben') ? von('heben') : von('gerade') - FHEBEN.ZEIT.block.fort, // (a scene takes its place: then it has just come to stand)
        tHeraus: von('ausheben'),
        tEins: von('gerade'), // the first cut of both goes
        tZwei: von('scheibe-' + (P.n1 + 1)),
        tDrei: P.klotz ? von('klotz') : 1e9, // … and of the last, on its wooden block
      };
    GR.name = 'fert-block';
    GR.userData.noMerge = G.userData.noMerge = SP.userData.noMerge = true;
    G.add(SP);
    GR.add(G);
    for (const [k, [x, y]] of Object.entries(ANKER)) {
      const a = new THREE.Group(),
        i = (r.F[k] = setz(new THREE.Group(), -x, -y, 0));
      a.name = 'platz:' + k;
      a.userData.noMerge = i.userData.noMerge = true;
      GR.add(a.add(i));
      GGFSTAT.lege(a, S.lage(k));
    }
    // ---- wood ----
    const hell = Object.assign({}, B, { holz: B.holz === 'raeucher' ? 'eiche' : B.holz });
    r.hirn = FSTOFF.maserung(hell);
    r.dunkel = S.A.rauch ? FSTOFF.maserung(B) : null;
    if (P.teil) r.hirn.tex.wrapS = THREE.RepeatWrapping; // (V58: a slice is longer than its board: gg/gg_fertigung_kit.js stueck)
    r.lang = langholz(hell);
    r.gesicht = gesicht(r.hirn, r.dunkel);
    r.mHirn = holzstoff(r.hirn.tex);
    r.mHirn.color.setRGB(0.86, 0.82, 0.77); // (as the band leaves it: dull)
    r.mLang = holzstoff(r.lang.tex);
    r.mBrett = holzstoff(r.gesicht.tex);
    const M2 = [r.mHirn, r.mLang];
    // ---- the gluing table and what presses: the clamps of today or the frame ----
    const L = (r.leimplatz = new THREE.Group());
    L.userData.noMerge = true;
    r.F.leim.add(L);
    r.pr = GGFPRESSE.bau(L, P, S.A.presse, { XT, YT, XA, YA });
    for (const k of ['auflage', 'oben', 'halt']) r[k] = r.pr[k];
    r.vorrat = FSTOFF.gruppe(FMBLOCK.bock(0.8, w / 1000, GGFPRESSE.HV), 'bock');
    L.add(setz(r.vorrat, XT, YT - GGFPRESSE.YV, 0));
    r.vorrat.rotation.y = PI / 2;
    r.block = new THREE.Group(); // the frame of the block: foot in the middle, z up the grain
    r.block.userData.noMerge = true;
    SP.add(r.block);
    r.platten = Array.from({ length: P.platten }, (_, i) => {
      const m = netz(stueck(P, -w / 2, w / 2, i * 18 - t / 2, i * 18 + 18 - t / 2, 0, P.l), M2, 'platte');
      const h = new THREE.Group();
      h.userData.noMerge = h.userData.lose = true;
      h.add(m);
      L.add(h);
      return h;
    });
    r.teil = GGFTEIL.bau(L, r, { XT }); // (long panels are divided first)
    // glued somewhere else the block comes to a low table before the rails: the one of today, with its five small beams
    const ZW = FMBLOCK.ZW,
      vor = S.nah ? r.auflage : ZW.h + ZW.lauf + ZW.balken;
    if (!S.nah) {
      const T = (r.vortisch = new THREE.Group()),
        V = viele(ausNetz(FMBLOCK.klein(w / 1000), 'klein'), 5);
      T.add(setz(FSTOFF.gruppe(FMBLOCK.tisch(w / 1000), 'tisch'), XT, YT, 0), V.G);
      FPRESSE.wo('zwingen', P.l).forEach((x, i) => V.setz(i, ort(XT + x, YT, ZW.h + ZW.lauf)));
      V.zahl(5);
    }
    r.heb = {
      tisch: [XT, YT, vor + w / 2000],
      saege: [r.xb, 0],
      brett: ZB,
      ab: [XW, 0],
      knie: [XN, 0],
      w: t / 1000,
      t: w / 1000,
      l: P.l / 1000,
      rest: P.halb / 1000,
      griffe: [0, t / 2000 - 0.0189, ZZ - 0.0389], // the clamps' handles: x (it moves with them), so far beside the middle, z
    };
    GGFZWEI.kanten(r.block, r.heb);
    r.liegt = { x: XT, y: YT, z: r.auflage, w: w / 1000, t: t / 1000, l: P.l / 1000 };
    r.ganz = netz(stueck(P, -w / 2, w / 2, -t / 2, t / 2, 0, P.l), M2, 'block');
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
    r.leim.userData.lose = true;
    L.add(r.leim);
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
        p = s
          ? v3((s * w) / 2000, (random() * P.l) / 1000, zf)
          : v3((random() - 0.5) * (w / 1000), i % 10 < 5 ? 0 : P.l / 1000, zf);
      if (tropft) {
        p.z += 0.0026 * lang;
        return { f, p, g: v3(0.7, 0.7, lang) };
      }
      return { f, p, g: s ? v3(0.45, 4 + 9 * random(), 0.4) : v3(4 + 7 * random(), 0.45, 0.4) };
    });
    r.rolle = FSTOFF.gruppe(FMBLOCK.rolle(), 'rolle');
    r.eimer = setz(FSTOFF.gruppe(FMBLOCK.eimer(), 'eimer'), XT - 0.8, YT + 0.22, 0);
    L.add(r.rolle, r.eimer);
    // ---- the saw ----
    const SG = saege();
    r.bett = SG.bett;
    r.kopf = SG.kopf;
    r.einheit = SG.einheit;
    for (const g of [r.bett, r.kopf, r.einheit]) GR.add(g);
    setz(r.bett, 0, 0, 0);
    // two long clamps from the far side of the block over the strut, and the board for the second half
    {
      const Z = FMBLOCK.zwinge(w / 1000 + 0.005);
      r.spUnten = viele(ausNetz(Z, 'zwinge'), 2);
      r.spOben = viele(ausNetz(Z, 'zwoben'), 2);
      SP.add(r.spUnten.G, r.spOben.G);
      r.unterlage = FSTOFF.gruppe(FMBLOCK.unterlage(0.62, BREIT, MS.brett), 'unterlage');
      r.klotz = FSTOFF.gruppe(FMBLOCK.klotz(w / 1000 - 0.03, t / 1000 - 0.03, KLOTZ), 'klotzholz');
      SP.add(r.unterlage, r.klotz);
    }
    r.scheibe = netz(stueck(P, -w / 2, w / 2, -t / 2, t / 2, 400, 400 + P.dicke), M2, 'scheibe');
    r.duenn = netz(stueck(P, -w / 2, w / 2, -t / 2, t / 2, P.l - 8, P.l), M2, 'schwarte');
    r.scheibe2 = netz(r.scheibe.geometry, M2, 'scheibe'); // (in the quick cuts the one before is still on its way)
    for (const m of [r.scheibe, r.scheibe2, r.duenn]) {
      const h = new THREE.Group();
      h.userData.noMerge = true;
      m.position.y = m === r.duenn ? -(P.l - 4) / 1000 : -(400 + P.dicke / 2) / 1000;
      h.add(m);
      m.userData.h = h;
      h.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [w / 1000, t / 1000, m === r.duenn ? 0.008 : P.dicke / 1000] }; // prettier-ignore
      SP.add(h);
    }
    // what one of them has in his hands at the carriage: the bar, the crank
    for (const [k, l] of [
      ['stange', 0.15],
      ['kurbel', 0.045],
      ['knopf', 0.03],
    ]) {
      const e = (r[k] = new THREE.Object3D()),
        v = k === 'stange' ? 0.09 : 0;
      ort(...(KSAEGE.GRIFF[k] || KSAEGE.GRIFF.kurbel), e.position);
      e.userData.ghBox = { c: v3(), a: [v3(0, 0, 1), v3(1, 0, 0), v3(0, 1, 0)], h: [l, 0.018, 0.018] };
      e.userData.pkt = Object.assign({ l: [0, 0, v], lokal: true, oben: true }, v ? { r: [0, 0, -v] } : {});
      r.kopf.add(e);
    }
    // (V39) a motor in place of the crank, with a display: a press of a button for every cut
    if (S.wege.saegen === 'mass') {
      const N = FNETZ.neu(),
        [x, y, z] = KSAEGE.GRIFF.kurbel;
      N.teil('motor').stoff('lack');
      N.quader(x - 0.055, x + 0.055, y - 0.075, y - 0.012, z - 0.1, z + 0.05, '#d9dcd8', { f: 0.006 });
      N.quader(x - 0.045, x + 0.045, y - 0.012, y - 0.009, z - 0.01, z + 0.04, '#15181a', { f: 0.001 });
      N.zyl('z', [x, y - 0.045, 0], 0.036, z + 0.05, z + 0.17, '#2f5f8c', { seg: 20, f: 0.004 });
      N.zyl('y', [x + 0.022, 0, z - 0.05], 0.011, y - 0.012, y - 0.004, '#2f9e5a', { seg: 14, f: 0.002 });
      N.zyl('y', [x - 0.022, 0, z - 0.05], 0.011, y - 0.012, y - 0.004, '#c2271f', { seg: 14, f: 0.002 });
      N.stoff('licht');
      for (let i = 0; i < 4; i++) N.quader(x - 0.034 + i * 0.018, x - 0.022 + i * 0.018, y - 0.009, y - 0.0085, z + 0.005, z + 0.027, '#6be38a', { f: 0 }); // prettier-ignore
      r.motor = FSTOFF.gruppe(N.fertig(), 'motor');
      r.kopf.add(r.motor);
    }
    // the kerf: dark behind the band, wood before it
    const dunkel = FSTOFF.mat('matt').clone();
    dunkel.vertexColors = false;
    dunkel.color.setHex(0x2b1c0f);
    r.fuge = netz(new THREE.BoxGeometry(1, 0.0022, (t + 0.6) / 1000), dunkel, 'fuge');
    const voll = dunkel.clone();
    voll.color.setRGB(...FBRETT.HOLZ[hell.holz].a.map(v => (v / 255) ** 2.2 * 0.8));
    r.voll = netz(new THREE.BoxGeometry(1, 0.0022, t / 1000), voll, 'voll');
    SP.add(r.fuge, r.voll);
    r.eigen = [r.leim.material, r.mPerle, dunkel, voll];
    r.xp = XP + w / 2000;
    SP.add(setz(FSTOFF.gruppe(FMBLOCK.bock(w / 1000, t / 1000, HP), 'bock'), r.xp, YP, 0));
    r.stapel = viele([[r.scheibe.geometry, M2]], P.scheiben);
    r.stapel.G.userData.lose = true;
    SP.add(r.stapel.G);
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
    r.bretter.G.userData.lose = true;
    r.kiste.add(r.bretter.G);
    const SC = FMBLOCK.schale();
    r.schale = new THREE.Group();
    r.schale.userData.noMerge = true;
    r.schale.add(FSTOFF.gruppe(SC, 'schale'), (r.wasser = FSTOFF.gruppe(SC, 'wasser')));
    r.kanister = FSTOFF.gruppe(FMBLOCK.kanister(), 'kanister');
    r.stapelK = setz(FSTOFF.gruppe(FMBLOCK.bock(B.l / 1000, B.b / 1000, HS), 'bock'), XK + XS, YK + YS, 0);
    r.F.rauch.add(r.kiste, r.schale, r.kanister, r.stapelK);
    // the one board one looks at
    r.brett = new THREE.Group();
    r.brett.userData.noMerge = r.brett.userData.lose = true;
    {
      const m = netz(r.brettG, r.mBrett, 'brett');
      m.position.y = -B.h / 2000;
      r.brett.add(m);
    }
    G.add(r.brett);
    // the bench: there the boards become what they are, and there they are oiled
    r.H = GGFWERK.bau(G, B, r, S.wege, { bank: r.F.bank, leim: r.F.leim, GR, L: S.A.schritte, plane: S.plane });
    r.H.tPlane = S.A.von.has('plane') ? von('plane') + S.A.von.get('plane').d : 0;
    r.bank = GGFWERK.brett(r.H);
    r.lappen = FSTOFF.gruppe(FMBLOCK.lappen(), 'lappen');
    r.dose = FSTOFF.gruppe(FMBLOCK.dose(), 'dose');
    r.F.bank.add(r.lappen, r.dose);
    // haze when the box is opened
    r.dunst = Array.from({ length: 12 }, (_, i) => {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: wolke(), transparent: true, opacity: 0, depthWrite: false })
      );
      m.userData.noMerge = true;
      m.userData.a = i * 2.4;
      r.eigen.push(m.material);
      r.F.rauch.add(m);
      return m;
    });
    r.griff = new THREE.Object3D();
    G.add(r.griff);
    // people at a machine of its own (V39), each at its place; the carts between them
    r.X = GGFSTAT.bau(GR, r, S, id => (id === 'hubtisch' ? { x: BUEHNE[0], y: BUEHNE[1], z: 0, az: 0 } : S.lage(S.wo.get(id)))); // prettier-ignore
    r.W = GGFWAGEN.bau(GR, { B, P, r, bretter: (n, zu) => GGFSTAT.bretter(r.X, n, zu) }, S);
    // V65: the board with the hooks
    r.schutz = GGFSCHUTZ.bau(GR, S.schutz, S.hoch);
    // … and what goes by hand between pile, trolley and machine
    S.woLiegt = woLiegt;
    S.brett = zu => GGFSTAT.einBrett(r.X, zu);
    r.L = Object.assign(GGFLADEN.bau(GR, { r, B, P, W: r.W, S }), { yp: YP, hp: HP });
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
  // ---------------------------------------------------------------- who plays, who rests ----------------------------------------------------------------
  const LEIM =
      /^(teilen|platten|leim-\d+|(ausrichten|auflegen|pressen|loesen)-u|ruhen|ausrichten|auflegen|pressen|trocknen|loesen|hobeln)$/,
    TEIL = { saegen: 'saege', rauch: 'rauch', oel: 'bank' },
    WERK = { tisch: 'bank', trommel: 'trommel', saege: 'kreis' };
  // what plays in a step: a scene of its own, a cart on its way, one of the film's own parts – or nothing, one only looks round
  const lebt = s =>
    s.schutzt ? 'schutz' : s.laden ? 'laden' : s.szene ? 'szene' : s.fahrt ? 'fahrt' : s.id === 'ueberblick' || s.id === 'feierabend' ? '' : LEIM.test(s.id) ? 'leim' : TEIL[s.kap] || WERK[s.wo] || ''; // prettier-ignore
  // the film's own parts: what of them is seen (r), where it stands
  const DINGE = {
    leim: r => r.F.leim,
    saege: r => r.saegeplatz,
    bank: r => r.F.bank,
    rauch: r => r.F.rauch,
    trommel: r => r.H.st.trommel,
    kreis: r => r.H.st.saege,
  };
  // everything that has a place, in the order of the film: place → [{ key, von, bis: steps, szene }]. (The lifting table waits beside the mill while that goes on having its own picture)
  function plaetze(A) {
    const E = new Map();
    for (const [i, s] of A.schritte.entries()) {
      const k = lebt(s);
      if (!k || /^(fahrt|schutz|laden)$/.test(k)) continue;
      const id = s.szene === 'hubtisch' ? 'hub' : k === 'szene' ? s.ort : k === 'saege' ? 'saege' : s.ort || k,
        key = s.szene || k,
        L = E.get(id) || (E.set(id, []), E.get(id)),
        q = L[L.length - 1];
      if (q && q.key === key) q.bis = i;
      else L.push({ key, von: i, bis: i, s, szene: !!s.szene });
    }
    return E;
  }
  // a part of the film that rests: before its first step, or after its last
  function stand(k) {
    if (k === 'bank') return 'ruhe';
    const L = S.A.schritte.filter(s => lebt(s) === k);
    if (k === 'kreis') return 'nach ' + L.filter(s => s.t0 + s.d <= S.t + 1e-6).length;
    if (k === 'trommel') return S.plane && S.t < R.H.tPlane ? 'plane' : 'ruhe';
    return L.length && S.t >= L[0].t0 + 1e-6 ? 'nach' : 'vor';
  }
  // a still picture of it as it is now, if there is none yet → its key
  function filmbild(id, k) {
    const key = `${k} ${stand(k)}`;
    if (GGFHALLE.hat(S.halle, id, key)) return key;
    const g = DINGE[k](R);
    if (k === 'leim') leimStelle();
    else if (k === 'saege') saegeStelle();
    else if (k === 'rauch') kisteStelle();
    else GGFWERK.ruht(R.H, S);
    ruheDinge(false);
    g.visible = true;
    GGFHALLE.bild(S.halle, id, key, [g], { holz: k === 'saege' });
    g.visible = false;
    return key;
  }
  // … and of a scene: as it begins, or as its last step leaves it. Not in its picture: a cart that goes along with the wood (the panels' cart once it has left, the one at the press – that is
  // the lifting cart of the trips) and the drying rack, one and the same in all scenes that push it: it has pictures of its own
  const FAHRBAR = { plattenwagen: (Z, nach) => nach && Z.d.wagen, rahmenpresse: Z => Z.d.wagen },
    REGAL = { nebel: Z => Z.d.wagen, schrank: Z => Z.d.fahrt };
  function szenenbild(id, e, nach) {
    const key = e.key + (nach ? ' nach' : '');
    if (GGFHALLE.hat(S.halle, id, key)) return key;
    const pr = R.pr;
    if (id === 'hub' && !S.nah) R.pr = { art: 'zwingen' }; // (then a table like today's stands before the rails)
    GGFSTAT.erst(R.X, nach ? S.A.schritte[e.bis] : e.s, S, nach ? 1 : 0, Z => {
      const platten = id === 'platten',
        rollt = FAHRBAR[e.key] && FAHRBAR[e.key](Z, nach),
        regal = REGAL[e.key] ? REGAL[e.key](Z) : Z.d.regal, // (a scene says it itself)
        alles = platten && !nach; // the panels wait on their pallet or their cart until somebody takes them
      if (platten && Z.d.wagen) Z.d.wagen.userData.lose = false;
      if (rollt) rollt.userData.lose = true;
      if (regal) {
        regal.userData.lose = false;
        GGFHALLE.bild(S.halle, 'regal', key, [regal]);
        regal.userData.lose = true;
        if (!S.regal.includes(e)) S.regal.push(e);
      }
      // (of the scene „hubtisch“ only the lifting table: table and block are the film's)
      GGFHALLE.bild(S.halle, id, key, id === 'hub' ? [Z.d.hub, Z.d.zu.G, Z.d.zo.G] : [Z.G], { holz: alles });
    });
    R.pr = pr;
    return key;
  }
  // the drying rack stands where it was needed last; it goes on to its next place as soon as somebody sets out for there
  function regal(i, spielt) {
    const L = S.regal.sort((a, b) => a.von - b.von);
    if (!L.length) return;
    const e = L.findLast(q => i >= q.von - ((S.A.schritte[q.von - 1] || {}).fahrt ? 1 : 0)) || L[0],
      nach = e.bis < i;
    if (spielt && e.von <= i && !nach) return GGFHALLE.zeig(S.halle, 'regal', null);
    GGFHALLE.zeig(S.halle, 'regal', szenenbild(e.s.ort, e, nach));
  }
  // Another step: who plays gets up, what rests is a still picture. Not from picture to picture
  function wechsel(s) {
    const r = R,
      k = lebt(s),
      i = W.i;
    r.schritt = s;
    r.spielt = k;
    S.zwei = S.saege = S.teilt = S.key = null;
    S.saegt = S.wischt = false;
    S.oel = 0;
    if (k !== 'szene') GGFSTAT.ruht(r.X);
    if (k !== 'laden') GGFLADEN.ruht(r.L);
    if (r.H.s) GGFWERK.ruht(r.H, S);
    GGFWERK.strom(r.H, null, false);
    r.RA = r.F[k] || r.film;
    for (const q of [r.griff, r.brett]) if (q.parent !== r.RA) r.RA.add(q);
    r.brett.visible = false;
    for (const q in DINGE) DINGE[q](r).visible = false;
    for (const [id, L] of S.E) {
      // (V65: only the one that plays: the bench was gone while somebody worked at the table saw between two visits to it)
      const hier = L.some(e => e.von <= i && e.bis >= i && e.key === (s.szene || k));
      if (hier) {
        GGFHALLE.zeig(S.halle, id, null);
        continue;
      }
      const e = L.find(q => q.von > i) || L[L.length - 1],
        nach = e.bis < i && e.key !== 'rahmenpresse'; // (its timbers lay on the block: at their place again)
      GGFHALLE.zeig(S.halle, id, e.szene ? szenenbild(id, e, nach) : filmbild(id, e.key));
    }
    regal(i, k && k !== 'fahrt');
    // the little table with the glue, the empty rack: put aside to the left as soon as the last panel lies, else they would stand in the way of the block
    const g = S.E.get('leim') && S.E.get('leim').find(e => e.key === 'leimgeraet');
    if (g && g.bis < i && !GGFHALLE.hat(S.halle, 'leim weg', 'steht'))
      GGFSTAT.erst(r.X, S.A.schritte[g.bis], S, 1, Z => GGFHALLE.bild(S.halle, 'leim weg', 'steht', [Z.G], { teile: S.weg })); // prettier-ignore
    GGFHALLE.zeig(S.halle, 'leim weg', g && g.bis < i ? 'steht' : null);
    // (the block goes round the gluing table and into the mill: while the lifting table plays it shows its own table)
    const hub = s.szene === 'hubtisch';
    if (hub) GGFHALLE.zeig(S.halle, S.nah ? 'leim' : 'vortisch', null);
    else if (!S.nah) GGFHALLE.zeig(S.halle, 'vortisch', 'steht');
    // the lifting table of that scene is the one that brings the block: it is there once it has come
    if (S.E.has('hub') && !S.nah && !hub && i < S.E.get('hub')[0].von) GGFHALLE.zeig(S.halle, 'hub', null);
    for (const q in DINGE) DINGE[q](r).visible = q === k;
    // (V65: the pile at the mill gets smaller while the trolley is loaded: its place is alive, too)
    if (k === 'laden' && s.laden.art === 'stapel') {
      GGFHALLE.zeig(S.halle, 'saege', null);
      r.saegeplatz.visible = true;
    }
    // the block hangs in the frame it lies in
    const BF = k === 'leim' ? r.F.leim : r.saegeplatz;
    if (r.block.parent !== BF) BF.add(r.block);
    if (k !== 'saege') saegeStelle(); // (the mill itself: its head parked, or where the last cut has left it)
    ruheDinge(k === 'bank' && s.kap === 'oel');
    wagen(i);
    GGFSCHUTZ.zeig(r.schutz, s.schutz);
    ANHAT = '';
    r.G.updateMatrixWorld(true);
    K.neu = true;
  }
  // small things that lie about where they are not needed just now
  function ruheDinge(oelt) {
    const r = R,
      T = r.bank;
    if (oelt) setz(r.dose, T.x - 0.4, T.y - 0.04, T.z);
    else {
      setz(r.dose, T.x - 0.76, T.y - 0.1, 0);
      setz(r.lappen, T.x - 0.75, T.y + 0.09, 0.004);
    }
  }
  // The carts nobody pushes. The trolley for the boards waits at the mill, then where its last trip has ended, with the boards that wait for their turn. The other two have a corner of their
  // own (plan.park) as long as nobody needs them
  function wagen(i) {
    R.engWagen = [];
    GGFWAGEN.ruht(R.W);
    const S0 = S.A.schritte,
      park = S.halle.plan.park || {},
      steht = (was, o, n, zu, mit) =>
        o ? GGFWAGEN.steht(R.W, o, { was, zu, n, mit }, S.hoch) : (R.W.W[was].G.visible = false);
    for (const was of ['platten', 'block', 'bretter']) {
      const L = S0.map((s, j) => (s.fahrt && s.fahrt.was === was ? j : -1)).filter(j => j >= 0),
        j = L.findLast(q => q <= i),
        f = j === undefined ? null : S0[j].fahrt;
      if (j === i) continue; // (on its way)
      // (nobody has one where the panels or the block are carried)
      if (!L.length) steht(was, null);
      // (until it leaves it belongs to the first scene, there they load it)
      else if (was === 'platten') steht(was, f && (park.platten || f.nach), 0);
      else if (was === 'bretter')
        // (packed boxes stand on it flat: its rods are taken out for them)
        steht(was, f ? f.nach : S0[L[0]].fahrt.von, f ? max(0, f.n - anDerMaschine(S0[i], f.n)) : 0, S0[i].szene === 'arm_packen' ? 'fein' : f ? f.zu : 'roh', f && f.mit ? f.mit - (S0[i].szene === 'streifenkleben' ? S.A.P.teil.je : 0) : 0); // prettier-ignore
      // (it waits before the table at the rails, there it brings the block; the scenes „rahmenpresse“ and „hubtisch“ have it themselves)
      else if (!f) steht(was, S0[i].szene !== 'rahmenpresse' && S.halle.plan.ort.vortisch.wagen, 0);
      else steht(was, !S.E.has('hub') && (park.block || S.abseits), 0);
    }
  }
  // so many boards are at the machine
  const ALLE = /^(spruehen|nebel|grossekiste|schrank|lohn|arm_\w+|oelregal|tauchbad)$/;
  const anDerMaschine = (s, n) => (s.schutzt || s.laden || s.szene === 'streifenkleben' ? 0 : ALLE.test(s.szene || '') || s.serie ? n : s.kap === 'rauch' ? min(n, R.nk) : s.szene === 'laser' && S.wege.gravur === 'vier' ? 4 : s.szene === 'packen' ? 2 : 1); // prettier-ignore
  // ---------------------------------------------------------------- how far a step is through ----------------------------------------------------------------
  // 0 before it, 1 after it
  const nach = id => {
    const s = S.A.von.get(id);
    if (s) return clamp((S.t - s.t0) / s.d, 0, 1);
    const q = S.A.fuer.get(id); // (a scene shows it: done when that is over)
    return q && S.t >= q.t0 + q.d - 1e-6 ? 1 : 0;
  };
  const WP = {},
    ORTE = { XT, YT, XK, YK };
  const p1 = v3(),
    p2 = v3(),
    p3 = v3(),
    _q = new THREE.Quaternion();
  // V65: where the board of a step lies at its moment u, and where the two stand – seen from the saw, for whoever brings it (gg/gg_fertigung_laden.js)
  const _mw = new THREE.Matrix4(),
    _eu = new THREE.Euler();
  const R9 = 180 / PI,
    // people given in the frame F, in the frame of the saw
    inG = (F, W9) =>
      [0, 1].map(i => {
        const w = W9 && W9[i];
        if (!w) return null;
        const a = (w.az * PI) / 180,
          v = rein(F, ort(w.x, w.y, 0, v3())),
          z = rein(F, ort(w.x + sin(a), w.y + cos(a), 0, v3()));
        return [v.x, -v.z, w.az == null ? 0 : Math.atan2(z.x - v.x, v.z - z.z) * R9];
      });
  function woLiegt(s, u) {
    let L = null;
    const nimm = (o, F, W9) => {
      if (!o || !W9) return;
      R.G.updateWorldMatrix(true, false);
      o.updateWorldMatrix(true, false);
      _mw.copy(R.G.matrixWorld).invert().multiply(o.matrixWorld).decompose(p1, _q, p2);
      _eu.setFromQuaternion(_q, 'YXZ');
      const P = [p1.x, -p1.z, p1.y, -_eu.y * R9, _eu.x * R9, _eu.z * R9],
        leute = inG(F, W9);
      // (hat: he has it in his hands at that moment, it does not lie on anything)
      if (leute.some(Boolean)) L = { P, leute, hat: [0, 1].map(i => !!W9[i] && (!!W9[i].e || (!!W9[i].l && !!W9[i].r))) }; // prettier-ignore
    };
    if (s.szene) {
      const b = o => o && (o.isObject3D ? o : o.g);
      GGFSTAT.erst(R.X, s, S, u, (Z, o) => nimm(b(Z.d.brett), Z.G, o && o.leute));
    } else if (s.kap === 'oel') {
      // (at the table where it is rubbed with oil it is this film's own board)
      const vor = [W.s, W.u, S.t, S.kam, S.oel, R.RA],
        F = R.F.bank || R.film,
        bei = R.brett.parent;
      [W.s, W.u, S.t, S.kam, R.RA] = [s, u, s.t0 + u * s.d, 'auto', F];
      F.add(R.brett);
      if (brettStelle()) {
        R.G.updateMatrixWorld(true);
        nimm(R.brett, F, GGFHEUTE.leute(R, S, W, ORTE));
      }
      if (bei) bei.add(R.brett);
      [W.s, W.u, S.t, S.kam, S.oel, R.RA] = vor;
    } else {
      // (nah: seen with his own eyes he would not be there)
      const nah = S.nah;
      S.nah = false;
      GGFWERK.stelle(R.H, s, u, S);
      nimm(R.H.brett, R.H.st[R.H.o.wo], GGFWERK.leute(R.H, S));
      GGFWERK.ruht(R.H, S);
      S.nah = nah;
    }
    return L;
  }
  // V65: where the two stand at the moment u of a step (0, 1), whatever plays then → [[x, y, heading] | null, …] in the frame of the saw; null: it does without him
  const VON2 = [
    [0.04, 0.68, 180],
    [0, -0.72, 0],
  ]; // before and behind the gluing table
  function werSteht(s, u) {
    const t0 = S.t,
      k = lebt(s),
      nur = L => inG(R.G, L);
    R.G.updateWorldMatrix(true, false);
    if (k === 'szene') {
      let L = [null, null];
      GGFSTAT.erst(R.X, s, S, u, (Z, o) => (L = inG(Z.G, o && o.leute)));
      return L;
    }
    if (k === 'fahrt') {
      GGFWAGEN.stelle(R.W, s.fahrt, u);
      R.G.updateMatrixWorld(true);
      const L = inG(R.W.F, [R.W.ich, null]);
      GGFWAGEN.ruht(R.W);
      return L;
    }
    if (k === 'laden') {
      GGFLADEN.stelle(R.L, s, u);
      const L = nur(R.L.leute);
      GGFLADEN.ruht(R.L);
      return L;
    }
    if (k === 'schutz') return [0, 1].map(i => (s.schutzt.wer[i] ? amHaken(i) : null));
    if (k === 'leim') {
      // (four hours: they go, gg/gg_fertigung_heute.js)
      const v = s.id === 'trocknen' ? clamp((u - 0.04) / 0.5, 0, 1) : 0;
      if (v >= 1) return [null, null];
      return inG(R.F.leim, VON2.map(([x, y, az], i) => ({ x: XT + x + (i ? 2.3 * teil(v, 0.12, 1) : 2.4 * v), y: YT + y + (i ? -0.3 * v : 0.75 * teil(v, 0, 0.35)), az }))); // prettier-ignore
    }
    if (k === 'rauch') return s.id === 'nacht' ? [null, null] : inG(R.F.rauch, [{ x: XK, y: YK + R.K.d / 2 + 0.34, az: 180 }, null]); // prettier-ignore
    if (k === 'bank' && s.kap === 'oel') return inG(R.F.bank, [{ x: R.bank.x + 0.02, y: R.bank.y + 0.57, az: 180 }, null]); // prettier-ignore
    if (k === 'saege') {
      // (the other one stands by at the back of the table while he planes)
      if (s.id === 'hobeln') return inG(R.F.leim, [{ x: XT + 0.3, y: YT + 0.66, az: 180 }, { x: XT, y: YT - 0.95, az: 0 }]); // prettier-ignore
      S.t = s.t0 + u * s.d;
      const [weg, h] = gangJetzt(),
        Z = FHEBEN.ZEIT[weg];
      S.t = t0;
      if (h >= 0 && h < Z.fort - 0.05 && s.schnitt === undefined && !/^(gerade|tief|stapel|klotz)$/.test(s.id)) return nur([0, 1].map(i => FHEBEN.wer(weg, i, h, R.heb))); // prettier-ignore
      const Q = {
        park: R.park || 0.6,
        ende: R.ende || -0.6,
        xK: 0,
        xb: R.xb,
        stapel: [R.xp, -0.8],
        u: 0,
        los: 0,
        weg: 1,
      };
      return nur([{ x: 0.17 + FHEBEN.STEHT.hinten + (Q.park + Q.ende) / 2, y: FHEBEN.STEHT.neben, az: 270 }, FHEBEN.saegt(1, Q, {})]); // prettier-ignore
    }
    if (!R.H.st || !k) return [null, null];
    const nah = S.nah;
    S.nah = false;
    GGFWERK.stelle(R.H, s, u, S);
    const L = inG(R.H.st[R.H.o.wo], GGFWERK.leute(R.H, S));
    GGFWERK.ruht(R.H, S);
    S.nah = nah;
    return L;
  }
  // before his own hooks
  function amHaken(i) {
    const q = S.schutz;
    if (!q) return null;
    const a = (q.az * PI) / 180,
      [x, y] = FSCHUTZ.STEH(i);
    return [q.x + x * cos(a) + y * sin(a), q.y - x * sin(a) + y * cos(a), q.az + 180];
  }
  // Whoever a step does without: his ways in and out, reckoned once the machines stand (fert/fert_kommen.js). Nobody walks into the trolley or the other one: then he sets off later
  function gehwege(D) {
    const A = S.A,
      plan = S.halle.plan,
      SCH = A.schritte,
      // (from where the trolley waits at the mill: there is room, he himself stands too close to his table to begin a way)
      aussen = GGFHALLE.draussen(S.halle.P, plan, plan.ort.saege.wagen),
      F9 = new Map(),
      // a trip as it goes on: where he is, five times a second
      fahrt = s => {
        if (F9.has(s)) return F9.get(s);
        const L = [],
          n = Math.ceil(s.d / 0.2);
        for (let i = 0; i <= n; i++) L.push(werSteht(s, i / n)[0]);
        F9.set(s, L);
        return L;
      };
    // what stands there, the carts where they wait just then as well
    const R0 = FHALLE.hindernisse(plan),
      karren = i =>
        ['bretter', 'block'].flatMap(was => {
          const f = s => s.fahrt && s.fahrt.was === was,
            v = SCH.slice(0, i).findLast(f),
            n = SCH.slice(i).find(f),
            q = f(SCH[i]) ? null : v ? v.fahrt.nach : n && n.fahrt.von;
          return q ? [[q.x - 0.42, q.x + 0.42, q.y - 0.42, q.y + 0.42, 0.9]] : [];
        });
    let k = 0;
    S.steht = D;
    S.aussen = aussen;
    S.gang = FKOMMEN.gaenge(A, {
      ...aussen,
      wo: (i, p, u) => D[i][p][u],
      weg: (a, b, i, k) => (k ? FHALLE.zuFuss(plan, a, b) : FLADEN.weg([...R0, ...karren(i)], a, b, 0.3)),
      brett: amHaken,
      hat: (i, p) => SCH[i].schutz && SCH[i].schutz[p],
      bleibt: [true, false],
      fort: (i, p) => D[i][p].fort,
      frei(p, t, x, y) {
        while (k > 0 && SCH[k].t0 > t) k--;
        while (k < SCH.length - 1 && SCH[k].t0 + SCH[k].d <= t) k++;
        const s = SCH[k],
          fern = (q, r) => !q || Math.hypot(q[0] - x, q[1] - y) > r;
        if (s.fahrt) {
          const L = fahrt(s),
            q = L[min(L.length - 1, Math.round((t - s.t0) / 0.2))];
          if (!q) return true;
          if (s.fahrt.was === 'arm') return fern(q, 0.6) && fern(FKOMMEN.vor(q, 0.45), 0.6); // (panels on his arms)
          // (the trolley before him, as wide and as long as it is)
          const m = FKOMMEN.vor(q, 0.99),
            a = (q[2] * PI) / 180,
            [dx, dy] = [x - m[0], y - m[1]],
            [quer, vorn] = [abs(dx * cos(a) - dy * sin(a)), abs(dx * sin(a) + dy * cos(a))];
          return fern(q, 0.5) && !(quer < 0.45 && vorn < 0.7);
        }
        return fern(D[k][1 - p][0], 0.5) && fern(D[k][1 - p][1], 0.5);
      },
    });
    for (const [p, L] of S.gang.entries())
      for (const w of L) {
        const i = SCH.findLastIndex(s => s.t0 < w.t0 + 1e-6);
        w.an = i > 0 && SCH[i - 1].schutz ? SCH[i - 1].schutz[p] : null; // (what he still has on until he passes the hooks)
      }
  }
  // the one or the other between two pieces of work, now
  const GEHER = [{}, {}];
  function unterwegs(i) {
    if (!S.gang || !R || !S.an || S.ruht || S.kam === 'augen') return null;
    if (S.vorn && S.vorn[i] === W.i) return null;
    // (no way to go, and this very moment has no work for him: he stands where the step has him before or after)
    const h = S.steht[W.i][i][W.u > 0.5 ? 1 : 0],
      q = FKOMMEN.lage(S.gang[i], S.t) || (h && { x: h[0], y: h[1], az: h[2] });
    if (!q) return null;
    const a = ((q.az || 0) * PI) / 180;
    return Object.assign(GEHER[i], { G: R.G, x: q.x, y: q.y, z: S.hoch(q.x, q.y), az: q.az, an: q.geht ? null : [q.x + 2 * sin(a), q.y + 2 * cos(a), 1.2] }); // prettier-ignore
  }
  // which way the two are on, and for how many seconds: with the whole block, or with its rest
  const gangJetzt = () => (S.t < R.tHeraus ? ['block', S.t - R.tHeben] : ['rest', S.t - R.tHeraus]);
  function stelle() {
    const s = W.s;
    S.traegt = null;
    const neu = R.schritt !== s;
    if (neu) wechsel(s);
    const k = R.spielt;
    if (k === 'szene') GGFSTAT.stelle(R.X, s, W.u, S);
    else if (k === 'fahrt') GGFWAGEN.stelle(R.W, s.fahrt, W.u);
    else if (k === 'schutz') GGFSCHUTZ.stelle(R.schutz, s, W.u);
    else if (k === 'laden') {
      GGFLADEN.stelle(R.L, s, W.u);
      saegeStelle();
    } else if (k === 'leim') leimStelle();
    else if (k === 'saege') saegeStelle();
    else if (k === 'rauch') {
      kisteStelle();
      R.brett.visible = brettStelle();
    } else if (k === 'bank' && s.kap === 'oel') R.brett.visible = brettStelle();
    else if (k) GGFWERK.stelle(R.H, s, W.u, S);
    if (k === 'saege' || s.id === 'hobeln') GGFWERK.strom(R.H, s, !!S.lauf);
    if (neu && S.offen) schattenUm();
  }
  // ---- the gluing table: panel upon panel, the press, the block that comes out of it ----
  function leimStelle() {
    const r = R,
      P = r.P,
      { w, t } = P,
      s = W.s,
      u = W.u,
      zwo = nach('pressen'),
      los = nach('loesen'),
      // V58: the first half of a high block, in the clamps by itself for an hour
      hf = P.haelften && S.A.von.get('leim-' + P.haelften),
      unten = !!hf && S.t < hf.t0,
      weg1 = unten ? nach('loesen-u') : 0,
      nachU = id => (id === 'loesen' ? min(1, weg1 / GGFHEUTE.LOS) : nach(id + '-u')),
      halb = t / 2000,
      liegtZ = r.auflage + halb, // the middle of the lying block over the ground
      fest = zwo > 0.999;
    for (const [i, h] of r.platten.entries()) {
      const id = i ? 'leim-' + i : 'platten',
        k = i ? teil(nach(id), 0.5, 1) : teil(nach(id), 0.45, 0.95);
      h.visible = !fest;
      if (fest) continue;
      // (its own frame is that of the block: shifted so that it lies where it is) Off the stand, with him who turns round behind the table, down into the corner
      const im = i * 0.018 - halb,
        k1 = i ? clamp((nach(id) - 0.5) / 0.5, 0, 1) : clamp((nach(id) - 0.45) / 0.5, 0, 1),
        w1 = GGFHEUTE.platte(k1, WP),
        rein = 0.022 * (1 - teil(k1, 0.88, 1)) * (k1 > 0.02 ? 1 : 0),
        lz = mix(mix(GGFPRESSE.HV + (P.platten - 1 - i) * 0.018 - im, r.auflage + r.halt + 0.05 - im, w1.auf), liegtZ, w1.ab); // prettier-ignore
      _q.setFromAxisAngle(HOCH, w1.phi);
      p3.set(P.l / 2000, 0, 0).applyQuaternion(_q);
      ort(XT + w1.x + rein, YT + w1.y + rein, lz, h.position).add(p3);
      h.quaternion.copy(_q).multiply(LIEGT);
      if (k > 0.01 && k < 0.99 && i < 4 && S.kam === 'augen') {
        S.traegt = r.griff;
        r.griff.position.set(XT, h.position.y + (i * 18 + 9) / 1000 - halb, h.position.z);
        r.griff.quaternion.copy(AUFRECHT);
        S.mass = { l: 0.4, b: w / 2000, m: 0.009, u: k };
      }
    }
    S.teilt = GGFTEIL.stelle(r.teil, r, s.id === 'teilen' ? u : null);
    // glue: the roller goes over the panel, white behind it
    const li = s.id.startsWith('leim-') ? s.i : 0,
      ro = li ? clamp(u / 0.46, 0, 1) : 0;
    r.leim.visible = li > 0 && u < 0.98;
    if (li) {
      const z = r.auflage + li * 0.018 + 0.0006,
        l = (P.l / 1000) * glatt(ro * 1.02);
      r.leim.scale.set(max(0.001, l), 1, (w / 1000) * 0.985);
      ort(XT + P.l / 2000 - l / 2, YT, z, r.leim.position);
      const quer = (w / 2000 - 0.07) * sin(ro * PI * 5);
      ort(XT + P.l / 2000 - l, YT + quer, z, r.rolle.position);
      r.rolle.rotation.set(0, PI / 2 + 0.25 * cos(ro * PI * 5), 0, 'YXZ');
      // (lifted off while the next panel comes)
      const hoch1 =
        teil(u, 0.46, 0.56) * (1 - teil(u, 0.94, 1) * (li < P.platten - 1 ? 0 : 1)) +
        (li > 1 ? 1 - teil(u, 0, 0.07) : 0);
      if (hoch1 > 0) {
        r.rolle.position.lerp(ort(XT - 0.2, YT + 0.44, z + 0.27, p1), min(1, hoch1));
        r.rolle.rotation.x = -0.5 * min(1, hoch1);
      }
    } else {
      setz(r.rolle, XT - 0.8, YT + 0.22, 0.2);
      r.rolle.rotation.set(0, PI / 2, 0, 'YXZ');
    }
    GGFPRESSE.stelle(r.pr, S, unten ? nachU : nach, r.griff, unten ? P.haelften : P.platten, unten && weg1 > GGFHEUTE.LOS ? max(0.001, teil(weg1, GGFHEUTE.LOS + 0.03, 0.97)) : 0); // prettier-ignore
    if (r.pr.tausch > 0) GGFHEUTE.ecke(r.pr, r.pr.tausch);
    r.oben = r.pr.oben;
    // glue comes out of the joints while they are drawn tight, and is scraped off before the saw
    const aus = unten ? teil(nachU('pressen'), 0.12, 0.95) * (1 - teil(nachU('loesen'), 0.6, 1)) : teil(zwo, 0.12, 0.95) * (1 - teil(los, 0.6, 1)); // prettier-ignore
    r.perlen.G.visible = aus > 0.01;
    if (r.perlen.G.visible) {
      for (const [i, e] of r.perlOrt.entries())
        r.perlen.setz(i, e.p, AUFRECHT, p2.copy(e.g).multiplyScalar(!hf || e.f < P.haelften === unten ? max(0.001, aus) : 0.001)); // prettier-ignore
      r.perlen.zahl(420);
    }
    r.block.visible = r.spielt === 'leim';
    r.ganz.visible = fest;
    hoch(r.ganz, P.l);
    if (!fest && aus <= 0.01) return;
    ort(XT, YT, liegtZ, p1);
    _q.copy(LIEGT);
    const hz = GGFWERK.hobeln(r.H, nach('hobeln'), r.liegt, _q);
    if (hz !== null) p1.y = hz;
    r.block.quaternion.copy(_q);
    r.block.position.copy(p1).add(p2.set(0, -P.l / 2000, 0).applyQuaternion(_q));
  }
  // ---- the mill, the block in it, its blanks ----
  function saegeStelle() {
    const r = R,
      P = r.P,
      { w, t } = P,
      s = W.s,
      u = W.u,
      halb = t / 2000,
      da = r.spielt === 'saege', // else: how it was left
      [weg2, hs] = gangJetzt(),
      ku = P.klotz ? nach('klotz') : 0,
      vorher = S.t < r.tEins;
    // ---- the block: from the table between the rails, later its rest out of them and onto the board ----
    if (r.spielt !== 'leim') {
      const L = FHEBEN.block(weg2, max(0, hs), r.heb);
      r.block.visible = r.ganz.visible = da || !vorher;
      r.perlen.G.visible = false;
      ort(...L.p, p1);
      _q.copy(LIEGT).slerp(ROLLT, L.roll).slerp(AUFRECHT, L.kipp);
      r.block.quaternion.copy(_q);
      r.block.position.copy(p1).add(p2.set(0, -L.h / 2, 0).applyQuaternion(_q));
      // the last of it: up, the wooden block under it, down again
      if (ku > 0)
        r.block.position.y += KLOTZ * teil(ku, 0.16, 0.34) + 0.24 * (teil(ku, 0.16, 0.36) - teil(ku, 0.62, 0.78));
    }
    r.klotz.visible = ku > 0.2;
    if (r.klotz.visible) {
      const kk = teil(ku, 0.26, 0.6);
      ort(r.xb + 0.16, 0.78, 0.56, p1);
      ort(r.xb, 0, 0.5, p2);
      p1.lerp(p2, kk).y = mix(p1.y, ZB, teil(ku, 0.5, 0.66));
      r.klotz.position.copy(p1);
      if (kk > 0.02 && ku < 0.66) {
        S.traegt = r.klotz;
        S.mass = { l: w / 2000 - 0.02, b: t / 2000 - 0.02, m: KLOTZ, u: kk };
      }
    }
    // ---- the board between the rails: until it is needed it leans at the stand ----
    const bu = nach('brett'),
      bk = teil(bu, 0.06, 0.7);
    if (bu > 0.03) {
      bogen(ort(-0.36, 0.62, 0.42, p1), ort(INNEN + 0.365, 0, KSAEGE.AUF, p2), bk, 0.2, r.unterlage.position);
      r.unterlage.rotation.set(0.5 * (1 - bk), 0, 0);
      if (bk > 0.01 && bk < 0.99) {
        S.traegt = r.unterlage;
        S.mass = { l: 0.31, b: BREIT / 2, m: MS.brett / 2, u: bk };
      }
    } else {
      setz(r.unterlage, r.xp + w / 2000 + 0.34, YP - 0.1, 0.225);
      r.unterlage.rotation.set(-1.25, 0, 0);
    }
    // ---- the two clamps: on the ground before the table, over the strut, drawn tight ----
    {
      const an = FHEBEN.zwingen(weg2, hs),
        zu = min(FHEBEN.fest(weg2, hs), 1 - teil(ku, 0.02, 0.14) + teil(ku, 0.82, 0.97)),
        leer = teil(ku, 0.17, 0.27) - teil(ku, 0.68, 0.8), // (nothing between them: they lie on the board)
        lang = w / 1000 + 0.005,
        dort = S.E.has('hub') && vorher; // (they hang on the lifting table until then)
      r.spUnten.G.visible = r.spOben.G.visible = !dort;
      r.heb.griffe[0] = AUSSEN - 0.1825 - 0.05 * (1 - zu);
      for (const [i, v] of [
        [0, 1],
        [1, -1],
      ]) {
        ort(-1.98 + 0.1 * i, -(lang + 0.18) / 2, 0.018, p1);
        ort(-1.15, v * 0.62, 0.7, p3);
        ort(INNEN + w / 1000, v * (t / 2000 + 0.02), ZZ - 0.042 * leer, p2);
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
    const k = da ? s.schnitt : undefined,
      hb = w / 2000,
      // so many are off already
      ab = vorher
        ? -1
        : k !== undefined
          ? k - 1
          : S.t < r.tZwei
            ? P.n1
            : S.t < r.tDrei + S.A.dKlotz
              ? P.n2
              : P.scheiben,
      Hoehe = i => P.l - P.oben - i * P.hub, // what is left of the block under cut i
      fuss = i => (i > P.n2 ? ZB + KLOTZ : i > P.n1 ? ZB : 0),
      zBand = i => fuss(i) + (Hoehe(i) + 1) / 1000,
      PARK = MODSAEGE.masse(SAG).ruhe,
      SCHLUSS = AUSSEN - 0.025,
      vH = (PARK - r.xb - hb - 0.03) / (PARK - SCHLUSS), // where the band is just before the wood, and just behind it
      vB = (PARK - INNEN + 0.008) / (PARK - SCHLUSS);
    let xK = PARK,
      zK = ZH,
      vor = 0;
    if (k !== undefined) {
      // down to the next cut, then along the rails
      FHEBEN.fahrt(u, { park: PARK, ende: SCHLUSS, vH, vB }, FA);
      vor = FA.vor;
      zK = mix(
        k && k !== P.n1 + 1 ? (k === P.n2 + 1 ? zBand(k) + 0.05 : zBand(k - 1)) : ZH,
        zBand(k),
        teil(u, 0, 0.13)
      );
      xK = FA.x;
    } else if (da && s.id === 'tief') {
      // the last centimetre down to its lowest place, then up again as far as it goes
      zK = mix(mix(zBand(P.n1), MS.ok + MS.tief, teil(u, 0.04, 0.24)), ZH, teil(u, 0.36, 0.94));
    } else if (da && s.id === 'klotz') zK = mix(zBand(P.n2), zBand(P.n2 + 1) + 0.05, teil(u, 0.02, 0.24));
    else if (ab === P.scheiben) zK = mix(zBand(P.scheiben), ZH, nach('stapel') ? teil(nach('stapel'), 0.05, 0.5) : 0);
    setz(r.kopf, xK, 0, 0);
    setz(r.einheit, xK, 0, zK);
    S.saegt = k !== undefined && u < 0.58 && xK < r.xb + hb && xK > r.xb - hb - 0.01;
    if (r.spielt !== 'leim') hoch(r.ganz, vorher ? P.l : Hoehe(k ?? ab));
    // the slice over the kerf, then off to the pile; in the quick cuts the next one begins meanwhile
    const F = k !== undefined ? FHEBEN.wege(S.A.schritte, W.i, u, FA) : null,
      weg = F ? F.weg : 0,
      wegVor = F ? F.vor : 1,
      SL = r.scheibe.userData.h,
      SV = r.scheibe2.userData.h,
      DU = r.duenn.userData.h;
    SL.visible = k > 0;
    DU.visible = !vorher;
    if (!vorher) {
      const du = k === 0 ? weg : 1;
      bogen(ort(r.xb, 0, (P.l - 4) / 1000, p1), ort(-0.62, -1.68, 0.012, p2), du, 0.14, DU.position);
      DU.rotation.set(0.5 * sin(PI * du), 0.4 * du, 0);
    }
    const fliegt = (h, i, v) => {
      ort(r.xb, 0, fuss(i) + (Hoehe(i) + 2 + P.dicke / 2) / 1000, p1);
      h.quaternion.copy(AUFRECHT).slerp(aufStapel(i - 1, p2), v);
      p2.y = HP + (i - 0.5) * (P.dicke / 1000);
      bogen(p1, p2, v, 0.1, h.position);
    };
    if (SL.visible) {
      fliegt(SL, k, weg);
      // (oneself, as long as the two are not there)
      if (weg > 0.01 && weg < 0.99 && k < 3 && !GGFZWEI.da()) {
        S.traegt = SL;
        S.mass = { l: hb, b: halb, m: P.dicke / 2000, u: weg };
      }
    }
    SV.visible = wegVor < 1;
    if (SV.visible) fliegt(SV, k - 1, wegVor);
    // what the two do meanwhile
    const kurbelt = s.id === 'tief' || (s.id === 'stapel' && u < 0.55);
    S.saege =
      da && (k !== undefined || s.id === 'tief' || s.id === 'stapel')
        ? Object.assign(S.saege || {}, {
            stapel: [r.xp, YP],
            park: PARK,
            ende: SCHLUSS,
            u: k === undefined ? 0 : u,
            schnell: !!F && F.schnell,
            los: F ? F.los : 0,
            vorher: !F || F.vorher,
            weg: wegVor < 1 ? wegVor : weg,
            wirft: k === 0,
            schaut: s.id === 'stapel',
            d: s.d,
            frei: wegVor >= 1 && (k === undefined || u < FHEBEN.AB),
            xK,
            xb: r.xb,
            kurbelt,
            motor: S.wege.saegen === 'mass',
            hat: wegVor < 1 ? SV : k ? SL : weg < 0.5 ? DU : null,
            auge: s.id === 'stapel' || s.id === 'tief' ? [r.xp, YP, HP + (ab * P.dicke) / 1000] : [r.xb, 0, zBand(k)],
          })
        : null;
    // (laid down by hand: none exactly over the other; later they are on the trolley)
    for (let i = 0; i < P.scheiben; i++) {
      const q = aufStapel(i, p1);
      p1.y = HP + (i * P.dicke - 400) / 1000;
      r.stapel.setz(i, p1, q);
    }
    // (V65: from here somebody carries them to the trolley)
    r.stapel.zahl(r.L.pile !== null ? r.L.pile : da ? max(0, wegVor < 1 ? ab - 1 : ab) : 0);
    r.fuge.visible = r.voll.visible = k !== undefined && weg < 0.02;
    if (r.fuge.visible) {
      const x0 = r.xb - hb,
        x1 = r.xb + hb,
        x = clamp(mix(PARK, SCHLUSS, vor), x0, x1);
      r.fuge.scale.x = max(0.0001, x1 - x);
      ort((x + x1) / 2, 0, zBand(k), r.fuge.position);
      r.voll.scale.x = max(0.0001, x - x0);
      ort((x0 + x) / 2, 0, zBand(k), r.voll.position);
    }
  }
  const FA = {};
  // where slice i comes to lie on the pile: put down by hand, none exactly over the other, so that one can count them
  const QST = new THREE.Quaternion(),
    HOCH = v3(0, 1, 0);
  function aufStapel(i, p) {
    const z = k => {
      const q = sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
      return q - floor(q) - 0.5;
    };
    ort(R.xp + 0.014 * z(1), YP + 0.012 * z(2), 0, p);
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
    // the pile stands to his left; from it board after board onto its edge in the box
    for (let i = 0; i < n; i++) {
      const a = 0.03 + (i / n) * 0.93,
        k = clamp((ein - a) / (0.93 / n), 0, 1),
        x = ((n - 1) / 2 - i) * K.abstand,
        mitte = i === floor(n / 2);
      ort(x, 0, z, p2);
      ort(XS, YS, HS + (n - 1 - i + 0.5) * (B.h / 1000 + 0.001), p1);
      bogen(p1, p2, teil(k, 0.18, 0.92), 0.34, p1);
      _q.copy(AUFRECHT).slerp(KANTE, teil(k, 0.2, 0.62));
      r.bretter.setz(i, p1, _q, !(mitte && raus > 0) ? 1 : 0.0001);
      if (k > 0.001 && k < 0.985) {
        S.traegt = r.griff;
        r.griff.position.copy(p1).add(r.kiste.position);
        r.griff.quaternion.copy(_q);
        S.mass = { l: B.l / 2000, b: B.b / 2000, m: B.h / 2000, u: k };
      }
    }
    r.bretter.zahl(n);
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
  // the one board: out of the box into the light, on the bench under the cloth, at last held up again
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
      if (S.kam === 'augen') ort(XK + 0.1, YK + 0.72, 1.32, p2);
      else ort(XK, YK + K.d / 2 + 0.06, 1.24, p2);
      bogen(p1, p2, k, 0.16, b.position);
      if (S.kam === 'augen')
        DREH.setFromEuler(new THREE.Euler(-1.02 + 0.2 * sin(S.uhr * 0.7), 0.28 * sin(S.uhr * 0.5), 0, 'YXZ'));
      else DREH.setFromEuler(new THREE.Euler(1.12 + 0.14 * sin(u * 9), 0.26 * sin(u * 7), 0, 'YXZ'));
      b.quaternion.copy(KANTE).slerp(DREH, teil(u, 0.2, 0.6));
      return true;
    }
    if (s.kap !== 'oel') return false;
    const T = r.bank;
    ort(T.x, T.y, T.z + B.h / 2000 + 0.001, p1);
    if (s.id === 'fertig') {
      const k = teil(u, 0.02, 0.4);
      if (S.kam === 'augen') {
        bogen(p1, ort(T.x + 0.02, T.y + 0.5, 1.36, p2), k, 0.04, b.position);
        DREH.setFromEuler(new THREE.Euler(-0.95 + 0.28 * sin(S.uhr * 0.6), 0.34 * sin(S.uhr * 0.42), 0, 'YXZ'));
      } else {
        bogen(p1, ort(T.x, T.y + 0.17, 1.27, p2), k, 0.04, b.position);
        DREH.setFromEuler(new THREE.Euler(1.1 + 0.14 * sin(u * 9), 0.24 * sin(u * 7), 0, 'YXZ'));
      }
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
    ort(T.x + x * (B.l / 1000), T.y + y, p1.y + B.h / 2000 + 0.002, r.lappen.position);
    if (u > 0.9) ort(T.x - 0.4, T.y - 0.18, T.z, r.lappen.position);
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
    const tl = S.lauf ? GGFTEIL.span(R.teil) : null;
    if (tl)
      for (let k = 0; k < 7; k++) {
        const e = Q.L[(Q.nr = (Q.nr + 1) % 500)];
        rein(R.F.leim, ort(tl[0] + random() * 0.02, tl[1] - random() * 0.04, tl[2], e.p));
        e.v.set(0.5 + random() * 0.8, 0.5 + random() * 0.7, 0.4 + random() * 0.9);
        e.z = 1;
      }
    const q = S.lauf && (R.H.s || W.s.id === 'hobeln') ? GGFWERK.span(R.H) : null;
    if (q)
      for (let k = 0; k < 6; k++) {
        const e = Q.L[(Q.nr = (Q.nr + 1) % 500)],
          w = () => random() - 0.5;
        e.p.copy(q[0]).add(p3.set(w() * 0.02, w() * 0.01, w() * 0.02));
        e.v.copy(q[1]).multiplyScalar(q[2] * (0.4 + random()));
        e.v.x += w() * 0.7;
        e.v.z += w() * 0.7;
        e.v.y += random() * 0.5;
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
    neu: true,
    wo: v3(),
    uhr: 0,
    az: 0.2,
    el: 0.4,
    r: 2.4,
    f: null,
  };
  // a place of the frame F, seen from the saw
  const rein = (F, v) => GGFSTAT.rein(F, R.G, v);
  // (V49, S.fern: so many metres the eye keeps away at least. A view near by shows the hands; in the film of one's own workshop they have a head)
  const zurueck = () => {
    const d = K.sp.distanceTo(K.sz);
    if (d < S.fern) K.sp.sub(K.sz).multiplyScalar(S.fern / (d || 1)).add(K.sz); // prettier-ignore
  };
  const blick = (p, z, fov, F = R.RA) => {
    rein(F, ort(...p, K.sp));
    rein(F, ort(...z, K.sz));
    zurueck();
    K.fov = fov;
  };
  const _m = new THREE.Vector3();
  // another shot: a cut, no flight – and once more it is asked what stands in the way
  const schnittZu = nr => {
    if (K.bild && K.bild !== nr) K.da = false;
    if (K.bild !== nr) K.neu = true;
    K.bild = nr;
  };
  // heads and hands of those who are there: what one wants to see
  const koepfe = () => {
    const Q = window.GGSCHAU,
      L = [];
    for (const w of GGFZWEI.WER) {
      const f = Q && Q.wer && Q.wer(w);
      if (!f || !f.g.visible) continue;
      R.G.worldToLocal(p1.copy(f.g.position));
      L.push([p1.x, -p1.z, p1.y + 1.56], [p1.x, -p1.z, p1.y + 1.05]);
    }
    return L;
  };
  // V59: nothing between two points of the picture: no machine of the hall, and none of the thin posts that stand there today (on short trips one of the lean-to's stood right before him)
  // wand: no wall either (V65: the board with the hooks may stand against one, there the eye cannot look over it)
  const _q1 = new THREE.Vector3(),
    _q2 = new THREE.Vector3();
  function freieSicht(a, b, wand = false) {
    if (!GGFHALLE.klar(S.halle, a, b)) return false;
    R.G.localToWorld(_q1.set(a[0], a[2], -a[1]));
    R.G.localToWorld(_q2.set(b[0], b[2], -b[1]));
    const n = Math.ceil(_q1.distanceTo(_q2) / 0.12);
    for (let k = 1; k < n; k++) {
      const u = k / n,
        x = _q1.x + (_q2.x - _q1.x) * u,
        y = -(_q1.z + (_q2.z - _q1.z) * u),
        z = _q1.y + (_q2.y - _q1.y) * u;
      for (const i of cellItems(CG, x, y)) {
        const e = COL[i];
        if ((!wand && (e[1] - e[0] > 0.4 || e[3] - e[2] > 0.4)) || e[5] - e[4] < 1.2 || z < e[4] || z > e[5] || !phOk(e)) continue; // prettier-ignore
        // (a building that was moved and turned keeps its colliders in its own frame)
        const q = e[9] ? toLocal(e, x, y) : [x, y];
        if (q[0] > e[0] - 0.09 && q[0] < e[1] + 0.09 && q[1] > e[2] - 0.09 && q[1] < e[3] + 0.09) return false;
      }
    }
    return true;
  }
  const KASTEN = new THREE.Box3();
  function frei() {
    K.neu = false;
    K.uhr = S.uhr;
    K.wo.copy(K.pos);
    const v = q => [q.x, -q.z, q.y];
    for (const g of R.engWagen.splice(0)) g.visible = true;
    if (W.s.id === 'ueberblick' || S.kam === 'ganz' || S.kam === 'oben') return GGFHALLE.sicht(S.halle, [], []);
    S.vorn = imBild();
    // (from the first picture of the shot on)
    if (S.vorn) S.vorn.forEach((v, i) => v === W.i && GGFZWEI.figur(i) && (GGFZWEI.figur(i).g.visible = false));
    // (a cart at rest the eye is in)
    R.G.localToWorld(p2.copy(K.pos));
    for (const [was, { G: g }] of Object.entries(R.W.W))
      if (g.visible && !(W.s.fahrt && W.s.fahrt.was === was) && KASTEN.setFromObject(g).distanceToPoint(p2) < 0.2) {
        g.visible = false;
        R.engWagen.push(g);
      }
    const A = [v(K.pos)],
      Z = [v(K.ziel), ...koepfe()];
    if (!W.s.fahrt || S.kam === 'hand') return GGFHALLE.sicht(S.halle, A, Z);
    // V50: on a trip the eye goes along: also what will stand between them later in this shot is out of the way from its first picture on (the garage in the small workshop came in between)
    const klar = freieSicht,
      nr = GGFWAGEN.blick(R.W, W.u, klar)[3],
      ZZ = [Z];
    for (let u = W.u + 0.08; u <= 1; u += 0.08) {
      const [p, z, , n] = GGFWAGEN.blick(R.W, u, klar);
      if (n !== nr) break;
      A.push(p);
      ZZ.push([z, [z[0], z[1], z[2] + 0.72]]);
    }
    GGFHALLE.sicht(S.halle, A, ZZ);
  }
  // V65: whoever only walks past must not fill the picture: does he come close to the eye in this shot, he keeps out of all of it (as a machine does that would stand before it)
  function imBild() {
    const s = W.s;
    if (!S.gang || /^(ueberblick|feierabend)$/.test(s.id)) return null;
    const v = [K.pos.x, -K.pos.z];
    return [0, 1].map(i => {
      // (who works in this shot stays in it when he is done)
      if (S.steht[W.i][i][0]) return -1;
      for (let t = S.t; t <= s.t0 + s.d; t += 0.2) {
        const h = S.steht[W.i][i][t > s.t0 + s.d / 2 ? 1 : 0],
          q = FKOMMEN.lage(S.gang[i], t) || (h && { x: h[0], y: h[1] });
        if (q && Math.hypot(q.x - v[0], q.y - v[1]) < 1.3) return W.i;
      }
      return -1;
    });
  }
  // the way home, seen from where he sets off: the eye a little beside it, nothing between them
  function heimweg() {
    const w = S.gang && S.gang[0].find(q => q.t0 >= W.s.t0 - 1e-6),
      q = w && FKOMMEN.lage(S.gang[0], min(S.t, w.t1));
    if (!w || !q) return null;
    if (!w.auge) {
      const [a, b] = [w.P[0], FKOMMEN.stueck(w.P, 1.6, true).at(-1)],
        r = Math.atan2(b[0] - a[0], b[1] - a[1]),
        E = w.P.at(-1);
      let best = null;
      for (const l of [2.6, 2.1, 1.7])
        for (const d of [14, -14, 32, -32, 55, -55, 80, -80]) {
          const g = r + PI + (d * PI) / 180,
            e = [a[0] + l * sin(g), a[1] + l * cos(g), 1.85],
            zu = [0.15, 0.5, 0.95].filter(k => (p => !freieSicht(e, [p[0], p[1], 1.45], true))(FKOMMEN.stueck(w.P, k * w.l, true).at(-1))).length, // prettier-ignore
            c = zu + abs(d) / 160 + (2.6 - l) * 0.3 + (GGFHALLE.sicht(S.halle, [e], [[a[0], a[1], 1.4], [E[0], E[1], 1.4]]) ? 0.5 : 0); // prettier-ignore
          if (!best || c < best.c) best = { c, e };
        }
      w.auge = best.e;
    }
    const E = w.P.at(-1);
    return [w.auge, [mix(q.x, E[0], 0.35), mix(q.y, E[1], 0.35), 1.12]];
  }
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
    // V52: from above over all of it, a little nearer to where the work is
    if (S.kam === 'oben') {
      const m = mitte(_m),
        [p, z, f] = GGFHALLE.oben(S.halle, cam.aspect, [m.x, -m.z]);
      schnittZu('oben');
      return blick(p, z, f, R.G);
    }
    // the last one goes: from behind him, through the gate or out into the garden
    if (s.id === 'feierabend' && S.kam !== 'ganz') {
      const b = heimweg();
      if (b) {
        schnittZu('feierabend');
        return blick(b[0], b[1], 46, R.G);
      }
    }
    if (s.id === 'ueberblick' || s.id === 'feierabend' || S.kam === 'ganz') {
      const [p, z, f] = GGFHALLE.ueberblick(S.halle, cam.aspect),
        k = s.id === 'ueberblick' ? 0.035 * (u - 0.5) : 0; // (it moves a little: one sees what stands behind what)
      schnittZu('halle');
      return blick([p[0] + k * (p[1] - z[1]), p[1] - k * (p[0] - z[0]), p[2]], z, f, R.G);
    }
    if (s.szene) {
      const [p, z, f, nr] = GGFSTAT.blick(R.X, s, u);
      schnittZu(s.szene + nr);
      return blick(p, z, f, R.X.z.G);
    }
    if (s.schutzt) {
      const [p, z, f, nr] = GGFSCHUTZ.blick(R.schutz, u, (a, b) => freieSicht(a, b, true));
      schnittZu(nr);
      return blick(p, z, f, R.schutz.G);
    }
    if (s.laden) {
      const [p, z, f, nr] = GGFLADEN.blick(R.L, u, (a, b) => freieSicht(a, b, true), (a, Z) => GGFHALLE.sicht(S.halle, [a], Z)); // prettier-ignore
      schnittZu(nr);
      return blick(p, z, f, R.G);
    }
    if (s.fahrt) {
      const [p, z, f, nr] = GGFWAGEN.blick(R.W, u, freieSicht);
      schnittZu(s.id + nr);
      return blick(p, z, f, R.G);
    }
    const oben = R.auflage + (s.i || 0) * 0.018;
    // the two and their work (V39); with one's own eyes: from where one stands
    if (S.kam !== 'augen') {
      const h = GGFHEUTE.blick(R, S, W, ORTE);
      if (h) {
        schnittZu('h' + h[3]);
        return blick(h[0], h[1], h[2]);
      }
    }
    if (S.teilt) {
      const T = GGFTEIL.blick(R.teil, u);
      schnittZu(T[3]);
      return blick(T[0], T[1], T[2]);
    }
    if (s.id === 'platten') return blick([XT - 0.55 + 0.1 * sin(a * 0.3), YT + 1.75, 1.62], [XT, YT - 0.35, 0.5], 46);
    // the first panels close by, with one's own hands; then a step back, it goes faster
    if (s.kap === 'leimen' && s.i && s.i < 4) {
      const z = R.rolle.visible ? R.rolle.position.x - XT : 0,
        x = z * (z < 0 ? 1.35 : 1); // (the handle goes ahead of it to the right)
      return blick([XT + 0.5 * x + 0.03, YT + P.w / 2000 + 0.19, oben + 0.47], [XT + 0.4 * x, YT, oben + 0.02], 58);
    }
    if (s.kap === 'leimen' && s.i)
      return blick([XT - 0.5 + 0.06 * sin(a * 0.4), YT + 0.98, oben + 0.62], [XT - 0.02, YT - 0.05, oben], 46);
    const PB = GGFPRESSE.blick(R.pr, s, u);
    if (PB) {
      schnittZu(PB[3]);
      return blick(PB[0], PB[1], PB[2]);
    }
    if (s.id === 'hobeln') {
      const h = R.H.ho,
        x = h ? h.x : 0;
      schnittZu('hobeln');
      return blick([XT + 0.85 * x + 0.02, YT + P.t / 2000 + 0.28, R.auflage + P.w / 1000 + 0.52], [XT + 0.85 * x, YT + 0.02, R.auflage + P.w / 1000 - 0.03], 58); // prettier-ignore
    }
    if (s.id === 'klotz') {
      schnittZu('klotz');
      const b = teil(u, 0.1, 0.5);
      return blick([-0.36, mix(1.25, 0.95, b), mix(1.3, 1.12, b)], [INNEN + 0.24, 0.04, mix(0.5, 0.46, b)], 54);
    }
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
      return blick([-1.75, 2.35, 1.35], [R.xb + 0.25, -0.1, 0.92], 48);
    }
    if (s.schnitt !== undefined) {
      const z = R.einheit.position.y,
        nah = s.schnitt < 3,
        ab = nah ? teil(u, 0.7, 0.84) * (1 - teil(u, 0.96, 1)) : 0;
      schnittZu(nah ? 'nah' : 'fern');
      return blick(
        nah
          ? [R.xb - mix(1.2, 1.05, ab), mix(0.62, 1.7, ab), z + mix(0.27, 0.44, ab)] // (ahead of the saw: one sees the band come through the wood)
          : [R.xb - 1.3 + 0.12 * sin(a * 0.3), 2.4, max(1.3, z + 0.55)],
        nah
          ? [mix(R.xb, R.xb + 0.1, ab), mix(0.03, -0.45, ab), z - mix(0.06, -0.04, ab)]
          : [R.xb + 0.12, -0.25, mix(z, 0.5, 0.5) + 0.2],
        nah ? mix(42, 48, ab) : 50
      );
    }
    if (s.id === 'stapel') return blick([R.xp - 0.95 + 0.25 * u, YP + 2.65, 1.7], [R.xp - 0.28, YP + 0.1, 0.92], 47);
    if (s.kap === 'hand') {
      const [p, z, f, nr, fest] = GGFWERK.blick(R.H, s, u, a, S.kam !== 'augen');
      schnittZu(nr);
      if (fest) K.da = false; // (the eye goes along with the hands)
      K.sp.copy(p);
      K.sz.copy(z);
      zurueck();
      K.fov = f;
      return;
    }
    const zk = R.K.z0 + R.K.h;
    if (s.id === 'kiste') return blick([XK - 0.15, YK + 1.45, 1.62], [XK, YK, 0.5], 46);
    if (s.id === 'schale' || s.id === 'zu') return blick([XK + 0.62, YK + 1.5, 0.86], [XK + 0.08, YK + 0.34, 0.2], 42);
    if (s.id === 'nacht') return blick([XK - 0.5 + 0.9 * u, YK + 1.55, 0.92], [XK, YK, 0.4], 42);
    if (s.id === 'auf') return blick([XK + 0.25, YK + 1.95, 1.4], [XK, YK, zk - 0.1], 46);
    if (s.id === 'heraus') return blick([XK + 0.06, YK + 1.6, 1.62], [XK + 0.08, YK + 0.6, 1.25], 38);
    if (s.id === 'oelen')
      return blick(
        [R.bank.x + 0.02, R.bank.y + S.B.b / 2000 + 0.23, R.bank.z + 0.52],
        [R.bank.x, R.bank.y + 0.01, R.bank.z + 0.02],
        54
      );
    return blick([R.bank.x - 0.02, R.bank.y + 1.42, 1.68], [R.bank.x + 0.02, R.bank.y + 0.4, 1.29], 38);
  }
  const kamera = () => (S.an && R ? setze() : false);
  function setze() {
    cam.position.copy(K.pos);
    R.G.localToWorld(cam.position);
    p1.copy(K.ziel);
    R.G.localToWorld(p1);
    // (V48: a branch of the big tree hung before the oiling place in the garage: no leaves between the eye and the work)
    // (V52: from above all that hangs over the workshop, boughs too)
    if (S.kam === 'oben') lichte(cam.position, p1);
    else {
      Object.assign(BAUMLICHT.BLICK.value, { x: p1.x, y: p1.y, z: p1.z, w: 2.4 });
      BAUMLICHT.AST.value = 0;
    }
    cam.up.set(0, 1, 0);
    cam.lookAt(p1);
    if (KO.w) cam.rotateX(KO.w);
    const f = K.fj * KO.f;
    if (cam.fov !== f || cam.near !== 0.05) {
      cam.fov = f;
      cam.near = 0.05;
      cam.updateProjectionMatrix();
    }
    return true;
  }
  // V52: looked at from above: no leaf, no bough over the whole of it (garden/baum_licht.js cuts at 0.6 of the breadth before the place, across the way one looks: a metre before the aim, then
  // it is three metres over the floor at the far wall as well)
  function lichte(auge, ziel) {
    const v = KV[4]
      .copy(ziel)
      .sub(auge)
      .normalize()
      .multiplyScalar(0.6 * 13 - 1)
      .add(ziel);
    Object.assign(BAUMLICHT.BLICK.value, { x: v.x, y: v.y, z: v.z, w: 13 });
    BAUMLICHT.AST.value = 1;
  }
  // V48: in the film of one's own workshop nobody works without his head. There is no window in the lower part of the picture there: the view looks up to him as far as the
  // work stays well in it, what is missing then it opens wider. (S.koepfe; a view of the hands alone stays one)
  const KO = { w: 0, f: 1, t: 0 },
    KV = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    OBEN = new THREE.Vector3(0, 1, 0);
  function kopfHoch(dt) {
    if (!S.koepfe || S.kam === 'oben') return void Object.assign(KO, { w: 0, f: 1 });
    const [P, vor, rechts, hoch, h] = KV,
      halb = (K.fj * PI) / 360;
    R.G.localToWorld(P.copy(K.pos));
    R.G.localToWorld(vor.copy(K.ziel)).sub(P).normalize();
    rechts.crossVectors(vor, OBEN).normalize();
    hoch.crossVectors(rechts, vor);
    let mehr = 0;
    for (const w of GGFZWEI.WER) {
      const F = window.GGHAND && window.GGHAND.figur(w),
        b = F && F.da() && F.g.visible && F.rig && F.rig.n.Head.b;
      if (!b) continue;
      h.setFromMatrixPosition(b.matrixWorld);
      h.y += 0.27; // (cap and a finger's breadth of air)
      const t = h.sub(P).dot(vor);
      if (t > 0.4 && abs(h.dot(rechts)) / t < Math.tan(halb) * 1.7)
        mehr = max(mehr, Math.atan2(h.dot(hoch), t) - halb * 0.92);
    }
    const g = mehr * min(1, max(0, (0.55 - mehr) / 0.12)),
      a = min(g, halb * 0.4),
      f = min(1.25, 1 + (g - a) / halb),
      // (after a cut they come to their places a moment later)
      k = 1 - exp(-dt * ((KO.t += dt) < 1.2 ? 12 : 3));
    KO.w += (a - KO.w) * k;
    KO.f += (f - KO.f) * k;
  }
  const ZUG = { an: false }; // (whoever looks from above has the picture in his hand)
  function fahre(dt) {
    faehrt(dt);
    kopfHoch(dt);
  }
  function faehrt(dt) {
    soll();
    // (to a place on the other side of the workshop it cuts: it does not fly there through the machines)
    if (!K.da || (S.kam !== 'hand' && S.kam !== 'oben' && K.pos.distanceTo(K.sp) > 2.5)) {
      K.pos.copy(K.sp);
      K.ziel.copy(K.sz);
      K.fj = K.fov;
      K.da = true;
      KO.t = 0;
      return;
    }
    const k = 1 - exp(-dt * (S.kam === 'hand' || ZUG.an ? 14 : S.kam === 'oben' ? 1.4 : 2.6 * max(1, S.tempo * 0.7)));
    K.pos.lerp(K.sp, k);
    K.ziel.lerp(K.sz, k);
    K.fj += (K.fov - K.fj) * k;
  }
  // where the work is just now, seen from the saw
  function mitte(v) {
    const k = R.spielt;
    if (k === 'szene') return GGFSTAT.licht(R.X, v);
    if (k === 'schutz') return v.copy(R.schutz.G.position);
    if (k === 'laden') return (([x, y]) => ort(x + 0.4, y, 0, v))(S.halle.plan.ort[W.s.laden.ort].wagen);
    if (k === 'fahrt')
      return v.copy(R.W.F.position).set((R.W.ich && R.W.ich.x) || 0, 0, -((R.W.ich && R.W.ich.y) || 0));
    if (k === 'leim') return rein(R.F.leim, ort(XT, YT, 0, v));
    if (k === 'rauch') return rein(R.F.rauch, ort(XK, 0, 0, v));
    if (k === 'bank' && W.s.kap === 'oel') return rein(R.F.bank, ort(R.bank.x, R.bank.y, 0, v));
    if (k === 'saege' || !k) return ort(R.xb, 0, 0, v);
    return GGFWERK.licht(R.H, v);
  }
  KERN.lights.borrow({
    id: 'fert-block',
    n: 2,
    prio: 6,
    want: () => (S.an && !S.bau) || !!S.nebenSicht,
    on: () => markDirty(true),
    tick: ls => {
      if (!R || !W.s) return;
      const O = mitte(p2),
        x = O.x,
        y = -O.z,
        // (the night in the box: dusk, dark, morning)
        nacht = W.s.id === 'nacht' ? sin(PI * W.u) : 0;
      ls.forEach((l, i) => {
        ort(x + (i ? -0.9 : 0.7), y + (i ? 1.5 : 0.9), i ? 2.0 : 1.75, p1);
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
    schatten = 0,
    takt = 0.016;
  function schritt(dt) {
    if (!S.an) return;
    if (S.bau) return void aufbau(28);
    S.uhr += dt;
    const t0 = performance.now(),
      A = S.A;
    if (!R.hirn.fertig) R.hirn.tu(6);
    else if (R.dunkel && !R.dunkel.fertig) R.dunkel.tu(6);
    else if (!R.langDa) R.langDa = R.lang.tu(6);
    if (S.sprung) einlauf();
    if (S.gleich > 0 && S.halt && (S.gleich -= dt) <= 0) return fraesen();
    if (S.lauf && !S.fertig) {
      let t = S.t + min(dt, 0.1) * S.tempo;
      // it waits where the router takes over, and at the end
      const h = A.halte.find(q => q > S.t + 1e-6 && q <= t + 1e-6);
      if (h !== undefined) {
        t = h - 1e-4;
        S.halt = 'fraesen';
        lauf(false);
        S.gleich = steht() ? (S.kam === 'oben' ? 0.6 : 2.5) : 0; // (V39: one film – where the router stands it goes on there by itself, unless one chooses something else)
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
    const motor = W.s.schnitt !== undefined && S.lauf,
      werk = !S.lauf ? null : R.spielt === 'szene' ? GGFSTAT.ton(R.X) : R.spielt === 'fahrt' ? GGFWAGEN.ton(R.W) : S.teilt ? GGFTEIL.ton(R.teil) : R.H.s || W.s.id === 'hobeln' ? GGFWERK.ton(R.H) : null; // prettier-ignore
    if (werk && werk.klang) FTON.klang(werk.klang, 0.4);
    if (werk && (werk.an || FTON.S.an)) FTON.lauf(werk);
    else if (motor || FTON.S.an)
      FTON.lauf({
        an: motor,
        rpm: motor ? 3100 : 0,
        schneiden: 1,
        last: S.saegt ? 0.75 : 0.05,
        v: motor ? 900 : 0,
        sauger: false,
        pumpe: false,
        nah: motor ? 0.8 : 0,
        agg: motor ? GGFWERK.agg(R.H) : 0, // feat/natur-geraete
      });
    fahre(min(dt, 0.1));
    kamera();
    // (stopped, they stop in the middle of what they do)
    haende(S.lauf ? dt : 0);
    // (asked once a shot; whoever turns the picture himself: now and then, once he has gone a little)
    if (K.neu || (S.kam === 'hand' && S.uhr - K.uhr > 0.3 && K.wo.distanceTo(K.pos) > 0.25)) frei();
    if (S.uhr - (S.uiT || 0) > 0.12) leiste();
    // V39b: while it runs every picture is drawn, also when the camera stands (else a dozen a second); all shadows of the garden anew cost a laptop 10 ms: there not so often
    takt += (min(dt, 0.1) - takt) * 0.05;
    if (S.lauf && !S.fertig) MOTION.bis = performance.now() + 120;
    schatten -= dt;
    if (schatten <= 0) {
      schatten = takt > 0.021 ? 0.6 : 0.25;
      markDirty(true);
    } else markDirty();
    S.ms += (performance.now() - t0 - S.ms) * 0.1;
  }
  const TON = { leimen: 'holz', saegen: 'holz', rauch: 'holz', oel: 'tick' };
  const ton1 = s =>
    s.fahrt ||
    s.schutzt ||
    s.laden ||
    FTON.klang(
      /pressen|loesen|ausrichten/.test(s.id)
        ? 'ratsche'
        : /^(schale|plane)$/.test(s.id)
          ? 'luft'
          : TON[s.kap] || 'holz',
      0.55
    );
  // (gg/gg_fertigung_zwei.js asks a frame how far it is turned: that of the gluing table hangs in others)
  const TISCH = { rotation: { y: 0 }, localToWorld: v => R.F.leim.localToWorld(v) };
  function amTisch() {
    TISCH.rotation.y = R.G.rotation.y + R.F.leim.parent.rotation.y;
    return TISCH;
  }
  // what the two have on: as the step says; whoever walks home hangs it up on his way past the hooks (V65)
  let ANHAT = '';
  function anhaben() {
    const L = W.s.schutz || [null, null],
      o = [0, 1].map(i => {
        const q = S.gang && FKOMMEN.lage(S.gang[i], S.t);
        return q && q.w.an && q.w.art === 'geht' ? (S.t < q.w.ab ? q.w.an : null) : L[i];
      }),
      key = JSON.stringify(o);
    if (key !== ANHAT && R.schutz && R.spielt !== 'schutz') {
      ANHAT = key;
      GGFSCHUTZ.zeig(R.schutz, o);
    }
    return o;
  }
  // one pushes the saw along the rails, one takes off blank after blank (V32)
  const BEIDE = [{}, {}];
  function amSaegen(dt) {
    const Q = S.saege;
    for (const [i, w] of BEIDE.entries()) {
      FHEBEN.saegt(i, Q, w);
      w.e = i ? (w.hand && Q.hat) || null : R[w.hand];
      w.pkt = i ? null : w.e.userData.pkt;
      w.an = Q.auge;
      w.eilt = Q.schnell;
    }
    return GGFZWEI.arbeit(R.G, BEIDE, dt);
  }
  function haende(dt) {
    const k = R.spielt;
    R.G.updateMatrixWorld();
    if (k !== 'schutz') GGFSCHUTZ.traegt(anhaben());
    if (k === 'szene') GGFSTAT.leute(R.X, dt);
    else if (k === 'schutz') GGFSCHUTZ.leute(R.schutz, dt, GGFSTAT.person);
    else if (k === 'laden') GGFLADEN.leute(R.L, dt, GGFSTAT.person);
    else if (k === 'fahrt') GGFWAGEN.leute(R.W, dt);
    else if (!k) GGFZWEI.arbeit(R.G, [null, null], dt); // (V65: only those who come or go)
    if (!k || /^(szene|fahrt|schutz|laden)$/.test(k)) return GGFHAND.aus();
    if (R.H.s) return GGFWERK.haende(R.H, S, dt);
    if (S.kam !== 'augen' && !S.zwei) {
      const L = GGFHEUTE.leute(R, S, W, ORTE);
      if (L) {
        GGFZWEI.arbeit(R.RA, [GGFSTAT.person(L[0], 0), GGFSTAT.person(L[1], 1)], dt);
        return GGFHAND.aus();
      }
    }
    if (S.zwei) {
      // at the press: one in front (oneself, at the first nut), one behind
      GGFZWEI.presse(S.zwei, amTisch(), dt);
      if (!S.key || S.kam !== 'augen') return GGFHAND.aus();
      p1.set(-FMBLOCK.GRIFF.l, FMBLOCK.GRIFF.h, 0).applyQuaternion(S.key.quaternion).add(S.key.position);
      return GGFHAND.greifen(R.RA, p1, dt, false, true);
    }
    if (S.teilt) {
      GGFTEIL.leute(R.teil, dt);
      return GGFHAND.aus();
    }
    if (S.saege && amSaegen(dt)) return GGFHAND.aus();
    const [weg, h] = gangJetzt(),
      dran = h > 0 && h < FHEBEN.ZEIT[weg].fort;
    // (V65: a moment without work for either of them: they stand there all the same)
    if (!dran && S.gang && S.kam !== 'augen') {
      GGFZWEI.arbeit(R.G, [null, null], dt);
      return GGFHAND.aus();
    }
    const zwei = GGFZWEI.bild(weg, dran ? h : null, R.heb, R.G, dt);
    // (while the two wait one lays the board oneself)
    if (S.kam !== 'augen' || (zwei && !/^(brett|klotz)$/.test(W.s.id))) return GGFHAND.aus();
    // (what is out of an arm's reach goes by itself: better no hands than hands that hold nothing)
    if (S.traegt && S.mass) {
      S.mass.nah = true;
      return GGFHAND.tragen(S.traegt, S.mass, dt);
    }
    if (k === 'leim' && W.s.i && W.s.i < 4) {
      p1.set(0, 0.112, -0.18).applyQuaternion(R.rolle.quaternion).add(R.rolle.position);
      return GGFHAND.greifen(R.RA, p1, dt, false, true);
    }
    if (R.H.ho && R.H.hobel.visible) {
      p1.set(-0.09, 0.128, 0).applyQuaternion(R.H.hobel.quaternion).add(R.H.hobel.position);
      return GGFHAND.greifen(R.RA, p1, dt, false, true);
    }
    if (S.wischt && k === 'bank') {
      p1.copy(R.lappen.position);
      p1.y += 0.03;
      return GGFHAND.greifen(R.RA, p1, dt, true, true);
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
      <div class="ggf-mitte"><div class="ggf-wahl" data-w="kap"></div>
      <div class="ggf-zeit" role="slider" aria-label="Ablauf" tabindex="0"><div class="ggf-teile"></div><i></i></div></div>
      <span class="ggf-uhr"></span>
      <div class="ggf-wahl" data-w="tempo">${[1, 2, 4].map(q => `<button type="button" data-t="${q}">${q}×</button>`).join('')}</div>
      <div class="ggf-wahl" data-w="kam"><button type="button" data-k="auto" title="Die Kamera folgt den beiden und ihrer Arbeit">Folgt</button><button type="button" data-k="augen" title="Mit eigenen Augen: Du siehst deine Hände, wo von Hand gearbeitet wird">Augen</button><button type="button" data-k="oben" title="Von oben über die ganze Werkstatt, ohne Dach. Ziehen dreht, das Mausrad holt näher">Von oben</button></div>
      <button type="button" class="gg-sq sm" data-f="zu" title="Schließen (Esc)" aria-label="Schließen">${ZU}</button></div>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      S.gleich = 0;
      if (b.dataset.f === 'lauf') knopf();
      else if (b.dataset.f === 'zu') zu();
      else if (b.dataset.f === 'stelle') fraesen(true);
      else if (b.dataset.t) tempo(+b.dataset.t);
      else if (b.dataset.k) {
        kameraWahl(b.dataset.k);
      } else if (b.dataset.kap) kapitel(b.dataset.kap);
      else if (b.dataset.holz) holz(b.dataset.holz);
      else if (b.dataset.presse) presse(b.dataset.presse);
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
      const oben = S.kam === 'oben',
        O = GGFHALLE.OB;
      if (!oben) hand();
      let x = ev.clientX,
        y = ev.clientY;
      ZUG.an = oben;
      const m = q => {
        if (oben) {
          O.az += (q.clientX - x) * 0.28;
          O.el = clamp(O.el + (q.clientY - y) * 0.22, 32, 88);
        }
        K.az -= (q.clientX - x) * 0.006;
        K.el = clamp(K.el + (q.clientY - y) * 0.005, 0.06, 1.4);
        x = q.clientX;
        y = q.clientY;
      };
      F.addEventListener('pointermove', m);
      F.addEventListener('pointerup', () => ((ZUG.an = false), F.removeEventListener('pointermove', m)), { once: true }); // prettier-ignore
    });
    F.addEventListener(
      'wheel',
      ev => {
        ev.preventDefault();
        if (S.kam === 'oben') return void (GGFHALLE.OB.nah = clamp(GGFHALLE.OB.nah * exp(ev.deltaY * 0.0012), 0.22, 1.15)); // prettier-ignore
        hand();
        K.r = clamp(K.r * exp(ev.deltaY * 0.0012), 0.5, 5);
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
  // V35 (Falko, 24.12.2026, 17:17: „… erstmal digital beobachten möchten, wie wir heute herstellen“): how long this step takes for one board – and where it is done another way
  // than today, how long it takes today
  function dauert(q) {
    const k =
        q.schritt ||
        (/^(trocknen|trocken|nacht|auf|heraus|zu|schale|fertig)$/.test(q.id) ? '' : FBLOCK.zu(q.id, S.wege)),
      a = k && S.zeit.jetzt.S[k],
      b = k && S.zeit.heute.S[k];
    if (!a || !(a.m > 0.05)) return '';
    const [neu, alt] = [a, b].map(z => z.m + z.e); // (with its share of setting up)
    return `${a.name}: ${de(neu, 1)} ${de(neu, 1) === '1' ? 'Minute' : 'Minuten'} je Brett${abs(neu - alt) >= 0.25 ? `, heute ${de(alt, 1)}` : ''}`;
  }
  // V52 (Falko, 27.12.2026: „… aber auch gleich zu sehen, was es zeitlich und budgettechnisch bedeutet“): looked at from above one reads what a board has taken so far, at the upper edge of the
  // picture, and what it takes in the end – also while the router plays
  let KTO = null;
  const vonOben = () => (S.an ? S.kam === 'oben' : S.ruht && !!window.GGFRAESE && window.GGFRAESE.S.kam === 'oben');
  function konto() {
    const an = (S.an || S.ruht) && !S.bau && vonOben();
    if (!an) return void (KTO && (KTO.hidden = true));
    if (!KTO) {
      KTO = document.createElement('div');
      KTO.id = 'ggfkonto';
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(KTO);
    }
    KTO.hidden = false;
    const J = S.zeit.jetzt,
      H = S.zeit.heute,
      A = S.A,
      L = J.schritte.filter(z => z.da),
      nr = q => {
        const k = q.schritt || (/^(trocknen|trocken|nacht|auf|heraus|zu|schale|fertig)$/.test(q.id) ? '' : FBLOCK.zu(q.id, S.wege)); // prettier-ignore
        return L.findIndex(z => z.id === k);
      };
    // (how far the reckoning has come at every step of the story)
    if (!A.bis) {
      let n = -1;
      A.bis = A.schritte.map(q => (n = max(n, nr(q))));
    }
    const n = S.fertig ? L.length - 1 : A.bis[W.i || 0],
      vb = L.reduce((s, z) => s + (z.vb || 0), 0) || 1,
      m = L.slice(0, n + 1).reduce((s, z) => s + z.m + z.e, 0) * J.schwund,
      e = J.kosten.eiche + J.kosten.lieferung + (L.slice(0, n + 1).reduce((s, z) => s + (z.vb || 0), 0) / vb) * J.kosten.vb + (m / J.m) * (J.kosten.strom + J.kosten.arbeit), // prettier-ignore
      h = `<b>${de(m)} min</b><b>${de(e)} €</b><span>je Brett<br>bis hier</span><i></i><span>am Ende ${de(J.m)} min, ${de(J.kosten.alles)} €<br>${abs(J.m - H.m) >= 0.5 ? `heute ${de(H.m)} min, ${de(H.kosten.alles)} €` : 'so wie heute'}</span>`; // prettier-ignore
    if (KTO.dataset.h !== h) KTO.innerHTML = KTO.dataset.h = h;
  }
  // what comes after the router
  const WORT = { hand: 'schleifen', rauch: 'räuchern', oel: 'ölen' };
  const nachFraese = () => ['hand', 'rauch', 'oel'].find(id => S.A.kapitel.some(k => k.id === id));
  function schluss() {
    const P = S.A.P,
      J = S.zeit.jetzt,
      H = S.zeit.heute,
      weiter = nachFraese(),
      wort = WORT[weiter];
    if (S.halt && !steht())
      return `<p><b>Die Fräse steht noch nicht.</b><span>Sie muss erst aufgebaut werden, dann läuft sie dort, wo du sie hinstellst.</span></p><button type="button" class="gg-btn acc" data-f="stelle">Fräse aufstellen</button><button type="button" class="gg-btn" data-kap="${S.A.hand ? 'hand' : weiter}">${S.A.hand ? 'Von Hand weiter' : 'Ohne Fräse weiter'}</button>`;
    if (S.halt)
      return `<div><b>${P.platten}</b><span>Platten,<br>${de(P.kilo)} kg</span></div><div><b>${P.n}</b><span>Rohlinge,<br>${de(P.dicke / 10, 1)} cm dick</span></div><button type="button" class="gg-btn acc" data-kap="fraesen">Einen Rohling fräsen</button><button type="button" class="gg-btn" data-kap="${weiter}">Gleich ${wort}</button>${S.B.holz === 'eiche' ? '<button type="button" class="gg-btn" data-holz="raeucher">Räuchern</button>' : ''}`;
    return `<div><b>${P.n}</b><span>Bretter aus<br>${P.platten} Platten</span></div><div><b>${de(J.m)}</b><span>Minuten Arbeit je Brett<br>${abs(J.m - H.m) >= 1 ? `heute sind es ${de(H.m)}` : S.A.fraese ? 'mit Fräse' : 'so wie heute'}</span></div><div><b>${de(J.tage)}</b><span>Tage bis<br>zum Paket</span></div>`;
  }
  function leiste(alles) {
    if (!S.an || !EL) return;
    konto();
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
    setzT(EL.querySelector('.ggf-was b'), S.bau ? 'Die Werkstatt wird aufgebaut …' : s.text);
    setzT(
      EL.querySelector('.ggf-was small'),
      S.bau ? 'Jeder Platz bekommt seine Maschine.' : s.id === 'nacht' ? `Stunde ${floor(W.u * A.stunden) + 1} von ${A.stunden}. ${s.tun}` : s.tun // prettier-ignore
    );
    setzT(EL.querySelector('.ggf-was i'), S.bau ? '' : dauert(s));
    // while the nuts are drawn tight: what of it arrives in the joint
    GGFDRUCK.karte(
      EL.querySelector('.ggf-druck'),
      /^(pressen|trocknen|pressen-u|ruhen)$/.test(s.id) ? { P: A.P, kraft: S.kraft, art: A.presse } : null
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
  function kameraWahl(k) {
    S.kam = k;
    K.neu = true;
    K.da = K.da && k === 'oben';
    leiste(true);
    // (the area „Werkstatt“ takes the beams off for the look from above, puts the lowest course of the walls there)
    KERN.emit('fertigung:kamera', { kam: k });
  }
  // after a jump the two walk the last half second up to there: they are in their stride then, their hands where they belong, also when it stands still at once
  function einlauf() {
    const ziel = S.t,
      von = min(ziel, W.s.t0 + 1e-3);
    S.sprung = false;
    GGFZWEI.neu();
    K.da = K.da && S.kam === 'hand';
    for (let i = 6; i >= 0; i--) {
      S.t = max(von, ziel - i * 0.08);
      FBLOCK.stelle(S.A, S.t, W);
      stelle();
      fahre(0.08);
      kamera();
      haende(0.08);
    }
  }
  function springe(t) {
    if (S.bau) aufbau(1e9);
    S.gleich = 0;
    S.t = clamp(t, 0, S.A.d);
    S.fertig = S.t >= S.A.d;
    S.halt = '';
    S.dunkel = 0;
    S.sprung = true;
    FBLOCK.stelle(S.A, S.t, W);
    stelle();
    leiste(true);
    markDirty(true);
  }
  // the router is a chapter of its own: it takes one of these blanks where it stands and gives the story back when the board is milled; the workshop stays as it stands meanwhile. If it is
  // not set up yet one reads so and can do it from here (Falko, 24.12.2026: „Dann soll da die Info kommen, dass die Fräse noch aufgebaut werden soll.“)
  function fraesen(stelle) {
    const B = S.B,
      f = stelle ? o0.stelle : o0.fraese,
      alt = o0,
      nachher = nachFraese();
    if (!f) return;
    if (!stelle && !steht()) {
      springe(S.A.halt - 1e-4);
      S.halt = 'fraesen';
      return lauf(false);
    }
    // (set up only now it has no place in this plan: the workshop is laid out anew afterwards)
    const neu = stelle || !S.A.schritte.some(s => s.fahrt && s.fahrt.b === 'fraese'),
      weiter = () => (S.ruht ? weck(nachher) : zeig(Object.assign({}, alt, { B, kap: nachher })));
    (S.kam === 'oben' && !neu ? tu => tu() : FBLENDE)(() => {
      if (neu) schliesse();
      else ruhe();
      const r = f({ B, film: true, oben: S.kam === 'oben', neben: o0.neben !== false, weiter: 'Weiter: ' + WORT[nachher], danach: weiter, zu: () => S.ruht && schliesse() }); // prettier-ignore
      if (r === false && S.ruht) weck(nachher);
      // (one arm: it is drawn alive at the router now)
      else if (S.ruht && S.halle) GGFHALLE.ohneArm(S.halle, GGFARM.S.an);
    });
  }
  function kapitel(id) {
    const k = S.A.kapitel.find(q => q.id === id);
    // (to the router somebody brings the blanks first)
    if (id === 'fraesen' && (!k || k.t0 < 0 || !steht())) return fraesen();
    if (!k || k.t0 < 0) return;
    springe(k.t0 + 1e-4);
    K.da = false;
    if (S.kam !== 'oben') S.kam = 'auto';
    lauf(true);
  }
  // pressed the other way: the same block again from the moment its last panel lies, and the sheet reckons with it
  function presse(art) {
    const K = window.GGFKETTE,
      B = S.B,
      alt = o0,
      leimen = art === 'rahmen' ? 'rahmen' : 'zwingen';
    if (art === S.A.presse) return;
    const wege = K ? K.waehle('leimen', leimen) : Object.assign({}, alt.wege, { leimen });
    FBLENDE(() => {
      schliesse();
      zeig(Object.assign({}, alt, { B, wege, kap: null, ab: art === 'rahmen' ? 'auflegen' : 'ausrichten' }));
    });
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
  // The ground plan of this way beside the mill, the trips between its places. Falko, 25.12.2026, 0:23: „… wenn ich die Geräte umstelle, dann müssen sich natürlich auch die Wege ändern“
  function halle(ortP, A) {
    const fraese = A.fraese && steht(),
      // (V58: a stage with whole panels stands as the stage does)
      alle = [...FABLAUF.STUFEN, ...FABLAUF.NEBEN],
      gleich = ohne => alle.find(q => Object.keys(q.wege).every(k => ohne.includes(k) || q.wege[k] === S.wege[k])),
      st = gleich([]) || gleich(['platte', 'saegen']),
      G = GGFHALLE.grundriss(ortP, A, S.wege, { stufe: o0.stufe || (st ? st.id : ''), platz: GGFWERK.platz, fraese }),
      H = (S.halle = GGFHALLE.bau(ortP, G)),
      O = G.plan.ort;
    H.G.visible = false;
    S.nah = H.nah;
    S.lage = id => GGFHALLE.lage(H, id);
    S.hoch = (x, y) => GGFHALLE.hoehe(H, x, y);
    S.wo = new Map(G.F.map(f => [f.szene, f.ort]));
    // before the table in front of the rails the block is pushed over; afterwards the cart waits beside it
    if (!O.vortisch) O.vortisch = { wagen: [XT - 0.05, YT + 0.94, 90] };
    S.abseits = { x: XT - 1.5, y: YT + 1.0, az: 90 };
    const am = ([x, y, az]) => ({ x, y, az }),
      l = O.leim,
      // the block leaves the press there, the cart stands right before it
      aus = l && { rahmenpresse: [-0.55, 1.02], leimstation: [-1.62, 1.1] }[l.szene],
      im = (e, x, y) => WPREIN.welt({ x: e.x, y: e.y, az: e.az + 90 }, x, y),
      // what was put aside behind the glue stands in the way of those that come later
      lose = l && l.szene === 'leimgeraet' ? FHALLE.ORT.leim.szenen.leimgeraet.lose : null;
    if (aus) O.aus = { wagen: [...im(l, ...aus), (l.az + 90) % 360] };
    S.weg = lose && lose.map((q, i) => ({ x: l.x, y: l.y, az: l.az, r: q, um: [i ? -3 : -2.6, 0] }));
    const imWeg = S.weg && S.weg.map(({ r, um }) => ({ ...am([...im(l, (r[0] + r[1]) / 2 + um[0], (r[2] + r[3]) / 2), l.az]), w: r[1] - r[0], d: r[3] - r[2] })); // prettier-ignore
    S.regal = [];
    const weg = (a, b, was, o) => {
      const w = FHALLE.weg(G.plan, a, b, { was, ...o }),
        p = q => am(q.startsWith('park:') ? G.plan.park[q.slice(5)] : O[q].wagen);
      return w && { P: w.P, m: w.m, von: p(a), nach: p(b), z: S.hoch };
    };
    let geleimt = false;
    FBLOCK.fahrten(A, {
      ort: FHALLE.ortVon,
      fraese: fraese && !!O.fraese,
      weg(a, b, was, s) {
        const steht = [];
        geleimt ||= a === 'leim';
        if (geleimt && imWeg) steht.push(...imWeg);
        // (V52: until then the little table and the rack stand where the scene has them)
        else if (lose) for (const q of lose) steht.push({ ...am([...im(l, (q[0] + q[1]) / 2, (q[2] + q[3]) / 2), l.az]), w: q[1] - q[0], d: q[3] - q[2] }); // prettier-ignore
        // (the drying rack waits before the cabinet)
        if (s && s.szene === 'schrank') steht.push({ ...am([...im(O[b], 0, 1.05), O[b].az]), w: 0.66, d: 1.3 });
        // (glued right before the rails two people carry it over)
        if (was === 'block') return S.nah ? null : weg(O.aus ? 'aus' : a, 'vortisch', was);
        return O[a] && O[b] ? weg(a, b, was, steht.length ? { steht } : null) : null;
      },
      // somebody fetches the cart for the block (at the press the scene itself shows that)
      holt: () => (S.nah || l.szene === 'rahmenpresse' ? null : weg('vortisch', O.aus ? 'aus' : 'leim', 'block')),
      // (V52: the trolley for the boards, once the lift table has brought the block)
      wagen: () => (G.plan.park && G.plan.park.bretter ? weg('park:bretter', 'saege', 'bretter') : null),
      richte: GGFWAGEN.richte,
      dauer: f => GGFWAGEN.dauer(f),
      ueber: GGFHALLE.worte(H),
    });
    // V65: goggles on, ear defenders on, before the first motor runs; where the board with the hooks is in nobody's way
    FLADEN.dazu(A, FBLOCK.zeiten, (id, art) => {
      const e = O[id],
        w = e.wagen;
      // (under the drum the board goes to the other side: from there it is a longer way)
      if (id !== 'trommel' || art !== 'bringt')
        return Math.hypot(w[0] - e.x, w[1] - e.y) + (/^(kreis|bank)$/.test(id) ? 0.5 : -0.4); // (round the table)
      const P = FLADEN.weg(FHALLE.hindernisse(G.plan), im(e, 0.07, -1.2), w);
      return P ? FLADEN.lang(P) : 3;
    });
    FSCHUTZ.dazu(A, FBLOCK.zeiten);
    // (home from the packing table: as long as the way out is)
    FKOMMEN.dazu(A, FBLOCK.zeiten, { d: 5.4 });
    S.schutz = FSCHUTZ.platz(G.plan, A, GGFHALLE.daecher(ortP), GGFHALLE.tore(ortP));
  }
  function zeig(o = {}) {
    const ortP = ortSaege();
    if (!ortP) return false;
    if (S.an || S.ruht) schliesse();
    o0 = o;
    const we = (S.wege = FABLAUF.passend(o.wege || FABLAUF.STUFEN[0].wege)),
      B = (S.B = Object.assign({}, FBLOCK.brett(FBRETT.ok(o.B || {}), we))), // (V58: whole panels make it a few millimetres shorter)
      plan =
        FABLAUF.weg(
          FABLAUF.SCHRITTE.find(q => q.id === 'saegen'),
          we.saegen
        ).plan || {};
    if (we['planen-o'] !== 'cnc') B.mehr = we.zugabe || 0; // (so many millimetres thicker the blanks are sawn)
    // (a table saw leans no further than 45 degrees: a flatter bevel is for the router)
    if (we.schweizer !== 'cnc' && B.winkel < 45) Object.assign(B, { winkel: 45, flach: true });
    const lang = wege =>
      FABLAUF.rechne({
        B,
        wege,
        plan: o.plan,
        zahlen: o.zahlen,
        tempo: o.tempo,
        gut: o.gut,
        laden: o.laden,
        liter: o.liter,
        satz: o.satz,
      });
    S.zeit = { jetzt: lang(we), heute: lang(FABLAUF.STUFEN[0].wege) };
    const trommel = GGFWERK.platz('trommel');
    S.plane = !!(trommel && trommel.heute && WORKS.covered && WORKS.covered('sander'));
    const MIN = Object.fromEntries(S.zeit.jetzt.schritte.map(q => [q.id, q.m])),
      A = (S.A = FBLOCK.ablauf(B, {
        rauch: B.holz === 'raeucher',
        presse: we.leimen === 'zwingen' ? 'zwingen' : 'rahmen',
        klotz: !!plan.klotz,
        laden: o.laden, // (where the panels come from says how long they are)
        hobeln: /^(hobel|fein)$/.test(we.format),
        motor: we.saegen === 'mass',
        fraese: we['planen-o'] === 'cnc',
        hand: FHANDW.schritte(B, we, id => MIN[id] || 0),
        plane: S.plane,
        wege: we,
        min: id => MIN[id] || 0,
        schutz: true,
      }));
    // (the block was planed: its slices have clean sides; V47: a groove round it has broken their edges, too)
    for (const q of A.schritte)
      if (q.kap === 'hand') Object.assign(q, { glatt: /^(hobel|fein)$/.test(we.format), kantig: we.kante === 'vnut' });
    halle(ortP, A);
    A.id = String(Date.now() + random());
    A.von = new Map(A.schritte.map(s => [s.id, s]));
    A.dKlotz = A.P.klotz ? A.von.get('klotz').d : 0;
    A.halte = A.fraese ? [A.halt] : [];
    S.E = plaetze(A);
    S.t = A.von.has(o.ab)
      ? A.von.get(o.ab).t0 + 1e-4
      : o.kap
        ? max(0, A.kapitel.find(k => k.id === o.kap).t0) + 1e-4
        : 0;
    Object.assign(S, {
      an: true,
      ruht: false,
      offen: false,
      fertig: false,
      halt: '',
      gleich: 0,
      kam: o.oben ? 'oben' : 'auto',
      tempo: !!o.oben === !!S.oben ? S.tempo : o.oben ? 2 : 1,
      oben: !!o.oben,
      nb: null,
      uhr: 0,
      dunkel: 0,
      oel: 0,
      ort: ortP,
      koepfe: !!o.koepfe,
      fern: 0,
    });
    W = {};
    vor = null;
    FBLOCK.stelle(A, S.t, W);
    R = bau(B);
    R.G.position.copy(S.halle.G.position);
    R.G.quaternion.copy(S.halle.G.quaternion);
    R.G.visible = false;
    scene.add(R.G);
    R.G.updateMatrixWorld(true);
    GGFWERK.legen(R.H, k => GGFHALLE.lage(S.halle, k === 'saege' ? 'kreis' : k));
    leisteBau();
    EL.hidden = false;
    document.body.dataset.ggfblock = '1';
    GGFZWEI.sonst(unterwegs);
    S.gleichLauf = o.lauf !== false;
    S.bau = arbeiten();
    S.msHalle = 0;
    leiste(true);
    KERN.emit('fertigung:block', { an: true });
    if (o.gleich) aufbau(1e9);
    markDirty(true);
    return true;
  }
  // What is to be set up before it begins, a piece at a time: machine after machine, the first picture of every scene. Meanwhile one still sees the garden, and reads that it is being done
  function arbeiten() {
    const L = R.H.stufen.map(() => () => GGFWERK.weiter(R.H));
    L.push(() => GGFWERK.bereit(R.H));
    if (R.vortisch) L.push(() => {
      R.G.add(R.vortisch);
      GGFHALLE.bild(S.halle, 'vortisch', 'steht', [R.vortisch]);
      R.vortisch.removeFromParent();
    }); // prettier-ignore
    for (const [id, E] of S.E) for (const e of E) if (e.szene) L.push(() => szenenbild(id, e, e.bis < W.i));
    for (const s of S.A.schritte) if (s.laden) L.push(() => GGFLADEN.vor(R.L, s));
    // V65: who stands where in every step, then the ways in between
    S.gang = null;
    const D = [];
    for (const [i, s] of S.A.schritte.entries())
      L.push(() => {
        // (from grit to grit he stands where he stood: the sanding is dear to draw)
        const v = /^k\d+$/.test(s.id) && S.A.schritte.findIndex(q => /^(g120|k\d+)$/.test(q.id)),
          [a, e] = v !== false && v < i ? [0, 1].map(k => [0, 1].map(p => D[v][p][k])) : [werSteht(s, 0.004), werSteht(s, 0.996)]; // prettier-ignore
        D[i] = [0, 1].map(p => [a[p], e[p]]);
        // (he goes away in the middle of it: when, and where he is by then)
        for (const p of [0, 1])
          if (a[p] && !e[p])
            for (let u = 0.05; u < 0.99; u += 0.05) {
              const q = werSteht(s, u)[p];
              if (!q) break;
              D[i][p].fort = { u, von: q };
            }
      });
    L.push(() => gehwege(D));
    return L;
  }
  function aufbau(ms) {
    const t0 = performance.now(),
      L = S.bau;
    if (!L) return;
    while (L.length && performance.now() - t0 < ms) L.shift()();
    S.msHalle += performance.now() - t0;
    // (V52: it does not begin before those it is about can be seen)
    if (
      !L.length &&
      ms < 1e6 &&
      !GGFZWEI.da() &&
      performance.now() < (S.wartDa = S.wartDa || performance.now() + 5000)
    ) {
      MOTION.bis = performance.now() + 120;
      return;
    }
    S.wartDa = 0;
    if (L.length) {
      leiste();
      MOTION.bis = performance.now() + 120;
      return markDirty();
    }
    S.bau = null;
    if (ms > 1e6) beginne();
    else FBLENDE(beginne);
  }
  // everything stands: now the picture goes there
  function beginne() {
    if (!S.an || S.offen) return;
    S.offen = true;
    R.G.visible = S.halle.G.visible = true;
    GGFHALLE.raum(S.ort, S.halle);
    GGFZWEI.hol();
    kameraHer();
    balken();
    FBLOCK.stelle(S.A, S.t, W);
    stelle();
    fahre(0);
    frei();
    warmUp(S.halle.G);
    warmUp(R.G);
    lauf(S.gleichLauf);
    markDirty(true);
  }
  function kameraHer() {
    MERK.fn = CAMSET.fn;
    CAMSET.fn = kamera;
    MERK.schatten = CAMSET.schatten;
    MERK.cam = { fov: cam.fov, near: cam.near };
    K.da = false;
    K.neu = true;
    K.bild = '';
    schattenUm();
  }
  function kameraWeg() {
    BAUMLICHT.BLICK.value.w = BAUMLICHT.AST.value = 0;
    CAMSET.fn = MERK.fn;
    CAMSET.schatten = MERK.schatten;
    cam.fov = MERK.cam.fov;
    cam.near = MERK.cam.near;
    cam.updateProjectionMatrix();
  }
  // the sun's shadows fall round the place one looks at: the workshop may be thirty metres long
  function schattenUm() {
    R.G.localToWorld(mitte(p1));
    CAMSET.schatten = [p1.x, -p1.z, !R.spielt || S.kam === 'ganz' || S.kam === 'oben' ? 18 : 11];
  }
  // V52: from above there are no beams before the picture (unless one wants to see them)
  function balken(kam = S.kam) {
    const O = window.GGWOBEN,
      B = window.GGWB;
    if (O) O.balken((S.an || S.ruht) && kam === 'oben' && !(B && B.merk.balken), 'film');
  }
  KERN.on('fertigung:kamera', d => balken(d.kam));
  const zu = () => S.an && FBLENDE(schliesse);
  // the router plays: the film waits, everything stays where it is
  function ruhe() {
    if (S.bau) aufbau(1e9);
    S.an = S.lauf = false;
    S.ruht = true;
    FTON.still();
    GGFHAND.aus();
    GGFZWEI.aus();
    GGFHALLE.sicht(S.halle, [], []);
    K.wo.set(99, 0, 0);
    kameraWeg();
    EL.hidden = true;
    delete document.body.dataset.ggfblock;
    KERN.emit('fertigung:block', { an: false });
    markDirty(true);
  }
  // (its camera looks across the lane: what stands before it there is left out, asked once a shot)
  function wartet(dt) {
    konto();
    if (S.nebenSicht) return;
    const o = S.halle.plan.ort.fraese;
    S.uhr += dt;
    R.G.worldToLocal(p1.copy(cam.position));
    const d = K.wo.distanceTo(p1);
    if (!o || d < 0.25 || (d < 1 && S.uhr - K.uhr < 0.3)) return;
    K.uhr = S.uhr;
    K.wo.copy(p1);
    if (window.GGFRAESE && window.GGFRAESE.S.kam === 'oben') return GGFHALLE.sicht(S.halle, [], []);
    GGFHALLE.sicht(S.halle, [[p1.x, -p1.z, p1.y]], [[o.x, o.y, 1], ...koepfe()]);
  }
  // ---- V52: somebody works on while the router cuts ----
  // (Falko, 27.12.2026: „… während die automatische Fräse zum Beispiel läuft, der Mensch natürlich in der Zeit was anderes machen kann … arbeitet am Brett, was eben vorher gerade rauskam …
  // Er muss ja nicht bloß zuschauen.“) The steps after the router go on with the board before it, at their own places; the router's film (gg/gg_fertigung_fraese.js) says when, and has the camera
  // unless it asks for this one's. When it is done the story goes on where this has come to.
  function nebenVor() {
    const k = S.ruht && R && S.A.kapitel.find(q => q.id === nachFraese());
    if (!k || !(k.t0 >= 0)) return false;
    // (the night in the box is not for in between, the end of the story neither)
    const e = S.A.kapitel.find(q => q.id === 'rauch' && q.t0 >= 0),
      ende = (e ? e.t0 : S.A.d) - 0.05;
    if (S.nb === null) S.nb = k.t0 + 1e-4;
    S.nbEnde = ende;
    return S.nb < ende - 0.3;
  }
  function nebenBild(dt) {
    S.t = S.nb;
    FBLOCK.stelle(S.A, S.t, W);
    stelle();
    R.gesicht.male(0, S.oel || 0, R.hirn.fertig);
    R.mBrett.roughness = 0.66 - 0.26 * (S.oel || 0);
    haende(dt);
  }
  // where he will stand when he goes on there: [x, y, z, heading] of the site
  function nebenOrt() {
    if (!nebenVor()) return null;
    nebenBild(0);
    return GGFZWEI.wo(0);
  }
  // … and the way there on foot, round the machines: site coordinates
  function gang(a, b) {
    const P = S.halle.P,
      [p, q] = [a, b].map(v => WPREIN.lokal(P, v[0], v[1])),
      // (the carts, too, as they stand just now)
      K2 = Object.values(R.W.W)
        .filter(e => e.G.visible && !KASTEN.setFromObject(e.G).isEmpty())
        .map(() => {
          const { min: u, max: o } = KASTEN,
            E = [[u.x, u.z], [o.x, u.z], [o.x, o.z], [u.x, o.z]].map(e => WPREIN.lokal(P, e[0], -e[1])); // prettier-ignore
          return [min(...E.map(e => e[0])), max(...E.map(e => e[0])), min(...E.map(e => e[1])), max(...E.map(e => e[1]))]; // prettier-ignore
        });
    return FHALLE.zuFuss(S.halle.plan, p, q, K2).map(v => WPREIN.welt(P, v[0], v[1]));
  }
  function neben(dt) {
    if (!nebenVor()) return null;
    S.uhr += dt;
    S.nb = min(S.nbEnde, S.nb + min(dt, 0.1) * S.tempo);
    // (sanders run and make their dust only while the film runs)
    S.lauf = dt > 0;
    nebenBild(dt);
    staub(min(dt, 0.05));
    S.lauf = false;
    return W.s;
  }
  // this film's own view of it (neu: a cut)
  function nebenKamera(dt, neu) {
    if (!S.ruht || !R) return false;
    if (neu) Object.assign(K, { da: false, neu: true, bild: '' });
    S.nebenSicht = true;
    if (dt) {
      fahre(min(dt, 0.1));
      if (K.neu) frei();
    }
    return setze();
  }
  function nebenAus() {
    if (!S.nebenSicht) return;
    S.nebenSicht = false;
    BAUMLICHT.BLICK.value.w = BAUMLICHT.AST.value = 0;
    K.wo.set(99, 0, 0);
  }
  function weck(kap) {
    GGFHALLE.ohneArm(S.halle, false);
    S.an = true;
    S.ruht = false;
    S.halt = '';
    GGFZWEI.hol();
    kameraHer();
    EL.hidden = false;
    document.body.dataset.ggfblock = '1';
    const k = S.A.kapitel.find(q => q.id === kap);
    // (V52: what was done meanwhile is done)
    springe(S.nb !== null ? S.nb : (k && k.t0 >= 0 ? k.t0 : S.A.halt) + 1e-4);
    S.nb = null;
    S.nebenSicht = false;
    // (as one looked at the router one goes on looking)
    const kam = window.GGFRAESE && window.GGFRAESE.S.kam;
    if (kam === 'oben' || S.kam === 'oben') S.kam = kam === 'oben' ? 'oben' : 'auto';
    fahre(0);
    lauf(true);
    KERN.emit('fertigung:block', { an: true });
    markDirty(true);
  }
  function schliesse() {
    if (!S.an && !S.ruht) return;
    const kam = S.offen && !S.ruht;
    S.an = S.lauf = S.ruht = S.offen = false;
    S.bau = null;
    balken();
    konto();
    FTON.still();
    GGFHAND.aus();
    GGFZWEI.aus();
    GGFHALLE.raum(null);
    if (kam) kameraWeg();
    if (R) {
      // (off the graphics card while all of it still hangs together: the scene that played last was left there each time)
      FSTOFF.frei(R.G);
      GGFWERK.frei(R.H);
      GGFSTAT.frei(R.X);
      GGFWAGEN.frei(R.W);
      GGFSCHUTZ.frei(R.schutz);
      GGFLADEN.frei(R.L);
      // (the saw's three bodies stay for the next time)
      for (const e of [R.stange, R.kurbel, R.knopf, R.motor]) if (e) e.removeFromParent();
      for (const g of [R.bett, R.kopf, R.einheit]) g.removeFromParent();
      R.G.removeFromParent();
      FSTOFF.frei(R.G);
      for (const m of [R.mHirn, R.mLang, R.mBrett, ...R.eigen]) m.dispose();
      for (const t of [R.hirn.tex, R.lang.tex, R.gesicht.tex, R.dunkel && R.dunkel.tex]) if (t) t.dispose();
      R = null;
    }
    if (S.halle) GGFHALLE.frei(S.halle);
    S.halle = null;
    if (EL) EL.hidden = true;
    delete document.body.dataset.ggfblock;
    KERN.emit('fertigung:block', { an: false });
    markDirty(true);
  }
  KERN.tick(dt => {
    if (S.an) schritt(dt);
    else if (S.ruht) wartet(dt);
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
    lichte,
    neben,
    // (what the two have on while the router plays: gg/gg_fertigung_fraese.js)
    schutz: () => (S.ruht && W.s && W.s.schutz) || null,
    nebenOrt,
    nebenKamera,
    nebenAus,
    gang,
    kamera: kameraWahl,
    fertig: () => aufbau(1e9), // (tests: all of it set up at once)
    ort: ortSaege,
    // (tests: where in the picture the heads of those at work are, −1 … 1)
    imBild: () =>
      GGFZWEI.WER.map(w => window.GGHAND && window.GGHAND.figur(w))
        .filter(F => F && F.da() && F.g.visible && F.rig)
        .map(F => {
          const v = KV[4].setFromMatrixPosition(F.rig.n.Head.b.matrixWorld).project(cam);
          return v.z < 1 ? [+v.x.toFixed(2), +v.y.toFixed(2)] : null;
        }),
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
