// ===================== V30: from the blank to the sanded board as they do it today (FHANDW, pure) =====================
// Falko, 24.12.2026, 12:15: „… nutzen den Trommelschleifer, um sie plan zu schleifen, und danach fräsen wir … die Kanten, also anfasen, und dann mit so einer Art Frässchablone die
// Saftrillen rein, die Schweizer Kante … an der Tischkreissäge und das finale Schleifen machen wir von 120er Papier mit dem Exzenterschleifer. Dann wässern wir kurz, damit sich die Fasern
// aufstellen, und dann schleifen wir wieder mit 150er, 240er bis 320er“. One board on its way through these steps: where it is, what it looks like, where the tool is – for every moment.
// How it is drawn: gg/gg_fertigung_hand.js. What of it the ways of the sheet change (fert/fert_wege.js): boards side by side under the drum, the last 120 on the drum, a template that
// falls into place, a sled for the bevel, points to dry on, no 320.
//   FHANDW.schritte(B, wege, m)    the steps for the story (FBLOCK.ablauf, o.hand); m(id): minutes a board
//   FHANDW.bild(B, s, u, o)        step s, 0 … 1 through it → o:
//      wo 'trommel' | 'saege' | 'tisch'     p [x, y, z] the middle of its lower face there (metres; +y is where one stands), az, roll (radians)      form (FWERDEN.setz)
//      haut { a, b, k, art: 'zug' | 'bahn' | 'alles', m, fleck }   face a turns into face b: a front along the board, the tool's way, everywhere; m: how much of it (fleck: that
//      share of the face, its high places first – the saw's lines stay in the hollows until it is level)
//      zeug { art, x, y, z, dreh, neig, an }   the tool in the hand: millimetres of the board, metres over its lower face      lade (the sled's y) | null, zaun | null, kipp, hoch: the blade
//      schablone { z, x, y, az, zu } | null     hand: does one hold the board oneself      wer: who has it at the drum sander (0 before it, 1 behind it, -1), zur: 0 … 1 on its way back round the machine
//           motor { rpm, last, v }      span [x, y, z] | null: chips fly there      reihe { q, l, b, ein, s, n, gang, weg } | null: boards one behind the other, q side by side; so far (s) the
//           row has moved on, n passes; weg: the first ones lie on the pile again
//   FHANDW.hobel(u, L, t, o)       planing the block before the saw: phi how far it is rolled (quarter turns, first to one side, then to the other), x, y the planer (metres; it goes
//                                  towards −x), hoch: lifted, an: it cuts        L: the block's length, t: how broad the planed side is
//   FHANDW.bahn(B, w, ein)         lanes over the face: { P: [[x, y] …], S: way so far, d }     .auf(Q, k) → [x, y, lane]
//   FHANDW.eben(j, n)              how much of a face is level after pass j of n under the drums        .glattNach(j)  how much of it is smooth after pass j where a router has planed it
//   FHANDW.neben(Q, y, w)          a row of them on its way onto the table or off it (y beyond ± Q.ein) → w [x, y, z] from the row's place on the table's height, r: 0 on it, 1 beside it
//   FHANDW.TR, .KS                 what of the two machines this reckons with (werk/mod_schleif.js, werk/mod_zuschnitt.js)
import { FBRETT } from './fert_brett.js';
export const FHANDW = (() => {
  const { min, max, sin, PI, ceil, tan, hypot, round } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    teil = (t, a, b) => glatt((t - a) / (b - a)),
    lauf = (t, a, b) => clamp((t - a) / (b - a), 0, 1),
    mix = (a, b, k) => a + (b - a) * k,
    komma = v => (round(v * 10) / 10).toString().replace('.', ',');
  // the drum sander of the workshop (V31, Falko, 24.12.2026, 14:04 and 14:06: two drums, 230 volts; „… so ganz leichte Sägerillen … und sind nicht immer ganz plan … normalerweise mit
  // zwei 80er Schleifbändern plan“): the middle of its belt, the height of the wood, its hood before and behind the drums, passes a side (a tenth of a millimetre each, assumed)
  const TR = { x: 0.07, z: 0.8605, haube: 0.215, breit: 0.64, gang: 15 },
    // the table saw: table, blade, the sled's plate and where its fence is. Who stands at +y has −x on his right: there lie the sled and the board at the fence
    KS = { z: 0.8605, r: 0.127, hoch: 0.06, lade: 0.012, hinten: 0.265 };
  // ---------------------------------------------------------------- the steps ----------------------------------------------------------------
  function schritte(B, wege, m) {
    const S = [],
      R = FBRETT.roh(B),
      rund = B.kante === 'rund',
      dazu = (id, wo, d, mi, text, tun, x) => S.push(Object.assign({ kap: 'hand', id, wo, d, min: mi, text, tun, hand: true }, x)); // prettier-ignore
    const grob = wege['planen-o'] === 'grob',
      serie = grob || wege['planen-o'] === 'serie',
      gang = wege.schleifen === 'trommel',
      q = max(1, Math.floor((TR.breit * 1000) / (R.b + 8)));
    const bruecke = wege['planen-o'] === 'bruecke',
      fein = wege.schleifen === 'fein',
      gesaegt = !/^(hobel|fein)$/.test(wege.format),
      // (V58: cut out of a whole slice it is as long as it shall be)
      lang = !!B.ganz && !R.rl,
      seiten = roh => lang ? dazu('saeumen', 'saege', 6.5, m('format'), 'Noch zwei Seiten auf der Tischkreissäge', `Auf Länge ist es schon. An den langen Seiten ${komma(R.rb) === '1' ? 'geht noch ein Millimeter' : `gehen noch ${komma(R.rb)} Millimeter`} weg.`, Object.assign({ seiten: 2 }, roh && { roh })) : dazu('saeumen', 'saege', 10, m('format'), 'Vier Seiten auf der Tischkreissäge', `Die Schiebelade hält den Winkel. Rundum ${komma((R.b - B.b) / 2) === '1' ? 'geht ein Millimeter' : `gehen ${komma((R.b - B.b) / 2)} Millimeter`} weg.`, roh && { roh }); // prettier-ignore
    // (V50: at the routing place the sides are what the board lies against, and the last thing done there are its edges: so they are sawn before)
    if (bruecke && gesaegt) seiten(true);
    dazu('trommel-o', 'trommel', 8, m('planen-o'), serie ? 'Alle Rohlinge hintereinander' : 'Eine Seite plan schleifen', serie ? `${grob ? 'Vorn das grobe 40er Band, hinten das 80er' : 'Die Höhe stellt ihr einmal für alle ein'}. Sind die Bleistiftstriche weg, ist es plan.` : 'Zwei Walzen, zwei 80er Bänder: dünner Zug um Zug, bis alle Sägerillen weg sind.', { serie: serie ? q : 0 }); // prettier-ignore
    dazu('trommel-u', 'trommel', 5.6, m('planen-u'), 'Umdrehen, die andere Seite', gang ? 'Für die letzten zwei Durchgänge vorn 80 und hinten 120.' : `Danach ist das Brett ${komma(B.h / 10)} cm dick und beidseitig eben.`, { serie: serie ? q : 0, gang }); // prettier-ignore
    if (gesaegt && !bruecke) seiten();
    // (V47: a groove round the block has broken them already)
    if (wege.kante !== 'vnut')
      dazu('fase', 'tisch', 7.5, m('kante'), rund ? 'Kanten runden' : 'Kanten anfasen', `Die Kantenfräse: Das Kugellager rollt an der Seite entlang, gegen den Uhrzeiger.`); // prettier-ignore
    if (B.rille) {
      const r = wege.rille === 'rahmen';
      dazu('rille', 'tisch', r ? 8.5 : 10.5, m('rille'), r ? 'Saftrille: Die Schablone sitzt von selbst' : 'Saftrille mit der Schablone', r ? 'Vier Anschläge unten am Rahmen: kein Ausrichten, keine Zwingen.' : 'Ausrichten, mit zwei Zwingen halten. Innen herum mit dem Uhrzeiger.', { rahmen: r }); // prettier-ignore
    }
    if (B.unten === 'schweizer') {
      const l = wege.schweizer === 'serie';
      dazu('schweizer', 'saege', 8.4, m('schweizer'), 'Schweizer Kante', l ? 'Das Blatt einmal schräg, dann alle Bretter in der Schiebelade.' : B.flach ? 'Weiter als 45 Grad neigt sich das Blatt nicht. Flacher geht es erst mit der Fräse.' : 'Das Blatt steht 45 Grad schräg. Mit Schiebestock, nie mit den Fingern.', { lade: l }); // prettier-ignore
    }
    // (V50: after the router the drums take its lanes away, faces only; edges and groove stay handwork)
    if (fein) {
      dazu('fein-o', 'trommel', 6.4, 0.36 * m('schleifen'), 'Glatt schleifen: vorn 120, hinten 150', 'Drei dünne Durchgänge, alle Bretter hintereinander. Mehr nicht: Feines Korn brennt im Hirnholz schnell.', { serie: q, fein }); // prettier-ignore
      dazu('fein-u', 'trommel', 4.8, 0.3 * m('schleifen'), 'Umdrehen, die andere Seite', 'Noch einmal drei Durchgänge, die Bänder bleiben drauf.', { serie: q, fein }); // prettier-ignore
      dazu('g120', 'tisch', 5, 0.34 * m('schleifen'), 'Von Hand nur Kanten, Schräge und Rille', 'Mit 150. Die Flächen hat schon die Trommel gemacht.', { rand: true, fein }); // prettier-ignore
    } else
      dazu('g120', 'tisch', gang ? 4 : 8, m('schleifen'), gang ? 'Mit 120 nur noch die Kanten' : 'Schleifen mit 120', gang ? 'Die Flächen hat schon die Trommel gemacht.' : 'Bis man die Riefen der Trommel nicht mehr sieht, dann die Kanten.', { rand: gang }); // prettier-ignore
    const sp = wege.waessern === 'spitzen';
    dazu('wasser', 'tisch', 5, m('waessern'), 'Wässern', sp ? 'Auf den Spitzen werden beide Seiten in einem Gang nass.' : 'Beide Seiten, mit dem Schwamm: Die Fasern stellen sich auf.', { spitzen: sp, fein }); // prettier-ignore
    dazu('trocken', 'tisch', 4, 90, 'Trocknen lassen', 'Rund anderthalb Stunden. Danach ist die Fläche rau, das soll so sein.', { warten: true, hand: false, spitzen: sp }); // prettier-ignore
    const kurz = wege.fein === 'kurz',
      eins = wege.fein === 'eins240' && fein,
      f = m('fein'),
      K = eins ? [[240, 1]] : kurz ? [[150, 0.55], [240, 0.45]] : [[150, 0.4], [240, 0.33], [320, 0.27]]; // prettier-ignore
    for (const [i, [k, a]] of K.entries())
      dazu('k' + k, 'tisch', i ? 2.9 : 3.4, f * a, i ? `Dann mit ${k}` : `Feinschliff mit ${k}`, eins ? 'Ein Gang reicht: Bis 150 war schon die Trommel. Nur die Fasern, die das Wasser aufgestellt hat, müssen weg.' : i === K.length - 1 ? (kurz ? 'Und Schluss: Unter Öl sieht man den Unterschied zu 320 kaum.' : 'Bis es sich weich anfühlt. Danach nur noch abstauben.') : i ? 'Vorher abstauben, sonst kratzt ein grobes Korn.' : 'Nimmt die aufgestellten Fasern weg.', { letzt: i === K.length - 1, fein: eins }); // prettier-ignore
    // (with 120 on the second drum the faces are as far as that from there on)
    if (gang) for (const q of S) q.eben = /^(saeumen|fase|rille|schweizer)$/.test(q.id);
    return S;
  }
  // ---------------------------------------------------------------- ways of the tools ----------------------------------------------------------------
  function bahn(B, w, ein) {
    const X = B.l / 2 - ein,
      Y = B.b / 2 - ein,
      n = max(2, ceil((2 * Y) / (w * 0.72)) + 1),
      P = [];
    for (let i = 0; i < n; i++) {
      const y = -Y + (2 * Y * i) / (n - 1);
      P.push([i % 2 ? X : -X, y], [i % 2 ? -X : X, y]);
    }
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, S, d: S[S.length - 1], w };
  }
  function auf(Q, k) {
    const s = clamp(k, 0, 1) * Q.d;
    let i = 1;
    while (i < Q.P.length - 1 && Q.S[i] < s) i++;
    const f = (s - Q.S[i - 1]) / (Q.S[i] - Q.S[i - 1] || 1),
      a = Q.P[i - 1],
      b = Q.P[i];
    return [mix(a[0], b[0], f), mix(a[1], b[1], f), i];
  }
  // the sander's lanes and the sponge's
  const TELLER = 150,
    SCHWAMM = 120,
    schleifbahn = B => bahn(B, TELLER, 42),
    wasserbahn = B => bahn(B, SCHWAMM, 38);
  // once round the edge, against the clock, from corner c on (0: +x +y): the place and which way is outwards – round the corners it turns little by little
  const NACH = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // prettier-ignore
  function rand(B, k, c = 0) {
    const a = B.l / 2,
      b = B.b / 2,
      P = [[a, b], [-a, b], [-a, -b], [a, -b]], // prettier-ignore
      L = i => (i % 2 ? 2 * b : 2 * a);
    let i = c,
      r = clamp(k, 0, 1) * 4 * (a + b);
    for (let n = 0; n < 3 && r > L(i % 4); n++) r -= L(i++ % 4);
    i %= 4;
    const f = min(1, r / L(i)),
      A = P[i],
      E = P[(i + 1) % 4],
      um = min(45, L(i) / 3),
      vor = 0.5 * (1 - clamp(r / um, 0, 1)),
      nach = 0.5 * (1 - clamp((L(i) - r) / um, 0, 1)),
      N = NACH[i],
      V = NACH[(i + 3) % 4],
      X = NACH[(i + 1) % 4],
      nx = N[0] * (1 - vor - nach) + V[0] * vor + X[0] * nach,
      ny = N[1] * (1 - vor - nach) + V[1] * vor + X[1] * nach,
      l = hypot(nx, ny) || 1;
    return [mix(A[0], E[0], f), mix(A[1], E[1], f), nx / l, ny / l];
  }
  // ---------------------------------------------------------------- where everything is ----------------------------------------------------------------
  const HAUT = { 'trommel-u': 'trommel', saeumen: 'trommel', fase: 'trommel', rille: 'trommel', schweizer: 'trommel' };
  const NULL4 = [0, 0, 0, 0],
    EINS4 = [1, 1, 1, 1];
  const VOR = ['trommel-o', 'trommel-u', 'saeumen', 'fase', 'rille', 'schweizer'];
  // what of the board's form is there when step id begins
  function form(B, id, o, gehobelt, kantig) {
    const R = FBRETT.roh(B),
      i = VOR.indexOf(id) < 0 ? VOR.length : VOR.indexOf(id),
      nach = k => i > VOR.indexOf(k),
      x = gehobelt ? 0 : (R.l - B.l) / 2,
      y = gehobelt ? 0 : (R.b - B.b) / 2;
    o.dick = i === 0 ? R.h : i === 1 ? R.dicke : B.h;
    o.raus = [y, x, y, x];
    o.saum = (nach('saeumen') ? EINS4 : NULL4).slice();
    // (another lower edge than the Swiss one is made with the same small router, right after the upper one)
    o.bevel = (nach(B.unten === 'schweizer' ? 'schweizer' : 'fase') ? EINS4 : NULL4).slice();
    if (kantig && B.unten !== 'schweizer') o.bevel = EINS4.slice();
    o.fase = kantig || nach('fase') ? 1 : 0;
    o.rille = nach('rille') ? 1 : 0;
    return o;
  }
  const SAUGER = [500, 700]; // the vacuum behind the bench, seen from the board's middle (gg/gg_fertigung_hand.js)
  // where the hand tool lies while it is not needed: on the table beside the board, to the right of the one who stands there
  const ruhe = B => [-(B.l / 2 + 145), 46];
  function zeugWeg(B, o, u, [a0, a1, b0, b1], start, ende, zAn) {
    // from its place onto the work and back to it
    const r = ruhe(B),
      hin = teil(u, a0, a1),
      weg = teil(u, b0, b1);
    if (hin < 1) {
      o.x = mix(r[0], start[0], hin);
      o.y = mix(r[1], start[1], hin);
      o.z = mix(0, zAn, teil(u, a0, mix(a0, a1, 0.6))) + 0.07 * sin(PI * hin);
    } else if (weg > 0) {
      o.x = mix(ende[0], r[0], weg);
      o.y = mix(ende[1], r[1], weg);
      o.z = mix(zAn, 0, teil(u, mix(b0, b1, 0.4), b1)) + 0.07 * sin(PI * weg);
    } else return true;
    return false;
  }
  // how much of a face is level after pass j of n: the first takes the hills only
  const eben = (j, n) => (j < 1 ? 0 : 0.2 + (0.8 * (min(j, n) - 1)) / (n - 1));
  // … and of the lanes of the router after pass j of three
  const glattNach = j => [0, 0.72, 0.95, 1][min(3, max(0, j))];
  const NB = [0, 0, 0];
  // a row comes from one's right hand beside the machine onto the table, and goes off it on the same side: never through the one who stands there
  function neben(Q, y, w) {
    const r = clamp((Math.abs(y) - Q.ein) / Q.l, 0, 1),
      g = glatt(r);
    w[0] = -0.42 * g;
    w[1] = Math.sign(y) * (min(Math.abs(y), Q.ein) + 0.25 * Q.l * g);
    w[2] = 0.14 * sin(PI * r) - 0.05 * g;
    return r;
  }
  function trommel(B, R, s, u, o) {
    const l2 = R.l / 2000,
      ein = TR.haube + 0.015 + l2,
      unten = /-u$/.test(s.id),
      P = o.p;
    o.az = PI / 2; // its length runs into the machine
    o.motor.rpm = 1450;
    o.motor.v = 1800;
    const F = o.form,
      d0 = F.dick;
    if (s.serie) {
      // one row behind the other, as often as they have to go through; the last ones by hand onto the pile, the first ones in again
      // (fein: V50 – routed already, the drums only smooth them: three passes, nothing one could measure comes off, and turned over one sees that they are)
      const n = s.fein ? 3 : unten ? 6 : 8,
        Q = (o.reihe = { q: s.serie, l: 2 * l2, b: R.b / 1000 + 0.006, ein, s: 0, n, gang: s.gang, fein: s.fein, weg: false }), // prettier-ignore
        hin = unten ? 0 : teil(u, 0, 0.08),
        g = lauf(u, unten ? 0 : 0.08, 1) * n;
      Q.s = g * Q.l;
      const y = ein - Q.s;
      Q.weg = y < -ein - Q.l; // (that one lies on the pile again)
      neben(Q, y, NB);
      P[0] = TR.x - ((s.serie - 1) * Q.b) / 2 + NB[0];
      P[1] = NB[1];
      P[2] = TR.z + NB[2] + (unten ? 0 : 0.18 * (1 - hin));
      const k = clamp((l2 - y) / (2 * l2), 0, 1);
      if (s.fein) o.roll = unten ? PI : 0;
      else F.dick = d0 - R.oben * lauf(u, 0.1, 0.96);
      Object.assign(o.haut, {
        a: s.fein ? 'fraes' : 'band',
        b: s.fein ? 'k150' : 'trommel',
        art: 'zug',
        k,
        m: s.fein ? glattNach(1) : eben(1, n),
        fleck: true,
      });
      o.motor.last = u > 0.1 ? 0.5 : 0.1;
      o.hand = !unten && u < 0.14;
      o.u = u / 0.14;
      o.span = u > 0.1 ? [TR.x, -0.16, TR.z + 0.05] : null;
      return;
    }
    // through it and back to the one who stands before it, past the machine at its right end; every pass takes a little
    const n = unten ? 3 : 4,
      a = unten ? 0.22 : 0.1, // the first pass begins
      b = unten ? 0.5 : 0.46,
      je = (0.98 - b) / (n - 1);
    let gang = 0,
      q = 0, // 0 … 1 through it
      zur = 1; // 0 … 1 on its way back
    if (u < a) zur = u / a;
    else if (u < b) q = (u - a) / (b - a);
    else {
      gang = min(n - 1, 1 + Math.floor((u - b) / je));
      const r = clamp((u - b) / je - (gang - 1), 0, 1);
      if (r < 0.5) zur = r / 0.5;
      else q = (r - 0.5) / 0.5;
    }
    P[0] = TR.x;
    P[1] = mix(ein, -ein, q);
    P[2] = TR.z;
    if (zur < 1) {
      if (u < a && !unten) {
        // out of one's hands onto the table
        const k = glatt(zur);
        P[0] = TR.x + 0.06 * (1 - k);
        P[1] = ein + 0.3 * (1 - k);
        P[2] = TR.z + 0.16 * (1 - k) + 0.03 * sin(PI * k);
      } else {
        // (up behind the hood, round the machine's end, down before it)
        const k = glatt(zur),
          w = sin(PI * k);
        P[0] = TR.x - 0.8 * w;
        P[1] = mix(-ein, ein, teil(zur, 0.17, 0.83));
        P[2] = TR.z + 0.5 * w ** 0.6;
        if (u < a) o.roll = PI * teil(k, 0.25, 0.75);
      }
    }
    if (unten && u >= a) o.roll = PI;
    const fort = clamp((gang + q) / n, 0, 1),
      k = clamp((l2 - P[1]) / (2 * l2), 0, 1);
    F.dick = d0 - R.oben * fort;
    // its new face: with every pass a little more of it is level, in the hollows one still sees the band saw („… sind nicht immer ganz plan“)
    if (unten && u < a && o.roll < PI / 2) o.haut.a = 'trommel';
    else {
      Object.assign(o.haut, { a: 'band', b: s.gang ? 'k120' : 'trommel', art: 'zug', k: gang || zur >= 1 ? (gang ? 1 : k) : 0, m: gang ? mix(eben(gang, n), eben(gang + 1, n), zur < 1 ? 0 : k) : eben(1, n), fleck: true }); // prettier-ignore
    }
    const drin = Math.abs(P[1]) < l2 && zur >= 1;
    o.motor.last = drin ? 0.5 : 0.06;
    o.span = drin ? [TR.x, -0.16, TR.z + 0.05] : null;
    o.hand = (!unten && u < a + 0.1) || (zur >= 1 && gang === 0 && q < 0.26);
    o.u = !unten && u < a ? mix(0.1, 0.5, u / a) : 0.5;
    // whose hands: his who stands before the machine (0), his who stands behind it (1), nobody's while the rollers have it
    o.wer = zur < 1 ? (u < a && !unten ? 0 : zur < 0.5 ? 1 : 0) : q < 0.3 ? 0 : q > 0.8 ? 1 : -1;
    o.zur = zur;
  }
  // one side after the other over the blade; v: 0 … 1 through one of them
  const S0 = 0.3,
    S1 = -0.36,
    schub = v => (v < 0.24 ? S0 : v < 0.8 ? mix(S0, S1, (v - 0.24) / 0.56) : mix(S1, S0, teil(v, 0.8, 1)));
  function saege(B, s, u, o) {
    // (s.seiten: 2 – only the long sides, half a turn between them)
    const n = s.seiten || 4,
      um = 4 / n,
      j1 = min(n - 1, Math.floor(u * n)),
      j = j1 * um,
      v = u * n - j1,
      schraeg = s.id === 'schweizer',
      lade = !schraeg || s.lade,
      F = o.form,
      l = B.l / 2000,
      b = B.b / 2000,
      e = schraeg ? B.tief / 1000 / tan((B.winkel * PI) / 180) : 0,
      quer = j % 2 ? l : b, // half of it across the blade, half along
      laengs = j % 2 ? b : l,
      dreh = teil(v, 0, 0.2);
    // (it leans away from the board, towards the offcut – and leaning it may stand well out of the table: one sees where it is)
    o.kipp = schraeg ? -((90 - B.winkel) * PI) / 180 : 0;
    o.hoch = schraeg ? (lade ? KS.lade : 0) + (B.tief + 18) / 1000 : KS.hoch;
    o.motor.rpm = 4200;
    const Q = schraeg ? F.bevel : F.saum,
      neu = -(j + 1) * (PI / 2), // side j to the blade
      vor = j % 2 ? b : l; // half of it across the blade while the last side was sawn
    for (let k = 0; k < 4; k++) Q[k] = k < j || (um === 2 && k % 2) ? 1 : 0;
    o.az = j ? mix(neu + (um * PI) / 2, neu, dreh) : neu;
    o.p[0] = mix(j && um === 1 ? e - vor : e - quer, e - quer, dreh);
    // how far through: the teeth meet the wood a hand's breadth before the blade's middle
    const zahn = 0.075;
    if (lade) {
      const y = schub(v) + KS.hinten - laengs,
        q = clamp((zahn - (y - laengs)) / (2 * laengs), 0, 1);
      o.lade = schub(v);
      o.p[1] = j ? mix(S0 + KS.hinten - (um === 2 ? laengs : quer), y, dreh) : y;
      o.p[2] = KS.z + KS.lade + (j ? 0.05 * sin(PI * dreh) : 0);
      if (v > 0.24) Q[j] = v < 0.8 ? q : 1;
      drueck(q);
    } else {
      // along the fence; the offcut stays free on the other side of the blade
      const A = 0.2 + laengs,
        E = -0.14 - laengs,
        y = v < 0.24 ? A : mix(A, E, clamp((v - 0.24) / 0.62, 0, 1)),
        q = clamp((zahn * 0.6 - (y - laengs)) / (2 * laengs), 0, 1);
      o.zaun = mix(j ? e - 2 * vor : e - 2 * quer, e - 2 * quer, dreh);
      o.p[1] = j ? mix(-0.14 - quer, y, dreh) : y;
      o.p[2] = KS.z + (j ? 0.12 * sin(PI * dreh) : 0);
      if (v > 0.24) Q[j] = q;
      drueck(q);
    }
    function drueck(q) {
      const drin = q > 0.001 && q < 0.999;
      o.motor.last = drin ? 0.6 : 0.05;
      o.motor.v = drin ? 700 : 0;
      o.span = drin ? [0, 0.05, KS.z + 0.03] : null;
      o.hand = !lade;
      o.u = 0.5;
    }
  }
  function tisch(B, s, u, o) {
    const Z = o.zeug,
      h = B.h / 1000,
      F = o.form;
    o.spitzen = !!s.spitzen;
    if (s.id === 'fase') {
      Z.art = 'fraese';
      const k = lauf(u, 0.12, 0.88),
        p = o.W ? o.W.ort('fase', k) : [0, 0, 0, 1],
        a = o.W ? o.W.ort('fase', 0) : p;
      // (the bearing below the cutter runs on the side: its axis stands so far outside)
      const R = 6;
      if (
        zeugWeg(B, Z, u, [0, 0.12, 0.9, 1], [a[0] + a[2] * R, a[1] + a[3] * R], [a[0] + a[2] * R, a[1] + a[3] * R], h)
      ) {
        Z.x = p[0] + p[2] * R;
        Z.y = p[1] + p[3] * R;
        Z.z = h;
      }
      // (V34: its base is square: he keeps the cord behind it instead of turning with the edge)
      Z.dreh = 0.32 * sin(2 * PI * k);
      F.fase = k;
      Z.an = teil(u, 0.06, 0.1) - teil(u, 0.9, 0.94);
      const da = k > 0 && k < 1;
      o.span = da ? [p[0] / 1000, p[1] / 1000, h] : null;
      Object.assign(o.motor, { rpm: 22000 * Z.an, last: da ? 0.35 : 0, v: 0 });
    } else if (s.id === 'rille') {
      const r = s.rahmen,
        // [the template comes, lies], [the tool comes], round, [it goes], the template goes
        T = r ? [0, 0.13, 0.15, 0.24, 0.84, 0.92, 0.9, 1] : [0, 0.12, 0.29, 0.37, 0.84, 0.91, 0.91, 1],
        her = teil(u, T[0], T[1]),
        ab = teil(u, T[6], T[7]),
        k = lauf(u, T[3], T[4]),
        weg = 1 - her + ab;
      const Q = (o.schablone = { x: 0, y: 0, z: 0, az: 0, zu: 0 });
      Q.z = h + 0.34 * weg;
      Q.y = -0.42 * weg;
      if (!r) {
        // laid down, then pushed until it is even all round, then held
        const n = 1 - teil(u, 0.13, 0.22);
        Q.x = 0.009 * n;
        Q.y += 0.006 * n;
        Q.az = 0.035 * n;
        Q.zu = teil(u, 0.21, 0.29) - teil(u, 0.88, 0.92);
      }
      Z.art = 'fraese';
      Z.kehl = true;
      const p = o.W ? o.W.ort('rille', k) : [0, 0, 0, 1],
        a = o.W ? o.W.ort('rille', 0) : p,
        oben = h + 0.012;
      if (zeugWeg(B, Z, u, [T[2], T[3], T[4] + 0.01, T[5]], a, a, oben)) {
        Z.x = p[0];
        Z.y = p[1];
        Z.z = oben;
      }
      Z.dreh = -0.3 * sin(2 * PI * k);
      F.rille = k;
      Z.an = teil(u, T[2] + 0.04, T[3]) - teil(u, T[4], T[4] + 0.04);
      const da = k > 0 && k < 1;
      o.span = da ? [p[0] / 1000, p[1] / 1000, h + 0.012] : null;
      Object.assign(o.motor, { rpm: 22000 * Z.an, last: da ? 0.45 : 0, v: 0 });
    } else if (s.id === 'wasser') {
      Z.art = 'schwamm';
      const Q = wasserbahn(B),
        k = lauf(u, 0.1, 0.9),
        a = Q.P[0],
        e = Q.P[Q.P.length - 1];
      if (zeugWeg(B, Z, u, [0, 0.1, 0.9, 1], a, e, h)) {
        [Z.x, Z.y] = auf(Q, k);
        Z.z = h;
      }
      Object.assign(o.haut, { a: s.fein ? 'k150' : 'k120', b: 'nass', art: 'bahn', k, m: 1, bahn: Q });
      o.nass = k;
    } else if (s.id === 'trocken') {
      Object.assign(o.haut, { a: 'nass', b: 'rau', art: 'alles', k: 1, m: teil(u, 0.08, 0.92) });
      o.nass = 1 - teil(u, 0.05, 0.7);
    } else {
      // the random orbit sander: over the face in lanes, then its edges
      Z.art = 'schleifer';
      const Q = schleifbahn(B),
        erst = s.id === 'g120',
        T = !erst ? [0, 0, 1, 1] : s.rand ? [0.1, 0.1, 0.1, 0.9] : [0.08, 0.08, 0.7, 0.92], // … the face from, to; the edges until
        k = s.rand ? 1 : lauf(u, T[1], T[2]),
        r = erst ? lauf(u, s.rand ? T[2] : T[2] + 0.03, T[3]) : 0,
        ecke = !s.rand && Q.P[Q.P.length - 1][0] < 0 ? 1 : 0, // (where the lanes end the edges begin)
        aussen = (p, w) => [p[0] + p[2] * 26 * w, p[1] + p[3] * 26 * w],
        a = s.rand ? aussen(rand(B, 0, ecke), 1) : Q.P[0],
        e = erst ? aussen(rand(B, 1, ecke), 1) : Q.P[Q.P.length - 1];
      if (!erst || zeugWeg(B, Z, u, [0, T[0], T[3], 1], a, e, h)) {
        if (k < 1) {
          [Z.x, Z.y] = auf(Q, k);
          Z.z = h;
        } else {
          // along the chamfer, the disc leaning outwards; from the last lane it slides over to the corner
          const p = rand(B, r, ecke),
            w = s.rand ? 1 : teil(u, T[2], T[2] + 0.03),
            l = Q.P[Q.P.length - 1],
            q = aussen(p, 1);
          Z.neig = [p[2] * 0.62 * w, p[3] * 0.62 * w];
          Z.x = s.rand ? q[0] : mix(l[0], q[0], w);
          Z.y = s.rand ? q[1] : mix(l[1], q[1], w);
          Z.z = h - 0.004 * w;
        }
      }
      Z.an = erst ? teil(u, 0.04, 0.09) - teil(u, T[3], T[3] + 0.04) : 1;
      // (V34: its tail with hose and cord looks towards the vacuum behind the bench, away from him)
      Z.dreh = 0.62 * Math.atan2(SAUGER[0] - Z.x, SAUGER[1] + Z.y);
      const w = { g120: ['trommel', 'k120'], k150: ['rau', 'k150'], k240: ['k150', 'k240'], k320: ['k240', 'fein'] }[
        s.id
      ];
      Object.assign(o.haut, {
        a: s.rand ? (s.fein ? 'k150' : 'k120') : s.fein ? 'rau' : w[0],
        b: s.letzt ? 'fein' : w[1],
        art: 'bahn',
        k,
        m: 1,
        bahn: Q,
      });
      Object.assign(o.motor, { rpm: 9500 * Z.an, last: 0.16 * Z.an, v: 0, sauger: Z.an > 0.5 });
    }
  }
  // three lanes a side, back through the air
  function hobel(u, L, t, o) {
    const seite = u < 0.5 ? 0 : 1,
      v = clamp(seite ? (u - 0.6) / 0.31 : (u - 0.12) / 0.33, 0, 1),
      n = 3,
      i = min(n - 1, Math.floor(v * n)),
      q = v * n - i,
      hin = lauf(q, 0.04, 0.72),
      her = teil(q, 0.74, 1),
      y = k => (k - (n - 1) / 2) * (t - 0.09) * 0.5;
    o.phi = teil(u, 0, 0.09) - 2 * teil(u, 0.47, 0.58) + teil(u, 0.93, 1);
    o.x = mix(mix(L / 2 + 0.12, -L / 2 - 0.14, hin), L / 2 + 0.12, i === n - 1 ? 0 : her);
    o.y = mix(y(i), y(min(n - 1, i + 1)), her);
    if (u > 0.45 && u < 0.6) {
      // (while the block is rolled over he takes it back to the other end)
      const k = teil(u, 0.46, 0.59);
      o.x = mix(-L / 2 - 0.14, L / 2 + 0.12, k);
      o.y = mix(y(n - 1), y(0), k);
    }
    o.hoch = 0.09 * sin(PI * her) + 0.16 * (1 - teil(u, 0.09, 0.12) + teil(u, 0.45, 0.48) - teil(u, 0.57, 0.6) + teil(u, 0.91, 0.94)); // prettier-ignore
    o.da = u > 0.05 && u < 0.97;
    o.an = o.da && o.hoch < 0.002 && o.x < L / 2 && o.x > -L / 2 && hin < 1;
    return o;
  }
  const leer = () => ({ wo: '', p: [0, 0, 0], az: 0, roll: 0, form: {}, haut: {}, zeug: {}, motor: {} });
  function bild(B, s, u, o = leer()) {
    const R = FBRETT.roh(B);
    o.wo = s.wo;
    o.p[0] = o.p[1] = o.p[2] = 0;
    o.az = o.roll = o.kipp = o.nass = 0;
    o.hoch = KS.hoch;
    o.lade = o.zaun = o.schablone = o.span = o.reihe = null;
    o.hand = o.spitzen = false;
    o.wer = -1;
    o.zur = 1;
    o.u = 0.5;
    form(B, s.id, o.form, s.glatt, s.kantig);
    Object.assign(o.haut, { a: HAUT[s.id] || 'band', b: '', art: 'alles', k: 0, m: 0, bahn: null, fleck: false });
    if (s.eben) o.haut.a = 'k120';
    // (V50: trimmed while it is still as the band left it)
    if (s.roh) {
      o.form.dick = R.h;
      o.haut.a = 'band';
    }
    Object.assign(o.zeug, { art: '', kehl: false, x: 0, y: 0, z: 0, dreh: 0, neig: null, an: 0 });
    Object.assign(o.motor, { rpm: 0, last: 0, v: 0, sauger: false });
    if (s.wo === 'trommel') trommel(B, R, s, u, o);
    else if (s.wo === 'saege') saege(B, s, u, o);
    else tisch(B, s, u, o);
    return o;
  }
  return {
    schritte,
    bild,
    leer,
    hobel,
    bahn,
    auf,
    rand,
    schleifbahn,
    wasserbahn,
    eben,
    glattNach,
    neben,
    TR,
    KS,
    TELLER,
    SCHWAMM,
  };
})();
if (typeof window !== 'undefined') window.FHANDW = FHANDW;
