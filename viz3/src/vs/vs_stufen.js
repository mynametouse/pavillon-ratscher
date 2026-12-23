// ===================== natur versorgung: the ladder of steps from today to a whole year on one's own (VSSTUFEN, pure) =====================
// Falko, 22.12.2026: „… so dass es wirklich Stufe für Stufe ausgebaut werden kann und eingebaut werden kann in das Bestehende“. Each step says what one can do
// afterwards, why, what it needs before, what stands already, what is bought. Sizes that hang on the use (how many modules carry the darkest month) are worked out
// with the year itself (VSKERN.jahr).
//   VSSTUFEN.lage(N, nutzung)             [{ id, nr, name, dann, warum, vorher: [ids], steht, teil (0 … 1), frei, fuer }] in order; fuer: does this use need it
//        dazu: nice to have, outside the order (nr '+')
//   VSSTUFEN.plan(N, id, nutzung)         what a step still brings: { dinge: [{ typ, o, wo, n }], linien: [{ netz, von, nach }], eur }
//        wo: 'haus' (inside, where people live) · 'sonne' · 'brunnen' · 'garten' (by the house) · 'werkstatt' · 'traufe' (at a roof's edge) · 'wiese' (open lawn) · 'rasen' (free ground all round) · 'bauplatz' (a building's place by the adviser's rules); von, nach: 'haus' | 'werkstatt' | an art
//   VSSTUFEN.satz(J, gewerk, N)           one sentence: what is missing or that it is enough
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { VSKERN } from './vs_kern.js';
import { VSWETTER } from './vs_wetter.js';
import { VSNUTZ } from './vs_nutzung.js';
import { VSWORT } from './vs_waerme_ort.js';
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
      sauna: false,
    };
    for (const k of N.knoten.values()) {
      const w = k.w || {};
      if (k.o && k.o.innen === 'sauna') Q.sauna = true;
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
    // water comes in where a pipe from a pump ends in the building or at something in it
    const heim = N.wohnen && N.wohnen.id,
      innen = id => id === heim || (N.knoten.get(id) || {}).im === heim;
    const an = (netz, id) => N.kanten.some(e => e.netz === netz && (e.von[0] === id || e.nach[0] === id));
    Q.rohr = N.kanten.some(e => e.netz === 'kalt' && innen(e.nach[0]) && !innen(e.von[0]));
    Q.werkstatt = !N.knoten.has('b:werkstatt') || an('ac230', 'b:werkstatt');
    // the other houses one sits in, still without a cable
    Q.ohneKabel = ['b:pavillon', 'b:holzhaus'].filter(id => N.knoten.has(id) && !an('ac230', id));
    return Q;
  }
  const ja = b => (b ? 1 : 0),
    anteil = (...L) => L.reduce((s, v) => s + Math.max(0, Math.min(1, v)), 0) / L.length;
  const winterDa = J => (J ? Math.min(...J.monat.map(e => e.strom.deckung)) / 0.9 : 1); // (a few dark days at which one saves are no reason for another field)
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
      ab: 1, // (five litres for a day fit into a can: a filter for thousands is not worth it)
      da: (Q, G) => anteil(ja(Q.pumpe), Q.filter / G.trink, ja(Q.arten.has('tank'))),
      dinge: (Q, G) => [
        !Q.pumpe && ['wasser', 'pumpe', 'brunnen', 1],
        Q.filter < G.trink && [
          'wasser',
          'filter',
          'haus',
          1,
          { o: { platz: 'haus', stufen: G.ganz ? 'trink' : 'klein' } },
        ],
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
      kraft: G => ({ wp: G.sommer.wp, kwh: G.sommer.kwh }),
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
        !Q.arten.has('dusche') && ['wasser', 'dusche', 'haus', 1, { o: { bauart: 'kabine' } }],
      ],
      linien: Q =>
        Q.arten.has('dusche')
          ? []
          : [
              ['warm', 'boiler', 'dusche'],
              ['kalt', 'tank|haus', 'boiler'],
              ...(Q.arten.has('klaer') ? [['ab', 'dusche', 'klaer']] : []),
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
      dinge: (Q, G) => [
        !Q.arten.has('toilette') && ['wasser', 'toilette', 'garten', 1],
        // (two square metres of reeds a head)
        !Q.arten.has('klaer') && [
          'wasser',
          'klaer',
          'garten',
          1,
          { o: { w: 3, d: Math.max(1.6, Math.ceil(((G.leute * 2.1) / 3) * 10) / 10) } },
        ],
      ],
      linien: Q => (Q.arten.has('klaer') ? [] : [['ab', 'dusche|haus', 'klaer']]),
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
      kraft: (G, Q) => (Q.ac < 2400 ? { wp: Q.wp, kwh: Q.kwh, ac: 2400 } : null),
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
              ['kalt', 'pumpe', 'filter|tank|haus'],
              ['strom', 'haus', 'pumpe'],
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
      da: (Q, G, J) => Math.min(anteil(Q.wp / G.winter.wp, Q.kwh / G.winter.kwh), winterDa(J)),
      kraft: (G, Q) => ({
        wp: Q.wp >= G.winter.wp && Q.kwh >= G.winter.kwh ? Q.wp + 1700 : G.winter.wp,
        kwh: G.winter.kwh,
        steil: true,
      }),
      linien: Q => Q.ohneKabel.map(id => ['ac230', 'speicher', id]), // (the small station runs empty there in the evening while the large store has plenty)
    },
  ];
  // what is nice to have and belongs to no order: the ladder counts to its end without it (Falko: „Rasensprenger, Rasenmäherroboter … aber auch für Sauna“)
  const DAZU = [
    {
      id: 'giessen',
      name: 'Garten gießen',
      dann: 'Regen vom Dach für die Gießkanne, ein Sprenger für den Rasen im Juli.',
      warum:
        'Ein Rasensprenger braucht im Juli so viel Wasser wie zwei Menschen. Regenwasser kostet keinen Strom und ist weich, darum steht der Speicher am Dach. Der Sprenger hängt an der Pumpe, lieber einmal in der Woche lange als jeden Abend kurz. Der Kreis im Plan zeigt, wie weit er reicht.',
      vorher: [],
      ab: 0,
      da: Q => anteil(ja(Q.arten.has('regen')), ja(Q.arten.has('sprenger') || Q.arten.has('tropf'))),
      dinge: Q => [
        !Q.arten.has('regen') && ['wasser', 'regen', 'traufe', 1],
        !Q.arten.has('sprenger') && !Q.arten.has('tropf') && ['wasser', 'sprenger', 'wiese', 1],
      ],
      linien: Q => (Q.arten.has('sprenger') || Q.arten.has('tropf') ? [] : [['kalt', 'pumpe|haus', 'sprenger']]),
    },
    {
      id: 'maeher',
      name: 'Rasen mähen lassen',
      dann: 'Von April bis Oktober kurzer Rasen, ohne Benzin und ohne Lärm.',
      warum:
        'Ein Mähroboter braucht am Tag weniger Strom als einmal Kaffeekochen, und das nur im Sommer, wenn genug da ist. Er soll am Tag fahren: In der Dämmerung sind Igel unterwegs. Eine Ecke, die er auslässt, freut Bienen und Falter.',
      vorher: ['sommer'],
      ab: 1,
      da: Q => ja(Q.arten.has('maehroboter')),
      dinge: Q => [!Q.arten.has('maehroboter') && ['strom', 'maehroboter', 'rasen', 1]],
      linien: Q => (Q.arten.has('maehroboter') ? [] : [['ac230', 'speicher|haus', 'maehroboter']]),
    },
    {
      id: 'sauna',
      name: 'Sauna mit Holzofen',
      dann: 'Am Samstagabend 85 Grad, danach unter die kalte Dusche.',
      warum:
        'Ein elektrischer Saunaofen zieht 6 bis 9 Kilowatt, das schafft hier kein Akku. Der Holzofen macht dieselbe Hitze mit einem Korb Scheite aus der Klinge. Strom braucht die Sauna nur für ein kleines Licht. Vor dem ersten Feuer schaut der Schornsteinfeger.',
      vorher: [],
      ab: 0,
      da: Q => ja(Q.sauna),
      dinge: Q => [!Q.sauna && ['waerme', 'sauna', 'bauplatz', 1, { typ: 'sauna' }]],
    },
  ];
  const ALLE = L.concat(DAZU);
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
        leute: nu.leute,
        // (who lives there gets a second barrier, the UV lamp; for weekends the small filter with its membrane does)
        ganz: nu.wie === 'jahr',
      };
    if (MERK.size > 40) MERK.clear();
    MERK.set(key, G);
    return G;
  }
  function lage(N, nutzung) {
    const nu = VSNUTZ.ok(nutzung),
      Q = stand(N),
      G = groesse(N, nu),
      out = ALLE.map((s, i) => {
        const teil = s.da(Q, G, N.J);
        return {
          id: s.id,
          nr: i < L.length ? i + 1 : '+',
          dazu: i >= L.length,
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
  // do a field and a store go together? Asked of the trade itself (VSTROM.pruefe over the two and their line): 0 good, 1 with a remark, 2 not
  const PAAR = new Map();
  function paar(M, mo, S, so) {
    const key = M.id + JSON.stringify(mo) + S.id + JSON.stringify(so);
    if (PAAR.has(key)) return PAAR.get(key);
    const items = [
        { id: 1, typ: M.id, x: 0, y: 0, az: 270, o: mo },
        { id: 2, typ: S.id, x: 9, y: 0, az: 270, o: so },
        {
          id: 3,
          typ: 'leitung',
          x: 4,
          y: 0,
          az: 90,
          o: {
            netz: 'pv',
            von: [1, 'pv'],
            nach: [2, 'pv'],
            q: 10,
            f: {
              p: [
                [-4, 0],
                [4, 0],
              ],
              b: 0.1,
            },
          },
        },
      ],
      foot = [
        [7, -2],
        [11, -2],
        [11, 2],
        [7, 2],
      ];
    let lv = 0;
    try {
      const n = VSKERN.netz(
        items,
        { buildings: [{ key: 'haus', name: 'Haus', h: 3, foot }] },
        { heute: { module: 0, akku: 0, pumpe: 'keine', filter: false, ofen: false } }
      );
      for (const w of VSKERN.pruefe(n))
        if ((w.wo === 1 || w.wo === 2) && (w.lv === 2 || /Eingang|Regler|Volt|Ampere|Reihe/.test(w.text)))
          lv = Math.max(lv, w.lv);
    } catch (e) {
      lv = 0;
    }
    PAAR.set(key, lv);
    return lv;
  }
  // K: { wp, kwh, ac?, steil? } what shall stand in the end → devices and lines. Every store has its own input for modules: more light than one can take asks for
  // a second store. What stands already grows (another size of the same type) before anything new comes
  function kraftwerk(N, Q, K) {
    const S = wahl('strom', 'speicher', { ziel: 1 }),
      M = wahl('strom', 'modul', { ziel: 1 }),
      dinge = [],
      linien = [];
    if (!S || !M) return { dinge, linien };
    const VS = varianten(S, 'kwh').map(q => ({ o: q.o, w: werte(S, q.o) })),
      VM = varianten(M, 'wp'),
      fest = [...N.knoten.values()].filter(
        k => k.art === 'speicher' && k.gewerk === 'strom' && typeof k.id === 'number'
      ),
      mw =
        K.steil && M.vs.zahl && M.vs.zahl.neig && !(M.wahl || []).some(w => w.k === 'winkel')
          ? { neig: Math.min(65, M.vs.zahl.neig[1]) }
          : {};
    // the stores: what each carries of modules now
    const L = fest.map(k => ({
      id: k.id,
      typ: k.typ,
      o: k.it.o,
      w: k.w,
      wp: N.kanten
        .filter(e => e.netz === 'pv' && e.nach[0] === k.id)
        .reduce((s, e) => s + ((N.knoten.get(e.von[0]) || { w: {} }).w.wp || 0), 0),
    }));
    let wp = Math.max(0, K.wp - Q.wp),
      kwh = Math.max(0, K.kwh - Q.kwh);
    const platz = l => Math.max(0, (l.w.pv || 0) - l.wp),
      frei = () => L.reduce((s, l) => s + platz(l), 0);
    // the smallest size that takes so much light, so much store and so strong a machine
    const passend = (pv, kw, ac) =>
      VS.find(v => (v.w.pv || 0) >= pv * 0.97 && v.w.kwh >= kw * 0.97 && (v.w.ac || 0) >= ac) || VS[VS.length - 1];
    function groesser(l, v) {
      kwh -= v.w.kwh - l.w.kwh;
      if (l.neu) l.d.o = v.o;
      else
        dinge.push({
          gewerk: 'strom',
          art: 'speicher',
          typ: S.id,
          name: S.name + ' größer',
          o: v.o,
          von: l.o,
          wo: 'haus',
          n: 1,
          aendern: l.id,
        });
      Object.assign(l, { w: v.w, o: Object.assign({}, l.o, v.o) });
    }
    function neuer(v) {
      const d = { gewerk: 'strom', art: 'speicher', typ: S.id, name: S.name, o: v.o, wo: 'haus', n: 1 };
      kwh -= v.w.kwh;
      dinge.push(d);
      L.push({ neu: true, d, typ: S.id, o: v.o, w: v.w, wp: 0 });
    }
    if (K.ac && !L.some(l => l.w.ac >= K.ac)) {
      const v = passend(0, 0, K.ac);
      if (L[0] && L[0].typ === S.id) groesser(L[0], v);
      else neuer(v);
    }
    if (kwh > K.kwh * 0.03)
      for (const l of L) {
        if (kwh <= 0 || l.typ !== S.id) continue;
        const v = passend(l.w.pv || 0, l.w.kwh + kwh, l.w.ac || 0);
        if (v.w.kwh > l.w.kwh + 0.1) groesser(l, v);
      }
    // (two stores at most: each takes its own share day and night)
    for (let i = 0; i < 4 && L.length < 2 && (frei() < wp * 0.9 || kwh > K.kwh * 0.03); i++)
      neuer(passend(Math.max(0, Math.min(wp - frei(), VS[VS.length - 1].w.pv || 0)), kwh, 0));
    // the fields: on every store as much as it takes, in the size that suits its input
    for (const l of L)
      while (wp > K.wp * 0.03 && platz(l) > 150 && dinge.length < 14) {
        const pp = q => paar(M, Object.assign({}, q.o, mw), { id: l.typ }, l.o),
          C = VM.filter(q => q.v > 0 && q.v <= platz(l) * 1.03 && pp(q) < 2),
          gut = C.filter(q => pp(q) === 0),
          W = gut.length ? gut : C,
          q = W.find(e => e.v >= wp * 0.97) || W[W.length - 1];
        if (!q) break;
        const d = {
          gewerk: 'strom',
          art: 'modul',
          typ: M.id,
          name: M.name,
          o: Object.assign({}, q.o, mw),
          wo: 'sonne',
          n: 1,
        };
        dinge.push(d);
        linien.push({ netz: 'pv', von: d, nach: l.neu ? l.d : l.id });
        l.wp += q.v;
        wp -= q.v;
      }
    return { dinge, linien };
  }
  // v25-praxis: a line costs what its kind and its length cost, not 90 € each: the way between two things that stand, else a usual length
  const WEIT = { pv: 8, ac230: 20, strom: 6, kalt: 15, trink: 15, warm: 5, heiz: 4, ab: 8, regen: 6, rauch: 4 };
  function leitung(N, q) {
    const [a, b] = [q.von, q.nach].map(e => N.knoten.get(e)),
      weit = a && b ? Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) * 1.2 : WEIT[q.netz] || 2;
    return preis('leitung', { netz: q.netz, f: { p: [[0, 0], [Math.max(1, Math.round(weit)), 0]] } }); // prettier-ignore
  }
  function plan(N, id, nutzung) {
    const s = ALLE.find(q => q.id === id);
    if (!s) return null;
    const Q = stand(N),
      G = groesse(N, nutzung),
      dinge = [],
      linien = (s.linien ? s.linien(Q, G) : []).map(([netz, von, nach]) => ({ netz, von, nach }));
    let eur = 0;
    const dazu = (gewerk, art, T, o, wo, n) => {
      dinge.push({ gewerk, art, typ: T.id, name: T.name, o, wo, n });
      // (heat: the length of a chimney and the walls to insulate follow from the building it goes into)
      const it = { id: 1, typ: T.id, o: Object.assign({}, o), x: 0, y: 0, az: 0 };
      if (gewerk === 'waerme' && wo === 'haus' && N.wohnen) {
        [it.x, it.y] = N.wohnen.p;
        VSWORT.passe([it], N.site);
      }
      eur += n * preis(T.id, it.o);
    };
    for (const e of (s.dinge ? s.dinge(Q, G) : []).filter(Boolean)) {
      const [gewerk, art, wo, n, x = {}] = e,
        T = x.typ ? GBKAT.typ(x.typ) : wahl(gewerk, art, x),
        feld = art === 'speicher' ? 'kwh' : art === 'modul' ? 'wp' : '';
      if (!T) continue;
      const o = {};
      for (const [k, v] of Object.entries(x.o || {}))
        if (typeof v === 'number' || (T.wahl || []).some(w => w.k === k && w.opt.some(q => q.id === v))) o[k] = v;
      if (x.steil && T.vs.zahl && T.vs.zahl.neig && !(T.wahl || []).some(w => w.k === 'winkel'))
        o.neig = Math.min(65, T.vs.zahl.neig[1]);
      if (!feld || !x.ziel) {
        dazu(gewerk, art, T, o, wo, n || 1);
        continue;
      }
      const by = new Map();
      for (const q of stueckeln(T, feld, x.ziel)) {
        const key = JSON.stringify(q.o);
        by.set(key, { o: Object.assign({}, o, q.o), n: ((by.get(key) || {}).n || 0) + 1 });
      }
      for (const q of by.values()) dazu(gewerk, art, T, q.o, wo, q.n);
    }
    // power: modules, stores and which field hangs on which store
    const K = s.kraft && s.kraft(G, Q);
    if (K) {
      const R = kraftwerk(N, Q, K);
      for (const d of R.dinge) {
        dinge.push(d);
        eur += d.aendern
          ? Math.max(0, preis(d.typ, Object.assign({}, d.von, d.o)) - preis(d.typ, d.von))
          : preis(d.typ, d.o);
      }
      linien.unshift(...R.linien);
    }
    return { id, dinge, linien, eur: linien.reduce((e, q) => e + leitung(N, q), eur) };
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
      if (A.lv === 'gut')
        return A.knapp.length
          ? `Im ${mo} sind es ${proz(M[schl].strom.deckung)}: An ein paar trüben Tagen heißt es sparen.`
          : 'Alle Monate gedeckt, auch der dunkelste.';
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
  return { lage, plan, satz, stand, groesse, preis, wahl, LISTE: ALLE };
})();
if (typeof window !== 'undefined') window.VSSTUFEN = VSSTUFEN;
