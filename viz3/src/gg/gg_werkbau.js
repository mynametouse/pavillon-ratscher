// ===================== V45: watching a workshop being built, from the empty ground to the last shelf (GGWBAU) =====================
// Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird. Also wie eine bis mehrere Personen die Werkstatt aufbauen und einrichten …
// Und es muss wirklich jeder Schritt gezeigt werden. Also auch die Zwischenschritte sollen gezeigt werden. Und nichts soll einfach erscheinen oder plötzlich spawnen. Auch nicht die Personen“.
// The stages of the area „Werkstatt“ (fert/fert_werkstatt_bau.js) as films on the stage of gg/gg_schau.js: people come from the gate, take the garage down sheet by sheet, carry it over and put it up
// again; what stands in the model is taken apart (gg/gg_zerlegt.js), moved after a plan (gg/gg_umzug.js) and stands there at the end as the model has it.
//   GGWBAU.filme(stage, E)      the films of a stage of the workshop E (gg/gg_werkbereich.js S.E): [{ id, name, L }] | []
//   GGWBAU.spiele(films, { fertig(ganz) })   plays them one after the other without a break       GGWBAU.L(id)   what the stage asks for (gg/gg_schau.js)        GGWBAU.an
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GARAGE } from '../garden/garage.js';
import { WORKS } from '../garden/workshop.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGZERL as Z } from './gg_zerlegt.js';
import { GGUMZUG as U } from './gg_umzug.js';
import { GGSCHAU } from './gg_schau.js';
import { GGWERK } from './gg_werkstatt.js';
import { GGVOR } from './gg_vor.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
export const GGWBAU = (() => {
  const { hypot, max, min, atan2, PI } = Math;
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // ---------------------------------------------------------------- things of the model, hidden while their pieces play ----------------------------------------------------------------
  // (a layer no camera draws, as werk/platz_stueck.js does it: core/assets.js CULL and render/fern.js ask `fort` first)
  function verstecke(netze, an) {
    for (const o of netze) {
      o.userData.fort = an;
      o.layers.mask = an ? 0 : 1;
    }
    markDirty(true);
  }
  // ---------------------------------------------------------------- a free place for the piles ----------------------------------------------------------------
  // the nearest to `ziel` where a rectangle w × d (along the frame turned by grad) lies free: on open ground, off the ways of trees and houses, outside the outlines `nicht`
  function platz(ziel, w, d, grad, nicht, frei) {
    const a = (grad * PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      passt = (x, y) => {
        for (let u = -w / 2; u <= w / 2 + 0.01; u += w / Math.ceil(w / 0.4))
          for (let v = -d / 2; v <= d / 2 + 0.01; v += d / Math.ceil(d / 0.4)) {
            const p = [x + u * c - v * s, y + u * s + v * c];
            if (!frei(p[0], p[1]) || nicht.some(q => GBREGELN.inP(p, q))) return false;
          }
        return true;
      };
    for (let r = 0; r < 14; r += 0.5)
      for (let k = 0, n = max(1, Math.round(r * 5)); k < n; k++) {
        const v = (k / n) * 2 * PI,
          x = ziel[0] + r * Math.sin(v),
          y = ziel[1] + r * Math.cos(v);
        if (passt(x, y)) return U.ort(x, y, grad, boden(x, y));
      }
    return U.ort(ziel[0], ziel[1], grad, boden(ziel[0], ziel[1]));
  }
  // ---------------------------------------------------------------- the garage ----------------------------------------------------------------
  const wo = () => {
    const g = GARAGE.lage();
    return U.ort(g.cx + 2 * g.c - 2 * g.s, g.cy + 2 * g.s + 2 * g.c, (atan2(g.s, g.c) * 180) / PI);
  };
  const G = { teile: null, netze: null, rest: null };
  function garage() {
    if (G.teile) return G;
    const alt = GARAGE.alt,
      tore = GARAGE.GAR.alt.leaves,
      huelle = [],
      inhalt = [];
    alt.updateMatrixWorld(true);
    const geh = (o, drin) => {
      if (o.userData.platte) return;
      const i = drin || o.name === 'garage-inhalt' || /^garage:(regale|gross|klein)$/.test(o.userData.haus2 || '');
      if (o.isMesh && !o.isInstancedMesh) (i ? inhalt : huelle).push(o);
      for (const c of o.children) if (!tore.some(t => t.g === c)) geh(c, i);
    };
    geh(alt, false);
    const zu = Z.matrix(wo()).invert(),
      Q = Z.nimm(huelle, zu, U.GARAGE.regeln(GARAGE.stoff, GARAGE.Z0, GARAGE.HW), { einzeln: m => m === GARAGE.stoff.blech || m === GARAGE.stoff.innen }); // prettier-ignore
    G.teile = Q.teile;
    G.rest = Q.rest;
    const tn = [];
    for (const [i, t] of tore.entries()) {
      const N = [];
      t.g.traverse(o => o.isMesh && N.push(o));
      tn.push(...N);
      G.teile.push(...Z.nimm(N, zu, [{ id: i ? 'tor-o' : 'tor-w', name: 'Torflügel', art: 'tor', kg: 26, lager: 'blech', n: [0, 1], passt: () => true }]).teile); // prettier-ignore
    }
    // everything that is the garage – not the base it stands on
    G.netze = [];
    const alle = o => {
      if (o.userData.platte) return;
      if (o.isMesh) G.netze.push(o);
      o.children.forEach(alle);
    };
    alle(alt);
    G.netze.push(...tn.filter(o => !G.netze.includes(o)));
    return G;
  }
  // A, B: where it stands before and after; nicht: what else will be built (outlines on the site)
  function garageFilme(A, B, nicht) {
    const T = garage().teile,
      ids = T.map(t => t.id),
      frei = GGSCHAU.frei(null, 'garage'),
      reihen = U.GARAGE.haufen(ids),
      H1 = U.haeufen(T, reihen),
      H2 = U.haeufen(T, reihen.map(r => r.map(g => Object.assign({}, g, { ids: g.ids.slice().reverse() })))), // prettier-ignore
      grund = (P, e) => [[-e, -e], [e, -e], [e, e], [-e, e]].map(p => U.um(P, [p[0], p[1], 0]).slice(0, 2)), // prettier-ignore
      weg = [B.t[0] - A.t[0], B.t[1] - A.t[1]],
      l = hypot(weg[0], weg[1]) || 1,
      n = [weg[0] / l, weg[1] / l],
      um = 2 + H1.d / 2 + 1.7,
      gA = -U.gradVon(A),
      gB = -U.gradVon(B),
      p1 = platz([A.t[0] + n[0] * um, A.t[1] + n[1] * um], H1.w + 1, H1.d + 1, gA, [grund(A, 3.3), grund(B, 3.3)], frei), // prettier-ignore
      p2 = platz([B.t[0] - n[0] * (um + 0.8), B.t[1] - n[1] * (um + 0.8)], H2.w + 1, H2.d + 1, gB, [grund(B, 3.4), ...nicht], frei), // prettier-ignore
      auf = (P, H) => id => H.lage.has(id) && U.nach(P, H.lage.get(id)),
      dreh = Z.dreh,
      TOR = KERN.spots().eingang.pos;
    return [
      { id: 'ab', name: 'Garage abbauen', ort: A, W: U.film({ id: 'garage-ab', name: 'Garage abbauen', teile: T, von: () => A, nach: auf(p1, H1), rahmen: A, haus: true, leisten: [{ von: p1, a: H1.leisten }], schritte: U.GARAGE.ab, ankunft: TOR, dreh }) }, // prettier-ignore
      { id: 'rueber', name: 'Garage nach hinten tragen', ort: p2, W: U.film({ id: 'garage-rueber', name: 'Garage nach hinten tragen', teile: T, von: auf(p1, H1), nach: auf(p2, H2), rahmen: p2, leisten: [{ von: p1, a: H1.leisten }, { von: p2, a: H2.leisten }], schritte: U.GARAGE.rueber, ankunft: TOR, dreh }) }, // prettier-ignore
      { id: 'auf', name: 'Garage aufstellen', ort: B, W: U.film({ id: 'garage-auf', name: 'Garage aufstellen', teile: T, von: auf(p2, H2), nach: () => B, rahmen: B, fertig: true, leisten: [{ von: p2, a: H2.leisten }], schritte: U.GARAGE.auf, ankunft: TOR, dreh }) }, // prettier-ignore
    ].map(f => film('garage', f, { zeig: an => verstecke(G.netze, an), haus: 'garage' }));
  }
  // ---------------------------------------------------------------- today's lean-to ----------------------------------------------------------------
  const woUnterstand = () => {
    const B = BUILD.werkstatt,
      [x, y] = U.UNTERSTAND.MITTE,
      c = B.tf(x, y),
      e = B.tf(x + 1, y);
    return U.ort(c[0], c[1], (atan2(e[1] - c[1], e[0] - c[0]) * 180) / PI);
  };
  const H = { teile: null, netze: null, rest: null };
  function unterstand() {
    if (H.teile) return H;
    // (every machine and bench out of the building's nets first)
    WORKS.loese();
    BUILD.werkstatt.root.updateMatrixWorld(true);
    H.netze = WSTUECK.netze();
    const Q = Z.nimm(H.netze.filter(o => !o.isInstancedMesh), Z.matrix(woUnterstand()).invert(), U.UNTERSTAND.regeln(WORKS.T0.bau), { einzeln: m => m === WORKS.T0.bau.ply, nah: 0.35 }); // prettier-ignore
    H.teile = Q.teile;
    H.rest = Q.rest;
    return H;
  }
  // A, B: where it stands before and after (B null: it does not come back); nicht: what will be built
  function unterstandFilme(A, B, nicht) {
    const T = unterstand().teile,
      ids = T.map(t => t.id),
      frei = GGSCHAU.frei(null, 'werkstatt'),
      H1 = U.haeufen(T, U.UNTERSTAND.haufen(ids)),
      grund = P => [[-4, -2.2], [4, -2.2], [4, 2.6], [-4, 2.6]].map(p => U.um(P, [p[0], p[1], 0]).slice(0, 2)), // prettier-ignore
      gA = -U.gradVon(A),
      vorn = U.um(A, [0, 2.6 + H1.d / 2 + 0.6, 0]),
      p1 = platz(vorn, H1.w + 0.8, H1.d + 0.8, gA, [grund(A), ...(B ? [grund(B)] : []), ...nicht], frei),
      auf = id => H1.lage.has(id) && U.nach(p1, H1.lage.get(id)),
      dreh = Z.dreh,
      TOR = KERN.spots().eingang.pos,
      F = [{ id: 'ab', name: 'Unterstand abbauen', ort: A, W: U.film({ id: 'unterstand-ab', name: 'Unterstand abbauen', teile: T, von: () => A, nach: auf, rahmen: A, haus: true, leisten: [{ von: p1, a: H1.leisten }], schritte: U.UNTERSTAND.ab, ankunft: TOR, dreh }) }]; // prettier-ignore
    if (B) F.push({ id: 'auf', name: 'Unterstand aufstellen', ort: B, W: U.film({ id: 'unterstand-auf', name: 'Unterstand aufstellen', teile: T, von: auf, nach: () => B, rahmen: B, fertig: true, leisten: [{ von: p1, a: H1.leisten }], schritte: U.UNTERSTAND.auf, ankunft: TOR, dreh }) }); // prettier-ignore
    return F.map(f => film('abbau', f, { zeig: an => WSTUECK.haus(an || !B), haus: 'werkstatt' }));
  }
  // ---------------------------------------------------------------- machines, benches, shelves: whole things ----------------------------------------------------------------
  const netzeIn = g => {
    const N = [];
    if (g) g.traverse(o => o.isMesh && !o.isInstancedMesh && N.push(o));
    return N;
  };
  const posen = r => U.ort(r.c[0], r.c[1], -r.az);
  // the machines and benches of today: where each of them stands in the garden as it is shown now (none: put away)
  function stehen() {
    const M = new Map();
    for (const S of WORKS.stk.values()) if (!S.weg) M.set('h:ws-' + S.key, posen(S.H.recht(S.c)));
    return M;
  }
  const KG = { saege: 120, aggregat: 85, kreissaege: 28, schleifer: 75, schubladen: 40, holz: 60, karre: 14 };
  // (not the shade on the ground, not the glow of a fire)
  const netzeZum = g =>
    netzeIn(g).filter(
      o => !o.userData.echt && !o.userData.glow && (!o.material.transparent || o.material.opacity > 0.2)
    );
  // … as pieces, each in its own frame
  function stuecke(keys) {
    WORKS.loese();
    return keys
      .map(key => {
        const S = WORKS.stk.get(key.replace(/^h:ws-/, '')),
          netze = [...netzeIn(S.g), ...(S.items || []).flatMap(it => netzeIn(it.root))],
          kg = KG[S.key] || 45;
        if (S.g) S.g.updateMatrixWorld(true);
        // (a tarpaulin that is folded away, a head that is not the one shown: only what is drawn)
        const N = netze.filter(o => sichtbar(o, S.g));
        return { key, netze, teil: Z.ganz(N, Z.matrix(posen(S.H.recht(S.c))).invert(), { id: S.key, name: S.name, kg, lager: 'platten', roll: kg > 38 }) }; // prettier-ignore
      })
      .filter(e => e.teil);
  }
  const sichtbar = (o, bis) => {
    for (let a = o; a && a !== bis; a = a.parent) if (!a.visible) return false;
    return true;
  };
  // what the planner has set for the workshop
  const KGI = { 'ws-trockenregal': 48, 'fert-oeltisch': 70, 'ws-leimtisch': 65, 'fert-leimplatz': 60, 'fert-schleifbank': 70, 'fert-raeucherkiste': 40, 'fert-palette': 90, 'ws-packtisch': 45, holzofen: 95, holzkiste: 25, 'regal-stahl': 38, 'regal-faecher': 30, werkzeugwand: 18, besen: 1, stehleiter: 9, wanduhr: 1 }; // prettier-ignore
  const NEU = { von: null, M: new Map() },
    klein = it => !/^(werkschuppen|platten)$/.test(it.typ);
  // its models are fetched one after the other: the pieces are taken when they are all there, from the finished workshop as it is shown (at most `sek` seconds)
  async function vorbereiten(E, sek = 6) {
    if (NEU.von === E) return true;
    const L = E.items.filter(klein),
      da = it => (e => !!e && !!e.group && netzeZum(e.group).length > 0)(GB3D.LIVE.get(it.id));
    for (let t = 0; t < sek * 5 && !L.every(da); t++) await new Promise(ok => setTimeout(ok, 200));
    NEU.von = E;
    NEU.M.clear();
    for (const it of L) {
      if (!da(it)) continue;
      const e = GB3D.LIVE.get(it.id),
        d = it.o && it.o.moebel && it.o.moebel[0] ? it.o.moebel[0].d : it.typ,
        kg = KGI[d] || 50;
      e.group.updateMatrixWorld(true);
      const teil = Z.ganz(netzeZum(e.group), Z.matrix(U.ort(it.x, it.y, 90 - it.az)).invert(), { id: 'n' + it.id, name: (e.B && e.B.facts && e.B.facts.name) || it.was || 'Einrichtung', kg, lager: 'platten', roll: kg > 60 }); // prettier-ignore
      if (teil) NEU.M.set(it.id, teil);
      await new Promise(ok => setTimeout(ok, 0));
    }
    return true;
  }
  const neue = items => items.filter(it => NEU.M.has(it.id)).map(it => ({ teil: NEU.M.get(it.id), nach: U.ort(it.x, it.y, 90 - it.az), it })); // prettier-ignore
  // things to a film: L: [{ teil: the piece, von, nach: where it comes from, where it goes }]
  function dinge(stufe, id, name, L, o) {
    const M = new Map(L.map(e => [e.teil.id, e]));
    const W = U.film({ id: stufe + '-' + id, name, teile: L.map(e => e.teil), von: k => M.get(k).von, nach: k => M.get(k).nach, rahmen: o.rahmen, schritte: o.schritte, ankunft: KERN.spots().eingang.pos, dreh: Z.dreh }); // prettier-ignore
    return film(stufe, { id, name, ort: o.rahmen, W }, o);
  }
  // side by side on the free concrete slab, the big ones first: what was bought or built stands ready there
  function bereit(L, P) {
    const G = L.map(e => {
      const b = e.teil.box;
      return { e, w: b[1] - b[0], d: b[3] - b[2], m: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2] };
    }).sort((a, b) => b.d - a.d);
    let x = -2,
      y = 2,
      tief = 0;
    for (const { e, w, d, m } of G) {
      if (x > -2 && x + w > 2.4) {
        x = -2;
        y -= tief + 0.35;
        tief = 0;
      }
      // (its own middle need not be the middle of what is drawn)
      e.von = U.nach(P, U.ort(x + w / 2 - m[0], y - d / 2 - m[1], 0));
      x += w + 0.3;
      tief = max(tief, d);
    }
    return L;
  }
  // ---------------------------------------------------------------- a film for gg/gg_schau.js ----------------------------------------------------------------
  // o: { zeig(on): hides in the model what plays, haus: the building of today that is worked on, offen: ids of the halls one looks and walks into }
  function film(stufe, f, o) {
    const id = `werk:${stufe}:${f.id}`,
      P = f.ort,
      L = {
        it: { id, typ: 'umbau', x: P.t[0], y: P.t[1], az: 90 + U.gradVon(P), o: {} },
        B: { o: {}, doors: [], parts: f.W.teile.flatMap(t => t.p), facts: { name: f.name }, werk: () => f.W },
        gz: P.t[2],
        fokus: { art: 'bestand', id: 'garage' },
        zeig(an) {
          if (o.zeig) o.zeig(an);
          if (o.offen) {
            GGWERK.oeffneDach('werkbau', an ? o.offen : [], true);
            GARAGE.offen(an, an);
            GGVOR.tor(an);
          }
        },
        haken: {
          geoOf: p => (Z.eigen(p) ? Z.geoOf(p) : GB3D.geoOf(p)),
          mat: m => Z.mat(m) || GB3D.mat(m, {}),
          boden,
          hindernis: () => GGSCHAU.hindernis(null, o.haus, { x: P.t[0], y: P.t[1] }),
          // the last step of this film is done: on to the next one, if there is one
          weiter: () => {
            if (!S.an || (S.k >= S.filme.length - 1 && !mehr())) return false;
            S.weiter = true;
            return true;
          },
        },
      };
    Object.defineProperty(L.haken, 'frei', { get: () => GGSCHAU.frei(null, o.haus, new Set(o.offen || [])), enumerable: true }); // prettier-ignore
    return { id, name: f.name, W: f.W, L };
  }
  // ---------------------------------------------------------------- the stages of a workshop ----------------------------------------------------------------
  // the frame of the garden's drawing at (x, y)
  const zeichnung = (x, y, z = 0) => {
    const p = LAGE.nach(x, y);
    return U.ort(p[0], p[1], 90 - LAGE.az(90), z);
  };
  // the ground is cleared: what stood in the way steps aside, pegs and strings show what will be built
  function platzFilm(E) {
    const R = FWERKST.umriss(E.W),
      x0 = min(...R.map(r => r[0])),
      x1 = max(...R.map(r => r[1])),
      y0 = min(...R.map(r => r[2])),
      y1 = max(...R.map(r => r[3])),
      m = [(x0 + x1) / 2, (y0 + y1) / 2],
      teile = [],
      pf = [],
      sn = [];
    for (const [i, r] of R.entries()) {
      const Q = [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(p => [p[0] - m[0], p[1] - m[1]]); // prettier-ignore
      Q.forEach((p, k) => {
        const q = Q[(k + 1) % 4],
          a = `pflock-${i + 1}-${k + 1}`,
          b = `schnur-${i + 1}-${k + 1}`;
        teile.push({ id: a, name: 'Pflock', kg: 0.6, lager: 'klein', p: [{ t: 'box', m: 'holz', a: [p[0] - 0.022, p[0] + 0.022, p[1] - 0.022, p[1] + 0.022, 0, 0.42] }] }); // prettier-ignore
        teile.push({ id: b, name: 'Schnur', kg: 0.1, lager: 'klein', p: [{ t: 'stab', m: 'bl_gelb', von: [p[0], p[1], 0.36], bis: [q[0], q[1], 0.36], q: [0.006, 0.006] }] }); // prettier-ignore
        pf.push(a);
        sn.push(b);
      });
    }
    const P = zeichnung(m[0], m[1]),
      ecke = id => teile.find(t => t.id === id).p[0].a,
      an = id => (a => [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, 0.42])(ecke(id)),
      n = [0, 1],
      schritt = (id, nr, titel, x, griffe) => Object.assign({ id, nr, phase: 'Platz', titel, was: '', achten: '', fehler: '', sicher: '', werkzeug: [], material: [], leute: 2, minuten: 60, warten: 0, setzt: [], nimmt: [], griffe }, x), // prettier-ignore
      W = {
        v: 1,
        typ: 'platz',
        name: 'Platz abstecken',
        annahmen: [],
        teile,
        ankunft: U.um(U.zurueck(P), [...KERN.spots().eingang.pos.slice(0, 2), 0]).slice(0, 2),
        schritte: [
          schritt(
            'messen',
            1,
            'Einmessen und Pflöcke schlagen',
            {
              was: `Vom Zaun aus einmessen und an jede Ecke einen Pflock schlagen. Zusammen werden es rund ${Math.round(R.reduce((q, r) => q + (r[1] - r[0]) * (r[3] - r[2]), 0))} Quadratmeter.`,
              achten: 'Zur Grenze bleiben drei Meter frei.',
              fehler: 'Nach Augenmaß abstecken. Zehn Zentimeter fehlen später genau an der Fräse.',
              werkzeug: ['Maßband 20 m', 'Hammer'],
              material: [`${pf.length} Pflöcke`],
              setzt: pf,
            },
            [
              // prettier-ignore
              { wer: 1, art: 'messen', an: an(pf[0]), n, dauer: 4, zeit: 0 },
              { wer: 0, art: 'haemmern', an: an(pf[0]), n, teil: pf[0], dauer: 4, zeit: 1 },
              { wer: 2, art: 'haemmern', an: an(pf[2]), n, teil: pf[2], dauer: 4, zeit: 1 },
            ]
          ),
          schritt(
            'schnur',
            2,
            'Schnur spannen',
            {
              was: 'Von Pflock zu Pflock eine Schnur spannen. Jetzt sieht man, wie groß es wirklich wird.',
              achten: 'Beide Diagonalen gleich lang messen: Dann sind die Ecken rechtwinklig.',
              fehler: 'Die Schnur durchhängen lassen.',
              werkzeug: ['Maurerschnur', 'Maßband'],
              material: ['60 m Schnur'],
              minuten: 45,
              setzt: sn,
            },
            [
              // prettier-ignore
              { wer: 0, art: 'halten', an: an(pf[0]), n, dauer: 4, zeit: 0 },
              { wer: 1, art: 'halten', an: an(pf[1]), n, dauer: 4, zeit: 0 },
              { wer: 2, art: 'messen', an: an(pf[2]), n, dauer: 4, zeit: 1 },
            ]
          ),
        ],
      };
    return film('platz', { id: 'abstecken', name: 'Platz abstecken', ort: P, W }, {});
  }
  // o: { E: the workshop (gg/gg_werkbereich.js S.E), hin(stage): shows the garden as it is after this stage ('' before the first) }
  function stufe(k, o) {
    const { E, hin } = o,
      alt = !!E.W.alt,
      REIHE = o.reihe,
      vor = REIHE[REIHE.indexOf(k) - 1] || '',
      grund = r =>
        [
          [r[0], r[2]],
          [r[1], r[2]],
          [r[1], r[3]],
          [r[0], r[3]],
        ].map(p => LAGE.nach(p[0], p[1])),
      nicht = FWERKST.umriss(E.W).map(grund),
      ding = typ => E.items.filter(it => it.typ === typ),
      hallen = ding('werkschuppen').map(it => it.id),
      bau = (name, L) => L.map((it, i) => ({ id: it.id, name: L.length > 1 && i ? it.was || name : name, L: null }));
    let F = [];
    if (k === 'platz') {
      hin(k);
      F = [platzFilm(E)];
    } else if (k === 'abbau') {
      hin(vor);
      const A = woUnterstand(),
        S0 = stehen();
      hin(k);
      const B = alt ? woUnterstand() : null;
      F = unterstandFilme(A, B, nicht);
      if (alt) {
        // (the machines first: they roll over to where the lean-to will stand round them)
        const S1 = stehen(),
          L = stuecke([...S0.keys()].filter(q => S1.has(q) && hypot(S1.get(q).t[0] - S0.get(q).t[0], S1.get(q).t[1] - S0.get(q).t[1]) > 0.3)); // prettier-ignore
        for (const e of L) Object.assign(e, { von: S0.get(e.key), nach: S1.get(e.key) });
        F.unshift(umraeumen('abbau', 'maschinen', 'Maschinen herausrollen', L, B, {}));
      }
    } else if (k === 'garage') {
      hin(vor);
      const A = wo();
      hin(k);
      F = garageFilme(A, wo(), nicht);
    } else if (k === 'boden') {
      hin(k);
      F = bau('Weg aus Gehwegplatten', ding('platten'));
    } else if (k === 'halle') {
      hin(k);
      F = bau('Halle aufstellen', ding('werkschuppen'));
    } else {
      hin(vor);
      const S0 = stehen(),
        war = new Set((GBAU.state.items || []).map(it => it.id)),
        platte = zeichnung(2, 2, GARAGE.Z0);
      hin(k);
      const S1 = stehen(),
        keys = [...S0.keys()],
        da = E.items.filter(it => !war.has(it.id) && klein(it)),
        N = bereit(neue(da), platte),
        P = zeichnung(
          (min(...FWERKST.umriss(E.W).map(r => r[0])) + max(...FWERKST.umriss(E.W).map(r => r[1]))) / 2,
          -31
        );
      const zeig = an => GB3D.jahrSicht(an ? new Set(da.map(it => it.id)) : null);
      if (k === 'strom') F = N.length ? [umraeumen(k, 'ofen', 'Ofen aufstellen', N, P, { offen: hallen, zeig })] : [];
      else {
        const um = stuecke(keys.filter(q => S1.has(q) && hypot(S1.get(q).t[0] - S0.get(q).t[0], S1.get(q).t[1] - S0.get(q).t[1]) > 0.3)); // prettier-ignore
        for (const e of um) Object.assign(e, { von: S0.get(e.key), nach: S1.get(e.key) });
        // what is not needed any more goes to the front, onto the slab the new things have left
        const weg = stuecke(keys.filter(q => !S1.has(q)));
        for (const e of weg) e.von = S0.get(e.key);
        if (um.length) F.push(umraeumen(k, 'maschinen', 'Maschinen hineinrollen', um, P, { offen: hallen, zeig, bleibt: weg })); // prettier-ignore
        F.push(umraeumen(k, 'tische', 'Tische und Regale hineintragen', N, P, { offen: hallen, zeig }));
      }
    }
    for (const f of F) Object.assign(f, { stufe: k, vorher: () => hin(k) });
    return F;
  }
  // machines, benches, shelves: a step for each handful, the heavy ones roll
  function umraeumen(stufe, id, name, L, P, o) {
    const G = [[], [], []];
    for (const { teil: t } of L) G[t.roll ? 0 : t.kg > 20 ? 1 : 2].push(t.id);
    const netze = L.flatMap(e => e.netze || []);
    return dinge(stufe, id, name, L, {
      rahmen: P,
      haus: 'werkstatt',
      offen: o.offen,
      zeig: an => {
        verstecke(netze, an);
        if (o.zeig) o.zeig(an);
      },
      schritte(K) {
        const hol = (ids, w) => ids.slice(0, 2).forEach((q, i) => K.hol(q, w + i * 2, null, { los: null }));
        K.schritt('schwer', 'Einrichten', 'Schweres auf den Rollwagen', { was: 'Was mehr als vierzig Kilo wiegt, kommt auf ein flaches Rollbrett und wird geschoben, nicht getragen.', achten: 'Einer schiebt, einer geht voraus und räumt den Weg frei.', fehler: 'Eine Maschine am Tisch anheben. Angefasst wird nur am Gestell.', sicher: 'Stecker ab, bewegliche Teile festbinden.', werkzeug: ['Rollbrett', 'Hebeisen'], material: ['Spanngurt'], leute: 2, minuten: 60, setzt: G[0] }, () => hol(G[0], 0)); // prettier-ignore
        K.schritt('tragen', 'Einrichten', 'Tische und Regale tragen', { was: 'Zu zweit an ihren Platz tragen und mit der Wasserwaage ausrichten.', achten: 'Zwischen zwei Plätzen bleiben neunzig Zentimeter frei: So breit ist der Rollwagen mit Block.', fehler: 'Regale nicht festschrauben. Ein volles Regal kippt nach vorn.', sicher: '', werkzeug: ['Wasserwaage', 'Akkuschrauber'], material: ['Winkel und Schrauben'], leute: 2, minuten: 60, setzt: G[1] }, () => hol(G[1], 0)); // prettier-ignore
        K.schritt('klein', 'Einrichten', 'Werkzeugwand, Leiter, Uhr', { was: 'Zum Schluss, was an die Wände kommt: jedes Werkzeug dort, wo es gebraucht wird.', achten: 'Was man täglich braucht, hängt zwischen Hüfte und Augen.', fehler: 'Alles an eine Wand hängen und dann ständig laufen.', sicher: '', werkzeug: ['Akkuschrauber'], material: ['Haken, Schrauben'], leute: 2, minuten: 45, setzt: G[2] }, () => hol(G[2], 0)); // prettier-ignore
      },
    });
  }
  // ---------------------------------------------------------------- one after the other ----------------------------------------------------------------
  // each film: { id, name, L (null: a planned thing with a plan of its own, played by its id), vorher(): the garden as this film needs it }
  const S = { an: false, filme: [], k: 0, weiter: false, fertig: null, jetzt: null, nachschub: null, leer: false };
  // is there another stage after the films that are here? (they are made when their turn comes: see the tick)
  const mehr = () => !!S.nachschub && !S.leer;
  const L = id => {
    const f = S.filme.find(q => q.id === id);
    return f ? f.L : null;
  };
  function starte(k, weiter) {
    const f = S.filme[k],
      dazwischen = () => {
        const v = S.filme[S.k];
        if (f.vorher && (!weiter || v.stufe !== f.stufe)) f.vorher();
        S.k = k;
        if (S.jetzt) S.jetzt(f, k);
      };
    if (weiter) return GGSCHAU.weiter(f.id, { art: 'zuschauen' }, dazwischen);
    dazwischen();
    return GGSCHAU.starte(f.id, { art: 'zuschauen' });
  }
  // o: { ab: with which film, jetzt(film, k): called for each, nachschub(): the films of the next stage | null, fertig(ganz): at the end }
  function spiele(filme, o = {}) {
    if (!filme.length) return false;
    ende();
    Object.assign(S, { an: true, filme, k: o.ab || 0, weiter: false, fertig: o.fertig || null, jetzt: o.jetzt || null, nachschub: o.nachschub || null, leer: false }); // prettier-ignore
    if (starte(S.k, false)) return true;
    S.an = false;
    return false;
  }
  function ende() {
    if (!S.an) return false;
    S.an = false;
    if (GGSCHAU.an) GGSCHAU.ende();
    S.filme = [];
    return true;
  }
  // where the people of the film that ends are now, for the next one
  function uebergabe(f) {
    const B = GGSCHAU.B;
    if (!B || !B.D || !f.W) return;
    const { x, y, az } = B.ort,
      c = Math.sin((az * PI) / 180),
      s = Math.cos((az * PI) / 180),
      it = f.L.it,
      R = U.zurueck(U.ort(it.x, it.y, 90 - it.az));
    f.W.ankunft = B.P.da.map(w => {
      const q = B.D.ende.leute[w],
        v = U.um(R, [x + q.x * c - q.y * s, y + q.x * s + q.y * c, 0]);
      return [v[0], v[1], q.az + az - it.az];
    });
  }
  KERN.tick(() => {
    if (!S.an) return;
    const B = GGSCHAU.B;
    // (a planned thing's own film knows nothing of the next one: when it is through, on after a moment)
    if (B && B.fertig && !S.weiter && !S.filme[S.k].L && B.tf > 2 && (S.k < S.filme.length - 1 || mehr())) S.weiter = true; // prettier-ignore
    if (S.weiter) {
      S.weiter = false;
      // (a stage may have nothing to show here: on to the one after it)
      while (!S.filme[S.k + 1] && mehr()) {
        const N = S.nachschub();
        if (N) S.filme.push(...N);
        else S.leer = true;
      }
      if (S.filme[S.k + 1]) {
        uebergabe(S.filme[S.k + 1]);
        starte(S.k + 1, true);
      } else if (B) B.zu(B.N, { weiter: true });
    } else if (!GGSCHAU.an) {
      const o = S.fertig,
        ganz = S.k === S.filme.length - 1;
      S.an = false;
      S.filme = [];
      if (o) o(ganz);
    }
  }, 'gg/gg_werkbau');
  return { S, L, stufe, vorbereiten, garage, garageFilme, unterstand, unterstandFilme, wo, woUnterstand, spiele, ende, platz, verstecke, get an() { return S.an; } }; // prettier-ignore
})();
window.GGWBAU = GGWBAU;
