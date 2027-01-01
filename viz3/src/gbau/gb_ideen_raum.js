// ===================== v25-stimmig 1: what makes a garden hang together (GBIDRAUM, pure) =====================
// Falko, 23.12.2026: „… aus allen erdenklichen Perspektiven für diesen Gartenplaner, der aber insgesamt immer noch stimmig, harmonisch und funktional ist“. Looked at
// as a landscape architect looks, the gardens of the generator had good pieces and no order between them: places lay on the lawn like coins, trees stood where
// there was room, from every seat one looked at the neighbours' sheds. The rules here hold for every garden, whatever its pieces:
//   rahmen     a place has a back: beds lie round it where one would look onto sheds or a blank wall; it is open to its way and to what one sits there to see
//   gehoelz    the woody groups – all of the same three kinds – stand at the border where a seat looks out of the garden, a gap between them for the sky
//   jungwuchs  the young trees of today stand in an island of tall grass, not each alone on the lawn
//   ruhebaum   the far end of the garden is worth the walk: a round bench at one of the old fruit trees, a mown way to it, a light
// The planting (one of its own in every garden, a second one only beside its main piece) and the meadow are chosen in gb_ideen_natur.js, the pieces themselves in
// gb_ideen_natur3.js. What a garden wants of these rules says its `organ` (gb_ideen_daten.js, gb_ideen_gaerten.js).
export const GBIDRAUM = X => {
  const { N, F, clamp, n360, de, weit, richt, kompass, inP, feld, satz, ziel, platz } = X,
    { suchePfl, pflanz, umwelt, beetGrund, wolke, istBaum, endBreite, pflanzungFuer, fuelle, gehoelz0 } = X,
    { uferbeet } = X.Z2,
    { ding, ring } = X.Z3,
    RAD = Math.PI / 180,
    STUECK = {};
  const winkel = (a, b) => Math.abs(((a - b + 540) % 360) - 180), // between two compass directions: 0 … 180
    bogen = a => Math.PI / 2 - a * RAD; // a compass direction as radians from east
  // ---------------- what one would rather not see ----------------
  // metres from m in the compass direction a to the outline P, Infinity when the ray misses it
  function trifft(P, m, a) {
    const u = richt(a);
    let t = Infinity;
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length],
        ex = q[0] - p[0],
        ey = q[1] - p[1],
        n = u[0] * ey - u[1] * ex;
      if (Math.abs(n) < 1e-9) continue;
      const s = ((p[0] - m[0]) * ey - (p[1] - m[1]) * ex) / n,
        v = ((p[0] - m[0]) * u[1] - (p[1] - m[1]) * u[0]) / n;
      if (s > 0 && v >= 0 && v <= 1) t = Math.min(t, s);
    }
    return t;
  }
  // 0 … 1: the neighbours' yard; the blank walls of the garage and the workshop close by
  function unruhe(site, m, a) {
    let v = 0;
    for (const P of site.neigh || []) {
      const d = trifft(P, m, a);
      if (d < 60) v = Math.max(v, 1 - d / 90);
    }
    for (const b of site.buildings || [])
      if (b.key === 'garage' || b.key === 'werkstatt') {
        const d = trifft(b.foot, m, a);
        if (d < 14) v = Math.max(v, 0.7 - d / 40);
      }
    return v;
  }
  // the places one sits at, the one that carries the garden first: { m, r, e, st }
  function plaetze(W) {
    const L = W.flaechen
      .filter(e => e.hof && e.art === 'platz' && e.st !== 'kiesgarten')
      .map(e => ({ m: [e.cx, e.cy], r: e.rad, e, st: e.st }));
    if (W.haengeE) L.push({ m: [W.haengeE.cx, W.haengeE.cy], r: 2, e: null, st: 'haengeplatz' });
    const A = W.ankerE ? [W.ankerE.cx, W.ankerE.cy] : null;
    return A ? L.sort((a, b) => weit(a.m, A) - weit(b.m, A)) : L;
  }

  // ---------------- a place has a back ----------------
  // (the piece „sitzbeet“ of gb_ideen_natur.js, which knew one place and one bed) One bed, or two that leave a window between them, along the edge of every place.
  // W.fenster[st]: the compass direction one looks to there (it stays open)
  STUECK.sitzbeet = W => {
    const O = W.organ,
      site = W.L.site,
      gelegt = [];
    for (const [nr, p] of plaetze(W).entries()) {
      // (the herbs and the deck under the stars have beds of their own)
      if (!p.e || ['duftrund', 'sternplatz'].includes(p.st)) continue;
      const m = p.m,
        n = 24,
        gr = beetGrund(W, null, 0.8),
        A = p.e.poly,
        fenster = W.fenster ? W.fenster[p.st] : undefined,
        // where the ways come in: these directions stay open
        tore = [];
      for (const k of W.wege)
        for (const q of N.gleich(k.L, 0.6)) if (N.aussen(A, q[0], q[1]) < 0.9 + k.b / 2) tore.push(kompass(m, q));
      const T = Array.from({ length: n }, (_, i) => {
        const a = (360 * i) / n,
          u = richt(a);
        let q0 = 0.4;
        while (q0 < 7 && inP([m[0] + u[0] * q0, m[1] + u[1] * q0], A)) q0 += 0.1;
        let t = 0;
        for (let q = 0.3; q <= 2.1; q += 0.2) {
          if (gr(m[0] + u[0] * (q0 + q), m[1] + u[1] * (q0 + q)) < 0.4) break;
          t = q;
        }
        const zu = tore.length ? Math.min(...tore.map(g => winkel(g, a))) : 180;
        let w = 0.35 + 0.9 * unruhe(site, m, a) + 0.25 * Math.min(t, 1.7) + 0.0022 * Math.min(zu, 120);
        if (fenster !== undefined && winkel(fenster, a) < 42) w -= 1.6;
        if (zu < 24 || t < 0.7) w = -0.8;
        return { a, w };
      });
      const wert = (c, s) => {
          // the mean over a bow of half-width s (degrees) round c, a wider bow is worth more
          let v = 0,
            z = 0;
          for (const q of T) {
            const d = winkel(q.a, c);
            if (d > s + 1) continue;
            v += q.w;
            z++;
          }
          return z ? (v / z) * (0.55 + s / 90) : -9;
        },
        hier = [];
      for (let b = 0; b < 2; b++) {
        const C = [];
        for (const s of b ? [38, 28] : [66, 54, 42, 32])
          for (const q of T) {
            if (hier.some(h => winkel(h.c, q.a) < h.s + s + 24)) continue;
            const v = wert(q.a, s);
            if (v > (b ? 0.62 : 0.3)) C.push({ c: q.a, s, v });
          }
        C.sort((x, y) => y.v - x.v || x.c - y.c);
        for (const c of C.slice(0, 7)) {
          const pf = pflanzungFuer(W, ring(m, c.c, p.r + 0.9)),
            // (counter-clockwise from east: the bow runs from its far side)
            e = uferbeet(W, p.e, bogen(c.c + c.s), bogen(c.c - c.s), {
              tief: (b ? 1.35 : 1.75) * (O.beetTief ?? 1),
              pflanzung: pf,
              rand: O.beetRand || 'weich',
              profil: wolke(b ? 1 : 2, W.seed + nr),
              st: p.st,
              min: 2.2,
              gangOk: true,
            });
          if (!e) continue;
          hier.push(c);
          gelegt.push(e);
          break;
        }
      }
    }
    if (!gelegt.length) return false;
    W.rahmenN = gelegt.length;
    return true;
  };

  // ---------------- the trees stand where they are of use ----------------
  // Seen from the seats: at the border in front of the neighbours' yard two or three groups, a small tree with two or three shrubs, always the same kinds. The
  // first two stand left and right of the direction the main place looks out of the garden, the third behind the second place.
  STUECK.gehoelz = W => {
    if (!W.db || !W.pal || !W.pal.gehoelz) return false;
    const L = W.L,
      site = L.site,
      // (pal.gegen: other kinds than those of the wood's edge, small ones, for the groups across from it; organ.gruppen: how many at most)
      ids = (W.pal.gegen || W.pal.gehoelz).filter(id => W.db.byId.has(id)),
      baum = ids.filter(id => istBaum(W.db.byId.get(id))),
      strauch = ids.filter(id => !istBaum(W.db.byId.get(id))),
      gr = W.organ.gruppen ?? clamp(Math.round(1 + W.dichte * 2.4), 1, 3),
      P = plaetze(W);
    if (!baum.length || !P.length) return gehoelz0(W);
    // where the group should stand: from the place m in the direction a, a little inside the border
    const E = umwelt(W),
      amRand = (m, a) => {
        const u = richt(a);
        for (let t = 3; t < 34; t += 0.5) {
          const q = [m[0] + u[0] * t, m[1] + u[1] * t];
          if (E.innen(q[0], q[1]) < 3) return t > 5 ? q : null;
        }
        return null;
      },
      Z = [];
    // first where a bench's own view ends (W.sicht: the wood's edge): on both sides of what stands there, so that the eye stays in the garden
    for (const v of Object.values(W.sicht || {}))
      for (const da of [-17, 17]) {
        if (unruhe({ neigh: site.neigh }, v.m, n360(v.a + da)) < 0.3) continue;
        const q = amRand(v.m, n360(v.a + da));
        if (q) Z.push(q);
      }
    for (const [i, p] of P.slice(0, 2).entries()) {
      // the directions in which the yard lies, their middle and their width
      const A = [];
      for (let a = 0; a < 360; a += 6) {
        const v = unruhe({ neigh: site.neigh }, p.m, a);
        if (v > 0.3) A.push([a, v]);
      }
      if (!A.length) continue;
      const s = A.reduce((q, [a, v]) => [q[0] + Math.sin(a * RAD) * v, q[1] + Math.cos(a * RAD) * v], [0, 0]),
        c = n360(Math.atan2(s[0], s[1]) / RAD),
        halb = clamp(A.filter(([a]) => winkel(a, c) < 100).length * 3 * 0.62, 20, 44);
      for (const a of i ? [c] : [c - halb, c + halb]) {
        const q = amRand(p.m, a);
        if (q && Z.every(z => weit(z, q) > 7)) Z.push(q);
      }
    }
    const out = [],
      gruppe = (g, wert) => {
        const id = baum[g % 3 === 2 ? baum.length - 1 : 0],
          R0 = endBreite(W.db.byId.get(id)) / 2,
          a = suchePfl(W, id, {
            max: 700,
            wert: (x, y) => {
              for (const h of W.flaechen)
                if (h.art === 'huegel' && weit([h.cx, h.cy], [x, y]) < h.rad + R0 + 0.6) return -Infinity;
              for (const t of out) if (weit([t.x, t.y], [x, y]) < 8.5) return -Infinity;
              return wert(x, y, R0);
            },
          });
        if (!a) return false;
        const G = [pflanz(W, id, a.x, a.y, 'gehoelz')];
        for (let j = 0; j < (W.organ.gruppe ?? 3) && strauch.length; j++) {
          const s = strauch[j === 2 ? strauch.length - 1 : 0],
            rs = endBreite(W.db.byId.get(s)) / 2,
            c = suchePfl(W, s, {
              box: [a.x - 7, a.x + 7, a.y - 7, a.y + 7],
              schritt: 0.5,
              max: 300,
              wert: (x, y) => {
                let w = 0;
                for (const t of G) w -= Math.abs(weit([t.x, t.y], [x, y]) - 0.92 * (t.r + rs)) * (t === G[0] ? 1 : 0.4);
                return w;
              },
            });
          if (c) G.push(pflanz(W, s, c.x, c.y, 'gehoelz'));
        }
        out.push(...G);
        return true;
      };
    let vorn = 0;
    for (const z of Z) {
      if (vorn >= gr) break;
      if (
        gruppe(vorn, (x, y, R0) => {
          const d = weit(z, [x, y]);
          return d > 5.5 ? -Infinity : -0.6 * d - 0.25 * Math.abs(feld(W, 'dG', x, y) - (R0 + 1.6));
        })
      )
        vorn++;
    }
    // what is left over closes the garden where there is room
    for (let g = vorn; g < gr; g++)
      gruppe(g, (x, y, R0) => 0.08 * feld(W, 's6', x, y) - 0.22 * Math.abs(feld(W, 'dG', x, y) - (R0 + 2.2)));
    if (!out.length) return false;
    W.stuecke.push('gehoelz');
    const namen = () => {
      const da = out.filter(t => W.pflanzen.some(q => q.id === t.id && q.x === t.x && q.y === t.y)),
        L2 = [...new Set(da.map(t => t.p.name))];
      return L2.length > 1 ? L2.slice(0, -1).join(', ') + ' und ' + L2[L2.length - 1] : L2[0] || '';
    };
    satz(W, 4, () => {
      const wer = namen();
      return !wer
        ? ''
        : vorn
          ? `${wer} stehen in Gruppen genau dort, wo man von den Plätzen aus sonst auf den Nachbarhof schaute; dazwischen bleibt der Blick in den Himmel frei.`
          : `${wer} stehen in Gruppen am Rand und schließen den Garten ab.`;
    });
    return true;
  };

  // ---------------- the young trees of today ----------------
  // three young trees and two dug holes stand in the middle of the garden: an island of tall grass round them makes one thing of five
  STUECK.jungwuchs = W => {
    const Y = (W.L.site.young || []).filter(
      t => feld(W, 'dB', t[0], t[1]) > 11 && !W.flaechen.some(a => !a.weg && inP([t[0], t[1]], a.poly))
    );
    if (Y.length < 2) return false;
    const nah = (x, y) => Math.min(...Y.map(t => weit([x, y], t))),
      art = (W.organ.wiese || ['hoch'])[0],
      L = fuelle(
        W,
        'wiese',
        {
          n: 2,
          min: 4.5,
          breit: 2.5,
          lang: 4.5,
          minR: 0.8,
          wo: (x, y) => nah(x, y) < 2.6,
          wahl: () => ({ wiese: art }),
        },
        'jungwuchs'
      );
    if (!L.length) return false;
    W.stuecke.push('jungwuchs');
    satz(W, 2, 'Die jungen Bäume von heute stehen in einer Insel aus hohem Gras; gemäht wird ringsum.');
    return true;
  };

  // ---------------- the far end ----------------
  // behind the workshop nobody goes – unless something waits there: a round bench at the old cherry (or the apple), a mown way to it
  STUECK.ruhebaum = W => {
    const S = W.L.site,
      T = (S.trees || [])
        .filter(t => (t[4] === 'cherry' || t[4] === 'apple') && inP([t[0], t[1]], S.boundary))
        .sort(
          (a, b) =>
            (a[4] === (W.organ.ruhebaum || 'cherry') ? -1 : 1) - (b[4] === (W.organ.ruhebaum || 'cherry') ? -1 : 1)
        );
    for (const t of T) {
      const e = ding(W, ['baumbank'], t[0], t[1], W.L.tor, { st: 'ruhebaum', spiel: 0, amBaum: true, luft: 0.3 });
      if (!e) continue;
      const her = kompass([t[0], t[1]], W.L.tor);
      ding(W, ['laterne-haken', 'laterne'], ...ring([t[0], t[1]], her + 38, 1.9), [t[0], t[1]], {
        st: 'ruhebaum',
        spiel: 0.6,
      });
      W.stuecke.push('ruhebaum');
      platz(W, 'ruhebaum', { cx: t[0], cy: t[1] }, null);
      ziel(W, ring([t[0], t[1]], her, 1.7), 1, 2);
      W.ziele[W.ziele.length - 1].art = 'pfad';
      satz(
        W,
        5,
        `Am Ende wartet eine Rundbank um den alten ${t[4] === 'cherry' ? 'Kirschbaum' : 'Apfelbaum'}, ${de(weit(t, W.L.tor), 0)} m vom Tor – so weit geht man nur, wenn dort etwas wartet.`
      );
      return true;
    }
    return false;
  };
  // ---------------- the year ----------------
  // what begins it, how long the beds go on, what is left in winter – only what is sure: the woody plants and bulbs that stand there, the beds' promise of
  // something in bloom until September (gb_pflanzung.js wahl), the kinds of a planting that stay up all winter → a sentence, or '' where nothing begins it
  const MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober'],
    // what of a planting is left to look at in January (gb_pflanzung.js: more than a third of each)
    GRAS = ['Gräser', 'Samenstände'],
    GRAU = 'das graue Laub des Lavendels',
    STEHT = {
      graeser: GRAS,
      praerie: GRAS,
      stauden: GRAS,
      weiss: GRAS,
      falter: GRAS,
      feucht: GRAS,
      bauern: ['Samenstände', GRAU],
      rosen: ['Hagebutten', GRAU],
      kraeuter: [GRAU],
      steingarten: ['Gräser', GRAU],
      essbar: ['das Grün von Erdbeeren und Salbei'], // v27-insel
      waldboden: ['das Grün der Erdbeeren'],
      teppich: GRAS,
      polster: ['Gräser', GRAU],
      kiesbeet: ['Gräser', GRAU],
    },
    HIMMELAN = new Set(['waldkiefer']);
  const artikel = name => (/^(Apfel|Wildapfel|Holunder|Weißdorn|Feldahorn)|schneeball$/.test(name) ? 'der' : 'die');
  function jahr(W) {
    if (!W.db) return null;
    let erste = null;
    for (const q of W.pflanzen) {
      const p = W.db.byId.get(q.id),
        m = p && p.bluete && p.bluete.monate;
      if (m && (!erste || m[0] < erste.m)) erste = { m: m[0], name: p.name.replace(/ [„'‚].*$/, '') };
    }
    // the garden's own planting first, then what else stands in it
    const B = W.items.filter(it => it.typ === 'beet-frei').map(it => it.o.pflanzung),
      eigen = (W.organ.beet || [])[0],
      hecke = arten => W.items.some(it => it.typ === 'hecke-frei' && arten.includes(it.o.hecke)),
      winter = new Set([
        ...(B.includes(eigen) ? STEHT[eigen] || [] : []),
        ...(hecke(['buchs', 'wolke']) ? ['die Form der Hecke'] : []),
        ...(W.pflanzen.some(q => q.id === 'hundsrose') ? ['Hagebutten'] : []),
        ...(W.pflanzen.some(q => q.id === 'gemeiner-schneeball') ? ['rote Beeren'] : []),
        ...(hecke(['lavendel']) ? [GRAU] : []),
        ...(W.pflanzen.some(q => HIMMELAN.has(q.id)) ? ['das Grün der Kiefer'] : []),
        ...B.flatMap(b => STEHT[b] || []),
      ]);
    return { erste, beete: B.length > 0, winter: [...winter].slice(0, 3) };
  }
  function jahrSatz(W) {
    const J = jahr(W);
    if (!J || !J.erste) return '';
    const L = J.winter,
      was = L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0];
    return (
      `Im ${MONAT[J.erste.m - 1]} blüht als Erstes ${artikel(J.erste.name)} ${J.erste.name}` +
      (J.beete ? ', in den Beeten blüht es bis in den September' : '') +
      (L.length ? `; im Winter ${L.length === 1 && /^(die|das) /.test(was) ? 'bleibt' : 'bleiben'} ${was}.` : '.')
    );
  }
  return { STUECK, unruhe, trifft, plaetze, jahr, jahrSatz };
};
