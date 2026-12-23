"""natur-insekten: what both browser tests of the topic share (natur_insekten.py by day, natur_insekten_abend.py at the water and in the evening):
the clock on a day and hour, the camera set by hand, the studio (every kind large on plain green), pictures as files."""
import os, base64, time

HELP = """window.NI = {
  tag(m, d, h, min = 0) { if (!DN.active) GAME.setMode('auto'); DN.e0 = Math.floor(Date.UTC(2026, m - 1, d) / 864e5) - Math.floor(CLOCK.t / 1440); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60 + min; DN.update(true); },
  // the camera set by hand: at (x, y, z) looking at (a, b, c), site metres; the insects drawn again for it, one full picture (grass and flowers are
  // drawn for the squares in view alone: listed again)
  bild(x, y, z, a, b, c, fov, q = 0.9) { const k = GAME.cam; k.near = 0.02; k.fov = fov; k.updateProjectionMatrix(); k.position.set(x, z, -y); k.up.set(0, 1, 0); k.lookAt(a, c, -b); k.updateMatrixWorld(true);
    if (window.VEG) VEG.update(k.position); if (window.BWHALM) BWHALM.update(true, 0.016); INSEKTEN.debug.zeichne(); GAME.RENDER.composer.render(); const u = document.querySelector('#stage canvas').toDataURL('image/jpeg', q); k.near = 0.1; k.updateProjectionMatrix(); return u; },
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
  // a place on the lawn, 5 … 10 m south of a house (in the sun), looking at it: [x, y, yaw]
  wiese() { const [cx, cy] = LAGE.C; let best = null; for (let r = 5; r < 22; r += 1.5) for (let a = 0; a < 6.28; a += 0.35) { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, k = BWKARTE.codeAt(x, y) & 31; if (k !== 18 && k !== 1) continue;
      const S = GPLAN.site().buildings.map(b => b.foot.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0])), d = S.map(p => Math.hypot(p[0] - x, p[1] - y)), m = Math.min(...d); if (m < 5 || m > 10) continue; const p = S[d.indexOf(m)]; if (p[1] - y < m * 0.7) continue;
      if (!best || m < best[3]) best = [x, y, Math.atan2(p[0] - x, p[1] - y) * 57.2958, m]; } return best || [cx, cy - 8, 0]; },
  // two metres before the sunny long side of the nearest house: [x, y, yaw]
  hauswand() { const b = GPLAN.site().buildings.find(q => q.key === 'bungalow') || GPLAN.site().buildings[0]; if (!b) return null; const f = b.foot, mx = (f[0][0] + f[2][0]) / 2, my = (f[0][1] + f[2][1]) / 2; let best = null;
    for (let i = 0; i < 4; i++) { const p = f[i], q = f[(i + 1) % 4], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, l = Math.hypot(x - mx, y - my) || 1; if (!best || y < best[3]) best = [x + (x - mx) / l * 1.6, y + (y - my) / l * 1.6, Math.atan2(mx - x, my - y) * 57.2958, y]; } return best; },
  // is there really a flower where the insects think there is one? seen from close by (not closer than 70 cm: right before the lens no flower is
  // drawn, bewuchs/bw_blume.js – so with a long lens), once with the flowers and once without them: how much
  // of the few millimetres round the place is drawn by the flowers (0–1) – by comparing the two pictures, not by the colour: a plantain's spike is as
  // green and brown as the lawn behind it. From two sides, for a flower is a card and may stand edge-on
  probe(o, d = 0.85, fov = 7.4) { const n = o.n || [0, 0, 1], w0 = Math.abs(n[2]) > 0.7 ? 0.6 : Math.atan2(n[0], n[1]), M = BWBLUME.meshes.map(m => m.mesh), t = document.createElement('canvas'); t.width = 36; t.height = 40; const g = t.getContext('2d', { willReadFrequently: true });
    const blick = w => { NI.bild(o.x + Math.sin(w) * d, o.y + Math.cos(w) * d, o.z + 0.2 * d, o.x, o.y, o.z - 0.003, fov, 0.3); const c = document.querySelector('#stage canvas'); g.drawImage(c, c.width / 2 - 18, c.height / 2 - 14, 36, 40, 0, 0, 36, 40); return g.getImageData(0, 0, 36, 40).data; };
    let best = 0; for (const w of [w0, w0 + 1.4]) { const mit = blick(w); M.forEach(m => m.layers.disableAll()); const ohne = blick(w); M.forEach(m => m.layers.enable(0)); let k = 0; for (let q = 0; q < mit.length; q += 4) if (Math.abs(mit[q] - ohne[q]) + Math.abs(mit[q + 1] - ohne[q + 1]) + Math.abs(mit[q + 2] - ohne[q + 2]) > 24) k++;
      best = Math.max(best, k / (mit.length / 4)); if (best > 0.5) break; } return best; },
  // draw calls of the two meshes in one frame
  zieht() { const R = GAME.R, f = R.renderBufferDirect; let n = 0; R.renderBufferDirect = function (c, s, g, m, o, gr) { if (/^insekten/.test(o.name)) n++; return f.apply(this, arguments); }; GAME.shot(); R.renderBufferDirect = f; return n; },
}"""


def speicher(OUT, name, url):
    kopf, daten = url.split(',', 1)
    open(os.path.join(OUT, name + ('.png' if 'png' in kopf else '.jpg')), 'wb').write(base64.b64decode(daten))
    print('shot', name, flush=True)


def bis(E, ausdruck, n=200, sek=0):
    """lets the garden run on in steps of a tenth of a second until the expression holds: n steps, and at least so many seconds of the clock on the wall
    (a model or a picture on its way, the graphics card's answer and a program being compiled do not care how fast the garden's time runs here)"""
    t0, i = time.time(), 0
    while i < n or time.time() - t0 < sek:
        if E('!!(' + ausdruck + ')'): return True
        E('GAME.step(0.1)')
        time.sleep(0.04)
        i += 1
    return False
