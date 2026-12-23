// fluss_laptop.js – how smoothly the garden runs on this very machine (docs/features/natur-fluss.md). Open the page, wait until the garden is there, paste
// this whole file into the console (F12) and leave mouse, keys and window alone for about 90 seconds. At the end there is one JSON: in window.FLUSS.ergebnis,
// in the console, and (from the console) on the clipboard with  copy(JSON.stringify(FLUSS.ergebnis)).  How far it is: FLUSS.stand.
//
// Six places – from the gate into the garden on foot, turning in the garden, inside the bungalow, over the meadow, the evening, the planner from above. At
// each: arriving, moving for six seconds, standing still. For every picture:
//   abstand    ms since the picture before (what one sees)
//   seite      ms the page itself worked for it (scripts, layout, handing over to the graphics – until the browser is free again)
//   zeichnen   ms of that inside three's render(), over all passes            grafik   ms of the graphics card (where the browser tells)
//   aufrufe, dreiecke   draw calls and triangles of all passes of the picture, shadow included
// and beside: pieces of work over 50 ms, which of the world's callbacks cost most, new shader programs, memory. Then the start, from the load log.
// It changes nothing that is kept: position, light and clock are put back, the planner is entered and left, the draft and the browser's store are as before.
// It stops after a second when the screen is off or the window covered (under 20 pictures a second): then only machine, start and shaders are in the JSON.
// Works from V22h on. Options before pasting: window.FLUSS_OPT = { orte: ['tor', 'abend'], sek: 6, still: 2.5, leer: true, trotzdem: true } – leer: nothing is drawn, only
// counted and computed (for the tests on GitHub, where the processor would have to draw: viz3/test/natur_fluss.py).
(() => {
  const W = window,
    G = W.GAME;
  if (W.FLUSS && W.FLUSS.laeuft) return 'läuft schon: ' + W.FLUSS.stand;
  if (!G || !G.loaded || !G.loaded()) return 'Bitte warten, bis der Garten da ist, dann noch einmal einfügen.';
  const O = Object.assign({ orte: ['tor', 'garten', 'bungalow', 'wiese', 'abend', 'planer'], sek: 6, still: 2.5, ankunft: 1.5, leer: false }, W.FLUSS_OPT || {});
  const F = (W.FLUSS = { laeuft: true, stand: 'beginnt', ergebnis: null, fehler: [] }),
    R = G.R,
    P = G.P,
    gl = R.getContext(),
    now = () => performance.now(),
    r1 = v => Math.round(v * 10) / 10,
    warte = ms => new Promise(r => setTimeout(r, ms)),
    versuch = (was, f) => {
      try {
        return f();
      } catch (e) {
        F.fehler.push(was + ': ' + String((e && e.message) || e).slice(0, 140));
      }
    };

  // ---- every picture of the page, measured from its first script to the moment the browser is free again
  const raf0 = W.requestAnimationFrame,
    render0 = R.render,
    auto0 = R.info.autoReset,
    kanal = new MessageChannel(),
    B = { t: -1, start: 0, zeichnen: 0, offen: false, vor: 0 };
  let phase = null; // where the pictures are written to
  const ext = O.leer ? null : versuch('Grafikzeit', () => gl.getExtension('EXT_disjoint_timer_query_webgl2')),
    fragen = []; // questions to the graphics card that are not answered yet
  let frage = null,
    zaehler = 0;
  function antworten() {
    while (fragen.length && gl.getQueryParameter(fragen[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const f = fragen.shift();
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && f.p) f.p.grafik.push(gl.getQueryParameter(f.q, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(f.q);
    }
  }
  function beginn(t) {
    if (t === B.t) return;
    B.vor = B.t;
    B.t = t;
    B.start = now();
    B.zeichnen = 0;
    B.offen = true;
    R.info.reset();
    if (ext && phase && fragen.length < 4 && ++zaehler % 3 === 0)
      versuch('Grafikzeit', () => {
        frage = { q: gl.createQuery(), p: phase };
        gl.beginQuery(ext.TIME_ELAPSED_EXT, frage.q);
      });
    kanal.port2.postMessage(0);
  }
  kanal.port1.onmessage = () => {
    if (!B.offen) return;
    B.offen = false;
    if (frage) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      fragen.push(frage);
      frage = null;
    }
    if (ext) versuch('Grafikzeit', antworten);
    if (phase)
      phase.bilder.push([B.vor > 0 ? B.t - B.vor : 0, now() - B.start, B.zeichnen, R.info.render.calls, R.info.render.triangles]);
  };
  W.requestAnimationFrame = f =>
    raf0.call(W, t => {
      beginn(t);
      f(t);
    });
  let tiefe = 0;
  R.render = function (a, b) {
    if (tiefe) return render0.call(this, a, b);
    const s = now();
    tiefe++;
    try {
      return render0.call(this, a, b);
    } finally {
      tiefe--;
      B.zeichnen += now() - s;
    }
  };
  R.info.autoReset = false;
  // without drawing: the graphics' commands that cost pixels do nothing, everything the page does for them stays
  const leer0 = {};
  if (O.leer)
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'clearBufferfv', 'clearBufferfi', 'blitFramebuffer', 'generateMipmap'])
      if (typeof gl[k] === 'function') {
        leer0[k] = Object.prototype.hasOwnProperty.call(gl, k) ? gl[k] : null;
        gl[k] = () => {};
      }

  // ---- pieces of work over 50 ms
  const lang = [];
  const po = versuch('lange Stücke', () => {
    const o = new PerformanceObserver(l => {
      for (const e of l.getEntries()) lang.push([e.startTime, e.duration]);
    });
    o.observe({ type: 'longtask' });
    return o;
  });

  // ---- the places
  const boden = (x, y) => (W.KERN && KERN.ground && KERN.ground(x, y)) || 0,
    taste = (an, key) => W.dispatchEvent(new KeyboardEvent(an ? 'keydown' : 'keyup', { key, bubbles: true })),
    uhr = min => {
      if (!W.CLOCK) return;
      CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + min;
      if (W.DN && DN.update) DN.update(true);
    },
    planer = an =>
      an ? KERN.scenario('gartenbau').run() : W.GBAU && GBAU.on && GBAU.exit();
  const dreh = tempo => (s, a) => {
      if (P.mode === 'walk') P.yaw = a.yaw + tempo * s;
      else P.az = a.az + tempo * 0.6 * s;
      G.render();
    },
    ORTE = {
      tor: {
        name: 'vom Tor in den Garten, zu Fuß',
        hin: () => G.go('garten'), // (at the real gate, the garage straight ahead)
        an: () => taste(true, 'w'),
        bewege: (s, a) => {
          P.yaw = a.yaw + 25 * Math.sin(s * 1.1);
          G.render();
        },
        aus: () => taste(false, 'w'),
      },
      garten: { name: 'zwischen den Häusern, einmal ringsum', hin: () => G.view(6.5, 9.5, boden(6.5, 9.5) + 1.62, 215, -4), bewege: dreh(60) },
      bungalow: {
        name: 'im Bungalow',
        hin: () => {
          G.go('bungalow');
          const b = W.BUILD && BUILD.bungalow && BUILD.bungalow.descs && BUILD.bungalow.descs[0].b;
          if (!b) return;
          // (x along its ridge, y to the left: in the room, two steps behind the door)
          const w = (b.az * Math.PI) / 180,
            X = 1.2,
            Y = 0.1,
            x = b.c[0] + X * Math.sin(w) - Y * Math.cos(w),
            y = b.c[1] + X * Math.cos(w) + Y * Math.sin(w),
            z = G.floorAt ? G.floorAt(x, y, boden(x, y) + 0.6) : null;
          G.view(x, y, (Number.isFinite(z) ? z : boden(x, y) + 0.2) + 1.62, b.az + 180, -6);
        },
        bewege: dreh(60),
      },
      wiese: { name: 'über die Wiese zu den Häusern', hin: () => G.view(-6, -12, boden(-6, -12) + 1.62, 40, -4), bewege: dreh(45) },
      abend: {
        name: 'abends im Garten, 21:40',
        hin: () => {
          uhr(21 * 60 + 40);
          ORTE.garten.hin();
        },
        ruhe: 1500,
        bewege: dreh(60),
        weg: () => uhr(A.uhr),
      },
      planer: {
        name: 'Garten planen, Vogelblick',
        hin: () => {
          planer(true);
          if (W.GG && GG.ansicht) GG.ansicht('vogel', { ganz: true });
        },
        ruhe: 2500,
        bewege: dreh(50),
        weg: () => planer(false),
      },
    };
  Object.assign(ORTE, O.mehr || {});

  // ---- the numbers of one phase
  const mittel = L => (L.length ? L.reduce((s, v) => s + v, 0) / L.length : 0),
    teil = (L, q) => (L.length ? [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * q))] : 0);
  function zahlen(p) {
    const b = p.bilder.slice(1),
      ab = b.map(x => x[0]).filter(v => v > 0),
      gez = b.filter(x => x[3] > 0), // pictures in which something was drawn
      sp = i => gez.map(x => x[i]),
      L = lang.filter(l => l[0] + l[1] > p.von && l[0] < p.bis);
    return {
      bilder: b.length,
      gezeichnet: gez.length,
      sek: r1((p.bis - p.von) / 1000),
      abstand: { mittel: r1(mittel(ab)), p50: r1(teil(ab, 0.5)), p95: r1(teil(ab, 0.95)), max: r1(Math.max(0, ...ab)) },
      ueber50: ab.filter(v => v > 50).length,
      ueber100: ab.filter(v => v > 100).length,
      seite: { mittel: r1(mittel(sp(1))), p95: r1(teil(sp(1), 0.95)), max: r1(Math.max(0, ...sp(1))) },
      zeichnen: r1(mittel(sp(2))),
      grafik: p.grafik.length ? { mittel: r1(mittel(p.grafik)), p95: r1(teil(p.grafik, 0.95)), n: p.grafik.length } : null,
      aufrufe: { p50: teil(sp(3), 0.5), max: Math.max(0, ...sp(3)) },
      dreiecke: { p50: teil(sp(4), 0.5), max: Math.max(0, ...sp(4)) },
      lang: { n: L.length, summe: Math.round(L.reduce((s, l) => s + l[1], 0)), max: Math.round(Math.max(0, ...L.map(l => l[1]))) },
    };
  }
  const phasen = [];
  async function phaseMachen(ort, art, sek, bewege) {
    const a = { yaw: P.yaw, az: P.az },
      p = { ort, art, von: now(), bis: 0, bilder: [], grafik: [] };
    phase = p;
    phasen.push(p);
    if (bewege) {
      let an = true;
      const s0 = now(),
        schritt = () => {
          if (!an) return;
          versuch('Bewegung ' + ort, () => bewege((now() - s0) / 1000, a));
          W.requestAnimationFrame(schritt);
        };
      W.requestAnimationFrame(schritt);
      await warte(sek * 1000);
      an = false;
    } else await warte(sek * 1000);
    p.bis = now();
    phase = null;
    return p;
  }
  const speicher = () => ({
      js: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null,
      geometrien: R.info.memory.geometries,
      texturen: R.info.memory.textures,
      programme: R.info.programs.length,
    }),
    takte = (T, n) =>
      Object.entries(T || {})
        .map(([k, v]) => [k, Math.round((v.ms / Math.max(1, n)) * 100) / 100])
        .filter(x => x[1] >= 0.02)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8);

  // who needs a shader program that was not there before: the material, and what wears it
  function werNeu(alt) {
    const wer = new Map();
    G.scene.traverse(o => {
      for (const m of o.material ? [].concat(o.material) : []) {
        const q = R.properties.get(m).programs;
        if (!q || !q.values) continue;
        for (const p of q.values())
          if (!alt.has(p) && !wer.has(p)) {
            let a = o;
            while (a && !a.name) a = a.parent;
            wer.set(p, (m.name || m.type) + ' @ ' + ((a && a.name) || o.type));
          }
      }
    });
    return R.info.programs.filter(p => !alt.has(p)).slice(0, 14).map(p => (wer.get(p) || p.name || '?').slice(0, 60));
  }

  // ---- the start, out of the load log
  function start() {
    const L = W.LOADLOG || { steps: [], errs: [] },
      s = L.steps || [],
      erst = re => {
        const x = s.find(q => re.test(q[1]));
        return x ? Math.round((L.t0 || 0) + x[0]) : null;
      };
    const o = {
      code: Math.round(L.t0 || 0),
      dateien: erst(/^Dateien|^Modell wird geladen/),
      aufbau: erst(/^Aufbau 1\//),
      shader: erst(/Shader/),
      texturen: erst(/Texturen \d+ von/),
      erstesBild: erst(/erstes Bild/),
      grafikprobe: erst(/Grafikkarte testen/),
      fertig: erst(/^fertig/),
      langsam: s.filter(q => /fertig nach|Seite, .* Grafikkarte|Vorlauf|gemerkt|verloren/.test(q[1])).map(q => q[1].slice(0, 90)),
      fehler: (L.errs || []).slice(0, 5).map(e => String(e).slice(0, 160)),
    };
    if (W.LADEZEIT) o.ladezeit = versuch('Ladezeit', () => LADEZEIT.werte(14));
    const nav = performance.getEntriesByType('navigation')[0] || {},
      res = performance.getEntriesByType('resource');
    o.netz = {
      seite_mb: r1((nav.transferSize || 0) / 1e6),
      seite_da: Math.round(nav.responseEnd || 0),
      dateien: res.length,
      mb: r1(res.reduce((x, e) => x + (e.transferSize || 0), 0) / 1e6),
      ausSpeicher: res.filter(e => e.transferSize === 0 && e.decodedBodySize > 0).length,
    };
    return o;
  }

  // ---- what the graphics' own compiler had to say about the shaders (Direct3D names what makes them slow; Linux says nothing)
  function uebersetzer() {
    const z = {};
    let n = 0;
    for (const p of R.info.programs) {
      const t = String((p.program && gl.getProgramInfoLog(p.program)) || '');
      if (!t.trim()) continue;
      n++;
      for (const m of new Set((t.match(/(?:error|warning) X\d+: [^\n]{0,110}/g) || [t.slice(0, 90)]).map(x => x.replace(/\d+/g, d => (d.length > 3 ? d : '#')))))
        (z[m] ??= []).push((p.name || '?') + ' ' + p.id);
    }
    return { mitHinweis: n, von: R.info.programs.length, was: Object.entries(z).sort((a, b) => b[1].length - a[1].length).slice(0, 8).map(([k, v]) => [k, v.length, v.slice(0, 6)]) };
  }

  // ---- as it was (the browser's store as well: the first key pressed on foot leaves a mark there, the planner another)
  const laden = () => {
      const m = new Map();
      for (let i = 0; i < localStorage.length; i++) m.set(localStorage.key(i), localStorage.getItem(localStorage.key(i)));
      return m;
    },
    lade0 = versuch('Speicher', laden) || null;
  function ladeZurueck() {
    if (!lade0) return;
    for (const k of laden().keys()) if (!lade0.has(k)) localStorage.removeItem(k);
    for (const [k, v] of lade0) if (localStorage.getItem(k) !== v) localStorage.setItem(k, v);
  }
  const A = {
    p: { mode: P.mode, x: P.x, y: P.y, feet: P.feet, yaw: P.yaw, pitch: P.pitch, az: P.az, el: P.el, r: P.r, tgt: P.tgt && [...P.tgt] },
    uhr: W.CLOCK ? ((CLOCK.t % 1440) + 1440) % 1440 : 0,
    fov: G.cam.fov,
  };
  function zurueck() {
    W.requestAnimationFrame = raf0;
    R.render = render0;
    R.info.autoReset = auto0;
    for (const k in leer0) leer0[k] ? (gl[k] = leer0[k]) : delete gl[k];
    if (po) po.disconnect();
    versuch('zurück', () => {
      taste(false, 'w');
      if (W.GBAU && GBAU.on) GBAU.exit();
      if (W.CLOCK) uhr(A.uhr);
      Object.assign(P, A.p);
      document.body.dataset.mode = P.mode;
      G.cam.fov = A.fov;
      G.cam.updateProjectionMatrix();
      if (W.KERN && KERN.profile) KERN.profile(false);
      G.render();
    });
    // (what the planner still puts away a moment later is put back too)
    versuch('Speicher', ladeZurueck);
    setTimeout(() => versuch('Speicher', ladeZurueck), 1500);
  }

  async function lauf() {
    const t0 = now(),
      E = {
        werkzeug: 'fluss_laptop 2',
        zeit: new Date().toISOString(),
        version: W.PAV_BUILD || null,
        optionen: { sek: O.sek, still: O.still, leer: O.leer },
      };
    if (W.MODUS && MODUS.choosing) versuch('Startbild', () => MODUS.close());
    const c = R.domElement,
      p = G.perf ? G.perf() : {},
      akku = navigator.getBattery ? await navigator.getBattery().catch(() => null) : null;
    E.rechner = {
      grafik: W.GLINFO ? String(GLINFO.renderer).slice(0, 120) : null,
      kerne: navigator.hardwareConcurrency,
      ram_gb: navigator.deviceMemory || null,
      fenster: [innerWidth, innerHeight],
      dpr: devicePixelRatio,
      leinwand: [c.width, c.height],
      sichtbar: document.visibilityState,
      netzteil: akku ? akku.charging : null,
      akku: akku ? Math.round(akku.level * 100) : null,
      browser: (navigator.userAgent.match(/Chrome\/[\d.]+|Firefox\/[\d.]+|Version\/[\d.]+ Safari/) || [''])[0],
    };
    E.grafikstufe = { stufe: p.tier, probe: p.bench, pr: p.pr, vorbereitung_ms: p.prepMs && Math.round(p.prepMs) };
    E.entwurf = versuch('Entwurf', () => (W.GBAU && GBAU.state ? GBAU.state.items.length : null));
    E.start = versuch('Start', start);
    E.uebersetzer = versuch('Übersetzer', uebersetzer);
    // the screen's own beat: nothing is asked for, half a second
    F.stand = 'Bildschirmtakt';
    const takt = await phaseMachen('takt', 'leer', 0.7);
    E.rechner.takt_ms = r1(teil(takt.bilder.slice(2).map(x => x[0]), 0.5));
    E.orte = [];
    // the screen off, the window covered or on another desk: the browser asks for one picture a second – what is measured then says nothing about how
    // it runs. The machine, the start and the shaders above are right all the same.
    if (!O.trotzdem && (takt.bilder.length < 11 || E.rechner.takt_ms > 50 || document.visibilityState !== 'visible')) {
      E.abgebrochen = `Bildschirmtakt unter 20 Bildern je Sekunde (${takt.bilder.length} Bilder in 0,7 s): Bildschirm aus, Fenster verdeckt oder gedrosselt? Bitte Bildschirm an, Fenster nach vorn und noch einmal einfügen. Rechner, Start und Übersetzer unten stimmen trotzdem.`;
      E.kurz = [E.abgebrochen];
      E.fehler = F.fehler;
      E.dauer_s = r1((now() - t0) / 1000);
      return E;
    }
    for (const k of O.orte) {
      const o = ORTE[k];
      if (!o) continue;
      F.stand = o.name + ' (' + (E.orte.length + 1) + ' von ' + O.orte.length + ')';
      console.log('fluss: ' + F.stand);
      const e = { ort: k, name: o.name },
        pr0 = R.info.programs.length,
        prAlt = new Set(R.info.programs);
      await (async () => {
        versuch(k + ' hin', o.hin);
        G.render();
        const a = await phaseMachen(k, 'ankunft', O.ankunft + (o.ruhe || 0) / 1000);
        // (v26: a finished garden is made beside the page and comes up while the pictures go on: measured is the one that stands)
        for (let n = 0; o.bis && n < 600 && versuch(k + ' bis', o.bis) === false; n++) await warte(100);
        if (o.bis) await phaseMachen(k, 'ankunft', 3);
        const T = W.KERN && KERN.profile ? KERN.profile(true) : null;
        if (o.an) versuch(k, o.an);
        const b = await phaseMachen(k, 'bewegt', O.sek, o.bewege);
        if (o.aus) versuch(k, o.aus);
        const t = takte(T, b.bilder.length);
        if (W.KERN && KERN.profile) KERN.profile(false);
        const s = await phaseMachen(k, 'still', O.still);
        await warte(60); // the last pieces of work are reported a little later
        Object.assign(e, { ankunft: zahlen(a), bewegt: zahlen(b), still: zahlen(s), takte: t, neueProgramme: R.info.programs.length - pr0, neu: versuch('neue Programme', () => werNeu(prAlt)), speicher: speicher() });
      })().catch(x => F.fehler.push(k + ': ' + String((x && x.message) || x).slice(0, 140)));
      if (o.weg) {
        versuch(k + ' weg', o.weg);
        await warte(400);
      }
      E.orte.push(e);
    }
    const wo = t => {
      const q = phasen.find(x => t >= x.von && t < x.bis);
      return q ? q.ort + ' ' + q.art : 'dazwischen';
    };
    E.lang = lang
      .filter(l => l[0] >= t0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(l => [r1((l[0] - t0) / 1000), Math.round(l[1]), wo(l[0])]);
    E.dauer_s = r1((now() - t0) / 1000);
    E.kurz = E.orte
      .filter(e => e.bewegt)
      .map(
        e =>
          `${e.ort}: ${Math.round(1000 / Math.max(1, e.bewegt.abstand.mittel))} Bilder/s, 95 % unter ${e.bewegt.abstand.p95} ms, längstes ${e.bewegt.abstand.max} ms, Seite ${e.bewegt.seite.mittel} ms` +
          (e.bewegt.grafik ? `, Grafik ${e.bewegt.grafik.mittel} ms` : '') +
          `, ${e.bewegt.aufrufe.p50} Aufrufe, ${(e.bewegt.dreiecke.p50 / 1e6).toFixed(2)} Mio. Dreiecke`
      );
    E.fehler = F.fehler;
    return E;
  }
  lauf()
    .catch(e => {
      F.fehler.push('Abbruch: ' + String((e && e.stack) || e).slice(0, 300));
      return { werkzeug: 'fluss_laptop 2', abgebrochen: true, fehler: F.fehler };
    })
    .then(E => {
      zurueck();
      F.ergebnis = E;
      F.laeuft = false;
      F.stand = E.abgebrochen ? 'abgebrochen' : 'fertig';
      console.log('fluss: ' + (E.abgebrochen ? 'abgebrochen' : 'fertig') + '\n' + (E.kurz || []).join('\n') + '\n\n' + JSON.stringify(E));
    });
  return 'läuft, etwa ' + Math.round(8 + O.orte.length * (O.sek + O.still + O.ankunft + 1.2)) + ' s – bitte Maus, Tasten und Fenster in Ruhe lassen. Danach: copy(JSON.stringify(FLUSS.ergebnis))';
})();
