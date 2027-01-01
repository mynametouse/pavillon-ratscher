// ===================== planer: what a garden needs in a link, step by step less (SCHLANK, pure) =====================
// A link has room for some thousand letters. So the packet (grund_schema.js) is told more simply first: decimetres for the neighbours, corners nobody sees left out, the ground to
// within some centimetres, only what makes up the garden of what the program keeps – and if that is not enough, what lies farthest away goes. What is on the property itself stays.
//   SCHLANK.STUFEN                    from fine to coarse: { genau, fern, weit … }; of the first SCHLANK.UNSICHTBAR nobody sees a difference
//   SCHLANK.mach(paket, stufe)        → { kurz: what is packed (the layout of teilen_packen.js), weg: [German: what is missing] }
//   SCHLANK.zurueck(kurz)             → the packet again
// Told once, it stays the same when it is told again: whoever passes on a garden he was sent sends the same link.
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { PACKEN } from './teilen_packen.js';
import { ABLAGE } from './ablage.js';
export const SCHLANK = (() => {
  // genau, fern: the ground is within ± so many cm, near and far (0: left out)      weit: the surroundings up to so many metres from the border (0: none)
  // dach: roofs of the neighbours face by face up to so many metres      m: the step for neighbours (m), h: for their heights (each a multiple of the one before: told once, it stays)
  const STUFEN = [
    { genau: 1, fern: 15, weit: 1e4, dach: 60, m: 0.1, h: 0.1 },
    { genau: 3, fern: 30, weit: 1e4, dach: 25, m: 0.1, h: 0.1 },
    { genau: 5, fern: 50, weit: 1e4, dach: 0, m: 0.1, h: 0.2 },
    { genau: 5, fern: 80, weit: 90, dach: 0, m: 0.2, h: 0.4 },
    { genau: 8, fern: 120, weit: 60, dach: 0, m: 0.2, h: 0.4 },
    { genau: 8, fern: 200, weit: 30, dach: 0, m: 0.2, h: 0.4 },
    { genau: 12, fern: 0, weit: 0, dach: 0, m: 0.2, h: 0.4 },
  ];
  // to a step of 0.01, 0.1, 0.2 … (whole numbers of it, so that no 0.30000000000000004 is left)
  const auf = (v, s) => (typeof v === 'number' ? Math.round((Math.round(v / s) * s + Number.EPSILON) * 1e7) / 1e7 : v),
    aufP = (P, s) => P.map(p => p.map(v => auf(v, s)));
  const strecke = (x, y, [ax, ay], [bx, by]) => {
    const dx = bx - ax,
      dy = by - ay,
      l = dx * dx + dy * dy,
      t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  // a line with the corners that matter (Douglas and Peucker): none left out is farther than tol from it
  function linie(L, tol) {
    if (L.length < 3) return L;
    const bleibt = new Uint8Array(L.length),
      S = [[0, L.length - 1]];
    bleibt[0] = bleibt[L.length - 1] = 1;
    while (S.length) {
      const [a, b] = S.pop();
      let k = 0,
        d = tol;
      for (let i = a + 1; i < b; i++) {
        const e = strecke(L[i][0], L[i][1], L[a], L[b]);
        if (e > d) [k, d] = [i, e];
      }
      if (k) {
        bleibt[k] = 1;
        S.push([a, k], [k, b]);
      }
    }
    return L.filter((_, i) => bleibt[i]);
  }
  const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];
  const ohneDoppel = P => P.filter((p, i) => !i || !gleich(p, P[i - 1]));
  function ring(P, tol) {
    const Q = ohneDoppel(P);
    while (Q.length > 3 && gleich(Q[0], Q[Q.length - 1])) Q.pop();
    if (Q.length < 5) return Q;
    const R = linie([...Q, Q[0]], tol).slice(0, -1);
    return R.length < 3 ? Q : R;
  }
  // an outline of the neighbours: against the clock, its longest side first – so it is told like the house beside it
  function gerichtet(P0) {
    const P = GRUND.inhalt(P0) < 0 ? P0.slice().reverse() : P0;
    let k = 0,
      best = -1;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        // (of two sides alike the one that leads east)
        w = Math.round((dx * dx + dy * dy) * 4) + (dx > 0 || (dx === 0 && dy > 0) ? 0.5 : 0);
      if (w > best) [k, best] = [i, w];
    });
    return [...P.slice(k), ...P.slice(0, k)];
  }
  function umrissVon(P0, tol) {
    let P = gerichtet(ring(P0, tol));
    for (let n = 0; n !== P.length;) {
      n = P.length;
      P = gerichtet(ring(P, tol));
    }
    return P;
  }
  // one after the other, each time the nearest one not yet told: wo(e) → [x, y]
  function kette(L, wo) {
    const R = L.map(e => [e, ...wo(e)]).sort((a, b) => a[1] - b[1] || a[2] - b[2]),
      raus = [];
    let x = 0,
      y = 0;
    while (R.length) {
      let k = 0,
        d = Infinity;
      for (let i = 0; i < R.length; i++) {
        const e = (R[i][1] - x) ** 2 + (R[i][2] - y) ** 2;
        if (e < d) [k, d] = [i, e];
      }
      const [[e, a, b]] = R.splice(k, 1);
      raus.push(e);
      [x, y] = [a, b];
    }
    return raus;
  }

  function mach(paket, stufe) {
    const S = typeof stufe === 'number' ? STUFEN[stufe] : stufe,
      weg = [],
      { id: _, bestand, umgebung: U, gelaende: g, entwurf, ...p } = paket,
      G = p.grenze,
      // how far from the property (0: on it, across it, around it)
      fern = P => {
        if (P.length > 2 && GBFORM.drin(P, G[0][0], G[0][1])) return 0;
        let d = -GBFORM.abstand(G, P[0][0], P[0][1]);
        for (let i = 1; i < P.length; i++) {
          const [ax, ay] = P[i - 1],
            [bx, by] = P[i],
            n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5);
          for (let k = 1; k <= n; k++) d = Math.min(d, -GBFORM.abstand(G, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n)); // prettier-ignore
        }
        return Math.max(0, d);
      };
    p.ort = { ...p.ort, lat: auf(p.ort.lat, 1e-6), lon: auf(p.ort.lon, 1e-6), hoehe: auf(p.ort.hoehe, 0.1) };
    p.grenze = aufP(G, 0.01);
    if (p.tor) [p.tor] = aufP([p.tor], 0.01);
    if (p.klima) p.klima = { ...p.klima, regen: (p.klima.regen || []).map(v => auf(v, 1)), sonne: (p.klima.sonne || []).map(v => auf(v, 0.1)) }; // prettier-ignore
    if (g) {
      const { fern: weit, ...nah } = g,
        // (one that came by a link is coarse already)
        grob = (q, genau) => (q.genau >= genau ? q : PACKEN.gitter({ ...q, z: q.z.map(Math.round) }, genau));
      p.gelaende = grob(nah, S.genau);
      if (weit && S.fern) p.gelaende.fern = grob(weit, S.fern);
      if (S.genau > 5) weg.push(T('Das Gelände stimmt im Link auf {n} cm.', { n: p.gelaende.genau }));
    }
    p.bestand = (bestand || []).map(d => {
      const o = { ...d };
      for (const k of ['x', 'y']) if (k in o) o[k] = auf(o[k], 0.01);
      for (const k of ['krone', 'hoehe', 'breite', 'traufe', 'first', 'sicher']) if (k in o) o[k] = auf(o[k], k === 'sicher' || k === 'krone' ? 0.1 : 0.05); // prettier-ignore
      for (const k of ['grundriss', 'umriss', 'linie']) if (o[k]) o[k] = aufP(o[k], 0.01);
      if (o.flaechen) o.flaechen = o.flaechen.map(f => aufP(f, 0.05));
      if (o.tueren) o.tueren = o.tueren.map(t => ({ ...t, x: auf(t.x, 0.01), y: auf(t.y, 0.01) }));
      return o;
    });
    if (U) {
      const u = { ...U },
        nah = w => w <= S.weit;
      let fehlt = 0;
      const nimm = (L, P) => (L || []).filter(d => nah(fern(P(d))) || !++fehlt);
      u.haeuser = kette(
        nimm(
          (U.haeuser || []).map(h => {
            const o = { ...h, grundriss: umrissVon(aufP(h.grundriss, S.m), S.m * 1.5) };
            for (const k of ['traufe', 'first']) if (k in o) o[k] = auf(o[k], S.h);
            if ('az' in o) o.az = auf(o.az, 1);
            if (o.flaechen) {
              if (fern(o.grundriss) > S.dach) delete o.flaechen;
              else o.flaechen = o.flaechen.map(f => aufP(f, 0.1));
            }
            return o;
          }),
          h => h.grundriss
        ),
        h => h.grundriss[0]
      );
      for (const k of ['wege', 'wasser', 'flaechen', 'linien'])
        if (U[k])
          u[k] = kette(
            nimm(
              U[k].map(d => {
                const o = { ...d };
                if (o.linie) o.linie = linie(ohneDoppel(aufP(o.linie, S.m)), S.m * 1.5);
                if (o.umriss) o.umriss = umrissVon(aufP(o.umriss, S.m), S.m * 2);
                for (const h of ['breite', 'hoehe']) if (h in o) o[h] = auf(o[h], 0.1);
                return o;
              }),
              d => d.linie || d.umriss
            ),
            d => (d.linie || d.umriss)[0]
          );
      if (U.baeume) {
        const B = kette(
          nimm(
            U.baeume.map(b => [auf(b[0], 0.2), auf(b[1], 0.2), auf(b[2], 0.5), auf(b[3], 0.5), ...b.slice(4)]),
            b => [b]
          ),
          b => b
        );
        u.baeume = { p: B.map(b => [b[0], b[1]]), m: B.map(b => b.slice(2)) };
      }
      if (fehlt) weg.push(S.weit ? T('Was weiter als {n} m entfernt ist, fehlt im Link.', { n: S.weit }) : T('Die Nachbarschaft fehlt im Link.')); // prettier-ignore
      if (S.weit < u.radius) u.radius = S.weit;
      if (S.weit) p.umgebung = u;
    }
    if (entwurf && entwurf.lager) {
      const L = Object.fromEntries(ABLAGE.WICHTIG.filter(n => typeof entwurf.lager[n] === 'string').map(n => [n, entwurf.lager[n]])); // prettier-ignore
      // (where the grass is worn: it comes back by walking)
      if ((L['pfade-v1'] || '').length > 1500) {
        delete L['pfade-v1'];
        weg.push(T('Trampelpfade fehlen im Link.'));
      }
      // (what was built after pictures, ideen/bau_mit.js: three or four of them have room)
      if ((L['ideen-bau-v1'] || '').length > 24000) {
        delete L['ideen-bau-v1'];
        weg.push(T('Was nach Bildern gebaut ist, steht im Link nur schlicht da.'));
      }
      if (Object.keys(L).length) p.entwurf = { v: 1, lager: L };
    }
    return { kurz: p, weg };
  }
  function zurueck(p) {
    const B = p && p.umgebung && p.umgebung.baeume;
    if (B && Array.isArray(B.p) && Array.isArray(B.m))
      p.umgebung.baeume = B.p.map((q, i) => [].concat(q, B.m[i] || []));
    return p;
  }
  return { STUFEN, UNSICHTBAR: 3, mach, zurueck };
})();
