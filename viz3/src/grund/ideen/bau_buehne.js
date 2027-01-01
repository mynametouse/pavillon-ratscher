// ===================== planer: where a built thing turns (BAUBUEHNE) =====================
// What was built after a plan (id_bau.js) is looked at before it stands in the garden: on a small stage of its own in the window, in daylight, its shadow under it. First from where the
// photograph shows it, then once all round, so that one sees its back; a finger or the mouse turns it on.
//   BAUBUEHNE.zeige(G, mass, view)        → a canvas on which it turns (one stage for all of them: the last one shown has it)      view: { turn, tilt }, or where it stands in its
//                                           photograph, as bau_passt.js found it ({ turn, tilt, f, s, u, v, R: the piece of the photograph that fills the stage }): then it begins exactly so
//     a fourth argument, true: it is still being built (id_bau.js waechst). Then it stands still, and what comes next takes its place without anything else moving
//   BAUBUEHNE.bild(G, mass, view, n)      → a canvas with a picture of it, clear around it       G: bau_stoff.js netze(K, BAUBUEHNE.stoff), its front to −z      view.schatten: false: without the
//                                           shadow on the ground
//   BAUBUEHNE.film(G, o)                  → the canvas: it comes to be there (bau_schau.js). o: { weit: how far from the middle there is something, takt(dt) → did anything move, blick() →
//                                           { tgt, r, az, el } in the garden's way, dreh(az, el): somebody turns it, weg(): as it was }. It ends with whatever the stage shows next, or halt()
//   BAUBUEHNE.zurueck()                   back to how the photograph has it, and there it stays      BAUBUEHNE.VERH, .B: how broad the stage is to its height, and in pixels
//   BAUBUEHNE.zu()                                  gives back what it holds of the graphics card (it does so by itself when nobody has looked for a while)
// turn: degrees to the right of its front, tilt: above level – as the plan says them (bau_plan.js view).
// A drawing surface of its own beside the garden's: the garden's pictures, its light and its shadows have nothing to do with it, and nothing of it has to be read back.
import * as THREE from 'three';
import { T } from '../grund_text.js';
import { BAUPASST } from './bau_passt.js';
export const BAUBUEHNE = (() => {
  const B = 340, // as large as it is shown
    H = 200,
    VERH = B / H,
    RUNDE = 11000,
    RAD = Math.PI / 180,
    S = { ms: 0, bilder: 0, auf: 0 };
  let V = null;
  const stoff = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
  // ---------------- the stage ----------------
  function auf() {
    if (V) return V;
    const c = document.createElement('canvas');
    let R;
    try {
      R = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    } catch {
      return null;
    }
    S.auf++;
    R.setClearColor(0, 0);
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.shadowMap.autoUpdate = false;
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 0.94;
    const s = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(26, VERH, 0.05, 300),
      sonne = new THREE.DirectionalLight(0xfff2dd, 2.9),
      boden = new THREE.Mesh(
        new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2),
        new THREE.ShadowMaterial({ opacity: 0.3 })
      ),
      // (the plan says things from its front, that is +z there)
      um = new THREE.Group();
    um.rotation.y = Math.PI;
    sonne.castShadow = true;
    sonne.shadow.mapSize.set(1024, 1024);
    sonne.shadow.radius = 3;
    boden.receiveShadow = true;
    s.add(sonne, sonne.target, boden, um);
    // a sky to be lit by: blue above, bright at its rim, a lawn below
    const himmel = new THREE.Scene(),
      g = new THREE.SphereGeometry(50, 32, 16),
      p = g.attributes.position,
      F = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 50,
        t = Math.min(1, Math.max(0, y) * 1.3);
      F.set(y > 0 ? [0.95 - 0.63 * t, 1 - 0.45 * t, 1.08 - 0.08 * t] : [0.2, 0.23, 0.12], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(F, 3));
    const hm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
    himmel.add(new THREE.Mesh(g, hm));
    const P = new THREE.PMREMGenerator(R),
      E = P.fromScene(himmel, 0.02);
    P.dispose();
    g.dispose();
    hm.dispose();
    s.environment = E.texture;
    s.environmentIntensity = 0.85;
    V = { R, c, s, cam, sonne, boden, um, E, G: null, mass: [1, 1, 1], turn: 0, uhr: 0, lauf: 0 };
    c.addEventListener('webglcontextlost', e => (e.preventDefault(), (V = null)));
    c.className = 'dreht';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', T('Das gebaute Ding, zum Drehen'));
    c.title = T('Ziehen dreht es');
    return V;
  }
  const halt = () => V && V.halt && V.halt();
  function zu() {
    if (!V) return;
    halt();
    const { R, E } = V;
    clearTimeout(V.uhr);
    V = null;
    E.dispose();
    R.dispose();
    R.forceContextLoss();
  }
  function stell(G, mass, turn) {
    V.um.clear();
    V.um.add(G);
    Object.assign(V, { G, mass, turn });
    G.traverse(n => {
      if (!n.isMesh) return;
      n.castShadow = !n.material.transparent;
      n.receiveShadow = true;
    });
    // (the light stays with the thing: from the left, over the shoulder of whoever took the picture)
    const g = Math.max(...mass),
      k = V.sonne.shadow.camera,
      w = (turn - 38) * RAD;
    Object.assign(k, { left: -g, right: g, top: g, bottom: -g, near: 0.05, far: g * 8 });
    k.updateProjectionMatrix();
    Object.assign(V.sonne.shadow, { bias: -0.0005 * g, normalBias: 0.008 * g });
    V.sonne.position.set(Math.sin(w) * g * 3, g * 3.4, Math.cos(w) * g * 3);
    V.sonne.target.position.set(0, mass[1] / 2, 0);
    V.R.shadowMap.needsUpdate = true;
  }
  // from where one sees it (bau_passt.js says how: the long side of the picture is 1), and which piece of the picture fills the stage
  function richte(q, R) {
    const { ort, vor } = BAUPASST.kamera(q),
      { cam, mass } = V,
      h = mass[1],
      weit = h * Math.hypot(...ort),
      r = Math.hypot(...mass) / 2,
      nah = Math.max(0.02, weit - 2.2 * r),
      n = nah / q.f;
    cam.position.set(ort[0] * h, (ort[1] + 0.5) * h, ort[2] * h);
    cam.lookAt(cam.position.x + vor[0], cam.position.y + vor[1], cam.position.z + vor[2]);
    cam.near = nah;
    cam.far = weit + 6 * r;
    cam.projectionMatrix.makePerspective(R.x * n, (R.x + R.b) * n, -R.y * n, -(R.y + R.h) * n, cam.near, cam.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // without a photograph it stands in the middle, as far away as one steps back from it
  function blick(view, mass) {
    if (view && view.f) return view;
    const { turn = -30, tilt = 12 } = view || {},
      r = Math.hypot(mass[0], mass[2]) / 2 / mass[1],
      f = 2.17;
    return { turn, tilt, f, s: f / (Math.max(2.3, 4.6 * r) + r), u: 0, v: 0 };
  }
  function groesse(b, h, n) {
    V.R.setPixelRatio(n);
    V.R.setSize(b, h, false);
  }

  // ---------------- it turns ----------------
  function zeige(G, mass, view, still = false) {
    if (!auf()) return null;
    halt();
    const X = V,
      q0 = blick(view, mass),
      { turn, tilt } = q0,
      so = [turn, tilt, ...mass].join();
    if (still && X.mehr && X.mehr.so === so) return (X.mehr.zeige(G), X.c);
    const nr = ++X.lauf,
      ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
    stell(G, mass, turn);
    let w = turn,
      o = tilt,
      hand = null,
      weg = 0,
      steht = ruhig || still,
      ab = NaN,
      heim = null,
      bereit = false;
    const noch = () => V === X && X.lauf === nr,
      weich = t => t * t * (3 - 2 * t),
      misch = (a, b, t) => a + (b - a) * t;
    function male() {
      if (!noch() || !bereit) return;
      const t = performance.now(),
        // (the further it is turned away from how the photograph has it, the more it stands in the middle, with room to turn)
        d = ((((w - turn) % 360) + 540) % 360) - 180,
        k = weich(Math.min(1, Math.hypot(d, o - tilt) / 24)),
        q = { ...q0, turn: w, tilt: o, u: q0.u * (1 - k), v: q0.v * (1 - k) },
        A = BAUPASST.rahmen(mass, q, VERH),
        Z = q0.R || A,
        R = { x: q.u + misch(Z.x - (q0.R ? q0.u : 0), A.x, k), y: q.v + misch(Z.y - (q0.R ? q0.v : 0), A.y, k), b: misch(Z.b, A.b, k), h: misch(Z.h, A.h, k) }; // prettier-ignore
      groesse(B, H, Math.min(2, window.devicePixelRatio || 1));
      richte(q, R);
      X.R.render(X.s, X.cam);
      X.c.dataset.winkel = w.toFixed(1);
      S.ms = performance.now() - t;
    }
    // a moment as the photograph has it, then once round and back to where it was
    function schritt(jetzt) {
      if (!noch()) return;
      weg = X.c.isConnected ? 0 : weg + 1;
      if (weg > 40) return void (X.uhr = setTimeout(() => noch() && !X.c.isConnected && zu(), 45000));
      if (X.c.isConnected && !document.hidden && bereit) {
        if (ab !== ab) ab = jetzt;
        const t = Math.max(0, Math.min(1, (jetzt - ab - 1100) / RUNDE));
        if (heim) {
          heim.ab = heim.ab || jetzt;
          const k = weich(Math.min(1, (jetzt - heim.ab) / 420));
          w = misch(heim.w, turn, k);
          o = misch(heim.o, tilt, k);
          male();
          if (k >= 1) heim = null;
        } else if (!steht && !hand) {
          w = turn + 360 * (0.5 * t + 0.5 * weich(t));
          // (looked at a little from above on the way)
          o = tilt + (Math.max(tilt, 15) - tilt) * Math.sin(Math.PI * t);
          male();
          if (t >= 1) ((steht = true), (w = turn), (o = tilt), male());
        }
      }
      requestAnimationFrame(schritt);
    }
    // (the programs of the graphics card are made ready beside, where the browser can do that)
    const fertig = () => Promise.resolve(X.R.compileAsync ? X.R.compileAsync(X.s, X.cam) : null).catch(() => null);
    // (somebody may have turned it meanwhile: there it stays)
    X.mehr = still && { so, zeige: g => (stell(g, mass, turn), fertig().then(male)) };
    X.zurueck = () => {
      if (!noch()) return;
      steht = true;
      hand = null;
      heim = { w: turn + ((((w - turn) % 360) + 540) % 360) - 180, o, ab: 0 };
    };
    X.c.onpointerdown = e => {
      steht = true;
      heim = null;
      hand = [e.clientX, e.clientY, w, o];
      X.c.dispatchEvent(new Event('genommen', { bubbles: true }));
      X.c.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    X.c.onpointermove = e => {
      if (!hand || !e.buttons) return;
      w = hand[2] - (e.clientX - hand[0]) * 0.9;
      o = Math.max(-4, Math.min(82, hand[3] + (e.clientY - hand[1]) * 0.5));
      male();
    };
    X.c.onpointerup = X.c.onpointercancel = () => (hand = null);
    groesse(B, H, Math.min(2, window.devicePixelRatio || 1));
    richte(q0, q0.R || BAUPASST.rahmen(mass, q0, VERH));
    fertig().then(() => {
      bereit = true;
      male();
      if (noch()) requestAnimationFrame(schritt);
    });
    return X.c;
  }

  // ---------------- it comes to be ----------------
  function film(G, o) {
    if (!auf()) return null;
    halt();
    const X = V,
      nr = ++X.lauf,
      noch = () => V === X && X.lauf === nr;
    let hand = null,
      weg = 0,
      vor = 0;
    X.mehr = null;
    stell(G, [o.weit, o.weit, o.weit], -20);
    X.halt = () => {
      X.halt = null;
      X.lauf++;
      o.weg();
    };
    X.c.onpointerdown = e => {
      hand = [e.clientX, e.clientY];
      X.c.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    X.c.onpointermove = e => {
      if (!hand || !e.buttons) return;
      o.dreh((e.clientX - hand[0]) * 0.6, (e.clientY - hand[1]) * 0.4);
      hand = [e.clientX, e.clientY];
    };
    X.c.onpointerup = X.c.onpointercancel = () => (hand = null);
    function schritt(jetzt) {
      if (!noch()) return;
      weg = X.c.isConnected ? 0 : weg + 1;
      if (weg > 40) return void (halt(), (X.uhr = setTimeout(() => V === X && !X.c.isConnected && zu(), 45000)));
      const dt = Math.min(0.1, (jetzt - (vor || jetzt)) / 1000);
      vor = jetzt;
      if (X.c.isConnected && !document.hidden) {
        const t = performance.now();
        if (o.takt(dt)) X.R.shadowMap.needsUpdate = true;
        const { tgt, r, az, el } = o.blick(),
          [a, e] = [az * RAD, el * RAD];
        groesse(B, H, Math.min(2, window.devicePixelRatio || 1));
        Object.assign(X.cam, { near: Math.max(0.05, r * 0.05), far: r * 4 + 30 });
        X.cam.position.set(tgt[0] + Math.sin(a) * Math.cos(e) * r, tgt[2] + Math.sin(e) * r, -(tgt[1] + Math.cos(a) * Math.cos(e) * r)); // prettier-ignore
        X.cam.lookAt(tgt[0], tgt[2], -tgt[1]);
        X.cam.updateProjectionMatrix();
        X.R.render(X.s, X.cam);
        S.ms = performance.now() - t;
      }
      requestAnimationFrame(schritt);
    }
    requestAnimationFrame(schritt);
    return X.c;
  }

  // ---------------- a picture ----------------
  function bild(G, mass, view, n = 256) {
    if (!auf()) return null;
    halt();
    const { G: war, mass: wm, turn: wt } = V,
      k = document.createElement('canvas'),
      q = blick(view && { turn: view.turn, tilt: Math.max(view.tilt, 6) }, mass);
    k.width = k.height = n;
    stell(G, mass, q.turn);
    groesse(n, n, 1);
    richte(q, BAUPASST.rahmen(mass, q, 1));
    V.boden.visible = !view || view.schatten !== false;
    V.R.render(V.s, V.cam);
    V.boden.visible = true;
    k.getContext('2d').drawImage(V.c, 0, 0, n, n);
    S.bilder++;
    if (war && war !== G) stell(war, wm, wt);
    // (many pictures and nobody looking at the stage itself: it goes as well, after a while)
    const X = V;
    if (!X.c.isConnected) (clearTimeout(X.uhr), (X.uhr = setTimeout(() => V === X && !X.c.isConnected && zu(), 45000)));
    return k;
  }
  return {
    S,
    B,
    VERH,
    zeige,
    film,
    halt,
    bild,
    zurueck: () => V && V.zurueck && V.zurueck(),
    stoff,
    zu,
    offen: () => !!V,
  };
})();
