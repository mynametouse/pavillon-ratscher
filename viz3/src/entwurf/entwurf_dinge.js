// ===================== entwurf 11: a design as the things of the 3D garden (ENTDINGE, pure) =====================
// The design says where; the garden planner has had the things for a long time: free areas, ways, hedges (gbau/gb_flaeche.js, gb_weg.js, gb_linie.js), huts, loose things, plants, corners.
//   ENTDINGE.idee(D, q)   → { name, text, items: [{ typ, x, y, az, o, st }], pflanzen: [{ id, x, y, st }], eben: [{ P }], ecken: [{ id, x, y, az, g }], klein?: true (a small garden) }, as gbau/gb_ideen.js makes an idea
//     q: { kat(typ) → the catalogue's entry or null, so that nothing is set that the page does not know;  szenen: GBSZENEN (gbau/gb_szenen.js), then the ready-made corners are laid
//          out as things and plants, too (without it only `ecken` says where they belong);  nord: heading of true north in the drawing }
// What is there today stays as it is: lawn, meadow and beds end exactly at the walls, the paving and the ways, whatever shape those have; nothing lies outside the border.
import { GBFORM } from '../gbau/gb_form.js';
import { ENTECKEN } from './entwurf_ecken.js';
import { ENTFORM } from './entwurf_form.js';
import { ENTPFLANZ } from './entwurf_pflanzung.js';
import { ENTRASTER } from './entwurf_raster.js';
import { ENTSCHNITT } from './entwurf_schnitt.js';
export const ENTDINGE = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    PFLANZUNG = { stauden: 'stauden', graeser: 'graeser', praerie: 'praerie', rosen: 'rosen', lavendel: 'kraeuter', bauern: 'bauern', falter: 'falter', schatten: 'schatten', wild: 'waldboden', weiss: 'weiss', essbar: 'essbar', kraeuter: 'kraeuter', steingarten: 'steingarten', gemuese: 'gemuese', feucht: 'feucht', wolke: 'leer', teppich: 'teppich', polster: 'polster', kiesbeet: 'kiesbeet' }, // prettier-ignore
    BELAG = {
      platten: 'platten',
      kies: 'kies',
      splitt: 'splitt',
      holz: 'holz',
      mulch: 'splitt',
      pflaster: 'pflaster',
      klinker: 'klinker',
    },
    WEGE = new Set(['gras', 'platten', 'kies', 'splitt', 'mulch', 'pflaster', 'klinker', 'bohlen', 'tritt']),
    // what covers the ground of the parts of a large plot: mown grass, or a meadow of its own kind
    GRAS = { nutz: 'kraeuter', spiel: 'kurz', fest: 'kurz', stauden: 'kurz', tiere: 'kraeuter', weide: 'kraeuter', ruhe: 'kurz', werk: 'kraeuter' }, // prettier-ignore
    WIESE = { obst: 'margerite', wiese: 'bunt', teich: 'hoch', wald: 'hoch', wild: 'hoch', feld: 'mohn', gast: 'margerite' }, // prettier-ignore
    // so many single stems all these meadows have together: the sward itself is drawn by the ground, whatever its size (docs/planer/tempo.md)
    HALME = 7000;
  function idee(D, q = {}) {
    const items = [],
      pflanzen = [],
      eben = [],
      ecken = [],
      loecher = new Map(), // thing → the outlines of what lies in the middle of it
      da = t => !q.kat || !!q.kat(t),
      eckig = D.form === 'gerade' || D.form === 'achse' || D.form === 'diagonal',
      // (the lanes mown through a meadow: no high grass grows in them)
      gassen = D.flaechen.filter(f => f.gasse).map(f => GBFORM.kurve(f.P, true, 0.3)),
      // (what is bigger than one thing can be becomes several) → the last of them
      lege = (typ, P, o, st, zu = true, b, loch) => {
        if (!P || P.length < (zu ? 3 : 2) || !da(typ)) return null;
        const L = stuecke(P, zu);
        // (between two halves of a lawn runs no edging)
        if (zu && L.length > 1 && o.rand) o = { ...o, rand: 'weich' };
        return L.map(Q => lege1(typ, Q, o, st, zu, b, loch)).pop();
      },
      lege1 = (typ, P, o, st, zu, b, loch) => {
        if (zu && (P = ohneDorn(P)).length < 3) return null;
        if (zu) P = wenig(P, 0.06);
        // (counter-clockwise, all of them: some readers of an outline ask which side is out)
        if (zu && P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) < 0) P = P.slice().reverse(); // prettier-ignore
        const t = drinnen(P.map(p => hinein(p, zu ? (p[2] ? 0.1 : 0.2) : typ === 'weg-frei' ? b / 2 + 0.08 : 0)), zu, b, typ === 'weg-frei'); // prettier-ignore
        if (!t) return null;
        const it = { typ, x: t.x, y: t.y, az: t.az, o: { ...o, ...t.o }, st };
        items.push(it);
        if (loch && loch.length) loecher.set(it, loch);
        return it;
      },
      // (the wood of everything built is of one kind, so that the garden looks like one)
      stelle = (typ, x, y, az, o, st) => da(typ) && items.push({ typ, x: r2(x), y: r2(y), az: Math.round(az) % 360, o: typ === 'feuerstelle' || typ === 'gewaechshaus' ? o : { farbe: D.K.holz || 'natur', ...o }, st }), // prettier-ignore
      moebel = (d, x, y, az, w, dd, st, h = 0.9) => items.push({ typ: 'ding', x: r2(x), y: r2(y), az: Math.round(az) % 360, o: { w, d: dd, h, moebel: [{ d, x: 0, y: 0, az: 90 }] }, st }); // prettier-ignore
    // a round line may swing out over the border, or into a wall, between two of its points: there it runs straight, and at worst a way gets a little narrower
    // (a way ends at a door or at the terrace, close to the wall: there it may slip under it. In between it has to pass)
    function drinnen(P, zu, b, weg) {
      const haeuser = zu || weg ? (D.L.site.buildings || []).map(h => h.foot) : [],
        enden = weg ? [P[0], P[P.length - 1]] : [],
        nah = 0.8 * (b || 0);
      let t = null;
      for (let n = 0; n < 8; n++) {
        t = GBFORM.legen(P, { zu, b, az: 90 });
        if (!t || !(zu || weg)) return t;
        let raus = null;
        const U = GBFORM.umriss(t.o.f).map(p => [p[0] + t.x, p[1] + t.y]);
        for (const q of U) {
          const H = enden.some(e => Math.hypot(e[0] - q[0], e[1] - q[1]) < nah) ? [] : haeuser,
            d = H.reduce((a, h) => Math.min(a, 0.015 - GBFORM.abstand(h, q[0], q[1])), GBFORM.abstand(bd, q[0], q[1])); // prettier-ignore
          if (d < -0.005 && (!raus || d < raus.d)) raus = { d, q };
        }
        for (const q of EINWAERTS) {
          const d = -GBFORM.abstand(U, q[0], q[1]);
          if (d < -0.005 && (!raus || d < raus.d)) raus = { d, q };
        }
        if (!raus) return t;
        let best = null;
        for (let i = zu ? 0 : 1; i < P.length; i++) {
          const a = P[(i + P.length - 1) % P.length],
            c = P[i],
            l2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 || 1,
            s = Math.max(
              0,
              Math.min(1, ((raus.q[0] - a[0]) * (c[0] - a[0]) + (raus.q[1] - a[1]) * (c[1] - a[1])) / l2)
            ),
            d = Math.hypot(a[0] + s * (c[0] - a[0]) - raus.q[0], a[1] + s * (c[1] - a[1]) - raus.q[1]);
          if (!best || d < best.d) best = { d, i };
        }
        const i0 = (best.i + P.length - 1) % P.length;
        if (P[i0][2] && P[best.i][2]) {
          if (!weg) return GBFORM.legen(umEck(P, 0.03), { zu, b, az: 90 });
          b = Math.max(0.6, b + 2 * raus.d - 0.02);
        } else P = P.map((p, i) => (i === i0 || i === best.i ? [p[0], p[1], 1] : p));
      }
      return t;
    }
    // nothing lies on the border itself: a point nearer than d moves in (at the gate a way begins a hand's breadth inside, so that no corner of it lies in the street)
    const bd = D.L.site.boundary,
      sinn = bd.reduce((s, a, i) => s + a[0] * bd[(i + 1) % bd.length][1] - bd[(i + 1) % bd.length][0] * a[1], 0) < 0 ? -1 : 1, // prettier-ignore
      // (square to side i of the border, towards the garden)
      nachInnen = i => {
        const a = bd[i % bd.length],
          c = bd[(i + 1) % bd.length],
          l = (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1) * sinn;
        return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
      };
    // the corners of the border that point inwards: a straight line from one point of an outline to the next may cut across them, then the outline gets a point there as well
    const EINWAERTS = bd.filter((b, j) => {
      const n = nachInnen(j + bd.length - 1),
        c = bd[(j + 1) % bd.length];
      return n[0] * (c[0] - b[0]) + n[1] * (c[1] - b[1]) < -0.01;
    });
    function umEck(P, d) {
      for (const e of EINWAERTS) {
        if (GBFORM.abstand(P, e[0], e[1]) < 0.002) continue;
        const q = hinein([e[0], e[1], 1], d),
          i = P.map((p, i) => [ENTRASTER.segD(e[0], e[1], p, P[(i + 1) % P.length]), i]).sort(
            (a, b) => a[0] - b[0]
          )[0][1];
        P = [...P.slice(0, i + 1), q, ...P.slice(i + 1)];
      }
      return P;
    }
    function hinein(p, d) {
      if (!d) return p;
      // (the end of a way is round and reaches a quarter of its width further than its last point: a hand's breadth was not enough for a wide one, and the way to the door got half as wide)
      if (d > 0.3 && D.L.gate && Math.hypot(p[0] - D.L.gate[0], p[1] - D.L.gate[1]) < 0.7) d = Math.max(0.16, (d - 0.08) / 2 + 0.01); // prettier-ignore
      let q = p;
      for (let r = 0; r < 4; r++) {
        let b = null;
        bd.forEach((a, i) => {
          const c = bd[(i + 1) % bd.length],
            l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
            u = [(c[0] - a[0]) / l, (c[1] - a[1]) / l],
            t = Math.max(0, Math.min(l, (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1])),
            f = [a[0] + u[0] * t, a[1] + u[1] * t],
            e = Math.hypot(q[0] - f[0], q[1] - f[1]);
          if (!b || e < b.e - 1e-6) b = { e, f, u };
        });
        // (past a corner that points inwards the way out is straight away from the corner, not square to one of its sides)
        const drin = GBFORM.drin(bd, q[0], q[1]) ? 1 : -1;
        if (drin * b.e >= d - 1e-3) break;
        let v = [((q[0] - b.f[0]) / b.e) * drin, ((q[1] - b.f[1]) / b.e) * drin];
        const j = bd.findIndex(a => Math.hypot(q[0] - a[0], q[1] - a[1]) < 0.02);
        if (j >= 0) {
          // (in the corner itself: as far from both of its sides)
          const [n, m] = [nachInnen(j + bd.length - 1), nachInnen(j)],
            w = Math.min(2.5, 1 / Math.max(0.1, 1 + n[0] * m[0] + n[1] * m[1]));
          b.f = bd[j];
          v = [(n[0] + m[0]) * w, (n[1] + m[1]) * w];
        } else if (b.e < 1e-4) {
          v = [-b.u[1], b.u[0]];
          if (!GBFORM.drin(bd, b.f[0] + v[0] * 0.02, b.f[1] + v[1] * 0.02)) v = [-v[0], -v[1]];
        }
        q = [b.f[0] + v[0] * d, b.f[1] + v[1] * d];
      }
      return [r2(q[0]), r2(q[1]), ...(p[2] ? [1] : [])];
    }
    const land = D.ausbau ? grund(D) : null;
    // a band of steel holds a lawn against a bed, bark or paving. Where grass goes on behind it (the high one under shrubs, a strip left over) it would be a line across a meadow for nothing: there one just stops mowing
    function imGras(P) {
      if (!D.o || !D.o.wand) return false;
      const R = D.L.R,
        in_ = (Q, q) => GBFORM.abstand(Q, q[0], q[1]) > 0,
        C = GBFORM.kurve(P, true, 0.3);
      let m = 0;
      for (let i = 0; i < C.length; i++) {
        const [a, b] = [C[i], C[(i + 1) % C.length]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.02) continue;
        const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l],
          q = [1, -1].map(s => [(a[0] + b[0]) / 2 + n[0] * s * 0.35, (a[1] + b[1]) / 2 + n[1] * s * 0.35]).find(q => !in_(P, q)); // prettier-ignore
        if (!q) continue;
        const k = R.zelle(...R.lok(q[0], q[1])),
          f = k >= 0 && D.art[k] ? D.flaechen[D.art[k] - 1].art : '';
        if (k < 0 || (f && !/^(rasen|wiese|obst|hain)$/.test(f)) || D.L.bau[k] || D.L.hart[k]) continue;
        if (D.hecken.some(h => !/^(beeren|wild)$/.test(h.art) && h.L.slice(1).some((c, j) => ENTFORM.segD(q[0], q[1], h.L[j], c) < h.b / 2 + 0.35))) continue; // prettier-ignore
        if ((D.beete || []).some(b => b.art !== 'gehoelz' && b.P && in_(b.P, q))) continue;
        if ((D.grund || []).some(g => g.art !== 'saum' && in_(g.P, q) && !(g.loecher || []).some(Q => in_(Q, q)))) continue; // prettier-ignore
        m += l;
      }
      return m > 1.5;
    }
    for (const f of D.flaechen) {
      if (f.bestand || f.platte || !f.P || f.imBelag) continue;
      const st = f.id === 'terrasse' ? 'terrasse' : 'ent-' + f.id.replace(/\W/g, '-');
      if (f.basis) {
        const { art, loch } = land(f);
        if (GRAS[art]) lege('rasen-frei', f.P, { gras: GRAS[art], rand: 'weich' }, 'ent-land', true, 0, loch);
        else lege('wiese-frei', f.P, { wiese: WIESE[art] || 'bunt', halme: 1 }, 'ent-land', true, 0, loch); // prettier-ignore
        continue;
      }
      if (f.ecke) {
        // (the drawing of a large plot says which way its corners look; in high grass each lies on a mown round)
        ecken.push({ id: f.ecke, x: f.ort[0], y: f.ort[1], az: f.az || 0, g: f.g || 0, r: f.r, fest: !!(f.zone || f.eben), stufe: f.eben ? f.P : null }); // prettier-ignore
        if (f.zone && WIESE[D.ausbau.zonen[f.zone - 1].art]) lege('rasen-frei', kreis(f.ort, f.r + 0.35), { gras: 'kurz', rand: 'weich' }, 'ent-land'); // prettier-ignore
        continue;
      }
      // (a field: grass between its rows)
      if (f.acker) {
        lege('rasen-frei', f.P, { gras: 'kraeuter', rand: 'weich' }, st, true, 0, (D.beete || []).filter(b => b.zone === f.zone).map(b => b.P.map(p => [p[0], p[1]]))); // prettier-ignore
        continue;
      }
      if (f.art === 'rasen')
        lege(
          'rasen-frei',
          f.ganz || f.P, // (with the corner the sandpit stands in: one lawn, no edging across it)
          {
            gras: D.W.natur || f.frei ? 'kraeuter' : 'kurz',
            rand: eckig && !f.gasse && !f.loecher && !imGras(f.ganz || f.P) ? 'stahl' : 'weich',
          },
          st,
          true,
          0,
          f.loecher // (the beds of a kitchen garden in grass)
        );
      else if (f.art === 'wiese' || f.art === 'obst' || f.art === 'hain')
        // (a lane mown through it is cut out)
        lege('wiese-frei', f.P, { wiese: f.art === 'obst' ? 'margerite' : f.art === 'hain' ? 'hoch' : 'bunt' }, st, true, 0, [...(f.loecher || []), ...gassen]); // prettier-ignore
      else if (f.art === 'terrasse' || f.art === 'platz' || f.art === 'hof' || f.art === 'stell') {
        // (the round of a court's tree is cut out of the slabs, and then no edging runs along the cut; islands of plants grow right in the gravel, it runs in between them. fest: what is firm in it, a seat or a pond, is cut out of gravel too)
        const loch = f.belag === 'kies' ? f.fest || null : f.loecher;
        lege('platz-frei', f.P, { belag: BELAG[f.belag] || 'splitt', rand: eckig && !loch ? 'stahl' : 'weich' }, st, true, 0, loch); // prettier-ignore
        eben.push({ P: f.P.map(p => [p[0], p[1]]), st });
      } else if (f.art === 'spiel') f.imRasen || lege('rasen-frei', f.P, { gras: 'kurz', rand: 'holz' }, st);
      else if (f.art === 'kueche') {
        lege('platz-frei', f.P, { belag: 'splitt', rand: f.loecher ? 'weich' : 'holz' }, st, true, 0, f.loecher);
        eben.push({ P: f.P.map(p => [p[0], p[1]]), st });
      } else if (f.art === 'wasser') lege('teich-frei', f.P, { ufer: eckig ? 'kies' : 'natur' }, st);
      else if (f.art === 'beet') {
        // (the ground is dug out before anything grows in it)
        if (f.mulde) lege('boden-mulde', f.P, { sohle: 'eben', h: f.mulde }, st);
        lege('beet-frei', f.P, { pflanzung: PFLANZUNG[f.pflanzung] || 'rosen', rand: f.rand || 'weich' }, st, true, 0, f.loecher); // prettier-ignore
      }
    }
    for (const f of D.flaechen.filter(x => x.art === 'weg')) if (f.linie && f.m2 > 0.1 && !f.imBelag) lege('weg-frei', f.linie, { belag: WEGE.has(f.belag) ? f.belag : 'kies', rand: /^(pflaster|klinker)$/.test(f.belag) ? 'buendig' : f.belag === 'tritt' || !eckig ? 'weich' : 'stahl', ...(f.ton && { ton: f.ton }), ...(f.verband && { verband: f.verband }) }, 'ent-weg', false, f.b); // prettier-ignore
    // (the bed of the rain on its way to the hollow: gravel between field stones)
    for (const f of D.flaechen) if (f.art === 'rinne') lege('weg-frei', f.linie, { belag: 'kies', rand: 'stein' }, 'ent-rinne', false, f.b); // prettier-ignore
    // (the brook from above into the pond: the pump stands in the pond)
    for (const f of D.flaechen) if (f.art === 'bach') lege('wasserlauf-frei', f.linie, { stein: f.stein || 'kalk', ende: 'teich' }, 'ent-bach', false, f.b); // prettier-ignore
    // (the shrubs stand in high grass, in ground cover or in bark: D.grund, a few large pieces – what D.beete calls 'gehoelz' only says where which shrubs go)
    for (const b of D.grund || []) lege(b.art === 'saum' ? 'wiese-frei' : 'beet-frei', b.P, b.art === 'saum' ? { wiese: 'hoch' } : { pflanzung: PFLANZUNG[b.art] || 'leer', rand: 'weich' }, 'ent-gehoelz', true, 0, [...(b.loecher || []), ...(b.art === 'saum' ? gassen : [])]); // prettier-ignore
    for (const b of D.beete || []) if (b.art !== 'gehoelz' && !b.flaeche) lege('beet-frei', b.P, { pflanzung: PFLANZUNG[b.pflanzung] || 'stauden', rand: b.rand || 'weich' }, 'ent-beet', true, 0, b.loecher); // prettier-ignore
    // beds of the kitchen garden in a frame of planks: knee-high ones, or at the height of a table where somebody wants it easy
    for (const r of D.beetreihen || []) {
      const m = GBFORM.mitte(r.P),
        az = D.L.typ.az + (r.d > r.w ? 0 : 90),
        d = r2(Math.min(1.4, Math.min(r.w, r.d))),
        // (where the room only lets it lie east to west, one that is not half as long again as it is wide still gets sun from both sides)
        quer = Math.abs(Math.sin((az * Math.PI) / 180)) > 0.86,
        w0 = Math.min(4, Math.max(r.w, r.d)),
        w = r2(quer && w0 > 1.4 * d && w0 < 2 * d ? 1.4 * d : w0);
      stelle('hochbeet', m[0], m[1], az, { w, d, h: D.W.hochbeet ? 0.75 : 0.4 }, 'ent-kueche');
    }
    for (const h of D.hecken || []) {
      if (h.art !== 'beeren') lege('hecke-frei', h.L, { hecke: h.art, h: h.h }, 'ent-hecke', false, h.b);
    }
    // small children and a pond: a fence round the water, its slats close together, its gate towards the house (entwurf_teich.js)
    for (const f of D.flaechen)
      if (f.zaun) lege('zaun-frei', f.zaun.L.map(p => [p[0], p[1]]), { h: 1, zaun: 'kastanie', tor: f.zaun.tor, torw: 1 }, 'ent-teichzaun', false, 0.2); // prettier-ignore
    // a dog wants a fence all round: just inside the border, open where the gate is
    if (D.W.hund)
      for (const Z of D.zaun || [])
        lege(
          'zaun-frei',
          Z.map(p => [p[0], p[1], 1]),
          { h: 1.2 },
          'ent-zaun',
          false,
          0.2
        );
    for (const b of D.baeume || []) pflanzen.push({ id: b.id, x: b.x, y: b.y, st: 'ent-' + b.wozu });
    for (const s of D.straeucher || []) pflanzen.push({ id: s.id, x: s.x, y: s.y, st: 'ent-strauch' });
    for (const s of D.ranken || []) pflanzen.push({ id: s.id, x: s.x, y: s.y, st: 'ent-ranke' });
    const HAUS = { geraeteschuppen: 'schuppen', gartenlaube: 'laube', saunahaus: 'sauna', gewaechshaus: 'gewaechshaus', 'gartenhaus-pult': 'pulthaus' }; // prettier-ignore
    for (const b of D.bauten || []) {
      if (b.typ === 'kompost') stelle('kompost', b.x, b.y, b.az, { w: 1, d: 0.9 }, 'ent-hof');
      else if (b.typ === 'pergola') stelle('pergola', b.x, b.y, b.az, { w: r2(b.w), d: r2(b.d), h: 2.4 }, 'ent-platte');
      else stelle(HAUS[b.typ] || b.typ, b.x, b.y, b.az, { w: r2(b.w), d: r2(b.d) }, 'ent-bau');
    }
    // the things of the parts of a large plot
    for (const Z of (D.ausbau && D.ausbau.zaeune) || [])
      lege('zaun-frei', Z.L.map(p => [p[0], p[1], 1]), { h: Z.h || 1.2, ...(Z.koppel ? { zaun: 'koppelzaun' } : {}) }, 'ent-zaun', false, 0.2); // prettier-ignore
    for (const s of (D.ausbau && D.ausbau.sachen) || []) {
      const st = s.bau ? 'ent-bau' : 'ent-sache',
        quer = s.quer || s.dreh === 90; // (its length runs to its front)
      if (s.typ === 'ding')
        moebel(s.ding, s.x, s.y, s.az + (quer ? 90 : 0), quer ? s.d : s.w, quer ? s.w : s.d, st, s.h);
      else if (s.flaeche) lege(s.typ, s.flaeche, { ...s.o }, st);
      else stelle(s.typ, s.x, s.y, s.az + (quer ? 90 : 0), { ...s.o }, st);
    }
    // what is drawn to the centimetre in a small garden (entwurf_vorn.js): place, way and bins before a front door are paved in one piece
    for (const f of (D.klein || {}).belag || []) {
      const stein = f.belag === 'pflaster' || f.belag === 'klinker'; // (no kerb to stumble over: a flush row holds the stones)
      lege('platz-frei', f.P, { belag: BELAG[f.belag] || 'platten', rand: stein ? 'buendig' : eckig ? 'stahl' : 'weich', ...(f.ton && { ton: f.ton }), ...(f.verband && { verband: f.verband }) }, f.st || 'ent-vorplatz'); // prettier-ignore
      eben.push({ P: f.P.map(p => [p[0], p[1]]), st: f.st || 'ent-vorplatz' });
    }
    for (const s of (D.klein || {}).sachen || []) {
      if (s.typ === 'ding') moebel(s.ding, s.x, s.y, s.az, s.w, s.d, 'ent-sache', s.h);
      else if (s.flaeche) lege(s.typ, s.flaeche, { ...s.o }, 'ent-sache');
      else stelle(s.typ, s.x, s.y, s.az, { ...s.o }, 'ent-sache');
    }
    for (const q of (D.klein || {}).linien || [])
      lege(q.typ, q.typ === 'zaun-frei' ? umsEck(q.L) : q.L, { ...q.o }, 'ent-linie', false, q.b);
    // a fence round a corner of the plot that points inwards: its post stands a hand's breadth further in there, or the outline cuts across the corner and a few centimetres of it stand next door
    function umsEck(P) {
      return P.map((p, i) => {
        if (!i || i === P.length - 1) return p;
        const [a, c] = [P[i - 1], P[i + 1]].map(q => [
            q[0] - p[0],
            q[1] - p[1],
            Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
          ]),
          m = [a[0] / a[2] + c[0] / c[2], a[1] / a[2] + c[1] / c[2]],
          l = Math.hypot(m[0], m[1]);
        if (l < 0.3 || GBFORM.drin(D.L.site.boundary, p[0] + (m[0] / l) * 0.24, p[1] + (m[1] / l) * 0.24)) return p;
        return [p[0] - (m[0] / l) * 0.15, p[1] - (m[1] / l) * 0.15, ...p.slice(2)];
      });
    }
    // furniture: only what one cannot do without – the corners bring the rest
    const M = D.moebel || [],
      eins = w => M.find(m => m.was === w);
    const tisch = eins('tisch');
    if (tisch && tisch.fuer === 6) moebel('tafel', tisch.x, tisch.y, tisch.az, 2.4, 1.75, 'terrasse', 1.1);
    else if (tisch && tisch.fuer === 4) {
      moebel('tisch-holz', tisch.x, tisch.y, tisch.az, 1.1, 0.7, 'terrasse', 0.75);
      for (const m of M.filter(x => x.was === 'stuhl')) moebel('bauernstuhl', m.x, m.y, m.az, 0.5, 0.55, 'terrasse', 1);
    } else if (tisch) moebel('gartengarnitur', tisch.x, tisch.y, tisch.az, 1.8, 0.8, 'terrasse');
    for (const [i, m] of M.filter(x => x.was === 'liege').entries())
      moebel('sonnenliege', m.x, m.y, m.az, 0.72, 1.93, i < 2 ? 'terrasse' : 'ent-ziel', 0.86); // (longer than wide, as the thing itself is: the two lay across each other)
    const pt = eins('plattentafel');
    if (pt) moebel('tafel', pt.x, pt.y, pt.az, 2.4, 1.75, 'ent-platte', 1.1);
    // (at the place one goes to, and at the water where that is another one)
    for (const bank of M.filter(m => m.was === 'bank'))
      stelle('gartenbank', bank.x, bank.y, bank.az, { w: Math.max(1.2, r2(bank.w)), d: 0.7, h: 0.9 }, 'ent-ziel');
    for (const rund of M.filter(m => m.was === 'tischrund')) moebel('tisch-rund', rund.x, rund.y, 0, 0.8, 0.8, 'ent-ziel', 0.75); // prettier-ignore
    const umBaum = eins('baumbank');
    const hofbaum = D.K.licht && D.K.licht.kette && D.L.haus && (D.baeume || []).find(b => b.wozu === 'hof');
    // (two strings of lights from its crown to the wall of the house, over the table)
    if (hofbaum)
      for (const u of [D.tb.u0 + 0.4, D.tb.u1 - 0.4]) lege('lichterkette-frei', [[hofbaum.x, hofbaum.y], D.L.R.welt(u, D.tb.v0 + 0.07).map(r2)], { kette: D.K.licht.kette }, 'ent-licht', false, 0.2); // prettier-ignore
    if (umBaum) moebel('baumbank', umBaum.x, umBaum.y, 90, 1.98, 1.72, 'ent-hofbaum', 0.82);
    const spaet = eins('abendbank');
    if (spaet) stelle('gartenbank', spaet.x, spaet.y, spaet.az, { w: 1.5, d: 0.7, h: 0.9 }, 'ent-abend');
    const matte = eins('haengematte');
    if (matte) moebel('haengematte', matte.x, matte.y, matte.az, 3.32, 1, 'ent-matte', 1.23);
    const glut = eins('feuerschale');
    if (glut) moebel('feuerschale', glut.x, glut.y, 0, 0.8, 0.8, 'ent-ziel', 0.5);
    const feuer = eins('feuerstelle');
    if (feuer) stelle('feuerstelle', feuer.x, feuer.y, 0, { w: 2.6, d: 2.6 }, 'ent-feuer');
    const sand = eins('sandkasten'),
      schaukel = eins('schaukel');
    if (sand) stelle('sandkasten', sand.x, sand.y, sand.az, { w: Math.max(1.4, r2(sand.w)), d: Math.max(1.4, r2(sand.d)) }, 'ent-spiel'); // prettier-ignore
    if (schaukel) stelle('schaukel', schaukel.x, schaukel.y, schaukel.az, { w: 2.4, d: 1.8 }, 'ent-spiel');
    // (a lantern at every other island in the gravel, on the side of the terrace: one sees from there how far the garden goes)
    if (D.K.licht && da('ding'))
      for (const [i, f] of D.flaechen.filter(x => x.insel).entries()) {
        if (i % 2) continue;
        const m = D.L.R.welt(...f.m),
          t = D.L.R.welt((D.tb.u0 + D.tb.u1) / 2, D.tb.v1),
          l = Math.hypot(t[0] - m[0], t[1] - m[1]) || 1,
          v = [(t[0] - m[0]) / l, (t[1] - m[1]) / l],
          [w, d, h] = LICHT['laterne-haken'];
        moebel('laterne-haken', m[0] + v[0] * (f.r * 1.2 + 0.3), m[1] + v[1] * (f.r * 1.2 + 0.3), (Math.atan2(v[0], v[1]) * 180) / Math.PI + 360, w, d, 'ent-licht', h); // prettier-ignore
      }
    if (q.szenen) for (const e of ecken) ecke(D, e, q, items, pflanzen);
    halbschatten(items, pflanzen);
    if (D.L.site.formen || D.L.site.ring) elektrisch(items, D.L.site);
    if (da('ding')) lichter(D, items, moebel, pflanzen);
    const t = D.text || {},
      alle = passend(items, D.L.site, loecher, Q =>
        umEck(
          Q.map(p => hinein([p[0], p[1], 1], 0.03)),
          0.03
        )
      );
    if (land) saeen(alle);
    return { name: t.name || D.K.name, text: t.idee || D.K.idee, worte: (t.warum || []).map(w => w.satz), items: alle, pflanzen, eben, ecken, ...(D.gezeichnet && { klein: true }) }; // prettier-ignore
  }
  const kreis = (m, r, n = 14) => Array.from({ length: n }, (_, i) => [r2(m[0] + r * Math.cos((i / n) * 2 * Math.PI)), r2(m[1] + r * Math.sin((i / n) * 2 * Math.PI))]); // prettier-ignore
  // the ground of a part of a large plot: what kind it is, and what is cut out of it – its beds, the ways through it, the rounds of its corners
  function grund(D) {
    const zart = f => D.ausbau.zonen[f.zone - 1].art,
      B = (D.beete || []).filter(b => b.zone),
      W = D.flaechen.filter(f => f.art === 'weg' && f.linie && f.linie.length > 1).map(f => ({ K: GBFORM.kasten(f.linie), P: GBFORM.band(GBFORM.kurve(f.linie, false, 0.3), f.b || 1.4).P })), // prettier-ignore
      E = D.flaechen.filter(f => f.ecke && f.zone);
    return f => {
      const art = zart(f),
        K = GBFORM.kasten(f.P),
        nah = Q => Q[1] > K[0] - 2 && Q[0] < K[1] + 2 && Q[3] > K[2] - 2 && Q[2] < K[3] + 2;
      return {
        art,
        loch: [
          ...(f.loecher || []).filter((_, i) => !E.some(e => GBFORM.drin(f.loecher[i], ...e.ort))),
          ...E.filter(e => e.zone === f.zone).map(e => kreis(e.ort, e.r + (WIESE[art] ? 0.35 : 0))),
          ...B.filter(b => b.zone === f.zone).map(b => GBFORM.kurve(b.P, true, 0.2).map(p => [p[0], p[1]])),
          ...W.filter(w => nah(w.K)).map(w => w.P),
        ],
      };
    };
  }
  // the stems all the meadows have together, shared out by their size (a small one is always as dense as somebody would sow it)
  function saeen(items) {
    const W = items
        .filter(i => i.typ === 'wiese-frei' && i.o.halme)
        .map(i => ({ i, m2: GBFORM.inhalt(GBFORM.umriss(i.o.f)) })),
      ganz = W.reduce((s, w) => s + w.m2, 0) || 1;
    for (const { i, m2 } of W) i.o.halme = Math.max(30, Math.round((HALME * m2) / ganz));
  }
  // lanterns along the ways, on alternating sides, the main way first, then those to where one sits – nobody walks by lantern light to the compost
  // (K.licht of the template: { art: a thing of gg/gg_dinge_licht.js, abstand: metres between two, max })
  const LICHT = { 'laterne-haken': [0.4, 0.3, 1.4], wegleuchten: [2.6, 0.55, 0.5] };
  function lichter(D, items, moebel, pflanzen) {
    const K = D.K.licht;
    if (!K) return;
    // (a row of lights stands on level ground, beside a way that climbs one lantern after the other)
    const art = (D.L.typ.hang < 0.05 && K.art) || 'laterne-haken',
      [w, d, h] = LICHT[art],
      site = D.L.site,
      weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
      zu = (p, L) => {
        let b = 1e9;
        for (let i = 1; i < L.length; i++) {
          const [x, y] = L[i - 1],
            [u, v] = L[i],
            t = Math.max(0, Math.min(1, ((p[0] - x) * (u - x) + (p[1] - y) * (v - y)) / ((u - x) ** 2 + (v - y) ** 2 || 1))); // prettier-ignore
          b = Math.min(b, Math.hypot(x + t * (u - x) - p[0], y + t * (v - y) - p[1]));
        }
        return b;
      },
      wege = D.wege.filter(q => q.L && q.L.length > 1).map(q => ({ ...q, L: GBFORM.kurve(q.L.map(p => p.slice()), false, 0.2) })), // prettier-ignore
      alt = (site.wege || []).filter(q => q.L && q.L.length > 1),
      flaechen = D.flaechen.filter(
        f => f.P && !f.ecke && /^(terrasse|platz|kueche|hof|spiel|wasser|stell)$/.test(f.art)
      ),
      steht = items.filter(it => !/-frei$/.test(it.typ)).map(it => ({ p: [it.x, it.y], r: Math.hypot(it.o.w || 0.5, it.o.d || 0.5) / 2 })), // prettier-ignore
      out = [],
      frei = p =>
        GBFORM.abstand(site.boundary, p[0], p[1]) > 0.35 &&
        out.every(q => weit(q, p) > K.abstand * 0.62) &&
        !(site.buildings || []).some(b => GBFORM.abstand(b.foot, p[0], p[1]) > -0.45) &&
        !flaechen.some(f => GBFORM.abstand(f.P, p[0], p[1]) > -0.1) &&
        !D.flaechen.some(f => f.ecke && weit(f.ort, p) < f.r) &&
        !wege.some(q => zu(p, q.L) < q.b / 2 + 0.25) &&
        !alt.some(q => zu(p, q.L) < (q.b || 1.2) / 2 + 0.25) &&
        !(D.hecken || []).some(q => zu(p, q.dicht || q.L) < q.b / 2 + 0.2) &&
        ![...(D.baeume || []), ...(site.trees || []).map(t => ({ x: t[0], y: t[1] }))].some(
          t => weit([t.x, t.y], p) < 0.7
        ) && // prettier-ignore
        !(D.straeucher || []).some(t => weit([t.x, t.y], p) < t.r * 0.6) &&
        !pflanzen.some(t => weit([t.x, t.y], p) < 0.4) &&
        !(site.things || []).some(
          t => p[0] > t[0] - 0.1 && p[0] < t[1] + 0.1 && p[1] > t[2] - 0.1 && p[1] < t[3] + 0.1
        ) &&
        !D.L.klein.some(q => GBFORM.abstand(q.P, p[0], p[1]) > -0.4) &&
        // (nor loose within the ten metres of a brook, where a flood would take it along)
        !(site.bach && site.bach.line && zu(p, site.bach.line) - (site.bach.w || 1) / 2 < 10.3) &&
        !steht.some(q => weit(q.p, p) < q.r + 0.3);
    for (const q of wege
      // (to compost and vegetables one goes by day – unless that way leads through the whole garden)
      .filter(x => x.art !== 'tritt' && (GBFORM.laenge(x.L) > 12 || !/Arbeitshof|Küchengarten/.test(x.name)))
      .sort((a, b) => (b.art === 'haupt') - (a.art === 'haupt'))) {
      // prettier-ignore
      const lang = GBFORM.laenge(q.L),
        bei = s => {
          for (let i = 1, g = 0; i < q.L.length; i++) {
            const l = weit(q.L[i - 1], q.L[i]);
            if (g + l >= s || i === q.L.length - 1) {
              const t = Math.min(1, (s - g) / (l || 1)),
                v = [(q.L[i][0] - q.L[i - 1][0]) / (l || 1), (q.L[i][1] - q.L[i - 1][1]) / (l || 1)];
              return { p: [q.L[i - 1][0] + v[0] * l * t, q.L[i - 1][1] + v[1] * l * t], v };
            }
            g += l;
          }
        };
      let seite = out.length % 2 ? 1 : -1;
      for (let s = Math.min(2.6, lang * 0.5); s < lang - 0.8; s += K.abstand) {
        for (const [ds, z] of [
          [0, seite],
          [0.9, seite],
          [0, -seite],
          [-0.9, seite],
          [1.7, -seite],
          [1.7, seite],
          [-0.9, -seite],
          [0.9, -seite],
          [2.6, seite],
          [2.6, -seite],
          [-1.7, seite],
          [-1.7, -seite],
        ]) {
          // prettier-ignore
          const m = bei(Math.max(0.4, Math.min(lang - 0.4, s + ds))),
            b = q.b / 2 + 0.28 + d / 2,
            p = [m.p[0] - m.v[1] * z * b, m.p[1] + m.v[0] * z * b];
          // (a row of lights along the way: its ends, too – the way bends, another one comes in)
          if (![0, ...(w > 1 ? [-0.5, -0.25, 0.25, 0.5] : [])].every(t => frei([p[0] + m.v[0] * w * t, p[1] + m.v[1] * w * t]))) continue; // prettier-ignore
          // (a lantern looks to the way, a row of lights runs along it)
          const g = w > 1 ? Math.atan2(m.v[0], m.v[1]) : Math.atan2(m.p[0] - p[0], m.p[1] - p[1]);
          moebel(art, p[0], p[1], ((g * 180) / Math.PI + 360) % 360, w, d, 'ent-licht', h);
          out.push(p);
          seite = -z;
          break;
        }
        if (out.length >= K.max) return;
      }
    }
  }
  // a thing of the garden has eighty points at most: a bigger outline keeps those that count (…, tol: how far it may move for that), or becomes two
  const PUNKTE = 78;
  function wenig(P, tol, bis = 1e9) {
    let Q = P;
    for (; Q.length > PUNKTE && tol <= bis; tol *= 1.4) Q = ENTRASTER.vereinfache(P, tol);
    return Q;
  }
  // where an outline runs out along a wall and back the same way there is nothing between: the thorn goes, or what is cut at that wall later goes wrong
  function ohneDorn(P) {
    for (let r = 0; r < 60; r++) {
      const n = P.length,
        i = P.findIndex((b, k) => {
          const a = P[(k + n - 1) % n],
            c = P[(k + 1) % n],
            u = [a[0] - b[0], a[1] - b[1]],
            v = [c[0] - b[0], c[1] - b[1]],
            l = Math.min(Math.hypot(...u), Math.hypot(...v)),
            g = Math.max(Math.hypot(...u), Math.hypot(...v));
          return l < 0.01 || (u[0] * v[0] + u[1] * v[1] > 0 && Math.abs(u[0] * v[1] - u[1] * v[0]) / g < 0.04); // prettier-ignore
        });
      if (i < 0 || n < 4) break;
      P = P.filter((p, k) => k !== i);
    }
    return P;
  }
  // … and is 160 m wide at most: a meadow bigger than that lies in halves, a longer way or hedge goes on at one of its points
  const WEITE = 150,
    zuGross = P => {
      const K = GBFORM.kasten(P);
      return Math.max(K[1] - K[0], K[3] - K[2]) > WEITE;
    };
  function stuecke(P, zu) {
    if (zu && zuGross(P)) {
      const teile = Q => (zuGross(Q) ? halbe(Q).flatMap(T => (T.length > 2 ? teile(T) : [])) : [Q.map(p => [p[0], p[1], 1])]); // prettier-ignore
      return teile(GBFORM.umriss({ p: P, zu: true }));
    }
    // (a border of shrubs all round the garden has more corners than that: drawn with fewer it would fold over itself, so it becomes several)
    if (zu && wenig(P, 0.06, 0.16).length > PUNKTE)
      return geteilt(GBFORM.umriss({ p: P, zu: true })).map(Q => Q.map(p => [p[0], p[1], 1]));
    if (zu) return [P];
    if (P.length <= PUNKTE && !zuGross(P)) return [P];
    const L = [P[0]], // (no two points further apart than one piece can be long)
      aus = [];
    for (let i = 1; i < P.length; i++) {
      const [a, c] = [P[i - 1], P[i]],
        n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 60);
      for (let k = 1; k < n; k++) L.push([a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n]);
      L.push(c);
    }
    let Q = [L[0]];
    for (const p of L.slice(1)) {
      if (Q.length > 1 && (Q.length >= PUNKTE || zuGross([...Q, p]))) {
        aus.push(Q);
        Q = [Q[Q.length - 1]];
      }
      Q.push(p);
    }
    return [...aus, Q];
  }
  function geteilt(P) {
    const Q = wenig(P.length > 8 ? ENTRASTER.vereinfache(P, 0.03) : P, 0.05, 0.16);
    if (Q.length <= PUNKTE) return [Q];
    return halbe(P).flatMap(T => (T.length < P.length ? geteilt(T) : [wenig(T, 0.16)]));
  }
  function halbe(P) {
    const K = GBFORM.kasten(P),
      quer = K[1] - K[0] > K[3] - K[2],
      // (not quite in the middle: there lies the axis of many a garden, and a cut along an edge that is there goes wrong)
      m = quer ? K[0] + (K[1] - K[0]) * 0.4871 : K[2] + (K[3] - K[2]) * 0.4871,
      H = (quer ? [[K[0] - 9, K[2] - 9], [m, K[2] - 9], [m, K[3] + 9], [K[0] - 9, K[3] + 9]] : [[K[0] - 9, K[2] - 9], [K[1] + 9, K[2] - 9], [K[1] + 9, m], [K[0] - 9, m]]); // prettier-ignore
    return [...ENTSCHNITT.innen(P, H), ...ENTSCHNITT.ohne(P, H)];
  }
  // the design is drawn on cells of up to half a metre: here its areas get the edge that is there. One that a way of today runs through becomes two
  function passend(items, site, loecher, rand) {
    const haus = (site.buildings || []).map(b => b.foot),
      heute = [
        ...(site.belag || []).map(b => b.P),
        ...(site.wege || []).filter(w => w.L.length > 1).map(w => GBFORM.band(GBFORM.kurve(w.L.map(p => [p[0], p[1], 1]), false, 0.3), w.b || 1.2).P), // prettier-ignore
      ],
      m2 = L => L.reduce((s, P) => s + GBFORM.inhalt(P), 0);
    return items.flatMap(it => {
      const weich = /^(rasen|wiese|beet)-frei$/.test(it.typ);
      if (!(weich || it.typ === 'platz-frei') || !it.o.f || !it.o.f.zu) return [it];
      const U = GBFORM.welt(it, GBFORM.umriss(it.o.f)),
        S = ENTSCHNITT.schlaufen(U),
        A = S.flatMap(Q => ENTSCHNITT.innen(Q, site.boundary)).flatMap(P => ENTSCHNITT.ohneAlle(P, haus)),
        T = weich ? A.flatMap(P => ENTSCHNITT.ohneAlle(P, [...heute, ...(loecher.get(it) || [])])) : loecher.has(it) ? A.flatMap(P => ENTSCHNITT.ohneAlle(P, loecher.get(it).map(Q => GBFORM.kurve(Q, true, 0.25)))) : A; // prettier-ignore
      // (over the border and into a wall: not at all. A hand's breadth on a way of today: then the round line is worth more)
      if (
        S.length === 1 &&
        GBFORM.inhalt(U) - m2(A) < 0.02 &&
        m2(A) - m2(T) < 0.1 &&
        U.every(p => GBFORM.abstand(site.boundary, p[0], p[1]) > 0.005)
      )
        return [it];
      return T.filter(P => GBFORM.inhalt(P) > 0.6).flatMap(P => {
        const L = geteilt(P);
        return L.flatMap(Q => {
          // (not on the border itself, a finger's breadth inside)
          const t = GBFORM.legen(rand(Q), { zu: true, az: 90 });
          // (between two halves of a lawn runs no edging)
          return t ? [{ ...it, x: t.x, y: t.y, az: t.az, o: { ...it.o, ...(L.length > 1 && it.o.rand ? { rand: 'weich' } : {}), ...t.o } }] : []; // prettier-ignore
        });
      });
    });
  }
  // a hedge as straight pieces (whoever asks whether two things touch, asks about shapes without a hollow)
  function gerade(L, b) {
    const aus = [];
    for (let i = 1; i < L.length; i++) {
      const [x0, y0] = L[i - 1],
        [x1, y1] = L[i],
        l = Math.hypot(x1 - x0, y1 - y0);
      if (l < 0.05) continue;
      const nx = ((y1 - y0) / l) * (b / 2),
        ny = (-(x1 - x0) / l) * (b / 2);
      aus.push({ name: 'Hecke', P: [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]] }); // prettier-ignore
    }
    return aus;
  }
  // a wood stove keeps five metres from every house (sparks; gbau/gb_regeln.js). Where the plot does not have them its sauna runs on current (gbau/gb_sauna.js)
  function elektrisch(items, site) {
    for (const it of items.filter(q => /^sauna/.test(q.typ) && !q.o.ofen)) {
      const P = GBFORM.welt(it, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a * it.o.w) / 2, (b * it.o.d) / 2])), // prettier-ignore
        nah = b => Math.min(...P.map(p => -GBFORM.abstand(b.foot, p[0], p[1])), ...b.foot.map(p => -GBFORM.abstand(P, p[0], p[1]))) < 5; // prettier-ignore
      if ((site.buildings || []).some(nah)) it.o = { ...it.o, ofen: 'strom' };
    }
  }
  // a ready-made corner on the place the design keeps for it: turned as it likes to look, at its tree or wall, and out of the way of all that stands round it
  // the trees of the design keep off the flowers that need the sun (entwurf_pflanzung.js); what a ready-made corner brings along, trees as well as beds, is known only now. A bed a crown will
  // reach over gets what bears half of it: grasses, and where much of it lies under the crown the kinds of the shade
  function halbschatten(items, pflanzen) {
    const inEcke = x => /^ent-ecke-/.test(x.st),
      baeume = pflanzen.map(p => ({ x: p.x, y: p.y, ecke: inEcke(p), r: ((ENTPFLANZ.GEHOELZ.get(p.id) || [])[2] || 0) * 0.56 })).filter(b => b.r > 1); // prettier-ignore
    for (const it of baeume.length ? items : []) {
      if (it.typ !== 'beet-frei' || !/^(stauden|praerie)$/.test(it.o.pflanzung)) continue;
      const P = GBFORM.welt(it, GBFORM.kurve(it.o.f.p, true, 0.3)),
        drueber = baeume.filter(b => (b.ecke || inEcke(it)) && GBFORM.abstand(P, b.x, b.y) > -b.r);
      if (!drueber.length) continue;
      const S = GBFORM.streu(P, 0.5, 7),
        dunkel = S.filter(s => drueber.some(b => Math.hypot(s[0] - b.x, s[1] - b.y) < b.r)).length;
      it.o = { ...it.o, pflanzung: dunkel > 0.35 * S.length ? 'schatten' : 'graeser' };
    }
  }
  function ecke(D, e, q, items, pflanzen) {
    const SZ = q.szenen,
      l = SZ.baue(e.id, { g: e.g, k: 0 });
    if (!l) return;
    const L = D.L,
      welt = P => P.map(p => [p[0], p[1]]),
      U = {
        nord: q.nord || 0,
        grenze: L.site.boundary,
        bauten: [...(L.site.buildings || []).map(b => ({ key: b.key, name: b.name || 'Haus', h: b.h || 6, P: b.foot })), ...(D.bauten || []).filter(b => b.P).map(b => ({ key: b.typ, name: b.typ, h: 2.6, P: welt(b.P) }))], // prettier-ignore
        baeume: [...(L.site.trees || []).map(t => ({ x: t[0], y: t[1], r: 0.25, R: t[2], h: t[3] || t[2] * 2.4 })), ...(D.baeume || []).map(t => ({ x: t.x, y: t.y, r: 0.15, R: t.r, h: t.h || 5 }))], // prettier-ignore
        straeucher: (D.straeucher || []).map(t => ({ x: t.x, y: t.y, r: t.r, h: t.h || 2 })),
        // (those of the design and those of today: no herb of the corner is planted into one)
        wege: [...(D.wege || []), ...(L.site.wege || [])].filter(w => w.L && w.L.length > 1).map(w => welt(w.L)),
        geplant: [
          ...D.flaechen.filter(f => f.P && f.ecke !== e.id && /^(terrasse|platz|kueche|hof|spiel|wasser|stell)$/.test(f.art)).map(f => ({ name: f.name, P: welt(f.P) })), // prettier-ignore
          ...(D.hecken || []).flatMap(h => gerade(h.L, h.b)),
          ...L.klein.map(k => ({ name: k.name, P: k.P })),
        ],
      },
      a = SZ.anker(e.id, e.x, e.y, U, l) || {},
      // (its own tree or wall draws it, but not out of the place it has)
      nah = !e.fest && a.fang && Math.hypot(a.x - e.x, a.y - e.y) < e.r * 0.6 + 0.5,
      m = D.raum.mitte && D.raum.mitte.m && L.R.welt(...D.raum.mitte.m),
      sucht = (SZ.LISTE || []).find(z => z.id === e.id) || {},
      // (what has no wish of its own looks to where the garden is open)
      frei = m && /^(blick|baum)$/.test(sucht.sucht || 'blick') ? ((Math.atan2(m[0] - e.x, m[1] - e.y) * 180) / Math.PI + 450) % 360 : null, // prettier-ignore
      // (a gate one walks through stands across the way that comes in)
      herein = (ENTECKEN.finde(e.id) || {}).tor ? einmuendung(D, e) : null,
      az0 = e.fest ? e.az : herein ? herein.az : nah && a.az != null ? a.az : (frei ?? SZ.richtung(e.id, e.x, e.y, U).az), // prettier-ignore
      setze = az => SZ.setze(l, { x: nah ? a.x : e.x, y: nah ? a.y : e.y, az }, U, nah ? a : null),
      // (a film begins while the sky in the north-west is still bright: nobody in front of an open-air cinema looks into it)
      blendet = S => S.items.some(it => it.typ === 'freiluftkino' && (it.az + 90) % 360 > 250 && (it.az + 90) % 360 < 340); // prettier-ignore
    let az = az0,
      S = setze(az0);
    // (looking there some of it would stand in the way of something: turned a little, more of it finds room – unless it lies on a step in the slope, which is as wide as it is this way round)
    for (const w of (nah && a.az != null) || herein || e.stufe ? [] : [20, -20, 45, -45, 90, -90, 180]) {
      if (!(S.weg || []).length && !blendet(S)) break;
      const T = setze((az0 + w + 360) % 360),
        [vorher, nun] = [blendet(S), blendet(T)];
      if (nun < vorher || (nun === vorher && (T.weg || []).length < (S.weg || []).length)) {
        S = T;
        az = (az0 + w + 360) % 360;
      }
    }
    e.az = Math.round(az);
    e.fehlt = S.weg || [];
    const st = 'ent-ecke-' + e.id,
      // (on a slope nothing is mown beside it: a strip of grass would be dug level or get steps like a way)
      schraeg = !!L.relief && L.relief.steil[Math.max(0, L.R.zelle(...L.R.lok(e.x, e.y)))] > 0.12,
      // (a wall draws its corner near: what would reach into it by a few centimetres stands a hand off it)
      abWand = it => {
        const [x, y] = [Math.sin((it.az * Math.PI) / 180), Math.cos((it.az * Math.PI) / 180)],
          tief = (a, b) => Math.max(-9, ...U.bauten.flatMap(w => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => GBFORM.abstand(w.P, a + (u * it.o.w * x - v * it.o.d * y) / 2, b + (u * it.o.w * y + v * it.o.d * x) / 2)))), // prettier-ignore
          t = it.typ === 'ding' && it.o.w && it.o.d ? tief(it.x, it.y) : -9;
        if (t < 0.01 || t > 0.5) return it;
        const ab = Array.from({ length: 16 }, (_, i) => [it.x + Math.sin((i * Math.PI) / 8) * (t + 0.06), it.y + Math.cos((i * Math.PI) / 8) * (t + 0.06)]); // prettier-ignore
        const m = ab.sort((a, b) => tief(...a) - tief(...b))[0];
        return { ...it, x: r2(m[0]), y: r2(m[1]) };
      },
      D0 = S.items.filter(it => !(schraeg && it.typ === 'weg-frei' && it.o.belag === 'gras')).map(it => abWand({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o, st })).flatMap(it => vorDerHecke(D, it)); // prettier-ignore
    // (what would stand beside that step would need one of its own, with a wall round it: a tub, a pile of wood – it stays away)
    const drauf = it => !e.stufe || it.typ !== 'ding' || GBFORM.abstand(e.stufe, it.x, it.y) > -0.65;
    items.push(...endet(D, e, herein ? durchs(D0, herein) : angeschlossen(D, e, D0)).filter(drauf));
    // (what wants more sun than its place in the corner has stays in the nursery)
    const sonne = p => L.sonne[Math.max(0, L.R.zelle(...L.R.lok(p.x, p.y)))];
    for (const p of S.pflanzen) if (!D.licht || D.licht(p.id) <= sonne(p) + 0.5) pflanzen.push({ id: p.id, x: p.x, y: p.y, st: 'ent-ecke-' + e.id }); // prettier-ignore
  }
  const mitte = it =>
      it.o.f
        ? GBFORM.welt(
            it,
            it.o.f.p.map(p => [p[0], p[1]])
          )
        : [[it.x, it.y]],
    neuerWeg = (it, P, b) => {
      const t = GBFORM.legen(P.map(p => [r2(p[0]), r2(p[1])]), { zu: false, b, az: 90 }); // prettier-ignore
      return t ? { ...it, x: t.x, y: t.y, az: t.az, o: { ...it.o, ...t.o } } : it;
    };
  // a corner's own path ends before the hedge and inside the border, with both of its edges: the longest piece of it that does
  function vorDerHecke(D, it) {
    if (it.typ !== 'weg-frei' || it.o.f.zu) return [it];
    const b = it.o.f.b / 2,
      H = (D.hecken || []).map(h => ({ L: GBFORM.kurve(h.L.map(p => [p[0], p[1]]), false, 0.25), b: h.b / 2 })), // prettier-ignore
      W = GBFORM.kurve(mitte(it), false, 0.25),
      gut = W.map(p => GBFORM.abstand(D.L.site.boundary, p[0], p[1]) > b + 0.08 && !H.some(h => h.L.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < h.b + b))); // prettier-ignore
    if (gut.every(Boolean)) return [it];
    let P = [];
    for (let i = 0; i < W.length;) {
      let j = i;
      while (j < W.length && gut[j] === gut[i]) j++;
      if (gut[i] && j - i > P.length) P = W.slice(i, j);
      i = j;
    }
    return P.length > 1 && GBFORM.laenge(P) > 0.8 ? [neuerWeg(it, GBFORM.duenn(P, 0.03), it.o.f.b)] : [];
  }
  // on a step in the slope a corner's own path ends there: led out of it again it would be a stair to nowhere. Where a way of the garden comes in it needs no stepping stones
  function endet(D, e, L) {
    if (!e.stufe) return L;
    const wege = (D.wege || []).filter(w => w.L && w.L.length > 1).flatMap(w => GBFORM.kurve(w.L.map(p => [p[0], p[1]]), false, 0.3)), // prettier-ignore
      anWeg = p => wege.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.8),
      hin = wege.some(q => GBFORM.abstand(e.stufe, q[0], q[1]) > -0.5);
    return L.flatMap(it => {
      if (it.typ !== 'weg-frei') return [it];
      if (hin && it.o.belag === 'tritt') return [];
      const W = GBFORM.kurve(mitte(it), false, 0.25),
        drin = W.map(p => GBFORM.abstand(e.stufe, p[0], p[1]) > 0.2),
        [a, z] = [drin.indexOf(true), drin.lastIndexOf(true)],
        P = a < 0 ? [] : W.slice(anWeg(W[0]) ? 0 : a, (anWeg(W[W.length - 1]) ? W.length - 1 : z) + 1);
      return P.length > 1 && GBFORM.laenge(P) > 0.6 ? [neuerWeg(it, GBFORM.duenn(P, 0.03), it.o.f.b)] : [];
    });
  }
  // the path of a gate begins at the garden's way
  const durchs = (L, { p }) =>
    L.map(it => {
      if (it.typ !== 'weg-frei' || !/^(kies|splitt|platten)$/.test(it.o.belag)) return it;
      const P = mitte(it),
        [a, z] = [P[0], P[P.length - 1]].map(q => Math.hypot(q[0] - p[0], q[1] - p[1]));
      return neuerWeg(it, [p, ...(a < z ? P : P.reverse())], it.o.f.b);
    });
  // A corner has stepping stones of its own that end somewhere at its edge. Here a way of the garden comes in at a certain place: from there they lead to its paving, between the things
  // that stand there; where it has none, round its edge to where its own begin. What would lead nowhere stays away.
  const SITZT = /bank|stuhl|sessel|liege|haengematte|tisch|tafel|garnitur|deck/,
    // the four corners of a thing
    eck = it => {
      const [b, d] = [it.o.w || 0.8, it.o.d || 0.8],
        a = ((it.az || 0) * Math.PI) / 180,
        k = [Math.sin(a), Math.cos(a)];
      return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [it.x + (u * b * k[0]) / 2 - (v * d * k[1]) / 2, it.y + (u * b * k[1]) / 2 + (v * d * k[0]) / 2]); // prettier-ignore
    };
  function angeschlossen(D, e, L) {
    const w = L.findIndex(it => it.typ === 'weg-frei' && it.o.belag === 'tritt'),
      an = [muendungen(D, e), raender(D, e)].find(A => A.length) || [],
      q = an[0],
      ohne = L.filter((_, i) => i !== w);
    if (!q) return /^insel/.test(e.id) ? L : ohne;
    const voll = L.flatMap(it => {
        if (/^(weg|platz|rasen|wiese)-frei$/.test(it.typ)) return [];
        if (it.o.f) return [{ P: GBFORM.welt(it, GBFORM.umriss(it.o.f)), r: 0.35 }];
        return [{ P: eck(it), r: 0.4 }];
      }),
      frei = (a, b) => {
        const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15));
        return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]).every(p => voll.every(v => GBFORM.abstand(v.P, p[0], p[1]) < -v.r)); // prettier-ignore
      },
      // (as wide and as firm as the garden's ways where nobody may stumble)
      fest = D.W.stufenlos && q.weg,
      stein = { typ: 'weg-frei', x: 0, y: 0, az: 0, st: 'ent-ecke-' + e.id, o: fest ? { belag: 'platten', rand: 'weich' } : { belag: 'tritt', rand: 'weich' } }, // prettier-ignore
      breit = fest ? q.b : 0.5,
      // … and through grass, not through a bed
      gruen = (a, b) =>
        frei(a, b) &&
        [0, 0.25, 0.5, 0.75, 1].every(t => {
          const k = D.L.R.zelle(...D.L.R.lok(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)),
            f = k < 0 ? null : D.flaechen[(D.art[k] || 0) - 1];
          return k >= 0 && !(f && /^(beet|kueche|wasser|spiel)$/.test(f.art));
        }),
      // the last steps from a way of the garden to one of the points Z (ab: that far before it): in a straight line from where that is shortest, or round what stands there → [from, …, to] | null where
      // nothing is missing or nothing leads there
      schritte = (Z, ab) => {
        const W = an.flatMap(a => Z.map(z => ({ a: a.p, z, l: Math.hypot(a.p[0] - z[0], a.p[1] - z[1]) - ab }))).sort((a, b) => a.l - b.l), // prettier-ignore
          bis = ({ a, z, l }) => [a, [a[0] + ((z[0] - a[0]) * l) / (l + ab), a[1] + ((z[1] - a[1]) * l) / (l + ab)]];
        if (!W.length || W[0].l < 0.9) return null;
        const g = W.find(w => w.l < e.r + 1.5 && gruen(...bis(w)));
        if (g) return bis(g);
        return D.L.typ.hang > 0.05 ? null : herum(e, an.map(a => a.p), ab ? vorDem(Z, ab) : Z, gruen); // prettier-ignore
      },
      platz = L.filter(it => it.typ === 'platz-frei').sort((a, b) => GBFORM.inhalt(b.o.f.p) - GBFORM.inhalt(a.o.f.p))[0]; // prettier-ignore
    if (platz) {
      const U = GBFORM.welt(platz, GBFORM.umriss(platz.o.f, { q: 0.3 })),
        m = GBFORM.mitte(U),
        nah = U.map(p => {
          const l = Math.hypot(m[0] - p[0], m[1] - p[1]) || 1;
          return { p: [p[0] + ((m[0] - p[0]) * 0.25) / l, p[1] + ((m[1] - p[1]) * 0.25) / l], d: Math.hypot(p[0] - q.p[0], p[1] - q.p[1]) }; // prettier-ignore
        }).sort((a, b) => a.d - b.d); // prettier-ignore
      if (nah[0].d < 0.5) return ohne;
      const z = nah.find(k => k.d < nah[0].d + 2.5 && frei(q.p, k.p));
      if (z) return [...ohne, neuerWeg(stein, [q.p, z.p], breit)];
      // (the way comes in behind a wall or a bench and goes on beside it: then from where it has passed that)
      const seit = schritte(
        nah.map(k => k.p),
        0
      );
      if (seit) return [...ohne, neuerWeg(stein, seit, breit)];
      const um = rundum(e, q.p, nah, frei, D.L.typ);
      if (um) return [...ohne, neuerWeg(stein, um, breit)];
    }
    if (w < 0) {
      // (a hammock, a long table, a deck at the pond stand in the grass, and a way that ends at its edge ends nowhere: the last steps lead to the thing itself)
      const wert = it => (SITZT.test(it.o.moebel ? it.o.moebel[0].d : it.typ) ? 9 : 0) + it.o.w * it.o.d,
        d = L.filter(it => !it.o.f && it.o.w * it.o.d > 0.3).sort((a, b) => wert(b) - wert(a))[0],
        z = d && schritte(GBFORM.kurve(eck(d), true, 0.2), 0.5);
      return z ? [...L, neuerWeg(stein, z, breit)] : L;
    }
    const P = mitte(L[w]),
      von = p => Math.atan2(p[0] - e.x, p[1] - e.y),
      weit = p => Math.hypot(p[0] - e.x, p[1] - e.y),
      aussen = weit(P[0]) > weit(P[P.length - 1]) ? P : P.slice().reverse(), // (from its edge inwards)
      a = von(aussen[0]),
      dw = ((((von(q.p) - a) * 180) / Math.PI + 540) % 360) - 180;
    if (Math.abs(dw) > 115) return ohne;
    const r = Math.min(weit(aussen[0]), e.r - 0.35),
      n = Math.floor(Math.abs(dw) / 28),
      bogen = Array.from({ length: n }, (_, i) => {
        const g = a + ((dw * (i + 1)) / (n + 1)) * (Math.PI / 180);
        return [e.x + r * Math.sin(g), e.y + r * Math.cos(g)];
      }),
      W = [q.p, ...bogen.reverse(), ...aussen.slice(n ? 1 : 0)],
      // (on a slope every place has its own height: a way along the edge of another one would cut steps into it, and one round its own would climb up and down again)
      steil = D.L.typ.hang > 0.05,
      stufen = steil ? D.flaechen.filter(f => /^(platz|terrasse|hof|kueche|spiel|stell)$/.test(f.art) && f.P && f.id !== 'ecke-' + e.id) : [], // prettier-ignore
      hoch = W.map(p => p[0] * Math.sin((D.L.typ.bergab * Math.PI) / 180) + p[1] * Math.cos((D.L.typ.bergab * Math.PI) / 180)), // prettier-ignore
      sauber =
        !n ||
        !steil ||
        ((Math.max(...hoch) - Math.min(...hoch)) * D.L.typ.hang < 0.4 &&
          !stufen.some(f => GBFORM.kurve(W, false, 0.25).some(p => GBFORM.abstand(f.P, p[0], p[1]) > -breit / 2 - 0.35))); // prettier-ignore
    return sauber && W.slice(1).every((p, i) => i >= n || frei(W[i], p)) ? [...ohne, neuerWeg(fest ? stein : L[w], W, breit)] : ohne; // prettier-ignore
  }
  // the places that far before the outline Z of a thing
  const vorDem = (Z, ab) => {
    const m = GBFORM.mitte(Z);
    return Z.map(z => {
      const l = Math.hypot(z[0] - m[0], z[1] - m[1]) || 1;
      return [z[0] + ((z[0] - m[0]) * ab) / l, z[1] + ((z[1] - m[1]) * ab) / l];
    });
  };
  // round everything that stands in a corner: the shortest way from one of the points A to one of the places Z, with few bends → [a, …, z] | null. frei(a, b): may one walk straight from a to b?
  function herum(e, A, Z, frei) {
    const S = 0.25,
      R = e.r + 1.6,
      n = 2 * Math.ceil(R / S) + 3,
      ort = i => [e.x + ((i % n) - (n >> 1)) * S, e.y + (Math.floor(i / n) - (n >> 1)) * S],
      zelle = p => (Math.round((p[1] - e.y) / S) + (n >> 1)) * n + Math.round((p[0] - e.x) / S) + (n >> 1),
      offen = Array.from({ length: n * n }, (_, i) => {
        const p = ort(i);
        return Math.hypot(p[0] - e.x, p[1] - e.y) <= R && frei(p, p);
      }),
      weit = new Float32Array(n * n).fill(1e9),
      her = new Int32Array(n * n).fill(-1),
      von = new Map();
    let rand = [];
    for (const a of A) {
      const i = zelle(a);
      if (offen[i] && !von.has(i)) {
        von.set(i, a);
        weit[i] = 0;
        rand.push(i);
      }
    }
    while (rand.length) {
      const neu = new Set();
      for (const i of rand)
        for (let d = 0; d < 9; d++) {
          const j = i + (d % 3) - 1 + (Math.floor(d / 3) - 1) * n,
            w = weit[i] + (d % 2 ? 1 : 1.414);
          if (offen[j] && w < weit[j] - 1e-3) {
            weit[j] = w;
            her[j] = i;
            neu.add(j);
          }
        }
      rand = [...neu];
    }
    const z = Z.map(p => ({ p, w: weit[zelle(p)] ?? 1e9, i: zelle(p) })).sort((a, b) => a.w - b.w)[0];
    if (!z || z.w * S > 2 * e.r + 2.5) return null;
    const P = [z.p];
    let i = z.i;
    while (her[i] >= 0) P.push(ort((i = her[i])));
    P.push(von.get(i));
    P.reverse();
    const W = [P[0]];
    for (let a = 0; a < P.length - 1;) {
      let b = P.length - 1;
      while (b > a + 1 && !frei(P[a], P[b])) b--;
      W.push(P[b]);
      a = b;
    }
    return GBFORM.laenge(W) > 0.9 ? W : null;
  }
  // no straight line from p to one of the places at the edge of a corner's paving (nah: [{ p }]): once round what stands before it, the shortest such way → [p, bend, end] | null
  function rundum(e, p, nah, frei, typ) {
    const l = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
      g = (typ.bergab * Math.PI) / 180,
      tal = q => (q[0] * Math.sin(g) + q[1] * Math.cos(g)) * typ.hang,
      W = [];
    for (let r = e.r - 0.4; r > 1; r -= 0.7)
      for (let i = 0; i < 24; i++) {
        const m = [e.x + r * Math.sin((i * Math.PI) / 12), e.y + r * Math.cos((i * Math.PI) / 12)];
        if (l(p, m) < 0.8 || !frei(p, m)) continue;
        const Z = nah.map(k => ({ z: k.p, d: l(m, k.p) })).sort((a, b) => a.d - b.d); // prettier-ignore
        for (const { z, d } of Z.slice(0, 6)) W.push({ W: [p, m, z], l: l(p, m) + d });
      }
    // (on a slope it gets its steps, but it does not go down to climb up again)
    const gut = q => {
      const [a, m, z] = q.W.map(tal),
        K = GBFORM.kurve(q.W, false, 0.15);
      return m > Math.min(a, z) - 0.2 && m < Math.max(a, z) + 0.2 && K.every((o, i) => !i || frei(K[i - 1], o));
    };
    const z = W.sort((a, b) => a.l - b.l).find(gut);
    return z && z.l < 2 * e.r + 2 ? z.W : null;
  }
  // where the ways of the garden, new ones and those of today, pass the round place of a corner, the nearest point first → [{ p: at the way's edge, az: heading from there to its middle, b, weg }]
  function muendungen(D, e) {
    const aus = [];
    for (const w of [...(D.wege || []), ...(D.L.site.wege || [])]) {
      if (!w.L || w.L.length < 2 || w.art === 'tritt') continue;
      const L = GBFORM.kurve(w.L.map(p => [p[0], p[1]]), false, 0.25); // prettier-ignore
      for (const p of L) {
        const d = Math.hypot(p[0] - e.x, p[1] - e.y);
        if (d > 1.4 && d <= e.r + 1.6) aus.push({ d, p, b: w.b || 1, w });
      }
    }
    return aus
      .sort((a, b) => a.d - b.d)
      .map(m => {
        const v = [(e.x - m.p[0]) / m.d, (e.y - m.p[1]) / m.d],
          t = Math.min(m.d - 1.3, m.b / 2 - 0.1);
        return {
          p: [m.p[0] + v[0] * t, m.p[1] + v[1] * t],
          az: ((Math.atan2(v[0], v[1]) * 180) / Math.PI + 360) % 360,
          b: m.b,
          weg: m.w,
        };
      });
  }
  const einmuendung = (D, e) => muendungen(D, e)[0] || null;
  // … and where no way does: the edge of the firm ground beside it, a court of gravel or the terrace
  const raender = (D, e) =>
    D.flaechen
      .filter(f => f.P && !f.ecke && /^(terrasse|platz|hof)$/.test(f.art))
      .flatMap(f =>
        GBFORM.kurve(
          f.P.map(p => [p[0], p[1]]),
          true,
          0.3
        ).map(p => ({ p, d: Math.hypot(p[0] - e.x, p[1] - e.y), b: 1.2, weg: f }))
      ) // prettier-ignore
      .filter(m => m.d > 1.4 && m.d <= e.r + 1.6)
      .sort((a, b) => a.d - b.d);
  return { idee };
})();
