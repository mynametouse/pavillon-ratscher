// ===================== v25-roboter 5: what mows, waters, weeds and helps with the harvest (PFLEGEDING, pure – gathered by gb_mehr.js) =====================
// Falko, 23.12.2026: „… dass er sich selbst pflegt … auch Technologie … mit wenig menschlichem Aufwand … Rasenmähen, aber auch bewässern, vielleicht sogar
// ernten … kreativ … was überhaupt möglich ist“. The devices of the shelf Technik → „Pflege“: their types, lists and models (pflege/rob_*.js). What each
// does for the garden, what it costs and what it cannot do: pflege/pf_geraete.js; when it works: pflege/pf_plan.js; how one sees it work: pflege/rob_leben.js.
import { VSPSTROM } from '../vs/vs_produkte_strom.js';
import { VSWERK } from '../vs/vs_werk.js';
import { ROBMAEHER } from '../pflege/rob_maeher.js';
import { ROBBEET } from '../pflege/rob_beet.js';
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
      K.phase(2);
      stueck(K, 'Erde, Kompost, Häcksel für das Beet', R(l * 2 * M.bd * M.erde), 'm³');
      stueck(K, 'Jungpflanzen und Samen für das Beet', R(l * 2 * M.bd), 'm²');
      K.phase(3);
      stueck(K, 'Schiene aus Aluminium mit Zahnriemen', R(2 * l), 'm');
      K.phase(5);
      stueck(K, 'Beetroboter als Bausatz (Portal, Motoren, Steuerung, vier Werkzeuge)');
      K.phase(6);
      stueck(K, 'Magnetventil mit Schlauch und Kupplungen', 1, 'Satz');
      B.phasen = phasen(T0);
      return fertig(B, q);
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
