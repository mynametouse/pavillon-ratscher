// The scenes drawn upright for the film of the loading screen (docs/planer/tempo.md, „Der hochkante Film“), in the planner's own invented garden `eben`. Put into the open garden by
// viz3/test/film_hoch.py, behind produkt.js (PF) and with hoch_wuchs.js (HW) from the page's first moment. 30 pictures a second; the camera stands still: what moves is the garden.
//   HOCHFILM.oeffne(name) → number of pictures      HOCHFILM.bild(n) → { bild: JPEG, fern?: PNG }      HOCHFILM.vorher() → JPEG of the garden without what is planned
(() => {
  const P = PF,
    H = (window.HOCHFILM = { S: {}, FPS: 30, proben: 2 });
  H.szene = (name, sek, f) => (H.S[name] = { name, sek, f });
  H.zahl = name => Math.round(H.S[name].sek * H.FPS);
  H.oeffne = async name => {
    H.offen = await H.S[name].f();
    P.linie(false);
    return H.zahl(name);
  };
  // ---- one picture out of several, each a fraction of a pixel beside the other: leaves do not glitter ----
  const HELL = new Float32Array(256).map((_, i) => (i / 255) ** 2.2),
    ZURUECK = new Uint8ClampedArray(4096).map((_, i) => Math.round(255 * (i / 4095) ** (1 / 2.2))),
    VERSATZ = [[0.13, -0.31], [-0.37, 0.19], [0.38, 0.34], [-0.14, -0.06], [0.02, 0.44], [-0.44, -0.4], [0.31, 0.05], [-0.2, 0.47]]; // prettier-ignore
  let K2 = null,
    SUM = null;
  H.zeichne = (q, n = H.proben, guete = 0.95) => {
    const L = P.leinwand(),
      B = L.width,
      T = L.height,
      k = GAME.cam;
    if (!K2 || K2.canvas.width !== B || K2.canvas.height !== T) {
      const c = document.createElement('canvas');
      c.width = B;
      c.height = T;
      K2 = c.getContext('2d', { willReadFrequently: true });
      SUM = new Float32Array(B * T * 3);
    }
    SUM.fill(0);
    const nah = k.near;
    for (let i = 0; i < n; i++) {
      P.stell(...q);
      k.setViewOffset(B, T, VERSATZ[i % 8][0], VERSATZ[i % 8][1], B, T);
      k.updateProjectionMatrix();
      GAME.RENDER.composer.render();
      K2.drawImage(L, 0, 0);
      const D = K2.getImageData(0, 0, B, T).data;
      for (let j = 0, m = 0; m < SUM.length; j += 4, m += 3) {
        SUM[m] += HELL[D[j]];
        SUM[m + 1] += HELL[D[j + 1]];
        SUM[m + 2] += HELL[D[j + 2]];
      }
    }
    k.clearViewOffset();
    k.near = nah;
    k.updateProjectionMatrix();
    const I = K2.createImageData(B, T),
      D = I.data,
      g = 4095 / n;
    for (let j = 0, m = 0; m < SUM.length; j += 4, m += 3) {
      D[j] = ZURUECK[(SUM[m] * g) | 0];
      D[j + 1] = ZURUECK[(SUM[m + 1] * g) | 0];
      D[j + 2] = ZURUECK[(SUM[m + 2] * g) | 0];
      D[j + 3] = 255;
    }
    K2.putImageData(I, 0, 0);
    return K2.canvas.toDataURL('image/jpeg', guete);
  };
  H.bild = async n => {
    const L = H.offen;
    await L.je(n, n / H.FPS);
    return { bild: H.zeichne(L.kam), fern: L.fern ? P.ferne(L.kam, ...L.fern) : null };
  };
  // the garden of today, and the finished one, each out of many pictures: what stands still is taken from them
  H.vorher = async () => {
    GGANSICHT.vorher(true, true);
    P.step(6, 0.05);
    await P.licht();
    schatten();
    const d = H.zeichne(H.offen.kam, 6);
    GGANSICHT.vorher(false);
    P.step(6, 0.05);
    await P.licht();
    return d;
  };
  H.fertig = async () => {
    await H.offen.je(0, 99);
    return H.zeichne(H.offen.kam, 6);
  };
  const tag = async (id, min) => {
    await P.garten(id);
    GGFERTIG.abend(false);
    P.sommer();
    P.uhr(min);
    await P.licht();
    await bereit();
  };
  // every picture a mesh asks for has come and lies on the graphics card (the planner's own counters, grund/tempo/)
  const bereit = async () => {
    for (let i = 0; i < 2; i++) {
      GAME.shot();
      await P.warte(
        () => (!window.BILDER || BILDER.offen() === 0) && (!window.HOCH || !HOCH.S || !HOCH.S.wartet),
        20,
        1e-4
      );
    }
  };
  function schatten() {
    GAME.R.shadowMap.needsUpdate = true;
    GAME.scene.traverse(o => o.isLight && o.shadow && (o.shadow.needsUpdate = true));
  }
  const hoehe = m => {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    return m.geometry.boundingBox.max.y + m.position.y;
  };

  // ---- a whole garden comes onto the empty lawn: the ways run out from the terrace, hedges and flowers rise beside them, bench and table are set down ----
  H.OBEN = [-1.5, -33, 17.5, -1.7, -2.4, 0.4, 44];
  H.szene('w', 3.6, async () => {
    await tag('rosengarten', 690);
    const W = (HW.welle = { x: -1, y: 4.4, z: P.g(-1, 0), tempo: 12.5, t: 0 }),
      liste = [];
    HW.weg();
    for (const g of ['gbau:buendel', 'gplan']) {
      const G = GAME.scene.getObjectByName(g);
      if (!G) continue;
      G.traverse(m => {
        if (!m.isMesh || !m.geometry.attributes.position) return;
        const name = m.material.name || '',
          h = g === 'gplan' ? 9 : hoehe(m);
        let a;
        if (g === 'gplan') a = m.isInstancedMesh ? [4, 0.3, 1.0] : [1, 0.3, 0.8];
        else if (/^linie/.test(name)) a = [1, 0.22, 0.55];
        else if (/^pflanzen/.test(name)) a = [1, 0.42, 0.65];
        else if (/^(wiese|gruen)/.test(name)) a = [1, 0.2, 0.6];
        else if (h < 0.3) a = [2, 0, 0.3];
        else a = [3, 0.55, 0.5, 0.9];
        HW.art(m, ...a);
        liste.push(
          [g, name || m.material.type, m.geometry.attributes.position.count, +h.toFixed(2), a.join('/')].join(' ')
        );
      });
    }
    H.liste = liste;
    return {
      kam: H.OBEN,
      fern: [W.x, W.y, 32],
      je: (n, t) => {
        W.t = t;
        P.step(1, 1e-4);
        schatten();
      },
    };
  });

  // ---- a garden house is put together: every part lies ready on a pile, what is needed first on top, and goes to its place ----
  // (its front towards the one who looks: az 270 faces south, 300 a little to the west of it; auge, ziel: metres to the left of its middle, before it, above the ground)
  H.HAUS = {
    typ: 'laube',
    x: -0.5,
    y: -9.2,
    az: 300,
    min: 735,
    o: {},
    auge: [1.7, 10.2, 2.75],
    ziel: [-0.15, 0.8, 1.15],
    fov: 42,
  };
  // the axes of a part, the longest first, the thinnest last; its size along them; its middle
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function achsen(g, gerade) {
    const P = g.attributes.position,
      n = P.count,
      v = V3(),
      m = V3();
    let A = [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)];
    for (let i = 0; i < n; i++) m.add(v.fromBufferAttribute(P, i));
    m.divideScalar(n);
    if (!gerade) {
      // (a sloping sheet: the directions in which its corners are spread most and least, by Jacobi's turns)
      const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], // prettier-ignore
        E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // prettier-ignore
      for (let i = 0; i < n; i++) {
        const q = v.fromBufferAttribute(P, i).sub(m).toArray();
        for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[j][k] += (q[j] * q[k]) / n;
      }
      for (let runde = 0; runde < 24; runde++)
        for (const [j, k] of [
          [0, 1],
          [0, 2],
          [1, 2],
        ]) {
          // prettier-ignore
          if (Math.abs(C[j][k]) < 1e-9) continue;
          const w = 0.5 * Math.atan2(2 * C[j][k], C[j][j] - C[k][k]),
            c = Math.cos(w),
            d = Math.sin(w);
          for (let r = 0; r < 3; r++) [C[r][j], C[r][k]] = [c * C[r][j] + d * C[r][k], c * C[r][k] - d * C[r][j]];
          for (let r = 0; r < 3; r++) [C[j][r], C[k][r]] = [c * C[j][r] + d * C[k][r], c * C[k][r] - d * C[j][r]];
          for (let r = 0; r < 3; r++) [E[r][j], E[r][k]] = [c * E[r][j] + d * E[r][k], c * E[r][k] - d * E[r][j]];
        }
      A = [0, 1, 2].map(k => V3(E[0][k], E[1][k], E[2][k]).normalize());
    }
    const L = A.map(u => {
      let a = Infinity,
        b = -Infinity;
      for (let i = 0; i < n; i++) {
        const t = v.fromBufferAttribute(P, i).dot(u);
        if (t < a) a = t;
        if (t > b) b = t;
      }
      return { u, s: b - a, c: (a + b) / 2 };
    }).sort((p, q) => q.s - p.s);
    const mitte = V3();
    for (const q of L) mitte.addScaledVector(q.u, q.c);
    return { u: L.map(q => q.u), s: L.map(q => q.s), mitte };
  }
  H.szene('h', 3.9, async () => {
    const A = H.HAUS;
    await tag('landhaus', A.min);
    HW.weg();
    if (H.haus) P.weg(H.haus);
    const id = (H.haus = await P.ding(A.typ, A.x, A.y, A.az, A.o)),
      L = GB3D.LIVE.get(id),
      dort = ([x, y, z]) => {
        const [X, Y] = GB3D.toSite(L.r, x, y);
        return [X, Y, P.g(X, Y) + z];
      };
    await P.licht();
    await bereit();
    if (window.GBBUENDEL) GBBUENDEL.zieht(id);
    for (const c of L.group.children) c.visible = false;
    const G = new THREE.Group();
    L.group.add(G);
    // (in the order one builds: by phase; within it from the bottom to the top and from the left to the right; the covering strips of the walls after their boards)
    const SPAET = { Deckleiste: 2, Giebelleiste: 2, Eckbrett: 3, Fensterrahmen: 4, Fensterscheibe: 4, Fasche: 5, Fensterbrett: 5, 'Türfutter': 4, Griff: 6, 'Schließblech': 6, 'Türschwelle': 3, Trittstufe: 6, Innenseite: 0, Giebelinnenseite: 0 }, // prettier-ignore
      T = L.B.parts
        .filter(p => p.ph > 0 && p.ph < 8)
        .map(p => {
          const g = GB3D.geoOf(p),
            X = achsen(g, p.t === 'box'),
            m = X.mitte;
          g.translate(-m.x, -m.y, -m.z);
          const e = new THREE.Mesh(g, GB3D.mat(p.m, L.B.o)),
            klar = p.m === 'glas';
          e.castShadow = e.receiveShadow = !klar;
          if (klar) e.renderOrder = 2;
          G.add(e);
          return { p, e, m, X, rang: p.ph * 1000 + (SPAET[p.bt] ?? 1) * 100 + m.y * 9 - m.x * 2 - m.z };
        })
        .sort((a, b) => a.rang - b.rang);
    // two piles, what is used last at the bottom: timber in layers before the house, sheets flat beside it
    const STAPEL = {
        lang: { x: 0, z: -3.35, y: 0.05, b: 1.15, E: [V3(1, 0, 0), V3(0, 0, 1), V3(0, 1, 0)] },
        breit: { x: -3.75, z: -0.5, y: 0.05, b: 2.5, E: [V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0)] },
      },
      basis = U => {
        const W = U.map(u => u.clone()),
          M = new THREE.Matrix4().makeBasis(...W);
        if (M.determinant() < 0) (W[2].negate(), M.makeBasis(...W));
        return M;
      };
    for (const S of Object.values(STAPEL)) Object.assign(S, { voll: 0, dick: 0 });
    for (const q of [...T].reverse()) {
      const [, b, d] = q.X.s,
        S = STAPEL[b > 0.5 ? 'breit' : 'lang'],
        w = Math.min(b, S.b);
      if (S.voll + w > S.b + 1e-3) {
        S.y += S.dick + 0.006;
        S.voll = S.dick = 0;
      }
      q.q0 = new THREE.Quaternion().setFromRotationMatrix(basis(S.E).multiply(basis(q.X.u).transpose()));
      q.p0 = V3(S.x, S.y + d / 2, S.z)
        .addScaledVector(S.E[1], S.voll + w / 2 - S.b / 2)
        .addScaledVector(S.E[0], 0.05 * Math.sin(q.rang * 7));
      S.voll += w + 0.012;
      S.dick = Math.max(S.dick, d);
    }
    // (a thin strip is quickly nailed on, a beam or a sheet takes its time)
    const FLUG = 0.55, // seconds a part is on its way
      BAU = H.S.h.sek - 0.3 - FLUG,
      halt = new THREE.Quaternion(),
      tuer = L.doors.map(k => DOORS[k]).filter(Boolean),
      wert = q => (/leiste$/.test(q.p.bt || '') ? 0.28 : q.X.s[1] > 0.5 ? 1.5 : 1);
    let summe = 0;
    for (const q of T) ((q.ab = summe), (summe += wert(q)));
    for (const q of T) q.ab = 0.25 + (BAU * q.ab) / summe;
    H.teile = [T.length, +STAPEL.lang.y.toFixed(2), +STAPEL.breit.y.toFixed(2)];
    for (const d of tuer) d.group.visible = false;
    return {
      kam: [...dort(A.auge), ...dort(A.ziel), A.fov],
      je: (n, t) => {
        for (const q of T) {
          const k = P.sanft((t - q.ab) / FLUG),
            weit = q.p0.distanceTo(q.m);
          q.e.position.lerpVectors(q.p0, q.m, k);
          q.e.position.y += Math.sin(Math.PI * k) * (0.2 + 0.12 * weit);
          q.e.quaternion.slerpQuaternions(q.q0, halt, P.sanft((k - 0.08) / 0.8));
        }
        for (const d of tuer) d.group.visible = t > H.S.h.sek - 0.32;
        L.group.updateMatrixWorld(true);
        P.step(1, 1e-4);
        schatten();
      },
    };
  });

  // ---- ten years pass over the garden: from the place the first scene was seen from ----
  H.szene('j', 2, async () => {
    HW.weg();
    await tag('rosengarten', 690);
    GGJAHRE.zeige(true);
    P.step(8, 0.05);
    return {
      kam: H.OBEN,
      je: async n => {
        GGJAHRE.zeit(Math.min(10, n));
        DN.update(true);
        P.step(24, 0.05);
        await P.licht();
        if (window.GBSTAUDE) GBSTAUDE.fertig();
        await bereit();
      },
    };
  });
})();
