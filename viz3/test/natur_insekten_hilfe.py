"""natur-insekten: what both browser tests of the topic share (natur_insekten.py by day, natur_insekten_abend.py at the water and in the evening):
the clock on a day and hour, the camera set by hand, the studio (every kind large on plain green), pictures as files."""
import os, base64

HELP = """window.NI = {
  tag(m, d, h, min = 0) { if (!DN.active) GAME.setMode('auto'); DN.e0 = Math.floor(Date.UTC(2026, m - 1, d) / 864e5) - Math.floor(CLOCK.t / 1440); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60 + min; DN.update(true); },
  // the camera set by hand: at (x, y, z) looking at (a, b, c), site metres; the insects drawn again for it, one full picture
  bild(x, y, z, a, b, c, fov, q = 0.9) { const k = GAME.cam; k.near = 0.02; k.fov = fov; k.updateProjectionMatrix(); k.position.set(x, z, -y); k.up.set(0, 1, 0); k.lookAt(a, c, -b); k.updateMatrixWorld(true);
    if (window.VEG) VEG.update(k.position); INSEKTEN.debug.zeichne(); GAME.RENDER.composer.render(); const u = document.querySelector('#stage canvas').toDataURL('image/jpeg', q); k.near = 0.1; k.updateProjectionMatrix(); return u; },
  // the studio: a renderer of its own, a plain green, the sun from the left
  studio(art, teil = 0) { if (!NI.st) { const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(1280, 760); R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.22;
      const S = new THREE.Scene(); S.background = new THREE.Color(0x6f8550); const I = INSBILD.neu({ nah: 64, fern: 300 }); S.add(I.nah, I.fern); NI.st = { R, S, I, cam: new THREE.PerspectiveCamera(30, 1280 / 760, 0.005, 50) }; }
    const { R, S, I, cam } = NI.st, K = INSBILD.KIND, nm = a => { const l = Math.hypot(...a); return a.map(v => v / l); },
      kam = (p, z, f) => { cam.position.set(p[0], p[2], -p[1]); cam.fov = f; cam.updateProjectionMatrix(); cam.lookAt(z[0], z[2], -z[1]); cam.updateMatrixWorld(); };
    I.anfang(); I.U.uZ.value = 1.3;
    if (art === 'sitzt' || art === 'fliegt') { const luft = art === 'fliegt' ? 1 : 0, L = Object.keys(K);
      L.slice(teil * 9, teil * 9 + 9).forEach((k, i) => { const T0 = INSBILD.T[k], g = T0.wie ? INSBILD.T[T0.wie] : T0, fm = (T0.fl || g.fl)[0], an = 0.85, F = nm([Math.sin(an), -Math.cos(an), luft ? 0.25 : 0]), U = nm([-F[0] * F[2], -F[1] * F[2], 1 - F[2] * F[2]]);
        I.einer(((i % 3) - 1) * 1.6, 0, (1 - Math.floor(i / 3)) * 1.05, fm === 0 ? 0.55 : fm > 1.5 ? 0.85 : 1, F, U, fm === 0 ? (luft ? 0.5 : 0.18) : fm > 1.5 ? 0.25 : /schweb|fliege|gold/.test(k) ? 0.35 : 0, fm === 0 ? 0 : luft, K[k], 0.3, luft, k === 'leucht' ? 1 : -0.9); });
      kam([0, -9.2, 2.8], [0, 0, 0], 20); }
    else if (art === 'wahr') { const F = nm([0.7, -0.7, 0]), u = [0, 0, 1], e = [['biene', 0.013, 0, 0], ['biene', 0.013, 0, 1], ['erd', 0.019, 0, 0], ['erd', 0.019, 0, 1], ['acker', 0.017, 0, 1], ['schweb', 0.011, 0.35, 1], ['pfau', 0.02, 0.25, 0], ['zitrone', 0.021, 1.45, 0], ['blau', 0.012, 0.4, 0], ['weiss', 0.019, 0.8, 1]];
      e.forEach(([k, s, fl, l], i) => I.einer((i - 4.5) * 0.05, 0, 0.02 * (i % 2), s, F, u, fl, l, K[k], 0.3, l, 0)); kam([0, -0.55, 0.22], [0, 0, 0.01], 50); }
    I.U.uPx.value = 760 / (2 * Math.tan(cam.fov * Math.PI / 360)); I.ende(); R.render(S, cam); return R.domElement.toDataURL('image/jpeg', 0.92); },
  atlas() { return NI.st.I.bild.toDataURL('image/png'); },
  // a place on the lawn under the open sky, 4 … 9 m from a house, looking at it: [x, y, yaw]
  wiese() { const [cx, cy] = LAGE.C; let best = null; for (let r = 5; r < 22; r += 1.5) for (let a = 0; a < 6.28; a += 0.35) { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, k = BWKARTE.codeAt(x, y) & 31; if (k !== 18 && k !== 1) continue;
      const S = GPLAN.site().buildings.map(b => b.foot.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0])), d = S.map(p => Math.hypot(p[0] - x, p[1] - y)), m = Math.min(...d); if (m < 5 || m > 9) continue; const p = S[d.indexOf(m)];
      if (!best || m < best[3]) best = [x, y, Math.atan2(p[0] - x, p[1] - y) * 57.2958, m]; } return best || [cx, cy - 8, 0]; },
  // two metres before the sunny long side of the nearest house: [x, y, yaw]
  hauswand() { const b = GPLAN.site().buildings.find(q => q.key === 'bungalow') || GPLAN.site().buildings[0]; if (!b) return null; const f = b.foot, mx = (f[0][0] + f[2][0]) / 2, my = (f[0][1] + f[2][1]) / 2; let best = null;
    for (let i = 0; i < 4; i++) { const p = f[i], q = f[(i + 1) % 4], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, l = Math.hypot(x - mx, y - my) || 1; if (!best || y < best[3]) best = [x + (x - mx) / l * 1.6, y + (y - my) / l * 1.6, Math.atan2(mx - x, my - y) * 57.2958, y]; } return best; },
  // is there really a flower where the insects think there is one? seen from the side, a hand's breadth away: how much of the picture's middle has the
  // flower's colour (0–1), and how much of the rest
  probe(o, farbe) { const n = o.n || [0, 0, 1], w = Math.abs(n[2]) > 0.7 ? [0.6, -0.8] : [n[0], n[1]], l = Math.hypot(w[0], w[1]) || 1; NI.bild(o.x + w[0] / l * 0.26, o.y + w[1] / l * 0.26, o.z + 0.05, o.x, o.y, o.z - 0.003, 24, 0.5);
    const c = document.querySelector('#stage canvas'), t = document.createElement('canvas'); t.width = t.height = 96; const g = t.getContext('2d'); g.drawImage(c, c.width / 2 - 96, c.height / 2 - 96, 192, 192, 0, 0, 96, 96); const d = g.getImageData(0, 0, 96, 96).data, f = [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16)), fs = f[0] + f[1] + f[2];
    let m = 0, r = 0, nm = 0, nr = 0; for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) { const q = (y * 96 + x) * 4, a = d[q] + d[q + 1] + d[q + 2], e = Math.abs(d[q] / a - f[0] / fs) + Math.abs(d[q + 1] / a - f[1] / fs) + Math.abs(d[q + 2] / a - f[2] / fs), hit = a > 240 && e < 0.17 ? 1 : 0;
      if (Math.abs(x - 48) < 9 && y > 42 && y < 62) { m += hit; nm++; } else if (Math.hypot(x - 48, y - 48) > 38) { r += hit; nr++; } } return [m / nm, r / nr]; },
  // draw calls of the two meshes in one frame
  zieht() { const R = GAME.R, f = R.renderBufferDirect; let n = 0; R.renderBufferDirect = function (c, s, g, m, o, gr) { if (/^insekten/.test(o.name)) n++; return f.apply(this, arguments); }; GAME.shot(); R.renderBufferDirect = f; return n; },
}"""


def speicher(OUT, name, url):
    kopf, daten = url.split(',', 1)
    open(os.path.join(OUT, name + ('.png' if 'png' in kopf else '.jpg')), 'wb').write(base64.b64decode(daten))
    print('shot', name, flush=True)
