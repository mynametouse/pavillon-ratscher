// film.js: what drehen.py needs inside the planner (window.FILM): a camera of its own, things that come up out of the ground, places in the picture
window.FILM = (() => {
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), T3V = GAME.cam.position.constructor;
  let D = [];
  // the free camera: position and target in site metres (x east, y north, z up), up: the way that is up in the picture when one looks straight down
  const K = { p: [0, 0, 100], q: [0, 0, 0], fov: 45, up: null, sx: 0.14, an: false }; // (an: from the first place it is put at; until then the planner looks through its own, for the cover of the printed plan, too. sx: how far to the right of the middle the picture's middle sits – the page has its words on the left)
  function kam(p, q, fov, up) { K.an = true; K.p = p; K.q = q; K.fov = fov; K.up = up || null; }
  function setz() {
    const c = GAME.cam, h = K.p[2]; c.up.set(0, 1, 0); if (K.up) c.up.set(K.up[0], 0, -K.up[1]);
    c.fov = K.fov; c.near = h > 12 ? 0.8 : 0.08; c.position.set(K.p[0], K.p[2], -K.p[1]); c.lookAt(K.q[0], K.q[2], -K.q[1]); const e = GAME.R.domElement; c.setViewOffset(e.width, e.height, -K.sx * e.width, -(K.sy || 0) * e.height, e.width, e.height); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return true;
  }
  // a line on the ground as the picture shows it (0…1, from the top left), every half metre
  function rand(G) {
    const o = [];
    for (let i = 0; i < G.length; i++) { const a = G[i], b = G[(i + 1) % G.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
      for (let k = 0; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n, v = new T3V(x, KERN.ground(x, y) + 0.05, -y).project(GAME.cam); o.push([+((v.x + 1) / 2).toFixed(5), +((1 - v.y) / 2).toFixed(5)]); } }
    return o;
  }
  // everything planned, to rise out of the ground one after another: nearest to (mx, my) first
  function bereit(mx, my) {
    if (window.GBBUENDEL) GBBUENDEL.schalte(false);
    D = [...GB3D.LIVE.values()].map(L => {
      let hoch = 0.4, near = 1e9, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const v = new T3V(); L.group.updateMatrixWorld(true); L.group.matrixAutoUpdate = true;
      L.group.traverse(m => { const g = m.geometry; if (!g || !g.attributes || !g.attributes.position) return; const A = g.attributes.position, s = Math.max(1, Math.floor(A.count / 400));
        for (let i = 0; i < A.count; i += s) { v.fromBufferAttribute(A, i).applyMatrix4(m.matrixWorld); const X = v.x, Y = -v.z; hoch = Math.max(hoch, v.y - KERN.ground(X, Y)); near = Math.min(near, Math.hypot(X - mx, Y - my)); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } });
      return { L, typ: L.it.typ, h: Math.min(hoch, 9) + 0.15, d: 0.5 * near + 0.5 * Math.hypot((x0 + x1) / 2 - mx, (y0 + y1) / 2 - my), y: L.group.position.y };
    });
    return D.length;
  }
  // how far the wave has come (metres), how long a thing takes to come up (metres of the wave)
  function steig(r, b) {
    for (const q of D) { const p = cl((r - q.d) / b), c = 1.25, e = p >= 1 ? 1 : 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); q.L.group.visible = p > 0; q.L.group.position.y = q.y - q.h * (1 - e); q.L.group.updateMatrixWorld(true); }
  }
  function bild(q) { GAME.film(0.04, true); return document.querySelector('#stage canvas').toDataURL('image/jpeg', q); }
  // places on the ground (and above it) as the picture shows them: [[x, y, height over the ground] …] → 0…1 from the top left
  const punkte = L => L.map(([x, y, h]) => { const v = new T3V(x, KERN.ground(x, y) + (h || 0), -y).project(GAME.cam); return [+((v.x + 1) / 2).toFixed(5), +((1 - v.y) / 2).toFixed(5)]; });
  const markiere = () => { if (window.markDirty) markDirty(true); else GAME.R.shadowMap.needsUpdate = true; };
  return { K, markiere, kam, setz, rand, punkte, bereit, steig, bild };
})(); 0
