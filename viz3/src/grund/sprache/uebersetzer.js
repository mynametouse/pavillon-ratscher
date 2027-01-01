// ===================== planer: German → English by a table (UEBERSETZER, pure) =====================
// The program thinks, compares and stores in German; only what is shown goes through here (sprache.js: every text of the page on its way to the screen).
//   const u = UEBERSETZER.baue({ 'Fläche {f} m²': 'Area {f} m²', Terrasse: 'Terrace' }, { offen: new Set() })
//   u('Fläche 1.234,5 m²') → 'Area 1,234.5 m²'      u(text) of something nobody has translated → the text itself, noted in `offen`
// A key is the sentence as it is shown, {f} or {0} a gap for whatever the program puts there. Marks within a sentence belong to it: 'Klick auf <b>{0}</b>.'
// What the table does not have as a whole is taken apart: gaps, sentences, dots, colons, commas, „und“, articles; numbers, days and money are written the English way.
// Numbers in the English sentences of the table stay as they are.
export const UEBERSETZER = (() => {
  const glatt = s =>
    String(s)
      .replace(/[\u00a0\u2007\u2009\u200a\u202f]/g, ' ')
      .replace(/\u2011/g, '-')
      .replace(/[\u00ad\u200b]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const MONATE = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' '),
    MONTHS = 'January February March April May June July August September October November December'.split(' ');

  // ---------------- numbers, days, times, money ----------------
  const Z = '\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?';
  const RE = {
    tag: /(?<![\d.,])(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2}(?!\d))?(?![\d])/g,
    monat: new RegExp(`(?<![\\d.,])(\\d{1,2})\\. ?(${MONATE.join('|')})(?![a-zäöü])`, 'g'),
    monatJahr: new RegExp(`(?<!\\p{L})(${MONATE.join('|')}) (?=\\d{4}(?!\\d))`, 'gu'),
    uhr: /(\d{1,2}:\d{2}) Uhr\b/g,
    uhrVon: /(?<![\d:.,])(\d{1,2})( bis | ?– ?)(\d{1,2}) Uhr\b/g,
    uhrVoll: /(?<![\d:.,])(\d{1,2}) Uhr\b/g,
    zahl: new RegExp(`(?<![\\w.,])(${Z})(?!\\w|[.,]\\d)`, 'g'),
    prozent: /(\d) %/g,
    euroVon: /(\d[\d,.]*)( to | ?– ?| ?- ?)(\d[\d,.]*) ?€/g,
    euro: /(\d[\d,.]*) ?€/g,
  };
  const zahl = s => {
    const [g, k] = s.split(',');
    return g.replace(/\./g, ',') + (k ? '.' + k : '');
  };
  function zahlen(s) {
    if (!/\d/.test(s)) return s;
    return s
      .replace(RE.tag, (w, d, m, j) =>
        +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31
          ? `${+d} ${MONTHS[m - 1].slice(0, 3)}${j ? ' ' + (j.length === 2 ? '20' + j : j) : ''}`
          : w
      ) // prettier-ignore
      .replace(RE.monat, (w, d, m) => `${d} ${MONTHS[MONATE.indexOf(m)]}`)
      .replace(RE.monatJahr, (w, m) => MONTHS[MONATE.indexOf(m)] + ' ')
      .replace(RE.uhr, '$1')
      .replace(RE.uhrVon, (w, a, z, b) => `${a}:00${z === ' bis ' ? ' to ' : '–'}${b}:00`)
      .replace(RE.uhrVoll, '$1:00')
      .replace(RE.zahl, (w, z) => zahl(z))
      .replace(/(\d) bis (?=\d)/g, '$1 to ')
      .replace(RE.prozent, '$1%')
      .replace(RE.euroVon, '€$1$2$3')
      .replace(RE.euro, '€$1');
  }
  // nothing but months and what goes with them („Anfang März bis Mitte Oktober“)
  const MONAT = new RegExp(`(?<!\\p{L})(?:(Anfang|Mitte|Ende) )?(${MONATE.join('|')})(?!\\p{L})`, 'gu'),
    WANN = { von: 'from', ab: 'from', bis: 'to', und: 'and', oder: 'or', im: 'in', seit: 'since', nur: 'only' },
    BEI = new RegExp(`(?<!\\p{L})(?:${Object.keys(WANN).join('|')})(?!\\p{L})`, 'giu'),
    ENGL = new RegExp(`(?<!\\p{L})(?:${MONTHS.join('|')})(?!\\p{L})`, 'gu');
  const nurMonat = s => s.search(MONAT) >= 0 && !/\p{L}/u.test(s.replace(MONAT, '').replace(ENGL, '').replace(BEI, ''));
  const monate = s =>
    s
      .replace(
        MONAT,
        (w, a, m) => (a ? { Anfang: 'early ', Mitte: 'mid-', Ende: 'late ' }[a] : '') + MONTHS[MONATE.indexOf(m)]
      )
      .replace(BEI, w => WANN[w.toLowerCase()]);
  // nothing but numbers, units and signs
  const EINHEIT =
    /(?<!\p{L})(?:mm|cm|dm|km|m|ha|ml|cl|l|kg|g|t|mA|Ah|A|mV|V|kWp|kWh|Wh|kW|W|kHz|Hz|kN|N|Pa|bar|dB|lx|lm|K|C|kB|MB|GB|px|h|min|s|x|Uhr|bis|DN|NW|OSB|LED|PV|USB|WC|DIY|OK)(?!\p{L})/gu;
  const nurZahl = s => !/\p{L}/u.test(s.replace(EINHEIT, ''));

  // ---------------- capitals: a German noun has one everywhere, an English word only at the beginning ----------------
  const EIGEN =
    /^(?:I|I'\w+|I’\w+|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December|German\w*|Europe\w*|English|British|Norway|Norwegian|Scots|Scottish|Swiss|Swedish|Danish|Dutch|French|Italian|Spanish|Austrian?|Turkish|Persian|Siberian|Chinese|Japanese|Korean|Himalayan|American|Canadian|Virginia\w*|Douglas|Oregon|Bavaria\w*|Lower Saxony|North Rhine|Rhineland|Mecklenburg|Thuringia\w*|Saxon\w*|Hesse|Berlin|Hamburg|Christmas|Easter|Advent|OpenStreetMap|Google|Nordic|Mediterranean|Alpine|Lebanon|Carpathian|Caucasian|Serbian|Cornelian|Portuguese|Greek|Roman|Atlantic|Pacific|African|Asian|Australian|Indian|St)\b/;
  // (the same word in both languages is mostly a name; these are none)
  const GLEICH = /^(?:Aronia|Asphalt|Ballast|Budget|Bungalow|Carport|Clematis|Deck|Dill|Filter|Garage|Gas|Generator|Hammer|Hand|Kohlrabi|Lounge|Medium|Mirabelle|Motor|Mulch|Olive|Oregano|Palisade|Pause|Pergola|Phase|Phlox|Plan|Pool|Radio|Region|Rhododendron|Rucksack|Sand|Sauna|Smoker|Sofa|Station|Tank|Thermometer|Ukulele|Ultrafiltration|Vase|Veranda|Wind|Winter)(?!\p{L})/u; // prettier-ignore
  const klein = (en, de) => (/^\p{Lu}\p{Ll}/u.test(en) && (en !== de || GLEICH.test(en)) && !EIGEN.test(en) ? en[0].toLowerCase() + en.slice(1) : en); // prettier-ignore
  const gross = s => s.replace(/^((?:<\w+>|[“„"'(])*)(\p{Ll})/u, (w, v, b) => v + b.toUpperCase());

  // ---------------- small words in front of a word of the table ----------------
  const ARTIKEL = { der: 'the', die: 'the', das: 'the', den: 'the', dem: 'the', des: 'the' };
  const EIN = /^(?:ein|eine|einen|einem|einer|eines)$/;
  const VOR = {
    im: 'in the',
    am: 'at the',
    beim: 'at the',
    vom: 'from the',
    zum: 'to the',
    zur: 'to the',
    ins: 'into the',
    ans: 'to the',
    in: 'in',
    an: 'at',
    auf: 'on',
    bei: 'at',
    von: 'of',
    aus: 'from',
    mit: 'with',
    ohne: 'without',
    für: 'for',
    gegen: 'against',
    über: 'over',
    unter: 'under',
    vor: 'in front of',
    hinter: 'behind',
    neben: 'beside',
    nach: 'after',
    seit: 'since',
    bis: 'until',
    um: 'around',
    durch: 'through',
    zwischen: 'between',
    zu: 'to',
    je: 'per',
    pro: 'per',
    rund: 'about',
    etwa: 'about',
    ca: 'about',
    kein: 'no',
    keine: 'no',
    keinen: 'no',
    und: 'and',
    oder: 'or',
    noch: 'still',
    nur: 'only',
    auch: 'also',
    sehr: 'very', // prettier-ignore
  };
  const TRENNER = [[' · ', ' · '], [' | ', ' | '], [': ', ': '], [' – ', ' – '], [' — ', ' — '], [' → ', ' → '], ['; ', '; '], [' + ', ' + '], [' = ', ' = '], [', ', ', ', 1], [' und ', ' and ', 1], [' oder ', ' or ', 1], [' × ', ' × ', 1], [' / ', ' / '], [' & ', ' & ', 1], [' &amp; ', ' &amp; ', 1]]; // prettier-ignore
  const SATZ = /(?<=\p{L}[.!?…]["“”»)]?|\d[!?]|(?:\d{3}|,\d+)\.|\)[.!?]) (?=["„»(]?[\p{Lu}\d])/u,
    KURZ =
      /(?:^|[ (‚„“‘])(?:[zduosiv]|Abs|Art|Kap|Buchst|gem|lt|bes|usw|z\. ?B|ca|bzw|Nr|St|Dr|Abb|S|u\. ?a|d\. ?h|ggf|inkl|zzgl|max|min|Std|Min|Mio|evtl|vgl|sog|bot|var|subsp|cv)\.$/;
  // (behind „43 m².“, „80 %.“ and „1.200 €.“ only while the page runs: the table holds such a pair of sentences as one)
  const SATZ2 = /(?<=[²³%€][.!?]) (?=["„»(]?[\p{Lu}\d])/u;
  // where a text can be cut, and what stands there in English
  const FUGE = new RegExp('( – | · |[;:,] | und | oder |' + SATZ.source + ')', 'u'),
    FUGEN = { ' und ': ' and ', ' oder ': ' or ' };
  // („1 Stück“ and „2 Stück“ are the same word, piece and pieces are not)
  const EINZAHL = /(?<![\d.,\/–-])(1 (?:more )?(?:piece|set|window|post|rafter|beam|joist|frame|length|panel|litre|metre|step|part|helper|error|sausage|character))s(?!\p{L})/gu; // prettier-ignore
  // a text sentence by sentence (the tables hold single sentences: viz3/extra/planer-englisch/saetze.mjs)
  function saetze(s) {
    const S = s.split(SATZ);
    for (let i = 0; i < S.length - 1; ) if (KURZ.test(S[i])) S.splice(i, 2, S[i] + ' ' + S[i + 1]); else i++; // prettier-ignore
    return S;
  }
  // signs that part a text more than the words of a sentence do: a gap that reaches over one of them has mostly taken too much („weiter mit 3. 9 | Löcher graben“)
  const HOCH =
      /: | · | – |; |\d\. (?!Jan|Feb|Mär|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez)(?=[\p{Lu}\d])|\p{L}[.!?] (?=\p{Lu})/u,
    BALD = 0.3; // so little German left is mostly a name: no need to look any further
  const STRICH = /(?<=\p{L})'(?=\p{L})|(?<=\p{L}s)'(?=[\s.,;:)!?–]|$)/gu;
  // words by which German is recognised, besides those of the table
  const DEUTSCH = new Set('der die das den dem des ein eine einen einem einer eines und oder aber nicht kein keine keinen ist sind war wird werden wurde kann können muss müssen soll sollen darf dürfen hat haben ich du er sie es wir ihr dich dir mich mir sich dein deine deinen deinem deiner mein meine sein seine auf aus bei mit nach seit von zu zum zur im am vom beim ins ans um für über unter vor hinter neben zwischen gegen ohne durch bis wenn weil dass damit dann denn doch noch nur auch schon sehr mehr weniger hier dort da wo was wer wie wann warum heute gestern morgen jetzt immer nie nichts etwas alle alles viel viele jede jeder jedes diese dieser dieses welche welcher fehlt steht liegt geht kommt'.split(' ')); // prettier-ignore
  const worte = s => s.replace(/<\/?\w+>/g, ' ').match(/\p{L}{2,}/gu) || [];

  function baue(tabelle, { offen = null } = {}) {
    const GENAU = new Map(),
      MUSTER = [],
      INDEX = new Map(),
      OHNE = [];
    let WORTE = null,
      EINZELN = null;
    for (const [de, roh] of Object.entries(tabelle)) {
      if (typeof roh !== 'string' || !roh) continue;
      const en = roh.replace(STRICH, '’'); // (the tables were written by several hands: “Shepherd's hut” beside “Joiner’s bench”)
      const k = glatt(de);
      if (/\{\w+\}/.test(k)) {
        // („{0} Uhr“: a whole hour gets its two noughts, see below)
        const uhr = [...k.matchAll(/\{(\w+)\} Uhr(?!\p{L})/gu)].map(m => m[1]);
        MUSTER.push({
          de: k,
          en: uhr.length ? en.replace(/\{(\w+)\}:00/g, (w, n) => (uhr.includes(n) ? `{${n}}` : w)) : en,
          uhr,
        });
      } else GENAU.set(k, en);
    }
    // sentences with gaps: found by their rarest word, the one that says most first
    const anzahl = new Map();
    for (const p of MUSTER) {
      const T = p.de.split(/\{(\w+)\}/);
      p.teile = T.filter((t, i) => i % 2 === 0);
      p.luecken = T.filter((t, i) => i % 2 === 1);
      p.gewicht = p.teile.join('').replace(/[^\p{L}\p{N}]/gu, '').length * 10 - p.luecken.length;
      p.worte = [];
      p.teile.forEach((t, i) => {
        for (const m of t.matchAll(/[\p{L}\p{N}]+/gu)) {
          const e = m.index + m[0].length;
          if ((m.index === 0 && i > 0) || (e === t.length && i < p.teile.length - 1)) continue; // (part of a word: the gap goes on right there)
          p.worte.push(m[0]);
          anzahl.set(m[0], (anzahl.get(m[0]) || 0) + 1);
        }
      });
    }
    MUSTER.sort((a, b) => b.gewicht - a.gewicht);
    MUSTER.forEach((p, i) => {
      p.rang = i;
      if (!p.worte.length) return void (/\p{L}/u.test(p.teile.join('')) && OHNE.push(p));
      const w = p.worte.reduce((a, b) => (anzahl.get(b) < anzahl.get(a) ? b : a));
      if (!INDEX.has(w)) INDEX.set(w, []);
      INDEX.get(w).push(p);
      p.worte = null;
    });
    const MASS =
      '(\\d[\\d.,]*(?:[–-]\\d[\\d.,]*)? (?:mm|cm|m|km|m²|m³|g|kg|t|l|ml|Liter|Stück|€|%|kWh|Wh|W|h)(?= )|.*?)';
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    function kandidaten(s) {
      const L = OHNE.slice(),
        da = new Set();
      for (const m of s.matchAll(/[\p{L}\p{N}]+/gu)) {
        if (da.has(m[0])) continue;
        da.add(m[0]);
        const q = INDEX.get(m[0]);
        if (q) for (const p of q) if (s.startsWith(p.teile[0]) && s.endsWith(p.teile[p.teile.length - 1])) L.push(p);
      }
      return L.sort((a, b) => a.rang - b.rang);
    }

    // how much German is left in a text: 1 for every word that is surely German, a little for one that may be a name
    function rest(s) {
      if (!WORTE) {
        WORTE = new Set();
        const E = new Set();
        for (const en of GENAU.values()) for (const w of worte(en)) E.add(w.toLowerCase());
        for (const p of MUSTER) for (const w of worte(p.en)) E.add(w.toLowerCase());
        const nimm = k => worte(k).forEach(w => !E.has(w.toLowerCase()) && WORTE.add(w.toLowerCase()));
        for (const [k, en] of GENAU) if (k !== en) nimm(k);
        for (const p of MUSTER) nimm(p.teile.join(' '));
        // („Holz“ and „bunt“ stand in some English sentence, too: hardly a name where the table has a word for them)
        EINZELN = new Set();
        for (const [k, en] of GENAU)
          if (/^\p{L}+$/u.test(k) && k.toLowerCase() !== en.toLowerCase()) EINZELN.add(k.toLowerCase());
      }
      let n = 0;
      for (const w of worte(s.replace(EINHEIT, ' '))) {
        const k = w.toLowerCase();
        if (!MONTHS.includes(w))
          n += DEUTSCH.has(k) || WORTE.has(k) || /[äöüß]/.test(k) ? 1 : EINZELN.has(k) ? BALD : 0.05;
      }
      return n;
    }

    // what has been found is kept, with the depth it was looked for at if that cut the search short (from further up more can be found)
    // (and no text may hold up the page: after so many searches the rest of it stays as it is)
    const GEDAECHTNIS = new Map(),
      GENUG = 8000;
    let schnitte = 0,
      arbeit = 0;
    function hole(s, tiefe) {
      const k = GEDAECHTNIS.get(s);
      if (k && k.ab <= tiefe) return ((schnitte += k.ab ? 1 : 0), k.q);
      const vor = schnitte,
        q = suche(s, tiefe);
      if (arbeit > GENUG) return q;
      if (GEDAECHTNIS.size > 6000) GEDAECHTNIS.clear();
      GEDAECHTNIS.set(s, { q, ab: schnitte > vor ? tiefe : 0 });
      return q;
    }
    // the same with the other first letter („im Schatten“ – „Im Schatten“), and the English for it
    const istGross = s => s[0] === s[0].toUpperCase(),
      anders = s => (istGross(s) ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1),
      wieIn = (s, en) => (istGross(s) ? gross(en) : klein(en, ''));
    // word for word in the table
    const genau = s => {
      const g = GENAU.get(s);
      if (g !== undefined || !s) return g;
      const q = GENAU.get(anders(s));
      return q === undefined ? q : wieIn(s, q);
    };
    // every sentence with gaps that fits, the one that says most first, until one is good enough
    function muster(s, tiefe, nimm) {
      for (const p of kandidaten(s)) {
        // (two gaps side by side: a number takes its unit along)
        p.re =
          p.re ||
          new RegExp(
            '^' +
              p.teile
                .map((t, i) => esc(t) + (i > p.teile.length - 2 ? '' : p.teile[i + 1] === ' ' ? MASS : '(.*?)'))
                .join('') +
              '$',
            's'
          );
        const m = p.re.exec(s);
        if (!m) continue;
        const W = {};
        let r = 0;
        p.luecken.forEach((n, i) => {
          if (W[n]) return;
          const de = m[i + 1],
            q = hole(de.trim(), tiefe + 1);
          // (a place or a name somebody has chosen stands there as it is)
          const eigen = (n === 'ort' || n === 'name') && q.r > 0;
          W[n] = {
            de: de.trim(),
            t: de === de.trim() ? (eigen ? de : q.t) : de.replace(de.trim(), eigen ? de.trim() : q.t),
          };
          if (!eigen) r += q.r + (HOCH.test(de) && !HOCH.test(p.de) ? BALD : 0);
          if (p.uhr.includes(n) && /(?:^|[^\d.,:])\d{1,2}$/.test(W[n].t)) W[n].t += ':00';
        });
        let en = '';
        p.en.split(/\{(\w+)\}/).forEach((t, i) => {
          if (i % 2 === 0) return void (en += t);
          const w = W[t];
          if (!w) return void (en += `{${t}}`);
          const vorn = /^(?:<\w+>|[“"'(])*$/.test(en) || /[.!?:·] (?:<\w+>|[“"'(])*$/.test(en);
          en += vorn ? (/^\p{Lu}/u.test(s) ? gross(w.t) : w.t) : /<\w+>$/.test(en) ? w.t : klein(w.t, w.de); // (a word in marks is the name of a button: as it stands there)
        });
        if (nimm({ t: en, r, ganz: true })) return true;
      }
      return false;
    }
    // a long text is a row of things the table knows word for word: sentences, entries of a list with commas and an „und“ of their own, a name or a number between them.
    // The fewest pieces that say all of it, or nothing
    function reihe(s, tiefe) {
      const A = s.split(FUGE),
        n = (A.length + 1) / 2,
        B = Array(n + 1);
      if (n < 3 || n > 80) return null;
      B[n] = { fremd: 0, n: 0 };
      for (let i = n - 1; i >= 0; i--)
        for (let j = n - 1; j >= i; j--) {
          const dann = B[j + 1],
            schlechter = f => B[i] && (f > B[i].fremd || (f === B[i].fremd && dann.n + 1 >= B[i].n));
          if (schlechter(dann.fremd)) continue;
          const de = A.slice(2 * i, 2 * j + 1).join(''),
            en = genau(de),
            fremd = dann.fremd + (en === undefined ? 1 : 0);
          if ((en === undefined && j > i) || schlechter(fremd)) continue;
          B[i] = { fremd, n: dann.n + 1, de, en, j };
        }
      if (B[0].n === n && !/[.!?…] /.test(s)) return null; // (nothing but single words: that is for the sentences with gaps)
      let t = '',
        r = 0;
      for (let i = 0; i < n; i = B[i].j + 1) {
        const q = B[i].en === undefined ? hole(B[i].de.trim(), tiefe + 1) : { t: B[i].en, r: 0 },
          vor = i ? A[2 * i - 1] : '';
        r += q.r;
        if (r >= 0.5) return null;
        t += (FUGEN[vor] || vor) + (/^(?:, | und | oder )$/.test(vor) ? klein(q.t, B[i].de) : q.t);
      }
      return { t, r, ganz: true };
    }
    // → { t: the English text, r: how much German is left in it }
    function suche(s, tiefe) {
      if (!s) return { t: s, r: 0 };
      const g = GENAU.get(s);
      if (g !== undefined) return { t: g, r: 0 };
      if (nurZahl(s)) return { t: zahlen(s), r: 0 };
      const z = zahlen(s);
      if (nurMonat(z)) return { t: s[0] === z[0] && /\p{Lu}/u.test(s[0]) ? gross(monate(z)) : monate(z), r: 0 };
      let best = { t: z, r: rest(z) };
      if (!best.r) return best;
      if (tiefe > 7 || ++arbeit > GENUG) return (schnitte++, best);
      if (s.length > 60000) return best;
      // a mark and right behind it, without a space, something else: the number of a step, the kind on a card. Two things side by side, never one sentence
      const neben = s.match(/^<(\w+)>([^<]+)<\/\1>(?=[\p{Lu}\d<€„])(.+)$/su);
      if (neben) {
        const [A, B] = [neben[2], neben[3]].map(q => hole(q.trim(), tiefe + 1));
        if (A.r + B.r < 1) return { t: `<${neben[1]}>${A.t}</${neben[1]}>${B.t}`, r: A.r + B.r };
      }
      // … and the other way round: a heading with its sum („Teich und Bach<span>930 €</span>“)
      const summe = s.match(/^([^<]*[^<\s])<(\w+)>([^<]+)<\/\2>$/su);
      if (summe) {
        const [A, B] = [summe[1], summe[3]].map(q => hole(q.trim(), tiefe + 1));
        if (A.r + B.r < 1) return { t: `${A.t}<${summe[2]}>${B.t}</${summe[2]}>`, r: A.r + B.r };
      }
      const kurz = s.length < 4000; // (a list as long as a book: only its parts)
      const nimm = q => {
        if (q && (q.r < best.r || (q.r === best.r && best.roh))) best = q;
        return best.r === 0 || (q && q.r < BALD && q.ganz);
      };
      best.roh = true;

      // several sentences: mostly the table knows them one by one, and that is by far the shortest way
      const S = saetze(s);
      if (kurz && S.length > 1 && nimm(reihe(s, tiefe))) return best;
      // 1. a sentence with gaps
      if (kurz && muster(s, tiefe, nimm)) return best;
      // 2. the same with the other first letter
      const wie = genau(s);
      if (wie !== undefined) return { t: wie, r: 0 };
      // (a sentence of the table without its full stop: a bracket with the paragraph follows)
      if (kurz && / \S+ /.test(s) && !/[.:!?…]$/.test(s)) {
        const g = GENAU.get(s + '.'),
          ohne = q => nimm({ ...q, t: q.t.replace(/\.$/, '') });
        if (g !== undefined ? ohne({ t: g, r: 0 }) : muster(s + '.', tiefe, ohne)) return best;
      }
      // 3. all of it in marks or in quotation marks or brackets
      let m = s.match(/^<(\w+)>((?:(?!<\1>).)*)<\/\1>$/s);
      if (m) {
        const q = hole(m[2].trim(), tiefe + 1);
        return { t: `<${m[1]}>${q.t}</${m[1]}>`, r: q.r };
      }
      m = s.match(/^([„“"»(])(.+)([“”"«)])$/s);
      if (m && !/[„“”"»«()]/.test(m[2])) {
        const q = hole(m[2].trim(), tiefe + 1),
          k = m[1] === '(' ? ['(', ')'] : ['“', '”'];
        if (nimm({ t: k[0] + q.t + k[1], r: q.r })) return best;
      }
      // a name in quotation marks behind what the table knows („im Naturschutzgebiet „Lange Rhön““)
      m = s.match(/^([^„“”"]+) („[^„“”"]+“)$/s);
      if (m) {
        const A = [m[1], m[2]].map(q => hole(q, tiefe + 1));
        if (nimm({ t: `${A[0].t} ${A[1].t}`, r: A[0].r + A[1].r })) return best;
      }
      // a dash or a plus in front of a line
      m = s.match(/^([-–•+*▸→✓✱○] )(.+)$/s);
      if (m) {
        const q = hole(m[2], tiefe + 1);
        return { t: m[1] + q.t, r: q.r };
      }
      // 4. sentence by sentence
      const Z = S.length > 1 ? S : s.split(SATZ2);
      if (Z.length > 1) {
        const Q = Z.map(q => hole(q, tiefe + 1));
        if (nimm({ t: Q.map(q => q.t).join(' '), r: Q.reduce((a, q) => a + q.r, 0) })) return best;
      }
      // a sign at the end („…“, „:“, „?“)
      m = s.match(/^(.*[^\s.:!?…,;*])(\s?(?:\.\.\.|[.:!?…,;*]+))$/s);
      if (m && !/\d\.$/.test(s)) {
        const q = hole(m[1], tiefe + 1);
        if (nimm({ t: q.t + m[2], r: q.r })) return best;
      }
      // the name of a variety
      m = s.match(/^(.+?) ‚([^‚‘’]+)[‘’](.*)$/s);
      if (m) {
        const A = [m[1], m[3].trim()].map(q => hole(q, tiefe + 1));
        if (nimm({ t: `${A[0].t} ‘${m[2]}’${m[3].startsWith(' ') ? ' ' : ''}${A[1].t}`, r: A[0].r + A[1].r }))
          return best;
      }
      // 5. parts side by side: first the longest pieces, then one sign after the other
      if (kurz && S.length < 2 && nimm(reihe(s, tiefe))) return best;
      for (const [de, en, eng] of TRENNER) {
        if (!s.includes(de)) continue;
        const T = s.split(de);
        if (T.length > 2000) continue;
        // (what stands behind a dash may have a dash of its own: the longest piece the table knows)
        if (T.length > 2 && T.length < 9)
          for (const i of [1, T.length - 1]) {
            const h = T.slice(i).join(de),
              [A, B] = [T.slice(0, i).join(de), h].map(q => hole(q.trim(), tiefe + 1));
            if (nimm({ t: A.t + en + (eng ? klein(B.t, h) : B.t), r: A.r + B.r })) return best;
          }
        let r = 0;
        const Q = T.map((q, i) => {
          const a = hole(q.trim(), tiefe + 1);
          r += a.r;
          return i && eng ? klein(a.t, q.trim()) : a.t;
        });
        if (nimm({ t: Q.join(en), r })) return best;
      }
      if (!kurz) return best;
      // a sentence with gaps that begins with the other letter („Winterhart bis −20 °C“ – „winterhart bis {hart}“)
      if (muster(anders(s), tiefe, q => nimm({ ...q, t: wieIn(s, q.t) }))) return best;
      if (/^\p{L}[\p{L}-]*(?:\/\p{L}[\p{L}-]*)+$/u.test(s)) {
        const Q = s.split('/').map(q => hole(q, tiefe + 1));
        if (Q.every(q => q.r < 1) && nimm({ t: Q.map((q, i) => (i ? klein(q.t, '') : q.t)).join('/'), r: Q.reduce((a, q) => a + q.r, 0) })) return best; // prettier-ignore
      }
      for (const re of [/^(.+) \(([^()]+)\)(.*)$/s, /^(.+?) \(([^()]+)\)(.*)$/s]) {
        m = s.match(re);
        if (!m) break;
        const A = [m[1], m[2], m[3].trim()].map(q => hole(q, tiefe + 1));
        if (nimm({ t: `${A[0].t} (${A[1].t})${m[3].startsWith(' ') ? ' ' : ''}${A[2].t}`, r: A[0].r + A[1].r + A[2].r })) return best; // prettier-ignore
      }
      // 6. a number before or after it, small words in front of it
      m = s.match(
        /^((?:ca\. |≈ ?|~ ?)?\d*[\d.,½¼¾]+(?:[\/–-][\d.,½¼¾]+)*(?:\s?(?:×|x|m²|m³|m|cm|mm|km|kg|g|l|€|%|°C|°|kWh|kW|W))?) (.+)$/s
      );
      if (m) {
        const q = hole(m[2], tiefe + 1);
        if (nimm({ t: `${zahlen(m[1])} ${klein(q.t, m[2])}`, r: q.r })) return best;
      }
      m = s.match(
        /^(.+?) (\d*[\d.,½¼¾]+(?:[\/–-][\d.,½¼¾]+)*(?:\s?(?:×|x|m²|m³|m|cm|mm|km|kg|g|l|€|%|°C|°|kWh|kW|W))?)$/s
      );
      if (m) {
        const q = hole(m[1], tiefe + 1);
        if (nimm({ t: `${q.t} ${zahlen(m[2])}`, r: q.r })) return best;
      }
      m = s.match(/^(.+?) ((?:Anfang|Mitte|Ende) .+)$/s);
      if (m && nurMonat(m[2])) {
        const q = hole(m[1], tiefe + 1);
        if (nimm({ t: `${q.t} ${monate(m[2])}`, r: q.r })) return best;
      }
      m = s.match(/^(\p{L}+) (.+)$/su);
      if (m) {
        const k = m[1].toLowerCase(),
          q = ARTIKEL[k] || EIN.test(k) || VOR[k] ? hole(m[2], tiefe + 1) : null;
        // (never half a sentence: „The Schuppen ist neu“)
        if (q && q.r < 1) {
          const w = ARTIKEL[k] || VOR[k] || (/^[aeiou]/i.test(q.t) ? 'an' : 'a'),
            t = `${w} ${klein(q.t, m[2])}`;
          if (nimm({ t: m[1] === k ? t : gross(t), r: q.r })) return best;
        }
      }
      return best;
    }

    const mache = (text, still) => {
      const roh = String(text);
      if (!/[\p{L}\d]/u.test(roh)) return roh;
      const s = glatt(roh);
      arbeit = 0;
      // several lines (a list in <pre>): line by line, and in them what stands in columns, unless the whole of it says more
      if (/\S\s*\n\s*\S/.test(roh) && !GENAU.has(s)) {
        const Z = roh.split(/(\s*\n\s*|\t| {2,})/),
          r = Z.reduce((a, z, i) => a + (i % 2 ? 0 : hole(glatt(z), 0).r), 0);
        arbeit = 0;
        if (!r || s.length > 4000 || r <= hole(s, 0).r) return Z.map((z, i) => (i % 2 ? z : mache(z, still))).join('');
      }
      const q = hole(s, 0);
      if (offen && !still && q.r >= 1) offen.add(s);
      if (q.t === s) return roh;
      const m = roh.match(/^(\s*)[\s\S]*?(\s*)$/);
      let t = q.t;
      if (t.includes('1 ')) t = t.replace(EINZAHL, '$1');
      if (t.includes(' %')) t = t.replace(RE.prozent, '$1%');
      return m[1] + t + m[2];
    };
    const u = text => mache(text);
    u.leise = text => mache(text, true); // (the same, but what has no English is not noted)
    u.rest = text => hole(glatt(text), 0).r;
    u.genau = text => GENAU.get(glatt(text));
    return u;
  }
  return { baue, glatt, zahlen, saetze };
})();
