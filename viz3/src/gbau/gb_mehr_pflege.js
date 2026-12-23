// ===================== v25-roboter 5: what mows, waters, weeds and helps with the harvest (PFLEGEDING, pure – gathered by gb_mehr.js) =====================
// Falko, 23.12.2026: „… dass er sich selbst pflegt … auch Technologie … mit wenig menschlichem Aufwand … Rasenmähen, aber auch bewässern, vielleicht sogar
// ernten … kreativ … was überhaupt möglich ist“. The devices of the shelf Technik → „Pflege“: their types, lists and models (pflege/rob_*.js). What each
// does for the garden, what it costs and what it cannot do: pflege/pf_geraete.js; when it works: pflege/pf_plan.js; how one sees it work: pflege/rob_leben.js.
import { VSPSTROM } from '../vs/vs_produkte_strom.js';
import { VSWERK } from '../vs/vs_werk.js';
import { ROBMAEHER } from '../pflege/rob_maeher.js';
import { ROBBEET } from '../pflege/rob_beet.js';
import { ROBWASSER } from '../pflege/rob_wasser.js';
import { ROBERNTE } from '../pflege/rob_ernte.js';
import { ROBHUEHNER } from '../pflege/rob_huehner.js';
import { ROBARM } from '../pflege/rob_arm.js';
import { ROBKARRE } from '../pflege/rob_karre.js';
import { ROBTROMMEL } from '../pflege/rob_trommel.js';
import { ROBWERK } from '../pflege/rob_werk.js';
export const PFLEGEDING = (() => {
  const stueck = (K, bez, n = 1, e = 'Stück') => K.fl('Versorgung', bez, n, e);
  // what the builder hands back: its height, open to the sky, how its parts move
  const fertig = (B, q, x = {}) => {
    B.top = q.top;
    B.bare = true;
    B.info = { vs: Object.assign({ oben: false }, q.dreh ? { dreh: q.dreh } : {}, x) };
    return B;
  };
  // a device's phases come with its words (vs.phasen); n: only the first n of them, when what the last ones bring was not chosen
  const phasen = (T0, n = 9) => Object.fromEntries(Object.entries(VSWERK.phasen(T0.vs) || {}).filter(([k]) => +k <= n));
  // ---------------- the shelf ----------------
  const typen = (H, FEST) => {
    const T = (id, name, text, [w, d, h], x) =>
      Object.assign(
        {
          id,
          name,
          gruppe: 'Pflege',
          kind: 'klein',
          text,
          def: H(Object.assign({ w, d, h, dach: 'pergola', neig: 0, ueb: 0, regen: false }, x.def)),
          gr: x.gr || [],
          lim: x.lim || { w: [w, w], d: [d, d], h: [h, h] },
          fest: FEST,
        },
        x.wahl ? { wahl: x.wahl } : {},
        x.flora ? { flora: true } : {},
        { vs: Object.assign({ gewerk: 'strom' }, ROBWERK[id], x.vs) }
      );
    const wahl = (k, name, L) => ({ k, name, opt: L.map(([id, n, text]) => ({ id, name: n, text: text || '' })) });
    return [
      T(
        'pf-beetroboter',
        'Beetroboter',
        'Ein Portal auf Schienen fährt über das Beet: Es sät, misst die Feuchte, gießt jede Pflanze einzeln und hackt Unkraut klein, solange es klein ist. Ernten kann es nicht, das bleibt Handarbeit.',
        [3.4, 1.4, 1.5],
        {
          def: { bett: 'hoch' },
          gr: [
            ['klein', 2.4, 1.4],
            ['mittel', 3.4, 1.4],
            ['lang', 5, 1.4],
          ],
          lim: { w: [2.2, 6], d: [1.4, 1.4], h: [1.2, 1.5] },
          flora: true,
          wahl: [
            wahl('bett', 'Beet', [
              ['hoch', 'Hochbeet, 47 cm', 'Man arbeitet mit geradem Rücken, die Erde wird früh warm.'],
              ['flach', 'Beetrahmen, 24 cm', 'Weniger Erde und Holz, dafür muss man sich bücken.'],
            ]),
          ],
          vs: {
            art: 'beetroboter',
            ok: (o, r) => {
              r.d = 1.4;
              r.h = r.bett === 'flach' ? 1.24 : 1.47;
            },
            anschl: o => [
              { id: 'ac', netz: 'ac230', p: [o.w / 2 - 0.12, -0.07, 0.05], ein: true, max: 80 },
              { id: 'w', netz: 'kalt', p: [o.w / 2 - 0.1, -0.33, 0.05], ein: true },
            ],
            w: () => ({ W: 60 }),
            bedarf: o => [
              {
                id: 'beetroboter',
                name: 'Beetroboter',
                netz: 'ac230',
                W: 60,
                wh: 130,
                wann: 'tag',
                monate: [3, 4, 5, 6, 7, 8, 9],
              },
              {
                id: 'giessen',
                name: 'Beet mit Beetroboter',
                netz: 'kalt',
                l: Math.round((o.w - 0.3) * 1.1 * 2),
                wann: 'immer',
                monate: [4, 5, 6, 7, 8],
              },
            ],
          },
        }
      ),
      T(
        'pf-ventile',
        'Ventilkasten mit Gießuhr',
        'Eine kleine Truhe zwischen Pumpe und Garten: Filter, Druckminderer und für jeden Gießkreis ein Ventil. Die Uhr öffnet morgens eins nach dem anderen, so reicht der Druck für alle.',
        [1.19, 0.5, 1.05],
        {
          def: { kreise: '6' },
          lim: { w: [0.95, 1.19], d: [0.5, 0.5], h: [1.05, 1.05] },
          wahl: [
            wahl('kreise', 'Kreise', [
              ['6', 'Sechs Kreise', 'Rasen, Beet, Hecke, Beeren, Töpfe und Haus getrennt.'],
              ['4', 'Vier Kreise', 'Rasen, Beet, Hecke und Beeren.'],
            ]),
          ],
          vs: {
            gewerk: 'wasser',
            art: 'ventile',
            ok: (o, r) => {
              r.w = r.kreise === '4' ? 0.95 : 1.19;
            },
            anschl: o => [
              { id: 'w', netz: 'kalt', p: [-o.w / 2 + 0.11, -0.08, 0.05], ein: true },
              { id: 'aus', netz: 'kalt', p: [0.05, 0.1, 0.05], ein: false, max: 6 },
              { id: 'ac', netz: 'ac230', p: [o.w / 2 - 0.16, -0.17, 0.05], ein: true, max: 20 },
            ],
            w: () => ({ W: 12 }),
            bedarf: () => [
              { id: 'ventile', name: 'Gießuhr und Ventile', netz: 'ac230', W: 12, wh: 45, wann: 'immer', monate: [3, 4, 5, 6, 7, 8, 9] }, // prettier-ignore
            ],
          },
        }
      ),
      T(
        'pf-fuehler',
        'Fühlermast',
        'Misst Regen, Wind, Wärme und mit zwei Fühlern, wie feucht die Erde ist. Gießuhr und Mähroboter hören auf ihn: Nach einem Regentag bleibt das Wasser zu und der Mäher zu Hause.',
        [0.8, 0.8, 1.83],
        {
          vs: {
            gewerk: 'strom',
            art: 'fuehler',
            anschl: [],
            w: () => ({ W: 1 }),
            bedarf: () => [],
          },
        }
      ),
      T(
        'pf-mikro',
        'Mikrosprüher über dem Beet',
        'Kleine Drehsprüher auf kniehohen Stäben legen einen feinen Regen über das Beet. Gut für Salat, Saat und Beeren, die flach wurzeln, und sparsamer als ein großer Sprenger.',
        [3, 1.2, 0.61],
        {
          gr: [
            ['ein Beet', 3, 1.2],
            ['langes Beet', 6, 1.2],
            ['Doppelbeet', 4, 2.4],
          ],
          lim: { w: [1, 10], d: [0.8, 4], h: [0.61, 0.61] },
          vs: {
            gewerk: 'wasser',
            art: 'mikro',
            anschl: o => [{ id: 'w', netz: 'kalt', p: [o.w / 2 - 0.08, o.d / 2 - 0.1, 0.02], ein: true }],
            w: o => ({ lh: ROBWASSER.koepfe(o).length * 45, bar: 1.5 }),
            bedarf: o => [
              { id: 'giessen', name: 'Beet mit Mikrosprühern', netz: 'kalt', l: Math.round(o.w * o.d * 2.6), wann: 'immer', monate: [4, 5, 6, 7, 8] }, // prettier-ignore
            ],
          },
        }
      ),
      T(
        'pf-netz',
        'Erntenetz unterm Obstbaum',
        'Ein Netz um den Stamm, hinten hoch, vorn niedrig: Was fällt, rollt durch die Rinne in die Kiste. Dazu ein Rollsammler für die Wiese und ein Kamm für die Beeren. Kein Bücken, keine Leiter.',
        [3.6, 3.8, 1.46],
        {
          gr: [
            ['junger Baum', 3, 3.4],
            ['Halbstamm', 3.6, 3.8],
            ['große Krone', 4.6, 4.8],
          ],
          lim: { w: [2.6, 5.4], d: [3, 5.6], h: [1.46, 1.46] },
          vs: { art: 'erntenetz', anschl: [], w: () => ({}), bedarf: () => [] },
        }
      ),
      T(
        'pf-erntearm',
        'Erntearm (Versuch)',
        'Ein Versuch: Eine Kamera sucht reife Tomaten, ein Arm auf der Schiene dreht sie vorsichtig ab und legt sie in die Kiste, die mitfährt. In großen Gewächshäusern gibt es so etwas, für den Garten noch nicht zu kaufen.',
        [2.6, 1.2, 1.95],
        {
          flora: true,
          vs: {
            art: 'erntearm',
            anschl: () => [{ id: 'ac', netz: 'ac230', p: [1.24, 0.44, 0.03], ein: true, max: 120 }],
            w: () => ({ W: 80 }),
            bedarf: () => [
              { id: 'erntearm', name: 'Erntearm', netz: 'ac230', W: 80, wh: 160, wann: 'tag', monate: [7, 8, 9, 10] },
            ],
          },
        }
      ),
      T(
        'pf-huehner',
        'Hühnerstall mit Sonnenklappe',
        'Vier Hühner, die Schnecken und Küchenreste fressen und Eier legen. Die Klappe geht mit der Sonne auf und in der Dämmerung zu, Futter und Wasser reichen eine Woche. Der Stall steht auf Beinen, das Dach ist begrünt.',
        [4.4, 2.4, 1.64],
        {
          vs: { art: 'huehner', anschl: [], w: () => ({}), bedarf: () => [] },
        }
      ),
      T(
        'pf-karre',
        'Schubkarre, die mitkommt (Versuch)',
        'Zwei Motoren in den Rädern, ein Akku unter der Mulde und vorn ein Auge: Sie fährt den Weg nach, den man gegangen ist, einen guten Meter hinter einem her. Elektrische Karren gibt es, eine, die von selbst folgt, ist ein Versuch.',
        [0.72, 1.3, 0.95],
        {
          vs: { art: 'karre', anschl: [], w: () => ({}), bedarf: () => [] },
        }
      ),
      T(
        'pf-trommel',
        'Trommelkomposter',
        'Kein Umsetzen mit der Gabel: Oben kommen Küchenabfälle und Laub hinein, zwei-, dreimal in der Woche einmal an der Kurbel drehen, unten steht die Kiste für die fertige Erde. Ratten kommen nicht heran.',
        [1.2, 0.8, 1.16],
        {
          vs: { art: 'trommel', anschl: [], w: () => ({}), bedarf: () => [] },
        }
      ),
    ];
  };
  const klein = {
    'pf-beetroboter': (K, T0, o, B) => {
      const q = ROBBEET.bau(K, o),
        M = ROBBEET.masse(o),
        l = M.x1 - M.x0,
        R = v => Math.round(v * 10) / 10;
      K.phase(1);
      stueck(K, 'Lärchenbohlen 38 mm für das Beet', R(2 * (l + 2 * M.bd) * M.h + 0.22 * l), 'm²');
      stueck(K, 'Noppenfolie für das Beet', R(2 * (l + 2 * M.bd) * M.h), 'm²');
      stueck(K, 'Erde, Kompost, Häcksel für das Beet', R(l * 2 * M.bd * M.erde), 'm³');
      stueck(K, 'Jungpflanzen und Samen für das Beet', R(l * 2 * M.bd), 'm²');
      K.phase(2);
      stueck(K, 'Schiene aus Aluminium mit Zahnriemen', R(2 * l), 'm');
      K.phase(3);
      stueck(K, 'Beetroboter als Bausatz (Portal, Motoren, Steuerung, vier Werkzeuge)');
      stueck(K, 'Magnetventil mit Schlauch und Kupplungen', 1, 'Satz');
      B.phasen = phasen(T0);
      return fertig(B, q);
    },
    'pf-ventile': (K, T0, o, B) => {
      const q = ROBWASSER.ventile(K, o),
        n = o.kreise === '4' ? 4 : 6;
      K.phase(1);
      stueck(K, 'Lärchenbretter und Zinkblech für die Truhe', 1, 'Satz');
      K.phase(2);
      stueck(K, 'Filter, Druckminderer und Absperrhahn', 1, 'Satz');
      stueck(K, 'Magnetventil 24 V mit Verschraubung', n);
      stueck(K, 'Gießuhr für ' + (n > 4 ? 'sechs' : 'vier') + ' Kreise');
      B.phasen = phasen(T0);
      return fertig(B, q);
    },
    'pf-fuehler': (K, T0, o, B) => {
      const q = ROBWASSER.mast(K);
      K.phase(1);
      stueck(K, 'Mast aus verzinktem Rohr mit Punktfundament');
      K.phase(2);
      stueck(K, 'Wetterfühler für Regen, Wind und Wärme', 1, 'Satz');
      K.phase(3);
      stueck(K, 'Funkkasten mit Solarmodul und Akku');
      stueck(K, 'Bodenfeuchtefühler mit Kabel', 2);
      B.phasen = phasen(T0);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'pf-mikro': (K, T0, o, B) => {
      const q = ROBWASSER.mikro(K, o);
      K.phase(1);
      stueck(K, 'PE-Rohr 16 mm für Mikrosprüher', Math.round((o.w + o.d) * 1.3), 'm');
      stueck(K, 'Filter und Druckminderer für Mikrosprüher', 1, 'Satz');
      K.phase(2);
      stueck(K, 'Mikrosprüher mit Stab und Schlauch', ROBWASSER.koepfe(o).length);
      B.phasen = phasen(T0);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'pf-netz': (K, T0, o, B) => {
      const q = ROBERNTE.netz(K, o);
      K.phase(1);
      stueck(K, 'Robinienpfähle, geschält und gespitzt', 7);
      K.phase(2);
      stueck(K, 'Erntenetz mit Randseil', Math.round(o.w * o.d * 0.8), 'm²');
      K.phase(3);
      stueck(K, 'Rinne aus Lärche mit zwei Böcken');
      stueck(K, 'Obstkiste', 2);
      stueck(K, 'Rollsammler mit Stiel');
      stueck(K, 'Beerenkamm');
      B.phasen = phasen(T0);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'pf-erntearm': (K, T0, o, B) => {
      const q = ROBARM.bau(K);
      K.phase(1);
      stueck(K, 'Lärchenbretter und Folie für den Pflanztrog', 1, 'Satz');
      stueck(K, 'Erde und Kompost für den Pflanztrog', 0.3, 'm³');
      stueck(K, 'Tomatenpflanze mit Stab', 5);
      K.phase(2);
      stueck(K, 'Schiene aus Aluminium mit Zahnriemen', 2.5, 'm');
      stueck(K, 'Stützen und Platten für die Schiene', 1, 'Satz');
      K.phase(3);
      stueck(K, 'Leichter Greifarm mit drei Gelenken und weicher Hand');
      stueck(K, 'Kamera mit kleinem Rechner und Netzteil', 1, 'Satz');
      B.phasen = phasen(T0);
      return fertig(B, q);
    },
    'pf-huehner': (K, T0, o, B) => {
      const q = ROBHUEHNER.bau(K);
      K.phase(1);
      stueck(K, 'Lärchenholz und Schrauben für den Hühnerstall', 1, 'Satz');
      stueck(K, 'Folie, Substrat und Fetthenne für das Stalldach', 1, 'Satz');
      K.phase(2);
      stueck(K, 'Hühnerklappe mit Lichtfühler, Motor und Solarmodul', 1, 'Satz');
      K.phase(3);
      stueck(K, 'Futterautomat und Tränke für eine Woche', 1, 'Satz');
      stueck(K, 'Geflügeldraht mit Pfosten und Tor', 13, 'm');
      stueck(K, 'Huhn, legereif', 4);
      B.phasen = phasen(T0);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'pf-trommel': (K, T0, o, B) => {
      const q = ROBTROMMEL.bau(K);
      K.phase(1);
      stueck(K, 'Kanthölzer und Beschläge für den Trommelbock', 1, 'Satz');
      K.phase(2);
      stueck(K, 'Komposttrommel 190 l mit Achse und Kurbel');
      stueck(K, 'Lärchenbretter für die Erdkiste', 1, 'Satz');
      B.phasen = phasen(T0);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'pf-karre': (K, T0, o, B) => {
      const q = ROBKARRE.bau(K);
      K.phase(1);
      stueck(K, 'Gestell aus Stahlrohr mit Nabenmotoren', 1, 'Satz');
      stueck(K, 'Akku 36 V für die Schubkarre');
      K.phase(2);
      stueck(K, 'Mulde aus Stahlblech, 90 l');
      K.phase(3);
      stueck(K, 'Doppelkamera mit kleinem Rechner', 1, 'Satz');
      B.phasen = phasen(T0);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'vs-maeher': (K, T0, o, B) => {
      const M = VSPSTROM.MAEHER[o.produkt],
        q = ROBMAEHER.bau(K, o);
      K.phase(1);
      stueck(K, M.name);
      if (M.draht) stueck(K, 'Begrenzungskabel mit Haken', 150, 'm');
      if (o.haus !== 'ohne') {
        K.phase(3);
        stueck(K, 'Lärchenlatten und Bretter für das Stationsdach', 1, 'Satz');
        stueck(K, 'Teichfolie, Drainmatte und Substrat für das Stationsdach', 1, 'Satz');
        stueck(K, 'Fetthenne als Matte', 0.7, 'm²');
      }
      B.phasen = phasen(T0, o.haus === 'ohne' ? 2 : 3);
      return fertig(B, q);
    },
  };
  return { typen, klein };
})();
if (typeof window !== 'undefined') window.PFLEGEDING = PFLEGEDING;
