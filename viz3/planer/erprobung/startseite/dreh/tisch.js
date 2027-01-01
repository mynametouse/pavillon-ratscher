// tisch.js: lays printed sheets and a folding rule on the garden's table, as things of the 3D garden: they lie in its light and in the shade of the tree (window.TISCH)
window.TISCH = (() => {
  const hoch = q => { let C = q.constructor; for (;;) { const p = Object.getPrototypeOf(C.prototype); if (!p || !(p.isTexture || p.isMesh || p.isBufferGeometry || p.isMeshStandardMaterial || p.isBufferAttribute)) return C; C = p.constructor; } };
  let szene = null, Mesh, Geo, Attr, Mat, Tex, tisch = null; const TT = {};
  function auf() {
    const L = [...GB3D.LIVE.values()]; szene = L[0].group; while (szene.parent) szene = szene.parent;
    szene.traverse(m => { if (!m.isMesh) return; const g = m.geometry; if (!Mesh && !m.isInstancedMesh && !m.isSkinnedMesh) Mesh = hoch(m); if (!Geo && g) Geo = hoch(g);
      if (!Attr && g && g.attributes.position && g.attributes.position.isBufferAttribute) Attr = hoch(g.attributes.position);
      for (const a of Array.isArray(m.material) ? m.material : [m.material]) { if (!a) continue; if (!Mat && a.isMeshStandardMaterial) Mat = hoch(a); if (!Tex && a.map && a.map.isTexture) Tex = hoch(a.map); } });
    return [Mesh, Geo, Attr, Mat, Tex].map(q => !!q).join();
  }
  // the top of the table: its place, its height
  function platte(id) { const L = GB3D.LIVE.get(id) || [...GB3D.LIVE.values()].find(l => l.it.id === id); let h = -1e9; const v = new (GAME.cam.position.constructor)(); L.group.updateMatrixWorld(true);
    L.group.traverse(m => { const A = m.geometry && m.geometry.attributes.position; if (!A) return; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(m.matrixWorld); if (Math.hypot(v.x - L.it.x, -v.z - L.it.y) < 0.25) h = Math.max(h, v.y); } });
    return (tisch = { x: L.it.x, y: L.it.y, z: h, az: ((L.it.az || 0) * Math.PI) / 180 }); }
  async function bild(n) { if (TT[n]) return TT[n]; const im = new Image(); im.src = '../blatt/' + n + '.png'; await im.decode(); const t = new Tex(im); t.colorSpace = 'srgb'; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = 1008; t.magFilter = 1006; t.needsUpdate = true; return (TT[n] = t); }
  // a flat piece w × h (metres) with its middle at (a, b) of the table (a: along it, b: across), turned by w°, lying z above the wood; form(u, v): how far it lifts there
  function stueck(w, h, a, b, grad, z, form, mat, nx = 14, ny = 20) {
    const P = [], U = [], I = [], c = Math.cos(tisch.az), s = Math.sin(tisch.az), g = tisch.az + (grad * Math.PI) / 180, cg = Math.cos(g), sg = Math.sin(g), X = tisch.x + a * c + b * s, Y = tisch.y - a * s + b * c;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, p = (u - 0.5) * w, q = (v - 0.5) * h; P.push(X + p * cg + q * sg, tisch.z + z + form(u, v), -(Y - p * sg + q * cg)); U.push(u, v); if (i < nx && j < ny) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } }
    const G = new Geo(); G.setAttribute('position', new Attr(new Float32Array(P), 3)); G.setAttribute('uv', new Attr(new Float32Array(U), 2)); G.setIndex(I); G.computeVertexNormals(); G.computeBoundingSphere(); const m = new Mesh(G, mat); m.frustumCulled = false; szene.add(m); return m;
  }
  let schatten = null;
  function weich() { if (schatten) return schatten; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), I = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const d = Math.min(i, j, 127 - i, 127 - j) / 13, k = Math.min(1, d); I.data[(j * 128 + i) * 4 + 3] = 150 * k * k * (3 - 2 * k); } x.putImageData(I, 0, 0); const t = new Tex(c); t.needsUpdate = true; return (schatten = new Mat({ map: t, color: 0x000000, transparent: true, depthWrite: false, roughness: 1 })); }
  async function blatt(n, a, b, grad, lage, ecke = [1, 0]) {
    const t = await bild(n), m = new Mat({ map: t, color: 0xe2ded6, roughness: 0.92, metalness: 0, side: 2 }), z = 0.0025 + lage * 0.0016, heben = (u, v) => { const p = Math.max(0, (ecke[0] ? u : 1 - u) - 0.55) / 0.45, q = Math.max(0, (ecke[1] ? v : 1 - v) - 0.55) / 0.45; return 0.012 * p * p * q * q + 0.0012 * Math.sin(u * 3.1) * Math.sin(v * 2.3); };
    const s = stueck(0.21 + 0.014, 0.297 + 0.014, a + 0.0025, b - 0.0025, grad, z - 0.0009, () => 0, weich(), 1, 1); s.renderOrder = 1 + lage * 2; const e = stueck(0.21, 0.297, a, b, grad, z, heben, m); e.renderOrder = 2 + lage * 2; e.receiveShadow = true; e.castShadow = false; return [s, e];
  }
  // the sun's shadow map only for the table: fine enough for a leaf's shade on paper
  function licht(halb = 2.6) { szene.traverse(l => { if (!l.isDirectionalLight || !l.castShadow) return; const c = l.shadow.camera, r = l.position.clone().sub(l.target.position); c.left = c.bottom = -halb; c.right = c.top = halb; l.target.position.set(tisch.x, tisch.z, -tisch.y); l.position.copy(l.target.position).add(r); l.target.updateMatrixWorld(); c.updateProjectionMatrix(); l.shadow.normalBias = 0.004; l.shadow.bias = -0.0002; }); FILM.markiere(); }
  // a folding rule, three limbs of twenty centimetres, open; the page's own (its picture is drawn here)
  function stab(von, a, b, grad, z) {
    const c = document.createElement('canvas'), B = 1600, H = 128; c.width = B; c.height = H; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ecdcb2'); g.addColorStop(1, '#dcc68f'); x.fillStyle = g; x.fillRect(0, 0, B, H); x.fillStyle = '#2b2519'; x.font = '600 46px "IBM Plex Sans", sans-serif'; x.textAlign = 'center';
    for (let m = 1; m < 200; m++) { const X = (m / 200) * B, l = m % 10 === 0 ? 50 : m % 5 === 0 ? 38 : 25; x.fillRect(X - 1.2, 0, m % 10 === 0 ? 3.4 : 2, l); if (m % 10 === 0) x.fillText(von + m / 10, X, 98); }
    for (const X of [26, B - 26]) { const r = x.createRadialGradient(X - 5, H / 2 - 6, 2, X, H / 2, 17); r.addColorStop(0, '#fff'); r.addColorStop(0.6, '#aab0b0'); r.addColorStop(1, '#5d6262'); x.fillStyle = r; x.beginPath(); x.arc(X, H / 2, 17, 0, 7); x.fill(); }
    const t = new Tex(c); t.colorSpace = 'srgb'; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = 1008; t.needsUpdate = true; const s = stueck(0.2 + 0.03, 0.016 + 0.014, a + 0.003, b - 0.003, grad, z - 0.002, () => 0, weich(), 1, 1); s.renderOrder = 20; const m = stueck(0.215, 0.016, a, b, grad, z, () => 0, new Mat({ map: t, roughness: 0.6, metalness: 0, side: 2 }), 1, 1); m.renderOrder = 21; m.receiveShadow = true; return m;
  }
  // the wood a little greyer than it came
  function holz(id, r, g, b) { const L = GB3D.LIVE.get(id); L.group.traverse(m => { if (m.isMesh && m.material && m.material.map) { m.material = m.material.clone(); m.material.color.setRGB(r, g, b); } }); }
  // a place on the table (along, across, height over it) → in the garden
  const ort = (a, b, h) => { const c = Math.cos(tisch.az), s = Math.sin(tisch.az); return [tisch.x + a * c + b * s, tisch.y - a * s + b * c, tisch.z + h]; };
  return { auf, platte, blatt, stab, stueck, licht, holz, ort, get T() { return tisch; } };
})(); 0
