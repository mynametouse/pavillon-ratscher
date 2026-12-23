// ===================== natur-wasser: water for the garden – well, filters, tanks, hot water, shower, sink, toilet, reed bed, watering (VSWASSER, pure) =====================
// Falko, 22.12.2026: „Wärme, Strom, Wasser, sauberes Wasser, Trinkwasser, Duschwasser, all das muss gut ineinander greifen und funktionieren und in den
// Gebäuden richtig installiert werden … Wie kann die vielleicht auch im Winter funktionieren, wenn es Frost wird“.
// What the core (vs/vs_kern.js) calls: typen / klein (the devices: vs_wasser_geraete.js), start(N, nutz) → Z, rechne(Z, W, x) → the hour, pruefe(N) → what
// is wrong or missing, dn(N, netz, von, nach, m) → the pipe's size. The physics: vs_wasser_regeln.js; the products: vs_produkte_wasser.js.
import { VSWR } from './vs_wasser_regeln.js';
import { VSWBAU } from './vs_wasser_geraete.js';
import { VSWWERK } from './vs_wasser_werk.js';
import { VSPROD_WASSER, VSWRECHT } from './vs_produkte_wasser.js';
export const VSWASSER = (() => {
  const P = VSPROD_WASSER.produkte,
    { anschl, FILTER, breite, pumpeArt, warmArt, tropfReihen } = VSWBAU,
    de = VSWR.de;

  // ---------------------------------------------------------------- pumps ----------------------------------------------------------------
  const KURVE = {
    solar: VSWR.kurveAus(P['pumpe-solar'].w.kurve),
    hww: VSWR.kurveBogen(P['pumpe-hww'].w.qmax, P['pumpe-hww'].w.hmax),
  };
  // what the pump of a well gives at the tap: tiefe – from the ground down to the water, m; pipe of 32 mm, 25 m of it; 2 bar at the tap (by hand: none)
  function foerdern(art, tiefe, bar = 2) {
    if (art === 'hand') return { lmin: tiefe > VSWR.saughoehe() ? 0 : 15, reib: 0 };
    if (art === 'hww' && tiefe > VSWR.saughoehe()) return { lmin: 0, reib: 0 };
    return VSWR.arbeitspunkt(KURVE[art], tiefe + 1, { di: 26, m: 25 + tiefe, bogen: 6 }, bar);
  }
  const pumpeW = o => {
    const a = pumpeArt(o),
      f = foerdern(a, o.tiefe || 3);
    return a === 'hand'
      ? { hand: true, lh: 60 * f.lmin, W: 0, tiefe: o.tiefe, frost: false }
      : a === 'solar'
        ? { lh: Math.round(60 * f.lmin), W: P['pumpe-solar'].w.watt, anlauf: P['pumpe-solar'].w.wattMax, tiefe: o.tiefe, frost: true, solar: true } // prettier-ignore
        : { lh: Math.round(60 * f.lmin), W: 800, anlauf: 2400, tiefe: o.tiefe, frost: false };
  };

  // ---------------------------------------------------------------- the catalogue ----------------------------------------------------------------
  const typen = (H, FEST) => {
    const ding = (id, name, text, art, [w, d, h], x) => ({
      id,
      name,
      gruppe: 'Wasser',
      kind: 'klein',
      text,
      def: Object.assign(H({ w, d, h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', regen: false }), x.def || {}),
      gr: x.gr || [['passend', w, d]],
      lim: x.lim || { w: [w, w], d: [d, d], h: [h, h] },
      fest: FEST,
      wahl: x.wahl,
      vs: Object.assign({ gewerk: 'wasser', art, anschl: anschl[id], w: {}, werk: VSWWERK.bau(id) }, x.vs || {}),
    });
    const L = [
      ding(
        'vs-brunnen',
        'Gartenbrunnen mit Pumpe',
        'Der Anfang von allem: ein Rohr bis ins Grundwasser, darauf die Pumpe. Von Hand geht es immer, die Tauchpumpe läuft mit zwei Solarmodulen und friert nicht ein, das Hauswasserwerk braucht 230 Volt.',
        'pumpe',
        [1.2, 1.2, 1.1],
        {
          def: { tiefe: 3 },
          vs: { produkte: ['pumpe-solar', 'pumpe-hand', 'pumpe-hww'], zahl: { tiefe: [1, 20, 0.5] }, w: pumpeW },
        }
      ),
      ding(
        'vs-druck',
        'Druckstation',
        'Macht aus dem Tank Leitungsdruck: eine kleine 24-Volt-Pumpe und ein Kessel mit Luftpolster. So springt die Pumpe nicht bei jedem Händewaschen an.',
        'druck',
        [0.8, 0.5, 1.05],
        {
          vs: {
            produkte: ['kessel-25', 'kessel-80'],
            w: o => ({
              l: VSWR.kessel(P[o.produkt || 'kessel-25'].w.l, 1.5, 2),
              lh: 600,
              W: P['pumpe-druck'].w.watt,
              anlauf: 200,
              druck: true,
            }),
          },
        }
      ),
      ding(
        'vs-filter',
        'Filterwand',
        'Grob vor fein, Keime zuletzt: Sieb, Enteisenung, Feinfilter, Aktivkohle, Membran, UV-Licht. Welche Stufen nötig sind, sagt eine Wasserprobe aus dem Labor.',
        'filter',
        [1.4, 0.6, 2.1],
        {
          def: { stufen: 'trink', platz: 'frei' },
          wahl: [
            {
              k: 'stufen',
              name: 'Stufen',
              def: 'trink',
              opt: [
                { id: 'garten', name: 'nur Sand', text: 'zum Gießen und Waschen' },
                {
                  id: 'klein',
                  name: 'Trinkwasser, günstig',
                  text: 'drei Becher, der letzte hält Keime auf, ohne Strom',
                },
                { id: 'eisen', name: 'Sand und Eisen', text: 'wenn das Wasser rostig wird' },
                { id: 'trink', name: 'Trinkwasser', text: 'Kohle, Membran und UV-Licht' },
                { id: 'voll', name: 'Trinkwasser und Eisen', text: 'alle sechs Stufen' },
                { id: 'osmose', name: 'mit Osmose', text: 'nur bei Nitrat oder Uran' },
              ],
            },
            {
              k: 'platz',
              name: 'Ort',
              def: 'frei',
              opt: [
                { id: 'frei', name: 'draußen', text: 'mit kleinem Dach, im Winter leeren' },
                { id: 'haus', name: 'im Haus', text: 'frostfrei, ohne Dach' },
              ],
            },
          ],
          lim: { w: [0.6, 2.4], d: [0.6, 0.6], h: [1.8, 2.1] },
          vs: {
            ok: (o, r) => {
              const s = FILTER[o.stufen] ? o.stufen : 'trink';
              r.w = breite(FILTER[s]);
              r.h = o.platz === 'haus' ? 1.8 : 2.1;
            },
            bedarf: o => {
              // the head of the iron filter and a mercury lamp are on day and night, as long as somebody lives there
              const s = FILTER[o.stufen] || FILTER.trink,
                W = (s.includes('eisen') ? 4 : 0) + (s.includes('uv') && !s.includes('uf') ? 10 : 0);
              return W ? [{ id: 'filter', name: 'Filterwand', netz: 'ac230', W, wh: 24 * W, wann: 'steht' }] : [];
            },
            w: o => {
              const s = FILTER[o.stufen] || FILTER.trink,
                k = VSWR.kette(s);
              return {
                lTag: k.sperre || s.includes('osmose') ? 500 : 0,
                W: k.watt,
                // watts while water runs
                fluss: (s.includes('uf') && s.includes('uv') ? 4 : 0) + (s.includes('osmose') ? 80 : 0),
                stufen: s,
                sperre: k.sperre,
                bar: k.bar,
              };
            },
          },
        }
      ),
      ding(
        'vs-tischfilter',
        'Tischfilter',
        'Zwei Kannen aus Edelstahl übereinander, dazwischen Keramikkerzen. Oben Wasser hinein, unten nach Stunden klares heraus, ohne Strom und Druck. Gegen Viren hilft er nicht sicher.',
        'filter',
        [0.7, 0.5, 1.3],
        { vs: { produkte: ['tischfilter'], w: { lTag: 20, tisch: true, stufen: ['tisch'] } } }
      ),
      ding(
        'vs-wassertank',
        'Wassertank im Haus',
        'Halbrunder Tank aus lebensmittelechtem Kunststoff für 300 Liter. Drinnen friert er nicht, und mit einem Vorrat darf die Pumpe warten, bis die Sonne scheint.',
        'tank',
        [0.8, 0.5, 0.8],
        { vs: { produkte: ['tank-300'], w: { l: 300, innen: true } } }
      ),
      ding(
        'vs-erdtank',
        'Tank in der Erde',
        'Flacher Kunststofftank mit 80 Zentimetern Erde darüber: im Sommer kühl, im Winter frostfrei. Von oben sieht man nur den Deckel im Rasen.',
        'tank',
        [2.1, 1.3, 0.5],
        {
          lim: { w: [2.1, 2.9], d: [1.3, 2.3], h: [0.5, 0.5] },
          vs: {
            produkte: ['erdtank-1500', 'erdtank-3000', 'erdtank-5000'],
            ok: (o, r) => ([r.w, r.d] = P[r.produkt].w.m),
            w: o => ({ l: P[o.produkt || 'erdtank-1500'].w.l, erde: true }),
          },
        }
      ),
      ding(
        'vs-regentank',
        'Regenspeicher am Fallrohr',
        'Schmaler Tank hinter Lärchenlatten. Ein Sieb im Fallrohr zweigt den Regen ab, unten hängt die Gießkanne. Weiches Wasser, wie es Tomaten mögen.',
        'regen',
        [1.2, 0.6, 1.4],
        {
          gr: [
            ['schmal', 0.8, 0.5, 1.3],
            ['mittel', 1.2, 0.6, 1.4],
            ['groß', 1.8, 0.7, 1.6],
          ],
          lim: { w: [0.7, 2.4], d: [0.5, 1], h: [1.1, 1.8] },
          def: { bauart: 'latten' },
          wahl: [
            {
              k: 'bauart',
              name: 'Bauart',
              def: 'latten',
              opt: [
                { id: 'latten', name: 'mit Lattenkleid', text: 'schmal, passt an die Hauswand' },
                { id: 'gitter', name: 'Gitterbehälter', text: 'gebraucht, 1000 Liter, sehr günstig' },
              ],
            },
          ],
          vs: {
            ok: (o, r) => o.bauart === 'gitter' && ([r.w, r.d, r.h] = [1.2, 1, 1.35]),
            w: o =>
              o.bauart === 'gitter'
                ? { l: 1000 }
                : { l: Math.round(((o.w - 0.1) * (o.d - 0.11) * (o.h - 0.42) * 1000) / 10) * 10 },
          },
        }
      ),
      ding(
        'vs-warmwasser',
        'Warmes Wasser',
        'Ein Badeofen macht mit drei Kilo Holz 100 Liter heiß, ganz ohne Strom. Der kleine Boiler braucht für eine Dusche gut eine Kilowattstunde. Der Speicher holt seine Wärme vom Ofen.',
        'boiler',
        [0.8, 0.8, 1.6],
        {
          lim: { w: [0.6, 0.9], d: [0.4, 0.8], h: [1.1, 1.6] },
          vs: {
            produkte: ['badeofen-einfach', 'badeofen-bg', 'badeofen', 'boiler-15', 'speicher-100'],
            ok: (o, r) => ([r.w, r.d, r.h] = { ofen: [0.8, 0.8, 1.6], elektro: [0.6, 0.4, 1.5], tauscher: [0.9, 0.6, 1.1] }[warmArt(r)]), // prettier-ignore
            w: o => {
              const a = warmArt(o),
                q = P[o.produkt || 'badeofen-einfach'].w;
              return a === 'ofen'
                ? { l: q.l, kw: q.kw || 6, heizung: a, lTag: VSWR.mischen(q.l, 60) }
                : a === 'elektro'
                  ? { l: 15, W: 2000, heizung: a, lTag: 150 }
                  : { l: 100, heizung: a, lTag: VSWR.mischen(100, 60) };
            },
          },
        }
      ),
      ding(
        'vs-dusche',
        'Gartendusche',
        'Die schwarze Säule wärmt 35 Liter in der Sonne, das reicht von Mai bis September für eine Dusche. Die Kabine aus Lärche hängt am warmen Wasser und taugt auch für den Oktober.',
        'dusche',
        [1.1, 1.1, 2],
        {
          def: { bauart: 'sonne' },
          wahl: [
            {
              k: 'bauart',
              name: 'Bauart',
              def: 'sonne',
              opt: [
                { id: 'sack', name: 'Duschsack', text: '20 Liter am Haken, kostet fast nichts' },
                { id: 'sonne', name: 'Solarsäule', text: '35 Liter, die Sonne heizt' },
                { id: 'kabine', name: 'Kabine', text: 'mit Warmwasser vom Ofen oder Boiler' },
              ],
            },
          ],
          lim: { w: [1, 1.8], d: [1, 1.8], h: [2, 2.3] },
          vs: {
            ok: (o, r) => (r.h = o.bauart === 'kabine' || o.bauart === 'sack' ? 2.3 : 2),
            w: o =>
              o.bauart === 'kabine'
                ? { kabine: true }
                : { sonne: true, sack: o.bauart === 'sack', l: o.bauart === 'sack' ? 20 : 35 },
          },
        }
      ),
      ding(
        'vs-spuele',
        'Spüle für draußen',
        'Edelstahlbecken in einer Platte aus Eiche, Kalt- und Warmwasser, darunter Platz für die Gemüsekiste. Gemüse waschen, Geschirr spülen, Hände sauber machen.',
        'spuele',
        [1.6, 0.6, 1.4],
        { gr: [['klein', 1.3, 0.6], ['mittel', 1.6, 0.6], ['lang', 2.2, 0.65]], lim: { w: [1.2, 2.6], d: [0.6, 0.8], h: [1.4, 1.4] } } // prettier-ignore
      ),
      ding(
        'vs-toilette',
        'Toilettenhäuschen',
        'Eine Trenntoilette braucht kein Wasser und keine Grube: Flüssiges läuft in einen Kanister, Festes wird Kompost. Ein leiser Lüfter mit 2,5 Watt nimmt den Geruch über das Dach mit.',
        'toilette',
        [1.3, 1.6, 2.4],
        {
          def: { huette: 'haus' },
          wahl: [
            {
              k: 'huette',
              name: 'Ort',
              def: 'haus',
              opt: [
                { id: 'haus', name: 'mit Häuschen', text: 'steht für sich im Garten' },
                { id: 'ohne', name: 'nur die Toilette', text: 'für einen Raum, den es schon gibt' },
              ],
            },
          ],
          lim: { w: [0.9, 1.6], d: [0.7, 1.9], h: [1.3, 2.4] },
          gr: [['klein', 1.2, 1.5], ['passend', 1.3, 1.6], ['geräumig', 1.6, 1.9]], // prettier-ignore
          vs: {
            produkte: ['trenntoilette', 'trenneinsatz'],
            ok: (o, r) => ([r.w, r.d, r.h] = o.huette === 'ohne' ? [1.1, 0.7, 1.3] : [Math.max(1.2, r.w), Math.max(1.4, r.d), 2.4]), // prettier-ignore
            w: o => (o.produkt === 'trenneinsatz' ? { selbst: true } : { W: 2.5 }),
            // (the one built at home has no fan, its pipe draws by itself)
            bedarf: o => (o.produkt === 'trenneinsatz' ? [] : [{ id: 'luefter', name: 'Lüfter der Toilette', netz: 'dc12', W: 2.5, wh: 60, wann: 'steht' }]), // prettier-ignore
          },
        }
      ),
      ding(
        'vs-schilfbeet',
        'Schilfbeet für Waschwasser',
        'Wasser aus Dusche und Spüle sickert durch Sand und Schilfwurzeln, Bakterien fressen Seife und Fett. Zwei Quadratmeter je Person. Vorher das Landratsamt fragen.',
        'klaer',
        [2.4, 1.6, 0.3],
        { gr: [['2 Personen', 2.4, 1.7], ['3 Personen', 3, 2], ['4 Personen', 4, 2]], lim: { w: [1.6, 6], d: [1.2, 3], h: [0.3, 0.3] }, vs: { w: o => ({ m2: o.w * o.d, leute: (o.w * o.d) / 2 }) } } // prettier-ignore
      ),
      ding(
        'vs-zapfstelle',
        'Zapfstelle im Garten',
        'Ein Hahn dort, wo man Wasser braucht. Die frostsichere Säule schließt 80 Zentimeter tief und läuft von selbst leer. Die Gießuhr wässert nur, wenn der Fühler trockene Erde meldet.',
        'hahn',
        [0.8, 0.8, 1],
        {
          def: { bauart: 'einfach' },
          wahl: [
            {
              k: 'bauart',
              name: 'Bauart',
              def: 'einfach',
              opt: [
                { id: 'einfach', name: 'Hahn am Pfosten', text: 'im Winter abstellen und leeren' },
                { id: 'frost', name: 'frostsicher', text: 'auch im Januar Wasser' },
                { id: 'uhr', name: 'mit Gießuhr', text: 'zwei Schläuche und ein Bodenfühler' },
              ],
            },
          ],
          vs: {
            w: o => ({ frost: o.bauart === 'frost' }),
            bedarf: o => [
              o.bauart === 'uhr'
                ? {
                    id: 'giessen',
                    name: 'Beete gießen mit der Uhr',
                    netz: 'kalt',
                    l: 60,
                    wann: 'immer',
                    monate: [4, 5, 6, 7, 8],
                  }
                : {
                    id: 'giessen',
                    name: 'Gießen mit der Kanne',
                    netz: 'kalt',
                    l: 40,
                    wann: 'abend',
                    monate: [4, 5, 6, 7, 8],
                  },
            ],
          },
        }
      ),
      ding(
        'vs-regner',
        'Rasensprenger',
        'Ein Impulsregner schlägt sich mit seinem kleinen Hammer im Kreis. Der Kreis im Plan zeigt, wie weit er reicht. Lieber einmal in der Woche lange als jeden Abend kurz.',
        'sprenger',
        [0.4, 0.4, 0.3],
        {
          def: { weite: '8' },
          wahl: [
            {
              k: 'weite',
              name: 'Wurfweite',
              def: '8',
              opt: [
                { id: '5', name: '5 m', text: 'ab 1,5 bar' },
                { id: '8', name: '8 m', text: 'ab 2 bar' },
                { id: '10', name: '10 m', text: 'ab 3 bar' },
                { id: '12', name: '12 m', text: 'ab 4 bar' },
              ],
            },
          ],
          vs: {
            w: o => REGNER[o.weite] || REGNER[8],
            bedarf: o => [
              {
                id: 'sprengen',
                name: 'Rasen sprengen',
                netz: 'kalt',
                // what the rain leaves open in an average summer: about 1.4 mm a day; lawn gets by with half of it
                l: Math.round(Math.PI * (+o.weite || 8) ** 2 * 0.7),
                wann: 'immer',
                monate: [5, 6, 7],
              },
            ],
          },
        }
      ),
      ding(
        'vs-kanister',
        'Trinkwasser im Kanister',
        'Das einfachste Trinkwasser: zu Hause am Hahn füllen und mitbringen. Zwei Kanister mit 40 Litern reichen zwei Leuten für ein langes Wochenende. Kein Labor, keine Anmeldung, kein Strom.',
        'kanister',
        [0.8, 0.44, 1.2],
        {
          def: { zahl: '2' },
          wahl: [
            {
              k: 'zahl',
              name: 'Kanister',
              def: '2',
              opt: [
                { id: '2', name: 'zwei', text: '40 Liter' },
                { id: '4', name: 'vier', text: '80 Liter' },
              ],
            },
          ],
          vs: { produkte: ['kanister-20'], w: o => ({ l: 20 * (+o.zahl || 2) }) },
        }
      ),
      ding(
        'vs-tropf',
        'Tropfrohr im Beet',
        'Braune Rohre auf der Erde geben jeder Wurzel ihr Wasser, Tropfen für Tropfen. Es verdunstet kaum etwas, die Blätter bleiben trocken, und für ein Beet reicht ein Zehntel vom Sprenger.',
        'tropf',
        [3, 1.2, 0.1],
        {
          gr: [['ein Beet', 3, 1.2], ['langes Beet', 6, 1.2], ['Doppelbeet', 4, 2.4]], // prettier-ignore
          lim: { w: [1, 10], d: [0.4, 4], h: [0.1, 0.1] },
          vs: {
            w: o => {
              const m = tropfReihen(o) * o.w;
              return { m, lh: VSWR.tropf(m).lh, bar: 1.5 };
            },
            // a vegetable bed in June asks for about 100 mm a month, the rain gives half of it: 2 litres on a square metre a day
            bedarf: o => [
              { id: 'giessen', name: 'Beet mit Tropfrohr', netz: 'kalt', l: Math.round(o.w * o.d * 2), wann: 'immer', monate: [4, 5, 6, 7, 8] }, // prettier-ignore
            ],
          },
        }
      ),
    ];
    return L;
  };
  // litres an hour and the pressure a sprinkler wants for its reach (assumed after usual impact sprinklers with a 4 mm nozzle)
  const REGNER = {
    5: { r: 5, lh: 500, bar: 1.5 },
    8: { r: 8, lh: 800, bar: 2 },
    10: { r: 10, lh: 1100, bar: 3 },
    12: { r: 12, lh: 1500, bar: 4 },
  };

  // ---------------------------------------------------------------- the year ----------------------------------------------------------------
  function start(N) {
    const Z = {
      pumpen: [],
      l: 0,
      voll: 0,
      regenL: 0,
      regenVoll: 0,
      dach: 0,
      filter: 0,
      filterW: 0,
      heute: 0,
      tag: -1,
      warm: null,
      ofen: 0,
      sonne: 0,
      sonneT: 12,
      kan: 0, // canisters: litres, what is in them, since when, was somebody there an hour ago
      kanVoll: 0,
      kanTag: -9,
      warDa: 0,
    };
    let ofen = 0;
    for (const k of N.knoten.values()) {
      const w = k.w || {};
      if (k.gewerk === 'wasser') {
        if (k.art === 'pumpe')
          Z.pumpen.push({
            id: k.id,
            lh: w.lh || 600,
            W: w.W || 0,
            hand: !!w.hand,
            frost: !!w.frost || (!!k.im && !k.heute),
          });
        else if (k.art === 'tank') Z.l += w.l || 0;
        else if (k.art === 'kanister') Z.kan += w.l || 0;
        else if (k.art === 'regen') {
          Z.regenL += w.l || 0;
          // one side of the nearest building's roof drains into it
          let best = null;
          for (const h of N.haus || []) {
            const d = Math.hypot(h.p[0] - k.p[0], h.p[1] - k.p[1]);
            if (!best || d < best.d) best = { d, a: h.flaeche / 2 };
          }
          if (best && best.d < 12) Z.dach += best.a;
        } else if (k.art === 'filter') {
          if ((w.lTag || 0) > Z.filter)
            [Z.filter, Z.filterW, Z.filterId, Z.filterF] = [w.lTag, w.tisch ? 0 : w.W || 0, k.id, w];
        } else if (k.art === 'boiler')
          Z.warm = { id: k.id, art: w.heizung || 'ofen', lTag: w.lTag || 80, frei: !k.im && !k.heute && !k.gedacht };
        else if (k.art === 'dusche' && w.sonne) Z.sonne += w.l;
      }
      if (k.gewerk === 'waerme' && w.warmwasser) ofen = Math.max(ofen, w.warmwasser);
    }
    if (ofen && !Z.warm) Z.warm = { id: null, art: 'tauscher', lTag: ofen };
    Z.voll = Z.l;
    Z.regenVoll = Z.regenL / 2;
    // the fastest pump that needs nobody first
    Z.pumpen.sort((a, b) => a.hand - b.hand || b.lh - a.lh);
    return Z;
  }
  function rechne(Z, W, x) {
    const R = { bedarf: 0, gedeckt: 0, trink: 0, trinkDa: 0, warm: 0, warmDa: 0, regen: 0, strom: [] };
    if (x.d !== Z.tag) {
      Z.tag = x.d;
      Z.heute = 0; // litres of drinking water filtered today
      Z.warmHeute = 0;
    }
    let garten = 0,
      kalt = 0;
    for (const q of x.lasten) {
      if (q.e.netz === 'trink') R.trink += q.l;
      else if (q.e.netz === 'warm') R.warm += q.l;
      else if (q.e.id === 'giessen' || q.e.id === 'sprengen') garten += q.l;
      else kalt += q.l;
    }
    const frost = x.monat.Tmin < 0.5; // the months in which everything not laid frost-proof is emptied
    // rain into the butt at the downpipe; from there into the beds first
    if (Z.regenL) {
      if (frost) Z.regenVoll = 0;
      else {
        R.regen = Math.min(Z.regenL - Z.regenVoll, VSWR.regen(Z.dach, W.regen || 0));
        Z.regenVoll += R.regen;
      }
    }
    const ausRegen = Math.min(Z.regenVoll, garten);
    Z.regenVoll -= ausRegen;
    // the column in the sun: black, 0.7 m² of it face the sky, it loses 8 W/m²K over 1.3 m²
    let sonnig = 0;
    if (Z.sonne) {
      const n = Z.sonne / 35;
      if (frost) Z.sonneT = W.T;
      else {
        Z.sonneT += (0.7 * 0.75 * (W.G || 0) - 8 * 1.3 * (Z.sonneT - W.T)) / (35 * 1.163);
        Z.sonneT = Math.max(Math.min(Z.sonneT, 60), Math.min(W.T, 5));
        sonnig = Math.min(R.warm, VSWR.mischen(35, Z.sonneT, 11, 37) * n);
        // cold water runs in after it
        if (sonnig > 0)
          Z.sonneT -= ((Z.sonneT - 11) * Math.min(1, sonnig / (35 * n))) / Math.max(1, (Z.sonneT - 11) / 26);
      }
    }
    // canisters come full from home with whoever arrives; who stays fetches new ones every third day
    let mit = 0;
    if (Z.kan) {
      const tag = (x.m || 0) * 30 + x.d;
      if (x.da > 0 && (!Z.warDa || Math.abs(tag - Z.kanTag) >= 3)) {
        Z.kanVoll = Z.kan;
        Z.kanTag = tag;
      }
      Z.warDa = x.da;
      mit = Math.min(Z.kanVoll, R.trink);
      Z.kanVoll -= mit;
    }
    const will = garten - ausRegen + kalt + R.trink - mit + R.warm,
      p = Z.pumpen.find(q => (!frost || q.frost) && (q.hand ? x.da > 0 : x.stromDa));
    let da = 0;
    if (p) {
      // by hand nobody pumps more than a quarter of an hour at a time
      da = Math.min(will + Math.max(0, Z.l - Z.voll), p.hand ? p.lh / 4 : p.lh);
      if (p.W && da > 0) R.strom.push({ ort: p.id, wh: (da / p.lh) * p.W, name: 'Pumpe' });
    }
    const ausTank = Math.min(Z.voll, Math.max(0, will - da));
    Z.voll = Math.min(Z.l, Z.voll - ausTank + Math.max(0, da - will));
    const v = will > 0 ? Math.min(1, (da + ausTank) / will) : 1;
    // drinking water: as much a day as the filter lets through; its lamp needs power
    if (Z.filter && (!Z.filterW || x.stromDa)) {
      R.trinkDa = Math.min((R.trink - mit) * v, Math.max(0, Z.filter - Z.heute));
      Z.heute += R.trinkDa;
      // (a membrane of the osmosis passes 114 litres an hour, the others 300)
      if (Z.filterW) {
        const f = Z.filterF,
          wh = ((f.fluss || 0) * R.trinkDa) / (f.fluss > 50 ? 114 : 300);
        if (wh > 0) R.strom.push({ ort: Z.filterId, wh, name: 'Filter' });
      }
    }
    R.trinkDa += mit;
    // hot water: first what the sun has heated, then the boiler
    let heiss = 0;
    const offen = Math.max(0, R.warm * v - sonnig);
    // (a boiler in the open stands empty in the frost months)
    if (Z.warm && offen > 0 && !(frost && Z.warm.frei)) {
      const a = Z.warm.art,
        geht = a === 'elektro' ? x.stromDa : a === 'tauscher' ? (x.waerme && x.waerme.gedeckt > 0) || (x.waerme && x.waerme.warmwasser > 0) : x.da > 0; // prettier-ignore
      if (geht) {
        heiss = Math.min(offen, Math.max(0, Z.warm.lTag - (Z.warmHeute || 0)));
        Z.warmHeute = (Z.warmHeute || 0) + heiss;
        if (a === 'elektro') R.strom.push({ ort: Z.warm.id, wh: 1000 * VSWR.warm(heiss, 10, 40), name: 'Boiler' });
      }
    }
    R.warmDa = Math.min(R.warm * v, sonnig + heiss);
    R.bedarf = garten + kalt + R.trink + R.warm;
    R.gedeckt = ausRegen + (garten - ausRegen + kalt) * v + R.trinkDa + R.warmDa;
    R.voll = Z.l ? Z.voll / Z.l : null;
    R.sonneT = Z.sonne ? Z.sonneT : null;
    return R;
  }

  // ---------------------------------------------------------------- the check ----------------------------------------------------------------
  // litres a minute a line has to carry: what the pump gives, or what stands at its end
  function fluss(N, von, nach) {
    const a = N.knoten.get(von && von[0]),
      b = N.knoten.get(nach && nach[0]),
      q = k =>
        !k || k.haus
          ? 20
          : k.art === 'pumpe'
            ? (k.w.lh || 1200) / 60
            : k.art === 'sprenger' || k.art === 'tropf'
              ? k.w.lh / 60
              : k.art === 'hahn' || k.art === 'tank'
                ? 15
                : k.art === 'dusche'
                  ? 10
                  : k.art === 'druck' || k.art === 'spuele'
                    ? 10
                    : 15;
    return Math.min(q(a), q(b));
  }
  const DI = { 20: 16, 25: 20.4, 32: 26, 15: 13, 40: 32.6 };
  function pruefe(N) {
    const L = [],
      je = {},
      sag = (lv, wo, text, warum) => L.push({ lv, wo, text, warum }),
      an = (id, netz) => N.kanten.some(e => e.netz === netz && ((e.von && e.von[0] === id) || (e.nach && e.nach[0] === id))),
      nachbar = (k, art) => [...N.knoten.values()].some(q => q !== k && q.art === art && q.gewerk === 'wasser' && ((k.im && k.im === q.im) || Math.hypot(q.p[0] - k.p[0], q.p[1] - k.p[1]) < 3)); // prettier-ignore
    for (const k of N.knoten.values()) if (k.gewerk === 'wasser') (je[k.art] = je[k.art] || []).push(k);
    const neu = art => (je[art] || []).filter(k => !k.heute && !k.gedacht);
    for (const k of neu('pumpe')) {
      const s = VSWR.saughoehe();
      if (!k.w.solar && k.w.tiefe > s)
        sag(2, k.id, `Die Pumpe saugt höchstens ${de(s)} m hoch, das Wasser steht ${de(k.w.tiefe)} m tief.`, 'Eine Pumpe über der Erde saugt mit der Kraft des Luftdrucks, mehr gibt er nicht her. Eine Tauchpumpe hängt im Wasser und drückt.'); // prettier-ignore
      sag(
        1,
        k.id,
        'Neuer Brunnen? Vorher im Landratsamt anzeigen.',
        `${VSWRECHT.brunnen.text} (${VSWRECHT.brunnen.quelle})`
      );
    }
    const winter = neu('pumpe').filter(k => !k.w.frost && !k.im);
    const leeren = [...winter, ...neu('regen'), ...neu('dusche').filter(k => !k.im && !k.w.sack), ...neu('hahn').filter(k => !k.w.frost), ...neu('spuele').filter(k => !k.im), ...neu('filter').filter(k => !k.im && !k.w.tisch), ...neu('druck').filter(k => !k.im), ...neu('boiler').filter(k => !k.im)]; // prettier-ignore
    if (leeren.length) {
      const f = VSWR.einfrieren({ da: 18, di: 15, ta: -10 });
      const namen = [...new Set(leeren.map(k => k.name))];
      sag(1, leeren[0].id, `Vor dem ersten Frost leeren: ${namen.slice(0, 3).join(', ')}${namen.length > 3 ? ' und mehr' : ''}.`, `Ein Kupferrohr im Freien ist bei −10 °C nach etwa ${Math.round(f.zu)} Stunden zugefroren, und Eis sprengt Rohr und Hahn. Tiefsten Punkt öffnen, alle Hähne auf.`); // prettier-ignore
    }
    for (const k of neu('filter')) {
      if (k.w.tisch) {
        if (!neu('filter').some(q => q.w.sperre))
          sag(1, k.id, 'Tischfilter: Brunnenwasser zum Trinken trotzdem abkochen.', 'Keramik hält Bakterien zurück, aber Viren, Nitrat und Metalle nicht sicher.'); // prettier-ignore
        continue;
      }
      if (k.w.sperre) {
        sag(
          1,
          k.id,
          'Erst das Labor, dann trinken.',
          `Nitrat und Uran schmeckt man nicht. ${VSWRECHT.trinken.text} (${VSWRECHT.trinken.quelle})`
        );
        if (k.w.W && !an(k.id, 'ac230') && !k.im) sag(2, k.id, 'Das UV-Licht hat keinen Strom.', 'Ohne Strom läuft das Wasser ungeschützt durch. Ein Magnetventil sperrt es, wenn die Lampe ausfällt.'); // prettier-ignore
      }
    }
    for (const k of neu('kanister'))
      sag(1, k.id, 'Kanister nach drei Tagen frisch füllen.', 'Im Schatten bleibt das Wasser so lange gut, in der Sonne wachsen schon am zweiten Tag Keime. Einmal im Monat mit heißem Wasser und Bürste ausspülen (Annahme nach üblicher Empfehlung).'); // prettier-ignore
    for (const k of neu('dusche').concat(neu('spuele'))) {
      const name = k.art === 'dusche' ? 'Dusche' : 'Spüle';
      if (!an(k.id, 'ab') && !nachbar(k, 'klaer'))
        sag(1, k.id, `${name}: Wohin läuft das Wasser?`, `Am besten in ein Schilfbeet. ${VSWRECHT.abwasser.text} (${VSWRECHT.abwasser.quelle})`); // prettier-ignore
      if (k.w.kabine && !an(k.id, 'warm') && !(je.boiler || []).length)
        sag(
          1,
          k.id,
          'Die Duschkabine hat noch kein warmes Wasser.',
          'Ein Badeofen mit 100 Litern reicht für vier bis fünf Duschen und braucht keinen Strom.'
        );
    }
    for (const k of neu('klaer'))
      sag(1, k.id, `Das Schilfbeet reicht für ${Math.max(1, Math.floor(k.w.leute))} ${Math.floor(k.w.leute) > 1 ? 'Personen' : 'Person'}.`, `${VSWRECHT.abwasser.text} (${VSWRECHT.abwasser.quelle})`); // prettier-ignore
    for (const k of neu('boiler'))
      if (
        k.w.heizung === 'tauscher' &&
        ![...N.knoten.values()].some(q => q.gewerk === 'waerme' && q.w && q.w.warmwasser) &&
        !an(k.id, 'heiz')
      )
        sag(
          2,
          k.id,
          'Der Speicher hat noch keine Wärmequelle.',
          'Er braucht einen Ofen mit Wassertasche und zwei Rohre, eines hin und eines zurück.'
        );
    for (const k of neu('boiler'))
      if (k.w.heizung === 'elektro')
        sag(1, k.id, 'Eine Dusche kostet im Boiler gut 1,2 kWh Strom.', 'So viel erntet ein Solarmodul mit 450 Watt an einem Sommertag in einer halben, im Dezember in fünf Tagen. Holz ist hier im Vorteil.'); // prettier-ignore
    for (const k of neu('sprenger')) {
      const lh = Math.max(0, ...(je.pumpe || []).filter(q => !q.w.hand).map(q => q.w.lh || 0), 0);
      if (lh < k.w.lh)
        sag(1, k.id, `Der Sprenger braucht ${k.w.lh} Liter in der Stunde, die Pumpe gibt ${Math.round(lh)}.`, 'Kleinere Wurfweite wählen, aus dem Tank mit Druckpumpe sprengen oder Tropfrohr legen, das braucht ein Zehntel.'); // prettier-ignore
    }
    // v25-praxis: a drip line or a sprinkler that hangs on a butt or a tank with no pump between: a metre of water is a tenth of a bar, they ask for fifteen to
    // twenty times as much – on paper the pipe is laid, in the bed nothing arrives
    for (const k of neu('tropf').concat(neu('sprenger'))) {
      const I = N.inseln(['kalt', 'trink']).find(i => i.knoten.some(q => q.id === k.id)),
        L_ = I ? I.knoten.filter(q => q !== k) : [];
      if (
        !L_.some(q => q.art === 'regen' || q.art === 'tank') ||
        L_.some(q => q.art === 'druck' || (q.art === 'pumpe' && !q.w.hand))
      )
        continue;
      const t = k.art === 'tropf';
      sag(
        2,
        k.id,
        t ? 'Das Tropfrohr hängt nur am Regenspeicher: Es kommt fast nichts an.' : 'Der Sprenger hängt nur am Regenspeicher: Er dreht sich nicht.',
        `Ein Meter Höhe gibt 0,1 bar, ${t ? 'das Rohr' : 'der Regner'} braucht ${de(k.w.bar || 1.5)} bar. ${t ? 'Einen Perlschlauch für Regentonnen nehmen und den Speicher einen Meter hoch stellen, oder eine kleine 12-Volt-Pumpe dazwischensetzen.' : 'An die Brunnenpumpe anschließen; das Regenwasser bleibt für die Gießkanne.'}`
      ); // prettier-ignore
    }
    for (const k of neu('tropf'))
      if (k.w.m > 60)
        sag(1, k.id, `${Math.round(k.w.m)} m Tropfrohr an einem Hahn sind viel.`, 'Am Ende kommt weniger an als am Anfang. Zwei Hälften nacheinander wässern, die Gießuhr hat zwei Ausgänge.'); // prettier-ignore
    for (const k of neu('toilette'))
      sag(
        1,
        k.id,
        'Kompost aus der Toilette zwei Jahre ruhen lassen.',
        'Dann sind Krankheitserreger abgestorben. Unter Bäume und Hecken geben, nicht ins Gemüsebeet (Annahme nach üblicher Empfehlung).'
      );
    // pressure along each pipe
    for (const e of N.kanten) {
      if (!['kalt', 'trink', 'warm'].includes(e.netz)) continue;
      const q = fluss(N, e.von, e.nach),
        v = VSWR.verlust(q, DI[e.q] || 20.4, e.laenge, 4);
      if (v > 0.5)
        sag(1, e.id, `Auf ${Math.round(e.laenge)} m gehen ${de(v)} bar Druck verloren.`, `Bei ${Math.round(q)} Litern in der Minute ist DN ${e.q} zu eng. Eine Stufe dicker, und der Verlust fällt auf rund ein Drittel.`); // prettier-ignore
      if (e.netz === 'warm' && e.laenge > 10)
        sag(1, e.id, `${Math.round(e.laenge)} m Warmwasserrohr: Es kommt lange kalt.`, `Darin stehen ${de(VSWR.r1(((Math.PI * ((DI[e.q] || 13) / 1000) ** 2) / 4) * e.laenge * 1000))} Liter, die jedes Mal auskühlen. Boiler und Dusche nah zusammenstellen.`); // prettier-ignore
    }
    return L;
  }
  // the size a pipe needs: no more than 0.4 bar lost
  function dn(N, netz, von, nach, laenge) {
    if (netz === 'ab') return 50;
    if (!['kalt', 'trink', 'warm'].includes(netz)) return null;
    const q = fluss(N, von, nach),
      G = netz === 'kalt' ? [20, 25, 32] : netz === 'trink' ? [15, 20, 25] : [15, 20];
    return G.find(d => VSWR.verlust(q, DI[d], laenge, 4) < 0.4 && VSWR.tempo(q, DI[d]) < 2) || G[G.length - 1];
  }
  // built, and the names of its phases with it
  const klein = Object.fromEntries(
    Object.entries(VSWBAU.klein).map(([id, f]) => [
      id,
      (K, T0, o, B) => {
        f(K, T0, o, B);
        B.phasen = VSWWERK.phasen(id, o);
      },
    ])
  );
  return { typen, klein, start, rechne, pruefe, dn, foerdern, fluss, REGNER, RECHT: VSWRECHT };
})();
if (typeof window !== 'undefined') window.VSWASSER = VSWASSER;
