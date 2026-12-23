// ===================== natur-haeuser: how the houses with a file of their own are built, step by step (GBWHAUS, pure) =====================
// Falko, 22.12.2026: „… auch zeigen, wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück … umsetzen.“ A
// wagon, a yurt, a mound house are not the framed house gb_werk.js knows how to put up. Each of them names its own steps next to its
// construction – B.bau = { das, R, platz, schnur, annahmen, schritte } –; here they become components, grips and a film with the tools of
// gb_werk.js, which calls GBWHAUS.plan(W, K). What touches what is asked of the parts themselves: in every step the piece that rests on
// something standing comes first.
//   schritte: [{ id, ph, titel, was, achten, fehler, sicher, werkzeug, material, min, leute, art, fest, pruef, innen,
//                aus: [[name of the parts (K.teil), name of the component, { bg, je: 'stueck' | 'gruppe' | 'alles' | number, kg, lager, f }] …] }]
export const GBWHAUS = (() => {
  let K = null;
  // where a component waits: by its material
  const LAGER = {
    stange: 'holz',
    rahmenholz: 'holz',
    radholz: 'klein',
    laden: 'bretter',
    tuerholz: 'bretter',
    eiche: 'holz',
    trim: 'bretter',
    leinen: 'klein',
    decke: 'klein',
    wolle: 'klein',
    gurt: 'klein',
    seil: 'klein',
    reet: 'klein',
    weide: 'holz',
    lehm: 'schuett',
    rundholz: 'holz',
    rinde: 'holz',
    putz: 'schuett',
  };
  const lagerVon = m =>
    LAGER[m] ||
    (/^(tuch|zier)_/.test(m)
      ? 'klein'
      : /^dach_/.test(m)
        ? /schindel|pappe|gruen/.test(m)
          ? 'platten'
          : 'blech'
        : undefined);
  // kg of a shape of its own (netz): sheets and cloth by the square metre, solids by their volume
  const JE_M2 = {
      dach_blech: 7,
      dach_well: 6,
      dach_schindel: 12,
      dach_pappe: 6,
      dach_gruen: 90,
      leinen: 1.6,
      decke: 1.4,
      wolle: 1.5,
      glas: 10,
      gel_rasen: 120,
    },
    DICHTE = {
      ofen: 900,
      stahl: 2600,
      zink: 700,
      radholz: 700,
      stange: 680,
      eiche: 700,
      beton: 2200,
      platte: 2300,
      seil: 400,
      reet: 160,
      lehm: 1600,
      gel_erde: 1500,
      gel_mutter: 1300,
    };
  function netzKg(p) {
    const { pos, n } = p.netz;
    let V = 0,
      A = 0;
    for (let t = 0; t < n; t++) {
      const i = t * 9,
        [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.subarray(i, i + 9),
        ux = bx - ax,
        uy = by - ay,
        uz = bz - az,
        vx = cx - ax,
        vy = cy - ay,
        vz = cz - az,
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      A += Math.hypot(nx, ny, nz) / 2;
      V += (ax * nx + ay * ny + az * nz) / 6;
    }
    const m2 = JE_M2[p.m] || (/^(tuch|zier)_/.test(p.m) ? 0.6 : 0);
    return m2 ? (A / (p.duenn ? 1 : 2)) * m2 : Math.min(Math.abs(V), 1.2) * (DICHTE[p.m] || 480);
  }
  const hv = t => K.huelleVon(t.p),
    mitte = t => K.mitte(hv(t));
  // towards the one who works: out from the middle of the house, or in from the wall
  function hin(t, innen) {
    const c = mitte(t),
      l = Math.hypot(c[0], c[1]);
    if (l < 0.25) return [0, 1];
    return innen ? [-c[0] / l, -c[1] / l] : [c[0] / l, c[1] / l];
  }
  // where it is held: a broad piece (a ring, a cloth, a whole wall lying) at two opposite edges, anything else as gb_werk.js does
  function griffe(t) {
    const h = hv(t),
      w = h[1] - h[0],
      d = h[3] - h[2],
      z = Math.min(h[5], Math.max(h[4], 1.2));
    if (Math.min(w, d) < 1.1) return null;
    const y = (h[2] + h[3]) / 2;
    return [
      [h[1], y, z],
      [h[0], y, z],
    ];
  }
  // the components of a step
  function teile(W, s) {
    const out = [];
    for (const [bt, name, x = {}] of s.aus || []) {
      const P = W.nimm(bt, x.bg, x.f);
      if (!P.length) continue;
      const je = x.je || (P.length > 12 ? Math.ceil(P.length / 10) : 'stueck'),
        G = [];
      if (je === 'alles') G.push([null, P]);
      else if (je === 'gruppe') {
        const M = new Map();
        for (const p of P) M.set(p.bg || '', [...(M.get(p.bg || '') || []), p]);
        G.push(...M);
      } else {
        const n = je === 'stueck' ? 1 : je;
        // neighbours together: along the longer side of all of them, then upwards
        const h = K.huelleVon(P),
          i = h[1] - h[0] >= h[3] - h[2] ? 0 : 1,
          Q = P.map(p => ({ p, c: K.mitte(K.huelle(p)) }));
        if (n > 1) Q.sort((a, b) => (a.p.bg || '').localeCompare(b.p.bg || '') || a.c[i] - b.c[i] || a.c[2] - b.c[2]);
        for (let k = 0; k < Q.length;) {
          // (a package does not run round the corner: only parts of one wall)
          let e = k + 1;
          while (e < Q.length && e - k < n && (Q[e].p.bg || '') === (Q[k].p.bg || '')) e++;
          G.push([k, Q.slice(k, e).map(q => q.p)]);
          k = e;
        }
      }
      G.forEach(([k, p], j) => {
        const wo = x.wo && x.wo[p[0].bg],
          t = W.teil(
            `${s.id}-${bt.toLowerCase().replace(/[^a-z]+/g, '')}${G.length > 1 ? '-' + (j + 1) : ''}`,
            wo ? name + ' ' + wo : name,
            p,
            { lager: x.lager || lagerVon(p[0].m) }
          ),
          nz = p.reduce((v, q) => v + (q.netz ? netzKg(q) : 0), 0);
        if (x.kg != null) t.kg = x.kg;
        else if (nz) t.kg = t.kg + nz >= 10 ? Math.round(t.kg + nz) : Math.max(0.1, Math.round((t.kg + nz) * 10) / 10);
        out.push(t);
        void k;
      });
    }
    return out;
  }
  // set one after the other: the lowest first, each only when it rests on the ground or on what stands
  function reihe(L, steht) {
    const offen = L.slice().sort((a, b) => hv(a)[4] - hv(b)[4]),
      out = [],
      fest = t => hv(t)[4] <= 0.031 || [...out, ...steht].some(e => beruehrt(t, e));
    while (offen.length) {
      let i = offen.findIndex(fest);
      if (i < 0) i = 0;
      out.push(offen.splice(i, 1)[0]);
    }
    return out;
  }
  const beruehrt = (a, b) =>
    K.fern(hv(a), hv(b)) <= 0.03 &&
    a.p.some(p => b.p.some(q => K.fern(K.huelle(p), K.huelle(q)) <= 0.03 && K.abstand(p, q) <= 0.03));
  // the leaves of a door in the building's frame
  function fluegel(d) {
    const s = d.dir < 0 ? -1 : 1,
      P = v => [d.x + s * v[0], d.y + s * v[1], d.z0 + v[2]];
    return (d.teile || []).map(p => {
      const q = Object.assign({}, p, { ph: 6 });
      if (p.t === 'box') {
        const a = P([p.a[0], p.a[2], p.a[4]]),
          b = P([p.a[1], p.a[3], p.a[5]]);
        q.a = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), a[2], b[2]];
      } else if (p.t === 'stab') {
        q.von = P(p.von);
        q.bis = P(p.bis);
        if (p.n) q.n = [s * p.n[0], s * p.n[1], p.n[2]];
      } else if (p.c) q.c = P(p.c);
      return q;
    });
  }
  // a small scaffold that carries what hangs in the air until the rest holds it: g = { x, y, b: half its breadth, z0, z1 } – four legs, a frame,
  // braces; it goes with the step that says weg: 'geruest'
  function geruest(W, g) {
    const p = [],
      b = g.b,
      k = 0.04;
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        p.push(
          K.box('holz', g.x + i * b - k, g.x + i * b + k, g.y + j * b - k, g.y + j * b + k, g.z0, g.z1 - 0.1, 'z')
        );
    for (const i of [-1, 1]) {
      p.push(K.box('holz', g.x - b - 0.08, g.x + b + 0.08, g.y + i * b - k, g.y + i * b + k, g.z1 - 0.1, g.z1, 'x'));
      p.push(
        K.stab([g.x - b, g.y + i * (b + 0.05), g.z0 + 0.2], [g.x + b, g.y + i * (b + 0.05), g.z1 - 0.3], [0.03, 0.06])
      );
      p.push(
        K.stab([g.x + i * (b + 0.05), g.y - b, g.z0 + 0.2], [g.x + i * (b + 0.05), g.y + b, g.z1 - 0.3], [0.03, 0.06])
      );
    }
    return W.teil('geruest', 'Gerüst in der Mitte', p, { hilf: 'geruest', kg: 48, mass: null, lager: 'holz' });
  }
  // ---------------------------------------------------------------- the plan ----------------------------------------------------------------
  function platz(W, D) {
    const R = D.R,
      S = [Math.min(R[1], R[0] + 0.9), R[3] + 2.1];
    W.platz = {
      saege: S.map(K.r3),
      misch: [K.r3(R[1] + 1.5), K.r3(R[3] + 0.7)],
      aushub: [K.r3(R[0] - 1.6), K.r3((R[2] + R[3]) / 2)],
    };
    const X = K.film(),
      T = W.leute(3),
      b = K.boecke(W, S);
    X.mal(
      K.griff(T[0], 'messen', [R[0], R[3], 0.02], [-0.4, 1], { mit: T[1], an2: [R[1], R[3], 0.02], n2: [0.4, 1] }),
      K.griff(T[2], 'holen', [S[0], S[1], 0.7], [0, 1], { teil: b.id })
    );
    X.mal(
      K.griff(T[2], 'setzen', [S[0], S[1], 0.7], [0, 1], { teil: b.id, ort: 'saege' }),
      K.griff(T[0], 'schauen', [S[0] - 0.55, S[1], 0.8], [-1, 0], { ort: 'saege' })
    );
    W.schritt('platz', 0, text(D.platz), { setzt: [b], film: X, minuten: D.platz.min || 90 });
  }
  const text = s => ({
    titel: s.titel,
    was: s.was,
    achten: s.achten,
    fehler: s.fehler,
    sicher: s.sicher || '',
    werkzeug: s.werkzeug && s.werkzeug.length ? s.werkzeug : ['Maßband', 'Wasserwaage', 'Akkuschrauber'],
    material: s.material || [],
  });
  function plan(W, werkzeug) {
    const D = W.B.bau;
    if (!D || !D.schritte) return false;
    K = werkzeug;
    W.annahme('Links und rechts gelten, wenn man drinnen steht und zur Tür schaut.', 'modell');
    W.annahme('Maße und Stückzahlen stammen aus dem Modell, Gewichte aus üblichen Rohdichten.', 'modell');
    W.annahme(
      'Zeiten für geübte Laien, ohne Pausen und Wege. Keine Statik: Tragendes vorher mit einem Zimmermann durchsprechen.'
    );
    for (const a of D.annahmen || []) W.annahme(a);
    if (D.platz) platz(W, D);
    else K.anfang(W, D.R, false);
    const steht = [];
    for (const s of D.schritte) {
      const G = s.geruest ? geruest(W, s.geruest) : null,
        L = reihe(teile(W, s), G ? [...steht, G] : steht),
        X = K.film(),
        T = W.leute(s.leute || (L.length > 1 ? 3 : 2));
      if (s.tuer)
        for (const d of W.B.doors) {
          const p = fluegel(d);
          L.push(
            W.teil(
              'tuer-' + d.key,
              d.name || (W.B.doors.length > 1 ? 'Türflügel ' + (d.dir > 0 ? 'links' : 'rechts') : 'Türblatt'),
              p,
              {
                tuer: d.key,
                kg: d.kg || d.w * (d.z1 - d.z0) * (d.glass ? 20 : 17),
                mass: [5, Math.round(d.w * 100), Math.round((d.z1 - d.z0) * 100)],
                lager: d.glass ? 'glas' : 'bretter',
                m: 'tuerholz',
              }
            )
          );
        }
      if (!L.length && !s.nur) continue;
      if (G) L.unshift(G);
      if (s.vorher) X.mal(K.griff(T[0], s.vorher, mitte(L[0]), hin(L[0], s.innen)));
      if (L.length)
        K.serie(X, L, T, {
          art: s.art || 'setzen',
          fest: s.fest === undefined ? 'schrauben' : s.fest,
          pruef: s.pruef || 'wasserwaage',
          n: t => hin(t, s.innen),
          an: t => griffe(t) || K.halt(t),
          n2: t => (griffe(t) ? [-1, 0] : hin(t, s.innen)),
        });
      X.mal(K.griff(T[T.length - 1], 'schauen', L.length ? mitte(L[L.length - 1]) : [0, D.R[3], 1.2], [0, 1]));
      W.schritt(s.id, s.ph, text(s), {
        setzt: L,
        nimmt: s.weg ? W.weg(s.weg) : [],
        film: X,
        minuten: s.min || 30 + L.length * 8,
        warten: s.warten || 0,
      });
      steht.push(...L);
    }
    for (let ph = 1; ph <= 8; ph++) W.rest(ph);
    K.schluss(W, D.R, true);
    return true;
  }
  return { plan, fluegel, netzKg };
})();
if (typeof window !== 'undefined') window.GBWHAUS = GBWHAUS;
