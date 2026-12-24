// ===================== V25 maschinen: machines and furniture of a wood workshop (WSMASCH, pure – gathered by gb_mehr.js) =====================
// Falko, 23.12.2026: „die Werkstatt selbst soll bitte weiter flexibel ausgebaut werden können … die Blockbandsäge … würde ich gern individuell einstellen
// können, so wie alle anderen Geräte“. Every machine is a type of the catalogue (group „Werkstatt“, shelf „Technik“) in the sizes that are really sold.
// Beside what the catalogue wants each type carries `masch`, so that others can reckon with it (werk/platz.js, fert/*.js):
//   masch: { id, name, rang, masse(o), frei(o), technik(o) }
//   frame: the middle is 0/0, x along the width w, +y the front – where the person stands, −x on his right –, z up from the floor; metres
//   rang        its place in the way of the wood: lager zuschnitt hobel leim trocken plan fraes schleif oel regal neben
//   masse(o)  → { w, d, h }
//   frei(o)   → { flaechen: [{ art: 'person' | 'ein' | 'aus' | 'tuer', r: [x0, x1, y0, y1] }], op: [x, y], ein: [x, y], aus: [x, y], holz: [[x, y] …], lang }
//               reckoned with the longest piece one works on it (`lang`; o.lang overrides it); op: where one stands, ein/aus: where the wood comes and goes
//   technik(o) → { kw, volt: 230 | 400 | 0, anlauf, luft, stutzen, foerdert, db, kg, preis: [from, to], quelle, ann: [names of what is assumed] }
//               kw while it works · anlauf: how much more it draws while it starts · luft m³/h it needs, from its ports (stutzen, mm) at 20 m/s ·
//               foerdert m³/h a dust extractor blows free · db at the ear of the one who works, dB(A)
// Numbers are those of data sheets and shop pages (QU: which page, which day; no maker's name stands in the program), or they are said to be assumed (ann).
import { MODFORM } from '../werk/mod_form.js';
import { MODSAEGE } from '../werk/mod_saege.js';
import { MODZUSCHNITT } from '../werk/mod_zuschnitt.js';
import { MODSCHLEIF } from '../werk/mod_schleif.js';
import { MODNEBEN } from '../werk/mod_neben.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { MODGROSS } from '../werk/mod_gross.js';
import { MODSCHRITTE } from '../werk/mod_schritte.js';
import { MODROHR } from '../werk/mod_rohr.js';
import { VSWERK } from '../vs/vs_werk.js';
export const WSMASCH = (() => {
  const TAG = '23.12.2026',
    QU = {
      saege55:
        'Datenblatt eines Baumarkts zu einer Blockbandsäge mit 55 cm Durchlass (Benzin und 400 V), Preis von seiner Shopseite',
      saege66: 'Produktvergleich zu einer Blockbandsäge mit 66 cm Durchlass',
      saegek: 'Händlerangebot einer Blockbandsäge 2,2 kW mit 3 m Schienen',
      kapp: 'Produktseite eines Baumarkts zu einer Zug-Kappsäge 305 mm',
      format16: 'Produktseite eines Baumarkts zu einer Formatkreissäge mit 1,6 m Schiebetisch',
      format32: 'Datenblatt eines Maschinenhändlers zu einer Formatkreissäge mit 3,2 m Schiebetisch',
      tisch: 'Datenblatt eines Maschinenhändlers zu einer Tischkreissäge 254 mm mit Gusstisch',
      band: 'Prospekt eines Maschinenhändlers mit Bandsägen von 40 bis 90 cm Rollendurchmesser',
      hobel26: 'Datenblatt eines Baumarkts zu einer Abricht-Dickenhobelmaschine 26 cm',
      hobel41:
        'Datenblatt eines Baumarkts zu einer Abricht-Dickenhobelmaschine 41 cm, Preis von der Seite eines Elektronikversands',
      trommel41: 'Datenblatt eines Maschinenhändlers zu einem offenen Trommelschleifer 406 mm',
      trommel56: 'Datenblatt und Shopseite eines Baumarkts zu einem Trommelschleifer 56 cm',
      trommel64: 'Datenblatt und Angebot eines Händlers zu einem Trommelschleifer 64 cm mit zwei Walzen (24.12.2026)',
      breit: 'Marktübersicht einer Fachzeitschrift zu Breitbandschleifmaschinen (Preise ohne Mehrwertsteuer)',
      kanten:
        'Datenblatt eines Baumarkts zu einer Kantenschleifmaschine 3000 × 200 mm, Händlerangebot zu einer mit 2260 mm Band',
      bohr: 'Datenblatt eines Baumarkts zu einer Tischbohrmaschine 16 mm',
      luft: 'Datenblätter und Shopseite zweier Baumärkte zu Absauganlagen mit einem, zwei und drei Säcken',
      kompr: 'Datenblatt eines Baumarkts zu einem Kompressor mit 100-l-Kessel',
    },
    qu = (...k) => k.map(e => QU[e]).join('; ') + `, ${TAG}`,
    ANN = `Angenommen, ${TAG}`;
  const r2 = v => Math.round(v * 100) / 100,
    de = v => String(r2(v)).replace('.', ','),
    zahl = (v, L, d) => (L.includes(+v) ? +v : d),
    // what a port of so many mm carries at 20 m/s – the speed at which dry chips no longer settle in the pipe – in m³/h, to the nearest 10
    luft = S => Math.round(S.reduce((s, d) => s + (Math.PI / 4) * (d / 1000) ** 2 * 20 * 3600, 0) / 10) * 10,
    // a rectangle of floor that has to stay free
    f = (art, x0, x1, y0, y1) => ({ art, r: [r2(x0), r2(x1), r2(y0), r2(y1)] }),
    P = 0.9, // a person needs that much depth to work
    { max, min, round, abs, PI } = Math,
    lang = (o, d) => max(0.3, min(8, Number.isFinite(o.lang) ? o.lang : d));

  const L = [];
  // Below a machine is written down as one draws it from the front, x to the right. Who stands before it has −x on his right: so it is changed over once, here
  // and in its model (fest: not – the sawmill, its head parks at +x)
  const um = F => {
    const p = q => [r2(-q[0]) || 0, q[1]];
    return Object.assign(F, {
      flaechen: F.flaechen.map(e => ({ art: e.art, r: [r2(-e.r[1]) || 0, r2(-e.r[0]) || 0, e.r[2], e.r[3]] })),
      op: p(F.op),
      ein: p(F.ein),
      aus: p(F.aus),
    });
  };
  // a choice of the panel: its key, its name, the usual one, [value, word, more]
  const W = (k, name, def, opt, wenn) =>
    Object.assign(
      { k, name, def: String(def), opt: opt.map(([id, n, text]) => ({ id: String(id), name: n, text: text || '' })) },
      wenn ? { wenn } : {}
    );
  // the lacquer: what a machine of old, one of today, one of a joiner's shop wears
  const LACKE = [
    ['blaugrau', 'Blaugrau'],
    ['gruen', 'Resedagrün'],
    ['grau', 'Lichtgrau'],
    ['anthrazit', 'Anthrazit'],
  ];
  const mach = (id, name, rang, text, x) => {
    const M = Object.assign({ id, name, rang, text }, x),
      frei = M.frei;
    if (M.lack) M.wahl = [...(M.wahl || []), W('lack', 'Lack', M.lack, LACKE, M.lackWenn)];
    if (!M.fest) M.frei = o => um(frei(o));
    L.push(M);
  };
  // ---------------------------------------------------------------- the machines ----------------------------------------------------------------
  // the band sawmill: its rails come in pieces of 1, 1.5 and 2 m; the head needs 0.8 m to park, 0.4 m to run out
  const SCHIENEN = [2.5, 3.5, 4, 5, 5.5, 6.5, 7, 8],
    DURCH = [50, 60, 70, 80, 90];
  const saegeO = o => ({
    l: zahl(o.l, SCHIENEN, 4),
    durch: zahl(o.durch, DURCH, 70),
    antrieb: o.antrieb === 'strom' ? 'strom' : 'benzin',
    stand: ['fuesse', 'fahrgestell'].includes(o.stand) ? o.stand : 'kloetze',
  });
  // how far the head reaches to either side of the track's middle
  const saegeB = q => q.durch / 200 + 0.71;
  mach(
    'ws-blockbandsaege',
    'Blockbandsäge',
    'lager',
    'Sägt Bretter aus dem eigenen Stamm. Die Schienen kommen in Stücken, die Länge lässt sich jederzeit ändern.',
    {
      fest: true,
      wahl: [
        W(
          'l',
          'Schienen',
          4,
          SCHIENEN.map(l => [l, `${de(l)} m`, `Stämme bis ${de(l - 1.2)} m`])
        ),
        W(
          'durch',
          'Stamm bis',
          70,
          DURCH.map(d => [d, `${d} cm`])
        ),
        W('antrieb', 'Antrieb', 'benzin', [
          ['benzin', 'Benzin', 'läuft überall, laut'],
          ['strom', 'Strom', '400 Volt'],
        ]),
        W('stand', 'Steht auf', 'kloetze', [
          ['kloetze', 'Holzklötzen', 'wie heute'],
          ['fuesse', 'Stahlfüßen', 'zum Ausrichten mit Gewinde'],
          ['fahrgestell', 'Fahrgestell', 'zwei Räder und eine Deichsel'],
        ]),
      ],
      masse: o => {
        const q = saegeO(o);
        return { w: q.l, d: r2(2 * saegeB(q)), h: r2(1.2 + q.durch / 100) };
      },
      frei: o => {
        const q = saegeO(o),
          h = q.l / 2,
          d = saegeB(q),
          s = q.l - 1.2;
        return {
          flaechen: [
            f('person', -h, h, d, d + P), // one walks along with the head
            f('ein', -h, -h + s, -d - q.durch / 100 - 0.6, -d), // the logs lie at the back and are rolled on from there
            f('aus', -h, -h + s, d + P, d + P + 0.6), // the boards leave to the front
          ],
          op: [r2(h - 0.9), r2(d + 0.45)],
          ein: [r2(-h + s / 2), r2(-d - q.durch / 200 - 0.3)],
          aus: [r2(-h + s / 2), r2(d + P + 0.3)],
          lang: r2(s),
        };
      },
      technik: o => {
        const q = saegeO(o),
          i = DURCH.indexOf(q.durch),
          strom = q.antrieb === 'strom',
          fuss = Math.ceil(q.l),
          mehr = max(0, q.l - 4.3),
          stand = { kloetze: [0, 0, 0], fuesse: [12 * fuss, 40 * fuss, 70 * fuss], fahrgestell: [160, 900, 1800] }[
            q.stand
          ];
        return {
          kw: strom ? [5.5, 5.5, 7.5, 7.5, 11][i] : [8.2, 7.5, 9, 9, 11][i],
          volt: strom ? 400 : 0,
          anlauf: strom ? 5 : 1,
          luft: 0,
          stutzen: [],
          db: 89,
          kg: round((250 + 25 * q.l + max(0, q.durch - 55) * 4 + stand[0] - (strom ? 20 : 0)) / 5) * 5,
          preis: [
            [2100, 2800, 3300, 4500, 6000][i] + mehr * 130 + stand[1],
            [2900, 3500, 4800, 6500, 9000][i] + mehr * 200 + stand[2],
          ].map(v => round(v / 10) * 10),
          quelle: qu('saege55', 'saege66', 'saegek'),
          ann: i > 1 ? ['kw', 'kg', 'preis'] : ['kg', 'preis der Schienen und Füße'],
        };
      },
    }
  );

  // cutting to length: a mitre saw in the middle of a roller table with a rule and a stop
  const kappO = o => ({ links: zahl(o.links, [1, 2, 3], 2), rechts: zahl(o.rechts, [0, 1, 2, 3], 1) }),
    KAPPB = 0.86; // the saw's own place between the tables
  mach(
    'ws-kappsaege',
    'Kappsäge mit Rollentisch',
    'zuschnitt',
    'Längt Bretter und Leisten ab: auf die Rollen legen, an den Anschlag schieben, kappen. Jedes Stück wird gleich lang.',
    {
      lack: 'blaugrau',
      wahl: [
        W('links', 'Rollen links', 2, [
          [1, '1 m'],
          [2, '2 m'],
          [3, '3 m'],
        ]),
        W('rechts', 'Rollen rechts', 1, [
          [0, 'keine'],
          [1, '1 m'],
          [2, '2 m'],
          [3, '3 m'],
        ]),
      ],
      masse: o => {
        const q = kappO(o);
        return { w: r2(q.links + KAPPB + q.rechts), d: 0.9, h: 1.55 };
      },
      frei: o => {
        const q = kappO(o),
          h = (q.links + KAPPB + q.rechts) / 2,
          s = -h + q.links + KAPPB / 2, // the blade
          l = lang(o, q.links + 0.6),
          a = min(l, q.rechts + 1); // what is cut off is rarely longer than its table
        return {
          flaechen: [
            f('person', -h, max(s + 0.6, h), 0.45, 0.45 + P),
            f('ein', min(-h, s - l) - 0.1, -h, -0.35, 0.35),
            f('aus', h, max(h, s + a) + 0.1, -0.35, 0.35),
          ],
          op: [r2(s), 0.85],
          ein: [r2(s - l / 2), 0],
          aus: [r2(s + a / 2), 0],
          lang: r2(l),
        };
      },
      technik: o => {
        const q = kappO(o),
          m = q.links + q.rechts;
        return {
          kw: 2,
          volt: 230,
          anlauf: 1.5, // starts softly
          luft: luft([38]),
          stutzen: [38],
          db: 97,
          kg: round(21 + 12 + m * 14),
          preis: [520 + m * 90, 1350 + m * 200],
          quelle: qu('kapp'),
          ann: ['stutzen', 'db', 'Gewicht und Preis des Rollentischs'],
        };
      },
    }
  );

  // the sliding table saw: the slide runs its own length before and behind the blade
  const FORMAT = {
      1.6: { w: 2.2, kw: 3.1, kg: 147, bl: 1, preis: [2200, 2900] },
      2.6: { w: 3, kw: 4, kg: 450, bl: 1.25, preis: [4800, 8500] },
      3.2: { w: 3.35, kw: 4, kg: 600, bl: 1.25, preis: [6500, 12000] },
    },
    formatO = o => zahl(o.schlitten, [1.6, 2.6, 3.2], 2.6);
  mach(
    'ws-formatsaege',
    'Formatkreissäge',
    'zuschnitt',
    'Der Schiebetisch läuft neben dem Blatt: Kanten werden gerade und Winkel stimmen, auch bei ganzen Platten.',
    {
      lack: 'grau',
      wahl: [
        W('schlitten', 'Schiebetisch', 2.6, [
          [1.6, '1,6 m'],
          [2.6, '2,6 m'],
          [3.2, '3,2 m'],
        ]),
      ],
      masse: o => {
        const s = formatO(o);
        return { w: FORMAT[s].w, d: r2(s + 0.1), h: 1.5 };
      },
      frei: o => {
        const s = formatO(o),
          F = FORMAT[s],
          b = F.w / 2 - F.bl - 0.05, // the blade's line: the rip fence stands to its right
          d = (s + 0.1) / 2,
          l = lang(o, s);
        return {
          flaechen: [
            f('person', -F.w / 2, b + 0.7, d, d + max(P, l / 2 + 0.5)),
            f('ein', b - 1.1, b + 0.2, d, d + l / 2 + 0.15),
            f('aus', b - 1.1, F.w / 2, -d - l / 2 - 0.15, -d),
          ],
          op: [r2(b - 0.45), r2(d + 0.4)],
          ein: [r2(b - 0.45), r2(d + l / 4)],
          aus: [r2(b - 0.1), r2(-d - l / 4)],
          lang: r2(l),
        };
      },
      technik: o => {
        const s = formatO(o),
          F = FORMAT[s],
          st = s < 2 ? [100, 50] : [120, 80];
        return {
          kw: F.kw,
          volt: 400,
          anlauf: 5,
          luft: luft(st),
          stutzen: st,
          db: 88,
          kg: F.kg,
          preis: F.preis,
          quelle: qu('format16', 'format32'),
          ann: s === 2.6 ? ['stutzen', 'db', 'kg', 'preis'] : s < 2 ? ['stutzen', 'db'] : ['stutzen', 'db', 'preis'],
        };
      },
    }
  );

  // the table saw: on a folding stand as today, or with a cast table
  const tischO = o => {
      const k = o.art === 'klapp';
      return { klapp: k, breit: !k && String(o.breit ?? '1') === '1', schlitten: !k && String(o.schlitten) === '1' };
    },
    tischM = o => {
      const q = tischO(o);
      return q.klapp
        ? { w: 0.8, d: 0.75, h: 1.1 }
        : { w: r2(1 + (q.breit ? 0.6 : 0) + (q.schlitten ? 0.4 : 0)), d: q.schlitten ? 1.1 : 0.95, h: 1.05 };
    },
    // the blade's line on x: the slide lies to its left, the wide table to its right
    tischB = o => {
      const q = tischO(o);
      return q.klapp ? 0 : r2(-tischM(o).w / 2 + 0.42 + (q.schlitten ? 0.4 : 0));
    };
  mach(
    'ws-tischkreissaege',
    'Tischkreissäge',
    'zuschnitt',
    'Schneidet Leisten auf gleiche Breite. Mit Gusstisch steht sie ruhig, auf dem Klappgestell passt sie in jede Ecke.',
    {
      lack: 'blaugrau',
      lackWenn: o => o.art !== 'klapp', // the folding one is of yellow plastic
      wahl: [
        W('art', 'Bauart', 'guss', [
          ['guss', 'Gusstisch', 'schwer und ruhig'],
          ['klapp', 'Klappgestell', 'wie heute'],
        ]),
        W(
          'breit',
          'Verbreiterung',
          1,
          [
            [0, 'ohne'],
            [1, 'rechts 60 cm'],
          ],
          o => o.art !== 'klapp'
        ),
        W(
          'schlitten',
          'Schiebeschlitten',
          0,
          [
            [0, 'ohne'],
            [1, 'links'],
          ],
          o => o.art !== 'klapp'
        ),
      ],
      masse: tischM,
      frei: o => {
        const M = tischM(o),
          b = tischB(o),
          l = lang(o, tischO(o).klapp ? 1.2 : 2),
          d = M.d / 2;
        return {
          flaechen: [
            f('person', b - 0.75, b + 0.55, d, d + max(P, l + 0.35)),
            f('ein', b - 0.25, b + 0.45, d, d + l + 0.1),
            f('aus', b - 0.35, b + 0.55, -d - l - 0.1, -d),
          ],
          op: [r2(b - 0.35), r2(d + 0.4)],
          ein: [r2(b + 0.1), r2(d + l / 2)],
          aus: [r2(b + 0.1), r2(-d - l / 2)],
          lang: r2(l),
        };
      },
      technik: o => {
        const q = tischO(o),
          s = q.klapp ? [35] : [100, 30],
          b = q.breit ? 1 : 0,
          c = q.schlitten ? 1 : 0;
        return {
          kw: q.klapp ? 1.8 : 2.1,
          volt: 230,
          anlauf: q.klapp ? 3 : 5,
          luft: luft(s),
          stutzen: s,
          db: q.klapp ? 95 : 90,
          kg: q.klapp ? 32 : 131 + b * 14 + c * 22,
          preis: q.klapp ? [250, 700] : [1100 + b * 120 + c * 250, 2400 + b * 250 + c * 500],
          quelle: q.klapp ? ANN : qu('tisch'),
          ann: q.klapp ? ['kw', 'stutzen', 'db', 'kg', 'preis'] : ['db', 'preis', 'Gewicht der Anbauten'],
        };
      },
    }
  );

  // the band saw: its size is that of its wheels
  const BAND = {
      40: {
        w: 0.76,
        d: 0.75,
        h: 1.74,
        kw: 1.1,
        volt: 230,
        kg: 146,
        hoch: 205,
        breit: 385,
        st: 100,
        preis: [900, 1700],
      },
      50: {
        w: 0.93,
        d: 0.8,
        h: 1.93,
        kw: 1.5,
        volt: 400,
        kg: 210,
        hoch: 330,
        breit: 480,
        st: 100,
        preis: [1600, 2800],
      },
      60: {
        w: 1.13,
        d: 0.9,
        h: 2.12,
        kw: 2.2,
        volt: 400,
        kg: 275,
        hoch: 400,
        breit: 580,
        st: 100,
        preis: [2300, 4200],
      },
      70: { w: 1.26, d: 1, h: 2.28, kw: 3, volt: 400, kg: 400, hoch: 420, breit: 680, st: 120, preis: [3300, 6000] },
    },
    bandO = o => zahl(o.rolle, [40, 50, 60, 70], 50),
    // the blade stands to the right of the column, a hand's breadth from the frame's edge
    bandB = B => r2(B.w / 2 - 0.16);
  mach(
    'ws-bandsaege',
    'Bandsäge',
    'zuschnitt',
    'Für dicke Bohlen, Rundungen und dünnes Auftrennen. Leise, und wenig Holz wird zu Spänen.',
    {
      lack: 'gruen',
      wahl: [
        W('rolle', 'Rollen', 50, [
          [40, '40 cm', 'schneidet 20 cm hoch'],
          [50, '50 cm', 'schneidet 33 cm hoch'],
          [60, '60 cm', 'schneidet 40 cm hoch'],
          [70, '70 cm', 'schneidet 42 cm hoch'],
        ]),
      ],
      masse: o => {
        const B = BAND[bandO(o)];
        return { w: B.w, d: B.d, h: B.h };
      },
      frei: o => {
        const B = BAND[bandO(o)],
          l = lang(o, 1.5),
          d = B.d / 2,
          b = bandB(B);
        return {
          flaechen: [
            f('person', b - 0.7, b + 0.5, d, d + max(P, l + 0.2)),
            f('ein', b - 0.35, b + 0.25, d, d + l),
            f('aus', b - 0.35, b + 0.25, -d - l, -d),
          ],
          op: [r2(b - 0.1), r2(d + 0.4)],
          ein: [r2(b), r2(d + l / 2)],
          aus: [r2(b), r2(-d - l / 2)],
          lang: r2(l),
        };
      },
      technik: o => {
        const k = bandO(o),
          B = BAND[k];
        return {
          kw: B.kw,
          volt: B.volt,
          anlauf: 5,
          luft: luft([B.st, B.st]),
          stutzen: [B.st, B.st],
          db: 80,
          kg: B.kg,
          preis: B.preis,
          quelle: qu('band'),
          ann: k === 40 ? ['volt', 'db', 'preis'] : ['db', 'preis'],
          schnitthoehe: B.hoch,
          durchlass: B.breit,
        };
      },
    }
  );

  // planer and thicknesser in one: the fence stands at the back, one planes from the right to the left
  const HOBEL = {
      26: { w: 1.1, d: 0.65, h: 1.02, kw: 2.2, volt: 230, kg: 72, st: 100, db: 95, l: 1.5, preis: [700, 1300] },
      31: { w: 1.5, d: 0.85, h: 1.05, kw: 3, volt: 400, kg: 240, st: 120, db: 88, l: 2, preis: [2200, 3400] },
      41: { w: 1.8, d: 1, h: 1.1, kw: 5.5, volt: 400, kg: 420, st: 120, db: 82, l: 2.5, preis: [3900, 6500] },
    },
    hobelO = o => zahl(o.breite, [26, 31, 41], 31);
  mach(
    'ws-hobel',
    'Abricht- und Dickenhobel',
    'hobel',
    'Macht die erste Fläche gerade und die zweite genau parallel dazu. Danach passen Leisten dicht aneinander.',
    {
      lack: 'gruen',
      wahl: [
        W('breite', 'Hobelbreite', 31, [
          [26, '26 cm', 'für 230 Volt'],
          [31, '31 cm'],
          [41, '41 cm'],
        ]),
      ],
      masse: o => {
        const H = HOBEL[hobelO(o)];
        return { w: H.w, d: H.d, h: H.h };
      },
      frei: o => {
        const H = HOBEL[hobelO(o)],
          l = lang(o, H.l),
          h = H.w / 2,
          d = H.d / 2,
          u = max(0.2, l - h + 0.1); // so far the piece reaches over the table's end
        return {
          flaechen: [
            f('person', -h - 0.3, h + 0.5, d, d + P),
            f('ein', h, h + u, -0.3, d),
            f('aus', -h - u, -h, -0.3, d),
          ],
          op: [0.25, r2(d + 0.4)],
          ein: [r2(h + u / 2), 0],
          aus: [r2(-h - u / 2), 0],
          lang: r2(l),
        };
      },
      technik: o => {
        const k = hobelO(o),
          H = HOBEL[k];
        return {
          kw: H.kw,
          volt: H.volt,
          anlauf: 5,
          luft: luft([H.st]),
          stutzen: [H.st],
          db: H.db,
          kg: H.kg,
          preis: H.preis,
          quelle: k === 31 ? qu('hobel26', 'hobel41') : qu('hobel' + k),
          ann: k === 31 ? ['alles, zwischen den beiden Blättern'] : k === 26 ? ['preis'] : ['preis nach oben'],
        };
      },
    }
  );

  // the drum sander: the drum lies across (x), the wood runs from the front to the back
  const TROMMEL = {
      41: { w: 1.01, d: 0.95, h: 1.27, kw: 1.6, kg: 71, db: 85, kann: 81, preis: [900, 1500], ann: ['db', 'preis'] },
      56: { w: 1.1, d: 1.05, h: 1.25, kw: 1.5, kg: 118, db: 87, kann: 56, preis: [1700, 2200], ann: ['maße'] },
      64: {
        // (v31: the one in the workshop, Falko, 24.12.2026: two drums, 230 V)
        w: 1.14,
        d: 0.71,
        h: 1.32,
        kw: 2.1,
        kg: 195,
        db: 87,
        kann: 64,
        preis: [2600, 3000],
        ann: ['db'],
        zwei: true,
      },
    },
    trommelO = o => zahl(o.breite, [41, 56, 64], 64);
  mach(
    'ws-trommelschleifer',
    'Trommelschleifer',
    'plan',
    'Schleift verleimte Platten eben. Stirnholz nur in dünnen Zügen, sonst brennt es.',
    {
      lack: 'blaugrau',
      wahl: [
        W('breite', 'Breite', 64, [
          [41, '41 cm, offen', 'bis 81 cm in zwei Zügen'],
          [56, '56 cm'],
          [64, '64 cm, zwei Walzen', 'wie heute'],
        ]),
      ],
      masse: o => {
        const T = TROMMEL[trommelO(o)];
        return { w: T.w, d: T.d, h: T.h };
      },
      frei: o => {
        const T = TROMMEL[trommelO(o)],
          l = lang(o, 1),
          d = T.d / 2,
          h = T.w / 2;
        return {
          flaechen: [
            f('person', -h, h + 0.2, d, d + max(P, l + 0.2)),
            f('ein', -h, h - 0.15, d, d + l),
            f('aus', -h, h - 0.15, -d - l, -d),
          ],
          op: [0.35, r2(d + 0.4)],
          ein: [-0.05, r2(d + l / 2)],
          aus: [-0.05, r2(-d - l / 2)],
          lang: r2(l),
        };
      },
      technik: o => {
        const k = trommelO(o),
          T = TROMMEL[k];
        return {
          kw: T.kw,
          volt: 230,
          anlauf: 5,
          luft: luft(T.zwei ? [100, 100] : [100]),
          stutzen: T.zwei ? [100, 100] : [100],
          db: T.db,
          kg: T.kg,
          preis: T.preis,
          quelle: qu('trommel' + k),
          ann: T.ann,
          breite: T.kann,
          vorschub: T.zwei ? [1.8, 7.3] : [0, 3],
        };
      },
    }
  );

  // the wide belt sander: for a firm that sands every day
  const BREIT = {
      65: { w: 1.25, d: 1.5, h: 1.9, kw: 7.5, kg: 900, preis: [9000, 16000], st: [120, 120] },
      95: { w: 1.45, d: 1.7, h: 2, kw: 11, kg: 1500, preis: [16000, 27000], st: [150, 150] },
      110: { w: 1.6, d: 1.9, h: 2.05, kw: 15, kg: 1900, preis: [22900, 37500], st: [160, 160] },
    },
    breitO = o => zahl(o.breite, [65, 95, 110], 65);
  mach(
    'ws-breitband',
    'Breitbandschleifer',
    'plan',
    'Schleift eine Platte in einem Zug fertig. Braucht 400 Volt, Druckluft und eine große Absaugung.',
    {
      lack: 'grau',
      wahl: [
        W('breite', 'Breite', 65, [
          [65, '65 cm'],
          [95, '95 cm'],
          [110, '110 cm'],
        ]),
      ],
      masse: o => {
        const B = BREIT[breitO(o)];
        return { w: B.w, d: B.d, h: B.h };
      },
      frei: o => {
        const B = BREIT[breitO(o)],
          l = lang(o, 1.5),
          d = B.d / 2,
          h = B.w / 2;
        return {
          flaechen: [
            f('person', -h, h, d, d + max(1.1, l + 0.3)),
            f('ein', -h + 0.1, h - 0.1, d, d + l),
            f('aus', -h + 0.1, h - 0.1, -d - l, -d),
          ],
          op: [r2(h - 0.3), r2(d + 0.45)],
          ein: [0, r2(d + l / 2)],
          aus: [0, r2(-d - l / 2)],
          lang: r2(l),
        };
      },
      technik: o => {
        const k = breitO(o),
          B = BREIT[k];
        return {
          kw: B.kw,
          volt: 400,
          anlauf: 3, // star-delta
          luft: k === 110 ? 3100 : luft(B.st),
          stutzen: B.st,
          db: 82,
          kg: B.kg,
          preis: B.preis,
          quelle: qu('breit'),
          ann: k === 110 ? ['stutzen', 'db'] : ['kw', 'stutzen', 'db', 'kg', 'preis', 'maße'],
          druckluft: 6,
        };
      },
    }
  );

  // the edge sander: a belt standing upright, it swings up and down
  const KANTE = {
      2260: { w: 1.35, d: 0.75, h: 1.1, kw: 1.1, volt: 230, kg: 99, st: 100, preis: [890, 1400] },
      3000: { w: 1.68, d: 0.93, h: 1.2, kw: 3, volt: 400, kg: 284, st: 120, preis: [2300, 3900] },
    },
    kantO = o => zahl(o.band, [2260, 3000], 2260);
  mach(
    'ws-kantenschleifer',
    'Kantenschleifer',
    'schleif',
    'Ein breites Band läuft senkrecht und schwingt dabei: Kanten und Rundungen werden glatt, ohne Riefen.',
    {
      lack: 'blaugrau',
      wahl: [
        W('band', 'Band', 2260, [
          [2260, '226 cm', 'für 230 Volt'],
          [3000, '300 cm'],
        ]),
      ],
      masse: o => {
        const B = KANTE[kantO(o)];
        return { w: B.w, d: B.d, h: B.h };
      },
      frei: o => {
        const B = KANTE[kantO(o)],
          l = lang(o, 1),
          h = B.w / 2,
          d = B.d / 2;
        return {
          flaechen: [
            f('person', -h, h + 0.3, d, d + P),
            f('ein', h, h + l / 2, 0, d + 0.4),
            f('aus', -h - l / 2, -h, 0, d + 0.4),
          ],
          op: [0, r2(d + 0.4)],
          ein: [r2(h + l / 4), r2(d + 0.1)],
          aus: [r2(-h - l / 4), r2(d + 0.1)],
          lang: r2(l),
        };
      },
      technik: o => {
        const k = kantO(o),
          B = KANTE[k];
        return {
          kw: B.kw,
          volt: B.volt,
          anlauf: 5,
          luft: luft([B.st]),
          stutzen: [B.st],
          db: 84,
          kg: B.kg,
          preis: B.preis,
          quelle: qu('kanten'),
          ann: k === 2260 ? ['stutzen', 'db', 'maße'] : ['db', 'preis'],
        };
      },
    }
  );

  // the drill press: on a cabinet or on the floor
  const bohrO = o => o.art === 'tisch';
  mach(
    'ws-bohrmaschine',
    'Ständerbohrmaschine',
    'fraes',
    'Bohrt genau senkrecht: Löcher für Griffe und Füße, mit dem Schleifzylinder auch Rundungen.',
    {
      lack: 'gruen',
      wahl: [
        W('art', 'Bauart', 'saeule', [
          ['saeule', 'auf dem Boden'],
          ['tisch', 'auf einem Schrank'],
        ]),
      ],
      masse: o => (bohrO(o) ? { w: 0.5, d: 0.6, h: 1.7 } : { w: 0.45, d: 0.7, h: 1.7 }),
      frei: o => {
        const l = lang(o, 0.6);
        return {
          flaechen: [
            f('person', -0.45, 0.45, 0.35, 0.35 + P),
            f('ein', 0.25, 0.25 + l, -0.2, 0.35),
            f('aus', -0.25 - l, -0.25, -0.2, 0.35),
          ],
          op: [0, 0.75],
          ein: [r2(0.25 + l / 2), 0.1],
          aus: [r2(-0.25 - l / 2), 0.1],
          lang: r2(l),
        };
      },
      technik: o => {
        const t = bohrO(o);
        return {
          kw: t ? 0.5 : 0.75,
          volt: 230,
          anlauf: 4,
          luft: 0,
          stutzen: [],
          db: 70,
          kg: t ? 83 : 85,
          preis: t ? [300, 620] : [450, 1100],
          quelle: qu('bohr'),
          ann: t ? ['db', 'preis', 'kg des Schranks'] : ['kw', 'db', 'kg', 'preis'],
        };
      },
    }
  );

  // dust: one bag, two, three – or a cyclone before a fine filter
  const SAUG = {
      1: { w: 0.95, d: 0.5, h: 1.8, kw: 0.55, volt: 230, foerdert: 1000, kg: 26, db: 75, st: [100], preis: [190, 400] },
      2: {
        w: 1.45,
        d: 0.6,
        h: 2.2,
        kw: 2.2,
        volt: 230,
        foerdert: 3880,
        kg: 52,
        db: 89,
        st: [100, 100, 100],
        preis: [420, 800],
      },
      3: {
        w: 2.15,
        d: 0.62,
        h: 2.3,
        kw: 3.8,
        volt: 400,
        foerdert: 4560,
        kg: 101,
        db: 87,
        st: [180],
        preis: [900, 1700],
      },
      zyklon: {
        w: 1.1,
        d: 0.9,
        h: 2.3,
        kw: 2.2,
        volt: 230,
        foerdert: 2400,
        kg: 140,
        db: 80,
        st: [160],
        preis: [1900, 3600],
      },
    },
    saugO = o => (SAUG[o.groesse] ? String(o.groesse) : '2');
  mach(
    'ws-absaugung',
    'Absaugung',
    'neben',
    'Holt Späne und Staub gleich an der Maschine weg. Eichenstaub gehört in den Sack, nicht in die Lunge.',
    {
      lack: 'blaugrau',
      wahl: [
        W('groesse', 'Größe', 2, [
          [1, 'ein Sack', 'rollt von Maschine zu Maschine'],
          [2, 'zwei Säcke'],
          [3, 'drei Säcke', '400 Volt'],
          ['zyklon', 'Zyklon', 'Späne fallen in die Tonne, der Filter bleibt frei'],
        ]),
      ],
      masse: o => {
        const S = SAUG[saugO(o)];
        return { w: S.w, d: S.d, h: S.h };
      },
      frei: o => {
        const S = SAUG[saugO(o)],
          h = S.w / 2,
          d = S.d / 2;
        return {
          flaechen: [f('person', -h, h, d, d + 0.7)],
          op: [0, r2(d + 0.35)],
          ein: [r2(-h), 0],
          aus: [0, r2(d + 0.35)],
          lang: 0,
        };
      },
      technik: o => {
        const k = saugO(o),
          S = SAUG[k];
        return {
          kw: S.kw,
          volt: S.volt,
          anlauf: 5,
          luft: 0,
          stutzen: S.st,
          foerdert: S.foerdert, // blowing free; through pipes and a used filter about half of it arrives (assumed)
          db: S.db,
          kg: S.kg,
          preis: S.preis,
          quelle: k === 'zyklon' ? ANN : qu('luft'),
          ann: k === 'zyklon' ? ['alles'] : k === '1' ? ['kw', 'foerdert', 'db'] : ['preis'],
        };
      },
    }
  );

  // compressed air
  const KESSEL = {
      24: { w: 0.6, d: 0.35, h: 0.6, kw: 0.75, kg: 24, db: 65, l: 90, preis: [150, 330] },
      50: { w: 0.78, d: 0.4, h: 0.72, kw: 1.5, kg: 40, db: 92, l: 150, preis: [190, 450] },
      100: { w: 1.04, d: 0.43, h: 0.77, kw: 2.2, kg: 52, db: 95, l: 200, preis: [330, 700] },
    },
    kesselO = o => zahl(o.kessel, [24, 50, 100], 50);
  mach(
    'ws-kompressor',
    'Kompressor',
    'neben',
    'Druckluft zum Ausblasen, Nageln und Spannen. Der große steht am besten vor der Tür.',
    {
      wahl: [
        W('kessel', 'Kessel', 50, [
          [24, '24 l, leise'],
          [50, '50 l'],
          [100, '100 l'],
        ]),
      ],
      masse: o => {
        const S = KESSEL[kesselO(o)];
        return { w: S.w, d: S.d, h: S.h };
      },
      frei: o => {
        const S = KESSEL[kesselO(o)],
          d = S.d / 2;
        return {
          flaechen: [f('person', -S.w / 2, S.w / 2, d, d + 0.6)],
          op: [0, r2(d + 0.3)],
          ein: [0, r2(d + 0.3)],
          aus: [0, r2(d + 0.3)],
          lang: 0,
        };
      },
      technik: o => {
        const k = kesselO(o),
          S = KESSEL[k];
        return {
          kw: S.kw,
          volt: 230,
          anlauf: 6,
          luft: 0,
          stutzen: [],
          db: S.db,
          kg: S.kg,
          preis: S.preis,
          quelle: qu('kompr'),
          ann: k === 100 ? ['preis'] : ['kw', 'db', 'kg', 'abgabe', 'preis'],
          abgabe: S.l, // l/min at 4 bar
        };
      },
    }
  );

  // ---------------------------------------------------------------- without a motor ----------------------------------------------------------------
  // what one builds or buys once: no current, no air; weights and prices assumed
  const still = (kg, von, bis) => ({
      kw: 0,
      volt: 0,
      anlauf: 1,
      luft: 0,
      stutzen: [],
      db: 0,
      kg: round(kg),
      preis: [round(von / 10) * 10, round(bis / 10) * 10],
      quelle: ANN,
      ann: ['kg', 'preis'],
    }),
    vorn = (w, d, tief = P) => [f('person', -w / 2, w / 2, d / 2, d / 2 + tief)];

  const bankO = o => zahl(o.l, [1.5, 1.8, 2.1], 1.8);
  mach(
    'ws-hobelbank',
    'Hobelbank',
    'schleif',
    'Hier wird gespannt, gefast, geschliffen und geölt. Schwer genug, dass nichts wackelt.',
    {
      wahl: [
        W('l', 'Länge', 1.8, [
          [1.5, '1,5 m'],
          [1.8, '1,8 m'],
          [2.1, '2,1 m'],
        ]),
      ],
      masse: o => ({ w: bankO(o), d: 0.75, h: 0.9 }),
      frei: o => {
        const w = bankO(o);
        return {
          flaechen: vorn(w + 0.3, 0.75, 1),
          op: [0, 0.8],
          ein: [r2(w / 2 - 0.3), 0.5],
          aus: [r2(-w / 2 + 0.3), 0.5],
          lang: lang(o, 1),
        };
      },
      technik: o => still(45 * bankO(o), 260 * bankO(o), 800 * bankO(o)),
    }
  );

  const leimO = o => ({ l: zahl(o.l, [1.2, 1.6, 2, 2.5], 1.6), zw: zahl(o.zwingen, [3, 6, 9], 3) });
  mach(
    'ws-leimtisch',
    'Leimtisch mit Zwingen',
    'leim',
    'Leisten auslegen, Leim angeben, spannen. Die Platte ist beschichtet, getrockneter Leim springt ab.',
    {
      wahl: [
        W('l', 'Länge', 1.6, [
          [1.2, '1,2 m'],
          [1.6, '1,6 m'],
          [2, '2 m'],
          [2.5, '2,5 m'],
        ]),
        W('zwingen', 'Zwingen', 3, [
          [3, 'drei', 'für ein Brett'],
          [6, 'sechs', 'für zwei Bretter'],
          [9, 'neun', 'für drei Bretter'],
        ]),
      ],
      masse: o => ({ w: leimO(o).l, d: 0.85, h: 1.05 }),
      frei: o => {
        const w = leimO(o).l;
        return {
          flaechen: vorn(w + 0.2, 0.85, 1),
          op: [0, 0.85],
          ein: [r2(w / 2 - 0.3), 0.55],
          aus: [r2(-w / 2 + 0.3), 0.55],
          lang: lang(o, 0.6),
        };
      },
      technik: o => {
        const q = leimO(o);
        return Object.assign(still(28 * q.l + q.zw * 3.2, 70 * q.l + q.zw * 22, 190 * q.l + q.zw * 48), {
          bretter: q.zw / 3,
        });
      },
    }
  );

  const pressO = o => ({ l: zahl(o.l, [1.5, 2.5], 1.5), hyd: o.druck === 'hydraulik' });
  mach(
    'ws-presse',
    'Verleimpresse',
    'leim',
    'Presst mehrere Platten zugleich und hält sie dabei eben. Die Zwingen bleiben an der Wand.',
    {
      lack: 'anthrazit',
      wahl: [
        W('l', 'Länge', 1.5, [
          [1.5, '1,5 m'],
          [2.5, '2,5 m'],
        ]),
        W('druck', 'Druck', 'spindel', [
          ['spindel', 'Spindeln', 'mit dem Schlüssel'],
          ['hydraulik', 'Hydraulik', 'mit der Handpumpe'],
        ]),
      ],
      masse: o => ({ w: r2(pressO(o).l + 0.3), d: 0.9, h: 1.85 }),
      frei: o => {
        const w = pressO(o).l + 0.3;
        return {
          flaechen: vorn(w, 0.9, 1.1),
          op: [0, 0.9],
          ein: [r2(w / 4), 0.6],
          aus: [r2(-w / 4), 0.6],
          lang: lang(o, 1),
        };
      },
      technik: o => {
        const q = pressO(o);
        return Object.assign(
          still(130 * q.l + (q.hyd ? 60 : 0), (q.hyd ? 1500 : 700) * q.l, (q.hyd ? 3000 : 1500) * q.l),
          { bretter: q.l > 2 ? 8 : 4 }
        );
      },
    }
  );

  const kragO = o => ({ l: zahl(o.l, [2, 3, 4], 3), zwei: String(o.seiten) === '2' });
  mach(
    'ws-kragarm',
    'Kragarmregal',
    'lager',
    'Bretter und Bohlen liegen frei auf Armen: von vorn hineinlegen, nichts einfädeln.',
    {
      lack: 'blaugrau',
      wahl: [
        W('l', 'Länge', 3, [
          [2, '2 m'],
          [3, '3 m'],
          [4, '4 m'],
        ]),
        W('seiten', 'Arme', 1, [
          [1, 'eine Seite', 'an die Wand'],
          [2, 'beide Seiten'],
        ]),
      ],
      masse: o => ({ w: kragO(o).l, d: kragO(o).zwei ? 1.3 : 0.7, h: 2.2 }),
      frei: o => {
        const q = kragO(o),
          d = q.zwei ? 0.65 : 0.35,
          F = vorn(q.l + 0.4, 2 * d, 1.2);
        if (q.zwei) F.push(f('person', -q.l / 2 - 0.2, q.l / 2 + 0.2, -d - 1.2, -d));
        return { flaechen: F, op: [0, r2(d + 0.5)], ein: [0, r2(d + 0.6)], aus: [0, r2(d + 0.6)], lang: lang(o, q.l) };
      },
      technik: o => {
        const q = kragO(o),
          k = q.l * (q.zwei ? 1.7 : 1);
        return still(38 * k, 130 * k, 320 * k);
      },
    }
  );

  mach(
    'ws-plattenwagen',
    'Plattenwagen',
    'lager',
    'Platten stehen schräg darauf und rollen dahin, wo man sie braucht. Zwei Rollen lassen sich feststellen.',
    {
      lack: 'anthrazit',
      masse: () => ({ w: 1.25, d: 0.75, h: 1.25 }),
      frei: () => ({ flaechen: vorn(1.25, 0.75, 0.8), op: [0, 0.75], ein: [0, 0.75], aus: [0, 0.75], lang: 2.5 }),
      technik: () => still(38, 120, 320),
    }
  );

  const trockO = o => zahl(o.boeden, [8, 12, 16], 12);
  mach(
    'ws-trockenregal',
    'Trockenregal für Bretter',
    'trocken',
    'Geölte Bretter liegen auf schmalen Leisten, Luft kommt von unten und oben. Rollt an seinen Platz.',
    {
      wahl: [
        W('boeden', 'Böden', 12, [
          [8, '8', 'für 16 Bretter'],
          [12, '12', 'für 24 Bretter'],
          [16, '16', 'für 32 Bretter'],
        ]),
      ],
      masse: o => ({ w: 1.15, d: 0.6, h: { 8: 1.35, 12: 1.75, 16: 1.95 }[trockO(o)] }),
      frei: () => ({ flaechen: vorn(1.15, 0.6, 0.8), op: [0, 0.7], ein: [0, 0.7], aus: [0, 0.7], lang: 0.5 }),
      technik: o => {
        const n = trockO(o);
        return Object.assign(still(16 + n * 1.6, 80 + n * 6, 200 + n * 16), { plaetze: 2 * n });
      },
    }
  );

  const packO = o => zahl(o.l, [1.6, 2], 1.6);
  mach(
    'ws-packtisch',
    'Packtisch',
    'regal',
    'Papierrolle, Kartons, Etiketten: Hier tritt das fertige Brett seine Reise an.',
    {
      lack: 'grau',
      wahl: [
        W('l', 'Länge', 1.6, [
          [1.6, '1,6 m'],
          [2, '2 m'],
        ]),
      ],
      masse: o => ({ w: packO(o), d: 0.8, h: 1.9 }),
      frei: o => ({
        flaechen: vorn(packO(o), 0.8),
        op: [0, 0.8],
        ein: [r2(packO(o) / 2 - 0.3), 0.55],
        aus: [r2(-packO(o) / 2 + 0.3), 0.55],
        lang: 0.6,
      }),
      technik: o => still(34 * packO(o), 150 * packO(o), 420 * packO(o)),
    }
  );

  // the drying chamber: insulated, a dehumidifier and a fan; oak dries slowly or it cracks
  const KAMMER = {
      1: { w: 2.6, d: 1.3, h: 2.1, kw: 0.6, kg: 320, preis: [900, 2600] },
      2: { w: 3.2, d: 1.6, h: 2.2, kw: 0.9, kg: 480, preis: [1500, 4200] },
      4: { w: 4.2, d: 2.1, h: 2.4, kw: 1.5, kg: 780, preis: [2600, 7500] },
    },
    kammerO = o => zahl(o.inhalt, [1, 2, 4], 1);
  mach(
    'ws-trockenkammer',
    'Trockenkammer',
    'trocken',
    'Gedämmter Raum mit Entfeuchter und Ventilator: Bretter kommen auf acht bis zehn Prozent, langsam, damit nichts reißt.',
    {
      wahl: [
        W('inhalt', 'Holz', 1, [
          [1, '1 m³'],
          [2, '2 m³'],
          [4, '4 m³'],
        ]),
      ],
      masse: o => {
        const K = KAMMER[kammerO(o)];
        return { w: K.w, d: K.d, h: K.h };
      },
      frei: o => {
        const K = KAMMER[kammerO(o)],
          d = K.d / 2,
          h = K.w / 2;
        return {
          flaechen: [f('person', -h, h, d, d + max(1.4, h)), f('tuer', -h, h, d, d + h)],
          op: [0, r2(d + 0.7)],
          ein: [0, r2(d + 0.9)],
          aus: [0, r2(d + 0.9)],
          lang: r2(K.w - 0.4),
        };
      },
      technik: o => {
        const K = KAMMER[kammerO(o)];
        return {
          kw: K.kw,
          volt: 230,
          anlauf: 4,
          luft: 0,
          stutzen: [],
          db: 55,
          kg: K.kg,
          preis: K.preis,
          quelle: ANN,
          ann: ['alles'],
          dauer: 'Eiche, 3 cm dick: sechs bis zehn Wochen',
        };
      },
    }
  );

  // ---------------------------------------------------------------- for the catalogue ----------------------------------------------------------------
  const BY = new Map(L.map(M => [M.id, M])),
    gleich = (a, b) => a[0] === b[0] && a[1] === b[1];
  // the way of the wood: from where it comes over the machine to where it goes
  const mitWeg = F => Object.assign(F, { holz: gleich(F.ein, F.aus) ? [F.ein, [0, 0]] : [F.ein, [0, 0], F.aus] });
  // what a machine draws, blows and weighs in one line, and where the numbers are from
  const NIMMT = {
    kw: 'Leistung',
    volt: 'Anschluss',
    kg: 'Gewicht',
    db: 'Lautstärke',
    stutzen: 'Stutzen',
    preis: 'Preis',
    abgabe: 'Luftmenge',
    maße: 'Maße',
  };
  function daten(t) {
    const tsd = v => String(v).replace(/(\d)(?=(\d{3})+$)/g, '$1.'),
      L2 = [];
    if (t.kw) L2.push(`${de(t.kw)} kW${t.volt === 400 ? ', Drehstrom 400 V' : t.volt ? ', 230 V' : ', Benzin'}`);
    if (t.foerdert) L2.push(`saugt ${tsd(t.foerdert)} m³/h`);
    if (t.luft) L2.push(`braucht ${tsd(t.luft)} m³/h Absaugung`);
    if (t.druckluft) L2.push(`Druckluft ${t.druckluft} bar`);
    if (t.abgabe) L2.push(`${t.abgabe} l Luft in der Minute`);
    if (t.db) L2.push(`${t.db} dB(A)`);
    if (t.kg) L2.push(`${tsd(t.kg)} kg`);
    L2.push(`neu ${tsd(t.preis[0])} bis ${tsd(t.preis[1])} €`);
    const ann = (t.ann || []).map(k => NIMMT[k] || k);
    return {
      text: L2.join(' · '),
      quelle: t.quelle + (ann.length && !/^Angenommen/.test(t.quelle) ? '. Angenommen: ' + ann.join(', ') : ''),
    };
  }
  const masch = Object.fromEntries(
    L.map(M => [
      M.id,
      {
        id: M.id,
        name: M.name,
        rang: M.rang,
        masse: (o = {}) => M.masse(o || {}),
        frei: (o = {}) => mitWeg(M.frei(o || {})),
        technik: (o = {}) => M.technik(o || {}),
        zeile: (o = {}) => daten(M.technik(o || {})),
      },
    ])
  );
  // what stands on the list: the machine's name and the choice that makes its size
  function zeile(id, o) {
    const M = BY.get(id),
      e = (M.wahl || []).find(p => p.k !== 'lack'),
      q = e && e.opt.find(p => p.id === String(o[e.k] ?? e.def));
    return M.name + (q ? `, ${e.name} ${q.name}` : '');
  }
  // the models (werk/mod_*.js): (S, { o, m: its measures, t: its technik, K, B }) → { cols } | nothing; S collects the shapes. Without one a machine is a plain
  // box and has no card on the shelf
  const MODELL = {
    'ws-blockbandsaege': (S, { o, m, K }) => {
      const q = saegeO(o),
        L = MODSAEGE.stamm(q);
      MODSAEGE.ganz(S, q, { z: L.z });
      // a log lies on it, in the bark of the garden's own logs; its cut is fresh
      S.teil('Stamm');
      K.teil('Stamm');
      K.prism('stamm', 'x', L.x0, L.x1, L.poly);
      const b = L.poly[0][0];
      S.kasten('fichte', L.x0 - 0.001, L.x1 + 0.001, -abs(b) + 0.004, abs(b) - 0.004, L.z - 0.004, L.z + 0.0015, {
        k: 0,
        lang: 'x',
      });
      for (const s of [-1, 1])
        S.flaeche('stirn', 'x', s < 0 ? L.x0 - 0.002 : L.x1 + 0.002, L.poly.map(p => [p[0] * 0.95, L.c + (p[1] - L.c) * 0.95]), [-L.r, L.r, L.c - L.r, L.c + L.r], s); // prettier-ignore
      return { cols: [[-m.w / 2, m.w / 2, -0.55, 0.55, 0, 0.56], [L.x0, L.x1, -L.r, L.r, 0.5, L.z], [m.w / 2 - 0.9, m.w / 2 - 0.1, -m.d / 2 + 0.1, m.d / 2, 0, m.h]] }; // prettier-ignore
    },
    'ws-kappsaege': (S, { o, m }) => MODZUSCHNITT.kappsaege(S, kappO(o), m),
    'ws-tischkreissaege': (S, { o, m }) => MODZUSCHNITT.tischsaege(S, { ...tischO(o), b: tischB(o) }, m),
    'ws-trommelschleifer': (S, { o, m }) => MODSCHLEIF.trommel(S, { breite: trommelO(o) }, m),
    'ws-breitband': (S, { o, m }) => MODSCHLEIF.breitband(S, { breite: breitO(o) }, m),
    'ws-kantenschleifer': (S, { o, m }) => MODSCHLEIF.kanten(S, { band: kantO(o) }, m),
    'ws-absaugung': (S, { o, m }) => MODNEBEN.absaugung(S, { groesse: saugO(o) }, m),
    'ws-kompressor': (S, { o, m }) => MODNEBEN.kompressor(S, { kessel: kesselO(o) }, m),
    'ws-bohrmaschine': (S, { o, m }) => MODNEBEN.bohr(S, { tisch: bohrO(o) }, m),
    'ws-bandsaege': (S, { o, m }) => {
      const B = BAND[bandO(o)];
      return MODGROSS.bandsaege(S, B, bandB(B), m);
    },
    'ws-hobel': (S, { o, m }) => MODGROSS.hobel(S, { breite: hobelO(o) }, m),
    'ws-formatsaege': (S, { o, m }) => MODGROSS.format(S, { s: formatO(o), bl: FORMAT[formatO(o)].bl }, m),
    'ws-hobelbank': (S, { o, m }) => MODMOEBEL.hobelbank(S, { l: bankO(o) }, m),
    'ws-leimtisch': (S, { o, m }) => MODMOEBEL.leimtisch(S, leimO(o), m),
    'ws-presse': (S, { o, m }) => MODMOEBEL.presse(S, pressO(o), m),
    'ws-kragarm': (S, { o, m }) => MODMOEBEL.kragarm(S, kragO(o), m),
    'ws-plattenwagen': (S, { m }) => MODMOEBEL.plattenwagen(S, m),
    'ws-trockenregal': (S, { o, m }) => MODMOEBEL.trockenregal(S, { boeden: trockO(o) }, m),
    'ws-packtisch': (S, { o, m }) => MODMOEBEL.packtisch(S, { l: packO(o) }, m),
    'ws-trockenkammer': (S, { o, m }) => MODMOEBEL.kammer(S, { inhalt: kammerO(o) }, m),
  };
  function klein(K, T0, o, B) {
    const M = BY.get(T0.id),
      m = M.masse(o),
      t = M.technik(o);
    K.phase(1);
    if (MODELL[T0.id]) {
      const S = MODFORM.sammler(),
        q = { o, m, t, K, B };
      let x = null;
      S.boden(!!o.spaene);
      if (M.lack) S.lack(LACKE.some(e => e[0] === o.lack) ? o.lack : M.lack);
      if (M.fest) x = MODELL[T0.id](S, q);
      else S.spiegel(() => (x = MODELL[T0.id](S, q)));
      const zwei = new Set(MODSCHRITTE.zwei(T0.id));
      MODFORM.inTeile(K, S, n => (zwei.has(n) ? 2 : 1), t.kg);
      for (const [a, b, ...c] of (x && x.cols) || [[-m.w / 2, m.w / 2, -m.d / 2, m.d / 2, 0, m.h]])
        M.fest ? K.col(a, b, ...c) : K.col(-b, -a, ...c);
    } else {
      K.teil('Maschine');
      K.box('vs_grau', -m.w / 2, m.w / 2, -m.d / 2, m.d / 2, 0, m.h, 'z');
      K.col(-m.w / 2, m.w / 2, -m.d / 2, m.d / 2, 0, m.h);
    }
    K.L.push({
      kat: 'Werkstatt',
      bez: zeile(T0.id, o),
      m2: 1,
      einheit: 'Stück',
      eur: round((t.preis[0] + t.preis[1]) / 20) * 10,
      ph: 1,
    });
    B.zE = m.h;
    B.phasen = VSWERK.phasen(T0.auf);
    B.info = Object.assign({ werkstatt: { rang: M.rang, technik: t } }, B.info || {});
    return B;
  }
  // other words one may look for them by
  const SUCH = {
    'ws-blockbandsaege': 'sägewerk blocksäge mobilsäge bandsäge stamm bretter schneiden schienen',
    'ws-kappsaege': 'gehrungssäge zugsäge kapp ablängen rollentisch kreissäge',
    'ws-formatsaege': 'formatkreissäge plattensäge schiebetischsäge kreissäge schreiner',
    'ws-tischkreissaege': 'kreissäge leisten sägen schiebeschlitten baukreissäge',
    'ws-bandsaege': 'auftrennen säge kurven tischbandsäge',
    'ws-hobel': 'abrichte dickte abrichthobel dickenhobel hobelmaschine',
    'ws-trommelschleifer': 'walzenschleifer zylinderschleifer schleifmaschine planschleifen stirnholz',
    'ws-breitband': 'breitbandschleifer schleifmaschine kalibrieren industrie',
    'ws-kantenschleifer': 'bandschleifer schleifmaschine kanten',
    'ws-bohrmaschine': 'ständerbohrmaschine säulenbohrmaschine tischbohrmaschine bohren',
    'ws-absaugung': 'späne staub absauganlage spänesauger zyklon filter',
    'ws-kompressor': 'druckluft luft pressluft',
    'ws-hobelbank': 'werkbank zange schreiner tischler',
    'ws-leimtisch': 'zwingen verleimen leimen arbeitstisch',
    'ws-presse': 'verleimpresse rahmenpresse zwingen verleimen leimen',
    'ws-kragarm': 'holzlager bretterregal regal lagern leisten',
    'ws-plattenwagen': 'platten transportwagen rollwagen sperrholz',
    'ws-trockenregal': 'hordenwagen ölen trocknen regal rollregal',
    'ws-packtisch': 'versand verpacken karton paket',
    'ws-trockenkammer': 'holztrocknung entfeuchter trocknen bretter',
  };
  const typen = (H, FEST) => [
    ...L.map(M => {
      const def = Object.fromEntries((M.wahl || []).map(e => [e.k, e.def])),
        A = M.masse(def),
        A0 = M.technik(def);
      return {
        id: M.id,
        name: M.name,
        gruppe: 'Werkstatt',
        kind: 'klein',
        text: M.text,
        such: SUCH[M.id],
        def: H(Object.assign({ w: A.w, d: A.d, h: A.h, dach: 'pergola', neig: 0, ueb: 0, regen: false }, def)),
        lim: { w: [A.w, A.w], d: [A.d, A.d], h: [A.h, A.h] }, // no handles: its size follows from its choices (passe)
        gr: [],
        fest: FEST,
        wahl: M.wahl || [],
        // the panel keeps choices as words; others may hand in numbers
        ok: (o, r) => {
          for (const e of M.wahl || [])
            if (o[e.k] != null && e.opt.some(q => q.id === String(o[e.k]))) r[e.k] = String(o[e.k]);
          if (o.spaene === true) r.spaene = true; // under a roof: chips lie on the floor (gb_modus.js changed)
        },
        passe: r => {
          const m = M.masse(r);
          r.w = m.w;
          r.d = m.d;
          r.h = m.h;
        },
        masch: masch[M.id],
        // how it is set up, in the words of vs/vs_werk.js
        auf: { phasen: MODSCHRITTE.phasen(!A0.kw), schritte: o => MODSCHRITTE.schritte(M.id, masch[M.id], o) },
        ohneBild: !MODELL[M.id],
        ohneKarte: !MODELL[M.id],
      };
    }),
    MODROHR.typ(H, FEST), // the pipes between them
  ];
  return {
    typen,
    klein: Object.assign(Object.fromEntries(L.map(M => [M.id, klein])), { 'ws-rohr': MODROHR.klein }),
    masch,
    KENN: L.map(M => M.id),
    MODELL,
    SCHIENEN,
    DURCH,
    luft,
    zeile,
    daten, // v25-sinn: the line of a machine for the production as well (fert/fert_typen.js)
    // for the models: what of a choice makes the shape
    maschO: { saege: saegeO, kapp: kappO, tisch: tischO, tischB, band: o => BAND[bandO(o)], bandB, KAPPB },
    kreis: d => (PI / 4) * d * d,
  };
})();
if (typeof window !== 'undefined') window.WSMASCH = WSMASCH;
