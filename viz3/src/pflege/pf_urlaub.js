// ===================== v25-pflege 10: nobody is there for some weeks (PFURLAUB, pure) =====================
// „Urlaubsprobe“: day after day with the weather of the garden's own square kilometre (vs/vs_wetter.js), once without helpers and once with what the draft
// has. The soil of a bed is a store of water: rain and drip lines fill it, sun and warmth empty it; when little is left the leaves hang, later it is dry.
//   evaporation   Hargreaves' formula from the day's radiation and temperature (0.0135 · Rs/2.45 · (T + 17.8), mm a day): July comes to about 115 mm
//   stores        millimetres a plant can reach: vegetables 45, a raised bed 35, a pot 10, perennials that have grown in 90, under glass 40 (assumed)
//   grass         centimetres a day by month, 0.5 in May, 0.3 in August, less when the ground is dry (assumed)
//   under glass   a closed house is warmer than outside by about 3 degrees for each kWh/m² of the day (assumed)
//   PFURLAUB.rechne(E, R, o) → { tage: [{ d, m, art, Tmax, regen, et }], ohne: V, mit: V, o }
//     o = { m: 1 … 12, wochen: 2 … 6, trocken: hot and dry, strom: 0 … 1 how much of the month's power is there, wasser: { art: 'pumpe' | 'tank' | 'keins', l, dach } }
//     V = { gras: [cm a day], robo: [cm where the mower goes] | null, beete: [{ id, name, art, m2, w: [0 … 1 a day], haengt: day | 0, trocken: day | 0 }],
//           glas: [°C a day] | null, heiss: days over 40, tank: [l] | null, leer: day | 0, ernte: { kg, namen }, stunden: work that waits, saetze: [story] }
//   PFURLAUB.zustand(V, d) → { gras, robo, beete: Map(id → 0 fresh … 1 dry) } for the picture
import { VSWETTER } from '../vs/vs_wetter.js';
import { GPJAHRE as J } from '../gplan/gp_jahre.js';
import { GPJDAT as D } from '../gplan/gp_jahre_daten.js';
import { PFPLAN } from './pf_plan.js';
import { PFAUF } from './pf_aufwand.js';
export const PFURLAUB = (() => {
  const { max, min, round } = Math,
    WACHS = [0, 0, 0.12, 0.35, 0.5, 0.45, 0.35, 0.3, 0.28, 0.15, 0.04, 0], // cm a day
    KURZ = 5, // cm on the day one leaves
    SPEICHER = {
      gemuese: [45, 1],
      hochbeet: [35, 1.1],
      topf: [10, 1.25],
      stauden: [90, 0.8],
      jung: [45, 0.9],
      glas: [40, 0.85],
    },
    HAENGT = 0.3,
    TROCKEN = 0.1;
  // the days: runs of sunny, mixed and dark ones as they come; or three weeks of heat with one thunderstorm after them
  function wetter(m0, n, trocken) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const m = (m0 + Math.floor(i / 30)) % 12,
        art = trocken ? (i % 7 === 5 ? 'misch' : 'sonne') : VSWETTER.folge(m)[i % 30];
      let G = 0,
        reg = 0,
        Tmax = -50,
        T = 0;
      for (let h = 0; h < 24; h++) {
        const W = VSWETTER.stunde(m, art, h);
        G += W.G / 1000;
        reg += W.regen;
        T += W.T / 24;
        Tmax = max(Tmax, W.T);
      }
      if (trocken) {
        reg = i > 0 && i % 21 === 20 ? 22 : 0;
        T += 3;
        Tmax += 5;
      }
      L.push({ d: i + 1, m, art, G, T, Tmax, regen: reg, et: max(0, 0.0135 * ((G * 3.6) / 2.45) * (T + 17.8)) });
    }
    return L;
  }
  // the beds of the draft and of today, each with its store
  function beete(E) {
    const L = [];
    for (const it of E.items || []) {
      const f = PFAUF.flaeche(it);
      if (it.typ === 'gewaechshaus' || it.typ === 'orangerie')
        L.push({ id: it.id, name: it.name, art: 'glas', m2: f ? f.m2 : 4, x: it.x, y: it.y });
      else if (it.typ === 'hochbeet') L.push({ id: it.id, name: it.name, art: 'hochbeet', m2: f.m2, x: it.x, y: it.y });
      else if (f && f.art === 'gemuese')
        L.push({ id: it.id, name: it.name, art: 'gemuese', m2: f.m2, x: it.x, y: it.y });
      else if (f && f.art === 'stauden')
        L.push({ id: it.id, name: it.name, art: 'stauden', m2: f.m2, x: it.x, y: it.y });
      else if (
        /^(kraeuterkisten|blumenampel|wandampel|blumenkasten|blumenkarre|stiefelblumen|terrakotta-gruppe|fasshortensie|erdbeerturm)$/.test(
          it.typ
        )
      )
        L.push({ id: it.id, name: it.name, art: 'topf', m2: 0.3, x: it.x, y: it.y });
    }
    if (E.heute && E.heute.glas) {
      const g = E.heute.glasOrt || {};
      L.push({ id: 'h:glas', name: 'Gewächshaus', art: 'glas', m2: E.heute.glas, x: g.x ?? 1e4, y: g.y ?? 1e4 });
    }
    return L;
  }
  function lauf(E, R, o, W, helfer) {
    const hat = k => helfer && (E.geraete || []).some(e => e.key === k),
      tut = k => helfer && (E.geraete || []).some(e => e.R.tut.includes(k)),
      gewohnt = k => (E.gewohnt || []).includes(k),
      B = beete(E).map(b => {
        const [sp, kc] = SPEICHER[b.art];
        return Object.assign(b, {
          sp,
          kc: kc * (gewohnt('mulch') && b.art !== 'topf' ? 0.75 : 1),
          nun: sp * 0.92,
          w: [],
          haengt: 0,
          trocken: 0,
          t0: 0,
        });
      }),
      uhr = [...PFPLAN.UHR].some(hat),
      rohre = helfer ? (E.items || []).filter(it => it.typ === 'vs-tropf' || it.typ === 'pf-mikro') : [],
      quelle = (o.wasser && o.wasser.art) || 'keins',
      // (sashes of a planned glasshouse do not help today's)
      luft = helfer && (gewohnt('oeffner') || (tut('lueften') && !(E.heute && E.heute.glas))),
      glashaus = B.some(b => b.art === 'glas'),
      gras = [],
      glas = glashaus ? [] : null;
    for (const b of B)
      b.rohr = uhr && quelle !== 'keins' && rohre.some(t => Math.hypot(t.x - b.x, t.y - b.y) < 1.6) && b.art !== 'topf';
    // a device of roboter's that waters by itself (the bed's robot)
    if (helfer)
      for (const b of B)
        if (
          !b.rohr &&
          b.art !== 'topf' &&
          (E.geraete || []).some(
            e =>
              !PFPLAN.UHR.has(e.key) &&
              !PFPLAN.KREIS.has(e.key) &&
              e.R.tut.includes('giessen') &&
              Number.isFinite(e.it && e.it.x) &&
              Math.hypot(e.it.x - b.x, e.it.y - b.y) < 2.5
          )
        )
          b.rohr = quelle !== 'keins';
    let h = KURZ,
      boden = 0.85, // of the lawn's store of 60 mm
      tank = quelle === 'tank' ? o.wasser.l : null,
      leer = 0,
      heiss = 0,
      liter = 0;
    const tankL = tank === null ? null : [],
      robo = hat('maehroboter') && (o.strom ?? 1) > 0.75 ? [] : null;
    let fahrten = 0;
    for (const t of W) {
      // the lawn
      boden = max(0, min(1, boden + (t.regen * 0.85 - t.et * 0.85 * min(1, boden * 2)) / 60));
      h += WACHS[t.m] * min(1, 0.15 + boden * 1.6);
      gras.push(h);
      if (robo) {
        const faehrt = WACHS[t.m] > 0.05;
        if (faehrt && t.art !== 'trueb' && (t.d - 1) % 7 < 5) fahrten++;
        robo.push(faehrt ? 4.5 + 0.6 * ((t.d * 0.37) % 1) : h);
      }
      // rain fills the store from the roof
      if (tank !== null) tank = min(o.wasser.l, tank + t.regen * (o.wasser.dach || 0) * 0.8);
      const warm = t.Tmax + (luft ? 0.55 : 3.1) * t.G;
      if (glas) {
        glas.push(warm);
        if (warm > 40) heiss++;
      }
      for (const b of B) {
        const e = t.et * b.kc * min(1, b.nun / (b.sp * 0.5)) * (b.art === 'glas' ? (luft ? 0.9 : 1.15) : 1);
        b.nun = max(0, min(b.sp, b.nun + (b.art === 'glas' ? 0 : t.regen * 0.8) - e));
        if (b.rohr && b.nun < b.sp * 0.75) {
          let l = min(7, b.sp * 0.85 - b.nun) * b.m2; // (up to seven litres a square metre in the heat)
          if (tank !== null) {
            if (tank < l && !leer) leer = t.d;
            l = min(l, tank);
            tank -= l;
          }
          liter += l;
          b.nun += l / b.m2;
        }
        const w = b.nun / b.sp;
        b.w.push(w);
        if (w < HAENGT && !b.haengt) b.haengt = t.d;
        b.t0 = w < TROCKEN ? b.t0 + 1 : 0;
        // (closed glass at 45 degrees burns what is still moist)
        if ((b.t0 >= 3 || (b.art === 'glas' && !luft && heiss >= 9)) && !b.trocken) b.trocken = t.d;
      }
      if (tankL) tankL.push(tank);
    }
    return { gras, robo, beete: B, glas, heiss, tank: tankL, leer, liter, fahrten, luft };
  }
  // what gets ripe while nobody picks it
  function reif(E, o, V) {
    const pl = J.plan(E.items || [], E.plants || [], {}),
      L = J.ernte(pl, 2, 'normal').filter(q => q.gruppe !== 'baum');
    if (E.heute && E.heute.glas) L.push({ name: 'Tomaten', kg: E.heute.glas * D.GEMUESE.glas, mon: [6, 10] });
    // what has dried up bears nothing any more: the share of the vegetables' ground that is still alive
    const Q = V.beete.filter(b => b.art === 'gemuese' || b.art === 'hochbeet' || b.art === 'glas'),
      m2 = Q.reduce((s, b) => s + b.m2, 0),
      lebt = m2 ? Q.reduce((s, b) => s + (b.trocken ? 0 : b.m2), 0) / m2 : 1;
    const out = [];
    for (const q of L) {
      if (q.gruppe === 'beet' || !q.gruppe) q.kg *= lebt;
      const [a, b] = q.mon || [6, 10],
        n = (b >= a ? b - a : b + 12 - a) + 1;
      let k = 0;
      for (let i = 0; i < o.wochen * 7; i++) {
        const m = ((o.m - 1 + Math.floor(i / 30)) % 12) + 1;
        if (b >= a ? m >= a && m <= b : m >= a || m <= b) k += q.kg / (n * 30.4);
      }
      if (k > 0.3) out.push({ name: q.name, kg: k });
    }
    out.sort((x, y) => y.kg - x.kg);
    return { kg: out.reduce((s, q) => s + q.kg, 0), namen: out.slice(0, 2).map(q => q.name) };
  }

  // ---------------- the story ----------------
  const cm = v => `${round(v)} cm`,
    und = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]),
    ORT = {
      gemuese: 'im Gemüsebeet',
      hochbeet: 'im Hochbeet',
      topf: 'in den Töpfen',
      stauden: 'im Staudenbeet',
      glas: 'im Gewächshaus',
      jung: 'im jungen Beet',
    };
  function saetze(V, E, o, helfer) {
    const S = [],
      n = o.wochen * 7,
      g = V.gras[n - 1],
      m2 = E.heute ? E.heute.gras : 0;
    if (V.robo) {
      const e = (E.geraete || [])
        .filter(q => q.key === 'maehroboter')
        .reduce((s, q) => s + (q.o.produkt === 'frei' ? 500 : 250), 0);
      S.push(
        `Der Mäher fährt an ${V.fahrten} Tagen hinaus und hält das Gras auf 5 cm${m2 > e * 1.15 ? `, dort, wo er hinkommt (${e} von ${PFAUF.zahl(round(m2 / 10) * 10)} m²). Auf dem Rest steht es ${cm(g)} hoch` : ''}.`
      );
    } else if (helfer && (E.geraete || []).some(e => e.key === 'maehroboter') && WACHS[o.m - 1] > 0.05)
      S.push(`Der Mähroboter bleibt stehen, ihm fehlt der Strom. Das Gras steht am Ende ${cm(g)} hoch.`);
    else if (g > 6.5)
      S.push(
        `Das Gras steht ${cm(g)} hoch${g > 17 ? ', der Mäher muss zweimal darüber' : g > 10 ? ', einmal mähen, dann ist es wieder gut' : ', das fällt kaum auf'}.`
      );
    else S.push('Das Gras wächst kaum.');
    // beds of a kind together, the first to suffer leads
    const L = new Map(),
      ruht = WACHS[o.m - 1] < 0.05;
    for (const b of V.beete) {
      const q = L.get(b.art);
      if (!q || (b.haengt || 99) < (q.haengt || 99)) L.set(b.art, b);
    }
    const leid = [...L.values()].filter(b => b.haengt).sort((a, b) => a.haengt - b.haengt),
      gut = [...L.values()].filter(b => !b.haengt && b.art !== 'glas');
    for (const b of leid.slice(0, 3))
      S.push(
        `${ORT[b.art][0].toUpperCase() + ORT[b.art].slice(1)} hängen ab dem ${b.haengt}. Tag die Blätter${b.trocken && b.trocken > b.haengt ? `, ab dem ${b.trocken}. ist nichts mehr zu retten` : ''}.`
      );
    if (helfer && V.beete.some(b => b.rohr))
      S.push(
        `Die Uhr gibt den Beeten zusammen ${PFAUF.zahl(round(V.liter / 10) * 10)} Liter${V.leer ? `, am ${V.leer}. Tag ist der Speicher leer` : o.wasser.druck === false ? '. Dafür muss die Pumpe unter Druck bleiben' : ', das Wasser reicht'}.`
      );
    else if (helfer && o.wasser.trocken && !ruht)
      S.push('An der Gießuhr kommt kein Wasser an, die Beete bleiben sich selbst überlassen.');
    else if (ruht && L.size) S.push('In den Beeten ruht alles.');
    else if (gut.length && !leid.length) S.push('Die Beete kommen mit dem Regen aus.');
    if (V.glas) {
      if (V.heiss >= 2)
        S.push(
          `Im Gewächshaus wird es an ${V.heiss} Tagen über 40 Grad heiß, ${V.luft ? 'auch mit offenem Fenster' : 'weil keiner lüftet'}.`
        );
      else if (helfer && V.luft) S.push('Das Dachfenster im Gewächshaus geht von selbst auf und zu.');
    }
    if ((E.items || []).some(it => it.typ === 'pf-huehner'))
      S.push('Die Hühner halten eine Woche durch. Dann muss jemand Futter und Wasser nachfüllen und die Eier holen.');
    if (VSWETTER.M[o.m - 1].frost && !helfer)
      S.push('Nachts friert es. Das Wasser muss vorher abgestellt und die Leitung leer sein.');
    if (V.ernte.kg > 1) {
      const kg = round(V.ernte.kg);
      S.push(
        `Rund ${kg} kg ${und(V.ernte.namen)} ${kg === 1 ? 'wird' : 'werden'} reif, und keiner pflückt. Fragt die Nachbarn.`
      );
    }
    if (V.stunden > 0.7) S.push(`Zurück im Garten warten rund ${PFAUF.wort(V.stunden)} Arbeit.`);
    return S;
  }
  function rechne(E, R, o0) {
    const o = Object.assign({ m: 7, wochen: 3, trocken: false, strom: 1, wasser: { art: 'keins' } }, o0),
      W = wetter(o.m - 1, o.wochen * 7, o.trocken),
      kahl = Object.assign({}, E, { geraete: [], gewohnt: (E.gewohnt || []).filter(g => g !== 'oeffner') }),
      R0 = PFAUF.rechne(kahl),
      woche = Q => {
        let s = 0;
        for (let i = 0; i < o.wochen * 7; i++) s += Q.wochen[(o.m - 1 + Math.floor(i / 30)) % 12] / 7;
        return s;
      };
    const out = { o, tage: W };
    for (const [k, helfer] of [
      ['ohne', false],
      ['mit', true],
    ]) {
      const V = lauf(helfer ? E : kahl, R, o, W, helfer);
      V.ernte = reif(E, o, V);
      // (what one would have done meanwhile waits; tall grass takes longer, watering and airing are past)
      const Q = helfer ? R : R0,
        weg = ['giessen', 'lueften', 'ernten'].reduce(
          (s, id) =>
            s + (Q.A.find(q => q.id === id) || { mon: new Array(12).fill(0) }).mon[o.m - 1] * (o.wochen / 4.35),
          0
        );
      V.stunden = max(0, woche(Q) - weg) * (V.gras[V.gras.length - 1] > 14 && !V.robo ? 1.15 : 1);
      V.saetze = saetze(V, helfer ? E : kahl, o, helfer);
      out[k] = V;
    }
    // does anything of the draft work by itself?
    out.helfer = [...new Set((E.geraete || []).map(e => e.R.name))].concat(
      (E.gewohnt || []).includes('oeffner') ? ['Fensteröffner'] : []
    );
    // what would help and is not there yet: ways by their id (pf_wege.js)
    out.rat = [];
    if (!out.mit.robo && out.mit.gras[W.length - 1] > 10) out.rat.push('maeher');
    if (out.mit.beete.some(b => b.haengt && !b.rohr && b.id !== 'h:glas' && b.art !== 'topf')) out.rat.push('tropf');
    if (out.mit.heiss >= 2) out.rat.push('oeffner');
    return out;
  }
  // how it looks on day d (1 …): grass in cm, beds from 0 fresh to 1 dry
  function zustand(V, d) {
    const i = max(0, min(V.gras.length - 1, round(d) - 1)),
      B = new Map();
    for (const b of V.beete) {
      const w = b.w[i];
      B.set(b.id, b.trocken && d >= b.trocken ? 1 : max(0, min(1, (0.42 - w) / 0.36)));
    }
    return {
      gras: V.gras[i],
      robo: V.robo ? V.robo[i] : null,
      beete: B,
      tank: V.tank ? V.tank[i] : null,
      glas: V.glas ? V.glas[i] : null,
    };
  }
  return { rechne, zustand, wetter, WACHS };
})();
if (typeof window !== 'undefined') window.PFURLAUB = PFURLAUB;
