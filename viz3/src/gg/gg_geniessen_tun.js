// ===================== natur-geniessen 3: what one can do with things that could do nothing yet (GGGENTUN) =====================
// „Garten genießen“ (gg/gg_geniessen.js) offers what the modules offer. Many things of a draft had nothing: a table, the barbecue, the outdoor kitchen, a bunch
// of roses, a bench out of a half trunk, a pond, a tree, the lawn. Here each gets the one thing one would do with it, with what is there already: the seats
// (PLAY.sit, resting: gg/gg_verweilen.js), the fires (gg/gg_feuer.js), the lights of the evening (time/abend.js), the page's own sounds. A thought is one short
// line, never advice. Only while one enjoys the garden: in the planner nothing new asks for attention.
//   GGGENTUN.nah()   the entries near the walker, each { id, r, prio, label(), pos(), run() } as KERN.act has them – made once per thing
//   GGGENTUN.wiese() the lawn before one's feet, for who looks at nothing else, or null
//   GGGENTUN.weg()   what was put out for this walk (a tray on a table, small flames) goes again; the draft never knew of it
// A new thing: one line in DING (loose things by their id in gg/gg_dinge_daten.js) or in BAU (types of the catalogue).
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { ABEND } from '../time/abend.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { STREAM } from '../garden/stream_geo.js';
import { P, surfType } from '../game/walkable.js';
import { PLAY, SFX } from '../game/play.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GGDINGE } from './gg_dinge.js';
import { GGINNEN } from './gg_innen.js';
import { GGFEUER } from './gg_feuer.js';
import { GGINNENTUN } from './gg_innen_tun.js';
export const GGGENTUN = (() => {
  const S = { getan: 0, zuletzt: '' };
  const E = new Map(), // key → its entry
    GEDECKT = new Map(); // table → the tray on it
  const safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        console.warn('gg/gg_geniessen_tun', e);
        return d;
      }
    },
    boden = (x, y) => safe(() => KERN.ground(x, y), 0) || 0,
    denke = (t, ms) => t && PLAY.think(t, ms),
    grad = v => (v * 180) / Math.PI,
    // one after the other, so that nothing says the same twice in a row
    folge = L => {
      let i = Math.floor(Math.random() * L.length);
      return () => L[i++ % L.length];
    },
    monat = () => safe(() => new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth() + 1, 6),
    warm = () => monat() > 3 && monat() < 11;
  // ---------------- what one does ----------------
  // sit down, lie down: o: { x, y (site), eye (over the ground of the game), yaw, liegt }
  function setzen(o) {
    PLAY.sit({
      x: o.x,
      y: o.y,
      eye: o.eye,
      yaw: ((o.yaw % 360) + 360) % 360,
      pitch: o.pitch ?? (o.liegt ? 52 : -5),
      kind: o.liegt ? 'lie' : 'sit',
      leaveLabel: 'Aufstehen',
      follow: o.follow,
      onSit: () => SFX.cloth(),
    });
    denke(o.t);
  }
  const wasser = (p, s = 1.4) => GGFEUER.klang('wasser', p, s);
  // one word for it, what one thinks (one of L), the sound of it
  function sag(w, L, ton) {
    const n = folge(L);
    return { w, tu: X => (ton && ton(X.pos()), denke(n())) };
  }
  const riech = (...L) => sag('Daran riechen', L),
    reib = (...L) => sag('Ein Blatt reiben', L),
    lauschen = (...L) => sag('Lauschen', L),
    zuschauen = (...L) => sag('Zuschauen', L);
  // ---------------- loose things, by their id ----------------
  const tisch = () => ({
    w: X => (GEDECKT.has(X.key) ? 'Einen Schluck Tee' : 'Tee hinstellen'),
    tu: X => (GEDECKT.has(X.key) ? (wasser(X.pos(), 0.5), denke(schluck())) : decke(X)),
  });
  const schluck = folge([
    'Pfefferminze, noch ganz heiß.',
    'Zitronenmelisse und ein Löffel Honig.',
    'Man schmeckt den Garten.',
  ]);
  const DING = {
    'tisch-rund': tisch(),
    'tisch-holz': tisch(),
    beistelltisch: tisch(),
    'tisch-niedrig': tisch(),
    baumscheibe: tisch(),
    wandklapptisch: tisch(),
    teeservice: sag('Tee einschenken', ['Pfefferminze, noch ganz heiß.'], p => wasser(p, 1.1)),
    brotbrett: sag('Eine Scheibe abschneiden', ['Die Kruste kracht. Dazu Butter und Schnittlauch.'], () => SFX.brush()),
    apfelschale: sag('Einen Apfel nehmen', ['Er knackt. Ein bisschen sauer, genau richtig.'], () => SFX.pick()),
    einmachglaeser: sag('Ein Glas öffnen', ['Es macht plopp und riecht nach August.'], () => SFX.click()),
    sanduhr: sag('Umdrehen', ['Fünfzehn Minuten. Mehr muss jetzt nicht sein.'], () => SFX.click()),
    gartenzwerg: sag('Grüßen', ['Er sagt nichts. Aber er hat gelächelt, ganz sicher.', 'Er hält die Stellung.']),
    'spiegel-rund': sag('Hineinschauen', ['Etwas Erde an der Wange. Steht dir.']),
    teddy: sag('Drücken', ['Er riecht nach Dachboden und Sommerferien.'], () => SFX.cloth()),
    wanduhr: { w: 'Auf die Uhr schauen', tu: () => denke(`${CLOCK.hm()} Uhr. Kein Grund zur Eile.`) },
    ukulele: { w: 'Ein paar Töne zupfen', tu: () => denke(GGINNENTUN.TUN.gitarre[1]() && 'Klingt nach Urlaub.') },
    windspiel: { w: 'Anstupsen', tu: () => SFX.chime() },
    insektenhaus: sag('Zuschauen', [
      'Eine Mauerbiene trägt Lehm herein. Rückwärts wieder heraus, und fort.',
      'In jedem Röhrchen schläft jemand.',
    ]),
    giesskanne: sag('Gießen', ['Die Erde wird dunkel und riecht nach Regen.'], p => wasser(p, 2.2)),
    vogeltraenke: sag('Wasser nachfüllen', ['Die Amsel wartet schon auf dem Zaun.'], p => wasser(p, 1.6)),
    holzbottich: sag('Hand hineintauchen', ['Kalt! Gerade richtig an so einem Tag.'], p => wasser(p, 0.7)),
    'strauss-rosen': riech('Rosen, wie sie früher dufteten: süß und ein wenig nach Zitrone.'),
    'rosenbogen-alt': riech('Rosen, wie sie früher dufteten: süß und ein wenig nach Zitrone.'),
    tuerkranz: riech('Rosen und trockenes Laub.'),
    'strauss-wiese': riech('Heu, Honig und ein Hauch Kamille.'),
    wiesenstrauss: riech('Heu, Honig und ein Hauch Kamille.'),
    'strauss-dahlien': riech('Dahlien duften kaum. Man schaut sie an.'),
    'sonnenblumen-eimer': riech('Harz und Sonne. Die Finger kleben ein bisschen.'),
    krug: riech('Tulpen. Ein kühler, grüner Geruch, wie im April.'),
    fasshortensie: riech('Kaum Duft. Dafür schläft eine Hummel mittendrin.'),
    blumenkarre: riech('Petunien, süß, am Abend am stärksten.'),
    stiefelblumen: riech('Ein bisschen Blume, ein bisschen Gummistiefel.'),
    blumenampel: riech('Süß. Eine Biene war schneller.'),
    wandampel: riech('Süß. Eine Biene war schneller.'),
    'terrakotta-gruppe': riech('Warmer Ton, feuchte Erde.'),
    geranien: reib('Herb und warm. So riecht ein Balkon im Süden.'),
    blumenkasten: reib('Herb und warm. So riecht ein Balkon im Süden.'),
    kraeuter: reib('Thymian. Es riecht nach Süden.', 'Basilikum. Sofort hat man Hunger.'),
    kraeuterkisten: reib('Thymian. Es riecht nach Süden.', 'Salbei, samtig und herb.'),
    fensterkraeuter: reib('Petersilie, grün und frisch.', 'Schnittlauch. Das Butterbrot fehlt noch.'),
    zitrone: reib('Zitrone. Das Blatt riecht stärker als die Frucht.'),
    lorbeer: reib('Herb, ein bisschen nach Suppe am Sonntag.'),
    olive: reib('Oben glatt, unten silbrig. Es raschelt wie Papier.'),
    feige: reib('Milchig, grün, nach Sommer.'),
    tomate: reib('Dieser Geruch bleibt den ganzen Tag an den Fingern.'),
    tomatendach: reib('Dieser Geruch bleibt den ganzen Tag an den Fingern.'),
    pflanztisch: sag('In die Erde greifen', ['Kühl und krümelig. Sie riecht nach Wald.']),
  };
  // ---------------- types of the catalogue ----------------
  // seats: their middles across the thing, the height of the seat, how far forward
  const sitze = (h, xs, y = 0, o = {}) =>
    Object.assign(
      {
        w: 'Hinsetzen',
        r: 1.4,
        ort: L => {
          const X = xs(L.B.o),
            m = lokal(L, P.x, P.y),
            x = X.reduce((a, b) => (Math.abs(b - m[0]) < Math.abs(a - m[0]) ? b : a)),
            hs = h(L.B.o);
          return [x, typeof y === 'function' ? y(L.B.o, m) : y, hs + 0.1];
        },
        tu: X => {
          const L = X.L,
            q = X.spez.ort(L),
            p = GB3D.toSite(L.r, q[0], q[1]),
            m = lokal(L, P.x, P.y),
            vorn = GBREGELN.frontDeg(L.it),
            eye = L.gz + h(L.B.o) + 0.76;
          setzen(
            Object.assign(
              { x: p[0], y: p[1], eye, yaw: o.zu ? o.zu(vorn, m) : vorn, t: o.t },
              o.follow ? { follow: o.follow(X, p, eye) } : null
            )
          );
        },
      },
      o.mehr
    );
  // along an edge one sits where one stands
  const kante = (o, m) => [Math.max(-o.w / 2 + 0.35, Math.min(o.w / 2 - 0.35, m ? m[0] : 0))],
    entlang = (h, y, o) => {
      const s = sitze(h, () => [0], y, o);
      s.ort = L => {
        const m = lokal(L, P.x, P.y);
        return [kante(L.B.o, m)[0], typeof y === 'function' ? y(L.B.o, m) : y, h(L.B.o) + 0.1];
      };
      return s;
    };
  const rosen = riech(
      'Rosen, wie sie früher dufteten: süß und ein wenig nach Zitrone.',
      'Eine Blüte ist schon offen, die anderen warten.'
    ),
    sommer = folge([
      'Lavendel, Thymian, warme Erde.',
      'Süß, grün und irgendwo Pfeffer.',
      'Es summt lauter, als es duftet.',
      'Honig. Die Bienen haben recht.',
    ]),
    winter = folge([
      'Kalte Erde. Unten warten schon die Zwiebeln.',
      'Trockene Stängel und ein wenig Rauch von drüben.',
    ]),
    beet = { w: 'Daran riechen', rand: true, tu: () => denke(warm() ? sommer() : winter()) };
  const nass = folge(['Kalt und klar.', 'Kühl. Es zieht die Finger ein Stück mit.']),
    rinnt = { w: 'Hand ins Wasser halten', rand: true, r: 1.5, tu: X => (wasser(X.pos(), 1.2), denke(nass())) },
    ufer = {
      w: 'Füße ins Wasser',
      rand: true,
      r: 1.5,
      tu: X => {
        const p = X.pos(),
          m = X.mitte();
        wasser(p, 1.6);
        setzen({
          x: P.x,
          y: P.y,
          eye: boden(P.x, P.y) + 0.8,
          yaw: grad(Math.atan2(m[0] - P.x, m[1] - P.y)),
          pitch: -16,
          t: warm() ? 'Kalt an den Knöcheln. Ein Wasserläufer weicht aus.' : 'Brr. Nur ganz kurz.',
        });
      },
    };
  // the stove of an outdoor kitchen, the barbecue: a small fire of its own (key 'genuss:…'), out again when one goes back to planning
  // (wo: the flame itself, where that is not the middle)
  const feuer = (ort, gross, w, aus, t, wo = null) => ({
    w: X => (brennt(X) ? aus : w),
    r: 1.6,
    ort,
    tu: X => {
      const q = 'genuss:' + X.key;
      if (brennt(X)) return void GGFEUER.loesche(q);
      const o = wo ? wo(X.L) : ort(X.L);
      GGFEUER.quelle(q, {
        id: X.L.it.id,
        art: 'feuer',
        x: o[0],
        y: o[1],
        z: o[2] + (wo ? 0 : 0.1),
        flue: null,
        i: -1,
        gross,
        gas: !!wo,
      });
      SFX.match();
      GGFEUER.einlegen(q);
      GGFEUER.anzuenden(q);
      denke(t);
    },
  });
  const brennt = X => {
    const z = GGFEUER.zustand('genuss:' + X.key);
    return !!z && z.brennt;
  };
  const modul = (L, arten) => ((L.B.extra && L.B.extra.platz) || []).filter(q => arten.includes(q.a)),
    vorne = q => [q.x - Math.sin(q.w || 0) * 0.02, q.y + Math.cos(q.w || 0) * 0.02, 0.96];
  // an outdoor kitchen: what stands nearest before one
  const naechstes = (L, arten) => {
      const m = lokal(L, P.x, P.y),
        weit = q => Math.hypot(q.x - m[0], q.y - m[1]);
      return modul(L, arten).reduce((a, b) => (a && weit(a) <= weit(b) ? a : b), null);
    },
    kueche = arten => L => {
      const q = naechstes(L, arten);
      return q && vorne(q);
    },
    // the free burner beside the pan (gbau/gb_mehr_hirnholz.js)
    brenner = L => {
      const q = naechstes(L, ['gas']),
        s = Math.sin(q.w || 0),
        c = Math.cos(q.w || 0);
      return [q.x + 0.145 * c + 0.02 * s, q.y + 0.145 * s - 0.02 * c, 0.94];
    };
  const KUECHE = [
      feuer(
        kueche(['gas']),
        0.16,
        'Herd anmachen',
        'Herd ausmachen',
        'Die blaue Flamme faucht leise. Was gibt es heute?',
        brenner
      ),
      feuer(kueche(['holz']), 0.4, 'Herd anfeuern', 'Feuer ausgehen lassen', 'Es knistert unter der Platte.'),
      {
        w: 'Hände waschen',
        r: 1.5,
        ort: kueche(['spuele']),
        tu: X => (wasser(X.pos(), 1.8), denke('Kühl und klar, mitten im Grünen.')),
      },
      {
        w: 'Kräuter hacken',
        r: 1.5,
        ort: kueche(['arbeit']),
        tu: () => {
          for (let i = 0; i < 6; i++) setTimeout(() => SFX.click(), i * 130);
          denke('Schnittlauch, fein. Das Holz riecht warm.');
        },
      },
    ],
    tischfest = h => Object.assign(tisch(), { r: 1.7, ort: () => [0, 0, h] });
  const lichtTexte = {
    w: () => (ABEND.an ? 'Gartenlicht aus' : 'Gartenlicht an'),
    tu: () => (SFX.click(), ABEND.alle(!ABEND.an)),
  };
  const BAU = {
    grill: feuer(
      L => {
        const o = L.B.o,
          gw = o.w >= 1.5 ? Math.min(0.95, o.w - 0.6) : o.w;
        return [-o.w / 2 + gw / 2, 0.05, 0.62];
      },
      0.34,
      'Grill anzünden',
      'Grill ausgehen lassen',
      'Gleich ist Glut da. Wer holt die Würstchen?'
    ),
    hirnkueche: KUECHE,
    'hirnkueche-ecke': KUECHE,
    'hirnkueche-bogen': KUECHE,
    kuechenmodul: KUECHE,
    stirntisch: tischfest(0.75),
    baumtisch: tischfest(0.75),
    bocktisch: tischfest(0.76),
    halbstammbank: sitze(
      () => 0.45,
      o => (o.w > 1.5 ? [-o.w / 4, o.w / 4] : [0])
    ),
    drechselhocker: sitze(
      o => o.h,
      () => [0]
    ),
    skulptursitz: sitze(
      () => 0.43,
      () => [0],
      0.06
    ),
    schwebebank: sitze(
      () => 0.5,
      o => [-(o.w - 0.75) / 4, (o.w - 0.75) / 4],
      0.02,
      {
        // a push with the feet: it swings a few times and comes to rest
        follow: (X, p, eye) => {
          const t0 = X.uhr(),
            a = (GBREGELN.frontDeg(X.L.it) * Math.PI) / 180;
          return () => {
            const t = X.uhr() - t0,
              s = 0.17 * Math.exp(-t / 14) * Math.sin(t * 2.32);
            return { x: p[0] + Math.sin(a) * s, y: p[1] + Math.cos(a) * s, z: eye + s * s * 0.3 };
          };
        },
      }
    ),
    holzdeck: entlang(
      o => o.h,
      o => o.d / 2 - 0.14
    ),
    holzsteg: entlang(
      o => o.h,
      (o, m) => (m && m[1] < 0 ? -1 : 1) * (o.d / 2 - 0.14),
      { zu: (v, m) => (m[1] < 0 ? v + 180 : v) }
    ),
    hangterrasse: entlang(
      o => o.h,
      o => o.d / 2 - 0.16
    ),
    trockenmauer: entlang(
      o => o.h,
      () => 0,
      { zu: (v, m) => (m[1] < 0 ? v + 180 : v), t: 'Die Steine haben den ganzen Tag Sonne gesammelt.' }
    ),
    sandkasten: sag('Im Sand buddeln', ['Unten ist er kühl und feucht. Es wird eine Burg.'], () => SFX.brush()),
    hackklotz: sag(
      'Ein Scheit spalten',
      ['Glatt durch. Es riecht nach Harz.', 'Der Ast hat gewonnen. Noch einmal.'],
      () => SFX.chop()
    ),
    stammlampe: lichtTexte,
    'vs-licht': lichtTexte,
    rosenbogen: rosen,
    stauden: beet,
    'beet-frei': beet,
    teich: ufer,
    'teich-rund': ufer,
    'teich-lang': ufer,
    teichfrei: ufer,
    'teich-frei': ufer,
    // the plank on two stones, the brook before one's feet
    'ufer-bank': sitze(
      () => 0.43,
      () => [-0.45, 0.45],
      -0.33
    ),
    'ufer-lichter': lichtTexte,
    'ufer-stufe': rinnt,
    'ufer-traenke': Object.assign({}, rinnt, { rand: false, ort: () => [-0.17, 0.04, 0.5] }),
    quellstein: rinnt,
    wasserlauf: rinnt,
    'wasserlauf-frei': rinnt,
    staustufe: rinnt,
    futterhaus: sag('Körner streuen', ['Zwei Meisen warten in der Hecke, dass du gehst.'], () => SFX.hay()),
    nistkasten: lauschen('Drinnen piept es. Leise weitergehen.'),
    insektenhotel: zuschauen(
      'Eine Mauerbiene trägt Lehm herein. Rückwärts wieder heraus, und fort.',
      'In jedem Röhrchen schläft jemand.'
    ),
    igelhaus: lauschen('Ein leises Schnaufen. Er schläft.'),
    laubhaufen: lauschen('Es raschelt. Jemand sucht sein Frühstück.'),
    steinhaufen: zuschauen('Eine Eidechse, ganz still in der Sonne. Weg ist sie.'),
    kompost: sag('Hand darüber halten', ['Warm wie ein Ofen. Innen wird gearbeitet.']),
    wegweiser: {
      w: 'Schilder lesen',
      tu: X => {
        const L = (X.L.B.o.schilder || []).map(s => s.t).filter(Boolean);
        denke(L.length ? L.join(' · ') : 'Hier entlang.');
      },
    },
  };
  // ---------------- a tray of tea on a table, for this walk ----------------
  // where on it: as far as it goes from what stands there already, the candles, the jug → [x, y] from its middle
  function frei(X) {
    const e = X.ding.e,
      R = X.L.B.innen.raum,
      T = GBINNEN.huelle(e, R),
      I = GGINNEN.ALL.get(X.L.it.id),
      auf = ((I && I.things) || [])
        .filter(q => q !== X.ding)
        .map(q => GBINNEN.huelle(q.e, R))
        .filter(
          h => h && h[4] > T[5] - 0.06 && h[4] < T[5] + 0.12 && h[1] > T[0] && h[0] < T[1] && h[3] > T[2] && h[2] < T[3]
        );
    if (!auf.length) return [0, 0];
    const rx = Math.max(0, (T[1] - T[0]) / 2 - 0.24),
      ry = Math.max(0, (T[3] - T[2]) / 2 - 0.24);
    let best = [0, 0],
      bs = -1;
    for (let k = 0; k < 25; k++) {
      const w = (k % 12) * (Math.PI / 6),
        l = k === 24 ? 0 : k < 12 ? 1 : 0.55,
        x = e.x + Math.sin(w) * rx * l,
        y = e.y + Math.cos(w) * ry * l,
        d = Math.min(...auf.map(h => Math.hypot(Math.max(h[0] - x, 0, x - h[1]), Math.max(h[2] - y, 0, y - h[3]))));
      if (d > bs + 0.01) [best, bs] = [[x - e.x, y - e.y], d];
    }
    return best;
  }
  function decke(X) {
    const q = X.pos(),
      o = X.spez.ort ? X.spez.ort(X.L) : null;
    GEDECKT.set(X.key, null);
    SFX.clunk();
    GGDINGE.bau('teetablett', g => {
      if (!g || !GEDECKT.has(X.key) || !X.L.group.parent) return void (g && GGDINGE.weg(g));
      const zf = (X.L.B.innen && X.L.B.innen.raum && X.L.B.innen.raum.zf) || 0,
        a = grad(Math.atan2(P.x - q[0], P.y - q[1])) - GBREGELN.frontDeg(X.L.it),
        w = X.ding ? frei(X) : [0, 0];
      if (X.ding) g.position.set(X.ding.e.x + w[0], zf + X.hoch, -(X.ding.e.y + w[1]));
      else g.position.set(o[0], o[2], -o[1]);
      g.rotation.y = (-a * Math.PI) / 180;
      g.traverse(m => m.isMesh && ((m.userData.noMerge = true), (m.castShadow = true)));
      X.L.group.add(g);
      GEDECKT.set(X.key, g);
      markDirty(true);
    });
    denke('Es dampft. Jetzt noch jemand, der sich dazusetzt.');
  }
  // ---------------- the entries ----------------
  let uhr = 0;
  KERN.tick(dt => (uhr += dt), 'gg/gg_geniessen_tun');
  const lokal = (L, x, y) => {
    const r = L.r,
      dx = x - r.cx,
      dy = y - r.cy;
    return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
  };
  function eintrag(key, spez, X) {
    let e = E.get(key);
    if (e && e.X.L === X.L && e.X.ding === X.ding) return e;
    Object.assign(X, { key, spez, uhr: () => uhr });
    e = {
      id: 'genuss:' + key,
      X,
      r: spez.r || 1.35,
      prio: spez.prio ?? -0.1,
      gest3: null,
      pos: () => X.pos(),
      label: () =>
        PLAY.seat || P.mode !== 'walk' || !X.pos() ? null : typeof spez.w === 'function' ? spez.w(X) : spez.w,
      run: () => {
        S.getan++;
        S.zuletzt = key;
        safe(() => spez.tu(X));
        KERN.emit('genuss:tun', { key });
      },
    };
    E.set(key, e);
    return e;
  }
  // the outline of what lies (a bed, a pond) on the site, and its point nearest to the walker
  const UMRISS = new WeakMap();
  function umriss(L) {
    let U = UMRISS.get(L);
    if (U) return U;
    const f = L.it.o && L.it.o.f && Array.isArray(L.it.o.f.p) ? L.it.o.f : null;
    U = f ? safe(() => GBFORM.welt(L.it, GBFORM.umriss(f)), null) : null;
    if (!U || U.length < 3) U = GBREGELN.corners(L.it, GBREGELN.wallRect(L.B));
    UMRISS.set(L, U);
    return U;
  }
  function rand(U) {
    let best = null;
    for (let i = 0; i < U.length; i++) {
      const a = U[i],
        b = U[(i + 1) % U.length],
        ex = b[0] - a[0],
        ey = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((P.x - a[0]) * ex + (P.y - a[1]) * ey) / (ex * ex + ey * ey || 1))),
        x = a[0] + t * ex,
        y = a[1] + t * ey,
        d = Math.hypot(P.x - x, P.y - y);
      if (!best || d < best.d) best = { x, y, d };
    }
    return best;
  }
  const mitte = U => U.reduce((s, p) => [s[0] + p[0] / U.length, s[1] + p[1] / U.length], [0, 0]);
  function ausBau(id, L, out) {
    const B = BAU[L.it.typ];
    if (!B) return;
    (Array.isArray(B) ? B : [B]).forEach((spez, k) => {
      const X = { L };
      if (spez.rand) {
        const U = umriss(L);
        X.mitte = () => mitte(U);
        X.pos = () => {
          const q = rand(U),
            m = mitte(U),
            l = Math.hypot(m[0] - q.x, m[1] - q.y) || 1,
            // (a hand's breadth in from its edge; standing in the bed, before one's feet)
            x = q.x + ((m[0] - q.x) / l) * 0.25,
            y = q.y + ((m[1] - q.y) / l) * 0.25;
          return [x, y, boden(x, y) + 0.35];
        };
      } else
        X.pos = () => {
          const o = spez.ort ? spez.ort(L) : [0, 0, Math.min(1.3, Math.max(0.5, (L.B.facts.first || 1) * 0.75))];
          if (!o) return null;
          const p = GB3D.toSite(L.r, o[0], o[1]);
          return [p[0], p[1], L.gz + o[2]];
        };
      out.push(eintrag('b' + id + ':' + k, spez, X));
    });
  }
  function ausDingen(id, I, L, out) {
    const R = L.B.innen && L.B.innen.raum;
    if (!R) return;
    for (const q of I.things) {
      const spez = q.g && DING[q.e.d];
      if (!spez) continue;
      const h = GBINNEN.huelle(q.e, R),
        X = {
          L,
          ding: q,
          hoch: h[5],
          pos: () => {
            const p = GB3D.toSite(L.r, q.e.x, q.e.y);
            return [p[0], p[1], L.gz + R.zf + Math.min(1.5, (h[4] + h[5]) / 2 + 0.1)];
          },
        };
      out.push(eintrag('d' + id + ':' + q.i, spez, X));
    }
  }
  // ---------------- a tree to lean on, the lawn to lie in ----------------
  const LEHNEN = {
    w: 'An den Baum lehnen',
    r: 1.5,
    prio: -0.35,
    tu: X => {
      const t = X.baum,
        a = Math.atan2(P.x - t[0], P.y - t[1]),
        d = X.stamm + 0.22,
        x = t[0] + Math.sin(a) * d,
        y = t[1] + Math.cos(a) * d;
      setzen({ x, y, eye: boden(x, y) + 0.86, yaw: grad(a), pitch: 4, t: rinde() });
    },
  };
  const rinde = folge([
    'Die Rinde ist warm im Rücken.',
    'Oben geht der Wind, hier unten nicht.',
    'Man hört ihn wachsen, fast.',
  ]);
  const GRAS = {
    w: 'Ins Gras legen',
    r: 1.6,
    prio: -0.6,
    tu: () =>
      setzen({
        x: P.x,
        y: P.y,
        eye: boden(P.x, P.y) + 0.24,
        yaw: P.yaw,
        liegt: true,
        t: warm() ? 'Oben ziehen die Wolken.' : 'Kalt im Rücken. Aber dieser Himmel.',
      }),
  };
  function baeume(out) {
    const T = safe(() => GPLAN.site().trees, []) || [];
    T.forEach((t, i) => {
      if (!(t[3] > 4) || Math.hypot(t[0] - P.x, t[1] - P.y) > 2.6) return;
      const stamm = Math.min(0.45, Math.max(0.14, t[2] * 0.07));
      out.push(eintrag('t' + i, LEHNEN, { L: null, baum: t, stamm, pos: () => [t[0], t[1], boden(t[0], t[1]) + 1.2] }));
    });
  }
  // only who looks down at the grass before his feet, and at nothing else, is asked: it lies everywhere
  function wiese() {
    if (P.pitch > -36 || P.air || (P.speed || 0) > 0.3) return null;
    if (surfType(P.x, P.y, P.feet) !== 'grass' || STREAM.inDitch(P.x, P.y, 0.6)) return null;
    return eintrag('gras', GRAS, {
      L: null,
      pos: () => {
        // (it lies where one looks)
        const a = (P.yaw * Math.PI) / 180,
          l = Math.min(1.5, 1.6 / Math.max(0.5, Math.tan((-P.pitch * Math.PI) / 180))),
          x = P.x + Math.sin(a) * l,
          y = P.y + Math.cos(a) * l;
        return [x, y, boden(x, y)];
      },
    });
  }
  const nahBei = (L, w) => {
    const o = L.B.o || {};
    return (
      Math.abs(P.x - L.it.x) < w + (o.w || 1) / 2 + (o.d || 1) / 2 &&
      Math.abs(P.y - L.it.y) < w + (o.w || 1) / 2 + (o.d || 1) / 2
    );
  };
  function nah() {
    const out = [];
    for (const [id, L] of GB3D.LIVE) {
      if (!L.group.visible || !nahBei(L, 3)) continue;
      ausBau(id, L, out);
      const I = GGINNEN.ALL.get(id);
      // (what stands in a closed house is used in there: gg/gg_nutzen.js)
      if (
        I &&
        (!window.GGNUTZEN ||
          !(L.B.innen && L.B.innen.raum && L.B.innen.raum.tuer) ||
          window.GGNUTZEN.drin(id, P.x, P.y, P.feet))
      )
        ausDingen(id, I, L, out);
    }
    baeume(out);
    return out;
  }
  function weg() {
    for (const g of GEDECKT.values()) if (g) safe(() => (g.parent && g.parent.remove(g), GGDINGE.weg(g)));
    GEDECKT.clear();
    for (const k of [...GGFEUER.Q.keys()]) if (String(k).startsWith('genuss:')) GGFEUER.weg(k);
    E.clear();
    markDirty(true);
  }
  return { S, nah, wiese, weg, DING, BAU, E, GEDECKT };
})();
window.GGGENTUN = GGGENTUN;
