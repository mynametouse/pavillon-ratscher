// ===================== planer: what was built after pictures, for everybody (REGALREIN, pure) =====================
// Falko, 1.1.2027, 19:22: „alle Objekte, die in 3D nachgebaut werden, sollen in einer extra Datenbank gespeichert werden, damit sie zukünftig auch in der Standardbibliothek einfach von Anfang an
// zur Verfügung stehen, natürlich unter der richtigen Kategorie“. A thing built after a plan (bau_plan.js) has nothing of a photograph in it, so the plan may lie where all can take it. Here is
// what both sides of that have in common, the browser (id_regal.js) and the service with the database (planer/erprobung/dienst/dinge.js):
//   REGALREIN.PLATZ                { 'bauten/haeuser': 'Häuser', … }      where a thing can stand: shelf and group of the library (gg/gg_ordnung.js GRUPPE), and the one of our own that was missing
//   REGALREIN.platz(s)             → s, if there is such a place, else ''
//   REGALREIN.name(s)              → the name as it may stand on a shelf for everybody: whose it is, who sells it, addresses and long numbers are taken out; '' if nothing is left
//   REGALREIN.plan(text)           → { text, form, view, preis, size } or null: the plan, as short as it goes and without what somebody wrote in it. Here it is only looked through – that it is
//                                    numbers and short words, and not too much; whoever builds it reads it like any other plan of a stranger (BAUPLAN.lies). null, too: one of our own patterns
//   REGALREIN.gleich(p, q)         are these two the same thing, built twice? { was, name, mass, farbe, form }
//   REGALREIN.zeile(e) ↔ .aus(z)   a thing without its plan as a short list, and back: { nr, name, kat, was, mass, farbe, view, preis, sprache, kenn }
//   REGALREIN.kenn(text)           a short sign for a plan, to know it again
export const REGALREIN = (() => {
  const { abs, max, min, sqrt, round } = Math;
  // (the words are those of the library; test/unit/planer_regal.test.mjs compares)
  const PLATZ = {
    'bauten/haeuser': 'Häuser',
    'bauten/anbauten': 'Anbauten',
    'bauten/sauna': 'Sauna und Baden',
    'bauten/offen': 'Offene Bauten',
    'wege/wege': 'Wege und Plätze',
    'wege/beete': 'Beete und Wiesen',
    'wege/wasser': 'Teich und Bach',
    'wege/grenzen': 'Zaun, Hecke, Mauer',
    'dinge/sitzen': 'Sitzen und Tische',
    'dinge/licht': 'Licht',
    'dinge/kueche': 'Feuer und Küche',
    'dinge/toepfe': 'Töpfe und Ranken',
    'dinge/stoffe': 'Betten und Stoffe',
    'dinge/deko': 'Deko',
    'dinge/tiere': 'Für Tiere',
    'dinge/spiel': 'Spiel und Spaß',
    'dinge/geraet': 'Haus und Werkzeug',
    'dinge/fahrzeuge': 'Fahrzeuge', // (nothing of the kind stood there before)
    'technik/strom': 'Strom',
    'technik/wasser': 'Wasser',
    'technik/waerme': 'Wärme',
    'technik/pflege': 'Pflege',
    'technik/werkstatt': 'Werkstatt',
  };
  const platz = s => (typeof s === 'string' && Object.hasOwn(PLATZ, s) ? s : '');

  // ---------------- its name ----------------
  const LANG = 40,
    // who makes or sells such things (a style that is called after one of them goes, too: the thing keeps its own word)
    MARKE =
      /(?<![\p{L}\d])(ikea|weber|gardena|bosch|makita|stihl|husqvarna|k(?:ä|ae)rcher|fermob|h(?:ö|oe)fats|dancook|r(?:ö|oe)sle|tepro|landmann|enders|outdoorchef|kettler|dedon|kamado joe|big green egg|ooni|feuerhand|lego|playmobil|smoby|hudora|wickey|hornbach|obi|bauhaus|toom|hagebau|globus|aldi|lidl|tchibo|amazon|temu|biohort|karibu|weka|klafs|tesla|vw|volkswagen|bmw|mercedes|audi|opel|ford|porsche|toyota|trabant|simson|vespa|piaggio)(?:['’]?s)?(?![\p{L}\d])[\s-]*/giu,
    WER =
      'oma|opa|omi|opi|mama|papa|mutti|vati|mutter|vater|tante|onkel|familie|grandma|grandpa|granny|mum|mom|dad|aunt|uncle',
    // (words that end in „s“ and belong to nobody: „Grünes Gartenhaus“, „Haus Nummer zwei“)
    KEIN_WER = /(es|ss|ß|haus|glas|gras|kies|moos|mosaik|eis|reis|mais|aus|als|bis|links|rechts)$/i;
  function name(s) {
    let t = String(s ?? '')
      .normalize('NFC')
      .replace(/<[^>]*>/g, ' ')
      .replace(/(https?:\/\/|www\.)\S*/gi, ' ')
      .replace(/\S*@\S*/g, ' ')
      .replace(/\S+\.(de|com|net|org|eu|at|ch|shop|io)\b\S*/gi, ' ')
      .replace(/\d[\d\s/-]{5,}\d/g, ' ')
      .replace(/weber-?(?=grill|kugel)/gi, '')
      .replace(MARKE, '')
      .replace(/[^\p{L}\d ,.'’()/&×+-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    // whose it is: „… von Erna“, „Bank für Oma“, „Peters Bank“, „Peter's bench“
    t = t
      .replace(/\s+(?:von|vom|bei|of|by)\s+(?=\p{Lu}).*$/u, '')
      .replace(new RegExp(`\\s+(?:für|for)\\s+(?:${WER})(?!\\p{L}).*$`, 'iu'), '')
      .replace(new RegExp(`^(?:${WER})s?\\s+(?:\\p{Lu}\\p{Ll}+s\\s+)?(?=\\p{L})`, 'iu'), '')
      .replace(/^\p{L}+['’]s?\s+(?=\p{L})/u, '');
    const erst = /^(\p{Lu}\p{Ll}{2,}s)\s+(?=\p{Lu})/u.exec(t);
    if (erst && !KEIN_WER.test(erst[1])) t = t.slice(erst[0].length);
    t = t.replace(/['’]/g, '');
    if (t.length > LANG) t = t.slice(0, LANG).replace(/\s+\S*$/, '');
    // (no word is left hanging at an end: „Kasten von“)
    t = t.replace(/^[\s,.&/×+-]+/, '').replace(/(?:[\s,.&/×+(-]+(?:von|vom|für|bei|mit|aus|und|of|by|for|with|and|sehr|vielen)?)+$/i, ''); // prettier-ignore
    if (t.replace(/[^\p{L}]/gu, '').length < 3) return '';
    return t[0].toUpperCase() + t.slice(1);
  }

  // ---------------- its plan ----------------
  const ENDE = { text: 30000, teile: 400, werte: 24000, wort: 48, tief: 9 },
    FELDER = ['v', 'size', 'view', 'price', 'cut', 'mats', 'groups', 'parts', 'fit', 'bend', 'form'],
    zahl = v => typeof v === 'number' && Number.isFinite(v),
    obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  function plan(text) {
    if (typeof text !== 'string' || text.length < 60 || text.length > ENDE.text) return null;
    let o;
    try {
      o = JSON.parse(text);
    } catch {
      return null;
    }
    if (!obj(o) || o.kind || !Array.isArray(o.parts) || !o.parts.length || o.parts.length > ENDE.teile || !o.parts.every(obj) || !obj(o.mats)) return null; // prettier-ignore
    const aus = {};
    for (const k of FELDER) if (o[k] !== undefined) aus[k] = o[k];
    let n = 0;
    const gut = (v, tief) =>
      ++n <= ENDE.werte &&
      (v === null || typeof v === 'boolean' || zahl(v) || (typeof v === 'string' ? v.length <= ENDE.wort && !/[<>\\]|:\/\/|www\./i.test(v) : typeof v === 'object' && tief < ENDE.tief && (Array.isArray(v) ? v.every(e => gut(e, tief + 1)) : Object.entries(v).every(([k, e]) => gut(k, tief) && gut(e, tief + 1))))); // prettier-ignore
    if (!gut(aus, 0)) return null;
    // what it is made of: how many parts of which kind and stuff
    const F = {};
    for (const p of [...o.parts, ...(obj(o.groups) ? Object.values(o.groups).flat() : [])]) {
      if (!obj(p) || typeof p.is !== 'string') return null;
      const k = p.is + '/' + ((obj(o.mats[p.mat]) && o.mats[p.mat].kind) || '');
      F[k] = (F[k] || 0) + 1;
    }
    const P = Array.isArray(o.price) && o.price.length === 2 && o.price.every(v => zahl(v) && v >= 1 && v <= 5e5) && o.price[0] <= o.price[1] ? o.price.map(round) : null; // prettier-ignore
    return {
      text: JSON.stringify(aus),
      form: Object.keys(F).sort().map(k => k + ':' + F[k]).join(',').slice(0, 1200), // prettier-ignore
      view: blick(o.view),
      preis: P,
      size: Array.isArray(o.size) && o.size.length === 3 && o.size.every(zahl) ? o.size : null,
    };
  }
  const blick = v => ({ turn: zahl(v && v.turn) ? round(max(-180, min(180, v.turn))) : 25, tilt: zahl(v && v.tilt) ? round(max(-30, min(89, v.tilt))) : 12 }); // prettier-ignore

  // ---------------- the same thing once more ----------------
  const teile = f => Object.fromEntries(String(f || '').split(',').filter(Boolean).map(t => [t.slice(0, t.lastIndexOf(':')), +t.slice(t.lastIndexOf(':') + 1)])); // prettier-ignore
  function wieSehr(f, g) {
    const [A, B] = [teile(f), teile(g)],
      laenge = Q => sqrt(Object.values(Q).reduce((s, v) => s + v * v, 0)) || 1;
    return Object.entries(A).reduce((s, [k, v]) => s + v * (B[k] || 0), 0) / (laenge(A) * laenge(B));
  }
  const farbe = s => (/^[0-9a-f]{6}$/.test(s) ? s : ''),
    rgb = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)),
    weit = (a, b) => sqrt(rgb(a).reduce((s, v, i) => s + (v - rgb(b)[i]) ** 2, 0)),
    kurz = s => String(s || '').toLowerCase().replace(/[^a-zäöüß]/g, ''); // prettier-ignore
  // (as large as the other within an eighth, of the same colour, of the same parts: two benches out of two pictures are two benches)
  const gleich = (p, q) =>
    (p.was && q.was ? p.was === q.was : kurz(p.name) === kurz(q.name)) &&
    p.mass.every((v, i) => abs(v - q.mass[i]) <= 0.12 * max(v, q.mass[i], 0.1)) &&
    weit(p.farbe, q.farbe) < 42 &&
    wieSehr(p.form, q.form) > 0.9;

  // ---------------- without its plan ----------------
  // (as large as a thing's own name can say: id_form.js)
  const NR = /^[a-z0-9]{5}$/,
    masse = M => (Array.isArray(M) && M.length === 3 && M.every(v => zahl(v) && v >= 0.01 && v <= 12.9) ? M.map(v => round(v * 100) / 100) : null), // prettier-ignore
    zeile = e => [e.nr, e.name, e.kat, e.was || '', ...e.mass, e.farbe, e.view.turn, e.view.tilt, ...(e.preis || [0, 0]), e.sprache || 'de', e.kenn || '']; // prettier-ignore
  function aus(z) {
    if (!Array.isArray(z) || !NR.test(z[0])) return null;
    const mass = masse(z.slice(4, 7)),
      kat = platz(z[2]),
      n = name(z[1]);
    if (!mass || !kat || !n || !farbe(z[7])) return null;
    return {
      nr: z[0],
      name: n,
      kat,
      was: /^[a-z0-9-]{1,30}$/.test(z[3]) ? z[3] : '',
      mass,
      farbe: z[7],
      view: blick({ turn: z[8], tilt: z[9] }),
      preis: z[10] >= 1 && z[11] >= z[10] ? [+z[10], +z[11]] : null,
      sprache: z[12] === 'en' ? 'en' : 'de',
      kenn: /^[a-z0-9-]{1,20}$/.test(z[13]) ? z[13] : '', // (another one: its plan has become another)
    };
  }
  function kenn(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(36) + '-' + text.length.toString(36);
  }
  return { PLATZ, platz, name, plan, blick, gleich, wieSehr, masse, farbe, zeile, aus, kenn, NR, ENDE };
})();
