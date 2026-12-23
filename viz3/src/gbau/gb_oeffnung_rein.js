// ===================== garten-oeffnung: the windows and doors of a planned house, one by one (GBOEFFREIN, pure) =====================
// Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können … oder erweitern zu können“ – angeklickt: „Umbauen“
// (windows, doors). Until now a planned house had three switches – its door, where the door sits, a set of windows (gbau/gb_katalog.js
// tuer, tuerpos, fenster). Here every opening is a thing of its own:
//   { art, w, a, b }   art  'fenster' | 'tief' (floor-to-ceiling, fixed) | 'band' (a strip of panes under the plate) | 'tuer' |
//                           'doppel' (double door) | 'durch' (an open passage into a room built on) | 'dtuer' (a door into such a
//                           room: its leaf hangs in the house's wall and swings into the room, no step before it)
//                      w    the wall as gbau/gb_bau.js names them: 'v' front, 'h' back, 'l' (−x), 'r' (+x)
//                      a    its middle along the wall, in the building's own frame (x for v and h, y for l and r), metres
//                      b    its clear width
// A house's option `oeff` is the list of its openings; without it the presets rule as in every plan saved before (alt(o, T) gives the
// list the presets stand for – the construction builds the same house from either). The first entry is always the house's door in the
// front wall: the furnishing, the adviser, the plan and the step before the house count on it. Rules, as a carpenter frames a wall:
// a stud on each side of an opening, a rail over it (the header) and under it (the sill); no opening nearer than RAND to a corner (the
// corner post and the opening's own stud stand there) and ABST between two openings (a stud each). Heights follow the wall: sills and
// heads as the presets had them.
export const GBOEFFREIN = (() => {
  const RAND = 0.25,
    ABST = 0.15,
    EPS = 1e-6,
    MAX = 24;
  // what the workplace offers: widths for one click (the presets' own widths – 0,8 m windows, the 0,85 m door – stay what they are)
  const ARTEN = {
    fenster: { name: 'Fenster', b: [0.6, 0.9, 1.2] },
    tief: { name: 'Bodentiefes Fenster', b: [0.9, 1.8] },
    band: { name: 'Fensterband', b: [1.6, 2.4, 3.2] },
    tuer: { name: 'Tür', b: [0.9], tuer: true },
    doppel: { name: 'Doppeltür', b: [1.6], tuer: true },
    durch: { name: 'Durchgang', b: [0.9, 1.2], durch: true },
    dtuer: { name: 'Tür zum Anbau', b: [0.9], durch: true },
  };
  // (the order the workplace shows the walls in: round the house)
  const WAENDE = ['v', 'r', 'h', 'l'];
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const istTuer = art => art === 'tuer' || art === 'doppel';
  const istDurch = art => art === 'durch' || art === 'dtuer';
  const lang = (o, w) => (w === 'v' || w === 'h' ? o.w : o.d);
  // which types take openings one by one: closed houses; a sauna keeps its own (stove, benches and lining are built round them)
  const kann = T => !!T && T.kind === 'haus' && !T.ganz && !!T.def && T.def.innen !== 'sauna'; // (natur-haeuser: !T.ganz – round and rolling houses set their own)
  // the presets a list was made under: with another set of windows or another place of the door chosen there (the old rows, a
  // style), the list gives way and the presets rule again – GBKAT.opts keeps a list only while its mark (option oeffv) says this
  const stand = o => o.fenster + '|' + o.tuerpos;
  // sill and head above the floor, the number of panes
  function hoehen(art, o, b) {
    const top = Math.min(1.85, o.h - 0.2);
    if (istTuer(art) || istDurch(art)) return { s: 0, h: Math.min(1.95, o.h - 0.12) };
    if (art === 'tief') return b > 1.25 ? { s: 0.12, h: top, fix: true, n: 2 } : { s: 0.12, h: top, fix: true };
    if (art === 'band') return { s: Math.max(1.3, o.h - 0.75), h: o.h - 0.2, n: Math.max(2, Math.round(b / 0.8)) };
    return { s: 0.95, h: top };
  }
  // the openings the presets stand for (gbau/gb_bau.js haus, as built since V20c): the door first, then the windows in the order
  // they are built. T: the catalogue's type.
  function alt(o, T) {
    const hw = o.w / 2,
      dbl = o.tuer === 'doppel' || o.tuer === 'doppelglas',
      dW = dbl ? Math.min(1.5, o.w - 0.7) : Math.min(0.85, o.w - 0.6),
      dC = o.tuerpos === 'links' ? -hw + 0.35 + dW / 2 : o.tuerpos === 'rechts' ? hw - 0.35 - dW / 2 : 0,
      d0 = dC - dW / 2,
      d1 = dC + dW / 2,
      // (the numbers as they are reckoned, not rounded: the construction then sets every stud where the presets had it)
      L = [{ art: dbl ? 'doppel' : 'tuer', w: 'v', a: dC, b: dW }],
      win = (art, w, a, b) => L.push({ art, w, a, b });
    if (o.wand === 'glas' || o.innen === 'sauna') return L;
    // the wider free stretch of the front beside the door
    const freeL = d0 - 0.18 - (-hw + 0.3),
      freeR = hw - 0.3 - (d1 + 0.18),
      fr = freeR >= freeL ? [d1 + 0.18, hw - 0.3] : [-hw + 0.3, d0 - 0.18],
      frLen = fr[1] - fr[0],
      frC = (fr[0] + fr[1]) / 2,
      // (a room at a house: its back is the house's wall)
      rueck = !!T && T.anbau === 'raum' && o.dach !== 'sattel';
    if (o.fenster === 'eins' || o.fenster === 'zwei') {
      if (frLen >= 1.0) win('fenster', 'v', frC, 0.8);
      else win('fenster', 'r', 0, 0.8);
      if (o.fenster === 'zwei') {
        if (frLen >= 1.0) win('fenster', 'r', 0, 0.8);
        else win('fenster', 'l', 0, 0.8);
      }
    } else if (o.fenster === 'band') {
      win('band', rueck ? 'r' : 'h', 0, Math.min((rueck ? o.d : o.w) - 1.0, 3.2));
      if (frLen >= 0.9) win('tief', 'v', frC, 0.6);
    } else if (o.fenster === 'tief') {
      if (frLen >= 1.1) win('tief', 'v', frC, 0.9);
      else win('tief', 'r', 0, 0.9);
    }
    return L;
  }
  // where the middle of an opening b wide may be on wall w beside the openings `belegt`: stretches [[von, bis] …], sorted
  function frei(belegt, o, w, b) {
    const L = lang(o, w);
    let out = [[-L / 2 + RAND + b / 2, L / 2 - RAND - b / 2]];
    if (out[0][1] < out[0][0] - EPS) return [];
    for (const q of belegt || []) {
      if (!q || q.w !== w) continue;
      const lo = q.a - q.b / 2 - ABST - b / 2,
        hi = q.a + q.b / 2 + ABST + b / 2,
        next = [];
      for (const [p0, p1] of out) {
        if (hi <= p0 + EPS || lo >= p1 - EPS) next.push([p0, p1]);
        else {
          if (lo >= p0 - EPS) next.push([p0, Math.max(p0, lo)]);
          if (hi <= p1 + EPS) next.push([Math.min(p1, hi), p1]);
        }
      }
      out = next;
    }
    return out;
  }
  // … and the place nearest to a (null: it does not fit on that wall). A place that is free stays what it is, to the last digit.
  function platz(belegt, o, w, b, a) {
    let best = null;
    for (const [p0, p1] of frei(belegt, o, w, b)) {
      const c = Math.max(p0, Math.min(p1, a));
      if (best === null || Math.abs(c - a) < Math.abs(best - a) - EPS) best = c;
    }
    return best === null ? null : best === a ? a : r4(best);
  }
  const gut = e =>
    !!e &&
    typeof e === 'object' &&
    typeof e.art === 'string' &&
    Object.prototype.hasOwnProperty.call(ARTEN, e.art) &&
    typeof e.w === 'string' &&
    WAENDE.includes(e.w) &&
    Number.isFinite(e.a) &&
    Number.isFinite(e.b);
  // a list as the construction may build it: every opening inside its wall, clear of the corners and of the others (moved to the
  // nearest free place, left out where there is none), the house's door first. null: this type has no list (or none was given).
  function norm(list, o, T) {
    if (!kann(T) || !Array.isArray(list)) return null;
    const src = list.filter(gut).slice(0, MAX),
      glas = o.wand === 'glas',
      raum = T.anbau === 'raum',
      dbl = o.tuer === 'doppel' || o.tuer === 'doppelglas',
      haupt = src.find(e => istTuer(e.art) && e.w === 'v') || alt(o, T)[0],
      out = [];
    for (const e of [haupt, ...src.filter(q => q !== haupt)]) {
      let b = Math.max(0.4, Math.min(3.2, e.b)),
        art = e.art;
      const L = lang(o, e.w);
      if (e !== haupt) {
        // walls of glass take doors only; the back of a room built on stands at its house (its passage: durchNorm)
        if (glas && !istTuer(art) && !istDurch(art)) continue;
        if (raum && e.w === 'h') continue;
        if (b > L - 2 * RAND + EPS) continue;
      } else {
        // the house's door is single or double as the option tuer says (the row „Tür“, a style)
        art = dbl ? 'doppel' : 'tuer';
        if (dbl && b < 1.2) b = Math.min(1.5, o.w - 0.7);
        else if (!dbl && b > 1.2) b = Math.min(0.85, o.w - 0.6);
        if (b > L - 2 * RAND) b = r4(Math.max(0.4, L - 2 * RAND));
      }
      const a = platz(out, o, e.w, b, e.a);
      if (a === null) continue;
      out.push({ art, w: e.w, a, b });
    }
    return out;
  }
  // the list a house has now: its own, or the one its presets stand for (null: a type without)
  const liste = (o, T) => (kann(T) ? (Array.isArray(o.oeff) ? norm(o.oeff, o, T) : alt(o, T)) : null);
  // for the construction: every opening with its ends along the wall, sill and head above the floor
  //   { art, w, a0, a1, s, h, tuer (a door or a passage: the wall is open to the floor), dbl, offen (no leaf), anbau (it leads into a
  //     room built on: no step before it, the lining flush with the wall's face), x: { n, fix } }
  function masse(list, o) {
    return list.map(e => {
      const H = hoehen(e.art, o, e.b),
        x = {};
      if (H.n) x.n = H.n;
      if (H.fix) x.fix = true;
      return {
        art: e.art,
        w: e.w,
        a0: e.a - e.b / 2,
        a1: e.a + e.b / 2,
        s: H.s,
        h: H.h,
        tuer: istTuer(e.art) || istDurch(e.art),
        dbl: e.art === 'doppel',
        offen: e.art === 'durch',
        anbau: istDurch(e.art),
        x,
      };
    });
  }
  // the openings as lines on the outer wall, for the plan and the measure plan (Hauskoordinaten: x right, y front, the middle 0)
  //   { art, p: [x, y], q: [x, y], n: [nx, ny] } - p and q on the outer wall, n pointing out. The house's door first, as in the list.
  //   null: the type keeps its house's door as it always did (kann(T) is false, e.g. a sauna)
  function striche(o, T) {
    const L = liste(o, T);
    if (!L) return null;
    const hw = o.w / 2,
      hd = o.d / 2,
      out = [];
    for (const e of L) {
      let p, q, n;
      if (e.w === 'v')
        [p, q, n] = [
          [e.a - e.b / 2, hd],
          [e.a + e.b / 2, hd],
          [0, 1],
        ];
      else if (e.w === 'h')
        [p, q, n] = [
          [e.a - e.b / 2, -hd],
          [e.a + e.b / 2, -hd],
          [0, -1],
        ];
      else if (e.w === 'r')
        [p, q, n] = [
          [hw, e.a - e.b / 2],
          [hw, e.a + e.b / 2],
          [1, 0],
        ];
      else
        [p, q, n] = [
          [-hw, e.a - e.b / 2],
          [-hw, e.a + e.b / 2],
          [-1, 0],
        ];
      out.push({ art: e.art, p, q, n });
    }
    return out;
  }
  // the swing of a further door bows out of the house: which sweep flag (0 or 1) puts the arc's centre on its hinge (p)
  const bogen = e => (e.n[0] * (e.q[1] - e.p[1]) - e.n[1] * (e.q[0] - e.p[0]) < 0 ? 1 : 0);
  // ---- changes, each a new list or null when it cannot be (i counts in the list as liste() gives it; 0 is the house's door) ----
  // one more opening on wall w, as near to a as it fits
  function dazu(list, o, T, art, w, a, b) {
    if (!kann(T) || !ARTEN[art] || !WAENDE.includes(w) || list.length >= MAX) return null;
    if (o.wand === 'glas' && !istTuer(art) && !istDurch(art)) return null;
    if (T.anbau === 'raum' && w === 'h') return null;
    const bb = Number.isFinite(b) ? b : ARTEN[art].b[0],
      p = platz(list, o, w, bb, Number.isFinite(a) ? a : 0);
    return p === null ? null : list.concat([{ art, w, a: p, b: r4(bb) }]);
  }
  // an opening moved along its wall to the free place nearest to a
  function schiebe(list, o, T, i, a) {
    const e = list[i];
    if (!e || !Number.isFinite(a)) return null;
    const p = platz(
      list.filter((q, j) => j !== i),
      o,
      e.w,
      e.b,
      a
    );
    if (p === null) return null;
    return list.map((q, j) => (j === i ? Object.assign({}, q, { a: p }) : q));
  }
  // another width, another kind (a door becomes a double door, a window floor-to-ceiling); it stays where it is as far as it fits
  function aendere(list, o, T, i, art, b) {
    const e = list[i];
    if (!e || !ARTEN[art] || !Number.isFinite(b)) return null;
    // the house's door stays a door (a double one where the house is wide enough for the option); a passage stays a passage
    if (i === 0 && (!istTuer(art) || (art === 'doppel' && o.w < 2.2))) return null;
    if (istDurch(e.art) !== istDurch(art)) return null;
    if (o.wand === 'glas' && !istTuer(art) && !istDurch(art)) return null;
    const p = platz(
      list.filter((q, j) => j !== i),
      o,
      e.w,
      b,
      e.a
    );
    if (p === null) return null;
    return list.map((q, j) => (j === i ? { art, w: q.w, a: p, b: r4(b) } : q));
  }
  // an opening taken out (the house's door stays)
  const weg = (list, i) => (i > 0 && i < list.length ? list.filter((q, j) => j !== i) : null);
  // „1 Tür · 3 Fenster“
  function text(list) {
    const t = list.filter(e => istTuer(e.art)).length,
      d = list.filter(e => istDurch(e.art)).length,
      f = list.length - t - d,
      out = [];
    out.push(t === 1 ? '1 Tür' : t + ' Türen');
    if (f) out.push(f === 1 ? '1 Fenster' : f + ' Fenster');
    if (d) out.push(d === 1 ? '1 Durchgang' : d + ' Durchgänge');
    return out.join(' · ');
  }
  // ---- the passage of a room built on into its house: one opening through both walls at the same place ----
  // The house has it in its list, in the wall the room stands at: an open passage ('durch'), a door into the room ('dtuer') – or any
  // door of the house the room was set before. The room's back wall gets the same opening without a leaf (the house's wall holds
  // it), told by the room's option `durch` { a, b, h }: the middle along the room's own back wall, the clear width, the head above
  // the floor (the house's). durchNorm keeps it inside the room's back wall or drops it.
  function durchNorm(d, o) {
    if (!d || typeof d !== 'object' || !o.an) return null;
    if (![d.a, d.b, d.h].every(Number.isFinite) || d.b < 0.5 || d.b > 2 || d.h < 1.6 || d.h > 2.2) return null;
    if (Math.abs(d.a) + d.b / 2 > o.w / 2 - RAND + EPS) return null;
    return { a: r4(d.a), b: r4(d.b), h: r4(d.h) };
  }
  // where the passage of a house's wall lies in the room that stands there. Both frames are told by their axes:
  //   haus: { x, y, c, s } the house's middle and the unit vector of its local x axis in the site; raum: the same for the room
  //   wand: the house's wall the room stands at; list: the house's openings
  // → { a, b, h, i, art } (i: its place in the house's list) for the first passage or door of that wall that lies inside the room's
  // back wall
  function spiegel(list, oHaus, haus, raum, oRaum, wand) {
    const hDoor = Math.min(1.95, oHaus.h - 0.12);
    for (const [i, e] of list.entries()) {
      if (!(istDurch(e.art) || istTuer(e.art)) || e.w !== wand) continue;
      // the middle of the opening on the wall's line, in the site
      const side = wand === 'l' || wand === 'r',
        lx = side ? (wand === 'r' ? oHaus.w / 2 : -oHaus.w / 2) : e.a,
        ly = side ? e.a : wand === 'v' ? oHaus.d / 2 : -oHaus.d / 2,
        sx = haus.x + lx * haus.c - ly * haus.s,
        sy = haus.y + lx * haus.s + ly * haus.c,
        // … and along the room's x axis
        a = (sx - raum.x) * raum.c + (sy - raum.y) * raum.s,
        d = durchNorm({ a, b: e.b, h: hDoor }, Object.assign({}, oRaum, { an: 'x' }));
      if (d) return Object.assign(d, { i, art: e.art });
    }
    return null;
  }
  // which wall of a house a point of the site lies at (the wall whose line is nearest): 'v' | 'h' | 'l' | 'r', and where along it
  function wandBei(oHaus, haus, sx, sy) {
    const dx = sx - haus.x,
      dy = sy - haus.y,
      lx = dx * haus.c + dy * haus.s,
      ly = -dx * haus.s + dy * haus.c,
      K = [
        ['v', Math.abs(ly - oHaus.d / 2), lx],
        ['h', Math.abs(ly + oHaus.d / 2), lx],
        ['r', Math.abs(lx - oHaus.w / 2), ly],
        ['l', Math.abs(lx + oHaus.w / 2), ly],
      ].sort((p, q) => p[1] - q[1]);
    return { w: K[0][0], a: r4(K[0][2]), ab: K[0][1] };
  }
  return {
    RAND,
    ABST,
    ARTEN,
    WAENDE,
    stand,
    istTuer,
    istDurch,
    lang,
    kann,
    hoehen,
    alt,
    frei,
    platz,
    norm,
    liste,
    masse,
    striche,
    bogen,
    dazu,
    schiebe,
    aendere,
    weg,
    text,
    durchNorm,
    spiegel,
    wandBei,
  };
})();
