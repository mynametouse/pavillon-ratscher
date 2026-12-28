// ===================== natur-ideen 2: whole gardens that swing by themselves (GBIDNATUR, pure) =====================
// Falko, 22.12.2026: „… alles ist sehr gerade, eckig, kantig, rechtwinklig … oder sich eben so auch in den Vorschlägen ansonsten organisch
// vorbereitet sein.“ The idea generator (gbau/gb_ideen.js) finds the places of things – sun, quiet, distances, ways –; for a garden whose style says
// `organ` (gb_ideen_daten.js) the recipes here lay out what lies on the ground, in free forms (gb_form.js, gb_natuerlich.js):
//   rueckgrat   one main path that swings from the gate past the garden's main piece to the workshop – along the trail of today where there is one
//   anschluss   side paths that leave it like branches, narrower, up to every door and place
//   wegbeete    beds in the inside of its bends (they are the reason for the bend), a bed round the back of the seat
//   wiesen      meadows (or lawn) that follow the room between the paths, a mown edge all round
//   teichplatz, sitzplatz, wegekreuz (a round farmer's garden), hedges along the border in a calm wave
// A line is final as soon as it is drawn; what comes later keeps clear of it. Everything is checked against the outlines, nothing overlaps.
import { GBFORM } from './gb_form.js';
import { GBNATUR } from './gb_natuerlich.js';
import { GBHUEGEL } from './gb_huegel.js';
import { GBIDNATUR2 } from './gb_ideen_natur2.js';
import { GBIDNATUR3 } from './gb_ideen_natur3.js';
import { GBIDRAUM } from './gb_ideen_raum.js'; // v25-stimmig
import { GBIDINSEL } from './gb_ideen_insel.js'; // v27-insel
export const GBIDNATUR = X => {
  const N = GBNATUR,
    F = GBFORM,
    { clamp, r1, n360, de, weit, richt, kompass, ort, inP, edgeDist } = X,
    { feld, satz, himmel, raumFuer, platz, ziel, setz, passt, passtFl, suche, suchePfl, pflanz, leg, polyZellen, BIT } =
      X,
    rnd = F.rnd,
    STUECK = {};
  const r2 = p => p.map(v => Math.round(v * 100) / 100);
  // ---------------- the ground as it is now ----------------
  // what was set since the last look is stamped in; after something was taken away it is read anew
  function umwelt(W) {
    let E = W.E;
    if (!E || E.st > W.stand.length || E.fl > W.flaechen.length || E.ba > W.baeume.length) {
      E = W.E = Object.assign(N.umfeld(W.L.site), { st: 0, fl: 0, ba: 0 });
      // (v27-insel: a garden of islands fills the plot to its border – its ways and places go round the hedge of today)
      if (W.organ && W.organ.inseln) for (const b of W.L.site.busch || []) E.dazu({ x: b[0], y: b[1], r: 0.32 * b[2] });
    }
    for (; E.st < W.stand.length; E.st++) E.dazu(W.stand[E.st].poly);
    for (; E.fl < W.flaechen.length; E.fl++) {
      const a = W.flaechen[E.fl];
      // (v27-insel: a garden of islands has three times as many beds – every third point of an outline is fine enough for the raster)
      if (!a.weg && !a.hof && (a.fest || a.typ === 'rasen'))
        E.dazu(W.organ && W.organ.inseln && a.poly.length > 36 ? a.poly.filter((p, i) => i % 3 === 0) : a.poly);
    }
    for (; E.ba < W.baeume.length; E.ba++) {
      const t = W.baeume[E.ba];
      // (a way keeps off the lowest boughs too, as far as there is room: gb_ideen.js passtPfl asks the same of a tree beside a way)
      E.dazu({
        x: t.x,
        y: t.y,
        r: t.tree ? clamp(0.42 * t.r, 0.45, 1.2) : t.woody ? clamp(0.8 * t.r, 0.6, 1.2) : 0.3,
      });
    }
    return E;
  }
  // the ground under a way stays free (W.gang – what passt() and passtFl() ask)
  function haltFrei(W, k, pad = 0.32) {
    const L = W.L,
      weitD = 2.5,
      K = F.kasten(k.L),
      nah = N.randVon(N.gleich(k.L, 0.5), true);
    // W.wegD: metres to the nearest edge of a way, up to 2.5 (plants ask that)
    if (!W.wegD) W.wegD = new Float32Array(L.n).fill(9);
    const i0 = Math.max(0, Math.floor((K[0] - weitD - L.x0) / 0.5)),
      i1 = Math.min(L.nx - 1, Math.ceil((K[1] + weitD - L.x0) / 0.5)),
      j0 = Math.max(0, Math.floor((K[2] - weitD - L.y0) / 0.5)),
      j1 = Math.min(L.ny - 1, Math.ceil((K[3] + weitD - L.y0) / 0.5));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const c = j * L.nx + i,
          d = nah(L.x0 + (i + 0.5) * 0.5, L.y0 + (j + 0.5) * 0.5, Math.max(W.wegD[c], pad) + k.b / 2) - k.b / 2;
        if (d < W.wegD[c]) W.wegD[c] = d;
        if (d < pad) W.gang[c] = 1;
      }
  }
  const torVon = W => {
    const t = W.L.tor,
      m = [(W.L.box[0] + W.L.box[1]) / 2, (W.L.box[2] + W.L.box[3]) / 2],
      d = weit(t, m) || 1;
    return [t[0] + ((m[0] - t[0]) / d) * 0.4, t[1] + ((m[1] - t[1]) / d) * 0.4];
  };
  const mehr = (a, b) => (a && b ? [...a, ...b.slice(1)] : null);
  // ---------------- free forms join the garden ----------------
  const ALT = { beet: 'stauden', wiese: 'wiese', rasen: 'rasen', platz: 'kies', teich: 'teich', huegel: 'wiese' };
  const BEGEHBAR = new Set(['wiese', 'rasen', 'kies', 'platten', 'mulchweg']);
  const belege = (W, e, pad) => polyZellen(W.L, e.poly, pad, k => void (W.bel[k] = 1));
  // an area (or a line) given by its few points. extra: { typ: what it is to the rules of the generator, hof, fest, weg, pad }
  function legForm(W, art, P, o, st, extra = {}) {
    const its = N.ding(art, P, o);
    // a mound as high as its width carries, not as high as one would like it (gb_huegel.js: earth lies still at one in two)
    if (art === 'huegel')
      for (const it of its)
        if (it.typ === 'huegel-frei') {
          const h = GBHUEGEL.feld(it.o.f, it.o.h ?? it.o.hoch ?? 0.4).hoch;
          it.o = Object.assign({}, it.o, { h: Math.max(0.2, Math.floor(h * 20 + 0.2) / 20) });
          delete it.o.hoch;
        }
    const U = N.umriss(art, P, o.b, o.muend),
      m = F.mitte(U),
      typ = extra.typ || (art === 'beet' && o.pflanzung === 'gemuese' ? 'gemuese' : ALT[art]) || art,
      e = {
        it: null,
        its,
        art,
        typ,
        form: P,
        o,
        poly: U,
        cx: m[0],
        cy: m[1],
        rad: Math.max(...U.map(p => weit(p, m))),
        klein: true,
        st: st || '',
        fest: extra.fest ?? !BEGEHBAR.has(typ),
      };
    if (extra.hof) e.hof = true;
    if (extra.weg) e.weg = true;
    for (const it of its) {
      it.st = st || '';
      W.items.push(it);
    }
    e.it = its[0] || { typ: art, x: r1(m[0]), y: r1(m[1]), az: 90, o: {}, st: st || '', ohne: true };
    W.flaechen.push(e);
    if (W.bel) belege(W, e, extra.pad ?? 0.5);
    return e;
  }
  // may an area lie here? U: its outline. q: { rand: metres to the border, bach: to the brook's axis, luft: to what stands, fuge: to what lies,
  // ueber: things it may lie under, aus: areas it may touch, gangOk, pfadOk: on ways, on the trails of today, stammOk: up to a trunk (v27-insel) }
  function passtForm(W, typ, U, q = {}) {
    const L = W.L,
      E = umwelt(W),
      weich = typ === 'wiese' || typ === 'rasen',
      weg = typ === 'kies' || typ === 'platten',
      mask =
        BIT.BAUT |
        BIT.RES |
        BIT.DING |
        BIT.ORT |
        BIT.BACH |
        (weich || q.stammOk ? 0 : BIT.STAMM) |
        (weg || q.pfadOk ? 0 : BIT.WEG),
      rand = q.rand ?? 0.6,
      bach = q.bach ?? (typ === 'wiese' ? 0 : 10.35),
      luft = q.luft ?? 0.3,
      fuge = q.fuge ?? 0.08,
      gang = q.gangOk ? null : W.gang;
    for (const p of U)
      if (
        E.innen(p[0], p[1]) < rand ||
        E.bach(p[0], p[1]) < bach ||
        (q.klar !== undefined && E.klar(p[0], p[1]) < q.klar)
      )
        return false;
    if (!polyZellen(L, U, 0, k => (L.inn[k] && !(L.blk[k] & mask) && !(gang && gang[k]) ? undefined : false)))
      return false;
    const K = F.kasten(U),
      fern = (x, y, r) => x + r < K[0] || x - r > K[1] || y + r < K[2] || y - r > K[3];
    // (the raster of half metres is coarse: a hand's breadth to every wall of today is asked exactly)
    for (const b of [...L.site.buildings, ...(L.site.reserve || [])]) if (N.nahe(U, b.foot, 0.12)) return false;
    for (const s of W.stand) {
      if (q.ueber && q.ueber.includes(s)) continue;
      if (fern(s.cx, s.cy, s.rad + luft)) continue;
      if (N.nahe(U, s.poly, luft)) return false;
      if (s.vor && !weg && !weich && N.nahe(U, s.vor, 0)) return false;
    }
    for (const a of W.flaechen) {
      if (q.aus && q.aus.includes(a)) continue;
      if (fern(a.cx, a.cy, a.rad + fuge)) continue;
      if (N.nahe(U, a.poly, fuge)) return false;
    }
    if (!weich && !q.stammOk)
      for (const t of W.baeume) {
        if (fern(t.x, t.y, 0.6)) continue;
        if (inP([t.x, t.y], U) || edgeDist(t.x, t.y, U) < (weg ? 0.3 : 0.5)) return false;
      }
    return true;
  }
  // ---------------- the ways ----------------
  const wahlWeg = (W, art) =>
    Object.assign({ b: 0.85, belag: 'mulch', rand: 'weich' }, W.organ.neben, art === 'haupt' ? W.organ.weg : null);
  function weg(W, k, art, st) {
    const E = umwelt(W),
      w = wahlWeg(W, art),
      m = N.platz(E, k.L);
    k.art = art;
    k.b = r1(clamp(Math.min(k.b, 2 * (m - 0.03)), 0.6, 3));
    k.belag = k.belag || w.belag;
    k.rand = k.rand || w.rand;
    k.st = st || '';
    k.muend = art !== 'haupt' && k.belag !== 'gras' && k.belag !== 'tritt'; // (where it leaves its main path it widens like a funnel)
    W.wege.push(k);
    haltFrei(W, k);
    return k;
  }
  // the main path: gate → … → workshop. It passes the garden's main piece and swings once the other way where there is room
  function rueckgrat(W) {
    const L = W.L,
      O = W.organ,
      b = O.weg.b,
      doors = L.site.doors || [],
      werk = doors.find(d => d.key === 'werkstatt'),
      tor = torVon(W);
    W.wege = [];
    W.E = W.wegD = null;
    const E = umwelt(W);
    if (!W.gang) W.gang = new Uint8Array(L.n);
    W.G = { tor: 0 }; // (what anschluss() asks)
    let ende = W.werkZiel || (werk ? [werk.ax, werk.ay] : null),
      richtung = null;
    if (ende && werk && !W.werkZiel) {
      const d = weit([werk.x, werk.y], ende) || 1;
      richtung = [(werk.x - ende[0]) / d, (werk.y - ende[1]) / d];
    }
    if (!ende) ende = [(L.box[0] + L.box[1]) / 2, L.box[2] + 6];
    const s = o => N.suche(E, o.von, o.nach, { b, pfad: 0.75 }),
      g0 = s({ von: [tor], nach: ende });
    if (!g0) return false;
    const l0 = F.laenge(g0),
      via = [],
      A = W.ankerE;
    let vz = 0,
      ya = null;
    if (A) {
      // beside the main piece, on the side the way comes by anyway, close enough to look at it
      const f = N.lot(g0, [A.cx, A.cy]),
        d = weit(f.p, [A.cx, A.cy]) || 1,
        u = d > 0.5 ? [(f.p[0] - A.cx) / d, (f.p[1] - A.cy) / d] : [A.cx > (L.box[0] + L.box[1]) / 2 ? -1 : 1, 0],
        r = A.rad * 0.82 + b / 2 + 1.1;
      if (d < r + 5) {
        via.push([A.cx + u[0] * r, A.cy + u[1] * r]);
        vz = Math.sign(u[0]) || 1;
        ya = A.cy;
      }
    }
    // one or two more bends where the garden is open: to the other side
    const oben = L.haus ? L.haus.ay - 6 : tor[1] - 12,
      n = 2;
    for (let i = 0; i < n; i++) {
      const y = oben + (ende[1] + 7 - oben) * ((i + 0.3 + 0.4 * W.R()) / n);
      if (ya !== null && Math.abs(y - ya) < 9) continue;
      const q = g0.reduce((a, p) => (Math.abs(p[1] - y) < Math.abs(a[1] - y) ? p : a), g0[0]),
        seite = vz ? -vz * (i % 2 && ya === null ? -1 : 1) : W.R() < 0.5 ? -1 : 1,
        h = (O.bogen ?? 3.2) * (0.7 + 0.6 * W.R());
      let gut = null;
      for (const f of [1, 0.7, 0.4, -0.5]) {
        const p = [q[0] + seite * h * f, y];
        if (E.klar(p[0], p[1]) > b / 2 + 1 && E.innen(p[0], p[1]) > 2.6) {
          gut = p;
          break;
        }
      }
      if (gut) {
        via.push(gut);
        vz = Math.sign(gut[0] - q[0]) || vz;
      }
    }
    via.sort((a, c) => N.lot(g0, a).s - N.lot(g0, c).s);
    // through them, as long as it stays a way and no detour – and wide enough for two side by side: where a wall or a trunk makes it narrow it swings
    // less, and if that does not help it leaves out a bend
    const nr = Math.floor(W.R() * 1000),
      breit = Math.min(b, 1.1) / 2 + 0.008; // (weg() keeps 3 cm to the narrowest spot and rounds to 10 cm)
    let k = null,
      luft = -1;
    const schwinge = R => {
      for (const f of [1, 0.5, 0]) {
        const t = N.kurs(E, R, {
            b,
            weit: (O.schwung ?? 0.7) * f,
            welle: O.welle ?? 9,
            ruhe: 46,
            k: nr,
            ende: richtung,
          }),
          q = t ? N.platz(E, t.L) : -1;
        if (q > luft + 0.004) {
          luft = q;
          k = t;
        }
        if (luft >= breit) break;
      }
    };
    for (let m = via.length; m >= -1 && luft < breit; m--) {
      const P = [tor, ...via.slice(0, Math.max(0, m)), ende];
      let R = m < 0 ? g0 : null;
      for (let i = 0; m >= 0 && i + 1 < P.length; i++) {
        const t = s({ von: [P[i]], nach: P[i + 1] });
        if (!t) {
          R = null;
          break;
        }
        R = R ? mehr(R, t) : t;
      }
      if (R && (m < 0 || F.laenge(R) < l0 * 1.22 + 2)) schwinge(R);
    }
    // … and round the other side of the house where nothing helps: past the garage in the west when a chair stands in the gap to the hut
    const eng = [];
    for (let v = 0; v < 2 && k && luft < breit; v++) {
      const G = F.laenge(k.L);
      let l = 0,
        e = null;
      k.L.forEach((p, i) => {
        if (i) l += weit(p, k.L[i - 1]);
        const q = l > 1 && l < G - 1 ? E.klar(p[0], p[1]) : 9;
        if (!e || q < e.q) e = { p, q };
      });
      eng.push(e.p);
      const R = N.suche(E, [tor], ende, {
        b,
        pfad: 0.5,
        kost: (x, y) => (eng.some(p => weit(p, [x, y]) < 1.8) ? 60 : 0),
      });
      if (!R || F.laenge(R) > l0 * 1.4 + 4) break;
      schwinge(R);
    }
    if (!k) return false;
    weg(W, k, 'haupt', 'haupt');
    return true;
  }
  // a side path from the net to p. o: { art, b, ende: the direction it arrives in, hof: the outline of the place it ends in, max, pfad, st }
  function zweig(W, p, o = {}) {
    const E = umwelt(W),
      w = wahlWeg(W, o.art || 'neben'),
      b = o.b || w.b;
    let r = N.suche(
      E,
      W.wege.map(k => k.L),
      p,
      { b, pfad: o.pfad ?? 0.8, max: o.max || 60 }
    );
    if (!r) return null;
    if (o.hof) {
      // it ends just inside the place's edge
      const i = r.findIndex(q => inP(q, o.hof));
      if (i === 0) return { da: true };
      if (i > 0) {
        let a = r[i - 1],
          z = r[i];
        for (let m = 0; m < 6; m++) {
          const h = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
          if (inP(h, o.hof)) z = h;
          else a = h;
        }
        const d = weit(r[i], z) || 1,
          t = Math.min(1, 0.4 / d);
        r = [...r.slice(0, i), [z[0] + (r[i][0] - z[0]) * t, z[1] + (r[i][1] - z[1]) * t]];
      }
    }
    if (F.laenge(r) < 1.1 || !W.wege.length) return { da: true };
    let v = W.wege[0],
      bd = 1e9;
    for (const k of W.wege) {
      const l = N.lot(k.L, r[0]);
      if (l.d < bd) {
        bd = l.d;
        v = k;
      }
    }
    const G = F.laenge(r),
      g = N.gabel(E, v, r, {
        b,
        weit: Math.min(0.5, G * 0.05) * (W.organ.schwung ?? 0.7) * 1.4,
        welle: 7,
        k: Math.floor(W.R() * 1000),
        ende: o.ende,
        ruhe: G > 9 ? 26 : 14,
      });
    if (!g || F.laenge(g.L) < 0.8) return { da: true };
    g.b = b;
    if (o.belag) g.belag = o.belag;
    if (o.rand) g.rand = o.rand;
    return weg(W, g, o.art || 'neben', o.st);
  }
  // where a place wants its path to end: a door's threshold, the edge of a terrace
  function zielOrt(W, z) {
    const s = W.stand.find(e => e.tuer && weit(e.tuer, z.p) < 0.05);
    if (s && s.B && s.B.foot && s.B.foot.door) {
      const f = s.B.foot,
        m = (f.door[0] + f.door[1]) / 2;
      return { p: ort(s.it, m, f.hy + f.ver + 0.55), ende: richt(s.it.az + 90) };
    }
    const a = W.flaechen.find(e => e.hof && inP(z.p, e.poly));
    if (a) return { p: z.p, hof: a.poly };
    return { p: z.p };
  }
  function anschluss(W, nochmal) {
    if (!W.wege || !W.wege.length) return;
    const Z = W.ziele.filter(z => z.da === undefined || (nochmal && z.da === 0));
    for (const z of Z.sort((a, b) => b.g - a.g)) {
      // a place as large as a grove needs no path to its middle: one that passes it will do
      if (z.r >= 4 && W.wege.some(k => N.randD(k.L, z.p[0], z.p[1], true) < z.r + 0.5)) {
        z.da = 1;
        continue;
      }
      const o = zielOrt(W, z),
        max = z.g > 1 ? 70 : 40;
      const wie = z.art === 'pfad' && W.organ.pfad ? W.organ.pfad : null; // (a mown way to the water)
      let k = zweig(W, o.p, {
        ende: o.ende,
        hof: o.hof,
        max,
        b: wie ? wie.b : z.g > 1 ? 1 : undefined,
        belag: wie ? wie.belag : undefined,
        st: z.st,
      });
      if (!k && o.ende) k = zweig(W, z.p, { max, st: z.st });
      z.da = k ? 1 : 0;
    }
  }
  // the rest of the net: the doors of today, a round for a stroll; then the ways become things
  function wege(W) {
    if (!W.wege || !W.wege.length) return 0;
    anschluss(W, true);
    const L = W.L,
      O = W.organ,
      offen = W.ziele.filter(z => !z.da).length;
    for (const d of L.site.doors || []) {
      if (d.key === 'werkstatt') continue;
      const v = [d.x - d.ax, d.y - d.ay],
        l = Math.hypot(v[0], v[1]) || 1;
      zweig(W, [d.ax + v[0] * 0.55, d.ay + v[1] * 0.55], {
        ende: [v[0] / l, v[1] / l],
        max: 26,
        pfad: 1,
        st: 'tuer',
      });
    }
    const bp = (L.site.orte || []).find(q => q.k === 'bachplatz');
    if (bp && W.wegZumBach !== false) {
      const t = torVon(W),
        d = weit(t, [bp.x, bp.y]) || 1;
      zweig(W, [bp.x + ((t[0] - bp.x) / d) * bp.r * 0.8, bp.y + ((t[1] - bp.y) / d) * bp.r * 0.8], {
        max: 14,
        b: 0.7,
        belag: O.pfad ? O.pfad.belag : undefined,
        st: 'bach',
      });
    }
    if (O.runde) runde(W);
    let lang = 0;
    for (const k of W.wege) {
      lang += F.laenge(k.L);
      const wahl = { b: k.b, belag: k.belag, rand: k.rand, muend: k.muend ? 'anfang' : undefined },
        e = legForm(W, 'weg', k.p, wahl, 'weg', {
          typ: k.belag === 'kies' || k.belag === 'splitt' ? 'kies' : k.belag === 'mulch' ? 'mulchweg' : 'platten',
          weg: true,
        });
      e.kurs = k;
      k.e = e;
    }
    W.wegLang = Math.round(lang);
    W.wegOffen = offen;
    W.netz = null;
    return W.wegLang;
  }
  // a round: from the end of a side path that leads to a place back to the net further down – mown through the meadow
  function runde(W) {
    const E = umwelt(W),
      w = W.organ.pfad || { belag: 'gras', b: 0.8 },
      out = [];
    for (const k of W.wege.slice(1)) {
      if (['tuer', 'bach', ''].includes(k.st)) continue;
      const z = k.L[k.L.length - 1];
      for (const h of W.wege) {
        if (h === k) continue;
        const G = F.laenge(h.L);
        for (let s = 2; s < G - 2; s += 1) {
          const d = weit(N.bei(h.L, s).p, z);
          if (d < 6 || d > 20) continue;
          // how far one walks today from there to there
          const um = Math.abs(s - (k.von === h ? k.s : 0)) + F.laenge(k.L);
          if (um < d * 1.9) continue;
          out.push({ k, h, s, d, w: Math.min(um, 40) / d - Math.abs(d - 11) * 0.12 });
        }
      }
    }
    out.sort((a, b) => b.w - a.w);
    for (const c of out.slice(0, 5)) {
      const p = N.bei(c.h.L, c.s).p,
        z = c.k.L[c.k.L.length - 1],
        r = N.suche(E, [p], z, { b: w.b, pfad: 0, max: c.d * 1.5 });
      if (!r) continue;
      const g = N.gabel(E, c.h, r, { b: w.b, weit: 0.8, welle: 7, k: Math.floor(W.R() * 999), ruhe: 22 });
      if (!g) continue;
      // it ends where it meets the path it leads to and does not run on beside or over it
      const L = N.gleich(g.L, 0.25),
        i = L.findIndex(
          (q, j) => j > 10 && W.wege.some(k => k !== c.h && N.randD(k.L, q[0], q[1], true) < k.b / 2 + 0.1)
        );
      if (i > 0 && i < L.length - 1) {
        g.L = L.slice(0, i + 1);
        g.p = N.gleich(g.L, 1.7);
      }
      if (F.laenge(g.L) < 5) continue;
      g.b = w.b;
      g.belag = w.belag;
      g.rand = w.rand || 'weich';
      weg(W, g, 'pfad', 'runde');
      W.rundweg = true;
      return g;
    }
    return null;
  }
  // before anything is set: the last stretch to the workshop is narrow – it stays open
  function zugang(W) {
    const L = W.L,
      werk = (L.site.doors || []).find(d => d.key === 'werkstatt');
    W.E = W.wegD = null;
    W.gang = new Uint8Array(L.n);
    if (!werk) return;
    const r = N.suche(umwelt(W), [torVon(W)], [werk.ax, werk.ay], { b: W.organ.weg.b, pfad: 0.75 });
    if (!r) return;
    let s = 0;
    const T = [];
    for (let i = r.length - 1; i > 0 && s < 15; i--) {
      s += weit(r[i], r[i - 1]);
      T.push(r[i]);
    }
    if (T.length > 1) haltFrei(W, { L: T, b: W.organ.weg.b });
  }
  // ---------------- beds along the ways ----------------
  // the bends of a way: [{ s, v: 1 it turns to its left, −1 to its right, w: how much (radians within 6 m) }], the strongest first
  function kurven(k) {
    const L = N.gleich(k.L, 0.5),
      n = L.length,
      G = F.laenge(k.L),
      H = L.map((p, i) => {
        const a = L[Math.max(0, i - 2)],
          b = L[Math.min(n - 1, i + 2)];
        return Math.atan2(b[1] - a[1], b[0] - a[0]);
      }),
      T = H.map((_, i) =>
        i < 6 || i > n - 7 ? 0 : Math.atan2(Math.sin(H[i + 6] - H[i - 6]), Math.cos(H[i + 6] - H[i - 6]))
      ),
      out = [];
    for (let i = 4; i < n - 4; i++) {
      const v = Math.abs(T[i]);
      if (v < 0.26) continue;
      let max = true;
      for (let j = Math.max(0, i - 7); j <= Math.min(n - 1, i + 7) && max; j++)
        if (Math.sign(T[j]) === Math.sign(T[i]) && (Math.abs(T[j]) > v || (Math.abs(T[j]) === v && j < i))) max = false;
      if (max) out.push({ s: (G * i) / (n - 1), v: Math.sign(T[i]), w: v });
    }
    return out.sort((a, b) => b.w - a.w);
  }
  // the ground for beds: off everything, off the other ways, out of the strip at the brook
  function beetGrund(W, k, rand = 0.9) {
    const E = umwelt(W),
      G = (W.wege || []).filter(h => h !== k),
      A = W.flaechen
        .filter(a => !a.weg)
        .map(a => ({ cx: a.cx, cy: a.cy, rad: a.rad, typ: a.typ, aussen: N.aussenVon(a.poly) })),
      // under a planned crown only what bears the shade – as long as the beds know no such planting, they keep out of it
      B = N.kennt('beet', 'pflanzung', 'schatten') ? [] : W.baeume.filter(t => t.tree);
    return (x, y) => {
      let c = Math.min(E.klar(x, y), E.innen(x, y) - rand + 0.45, E.bach(x, y) - 10.4 + 0.45);
      if (c <= 0) return c;
      for (const t of B) c = Math.min(c, Math.hypot(t.x - x, t.y - y) - t.r + 0.35);
      for (const h of G) c = Math.min(c, N.wegRand(h, x, y) + 0.1);
      for (const a of A) {
        if (Math.hypot(a.cx - x, a.cy - y) > a.rad + 3) continue;
        c = Math.min(c, a.aussen(x, y, c) + (a.typ === 'wiese' || a.typ === 'rasen' ? 0 : 0.1));
      }
      for (const s of W.stand) if (s.vor && inP([x, y], s.vor)) return -1;
      return c;
    };
  }
  // (v25-stimmig: O.beet = [the garden's own planting, the one beside its main piece]. The first comes back in every bed – before, the beds took turns and
  // no garden had a colour of its own –, the second stands only round the place that carries the garden; under a crown and in the shade grow ferns.
  // v25-sinn: counted with the sun of today, 's6h' – the pavilion that is not there made shade beds in full sun –, and ferns and hostas scorch in the sun of a
  // whole day: there only under a crown that is planned)
  function pflanzungFuer(W, p) {
    const L = W.organ.beet || ['stauden'],
      A = W.ankerE,
      std = feld(W, 's6h', p[0], p[1]);
    if (
      std < 5.5 ||
      (std <= 8 && feld(W, 'krD', p[0], p[1]) < -0.8) ||
      W.baeume.some(t => t.tree && weit([t.x, t.y], p) < t.r + 0.4)
    )
      return W.organ.schatten || 'schatten'; // (v27-insel: a forest garden has its own)
    // (v27-insel: in a garden of islands these and the feet of the trees have the first, the beds along the way the second – what flowers for the bumblebees)
    const art = L[1] && (W.organ.inseln || (A && weit([A.cx, A.cy], p) < A.rad + 4.5)) ? L[1] : L[0];
    return art === 'schatten' && std > 8 ? L.find(q => q !== 'schatten') || 'stauden' : art;
  }
  // clouds of perennials: the back of a bed in soft lobes
  const wolke = (n, k) => t => 0.84 + 0.3 * Math.abs(Math.sin(Math.PI * n * t + rnd(3, k)));
  STUECK.wegbeete = W => {
    const O = W.organ,
      soll = Math.round((O.beete ?? 4) * (0.6 + 0.6 * W.dichte)),
      cand = [];
    for (const k of W.wege) {
      if (k.art === 'pfad') continue;
      for (const c of kurven(k)) cand.push({ k, s: c.s, v: c.v, w: c.w + (k.art === 'haupt' ? 0.5 : 0) });
      // the wedge where a side path leaves
      if (k.von && F.laenge(k.L) > 5) {
        const a = N.bei(k.L, 1.5).p,
          l = N.lot(k.von.L, a),
          T = N.bei(k.von.L, l.s).v,
          links = T[0] * (a[1] - l.p[1]) - T[1] * (a[0] - l.p[0]) > 0 ? 1 : -1;
        cand.push({ k, s: Math.min(4.5, F.laenge(k.L) * 0.45), v: -links, w: 0.55, keil: true });
      }
    }
    // (altlasten: with a building moved into its way a garden may have no main path – then no borders along it)
    if (O.rabatten && W.wege.length) {
      const G = F.laenge(W.wege[0].L);
      for (let q = 4, i = 0; q < G - 4; q += 4.2, i++)
        for (const v of [1, -1]) cand.push({ k: W.wege[0], s: q, v, w: 0.2 + 0.1 * rnd(i, W.seed + v), rab: true });
    }
    // most of them where one sits or arrives: a bed is there to be looked at (the gardens to feel at home in; the eight styles stay as they were looked at)
    for (const c of O.licht ? cand : []) {
      const p = N.bei(c.k.L, c.s).p;
      let d = 99;
      for (const z of W.ziele) if (z.g > 1) d = Math.min(d, weit(z.p, p));
      c.w += d < 9 ? 0.3 : d < 14 ? 0.12 : 0;
    }
    cand.sort((a, b) => b.w - a.w);
    const gelegt = [];
    let m2 = 0;
    for (const c of cand) {
      if (gelegt.length >= soll) break;
      const p = N.bei(c.k.L, c.s).p;
      if (gelegt.some(g => weit(g.p, p) < (O.rabatten && g.v !== c.v ? 2 : 6.5))) continue;
      const nr = gelegt.length,
        lang = c.keil ? 3 : 2.6 + 2.2 * rnd(nr, W.seed + 3) + (c.k.art === 'haupt' ? 0.8 : 0),
        tief = (c.keil ? 1.6 : 1.7 + 0.9 * rnd(nr, W.seed + 7)) * (O.beetTief ?? 1),
        P = N.amWeg(umwelt(W), c.k, c.s - lang, c.s + lang, c.v, tief, {
          klar: beetGrund(W, c.k),
          fuge: 0.1,
          profil: O.wolken ? wolke(3, W.seed + nr) : null,
        });
      if (!P) continue;
      const U = N.umriss('beet', P);
      if (
        F.inhalt(U) < 3 ||
        !passtForm(W, 'stauden', U, { gangOk: true, fuge: 0.04, luft: 0.3, rand: 0.7, pfadOk: true })
      )
        continue;
      const e = legForm(
        W,
        'beet',
        P,
        { pflanzung: pflanzungFuer(W, F.mitte(U)), rand: O.beetRand || 'weich' },
        'wegbeete'
      );
      m2 += F.inhalt(U);
      gelegt.push({ p, e, v: c.v });
    }
    if (!gelegt.length) return false;
    W.stuecke.push('wegbeete');
    satz(
      W,
      6,
      `${gelegt.length === 1 ? 'Ein Beet liegt' : gelegt.length + ' Beete liegen'} in den Bögen der Wege (zusammen ${de(m2, 0)} m²): jeder Bogen hat so seinen Grund, und dahinter kommt etwas Neues in Sicht.`
    );
    return true;
  };
  // ---------------- meadows and lawn ----------------
  // metres of free ground at a point for something that lies: off the ways (a mown edge), off beds and things
  function wiesenGrund(W, typ) {
    const E = umwelt(W),
      L = W.L,
      saum = typ === 'rasen' ? 0.12 : 0.45,
      S = 0.5,
      K = [L.box[0] - 0.5, L.box[1] + 0.5, L.box[2] - 0.5, L.box[3] + 0.5],
      nx = Math.ceil((K[1] - K[0]) / S) + 1,
      ny = Math.ceil((K[3] - K[2]) / S) + 1,
      A = new Float32Array(nx * ny).fill(-1),
      site = L.site,
      bauten = [...(site.buildings || []), ...(site.reserve || [])].map(b => ({ P: b.foot, luft: 0.7 }));
    for (const s of W.stand) bauten.push({ P: s.poly, luft: s.typ === 'insektenhotel' ? 0 : 0.6 });
    for (const q of site.things || [])
      bauten.push({
        P: [
          [q[0], q[2]],
          [q[1], q[2]],
          [q[1], q[3]],
          [q[0], q[3]],
        ],
        luft: 0.5,
      });
    for (const a of W.flaechen)
      if (!a.weg) bauten.push({ P: a.poly, luft: a.typ === 'wiese' || a.typ === 'rasen' ? 0.9 : 0.35 });
    for (const b of bauten) {
      const k = F.kasten(b.P);
      b.K = [k[0] - 4, k[1] + 4, k[2] - 4, k[3] + 4];
      b.aussen = N.aussenVon(b.P);
    }
    const G = W.wege.map(k => ({ nah: N.randVon(N.gleich(k.L, 0.7), true), b: k.b / 2 + saum, K: F.kasten(k.L) }));
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = K[0] + i * S,
          y = K[2] + j * S;
        let c = E.innen(x, y) - 0.9;
        if (c < -1) continue;
        c = Math.min(c, E.bach(x, y) - (typ === 'rasen' ? 10.4 : E.G.ditch + 1));
        for (const b of bauten) {
          if (c <= -0.5) break;
          if (x < b.K[0] || x > b.K[1] || y < b.K[2] || y > b.K[3]) continue;
          c = Math.min(c, b.aussen(x, y, c + b.luft) - b.luft);
        }
        for (const g of G) {
          if (c <= -0.5) break;
          if (x < g.K[0] - 5 || x > g.K[1] + 5 || y < g.K[2] - 5 || y > g.K[3] + 5) continue;
          c = Math.min(c, g.nah(x, y, c + g.b) - g.b);
        }
        for (const o of site.orte || []) c = Math.min(c, Math.hypot(x - o.x, y - o.y) - o.r - 0.4);
        // (v25-stimmig: a lawn stops before the hazel and elder of today, a meadow grows on under them)
        if (typ === 'rasen') for (const b of site.busch || []) c = Math.min(c, Math.hypot(x - b[0], y - b[1]) - 0.8);
        A[j * nx + i] = c;
      }
    const lies = (x, y) => {
      const u = (x - K[0]) / S,
        v = (y - K[2]) / S,
        i = Math.floor(u),
        j = Math.floor(v);
      if (i < 0 || j < 0 || i + 1 >= nx || j + 1 >= ny) return -1;
      const a = u - i,
        b = v - j,
        k = j * nx + i;
      return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + nx] * (1 - a) + A[k + nx + 1] * a) * b;
    };
    return { A, K, nx, ny, S, lies };
  }
  // the largest free shapes, one after the other: each follows the middle of its garden room, its edge keeps off everything by the same measure.
  // o: { n, min (m²), breit: half its widest, lang, wo(x, y), wahl(nr, U) → the options } → the entries
  function fuelle(W, typ, o, st) {
    const { A, K, nx, S, lies } = wiesenGrund(W, typ),
      out = [];
    for (let nr = 0, tr = 0; nr < o.n && tr < o.n * 3; tr++) {
      let bk = -1,
        bw = o.minR || 1.2;
      for (let k = 0; k < A.length; k++) {
        if (A[k] <= bw) continue;
        if (o.wo && !o.wo(K[0] + (k % nx) * S, K[2] + Math.floor(k / nx) * S)) continue;
        bw = A[k];
        bk = k;
      }
      if (bk < 0) break;
      const c = [K[0] + (bk % nx) * S, K[2] + Math.floor(bk / nx) * S];
      // along the ridge of the free ground, both ways
      let best = null;
      for (let a = 0; a < Math.PI - 0.01; a += Math.PI / 12) {
        const u = [Math.cos(a) * 2.5, Math.sin(a) * 2.5],
          v = lies(c[0] + u[0], c[1] + u[1]) + lies(c[0] - u[0], c[1] - u[1]);
        if (!best || v > best.v) best = { v, a };
      }
      const grat = [c];
      for (const vz of [0, Math.PI]) {
        let p = c,
          a = best.a + vz,
          l = 0;
        while (l < (o.lang || 6)) {
          let z = null;
          for (let da = -0.7; da <= 0.71; da += 0.14) {
            const q = [p[0] + Math.cos(a + da) * 0.7, p[1] + Math.sin(a + da) * 0.7],
              v = lies(q[0], q[1]) - 0.12 * Math.abs(da);
            if (o.wo && !o.wo(q[0], q[1])) continue;
            if (!z || v > z.v) z = { v, q, a: a + da };
          }
          if (!z || z.v < Math.max(0.9, bw * 0.45)) break;
          p = z.q;
          a = z.a;
          l += 0.7;
          if (vz) grat.unshift(p);
          else grat.push(p);
        }
      }
      const R = o.breit || 4.2,
        phase = W.seed * 0.37 + nr * 5.1,
        G = grat.length > 1 ? grat : [c, [c[0] + 0.1, c[1]]],
        f = (x, y) => {
          const g = lies(x, y);
          if (g <= -0.4) return g;
          const r = R * (0.82 + 0.14 * Math.sin(x * 0.55 + phase) + 0.1 * Math.sin(y * 0.47 - phase));
          return N.smin(g, r - N.randD(G, x, y, true), 0.8);
        },
        k0 = F.kasten(grat),
        P = N.form(f, [k0[0] - R - 1, k0[1] + R + 1, k0[2] - R - 1, k0[3] + R + 1], {
          q: 0.4,
          min: o.min || 8,
          tol: 0.12,
          weich: 9,
          darf: lies,
        });
      let e = null;
      if (P && P.length > 3) {
        const U = N.umriss(typ, P);
        if (F.inhalt(U) >= (o.min || 8) && !F.kreuzt(U) && U.every(p => lies(p[0], p[1]) > -0.2))
          e = legForm(W, typ, P, o.wahl ? o.wahl(nr, U) : {}, st, { pad: 0.6 });
      }
      // what is taken is no more free (a shape that did not pass leaves its middle out of the next try)
      const an = e && N.aussenVon(e.poly);
      for (let k = 0; k < A.length; k++) {
        if (A[k] <= 0) continue;
        const x = K[0] + (k % nx) * S,
          y = K[2] + Math.floor(k / nx) * S;
        if (e) {
          if (Math.hypot(x - e.cx, y - e.cy) < e.rad + 5)
            A[k] = Math.min(A[k], an(x, y, A[k] + 0.9) - (typ === 'rasen' ? 0.8 : 0.9));
        } else if (Math.hypot(x - c[0], y - c[1]) < 1.6) A[k] = -1;
      }
      if (e) {
        out.push(e);
        nr++;
      }
    }
    return out;
  }
  // (v25-stimmig: O.wiese = [the garden's own meadow, the one between the gate and the house]: two kinds side by side looked like patchwork)
  const wiesenWahl = W => {
    const L = W.organ.wiese || ['bunt'],
      T = W.L.tor;
    return (nr, U) => ({ wiese: L[1] && T && weit(F.mitte(U), T) < 12 ? L[1] : L[0] });
  };
  // the strip at the brook: only meadow (no fertiliser in the ten metres beside the water)
  STUECK.bachwiese = W => {
    const E = umwelt(W),
      L = fuelle(
        W,
        'wiese',
        {
          n: W.dichte > 0.5 ? 3 : 2,
          min: 7,
          breit: 3.4,
          lang: 7,
          wo: (x, y) => E.bach(x, y) < 14,
          wahl: wiesenWahl(W),
        },
        'bachwiese'
      );
    if (!L.length) return false;
    W.stuecke.push('bachwiese');
    satz(
      W,
      3,
      'Am Bach bleibt ein Streifen Blumenwiese: im Gewässerrandstreifen wird nicht gedüngt, zweimal im Jahr gemäht.'
    );
    return true;
  };
  STUECK.wiesen = W => {
    if (W.fuell === 'kies') return false;
    const typ = W.fuell === 'rasen' ? 'rasen' : 'wiese',
      L = fuelle(
        W,
        typ,
        {
          n: W.organ.wiesen ?? 4,
          min: 12,
          breit: 4.6,
          lang: 8,
          minR: 1.5,
          wo: (x, y) => feld(W, 'dB', x, y) >= 10,
          wahl: typ === 'wiese' ? wiesenWahl(W) : null,
        },
        'wiesen'
      );
    if (!L.length) return false;
    W.stuecke.push('wiesen');
    const m2 = L.reduce((s, e) => s + F.inhalt(e.poly), 0);
    satz(
      W,
      4,
      typ === 'rasen'
        ? `Der Rasen (${de(m2, 0)} m²) fließt in weichen Bögen zwischen den Wegen und Beeten hindurch.`
        : `${L.length === 1 ? 'Eine Blumenwiese folgt' : L.length + ' Blumenwiesen folgen'} den Bögen der Wege (${de(m2, 0)} m²), ringsum ein gemähter Streifen – ein- bis zweimal im Jahr mähen genügt.`
    );
    return true;
  };
  function restFuellen(W) {
    if (W.fuell === 'kies') return 0;
    const typ = W.fuell === 'rasen' ? 'rasen' : 'wiese',
      L = fuelle(
        W,
        typ,
        {
          n: W.organ.rest ?? 3,
          min: 9,
          breit: 3.4,
          lang: 6,
          minR: 1.25,
          wahl: typ === 'wiese' ? wiesenWahl(W) : null,
        },
        'rest'
      );
    if (L.length) W.rest = { n: L.length, m2: L.reduce((s, e) => s + F.inhalt(e.poly), 0) };
    return L.length;
  }
  // ---------------- hedges along the border ----------------
  // runs along the border, `innen` metres inside it in a calm wave (never nearer), where rang(p) allows it.
  // o: { innen, welle, b, minL, maxL, luecke } → [{ L, g }], the best first
  function randLinie(W, rang, o) {
    const L = W.L,
      E = umwelt(W),
      B = N.gleich([...L.site.boundary, L.site.boundary[0]], 0.7),
      n = B.length - 1,
      ok = p => {
        const k = L.idx(p[0], p[1]);
        // (v25-stimmig, o.busch: where shrubs of today stand the hedge is there already)
        if (o.busch && (L.site.busch || []).some(b => Math.hypot(b[0] - p[0], b[1] - p[1]) < o.b / 2 + 1)) return false;
        return E.klar(p[0], p[1]) >= o.b / 2 + 0.25 && k >= 0 && !(W.gang && W.gang[k]) && !(L.blk[k] & BIT.STAMM);
      },
      pkt = [];
    for (let i = 0; i < n; i++) {
      const a = B[(i + n - 2) % n],
        b = B[(i + 2) % n],
        d = weit(a, b) || 1;
      let nx = -(b[1] - a[1]) / d,
        ny = (b[0] - a[0]) / d;
      if (E.innen(B[i][0] + nx * 0.6, B[i][1] + ny * 0.6) < E.innen(B[i][0] - nx * 0.6, B[i][1] - ny * 0.6)) {
        nx = -nx;
        ny = -ny;
      }
      const h = o.innen + o.welle * (0.5 + 0.5 * F.welle(i * 0.56, W.seed + 3));
      let p = [B[i][0] + nx * h, B[i][1] + ny * h];
      // (in a corner of the border the offset point may lie too near another edge)
      const d0 = E.innen(p[0], p[1]);
      if (d0 < o.innen + 0.02) p = [p[0] + nx * (o.innen + 0.04 - d0) * 1.3, p[1] + ny * (o.innen + 0.04 - d0) * 1.3];
      const g = rang(p),
        gut =
          g > -1e8 &&
          E.innen(p[0], p[1]) >= o.innen - 0.02 &&
          ok(p) &&
          !W.flaechen.some(
            q => Math.hypot(q.cx - p[0], q.cy - p[1]) < q.rad + 2 && N.aussen(q.poly, p[0], p[1]) < o.b / 2 + 0.2
          ) &&
          W.baeume.every(t => Math.hypot(t.x - p[0], t.y - p[1]) > (t.tree ? 1 : 0.8) + o.b / 2) &&
          W.stand.every(
            s => Math.hypot(s.cx - p[0], s.cy - p[1]) > s.rad + 3 || edgeDist(p[0], p[1], s.poly) > o.b / 2 + 0.6
          );
      pkt.push(gut ? { p, g } : null);
    }
    // the runs without a gap (the border is a ring)
    const start = Math.max(
        0,
        pkt.findIndex(q => !q)
      ),
      R = [];
    let lauf = [];
    for (let j = 0; j <= n; j++) {
      const q = pkt[(start + j) % n];
      if (q && (!lauf.length || weit(q.p, lauf[lauf.length - 1].p) < 1.8)) lauf.push(q);
      else {
        if (lauf.length * 0.7 >= o.minL) R.push(lauf);
        lauf = q ? [q] : [];
      }
    }
    if (lauf.length * 0.7 >= o.minL) R.push(lauf);
    // long runs get gaps: a hedge has bays, the view goes out
    const T = [];
    for (const r of R) {
      const max = Math.round((o.maxL || 18) / 0.7),
        m = Math.max(1, Math.ceil(r.length / max)),
        je = Math.floor(r.length / m);
      for (let j = 0; j < m; j++) {
        const s = r.slice(j * je, j === m - 1 ? r.length : (j + 1) * je - (o.luecke ?? 3));
        if (s.length * 0.7 >= o.minL) T.push({ L: s.map(q => q.p), g: s.reduce((x, q) => x + q.g, 0) / s.length });
      }
    }
    return T.sort((a, b) => b.g - a.g);
  }
  function legLinie(W, art, L, o, st) {
    const K = N.weich(N.gleich(L, 0.6), () => 9, 0, 0, 3),
      P = N.wenige(K, 0.1),
      U = N.umriss(art, P, o.b),
      // from the middle of the plants to the border (§ 45, § 47 ThürNRG)
      M = F.kurve(P, false, 0.4),
      E = umwelt(W);
    if (U.some(p => !inP(p, W.L.site.boundary)) || M.some(p => E.innen(p[0], p[1]) < (o.recht || 0))) return null;
    const oo = Object.assign({}, o);
    delete oo.recht;
    const typ = art === 'hecke' ? (o.hecke === 'wild' ? 'wildhecke' : 'hecke') : 'zaun',
      e = legForm(W, art, P, oo, st, { typ, fest: true, pad: 0.4 });
    e.lang = F.laenge(M);
    return e;
  }
  STUECK.wildhecke = W => {
    const fences = W.L.site.fences || [],
      soll = 14 + 22 * W.dichte,
      T = randLinie(
        W,
        p => {
          let d = 99;
          for (const f of fences) d = Math.min(d, N.randD(f, p[0], p[1], true));
          if (fences.length && d > 4) return -Infinity;
          return (
            feld(W, 's6', p[0], p[1]) * 0.1 + feld(W, 'ruhe', p[0], p[1]) - (feld(W, 'dB', p[0], p[1]) < 10 ? 2 : 0)
          );
        },
        { innen: 2, welle: 0.9, b: 1.5, minL: 5, maxL: 13, luecke: 4 }
      );
    let lang = 0;
    for (const t of T) {
      if (lang >= soll) break;
      const e = legLinie(W, 'hecke', t.L, { b: 1.5, h: 2.2, hecke: 'wild', recht: 1.92 }, 'wildhecke');
      if (e) lang += e.lang;
    }
    if (!lang) return false;
    W.stuecke.push('wildhecke');
    satz(
      W,
      4,
      `Am Zaun zur Weide wächst eine Wildobst-Hecke in Buchten (${de(lang, 0)} m): Hasel, Holunder, Hundsrose, Aronia – 2 m und mehr von der Grenze, dicht genug gegen die Ziegen.`
    );
    return true;
  };
  STUECK.sichthecke = W => {
    const S = X.sitze(W);
    if (!S.length) return false;
    const T = randLinie(
      W,
      p => {
        const d = Math.min(...S.map(s => Math.hypot(s.x - p[0], s.y - p[1])));
        return d > 18 ? -Infinity : -d + 6 * (1 - feld(W, 'ruhe', p[0], p[1]));
      },
      { innen: 1.1, welle: 0.45, b: 0.7, minL: 4, maxL: 12, luecke: 3, busch: true }
    );
    let lang = 0;
    for (const t of T) {
      if (lang >= 8 + 16 * W.dichte) break;
      const e = legLinie(W, 'hecke', t.L, { b: 0.7, h: 1.5, hecke: 'schnitt', recht: 1.02 }, 'sichthecke');
      if (e) lang += e.lang;
    }
    if (!lang) return false;
    W.stuecke.push('sichthecke');
    satz(
      W,
      3,
      `Eine Hecke in sanften Wellen (${de(lang, 0)} m, 1,5 m hoch) schirmt die Sitzplätze zum Nachbarhof ab – doppelt so weit von der Grenze, wie das Nachbarrecht verlangt.`
    );
    return true;
  };
  // ---------------- the pond ----------------
  // a kidney in the sun; in its bay a small round place with a bench, behind it the earth of the dig as a low mound
  STUECK.teichplatz = W => {
    const L = W.L,
      gr = W.dichte > 0.65 ? { w: 6.4, d: 4.6 } : W.dichte < 0.3 ? { w: 4, d: 3 } : { w: 5.4, d: 3.9 };
    for (const r of raumFuer(W, 'teichplatz', { sonne: 1.2, ruhe: 0.8, platz: 70 })) {
      const wert = (x, y) =>
          0.22 * feld(W, 's6', x, y) +
          0.14 * Math.min(8, feld(W, 'krD', x, y)) +
          0.8 * feld(W, 'ruhe', x, y) +
          0.1 * Math.min(7, feld(W, 'dG', x, y)) +
          0.06 * Math.min(8, feld(W, 'dBau', x, y)),
        t = suche(W, 'teich', gr, {
          flaeche: true,
          raum: r.i,
          az: [90, 180, 60, 120, 30, 150],
          rand: 3,
          luft: 2,
          wert,
          nimm: 3,
        });
      if (!t) continue;
      const T = { x: t.x, y: t.y, az: t.az },
        e = legForm(
          W,
          'teich',
          N.niere(gr.w, gr.d, W.seed, { bucht: 0.24 }).map(q => r2(ort(T, q[0], q[1]))),
          {},
          'teichplatz'
        );
      // the pond's own front is where its beach lies, the reeds stand at its back (gb_teich.js): the front to the bay with the bench
      for (const it of e.its)
        if (it.typ === 'teich-frei') {
          const q = F.legen(e.form, { zu: true, az: n360(kompass([e.cx, e.cy], ort(T, 0, gr.d)) - 90) });
          if (q) Object.assign(it, { x: q.x, y: q.y, az: q.az, o: Object.assign({}, it.o, q.o) });
        }
      r.last += 70;
      platz(W, 'teichplatz', e, r);
      W.ankerE = W.ankerE || e;
      // the bay looks along local +y: there one sits, the reeds stand on the other side
      const soll = ort(T, 0, gr.d / 2 + 1.5),
        bank = setz(
          W,
          'gartenbank',
          {},
          {
            box: [soll[0] - 1.5, soll[0] + 1.5, soll[1] - 1.5, soll[1] + 1.5],
            schritt: 0.5,
            az: [n360(t.az + 180)],
            nimm: 1,
            wert: (x, y) => -Math.hypot(x - soll[0], y - soll[1]),
          },
          'teichplatz'
        );
      let hof = null;
      if (bank) {
        // (the bench looks to its local +y – the water; the place reaches a little behind it, too)
        const m = ort(bank.it, 0, 0.3);
        for (const [w, d] of [
          [3.6, 2.6],
          [3, 2.2],
          [2.6, 1.9],
        ]) {
          const P = F.rund(w, d, W.seed + 1, { wellig: 0.05 }).map(q =>
              r2(ort({ x: m[0], y: m[1], az: t.az }, q[0], q[1]))
            ),
            U = N.umriss('platz', P);
          if (!passtForm(W, 'kies', U, { ueber: [bank], fuge: 0.05, rand: 1 })) continue;
          hof = legForm(W, 'platz', P, { belag: W.organ.platz || 'splitt', rand: 'weich' }, 'teichplatz', {
            hof: true,
          });
          break;
        }
        if (hof) ziel(W, [hof.cx, hof.cy], 1, 2);
        else ziel(W, ort(bank.it, 0, -1.1), 1);
      } else ziel(W, ort(T, 0, gr.d / 2 + 1), 1);
      // the dug earth: a low mound behind the water, seen from the bench
      let hg = null;
      if (N.da('huegel'))
        for (const [w, d] of [
          [gr.w + 1.4, 3.3],
          [gr.w + 1.4, 2.6],
          [gr.w - 0.4, 2.1],
        ]) {
          const c = ort(T, (rnd(3, W.seed) - 0.5) * 1.2, -gr.d / 2 - d / 2 - 0.5),
            H = N.niere(w, d, W.seed + 5, { bucht: 0.2 }).map(q => r2(ort({ x: c[0], y: c[1], az: t.az }, q[0], q[1]))),
            U = N.umriss('huegel', H);
          if (!passtForm(W, 'stauden', U, { rand: 1.2, fuge: 0.1, luft: 0.6 })) continue;
          hg = legForm(W, 'huegel', H, { hoch: 0.4, decke: 'wiese' }, 'teichplatz', { typ: 'wiese', fest: true });
          break;
        }
      // (written at the end: what grows at its edge by then)
      satz(W, 7, () => {
        const U = e.its.filter(it => it.typ === 'teich-frei').map(it => F.welt(it, F.umriss(it.o.f, { q: 0.4 })))[0];
        const am = U
            ? W.baeume
                .map(t => ({ n: t.p.name, d: X.edgeDist(t.x, t.y, U) - t.r }))
                .filter(t => t.d < 1.5)
                .sort((a, b) => a.d - b.d)
                .map(t => t.n)
            : [],
          wer = [...new Set(am)].slice(0, 3);
        return (
          `Der Teich liegt offen ${r.name}, geschwungen wie eine Niere: ` +
          (wer.length ? '' : `${de(X.naechst(W, e.cx, e.cy).krone, 0)} m bis zur nächsten Krone, `) +
          `${de(L.at(L.s6, e.cx, e.cy), 0)} Stunden Sonne im Juni` +
          (wer.length
            ? `, am Ufer ${[wer.slice(0, -1).join(', '), wer[wer.length - 1]].filter(Boolean).join(' und ')}`
            : '') +
          (bank ? `; die Bank in seiner Bucht schaut übers Wasser nach ${himmel(bank.it.az - 90)}` : '') +
          (hg ? `, dahinter ein flacher Hügel aus dem Aushub.` : '.')
        );
      });
      return true;
    }
    return false;
  };
  // ---------------- the seat: a round place in the evening sun, a bed curving round its back ----------------
  STUECK.sitzplatz = W => {
    const L = W.L,
      h = L.haus,
      O = W.organ,
      wert = (x, y) => {
        const d = h ? weit([x, y], [h.ax, h.ay]) : 8;
        return (
          0.5 * feld(W, 'ab', x, y) +
          0.08 * feld(W, 's6', x, y) -
          0.1 * Math.abs(d - 8) +
          0.4 * feld(W, 'ruhe', x, y) +
          0.07 * Math.min(6, feld(W, 'krD', x, y))
        );
      },
      arten = ((W.pal && W.pal.sitz) || ['sitzplatz', 'pergola']).filter(a => a !== 'deck' && !W.ohne.has(a));
    if (!arten.length) arten.push('sitzplatz');
    // (v25-stimmig: first where its round floor finds room, too – without it the seat stood on a bare square, with no bed in its back)
    const GROESSEN = [...arten.map(a => [a, 1]), ...arten.map(a => [a, 0.84])];
    for (const [art, kl, rund] of [...GROESSEN.map(g => [...g, true]), ...GROESSEN]) {
      const perg = art === 'pergola',
        gw = (perg ? 5.8 : 4.8) * (O.sitzGross ?? 1) * kl,
        gd = (perg ? 5 : 4.4) * (O.sitzGross ?? 1) * kl,
        recht = { w: r1(gw * 0.86), d: r1(gd * 0.86) },
        e = setz(
          W,
          art,
          perg ? { farbe: W.stil.neben } : {},
          {
            az: [0, 90, 45, 135],
            wert,
            max: 2400,
            dazu: c =>
              passtFl(W, 'platten', recht, c.x, c.y, c.az, { rand: 1.5 }) &&
              (!rund ||
                passtForm(
                  W,
                  'platten',
                  N.umriss(
                    'platz',
                    F.rund(gw * 0.92, gd * 0.92, W.seed + 2, { wellig: O.klar ? 0 : 0.06 }).map(q =>
                      r2(ort(c, q[0], q[1]))
                    )
                  ),
                  { rand: 1, luft: 0.4 }
                )),
          },
          'sitzplatz'
        );
      if (!e) continue;
      let hof = null;
      for (const f of [1, 0.92, 0.84]) {
        const P = F.rund(gw * f, gd * f, W.seed + 2, { wellig: O.klar ? 0 : 0.06 }).map(q => r2(ort(e.it, q[0], q[1]))),
          U = N.umriss('platz', P);
        if (!passtForm(W, 'platten', U, { ueber: [e], rand: 1, luft: 0.4 })) continue;
        hof = legForm(W, 'platz', P, { belag: O.sitz || 'platten', rand: O.sitzRand || 'weich' }, 'sitzplatz', {
          typ: 'platten',
          hof: true,
        });
        break;
      }
      const r = W.RM.R[W.RM.raum[L.idx(e.cx, e.cy)]] || null;
      if (r) r.last += 35;
      platz(W, 'sitzplatz', e, r);
      ziel(W, [e.cx, e.cy], 2);
      W.sitzE = { e, hof };
      if (perg && hof && W.pal && W.pal.kletter)
        X.rundum(W, W.pal.kletter, 2, [hof.poly], 0.4, 'sitzplatz', { max: 300 });
      satz(
        W,
        5,
        `Der Sitzplatz ${perg ? 'unter der Pergola ' : ''}ist rund und liegt ${h ? de(weit([e.cx, e.cy], [h.x, h.y]), 0) + ' m vom Bungalow' : 'im Garten'}; er hat im Juni ${de(L.at(L.ab, e.cx, e.cy), 0)} Stunden Abendsonne.`
      );
      return true;
    }
    return false;
  };
  // the bed round the back of the seat: set when the ways are drawn – it is open where the path comes in
  STUECK.sitzbeet = W => {
    const S = W.sitzE;
    if (!S || !S.hof || !W.flaechen.includes(S.hof)) return false;
    const m = [S.hof.cx, S.hof.cy],
      zu = W.wege.map(k => N.lot(k.L, m)).sort((a, b) => a.d - b.d)[0],
      a0 = zu ? Math.atan2(m[1] - zu.p[1], m[0] - zu.p[0]) : 0, // away from the path
      gr = beetGrund(W, null, 0.8),
      A = S.hof.poly,
      n = 9;
    for (const [spanne, tief] of [
      [1.25, 1.7],
      [1, 1.5],
      [0.8, 1.3],
    ])
      for (const dreh of [0, 0.5, -0.5, 1, -1]) {
        const vorn = [],
          hint = [];
        let ok = true;
        for (let i = 0; i <= n && ok; i++) {
          const w = a0 + dreh + spanne * ((2 * i) / n - 1),
            u = [Math.cos(w), Math.sin(w)];
          let q0 = 0.5;
          while (q0 < 6 && F.drin(A, m[0] + u[0] * q0, m[1] + u[1] * q0)) q0 += 0.05;
          const t = tief * (0.35 + 0.65 * Math.sin((Math.PI * (i + 0.6)) / (n + 1.2)));
          for (let q = 0.3; q <= t && ok; q += 0.2)
            if (gr(m[0] + u[0] * (q0 + 0.15 + q), m[1] + u[1] * (q0 + 0.15 + q)) < 0.3) ok = false;
          vorn.push([m[0] + u[0] * (q0 + 0.16), m[1] + u[1] * (q0 + 0.16)]);
          hint.push([m[0] + u[0] * (q0 + 0.16 + t), m[1] + u[1] * (q0 + 0.16 + t)]);
        }
        if (!ok) continue;
        const P = [...vorn, ...hint.reverse()].map(r2),
          U = N.umriss('beet', P);
        if (F.kreuzt(U) || !passtForm(W, 'stauden', U, { gangOk: true, fuge: 0.04, rand: 0.8, pfadOk: true })) continue;
        legForm(
          W,
          'beet',
          P,
          { pflanzung: pflanzungFuer(W, F.mitte(U)), rand: W.organ.beetRand || 'weich' },
          'sitzplatz'
        );
        return true;
      }
    return false;
  };
  // ---------------- a round farmer's garden ----------------
  // the old cross of paths, laid round: a bed in the middle, a ring path, four beds between four paths that leave it like the arms of a slow
  // whirl, a low hedge round the whole; two of the paths go out through it, the other two end before it
  function rondell(cx, cy, R, dreh, seed, n = 4) {
    const rm = Math.max(0.75, R * 0.2), // the bed in the middle
      wr = 0.9, // the ring path
      wa = 0.75, // the paths out
      ri = rm + 0.12 + wr + 0.1,
      wirbel = 0.34, // how far an arm turns from the ring to the edge (radians)
      pol = (r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r],
      arm = (r, i) => dreh + (i * 2 * Math.PI) / n + (wirbel * (r - ri)) / (R - ri),
      beete = [],
      arme = [],
      hecken = [],
      mitte = Array.from({ length: 9 }, (_, i) => r2(pol(rm * (0.95 + 0.08 * rnd(i, seed)), (i / 9) * 2 * Math.PI))),
      rr = rm + 0.12 + wr / 2,
      ring = Array.from({ length: 15 }, (_, i) => r2(pol(rr, dreh + 0.12 / rr + (i / 14) * (2 * Math.PI - 0.24 / rr)))),
      offen = i => i % 2 === 0;
    for (let i = 0; i < n; i++) {
      // a bed between two arms: round corners, its outer edge a calm bow
      const P = [],
        // half a path as an angle there (it runs slantwise: a little more)
        hb = r => ((wa / 2 + 0.12) * Math.hypot(1, (r * wirbel) / (R - ri))) / r,
        a0 = r => arm(r, i) + hb(r),
        a1 = r => arm(r, i + 1) - hb(r),
        zw = f => ri + (R - ri) * f;
      for (let j = 0; j <= 4; j++) {
        const t = j / 4,
          r = R - (j === 0 || j === 4 ? 0.28 : 0.02) + 0.08 * (rnd(j, seed + i) - 0.5);
        P.push(pol(r, a0(r) + (a1(r) - a0(r)) * (0.05 + 0.9 * t)));
      }
      for (const f of [0.68, 0.32]) P.push(pol(zw(f), a1(zw(f))));
      const am = (a0(ri) + a1(ri)) / 2;
      P.push(pol(ri + 0.14, a1(ri) - 0.18 / ri), pol(ri, am), pol(ri + 0.14, a0(ri) + 0.18 / ri));
      for (const f of [0.32, 0.68]) P.push(pol(zw(f), a0(zw(f))));
      beete.push(P.map(r2));
      // the arm: from just inside the ring to beyond the hedge, or up to it
      // (the first one covers the joint of the ring, too)
      arme.push(
        [i ? ri - 0.35 : rm + 0.3, zw(0.35), zw(0.7), offen(i) ? R + 0.95 : R - 0.1].map(r => r2(pol(r, arm(r, i))))
      );
      // the hedge from one opening to the next
      if (!offen(i)) continue;
      const rh = R + 0.42,
        off = (wa / 2 + 0.35) / rh,
        b0 = arm(rh, i) + off,
        b1 = arm(rh, i + 2) - off;
      hecken.push(Array.from({ length: 13 }, (_, j) => r2(pol(rh, b0 + ((b1 - b0) * j) / 12))));
    }
    return { mitte, ring, beete, arme, hecken, wr, wa, R: R + 0.7, n };
  }
  STUECK.wegekreuz = W => {
    const L = W.L,
      O = W.organ;
    // (v25-stimmig: first where one sees it from the house and has the herbs at hand, a little smaller rather than behind the workshop)
    const GR = W.dichte > 0.6 ? [4.8, 4.3, 3.8, 3.3] : [4.3, 3.8, 3.3],
      nah = (x, y) => !L.haus || weit([x, y], [L.haus.x, L.haus.y]) < 27;
    for (const [R, wo] of [...GR.slice(0, 3).map(q => [q, nah]), ...GR.map(q => [q, undefined])])
      for (const r of raumFuer(W, 'wegekreuz', { sonne: 2, haus: 0.6, platz: Math.PI * (R + 1) ** 2 * 0.9 })) {
        const s = r1(2 * (R + 0.75) * 0.86),
          p = suche(
            W,
            'rasen',
            { w: s, d: s },
            {
              flaeche: true,
              raum: r.i,
              wo,
              az: [0, 45],
              schritt: 0.5,
              nimm: 2,
              max: 400,
              rand: 0.8,
              wert: (x, y) =>
                0.3 * feld(W, 's6', x, y) +
                0.08 * Math.min(6, feld(W, 'krD', x, y)) -
                (L.haus ? 0.04 * weit([x, y], [L.haus.ax, L.haus.ay]) : 0),
              dazu: c =>
                passtForm(
                  W,
                  'stauden',
                  Array.from({ length: 28 }, (_, i) => [
                    c.x + Math.cos((i * Math.PI) / 14) * (R + 0.85),
                    c.y + Math.sin((i * Math.PI) / 14) * (R + 0.85),
                  ]),
                  { rand: 1, luft: 0.8, klar: 0.3 }
                ),
            }
          );
        if (!p) continue;
        // one arm points to where one comes from – turned a little when a wall or a trunk stands at the end of one that leads out
        const her = L.haus ? [L.haus.ax, L.haus.ay] : L.tor,
          a0 = Math.atan2(her[1] - p.y, her[0] - p.x) - 0.34,
          E = umwelt(W),
          platzAm = d => {
            let c = 9;
            for (const i of [0, 2])
              for (const r of [0.7, 1.5, 2.2]) {
                const a = a0 + d + (i * Math.PI) / 2 + 0.34;
                c = Math.min(c, E.klar(p.x + Math.cos(a) * (R + r), p.y + Math.sin(a) * (R + r)));
              }
            return Math.min(c, 1.1);
          },
          dreh = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].reduce((a, b) => (platzAm(b) > platzAm(a) + 0.05 ? b : a)),
          Z = rondell(p.x, p.y, R, a0 + dreh, W.seed),
          belag = { belag: O.neben.belag, rand: 'weich' },
          rand = O.beetRand || 'weich',
          pfad = { typ: 'mulchweg', hof: true };
        const m = legForm(W, 'beet', Z.mitte, { pflanzung: 'kraeuter', rand }, 'wegekreuz');
        legForm(W, 'weg', Z.ring, { b: Z.wr, ...belag }, 'wegekreuz', pfad);
        for (const a of Z.arme) legForm(W, 'weg', a, { b: Z.wa, ...belag }, 'wegekreuz', pfad);
        const gemuese = N.kennt('beet', 'pflanzung', 'gemuese');
        Z.beete.forEach((b, i) =>
          legForm(
            W,
            'beet',
            b,
            { pflanzung: !(i % 2) && gemuese ? 'gemuese' : (O.beet || ['stauden'])[0], rand },
            'wegekreuz'
          )
        );
        for (const h of Z.hecken)
          legForm(
            W,
            'hecke',
            h,
            { b: 0.45, h: 0.5, hecke: N.kennt('hecke', 'hecke', 'buchs') ? 'buchs' : 'schnitt' },
            'wegekreuz',
            { typ: 'hecke', fest: true }
          ); // (green all winter)
        r.last += Math.PI * Z.R * Z.R;
        platz(W, 'wegekreuz', m, r);
        W.ankerE = W.ankerE || { cx: p.x, cy: p.y, rad: Z.R };
        ziel(W, Z.arme[0][3], 2, 1.2);
        ziel(W, Z.arme[2][3], 1, 1.2);
        const U = Array.from({ length: 24 }, (_, i) => [
            p.x + Math.cos((i * Math.PI) / 12) * Z.R,
            p.y + Math.sin((i * Math.PI) / 12) * Z.R,
          ]),
          kr = X.rundum(W, W.pal && W.pal.kraeuter, Math.round(5 + W.dichte * 5), [U], 0.7, 'wegekreuz');
        satz(
          W,
          9,
          `Der Bauerngarten ist rund (${de(2 * R)} m): um ein Kräuterbeet in der Mitte führt ein Ringweg, vier Beete für ${gemuese ? 'Gemüse und Blumen' : 'Blumen'} liegen darum, eingefasst von einer niedrigen Hecke – ${r.name}, ${de(L.at(L.s6, p.x, p.y), 0)} Stunden Sonne im Juni` +
            (kr.length ? `; ringsum ${[...new Set(kr.map(t => t.p.name))].slice(0, 4).join(', ')}.` : '.')
        );
        return true;
      }
    return false;
  };
  // ---- an arch of roses over the main path, a bed at each of its feet ----
  STUECK.raumteiler = W => {
    if (W.ohne.has('rosenbogen') || !W.wege || !W.wege.length) return false;
    const H = W.wege[0],
      G = F.laenge(H.L),
      max = W.dichte > 0.6 ? 2 : 1,
      out = [];
    for (const c of W.R.misch(W.RM.cuts.concat(W.RM.cuts.map(y => y - 4)))) {
      if (out.length >= max) break;
      let s = -1;
      for (let q = 5; q < G - 5; q += 0.5) if (Math.abs(N.bei(H.L, q).p[1] - c) < 0.5) s = q;
      for (const ds of [0, 1.5, -1.5, 3, -3]) {
        if (s < 0) break;
        const q = N.bei(H.L, s + ds),
          a = N.bei(H.L, s + ds - 0.8).p,
          b = N.bei(H.L, s + ds + 0.8).p,
          az = n360(kompass(a, b) + 90),
          o = { w: r1(Math.min(2.2, H.b + 0.5)) };
        if (out.some(e => weit(e, q.p) < 12)) continue;
        if (
          !passt(W, 'rosenbogen', o, r1(q.p[0]), r1(q.p[1]), az, {
            aufTyp: ['platten', 'mulchweg', 'kies'],
            frei: true,
          })
        )
          continue;
        leg(W, 'rosenbogen', o, r1(q.p[0]), r1(q.p[1]), az, 'raumteiler');
        out.push(q.p);
        for (const v of [1, -1]) {
          const P = N.amWeg(umwelt(W), H, s + ds - 2.1, s + ds + 2.1, v, 1.3, {
            klar: beetGrundOhne(W, H),
            fuge: 0.12,
            minT: 0.5,
            profil: W.organ.wolken ? wolke(2, W.seed + v) : null,
          });
          if (!P) continue;
          const U = N.umriss('beet', P);
          if (
            F.inhalt(U) < 1.5 ||
            !passtForm(W, 'stauden', U, {
              gangOk: true,
              fuge: 0.04,
              luft: 0,
              ueber: W.stand.slice(-1),
              rand: 0.7,
              pfadOk: true,
            })
          )
            continue;
          legForm(
            W,
            'beet',
            P,
            { pflanzung: pflanzungFuer(W, F.mitte(U)), rand: W.organ.beetRand || 'weich' },
            'raumteiler'
          );
        }
        break;
      }
    }
    if (!out.length) return false;
    W.stuecke.push('raumteiler');
    satz(
      W,
      2,
      `${out.length === 1 ? 'Ein Rosenbogen steht' : 'Zwei Rosenbögen stehen'} über dem Hauptweg, an den Füßen Stauden – dort beginnt der nächste Gartenraum.`
    );
    return true;
  };
  // (the arch itself is no obstacle for the beds at its feet)
  function beetGrundOhne(W, k) {
    const E0 = W.E,
      s = W.stand.pop();
    W.E = null;
    const f = beetGrund(W, k, 0.8);
    W.stand.push(s);
    W.E = E0;
    return f;
  }
  // ---------------- trees and shrubs in groups ----------------
  // the style's woody plants: two or three groups – a small tree with two or three shrubs – towards the border, apart from each other
  STUECK.gehoelz = W => {
    if (!W.db || !W.pal || !W.pal.gehoelz) return false;
    const ids = W.pal.gehoelz.filter(id => W.db.byId.has(id)),
      baum = ids.filter(id => X.istBaum(W.db.byId.get(id))),
      strauch = ids.filter(id => !X.istBaum(W.db.byId.get(id))),
      gr = clamp(Math.round(1 + W.dichte * 2.4), 1, 3),
      out = [];
    if (!ids.length) return false;
    for (let g = 0; g < gr; g++) {
      const G = [],
        id = baum.length ? baum[g % baum.length] : strauch[0],
        R0 = X.endBreite(W.db.byId.get(id)) / 2,
        a = suchePfl(W, id, {
          max: 900,
          wert: (x, y) => {
            let w = 0.08 * feld(W, 's6', x, y) - 0.22 * Math.abs(feld(W, 'dG', x, y) - (R0 + 2.2));
            // (no earth over its roots, no shade on a mound of flowers)
            for (const h of W.flaechen)
              if (h.art === 'huegel' && weit([h.cx, h.cy], [x, y]) < h.rad + R0 + 0.6) return -Infinity;
            for (const t of out) if (weit([t.x, t.y], [x, y]) < 13) w -= 2.5;
            return w;
          },
        });
      if (!a) continue;
      G.push(pflanz(W, id, a.x, a.y, 'gehoelz'));
      for (let j = 0; j < 3 && strauch.length; j++) {
        const s = strauch[(g * 3 + j) % strauch.length],
          rs = X.endBreite(W.db.byId.get(s)) / 2,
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
    }
    if (!out.length) return false;
    W.stuecke.push('gehoelz');
    satz(
      W,
      4,
      `Heimische Gehölze stehen in Gruppen statt in Reihen: ${[...new Set(out.map(t => t.p.name))].slice(0, 6).join(', ')}.`
    );
    return true;
  };
  // the main pieces of the other styles (gb_ideen_natur2.js)
  const X2 = Object.assign({}, X, { N, F, legForm, passtForm, umwelt, beetGrund, wolke, pflanzungFuer }),
    Z2 = GBIDNATUR2(X2);
  // … and what carries the gardens to feel at home in (gb_ideen_natur3.js); X.dinge() are the loose things of the library
  Object.defineProperty(X2, 'DINGE', { get: () => X.dinge() });
  const Z3 = GBIDNATUR3(Object.assign(X2, { Z2 }));
  // … and what makes a garden hang together (v25-stimmig, gb_ideen_raum.js): a back for every place, groups of trees where one looks out of the garden
  const Z4 = GBIDRAUM(Object.assign(X2, { Z3, fuelle, gehoelz0: STUECK.gehoelz }));
  // … and the forest garden's (v27-insel, gb_ideen_insel.js)
  const Z5 = GBIDINSEL(X2);
  Object.assign(STUECK, Z2.STUECK, Z3.STUECK, Z4.STUECK, Z5.STUECK);
  return {
    STUECK,
    nachziehen: Z2.nachziehen,
    jahrSatz: Z4.jahrSatz, // (v25-stimmig)
    jahr: Z4.jahr,
    unruhe: Z4.unruhe,
    umwelt,
    rueckgrat,
    anschluss,
    wege,
    zugang,
    restFuellen,
    legForm,
    passtForm,
    rondell,
    kurven,
    fuelle,
    belege,
    randLinie,
  };
};
