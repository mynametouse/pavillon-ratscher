// ===================== natur-strom 5: power for the garden (VSTROM, pure) – the devices, the hour, the check =====================
// Falko, 22.12.2026: „Solarmodule … mit einer Powerstation … für die Werkstatt und für die Gebäude, aber auch für Sauna … die sollen verkabelt werden,
// und das ist natürlich alles elektrisch korrekt. Hier möchte ich verstehen, wie das funktioniert“. What the core (vs/vs_kern.js) calls: typen,
// klein, start, rechne, pruefe, quer (docs/features/natur-versorgung.md, „Schnittstellen“). The rules: vs_strom_rein.js, the products:
// vs_produkte_strom.js, the looks: vs_strom_bau.js.
//   schaltung(N, k)      how the modules of a field are wired to what they hang on: { M, S (VSELEK.passt), E the input, kante, fehlt }
//   messen(N, id, x)     what a meter would show at a device or a line at full sun: { titel, werte: [[name, value]], text }
//   EXT.je               true: an hour also says what every island does by itself (R.je) – for the meter held to a device (vs_strom_jetzt.js)
//   anzeige(typ, o)      where a device has its display, in its own frame
//   punkte(typ, o)       where a meter can be held on a device, in its own frame: [{ id, name, p, q, art }] – art 'V=' | 'V~' | 'A'
//   EXT.licht(N, k)      set by vs_strom_orte.js: the shade at a field of modules { l: [12][24] share of the beam, himmel: [12] } | null
import { VSWETTER } from './vs_wetter.js';
import { VSELEK as E } from './vs_strom_rein.js';
import { VSPSTROM as PR } from './vs_produkte_strom.js';
import { VSSBAU as BAU } from './vs_strom_bau.js';
import { VSSWERK } from './vs_strom_werk.js';
export const VSTROM = (() => {
  const EXT = { licht: null, je: false };
  const de = E.de,
    PV = 0.84; // heat, reflection, cable, controller (year's mean)
  const { MODUL, STATION, REGLER, AKKU, WR, WIND, MAEHER } = PR;
  // ---------------------------------------------------------------- what the devices are ----------------------------------------------------------------
  const WINKEL = { sommer: 25, jahr: 35, winter: 60, wand: 80 };
  const SYS = {
    12: { akku: 'a12', n: 1, regler: 'r100', wr: 'w12', u: 12 },
    48: { akku: 'a48', n: 1, regler: 'r150', wr: 'w48', u: 48 },
    '48x2': { akku: 'a48', n: 2, regler: 'r150', wr: 'w48', u: 48 },
    '48x2g': { akku: 'a48', n: 2, regler: 'r150', wr: 'w48g', u: 48 }, // natur-werkstrom: for the machines of the workshop
  };
  // (measures and connections of a field come from the builder itself, run with a kit that keeps nothing)
  const NICHTS = new Proxy({}, { get: () => () => {} }),
    MASS = new Map();
  function feldMass(o) {
    const k = [o.ort, o.anz, o.produkt, o.neig, o.hoch, o.traeger].join('|');
    if (!MASS.has(k))
      MASS.set(k, BAU[o.ort === 'dach' ? 'dach' : o.ort === 'wand' ? 'wand' : 'gestell'](NICHTS, o, MODUL[o.produkt]));
    return MASS.get(k);
  }
  // (only the larger stations take further batteries)
  const zusatz = o => (STATION[o.produkt].erweit && ['1', '2'].includes(o.zusatz) ? +o.zusatz : 0);
  const eingaenge = (typ, o) => {
    if (typ === 'vs-station') return STATION[o.produkt].ein;
    if (typ === 'vs-zentrale') {
      const s = SYS[o.sys],
        r = REGLER[s.regler];
      return (o.regler === '2' ? ['Laderegler links', 'Laderegler rechts'] : ['Laderegler']).map((name, i) => ({
        id: 'pv' + (i + 1),
        name,
        v: r.v,
        a: r.a,
        hart: r.hart,
        p: r.p[s.u],
        start: AKKU[s.akku].u + 5,
      }));
    }
    return [];
  };
  const typen = (H, FEST) => {
    const T = (id, name, art, text, w, d, h, x) =>
      Object.assign(
        {
          id,
          name,
          gruppe: x.gruppe || 'Strom',
          kind: 'klein',
          text,
          def: H(Object.assign({ w, d, h, dach: 'pergola', neig: 0, ueb: 0, regen: false }, x.def)),
          gr: [],
          lim: x.lim || { w: [w, w], d: [d, d], h: [h, h] },
          fest: FEST,
        },
        x.wahl ? { wahl: x.wahl } : {},
        { vs: Object.assign({ gewerk: 'strom', art }, VSSWERK[id], x.vs) }
      );
    const wahl = (k, name, L) => ({ k, name, opt: L.map(([id, n, text]) => ({ id, name: n, text: text || '' })) });
    return [
      T(
        'vs-modul',
        'Solarmodule',
        'modul',
        'Module auf einem Gestell. Über ein Dach gezogen, legen sie sich darauf; an eine Wand gezogen, hängen sie daran.',
        2.3,
        1.2,
        1.9,
        {
          def: {
            produkt: 'm440',
            anz: '2',
            ort: 'boden',
            winkel: 'winter',
            schalt: 'auto',
            traeger: 'holz',
            neig: 60,
            hoch: 0,
          },
          lim: { w: [0.4, 16], d: [0.1, 12], h: [0.1, 9] },
          wahl: [
            wahl(
              'anz',
              'Module',
              ['1', '2', '3', '4', '6', '8'].map(n => [n, n])
            ),
            wahl('winkel', 'Neigung', [
              ['sommer', '25°', 'am meisten im Sommer'],
              ['jahr', '35°', 'am meisten übers Jahr'],
              ['winter', '60°', 'am meisten im Winter, Schnee rutscht ab'],
              ['wand', '80°', 'fast senkrecht, als Sichtschutz'],
            ]),
            wahl('traeger', 'Gestell', [
              ['holz', 'Holz', 'selbst gebaut aus Kanthölzern, kostet ein Drittel'],
              ['stahl', 'Stahl', 'verzinkt, zum Verstellen, kommt fertig'],
            ]),
            wahl('schalt', 'Verkabelt', [
              ['auto', 'passend', 'wie es zum Gerät am besten passt'],
              ['reihe', 'alle in Reihe', 'die Volt addieren sich'],
              ['zwei', 'zwei Reihen', 'zwei Reihen nebeneinander'],
              ['neben', 'nebeneinander', 'die Ampere addieren sich'],
            ]),
          ],
          vs: {
            produkte: ['m440', 'm445', 'm100'],
            zahl: { neig: [0, 90, 1], hoch: [0, 8, 0.01] },
            ok: (o, r) => {
              r.ort = ['dach', 'wand'].includes(o.ort) ? o.ort : 'boden';
              for (const [k, L] of [
                ['anz', ['1', '2', '3', '4', '6', '8']],
                ['winkel', Object.keys(WINKEL)],
                ['traeger', ['stahl', 'holz']],
              ])
                if (L.includes(o[k])) r[k] = o[k];
              if (r.ort === 'boden') {
                r.neig = WINKEL[r.winkel];
                r.hoch = 0;
              }
              const q = feldMass(r);
              r.w = q.b;
              r.d = q.t;
              r.h = q.top;
            },
            anschl: o => {
              const S = BAU.lage(+o.anz),
                q = feldMass(o);
              return [{ id: 'pv', netz: 'pv', p: q.anschl, ein: false, max: MODUL[o.produkt].p * S.sp * S.re }];
            },
            w: o => ({ wp: MODUL[o.produkt].p * +o.anz, neig: o.neig, anz: +o.anz, produkt: o.produkt, ort: o.ort }),
          },
        }
      ),
      T(
        'vs-falt',
        'Faltmodul',
        'modul',
        'Zum Mitbringen: aufklappen, in die Sonne drehen, anstecken. Abends wieder hinein.',
        2.5,
        1.0,
        0.65,
        {
          def: { neig: 40 },
          vs: {
            anschl: [{ id: 'pv', netz: 'pv', p: [1.4, -0.5, 0.02], ein: false, max: 400 }],
            w: { wp: 400, neig: 40, anz: 1, produkt: 'falt', ort: 'boden' },
          },
        }
      ),
      T(
        'vs-station',
        'Powerstation',
        'station',
        'Akku, Laderegler und Wechselrichter in einem Gehäuse. Module anstecken, Geräte anstecken, fertig – das darf jeder.',
        0.5,
        0.4,
        0.45,
        {
          def: { produkt: 's1', zusatz: '0' },
          lim: { w: [0.3, 2.6], d: [0.2, 0.6], h: [0.2, 0.7] },
          wahl: [
            wahl('zusatz', 'Zusatzakkus', [
              ['0', 'keiner'],
              ['1', 'einer'],
              ['2', 'zwei'],
            ]),
          ],
          vs: {
            produkte: ['s1', 's2', 's3'],
            ok: (o, r) => {
              const S = STATION[r.produkt],
                n = zusatz(Object.assign({}, r, { zusatz: o.zusatz }));
              r.w = S.mass[0] + n * (S.mass[0] + 0.1) * 2 + 0.14;
              r.d = S.mass[1] + 0.1;
              r.h = S.mass[2] + 0.1;
            },
            anschl: o => {
              const S = STATION[o.produkt],
                [w, d, h] = S.mass;
              return S.ein
                .map((e, i) => ({
                  id: i ? 'pv2' : 'pv',
                  netz: 'pv',
                  p: [w * 0.24 - i * 0.08, -d / 2 - 0.06, 0.1 + h * 0.3],
                  ein: true,
                  max: e.p,
                }))
                .concat([
                  { id: 'ac', netz: 'ac230', p: [w * 0.12, d / 2 + 0.17, 0.02], ein: false, max: S.ac },
                  { id: 'dc', netz: 'dc12', p: [-w * 0.36, d / 2 + 0.05, 0.1 + h * 0.3], ein: false, max: 126 },
                ]);
            },
            w: o => {
              const S = STATION[o.produkt],
                n = zusatz(o);
              return {
                kwh: (S.wh + n * (S.zusatz ? S.zusatz.wh : 0)) / 1000,
                dod: 0.9,
                eta: 0.88,
                pv: S.ein.reduce((s, e) => s + e.p, 0),
                ac: S.ac,
                spitze: S.spitze,
                tragbar: true,
                leer: S.idle,
                ruhe: 1,
                laden: S.laden,
                heizt: false,
                produkt: o.produkt,
              };
            },
          },
        }
      ),
      T(
        'vs-zentrale',
        'Stromzentrale',
        'speicher',
        'Fest eingebaut und Schritt für Schritt zu sehen: Schalter, Laderegler, Sicherung, Akku, Wechselrichter, Verteiler. Im trockenen Raum an die Wand, draußen im eigenen Schrank.',
        1.3,
        0.5,
        2,
        {
          def: { sys: '48', regler: '1' },
          lim: { w: [1.3, 1.42], d: [0.5, 0.56], h: [2, 2.08] },
          wahl: [
            wahl('sys', 'Größe', [
              ['12', '12 V · 1,3 kWh', 'Licht, Laden, Pumpe'],
              ['48', '48 V · 4,8 kWh', 'dazu Kühlschrank und Maschinen'],
              ['48x2', '48 V · 9,6 kWh', 'auch zwei trübe Tage'],
              ['48x2g', '48 V · 9,6 kWh, 4 kW', 'auch für die Maschinen der Werkstatt'], // natur-werkstrom
            ]),
            wahl('regler', 'Laderegler', [
              ['1', 'einer', 'für ein Feld Module'],
              ['2', 'zwei', 'für zwei Felder, die verschieden zur Sonne stehen'],
            ]),
          ],
          vs: {
            ok: (o, r) => {
              r.sys = SYS[o.sys] ? o.sys : '48';
              r.regler = o.regler === '2' ? '2' : '1';
              // outside a room it stands in a cupboard of its own (vs/vs_strom_platz.js decides)
              r.schrank = o.schrank === true;
              [r.w, r.d, r.h] = r.schrank ? [1.42, 0.56, 2.08] : [1.3, 0.5, 2];
            },
            anschl: o => [
              ...(o.regler === '2' ? [0.42, 0.205] : [0.42]).map((x, i) => ({
                id: i ? 'pv2' : 'pv',
                netz: 'pv',
                p: [x, o.schrank ? -0.2 : -0.13, 1.93],
                ein: true,
                max: REGLER[SYS[o.sys].regler].p[SYS[o.sys].u],
              })),
              { id: 'wind', netz: SYS[o.sys].u === 12 ? 'dc12' : 'dc48', p: [0.6, -0.1, 0.9], ein: true, max: 400 },
              { id: 'ac', netz: 'ac230', p: [-0.55, -0.09, 0.09], ein: false, max: WR[SYS[o.sys].wr].ac },
              { id: 'dc', netz: SYS[o.sys].u === 12 ? 'dc12' : 'dc48', p: [-0.1, -0.1, 0.83], ein: false, max: 600 },
            ],
            w: o => {
              const s = SYS[o.sys],
                a = AKKU[s.akku],
                w = WR[s.wr];
              return {
                kwh: (a.wh * s.n) / 1000,
                dod: a.nutz,
                eta: w.wg * 0.96,
                pv: REGLER[s.regler].p[s.u] * (o.regler === '2' ? 2 : 1),
                ac: w.ac,
                spitze: w.spitze,
                tragbar: false,
                leer: w.idle,
                ruhe: w.eco + 1,
                laden: a.laden,
                heizt: a.heizt,
                fest: true,
                u: s.u,
              };
            },
          },
        }
      ),
      T(
        'vs-dose',
        'Steckdose im Garten',
        'steckdose',
        'Säule mit zwei Steckdosen für Rasenmäher, Pumpe oder Lichterkette. Spritzwassergeschützt, mit Klappe.',
        0.3,
        0.3,
        0.85,
        {
          vs: { anschl: [{ id: 'ac', netz: 'ac230', p: [0, -0.1, 0.05], ein: true, max: 3680 }], w: {} },
        }
      ),
      T(
        'vs-licht',
        'Gartenlicht',
        'licht',
        'Warmes Licht nach unten, 12 Volt: ungefährlich, das Kabel darf jeder selbst verlegen.',
        0.2,
        0.2,
        0.65,
        {
          def: { leuchte: 'poller' },
          lim: { w: [0.2, 0.2], d: [0.2, 0.2], h: [0.25, 0.7] },
          wahl: [
            wahl('leuchte', 'Leuchte', [
              ['poller', 'am Weg'],
              ['strahler', 'Strahler für einen Baum'],
            ]),
          ],
          vs: {
            ok: (o, r) => {
              r.leuchte = o.leuchte === 'strahler' ? 'strahler' : 'poller';
              r.h = r.leuchte === 'strahler' ? 0.3 : 0.65;
            },
            anschl: [{ id: 'dc', netz: 'dc12', p: [0.02, -0.09, 0.02], ein: true, max: 5 }],
            w: o => ({ W: o.leuchte === 'strahler' ? 5 : 4 }),
            bedarf: o => [
              {
                id: 'garten',
                name: 'Gartenlicht',
                netz: 'dc12',
                W: o.leuchte === 'strahler' ? 5 : 4,
                wh: (o.leuchte === 'strahler' ? 5 : 4) * 4,
                wann: 'abend',
              },
            ],
          },
        }
      ),
      T(
        'vs-maeher',
        'Mähroboter',
        'maehroboter',
        'Mäht von April bis Oktober jeden Tag ein bisschen. Braucht erstaunlich wenig Strom, aber abends Ruhe: Igel sind nachts unterwegs.',
        0.86,
        0.96,
        0.52,
        {
          // v25-roboter: on the shelf „Pflege“, a small green roof over the station (pflege/rob_maeher.js, gbau/gb_mehr_pflege.js)
          gruppe: 'Pflege',
          def: { produkt: 'draht', haus: 'gruen' },
          lim: { w: [0.6, 0.86], d: [0.8, 0.96], h: [0.31, 0.52] },
          wahl: [
            wahl('haus', 'Dach', [
              [
                'gruen',
                'Kleines Gründach',
                'Lärche, darauf Fetthenne. Hält Regen und Sonne von Akku und Ladekontakten fern.',
              ],
              ['ohne', 'Ohne Dach', 'Die Station steht frei auf dem Rasen.'],
            ]),
          ],
          vs: {
            ok: (o, r) => {
              const g = r.haus !== 'ohne';
              [r.w, r.d, r.h] = g ? [0.86, 0.96, 0.52] : [0.6, 0.8, 0.31];
            },
            produkte: ['draht', 'frei'],
            anschl: [{ id: 'ac', netz: 'ac230', p: [0, -0.38, 0.03], ein: true, max: 90 }],
            w: o => ({ W: 60, flaeche: MAEHER[o.produkt].flaeche, draht: MAEHER[o.produkt].draht }),
            bedarf: o => [
              {
                id: 'maehen',
                name: 'Mähroboter',
                netz: 'ac230',
                W: 60,
                wh: Math.round((MAEHER[o.produkt].kwhMonat * 1000) / 30),
                wann: 'immer',
                monate: [3, 4, 5, 6, 7, 8, 9],
              },
            ],
          },
        }
      ),
      T(
        'vs-wind',
        'Windrad',
        'wind',
        'Kleines Windrad auf einem abgespannten Mast. Ehrlich gerechnet: hier im Tal weht zu wenig Wind.',
        0.6,
        0.6,
        6.7,
        {
          def: { mast: '6' },
          vs: {
            anschl: [{ id: 'dc', netz: 'dc12', p: [0.12, 0.05, 0.03], ein: false, max: 350 }],
            w: { wind: 'k12' },
          },
        }
      ),
      T(
        'vs-wasserrad',
        'Wasserrad',
        'wasserrad',
        'Kleines Rad im Bach, Tag und Nacht ein paar Watt. Braucht Gefälle und eine Erlaubnis.',
        1.2,
        1.6,
        1.15,
        {
          def: { rad: '1.2', lps: 15, fall: 0.4 },
          vs: {
            zahl: { lps: [2, 80, 1], fall: [0.1, 1.5, 0.05] },
            anschl: [{ id: 'dc', netz: 'dc12', p: [0.18, 1.0, 0.03], ein: false, max: 200 }],
            w: o => ({ wasser: E.wasserrad(o.lps ?? 15, o.fall ?? 0.4).w }),
          },
        }
      ),
    ];
  };
  // ---------------------------------------------------------------- how they are built, what they take ----------------------------------------------------------------
  const stueck = (K, bez, n = 1, e = 'Stück') => K.fl('Versorgung', bez, n, e);
  const fertig = (B, q, x = {}) => {
    B.top = q.top;
    B.bare = !q.dach;
    B.info = {
      vs: Object.assign({ oben: !!q.dach }, q.dreh ? { dreh: q.dreh } : {}, q.wege ? { wege: q.wege } : {}, x),
    };
    return B;
  };
  const klein = {
    'vs-modul': (K, T0, o, B) => {
      const M = MODUL[o.produkt],
        n = +o.anz,
        q = BAU[o.ort === 'dach' ? 'dach' : o.ort === 'wand' ? 'wand' : 'gestell'](K, o, M);
      K.phase(1);
      if (o.ort === 'boden') {
        const b = Math.max(2, Math.round(q.b / 1.7) + 1);
        if (o.traeger === 'holz') stueck(K, 'Kanthölzer, Latten, Schlossschrauben für einen Bock', b);
        else stueck(K, 'Bodenständer für ein Modul, verzinkt, verstellbar', n);
        stueck(K, 'Gehwegplatten 40 × 40 als Ballast', (o.traeger === 'holz' ? 3 : 2) * b);
      } else stueck(K, (o.ort === 'dach' ? 'Dachhaken' : 'Wandkonsole') + ', Schienen und Klemmen je Modul', n, 'Satz');
      K.phase(2);
      stueck(K, M.name, n);
      K.phase(3);
      stueck(K, 'Verbindungskabel und Stecker', 1, 'Satz');
      return fertig(B, q);
    },
    'vs-falt': (K, T0, o, B) => {
      const q = BAU.falt(K, { neig: 40 }, MODUL.falt);
      stueck(K, MODUL.falt.name);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'vs-station': (K, T0, o, B) => {
      const S = STATION[o.produkt],
        n = zusatz(o),
        q = BAU.station(K, Object.assign({}, o, { zusatz: n }), S);
      K.phase(1);
      stueck(K, 'Lattenrost als Unterlage');
      K.phase(2);
      stueck(K, S.name);
      if (n) stueck(K, `Zusatzakku ${Math.round(S.zusatz.wh / 1000)} kWh`, n);
      return Object.assign(fertig(B, q), { bare: false });
    },
    'vs-zentrale': (K, T0, o, B) => {
      const s = SYS[o.sys],
        q = BAU.zentrale(K, o);
      K.phase(1);
      if (o.schrank) {
        stueck(K, 'Wetterschrank aus Lärche mit Blechdach, belüftet');
        stueck(K, 'Gehwegplatten unter dem Schrank', 4);
        stueck(K, 'Dämmung und kleine Heizmatte fürs Akkufach', 1, 'Satz');
      }
      stueck(K, o.schrank ? 'Tafel aus Faserzement, im Schrank' : 'Tafel aus Faserzement mit zwei Pfosten');
      K.phase(2);
      stueck(K, REGLER[s.regler].name, o.regler === '2' ? 2 : 1);
      if (o.regler === '2') stueck(K, 'Modulschalter und Sicherung für das zweite Feld', 1, 'Satz');
      stueck(K, AKKU[s.akku].name, s.n);
      stueck(K, WR[s.wr].name);
      stueck(K, 'Modulschalter, Hauptsicherungen, Sammelschienen', 1, 'Satz');
      K.phase(3);
      stueck(K, 'Batteriekabel, Kabelschuhe, Schrumpfschlauch', 1, 'Satz');
      stueck(K, 'Unterverteilung mit Fehlerstromschutz und Automaten', 1, 'Satz');
      stueck(K, 'Erdungsstab mit Erdungskabel', 1, 'Satz');
      stueck(K, 'Prüfung und Anschluss durch den Elektriker (geschätzt)', 1, 'Satz');
      return Object.assign(fertig(B, q), { bare: false });
    },
    'vs-dose': (K, T0, o, B) => {
      const q = BAU.dosensaeule(K);
      stueck(K, 'Steckdosensäule, zweifach, spritzwassergeschützt');
      stueck(K, 'Betonfundament 30 × 30');
      return fertig(B, q);
    },
    'vs-licht': (K, T0, o, B) => {
      const q = BAU.leuchte(K, o);
      stueck(K, o.leuchte === 'strahler' ? 'Gartenstrahler 12 V, 5 W' : 'Wegeleuchte 12 V, 4 W, Lärche');
      return Object.assign(fertig(B, q), { bare: false });
    },
    // ('vs-maeher': gbau/gb_mehr_pflege.js)
    'vs-wind': (K, T0, o, B) => {
      const q = BAU.windrad(K, o, WIND.k12);
      stueck(K, WIND.k12.name);
      K.phase(2);
      stueck(K, 'Mast 6 m mit Abspannung und Fundamenten', 1, 'Satz');
      return fertig(B, q);
    },
    'vs-wasserrad': (K, T0, o, B) => {
      const q = BAU.wasserrad(K, o);
      K.phase(2);
      stueck(K, 'Wasserrad aus Lärche mit Welle und Lagern');
      K.phase(3);
      stueck(K, 'Langsamlaufender Generator mit Laderegler');
      return Object.assign(fertig(B, q), { bare: false });
    },
  };
  // ---------------------------------------------------------------- modules and what they hang on ----------------------------------------------------------------
  const knoten = (N, v) => (v ? N.knoten.get(v[0]) : null);
  // the input at the other end of a field's line. A building in between: the largest device in it that charges
  function ziel(N, k) {
    const e = N.kanten.find(q => q.netz === 'pv' && (q.von[0] === k.id || q.nach[0] === k.id));
    if (!e) return null;
    const v = e.von[0] === k.id ? e.nach : e.von;
    let g = knoten(N, v),
      an = v[1];
    if (g && g.haus) {
      g = [...N.knoten.values()].filter(q => q.im === g.id && q.w && q.w.pv).sort((a, b) => b.w.pv - a.w.pv)[0] || null;
      an = 'pv';
    }
    if (!g) return { e, g: null, E: null };
    const L = eingaenge(g.typ, g.o || {});
    // (the station of today: its input is not known – a usual one, assumed)
    return {
      e,
      g,
      E:
        L[an === 'pv2' ? 1 : 0] ||
        (g.w && g.w.pv ? { id: 'pv', name: 'Solareingang', v: [11, 60], a: 15, p: g.w.pv, ann: true } : null),
    };
  }
  // [in a row, side by side] for a field: as chosen, or as it fits best
  function aufteilung(M, anz, schalt, Ein) {
    if (schalt === 'reihe') return [anz, 1];
    if (schalt === 'neben') return [1, anz];
    if (schalt === 'zwei') return anz % 2 ? [anz, 1] : [anz / 2, 2];
    if (!Ein) return [anz, 1];
    const w = E.wege(M, anz, Ein).find(q => !q.frei);
    if (w) return [w.n, w.par];
    return [Math.max(1, Math.floor(Math.sqrt(anz))), Math.ceil(anz / Math.max(1, Math.floor(Math.sqrt(anz))))];
  }
  function schaltung(N, k) {
    const M = MODUL[k.w.produkt];
    if (!M) return null;
    const z = ziel(N, k),
      Ein = z && z.E,
      [n, par] = aufteilung(M, k.w.anz || 1, (k.o && k.o.schalt) || 'auto', Ein);
    return {
      M,
      n,
      par,
      S: Ein ? E.passt(M, n, par, Ein) : E.strang(M, n, par),
      E: Ein || null,
      g: z && z.g,
      kante: z && z.e,
    };
  }
  // ---------------------------------------------------------------- the hours ----------------------------------------------------------------
  // islands: what is joined by wires (or stands in the same building, or takes a portable station along) shares sources, stores and loads
  const WINDW = new Map();
  const windWatt = (key, v) => {
    const k = key + Math.round(v * 10);
    if (!WINDW.has(k)) WINDW.set(k, (E.wind(WIND[key], Math.max(0.3, Math.round(v * 10) / 10)).kwh * 1000) / 8766);
    return WINDW.get(k);
  };
  function start(N) {
    const I = N.inseln(['pv', 'dc12', 'dc48', 'ac230']).map(q => {
      const G = q.knoten;
      const i = {
        ids: new Set(G.map(k => k.id)),
        mod: [],
        wind: [],
        wasser: 0,
        kwh: 0,
        ac: 0,
        pvMax: 0,
        eta: 0.88,
        leer: 0,
        ruhe: 0,
        wp: 0,
        frost: false,
        im: false,
        fach: false,
      };
      const kap = new Map(); // watts an input takes, shared by the fields on it
      for (const k of G) {
        const w = k.w || {};
        if (k.gewerk !== 'strom') continue;
        if (w.wp) {
          i.wp += w.wp;
          let max = 1e9,
            ein = null;
          if (w.produkt) {
            const s = schaltung(N, k);
            if (s && s.E) {
              // too many volts: nothing is left of the input · too few: it never starts
              max = s.S.lv > 1 ? 0 : s.S.pNutz;
              ein = s.g.id + ':' + s.E.id;
              kap.set(ein, s.E.p || 1e9);
            }
          }
          const L = EXT.licht && !k.heute && !k.gedacht ? EXT.licht(N, k) : null;
          i.mod.push({
            id: k.id,
            wp: w.wp,
            neig: w.neig ?? 35,
            az: k.suedAz ?? 180,
            schatten: w.schatten ?? 0,
            L,
            max,
            ein,
          });
        }
        if (w.wind) i.wind.push(w.wind);
        if (w.wasser) i.wasser += w.wasser;
        if (w.kwh) {
          i.kwh += w.kwh * (w.dod ?? 0.9);
          i.eta = w.eta ?? i.eta;
          i.leer = Math.max(i.leer, w.leer ?? 5); // W the inverter takes while something runs (of several one is on)
          i.ruhe += w.ruhe ?? 1.5; // … and the electronics alone
          if (!w.heizt && (!w.laden || w.laden[0] >= 0)) i.frost = true;
          if (k.o && k.o.schrank) i.fach = true;
          else if (k.im || k.heute) i.im = true;
        }
        if (w.pv) i.pvMax += w.pv;
        if (w.ac) i.ac += w.ac;
      }
      i.kap = kap;
      i.pvMax = i.pvMax || 1e9;
      i.voll = i.kwh * 0.7;
      return i;
    });
    return { I, kwh: I.reduce((s, i) => s + i.kwh, 0) };
  }
  // one hour: x.lasten [{ ort: node id, e: need, wh }], x.extra [{ ort, wh, name }] from the other trades
  function rechne(Z, W, x) {
    const R = { ernte: 0, moeglich: 0, bedarf: 0, gedeckt: 0, akku: 0, kalt: false };
    if (EXT.je) R.je = [];
    for (const i of Z.I) {
      const mod = R.je ? {} : null;
      let e = 0;
      const je = new Map();
      for (const m of i.mod) {
        const o = m.L ? { schatten: 1 - m.L.l[W.m][W.h], himmel: m.L.himmel[W.m] } : { schatten: m.schatten },
          w = Math.min((VSWETTER.flaeche(W, m.neig, m.az, o) / 1000) * m.wp * PV, m.max);
        if (mod) mod[m.id] = w;
        if (m.ein) je.set(m.ein, (je.get(m.ein) || 0) + w);
        else e += w;
      }
      for (const [k, w] of je) e += Math.min(w, i.kap.get(k));
      e = Math.min(e, i.pvMax);
      for (const k of i.wind) e += windWatt(k, W.wind);
      if (i.wasser && W.T > -6) e += i.wasser; // (ice stops it)
      e /= 1000; // kWh of this hour
      let b = 0;
      for (const l of x.lasten) if (i.ids.has(l.ort)) b += l.wh;
      for (const l of x.extra) if (i.ids.has(l.ort)) b += l.wh;
      b = b / 1000;
      const tm = (x.monat && x.monat.T) ?? W.T,
        // (outside in its cupboard: 1.2 W a degree through 4 cm of insulation round the battery – assumption)
        mat = i.fach && i.voll > 0.05 * i.kwh ? 1.2 * Math.max(0, 3 - Math.min(tm, W.T + 3)) : 0,
        still = i.kwh ? ((b > 0 ? i.leer : i.ruhe) + mat) / 1000 : 0;
      R.moeglich += e;
      // a lithium battery must not be charged under 0 °C. In a building nobody heats it is about as cold as the day outside, with somebody there warm
      const T = i.im ? (x.da ? 12 : tm + 2) : W.T,
        kalt = i.frost && !i.fach && i.kwh > 0 && T < 0;
      if (kalt) R.kalt = true;
      // straight from the module what fits, the rest through the store
      const direkt = Math.min(e, b),
        lade = kalt ? 0 : Math.min(e - direkt, (i.kwh - i.voll) / 0.95);
      i.voll += Math.max(0, lade) * 0.95;
      const hol = Math.min(b - direkt, Math.max(0, i.voll) * i.eta);
      i.voll = Math.max(0, i.voll - hol / i.eta - still);
      R.ernte += direkt + Math.max(0, lade);
      R.bedarf += b;
      R.gedeckt += i.kwh || i.wp || i.wasser || i.wind.length ? direkt + hol : 0;
      // natur-versorgung: where it is missing, for the play of a day: [{ orte, kwh }]
      const offen = b - (i.kwh || i.wp || i.wasser || i.wind.length ? direkt + hol : 0);
      if (offen > 1e-4) {
        const orte = x.lasten.concat(x.extra).filter(l => i.ids.has(l.ort) && l.wh > 0);
        (R.fehlt = R.fehlt || []).push({ orte: [...new Set(orte.map(l => l.ort))], kwh: offen });
      }
      R.akku += i.voll;
      if (R.je)
        R.je.push({
          ids: i.ids,
          kwh: i.kwh,
          wp: i.wp,
          voll: i.kwh ? i.voll / i.kwh : 0,
          da: e * 1000, // W the sun would give
          nimmt: (direkt + Math.max(0, lade)) * 1000, // … of them taken
          braucht: b * 1000,
          gibt: (direkt + hol) * 1000,
          laedt: Math.max(0, lade) * 1000 - (hol / i.eta + still) * 1000, // into the battery (+), out of it (−)
          kalt,
          mod,
        });
    }
    // loads no island reaches
    for (const l of x.lasten.concat(x.extra)) if (!Z.I.some(i => i.ids.has(l.ort))) R.bedarf += l.wh / 1000;
    R.voll = Z.kwh ? R.akku / Z.kwh : 0;
    return R;
  }
  // ---------------------------------------------------------------- wires ----------------------------------------------------------------
  const VOLT = { dc12: 12.8, dc48: 48, ac230: 230 };
  // what flows through a line at most: { u, i, w }
  function fluss(N, e) {
    const a = knoten(N, e.von),
      b = knoten(N, e.nach);
    if (e.netz === 'pv') {
      const k = a && a.art === 'modul' ? a : b && b.art === 'modul' ? b : null;
      if (!k || !k.w.produkt) return { u: 32, i: 10, w: 320, ann: true };
      const s = schaltung(N, k);
      return { u: s.S.vmp, i: s.S.imp, w: s.S.p, s };
    }
    const u = VOLT[e.netz] || 230,
      quelle = [a, b].find(k => k && (k.w.wind || k.w.wasser));
    if (quelle) {
      const w = quelle.w.wind ? WIND[quelle.w.wind].p : quelle.w.wasser;
      return { u, i: w / u, w };
    }
    // what may run at the far end at the same time: all of a building's light and small things and its largest machine
    const ende = [b, a].find(k => k && !(k.w && k.w.kwh)) || b,
      an = [ende].concat(ende && ende.haus ? [...N.knoten.values()].filter(k => k.im === ende.id) : []).filter(Boolean);
    let gross = 0,
      klein_ = 0;
    for (const k of an)
      for (const q of N.bedarf ? N.bedarf(k) : []) {
        if (q.netz !== 'ac230' && q.netz !== 'dc12') continue;
        const w = (q.W || (q.wh || 0) / 4) / (q.drei ? 3 : 1); // (planer: a third on each wire)
        if (w > gross) {
          klein_ += gross;
          gross = w;
        } else klein_ += w;
      }
    let w = gross + klein_;
    if (e.netz === 'ac230')
      w = Math.max(w, ende && ende.art === 'maehroboter' ? 60 : 1500); // (a socket invites: a kettle, a hand saw)
    else w = Math.max(w, 5);
    return { u, i: w / u, w };
  }
  function quer(N, netz, von, nach, laenge) {
    // (as it will be once the line lies there: how modules are joined depends on what they hang on)
    const kante = { id: 0, netz, von, nach },
      f = fluss(Object.assign({}, N, { kanten: N.kanten.concat(kante) }), kante),
      L = { pv: [4, 6, 10], dc12: [6, 10, 16, 25, 35], dc48: [16, 25, 35, 50], ac230: [1.5, 2.5, 4, 6, 10] }[netz];
    if (!L) return null;
    const best =
      L.find(q => E.leitung(laenge, f.i, f.u, q).proz <= (netz === 'pv' ? 2 : 3) && E.IZ[q] >= f.i * 1.25) ||
      L[L.length - 1];
    return netz === 'ac230' ? Math.max(2.5, best) : best; // (in the ground not under 2.5: it lies there for forty years)
  }
  // ---------------------------------------------------------------- the check ----------------------------------------------------------------
  // does somebody sleep in that building: the bungalow, a planned house with a bed in it
  function schlafen(N, id) {
    const h = N.knoten.get(id);
    if (!h || !h.haus) return false;
    if (h.wohnen && h.key) return true;
    const drin = (P, x, y) => {
      let r = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
          r = !r;
      return r;
    };
    return (N.items || []).some(
      it => /bett|matratze/i.test(it.typ) && (h.teile || [h.foot]).some(P => drin(P, it.x, it.y))
    );
  }
  function pruefe(N) {
    const out = [],
      add = (lv, wo, text, warum) => out.push({ lv, wo, text, warum }),
      alle = [...N.knoten.values()],
      strom = alle.filter(k => k.gewerk === 'strom' && !k.heute && !k.gedacht),
      haengt = k => N.kanten.some(q => q.von[0] === k.id || q.nach[0] === k.id);
    for (const k of strom) {
      const w = k.w || {};
      if (w.wp) {
        const s = schaltung(N, k);
        if (!s || !s.kante) {
          add(
            1,
            k.id,
            `${k.name}: noch an nichts angeschlossen.`,
            'Ein Modul braucht ein Kabel zum Laderegler oder zur Powerstation, sonst liefert es nichts.'
          );
        } else if (!s.E)
          add(
            2,
            k.id,
            `${k.name}: das Kabel endet an einem Gerät ohne Solareingang.`,
            'Module gehören an einen Laderegler oder an eine Powerstation. Direkt an Akku oder Steckdose angeschlossen, ist beides kaputt.'
          );
        else for (const q of s.S.saetze) if (q.lv) add(q.lv, k.id, `${k.name}: ${q.text}`, q.warum);
        if (w.ort === 'dach' && w.anz >= 4)
          add(
            1,
            k.id,
            `${de(w.anz * MODUL[w.produkt].kg * 1.2)} kg auf dem Dach.`,
            'Module mit Schienen wiegen rund 13 kg je Quadratmeter, dazu drückt der Schnee. Vorher die Sparren ansehen: trocken, gerade, kein Durchhang.'
          );
      }
      const eigen = !!(k.o && k.o.schrank); // it stands in its own cupboard
      if (w.kwh && !k.im && !eigen)
        add(
          2,
          k.id,
          `${k.name} steht im Freien.`,
          'Regen und Frost zerstören Akku und Wechselrichter. Sie gehören in ein trockenes Gebäude, am besten in eines, das nicht durchfriert.'
        );
      else if (w.kwh && !w.heizt && !eigen && !(N.knoten.get(k.im) || {}).wohnen)
        add(
          1,
          k.id,
          `${k.name}: lädt unter 0 °C nicht.`,
          'Lithium-Akkus nehmen im Frost keinen Strom an, das Gerät sperrt von selbst. Ein gedämmter Kasten oder ein Platz im beheizten Haus hilft; Strom abgeben geht bis etwa −10 °C.'
        );
      if (w.fest && k.im && !eigen && schlafen(N, k.im))
        add(
          1,
          k.id,
          `${k.name}: steht dort, wo jemand schläft.`,
          'Fachleute stellen große Akkus nicht neben Schlafplätze und nicht in den Fluchtweg (Fachregeln der Deutschen Gesellschaft für Sonnenenergie). Besser sind ein Nebenraum oder ein belüfteter Schrank außen am Haus.'
        );
      if (k.typ === 'vs-zentrale' && (k.im || eigen))
        add(
          1,
          k.id,
          'Stromzentrale: Anschluss und Prüfung macht der Elektriker.',
          'Tafel bauen, Geräte anschrauben, Akku hinstellen darfst du. Verdrahten, Fehlerstromschutz, Erdung und Messen gehören einer Elektrofachkraft (DIN VDE 0100). 48 Volt Gleichstrom sind berührbar, aber ein Kurzschluss am Akku schmilzt Werkzeug.'
        );
      if (w.wind) {
        const y = E.wind(WIND[w.wind], VSWETTER.M.reduce((s, m) => s + m.wind, 0) / 12).kwh,
          m = VSWETTER.ertrag(60, 180).jahr * 0.44;
        add(
          1,
          k.id,
          `Windrad: rund ${de(y)} kWh im Jahr – ein Solarmodul für 90 € bringt ${de(m / 10) * 10}.`,
          'Der Ertrag wächst mit der dritten Potenz: halber Wind, ein Achtel Strom. Im Tal, zwischen Bäumen und Dächern, weht er zu schwach und in Wirbeln. Bis 10 m Höhe geht es in Thüringen meist ohne Bauantrag (§ 63 ThürBO).'
        );
      }
      if (w.wasser)
        add(
          1,
          k.id,
          `Wasserrad: ${de(w.wasser)} Watt, ${de((w.wasser * 24) / 1000, 1)} kWh am Tag – auch im Dezember.`,
          `Angenommen sind ${de(k.o.lps ?? 15)} Liter je Sekunde und ${de((k.o.fall ?? 0.4) * 100)} cm Gefälle: miss beides nach (Brett quer, Eimer, Uhr). Stauen und Ableiten brauchen eine Erlaubnis der unteren Wasserbehörde (§§ 8, 9 WHG), Fische müssen vorbeikommen. Bei starkem Frost steht es.`
        );
      if ((w.wind || w.wasser || k.art === 'steckdose' || k.art === 'licht' || k.art === 'maehroboter') && !haengt(k))
        add(1, k.id, `${k.name}: noch ohne Kabel.`, 'Eine Leitung zur Powerstation oder zum Gebäude ziehen.');
      if (k.art === 'modul' && k.o && k.o.ort === 'boden' && k.o.w > 9)
        add(
          1,
          k.id,
          'Länger als 9 m: dafür braucht es einen Bauantrag.',
          'Freistehende Solaranlagen bis 3 m Höhe und 9 m Gesamtlänge sind in Thüringen verfahrensfrei (§ 63 ThürBO). Im Außenbereich trotzdem vorher bei der Gemeinde fragen.'
        );
    }
    // two fields on one input must have the same volts
    const an = new Map();
    for (const k of strom)
      if (k.w && k.w.wp && k.w.produkt) {
        const s = schaltung(N, k);
        if (!s || !s.E) continue;
        const id = s.g.id + ':' + s.E.id;
        if (!an.has(id)) an.set(id, []);
        an.get(id).push([k, s]);
      }
    for (const L of an.values()) {
      if (L.length < 2) continue;
      const v = L.map(q => q[1].S.vmp),
        i = L.reduce((s, q) => s + q[1].S.isc, 0),
        Ein = L[0][1].E;
      if (Math.max(...v) > Math.min(...v) * 1.08)
        add(
          2,
          L[1][0].id,
          `Zwei Felder mit ${de(Math.min(...v))} und ${de(Math.max(...v))} V hängen am selben Eingang.`,
          'Nebeneinander geschaltet drückt das stärkere Feld seine Spannung auf, das schwächere liefert fast nichts. Beide gleich aufbauen oder auf zwei Eingänge verteilen.'
        );
      if (Ein.hart && i > Ein.hart)
        add(
          2,
          L[1][0].id,
          `Zusammen ${de(i)} A Kurzschlussstrom – der Regler verträgt ${de(Ein.hart)} A.`,
          'Ein zweiter Laderegler für das zweite Feld löst das.'
        );
    }
    // wires
    for (const e of N.kanten) {
      if (!['pv', 'dc12', 'dc48', 'ac230'].includes(e.netz)) continue;
      const f = fluss(N, e);
      if (!f.w) continue;
      const P = E.pruefeLeitung(e.laenge, f.i, f.u, e.q);
      if (P.lv)
        add(
          P.lv,
          e.id,
          `${{ pv: 'Modulkabel', dc12: '12-Volt-Kabel', dc48: '48-Volt-Kabel', ac230: 'Kabel 230 V' }[e.netz]}, ${de(e.laenge)} m: ${P.satz.text}`,
          P.satz.warum
        );
      if (e.netz === 'ac230' && e.weg === 'erde' && e.tief < 0.6)
        add(
          1,
          e.id,
          `230 Volt nur ${de(e.tief * 100)} cm tief.`,
          'Mindestens 60 cm, unter Fahrwegen 80 cm, Sandbett darunter und Warnband darüber – sonst trifft es irgendwann der Spaten.'
        );
    }
    // motors: does the largest machine start?
    for (const i of N.inseln(['dc12', 'dc48', 'ac230'])) {
      const q = i.knoten.filter(k => k.w && k.w.ac).sort((a, b) => b.w.spitze - a.w.spitze)[0];
      if (!q) continue;
      for (const k of i.knoten)
        for (const b of (N.bedarf ? N.bedarf(k) : []).concat(
          k.w && k.w.anlauf && !k.w.hand ? [{ name: k.name, W: k.w.W, anlauf: k.w.anlauf }] : []
        )) {
          if (!b.anlauf) continue;
          if (b.W > q.w.ac)
            add(
              2,
              q.id,
              `${b.name}: ${de(b.W)} W – ${q.name} gibt dauernd ${de(q.w.ac)} W.`,
              'Das Gerät schaltet sofort ab. Dafür braucht es einen größeren Wechselrichter.'
            );
          else if (b.anlauf > q.w.spitze)
            add(
              1,
              q.id,
              `${b.name}: beim Anlaufen rund ${de(b.anlauf)} W, ${q.name} schafft kurz ${de(q.w.spitze)} W.`,
              'Motoren ziehen im ersten Augenblick ein Mehrfaches. Ein Sanftanlauf davor (50 bis 250 €) hilft, oder ein größeres Gerät.'
            );
        }
    }
    // a portable station feeding a building's fixed wiring
    if (N.kanten.some(e => e.netz === 'ac230' && [e.von, e.nach].some(v => (knoten(N, v) || { w: {} }).w.tragbar)))
      add(
        1,
        null,
        'Powerstation am festen Kabel: der Fehlerstromschutz wirkt nicht von selbst.',
        'Ihr Ausgang ist nicht geerdet. Ein einzelnes Gerät ist so sicher; für mehrere zugleich braucht jedes weitere einen eigenen Schutzschalter mit 30 mA (DGUV Information 203-032). Für ein ganzes Gebäude ist die Stromzentrale der richtige Weg.'
      );
    return out;
  }
  // ---------------------------------------------------------------- the meter ----------------------------------------------------------------
  // what it shows held to a device or a line at noon on a clear day, and one sentence that says why
  function messen(N, id) {
    const e = N.kanten.find(q => q.id === id);
    if (e) {
      const f = fluss(N, e),
        P = E.pruefeLeitung(e.laenge, f.i, f.u, e.q),
        si0 = E.sicherung(f.i, e.q),
        si = e.netz === 'ac230' && si0 && si0 < 16 && E.IZ[e.q] >= 16 ? 16 : si0; // (a socket's circuit has 16 A)
      return {
        titel:
          { pv: 'Modulkabel', dc12: 'Kabel 12 Volt', dc48: 'Kabel 48 Volt', ac230: 'Kabel 230 Volt' }[e.netz] ||
          'Leitung',
        lv: P.lv,
        werte: [
          ['Spannung', `${de(f.u, f.u < 100 ? 1 : 0)} V`],
          ['Strom', `${de(f.i, 1)} A`],
          ['Leistung', `${de(f.w)} W`],
          ['Länge', `${de(e.laenge, 1)} m`],
          ['Querschnitt', `${de(e.q, e.q % 1 ? 1 : 0)} mm²`],
          ['Verlust', `${de(P.proz, 1)} %, ${de(P.verlust)} W Wärme`],
          ['Sicherung', si ? `${si} A` : 'Kabel zu dünn'],
        ],
        text: P.satz.text,
        warum: P.satz.warum,
      };
    }
    const k = N.knoten.get(id);
    if (!k || k.gewerk !== 'strom') return null;
    const w = k.w || {};
    if (w.produkt && MODUL[w.produkt]) {
      const s = schaltung(N, k),
        S = s.S;
      return {
        titel: `${w.anz} ${w.anz > 1 ? 'Module' : 'Modul'}, ${de(S.p)} W`,
        lv: S.lv || 0,
        werte: [
          [
            'Verkabelt',
            w.anz < 2
              ? 'ein Modul'
              : s.par < 2
                ? `${s.n} in Reihe`
                : s.n < 2
                  ? `${s.par} nebeneinander`
                  : `${s.par} Reihen zu je ${s.n}`,
          ],
          ['Spannung', `${de(S.vmp, 1)} V`],
          ['Strom', `${de(S.imp, 1)} A`],
          ['Leerlauf bei −15 °C', `${de(S.vocKalt)} V`],
        ].concat(s.E ? [['Eingang', `${de(s.E.v[0])}–${de(s.E.v[1])} V, ${de(s.E.a, 1)} A`]] : []),
        text: s.E ? S.saetze[0].text : 'Noch an nichts angeschlossen.',
        warum: s.E
          ? S.saetze[0].warum
          : 'In Reihe addieren sich die Volt, nebeneinander die Ampere. Was besser ist, bestimmt der Eingang des Geräts.',
      };
    }
    if (w.kwh)
      return {
        titel: k.name,
        lv: 0,
        werte: [
          ['Speicher', `${de(w.kwh, 1)} kWh, nutzbar ${de(w.kwh * (w.dod ?? 0.9), 1)}`],
          ['Dauerleistung', `${de(w.ac)} W`],
          ['Kurz beim Anlaufen', `${de(w.spitze)} W`],
          ['Solareingang', `${de(w.pv)} W`],
          ['Eigenverbrauch', `${de(w.leer)} W, solange 230 V an sind`],
        ],
        text: `Eigenverbrauch am Tag: ${de((w.leer * 24) / 1000, 2)} kWh, wenn man 230 V anlässt.`,
        warum:
          'Im Dezember ist das so viel, wie ein Modul an einem trüben Tag bringt. Licht und Handy über 12 V und USB betreiben, 230 V nur einschalten, wenn man sie braucht.',
      };
    return null;
  }
  // ---------------------------------------------------------------- where a meter is held ----------------------------------------------------------------
  function punkte(typ, o) {
    if (typ === 'vs-zentrale') {
      // (built through a mirror, moved back a little: vs_strom_bau.js zentrale)
      const dy = o.schrank ? -0.1 : -0.035,
        X = x => -x,
        y = -0.11 + dy;
      return [
        ...(o.regler === '2' ? [-0.42, -0.205] : [-0.42]).map((x, i) => ({
          id: i ? 'module2' : 'module',
          name: i ? 'Kabel vom zweiten Feld' : 'Kabel von den Modulen',
          art: 'V=',
          p: [X(x - 0.012), y + 0.016, 1.69],
          q: [X(x + 0.012), y + 0.016, 1.69],
        })),
        {
          id: 'sicherung',
          name: 'Hauptsicherung',
          art: 'V=',
          p: [X(-0.17), y + 0.046, 1.155],
          q: [X(-0.17), y + 0.046, 1.035],
        },
        {
          id: 'schiene',
          name: 'Sammelschiene',
          art: 'V=',
          p: [X(-0.05), y + 0.03, 0.93],
          q: [X(-0.05), y + 0.03, 0.83],
        },
        { id: 'strom', name: 'Kabel zum Akku', art: 'A', p: [X(-0.33), y + 0.012, 0.74], q: null },
        { id: 'dose', name: 'Steckdose', art: 'V~', p: [X(0.3805), y + 0.014, 1.17], q: [X(0.3995), y + 0.014, 1.17] },
      ];
    }
    if (typ === 'vs-station') {
      const S = STATION[o.produkt],
        [w, d, h] = S.mass,
        z = 0.1 + h * 0.4,
        x = w * 0.06 + Math.min(0.062, (w * 0.4) / (o.produkt === 's1' ? 2 : 4)),
        f = d / 2 + 0.004;
      return [
        {
          id: 'schiene',
          name: '12-Volt-Buchse',
          art: 'V=',
          p: [-w * 0.36, f, z - 0.025],
          q: [-w * 0.36 + 0.013, f, z - 0.025],
        },
        { id: 'dose', name: 'Steckdose', art: 'V~', p: [x - 0.0095, f, z], q: [x + 0.0095, f, z] },
      ];
    }
    if (typ === 'vs-modul' && o.ort === 'boden') {
      const a = feldMass(o).anschl;
      return [
        { id: 'module', name: 'Stecker der Module', art: 'V=', p: [a[0], a[1], a[2]], q: [a[0] - 0.05, a[1], a[2]] },
      ];
    }
    if (typ === 'vs-falt')
      return [{ id: 'module', name: 'Stecker des Faltmoduls', art: 'V=', p: [1.4, -0.5, 0.04], q: [1.36, -0.5, 0.04] }];
    if (typ === 'vs-dose')
      return [{ id: 'dose', name: 'Steckdose im Garten', art: 'V~', p: [-0.0095, 0.1, 0.6], q: [0.0095, 0.1, 0.6] }];
    if (typ === 'vs-licht')
      return [{ id: 'licht', name: 'Gartenlicht', art: 'V=', p: [0.02, -0.09, 0.05], q: [-0.01, -0.09, 0.05] }];
    if (typ === 'vs-wind')
      return [{ id: 'quelle', name: 'Kabel vom Windrad', art: 'V=', p: [0.05, 0.05, 0.9], q: [0.02, 0.05, 0.9] }];
    return [];
  }
  // its own display, in its frame: { p: the middle, b, h }
  function anzeige(typ, o) {
    if (typ === 'vs-zentrale') {
      const gross = o.sys !== '12';
      return {
        p: [-0.03, -0.11 + (o.schrank ? -0.1 : -0.035) + (gross ? 0.1435 : 0.1035), gross ? 1.68 : 1.6],
        b: gross ? 0.2 : 0.11,
        h: gross ? 0.13 : 0.075,
      };
    }
    if (typ === 'vs-station') {
      const [w, d, h] = STATION[o.produkt].mass,
        dh = Math.min(0.075, h * 0.24);
      return { p: [0, d / 2 + 0.0052, 0.1 + h * 0.8], b: w * 0.33, h: dh * 0.94 };
    }
    return null;
  }
  return {
    EXT,
    WINKEL,
    SYS,
    typen,
    klein,
    start,
    rechne,
    pruefe,
    quer,
    schaltung,
    eingaenge,
    fluss,
    messen,
    windWatt,
    punkte,
    anzeige,
  };
})();
if (typeof window !== 'undefined') window.VSTROM = VSTROM;
