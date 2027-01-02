// A visitor of the general garden planner on an iPhone that nobody can steer from outside (tools/handy/server.py <port> <folder> <out> planer; .github/workflows/handy.yml, branches
// handy/planer…): the first page, the example on the slope, five gardens from the shelf one after the other, walking in, the evening, an idea out of a picture and a thing of it in 3D; then a
// plot of one's own, from the search box (a museum with a garden, a public place) into its garden. The server knows how far he is (/__gang), so he goes on from page to page – and it shows
// when Safari has thrown a page away by itself and opened it again. In two parts, for two machines: 'beispiel' up to the first page again, 'eigen' from there on.
// A third part walks through the test website (docs/planer/erprobung.md) as one of its fifty people does: 'tester', from the invitation to the answers and back to his garden.
(() => {
  const ORT = 'Münter-Haus, Murnau am Staffelsee',
    BILD = 'beispiele/bilder/ecke-haengematte-tag.webp',
    HIN = '#ggbib [data-bib=hinein], #ggbib [data-fertig=hin]', // (a strip of its own on a phone, one of the buttons under the garden's name on a laptop)
    $ = s => document.querySelector(s),
    alle = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length),
    knopf = t => alle('button, a').find(e => e.innerText.trim().startsWith(t)),
    F = [],
    U = []; // (what lies over a button that is tapped)
  addEventListener(
    'error',
    e =>
      F.length < 20 &&
      F.push(String(e.message).slice(0, 300) + ' @' + String(e.filename).split('/').pop() + ':' + e.lineno)
  );
  addEventListener(
    'unhandledrejection',
    e =>
      F.length < 20 &&
      F.push('P ' + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).slice(0, 300))
  );
  const zeiger = (e, t, x, y) =>
    e.dispatchEvent(
      new PointerEvent(t, {
        pointerId: 7,
        pointerType: 'touch',
        isPrimary: true,
        clientX: x,
        clientY: y,
        button: 0,
        buttons: t === 'pointerup' ? 0 : 1,
        bubbles: true,
        cancelable: true,
      })
    );
  function tipp(was, n = 0) {
    const e = typeof was === 'string' ? alle(was)[n] : was;
    if (!e) return (U.push('not there: ' + was), false);
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = e.getBoundingClientRect(),
      x = r.x + r.width / 2,
      y = r.y + r.height / 2,
      o = document.elementFromPoint(x, y);
    if (!o || !(e.contains(o) || o.contains(e)))
      U.push(
        `over ${typeof was === 'string' ? was : e.innerText.slice(0, 30)} lies ${o ? o.id || o.className || o.tagName : 'nothing, it is outside the picture'} (${Math.round(x)}, ${Math.round(y)})`
      );
    zeiger(e, 'pointerdown', x, y);
    zeiger(e, 'pointerup', x, y);
    e.click();
    return true;
  }
  const regal = () => window.ENTEIN && ENTEIN.stand.fertig && !ENTEIN.stand.laeuft,
    liegt = () =>
      !GGIDEEN.laeuft &&
      !ENTEIN.stand.wird &&
      ENTEIN.stand.gezeigt &&
      GBAU.state.items.length > 8 &&
      !(window.GB3D && GB3D.steigt()),
    da = () => window.PAV_LOADED && window.GG && GG.on,
    karte = n => () => (GG.bibliothek.zeige('ideen'), setTimeout(() => tipp('#ggbib .gg-card', n), 1500)),
    abend = () => ((CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 20.6 * 60), window.DN && DN.update(true));
  async function speicher() {
    const aus = [];
    for (const [art, von, bis] of [
      ['n', 256, 65536],
      ['n', 1600, 65536],
      ['n', 4800, 65536],
      ['s', 256, 512],
      ['s', 256, 1024],
      ['s', 256, 2048],
      ['s', 256, 3072],
      ['s', 256, 6144],
      ['s', 256, 8192],
      ['s', 256, 65536],
    ]) {
      // prettier-ignore
      const q = `try { new WebAssembly.Memory({ initial: ${von}, maximum: ${bis}${art === 's' ? ', shared: true' : ''} }); postMessage('ok'); } catch (e) { postMessage(e.message); }`,
        W = new Worker(URL.createObjectURL(new Blob([q], { type: 'text/javascript' })));
      aus.push(`${art} ${von}/${bis} ${await new Promise(f => ((W.onmessage = e => f(e.data)), (W.onerror = e => f('worker ' + e.message)), setTimeout(f, 4000, 'no answer')))}`); // prettier-ignore
      W.terminate();
    }
    F.push('(no error) memory: ' + aus.join(' · '));
  }
  // name, page, what there has to be, how long it is waited for at most (s), what he does, how long he looks (s); 'fort': it leads to another page
  const ALLES = [
    ['first page', 'index', () => alle('.gp-beispiel .gp-auf').length, 30, () => 0, 5],
    ['first page, below', 'index', () => 1, 1, () => scrollTo(0, 1e6), 3],
    ['opens the example', 'index', () => 1, 1, () => tipp('.gp-beispiel[data-b=hang] .gp-auf'), 0, 'fort'],
    ['the garden', 'garten', da, 300, () => 0, 14],
    [
      'plans by himself',
      'garten',
      () => $('#gpankunft [data-an=selbst]'),
      30,
      () => tipp('#gpankunft [data-an=selbst]'),
      4,
    ],
    ['the shelf', 'garten', () => 1, 1, () => GG.bibliothek.zeige('ideen'), 4],
    ['garden 1', 'garten', regal, 240, karte(0), 5],
    ['garden 1 stands', 'garten', liegt, 200, () => 0, 7],
    ['garden 2', 'garten', regal, 60, karte(1), 5],
    ['garden 2 stands', 'garten', liegt, 200, () => 0, 5],
    ['garden 3', 'garten', regal, 60, karte(2), 5],
    ['garden 3 stands', 'garten', liegt, 200, () => 0, 5],
    ['garden 4', 'garten', regal, 60, karte(3), 5],
    ['garden 4 stands', 'garten', liegt, 200, () => 0, 5],
    ['garden 5', 'garten', regal, 60, karte(4), 5],
    ['garden 5 stands', 'garten', liegt, 200, () => 0, 5],
    ['walks in', 'garten', () => alle(HIN).length, 20, () => tipp(HIN), 14],
    ['on foot', 'garten', () => 1, 1, () => { const e = document.elementFromPoint(190, 300) || document.body; zeiger(e, 'pointerdown', 190, 300); zeiger(e, 'pointerup', 190, 300); }, 6], // prettier-ignore
    ['enjoys it', 'garten', () => 1, 1, () => GGGENUSS.start(), 9],
    ['in the evening', 'garten', () => 1, 1, abend, 14],
    ['plans on', 'garten', () => 1, 1, () => (alle('#gggzurueck')[0] || $('#ggtop [data-bereich=garten]'))?.click(), 6],
    ['the plan', 'garten', () => 1, 1, () => GG.ansicht('plan'), 6],
    ['from above', 'garten', () => 1, 1, () => GG.ansicht('vogel'), 6],
    ['plan and lists', 'garten', () => 1, 1, () => GGDAUMEN.knopf('[data-gg=listen]') && (tipp('#gghebel [data-gd=mehr]'), setTimeout(() => tipp('#ggpop [data-gg=listen]'), 700)), 5],
    ['a picture', 'garten', () => 1, 1, async () => (document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), IDEEN.nimm({ dateien: [new File([await (await fetch(BILD)).blob()], 'bild.webp', { type: 'image/webp' })] })), 8], // prettier-ignore
    // (it stands there large, and nothing of it is looked at before somebody asks for the whole idea, or taps a thing)
    ['what is in it', 'garten', () => $('#gpideengross canvas.b') && $('#gpideen [data-id=ganzeidee]'), 120, () => $('#gpideen [data-id=ganzeidee]').click(), 8], // prettier-ignore
    ['a thing of it', 'garten', () => IDEEN.U.I && !IDEEN.U.warte && $('#gpideen .gp-id-marken'), 120, () => void IDEEN.ding.tippe(IDEEN.U.I, 0.5, 0.6), 8], // prettier-ignore
    // (what the small model could not do is an error of the walk, too: the window says it kindly and goes on without it)
    ['… in 3D', 'garten', () => !IDEEN.ding.S.laeuft, 240, () => [IDEEN.auge.S, IDEEN.auge.S.raum].forEach((P, k) => P.fehler && F.push(`picture model ${k}: ${P.fehler}`)), 12], // prettier-ignore
    // (which memory a program of its own still gets in a full garden: s shared, n not; pages of 64 kB at the start / at most. Every try in a worker of its own)
    ['what memory there is', 'garten', () => 1, 1, speicher, 10],
    ['leaves the ideas', 'garten', () => 1, 1, () => IDEEN.zeige(false), 4],
    [
      'back to the first page',
      'garten',
      () => window.PLANER_GESICHERT,
      60,
      () => $('a.mresume[href="./"]').click(),
      0,
      'fort',
    ],
    ['his garden on the shelf', 'index', () => alle('.gp-blatt').length, 30, () => 0, 5],
    ['looks for his own', 'index', () => alle('input[type=search], input[type=text]').length, 10, () => { const e = alle('input[type=search], input[type=text]')[0]; e.focus(); e.value = ORT; e.dispatchEvent(new Event('input', { bubbles: true })); for (const t of ['keydown', 'keyup']) e.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true, cancelable: true })); e.form && e.form.requestSubmit && setTimeout(() => /neu\.html/.test(location.pathname) || e.form.requestSubmit(), 1500); }, 0, 'fort'], // prettier-ignore
    ['the map', 'neu', () => window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt(), 90, () => 0, 5],
    ['the border', 'neu', () => PLANER.grenze.stand().zu, 60, () => 0, 4],
    [
      'that is mine',
      'neu',
      () => knopf('Das ist mein Grundstück'),
      30,
      () => tipp(knopf('Das ist mein Grundstück')),
      3,
    ],
    [
      'what was found',
      'neu',
      () => PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht,
      200,
      () => 0,
      6,
    ],
    [
      'into 3D',
      'neu',
      () => knopf('Passt so, in 3D öffnen'),
      20,
      () => tipp(knopf('Passt so, in 3D öffnen')),
      0,
      'fort',
    ],
    ['his own garden', 'garten', da, 300, () => 0, 14],
    [
      'plans by himself',
      'garten',
      () => $('#gpankunft [data-an=selbst]'),
      30,
      () => tipp('#gpankunft [data-an=selbst]'),
      4,
    ],
    ['a garden for it', 'garten', () => (GG.bibliothek.zeige('ideen'), regal()), 240, karte(0), 5],
    ['it stands', 'garten', liegt, 200, () => 0, 8],
    ['walks in', 'garten', () => alle(HIN).length, 20, () => tipp(HIN), 14],
    ['in the evening', 'garten', () => 1, 1, abend, 14],
  ];
  // one of the fifty: what is the same as above is taken from there by its name
  const von = n => ALLES.find(w => w[0] === n),
    mm = s => () => tipp('.mm-karte ' + s),
    schreib = t => {
      const e = $('.mm-karte textarea');
      if (!e) return void U.push('not there: a field to write in');
      e.value = t;
      e.dispatchEvent(new Event('input', { bubbles: true }));
    },
    note = (n, t) => () => {
      const e = $(`.mm-karte .mm-skala input[value="${n}"]`);
      e ? e.click() : U.push('not there: ' + n + ' of 5');
      if (t) schreib(t);
      setTimeout(() => tipp('.mm-karte [data-mm=weiter]'), 900);
    },
    karteAuf = () => $('.mm-karte')?.hidden && tipp('.mm-knopf');
  const TESTER = [
    // (not before the form is there: on a slow machine the service took longer to say that the test is open than the walk waited, and it tapped at nothing)
    ['the invitation', 'einladung', () => alle('#los').length, 90, () => 0, 5],
    ['says yes', 'einladung', () => 1, 1, () => ($('input[value=haus]').click(), $('#ja').click()), 3],
    ['begins', 'einladung', () => $('#ja').checked && $('#gaerten input:checked'), 10, () => tipp('#los'), 0, 'fort'],
    ['the first page', 'index', () => $('.mm-band') && alle('.gp-beispiel .gp-auf').length, 40, () => 0, 6],
    von('opens the example'),
    von('the garden'),
    von('plans by himself'),
    ['the button calls', 'garten', () => $('.mm-knopf.mm-neu'), 120, karteAuf, 4],
    ['how do you like it', 'garten', () => $('.mm-karte .mm-skala'), 20, note(4), 4],
    ['what is missing', 'garten', () => $('.mm-karte .mm-skala'), 20, note(2, 'Mein Haus fehlt.'), 4],
    ['puts the card away', 'garten', () => 1, 1, mm('[data-mm=zu]'), 2],
    von('the shelf'),
    von('garden 1'),
    von('garden 1 stands'),
    von('walks in'),
    ['plans on', 'garten', () => 1, 1, () => (alle('#gggzurueck')[0] || $('#ggtop [data-bereich=garten]'))?.click(), 6],
    ['a picture', 'garten', () => 1, 1, async () => IDEEN.nimm({ dateien: [new File([await (await fetch(BILD)).blob()], 'bild.webp', { type: 'image/webp' })] }), 8], // prettier-ignore
    von('what is in it'),
    von('a thing of it'),
    von('… in 3D'),
    von('what memory there is'),
    von('leaves the ideas'),
    // (either a task is open, then it can be given up, or the card already asks how it went)
    ['something is stuck', 'garten', () => 1, 1, () => (karteAuf(), setTimeout(() => ($('.mm-karte [data-mm=klemmt]') ? mm('[data-mm=klemmt]') : note(5, 'Die Hecke habe ich lange gesucht.'))(), 1500)), 5], // prettier-ignore
    ['says what', 'garten', () => 1, 1, () => $('.mm-karte [data-mm=aufgeben]') && (schreib('Ich finde die Hecke nicht.'), setTimeout(mm('[data-mm=aufgeben]'), 1200)), 5], // prettier-ignore
    ['all of it has gone out', 'garten', () => MITMACHEN.P.offen() === 0, 40, () => 0, 2],
    von('back to the first page'),
    von('his garden on the shelf'),
    ['opens it again', 'index', () => 1, 1, () => tipp('.gp-blatt .gp-auf'), 0, 'fort'],
    ['it is still there', 'garten', () => da() && GBAU.state.items.length > 8, 300, () => 0, 10],
  ];
  const EIGEN = ALLES.findIndex(w => w[0] === 'looks for his own'),
    TEIL = window.GANG_TEIL || '',
    W =
      TEIL === 'tester'
        ? TESTER
        : TEIL === 'beispiel'
          ? ALLES.slice(0, EIGEN)
          : TEIL === 'eigen'
            ? ALLES.slice(EIGEN)
            : ALLES;
  W.push(['the end', W[W.length - 1][1], () => 1, 1, () => 0, 1e9]);
  // (the invitation of the test website is the page of its root)
  const seite =
      location.pathname === '/'
        ? 'einladung'
        : (location.pathname.split('/').pop() || 'index.html').replace('.html', ''),
    post = (w, d) => fetch(w, { method: 'POST', body: JSON.stringify(d), keepalive: true }).catch(() => {});
  let G = { i: 0, fort: 1 };
  try {
    const x = new XMLHttpRequest();
    x.open('GET', '/__gang', false);
    x.send();
    G = JSON.parse(x.responseText);
  } catch (e) {}
  const t0 = performance.now(),
    neu = !G.fort; // nobody meant to leave the page before
  let i = G.i,
    seit = t0,
    getan = 0,
    bilder = 0,
    spaet = [];
  post('/__gang', { i, fort: 0 });
  const mal = () => (bilder++, requestAnimationFrame(mal));
  requestAnimationFrame(mal);
  const sicher = f => {
    try {
      return f();
    } catch (e) {
      return void (F.length < 20 && !F.includes(W[i][0] + ': ' + e.message) && F.push(W[i][0] + ': ' + e.message));
    }
  };
  function zustand() {
    const R = window.GAME && GAME.R,
      b = bilder;
    bilder = 0;
    const raus = [...document.querySelectorAll('body *')].filter(e => e instanceof HTMLElement && !/^(CANVAS|IMG|SCRIPT|STYLE)$/.test(e.tagName) && e.getClientRects().length && e.getBoundingClientRect().left > innerWidth + 1 === false && e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position === 'fixed').slice(0, 3).map(e => e.id || e.className); // prettier-ignore
    return { i, name: W[i][0], seite, neu, t: Math.round((performance.now() - t0) / 1000), wartet: getan ? 0 : Math.round((performance.now() - seit) / 1000), geo: R && R.info.memory.geometries, tex: R && R.info.memory.textures, prog: R && R.info.programs && R.info.programs.length, bps: Math.round(b / 3), breit: [innerWidth, innerHeight, document.documentElement.scrollWidth], raus, laedt: (alle('.ladebild, #loading')[0] || {}).innerText?.slice(0, 60), spaet, U, F }; // prettier-ignore
  }
  setInterval(() => post('/__melde', sicher(zustand) || { i, name: W[i][0], F }), 3000);
  setInterval(() => {
    const [name, wo, bereit, warten, tu, bleib, fort] = W[i],
      jetzt = performance.now();
    if (wo !== seite) {
      // (a page thrown away while it led elsewhere: the next step that belongs to this page)
      if (jetzt - t0 > 20000)
        for (let k = i + 1; k < W.length; k++)
          if (W[k][1] === seite) return ((i = k), (seit = jetzt), (getan = 0), void post('/__gang', { i, fort: 0 }));
      return;
    }
    if (!getan) {
      const zuSpaet = jetzt - seit > warten * 1000;
      if (!sicher(bereit) && !zuSpaet) return;
      if (zuSpaet && warten > 1) spaet.push(name);
      getan = jetzt;
      post('/__gang', { i: fort ? i + 1 : i, fort: fort ? 1 : 0 });
      if (i === W.length - 1) post('/__fertig', {});
      // (a page that leaves waits until the server knows)
      return void setTimeout(() => sicher(tu), fort ? 700 : 0);
    }
    if (jetzt - getan < bleib * 1000 || fort) return;
    i++;
    seit = jetzt;
    getan = 0;
    post('/__gang', { i, fort: 0 });
  }, 400);
})();
