// ===================== planer: where a built thing turns (BAUBUEHNE) =====================
// What was built after a plan (id_bau.js) is looked at before it stands in the garden: on a small stage of its own in the window, in daylight, its shadow under it. First from where the
// photograph shows it, then once all round, so that one sees its back; a finger or the mouse turns it on.
//   BAUBUEHNE.zeige(G, mass, { turn, tilt })        → a canvas on which it turns (one stage for all of them: the last one shown has it)
//   BAUBUEHNE.bild(G, mass, { turn, tilt }, n)      → a canvas with a picture of it, clear around it       G: bau_stoff.js netze(K, BAUBUEHNE.stoff), its front to −z
//   BAUBUEHNE.zu()                                  gives back what it holds of the graphics card (it does so by itself when nobody has looked for a while)
// turn: degrees to the right of its front, tilt: above level – as the plan says them (bau_plan.js view).
// A drawing surface of its own beside the garden's: the garden's pictures, its light and its shadows have nothing to do with it, and nothing of it has to be read back.
import * as THREE from 'three';
import { T } from '../grund_text.js';
export const BAUBUEHNE = (() => {
  const B = 300, // as large as it is shown
    H = 200,
    FELD = 26,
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
      cam = new THREE.PerspectiveCamera(FELD, B / H, 0.05, 300),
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
    V = { R, c, s, cam, sonne, um, E, G: null, mass: [1, 1, 1], turn: 0, uhr: 0, lauf: 0 };
    c.addEventListener('webglcontextlost', e => (e.preventDefault(), (V = null)));
    c.className = 'dreht';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', T('Das gebaute Ding, zum Drehen'));
    c.title = T('Ziehen dreht es');
    return V;
  }
  function zu() {
    if (!V) return;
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
  // so that all of it is to be seen from every side
  function blick(turn, tilt, verh) {
    const [w, h, d] = V.mass,
      r = Math.hypot(w, d) / 2,
      t = tilt * RAD,
      a = turn * RAD,
      hoch = (h / 2) * Math.cos(t) + r * Math.abs(Math.sin(t)),
      halb = Math.tan((FELD / 2) * RAD),
      weit = 1.07 * Math.max(hoch / halb, r / halb / verh) + r * Math.cos(t);
    V.cam.aspect = verh;
    V.cam.near = Math.max(0.02, weit - 2 * (r + h));
    V.cam.far = weit + 4 * (r + h);
    V.cam.updateProjectionMatrix();
    V.cam.position.set(Math.sin(a) * Math.cos(t) * weit, h / 2 + Math.sin(t) * weit, Math.cos(a) * Math.cos(t) * weit);
    V.cam.lookAt(0, h / 2, 0);
  }
  function groesse(b, h, n) {
    V.R.setPixelRatio(n);
    V.R.setSize(b, h, false);
  }

  // ---------------- it turns ----------------
  function zeige(G, mass, { turn = -30, tilt = 12 } = {}) {
    if (!auf()) return null;
    const X = V,
      nr = ++X.lauf,
      ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
    stell(G, mass, turn);
    let w = turn,
      o = tilt,
      hand = null,
      weg = 0,
      steht = ruhig,
      ab = NaN,
      bereit = false;
    const noch = () => V === X && X.lauf === nr;
    function male() {
      if (!noch() || !bereit) return;
      const t = performance.now();
      groesse(B, H, Math.min(2, window.devicePixelRatio || 1));
      blick(w, o, B / H);
      X.R.render(X.s, X.cam);
      X.c.dataset.winkel = w.toFixed(1);
      S.ms = performance.now() - t;
    }
    // a moment as the photograph has it, then once round and back to where it was
    const weich = t => t * t * (3 - 2 * t);
    function schritt(jetzt) {
      if (!noch()) return;
      weg = X.c.isConnected ? 0 : weg + 1;
      if (weg > 40) return void (X.uhr = setTimeout(() => noch() && !X.c.isConnected && zu(), 45000));
      if (X.c.isConnected && !document.hidden && bereit) {
        if (ab !== ab) ab = jetzt;
        const t = Math.max(0, Math.min(1, (jetzt - ab - 1100) / RUNDE));
        if (!steht && !hand) {
          w = turn + 360 * (0.5 * t + 0.5 * weich(t));
          // (looked at a little from above on the way)
          o = tilt + (Math.max(tilt, 15) - tilt) * Math.sin(Math.PI * t);
          male();
          if (t >= 1) ((steht = true), (w = turn), (o = tilt), male());
        }
      }
      requestAnimationFrame(schritt);
    }
    X.c.onpointerdown = e => {
      steht = true;
      hand = [e.clientX, e.clientY, w, o];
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
    // (the programs of the graphics card are made ready beside, where the browser can do that)
    groesse(B, H, Math.min(2, window.devicePixelRatio || 1));
    blick(w, o, B / H);
    Promise.resolve(X.R.compileAsync ? X.R.compileAsync(X.s, X.cam) : null)
      .catch(() => null)
      .then(() => {
        bereit = true;
        male();
        if (noch()) requestAnimationFrame(schritt);
      });
    return X.c;
  }

  // ---------------- a picture ----------------
  function bild(G, mass, { turn = -30, tilt = 12 } = {}, n = 256) {
    if (!auf()) return null;
    const { G: war, mass: wm, turn: wt } = V,
      k = document.createElement('canvas');
    k.width = k.height = n;
    stell(G, mass, turn);
    groesse(n, n, 1);
    blick(turn, tilt, 1);
    V.R.render(V.s, V.cam);
    k.getContext('2d').drawImage(V.c, 0, 0, n, n);
    S.bilder++;
    if (war && war !== G) stell(war, wm, wt);
    return k;
  }
  return { S, zeige, bild, stoff, zu, offen: () => !!V };
})();
