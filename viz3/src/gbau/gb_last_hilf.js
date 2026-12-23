// ===================== natur-last 3: what helps against snow and storm, and how one says it (GBLASTHILF, pure) =====================
// For every weak spot gbau/gb_last.js finds the smallest strengthening that cures it: tried out for real – the building is built with it
// (gbau/gb_last_bau.js) and worked out anew –, with what it costs more and how much work it is. And the words for all of it, in plain German.
//   plan(typ, o) → { vor, nach, L: [{ id, key, name, warum, eur, aufwand, vor, nach, patch, oder }], patch, eur }
//   nebenher(typ, o, f) → the same handed to f, a few milliseconds of work per picture (it builds the thing ten to thirty times)
//   satz(R, name) → one sentence for the adviser · urteil(R) → { t, s } the verdict at the end · kurz(e) → a line for an entry
import { GBBAU } from './gb_bau.js';
import { GBLAST } from './gb_last.js';
import { GBLASTBAU } from './gb_last_bau.js';
import { GBLISTE } from './gb_liste.js';
export const GBLASTHILF = (() => {
  const { de, cm } = GBLAST;
  const ZAHL = [
    'kein',
    'ein',
    'zwei',
    'drei',
    'vier',
    'fünf',
    'sechs',
    'sieben',
    'acht',
    'neun',
    'zehn',
    'elf',
    'zwölf',
  ];
  const gross = t => t.charAt(0).toUpperCase() + t.slice(1);
  const mass = q => q.map(v => de(v, Math.abs(v - Math.round(v)) > 0.05 ? 1 : 0)).join(' × ');
  // the cost of a building's material to the euro (gbau/gb_liste.js rounds to tens)
  function euro(B) {
    const R = GBLISTE.rows(B);
    let s = 0;
    for (const r of [...R.holz, ...R.fl]) s += GBLISTE.preis(r, B.o)[0] || 0;
    return s * (1 + GBLISTE.PREIS.kleinteile);
  }
  const bau = (typ, o, patch) => {
    const n = Object.assign({}, o, patch);
    if (patch && patch.stark) n.stark = Object.assign({}, o.stark || {}, patch.stark);
    return GBBAU.build(typ, n);
  };
  // the remedies for an entry, the smallest first: [{ stark | other options }], and one of another kind to choose instead
  const S = GBLASTBAU.Q;
  function mittel(e, B) {
    const o = B.o,
      an = !!(B.facts.anbau && B.facts.anbau.an && B.facts.anbau.form !== 'frei'),
      groesser = (L, q) => L.filter(v => !q || v[0] * v[1] * v[1] > q[0] * q[1] * q[1] * 1.05),
      k = (L, n) => L.map(v => ({ stark: { [n]: v } }));
    // (a room at a gable, gbau/gb_wg.js, has its timbers from its own plan: what is weak there is said, only building smaller helps)
    if (B.facts.anbau && B.facts.anbau.form === 'giebel') return { L: [] };
    if (e.id === 'schub') return { L: k(S.f, 'f') };
    if (e.id === 'first') return { L: k(groesser(S.f, e.q), 'f') };
    if (e.id === 'sparren') return { L: k(groesser(an ? S.sb : S.s, e.q), 's') };
    if (e.id === 'pfette') return { L: k(groesser(S.p, e.q), 'p'), oder: { stark: { m: 1 } } };
    if (e.id === 'sturz') return { L: [{ stark: { z: 1 } }] };
    if (e.id === 'halt')
      return {
        L: k(
          S.a.filter(n => n > (e.anker || 0)),
          'a'
        ),
        oder: B.facts.geschlossen && o.fund !== 'schraub' ? { fund: 'schraub' } : null,
      };
    if (e.id === 'steif-quer' || e.id === 'steif-laengs') return { L: [{ stark: { q: 1 } }] };
    if (e.id === 'boden') return { L: [{ stark: { j: 1 } }] };
    if (e.id === 'lager') return { L: k(groesser(S.b, e.q), 'b') };
    return { L: [] };
  }
  // what a remedy is called, and the work it makes
  function name(p, e, o) {
    const s = p.stark || {};
    if (p.fund === 'schraub') return ['Schraubfundamente statt Steine', 'spart das Graben, der Boden muss fest sein'];
    if (s.f)
      return [
        `Firstbalken ${mass(s.f)} cm${e.id === 'first' ? ` statt ${mass(e.q)} cm` : ''}`,
        'zu zweit gut eine Stunde, im Bauplan heißt er Firstpfette',
      ];
    if (s.s) return [`Sparren ${mass(s.s)} statt ${mass(e.q)} cm`, 'nicht mehr Arbeit, nur schwerere Hölzer'];
    if (s.p) return [`Balken ${mass(s.p)} statt ${mass(e.q)} cm`, 'nicht mehr Arbeit, zu zweit auflegen'];
    if (s.m) return ['Ein Pfosten in der Mitte jeder Reihe', 'ein halber Tag mit den Fundamenten'];
    if (s.q) return [o.latten ? 'Bretter von Ecke zu Ecke' : 'Vier Kopfbänder quer', 'eine gute Stunde'];
    if (s.a)
      return [`${gross(ZAHL[s.a] || String(s.a))} Windanker`, 'je eine Viertelstunde, mit der Brechstange eindrehen'];
    if (s.b) return [`Lagerhölzer ${mass(s.b)} statt ${mass(e.q)} cm`, 'nicht mehr Arbeit'];
    if (s.j) return ['Bodenbalken doppelt so breit', 'eine halbe Stunde'];
    if (s.z) return ['Den Sturz bis unter den Wandbalken aufgedoppelt', 'eine halbe Stunde'];
    return ['', ''];
  }
  const finde = (R, id) => R.alle.find(e => e.id === id);
  const dazu = (a, b) => {
    const r = Object.assign({}, a, b);
    if (a.stark || b.stark) r.stark = Object.assign({}, a.stark, b.stark);
    return r;
  };
  // tried one after another until nothing is weak any more (or nothing helps)
  const MERK = new Map(),
    schluessel = (typ, o) => typ + '|' + JSON.stringify(o || {});
  function plan(typ, o) {
    const g = suche(typ, o);
    for (;;) {
      const r = g.next();
      if (r.done) return r.value;
    }
  }
  function nebenher(typ, o, fertig, ms = 5) {
    const g = suche(typ, o),
      uhr = () => (typeof performance === 'undefined' ? 0 : performance.now());
    let aus = false;
    const weiter = () => {
      if (aus) return;
      const t0 = uhr();
      let r;
      try {
        do r = g.next();
        while (!r.done && uhr() - t0 < ms);
      } catch (e) {
        r = { done: true, value: null }; // (nothing to offer then)
      }
      if (r.done) fertig(r.value);
      else setTimeout(weiter, 24);
    };
    setTimeout(weiter, 0);
    return () => (aus = true);
  }
  // (stops after every building tried: plan() runs it through, nebenher() a little at a time)
  function* suche(typ, o0) {
    const key = schluessel(typ, o0);
    if (MERK.has(key)) return MERK.get(key);
    const o = o0 || {},
      B0 = GBBAU.build(typ, o),
      vor = B0 && GBLAST.pruefe(B0);
    if (!vor) return null;
    const tot = new Set(),
      L = [];
    let patch = {},
      B = B0,
      R = vor,
      eur = euro(B0);
    for (let n = 0; n < 9; n++) {
      const e = R.alle.filter(q => q.stufe && !tot.has(q.id)).sort((a, b) => b.stufe - a.stufe || b.eta - a.eta)[0];
      if (!e) break;
      const M = mittel(e, B);
      let best = null;
      for (const p of M.L) {
        yield;
        const P2 = dazu(patch, p),
          B2 = bau(typ, o, P2),
          R2 = B2 && GBLAST.pruefe(B2);
        if (!R2) continue;
        const nach = finde(R2, e.id),
          fi = p.stark && p.stark.f ? finde(R2, 'first') : null,
          gut = (!nach || !nach.stufe) && (!fi || !fi.stufe);
        best = { p, P2, B2, R2, nach, fi, gut };
        if (gut) break;
      }
      if (!best || (best.nach && best.nach.eta > e.eta * 0.98)) {
        tot.add(e.id);
        continue;
      }
      const nun = euro(best.B2),
        [nm, aw] = name(best.p, e, B.o),
        z = {
          id: e.id,
          key: Object.keys(best.p.stark || best.p).join(),
          name: nm,
          warum: warum(e, vor),
          aufwand: aw,
          eur: Math.max(0, Math.round(nun - eur)),
          stufe: e.stufe,
          vor: e.eta,
          nach: (best.fi || best.nach || { eta: 0 }).eta,
          wVor: e.w || 0,
          wNach: (best.fi || best.nach || { w: 0 }).w || 0,
          patch: best.p,
          boden: !!e.menschen,
        };
      // another way to the same end
      if (M.oder) {
        yield;
        const B3 = bau(typ, o, dazu(patch, M.oder)),
          R3 = B3 && GBLAST.pruefe(B3),
          n3 = R3 && finde(R3, e.id);
        if (R3 && (!n3 || !n3.stufe)) {
          const [m3, a3] = name(M.oder, e, B.o);
          z.oder = { name: m3, aufwand: a3, eur: Math.round(euro(B3) - eur), patch: M.oder, nach: n3 ? n3.eta : 0 };
        }
      }
      // (a stronger ridge beam replaces the one just chosen)
      const alt = L.findIndex(q => q.key === z.key);
      if (alt >= 0) {
        z.eur += L[alt].eur;
        z.vor = L[alt].vor;
        z.id = L[alt].id;
        z.warum = L[alt].warum;
        L.splice(alt, 1, z);
      } else L.push(z);
      if (!best.gut) tot.add(e.id);
      patch = best.P2;
      B = best.B2;
      R = best.R2;
      eur = nun;
    }
    const r = {
      vor,
      nach: R,
      L,
      patch,
      eur: Math.max(0, Math.round(eur - euro(B0))),
      rest: R.alle.filter(e => e.stufe === 2),
    };
    if (MERK.size > 60) MERK.clear();
    MERK.set(key, r);
    return r;
  }
  // ---------------------------------------------------------------- words ----------------------------------------------------------------
  const kmh = v => Math.floor(v / 5) * 5;
  // why an entry is weak: a short clause
  function warum(e, R) {
    switch (e.id) {
      case 'schub':
        return e.offen
          ? 'Das Dach drückt die Pfostenreihen auseinander, die Balken darauf halten das nicht'
          : 'Das Dach drückt die Wände auseinander, der dünne Balken obenauf hält das nicht';
      case 'first':
        return `Der Firstbalken ${mass(e.q)} cm liegt ${de(e.l, 1)} m frei und ist zu schwach`;
      case 'sparren':
        return e.stufe > 1
          ? `Die Sparren ${mass(e.q)} cm tragen den Schnee auf ${de(e.l, 1)} m nicht`
          : `Die Sparren biegen sich ${Math.round(e.w * 1000)} mm durch`;
      case 'auflage':
        return `Die Auflagehölzer ${mass(e.q)} cm sind auf ${de(e.l, 1)} m zu schwach`;
      case 'pfette':
        return e.eta > 1
          ? `Der Balken auf den Pfosten trägt ${de(e.l, 1)} m nicht`
          : `Der Balken auf den Pfosten biegt sich ${Math.round(e.w * 1000)} mm durch`;
      case 'raehm':
        return 'Der Balken auf der Wand ist zu schwach';
      case 'sturz':
        return `Über der ${de(e.l, 1)} m breiten Öffnung biegt sich der Sturz durch`;
      case 'pfosten':
        return `Der ${e.name} knickt aus`;
      case 'halt':
        return {
          kippen: `Der Sturm wirft den Bau um, sicher steht er nur bis ${grenze(e)} km/h`,
          abheben: `Der Sturm hebt den Bau an, sicher steht er nur bis ${grenze(e)} km/h`,
          rutschen: `Der Sturm schiebt den Bau von seinen Steinen, sicher steht er nur bis ${grenze(e)} km/h`,
        }[e.wie];
      case 'steif-quer':
        return e.womit === 'latten'
          ? 'Die Latten allein halten die Seiten nicht im Winkel'
          : 'Von vorn nach hinten hält nichts den Bau im Winkel, er legt sich wie ein Kartenhaus';
      case 'steif-laengs':
        return e.womit === 'latten'
          ? 'Die Latten allein halten die Rückwand nicht im Winkel'
          : 'Seitlich hält zu wenig den Bau im Winkel';
      case 'boden':
      case 'lager':
        return 'Bei vollem Haus federt der Boden';
    }
    return '';
  }
  // one line for an entry of the list
  function kurz(e) {
    if (e.id === 'frei') return e.stufe > 1 ? 'zu schwach' : `${GBLAST.pro(e.eta)} ausgelastet`; // (from the kit)
    if (e.id === 'halt')
      return e.stufe ? { kippen: 'kippt', abheben: 'hebt ab', rutschen: 'rutscht' }[e.wie] : 'steht fest';
    if (e.id.startsWith('steif')) return e.stufe ? 'wackelt' : 'bleibt im Winkel';
    if (e.id === 'schub')
      return e.stufe ? `${e.offen ? 'Balken' : 'Wand'} weicht ${Math.round(e.w * 1000)} mm aus` : 'hält zusammen';
    if (e.w >= 0.0005) return `biegt sich ${Math.max(1, Math.round(e.w * 1000))} mm`;
    return e.id === 'pfosten' ? 'steht gerade' : 'hält';
  }
  // what snow or gusts may do to it, the end of a clause: „49 cm Schnee können …, Böen ab 80 km/h …“ (reckoned with the usual margins, so „können“)
  const TUT = {
    schub: 'die Wände auseinanderdrücken',
    first: 'den Firstbalken zu weit durchbiegen',
    sparren: 'die Sparren überlasten',
    auflage: 'die Auflagehölzer überlasten',
    pfette: 'den Balken auf den Pfosten überlasten',
    raehm: 'den Balken auf der Wand überlasten',
    sturz: 'den Sturz über der breiten Öffnung überlasten',
    pfosten: 'einen Pfosten knicken',
    kippen: 'den Bau umwerfen',
    abheben: 'den Bau anheben',
    rutschen: 'den Bau von seinen Steinen schieben',
    'steif-quer': 'den Bau umlegen wie ein Kartenhaus',
    'steif-laengs': 'den Bau zur Seite drücken',
  };
  const grenze = e => kmh(GBLAST.boe(GBLAST.ORT.qp / Math.max(1e-6, e.eta))); // the gust it just takes, with the usual margins
  // the worst the snow and the worst the storm does, in one go: „49 cm Schnee können …, Böen ab 80 km/h …“ ('' when it holds)
  function befund(R) {
    const S2 = R.alle.filter(e => e.stufe > 1),
      sn = S2.find(e => !e.wind),
      st = S2.find(e => e.wind);
    return [
      sn
        ? `${Math.round(R.last.hoch * 100)} cm Schnee können ${sn.id === 'schub' && sn.offen ? 'die Pfosten auseinanderdrücken' : TUT[sn.id]}`
        : '',
      st ? `Böen ab ${grenze(st)} km/h ${sn ? '' : 'können '}${TUT[st.wie || st.id]}` : '',
    ]
      .filter(Boolean)
      .join(', ');
  }
  // the names of several remedies in one row: „Firstbalken 8 × 16 cm, vier Windanker“
  const reihe = L =>
    L.map((e, i) =>
      i && /^(Ein|Den|Zwei|Drei|Vier|Fünf|Sechs|Sieben|Acht|Neun|Zehn|Elf|Zwölf) /.test(e.name)
        ? e.name.charAt(0).toLowerCase() + e.name.slice(1)
        : e.name
    ).join(', ');
  // how much snow it takes: „23 cm“, „über 97 cm“ (more than twice what the place asks for is not told apart)
  const schneeBis = R => {
    const r = R.reserve.schnee,
      h = R.last.hoch * 100;
    return r == null ? '' : r > 2 ? `über ${Math.round(2 * h)} cm` : `${Math.round(r * h)} cm`;
  };
  // the adviser's one sentence while one plans (only when something does not hold), and why
  function satz(R, nm) {
    const b = R ? befund(R) : '';
    return b
      ? {
          text: `„${nm}“ hält so nicht: ${b}.`,
          grund: `Gerechnet mit den üblichen Sicherheiten für ${Math.round(R.last.hoch * 100)} cm gesetzten Schnee (${Math.round((R.last.s * 1000) / 9.81)} kg je m²) und Böen von ${kmh(R.last.boe)} km/h, wie sie für ${GBLAST.ORT.name} anzusetzen sind. „Härtetest“ in den Eigenschaften zeigt die schwache Stelle, ein Klick verstärkt sie.`,
        }
      : null;
  }
  // how heavy that is, in things one knows
  function vergleich(kN) {
    const kg = (kN * 1000) / 9.81;
    if (kg < 350) return `so viel wie ${Math.max(2, Math.round(kg / 80))} Erwachsene`;
    if (kg < 900) return `so viel wie ${kg < 650 ? 'ein Pferd' : 'eine Kuh'}`;
    if (kg < 1900) return `so viel wie ${kg < 1300 ? 'ein Kleinwagen' : 'ein großes Auto'}`;
    return `so viel wie ${de(kg / 1300, 0)} Kleinwagen`;
  }
  // the verdict at the end of the test: a headline and a sentence
  function urteil(R) {
    const h = Math.round(R.last.hoch * 100),
      b = kmh(R.last.boe);
    if (R.stufe < 2) {
      const rs = R.reserve.schneeHoch,
        rb = R.reserve.boe,
        T = [];
      if (rs)
        T.push(
          rs > 1.5 * 2 * R.last.hoch ? 'bei Schnee mehr als das Doppelte' : `Schnee bis ${Math.round(rs * 100)} cm`
        );
      if (rb) T.push(`Böen bis ${kmh(rb)} km/h`);
      return {
        gut: true,
        t: R.stufe ? 'Hält, aber knapp.' : 'Hält.',
        s: `${h} cm Schnee und Böen von ${b} km/h steckt der Bau weg.${T.length ? ' Reserve: ' + T.join(', ') + '.' : ''}`,
      };
    }
    const n = R.alle.filter(e => e.stufe > 1).length;
    return {
      gut: false,
      t: n > 1 ? `Hält nicht: ${ZAHL[n] || n} schwache Stellen.` : 'Hält nicht: eine schwache Stelle.',
      s: befund(R) + '.',
    };
  }
  // what no beam helps against, said once at the end: a tree within reach (BAUM [{ name, h, d }], the most dangerous first), panes over one's head
  function hinweise(B, R, BAUM = []) {
    const T = [],
      b = BAUM[0];
    if (b)
      T.push(
        `${b.name || 'Der Baum'} daneben ist ${de(b.h, 0)} m hoch und steht ${de(b.d, 0)} m weg. Gegen einen Baum, der fällt, hilft kein Balken: nach jedem Sturm nach Rissen und Faulstellen schauen.`
      );
    const A = B.facts.anbau,
      zu = ' Bei Sturm Tür und Fenster schließen, sonst drückt der Wind die Scheiben von innen heraus.';
    if (A && A.form === 'giebel' && B.facts.glas)
      T.push(
        (B.o.wgdach === 'vsg'
          ? 'Trifft ein Ast das Dach, bekommt das Sicherheitsglas Risse, bleibt aber hängen.'
          : 'Stegplatten brechen kaum, der Sturm kann sie aber aus den Leisten ziehen: jeden Herbst die Schrauben nachsehen.') +
          zu
      );
    else if (B.o.deck === 'glas') {
      // a pane of 8 mm between two rafters, held on both: the snow's share of what float glass takes for weeks (EN 16612, 45 N/mm² · 0,4 … assumed 18)
      const sp = B.parts.filter(p => p.bt === 'Sparren').map(p => (p.a0 + p.a1) / 2),
        e = [...new Set(sp.map(v => +v.toFixed(3)))].sort((x, y) => x - y),
        l = e.length > 1 ? Math.max(...e.slice(1).map((v, i) => v - e[i])) : 0.62,
        n = ((1.35 * 0.2 + 1.5 * R.last.s) * l * l) / 8 / (0.008 ** 2 / 6) / 1000 / 18,
        cw = Math.round(l * 100);
      T.push(
        (n > 1
          ? `Die Dachscheiben (${cw} cm zwischen den Sparren) sind für den Schnee zu dünn, sie brauchen mehr Sparren oder dickeres Glas.`
          : `Die Dachscheiben (${cw} cm zwischen den Sparren) sind unter dem Schnee zu ${Math.round(n * 100)} % ausgelastet.`) +
          (B.facts.glas ? zu : ' Wo man darunter sitzt, gehört Sicherheitsglas aufs Dach.')
      );
    } else if (B.facts.glas) T.push(zu.trim());
    return T;
  }
  return {
    plan,
    nebenher,
    reihe,
    befund,
    schneeBis,
    hinweise,
    euro,
    bau,
    mittel,
    name,
    warum,
    kurz,
    satz,
    urteil,
    vergleich,
    kmh,
    dazu,
    mass,
  };
})();
if (typeof window !== 'undefined') window.GBLASTHILF = GBLASTHILF;
