// ===================== planer: level ground under what has to stand level (ENTWHANG, pure) =====================
// A planned thing stands at the height of the ground under its middle (gbau/gb_3d.js). On a slope a terrace would float at one end and sink at the other, so every garden
// brings its earthworks along: a level area under each place, hut, pond and bench, larger than what stands on it by a foot's width of ground – only the paving that walls hold
// reaches right up to them, no mower would get at a strip of grass in between (H18 in docs/planer/entwuerfe.md) – in the words of the package that shapes the ground
// (docs/planer/AUFTRAEGE.md K, src/grund/formen/): { typ: 'boden-eben', x, y, az, o: { f: { p, zu }, h, stufe, rand, boesch } }.
//   ENTWHANG.ebenen(items, site, bau, stufen?)  → those things, in the order they are dug (none on level ground); stufen: [{ P, eben: 'mauer' | 'boeschung' }] what else shall lie level (a lawn on a slope)
//   ENTWHANG.anMauern(items, ebenen)       → the same items, every bed ended at the walls of these earthworks (measured: o.erd) and gone on with behind them
//   ENTWHANG.mit(ebenen, hoehe)            → (x, y) → the height with them (.z: how high each of them lies): inside an outline level, cut as much as filled; a plain stand-in for formen_rein.js in the tests
import { GBFORM } from '../../gbau/gb_form.js';
import { GBREGELN } from '../../gbau/gb_regeln.js';
import { GBNATUR } from '../../gbau/gb_natuerlich.js';
import { ENTSCHNITT } from '../../entwurf/entwurf_schnitt.js';
import { drehsinn } from '../grund_ort.js';
import { FORMENREIN } from '../formen/formen_rein.js';
import { FORMENWEG } from '../formen/formen_weg.js';
import { ENTWLAGE } from './entw_lage.js';
export const ENTWHANG = (() => {
  const F = GBFORM,
    r2 = v => Math.round(v * 100) / 100,
    MERK = 0.1, // a difference one does not see
    RAND = 0.3, // between a level area and the border
    EINFUSS = 0.25; // half as wide as what stands on one foot
  // soft things lie on the ground as it is, lines follow it (the brook is made of level basins of its own), a string of lights hangs between its posts
  const WEICH =
    /^(weg-frei|mulchweg|trittsteine|wiese|rasen|beet-frei|stauden|huegel|hecke|wildhecke|zaun|mauer|boden|ufer-|trockenmauer|rosenbogen|lichterkette|wasserlauf-frei)/;
  // an outline d metres larger all round (d: one number, or one for each edge, the edge i running from the point i to the next)
  function weiter(P, d) {
    const vz = drehsinn(P),
      n = P.length,
      je = Array.isArray(d),
      out = [];
    for (let i = 0; i < n; i++) {
      const a = P[(i + n - 1) % n],
        b = P[i],
        c = P[(i + 1) % n],
        l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1,
        n1 = [((b[1] - a[1]) / l1) * vz, (-(b[0] - a[0]) / l1) * vz],
        n2 = [((c[1] - b[1]) / l2) * vz, (-(c[0] - b[0]) / l2) * vz],
        m = [n1[0] + n2[0], n1[1] + n2[1]],
        l = m[0] * m[0] + m[1] * m[1] || 1,
        k = Math.min(1.6, 2 / l); // (a sharp corner goes out no further than its two sides ask)
      const [d1, d2] = je ? [d[(i + n - 1) % n], d[i]] : [d, d],
        q = n1[0] * n2[0] + n1[1] * n2[1],
        t = Math.max(d1, d2);
      // (two edges that go out differently: where the two new lines cross. In a bow there is no such place, there the larger one counts)
      if (d1 !== d2 && Math.abs(q) < 0.9)
        out.push([0, 1].map(j => b[j] + ((d1 - q * d2) * n1[j] + (d2 - q * d1) * n2[j]) / (1 - q * q)));
      else out.push([b[0] + m[0] * t * k, b[1] + m[1] * t * k]);
    }
    return out;
  }
  const spanne = (P, hoehe) => {
    let a = Infinity,
      b = -Infinity;
    for (const p of P) {
      const h = hoehe(p[0], p[1]);
      if (h < a) a = h;
      if (h > b) b = h;
    }
    return b - a;
  };
  // a corner stays one, a bow stays round: where an outline turns by more than 38° at once
  const ecke = P =>
    P.map((b, i) => {
      const a = P[(i + P.length - 1) % P.length],
        c = P[(i + 1) % P.length],
        w = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.cos(w) < 0.79;
    });
  // (a drawn edge has a hundred points, the earth needs those that make its shape: every corner, and as many of a bow as it takes to stay within 4 cm of it)
  const wenig = P => {
    const h = Math.floor(P.length / 2);
    return [...F.duenn(P.slice(0, h + 1), 0.04).slice(0, -1), ...F.duenn([...P.slice(h), P[0]], 0.04).slice(0, -1)];
  };
  // how wide an outline is, on average, across its length
  const breite = P => {
    const l = Math.max(...P.map(p => Math.max(...P.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))));
    return Math.abs(F.inhalt(P)) / (l || 1);
  };
  // the lowest ground at the edge of an outline and inside it (as formen_rein.js measures „unten“)
  function tiefster(Q, vor) {
    const K = F.kasten(Q);
    let u = Infinity;
    Q.forEach((a, i) => {
      const b = Q[(i + 1) % Q.length],
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
      for (let k = 0; k < n; k++) u = Math.min(u, vor(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n));
    });
    for (let y = K[2] + 0.1; y < K[3]; y += 0.3)
      for (let x = K[0] + 0.1; x < K[1]; x += 0.3) if (GBREGELN.inP([x, y], Q)) u = Math.min(u, vor(x, y));
    return u;
  }
  function ebenen(items, site, bau, stufen = []) {
    if (!site.boden) return [];
    const hoehe = ENTWLAGE.hoehe(site),
      out = [],
      flaechen = [],
      weit = [], // … and as far as they would reach with ground all round what is laid there
      hoch = []; // how high each of them lies
    // the ways, a point every ten centimetres
    const wege = items
      .filter(it => it.typ === 'weg-frei' && it.o && it.o.f)
      .map(it => {
        const L = F.welt(it, F.kurve(it.o.f.p, false, 0.25)),
          ort = FORMENWEG.ort(L);
        // (ende: past this sample in that direction there is no way any more)
        return Array.from({ length: Math.floor(F.laenge(L) / 0.1) + 1 }, (_, i, n = Math.floor(F.laenge(L) / 0.1)) => ({ ...ort(i * 0.1), r: it.o.f.b / 2 + 0.04, ende: i === n ? 1 : i ? 0 : -1 })); // prettier-ignore
      });
    // those of them that pass a place by (where one leads into it it lies on it): a level place does not reach under them, or the way would be half as wide, with a wall beside it
    const vorbei = P =>
      wege.flatMap(W => {
        const auf = W.map(q => F.abstand(P, q.x, q.y));
        return W.filter((_, i) => auf[i] > -2 && !auf.slice(Math.max(0, i - 10), i + 11).some(v => v > -0.2));
      });
    const naechster = (S, q) => {
      let g = null,
        d = 1e9;
      for (const s of S) {
        const e = Math.hypot(s.x - q[0], s.y - q[1]);
        if (e < d) [g, d] = [s, e];
      }
      return g && d < g.r ? g : null;
    };
    // the outline drawn back to the edge of the ways S, on the side its middle m lies; what stands there (halt: outlines) keeps its ground, even where a way lies on its edge
    const zurueck = (Q, S, m, halt) => {
      let neu = false;
      const D = Q.flatMap((a, i) => {
        const b = Q[(i + 1) % Q.length],
          n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15));
        return Array.from({ length: n }, (_, k) => k ? [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] : a); // prettier-ignore
      }).map(q => {
        const s = naechster(S, q);
        if (!s) return q;
        const v = (m[0] - s.x) * -s.u[1] + (m[1] - s.y) * s.u[0] < 0 ? -1 : 1,
          l = Math.hypot(q[0] - s.x, q[1] - s.y),
          // round the end of a way it goes in a bow
          rund = s.ende && l > 0.05 && ((q[0] - s.x) * s.u[0] + (q[1] - s.y) * s.u[1]) * s.ende > 0,
          n = rund ? [(q[0] - s.x) / l, (q[1] - s.y) / l] : [-s.u[1] * v, s.u[0] * v],
          d = s.r - ((q[0] - s.x) * n[0] + (q[1] - s.y) * n[1]);
        if (d < 0.02) return q;
        // (as far as what stands there, and two fingers more: nothing may hang over. Askew to its edge it takes several steps to come out of it again)
        let t = d;
        for (let k = 0; k < 24 && t > 0; k++) {
          const tief = Math.max(...halt.map(H => F.abstand(H, q[0] + n[0] * t, q[1] + n[1] * t))) + 0.02;
          if (tief < 0.001) break;
          t -= Math.max(tief, 0.004);
        }
        if (t < 0.02) return q;
        neu = true;
        return [q[0] + n[0] * t, q[1] + n[1] * t];
      });
      if (!neu) return Q;
      // (its own corners stay where they were: the line drawn through fewer of them would run elsewhere)
      const W = new Set([...Q, ...wenig(D)]),
        E = D.filter(q => W.has(q));
      return E.length > 2 && halt.every(H => H.every(p => F.abstand(E, p[0], p[1]) > -0.06)) ? E : Q;
    };
    // an outline as a thing of the plan. Whatever stands there lies on it to its last corner: where the line, drawn through few points, would cut one off, it gets a point more
    const gelegt = (Q, E, halt) => {
      let e = null;
      for (let k = 0; k < 40; k++) {
        e = F.legen(Q.map((p, i) => (E[i] ? [r2(p[0]), r2(p[1]), 1] : [r2(p[0]), r2(p[1])])), { zu: true, az: 90 }); // prettier-ignore
        if (!e) break;
        const U = F.welt(e, F.umriss(e.o.f));
        let w = null,
          knapp = 0.008,
          spitz = false;
        for (const H of halt)
          H.forEach((p, i) => {
            const auf = F.abstand(U, p[0], p[1]);
            if (auf >= knapp) return;
            const q = weiter(H, 0.03)[i];
            // (not over the border, not into the next level place)
            if (F.abstand(site.boundary, q[0], q[1]) < 0.01 || flaechen.some(A => F.abstand(A, q[0], q[1]) > -0.02) || Q.some(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.005)) return; // prettier-ignore
            [w, knapp, spitz] = [q, auf, ecke(H)[i]];
          });
        if (!w) break;
        // (a point beside it that lies inside what stands there is what cut it off)
        const bleibt = Q.map(a => Q.length < 5 || Math.hypot(a[0] - w[0], a[1] - w[1]) > 0.25 || !halt.some(H => F.abstand(H, a[0], a[1]) > 0.001)); // prettier-ignore
        Q = Q.filter((_, i) => bleibt[i]);
        E = E.filter((_, i) => bleibt[i]);
        // a point right beside it goes out as far (two so close together would be taken for one), else a new one where it makes the line longer by the least
        const dort = Q.findIndex(a => Math.hypot(a[0] - w[0], a[1] - w[1]) < 0.06);
        if (dort >= 0) {
          Q = Q.map((a, i) => (i === dort ? w : a));
          E = E.map((a, i) => (i === dort ? a || spitz : a));
          continue;
        }
        const weg = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
          um = Q.map((b, i, _, a = Q[(i || Q.length) - 1]) => weg(a, w) + weg(w, b) - weg(a, b)),
          j = um.indexOf(Math.min(...um));
        Q = [...Q.slice(0, j), w, ...Q.slice(j)];
        E = [...E.slice(0, j), spitz, ...E.slice(j)];
      }
      return [e, Q];
    };
    // P: what has to stand level (halt: the outlines of what stands there), d: how much more ground it gets, tuer: the height it shall have (the ground before the door),
    // weich: it was given room for banks, so it gets them wherever they reach nothing else; belag: paving, it goes up to the wall that holds it
    const dazu = (P, d, tuer, halt, weich, belag) => {
      // two places that meet lie on one height: nobody wants a wall between them (unless the slope is too steep for that)
      const eigen = P.reduce((v, p) => v + hoehe(p[0], p[1]), 0) / P.length,
        // (… nor a wall as high as a man on the other side of it)
        gleich = z => Math.abs(z - eigen) < 0.9 && P.every(p => Math.abs(hoehe(p[0], p[1]) - z) < 1.3),
        nachbar = tuer === undefined ? weit.findIndex((A, i) => gleich(hoch[i]) && GBNATUR.nahe(P, A, 0.12)) : -1; // prettier-ignore
      if (nachbar >= 0) {
        // (that height is written down for both, so that they meet to the centimetre)
        const o = out[nachbar].o;
        tuer = hoch[nachbar];
        if (o.stufe === 'aus')
          Object.assign(o, { h: r2(tuer - tiefster(flaechen[nachbar], mit(out.slice(0, nachbar), hoehe))), stufe: 'unten' }); // prettier-ignore
      }
      // a way of only a step or two leads in from another one: the place lies so near to that one's height that the steps it has room for are enough, as long as a low wall holds the slope behind it
      if (tuer === undefined)
        for (const W of wege) {
          const [a, b] = [W[0], W[W.length - 1]],
            [da, db] = [F.abstand(P, a.x, a.y), F.abstand(P, b.x, b.y)];
          if (W.length > 18 || Math.max(da, db) < -0.6) continue;
          const aussen = da > db ? b : a,
            z = hoehe(aussen.x, aussen.y),
            // (what of it lies neither on the other way nor already on the place: one step to thirty centimetres)
            frei = W.filter(q => F.abstand(P, q.x, q.y) < -d && !wege.some(V => V !== W && V.some(v => Math.hypot(v.x - q.x, v.y - q.y) < v.r))).length, // prettier-ignore
            hub = frei < 6 ? 0.165 : 0.33,
            neu = z + hub * Math.sign(eigen - z);
          if (Math.abs(eigen - z) > hub && P.every(p => Math.abs(hoehe(p[0], p[1]) - neu) < 1.1)) tuer = neu;
        }
      const f = spanne(P, hoehe);
      if (f < MERK && (tuer === undefined || (nachbar >= 0 && Math.abs(tuer - eigen) < MERK))) return;
      const andere = flaechen.filter((_, i) => i !== nachbar);
      const m = F.mitte(P);
      // (a hand's breadth for the wall that may stand there – but never less than what stands on it, and at the least it ends at the border itself)
      const geht = (q, rand) => F.abstand(site.boundary, q[0], q[1]) >= rand && !andere.some(A => GBREGELN.inP(q, A));
      const neben = vorbei(P);
      // the edge of the level ground, D metres (for each side of P) round what is laid there → [the thing, its outline]
      const kante = D => {
        let E = ecke(P);
        // as much room round it as there is before the next level place begins; it ends at the border
        let Q = null;
        for (const g of [1, 0.6, 0.25, 0]) {
          Q = weiter(
            P,
            D.map(d => Math.max(0.03, d * g))
          );
          if (!andere.some(A => GBNATUR.nahe(Q, A, 0.05))) break;
        }
        Q = Q.map((p, i) => {
          for (const rand of [RAND, 0.1, 0.02])
            for (let t = 0; t < 0.95; t += 0.1) {
              const q = [p[0] + (P[i][0] - p[0]) * t, p[1] + (P[i][1] - p[1]) * t];
              if (geht(q, rand) && !naechster(neben, q)) return q;
            }
          // (a way that lies on its very edge: a hand's breadth more than what is laid there, or that would hang over)
          if (naechster(neben, P[i])) {
            const l = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]) || 1,
              q = [P[i][0] + ((p[0] - P[i][0]) * 0.08) / l, P[i][1] + ((p[1] - P[i][1]) * 0.08) / l];
            if (geht(q, 0.02)) return q;
          }
          if (geht(P[i], 0.02)) return P[i];
          for (let t = 1; t > 0.3; t -= 0.03) {
            const q = [m[0] + (P[i][0] - m[0]) * t, m[1] + (P[i][1] - m[1]) * t];
            if (geht(q, 0.02)) return q;
          }
          return P[i];
        });
        const schmal = zurueck(Q, neben, m, halt);
        if (schmal !== Q) [Q, E] = [schmal, ecke(schmal)];
        return gelegt(Q, E, halt);
      };
      let [e, Q] = kante(P.map(() => d));
      if (!e) return;
      // how high its edge gets at most, and how far a bank of grass would reach from there: not into a house, over the border or into another level place
      const hang = Q => {
        const H = Q.map(p => hoehe(p[0], p[1])),
          z = tuer === undefined ? H.reduce((s, v) => s + v, 0) / H.length : tuer;
        return [z, Math.max(...H.map(v => Math.abs(v - z)))];
      };
      let [z, tief] = hang(Q);
      const reicht = 1.5 * tief + 0.2,
        eng =
          tief > 0.55 ||
          site.buildings.some(b => GBNATUR.nahe(Q, b.foot, reicht + 0.3)) ||
          flaechen.some((A, i) => GBNATUR.nahe(Q, A, Math.max(tief, Math.abs(z - hoch[i])) * 1.5 + 0.2)) ||
          Q.some(p => F.abstand(site.boundary, p[0], p[1]) < reicht);
      weit.push(Q);
      // (walls hold it: then the paving goes right up to them, a strip of grass in between is reached by no mower. At the house the ground goes on into it, beside a place on the same height up to that,
      // and where something stands half on the paving as far as it reaches)
      if (belag && eng) {
        const stein = U.filter(u => u && !halt.includes(u.P)).flatMap(u => u.P.filter(p => F.abstand(P, p[0], p[1]) < 0 && F.abstand(Q, p[0], p[1]) > 0)), // prettier-ignore
          // (an edge of A runs along the line from a to b, nearer than e: beside it, not past its end)
          laengs = (a, b, A, e) =>
            A.some((p, i) => {
              const q = A[(i + 1) % A.length],
                l = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
                neben = t => F.fuss([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p, q);
              return (
                Math.abs((b[0] - a[0]) * (q[1] - p[1]) - (b[1] - a[1]) * (q[0] - p[0])) / l < 0.5 &&
                [0.15, 0.5, 0.85].map(neben).some(f => f.d < e && f.t > 0.01 && f.t < 0.99)
              );
            }),
          // (a way ends there that is too short for its steps: they may begin a foot farther in)
          kurz = (a, b) =>
            wege.some(W =>
              [W, W.slice().reverse()].some(
                V =>
                  F.fuss([V[0].x, V[0].y], a, b).d < 0.15 &&
                  Math.abs(hoehe(V[V.length - 1].x, V[V.length - 1].y) - z) > 0.048 * V.length
              )
            ),
          am = P.map((a, i) => {
            const b = P[(i + 1) % P.length];
            return site.buildings.some(h => laengs(a, b, h.foot, 0.7)) || (nachbar >= 0 && laengs(a, b, weit[nachbar], 0.5)) || stein.some(p => F.fuss(p, a, b).d < 0.5) || kurz(a, b) ? d : 0.04; // prettier-ignore
          }),
          knapp = kante(am);
        if (knapp[0]) {
          [e, Q] = knapp;
          [z, tief] = hang(Q);
        }
      }
      flaechen.push(Q);
      // the terrace lies where the steps of the door end; elsewhere as much is cut as filled
      const hier =
        tuer === undefined ? { h: 0, stufe: 'aus' } : { h: r2(tuer - tiefster(Q, mit(out, hoehe))), stufe: 'unten' };
      // a lawn was given room for its banks: on each side of it, uphill and downhill, a bank where it meets the ground before it meets anything else (on a slope it runs the farther the
      // steeper that is), or else a wall
      // (asked every half metre along its edge: its corners alone may all lie free. And where a place beside it was cut into the slope the bank would run on into that)
      const RL = weich ? rundum(Q, 0.5) : [],
        HL = RL.map(p => hoehe(p[0], p[1])),
        s = f / Math.max(2, breite(Q)),
        seite = berg =>
          RL.some((p, i) => {
            const d = (HL[i] - z) * (berg ? 1 : -1),
              r = d / Math.max(0.12, 1 / 1.5 - s) + 0.1;
            return d > 0.12 && (d > 1.1 || F.abstand(site.boundary, p[0], p[1]) < r || site.buildings.some(b => F.abstand(b.foot, p[0], p[1]) > -r) || flaechen.some((A, j) => A !== Q && F.abstand(A, p[0], p[1]) > -Math.max(r, 1.5 * (hoch[j] - z) * (berg ? 1 : -1) + 0.1))); // prettier-ignore
          }),
        rand = weich ? (seite(true) ? (seite(false) ? 'mauer' : 'mauer-oben') : seite(false) ? 'mauer-unten' : 'boeschung') : eng ? 'mauer' : 'boeschung'; // prettier-ignore
      // a small step is a bank of grass, a high one or one without room a dry wall
      out.push({
        typ: 'boden-eben',
        x: e.x,
        y: e.y,
        az: e.az,
        o: { ...e.o, ...hier, rand, boesch: 'steil' },
        st: 'boden',
      });
      hoch.push(mit(out, hoehe).z.pop());
    };
    // an outline with a point at least every q metres
    function rundum(P, q) {
      return P.flatMap((p, i) => {
        const e = P[(i + 1) % P.length],
          n = Math.max(1, Math.ceil(Math.hypot(e[0] - p[0], e[1] - p[1]) / q));
        return Array.from({ length: n }, (_, k) => [p[0] + ((e[0] - p[0]) * k) / n, p[1] + ((e[1] - p[1]) * k) / n]);
      });
    }
    const U = items.map(it => {
      // (a middle of gravel lies on the land as a lawn does: its template is only for plots where that goes)
      if (WEICH.test(it.typ) || (it.st === 'ent-mitte' && it.o.belag === 'kies')) return null;
      const B = bau(it.typ, it.o);
      if (!B) return null;
      const f = B.foot,
        flach = B.facts.flaeche || it.o.f;
      return {
        it,
        flach,
        P: flach ? GBREGELN.grundriss(it, B) : GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy + (f.ver || 0)]),
        gross: Math.max(f.hx, f.hy),
      };
    });
    const innen = (P, A) => P.every(p => GBREGELN.inP(p, A)),
      nah = (P, A) => P.some(p => F.abstand(A, p[0], p[1]) > -0.9),
      // the door a terrace lies before, if there is one: its steps end on it. A door on another side of the house says nothing about the height here
      tuer = P =>
        (site.doors || [])
          .map(d => ({ d, e: -F.abstand(P, d.ax, d.ay) }))
          .filter(q => q.e < 2.5)
          .sort((a, b) => a.e - b.e)
          .map(q => q.d)[0];
    // the places first, the one at the door before the others, then the largest: with what stands round their edge they are one level place
    const plaetze = U.filter(u => u && u.flach).sort(
      (a, b) => (b.it.st === 'terrasse') - (a.it.st === 'terrasse') || Math.abs(F.inhalt(b.P)) - Math.abs(F.inhalt(a.P))
    );
    // (a corner that lies on a step of its own in the slope: the step is its level place, with the paving that lies on it for the most part. What stands at its rim stands on the bank)
    for (const f of stufen) {
      if (!f.ecke) continue;
      const st = 'ent-ecke-' + f.ecke,
        [auf, neben] = [true, false].map(ja =>
          plaetze.filter(u => u.it.st === st && GBREGELN.inP(F.mitte(u.P), f.P) === ja)
        ),
        P = auf.length ? huelle([...f.P, ...auf.flatMap(u => wenig(u.P))]) : f.P;
      plaetze.splice(0, 1e9, ...plaetze.filter(u => !auf.includes(u) && !neben.includes(u)), { it: { st }, stufe: f, P, auf }, ...neben); // prettier-ignore
    }
    for (const u of plaetze) {
      const dran = U.filter(
          v => v && !v.flach && v.gross < 2.3 && v.it.st === u.it.st && !innen(v.P, u.P) && (u.stufe ? F.abstand(u.P, ...F.mitte(v.P)) > -0.65 : nah(v.P, u.P)) // prettier-ignore
        ),
        P = dran.length ? huelle([...wenig(u.P), ...dran.flatMap(v => v.P)]) : wenig(u.P);
      const T = u.it.st === 'terrasse' ? tuer(u.P) : null;
      const drauf = U.filter(v => v && !v.flach && (dran.includes(v) || innen(v.P, u.P))).map(v => v.P);
      drauf.push(...(u.stufe ? u.auf.map(v => v.P) : [u.P]));
      if (u.stufe) dazu(P, 0.3, undefined, drauf, u.stufe.eben === 'boeschung');
      else dazu(P, 0.35, T ? hoehe(T.ax, T.ay) : undefined, drauf, false, true);
    }
    // lawns that lie on steps along the slope
    for (const f of stufen) {
      if (f.ecke) continue;
      const Q = wenig(F.kurve(f.P, true, 0.3));
      dazu(Q, 0.2, undefined, [Q], f.eben === 'boeschung');
    }
    // (what belongs together and stands closer than two such areas have room – sand and swing, say – shares one)
    const einzeln = U.filter(u => u && !u.flach && !flaechen.some(Q => innen(u.P, Q))),
      fertig = new Set();
    for (const u of einzeln) {
      if (fertig.has(u)) continue;
      const G = [u];
      for (let i = 0; i < G.length; i++)
        for (const v of einzeln)
          if (!G.includes(v) && !fertig.has(v) && v.it.st === u.it.st && GBNATUR.nahe(v.P, G[i].P, 0.9)) G.push(v);
      G.forEach(v => fertig.add(v));
      // (a lantern on its hook, a post: it is pushed into the slope as it is)
      if (G.every(v => v.gross <= EINFUSS) || flaechen.some(Q => innen(u.P, Q))) continue;
      const drauf = G.map(v => v.P);
      dazu(G.length > 1 ? huelle(drauf.flat()) : u.P, Math.max(...G.map(v => v.gross)) > 1.4 ? 0.5 : 0.25, undefined, drauf); // prettier-ignore
    }
    return out;
  }
  // the outline round a set of points
  function huelle(P) {
    const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      halb = L => {
        const H = [];
        for (const p of L) {
          while (H.length > 1) {
            const a = H[H.length - 2],
              b = H[H.length - 1];
            if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
            H.pop();
          }
          H.push(p);
        }
        H.pop();
        return H;
      };
    return [...halb(S), ...halb(S.reverse())];
  }
  function mit(E, hoehe) {
    const L = [];
    // (one after the other, as they are laid: level inside, outside a bank of 1 : 1.5 down or up to the ground)
    const h = (x, y) => {
      let v = hoehe(x, y);
      for (const q of L) {
        if (x < q.K[0] || x > q.K[1] || y < q.K[2] || y > q.K[3]) continue;
        if (GBREGELN.inP([x, y], q.P)) v = q.z;
        else if (q.bank) {
          const d = -F.abstand(q.P, x, y) / 1.5; // (outside it is negative)
          v = Math.min(q.z + d, Math.max(q.z - d, v));
        }
      }
      return v;
    };
    for (const e of E) {
      const P = F.welt(e, F.umriss(e.o.f, { q: 0.3 })),
        K = F.kasten(P);
      let s = 0,
        n = 0;
      for (let y = K[2] + 0.1; y < K[3]; y += 0.3)
        for (let x = K[0] + 0.1; x < K[1]; x += 0.3)
          if (GBREGELN.inP([x, y], P)) {
            s += h(x, y);
            n++;
          }
      const w = e.o.rand === 'boeschung' ? 3 : 0;
      L.push({
        P,
        K: [K[0] - w, K[1] + w, K[2] - w, K[3] + w],
        bank: w > 0,
        z: (e.o.stufe === 'unten' ? tiefster(P, h) : n ? s / n : hoehe(e.x, e.y)) + (e.o.h || 0),
      });
    }
    return Object.assign((x, y) => h(x, y), { z: L.map(q => q.z) });
  }
  // The soil of a bed is a net whose corners lie on the ground (gbau/gb_3d.js drape): where a retaining wall runs through its outline that net would hang across the wall like a cloth. So a bed ends
  // at the wall and goes on behind it as a bed of its own, each at the height of its side: one at the foot, one on top
  function anMauern(items, boden) {
    const W = boden
      .flatMap(b => {
        const dick = FORMENREIN.DICK[b.o.mauer] || FORMENREIN.DICK.trocken;
        return ((b.o.erd && b.o.erd.mauer) || []).flatMap(m => stand(m, dick)).map(P => F.welt(b, P));
      })
      .map(P => ({ P, K: F.kasten(P) }));
    if (!W.length) return items;
    return items.flatMap(it => {
      if (it.typ !== 'beet-frei') return [it];
      const P = F.welt(it, F.umriss(it.o.f)),
        K = F.kasten(P),
        da = W.filter(w => w.K[0] < K[1] && w.K[1] > K[0] && w.K[2] < K[3] && w.K[3] > K[2] && ENTSCHNITT.innen(P, w.P).some(Q => F.inhalt(Q) > 0.01)); // prettier-ignore
      if (!da.length) return [it];
      const T = ENTSCHNITT.ohneAlle(P, da.map(w => w.P)).filter(Q => F.inhalt(Q) > 0.5 && breite(Q) > 0.25); // prettier-ignore
      return T.flatMap(roh => {
        const Q = wenig(roh),
          E = ecke(Q),
          t = F.legen(Q.map((p, i) => (E[i] ? [r2(p[0]), r2(p[1]), 1] : [r2(p[0]), r2(p[1])])), { zu: true, az: it.az }); // prettier-ignore
        return t ? [{ ...it, x: t.x, y: t.y, az: t.az, o: { ...it.o, ...t.o } }] : [];
      });
    });
  }
  // where a wall stands: its line is the edge of the level place, the wall is to the right of it (formen_mauer.js); three fingers more on both sides. One that runs all round: in two halves
  function stand(m, dick) {
    const p = m.p.map(q => [q[0], q[1]]),
      h = p.length >> 1;
    return (m.zu ? [p.slice(0, h + 2), [...p.slice(h), ...p.slice(0, 2)]] : [p]).map(L => {
      const Q = F.duenn(L, 0.02),
        N = Q.map((b, i) => {
          const quer = (a, c) => {
              const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
              return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
            },
            u = quer(Q[Math.max(0, i - 1)], Q[Math.max(1, i)]),
            v = quer(Q[Math.min(Q.length - 2, i)], Q[Math.min(Q.length - 1, i + 1)]),
            e = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
          return [(u[0] + v[0]) / e, (u[1] + v[1]) / e];
        }),
        seite = d => Q.map((q, i) => [q[0] + N[i][0] * d, q[1] + N[i][1] * d]);
      return ENTSCHNITT.einfach([...seite(-0.05), ...seite(dick + 0.05).reverse()]);
    });
  }
  return { ebenen, anMauern, mit, weiter };
})();
