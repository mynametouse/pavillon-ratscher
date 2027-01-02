// How smoothly and how finely the garden is drawn on a phone (2.1.2027, docs/planer/tempo.md „Am Handy“): the page round the garden, tools/handy/probe_tempo.py puts it there. The garden
// stands in a frame of its own, as large as a phone's page held upright (375 × 629 points) or across (812 × 265, as the phone was held that day): the frame is turned, not the phone, and the garden
// notices no difference. Everything runs by itself (nobody can steer Safari in the simulator); what was measured goes to the server line by line (/log), pictures as well (/bild).
//   ?plan=kosten     one state of the program: what does a moving picture cost, and what of it hangs on the number of its points?
//   ?plan=vergleich  two states, one after the other on the same machine (alt, neu): the control left to itself, at four places
//   ?plan=kurz       … the first place only (to try this page itself)
//   ?plan=posten     a finished garden, the loop standing still: what one picture costs the page and the card together, drawn eight times in a row and waited for; finer and coarser, and with one
//                    kind of thing after the other left out. That says more than the distance of the pictures, which is never under one beat of the screen
//   ?plan=treppe     a finished garden: the same walk again and again from the same spot, drawn as the state before ended up (0.42 points on a canvas of one for one) and at the steps of today, by
//                    turns, so that what else the machine does meanwhile hits them all alike; then with one kind of thing after the other left out; then whose work it is; then the control by itself
//   ?plan=bilder     nothing is timed: each place as one still picture, as the average of four (render/standbild.js) and as a moving one (on a machine that draws with its processor: dazu=fein=1)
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
  let B = null,
    Z = {};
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
      ende = 0,
      tief = 0;
    R.info.autoReset = false;
    K.port1.onmessage = () => {
      if (!offen) return;
      offen = false;
      if (B)
        B.push([t0, w.performance.now() - start, zeichnen, R.info.render.calls, R.info.render.triangles, ende - start]);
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
        ende = w.performance.now();
      });
    // what the page has to wait for until the card, or the process that draws, has answered
    const gl = R.getContext();
    for (const k of [
      'getBufferSubData',
      'readPixels',
      'finish',
      'getError',
      'checkFramebufferStatus',
      'clientWaitSync',
      'getSyncParameter',
      'getProgramParameter',
      'getParameter',
    ]) {
      const g = gl[k];
      gl[k] = function (...a) {
        const s = w.performance.now();
        try {
          return g.apply(gl, a);
        } finally {
          const z = (Z[k] ??= [0, 0]);
          z[0]++;
          z[1] += w.performance.now() - s;
        }
      };
    }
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
    Z = {};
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
      rechnen: r1(mittel(gez.map(x => x[5]))), // (the page's own calls; what follows up to „seite“ is the browser putting the picture on the screen)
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
      wartet: Object.fromEntries(Object.entries(Z).map(([k, [n, ms]]) => [k, [n, r1(ms)]])),
      leinwand: [c.width, c.height],
      bewegt: ziel(),
      stufen: verlauf.join(''),
      ...(W.BILDSTAND ? { regler: W.BILDSTAND.stand() } : {}),
      ...(aus || {}),
    };
    fetch('/misst?0', { method: 'POST' }).catch(() => {});
    if (!E.stumm) await sag(E);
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
    // (each state begins with the same empty browser: the garden laid before would still lie there)
    f.src = 'about:blank';
    await warte(600);
    localStorage.clear();
    for (const d of (await indexedDB.databases?.()) || []) indexedDB.deleteDatabase(d.name);
    await warte(900);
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
    await warte(1000);
    await bis('the end of the flight', 60, () => !W.GGANSICHT.fliegt);
    await warte(2500);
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
  // ms for one picture, the card's work included (the least of three rounds)
  async function dauert(n = 8) {
    const gl = W.GAME.R.getContext(),
      C = M().comp,
      jetzt = () => W.performance.now(),
      fertig = () =>
        new Promise(f => {
          const q = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
            K = new MessageChannel(),
            t0 = jetzt();
          gl.flush();
          K.port1.onmessage = () => {
            if (gl.clientWaitSync(q, 0, 0) === gl.TIMEOUT_EXPIRED && jetzt() - t0 < 6000) return K.port2.postMessage(0);
            gl.deleteSync(q);
            f();
          };
          K.port2.postMessage(0);
        });
    C.render();
    await fertig();
    const T = [];
    for (let k = 0; k < 3; k++) {
      const a = jetzt();
      for (let i = 0; i < n; i++) C.render();
      await fertig();
      T.push((jetzt() - a) / n);
    }
    return Math.round(Math.min(...T) * 100) / 100;
  }
  async function posten() {
    const R = W.GAME.R,
      sc = W.GAME.scene,
      m = M(),
      st = f.contentDocument.getElementById('stage'),
      vis = o => {
        for (let p = o; p; p = p.parent) if (!p.visible) return false;
        return true;
      };
    for (const l of ['hoch', 'quer']) {
      dreh(l);
      await warte(1500);
      for (const o of ['vogel', 'fuss']) {
        await geh(o);
        await warte(2000);
        W.FREEZE = true;
        fetch('/misst?1', { method: 'POST' }).catch(() => {});
        await warte(400);
        W.GAME.shot();
        if (!m.level) m.level = 1;
        const pr0 = m.comp._pixelRatio,
          fein = pr => (m.comp.setPixelRatio(pr), m.comp.setSize(st.clientWidth, st.clientHeight)),
          E = { was: 'Posten ' + o, je: {}, ohne: {} };
        for (const pr of [0.5, 1, 1.5, 2, 3]) {
          fein(pr);
          E.je[pr] = await dauert();
        }
        fein(1.5);
        // the kinds of things in the picture, by the name of the branch they hang on, else by their material
        const G = new Map();
        sc.traverse(q => {
          if (!(q.isMesh || q.isPoints || q.isLine || q.isSprite) || !q.geometry || !vis(q) || q.layers.mask !== 1)
            return;
          let t = q;
          const N = [];
          for (; t && t !== sc; t = t.parent) if (t.name) N.push(t.name);
          const mat = [].concat(q.material)[0] || {},
            k = (N.length ? N.at(-1).replace(/[-_ ]?\d+(_\d+)*$/g, '#') : 'material ' + (mat.name || mat.type)).slice(
              0,
              40
            ),
            z = G.get(k) || { n: 0, tri: 0, L: [] },
            g = q.geometry,
            c = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0;
          z.n++;
          z.tri += (Math.min(c, g.drawRange.count) / 3) * (q.isInstancedMesh ? q.count : 1);
          z.L.push(q);
          G.set(k, z);
        });
        const alles = (E.alles = await dauert()),
          T = [...G].sort((a, b) => b[1].tri - a[1].tri),
          nimm = [
            ...T.slice(0, 16),
            ...T.slice(16).filter(([k]) => /boden|ground|rasen|himmel|sky|wasser|belag|gelaende/i.test(k)),
          ];
        for (const [k, z] of nimm) {
          for (const q of z.L) q.layers.mask = 0;
          E.ohne[k] = [z.n, Math.round(z.tri / 1000), Math.round((alles - (await dauert())) * 100) / 100];
          for (const q of z.L) q.layers.mask = 1;
        }
        // every surface a plain colour: what is left is the corners' and the passes' work; then the shadows drawn anew with every picture
        sc.overrideMaterial = new W.THREE.MeshBasicMaterial({ color: 0x888888 });
        E.einfarbig = await dauert();
        sc.overrideMaterial = null;
        const S = R.shadowMap,
          male = m.comp.render;
        m.comp.render = function (...a) {
          S.needsUpdate = true;
          return male.apply(this, a);
        };
        E.mitSchatten = await dauert();
        m.comp.render = male;
        E.still = await (async () => {
          const c = m.comp;
          m.comp = W.GAME.RENDER.composer;
          const t = await dauert(4);
          m.comp = c;
          return t;
        })();
        fein(pr0);
        W.FREEZE = false;
        fetch('/misst?0', { method: 'POST' }).catch(() => {});
        await sag(E);
        W.GAME.render();
        await warte(300);
      }
    }
  }
  // [canvas, moving]: drawn pixels to a point of the page
  async function treppe() {
    const R = W.GAME.R,
      m = M(),
      st = f.contentDocument.getElementById('stage'),
      STUFEN = { 'wie vorher 0.42': [1, 0.42], 0.8: [2, 0.8], 1: [2, 1], 1.25: [2, 1.25], 1.5: [2, 1.5] },
      klar = o => {
        const P = W.GAME.P;
        return o === 'vogel' ? { az: P.az } : { x: P.x, y: P.y, yaw: P.yaw };
      },
      setze = ([canvas, pr]) => {
        if (R.getPixelRatio() !== canvas) {
          R.setPixelRatio(canvas);
          R.setSize(st.clientWidth, st.clientHeight, false);
        }
        m.comp.setPixelRatio(pr);
        m.comp.setSize(st.clientWidth, st.clientHeight);
      },
      // [pictures, ms a picture, the page's own work, until it is on the screen]
      E = {},
      lauf = async (o, ab, name, sek = 2.2) => {
        const O = ORTE[o];
        Object.assign(W.GAME.P, ab);
        O.an && O.an();
        const z = await phase(name, sek, O.tu, { stumm: true });
        O.weg && O.weg();
        (E[name] ??= []).push([z.abstand[0], z.rechnen, z.seite[0]]);
        await warte(150);
      },
      mitte3 = L => L.map(r1),
      sagen = async was => {
        await sag({ was, treppe: Object.fromEntries(Object.entries(E).map(([k, L]) => [k, [0, 1, 2].map(i => mitte3(L.map(z => z[i])))])) }); // prettier-ignore
        for (const k in E) delete E[k];
      };
    for (const [l, o] of [
      ['hoch', 'vogel'],
      ['hoch', 'fuss'],
      ['quer', 'vogel'],
      ['quer', 'fuss'],
    ]) {
      if (lage !== l) {
        dreh(l);
        await warte(1500);
      }
      await geh(o);
      const ab = klar(o),
        vor = m.user;
      if (!m.level) m.level = 1;
      m.user = m.level;
      for (let k = 0; k < 3; k++)
        for (const s in STUFEN) {
          setze(STUFEN[s]);
          await lauf(o, ab, s);
        }
      await sagen('Treppe ' + o);
      // whose work: one kind of thing after the other is left out, three times round
      if (o === (l === 'hoch' ? 'vogel' : 'fuss')) {
        setze(STUFEN[1]);
        const G = new Map();
        W.GAME.scene.traverse(q => {
          if (!(q.isMesh || q.isPoints || q.isLine || q.isSprite) || q.layers.mask !== 1) return;
          const N = [];
          for (let t = q; t && t !== W.GAME.scene; t = t.parent) if (t.name) N.push(t.name);
          const k = ART.find(([, r]) => r.test(N.join(' ')))?.[0] || 'das Übrige';
          G.set(k, [...(G.get(k) || []), q]);
        });
        for (let k = 0; k < 3; k++) {
          await lauf(o, ab, 'alles');
          for (const [n, L] of G) {
            L.forEach(q => q.layers.disableAll());
            await lauf(o, ab, 'ohne ' + n);
            L.forEach(q => q.layers.set(0));
          }
        }
        await sagen('Posten in der Schleife ' + o);
      }
      // the page's own callbacks
      W.KERN.profile(true);
      const n0 = m.frames;
      await lauf(o, ab, 'takte', 4);
      const T = W.KERN.profile() || {},
        n = Math.max(1, m.frames - n0);
      W.KERN.profile(false);
      delete E.takte;
      await sag({ was: 'Takte ' + o, ms: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Math.round((v.ms / n) * 100) / 100]).sort((a, b) => b[1] - a[1]).slice(0, 14)), alle: r1(Object.values(T).reduce((s, v) => s + v.ms, 0) / n) }); // prettier-ignore
      m.user = vor;
      W.dispatchEvent(new W.Event('resize'));
      await warte(500);
      await auto(o, 14);
    }
  }
  const ART = [
    ['gepflanzte Bündel', /gbau:buendel|buendel/],
    ['Ferne', /ferne/],
    ['Bäume', /instanzen/],
    ['Rasen und Gelände', /gelaende|bewuchs|stauden/],
  ];
  // the same places as pictures, the page's own loop standing still
  async function bilder() {
    const gl = W.GAME.R.getContext();
    for (const l of ['hoch', 'quer']) {
      dreh(l);
      await warte(1500);
      // (one place for each way it is held: a picture takes the processor some seconds)
      for (const o of [l === 'hoch' ? 'vogel' : 'fuss']) {
        await geh(o);
        // (from the same spot in both states, wherever the flight has ended)
        const P0 = W.GAME.P;
        if (o === 'vogel') Object.assign(P0, { az: 215, el: 38, r: 42 });
        else Object.assign(P0, { yaw: 220, pitch: -4 });
        W.GAME.render();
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
          P.n = 4;
          if (S.schau) S.schau();
          if (S.weiter(W.performance.now() + 1000) && P.k >= 4) url = W.GAME.R.domElement.toDataURL('image/jpeg', 0.92);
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
      else if (PLAN === 'posten') {
        await lege(GARTEN);
        await posten();
      } else if (PLAN === 'treppe') {
        await lege(GARTEN);
        await treppe();
      } else if (PLAN === 'bilder') {
        await lege(GARTEN);
        await bilder();
      } else {
        await vergleich();
        dreh('hoch');
        await lege(GARTEN);
        await vergleich();
        if (w === WER.at(-1) && Q.get('posten')) await posten();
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
