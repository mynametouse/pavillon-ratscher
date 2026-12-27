// ===================== V53: light in the workshop (FLICHT – pure: no three.js, no window) =====================
// Falko, 27.12.2026, 9:35: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt.“ From October to March it is dark before a day's work is done. So
// every hall gets its lamps: a sealed LED batten over each place where somebody works, along the thing that stands there, under the rafters; one in the garage; one outside over the gate.
// How many, where, how bright it is under them, what they cost and draw is reckoned here; the garden shows them (gg/gg_dinge_licht.js ledleiste, wandleuchte), the evening switches them on
// (time/abend.js ABEND).
//   FLICHT.LEISTE                { w: watts, lm, l: metres, eur: [second-hand, new] }
//   FLICHT.leisten(W, L, F, S, tor) → [{ x, y, w, z, ort, art: 'leiste' | 'aussen' }]   W: FWERKST workshop, L: where its places are { id: [x, y, w] }, F: the story, S(id, F): the scenes there
//   FLICHT.hell(W, L, F, S, leisten) → [{ ort, lux, soll }] how bright the places are at 90 cm, and what is asked for there
//   FLICHT.lux(leisten, x, y, z) how bright a table z metres high is at (x, y), by the lamps alone (walls give a little back, not counted)
//   FLICHT.SOLL                  what the German rule for workplaces asks: ASR A3.4, annex 1, no. 23 „Holzbe- und -verarbeitung“ (lux): machines 500, gluing and bench 300, sanding and finish 750
//   FLICHT.soll(place)
const { hypot, PI, max, min, round } = Math;
export const FLICHT = (() => {
  const LEISTE = { w: 36, lm: 4300, l: 1.27, eur: [15, 25] },
    AUSSEN = { w: 12, lm: 1000, eur: [15, 40] };
  const SOLL = { saege: 200, leim: 300, platten: 300, trommel: 500, kreis: 500, fraese: 500, fraesplatz: 500, fraestisch: 500, bank: 750, oel: 750, gravur: 500, wasser: 300, ende: 300 }; // prettier-ignore
  // in this order they get theirs: what is dangerous first, then what needs a sharp eye
  const REIHE = ['kreis', 'fraese', 'fraesplatz', 'fraestisch', 'bank', 'oel', 'saege', 'trommel', 'leim', 'ende', 'gravur', 'arm', 'platten', 'wasser'], // prettier-ignore
    NAH = 1.35, // closer together one lamp does for both
    TIEF = 2.2;
  const r2 = v => round(v * 100) / 100;
  const huelle = R => R.reduce((k, r) => [min(k[0], r[0]), max(k[1], r[1]), min(k[2], r[2]), max(k[3], r[3])], [Infinity, -Infinity, Infinity, -Infinity]); // prettier-ignore
  // a place's own frame (x right, y ahead of who stands before it) → the drawing
  const hin = (p, x, y) => {
    const a = (p[2] * PI) / 180;
    return [p[0] + x * Math.cos(a) + y * Math.sin(a), p[1] - x * Math.sin(a) + y * Math.cos(a)];
  };
  // the building over a point, and how high a lamp can hang in it: under the plate at the low side, never higher than one reaches from a ladder's third step
  function ueber(W, x, y) {
    for (const b of W.bau) {
      const quer = ((b.w % 180) + 180) % 180 === 90,
        w = quer ? b.o.d : b.o.w,
        d = quer ? b.o.w : b.o.d;
      if (Math.abs(x - b.m[0]) < w / 2 - 0.1 && Math.abs(y - b.m[1]) < d / 2 - 0.1)
        return { b, z: min(2.45, b.o.h - 0.2) };
    }
    const g = W.garage;
    if (g && Math.abs(x - g[0]) < 1.9 && Math.abs(y - g[1]) < 1.9) return { b: null, z: 1.98 };
    return null;
  }
  // where one works at a place: the middle of what stands there, along it or across → [x, y, along] | null
  function mitte(L, F, S, ort) {
    const R = S(ort, F).flatMap(s => s.moebel);
    if (!R.length) return null;
    const k = huelle(R);
    return [...hin(L[ort], (k[0] + k[1]) / 2, (k[2] + k[3]) / 2), k[1] - k[0] >= k[3] - k[2]];
  }
  function leisten(W, L, F, S, tor) {
    const out = [];
    const orte = [...new Set(F.map(f => f.ort))].filter(id => L[id]).sort((a, c) => (REIHE.indexOf(a) + 99) % 99 - (REIHE.indexOf(c) + 99) % 99); // prettier-ignore
    for (const ort of orte) {
      if (!SOLL[ort] && ort !== 'arm') continue;
      const M = mitte(L, F, S, ort);
      if (!M) continue;
      const [x, y, laengs] = M,
        u = ueber(W, x, y);
      if (!u) continue; // (what stands in the yard is worked at by day)
      if (out.some(q => hypot(q.x - x, q.y - y) < NAH)) continue;
      out.push({
        art: 'leiste',
        ort,
        x: r2(x),
        y: r2(y),
        z: r2(min(u.z, SOLL[ort] >= 750 ? TIEF : u.z)), // (where a sharp eye is asked for it hangs lower)
        w: (((L[ort][2] + (laengs ? 0 : 90)) % 180) + 180) % 180,
      });
    }
    // beside the gate, outside: who comes in the dark sees the lock (tor: the opening of the gate along the front, FWERKST.torFeld; the leaf slides to the other side)
    for (const b of W.bau)
      if (b.o.sv === 'tor' || b.o.sv === 'offen') {
        const x = b.o.sv === 'tor' && tor ? min(tor(b.o)[1] + 0.32, b.o.w / 2 - 0.12) : 0.16 - b.o.w / 2,
          a = (b.w * PI) / 180,
          y = b.o.d / 2 + 0.03;
        out.push({ art: 'aussen', ort: 'tor', x: r2(b.m[0] + x * Math.cos(a) + y * Math.sin(a)), y: r2(b.m[1] - x * Math.sin(a) + y * Math.cos(a)), z: 2, w: b.w }); // prettier-ignore
        break;
      }
    return out;
  }
  // a batten is five points in a row, each shining like a white sheet (Lambert): E = Φ/5π · h²/r⁴
  function lux(Q, x, y, z = 0.9) {
    let e = 0;
    for (const q of Q) {
      if (q.art !== 'leiste') continue;
      const h = q.z - z,
        a = (q.w * PI) / 180;
      if (h <= 0.05) continue;
      for (let i = -2; i <= 2; i++) {
        const s = (i * LEISTE.l) / 5,
          dx = q.x + s * Math.cos(a) - x,
          dy = q.y - s * Math.sin(a) - y,
          rr = dx * dx + dy * dy + h * h;
        e += ((LEISTE.lm / 5 / PI) * h * h) / (rr * rr);
      }
    }
    return e;
  }
  function hell(W, L, F, S, Q) {
    return [...new Set(F.map(f => f.ort))]
      .filter(ort => L[ort] && SOLL[ort])
      .map(ort => {
        const M = mitte(L, F, S, ort);
        return M && ueber(W, M[0], M[1]) ? { ort, lux: lux(Q, M[0], M[1]), soll: SOLL[ort] } : null;
      })
      .filter(Boolean);
  }
  const watt = Q => Q.reduce((s, q) => s + (q.art === 'leiste' ? LEISTE.w : AUSSEN.w), 0),
    soll = ort => SOLL[ort] || 300;
  return { LEISTE, AUSSEN, SOLL, leisten, lux, hell, watt, soll, hin };
})();
