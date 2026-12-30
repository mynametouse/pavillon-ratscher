// ===================== echt-bauen spiel: life on the building site (GGLEBEN) =====================
// Falko, 22.12.2026: „… extrem genau und dennoch gut spielbar mit Spaßeffekt“. While a building goes up – watched or built by hand – the
// four talk now and then (gg_schau_texte.js: dry, friendly, right in the trade), take a break with the flask, look up when the roof's
// frame stands (the topping-out: a wreath with ribbons is drawn up, a speech in rhyme, shards for luck) and stand before it at the end
// of the day: a small card says what was done. In „Selbst bauen“ small games of skill reward good handiwork – the hammer at the right
// moment, the bubble in the middle –, and every phase brings a badge. Nothing here holds the work up, nothing can be lost, all of it can
// be switched off („Nur bauen“).
// It only listens: the events of the stage (docs/plans/auftraege/echt-bauen.md) come through KERN; the page around it is handed in, so
// that it runs in the app (gg_schau_spiel.js) and on the workbench (tools/werkbank/). The arithmetic is in gg_leben_rein.js.
//   GGLEBEN.umgebung({ stage, cam, scene, V, mat, dirty, save, heute, … })   GGLEBEN.verbinde(KERN)
//   GGLEBEN.probe(art, { an, mass, taste }) → { start(), taste(down), fertig(cb), schlag(cb), abbrechen(), … } | null   for gg_mitbau.js:
//       null – there is no game for this movement, or „Nur bauen“ is on: go on as if it did not exist. cb({ guete 0…1, sitzt, perfekt })
//   GGLEBEN.feiert()         true during the topping-out – a stage that likes may wait for it; GGLEBEN.blick() → [x, y, z] of the wreath then
//   GGLEBEN.einstellung(k, v)   'sprueche' | 'ton' | 'probe' – switches, kept in pav-leben-v1
// Tells (KERN.emit), for whoever wants to use it – figures may look or wave: 'leben:schauen' { an, dauer }, 'leben:zeichen' { wer, art },
//   'leben:richtfest' { an, dauer }, 'leben:pause' { dauer }, 'leben:abzeichen' { phase, name, stern }, 'leben:probe' { art, guete, sitzt }
import * as THREE from 'three';
import { GGTEXTE } from './gg_schau_texte.js';
import { GGLREIN } from './gg_leben_rein.js';
import { GGTON } from './gg_schau_ton.js';
import { GGFINGER } from './gg_finger.js';
export const GGLEBEN = (() => {
  const LEER = {
    stage: null,
    cam: null,
    scene: null,
    V: (x, y, z) => new THREE.Vector3(x, z, -y),
    mat: null,
    dirty: () => {},
    save: null,
    heute: () => '',
    wetter: () => null,
    stunde: () => null,
    hell: () => undefined,
    kopf: () => null, // where the head of person w is [x, y, z] – the stage's figures
    da: () => true, // natur-trupp: is person w on the site
    satz: () => '', // natur-trupp: how long this crew takes („Zu zweit in 5 Tagen fertig. …“)
    boden: () => 0,
    hund: () => null, // { name, x, y } if he is about
    bau: () => null, // the building shown (id): { plan, typ, name, first: [x, y, z] where the wreath may hang, mitte: [x, y, z] }
  };
  let U = LEER,
    KERN = null,
    aus = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const NAMEN = GGTEXTE.LEUTE.map(l => l.name);
  // ---------------- what is kept ----------------
  const KEY = 'pav-leben-v1';
  const DEF = () => ({ v: 1, an: { sprueche: true, ton: true, probe: true }, abz: {}, alt: [] });
  const gut = v =>
    !!v &&
    typeof v === 'object' &&
    v.v === 1 &&
    !!v.an &&
    typeof v.an === 'object' &&
    GGLREIN.abzeichenOk(v.abz) &&
    Array.isArray(v.alt) &&
    v.alt.length <= 400;
  let K = DEF();
  function lade() {
    if (!U.save) return;
    if (!U.save.keys().some(k => k.key === KEY))
      U.save.key(KEY, {
        owner: 'Echt bauen: Bauabzeichen, Sprüche, Schalter',
        kind: 'json',
        def: null,
        check: v => v === null || gut(v),
      });
    const v = U.save.get(KEY);
    if (!gut(v)) return;
    K = { v: 1, an: { ...DEF().an }, abz: { ...v.abz }, alt: v.alt.filter(i => Number.isInteger(i) && i >= 0) };
    for (const k of Object.keys(K.an)) if (typeof v.an[k] === 'boolean') K.an[k] = v.an[k];
  }
  const sichere = () => U.save && U.save.set(KEY, K);
  function einstellung(k, v) {
    if (!(k in K.an)) return undefined;
    if (v !== undefined) {
      K.an[k] = !!v;
      if (k === 'ton') GGTON.an(K.an.ton);
      if (k === 'sprueche' && !v) for (const b of BL) zu(b);
      sichere();
    }
    return K.an[k];
  }
  // ---------------- the state of one building ----------------
  const neuS = () => ({
    an: false,
    art: 'zuschauen',
    name: '',
    typ: '',
    plan: null,
    t: 0, // real seconds since it began
    frei: 0, // from when on somebody may speak again
    letzt: -1,
    gesagt: new Set(),
    schritt: null,
    nr: 0,
    n: 0,
    phase: '',
    wo: [null, null, null, null], // where each of them works: { an, n }
    hoch: null, // the highest point worked on
    mitte: null,
    first: null, // where the wreath hangs
    geraet: false, // a machine or a device: no topping-out
    gerichtet: false,
    geschafft: new Set(), // the phases finished by hand
    feier: null,
    pause: false,
    tempo: 1,
    guete: [], // of the games in this phase
    alleGuete: [],
    abz: [], // new badges in this building
    hund: 0,
    wasser: false,
    spaet: [], // [{ t, fn }] what is due later
    zahl: { sprueche: 0, teile: 0, kg: 0, schritte: 0 },
    ende: 0,
    fertig: false, // the last step is done
    zu: false, // the show is closed
  });
  let S = neuS();
  const spaeter = (s, fn) => S.spaet.push({ t: S.t + s, fn });
  const emit = (n, d) => KERN && KERN.emit(n, d);
  // ---------------- hand signs: a small drawing in the bubble (the figures belong to the stage) ----------------
  const ZEI = {
    winken:
      'M7 13V7.2a1.3 1.3 0 0 1 2.6 0V12M9.6 11V5.4a1.3 1.3 0 0 1 2.6 0V11M12.2 11V6.4a1.3 1.3 0 0 1 2.6 0V12M14.8 9a1.3 1.3 0 0 1 2.6 0v5.5c0 3.2-2 5.5-5 5.5-2.6 0-3.8-1.2-5-3.4L5 12.6c-.5-1 .9-2 1.8-1l1.4 1.6M19.5 4.5c1 .8 1.6 1.9 1.7 3.2M4.6 4.4C3.6 5.2 3 6.3 2.9 7.6',
    daumen:
      'M7.5 11v8.5M4 11h3.5v8.5H4zM7.5 11.6 11.4 4c1.8 0 2.6 1.3 2.2 3l-.8 3h5.3c1.3 0 2.1 1.1 1.8 2.3l-1.4 5.4c-.3 1.1-1.1 1.8-2.3 1.8H7.5',
    prost:
      'M6 8h9.5v8.6a2.4 2.4 0 0 1-2.4 2.4H8.4A2.4 2.4 0 0 1 6 16.6zM15.5 10h1.7a2.3 2.3 0 0 1 0 4.8h-1.7M8.3 4.2v1.6M10.8 3.4v2.4M13.3 4.2v1.6',
    pfote:
      'M8.2 13.2c1.2-1.5 5.4-1.5 6.6 0 1 1.3 2.4 2 2.2 3.7-.2 1.8-2.200 2-3.500 1.600-1.300-.4-2.700-.4-4 0-1.300.4-3.300.2-3.500-1.600-.2-1.700 1.200-2.400 2.200-3.700zM5.200 10.500a1.300 1.800 0 1 0 .1 0M9.300 7a1.300 1.900 0 1 0 .1 0M14 7a1.300 1.900 0 1 0 .1 0M18.200 10.500a1.300 1.800 0 1 0 .1 0',
  };
  const zeichen = n => (ZEI[n] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ZEI[n]}"/></svg>` : '');
  // ---------------- the speech bubbles ----------------
  const BL = []; // one per person
  const P3 = new THREE.Vector3();
  let kiste = null; // the box all of it lies in
  function box() {
    if (kiste || !U.stage) return kiste;
    kiste = document.createElement('div');
    kiste.id = 'ggleben';
    U.stage.parentNode && U.stage !== document.body
      ? U.stage.parentNode.appendChild(kiste)
      : U.stage.appendChild(kiste);
    return kiste;
  }
  // the stage has panels of its own (gg/gg_schau_ui.js: the card on the right, the bar at the bottom), building by hand another card, folded
  // while one works (gg/gg_mitbau.js): what is left for ours, in pixels; k: a folded card, a bubble goes below it
  const FREI = { r: 0, u: 0, n: 0, k: null };
  const TAFEL = ['#ggschau .gg-schau-karte', '#ggmit .gg-mit-karte'];
  const such = L => (document.querySelector ? L.map(s => document.querySelector(s)).find(e => e) || null : null);
  function platz() {
    const q = e => {
        const r = e && e.getBoundingClientRect ? e.getBoundingClientRect() : null;
        return r && r.width > 40 && r.height > 20 ? r : null;
      },
      W = window.innerWidth,
      e = such(TAFEL),
      k = q(e),
      klein = !!k && !!e.classList && e.classList.contains('zu') && k.height < window.innerHeight * 0.34;
    FREI.r = k && !klein && k.left > W * 0.5 ? Math.max(0, W - k.left) : 0;
    FREI.k = klein ? { x: k.left, y: k.bottom } : null;
    FREI.u = q(such(['#ggschau .gg-schau-leiste'])) ? 150 : 0;
    FREI.n = q(such(['#ggschau .gg-schau-namen'])) ? 25 : 0; // the name tags sit where the bubble's tip would
    if (kiste && kiste.style.setProperty) kiste.style.setProperty('--gle-r', FREI.r + 'px');
    if (kiste) kiste.classList.toggle('namen', FREI.n > 0);
  }
  // two small switches in the stage's bar, before „Kamera folgt“ (building by hand: on the card of the step): the talk, the sounds
  const KN = {
    sprueche: ['M2.5 3.5h11v7h-6l-3 2.6v-2.6h-2z', 'Sprüche der vier'],
    ton: [
      'M3 6.2h2.4L8.5 3.6v8.8L5.4 9.8H3zM10.6 5.8a3 3 0 0 1 0 4.4M12.3 4.2a5.4 5.4 0 0 1 0 7.6',
      'Klang der Baustelle',
    ],
  };
  function leiste() {
    const L = such(['#ggschau .gg-schau-tasten', '#ggmit .gg-mit-karte header']);
    if (!L || L.querySelector('.gle-knopf')) return;
    const vor = L.querySelector('[data-s="kamera"],[data-m="karte"]'),
      sm = L.querySelector('[data-m="karte"]') ? ' sm' : '';
    for (const k of Object.keys(KN)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `gg-sq${sm} gle-knopf`;
      b.dataset.gle = k;
      b.title = KN[k][1] + ' an oder aus';
      b.setAttribute('aria-label', KN[k][1]);
      b.setAttribute('aria-pressed', String(K.an[k]));
      b.innerHTML = `<svg class="gg-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${KN[k][0]}"/></svg>`;
      b.addEventListener('click', e => {
        e.stopPropagation();
        klick(e);
        b.blur();
      });
      L.insertBefore(b, vor);
    }
  }
  function blase(w) {
    if (BL[w]) return BL[w];
    const el = document.createElement('div');
    el.className = 'gle-blase gle-p' + w;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<b>${NAMEN[w]}</b><i></i><span></span>`;
    el.hidden = true;
    box().appendChild(el);
    return (BL[w] = {
      w,
      el,
      txt: el.lastChild,
      zei: el.querySelector('i'),
      bis: 0,
      an: false,
      x: 0,
      y: 0,
      b: 0,
      h: 0,
      neu: true,
    });
  }
  const lesezeit = t => Math.max(2.6, Math.min(5.6, 1.5 + t.length * 0.062));
  function sage(w, text, o = {}) {
    if (!K.an.sprueche || !text || !box()) return 0;
    platz();
    const b = blase(w),
      d = o.dauer || lesezeit(text);
    if (!o.chor) for (const q of BL) if (q && q !== b && q.an) zu(q);
    b.txt.textContent = text;
    b.zei.innerHTML = zeichen(o.zeichen);
    b.el.classList.toggle('mit', !!ZEI[o.zeichen]);
    b.el.hidden = false;
    b.el.classList.remove('weg');
    b.an = true;
    b.neu = true;
    b.bis = S.t + d;
    S.letzt = w;
    S.zahl.sprueche++;
    S.sagt = { w, text, t: S.t };
    // at twice or four times the speed they talk less, not faster
    S.frei = b.bis + (o.kurz ? 1 : (4.5 + Math.random() * 6) * Math.min(1.8, 0.8 + 0.1 * S.tempo));
    emit('leben:sagt', { wer: w, text });
    return d;
  }
  function zu(b) {
    if (!b || !b.an) return;
    b.an = false;
    b.el.classList.add('weg');
    setTimeout(() => {
      if (!b.an) b.el.hidden = true;
    }, 260);
  }
  // the head of who speaks: the stage's figure, else a step beside where he works
  function kopf(w) {
    const k = U.kopf(w);
    if (k) return k;
    const p = S.wo[w];
    if (p) {
      const n = p.n || [0, 0],
        x = p.an[0] + n[0] * 0.62,
        y = p.an[1] + n[1] * 0.62;
      return [x, y, Math.max(U.boden(x, y) + 1.85, p.an[2] > 2.1 ? p.an[2] + 0.45 : 0)];
    }
    if (S.mitte) return [S.mitte[0] + (w - 1.5) * 0.8, S.mitte[1] + 1.2, S.mitte[2] + 1.85];
    return null;
  }
  function stelleBlasen() {
    const st = U.stage,
      cam = U.cam;
    if (!st || !cam) return;
    const W = st.clientWidth || window.innerWidth,
      H = st.clientHeight || window.innerHeight,
      da = [];
    for (const b of BL) {
      if (!b || !b.an) continue;
      if (S.t > b.bis) {
        zu(b);
        continue;
      }
      if (b.neu) {
        b.b = b.el.offsetWidth;
        b.h = b.el.offsetHeight;
      }
      const k = kopf(b.w);
      let x = W / 2,
        y = H * 0.3,
        fern = true;
      if (k) {
        P3.set(k[0], k[2] + 0.12, -k[1]).project(cam);
        const hinten = P3.z > 1;
        x = ((hinten ? -P3.x : P3.x) * 0.5 + 0.5) * W;
        y = hinten ? H * 0.34 : (0.5 - P3.y * 0.5) * H;
        fern = hinten || P3.x < -1 || x > W - FREI.r || P3.y < -1 || P3.y > 1;
      }
      if (!fern) y -= FREI.n;
      const hx = x;
      x = Math.max(b.b / 2 + 14, Math.min(W - FREI.r - b.b / 2 - 14, x));
      // (below a badge that is being shown, below the folded card)
      const oben = Math.max(AB ? 156 : 78, FREI.k && x + b.b / 2 > FREI.k.x - 8 ? FREI.k.y + 10 : 0);
      y = Math.max(b.h + oben, Math.min(H - Math.max(170, FREI.u + 14), y));
      // smooth: the figure bobs while it works, the bubble does not
      if (b.neu) {
        b.x = x;
        b.y = y;
        b.neu = false;
      } else {
        b.x += (x - b.x) * 0.16;
        b.y += (y - b.y) * 0.16;
      }
      b.fern = fern;
      // the tip points at the head, also where the bubble had to keep off the edge
      b.tx = Math.round(Math.max(20 - b.b / 2, Math.min(b.b / 2 - 20, hx - b.x)));
      da.push(b);
    }
    // two that would lie over each other: the upper one makes room
    da.sort((a, b) => b.y - a.y);
    for (let i = 1; i < da.length; i++)
      for (let j = 0; j < i; j++) {
        const a = da[j],
          b = da[i];
        if (Math.abs(a.x - b.x) < (a.b + b.b) / 2 + 6 && b.y > a.y - a.h - 8 && b.y - b.h < a.y)
          b.y = Math.max(b.h + 78, a.y - a.h - 10);
      }
    for (const b of da) {
      b.el.style.transform = `translate3d(${Math.round(b.x)}px,${Math.round(b.y)}px,0) translate(-50%,-100%)`;
      if (b.tz !== b.tx && b.el.style.setProperty) b.el.style.setProperty('--tx', (b.tz = b.tx) + 'px');
      b.el.classList.toggle('fern', b.fern);
    }
  }
  // ---------------- who says what ----------------
  function lage(extra) {
    const s = S.schritt,
      hd = U.hund();
    return Object.assign(
      {
        wetter: U.wetter(),
        stunde: U.stunde(),
        hell: U.hell(),
        phase: S.phase,
        nr: S.nr,
        n: S.n,
        text: s
          ? [s.titel, s.was]
              .concat(s.material || [])
              .join(' ')
              .toLowerCase()
          : '',
        typ: S.typ || S.name,
        art: S.art,
        gesagt: S.gesagt,
        dort: DORT(),
        zuletzt: S.letzt,
        hund: (hd && hd.name) || 'Hasso',
      },
      extra
    );
  }
  // natur-trupp: of the four who talk those who are there; the k-th of them
  const DORT = () => GGTEXTE.LEUTE.map((l, w) => w).filter(w => U.da(w)),
    der = k => {
      const L = DORT();
      return L.includes(k) || !L.length ? k : L[k % L.length];
    };
  function spruch(extra, o = {}) {
    if (!K.an.sprueche) return null;
    if (extra && extra.nur != null) extra = { ...extra, nur: der(extra.nur) };
    const q = GGLREIN.waehle(lage(extra));
    if (!q) return null;
    S.gesagt.add(q.i);
    if (o.nach) {
      // the next moment is taken: nobody else plans to speak into it
      S.frei = Math.max(S.frei, S.t + o.nach + 2.5);
      spaeter(o.nach, () => sage(q.w, q.text, o));
    } else sage(q.w, q.text, o);
    return q;
  }
  // not into somebody's words: when the bubble that stands now is gone
  const danach = s => BL.reduce((m, b) => (b && b.an ? Math.max(m, b.bis - S.t + 0.5) : m), s);
  const teilVon = id => {
    const T = S.plan && S.plan.teile;
    return (id && T && T.find(t => t.id === id)) || null;
  };
  // ---------------- the topping-out ----------------
  let KR = null; // the wreath: { g, band: [ribbon groups], t, von, bis }
  function kranz(p) {
    if (KR || !U.scene || !U.mat) return null;
    const g = new THREE.Group(),
      gruen = [U.mat({ color: 0x2f5a30, roughness: 0.95 }), U.mat({ color: 0x3f6f38, roughness: 0.95 })],
      stange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.024, 1.06, 8),
        U.mat({ color: 0xb08a58, roughness: 0.8 })
      ),
      rad = 0.34;
    g.name = 'gg-richtkranz';
    stange.position.y = 0.53;
    g.add(stange);
    const ring = new THREE.Group();
    ring.position.y = 0.68;
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.05, 8, 28), gruen[0]));
    // fir twigs round the hoop, laid along it and spread a little: slim four-sided cones, two greens, two meshes
    for (let m = 0; m < 2; m++) {
      const zw = new THREE.ConeGeometry(0.017, 0.19, 4, 1, true).translate(0, 0.07, 0),
        N = 130,
        P = [],
        NO = [],
        M = new THREE.Matrix4(),
        Q = new THREE.Quaternion(),
        E = new THREE.Euler(),
        e = zw.toNonIndexed(),
        r01 = i => {
          const v = Math.sin(i * 127.1 + m * 311.7) * 43758.5453;
          return v - Math.floor(v);
        };
      for (let i = 0; i < N; i++) {
        const a = ((i + m * 0.5) / N) * Math.PI * 2,
          um = r01(i) * Math.PI * 2, // round the hoop's own section
          r = rad + Math.cos(um) * 0.045,
          weit = 0.25 + r01(i + 500) * 0.55; // how far it stands off
        // the cone's axis: along the hoop, leaning out to where it sits
        E.set(Math.sin(um) * weit, 0, a - Math.cos(um) * weit);
        M.compose(
          new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(um) * 0.045),
          Q.setFromEuler(E),
          new THREE.Vector3(1, 0.75 + r01(i + 900) * 0.5, 1)
        );
        const k = e.clone().applyMatrix4(M);
        P.push(...k.attributes.position.array);
        NO.push(...k.attributes.normal.array);
        k.dispose();
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(NO, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
      ring.add(new THREE.Mesh(bg, gruen[m]));
      zw.dispose();
      e.dispose();
    }
    // ribbons, seen from both sides (two leaves back to back – no new material)
    const band = [];
    [0xb3302a, 0xf1ece0, 0xd9a82c, 0x2f5f9e, 0xb3302a, 0xf1ece0, 0xd9a82c].forEach((c, i) => {
      const a = -Math.PI / 2 + (i - 3) * 0.3,
        l = 0.62 + 0.14 * Math.sin(i * 2.4),
        h = new THREE.Group(),
        v = new THREE.PlaneGeometry(0.045, l, 1, 5),
        r = v.clone().rotateY(Math.PI);
      for (const q of [v, r]) {
        const A = q.attributes.position;
        for (let k = 0; k < A.count; k++)
          A.setZ(k, A.getZ(k) + Math.sin((A.getY(k) / l) * 5 + i) * 0.022 + (q === v ? 0.001 : -0.001));
        q.computeVertexNormals();
        q.translate(0, -l / 2, 0);
        h.add(new THREE.Mesh(q, U.mat({ color: c, roughness: 0.6 })));
      }
      h.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0.02);
      ring.add(h);
      band.push(h);
    });
    g.add(ring);
    // it turns its face to the eye that is there now, and stays so
    const c = U.cam && U.cam.position,
      z0 = U.boden(p[0], p[1]);
    g.rotation.y = c ? Math.atan2(c.x - p[0], c.z + p[1]) : 0;
    g.position.set(p[0], z0 + 0.6, -p[1]);
    U.scene.add(g);
    // drawn up outside the gable, set in at the top
    const m = S.mitte || p,
      dx = p[0] - m[0],
      dy = p[1] - m[1],
      l = Math.hypot(dx, dy);
    KR = {
      g,
      ring,
      band,
      t: 0,
      von: z0 + 0.6,
      bis: p[2],
      p,
      aus: l > 0.3 ? [(dx / l) * 0.55, (dy / l) * 0.55] : [0, 0],
    };
    U.dirty(true);
    return KR;
  }
  function kranzTakt(dt) {
    if (!KR) return;
    KR.t += dt;
    const u = Math.min(1, KR.t / 3),
      e = u * u * (3 - 2 * u),
      w = Math.min(1.6, 0.5 + ((U.wetter() || {}).wind || 1.5) * 0.12);
    KR.g.position.y = KR.von + (KR.bis + 0.12 * Math.min(1, (1 - u) * 8) - KR.von) * Math.min(1, e * 1.12);
    const vor = Math.min(1, Math.max(0, (1 - u) * 6));
    KR.g.position.x = KR.p[0] + KR.aus[0] * vor;
    KR.g.position.z = -(KR.p[1] + KR.aus[1] * vor);
    KR.ring.rotation.z = Math.sin(KR.t * 1.1) * 0.05 * w * (1 + (1 - e) * 2);
    for (let i = 0; i < KR.band.length; i++) {
      KR.band[i].rotation.x = (0.1 + 0.12 * Math.sin(KR.t * 1.7 + i * 0.9)) * w;
      KR.band[i].rotation.z = 0.09 * Math.sin(KR.t * 1.3 + i * 1.7) * w;
    }
    U.dirty();
  }
  function kranzWeg() {
    if (!KR) return;
    if (KR.g.parent) KR.g.parent.remove(KR.g);
    KR.g.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.material.dispose) o.material.dispose();
    });
    KR = null;
    U.dirty(true);
  }
  let SP = null; // the caption of the speech
  function tafel(verse, w) {
    platz();
    if (!SP) {
      SP = document.createElement('div');
      SP.className = 'gle-spruch';
      SP.setAttribute('role', 'status');
      SP.addEventListener('click', () => S.feier && (S.feier.i = 1e6));
      box().appendChild(SP);
    }
    SP.innerHTML = `<small>Richtspruch · ${NAMEN[w]}</small><p>${verse.map(esc).join('<br>')}</p><i>Antippen: weiter</i>`;
    SP.classList.remove('da');
    void SP.offsetWidth;
    SP.classList.add('da');
  }
  const tafelWeg = () => {
    if (SP) SP.remove();
    SP = null;
  };
  // which speech fits: glass, a sauna, a roof on posts, a house – and a short one for what stands within an afternoon
  function spruchVon() {
    const y = S.typ.toLowerCase(),
      t = (S.typ + ' ' + S.name).toLowerCase(),
      V =
        GGTEXTE.RICHTSPRUCH[
          /wintergarten|gew(ä|ae)chshaus|glashaus|orangerie/.test(t)
            ? 'wintergarten'
            : /sauna/.test(t)
              ? 'sauna'
              : /^(pergola|sitzpavillon|anbau-vordach|anbau-veranda|holzlager|carport)/.test(y) ||
                  /unterstand|überdachung|carport/.test(t)
                ? 'dach'
                : 'haus'
        ];
    return S.n && S.n < 14 ? [V[0], V[V.length - 1]] : V;
  }
  function richtfest(ort) {
    // v25-maschinen: „Tisch ausrichten“ at a saw is no roof – a machine, a stove, a pump gets no wreath
    if (S.gerichtet || S.geraet) return false;
    S.gerichtet = true;
    const p = ort || S.first || (S.hoch && [S.hoch[0], S.hoch[1], S.hoch[2] + 0.12]);
    if (!p) return false;
    for (const b of BL) zu(b);
    const V = spruchVon();
    S.feier = { t: 0, i: -2, t0: 0, V, p };
    const dauer = 8 + V.length * 4.7 + 8;
    emit('leben:richtfest', { an: p.slice(), dauer });
    emit('leben:schauen', { an: [p[0], p[1], p[2] + 1], dauer });
    kranz(p);
    spruch({ moment: 'richtfest', nur: 0 }, { dauer: 3.2 });
    GGTON.spiele('ukulele', p, { lied: 'richtfest', laut: 1.5, nach: 0.3 });
    return true;
  }
  function feierTakt(dt) {
    const f = S.feier;
    if (!f) return;
    f.t += dt;
    S.frei = S.t + 2;
    if (f.i === -2 && f.t > 3.6) {
      f.i = -1;
      f.t0 = f.t;
      spruch({ moment: 'richtfest', nur: 2 }, { dauer: 3.4 });
    } else if (f.i === -1 && f.t > f.t0 + 4) {
      f.i = 0;
      f.t0 = f.t;
      tafel(f.V[0], der(1));
      emit('leben:zeichen', { wer: der(1), art: 'reden' });
    } else if (f.i >= 0 && f.i < f.V.length && f.t > f.t0 + 4.7) {
      f.i++;
      f.t0 = f.t;
      if (f.i < f.V.length) tafel(f.V[f.i], der(1));
    }
    if (f.i >= f.V.length && !f.wohl) {
      f.wohl = f.t;
      tafelWeg();
      GGTON.spiele('scherben', f.p, { laut: 1.1 });
      GGTEXTE.LEUTE.forEach((l, w) => {
        if (w === der(1) || !U.da(w)) return;
        S.spaet.push({
          t: S.t + 0.5 + w * 0.22,
          fn: () =>
            sage(w, GGTEXTE.ZUM_WOHL[w % GGTEXTE.ZUM_WOHL.length], { dauer: 2.4, chor: true, zeichen: 'prost' }),
        });
        S.spaet.push({ t: S.t + 0.7 + w * 0.2, fn: () => GGTON.spiele('becher', f.p, { laut: 1.1 }) });
        emit('leben:zeichen', { wer: w, art: 'prost' });
      });
    }
    if (f.wohl && f.t > f.wohl + 3.6) {
      S.feier = null;
      S.frei = 0;
      spruch({ moment: 'scherben', nur: 1 });
      if (S.fertig) spaeter(4, () => feierabend());
    }
  }
  // ---------------- a break, the dog, badges ----------------
  function pause(d) {
    const q = spruch({ moment: 'pause' }, { nach: danach(0.1), zeichen: 'prost' });
    GGTON.spiele('einschenken', S.mitte, { nach: 0.9, laut: 1.4 });
    GGTON.spiele('becher', S.mitte, { nach: 3.1, laut: 1 });
    emit('leben:pause', { dauer: d || 4 });
    return q;
  }
  const IC = {
    vorbereiten: 'M4 20V5l15 15zM8 16v-3.4l3.4 3.4z',
    fundament: 'M3 20h18M6 20v-6h12v6M9 14V7h6v7',
    boden: 'M3 8h18M3 13h18M3 18h18M9 8v5M15 13v5',
    waende: 'M4 20V5h16v15M12 5v15M4 12.5h16',
    dachstuhl: 'M2.5 18 12 6l9.5 12M6.5 18h11M12 6v12',
    dach: 'M2.5 13 12 4.5l9.5 8.5M5.5 12v8h13v-8M8 11h8M7 14.5h10',
    fenster: 'M5 4h14v16H5zM12 4v16M5 12h14',
    ausbau: 'M6 8h9.5v8a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3zM15.5 10h1.5a2.4 2.4 0 0 1 0 5h-1.5M8.5 5.5V3.8M12.5 5.5V3.8',
    gelaende: 'M2.5 20h19M4 20v-4.5h6.5V20M10.5 20v-4.5H19V20M6 15.5V11h8v4.5M14 15.5V12h4v3.5',
    wasser: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15.5c3-3 6 3 9 0s6 3 9 0',
    pflanzen: 'M12 21v-9M12 12c0-4.5-3-6.5-7.5-6.5 0 4.5 3 6.5 7.5 6.5zM12 15c0-3.4 2.4-5.4 7-5.4 0 3.4-2.4 5.4-7 5.4z',
  };
  const siegel = (ph, stern, gross) =>
    `<span class="gle-siegel${gross ? ' gross' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[ph] || IC.ausbau}"/></svg>${stern ? '<em aria-label="mit Auszeichnung">★</em>' : ''}</span>`;
  let AB = null;
  function abzeichen(phase) {
    const G = S.guete,
      g = G.length ? G.reduce((a, b) => a + b, 0) / G.length : null;
    S.guete = [];
    const a = GGLREIN.verdiene(K.abz, phase, g, U.heute());
    sichere();
    if (!a) return null;
    S.abz.push(a);
    emit('leben:abzeichen', { phase, name: a.name, stern: a.stern });
    if (box()) {
      platz();
      if (AB) AB.remove();
      AB = document.createElement('div');
      AB.className = 'gle-abz';
      AB.setAttribute('role', 'status');
      AB.innerHTML = `${siegel(phase, a.stern, true)}<div><small>Bauabzeichen${a.stern ? ' mit Auszeichnung' : ''}</small><b>${esc(a.name)}</b><span>${esc(a.was)}</span></div>`;
      box().appendChild(AB);
      const el = AB;
      setTimeout(() => el.classList.add('weg'), 5200);
      setTimeout(() => {
        el.remove();
        if (AB === el) AB = null;
      }, 5700);
    }
    GGTON.spiele('stab', null, { f: a.stern ? [392, 523.25, 659.25, 783.99] : [392, 523.25, 659.25], laut: 0.8 });
    return a;
  }
  // ---------------- the end of the day ----------------
  let KA = null;
  const z = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n });
  function karte() {
    if (!box()) return null;
    karteWeg();
    platz();
    const st = S.plan ? GGLREIN.statistik(S.plan) : null,
      Z = [];
    const zeile = (v, t) => Z.push(`<div><b>${v}</b><span>${t}</span></div>`);
    if (st) {
      zeile(z(st.schritte), st.schritte === 1 ? 'Arbeitsschritt' : 'Arbeitsschritte');
      zeile(z(st.teile), 'Teile gesetzt');
      if (st.holz) zeile(z(st.holz) + ' m', 'Holz verbaut');
      if (st.karren) zeile(z(st.karren), st.karren === 1 ? 'Schubkarre' : 'Schubkarren');
      else if (st.kg) zeile(st.kg >= 1000 ? z(st.kg / 1000, 1) + ' t' : z(st.kg) + ' kg', 'getragen');
    } else {
      zeile(z(S.zahl.schritte), 'Arbeitsschritte');
      zeile(z(S.zahl.teile), 'Teile gesetzt');
      if (S.zahl.kg) zeile(z(S.zahl.kg) + ' kg', 'getragen');
    }
    const q = GGLREIN.waehle(lage({ moment: 'ende' })),
      G = S.alleGuete,
      sitz = G.length ? Math.round((G.filter(g => g >= 0.75).length / G.length) * 100) : 0;
    if (q) S.gesagt.add(q.i);
    KA = document.createElement('section');
    KA.className = 'gle-karte';
    KA.setAttribute('aria-label', 'Feierabend');
    KA.innerHTML =
      `<header><small>${esc(U.heute() ? 'Tagebuch · ' + U.heute() : 'Tagebuch')}</small><h3>Feierabend!</h3><button type="button" data-gle="zu" aria-label="Schließen">×</button></header>` +
      `<p class="gle-was">${esc(S.name || 'Der Bau')} steht${S.art === 'selbst' ? ' – selbst gebaut.' : '.'}</p>` +
      `<div class="gle-zahlen">${Z.join('')}</div>` +
      (st && U.satz(S.plan)
        ? `<p class="gle-echt">In echt ${esc(U.satz(S.plan).replace(/^./, c => c.toLowerCase()))}<small>Angenommen, für Leute, die nicht jeden Tag bauen.</small></p>`
        : st
          ? `<p class="gle-echt">In echt etwa <b>${st.wochenenden === 1 ? 'ein Wochenende' : z(st.wochenenden) + ' Wochenenden'}</b> zu viert.<small>Angenommen: sechs Stunden am Tag${st.warten >= 20 ? ', Beton ruht unter der Woche' : ''}.</small></p>`
          : '') +
      (S.abz.length
        ? `<div class="gle-abzr"><small>Neue Bauabzeichen</small>${S.abz.map(a => `<span title="${esc(a.was)}">${siegel(a.phase, a.stern)}${esc(a.name)}</span>`).join('')}</div>`
        : '') +
      (sitz ? `<p class="gle-hand">${sitz} % deiner Handgriffe saßen auf Anhieb.</p>` : '') +
      (q ? `<blockquote>„${esc(q.text)}“<cite>${NAMEN[q.w]}</cite></blockquote>` : '') +
      `<footer>${schalter()}</footer>`;
    KA.addEventListener('click', klick);
    // the stage's own card stands there with its buttons: ours goes in, one card is enough
    const da = such(['#ggschau .gg-schau-inhalt', '#ggmit .gg-schau-inhalt']),
      kn = da && da.querySelector('.gg-schau-knoepfe');
    if (kn && da.offsetWidth > 100) {
      const alt = da.querySelector('.gg-schau-was'),
        kopf = such(TAFEL.map(s => s + ' h3'));
      if (alt) alt.remove();
      if (kopf) kopf.textContent = 'Feierabend!';
      KA.classList.add('drin');
      da.insertBefore(KA, kn);
    } else box().appendChild(KA);
    return KA;
  }
  function karteWeg() {
    if (KA) KA.remove();
    KA = null;
  }
  const NAME = { sprueche: 'Sprüche', ton: 'Baustellenklang', probe: 'Geschicklichkeit' };
  const schalter = () =>
    Object.keys(NAME)
      .map(k => `<button type="button" class="gle-sch" data-gle="${k}" aria-pressed="${K.an[k]}">${NAME[k]}</button>`)
      .join('');
  // the switches in another module's panel: put schalter() in, hand its clicks here
  function klick(e) {
    const t = e.target && e.target.closest ? e.target.closest('[data-gle]') : null;
    if (!t) return false;
    const k = t.dataset.gle;
    if (k === 'zu') karteWeg();
    else if (k in K.an) {
      const an = String(einstellung(k, !K.an[k]));
      // the same switch may stand in the bar and on the card
      const alle = document.querySelectorAll ? document.querySelectorAll(`[data-gle="${k}"]`) : [t];
      for (const e2 of alle) e2.setAttribute('aria-pressed', an);
    }
    return true;
  }
  // (nurKarte: the show is closed already, nobody stands there any more)
  function feierabend(nurKarte) {
    const p = S.mitte;
    K.alt = K.alt.concat([...S.gesagt].filter(i => !K.alt.includes(i))).slice(-90);
    sichere();
    if (nurKarte === true) {
      S.ende = S.t + 1;
      spaeter(0.3, karte);
      return;
    }
    GGTON.spiele('werkzeugkiste', p, { nach: 0.3, laut: 1.2 });
    GGTON.spiele('ukulele', null, { lied: 'feierabend', nach: 1.8, laut: 0.75 });
    if (S.mitte) emit('leben:schauen', { an: [p[0], p[1], p[2] + 1.6], dauer: 12 });
    S.ende = S.t + 14;
    spaeter(1.2, () => spruch({ moment: 'ende', nur: 0 }, { kurz: true }));
    spaeter(2.6, karte);
    spaeter(5.4, () => spruch({ moment: 'ende', nur: 3 }, { kurz: true }));
    spaeter(9.2, () => spruch({ moment: 'ende', nur: 2 }, { kurz: true }));
  }
  // ---------------- a game of skill on the screen ----------------
  let PR = null; // { p, el, q: parts, laut, … }
  const N = 'http://www.w3.org/2000/svg';
  const BILD = {
    takt: a =>
      (a === 'haemmern'
        ? '<rect x="26" y="66" width="76" height="16" rx="2" class="holz"/><g data-q="nagel"><path d="M64 30v36" class="stahl"/><path d="M58 30h12" class="stahl"/></g>'
        : '<g data-q="nagel"></g>') +
      '<circle cx="160" cy="48" r="15" class="ziel"/><circle cx="160" cy="48" r="4" class="punkt"/><circle cx="160" cy="48" r="60" class="ring" data-q="ring"/><g data-q="zahl"></g>',
    mitte: () =>
      '<rect x="40" y="28" width="240" height="38" rx="19" class="glas"/><path d="M118 25v44M202 25v44" class="strich"/><ellipse cx="160" cy="45" rx="33" ry="13" class="blase" data-q="blase"/><rect x="40" y="76" width="0" height="4" rx="2" class="gut" data-q="ruhe"/>',
    halten: () =>
      '<rect x="40" y="30" width="240" height="16" rx="8" class="bahn"/><rect x="150" y="30" width="82" height="16" class="gutfeld" data-q="feld"/><path d="M0 24v28" class="zeiger" data-q="zeiger"/><rect x="40" y="70" width="240" height="7" rx="3.5" class="bahn"/><rect x="40" y="70" width="0" height="7" rx="3.5" class="gut" data-q="weg"/>',
    stopp: () =>
      '<g data-q="band"></g><path d="M160 14v46" class="stift"/><path d="M155 14h10l-5 -9z" class="stiftk"/><text x="160" y="84" class="mass" data-q="mass"></text>',
    fuellen: () =>
      '<path d="M120 12h80l-8 74h-64z" class="glas"/><clipPath id="glefl"><path d="M120 12h80l-8 74h-64z"/></clipPath><rect x="110" y="86" width="100" height="0" class="wasser" clip-path="url(#glefl)" data-q="pegel"/><path d="M112 27h96" class="strich"/>',
    rhythmus: () =>
      '<rect x="96" y="54" width="128" height="26" rx="2" class="holz"/><g data-q="blatt"><path d="M60 40h200v8l-4 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -6 6 -6-6 -4 6z" class="stahlf"/></g><g data-q="zahl"></g>',
  };
  const setz = (e, o) => {
    if (e) for (const k in o) e.setAttribute(k, o[k]);
  };
  function zeichne() {
    const { p, q } = PR,
      s = p.stand();
    if (p.spiel === 'takt') {
      setz(q.ring, {
        r: Math.max(6, 15 + s.ring * 46).toFixed(1),
        opacity: s.ring > 1.05 ? 0 : Math.min(1, 1.25 - Math.max(0, s.ring)).toFixed(2),
      });
      q.ring.classList.toggle('jetzt', Math.abs(s.ring) < 0.1);
      if (p.art === 'haemmern') setz(q.nagel, { transform: `translate(0 ${(s.tiefe * 34).toFixed(1)})` });
      punkte(s.n, s.N, 252);
    } else if (p.spiel === 'mitte') {
      setz(q.blase, { cx: (160 + s.x * 84).toFixed(1) });
      q.blase.classList.toggle('gutb', Math.abs(s.x) <= 0.17);
      setz(q.ruhe, { width: (s.ruhe * 240).toFixed(0) });
    } else if (p.spiel === 'halten') {
      setz(q.feld, { x: (40 + s.von * 240).toFixed(0), width: ((s.bis - s.von) * 240).toFixed(0) });
      setz(q.zeiger, {
        transform: `translate(${(40 + s.w * 240 + (s.rutscht ? Math.random() * 6 - 3 : 0)).toFixed(1)} 0)`,
      });
      setz(q.weg, { width: (s.p * 240).toFixed(0) });
      if (PR.motor) {
        PR.motor.tempo(0.35 + s.w * 0.85);
        PR.motor.vol(Math.min(1, s.w * 1.6) * (s.rutscht ? 0.3 : 1));
      }
    } else if (p.spiel === 'stopp') {
      band(s);
    } else if (p.spiel === 'fuellen') {
      setz(q.pegel, { y: (86 - s.h * 74).toFixed(1), height: (s.h * 74).toFixed(1) });
      if (PR.motor) PR.motor.vol(Math.min(1, s.fluss * 1.3));
    } else {
      setz(q.blatt, { transform: `translate(${(s.zug * (s.n % 2 ? 34 : -34)).toFixed(1)} ${(s.n * 2.4).toFixed(1)})` });
      punkte(s.n, s.N, 274);
    }
  }
  function punkte(n, von, x) {
    if (PR.punkte === n) return;
    PR.punkte = n;
    PR.q.zahl.innerHTML = Array.from(
      { length: von },
      (_, i) =>
        `<circle cx="${x + (i % 2) * 12}" cy="${24 + Math.floor(i / 2) * 14}" r="4" class="${i < n ? 'gutp' : 'offen'}"/>`
    ).join('');
  }
  // the tape under the pencil: millimetres, the figures of the full centimetres, the wanted measure in colour
  function band(s) {
    const px = 26, // per centimetre
      von = Math.floor(s.cm - 6.5),
      g = PR.q.band;
    if (PR.von !== von) {
      PR.von = von;
      let h = '<rect x="-20" y="26" width="420" height="32" class="stahlband"/>';
      for (let c = von; c <= von + 14; c++)
        for (let m = 0; m < 10; m++) {
          const x = ((c - von) * 10 + m) * (px / 10);
          h += `<path d="M${x.toFixed(1)} 26v${m ? (m === 5 ? 11 : 7) : 17}" class="t"/>`;
          if (!m) h += `<text x="${(x + 3).toFixed(1)}" y="54" class="zahl">${c}</text>`;
        }
      h += `<path d="M${((s.ziel - von) * px).toFixed(1)} 24v36" class="zielm"/>`;
      g.innerHTML = h;
    }
    setz(g, { transform: `translate(${(160 - (s.cm - von) * px).toFixed(1)} 0)` });
    PR.q.mass.textContent =
      s.cm.toFixed(1).replace('.', ',') + ' cm  ·  gesucht ' + s.ziel.toFixed(1).replace('.', ',') + ' cm';
  }
  function probe(art, o = {}) {
    // (not into a topping-out: its speech stands where the game would)
    if (!K.an.probe || S.feier || !box()) return null;
    const p = GGLREIN.probe(art, o);
    if (!p) return null;
    const an = o.an || (S.wo[0] && S.wo[0].an) || null;
    let offen = false;
    function auf() {
      weg();
      platz();
      const el = document.createElement('div');
      el.className = 'gle-probe';
      el.dataset.spiel = p.spiel;
      el.innerHTML =
        `<div class="gle-pt"><b>${esc(p.titel)}</b><span><kbd>${esc(o.taste || 'E')}</kbd> ${esc(p.hilfe)}</span></div>` +
        `<svg viewBox="0 0 320 92" xmlns="${N}">${BILD[p.spiel](art)}</svg><strong hidden></strong><button type="button" data-gle="nur" title="Die kleinen Geschicklichkeiten abschalten – im Feierabend wieder an">Nur bauen</button>` +
        // (V60: fingers have no E – a button that is it, held as long as the finger lies on it)
        (GGFINGER.an() ? '<button type="button" class="gle-taste">Drücken</button>' : '');
      const tst = el.querySelector('.gle-taste');
      if (tst)
        for (const [n, unten] of [
          ['pointerdown', true],
          ['pointerup', false],
          ['pointercancel', false],
        ])
          tst.addEventListener(n, e => {
            e.stopPropagation();
            e.preventDefault();
            try {
              if (unten) tst.setPointerCapture(e.pointerId);
            } catch (err) {} // (a finger that is gone again)
            GGFINGER.halte('e', unten);
          });
      el.querySelector('[data-gle="nur"]').addEventListener('click', () => {
        einstellung('probe', false);
        const f = P.gerufen.splice(0);
        p.abbrechen();
        weg();
        for (const cb of f) cb({ art, spiel: p.spiel, guete: 0.6, sitzt: false, perfekt: false, aus: true });
      });
      box().appendChild(el);
      PR = { p, el, q: {}, punkte: -1, von: null, motor: null };
      for (const e of el.querySelectorAll('[data-q]')) PR.q[e.dataset.q] = e;
      GGTON.probe(art);
      if (p.spiel === 'halten') PR.motor = GGTON.dauer('motorlauf', an);
      if (p.spiel === 'fuellen') PR.motor = GGTON.dauer('wasser', an);
      offen = true;
      ticke();
      zeichne();
    }
    function weg() {
      if (!PR) return;
      const alt = PR;
      if (alt.motor) alt.motor.aus();
      PR = null;
      GGTON.probe(null);
      alt.el.classList.add('weg');
      setTimeout(() => alt.el.remove(), 300);
    }
    p.schlag(h => {
      if (p.spiel === 'takt' || p.spiel === 'rhythmus')
        GGTON.schlagen(art === 'streichen' || art === 'abziehen' ? 'saegen' : art, an, h.k - 1);
      if (PR && PR.p === p) {
        PR.el.classList.remove('treffer', 'knapp');
        void PR.el.offsetWidth;
        PR.el.classList.add(h.gut >= 0.8 ? 'treffer' : 'knapp');
      }
    });
    p.fertig(e => {
      const nah = PR && PR.p === p ? PR : null;
      S.guete.push(e.guete);
      S.alleGuete.push(e.guete);
      emit('leben:probe', e);
      if (nah) {
        zeichne();
        if (nah.motor) nah.motor.aus();
        nah.motor = null;
        const s = nah.el.querySelector('strong');
        s.textContent = e.perfekt ? 'Auf den Punkt!' : e.sitzt ? 'Sitzt!' : 'Passt.';
        s.hidden = false;
        nah.el.classList.add('fertig', e.sitzt ? 'sitzt' : 'passt');
        GGTON.probe(null);
        setTimeout(() => PR === nah && weg(), 1150);
      }
      GGTON.spiele('stab', an, { f: e.perfekt ? [392, 523.25, 659.25] : e.sitzt ? [392, 523.25] : [392], laut: 1.2 });
      if (e.sitzt && S.t >= S.frei - 3 && Math.random() < (e.perfekt ? 0.5 : 0.25))
        spruch({ moment: 'lob' }, { nach: 0.9, zeichen: 'daumen' });
      if (e.perfekt) emit('leben:zeichen', { wer: 1, art: 'daumen' });
    });
    const P = {
      art,
      spiel: p.spiel,
      titel: p.titel,
      hilfe: p.hilfe,
      gerufen: [],
      start() {
        if (!offen) auf();
        p.start();
        return P;
      },
      taste(unten) {
        p.taste(unten);
        return P;
      },
      fertig(cb) {
        P.gerufen.push(cb);
        p.fertig(e => {
          const i = P.gerufen.indexOf(cb);
          if (i >= 0) {
            P.gerufen.splice(i, 1);
            cb(e);
          }
        });
        return P;
      },
      schlag(cb) {
        p.schlag(cb);
        return P;
      },
      abbrechen() {
        P.gerufen.length = 0;
        p.abbrechen();
        if (PR && PR.p === p) weg();
        return P;
      },
      stand: () => p.stand(),
      get laeuft() {
        return p.laeuft;
      },
    };
    return P;
  }
  // ---------------- the events ----------------
  function start(d) {
    ruhe();
    S = neuS();
    S.an = true;
    S.art = (d && d.art) || 'zuschauen';
    const Q = U.bau(d && d.id) || {};
    S.plan = (d && d.plan) || Q.plan || null;
    S.name = (d && d.name) || Q.name || (S.plan && S.plan.name) || '';
    S.typ = (d && d.typ) || Q.typ || (S.plan && S.plan.typ) || '';
    S.mitte = (d && d.an) || (Q.mitte && Q.mitte.slice()) || null;
    S.first = Q.first || null;
    S.geraet = !!Q.geraet;
    // what was said in the last buildings is not said again so soon
    S.gesagt = new Set(K.alt);
    ticke();
    leiste();
    if (vorab && Date.now() - vorab.t < 1500) schritt(vorab.d);
    vorab = null;
    S.frei = 6;
    spaeter(0.9, () => {
      const q = spruch({ moment: 'start' }, { kurz: true, zeichen: 'winken' });
      if (q) emit('leben:zeichen', { wer: q.w, art: 'winken' });
    });
  }
  // (the stage stands on its first step before it says that it starts)
  let vorab = null;
  function schritt(d) {
    if (!d) return;
    if (!S.an) {
      vorab = { d, t: Date.now() };
      return;
    }
    // „Noch einmal“ after the end: from the beginning
    if (S.fertig) {
      const B = {
        art: S.art,
        plan: S.plan,
        name: S.name,
        typ: S.typ,
        mitte: S.mitte,
        first: S.first,
        geraet: S.geraet,
        gesagt: S.gesagt,
      };
      ruhe();
      S = Object.assign(neuS(), B, { an: true, frei: 4 });
      ticke();
    }
    // echt-bauen schau: somewhere else in the plan at once – what was being said belongs to the step before
    if (d.sprung) {
      S.spaet.length = 0;
      for (const q of BL) if (q && q.an) zu(q);
    }
    leiste(); // (building by hand its card comes after the start)
    const alt = S.schritt,
      vor = S.nr;
    S.schritt = d.schritt || null;
    S.nr = d.nr || 0;
    S.n = d.n || S.n;
    S.zahl.schritte = Math.max(S.zahl.schritte, S.nr);
    const s = S.schritt || {},
      p = GGLREIN.phaseVon(s.phase, s.titel);
    // the roof's frame just got finished: by going on, not by jumping there
    const weiter = S.nr === vor + 1;
    if (weiter && alt && GGLREIN.istStuhl(alt.phase, alt.titel) && !GGLREIN.istStuhl(s.phase, s.titel)) {
      S.phase = p || S.phase;
      if (richtfest()) return;
    }
    if (
      weiter &&
      !S.wasser &&
      /wasser einlassen|wasser marsch|fluten|füllen/.test(String(s.titel || '').toLowerCase()) &&
      p === 'wasser'
    ) {
      S.wasser = true;
      spruch({ moment: 'wasser!', phase: 'wasser' }, { nach: 1.2 });
    }
    S.phase = p || S.phase;
  }
  function phase(d) {
    if (!S.an || !d) return;
    const von = GGLREIN.phaseVon(d.von),
      zuP = GGLREIN.phaseVon(d.zu);
    if (zuP) S.phase = zuP;
    if (d.sprung) return;
    if (von && von !== zuP) geschafft(von);
    if (von === 'dachstuhl' && zuP !== 'dachstuhl' && !S.gerichtet && richtfest()) return;
    // the last step is done (the show itself goes on until it is closed)
    if (!d.zu) return schluss();
    if (S.feier) return;
    // natur-trupp: they take their break when it is to be seen (building by hand nobody goes to the table: now and then)
    if (d.rast || (S.art === 'selbst' && d.von && Math.random() < 0.4)) pause();
    else spruch({ moment: 'phase', phase: zuP }, { nach: danach(0.7) });
  }
  function geschafft(p) {
    if (S.art !== 'selbst' || S.geschafft.has(p)) return;
    S.geschafft.add(p);
    abzeichen(p);
  }
  function griff(d) {
    if (!S.an || !d) return;
    const w = d.wer || 0;
    if (d.takt > 0) S.tempo += (Math.min(8, d.takt) - S.tempo) * 0.3;
    if (d.an) {
      const g = S.schritt && (S.schritt.griffe || []).find(q => q.wer === w && q.art === d.art);
      S.wo[w] = { an: d.an, n: g && g.n };
      if (!S.hoch || d.an[2] > S.hoch[2]) S.hoch = d.an;
      if (!S.mitte) S.mitte = [d.an[0], d.an[1], U.boden(d.an[0], d.an[1])];
    }
    if (S.feier || S.t < S.frei || Math.random() > 0.72) return;
    const t = teilVon(d.teil),
      g = S.schritt && (S.schritt.griffe || []).find(q => q.wer === w && q.art === d.art);
    spruch(
      {
        moment: 'griff',
        griff: d.art,
        wer: w,
        teil: t,
        mit: !!(g && g.mit !== null && g.mit !== undefined),
        frei: Math.random() < 0.34,
      },
      { nach: 0.5 + Math.random() * 0.8 }
    );
  }
  function teil(d) {
    if (!S.an || !d) return;
    S.zahl.teile++;
    S.zahl.kg += d.kg || 0;
    if (S.feier || S.t < S.frei || Math.random() > (d.kg > 38 ? 0.4 : 0.14)) return;
    spruch({ moment: 'teil', teil: Object.assign({}, teilVon(d.id), d) });
  }
  function schluss(zuSchon) {
    if (S.fertig) return;
    S.fertig = true;
    if (PR) PR.p.abbrechen();
    if (S.phase) geschafft(S.phase);
    const st = String((S.schritt && S.schritt.titel) || '').toLowerCase();
    if (!zuSchon && /deckstein|abdeck|letzte lage|mauerkrone/.test(st)) spruch({ moment: 'stein!' }, { kurz: true });
    // not into the speech of a topping-out that is still going on
    if (!S.feier) feierabend(zuSchon);
  }
  // the show is closed: a finished building is celebrated if that has not happened yet, the card may stay
  function ende(d) {
    if (!S.an) return;
    if (d && d.fertig && !S.fertig) {
      S.feier = null;
      tafelWeg();
      kranzWeg();
      for (const b of BL) zu(b);
      schluss(true);
      S.zu = true;
      return;
    }
    // closed before the card came: now
    const fehlt = S.fertig && d && d.fertig && !KA;
    ruhe(S.fertig);
    if (fehlt) karte();
  }
  // everything away, nothing runs
  function ruhe(karteBleibt) {
    S.an = false;
    S.ende = 0;
    S.spaet.length = 0;
    S.feier = null;
    for (const b of BL)
      if (b) {
        b.an = false;
        b.el.hidden = true;
      }
    tafelWeg();
    kranzWeg();
    if (!karteBleibt || (KA && KA.classList.contains('drin'))) karteWeg();
    if (PR) {
      const a = PR;
      PR = null;
      if (a.motor) a.motor.aus();
      a.p.abbrechen();
      a.el.remove();
      GGTON.probe(null);
    }
  }
  let hundT = 0;
  function takt(dt) {
    if (PR && PR.p.laeuft) {
      PR.p.tick(dt);
      if (PR && PR.p.laeuft) zeichne();
      U.dirty();
    }
    S.t += dt;
    for (let i = 0; i < S.spaet.length; i++)
      if (S.spaet[i].t <= S.t) {
        const f = S.spaet.splice(i--, 1)[0];
        f.fn();
      }
    if (!S.pause || S.fertig) feierTakt(dt);
    kranzTakt(dt);
    if (BL.some(b => b && b.an)) stelleBlasen();
    hundT += dt;
    if (hundT > 3 && S.an && !S.feier) {
      hundT = 0;
      const h = U.hund();
      if (
        h &&
        S.mitte &&
        S.hund < 2 &&
        S.t > S.frei &&
        Math.hypot(h.x - S.mitte[0], h.y - S.mitte[1]) < 8 &&
        Math.random() < 0.4
      ) {
        S.hund++;
        spruch({ moment: 'hund' }, { zeichen: 'pfote' });
      }
    }
    // the day is over and the show closed: the wreath and the last words go, then nothing runs any more
    if (S.ende && S.t > S.ende && !PR) {
      S.ende = 0;
      if (S.zu) {
        S.an = false;
        kranzWeg();
      }
      for (const b of BL) zu(b);
    }
    if (!S.an && !PR && !S.spaet.length && !BL.some(b => b && b.an) && aus) {
      aus();
      aus = null;
    }
  }
  function ticke() {
    if (!aus && KERN && KERN.tick) aus = KERN.tick(takt, 'gg/gg_schau_leben');
  }
  let ab = [];
  function verbinde(kern) {
    for (const f of ab) f();
    KERN = kern;
    ab = [
      kern.on('schau:start', start),
      kern.on('schau:phase', phase),
      kern.on('schau:schritt', schritt),
      kern.on('schau:griff', griff),
      kern.on('schau:teil', teil),
      kern.on('schau:pause', d => {
        S.pause = !!(d && d.an);
        if (S.pause && S.an && !S.fertig && !S.feier && S.t > S.frei && Math.random() < 0.6) pause();
      }),
      kern.on('schau:ende', ende),
    ];
    // the badges in the journal of the game (key J), as soon as there is one
    if (kern.tasks)
      kern.tasks.source({
        id: 'bauen',
        order: 45,
        list() {
          const da = Object.keys(K.abz),
            alle = Object.keys(GGTEXTE.ABZEICHEN);
          if (!da.length) return [];
          return [
            {
              id: 'abzeichen',
              title: `Bauabzeichen: ${da.length} von ${alle.length}`,
              who: 'Bautrupp',
              status: da.length === alle.length ? 'erledigt' : 'läuft',
              text:
                da.map(k => GGTEXTE.ABZEICHEN[k][0] + (K.abz[k].stern ? ' ★' : '')).join(', ') +
                (da.length < alle.length ? '. Mehr gibt es beim Selbstbauen.' : '.'),
              target: null,
            },
          ];
        },
      });
    return ab;
  }
  function umgebung(o) {
    U = Object.assign({}, LEER, o);
    lade();
    GGTON.an(K.an.ton);
    return U;
  }
  return {
    umgebung,
    verbinde,
    probe,
    sage,
    richtfest,
    feiert: () => !!S.feier,
    // where to look just now: up to the wreath, else null (the stage turns the heads of those who have nothing to do)
    blick: () => (S.feier && KR ? [KR.g.position.x, -KR.g.position.z, KR.g.position.y + 0.7] : null),
    einstellung,
    schalter,
    klick,
    takt,
    ruhe,
    abzeichen: () => K.abz,
    siegel,
    stand: () => ({
      an: S.an,
      t: +S.t.toFixed(1),
      phase: S.phase,
      nr: S.nr,
      n: S.n,
      gesagt: S.zahl.sprueche,
      sagt: S.sagt || null,
      feier: S.feier ? { t: +S.feier.t.toFixed(1), i: S.feier.i } : null,
      kranz: KR ? KR.g.position.toArray().map(v => +v.toFixed(2)) : null,
      karte: !!KA,
      probe: PR ? PR.p.spiel : null,
      laeuft: !!aus,
      abz: S.abz.map(a => a.name),
    }),
  };
})();
if (typeof window !== 'undefined') window.GGLEBEN = GGLEBEN;
