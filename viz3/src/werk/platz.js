// ===================== v25-werkstatt (23.12.2026): the layout of the workshop – what stands where, for everyone who reckons with it (WPLATZ) =====================
// The machines and the furniture of today (werk/platz_stueck.js) and those set in the draft from the library (a catalogue type with the field `masch`,
// gbau/gb_mehr_werkstatt.js) in one list. Places are metres of the garden, headings compass degrees: x of a piece runs along its width (heading az), its front –
// where the person stands – looks to az − 90°.
//   WPLATZ.liste()              [{ key, typ, name, heute, x, y, az, o, w, d, h, rang, weg, frei: [outline …], freiR: [{ art, r }], op, ein, aus, holz, technik }]
//                               key 'h:ws-saege' – a piece of today; 'g:12' – the draft's thing 12. frei: the floor that has to stay free (freiR: the same
//                               in the piece's own frame, art 'person' | 'ein' | 'aus' | 'tuer'), op where one stands, ein / aus where the wood comes and goes
//   WPLATZ.eintrag(key)         one of them or null
//   WPLATZ.setze(key, { x, y, az, o, weg })   only what is given changes – one step of „Rückgängig“ → true when something changed
//   WPLATZ.setzeAlle(L, name)   several in one step: { key, … } changes one, { typ, x, y, az, o } sets a new one → their keys
//   WPLATZ.platz(typ, o, nahe)  the nearest free place { x, y, az } (nahe: [x, y], default the middle of the workshop) or null
//   WPLATZ.pruefe(key?)         what is wrong: [{ key, mit, art: 'eng' | 'draussen', text }]
//   WPLATZ.gebaeude()           { key, x, y, az, l, d, h, innen: [outline], offen: [sides 'n' | 'o' | 's' | 'w' without a wall, in the building's own frame] } or null
//   WPLATZ.tausche(key, typ, o) → key   a machine of today replaced by one of the library, in its place
//   WPLATZ.strom()              { gibt, saetze: [plain sentences] } – generator, three phases, dust extraction
//   WPLATZ.gute() → Promise     „Gute Aufstellung“: everything set in the order of the work in one step → the keys that moved · null: stopped by „Rückgängig“
//                               before it was worked out, or another draft is shown
//   WPLATZ.an(fn) → off         after every change (the event werk:platz of the kernel is the same)
//   WPLATZ.masch(typ)           { name, rang, masse, frei, technik } of a kind
import { KERN } from '../core/kern.js';
import { BUILD } from '../core/geo.js';
import { HEUTE } from '../garden/heute_reg.js';
import { WORKS } from '../garden/workshop.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { WPREIN } from './platz_rein.js';
import { WSTUECK } from './platz_stueck.js';
export const WPLATZ = (() => {
  const { n360, r2, viereck, welt } = WPREIN;
  const masch = typ => {
    const T = GBKAT.typ(typ);
    return (T && T.masch) || WPREIN.TYP[typ] || null;
  };
  // one entry of the list: where it stands (P) and what its kind says about it
  function mach(key, typ, name, P, o, M, mehr) {
    const m = M.masse(o),
      f = M.frei(o),
      E = Object.assign({ key, typ, name, x: P.x, y: P.y, az: P.az, o, w: m.w, d: m.d, h: m.h, rang: M.rang }, mehr);
    E.freiR = f.flaechen;
    E.frei = f.flaechen.map(q => viereck(P, q.r));
    for (const k of ['op', 'ein', 'aus']) E[k] = f[k] ? welt(P, f[k][0], f[k][1]) : null;
    E.holz = (f.holz || [f.ein, [0, 0], f.aus]).filter(Boolean).map(p => welt(P, p[0], p[1]));
    E.technik = M.technik ? M.technik(o) : null;
    return E;
  }
  // (a piece of today has its own measures: garden/workshop.js notes them with the piece)
  function heute(d) {
    const H = HEUTE.get(d.key.slice(2)),
      S = H.S,
      T = WPREIN.TYP[S.typ];
    return mach(d.key, S.typ, d.name, { x: d.r.c[0], y: d.r.c[1], az: d.r.az }, S.o, S.eigen || T, {
      heute: true,
      weg: d.weg,
      huelle: S.huelle || 0,
    });
  }
  function liste() {
    const out = [];
    for (const d of GBBEST.dinge({ werk: true })) if (d.werk) out.push(heute(d));
    for (const it of GBAU.state.items) {
      const T = GBKAT.typ(it.typ);
      if (!T || !T.masch) continue;
      const o = GBKAT.opts(it.typ, it.o);
      out.push(mach('g:' + it.id, it.typ, T.name, it, o, T.masch, { heute: false, weg: false, id: it.id }));
    }
    return out;
  }
  const eintrag = key => liste().find(E => E.key === key) || null;
  // ---------------- changes ----------------
  const gruppe = (name, fn) => (window.GG && GG.on && GG.verlauf ? GG.verlauf.gruppe(name, fn) : fn());
  const fertig = v => Object.fromEntries(Object.entries(v).filter(([, w]) => w !== undefined));
  function setzeAlle(L, name = 'Werkstatt eingerichtet') {
    const keys = [],
      best = {};
    gruppe(name, () => {
      for (const [i, v] of L.entries())
        if (v.key && v.key.startsWith('h:')) {
          best[v.key] = WSTUECK.aenderung(v.key, v);
          keys[i] = v.key;
        }
      if (Object.keys(best).length) GBAU.bestand(best);
      for (const [i, v] of L.entries())
        if (v.key && v.key.startsWith('g:')) {
          const id = +v.key.slice(2);
          if (v.weg) GBAU.remove(id);
          else GBAU.setze(id, Object.assign(fertig({ x: v.x, y: v.y, az: v.az }), v.o));
          keys[i] = v.key;
        }
      const neu = L.map((v, i) => [v, i]).filter(([v]) => !v.key && GBKAT.typ(v.typ));
      if (neu.length)
        GBAU.mehrere(add => {
          for (const [v, i] of neu) keys[i] = 'g:' + add({ typ: v.typ, x: v.x, y: v.y, az: n360(v.az || 0), o: v.o });
        });
    });
    return keys;
  }
  function setze(key, v) {
    const vor = JSON.stringify([GBAU.state.best, GBAU.state.items]);
    setzeAlle([Object.assign({}, v, { key })], (eintrag(key) || {}).name || 'Werkstatt');
    return JSON.stringify([GBAU.state.best, GBAU.state.items]) !== vor;
  }
  // ---------------- the building it stands in ----------------
  // today's lean-to with its annex: x along its length (heading 90° in the drawing), the front (north) open, the annex open to the east
  const HEUTE_BAU = { x0: -5.6, x1: 1.2, y0: -40.5, y1: -38.0, h: 2.2, offen: ['n', 'o'] };
  function heuteBau() {
    const B = BUILD.werkstatt;
    if (!WSTUECK.da() || !B) return null;
    const q = HEUTE_BAU,
      m = B.tf((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2);
    return {
      key: 'werkstatt',
      x: m[0],
      y: m[1],
      az: n360(90 - B.da),
      l: WPREIN.r2(q.x1 - q.x0),
      d: q.y1 - q.y0,
      h: q.h,
      offen: q.offen.slice(),
    };
  }
  // the planned workshops of the draft (gbau/gb_mehr_werkbau.js), one with its neighbour in line as one room (a hall and its annex)
  const istBau = it => it.typ === 'werkschuppen';
  function geplante() {
    const L = GBAU.state.items.filter(istBau).map(it => {
      const o = GBKAT.opts(it.typ, it.o),
        auf = k => o[k] === 'offen' || o[k] === 'tor';
      return {
        key: 'g:' + it.id,
        x: it.x,
        y: it.y,
        az: it.az,
        l: o.w - 0.12,
        d: o.d - 0.12,
        h: o.h,
        // (the underside of the rafters over its middle; under a saddle roof the tie beams)
        balken: o.dach === 'sattel' ? o.h : r2(o.h + (o.d / 2) * Math.tan((o.neig * Math.PI) / 180)),
        offen: [auf('sv') && 'n', auf('sh') && 's', auf('sr') && 'o', auf('sl') && 'w'].filter(Boolean),
        // the way through its gates: 1.2 m inside, 2.5 m before it
        tore: (GBAU.built(it)?.doors || [])
          .filter(q => /^tor-/.test(q.key))
          .map(q =>
            q.y > 0 ? [q.x, q.x + q.w, o.d / 2 - 1.2, o.d / 2 + 2.5] : [q.x, q.x + q.w, -o.d / 2 - 2.5, -o.d / 2 + 1.2]
          ),
      };
    });
    const out = [];
    for (const G of L.sort((a, b) => b.l * b.d - a.l * a.d)) {
      const M = out.find(A => {
        const p = WPREIN.lokal(A, G.x, G.y),
          gerade = Math.abs(((G.az - A.az + 540) % 360) - 180) < 3,
          luecke = Math.abs(p[0]) - (A.l + G.l) / 2;
        return gerade && Math.abs(p[1]) < 0.4 && luecke < 0.4 && luecke > -0.4;
      });
      if (!M) {
        out.push(G);
        continue;
      }
      const p = WPREIN.lokal(M, G.x, G.y),
        a = Math.min(-M.l / 2, p[0] - G.l / 2),
        b = Math.max(M.l / 2, p[0] + G.l / 2),
        s = p[0] > 0 ? 'o' : 'w',
        mu = (a + b) / 2,
        m = welt(M, mu, 0),
        um = (T, d) => T.map(q => [q[0] + d, q[1] + d, q[2], q[3]]);
      M.offen = M.offen.filter(q => q !== s).concat(G.offen.includes(s) ? s : []);
      // (its middle is another one now: the gates of both, seen from there)
      M.tore = um(M.tore, -mu).concat(um(G.tore, p[0] - mu));
      Object.assign(M, { x: m[0], y: m[1], l: b - a, d: Math.min(M.d, G.d) });
    }
    return out;
  }
  // where the machines are: the building most of them stand in (a planned one goes before today's lean-to once that is taken down)
  function bauten() {
    const L = geplante(),
      H = heuteBau();
    if (H && !GBBEST.weg('werkstatt')) L.push(H);
    return L;
  }
  function gebaeude() {
    const L = bauten();
    if (!L.length) return null;
    const S = liste().filter(E => !E.weg);
    let best = null;
    for (const G of L) {
      G.innen = [viereck(G, [-G.l / 2, G.l / 2, -G.d / 2, G.d / 2])];
      const n = S.filter(E => WPREIN.innen([E.x, E.y], G.innen[0])).length;
      if (!best || n > best.n) best = { n, G };
    }
    return best.G;
  }
  // ---------------- what is wrong, a free place ----------------
  // (L: the list, when the caller has it already)
  function pruefe(key, L = liste()) {
    return WPREIN.eng(L, bauten().flatMap(WPREIN.waende)).filter(w => !key || w.key === key);
  }
  function platz(typ, o, nahe) {
    const M = masch(typ),
      G = gebaeude();
    if (!M) return null;
    const m = M.masse(o || {}),
      E = { key: null, w: m.w, d: m.d, freiR: M.frei(o || {}).flaechen },
      n = nahe || (G ? [G.x, G.y] : [0, 0]),
      L = liste();
    return (
      (G && WPREIN.suche(E, L, G.innen[0], n, { az: G.az })) ||
      WPREIN.suche(E, L, null, n, { az: G ? G.az : 0, weit: 9 })
    );
  }
  // „Gute Aufstellung“: everything in the order of the work, one step of „Rückgängig“ – reckoned a piece at a time, so the picture never stands still
  let ordnet = null;
  // (v26-haerte: what it reckons with – moved by hand meanwhile, it begins anew)
  const lage = () =>
    JSON.stringify([GBAU.state.entw.cur, liste().map(E => [E.key, E.x, E.y, E.az, E.w, E.d, !!E.weg])]);
  function gute() {
    if (ordnet) return ordnet;
    const G = gebaeude();
    if (!G) return Promise.resolve([]);
    let halt = false;
    const V = window.GG && GG.on && GG.verlauf,
      da = V && V.rechnet ? V.rechnet('Gute Aufstellung', () => (halt = true)) : () => {},
      k = GBAU.state.entw.cur,
      war = lage();
    const S = window.GPLAN && GPLAN.site ? GPLAN.site() : null,
      R = window.GPLAN && GPLAN.RULES,
      grenze = S && S.boundary,
      haeuser = ((S && S.buildings) || []).filter(b => b.key !== 'werkstatt').map(b => b.foot),
      // outside: in the garden, not in another house
      draussen = (x, y) => !R || ((!grenze || R.inPoly(x, y, grenze)) && !haeuser.some(f => R.inPoly(x, y, f))),
      g = WPREIN.ordne(liste(), G, { draussen });
    return (ordnet = new Promise(fertig => {
      const los = () => {
        const t0 = performance.now();
        let r;
        if (halt || GBAU.state.entw.cur !== k) {
          ordnet = null;
          da();
          return fertig(null);
        }
        do r = g.next();
        while (!r.done && performance.now() - t0 < 12);
        if (!r.done) return void setTimeout(los, 0);
        ordnet = null;
        da();
        if (lage() !== war) return fertig(gute());
        const L = Object.entries(r.value).map(([key, v]) => Object.assign({ key }, v));
        fertig(L.length ? setzeAlle(L, 'Gute Aufstellung') : []);
      };
      los();
    }));
  }
  // a machine of today put away while one that does the same work stands in the draft: the game works there (garden/workshop.js S.ers)
  const DAFUER = {
    'ws-tischkreissaege': ['ws-formatsaege'],
    'ws-trommelschleifer': ['ws-breitband'],
  };
  function ersatz() {
    if (!WSTUECK.da()) return;
    let neu = false;
    const L = GBAU.state.items;
    for (const S of WORKS.stk.values()) {
      if (!S.masch) continue;
      const it = S.weg
          ? [S.typ, ...(DAFUER[S.typ] || [])].map(t => L.find(q => q.typ === t)).find(Boolean) || null
          : null,
        e = it ? WSTUECK.imBau(WSTUECK.aenderung('h:ws-' + S.key, { x: it.x, y: it.y, az: it.az }, true)) : null,
        E = it && it.typ !== S.typ ? eintrag('g:' + it.id) : null;
      if (E && E.op) e.op = WSTUECK.zurueck(E.op[0], E.op[1]).map(r2); // (a larger one: one stands where its own kind says)
      S.ersId = it ? it.id : 0;
      if (JSON.stringify(e) === JSON.stringify(S.ers || null)) continue;
      S.ers = e;
      neu = true;
    }
    if (neu) WORKS.umgestellt();
  }
  // the machine of today k replaced by one of the library: its back where the old one's was, one step of „Rückgängig“ → its key
  function tausche(k, typ, o = {}) {
    const E = eintrag(k),
      M = masch(typ);
    if (!E || !M || !GBKAT.typ(typ)) return null;
    const m = M.masse(o),
      p = welt(E, 0, (m.d - E.d) / 2);
    return setzeAlle(
      [
        { key: k, weg: true },
        { typ, x: Math.round(p[0] * 100) / 100, y: Math.round(p[1] * 100) / 100, az: E.az, o },
      ],
      GBKAT.typ(typ).name + ' statt ' + E.name
    )[1];
  }
  // ---------------- a planned workshop that is moved or turned takes along what stands in it (made larger or smaller, everything stays) ----------------
  const POSE = new Map(); // its id → { x, y, az, w, d } as it stood last
  let echt = false; // something was changed by hand – not taken back, not another draft
  function mit() {
    const war = echt,
      alt = new Map(POSE),
      T = new Map();
    echt = false;
    POSE.clear();
    for (const it of GBAU.state.items)
      if (istBau(it)) {
        const o = GBKAT.opts(it.typ, it.o);
        POSE.set(it.id, { x: it.x, y: it.y, az: it.az, w: o.w, d: o.d });
      }
    if (!war || !alt.size) return;
    let L = null;
    for (const [id, a] of alt) {
      const b = POSE.get(id);
      if (!b || b.w !== a.w || b.d !== a.d || (b.x === a.x && b.y === a.y && b.az === a.az)) continue;
      for (const E of (L = L || liste())) {
        if (E.weg || T.has(E.key)) continue;
        const p = WPREIN.lokal(a, E.x, E.y);
        if (Math.abs(p[0]) > a.w / 2 || Math.abs(p[1]) > a.d / 2) continue;
        const q = welt(b, p[0], p[1]);
        T.set(E.key, { key: E.key, x: q[0], y: q[1], az: n360(E.az + b.az - a.az) });
      }
    }
    if (T.size) GBAU.dazu(() => setzeAlle([...T.values()], 'Werkstatt'));
  }
  KERN.on('gbau:schritt', () => (echt = true));
  for (const e of ['gbau:geaendert', 'gbau:entwurf', 'gbau:modus']) KERN.on(e, mit);
  // the lamp of today's lean-to moves into the workshop planned in its place (garden/workshop_lamp.js)
  function lampe() {
    const L = window.WLAMP;
    if (!L || !L.haenge) return;
    if (!WSTUECK.da() || !GBBEST.weg('werkstatt')) return L.haenge(null);
    const G = geplante()[0];
    if (!G) return L.haenge(false);
    const p = WSTUECK.zurueck(G.x, G.y);
    L.haenge({
      x: r2(p[0]),
      y: r2(p[1]),
      z: r2(G.balken - 0.03),
      a: r2((-(n360(G.az + BUILD.werkstatt.da) - 90) * Math.PI) / 180),
    });
  }
  // ---------------- who follows ----------------
  const FN = new Set();
  let t = 0;
  function melde() {
    if (t) return;
    t = setTimeout(() => {
      t = 0;
      ersatz();
      lampe();
      KERN.emit('werk:platz', {});
      for (const f of [...FN])
        try {
          f();
        } catch (e) {
          console.warn('werk platz', e);
        }
    }, 0);
  }
  for (const e of ['gbbest:geaendert', 'gbau:geaendert', 'gbau:entwurf', 'phase']) KERN.on(e, melde);
  const an = fn => {
    FN.add(fn);
    return () => FN.delete(fn);
  };
  return {
    liste,
    eintrag,
    setze,
    setzeAlle,
    platz,
    pruefe,
    gebaeude,
    heuteBau,
    istBau,
    gute,
    tausche,
    strom: () => WPREIN.strom(liste()),
    an,
    masch,
  };
})();
window.WPLATZ = WPLATZ;
