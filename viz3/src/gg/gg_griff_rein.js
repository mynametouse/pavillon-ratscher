// ===================== feat/garten-griff 1: the maths of touching things in the garden mode – pure (GGGRIFFREIN) =====================
// What gg/gg_geist.js and gg_griff.js calculate without the 3D scene or the page, so that it runs in node
// (viz3/test/unit/garten_griff.test.mjs): where a ray meets the ground, where the preview stands on foot and how it is turned, what the
// adviser says about one candidate at one place, staking out lines and areas, what a ray picks, the quick bar's list, and how shapes on
// the ground are drawn into the picture. Site coordinates: metres, x east, y north, z up; az = compass direction of a thing's local x
// axis, its front looks to az − 90° (gbau/gb_regeln.js frontDeg). The scene's axes (three): X = x, Y = z, Z = −y.
import { LATE } from '../core/late.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
export const GGGRIFFREIN = (() => {
  const rad = d => (d * Math.PI) / 180;
  const norm = d => ((d % 360) + 360) % 360;
  const r1 = v => Math.round(v * 10) / 10;
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  // lage: the heading of the garden's own „up“ (gg/gg_griff.js sets it; 0: the compass) – steps of degrees run from there
  let achse = 0;
  const stufeAz = (az, step) =>
    norm(
      achse ? Math.round((Math.round((az - achse) / step) * step + achse) * 1e4) / 1e4 : Math.round(az / step) * step
    );
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  // 3680 → „3.680 €“ (tens; the dot as everywhere in the garden)
  const eur = v => String(Math.round(v / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '\u00a0€';
  const gleich = (a, b) => !!a && !!b && a.art === b.art && String(a.id) === String(b.id);

  // ---------------- rays and the ground ----------------
  // where a ray from o = [x, y, z] along d meets the ground (ground(x, y) → z): [x, y, z, t] or null (the sky, or the eye below the ground)
  function bodenpunkt(o, d, ground, { max = 160, st = 0.35 } = {}) {
    const L = Math.hypot(d[0], d[1], d[2]);
    if (!(L > 0)) return null;
    const u = [d[0] / L, d[1] / L, d[2] / L],
      g = (x, y) => {
        const z = ground(x, y);
        return Number.isFinite(z) ? z : 0;
      },
      f = t => o[2] + u[2] * t - g(o[0] + u[0] * t, o[1] + u[1] * t);
    if (!(f(0) > 0)) return null;
    let t0 = 0;
    while (t0 < max) {
      // steps grow with the distance: a third of a metre near, a few metres far away
      const t1 = Math.min(max, t0 + Math.max(st, t0 * 0.04));
      if (!(f(t1) > 0)) {
        let a = t0,
          b = t1;
        for (let i = 0; i < 16; i++) {
          const m = (a + b) / 2;
          if (f(m) > 0) a = m;
          else b = m;
        }
        const t = (a + b) / 2,
          x = o[0] + u[0] * t,
          y = o[1] + u[1] * t;
        return [x, y, g(x, y), t];
      }
      t0 = t1;
    }
    return null;
  }
  // where a ray meets the level plane at height z: [x, y, t] or null (parallel, behind the eye, farther than max)
  function ebene(o, d, z, max = 600) {
    if (Math.abs(d[2]) < 1e-9) return null;
    const t = (z - o[2]) / d[2];
    if (!(t > 0) || t * Math.hypot(d[0], d[1], d[2]) > max) return null;
    return [o[0] + d[0] * t, o[1] + d[1] * t, t];
  }
  // where the preview stands on foot: where the crosshair meets the ground (hit, from bodenpunkt), but not nearer than min and not farther
  // than max from the walker w = [x, y]; nearer or without a point (the sky) it stands ahead (dir = the look's direction on the ground)
  function ziel(w, hit, dir, { min = 2, max = 14 } = {}) {
    let dx = dir[0],
      dy = dir[1],
      d = hit ? min : max;
    if (hit) {
      const hx = hit[0] - w[0],
        hy = hit[1] - w[1],
        hd = Math.hypot(hx, hy);
      if (hd >= min) {
        dx = hx;
        dy = hy;
        d = Math.min(max, hd);
      }
    }
    const L = Math.hypot(dx, dy) || 1;
    return { x: w[0] + (dx / L) * d, y: w[1] + (dy / L) * d, d };
  }
  // the az with which a thing at p shows its front to the walker at w, in steps (15°: clean compass directions)
  function azZumGeher(w, p, step = 15) {
    const front = (Math.atan2(w[0] - p[0], w[1] - p[1]) * 180) / Math.PI,
      az = front + 90;
    return step > 0 ? stufeAz(az, step) : norm(az);
  }
  const drehe = (az, n, step = 15) => norm(az + n * step);
  // the az whose front looks from the pivot c to the point gp (the ring's knob dragged): steps of 15°, free (whole degrees) with Shift
  function azAus(c, gp, frei) {
    const az = (Math.atan2(gp[0] - c[0], gp[1] - c[1]) * 180) / Math.PI + 90,
      step = frei ? 1 : 15;
    return stufeAz(az, step);
  }

  // ---------------- what the adviser says about one thing at one place ----------------
  // the adviser's sentence without the thing's name in front and without the full stop
  function kurz(text, name) {
    let t = String(text || '')
      .trim()
      .replace(/\.$/, '');
    if (name)
      for (const pre of [`„${name}“: `, `${name}: `, `„${name}“ `, `${name} `])
        if (t.startsWith(pre)) {
          t = t.slice(pre.length);
          break;
        }
    // „A und B überschneiden sich“ without A: „überschneidet sich mit B“
    const u = /^und (.+) überschneiden sich$/.exec(t),
      n = u ? null : /^und (.+) stehen (weniger als .+) auseinander$/.exec(t);
    if (u) t = 'überschneidet sich mit ' + u[1];
    else if (n) t = n[2] + ' neben ' + n[1];
    return t;
  }
  // lv 0 fits, 1 hint, 2 not allowed (a warning). Remarks the thing gets anywhere (ueberall: Set of 'lvl:k' – its roof, its stove,
  // which way it looks) say nothing about the place and do not count; tips and praise neither.
  function stufe(warns, id, ueberall, name) {
    let best = null;
    for (const w of warns || []) {
      if (w.id !== id || (w.lvl !== 'warn' && w.lvl !== 'hint')) continue;
      if (ueberall && ueberall.has(w.lvl + ':' + w.k)) continue;
      if (!best || (w.lvl === 'warn' && best.lvl !== 'warn')) best = w;
    }
    return best
      ? { lv: best.lvl === 'warn' ? 2 : 1, text: kurz(best.text, name), k: best.k }
      : { lv: 0, text: '', k: '' };
  }
  // what the direction of a thing means, in a few words (the adviser's own remarks 'abend', 'sonne-glas', 'beet-sonne', 'sonne-klein')
  const RICHTUNG = {
    abend: { gut: 'Veranda nach Westen: Abendsonne', hint: 'Veranda nach Norden: meist im Schatten' },
    'sonne-glas': { gut: 'lange Glasseite zur Sonne', hint: 'lange Glasseite nicht nach Süden' },
    'beet-sonne': { gut: 'Nord-Süd: beide Längsseiten in der Sonne', hint: 'Ost-West: gedreht wäre besser' },
    'sonne-klein': { gut: 'schaut zur Sonne', hint: 'schaut nicht zur Sonne' },
  };
  // the candidate kand = { typ, x, y, az, B } among the others ([{ id > 0, typ, x, y, az, B }]) on the site: { lv, text, k, richtung: [text] }
  function pruefe(kand, andere, site, x) {
    // id −1: below every real id – the adviser names an overlap at the thing with the lower id
    const it = { id: -1, typ: kand.typ, x: kand.x, y: kand.y, az: kand.az, B: kand.B },
      name = kand.B.facts.name;
    let hier = [],
      leer = [];
    try {
      hier = GBREGELN.check([it, ...(andere || [])], site || null, x || {});
      leer = GBREGELN.check([it], null, {});
    } catch (e) {}
    const S = stufe(hier, -1, new Set(leer.map(w => w.lvl + ':' + w.k)), name);
    S.richtung = hier.filter(w => w.id === -1 && RICHTUNG[w.k] && RICHTUNG[w.k][w.lvl]).map(w => RICHTUNG[w.k][w.lvl]);
    return S;
  }
  // the plants' adviser (gplan/gplan_rules.js check for a plan of this one plant, W = its warnings { level, key, text }) about the place:
  // boundary, buildings, paths, wet ground. What the plant needs anywhere (a pollinator, a stake) says nothing about the place.
  const ORT = new Set(['grenze', 'bau', 'weg', 'nass']);
  function stufePflanze(W, name) {
    let best = null;
    for (const w of W || []) {
      if (!ORT.has(w.key) || (w.level !== 'warn' && w.level !== 'hint')) continue;
      if (!best || (w.level === 'warn' && best.level !== 'warn')) best = w;
    }
    return best
      ? { lv: best.level === 'warn' ? 2 : 1, text: kurz(best.text, name), k: best.key }
      : { lv: 0, text: '', k: '' };
  }
  // nearest distances of a footprint (corners) on the site: { grenze: m | null (not wholly inside), bau: { d, name, g } | null }
  function abstaende(foot, site) {
    const R = { grenze: null, bau: null };
    if (!site) return R;
    const bd = site.boundary;
    if (bd && bd.length > 2 && foot.every(p => GBREGELN.inP(p, bd))) R.grenze = GBREGELN.polyDist(foot, bd);
    for (const b of site.buildings || []) {
      const d = GBREGELN.overlap(foot, b.foot) ? 0 : GBREGELN.polyDist(foot, b.foot);
      if (!R.bau || d < R.bau.d) R.bau = { d, name: b.name, g: b.g || '' };
    }
    return R;
  }
  const zu = b => (b.g === 'f' ? 'zur ' : b.g === 'm' || b.g === 'n' ? 'zum ' : 'bis ') + b.name;
  // the line under the preview's name: „passt hier · 9,1 m zur Grenze · 2,0 m zur Garage · Veranda nach Westen: Abendsonne“
  function zeile(S, A, nah = 12) {
    const t = [S.lv ? S.text : 'passt hier'];
    if (A) {
      if (A.grenze != null && !(S.lv && /Grenze/.test(S.text))) t.push(de(A.grenze) + ' m zur Grenze');
      if (A.bau && A.bau.d > 0 && A.bau.d < nah && !(S.lv && S.text.includes(A.bau.name)))
        t.push(de(A.bau.d) + ' m ' + zu(A.bau));
    }
    for (const r of S.richtung || []) t.push(r);
    return t.join(' · ');
  }
  // size in words: a building „3,4 × 2,6 m“, a line „6,0 m lang“, an area „6,0 × 4,0 m · 24 m²“
  function mass(o, f) {
    if (f && f.linie) return de(o.w) + ' m lang, ' + de(o.h) + ' m hoch';
    if (f && f.flaeche) return de(o.w) + ' × ' + de(o.d) + ' m · ' + de(o.w * o.d, o.w * o.d < 10 ? 1 : 0) + ' m²';
    return de(o.w) + ' × ' + de(o.d) + ' m';
  }

  // ---------------- staking out: a line between two points, an area between two opposite corners ----------------
  // the pieces of a line (hedge, fence, path) from a towards b: [{ x, y, az, w }] – one piece, or several when the span is longer than
  // one piece may be (lim = [min, max] of the type's length); shorter than the least length: one piece of the least length from a.
  // The pieces' lengths are steps of 10 cm (the catalogue keeps sizes so) and add up to the span's length rounded to 10 cm – the
  // line ends where the pointer is, however many pieces it takes (garten-griff3: equal pieces each rounded by themselves ended up to
  // 5 cm per piece away from it). az in whole degrees; opt.az: the direction to take instead (a caught one, to a hundredth)
  function linie(a, b, lim, opt = {}) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = Math.hypot(dx, dy);
    if (!(L > 0.05)) return [];
    // whole degrees (as the plan keeps a thing's direction): the pieces run along that direction from a
    const az = Number.isFinite(opt.az)
        ? Math.round(norm(opt.az) * (achse ? 1e4 : 100)) / (achse ? 1e4 : 100)
        : stufeAz((Math.atan2(dx, dy) * 180) / Math.PI, 1),
      ux = Math.sin(rad(az)),
      uy = Math.cos(rad(az)),
      n = Math.max(1, Math.ceil(L / lim[1] - 1e-9)),
      Lr = klemm(r1(L), lim[0] * n, lim[1] * n),
      out = [];
    let von = 0;
    for (let i = 0; i < n; i++) {
      const bis = i === n - 1 ? Lr : r1((Lr * (i + 1)) / n),
        w = r1(bis - von);
      out.push({ x: a[0] + ux * (von + w / 2), y: a[1] + uy * (von + w / 2), az, w });
      von = bis;
    }
    return out;
  }
  // where a line's pieces end – the next piece starts there (a corner at every click)
  function linienEnde(a, stuecke) {
    if (!stuecke.length) return a;
    const s = stuecke[stuecke.length - 1],
      r = rad(s.az);
    return [s.x + (Math.sin(r) * s.w) / 2, s.y + (Math.cos(r) * s.w) / 2];
  }
  // an area between the corner a and the opposite corner b, its sides along az: { x, y, az, w, d } within the type's limits; a stays a corner
  function flaeche(a, b, az, lim) {
    const r = rad(az),
      c = Math.sin(r),
      s = Math.cos(r),
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      lx = dx * c + dy * s,
      ly = -dx * s + dy * c,
      w = klemm(r1(Math.abs(lx)), lim.w[0], lim.w[1]),
      d = klemm(r1(Math.abs(ly)), lim.d[0], lim.d[1]),
      mx = ((lx < 0 ? -1 : 1) * w) / 2,
      my = ((ly < 0 ? -1 : 1) * d) / 2;
    return { x: a[0] + mx * c - my * s, y: a[1] + mx * s + my * c, az: norm(az), w, d };
  }

  // ---------------- staking out: what catches the hand (garten-griff3) ----------------
  // the compass direction from a to b in degrees (0 north, 90 east)
  const richtung = (a, b) => norm((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI);
  // the turn from the direction a to the direction b: −180 … 180 (positive: to the right)
  const dreh = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
  // The point a line's next corner gets when the hand asks for p. von: the corner before (null: the first point); o = { punkte: [[x, y,
  // name]] that catch within tolP metres (ends of other lines, the line's own start, corners of the boundary), vor: the direction
  // of the piece before (null: none), richtungen: [{ az, was }] more directions that catch within tolW degrees – each also the other
  // way and square to it, frei: nothing catches (Alt) }. → { p, art: '' | 'punkt' | 'winkel', az: the exact direction from von (null:
  // free), was: what caught ('gerade' straight on, 'recht' square to the piece before, 'nord' along the compass, a point's name …) }
  function pflockPunkt(p, von, o = {}) {
    const frei = { p: [p[0], p[1]], art: '', az: null, was: '' };
    if (o.frei) return frei;
    let best = null;
    for (const q of o.punkte || []) {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d > (o.tolP ?? 0.3) || (von && Math.hypot(q[0] - von[0], q[1] - von[1]) < 0.3)) continue;
      // (points that lie on each other – the line's own start and the end of its first piece: the one named first)
      if (!best || d < best.d - 0.01) best = { d, q };
    }
    if (best)
      return {
        p: [best.q[0], best.q[1]],
        art: 'punkt',
        az: von ? Math.round(richtung(von, best.q) * (achse ? 1e4 : 100)) / (achse ? 1e4 : 100) : null,
        was: best.q[2] || 'Ecke',
      };
    if (!von) return frei;
    const L = Math.hypot(p[0] - von[0], p[1] - von[1]);
    if (L < 0.5) return frei;
    const az = richtung(von, p),
      tol = o.tolW ?? 4,
      K = [];
    if (Number.isFinite(o.vor)) K.push([o.vor, 'gerade'], [o.vor + 90, 'recht'], [o.vor - 90, 'recht']);
    for (const r of o.richtungen || []) for (const k of [0, 90, 180, 270]) K.push([r.az + k, r.was]);
    for (const k of [0, 90, 180, 270]) K.push([k + achse, 'nord']);
    let w = null;
    // (the first that is nearest: what the piece before asks for comes before the boundary, the compass last)
    for (const [k, was] of K) {
      const ab = Math.abs(dreh(az, k));
      if (ab <= tol && (!w || ab < w.ab - 0.01)) w = { ab, az: norm(k), was };
    }
    if (!w) return frei;
    const r = rad(w.az),
      t = (p[0] - von[0]) * Math.sin(r) + (p[1] - von[1]) * Math.cos(r);
    return {
      p: [von[0] + Math.sin(r) * t, von[1] + Math.cos(r) * t],
      art: 'winkel',
      az: Math.round(w.az * (achse ? 1e4 : 100)) / (achse ? 1e4 : 100),
      was: w.was,
    };
  }
  // a line piece's two ends ({ x, y, az, w } – its local x axis runs along az): [start, end]
  function enden(q) {
    const r = rad(q.az),
      ux = (Math.sin(r) * q.w) / 2,
      uy = (Math.cos(r) * q.w) / 2;
    return [
      [q.x - ux, q.y - uy],
      [q.x + ux, q.y + uy],
    ];
  }
  const HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  // the direction of the piece in hand, in words: against the piece before the corner's angle („rechter Winkel“, „geradeaus“,
  // „Ecke 135°“ – the angle one would measure between the two), for the first piece the compass („nach Osten“, „nach Osten, 78°“)
  function winkelText(az, vor) {
    if (Number.isFinite(vor)) {
      const t = Math.abs(dreh(vor, az));
      if (t < 0.5) return 'geradeaus';
      if (Math.abs(t - 90) < 0.5) return 'rechter Winkel';
      return 'Ecke ' + Math.round(180 - t) + '°';
    }
    // (lage: along the garden – what runs along its axes is „nach Norden“, „nach Osten“ … as every wall there)
    const a = norm(az - achse),
      k = Math.round(a / 45) % 8,
      genau = Math.abs(dreh(k * 45, a)) < 0.5;
    return 'nach ' + HIMMEL[k] + (genau ? '' : ', ' + Math.round(a) + '°');
  }
  // ---------------- a gate takes its place in a fence line (garten-griff3) ----------------
  // tor = { x, y, w, az? }: where the hand holds the gate (its middle) and how long it is; zaun = { x, y, az, w }: a fence piece; lim:
  // [min, max] of the fence's length. The gate is on the piece when its middle lies beside the piece's axis within opt.quer metres
  // (0.6) and between the piece's ends. → null, or { x, y, az: the gate in the line, d: how far the hand was from the axis, links,
  // rechts: { x, y, w } | null – the fence before and after the gate }. The parts are steps of 10 cm and never shorter than the
  // fence may be: near an end the gate goes to the end (no part there), or keeps the least length away from it. A piece hardly
  // longer than the gate: the gate takes its place. A piece too short to leave a part of the least length: null.
  function torInZaun(tor, zaun, lim, opt = {}) {
    const r = rad(zaun.az),
      ux = Math.sin(r),
      uy = Math.cos(r),
      W = zaun.w,
      wT = tor.w,
      sx = zaun.x - (ux * W) / 2,
      sy = zaun.y - (uy * W) / 2,
      t = (tor.x - sx) * ux + (tor.y - sy) * uy,
      d = Math.abs((tor.x - sx) * uy - (tor.y - sy) * ux);
    if (d > (opt.quer ?? 0.6) || t < -1e-6 || t > W + 1e-6) return null;
    const rest = r1(W - wT),
      min = lim[0];
    let a;
    if (rest <= 0.3) a = rest / 2;
    else if (rest < min) return null;
    else {
      // the part before the gate: nothing, or between the least length and what leaves the least length (or nothing) after it
      const wunsch = klemm(r1(t - wT / 2), 0, rest),
        K = [0, rest];
      if (rest >= 2 * min) K.push(klemm(wunsch, min, r1(rest - min)));
      a = K.reduce((b, k) => (Math.abs(k - wunsch) < Math.abs(b - wunsch) ? k : b), K[0]);
    }
    const b = rest <= 0.3 ? 0 : r1(rest - a),
      at = k => [sx + ux * k, sy + uy * k],
      m = at(a + wT / 2),
      // the gate keeps the side it looked to: the fence's direction or the opposite one, whichever is nearer to its own
      az = Number.isFinite(tor.az) && Math.abs(dreh(zaun.az, tor.az)) > 90 ? norm(zaun.az + 180) : norm(zaun.az),
      teil = (k0, w) => (w > 0.05 ? { x: at(k0 + w / 2)[0], y: at(k0 + w / 2)[1], w } : null);
    return {
      x: m[0],
      y: m[1],
      az,
      d,
      links: rest <= 0.3 ? null : teil(0, a),
      rechts: rest <= 0.3 ? null : teil(a + wT, b),
    };
  }
  // A gate leaves its place in a line: the fence closes behind it. tor = { x, y, az, w } where it stood; zaeune = [{ id, x, y, az, w,
  // k, max }] the fence pieces (k: what makes two pieces one kind – type and options; max: the longest a piece may be). The pieces
  // that end at the gate's two ends and run in its line: two of one kind become one piece from far end to far end ({ id: the one
  // that stays, weg: the other's id, x, y, w }); only one – or two that cannot become one – : the one grows over the gate's place
  // ({ id, weg: null, x, y, w }); none (the gate stood free), or the piece would become too long: null
  function torLuecke(tor, zaeune) {
    const [e0, e1] = enden(tor),
      nah = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02,
      inLinie = z => {
        const t = Math.abs(dreh(z.az, tor.az));
        return t < 0.6 || t > 179.4;
      };
    let L = null,
      R = null;
    for (const z of zaeune) {
      if (!inLinie(z)) continue;
      const [a, b] = enden(z);
      if (nah(a, e0)) L = { z, fern: b };
      else if (nah(b, e0)) L = { z, fern: a };
      else if (nah(a, e1)) R = { z, fern: b };
      else if (nah(b, e1)) R = { z, fern: a };
    }
    if (!L && !R) return null;
    const stueck = (z, von, bis, weg) => ({
      id: z.id,
      weg,
      x: (von[0] + bis[0]) / 2,
      y: (von[1] + bis[1]) / 2,
      w: r1(Math.hypot(bis[0] - von[0], bis[1] - von[1])),
    });
    if (L && R && L.z.k === R.z.k && L.z.w + tor.w + R.z.w <= Math.min(L.z.max, R.z.max) + 1e-9)
      return stueck(L.z, L.fern, R.fern, R.z.id);
    const E = L || R;
    if (E.z.w + tor.w > E.z.max + 1e-9) return null;
    return stueck(E.z, E.fern, E === L ? e1 : e0, null);
  }
  // ---------------- picking ----------------
  // a ray (o, d) against a thing's box k = { x, y, az, r: [x0, x1, y0, y1] local, z0, z1 }: the distance along d (in units of |d|) or null
  function strahlKasten(o, d, k) {
    const r = rad(k.az),
      c = Math.sin(r),
      s = Math.cos(r),
      ox = o[0] - k.x,
      oy = o[1] - k.y,
      lo = [ox * c + oy * s, -ox * s + oy * c, o[2]],
      ld = [d[0] * c + d[1] * s, -d[0] * s + d[1] * c, d[2]],
      mn = [k.r[0], k.r[2], k.z0],
      mx = [k.r[1], k.r[3], k.z1];
    let t0 = 0,
      t1 = Infinity;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(ld[i]) < 1e-9) {
        if (lo[i] < mn[i] || lo[i] > mx[i]) return null;
        continue;
      }
      let a = (mn[i] - lo[i]) / ld[i],
        b = (mx[i] - lo[i]) / ld[i];
      if (a > b) [a, b] = [b, a];
      if (a > t0) t0 = a;
      if (b < t1) t1 = b;
      if (t0 > t1) return null;
    }
    return t0;
  }
  // a ray against an upright ellipsoid (a crown: centre c = [x, y, z], radius r, half height a): the distance or null
  function strahlKrone(o, d, c, r, a) {
    const k = r / Math.max(1e-6, a),
      px = o[0] - c[0],
      py = o[1] - c[1],
      pz = (o[2] - c[2]) * k,
      dz = d[2] * k,
      A = d[0] * d[0] + d[1] * d[1] + dz * dz,
      B = 2 * (px * d[0] + py * d[1] + pz * dz),
      C = px * px + py * py + pz * pz - r * r,
      D = B * B - 4 * A * C;
    if (!(A > 0) || D < 0) return null;
    const q = Math.sqrt(D),
      t = (-B - q) / (2 * A);
    if (t >= 0) return t;
    return (-B + q) / (2 * A) >= 0 ? 0 : null;
  }
  // What a ray takes, in order: first what one sees (exakt – the thing whose surface the ray meets first, if it stands), then what stands
  // (by the distance to its box), then what lies (areas, by distance). dinge: [{ art, id, liegt, t (distance or null) }] → [{ art, id }]
  function kandidaten(dinge, exakt) {
    const hit = dinge.filter(q => q.t != null),
      steht = hit.filter(q => !q.liegt).sort((a, b) => a.t - b.t),
      liegt = hit.filter(q => q.liegt).sort((a, b) => a.t - b.t),
      out = [];
    const add = q => {
      if (q && !out.some(e => gleich(e, q))) out.push({ art: q.art, id: q.id });
    };
    if (exakt) {
      const e = dinge.find(q => gleich(q, exakt));
      if (e && !e.liegt) add(e);
    }
    steht.forEach(add);
    if (exakt) add(dinge.find(q => gleich(q, exakt)));
    liegt.forEach(add);
    return out;
  }
  // a click on what is chosen already takes the next thing behind it; else the first
  function amKlick(cands, vorher) {
    if (!cands.length) return null;
    const i = cands.findIndex(c => gleich(c, vorher));
    return i < 0 ? cands[0] : cands[(i + 1) % cands.length];
  }
  // the ring that turns a thing: round its own middle (the pivot), beyond its farthest corner; the knob sits before the front
  function ring(it, f, min = 1) {
    const r = Math.max(min, Math.hypot(f.hx, f.hy + (f.ver || 0)) + 0.45),
      a = rad(it.az - 90);
    return { x: it.x, y: it.y, r, knopf: [it.x + Math.sin(a) * r, it.y + Math.cos(a) * r] };
  }
  const kreis = (x, y, r, n = 48) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      return [x + Math.sin(a) * r, y + Math.cos(a) * r];
    });

  // ---------------- into the picture ----------------
  // a point of the site in the scene's axes
  const szene = (x, y, z) => [x, z, -y];
  // Points of the scene through a camera – V its matrixWorldInverse, Pm its projectionMatrix (16 numbers each, columns first) – to pixels
  // of a picture W × H. What lies behind the eye is cut off `nah` metres before it (a footprint one stands in); zu: a closed outline.
  function insBild(pts, V, Pm, W, H, { nah = 0.15, zu: closed = true } = {}) {
    const C = pts.map(p => [
      V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12],
      V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13],
      V[2] * p[0] + V[6] * p[1] + V[10] * p[2] + V[14],
    ]);
    const vorn = c => c[2] < -nah,
      cut = (a, b) => {
        const k = (-nah - a[2]) / (b[2] - a[2]);
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, -nah];
      },
      out = [],
      n = C.length;
    for (let i = 0; i < n; i++) {
      const a = C[i],
        b = C[(i + 1) % n],
        last = i === n - 1;
      if (vorn(a)) out.push(a);
      if (last && !closed) break;
      if (vorn(a) !== vorn(b)) out.push(cut(a, b));
    }
    return out.map(c => {
      const w = Pm[3] * c[0] + Pm[7] * c[1] + Pm[11] * c[2] + Pm[15] || 1e-9,
        x = (Pm[0] * c[0] + Pm[4] * c[1] + Pm[8] * c[2] + Pm[12]) / w,
        y = (Pm[1] * c[0] + Pm[5] * c[1] + Pm[9] * c[2] + Pm[13]) / w;
      return [((x + 1) / 2) * W, ((1 - y) / 2) * H];
    });
  }
  // one point: [px, py] or null when it lies behind the eye
  function punkt(p, V, Pm, W, H) {
    const r = insBild([p], V, Pm, W, H, { nah: 0.05, zu: false });
    return r.length ? r[0] : null;
  }
  // ---------------- a large one: where its cross lies ----------------
  // P: a polygon in the picture, R: [left, right, top, bottom] of what is free of it → { anteil: how much of the free picture it takes up, x, y: the place in it that lies farthest from its edge } or null
  function mitteIm(P, R) {
    const schneide = (Q, innen, mit) => {
        const aus = [];
        Q.forEach((b, i) => {
          const a = Q[(i + Q.length - 1) % Q.length],
            ia = innen(a),
            ib = innen(b);
          if (ia !== ib) aus.push(mit(a, b));
          if (ib) aus.push(b);
        });
        return aus;
      },
      bei = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
      [l, r, t, b] = R;
    if (!(r - l > 40) || !(b - t > 40)) return null;
    let Q = P;
    Q = schneide(Q, p => p[0] >= l, (p, q) => bei(p, q, (l - p[0]) / (q[0] - p[0]))); // prettier-ignore
    Q = schneide(Q, p => p[0] <= r, (p, q) => bei(p, q, (r - p[0]) / (q[0] - p[0]))); // prettier-ignore
    Q = schneide(Q, p => p[1] >= t, (p, q) => bei(p, q, (t - p[1]) / (q[1] - p[1]))); // prettier-ignore
    Q = schneide(Q, p => p[1] <= b, (p, q) => bei(p, q, (b - p[1]) / (q[1] - p[1]))); // prettier-ignore
    if (Q.length < 3) return null;
    let f = 0;
    Q.forEach((q, i) => {
      const p = Q[(i + 1) % Q.length];
      f += q[0] * p[1] - p[0] * q[1];
    });
    const X = Q.map(q => q[0]),
      Y = Q.map(q => q[1]),
      x0 = Math.min(...X),
      y0 = Math.min(...Y),
      w = Math.max(...X) - x0,
      h = Math.max(...Y) - y0,
      N = 14;
    let best = null;
    for (let i = 1; i < N; i++)
      for (let k = 1; k < N; k++) {
        const x = x0 + (w * i) / N,
          y = y0 + (h * k) / N;
        let drin = false,
          d = 1e9;
        for (let n = 0; n < Q.length; n++) {
          const [ax, ay] = Q[n],
            [bx, by] = Q[(n + 1) % Q.length],
            L = (bx - ax) ** 2 + (by - ay) ** 2 || 1,
            u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L));
          d = Math.min(d, Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u));
          if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) drin = !drin;
        }
        // (two places as good as each other: the one nearer the middle, so that it does not jump about while the view turns)
        const g = d - 0.05 * Math.hypot(x - x0 - w / 2, y - y0 - h / 2);
        if (drin && (!best || g > best.g)) best = { g, x, y };
      }
    return best && { anteil: Math.abs(f / 2) / ((r - l) * (b - t)), x: best.x, y: best.y };
  }
  // the convex hull of points in the picture
  function huelle(P) {
    const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      halb = L => {
        const H = [];
        for (const p of L) {
          while (H.length > 1) {
            const [a, b] = H.slice(-2);
            if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
            H.pop();
          }
          H.push(p);
        }
        return H.slice(0, -1);
      };
    return S.length < 3 ? S : halb(S).concat(halb(S.reverse()));
  }
  const pfad = (P2, closed = true) =>
    P2.length < 2 ? '' : 'M' + P2.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + (closed ? 'Z' : '');
  return {
    norm,
    r1,
    de,
    eur,
    get achse() {
      return achse;
    },
    set achse(a) {
      achse = Number.isFinite(a) ? a : 0;
    },
    stufeAz,
    gleich,
    bodenpunkt,
    ebene,
    ziel,
    azZumGeher,
    drehe,
    azAus,
    kurz,
    stufe,
    pruefe,
    stufePflanze,
    abstaende,
    zeile,
    mass,
    linie,
    linienEnde,
    flaeche,
    richtung,
    dreh,
    pflockPunkt,
    enden,
    winkelText,
    torInZaun,
    torLuecke,
    strahlKasten,
    strahlKrone,
    kandidaten,
    amKlick,
    mitteIm,
    huelle,
    ring,
    kreis,
    szene,
    insBild,
    punkt,
    pfad,
  };
})();
LATE.GGGRIFFREIN = GGGRIFFREIN; // the pointer in the plan of a slope (world/siteplan.js)
