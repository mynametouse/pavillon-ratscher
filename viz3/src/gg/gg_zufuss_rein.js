// ===================== V65 zu Fuß 1: moving things while one stands in the garden – the rules, pure (GGFUSSREIN) =====================
// Falko, 30.12.2026: „Ich finde dieses Anfassen auf dem First-Person-View etwas schwierig zu steuern und auch ein bisschen unklar mit den Worten … auch die Steuerung
// dabei irgendwas umzustellen ist ein bisschen unpraktisch“. What gg/gg_zufuss.js decides without the picture (viz3/test/unit/zufuss.test.mjs):
//   art(f), wort(art)            what kind of thing it is for the hand, and what happens to it, in one word: umstellen, umpflanzen, versetzen, Form ändern
//   sicht(o, d, P)               how a thing looks from the eye: how far the crosshair is beside it (degrees; 0: on it), where its middle is, how large it looks
//   band(o, d, F, …)             how far away the look meets a hedge, a fence, a wall – its gaps are no gaps for the eye
//   ring(), krone(o, d, K)       seven looks close together: where outlines overlap the shapes themselves say what one sees
//   waehle(K, war)               which of the things in view is meant: what the eye rests on – not what lies a little nearer, nor the bed behind the bench
//   ruht(R, …), angebot(A, …)    nothing offers itself while one walks or lets the eye wander; a third of a second on a thing, a second on what lies
//   mass(gross), weite(H, …)     how far away a thing is held: never under one's feet, never farther than some nine metres; looking up it stays where it was
//   los(h, …), folge(v, …)       it stays where it stood until one looks elsewhere or walks, then it closes up to the look, softly
//   ringe(r), platz(…)           a thing that stands wrong settles at the nearest right place, at the latest on the way to oneself
//   grund(text), dort(grund)     why it does not fit, in one short sentence; what is there where one looks, when it stands beside it
// Angles in degrees, compass as everywhere here: 0 north, 90 east; site coordinates in metres, z up.
export const GGFUSSREIN = (() => {
  const G = 180 / Math.PI,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    dreh = (a, b) => ((((b - a) % 360) + 540) % 360) - 180,
    norm = a => ((a % 360) + 360) % 360;

  // ---------------- words ----------------
  // f: { pflanze, liegt (an area), linie (a hedge, a fence, a wall), haus (one can go in, or has walls), fest }
  const art = f => (f.pflanze ? 'pflanze' : f.linie || f.liegt ? 'form' : f.haus ? 'haus' : 'ding');
  const WORT = { ding: 'umstellen', pflanze: 'umpflanzen', haus: 'versetzen', form: 'Form ändern' };
  const wort = a => WORT[a] || WORT.ding;
  // the adviser's sentence as one says it standing there: „1,20 m zu nah …“, „steht im Beet“ – short, no thing's name in front, no second half
  function grund(text) {
    let t = String(text || '')
      .replace(/\.$/, '')
      .replace(/ – .*$/, '')
      .trim();
    // (a chair that goes along with its table)
    const s = /^ein Stuhl: (.*)$/.exec(t);
    if (s) {
      const g = grund(s[1]);
      if (/^kein Platz: /.test(g)) return 'kein Platz für einen Stuhl: ' + g.slice(12);
      return /^steht /.test(g) ? 'ein Stuhl ' + g : 'ein Stuhl: ' + g;
    }
    const m = /^(?:überschneidet sich|überschneiden sich) mit (.+)$/.exec(t);
    if (m) t = 'kein Platz: ' + m[1];
    else if (/nicht ganz auf dem Grundstück|außerhalb des Grundstücks|über die Grenze/.test(t))
      t = 'steht über der Grenze';
    else if (/^nur [\d,]+ m von der Grenze/.test(t))
      t = zuNah(+/([\d,]+)/.exec(t)[1].replace(',', '.'), 3, 'an der Grenze');
    else if (/[\d,]+ m vom Bach/.test(t)) t = zuNah(+/([\d,]+)/.exec(t)[1].replace(',', '.'), 5, 'am Bach');
    else if (/steht auf dem Weg|^auf dem Weg/.test(t)) t = 'steht auf dem Weg';
    else if (/ein Baum|Bäume/.test(t) && /Grundriss/.test(t)) t = 'hier steht ein Baum';
    else if (/steht im Grundriss/.test(t)) t = 'hier steht ' + t.replace(/ steht im Grundriss.*$/, '');
    return t || 'hier geht es nicht';
  }
  // „30 cm zu nah am Haus“: is metres away, soll is what it should be
  function zuNah(ist, soll, woran) {
    const cm = Math.max(1, Math.ceil((soll - ist) * 10 - 1e-6)) * 10;
    return (cm < 100 ? cm + ' cm' : (cm / 100).toFixed(1).replace('.', ',') + ' m') + ' zu nah ' + woran;
  }

  // ---------------- what the eye rests on ----------------
  // the hull of points in the plane, counter-clockwise (Andrew's chain)
  function huelle(P) {
    const L = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (L.length < 3) return L;
    const kreuz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
      halb = Q => {
        const H = [];
        for (const p of Q) {
          while (H.length > 1 && kreuz(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop();
          H.push(p);
        }
        H.pop();
        return H;
      };
    return halb(L).concat(halb(L.reverse()));
  }
  // how far the origin is from a hull (0: inside)
  function daneben(H) {
    if (!H.length) return Infinity;
    let innen = H.length > 2,
      best = Infinity;
    for (let i = 0; i < H.length; i++) {
      const a = H[i],
        b = H[(i + 1) % H.length],
        ex = b[0] - a[0],
        ey = b[1] - a[1],
        t = klemm(-(a[0] * ex + a[1] * ey) / (ex * ex + ey * ey || 1), 0, 1);
      if (ex * -a[1] - ey * -a[0] < 0) innen = false;
      best = Math.min(best, Math.hypot(a[0] + t * ex, a[1] + t * ey));
    }
    return innen ? 0 : best;
  }
  // o: the eye, d: the look (unit), P: the corners of what stands there [[x, y, z]] → { neben: degrees beside it (0: on it), mitte: where its middle lies from the
  // crosshair, r: half its size in the picture, H } or null (behind one)
  function sicht(o, d, P) {
    const h = Math.hypot(d[0], d[1]) || 1e-6,
      re = [d[1] / h, -d[0] / h, 0],
      ob = [-d[2] * (d[0] / h), -d[2] * (d[1] / h), h],
      Q = [];
    let vorn = 0;
    for (const p of P) {
      const v = [p[0] - o[0], p[1] - o[1], p[2] - o[2]],
        f = v[0] * d[0] + v[1] * d[1] + v[2] * d[2],
        x = v[0] * re[0] + v[1] * re[1],
        y = v[0] * ob[0] + v[1] * ob[1] + v[2] * ob[2];
      if (f > 0.05) vorn++;
      Q.push([Math.atan2(x, Math.max(f, 0.05)) * G, Math.atan2(y, Math.max(f, 0.05)) * G]);
    }
    if (!vorn) return null;
    const H = huelle(Q),
      xs = Q.map(q => q[0]),
      ys = Q.map(q => q[1]),
      a = Math.min(...xs),
      b = Math.max(...xs),
      c = Math.min(...ys),
      e = Math.max(...ys);
    return { neben: daneben(H), mitte: [(a + b) / 2, (c + e) / 2], r: Math.max(0.3, Math.min(b - a, e - c) / 2), H };
  }
  // a picket fence is half gaps, a hedge has holes, and the eye means them all the same: what stands along a line is met where the look crosses its outline F (site
  // coordinates) below its height. boden(x, y): the ground there, ab: from where on one looks (over the figure's shoulder: from the figure on) → how far away it is met, or 0
  function band(o, d, F, { boden = () => 0, hoch = 1, ab = 0, weit = 9, rand = 0.12 } = {}) {
    const flach = Math.max(0.05, Math.hypot(d[0], d[1]));
    let t = Math.max(0.15, ab);
    for (let i = 0; i < 80 && t < weit; i++) {
      const p = [o[0] + d[0] * t, o[1] + d[1] * t],
        z = o[2] + d[2] * t - boden(p[0], p[1]),
        a = abstand(p, F);
      if (z < -0.05) return 0;
      if (a <= rand && z <= hoch) return t;
      t += Math.max(0.06, (a - rand / 2) / flach);
    }
    return 0;
  }
  // how far a point is from an outline (0: in it)
  function abstand(p, F) {
    let innen = false,
      best = Infinity;
    for (let i = 0, j = F.length - 1; i < F.length; j = i++) {
      const a = F[j],
        b = F[i],
        ex = b[0] - a[0],
        ey = b[1] - a[1],
        t = klemm(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1);
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((a[0] - b[0]) * (p[1] - b[1])) / (a[1] - b[1]) + b[0]) innen = !innen;
      best = Math.min(best, Math.hypot(a[0] + t * ex - p[0], a[1] + t * ey - p[1]));
    }
    return innen ? 0 : best;
  }
  // seven looks close together, the crosshair and half a degree round it: [to the right, up, how much it counts] (weit: a finger covers more than a crosshair)
  const ring = (weit = 0.0105) =>
    [[0, 0, 0.28]].concat(
      [0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * 1.0472) * weit, Math.cos(i * 1.0472) * weit, 0.12])
    );
  // how far away a ray meets a crown (its middle, how wide, how high above and below) – or Infinity, also for whoever stands in it
  function krone(o, d, K) {
    const s = [1 / K[3], 1 / K[3], 1 / Math.max(0.05, K[4])],
      q = [0, 1, 2].map(i => (o[i] - K[i]) * s[i]),
      v = d.map((c, i) => c * s[i]),
      a = v[0] * v[0] + v[1] * v[1] + v[2] * v[2],
      b = q[0] * v[0] + q[1] * v[1] + q[2] * v[2],
      c = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - 1,
      x = b * b - a * c;
    return c > 0 && x > 0 && b < 0 ? (-b - Math.sqrt(x)) / a : Infinity;
  }
  // the cone round the crosshair: something that looks small is found up to four and a half degrees beside it, something large must be looked at
  const kegel = r => klemm(5 - r * 0.55, 0.8, 4.5);
  // K: [{ id…, liegt, d: metres from one's feet, gross: its longest side, s: sicht(…) }] → its index or −1. war: the index offered now (it keeps a small lead)
  // weit: how far one sees them (6 m, more for what is large)
  // blick: where outlines overlap, how much of what lies round the crosshair is this thing (0 … 1, RING) – that says more than any outline
  // (the weights: from 1500 looks into four crowded corners of a garden, from 1.5 to 5 m, the hand a degree off: 96 of 100 find what they mean at once)
  const SEHEN = 1.5;
  function note(k, war, weit) {
    if (!k.s || k.liegt || k.d > weit + Math.min(4, k.gross * 0.6)) return Infinity;
    if (k.s.neben > (k.nurDrauf ? 0 : kegel(k.s.r))) return Infinity;
    const mitte = Math.hypot(k.s.mitte[0], k.s.mitte[1]) / Math.max(1.5, k.s.r);
    return k.s.neben * 0.9 + 5 * Math.min(1.4, mitte) + 0.2 * k.d + (k.schwer || 0) - (war ? 0.9 : 0);
  }
  // the ones whose shapes have to be asked at all: under the crosshair, and near enough to the first that it could change who is meant
  function knapp(K, { war = -1, weit = 6 } = {}) {
    const N = K.map((k, i) => note(k, i === war, weit)),
      best = Math.min(...N);
    return best < Infinity ? K.filter((k, i) => N[i] <= best + SEHEN && k.s.neben < 0.8) : [];
  }
  function waehle(K, { war = -1, weit = 6, tief = -90 } = {}) {
    let best = -1,
      bs = Infinity;
    K.forEach((k, i) => {
      const s = note(k, i === war, weit) - SEHEN * (k.blick || 0);
      if (s < bs) [best, bs] = [i, s];
    });
    if (best >= 0) return best;
    // what lies on the ground: only looked down at, only close by, only when nothing stands there (a hedge, a fence: looked at). The smaller one of two that lie on each other
    K.forEach((k, i) => {
      if (!k.s || !k.liegt || k.s.neben > 0 || k.bei > 5.5 || (tief > -16 && !k.linie) || tief >= 0) return;
      const s = (k.linie ? -100 : 0) + k.gross - (i === war ? 0.5 : 0);
      if (s < bs) [best, bs] = [i, s];
    });
    return best;
  }

  // ---------------- when it offers itself ----------------
  // R: { r: how long hand and feet have been at rest } · v: metres a second one walks, w: degrees a second the look turns · → the same, a moment later
  // (a look that follows a thing's edge is no wandering eye: up to 24° a second)
  function ruht(R, { v = 0, w = 0, dt = 0.1 } = {}) {
    const still = v < 0.45 && w < 24;
    return { r: still ? (R ? R.r : 0) + dt : 0, still };
  }
  const NACH = 0.33, // s on a thing that stands
    NACHLIEGT = 1; // … on what lies
  // A: { k: what the eye is on, t: for how long, da: what is offered } · k: what is under it now ('' none), nach: how long it wants to be looked at, still: hand and
  // feet rest, schon: how long they had rested when it was first looked for → the same a moment later. What is offered goes at once when one looks at something else, and after a fifth of a second when one walks off
  function angebot(A, { k = '', nach = NACH, still = true, dt = 0.1, schon = 0 } = {}) {
    A = A || { k: '', t: 0, da: '', weg: 0 };
    if (!still) {
      const weg = A.weg + dt;
      return { k: '', t: 0, da: weg > 0.2 ? '' : A.da, weg };
    }
    const t = k && k === A.k ? A.t + dt : k && !A.k ? schon : 0,
      da = k && k === A.da ? k : k && t >= nach - 1e-6 ? k : '';
    return { k, t, da, weg: 0 };
  }

  // ---------------- in the hand ----------------
  // the nearest and the farthest a thing is held: half its size and a metre, some nine metres (a house: as far as it needs)
  function mass(halb) {
    const nah = Math.max(1.25, halb + 1);
    return { nah, fern: Math.max(9.5, nah + 4) };
  }
  // H: { d: metres away now, dr: where it was last held for a moment, t } · hit: how far away the look meets the ground (null: the sky), M: mass(…) · → the same
  // a moment later. Looking up over the horizon it stays where it was held; a quick look up does not carry it to the far end first
  function weite(H, hit, M, dt = 0.016) {
    const im = hit != null && hit <= M.fern * 1.6,
      d = im ? klemm(hit, M.nah, M.fern) : H.dr;
    let { dr, t } = H;
    if (im && Math.abs(d - H.d) < 0.35) {
      t += dt;
      if (t > 0.18) dr = d;
    } else t = 0;
    return { d, dr, t };
  }
  // has one looked elsewhere, or walked, since it was taken (or pushed with the arrows: fest)? A trembling hand is no look
  function los(h, { yaw, pitch, x, y }, fest = false) {
    const w = Math.hypot(dreh(h.yaw, yaw) * Math.cos((pitch * Math.PI) / 180), pitch - h.pitch),
      g = Math.hypot(x - h.x, y - h.y);
    return fest ? w > 7 || g > 0.7 : w > 1.1 || g > 0.12;
  }
  // what is left of the way between the thing and the look (v: [degrees, metres]) after the look has turned by w degrees and one has walked g metres: it closes up
  // as one moves, and never by itself – a hand at rest leaves it where it is
  function folge(v, w, g) {
    const k = Math.exp(-(Math.min(60, w) / 8 + g / 0.7));
    return [Math.abs(v[0] * k) < 0.05 ? 0 : v[0] * k, Math.abs(v[1] * k) < 0.01 ? 0 : v[1] * k];
  }
  // from a to b as one sees it: most of the way in t seconds, whatever the frame rate
  const weich = (a, b, dt, t = 0.07) => a + (b - a) * (1 - Math.exp(-dt / t));
  const weichAz = (a, b, dt, t = 0.07) => norm(a + dreh(a, b) * (1 - Math.exp(-dt / t)));
  // one press of an arrow key: ten centimetres along that axis of the garden which lies nearest to where it points in the picture (achse: the garden's own north)
  function schub(taste, yaw, achse = 0, m = 0.1) {
    const k = { arrowup: 0, arrowright: 90, arrowdown: 180, arrowleft: 270 }[String(taste).toLowerCase()];
    if (k === undefined) return null;
    const a = (Math.round((yaw + k - achse) / 90) * 90 + achse) / G,
      r = v => Math.round(v * m * 1e4) / 1e4;
    return [r(Math.sin(a)), r(Math.cos(a))];
  }

  // ---------------- it settles ----------------
  // places round the one asked for, the nearest first: [dx, dy] up to r metres
  const RINGE = new Map();
  function ringe(r = 1) {
    if (RINGE.has(r)) return RINGE.get(r);
    const L = [];
    for (let d = 0.1; d <= r + 1e-6; d += d < 0.39 ? 0.1 : d < 0.99 ? 0.2 : 0.3)
      for (let i = 0, n = d < 0.25 ? 8 : 16; i < n; i++)
        L.push([d * Math.sin((i / n) * 2 * Math.PI), d * Math.cos((i / n) * 2 * Math.PI)]);
    RINGE.set(r, L);
    return L;
  }
  // The place a thing gets when it is wanted at w = [x, y]: there, when it fits (passt(x, y) → { lv: 0 … 2, text, k }; 2: no); else the nearest place around that
  // does (a little rather on this side of what is in the way than behind it); else as far along the look as it goes; only then there, in red.
  // r: how far around · ich: [x, y, nah] who carries it, and how near to him it may come · war: the place it settled at last (tried first: it does not jump from side
  // to side) · zeit: () → false when there is no more time in this frame: then { offen: true, vorerst: a place already, or null } and one asks again with the same S.
  // S: {} for each new place wanted; S.hier: how it is there
  function platz(w, passt, S, { war = null, r = 1, ich = null, zeit = () => true } = {}) {
    const ort = (x, y, a, d) => ({ x, y, lv: a.lv, text: '', k: '', weg: d });
    if (!S.hier) {
      S.hier = passt(w[0], w[1]);
      S.i = 0;
      if (S.hier.lv < 2) S.fertig = { x: w[0], y: w[1], lv: S.hier.lv, text: S.hier.text, k: S.hier.k, weg: 0 };
      else {
        const d = war ? Math.hypot(war[0] - w[0], war[1] - w[1]) : Infinity;
        if (d <= r) {
          const a = passt(war[0], war[1]);
          if (a.lv < 2) S.vor = ort(war[0], war[1], a, d);
        }
        // the way towards oneself
        const D = ich ? Math.hypot(ich[0] - w[0], ich[1] - w[1]) : 0;
        S.weg = ich && D > ich[2] ? { d: 0, bis: D - ich[2], e: [(ich[0] - w[0]) / D, (ich[1] - w[1]) / D] } : null;
        const e = S.weg ? S.weg.e : [0, 0];
        // (what is farther away than wanted costs twice as much)
        S.R = ringe(r)
          .map(([x, y]) => ({
            x,
            y,
            d: Math.hypot(x, y),
            c: Math.hypot(x, y) + Math.max(0, -(x * e[0] + y * e[1])),
          }))
          .sort((a, b) => a.c - b.c);
      }
    }
    if (S.fertig) return S.fertig;
    // first along the look, in larger steps, then between the last one that did not fit and the first that did: so there is a place at once
    const W = S.weg;
    while (W && !W.da && W.d < W.bis) {
      if (!zeit()) return { offen: true, vorerst: null };
      const d = Math.min(W.bis, W.d + (W.d < 1 ? 0.35 : 0.6)),
        a = passt(w[0] + W.e[0] * d, w[1] + W.e[1] * d);
      if (a.lv < 2) W.da = { o: ort(w[0] + W.e[0] * d, w[1] + W.e[1] * d, a, d), von: W.d, n: 0 };
      W.d = d;
    }
    while (W && W.da && W.da.n < 3) {
      if (!zeit()) return { offen: true, vorerst: W.da.o };
      const d = (W.da.von + W.da.o.weg) / 2,
        a = passt(w[0] + W.e[0] * d, w[1] + W.e[1] * d);
      if (a.lv < 2) W.da.o = ort(w[0] + W.e[0] * d, w[1] + W.e[1] * d, a, d);
      else W.da.von = d;
      W.da.n++;
    }
    const weg = W && W.da ? W.da.o : null;
    for (; S.i < S.R.length; S.i++) {
      const q = S.R[S.i];
      // (the place of a moment ago is as good: it stays there until another one is clearly nearer)
      if (S.vor && S.vor.weg <= q.c + 0.12) break;
      if (weg && weg.weg <= q.c) break;
      if (!zeit()) return { offen: true, vorerst: S.vor || weg };
      const a = passt(w[0] + q.x, w[1] + q.y);
      if (a.lv < 2) return (S.fertig = ort(w[0] + q.x, w[1] + q.y, a, q.d));
    }
    const gut = S.vor && (!weg || S.vor.weg <= weg.weg + 0.12) ? S.vor : weg;
    return (S.fertig = gut || { x: w[0], y: w[1], lv: 2, text: S.hier.text, k: S.hier.k, weg: 0 });
  }
  // it stands beside the place one looks at: what is there (g: the short sentence of grund())
  function dort(g) {
    // (the table stands beside it because of a chair: what is there is the same)
    g = g.replace(/^kein Platz für einen Stuhl: /, 'kein Platz: ').replace(/^ein Stuhl:? /, '');
    const m = /^kein Platz: (.+)$/.exec(g) || [],
      s = /^hier steht (.+)$/.exec(g) || [];
    if (m[1]) return 'Da steht schon: ' + m[1];
    if (s[1]) return 'Da steht ' + s[1];
    if (/ zu nah /.test(g)) return 'Da ist es ' + g;
    return DORT[g] || 'Da geht es nicht';
  }
  const DORT = {
    'steht über der Grenze': 'Da ist die Grenze',
    'steht auf dem Weg': 'Da ist der Weg',
    'steht im Beet': 'Da ist ein Beet',
    'steht im Wasser': 'Da ist Wasser',
  };

  // ---------------- a table and its chairs ----------------
  // t: { x, y, hx, hy } the table, L: [{ id, x, y, sitz, hx, hy, auf }] what stands around it → the ids that go along: seats at its edge (a chair that is pushed back
  // still belongs to it) and what stands on it (auf)
  function gedeck(t, L) {
    const R = Math.max(t.hx, t.hy);
    return L.filter(q => {
      const d = Math.hypot(q.x - t.x, q.y - t.y);
      return q.auf ? d < R + 0.1 : q.sitz && d - Math.min(q.hx, q.hy) < R + 0.75;
    }).map(q => q.id);
  }
  const ZAHL = ['', 'einem', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];
  const mitStuehlen = (name, n) => (n ? `${name} mit ${ZAHL[n] || n} ${n === 1 ? 'Stuhl' : 'Stühlen'}` : name);

  return {
    art,
    wort,
    grund,
    zuNah,
    huelle,
    daneben,
    sicht,
    band,
    abstand,
    ring,
    krone,
    kegel,
    knapp,
    waehle,
    ruht,
    angebot,
    mass,
    weite,
    los,
    folge,
    weich,
    weichAz,
    schub,
    ringe,
    platz,
    dort,
    gedeck,
    mitStuehlen,
    dreh,
    norm,
    NACH,
    NACHLIEGT,
  };
})();
if (typeof window !== 'undefined') window.GGFUSSREIN = GGFUSSREIN;
