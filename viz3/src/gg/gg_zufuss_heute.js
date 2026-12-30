// ===================== V65 zu Fuß 3: what stands there today, taken on foot (GGFUSSHEUTE) =====================
// Falko, 23.12.2026: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken“; 30.12.2026: „Also umstellen und alles Mögliche.“
// gg/gg_zufuss.js has the hand and the words, here are the things of today for it: what stands near one and how it looks from the eye, where it stands, how it goes along, what is in its
// way, and what becomes of it when it is put down or taken away. The store is the one of the Vogelblick (gg/gg_bestand.js): a small thing and a building are the draft's change
// (GBAU.bestand, one step of „Rückgängig“, „Vorher“ shows today), a tree and whatever is the neighbours' is put right for every draft. Nothing is kept here.
// What the Vogelblick can only clear away (the fence at the field path, the stepping stones) offers only that; what it can neither move nor clear away offers nothing.
//   c = { art: 'heute' | 'bestand' | 'baum', id }, as the frame chooses them (GG.sel)
//   .von(c)                   one of these?            .gibt(c)   does it stand there now?
//   .nah(st, g, ab)           what stands near one, as gg_zufuss.js umgebung() wants it: { c, k, it, B, name, art, d, gross, hoch, s … }; it, B: where it stands and its outline, in the
//                             form the planner's own things have; trifft(o, d, weit): how far away a ray meets it (0: not at all)
//   .eintrag(c)               the same for one thing, without the look
//   .lage(c)                  where it stands, and the change it has now: { k, x, y, az, name, it, B, c0 … }
//   .stelle(h, x, y, az, sch) it is seen there (h: what is in the hand, h.heu = lage)          .lass(h)   … and again where it is kept
//   .hin(h, x, y, az)         it stands there: one step       .weg(c)   cleared away → 'entwurf' | 'ueberall' | ''
//   .hindernisse(l), .passt(h, x, y, az)   what is in its way → { lv: 0 | 2, text, k }
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { BUILD, rectCorners } from '../core/geo.js';
import { HEUTE } from '../garden/heute_reg.js';
import { GARAGE } from '../garden/garage.js';
import { P } from '../game/walkable.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBFERNREIN } from '../gbau/gb_fernbaum_rein.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGBEST } from './gg_bestand.js';
import { GGFUSSREIN as R } from './gg_zufuss_rein.js';
export const GGFUSSHEUTE = (() => {
  const boden = (x, y) => {
      const z = KERN.ground ? KERN.ground(x, y) : 0;
      return Number.isFinite(z) ? z : 0;
    },
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        return d;
      }
    },
    von = c => !!c && (c.art === 'heute' || c.art === 'bestand' || c.art === 'baum'),
    schl = c => (c.art === 'heute' ? 'h:' : c.art === 'baum' ? 'b:' : '') + c.id,
    // (against the aerial photo the Vogelblick has a hand of its own, the planner of workshops too)
    an = () => GBAU.on !== false && !(window.GGLUFT && window.GGLUFT.richtig) && !(window.GGWB && window.GGWB.an),
    // the ground plan of a building of today: its rooms, the largest first
    raeume = k =>
      GBBEST.rechtecke(k)
        .slice()
        .sort((a, b) => b.hx * b.hy - a.hx * a.hy),
    // the old garage on its slab is none of the buildings of the plan
    alteGarage = () => (GARAGE.alt && GARAGE.alt.visible ? GARAGE.alt : null),
    gruppe = c =>
      c.art === 'heute'
        ? (HEUTE.get(c.id) || {}).root || null
        : (c.id === 'garage' && alteGarage()) || (BUILD[c.id] && BUILD[c.id].root) || null;

  // ---------------- how high something is: worked out once from its shapes ----------------
  const HOCH = new Map(),
    _b = new THREE.Box3(),
    _q = new THREE.Box3();
  function hoehe(k, g, x, y, sonst) {
    const m = HOCH.get(k);
    if (m && m.g === g && (!g || m.n === g.children.length)) return m.h;
    let h = 0;
    if (g) {
      _b.makeEmpty();
      g.updateWorldMatrix(true, true);
      g.traverse(o => {
        const st = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        if (st && st.transparent && st.depthWrite === false) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        _b.union(_q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      });
      if (!_b.isEmpty()) h = _b.max.y - boden(x, y);
    }
    if (!(h > 0.02 && h < 30)) h = sonst;
    HOCH.set(k, { g, n: g ? g.children.length : 0, h });
    return h;
  }
  // … ahead of time, one thing at a time as soon as one is on foot (a house has many shapes: the first look at it would take ten milliseconds).
  let warte = null;
  function warm() {
    if (!warte)
      warte = safe(() => [...GBBEST.dinge({ werk: true }).map(d => () => ding(d)), ...GBBEST.KEYS.map(k => () => hausDa(k) && haus(k))], []); // prettier-ignore
    if (warte.length) safe(warte.pop());
  }
  // what of it is higher than one's knee is looked at, the rest lies on the ground
  const LIEGT = /^(platz|weg)$/;

  // ---------------- one thing, in the form the planner's own things have ----------------
  function form(c, name, r, hoch, art, liegt) {
    const it = { id: schl(c), x: r.c[0], y: r.c[1], az: r.az },
      foot = { hx: r.hx, hy: r.hy, ver: 0, roof: [-r.hx, r.hx, -r.hy, r.hy], form: null };
    return {
      c,
      k: 'heute:' + schl(c),
      heute: true,
      it,
      B: {
        foot,
        facts: { name, klein: art !== 'haus', flaeche: !!liegt, first: hoch, geschlossen: false },
        o: { w: 2 * r.hx, d: 2 * r.hy, h: hoch },
      },
      x: r.c[0],
      y: r.c[1],
      name,
      art,
      hoch,
      gross: 2 * Math.max(r.hx, r.hy),
    };
  }
  function ding(d) {
    const c = { art: 'heute', id: d.key.slice(2) },
      g = gruppe(c),
      liegt0 = LIEGT.test(d.art || ''),
      hoch = hoehe(d.key, g && g.children.length ? g : null, d.r.c[0], d.r.c[1], d.nachbar ? 2.6 : liegt0 ? 0.1 : 0.95),
      // (a neighbour's shed: its nets lie in those all share, only its outline is known here)
      haus = !!d.nachbar || (4 * d.r.hx * d.r.hy > 7 && hoch > 1.6 && d.art !== 'zaun'),
      liegt = !haus && (liegt0 || hoch < 0.3),
      art = haus ? 'haus' : d.art === 'jung' && !liegt && hoch > 0.5 ? 'pflanze' : 'ding';
    return Object.assign(form(c, d.name, d.r, hoch, art, liegt), {
      liegt,
      linie: d.art === 'zaun',
      nurWeg: !!d.fest,
      nachbar: !!d.nachbar,
      gruppe: !d.nachbar && g && g.children.length ? g : null,
    });
  }
  function haus(k) {
    const Rr = raeume(k),
      c = { art: 'bestand', id: k };
    if (!Rr.length) return null;
    const g = gruppe(c),
      hoch = Math.min(4.5, hoehe(k, g, Rr[0].c[0], Rr[0].c[1], 2.6));
    return Object.assign(form(c, GBBEST.name(k), Rr[0], hoch, 'haus', false), {
      raeume: Rr,
      gruppe: null,
      nurWeg: GBBEST.fest(k),
      wegOk: GBBEST.wegOk(k),
    });
  }
  // a tree or a shrub: its crown (gbau/gb_fernbaum_rein.js strahl has the same bodies)
  function baum(b) {
    const k = 'b:' + b.idx,
      strauch = (b.t === 'strauch' || b.h < 3) && b.r * 2.4 > b.h * 0.7,
      z = Number.isFinite(b.z) && b.z ? b.z : boden(b.x, b.y),
      m = strauch ? [0.5, 0.5] : [0.61, 0.39];
    return {
      c: { art: 'baum', id: b.idx },
      k: 'heute:' + k,
      heute: true,
      baum: b,
      it: null,
      x: b.x,
      y: b.y,
      name: b.name || GBBEST.name(k) || (strauch ? 'Strauch' : 'Baum'),
      art: 'pflanze',
      strauch,
      hoch: b.h,
      gross: 2 * b.r,
      krone: [b.x, b.y, z + b.h * m[0], Math.max(0.15, b.r * 0.92), b.h * m[1]],
      fuss: z,
    };
  }
  const steht = k => !GBBEST.weg(k) && !GBBEST.fehlt(k);
  const hausDa = k =>
    !!BUILD[k] &&
    steht(k) &&
    !!gruppe({ art: 'bestand', id: k }) &&
    (k !== 'garage' || !!alteGarage() || BUILD[k].root.visible);
  function eintrag(c) {
    return safe(() => {
      const k = schl(c);
      if (c.art === 'heute') {
        const d = GBBEST.ding(k);
        return d && !d.weg && !d.fehlt ? ding(d) : null;
      }
      if (c.art === 'bestand') return hausDa(k) ? haus(k) : null;
      const b = GBBEST.baum(+c.id);
      return b && !b.fehlt && !b.weg && !GBBEST.baumWeg(+c.id) ? baum(b) : null;
    }, null);
  }
  const gibt = c => !!eintrag(c);

  // ---------------- what stands near one ----------------
  const wandband = (o, d, F, hoch, ab, weit) => R.band(o, d, F, { boden, hoch, ab, weit, rand: 0.03 });
  function nah(st, g, ab) {
    const L = [];
    if (!an()) return L;
    const bei = g ? Math.hypot(g[0] - P.x, g[1] - P.y) : Infinity,
      ich = [P.x, P.y];
    for (const d of GBBEST.dinge({ werk: true, nachbar: true })) {
      if (d.weg || d.fehlt) continue;
      const weit = Math.hypot(d.r.c[0] - P.x, d.r.c[1] - P.y);
      if (weit - 2 * Math.max(d.r.hx, d.r.hy) > 9) continue;
      const e = ding(d);
      if (e.linie || e.liegt) {
        // what lies: the look must meet it. (The fence at the field path fills only the edge of its outline: that one is asked itself)
        const t = e.linie ? netzTrifft(e, st.o, st.d, ab + 7) : 0;
        if (e.linie ? !t : !g || !GBREGELN.inP(g, rectCorners(d.r))) continue;
        L.push(
          Object.assign(e, {
            liegt: true,
            bei: e.linie ? Math.max(0, t - ab) : bei,
            d: 0,
            nach: 1,
            s: { neben: 0, mitte: [0, 0], r: 9 },
          })
        );
        continue;
      }
      stelltSich(e, [d.r], st, weit, ich, ab) && L.push(e);
    }
    for (const k of GBBEST.KEYS) {
      if (!hausDa(k)) continue;
      const e = haus(k);
      if (!e || Math.hypot(e.x - P.x, e.y - P.y) - e.gross > 9) continue;
      stelltSich(e, e.raeume, st, 0, ich, ab) && L.push(e);
    }
    for (const b of GGBEST.baeume({ kasten: [P.x - 7, P.x + 7, P.y - 7, P.y + 7] })) {
      if (b.weg || b.fehlt || GBBEST.baumWeg(b.idx) || GBBEST.fest('b:' + b.idx)) continue;
      const e = baum(b),
        weit = Math.hypot(b.x - P.x, b.y - P.y),
        [x, y, z, r, a] = e.krone,
        // (one stands under its boughs: they are everywhere, its stem is what one looks at)
        drin = Math.hypot(x - st.o[0], y - st.o[1]) < r && st.o[2] < z + a,
        pts = drin
          ? []
          : [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + Math.sin(i * 0.785) * r, y + Math.cos(i * 0.785) * r, z]);
      pts.push([x, y, e.fuss], [x, y, drin ? e.fuss + Math.min(1.9, b.h * 0.4) : z + a]);
      const bk = { x, y, z: e.fuss, h: b.h, r: b.r, strauch: e.strauch };
      Object.assign(e, {
        d: Math.max(0, weit - b.r),
        schwer: b.r > 1.2 ? 2 : 0,
        nach: b.r > 1.2 ? 0.7 : R.NACH,
        nurDrauf: b.r > 1.2 && !drin,
        s: R.sicht(st.o, st.d, pts),
        // (a crown is half air: what stands at its edge is seen first)
        trifft: (o, d) => {
          const t = GBFERNREIN.strahl(o, d, bk);
          return t > 0 ? t + b.r * 0.2 : 0;
        },
      });
      if (e.s) L.push(e);
    }
    return L;
  }
  function stelltSich(e, Rr, st, weit, ich, ab) {
    const F = Rr.map(r => rectCorners(r)),
      z = boden(e.x, e.y);
    if (e.art === 'haus') {
      // one is in it: its walls are everywhere, it is no thing one looks at
      if (F.some(f => GBREGELN.inP(ich, f))) return false;
      e.d = Math.min(...F.map(f => R.abstand(ich, f)));
      if (e.d > 8) return false;
      // its walls must be what the look meets, not the grass or the fireplace before them
      if (!F.some(f => wandband(st.o, st.d, f, e.hoch, ab, ab + 14))) return false;
      Object.assign(e, { schwer: 3, nach: 0.8, nurDrauf: true });
      e.s = R.sicht(st.o, st.d, F.flatMap(f => f.flatMap(q => [[q[0], q[1], z], [q[0], q[1], z + e.hoch]]))); // prettier-ignore
      // (its walls count, not the box round its roof: the chair on its terrace is seen first)
      e.trifft = (o, d, w) => wandband(o, d, F[0], Math.min(e.hoch, 2.4), 0, w);
    } else {
      e.d = Math.max(0, weit - Math.min(Rr[0].hx, Rr[0].hy));
      if (e.art === 'pflanze') e.nach = R.NACH;
      e.s = R.sicht(st.o, st.d, F[0].flatMap(q => [[q[0], q[1], z], [q[0], q[1], z + e.hoch]])); // prettier-ignore
      e.band = (o, d, w) => wandband(o, d, F[0], e.hoch, 0, w);
      if (!e.gruppe) e.trifft = e.band;
    }
    return !!e.s;
  }
  // how far away a ray meets its own shapes
  const _ray = new THREE.Raycaster();
  function netzTrifft(e, o, d, weit) {
    if (!e.gruppe) return 0;
    _ray.set(new THREE.Vector3(o[0], o[2], -o[1]), new THREE.Vector3(d[0], d[2], -d[1]));
    _ray.far = weit;
    const h = _ray.intersectObject(e.gruppe, true)[0];
    return h ? h.distance : 0;
  }

  // ---------------- in the hand ----------------
  function lage(c) {
    const e = eintrag(c),
      k = schl(c);
    if (!e) return null;
    return Object.assign(e, {
      kk: k,
      az: e.it ? e.it.az : 0,
      fest: false,
      c0: Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, GGBEST.aend(k)),
      raeume: e.raeume || (e.it ? [{ c: [e.x, e.y], az: e.it.az, hx: e.B.foot.hx, hy: e.B.foot.hy }] : null),
    });
  }
  // the change that puts it with its middle at (x, y), its long side along az
  function aendr(l, x, y, az) {
    const c = Object.assign({}, l.c0);
    if (l.baum) {
      c.dx = l.c0.dx + x - l.x;
      c.dy = l.c0.dy + y - l.y;
      return c;
    }
    c.da = l.c0.da - R.dreh(l.az, az);
    const H = l.c.art === 'heute' ? HEUTE.get(l.c.id) : null;
    // (a thing turns about a point of its own, a machine goes along with the building it stands in: put right until its middle is there)
    for (let i = 0; i < 3; i++) {
      const q = raeume2(l, c);
      if (!q) break;
      const w = [x - q[0], y - q[1]];
      if (Math.hypot(w[0], w[1]) < 0.004) break;
      const z = H && H.zug ? H.zug(w[0], w[1]) : w;
      c.dx += z[0];
      c.dy += z[1];
    }
    return c;
  }
  // the middle of its largest room with a change
  function raeume2(l, c) {
    const L = GBBEST.rechtecke(l.kk, c);
    if (!L.length) return null;
    const g = L.reduce((a, r) => (r.hx * r.hy > a.hx * a.hy ? r : a));
    return g.c;
  }
  function stelle(h, x, y, az, schatten) {
    const l = h.heu,
      c = aendr(l, x, y, az);
    if (l.baum) GBBEST.baumProbe(l.c.id, [c.dx, c.dy], { schatten: !!schatten });
    else GBBEST.probe(l.kk, c, { leicht: true, schatten: !!schatten });
    h.probe = c;
  }
  function lass(h) {
    const l = h.heu;
    if (l.baum) GBBEST.baumProbe(l.c.id, l.c0.dx || l.c0.dy ? [l.c0.dx, l.c0.dy] : null);
    else GBBEST.setze(GBAU.state.best);
  }
  function hin(h, x, y, az) {
    const l = h.heu,
      c = aendr(l, x, y, az);
    if (l.baum) {
      c.dx = Math.round(c.dx * 1e3) / 1e3;
      c.dy = Math.round(c.dy * 1e3) / 1e3;
      lass(h);
      return GGBEST.richte(l.c.id, { dx: c.dx, dy: c.dy });
    }
    return GGBEST.lege(l.kk, c, l.c0);
  }
  function weg(c) {
    const e = eintrag(c),
      k = schl(c);
    if (!e) return '';
    if (e.baum) {
      const b = e.baum;
      if (b.neu) return GGBEST.entferneBaum(c.id) ? 'ueberall' : '';
      if (b.t || b.wo !== 'garten') return GGBEST.stehtNicht(k, true) ? 'ueberall' : '';
      return GGBEST.faelle(c.id, true) ? 'entwurf' : '';
    }
    if (e.nachbar) return GGBEST.stehtNicht(k, true) ? 'ueberall' : '';
    return GGBEST.abreissen(k, true) ? 'entwurf' : '';
  }

  // ---------------- what is in its way: the walls, what stands there, the water, the border ----------------
  // (from above everything may be drawn anywhere, and the adviser says something afterwards; on foot nothing is pushed into something else)
  function hindernisse(l) {
    const H = [],
      S = GPLAN.site(),
      nimm = (k, name, F, art) => {
        const x = F.reduce((s, q) => s + q[0], 0) / F.length,
          y = F.reduce((s, q) => s + q[1], 0) / F.length;
        H.push({ k, name, F, art, x, y, r: Math.max(...F.map(q => Math.hypot(q[0] - x, q[1] - y))) });
      };
    for (const b of S.buildings || [])
      if (b.foot && b.key !== l.c.id) nimm('haus:' + b.key, b.name || 'Haus', b.foot, 'haus');
    for (const d of GBBEST.dinge({ nachbar: true }))
      if (
        d.key !== l.kk &&
        !d.weg &&
        !d.fest &&
        !LIEGT.test(d.art || '') &&
        !(S.buildings || []).some(b => b.key === d.key.slice(2))
      )
        nimm(d.key, d.name, rectCorners(d.r), d.nachbar ? 'haus' : 'ding');
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it);
      if (!B) continue;
      const teich = /^(teich|wasserlauf)/.test(it.typ);
      if (B.facts.flaeche && !teich) continue;
      nimm(
        'bau:' + it.id,
        B.facts.name,
        GBREGELN.grundriss(it, B),
        teich ? 'teich' : B.facts.geschlossen ? 'haus' : 'ding'
      );
    }
    return H;
  }
  // the outlines it would have there
  function umrisse(l, x, y, az, rand) {
    if (l.baum) {
      const q = 0.18;
      return [[[x - q, y - q], [x + q, y - q], [x + q, y + q], [x - q, y + q]]]; // prettier-ignore
    }
    const t = (R.dreh(l.az, az) * Math.PI) / 180,
      c = Math.cos(t),
      s = Math.sin(t);
    return l.raeume.map(r => {
      const ex = r.c[0] - l.x,
        ey = r.c[1] - l.y;
      return rectCorners({
        c: [x + ex * c + ey * s, y - ex * s + ey * c],
        az: r.az + (t * 180) / Math.PI,
        hx: Math.max(0.05, r.hx - rand),
        hy: Math.max(0.05, r.hy - rand),
      });
    });
  }
  function passt(h, x, y, az) {
    const l = h.heu,
      S = GPLAN.site(),
      F = umrisse(l, x, y, az, 0.04),
      rr = l.baum ? 0.3 : Math.hypot(l.gross, l.gross) / 2 + (l.raeume.length > 1 ? 6 : 0),
      nein = (k, text) => (h.k0.has(k) ? null : { lv: 2, text, k });
    let n = null;
    for (const q of h.hind) {
      if (Math.hypot(q.x - x, q.y - y) > q.r + rr) continue;
      if (l.baum && q.art === 'ding') continue;
      // (standing in a room one may put something down in it)
      if (q.art === 'haus' && GBREGELN.inP([P.x, P.y], q.F) && F.every(f => f.every(p => GBREGELN.inP(p, q.F))))
        continue;
      if (
        F.some(f => GBREGELN.overlap(f, q.F)) &&
        (n = nein(q.k, q.art === 'teich' ? 'steht im Wasser' : 'überschneidet sich mit ' + q.name))
      )
        return n;
    }
    if (S.brook && S.brook(x, y) < 0.7 && (n = nein('bach', 'steht im Wasser'))) return n;
    // what is the garden's own stays in it
    if (
      h.innen &&
      F.some(f => f.some(p => !GBREGELN.inP(p, S.boundary))) &&
      (n = nein('grenze', 'steht nicht ganz auf dem Grundstück'))
    )
      return n;
    return { lv: 0, text: '', k: '' };
  }
  // taken up: what is in the way, and what was against its place already (that is no reason against the next one)
  function greif(h) {
    const l = h.heu,
      S = GPLAN.site();
    h.hind = hindernisse(l);
    h.innen =
      !l.baum && !l.nachbar && umrisse(l, l.x, l.y, l.az, 0.04).every(f => f.every(p => GBREGELN.inP(p, S.boundary)));
    for (let i = 0; i < 8; i++) {
      const a = passt(h, l.x, l.y, l.az);
      if (a.lv < 2) break;
      h.k0.add(a.k);
    }
  }
  const rund = (x, y) => GBLAGE.rund(x, y, v => Math.round(v * 20) / 20);
  return { warm, von, schl, gibt, nah, eintrag, lage, stelle, lass, hin, weg, greif, passt, rund, gruppe, an, HOCH };
})();
window.GGFUSSHEUTE = GGFUSSHEUTE;
