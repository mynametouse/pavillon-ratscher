// How smoothly and how finely the garden is drawn on a phone (2.1.2027, docs/planer/tempo.md „Am Handy“): the page round the garden, tools/handy/probe_tempo.py puts it there. The garden
// stands in a frame of its own, as large as a phone's page held upright (375 × 629 points) or across (812 × 265, as Falko held it): the frame is turned, not the phone, and the garden
// notices no difference. Everything runs by itself (nobody can steer Safari in the simulator); what was measured goes to the server line by line (/log), pictures as well (/bild).
//   ?plan=kosten     one state of the program: what does a moving picture cost, and what of it hangs on the number of its points?
//   ?plan=vergleich  two states, one after the other on the same machine (alt, neu): the control left to itself, at four places
//   ?plan=kurz       … the first place only (to try this page itself)
//   ?plan=bilder     nothing is timed: each place as one still picture, as the average of eight (render/standbild.js) and as a moving one (on a machine that draws with its processor: dazu=fein=1)
(() => {
  const Q = new URLSearchParams(location.search),
    PLAN = Q.get('plan') || 'kosten',
    GARTEN = Q.get('garten') || 'kiesgarten',
    WER = (Q.get('wer') || (PLAN === 'kosten' ? 'alt' : 'alt,neu')).split(','),
    f = document.querySelector('iframe'),
    LAGEN = { hoch: [375, 629], quer: [812, 265] },
    warte = ms => new Promise(r => setTimeout(r, ms)),
    r1 = v => Math.round(v * 10) / 10,
    teil = (L, q) => (L.length ? [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * q))] : 0),
    mittel = L => (L.length ? L.reduce((s, v) => s + v, 0) / L.length : 0),
    F = [];
  let wer = '',
    lage = '',
    W = null;
  const sag = o =>
    fetch('/log', {
      method: 'POST',
      body: JSON.stringify({ uhr: Math.round(Date.now() / 1000), wer, lage, ...o }),
    }).catch(() => {});
  async function bis(was, s, g) {
    for (let i = 0; i < s * 5; i++) {
      try {
        if (g()) return true;
      } catch (e) {}
      await warte(200);
    }
    F.push('waited too long for ' + was);
    return false;
  }
  function dreh(l) {
    lage = l;
    const [w, h] = LAGEN[l];
    f.style.width = w + 'px';
    f.style.height = h + 'px';
    f.style.transform = `scale(${Math.min(1, innerWidth / w)})`;
  }
  // ---- every picture of the garden's page: its distance, the page's own work, calls and triangles of all passes
  let B = null;
  function horche() {
    const w = W,
      R = w.GAME.R,
      raf = w.requestAnimationFrame.bind(w),
      male = R.render,
      K = new w.MessageChannel();
    let t0 = -1,
      start = 0,
      offen = false,
      zeichnen = 0,
      tief = 0;
    R.info.autoReset = false;
    K.port1.onmessage = () => {
      if (!offen) return;
      offen = false;
      if (B) B.push([t0, w.performance.now() - start, zeichnen, R.info.render.calls, R.info.render.triangles]);
    };
    w.requestAnimationFrame = g =>
      raf(t => {
        if (t !== t0) {
          t0 = t;
          start = w.performance.now();
          zeichnen = 0;
          offen = true;
          R.info.reset();
          K.port2.postMessage(0);
        }
        g(t);
      });
    R.render = function (...a) {
      if (tief) return male.apply(this, a);
      tief++;
      const s = w.performance.now();
      try {
        return male.apply(this, a);
      } finally {
        tief--;
        zeichnen += w.performance.now() - s;
      }
    };
  }
  const M = () => W.MOTION,
    ziel = () => {
      const c = M() && M().comp;
      return c
        ? [Math.floor(c.renderTarget1.width), Math.floor(c.renderTarget1.height), Math.round(c._pixelRatio * 100) / 100]
        : null;
    };
  async function phase(name, sek, tu, aus) {
    fetch('/misst?1', { method: 'POST' }).catch(() => {});
    const t0 = W.performance.now(),
      a = { yaw: W.GAME.P.yaw, az: W.GAME.P.az },
      verlauf = [];
    let an = true;
    const schritt = () => {
      if (!an) return;
      try {
        tu && tu((W.performance.now() - t0) / 1000, a);
      } catch (e) {
        F.push(name + ': ' + e);
        an = false;
      }
      W.requestAnimationFrame(schritt);
    };
    W.requestAnimationFrame(schritt);
    await warte(350); // (the first pictures after a change bring new targets with them)
    const L = (B = []);
    for (let s = 0; s < sek * 2; s++) {
      await warte(500);
      if (M()) verlauf.push(M().level);
    }
    B = null;
    an = false;
    const ab = L.map((x, i) => (i ? x[0] - L[i - 1][0] : 0)).filter(v => v > 0 && v < 1000),
      gez = L.filter(x => x[3] > 0),
      c = W.GAME.R.domElement;
    const E = {
      was: name,
      bilder: L.length,
      gezeichnet: gez.length,
      abstand: [r1(mittel(ab)), r1(teil(ab, 0.5)), r1(teil(ab, 0.95)), r1(Math.max(0, ...ab))],
      ueber25: ab.length ? Math.round((ab.filter(v => v > 25).length / ab.length) * 100) : 0,
      seite: [
        r1(mittel(gez.map(x => x[1]))),
        r1(
          teil(
            gez.map(x => x[1]),
            0.5
          )
        ),
        r1(
          teil(
            gez.map(x => x[1]),
            0.95
          )
        ),
      ],
      zeichnen: [
        r1(mittel(gez.map(x => x[2]))),
        r1(
          teil(
            gez.map(x => x[2]),
            0.5
          )
        ),
      ],
      aufrufe: [
        teil(
          gez.map(x => x[3]),
          0.5
        ),
        Math.max(0, ...gez.map(x => x[3])),
      ],
      dreiecke: [
        Math.round(
          teil(
            gez.map(x => x[4]),
            0.5
          ) / 1000
        ),
        Math.round(Math.max(0, ...gez.map(x => x[4])) / 1000),
      ],
      leinwand: [c.width, c.height],
      bewegt: ziel(),
      stufen: verlauf.join(''),
      ...(W.BILDSTAND ? { regler: W.BILDSTAND.stand() } : {}),
      ...(aus || {}),
    };
    fetch('/misst?0', { method: 'POST' }).catch(() => {});
    await sag(E);
    return E;
  }
  // ---- where, and how one moves there
  const taste = (an, key) => W.dispatchEvent(new W.KeyboardEvent(an ? 'keydown' : 'keyup', { key, bubbles: true }));
  const ORTE = {
    vogel: {
      hin: () => W.GG.ansicht('vogel', { ganz: true }),
      tu: (s, a) => {
        W.GAME.P.az = a.az + 30 * s;
        W.GAME.render();
      },
    },
    fuss: {
      hin: () => {
        const I = W.GBAU.state.items,
          m = v => v.sort((a, b) => a - b)[v.length >> 1];
        W.GG.ansicht('fuss', I.length ? { x: m(I.map(i => i.x)) + 2, y: m(I.map(i => i.y)) + 2, yaw: 220 } : undefined);
      },
      an: () => taste(true, 'w'),
      tu: (s, a) => {
        W.GAME.P.yaw = a.yaw + 45 * s;
        W.GAME.render();
      },
      weg: () => taste(false, 'w'),
    },
  };
  async function bild(name, art) {
    try {
      const G = W.GAME;
      if (art === 'bewegt' && M() && M().comp) {
        G.shot();
        M().comp.render();
      } else G.shot();
      await fetch('/bild?' + [wer, lage, name, art].join('-'), {
        method: 'POST',
        body: G.R.domElement.toDataURL('image/jpeg', 0.92),
      });
    } catch (e) {
      F.push('picture ' + name + ': ' + e);
    }
  }
  async function lade(w, l) {
    wer = w;
    dreh(l);
    const t0 = Date.now();
    f.src =
      (w === 'alt' ? '/alt' : '') +
      '/planer/garten.html?beispiel=eben&gg&novoegel' +
      (Q.get('dazu') ? '&' + Q.get('dazu') : '');
    await warte(1500);
    await bis(
      'the garden',
      300,
      () =>
        f.contentWindow.PAV_LOADED &&
        f.contentWindow.GG &&
        f.contentWindow.GG.on &&
        !f.contentDocument.body.dataset.ankommen
    );
    W = f.contentWindow;
    W.addEventListener('error', e => F.length < 20 && F.push(String(e.message).slice(0, 200)));
    W.addEventListener('webglcontextlost', () => F.push('context lost'), true);
    await bis('the ground', 60, () => !W.DETAIL || W.DETAIL.ready);
    horche();
    f.contentDocument.querySelector('#gpankunft [data-an=selbst]')?.click();
    await warte(3000);
    const gl = W.GAME.R.getContext(),
      d = gl.getExtension('WEBGL_debug_renderer_info');
    await sag({
      was: 'da',
      sek: Math.round((Date.now() - t0) / 1000),
      fenster: [W.innerWidth, W.innerHeight, W.devicePixelRatio],
      geraet: W.GERAET,
      stufe: W.GAME.RENDER.tier,
      karte: d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL),
      uhrDerKarte: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      kerne: navigator.hardwareConcurrency,
      ua: navigator.userAgent.slice(0, 160),
    });
  }
  // a template of the shelf „Gärten“, as a tap on its card lays it
  async function lege(id) {
    const t0 = Date.now(),
      stand = () => W.ENTEIN.stand;
    await bis('the shelf', 120, () => (W.ENTEIN.vor(), stand().plaetze.length));
    if (!stand().plaetze.includes(id)) id = stand().plaetze[0];
    W.ENTEIN.zeige(id);
    const da = await bis(
      'the garden ' + id,
      300,
      () => stand().gezeigt === id && !stand().wird && !W.GGIDEEN.laeuft && !W.GB3D.steigt()
    );
    await bis('its pictures', 60, () => !(W.BILDER && W.BILDER.offen()) && !(W.HOCH && W.HOCH.S.wartet > 0));
    await warte(6000);
    await sag({
      was: 'liegt ' + id,
      sek: Math.round((Date.now() - t0) / 1000),
      ok: da,
      stand: da ? undefined : stand(),
      dinge: W.GBAU.state.items.length,
    });
  }
  async function geh(o) {
    ORTE[o].hin();
    await warte(3500);
    f.contentDocument.activeElement && f.contentDocument.activeElement.blur && f.contentDocument.activeElement.blur();
  }
  // moving, the control left to itself
  async function auto(o, sek, aus) {
    const O = ORTE[o];
    O.an && O.an();
    await phase(o + ' von selbst', sek, O.tu, aus);
    O.weg && O.weg();
    await warte(900);
  }
  // … and with so many drawn pixels to a point of the screen
  async function fein(o, pr, name, aus) {
    const O = ORTE[o],
      m = M(),
      st = f.contentDocument.getElementById('stage'),
      vor = m.user;
    if (!m.level) m.level = 1;
    m.user = m.level;
    m.comp.setPixelRatio(pr);
    m.comp.setSize(st.clientWidth, st.clientHeight);
    O.an && O.an();
    await phase(`${o} ${name || pr}`, 2.5, O.tu, aus);
    O.weg && O.weg();
    m.user = vor;
    await warte(300);
  }
  // the browser's own beat: nothing moves, nothing is drawn
  async function takt() {
    W.FREEZE = true;
    await phase('Takt', 1.5, null);
    W.FREEZE = false;
  }
  async function kosten() {
    const S = W.GAME.R.shadowMap;
    for (const l of ['hoch', 'quer']) {
      dreh(l);
      await warte(1500);
      for (const o of ['vogel', 'fuss']) {
        await geh(o);
        await auto(o, l === 'hoch' ? 8 : 5);
        for (const pr of [0.42, 0.8, 1.25, 1.5, 2]) await fein(o, pr);
        // no shadow drawn anew, whoever asks for it; then nothing but the sky and the page's own work
        const d = Object.getOwnPropertyDescriptor(S, 'needsUpdate');
        Object.defineProperty(S, 'needsUpdate', { configurable: true, get: () => false, set() {} });
        await fein(o, 0.8, 'ohne Schatten 0.8');
        Object.defineProperty(S, 'needsUpdate', d);
        const sc = W.GAME.scene,
          C = sc.children.filter(c => c.visible && !c.isLight);
        C.forEach(c => (c.visible = false));
        await fein(o, 0.8, 'leere Szene 0.8');
        C.forEach(c => (c.visible = true));
        W.GAME.render();
      }
    }
  }
  async function vergleich(nur) {
    for (const l of nur ? ['hoch'] : ['hoch', 'quer'])
      for (const o of nur ? ['vogel'] : ['vogel', 'fuss']) {
        if (lage !== l) {
          dreh(l);
          await warte(1500);
        }
        await geh(o);
        await warte(2500);
        await bild(o, 'still');
        await bild(o, 'bewegt');
        await warte(500);
        await auto(o, nur ? 4 : 10);
      }
  }
  // the same places as pictures, the page's own loop standing still
  async function bilder() {
    const gl = W.GAME.R.getContext();
    for (const l of ['hoch', 'quer']) {
      dreh(l);
      await warte(1500);
      for (const o of ['vogel', 'fuss']) {
        await geh(o);
        await warte(3000);
        W.FREEZE = true;
        await warte(300);
        await bild(o, 'still');
        const S = W.STANDBILD,
          P = S.S;
        Object.assign(P, { an: true, warten: 0, limit: 1e9 });
        S.still(W.performance.now(), false);
        let url = '';
        for (let i = 0; i < 400 && !url; i++) {
          P.n = 8;
          if (S.schau) S.schau();
          if (S.weiter(W.performance.now() + 1000) && P.k >= 8) url = W.GAME.R.domElement.toDataURL('image/jpeg', 0.92);
          await warte(25);
        }
        if (url) await fetch('/bild?' + [wer, l, o, 'mittel'].join('-'), { method: 'POST', body: url });
        else F.push(`no average of ${o} ${l}: ${JSON.stringify(S.state())}`);
        await bild(o, 'bewegt');
        const c = W.GAME.R.domElement,
          e = gl.getError();
        await sag({
          was: 'Bild ' + o,
          leinwand: [c.width, c.height],
          still: [W.GAME.RENDER.composer.renderTarget1.width, W.GAME.RENDER.composer.renderTarget1.height],
          bewegt: ziel(),
          stand: S.state(),
          glFehler: e,
        });
        W.FREEZE = false;
        await warte(300);
      }
    }
  }
  // turned six times: what was made for the other way round has to go (the sizes of the processes stand in speicher.txt)
  async function wende() {
    for (let i = 0; i < 6; i++) {
      dreh(i % 2 ? 'quer' : 'hoch');
      await warte(1400);
    }
    await sag({ was: 'sechsmal gedreht', karte: W.GAME.R.info.memory });
    await warte(7000);
  }
  (async () => {
    for (const w of WER) {
      await lade(w, 'hoch');
      await takt();
      if (PLAN === 'kosten') {
        await kosten();
        dreh('hoch');
        await lege(GARTEN);
        await kosten();
      } else if (PLAN === 'kurz') await vergleich(true);
      else if (PLAN === 'bilder') {
        await lege(GARTEN);
        await bilder();
      } else {
        await vergleich();
        dreh('hoch');
        await lege(GARTEN);
        await vergleich();
        await wende();
      }
      await sag({ was: 'fertig', fehler: F.splice(0) });
    }
    await fetch('/fertig', { method: 'POST' });
  })().catch(e =>
    sag({ was: 'Abbruch', fehler: [...F, String((e && e.stack) || e).slice(0, 600)] }).then(() =>
      fetch('/fertig', { method: 'POST' })
    )
  );
})();
