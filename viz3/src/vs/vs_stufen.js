// ===================== natur versorgung: the ladder of steps from today to a whole year on one's own (VSSTUFEN, pure) =====================
// Falko, 22.12.2026: „… so dass es wirklich Stufe für Stufe ausgebaut werden kann und eingebaut werden kann in das Bestehende“. Each step says what one can do
// afterwards, why, what it needs before, what stands already, what is bought. Sizes that hang on the use (how many modules carry the darkest month) are worked out
// with the year itself (VSKERN.jahr).
//   VSSTUFEN.lage(N, nutzung)             [{ id, nr, name, dann, warum, vorher: [ids], steht, teil (0 … 1), frei, fuer }] in order; fuer: does this use need it
//   VSSTUFEN.plan(N, id, nutzung)         what a step still brings: { dinge: [{ typ, o, wo, n }], linien: [{ netz, von, nach }], eur }
//        wo: 'haus' (inside, where people live) · 'sonne' · 'brunnen' · 'garten' (by the house) · 'werkstatt'; von, nach: 'haus' | 'werkstatt' | an art
//   VSSTUFEN.satz(J, gewerk, N)           one sentence: what is missing or that it is enough
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { VSKERN } from './vs_kern.js';
import { VSWETTER } from './vs_wetter.js';
import { VSNUTZ } from './vs_nutzung.js';
export const VSSTUFEN = (() => {
  // what the garden has, in a few numbers
  function stand(N) {
    const Q = {
      wp: 0,
      steil: 0,
      kwh: 0,
      fest: 0,
      ac: 0,
      filter: 0,
      pumpe: false,
      frost: false,
      arten: new Set(),
      rohr: false,
      werkstatt: false,
    };
    for (const k of N.knoten.values()) {
      const w = k.w || {};
      if (k.haus) continue;
      if (k.gewerk) Q.arten.add(k.art);
      if (k.gewerk === 'strom') {
        if (w.wp) {
          Q.wp += w.wp;
          if ((w.neig ?? 35) >= 55) Q.steil += w.wp;
        }
        if (w.kwh) Q.kwh += w.kwh;
        if (w.kwh && !w.tragbar) Q.fest += w.kwh;
        if (w.ac) Q.ac = Math.max(Q.ac, w.ac);
      }
      if (k.art === 'filter' && !w.tisch) Q.filter = Math.max(Q.filter, w.lTag || 20);
      if (k.art === 'pumpe') {
        Q.pumpe = true;
        if (w.frost) Q.frost = true;
      }
    }
    const an = (netz, id) => N.kanten.some(e => e.netz === netz && (e.von[0] === id || e.nach[0] === id));
    Q.rohr = !!N.wohnen && an('kalt', N.wohnen.id);
    Q.werkstatt = !N.knoten.has('b:werkstatt') || an('ac230', 'b:werkstatt');
    return Q;
  }
  const ja = b => (b ? 1 : 0),
    anteil = (...L) => L.reduce((s, v) => s + Math.max(0, Math.min(1, v)), 0) / L.length;
  const winterDa = J => (J ? Math.min(...J.monat.map(e => e.strom.deckung)) / 0.965 : 1);
  // the steps. da(Q, G, J): how far it stands (1: done); G: the sizes this use needs, J: the year as it comes out
  const L = [
    {
      id: 'licht',
      name: 'Licht und Laden',
      dann: 'Abends Licht in allen Häusern, Handy, Laptop und Akkuwerkzeug laden.',
      warum:
        'Module machen aus Licht Strom, die Powerstation hebt ihn für den Abend auf. Ein Modul allein reicht nicht: Gebraucht wird das meiste, wenn es dunkel ist. Für Licht und Laden genügt eine kleine Station, die du dorthin trägst, wo du bist.',
      vorher: [],
      ab: 0,
      da: Q => anteil(Q.wp / 400, Q.kwh / 0.9),
      dinge: Q => [Q.wp < 400 && ['strom', 'modul', 'sonne', 1], Q.kwh < 0.9 && ['strom', 'station', 'haus', 1]],
      linien: Q => (Q.wp < 400 ? [['pv', 'modul', 'station']] : []),
    },
    {
      id: 'ofen',
      name: 'Ein warmer, sicherer Raum',
      dann: 'Bei jedem Wetter sitzen, kochen und schlafen, ohne eine Sorge um Rauch.',
      warum:
        'Heizen kostet zehnmal so viel Energie wie alles andere zusammen. Holz aus der Klinge hat sie, Strom vom Dach hat sie im Winter nicht. Der Melder ist Pflicht für den Kopf: Kohlenmonoxid sieht und riecht niemand.',
      vorher: [],
      ab: 0,
      da: Q => anteil(ja(Q.arten.has('ofen')), ja(Q.arten.has('melder'))),
      dinge: Q => [
        !Q.arten.has('ofen') && ['waerme', 'ofen', 'haus', 1],
        !Q.arten.has('melder') && ['waerme', 'melder', 'haus', 1],
      ],
    },
    {
      id: 'trinken',
      name: 'Trinkwasser aus dem Brunnen',
      dann: 'Trinken, kochen und abwaschen, ohne Kanister zu schleppen.',
      warum:
        'Klares Wasser kann trotzdem Keime, Nitrat oder Eisen haben. Darum kommt zuerst eine Probe ins Labor, sie entscheidet über den Filter. Aktivkohle allein hält keine Keime auf, dafür braucht es eine feine Membran oder UV-Licht. Ein eigener Trinkwasserbrunnen wird dem Gesundheitsamt gemeldet.',
      vorher: ['licht'],
      ab: 0,
      da: (Q, G) => anteil(ja(Q.pumpe), Q.filter / G.trink, ja(Q.arten.has('tank'))),
      dinge: (Q, G) => [
        !Q.pumpe && ['wasser', 'pumpe', 'brunnen', 1],
        Q.filter < G.trink && ['wasser', 'filter', 'haus', 1],
        !Q.arten.has('tank') && ['wasser', 'tank', 'haus', 1],
      ],
    },
    {
      id: 'sommer',
      name: 'Kühlschrank und Pumpe von April bis September',
      dann: 'Ein ganzes Wochenende oder den ganzen Sommer bleiben, mit kaltem Bier und Wasser aus dem Hahn.',
      warum:
        'Ein Kühlschrank braucht wenig, aber Tag und Nacht. Der Akku muss zwei trübe Tage überstehen, die Module müssen ihn danach an einem Tag wieder füllen. Darum wachsen beide zusammen.',
      vorher: ['licht'],
      ab: 1,
      da: (Q, G) => anteil(Q.wp / G.sommer.wp, Q.kwh / G.sommer.kwh),
      dinge: (Q, G) => [
        Q.wp < G.sommer.wp && ['strom', 'modul', 'sonne', 0, { ziel: G.sommer.wp - Q.wp }],
        Q.kwh < G.sommer.kwh && ['strom', 'speicher', 'haus', 0, { ziel: G.sommer.kwh - Q.kwh }],
      ],
      linien: (Q, G) => (Q.wp < G.sommer.wp || Q.kwh < G.sommer.kwh ? [['pv', 'modul', 'speicher']] : []),
    },
    {
      id: 'dusche',
      name: 'Warm duschen',
      dann: 'Duschen und warm abwaschen. Im Sommer wärmt die Sonne, im Winter der Ofen.',
      warum:
        'Eine Dusche mit 30 Litern braucht gut eine Kilowattstunde Wärme. Aus dem Akku wäre das der halbe Tagesertrag, als Wärme vom Ofen oder von der Sonne kostet es fast nichts. Ein Sparkopf spart mehr als jeder größere Speicher.',
      vorher: ['trinken'],
      ab: 1,
      da: Q => anteil(ja(Q.arten.has('dusche')), ja(Q.arten.has('boiler') || Q.arten.has('kessel'))),
      dinge: Q => [
        !Q.arten.has('boiler') && !Q.arten.has('kessel') && ['wasser', 'boiler', 'haus', 1],
        !Q.arten.has('dusche') && ['wasser', 'dusche', 'haus', 1],
      ],
    },
    {
      id: 'klo',
      name: 'Toilette und Abwasser',
      dann: 'Eine Toilette, die nicht riecht, und Waschwasser, das ein Schilfbeet sauber macht.',
      warum:
        'Ohne Kanal darf Abwasser nicht einfach versickern. Eine Trenntoilette macht erst gar kein Schwarzwasser, das ist die einfachste Lösung. Das Beet für das Waschwasser braucht die Zustimmung der unteren Wasserbehörde, am Bach erst recht.',
      vorher: [],
      ab: 1,
      da: Q => anteil(ja(Q.arten.has('toilette')), ja(Q.arten.has('klaer'))),
      dinge: Q => [
        !Q.arten.has('toilette') && ['wasser', 'toilette', 'garten', 1],
        !Q.arten.has('klaer') && ['wasser', 'klaer', 'garten', 1],
      ],
      linien: Q => (Q.arten.has('klaer') ? [] : [['ab', 'haus', 'klaer']]),
    },
    {
      id: 'werkstatt',
      name: '230 Volt in der Werkstatt',
      dann: 'Tischsäge und Hobel laufen in der Werkstatt, ohne die Station zu tragen.',
      warum:
        'Ein Motor zieht beim Anlaufen das Drei- bis Siebenfache. Der Wechselrichter muss das kurz aushalten, sonst schaltet er ab. Das Kabel liegt 60 cm tief in Sand, darüber ein Warnband. Anschließen darf es nur eine Elektrofachkraft.',
      vorher: ['sommer'],
      ab: 0,
      da: Q => anteil(ja(Q.werkstatt), Q.ac / 2400),
      dinge: Q => [Q.ac < 2400 && ['strom', 'speicher', 'haus', 1]],
      linien: Q => (Q.werkstatt ? [] : [['ac230', 'speicher', 'werkstatt']]),
    },
    {
      id: 'frost',
      name: 'Wasser auch bei Frost',
      dann: 'Im Januar den Hahn aufdrehen, und es kommt Wasser.',
      warum:
        'Der Boden friert hier bis etwa 80 cm tief. Eine Pumpe, die unten im Brunnen hängt, und ein Rohr in 1 m Tiefe frieren nicht ein. Alles, was darüber liegt, muss in einem warmen Raum stehen oder leer laufen können.',
      vorher: ['trinken'],
      ab: 1,
      da: Q => anteil(ja(Q.frost), ja(Q.rohr)),
      dinge: Q => [!Q.frost && ['wasser', 'pumpe', 'brunnen', 1, { frost: true }]],
      linien: Q =>
        Q.rohr
          ? []
          : [
              ['kalt', 'pumpe', 'haus'],
              ['ac230', 'haus', 'pumpe'],
            ],
    },
    {
      id: 'daemmen',
      name: 'Dämmen',
      dann: 'Der Raum bleibt über Nacht warm und braucht nur einen Teil vom Holz.',
      warum:
        'Durch dünne Bretter geht die Wärme so schnell hinaus, wie der Ofen sie macht. Holzfaser in Wand, Dach und Boden senkt den Bedarf auf etwa ein Drittel. Innen gehört eine Dampfbremse davor, sonst wird die Wand im Winter nass.',
      vorher: ['ofen'],
      ab: 1,
      da: Q => ja(Q.arten.has('daemmung')),
      dinge: Q => [!Q.arten.has('daemmung') && ['waerme', 'daemmung', 'haus', 1]],
    },
    {
      id: 'winter',
      name: 'Strom auch im Dezember',
      dann: 'Das ganze Jahr Licht, Kühlschrank, Pumpe und Laptop, auch nach zwei trüben Wochen.',
      warum:
        'Im Dezember kommt nur ein Zehntel der Junisonne an. Dagegen hilft kein größerer Akku, sondern mehr Fläche: Module sind billig. Steil gestellt fangen sie die tiefe Sonne und der Schnee rutscht ab. Der Akku überbrückt die trüben Tage dazwischen.',
      vorher: ['sommer'],
      ab: 1,
      da: (Q, G, J) => anteil(Q.wp / G.winter.wp, Q.kwh / G.winter.kwh, winterDa(J)),
      dinge: (Q, G) => [
        Q.wp < G.winter.wp && ['strom', 'modul', 'sonne', 0, { ziel: G.winter.wp - Q.wp, steil: true }],
        // the shade here takes more than the sum on paper allowed for: another field
        Q.wp >= G.winter.wp && Q.kwh >= G.winter.kwh && ['strom', 'modul', 'sonne', 0, { ziel: 1700, steil: true }],
        Q.kwh < G.winter.kwh && ['strom', 'speicher', 'haus', 0, { ziel: G.winter.kwh - Q.kwh }],
      ],
      linien: () => [['pv', 'modul', 'speicher']],
    },
  ];
  // sizes for a use: the smallest pair of modules and battery that carries April to September, and the darkest month
  const PAARE = [
      [600, 1],
      [900, 2],
      [1300, 2],
      [1300, 5],
      [1800, 5],
      [2600, 5],
      [3500, 5],
      [3500, 10],
      [4400, 10],
      [5300, 10],
      [7000, 10],
      [8800, 15],
    ],
    MERK = new Map();
  function groesse(N, nutzung) {
    const nu = VSNUTZ.ok(nutzung),
      lasten = [...N.knoten.values()].map(k => (k.haus ? k.id : N.bedarf(k).length ? k.typ : '')).join(),
      key = nu.wie + nu.leute + lasten;
    if (MERK.has(key)) return MERK.get(key);
    // the same buildings with nothing but this pair in them, carried by hand (no lines needed for the sum)
    const probe = (wp, kwh, neig) => {
      const M = VSKERN.netz(
        N.items.filter(it => {
          const T = GBKAT.typ(it.typ);
          return T && !(T.vs && T.vs.gewerk === 'strom') && it.typ !== 'leitung';
        }),
        N.site,
        { heute: Object.assign({}, N.heute, { module: 1, wp: 100, akku: kwh }) }
      );
      M.knoten.get('h:module').w = { wp, neig };
      M.knoten.get('h:station').w = { kwh, dod: 0.9, eta: 0.87, pv: 1e9, ac: 4000, tragbar: true, leer: 10 };
      return VSKERN.jahr(M, nu).monat.map(e => e.strom.deckung);
    };
    // (the pairs grow: halving the list finds the smallest that carries)
    const finde = (neig, gut) => {
      let a = 0,
        b = PAARE.length - 1;
      while (a < b) {
        const c = (a + b) >> 1;
        if (gut(probe(PAARE[c][0], PAARE[c][1], neig))) b = c;
        else a = c + 1;
      }
      return PAARE[a];
    };
    const s = finde(35, D => D.slice(3, 9).every(v => v > 0.965)),
      w = finde(65, D => D.every(v => v > 0.965)),
      G = {
        sommer: { wp: s[0], kwh: s[1] * 0.95 },
        winter: { wp: Math.max(w[0], s[0]), kwh: Math.max(w[1], s[1]) * 0.95 },
        trink: Math.max(10, nu.leute * 5),
      };
    if (MERK.size > 40) MERK.clear();
    MERK.set(key, G);
    return G;
  }
  function lage(N, nutzung) {
    const nu = VSNUTZ.ok(nutzung),
      Q = stand(N),
      G = groesse(N, nu),
      out = L.map((s, i) => {
        const teil = s.da(Q, G, N.J);
        return {
          id: s.id,
          nr: i + 1,
          name: s.name,
          dann: s.dann,
          warum: s.warum,
          vorher: s.vorher,
          teil,
          steht: teil > 0.97,
          fuer: VSNUTZ.RANG[nu.wie] >= s.ab,
        };
      }),
      by = new Map(out.map(s => [s.id, s]));
    for (const s of out) {
      s.fehltVorher = s.vorher.filter(id => !by.get(id).steht).map(id => by.get(id).nr);
      s.frei = !s.fehltVorher.length;
    }
    return out;
  }
  const PREIS = new Map();
  function preis(typ, o) {
    const k = typ + JSON.stringify(o || {});
    if (!PREIS.has(k)) {
      const B = GBBAU.build(typ, o || {});
      PREIS.set(k, B ? GBLISTE.summe(B).alles : 0);
    }
    return PREIS.get(k);
  }
  const werte = (T, o) => (typeof T.vs.w === 'function' ? T.vs.w(GBKAT.opts(T.id, o || {})) : T.vs.w) || {};
  // the sizes a type can be had in, by what a choice (T.wahl) or a product changes in one of its values: [{ o, v }], small to large
  const VAR = new Map();
  function varianten(T, feld) {
    const key = T.id + feld;
    if (VAR.has(key)) return VAR.get(key);
    const v0 = werte(T)[feld] || 0,
      out = [{ o: {}, v: v0 }];
    for (const e of T.wahl || [])
      for (const q of e.opt) {
        const v = werte(T, { [e.k]: q.id })[feld] || 0;
        if (v && Math.abs(v - v0) > 1e-6) out.push({ o: { [e.k]: q.id }, v });
      }
    out.sort((a, b) => a.v - b.v);
    VAR.set(key, out);
    return out;
  }
  // the type for a kind: the one that fits best; a stand-in or a thing to unfold only where there is nothing else
  function wahl(gewerk, art, x = {}) {
    const C = GBKAT.TYPEN.filter(T => T.vs && T.vs.gewerk === gewerk && T.vs.art === art);
    if (!C.length) return null;
    if (x.frost) return C.find(T => werte(T).frost) || C[0];
    const feld = art === 'speicher' ? 'kwh' : art === 'modul' ? 'wp' : '';
    if (!feld || !x.ziel) return C[0];
    // the one that can be had in the most sizes serves every need
    return C.slice().sort((a, b) => varianten(b, feld).length - varianten(a, feld).length)[0];
  }
  // so many pieces in such sizes that together they reach the aim: large ones first, the last one just enough
  function stueckeln(T, feld, ziel) {
    const V = varianten(T, feld).filter(q => q.v > 0),
      L = [];
    let rest = ziel;
    while (rest > ziel * 0.03 && L.length < 12 && V.length) {
      const q = V.find(e => e.v >= rest * 0.97) || V[V.length - 1];
      L.push(q);
      rest -= q.v;
    }
    return L;
  }
  function plan(N, id, nutzung) {
    const s = L.find(q => q.id === id);
    if (!s) return null;
    const Q = stand(N),
      G = groesse(N, nutzung),
      dinge = [],
      linien = (s.linien ? s.linien(Q, G) : []).map(([netz, von, nach]) => ({ netz, von, nach }));
    let eur = 0;
    const dazu = (gewerk, art, T, o, wo, n) => {
      dinge.push({ gewerk, art, typ: T.id, name: T.name, o, wo, n });
      eur += n * preis(T.id, o);
    };
    for (const e of (s.dinge ? s.dinge(Q, G) : []).filter(Boolean)) {
      const [gewerk, art, wo, n, x = {}] = e,
        T = wahl(gewerk, art, x),
        feld = art === 'speicher' ? 'kwh' : art === 'modul' ? 'wp' : '';
      if (!T) continue;
      const o = {};
      if (x.steil && T.vs.zahl && T.vs.zahl.neig && !(T.wahl || []).some(w => w.k === 'winkel'))
        o.neig = Math.min(65, T.vs.zahl.neig[1]);
      if (!feld || !x.ziel) {
        dazu(gewerk, art, T, o, wo, n || 1);
        continue;
      }
      // a store that stands already grows where it can
      if (art === 'speicher') {
        const k = [...N.knoten.values()].find(q => q.typ === T.id && typeof q.id === 'number'),
          g = k && varianten(T, feld).find(q => q.v >= (k.w.kwh || 0) + x.ziel * 0.95);
        if (g) {
          dinge.push({ gewerk, art, typ: T.id, name: T.name + ' größer', o: g.o, wo, n: 1, aendern: k.id });
          eur += Math.max(0, preis(T.id, Object.assign({}, k.it.o, g.o)) - preis(T.id, k.it.o));
          continue;
        }
      }
      const by = new Map();
      for (const q of stueckeln(T, feld, x.ziel)) {
        const key = JSON.stringify(q.o);
        by.set(key, { o: Object.assign({}, o, q.o), n: ((by.get(key) || {}).n || 0) + 1 });
      }
      for (const q of by.values()) dazu(gewerk, art, T, q.o, wo, q.n);
    }
    return { id, dinge, linien, eur: eur + linien.length * 90 };
  }
  // ---------------- the words of the three lines ----------------
  const proz = v => Math.round(v * 100) + ' %';
  function satz(J, g, N) {
    const M = J.monat,
      A = J.antwort[g],
      schl = M.reduce((b, e, m) => (e[g].deckung < M[b][g].deckung ? m : b), 0),
      mo = VSWETTER.NAME[schl];
    if (g === 'strom') {
      if (!N.inseln(['pv', 'dc12', 'dc48', 'ac230']).some(i => i.knoten.some(k => k.w && (k.w.kwh || k.w.wp))))
        return 'Es gibt noch keine Quelle für Strom.';
      if (A.lv === 'gut') return 'Alle Monate gedeckt, auch der dunkelste.';
      return `Am knappsten im ${mo}: ${proz(M[schl].strom.deckung)} von dem, was du brauchst.`;
    }
    if (g === 'wasser') {
      const pumpe = [...N.knoten.values()].some(k => k.art === 'pumpe'),
        trink = M[6].wasser.trinkDeckung,
        warm = M[6].wasser.warmDeckung,
        L_ = [];
      if (!pumpe) return 'Es gibt noch keine Pumpe am Brunnen.';
      if (M[6].wasser.trink > 0 && trink < 0.97) L_.push('genug Trinkwasser');
      if (M[6].wasser.warm > 0 && warm < 0.97) L_.push('warmes Wasser');
      const frost = M[0].wasser.deckung < 0.1 && M[6].wasser.deckung > 0.1;
      if (!L_.length && !frost)
        return A.lv === 'gut'
          ? 'Genug zum Trinken, Waschen und Duschen, das ganze Jahr.'
          : `Am knappsten im ${mo}: ${proz(M[schl].wasser.deckung)}.`;
      return [L_.length ? `Es fehlt ${L_.join(' und ')}.` : '', frost ? 'Bei Frost steht die Pumpe.' : '']
        .filter(Boolean)
        .join(' ');
    }
    const rm = M.reduce((s, e) => s + e.waerme.holzRm, 0),
      holz =
        rm < 0.1
          ? ''
          : ` Holz im Jahr: etwa ${rm < 10 ? String(Math.round(rm * 2) / 2).replace('.', ',') : Math.round(rm)} Raummeter.`;
    if (A.lv === 'gut') return `Der Ofen schafft es.${holz}`;
    if (!rm) return 'Es gibt noch keinen Ofen, wo du wohnst.';
    return `Bei Kälte reicht der Ofen nicht, am knappsten im ${mo}: ${proz(M[schl].waerme.deckung)}.${holz}`;
  }
  return { lage, plan, satz, stand, groesse, preis, wahl, LISTE: L };
})();
if (typeof window !== 'undefined') window.VSSTUFEN = VSSTUFEN;
