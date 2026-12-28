// ===================== entwurf 11: a design as the things of the 3D garden (ENTDINGE, pure) =====================
// The design says where; the garden planner has had the things for a long time: free areas, ways, hedges (gbau/gb_flaeche.js, gb_weg.js, gb_linie.js), huts, loose things, plants, corners.
//   ENTDINGE.idee(D, q)   → { name, text, items: [{ typ, x, y, az, o, st }], pflanzen: [{ id, x, y, st }], eben: [{ P }], ecken: [{ id, x, y, az, g }] }, as gbau/gb_ideen.js makes an idea
//     q: { kat(typ) → the catalogue's entry or null, so that nothing is set that the page does not know;  szenen: GBSZENEN (gbau/gb_szenen.js), then the ready-made corners are laid
//          out as things and plants, too (without it only `ecken` says where they belong);  nord: heading of true north in the drawing }
// What is there today stays as it is: lawn, meadow and beds end exactly at the walls, the paving and the ways, whatever shape those have; nothing lies outside the border.
import { GBFORM } from '../gbau/gb_form.js';
import { ENTRASTER } from './entwurf_raster.js';
import { ENTSCHNITT } from './entwurf_schnitt.js';
export const ENTDINGE = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    PFLANZUNG = { stauden: 'stauden', graeser: 'graeser', praerie: 'praerie', rosen: 'rosen', lavendel: 'kraeuter', bauern: 'bauern', falter: 'falter', schatten: 'schatten', wild: 'waldboden', gemuese: 'gemuese' }, // prettier-ignore
    BELAG = { platten: 'platten', kies: 'kies', splitt: 'splitt', holz: 'holz', mulch: 'splitt' },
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
      // (what is bigger than one thing can be becomes several) → the last of them
      lege = (typ, P, o, st, zu = true, b, loch) => {
        if (!P || P.length < (zu ? 3 : 2) || !da(typ)) return null;
        const L = stuecke(P, zu);
        // (between two halves of a lawn runs no edging)
        if (zu && L.length > 1 && o.rand) o = { ...o, rand: 'weich' };
        return L.map(Q => lege1(typ, Q, o, st, zu, b, loch)).pop();
      },
      lege1 = (typ, P, o, st, zu, b, loch) => {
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
    // a round line may swing out over the border between two of its points: there it runs straight, and at worst a way gets a little narrower
    function drinnen(P, zu, b, weg) {
      let t = null;
      for (let n = 0; n < 8; n++) {
        t = GBFORM.legen(P, { zu, b, az: 90 });
        if (!t || !(zu || weg)) return t;
        let raus = null;
        for (const p of GBFORM.umriss(t.o.f)) {
          const q = [p[0] + t.x, p[1] + t.y],
            d = GBFORM.abstand(bd, q[0], q[1]);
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
          if (!weg) return t;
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
    function hinein(p, d) {
      if (!d) return p;
      if (d > 0.3 && D.L.gate && Math.hypot(p[0] - D.L.gate[0], p[1] - D.L.gate[1]) < 0.7) d = 0.16;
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
    for (const f of D.flaechen) {
      if (f.bestand || !f.P) continue;
      const st = f.id === 'terrasse' ? 'terrasse' : 'ent-' + f.id.replace(/\W/g, '-');
      if (f.basis) {
        const { art, loch } = land(f);
        if (GRAS[art]) lege('rasen-frei', f.P, { gras: GRAS[art], rand: 'weich' }, 'ent-land', true, 0, loch);
        else lege('wiese-frei', f.P, { wiese: WIESE[art] || 'bunt', halme: 1 }, 'ent-land', true, 0, loch); // prettier-ignore
        continue;
      }
      if (f.ecke) {
        // (the drawing of a large plot says which way its corners look; in high grass each lies on a mown round)
        ecken.push({ id: f.ecke, x: f.ort[0], y: f.ort[1], az: f.az || 0, g: f.g || 0, r: f.r, fest: !!f.zone });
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
          f.P,
          { gras: D.W.natur || f.frei ? 'kraeuter' : 'kurz', rand: eckig ? 'stahl' : 'weich' },
          st
        );
      else if (f.art === 'wiese' || f.art === 'obst' || f.art === 'hain')
        lege('wiese-frei', f.P, { wiese: f.art === 'obst' ? 'margerite' : f.art === 'hain' ? 'hoch' : 'bunt' }, st); // prettier-ignore
      else if (f.art === 'terrasse' || f.art === 'platz' || f.art === 'hof' || f.art === 'stell') {
        lege('platz-frei', f.P, { belag: BELAG[f.belag] || 'splitt', rand: eckig ? 'stahl' : 'weich' }, st);
        eben.push({ P: f.P.map(p => [p[0], p[1]]), st });
      } else if (f.art === 'spiel') lege('rasen-frei', f.P, { gras: 'kurz', rand: 'holz' }, st);
      else if (f.art === 'kueche') {
        lege('platz-frei', f.P, { belag: 'splitt', rand: 'holz' }, st);
        eben.push({ P: f.P.map(p => [p[0], p[1]]), st });
      } else if (f.art === 'wasser') lege('teich-frei', f.P, { ufer: eckig ? 'kies' : 'natur' }, st);
      else if (f.art === 'beet') lege('beet-frei', f.P, { pflanzung: 'rosen', rand: 'weich' }, st);
    }
    for (const f of D.flaechen.filter(x => x.art === 'weg')) if (f.linie && f.m2 > 0.1) lege('weg-frei', f.linie, { belag: f.belag === 'gras' ? 'gras' : { platten: 'platten', kies: 'kies', splitt: 'splitt', mulch: 'mulch' }[f.belag] || 'kies', rand: eckig ? 'stahl' : 'weich' }, 'ent-weg', false, f.b); // prettier-ignore
    for (const b of D.beete || []) {
      lege('beet-frei', b.P, { pflanzung: PFLANZUNG[b.pflanzung] || 'stauden', rand: b.rand || 'weich' }, b.art === 'gehoelz' ? 'ent-gehoelz' : 'ent-beet', true, 0, b.loecher); // prettier-ignore
    }
    // beds of the kitchen garden in a frame of planks: knee-high ones, or at the height of a table where somebody wants it easy
    for (const r of D.beetreihen || []) {
      const m = GBFORM.mitte(r.P),
        az = D.L.typ.az + (r.d > r.w ? 0 : 90),
        d = r2(Math.min(1.4, Math.min(r.w, r.d))),
        // (where the room only lets it lie east to west, one that is not half as long again as it is wide still gets sun from both sides)
        quer = Math.abs(Math.sin((az * Math.PI) / 180)) > 0.86,
        w0 = Math.min(4, Math.max(r.w, r.d)),
        w = r2(quer && w0 > 1.4 * d && w0 < 1.7 * d ? 1.4 * d : w0);
      stelle('hochbeet', m[0], m[1], az, { w, d, h: D.W.hochbeet ? 0.75 : 0.4 }, 'ent-kueche');
    }
    for (const h of D.hecken || []) {
      if (h.art !== 'beeren') lege('hecke-frei', h.L, { hecke: h.art, h: h.h }, 'ent-hecke', false, h.b);
    }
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
    const HAUS = { geraeteschuppen: 'schuppen', gartenlaube: 'laube', saunahaus: 'sauna', gewaechshaus: 'gewaechshaus', 'gartenhaus-pult': 'pulthaus' }; // prettier-ignore
    for (const b of D.bauten || []) {
      if (b.typ === 'kompost') stelle('kompost', b.x, b.y, b.az, { w: 1, d: 0.9 }, 'ent-hof');
      else stelle(HAUS[b.typ] || b.typ, b.x, b.y, b.az, { w: r2(b.w), d: r2(b.d) }, 'ent-bau');
    }
    // the things of the parts of a large plot
    for (const Z of (D.ausbau && D.ausbau.zaeune) || [])
      lege('zaun-frei', Z.L.map(p => [p[0], p[1], 1]), { h: Z.h || 1.2, ...(Z.koppel ? { zaun: 'koppelzaun' } : {}) }, 'ent-zaun', false, 0.2); // prettier-ignore
    for (const s of (D.ausbau && D.ausbau.sachen) || []) {
      const st = s.bau ? 'ent-bau' : 'ent-sache',
        quer = s.quer || s.dreh === 90; // (its length runs to its front)
      if (s.typ === 'ding') moebel(s.ding, s.x, s.y, s.az + (quer ? 90 : 0), quer ? s.d : s.w, quer ? s.w : s.d, st, s.h);
      else if (s.flaeche) lege(s.typ, s.flaeche, { ...s.o }, st);
      else stelle(s.typ, s.x, s.y, s.az + (quer ? 90 : 0), { ...s.o }, st);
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
    for (const m of M.filter(x => x.was === 'liege').slice(0, 2))
      moebel('sonnenliege', m.x, m.y, m.az + 90, 1.9, 0.7, 'terrasse', 0.8);
    const bank = eins('bank'),
      rund = eins('tischrund');
    if (bank)
      stelle('gartenbank', bank.x, bank.y, bank.az, { w: Math.max(1.2, r2(bank.w)), d: 0.7, h: 0.9 }, 'ent-ziel');
    if (rund) moebel('tisch-rund', rund.x, rund.y, 0, 0.8, 0.8, 'ent-ziel', 0.75);
    const spaet = eins('abendbank');
    if (spaet) stelle('gartenbank', spaet.x, spaet.y, spaet.az, { w: 1.5, d: 0.7, h: 0.9 }, 'ent-abend');
    const glut = eins('feuerschale');
    if (glut) moebel('feuerschale', glut.x, glut.y, 0, 0.8, 0.8, 'ent-ziel', 0.5);
    const feuer = eins('feuerstelle');
    if (feuer) stelle('feuerstelle', feuer.x, feuer.y, 0, { w: 2.6, d: 2.6 }, 'ent-feuer');
    const sand = eins('sandkasten'),
      schaukel = eins('schaukel');
    if (sand) stelle('sandkasten', sand.x, sand.y, sand.az, { w: Math.max(1.4, r2(sand.w)), d: Math.max(1.4, r2(sand.d)) }, 'ent-spiel'); // prettier-ignore
    if (schaukel) stelle('schaukel', schaukel.x, schaukel.y, schaukel.az, { w: 2.4, d: 1.8 }, 'ent-spiel');
    if (q.szenen) for (const e of ecken) ecke(D, e, q, items, pflanzen);
    const t = D.text || {},
      alle = passend(items, D.L.site, loecher, hinein);
    if (land) saeen(alle);
    return { name: t.name || D.K.name, text: t.idee || D.K.idee, worte: (t.warum || []).map(w => w.satz), items: alle, pflanzen, eben, ecken }; // prettier-ignore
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
    const W = items.filter(i => i.typ === 'wiese-frei' && i.o.halme).map(i => ({ i, m2: GBFORM.inhalt(GBFORM.umriss(i.o.f)) })),
      ganz = W.reduce((s, w) => s + w.m2, 0) || 1;
    for (const { i, m2 } of W) i.o.halme = Math.max(30, Math.round((HALME * m2) / ganz));
  }
  // a thing of the garden has eighty points at most: a bigger outline keeps those that count (…, tol: how far it may move for that), or becomes two
  const PUNKTE = 78;
  function wenig(P, tol, bis = 1e9) {
    let Q = P;
    for (; Q.length > PUNKTE && tol <= bis; tol *= 1.4) Q = ENTRASTER.vereinfache(P, tol);
    return Q;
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
      m = quer ? (K[0] + K[1]) / 2 : (K[2] + K[3]) / 2,
      H = (quer ? [[K[0] - 9, K[2] - 9], [m, K[2] - 9], [m, K[3] + 9], [K[0] - 9, K[3] + 9]] : [[K[0] - 9, K[2] - 9], [K[1] + 9, K[2] - 9], [K[1] + 9, m], [K[0] - 9, m]]); // prettier-ignore
    return [...ENTSCHNITT.innen(P, H), ...ENTSCHNITT.ohne(P, H)];
  }
  // the design is drawn on cells of up to half a metre: here its areas get the edge that is there. One that a way of today runs through becomes two
  function passend(items, site, loecher, hinein) {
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
        T = weich ? A.flatMap(P => ENTSCHNITT.ohneAlle(P, [...heute, ...(loecher.get(it) || [])])) : A;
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
          const t = GBFORM.legen(Q.map(p => hinein([p[0], p[1], 1], 0.03)), { zu: true, az: 90 }); // prettier-ignore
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
  // a ready-made corner on the place the design keeps for it: turned as it likes to look, at its tree or wall, and out of the way of all that stands round it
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
        wege: (D.wege || []).filter(w => w.linie && w.linie.length > 1).map(w => welt(w.linie)),
        geplant: [
          ...D.flaechen.filter(f => f.P && f.ecke !== e.id && /^(terrasse|platz|kueche|hof|spiel|wasser|stell)$/.test(f.art)).map(f => ({ name: f.name, P: welt(f.P) })), // prettier-ignore
          ...(D.hecken || []).flatMap(h => gerade(h.L, h.b)),
        ],
      },
      a = SZ.anker(e.id, e.x, e.y, U, l) || {},
      // (its own tree or wall draws it, but not out of the place it has)
      nah = !e.fest && a.fang && Math.hypot(a.x - e.x, a.y - e.y) < e.r * 0.6 + 0.5,
      m = D.raum.mitte && D.raum.mitte.m && L.R.welt(...D.raum.mitte.m),
      sucht = (SZ.LISTE || []).find(z => z.id === e.id) || {},
      // (what has no wish of its own looks to where the garden is open)
      frei = m && /^(blick|baum)$/.test(sucht.sucht || 'blick') ? ((Math.atan2(m[0] - e.x, m[1] - e.y) * 180) / Math.PI + 450) % 360 : null, // prettier-ignore
      az0 = e.fest ? e.az : nah && a.az != null ? a.az : (frei ?? SZ.richtung(e.id, e.x, e.y, U).az),
      setze = az => SZ.setze(l, { x: nah ? a.x : e.x, y: nah ? a.y : e.y, az }, U, nah ? a : null);
    let az = az0,
      S = setze(az0);
    // (looking there some of it would stand in the way of something: turned a little, more of it finds room)
    for (const w of nah && a.az != null ? [] : [20, -20, 45, -45, 90, -90, 180]) {
      if (!(S.weg || []).length) break;
      const T = setze((az0 + w + 360) % 360);
      if ((T.weg || []).length < S.weg.length) {
        S = T;
        az = (az0 + w + 360) % 360;
      }
    }
    e.az = Math.round(az);
    e.fehlt = S.weg || [];
    for (const it of S.items) items.push({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o, st: 'ent-ecke-' + e.id });
    for (const p of S.pflanzen) pflanzen.push({ id: p.id, x: p.x, y: p.y, st: 'ent-ecke-' + e.id });
  }
  return { idee };
})();
