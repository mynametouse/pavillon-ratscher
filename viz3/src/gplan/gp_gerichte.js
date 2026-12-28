// ===================== natur-korb 2: what can be cooked from just what lies in the basket (GPGERICHTE, pure) =====================
// Falko, 24.12.2026: „… wenn ich damit in der küche etwas schönes kochen könnte“. A kitchen has bread, butter, quark, eggs, flour, oil, salt and sugar; the rest comes
// from the basket. A handful of chives is enough for something: nothing is asked for that is not there. At most three dishes, the best first, no two of a kind.
//   GPGERICHTE.vorschlaege(korb, { ofen, h, tag }, n = 3)   → [{ id, art, name, g, nimmt: [[kind, kg]], schritte, min, warm }]
//      korb: [{ s, kg }] (GPERNTE.korb), ofen: the kitchen has one, h: the hour of the day
//      g: the dish as it is drawn and stored { art, name, S, K, c, d, st, k … } (gp_teller_form.js), schritte: one sentence for each step of the cooking
//   GPGERICHTE.nimm(korb, v)     takes it out of the basket          .rein(g)   a stored dish, cleaned (null: it is none)
// What must not be eaten raw is never offered raw (beans, elder, rowan, potatoes). Amounts and times are kitchen experience, for two.
import { GPERNTE as E } from './gp_ernte.js';
export const GPGERICHTE = (() => {
  const { min, max, round, floor } = Math,
    S = E.SORTEN,
    D = E.DATEN,
    own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  // the herbs one eats, those one cooks with, those that are only for tea or the vase
  const KRAUT = [
      'schnittlauch',
      'petersilie',
      'baerlauch',
      'dill',
      'winterheckenzwiebel',
      'kapuzinerkresse',
      'thymian',
      'rosmarin',
      'salbei',
      'liebstoeckel',
      'pimpinelle',
      'knoblauchsrauke',
      'giersch',
      'etagenzwiebel',
      'minze',
      'gundermann',
      'basilikum', // V56: this one and what follows „V56“: the kinds that came with the general planner's plants
      'oregano',
    ],
    AUFSBROT = [
      'schnittlauch',
      'baerlauch',
      'petersilie',
      'winterheckenzwiebel',
      'dill',
      'kapuzinerkresse',
      'pimpinelle',
      'knoblauchsrauke',
      'giersch',
      'thymian',
      'etagenzwiebel',
      'liebstoeckel',
      'gundermann',
      'knoblauch',
      'rosmarin',
      'salbei',
      'basilikum',
      'oregano',
    ],
    BEEREN = [
      'erdbeere',
      'walderdbeere',
      'himbeere',
      'heidelbeere',
      'brombeere',
      'maibeere',
      'johannisbeere',
      'johannisbeere-schwarz',
      'goldjohannisbeere',
      'jostabeere',
      'stachelbeere',
      'felsenbirne',
      'maulbeere',
      'goumi',
      'kiwibeere',
      'trauben',
      'aronia',
    ],
    KERN = ['apfel', 'birne', 'quitte'],
    STEIN = ['zwetsche', 'kirsche', 'sauerkirsche', 'aprikose', 'pfirsich', 'nektarine', 'mirabelle', 'reneklode', 'blutpflaume'], // prettier-ignore
    KNACKIG = ['tomate', 'moehre', 'zwiebel', 'zucchini', 'erbse', 'kohl', 'apfel', 'gurke', 'paprika', 'radieschen', 'kohlrabi'], // prettier-ignore
    BLATT = ['salat', 'mangold', 'sauerampfer', 'guter-heinrich', 'spinat'],
    TOPF = [
      'kuerbis',
      'tomate',
      'kartoffel',
      'moehre',
      'lauch',
      'zucchini',
      'kohl',
      'bohne',
      'erbse',
      'zwiebel',
      'mangold',
      'gruenkohl',
      'pastinake',
      'topinambur',
      'dicke-bohne',
      'feuerbohne',
      'ewiger-kohl',
      'guter-heinrich',
      'brennnessel',
      'sauerampfer',
      'baerlauch',
      'knoblauch',
      'kohlrabi',
      'spinat',
      'paprika',
      'rote-bete',
    ],
    PFANNE = [
      'zucchini',
      'tomate',
      'bohne',
      'moehre',
      'zwiebel',
      'mangold',
      'kohl',
      'lauch',
      'gruenkohl',
      'kuerbis',
      'erbse',
      'pastinake',
      'knoblauch',
      'guter-heinrich',
      'topinambur',
      'paprika',
      'spinat',
      'kohlrabi',
    ],
    BLECH = [
      'kuerbis',
      'kartoffel',
      'moehre',
      'zucchini',
      'tomate',
      'zwiebel',
      'pastinake',
      'topinambur',
      'lauch',
      'knoblauch',
      'paprika',
      'rote-bete',
      'kohlrabi',
    ],
    KUCHEN = [
      'apfel',
      'zwetsche',
      'kirsche',
      'sauerkirsche',
      'birne',
      'aprikose',
      'mirabelle',
      'rhabarber',
      'johannisbeere',
      'stachelbeere',
      'heidelbeere',
      'brombeere',
      'himbeere',
      'reneklode',
      'pfirsich',
      'nektarine',
      'quitte',
      'erdbeere',
      'blutpflaume',
      'feige',
    ],
    NASCHEN = [
      'walnuss',
      'haselnuss',
      'apfel',
      'birne',
      'trauben',
      'kirsche',
      'zwetsche',
      'mirabelle',
      'reneklode',
      'aprikose',
      'pfirsich',
      'nektarine',
      'erdbeere',
      'himbeere',
      'tomate',
      'moehre',
      'erbse',
      'kiwibeere',
      'heidelbeere',
      'brombeere',
      'feige',
      'blutpflaume',
      'gurke',
      'paprika',
      'radieschen',
      'kohlrabi',
    ];
  // soups by what is most in them: colour, darker, the pieces that show, its name (none: „…suppe“ of the kind)
  const SUPPE = {
    kuerbis: ['#e08a24', '#b8640f', 'Kürbissuppe'],
    tomate: ['#c23a1c', '#9a2412', 'Tomatensuppe'],
    kartoffel: ['#d9b661', '#b08a3a', 'Kartoffelsuppe'],
    moehre: ['#dd7f2a', '#b55c14', 'Möhrensuppe'],
    lauch: ['#c3c98a', '#8fa35a', 'Lauchsuppe'],
    zucchini: ['#a9b566', '#7f9040', 'Zucchinisuppe'],
    kohl: ['#c9c690', '#9ba564', 'Kohlsuppe'],
    bohne: ['#a3ab5c', '#6f8238', 'Bohnensuppe'],
    erbse: ['#8fb352', '#6a8f34', 'Erbsensuppe'],
    'dicke-bohne': ['#a9b56a', '#7d8c44', 'Bohnensuppe'],
    feuerbohne: ['#8a4a3a', '#5e2c22', 'Bohnensuppe'],
    zwiebel: ['#c79a4a', '#94682a', 'Zwiebelsuppe'],
    knoblauch: ['#e0d2a2', '#b89f62', 'Knoblauchsuppe'],
    mangold: ['#7f9a4a', '#557a2c', 'Mangoldsuppe'],
    gruenkohl: ['#6f8a4a', '#48662c', 'Grünkohlsuppe'],
    'ewiger-kohl': ['#6f8a4a', '#48662c', 'Kohlsuppe'],
    pastinake: ['#e3d3a0', '#bca766', 'Pastinakensuppe'],
    topinambur: ['#dccfa6', '#b3a06c', 'Topinambursuppe'],
    'guter-heinrich': ['#6f9440', '#4a6f28', 'Kräutersuppe'],
    sauerampfer: ['#8fa84a', '#66802c', 'Sauerampfersuppe'],
    brennnessel: ['#5c8a34', '#3c6620', 'Brennnesselsuppe'],
    baerlauch: ['#86ad4c', '#5c8630', 'Bärlauchsuppe'],
    kohlrabi: ['#dcdfb4', '#aeb47c', 'Kohlrabisuppe'],
    spinat: ['#5f8a3a', '#3c6424', 'Spinatsuppe'],
    paprika: ['#c8431e', '#962c10', 'Paprikasuppe'],
    'rote-bete': ['#8e1c40', '#5e102a', 'Rote-Bete-Suppe'],
  };
  const STUECK = {
    kuerbis: '#e89a30',
    tomate: '#cf3a1c',
    kartoffel: '#e5c46c',
    moehre: '#dd7420',
    lauch: '#a9c06a',
    zucchini: '#9db35a',
    kohl: '#b9c98e',
    bohne: '#5f8f36',
    erbse: '#79ad48',
    zwiebel: '#e9dcb6',
    mangold: '#3f6a30',
    gruenkohl: '#3c5f3c',
    pastinake: '#efe2b8',
    'dicke-bohne': '#8fb35c',
    feuerbohne: '#7a2a4a',
    topinambur: '#efe6cc',
    kohlrabi: '#e4eac4',
    spinat: '#3f7a30',
    paprika: '#c8321c',
    'rote-bete': '#8a1638',
  };
  const kurz = s => (D.MUS[s] ? D.MUS[s][2] : S[s].n);
  // „Erdbeerquark“, „Zwetschenkuchen“; two words where the fruit has no short form
  const mit = (s, w) => {
    const k =
      { sauerkirsche: 'Sauerkirsch', 'johannisbeere-schwarz': 'Johannisbeer', maibeere: 'Maibeer', trauben: 'Trauben' }[
        s
      ] || kurz(s);
    return k + (/s$/.test(k) ? '-' + w[0].toUpperCase() + w.slice(1) : w);
  };
  // „mit Äpfeln“, „mit Kirschen“
  const dativ = s =>
    S[s].bund ||
    /[nsd]$/.test(S[s].n) ||
    ['kohl', 'mangold', 'salat', 'lauch', 'gruenkohl', 'spinat', 'paprika', 'kohlrabi', 'rote-bete'].includes(s)
      ? S[s].n
      : S[s].n + 'n';
  const reihe = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  const namen = L => reihe(L.map(s => S[s].n));
  // („Mangoldsalat“, „Guter-Heinrich-Salat“)
  const salatAus = n => (/ /.test(n) ? n.replace(/ /g, '-') + '-Salat' : n + 'salat');
  // ---------------- the dishes: from the basket to a proposal, or null ----------------
  function vorschlaege(korb, o = {}, n = 3) {
    const K = new Map((korb || []).filter(q => own(S, q.s) && q.kg > 0.003).map(q => [q.s, q.kg])),
      da = (L, kg = 0.012) => L.filter(s => (K.get(s) || 0) >= kg).sort((a, b) => gewogen(b, L) - gewogen(a, L)),
      gewogen = (s, L) => min(0.6, K.get(s)) - L.indexOf(s) * 0.002,
      summe = L => L.reduce((a, s) => a + (K.get(s) || 0), 0),
      bund = s => [s, S[s].bund ? min(K.get(s), S[s].g / 1000) : min(K.get(s), 0.04)],
      nimm = (s, kg) => [s, round(min(K.get(s), kg) * 1000) / 1000],
      h = o.h ?? 12,
      ofen = o.ofen !== false,
      kn = floor((o.tag || 1) % 7),
      kr = da(KRAUT),
      OUT = [];
    // punkte: how good it is just now – what uses more of the basket, and suits the hour, comes first
    const dazu = (punkte, art, name, q) => {
      const L = q.nimmt.filter(([, kg]) => kg > 0);
      if (!L.length) return;
      const g = Object.assign({ art, name, S: q.S || [], K: q.K || [], k: kn }, q.g || {});
      OUT.push({
        id: art + ':' + ((q.S || [])[0] || (q.K || [])[0] || ''),
        art,
        name,
        g,
        nimmt: L,
        schritte: q.schritte,
        min: q.min || 5,
        warm: !!q.warm,
        wort: q.wort,
        punkte:
          punkte +
          min(
            1.2,
            L.reduce((a, [, kg]) => a + kg, 0)
          ) +
          0.32 * L.length,
      });
    };
    const mittag = h >= 11 && h < 15 ? 0.5 : h >= 17 ? 0.6 : 0,
      frueh = h < 11 ? 0.8 : 0,
      kaffee = h >= 14 && h < 18 ? 0.7 : 0;
    // ---- soup: anything that belongs in a pot, named after what is most in it ----
    {
      const L = da(TOPF, 0.03),
        kg = summe(L);
      if (L.length && kg >= (L[0] === 'baerlauch' || L[0] === 'brennnessel' ? 0.045 : 0.2)) {
        const T = L.filter(s => !S[s].bund || s === L[0]).slice(0, 5),
          bunt = T.length >= 4 && (K.get(T[0]) || 0) < kg * 0.55,
          F = SUPPE[T[0]] || SUPPE.kartoffel,
          k = kr.filter(s => !T.includes(s) && s !== 'minze').slice(0, 2);
        dazu(2.6 + mittag, bunt ? 'eintopf' : 'suppe', bunt ? 'Gemüseeintopf' : F[2], {
          S: T,
          K: k,
          warm: true,
          min: 25,
          g: {
            c: bunt ? '#b98f48' : F[0],
            d: bunt ? '#8d6a30' : F[1],
            st: (bunt || T[0] === 'tomate' ? T : T.slice(1))
              .map(s => STUECK[s])
              .filter(Boolean)
              .slice(0, 4),
          },
          nimmt: [...T.map((s, i) => nimm(s, i ? 0.25 : 0.6)), ...k.map(bund)],
          schritte: [
            `${namen(T.slice(0, 3))} waschen.`,
            'In kleine Stücke schneiden.',
            'In Butter andünsten, Wasser dazu, leise köcheln.',
            k.length ? `${S[k[0]].n} erst ganz zum Schluss.` : 'Ein Löffel Sahne obendrauf.',
          ],
          wort: 'Heiß, mit einer Scheibe Brot.',
        });
      }
    }
    // ---- pan ----
    {
      const L = da(PFANNE, 0.03),
        kg = summe(L),
        ka = K.get('kartoffel') || 0;
      if (ka >= 0.12) {
        const z = da(['zwiebel', 'lauch', 'zucchini', 'tomate'], 0.03).slice(0, 2),
          k = kr
            .filter(s => ['rosmarin', 'thymian', 'schnittlauch', 'petersilie', 'salbei', 'liebstoeckel'].includes(s))
            .slice(0, 2);
        dazu(2.25 + mittag, 'pfanne', 'Bratkartoffeln', {
          S: ['kartoffel', 'kartoffel', ...z],
          K: k,
          warm: true,
          min: 20,
          g: { braun: 0.72 },
          nimmt: [nimm('kartoffel', 0.5), ...z.map(s => nimm(s, 0.12)), ...k.map(bund)],
          schritte: [
            'Kartoffeln waschen.',
            'In dünne Scheiben schneiden.',
            'In heißem Fett liegen lassen, dann erst wenden.',
            k.length ? `${S[k[0]].n} in den letzten Minuten dazu.` : 'Zum Schluss salzen.',
          ],
          wort: 'Außen knusprig, innen weich.',
        });
      }
      if (L.length && kg >= 0.1 && !(L.length === 1 && ['zwiebel', 'knoblauch', 'tomate'].includes(L[0]))) {
        const T = L.slice(0, 5),
          k = kr.filter(s => s !== 'minze').slice(0, 2),
          name =
            T.length > 1
              ? 'Gemüsepfanne'
              : {
                  zucchini: 'Gebratene Zucchini',
                  bohne: 'Butterbohnen',
                  mangold: 'Mangold aus der Pfanne',
                  kohl: 'Gebratener Kohl',
                  moehre: 'Buttermöhren',
                  erbse: 'Buttererbsen',
                  lauch: 'Gebratener Lauch',
                  kuerbis: 'Gebratener Kürbis',
                  gruenkohl: 'Grünkohl aus der Pfanne',
                  paprika: 'Gebratene Paprika',
                  spinat: 'Blattspinat',
                  kohlrabi: 'Butterkohlrabi',
                }[T[0]] || S[T[0]].n + ' aus der Pfanne';
        dazu(2.3 + mittag, 'pfanne', name, {
          S: T,
          K: k,
          warm: true,
          min: 14,
          nimmt: [...T.map(s => nimm(s, 0.28)), ...k.map(bund)],
          schritte: [
            `${namen(T.slice(0, 3))} waschen.`,
            // (V56: leaves and peppers are not sliced)
            ['mangold', 'spinat', 'gruenkohl', 'guter-heinrich'].includes(T[0])
              ? 'Grob schneiden.'
              : T[0] === 'paprika'
                ? 'Entkernen und in Streifen schneiden.'
                : 'In Scheiben schneiden.',
            'Öl heiß werden lassen, unter Wenden braten.',
            k.length ? `${S[k[0]].n} darüber, dann salzen.` : 'Erst am Ende salzen.',
          ],
          wort: 'Aus dem eigenen Beet schmeckt es eben anders.',
        });
      }
    }
    // ---- oven ----
    if (ofen) {
      const L = da(BLECH, 0.05);
      if (L.length >= 2 && summe(L) >= 0.35) {
        const T = L.slice(0, 5),
          k = kr.filter(s => ['rosmarin', 'thymian', 'salbei', 'petersilie', 'schnittlauch'].includes(s)).slice(0, 2);
        dazu(2.75 + mittag, 'ofen', 'Ofengemüse', {
          S: T,
          K: k,
          warm: true,
          min: 40,
          g: { braun: 0.4, quark: true },
          nimmt: [...T.map(s => nimm(s, 0.35)), ...k.map(bund)],
          schritte: [
            `${namen(T.slice(0, 3))} waschen.`,
            'In Spalten und Scheiben schneiden.',
            'Mit Öl und Salz in den Ofen, 200 Grad.',
            'Mit einem Löffel Quark auf den Teller.',
          ],
          wort: 'Süß vom Ofen, mit Quark dazu.',
        });
      }
    }
    // ---- chestnuts: roasted, never raw ----
    if ((K.get('esskastanie') || 0) >= 0.08)
      dazu(2.1 + (h >= 15 ? 0.4 : 0), ofen ? 'ofen' : 'pfanne', 'Geröstete Esskastanien', {
        S: ['esskastanie'],
        warm: true,
        min: 25,
        nimmt: [nimm('esskastanie', 0.3)],
        schritte: [
          'Esskastanien waschen.',
          'Jede kreuzweise einschneiden, sonst platzt sie.',
          ofen ? 'Zwanzig Minuten in den Ofen, 200 Grad.' : 'In der trockenen Pfanne rösten, oft wenden.',
          'Heiß aus der Schale brechen.',
        ],
        wort: 'Süß und mehlig, wie auf dem Weihnachtsmarkt.',
      });
    // ---- cake: from the oven, or as a pancake where there is none ----
    {
      const L = da(KUCHEN, 0.1),
        gross = L.filter(s => (K.get(s) || 0) >= (KERN.includes(s) ? 0.45 : 0.3));
      if (ofen && gross.length) {
        const s = gross.sort((a, b) => KUCHEN.indexOf(a) - KUCHEN.indexOf(b))[0];
        dazu(2.5 + kaffee, 'kuchen', mit(s, 'kuchen'), {
          S: [s],
          warm: true,
          min: 45,
          nimmt: [nimm(s, 0.8)],
          schritte: [
            `${S[s].n} waschen.`,
            KERN.includes(s)
              ? 'Vierteln, entkernen, in Spalten schneiden.'
              : STEIN.includes(s)
                ? 'Halbieren und entsteinen.'
                : 'Putzen und gut abtropfen lassen.',
            'Auf den Teig legen, 45 Minuten in den Ofen.',
            'Puderzucker darüber.',
          ],
          wort: 'Lauwarm ist er am besten.',
        });
      }
      const p = L.filter(s => s !== 'rhabarber' && s !== 'quitte')[0];
      if (p)
        dazu(
          1.9 + (ofen ? 0 : 0.5) + frueh + kaffee * 0.5,
          'pfannkuchen',
          'Pfannkuchen mit ' + (S[p].n.startsWith('Schwarze') ? 'Johannisbeeren' : dativ(p)),
          {
            S: [p],
            warm: true,
            min: 12,
            nimmt: [nimm(p, 0.25)],
            schritte: [
              `${S[p].n} waschen.`,
              KERN.includes(p)
                ? 'In dünne Spalten schneiden.'
                : STEIN.includes(p)
                  ? 'Halbieren und entsteinen.' // V56: no stone in the batter, none in the pot
                  : p === 'feige'
                    ? 'Vierteln.'
                    : 'Putzen.',
              'Teig in die Pfanne, Obst darauf, einmal wenden.',
              'Puderzucker darüber.',
            ],
            wort: 'Noch warm, mit Puderzucker.',
          }
        );
    }
    // ---- cold: quark with berries, salad, bread ----
    {
      const L = da(BEEREN, 0.03);
      if (L.length) {
        const s = L[0],
          z = L.slice(1, 3);
        dazu(2.35 + frueh + kaffee * 0.6, 'quark', z.length ? 'Beerenquark' : mit(s, 'quark'), {
          S: [s, ...z],
          K: kr.includes('minze') ? ['minze'] : [],
          min: 5,
          g: { c: (D.MUS[s] || ['#a8203a'])[0] },
          nimmt: [nimm(s, 0.2), ...z.map(q => nimm(q, 0.08))],
          schritte: [
            `${S[s].n} kurz abspülen.`,
            'Putzen, ein paar zerdrücken.',
            'Quark mit etwas Milch und Honig glatt rühren.',
            'Die schönsten obendrauf.',
          ],
          wort: 'Kühl und süß.',
        });
      }
      const st = da([...STEIN, 'apfel', 'birne', 'feige'], 0.04)[0];
      if (st && !L.length)
        dazu(1.75 + frueh, 'quark', mit(st, 'quark'), {
          S: [st],
          min: 6,
          g: { c: (D.MUS[st] || ['#c9902e'])[0] },
          nimmt: [nimm(st, 0.2)],
          schritte: [
            `${S[st].n} waschen.`,
            'Klein schneiden.',
            'Quark mit etwas Milch und Honig glatt rühren.',
            'Das Obst obendrauf.',
          ],
          wort: 'Kühl und süß.',
        });
    }
    {
      const B = da(BLATT, 0.05),
        A = da(KNACKIG, 0.04),
        k = kr.filter(s => !['rosmarin', 'thymian', 'salbei', 'liebstoeckel'].includes(s)).slice(0, 3),
        to = K.get('tomate') || 0;
      if (B.length) {
        const T = [B[0], ...B.slice(1, 2), ...A.filter(s => s !== 'apfel').slice(0, 3)];
        dazu(
          2.45 + mittag * 0.7,
          'salat',
          T.length > 2 || k.length ? 'Gartensalat' : B[0] === 'salat' ? 'Grüner Salat' : salatAus(S[B[0]].n),
          {
            S: T,
            K: k,
            min: 8,
            nimmt: [...T.map((s, i) => nimm(s, i ? 0.15 : 0.35)), ...k.map(bund)],
            schritte: [
              `${namen(T.slice(0, 3))} waschen, gut abtropfen lassen.`,
              'Klein zupfen und schneiden.',
              'Öl, Essig, Salz und ein Löffel Honig.',
              'Vorsichtig wenden.',
            ],
            wort: 'Frischer geht es nicht.',
          }
        );
      } else if (to >= 0.25) {
        const T = ['tomate', ...A.filter(s => s === 'zwiebel')];
        dazu(2.3 + mittag * 0.7, 'salat', 'Tomatensalat', {
          S: T,
          K: k.length ? k : kr.slice(0, 1),
          min: 8,
          nimmt: [nimm('tomate', 0.4), ...T.slice(1).map(s => nimm(s, 0.08)), ...k.map(bund)],
          schritte: [
            'Tomaten waschen.',
            'In Spalten schneiden, den Strunk weg.',
            'Öl, Essig, Salz und eine Prise Zucker.',
            'Kurz ziehen lassen, dann wenden.',
          ],
          wort: 'Noch warm von der Sonne.',
        });
      } else if ((K.get('moehre') || 0) >= 0.15) {
        const T = ['moehre', ...(K.has('apfel') ? ['apfel'] : [])];
        dazu(2.0 + mittag * 0.6, 'salat', T.length > 1 ? 'Möhrensalat mit Apfel' : 'Möhrensalat', {
          S: T,
          K: k,
          min: 8,
          nimmt: [nimm('moehre', 0.3), ...(T.length > 1 ? [nimm('apfel', 0.16)] : []), ...k.map(bund)],
          schritte: [
            'Möhren waschen.',
            'In feine Scheiben schneiden.',
            'Zitrone, Öl, etwas Honig und Salz.',
            'Wenden und kurz stehen lassen.',
          ],
          wort: 'Knackig und süß.',
        });
      } else if ((K.get('gurke') || 0) >= 0.15) {
        const T = ['gurke', ...A.filter(s => ['radieschen', 'zwiebel'].includes(s)).slice(0, 1)];
        dazu(2.2 + mittag * 0.7, 'salat', 'Gurkensalat', {
          S: T,
          K: k,
          min: 6,
          nimmt: [nimm('gurke', 0.35), ...T.slice(1).map(s => nimm(s, 0.08)), ...k.map(bund)],
          schritte: [
            'Gurke waschen.',
            'In feine Scheiben schneiden, leicht salzen.',
            'Quark mit etwas Milch, Essig und Pfeffer glatt rühren.',
            'Darübergeben und wenden.',
          ],
          wort: 'Kühl und frisch.',
        });
      }
    }
    // ---- potatoes in their skins with herb quark ----
    if ((K.get('kartoffel') || 0) >= 0.3 && da(AUFSBROT).length) {
      const k = da(AUFSBROT).slice(0, 2);
      dazu(2.2 + mittag, 'pell', 'Pellkartoffeln mit Kräuterquark', {
        S: ['kartoffel'],
        K: k,
        warm: true,
        min: 25,
        nimmt: [nimm('kartoffel', 0.6), ...k.map(bund)],
        schritte: [
          'Kartoffeln abbürsten.',
          `${S[k[0]].n} fein schneiden.`,
          'Mit der Schale in Salzwasser kochen.',
          'Quark mit Kräutern und Salz dazu.',
        ],
        wort: 'Mehr braucht es nicht.',
      });
    }
    {
      const k = da(AUFSBROT, 0.008).slice(0, 2),
        to = (K.get('tomate') || 0) >= 0.06;
      if (to)
        dazu(1.75 + frueh, 'brot', 'Tomatenbrot', {
          S: ['tomate'],
          K: k,
          min: 4,
          nimmt: [nimm('tomate', 0.15), ...k.slice(0, 1).map(bund)],
          schritte: [
            'Tomaten waschen.',
            'In Scheiben schneiden.',
            'Butter aufs Brot, Tomaten darauf.',
            'Salz, und fertig.',
          ],
          wort: 'Das beste Brot im Sommer.',
        });
      else if ((K.get('radieschen') || 0) >= 0.04)
        dazu(1.75 + frueh, 'brot', 'Radieschenbrot', {
          S: ['radieschen'],
          K: k,
          min: 4,
          nimmt: [nimm('radieschen', 0.07), ...k.slice(0, 1).map(bund)],
          schritte: [
            'Radieschen waschen.',
            'In feine Scheiben schneiden.',
            'Butter aufs Brot, Radieschen darauf.',
            'Salz, und fertig.',
          ],
          wort: 'Scharf und knackig.',
        });
      if (k.length)
        dazu(
          1.7 + frueh,
          'brot',
          k.length === 1 && k[0] === 'schnittlauch'
            ? 'Schnittlauchbrot'
            : k[0] === 'knoblauch'
              ? 'Knoblauchbrot'
              : k[0] === 'baerlauch'
                ? 'Bärlauchbutter-Brot'
                : 'Kräuterbutter-Brot',
          {
            S: [],
            K: k,
            min: 4,
            g: { kraut: true },
            nimmt: k.map(bund),
            schritte: [
              `${namen(k)} abspülen.`,
              'Fein schneiden.',
              'Mit weicher Butter und Salz verrühren.',
              'Dick aufs Brot streichen.',
            ],
            wort: 'Frisch vom Beet aufs Brot.',
          }
        );
      const e = da(
        [
          'schnittlauch',
          'tomate',
          'mangold',
          'baerlauch',
          'petersilie',
          'zwiebel',
          'guter-heinrich',
          'dill',
          'brennnessel',
          'spinat',
          'paprika',
          'basilikum',
        ],
        0.012
      );
      if (e.length) {
        const T = e.filter(s => !S[s].bund).slice(0, 2),
          H = e.filter(s => S[s].bund).slice(0, 2);
        dazu(1.65 + frueh * 1.3, 'ei', 'Rührei mit ' + dativ(H[0] && !T[0] ? H[0] : T[0] || H[0]), {
          S: T,
          K: H,
          warm: true,
          min: 6,
          nimmt: [...T.map(s => nimm(s, 0.12)), ...H.map(bund)],
          schritte: [
            `${namen([...T, ...H].slice(0, 2))} waschen.`,
            'Klein schneiden.',
            'Eier in die Pfanne, langsam schieben.',
            H.length ? `${S[H[0]].n} darüber.` : 'Salz und Pfeffer.',
          ],
          wort: 'Solange es noch glänzt.',
        });
      }
    }
    // ---- compote, tea ----
    {
      const c = da(
        [
          'rhabarber',
          'quitte',
          ...KERN,
          ...STEIN,
          'holunder',
          'johannisbeere',
          'stachelbeere',
          'aronia',
          'kornelkirsche',
          'sanddorn',
        ],
        0.15
      )[0];
      if (c) {
        const m = E.MUS(c);
        dazu(1.8 + kaffee * 0.5, 'kompott', mit(c, 'kompott'), {
          S: [c],
          warm: true,
          min: 12,
          g: { c: m[0], d: m[1], st: [m[1], '#d98a5a'] },
          nimmt: [nimm(c, 0.5)],
          schritte: [
            `${S[c].n} waschen.`,
            STEIN.includes(c) ? 'Halbieren und entsteinen.' : 'In Stücke schneiden.',
            'Mit wenig Wasser und Zucker aufkochen.',
            'Lauwarm in die Schale.',
          ],
          wort: 'Warm, mit einem Löffel Sahne.',
        });
      }
      const t = E.tees(korb || [], null, o.tag || 1).filter(q => q.frisch)[0];
      if (t)
        dazu(1.6 + kaffee * 0.6 + (h >= 19 ? 0.5 : 0), 'tee', t.name, {
          S: [t.s],
          warm: true,
          min: t.min,
          g: { c: t.c },
          nimmt: [[t.s, round((S[t.s].g / 1000) * 0.5 * 1000) / 1000]],
          schritte: [
            `${S[t.s].n} abspülen.`,
            'Die Blätter abzupfen.',
            'Mit kochendem Wasser übergießen.',
            `${t.min} Minuten zugedeckt ziehen lassen.`,
          ],
          wort: 'Heiß und selbst gepflückt.',
        });
    }
    // ---- what is left: something to nibble, flowers for the table ----
    {
      const L = da(NASCHEN, 0.02);
      if (L.length)
        dazu(0.9, 'roh', L.length > 1 ? 'Naschteller' : S[L[0]].n + ' auf dem Teller', {
          S: L.slice(0, 4),
          min: 3,
          nimmt: L.slice(0, 4).map(s => nimm(s, 0.12)),
          schritte: [`${namen(L.slice(0, 3))} waschen.`, 'Klein schneiden.', 'Schön hinlegen.', 'Zugreifen.'],
          wort: 'Einfach so ist es auch gut.',
        });
      const b = da(
        ['sonnenblume', 'ringelblume', 'lavendel', 'maedesuess', 'kapuzinerkresse', 'waldmeister', 'taglilie'],
        0.01
      );
      if (b.length)
        dazu(
          0.4,
          'strauss',
          b[0] === 'lavendel' && b.length === 1 ? 'Lavendel für den Tisch' : 'Blumen für den Tisch',
          {
            S: b.slice(0, 3),
            min: 2,
            nimmt: b.slice(0, 3).map(bund),
            schritte: [
              'Die Stiele abspülen.',
              'Schräg anschneiden.',
              'Frisches Wasser in den Becher.',
              'Ein bisschen zurechtrücken.',
            ],
            wort: 'Jetzt ist es ein gedeckter Tisch.',
          }
        );
    }
    OUT.sort((a, b) => b.punkte - a.punkte);
    // no two of a kind: one soup, one from the pan, one cold …
    const ART = {
        suppe: 1,
        eintopf: 1,
        pell: 2,
        pfanne: 3,
        ofen: 3,
        ei: 3,
        pfannkuchen: 4,
        kuchen: 4,
        quark: 5,
        kompott: 5,
        brot: 6,
        salat: 7,
        tee: 8,
        roh: 9,
        strauss: 10,
      },
      weg = new Set(),
      R = [];
    for (const v of OUT) {
      const a = ART[v.art];
      if (weg.has(a)) continue;
      // nibbles and flowers only when there is little else
      if ((v.art === 'roh' || v.art === 'strauss') && R.length >= 2) continue;
      weg.add(a);
      R.push(v);
      if (R.length >= n) break;
    }
    return R;
  }
  function nimm(korb, v) {
    for (const [s, kg] of v.nimmt) E.korb.weg(korb, s, kg);
    return v;
  }
  // a dish as it was stored: only what the models know
  const ARTEN = [
    'suppe',
    'eintopf',
    'pfanne',
    'ofen',
    'kuchen',
    'pfannkuchen',
    'quark',
    'salat',
    'pell',
    'brot',
    'ei',
    'kompott',
    'tee',
    'roh',
    'strauss',
  ];
  function rein(g) {
    if (!g || typeof g !== 'object' || !ARTEN.includes(g.art) || typeof g.name !== 'string') return null;
    const L = v => (Array.isArray(v) ? v.filter(s => own(S, s)).slice(0, 6) : []),
      f = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : undefined),
      o = {
        art: g.art,
        name: g.name.replace(/[<>&"]/g, '').slice(0, 48),
        S: L(g.S),
        K: L(g.K),
        k: Number.isInteger(g.k) ? max(0, min(9, g.k)) : 1,
      };
    if (
      ['kuchen', 'pfannkuchen', 'quark', 'pfanne', 'ofen', 'salat', 'tee', 'roh', 'strauss'].includes(g.art) &&
      !o.S.length
    )
      return null;
    for (const k of ['c', 'd']) if (f(g[k])) o[k] = f(g[k]);
    if (['suppe', 'eintopf', 'kompott', 'tee', 'quark'].includes(g.art) && !o.c) o.c = '#b98f48';
    if (Array.isArray(g.st)) o.st = g.st.filter(f).slice(0, 5);
    if (Number.isFinite(g.braun)) o.braun = max(0, min(1, g.braun));
    if (g.quark) o.quark = true;
    if (g.kraut) o.kraut = true;
    return o;
  }
  return { vorschlaege, nimm, rein, ARTEN, reihe, namen };
})();
