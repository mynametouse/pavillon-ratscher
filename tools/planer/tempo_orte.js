// tempo_orte.js – the places tempo.py measures at (docs/planer/tempo.md), handed to tools/pruef/fluss_laptop.js as its own: the garden as it is today and a finished garden in
// it, from above, on foot, in the evening. Everything comes from the packet (window.SITE), so the same places are there on any property.
(() => {
  const P = GAME.P,
    A = SITE.ankunft,
    S = SITE.start,
    boden = (x, y) => KERN.ground(x, y) || 0,
    planer = an => (an ? !GBAU.on && KERN.scenario('gartenbau').run() : GBAU.on && GBAU.exit()),
    uhr = m => {
      CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + m;
      DN.update(true);
    },
    dreh = v => (s, a) => {
      if (P.mode === 'walk') P.yaw = a.yaw + v * s;
      else P.az = a.az + v * 0.6 * s;
      GAME.render();
    },
    fuss = (x, y, yaw) => {
      planer(false);
      GAME.view(x, y, boden(x, y) + 1.62, yaw, -4);
    },
    // where most of what was planned stands
    mitte = () => {
      const I = GBAU.state.items,
        m = v => v.sort((a, b) => a - b)[v.length >> 1];
      return I.length ? [m(I.map(i => i.x)), m(I.map(i => i.y))] : S.pos;
    },
    raus = (Math.atan2(A.vor[0] - A.tor[0], A.vor[1] - A.tor[1]) * 180) / Math.PI,
    taste = (an, key) => dispatchEvent(new KeyboardEvent(an ? 'keydown' : 'keyup', { key, bubbles: true }));
  const garten = id => ({
    hin: () => {
      planer(true);
      GG.ansicht('vogel', { ganz: true });
      window.__garten = 0;
      GGFERTIG.zeige(id).then(r => (window.__garten = r && r.ok ? 1 : -1));
    },
    bis: () => window.__garten !== 0 && !(window.GGFERTIG && GGFERTIG.stand && GGFERTIG.stand.laeuft),
  });
  const ORTE = {
    vogel: { name: 'Vogelblick, der Garten von heute', hin: () => (planer(true), GG.ansicht('vogel', { ganz: true })), ruhe: 1000, bewege: dreh(50) },
    plan: { name: 'Plan von oben', hin: () => (planer(true), GG.ansicht('plan', { ganz: true })), ruhe: 1000, bewege: () => GAME.render() },
    fuss: {
      name: 'zu Fuß durch den Garten',
      hin: () => fuss(...S.pos, S.yaw),
      ruhe: 1000,
      an: () => taste(true, 'w'),
      bewege: (s, a) => {
        P.yaw = a.yaw + 60 * s;
        GAME.render();
      },
      aus: () => taste(false, 'w'),
    },
    strasse: { name: 'vor dem Tor, die Nachbarschaft ringsum', hin: () => fuss(...A.vor, raus), ruhe: 1000, bewege: dreh(60) },
    abend: {
      name: 'abends im Garten, 21:40',
      hin: () => {
        uhr(1300);
        fuss(...S.pos, S.yaw);
      },
      ruhe: 2000,
      bewege: dreh(60),
      weg: () => uhr(840),
    },
    fertig: { name: 'fertiger Garten, Vogelblick', ...garten('familiengarten'), ruhe: 1500, bewege: dreh(50) },
    fertigfuss: {
      name: 'fertiger Garten, zu Fuß',
      hin: () => {
        const [x, y] = mitte();
        fuss(x + 3, y + 3, 220);
      },
      ruhe: 2000,
      bewege: dreh(60),
    },
    fertigabend: {
      name: 'fertiger Garten, abends',
      hin: () => {
        const [x, y] = mitte();
        uhr(1300);
        fuss(x + 3, y + 3, 220);
      },
      ruhe: 2500,
      bewege: dreh(60),
      weg: () => uhr(840),
    },
  };
  window.FLUSS_OPT = Object.assign(window.FLUSS_OPT || {}, { mehr: ORTE });
  window.TEMPO_ORTE = ORTE;
  // ---- who draws: one picture, every draw written down with what it belongs to and its material → [[pass, thing, material, triangles] …]
  window.TEMPO_WER = (still = false) => {
    const R = GAME.R,
      rbd = R.renderBufferDirect,
      L = [],
      scn = GAME.scene;
    const wem = o => {
      const n = [];
      for (let q = o; q && q !== scn; q = q.parent) if (q.name) n.push(q.name.replace(/[-_ ]?\d+(_\d+)*$/g, '#'));
      return n.length ? n[n.length - 1] + (n.length > 1 ? ' > ' + n[0] : '') : '(ohne Namen) ' + ((o.geometry && o.geometry.type) || '');
    };
    R.renderBufferDirect = function (camera, scene, g, m, o, gr) {
      if (o.isInstancedMesh && scene === scn && (!o.count || o._zusammen)) return rbd.call(this, camera, scene, g, m, o, gr); // (skipped: render/werte.js)
      const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0,
        c = (Math.min(gr ? gr.count : n, n, g.drawRange.count) / 3) * (o.isInstancedMesh ? o.count : 1);
      let t = o;
      while (t.parent) t = t.parent;
      L.push([t !== scn ? 'Durchgang' : scene && scene.isScene && !m.isMeshDepthMaterial ? 'Bild' : 'Schatten', wem(o), (m.name || m.type) + (m.transparent ? ' durchsichtig' : ''), Math.round(c)]);
      return rbd.call(this, camera, scene, g, m, o, gr);
    };
    try {
      R.shadowMap.needsUpdate = true;
      still ? GAME.shot() : GAME.film(0, true);
    } finally {
      R.renderBufferDirect = rbd;
    }
    return L;
  };
  // ---- the textures by name: who uses them, how large they are on the card (tempo_zaehler.js)
  window.TEMPO_BILDER = () => {
    const R = GAME.R,
      W = new Map();
    const nimm = (t, wer) => {
      if (!t || !t.isTexture) return;
      const x = R.properties.get(t).__webglTexture;
      if (!x) return;
      const b = TEMPO.texBytes(x);
      if (!b) return;
      const im = t.image || {},
        q = W.get(x) || { b, w: im.width, h: im.height, d: im.depth, name: t.name || String(im.currentSrc || im.src || '').split('/').slice(-2).join('/'), wer: new Set() };
      if (q.wer.size < 4) q.wer.add(wer);
      W.set(x, q);
    };
    const mat = (m, wer) => {
      for (const k in m) if (m[k] && m[k].isTexture) nimm(m[k], wer + '.' + k);
      const U = m.uniforms || R.properties.get(m).uniforms;
      for (const k in U || {}) {
        const v = U[k] && U[k].value;
        Array.isArray(v) ? v.forEach(t => nimm(t, wer + '.' + k)) : nimm(v, wer + '.' + k);
      }
    };
    GAME.scene.traverse(o => {
      for (const m of o.material ? [].concat(o.material) : []) mat(m, m.name || m.type);
    });
    nimm(GAME.scene.environment, 'environment');
    nimm(GAME.scene.background, 'background');
    return [...W.values()].sort((a, b) => b.b - a.b).map(q => [Math.round(q.b / 1e4) / 100, `${q.w}×${q.h}${q.d > 1 ? '×' + q.d : ''}`, q.name, [...q.wer].join(' ')]);
  };
  // ---- the shader programs: what kind of material asked for each, and what it is made of
  window.TEMPO_PROGRAMME = () => {
    const R = GAME.R,
      W = new Map();
    GAME.scene.traverse(o => {
      for (const m of o.material ? [].concat(o.material) : []) {
        const q = R.properties.get(m).programs;
        if (!q) continue;
        for (const p of q.values()) {
          const s = W.get(p) || new Set();
          s.add(m.name || m.type);
          W.set(p, s);
        }
      }
    });
    return R.info.programs.map(p => [p.id, p.name, p.usedTimes, [...(W.get(p) || [])].slice(0, 12).join(' · '), p.cacheKey.length, !!W.get(p)]);
  };
  return 0;
})();
