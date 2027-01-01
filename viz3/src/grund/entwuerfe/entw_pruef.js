// ===================== planer: is that a garden for this property? (ENTWPRUEF, pure) =====================
// The advisers of the program (gbau/gb_regeln.js, gplan/gplan_rules.js) judge one thing at a time. Whether a whole garden fits the property it was laid on is asked here – by
// the tests, by the probe page, and by the choice between several drawings of the same garden (entw_wahl.js):
//   ENTWPRUEF.pruefe(idee, site, { bau, db, dinge, hoehe, berater })  → { fehler: [{ art, text, i }], werte }
//     bau: GBIDEEN.bau, dinge: GGDATEN (what one sits on), hoehe(x, y): the ground as it is with the garden's earthworks, berater: what GBIDEEN.pruefe said
//   art  berater   an adviser has something against it          haus      something stands in a house            grenze   … over the border
//        terrasse  no hard place with a seat before the garden door              abend    no seat in the evening sun
//        weg       a door one cannot reach from the gate on a way                 ende     a way that leads nowhere
//        baum      something stands on a trunk of today                           belag    a bed, a lawn, a pond on a terrace, a yard, a way of today
//        teich     a second pond beside the one of today                          eben     a place, a hut, a pond on sloping ground
//        leer      hardly anything in it
// All of it on a raster of a quarter metre and the outlines the program itself uses.
import { GBREGELN } from '../../gbau/gb_regeln.js';
import { GBFORM } from '../../gbau/gb_form.js';
export const ENTWPRUEF = (() => {
  const { inP } = GBREGELN,
    Q = 0.25;
  const rand = (x, y, P, offen) => {
    let d = Infinity;
    for (let i = offen ? 1 : 0; i < P.length; i++) {
      const a = P[(i + P.length - 1) % P.length],
        b = P[i],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)));
      d = Math.min(d, Math.hypot(x - a[0] - t * ux, y - a[1] - t * uy));
    }
    return d;
  };
  const kasten = P => {
    const X = P.map(p => p[0]),
      Y = P.map(p => p[1]);
    return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
  };
  const HART = new Set(['platz-frei', 'platten', 'kies', 'holzdeck', 'sitzplatz', 'hirnplatz', 'hangterrasse']),
    WEG = new Set(['weg-frei', 'mulchweg', 'trittsteine']),
    WEICH = new Set(['wiese-frei', 'rasen-frei', 'rasen', 'wiese', 'beet-frei', 'stauden', 'gemuese', 'huegel-frei', 'teich-frei', 'teichfrei', 'teich', 'hecke-frei', 'wildhecke', 'hecke']), // prettier-ignore
    TEICH = new Set(['teich-frei', 'teichfrei', 'teich', 'teich-rund', 'teich-lang']),
    BODEN = new Set(['boden-eben', 'boden-mulde', 'boden-stufen']);
  // what one sits or lies on
  const sitz = (it, dinge) => {
    if (it.typ === 'gartenbank' || it.typ === 'halbstammbank' || it.typ === 'sitzplatz') return true;
    const m = it.typ === 'ding' && it.o && it.o.moebel && it.o.moebel[0],
      d = m && dinge && dinge.byId.get(m.d);
    if (m && m.d === 'sz-gartenbank') return true; // (the old bench of the scenes: only the page itself knows them by name, gg/gg_szenen_dinge.js)
    return !!d && (d.nutzen || []).some(n => n.art === 'sitzen' || n.art === 'liegen');
  };
  const tisch = it =>
    it.typ === 'ding' && it.o && it.o.moebel && /tisch|garnitur|tafel|baumscheibe/.test(it.o.moebel[0].d);
  // the raster over the plot: a value per cell
  function raster(site) {
    const K = kasten(site.boundary),
      x0 = K[0] - 1,
      y0 = K[2] - 1,
      nx = Math.ceil((K[1] - K[0] + 2) / Q),
      ny = Math.ceil((K[3] - K[2] + 2) / Q),
      G = { x0, y0, nx, ny, n: nx * ny };
    G.x = k => x0 + ((k % nx) + 0.5) * Q;
    G.y = k => y0 + (Math.floor(k / nx) + 0.5) * Q;
    G.k = (x, y) => {
      const i = Math.floor((x - x0) / Q),
        j = Math.floor((y - y0) / Q);
      return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
    };
    // every cell whose middle lies in P or nearer than pad to its edge
    const stempel = new Uint32Array(G.n);
    let nr = 0;
    G.male = (P, pad, f, offen) => {
      nr++;
      const setz = (i, j) => {
        const k = j * nx + i;
        if (stempel[k] === nr) return;
        stempel[k] = nr;
        f(k, x0 + (i + 0.5) * Q, y0 + (j + 0.5) * Q);
      };
      const n = P.length,
        von = (v, o) => Math.max(0, Math.ceil((v - o) / Q - 0.5)),
        bis = (v, o, m) => Math.min(m - 1, Math.floor((v - o) / Q - 0.5));
      if (!offen) {
        const B = kasten(P);
        for (let j = von(B[2], y0); j <= bis(B[3], y0, ny); j++) {
          const y = y0 + (j + 0.5) * Q,
            X = [];
          for (let i = 0, l = n - 1; i < n; l = i++)
            if (P[i][1] > y !== P[l][1] > y)
              X.push(((P[l][0] - P[i][0]) * (y - P[i][1])) / (P[l][1] - P[i][1]) + P[i][0]);
          X.sort((p, q) => p - q);
          for (let t = 0; t + 1 < X.length; t += 2)
            for (let i = von(X[t], x0); i <= bis(X[t + 1], x0, nx); i++) setz(i, j);
        }
      }
      if (!(pad > 0)) return;
      for (let i = offen ? 1 : 0; i < n; i++) {
        const [ax, ay] = P[(i + n - 1) % n],
          [bx, by] = P[i],
          ux = bx - ax,
          uy = by - ay,
          l = ux * ux + uy * uy || 1e-9;
        for (let r = von(Math.min(ay, by) - pad, y0); r <= bis(Math.max(ay, by) + pad, y0, ny); r++)
          for (let s = von(Math.min(ax, bx) - pad, x0); s <= bis(Math.max(ax, bx) + pad, x0, nx); s++) {
            const x = x0 + (s + 0.5) * Q - ax,
              y = y0 + (r + 0.5) * Q - ay,
              t = Math.max(0, Math.min(1, (x * ux + y * uy) / l)),
              dx = x - ux * t,
              dy = y - uy * t;
            if (dx * dx + dy * dy < pad * pad) setz(s, r);
          }
      }
    };
    return G;
  }
  function flut(G, frei, von) {
    const da = new Uint8Array(G.n),
      S = von.filter(k => k >= 0 && frei[k]);
    for (const k of S) da[k] = 1;
    while (S.length) {
      const k = S.pop();
      for (const d of [-1, 1, -G.nx, G.nx, -G.nx - 1, -G.nx + 1, G.nx - 1, G.nx + 1]) {
        const q = k + d;
        if (q < 0 || q >= G.n || da[q] || !frei[q]) continue;
        da[q] = 1;
        S.push(q);
      }
    }
    return da;
  }
  function pruefe(idee, site, o = {}) {
    const fehler = [],
      sag = (art, text, i = -1) => fehler.push({ art, text, i }),
      G = raster(site),
      U = idee.items.map(it => {
        const B = o.bau(it.typ, it.o);
        return B ? { it, B, P: GBREGELN.grundriss(it, B) } : null;
      });
    for (const m of o.berater || [])
      if (!m.ok) {
        sag('berater', m.art + ':' + m.k + ' ' + m.text, m.art === 'bau' ? m.i : -1);
        if (m.art !== 'bau') fehler[fehler.length - 1].pflanze = [].concat(m.i).pop() ?? -1;
      }
    // ---------------- where it stands ----------------
    U.forEach((u, i) => {
      if (!u || BODEN.has(u.it.typ)) return;
      const { it, P } = u,
        weg = WEG.has(it.typ);
      for (const b of site.buildings) {
        let n = 0;
        G.male(P, 0, (k, x, y) => {
          if (inP([x, y], b.foot) && rand(x, y, b.foot) > (weg || HART.has(it.typ) ? 0.2 : 0.06)) n++;
        });
        // (the end of a way may touch a wall with a corner)
        if (n * Q * Q > (weg ? 0.12 : 0.05) && it.st !== 'anbau')
          sag('haus', `${it.typ} (${it.st}) steckt ${(n * Q * Q).toFixed(2)} m² in ${b.name}`, i);
      }
      if (
        !GBREGELN.ganzIn(P, site.boundary) &&
        P.some(p => !inP(p, site.boundary) && rand(p[0], p[1], site.boundary) > 0.06)
      )
        sag('grenze', `${it.typ} (${it.st}) ragt über die Grenze`, i);
      if (!WEICH.has(it.typ) || TEICH.has(it.typ))
        for (const t of site.trees)
          if (
            inP([t[0], t[1]], P) &&
            inP([t[0], t[1]], site.boundary) &&
            // (gravel round an old trunk, with a bench: that is its place)
            it.st !== 'ent-baumplatz' &&
            !(it.typ === 'ding' && /baumbank|rundbank/.test(JSON.stringify(it.o.moebel || '')))
          )
            sag('baum', `${it.typ} (${it.st}) steht auf einem Stamm`, i);
    });
    // ---------------- what of today has a hard surface stays free ----------------
    const alt = [
      ...(site.belag || []).map(b => b.P),
      // (in short steps: a band through three points alone would cut off the corner between them)
      ...(site.wege || []).map(w => GBFORM.band(GBFORM.kurve(w.L.map(q => [q[0], q[1], 1]), false, 0.3), w.b).P), // prettier-ignore
    ];
    for (const P of alt) {
      const da = new Uint8Array(G.n);
      G.male(P, 0, k => (da[k] = 1));
      U.forEach((u, i) => {
        if (!u || !WEICH.has(u.it.typ)) return;
        let n = 0;
        G.male(u.P, 0, k => (n += da[k]));
        if (n * Q * Q > 0.8)
          sag('belag', `${u.it.typ} (${u.it.st}) liegt ${(n * Q * Q).toFixed(1)} m² auf Belag von heute`, i);
      });
    }
    const teich = U.findIndex(u => u && TEICH.has(u.it.typ));
    if (teich >= 0 && (site.reserve || []).length) sag('teich', 'ein zweiter Teich neben dem von heute', teich);
    // ---------------- ways: from the gate to every door ----------------
    const fest = new Uint8Array(G.n),
      hof = new Uint8Array(G.n),
      sperr = new Uint8Array(G.n);
    for (const P of alt) G.male(P, 0.2, k => (fest[k] = 1));
    for (const b of site.belag || []) G.male(b.P, 0, k => (hof[k] = 1));
    U.forEach(u => {
      if (!u) return;
      if (WEG.has(u.it.typ)) G.male(u.P, 0.2, k => (fest[k] = 1));
      else if (HART.has(u.it.typ)) (G.male(u.P, 0.25, k => (fest[k] = 1)), G.male(u.P, 0, k => (hof[k] = 1)));
    });
    // … and where one can go at all
    const frei = new Uint8Array(G.n);
    G.male(site.boundary, 0, k => (frei[k] = 1));
    // (a gap of less than about 80 cm between a house and the border is no way)
    G.male([...site.boundary, site.boundary[0]], 0.25, k => (frei[k] = 0), true);
    for (const b of [...site.buildings, ...(site.reserve || [])])
      (G.male(b.foot, 0.3, k => (sperr[k] = 1)), G.male(b.foot, 0.3, k => (frei[k] = 0)));
    const nah = (M, p, r) => {
        const L = [];
        for (let y = p[1] - r; y <= p[1] + r; y += Q) for (let x = p[0] - r; x <= p[0] + r; x += Q) if (Math.hypot(x - p[0], y - p[1]) <= r) { const k = G.k(x, y); if (k >= 0 && M[k]) L.push(k); } // prettier-ignore
        return L;
      },
      vonTor = flut(G, frei, nah(frei, site.gate, 1.2)),
      netz = flut(G, fest, nah(fest, site.gate, 1.3)),
      T = site.doors.map(d => ({ d, da: nah(vonTor, [d.ax, d.ay], 0.8).length > 0 }));
    // (a garage or a shed alone has no garden door, and no terrace belongs there)
    const gartentuer = T[0] && /^(terrasse|tuer)$/.test(T[0].d.art || 'tuer') ? T[0] : null;
    // (a house from border to border: what lies behind it is reached through it, from the garden door on)
    const hinten =
        gartentuer && !gartentuer.da ? flut(G, fest, nah(fest, [gartentuer.d.ax, gartentuer.d.ay], 1)) : null,
      frei2 = hinten ? flut(G, frei, nah(frei, [gartentuer.d.ax, gartentuer.d.ay], 0.8)) : null;
    let offen = 0;
    const an = ({ d, da }) => {
      const m = [d.x + (d.ax - d.x) * 0.5, d.y + (d.ay - d.y) * 0.5];
      return da ? nah(netz, m, 0.9).length : !hinten || !nah(frei2, [d.ax, d.ay], 0.8).length || nah(hinten, m, 0.9).length; // prettier-ignore
    };
    for (const t of T) {
      const { d, da } = t;
      if (d.art === 'tor') continue;
      // (a door on the border itself opens onto the street; at another house on the plot one door is enough)
      if (!inP([d.ax, d.ay], site.boundary) || rand(d.ax, d.ay, site.boundary) < 0.5) continue;
      if (an(t) || (d.key !== T[0].d.key && T.some(q => q.d.key === d.key && an(q)))) continue;
      offen++;
      sag('weg', `kein Weg vom ${da ? 'Tor' : 'Haus'} zur Tür ${d.key}${d.art ? ' (' + d.art + ')' : ''}`);
    }
    // … none that ends in the grass
    U.forEach((u, i) => {
      if (!u || u.it.typ !== 'weg-frei' || u.it.o.belag === 'gras' || u.it.st === 'ent-rinne') return; // (a mown path may lead into the meadow, the bed of the rain into its hollow) // prettier-ignore
      const L = GBFORM.welt(u.it, u.it.o.f.p),
        b = u.it.o.f.b || 1;
      for (const [z, w] of [
        [L[L.length - 1], L],
        [L[0], L.slice().reverse()],
      ]) {
        // prettier-ignore
        const p = [z[0], z[1]];
        // (the path through a ready-made corner: one comes in on one side and goes out on the other)
        if (/^ent-ecke-/.test(u.it.st || '')) continue;
        // (at a door, or at the foot of its steps)
        if (
          rand(p[0], p[1], site.boundary) < 1.4 ||
          site.doors.some(d => Math.hypot(d.x - p[0], d.y - p[1]) < 1.8 || Math.hypot(d.ax - p[0], d.ay - p[1]) < 1)
        )
          // prettier-ignore
          continue;
        if (nah(hof, p, 0.9).length) continue;
        if ((site.wege || []).some(q => rand(p[0], p[1], q.L, true) < q.b / 2 + 0.9)) continue;
        // another way it runs into, or something one goes there for
        const an = U.some(
          (v, j) =>
            v &&
            j !== i &&
            (WEG.has(v.it.typ)
              ? inP(p, v.P) || rand(p[0], p[1], v.P) < 0.7
              : !WEICH.has(v.it.typ) && !BODEN.has(v.it.typ) && !(v.it.typ === 'ding' && v.B.foot.hx < 0.3)
                ? inP(p, v.P) || rand(p[0], p[1], v.P) < 2.5
                : /^(gemuese|rasen-frei|rasen)$/.test(v.it.typ) || v.it.o.pflanzung === 'gemuese'
                  ? rand(p[0], p[1], v.P) < 1
                  : false)
        );
        if (!an)
          sag(
            'ende',
            `ein Weg (${(b * 1).toFixed(1)} m breit, ${GBFORM.laenge(w).toFixed(0)} m lang) endet im Gras bei ${p.map(v => v.toFixed(1))}`,
            i
          );
      }
    });
    // ---------------- the terrace at the door ----------------
    let terrasse = 0;
    if (gartentuer) {
      const d = gartentuer.d,
        m = [d.x + (d.ax - d.x) * 0.45, d.y + (d.ay - d.y) * 0.45];
      let t = flut(G, hof, nah(hof, m, 0.5));
      terrasse = t.reduce((s, v) => s + v, 0) * Q * Q;
      if (terrasse < 3.6) {
        // no room before the door, or no garden: then at another wall of its house, a few steps on a way from the door
        const b = site.buildings.find(q => rand(d.x, d.y, q.foot) < 0.5 || inP([d.x, d.y], q.foot));
        for (const u of U)
          // (a way of today may run along the wall between the two)
          if (u && u.it.st === 'terrasse' && HART.has(u.it.typ) && b && u.P.some(p => rand(p[0], p[1], b.foot) < 3.2)) {
            t = new Uint8Array(G.n);
            G.male(u.P, 0, k => (t[k] = 1));
            terrasse = t.reduce((s, v) => s + v, 0) * Q * Q;
          }
      }
      const S = U.some(u => u && sitz(u.it, o.dinge) && nah(t, [u.it.x, u.it.y], 0.4).length);
      if (terrasse < 3.6) sag('terrasse', `vor der Tür liegt keine Terrasse (${terrasse.toFixed(1)} m²)`);
      else if (!S) sag('terrasse', 'auf der Terrasse steht nichts zum Sitzen');
    }
    // ---------------- a seat in the evening sun ----------------
    let abend = 0,
      best = 0;
    if (o.L) {
      const L = o.L;
      for (let k = 0; k < L.n; k++)
        if (L.inn[k] && !L.blk[k] && L.dG[k] > 1 && L.dBau[k] > 0.6 && L.ab[k] > best && (!L.imGarten || L.imGarten[k]))
          best = L.ab[k];
      U.forEach(u => u && sitz(u.it, o.dinge) && (abend = Math.max(abend, L.at(L.ab, u.it.x, u.it.y))));
      if (abend < Math.min(2.2, best * 0.6))
        sag('abend', `der beste Sitzplatz hat ${abend.toFixed(1)} Stunden Abendsonne, möglich sind ${best.toFixed(1)}`);
    }
    // ---------------- level ground ----------------
    if (o.hoehe)
      U.forEach((u, i) => {
        if (
          !u ||
          BODEN.has(u.it.typ) ||
          WEG.has(u.it.typ) ||
          (WEICH.has(u.it.typ) && !TEICH.has(u.it.typ) && u.it.typ !== 'gemuese') ||
          (u.it.st === 'ent-mitte' && u.it.o.belag === 'kies') // (a middle of gravel lies as a lawn does: entw_hang.js)
        )
          return;
        // (lines follow the ground, an arch has four posts, a string of lights one at each end, and a lantern is too small to stand askew)
        if (
          /^(zaun|mauer|hecke|sichtschutz|trockenmauer|rosenbogen|lichterkette)/.test(u.it.typ) ||
          Math.max(u.B.foot.hx, u.B.foot.hy) < 0.45
        )
          return;
        // (under a house the land stays what it is, and where a stair is cut in the place ends)
        const Z = u.P.filter(
            p =>
              !(site.buildings || []).some(b => GBFORM.abstand(b.foot, p[0], p[1]) > -0.12) &&
              !(o.hoehe.treppe && o.hoehe.treppe(p[0], p[1]))
          ).map(p => o.hoehe(p[0], p[1])),
          h = Z.length ? Math.max(...Z) - Math.min(...Z) : 0;
        if (h > 0.16) sag('eben', `${u.it.typ} (${u.it.st}) steht schief: ${(h * 100).toFixed(0)} cm Unterschied`, i);
      });
    // ---------------- how much of the garden is made ----------------
    const voll = new Uint8Array(G.n);
    let garten = 0,
      gemacht = 0;
    U.forEach(u => u && !BODEN.has(u.it.typ) && G.male(u.P, 0.1, k => (voll[k] = 1)));
    for (const P of alt) G.male(P, 0, k => (voll[k] = 1));
    for (const q of idee.pflanzen) {
      const p = o.db && o.db.byId.get(q.id),
        r = p ? Math.min(2.5, (p.breite || 1.5) / 2) : 0.6;
      G.male([[q.x, q.y], [q.x + 0.01, q.y]], r, k => (voll[k] = 1), true); // prettier-ignore
    }
    G.male(site.boundary, 0, k => {
      if (sperr[k]) return;
      garten++;
      gemacht += voll[k];
    });
    const anteil = garten ? gemacht / garten : 0;
    if (anteil < 0.3) sag('leer', `nur ${(anteil * 100).toFixed(0)} % des Gartens sind gestaltet`);
    return { fehler, werte: { terrasse, abend, abendBest: best, offen, anteil, garten: garten * Q * Q } };
  }
  return { pruefe, sitz, tisch, rand, raster, flut, HART, WEG, WEICH, TEICH };
})();
