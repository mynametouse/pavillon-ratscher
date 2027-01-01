// ===================== natur versorgung: heat (VSWAERME, pure) – stoves, wood, insulation, warm water from the fire (chat `waerme`) =====================
// What the core (vs/vs_kern.js) calls: typen / klein (the devices), start(N, nutz) → Z, rechne(Z, W, x) → the hour, pruefe(N).
// The physics lives in vs_waerme_haus.js (loss, warming up, dew point) and vs_waerme_holz.js (wood), the looks in vs_waerme_bau.js;
// vs_waerme_werk.js has the steps of putting it up, vs_waerme_ort.js fits a device to the building it stands in.
//   VSWAERME.hausjahr(S, Q, nutz)   one building with its sources over the year: { monat: [{ kwh, gedeckt, rm, tmin }], kwh, rm, deckung, tmin }
//   VSWAERME.quellen(N, id)         the sources that warm a building: [{ kw, eta, art, kg, … }]        VSWAERME.haus(N, id) → S with its insulation
import { GBFORM } from '../gbau/gb_form.js';
import { GBSAUNA } from '../gbau/gb_sauna.js'; // planer
import { VSWETTER } from './vs_wetter.js';
import { VSNUTZ } from './vs_nutzung.js';
import { VSWHAUS } from './vs_waerme_haus.js';
import { VSWHOLZ } from './vs_waerme_holz.js';
import { VSPROD_WAERME } from './vs_produkte_waerme.js';
import { VSWBAU } from './vs_waerme_bau.js';
import { VSWWERK } from './vs_waerme_werk.js';
export const VSWAERME = (() => {
  const P = VSPROD_WAERME.produkte,
    de = (v, n = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n }),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // set by vs_waerme_ort.js
  const ORT = {
    zb: [0, 3, 0.01],
    zd: [0.5, 9, 0.01],
    zk: [1, 12, 0.01],
    zx: [-2, 2, 0.01],
    zy: [-2, 2, 0.01],
    zi: [0.5, 9, 0.01],
    zf: [0, 1, 1],
  };
  const rauch = p => ({ id: 'rauch', netz: 'rauch', p, ein: false, max: 0 });
  // the choice of a product as chips: [key, short name]
  const produktWahl = L => ({
    k: 'produkt',
    name: 'Modell',
    def: L[0][0],
    opt: L.map(([id, name]) => ({ id, name: `${name} · ${de(P[id].eur)} €`, text: P[id].name })),
  });
  const typen = (H, FEST) => {
    const T = (id, name, text, w, d, h, vs, x = {}) =>
      Object.assign(
        {
          id,
          name,
          gruppe: 'Wärme',
          kind: 'klein',
          text,
          def: H(Object.assign({ w, d, h, innen: id, dach: 'pergola', neig: 0, ueb: 0, regen: false }, x.def)),
          gr: x.gr || [[x.wort || 'Größe', w, d]],
          lim: x.lim || { w: [w, w], d: [d, d], h: [h, h] },
          fest: FEST,
          vs: Object.assign(
            {
              gewerk: 'waerme',
              bild: true, // each has its picture (viz3/extra/garten-bilder)
              abstand:
                ['ofen', 'herd', 'boiler', 'kessel'].includes(vs.art) && typeof vs.anschl === 'function' ? 0.52 : 0, // 40 cm from the boards, the wall is 10 cm thick (gg/gg_versorgung_ort.js)
              phasen: VSWWERK.PHASEN[id],
              schritte: VSWWERK.SCHRITTE[id],
            },
            vs
          ),
        },
        x.wahl ? { wahl: x.wahl } : {}
      );
    // (the box follows the model that was chosen)
    const rohrVon = o => ({ 'ofen-speicher': [0, 0], 'ofen-guss': [0, -0.05] })[o.produkt] || [0, -0.06]; // (vs_waerme_bau.js)
    const nachProdukt = (o, r) => {
      const m = P[r.produkt] && P[r.produkt].w.mass;
      if (m) [r.w, r.d, r.h] = m;
    };
    const ofenW = o => {
      const p = P[o.produkt].w;
      return { kw: p.kw, eta: p.eta, kg: p.kg, art: p.art, abbrand: p.abbrand || 0, rohr: p.rohr, zu: !!p.zu };
    };
    const OF = ['ofen-stahl', 'ofen-klein', 'ofen-guss', 'ofen-speicher'];
    return [
      T(
        'vs-ofen',
        'Kaminofen',
        'Ofen für Scheitholz mit Glastür. In ein Gebäude stellen: Er bekommt dort Schornstein, Bodenplatte und Hitzeschutz passend zu Boden und Dach.',
        0.5,
        0.4,
        0.85,
        {
          art: 'ofen',
          anschl: o => [rauch([...rohrVon(o), (o.zb || 0) + 0.9])],
          w: ofenW,
          produkte: OF,
          zahl: ORT,
          ok: nachProdukt,
        },
        {
          lim: { w: [0.3, 0.6], d: [0.3, 0.6], h: [0.5, 1.8] },
          gr: [['Stahl 5 kW', 0.5, 0.4]],
          wahl: [
            produktWahl([
              ['ofen-stahl', 'Stahl 5 kW'],
              ['ofen-klein', 'Klein 3,9 kW'],
              ['ofen-guss', 'Guss 4,3 kW'],
              ['ofen-speicher', 'Speicher 2,4 kW'],
            ]),
          ],
        }
      ),
      T(
        'vs-ofenbank',
        'Speicherofen mit Bank',
        'Ein Feuer von anderthalb Stunden wärmt acht Stunden lang. Der Rauch zieht durch die gemauerte Bank, bevor er nach oben geht – der wärmste Platz im Haus.',
        2,
        0.6,
        1.75,
        {
          art: 'ofen',
          anschl: o => [rauch([0.815, -0.1, (o.zb || 0) + 0.5])],
          w: () => ({ kw: 2.4, eta: 0.9, kg: 950, art: 'speicher', abbrand: 19, rohr: 150 }),
          zahl: ORT,
        },
        { gr: [['mit Bank für zwei', 2, 0.6]] }
      ),
      T(
        'vs-herd',
        'Holzherd',
        'Kochen, backen und heizen mit einem Feuer. Die Platte ist nach zwanzig Minuten heiß, der Backofen nach einer Dreiviertelstunde.',
        0.7,
        0.6,
        0.85,
        {
          art: 'herd',
          anschl: o => [rauch([0.22, -0.2, (o.zb || 0) + 0.85])],
          w: ofenW,
          produkte: ['herd'],
          zahl: ORT,
        },
        { gr: [['70 cm breit', 0.7, 0.6]] }
      ),
      T(
        'vs-badeofen',
        'Badeofen',
        'Hundert Liter heißes Wasser in etwa 35 Minuten, mit ein paar Scheiten und ohne Strom. Nebenbei wird das Bad warm.',
        0.4,
        0.4,
        1.55,
        {
          art: 'boiler',
          anschl: o => [
            { id: 'kalt', netz: 'kalt', p: [-0.1, -0.24, (o.zb || 0) + 0.1], ein: true, max: 10 },
            { id: 'warm', netz: 'warm', p: [0.1, -0.24, (o.zb || 0) + 0.1], ein: false, max: 10 },
            rauch([0, 0, (o.zb || 0) + 1.55]),
          ],
          w: o => ({
            lTag: 200,
            l: 100,
            kwW: P[o.produkt].w.kw,
            warmwasser: 200,
            eta: P[o.produkt].w.eta,
            rohr: 102,
            kg: P[o.produkt].w.kg,
            holz: true,
          }),
          produkte: ['badeofen', 'badeofen-einfach'],
          zahl: ORT,
        },
        {
          gr: [['100 Liter', 0.4, 0.4]],
          wahl: [
            produktWahl([
              ['badeofen', 'für Druckwasser'],
              ['badeofen-einfach', 'drucklos'],
            ]),
          ],
        }
      ),
      T(
        'vs-wasserofen',
        'Ofen mit Wassertasche',
        'Vier Kilowatt für den Raum, sechs ins Wasser: Er füllt nebenbei den Pufferspeicher für Dusche und Heizkörper. Braucht Pumpe, Ablaufsicherung und einen Fachmann.',
        0.6,
        0.5,
        1.1,
        {
          art: 'ofen',
          anschl: o => [
            { id: 'vor', netz: 'heiz', p: [-0.18, -0.34, (o.zb || 0) + 0.1], ein: false, max: 6 },
            { id: 'rueck', netz: 'heiz', p: [0.18, -0.34, (o.zb || 0) + 0.1], ein: true, max: 6 },
            rauch([0, -0.08, (o.zb || 0) + 1.1]),
          ],
          w: () => ({ kw: 4, wasser: 6, eta: 0.8, kg: 160, art: 'dauer', rohr: 150, W: 30, warmwasser: 150 }),
          produkte: ['wasserofen'],
          zahl: ORT,
        },
        { gr: [['10 kW', 0.6, 0.5]] }
      ),
      T(
        'vs-kessel',
        'Holzkessel',
        'Der kleinste Holzvergaser hat 15 Kilowatt – für ein ganzes Haus, nicht für eine Laube. Lohnt nur, wenn er mehrere gedämmte Gebäude über einen Pufferspeicher heizt.',
        0.7,
        0.8,
        1.2,
        {
          art: 'kessel',
          anschl: o => [
            { id: 'vor', netz: 'heiz', p: [-0.2, -0.48, (o.zb || 0) + 0.1], ein: false, max: 15 },
            { id: 'rueck', netz: 'heiz', p: [0.2, -0.48, (o.zb || 0) + 0.1], ein: true, max: 15 },
            { id: 'strom', netz: 'ac230', p: [0.3, -0.36, (o.zb || 0) + 0.3], ein: true, max: 100 },
            rauch([0, -0.58, (o.zb || 0) + 1.1]),
          ],
          w: () => ({ kwW: 15, eta: 0.912, kg: 302, W: 50, rohr: 150, warmwasser: 300 }),
          produkte: ['kessel'],
          zahl: ORT,
        },
        { gr: [['15 kW', 0.7, 0.8]] }
      ),
      T(
        'vs-puffer',
        'Pufferspeicher',
        '800 Liter heißes Wasser im dicken Mantel: Er hebt die Wärme vom Abendfeuer bis zum nächsten Tag auf. Heißes steht oben, Kaltes unten.',
        1,
        1,
        1.75,
        {
          art: 'speicher',
          anschl: o => [
            { id: 'ein', netz: 'heiz', p: [-0.63, 0, (o.zb || 0) + 0.1], ein: true, max: 20 },
            { id: 'aus', netz: 'heiz', p: [0.63, 0, (o.zb || 0) + 0.1], ein: false, max: 20 },
          ],
          w: () => ({ l: 800, kwhW: (800 * 1.163 * 35) / 1000 }),
          produkte: ['puffer'],
          zahl: ORT,
        },
        { gr: [['800 Liter', 1, 1]] }
      ),
      T(
        'vs-rakete',
        'Raketenofen',
        'Kocht draußen mit einer Handvoll dünner Zweige. Das Feuer brennt im gedämmten Rohr so heiß, dass kaum Rauch bleibt.',
        0.5,
        0.5,
        0.75,
        { art: 'herd', anschl: [], w: { draussen: true }, produkte: ['rakete'] },
        { gr: [['mit Hackklotz', 0.5, 0.5]] }
      ),
      T(
        'vs-holzhausen',
        'Holzhausen',
        'Der runde Brennholzstapel: außen liegen die Scheite im Ring, innen stehen sie, oben deckt eine Lage mit der Rinde nach oben. Der Wind zieht hindurch und trocknet das Holz.',
        2.2,
        2.2,
        2,
        { art: 'lager', anschl: [], w: o => ({ rm: VSWHOLZ.hausen(o.w, o.h) }), ok: (o, r) => (r.d = r.w) },
        {
          gr: [
            ['3 Raummeter', 1.8, 1.8],
            ['6 Raummeter', 2.2, 2.2],
            ['9 Raummeter', 2.6, 2.6],
          ],
          lim: { w: [1.6, 3], d: [1.6, 3], h: [1.4, 2.6] },
        }
      ),
      T(
        'vs-melder',
        'Kohlenmonoxid-Melder',
        'Warnt vor dem Gas, das niemand riecht. Er steht in Atemhöhe neben Bett oder Sofa, die Batterie hält zehn Jahre.',
        0.3,
        0.3,
        0.55,
        { art: 'melder', anschl: [], w: { melder: true }, produkte: ['melder'], zahl: { zb: ORT.zb } },
        { gr: [['mit Hocker', 0.3, 0.3]] }
      ),
      T(
        'vs-daemmung',
        'Dämmung',
        'Ein aufgeschnittenes Stück Wand zum Anschauen. Stell es in ein Gebäude: Dann gilt das ganze Gebäude als so gedämmt, und die Liste nennt Material und Preis für Wände, Dach und Boden.',
        0.9,
        0.4,
        1.4,
        {
          art: 'daemmung',
          anschl: [],
          w: o => ({ warm: { stoff: o.stoff, cm: +o.cm, glas: o.glas } }),
          zahl: { zb: ORT.zb, aw: [0, 400, 0.1], ad: [0, 400, 0.1], ab: [0, 400, 0.1], ag: [0, 200, 0.1] },
        },
        {
          def: { stoff: 'holzfaser', cm: '10', glas: 'zwei' },
          gr: [['Musterstück', 0.9, 0.4]],
          wahl: [
            {
              k: 'stoff',
              name: 'Dämmstoff',
              def: 'holzfaser',
              opt: ['holzfaser', 'hanf', 'zellulose'].map(id => ({
                id,
                name: VSWHAUS.STOFF[id].name,
                text: VSWHAUS.STOFF[id].text,
              })),
            },
            { k: 'cm', name: 'Dicke', def: '10', opt: VSWHAUS.DICK.map(c => ({ id: String(c), name: c + ' cm' })) },
            {
              k: 'glas',
              name: 'Fenster',
              def: 'zwei',
              opt: Object.entries(VSWHAUS.GLAS).map(([id, g]) => ({ id, name: g.name })),
            },
          ],
        }
      ),
    ];
  };

  // ---------------- a building and what warms it ----------------
  const im = (N, id, f) => [...N.knoten.values()].filter(q => q.im === id && q.gewerk === 'waerme' && f(q));
  const warmVon = (N, id) => {
    const d = im(N, id, q => q.art === 'daemmung')[0];
    return d ? d.w.warm : null;
  };
  function haus(N, id) {
    const k = N.knoten.get(id);
    if (!k || !k.haus) return null;
    return VSWHAUS.vonKnoten(k, warmVon(N, id)) || grob(k, warmVon(N, id));
  }
  // a building of today without data of its own (the open workshop, the carport are not warmed): by its outline
  function grob(k, warm) {
    if (!['werkstatt', 'pavillon', 'garage'].includes(k.key)) return null;
    const A = k.flaeche,
      S = {
        name: k.name,
        V: A * k.wandH,
        grund: A,
        n: 1.5,
        teile: [
          { k: 'wand', name: 'Wände', A: k.umfang * k.wandH * 0.85, U: k.key === 'pavillon' ? 0.3 : 3, f: 1 },
          { k: 'glas', name: 'Fenster', A: k.umfang * k.wandH * 0.15, U: k.key === 'pavillon' ? 1.1 : 5.6, f: 1 },
          { k: 'dach', name: 'Dach', A: A * 1.08, U: k.key === 'pavillon' ? 0.22 : 3.6, f: 1 },
          { k: 'boden', name: 'Boden', A, U: k.key === 'pavillon' ? 0.3 : 2.6, f: 0.45 },
        ],
        glas: k.umfang * k.wandH * 0.12,
        g: 0.6,
        holz: k.umfang * k.wandH + 2 * A,
        cwirk: 15 * A * k.wandH,
        warm: VSWHAUS.warmOk(null),
        annahme: ['nur nach dem Umriss geschätzt'],
      };
    if (k.key === 'pavillon') S.n = 0.5;
    return warm ? VSWHAUS.daemme(S, warm) : S;
  }
  // { kw, eta, art, kg, abbrand, wasser … } – stoves in the building, and boilers that reach it through heating pipes
  function quellen(N, id) {
    const L = im(N, id, q => q.w && q.w.kw).map(q => Object.assign({ id: q.id, name: q.name }, q.w));
    // a sauna house has its stove built in
    const k = N.knoten.get(id);
    if (k && k.T && k.o && k.o.innen === 'sauna')
      L.push(
        GBSAUNA.ist(k.o)
          ? { name: 'Saunaofen', kw: GBSAUNA.kw(k.o), eta: 1, art: 'dauer', kg: 40, sauna: true }
          : { name: 'Saunaofen', kw: 13, eta: 0.65, art: 'dauer', kg: 80, sauna: true }
      );
    // … as have a wagon, a yurt, a round house (vs_waerme_arten.js)
    else if (k && k.T && k.T.ganz) {
      const S = VSWHAUS.vonKnoten(k, null);
      if (S && S.ofen) L.push(Object.assign({}, S.ofen));
    }
    if (N.kanten.some(e => e.netz === 'heiz')) {
      const I = N.inseln(['heiz'], { haus: false }).find(i =>
        i.knoten.some(q => q.id === id || (q.im === id && q.art === 'speicher'))
      );
      if (I) {
        const W = I.knoten.filter(q => q.w && (q.w.kwW || q.w.wasser) && q.art !== 'boiler' && q.im !== id);
        for (const q of W)
          L.push({
            id: q.id,
            name: q.name,
            kw: q.w.kwW || q.w.wasser,
            eta: q.w.eta,
            art: 'wasser',
            kg: 0,
            W: q.w.W || 0,
            kwh: I.knoten.reduce((s, e) => s + ((e.w && e.w.kwhW) || 0), 0),
          });
      }
    }
    return L;
  }
  const RM = VSWHOLZ.kwhRm('fichte', 0.18); // kWh in a stacked cubic metre of the family's own spruce, dry
  // one hour of a building: its temperature runs on (z.t), somebody comes, lights the fire, goes
  // z { S, G W/K, Q sources, t °C inside, sp kWh still in a storage stove or buffer }
  function stufe(z, W, da, nu, m, d, h, stromDa = true) {
    const S = z.S,
      C = S.cwirk, // Wh/K
      // sun through the panes (the mean of the four sides), people, lamps
      licht = z.glas
        ? (z.glas *
            S.g *
            0.65 *
            (VSWETTER.flaeche(W, 90, 135) +
              VSWETTER.flaeche(W, 90, 225) +
              VSWETTER.flaeche(W, 90, 315) +
              VSWETTER.flaeche(W, 90, 45))) /
          4
        : 0,
      frei = licht + da * 80,
      a = Math.exp(-z.G / C),
      ruhe = W.T + frei / z.G; // where the building drifts to by itself
    const R = { kwh: 0, gedeckt: 0, holz: 0, strom: 0 };
    const nacht = h < 6 || h >= 22,
      soll = !da ? -99 : nacht ? 14 : h < 7 ? 17 : 20;
    if (S.kabine) {
      // a sauna: Saturday evening (with the day visitor in the afternoon), three hours
      const los = VSNUTZ.tagArt(nu, m, d) && d % 7 === 5 && (nu.wie === 'tag' ? h >= 14 && h < 17 : h >= 18 && h < 21);
      if (los && da) {
        const q = (z.G * (80 - W.T) + (C * 60) / 3) / 1000 + 2; // the stones and the ventilation
        R.kwh = R.gedeckt = q;
        if (!S.elektro) R.holz = q / 0.65 / RM; // (planer: what an electric one takes is in the demand for current, vs_kern.js)
      }
      return R;
    }
    const t1 = ruhe + (z.t - ruhe) * a;
    z.seit = da ? (z.seit || 0) + 1 : 0; // hours since they came
    if (t1 >= soll) {
      z.t = Math.min(t1, da ? 26 : 34); // (windows are opened)
      return ladePuffer(z, R, da, nacht, 0, stromDa);
    }
    // the heat to be at the wanted temperature at the end of the hour; coming into a cold hut it is spread over three hours
    const hoch = Math.min(soll - t1, Math.max(3, (soll - t1) / 3)),
      q = (hoch * z.G) / (1 - a) / 1000;
    let kann = 0,
      hand = 0;
    for (const o of z.Q) {
      if (o.art === 'speicher') {
        // filled morning and evening, given off evenly
        if (z.sp < o.abbrand * 0.5 && !nacht) {
          z.sp += o.abbrand;
          R.holz += o.abbrand / o.eta / RM;
        }
        const g = Math.min(z.sp, o.kw * (z.sp > o.abbrand * 0.6 ? 1.5 : 1));
        kann += g;
      } else if (o.art === 'wasser') {
        if (!stromDa && o.W) continue;
        kann += Math.min(6, nacht ? z.pu : o.kw);
      } else {
        const g = o.kw * (nacht ? 0.35 : 1); // at night only the embers
        kann += g;
        hand += g;
      }
    }
    const g = Math.min(q, kann);
    R.kwh = q;
    R.gedeckt = g;
    // storage first, the hand-fed stove gives the rest
    let rest = g;
    for (const o of z.Q) {
      if (o.art !== 'speicher') continue;
      const v = Math.min(rest, Math.min(z.sp, o.kw * 1.5));
      z.sp -= v;
      rest -= v;
    }
    if (rest > 0) {
      const v = Math.min(rest, hand),
        o = z.Q.find(e => e.art !== 'speicher' && e.art !== 'wasser');
      if (o) R.holz += v / o.eta / RM;
      rest -= v;
      const w = z.Q.find(e => e.art === 'wasser');
      if (rest > 0 && w) {
        if (nacht) z.pu = Math.max(0, z.pu - rest);
        else R.holz += rest / w.eta / RM;
        R.strom += w.W || 0;
      }
    }
    z.t = t1 + (g > 0 ? (hoch * g) / q : 0);
    // warming up takes its time, and two degrees less (four in bed) are no lack: then the need is what the stove gave
    if ((z.seit <= 3 && z.Q.length) || z.t >= soll - (nacht ? 4 : 2)) R.kwh = g;
    return ladePuffer(z, R, da, nacht, g, stromDa);
  }
  // what the boiler makes beyond the hour's need goes into the buffer
  function ladePuffer(z, R, da, nacht, g, stromDa) {
    const w = z.Q.find(e => e.art === 'wasser');
    if (w && da && !nacht && stromDa && z.pu < w.kwh * 0.6 && z.t < 19.5) {
      const v = Math.min(w.kwh - z.pu, Math.max(0, w.kw - g));
      z.pu += v;
      R.holz += v / w.eta / RM;
    }
    z.pu = Math.max(0, z.pu * 0.996);
    return R;
  }
  const zelle = (S, Q) => ({ S, G: VSWHAUS.verlust(S).h, glas: S.glas || 0, Q, t: 5, sp: 0, pu: 0 });
  // heated is where a stove stands; the others are summer rooms. The room people live in counts even without one (then heat is missing). A yurt or a wagon
  // with its own little stove is for guests: it is warm when somebody lights it, and no reason to call the garden's heat short
  function start(N, nu) {
    const H = [];
    for (const k of N.knoten.values()) {
      if (!k.haus) continue;
      const Q = quellen(N, k.id);
      if (Q.every(q => q.eingebaut && !q.sauna) && !k.wohnen && k !== N.wohnen) continue;
      const S = haus(N, k.id);
      if (S) H.push(Object.assign(zelle(S, Q), { id: k.id }));
    }
    // litres an hour of hot water a fire can make: bath stoves, water jackets, the range's kettle
    let warm = 0;
    for (const k of N.knoten.values()) if (k.gewerk === 'waerme' && k.w && k.w.warmwasser) warm += k.w.warmwasser / 12;
    const e = VSNUTZ.menschen(VSNUTZ.ok(nu)).find(q => q.netz === 'warm');
    return { H, warm, wasser: warm ? e : null };
  }
  function rechne(Z, W, x) {
    const R = { kwh: 0, gedeckt: 0, holz: 0, strom: [], warmwasser: x.da ? Z.warm : 0, raum: {} };
    for (const z of Z.H) {
      const r = stufe(z, W, x.da, x.nutz, x.m, x.d, x.h, x.stromDa);
      R.kwh += r.kwh;
      R.gedeckt += r.gedeckt;
      R.holz += r.holz;
      R.raum[z.id] = z.t;
      if (r.strom) R.strom.push({ ort: z.id, wh: r.strom, name: 'Pumpe der Heizung' });
    }
    // hot water from the fire is wood, too: 35 Wh a litre from 10 to 40 °C, half of what goes into a bath stove's bricks and flue is lost
    if (Z.wasser && x.nutz) R.holz += (Z.wasser.l * VSNUTZ.anteil(Z.wasser, x.nutz, x.m, x.d, x.h) * 0.035) / 0.55 / RM;
    // what others ask of the heat (x.lasten: { kwh }) is wood, too
    for (const l of x.lasten || []) {
      R.kwh += l.kwh;
      const g = Z.H.some(z => z.Q.length) ? l.kwh : 0;
      R.gedeckt += g;
      R.holz += g / 0.75 / RM;
    }
    return R;
  }
  function hausjahr(S, Q, nutzung) {
    const nu = VSNUTZ.ok(nutzung),
      z = zelle(S, Q),
      M = VSWETTER.M.map(() => ({ kwh: 0, gedeckt: 0, rm: 0, tmin: 99 }));
    for (let i = 0; i < 13; i++) {
      const m = (11 + i) % 12,
        F = VSWETTER.folge(m),
        e = M[m],
        f = VSWETTER.M[m].tage / 30;
      for (let d = 0; d < 30; d++)
        for (let h = 0; h < 24; h++) {
          const r = stufe(z, VSWETTER.stunde(m, F[d], h), VSNUTZ.da(nu, m, d, h), nu, m, d, h);
          if (!i) continue; // December once before, so that January begins warm or cold as it is
          e.kwh += r.kwh * f;
          e.gedeckt += r.gedeckt * f;
          e.rm += r.holz * f;
          e.tmin = Math.min(e.tmin, z.t);
        }
    }
    const sum = k => M.reduce((s, e) => s + e[k], 0),
      kwh = sum('kwh');
    return {
      monat: M,
      kwh,
      rm: sum('rm'),
      deckung: kwh > 1 ? sum('gedeckt') / kwh : 1,
      tmin: Math.min(...M.map(e => e.tmin)),
    };
  }

  // ---------------- the check ----------------
  const GROB = {
    schornstein:
      'Vor dem Kauf den Schornsteinfeger fragen: Er sagt, wo der Schornstein hindarf, und nimmt den Ofen vor dem ersten Feuer ab.',
  };
  function pruefe(N) {
    const L = [],
      add = (lv, wo, text, warum) => L.push({ lv, wo, text, warum });
    let feuer = 0;
    for (const k of N.knoten.values()) {
      if (k.gewerk !== 'waerme' || k.heute) continue;
      const h = k.im && N.knoten.get(k.im),
        brennt = k.w && (k.w.kw || k.w.kwW);
      if (k.art === 'daemmung') {
        if (!h)
          add(
            1,
            k.id,
            'Die Dämmung gehört zu keinem Gebäude.',
            'Stell das Wandstück in das Gebäude, das gedämmt werden soll.'
          );
        else if (h.T && h.T.ganz)
          add(
            1,
            k.id,
            `${h.name}: Diese Platten passen hier nicht hinein.`,
            'Das Haus hat einen eigenen Aufbau, ohne Fächer zwischen Ständern. Was es wärmer macht, steht in seinen Eigenschaften unter „Wärme“.'
          );
        else {
          const t = VSWHAUS.taupunkt(k.w.warm);
          add(
            1,
            h.id,
            `${h.name}: Beim Dämmen innen dichter bauen als außen.`,
            `Zimmerluft mit 20 °C und halber Feuchte wird bei ${de(t.tau)} °C nass. Diese Temperatur liegt mitten in der Dämmung. Die Dampfbremse innen hält die Feuchte zurück, die Holzfaserplatte außen lässt den Rest hinaus. Dachpappe oder Folie außen macht die Wand nass.`
          );
        }
        continue;
      }
      if (['speicher', 'lager', 'melder'].includes(k.art)) continue;
      if (k.art === 'kessel' || (k.w && k.w.wasser)) {
        const I = N.inseln(['heiz'], { haus: false }).find(i => i.knoten.includes(k)),
          l = I ? I.knoten.reduce((s, e) => s + (e.art === 'speicher' && e.w.l ? e.w.l : 0), 0) : 0,
          soll = k.art === 'kessel' ? 55 * k.w.kwW : 55 * k.w.wasser;
        if (l < soll * 0.95)
          add(
            k.art === 'kessel' ? 2 : 1,
            k.id,
            `${k.name}: Pufferspeicher ${l ? 'zu klein' : 'fehlt'} – ${de(soll)} Liter.`,
            k.art === 'kessel'
              ? 'Für Kessel, die man von Hand füllt, sind 55 Liter je Kilowatt Vorschrift (1. BImSchV § 5 Abs. 4). Ohne Puffer kocht das Wasser, oder das Feuer schwelt.'
              : 'Das Feuer macht mehr Wärme, als der Raum abnimmt. Der Speicher hebt sie auf, sonst kocht das Wasser. Faustwert: 55 Liter je Kilowatt.'
          );
      }
      if (!brennt) continue;
      feuer++;
      if (!h) {
        add(
          1,
          k.id,
          `${k.name} steht im Freien.`,
          'Stell ihn in ein Gebäude. Dann bekommt er Bodenplatte und Schornstein passend zum Dach.'
        );
        continue;
      }
      // the distance from the stove's side to the wall
      if (k.it && !k.gedacht) {
        const f = h.teile.find(q => GBFORM.drin(q, k.p[0], k.p[1]));
        if (f) {
          const E = GBFORM.welt(k.it, [
              [-k.o.w / 2, -k.o.d / 2],
              [k.o.w / 2, -k.o.d / 2],
              [k.o.w / 2, k.o.d / 2],
              [-k.o.w / 2, k.o.d / 2],
            ]),
            a = Math.min(...E.map(q => GBFORM.abstand(f, q[0], q[1]))) - 0.1;
          if (a < 0.05) add(2, k.id, `${k.name} steckt in der Wand von ${h.name}.`, 'Ein Stück in den Raum rücken.');
          else if (a < 0.37)
            add(
              a < 0.18 ? 2 : 1,
              k.id,
              `${k.name}: nur ${de(a * 100)} cm bis zur Holzwand.`,
              'Holz darf am Ofen nicht heißer als 85 °C werden. Nennt das Typenschild keinen Abstand, gelten 40 cm (Feuerungsverordnung § 4 Abs. 7). Ein Hitzeschutzblech mit Luft dahinter hilft; wie viel, sagt der Schornsteinfeger.'
            );
        }
      }
      const S = haus(N, h.id);
      if (S && S.sommer) {
        add(2, k.id, `${h.name}: Hier gehört kein Ofen hinein.`, S.sommer);
        continue;
      }
      if (S && S.ofen && k.w.kw)
        add(
          1,
          k.id,
          `${h.name}: Hier steht schon ein Ofen.`,
          'Ein Raum, ein Feuer: Zwei Öfen ziehen einander die Luft weg.'
        );
      if (S && k.w.kw) {
        const v = VSWHAUS.verlust(S),
          last = VSWHAUS.last(S),
          alle = quellen(N, h.id).reduce((s, q) => s + (q.kw || 0), 0);
        if (alle < last * 0.9)
          add(
            1,
            k.id,
            `${h.name}: ${de(alle, 1)} kW reichen bis ${de(20 - (alle * 1000) / v.h)} °C draußen.`,
            `Bei −15 °C verliert das Gebäude ${de(last, 1)} kW. ${v.teile[0].name} nehmen davon ${de(v.teile[0].anteil * 100)} %. Erst dämmen, dann einen größeren Ofen kaufen.`
          );
        else if (k.w.art !== 'speicher' && k.w.kw > last * 3.2 && k.w.kw > 2.5)
          add(
            1,
            k.id,
            `${h.name}: Der Ofen ist zu groß.`,
            `Mehr als ${de(last, 1)} kW braucht der Raum selbst bei −15 °C nicht. Ein großer Ofen läuft dann gedrosselt und rußt, oder es wird 30 °C warm. Besser klein und kräftig heizen, oder ein Speicherofen.`
          );
      }
      if (k.w.kg > 350)
        add(
          1,
          k.id,
          `${k.name} wiegt ${de(k.w.kg)} kg.`,
          'Ein Dielenboden trägt das nicht von selbst: zwei Betonsteine unter die Lagerhölzer setzen, genau unter dem Ofen.'
        );
    }
    if (feuer) {
      add(
        1,
        null,
        'Schornstein und Ofen: der Schornsteinfeger nimmt sie ab.',
        `${GROB.schornstein} Die Mündung liegt nahe am First und 40 cm darüber; bei flachen Dächern zählt ein gedachter First mit 20 Grad (1. BImSchV § 19, gilt für neue Öfen seit 2022).`
      );
      const ohne = [
        ...new Set([...N.knoten.values()].filter(k => k.im && k.w && (k.w.kw || k.w.kwW) && !k.heute).map(k => k.im)),
      ].filter(id => !im(N, id, q => q.art === 'melder').length);
      if (ohne.length)
        add(
          1,
          ohne[0],
          `${N.knoten.get(ohne[0]).name}: Hier fehlt ein Kohlenmonoxid-Melder.`,
          'Das Gas ist unsichtbar und riecht nicht. In jeden Raum mit Feuer gehört ein Melder, er kostet um 40 € und hält zehn Jahre. Glut nie mit geschlossener Luftklappe zurücklassen.'
        );
    }
    return L;
  }
  // pipes of the heating: DN by power (supply and return 20 K apart, below 1 m/s)
  const dn = (N, netz, von, nach, l) => {
    const k = [von, nach].map(v => N.knoten.get(v[0])).filter(Boolean),
      kw = Math.max(...k.map(q => (q.w && (q.w.kwW || q.w.wasser)) || 0));
    return kw > 12 || (kw > 8 && l > 15) ? 32 : kw > 5 || l > 15 ? 25 : 20;
  };
  return { typen, klein: VSWBAU.klein, start, rechne, pruefe, dn, haus, quellen, hausjahr, stufe, RM, clamp };
})();
if (typeof window !== 'undefined') Object.assign(window, { VSWAERME, VSWHAUS, VSWHOLZ });
