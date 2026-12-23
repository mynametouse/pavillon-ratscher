// ===================== v27-netz 1: the forest garden in words – articles, cases, amounts (GPWALDWORT, pure) =====================
// „Der Erbsenstrauch gibt dem Apfel Stickstoff“: a sentence needs to know that Apfel is „der“, Birne „die“, and what becomes of „Schwarzer Holunder“
// after „dem“. Names come from pflanzen.json, gbau/gb_bestand_rein.js (trees of today) and waldgarten.json.
//   GPWALDWORT.der(n) .dem(n) .den(n)   „der Apfel“, „dem Schwarzen Holunder“, „die Rote Johannisbeere“ · .gross(s) its first letter large
//   GPWALDWORT.er(n) .ihm(n) .ihn(n)    „er“, „ihr“, „es“
//   GPWALDWORT.art(n)                   'm' | 'f' | 'n' · .kennt(n) is it in the table (else taken for 'f': most plants are)
//   GPWALDWORT.des(n)                   „des Apfels“, „der Haselnuss“ · .im([3, 6, 7, 8])  „im März und von Juni bis August“ · .anzahl(3) „drei“
//   GPWALDWORT.viele(3, n, fall)        „drei Haselnüsse“, fall 'dem': „drei Haselnüssen“, „drei Pflanzen Bärlauch“; 1: with its article
//   GPWALDWORT.liste(L)                 „Apfel, Birne und Quitte“ · .zahl(v, d) „3,5“ · .kg(v) „3,5 kg“ · .stunden(h) „6 Stunden“ · .prozent(v) „7 %“
//   GPWALDWORT.monate([3, 4, 5, 10])    „März bis Mai und Oktober“
export const GPWALDWORT = (() => {
  const MON = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
  // by the end of the noun: the longest ending that fits wins
  const ENDE = {
    m: 'apfel ahorn dorn gundermann liguster schneeball baum strauch busch beinwell lauch holunder rhabarber kürbis salat mangold kohl dill thymian salbei rosmarin lavendel phlox hut klee waldmeister pfirsich flieder hartriegel topinambur spargel meerrettich ampfer heinrich giersch hopfen farn seitling pilz shiitake krokus efeu spinat schwamm champignon kümmel fenchel borretsch ysop oregano majoran koriander rettich sellerie baldrian wermut estragon ginster seidelbast günsel gamander bambus wacholder quendel storchschnabel frauenmantel eisenhut fingerhut sauerklee steinklee hornklee hafer roggen weizen mais buchweizen lein senf raps meerkohl rotklee inkarnatklee portulak wein ginkgo speierling holzapfel wildapfel augentrost odermennig ehrenpreis mohn rittersporn blutweiderich wasserdost dost huflattich bocksdorn trompetenbaum zierapfel gagel goumi rasen bach teich garten kompost'.split(
      ' '
    ),
    f: 'birne zwetsche nuss erle linde eiche buche esche vogelbeere kirsche weide schlehe eibe kiefer lärche tanne fichte birke pappel espe ulme robinie kastanie platane ölweide beere narzisse osterglocke hasel quitte mispel aronia rose kresse garbe tomate bohne erbse zucchini kartoffel möhre zwiebel petersilie minze blume akelei traube mirabelle reneklode nektarine aprikose rebe pflaume forsythie lupine wicke luzerne mahonie funkie hosta fetthenne pimpinelle rauke nessel dolde schafgarbe lilie malve melisse kamille wegwarte zichorie melde schwarzwurzel haferwurzel pastinake rübe rote-bete bete kornelkirsche elsbeere eberesche brombeere linse sojabohne gurke paprika aubergine artischocke knolle distel nelke aster minzen indianernessel katzenminze taubnessel goldnessel braunelle nieswurz christrose anemone hainsimse segge binse iris magnolie hortensie deutzie weigelie spiere kolkwitzie berberitze stechpalme kiwi zierquitte scheinquitte felsenbirne edelkastanie esskastanie mandel gewürztraube winde königskerze nachtkerze karde phazelie phacelia kapuzinerkresse engelwurz süßdolde glockenblume knoblauchsrauke gründüngung wiese hecke eller'.split(
      ' '
    ),
    n: 'hütchen liebstöckel kraut veilchen gras schilf röhricht moos geißblatt vergissmeinnicht lungenkraut bohnenkraut johanniskraut immergrün pfaffenhütchen maiglöckchen schneeglöckchen leberblümchen buschwindröschen gänseblümchen mädesüß beet gemüse gehölz knabenkraut schöllkraut benediktenkraut'.split(
      ' '
    ),
  };
  const GLEICH = { eller: 'f', 'zwiebel-': 'f' };
  let L = null;
  const enden = () =>
    L ||
    (L = Object.entries(ENDE)
      .flatMap(([g, W]) => W.map(w => [w, g]))
      .sort((a, b) => b[0].length - a[0].length));
  const MERK = new Map();
  // „Schwarzer Holunder“ → its parts: the adjective's stem, the noun, the gender
  function teile(n) {
    let t = MERK.get(n);
    if (t) return t;
    const rein = String(n)
        .replace(/\s*\(.*?\)/g, '')
        .trim(),
      // (a cultivar's name stays behind the noun: Apfel ‚Topaz‘)
      q = /^(.*?)(\s*[‚„'].*)?$/.exec(rein),
      W = q[1].split(' '),
      m = W.length > 1 && /^([A-ZÄÖÜ][a-zäöüß]+?)(er|es|e)$/.exec(W[0]),
      nomen = (m ? W.slice(1) : W).join(' '),
      k = nomen.toLowerCase().split(/[ -]/).pop(),
      e = GLEICH[k] ? [k, GLEICH[k]] : enden().find(z => k.endsWith(z[0]));
    t = { adj: m ? m[1] : '', nomen, dazu: q[2] || '', g: e ? e[1] : 'f', da: !!e };
    MERK.set(n, t);
    return t;
  }
  const bau = (n, A, enden2) => {
    const t = teile(n),
      i = { m: 0, f: 1, n: 2 }[t.g];
    return `${A[i]} ${t.adj ? t.adj + enden2[i] + ' ' : ''}${t.nomen}${t.dazu}`;
  };
  const der = n => bau(n, ['der', 'die', 'das'], ['e', 'e', 'e']),
    dem = n => bau(n, ['dem', 'der', 'dem'], ['en', 'en', 'en']),
    den = n => bau(n, ['den', 'die', 'das'], ['en', 'e', 'e']),
    // „des Apfels“, „der Haselnuss“; what ends in a hiss takes „von dem“
    des = n =>
      art(n) === 'f'
        ? dem(n)
        : /[sßxz]$/.test(teile(n).nomen)
          ? 'von ' + dem(n)
          : bau(n, ['des', '', 'des'], ['en', 'en', 'en']).replace(teile(n).nomen, x => x + 's'),
    art = n => teile(n).g,
    wort = (m, f, n) => x => ({ m, f, n })[teile(x).g];
  const gross = s => s.charAt(0).toUpperCase() + s.slice(1);
  const zahl = (v, d = 1) => {
    const s = (+v).toFixed(d).replace('.', ',').replace(/,0+$/, '');
    return s.replace(/^(-?\d+)(?=,|$)/, g => g.replace(/\B(?=(\d{3})+$)/g, '.'));
  };
  const kg = v => (v >= 10 ? zahl(Math.round(v), 0) : v >= 1 ? zahl(v, 1) : zahl(v, 2)) + ' kg';
  const stunden = h => {
    const r = Math.round(h * 2) / 2;
    return h < 0.3
      ? 'keine Stunde'
      : r === 1
        ? 'eine Stunde'
        : (r % 1 ? (r > 1 ? Math.floor(r) : '') + '½' : r) + (r < 1 ? ' Stunde' : ' Stunden');
  };
  const prozent = v => (v > 0 && v < 0.01 ? 'unter 1 %' : Math.round(v * 100) + ' %');
  const liste = (A, u = 'und') =>
    A.length < 2 ? A.join('') : A.slice(0, -1).join(', ') + ' ' + u + ' ' + A[A.length - 1];
  function monate(M) {
    const S = [...new Set(M)].filter(m => m >= 1 && m <= 12).sort((a, b) => a - b),
      B = [];
    for (const m of S) {
      const z = B[B.length - 1];
      if (z && z[1] === m - 1) z[1] = m;
      else B.push([m, m]);
    }
    // (December and January belong together)
    if (B.length > 1 && B[0][0] === 1 && B[B.length - 1][1] === 12) B[B.length - 1][1] = B.shift()[1];
    return liste(
      B.map(([a, b]) =>
        a === b ? MON[a - 1] : MON[a - 1] + ((b - a + 12) % 12 === 1 ? ' und ' : ' bis ') + MON[b - 1]
      )
    );
  }
  // „im März“, „im März und April“, „von Juni bis Oktober“, „im März und von Juni bis Oktober“
  function im(M) {
    const S = [...new Set(M)].sort((a, b) => a - b),
      B = [];
    for (const m of S) {
      const z = B[B.length - 1];
      if (z && z[1] === m - 1) z[1] = m;
      else B.push([m, m]);
    }
    if (B.length > 1 && B[0][0] === 1 && B[B.length - 1][1] === 12) B[B.length - 1][1] = B.shift()[1];
    return liste(
      B.map(([a, b]) => {
        const n = (b - a + 12) % 12;
        return n > 1 ? `von ${MON[a - 1]} bis ${MON[b - 1]}` : `im ${MON[a - 1]}${n ? ' und ' + MON[b - 1] : ''}`;
      })
    );
  }
  // more than one of them: [end of the noun, what stands there instead]. What is not here comes in „Pflanzen“: „drei Pflanzen Bärlauch“
  const MEHR = [
    ['wildapfel', 'wildäpfel'],
    ['holzapfel', 'holzäpfel'],
    ['apfel', 'apfelbäume'],
    ['felsenbirne', 'felsenbirnen'],
    ['birne', 'birnbäume'],
    ['nuss', 'nüsse'],
    ['baum', 'bäume'],
    ['strauch', 'sträucher'],
    ['busch', 'büsche'],
    ['schneeball', 'schneebälle'],
    ['hütchen', 'hütchen'],
    ['holunder', 'holunder'],
    ['liguster', 'liguster'],
    ['speierling', 'speierlinge'],
    ['ahorn', 'ahorne'],
    ['dorn', 'dorne'],
    ['pfirsich', 'pfirsiche'],
    ['aronia', 'aronien'],
    ['goumi', 'goumis'],
    ['kohl', 'kohlköpfe'],
    ...'tomate bohne erbse möhre kartoffel zwiebel blume beere kirsche linde eiche buche erle esche weide schlehe eibe kiefer lärche tanne fichte birke pappel ulme robinie kastanie hasel quitte mispel rose zwetsche mirabelle reneklode nektarine aprikose rebe traube pflaume narzisse ölweide'
      .split(' ')
      .map(w => [w, w + 'n']),
  ].sort((a, b) => b[0].length - a[0].length);
  // „zwei Haselnüsse“, after „mit“: fall 'dem' „zwei Haselnüssen“, „drei Rote Johannisbeeren“, „vier Pflanzen Bärlauch“
  function viele(n, name, fall) {
    if (n === 1) return fall === 'dem' ? dem(name) : fall === 'den' ? den(name) : der(name);
    const t = teile(name),
      k = t.nomen.toLowerCase(),
      e = MEHR.find(q => k.endsWith(q[0])),
      z = anzahl(n);
    if (!e || (k.endsWith('kohl') && k !== 'kohl'))
      return `${z} Pflanzen ${t.adj ? t.adj + { m: 'er', f: 'e', n: 'es' }[t.g] + ' ' : ''}${t.nomen}`;
    let w = t.nomen.slice(0, t.nomen.length - e[0].length),
      m = e[1];
    if (!w || w.endsWith('-')) m = gross(m);
    if (fall === 'dem' && !/[ns]$/.test(m)) m += 'n';
    return `${z} ${t.adj ? t.adj + (fall === 'dem' ? 'en ' : 'e ') : ''}${w}${m}`;
  }
  const WORT = [
      'kein',
      'ein',
      'zwei',
      'drei',
      'vier',
      'fünf',
      'sechs',
      'sieben',
      'acht',
      'neun',
      'zehn',
      'elf',
      'zwölf',
    ],
    anzahl = n => WORT[n] || String(n);
  return {
    MON,
    der,
    dem,
    den,
    des,
    im,
    anzahl,
    viele,
    er: wort('er', 'sie', 'es'),
    ihm: wort('ihm', 'ihr', 'ihm'),
    ihn: wort('ihn', 'sie', 'es'),
    art,
    kennt: n => teile(n).da,
    gross,
    liste,
    zahl,
    kg,
    stunden,
    prozent,
    monate,
  };
})();
