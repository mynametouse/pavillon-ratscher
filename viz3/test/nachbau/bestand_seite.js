// v27: what the tests of „today put right“ need inside the page (viz3/test/nachbau/bestand.mjs without a browser, viz3/test/natur_bestand.py in one): where on
// the page a tree or a building can be taken, what the program says of it, what is drawn and what one runs into.
//   BE.sicht(art, id, x, y, h, r)   looks at it from whichever side it can be seen → the pixel where the pointer is on it, or null
//   BE.boden(x, y)                  the pixel under which the page finds that ground      BE.baum(i)  BE.mitte(id)  BE.kol()  BE.waende()  BE.netze()
window.BE = (() => {
  const cv = () => document.querySelector('#stage canvas'),
    V = new THREE.Vector3(), M = new THREE.Matrix4(),
    hoch = (x, y) => (RATSCHER.hAt ? RATSCHER.hAt(x, y) : 0),
    zeiger = (t, p, o) => new PointerEvent(t, Object.assign({ bubbles: true, cancelable: true, clientX: p[0], clientY: p[1], pointerId: 1, button: t === 'pointermove' ? -1 : 0,
      buttons: t === 'pointerup' ? 0 : 1, pointerType: 'mouse', isPrimary: true }, o)),
    ev = (t, p, o) => cv().dispatchEvent(zeiger(t, p, o)),
    wie = p => ({ target: cv(), clientX: p[0], clientY: p[1], button: 0 });
  // a point of the world on the page
  function pix(x, y, z) {
    GAME.cam.updateMatrixWorld();
    const r = cv().getBoundingClientRect(), p = V.set(x, z, -y).project(GAME.cam);
    if (p.z > 1) return null;
    const q = [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
    return q[0] < r.left + 3 || q[1] < r.top + 3 || q[0] > r.right - 3 || q[1] > r.bottom - 3 ? null : q;
  }
  // the pixel under which the page itself finds the ground (x, y)
  function boden(x, y) {
    SITEPLAN.ground(wie([400, 300])); // (the plan's camera follows when it is asked)
    let p = pix(x, y, hoch(x, y));
    for (let i = 0; i < 8 && p; i++) {
      const g = SITEPLAN.ground(wie(p));
      if (!g) return null;
      if (Math.hypot(g[0] - x, g[1] - y) < 0.02) return p;
      const a = pix(x, y, 0), b = pix(g[0], g[1], 0);
      if (!a || !b) return p;
      p = [p[0] + a[0] - b[0], p[1] + a[1] - b[1]];
    }
    return p;
  }
  const treffer = p => (GGBEST.treffer ? GGBEST.treffer(wie(p)) : null),
    gleich = (g, art, id) => !!g && g.art === art && String(g.id) === String(id);
  // the pixel nearest to a point of the world where the pointer is on what is meant
  function wo(art, id, x, y, z, weit = 66) {
    const m = pix(x, y, z);
    if (!m) return null;
    for (let a = 0; a <= weit; a += 6)
      for (let i = 0; i < (a ? 12 : 1); i++) {
        const p = [m[0] + Math.cos(i * 0.5236) * a, m[1] + Math.sin(i * 0.5236) * a];
        if (gleich(treffer(p), art, id)) return p;
      }
    return null;
  }
  // … from whichever side it can be seen
  function sicht(art, id, x, y, h, r = 42) {
    for (const el of [44, 62, 26])
      for (let az = 0; az < 360; az += 45) {
        GAME.orbit(az, el, r, [x, y, Math.min(4, h * 0.4)]);
        GAME.step(0.02);
        const p = wo(art, id, x, y, hoch(x, y) + h * 0.55);
        if (p) return p;
      }
    return null;
  }
  const rec = i => (i >= 2e6 ? STRAUCHREG[i - 2e6] : i >= 1e6 ? (RATSCHER.treeRecs || [])[i - 1e6] : BAUMREG.get(i)),
    KOL = () => GAME.COL;
  // a tree of today: as the program says it is, as it is drawn, and what one runs into
  function baum(i) {
    const b = GBBEST.baum(i);
    if (!b) return null;
    const q = { x: b.x, y: b.y, h: b.h, r: b.r, fehlt: !!b.fehlt, name: b.name, wo: b.wo || null }, R = rec(i);
    if (R && R.inst && R.inst.length) {
      const [im, j] = R.inst[0];
      im.getMatrixAt(j, M);
      const e = M.elements;
      q.bild = [e[12], -e[14]];
      q.breit = Math.hypot(e[0], e[1], e[2]);
      q.hoch = Math.hypot(e[4], e[5], e[6]);
    }
    const c = R && R.col != null && R.col >= 0 ? KOL()[R.col] : null;
    if (c) q.kol = [(c[0] + c[1]) / 2, (c[2] + c[3]) / 2, c[7] == null ? 0 : c[7]];
    if (i >= 1e6 && i < 2e6 && window.WCOL && WCOL.ready) q.stamm = WCOL.treeAt(b.x, b.y, 0.4) >= 0;
    return q;
  }
  // everything one runs into, one line each: middle, half sizes, turn, heights and from which phase on – whether it is kept as a box of the world or turned about a
  // point ([9] = { cx, cy, c, s }: game/walkable.js)
  const kol = () => KOL().map(c => {
      const r = c[9], x = (c[0] + c[1]) / 2, y = (c[2] + c[3]) / 2, Q = v => Math.round(v * 1000) || 0,
        P = r ? [r.cx + x * r.c - y * r.s, r.cy + x * r.s + y * r.c, Math.atan2(r.s, r.c)] : [x, y, 0], w = ((Math.round((P[2] * 180) / Math.PI * 10) / 10) % 90 + 90) % 90 % 90;
      return [Q(P[0]), Q(P[1]), ...[c[1] - c[0], c[3] - c[2]].map(v => Q(v / 2)).sort((a, b) => a - b), w, Q(c[4]), Q(c[5]), c[7] == null || c[7] === 0 ? 0 : c[7]].join(' ');
    });
  function anders(a, b) {
    let k = Math.abs(a.length - b.length);
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) k++;
    return k;
  }
  // … only where each of them is, how high and from when on: a model's box lies closer round it once it was moved (turned with it instead of round its corners)
  const ort = L => L.map(t => t.split(' ')).map(q => [q[0], q[1], q[5], q[6], q[7]].join(' '));
  const welche = (a, b) => { const L = []; for (let i = 0; i < Math.max(a.length, b.length) && L.length < 4; i++) if (a[i] !== b[i]) L.push(i + ': ' + b[i] + ' → ' + a[i]); return L; };
  // the walls of the houses, as the vehicles and whoever walks out there meet them (world/worldcol.js), within 300 m
  function waende() {
    const L = [];
    WCOL.each(-300, -300, 300, 300, (s, A) => L.push(s + ': ' + [0, 1, 2, 3].map(k => Math.round(A[s * 4 + k] * 1000)).join(' ')));
    return L.sort();
  }
  // what is drawn in the garden of today: nets that show, and all of them
  function netze() {
    let alle = 0, da = 0;
    GAME.scene.traverse(o => {
      if (!o.isMesh) return;
      alle++;
      let s = o.visible;
      for (let a = o.parent; a && s; a = a.parent) s = a.visible;
      if (s) da++;
    });
    return { alle, da };
  }
  const best = () => JSON.stringify(GBAU.state.best),
    heute = () => SITEPLAN.siteState().heute || {},
    sel = () => (GG.sel ? { art: GG.sel.art, id: GG.sel.id } : null),
    eig = () => ((document.querySelector('#ggeig') || {}).textContent || '').replace(/\s+/g, ' ').trim();
  // the middle, the height and the box of a neighbour's building – and how far its corners are drawn away from where they were built (its place in the nets it
  // shares: gbau/gb_fernhaus.js GBHAUS), once it was moved
  function mitte(id) {
    const H = HEUTE.get(id), R = GBBEST.rechtecke('h:' + id);
    if (!H || !R.length) return null;
    const P = R.flatMap(r => GEOH.rectCorners(r)), xs = P.map(p => p[0]), ys = P.map(p => p[1]), b = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      q = { m: [R[0].c[0], R[0].c[1]], az: R[0].az, h: H.h || 3, b }, L = (window.GBHAUS && GBHAUS.stuecke && GBHAUS.stuecke(id)) || [];
    let n = 0, dx = 0, dy = 0;
    for (const s of L) {
      const A = s.me.geometry.attributes.position.array;
      for (let i = 0; i < s.n * 3; i += 3) {
        n++;
        dx += A[s.v0 * 3 + i] - s.p[i];
        dy -= A[s.v0 * 3 + i + 2] - s.p[i + 2];
      }
    }
    if (n) q.bild = [dx / n, dy / n];
    return q;
  }
  return { cv, ev, wie, pix, boden, wo, sicht, treffer, baum, kol, ort, anders, welche, waende, netze, best, heute, sel, eig, mitte, hoch, rec };
})();
