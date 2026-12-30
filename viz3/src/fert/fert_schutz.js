// ===================== V65: goggles, ear defenders, dust mask – who wears what when, and the board where they hang (FSCHUTZ, pure) =====================
// Falko, 26.12.2026, 21:03: „… achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte“. At the routing place one works by hand he has put his goggles on since V50, at
// every other loud machine he stood without. Now both have a set of their own on a small board with hooks beside the first machine that runs. On before the motor starts, kept on from one
// loud machine to the next, off for glue, water, oil, parcels and while something dries; for the hand-held sanders the half mask comes on top. No gloves: a blade that turns draws them in.
//   FSCHUTZ.braucht(s)            what a step of the film asks for: 0 nothing (whoever has it on keeps it), 1 loud: goggles and ears, 2 loud and dusty: the mask, too, −1 quiet: all of it off
//   FSCHUTZ.dazu(A, zeiten)       the story A (FBLOCK.ablauf, its trips put in) with the steps in which they put it on and take it off; zeiten(A, A.fraese) reckons its times anew (FBLOCK.zeiten).
//                                 Every step then has .schutz: [w, w] what each of the two wears as it begins – w: { brille, ohr, maske } or null –, those put in .schutzt: { an, wer: [[item …] |
//                                 null, …] }, items in the order of the hands
//   FSCHUTZ.griffe(q, i)          for one of the two: { von: he stands there, L: [[item, from, to] …], bis } in seconds          .dauer(q)  how long such a step is
//   FSCHUTZ.BRETT                 the stand, metres in a frame of its own: x along the board, +y where one stands, z up      .haken(i, item)  → [x, y, z, heading] where a thing hangs
//   FSCHUTZ.STEH(i)               → [x, y] where he stands to reach his hooks
//   FSCHUTZ.platz(plan, A, dach, tore)  → { x, y, az, m: metres on foot from the mill, eng, dach } where the stand is in the frame of the saw (the plan of FHALLE, the trips of A): out of everybody's way
//   FSCHUTZ.brett()               nets of the stand ('fest')         .maske()  nets of the half mask: 'maske' (zero: the middle of its rim, +y the way he looks), 'band' (what goes round the head)
import { FNETZ } from './fert_netz.js';
import { FHALLE } from './fert_halle.js';
export const FSCHUTZ = (() => {
  const { min, max, abs, hypot, sin, cos, round, ceil, floor, PI } = Math,
    D2R = PI / 180;
  // ---------------------------------------------------------------- which step asks for what ----------------------------------------------------------------
  // the film's own steps, then the scenes with a machine of their own (fert/fert_station.js)
  const LAUT = /^(teilen|hobeln|gerade|scheibe-\d+|trommel-[ou]|fein-[ou]|saeumen|fase|rille|schweizer)$/,
    STAUB = /^(g120|k\d+)$/,
    SZENE = { formatsaege: 1, schiene: 1, breitband: 1, breitbandfein: 1, lohn: 1, fraestisch: 1, fraeskante: 1, vnut: 1, scheibeteilen: 1, handfraes: 1, arm_schleif: 1, nachschleifen: 2, feingang: 2, feld: 2, blockrund: 2 }, // prettier-ignore
    // quiet work with clean hands and a clear head, and every pause
    RUHIG = /^(platten|leim-\d+|(ausrichten|auflegen|pressen|loesen)(-u)?|trocknen|ruhen|streifen|wasser|trocken)$/,
    // those who are at it together: all round the block, and at both ends of the drum sander
    ZWEI = /^(plane|trommel-[ou]|fein-[ou])$/;
  function braucht(s) {
    if (s.fahrt || s.laden || s.id === 'ueberblick' || s.schutzt) return 0;
    if (s.szene) return SZENE[s.szene] || -1;
    if (STAUB.test(s.id)) return 2;
    if (LAUT.test(s.id)) return 1;
    return RUHIG.test(s.id) || /^(rauch|oel|gravur|packen)$/.test(s.kap) ? -1 : 0;
  }
  // who is there (at the machines of the scenes one works; the lifting table is let down by the other)
  const leute = s =>
    s.fahrt || s.id === 'hobeln' ? [true, false] : s.laden ? [true, s.laden.art === 'stapel' || ZWEI.test(s.laden.bei)] : s.szene ? [s.szene !== 'hubtisch', /^(hubtisch|leimgeraet)$/.test(s.szene)] : [true, /^(leimen|saegen)$/.test(s.kap) || ZWEI.test(s.id)]; // prettier-ignore
  // ---------------------------------------------------------------- the order of the hands ----------------------------------------------------------------
  // the mask first, its bands lie under everything; then the glasses, their arms go under the rings of the ear defenders. Back it goes the other way round
  const AUF = ['maske', 'brille', 'ohr'],
    ZEIT = { an: { maske: 1.7, brille: 1.75, ohr: 1.95 }, ab: { ohr: 1.35, brille: 1.15, maske: 1.15 } },
    KOMMT = 0.35, // so long he is still on his last step
    SPAETER = 0.3; // the other one is not his mirror
  function griffe(q, i) {
    const L = [],
      z = q.an ? ZEIT.an : ZEIT.ab,
      // (the second time that day it goes by itself)
      f = q.nochmal ? 0.82 : 1;
    let t = KOMMT + (i && q.wer[0] ? SPAETER : 0);
    for (const was of q.wer[i] || []) L.push([was, t, (t += z[was] * f)]);
    return { von: KOMMT, L, bis: t };
  }
  const dauer = q => round(10 * (0.15 + max(...[0, 1].map(i => (q.wer[i] ? griffe(q, i).bis : 0))))) / 10;
  // ---------------------------------------------------------------- the steps put in ----------------------------------------------------------------
  const WORT = {
    erst: ['Brille und Gehörschutz auf', 'Bevor der Motor läuft. Handschuhe nicht: Ein laufendes Blatt zieht sie hinein.'], // prettier-ignore
    alles: ['Maske, Brille, Gehörschutz auf', 'In dieser Reihenfolge, dann liegt nichts auf dem Rand der Maske. Handschuhe nicht.'], // prettier-ignore
    maske: ['Zum Schleifen die Staubmaske dazu', 'Halbmaske mit Filter P2 gegen Eichenstaub. Über einem Bart schließt sie nicht ganz.'], // prettier-ignore
    wieder: ['Alles wieder auf', 'Erst die Maske, dann die Brille, zuletzt der Gehörschutz.'],
    pause: ['Ablegen, solange es leise ist', 'Alles hängt wieder am Brett, jedes an seinem Haken.'],
    ab: ['Fertig mit Lärm und Staub', 'Gehörschutz, Brille und Maske hängen wieder am Brett.'],
  };
  function dazu(A, zeiten) {
    const S = A.schritte,
      n = S.map(braucht),
      R = [],
      an = [null, null],
      halt = A.halt === undefined ? null : S.findLast(s => abs(s.t0 + s.d - A.halt) < 1e-6),
      hat = () => an.map(w => w && Object.assign({}, w));
    let nr = 0;
    // before the trip that leads there: his things hang where he comes from
    const rein = (kap, wer, auf, wort) => {
      let i = R.length;
      const zurueck = ja => i && ja(R[i - 1]) && i--;
      // (the board he has fetched from the trolley there, the sheet he has taken off the machine: with his things on or off already)
      zurueck(s => s.laden && s.laden.art === 'holt');
      zurueck(s => s.id === 'plane');
      if (!zurueck(s => s.fahrt && s !== halt)) i = i < R.length && R[i].id === 'plane' ? i : R.length;
      const q = Object.assign({ an: auf, wer }, nr > 1 && { nochmal: true }),
        v = auf ? null : R[R.length - 1],
        // (taken off as soon as it is quiet: right behind the last loud step, not at the end of a way)
        ort = i < R.length ? R[i] : null;
      const s = { kap, id: 'schutz-' + ++nr, d: dauer(q), min: 0, text: wort[0], tun: wort[1], hand: true, schutzt: q, schutz: hat(), ort: ((ort || v) && (ort || v).ort) || null }; // prettier-ignore
      R.splice(i, 0, s);
      // (the way behind it he goes with it on already, or without)
      for (const [p, L] of wer.entries())
        for (const was of L || []) {
          if (!auf) an[p] = null;
          else (an[p] ||= {})[was] = true;
        }
      for (let k = i + 1; k < R.length; k++) R[k].schutz = hat();
    };
    // the loud run that begins at i: who takes part in it, what is asked for up to the first way
    const lauf = i => {
      const mit = [false, false],
        staub = [false, false];
      let weg = false;
      for (let k = i; k < S.length && n[k] >= 0; k++) {
        if (S[k].fahrt && k > i) weg = true;
        if (n[k] < 1) continue;
        leute(S[k]).forEach((v, p) => {
          mit[p] ||= v;
          staub[p] ||= v && n[k] > 1 && !weg;
        });
      }
      return { mit, staub };
    };
    // … and until when he stays in it
    const letzte = (i, p) => {
      let e = -1;
      for (let k = i; k < S.length && n[k] >= 0; k++) if (leute(S[k])[p]) e = k;
      return e;
    };
    let mal = 0;
    for (const [i, s] of S.entries()) {
      if (n[i] > 0) {
        const { mit, staub } = lauf(i),
          fehlt = mit.map((v, p) => v && !an[p]);
        if (fehlt.some(Boolean)) {
          const m = staub.some((v, p) => v && fehlt[p]);
          rein(s.kap, fehlt.map((v, p) => (v ? AUF.filter(w => w !== 'maske' || staub[p]) : null)), true, mal++ ? (m ? WORT.wieder : WORT.erst) : m ? WORT.alles : WORT.erst); // prettier-ignore
        }
        // (the mask on top for whoever holds the sander)
        const m = leute(s).map((v, p) => n[i] > 1 && v && !!an[p] && !an[p].maske);
        if (m.some(Boolean))
          rein(
            s.kap,
            m.map(v => (v ? ['maske'] : null)),
            true,
            WORT.maske
          );
      } else if (n[i] < 0 && an.some(Boolean)) {
        const wer = an.map(w => w && [...AUF].reverse().filter(k => w[k])),
          mehr = n.slice(i).some(v => v > 0);
        rein(R[R.length - 1].kap, wer, false, mehr ? WORT.pause : WORT.ab);
      }
      s.schutz = hat();
      R.push(s);
      // (who has no more to do in this run hangs his things up and goes)
      for (const p of [0, 1]) if (n[i] >= 0 && an[p] && letzte(i, p) <= i && letzte(i, 1 - p) > i) an[p] = null;
    }
    A.schritte = R;
    if (zeiten) {
      zeiten(A, A.fraese);
      if (halt) A.halt = halt.t0 + halt.d;
    }
    return A;
  }
  // ---------------------------------------------------------------- the board ----------------------------------------------------------------
  // Two legs on feet, two boards of oak left over from a panel. Each of the two has three hooks at his side: above, astride a peg, the ear defenders, under them mask and glasses – so low that
  // one sees their faces over it. (heights: over the ground; vorn: the front of the board)
  const BRETT = { w: 0.76, d: 0.44, h: 1.55, vorn: 0.03, seite: 0.19, bein: 0.3, ohr: 1.505, unten: 1.255 };
  const seite = i => (i ? -1 : 1);
  function haken(i, was) {
    const s = seite(i),
      { vorn, seite: x, ohr, unten } = BRETT;
    // (they hang as he will wear them, he looks to −y: so nobody has to turn them round)
    return was === 'ohr'
      ? [s * x, vorn + 0.052, ohr + 0.006 - 0.147, 180]
      : was === 'brille'
        ? [s * (x + 0.075), vorn + 0.034, unten - 0.036, 180]
        : [s * (x - 0.085), vorn + 0.072, unten - 0.03, 180];
  }
  const STEH = i => [seite(i) * 0.33, 0.53];
  function brett() {
    const N = FNETZ.neu(),
      { quader, rohr } = N,
      { w, d, h, vorn, seite: x, bein, ohr, unten } = BRETT,
      holz = '#b98c57',
      hell = '#c79c66',
      stahl = '#8d9498',
      ku = '#23282b';
    N.teil('fest').stoff('matt');
    for (const s of [-1, 1]) {
      // leg, foot, a brace between them
      quader(s * bein - 0.021, s * bein + 0.021, vorn - 0.06, vorn - 0.018, 0.045, h, hell, { f: 0.002 });
      quader(s * bein - 0.021, s * bein + 0.021, -d / 2, d / 2, 0, 0.045, hell, { f: 0.003 });
      N.mit(FNETZ.reihe(FNETZ.an(s * bein, vorn - 0.12, 0.13), FNETZ.um.x(-0.72)), () => quader(-0.012, 0.012, -0.012, 0.012, -0.12, 0.12, holz, { f: 0.001 })); // prettier-ignore
    }
    quader(-bein, bein, vorn - 0.05, vorn - 0.03, 0.2, 0.245, holz, { f: 0.002 });
    // the upper board for the pegs, the lower one for the hooks: strips of oak side by side, as they come out of a panel
    for (const [z0, z1] of [
      [ohr - 0.075, ohr + 0.045],
      [unten - 0.045, unten + 0.05],
    ])
      for (let k = 0; k < 9; k++) {
        const a = -w / 2 + (k * w) / 9,
          t = [0.94, 1.05, 0.88, 1.0, 1.08, 0.92, 1.02, 0.86, 0.98][(k + (z0 > 1.3 ? 0 : 4)) % 9];
        quader(a, a + w / 9, vorn - 0.018, vorn, z0, z1, FNETZ.hell(FNETZ.lin(holz), t), { f: k && k < 8 ? 0 : 0.002 });
      }
    for (const s of [-1, 1]) {
      // the peg: a dowel with a little head, for the band of the ear defenders
      N.zyl('y', [s * x, 0, ohr - 0.0115], 0.0115, vorn, vorn + 0.082, holz, { seg: 14, f: 0.001 });
      N.zyl('y', [s * x, 0, ohr - 0.0115], 0.0165, vorn + 0.082, vorn + 0.092, holz, { seg: 14, f: 0.002 });
      N.stoff('metall');
      for (const [dx, r] of [
        [0.075, 0.03],
        [-0.085, 0.036],
      ]) {
        const u = s * x + s * dx;
        rohr([[u, vorn, unten + 0.012], [u, vorn + r * 0.55, unten + 0.01], [u, vorn + r, unten - 0.004], [u, vorn + r + 0.006, unten + 0.012], [u, vorn + r + 0.004, unten + 0.022]], 0.0022, stahl, { seg: 7 }); // prettier-ignore
        N.zyl('y', [u, 0, unten + 0.012], 0.0075, vorn, vorn + 0.0025, stahl, { seg: 12, f: 0.0005 });
      }
      N.stoff('matt');
      // a mark in the colour of his set
      quader(s * x - 0.045, s * x + 0.045, vorn, vorn + 0.0012, ohr + 0.012, ohr + 0.03, s > 0 ? '#c8651f' : '#2f6f9e', { f: 0 }); // prettier-ignore
    }
    for (const s of [-1, 1]) for (const z of [ohr + 0.026, unten + 0.036]) N.zyl('y', [s * bein, 0, z], 0.0042, vorn, vorn + 0.0016, ku, { seg: 8, f: 0 }); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- the half mask ----------------------------------------------------------------
  // a soft grey body over nose and mouth, two round filters at its sides, a valve in front; two bands round the head
  function maske(farbe = '#5d6a70') {
    const N = FNETZ.neu(),
      { dreh, rohr } = N,
      gummi = '#394347',
      weiss = '#dfe2dc',
      rand = '#c9ccc6';
    N.teil('maske').stoff('matt');
    // the body: from its rim forward to a blunt nose, a little higher than wide
    N.mit([0.92, 0, 0, 0, 1, 0.06, 0, 0, 1.09, 0, 0, 0], () => {
      dreh('y', [0, 0, 0], [[0.034, -0.004], [0.047, -0.008], [0.052, -0.004], [0.0525, 0.002], [0.049, 0.01], [0.044, 0.022], [0.036, 0.036], [0.026, 0.046], [0.012, 0.051], [0, 0.052]], farbe, { seg: 22, weich: true }); // prettier-ignore
      dreh('y', [0, 0, 0], [[0.034, -0.004], [0.036, 0.012], [0.02, 0.034], [0, 0.038]].reverse(), gummi, { seg: 16, weich: true }); // prettier-ignore
    });
    // the valve
    dreh('y', [0, 0, -0.012], [[0, 0.061], [0.012, 0.061], [0.0165, 0.057], [0.0175, 0.044], [0.0175, 0.036]].reverse(), gummi, { seg: 16, weich: true }); // prettier-ignore
    for (const s of [-1, 1])
      // the filters look outwards, a little down and to the front
      N.mit(FNETZ.reihe(FNETZ.an(s * 0.047, 0.026, -0.016), FNETZ.um.z(-s * 0.95), FNETZ.um.x(-0.12)), () => {
        dreh('y', [0, 0, 0], [[0.014, -0.012], [0.018, 0.004], [0.031, 0.006], [0.0355, 0.009], [0.0355, 0.0235], [0.0325, 0.0265], [0, 0.0265]], weiss, { seg: 22, weich: false }); // prettier-ignore
        dreh(
          'y',
          [0, 0, 0],
          [
            [0.0362, 0.0115],
            [0.0362, 0.0165],
            [0.0352, 0.0165],
          ],
          '#b7ae4a',
          { seg: 22 }
        );
        dreh(
          'y',
          [0, 0, 0],
          [
            [0.015, 0.0265],
            [0.0162, 0.0278],
            [0.0184, 0.0278],
            [0.0196, 0.0265],
          ],
          rand,
          { seg: 18 }
        );
      });
    // The bands: one low round the neck, one high over the back of the head; drawn for a head whose middle lies 9 cm behind the rim
    N.teil('band').stoff('matt');
    for (const [z0, z1, hin, breit] of [
      [0.022, 0.062, -0.205, 0.0905],
      [-0.03, -0.024, -0.168, 0.077],
    ]) {
      const P = [];
      for (let k = 0; k <= 16; k++) {
        const a = PI * (k / 16),
          x = cos(a) * breit,
          y = -0.075 + (hin + 0.075) * sin(a),
          v = sin(a);
        P.push([k && k < 16 ? x : x * 0.62, k && k < 16 ? y : 0.02, z0 + (z1 - z0) * v]);
      }
      rohr(P, 0.0021, gummi, { seg: 5 });
    }
    return N.fertig();
  }
  // ---------------------------------------------------------------- where the stand is ----------------------------------------------------------------
  // The first machine that runs is the mill; the two stand at its open end as it starts (fert/fert_heben.js). The board must be in nobody's way: no furniture, no floor that a scene keeps
  // free, no cart that waits, no way of a trolley; before it there is room for both, and one gets there on foot from the mill
  const lege = ([a, b, c, d], x, y, az) => {
    const s = round(sin(az * D2R)),
      k = round(cos(az * D2R)),
      E = [[a, c], [b, d]].map(([u, v]) => [x + u * k + v * s, y - u * s + v * k]); // prettier-ignore
    return [min(E[0][0], E[1][0]), max(E[0][0], E[1][0]), min(E[0][1], E[1][1]), max(E[0][1], E[1][1])];
  };
  // dach: roofs over the place, [{ x, y, az, w, d }] in the frame of the saw: under one of them it stays dry – that is worth two steps more
  const REGEN = 3;
  function platz(plan, A, dach = [], tore = []) {
    const { w, d } = BRETT,
      S = plan.ort.saege || { x: 0, y: 0 },
      her = [S.x - 1.2, S.y + 0.75], // from there he comes: beside the open end of the rails
      da = plan.L.filter(e => !e.aussen),
      R = FHALLE.hindernisse(plan),
      frei = da.flatMap(e => e.frei),
      // the carts at rest, along and across, and whoever takes hold of them
      karre = [...da.map(e => e.wagen), ...Object.values(plan.park || {}), plan.ort.vortisch && plan.ort.vortisch.wagen].filter(Boolean).map(q => lege([-0.3, 0.3, -1.05, 1.05], ...q)), // prettier-ignore
      // the ways, in short pieces: he and the cart
      spur = [];
    for (const s of A.schritte)
      for (const [i, b] of ((s.fahrt && s.fahrt.P) || []).entries()) {
        if (!i) continue;
        const a = s.fahrt.P[i - 1],
          n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.3)),
          am = k => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        for (let k = 0; k < n; k++) {
          const [p, q] = [am(k), am(k + 1)];
          spur.push([min(p[0], q[0]), max(p[0], q[0]), min(p[1], q[1]), max(p[1], q[1])]);
        }
      }
    // the floor in squares of a hand's breadth: where the middle of the stand cannot be, for each way it can look
    const Z = 0.1,
      x0 = S.x - 7,
      y0 = S.y - 6,
      nx = 130,
      ny = 120,
      weit = FHALLE.gehweit(plan, her),
      trocken = (x, y) =>
        dach.some(q => {
          const s = sin(q.az * D2R),
            c = cos(q.az * D2R),
            [u, v] = [(x - q.x) * c - (y - q.y) * s, (x - q.x) * s + (y - q.y) * c];
          return abs(u) < q.w / 2 - 0.35 && abs(v) < q.d / 2 - 0.35;
        });
    const zu = new Uint8Array(nx * ny),
      male = (r, k, g) => {
        // (k: what may not touch r, in the frame of the saw, the stand at the zero)
        const a = max(0, ceil((r[0] - k[1] - g - x0) / Z)),
          b = min(nx - 1, floor((r[1] - k[0] + g - x0) / Z)),
          c = max(0, ceil((r[2] - k[3] - g - y0) / Z)),
          e = min(ny - 1, floor((r[3] - k[2] + g - y0) / Z));
        for (let j = c; j <= e; j++) if (b >= a) zu.fill(1, j * nx + a, j * nx + b + 1);
      };
    let best = null;
    // (first with room to spare; a tighter corner has to be a good deal nearer, or dry)
    for (const [stufe, luft, eng, teuer] of [
      [0, 0.45, 0.02, 0],
      [1, 0.32, -0.04, 0.8],
      [2, 0.28, -0.12, 1.8],
    ]) {
      for (const az of [0, 90, 180, 270]) {
        const k = lege([-w / 2, w / 2, -d / 2, d / 2], 0, 0, az),
          vor = lege([-0.62, 0.62, 0.25, 0.9], 0, 0, az),
          [mx, , my] = lege([0, 0, 0.6, 0.6], 0, 0, az);
        zu.fill(0);
        for (const r of R) {
          male(r, k, 0.05);
          if (!(r[4] < 0.15)) male(r, vor, 0);
        }
        for (const r of frei) male(r, k, eng);
        for (const r of karre) male(r, k, 0);
        // (nor in a gate: there everybody goes in and out)
        for (const r of tore) male(r, k, 0);
        for (const r of spur) male(r, k, luft);
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            if (zu[j * nx + i]) continue;
            const x = x0 + i * Z,
              y = y0 + j * Z,
              m = weit([x + mx, y + my]);
            if (!(m < 9) || (best && m + teuer >= best.c)) continue;
            const da = trocken(x, y),
              c = m + teuer + (da || !dach.length ? 0 : REGEN);
            if (best && c >= best.c) continue;
            best = {
              x: round(x * 100) / 100,
              y: round(y * 100) / 100,
              az,
              m: round(m * 10) / 10,
              eng: stufe,
              dach: da,
              c,
            };
          }
      }
    }
    if (best) return best;
    // (there is no such workshop yet: behind the mill, in line with its rails)
    return { x: S.x + 2.2, y: S.y, az: 90, m: 9, eng: 3 };
  }
  return { braucht, dazu, griffe, dauer, BRETT, haken, STEH, brett, maske, platz, AUF, WORT };
})();
if (typeof window !== 'undefined') window.FSCHUTZ = FSCHUTZ;
