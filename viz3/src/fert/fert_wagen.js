// ===================== V42: on what the wood goes from place to place (FWAGEN, pure) =====================
// Falko, 25.12.2026, 0:17: „… es muss … von einer Prozessstelle zur nächsten kommen … die müssen entweder hingefahren werden oder einfach das Brett hingebracht werden …“
// Three carts and an armful: a trolley one builds oneself for the boards, a low lifting table for the block, the workshop's cart for the panels, four or five boards in the arms where
// the next place is only steps away. Here are their nets (fert/fert_netz.js), what lies on them where, and how somebody pushes one along a way. Nothing here knows the page.
// The frame of a cart: x across, +y the way it goes, z up, metres; its zero on the ground in its middle, he pushes at its −y end. Headings are compass degrees: 0 to +y, 90 to +x.
//   FWAGEN.MASS[was]           'bretter' | 'block' | 'platten' (and 'arm'): w, l the ground it takes (its bars too), h, mann: so far behind the middle he stands, griff: where his hands
//                              lie, rollen: the pins of its castors, rad, nach: how far a wheel trails, fuss: the brake he can reach, beide: it can be pushed from either end
//   FWAGEN.rollwagen({ faecher })   nets: 'fest', 'rechen' (round pegs for two racks of so many places: wet and oiled boards)     .hubwagen({ hoch })   'fest', 'bremse', 'quer' (two round woods to roll the block on)
//   FWAGEN.rolle(was)          'gabel', 'rad' (zero: its axle), 'hebel' (zero: its hinge)      .block(w, t, l)   the glued block, its middle at its zero
//   FWAGEN.ding(was, { rechen, faecher, hoch })   the trolley or the lifting table standing still, all of it one part 'fest', for the planner
//   FWAGEN.brett(i, n, B, nass) → [x, y, z, az, kx, ky] where board i of n lies (as setz of gg/gg_fertigung_station.js wants it)    .leisten(i, n, B) → two times [x, y, z, length]
//   FWAGEN.platte(i, P)        the same for a panel on its cart     .blockLage(P) → { b, h, l, y } how the block lies: on its broad side, along the way
//   FWAGEN.TEILE               what the trolley is made of, with what it costs
//   FWAGEN.dauer(m, was)       seconds for a way of so many metres (2.4 … 7); what is longer than one can watch is cut in the middle
//   FWAGEN.bahn({ was, P, von, nach }, d)   the whole trip reckoned once (was 'arm', zu 'platten': slower, he lifts and lays down with care) → T      .bei(T, t, out)   the second t of it: { x, y, az: the cart, v: m/s, s: metres, rollen: [[turn of the
//                              castor, turn of the wheel] …], mann: [x, y, az], teil: 'an' | 'rollt' | 'ab', k: 0 … 1 through that part, schnitt: behind the cut }
import { FNETZ } from './fert_netz.js';
export const FWAGEN = (() => {
  const { sin, cos, tan, atan2, asin, hypot, min, max, abs, ceil, floor, round, exp, sqrt, PI } = Math,
    D2R = PI / 180,
    clamp = (v, a, b) => max(a, min(b, v)),
    mix = (a, b, k) => a + (b - a) * k,
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    // the shorter way round, degrees
    wrap = a => ((((a + 180) % 360) + 360) % 360) - 180;
  const F = {
    film: '#4b3527', // plywood with a film on it
    kante: '#b99a6b',
    rohr: '#aeb5b8',
    gummi: '#1d1e20',
    stahl: '#9aa1a5',
    reifen: '#2b2d2f',
    felge: '#a7adb0',
    rot: '#b3261e',
    buche: '#c9a877',
    stab: '#d8bd8f',
    leiste: '#d9c092',
    fichte: '#c9a26b',
    lack: '#3f464b',
    dunkel: '#2b2f33',
    blau: '#2f5d7c',
  };
  // ---------------------------------------------------------------- measures ----------------------------------------------------------------
  // the trolley: two shelves of film-faced plywood between two bent tubes – the same tube at both ends, so one never has to turn it round in a narrow place
  const ROLL = {
    w: 0.5,
    l: 0.8,
    boden: [0.18, 0.62],
    dick: 0.018,
    bar: [0.5, 0.95],
    r: 0.0135,
    stab: 0.13,
    leiste: [0.02, 0.012],
    stapel: 0.19,
  };
  // the lifting table: the one of the scene „hubtisch“ (gg/gg_fs_leim.js), let down as low as it goes
  const HUB = {
    bein: 0.6,
    z0: 0.16,
    y0: 0.3,
    rund: 0.195,
    ueber: 0.045,
    bar: [0.46, 0.95],
    r: 0.0165,
    tief: 0.24,
    bremse: [-0.35, 0.115],
  };
  const NEIG = 8.6; // so many degrees the panels lean on their cart (werk/mod_moebel.js plattenwagen)
  const MASS = {
    bretter: {
      n: 'Rollwagen',
      w: 0.5,
      l: 1.03,
      h: 0.965,
      mann: 0.99,
      griff: [-0.15, 0.15].map(x => [x, -ROLL.bar[0], ROLL.bar[1]]),
      faust: 0.0165,
      rollen: [
        [0.2, -0.33],
        [-0.2, 0.33],
        [-0.2, -0.33],
        [0.2, 0.33],
      ], // (the first two have a brake: one at each end, at his right foot)
      stopp: 2,
      rad: 0.0625,
      hoch: 0.162,
      nach: 0.036,
      fuss: [0.2, -0.455, 0.115],
      beide: true,
    },
    block: {
      n: 'Hubwagen',
      w: 0.5, // (with the largest block)
      l: 0.96,
      h: 0.965,
      mann: 0.94,
      griff: [-0.105, 0.105].map(x => [x, -HUB.bar[0], HUB.bar[1]]),
      faust: 0.0165,
      rollen: [
        [-0.185, -0.29],
        [0.185, -0.29],
        [-0.185, 0.29],
        [0.185, 0.29],
      ],
      stopp: 0,
      rad: 0.05,
      hoch: 0.108,
      nach: 0.028,
      fuss: [0.115, -0.415, 0.127],
      beide: false,
    },
    platten: {
      n: 'Plattenwagen',
      w: 0.75,
      l: 1.25,
      h: 1.25,
      mann: 1.19,
      griff: [-0.053, 0.053].map(x => [x, -0.588, 1.0]),
      faust: 0.024,
      rollen: [
        [0.295, -0.535],
        [-0.295, 0.535],
        [-0.295, -0.535],
        [0.295, 0.535],
      ],
      stopp: 2,
      rad: 0.0546,
      hoch: 0.13,
      nach: 0.03,
      fuss: [0.295, -0.645, 0.105],
      beide: true,
    },
    arm: {
      n: 'von Hand',
      w: 0.6,
      l: 0.6,
      h: 1.8,
      mann: 0,
      griff: null,
      rollen: [],
      stopp: 0,
      rad: 0.05,
      nach: 0.03,
      beide: false,
    },
  };
  // the parts of the trolley; euros as a rough guess (hardware store, December 2026), offcuts are cheaper
  const TEILE = [
    ['2 Böden 80 × 50 cm, Siebdruckplatte 18 mm', 28],
    ['2 Rohrbügel aus 27-mm-Stahlrohr, gebogen', 15],
    ['4 Lenkrollen 125 mm, zwei mit Bremse', 26],
    ['Leisten, Rundstäbe zum Einstecken, Rohrschellen, Schrauben', 12],
  ];
  // ---------------------------------------------------------------- the nets ----------------------------------------------------------------
  // a castor: 'gabel' its fork, zero on the floor under its pin, it goes +y; 'rad' the wheel, zero its axle; 'hebel' the pedal of the brake, zero its hinge
  function rolle(was, N = FNETZ.neu()) {
    const { r, z, t } = { r: MASS[was].rad, z: MASS[was].hoch, t: MASS[was].nach },
      { quader, zyl, platte, scheibe } = N,
      b = r * 0.3; // half as broad
    N.teil('gabel').stoff('metall');
    for (const v of [-1, 1]) platte('x', [[-t - 0.016, r - 0.014], [-t + 0.014, r - 0.014], [0.024, z - 0.022], [-0.03, z - 0.022]], v * (b + 0.004) - 0.0012, v * (b + 0.004) + 0.0012, F.stahl); // prettier-ignore
    quader(-b - 0.005, b + 0.005, -0.03, 0.024, z - 0.024, z - 0.018, F.stahl, { f: 0 });
    zyl('z', [0, 0, 0], 0.022, z - 0.018, z - 0.004, '#7f868a', { seg: 14 });
    zyl('x', [0, -t, r], 0.006, -b - 0.008, b + 0.008, '#7f868a', { seg: 6 });
    N.teil('rad').stoff('matt');
    zyl('x', [0, 0, 0], r, -b, b, F.reifen, { seg: 20, f: r * 0.12 });
    for (const v of [-1, 1]) {
      scheibe('x', [0, 0, 0], r * 0.68, v * (b + 0.0004), F.felge, '#c6cbcd', v);
      // (five holes: one sees it roll)
      for (let i = 0; i < 5; i++) scheibe('x', [0, r * 0.42 * cos(i * 0.4 * PI), r * 0.42 * sin(i * 0.4 * PI)], r * 0.13, v * (b + 0.0009), '#3a3e41', null, v); // prettier-ignore
    }
    if (MASS[was].stopp) {
      // (a leg over the tyre, the red plate for the toes behind it)
      N.teil('hebel').stoff('lack');
      quader(-0.012, 0.012, -0.075, 0.004, -0.004, 0.003, F.rot, { f: 0 });
      quader(-0.021, 0.021, -0.105, -0.062, 0.002, 0.012, F.rot, { f: 0.003, k: 1 });
    }
    return N;
  }
  // where the hinge of the pedal is, in the frame of its castor
  const hebelOrt = M => [0, -M.nach - 0.012, 2 * M.rad + 0.006];
  function rollwagen({ faecher = 10 } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      { w, l, dick, bar, r } = ROLL,
      yr = l / 2 + r, // the tubes stand before the ends of the shelves
      xr = w / 2 - 0.035;
    N.teil('fest').stoff('matt');
    for (const z of ROLL.boden) {
      quader(-w / 2, w / 2, -l / 2, l / 2, z - dick, z, F.film, { f: 0.002, k: 1 });
      quader(-w / 2 - 0.0006, w / 2 + 0.0006, -l / 2 - 0.0006, l / 2 + 0.0006, z - dick + 0.003, z - 0.003, F.kante, { f: 0 }); // prettier-ignore
    }
    // two rails under the upper one: it does not sag, the tubes do not sway
    for (const v of [-1, 1]) quader(v * xr - 0.014, v * xr + 0.014, -l / 2, l / 2, ROLL.boden[1] - dick - 0.046, ROLL.boden[1] - dick, F.fichte, { f: 0.002, k: 1 }); // prettier-ignore
    N.stoff('metall');
    for (const v of [-1, 1]) {
      const y = q => v * q,
        rand = s => [[s * xr, y(yr), 0.158], [s * xr, y(yr), 0.4], [s * xr, y(yr), 0.72], [s * xr, y(yr + 0.02), 0.8], [s * xr, y(bar[0] - 0.008), 0.9], [s * (xr - 0.012), y(bar[0]), 0.935], [s * (xr - 0.045), y(bar[0]), bar[1]]]; // prettier-ignore
      rohr(FNETZ.linie([...rand(-1), [0, y(bar[0]), bar[1]], ...rand(1).reverse()], 2), r, F.rohr, { seg: 9 });
      // a clamp at either shelf and its screws
      for (const s of [-1, 1])
        for (const z of ROLL.boden) {
          quader(s * xr - 0.027, s * xr + 0.027, min(y(l / 2), y(yr + r + 0.002)), max(y(l / 2), y(yr + r + 0.002)), z - 0.016, z - 0.002, F.stahl, { f: 0 }); // prettier-ignore
          for (const e of [-1, 1]) N.scheibe('y', [s * xr + e * 0.021, y(yr + r + 0.0025), z - 0.009], 0.0045, 0, '#55595c', '#7d8387', v); // prettier-ignore
        }
    }
    // the plates of the castors
    for (const [x, y] of MASS.bretter.rollen) quader(x - 0.042, x + 0.042, y - 0.05, y + 0.05, 0.157, 0.1622, F.stahl, { f: 0 }); // prettier-ignore
    N.stoff('matt');
    // rubber where the hands are
    for (const v of [-1, 1]) for (const s of [-1, 1]) zyl('x', [0, v * bar[0], bar[1]], 0.0163, s > 0 ? 0.075 : -0.17, s > 0 ? 0.17 : -0.075, F.gummi, { seg: 12, f: 0.003 }); // prettier-ignore
    // two rails of beech on either shelf: the lowest boards lie on them; with round pegs plugged into them they are a rack in which the boards stand
    const p = teilung(faecher);
    for (const z of ROLL.boden)
      for (const x of [-RX, RX]) {
        N.teil('fest');
        quader(x - 0.015, x + 0.015, -l / 2 + 0.005, l / 2 - 0.005, z, z + RH, F.buche, { f: 0.001 });
        for (let i = 0; i <= faecher; i++) N.strich(x - 0.007, x + 0.007, (i - faecher / 2) * p - 0.007, (i - faecher / 2) * p + 0.007, z + RH + 0.0004, '#5b4630'); // prettier-ignore
        N.teil('rechen');
        for (let i = 0; i <= faecher; i++) zyl('z', [x, (i - faecher / 2) * p, 0], 0.006, z + RH - 0.002, z + RH + ROLL.stab, F.stab, { seg: 6 }); // prettier-ignore
      }
    return N.fertig();
  }
  const RX = 0.11, // the rails of the racks
    RH = 0.02,
    teilung = k => 0.76 / k;
  // how many places a rack has for n boards: half of them on every shelf
  const faecher = n => max(10, ceil(n / 2));
  // the lifting table as low (or as high) as its platform is said to be
  function hubwagen({ hoch = HUB.tief } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      Q = HUB,
      yb = -Q.bar[0],
      zb = Q.bar[1];
    N.teil('fest').stoff('lack');
    for (const v of [-1, 1]) {
      quader(v * 0.185 - 0.02, v * 0.185 + 0.02, -0.365, 0.335, 0.108, 0.148, F.lack, { f: 0.003, k: 1 });
      quader(-0.165, 0.165, v > 0 ? 0.3 : -0.36, v > 0 ? 0.335 : -0.325, 0.108, 0.148, F.lack, { f: 0.003, k: 1 });
    }
    // the pump between the beams, its tank
    quader(-0.05, 0.05, -0.33, -0.2, 0.112, 0.185, F.dunkel, { f: 0.006 });
    zyl('y', [0.09, 0, 0.15], 0.03, -0.32, -0.12, F.dunkel, { seg: 14, f: 0.004 });
    // the handle: one tube, bent twice; rubber where the hands are
    rohr(FNETZ.linie([[-0.185, -0.345, 0.14], [-0.185, -0.36, 0.45], [-0.185, yb + 0.015, 0.86], [-0.165, yb, 0.94], [-0.12, yb, zb], [0.12, yb, zb], [0.165, yb, 0.94], [0.185, yb + 0.015, 0.86], [0.185, -0.36, 0.45], [0.185, -0.345, 0.14]], 3), 0.0145, F.blau, { seg: 9 }); // prettier-ignore
    N.stoff('matt');
    for (const v of [-1, 1]) zyl('x', [0, yb, zb], 0.0175, v > 0 ? 0.06 : -0.15, v > 0 ? 0.15 : -0.06, F.gummi, { seg: 12, f: 0.003 }); // prettier-ignore
    // the lever that lets it down, the pedal of the pump (up)
    N.stoff('lack');
    rohr([[0.045, yb + 0.012, zb - 0.016], [0.075, yb + 0.024, zb - 0.028], [0.165, yb + 0.024, zb - 0.034]], 0.0055, F.rot, { seg: 7 }); // prettier-ignore
    N.mit(FNETZ.reihe(FNETZ.an(0, -0.34, 0.17), FNETZ.um.x(-6 * D2R)), () => {
      rohr([[0, 0, 0], [0, -0.09, 0.028], [0, -0.17, 0.042]], 0.0105, F.lack, { seg: 8 }); // prettier-ignore
      N.stoff('matt');
      quader(-0.045, 0.045, -0.24, -0.155, 0.04, 0.053, F.gummi, { f: 0.003, k: 1 });
    });
    // the platform
    N.stoff('lack');
    quader(-0.225, 0.225, -0.35, 0.35, hoch - 0.045, hoch - 0.002, F.blau, { f: 0.004, k: 1 });
    N.stoff('matt');
    quader(-0.216, 0.216, -0.341, 0.341, hoch - 0.002, hoch, '#26292c', { f: 0 });
    N.teil('quer');
    for (const u of [-1, 1]) {
      for (const v of [-1, 1])
        for (const e of [-1, 1]) N.platte('y', [[u * Q.rund + e * 0.034, 0], [u * Q.rund + e * 0.034, 0.018], [u * Q.rund + e * 0.017, 0.03], [u * Q.rund + e * 0.006, 0.011], [u * Q.rund, 0.009], [u * Q.rund, 0]].map(([a, b]) => [a, b + hoch]), v * 0.29 - 0.02, v * 0.29 + 0.02, '#b98f5e'); // prettier-ignore
      zyl('y', [u * Q.rund, 0, hoch + 0.027], 0.018, -0.325, 0.325, '#cfae7a', { seg: 14, f: 0.002 });
    }
    // the scissors, folded as the height wants it
    const h = hoch - 0.06 - Q.z0,
      a = asin(clamp(h / Q.bein, 0, 0.99)),
      c = Q.bein * cos(a),
      bein = (x, y, w) => N.mit(FNETZ.reihe(FNETZ.an(x, y, Q.z0), FNETZ.um.x(w)), () => quader(-0.005, 0.005, -0.014, Q.bein + 0.014, -0.016, 0.016, '#8f9599', { f: 0.002, k: 1 })); // prettier-ignore
    N.teil('fest').stoff('metall');
    for (const v of [-1, 1]) {
      bein(v * 0.162, Q.y0, PI - a);
      bein(v * 0.148, Q.y0 - c, a);
    }
    for (const [y, f] of [[Q.y0, 0], [Q.y0 - c, 0], [Q.y0 - c / 2, 0.5], [Q.y0, 1], [Q.y0 - c, 1]]) zyl('x', [0, y, Q.z0 + f * h], 0.0085, -0.172, 0.172, '#b9bfc2', { seg: 8 }); // prettier-ignore
    for (const [x, y] of MASS.block.rollen) quader(x - 0.024, x + 0.024, y - 0.032, y + 0.026, 0.098, 0.1085, F.stahl, { f: 0 }); // prettier-ignore
    // the brake: a bar with two plates for the foot, zero its axle
    N.teil('bremse').stoff('lack');
    zyl('x', [0, -0.05, 0], 0.0085, -0.2, 0.2, F.rot, { seg: 10 });
    for (const v of [-1, 1]) {
      quader(v * 0.19 - 0.012, v * 0.19 + 0.012, -0.055, 0.01, -0.005, 0.005, F.rot, { f: 0 });
      quader(v * 0.115 - 0.035, v * 0.115 + 0.035, -0.085, -0.045, -0.002, 0.008, F.rot, { f: 0.003, k: 1 });
    }
    return N.fertig();
  }
  // the block as it comes out of the press: panel upon panel, each of its own shade; across w, along the way l, h high; n panels one upon the other (quer: side by side)
  function block(b, h, l, n, stehend) {
    const N = FNETZ.neu(),
      z = FNETZ.zufall(23),
      c0 = FNETZ.lin('#b98c57');
    N.teil('block').stoff('matt');
    for (let i = 0; i < n; i++) {
      const c = FNETZ.hell(c0, 0.8 + 0.34 * z()),
        a = i / n - 0.5,
        e = (i + 1) / n - 0.5;
      if (stehend) N.quader(a * b, e * b, -l / 2, l / 2, -h / 2, h / 2, c, { f: 0 });
      else N.quader(-b / 2, b / 2, -l / 2, l / 2, a * h, e * h, c, { f: 0 });
    }
    return N.fertig();
  }
  // ---------------------------------------------------------------- what lies on them ----------------------------------------------------------------
  // n boards on the trolley, the lower shelf first: flat in two piles, two thin strips between one and the next – or (nass) on edge in the racks
  function brett(i, n, B, nass) {
    const h = B.h / 1000,
      b = B.b / 1000;
    if (nass) {
      const k = faecher(n),
        halb = ceil(n / 2),
        o = i < halb ? 0 : 1,
        m = o ? n - halb : halb, // so many on this shelf, about its middle
        j = i - (o ? halb : 0) + floor((k - m) / 2),
        p = teilung(k),
        a = 4.2 * D2R, // it leans on the pegs behind it
        y0 = (j - k / 2) * p + 0.006, // … there they stand
        yu = min(y0 + p - 0.014 - h, y0 + b * sin(a)); // its foot
      return [0.004 * sin(i * 2.3), yu + h / 2 - (b / 2) * sin(a) * 0.98, ROLL.boden[o] + RH + (b / 2) * cos(a) + (h / 2) * sin(a), 0, 90 + a / D2R, 0]; // prettier-ignore
    }
    const { o, s, lage } = platzFlach(i, n),
      zu = ROLL.leiste[1];
    return [0.005 * sin(i * 2.4), (s ? 1 : -1) * ROLL.stapel + 0.004 * sin(i * 1.7), ROLL.boden[o] + RH + lage * zu + (lage + 0.5) * h, 0.9 * sin(i * 4.1), 0, 0]; // prettier-ignore
  }
  function platzFlach(i, n) {
    const lagen = ceil(n / 4),
      o = i < 2 * lagen ? 0 : 1,
      j = i - o * 2 * lagen;
    return { o, s: j % 2, lage: floor(j / 2) };
  }
  // the two strips under board i: [x, y, z of its middle, how long]; the lowest one lies on the rails
  function leisten(i, n, B) {
    const { o, s, lage } = platzFlach(i, n),
      [, y] = brett(i, n, B),
      z = ROLL.boden[o] + RH + lage * (ROLL.leiste[1] + B.h / 1000) - ROLL.leiste[1] / 2;
    if (!lage) return [];
    return [-1, 1].map(v => [v * (B.l / 1000) * 0.31, y + 0.002 * sin(i * 3 + v), z, B.b / 1000 + 0.012 + 0.006 * (s ? 1 : -1)]); // prettier-ignore
  }
  // the panels on their cart, upright, leaning on both sides (as the scene „plattenwagen“ of gg/gg_fs_leim.js has them)
  function platte(i, P) {
    const n = P.platten,
      w = P.w / 1000,
      l = P.l / 1000,
      reihe = max(1, floor(1.22 / (w + 0.015))),
      fern = min(n - reihe, reihe * floor((n * 0.45) / reihe)),
      c = cos(NEIG * D2R),
      s8 = sin(NEIG * D2R),
      nah = i >= fern,
      j = nah ? i - fern : i,
      rest = nah ? (n - fern) % reihe : 0,
      q = rest && j < rest ? 0 : floor((j - rest) / reihe) + (rest ? 1 : 0),
      m = rest && j < rest ? j : (j - rest) % reihe,
      O = Array.from({ length: reihe }, (_, a) => (a - (reihe - 1) / 2) * (w + 0.015)).sort((a, b) => abs(b) - abs(a) || a - b), // prettier-ignore
      aus = 0.012 + (q + 0.5) * 0.0195,
      v = nah ? -1 : 1;
    return [v * (0.185 + aus * c - (l / 2) * s8), O[m], 0.192 + (l / 2) * c + aus * s8, nah ? 0 : 180, 0, 90 - NEIG];
  }
  // (narrow and high it would rather fall over; y: its middle, so that its end stands before the handle)
  const blockLage = P => ({ b: max(P.w, P.t) / 1000, h: min(P.w, P.t) / 1000, l: P.l / 1000, stehend: P.t > P.w, y: P.l / 2000 - 0.322 }); // prettier-ignore
  // ---------------------------------------------------------------- standing still, for the planner ----------------------------------------------------------------
  function ding(was, o = {}) {
    const M = MASS[was],
      R = was === 'block' ? hubwagen(o) : rollwagen(o),
      C = rolle(was).fertig(),
      aus = {},
      dazu = (n, k, m) => {
        const g = (aus[k] ||= { pos: [], nor: [], col: [], idx: [] }),
          v = g.pos.length / 3;
        for (let i = 0; i < n.pos.length; i += 3)
          for (const [q, e] of [
            [n.pos, 'pos'],
            [n.nor, 'nor'],
          ]) {
            // (three's frame: x, up, −y)
            const p = [q[i], -q[i + 2], q[i + 1]],
              w = [0, 1, 2].map(j => m[j * 3] * p[0] + m[j * 3 + 1] * p[1] + m[j * 3 + 2] * p[2] + (e === 'pos' ? m[9 + j] : 0)); // prettier-ignore
            g[e].push(w[0], w[2], -w[1]);
          }
        for (const c of n.col) g.col.push(c);
        for (const i of n.idx) g.idx.push(i + v);
      },
      still = FNETZ.an(0, 0, 0);
    for (const [k, n] of Object.entries(R)) {
      const [t, s] = k.split(':');
      if (t === 'fest' || (t === 'rechen' && o.rechen) || (t === 'quer' && o.quer)) dazu(n, 'fest:' + s, still);
      if (t === 'bremse') dazu(n, 'fest:' + s, FNETZ.reihe(FNETZ.an(0, ...HUB.bremse), FNETZ.um.x(0.35)));
    }
    M.rollen.forEach(([x, y], i) => {
      for (const [k, n] of Object.entries(C)) {
        const [t, s] = k.split(':'),
          [, hy, hz] = hebelOrt(M);
        if (t === 'gabel') dazu(n, 'fest:' + s, FNETZ.an(x, y, 0));
        if (t === 'rad') dazu(n, 'fest:' + s, FNETZ.an(x, y - M.nach, M.rad));
        if (t === 'hebel' && i < M.stopp) dazu(n, 'fest:' + s, FNETZ.reihe(FNETZ.an(x, y + hy, hz), FNETZ.um.x(0.37)));
      }
    });
    for (const g of Object.values(aus)) {
      for (const k of ['pos', 'nor', 'col']) g[k] = Float32Array.from(g[k]);
      g.idx = Uint32Array.from(g.idx);
    }
    return aus;
  }
  // ---------------------------------------------------------------- the way ----------------------------------------------------------------
  const TEMPO = 1.22, // m/s while it rolls
    SCHWER = 0.95, // … and with four panels in his arms, some sixteen kilos
    AN = { bretter: 0.6, block: 0.6, platten: 0.6, arm: 0.35 }, // hands on, brake off
    AB = { bretter: 0.85, block: 0.85, platten: 0.85, arm: 0.35 }, // brake on, hands off
    ANLAUF = 0.5, // what starting and stopping take longer than going on
    KURZ = 2.4,
    LANG = 7,
    SPRUNG = 1.3; // the least the cut leaves out: less looks like a stumble
  const weitest = was => (LANG - AN[was] - AB[was] - ANLAUF) * TEMPO, // so many metres one sees
    sicht = (m, was = 'bretter') => {
      const w = weitest(was);
      return m <= w ? m : min(w, m - SPRUNG);
    },
    dauer = (m, was = 'bretter') => clamp(AN[was] + AB[was] + ANLAUF + sicht(m, was) / TEMPO, KURZ, LANG);
  const DS = 0.02; // the way in pieces of two centimetres
  const richt = (a, b) => atan2(b[0] - a[0], b[1] - a[1]) / D2R,
    vor = (p, az, k) => [p[0] + k * sin(az * D2R), p[1] + k * cos(az * D2R)];
  // evenly spaced points on a broken line
  function gleich(P, ds) {
    const R = [P[0]];
    let rest = ds,
      a = P[0];
    for (let i = 1; i < P.length; i++) {
      let l = hypot(P[i][0] - a[0], P[i][1] - a[1]);
      while (l >= rest) {
        const k = rest / l;
        a = [mix(a[0], P[i][0], k), mix(a[1], P[i][1], k)];
        R.push(a);
        l -= rest;
        rest = ds;
      }
      rest -= l;
      a = P[i];
    }
    const e = P[P.length - 1],
      z = R[R.length - 1];
    if (hypot(e[0] - z[0], e[1] - z[1]) > ds * 0.3) R.push(e);
    else R[R.length - 1] = e;
    return R;
  }
  const laenge = P => P.reduce((s, p, i) => (i ? s + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
  // its corners round, as far as the legs allow
  function runde(P, r) {
    const R = [P[0]];
    for (let i = 1; i < P.length - 1; i++) {
      const [a, b, c] = [P[i - 1], P[i], P[i + 1]],
        l1 = hypot(b[0] - a[0], b[1] - a[1]),
        l2 = hypot(c[0] - b[0], c[1] - b[1]),
        w = abs(wrap(richt(b, c) - richt(a, b)));
      if (l1 < 1e-6 || l2 < 1e-6) continue;
      const t = min(r * tan(min(w, 150) * 0.5 * D2R), 0.48 * l1, 0.48 * l2);
      if (t < 0.01) {
        R.push(b);
        continue;
      }
      const p = [b[0] + ((a[0] - b[0]) * t) / l1, b[1] + ((a[1] - b[1]) * t) / l1],
        q = [b[0] + ((c[0] - b[0]) * t) / l2, b[1] + ((c[1] - b[1]) * t) / l2];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8,
          v = 1 - u;
        R.push([0, 1].map(j => v * v * p[j] + 2 * u * v * b[j] + u * u * q[j]));
      }
    }
    R.push(P[P.length - 1]);
    return R;
  }
  const bezier = (a, b, c, d, n) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n,
        v = 1 - u;
      return [0, 1].map(j => v * v * v * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u * u * u * d[j]);
    });
  // How it goes. The middle of the cart follows the way; it sets out along its own axis and comes to its place straight ahead, so that at last its castors trail and he stands behind it.
  // In a bend the front leads and the rear runs after it (its wheels want to roll, not to slip): it cuts the corner a little. How it stands at both ends it takes up on the way, in time: the
  // castors let it go a little aslant, and he need not run round it
  function bahn(f, d) {
    const was = f.was || 'bretter',
      M = MASS[was],
      hand = was === 'arm',
      schwer = hand && f.zu === 'platten',
      tempo = schwer ? SCHWER : TEMPO,
      A = [f.von.x, f.von.y],
      Z = [f.nach.x, f.nach.y];
    let P = (f.P || []).filter((p, i) => i > 0 && i < f.P.length - 1 && hypot(p[0] - A[0], p[1] - A[1]) > 0.05 && hypot(p[0] - Z[0], p[1] - Z[1]) > 0.05); // prettier-ignore
    P = [A, ...P, Z];
    if (P.length < 3 && hypot(A[0] - Z[0], A[1] - Z[1]) < 0.05) P = [A, vor(A, f.von.az, 0.05)];
    let C = gleich(runde(P, hand ? 0.35 : 0.5), DS);
    const L0 = laenge(C),
      bei0 = s => C[clamp(round(s / DS), 0, C.length - 1)],
      r0 = richt(A, bei0(min(0.5, L0 / 2))),
      r1 = richt(bei0(max(L0 - 0.5, L0 / 2)), P[P.length - 1]),
      // which way round: it is pushed out of its place and into the next one, never drawn
      um = (az, r) => (abs(wrap(az - r)) > (M.beide ? 90 : 100) && !hand ? az + 180 : az),
      e0 = r0 + wrap(um(f.von.az, r0) - r0);
    let e1 = um(f.nach.az, r1);
    const w0 = abs(wrap(e0 - r0)) / 90,
      w1 = abs(wrap(e1 - r1)) / 90,
      // the line it would follow for its own sake: the tangent, a little late (lag: so far behind the middle it does not slip) and with an eye on what comes
      lag = hand ? 0.16 : 0.6,
      linie = Q => {
        const n = Q.length,
          ph = new Float64Array(n),
          th = new Float64Array(n),
          v = round((hand ? 0.08 : 0.24) / DS);
        for (let i = 0; i < n; i++) {
          const r = richt(Q[max(0, i - 1)], Q[min(n - 1, i + 1)]);
          ph[i] = i ? ph[i - 1] + wrap(r - ph[i - 1]) : r;
        }
        th[0] = ph[0];
        for (let i = 1; i < n; i++) th[i] = th[i - 1] + (sin(clamp(ph[min(n - 1, i + v)] - th[i - 1], -90, 90) * D2R) * DS) / lag / D2R; // prettier-ignore
        return th;
      },
      th0 = linie(C);
    if (!hand) {
      // the first and the last piece bent
      const a0 = min(0.25 + 0.4 * w0, 0.36 * L0),
        a1 = min(0.3 + 0.55 * w1, 0.45 * L0),
        i0 = round(a0 / DS),
        i1 = C.length - 1 - round(a1 / DS),
        p0 = C[i0],
        p1 = C[i1],
        t0 = richt(C[max(0, i0 - 3)], C[min(C.length - 1, i0 + 3)]),
        t1 = richt(C[max(0, i1 - 3)], C[min(C.length - 1, i1 + 3)]),
        g1 = min(0.2, 0.3 * a1), // … and so far straight on
        E = vor(Z, e1, -g1);
      C = gleich(
        [
          ...bezier(A, vor(A, e0, 0.42 * a0), vor(p0, t0, -0.42 * a0), p0, 24),
          ...C.slice(i0 + 1, i1),
          ...bezier(p1, vor(p1, t1, 0.42 * a1), vor(E, e1, -0.36 * a1), E, 30),
          Z,
        ],
        DS
      );
    }
    const n = C.length,
      L = laenge(C),
      th = new Float64Array(n);
    e1 = th0[th0.length - 1] + wrap(e1 - th0[th0.length - 1]);
    {
      const e = e0 - th0[0], // what it is turned by at the beginning, and at the end
        q = e1 - th0[th0.length - 1],
        b0 = min(0.35 + 1.15 * w0, 0.92 * L),
        b1 = min(0.45 + 1.5 * w1, 0.92 * L),
        still = min(0.12, 0.1 * L);
      for (let i = 0; i < n; i++) {
        const s = (i / (n - 1)) * L,
          j = (i / (n - 1)) * (th0.length - 1),
          a = floor(j);
        // (with an armful he turns where he stands: see bei)
        th[i] = mix(th0[a], th0[min(th0.length - 1, a + 1)], j - a) + (hand ? 0 : e * (1 - glatt(s / b0)) + q * glatt((s - L + b1) / (b1 - still))); // prettier-ignore
      }
    }
    // where he goes, and how far he turns out of the line of the cart to do so
    const mx = new Float64Array(n),
      my = new Float64Array(n),
      ma = new Float64Array(n);
    for (let i = 0; i < n; i++) [mx[i], my[i]] = vor(C[i], th[i], -M.mann);
    for (let i = 0; i < n; i++) {
      const a = max(0, i - 2),
        e = min(n - 1, i + 2),
        dx = mx[e] - mx[a],
        dy = my[e] - my[a],
        v = hypot(dx, dy) / ((e - a) * DS);
      ma[i] = hand ? th[i] : th[i] + clamp(0.55 * wrap(atan2(dx, dy) / D2R - th[i]), -22, 22) * glatt((v - 0.2) / 0.5) * glatt((min(i, n - 1 - i) * DS) / 0.3); // prettier-ignore
    }
    for (let k = 0; k < 6; k++) for (let i = 1; i < n - 1; i++) ma[i] = (ma[i - 1] + 2 * ma[i] + ma[i + 1]) / 4;
    // the castors: each turns after its pin like a wheel on a short leash
    const R = M.rollen.map(([x, y]) => {
      const w = new Float64Array(n),
        g = new Float64Array(n),
        ort = i => {
          const s = sin(th[i] * D2R),
            c = cos(th[i] * D2R);
          return [C[i][0] + x * c + y * s, C[i][1] - x * s + y * c];
        };
      let ab = e0,
        p = ort(0);
      for (let i = 1; i < n; i++) {
        const q = ort(i),
          l = hypot(q[0] - p[0], q[1] - p[1]),
          dw = l > 1e-7 ? wrap(richt(p, q) - ab) * D2R : 0,
          // (exactly: the tangent of half the angle falls with the way over the trail)
          neu = 2 * Math.atan(tan(clamp(dw / 2, -1.55, 1.55)) * exp(-l / M.nach));
        ab += (dw - neu) / D2R;
        w[i] = ab - th[i];
        g[i] = g[i - 1] + (l * cos((dw + neu) / 2)) / M.rad;
        p = q;
      }
      return { w, g };
    });
    // ---- how fast: slower where it turns, soft at both ends; he, further out, never runs ----
    const roh = Array.from({ length: n }, (_, i) => {
        const a = max(0, i - 3),
          e = min(n - 1, i + 3),
          l = (e - a) * DS,
          dreh = abs(th[e] - th[a]) / l / 60, // sixty degrees on a metre
          er = hypot(mx[e] - mx[a], my[e] - my[a]) / l;
        return 1 / max(1 + 0.32 * min(1.6, dreh), hand ? 1 : er * 0.95, 1);
      }),
      V = roh.map((_, i) => {
        let s = 0,
          c = 0;
        for (let j = max(0, i - 10); j <= min(n - 1, i + 10); j++) ((s += roh[j]), c++);
        return s / c;
      }),
      // seconds at the usual pace for every piece; the ends soft: v² grows with the way
      dt = i => {
        const s = (i - 0.5) * DS,
          g = 0.42;
        return DS / (tempo * V[i] * sqrt(clamp(min((s + 0.012) / g, (L - s + 0.012) / g), 0.0004, 1)));
      };
    let nat = 0;
    for (let i = 1; i < n; i++) nat += dt(i);
    // what one does not see of a long way: as much out of its middle as does not fit into the time
    const auf = schwer ? [0.55, 0.55] : hand ? [f.von.auf ? 0.3 : 0, f.nach.auf ? 0.3 : 0] : [0, 0], // (lifted first, then he turns; and the other way round)
      an = AN[was] + (hand ? 0.16 * w0 : 0) + auf[0],
      ab = AB[was] + (hand ? 0.16 * w1 : 0) + auf[1],
      fest = an + ab,
      zeit = d || clamp(fest + nat, KURZ, LANG),
      rollt = max(0.4, zeit - fest);
    let s1 = L,
      s2 = L;
    if ((nat > rollt * 1.08 && L > 5.2) || (nat > rollt * 1.28 && L > 4.2)) {
      const weg = max(SPRUNG, (nat - rollt) * tempo);
      s1 = (L - weg) * 0.47;
      s2 = s1 + weg;
    }
    const t = [0],
      S = [0];
    let schnitt = -1;
    for (let i = 1; i < n; i++) {
      const s = (i - 0.5) * DS;
      if (s > s1 && s < s2) {
        if (schnitt < 0) schnitt = t.length;
        continue;
      }
      t.push(t[t.length - 1] + dt(i));
      S.push(min(L, i * DS));
    }
    S[S.length - 1] = L;
    const q = rollt / t[t.length - 1];
    return { was, M, tempo, C, n, L, th, mx, my, ma, R, t: t.map(v => v * q), S, schnitt, d: zeit, an, ab, e0, e1, dreh: hand ? [e0 - th0[0], e1 - th0[th0.length - 1], ...auf] : null, tq: schnitt > 0 ? an + t[schnitt - 1] * q : null }; // prettier-ignore
  }
  // so far along the way at second t (of the rolling), and on which side of the cut
  function woran(T, t) {
    const { S } = T,
      Z = T.t,
      m = Z.length - 1;
    if (t <= 0) return [0, 0];
    if (t >= Z[m]) return [T.L, m];
    let a = 0,
      b = m;
    while (b - a > 1) {
      const k = (a + b) >> 1;
      if (Z[k] <= t) a = k;
      else b = k;
    }
    if (b === T.schnitt) return [S[b] - DS * (1 - (t - Z[a]) / (Z[b] - Z[a])), b]; // (behind the cut at once)
    return [mix(S[a], S[b], (t - Z[a]) / (Z[b] - Z[a])), b];
  }
  function bei(T, t, w = {}) {
    const [s, k] = woran(T, t - T.an),
      i = clamp((s / T.L) * (T.n - 1), 0, T.n - 1),
      a = floor(i),
      f = min(1, i - a),
      L = (Q, j = a) => mix(Q[j], Q[min(T.n - 1, j + 1)], f),
      e = min(T.n - 1, a + 1);
    w.x = mix(T.C[a][0], T.C[e][0], f);
    w.y = mix(T.C[a][1], T.C[e][1], f);
    w.az = L(T.th);
    w.s = s;
    const [z] = woran(T, t - T.an + 0.03),
      [y] = woran(T, t - T.an - 0.03);
    w.v = abs(z - y) > 0.3 ? T.tempo : (z - y) / 0.06;
    w.schnitt = T.schnitt > 0 && k >= T.schnitt;
    w.teil = t < T.an ? 'an' : t > T.d - T.ab ? 'ab' : 'rollt';
    w.k = w.teil === 'an' ? clamp(t / T.an, 0, 1) : w.teil === 'ab' ? clamp((t - T.d + T.ab) / T.ab, 0, 1) : (t - T.an) / (T.d - T.an - T.ab); // prettier-ignore
    if (T.dreh) {
      const [q0, q1, a0, a1] = T.dreh,
        d0 = 0.25 + abs(q0) / 260,
        d1 = 0.25 + abs(q1) / 260;
      w.az += q0 * (1 - glatt((t - 0.08 - a0) / d0)) + q1 * glatt((t - T.d + 0.08 + a1 + d1) / d1);
    }
    w.mann = w.mann || [0, 0, 0];
    w.mann[0] = L(T.mx);
    w.mann[1] = L(T.my);
    w.mann[2] = T.dreh ? w.az : L(T.ma);
    if (!w.rollen || w.rollen.length !== T.R.length) w.rollen = T.R.map(() => [0, 0]);
    T.R.forEach((R, j) => ((w.rollen[j][0] = L(R.w)), (w.rollen[j][1] = L(R.g))));
    return w;
  }
  return { MASS, ROLL, HUB, TEILE, RX, RH, rolle, hebelOrt, rollwagen, faecher, hubwagen, block, brett, leisten, platte, blockLage, ding, TEMPO, AN, AB, sicht, dauer, bahn, bei, wrap, vor }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.FWAGEN = FWAGEN;
