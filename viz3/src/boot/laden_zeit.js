// ===================== LADEZEIT: where the time of the start goes (natur-laden, 23.12.2026) =====================
// Falko's laptop took 91 s until the garden was there, and the load log (core/assets.js) keeps its last 40 steps only: nothing said where the
// first minute went. Here every section of the start keeps its sum, whatever comes after it:
//   Seite        the page and its code on the way and read (navigation → first line of the code runs)
//   Module       the modules one after another; build.py puts a mark behind each one (PAVZ('garden/env.js')), the dearest are named
//   Dateien      from there until the last file is in: how long the page itself was busy, how long it only waited; how many files, how big
//   Aufbau       „Modell wird aufgebaut“: the whenLoaded callbacks, each with the module that registered it
//   Shader · Texturen · erstes Bild · Grafikkarte testen   as the loading screen says them (render/render.js prepareGPU)
// Read by the loading screen's log and the error report (boot/report.js), stored with the load log (pav-loadlog, `z`). Costs a few hundred
// calls of performance.now(). First module of all: it imports nothing.
export const LADEZEIT = (() => {
  const jetzt = () => performance.now(),
    t0 = jetzt();
  const S = {
    abschnitt: [['Seite', 0]],
    module: [],
    bau: [],
    lang: [],
    ende: 0,
    von: new WeakMap(),
    offen: [],
    letzte: t0,
  };
  // the browser keeps 250 files in its list by default – the start needs several hundred
  try {
    performance.setResourceTimingBufferSize(4000);
  } catch (e) {}
  // how long the page was busy at a stretch (over 50 ms), to tell work from waiting
  try {
    new PerformanceObserver(l => {
      for (const e of l.getEntries()) if (S.lang.length < 4000) S.lang.push([e.startTime, e.duration]);
    }).observe({ type: 'longtask', buffered: true });
  } catch (e) {}
  const beginne = name => {
    if (S.ende) return;
    const L = S.abschnitt;
    if (L.some(a => a[0] === name)) return;
    L.push([name, jetzt()]);
    if (S.hoert) S.hoert(name);
  };
  beginne('Module');
  // build.py: called behind each module with its name
  window.PAVZ = name => {
    const t = jetzt();
    S.module.push([name, t - S.letzte]);
    S.letzte = t;
    for (const f of S.offen) S.von.set(f, name);
    S.offen.length = 0;
    if (name === 'boot/boot.js') beginne('Dateien');
  };
  // a step of the load log: the section it belongs to begins with its first line
  const ART = [
    [/^Aufbau 1\//, 'Aufbau'],
    [/Shader/, 'Shader'],
    [/Texturen \d+ von/, 'Texturen'],
    [/erstes Bild/, 'erstes Bild'],
    [/Grafikkarte testen/, 'Grafikkarte testen'],
  ];
  function schritt(txt) {
    if (S.ende) return;
    if (txt === 'fertig') {
      S.ende = jetzt();
      return;
    }
    for (const [re, name] of ART) if (re.test(txt)) return beginne(name);
  }
  // how long the page was busy between two moments
  const beschaeftigt = (a, b) => S.lang.reduce((s, [t, d]) => s + Math.max(0, Math.min(b, t + d) - Math.max(a, t)), 0);
  // the files of the start: number, megabytes over the net, how many came out of the cache, the last one's end
  function dateien() {
    const o = { n: 0, mb: 0, cache: 0, geprueft: 0, art: {} };
    let L = [];
    try {
      L = performance.getEntriesByType('resource');
    } catch (e) {}
    for (const e of L) {
      if (S.ende && e.startTime > S.ende) continue;
      const m = /^[a-z]+:\/\/[^/]+\/(.*)$/.exec(e.name),
        teile = m ? m[1].split('?')[0].split('/') : ['?'],
        art = teile.length > 1 ? teile[teile.length - 2] : teile[0] || '?';
      const a = o.art[art] || (o.art[art] = { n: 0, mb: 0 });
      o.n++;
      a.n++;
      const mb = (e.transferSize || 0) / 1e6;
      o.mb += mb;
      a.mb += mb;
      if (!e.transferSize) o.cache++;
      else if (e.encodedBodySize && e.transferSize < e.encodedBodySize) o.geprueft++; // asked the server, then taken from the cache
    }
    return o;
  }
  // everything as numbers (ms): sections with the busy share, the dearest modules and callbacks
  function werte(n = 12) {
    const ende = S.ende || jetzt(),
      L = S.abschnitt,
      top = l => [...l].sort((a, b) => b[1] - a[1]).slice(0, n);
    const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    return {
      gesamt: Math.round(ende),
      seite: {
        mb: +((nav.transferSize || 0) / 1e6).toFixed(2),
        da: Math.round(nav.responseEnd || 0),
        gelesen: Math.round(window.PAV_T0 || 0),
        code: Math.round(t0),
      },
      abschnitte: L.map(([name, t], i) => {
        const b = i + 1 < L.length ? L[i + 1][1] : ende;
        return { name, ms: Math.round(b - t), arbeit: Math.round(beschaeftigt(t, b)) };
      }),
      module: top(S.module).map(([k, v]) => [k, Math.round(v)]),
      moduleSumme: Math.round(S.module.reduce((s, m) => s + m[1], 0)),
      bau: top(S.bau).map(([k, v]) => [k, Math.round(v)]),
      dateien: dateien(),
    };
  }
  // the files of this start, for the next one to send for early (shell/vorladen.js): what was asked for before the first picture, by name
  function liste() {
    const bis = (S.abschnitt.find(a => a[0] === 'Shader') || [0, 0])[1],
      hier = new URL('.', document.baseURI).href,
      da = new Set(),
      L = [];
    for (const e of performance.getEntriesByType('resource')) {
      if (e.startTime > bis || !e.name.startsWith(hier) || !/^(img|fetch|xmlhttprequest)$/.test(e.initiatorType))
        continue;
      const n = e.name.slice(hier.length);
      if (/\?|(^|\/)(index|plan|meta)\.json$|^(img|pano|lazy|piper|snd|karte)\//.test(n) || da.has(n)) continue;
      da.add(n);
      L.push([n, e.initiatorType === 'img' ? 'i' : 'f']);
    }
    return L.slice(0, 400);
  }
  const s1 = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
  // the same in words, one line each
  function zeilen(n = 8) {
    const w = werte(n),
      d = w.dateien,
      z = [];
    z.push('Startzeit ' + s1(w.gesamt) + (S.ende ? '' : ' (läuft noch)'));
    for (const a of w.abschnitte)
      z.push(a.name + ': ' + s1(a.ms) + (a.ms > 300 ? ' (davon Rechnen ' + s1(Math.min(a.arbeit, a.ms)) + ')' : ''));
    z.push('Seite: ' + w.seite.mb + ' MB, da nach ' + s1(w.seite.da) + ', Code läuft nach ' + s1(w.seite.code));
    z.push(
      'Dateien: ' +
        d.n +
        ', ' +
        Math.round(d.mb) +
        ' MB aus dem Netz, ' +
        d.cache +
        ' aus dem Speicher, ' +
        d.geprueft +
        ' nachgefragt'
    );
    if (w.module.length) z.push('Die teuersten Module: ' + w.module.map(m => m[0] + ' ' + s1(m[1])).join(', '));
    if (w.bau.length) z.push('Die längsten Schritte: ' + w.bau.map(m => wer(m[0]) + ' ' + s1(m[1])).join(', '));
    return z;
  }
  // small enough to be stored with the load log; while it loads only the sections (the log is written at every step)
  const kurz = () => {
    if (!S.ende) return { a: S.abschnitt.map(a => [a[0], Math.round(a[1])]) };
    const w = werte(6);
    return {
      g: w.gesamt,
      a: w.abschnitte.map(a => [a.name, a.ms, a.arbeit]),
      m: w.module,
      b: w.bau,
      d: [w.dateien.n, Math.round(w.dateien.mb), w.dateien.cache, w.dateien.geprueft],
    };
  };
  // a module in plain words, for the log one can read (boot/boot.js „Protokoll“)
  const WER = {
    'world/ratscher.js': 'Gelände, Häuser und Bäume von Ratscher',
    'world/roads.js': 'Straßen und Brücken',
    'world/forest.js': 'Wald an der Klinge',
    'world/village.js': 'Fassaden und Dächer im Dorf',
    'world/village_props.js': 'Dorfmitte mit Schule und Linde',
    'world/village_near.js': 'Zäune und Hecken im Dorf',
    'world/dorfkern.js': 'Anger und Brunnen',
    'world/worldcol.js': 'Wände und Stämme zum Anstoßen',
    'world/fell.js': 'Fällen im Wald',
    'garden/trees.js': 'Bäume in der Ferne',
    'garden/laub_jahr.js': 'Laub der Jahreszeit',
    'garden/details_haus2.js': 'Spuren von Wetter an den Häusern',
    'gebaeude/gebaeude.js': 'Häuser der Umgebung',
    'foto/wasser.js': 'Wasser im Bach',
    'foto/schatten.js': 'Schatten in der Ferne',
    'ferne/ferne.js': 'Die Ferne',
    'ferne/wald.js': 'Wälder in der Ferne',
    'core/detail.js': 'Körnung des Bodens',
    'core/assets.js': 'Bilder zählen',
    'boot/boot.js': 'Grafik vorbereiten',
    'npc/npc_real.js': 'Nachbarn und Ziegen',
    'game/avatar.js': 'Spielfigur',
  };
  const ORDNER = {
    amt: 'Ortsvorsteher',
    audio: 'Klang',
    bewuchs: 'Gras und Blumen',
    bus: 'Busse',
    dinge: 'Dinge am Weg',
    dorf: 'Dorfleben',
    fassade: 'Fassaden',
    game: 'Spiel',
    garden: 'Garten',
    gbau: 'Gartenplaner',
    gg: 'Gartenplaner',
    gplan: 'Pflanzen im Plan',
    grenzland: 'Grenzland',
    haeuser: 'Häuser von innen',
    karte: 'Karte',
    netz: 'Zusammen spielen',
    npc: 'Nachbarn',
    pavilion: 'Pavillon-Idee',
    render: 'Bild',
    strategie: 'Ratscher von oben',
    strassen: 'Straßen',
    tiere: 'Tiere',
    vehicles: 'Fahrzeuge',
    verkehr: 'Verkehr',
    welt: 'Orte der Umgebung',
    weltwald: 'Bäume der Umgebung',
    werk: 'Werkstatt',
    wetter: 'Wetter',
    wissen: 'Wissen',
    world: 'Umgebung',
    zombie: 'Zombie-Nacht',
    zukunft: 'Zeitreise',
  };
  const wer = m => WER[m] || ORDNER[String(m).split('/')[0]] || 'Sonstiges';
  return {
    schritt,
    beginne,
    wer,
    // what a whenLoaded callback belongs to, in plain words
    name: f => wer(S.von.get(f) || ''),
    // who wants to know when a section begins (boot/laden_bild.js) – told at once about the one that runs
    bei: f => {
      S.hoert = f;
      f(S.abschnitt[S.abschnitt.length - 1][0]);
    },
    // a whenLoaded callback: which module it belongs to is known at the module's mark
    merke: f => void S.offen.push(f),
    bau: (f, ms) => void S.bau.push([S.von.get(f) || '?', ms]),
    werte,
    liste,
    zeilen,
    kurz,
    S,
  };
})();
window.LADEZEIT = LADEZEIT;
